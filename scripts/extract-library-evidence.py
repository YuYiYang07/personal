"""Recompute public aggregates from the archived inserts, without connecting to MySQL.

Usage: python scripts/extract-library-evidence.py --source /path/to/DENG/CA2
Only aggregates and schema metadata are exported. Source rows stay in memory.
"""
import argparse
import hashlib
import json
import re
import sqlite3
from collections import Counter, defaultdict
from datetime import datetime, date, timedelta
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, required=True)
args = parser.parse_args()
out = Path(__file__).resolve().parents[1] / 'assets' / 'reports'
source = args.source
sql = (source / 'OLTP_insert.sql').read_text(encoding='utf-8-sig')
db = sqlite3.connect(':memory:')
tables = set()
for line in sql.splitlines():
    if not line.lstrip().upper().startswith('INSERT INTO'):
        continue
    match = re.match(r'INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)', line, re.I)
    if not match:
        raise ValueError('Unsupported insert header')
    name, columns = match.groups()
    if name not in tables:
        db.execute('CREATE TABLE '+name+' ('+','.join(c.strip()+' TEXT' for c in columns.split(','))+')')
        tables.add(name)
    try:
        db.execute(line.replace("\\'", "''"))
    except sqlite3.Error:
        raise ValueError('Could not load archived '+name+' insert') from None

counts = {name: db.execute('SELECT COUNT(*) FROM '+name).fetchone()[0] for name in sorted(tables)}
loans = db.execute('''SELECT b.Genre,l.BookID,l.StartDatetime,l.DueDate,l.ReturnDatetime
 FROM Loan l JOIN Book b ON b.BookID=l.BookID WHERE l.ReturnDatetime IS NOT NULL''').fetchall()
genres = defaultdict(lambda: {'loans': 0, 'late': 0, 'duration': 0})
monthly = defaultdict(lambda: {'count': 0, 'duration': 0, 'books': set()})
titles = defaultdict(set)
months = [[0]*7 for _ in range(12)]
years = Counter()
active_dates = set()
for genre, book, start, due, returned in loans:
    start, returned = datetime.fromisoformat(start), datetime.fromisoformat(returned)
    duration = round((returned-start).total_seconds()/86400, 2)
    g = genres[genre]
    g['loans'] += 1
    g['late'] += returned.date() > date.fromisoformat(due)
    g['duration'] += duration
    m = monthly[genre, start.year, start.month]
    m['count'] += 1
    m['duration'] += duration
    m['books'].add(book)
    titles[genre].add(book)
    months[start.month-1][start.weekday()] += 1
    years[start.year] += 1
    active_dates.add(start.date())
calendar = [[0]*7 for _ in range(12)]
day = date(2020, 1, 1)
while day <= date(2025, 12, 31):
    calendar[day.month-1][day.weekday()] += 1
    day += timedelta(days=1)
assert len(loans) == 12343
assert sum(sum(row) for row in months) == len(loans)
assert sum(sum(row) for row in calendar) == 2192
assert all(date(2020,1,1) <= d <= date(2025,12,31) for d in active_dates)
counterexamples = []
for genre in ['Business', 'Research Journal']:
    groups = [v for (g,y,m),v in monthly.items() if g == genre]
    counterexamples.append({'genre': genre,
        'base_mean_days': round(genres[genre]['duration']/genres[genre]['loans'], 4),
        'mean_of_monthly_means_days': round(sum(v['duration']/v['count'] for v in groups)/len(groups),4),
        'sum_over_count_days': round(sum(v['duration'] for v in groups)/sum(v['count'] for v in groups),4),
        'distinct_titles': len(titles[genre]),
        'sum_monthly_distinct_titles': sum(len(v['books']) for v in groups)})

def schema(filename):
    text = (source/filename).read_text(encoding='utf-8-sig')
    text = re.sub(r'--[^\n]*', '', text)
    result = {}
    for name, body in re.findall(r'CREATE TABLE (\w+)\s*\((.*?)\);',text,re.S|re.I):
        fields, primary, unique, foreign = [], [], [], []
        for line in body.splitlines():
            line = line.strip().rstrip(',')
            if not line: continue
            keys = re.match(r'PRIMARY KEY\s*\((.*?)\)',line,re.I)
            fk = re.match(r'FOREIGN KEY\s*\((.*?)\)\s*REFERENCES\s+(\w+)\s*\((.*?)\)',line,re.I)
            uk = re.match(r'UNIQUE\s*\((.*?)\)',line,re.I)
            if keys: primary += [s.strip() for s in keys[1].split(',')]
            elif fk: foreign.append({'fields':[s.strip() for s in fk[1].split(',')],'table':fk[2],'references':[s.strip() for s in fk[3].split(',')]})
            elif uk: unique.append([s.strip() for s in uk[1].split(',')])
            else:
                field, rest = line.split(None,1)
                datatype = re.split(r'\s+(?:NOT NULL|NULL|PRIMARY|AUTO_INCREMENT|UNIQUE|DEFAULT)',rest,1,flags=re.I)[0]
                fields.append({'name':field,'type':datatype,'nullable':'NOT NULL' not in rest and 'PRIMARY KEY' not in rest})
                if 'PRIMARY KEY' in rest: primary.append(field)
                if 'UNIQUE' in rest: unique.append([field])
        result[name] = {'fields':fields,'primary':primary,'foreign':foreign,'unique':unique}
    return result

data = {
 'provenance': {'dataset':'OLTP_insert.sql, completed loans only', 'sha256':hashlib.sha256((source/'OLTP_insert.sql').read_bytes()).hexdigest(),
  'method':'Offline reconstruction from archived INSERT rows; durations rounded to 2 decimals as in Loan_Fact. No live server queried.',
  'period':['2020-01-01','2025-12-31']},
 'source_counts':counts, 'completed_loans':len(loans), 'open_loans':counts['Loan']-len(loans),
 'genres':[{'genre':k,'loans':v['loans'],'late':v['late'],'duration_days':round(v['duration'],2)} for k,v in sorted(genres.items(),key=lambda p:-p[1]['loans'])],
 'returns':{'on_time':len(loans)-sum(v['late'] for v in genres.values()),'late':sum(v['late'] for v in genres.values())},
 'borrow_month_weekday_counts':months, 'calendar_month_weekday_days':calendar,
 'borrow_month_weekday_daily_rates':[[round(n/d,3) for n,d in zip(ns,ds)] for ns,ds in zip(months,calendar)],
 'weekend_loans':sum(row[5]+row[6] for row in months), 'zero_loan_days':2192-len(active_dates),
 'year_counts':dict(sorted(years.items())), 'counterexamples':counterexamples,
 'schemas':{'oltp':schema('OLTP_create.sql'),'olap':schema('DW_create.sql')},
 'benchmark':{'source':'CA2_individual_template.docx, embedded SHOW PROFILES screenshot (image11.png)',
  'engine':'MySQL 8.0.43','fact_rows':789952,'replication_factor':64,
  'conditions':'Archived single server-side observations; warm buffer pool, one machine, no concurrent load. Not rerun for the website.',
  'queries':[{'query':'Q5 / Genre popularity','base_ms':1234.16825,'aggregate_ms':0.469},
             {'query':'Q8 / Late-return rate','base_ms':1097.81475,'aggregate_ms':0.352},
             {'query':'Q2 / Weekday distribution','base_ms':411.04550,'aggregate_ms':0.36375}],
  'storage':{'source':'Report image12.png, DATA_LENGTH / 1024 / 1024, rounded to two decimals; excludes indexes',
   'fact_data_mib':46.56,'genre_data_mib':0.02,'weekday_data_mib':0.02,'genre_rows':10,'weekday_rows':7,
   'fact_table_rows_estimate':787384}}
}
out.mkdir(exist_ok=True)
(out/'library-evidence.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
db.close()
print(json.dumps({k:data[k] for k in ['source_counts','returns','weekend_loans','zero_loan_days','counterexamples']},ensure_ascii=False))

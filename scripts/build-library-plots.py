"""Render published aggregate data and archived measurements; no live benchmark."""
import base64, json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.ticker import FuncFormatter

ROOT=Path(__file__).resolve().parents[1]/'assets'/'reports'
data=json.loads((ROOT/'library-evidence.json').read_text(encoding='utf-8'))
font=base64.b64encode((ROOT.parent/'fonts'/'inter-latin-variable.woff2').read_bytes()).decode('ascii')
font_style='<style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,'+font+") format('woff2');font-weight:100 900}text{font-family:Inter,Arial,sans-serif!important}</style>"
PAPER='#f8f6ef';INK='#354033';GREEN='#899d7d';BLUE='#acbac0';CLAY='#c5a28c';GRID='#d8dcd1'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':11,'text.color':INK,'axes.labelcolor':INK,'xtick.color':'#707969','ytick.color':INK,'svg.fonttype':'none','figure.facecolor':PAPER,'axes.facecolor':PAPER,'savefig.facecolor':PAPER,'axes.spines.top':False,'axes.spines.right':False,'axes.spines.left':False,'axes.spines.bottom':False})
def setup(title,note,h=6):
 fig,ax=plt.subplots(figsize=(10,h));fig.subplots_adjust(left=.25,right=.93,top=.81,bottom=.21)
 fig.text(.055,.94,title,size=19,weight='medium');fig.text(.055,.04,note,size=9,color='#737b6b')
 ax.tick_params(length=0,pad=9);ax.set_axisbelow(True)
 return fig,ax
def save(fig,name):
 p=ROOT/(name+'.svg');fig.savefig(p);plt.close(fig)
 p.write_text(p.read_text(encoding='utf-8').replace('<defs>','<defs>'+font_style,1),encoding='utf-8')

g=data['genres'];y=np.arange(len(g))
fig,ax=setup('Borrowing by genre','Recomputed from archived inserts · completed loans · 2020–2025',6.4)
ax.barh(y,[r['loans'] for r in g],height=.58,color=[GREEN]*3+[BLUE]*7,edgecolor=INK,linewidth=.55)
ax.set_yticks(y,[r['genre'] for r in g]);ax.invert_yaxis();ax.grid(axis='x',color=GRID);ax.set_xlim(0,2450);ax.set_xlabel('Completed loans',labelpad=12)
for i,r in enumerate(g):ax.text(r['loans']+30,i,f"{r['loans']:,}",va='center',size=10)
save(fig,'library-genre-bars')

fig,ax=setup('Return timing, at the event','Late = return calendar date > due date · the open loan is excluded',5.4)
ax.set_position([.06,.16,.5,.66]);vals=[data['returns']['on_time'],data['returns']['late']]
ax.pie(vals,startangle=95,colors=[GREEN,CLAY],wedgeprops={'width':.28,'edgecolor':PAPER,'linewidth':3})
ax.text(0,.06,f"{sum(vals):,}",ha='center',size=24);ax.text(0,-.20,'completed loans',ha='center',size=11,color='#737b6b')
for i,(label,n,c) in enumerate(zip(['On time','Late'],vals,[GREEN,CLAY])):
 fig.text(.62,.65-i*.22,label,size=15,color=INK);fig.text(.62,.58-i*.22,f'{n:,}  /  {n/sum(vals):.2%}',size=19,color=c)
save(fig,'library-returns-pie')

rates=np.array(data['borrow_month_weekday_daily_rates'])
fig,ax=setup('When borrowing happens','Loans per calendar day · pooled 2020–2025 · zero-loan days stay in the denominator',7.7)
ax.set_position([.13,.17,.69,.63]);cmap=LinearSegmentedColormap.from_list('sage',[PAPER,'#d6dfc9','#76916c','#344d3b'])
im=ax.imshow(rates,cmap=cmap,vmin=0,vmax=rates.max(),aspect='auto')
ax.set_xticks(range(7),['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);ax.xaxis.tick_top()
ax.set_yticks(range(12),['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'])
for i in range(12):
 for j in range(7):ax.text(j,i,f'{rates[i,j]:.1f}',ha='center',va='center',size=10,color=PAPER if rates[i,j]>rates.max()*.53 else INK)
ax.set_xticks(np.arange(-.5,7,1),minor=True);ax.set_yticks(np.arange(-.5,12,1),minor=True);ax.grid(which='minor',color=PAPER,linewidth=3);ax.tick_params(which='minor',length=0)
fig.colorbar(im,cax=fig.add_axes([.86,.17,.018,.63]),label='Loans / calendar day')
save(fig,'library-calendar-heatmap')

q=data['benchmark']['queries'];yy=np.arange(3)
fig,ax=setup('Query time after pre-aggregation','Archived SHOW PROFILES observations · logarithmic axis · warm cache · one run per query',5.8)
ax.barh(yy-.15,[v['base_ms']-.1 for v in q],left=.1,height=.25,color=BLUE,edgecolor=INK,linewidth=.55,label='Base fact')
ax.barh(yy+.15,[v['aggregate_ms']-.1 for v in q],left=.1,height=.25,color=GREEN,edgecolor=INK,linewidth=.55,label='Aggregate')
ax.set_xscale('log');ax.set_xlim(.1,12000);ax.set_xticks([.1,1,10,100,1000],['0.1','1','10','100','1,000']);ax.set_xlabel('Server-side time (ms, log scale)',labelpad=13)
ax.set_yticks(yy,['Q5 · Genre volume','Q8 · Late-return rate','Q2 · Weekday']);ax.invert_yaxis();ax.grid(axis='x',color=GRID)
ax.legend(frameon=False,ncol=2,loc='lower left',bbox_to_anchor=(0,1.025),borderaxespad=0)
for i,r in enumerate(q):
 ax.text(r['base_ms']*1.15,i-.15,f"{r['base_ms']:,.2f}",va='center',size=10)
 ax.text(r['aggregate_ms']*1.15,i+.15,f"{r['aggregate_ms']:.3f}",va='center',size=10)
save(fig,'library-query-times')

fig,ax=setup('The cost of a smaller read model','Archived DATA_LENGTH / 1024² · rounded MiB · data allocation only, excluding indexes',5.0)
names=['Loan_Fact_Big','Agg_Genre','Agg_DayOfWeek'];values=[46.56,.02,.02]
ax.scatter(values,range(3),s=160,c=[BLUE,GREEN,GREEN],edgecolors=INK,linewidths=.7,zorder=3)
ax.set_xscale('log');ax.set_xlim(.008,140);ax.set_xticks([.01,.1,1,10,100],['0.01','0.1','1','10','100']);ax.grid(axis='x',color=GRID);ax.set_yticks(range(3),names);ax.invert_yaxis();ax.set_ylim(2.5,-.5);ax.set_xlabel('Allocated data (MiB, log scale)',labelpad=12)
for i,v in enumerate(values):ax.text(v*1.35,i,f'{v:.2f} MiB',va='center',size=11)
save(fig,'library-storage')

c=data['counterexamples'];xx=np.arange(2)
fig,ax=setup('A distinct count loses the identities behind it','Recomputed from archived inserts · the same title may occur in many months',5.4)
ax.set_position([.11,.19,.80,.59]);ax.bar(xx-.18,[v['distinct_titles'] for v in c],width=.32,color=GREEN,edgecolor=INK,linewidth=.6,label='Distinct across the period')
ax.bar(xx+.18,[v['sum_monthly_distinct_titles'] for v in c],width=.32,color=CLAY,edgecolor=INK,linewidth=.6,label='Sum of monthly distincts')
ax.axhline(500,color='#8d999e',ls='--',lw=1);ax.text(-.48,520,'500 titles in the whole collection',size=9,color='#707969')
for i,r in enumerate(c):
 for x,k in [(i-.18,'distinct_titles'),(i+.18,'sum_monthly_distinct_titles')]:ax.text(x,r[k]+28,str(r[k]),ha='center',size=11)
ax.set_ylim(0,1450);ax.set_xticks(xx,[v['genre'] for v in c]);ax.set_ylabel('Titles');ax.grid(axis='y',color=GRID);ax.legend(frameon=False,ncol=2,loc='lower left',bbox_to_anchor=(0,1.06),fontsize=9,borderaxespad=0)
save(fig,'library-distinct-counts')
print('Built six library figures from aggregate data and archived measurements.')

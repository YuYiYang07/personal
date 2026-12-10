import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../assets/',import.meta.url);
const data=JSON.parse(await readFile(new URL('reports/library-evidence.json',root),'utf8'));
const font=(await readFile(new URL('fonts/inter-latin-variable.woff2',root))).toString('base64');
const ink='#354033',muted='#737b6b',paper='#f8f6ef';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text=(x,y,s,size=14,anchor='start',fill=ink)=>`<text x="${x}" y="${y}" font-family="Inter,Arial,sans-serif" font-size="${size}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
const path=(d,stroke=ink,width=1.3)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
function entity(schema,name,x,y,w=350,fill='#e1e6d7'){
 const table=schema[name],h=68+table.fields.length*28;
 let svg=`<path d="M${x+1} ${y+2} Q${x+w*.5} ${y-1} ${x+w-1} ${y+1} L${x+w} ${y+h} L${x+2} ${y+h-1} Z" fill="${paper}" stroke="${ink}" stroke-width="1.5"/>`;
 svg+=`<path d="M${x+2} ${y+2} L${x+w-1} ${y+2} L${x+w-1} ${y+44} L${x+2} ${y+44}Z" fill="${fill}"/>`;
 svg+=text(x+18,y+29,name,19)+path(`M${x+2} ${y+45} L${x+w-2} ${y+45}`,'#a6b29a');
 table.fields.forEach((f,i)=>{
  const yy=y+70+i*28;
  const flags=[table.primary.includes(f.name)?'PK':'',table.foreign.some(k=>k.fields.includes(f.name))?'FK':''].filter(Boolean).join('/');
  svg+=text(x+12,yy,flags,9,'start','#7c6656')+text(x+57,yy,f.name,12.5)+text(x+w-12,yy,f.type,10,'end',muted);
 });
 return svg;
}
function relation(d,one,many){return path(d)+text(...one,'1',12,'middle')+text(...many,'0..*',12,'middle');}
async function save(name,title,content,w,h){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(title)}</title><defs><style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}</style></defs><rect width="100%" height="100%" fill="${paper}"/>${content}</svg>`;
 await writeFile(new URL(`reports/${name}.svg`,root),svg);
}
const o=data.schemas.oltp;
await save('library-oltp-erd','OLTP entity relationships and keys',
 text(32,35,'OLTP / the operational model',25)+text(32,64,'PK primary key   ·   FK foreign key   ·   1 to 0..* relationships',12,'start',muted)+
 relation('M382 177 L445 177',[398,163],[425,163])+
 relation('M795 177 L858 177',[810,163],[838,163])+
 relation('M207 280 L207 480',[225,319],[231,466])+
 relation('M1033 252 L1033 375 L620 375 L620 450',[1051,288],[645,436])+
 relation('M382 619 L445 619',[398,605],[425,605])+
 relation('M858 647 L795 647',[842,633],[815,633])+
 entity(o,'MembershipTier',32,100)+entity(o,'Book',445,100)+entity(o,'BookCopy',858,100)+
 entity(o,'Member',32,480)+entity(o,'Loan',445,450,350,'#eadcd0')+entity(o,'Staff',858,480)+
 text(32,830,'BookCopy PK = (BookID, CopySeqNo). Loan PK = (MemberID, BookID, CopySeqNo, StartDatetime).',12)+
 text(32,857,'Source: supplied OLTP_create.sql. A loan refers to one member, one staff member and one physical copy.',12,'start',muted),1240,890);
const d=data.schemas.olap;
await save('library-olap-erd','OLAP star schema and event-time measures',
 text(30,36,'OLAP / one completed loan per fact',25)+text(30,66,'PK primary key   ·   FK foreign key   ·   SK surrogate key',12,'start',muted)+
 relation('M652 382 L652 440',[673,404],[677,427])+
 relation('M405 627 L460 627',[418,613],[442,613])+
 relation('M900 654 L845 654',[885,640],[864,640])+
 relation('M652 930 L652 872 L780 872 L780 844',[675,915],[805,866])+
 entity(d,'Date_Dim',460,90,385,'#dee6e8')+
 entity(d,'Member_Dim',20,440,385)+entity(d,'Loan_Fact',460,440,385,'#eadcd0')+
 entity(d,'BookCopy_Dim',900,440,385)+entity(d,'Staff_Dim',460,930,385,'#dee6e8')+
 text(30,1210,'Unique: Date.Full_Date · Staff.Staff_ID · (Book_ID, Copy_ID) · (Member_ID, Start_Date)',12)+
 text(30,1235,'Fact uniqueness: (BookCopy_SK, Borrow_Datetime). ReturnDatetime is required: open loans stay in OLTP.',12,'start',muted),1310,1270);
const box=(x,y,w,title,sub,fill='#e1e6d7')=>`<path d="M${x+2} ${y} Q${x+w/2} ${y-2} ${x+w} ${y+1} L${x+w-1} ${y+100} L${x} ${y+99}Z" fill="${fill}" stroke="${ink}" stroke-width="1.4"/>${text(x+w/2,y+38,title,17,'middle')}${text(x+w/2,y+67,sub,11,'middle',muted)}`;
await save('library-refresh','Building and swapping a refreshed aggregate',
 text(35,40,'Refresh at the warehouse boundary',23)+
 box(35,100,195,'ETL completes','Loan_Fact snapshot')+box(280,100,195,'Build shadow','Agg_Genre_New','#dee6e8')+
 box(525,100,195,'Swap names','one RENAME statement','#eadcd0')+box(770,100,195,'Clean up','drop old snapshot')+
 path('M232 150 L275 150 M269 145 L275 150 L269 155 M477 150 L520 150 M514 145 L520 150 L514 155 M722 150 L765 150 M759 145 L765 150 L759 155')+
 path('M376 203 L376 272 L622 272 L622 203','#829272')+
 text(500,302,'Readers keep the existing aggregate while its replacement is built.',14,'middle')+
 text(500,348,'Saved implementation: daily 02:00 event, Agg_Genre only. ETL completion is a scheduling assumption.',12,'middle',muted),1000,380);
const cols=['Loan_Fact','Agg_Genre','Agg_DayOfWeek'],rows=['Genre volume / mean duration','Late-return rate by genre','Weekday distribution','Member / tier analysis','Genre × weekday'];
const cells=[[1,1,0],[1,1,0],[1,0,1],[1,0,0],[1,0,0]];
let grid=text(35,40,'A grain is a contract for the questions you can ask',23);
cols.forEach((c,i)=>grid+=text(510+i*170,95,c,14,'middle'));
rows.forEach((r,j)=>{grid+=text(35,150+j*57,r,14);cells[j].forEach((v,i)=>{grid+=`<rect x="${435+i*170}" y="${120+j*57}" width="150" height="45" fill="${v?'#d7e0cc':'#ecece3'}" stroke="#c7cebe"/>`+text(510+i*170,148+j*57,v?'Available':'Not retained',12,'middle',v?ink:muted);});});
grid+=text(35,460,'Design capability matrix, derived from the keys and measures retained by each table.',12,'start',muted);
await save('library-query-coverage','Query coverage at three different grains',grid,1000,490);
console.log('Built OLTP/OLAP ERDs, refresh sequence and query-coverage matrix.');

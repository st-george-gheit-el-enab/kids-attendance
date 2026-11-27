import fs from 'node:fs';
const d=JSON.parse(fs.readFileSync('demo-seed.json','utf8'));
const age=x=>{const[y,m,dd]=x.split('-').map(Number);let a=2026-y;if(1125<m*100+dd)a--;return a;};
const STG=['حضانة','ابتدائي','إعدادي','ثانوي','كلية','شباب'];
const lbl=(s,y)=>s==='حضانة'?(y===1?'كي جي وان':'كي جي تو'):s==='شباب'?'شباب (عام)':['','أولى','تانية','تالتة','رابعة','خامسة','سادسة'][y]+' '+s;
const css=`<meta charset=utf-8><style>body{font:15px sans-serif;background:#101e33;color:#eee;padding:14px;width:700px;direction:rtl}h3{margin:4px 0 10px}td,th{padding:4px 8px;border-bottom:1px solid #345;text-align:right}.b{color:#5AA9E6}.g{color:#F08CB5}table{border-collapse:collapse;width:100%}</style>`;
// panel 1: stage summary
let r1='';for(const st of STG){const f=d.families.filter(x=>x.stage===st);const ys=[...new Set(f.map(x=>x.year))];const k=d.kids.filter(x=>f.some(y=>y.id===x.cls));const s=d.staff.filter(x=>f.some(y=>y.id===x.cls));
 r1+=`<tr><td>${st}</td><td>${st==='شباب'?'عام':ys.length+' سنين'}</td><td>${f.filter(x=>x.sex==='ولاد').length} <span class=b>ولاد</span> / ${f.filter(x=>x.sex==='بنات').length} <span class=g>بنات</span></td><td>${k.length}</td><td>${s.length} (${s.filter(x=>x.leader).length} أمين/ة)</td><td>${Math.min(...k.map(x=>age(x.dob)))}–${Math.max(...k.map(x=>age(x.dob)))}</td></tr>`;}
const ex=d.families.filter(f=>f.year<=1).map(f=>`<span class=${f.sex==='ولاد'?'b':'g'}>${f.name}</span>`).join('، ');
fs.writeFileSync('p1.html',css+`<h3>ملخص البيانات التجريبية: ٣٨ أسرة، ٧٦ طفل، ٥١ حساب (لسه ما اتكتبتش)</h3><table><tr><th>المرحلة<th>السنين<th>الأسر<th>الأطفال<th>الحسابات<th>الأعمار</tr>${r1}</table><p>الكلية أربع سنين بس، والشباب «عام» من غير سنة. كل أسرة نوع واحد، وكل طفل وخادم في أسرة من نفس النوع، وأسماء القديسين مش بتتكرر.</p><p>أمثلة (أول سنة في كل مرحلة): ${ex}</p>`);
// panels 2..: full table in 3 pages of ~13 rows
const rows=d.families.map(f=>{const k=d.kids.filter(x=>x.cls===f.id),t=d.staff.filter(x=>x.cls===f.id);return `<tr><td>${lbl(f.stage,f.year)}</td><td class=${f.sex==='ولاد'?'b':'g'}>${f.name}</td><td>${f.sex}</td><td>${k.map(x=>x.name.split(' ')[0]+' '+age(x.dob)).join('، ')}</td><td>${t.map(x=>x.leader?'أمين/ة':'خادم/ة').join('+')}</td></tr>`});
for(let p=0;p<3;p++)fs.writeFileSync(`p${p+2}.html`,css+`<h3>الأسر (${p+1}/3)</h3><table><tr><th>المرحلة/السنة<th>الأسرة<th>النوع<th>الأطفال (الاسم والسن)<th>الخدام</tr>${rows.slice(p*13,p*13+13).join('')}</table>`);

import fs from 'node:fs';
const d=JSON.parse(fs.readFileSync('demo-seed.json','utf8'));
const age=x=>{const[y,m,dd]=x.split('-').map(Number);let a=2026-y;if(1125<m*100+dd)a--;return a;};
const STG=['حضانة','ابتدائي','إعدادي','ثانوي','كلية','شباب'];
const lbl=(s,y)=>s==='حضانة'?(y===1?'كي جي وان':'كي جي تو'):s==='شباب'?'شباب (عام)':['','أولى','تانية','تالتة','رابعة','خامسة','سادسة'][y]+' '+s;
let rows='';
for(const st of STG){const fs_=d.families.filter(f=>f.stage===st);
 for(const f of fs_){const k=d.kids.filter(x=>x.cls===f.id),t=d.staff.filter(x=>x.cls===f.id);
  rows+=`<tr class="${f.sex==='ولاد'?'b':'g'}"><td>${lbl(st,f.year)}</td><td>${f.name}</td><td>${f.sex}</td><td>${k.length} (${Math.min(...k.map(x=>age(x.dob)))}–${Math.max(...k.map(x=>age(x.dob)))} سنة)</td><td>${t.map(x=>x.leader?'أمين/ة خدمة':'خادم/ة').join('، ')}</td></tr>`;}}
fs.writeFileSync('preview.html',`<meta charset=utf-8><body dir=rtl style="font:14px sans-serif;background:#101e33;color:#eee;padding:12px;width:700px"><h3>معاينة بيانات تجريبية: ٣٨ أسرة، ٧٦ طفل، ٥١ حساب (لسه ما اتكتبتش)</h3><style>td,th{padding:3px 8px;border-bottom:1px solid #345}tr.b td:nth-child(3){color:#5AA9E6}tr.g td:nth-child(3){color:#F08CB5}table{border-collapse:collapse;width:100%}</style><table><tr><th>المرحلة/السنة<th>الأسرة (قديس/ة)<th>النوع<th>الأطفال<th>الخدام</tr>${rows}</table>`);

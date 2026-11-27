// Runs the REAL Code.gs against an in-memory spreadsheet: setClass moves the real
// assignment, famTeacherMove, admin vs leader scope.
import fs from 'fs'; import vm from 'vm'; import crypto from 'crypto';
const src=fs.readFileSync(new URL('../apps-script/Code.gs',import.meta.url),'utf8');
const book={};
const mkSheet=(name,rows)=>{const sh={name,rows,
 getName:()=>name,getLastRow:()=>sh.rows.length,
 getDataRange:()=>({getValues:()=>sh.rows.map(r=>r.slice()).map(r=>{const w=Math.max(...sh.rows.map(x=>x.length));while(r.length<w)r.push('');return r;})}),
 appendRow:r=>{sh.rows.push(r.slice())},deleteRow:n=>{sh.rows.splice(n-1,1)},clearContents:()=>{sh.rows=[]},
 getRange:(r,c,nr=1,nc=1)=>({getValues:()=>{const o=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++)row.push((sh.rows[r-1+i]||[])[c-1+j]??'');o.push(row)}return o},
  setValue:v=>{while(sh.rows.length<r)sh.rows.push([]);const row=sh.rows[r-1];while(row.length<c)row.push('');row[c-1]=v},
  setValues:vs=>{vs.forEach((vr,i)=>{while(sh.rows.length<r+i)sh.rows.push([]);const row=sh.rows[r-1+i];vr.forEach((v,j)=>{while(row.length<c+j)row.push('');row[c-1+j]=v})})}})};book[name]=sh;return sh};
const SS={getSheetByName:n=>book[n]||null,insertSheet:n=>mkSheet(n,[])};
const props={};
const ctx={console,SpreadsheetApp:{openById:()=>SS},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]},getProperties:()=>({...props})})},
 Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(x=>x>127?x-256:x),formatDate:()=>'2026-11-27 12:00'},
 ContentService:{createTextOutput:s=>({s,setMimeType(){return this}}),MimeType:{JSON:1,JAVASCRIPT:2}},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Logger:{log(){}},CacheService:{getScriptCache:()=>({get:()=>null,put(){},remove(){}})}};
vm.createContext(ctx);vm.runInContext(src.replace(/^const /gm,'var '),ctx);
const U=['اسم المستخدم','الاسم','الدور','الفصل المسؤول عنه','الصلاحيات','حالة الحساب','تغيير كلمة السر عند أول دخول','password_hash','perms','by','','leader','stage','sex','','person sex','dob'];
const u=(n,role,cls,perms,sex,lead,st,lsx)=>{const r=Array(19).fill('');r[0]=n;r[1]=n;r[2]=role;r[3]=cls;r[5]='نشط';r[6]='لا';r[8]=perms;r[15]=sex;if(lead){r[11]='نعم';r[12]=st;r[13]=lsx}return r};
mkSheet('المستخدمين',[U,u('admin','مسؤول','كل الفصول','viewAtt,recAtt','ذكر'),u('lead','خادم','مارمينا','viewAtt,recAtt','ذكر',true,'ابتدائي','ولاد'),u('ost','خادم','مارجرجس','viewAtt,recAtt,guardian','ذكر'),u('ostg','خادم','','viewAtt','أنثى')]);
mkSheet('الفصول',[['id','الاسم','لون','خدام','مرحلة','سنة','نوع','demo'],['c1','مارجرجس','#1','','حضانة',1,'ولاد'],['c2','مارمينا','#1','','ابتدائي',1,'ولاد'],['c3','الأنبا أنطونيوس','#1','','ابتدائي',2,'ولاد'],['c4','قديسة مريم','#1','','ابتدائي',1,'بنات'],['c5','مار مرقس','#1','','إعدادي',1,'ولاد']]);
mkSheet('تكليف الأسر',[['الأسرة','النوع','الاستاذ','الصلاحيات'],['c1','school','ost','viewAtt,guardian']]);
mkSheet('المسابقات',[['id','الاسم','المسؤول','المشتركين','النوع'],['main','مسابقة','','c1','family'],['auto','تلقائية','','','family'],['x','فردية','','','individual']]);
mkSheet('الأطفال',[['code','name','cls'],['K1','a','مارجرجس'],['K2','b','مارمينا']]);
const tok=n=>ctx.newToken(ctx.sessOf(ctx.findUserRow(n)),365);
mkSheet('سجل العمليات',[['t','u','a','d']]);
const D=['2026-10-02','2026-10-09','2026-10-16','2026-10-23','2026-10-30'];
mkSheet('الحضور',[['تاريخ','كود','','','حالة','','نوع'],...D.flatMap((d,i)=>[[d,'K1','','',i<1?'حاضر':'غائب','','school'],[d,'K2','','','غائب','','school']])]);
const call=b=>{const r=ctx.handle(b);return r&&r.s?JSON.parse(r.s):r};
const R=[];const ck=(n,o,x='')=>R.push((o?'PASS ':'FAIL ')+n+(o?'':' '+x));
const T={admin:tok('admin'),lead:tok('lead'),ost:tok('ost')};
const st=()=>(book['حالة الافتقاد']?.rows||[]).slice(1).map(r=>r.slice(0,3).join('|'));
let r=call({action:'followSet',token:T.ost,code:'K1',runStart:'2026-10-09',status:'called'});
ck('ostaz sets status for own kid',r.ok&&st().join()==='K1|2026-10-09|called',JSON.stringify(r)+st());
r=call({action:'followSet',token:T.ost,code:'K1',runStart:'2026-10-09',status:'visited'});
ck('update in place (one row)',r.ok&&st().join()==='K1|2026-10-09|visited',st().join());
r=call({action:'followSet',token:T.ost,code:'K2',runStart:'2026-10-02',status:'called'});
ck('ostaz cannot set kid of other family',r.error==='no_permission'&&st().length===1,JSON.stringify(r));
r=call({action:'followSet',token:T.ost,code:'K1',runStart:'2026-10-02',status:'called'});
ck('stale run rejected',r.error==='stale_run',JSON.stringify(r));
r=call({action:'followSet',token:T.ost,code:'K1',runStart:'2026-10-09',status:'bogus'});
ck('bad status rejected',r.error==='bad_status',JSON.stringify(r));
r=call({action:'followSet',token:T.lead,code:'K2',runStart:'2026-10-02',status:'called'});
ck('leader sets kid in his scope',r.ok,JSON.stringify(r));
r=call({action:'followSet',token:T.lead,code:'K1',runStart:'2026-10-09',status:'called'});
ck('leader cannot set kid outside scope',r.error==='no_permission',JSON.stringify(r));
r=call({action:'followSet',token:T.admin,code:'K1',runStart:'2026-10-09',status:'pending'});
ck('admin any kid',r.ok&&st().includes('K1|2026-10-09|pending'),st().join());
let b=call({action:'bootstrap',token:T.ost});
ck('bootstrap returns followStatus only for scoped kids',b.followStatus&&b.followStatus.K1&&!b.followStatus.K2,JSON.stringify(b.followStatus));
b=call({action:'bootstrap',token:T.lead});
ck('leader bootstrap sees K2 status only',b.followStatus&&b.followStatus.K2&&!b.followStatus.K1,JSON.stringify(b.followStatus));
console.log(R.join('\n'));

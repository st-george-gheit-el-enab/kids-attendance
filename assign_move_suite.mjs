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
mkSheet('سجل العمليات',[['t','u','a','d']]);
const tok=n=>ctx.newToken(ctx.sessOf(ctx.findUserRow(n)),365);
const T={admin:tok('admin'),lead:tok('lead'),ost:tok('ost')};
const H=b=>JSON.parse(ctx.handle(b)?.s||JSON.stringify(ctx.handle(b)));
const call=b=>{const r=ctx.handle(b);return r&&r.s?JSON.parse(r.s):r};
const rows=()=>book['تكليف الأسر'].rows.slice(1).map(r=>r.slice(0,4).join('|'));
const R=[];const ck=(n,o,x='')=>R.push((o?'PASS ':'FAIL ')+n+(o?'':' '+x));
// auth refreshes role/perms from sheet; leader flag comes from sessOf of row
let r=call({action:"setClass",token:T.admin,target:"ost",cls:"c3"});if(process.env.DBG2){const lr=ctx.findUserRow("ost");console.log("rows",rows(),lr.v.slice(0,4),ctx._memoOn,JSON.stringify(ctx.famTeachersList()))}
ck('admin setClass c1->c3 ok',r.ok,JSON.stringify(r));
ck('row moved in place keeping perms',JSON.stringify(rows())===JSON.stringify(['c3|school|ost|viewAtt,guardian']),rows().join(','));
r=call({action:'setClass',token:T.admin,target:'ostg',cls:'c4'});
ck('admin setClass new servant creates row w/ derived perms',r.ok&&rows().includes('c4|school|ostg|viewAtt'),rows().join(','));
r=call({action:'setClass',token:T.admin,target:'ostg',cls:'c1'});
ck('gender mismatch rejected, rows untouched',r.error==='gender_mismatch'&&rows().includes('c4|school|ostg|viewAtt'),JSON.stringify(r));
r=call({action:'setClass',token:T.lead,target:'ost',cls:'c5'});
ck('leader cannot move servant to family outside his scope (c5)',r.error==='no_permission'&&rows().includes('c3|school|ost|viewAtt,guardian'),JSON.stringify(r));
r=call({action:'setClass',token:T.lead,target:'ost',cls:'c2'});
ck('leader moves within scope c3->c2 ok',r.ok&&rows().includes('c2|school|ost|viewAtt,guardian'),JSON.stringify(r)+rows().join(','));
// one-tap move
r=call({action:'famTeacherMove',token:T.admin,from:'c2',to:'c1',kind:'school',teacher:'ost'});
ck('admin famTeacherMove c2->c1',r.ok&&rows().includes('c1|school|ost|viewAtt,guardian')&&!rows().includes('c2|school|ost|viewAtt,guardian'),JSON.stringify(r));
r=call({action:'famTeacherMove',token:T.lead,from:'c1',to:'c2',kind:'school',teacher:'ost'});
ck('leader cannot move from family outside scope (c1)',r.error==='no_permission',JSON.stringify(r));
call({action:'famTeacherMove',token:T.admin,from:'c1',to:'c2',kind:'school',teacher:'ost'});
r=call({action:'famTeacherMove',token:T.lead,from:'c2',to:'c5',kind:'school',teacher:'ost'});
ck('leader cannot move to family outside scope (c5)',r.error==='no_permission'&&rows().includes('c2|school|ost|viewAtt,guardian'),JSON.stringify(r));
r=call({action:'famTeacherMove',token:T.lead,from:'c2',to:'c3',kind:'school',teacher:'ost'});
ck('leader moves inside scope c2->c3',r.ok&&rows().includes('c3|school|ost|viewAtt,guardian'),JSON.stringify(r));
r=call({action:'famTeacherMove',token:T.lead,from:'c3',to:'c4',kind:'school',teacher:'ost'});
ck('gender mismatch on move rejected',r.error==='no_permission'||r.error==='gender_mismatch',JSON.stringify(r));
r=call({action:'famTeacherMove',token:T.ost,from:'c3',to:'c2',kind:'school',teacher:'ost'});
ck('ordinary servant cannot move',r.error==='no_permission',JSON.stringify(r));
r=call({action:'famTeacherMove',token:T.admin,from:'c5',to:'c2',kind:'school',teacher:'ost'});
ck('move without existing row -> no_assignment',r.error==='no_assignment',JSON.stringify(r));
// merge onto existing target
call({action:'famTeacherSet',token:T.admin,cls:'c2',kind:'school',teacher:'ost',perms:'all'});
r=call({action:'famTeacherMove',token:T.admin,from:'c3',to:'c2',kind:'school',teacher:'ost'});
ck('move onto already-held family merges (no duplicate)',r.ok&&rows().filter(x=>x.includes('|ost|')).length===1,rows().join(','));
// ---- competition self-subscribe (ostaz of c1 = 'ost' after reset) ----
book['تكليف الأسر'].rows=[book['تكليف الأسر'].rows[0],['c1','school','ost','all']];
const subs=()=>book['المسابقات'].rows.slice(1).map(r=>r[0]+':'+r[3]).join(' ');
r=call({action:'compSubscribe',token:T.ost,id:'x',code:'K1'});
ck('ostaz subscribes his own family kid to individual contest',r.ok&&subs().includes('x:K1'),JSON.stringify(r));
r=call({action:'compSubscribe',token:T.ost,id:'x',code:'K2'});
ck('ostaz cannot subscribe a kid of another family',r.error==='no_permission',JSON.stringify(r));
r=call({action:'compSubscribe',token:T.ost,id:'main',code:'c2'});
ck('ostaz cannot subscribe a family not his (family contest)',r.error==='no_permission',JSON.stringify(r));
call({action:'famTeacherSet',token:T.admin,cls:'c2',kind:'school',teacher:'ost',perms:'all'});
r=call({action:'compSubscribe',token:T.ost,id:'main',code:'c2'});
ck('ostaz subscribes his own family to family contest',r.ok&&subs().includes('main:c1, c2'),JSON.stringify(r)+subs());
r=call({action:'compUnsubscribe',token:T.ost,id:'main',code:'c2'});
ck('ostaz removes his own family',r.ok&&subs().includes('main:c1 '),subs());
r=call({action:'compUnsubscribe',token:T.ost,id:'main',code:'c1'});
ck('ostaz cannot remove the last participant of main (would flip it to everyone)',r.error==='auto_all'&&subs().includes('main:c1'),JSON.stringify(r));
book['المسابقات'].rows[1][3]='';
r=call({action:'compSubscribe',token:T.ost,id:'main',code:'c1'});
ck('ostaz cannot subscribe into an auto-all main (empty subs)',r.error==='auto_all'&&subs().includes('main: '),JSON.stringify(r)+subs());
r=call({action:'compSubscribe',token:T.admin,id:'main',code:'c1'});
ck('admin still can',r.ok,JSON.stringify(r));
console.log(R.join('\n'));
if(process.env.DBG){console.log(JSON.stringify(ctx.classesList()));console.log(JSON.stringify(ctx.sessOf(ctx.findUserRow('lead'))));console.log(rows());}

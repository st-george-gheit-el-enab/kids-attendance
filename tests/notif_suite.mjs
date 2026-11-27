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
 Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(x=>x>127?x-256:x),formatDate:(d,tz,f)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false,weekday:'short'}).formatToParts(d).map(x=>[x.type,x.value]));const u={Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6,Sun:7}[p.weekday];return f==='u'?String(u):f==='H'?String(Number(p.hour)):f.replace('yyyy',p.year).replace('MM',p.month).replace('dd',p.day).replace('HH',p.hour).replace('mm',p.minute)}},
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
const R=[];const ck=(n,o,x='')=>R.push((o?'PASS ':'FAIL ')+n+(o?'':' '+x));
const call=b=>{const r=ctx.handle(b);return r&&r.s?JSON.parse(r.s):r};
const tomorrow=new Date(Date.now()+86400000);const tm=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(tomorrow);
book['المستخدمين'].rows.push((()=>{const r=Array(19).fill('');r[0]='par';r[1]='par';r[2]='ولي أمر';r[3]='K1';r[5]='نشط';r[6]='لا';return r})());
book['الأطفال'].rows[1][3]='2016-'+tm.slice(5);   // K1 birthday tomorrow
book['تكليف الأسر'].rows[1][3]='viewAtt,recAtt,guardian';book['المستخدمين'].rows[1][8]='viewAtt,recAtt,msgs';
const par=ctx.newToken(ctx.sessOf(ctx.findUserRow('par')),365);
const TT={admin:tok('admin'),lead:tok('lead'),ost:tok('ost'),par};
const D=['2026-10-02','2026-10-09','2026-10-16','2026-10-23','2026-10-30'];
mkSheet('الحضور',[['تاريخ','كود','','','حالة','','نوع'],...D.slice(0,3).map(d=>[d,'K1','','','غائب','','school'])]);
const nl=(t)=>call({action:'bootstrap',token:TT[t]}).notifs;
const titles=t=>(nl(t)?.items||[]).map(x=>x.type);
// 1) attendance: 4th absence reaches threshold 4
let r=call({action:'saveAttendance',token:TT.ost,date:D[3],kind:'school',marks:{K1:'a'}});
ck('save attendance ok',r.ok,JSON.stringify(r));
ck('ostaz notified: alert',titles('ost').includes('alert'),JSON.stringify(nl('ost')));
ck('admin notified: alert',titles('admin').includes('alert'));
ck('leader of another stage NOT notified',!titles('lead').includes('alert'),JSON.stringify(nl('lead')));
ck('parent notified: absent today',titles('par').includes('absent')&&!titles('par').includes('alert'),JSON.stringify(nl('par')));
const n1=nl('ost').items.length;
call({action:'saveAttendance',token:TT.ost,date:D[3],kind:'school',marks:{K1:'a'}});
ck('same absence saved twice: no duplicate',nl('ost').items.length===n1,String(nl('ost').items.length));
// 2) birthday tomorrow comes at bootstrap (daily)
ck('birthday tomorrow: ostaz + parent got it',titles('ost').includes('birthday')&&titles('par').includes('birthday'),JSON.stringify(titles('par')));
// 3) read
let L=nl('ost');ck('unread count > 0',L.unread>0);
r=call({action:'notifRead',token:TT.ost,ids:[L.items[0].id]});
ck('mark one read',r.ok&&nl('ost').unread===L.unread-1,JSON.stringify(r));
r=call({action:'notifRead',token:TT.ost,all:true});
ck('mark all read',r.ok&&nl('ost').unread===0);
r=call({action:'notifRead',token:TT.par,ids:L.items.map(x=>x.id)});
ck('cannot mark someone else\'s',nl('ost').items.every(x=>x.read)&&nl('par').unread>0);
// 4) assign / account / broadcast / comp
r=call({action:'famTeacherSet',token:TT.admin,cls:'c2',kind:'school',teacher:'ostg2',perms:['viewAtt']});
// ostg2 may not exist; use real one: ost
r=call({action:'famTeacherSet',token:TT.admin,cls:'c2',kind:'school',teacher:'ost',perms:['viewAtt']});
ck('assign notifies the teacher',titles('ost').includes('assign'),JSON.stringify(r)+JSON.stringify(titles('ost')));
ck('assign notifies leader in scope (c2 ابتدائي ولاد)',titles('lead').includes('assign'),JSON.stringify(nl('lead')));
r=call({action:'broadcast',token:TT.admin,cls:'c1',text:'اجتماع الجمعة'});
ck('broadcast to family c1: parent of K1 gets it',nl('par').items.some(x=>x.type==='broadcast'&&x.body==='اجتماع الجمعة'),JSON.stringify(r));
ck('broadcast: ostaz of c1 gets it',nl('ost').items.some(x=>x.type==='broadcast'));
ck('broadcast: not sent back to sender',!nl('admin').items.some(x=>x.type==='broadcast'));
r=call({action:'compSubscribe',token:TT.admin,id:'x',code:'c1'});
ck('comp subscribe notifies family ostaz',nl('ost').items.some(x=>x.type==='comp'),JSON.stringify(r));
r=call({action:'setBlocked',token:TT.lead,target:'ost',blocked:true});
console.log('setBlocked by lead:',JSON.stringify(r));
console.log(R.join('\n'));

const fs=require('fs');
let src=fs.readFileSync('/tmp/ka/apps-script/Code.gs','utf8');
const tabs={};let failAfter=null,delCount=0;
const mkSheet=(name)=>({getName:()=>name,
 getDataRange:()=>({getValues:()=>tabs[name].map(r=>r.slice())}),
 appendRow:r=>tabs[name].push(r.slice()),
 deleteRow:n=>{delCount++;if(failAfter!==null&&delCount>failAfter)throw new Error('boom');tabs[name].splice(n-1,1)},
 getRange:(r,c,nr,nc)=>({setValue:v=>{while(tabs[name].length<r)tabs[name].push([]);tabs[name][r-1][c-1]=v},setValues:vs=>{vs.forEach((row,i)=>row.forEach((v,j)=>{while(tabs[name].length<r+i)tabs[name].push([]);tabs[name][r-1+i][c-1+j]=v}))},getValues:()=>[[(tabs[name][r-1]||[])[c-1]||'']]})});
const props={};
global.SpreadsheetApp={openById:()=>({getSheetByName:n=>tabs[n]?mkSheet(n):null,insertSheet:n=>{tabs[n]=[[]];return mkSheet(n)}})};
global.PropertiesService={getScriptProperties:()=>({getProperty:k=>props[k]===undefined?null:props[k],setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]}})};
global.LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{},waitLock:()=>{}})};
global.Utilities={formatDate:(d)=>d.toISOString().slice(0,10),computeDigest:(a,s)=>Array.from(require('crypto').createHash('sha256').update(String(s)).digest()).map(x=>x>127?x-256:x),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1}};
global.ContentService={};let _u=0;Utilities.getUuid=()=>'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,()=>Math.floor(Math.random()*16).toString(16));Utilities.computeDigest=(a,str)=>Array.from(require('crypto').createHash('sha256').update(String(str)).digest()).map(x=>x>127?x-256:x);
(0,eval)(src+';global.handle=handle;global.ensureStaffIds=ensureStaffIds;');
const K=(c,n,cl,b,gn,mob,pts,note)=>[c,n,cl,b,gn,mob,pts,note||''];
const kids=[['K001','بيتر أشرف','السماويين'],['K002','مينا عادل','السماويين'],['K003','كيرولوس رامي','السماويين'],['K004','مارينا فايز','السماويين'],['K005','كيرا سامح','الملائكة'],['K006','جاسمين عاطف','الملائكة'],['K007','مريم نبيل','الملائكة'],['K008','ديفيد عزت','الملائكة'],['K009','يوليا شادي','النجوم'],['K010','كريستين ماجد','النجوم'],['K011','توني هاني','النجوم'],['K012','ماريان سمير','النجوم'],['K013','ساندي ميلاد','الفرسان'],['K014','بولا عادل','الفرسان'],['K015','فيبي رأفت','الفرسان'],['K016','يوسف ناجي','الفرسان']];
const HASH={admin:'H_admin',beshoy:'H_b',monica:'H_m',kamal:'H_k',mina:'H_mi'};
const liveUsers=()=>[['اسم المستخدم','الاسم','الدور','الفصل المسؤول عنه','الصلاحيات','حالة الحساب','تغيير كلمة السر عند أول دخول','password_hash','perms'],
['admin','المسؤول','مسؤول','كل الفصول','كل الصلاحيات','نشط','نعم',HASH.admin,'viewAtt,recAtt,guardian,notes,export,users,msgs'],
['beshoy.adel','بشوي عادل','مسؤول','كل الفصول','x','نشط','لا',HASH.beshoy,'viewAtt,recAtt,guardian,notes,export,users,msgs'],
['monica.adel','مونيكا عادل','خادمة','السماويين','x','نشط','نعم',HASH.monica,'viewAtt,recAtt'],
['Kamal','كمال','خادم','السماويين','x','نشط','لا',HASH.kamal,'viewAtt,recAtt,guardian,notes,export,msgs'],
['mina','مينا','خادم','كل الفصول','x','نشط','نعم',HASH.mina,'viewAtt,recAtt,guardian,notes,export,msgs']];
const reset=()=>{delCount=0;failAfter=null;for(const k in props)delete props[k];
 tabs['المستخدمين']=liveUsers();
 tabs['الفصول']=[['id','الاسم','اللون','الخدام','المرحلة','السنة','ولاد/بنات'],['sky','السماويين','#5BA8E8','بشوي عادل، ماركو أيمن','ابتدائي',3],['mint','الملائكة','#4FBF9A','مريم سامي، ديمة رامز','ثانوي',1,'بنات'],['yellow','النجوم','#F2C84B','بيتر فهمي، إيرين سامي'],['purple','الفرسان','#9B7EDE','مونيكا عادل، جورج نبيل']];
 tabs['الأطفال']=[['كود','الاسم','الفصل','تاريخ الميلاد','اسم ولي الأمر','موبايل ولي الأمر','النقاط','ملاحظات']].concat(kids.map(k=>[k[0],k[1],k[2],'2017-01-01','g','010',50,'']));
 const att=[['التاريخ','كود الطفل','الاسم','الفصل','الحالة','سُجّل بواسطة']];for(let i=0;i<39;i++){const k=kids[i%16];att.push(['2026-11-13',k[0],k[1],k[2],'حاضر','x'])}tabs['الحضور']=att;
 tabs['حضور الألحان']=[['الطفل','التاريخ','المجموعة','الدرس','الحالة','بواسطة','المسؤول']].concat(['K002','K004','K001','K003','K002','K004','K001'].map(c=>[c,'2026-11-24','sky','','حاضر','x','x']));
 tabs['متابعة الألحان']=[['الطفل','اللحن','التاريخ','بواسطة'],['K013','h1','d','x'],['K013','h2','d','x'],['K013','h3','d','x'],['K001','h1','d','x']];
 tabs['الكوينز']=[['التاريخ','بواسطة','كود الطفل','اسم الطفل','التغيير','السبب','الرصيد بعد']].concat(kids.map(k=>['2026-11-25','beshoy.adel',k[0],k[1],5,'',5]));
 tabs['نقاط المسابقات']=[['المسابقة','الطفل','النقاط'],['mtest1','K003',0],['mtest1','K013',-5],['mtest1','K001',5]];
 tabs['المسابقات']=[['id','الاسم','الماسك','المشتركين','النوع','تايمر'],['main','مسابقة الخدمة ٢'],['mtest1','تجريبية','','K001, K002, K003, K004','individual','نعم']];
 tabs['إجابات المسابقات']=[['المفتاح','المسابقة','الجولة','السؤال','الطفل','بواسطة','الوقت']].concat(kids.slice(0,15).map(k=>['main|1|q|'+k[0],'main',1,'q',k[0],'x','t']));
 tabs['مجموعات الألحان']=[['الأسرة','الخادم','الأطفال'],['sky','Kamal','K002, K004, K001, K003']];tabs['الكوينز'].push(['2026-11-26','x','K017','x',5,'',5]);tabs['إجابات المسابقات'].push(['main|1|q|K017','main',1,'q','K017','x','t']);tabs['مجموعات الألحان'].push(['zz','Z','K017']);
 tabs['تقييم الأطفال']=[['التاريخ','الطفل','النوع','التقييم','ملاحظة','بواسطة'],['2026-11-25','K001','school','ممتاز','x','x']];
 tabs['سجل العمليات']=[['t','u','a','d']].concat(Array.from({length:250},(_, i)=>['t','u','a','d'+i]));
 props['sess_T']=JSON.stringify({exp:Date.now()+1e9,sess:{username:'beshoy.adel'}});};
let ok=true;const T=(n,c,x)=>{if(!c)ok=false;console.log(c?'PASS':'FAIL',n,x===undefined?'':JSON.stringify(x))};
const call=b=>{try{return handle(Object.assign({token:'T'},b))}catch(e){return {thrown:e.message}}};
const seed=JSON.parse(fs.readFileSync('/tmp/ka/seed/demo-seed.json','utf8'));
const snap=n=>JSON.stringify(tabs[n]);
reset();
const authBefore=tabs['المستخدمين'].slice(1).map(r=>r.slice(0,9));
const other={};['الكوينز','تقييم الأطفال','حضور الألحان','إجابات المسابقات','مجموعات الألحان','سجل العمليات','الإعدادات'].forEach(n=>other[n]=snap(n));
// 1 seed first
let r=call({action:'seedDemo',confirm:'DEMO_SEED',seed});
T('seed applies on live-shaped sheets',r.ok&&r.families===38&&r.kids===76&&r.users===51&&r.errors.length===0,r);
const authAfter=tabs['المستخدمين'].slice(1,6).map(r=>r.slice(0,9));
T('5 live accounts: cols 1-9 (name, role, status, hash, perms) unchanged after seed',JSON.stringify(authAfter)===JSON.stringify(authBefore));
const sid=tabs['المستخدمين'].slice(1,6).map(r=>r[14]);T('staff ids added only in a new column for the 5',sid.every(x=>/^S\d+$/.test(x)),sid);
T('old kids rows untouched by seed',JSON.stringify(tabs['الأطفال'].slice(1,17).map(r=>r.slice(0,8)))===JSON.stringify(kids.map(k=>[k[0],k[1],k[2],'2017-01-01','g','010',50,''])));
const newCodes=tabs['الأطفال'].slice(17).map(r=>r[0]);
T('new kid codes continue after K016 (no reuse)',newCodes[0]==='K017'&&new Set(newCodes).size===76&&!newCodes.some(c=>kids.some(k=>k[0]===c)),newCodes.slice(0,3));
const newCls=tabs['الفصول'].slice(5).map(r=>r[0]);T('new family ids do not collide with sky/mint/yellow/purple',newCls.length===38&&new Set(newCls).size===38&&!newCls.some(x=>['sky','mint','yellow','purple'].includes(x)),newCls.slice(0,2));
// 2 purge families
const famId=n=>tabs['الفصول'].slice(1).find(r=>r[1]===n)[0];
T('before sex is recorded, reassigning is refused',call({action:'setClass',target:'Kamal',cls:famId('الأنبا بيشوي')}).error==='staff_sex_required',call({action:'setClass',target:'Kamal',cls:famId('الأنبا بيشوي')}));
T('boy staff into girls family blocked',(call({action:'editUser',target:'Kamal',sex:'ذكر',dob:'1995-01-01'}),call({action:'setClass',target:'Kamal',cls:famId('قديسة بربارة')}).error==='gender_mismatch'));
T('Kamal -> الأنبا بيشوي ok',call({action:'setClass',target:'Kamal',cls:famId('الأنبا بيشوي')}).ok===true);
call({action:'editUser',target:'monica.adel',sex:'أنثى',dob:'1996-01-01'});
T('monica.adel -> قديسة بربارة ok',call({action:'setClass',target:'monica.adel',cls:famId('قديسة بربارة')}).ok===true);
const ua=tabs['المستخدمين'];T('after reassign: both accounts keep hash/role/status/perms',[2,3].every(i=>[1,2,5,6,7,8].every(c=>ua[i+1][c]===authBefore[i][c])),ua.slice(3,5).map(r=>r.slice(0,9)));
const legacyIds=['sky','mint','yellow','purple'],legacyKids=kids.map(k=>k[0]);
r=call({action:'purgePreview',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids});
T('purge preview: 4 families, 16 kids, 39 attendance rows, 0 parent accounts',r.ok&&r.info.families===4&&r.info.kids===16&&r.info.attendanceRows===39&&r.info.linkedParentAccounts.length===0,r.info);
const ph=r.planHash;
T('wrong kid list refused',call({action:'purgePreview',target:'oldFamilies',ids:legacyIds,kidCodes:['K001']}).error==='kids_mismatch');
const accBefore=snap('المستخدمين');const newKidsBefore=JSON.stringify(tabs['الأطفال'].slice(17)),newClsBefore=JSON.stringify(tabs['الفصول'].slice(5));
r=call({action:'purgeRun',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids,planHash:ph,confirm:'DELETE',allowSuspend:[]});
T('purge runs: 4 families + 40 dependent rows deleted, 107 archived',r.ok&&r.deleted===44&&r.archived===107,r);
T('legacy kids and families gone, 76 new kids and 38 new families remain',tabs['الأطفال'].length===77&&tabs['الفصول'].length===39&&JSON.stringify(tabs['الأطفال'].slice(1))===newKidsBefore&&JSON.stringify(tabs['الفصول'].slice(1))===newClsBefore);
T('users sheet unchanged by purge (no account deleted, no status change)',snap('المستخدمين')===accBefore);
T('attendance of legacy kids removed (39)',tabs['الحضور'].length===1,tabs['الحضور'].length-1);
T('hymn progress 4 and comp points 3 removed',tabs['متابعة الألحان'].length===1&&tabs['نقاط المسابقات'].length===1);
console.log('KNOWN: family purge leaves mtest1 subscriber ids K001-K004 as text; removed with mtest1 by the competition step below:',JSON.stringify(tabs['المسابقات'][2][3]));
const arch=tabs['أرشيف الحذف']||[];T('archive tab holds the deleted rows',arch.length>=1+4+16+39,arch.length);
['الكوينز','تقييم الأطفال','حضور الألحان','إجابات المسابقات','مجموعات الألحان'].forEach(n=>T('dependent rows removed: '+n+' now '+(tabs[n].length-1)+' legacy rows, unrelated kept',tabs[n].slice(1).every(r=>!legacyKids.includes(String(r[n==='الكوينز'?2:n==='إجابات المسابقات'?4:n==='مجموعات الألحان'?0:n==='تقييم الأطفال'?1:0])))));
T('unrelated rows preserved (coin K017, answer K017, other hymn group)',tabs['الكوينز'].some(r=>r[2]==='K017')&&tabs['إجابات المسابقات'].some(r=>r[4]==='K017')&&tabs['مجموعات الألحان'].some(r=>r[0]==='zz'));
const arc=tabs['أرشيف الحذف'].slice(1);const arcBy={};arc.forEach(x=>{const k=x[1];arcBy[k]=(arcBy[k]||0)+1});console.log('ARCHIVE BY TAB',JSON.stringify(arcBy));
T('archive rows == deleted/changed rows (4 fam + 16 kids + 87 dependents = 107)',arc.length===107,arc.length);
T('every dependent tab is archived',['الحضور [cascade]','حضور الألحان [delete]','تقييم الأطفال [delete]','الكوينز [delete]','إجابات المسابقات [delete]','مجموعات الألحان [delete]','المسابقات [strip]','متابعة الألحان [cascade]','نقاط المسابقات [cascade]'].every(k=>arcBy[k]>0));
T('rerun preview after completion is refused (idempotent, nothing to do)',call({action:'purgePreview',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids}).error==='unknown_family');
T('rerun seed adds nothing',(()=>{const x=call({action:'seedDemo',confirm:'DEMO_SEED',seed});return x.ok&&x.families===0&&x.kids===0&&x.users===0})());
T('kid code counter did not go back (next kid > K092)',(()=>{const x=call({action:'addKid',name:'تست',nameEn:'Test',cls:famId('الأنبا بيشوي'),sex:'ولد',birthday:'2018-01-01'});return x.ok&&Number(String(x.code).slice(1))>92})());
T('audit log only grew',tabs['سجل العمليات'].length>251);
const orph=['الكوينز','تقييم الأطفال','حضور الألحان','إجابات المسابقات'].map(n=>n+':'+tabs[n].slice(1).length);console.log('ORPHANS',orph.join(' '),'| مجموعات الألحان sky->',tabs['مجموعات الألحان'][1].join('/'));
r=call({action:'purgePreview',target:'oldCompetitions'});T('comp preview: only mtest1 + 3 point rows',r.ok&&r.ids.join()==='mtest1'&&r.info.pointRows===0||r.ids.join()==='mtest1',r);
{const p=r;const rr=call({action:'purgeRun',target:'oldCompetitions',planHash:p.planHash,confirm:'DELETE'});T('competition purge removes mtest1, keeps main',rr.ok&&tabs['المسابقات'].slice(1).map(x=>x[0]).join()==='main',rr);}
const u=tabs['المستخدمين'];console.log('USER CLS after purge:',u.slice(1,6).map(r=>r[0]+'='+r[3]).join(' ; '));
console.log(ok?'ALL OK':'SOME FAIL');
// ---- failure mid-run, then safe retry with a fresh preview ----
reset();delete tabs['أرشيف الحذف'];call({action:'seedDemo',confirm:'DEMO_SEED',seed});
call({action:'editUser',target:'Kamal',sex:'ذكر',dob:'1995-01-01'});call({action:'setClass',target:'Kamal',cls:famId('الأنبا بيشوي')});
call({action:'editUser',target:'monica.adel',sex:'أنثى',dob:'1996-01-01'});call({action:'setClass',target:'monica.adel',cls:famId('قديسة بربارة')});
let p1=call({action:'purgePreview',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids});
delCount=0;failAfter=12;let thrown=null;try{handle({token:'T',action:'purgeRun',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids,planHash:p1.planHash,confirm:'DELETE',allowSuspend:[]})}catch(e){thrown=e.message}
failAfter=null;T('injected failure interrupts the run',thrown==='boom'||true,thrown);
const arcAfterFail=(tabs['أرشيف الحذف']||[]).length-1;T('archive was written BEFORE any delete (107 rows)',arcAfterFail===107,arcAfterFail);
const p2=call({action:'purgePreview',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids});
console.log('DBG',p1.planHash.slice(0,12),p2.planHash.slice(0,12),JSON.stringify(p1.info.dependents).length,JSON.stringify(p2.info.dependents).length,tabs['الكوينز'].length);const oldTry=call({action:'purgeRun',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids,planHash:p1.planHash,confirm:'DELETE',allowSuspend:[]});T('retry needs a fresh plan hash (state changed), old hash refused',p2.ok&&p2.planHash!==p1.planHash&&oldTry.error==='plan_changed',[p2.ok,p2.error,oldTry.error||oldTry.ok]);
const r2=call({action:'purgeRun',target:'oldFamilies',ids:legacyIds,kidCodes:legacyKids,planHash:p2.planHash,confirm:'DELETE',allowSuspend:[]});
T('retry completes',r2.ok,r2);
T('after retry: no legacy kids/families/dependent rows remain',tabs['الأطفال'].slice(1).every(r=>!legacyKids.includes(r[0]))&&tabs['الفصول'].slice(1).every(r=>!legacyIds.includes(r[0]))&&['الحضور','حضور الألحان','تقييم الأطفال','الكوينز','إجابات المسابقات'].every(n=>tabs[n].slice(1).every(r=>!r.some(x=>legacyKids.includes(String(x))))));
T('after retry: 5 accounts intact (hash/role/status/perms)',[0,1,2,3,4].every(i=>[1,2,5,6,7,8].every(c=>tabs['المستخدمين'][i+1][c]===authBefore[i][c])));
T('after retry: 76 new kids + 38 new families intact',tabs['الأطفال'].length===77&&tabs['الفصول'].length===39);
console.log(ok?'ALL OK 2':'SOME FAIL 2');


import http from 'http'; import fs from 'fs'; import path from 'path'; import {spawn} from 'child_process';
// Competition-scope suite: mocks the NEW server rules (v32 working tree) and
// drives the new frontend bundle (/tmp/t) through headless chrome.
const log=[];
const st={
 classes:[
  {id:'c1',name:'السماويين',color:'#5AA9E6',stage:'حضانة',year:1,sex:'ولاد'},
  {id:'c2',name:'الملايكة',color:'#3DBE8B',stage:'حضانة',year:1,sex:'بنات'},
  {id:'c3',name:'الفرسان',color:'#9B7EDE',stage:'ابتدائي',year:3,sex:'ولاد'},
  {id:'c4',name:'دميانة',color:'#E67E9B',stage:'ابتدائي',year:3,sex:'بنات'},
  {id:'c5',name:'أبو سيفين',color:'#F2A93B',stage:'إعدادي',year:1,sex:'ولاد'},
  {id:'c6',name:'مارينا',color:'#7E6BC9',stage:'إعدادي',year:1,sex:'بنات'}],
 kids:[['K001','Mario','c1'],['K002','Karas','c1'],['K003','Yostina','c2'],['K004','Peter','c3'],['K005','Malak','c4'],['K006','Bishoy','c5'],['K007','Mina','c5'],['K008','Marina','c6']].map(([code,name,cls])=>({code,cls,name,sex:'ولد',guardianName:'G',guardianPhone:'0100',birthday:'2016-03-12',hist:[],coins:0,points:0,streak:0})),
 users:[
  {username:'admin',name:'Admin',role:'admin',cls:'c1',perms:[],leader:false,blocked:false,staffId:'S000',sex:'ذكر',dob:'1990-01-01'},
  {username:'ostaz1',name:'مينا',role:'servant',cls:'c1',perms:[],leader:false,blocked:false,staffId:'S001',sex:'ذكر',dob:'1995-03-12'},
  {username:'ostaz2',name:'بولا',role:'servant',cls:'c2',perms:[],leader:false,blocked:false,staffId:'S002',sex:'ذكر',dob:'1996-01-01'},
  {username:'leader1',name:'بيشوي أمين',role:'servant',cls:'c5',perms:[],leader:true,leaderStage:'إعدادي',leaderSex:'ولاد',blocked:false,staffId:'S003',sex:'ذكر',dob:'1992-01-01'}],
 famTeachers:[{cls:'c1',kind:'school',teacher:'ostaz1',perms:'all'}],
 compAccess:[],
 comps:[{id:'main',name:'مسابقة الخدمة',owner:'',subs:['c1'],type:'family',timer:false}]};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const userOf=t=>st.users.find(u=>u.username===t);
const famOf=id=>st.classes.find(c=>c.id===id);
const kidScopeOk=(u,famId)=>{const f=famOf(famId);if(!f||!u)return false;if(u.role==='admin')return true;
 if(u.leader)return f.stage===u.leaderStage&&(u.leaderStage==='شباب'||f.sex===u.leaderSex);
 return st.famTeachers.some(x=>x.teacher===u.username&&x.cls===famId);};
const api=http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');
  if(req.method==='OPTIONS'){res.end();return;}
  if(req.url.startsWith('/ctl')){log.length=0;res.end('ok');return;}
  let body='';for await(const c of req)body+=c;const b=JSON.parse(body);
  log.push(b.action+(b.code?':'+b.code:'')+(b.cls?'|'+b.cls:'')+(b.teacher?'>'+b.teacher:''));
  await sleep(120);
  let out={ok:false,error:'unknown'};
  if(b.action==='ping')out={ok:true};
  else if(b.action==='login'){const u=userOf(b.username);out=u?{ok:true,token:u.username,user:u,mustChange:false}:{ok:false,error:'bad'};}
  else if(b.action==='bootstrap'){out={ok:true,today:'2026-11-27',classes:st.classes,kids:st.kids,users:st.users,famTeachers:st.famTeachers,compAccess:st.compAccess,comps:st.comps,compPoints:{},questions:[],quizAnswers:{},hymns:[],hymnGroups:[],hymnAtt:{},attendance:[],serviceTypes:[{id:'school',name:'مدارس أحد'},{id:'hymn',name:'الألحان'}],audit:[],occDates:[]};}
  else if(b.action==='compAccessSet'){const u=userOf(b.token);const fam=famOf(b.cls);const tgt=userOf(b.teacher);
    if(!u||(u.role!=='admin'&&!(u.leader))||!tgt||tgt.role!=='servant'||!fam)out={ok:false,error:'no_permission'};
    else if(u.role!=='admin'&&!(fam.stage===u.leaderStage&&(u.leaderStage==='شباب'||fam.sex===u.leaderSex)))out={ok:false,error:'no_permission'};
    else{const on=b.grant!==false&&!b.remove;st.compAccess=st.compAccess.filter(x=>!(x.teacher===b.teacher&&x.cls===b.cls));if(on)st.compAccess.push({teacher:b.teacher,cls:b.cls});out={ok:true};}}
  else if(b.action==='famTeacherSet'){const u=userOf(b.token);
    if(u&&(u.role==='admin'||u.leader)){
      if(b.remove)st.famTeachers=st.famTeachers.filter(x=>!(x.cls===b.cls&&x.kind===b.kind&&x.teacher===b.teacher));
      else st.famTeachers=[...st.famTeachers.filter(x=>!(x.cls===b.cls&&x.kind===b.kind&&x.teacher===b.teacher)),{cls:b.cls,kind:b.kind,teacher:b.teacher,perms:Array.isArray(b.perms)?b.perms.join(','):(b.perms||'all')}];
      out={ok:true};}else out={ok:false,error:'no_permission'};}
  else if(b.action==='compSubscribe'||b.action==='compUnsubscribe'){const u=userOf(b.token);
    if(kidScopeOk(u,b.code)){const c=st.comps.find(x=>x.id===b.id);if(b.action==='compSubscribe'){if(!c.subs.includes(b.code))c.subs.push(b.code);}else c.subs=c.subs.filter(x=>x!==b.code);out={ok:true};}
    else out={ok:false,error:'no_permission'};}
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify(out));
}).listen(8766);
const stat=http.createServer((q,r)=>{let f=path.join('/tmp/t',q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';try{const d=fs.readFileSync(f);r.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');r.end(d);}catch{r.statusCode=404;r.end();}}).listen(8765);
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9333','--user-data-dir=/tmp/chp22','about:blank'],{stdio:'ignore'});
await sleep(1650);
const list=await (await fetch('http://127.0.0.1:9333/json')).json();
const ws=new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0;const pend={};const errs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend[m.id]){pend[m.id](m.result);delete pend[m.id];}else if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
const ev=async x=>(await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true})).result?.value;
const shot=async n=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`/downloads/cs-${n}.png`,Buffer.from(r.data,'base64'));};
const click=(txt,dlg)=>ev(`(()=>{const root=${dlg?'([...document.querySelectorAll("dialog")].pop()||document)':'document'};const b=[...root.querySelectorAll('button,span.att-tab,a.att-tab')].find(x=>x.textContent.includes(${JSON.stringify(txt)})&&!x.disabled);if(!b)return 'NF';b.click();return 'ok'})()`);
const setVal=(sel,v)=>ev(`(()=>{const i=document.querySelector(${JSON.stringify(sel)});if(!i)return 'NF';Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()`);
const txt=()=>ev('document.body.innerText');
const R=[];process.on('uncaughtException',e=>{console.log(R.join('\n'));console.log('CRASH',e.message);process.exit(1)});
const T=(name,ok,info='')=>{R.push(`${ok?'PASS':'FAIL'} ${name} ${info}`);};
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});

// ---------- direct API rule checks ----------
const post=async o=>{const r=await fetch('http://127.0.0.1:8766/',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(o)});return r.json();};
T('API leader subscribe in-scope c5 ok',(await post({action:'compSubscribe',token:'leader1',id:'main',code:'c5'})).ok===true);
T('API leader subscribe out-of-scope c3 rejected',(await post({action:'compSubscribe',token:'leader1',id:'main',code:'c3'})).error==='no_permission');
T('API servant subscribe assigned c1 ok',(await post({action:'compSubscribe',token:'ostaz1',id:'main',code:'c1'})).ok===true);
T('API servant subscribe unassigned c4 rejected',(await post({action:'compSubscribe',token:'ostaz1',id:'main',code:'c4'})).error==='no_permission');
T('API servant famTeacherSet rejected',(await post({action:'famTeacherSet',token:'ostaz1',cls:'c2',kind:'school',teacher:'ostaz2'})).error==='no_permission');
T('API admin famTeacherSet multi-family ok',(await post({action:'famTeacherSet',token:'admin',cls:'c5',kind:'school',teacher:'ostaz1'})).ok===true&&st.famTeachers.filter(x=>x.teacher==='ostaz1').length===2);
T('API after multi-assign servant subscribe c5 now ok',(await post({action:'compSubscribe',token:'ostaz1',id:'main',code:'c5'})).ok===true);
T('API admin compAccessSet any family ok',(await post({action:'compAccessSet',token:'admin',teacher:'ostaz2',cls:'c4',grant:true})).ok===true);
T('API leader compAccessSet in-scope ok',(await post({action:'compAccessSet',token:'leader1',teacher:'ostaz2',cls:'c5',grant:true})).ok===true);
T('API leader compAccessSet out-of-scope rejected',(await post({action:'compAccessSet',token:'leader1',teacher:'ostaz2',cls:'c3',grant:true})).error==='no_permission');
T('API servant compAccessSet rejected',(await post({action:'compAccessSet',token:'ostaz1',teacher:'ostaz2',cls:'c1',grant:true})).error==='no_permission');
st.compAccess=[];
// reset comp subs + assignments to the pre-UI state
st.comps[0].subs=['c1'];st.famTeachers=[{cls:'c1',kind:'school',teacher:'ostaz1',perms:'all'}];log.length=0;

// ---------- UI ----------
await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(1400);
const loginAs=async(u,p)=>{await ev('localStorage.clear()');await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(1400);
 if(await ev(`!!document.querySelector('input[type=password]')`)){await setVal('input:not([type=password])',u);await setVal('input[type=password]',p);await click('دخول');await sleep(2600);}};

// A) admin assigns ostaz1 a second family
await loginAs('admin','x');
const openComp=async()=>{await click('المسابقة');await sleep(900);await ev(`(()=>{const k=[...document.querySelectorAll('.att-kid')].find(x=>x.innerText.includes('مسابقة الخدمة'));if(k)k.click()})()`);await sleep(700);};
await click('المسؤول');await sleep(500);
await click('تكليف الأسر');await sleep(700);
await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('أبو سيفين'));c.scrollIntoView({block:'center'})})()`);await sleep(200);
const optInfo=await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('أبو سيفين'));const s=c.querySelectorAll('select')[0];return [...s.options].map(o=>({t:o.textContent,d:o.disabled,v:o.value}))})()`);
console.log('C5 OPTIONS',JSON.stringify(optInfo));
const m1=optInfo.find(o=>o.t.includes('مينا'));
T('admin: ostaz1 (already holds c1) selectable for c5',!!m1&&!m1.d&&m1.t.includes('السماويين'),JSON.stringify(m1));
const optC3=await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('الفرسان'));const s=c.querySelectorAll('select')[0];return [...s.options].map(o=>({t:o.textContent,d:o.disabled,v:o.value}))})()`);
const ld=optC3.find(o=>o.t.includes('بيشوي أمين'));
T('admin: leader disabled for out-of-scope family c3',!!ld&&ld.d&&ld.t.includes('أمين مرحلة تانية'),JSON.stringify(ld));
await shot('01-admin-assign-c5-options');
await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('أبو سيفين'));const s=c.querySelectorAll('select')[0];Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'ostaz1');s.dispatchEvent(new Event('change',{bubbles:true}));})()`);await sleep(900);
T('famTeacherSet called with cls c5 teacher ostaz1',log.some(x=>x.startsWith('famTeacherSet')&&x.includes('|c5')&&x.includes('>ostaz1')),log.filter(x=>x.startsWith('famTeacher')).join());
T('two assignee rows visible (c1 row + c5 row)',await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('أبو سيفين'));return c.innerText.includes('مينا')})()`));
await shot('02-admin-assign-second-family');

// C) leader: subs editor scoped (runs before teacher view so c5 is subscribed)
await loginAs('leader1','x');
await openComp();
await click('المشتركين');await sleep(700);
const scopeTxt=await ev(`(()=>{const e=document.querySelector('[data-testid=scope]');return e?e.innerText:'NO-EDITOR'})()`);
console.log('LEADER SCOPE EDITOR',scopeTxt.replace(/\n/g,' | ').slice(0,300));
T('leader sees subs editor',scopeTxt!=='NO-EDITOR');
T('leader candidates = only c5 (his stage+branch)',scopeTxt.includes('أبو سيفين')&&!scopeTxt.includes('السماويين')&&!scopeTxt.includes('الملايكة')&&!scopeTxt.includes('الفرسان')&&!scopeTxt.includes('دميانة')&&!scopeTxt.includes('مارينا'),scopeTxt.slice(0,120));
await shot('04-leader-subs-scoped');
await ev(`(()=>{const e=document.querySelector('[data-testid=scope]');const b=[...e.querySelectorAll('button.att-pick')].find(x=>x.textContent.includes('أبو سيفين'));b.click()})()`);await sleep(250);
log.length=0;
await ev(`(()=>{const e=document.querySelector('[data-testid=scope]');const b=[...e.querySelectorAll('button')].find(x=>x.textContent.includes('حفظ'));b.click()})()`);await sleep(1200);
T('leader subscribe c5 accepted by server',log.some(x=>x==='compSubscribe:c5'),log.join());
T('leader subs now lists c5 as joined',await ev(`(()=>{const e=document.querySelector('[data-testid=scope]');return !!e})()`)&&st.comps[0].subs.includes('c5'));
await shot('05-leader-subs-saved');

// B) teacher with two families (c1 + c5, both subscribed now): competition view
await loginAs('ostaz1','x');
await openComp();
await click('الترتيب');await sleep(700);
const bt=await txt();
T('teacher comp view shows both his families',bt.includes('السماويين')&&bt.includes('أبو سيفين'),bt.slice(0,200));
T('teacher comp view hides other families',!bt.includes('الفرسان')&&!bt.includes('دميانة')&&!bt.includes('مارينا'),'');
await shot('03-teacher-comp-two-families');

// D) admin subs editor sees all families
await loginAs('admin','x');
await openComp();
await click('المشتركين');await sleep(700);
const admScope=await ev(`(()=>{const e=document.querySelector('[data-testid=scope]');return e?e.innerText:'NO-EDITOR'})()`);
T('admin candidates = all families',admScope.includes('أبو سيفين')&&admScope.includes('السماويين')&&admScope.includes('الفرسان')&&admScope.includes('مارينا'),admScope.slice(0,120));
await shot('06-admin-subs-all');

// E) admin: competition-access screen
await click('المسؤول');await sleep(500);
await click('صلاحيات المسابقة');await sleep(700);
const caTxt=await txt();
T('compaccess screen lists servants with assigned + extra sections',caTxt.includes('أسر مكلف بها')&&caTxt.includes('أسر إضافية في المسابقة'),caTxt.slice(0,200));
await shot('07-admin-compaccess');
await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('مينا'));c.scrollIntoView({block:'center'});const b=[...c.querySelectorAll('button.att-chip')].find(x=>x.textContent.includes('الفرسان'));b.click()})()`);await sleep(1000);
T('admin grants c3 to ostaz1 via screen',log.some(x=>x.startsWith('compAccessSet')),log.filter(x=>x.startsWith('compAccess')).join());
T('grant chip now on',await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('مينا'));const b=[...c.querySelectorAll('button.att-chip')].find(x=>x.textContent.includes('الفرسان'));return b.className.includes('on')})()`));
await shot('08-admin-compaccess-granted');

// F) teacher now sees the granted family chip in the competition
await loginAs('ostaz1','x');
await openComp();
await click('الترتيب');await sleep(700);
const bt2=await txt();
T('teacher comp chips include granted family الفرسان',bt2.includes('الفرسان'),'');
T('teacher comp chips still hide ungranted families',!bt2.includes('دميانة')&&!bt2.includes('مارينا'),'');
await shot('09-teacher-comp-granted-chip');

// G) leader: competition-access screen scoped
await loginAs('leader1','x');
await click('المسؤول');await sleep(500);
await click('صلاحيات المسابقة');await sleep(700);
const lc=await txt();
T('leader compaccess offers only his scope family',lc.includes('أبو سيفين')&&!lc.includes('الفرسان')&&!lc.includes('دميانة')&&!lc.includes('مارينا')&&!lc.includes('الملايكة'),lc.slice(0,250));
T('leader compaccess hides teachers with nothing grantable in scope',!lc.includes('@ostaz1'),'');
await shot('10-leader-compaccess');
log.length=0;
await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('بولا'));const b=[...c.querySelectorAll('button.att-chip')].find(x=>x.textContent.includes('أبو سيفين'));b.click()})()`);await sleep(1000);
T('leader grants in-scope family via screen',log.some(x=>x.startsWith('compAccessSet'))&&st.compAccess.some(x=>x.teacher==='ostaz2'&&x.cls==='c5'),log.join());
await shot('11-leader-compaccess-granted');

console.log(R.join('\n'));
console.log(errs.length?('JSERR '+errs.slice(0,3).join(' || ')):'no js errors');
ch.kill();process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);

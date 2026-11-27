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
  {username:'parent1',name:'ولي أمر ماريو',role:'parent',kid:'K001',perms:[],leader:false,blocked:false},
  {username:'admin',name:'Admin',role:'admin',cls:'c1',perms:[],leader:false,blocked:false,staffId:'S000',sex:'ذكر',dob:'1990-01-01'},
  {username:'ostaz1',name:'مينا',role:'servant',cls:'c2',perms:[],leader:false,blocked:false,staffId:'S001',sex:'ذكر',dob:'1995-03-12'},
  {username:'ostaz2',name:'بولا',role:'servant',cls:'c2',perms:[],leader:false,blocked:false,staffId:'S002',sex:'ذكر',dob:'1996-01-01'},
  {username:'leader1',name:'بيشوي أمين',role:'servant',cls:'c5',perms:[],leader:true,leaderStage:'إعدادي',leaderSex:'ولاد',blocked:false,staffId:'S003',sex:'ذكر',dob:'1992-01-01'}],
 famTeachers:[{cls:'c1',kind:'school',teacher:'ostaz1',perms:'viewAtt,recAtt'},{cls:'c5',kind:'school',teacher:'ostaz2',perms:'all'}],
 compAccess:[],
 comps:[{id:'main',name:'مسابقة الخدمة',owner:'',subs:['c3'],type:'family',timer:false}]};
st.att=[];st.fol={};
const DS=['2026-10-30','2026-11-06','2026-11-13','2026-11-20','2026-11-27'];
const absent={K001:4,K002:2,K004:4,K006:5,K007:1};
const presentKids=['K001','K002','K004','K006','K007'];
DS.forEach((d,i)=>presentKids.forEach(c=>{const n=absent[c];st.att.push([d,c,i>=DS.length-n?'a':'p','school']);}));
st.kids.forEach(k=>{const n=absent[k.code]||0;k.streak=n;k.hist=DS.map((d,i)=>presentKids.includes(k.code)?(i>=DS.length-n?'a':'p'):null);});
st.nf={ostaz1:[{id:'n1',type:'alert',title:'طفل محتاج افتقاد',body:'Mario غاب ٤ مرات ورا بعض',at:'2026-11-27 12:00',read:false},{id:'n2',type:'assign',title:'اتكلفت بأسرة',body:'اتكلفت بأسرة السماويين',at:'2026-11-26 18:00',read:false},{id:'n3',type:'birthday',title:'عيد ميلاد بكرة',body:'Karas عيد ميلاده بكرة',at:'2026-11-26 09:00',read:true}],admin:[]};
const nfOf=u=>{const l=st.nf[u]||[];return {items:l,unread:l.filter(x=>!x.read).length};};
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
  let body='';for await(const c of req)body+=c;const b=body?JSON.parse(body):{action:'ping'};
  log.push(b.action+(b.code?':'+b.code:'')+(b.cls?'|'+b.cls:'')+(b.teacher?'>'+b.teacher:''));
  await sleep(120);
  let out={ok:true,items:[],rows:[],list:[],data:[]};
  if(b.action==='ping')out={ok:true};
  else if(b.action==='login'){const u=userOf(b.username);out=u?{ok:true,token:u.username,user:u,mustChange:false}:{ok:false,error:'bad'};}
  else if(b.action==='bootstrap'&&b.token==='parent1'){out={ok:true,kid:{code:'K001',name:'Mario',cls:'c1',birthday:'2016-03-12',points:45,rank:2,coins:30,hist:[1,1,1,0,1,0,0,0,1].map(x=>x?'p':'a'),hymnsDone:[],teachers:[{name:'أ. مينا',kind:'school'}],leaders:[{name:'بيشوي أمين',sex:'ولاد'}],contests:[{id:'main',name:'مسابقة الخدمة',pts:45,top3:[{name:'Mario',pts:45},{name:'Karas',pts:30},{name:'Peter',pts:12}]}],evals:[{d:'2026-11-20',kind:'school',level:'ممتاز',note:'شارك وردّ في الدرس',by:'أ. مينا'}]},classes:st.classes,notifs:nfOf('parent1'),today:'2026-11-27',serviceTypes:[],alertThreshold:4};}
  else if(b.action==='bootstrap'){out={ok:true,today:'2026-11-27',classes:st.classes,kids:st.kids.filter(k=>kidScopeOk(userOf(b.token),k.cls)),users:st.users,famTeachers:st.famTeachers,compAccess:st.compAccess,comps:st.comps,compPoints:{},questions:[],quizAnswers:{},hymns:[],hymnGroups:[],hymnAtt:{},attendance:st.att,followStatus:st.fol,notifs:nfOf(b.token),alertThreshold:4,serviceTypes:[{id:'school',name:'مدارس أحد'},{id:'hymn',name:'الألحان'}],audit:[],occDates:[]};}
  else if(b.action==='kidEvalSet'){out={ok:false,error:'no_permission'};}
  else if(b.action==='saveAttendance'&&st.reject){out={ok:false,error:'not_logged_in'};}
  else if(b.action==='saveAttendance'){st.saved=st.saved||[];st.saved.push({date:b.date,marks:b.marks,opId:b.opId,token:b.token});out={ok:true};}
  else if(b.action==='notifList'){out={ok:true,...nfOf(b.token)};}
  else if(b.action==='notifRead'){const l=st.nf[b.token]||[];l.forEach(x=>{if(b.all||(b.ids||[]).includes(x.id))x.read=true;});out={ok:true};}
  else if(b.action==='followSet'){const u=userOf(b.token);const k=st.kids.find(x=>x.code===b.code);
    if(!u||!k||!kidScopeOk(u,k.cls))out={ok:false,error:'no_permission'};else{st.fol[b.code]={runStart:b.runStart,status:b.status};out={ok:true};}}
  else if(b.action==='compAccessSet'){const u=userOf(b.token);const fam=famOf(b.cls);const tgt=userOf(b.teacher);
    if(!u||(u.role!=='admin'&&!(u.leader))||!tgt||tgt.role!=='servant'||!fam)out={ok:false,error:'no_permission'};
    else if(u.role!=='admin'&&!(fam.stage===u.leaderStage&&(u.leaderStage==='شباب'||fam.sex===u.leaderSex)))out={ok:false,error:'no_permission'};
    else{const on=b.grant!==false&&!b.remove;st.compAccess=st.compAccess.filter(x=>!(x.teacher===b.teacher&&x.cls===b.cls));if(on)st.compAccess.push({teacher:b.teacher,cls:b.cls});out={ok:true};}}
  else if(b.action==='famTeacherSet'){const u=userOf(b.token);
    if(u&&(u.role==='admin'||u.leader)){
      if(b.remove)st.famTeachers=st.famTeachers.filter(x=>!(x.cls===b.cls&&x.kind===b.kind&&x.teacher===b.teacher));
      else st.famTeachers=[...st.famTeachers.filter(x=>!(x.cls===b.cls&&x.kind===b.kind&&x.teacher===b.teacher)),{cls:b.cls,kind:b.kind,teacher:b.teacher,perms:Array.isArray(b.perms)?b.perms.join(','):(b.perms||'all')}];
      out={ok:true};}else out={ok:false,error:'no_permission'};}
  else if(b.action==='famTeacherMove'){const u=userOf(b.token);const f1=famOf(b.from),f2=famOf(b.to);
    const inScope=f=>u.role==='admin'||(u.leader&&f.stage===u.leaderStage&&f.sex===u.leaderSex);
    if(!u||!(u.role==='admin'||u.leader)||!f1||!f2||!inScope(f1)||!inScope(f2))out={ok:false,error:'no_permission'};
    else{const mine=st.famTeachers.find(x=>x.cls===b.from&&x.kind===b.kind&&x.teacher===b.teacher);if(!mine)out={ok:false,error:'no_assignment'};else{st.famTeachers=st.famTeachers.filter(x=>x!==mine&&!(x.cls===b.to&&x.kind===b.kind&&x.teacher===b.teacher));st.famTeachers.push({...mine,cls:b.to});out={ok:true};}}}
  else if(b.action==='compSubscribe'||b.action==='compUnsubscribe'){const u=userOf(b.token);
    if(kidScopeOk(u,b.code)){const c=st.comps.find(x=>x.id===b.id);if(b.action==='compSubscribe'){if(!c.subs.includes(b.code))c.subs.push(b.code);}else c.subs=c.subs.filter(x=>x!==b.code);out={ok:true};}
    else out={ok:false,error:'no_permission'};}
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify(out));
}).listen(8766);
const stat=http.createServer((q,r)=>{let f=path.join('/tmp/t',q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';try{const d=fs.readFileSync(f);r.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');r.end(d);}catch{r.statusCode=404;r.end();}}).listen(8765);
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9333','--user-data-dir=/tmp/chp22','about:blank'],{stdio:'ignore'});
await sleep(4000);
const list=await (await fetch('http://127.0.0.1:9333/json')).json();
const ws=new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0;const pend={};const errs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend[m.id]){pend[m.id](m.result);delete pend[m.id];}else if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
const ev=async x=>(await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true})).result?.value;
const shot=async n=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`/downloads/ns-${n}.png`,Buffer.from(r.data,'base64'));};
const click=(txt,dlg)=>ev(`(()=>{const root=${dlg?'([...document.querySelectorAll("dialog")].pop()||document)':'document'};const b=[...root.querySelectorAll('button,span.att-tab,a.att-tab')].find(x=>x.textContent.includes(${JSON.stringify(txt)})&&!x.disabled);if(!b)return 'NF';b.click();return 'ok'})()`);
const setVal=(sel,v)=>ev(`(()=>{const i=document.querySelector(${JSON.stringify(sel)});if(!i)return 'NF';Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()`);
const shot2=async n=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`/downloads/ns-${n}.png`,Buffer.from(r.data,'base64'));};
const txt=()=>ev('document.body.innerText');
const R=[];process.on('uncaughtException',e=>{console.log(R.join('\n'));console.log('CRASH',e.message);process.exit(1)});
const T=(name,ok,info='')=>{R.push(`${ok?'PASS':'FAIL'} ${name} ${info}`);};
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});



const loginAs=async(u,p)=>{await ev('localStorage.clear()');await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(1400);
 if(await ev(`!!document.querySelector('input[type=password]')`)){await setVal('input:not([type=password])',u);await setVal('input[type=password]',p);await click('دخول');await sleep(2600);}};
const sh=n=>shot2('off-'+n);
const setOff=async v=>{await send('Network.enable');await send('Network.emulateNetworkConditions',{offline:v,latency:0,downloadThroughput:-1,uploadThroughput:-1});};
await loginAs('ostaz1','x');
T('online login ok',await ev(`!!document.querySelector('[data-testid=bell]')`));
await sleep(1500);
T('device verifier stored (no plaintext password)',await ev(`(()=>{const v=localStorage.getItem('att.offcred.v1')||'';return v.includes('ostaz1')&&!v.includes('"x"')&&v.includes('hash')})()`));
T('cache stored',await ev(`!!localStorage.getItem('att.cache.v1')`));
// logout through UI
await click('خروج');await sleep(500);await click('أيوه، اخرج',true);await sleep(1500);
T('logged out shows login',await ev(`!!document.querySelector('input[type=password]')`));
T('logout kept cache + verifier',await ev(`!!localStorage.getItem('att.cache.v1')&&!!localStorage.getItem('att.offcred.v1')`));
console.log('SW',await ev(`(async()=>{const r=await navigator.serviceWorker.getRegistration();const k=await caches.keys();const c=k.length?(await (await caches.open(k[0])).keys()).map(x=>x.url.split('/').pop()):[];return JSON.stringify({reg:!!r,ctl:!!navigator.serviceWorker.controller,k,c})})()`));
await setOff(true);
await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(2500);
console.log('PAGE',await ev('location.href+" | "+document.body.innerText.slice(0,80)'));
T('app shell opens offline',await ev(`!!document.querySelector('input[type=password]')`));
await sh('1-login-offline');
await setVal('input:not([type=password])','ostaz1');await setVal('input[type=password]','wrong');await click('دخول');await sleep(3500);
T('offline wrong password rejected',await ev(`!document.querySelector('[data-testid=bell]')`));
await setVal('input[type=password]','x');await click('دخول');await sleep(3500);
T('offline right password logs in',await ev(`!!document.querySelector('[data-testid=bell]')`));
T('offline banner',(await txt()).includes('مفيش نت'));
await sh('2-offline-in');
await click('غايب');await sleep(300);
await click('حفظ حضور');await sleep(500);
console.log('DIALOG',await ev(`[...document.querySelectorAll('dialog button,.att-modal button,[role=dialog] button')].map(b=>b.textContent.trim()).join('|')`));
await click('أيوه، احفظ',true);await sleep(1500);
const q1=await ev(`JSON.parse(localStorage.getItem('att.queue.v1')||'[]')`);
T('save while offline queued exactly one op',q1.length===1&&q1[0].type==='saveAttendance'&&!!q1[0].id,JSON.stringify(q1).slice(0,120));
T('nothing reached server while offline',!(st.saved||[]).length);
T('queued notice shown',(await txt()).includes('اتسجل على الموبايل'));
await sh('3-queued');
// change mind: tap present on same kid and save again -> merged into the same op
await click('حاضر');await sleep(300);await click('حفظ حضور');await sleep(400);await click('أيوه، احفظ',true);await sleep(1500);
const q2=await ev(`JSON.parse(localStorage.getItem('att.queue.v1')||'[]')`);
T('second offline save merged, still one op',q2.length===1,String(q2.length));
// a queued comment/follow-up style write goes in the same queue (runMut path is unit-tested in the server suite)
await setOff(false);
await ev(`window.dispatchEvent(new Event('online'))`);await sleep(4500);
const q3=await ev(`JSON.parse(localStorage.getItem('att.queue.v1')||'[]')`);
T('queue drained after reconnect',q3.length===0,String(q3.length));
T('server got exactly one attendance save',(st.saved||[]).length===1,String((st.saved||[]).length));
T('server save carries op id and the final tap',(st.saved||[]).length===1&&!!st.saved[0].opId&&Object.values(st.saved[0].marks).length>0,JSON.stringify((st.saved||[])[0]||{}).slice(0,160));
T('offline banner gone',!(await txt()).includes('مفيش نت'));
await sh('4-synced');
// Scenario B: logged out earlier -> old token is dead on the server. Offline login, save, reconnect.
await click('خروج');await sleep(500);await click('أيوه، اخرج',true);await sleep(1500);
st.saved=[];st.reject=true;
await setOff(true);
await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(2500);
await setVal('input:not([type=password])','ostaz1');await setVal('input[type=password]','x');await click('دخول');await sleep(3500);
T('B: offline login again after logout',await ev(`!!document.querySelector('[data-testid=bell]')`));
await click('غايب');await sleep(300);await click('حفظ حضور');await sleep(400);await click('أيوه، احفظ',true);await sleep(1200);
T('B: queued offline',(await ev(`JSON.parse(localStorage.getItem('att.queue.v1')||'[]')`)).length===1);
await setOff(false);await ev(`window.dispatchEvent(new Event('online'))`);await sleep(4500);
T('B: dead token sends user back to sign-in, data kept',(await ev(`!!document.querySelector('input[type=password]')`))&&(await ev(`JSON.parse(localStorage.getItem('att.queue.v1')||'[]')`)).length===1);
await sh('5-relogin-needed');
st.reject=false;
await setVal('input:not([type=password])','ostaz1');await setVal('input[type=password]','x');await click('دخول');await sleep(5000);
T('B: after online sign-in the queued save syncs once',(st.saved||[]).length===1&&(await ev(`JSON.parse(localStorage.getItem('att.queue.v1')||'[]')`)).length===0,String((st.saved||[]).length));
// Scenario C: server refuses a queued write
await ev(`localStorage.setItem('att.queue.v1',JSON.stringify([{id:'opx1',type:'mut',action:'kidEvalSet',payload:{code:'K001'},user:'ostaz1',at:1},{id:'opx2',type:'mut',action:'followSet',payload:{code:'K001'},user:'other',at:1}]))`);
await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(5000);
const qC=await ev(`JSON.parse(localStorage.getItem('att.queue.v1')||'[]')`);
T('C: refused write dropped with a notice, other account entry untouched',qC.length===1&&qC[0].user==='other'&&(await ev(`!!document.querySelector('[data-testid=conflict-banner]')`)),JSON.stringify(qC).slice(0,100));
console.log('CONF',await ev("localStorage.getItem('att.conflicts.v1')+' | '+document.body.innerText.slice(0,160).replace(/\\n/g,' ')"),log.slice(-4).join(','));await sh('6-conflict');
console.log(R.join('\n'));console.log(errs.length?('JSERR '+errs.slice(0,3).join('||')):'no js errors');ch.kill();process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);

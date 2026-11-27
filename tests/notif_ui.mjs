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
  let body='';for await(const c of req)body+=c;const b=JSON.parse(body);
  log.push(b.action+(b.code?':'+b.code:'')+(b.cls?'|'+b.cls:'')+(b.teacher?'>'+b.teacher:''));
  await sleep(120);
  let out={ok:false,error:'unknown'};
  if(b.action==='ping')out={ok:true};
  else if(b.action==='login'){const u=userOf(b.username);out=u?{ok:true,token:u.username,user:u,mustChange:false}:{ok:false,error:'bad'};}
  else if(b.action==='bootstrap'){out={ok:true,today:'2026-11-27',classes:st.classes,kids:st.kids.filter(k=>kidScopeOk(userOf(b.token),k.cls)),users:st.users,famTeachers:st.famTeachers,compAccess:st.compAccess,comps:st.comps,compPoints:{},questions:[],quizAnswers:{},hymns:[],hymnGroups:[],hymnAtt:{},attendance:st.att,followStatus:st.fol,notifs:nfOf(b.token),alertThreshold:4,serviceTypes:[{id:'school',name:'مدارس أحد'},{id:'hymn',name:'الألحان'}],audit:[],occDates:[]};}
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
st.famTeachers=[{cls:'c1',kind:'school',teacher:'ostaz1',perms:'viewAtt,recAtt'}];
await loginAs('ostaz1','x');
T('bell exists',await ev(`!!document.querySelector('[data-testid=bell]')`));
T('badge shows 2 unread',(await ev(`document.querySelector('[data-testid=bell-badge]')?.innerText`))==='٢'||(await ev(`document.querySelector('[data-testid=bell-badge]')?.innerText`))==='2',await ev(`document.querySelector('[data-testid=bell-badge]')?.innerText`));
await shot2('21-bell-badge');
await ev(`document.querySelector('[data-testid=bell]').click()`);await sleep(600);
T('sheet lists 3 items',(await ev(`document.querySelectorAll('[data-testid=notif-item]').length`))===3);
await shot2('22-notif-list');
await ev(`document.querySelectorAll('[data-testid=notif-item]')[0].click()`);await sleep(600);
T('tapping one marks it read on server',st.nf.ostaz1[0].read===true&&st.nf.ostaz1[1].read===false);
await click('علّم الكل مقروء');await sleep(600);
T('mark all read',st.nf.ostaz1.every(x=>x.read));
T('badge gone',!(await ev(`!!document.querySelector('[data-testid=bell-badge]')`)));
await shot2('23-notif-all-read');
// new notification arrives while app is open (poll)
st.nf.ostaz1.unshift({id:'n9',type:'broadcast',title:'رسالة من الخدمة',body:'اجتماع الجمعة الساعة ٥',at:'2026-11-27 19:50',read:false});
await ev(`document.dispatchEvent(new Event('visibilitychange'))`);await sleep(700);
T('visibility pull shows new badge',await ev(`!!document.querySelector('[data-testid=bell-badge]')`));
await loginAs('admin','x');
T('admin bell exists with no badge',await ev(`!!document.querySelector('[data-testid=bell]')&&!document.querySelector('[data-testid=bell-badge]')`));
console.log(R.join('\n'));
console.log(errs.length?('JSERR '+errs.slice(0,3).join(' || ')):'no js errors');
ch.kill();process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);

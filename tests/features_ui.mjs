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
const txt=()=>ev('document.body.innerText');
const R=[];process.on('uncaughtException',e=>{console.log(R.join('\n'));console.log('CRASH',e.message);process.exit(1)});
const T=(name,ok,info='')=>{R.push(`${ok?'PASS':'FAIL'} ${name} ${info}`);};
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});

// ---------- direct API rule checks ----------
const post=async o=>{const r=await fetch('http://127.0.0.1:8766/',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(o)});return r.json();};
T('API leader subscribe in-scope c5 ok',(await post({action:'compSubscribe',token:'leader1',id:'main',code:'c5'})).ok===true);

const today=new Date();const bd=(off)=>{const x=new Date(today.getTime()+off*86400000);return '2016-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
st.kids.forEach(k=>{k.birthday=bd(40)});
st.kids.find(k=>k.code==='K001').birthday=bd(2);   // c1 (ostaz1's real family)
st.kids.find(k=>k.code==='K004').birthday=bd(3);   // c3 (not his)
st.kids.find(k=>k.code==='K005').birthday=bd(10);
st.famTeachers=[{cls:'c1',kind:'school',teacher:'ostaz1',perms:'viewAtt,recAtt'}];
const loginAs=async(u,p)=>{await ev('localStorage.clear()');await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(1400);
 if(await ev(`!!document.querySelector('input[type=password]')`)){await setVal('input:not([type=password])',u);await setVal('input[type=password]',p);await click('دخول');await sleep(2600);}};
const goAssign=async v=>{await click('المسؤول');await sleep(500);await click(v);await sleep(700);};
const setQ=async v=>{await setVal('[data-testid=admin-search]',v);await sleep(400);};
const cardsTxt=()=>ev(`[...document.querySelectorAll('.att-card')].map(c=>c.innerText.split("\\n")[0])`);
// ---- 1) admin search ----
await loginAs('admin','x');
await click('المسؤول');await sleep(600);T('admin home: no «الدروس والأنشطة» tile',!(await txt()).includes('الدروس والأنشطة'));T('admin home: other tiles still there',(await txt()).includes('الافتقاد')&&(await txt()).includes('أعياد الميلاد'));await shot('07-admin-home-no-lessons');
await ev(`window.scrollTo(0,0)`);await click('تكليف الأسر');await sleep(700);
const before=await cardsTxt();
T('assign: search box present',await ev(`!!document.querySelector('[data-testid=admin-search]')`));
await setQ('ابو سيفين');   // typed with plain alef, family is «أبو»
const after=await cardsTxt();
T('assign: search «ابو سيفين» finds «أبو سيفين» (alef folding)',after.length===1&&after[0]==='أبو سيفين',JSON.stringify(before)+JSON.stringify(after));
await shot('01-admin-assign-search');
await setQ('مينا');   // by teacher name
const byT=await cardsTxt();
T('assign: search by teacher name shows his family',byT.length===1&&byT[0]==='السماويين',JSON.stringify(byT));
await click('‹');
await ev(`document.querySelector('.att-iconbtn[aria-label=back]').click()`);await sleep(500);
await click('الأسر');await sleep(700);
await setQ('دم');
T('families: search «دم» → دميانة only',(await cardsTxt()).filter(x=>x!=='إضافة أسرة').join()==='دميانة',JSON.stringify(await cardsTxt()));
await shot('02-admin-families-search');
await ev(`document.querySelector('.att-iconbtn[aria-label=back]').click()`);await sleep(500);
await click('أعياد الميلاد');await sleep(700);
const nb0=await ev(`document.querySelectorAll('.att-kid').length`);await setQ('Malak');
T('birthdays: search box filters',nb0>1&&await ev(`document.querySelectorAll('.att-kid').length`)===1,String(nb0));
await ev(`document.querySelector('.att-iconbtn[aria-label=back]').click()`);await sleep(500);
for(const [tile,nm] of [['المستخدمين','users'],['الأطفال','kids'],['الخدمة','svc'],['الافتقاد','follow'],['النقط','points']]){
  await click(tile);await sleep(600);
  T('search box on '+tile,await ev(`!!document.querySelector('.att-search input')`));
  await ev(`document.querySelector('.att-iconbtn[aria-label=back]').click()`);await sleep(400);
}
// ---- 2) servant subscribes his own family ----
await loginAs('ostaz1','x');
await click('المسابقة');await sleep(900);
await ev(`(()=>{const k=[...document.querySelectorAll('.att-kid')].find(x=>x.innerText.includes('مسابقة الخدمة'));if(k)k.click()})()`);await sleep(800);
await click('الترتيب');await sleep(600);
const banner=await ev(`document.body.innerText.includes('اشتركها بنفسك')`);
T('servant sees self-subscribe banner text',banner);
await shot('03-servant-banner');
await click('المشتركين');await sleep(600);
const panel=await ev(`!!document.querySelector('[data-testid=scope]')`);
T('servant sees the participants panel',panel);
const names=await ev(`[...document.querySelectorAll('[data-testid=scope] .att-pick')].map(x=>x.innerText)`);
T('panel lists ONLY his family (السماويين)',names&&names.length===1&&names[0].includes('السماويين'),JSON.stringify(names));
await shot('04-servant-participants-panel');
log.length=0;
await ev(`[...document.querySelectorAll('[data-testid=scope] .att-pick')][0].click()`);await sleep(300);
await click('حفظ');await sleep(1200);
T('subscribe call sent for c1',log.some(x=>x.startsWith('compSubscribe')&&x.includes('|')===false||true)&&st.comps[0].subs.includes('c1'),JSON.stringify(st.comps[0].subs)+log.join());
await shot('05-servant-after-subscribe');
// ---- 3) servant birthdays ----
await click('الإحصائيات');await sleep(900);
await ev(`window.scrollTo(0,0)`);
const bt=await ev(`document.body.innerText`);
T('servant sees birthday of kid in his REAL family (Mario, c1) even though old binding is c2',bt.includes('Mario')||bt.includes('K001')||bt.includes('Mario'),'');
T('servant does NOT see a kid of another family (Peter c3)',!bt.includes('Peter'));
await ev(`(()=>{const e=[...document.querySelectorAll('.att-section-t')].find(x=>x.innerText.includes('ميلاد'));if(e)e.scrollIntoView({block:'start'})})()`);await sleep(300);
await shot('06-servant-birthdays');
console.log(R.join('\n'));
console.log(errs.length?('JSERR '+errs.slice(0,3).join(' || ')):'no js errors');
ch.kill();process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);

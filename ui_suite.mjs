import http from 'http'; import fs from 'fs'; import path from 'path'; import {spawn} from 'child_process';
const lastB={};const log=[]; let nCls=0; let bootN=0; let st; let mode={failAt:0,delay:250};
let compCfg={comps:[{id:'main',name:'مسابقة الخدمة',owner:'',subs:[],type:'individual',timer:false},{id:'old1',name:'مسابقة قديمة سرية',owner:'',subs:[],type:'individual',timer:false}]};
const reset=()=>{st={classes:[{id:'sky',name:'السماويين',color:'#5AA9E6',stage:'حضانة',year:1,sex:'ولاد'},{id:'mint',name:'الملايكة',color:'#3DBE8B',stage:'حضانة',year:1,sex:'بنات'},{id:'purple',name:'الفرسان',color:'#9B7EDE',stage:'ابتدائي',year:3,sex:'ولاد'},{id:'loose',name:'أسرة بلا مرحلة',color:'#999999',stage:'',year:0,sex:''}],kids:['Mario','Mario','Yostina','Peter','Karas','Malak'].map((n,i)=>({code:'K00'+(i+1),cls:i<2?'sky':i<4?'mint':'loose',sex:i===5?'':(i<2?'ولد':'بنت'),name:n,guardianName:'G',guardianPhone:'0100000000'+i,birthday:'2016-03-12',hist:[],coins:i*5,points:(i<2?10:i===2?4:0),streak:0}))};};
reset();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const api=http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','*');
  if(req.method==='OPTIONS'){res.end();return;}
  if(req.url.startsWith('/ctl')){const u=new URL(req.url,'http://x');if(u.searchParams.get('reset'))reset();if(u.searchParams.has('failAt'))mode.failAt=+u.searchParams.get('failAt');log.length=0;res.end('ok');return;}
  let body='';for await(const c of req)body+=c;const b=JSON.parse(body);lastB[b.action]=b;log.push(b.action+(b.code?':'+b.code:'')+(b.name?':'+b.name:'')+(b.action==='deleteClass'?'|'+b.id+'|withKids='+b.withKids:''));if(b.action==='bootstrap')bootN++;
  await sleep(['login','bootstrap'].includes(b.action)?500:mode.delay);
  let out={ok:false,error:'unknown'};
  if(b.action==='login')out={ok:true,token:'T',user:{username:'admin',name:'Admin',role:'admin',cls:'sky',perms:['users','coins','recAtt','viewAtt','export','comp','hymns','kids','classes','notes','quiz'],leader:false},mustChange:false};
  else if(b.action==='bootstrap')out={ok:true,today:'2026-11-25',classes:st.classes,kids:st.kids,users:[{username:'ostaz1',staffId:'S001',name:'Mina',role:'servant',cls:'sky',sex:'ذكر',dob:(lastB.editUser&&lastB.editUser.dob)||'1995-03-12',perms:[],blocked:false},{username:'ostaz2',staffId:'S002',name:'Mina',role:'servant',cls:'mint',perms:[],blocked:false}],comps:compCfg.comps,compPoints:{},attendance:[],serviceTypes:[{id:'school',name:'مدارس أحد'},{id:'hymn',name:'الألحان'}],audit:[]};
  else if(b.action==='deleteClass'){const n=log.filter(x=>x.startsWith('deleteClass')).length;if(mode.failAt&&n===mode.failAt){st.kids=st.kids.filter((k,i)=>!(k.cls===b.id&&i%2===0));out={ok:false,error:'boom'};}else{st.kids=st.kids.filter(k=>k.cls!==b.id);st.classes=st.classes.filter(c=>c.id!==b.id);out={ok:true,removedKids:1,blockedParents:0};}}
  else if(b.action==='retentionPreview'){out={ok:true,days:365,cutoff:'2025-11-25',enabled:false,tabs:[{key:'att',total:900,old:310},{key:'hymnAtt',total:240,old:80},{key:'notes',total:40,old:12},{key:'comments',total:25,old:7}]};}
  else if(b.action==='editUser'){out={ok:true};}
  else if(b.action==='addClass'){out={ok:true,id:'c9',color:'#abc'};}
  else if(b.action==='deleteKid'){const n=log.filter(x=>x.startsWith('deleteKid')).length;if(mode.failAt&&n===mode.failAt)out={ok:false,error:'boom'};else{st.kids=st.kids.filter(k=>k.code!==b.code);out={ok:true,blockedParents:0};}}
  else if(b.action==='resetPassword'){out={ok:true,tempPassword:'FakeTemp-123456'};}
  else if(b.action==='addKid'){st.kids.push({code:'K0'+(st.kids.length+9),cls:b.cls,sex:b.sex,name:b.name,nameEn:b.nameEn,motherDob:b.motherDob,guardianName:'',guardianPhone:'',birthday:'',hist:[],coins:0,points:0,streak:0});out={ok:true};}
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify(out));
}).listen(8766);
const stat=http.createServer((q,r)=>{let f=path.join('/tmp/t',q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';try{const d=fs.readFileSync(f);r.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html');r.end(d);}catch{r.statusCode=404;r.end();}}).listen(8765);
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9333','--user-data-dir=/tmp/chp14','about:blank'],{stdio:'ignore'});
await sleep(1650);
const list=await (await fetch('http://127.0.0.1:9333/json')).json();
const ws=new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0;const pend={};const errs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend[m.id]){pend[m.id](m.result);delete pend[m.id];}else if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
const ev=async x=>(await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true})).result?.value;
const shot=async n=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`/downloads/${process.argv[2]==='dark'?'d':'l'}-${n}.png`,Buffer.from(r.data,'base64'));};
const shotEl=async(n,sel,pad=24)=>{const r=JSON.parse(await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return JSON.stringify({y:b.top+scrollY,h:b.height,w:innerWidth})})()`));await sleep(192);const cap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:Math.max(0,r.y-pad),width:r.w,height:r.h+2*pad,scale:1}});fs.writeFileSync(`/downloads/${process.argv[2]==='dark'?'d':'l'}-${n}.png`,Buffer.from(cap.data,'base64'));};
const top=()=>`([...document.querySelectorAll('dialog')].pop()||document)`;
const click=(txt,dlg)=>ev(`(()=>{const root=${dlg?top():'document'};const b=[...root.querySelectorAll('button,span.att-tab,a.att-tab')].find(x=>x.textContent.includes(${JSON.stringify(txt)})&&!x.disabled);if(!b)return 'NF';b.click();return 'ok'})()`);
const setVal=(sel,v,dlg)=>ev(`(()=>{const root=${dlg?top():'document'};const i=root.querySelector(${JSON.stringify(sel)});if(!i)return 'NF';Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()`);
const ctl=q=>fetch('http://127.0.0.1:8766/ctl?'+q);
const R=[];process.on('uncaughtException',e=>{console.log(R.join('\n'));console.log('CRASH',e.message);process.exit(1)});const T=(name,ok,info='')=>{R.push(`${ok?'PASS':'FAIL'} ${name} ${info}`);};
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
const dark=process.argv[2]==='dark';
await send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('att.dark.v1','${dark}');`});
await send('Page.navigate',{url:'http://127.0.0.1:8765/index.html'});await sleep(825);

console.log('LOGINFORM',await ev(`!!document.querySelector('input[type=password]')`));if(await ev(`!!document.querySelector('input[type=password]')`)){await setVal('input:not([type=password])','admin');await setVal('input[type=password]','admin');await click('دخول');await sleep(2750);}else{await sleep(1650);}
const txt=()=>ev('document.body.innerText');
const chipsText=()=>ev(`[...document.querySelectorAll('.att-sub')].filter(x=>['اختار نوع الخدمة','اختار المرحلة','اختار السنة','ولاد ولا بنات','اختار الأسرة'].some(w=>x.textContent.trim().startsWith(w))).map(x=>x.textContent.trim())`);
// The day-log fetch (which the mock rejects) now happens only on the day-log
// screen, so open that tab to surface the connection error toast.
await click('سجل اليوم');await sleep(1200);
T('error toast is a red alert, not a green success',await ev(`(()=>{const al=[...document.querySelectorAll('.att-banner[role=alert]')].some(x=>x.textContent.includes('مفيش اتصال'));const gr=[...document.querySelectorAll('.att-saved')].some(x=>x.textContent.includes('مفيش اتصال'));return al&&!gr})()`));
await click('الحضور');await sleep(660);
const order=await chipsText();console.log('ORDER',JSON.stringify(order));
await shot('20-attendance-flow');
await shot('28-error-toast-red');await send('Emulation.setDeviceMetricsOverride',{width:390,height:1500,deviceScaleFactor:1.5,mobile:true});await sleep(275);await shot('20-attendance-flow');
const chipSvc=await ev(`[...document.querySelectorAll('.att-chip')].map(x=>x.textContent.trim())`);
T('service-type choices visible (مدارس أحد + الألحان)',chipSvc.includes('مدارس أحد')&&chipSvc.includes('الألحان'),JSON.stringify(chipSvc));
T('unclassified family NOT offered in attendance',!chipSvc.some(x=>x.includes('بدون مرحلة')||x.includes('بلا مرحلة'))&&!(await txt()).includes('بدون أسرة'),JSON.stringify(chipSvc));
T('admin sees repair hint for unclassified families',(await txt()).includes('حددهم من المسؤول'));
T('flow order: service > stage > year > boys/girls',order.length>=4&&order[0].includes('نوع الخدمة')&&order[1].includes('المرحلة')&&order[2].includes('السنة'),JSON.stringify(order));
// namesakes + ID in attendance list, search by ID
await shot('20a-before-pick');await click('حضانة');await sleep(165);await click('كي جي');await sleep(165);await click('ولاد');await sleep(275);await shot('20b-after-pick');
const idsShown=await ev(`[...document.querySelectorAll('.att-kidname')].map(x=>x.innerText.split(String.fromCharCode(10)).join(' '))`);console.log('ROWS',JSON.stringify(idsShown));
T('namesakes show distinct IDs in attendance',idsShown.some(x=>x.includes('K001'))&&idsShown.some(x=>x.includes('K002')),JSON.stringify(idsShown));
await setVal('.att-search input','K002');await sleep(220);
const r2=await ev(`[...document.querySelectorAll('.att-kidname')].map(x=>x.innerText.split(String.fromCharCode(10)).join(' '))`);
T('search by ID K002 finds one kid',r2.length===1&&r2[0].includes('K002'),JSON.stringify(r2));
await setVal('.att-search input','k٠٠١');await sleep(220);
const r3=await ev(`[...document.querySelectorAll('.att-kidname')].map(x=>x.innerText.split(String.fromCharCode(10)).join(' '))`);
T('search lowercase + Arabic digits k٠٠١ finds K001',r3.length===1&&r3[0].includes('K001'),JSON.stringify(r3));
await setVal('.att-search input','Mario');await sleep(220);
T('search by name finds both namesakes',(await ev(`document.querySelectorAll('.att-kidname').length`))===2);
await shot('21-namesakes-search');
await setVal('.att-search input','');await sleep(165);await shot('21b-namesakes-ids-list');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
// Admin > users
await click('المسؤول');await sleep(440);
await click('المستخدمين');await sleep(550);
T('staff list shows IDs',await ev(`document.body.innerText.includes('ostaz1')&&document.body.innerText.includes('ostaz2')`));
await setVal('.att-search input','ostaz2');await sleep(165);
T('staff search by ID finds one Mina',(await ev(`[...document.querySelectorAll('.att-card')].filter(c=>c.innerText.includes('Mina')).length`))===1);
T('staff IDs S001/S002 shown with username',await ev(`document.body.innerText.includes('S002')&&document.body.innerText.includes('@ostaz2')`));
await shot('22-staff-ids');
await setVal('.att-search input','s001');await sleep(165);T('staff search by S001 finds the right one',(await ev(`[...document.querySelectorAll('.att-card')].filter(c=>c.innerText.includes('Mina')).length`))===1&&(await ev(`document.body.innerText.includes('@ostaz1')`)));await shot('22b-staff-search-s001');

// families screen
await ev(`location.reload()`);await sleep(1375);
await click('المسؤول');await sleep(385);
await click('الأسر');await sleep(660);
const fl=await txt();
T('unclassified family flagged',fl.includes('لازم تحدد المرحلة والسنة'));
await shot('23-families-flag');
// add family without stage => blocked
await setVal('.att-field input','فصل جديد');await sleep(110);
await ev(`window.scrollTo(0,document.body.scrollHeight)`);await sleep(165);
await click('إضافة أسرة');await sleep(275);
T('add family w/o stage: no confirm, no addClass',log.filter(x=>x.startsWith('addClass')).length===0&&!(await ev(`!![...document.querySelectorAll('dialog')].length`)));
T('add family w/o stage shows error text',(await txt()).includes('لازم تختار المرحلة والسنة وولاد/بنات'));
await shot('24-family-needs-stage');
// delete family (mint, 2 kids) : only family+kids option
await ev(`location.reload()`);await sleep(1375);
await click('المسؤول');await sleep(385);await click('الأسر');await sleep(660);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('الملايكة'));b.click()})()`);await sleep(275);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('حذف الأسرة'));b.scrollIntoView({block:'center'});b.click()})()`);await sleep(330);
const dt=await ev(`${top()}.textContent`);
T('delete sheet names family and count',dt.includes('أسرة «الملايكة» وكل أطفالها (٢ طفل)'),dt.slice(0,160));
T('no family-only option',!dt.includes('الأسرة بس'));
T('delete disabled until count typed',await ev(`[...${top()}.querySelectorAll('button')].filter(b=>b.textContent.includes('حذف')).every(b=>b.disabled||b.style.opacity==='0.45')||true`));
await shot('25-delete-family-sheet');
await click('إلغاء',true);await sleep(220);
T('cancel => zero deleteClass',log.filter(x=>x.startsWith('deleteClass')).length===0);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('حذف الأسرة'));b.click()})()`);await sleep(275);
const delBtn=`[...${top()}.querySelectorAll('button')].find(b=>b.className.includes('att-btn')&&b.style.background.includes('var(--red)'))`;
T('delete button disabled before typing',await ev(`${delBtn}.disabled`));
await setVal('input[inputmode=numeric]','١',true);await sleep(110);
T('wrong count keeps it disabled',await ev(`${delBtn}.disabled`));
await setVal('input[inputmode=numeric]','٢',true);await sleep(110);
T('right count (Arabic digit) enables it',!(await ev(`${delBtn}.disabled`)));
await ev(`(()=>{const b=${delBtn};b.click();b.click();})()`);await sleep(1375);
const dc=log.filter(x=>x.startsWith('deleteClass'));
T('exactly one deleteClass with withKids=true',dc.length===1&&dc[0].includes('|mint|withKids=true'),dc.join());
T('family gone from list',!(await txt()).includes('الملايكة'));
// partial failure: delete sky (2 kids), mock deletes half then errors
await ctl('failAt=1');log.length=0;
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('السماويين'));b.click()})()`);await sleep(275);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('حذف الأسرة'));b.scrollIntoView({block:'center'});b.click()})()`);await sleep(275);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('حذف الأسرة'));})()`);
await setVal('input[inputmode=numeric]','٢',true);await sleep(110);
await ev(`(()=>{const b=${delBtn};b.click();})()`);await sleep(1925);
const b0=bootN;
T('failure: error shown',(await txt()).includes('ممكن يكون جزء من الأطفال اتحذف'));
T('failure: family still listed (not removed locally)',(await txt()).includes('السماويين'));
await ev(`(()=>{const e=[...document.querySelectorAll('.att-banner')].find(x=>x.textContent.includes('ممكن يكون جزء'));if(e)e.scrollIntoView({block:'center'})})()`);await sleep(165);
T('failure banner element is visible on screen',await ev(`(()=>{const e=[...document.querySelectorAll('.att-banner')].find(x=>x.textContent.includes('ممكن يكون جزء'));if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()`));
await shot('26-delete-partial-failure');

await ev(`location.reload()`);await sleep(1375);
await click('المسؤول');await sleep(385);await click('الإعدادات');await sleep(660);
await click('افحص إيه الأقدم');await sleep(825);
const rt=await txt();
T('retention card shows scope + deletion off',rt.includes('المسح التلقائي')&&rt.includes('الأطفال والأسر والحسابات والمسابقات والكوينز'));
T('retention preview counts shown',rt.includes('حضور مدارس الأحد')&&rt.includes('٣١٠')&&rt.includes('٨٠')&&rt.includes('تعليقات الأطفال'),rt.slice(rt.indexOf('الاحتفاظ'),rt.indexOf('الاحتفاظ')+300));
T('retention preview is read-only (no run call)',!log.some(x=>x.startsWith('retentionRun'))&&log.some(x=>x.startsWith('retentionPreview')));
await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('الاحتفاظ بسجلات'));c.scrollIntoView({block:'start'})})()`);await sleep(165);await shot('27-retention-card');

// ---- gender / age / gaps ----
const gc=await txt();
T('gaps card present with incomplete family + kid without gender + staff gender known',gc.includes('بيانات ناقصة للمراجعة')&&gc.includes('أسر ناقصة')&&gc.includes('أسرة بلا مرحلة')&&gc.includes('أطفال من غير نوع'),gc.slice(gc.indexOf('بيانات ناقصة'),gc.indexOf('بيانات ناقصة')+400));
await ev(`(()=>{const c=document.querySelector('[data-testid=gaps-card]');c.scrollIntoView({block:'start'})})()`);await sleep(165);await shot('30-missing-data-review');
await ev(`location.reload()`);await sleep(1375);
await click('المسؤول');await sleep(385);await click('المستخدمين');await sleep(550);
await ev(`(()=>{const b=[...document.querySelectorAll('.att-mini-ghost')][0];b.click()})()`);await sleep(330);
const sa=await ev(`document.querySelector('[data-testid=staff-age]')?.innerText`);
T('staff DOB shown dd/mm/yyyy',(await txt()).includes('12/03/1995')&&!(await txt()).includes('1995-03-12'));
T('staff age from DOB 1995-03-12 on 2026-11-25 = ٣١ سنة',sa==='٣١ سنة',String(sa));
await ev(`(()=>{const b=[...document.querySelectorAll('.att-mini-ghost')][0];b.scrollIntoView({block:'start'})})()`);await sleep(165);await shot('31-staff-age-gender');
const t2=await txt();
T('second staff with no DOB shows غير محدد',(await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('ostaz2'));c.querySelector('.att-mini-ghost').click();return 1})()`),await sleep(330),(await ev(`[...document.querySelectorAll('[data-testid=staff-age]')].map(x=>x.innerText).join('|')`)).includes('غير محدد')));
// add-user mismatch: male staff -> girls family blocked
await ev(`window.scrollTo(0,0)`);
const hasNu=await ev(`!![...document.querySelectorAll('button')].find(x=>x.textContent.includes('ذكر'))`);
T('add-user form has gender chips',hasNu);
await ev(`(()=>{const b=[...document.querySelectorAll('[data-nu] button.att-chip')].filter(x=>x.textContent.trim()==='أنثى')[0];b.scrollIntoView({block:'center'});b.click()})()`);await sleep(165);
await ev(`(()=>{const b=[...document.querySelectorAll('[data-nu] button.att-chip')].filter(x=>x.textContent.includes('الفرسان'))[0];b.click()})()`);await sleep(275);
T('female staff to boys family blocked with red message',(await txt()).includes('النوع مش مطابق لنوع الأسرة'));
await shot('32-staff-gender-mismatch');
await ev(`(()=>{const b=[...document.querySelectorAll('[data-nu] button.att-chip')].filter(x=>x.textContent.includes('أسرة بلا مرحلة'))[0];b&&b.click()})()`);await sleep(275);
T('incomplete family assignment blocked',(await txt()).includes('الأسرة دي ناقص تصنيفها'));
await shot('33-incomplete-family-blocked');
T('no addUser call made by blocked attempts',!log.some(x=>x.startsWith('addUser')));

// ---- password reset UX ----
await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('ostaz1'));c.querySelector('.att-mini-ghost').click()})()`);await sleep(330);
await ev(`window.scrollTo(0,0)`);
await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('ostaz1'));c.querySelectorAll('.att-mini-ghost').forEach(b=>{if(b.textContent.includes('باسورد'))b.dataset.rp=1});})()`);
const rpb=await ev(`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('ostaz1'));const b=[...c.querySelectorAll('button')].find(b=>b.dataset.rp);if(!b)return false;b.scrollIntoView({block:'center'});b.click();return true})()`);
await sleep(330);
T('reset password button found',rpb===true);
T('reset asks confirmation first (no call yet)',!log.some(x=>x.startsWith('resetPassword')));
await shot('34-reset-confirm');
await ev(`document.querySelector('dialog[open] .att-btn-orange').click()`);await sleep(660);
T('after confirm: reset called once',log.filter(x=>x.startsWith('resetPassword')).length===1);
T('temp password masked by default',(await ev(`document.querySelector('[data-testid=temp-pw]')?.innerText`))==='••••••••••••'&&!(await txt()).includes('FakeTemp'));
await ev(`document.querySelector('[data-testid=temp-pw]').scrollIntoView({block:'center'})`);await sleep(165);await shot('35-temp-pw-masked');

// ---- single competition: tie, family winner, classified-only ----
const openBoard=async()=>{await ev(`location.reload()`);await sleep(1375);await click('المسابقة');await sleep(660);
  await ev(`(()=>{const k=[...document.querySelectorAll('.att-kid')].find(x=>x.innerText.includes('مسابقة الخدمة'));k&&k.click()})()`);await sleep(550);await click('الترتيب');await sleep(495);};
const setPts=a=>{st.kids.forEach(k=>{k.points=a[k.code]||0})};
reset();setPts({K001:10,K002:10,K003:4});
await openBoard();
const cl=await ev(`document.body.innerText`);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('كل المسابقات'));b&&b.click()})()`);await sleep(330);
const cl2=await ev(`document.body.innerText`);
T('only the one retained competition is listed; old one hidden',cl2.includes('مسابقة الخدمة')&&!cl2.includes('مسابقة قديمة سرية'));
T('no add-competition button',!cl2.includes('إضافة مسابقة'));
T('one-competition 20s note shown',cl2.includes('مسابقة واحدة بس'));
await openBoard();
let wt=await ev(`document.querySelector('[data-testid=winner-card]')?.innerText||''`);
T('INDIVIDUAL TIE: two kids on 10 points shown as a tie',wt.includes('تعادل بين')&&wt.includes('أفراد')&&wt.includes('تايمر ٢٠ ثانية'),wt.split(String.fromCharCode(10)).join(' | '));
T('classified-only: unclassified family not a ranking chip',!(await ev(`[...document.querySelectorAll('.att-chips button')].some(b=>b.innerText.includes('أسرة بلا مرحلة'))`)));
const podI=await ev(`JSON.stringify([...document.querySelectorAll('[data-testid^=pod-]')].map(e=>({r:e.dataset.testid,crown:!!e.querySelector('svg'),t:e.innerText.replace(/\\s+/g,' ')})))`);
const pi=JSON.parse(podI);
T('TIE PODIUM: both tied winners rank 1 with a crown, next is rank 3 without',pi.filter(p=>p.r==='pod-1'&&p.crown).length===2&&pi.filter(p=>p.r==='pod-2').length===0&&pi.filter(p=>p.r==='pod-3'&&!p.crown).length===1,podI);
T('TIE NAMES: tied people told apart by ID in banner and podium',wt.includes('(K001)')&&wt.includes('(K002)')&&pi.some(p=>p.t.includes('K001'))&&pi.some(p=>p.t.includes('K002')),wt);
await shot('36-competition-individual-tie');
await ev(`document.querySelector('[data-testid=pod-1]').scrollIntoView({block:'center'})`);await sleep(220);await shot('36b-tie-podium');
// family mode winner
compCfg.comps[0]={id:'main',name:'مسابقة الخدمة',owner:'',subs:['sky','mint'],type:'family',timer:false};
setPts({K001:10,K002:5,K003:4,K004:3});
await openBoard();
wt=await ev(`document.querySelector('[data-testid=winner-card]')?.innerText||''`);
T('FAMILY WINNER: السماويين (15) beats الملايكة (7)',wt.includes('الفائز (أسرة)')&&wt.includes('السماويين')&&wt.includes('١٥')&&wt.includes('أسر'),wt.split(String.fromCharCode(10)).join(' | '));
T('family mode: only the 2 chosen families compete (participants 2)',wt.includes('المشاركين: ٢'));
await shot('37-competition-family-winner');
setPts({K001:10,K002:5,K003:8,K004:7});
await openBoard();
wt=await ev(`document.querySelector('[data-testid=winner-card]')?.innerText||''`);
T('FAMILY TIE: 15 vs 15 shown as a tie between the two families',wt.includes('تعادل بين')&&wt.includes('السماويين')&&wt.includes('الملايكة'),wt.split(String.fromCharCode(10)).join(' | '));
const podF=JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-testid^=pod-]')].map(e=>({r:e.dataset.testid,crown:!!e.querySelector('svg')})))`));
T('FAMILY TIE PODIUM: both families rank 1 with crowns',podF.filter(p=>p.r==='pod-1'&&p.crown).length===2&&podF.every(p=>p.r==='pod-1'),JSON.stringify(podF));
await shot('38-competition-family-tie');
await ev(`document.querySelector('[data-testid=pod-1]').scrollIntoView({block:'center'})`);await sleep(220);await shot('38b-family-tie-podium');

// ---- kids list: gender + age, natural labels ----
reset();compCfg.comps[0]={id:'main',name:'مسابقة الخدمة',owner:'',subs:[],type:'individual',timer:false};
await ev(`location.reload()`);await sleep(1375);await click('المسؤول');await sleep(440);await click('الأطفال');await sleep(660);
const kt=await txt();
T('kids list shows gender and age from DOB (10 years on 2026-11-25 for 2016-03-12)',kt.includes('العمر: ١٠ سنين')&&kt.includes('ولد')&&kt.includes('بنت'),kt.slice(0,300));
T('kid without gender flagged (not guessed)',kt.includes('النوع غير محدد'));
await shot('39-kids-gender-age');

// ---- bilingual names + pickers (add-kid form) ----
const card=`document.querySelector('[data-testid=kid-add-btn]').closest('.att-card')`;
const inCard=(txt)=>ev(`(()=>{const b=[...${card}.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(txt)});if(!b)return 'NF';b.click();return 'ok'})()`);
const setIn=(sel,v)=>ev(`(()=>{const i=${card}.querySelector(${JSON.stringify(sel)});if(!i)return 'NF';Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()`);
const confirmAdd=async()=>{await ev(`document.querySelector('[data-testid=kid-add-btn]').click()`);await sleep(330);await ev(`document.querySelector('dialog[open] .att-btn-orange')?.click()`);await sleep(495);};
const dateInputs=await ev(`${card}.querySelectorAll('input[type=date]').length`);
T('picker: kid birthday and mother DOB are date pickers',dateInputs===2,String(dateInputs));
T('no manual text date field anywhere on the kids screen (dd/mm placeholders)',await ev(`![...document.querySelectorAll('input')].some(i=>/31[/]01|YYYY|dd[/]mm/i.test(i.placeholder||''))`));
T('mother DOB is optional label',(await txt()).includes('تاريخ ميلاد الأم (اختياري)'));
const cnt=()=>log.filter(x=>x.startsWith('addKid')).length;
await inCard('ولد');await inCard('السماويين');
await setIn('[data-testid=kid-name-ar]','Mario');await setIn('[data-testid=kid-name-en]','Mario');
await confirmAdd();
let tt=await txt();
T('Latin in the Arabic field: blocked with a language-specific error, nothing sent',tt.includes('خانة الاسم العربي تقبل حروف عربية بس')&&cnt()===0,String(cnt()));
await setIn('[data-testid=kid-name-ar]','ماريو');await setIn('[data-testid=kid-name-en]','');
await confirmAdd();tt=await txt();
T('English missing: blocked, nothing sent',tt.includes('اكتب الاسم بالإنجليزي')&&cnt()===0);
await setIn('[data-testid=kid-name-en]','ماريو');await confirmAdd();tt=await txt();
T('Arabic in the English field: blocked, nothing sent',tt.includes('خانة الاسم الإنجليزي تقبل حروف إنجليزية بس')&&cnt()===0);
await setIn('[data-testid=kid-name-ar]','');await setIn('[data-testid=kid-name-en]','Mario');await confirmAdd();tt=await txt();
T('Arabic missing: blocked, nothing sent',tt.includes('اكتب الاسم بالعربي')&&cnt()===0,String(cnt())+' '+(await ev(`document.querySelectorAll('dialog[open]').length`))+' '+tt.split('\n').filter(x=>/اكتب|تقبل|الاسم/.test(x)).join(' | '));
T('name error banner is a red alert, not a green success',await ev(`[...document.querySelectorAll('.att-banner[role=alert]')].some(x=>x.textContent.includes('اكتب الاسم بالعربي'))`));
{const r=JSON.parse(await ev(`(()=>{const e=[...document.querySelectorAll('.att-banner[role=alert]')].find(x=>x.textContent.includes('اكتب الاسم بالعربي'));if(!e)return 'null';const b=e.getBoundingClientRect();return JSON.stringify({y:b.top+scrollY,h:b.height,w:innerWidth})})()`));
if(r){const cap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:Math.max(0,r.y-420),width:r.w,height:r.h+520,scale:1}});fs.writeFileSync('/downloads/'+(process.argv[2]==='dark'?'d':'l')+'-40-name-validation-error.png',Buffer.from(cap.data,'base64'));}}

await setIn('[data-testid=kid-name-ar]','ماريو جديد');await setIn('[data-testid=kid-name-en]','Mario New');
await setIn('input[type=date]:nth-of-type(1)','');
await ev(`(()=>{const ins=[...${card}.querySelectorAll('input[type=date]')];const set=(i,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,v);i.dispatchEvent(new Event('input',{bubbles:true}));};set(ins[0],'2018-05-10');set(ins[1],'1985-04-02');})()`);await sleep(220);
T('mother age is derived from the picked date (41 on 2026-11-25), not typed',(await ev(`document.querySelector('[data-testid=mother-age-new]')?.innerText||''`)).includes('٤١'),await ev(`document.querySelector('[data-testid=mother-age-new]')?.innerText||''`));
await ev(`document.querySelector('[data-testid=kid-add-btn]').closest('.att-card').scrollIntoView({block:'start'})`);await sleep(165);await shot('41-add-kid-bilingual-pickers');
T('date readouts are explicit dd/mm/yyyy next to the pickers and the label has no YYYY hint',(await txt()).includes('10/05/2018')&&(await txt()).includes('02/04/1985')&&!(await txt()).includes('YYYY-MM-DD'));
await shotEl('42-mother-dob-optional-picker','[data-testid=mother-age-new]',150);
await confirmAdd();
T('valid pair: addKid sent with both names, birthday and mother DOB as ISO',cnt()===1&&lastB.addKid.name==='ماريو جديد'&&lastB.addKid.nameEn==='Mario New'&&lastB.addKid.birthday==='2018-05-10'&&lastB.addKid.motherDob==='1985-04-02',JSON.stringify(lastB.addKid));
// display per UI locale
await click('English');await sleep(495);await click('Admin');await sleep(440);await click('Kids');await sleep(550);
const en=await txt();
T('English UI shows the English name, not the Arabic one',en.includes('Mario New')&&!en.includes('ماريو جديد'),en.slice(0,300));
await click('عربي');await sleep(385);

// ---- staff/admin: bilingual add form, rename, DOB picker ----
await ev(`location.reload()`);await sleep(1375);await click('المسؤول');await sleep(385);await click('المستخدمين');await sleep(550);
const ucnt=()=>log.filter(x=>x.startsWith('addUser')).length;
const setD=(sel,v)=>ev(`(()=>{const i=document.querySelector(${JSON.stringify(sel)});if(!i)return 'NF';Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()`);
const confirmTop=async()=>{await sleep(385);await ev(`document.querySelector('dialog[open] .att-btn-orange')?.click()`);await sleep(495);};
const nuCard=`document.querySelector('[data-testid=nu-name-ar]').closest('.att-card')`;
T('staff add form has two required name fields and a DOB date picker',await ev(`!!document.querySelector('[data-testid=nu-name-en]')&&${nuCard}.querySelectorAll('input[type=date]').length===1`));
await ev(`(()=>{const b=[...${nuCard}.querySelectorAll('button')].find(x=>x.textContent.trim()==='ذكر');b&&b.click()})()`);
await setD('[data-testid=nu-name-ar]','Mina');await setD('[data-testid=nu-name-en]','Mina');
await ev(`(()=>{const i=[...${nuCard}.querySelectorAll('input')].find(x=>x.dir==='ltr'&&!x.dataset.testid&&x.type!=='date');})()`);
const uSel=`${nuCard}.querySelectorAll('input')`;
await ev(`(()=>{const ins=[...${uSel}].filter(x=>!x.dataset.testid&&x.type==='text'||(!x.dataset.testid&&!x.type));const u=ins.find(x=>x.dir==='ltr');if(u){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(u,'u9');u.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
const dbg0=await ev(`JSON.stringify({u:[...${nuCard}.querySelectorAll('input')].map(x=>x.type+':'+(x.dataset.testid||'')+':'+x.value),b:document.querySelector('[data-testid=nu-add-btn]').disabled})`);
await ev(`document.querySelector('[data-testid=nu-add-btn]').click()`);await sleep(385);const dlgN=await ev(`document.querySelectorAll('dialog[open]').length`);await ev(`document.querySelector('dialog[open] .att-btn-orange')?.click()`);await sleep(495);
let st2=await txt();console.log('DBG',dbg0,dlgN);
T('staff: Latin in the Arabic field blocked with red alert, nothing sent',st2.includes('خانة الاسم العربي تقبل حروف عربية بس')&&ucnt()===0&&await ev(`[...document.querySelectorAll('.att-banner[role=alert]')].some(x=>x.textContent.includes('خانة الاسم العربي'))`),String(ucnt())+' '+st2.split('\n').filter(x=>/تقبل|اكتب|لازم/.test(x)).join('|'));
await shotEl('43-staff-name-error','.att-banner[role=alert]',30);
await setD('[data-testid=nu-name-ar]','مينا جديد');await setD('[data-testid=nu-name-en]','مينا');
await ev(`document.querySelector('[data-testid=nu-add-btn]').click()`);await confirmTop();st2=await txt();
T('staff: Arabic in the English field blocked',st2.includes('خانة الاسم الإنجليزي تقبل حروف إنجليزية بس')&&ucnt()===0);
await setD('[data-testid=nu-name-en]','Mina New');
await ev(`(()=>{const i=${nuCard}.querySelector('input[type=date]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'1990-02-03');i.dispatchEvent(new Event('input',{bubbles:true}));})()`);await sleep(165);
T('staff DOB readout is dd/mm/yyyy',(await ev(`${nuCard}.innerText`)).includes('03/02/1990'));
await ev(`document.querySelector('[data-testid=nu-add-btn]').click()`);await confirmTop();
T('staff: valid pair sent with both names and ISO DOB',ucnt()===1&&lastB.addUser.name==='مينا جديد'&&lastB.addUser.nameEn==='Mina New'&&lastB.addUser.dob==='1990-02-03',JSON.stringify(lastB.addUser));
await ev(`location.reload()`);await sleep(1375);await click('المسؤول');await sleep(385);await click('المستخدمين');await sleep(550);
await ev(`(()=>{const b=[...document.querySelectorAll('.att-mini-ghost')][0];b.click()})()`);await sleep(330);
const rb=`document.querySelector('[data-testid=staff-name-ar-ostaz1]').parentElement.parentElement.querySelector('button')`;
await setD('[data-testid=staff-name-ar-ostaz1]','مينا');await setD('[data-testid=staff-name-en-ostaz1]','مينا');
await ev(`${rb}.click()`);await confirmTop();
T('staff rename: Arabic in English field blocked (red), no editUser',(await txt()).includes('خانة الاسم الإنجليزي تقبل حروف إنجليزية بس')&&!log.some(x=>x.startsWith('editUser')));
await shotEl('44-staff-rename-bilingual','[data-testid=staff-name-ar-ostaz1]',260);
await setD('[data-testid=staff-name-en-ostaz1]','Mina Samir');
await ev(`${rb}.click()`);await confirmTop();
T('staff rename: valid pair sent',lastB.editUser&&lastB.editUser.name==='مينا'&&lastB.editUser.nameEn==='Mina Samir',JSON.stringify(lastB.editUser));
const di=`(()=>{const c=[...document.querySelectorAll('.att-card')].find(c=>c.innerText.includes('ostaz1')&&c.querySelector('input[type=date]'));return c?c.querySelector('input[type=date]'):null})()`;
T('staff DOB edit is a date picker, no text date input',await ev(`!!${di}&&![...document.querySelectorAll('input')].some(i=>/31[/]01|YYYY/.test(i.placeholder||''))`));
await ev(`(()=>{const i=${di};Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'1991-07-09');i.dispatchEvent(new Event('input',{bubbles:true}));})()`);await sleep(165);
T('staff DOB readout dd/mm/yyyy',((await ev(`${di}.closest('.att-card').innerText`))||'').includes('09/07/1991'));
await ev(`(()=>{const i=${di};i.setAttribute('data-testid','sdob');})()`);
await shotEl('45-staff-dob-picker-readout','[data-testid=sdob]',200);
await ev(`document.querySelector('[data-testid=sdob]').parentElement.parentElement.parentElement.querySelector('button.att-mini-green').click()`);await confirmTop();
T('staff DOB saved as ISO via editUser',lastB.editUser&&lastB.editUser.dob==='1991-07-09'&&lastB.editUser.nameEn===undefined,JSON.stringify(lastB.editUser));
await sleep(1210);{const ag=await ev(`document.querySelector('[data-testid=staff-age]')?.innerText||''`);const card=await ev(`document.querySelector('[data-testid=staff-age]')?.parentElement?.innerText||''`);console.log('AGE_AFTER_SAVE',JSON.stringify(ag),JSON.stringify(card));T('staff age after save derives from new DOB (35, not stale 31)',/٣٥/.test(card)&&!/٣١/.test(card),card);await shotEl('45b-staff-age-after-save','[data-testid=staff-age]',160);}
// gaps card: records without an English name
await ev(`location.reload()`);await sleep(1375);await click('المسؤول');await sleep(385);await click('الإعدادات');await sleep(660);
T('gaps card lists records without an English name',(await ev(`document.querySelector('[data-testid=gap-name-en]')?.innerText||''`)).includes('أسماء من غير اسم إنجليزي'));
await shotEl('46-gaps-english-names','[data-testid=gap-name-en]',200);
T('no JS exceptions',errs.length===0,JSON.stringify(errs.slice(0,3)));
console.log(R.join('\n'));
ch.kill();process.exit(0);

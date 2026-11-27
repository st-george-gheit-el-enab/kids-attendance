// Synthetic DEMO population. Fake people only. No passwords here: accounts get a temporary
// password only when an admin presses "new temporary password" in the app.
import fs from 'node:fs';
const TODAY='2026-11-25';
const STAGES=[['حضانة',[1,2]],['ابتدائي',[1,2,3,4,5,6]],['إعدادي',[1,2,3]],['ثانوي',[1,2,3]],['كلية',[1,2,3,4]],['شباب',[0]]];
const ageFor=(stage,y)=>({'حضانة':3+y,'ابتدائي':5+y,'إعدادي':11+y,'ثانوي':14+y,'كلية':17+y,'شباب':24}[stage]);
const BOY_SAINTS=['مارجرجس','أبو سيفين','مارمينا','الأنبا أنطونيوس','الأنبا بيشوي','الأنبا شنودة','الأنبا موسى الأسود','مار مرقس','الأنبا كاراس','الأنبا بولا','مار يوحنا','مار بطرس','الأنبا رويس','الأنبا صموئيل','الأنبا إبرام','القديس تادرس','الأنبا باخوميوس','مار توما','القديس كيرلس','الأنبا مقار'];
const GIRL_SAINTS=['قديسة دميانة','قديسة مارينا','قديسة مريم','قديسة إيريني','قديسة بربارة','قديسة مارتا','قديسة فيرينا','قديسة تكلا','قديسة أنسطاسيا','قديسة أثناسيا','قديسة يوستينا','قديسة صوفيا','قديسة كاترين','قديسة مريم المجدلية','قديسة سارة','قديسة ريبكا','قديسة إليصابات','قديسة حنة','قديسة فيلوباتير','قديسة ثاؤطوكية'];
const BOYS=['مينا','بيتر','مارك','كيرلس','أنطونيوس','يوسف','مرقس','دانيال','شنودة','بولس','فادي','جورج','إيهاب','كريم','أندرو','سامح','رامي','وجيه','ماريو','كاراس','توما','داود','يوحنا','إبرام','صموئيل','أثناسيوس','بيشوي','تادرس','نيقولا','لوقا','مكسيموس','ديمتري','يعقوب','إسحق','موسى','هاني','ماهر','نادر','مجدي','عادل'];
const GIRLS=['مريم','ماريا','يوستينا','فريدة','سارة','ماجدة','إيرين','مارتينا','دميانة','نانسي','كارولين','جوليا','فيبي','ريتا','هدى','مونيكا','تيريزا','نورهان','أنجي','سوزان','ميرنا','ماهيتاب','كيرلا','ليديا','رحاب','نيفين','ماجي','سالي','إيمان','أمل','هبة','مادونا','شيري','رنا','دينا','بسمة','جيهان','سلوى','أميرة','فيفيان'];
const FAM=['صموئيل','جرجس','عادل','فؤاد','حنا','ميلاد','رزق','زكي','شكري','وجيه','نجيب','سمير','بشاي','يعقوب','لبيب','مكرم'];
const EN={'مينا':'Mina','بيتر':'Peter','مارك':'Mark','كيرلس':'Kyrillos','أنطونيوس':'Antonios','يوسف':'Youssef','مرقس':'Morcos','دانيال':'Daniel','شنودة':'Shenouda','بولس':'Boulos','فادي':'Fady','جورج':'George','إيهاب':'Ehab','كريم':'Karim','أندرو':'Andrew','سامح':'Sameh','رامي':'Ramy','وجيه':'Wageeh','ماريو':'Mario','كاراس':'Karas','توما':'Toma','داود':'Dawoud','يوحنا':'Youhanna','إبرام':'Abram','صموئيل':'Samuel','أثناسيوس':'Athanasius','بيشوي':'Bishoy','تادرس':'Tadros','نيقولا':'Nicola','لوقا':'Luka','مكسيموس':'Maximos','ديمتري':'Dimitri','يعقوب':'Yacoub','إسحق':'Ishak','موسى':'Moussa','هاني':'Hany','ماهر':'Maher','نادر':'Nader','مجدي':'Magdy','عادل':'Adel',
'مريم':'Mariam','ماريا':'Maria','يوستينا':'Yostina','فريدة':'Farida','سارة':'Sara','ماجدة':'Magda','إيرين':'Irene','مارتينا':'Martina','دميانة':'Demiana','نانسي':'Nancy','كارولين':'Caroline','جوليا':'Julia','فيبي':'Phoebe','ريتا':'Rita','هدى':'Huda','مونيكا':'Monica','تيريزا':'Teresa','نورهان':'Nourhan','أنجي':'Angie','سوزان':'Suzan','ميرنا':'Mirna','ماهيتاب':'Mahitab','كيرلا':'Kerolla','ليديا':'Lydia','رحاب':'Rehab','نيفين':'Nevine','ماجي':'Maggie','سالي':'Sally','إيمان':'Eman','أمل':'Amal','هبة':'Heba','مادونا':'Madona','شيري':'Sherry','رنا':'Rana','دينا':'Dina','بسمة':'Basma','جيهان':'Gehan','سلوى':'Salwa','أميرة':'Amira','فيفيان':'Vivian',
'جرجس':'Gerges','فؤاد':'Fouad','حنا':'Hanna','ميلاد':'Milad','رزق':'Rizk','زكي':'Zaki','شكري':'Shokry','نجيب':'Naguib','سمير':'Samir','بشاي':'Bishay','لبيب':'Labib','مكرم':'Makram'};
const en=n=>n.split(' ').map(w=>{if(!EN[w])throw new Error('no EN for '+w);return EN[w];}).join(' ');
const STG_AR={'حضانة':'حضانة','ابتدائي':'ابتدائي','إعدادي':'إعدادي','ثانوي':'ثانوي','كلية':'كلية','شباب':'شباب'};
const STG_EN={'حضانة':'Nursery','ابتدائي':'Primary','إعدادي':'Prep','ثانوي':'Secondary','كلية':'College','شباب':'Youth'};
let ids=0,kidN=100,bi=0,gi=0,bs=0,gs=0;
const fams=[],kids=[],staff=[];
const dob=(age,i)=>{const m=1+(i*5)%12,d=1+(i*7)%28;let y=2026-age;if(m*100+d>1125)y--;return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;};
const COLORS=['#5AA9E6','#3DBE8B','#9B7EDE','#F2B544','#E8735A','#4FB3BF'];
let u=0;
for(const [stage,years] of STAGES)for(const y of years)for(const sex of ['ولاد','بنات']){
  const boy=sex==='ولاد';const saint=boy?BOY_SAINTS[bs++]:GIRL_SAINTS[gs++];
  const id='demo_fam_'+(++ids);
  fams.push({id,name:saint,stage,year:y,sex,color:COLORS[ids%COLORS.length],demo:true});
  for(let k=0;k<2;k++){kidN++;const n=boy?BOYS[bi++%BOYS.length]:GIRLS[gi++%GIRLS.length];
    kids.push({code:'K'+kidN,name:n+' '+FAM[(kidN*3)%FAM.length],nameEn:en(n+' '+FAM[(kidN*3)%FAM.length]),cls:id,sex:boy?'ولد':'بنت',dob:dob(ageFor(stage,y),kidN),demo:true});}
  u++;const tn=(boy?BOYS:GIRLS)[(boy?bi+7:gi+11)%40];
  staff.push({username:`demo.${boy?'m':'f'}${u}`,name:`${tn} ${FAM[(u*5)%FAM.length]}`,nameEn:en(`${tn} ${FAM[(u*5)%FAM.length]}`),role:'servant',leader:false,sex:boy?'ذكر':'أنثى',dob:dob(25+(u%15),u+50),cls:id,perms:['viewAtt','recAtt'],demo:true});
}
// stage leaders: one man and one woman per stage, each holds a family of the matching gender and stage
for(const [stage] of STAGES)for(const sex of ['ولاد','بنات']){
  const boy=sex==='ولاد';u++;const fam=fams.find(f=>f.stage===stage&&f.sex===sex);
  staff.push({username:`demo.lead.${stage==='حضانة'?'kg':stage==='ابتدائي'?'pri':stage==='إعدادي'?'prep':stage==='ثانوي'?'sec':stage==='كلية'?'col':'youth'}.${boy?'m':'f'}`,name:`${boy?'أمين خدمة':'أمينة خدمة'} ${stage} ${boy?'رجال':'سيدات'}`,nameEn:`${STG_EN[stage]} ${boy?'Men':'Women'} Leader`,role:'servant',leader:true,leaderStage:stage,leaderSex:sex,sex:boy?'ذكر':'أنثى',dob:dob(34+(u%12),u+90),cls:fam.id,perms:['viewAtt','recAtt','kids','notes','users'],demo:true});
}
staff.push({username:'demo.admin',name:'أدمن تجريبي',nameEn:'Demo Admin',role:'admin',leader:false,sex:'ذكر',dob:'',cls:null,perms:['all'],demo:true});
// ---- assertions ----
const famBy=Object.fromEntries(fams.map(f=>[f.id,f]));const A=[];const as=(n,c)=>{A.push([n,!!c]);};
const g=s=>s==='ولد'||s==='ذكر'?'ولاد':'بنات';
as('every family has stage+year(or general)+gender',fams.every(f=>f.stage&&f.sex&&(f.stage==='شباب'?f.year===0:f.year>0)));
as('college has exactly 4 years',[...new Set(fams.filter(f=>f.stage==='كلية').map(f=>f.year))].sort().join()==='1,2,3,4');
as('youth is general (no years)',fams.filter(f=>f.stage==='شباب').every(f=>f.year===0));
as('saint family names are unique',new Set(fams.map(f=>f.name)).size===fams.length);
as('boys families only boy saints, girls only girl saints',fams.every(f=>f.sex==='ولاد'?BOY_SAINTS.includes(f.name):GIRL_SAINTS.includes(f.name)));
as('every kid is in a family',kids.every(k=>famBy[k.cls]));
as('kid gender matches family',kids.every(k=>g(k.sex)===famBy[k.cls].sex));
as('every servant holds a family',staff.filter(s=>s.role==='servant').every(s=>famBy[s.cls]));
as('servant gender matches family',staff.filter(s=>s.role==='servant').every(s=>g(s.sex)===famBy[s.cls].sex));
as('leader stage and gender match their family',staff.filter(s=>s.leader).every(s=>famBy[s.cls].stage===s.leaderStage&&famBy[s.cls].sex===s.leaderSex&&g(s.sex)===s.leaderSex));
as('every stage has a male and a female leader',STAGES.every(([st])=>['ولاد','بنات'].every(sx=>staff.some(s=>s.leader&&s.leaderStage===st&&s.leaderSex===sx))));
as('every family has at least one servant',fams.every(f=>staff.some(s=>s.cls===f.id)));
as('kid codes unique and distinct from existing K001-K016',new Set(kids.map(k=>k.code)).size===kids.length&&kids.every(k=>+k.code.slice(1)>16));
as('usernames unique',new Set(staff.map(s=>s.username)).size===staff.length);
const age=(d)=>{const[y,m,dd]=d.split('-').map(Number);let a=2026-y;if(11*100+25<m*100+dd)a--;return a;};
as('kid ages fit the stage (+-1 year)',kids.every(k=>{const f=famBy[k.cls];return Math.abs(age(k.dob)-ageFor(f.stage,f.year))<=1;}));
const AR=/^[\u0621-\u063A\u0641-\u0652\u0670\u0671]+(?: [\u0621-\u063A\u0641-\u0652\u0670\u0671]+)*$/,ENR=/^[A-Za-z]+(?: [A-Za-z]+)*$/;
as('every kid and account has an Arabic-only AND an English-only name',[...kids,...staff].every(x=>AR.test(x.name)&&ENR.test(x.nameEn)));
as('English names are unique among kids',new Set(kids.map(k=>k.nameEn)).size===kids.length);
as('every record marked demo',[...fams,...kids,...staff].every(x=>x.demo));
as('no passwords in the seed',!JSON.stringify(staff).includes('password'));
fs.writeFileSync('demo-seed.json',JSON.stringify({asOf:TODAY,families:fams,kids,staff},null,1));
console.log(`families ${fams.length}, kids ${kids.length}, staff ${staff.length}`);
for(const [n,ok] of A)console.log(ok?'PASS':'FAIL',n);

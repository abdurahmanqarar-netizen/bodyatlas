(function(){
const UI={
en:{app:'BodyAtlas',courses:'Courses',cards:'Flashcards',dict:'Glossary',prog:'Progress',set:'Settings',welcome:'Welcome back',sub:'Course-based anatomy for medical students',overall:'Overall',lessons:'Lessons',exams:'Exams',cont:'Continue',lesson:'Lesson',of:'of',practice:'Practice',courseExam:'Course exam',questions:'questions',best:'Best',passed:'Passed',terms:'terms',keyTerms:'Key terms',watch:'Watch the drawing video',video:'Drawing lesson',step:'Step',play:'Play',done:'Mark lesson complete',nextLesson:'Next lesson',toExam:'Go to the course exam',locked:'Finish the previous lesson first',review:'Quick review',reviewSub:'Answer a few questions from the previous lesson before you start',correct:'Correct!',wrong:'Not quite.',answer:'Correct answer',next:'Next',finish:'Finish',reviewDone:'Review complete',startLesson:'Start the lesson',score:'Score',passMsg:'Great work! You passed this course.',failMsg:'You need 70% to pass. Review the lessons and try again.',retry:'Try again',backCourse:'Back to course',allCards:'All terms, shuffled',pickCourse:'Or choose a course',learned:'learned',tapFlip:'Tap to flip',again:'Review again',know:'I know it',cardsDone:'You went through all the cards',restart:'Start again',searchPh:'Search terms...',none:'Nothing found',finalExam:'Final exam',finalSub:'20 mixed questions from every course',coursesPassed:'Courses passed',termsLearned:'Terms learned',notTaken:'Not taken',language:'Language',theme:'Theme',light:'Light',dark:'Dark',system:'System',font:'Text size',small:'Small',medium:'Medium',large:'Large',vspeed:'Video speed',slow:'Slow',normal:'Normal',fast:'Fast',gate:'Review before each lesson',gateSub:'Questions from the previous lesson',resetP:'Reset progress',resetQ:'Delete all progress?',about:'About',aboutTxt:'Version 4.1 · Works offline. Images are AI-generated illustrations; diagrams are simplified sketches. Check content with your teacher.',watchFirst:'Watch the video to complete the lesson',topic:'Topic',watched:'Video watched',read:'Reading',diagram:'Labeled diagram',enOnly:'Whiteboard video lesson, narrated (English)',drawing:'Drawing practice'},
ps:{app:'BodyAtlas',courses:'کورسونه',cards:'فلیش کارتونه',dict:'قاموس',prog:'پرمختګ',set:'تنظیمات',welcome:'ښه راغلاست',sub:'د طب محصلینو لپاره کورس بېس اناټومي',overall:'ټول',lessons:'درسونه',exams:'ازموینې',cont:'دوام ورکړئ',lesson:'درس',of:'له',practice:'تمرین',courseExam:'د کورس ازموینه',questions:'پوښتنې',best:'غوره',passed:'بریالی',terms:'اصطلاحات',keyTerms:'مهمې اصطلاحګانې',watch:'د رسامۍ ویډیو وګورئ',video:'د رسامۍ درس',step:'ګام',play:'پیل',done:'درس بشپړ شو',nextLesson:'بل درس',toExam:'د کورس ازموینې ته',locked:'لومړی مخکینی درس بشپړ کړئ',review:'لنډه بیاکتنه',reviewSub:'د نوي درس تر پیل مخکې د تېر درس څو پوښتنو ته ځواب ورکړئ',correct:'سم دی!',wrong:'سم نه دی.',answer:'سم ځواب',next:'بله',finish:'پای',reviewDone:'بیاکتنه بشپړه شوه',startLesson:'درس پیل کړئ',score:'نمره',passMsg:'ښه کار! دا کورس مو بریالی کړ.',failMsg:'د بریا لپاره ۷۰٪ ته اړتیا ده. درسونه بیا وګورئ.',retry:'بیا هڅه',backCourse:'کورس ته ستنېدل',allCards:'ټول اصطلاحات، ګډ',pickCourse:'یا یو کورس وټاکئ',learned:'زده شوي',tapFlip:'د اړولو لپاره ټک کړئ',again:'بیا یې ګورم',know:'زده مې دی',cardsDone:'ټول کارتونه مو ولیدل',restart:'بیا پیل',searchPh:'اصطلاح ولټوئ...',none:'هېڅ ونه موندل شو',finalExam:'وروستۍ ازموینه',finalSub:'له ټولو کورسونو ۲۰ ګډې پوښتنې',coursesPassed:'بریالي کورسونه',termsLearned:'زده شوي اصطلاحات',notTaken:'نه ده ورکړل شوې',language:'ژبه',theme:'بڼه',light:'روښانه',dark:'تیاره',system:'سیستم',font:'د متن اندازه',small:'کوچنی',medium:'منځنی',large:'لوی',vspeed:'د ویډیو سرعت',slow:'ورو',normal:'عادي',fast:'چټک',gate:'د هر درس مخکې بیاکتنه',gateSub:'د تېر درس پوښتنې',resetP:'پرمختګ پاک کړه',resetQ:'ټول پرمختګ پاک شي؟',about:'په اړه',aboutTxt:'نسخه ۴.۱ · بې انټرنېټه کار کوي. انځورونه ساده تدریسي رسمونه دي.',watchFirst:'د درس بشپړولو لپاره ویډیو وګورئ',topic:'موضوع',watched:'ویډیو ولیدل شوه',read:'لوستل',diagram:'لیبل شوی ډیاګرام',enOnly:'د وایټبورډ غږیز ویډیو درس (انګلیسي)',drawing:'د رسم تمرین'},
fa:{app:'BodyAtlas',courses:'کورس‌ها',cards:'فلش‌کارت',dict:'قاموس',prog:'پیشرفت',set:'تنظیمات',welcome:'خوش آمدید',sub:'اناتومی کورس‌محور برای محصلان طب',overall:'مجموع',lessons:'درس‌ها',exams:'امتحان‌ها',cont:'ادامه',lesson:'درس',of:'از',practice:'تمرین',courseExam:'امتحان کورس',questions:'سؤال',best:'بهترین',passed:'کامیاب',terms:'اصطلاح',keyTerms:'اصطلاحات مهم',watch:'ویدیوی رسامی را ببینید',video:'درس رسامی',step:'مرحله',play:'پخش',done:'درس تکمیل شد',nextLesson:'درس بعدی',toExam:'رفتن به امتحان کورس',locked:'اول درس قبلی را تمام کنید',review:'مرور کوتاه',reviewSub:'پیش از شروع، به چند سؤال از درس قبلی جواب دهید',correct:'درست است!',wrong:'درست نیست.',answer:'جواب درست',next:'بعدی',finish:'پایان',reviewDone:'مرور تمام شد',startLesson:'شروع درس',score:'نمره',passMsg:'عالی! این کورس را کامیاب شدید.',failMsg:'برای کامیابی ۷۰٪ لازم است. درس‌ها را دوباره ببینید.',retry:'دوباره',backCourse:'بازگشت به کورس',allCards:'همه اصطلاحات، مخلوط',pickCourse:'یا یک کورس انتخاب کنید',learned:'یاد گرفته',tapFlip:'برای چرخاندن لمس کنید',again:'دوباره مرور',know:'بلدم',cardsDone:'همه کارت‌ها را دیدید',restart:'شروع دوباره',searchPh:'جستجوی اصطلاح...',none:'چیزی پیدا نشد',finalExam:'امتحان نهایی',finalSub:'۲۰ سؤال مخلوط از همه کورس‌ها',coursesPassed:'کورس‌های کامیاب',termsLearned:'اصطلاحات یادگرفته',notTaken:'داده نشده',language:'زبان',theme:'نما',light:'روشن',dark:'تاریک',system:'سیستم',font:'اندازه متن',small:'کوچک',medium:'متوسط',large:'بزرگ',vspeed:'سرعت ویدیو',slow:'آهسته',normal:'عادی',fast:'تیز',gate:'مرور پیش از هر درس',gateSub:'سؤال‌های درس قبلی',resetP:'پاک کردن پیشرفت',resetQ:'همه پیشرفت پاک شود؟',about:'درباره',aboutTxt:'نسخه ۴.۱ · بدون انترنت کار می‌کند. تصاویر طرح‌های ساده آموزشی‌اند.',watchFirst:'برای تکمیل درس ویدیو را ببینید',topic:'موضوع',watched:'ویدیو دیده شد',read:'مطالعه',diagram:'دیاگرام با نام‌گذاری',enOnly:'درس ویدیویی وایت‌بورد با صدا (انگلیسی)',drawing:'تمرین رسامی'},
ur:{app:'BodyAtlas',courses:'کورسز',cards:'فلیش کارڈز',dict:'لغت',prog:'پیش رفت',set:'ترتیبات',welcome:'خوش آمدید',sub:'میڈیکل طلبہ کے لیے کورس پر مبنی اناٹومی',overall:'مجموعی',lessons:'اسباق',exams:'امتحانات',cont:'جاری رکھیں',lesson:'سبق',of:'میں سے',practice:'مشق',courseExam:'کورس امتحان',questions:'سوالات',best:'بہترین',passed:'کامیاب',terms:'اصطلاحات',keyTerms:'اہم اصطلاحات',watch:'ڈرائنگ ویڈیو دیکھیں',video:'ڈرائنگ سبق',step:'مرحلہ',play:'چلائیں',done:'سبق مکمل',nextLesson:'اگلا سبق',toExam:'کورس امتحان کی طرف',locked:'پہلے پچھلا سبق مکمل کریں',review:'مختصر جائزہ',reviewSub:'شروع کرنے سے پہلے پچھلے سبق کے چند سوالات حل کریں',correct:'درست!',wrong:'درست نہیں۔',answer:'درست جواب',next:'اگلا',finish:'ختم',reviewDone:'جائزہ مکمل',startLesson:'سبق شروع کریں',score:'اسکور',passMsg:'شاباش! آپ یہ کورس پاس کر گئے۔',failMsg:'پاس ہونے کے لیے ۷۰٪ درکار ہے۔ اسباق دوبارہ دیکھیں۔',retry:'دوبارہ کوشش',backCourse:'کورس پر واپس',allCards:'تمام اصطلاحات، ملی جلی',pickCourse:'یا ایک کورس منتخب کریں',learned:'یاد',tapFlip:'پلٹنے کے لیے ٹیپ کریں',again:'دوبارہ دیکھوں گا',know:'مجھے آتا ہے',cardsDone:'آپ نے تمام کارڈز دیکھ لیے',restart:'دوبارہ شروع',searchPh:'اصطلاح تلاش کریں...',none:'کچھ نہیں ملا',finalExam:'فائنل امتحان',finalSub:'تمام کورسز سے ۲۰ ملے جلے سوالات',coursesPassed:'پاس شدہ کورسز',termsLearned:'یاد کی گئی اصطلاحات',notTaken:'نہیں دیا گیا',language:'زبان',theme:'تھیم',light:'روشن',dark:'تاریک',system:'سسٹم',font:'متن کا سائز',small:'چھوٹا',medium:'درمیانہ',large:'بڑا',vspeed:'ویڈیو کی رفتار',slow:'آہستہ',normal:'معمول',fast:'تیز',gate:'ہر سبق سے پہلے جائزہ',gateSub:'پچھلے سبق کے سوالات',resetP:'پیش رفت صاف کریں',resetQ:'تمام پیش رفت حذف کریں؟',about:'متعلق',aboutTxt:'ورژن ۴.۱ · آف لائن کام کرتی ہے۔ خاکے سادہ تدریسی ڈرائنگز ہیں۔',watchFirst:'سبق مکمل کرنے کے لیے ویڈیو دیکھیں',topic:'موضوع',watched:'ویڈیو دیکھ لی',read:'مطالعہ',diagram:'لیبل شدہ خاکہ',enOnly:'وائٹ بورڈ ویڈیو سبق، آواز کے ساتھ (انگریزی)',drawing:'ڈرائنگ کی مشق'}};
const LANGS=[['en','English'],['ps','پښتو'],['fa','دری'],['ur','اردو']];
let S=JSON.parse(localStorage.getItem('anat2')||'{}');
S.read=S.read||{};S.vid=S.vid||{};S.gate=S.gate||{};S.quiz=S.quiz||{};S.known=S.known||{};S.final=S.final||null;
S.cfg=Object.assign({lang:'ps',theme:'light',font:'m',speed:1,gate:true},S.cfg||{});
Object.assign(UI.en,{prev:'Back',clin:'Clinical note',anat:'Anatomy',phys:'Physiology',soon:'Coming soon',soonSub:'Physiology courses will be added in a future update.',tapTerm:'Tap any blue word to learn more',meaning:'Meaning',fromLesson:'Lesson'});
Object.assign(UI.ps,{prev:'شاته',clin:'کلينيکي يادونه',anat:'اناټومي',phys:'فزيولوژي',soon:'ډېر ژر',soonSub:'د فزيولوژۍ کورسونه به په راتلونکي تازه نسخه کې زيات شي.',tapTerm:'پر هر شين لغت ټک وکړئ چې نور معلومات راشي',meaning:'معنا',fromLesson:'درس'});
Object.assign(UI.fa,{prev:'قبلی',clin:'نکته کلینیکی',anat:'اناتومی',phys:'فزیولوژی',soon:'به‌زودی',soonSub:'کورس‌های فزیولوژی در نسخه بعدی اضافه می‌شوند.',tapTerm:'روی هر کلمه آبی بزنید تا معلومات بیشتر ببینید',meaning:'معنا',fromLesson:'درس'});
Object.assign(UI.ur,{prev:'پیچھے',clin:'کلینیکل نوٹ',anat:'اناٹومی',phys:'فزیالوجی',soon:'جلد آرہا ہے',soonSub:'فزیالوجی کورسز اگلی اپ ڈیٹ میں شامل کیے جائیں گے۔',tapTerm:'مزید معلومات کے لیے کسی بھی نیلے لفظ پر ٹیپ کریں',meaning:'معنی',fromLesson:'سبق'});
const save=()=>localStorage.setItem('anat2',JSON.stringify(S));
let T,C;const M=document.getElementById('m');let stack=[];
let TDB=[],TRE=null;
function mergeExtra(l){const X=window.EXTRA||{};const db={};
 C.forEach((c,ci)=>c.lessons.forEach((ls,li)=>{const k=c.id+'_'+ls.id;const x=X[k]||{};const e=x[l]||x.en||{};
  if(!ls._m){ls._m=1;ls.more=e.more||[];ls.note=e.note||'';ls.info=e.info||{};const have=new Set(ls.terms.map(t=>t[0]));
   (e.add||[]).forEach(a=>{if(!have.has(a[0])){ls.terms.push([a[0],a[1]]);ls.info[a[0]]=a[2];have.add(a[0])}});
   Object.assign(IMGMAP.terms,Object.fromEntries(Object.entries(x.img||{}).filter(([t])=>!IMGMAP.terms[t])))}
  ls.terms.forEach(t=>{if(!db[t[0]])db[t[0]]={t:t[0],m:t[1],i:ls.info[t[0]]||'',ci,li}})}));
 TDB=Object.values(db).sort((a,b)=>b.t.length-a.t.length);
 const rx=TDB.map(d=>d.t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));TRE=rx.length?new RegExp('\\b('+rx.join('|')+')(?:e?s)?\\b','gi'):null}
function applyCfg(){const l=S.cfg.lang;T=UI[l];C=window['CONTENT_'+l].courses;mergeExtra(l);document.body.dir=l=='en'?'ltr':'rtl';document.documentElement.lang=l;
 const dk=S.cfg.theme=='dark'||(S.cfg.theme=='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.body.classList.toggle('dark',dk);
 document.documentElement.style.setProperty('--fs',{s:'14px',m:'16px',l:'18.5px'}[S.cfg.font]);
 const nb=x=>`<button data-v="${x[0]}" onclick="nav('${x[0]}')"><svg class="i"><use href="#${x[1]}"/></svg>${x[2]}</button>`;
 document.getElementById('nav').innerHTML=nb(['home','i-home',T.courses])+nb(['cards','i-cards',T.cards])+`<button class="mid" onclick="contNext()"><span class="fab"><svg class="i"><use href="#i-play"/></svg></span></button>`+nb(['dict','i-book',T.dict])+nb(['prog','i-chart',T.prog])}
window.contNext=function(){const nu=nextUp();if(nu){nav('home');openLesson(nu[0],nu[1])}else{nav('home');go(finalExam)}};
// term linking
function linked(txt){if(!TRE)return en(txt);let out='',last=0;String(txt).replace(TRE,(m,g,off)=>{const d=TDB.find(x=>x.t.toLowerCase()==g.toLowerCase());out+=en(txt.slice(last,off))+`<span class="tm en" onclick="term(${TDB.indexOf(d)})">${esc(m)}</span>`;last=off+m.length;return m});return out+en(txt.slice(last))}
window.termByName=function(n){const i=TDB.findIndex(x=>x.t.toLowerCase()==String(n).toLowerCase());if(i>=0)term(i);else{const j=TDB.findIndex(x=>String(n).toLowerCase().includes(x.t.toLowerCase()));if(j>=0)term(j)}};
window.term=function(i){const d=TDB[i];if(!d)return;closeSheet();const im=IMGMAP.terms[d.t];const c=C[d.ci];
 const bg=document.createElement('div');bg.className='sheetbg';bg.onclick=closeSheet;const sh=document.createElement('div');sh.className='sheet';
 sh.innerHTML=`<div class="grab"></div><h2 class="en">${esc(d.t)}</h2><div class="mean">${en(d.m)}</div>${im?`<img src="img/${im}.jpg" alt="">`:''}${d.i?`<p>${linked(d.i)}</p>`:''}<div class="mut" style="margin-top:10px;color:${c.color}">${esc(c.title)} · ${esc(c.lessons[d.li].title)}</div><button class="btn alt" onclick="closeSheet()">${ic('i-close')}</button>`;
 document.body.append(bg,sh);requestAnimationFrame(()=>{bg.classList.add('on');sh.classList.add('on')})};
window.closeSheet=function(){document.querySelectorAll('.sheet,.sheetbg').forEach(e=>e.remove())};
// labelled image
function labImg(k,i,src){const A=(window.ANNO||{})[k+'_'+(i+1)]||[];if(!A.length)return `<img class="photo" loading="lazy" src="img/${src}.jpg" alt="">`;
 const side={L:[],R:[]};A.forEach(a=>side[a[1]<.5?'L':'R'].push(a));let svg='',tags='';
 for(const s of ['L','R']){const arr=side[s].slice().sort((a,b)=>a[2]-b[2]);let prev=-1;arr.forEach(a=>{let y=Math.max(.06,a[2]);if(y-prev<.09)y=prev+.09;y=Math.min(y,.95);prev=y;
  const tx=s=='L'?3:97;svg+=`<line x1="${a[1]*100}" y1="${a[2]*100}" x2="${tx}" y2="${y*100}" stroke="#FF3B30" stroke-width=".6"/><circle cx="${a[1]*100}" cy="${a[2]*100}" r="1.6" fill="#FF3B30" stroke="#fff" stroke-width=".8"/>`;
  tags+=`<span class="tag" onclick="termByName('${a[0].replace(/'/g,"\\'")}')" style="top:${y*100}%;${s=='L'?'left:1%':'right:1%'};transform:translateY(-50%)">${esc(a[0])}</span>`})}
 return `<div class="lab"><img class="photo" loading="lazy" src="img/${src}.jpg" alt=""><svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">${svg}</svg>${tags}</div>`}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const en=s=>String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([A-Za-z][A-Za-z0-9'\-\.\(\)\/ ]*[A-Za-z0-9\)])/g,'<span class="en">$1</span>');
const ic=(n,c)=>`<svg class="i ${c||''}"><use href="#${n}"/></svg>`;
const key=(ci,li)=>C[ci].id+'_'+C[ci].lessons[li].id;
const isDone=(ci,li)=>!!S.vid[key(ci,li)];
function setTitle(t,b){document.getElementById('title').textContent=t;document.getElementById('back').style.display=b?'flex':'none'}
function go(fn,args){stopVideo();if(window.closeSheet)closeSheet();stack.push([fn,args||[]]);fn(...(args||[]));scrollTo(0,0)}
function rerender(){const top=stack[stack.length-1];if(top)top[0](...top[1])}
window.goBack=function(){if(document.querySelector('.sheet')){closeSheet();return true}stopVideo();if(stack.length>1){stack.pop();rerender();scrollTo(0,0);return true}if(stack.length&&stack[0][0]!==home){nav('home');return true}return false};
window.nav=function(v){stopVideo();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v==v));stack=[];
 go({home,cards:cardsPick,dict,prog,set:settings}[v])};
function cprog(ci){const c=C[ci];const n=c.lessons.length+1;const d=c.lessons.filter((l,i)=>isDone(ci,i)).length+(S.quiz[c.id]>=70?1:0);return Math.round(d/n*100)}
function total(){let n=0,d=0;C.forEach((c,ci)=>{n+=c.lessons.length+1;d+=c.lessons.filter((l,i)=>isDone(ci,i)).length+(S.quiz[c.id]>=70?1:0)});return n?Math.round(d/n*100):0}
function nextUp(){for(let ci=0;ci<C.length;ci++)for(let li=0;li<C[ci].lessons.length;li++)if(!isDone(ci,li))return [ci,li];return null}
function figSVG(id,hl,cls){const f=window.FIGS[id];if(!f)return'';const tmp=document.createElement('div');tmp.innerHTML=`<svg class="fig ${cls||''}" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">${f}</svg>`;
 if(hl&&hl.length){tmp.querySelectorAll('g.s').forEach((g,i)=>{g.classList.add(hl.includes(i)?'hl':'dim')})}return tmp.innerHTML}
// HOME
function home(){setTitle(T.app,false);const p=total();const nu=nextUp();const lessonsDone=Object.keys(S.vid).length;const examsDone=Object.keys(S.quiz).length;
 M.innerHTML=`<div class="hero"><h2>${T.welcome} 👋</h2><p>${T.sub}</p><div class="pbar"><i style="width:${p}%"></i></div>
 <div class="stats"><div><b>${p}%</b>${T.overall}</div><div><b>${lessonsDone}</b>${T.lessons}</div><div><b>${examsDone}</b>${T.exams}</div></div>
 ${nu?`<button class="btn" style="background:#fff;color:var(--p)" onclick="openLesson(${nu[0]},${nu[1]})">${ic('i-play')} ${T.cont}: ${esc(C[nu[0]].lessons[nu[1]].title)}</button>`:''}</div>
 <div class="seg" style="margin:4px 0 6px">${['anat','phys'].map(x=>`<button class="${(S.subj||'anat')==x?'on':''}" onclick="S.subj='${x}';save();home()">${T[x]}</button>`).join('')}</div>`+((S.subj||'anat')=='phys'?`<div class="card score soon">${ic('i-lock').replace('class="i','style="width:48px;height:48px;color:var(--p)" class="i')}<h2>${T.phys}</h2><p class="mut">${T.soon} · ${T.soonSub}</p></div>`:`<div class="sec">${T.anat}</div>`+C.map((c,i)=>{const pp=cprog(i);return `<div class="card course" onclick="go(course,[${i}])"><div class="cic" style="background:${c.color}">${ic(c.icon)}</div><div class="grow"><h3>${esc(c.title)}</h3><div class="mut">${c.lessons.length} ${T.lessons} · ${pp}%</div><div class="pbar"><i style="width:${pp}%;background:${c.color}"></i></div></div>${S.quiz[c.id]>=70?ic('i-trophy','').replace('class="i','style="color:#F9A825" class="i'):''}</div>`}).join('')+
 `<div class="card course" onclick="go(finalExam)"><div class="cic" style="background:linear-gradient(135deg,#F9A825,#F57C00)">${ic('i-trophy')}</div><div class="grow"><h3>${T.finalExam}</h3><div class="mut">${T.finalSub}${S.final!=null?' · '+T.best+': '+S.final+'%':''}</div></div></div>`)}
window.course=function(ci){const c=C[ci];setTitle(c.title,true);
 M.innerHTML=`<div class="card" style="background:${c.color};color:#fff"><div class="cic" style="background:rgba(255,255,255,.2)">${ic(c.icon)}</div><h2 style="margin-top:8px">${esc(c.title)}</h2><div class="pbar" style="background:rgba(255,255,255,.3)"><i style="width:${cprog(ci)}%;background:#fff"></i></div></div>
 <div class="sec">${T.lessons}</div><div class="card">`+c.lessons.map((l,i)=>{const dn=isDone(ci,i);const lk=i>0&&!isDone(ci,i-1);
  return `<div class="item" onclick="${lk?`toast(T.locked)`:`openLesson(${ci},${i})`}" style="${lk?'opacity:.55':''}"><div class="num ${dn?'done':lk?'lock':''}">${dn?ic('i-check'):lk?ic('i-lock'):i+1}</div><div class="grow"><b>${esc(l.title)}</b><div class="mut">${l.sections.length} ${T.topic} · ${ic('i-video').replace('class="i','style="width:16px;height:16px" class="i')} ${S.vid[key(ci,i)]?T.watched:T.video}</div></div></div>`}).join('')+`</div>
 <div class="sec">${T.practice}</div><div class="card">
 <div class="item" onclick="go(quiz,[${ci}])"><div class="num">${ic('i-quiz')}</div><div class="grow"><b>${T.courseExam}</b><div class="mut">${c.quiz.length} ${T.questions}${S.quiz[c.id]!=null?` · ${T.best}: ${S.quiz[c.id]}%`:''}</div></div>${S.quiz[c.id]>=70?`<span class="badge">${ic('i-check').replace('class="i','style="width:14px;height:14px" class="i')}${T.passed}</span>`:''}</div>
 <div class="item" onclick="go(cards,[${ci}])"><div class="num">${ic('i-cards')}</div><div class="grow"><b>${T.cards}</b><div class="mut">${terms(c).length} ${T.terms}</div></div></div></div>`};
const terms=c=>c.lessons.flatMap(l=>l.terms);
window.openLesson=function(ci,li){if(li>0&&!isDone(ci,li-1)){toast(T.locked);return}
 if(S.cfg.gate&&li>0&&!S.gate[key(ci,li)]&&!isDone(ci,li))go(gate,[ci,li]);else go(lesson,[ci,li])};
// REVIEW GATE
let G;
window.gate=function(ci,li){const prev=C[ci].lessons[li-1];setTitle(T.review,true);G={ci,li,qs:prev.review,i:0,ok:0,wrong:[]};
 M.innerHTML=`<div class="card gatehead"><div class="cic">${ic('i-gate')}</div><div><b>${T.review}: ${esc(prev.title)}</b><div class="mut">${T.reviewSub}</div></div></div><div id="gq"></div>`;showG()};
function showG(){const q=G.qs[G.i];const el=document.getElementById('gq');if(!q){return endG()}
 el.innerHTML=`<div class="card"><div class="qh"><span>${G.i+1} / ${G.qs.length}</span></div><div class="qq">${en(q.q)}</div>${q.o.map((o,i)=>`<button class="opt" onclick="ansG(${i},this)">${en(o)}</button>`).join('')}<div id="gx"></div></div>`}
window.ansG=function(i,el){const q=G.qs[G.i];const bs=document.querySelectorAll('#gq .opt');if(bs[0].disabled)return;bs.forEach(b=>b.disabled=true);bs[q.a].classList.add('ok');
 const right=i==q.a;if(right)G.ok++;else{el.classList.add('bad');G.wrong.push(q)}
 document.getElementById('gx').innerHTML=`<div class="expl">${ic(right?'i-check':'i-bulb')}<div><b>${right?T.correct:T.wrong}</b> ${right?'':`${T.answer}: ${en(q.o[q.a])}. `}${en(q.x)}</div></div><button class="btn" onclick="G.i++;showG()">${G.i<G.qs.length-1?T.next:T.finish} ${ic('i-next','flipx')}</button>`};
function endG(){S.gate[key(G.ci,G.li)]=1;save();document.getElementById('gq').innerHTML=`<div class="card score"><div class="big">${G.ok}/${G.qs.length}</div><p>${T.reviewDone}</p>
 ${G.wrong.map(q=>`<div class="expl" style="text-align:start">${ic('i-bulb')}<div><b>${en(q.q)}</b><br>${T.answer}: ${en(q.o[q.a])}<br><span class="mut">${en(q.x)}</span></div></div>`).join('')}
 <button class="btn" onclick="stack.pop();go(lesson,[${G.ci},${G.li}])">${ic('i-play')} ${T.startLesson}</button></div>`}
// LESSON
window.lesson=function(ci,li){const c=C[ci],l=c.lessons[li];setTitle(l.title,true);S.read[key(ci,li)]=1;save();
 M.innerHTML=`<div class="card lesson"><div class="mut">${esc(c.title)} · ${T.lesson} ${li+1} ${T.of} ${c.lessons.length}</div><h2>${esc(l.title)}</h2><img class="photo" src="img/${IMGMAP.topics[key(ci,li)][0]}.jpg" alt=""><div class="lbl">${ic('i-pencil').replace('class="i','style="width:14px;height:14px" class="i')} ${T.diagram}</div><div class="figbox">${figSVG(l.fig)}</div></div>`+
 `<div class="mut" style="margin:0 6px 10px;display:flex;gap:6px;align-items:center">${ic('i-touch').replace('class="i','style="width:16px;height:16px" class="i')} ${T.tapTerm}</div>`+
 l.sections.map((s,i)=>`<div class="card topic"><h3><span class="n">${i+1}</span>${en(s.h)}</h3>${s.text.map(p=>`<p>${linked(p)}</p>`).join('')}${labImg(key(ci,li),i,IMGMAP.topics[key(ci,li)][i])}${(l.more[i]||[]).map(p=>`<p>${linked(p)}</p>`).join('')}</div>`).join('')+
 (l.note?`<div class="card"><div class="note"><b>${ic('i-info').replace('class="i','style="width:18px;height:18px" class="i')} ${T.clin}</b><p>${linked(l.note)}</p></div></div>`:'')+
 `<div class="card"><h3 style="margin-bottom:6px">${T.keyTerms}</h3><table class="terms">${l.terms.map(t=>`<tr onclick="termByName('${t[0].replace(/'/g,"\\'")}')"><td class="en">${esc(t[0])}</td><td>${en(t[1])}</td></tr>`).join('')}</table></div>
 <button class="btn" onclick="go(videoScr,[${ci},${li}])">${ic('i-video')} ${T.watch}</button>`};
// VIDEO (animated drawing)
let V=null;
function stopVideo(){if(V){V.stop=true;clearTimeout(V.t);V=null}const v=document.getElementById('lv');if(v)v.pause()}
window.videoScr=function(ci,li){const c=C[ci],l=c.lessons[li];setTitle(T.video+': '+l.title,true);
 M.innerHTML=`<div class="vwrap"><video id="lv" controls playsinline preload="metadata" poster="img/${IMGMAP.topics[key(ci,li)][0]}.jpg" src="videos/${key(ci,li)}.mp4"></video></div>
 <div class="mut" style="margin:8px 4px">${T.enOnly}</div><div id="vend"></div>
 <button class="btn alt" onclick="go(drawScr,[${ci},${li}])">${ic('i-pencil')} ${T.drawing}</button>`;
 const v=document.getElementById('lv');let fired=false;const fin=()=>{if(fired)return;fired=true;V={ci,li};finishVideo()};
 v.addEventListener('ended',fin);v.addEventListener('timeupdate',()=>{if(v.duration&&v.currentTime/v.duration>0.95)fin()});v.play().catch(()=>{})};
window.drawScr=function(ci,li){const c=C[ci],l=c.lessons[li];setTitle(T.drawing+': '+l.title,true);
 M.innerHTML=`<div class="player"><div class="stage" id="stage">${figSVG(l.fig,null,'vid')}<svg class="i pencil" id="pen" style="opacity:0"><use href="#i-pencil"/></svg></div>
 <div class="cap"><span class="st" id="vst"></span><span id="vcap"></span></div>
 <div class="ctrl"><button class="ib" id="vpp" onclick="togglePlay()">${ic('i-pause')}</button><div class="pbar"><i id="vpb" style="width:0"></i></div><button class="ib" onclick="startVideo(${ci},${li})">${ic('i-replay')}</button></div></div>
 <div id="vend"></div>`;startVideo(ci,li)};
window.startVideo=function(ci,li){stopVideo();const l=C[ci].lessons[li];const svg=document.querySelector('#stage svg');const groups=[...svg.querySelectorAll('g.s')];
 groups.forEach(g=>{g.style.opacity=0});document.getElementById('vend').innerHTML='';
 V={ci,li,i:0,groups,caps:l.video,paused:false,stop:false};document.getElementById('vpp').innerHTML=ic('i-pause');playStep()};
function playStep(){if(!V||V.stop)return;const {groups,caps}=V;const n=groups.length;
 if(V.i>=n){document.getElementById('vpb').style.width='100%';document.getElementById('pen').style.opacity=0;finishVideo();return}
 const g=groups[V.i];const sp=S.cfg.speed;const dur=2600/sp;
 document.getElementById('vst').textContent=T.step+' '+(V.i+1)+'/'+n;document.getElementById('vcap').innerHTML=en(caps[V.i]||'');
 document.getElementById('vpb').style.width=(V.i/n*100)+'%';
 g.style.opacity=1;const els=[...g.querySelectorAll('path,circle,rect')];const txt=[...g.querySelectorAll('text')];
 txt.forEach(t=>{t.style.transition='none';t.style.opacity=0});
 els.forEach(e=>{let len=200;try{len=e.getTotalLength()}catch(x){}e.style.transition='none';e.style.strokeDasharray=len;e.style.strokeDashoffset=len;e.dataset.fo=getComputedStyle(e).fillOpacity;e.style.fillOpacity=0});
 // pencil follows first element
 const pen=document.getElementById('pen'),stage=document.getElementById('stage');
 if(els[0]&&els[0].getPointAtLength){pen.style.opacity=1;const sv=stage.querySelector('svg');const r=sv.getBoundingClientRect(),sr=stage.getBoundingClientRect();const k=r.width/300;let t0=null;
  const step=ts=>{if(!V||V.stop||V.paused){return}if(!t0)t0=ts;const f=Math.min(1,(ts-t0)/(dur*.8));try{const L=els[0].getTotalLength();const pt=els[0].getPointAtLength(L*f);pen.style.left=(r.left-sr.left+pt.x*k)+'px';pen.style.top=(r.top-sr.top+pt.y*k-24)+'px'}catch(x){}if(f<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
 requestAnimationFrame(()=>requestAnimationFrame(()=>{els.forEach((e,j)=>{e.style.transition=`stroke-dashoffset ${dur*.8}ms ease ${j*Math.min(120,dur*.3/els.length)}ms, fill-opacity 600ms ease ${dur*.75}ms`;e.style.strokeDashoffset=0;e.style.fillOpacity=e.dataset.fo});
  txt.forEach(t=>{t.style.transition=`opacity 500ms ease ${dur*.6}ms`;t.style.opacity=1})}));
 V.t=setTimeout(()=>{if(!V||V.stop)return;els.forEach(e=>{e.style.strokeDasharray='';e.style.strokeDashoffset=''});V.i++;if(!V.paused)playStep()},dur+700/sp)}
window.togglePlay=function(){if(!V){const top=stack[stack.length-1];startVideo(...top[1]);return}V.paused=!V.paused;document.getElementById('vpp').innerHTML=ic(V.paused?'i-play':'i-pause');if(!V.paused){clearTimeout(V.t);playStep()}else clearTimeout(V.t)};
function finishVideo(){const {ci,li}=V;V=null;const pp=document.getElementById('vpp');if(pp)pp.innerHTML=ic('i-replay');const k=key(ci,li);const first=!S.vid[k];S.vid[k]=1;save();
 const last=li==C[ci].lessons.length-1;
 document.getElementById('vend').innerHTML=`<div class="card score" style="padding:16px"><div class="badge" style="font-size:.9em">${ic('i-check').replace('class="i','style="width:16px;height:16px" class="i')} ${T.done}</div>
 ${last?`<button class="btn" onclick="stack=[stack[0]];go(course,[${ci}]);go(quiz,[${ci}])">${ic('i-quiz')} ${T.toExam}</button>`:`<button class="btn" onclick="stack=[stack[0]];go(course,[${ci}]);openLesson(${ci},${li+1})">${T.nextLesson} ${ic('i-next','flipx')}</button>`}
 <button class="btn alt" onclick="stack=[stack[0]];go(course,[${ci}])">${T.backCourse}</button></div>`}
// QUIZ / EXAMS
let Q;
window.quiz=function(ci){const c=C[ci];setTitle(T.courseExam+': '+c.title,true);Q={ci,qs:shuffle(c.quiz.slice()),i:0,ok:0,final:false};showQ()};
window.finalExam=function(){setTitle(T.finalExam,true);const all=C.flatMap(c=>c.quiz.concat(c.lessons.flatMap(l=>l.review)));const seen=new Set();const uniq=all.filter(q=>!seen.has(q.q)&&seen.add(q.q));Q={qs:shuffle(uniq).slice(0,20),i:0,ok:0,final:true};showQ()};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function showQ(){if(Q.i>=Q.qs.length)return endQ();const q=Q.qs[Q.i];
 M.innerHTML=`<div class="card"><div class="qh"><span>${Q.i+1} / ${Q.qs.length}</span><span>${ic('i-check').replace('class="i','style="width:16px;height:16px;color:var(--ok)" class="i')} ${Q.ok}</span></div><div class="pbar"><i style="width:${Q.i/Q.qs.length*100}%"></i></div>
 <div class="qq">${en(q.q)}</div>${q.o.map((o,i)=>`<button class="opt" onclick="ansQ(${i},this)">${en(o)}</button>`).join('')}<div id="nx"></div></div>`}
window.ansQ=function(i,el){const q=Q.qs[Q.i];const bs=document.querySelectorAll('.opt');if(bs[0].disabled)return;bs.forEach(b=>b.disabled=true);bs[q.a].classList.add('ok');const r=i==q.a;if(r)Q.ok++;else el.classList.add('bad');
 document.getElementById('nx').innerHTML=`<div class="expl">${ic(r?'i-check':'i-bulb')}<div><b>${r?T.correct:T.wrong}</b> ${r?'':T.answer+': '+en(q.o[q.a])+'. '}${en(q.x)}</div></div><button class="btn" onclick="Q.i++;showQ()">${T.next} ${ic('i-next','flipx')}</button>`};
function endQ(){const pct=Math.round(Q.ok/Q.qs.length*100);if(Q.final){if(S.final==null||pct>S.final)S.final=pct}else{const id=C[Q.ci].id;if(S.quiz[id]==null||pct>S.quiz[id])S.quiz[id]=pct}save();
 const R=34,cf=2*Math.PI*R;M.innerHTML=`<div class="card score"><svg class="ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="${pct>=70?'var(--ok)':'var(--bad)'}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${cf}" stroke-dashoffset="${cf*(1-pct/100)}" transform="rotate(-90 42 42)"/></svg>
 <div class="big">${pct}%</div><p>${Q.ok} / ${Q.qs.length}</p><p style="margin-top:6px">${pct>=70?T.passMsg:T.failMsg}</p>
 <button class="btn" onclick="${Q.final?'finalExam()':`quiz(${Q.ci})`}">${ic('i-replay')} ${T.retry}</button><button class="btn alt" onclick="goBack()">${T.backCourse}</button></div>`}
// FLASHCARDS
window.cardsPick=function(){setTitle(T.cards,false);M.innerHTML=`<button class="btn" onclick="go(cards,[-1])">${ic('i-shuffle')} ${T.allCards}</button><div class="sec">${T.pickCourse}</div>`+
 C.map((c,i)=>`<div class="card course" onclick="go(cards,[${i}])"><div class="cic" style="background:${c.color}">${ic(c.icon)}</div><div class="grow"><h3>${esc(c.title)}</h3><div class="mut">${terms(c).length} ${T.terms} · ${terms(c).filter(t=>S.known[t[0]]).length} ${T.learned}</div></div></div>`).join('')};
let F;
window.cards=function(ci){const list=shuffle((ci<0?C.flatMap(terms):terms(C[ci])).slice());setTitle(ci<0?T.allCards:C[ci].title,true);F={list,i:0,ci};showF()};
function showF(){if(F.i>=F.list.length){M.innerHTML=`<div class="card score">${ic('i-trophy').replace('class="i','style="width:56px;height:56px;color:#F9A825" class="i')}<h2>${T.cardsDone}</h2><p>${F.list.filter(t=>S.known[t[0]]).length} / ${F.list.length} ${T.learned}</p><button class="btn" onclick="cards(${F.ci})">${ic('i-replay')} ${T.restart}</button></div>`;return}
 const t=F.list[F.i];M.innerHTML=`<div class="qh"><span>${F.i+1} / ${F.list.length}</span>${S.known[t[0]]?`<span class="badge">${T.learned}</span>`:''}</div><div class="pbar"><i style="width:${F.i/F.list.length*100}%"></i></div>
 <div class="flip" onclick="flipF(this)"><div class="fc"><div class="face front"><span class="en">${esc(t[0])}</span><small>${ic('i-touch').replace('class="i','style="width:16px;height:16px" class="i')} ${T.tapFlip}</small></div><div class="face back">${IMGMAP.terms[t[0]]?`<img src="img/${IMGMAP.terms[t[0]]}.jpg" alt="">`:''}<b class="en">${esc(t[0])}</b><div class="mean">${en(t[1])}</div>${(TDB.find(d=>d.t==t[0])||{}).i?`<div class="inf">${en(TDB.find(d=>d.t==t[0]).i)}</div>`:''}</div></div></div>
 <div class="row2"><button class="btn alt" onclick="markF(-1)" ${F.i==0?'disabled':''}>${ic('i-next','flipx2')} ${T.prev}</button><button class="btn" onclick="markF(1)">${F.i<F.list.length-1?T.next:T.finish} ${ic('i-next','flipx')}</button></div>`}
window.flipF=function(el){const fc=el.firstElementChild;fc.classList.toggle('on');if(fc.classList.contains('on')){S.known[F.list[F.i][0]]=1;save()}};
window.markF=function(k){F.i=Math.max(0,F.i+k);showF()};
// GLOSSARY
window.dict=function(){setTitle(T.dict,false);M.innerHTML=`<div class="search">${ic('i-search')}<input id="dq" placeholder="${T.searchPh}" oninput="dl(this.value)"></div><div id="dl"></div>`;dl('')};
window.dl=function(q){q=q.trim().toLowerCase();const all=C.flatMap(c=>terms(c).map(t=>[t[0],t[1],c])).filter(t=>!q||t[0].toLowerCase().includes(q)||t[1].toLowerCase().includes(q)||((TDB.find(d=>d.t==t[0])||{}).i||'').toLowerCase().includes(q)).sort((a,b)=>a[0].localeCompare(b[0]));
 document.getElementById('dl').innerHTML=all.length?`<div class="card"><table class="terms">${all.filter((t,i,a)=>a.findIndex(u=>u[0]==t[0])==i).map(t=>`<tr onclick="termByName('${t[0].replace(/'/g,"\\'")}')"><td><img class="thumb" src="img/${IMGMAP.terms[t[0]]||'pos'}.jpg"></td><td><b class="en" style="color:var(--p)">${esc(t[0])}</b><br>${en(t[1])}<div class="mut" style="color:${t[2].color}">${esc(t[2].title)}</div></td></tr>`).join('')}</table></div>`:`<div class="empty">${T.none}</div>`};
// PROGRESS
window.prog=function(){setTitle(T.prog,false);const p=total();const kn=Object.keys(S.known).length,all=new Set(C.flatMap(terms).map(t=>t[0])).size;
 M.innerHTML=`<div class="hero"><h2>${p}%</h2><div class="pbar"><i style="width:${p}%"></i></div><div class="stats"><div><b>${kn}/${all}</b>${T.termsLearned}</div><div><b>${C.filter(c=>S.quiz[c.id]>=70).length}/${C.length}</b>${T.coursesPassed}</div><div><b>${S.final!=null?S.final+'%':'—'}</b>${T.finalExam}</div></div></div>`+
 C.map((c,ci)=>`<div class="card course" onclick="go(course,[${ci}])"><div class="cic" style="background:${c.color};width:44px;height:44px">${ic(c.icon)}</div><div class="grow"><h3>${esc(c.title)}</h3><div class="mut">${T.courseExam}: ${S.quiz[c.id]!=null?S.quiz[c.id]+'%':T.notTaken}</div><div class="pbar"><i style="width:${cprog(ci)}%;background:${c.color}"></i></div></div></div>`).join('')};
// SETTINGS
window.settings=function(){setTitle(T.set,!!stack.length&&stack.length>1);const seg=(k,opts)=>`<div class="seg">${opts.map(o=>`<button class="${S.cfg[k]==o[0]?'on':''}" onclick="setCfg('${k}',${JSON.stringify(o[0]).replace(/"/g,"'")})">${o[1]}</button>`).join('')}</div>`;
 M.innerHTML=`<div class="card set">
 <div class="item" style="display:block"><div style="display:flex;gap:10px;align-items:center">${ic('i-lang')}<b>${T.language}</b></div>${seg('lang',LANGS)}</div>
 <div class="item" style="display:block"><div style="display:flex;gap:10px;align-items:center">${ic('i-dark')}<b>${T.theme}</b></div>${seg('theme',[['light',T.light],['dark',T.dark],['system',T.system]])}</div>
 <div class="item" style="display:block"><div style="display:flex;gap:10px;align-items:center">${ic('i-text')}<b>${T.font}</b></div>${seg('font',[['s',T.small],['m',T.medium],['l',T.large]])}</div>
 <div class="item" style="display:block"><div style="display:flex;gap:10px;align-items:center">${ic('i-speed')}<b>${T.vspeed}</b></div>${seg('speed',[[0.6,T.slow],[1,T.normal],[1.6,T.fast]])}</div>
 <div class="item" onclick="setCfg('gate',!S.cfg.gate)">${ic('i-gate')}<div class="grow"><b>${T.gate}</b><div class="mut">${T.gateSub}</div></div><div class="sw ${S.cfg.gate?'on':''}"></div></div>
 </div><div class="card set"><div class="item" onclick="if(confirm(T.resetQ)){const c=S.cfg;localStorage.removeItem('anat2');S={read:{},vid:{},gate:{},quiz:{},known:{},final:null,cfg:c};save();toast('✓');nav('home')}" style="color:var(--bad)">${ic('i-reset')}<b>${T.resetP}</b></div>
 <div class="item">${ic('i-info')}<div class="grow"><b>${T.about}</b><div class="mut">${T.aboutTxt}</div></div></div></div>`};
window.setCfg=function(k,v){S.cfg[k]=v;save();applyCfg();document.querySelectorAll('nav button').forEach(b=>b.classList.remove('on'));settings()};
window.toast=function(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2000)};
Object.defineProperty(window,'T',{get:()=>T});Object.defineProperty(window,'S',{get:()=>S,set:v=>{S=v}});
Object.defineProperty(window,'stack',{get:()=>stack,set:v=>{stack=v}});
Object.defineProperty(window,'G',{get:()=>G});Object.defineProperty(window,'Q',{get:()=>Q});
window.go=go;window.home=home;window.showG=showG;window.showQ=showQ;
applyCfg();nav('home');
})();

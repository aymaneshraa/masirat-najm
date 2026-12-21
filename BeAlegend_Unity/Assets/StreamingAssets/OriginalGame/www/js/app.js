// كن أسطورة — المسيرة والحياة: إنشاء اللاعب، المواسم والبطولات، المنتخب، المؤتمرات، السوشيال، العقود، الحياة الشخصية، الجوائز، وحلقة اللعبة
'use strict';
const $=id=>document.getElementById(id);
const App={match:null,demo:null,c:null,settings:{halfLen:120,diff:0,lock:0,cmode:1,sound:1,gfx:2,gfxMig:0,ultra:0,fps:0,plm:0,films:1,cam:0,v113:1,tac:'bal',intro:1,replay:1,voice:0,ctext:0,mv:1,mvSet:0,real:0,dial:0,crowd:1,controlScale:.8,controlOpacity:.85,joyFix:0,joySize:1,coachCompact:1,stad:0,camTrack:0},returnTo:'title',quick:false};
const SAVE='masiret-nagm-v2';/* (v412) الخانة 1 = نفس مفتاح الحفظ القديم بالحرف: مفيش تحويل ولا خطر على تقدم أي حد */
const SAVE2='masiret-nagm-v2-s2',SLOTK='masiret-slot';/* الخانة 2 ومفتاح الخانة النشطة */
let SLOT=1;
function slotKey(i){return i===2?SAVE2:SAVE;}
function readSlot(){try{return +(localStorage.getItem(SLOTK)||1)===2?2:1;}catch(e){return 1;}}
function slotPeek(i){try{const raw=localStorage.getItem(slotKey(i));const d=unpackSave(raw);return d&&!d.bad&&d.c&&!d.c.retired?d.c:null;}catch(e){return null;}}
function setSlot(i){i=i===2?2:1;if(i!==SLOT){try{store();}catch(e){}SLOT=i;try{localStorage.setItem(SLOTK,String(i));}catch(e){}try{load();}catch(e){}}try{renderTitle();}catch(e){}}
function slotNew(i){setSlot(i);try{Object.assign(NEW,{step:1,name:'',clubs:null,club:null});show('create');renderCreate();}catch(e){}}
// الحفظ: نسخة في المتصفح + نسخة في ذاكرة الجهاز (SharedPreferences) عشان المسيرة ماتضيعش لو أندرويد قفل اللعبة فجأة، ومعاها بصمة تكشف أي تعديل في ملف الحفظ
function packSave(){if(App.c)Guard.protect(App.c);const d=JSON.stringify({c:App.c,s:App.settings});return JSON.stringify({v:3,t:Date.now(),d,h:Guard.hash(d)});}
function unpackSave(raw){if(!raw)return null;try{const o=JSON.parse(raw);if(o&&o.v===3){if(Guard.hash(o.d)!==o.h)return{bad:true,t:o.t};const d=JSON.parse(o.d);return{c:d.c,s:d.s,t:o.t};}if(o&&('c' in o))return{c:o.c,s:o.s,t:0};}catch(e){}return null;}
function store(){let p;try{p=packSave();}catch(e){return;}try{localStorage.setItem(slotKey(SLOT),p);}catch(e){}try{if(Nat&&Nat.saveSet)Nat.saveSet({k:slotKey(SLOT),v:p}).catch(()=>{});}catch(e){}}
function controlMode(v=App.settings.cmode){return Number(v)===2?2:1;}
function applySave(d){if(d&&d.s&&!d.s.v113){d.s.voice=0;d.s.v113=1;}setTimeout(()=>{if(typeof loadFace==='function')loadFace();},0);App.c=d.c||null;if(App.c)Guard.protect(App.c);Object.assign(App.settings,d.s||{});/* (v262) الجودة العالية افتراضي للكل. مرة واحدة: اللي كان على متوسطة/ثابتة يتنقل لعالية، وبعد كده اختياره من الإعدادات بيتحفظ */if(!App.settings.gfxMig){App.settings.gfxMig=1;if(App.settings.gfx!==2)App.settings.gfx=2;}if(!App.settings.mvSet)App.settings.mv=1;/* v217: "يقف مكانه" هو الافتراضي لأي حد ما اختارش الإعداد بنفسه (mvSet) */App.settings.cmode=controlMode();}
function load(){let raw=null;try{raw=localStorage.getItem(slotKey(SLOT));}catch(e){}const d=unpackSave(raw);if(d&&!d.bad)applySave(d);else App.c=null;App._lt=d&&!d.bad?d.t:-1;if(d&&d.bad)App._badSave=true;
 if(Nat&&Nat.saveGet)Nat.saveGet({k:slotKey(SLOT)}).then(r=>{const n=unpackSave(r&&r.v);if(!n||n.bad)return;if(n.t>App._lt&&!App.match){applySave(n);try{localStorage.setItem(slotKey(SLOT),r.v);}catch(e){}const cur=document.querySelector('.screen.on');if(cur&&cur.id==='scr-title')renderTitle();}}).catch(()=>{});}
function toast(m){const t=$('toast');/* (v209) على شاشتي ما قبل/بعد الماتش الرسالة فوق عشان ماتغطيش أزرار الإعلان */{const cu=document.querySelector('.screen.on'),up=!!(cu&&(cu.id==='scr-pre'||cu.id==='scr-post'));t.style.bottom=up?'auto':'';t.style.top=up?'12px':'';}t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2400);}
function flashDom(){const f=$('flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');}
function money(n){n=Math.round(n);const a=Math.abs(n);return (n<0?'-':'')+'$'+(a>=1e6?(a/1e6).toFixed(a>=1e7?0:1)+'M':a>=1e4?Math.round(a/1e3)+'K':a.toLocaleString('en'));}
function num(n){return n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?Math.round(n/1e3)+'K':String(Math.round(n));}
function ovr(c){const w=POS[c.pos].w;let s=0;for(const k in w)s+=c.attrs[k]*w[k];return Math.round(s);}
// اسم العرض: الاسم كامل لو قصير، وإلا اسم العيلة (مع مراعاة «عبد» و«أبو» و«بن»)
function lastName(n){const w=String(n||'').trim().split(/\s+/).filter(Boolean);if(!w.length)return'';const full=w.join(' ');if(full.length<=18||w.length===1)return full;let k=w.length-1;if(k>0&&/^(عبد|عبدال|أبو|ابو|بن|ابن|إبن|ال|آل|El|el|Al|al|De|de|Van|van|Da|da)$/.test(w[k-1]))k--;return w.slice(k).join(' ');}
function flagCss(cc){if(window.FLAGS&&FLAGS.has(cc))return FLAGS.css(cc);const C=CBY[cc];if(!C)return'#888';if(cc==='EG')return"url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2030%2020%27%3E%3Crect%20width%3D%2730%27%20height%3D%276.67%27%20fill%3D%27%23CE1126%27%2F%3E%3Crect%20y%3D%276.67%27%20width%3D%2730%27%20height%3D%276.67%27%20fill%3D%27%23fff%27%2F%3E%3Crect%20y%3D%2713.33%27%20width%3D%2730%27%20height%3D%276.67%27%20fill%3D%27%23111%27%2F%3E%3Cpath%20fill%3D%27%23C09300%27%20d%3D%27M13.3%208.5h3.4v3.4q0%201.6-1.7%202.3-1.7-.7-1.7-2.3zM13.3%208.7q-2-1.6-3.7.2%201.2-.2%201.8.5-1.2%200-1.6%201%201.2-.5%201.9.1-.9.4-1%201.3%201.3-.9%203.2-.6zM16.7%208.7q2-1.6%203.7.2-1.2-.2-1.8.5%201.2%200%201.6%201-1.2-.5-1.9.1.9.4%201%201.3-1.3-.9-3.2-.6zM15%206.7a1%201%200%201%201%200%202%201%201%200%200%201%200-2z%27%2F%3E%3C%2Fsvg%3E) center/100% 100% no-repeat";if(cc==='SD')return"url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2030%2020%27%3E%3Crect%20width%3D%2730%27%20height%3D%276.67%27%20fill%3D%27%23D21034%27%2F%3E%3Crect%20y%3D%276.67%27%20width%3D%2730%27%20height%3D%276.67%27%20fill%3D%27%23fff%27%2F%3E%3Crect%20y%3D%2713.33%27%20width%3D%2730%27%20height%3D%276.67%27%20fill%3D%27%23000%27%2F%3E%3Cpath%20fill%3D%27%23007229%27%20d%3D%27M0%200L12%2010L0%2020z%27%2F%3E%3C%2Fsvg%3E) center/100% 100% no-repeat";if(cc==='DZ')return"url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2030%2020%27%3E%3Crect%20width%3D%2715%27%20height%3D%2720%27%20fill%3D%27%23006633%27%2F%3E%3Crect%20x%3D%2715%27%20width%3D%2715%27%20height%3D%2720%27%20fill%3D%27%23FFFFFF%27%2F%3E%3Cmask%20id%3D%27m%27%3E%3Crect%20width%3D%2730%27%20height%3D%2720%27%20fill%3D%27%23fff%27%2F%3E%3Ccircle%20cx%3D%2716.6%27%20cy%3D%2710%27%20r%3D%274.3%27%20fill%3D%27%23000%27%2F%3E%3C%2Fmask%3E%3Ccircle%20cx%3D%2715%27%20cy%3D%2710%27%20r%3D%275.4%27%20fill%3D%27%23D21034%27%20mask%3D%27url%28%23m%29%27%2F%3E%3Cpolygon%20fill%3D%27%23D21034%27%20points%3D%2717.6%2C10%2019.9%2C9.2%2018.5%2C11.1%2018.5%2C8.9%2019.9%2C10.8%27%2F%3E%3C%2Fsvg%3E) center/100% 100% no-repeat";/* v247: علم الجزائر: نصفين أخضر وأبيض بهلال ونجمة (كان تلات خطوط أخضر وأبيض وأحمر زي علم إيطاليا) */const f=C.flag,d=C.dir==='v'?'to left':'to bottom';return`linear-gradient(${d},${f[0]} 0 33.3%,${f[1]} 33.3% 66.6%,${f[2]} 66.6%)`;}
function flagHTML(cc){return`<span class="flag" style="background:${flagCss(cc)}"></span>`;}
function kitOf(t){return patKit(t.kitArr||KITS[(t.kit||0)%KITS.length],t.name);}
function crestHTML(t,cls){const cs=typeof crestSVG==='function'&&t&&t.name?crestSVG(t.name):'';if(cs)return`<div class="crest cr ${cls||''}">${cs}</div>`;const k=kitOf(t);return`<div class="crest ${cls||''}" style="background:${k[0]};color:${lum(k[0])>.6?'#111':'#fff'};box-shadow:inset 0 -10px 0 ${k[1]}">${esc(t.short||shortOf(t.name))}</div>`;}
function natKit(cc){const C=CBY[cc];return C?[C.flag[0]==='#FFFFFF'&&C.flag[1]?C.flag[1]:C.flag[0],C.flag[1]===C.flag[0]?C.flag[2]:C.flag[1],C.flag[0]]:KITS[1];}
const NAT_RT={EG:76,MA:81,DZ:76,TN:73,SA:72,QA:71,JO:71,IQ:70,SD:66,AE:68,SY:66,LB:58,KW:60,BH:60,OM:62,PS:62,YE:52,LY:58,MR:57,EN:86,ES:88,FR:88,DE:84,IT:82,PT:85,NL:83,TR:78,BR:85,AR:87,US:77};
function natR(cc){const C=CBY[cc];return NAT_RT[cc]||Math.round(55+(C?C.s:.5)*30);}
const ICON={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',car:'<path d="M5 16l1.5-5h11L19 16"/><rect x="3" y="16" width="18" height="4" rx="1"/><circle cx="7.5" cy="20" r="1.6"/><circle cx="16.5" cy="20" r="1.6"/>',watch:'<circle cx="12" cy="12" r="6"/><path d="M12 9v3l2 2M9 3h6M9 21h6"/>',gym:'<path d="M6 5v14M18 5v14M3 8v8M21 8v8M6 12h12"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',boat:'<path d="M3 17l2 4h14l2-4zM12 3v14M12 4l6 9H12"/>',cup:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'};
function svgI(k,c,s){return`<svg width="${s||28}" height="${s||28}" viewBox="0 0 24 24" fill="none" stroke="${c||'#F4BD32'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;}

/* ================= CAREER MODEL ================= */
const WAGE=[700,1400,2800,6000,16000,42000,95000,190000];
function rrDouble(n){const arr=[...Array(n).keys()],R1=[];for(let r=0;r<n-1;r++){const pr=[];for(let i=0;i<n/2;i++){const a=arr[i],b=arr[n-1-i];pr.push(r%2?[b,a]:[a,b]);}R1.push(pr);arr.splice(1,0,arr.pop());}return R1.concat(R1.map(r=>r.map(([a,b])=>[b,a])));}
function genClubs(cc,n,base,used,kitStart){const out=[];const shs=new Set();for(let i=0;i<n;i++){let nm=teamName(cc,used);for(let k=0;k<8&&shs.has(shortOf(nm));k++){used.add(nm);nm=teamName(cc,used);}shs.add(shortOf(nm));out.push({name:nm,short:shortOf(nm),kit:(kitStart+i*5)%KITS.length,R:Math.round(base+R(-4,6)),cc,nm:cc==='EG'?'eg':undefined});}return out;}
function newCareer(o){const c={v:2,name:o.name,nat:o.nat,pos:o.pos,num:o.num,skin:o.skin,hair:o.hair,age:17,attrs:Object.assign({},POS[o.pos].st),sp:3,money:1500,followers:120,morale:62,fans:45,coach:55,energy:100,inj:0,
  path:{home:o.start,tier:0,abroad:{}},club:o.club,contract:{wage:WAGE[0],years:2},season:1,si:0,sched:[],ss:{apps:0,g:0,a:0,rs:0,yc:0,motm:0},ssL:{apps:0,g:0,a:0,rs:0,yc:0,motm:0,sh:0,sot:0,p:0,pc:0,tk:0,rc:0,min:0},tot:{apps:0,g:0,a:0},intl:{called:false,caps:0,g:0},
  trophies:[],history:[],inbox:[],feed:[],owned:[],lastPost:-1,contQ:false,sponsor:0,spLevel:0,won:0,msgId:1};
 buildSeason(c);
 mail(c,'coach','المدرب','أهلاً بيك في '+c.club.name,'إنت لسه صغير وقدامك طريق طويل. اشتغل في التمرين، وورّيني في الماتشات إنك تستاهل مكانك. الدوري هنا صعب ومحدش هيرحمك.');
 mail(c,'agent','وكيلك — كابتن سامح','خطتنا','هدفنا الموسم ده: متوسط تقييم 7 أو أكتر. لو عملتها، الأندية الأكبر هتبدأ تسأل عليك. وخلي بالك من تصريحاتك في المؤتمرات، الصحافة مابترحمش.');
 return c;}
function mail(c,type,from,title,body,action){c.inbox.unshift({id:c.msgId++,type,from,title,body,action:action||null,read:false,season:c.season});if(c.inbox.length>60)c.inbox.length=60;try{if(action&&typeof phoneOnMail==='function')phoneOnMail(c,action);}catch(e){}}
function feedPost(c,user,text,mine){c.feed.unshift({user,text,likes:Math.round((mine?c.followers*R(.05,.15):R(5,200)*(1+c.followers/5000))),rt:Math.round(R(0,40)*(1+c.followers/20000)),mine:!!mine,t:c.si});if(c.feed.length>50)c.feed.length=50;}
function curTier(c){return tierInfo(c.path,c.path.tier);}
/* (v417r، عمر: «خلى المدرب يبدل مابين التشكيلات الأربعة تلقائياً كل ماتش»): المدرب بيختار تشكيل الماتش من الأربعة — أقوى خصم = أغلط، أضعف خصم = هجومي، والاختيار ثابت طول الماتش وبيتغير من ماتش لماتش */
function coachForm(c,info){try{
 const R=(info&&info.opp&&+info.opp.R)||70;let mine=70;try{mine=+ovr(c)||70;}catch(e){const a=(c&&c.attrs)||{};let t=0,n=0;for(const k in a){t+=a[k];n++;}mine=n?Math.round(t/n):70;}
 const k=(Math.abs(((+c.season||1)*17+((c.si|0)+1)*7+Math.round(R)+Math.round(mine)))%4);
 if(R>mine+4)return ['442','352','4231','442'][k];
 if(R<mine-4)return ['433','4231','352','433'][k];
 return ['433','442','352','4231'][k];
}catch(e){return '433';}}
function myTeamDef(c,info){const st={};const mb=0;for(const k in c.attrs)st[k]=clamp(c.attrs[k]+mb,20,99);
 const star={slot:POS[c.pos].slot,st,name:c.name,num:c.num,skin:c.skin,hair:c.hair,en:c.energy};
 if(info.nat)return{name:'منتخب '+CBY[c.nat].n,short:CBY[c.nat].n,kitArr:natKit(c.nat),R:natR(c.nat),nm:CBY[c.nat].nm,star};
 return{name:c.club.name,short:c.club.short,kit:c.club.kit,kitArr:c.club.kitArr,R:c.league.teams[0].R,nm:CBY[c.club.cc||c.path.home].nm,star,sq:squadDef(c,Object.assign({cc:c.path.abroad[c.path.tier]||c.path.home},c.club,{R:c.league.teams[0].R}))};}
function applyResult(lg,a,b,ga,gb){const A=lg.teams[a],B=lg.teams[b];A.P++;B.P++;A.GF+=ga;A.GA+=gb;B.GF+=gb;B.GA+=ga;if(ga>gb){A.Wn++;B.Ls++;A.Pts+=3;}else if(ga<gb){B.Wn++;A.Ls++;B.Pts+=3;}else{A.D++;B.D++;A.Pts++;B.Pts++;}}
function sortTable(lg){return lg.teams.map((t,i)=>Object.assign({i},t)).sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GA)-(a.GF-a.GA)||b.GF-a.GF);}
function poisson(l){let L1=Math.exp(-l),k=0,p=1;do{k++;p*=Math.random();}while(p>L1);return k-1;}
function simScore(Ra,Rb){const d=(Ra-Rb)/20;return[poisson(clamp(1.35*Math.exp(d),.2,4)),poisson(clamp(1.15*Math.exp(-d),.2,4))];}
function rate(s,res){let r=6+s.g*1.1+s.a*.7+s.pc*.05-s.pf*.1+s.tk*.25+s.sot*.2-s.lost*.06-s.yc*.3-s.rc*1.5+(res>0?.4:res<0?-.3:0);return clamp(Math.round(r*10)/10,3.5,10);}
function natReq(c){return Math.round(52+CBY[c.nat].s*20);}/* (v301) كان 62+s*20 (66..82)، بقى 52+s*20 (56..72): استدعاء أسهل بـ10 نقاط لكل الدول */
/* (v270) كارت شروط الاستدعاء: الأرقام الحقيقية اللي اللعبة بتفحصها بعد كل ماتش (الدوري الممتاز أو أي درجة، مفيش شرط على الدرجة) */
function natCallHTML(c){const need=natReq(c),o=ovr(c),apps=c.ss.apps||0,avg=apps?c.ss.rs/apps:0;const row=(ok,t,v)=>'<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.07)"><span>'+(ok?'✓ ':'○ ')+t+'</span><b style="direction:ltr;color:'+(ok?'#F4BD32':'#FF5A5F')+'">'+v+'</b></div>';
 return '<div class="sub" style="margin-top:10px;line-height:1.7"><div style="color:#fff;font-weight:700;margin-bottom:4px">إزاي تتستدعى لمنتخب '+CBY[c.nat].n+'؟</div>'+row(o>=need,'تقييمك العام '+need+' أو أكتر',o+' / '+need)+row(apps>=4,'4 ماتشات على الأقل الموسم ده',apps+' / 4')+row(apps>0&&avg>=6.8,'متوسط تقييمك في الماتشات 6.8 أو أكتر',apps?avg.toFixed(1)+' / 6.8':'— / 6.8')+'<div style="margin-top:6px">الاستدعاء بيتفحص بعد كل ماتش وبيتحسب من ماتشات ناديك. مش مهم تلعب في أنهي درجة (الممتاز أو غيره)، المهم الأرقام دي.</div></div>';}

/* ================= SCREENS ================= */
const TABS=['hub','news','player','comps','inbox','social','life','career','phone','chat','invest','agent','coach','fifa'];
function show(id){if(id==='pre'||id==='match'){try{if(!gfxReady&&!App._g3)initGfx();}catch(e){}}const ov=document.getElementById('ov');if(ov){ov.style.display=id==='match'?'block':'none';if(id!=='match'){const x=ov.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,ov.width,ov.height);x.restore();}}document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id==='scr-'+id));const tab=TABS.includes(id)&&App.c;$('cm').classList.toggle('on',!!tab);if(tab)renderShell(id);$('hud').classList.toggle('on',id==='match');$('dim').classList.toggle('off',id==='match');
 if(id!=='match'&&!App.demo&&!App.demoShot)startDemo();
 {const bg=$('demobg'),gv=$('game');if(bg&&gv){const still=id!=='match'&&App.demoShot&&App.demoShot!=='x';bg.style.display=still?'block':'none';gv.style.visibility=still?'hidden':'visible';}}const r={title:renderTitle,hub:renderHub,player:renderPlayer,comps:renderComps,career:renderCareer,card:()=>{if(typeof renderCard==='function')renderCard();},news:renderNews,phone:()=>{if(typeof renderPhone==='function')renderPhone();},coach:()=>{if(typeof renderCoach==='function')renderCoach();},fifa:()=>{if(typeof renderFifa==='function')renderFifa();},chat:()=>{if(typeof renderChat==='function')renderChat();},invest:()=>{if(typeof renderInvest==='function')renderInvest();},agent:()=>{if(typeof renderAgent==='function')renderAgent();},inbox:renderInbox,social:renderSocial,life:renderLife,settings:renderSettings}[id];if(r)r();}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.go)));
function startDemo(){const used=new Set();const a=genClubs('ES',2,84,used,1);App.demo=new Match({home:Object.assign(a[0],{nm:'es'}),away:Object.assign(a[1],{nm:'es'}),demo:true,halfLen:600});}
function renderTitle(){const c=App.c;if(App._badSave&&!c){App._badSave=false;toast('ملف الحفظ اتعدّل من برّه اللعبة ومش هينفع يتفتح');}
 const box=$('cSlots');if(box){const sq=i=>{const s=slotPeek(i),act=(i===SLOT&&!!c&&!c.retired);
   if(s){const nm=(s.club&&s.club.name)||s.name||'';const sh=String((s.club&&s.club.short)||s.short||nm).slice(0,3);
    return '<div class="csq'+(act?' act':'')+'" data-slot="'+i+'">'+(act?'<span class="cst">الحالية</span>':'')+'<span class="cr">'+sh+'</span><span class="n1">'+nm+'</span><span class="n2">'+(s.tierShort||'')+' · '+ovr(s)+'</span></div>';}
   return '<div class="csq new" data-slot="'+i+'"><span class="cr">+</span><span class="n1">مسيرة جديدة</span></div>';};
  box.innerHTML=sq(1)+sq(2);}}
/* (v207) ألقاب الجماهير: بتتحسب من أرقام المسيرة (من غير ما نخزّن حاجة في الحفظ) */
function fanTitle(c){try{const t=c.tot||{},n=t.apps||0;if(n<1)return null;const g=t.g||0,a=t.a||0,m=t.motm||0,yc=t.yc||0,rc=t.rc||0,gp=g/n,ap=a/n,mp=m/n;
 if(n>=300&&g+a>=250)return'أسطورة الجماهير';
 if(n>=40&&gp>=.8)return'الجلّاد';
 if(g>=100)return'هدّاف المسيرة';
 if(n>=40&&ap>=.5)return'الساحر';
 if(n>=30&&mp>=.3)return'رجل المباريات الكبيرة';
 if(n>=30&&(yc+rc*2)/n>=.45)return'الشرس';
 if(n>=10&&(c.age||99)<=20&&gp+ap>=.4)return'النجم الصاعد';
 if(n>=10&&g+a>=n*.5)return'محبوب الجمهور';
 return n<10?'وجه جديد':'لاعب الجماهير';}catch(e){return null;}}
function cardHTML(c,kit){const o=ovr(c);const bg=kit?kit[0]:null;return`<div class="ovr">${o}</div><div class="pos">${POS[c.pos].n} · ${c.num}</div><div class="row" style="gap:6px">${flagHTML(c.nat)}<span style="font-weight:800;font-size:13px">${esc(CBY[c.nat].n)}</span></div><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="${bg&&lum(bg)<.5?'#fff':'#0B1410'}" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg><div class="nm">${esc(c.name)}</div>${fanTitle(c)?`<div style="font-size:12px;font-weight:800;color:var(--gold)">«${fanTitle(c)}»</div>`:''}<div style="font-size:12px;font-weight:700">${esc(c.club?c.club.name:'')}</div>`;}
/* (v196) كارت اللاعب (تصميم 23 نوفمبر: الأرقام حوالين الصورة) على الرئيسية وشاشة البداية، ومعاه صورتي / حفظ / شارك */
function homeCardHTML(c){setTimeout(()=>{try{const pr=homeCardPaint();if(pr&&pr.catch)pr.catch(()=>{});}catch(e){}},0);
 const cached=(typeof _hcUrl!=='undefined'&&_hcUrl&&typeof hcSig==='function'&&hcSig(c)===_hcSig)?_hcUrl:null;
 return`<div class="hcw"><img class="hcImg" alt="" draggable="false"${cached?` src="${cached}"`:''}><div class="hcb"><button type="button" data-a="ph">صورتي</button><button type="button" data-a="save">حفظ</button><button type="button" data-a="share">شارك</button></div></div>`;}
function homeCardGo(from){return e=>{if(!App.c)return;const b=e&&e.target&&e.target.closest&&e.target.closest('button[data-a]');if(b){e.stopPropagation();const a=b.dataset.a;if(a==='ph')cardPickPhoto();else if(a==='save')cardSaveAny();else cardShareAny();return;}openCard(from);};}

/* ---------- create wizard ---------- */
const NEW={step:1,name:'',nat:'EG',pos:'RW',num:27,skin:SKINS[1],hair:HAIRS[0],start:'EG',clubs:null,club:null};
function renderCreate(){const s=NEW.step;$('crSteps').innerHTML=[1,2,3].map(i=>`<i class="${i<=s?'on':''}"></i>`).join('');
 $('crT').textContent=['','مين إنت؟','مركزك وشكلك','هتبدأ فين؟'][s];$('crNext').textContent=s===3?'ابدأ المسيرة':'التالي';
 const B=$('crBody');
 if(s===1){B.innerHTML=`<div class="field"><label for="cName">اسم اللاعب</label><input id="cName" maxlength="24" dir="auto" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(NEW.name)}" placeholder="اسم واحد أو اسمين — زي ما تحب"></div><div class="field"><label>جنسيتك (المنتخب اللي هتلعب له)</label><div class="cgrid">${COUNTRIES.map(C=>`<button class="cbtn ${NEW.nat===C.c?'on':''}" data-n="${C.c}">${flagHTML(C.c)}${C.n}</button>`).join('')}</div></div>`;
  let _scT=null;$('cName').oninput=e=>{NEW.name=e.target.value;clearTimeout(_scT);_scT=setTimeout(sideCard,250);};/* الكارت الجانبي بيترسم بعد توقف قصير عن الكتابة بدل كل حرف — كان بيهنج أثناء الكتابة */B.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{NEW.nat=b.dataset.n;if(!NEW.clubs)NEW.start=NEW.nat;renderCreate();});}
 if(s===2){B.innerHTML=`<div class="field"><label>المركز</label><div class="seg" id="cPos">${Object.keys(POS).map(k=>`<button data-v="${k}" class="${NEW.pos===k?'on':''}">${POS[k].n}</button>`).join('')}</div></div>
  <div class="field"><label>الرقم</label><div class="seg" id="cNum">${[7,9,10,11,17,19,27,99].map(n=>`<button data-v="${n}" class="${NEW.num===n?'on':''}">${n}</button>`).join('')}</div></div>
  <div class="row wrap" style="gap:28px"><div class="field"><label>لون البشرة</label><div class="row">${SKINS.map(x=>`<button class="sw ${x===NEW.skin?'on':''}" style="background:${x}" data-s="${x}" aria-label="لون بشرة"></button>`).join('')}</div></div><div class="field"><label>لون الشعر</label><div class="row">${HAIRS.map(x=>`<button class="sw ${x===NEW.hair?'on':''}" style="background:${x}" data-h="${x}" aria-label="لون شعر"></button>`).join('')}</div></div></div>
  <div class="sub">صفات البداية: ${Object.keys(ATTRN).map(k=>ATTRN[k]+' '+POS[NEW.pos].st[k]).join(' · ')}</div>`;
  B.querySelectorAll('#cPos button').forEach(b=>b.onclick=()=>{NEW.pos=b.dataset.v;renderCreate();});B.querySelectorAll('#cNum button').forEach(b=>b.onclick=()=>{NEW.num=+b.dataset.v;renderCreate();});
  B.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{NEW.skin=b.dataset.s;renderCreate();});B.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{NEW.hair=b.dataset.h;renderCreate();});}
 if(s===3){const ti=tierInfo({home:NEW.start,tier:0,abroad:{}},0);if(!NEW.clubs||NEW.clubs.cc!==NEW.start){const used=new Set();NEW.clubs=genClubs(NEW.start,3,ti.base,used,2);NEW.clubs.cc=NEW.start;NEW.club=null;}if(NEW.club===null)NEW.club=0;/* v301: النادي الأول بيتحدد تلقائيًا — ناس كانت بتقف في الخطوة ٣ ومش فاهمة إن لازم تختار نادي */
  B.innerHTML=`<div class="field"><label>${esc(ti.name)} — اختار النادي اللي هتمضي له أول عقد</label><div class="clubs">${NEW.clubs.map((t,i)=>`<button class="clubc ${NEW.club===i?'on':''}" data-k="${i}">${crestHTML(t,'s')}<span>${esc(t.name)}</span><span class="sub">تقييم ${t.R} · ${['هيعتمد عليك أساسي','مشروع شباب','جمهور كبير'][i]}</span></button>`).join('')}</div></div>
  <div class="field"><label>غيّر البلد — كل الدوريات بتبدأ من الدرجة الرابعة</label><div class="cgrid">${COUNTRIES.map(C=>`<button class="cbtn ${NEW.start===C.c?'on':''}" data-c="${C.c}">${flagHTML(C.c)}${C.n}</button>`).join('')}</div></div>`;
  B.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{NEW.start=b.dataset.c;NEW.clubs=null;renderCreate();});B.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{NEW.club=+b.dataset.k;renderCreate();});}
 sideCard();}
function sideCard(){const f={name:NEW.name.trim()||'لاعبك',pos:NEW.pos,num:NEW.num,nat:NEW.nat,attrs:POS[NEW.pos].st,club:NEW.club!==null&&NEW.clubs?NEW.clubs[NEW.club]:{name:'—'}};$('crCard').innerHTML=cardHTML(f);}
$('crBack').onclick=()=>{if(NEW.step>1){NEW.step--;renderCreate();}else show('title');};
$('crNext').onclick=()=>{const liveName=($('cName')?$('cName').value:NEW.name)||'';if(liveName.trim())NEW.name=liveName;/* بنقرأ الحقل نفسه لحظة الضغط — كان بيقول «اكتب الاسم» وهو مكتوب (23 نوفمبر) */
 if(NEW.step===1&&!NEW.name.trim()){toast('اكتب اسم لاعبك الأول');return;}
 if(NEW.step<3){NEW.step++;renderCreate();return;}
 if(NEW.club===null){toast('اختار النادي');return;}
 const cl=NEW.clubs[NEW.club];const club={name:cl.name,short:cl.short,kit:cl.kit,cc:NEW.start,nm:cl.nm,bonus:[1,0,0][NEW.club]};
 App.c=newCareer({name:NEW.name.trim().replace(/\s+/g,' '),nat:NEW.nat,pos:NEW.pos,num:NEW.num,skin:NEW.skin,hair:NEW.hair,start:NEW.start,club});if(NEW.club===2){App.c.followers+=300;App.c.fans=55;}if(NEW.club===1){App.c.coach=65;}
 store();showSign(club,'أول عقد احترافي!','عقد لمدة سنتين · '+money(WAGE[0])+' في الأسبوع',()=>show('hub'));};

/* ---------- hub ---------- */
function renderShell(id){const c=App.c;$('cmCrest').innerHTML=crestHTML(c.club,'s');$('cmName').textContent=c.club.name;$('cmTier').textContent=c.tierName+' · الموسم '+c.season+' · '+c.age+' سنة';$('cmMoney').textContent=money(c.money);
 document.querySelectorAll('#cmTabs button[data-t]').forEach(b=>{b.classList.toggle('on',b.dataset.t===id||(b.dataset.t==='phone'&&['news','inbox','social','chat','invest','agent'].includes(id)));b.onclick=()=>show(b.dataset.t);});const un=(typeof phoneBadge==='function')?phoneBadge(c):c.inbox.filter(m=>!m.read).length;const bd=$('cmBadge');bd.textContent=un||'';bd.classList.toggle('on',un>0);
 const f=c.sched[c.si];if(f){const info=fixInfo(c,f);$('cmAdvS').textContent=(c.inj>0||c.susp>0?'تابع: ':'')+info.short+' ضد '+info.opp.name;}else $('cmAdvS').textContent='نهاية الموسم';}
$('cmAdv').onclick=()=>{const c=App.c;if(c.si>=c.sched.length)return seasonEnd();openPre();};
$('cmSet').onclick=()=>{App.returnTo='hub';show('settings');};$('cmMenu').onclick=()=>show('title');
function renderHub(){const c=App.c;if(!c)return show('title');if(c.league&&!c.league.N&&!c.retired){wInit(c);buildSeason(c);store();toast('اتعمل تقويم جديد للموسم بالمواعيد الحقيقية');}
 const days=[];for(let i=c.si;i<c.sched.length&&days.length<8;i++){const f=c.sched[i];if(!fixValid(c,f)&&i!==c.si)continue;const info=fixInfo(c,f);days.push(`<div class="cday ${i===c.si?'now':''}"><span class="k ${f.t}">${info.short}</span><span>${esc(info.opp.short||info.opp.name)}</span><small>${f.d?dTxt(f.d):''}</small></div>`);}
 $('hLine').innerHTML=days.join('')||'<div class="cday now"><span>نهاية الموسم</span></div>';
 /* (v357) مكافأة الدخول: كل 12 ساعة حقيقية، بإعلان بمكافأة، فلوس = مرتب الأسبوع ÷ 7 (بين 250 و30 ألف) */
 /* (v359) مكافأة الدخول بقت بوب أب بيظهر أول ما اللعبة تفتح (لو متاحة) ومالهاش مكان في الهوم. كل 12 ساعة، بإعلان بمكافأة اختياري */
 try{const old=document.getElementById('rwBox');if(old)old.remove();
  if(typeof rwState==='function'&&!App._rwShown&&!document.getElementById('rwPop')){const st=rwState(c);if(st.due){App._rwShown=true;
   const pop=document.createElement('div');pop.id='rwPop';pop.style.cssText='position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
   pop.innerHTML=`<div style="max-width:360px;width:100%;padding:16px 18px;border-radius:16px;background:#12240f;box-shadow:inset 0 0 0 1px #3f6212;text-align:center;display:flex;flex-direction:column;gap:10px"><div style="font-size:16px">🎁 <b>مكافأة الدخول</b></div><div style="font-size:13px;color:var(--mut)">شاهد إعلان واستلم <b style="color:var(--gold)">${money(st.amt)}</b> — بتتجدد كل 12 ساعة</div><div style="display:flex;gap:8px;justify-content:center"><button class="btn gold" id="rwBtn">استلام 📺</button><button class="btn ghost" id="rwLater">مش دلوقتي</button></div></div>`;
   document.body.appendChild(pop);
   $('rwLater').onclick=()=>pop.remove();
   $('rwBtn').onclick=async e=>{const bt=e.currentTarget;bt.disabled=true;bt.textContent='بيحمّل الإعلان…';const r=await Ads.reward();
    if(r==='ok'){const am=rwClaim(c);store();pop.remove();toast('اتضاف '+money(am)+' لرصيدك 🎁');renderHub();return;}
    bt.disabled=false;bt.textContent='استلام 📺';toast(r==='cancel'?'لازم تكمّل الإعلان للآخر عشان تستلم المكافأة':'مفيش إعلان متاح دلوقتي، جرّب كمان شوية');};}}}catch(e){}
 const f=c.sched[c.si];
 if(f){const info=fixInfo(c,f);const me=info.nat?{name:'منتخب '+CBY[c.nat].n,short:CBY[c.nat].n,kitArr:natKit(c.nat)}:c.club;
  $('tNext').innerHTML=`<b class="tgo">▶ العب</b><span class="lbl">${f.d?dTxt(f.d,true)+' · ':''}${esc(info.comp)} · ${esc(info.label)}${info.home===false?' · برّه':info.home?' · على ملعبنا':''}</span><div class="vs"><div>${crestHTML(me)}<div class="tname">${esc(me.name)}</div><div class="sub" style="text-align:center">${info.nat?natR(c.nat):c.league.teams[0].R}</div></div><div class="vsx">VS</div><div>${crestHTML(info.opp)}<div class="tname">${esc(info.opp.name)}</div><div class="sub" style="text-align:center">${info.opp.R}</div></div></div><span class="sm">${c.susp>0?'<b style="color:var(--red)">موقوف الماتش ده</b>':c.inj>0?'<b style="color:var(--red)">مصاب — غايب '+c.inj+' ماتش</b>':info.big?'ماتش كبير — كل العيون عليك':'لياقة '+c.energy+'%'}</span>`;}
 else $('tNext').innerHTML=`<span class="lbl">الموسم خلص</span><span class="big">دوس «كمّل» تشوف نتيجة الموسم والعروض</span>`;
 $('tObj').innerHTML=`<span class="lbl">أهداف الموسم من المدرب</span>`+(c.obj||[]).map(o=>{const [v,ok]=objProg(c,o);const pct=o.k==='pos'?(ok?100:clamp((9-v)/(9-o.t)*100,5,95)):clamp(v/o.t*100,0,100);return`<div class="objrow ${ok?'done':''}"><span>${esc(o.n)}</span><b style="text-align:left">${o.k==='avg'?v.toFixed(1):o.k==='pos'?'#'+v:v+'/'+o.t}</b><div class="bar"><i style="width:${pct}%;${ok?'':'background:var(--blue)'}"></i></div></div>`;}).join('');
 const o=ovr(c);$('tPlayer').innerHTML=homeCardHTML(c);
 wInit(c);const news=[];const NK={me:'عنك',league:'الدوري',transfer:'انتقالات',world:'العالم'};c.news.slice(0,4).forEach(n=>news.push(`<div class="newsi"><b>${NK[n.k]||''}:</b> ${esc(n.txt)}</div>`));c.inbox.filter(m=>!m.read).slice(0,1).forEach(m=>news.push(`<div class="newsi"><b>${esc(m.from.split(' ')[0])}:</b> ${esc(m.title)}</div>`));if(news.length<3)c.feed.filter(p=>!p.mine).slice(0,2).forEach(p=>news.push(`<div class="newsi"><b>${esc(p.user)}</b> ${esc(p.text)}</div>`));
 $('tNews').innerHTML=`<span class="lbl">آخر الأخبار · القيمة السوقية ${money(marketValue(c))}</span>`+(news.join('')||'<span class="sm">لسه محدش بيتكلم عنك</span>');
 const tb=sortTable(c.league),pos=tb.findIndex(t=>t.me)+1;const tRow=(t,i)=>`<tr class="${t.me?'me':''}"><td>${i+1}</td><td>${esc(t.name)}</td><td style="text-align:left">${t.Pts}</td></tr>`;/* v260: جدول الهوم: لو فريقك في أول 6 بنعرض أول 8، غير كده أول 3 + نقط + 5 حواليك */let tRows;if(tb.length<=8||pos<=6)tRows=tb.slice(0,8).map(tRow).join('');else{const s0=Math.max(3,Math.min(pos-3,tb.length-5));tRows=tb.slice(0,3).map(tRow).join('')+(s0>3?'<tr class="gap"><td colspan="3">⋮</td></tr>':'')+tb.slice(s0,s0+5).map((t,i)=>tRow(t,s0+i)).join('');}
 $('tTable').innerHTML=`<span class="lbl">${esc(c.tierShort)} · المركز ${pos}</span><table class="mini">${tRows}</table><span class="sm">${esc(c.cup.name)}: ${c.cup.won?'أبطال':c.cup.alive?c.cup.rn[c.cup.round]:'خرجنا'}${c.cont?' · '+esc(c.cont.name)+': '+(c.cont.won?'أبطال':!c.cont.alive?'خرجنا':c.cont.phase==='g'?'الدور الأول':c.cont.ko[c.cont.kr][0]):''}</span>`;}
$('tNext').onclick=()=>$('cmAdv').click();$('tNews').onclick=()=>show('news');$('tPlayer').onclick=homeCardGo('hub');$('tTable').onclick=()=>show('comps');
/* ---------- player ---------- */
function costOf(v){return v<65?1:v<75?2:v<85?3:4;}
function sklCost(l){return l<4?1:l<7?2:3;}
function sklRowHTML(c){const l=c.skl|0,cost=sklCost(l);return`<div class="attr"><span>مهارة تجاوز المدافع</span><div class="bar"><i style="width:${l*10}%"></i></div><b>${l}/10</b><button class="pm" id="sklUp" ${c.sp<cost||l>=10?'disabled':''} aria-label="زوّد مهارة تجاوز المدافع">+1 · ${cost}ن</button></div>`;}
/* (v357) حركات المهارة: بتتفتح بمستوى المهارة أو ببطولات معينة (sklU)، واللاعب يختار 4 يستخدمهم في الملعب (sklEq) */
const SKL_N={so:'ستيب أوفر',rl:'روليت',dg:'سحب الكورة',st2:'ستيب أوفر مزدوج',el:'إلاستيكو',db:'سحب ولف',lt:'لفة كرويف',rb:'رينبو فليك'};
function sklOpenN(c,k){const L=SKL_LIST[k];if(!L)return true;return (c.skl|0)>=L.hu||!!(c.sklU&&c.sklU[k]);}
function sklEqHTML(c){const eq=c.sklEq;
 return`<div class="attr" style="display:block"><span style="font-weight:700">حركاتك في الملعب</span><div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">${Object.keys(SKL_N).map(k=>{const lk=!sklOpenN(c,k);const on=k==='so'||(eq?eq.indexOf(k)>=0:false);return`<button class="pm ${on&&!lk?'tr':''}" data-skq="${k}" ${lk?'disabled':''}>${SKL_N[k]}${lk?' 🔒':on?' ✓':''}</button>`;}).join('')}</div><div style="font-size:12px;color:var(--mut)">اختار لحد 4 حركات تستخدمها بزرار المهارة في الملعب. اللي مقفول 🔒 بيتفتح بمستوى مهارة أعلى أو ببطولة معينة (دوري، كأس، قارية، منتخب). «خداع الجسم» بيتفتح عند مستوى 2، ويتختار تلقائيًا لما المدافع يقرب من زاوية جانبية مناسبة.</div></div>`;}
function sklToggle(c,k){if(!sklOpenN(c,k))return;
 if(!c.sklEq){c.sklEq=Object.keys(SKL_N).filter(x=>sklOpenN(c,x)).slice(0,4);if(c.sklEq.indexOf('so')<0)c.sklEq.unshift('so');c.sklEq=c.sklEq.slice(0,4);}
 const i=c.sklEq.indexOf(k);
 if(i>=0){if(k!=='so')c.sklEq.splice(i,1);}
 else{if(c.sklEq.length>=4){toast('أقصى عدد 4 حركات — شيل واحدة الأول');return;}c.sklEq.push(k);}
 store();}
/* v242: تعديل بيانات اللاعب بعد بداية المسيرة: الاسم والرقم في أي وقت، والمركز مرة كل موسم. بيكتب بس c.name / c.num / c.pos (+ c.posSeason) */
function editPlayerHTML(c){const ed=App.ed&&App.ed.k===c.name+'|'+c.season?App.ed:(App.ed={k:c.name+'|'+c.season,name:c.name,num:c.num,pos:c.pos});const locked=c.posSeason===c.season;
 const chips=Object.keys(POS).map(k=>`<button class="chip ${ed.pos===k?'on':''}" data-ep="${k}" ${locked&&k!==c.pos?'disabled':''} style="padding:6px 12px;margin:3px;border-radius:16px;border:1px solid var(--line,#2a4);background:${ed.pos===k?'var(--acc,#2ecc71)':'transparent'};color:${ed.pos===k?'#000':'inherit'};opacity:${locked&&k!==c.pos?.4:1}">${POS[k].n} ${ovr(Object.assign({},c,{pos:k}))}</button>`).join('');
 const warn=ed.pos!==c.pos?`<div class="sub" style="color:var(--gold,#f1c40f)">تغيير المركز بيغيّر تقييمك من ${ovr(c)} إلى ${ovr(Object.assign({},c,{pos:ed.pos}))} وبيغيّر مكانك في الملعب. مسموح مرة واحدة كل موسم.</div>`:(locked?'<div class="sub">غيّرت المركز الموسم ده، تقدر تغيّره تاني الموسم الجاي.</div>':'');
 return `<div class="ttl" style="font-size:18px;margin:16px 0 6px">تعديل بيانات اللاعب</div><div class="field"><label for="epName">الاسم</label><input id="epName" maxlength="24" dir="auto" autocomplete="off" value="${esc(ed.name)}"></div><div class="field"><label>رقم القميص</label><div class="row" style="gap:12px;align-items:center"><button class="pm" id="epNumP" aria-label="زوّد الرقم">+</button><b id="epNum" style="font-size:24px;min-width:40px;text-align:center">${ed.num}</b><button class="pm" id="epNumM" aria-label="نقّص الرقم">−</button></div></div><div class="field"><label>المركز</label><div class="row wrap">${chips}</div>${warn}</div><div class="row" style="gap:10px;margin-top:8px"><button class="btn gold" id="epSave">حفظ</button><button class="btn ghost" id="epCancel">إلغاء</button></div>`;}
function bindEditPlayer(c){const ed=App.ed;if(!ed)return;const nm=$('epName');if(!nm)return;nm.oninput=e=>{ed.name=e.target.value;};
 const rr=()=>{const y=nm.value;renderPlayer();const n2=$('epName');if(n2){n2.value=y;ed.name=y;}};
 $('epNumP').onclick=()=>{ed.num=ed.num>=99?1:ed.num+1;rr();};$('epNumM').onclick=()=>{ed.num=ed.num<=1?99:ed.num-1;rr();};
 $('pAttrs').querySelectorAll('[data-ep]').forEach(b=>b.onclick=()=>{ed.pos=b.dataset.ep;rr();});
 $('epCancel').onclick=()=>{App.ed=null;renderPlayer();};
 $('epSave').onclick=()=>{const name=(nm.value||'').trim().slice(0,24);if(!name){toast('اكتب اسم اللاعب');return;}const num=Math.max(1,Math.min(99,ed.num|0));const posCh=ed.pos!==c.pos&&POS[ed.pos]&&c.posSeason!==c.season;const o0=ovr(c);c.name=name;c.num=num;if(posCh){c.pos=ed.pos;c.posSeason=c.season;/* v256: تغيير المركز كان بيسيب تعليمات المدرب القديمة متخزنة على الماتشات الجاية وأهداف الموسم على مركزه القديم */if(c.sched)for(let i=c.si||0;i<c.sched.length;i++){const fx=c.sched[i];if(fx&&fx.inst)fx.inst=null;}if(typeof makeObjectives==='function'&&c.league&&c.league.rounds)makeObjectives(c);}App.ed=null;store();renderPlayer();try{renderShell('player');}catch(e){}toast(posCh?'اتحفظ. المركز الجديد: '+POS[c.pos].n+' · التقييم '+o0+' ← '+ovr(c):'اتحفظ');};}
function renderPlayer(){const c=App.c;{const h=$('pEnHelp');if(h)h.onclick=fitHelp;}$('pSP').textContent=c.sp;$('pEn').textContent=c.energy+'%';$('pCard').innerHTML=cardHTML(c,kitOf(c.club));$('pCard').style.background=kitOf(c.club)[0];$('pCard').style.color=lum(kitOf(c.club)[0])>.6?'#0B1410':'#fff';
 $('pMeters').innerHTML=[['اللياقة',c.energy,'var(--acc)'],['ثقة المدرب',c.coach,'var(--blue)'],['الجمهور',c.fans,'var(--gold)']].map(([n,v,col])=>`<div class="meter"><span>${n}</span><div class="bar"><i style="width:${v}%;background:${col}"></i></div><b>${v}</b></div>`).join('');
 const tr=c.owned.includes('gym')?2:1;
 $('pAttrs').innerHTML=Object.keys(ATTRN).map(k=>{const v=c.attrs[k],cost=costOf(v);return`<div class="attr"><span>${ATTRN[k]}</span><div class="bar"><i style="width:${v}%"></i></div><b>${v}</b><button class="pm" data-up="${k}" ${c.sp<cost||v>=99?'disabled':''} aria-label="زوّد ${ATTRN[k]}">+1 · ${cost}ن</button><button class="pm tr" data-tr="${k}" ${c.energy<30||v>=99?'disabled':''} aria-label="تمرين ${ATTRN[k]}">تمرين ${((c.trp||{})[k]||0)}%</button></div>`;}).join('')+sklRowHTML(c)+sklEqHTML(c)+`<div class="sub" style="margin-top:10px">نقاط المهارة بتيجي في آخر كل موسم حسب مستواك ومشاركتك (حوالي 5 للموسم الكويس). كل تمرين بياخد 30% لياقة ويقرّب المهارة من +1، والصغير بيتطور أسرع${tr>1?'، والجيم الخاص بتاعك بيخليه أقوى':''}، ونجاحه مش مضمون. اللياقة بترجع بعد كل ماتش. والتقييم اللي محتاجه للمحطة الجاية: <b style="color:var(--acc)">${TIER_REQ[Math.min(7,c.path.tier+1)]}</b>.</div>`+statsHTML(c)+editPlayerHTML(c);
 $('pAttrs').querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const k=b.dataset.up,cost=costOf(c.attrs[k]);if(c.sp>=cost){const o0=ovr(c);c.sp-=cost;c.attrs[k]++;store();renderPlayer();if(ovr(c)>o0){toast('التقييم العام زاد: '+ovr(c));flashDom();}}});
 $('pAttrs').querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>{const k=b.dataset.tr;if(c.energy<30)return;c.energy-=30;c.trp=c.trp||{};const gain=Math.round((c.age<=21?22:c.age<=25?16:c.age<=29?10:6)*(tr>1?1.25:1)*R(.7,1.3)*(c.attrs[k]>=80?.7:1));c.trp[k]=(c.trp[k]||0)+gain;if(c.trp[k]>=100){c.trp[k]-=100;c.attrs[k]=Math.min(99,c.attrs[k]+1);toast('التمرين جاب نتيجة: '+ATTRN[k]+' +1');flashDom();}else toast('تمرين '+ATTRN[k]+': التقدم '+c.trp[k]+'%');store();renderPlayer();});
 bindEditPlayer(c);
 {const b=$('sklUp');if(b)b.onclick=()=>{const l=c.skl|0,cost=sklCost(l);if(l>=10||c.sp<cost)return;c.sp-=cost;c.skl=l+1;store();renderPlayer();toast('مهارة تجاوز المدافع: '+(l+1)+'/10');flashDom();};}
 $('pAttrs').querySelectorAll('[data-skq]').forEach(b=>b.onclick=()=>{sklToggle(c,b.dataset.skq);renderPlayer();});}

function statsHTML(c){wInit(c);const s=c.ss,t=c.tot,avg=s.apps?(s.rs/s.apps).toFixed(2):'—';const st=(v,n)=>`<div><b>${v}</b><span>${n}</span></div>`;
 return `<div class="ttl" style="font-size:18px;margin:16px 0 6px">أرقام الموسم ${c.season}</div><div class="statg s4">${st(s.apps,'ماتش')}${st(s.g,'هدف')}${st(s.a,'أسيست')}${st(avg,'متوسط التقييم')}${st(s.motm||0,'رجل الماتش')}${st((s.sot||0)+'/'+(s.sh||0),'تسديدات على المرمى')}${st(s.p?Math.round(s.pc/s.p*100)+'%':'—','دقة التمرير')}${st(s.tk||0,'افتكاك')}${st((s.yc||0)+' / '+(s.rc||0),'أصفر / أحمر')}${st(s.apps?((s.g+s.a)/s.apps).toFixed(2):'—','مساهمة لكل ماتش')}</div>
 <div class="ttl" style="font-size:18px;margin:16px 0 6px">المسيرة</div><div class="statg s4">${st(t.apps,'ماتش')}${st(t.g,'هدف')}${st(t.a,'أسيست')}${st(t.motm||0,'رجل الماتش')}${st(c.intl.caps+' / '+c.intl.g,'دولي / أهداف')}${st(c.trophies.length,'بطولات وجوايز')}${st(fanTitle(c)||'—','لقبك عند الجماهير')}${st(money(marketValue(c)),'القيمة السوقية')}${st(money(c.contract.wage)+' / '+money(c.contract.wage*4),'المرتب · أسبوعي / شهري')}${st(c.contract.years+' سنة','باقي في العقد')}</div>`;}
let nwTab='all';
function renderNews(){const c=App.c;wInit(c);const K={me:['عنك','#F4BD32'],league:['الدوري','#4FC3F7'],transfer:['انتقالات','#F5C542'],world:['العالم','#B388FF']};
 $('nwTabs').innerHTML=[['all','الكل'],['me','عنك'],['league','الدوري'],['transfer','انتقالات'],['world','العالم']].map(([k,n])=>`<button data-t="${k}" class="${nwTab===k?'on':''}">${n}</button>`).join('');
 $('nwTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{nwTab=b.dataset.t;renderNews();});
 const L=c.news.filter(n=>nwTab==='all'||n.k===nwTab);
 $('nwBody').innerHTML=L.map(n=>`<div class="nwi ${n.big?'big':''}"><span class="nk" style="background:${(K[n.k]||K.me)[1]}">${(K[n.k]||K.me)[0]}</span><div class="grow"><div class="nt">${esc(n.txt)}</div><div class="sub">الموسم ${n.s}${n.md?' · بعد الجولة '+n.md:''}</div></div></div>`).join('')||'<div class="sub" style="padding:10px">لسه مافيش أخبار… العب ماتشات وخلّي الناس تتكلم عنك</div>';}
/* ---------- competitions ---------- */
let cpTab='L';
function renderComps(){const c=App.c;const tabs=[['T','التقويم'],['L','الدوري'],['S','الهدافين'],['C','الكأس']].concat(c.cont?[['K','القارية']]:[]).concat(c.ntc&&(c.ntc.q||c.ntc.tt||c.ntc.tj||c.ntc.fr)?[['N','المنتخب']]:[]);$('cpTabs').innerHTML=tabs.map(([k,n])=>`<button data-t="${k}" class="${cpTab===k?'on':''}">${n}</button>`).join('');$('cpTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{cpTab=b.dataset.t;renderComps();});
 const B=$('cpBody');
 if(cpTab==='L'){const tb=sortTable(c.league);const dom=curTier(c).domestic;const upTxt=dom&&c.path.tier<3?'أول اتنين بيصعدوا':c.path.tier>=3?'أول اتنين في البطولة القارية':'';/* (v215) هيدر جدول الدوري كان بيكتب 14 جولة ثابت لكل الدوريات وكل الدول. العدد الصح 2×(عدد الفرق-1) وبيتقري من جدول الماتشات المحفوظ نفسه، فمفيش أي حاجة بتتغير في الحفظ ولا في الموسم */const lgR=c.league&&c.league.rounds,lgTot=lgR?lgR.length:0,lgMd=(c.league&&c.league.md)||0;const lgTxt=lgTot&&lgMd<=lgTot?'الجولة '+lgMd+' من '+lgTot:'الجولة '+lgMd;B.innerHTML=`<div class="sub" style="margin-bottom:6px">${esc(c.tierName)}${upTxt?' · '+upTxt:''}${c.path.tier>0||!dom?' · آخر اتنين بيهبطوا':''} · <span>${lgTxt}</span></div><table class="tbl"><tr><th>#</th><th>الفريق</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>نقاط</th></tr>`+tb.map((t,i)=>`<tr data-sq="${t.i}" style="cursor:pointer" class="${t.me?'me':''} ${i<2?'up':''} ${i>=tb.length-2&&(c.path.tier>0||!dom)?'dn':''}"><td>${i+1}</td><td>${esc(t.name)}</td><td>${t.P}</td><td>${t.Wn}</td><td>${t.D}</td><td>${t.Ls}</td><td>${t.GF}</td><td>${t.GA}</td><td><b>${t.Pts}</b></td></tr>`).join('')+'</table>';}
 if(cpTab==='L'){B.innerHTML+='<div class="sub" style="margin-top:6px">دوس على أي نادي تشوف تشكيلته</div>';B.querySelectorAll('[data-sq]').forEach(tr=>tr.onclick=()=>showSquad(c.league.teams[+tr.dataset.sq]));}
 if(cpTab==='S'){const rows=scorersTable(c).sort((a,b)=>b.g-a.g||b.a-a.a||(a.me?-1:1)).slice(0,12);B.innerHTML=`<div class="sub" style="margin-bottom:6px">سباق الهدافين والجوائز الفردية في ${esc(c.tierShort)}</div><table class="tbl"><tr><th>#</th><th>اللاعب</th><th>النادي</th><th>ماتش</th><th>أهداف</th><th>أسيست</th><th>تقييم</th></tr>`+rows.map((x,i)=>`<tr class="${x.me?'me':''}"><td>${i+1}</td><td>${x.me?'<b>'+esc(x.n)+'</b>':esc(x.n)}</td><td>${esc(x.club)}</td><td>${x.apps}</td><td><b>${x.g}</b></td><td>${x.a}</td><td>${x.apps?x.avg.toFixed(2):'—'}</td></tr>`).join('')+'</table>';}
 if(cpTab==='T'){B.innerHTML=`<div class="sub" style="margin-bottom:6px">مواعيد الموسم ${seasonYear(c)}-${seasonYear(c)+1} كلها</div>`+calendarHTML(c);const n=B.querySelector('.calr.now');if(n)setTimeout(()=>n.scrollIntoView({block:'center'}),30);}
 if(cpTab==='C'){const cp=c.cup;const me=cp.teams.findIndex(t=>t.name===c.club.name);B.innerHTML=`<div class="ttl" style="font-size:22px">${esc(cp.name)}</div><div class="sub">${cp.teams.length} فريق · خروج المغلوب من ماتش واحد، ولو تعادل وقت إضافي وضربات ترجيح</div><div style="margin-top:10px">${cp.rn.map((n,i)=>`<div class="trophy">${svgI('cup',i<cp.round?'#CB9712':i===cp.round&&cp.alive?'#F4BD32':'#5A6688',22)}<span>${n}</span><span class="sub">${i<cp.round?'عدّيناه':i===cp.round&&cp.alive?'الجاي':''}</span></div>`).join('')}</div>${cp.pairs.length&&cp.alive?'<div class="sub" style="margin-top:8px">مباريات الدور الحالي:</div>'+cp.pairs.map(p=>`<div class="sub">${esc(cp.teams[p[0]].name)} × ${esc(cp.teams[p[1]].name)}${p.includes(me)?' ←':''}</div>`).join(''):''}${cp.won?'<div class="news">أبطال الكأس!</div>':cp.winner?`<div class="sub" style="margin-top:8px">البطل: ${esc(cp.winner)}</div>`:!cp.alive?'<div class="sub" style="margin-top:8px">خرجنا من الكأس الموسم ده</div>':''}`;}
 if(cpTab==='K'&&c.cont){const K=c.cont;const row=(x,i)=>`<tr class="${x.i===0?'me':''} ${i<(K.fmt==='swiss'?8:2)?'up':''}"><td>${i+1}</td><td>${esc(K.teams[x.i].name)}</td><td>${x.P}</td><td>${x.W}</td><td>${x.D}</td><td>${x.L}</td><td>${x.GF}:${x.GA}</td><td><b>${x.Pts}</b></td></tr>`;const head='<table class="tbl"><tr><th>#</th><th>الفريق</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>أهداف</th><th>نقاط</th></tr>';
  let h=`<div class="ttl" style="font-size:22px">${esc(K.name)}</div><div class="sub">${K.fmt==='swiss'?'مرحلة الدوري: '+K.md+' ماتشات ضد خصوم مختلفين، أول 8 للـ16 مباشرة'+(K.ko[0][0]==='الملحق'?' ومن 9 لـ24 ملحق':''):K.fmt==='groups'?'دور مجموعات (ذهاب وعودة)، أول اتنين بيتأهلوا':'خروج المغلوب ذهاب وعودة'} · الأدوار: ${K.ko.map(x=>x[0]+(x[1]===2?' (ذهاب وعودة)':'')).join('، ')}</div>`;
  if(K.fmt==='swiss')h+=head+contStandings(K,K.teams.map((_,i)=>i).slice(0,K.final?K.teams.length:K.teams.length)).slice(0,K.teams.length>12?36:12).map(row).join('')+'</table>';
  else if(K.fmt==='groups')K.groups.forEach((g,gi)=>{h+=`<div class="sub" style="margin-top:8px">المجموعة ${'أبجدهوزح'[gi]}</div>`+head+contStandings(K,g).map(row).join('')+'</table>';});
  if(K.phase==='ko'&&K.pairs&&K.pairs.length)h+='<div class="sub" style="margin-top:8px">'+(K.ko[K.kr]?K.ko[K.kr][0]:'')+':</div>'+K.pairs.map(p=>`<div class="sub">${esc(K.teams[p[0]].name)} × ${esc(K.teams[p[1]].name)}${p.includes(0)?' ←':''}</div>`).join('');
  if(K.won)h+='<div class="news">أبطال القارة!</div>';else if(K.winner)h+=`<div class="sub">البطل: ${esc(K.winner)}</div>`;B.innerHTML=h;}
 if(cpTab==='N'&&c.ntc){const Q=c.ntc.q,X=c.ntc.tj||c.ntc.tt;let h='';const tb=(T,teams)=>'<table class="tbl"><tr><th>#</th><th>المنتخب</th><th>لعب</th><th>نقاط</th><th>أهداف</th></tr>'+T.map((t,i)=>Object.assign({i},t)).sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GA)-(a.GF-a.GA)).map((x,k)=>`<tr class="${x.i===0?'me':''}"><td>${k+1}</td><td>${esc(teams[x.i].name)}</td><td>${x.P}</td><td><b>${x.Pts}</b></td><td>${x.GF}:${x.GA}</td></tr>`).join('')+'</table>';
  if(Q)h+=`<div class="ttl" style="font-size:20px">${esc(Q.name)}</div><div class="sub">مجموعة من 5 منتخبات ذهاب وعودة${Q.done?' · '+(Q.qual?'اتأهلنا!':'ما اتأهلناش'):''}</div>`+tb(Q.tab,Q.teams);
  if(X)h+=`<div class="ttl" style="font-size:20px;margin-top:10px">${esc(X.name)}</div><div class="sub">دور المجموعات ثم ${X.rn.join(' ← ')}</div>`+tb(X.tab,X.teams)+(X.won?'<div class="news">أبطال!</div>':'');
  if(!Q&&!X){const fx=c.sched.slice(c.si).filter(f=>f.t==='N'&&c.ntc.fr&&c.ntc.fr.length).slice(0,6);let ny=null;for(let y=seasonYear(c)+1;y<=seasonYear(c)+8&&!ny;y++){const T=tournFor(c.ntc.conf,y);if(T)ny={y,n:T.n};}
   h+=`<div class="ttl" style="font-size:20px">المنتخب · فترة ودّيات</div><div class="sub">مفيش تصفيات ولا بطولة في الموسم ده${ny?' · البطولة الجاية: '+esc(ny.n)+' '+ny.y:''}</div>`+(fx.length?'<table class="tbl"><tr><th>التاريخ</th><th>الخصم</th></tr>'+fx.map(f=>{const fr=c.ntc.fr||[];const o=fr.length?fr[(((f.n|0)%fr.length)+fr.length)%fr.length]:null;return `<tr><td>${esc(f.d||'\u2014')}</td><td>${esc(o?o.name:'\u0645\u0646\u062a\u062e\u0628')}</td></tr>`;}).join('')+'</table>':'<div class="sub">مفيش ودّيات متبقية الموسم ده</div>');}
  {/* (v353) نتايج ماتشات المنتخب كلها (تصفيات + بطولة + ودّيات) من سجل المواعيد نفسه، عشان النتيجة تلاقيها في تبويب المنتخب مش بس في التقويم */const NR=c.sched.filter(f=>f.t==='N'&&f.res);if(NR.length)h+='<div class="ttl" style="font-size:18px;margin-top:12px">نتايج المنتخب</div><table class="tbl"><tr><th>التاريخ</th><th>الخصم</th><th>الدور</th><th>النتيجة</th></tr>'+NR.slice().reverse().map(f=>`<tr><td>${esc(f.d||'\u2014')}</td><td>${esc(f.res.opp||'')}</td><td>${esc(f.res.label||'')}</td><td><b>${esc(f.res.sc||'')}</b></td></tr>`).join('')+'</table>';}
  if(!c.intl.called)h=natCallHTML(c)+h;B.innerHTML=h;}}
function showSquad(t){const c=App.c,B=$('cpBody');const club=Object.assign({cc:curTier(c).country},t);const S=getSquad(c,club).slice().sort((a,b)=>['GK','DF','MF','FW'].indexOf(a.r)-['GK','DF','MF','FW'].indexOf(b.r)||b.ov-a.ov);const RN={GK:'حارس',DF:'دفاع',MF:'وسط',FW:'هجوم'};
 const rows=S.filter(p=>!(t.me&&p.n===c.name));const avg=Math.round(rows.reduce((a,p)=>a+p.ov,0)/rows.length);
 B.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="row">${crestHTML(t,'s')}<div><div class="ttl" style="font-size:20px">${esc(t.name)}</div><div class="sub">قوة الفريق ${t.R} · متوسط التشكيلة ${avg}</div></div></div><button class="btn ghost sm" id="sqBack">رجوع للجدول</button></div><table class="tbl"><tr><th>اللاعب</th><th>المركز</th><th>السن</th><th>التقييم</th></tr>`+(t.me?`<tr class="me"><td><b>${esc(c.name)}</b></td><td>${esc(POS[c.pos].n)}</td><td>${c.age}</td><td><b>${ovr(c)}</b></td></tr>`:'')+rows.map(p=>`<tr class="${p.real?'up':''}"><td>${p.real?'<b>'+esc(p.n)+'</b>':esc(p.n)}</td><td>${RN[p.r]}</td><td>${p.age}</td><td><b>${p.ov}</b></td></tr>`).join('')+'</table>';
 $('sqBack').onclick=()=>renderComps();}
/* ---------- career ---------- */
function renderCareer(){const c=App.c;const cb=$('caCard');if(cb)cb.onclick=()=>openCard('career');
 /* (23 نوفمبر — طلب عمر: زرار طلب الرحيل) وكيلك بيدوّر على عروض لما تطلب تمشي؛ ثقة المدرب بتقل، ومش كل مرة فيه عروض */const tb=$('caTr');if(tb){const left=5-(c.si-(c.trReqSi===undefined?-99:c.trReqSi));if(left>0){tb.disabled=true;tb.textContent='اطلب الرحيل (بعد '+left+' ماتش)';}tb.onclick=()=>{if(!tb.dataset.armed){tb.dataset.armed=1;tb.textContent='متأكد؟ المدرب هيزعل';setTimeout(()=>{delete tb.dataset.armed;tb.textContent='اطلب الرحيل';},3000);return;}delete tb.dataset.armed;tb.textContent='اطلب الرحيل';
  const avg=c.ss.apps?c.ss.rs/c.ss.apps:6.5,offs=windowOffers(c,c.path.tier,avg,true);c.trReqSi=c.si;
  if(offs.length){const of=offs[0];mail(c,'agent','وكيلك — كابتن سامح','طلبت الرحيل: عرض من '+of.club.name,'بعد ما طلبت تمشي، '+of.club.name+' ('+of.tierName+') اتحرك بسرعة. دورك هناك: '+of.role+'. المرتب '+money(of.wage)+' في الأسبوع'+(of.fee?' ومستعدين يدفعوا '+money(of.fee)+' لناديك':'')+'. تحب نفتح التفاوض؟',{k:'offer',offer:of});addNews(c,'transfer',c.name+' يطلب الرحيل رسمياً من '+c.club.name,true);c.coach=clamp(c.coach-8,0,100);c.fans=clamp(c.fans-3,0,100);toast('وكيلك جاب عرض — بص على رسايلك');}
  else{c.coach=clamp(c.coach-4,0,100);toast('مفيش عروض مناسبة دلوقتي… والمدرب عرف إنك طلبت تمشي');}store();};}
 const rb=$('caRet');if(rb)rb.onclick=()=>{if(!rb.dataset.armed){rb.dataset.armed=1;rb.textContent='متأكد؟ دوس تاني';setTimeout(()=>{delete rb.dataset.armed;rb.textContent='اعتزل';},3000);return;}retire('قررت تعتزل');};$('caSub').textContent=`${c.name} · ${c.age} سنة · ${CBY[c.nat].n}`;
 $('lad').innerHTML=[0,1,2,3,4,5,6,7].map(i=>{const T=tierInfo(c.path,i);return`<div class="step ${i<c.path.tier?'done':i===c.path.tier?'now':''} ${i===7?'final':''}"><span class="n">${i+1}</span><span class="t">${esc(i===c.path.tier?T.name:T.short)}</span><span class="r">${i===c.path.tier?'إنت هنا':i<c.path.tier?'اتعدّت':'تقييم '+TIER_REQ[i]+'+'}</span></div>`;}).join('');
 $('caTro').innerHTML=`<div class="ttl" style="font-size:18px;margin-bottom:6px">البطولات والجوائز</div>`+(c.trophies.length?c.trophies.map(t=>`<div class="trophy">${svgI(t.k==='award'?'star':'cup',t.k==='award'?'#F5C542':'#F4BD32',22)}<span>${esc(t.n)}</span><span class="sub">الموسم ${t.s}</span></div>`).join(''):'<div class="sub">لسه مافيش… الطريق طويل</div>')+(c.intl.called?`<div class="trophy">${flagHTML(c.nat)}<span>المنتخب: ${c.intl.caps} ماتش · ${c.intl.g} هدف</span></div>`:'');
 $('caHist').innerHTML=`<div class="ttl" style="font-size:18px;margin-bottom:6px">المواسم</div><table class="tbl"><tr><th>موسم</th><th>النادي</th><th>ماتشات</th><th>أهداف</th><th>أسيست</th><th>تقييم</th><th>رجل الماتش</th><th>المركز</th><th>القيمة</th></tr>`+c.history.map(h=>`<tr><td>${h.s}</td><td>${esc(h.club)}</td><td>${h.apps}</td><td>${h.g}</td><td>${h.a}</td><td>${h.avg.toFixed(1)}</td><td>${h.motm||0}</td><td>${h.pos}</td><td>${h.val?money(h.val):'—'}</td></tr>`).join('')+`<tr class="me"><td>${c.season}</td><td>${esc(c.club.name)}</td><td>${c.ss.apps}</td><td>${c.ss.g}</td><td>${c.ss.a}</td><td>${c.ss.apps?(c.ss.rs/c.ss.apps).toFixed(1):'—'}</td><td>${c.ss.motm||0}</td><td>…</td><td>${money(marketValue(c))}</td></tr></table>`;}

/* ---------- inbox ---------- */
let inSel=null;
const MCOL={coach:'#4FC3F7',agent:'#F4BD32',club:'#F5C542',national:'#FF5A5F',sponsor:'#B388FF',media:'#A3AED0',medical:'#80CBC4'};
function renderInbox(){const c=App.c;if(inSel===null&&c.inbox[0])inSel=c.inbox[0].id;
 $('inList').innerHTML=c.inbox.map(m=>`<button class="mrow ${m.read?'':'unread'} ${m.id===inSel?'sel':''}" data-m="${m.id}"><span class="mic" style="background:${MCOL[m.type]||'#888'}">${esc(m.from[0])}</span><span style="flex:1;min-width:0"><b style="display:block;font-size:14px">${esc(m.title)}</b><span class="sub" style="font-size:12px">${esc(m.from)}</span></span></button>`).join('')||'<div class="sub">مافيش رسايل</div>';
 $('inList').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{inSel=+b.dataset.m;renderInbox();});
 const m=c.inbox.find(x=>x.id===inSel);if(!m){$('inView').innerHTML='';return;}m.read=true;store();
 let act='';if(m.action&&!m.action.done){if(m.action.k==='sponsor')act=`<button class="btn" id="mAct">وافق على الرعاية (+${money(m.action.v)} كل أسبوع)</button>`;if(m.action.k==='offer')act=`<button class="btn" id="mAct">افتح العرض</button>`;if(m.action.k==='renew')act=`<button class="btn" id="mAct">جدّد العقد</button>`;}
 $('inView').innerHTML=`<div class="row" style="margin-bottom:8px"><span class="mic" style="background:${MCOL[m.type]||'#888'}">${esc(m.from[0])}</span><div><div style="font-weight:800">${esc(m.from)}</div><div class="sub">الموسم ${m.season}</div></div></div><div class="ttl" style="font-size:22px;margin-bottom:8px">${esc(m.title)}</div><div style="line-height:1.8;font-size:16px">${esc(m.body)}</div><div style="margin-top:14px">${m.action&&m.action.done?'<span class="pill">اتنفّذ</span>':act}</div>`;
 const b=$('mAct');if(b)b.onclick=()=>{const a=m.action;if(a.k==='sponsor'){c.sponsor+=a.v;a.done=true;toast('مبروك! عقد رعاية جديد');flashDom();FX.confetti(80);}if(a.k==='offer'){a.done=true;openNegotiation(a.offer,()=>show('hub'));return;}
 /* (23 نوفمبر — زرار التجديد كان ميت: مفيش handler ومفيش ميل بيتبعت) */if(a.k==='renew'){a.done=true;c.contract={wage:a.wage,years:a.years};addNews(c,'transfer',c.name+' يجدد عقده مع '+c.club.name+' لحد '+(c.season+a.years));toast('جدّدت عقدك! '+money(a.wage)+' في الأسبوع');flashDom();FX.confetti(80);}store();renderInbox();};}

/* ---------- social ---------- */
function renderSocial(){const c=App.c;$('soSub').textContent=num(c.followers)+' متابع · شعبية الجمهور '+c.fans+'%';
 const can=c.lastPost!==c.si;const opts=shuffle(MY_POSTS.filter(p=>!p[1].needs||c.owned.includes(p[1].needs)||c.owned.includes('sport')));
 $('soPost').innerHTML=`<div class="av" style="width:64px;height:64px;font-size:24px;background:var(--acc)">${esc(c.name[0])}</div><div style="font-weight:800">@${esc(c.name.replace(/\s+/g,'_'))}</div><div class="sub">${can?'اختار بوست تنزّله:':'نزّلت بوست النهارده، استنى بعد الماتش الجاي'}</div>${can?opts.slice(0,4).map((p,i)=>`<button class="btn ghost sm" style="width:100%" data-p="${i}">${esc(p[0])}</button>`).join(''):''}`;
 $('soPost').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const p=opts[+b.dataset.p];const e=p[1];const gain=Math.round((c.followers*.02+30)*e.fol*(1+(c.ss.apps?(c.ss.rs/c.ss.apps-6.5)*.4:0)));c.followers+=Math.max(10,gain);/* Legacy morale is retained in saves, no longer used. */c.fans=clamp(c.fans+(e.fans||0),0,100);c.coach=clamp(c.coach+(e.coach||0),0,100);c.lastPost=c.si;feedPost(c,'@'+c.name.replace(/\s+/g,'_'),p[0],true);
  for(let i=0;i<2;i++)feedPost(c,pick(FAN_NAMES),pick(['أسطورة','يلا يا نجم!','كلنا وراك','ركز في الكورة أحسن','مستنيين أهداف','بالتوفيق يا بطل','الله ينور عليك','إنت فخرنا','وحشتنا في الملعب','يا كابتن يا قدوتنا','خليك زي ما إنت','كل الدعم من القلب','إنت قدها يا معلم','صور أكتر كده']));toast('+'+num(gain)+' متابع جديد');store();renderSocial();});
 const cols=['#F4BD32','#4FC3F7','#F5C542','#FF8A80','#B388FF','#80CBC4'];
 $('soFeed').innerHTML=c.feed.map((p,i)=>`<div class="post ${p.mine?'mine':''}" style="animation-delay:${Math.min(i,8)*.04}s"><div class="av" style="background:${cols[p.user.length%cols.length]}">${esc(p.user.replace('@','')[0]||'?')}</div><div style="flex:1"><div class="u">${esc(p.user)}</div><div class="x">${esc(p.text)}</div><div class="lk"><span>إعجاب ${num(p.likes)}</span><span>مشاركة ${num(p.rt)}</span></div></div></div>`).join('')||'<div class="sub">الجمهور لسه مايعرفكش… العب واعمل اسم</div>';}

/* ---------- life ---------- */
let lifeArm=null;
function renderLife(){const c=App.c;$('liSub').textContent='رصيدك '+money(c.money)+' · المرتب '+money(c.contract.wage)+'/أسبوع'+(c.sponsor?' · الرعاية '+money(c.sponsor)+'/أسبوع':'');
 $('liGrid').innerHTML=LIFE.map(it=>{const own=c.owned.includes(it.id);return`<div class="item ${own?'own':''}">${svgI(it.ic,own?'#F5C542':'#F4BD32',34)}<b>${esc(it.n)}</b><span class="sub">${money(it.p)}${it.fol?' · متابعين +'+num(it.fol):''}${it.train?' · تمرين أقوى':''}</span>${own?'<span class="pill">بتاعك</span>':`<button class="btn sm ${lifeArm===it.id?'gold':''}" data-b="${it.id}" ${c.money<it.p?'disabled style="opacity:.4"':''}>${lifeArm===it.id?'متأكد؟ اشتري':'اشتري'}</button>`}</div>`;}).join('');
 $('liGrid').querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const it=LIFE.find(x=>x.id===b.dataset.b);if(c.money<it.p)return;if(lifeArm!==it.id){lifeArm=it.id;renderLife();return;}lifeArm=null;c.money-=it.p;c.owned.push(it.id);/* Legacy morale is retained in saves, no longer used. */c.followers+=it.fol;c.fans=clamp(c.fans+(it.fans||0),0,100);feedPost(c,'@'+c.name.replace(/\s+/g,'_'),'ألف مبروك عليا: '+it.n,true);flashDom();FX.confetti(90,['#F5C542','#FFFFFF','#F4BD32']);toast('مبروك! '+it.n);store();renderLife();});}

/* ---------- press conference ---------- */
function openPress(kind,then){const c=App.c;const X=App.pressCtx||{};let pool=(PRESS[kind]||PRESS.pre).filter(q=>!q.w||(X&&q.w(X)));if(!pool.length)pool=(PRESS[kind]||PRESS.pre).filter(q=>!q.w);if(!pool.length)pool=PRESS.pre;
 /* v247: منع تكرار الأسئلة: آخر الأسئلة اللي اتسألت بتتحفظ في c.pressSeen (حقل اختياري، الحفظ القديم بيشتغل عادي) */let seen=c.pressSeen=Array.isArray(c.pressSeen)?c.pressSeen:[];let fresh=pool.filter(q=>!seen.includes(q.q));if(!fresh.length){seen=c.pressSeen=seen.filter(k=>!pool.some(q=>q.q===k));fresh=pool;}
 // الأسئلة بتتكلم عن اللي حصل فعلاً في الماتش (أهدافك، تقييمك، النتيجة، لو نزلت بديل أو طلعت)
 const fill=t=>String(t).replace(/\{(\w+)\}/g,(m0,k)=>X[k]!=null?X[k]:'');const Q0=pick(fresh);seen.push(Q0.q);if(seen.length>150)seen.splice(0,seen.length-150);const Q={q:fill(Q0.q),a:Q0.a.map(a=>[fill(a[0]),a[1]])};const who=pick(JOURNALISTS)+' — '+pick(OUTLETS);
 $('prSub').textContent=kind==='pre'?'قبل الماتش':kind==='transfer'?'تقديمك للإعلام':'بعد الماتش';{const sc=$('scr-press');let rm=sc.querySelector('.prroom');if(rm)rm.remove();sc.insertAdjacentHTML('afterbegin',pressRoomHTML(kitOf(c.club),c));}$('prWho').textContent=who;$('prQ').textContent='';$('prA').innerHTML='';show('press');
 let i=0;const full=Q.q;const fl=setInterval(()=>{if(Math.random()<.35)flashDom();},900);
 const ty=setInterval(()=>{i++;$('prQ').textContent=full.slice(0,i);if(i>=full.length){clearInterval(ty);
  $('prA').innerHTML=Q.a.map((a,j)=>`<button class="btn ghost" data-a="${j}">${esc(a[0])}</button>`).join('');
  $('prA').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{clearInterval(fl);const a=Q.a[+b.dataset.a],e=a[1];/* Legacy morale is retained in saves, no longer used. */c.coach=clamp(c.coach+(e.coach||0),0,100);c.fans=clamp(c.fans+(e.fans||0),0,100);const g=Math.round((c.followers*.01+20)*(e.fol||0));c.followers+=g;
   if(e.fine){const f=Math.round(c.contract.wage*.5);c.money-=f;mail(c,'club','إدارة النادي','غرامة بسبب تصريحاتك','اتحاد الكورة غرّمك '+money(f)+' بسبب كلامك عن التحكيم. خلي بالك المرة الجاية.');}
   feedPost(c,'@kora_news',`${c.name}: "${a[0]}"`);let msg=e.coach<0?'المدرب مش مبسوط من كلامك':e.fans>3?'الجمهور حب الكلام ده!':'تصريح محسوب';
   if(e.punish&&Math.random()<e.punish*(c.coach<50?1.25:1)){const f=Math.round(c.contract.wage*.4);c.money-=f;c.coach=clamp(c.coach-8,0,100);c.punish=e.punish>=.8?2:1;mail(c,'coach','المدرب','عقاب على تصريحاتك','الكلام اللي قلته في المؤتمر الصحفي ده مرفوض تماماً. هتقعد على الدكة '+(c.punish>1?'الماتشين الجايين':'الماتش الجاي')+'، واتخصم منك '+money(f)+'. الفريق أكبر من أي حد.');addNews(c,'me','المدرب يعاقب '+c.name+' بعد تصريحاته: دكة وغرامة '+money(f),true);msg='المدرب عاقبك! دكة '+(c.punish>1?'ماتشين':'ماتش')+' وغرامة '+money(f);}
   toast(msg);store();then();});}},28);}

/* ---------- قرار المدرب ---------- */
function coachPick(c,f,info){if(f.pick)return f.pick;if(c.punish>0&&!info.nat){c.punish--;f.pick={st:'bench',min:RI(64,80),why:'عقاب المدرب بسبب تصريحاتك'};return f.pick;}let p;const o=ovr(c);const form=(c.form&&c.form.length)?c.form.reduce((a,b)=>a+b,0)/c.form.length:6.6;const Y1=seasonYear(c)+1;
 if(info.nat){const d=o-natR(c.nat)+(c.intl.caps>5?3:0)+(form-6.7)*3;p=d>=-2?{st:'start'}:{st:'bench',min:RI(60,80)};}
 else{const X=c.ntc&&c.ntc.jan&&c.intl.called?ntTourn(c,true):null;const jan=X&&X.alive&&f.d>=Y1+'-01-06'&&f.d<=Y1+'-02-08';
  if(jan){p={st:'out',why:'مع المنتخب في '+X.name};}
  else{const role=c.pos==='CAM'||c.pos==='CM'?'MF':'FW';const S=squadDef(c,Object.assign({cc:curTier(c).country},c.club)).filter(x=>x.r===role).sort((a,b)=>b.ov-a.ov);const rival=S[2]||S[S.length-1]||{ov:o};
   const gH=c.gaH||[],gl=gH.reduce((a,x)=>a+x[0],0),as=gH.reduce((a,x)=>a+x[1],0),gb=Math.min(8,gl*2.5+as*1.2);
   let sc=(o-rival.ov)*1.1+(c.coach-55)*.16+(form-6.7)*4+gb+(c.energy<40?-4:0)+(c.age<=18?-2:0)+(info.big&&c.coach<45?-3:0)+R(-1.5,1.5);
   const hot=gl>=3&&sc<0&&sc>-6;if(hot)sc=0;
   /* لو تقييمك العام أعلى من ثالث أحسن لاعب في مركزك (أو بيساويه) يبقى أساسي دايماً، مهما كانت ثقة المدرب أو الفورم */
   const better=o>=rival.ov&&c.energy>=25;if(better&&sc<0)sc=0;
   const rot=(info.cup||/كأس/.test(info.comp||''))&&sc>-15&&Math.random()<.45;
   p=sc>=0||rot?{st:'start',weak:sc<3,hot:hot}:sc>=-9?{st:'bench',min:clamp(Math.round(78-(sc+9)*2.2+R(-4,4)),46,86),gap:Math.round(rival.ov-o),gl:gl}:sc>=-17&&Math.random()<.5?{st:'bench',min:RI(72,88)}:{st:'out',why:'المدرب شايف إنك محتاج تشتغل أكتر في التمرين'};
   // اللي قاعد برّه القايمة بيكسب ثقة المدرب شوية شوية من التمرين، عشان ما يفضلش محبوس على الدكة للأبد
   if(p.st==='out')c.coach=Math.min(100,(c.coach||50)+.6);}}
 f.pick=p;return p;}
/* ---------- تعليمات المدرب قبل كل ماتش ---------- */
const INST={sh:n=>'سدد كتير: '+n+' تسديدات على الأقل',deep:()=>'ماتنزلش تستلم من تحت — خليك في نص ملعب الخصم',lost:n=>'حافظ على الكورة: ماتضيّعهاش أكتر من '+n+' مرات',pc:n=>'مرر كتير: '+n+' تمريرة صحيحة',tk:n=>'ساعد في الدفاع: '+n+' افتكاك على الأقل',yc:()=>'أعصابك: ماتاخدش كارت',g:()=>'عايزك تسجل النهارده'};
function coachInst(c,f){if(f.inst)return f.inst;const pos=c.pos,att=pos==='ST'||pos==='LW'||pos==='RW',cam=pos==='CAM';
 const pool=att?[['sh',3],['deep',.35],['lost',7],['g',1],['yc',0]]:cam?[['pc',14],['sh',2],['lost',8],['tk',2],['deep',.4]]:[['pc',18],['tk',3],['lost',7],['yc',0]];
 const n=c.coach<40?2:Math.random()<.5?2:1;const out=[];const P=pool.slice();while(out.length<n&&P.length){const j=RI(0,P.length-1);out.push({k:P[j][0],n:P[j][1]});P.splice(j,1);}f.inst=out;return out;}
function instTxt(x){return INST[x.k](x.n);}
function instNeed(x,mins){const f=Math.max(.35,mins/90);return x.k==='sh'||x.k==='pc'||x.k==='tk'?Math.max(1,Math.round(x.n*f)):x.n;}
function instProg(x,s,mins){const need=instNeed(x,mins);if(x.k==='sh')return[s.sh||0,need,(s.sh||0)>=need];if(x.k==='pc')return[s.pc||0,need,(s.pc||0)>=need];if(x.k==='tk')return[s.tk||0,need,(s.tk||0)>=need];
 if(x.k==='lost')return[s.lost||0,need,(s.lost||0)<=need];if(x.k==='yc')return[s.yc||0,0,!(s.yc||s.rc)];if(x.k==='g')return[s.g||0,1,(s.g||0)>=1];if(x.k==='deep'){const v=s.ownPct==null?0:s.ownPct;return[Math.round(v*100),Math.round(need*100),v<=need];}return[0,0,true];}
function instLive(m){const el=$('instr');if(!el)return;el.classList.remove('on');return;/* شريط مهام المدرب فوق الملعب اتلغى بقرار عمر (23 نوفمبر) — كان بيغطي جزء من الملعب */ const P=App.subPlan,f=App.c&&App.c.sched[App.c.si];const st=m&&m.t[0].star;if(!f||!f.inst||!st||!m.t[0].pl.includes(st)||App.quick){el.classList.remove('on');return;}
 const s=Object.assign({},st.stats,{ownPct:st.tT>10?(st.ownT||0)/st.tT:0});const mins=P&&P.inMin?90-P.inMin:90;
 el.innerHTML='<span class="inst-summary">المدرب · '+f.inst.length+' مهام</span><span class="inst-detail">المدرب: '+f.inst.map(x=>{const p=instProg(x,s,mins);const lab={sh:'تسديدات',pc:'تمريرات',tk:'افتكاك',lost:'كورة ضايعة',yc:'كروت',g:'أهداف',deep:'وقتك ورا'}[x.k];return (p[2]?'<b>':'<i>')+(x.k==='deep'?'وقتك في نصنا '+p[0]+'% (الحد '+p[1]+'%)':lab+' '+p[0]+' من '+p[1])+(p[2]?'</b>':'</i>');}).join(' · ')+'</span>';el.classList.toggle('collapsed',!!App.settings.coachCompact);el.classList.add('on');}
/* ---------- خطط اللعب قبل الماتش ---------- */
/* (v188) هوية لعب لكل فريق حسب بلده (nm): الفريق القوي (أعلى من لاعبك بـ2+) بياخد الأسلوب المميز، الأضعف بكتير بيرجع للمرتدة. بدون أي حساب وقت اللعب */
const TAC_ID={en:['press','overlap'],es:['tiki','poss'],it:['def','vcounter'],de:['thru','atk'],fr:['vcounter','wings'],pt:['tiki','overlap'],br:['onetwo','wings'],ag:['counter','onetwo'],nl:['thru','tiki'],tr:['press','tgt'],ar:['bal','counter']};/* v398: الأساليب الجديدة موزّعة على مدارس الكورة */
/* (v281) الأسلوب الهجومي/الدفاعي لكل مدرسة لعب، بيتستخدم لما الفريق يبدّل الخطة جوه الماتش */
const TAC_CP={en:['cpress','mid'],es:['cpress','mid'],it:['cpress','mid'],de:['atk','mid'],fr:['cpress','counter'],pt:['atk','mid'],br:['cpress','mid'],ag:['press','def'],nl:['hline','mid'],tr:['cpress','mid'],ar:['press','def']};
function tacCP(club){const C0=club&&CBY[club.cc],x=C0&&TAC_CP[C0.style];return x?{tacCh:x[0],tacPr:x[1]}:{};}
function oppTac(R0,myR,seed,club){const d=R0-myR;const C0=club&&CBY[club.cc],id=C0&&TAC_ID[C0.style];if(id){if(d<=-6)return 'counter';const h=String(club.name||'').split('').reduce((a,ch)=>a+ch.charCodeAt(0),0);return d>=2?id[0]:id[h%2];}return oppTac0(R0,myR,seed);}
function oppTac0(R0,myR,seed){const d=R0-myR;const r=((seed*9301+49297)%233280)/233280;return d>=6?(r<.5?'press':'poss'):d>=2?(r<.5?'wings':'press'):d<=-6?'counter':d<=-2?(r<.6?'counter':'bal'):(r<.5?'bal':'wings');}
function myTac(c){if(!c.club.tac){const k=Object.keys(TACTICS).slice(0,11);/* v398: الأساليب الجديدة مش بتتوزّع على الأندية القديمة (نفس التوزيع زي ما كان) */c.club.tac=k[Math.abs((c.club.name||'').split('').reduce((a,ch)=>a+ch.charCodeAt(0),0))%k.length];}return c.club.tac;}
function tacBlock(c,info,f){const me=myTac(c),op=f.oppTac||(f.oppTac=oppTac(info.opp.R,myTeamDef(c,info).R,c.si+c.season*31,info.opp));const T=TACTICS;
 const btns=`<div class="sub">الفريق بيغيّر أسلوبه حسب النتيجة والوقت</div>`;
 return`<div class="tacbox" id="preTac"><div><h4>خطتنا: ${esc(T[me].n)}</h4><div class="sub">${esc(T[me].d)}</div>${btns}</div><div><h4>خطة المنافس: ${esc(T[op].n)}</h4><div class="sub">${esc(T[op].d)}</div></div></div>`;}
function pickTxt(p){return p.st==='start'?(p.hot?'أساسي في التشكيلة — أهدافك الأخيرة كسبتك مكانك':'أساسي في التشكيلة'):p.st==='bench'?'احتياطي — هتنزل غالباً حوالي الدقيقة '+p.min+(p.gap>0?' · في زميل تقييمه أعلى منك بـ'+p.gap+(p.gl>0?'، وأهدافك بتقرّبك من التشكيلة':'، سجّل وصنع أهداف عشان تكسب مكانك'):''):'مش في القايمة — '+(p.why||'');}
function coachSetup(m,pk){App.subPlan={pk,done:false};if(pk.st!=='bench'||!m)return;const t=m.t[0],st=t.star;if(!st)return;const idx=t.pl.indexOf(st),rep=t.bench.find(b=>b.role===st.role)||t.bench[0];if(!rep)return;
 Object.assign(rep,{i:st.i,role:st.role,bx:st.bx,by:st.by,x:st.x,y:st.y,vx:0,vy:0,team:t,noSub:true});t.pl[idx]=rep;t.bench=t.bench.filter(x=>x!==rep);t.bench.push(st);m.all=[...t.pl,...m.t[1].pl];if(m.ball.owner===st)m.ball.owner=rep;if((m.walk==null?void 0:m.walk.own)===st)m.walk.own=rep;
 App.subPlan.hh=m.human;App.subPlan.rep=rep;App.subPlan.waiting=true;m.benchWaiting=true;m.human=null;m.ff=true;m.rec=[];Input.clear();m.banner={t:'إنت على الدكة',s:'متابعة سريعة ×٤ لحد قرار المدرب حوالي الدقيقة '+pk.min,life:12};}
function coachBenchTimeout(m,P){m.subQ=(m.subQ||[]).filter(q=>q.inp!==m.t[0].star);P.queued=false;P.done=true;P.unused=true;m.benchWaiting=false;m.ff=true;m.banner={t:'المدرب قرر ما ينزّلكش',s:'فات وقت الدخول المناسب — مفيش مشاركة محسوبة ليك',life:7};return false;}
function coachEnter(m,P){if(m.half<2)return;if(m.minute()>=85){coachBenchTimeout(m,P);return;}if(P.queued||m.minute()<P.pk.min)return;P.queued=true;m.ff=false;m.banner={t:'المدرب بيناديك',s:'هتنزل عند أول توقف للعب',life:6};const t=m.t[0],st=t.star,rep=P.rep;
 const ok=m.queueSub(t,rep,st,()=>{P.waiting=false;P.done=false;P.inMin=m.minute();P.perf=1;m.benchWaiting=false;m.ff=false;m.human=P.hh;if(m.human){m.human.ctrl=st;m.human.charge=m.human.crossCharge=-1;}Input.clear();m.rec=[];m.subNotice=m.banner={t:'نزلت الملعب!',s:'الدقيقة '+P.inMin+' · النتيجة '+m.score[0]+'-'+m.score[1],life:5};},()=>m.minute()<85||coachBenchTimeout(m,P));
 if(!ok){P.queued=false;m.banner={t:'لسه على الدكة',s:'المدرب مستني فرصة للتبديل',life:3};}}
function coachOff(m,P,st,inp,why){if(P.pendingOut)return;P.pendingOut=true;m.banner={t:'المدرب بيجهز تبديلك',s:'هتخرج عند توقف اللعب',life:3};m.queueSub(st.team,st,inp,()=>{P.done=true;P.outAt=m.minute();P.pendingOut=false;m.subNotice=m.banner={t:'المدرب طلّعك',s:why,life:5};if(m.human&&m.human.lock){m.human=null;m.ff=true;}Input.clear();});}
function ambSay(type){const vt=Voice.on?Voice.ambient(type):null;Comm.over=vt==null?null:vt;Comm.say(type);}/* v213: تعليق الأجواء بقى بصوت كمان (بسقف 11 ث بين كل مقطعين) */
function commTick(m,dt){if(m.paused||m.phase!=='play'||(!App.settings.ctext&&!Voice.on))return;const b=m.ball,owner=b.owner;if(owner){const team=owner.team.idx;if(m.cLastTeam!=null&&team!==m.cLastTeam&&owner.vx*owner.team.dir>2.5&&Math.abs(m.attG(owner.team)[0]-owner.x)>50)ambSay('counter');m.cLastTeam=team;}
 m.cT=(m.cT||0)+dt;if(m.cT<(m.cNext||5.5)||Voice.cur)return;m.cT=0;m.cNext=R(5,8);const t=m.t[0],ax=t.dir===1?b.x:L-b.x,mn=m.minute();if(mn>=84&&Math.abs(m.score[0]-m.score[1])<=1&&!m.prs){m.prs=1;ambSay('pressure');return;}if(owner&&hyp(m.attG(owner.team)[0]-b.x,CY-b.y)<22)ambSay('chance');else if(Math.random()<.55)ambSay(ax>70?'build_att':ax<35?'build_def':'build_mid');}
function coachTick(m){const P=App.subPlan;if(!P||P.done||!m||m.phase==='end'||m.subPause>0)return;if(P.waiting){coachEnter(m,P);return;}if(m.phase!=='play'||P.pendingOut)return;const t=m.t[0],st=t.star;if(!st||st.off||!t.pl.includes(st))return;
 if(!P.perf&&!App.quick&&m.minute()>=(P.pchk||(P.pchk=RI(60,72)))){P.perf=1;const lr=m.liveR(st),c=App.c;if(t.bench.length&&t.subs<5&&(lr<5.6&&c.coach<62||st.stam<28)){coachOff(m,P,st,t.bench.find(b=>b.role===st.role)||t.bench[0],st.stam<28?'خلصت لياقتك':'تقييمك '+Math.max(4,lr).toFixed(1));return;}}
 if(P.pk.st==='start'&&P.pk.weak&&m.minute()>=(P.chk||(P.chk=RI(64,78)))){P.done=true;if(rate(st.stats,Math.sign(m.score[0]-m.score[1]))<6.5&&t.subs<5&&t.bench.length){P.done=false;coachOff(m,P,st,t.bench.find(b=>b.role===st.role)||t.bench[0],'تقييمك لحد دلوقتي ضعيف');}}}
/* ---------- prematch ---------- */
/* شرح اللياقة (25 نوفمبر): نص بس، الأرقام نفس قواعد اللعب الفعلية */
function fitHelp(){let o=$('fitHelp');if(o)o.remove();o=document.createElement('div');o.id='fitHelp';o.setAttribute('style','position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px');
 o.innerHTML='<div class="instbox" style="max-width:440px;max-height:90vh;overflow:auto;background:#10201a;color:#fff;border-radius:12px;padding:14px"><h4 style="margin:0 0 8px">إزاي اللياقة شغالة؟</h4><ul style="margin:0;padding-inline-start:18px;line-height:1.7;font-size:14px"><li>كل ماتش بيخصم من لياقتك على حسب الدقايق اللي لعبتها وتعبك في آخره (ماتش كامل حوالي 22%).</li><li>بين الماتشات بترجع لك 16% (24% لو معاك فيلا). لو ماتلعبش الماتش بترجع أكتر.</li><li>تحت 40% المدرب ممكن يقعّدك على الدكة وخطر الإصابة بيزيد.</li><li>تحت 10% بتغيب عن الماتش بإصابة إجهاد.</li><li>فيديو الإعلان بيرجّع لياقتك 100%.</li></ul><button class="btn sm" id="fitHelpX" style="margin-top:10px">تمام</button></div>';
 document.body.appendChild(o);const x=()=>o.remove();$('fitHelpX').onclick=x;o.onclick=e=>{if(e.target===o)x();};}
function fitnessExhausted(c){return !!c&&Number(c.energy)<10;}
function adWhy(){try{const w=Ads.why;if(w&&window.__errBar)window.__errBar('ad '+w);}catch(e){}}
async function fitnessRecover(refresh){const c=App.c;if(!c||fitnessRecover.busy)return;fitnessRecover.busy=true;const fb=$('fitnessAd'),ft=fb?fb.textContent:'';if(fb){fb.disabled=true;fb.textContent='بيحمّل الإعلان…';}try{const r=await Ads.reward();if(fb&&fb.isConnected){fb.disabled=false;fb.textContent=(r==='ok')?ft:'🎬 جرّب الإعلان تاني';}if(r==='na')adWhy();if(r==='ok'){c.energy=100;c.enAd=true;store();toast('لياقتك رجعت 100%');refresh();}else toast(r==='cancel'?'كمّل الإعلان للآخر عشان ترجع اللياقة':'مفيش إعلان متاح دلوقتي. تقدر تريح وتتخطى الماتش مجاناً');}finally{fitnessRecover.busy=false;}}
function openPre(){try{window.preLoadFix&&window.preLoadFix();}catch(e){}const c=App.c,f=c.sched[c.si];if(!f)return seasonEnd();
 if(f.press&&!f.pressDone&&c.inj<=0&&!c.susp){f.pressDone=true;store();openPress('pre',openPre);return;}
 const info=fixInfo(c,f);const me=myTeamDef(c,info);const pk=coachPick(c,f,info);
 $('preT').textContent=info.comp+' · '+info.label;$('preS').textContent=info.big?'ماتش كبير — كل العيون عليك':'لابس رقم '+c.num+' · '+POS[c.pos].n;
 $('preVs').innerHTML=`<div>${crestHTML(me)}<div class="tname">${esc(me.name)}</div><div class="sub" style="text-align:center">تقييم ${me.R}</div></div><div class="vsx">VS</div><div>${crestHTML(info.opp)}<div class="tname">${esc(info.opp.name)}</div><div class="sub" style="text-align:center">تقييم ${info.opp.R}</div></div>`;
 c.wx=c.wx&&c.wx.si===c.si?c.wx:{si:c.si,rain:Math.random()<.2};
 $('preInfo').innerHTML=`<span class="pill">لياقة ${c.energy}%</span><span class="pill">ثقة المدرب ${c.coach}%</span><span class="pill">${c.wx.rain?'مطر — الكورة أسرع والأرض بتزحلق':'جو صافي'}</span><span class="pill ${pk.st==='start'?'':'warn'}">المدرب: ${esc(pickTxt(pk))}</span>${c.inj>0?'<span class="pill warn">مصاب — هتتفرج من المدرجات</span>':c.susp>0?'<span class="pill warn">موقوف — هتتفرج من المدرجات</span>':''}${c.energy<40?'<span class="pill warn">لياقتك قليلة</span>':''}`;
 {const M=controlMode(),LK=btnLookGet(),OF=offsideGet();const SEG=`<span class="lbl">التحكم</span><div class="segmini" id="preCtl"><button class="${M===1?'on':''}" data-ctl="1">لاعبي بس</button><button class="${M===2?'on':''}" data-ctl="2">الفريق كله</button></div><span class="segdiv"></span><span class="lbl">شكل الزراير</span><div class="segmini" id="preLook"><button class="${LK==='1'?'on':''}" data-look="1">قديم</button><button class="${LK==='2'?'on':''}" data-look="2">جديد</button></div><span class="segdiv"></span><span class="lbl">التسلل</span><div class="segmini" id="preOff"><button class="${OF==='1'?'on':''}" data-off="1">شغال</button><button class="${OF==='2'?'on':''}" data-off="2">مقفول</button></div>`;
  $('preSeg').innerHTML=SEG;
  $('preCtl').querySelectorAll('[data-ctl]').forEach(b=>b.onclick=()=>{App.settings.cmode=+b.dataset.ctl;store();openPre();});
  $('preLook').querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{btnLookSet(b.dataset.look);applyBtnLook();openPre();});
  $('preOff').querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{offsideSet(b.dataset.off);applyOffside();openPre();});}
 {const pp=$('prePlan'),T=TACTICS,mt=myTac(c);pp.innerHTML='<div class="plantxt" id="preRow"><b>خطتنا: '+esc(T[mt].n)+'</b><br>'+esc(T[mt].d)+'</div>';$('preCoach').innerHTML='';}
 {const old=$('preInst');if(old)old.remove();if(!(c.inj>0||c.susp>0||pk.st==='out')){const I=coachInst(c,f);$('preCoach').insertAdjacentHTML('beforeend',`<div class="instbox" id="preInst"><h4>تعليمات المدرب ليك في الماتش ده</h4>${I.map(x=>`<div>• ${esc(instTxt(x))}</div>`).join('')}<div class="sub">لو ماسمعتش الكلام، ممكن تقعد على الدكة الماتش الجاي.</div></div>`);}}
 /* (ads) علاج أسرع بإعلان بمكافأة: الغياب يقل ماتش واحد، مرة واحدة لكل إصابة */
 {const oldA=$('preAdInj');if(oldA)oldA.remove();if(c.inj>0&&!c.injAd){const D=document.createElement('div');D.id='preAdInj';D.className='instbox';D.innerHTML=`<button class="btn sm gold" id="preAdInjB">🎬 إعلان قصير ← علاج أسرع (الغياب يقل ماتش)</button>`;(($('preAd')||$('preRow'))).insertAdjacentElement('beforeend',D);$('preAdInjB').onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='بيحمّل الإعلان…';const r=await Ads.reward();
  if(r==='ok'){c.inj=Math.max(0,c.inj-1);c.injAd=true;store();toast(c.inj>0?'العلاج مشي كويس — فاضل '+c.inj+' ماتش':'رجعت جاهز! تقدر تلعب');openPre();return;}
  b.disabled=false;b.textContent='🎬 إعلان قصير ← علاج أسرع (الغياب يقل ماتش)';toast(r==='cancel'?'لازم تكمّل الإعلان للآخر عشان العلاج يحسب':'مفيش إعلان متاح دلوقتي، جرّب كمان شوية');if(r==='na')adWhy();};}}
 try{Ads.warm&&Ads.warm();}catch(e){}/* (v154) تسخين الإعلانات من أول شاشة ما قبل ماتش — مش من فتح اللعبة */
 /* (v357) إحماء مركّز بإعلان: +10% تسجيل في الماتش ده، مرة لكل ماتش، بتشتغل من غير مدرب */
 {const oldW=$('preWarm');if(oldW)oldW.remove();const willPlay=!(c.inj>0||c.susp>0||pk.st==='out')&&!fitnessExhausted(c);
  if(willPlay){const wd=c.warm===c.si;const D=document.createElement('div');D.id='preWarm';D.className='instbox';
   D.innerHTML=wd?`<div style="font-size:13px">🔥 الإحماء جاهز — تركيزك عالي (+10% تسجيل في الماتش ده)</div>`
    :`<button class="btn sm gold" id="preWarmB">🎬 إعلان قصير ← إحماء مركّز (+10% تسجيل في الماتش ده)</button>`;
   (($('preAd')||$('preRow'))).insertAdjacentElement('beforeend',D);
   const wb=$('preWarmB');if(wb)wb.onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='بيحمّل الإعلان…';const r=await Ads.reward();
    if(r==='ok'){c.warm=c.si;store();toast('إحماء تمام — +10% تسجيل في الماتش ده 🔥');openPre();return;}
    b.disabled=false;b.textContent='🎬 إعلان قصير ← إحماء مركّز (+10% تسجيل في الماتش ده)';toast(r==='cancel'?'لازم تكمّل الإعلان للآخر':'مفيش إعلان متاح دلوقتي، جرّب كمان شوية');};}}
 const tired=fitnessExhausted(c);const oldFit=$('preFitness');if(oldFit)oldFit.remove();if(tired){const el=document.createElement('div');el.id='preFitness';el.className='instbox';el.innerHTML='<h4>إصابة إجهاد: لياقتك أقل من 10%، مش هتقدر تلعب</h4><p>شاهد إعلان بمكافأة لترجع لياقتك 100%، أو ريّح الماتش ده مجاناً. إصابات الالتحام ليها علاجها ومدة غيابها.</p><button class="btn gold" id="fitnessAd">إعلان بمكافأة ← لياقة 100%</button>';el.style.cssText='max-width:none;width:100%;padding:8px 14px;display:flex;align-items:center;gap:12px';el.querySelector('p').style.cssText='margin:0;font-size:12px';el.querySelector('h4').style.cssText='font-size:12px;margin:0';el.querySelector('button').style.cssText='order:-1;flex-shrink:0;font-size:13px;padding:10px 14px';$('preRow').replaceChildren(el);$('fitnessAd').onclick=()=>fitnessRecover(openPre);}const outP=tired||c.inj>0||c.susp>0||pk.st==='out';$('preGo').classList.toggle('hidden',outP);$('preGo').textContent=pk.st==='bench'?'العب (من الدكة)':'العب الماتش';$('preSim').textContent=tired?'راحة مجانية (مش هتلعب)':outP?'تابع النتيجة':(Ads.ready?'🎬 تخطّى الماتش (إعلان · مش هتلعب)':'تخطّى الماتش (مش هتلعب)');
 $('preBack').onclick=()=>show('hub');$('preGo').onclick=()=>startFix(false);$('preSim').onclick=async()=>{const out=$('preGo').classList.contains('hidden');if(out||!Ads.ready)return startFix(true);const b=$('preSim');b.disabled=true;const t0=b.textContent;b.textContent='بيحمّل الإعلان…';const r=await Ads.reward();b.disabled=false;b.textContent=t0;if(r==='cancel'){toast('لازم تكمّل الإعلان للآخر عشان تتخطى الماتش');return;}if(r==='na')toast('مفيش إعلان متاح دلوقتي، اتخطّى المرة دي ببلاش');startFix(true);};App.quick=false;show('pre');}
function startFix(sim){const c=App.c,f=c.sched[c.si],info=fixInfo(c,f);const home=Object.assign(myTeamDef(c,info),{tac:myTac(c)},tacCP({cc:c.club.cc||c.path.home}),{form:coachForm(c,info)});/* (v417r) تشكيل المدرب */const away=Object.assign({},info.opp,tacCP(info.opp),{tac:f.oppTac||oppTac(info.opp.R,home.R,c.si,info.opp),sq:info.nat?null:getSquad(c,Object.assign({cc:curTier(c).country},info.opp)),R:sim?info.opp.R:oppMatchR(c,info.opp.R),nm:info.opp.nm||(info.opp.cc?CBY[info.opp.cc].nm:CBY[curTier(c).country].nm)});
 const pk=coachPick(c,f,info);const absent=fitnessExhausted(c)||c.inj>0||c.susp>0||pk.st==='out';if(sim||absent)return simFix(info,home,away,true,pk,!absent);
 const boost=clamp((typeof coachPct==='function'?coachPct(c):0)+(c.warm===c.si?.10:0),0,.30);/* (v357) مدرب التسجيل + الإحماء: سقف +30% */
 const cm=controlMode();window.__MN_MODE='career';beginMatch(new Match({home,away,human:{lock:cm===1},rookie:c.season===1,boost,halfLen:App.settings.halfLen,intro:!!App.settings.intro,comp:info.comp+' · '+info.label,weather:c.wx&&c.wx.rain?'rain':'clear',needWin:koNeed(c,f,info).needWin,aggOff:koNeed(c,f,info).aggOff,onEvent:matchEvent,onEnd:r=>{const P=App.subPlan;if(P&&P.waiting)r.star=null;if(r.star)r.star.min=P&&P.inMin!=null?Math.max(0,(P.outAt||90)-P.inMin):P&&P.outAt?P.outAt:(r.et?120:90);App.subPlan=null;finishFix(r,false);}}),info,home,away);coachSetup(App.match,pk);}
// قوة الخصم في الماتش: مستوى الخصم الحقيقي، بس عمره ما يبقى أضعف بكتير من لاعبك (عشان البداية ماتبقاش سهلة) + الصعوبة
// قوة الخصم في الماتش بتبقى تقييمه الحقيقي؛ الصعوبة بتأثر على قرار المنافس ورد فعله بس (core.js)، مفيش تضخيم خفي
function oppMatchR(c,R0){return Math.round(R0);}
function simFix(info,home,away,absent,pk,skipped){const c=App.c;App._skipped=!!skipped;const s=simScore(home.R+(absent?-2:(ovr(c)-home.R)*.12),away.R);
 const st=newStats();const mins=absent?0:pk&&pk.st==='bench'?90-pk.min:pk&&pk.weak&&Math.random()<.4?RI(62,80):90;const fr=mins/90;st.min=mins;if(!absent){st.p=Math.round(RI(10,28)*fr);const share=(c.pos==='ST'?.38:c.pos==='RW'||c.pos==='LW'?.27:c.pos==='CAM'?.2:.1)*fr;for(let i=0;i<s[0];i++){const r=Math.random();if(r<share*(ovr(c)/home.R))st.g++;else if(r<share*2.1)st.a++;}st.sh=st.g+RI(0,3);st.sot=st.g+RI(0,1);st.pc=Math.round(st.p*R(.7,.9));st.pf=st.p-st.pc;st.tk=RI(0,2);st.lost=RI(1,5);if(Math.random()<.1)st.yc=1;}
 const ev=[];for(let i=0;i<s[0];i++)ev.push({type:'goal',team:0,min:RI(1,90),name:i<st.g?c.name:simScorer(home,true),star:i<st.g});for(let i=0;i<s[1];i++)ev.push({type:'goal',team:1,min:RI(1,90),name:simScorer(away,false)});ev.sort((a,b)=>a.min-b.min);
 finishFix({score:s,events:ev,star:absent?null:Object.assign(st,{stam:60}),inj:false,poss:50,shots:[RI(5,14),RI(5,14)]},true,absent);App._skipped=false;}
// هداف من تشكيلة النادي الحقيقية (المهاجمين أكتر)
function simScorer(club,mine){try{const c=App.c;let S=null;if(club&&(!(club.name||'').startsWith('منتخب')||(typeof REALIDX!=='undefined'&&REALIDX[club.name])))S=squadDef(c,club);if(S&&S.length){const W={FW:5,MF:2.4,DF:.7,GK:0};const pool=S.filter(p=>!(mine&&p.n===c.name));let tot=0;for(const p of pool)tot+=(W[p.r]||1)*(p.ov||60);let x=Math.random()*tot;for(const p of pool){x-=(W[p.r]||1)*(p.ov||60);if(x<=0)return p.n;}return pool[0].n;}}catch(e){}return mine?'زميلك':(club&&club.short?'لاعب '+club.short:'المنافس');}
// أسماء الهدافين تحت كل فريق (وكروت الطرد)
function scorersHTML(evs){const col=t=>{const L=(evs||[]).filter(e=>e.team===t&&(e.type==='goal'||e.card==='red'||e.type==='red')).sort((a,b)=>a.min-b.min).map(e=>e.type==='goal'?`<div class="sc"><b>${e.min}'</b> ⚽ ${esc(e.name||'')}${e.pen?' <i>(جزاء)</i>':''}</div>`:`<div class="sc red"><b>${e.min}'</b> 🟥 ${esc(e.name||'')}</div>`);return L.join('');};
 const a=col(0),b=col(1);if(!a&&!b)return'<div class="sub" style="text-align:center">مافيش أهداف</div>';return`<div class="scorers"><div>${a}</div><div>${b}</div></div>`;}
function koWinner(ga,gb,Ra,Rb){if(ga!==gb)return ga>gb;return Math.random()<.5+(Ra-Rb)/60;}
/* v214: لو الماتش اتلعب فيه ترجيح، الفايز من الترجيح؛ غير كده نفس koWinner (المحاكاة) */
function koRes(ga,gb,Ra,Rb){const P=App._pso;if(P&&P[0]!==P[1])return P[0]>P[1];return koWinner(ga,gb,Ra,Rb);}
/* v214: الماتشات اللي لازم فيها فايز (كأس، قاري إقصائي، دولي إقصائي): بتتلعب وقت إضافي وترجيح لو اتعادلت (الماتش التاني في الدور ذهاب وإياب بيحسب المجموع) */
function koNeed(c,f,info){if(f.t==='C')return{needWin:true};if(f.t==='K'&&f.st==='ko'){if(f.legs===2&&f.leg===1)return{};if(f.legs===2&&f.leg===2&&c.cont&&c.cont.leg1)return{needWin:true,aggOff:[c.cont.leg1[0],c.cont.leg1[1]]};if(f.legs!==2)return{needWin:true};return{};}if(f.t==='N'&&f.kind==='T'&&info&&info.ko)return{needWin:true};return{};}
function finishFix(r,simmed,absent){const c=App.c,f=c.sched[c.si],info=fixInfo(c,f);App.match=null;Comm.stop();Stadium.stop();SFX.crowd(.03,.5);SFX.rain(false);
 const s=r.star;const res=Math.sign(r.score[0]-r.score[1]);let rt=null;if(s){rt=rate(s,res);if(simmed)rt=clamp(Math.round((rt-.25+R(-.3,.3))*10)/10,4,9.4);const mn=s.min===undefined?90:s.min;if(mn<45&&!(s.g>0||s.a>0))rt=clamp(Math.round((6.3+(rt-6.3)*.75)*10)/10,4,9.5);c.form=(c.form||[]).concat([rt]).slice(-4);c.gaH=(c.gaH||[]).concat([[s.g||0,s.a||0]]).slice(-4);c.ss.min=(c.ss.min||0)+mn;if(f.t==='L'){wInit(c);c.ssL.min=(c.ssL.min||0)+mn;}}
 const news=[];let pressKind=null;let koWon=null;if(App._skipped)news.push('اتخطّيت الماتش ده — ما لعبتش ومفيش أي أرقام ليك فيه');if(f.pick){if(f.pick.st==='bench'){if(s)news.push('نزلت بديل في الدقيقة '+(90-(s.min||0)));else if(!App._skipped)news.push('فضلت على الدكة لحد نهاية الماتش — ما شاركتش');}else if(f.pick.st==='out'&&!c.inj&&!c.susp){news.push('ماكنتش في القايمة: '+(f.pick.why||''));c.coach=clamp(c.coach+2,0,100);}else if(s&&s.min<90&&f.pick.st==='start')news.push('المدرب طلّعك في الدقيقة '+s.min);}
 if(f.t==='L'){const lg=c.league;wInit(c);applyResult(lg,0,info.oi,r.score[0],r.score[1]);const evG=t=>(!(r.events||[]).some(e=>e.type==='goal')&&r.score[0]+r.score[1]>0)?undefined:(r.events||[]).filter(e=>e.type==='goal'&&e.team===t&&!e.og).map(e=>e.name);creditTeam(c,0,r.score[0],s?s.g:0,evG(0));creditTeam(c,info.oi,r.score[1],0,evG(1));lg.res=[[0,info.oi,r.score[0],r.score[1]]];for(const p of lg.rounds[f.md]){if(p[0]===0||p[1]===0)continue;const sc=simScore(lg.teams[p[0]].R,lg.teams[p[1]].R);applyResult(lg,p[0],p[1],sc[0],sc[1]);creditTeam(c,p[0],sc[0]);creditTeam(c,p[1],sc[1]);lg.res.push([p[0],p[1],sc[0],sc[1]]);}lg.md++;
  const W=c.world;W.streak=res>0?Math.max(1,(W.streak||0)+1):res<0?Math.min(-1,(W.streak||0)-1):0;if(W.streak===3||W.streak===5)addNews(c,'me',c.club.name+' يحقق '+W.streak+' انتصارات متتالية');if(W.streak===-3)addNews(c,'me','أزمة في '+c.club.name+' بعد 3 هزايم ورا بعض… والضغط على اللاعيبة');leagueNews(c);}
 App._pso=r.pso||null;try{koWon=compAfter(c,f,info,r.score,news,s);}finally{App._pso=null;}if(r.et)news.push('اتلعب وقت إضافي'+(r.pso?' وبعده ضربات ترجيح '+r.pso[0]+'-'+r.pso[1]:''));
 try{if(typeof phoneAfterMatch==='function')phoneAfterMatch(c,{f,avg:c.ss.apps?c.ss.rs/c.ss.apps:6.6});}catch(e){}
 f.res={opp:info.opp.name,sc:r.score[0]+'-'+r.score[1]+(r.pso?' (ترجيح '+r.pso[0]+'-'+r.pso[1]+')':''),label:info.label,rt:rt};
 // player
 const sp=0;
 const win=res>0;const bonus=Math.round(c.contract.wage*(win?.25:0)+(s?s.g*c.contract.wage*.15:0));const earn=c.contract.wage+c.sponsor+bonus;c.money+=earn;
 /* (ads) مضاعفة مكافأة الفوز بإعلان: المبلغ المستحق للمضاعفة بيتحفظ للماتش ده بس، والمكافأة بتتضاف مرة واحدة */ c.bonusDue=win&&bonus>0?bonus:0;c.bonusAd=false;
 const folG=rt?Math.round((Math.max(0,rt-6)*35+(s.g*90)+(win?40:0))*(1+c.path.tier*.7)*(f.t!=='L'?1.6:1)+c.followers*.004*Math.max(0,rt-6.5)):Math.round(c.followers*.002);c.followers+=folG;
 /* Legacy morale is retained in saves, no longer used. */c.fans=clamp(c.fans+(rt?Math.round((rt-6.6)*2):0)+(win?1:res<0?-1:0),0,100);c.coach=clamp(c.coach+(rt?Math.round((rt-6.5)*3):0),0,100);
 // اللياقة: الماتش بيصرف لياقة على قد الدقايق والمجهود، والراحة بين الماتشات بترجّع جزء
 {const mn=s?(s.min===undefined?90:s.min):0,endSt=s&&s.stam!=null?s.stam:100;const drain=s?Math.round(mn/90*22+(100-endSt)*.14):0;const rec=(c.owned.includes('villa')?24:16)+(s?0:12);
  c.enBefore=c.energy;c.energy=clamp(Math.round(c.energy-drain+rec),0,100);c.enDrain=drain;c.enRec=rec;c.enAd=false;c.adN=(c.adN||0)+1;
  }
 if(absent&&c.susp>0)c.susp--;else if(c.inj>0){c.inj--;if(c.inj===0){const IT=INJ_T[c.injT];mail(c,'medical','الجهاز الطبي','رجعت جاهز!','الأشعة الأخيرة سليمة'+(IT?' بعد '+IT.n:'')+'. تقدر ترجع للتمرين والماتشات.');c.injT=null;}}
 if(r.inj){c.inj=RI(1,4);c.injAd=false;const IT=injType(c.inj);c.injT=IT.k;mail(c,'medical','الجهاز الطبي','إصابة — '+IT.n,(r.fatigue?'لعبت وإنت مرهق ولياقتك قليلة، والعضلة ما استحملتش. ':'')+IT.d+' هتغيب '+c.inj+' ماتش تقريباً. ركّز في العلاج.');news.push('إصابة ('+IT.n+') — غايب '+c.inj+' ماتش');addNews(c,'me',c.name+' يتعرض لإصابة ('+IT.n+') ويغيب '+c.inj+' ماتش');/* Legacy morale is retained in saves, no longer used. */}
 if(s&&f.t!=='N'){wInit(c);const g0=c.tot.g;c.ss.apps++;c.ss.g+=s.g;c.ss.a+=s.a;c.ss.rs+=rt;c.ss.yc+=s.yc;c.tot.apps++;c.tot.g+=s.g;c.tot.a+=s.a;
  c.ss.sh+=s.sh||0;c.ss.sot+=s.sot||0;c.ss.p+=s.p||0;c.ss.pc+=s.pc||0;c.ss.tk+=s.tk||0;c.ss.rc+=s.rc||0;c.tot.yc+=s.yc||0;c.tot.rc+=s.rc||0;
  if(f.t==='L'){const L=c.ssL;/* (23 نوفمبر) أرقام الدوري بس لجائزة أفضل لاعب في الدوري */L.apps++;L.g+=s.g;L.a+=s.a;L.rs+=rt;L.yc+=s.yc;L.sh+=s.sh||0;L.sot+=s.sot||0;L.p+=s.p||0;L.pc+=s.pc||0;L.tk+=s.tk||0;L.rc+=s.rc||0;if(rt>=8)L.motm++;}
  if(rt>=8){c.ss.motm++;c.tot.motm++;news.push('أحسن لاعب في الماتش!');addNews(c,'me',lastName(c.name)+' نجم ماتش '+c.club.short+' ضد '+info.opp.name+' بتقييم '+rt.toFixed(1),rt>=9);}
  else if(rt<=5.4)addNews(c,'me','انتقادات لـ'+c.name+' بعد أداء باهت ضد '+info.opp.name+' (تقييم '+rt.toFixed(1)+')');
  for(const ms of [1,10,25,50,100,150,200,300,400])if(g0<ms&&c.tot.g>=ms)addNews(c,'me',ms===1?c.name+' يسجل أول أهدافه كمحترف!':c.name+' يوصل للهدف رقم '+ms+' في مسيرته',ms>=50);}
 if(s&&!simmed&&f.inst&&(s.min===undefined?90:s.min)>=25){const mins=s.min===undefined?90:s.min;let ok=0,bad=[];for(const x of f.inst){const p=instProg(x,s,mins);if(p[2])ok++;else bad.push(instTxt(x));}
  c.coach=clamp(c.coach+ok*3-bad.length*6,0,100);if(!bad.length){news.push('نفّذت تعليمات المدرب بالظبط — ثقته فيك زادت');}
  else{news.push('ماسمعتش كلام المدرب: '+bad.join('، '));/* Legacy morale is retained in saves, no longer used. */if(!(c.punish>0)&&Math.random()<(bad.length>1?.6:.3)+(c.coach<45?.2:0)&&!info.nat){c.punish=1;mail(c,'coach','المدرب','ماسمعتش الكلام','قلتلك قبل الماتش: '+bad.join('، ')+'. ومعملتش كده. هتبدأ على الدكة الماتش الجاي، يمكن تفهم إن التعليمات مش اختيارية.');addNews(c,'me','المدرب يستبعد '+c.name+' من التشكيلة الأساسية بعد عدم التزامه بالتعليمات');news.push('المدرب قرر يقعدك دكة الماتش الجاي');}}}
 if(s&&s.rc){const fine=Math.round(c.contract.wage*.6);c.money-=fine;c.inj=Math.max(c.inj,0);if(typeof fifaFine==='function')fifaFine(c,fine);
  /* (v357) قواعد الإيقاف حسب شدة الطرد: بإنذارين ماتش، مباشر ماتشين، عنف زيادة 3 — وفيه تظلم في ركن الفيفا */
  const re=(r.events||[]).filter(e=>e.card==='red'&&e.name===c.name).pop();const sev=re&&re.sev!=null?re.sev:.6;const ban=sev<=.4?1:sev>=.85?3:2;c.susp=Math.max(c.susp||0,ban);
  if(typeof fifaCase==='function')fifaCase(c,'red',sev,'طرد في ماتش '+info.opp.name+' — إيقاف '+ban+' ماتش');
  mail(c,'club','إدارة النادي','غرامة الطرد','الطرد ده كلّف الفريق كتير. اتخصم منك '+money(fine)+'. والإيقاف '+ban+' ماتش. لو شايف إن القرار ظالم، تقدر تتظلم في ركن الفيفا.');
  c.coach=clamp(c.coach-8,0,100);news.push('كارت أحمر — غرامة '+money(fine)+' وإيقاف '+ban+' ماتش');addNews(c,'me','طرد '+c.name+' في ماتش '+info.opp.name+'… وغرامة من النادي وإيقاف '+ban+' ماتش');}
 if(typeof fifaAfterMatch==='function')fifaAfterMatch(c,{s,info,news,r});
 if(f&&f.t==='L'&&typeof coachAfterMatch==='function')coachAfterMatch(c);
 if(s&&s.g>=3){news.push('هاتريك!!');addNews(c,'me','هاتريك لـ'+c.name+'! '+s.g+' أهداف في شباك '+info.opp.name,true);c.followers+=Math.round(1500*(1+c.path.tier));mail(c,'media','الصحافة','الكل بيتكلم عن الهاتريك','صورتك على الصفحة الأولى في كل الجرايد النهارده.');}
 // social reactions
 if(rt){const k=rt>=8?'great':rt>=6.7?'good':'bad';for(let i=0;i<2;i++)feedPost(c,pick(FAN_NAMES),pick(POSTS[k]).split('{p}').join(lastName(c.name)));if(s.g)feedPost(c,pick(FAN_NAMES),pick(POSTS.goal).split('{p}').join(lastName(c.name)));}
 feedPost(c,'@'+shortOf(c.club.name).replace(/\s/g,'')+'_fans',pick(win?POSTS.win:res<0?POSTS.loss:POSTS.draw));
 // national call-up
 const avg=c.ss.apps?c.ss.rs/c.ss.apps:0;
 if(!c.intl.called&&ovr(c)>=natReq(c)&&avg>=6.8&&c.ss.apps>=4){c.intl.called=true;news.push('استدعاء لمنتخب '+CBY[c.nat].n+'!');addNews(c,'me','رسمياً: '+c.name+' في قايمة منتخب '+CBY[c.nat].n,true);mail(c,'national','اتحاد الكورة','استدعاء رسمي للمنتخب!','مدرب منتخب '+CBY[c.nat].n+' اختارك في القايمة. ده شرف كبير، ورّينا مستواك.');/* Legacy morale is retained in saves, no longer used. */c.followers+=2000;
  for(const md of [5,11]){const idx=c.sched.findIndex((x,i)=>i>c.si&&x.t==='L'&&x.md===md);if(idx>0){const bd=c.sched[idx].d,fr=c.ntc&&c.ntc.fr;/* v306: كان بيضيف ماتش منتخب من غير خصم ولا تاريخ، فشاشة المنتخب كانت بتضرب TypeError */c.sched.splice(idx+1,0,fr&&fr.length?{t:'N',kind:'f',n:c.sched.filter(x=>x.t==='N'&&x.kind==='f').length%fr.length,d:bd,press:true}:{t:'N',d:bd,press:true});}}}
 // sponsors
 const lv=[3000,25000,200000,2000000,15000000];if(c.spLevel<lv.length&&c.followers>=lv[c.spLevel]){const v=Math.round([300,1500,9000,40000,150000][c.spLevel]);mail(c,'sponsor',pick(['ماركة رياضية','شركة مشروبات','شركة اتصالات','ماركة ساعات']),'عرض رعاية','عندنا عرض رعاية ليك بـ '+money(v)+' كل أسبوع لمدة طويلة.',{k:'sponsor',v});c.spLevel++;news.push('عرض رعاية جديد في الرسايل');}
 // mid-season interest
 if(f.winter){const offs=windowOffers(c,c.path.tier,avg,true);if(offs.length){const of=offs[0];mail(c,'agent','وكيلك — كابتن سامح','الميركاتو الشتوي: عرض من '+of.club.name,of.club.name+' ('+of.tierName+') عايزك دلوقتي. دورك هناك: '+of.role+'. المرتب '+money(of.wage)+' في الأسبوع'+(of.fee?' ومستعدين يدفعوا '+money(of.fee)+' لناديك':'')+'. تحب نفتح التفاوض؟',{k:'offer',offer:of});addNews(c,'transfer','عاجل: '+of.club.name+' يقدّم عرض رسمي لضم '+c.name,true);news.push('عرض انتقال في الرسايل!');}}
 // كشافين بمهمة: حقق المطلوب في عدد ماتشات معيّن → عرض رسمي من النادي
 if(c.scout&&s&&f.t!=='N'){const S=c.scout;S.left--;S.g+=s.g||0;S.a+=s.a||0;S.rs+=rt||0;S.n++;const done=S.kind==='g'?S.g>=S.need:S.kind==='ga'?S.g+S.a>=S.need:S.n>=S.games&&S.rs/S.n>=S.need;
  if(done){const of=makeOfferW(c,S.tier,'الكشافين اقتنعوا');mail(c,'agent','وكيلك — كابتن سامح','الكشافين اقتنعوا! عرض من '+of.club.name,'نفّذت مهمة كشافين '+of.club.name+'. بعتوا عرض رسمي: '+money(of.wage)+' في الأسبوع'+(of.fee?' و'+money(of.fee)+' لناديك':'')+'. تحب نفتح التفاوض؟',{k:'offer',offer:of});addNews(c,'transfer','عاجل: '+of.club.name+' يقدّم عرض رسمي لضم '+c.name+' بعد تقارير الكشافين',true);news.push('الكشافين اقتنعوا — عرض انتقال في الرسايل!');c.scout=null;}
  else if(S.left<=0){addNews(c,'transfer','كشافين '+S.club+' رجعوا من غير ما يقتنعوا بـ'+c.name);news.push('مهمة الكشافين فشلت');c.scout=null;}}
 if(!c.scout&&f.t==='L'&&(f.md===Math.round(c.league.rounds.length*.25)||f.md===Math.round(c.league.rounds.length*.6))&&avg>=6.6&&c.ss.apps>=3&&c.path.tier<7){const tier=Math.min(7,c.path.tier+1);const{ti,cl}=clubFor(c,tier);const fw=['ST','RW','LW','CF'].includes(c.pos),mf=['AM','CM','DM'].includes(c.pos);const k=fw?'g':mf?'ga':'r';const games=5;const need=k==='g'?RI(3,4):k==='ga'?RI(3,5):+(7.1+Math.random()*.3).toFixed(1);
  c.scout={club:cl.name,tier,kind:k,need,games,left:games,g:0,a:0,rs:0,n:0};const task=k==='g'?'تسجّل '+need+' أهداف':k==='ga'?'توصل لـ'+need+' أهداف+أسيست':'متوسط تقييمك يبقى '+need+' أو أكتر';
  mail(c,'agent','وكيلك — كابتن سامح','كشافين من '+cl.name+' بيتابعوك','كشافين '+cl.name+' ('+ti.short+') هيتابعوك في الـ'+games+' ماتشات الجاية. المطلوب: '+task+'. لو عملتها، هيبعتوا عرض رسمي.');addNews(c,'transfer','كشافين من '+cl.name+' في المدرجات لمتابعة '+c.name);news.push('مهمة كشافين: '+task+' في '+games+' ماتشات');}
 // coach warning
 if(c.coach<25&&Math.random()<.5)mail(c,'coach','المدرب','لازم نتكلم','مستواك نازل وكلامك برّه مش عاجبني. لو فضلت كده هتقعد على الدكة.');
 if(rt&&!App._skipped){pressKind=win?'win':res<0?'loss':'draw';const st0=f.pick?f.pick.st:'start',mn=s.min===undefined?90:s.min;
  App.pressCtx={rt:rt.toFixed(1),g:s.g,a:s.a,sc:r.score[0]+'-'+r.score[1],ga:r.score[1],opp:info.opp.name,started:st0==='start',subIn:st0==='bench'&&mn<90,inMin:90-mn,subOut:st0==='start'&&mn<88,outMin:mn,prevBench:c.lastPickSt&&c.lastPickSt!=='start',offers:(c.inbox||[]).some(x=>x.action&&x.action.k==='offer'&&!x.read),motm:false};App.pressCtx.rt=+App.pressCtx.rt;}
 c.lastPickSt=f.pick?f.pick.st:'start';
 c.si++;skipInvalid(c);store();
 // post screen
 const hn=info.nat?{name:'منتخب '+CBY[c.nat].n,short:CBY[c.nat].n,kitArr:natKit(c.nat)}:c.club;
 $('poS').textContent=info.comp+' · '+info.label+(r.pso?' · ترجيح '+r.pso[0]+'-'+r.pso[1]:r.et?' · بعد وقت إضافي':'')+(App._skipped?' · ما لعبتش':simmed?' · محاكاة':'');
 $('poScore').innerHTML=`<div class="row" style="gap:18px">${crestHTML(hn)}<div class="big-score bs2"><span>${r.score[0]}</span><span>-</span><span>${r.score[1]}</span></div>${crestHTML(info.opp)}</div><div class="ttl" style="font-size:22px">${res>0?'فوز':res<0?'خسارة':'تعادل'}${koWon!==null?(koWon?' — اتأهلنا':' — خرجنا'):''}</div>${!simmed?`<div class="sub">استحواذ ${r.poss}% · تسديدات ${r.shots[0]}-${r.shots[1]}</div>`:''}${scorersHTML(r.events)}`;
 $('poStats').innerHTML=(s?`<div class="row" style="justify-content:space-between"><div><div class="sub">تقييمك</div><div class="rating" id="poRt">0.0</div></div><div style="text-align:left"><div class="sub">المكسب</div><div style="font-weight:800;font-size:16px">+${money(earn)}<br><span class="sub" style="font-size:11px">المرتب +${money(c.contract.wage)} · مكافأة +${money(bonus)} · رعاية +${money(c.sponsor||0)}</span><br>+${num(folG)} متابع</div></div></div><div class="xp"><i id="poXp"></i></div><div class="statg"><div><b>${s.g}</b><span>أهداف</span></div><div><b>${s.a}</b><span>أسيست</span></div><div><b>${s.sot}/${s.sh}</b><span>على المرمى</span></div><div><b>${s.pc}/${s.p}</b><span>تمريرات صحيحة</span></div><div><b>${s.tk}</b><span>افتكاك</span></div><div><b>${s.stam!==undefined?s.stam+'%':'—'}</b><span>اللياقة في الآخر</span></div></div>`:`<div class="ttl" style="font-size:20px">${absent?'اتفرجت من المدرجات':'ماشاركتش'}</div><div class="sub">+${money(earn)} مرتب<br><span style="font-size:11px">المرتب +${money(c.contract.wage)} · رعاية +${money(c.sponsor||0)}</span></div>`)+news.map(n=>`<div class="news">${esc(n)}</div>`).join('');
 if(rt){let v=0;const el=$('poRt');const iv=setInterval(()=>{v=Math.min(rt,v+rt/30);el.textContent=v.toFixed(1);if(v>=rt){clearInterval(iv);if(rt>=8){FX.confetti(120);flashDom();}}},30);setTimeout(()=>{const x=$('poXp');if(x)x.style.width=clamp((rt-4)/6*100,5,100)+'%';},100);}
 if(news.some(n=>n.includes('أبطال')||n.includes('استدعاء'))){setTimeout(()=>{FX.confetti(200);FX.fireworks(6);flashDom();},400);}
 $('poGo').onclick=()=>{const b=$('poGo');if(b.disabled)return;const next=()=>{if(c.si>=c.sched.length)seasonEnd();else show('hub');};const go=()=>{if(pressKind)openPress(pressKind,next);else next();};if(!Ads.due(c))return go();b.disabled=true;Ads.afterMatch(c).catch(()=>{}).then(()=>{b.disabled=false;go();});};
 enRow(c);
 const M=motmPick(c,r,info,hn,rt,res,s,simmed);if(App.pressCtx&&M&&M.me)App.pressCtx.motm=true;const seq=[];(App.troQ||[]).splice(0).forEach(t=>seq.push(d=>trophyFilm(t,d)));/* (23 نوفمبر — طلب عمر: بلياقة رجل الماتش المصمّمة بدل فيديو الحفل، مع مشاركة/حفظ) */if(M&&(M.me||+App.settings.films!==0))seq.push(d=>motmScene(M,c,info,rt,s,d));runSeq(seq,()=>{shotMapAdd(r);show('post');});}
function runSeq(list,done){let i=0;const nx=()=>{if(i<list.length){const f=list[i++];try{f(nx);}catch(e){console.warn(e);nx();}}else done();};nx();}
// رجل الماتش: أعلى تقييم في الماتش (من اللاعيبة كلها لو الماتش اتلعب، ومن الهدافين لو محاكاة)
function motmPick(c,r,info,hn,rt,res,s,simmed){const tk=[kitOf(hn),kitOf(info.opp)],tn=[hn.name,info.opp.name];const match=tn[0]+' '+r.score[0]+'-'+r.score[1]+' '+tn[1];let best=null;
 if(r.pl&&r.pl.length){for(const p of r.pl){const tr=Math.sign((r.score[p.ti]-r.score[1-p.ti]));let v=p.me&&rt?rt:rate(p.st,tr);v+=p.ti===(res>=0?0:1)?.05:0;if(!best||v>best.v)best={v,p};}if(best){const p=best.p;return{me:!!p.me,name:p.me?c.name:p.n,num:p.num,rt:Math.min(10,best.v),g:p.st.g||0,a:p.st.a||0,team:tn[p.ti],k:tk[p.ti],match};}}
 const gl={};for(const e of r.events||[])if(e.type==='goal'&&e.name&&e.name!=='هدف عكسي'){const key=e.team+'|'+e.name;gl[key]=(gl[key]||0)+1;}let cand=null;for(const key in gl){const[ti,n]=key.split('|');const v=6.9+gl[key]*.75+(Math.sign(r.score[+ti]-r.score[1-ti])>0?.4:0);if(!cand||v>cand.v)cand={v,ti:+ti,n,g:gl[key]};}
 if(s&&rt&&(!cand||rt>=cand.v))return{me:true,name:c.name,num:c.num,rt,g:s.g,a:s.a,team:tn[0],k:tk[0],match};
 if(!cand){const ti=res<0?1:0;cand={v:R(7.1,7.8),ti,n:simScorer(ti?info.opp:c.club,true),g:0};}return{me:false,name:cand.n,num:RI(2,23),rt:Math.round(cand.v*10)/10,g:cand.g,a:0,team:tn[cand.ti],k:tk[cand.ti],match};}
// لياقة اللاعب بعد الماتش + إعلان بمكافأة يرجّعها
function enRow(c){const el=document.createElement('div');el.className='enrow';const col=c.energy<40?'var(--red)':c.energy<70?'var(--gold,#F5C542)':'var(--acc)';
 el.innerHTML=`<div><div class="sub">لياقتك</div><div class="enbar"><i style="width:${c.energy}%;background:${col}"></i></div><b>${c.energy}%</b>${c.enDrain?`<div class="sub">الماتش صرف ${c.enDrain}% من لياقتك${c.enRec?` · والراحة رجّعت ${c.enRec}%`:''}</div>`:''}${c.energy<40?'<div class="sub" style="color:var(--red)">لياقتك قليلة: المدرب ممكن يقعدك، وخطر الإصابة أعلى</div>':''}</div>${c.energy<100&&!c.enAd?`<button class="btn sm gold" id="poAdEn">🎬 إعلان قصير ← لياقة 100%</button>`:''}${c.bonusDue>0&&!c.bonusAd?`<button class="btn sm gold" id="poAdBn">🎬 إعلان قصير ← ضاعف مكافأة الفوز (+${money(c.bonusDue)})</button>`:''}`;
 const ps=$('poStats');ps.insertBefore(el,ps.firstChild);
 {const bb=$('poAdBn');if(bb)bb.onclick=async()=>{bb.disabled=true;bb.textContent='بيحمّل الإعلان…';const r=await Ads.reward();
  if(r==='ok'){c.money+=c.bonusDue;c.bonusAd=true;store();toast('مكافأتك اتضاعفت! +'+money(c.bonusDue));el.remove();enRow(c);}
  else{bb.disabled=false;bb.textContent=`🎬 إعلان قصير ← ضاعف مكافأة الفوز (+${money(c.bonusDue)})`;toast(r==='cancel'?'لازم تكمّل الإعلان للآخر عشان تضاعف المكافأة':'مفيش إعلان متاح دلوقتي، جرّب كمان شوية');if(r==='na')adWhy();}};}
 const b=$('poAdEn');if(b)b.onclick=async()=>{b.disabled=true;b.textContent='بيحمّل الإعلان…';const r=await Ads.reward();
  if(r==='ok'){c.energy=100;c.enAd=true;store();toast('لياقتك رجعت '+c.energy+'%');el.remove();enRow(c);}
  else if(r==='cancel'){toast('لازم تكمّل الإعلان للآخر عشان تاخد اللياقة');b.disabled=false;b.textContent=`🎬 إعلان قصير ← لياقة 100%`;}
  else{toast('مفيش إعلان متاح دلوقتي، جرّب كمان شوية');adWhy();b.disabled=false;b.textContent=`🎬 إعلان قصير ← لياقة 100%`;}};}
function home_R(c,info){return info.nat?natR(c.nat):c.league.teams[0].R;}

/* ---------- offers / negotiation / signing ---------- */
function makeOffer(c,tier){const ti=tierInfo(c.path,tier);const used=new Set([c.club.name]);const cl=(!ti.domestic||tier>=3)?clubFor(c,tier).cl:genClubs(ti.country,1,ti.base,used,RI(0,15))[0];return{tier,abroad:ti.country,club:{name:cl.name,short:cl.short,kit:cl.kit,cc:ti.country},wage:Math.round(WAGE[tier]*R(.85,1.25)),years:RI(2,4),tierName:ti.name};}
/* (v383) التفاوض اتقصّر: كل خطوة نتيجة معروفة مقدماً، ومفيش طريق مسدود ومفيش سحب عرض بالحظ */
function openNegotiation(of,done){const c=App.c;const B=$('seOff');$('seT').textContent='مفاوضات مع '+of.club.name;$('seS').textContent=of.tierName;
 if(of.fee===undefined){of.fee=0;of.ask=0;of.role=of.role||'—';}
 const lv=(window.agentLv?window.agentLv(c):(+c.agent||0)),gap=Math.max(0,(of.ask||0)-(of.fee||0));
 const cover=Math.min(gap,Math.round(gap*Math.min(1,lv*.25)/1000)*1000);
 const need=of.clubOk?0:Math.max(0,gap-cover);
 const canPay=c.money>=need;
 $('seSum').innerHTML=`<div class="row center">${crestHTML(of.club)}</div><div class="ttl" style="text-align:center;font-size:22px">${esc(of.club.name)}</div><div class="statg"><div><b>${money(of.wage)}</b><span>في الأسبوع</span></div><div><b>${of.years}</b><span>سنين</span></div><div><b>${esc(CBY[of.abroad].n)}</b><span>البلد</span></div><div><b>${esc(of.role)}</b><span>دورك</span></div><div><b>${of.fee?money(of.fee):'حر'}</b><span>رسوم الانتقال</span></div><div><b>${money(marketValue(c))}</b><span>قيمتك</span></div></div>`;
 let h='';
 if(need>0){
  h+=`<div class="offer"><div class="grow"><b>إدارة ${esc(c.club.name)}:</b> <span class="sub">مش هنبيعك بأقل من ${money(of.ask)}. وكيلك (${esc((window.AGENTS&&window.AGENTS[lv]||{}).n||'وكيلك')}) وصّل العرض لـ ${money(of.fee+cover)}، ولسه ناقص <b>${money(need)}</b> — تدفعه من مكافأة توقيعك عشان الصفقة تتم.</span></div></div>`;
 }
 let btns='';
 if(need>0)btns+=`<button class="btn" id="ngPay" ${canPay?'':'disabled'}>${canPay?'ادفع '+money(need)+' وكمّل':'محتاج '+money(need)+' (معاك '+money(c.money)+')'}</button>`;
 else btns+=`<button class="btn" id="ngY">وقّع</button>`;
 if(!of.asked){if(ovr(c)>=TIER_REQ[of.tier])btns+=`<button class="btn ghost" id="ngM">اطلب 25% زيادة</button>`;
  else btns+=`<span class="sub" style="align-self:center">الزيادة محتاجة تقييم ${TIER_REQ[of.tier]} (عندك ${ovr(c)})</span>`;}
 btns+=`<button class="btn ghost" id="ngN">ارفض</button>`;
 B.innerHTML=h+`<div class="col">${btns}</div>`;
 const pay=$('ngPay');if(pay)pay.onclick=()=>{if(c.money<need)return;c.money-=need;of.clubOk=true;store();openNegotiation(of,done);};
 const y=$('ngY');if(y)y.onclick=()=>{signWith(of);showSign(of.club,of.loan?'إعارة رسمية!':'انتقال رسمي!',of.loan?'موسم واحد · بعدها بترجع لـ'+c.loan.home.name+' · '+money(of.wage)+' في الأسبوع':of.years+' سنين · '+money(of.wage)+' في الأسبوع',()=>openPress('transfer',()=>{done&&done();show('hub');}));};
 const m=$('ngM');if(m)m.onclick=()=>{of.asked=true;of.wage=Math.round(of.wage*1.25);toast('وافقوا على الزيادة!');store();openNegotiation(of,done);};
 $('ngN').onclick=()=>{toast('رفضت العرض');done?done():show('hub');};
 show('season');}
function signWith(of){const c=App.c;const fromMid=c.si<c.sched.length;wInit(c);addNews(c,'transfer','رسمياً: '+c.name+' ينتقل من '+c.club.name+' إلى '+of.club.name+(of.fee?' مقابل '+money(of.fee):' في صفقة انتقال حر'),true);if(of.loan){c.loan={home:c.club,hc:{wage:c.contract.wage,years:c.contract.years},tier:c.path.tier,until:c.season+1};}else c.loan=null;c.club=of.club;c.contract={wage:of.wage,years:of.years};
 if(of.tier>c.path.tier){c.path.tier=of.tier;c.path.abroad[of.tier]=of.abroad;}
 c.coach=55;/* Legacy morale is retained in saves, no longer used. */c.followers+=Math.round(c.followers*.1+1000);
 if(fromMid){// mid-season: new league from now
  const now=c.sched[c.si].d,oldN=c.ntc,ss=c.season;buildSeason(c);if(c.ssL)c.ssL={apps:0,g:0,a:0,rs:0,yc:0,motm:0,sh:0,sot:0,p:0,pc:0,tk:0,rc:0,min:0};/* v338: دوري جديد = أرقام الدوري تبدأ من صفر (الأرقام الكلية للموسم والتاريخ زي ما هي) */joinMidSeason(c,now,oldN);}
 for(const m of c.inbox)if(m.action&&m.action.k==='renew')m.action.done=true;/* (23 نوفمبر) عروض تجديد النادي القديم مش ليها معنى بعد الانتقال */
 mail(c,'club','إدارة '+of.club.name,'أهلاً بيك في عيلتك الجديدة','كلنا مستنيين نشوفك في الملعب. الجمهور هنا مابيرحمش، بس لو حبّك هيشيلك على راسه.');store();}
function jerseySVG(k,name,num){const fg=lum(k[0])>.6?'#111':'#fff';const ln=esc(lastName(name).replace(/^[^ ]+\. /,''));const fs=ln.length<=9?22:ln.length<=13?18:14;return`<svg class="jersey" viewBox="0 0 200 220"><path d="M60 10 L30 22 L4 60 L30 82 L44 70 L44 210 L156 210 L156 70 L170 82 L196 60 L170 22 L140 10 Q100 34 60 10Z" fill="${k[0]}" stroke="rgba(0,0,0,.35)" stroke-width="3"/><path d="M4 60 L30 82 L44 70 L36 40 Z M196 60 L170 82 L156 70 L164 40 Z" fill="${k[1]}" opacity=".9"/><path d="M60 10 Q100 34 140 10" fill="none" stroke="${k[1]}" stroke-width="6"/><text x="100" y="78" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${fg}" font-family="Changa,sans-serif">${ln}</text><text x="100" y="168" text-anchor="middle" font-size="88" font-weight="800" fill="${fg}" font-family="Changa,sans-serif">${num}</text></svg>`;}
function showSign(club,t,s,then){try{_showSign(club,t,s,then);}catch(e){console.warn('sign',e);then();}}
function _showSign(club,t,s,then){const c=App.c;const k=kitOf(club);const box=$('cer');const fresh=/أول عقد/.test(t),renew=/تجديد/.test(t);
 const fg=lum(k[0])>.6?'#111':'#fff',sh=esc(club.short||shortOf(club.name)),cn=esc(club.name),pn=esc(c.name),Y=seasonYear(c);
 const yrs=(c.contract&&c.contract.years)||2,parts=String(s).split(' · ');
 let ph=null;try{ph=localStorage.getItem('masiret-nagm-photo')||(c.useFace?localStorage.getItem('masiret-nagm-face'):null);}catch(e){}
 const crest=(cls)=>`<div class="fcrest ${cls||''}"><span>${sh}</span></div>`;
 const sigP='M14 40 C30 12,44 50,62 28 S92 8,100 34 S128 50,144 22 S174 14,182 36 S218 46,234 22 S262 30,286 18';
 const flashes=(n,d0)=>Array.from({length:n},(_,i)=>`<i style="left:${(i*37+11)%92}%;top:${(i*53+7)%70}%;animation-delay:${(d0+i*.33).toFixed(2)}s"></i>`).join('');
 const portrait=ph?`<div class="fpic" style="background-image:url('${ph}')"></div>`:`<div class="fpic nopic">${jerseySVG(k,c.name,c.num)}</div>`;
 box.innerHTML=`<div class="film" style="--c1:${k[0]};--c2:${k[1]};--fg:${fg}">
 <div class="sh s1"><div class="rays"></div><i class="stk a"></i><i class="stk b"></i><i class="stk c"></i>
  <div class="mid">${crest('xl')}<div class="t1">${renew?'تجديد رسمي':'رسمياً'}</div><div class="t2">${fresh?'بيان رسمي من إدارة '+cn:renew?cn+' تعلن تجديد عقد نجمها':'صفقة جديدة في '+cn+' — <bdi>Here we go!</bdi>'}</div></div></div>
 <div class="sh s2"><div class="cam"><div class="wood"></div><div class="doc"><div class="wm">${sh}</div>
  <div class="dh">${crest('sm')}<div><b>عقد لاعب محترف</b><small>${cn} · الموسم ${Y}-${Y+1}</small></div></div>
  <div class="tr"><span>اللاعب</span><b>${pn}</b></div><div class="tr"><span>المركز</span><b>${esc(POS[c.pos].n)}</b></div><div class="tr"><span>الشروط</span><b>${esc(s)}</b></div><div class="tr"><span>رقم القميص</span><b>${c.num}</b></div>
  <div class="sigw"><svg width="300" height="56" viewBox="0 0 300 56"><path pathLength="1" d="${sigP}"/></svg><div class="pen" style="offset-path:path('${sigP}')"><svg viewBox="0 0 20 120" width="14" height="84"><rect x="5" y="0" width="10" height="92" rx="5" fill="#111"/><rect x="5" y="20" width="10" height="5" fill="#C9A227"/><path d="M5 92 L15 92 L10 118Z" fill="#C9A227"/></svg></div><span class="nm">توقيع اللاعب</span></div>
  <div class="stamp2">${renew?'مُجدَّد':'رسمي'}</div></div></div>
  <div class="fls">${flashes(6,.4)}</div></div>
 <div class="sh s3"><div class="stripes"></div><div class="bignum">${c.num}</div><div class="jw">${jerseySVG(k,c.name,c.num)}<i class="gl"></i></div>
  <div class="side r"><small>القميص</small><b>${c.num}</b></div><div class="side l"><small>المركز</small><b>${esc(POS[c.pos].n)}</b></div></div>
 <div class="sh s4"><div class="lights"></div><div class="crowd2"></div><div class="beam a"></div><div class="beam b"></div>
  <div class="wrow">${portrait}<div class="wtx"><div class="w1">${renew?'مكمّل معانا!':'أهلاً بيك'}</div><div class="w2">${crest('sm')}<span>${cn}</span></div><div class="w3">${pn}</div>
  <div class="chips">${parts.map(x=>`<span>${esc(x)}</span>`).join('')}<span>رقم ${c.num}</span><span>لحد ${Y+yrs}</span></div></div></div>
  <button class="btn fgo">كمّل</button></div>
 <div class="lt"><div class="ltc">${crest('xs')}</div><div class="ltt"><b>${pn}</b><small>${renew?'يجدد مع ':fresh?'يوقّع أول عقد مع ':'ينضم إلى '}${cn} · ${esc(parts[0]||'')}</small></div></div>
 <div class="bug"><i></i>كن أسطورة TV</div><div class="lb t"></div><div class="lb b"></div><div class="vig"></div><div class="grain"></div><div class="whip"></div></div>`;
 const F=box.firstElementChild,S=[...F.querySelectorAll('.sh')],D=[3200,4900,3700,6500];let i=-1,tm=null,ti=[],done=false;
 const later=(f,ms)=>ti.push(setTimeout(f,ms));const clr=()=>{clearTimeout(tm);ti.forEach(clearTimeout);ti=[];};
 const snap=()=>{try{const C=SFX.ctx;if(!C||!SFX.on)return;const n=C.sampleRate*.06,bf=C.createBuffer(1,n,C.sampleRate),d=bf.getChannelData(0);for(let j=0;j<n;j++)d[j]=(Math.random()*2-1)*Math.pow(1-j/n,3);const sr=C.createBufferSource(),g=C.createGain();g.gain.value=.25;sr.buffer=bf;sr.connect(g);g.connect(C.destination);sr.start();}catch(e){}};
 const finish=()=>{if(done)return;done=true;clr();box.onclick=null;then();};
 const cue=n=>{if(n===0){SFX.whistle&&SFX.whistle(1);later(()=>flashDom(),350);}
  if(n===1){F.classList.add('lton');[500,900,1250,2900,3300,3700].forEach(ms=>later(snap,ms));later(()=>{flashDom();F.classList.add('shake');later(()=>F.classList.remove('shake'),400);},3350);}
  if(n===2){F.classList.remove('lton');later(()=>{SFX.roar&&SFX.roar();},500);}
  if(n===3){later(()=>{FX.confetti(240,[k[0],k[1],'#F5C542','#FFFFFF']);FX.fireworks(8);SFX.chant&&SFX.chant();},500);}};
 const go=n=>{clr();if(n>=S.length)return finish();F.classList.remove('wh');void F.offsetWidth;if(i>=0)F.classList.add('wh');
  later(()=>{S.forEach(x=>x.classList.remove('on'));void F.offsetWidth;S[n].classList.add('on');i=n;cue(n);tm=setTimeout(()=>go(n+1),D[n]);},i>=0?230:0);};
 box.onclick=e=>{if(e.target.closest('.fgo'))return finish();go(i+1);};$('cerSkip').onclick=e=>{e.stopPropagation();finish();};show('cer');go(0);}

/* ---------- season end ---------- */
function seasonEnd(){const c=App.c;wInit(c);
 if(c.seDone!==c.season||!c.seInfo){processSeason(c);c.seDone=c.season;store();}
 const I=c.seInfo,go=()=>seasonScreen(c);
 if(!I.shownLT&&I.pos===1){I.shownLT=1;store();return trophyFilm({comp:c.tierName,team:c.club.name,k:kitOf(c.club),me:c.ss.apps>0,num:c.num},seasonEnd);}
 if(!I.shownBF&&I.bTop&&I.bTop.length>=3){I.shownBF=1;store();return ballonFilm({year:seasonYear(c),top:I.bTop},seasonEnd);}
 if(!I.shownAw){I.shownAw=1;store();const pq=()=>awardPosters(c,I,go);if(I.ballon)return ballonScreen(c,()=>awardsScreen(c,pq));return awardsScreen(c,pq);}
 go();}
/* v280: عرضين بس في شاشة نهاية الموسم. «شوف عروض تانية» (إعلان بمكافأة) بيجيب عرضين غير اللي اتشافوا قبل كده (بالاسم) */
/* (v383) عدد العروض بقى من درجة اللاعب (من 1 لـ4) بدل 2 ثابتين */
function genSeasonOffers(c,stayTier,avg,relA,move,renew,exclude){const seen=new Set(exclude||[]);
 let offers=windowOffers(c,stayTier===-1?c.path.tier-1:stayTier,avg,false);
 if(relA)offers.forEach(f=>{f.fee=0;});
 if(move<0&&avg>=6.6&&c.age<35)offers.push(makeOfferW(c,c.path.tier,'تفضل في نفس المستوى'));
 if(stayTier===-1){const a1=makeOfferW(c,4,'بعد الهبوط');a1.fee=0;const b1=makeOfferW(c,3,'رجوع للدوري المحلي');b1.fee=0;offers.push(a1,b1);}
 if(renew)offers.forEach(f=>{f.fee=0;});
 offers.sort((x,y)=>y.tier-x.tier);const out=[];
 for(const f of offers){if(seen.has(f.club.name))continue;seen.add(f.club.name);out.push(f);}
 return out.slice(0,4);}
function processSeason(c){seasonWrap(c);try{worldSeason(c);}catch(e){console.warn(e);}const lg=c.league,tb=sortTable(lg),pos=tb.findIndex(t=>t.me)+1;const avg=c.ss.apps?c.ss.rs/c.ss.apps:6;const o=ovr(c);const T=curTier(c);
 let objDone=0;(c.obj||[]).forEach(x=>{if(objProg(c,x)[1])objDone++;});if(objDone){c.coach=clamp(c.coach+objDone*4,0,100);c.money+=c.contract.wage*objDone;}
 const RR=c.league.rounds.length||30;let spG=c.ss.apps?Math.round(clamp((avg-6.2)*4.2+c.ss.apps/RR*3+objDone*.8+(c.age<=21?2.5:c.age<=25?1.5:0)+(c.path.tier||0)*.5,1,14)):1;
 let dev='';if(c.age<=23&&c.ss.apps>=RR*.3){const n=(c.age<=19?4:c.age<=21?3:2)+(c.ss.apps>=RR*.7?1:0);const keys=Object.keys(POS[c.pos].w).filter(k=>POS[c.pos].w[k]>0);const up=[];for(let i=0;i<n;i++){const k=pick(keys);if(c.attrs[k]<99){c.attrs[k]++;up.push(ATTRN[k]);}}if(up.length)dev='تطوّر طبيعي من الماتشات: '+up.join('، ')+' +1';}
 const won=[];if(pos===1){c.trophies.push({n:'بطولة '+c.tierName,s:c.season,k:'L'});won.push('أبطال الدوري!');addNews(c,'me',c.club.name+' بطل '+c.tierName+'!',true);
  /* (v357) مكافأة لقب الدوري: الدوري الكبير 8 أسابيع مرتب، الدرجات الأدنى من 2 لـ 4 حسب المستوى */const LWK=c.path.tier>=7?8:Math.min(4,2+Math.floor((c.path.tier||0)/2));const LBN=c.contract.wage*LWK;c.money+=LBN;mail(c,'club','إدارة النادي','مكافأة الدوري','مبروك لقب الدوري! مكافأتك '+money(LBN)+' في جيبك.');
  if(typeof sklTrophy==='function')sklTrophy(c,'L');}else addNews(c,'league',tb[0].name+' بطل '+c.tierName+' الموسم '+c.season);
 if(typeof fifaSeasonEnd==='function')fifaSeasonEnd(c);
 const la=lgAwards(c,tb);la.forEach(a=>{if(a.w.me){c.trophies.push({n:a.n+' — '+c.tierShort,s:c.season,k:'award'});won.push(a.n);addNews(c,'me',c.name+' يفوز بجائزة '+a.n+' ('+a.v+')',true);}else if(a.n!=='تشكيلة الموسم')addNews(c,'league',a.w.n+' ('+a.w.club+') يفوز بجائزة '+a.n+' — '+a.v);});
 /* (23 نوفمبر — طلب عمر) بلياقة أفضل لاعب في القارة: أفضل لاعب في دوريه + بطل قاري في نفس الموسم */const meLgMVP=(()=>{const a=la.find(x=>x.n==='أحسن لاعب في الدوري');return!!(a&&a.w.me);})();const contBest=!!(meLgMVP&&c.cont&&c.cont.won);
 if(contBest){c.trophies.push({n:'أفضل لاعب في القارة',s:c.season,k:'award'});won.push('أفضل لاعب في القارة');addNews(c,'me','تاريخي: '+c.name+' أفضل لاعب في القارة الموسم ده!',true);}
 const seasonTro=c.trophies.filter(t=>t.s===c.season&&t.k!=='award').length;let race=null,rank=0,ballon=false;
 if(c.path.tier>=4){race=ballonRace(c,seasonTro);rank=race.findIndex(x=>x.me)+1;ballon=rank===1&&c.path.tier>=5&&c.ss.apps>=10;if(rank===1&&!ballon){const me0=race.shift();race.splice(1,0,me0);rank=2;}/* لو أعلى نقاط بس مش مؤهل للكرة (دوري أقل أو أقل من 10 ماتشات): الفايز غيره، فمركزك مايبقاش 1 */
  if(ballon){c.won++;c.trophies.push({n:'الكرة الذهبية',s:c.season,k:'award'});addNews(c,'world','تاريخي! '+c.name+' يتوج بالكرة الذهبية كأفضل لاعب في العالم',true);}
  else{const w0=race.find(x=>!x.me);addNews(c,'world',w0.n+' يفوز بالكرة الذهبية'+(rank<=30?'، و'+c.name+' في المركز '+rank:''));}}
 const W0=c.world||{};const bTop=race?(ballon?race:race.filter(x=>!x.me)).slice(0,3).map(x=>({n:x.n,cc:x.cc,me:!!x.me,club:x.me?c.club.name:((W0.stars||[]).find(s=>s.n===x.n)||{}).club||''})):(W0.lastBallon||null);
 c.history.push({s:c.season,club:c.club.name,apps:c.ss.apps,g:c.ss.g,a:c.ss.a,avg,pos,motm:c.ss.motm||0,val:marketValue(c),tier:c.path.tier});
 const dom=T.domestic;let move=0,relA=false;const dnN=relegN(c,c.path.tier);if(dom&&c.path.tier<3&&pos<=relegN(c,c.path.tier+1))move=1;if(dom&&c.path.tier>0&&pos>tb.length-dnN)move=-1;if(!dom&&pos>tb.length-dnN){relA=true;addNews(c,'me','صدمة: '+c.club.name+' يهبط من '+c.tierName);}
 const mv=settleLeague(c,tb);if(mv.up.length)addNews(c,'league','صعود: '+mv.up.join(' و')+' للدرجة الأعلى');if(mv.down.length)addNews(c,'league','هبوط: '+mv.down.join(' و')+(dom?' للدرجة الأقل':' يودّعوا الدوري'));
 if(move>0)addNews(c,'me',c.club.name+' يصعد رسمياً إلى '+tierInfo(c.path,c.path.tier+1).short+'!',true);if(move<0)addNews(c,'me','صدمة: '+c.club.name+' يهبط إلى '+tierInfo(c.path,c.path.tier-1).short);
 c.contQ=(c.path.tier>=3||!dom)?(pos<=(BIG5.includes(T.country)?4:2)?1:pos<=(BIG5.includes(T.country)?6:3)?2:0):0;if(c.cup&&c.cup.won&&!c.contQ&&c.path.tier>=2)c.contQ=2;
 c.age++;let aging='';if(c.age>=31){const ks=shuffle(Object.keys(c.attrs)).slice(0,c.age>=34?3:2);ks.forEach(k=>c.attrs[k]=Math.max(30,c.attrs[k]-(c.age>=34?2:1)));aging='السن بدأ يأثر: '+ks.map(k=>ATTRN[k]).join('، ')+' قلّت';}
 let loanBack=false;if(c.loan&&c.loan.home&&c.season>=c.loan.until){const L0=c.loan;c.history[c.history.length-1].loan=true;addNews(c,'transfer',c.name+' يرجع من الإعارة إلى '+L0.home.name+' بعد موسم مع '+c.club.name,true);c.club=L0.home;c.contract={wage:L0.hc.wage,years:Math.max(1,L0.hc.years)+1};c.path.tier=L0.tier;c.loan=null;loanBack=true;move=0;relA=false;mail(c,'club','إدارة '+c.club.name,'رجعت من الإعارة','خلّصت موسم الإعارة وراجع لنادي '+c.club.name+'. المدرب هيشوف مستواك من أول ماتش.');}
 c.contract.years--;ageStars(c);
 let stayTier=Math.max(0,c.path.tier+move);if(relA){if(c.path.tier>=5){stayTier=c.path.tier-1;c.path.abroad[stayTier]=T.country;}else stayTier=-1;}const renew=c.contract.years<=0;
 const offers=genSeasonOffers(c,stayTier,avg,relA,move,renew,[]);
 offers.forEach(f=>addNews(c,'transfer',f.club.name+' ('+f.tierName+') يقدّم عرض لضم '+c.name+(f.fee?' مقابل '+money(f.fee):' في صفقة انتقال حر')));
 if(!offers.length&&renew)addNews(c,'transfer','عقد '+c.name+' خلص… والإدارة بتفكر في التجديد');
 c.sp+=spG+Math.min(2,won.length);c.seInfo={bTop,spG:spG+Math.min(2,won.length),dev,relA,pos,avg,objDone,move,won,lgBest:meLgMVP,contBest,la:la.map(a=>({n:a.n,w:a.w.n,club:a.w.club,v:a.v,me:!!a.w.me})),race:race&&race.slice(0,6).map(x=>({n:x.n,cc:x.cc,me:!!x.me})),rank,ballon,aging,offers,stayTier,renew,o,newWage:Math.round(c.contract.wage*(avg>=7.3?1.4:avg>=6.8?1.15:1)*(move>0?1.3:1)*(c.age>=35?R(.55,.75):1)),vet:c.age>=35,noRenew:c.age>=35&&c.contract.years<=0&&(ovr(c)<TIER_REQ[Math.max(0,stayTier)]-4||avg<6.4||Math.random()<(c.age-34)*.12)};if(c.seInfo.noRenew)addNews(c,'transfer','إدارة '+c.club.name+' تقرر عدم تجديد عقد '+c.name+' بعد نهاية الموسم');}
/* ---------- بطاقات الجوايز القابلة للمشاركة (23 نوفمبر — تصميم عمر المعتمد) ---------- */
function motmPoster(c,info,rt,s){return{tier:'motm',tierLabel:'جائزة المباراة',title:'رجل المباراة',comp:c.club.name+' × '+info.opp.name+' · '+info.label,name:c.name,club:c.club.name+' · الموسم '+c.season,stats:[[(+rt).toFixed(1),'التقييم'],[s.g,'أهداف'],[s.a,'أسيست'],[s.p||0,'لمسة']]};}
async function showPoster(o,then){let cv=null;const c=App.c;
 if(typeof cardPhoto==='function'){try{o.photo=(await cardPhoto())||null;}catch(e){}}/* الصورة بتحط زي ما اترفعت من غير شرط وضع الوش (طلب عمر) */
 try{cv=Poster.draw(o);}catch(e){console.warn('poster',e);return then();}
 $('poT').textContent=o.title;$('poImg').src=cv.toDataURL('image/png');
 $('poShare').onclick=async()=>{try{const r=await Poster.share(cv,o.title);toast(r.ok?'اتفتحت المشاركة':'المشاركة بتشتغل من تطبيق الأندرويد');}catch(e){toast('المشاركة مافتحتش');}};
 $('poSave').onclick=async()=>{try{const r=await Poster.save(cv);toast(r.ok?'اتحفظت في المستندات':'الحفظ بيشتغل من تطبيق الأندرويد');}catch(e){toast('الحفظ ما نجحش');}};
 $('posterGo').onclick=()=>{if(typeof CareerCeremony!=='undefined')CareerCeremony.stillBgClear();then();};
 show('poster');
 /* المشهد الثابت ورا البلياقة — البلياقة بس هي اللي بتتنزّل/بتتشارك (طلب عمر) */
 if(c&&typeof CareerCeremony!=='undefined'&&CareerCeremony.stillBg){const sk={motm:'motm',league:'trophy',cont:'trophy',world:'award'}[o.tier]||'award';
  try{CareerCeremony.stillBg($('poScene'),sk,{name:c.name,num:c.num,kit:kitOf(c.club),club:c.club.name,subtitle:o.title});}catch(e){console.warn('posterBg',e);}}}
function awardPosters(c,I,then){if(typeof awardQueue==='function'&&typeof CareerCeremony!=='undefined'&&CareerCeremony.award){const Q2=awardQueue(c,I);if(Q2){const nx=()=>{const o=Q2.shift();if(!o)return then();try{CareerCeremony.award(o,nx);}catch(e){console.warn(e);showPoster(o.poster,nx);}};return nx();}}const Q=[],avgS=c.ss.apps?c.ss.rs/c.ss.apps:0,avgL=c.ssL.apps?c.ssL.rs/c.ssL.apps:0;
 if(I.lgBest)Q.push({tier:'league',tierLabel:'جائزة نهاية الموسم',title:'أفضل لاعب في الدوري',comp:c.tierName+' · موسم '+seasonYear(c),name:c.name,club:c.club.name,stats:[[c.ssL.apps,'ماتش'],[c.ssL.g,'هدف'],[c.ssL.a,'أسيست'],[avgL.toFixed(1),'تقييم']]});
 if(I.contBest)Q.push({tier:'cont',tierLabel:'جائزة نهاية الموسم',title:'أفضل لاعب في القارة',comp:(c.cont&&c.cont.name||'البطولة القارية')+' · موسم '+seasonYear(c),name:c.name,club:c.club.name,stats:[[c.ss.apps,'ماتش'],[c.ss.g,'هدف'],[c.ss.a,'أسيست'],[avgS.toFixed(1),'تقييم']]});
 if(I.ballon)Q.push({tier:'world',tierLabel:'جائزة نهاية الموسم',title:'أفضل لاعب في العالم',comp:'الكرة الذهبية · موسم '+seasonYear(c),name:c.name,club:c.club.name,stats:[[c.ss.apps,'ماتش'],[c.ss.g,'هدف'],[c.ss.a,'أسيست'],[avgS.toFixed(1),'تقييم']]});
 const next=()=>{const o=Q.shift();if(!o)return then();showPoster(o,next);};next();}
function ballonScreen(c,then){$('awT').textContent='الكرة الذهبية';$('awS').textContent=`${c.name} — أفضل لاعب في العالم! ${c.tot.g} هدف و${c.tot.a} أسيست في ${c.tot.apps} ماتش، من ${DOM_TIER[0]} في ${CBY[c.path.home].n} لحد القمة.`;$('awL').innerHTML='';$('awGo').onclick=then;show('award');setTimeout(()=>{FX.fireworks(14);FX.confetti(300,['#F5C542','#FFF3C4','#FFFFFF']);SFX.roar();},300);}
function awardsScreen(c,then){const I=c.seInfo;$('awT').textContent='حفل جوائز الموسم '+c.season;$('awS').textContent=I.won.length?'كسبت: '+I.won.join(' · '):c.tierName+' · مكسبتش جوايز فردية الموسم ده';
 let h=I.la.map(a=>`<div class="awr ${a.me?'me':''}"><span class="an">${esc(a.n)}</span><span class="aw">${a.me?'إنت':esc(a.w)}<small>${a.me?'':esc(a.club)} · ${esc(a.v)}</small></span></div>`).join('');
 if(I.race)h+=`<div class="awr head"><span class="an">ترتيب الكرة الذهبية</span><span class="aw">${I.rank<=30?'مركزك: #'+I.rank:'برّه أول 30'}</span></div>`+I.race.slice(0,5).map((x,i)=>`<div class="awr ${x.me?'me':''}"><span class="an">#${i+1}</span><span class="aw">${flagHTML(x.cc)} ${x.me?'إنت':esc(x.n)}</span></div>`).join('');
 $('awL').innerHTML=h;$('awGo').onclick=then;show('award');if(I.won.length)setTimeout(()=>{FX.fireworks(6);FX.confetti(160);},300);}
function seasonScreen(c){const I=c.seInfo;if(c.age>=40||(I.noRenew&&!I.offers.length)){return retire(c.age>=40?'وصلت لسن الأربعين… وقت الوداع':'محدش عرض عليك عقد جديد… وقت الوداع');}const pos=I.pos,move=I.move,stayTier=I.stayTier,renew=I.renew,offers=I.offers;
  $('seT').textContent='نهاية الموسم '+c.season;$('seS').textContent=c.tierName+' · المركز '+pos;
  $('seSum').innerHTML=`<div class="big-score" style="font-size:clamp(40px,12vh,70px)">#${pos}</div><div class="ttl" style="font-size:20px">${move>0?'الفريق صعد إلى '+tierInfo(c.path,c.path.tier+1).short+'!':move<0||I.relA?'الفريق هبط…':'الموسم خلص'}</div><div class="sub">أهداف المدرب: حققت ${I.objDone} من ${(c.obj||[]).length} · <b style="color:var(--acc)">+${I.spG||0} نقطة مهارة</b> للموسم الجاي · قيمتك السوقية ${money(marketValue(c))}</div>${I.dev?`<div class="sub">${esc(I.dev)}</div>`:''}<div class="statg"><div><b>${c.ss.apps}</b><span>ماتش</span></div><div><b>${c.ss.g}+${c.ss.a}</b><span>أهداف + أسيست</span></div><div><b>${I.avg.toFixed(1)}</b><span>متوسط التقييم</span></div></div>${I.won.map(a=>`<div class="news">${esc(a)}</div>`).join('')}${I.aging?`<div class="sub">${I.aging}</div>`:''}`;
  /* v279/v280: بعد الهبوط لو كل العروض اتشالت (رفض/سحب) اللاعب مايتسدّش: عروض انتقال حر جديدة (غير اللي اتشافوا) بترجع */if(stayTier===-1&&!I.noRenew&&!offers.length){genSeasonOffers(c,-1,I.avg,true,I.move,renew,I.seen||[]).forEach(f=>offers.push(f));store();}
  let h=I.noRenew?`<div class="offer"><div class="grow"><div style="font-weight:800;font-size:17px">${esc(c.club.name)} مش هيجدد عقدك</div><div class="sub">اختار عرض من العروض، أو اعتزل بكرامة</div></div><button class="btn sm ghost" id="seRet">اعتزل</button></div>`:stayTier===-1?`<div class="offer"><div class="grow"><div style="font-weight:800;font-size:17px">${esc(c.club.name)} هبط من الدوري</div><div class="sub">عقدك فيه بند بيسمحلك تمشي ببلاش — اختار عرض من العروض</div></div></div>`:`<div class="offer"><div class="grow"><div style="font-weight:800;font-size:17px">${renew?'جدّد مع ':'كمّل مع '}${esc(c.club.name)}</div><div class="sub">${esc(tierInfo(c.path,stayTier).name)}${renew?' · عقد جديد '+money(I.newWage)+'/أسبوع':' · باقي '+c.contract.years+' سنة في عقدك'}</div></div><button class="btn sm" id="seStay">${renew?'جدّد':'موسم جديد'}</button></div>`;
  h+=`<div class="offer"><div class="grow"><div class="sub">مش عاجبك؟ شوف إعلان قصير وهتجيلك عروض تانية.</div></div><button class="btn sm gold" id="seMore">🎬 شوف عروض تانية</button></div>`;
  offers.forEach((f,i)=>{const blocked=f.fee>0&&f.fee<f.ask&&!f.clubOk;h+=`<div class="offer">${crestHTML(f.club,'s')}<div class="grow"><div style="font-weight:800;font-size:17px">${esc(f.club.name)} ${flagHTML(f.abroad)} <span class="pill">${esc(f.why)}</span></div><div class="sub">${esc(f.tierName)} · تقييم الفريق ${f.clubR} · دورك: ${esc(f.role)}</div><div class="sub">${money(f.wage)}/أسبوع · ${f.years} سنين · ${f.fee?'رسوم الانتقال '+money(f.fee)+(blocked?' <b style="color:var(--red)">(ناديك عايز '+money(f.ask)+')</b>':''):'انتقال حر'}</div></div><button class="btn sm gold" data-o="${i}">فاوض</button></div>`;});
  if(!offers.length)h+=`<div class="sub" style="padding:8px">مافيش عروض الموسم ده. ارفع تقييمك (محتاج ${TIER_REQ[Math.min(7,Math.max(0,stayTier)+1)]}) ومتوسطك في الماتشات (7 أو أكتر) عشان الكشافين يشوفوك.</div>`;
  if(c.age>=35&&!I.noRenew)h+=`<div class="offer"><div class="grow"><div style="font-weight:800">إنت عندك ${c.age} سنة</div><div class="sub">العروض بقت أقل… ممكن تعتزل وإنت في القمة</div></div><button class="btn sm ghost" id="seRet">اعتزل</button></div>`;
  $('seOff').innerHTML=h;{const mb=$('seMore');if(mb)mb.onclick=async()=>{if(seasonScreen.busy)return;seasonScreen.busy=true;mb.disabled=true;const t0=mb.textContent;mb.textContent='بيحمّل الإعلان…';let r='na';try{r=await Ads.reward();}catch(e){r='na';}
  try{if(r==='ok'){const seen=(I.seen||[]).concat(offers.map(f=>f.club.name));const nw=genSeasonOffers(c,stayTier,I.avg,I.relA,I.move,renew,seen);I.seen=seen;offers.length=0;nw.forEach(f=>offers.push(f));store();seasonScreen.busy=false;seasonScreen(c);if(!nw.length)toast('مفيش عروض جديدة دلوقتي');return;}
   if(mb.isConnected){mb.disabled=false;mb.textContent=t0;}if(r==='na')adWhy();toast(r==='cancel'?'كمّل الإعلان للآخر عشان تشوف عروض تانية':'مفيش إعلان متاح دلوقتي. جرّب بعد شوية');}finally{seasonScreen.busy=false;}};}
if($('seRet'))$('seRet').onclick=()=>retire('قررت تعتزل');
  if($('seStay'))$('seStay').onclick=()=>{if(renew){c.contract={wage:I.newWage,years:I.vet?1:RI(2,4)};addNews(c,'transfer',c.name+' يجدد عقده مع '+c.club.name+' لحد '+(c.season+c.contract.years));}c.path.tier=stayTier;newSeason();if(renew)showSign(c.club,'تجديد العقد',c.contract.years+' سنين · '+money(c.contract.wage)+' في الأسبوع',()=>show('hub'));else show('hub');};
  $('seOff').querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const of=offers[+b.dataset.o];c.path.tier=Math.max(0,stayTier);openNegotiation(of,()=>{if(c.club.name!==of.club.name){const k=offers.indexOf(of);if(k>=0)offers.splice(k,1);(I.seen=I.seen||[]).push(of.club.name);store();seasonScreen(c);return;}if(c.contract.years<=0)c.contract={wage:I.newWage,years:2};newSeason();show('hub');});});
  show('season');}
function newSeason(){const c=App.c;c.season++;c.ss={apps:0,g:0,a:0,rs:0,yc:0,motm:0,sh:0,sot:0,p:0,pc:0,tk:0,rc:0};c.ssL={apps:0,g:0,a:0,rs:0,yc:0,motm:0,sh:0,sot:0,p:0,pc:0,tk:0,rc:0,min:0};c.seInfo=null;c.energy=100;c.lastPost=-1;c.cup=null;buildSeason(c);
 /* (23 نوفمبر) دخلت السنة الأخيرة من عقدك؟ النادي بيبعت عرض تجديد في الرسايل — الزرار بقى شغال */if(c.contract.years===1){const last=(c.history||[])[c.history.length-1],avg=last?last.avg:6.5;const w=Math.round(c.contract.wage*(avg>=7.3?1.4:avg>=6.8?1.15:1)),y=c.age>=35?1:RI(2,4);mail(c,'club','إدارة '+c.club.name,'عرض تجديد عقد','دخلت السنة الأخيرة من عقدك. الإدارة عايزة تجدد: '+money(w)+' في الأسبوع لمدة '+y+' سنين. وافق دلوقتي وإلا هتختار في نهاية الموسم.',{k:'renew',wage:w,years:y});}
 store();}
function retire(why){const c=App.c;$('reNew').onclick=()=>{SFX.init();Object.assign(NEW,{step:1,name:'',clubs:null,club:null});show('create');renderCreate();};if(c.retired){show('retire');}c.retired=true;addNews(c,'me','رسمياً: '+c.name+' يعلن اعتزاله كرة القدم في سن '+c.age,true);store();$('reT').textContent='اعتزال '+c.name;$('reS').textContent=`${typeof why==='string'?why+' · ':''}${c.age} سنة · ${c.trophies.length} بطولة وجائزة${c.won?' · '+c.won+' كرة ذهبية':''}`;$('reG').innerHTML=`<div><b>${c.tot.apps}</b><span>ماتش</span></div><div><b>${c.tot.g}</b><span>هدف</span></div><div><b>${c.tot.a}</b><span>أسيست</span></div><div><b>${c.intl.caps}</b><span>دولي</span></div><div><b>${num(c.followers)}</b><span>متابع</span></div><div><b>${money(c.money)}</b><span>ثروة</span></div>`;show('retire');FX.confetti(150);}

/* ---------- settings ---------- */
// الأصوات: المؤثرات (sound) والجمهور (crowd) والتعليق الصوتي (voice) والتعليق المكتوب (ctext)، كل واحد بيتشغّل ويتقفل لوحده من الإعدادات
function applyAudioSettings(){const S=App.settings;SFX.on=!!S.sound;SFX.crowdOn=S.crowd!==0;Voice.on=!!S.voice&&Voice.ready;Comm.text=!!S.ctext;SFX.crowd(App.match&&S.sound&&S.crowd!==0?.07:0,.4);}/* التعليق الصوتي متوقف حالياً بقرار عمر (23 نوفمبر) — الحزم محفوظة في voice-pack-off */
/* باقة التعليق: تحميل اختياري من الإعدادات. بتتخزن على الموبايل بره ملف الحفظ. التعليق بيشتغل بس لو الباقة موجودة */
let _vmsg='';const _en=()=>!!(window.I18N&&I18N.en);
function voiceUI(){const vi=$('voiceInfo'),bd=$('voiceDl'),bx=$('voiceDel');if(!vi||!bd)return;const has=Voice.ready&&Voice.src==='local',n=has?Object.values(Voice.man.lines).reduce((a,b)=>a+b,0):0;
 vi.textContent=Voice.dl?_vmsg:(_vmsg&&!has?_vmsg:(has?(_en()?'Pack downloaded ('+n+' lines). Turn it on or off above.':'الباقة محمّلة ('+n+' جملة). شغّال/مقفول من فوق'):'الباقة مش محمّلة (حوالي 5-10 ميجا، محتاج نت مرة واحدة). من غيرها اللعبة زى ما هى'));
 bd.style.display=has?'none':'';bd.disabled=!!Voice.dl;bx.style.display=has&&!Voice.dl?'':'none';
 bd.textContent=_vmsg&&!has&&!Voice.dl?'إعادة المحاولة':'تحميل باقة التعليق';
 bd.onclick=async()=>{_vmsg='جاري التحميل…';voiceUI();const r=await Voice.download((d,t,f)=>{_vmsg=_en()?'Downloading '+d+' / '+t+(f?' (failed '+f+')':''):'جاري التحميل '+d+' / '+t+(f?' (فشل '+f+')':'');const e=$('voiceInfo');if(e)e.textContent=_vmsg;});
  if(r.ok){_vmsg='';App.settings.voice=1;applyAudioSettings();Voice.preload();store();}else _vmsg=r.why==='manifest'?'مقدرتش أوصل للباقة. اتأكد من النت وجرب تانى':(_en()?'Only part of the pack downloaded ('+(r.failed||[]).length+' files failed). Tap Retry to continue where it stopped.':'نزل جزء من الباقة بس ('+(r.failed||[]).length+' ملف فشل). اضغط إعادة المحاولة وهيكمل من حيث وقف');
  renderSettings();};
 bx.onclick=async()=>{if(!confirm('تحذف باقة التعليق من الموبايل؟ السيف مش هيتأثر.'))return;await Voice.remove();_vmsg='';applyAudioSettings();renderSettings();};}
/* (v234) حساب جوجل (Play Games Services): بيظهر الاسم وحالة الدخول بس. مفيش حفظ سحابي، ومفيش أي لمس لمفاتيح الحفظ. لو مفيش خدمات جوجل الصف مش بيظهر. */
const PGS={s:'unknown',n:''};
function pgsUI(){try{const f=$('pgsField');if(!f)return;if(PGS.s==='na'||PGS.s==='unknown'){f.style.display='none';return;}f.style.display='';const t=$('pgsTxt'),b=$('pgsBtn');if(PGS.s==='in'){t.textContent=PGS.n?'داخل باسم: '+PGS.n:'داخل بحساب جوجل';b.style.display='none';}else{t.textContent='مش مسجّل دخول';b.style.display='';b.textContent=PGS.err?'جرّب تانى':'سجّل دخول بحساب جوجل';b.disabled=false;if(PGS.err)t.textContent=(PGS.err==='NOAUTH'?'التسجيل ما اكتملش (اتلغى أو جوجل رفضه). جرّب تانى. كود: NOAUTH':'التسجيل فشل. اتأكد من النت وإن خدمات جوجل بلاى شغالة وجرّب تانى. كود: '+PGS.err);}}catch(e){}}
function pgsApply(r){PGS.err=(r&&r.err)||'';PGS.s=!r||r.available===false?'na':(r.signedIn?'in':'out');PGS.n=(r&&r.name)||'';pgsUI();}
function pgsRefresh(){try{if(!Nat||!Nat.pgsStatus){PGS.s='na';return;}Nat.pgsStatus().then(pgsApply).catch(()=>{PGS.s='na';pgsUI();});}catch(e){PGS.s='na';}}
function pgsSignIn(){try{const b=$('pgsBtn');if(b){b.disabled=true;b.textContent='بنسجّل الدخول…';}if(!Nat||!Nat.pgsSignIn){PGS.err='NOPLUGIN';pgsUI();return;}Nat.pgsSignIn().then(pgsApply).catch(()=>{PGS.err='JS';pgsUI();});}catch(e){pgsUI();}}
function pgsInit(){qualUI();setTimeout(()=>{try{if(CrashHint.pending){CrashHint.ack();toast('اللعبة اتقفلت مرتين ورا بعض. لو الموبايل تقيل جرّب تقلل جودة الرسم من تحت (متوسطة أو منخفضة). «آمنة» أخف حاجة بس بتخلي اللاعيبة بسيطة');}}catch(e){}},2500);setTimeout(pgsRefresh,4000);/* بعد ما القائمة تهدى، مش وقت الفتح */try{const b=$('pgsBtn');if(b)b.onclick=pgsSignIn;}catch(e){}}
/* (v263) اختيار الجودة في شاشة البداية: عالية/متوسطة/منخفضة/آمنة (الأقل). افتراضي عالية ومفيش اختيار تلقائي. الآمن بيتطبق عند فتح اللعبة تاني. */
function qualUI(){try{const cur=SafeGL.stored?'s':String(App.settings.gfx);document.querySelectorAll('#qualSeg button').forEach(b=>{b.classList.toggle('on',b.dataset.v===cur);b.onclick=()=>{const v=b.dataset.v;if(v==='s')SafeGL.set(true);else{SafeGL.set(false);App.settings.gfx=Number(v);}App.settings.gfxMig=1;store();qualUI();if((v==='s')!==SafeGL.on)toast('هيتطبق لما تقفل اللعبة وتفتحها تاني');};});}catch(e){}}
function safeUI(){qualUI();const st=SafeGL.stored;document.querySelectorAll('#safeSeg button').forEach(b=>{b.classList.toggle('on',(b.dataset.v==='1')===st);b.onclick=()=>{SafeGL.set(b.dataset.v==='1');safeUI();};});}
/* (v364) شكل الأزرار: مفتاح منفصل masiret-btnlook (مش جوه ملف الحفظ). الافتراضي = القديم */
 const BLK='masiret-btnlook';
 const btnLookGet=()=>{try{return localStorage.getItem(BLK)==='new'?'2':'1';}catch(e){return '1';}};
 const btnLookSet=v=>{try{localStorage.setItem(BLK,v==='2'?'new':'old');}catch(e){}};
 function applyBtnLook(){const b=$('btns');if(b)b.classList.toggle('lookold',btnLookGet()!=='2');}
 /* (v364) التسلل: مفتاح منفصل masiret-offside، الافتراضي مفعّل. بيحرّك window.__noOffside اللي core بيقراه */
 const OFFK='masiret-offside';
 const offsideGet=()=>{try{return localStorage.getItem(OFFK)==='off'?'2':'1';}catch(e){return '1';}};
 const offsideSet=v=>{try{localStorage.setItem(OFFK,v==='2'?'off':'on');}catch(e){}};
 function applyOffside(){const off=offsideGet()==='2';try{window.__noOffside=off;}catch(e){}}
 function wireSeg(id,getFn,setFn,applyFn){const el=$(id);if(!el)return;const sync=()=>{const cur=getFn();el.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===cur));};sync();el.querySelectorAll('button').forEach(b=>{b.onclick=()=>{setFn(b.dataset.v);applyFn();sync();};});}
function renderSettings(){applyBtnLook();applyOffside();wireSeg('offsideSeg',offsideGet,offsideSet,applyOffside);{const bls=$('btnLookSeg');if(bls){const cur=btnLookGet();bls.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.v===cur);b.onclick=()=>{btnLookSet(b.dataset.v);applyBtnLook();bls.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));};});}}safeUI();pgsUI();App.settings.cmode=controlMode();voiceUI();document.querySelectorAll('#scr-settings .seg').forEach(seg=>{const k=seg.dataset.k;if(!k)return;seg.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',String(App.settings[k])===b.dataset.v);b.onclick=()=>{App.settings[k]=Number(b.dataset.v);if(k==='mv')App.settings.mvSet=1;if(k==='gfx')App.settings.gfxMig=1;if(k==='ultra')toast('هيتطبق لما تقفل اللعبة وتفتحها تاني');applyAudioSettings();if(k==='joyFix'||k==='joySize')applyControlPrefs();if(k==='voice'&&App.settings.voice)Voice.preload();if(k==='voice'&&!App.settings.voice)Voice.stop();if(k==='dial')Voice.init().then(()=>renderSettings());store();renderSettings();};});});}/* v344: سلايدر الكاميرا */{const ch=$('camH'),cz=$('camZ');if(ch){ch.value=String(+App.settings.camH||0);const cv=$('camHv');if(cv)cv.textContent=ch.value;ch.oninput=()=>{App.settings.camH=+ch.value;if(cv)cv.textContent=ch.value;store();};}if(cz){cz.value=String(App.settings.camZ==null?15:(+App.settings.camZ||0));/* (v356) الافتراضي 15 */const cv2=$('camZv');if(cv2)cv2.textContent=cz.value;cz.oninput=()=>{App.settings.camZ=+cz.value;if(cv2)cv2.textContent=cz.value;store();};}}
$('setBack').onclick=()=>show(App.returnTo||'title');
(function(){const tb=[...document.querySelectorAll('#scr-settings .settabs button')],pn=[...document.querySelectorAll('#scr-settings .setpane')];const go=i=>{tb.forEach((b,j)=>b.classList.toggle('on',j===i));pn.forEach((p,j)=>p.classList.toggle('on',j===i));};tb.forEach((b,i)=>b.onclick=()=>go(i));go(0);})();

/* ---------- match flow ---------- */
/* التعليق الصوتي (Arabic Commentary Pack): الجمل بتتكلم عن «النجم» (لاعبك) و«فريقنا» (فريقك)، فكل حدث بيختار الجمل اللي تناسبه بس.
   الأرقام = ترتيب الجمل في الملف (0 = _01). الحدث اللي مالوش جملة مناسبة مش بيتقال عنه حاجة (الجمهور والصافرة شغالين) */
function clubSpoken(t){const n=t&&t.name||'',r=(typeof REALIDX!=='undefined'&&REALIDX[n])||null;return (r&&r.short)||t&&t.short||n;}
function commVoice(type,d,m){if(!Voice.on||!Voice.ready||!m)return null;const us=p=>p&&p.team&&p.team.idx===0,st=p=>!!(p&&p.star&&us(p)),V=(k,idx)=>Voice.play(k,idx,1),V2=k=>Voice.play(k);/* V2 = أولوية عادية: بيحترم السطر اللي بيتقال والفاصل الزمني، فمبيعملش زحمة */
 switch(type){
  case 'kickoff':{if(m._intro)return V('kickoff');m._intro=1;const a=clubSpoken(m.t[0]),b=clubSpoken(m.t[1]);const ps=[{k:'intro_a'},{n:Voice.nk('club',a),t:a},{k:'intro_vs'},{n:Voice.nk('club',b),t:b}];if(Voice.has('intro_z'))ps.push({k:'intro_z'});const r=Voice.seq(ps,1);return r!=null?r:V('intro');}
  case 'restart':return V2('restart');
  case 'corner':return V2('corner');
  case 'fk':return V2('fk');
  case 'tackle':return Math.random()<.6?V2('tackle'):null;
  case 'clear':return d.p&&us(d.p)&&Math.random()<.4?V2('clear'):null;
  case 'pass':{const p=d.p;if(!p||!us(p))return null;if(d.thru&&Math.random()<.5)return V2('through');if(d.lob&&Math.random()<.5)return V2('cross');return null;}
  case 'second':return V('second');
  case 'half':return V('half');
  case 'end':{const r=Math.sign(m.score[0]-m.score[1]);if(r>0&&m.score[1]===0)return V('clean_sheet')||V('end_win');return V(r>0?'end_win':r<0?'end_loss':'end_draw');}
  case 'goal':{const sc=d.scorer;if(sc&&!d.pen&&!(us(sc)&&d.team!==0)&&Math.random()<.6){const r=Voice.seq([{k:'goal_nm'},{n:Voice.nk('name',lastName(sc.name)),t:lastName(sc.name)}],1);if(r!=null)return r;}/* v213: «جوووول» + اسم اللاعب لو مقطع الاسم موجود، غير كده بيكمل بالمنطق القديم */
   if(d.team!==0)return sc&&us(sc)?V('own_goal'):V('goal_conc');
   const evs=m.events||[],g0=evs.filter(e=>e.type==='goal'&&e.team===0),mine=sc?g0.filter(e=>e.name===sc.name).length:0;
   if(sc&&mine===3)return V('goal_hattrick')||V('goal');
   if(!st(sc)){if(evs.filter(e=>e.type==='goal').length===1)return V('goal_first')||V('goal');if(m.minute()<=8)return V('goal_early')||V('goal');if(m.score[0]-m.score[1]>=3)return V('goal_big_lead')||V('goal');return V('goal');}
   if(d.pen)return V('goal_pen');if(m.minute()>=85&&m.score[0]>=m.score[1])return V('goal_late');if(m.score[0]===m.score[1])return V('goal_equal');if(m.score[0]===m.score[1]+1)return V(m.events&&m.events.some(e=>e.type==='goal'&&e.team===1)?'goal_comeback':'goal_lead');if(d.hdr)return V('goal_header');if(d.far)return V('goal_long');return V('goal_star');}
  case 'save':if(d.p&&us(d.p)){if(d.rush)return V('gk_rush');if(d.great)return V('save_great');return d.caught?V2('save_catch'):V2('save_parry');}return null;
  case 'save_pen':return d.sh&&st(d.sh)?V('penalty_missed',[2]):d.p&&us(d.p)?V('save_pen'):null;
  case 'miss':return st(d.p)?(d.pen?V('penalty_missed',[0,3]):d.close?V('miss_big'):null):us(d.p)&&d.close&&!d.pen?V('miss_big'):null;
  case 'woodwork':return st(d.p)?(d.pen?V('penalty_missed',[1]):V('woodwork')):us(d.p)?V('woodwork'):null;
  case 'pen':return V('pen');
  case 'foul':return st(d.c)?V('foul',[1,2]):us(d.c)?V('foul',[0]):null;
  case 'yellow':return st(d.p)?V('yellow'):null;
  case 'red':return st(d.p)?V('red'):(d.p&&d.p.team&&d.p.team.idx===1?V('red_opp'):null);
  case 'injury':return st(d.p)?V('injury'):null;
  case 'sub':return d.inp&&st(d.inp)?V('sub'):null;
  case 'shot':if(d.far&&us(d.p))return V('shot_long');if(!d.far&&us(d.p)&&Math.random()<.6)return V2('chance');return null;
  case 'star_ball':return st(d.p)?V('star_ball'):null;
  case 'advantage':return us(d.c)?V('advantage'):null;}
 return null;}
function matchEvent(type,d,m){const nm=d&&d.p?lastName(d.p.name):'';
 {const vt=commVoice(type,d||{},m||App.match);Comm.over=vt==null?null:vt;}
 switch(type){
  case 'kickoff':Comm.say('kickoff',{},1);SFX.chant();if(m&&m.rain)setTimeout(()=>{try{if(App.match===m&&m.time<60)Comm.say('rain',{},1);}catch(e){}},7000);break;
  case 'second':Comm.say('second',{},1);break;
  case 'star_ball':Comm.say('star_ball',{p:nm});break;
  case 'shot':Comm.say(d.far?'shot_long':'shot',{p:nm});break;
  case 'save':Comm.say(d.rush?'gk_rush':d.great?'save_great':'save',{},1);break;
  case 'save_pen':Comm.say('save_pen',{},1);FX.flashOn(.3);break;
  case 'miss':Comm.say(d.pen?'pen_miss':d.close?'miss_big':'miss',{p:nm},1);break;
  case 'goal':{const ours=d.team===0;const M=App.match;let key='goal_conc';if(M&&!ours&&M.score[1]>M.score[0])M.wasBehind=true;if(ours&&M){const mn=M.minute(),a=M.score[0],b=M.score[1];key=mn>=85&&a>=b?'goal_late':M.wasBehind&&a>b?'goal_comeback':a===b?'goal_equal':d.pen?'goal_pen':d.hdr?'goal_header':d.far?'goal_long':d.star?'goal_star':a===b+1?'goal_lead':'goal';if(a>b)M.wasBehind=M.wasBehind&&false;}Comm.say(key,{p:d.scorer?lastName(d.scorer.name):''},1);FX.goal(ours,d.star);if(ours)setTimeout(()=>SFX.chant(),1600);break;}
  case 'foul':Comm.say('foul',{},1);break;
  case 'pen':Comm.say('pen',{},1);FX.flashOn(.25,'255,90,95');break;
  case 'fk':Comm.say('fk');break;
  case 'corner':Comm.say('corner');break;
  case 'yellow':case 'red':Comm.say(type,{p:nm},1);break;
  case 'injury':Comm.say('injury',{p:nm},1);break;
  case 'tackle':if(d.p&&Math.random()<.4)Comm.say('contest_won',{p:nm});else Comm.say('tackle',{p:nm});break;
  case 'tired':Comm.say('tired',{p:nm});break;
  case 'heavy_touch':Comm.say('heavy_touch',{p:nm});break;
  case 'skill':if(d.k==='fake'&&d.n)Comm.say('skill',{p:nm});break;
  case 'half':Comm.say('half',{},1);break;
  case 'end':{const M=App.match||m;const r=M?Math.sign(M.score[0]-M.score[1]):0;Comm.say(r>0?'end_win':r<0?'end_loss':'end_draw',{},1);break;}
  case 'sub':Comm.say('sub');break;
  case 'woodwork':Comm.say('woodwork',{},1);FX.flashOn&&FX.flashOn(.15);break;
  case 'advantage':Comm.say('advantage',{},1);break;
  case 'clear':Comm.say('clear');break;
  case 'star_red':toast('اتطردت! الماتش هيكمل من غيرك');break;}
 Comm.over=null;}
// دراع تحكم (Xbox/PlayStation بلوتوث): الاستيك الشمال للحركة، A تمرير، B عرضية، Y بينية، X تسديد، LB لفّة، LT مهارة، RT/RB جري (ضغطة سريعة = لمسة طويلة)، Start إيقاف
const PAD={prev:{},on:false,rT:0};
function padPoll(){if(!navigator.getGamepads)return;let g=null;try{for(const x of navigator.getGamepads())if(x&&x.connected){g=x;break;}}catch(e){return;}if(!g){if(PAD.on){PAD.on=false;Input.jx=Input.jy=0;}return;}
 const ax=g.axes[0]||0,ay=g.axes[1]||0,mg=Math.hypot(ax,ay);if(mg>.18){Input.jx=ax;Input.jy=ay;PAD.on=true;PAD.stick=true;}else if(PAD.stick){Input.jx=Input.jy=0;PAD.stick=false;}
 const B=i=>{const b=g.buttons[i];return !!b&&(b.pressed||b.value>.5);};const map={0:'X',1:'O',3:'T',2:'S',4:'F',6:'M'};
 for(const k in map){const v=B(+k);if(v&&!PAD.prev[k]){Input.down(map[k]);PAD.on=true;}else if(!v&&PAD.prev[k])Input.up(map[k]);PAD.prev[k]=v;}
 const spr=B(7)||B(5);if(spr&&!PAD.prev.s){Input.sprint=true;PAD.rT=performance.now();}else if(!spr&&PAD.prev.s){Input.sprint=false;if(performance.now()-PAD.rT<200)Input.push('Rtap');}PAD.prev.s=spr;
 const st=B(9);if(st&&!PAD.prev.st&&App.match&&typeof togglePause==='function')togglePause();PAD.prev.st=st;}
function applyControlPrefs(){{const jb=$('joyBase');document.documentElement.style.setProperty('--joy-scale',clamp(+App.settings.joySize||1,.8,1.4));if(jb&&App.settings.joyFix){jb.style.left='';jb.style.top='';}}document.documentElement.style.setProperty('--control-scale',clamp(+App.settings.controlScale||.8,.7,1));document.documentElement.style.setProperty('--control-opacity',clamp(+App.settings.controlOpacity||.85,.5,1));}
$('instr').setAttribute('role','button');$('instr').setAttribute('tabindex','0');$('instr').setAttribute('aria-label','عرض أو إخفاء تفاصيل تعليمات المدرب');
function toggleCoachStrip(){App.settings.coachCompact=App.settings.coachCompact?0:1;$('instr').classList.toggle('collapsed',!!App.settings.coachCompact);store();}
$('instr').onclick=toggleCoachStrip;$('instr').onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();toggleCoachStrip();}};
/* ---------- (v276) الاستاد حسب نادي صاحب الأرض + اختيار يدوي في الإعدادات ---------- */
const STAD_ORDER=['grand','classic','bowl','small','modern'];
function stadiumKind(m){const s=App.settings.stad|0;if(s>=1&&s<=STAD_ORDER.length)return STAD_ORDER[s-1];{/* v17: التلقائي يختار واحدًا من الاستادات الخمسة، من غير تكرار استاد المباراة السابقة */const o=STAD_ORDER.filter(k=>k!==App._lastStad);const k=o[Math.floor(Math.random()*o.length)];App._lastStad=k;return k;}const t=m&&m.t&&m.t[0]||{},nm=String(t.name||''),R=+t.R||70;let h=0;for(let i=0;i<nm.length;i++)h=(h*31+nm.charCodeAt(i))>>>0;
 if(R>=78)return'grand';if(R>=68)return h%2?'classic':'bowl';return h%3===0?'classic':'small';}
function applyStadium(m){if(App.settings.plm===1&&!(App.settings.stad>=1)){/* موبايل ضعيف: الأخف دايماً مفيش تغيير */}const k=stadiumKind(m);window.STAD_KIND=k;if(typeof R3!=='undefined'&&R3&&R3.setStadium)R3.setStadium(k);if(App.quick&&typeof QT!=='undefined'&&QT.preMatch){window.MN_GRASS_STYLE=QT.preMatch.grass||'broadcast';window.MN_WET_PITCH=QT.preMatch.weather==='rain';if(R3&&R3.setPitchSurface)R3.setPitchSurface(window.MN_GRASS_STYLE,window.MN_WET_PITCH);}}
function beginMatch(m,info,home,away){try{if(App.quick)m.manualSubs=true;}catch(e){}try{if(!gfxReady&&!App._g3){initGfx();if(typeof toast==='function')toast('بنجهّز الملعب…');}}catch(e){}try{SFX.warm();}catch(e){}if(m.human){m.human.auto=false;m.human.lock=controlMode()===1;if(m.human.lock)m.human.ctrl=m.t[m.human.team].star||null;}applyControlPrefs();Comm.stop();App.demo=null;App.match=m;m.tod=(App.quick&&window.MN_MATCH_TOD)?window.MN_MATCH_TOD:'day';try{applyStadium(m);}catch(e){}Input.clear();SFX.init();applyAudioSettings();Voice.preload();try{if(Voice.on&&Voice.nset&&Voice.nset.size)for(const t of m.t)Voice.loadF(Voice.nk('club',clubSpoken(t))).catch(()=>{});if(Voice.on)for(const f of ['intro_a_0','intro_vs_0','goal_nm_0'])Voice.loadF(f).catch(()=>{});}catch(e){}SFX.crowd(.07,.5);SFX.rain(m.rain);Stadium.start();
 $('compTag').textContent=m.comp||'';$('inComp').textContent=m.comp||'';
 const tA=m.t[0],tB=m.t[1];$('inA').innerHTML=crestHTML({name:tA.name,short:tA.short,kitArr:tA.kit})+esc(tA.name);$('inB').innerHTML=crestHTML({name:tB.name,short:tB.short,kitArr:tB.kit})+esc(tB.name);$('inW').textContent=(m.rain?'مطر · ':'')+'الإستاد مليان عن آخره';
 show('match');updButtons(true);}

/* quick match */
function qtNm(c){try{return (CBY&&CBY[c.cc]&&CBY[c.cc].nm)||(typeof LG_TITLE!=='undefined'&&LG_TITLE[c.cc])||c.cc||'';}catch(e){return '';}}/* (v412) اسم الدوري: مفيش CBY قبل ما مسيرة تبدأ، فبنرجع لاسم الدوري */
function quickBegin(a,b){App.quick=true;
 beginMatch(new Match({home:Object.assign(a,{nm:qtNm(a),star:null/* (v417i، عمر) الماتش السريع: مفيش حقن للاعب مسيرتك — بتلعب بقايمة النادي الحقيقية والتحكم على الفريق كله */}),away:Object.assign(b,{nm:qtNm(b)}),human:{lock:controlMode()===1},halfLen:App.settings.halfLen,intro:!!App.settings.intro,comp:'ماتش ودي',weather:(typeof QT!=='undefined'&&QT.preMatch&&QT.preMatch.weather==='rain')?'rain':'clear',onEvent:matchEvent,onEnd:r=>{App.match=null;Comm.stop();SFX.rain(false);
  $('poS').textContent='ماتش سريع';$('poScore').innerHTML=`<div class="big-score bs2"><span>${r.score[0]}</span><span>-</span><span>${r.score[1]}</span></div>${scorersHTML(r.events)}`;$('poStats').innerHTML=`<div class="ttl">${r.score[0]>r.score[1]?'فوز':r.score[0]<r.score[1]?'خسارة':'تعادل'}</div><div class="sub">استحواذ ${r.poss}% · تسديدات ${r.shots[0]}-${r.shots[1]}</div><div class="sub">جرّب المسيرة عشان تبني لاعبك من الدرجة الرابعة.</div>`;$('poGo').onclick=()=>show('title');shotMapAdd(r);show('post');}}));}
$('mQuick').onclick=()=>{SFX.init();openQuick();};

function confirmNew(){if(confirmNew.armed){confirmNew.armed=false;return true;}confirmNew.armed=true;toast('دوس تاني عشان تمسح المسيرة الحالية وتبدأ جديد');setTimeout(()=>confirmNew.armed=false,3000);return false;}
$('cSlots').onclick=e=>{const el=e.target&&e.target.closest?e.target.closest('.csq'):null;if(!el)return;const i=+el.dataset.slot;SFX.init();
 const s=slotPeek(i);if(!s){slotNew(i);return;}if(i===SLOT&&App.c&&!App.c.retired){show('hub');return;}setSlot(i);show('hub');};
$('mSettings').onclick=()=>{App.returnTo='title';show('settings');};

/* (١٢-١٢) شرح «أول ماتش» اتشال خلاص بقرار أيمن: مفيش طبقة شرح، مفيش إيقاف للماتش، ومفيش مفتاح masiret-tut. */
/* خريطة التسديدات في شاشة نهاية الماتش: كانفاس 2D برّه اللعب، بتتعمل مرة وقت ظهور الشاشة */
function shotMapAdd(r){try{const ps=$('poStats');const old=$('shotMapBox');if(old)old.remove();const sm=r&&r.shotMap;if(!sm||!sm.length)return;
 const box=document.createElement('div');box.id='shotMapBox';box.style.cssText='margin-top:10px';box.innerHTML='<div class="sub" style="margin-bottom:4px">خريطة التسديدات</div>';
 const L=105,W=68,cw=300,ch=Math.round(cw*W/(L/2)*0.5*2/2);const cv=document.createElement('canvas');const Hh=200,Ww=Math.round(Hh*(L/2)/W);cv.width=Ww*2;cv.height=Hh*2;cv.style.cssText='width:'+Ww+'px;height:'+Hh+'px;max-width:100%;border-radius:8px;display:block';
 const x=cv.getContext('2d');x.scale(2,2);const sx=v=>(v-L/2)/(L/2)*Ww,sy=v=>v/W*Hh;x.fillStyle='#14502a';x.fillRect(0,0,Ww,Hh);x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=1.2;x.strokeRect(1,1,Ww-2,Hh-2);
 x.strokeRect(sx(L-16.5),sy((W-40.3)/2),sx(L)-sx(L-16.5)-1,sy(40.3));x.strokeRect(sx(L-5.5),sy((W-18.3)/2),sx(L)-sx(L-5.5)-1,sy(18.3));x.beginPath();x.arc(sx(L-11),sy(W/2),sx(L-11+9.15)-sx(L-11),0,6.2832);x.stroke();
 x.beginPath();x.arc(1,Hh/2,Hh*0.13,-1.57,1.57);x.stroke();
 for(const q of sm){if(q.x<L/2-6)continue;const px=sx(q.x),py=sy(q.y);x.beginPath();x.arc(px,py,q.o===2?5:3.6,0,6.2832);x.fillStyle=q.o===2?'#FFC42E':q.o===1?'#ffd23f':'rgba(240,240,240,.55)';x.fill();x.strokeStyle='#0a1a10';x.lineWidth=1;x.stroke();}
 box.appendChild(cv);box.insertAdjacentHTML('beforeend','<div class="sub" style="margin-top:4px"><span style="color:#FFC42E">●</span> هدف اتسجّل &nbsp; <span style="color:#ffd23f">●</span> تسديدة على المرمى &nbsp; <span style="color:#bbb">●</span> تسديدة برّه المرمى</div>');ps.appendChild(box);}catch(e){}}
/* أنواع الإصابات: النوع بيتحدد من عدد الماتشات اللي هتغيبها (التوزيع القديم RI(1,4) زي ما هو). المفتاح injT اختياري في الحفظ — الحفظ القديم من غيره بيشتغل عادي */
const INJ_T=[{n:'كدمة',d:'ضربة قوية في الرجل، بسيطة.'},{n:'التواء الكاحل',d:'التواء في الكاحل وانت بتجري.'},{n:'شد في العضلة الخلفية',d:'عندك شد في العضلة الخلفية.'},{n:'تمزق في الرباط',d:'تمزق في رباط الركبة، إصابة مش هيّنة.'}];
function injType(n){const k=Math.max(0,Math.min(3,n-1));return {k,n:INJ_T[k].n,d:INJ_T[k].d};}
function togglePause(){const m=App.match;if(!m)return;if(m.human)m.human.charge=m.human.crossCharge=-1;Input.clear();m.paused=!m.paused;if(m.paused){Comm.stop();SFX.crowd(0,.1);}else SFX.crowd(.07,.3);$('pause').classList.toggle('on',m.paused);$('helpP').classList.add('hidden');}
const FB_URL='https://www.facebook.com/share/1KS5uwangM/';function openFb(){if(Nat&&Nat.openUrl)Nat.openUrl({url:FB_URL}).catch(()=>{try{window.open(FB_URL,'_blank');}catch(e){}});else{try{window.open(FB_URL,'_blank');}catch(e){location.href=FB_URL;}}}
$('mFb').onclick=openFb;$('setFb').onclick=openFb;
$('pauseBtn').onclick=togglePause;if($('camBtn'))$('camBtn').onclick=()=>{/* (١٢-١٢) زرار الكاميرا اتشال من شريط الماتش — الحماية دي عشان الشريط يفضل شغال */const n=((+App.settings.cam||0)+1)%5;App.settings.cam=n;try{store();}catch(e){}const m=App.match;if(m)m.banner={t:'الكاميرا: '+['بث تلفزيوني','قريبة','واسعة','ورا لاعبي','تكتيكية'][n],life:1.2,small:true};};$('paRes').onclick=togglePause;
$('paQuit').onclick=()=>{const m=App.match;$('pause').classList.remove('on');if(!m)return;if(App.quick||!App.c){App.match=null;Comm.stop();SFX.rain(false);show('title');return;}m.paused=false;const r=m.result();r.score=[0,3];r.events.push({type:'goal',team:1,min:90,name:'انسحاب'});finishFix(r,false);};
$('skipBtn').onclick=()=>{if(App.match)App.match.skip();};

/* ---------- touch controls ---------- */
(function(){const z=$('joyZone'),base=$('joyBase'),knob=$('joyKnob');let R0=56,JS=1;/* (v290) JS = مقياس حجم العصا (إعداد حجم الأنالوج)، R0 نصف قطر السحب بعد المقياس */
 z.addEventListener('pointerdown',e=>{e.preventDefault();SFX.init();if(Input.joy){let live=false;try{live=z.hasPointerCapture(Input.joy.id);}catch(_){}if(live)return;Input.joy=null;Input.jx=Input.jy=0;knob.style.transform='';}const r=z.getBoundingClientRect();JS=clamp(+App.settings.joySize||1,.8,1.4);R0=56*JS;if(App.settings.joyFix){/* (v290) أنالوج ثابت: العصا في مكانها دايماً، والسحب بيتحسب من مركزها، واللمس لازم يكون عليها (أو قريب منها) */const br=base.getBoundingClientRect(),bx=br.left+br.width/2,by=br.top+br.height/2;if(hyp(e.clientX-bx,e.clientY-by)>br.width*.5*1.8)return;Input.joy={id:e.pointerId,cx:bx,cy:by};{const dx=e.clientX-bx,dy=e.clientY-by,d=hyp(dx,dy);if(d>3){const q=Math.min(d,R0)/d;knob.style.transform=`translate(${dx*q/JS}px,${dy*q/JS}px)`;}}}else{Input.joy={id:e.pointerId,cx:e.clientX,cy:e.clientY};base.style.left=(e.clientX-r.left)+'px';base.style.top=(e.clientY-r.top)+'px';}try{z.setPointerCapture(e.pointerId);}catch(_){}});
 z.addEventListener('pointermove',e=>{const j=Input.joy;if(!j||j.id!==e.pointerId)return;let dx=e.clientX-j.cx,dy=e.clientY-j.cy;const d=hyp(dx,dy);if(d>R0){dx*=R0/d;dy*=R0/d;}knob.style.transform=`translate(${dx/JS}px,${dy/JS}px)`;{const m=d>R0?1:d/R0,dz=.1,k=m<dz?0:(m-dz)/(1-dz)/(m||1);Input.jx=dx/R0*k*(d>R0?1:1);Input.jy=dy/R0*k;}});/* v214: منطقة ميتة 10% عشان العصا ماتسحبش اللاعب لوحدها */
 const end=e=>{const j=Input.joy;if(!j||j.id!==e.pointerId)return;Input.joy=null;Input.jx=Input.jy=0;knob.style.transform='';};z.addEventListener('pointerup',end);z.addEventListener('pointercancel',end);z.addEventListener('lostpointercapture',end);
 const bind=(id,down,up)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();SFX.init();b.classList.add('act');down();try{b.setPointerCapture(e.pointerId);}catch(_){}});const u=()=>{b.classList.remove('act');up&&up();};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('contextmenu',e=>e.preventDefault());};
 /* v333: حركات الأزرار: جري (O) بالضغط المطوّل، تمرير (X) ضغطة = أرضي واسحب لفوق = عرضية، تسديد (S) اضغط وامسك للقوة واسحب لفوق = لفّة، مهارة (M) ضغطة = تلقائي واسحب في اتجاه من الأربعة */
 const SW=18;/* حد السحب بالبكسل */
 const gb=(id,o)=>{const b=$(id);let st=null;
  b.addEventListener('pointerdown',e=>{e.preventDefault();SFX.init();if(st&&st.id!==e.pointerId)return;st={id:e.pointerId,x:e.clientX,y:e.clientY,done:false,tm:null};b.classList.add('act');try{b.setPointerCapture(e.pointerId);}catch(_){}o.down&&o.down(st);});
  b.addEventListener('pointermove',e=>{if(!st||st.id!==e.pointerId)return;o.move&&o.move(st,e.clientX-st.x,e.clientY-st.y);});
  const u=e=>{if(!st||(e&&e.pointerId!=null&&st.id!==e.pointerId))return;const s0=st;st=null;b.classList.remove('act');if(s0.tm){clearTimeout(s0.tm);s0.tm=null;}o.up&&o.up(s0);};
  b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('lostpointercapture',u);b.addEventListener('contextmenu',e=>e.preventDefault());};
 const hasBall=()=>{const m=App.match;return !!(m&&m.human&&m.human.ctrl&&m.ball.owner===m.human.ctrl);};
 /* جري */
 bind('bO',()=>Input.down('O'),()=>Input.up('O'));/* (v407) عمر: زرار العرضية رجع زي ما كان؛ الجري بقى من العصا */
 /* تمرير */
 gb('bX',{down:st=>{st.has=hasBall();if(!st.has){st.done=true;st.imm=true;Input.down('X');return;}/* v341: التمرير بالكورة بيتحدد وقت رفع الإصبع (ضغطة أو سحب)، مفيش مؤقت 220ms */},
  move:(st,dx,dy)=>{if(st.tap||st.imm||!st.has)return;if(dy<=-SW){st.sw=Math.max(st.sw||0,-dy);st.done=true;if(st.tm){clearTimeout(st.tm);st.tm=null;}}else if(dy>=SW&&!st.sw){st.thru=true;st.done=true;if(st.tm){clearTimeout(st.tm);st.tm=null;}}},
  up:st=>{if(st.imm||st.tap){Input.up('X');return;}if(st.thru&&!st.sw){Input.down('T');Input.up('T');return;}if(st.sw){Input.xcPow=clamp(.4+(st.sw-SW)/90,.4,1);Input.push('Xc');return;}if(st.has){Input.down('X');Input.up('X');}}});
 /* تسديد */
 /* (v408، عمر 6:02) الساقطة على سحب زرار التسديد لفوق وانت بتشحن (مكانها القديم كان المثلث). مفيش سحب تاني على الزرار ده فمفيش تعارض */
 gb('bS',{down:st=>{Input.down('S');st.chip=false;},move:(st,dx,dy)=>{if(st.chip||st.done)return;if(dy<=-SW){st.chip=true;st.done=true;Input.push('Schip');}},up:st=>{Input.up('S');}});
 /* مهارة */
 gb('bM',{down:()=>{},move:(st,dx,dy)=>{if(st.done)return;const ax=Math.abs(dx),ay=Math.abs(dy);if(Math.max(ax,ay)<22)return;st.done=true;Input.mdir=ay>=ax?(dy<0?'up':'down'):(dx<0?'left':'right');Input.down('M');Input.up('M');},
  up:st=>{if(!st.done){Input.mdir=null;Input.down('M');Input.up('M');}}});
 /* (v407) المثلث = بينية زي الأصل؛ R2 زرار صغير لوحده (تسديدة لفّة) */
 const r2Down=()=>{Input.down('S');};
 const r2Up=()=>{Input.push('Sfin');setTimeout(()=>Input.up('S'),60);};
 bind('bT',()=>Input.down('T'),()=>Input.up('T'));applyBtnLook();applyOffside();/* (v364) تطبيق شكل الأزرار وحالة التسلل من أول ما اللعبة تفتح */
 wireSeg('offsideSeg',offsideGet,offsideSet,applyOffside);
 {const pls=$('btnLookSegP');if(pls){const sync=()=>{const cur=btnLookGet();pls.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===cur));};sync();pls.querySelectorAll('button').forEach(b=>{b.onclick=()=>{btnLookSet(b.dataset.v);applyBtnLook();sync();};});}}/* (v364) نفس الاختيار جوه قائمة البوز، بيتطبق فوراً */
 /* v333: تعديل أماكن الأزرار (محفوظ في مفتاح منفصل masiret-btnpos، مش في ملف الحفظ). الإزاحة بالبكسل من المكان الافتراضي */
 const BPK='masiret-btnpos',BIDS=['bT','bO','bX','bS','bM','bF'];
 const bpGet=()=>{try{const o=JSON.parse(localStorage.getItem(BPK)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}};
 const bpSet=o=>{try{if(o&&Object.keys(o).length)localStorage.setItem(BPK,JSON.stringify(o));else localStorage.removeItem(BPK);}catch(e){}};
 const defPos=el=>{const keep=[el.style.right,el.style.bottom];el.style.right='';el.style.bottom='';const cs=getComputedStyle(el),r=[parseFloat(cs.right)||0,parseFloat(cs.bottom)||0];el.style.right=keep[0];el.style.bottom=keep[1];return r;};
 const bpApply=()=>{const o=bpGet();for(const id of BIDS){const el=$(id);if(!el)continue;el.style.right='';el.style.bottom='';const p=o[id];if(p&&isFinite(p[0])&&isFinite(p[1])){const d=defPos(el);el.style.right=(d[0]-p[0])+'px';el.style.bottom=(d[1]-p[1])+'px';}}};
 /* v340: أحجام الأزرار (مفتاح منفصل masiret-btnsz، معامل تكبير لكل زرار) */
 const BSK='masiret-btnsz',bsGet=()=>{try{const o=JSON.parse(localStorage.getItem(BSK)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}};
 const bsSet=o=>{try{if(o&&Object.keys(o).length)localStorage.setItem(BSK,JSON.stringify(o));else localStorage.removeItem(BSK);}catch(e){}};
 const bsApply=()=>{const o=bsGet();for(const id of BIDS){const el=$(id);if(!el)continue;const f=+o[id];el.style.scale=(isFinite(f)&&f>0)?String(clamp(f,.5,2)):'';}};
 /* v342: الافتراضي اتغيّر. اللي حفظ مكان/حجم بنفسه يفضل بالظبط في مكانه وحجمه (بنحوّل الإزاحة لقيم من الافتراضي الجديد، مرة واحدة) */
 try{const MK='masiret-btnmig342';if(!localStorage.getItem(MK)){const OD={bS:[73,153,143],bX:[257,91,117],bO:[94,35,100],bM:[428,39,100],bF:[218,228,78]},ND={bS:[360,171,101],bX:[257,91,117],bO:[163,172,101],bM:[254,226,100],bF:[345,272,91]};const po=bpGet(),so=bsGet();let ch=0;for(const id of BIDS){if(!OD[id])continue;if(po[id]&&isFinite(po[id][0])){po[id]=[Math.round(po[id][0]+ND[id][0]-OD[id][0]),Math.round(po[id][1]+ND[id][1]-OD[id][1])];ch=1;}if(+so[id]>0){so[id]=+(so[id]*OD[id][2]/ND[id][2]).toFixed(2);ch=1;}}if(ch){bpSet(po);bsSet(so);}localStorage.setItem(MK,'1');}}catch(e){}
 try{const MK='masiret-btnmig343';if(!localStorage.getItem(MK)){const OD={bS:[360,171,101],bX:[257,91,117],bO:[163,172,101],bM:[254,226,100],bF:[345,272,91]},ND={bS:[268,164,101],bX:[156,82,117],bO:[52,173,101],bM:[150,232,100],bF:[251,276,91]};const po=bpGet(),so=bsGet();let ch=0;for(const id of BIDS){if(!OD[id])continue;if(po[id]&&isFinite(po[id][0])){po[id]=[Math.round(po[id][0]+ND[id][0]-OD[id][0]),Math.round(po[id][1]+ND[id][1]-OD[id][1])];ch=1;}if(+so[id]>0){so[id]=+(so[id]*OD[id][2]/ND[id][2]).toFixed(2);ch=1;}}if(ch){bpSet(po);bsSet(so);}localStorage.setItem(MK,'1');}}catch(e){}
 try{const MK='masiret-btnmig351';if(!localStorage.getItem(MK)){const po=bpGet();if(po.bF){delete po.bF;bpSet(po);}localStorage.setItem(MK,'1');}}catch(e){} try{const MK='masiret-btnmig356';if(!localStorage.getItem(MK)){const po=bpGet();if(po.bF){delete po.bF;bpSet(po);}localStorage.setItem(MK,'1');}}catch(e){} /* (v356) R2 اتنقل ما بين المهارة والتدخل: مكانه المحفوظ بيتشال مرة واحدة */ /* (v351) R2 اتنقل تحت: مكانه المحفوظ القديم بيتشال مرة واحدة */
 const bpApply0=bpApply;
 gb('bF',{down:()=>{r2Down();},up:()=>{r2Up();}});/* (v407) R2: تسديدة لفّة */
 /* (v357) R2 بيتحط وقت التشغيل في الفراغ بين زرار البينية وزرار التسديد على حسب أماكنهم الفعلية على الشاشة */
 const placeR2=()=>{try{const F=$('bF'),M=$('bT'),S=$('bS'),box=$('btns');if(!F||!M||!S||!box)return;if(bpGet().bF)return;if(!M.offsetWidth||!S.offsetWidth)return;
  const W=box.offsetWidth,H=box.offsetHeight,br=box.getBoundingClientRect(),sc=(br.width/W)||1;
  const circ=e=>{const w=e.offsetWidth*(parseFloat(e.style.scale)||1);return{x:e.offsetLeft+e.offsetWidth/2,y:e.offsetTop+e.offsetHeight/2,r:w/2};};
  const obs=[...box.querySelectorAll('.cb')].filter(e=>e!==F&&e.offsetWidth>0&&getComputedStyle(e).display!=='none').map(circ);
  const m=circ(M),t=circ(S),rF=((F.offsetWidth||48)/2+4)*(parseFloat(F.style.scale)||1);
  const ok=(x,y)=>{for(const o of obs)if(Math.hypot(x-o.x,y-o.y)<o.r+rF+4)return false;const vx=br.left+x*sc,vy=br.top+y*sc,rr=rF*sc;return vx-rr>=2&&vx+rr<=innerWidth-2&&vy-rr>=46&&vy+rr<=innerHeight-2;};
  let best=null;const mx=(m.x+t.x)/2,my=(m.y+t.y)/2,dx=t.x-m.x,dy=t.y-m.y,dl=Math.hypot(dx,dy)||1,nx=-dy/dl,ny=dx/dl;
  for(let k=0;k<=24&&!best;k++){const r=k*4;for(const sg of (k?[1,-1]:[0])){const x=mx+nx*r*sg,y=my+ny*r*sg;if(ok(x,y)){best={x,y};break;}}}
  if(!best)return;const fw=F.offsetWidth||70,fh=F.offsetHeight||70;F.style.right=(W-best.x-fw/2)+'px';F.style.bottom=(H-best.y-fh/2)+'px';F.style.left='';F.style.top='';}catch(e){}};
 window.__placeR2=placeR2;addEventListener('resize',()=>setTimeout(placeR2,60));setInterval(()=>{const hd=$('hud');if(hd&&hd.classList.contains('on'))placeR2();},1500);
 window.__bpApply=()=>{bpApply0();bsApply();placeR2();};bpApply0();bsApply();setTimeout(placeR2,0);
 const bpOpen=()=>{if($('btnEd'))return;const sc=clamp(+App.settings.controlScale||.8,.5,1.2);const cur=bpGet();const sz0=bsGet();let selId=null;const ov=document.createElement('div');ov.id='btnEd';
  ov.innerHTML='<div class="bedT">اسحب الأزرار للمكان اللي يريحك</div><div class="bedB"><button class="cbtn" id="bedOk">تم</button><button class="cbtn" id="bedMn">－ أصغر</button><button class="cbtn" id="bedPl">＋ أكبر</button><button class="cbtn" id="bedRs">رجوع للافتراضي</button></div><div class="bedH">اضغط على زرار علشان تختاره، وبعدين كبّره أو صغّره</div><div id="bedS"></div>';document.body.appendChild(ov);
  const stage=$('bedS');stage.style.transform='scale('+sc+')';const st={};
  for(const id of BIDS){const real=$(id);if(getComputedStyle(real).display==='none')continue;const d=defPos(real),p=document.createElement('div');p.className=real.className.replace(/\b(dim|act|glow)\b/g,'')+' bedBtn';p.innerHTML=real.innerHTML.replace(/ id="[^"]*"/g,'');p.dataset.id=id;{const cs=getComputedStyle(real);p.style.width=cs.width;p.style.height=cs.height;p.style.background=cs.backgroundColor;p.querySelectorAll('i').forEach(q=>q.remove());const sp0=p.querySelector('span'),rs=real.querySelector('span');if(sp0&&rs)sp0.style.fontSize=getComputedStyle(rs).fontSize;}{const sp=p.querySelector('span');if(sp)sp.textContent={bT:'بينية',bO:'جري',bX:'تمرير',bS:'تسديد',bM:'مهارة',bF:'لفّة R2'}[id];}const o=cur[id]||[0,0];st[id]={d:d,o:o.slice(),s:(+sz0[id]>0?+sz0[id]:1)};p.style.scale=String(st[id].s);p.style.right=(d[0]-o[0])+'px';p.style.bottom=(d[1]-o[1])+'px';stage.appendChild(p);
   let g=null;p.addEventListener('pointerdown',e=>{e.preventDefault();selId=id;stage.querySelectorAll('.bedBtn').forEach(q=>q.classList.toggle('sel',q===p));g={id:e.pointerId,x:e.clientX,y:e.clientY,o:st[id].o.slice()};try{p.setPointerCapture(e.pointerId);}catch(_){}p.classList.add('act');});
   p.addEventListener('pointermove',e=>{if(!g||g.id!==e.pointerId)return;const dx=(e.clientX-g.x)/sc,dy=(e.clientY-g.y)/sc;const prev=st[id].o.slice();st[id].o=[g.o[0]+dx,g.o[1]+dy];p.style.right=(d[0]-st[id].o[0])+'px';p.style.bottom=(d[1]-st[id].o[1])+'px';const r=p.getBoundingClientRect();if(r.left<4||r.top<4||r.right>innerWidth-4||r.bottom>innerHeight-4){st[id].o=prev;p.style.right=(d[0]-prev[0])+'px';p.style.bottom=(d[1]-prev[1])+'px';}});
   const up=e=>{if(!g)return;g=null;p.classList.remove('act');};p.addEventListener('pointerup',up);p.addEventListener('pointercancel',up);}
  $('bedOk').onclick=()=>{const so={};for(const id of BIDS){if(st[id]&&Math.abs(st[id].s-1)>.01)so[id]=+st[id].s.toFixed(2);}bsSet(so);const o={};for(const id of BIDS){if(!st[id])continue;const v=st[id].o;if(Math.abs(v[0])>.5||Math.abs(v[1])>.5)o[id]=[Math.round(v[0]),Math.round(v[1])];}bpSet(o);ov.remove();window.__bpApply();};
  const bz=dl=>{if(!selId||!st[selId])return;st[selId].s=clamp(+(st[selId].s+dl).toFixed(2),.5,2);stage.querySelector('[data-id='+selId+']').style.scale=String(st[selId].s);};$('bedMn').onclick=()=>bz(-.1);$('bedPl').onclick=()=>bz(.1);
  $('bedRs').onclick=()=>{for(const id of BIDS){if(!st[id])continue;st[id].s=1;stage.querySelector('[data-id='+id+']').style.scale='1';st[id].o=[0,0];const p=stage.querySelector('[data-id='+id+']');p.style.right=st[id].d[0]+'px';p.style.bottom=st[id].d[1]+'px';}};};
 $('btnEdOpen').onclick=bpOpen;$('btnEdReset').onclick=()=>{bpSet({});bsSet({});window.__bpApply();toast('رجعت أماكن الأزرار للوضع الافتراضي');};
})();
let lastMode='';function updButtons(force){const m=App.match;if(!m)return;const kn=$('joyKnob');kn.classList.toggle('spr',hyp(Input.jx,Input.jy)>.9||Input.sprint);if(!m.human)return;const h=m.human,b=m.ball;if(h.auto){if(lastMode!=='auto'){lastMode='auto';['X','O','T','S'].forEach(k=>{$('l'+k).textContent='—';$('b'+k).classList.add('dim');});$('bM').classList.add('dim');$('bM').classList.remove('glow');updButtons._att=false;updButtons._gl=false;$('hud').classList.remove('def');}return;}if(!h.ctrl)return;const has=b.owner===h.ctrl;const teamPoss=b.owner&&b.owner.team.idx===h.team;const rk=m.restartKind;
 const mode=has?(h.ctrl.role==='GK'?(rk==='gk'?'gkick':'gk'):rk==='pen'?'pen':rk==='throw'?'throw':rk==='corner'?'corner':'att'):teamPoss?(h.lock?'call':'sup'):(!b.owner&&m.sqMode&&m.sqMode(h.ctrl)==='ft'?'air':'def');
 {const bm=$('bM'),att=mode==='att';if(att!==updButtons._att){updButtons._att=att;bm.classList.toggle('dim',!att);}let gl=false;if(att)try{gl=!!m.skillTarget(h.ctrl,4.2)||(m.phase==='play'&&!m.restartKind&&b.owner===h.ctrl);}catch(e){}/* (v258) الزرار بينور طالما الكورة معاه — بقى شغال من غير مدافع كمان */if(gl!==updButtons._gl){updButtons._gl=gl;bm.classList.toggle('glow',gl);}}
 if(mode===lastMode&&!force)return;lastMode=mode;
 // [✕, ○, △, □]
 const L0={air:['تمرير','تشتيت','—','تسديد/راس'],att:['تمرير','عرضية','بينية','تسديد'],sup:['تمرير','عرضية','بينية','تسديد'],def:['ضغط','افتكاك','زميل يضغط','زحلقة'],call:['اطلب الكورة','—','—','—'],pen:['—','—','—','سدّد'],throw:['رمية قصيرة','رمية طويلة','رمية لقدام','—'],corner:['قصيرة','عرضية','—','—'],gk:['رمية/باص','شوطة طويلة','بينية','إبعاد'],gkick:['قصيرة','طويلة','بينية','إبعاد']}[mode];
 ['X','O','T','S'].forEach((k,i)=>{$('l'+k).textContent=L0[i];$('b'+k).classList.toggle('dim',(L0[i]==='—'||mode==='sup')&&k!=='O');{const sp9=$('l'+k);sp9.style.fontSize='';const fs9=parseFloat(getComputedStyle(sp9).fontSize)||24,n9=(L0[i]||'').length;if(n9>6)sp9.style.fontSize=Math.max(11,fs9*6/n9)+'px';}$('b'+k).dataset.h=(mode==='att'||mode==='sup')?({X:'ضغطة: تمريرة أرضية',O:'اضغط وامسك: عرضية',S:'اضغط وامسك: قوة'}[k]||''):'';});$('hud').classList.toggle('def',mode==='def');}
$('paHelp').onclick=()=>{const H=$('helpP');H.classList.toggle('hidden');const sv=id=>$(id).querySelector('svg').outerHTML;H.innerHTML=`<div class="help"><b></b><b>في الهجوم</b><b>في الدفاع</b>${sv('bX')}<span>تمرير أرضي (اسحب لفوق: عرضية، اسحب لتحت: بينية)</span><span>ضغط على حامل الكورة (اضغط مطوّل)</span>${sv('bO')}<span>عرضية (اضغط وامسك للقوة)</span><span>افتكاك (بعيد عن الكورة = زحلقة)</span>${sv('bT')}<span>تمريرة بينية</span><span>زميل يضغط معاك (اضغط مطوّل)</span>${sv('bS')}<span>تسديد (اضغط مطوّل للقوة، اسحب لفوق وانت بتشحن: ساقطة · R2: لفّة)</span><span>تدخل / زحلقة</span>${sv('bM')}<span>مهارة: ضغطة = تلقائي، اسحب لفوق/تحت/يمين/شمال = حركة محددة</span><span>—</span></div><div class="sub" style="margin-top:8px"><b>السرعة من الجويستيك:</b> كل ما تسحبه أكتر اللاعب يجري أسرع، ولآخره = أقصى سرعة (بتستهلك لياقة).</div><div class="sub" style="margin-top:8px"><b>تسديدة وهمية:</b> وانت بتشحن التسديد دوس <b>تمرير</b> قبل ما تسيب، اللاعب هيعمل إنه هيشوط والمدافع القريب ممكن يصدّق ويقع. <b>دراع تحكم بلوتوث</b> مدعوم: A تمرير، X تسديد، B عرضية، Y بينية، LB تسديدة لفّة، RT جري (ضغطة سريعة = لمسة طويلة)، Start إيقاف.</div><div class="sub" style="margin-top:8px">مهارة تغيير الاتجاه: وأنت ماشي بسرعة متوسطة وقصادك مدافع قريب، غيّر اتجاه الجويستيك للجنب بوضوح. لمسة قصيرة من غير حصانة، والمدافع يقدر ياخدها. لتسديدة اللفّة: دوس R2 (الزرار الصغير) بدل □، أو اشحن □ ودوس R2 قبل ما تسيب. والساقطة: اشحن □ واسحب لفوق على نفس الزرار قبل ما تسيب. وانت بتسدّد هتشوف دايرة على المرمى بتوريك الكورة رايحة فين: زق الجويستيك فوق/تحت عشان تغيّر الركن. لو سبته، التسديدة بتروح أوتوماتيك بعيد عن الحارس. التبديل للاعب الأقرب للكورة أوتوماتيك.</div><div class="sub" style="margin-top:8px"><b>زرار مهارة (الدايرة الدهبي في نص الأزرار):</b> وانت ماشي بالكورة دوس مهارة في أي وقت. لو قصادك مدافع (لحد ٤ متر تقريباً) بيختار حركة مناسبة للموقف: ستيب أوفر، أو خداع جسم لما المدافع يكون داخل من جنب. خداع الجسم بيتفتح عند مستوى مهارة 2 وتقدر تجهزه من صفحة اللاعب. اسحب يمين للستيب أوفر المزدوج، شمال للإلاستيكو، فوق للروليت، وتحت لسحب الكرة. نسبة النجاح بتزيد حسب مهارة تجاوز المدافع والمراوغة والرشاقة، ولو فشلت المدافع ممكن ياخد الكورة. ولو مفيش مدافع بيعمل حركة والكورة تتقدّم قدّامك وتفضل معاك. الزرار بينور دهب طالما الكورة معاك. من الكيبورد: حرف M · من الدراع: زرار LT. ومهاجمو الفريقين بيستخدموها لوحدهم كمان.</div>`;};

/* ---------- HUD ---------- */
let hudCache='';function hud(m){const ph=m.phase;const H=$('hud');H.classList.toggle('cine',ph==='intro'||ph==='replay');
 // أزرار التحكم والجويستيك بتختفي وقت الجون والإعادة والاحتفال ورجوع اللاعيبة لأماكنهم، وترجع مع بداية اللعب
 const noC=ph==='goal'||ph==='replay'||ph==='intro'||ph==='end'||ph==='half'||!!m.walk||!!m.benchWaiting||m.subPause>0;if(noC!==H.classList.contains('noctl')){H.classList.toggle('noctl',noC);if(noC){Input.clear();Input.joy=null;const kn=$('joyKnob');if(kn)kn.style.transform='';}}H.classList.toggle('intro',ph==='intro');H.classList.toggle('replay',ph==='replay');
 {const SB=m.subBoard,el=$('subBoard');const id=SB?SB.id:0;if(el&&el._id!==id){el._id=id;if(SB){const T=m.t[SB.team];$('sbK').style.background=T.kit[0];$('sbTm').textContent=T.short||T.name;$('sbO').textContent=SB.o;$('sbI').textContent=SB.i;$('sbON').textContent=lastName(SB.on);$('sbIN').textContent=lastName(SB.inn);el.classList.remove('on');void el.offsetWidth;el.classList.add('on');}else el.classList.remove('on');}}
 const bn=m.banner;const s=`${m.score[0]}|${m.score[1]}|${m.minute()}|${bn?bn.t+(bn.s||''):''}|${ph}`;if(s===hudCache)return;hudCache=s;
 {let a=m.t[0].short,b2=m.t[1].short;if(a===b2){a=(m.t[0].name||a).split(' ')[0];b2=(m.t[1].name||b2).split(' ')[0];if(a===b2){a=m.t[0].name;b2=m.t[1].name;}}$('hA').textContent=a;$('hB').textContent=b2;}$('kA').style.background=m.t[0].kit[0];$('kB').style.background=m.t[1].kit[0];{const cA=$('cA'),cB=$('cB');if(typeof crestSVG==='function'&&cA&&(cA._n!==m.t[0].name||cB._n!==m.t[1].name)){cA._n=m.t[0].name;cB._n=m.t[1].name;cA.innerHTML=crestSVG(cA._n);cB.innerHTML=crestSVG(cB._n);}}$('sc').textContent=m.score[0]+' - '+m.score[1];$('clk').textContent=m.clock();
 const el=$('banner');if(bn&&ph!=='replay'){el.className='on'+(bn.small?' small':'')+(bn.card?' card':'')+(bn.goal?' goal'+(bn.team===0?'':' opp'):'');$('bnCard').style.background=bn.card==='yellow'?'#F5C542':'#E53935';$('bnT').textContent=bn.t;$('bnS').textContent=bn.s||'';}else el.className='';}

/* ---------- LOOP ---------- */
let cv=$('game');const ov=$('ov'),octx=ov.getContext('2d'),renderBudget=new RenderBudget();let ctx=null,R3=null,gfxReady=false;let CW=0,CH=0;
/* (v292) رجّع الرسم لو الـ WebGL ضاع ومرجعش لوحده: على موبايلات كتير «webglcontextrestored» مبيجيش أبداً
   (أو بيفشل)، فالكانفس بيفضل ميت والشاشة بيضا والماتش شغال في الخلفية (المشكلة اللي بتلاحظ لما النت يقطع).
   الحل: بعد 2.5 ث من غير رجوع، نبدّل عنصر الكانفس نفسه بواحد جديد ونبني الـ R3D عليه. الحفظ والماتش مش بيتلمسوا. */
/* (v294) لو بناء موديلات اللاعيبة (الريج) فشل بهدوء وقت فتح الرسم أو بعد رجوع الـ GL — بيحصل على بعض الدرايفرات —
   اللاعيبة بتفضل «عرايس خشب» (الرسم الاحتياطي البسيط) لآخر الجلسة من غير ما حد يعرف. نحاول نبنيه تاني 3 مرات قبل ما نستسلم. */
function skinFix(n){if(!R3||R3.skin||typeof Skel==='undefined'||!Skel||(typeof SafeGL!=='undefined'&&SafeGL.on))return;n=n||0;if(n>=3){try{__bc('gl-skin-dead');}catch(e){}return;}
 try{__bc('gl-skin-retry');}catch(e){}
 setTimeout(()=>{const r=R3;try{if(r&&!r.skin)r.initSkin();if(r&&r.skin){try{__bc('gl-skin-ok');}catch(e){}return;}}catch(e){console.warn('skin retry failed',e);}skinFix(n+1);},1500);}
function attachGL(){cv.addEventListener('webglcontextlost',e=>{e.preventDefault();App._glLost=true;setTimeout(()=>{if(App._glLost&&gfxReady)glRecover();},2500);});
 cv.addEventListener('webglcontextrestored',()=>{try{if(!R3){App._glLost=false;return;}R3=null;R3=new R3D(cv);App._glLost=false;resize();skinFix();}catch(err){console.warn('gl restore failed',err);glRecover();}});}
function glRecover(){if(App._glRec||!gfxReady||App._gl2D)return;
 /* (v2fix) سقف محاولات الاسترجاع: 3 مرات في الجلسة، بعدها بنكمّل بالرسم ثنائي الأبعاد بدل ما نفضل نعمل كانفس وكونتكست جديد كل 5 ث للأبد */
 if((App._glRecN=(App._glRecN||0)+1)>3){try{__bc('gl-recover-giveup');}catch(e){}App._glLost=false;glFallback2D(new Error('gl recover attempts exceeded'));return;}
 App._glRec=true;try{__bc('gl-recover');}catch(e){}
 try{R3=null;const nc=document.createElement('canvas');nc.id=cv.id;nc.className=cv.className;const st=cv.getAttribute('style');if(st)nc.setAttribute('style',st);cv.parentNode.replaceChild(nc,cv);cv=nc;attachGL();R3=new R3D(cv);App._glLost=false;resize();skinFix();}
 /* (v2fix) لو بناء الرندرر الجديد فشل، الكانفس الجديد بيفضل كانفس WebGL ففرع الرسم 2D مبيشتغلش عليه أبداً (الملعب واللاعيبة بيختفوا): بنتحول للرسم 2D على طول بدل ما نسيب R3 فاضي */
 catch(err){console.warn('gl recover failed',err);glFallback2D(err);}
 finally{App._glRec=false;if(App._glLost)setTimeout(glRecover,5000);}}
/* (v298) لو الـ GL ضاع من غير ما حدث «webglcontextlost» يتبعت (بيحصل على بعض الأجهزة: الملعب واللاعيبة بيختفوا والـ HUD والمطر باقيين): فحص كل 3 ث على حالة الكونتكست نفسها وبنستعمل نفس الاسترجاع */
setInterval(()=>{try{if(gfxReady&&R3&&R3.gl&&!App._glRec&&R3.gl.isContextLost()){App._glLost=true;glRecover();}}catch(e){}},3000);
/* (v206) كود الـ3D (rig/kittex/stad3d/skel/render3d = أكتر من 6 ميجا) بيتحمّل بعد ما القائمة تظهر وتشتغل، مش قبلها: الموبايلات الضعيفة كانت بتقعد ثواني متجمدة وهي بتقرأ الملفات دي قبل ما أي زرار يشتغل */
function load3D(){return new Promise(res=>{const L=['rig','v105-hand-finger-length-fix','v109-hand-weight-safety','moves2','kittex','stad3d','stadgen','skel','v106-rig-integrity','v109-rig-integrity','render3d'];let i=0;const nx=()=>{if(i>=L.length)return res(true);const f=L[i++];const s=document.createElement('script');s.src='js/'+f+'.js?v='+(f==='skel'?109:f==='v105-hand-finger-length-fix'?105:f==='v109-hand-weight-safety'?109:f==='v106-rig-integrity'?106:f==='v109-rig-integrity'?109:42);s.async=false;s.onload=()=>{try{__bc('js:'+f);}catch(e){}if(f==='skel'){if(window.__V105_VERIFY_RIG){try{window.__V105_VERIFY_RIG();}catch(e){console.warn('V105 rig verification skipped',e);}}if(window.__V109_VERIFY_HAND){try{window.__V109_VERIFY_HAND();}catch(e){console.warn('V109 hand verification skipped',e);}}if(window.__V79_VERIFY_RIG){try{window.__V79_VERIFY_RIG();}catch(e){console.warn('V79 rig verification skipped',e);}}if(window.__V90_VERIFY_RIG){try{window.__V90_VERIFY_RIG();}catch(e){console.warn('V90 rig verification skipped',e);}}}setTimeout(nx,40);};s.onerror=()=>res(false);document.head.appendChild(s);};nx();});}
/* (v411) خطة نجاة: لو الرسم 3D فشل أثناء اللعب (مش عند التشغيل) بنحوّل نفس الكانفس للرسم 2D بدل شاشة فاضية. مش بيلمس الحفظ ولا الإعدادات */
function glFallback2D(err){if(App._gl2D)return;App._gl2D=true;try{__bc('gl2d:'+((err&&err.message)||err));}catch(e){}try{if(R3&&R3.gl){const l=R3.gl.getExtension('WEBGL_lose_context');if(l)l.loseContext();}}catch(e){}R3=null;App._rf=0;/* (v2fix) بنلغي علامة ضياع الـGL، وإلا سلسلة glRecover كل 5 ث هتفضل شغالة وتبدّل كانفس الرسم 2D بواحد WebGL تاني */App._glLost=false;try{ctx=cv.getContext('2d');}catch(e){ctx=null;}
 if(!ctx){try{const nc=document.createElement('canvas');nc.id=cv.id;nc.className=cv.className;const st=cv.getAttribute('style');if(st)nc.setAttribute('style',st);cv.parentNode.replaceChild(nc,cv);cv=nc;ctx=cv.getContext('2d');}catch(e){}}
 /* (v2fix) الكانفس الجديد بيبدأ بمقاس 300×150 وذاكرة resize فاكرة المقاس القديم فمكانش بيتظبط: بنصفّرها عشان resize يظبطه من جديد */resize._ow=resize._oh=resize._dpr=0;
 try{resize();}catch(e){}try{if(typeof toast==='function')toast('الرسم ثلاثي الأبعاد وقف على الموبايل ده — بنكمل بالرسم البسيط');}catch(e){}}
function initGfx(){if(gfxReady||App._g3)return;App._g3=1;try{__bc('gfx-start');}catch(e){}
 /* v30: لا نترك المباراة معلّقة لو WebView لم يُكمل تحميل أحد ملفات 3D. بعد المهلة نفعّل الرسم 2D ونكمل المحاكاة والتحكم. */
 const loadGuard=new Promise(resolve=>setTimeout(()=>resolve(false),12000));
 Promise.race([load3D(),loadGuard]).then(ok=>{gfxReady=true;try{__bc(ok?'gfx-scripts':'gfx-fail-or-timeout');}catch(e){}try{if(!ok)throw new Error('3D loading timeout or failed');R3=new R3D(cv);skinFix();try{__bc('gfx-ready');}catch(e0){}}catch(e){console.warn('3D غير جاهز، التحويل للرسم ثنائي الأبعاد',e);R3=null;ctx=cv.getContext('2d');if(!ctx){try{const nc=document.createElement('canvas');nc.id=cv.id;nc.className=cv.className;const st=cv.getAttribute('style');if(st)nc.setAttribute('style',st);cv.parentNode.replaceChild(nc,cv);cv=nc;ctx=cv.getContext('2d');}catch(e2){console.warn('2D fallback failed',e2);}}if(!ctx)try{if(window.__errBar)window.__errBar('2D fallback: '+(e&&e.message||e));}catch(_){}}
 attachGL();resize();});}
Promise.race([document.fonts&&document.fonts.load?document.fonts.load('800 34px Changa'):Promise.resolve(),new Promise(r=>setTimeout(r,1800))]).catch(()=>{}).then(()=>{/* (v208) الموبايلات الضعيفة: كود الـ3D (6 ميجا + بناء الرسم) كان بيشغّل الخيط الرئيسي ثواني بعد فتح اللعبة والأزرار ما بتستجيبش (شاشة سودا عليها الاسم). دلوقتي بيتحمّل أول ما تدخل شاشة الماتش بدل ما يتحمّل عند الفتح */try{__bc('menu-ready');}catch(e){}try{pgsInit();}catch(e){}/* (v217) خلفية الملعب ثلاثي الأبعاد بتتأجل لحد ما القائمة تفتح وتهدى (2.5 ث)، ولو الفتحة اللي فاتت وقفت وهي بتحمّلها بنتخطاها مرة واحدة (بتتحمّل أول ما تدخل ماتش) */const BOOT_3D=false;/* v219: الـ3D مبقاش بيتحمّل عند الفتح على أي موبايل (زي الموبايلات الضعيفة)، بيتحمّل أول ما تدخل ماتش. true = الرجوع للتحميل عند الفتح */if(BOOT_3D&&!renderBudget.weak){if(window.__bootPrevDied&&window.__bootPrevDied()){try{__bc('gfx-skipped');}catch(e){}}else{/* v219: التحميل بيستنى لحد ما اللاعب يبطّل يلمس الشاشة 1.5 ث (أو 25 ث حد أقصى) عشان الضغطات ما تضيعش وقت التجميد */let lt=0;try{addEventListener('pointerdown',()=>{lt=Date.now();},{capture:true,passive:true});}catch(e){}const t0=Date.now();const go=()=>{if(Date.now()-lt<1500&&Date.now()-t0<25000)return setTimeout(go,500);(window.requestIdleCallback||setTimeout)(()=>{try{initGfx();}catch(e){}},{timeout:1500});};setTimeout(go,2500);}}});
function resize(){/* (v360/ANR) مفيش تغيير مرئي: بنعيد ضبط مقاس الكانفس بس لما المقاس أو الـdpr يتغيّر فعلاً.
   قبل كده كل نداء كان بيعيّن cv.width/height حتى لو نفس القيمة، وده بيعيد تخصيص الـcanvas ويصفّر الرسم ويقدر يوقف الـmain thread
   على WebView أندرويد (ده اللي ظهر في تقرير ANR: futex جوه nSyncAndDrawFrame). */
 const dpr=renderBudget.dpr(window.devicePixelRatio);CW=innerWidth;CH=innerHeight;
 const ow=Math.round(CW*dpr),oh=Math.round(CH*dpr);
 if(ow!==resize._ow||oh!==resize._oh||dpr!==resize._dpr){resize._ow=ow;resize._oh=oh;resize._dpr=dpr;ov.width=ow;ov.height=oh;octx.setTransform(dpr,0,0,dpr,0,0);if(ctx){cv.width=ow;cv.height=oh;ctx.setTransform(dpr,0,0,dpr,0,0);}}}
addEventListener('resize',resize);
let last=performance.now();
const LOOP={acc:0};function frame(ts){/* (v360/ANR) الصفحة مش ظاهرة (اللاعب طلع من اللعبة أو الشاشة مقفولة): بنوقف الرسم بالكامل.
   مفيش أي تغيير مرئي (مفيش حد شايف الكانفس)، وبيقلل شغل الـGPU والـmain thread اللي بيظهر في تقرير ANR. */
 if(typeof document!=='undefined'&&document.hidden){frame._lt=ts;requestAnimationFrame(frame);return;}
 /* (v263) سقف الفريمات من الإعدادات: 30 = أبرد وبطارية أقل */if(App.settings.fps===30&&ts-(frame._lt||0)<29){requestAnimationFrame(frame);return;}frame._lt=ts;const raw=Math.max(0,(ts-last)/1000),dt=Math.min(.033,raw);last=ts;if(App.pres&&gfxReady&&R3){const pm=App.pres;if(!pm.hold)pm.presT=(pm.presT||0)+dt;try{R3.quality=renderBudget.level;R3.render(pm,CW,CH,renderBudget.dpr(window.devicePixelRatio),ts);}catch(e){console.error(e);}requestAnimationFrame(frame);return;}if(typeof CareerCeremony!=='undefined'&&CareerCeremony.active){requestAnimationFrame(frame);return;}FX.update(dt);const m=App.match||App.demo;
 if(m&&gfxReady){try{
  if(App.match&&(m.phase==='intro'||m.phase==='replay')){if(Input.take('Xd')|Input.take('Od')|Input.take('Td')|Input.take('Sd'))m.skip();Input.take('Su');Input.take('Xu');}
  if(App.match&&m.phase==='replay'&&!App.settings.replay)m.skip();if(App.match&&!m.paused){coachTick(App.match);commTick(App.match,dt);Stadium.tick(App.match,dt);App._iT=(App._iT||0)+dt;if(App._iT>.5){App._iT=0;instLive(App.match);}}
  padPoll();
  LOOP.auto=true;const nSt=simAdvance(m,raw,LOOP);/* (v131 A0) خطوات ثابتة 1/60 بدل خطوة واحدة بـ dt متغير */const rT0=performance.now();
  simLerp(m,LOOP,true);/* (recovery) الرسم بين الخطوتين، والأماكن الحقيقية بترجع بعد الرسم على طول */
  if(renderBudget.tick(dt,SafeGL.on?0:App.settings.gfx,!!App.match&&!m.paused&&m.phase==='play'))resize();
  try{if(R3){SafeGL.tick(ts);try{CrashHint.tick(ts);}catch(e){}R3.quality=renderBudget.level;R3.render(m,CW,CH,renderBudget.dpr(window.devicePixelRatio),ts);drawOverlay(octx,m,CW,CH,(x,y,z)=>R3.project(x,y,z,CW,CH));App._rf=0;}
  else if(ctx){m.render(ctx,CW,CH);octx.clearRect(0,0,CW,CH);FX.draw(octx,CW,CH,m);}}finally{simLerp(m,LOOP,false);}
  if(typeof GoalRec!=='undefined')GoalRec.frame();/* تحميل الهدف: نسخ الفريم للفيديو لو في تسجيل شغال */
  /* (recovery) سطر القياس كان متحط بين if(R3) و else if(ctx) في v133 فكان بيقطع الرسم ثنائي الأبعاد (لما WebGL2 مش موجود) وقت ما القياس شغال */
  if(typeof Diag!=='undefined'&&Diag.on)Diag.frame(ts,raw,nSt,performance.now()-rT0,App.match);/* (v133) قياس الأداء (مقفول افتراضياً) */
  if(App.demo&&!App.match&&!App.demoShot){App._df=(App._df||0)+1;if(App._df>=45){try{App.demoShot=document.getElementById('game').toDataURL('image/jpeg',.82);}catch(e){App.demoShot='x';}
   const bg=$('demobg'),gv=$('game');if(bg&&App.demoShot!=='x'){bg.style.backgroundImage='url('+App.demoShot+')';bg.style.display='block';if(gv)gv.style.visibility='hidden';}
   App.demo=null;}}
 }catch(e){console.error(e);/* (v411) فشل رسم متكرر (درايفر ضعيف/ذاكرة): بعد 20 فريم ورا بعض بنتحول للرسم البسيط بدل شاشة فاضية */try{if(R3&&++App._rf>=20)glFallback2D(e);}catch(_){}}if(App.match){hud(App.match);updButtons();}}
 requestAnimationFrame(frame);}
try{const bt=document.querySelector('#scr-title .brand');if(bt&&typeof Diag!=='undefined')bt.addEventListener('click',()=>Diag.brandTap());}catch(e){}/* (v133) 7 ضغطات على اسم اللعبة = قياس الأداء */
load();Guard.boot();Comm.init();applyAudioSettings();Voice.init();startDemo();renderTitle();
/* v201: الصوت بيرجع بعد مقاطعة (إشعار/مكالمة)، والماتش بيتوقف لما الشاشة تفقد الفوكس (إشعار منسدل) من غير ما الصفحة تتخبى. الحفظ مش بيتغير */
function audioWake(){try{const c=SFX.ctx;if(c&&!c._sw){c._sw=1;if(c.addEventListener)c.addEventListener('statechange',()=>{if(c.state!=='running')setTimeout(audioWake,400);});}if(c&&c.state!=='running'&&c.resume)c.resume().catch(()=>{});}catch(e){}}
/* (v300) بعد مكالمة/إشعار: السياق الصوتي بيبقى suspended/interrupted — بنحاول نصحّيه كل ثانيتين لو مش شغال، ومع أول لمسة، ومع pagehide/pageshow */
setInterval(()=>{if(!document.hidden)audioWake();},2000);addEventListener('pageshow',audioWake);document.addEventListener('touchstart',audioWake,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(App.c)store();if(App.match&&!App.match.paused)togglePause();SFX.crowd(0,.1);}else{audioWake();if(App.match)SFX.crowd(.07,.5);}});
addEventListener('blur',()=>{try{if(App.match&&!App.match.paused)togglePause();}catch(e){}});
addEventListener('focus',audioWake);
document.addEventListener('pointerdown',audioWake,{capture:true,passive:true});
try{const CapApp=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App;if(CapApp)CapApp.addListener('backButton',()=>{if(typeof CareerCeremony!=='undefined'&&CareerCeremony.active){CareerCeremony.active();return;}if(App.match){if(window.__V127Pause&&typeof window.__V127Pause.isQuitOpen==='function'&&window.__V127Pause.isQuitOpen()){window.__V127Pause.closeQuit();return;}if(App._v127PauseSettings&&window.__V127Pause&&typeof window.__V127Pause.backToPause==='function'){window.__V127Pause.backToPause();return;}togglePause();return;}const cur=document.querySelector('.screen.on');const id=cur?cur.id.replace('scr-',''):'title';try{Nat&&Nat.ev&&Nat.ev({e:'back on '+id});}catch(_){}if(id==='title'){/* (v225) ضغطة رجوع واحدة (أو سحبة غلط من طرف الشاشة) كانت بتقفل اللعبة على طول. دلوقتي لازم ضغطتين في خلال 2.5 ث */const nw=Date.now();if(nw-(App._backAt||0)<2500){try{Nat&&Nat.ev&&Nat.ev({e:'exitApp'});}catch(_){}CapApp.exitApp();}else{App._backAt=nw;toast(I18N&&I18N.lang==='en'?'Press back again to exit':'دوس رجوع تاني للخروج');}}else if(['player','comps','career','inbox','social','life','pre'].includes(id))show('hub');else if(id==='settings')show(App.returnTo||'title');else if(id==='hub'||id==='create')show('title');});}catch(e){}
/* v218: شريط الحداد جنب السكور. لإزالته: خلّي MOURNING.on=false (أو امسح السطر ده كله) */
const MOURNING={on:true,text:'رحم الله شهداء الدائرى'};
if(MOURNING.on)try{const bug=document.getElementById('bug');if(bug){const d=document.createElement('span');d.id='mourn';d.style.cssText='direction:ltr;display:flex;align-items:center;gap:5px;padding:0 8px;background:rgba(0,0,0,.62);color:#fff;font-size:10px;font-weight:700;white-space:nowrap;pointer-events:none';d.innerHTML='<svg height="18" viewBox="0 0 20 30" aria-hidden="true"><path d="M10 2c-3 0-4 3-3 5 1 2 3 3 3 3s2-1 3-3c1-2 0-5-3-5z" fill="#000" stroke="#d8d8d8" stroke-width="1.2"/><path d="M8.5 9L3 28l5-3 2 4 1-18z" fill="#000" stroke="#d8d8d8" stroke-width="1.2"/><path d="M11.5 9L17 28l-5-3-2 4-1-18z" fill="#000" stroke="#d8d8d8" stroke-width="1.2"/></svg>';const t=document.createElement('span');t.setAttribute('dir','rtl');t.textContent=MOURNING.text;d.appendChild(t);bug.appendChild(d);}}catch(e){}
requestAnimationFrame(frame);

/* v342: لف الكاميرا بالسحب (فاول وجزاء) + حلقة الجري */
(function(){const z=$('camZone');if(!z)return;let st=null;z.addEventListener('pointerdown',e=>{e.preventDefault();st={id:e.pointerId,x:e.clientX,y:e.clientY};try{z.setPointerCapture(e.pointerId);}catch(_){}});
 z.addEventListener('pointermove',e=>{if(!st||st.id!==e.pointerId)return;const m=App.match,h=m&&m.human;if(!h)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;st.x=e.clientX;st.y=e.clientY;if(dx){const dir=h.ctrl?h.ctrl.team.dir:1,cur=h.fkAim!=null?h.fkAim:m.aimY();h.fkAim=clamp(cur-dir*dx*.022,CY-GW/2-2.5,CY+GW/2+2.5);}if(dy)h.fkAimZ=clamp((h.fkAimZ!=null?h.fkAimZ:1.1)-dy*.008,.15,2.35);/* v343: سحب لفوق/لتحت = ارتفاع التسديدة */});
 const en=e=>{if(st&&st.id===e.pointerId)st=null;};z.addEventListener('pointerup',en);z.addEventListener('pointercancel',en);
 setInterval(()=>{try{const m=App.match,h=m&&m.human,hud=$('hud');if(!hud)return;const on=!!(h&&!h.auto&&h.ctrl&&((m.ball.owner||(m.walk&&m.walk.own))&&(m.ball.owner||m.walk.own).team.idx===h.team)&&(m.restartKind==='fk'||m.restartKind==='pen')&&!m.paused);hud.classList.toggle('fkaim',on);/* (v409، عمر 6:21) حلقة اللياقة اتشالت من الشاشة نهائي؛ منطق السبرنت نفسه زي ما هو */}catch(e){}},80);})();

/* (v383) شريط «جاري تجهيز الملعب» كان بيركب فوق زرار «العب الماتش» على 1280×720: بنعلّمه كلاس ثابت ونحطه تحت الشاشة */
(function(){try{const fix=el=>{try{if(!el||el.nodeType!==1)return;if(el.classList&&el.classList.contains('preloadbar'))return;if(el.id)return;if(el.children&&el.children.length)return;if(!/تجهيز الملعب/.test(el.textContent||''))return;el.classList.add('preloadbar');}catch(e){}};
 window.preLoadFix=()=>{try{document.querySelectorAll('div').forEach(fix);}catch(e){}};
 if(document.readyState!=='loading')window.preLoadFix();else document.addEventListener('DOMContentLoaded',window.preLoadFix);
 try{new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)fix(n);}).observe(document.body,{childList:true,subtree:true});}catch(e){}
}catch(e){}})();

/* (v412) شاشة اختيار فرق الماتش السريع: كل الفرق متاحة للطرفين من غير أي قفل أو شرط تقييم */
const QT={step:1,cc:null,my:-1,op:-1,form:'433',presub:[]};/* (v417، عمر) اختيار الفرق على خطوتين: الدوري الممتاز الأول بعدين أنديته الحقيقية — 20 فريق في شبكة 5×4 من غير سكرول */
const QT_ORDER=['EN','ES','IT','DE','FR','PT','NL','TR','EG','SA','MA','DZ','TN','AE','QA','JO','IQ','SD','SY','LB','KW','BH','OM','PS','YE','LY','MR','BR','AR','US'];
function qtLeagues(){return QT_ORDER.filter(cc=>REAL[cc]&&REAL[cc].length);}
function qtClubs(cc){return (REAL[cc]||[]).map(r=>({name:r[0],short:r[6]||realShort(r[0]),kitArr:[r[2],r[3],r[4]],R:r[1],cc}));}
function qtCard(c){const k=(c.kitArr&&/^#[0-9a-fA-F]{6}$/.test(c.kitArr[0]||''))?c.kitArr[0]:'#38342C';return '<span class="qsw" style="background:'+k+'"></span><span class="qnm">'+esc(c.name)+'</span><span class="qR">'+c.R+'</span>';}
function qtRender(){
 const L=$('qtLeagues'),T=$('qtTeams');
 L.classList.toggle('on',QT.step===1);T.classList.toggle('on',QT.step===2);
 $('qtCrumb').textContent=(QT.step===2&&QT.cc&&CBY[QT.cc])?'الدوري الممتاز: '+CBY[QT.cc].n:'';
 if(QT.step===1){L.innerHTML=qtLeagues().map(cc=>'<div class="qlg" data-cc="'+cc+'">'+flagHTML(cc)+'<span class="nm">'+esc(CBY[cc].n)+'</span><span class="meta">الدوري الممتاز · '+(REAL[cc]||[]).length+'</span></div>').join('');return;}
 const list=qtClubs(QT.cc);
 $('qtMy').innerHTML=QT.my>=0?qtCard(list[QT.my]):'<span class="qempty">اختار فريقك</span>';
 $('qtOp').innerHTML=QT.op>=0?qtCard(list[QT.op]):'<span class="qempty">اختار الخصم</span>';
 $('qtMy').classList.toggle('act',QT.my<0);$('qtOp').classList.toggle('act',QT.my>=0&&QT.op<0);
 $('qtGrid').innerHTML=list.map((c,i)=>'<div class="qcard'+(QT.my===i?' sel':QT.op===i?' opp':'')+'" data-i="'+i+'">'+qtCard(c)+'</div>').join('');
 $('qtForm').innerHTML=[['433','4-3-3'],['442','4-4-2'],['352','3-5-2'],['4231','4-2-3-1']].map(f=>'<button class="qf'+(QT.form===f[0]?' on':'')+'" data-f="'+f[0]+'">'+f[1]+'</button>').join('');
 $('qtGo').classList.toggle('off',!(QT.my>=0&&QT.op>=0));
}
function openQuick(){QT.step=1;QT.cc=null;QT.my=-1;QT.op=-1;QT.form='433';QT.presub=[];qtRender();show('qteam');}
/* (v417i، عمر) الماتش السريع بيستخدم قايمة اللاعبين الحقيقية بتاعة النادي (نفس بيانات REALIDX اللي المسيرة بتستخدمها) بدل الأسماء المولّدة */
function qtSquadFor(name){try{const r=REALIDX&&REALIDX[name];if(!r||!r.stars||!r.stars.length)return null;const out=r.stars.map(s=>({n:s.n,r:s.r,ov:s.ov,age:26,st:genStats(s.ov,s.r),real:true}));return out.length>=11?out:null;}catch(e){return null;}}
function qtStart(){if(QT.my<0||QT.op<0)return;const list=qtClubs(QT.cc);const a=list[QT.my],b=list[QT.op];if(!a||!b)return;SFX.init();
 const A=Object.assign({},a),B=Object.assign({},b);const sqA=qtSquadFor(a.name),sqB=qtSquadFor(b.name);
 if(sqA)A.sq=sqA;if(sqB)B.sq=sqB;A.form=QT.form;/* (v417k) تشكيلة فريقك بس، الخصم 4-3-3 */
 A.sqSwap=(QT.presub||[]).slice();/* (v417m) تبديلات قبل الماتش */
 quickBegin(A,B);}
(function(){try{
 $('qtBack').onclick=()=>{if(QT.step===2){QT.step=1;QT.my=-1;QT.op=-1;qtRender();}else show('title');};
 $('qtLeagues').onclick=e=>{const el=e.target&&e.target.closest?e.target.closest('.qlg'):null;if(!el)return;QT.cc=el.dataset.cc;QT.my=-1;QT.op=-1;QT.step=2;qtRender();};
 $('qtGrid').onclick=e=>{const el=e.target&&e.target.closest?e.target.closest('.qcard'):null;if(!el)return;const i=+el.dataset.i;
  if(QT.my===i)QT.my=-1;else if(QT.op===i)QT.op=-1;else if(QT.my<0)QT.my=i;else QT.op=i;QT.presub=[];qtRender();};
 $('qtForm').onclick=e=>{const b=e.target&&e.target.closest?e.target.closest('.qf'):null;if(!b)return;QT.form=b.dataset.f;QT.presub=[];qtRender();};
 $('qtGo').onclick=()=>{if(QT.my>=0&&QT.op>=0)qtStart();};
}catch(e){console.warn('qt',e);}})();

/* (v417m، عمر) تبديلات قبل الماتش في الماتش السريع: دوس على لاعب في الملعب وبعدين على بديل، وبيتطبقوا وقت بداية الماتش */
function qtSubXi(){try{const list=qtClubs(QT.cc);const a=list[QT.my];if(!a)return null;const sq=qtSquadFor(a.name);if(!sq)return null;
 const p=pickXI(sq,QT.form);
 for(const sw of (QT.presub||[])){const i=p.xi.findIndex(x=>x&&x.n===sw.out),j=p.bench.findIndex(x=>x&&x.n===sw.in);if(i>=0&&j>=0){const tp=p.xi[i];p.xi[i]=p.bench[j];p.bench[j]=tp;}}
 return p;}catch(e){return null;}}
(function(){try{
 const btn=document.getElementById('qtSquad'),box=document.getElementById('qtSquadPanel');
 if(!btn||!box)return;
 let out=null;
 function close(){box.innerHTML='';box.style.display='none';out=null;}
 function render(){const p=qtSubXi();if(!p){close();return;}
  const row=(x,cls)=>'<div class="subrow '+cls+'" data-n="'+esc(String(x.n))+'" data-ov="'+(x.ov||0)+'"><span class="sn">'+esc(String(x.n))+'</span><span class="sr">'+x.r+'</span><span class="ss">'+Math.round(x.ov||0)+'</span></div>';
  let html='<div class="subhead"><span class="ttl" style="font-size:15px">التشكيلة</span><button class="btn ghost subx" data-done="1">تمام</button></div>';
  html+='<div class="subh">دوس على لاعب في الملعب وبعدين على بديل</div>';
  html+='<div class="subcols"><div class="subcol"><div class="subh">في الملعب — التقييم</div>'+p.xi.map(x=>row(x,out&&out.n===x.n?'out':'')).join('')+'</div>';
  html+='<div class="subcol"><div class="subh">البدلاء — التقييم</div>'+p.bench.map(x=>row(x,'in')).join('')+'</div></div>';
  box.innerHTML=html;box.style.display='block';}
 btn.onclick=()=>{const side=QT.squadSide==='away'?'away':'home',team=side==='home'?QT.A:QT.B;if(!team){toast&&toast('اختار الفريق الأول');return;}if(box.style.display==='block'){close();return;}out=null;render();};
 for(const id of ['qtGo','qtGrid','qtForm','qtLeagues','qtBack']){const el=document.getElementById(id);if(el)el.addEventListener('click',close);}
 box.onclick=e=>{if(e.target&&e.target.closest&&e.target.closest('[data-done]')){close();return;}const el=e.target&&e.target.closest?e.target.closest('.subrow'):null;if(!el)return;const p=qtSubXi();if(!p)return;const nm=el.dataset.n;
  const inXi=p.xi.find(x=>x&&String(x.n)===nm),inBn=p.bench.find(x=>x&&String(x.n)===nm);
  if(inXi){out=(out&&out.n===inXi.n)?null:inXi;render();return;}
  if(inBn){const swaps=QT.squadSide==='away'?(QT.presubAway=(QT.presubAway||[])):(QT.presub=(QT.presub||[]));const k=swaps.findIndex(sw=>sw.in===nm||sw.out===nm);
   if(out){if(k>=0)swaps.splice(k,1);swaps.push({out:out.n,in:inBn.n});out=null;}
   else if(k>=0){swaps.splice(k,1);}
   render();return;}};
}catch(e){console.warn('qtsubs',e);}})();


/* (v417l، عمر) التبديلات في الماتش السريع بس: من قايمة الإيقاف، تختار اللي يخرج وبعدين اللي يدخل (5 تبديلات) */
(function(){try{
 const btn=document.getElementById('paSubs'),box=document.getElementById('subPanel');
 if(!btn||!box)return;
 let out=null;
 function close(){box.innerHTML='';box.style.display='none';out=null;}
 function render(){
  const m=App.match;if(!m){close();return;}/* (١٢-١٢) التبديلات بقت في الماتش السريع والكأس وكن مدرب؛ إخفاء الصفّ في كن أسطورة بيحصل في v121 */
  const t=m.t[m.human.team];const left=5-(t.subs||0);
  const row=(p,cls)=>'<div class="subrow '+cls+'" data-i="'+(p.i==null?-1:p.i)+'" data-n="'+esc(String(p.name))+'"><span class="sn">'+esc(String(p.name))+'</span><span class="sr">'+(p.nat||p.role)+'</span><span class="ss">'+Math.round(p.stam)+'%</span></div>';
  let html='<div class="subhead"><span class="ttl" style="font-size:15px">التبديلات — باقي '+left+'</span><button class="btn ghost subx" data-done="1">تمام</button></div>';
  html+='<div class="subcols"><div class="subcol"><div class="subh">في الملعب — لياقة %</div>'+t.pl.map(p=>row(p,out===p?'out':'')).join('')+'</div>';
  html+='<div class="subcol"><div class="subh">البدلاء — لياقة %</div>'+(t.bench.length?t.bench.map(p=>row(p,'in')).join(''):'<div class="subh">مفيش بدلاء</div>')+'</div></div>';
  box.innerHTML=html;box.style.display='block';
 }
 btn.onclick=()=>{const m=App.match;if(!m||!m.human||!m.t||!m.t[m.human.team])return;if(box.style.display==='block'){close();return;}out=null;render();};
 box.onclick=e=>{const m=App.match;if(!m)return;if(e.target&&e.target.closest&&e.target.closest('[data-done]')){close();return;}const el=e.target&&e.target.closest?e.target.closest('.subrow'):null;if(!el)return;
  const t=m.t[m.human.team];const nm=el.dataset.n;
  const pl=t.pl.find(p=>String(p.name)===nm),bn=t.bench.find(p=>String(p.name)===nm);
  if(pl){out=pl;render();return;}
  if(bn&&out){const ok=m.sub(t,out,bn);if(ok){out=null;render();}else{toast&&toast('مش دلوقتي — استنى الكورة توقف');}
   if((t.subs||0)>=5){toast&&toast('خلصت الخمس تبديلات');close();}}};
}catch(e){console.warn('subs',e);}})();

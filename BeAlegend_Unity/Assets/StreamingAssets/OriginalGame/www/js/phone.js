/* v355: تبويب الموبايل: ميل (الرسايل الرسمية) + شات (مفاوضات وإشاعات) + أخبار + سوشيال + استثمار.
   كل البيانات في حقول اختيارية جديدة على لاعب المسيرة (c.chat, c.inv, c.ph)، والحفظ القديم بيشتغل من غير تغيير. فلوس اللعبة بس: مفيش رهان ولا شراء حقيقي ولا إعلان. */
(function(){
const STYLE=`.phg{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 2px;padding:6px 2px}.phapp{width:12%;white-space:nowrap}.phapp{background:none;border:none;color:var(--txt);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;font-family:inherit;font-size:13px;min-height:48px}
.phic{width:54px;height:54px;border-radius:16px;display:flex;align-items:center;justify-content:center;position:relative;font-weight:800;font-size:26px;color:#fff}
.phbd{position:absolute;top:-6px;inset-inline-start:-6px;background:var(--red);color:#fff;border-radius:11px;min-width:20px;height:20px;font-size:12px;display:flex;align-items:center;justify-content:center;padding:0 4px}
.chbub{max-width:82%;padding:9px 12px;border-radius:14px;margin:6px 4px;font-size:14px;line-height:1.55;background:#2C281F}.chbub.me{background:#1d4a2e;margin-inline-start:auto}.chbub.sys{background:#3a2f10}.chbub small{display:block;color:var(--mut);font-size:11px;margin-bottom:2px}
.chopt{display:flex;gap:8px;flex-wrap:wrap;margin:6px 4px}.chopt button{min-height:40px}
.ivc{background:rgba(255,255,255,.04);border-radius:14px;padding:10px 12px;margin-bottom:8px}.ivc .r{display:flex;align-items:center;gap:10px}.ivc .g{flex:1}
.ivb{height:6px;background:#312D23;border-radius:3px;overflow:hidden;margin-top:6px}.ivb i{display:block;height:100%;background:var(--acc)}`;
const STYLE3=`
/* تصميم مستقل لكل تطبيق */
#scr-inbox .panel{background:#EDE6D6;color:#2a2418;box-shadow:inset 0 0 0 1px #cbbf9f}#scr-inbox .sub{color:#6b604a}#scr-inbox .mrow{border-bottom:1px solid #cbbf9f;color:#2a2418}#scr-inbox .mrow.unread{background:#f7f1e1;box-shadow:inset 4px 0 0 #2b6cb0}#scr-inbox .mrow.sel{background:#d9cfb6}#scr-inbox .ttl{color:#3E372A}#scr-inbox #inView .sub{color:#6b604a}#scr-inbox .topbar .ttl:before{content:'✉  '}
#scr-chat #chBody{background:#0b1a14;background-image:radial-gradient(rgba(31,157,85,.10) 1px,transparent 1px);background-size:14px 14px;box-shadow:inset 0 0 0 1px #1f5a3a}#scr-chat .topbar{border-bottom:2px solid #1f9d55;padding-bottom:4px}#scr-chat .chbub{background:#17352a;border-radius:16px 16px 16px 4px}#scr-chat .chbub.me{background:#1f9d55;color:#fff;border-radius:16px 16px 4px 16px}
#scr-news .panel{background:#1b1308;box-shadow:inset 0 0 0 1px #6b3a12}#scr-news .topbar .ttl{color:#ffb25b;font-family:serif;letter-spacing:.5px}#scr-news .topbar{border-bottom:3px double #c05621;padding-bottom:4px}
#scr-social{background:linear-gradient(#1E1B14,#15120E)}#scr-social .panel{background:#29251C}#scr-social .topbar .ttl{color:#6aa8ff}
.sfcov{width:100%;height:58px;border-radius:10px 10px 0 0;background:linear-gradient(120deg,#2b4fa8,#6aa8ff 55%,#9ad0ff)}.sfpro{display:flex;align-items:flex-end;gap:10px;margin-top:-26px;padding:0 8px;width:100%}.sfpro .av{border:3px solid #29251C}
.sfp{background:#342F24;border-radius:12px;padding:10px 12px;margin-bottom:10px;box-shadow:0 1px 0 rgba(255,255,255,.05)}.sfp.mine{box-shadow:inset 0 0 0 1px #4a7fe0}.sfh{display:flex;align-items:center;gap:8px;margin-bottom:6px}.sfh .t{font-size:11px;color:var(--mut)}.sfx{font-size:15px;line-height:1.55;margin:4px 0 8px}.sfst{font-size:12px;color:var(--mut);padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between}.sfa{display:flex;margin-top:4px}.sfa button{flex:1;background:none;border:none;color:var(--mut);font-family:inherit;font-size:13px;min-height:38px;cursor:pointer;border-radius:8px}.sfa button.on{color:#6aa8ff;font-weight:800}
#scr-agent .panel{background:#1d1608;box-shadow:inset 0 0 0 1px #8a5a14}#scr-agent .topbar .ttl{color:#f5c542}#scr-invest .panel{background:#0a1f22;box-shadow:inset 0 0 0 1px #1d5a5e}#scr-invest .topbar .ttl{color:#5eead4}.ivc{background:#0f2e32}.ivch{display:flex;align-items:flex-end;gap:4px;height:46px;margin-top:10px}.ivch i{flex:1;min-height:3px;border-radius:2px;background:#2dd4bf}.ivch i.n{background:#ff5a5f}
`;
const STYLE2=`#scr-phone,#scr-agent,#scr-chat,#scr-invest,#scr-inbox,#scr-news,#scr-social{padding-bottom:calc(84px + env(safe-area-inset-bottom))!important}#scr-phone .split,#scr-invest .split,#scr-agent .split{min-height:0}#phBody,#ivBody,#agBody{flex:1;display:flex;flex-direction:column;min-height:0}`;
const st=document.createElement('style');st.textContent=STYLE+STYLE2+STYLE3;document.head.appendChild(st);

const ASSETS={
 dep:{n:'وديعة بنكية',d:'عائد ثابت وأمان',ic:'▣',col:'#34312C',lo:.5,hi:.5,loss:0,fee:0,risk:'مخاطرة صفر'},
 prop:{n:'عقار إيجار',d:'إيجار شهري هادي',ic:'⌂',col:'#2c7a7b',lo:.9,hi:1.5,loss:0,fee:.02,risk:'مخاطرة منخفضة'},
 acad:{n:'أكاديمية ناشئين',d:'ربح بطيء ومتفاوت',ic:'◎',col:'#805ad5',lo:.5,hi:2.5,loss:.05,fee:.02,risk:'مخاطرة منخفضة'},
 biz:{n:'مشروع (مطعم الأصدقاء)',d:'عائد أعلى وفيه احتمال خسارة صغيرة',ic:'★',col:'#c05621',lo:1,hi:4,loss:.12,fee:.02,risk:'مخاطرة متوسطة'}};
const hesc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
const CHUNK=0.1;/* كل ضغطة استثمار = 10% من السقف */

function phInit(c){if(!c.chat)c.chat={m:[],id:1,rum:null,boost:0};if(!c.inv)c.inv={a:{},log:[]};if(!c.ph)c.ph={nt:'',ft:''};return c;}
window.phInit=phInit;
function say(c,from,text,opts,k){phInit(c);const ch=c.chat;ch.m.push({id:ch.id++,from,text,opts:opts||null,k:k||null,read:false,s:c.season});if(ch.m.length>40)ch.m.splice(0,ch.m.length-40);}
window.chatSay=say;
function invCap(c){return Math.max(20000,Math.round((c.contract&&c.contract.wage||1000)*52));}/* السقف: مرتب سنة واحدة بالكامل */
function invTotal(c){phInit(c);let t=0;for(const k in c.inv.a)t+=c.inv.a[k];return Math.round(t);}
function unread(c){phInit(c);return c.chat.m.filter(m=>m.from!=='me'&&!m.read).length;}
window.phoneBadge=function(c){try{phInit(c);return c.inbox.filter(m=>!m.read).length+unread(c);}catch(e){return 0;}};

/* ===== الأحداث من منطق اللعبة ===== */
window.phoneAfterMatch=function(c,ctx){try{phInit(c);
 /* (v407) مرتب الشهر: رسالة عرض كل 4 ماتشات — مفيش أي تغيير في الرصيد (المرتب بيتصرف زي ما هو بعد كل ماتش) */
 try{const sm=c.salM||(c.salM={n:0,sum:0});sm.n=(sm.n|0)+1;sm.sum=(sm.sum|0)+(c.contract.wage||0);
  if(sm.n>=4){const tot=sm.sum,w=c.contract.wage||0;sm.n=0;sm.sum=0;mail(c,'club','إدارة النادي','مرتب الشهر','مرتب 4 أسابيع: '+money(tot)+' ('+money(w)+' في الأسبوع). بيتصرف مع كل ماتش — الرسالة دي عرض بس والرصيد زي ما هو.');}}catch(e){}
 const f=ctx.f;
 if(f&&f.t==='L'){/* استثمار: دورة أسبوعية (ماتش دوري) = ربع الشهر */
  let gain=0;for(const k in c.inv.a){const A=ASSETS[k];if(!A)continue;let m=A.lo+Math.random()*(A.hi-A.lo);if(A.loss&&Math.random()<A.loss)m=-(1+Math.random()*1.2);const g=c.inv.a[k]*m/100/4;c.inv.a[k]=Math.max(0,c.inv.a[k]+g);gain+=g;}
  if(gain){c.inv.log.unshift(Math.round(gain));if(c.inv.log.length>12)c.inv.log.length=12;}}
 const ch=c.chat;
 if(ch.rum&&c.si>=ch.rum.due){const R0=ch.rum;ch.rum=null;
  if(R0.real){try{const of=makeOfferW(c,R0.tier,'الإشاعة طلعت حقيقية');of.club.name=of.club.name;mail(c,'agent','وكيلك — كابتن سامح','عرض رسمي من '+of.club.name,'الإشاعة طلعت حقيقية. '+of.club.name+' ('+of.tierName+') بعتوا عرض رسمي: '+money(of.wage)+' في الأسبوع'+(of.fee?' و'+money(of.fee)+' لناديك':'')+'. تحب نفتح التفاوض؟',{k:'offer',offer:of});addNews(c,'transfer','عاجل: '+of.club.name+' يقدّم عرض رسمي لضم '+c.name,true);}catch(e){}}
  else{say(c,'press','الإشاعة اللي اتقالت عن '+R0.club+' طلعت كدب. ماحدش بعت عرض.');addNews(c,'transfer','نفي: لا عرض رسمي من '+R0.club+' لضم '+c.name);feedPost(c,'@kora_news','تكذيب: لا مفاوضات بين '+R0.club+' و'+c.name);}
  return;}
 const fm=c.form||[],fav=fm.length>=3?fm.reduce((a,b)=>a+b,0)/fm.length:(c.ss.apps>=3?ctx.avg:0);
 if(!ch.rum&&fav>=6.9&&c.path.tier<Math.min(7,agentCap(c))&&c.age<35&&Math.random()<.2&&!(c.sched[c.si]&&c.sched[c.si].t==='N')){
  const tier=Math.min(7,c.path.tier+1);const{ti,cl}=clubFor(c,tier);
  ch.rum={club:cl.name,tier,real:Math.random()<.5,due:c.si+RI(3,5)};
  say(c,'press','إشاعة: مصادر بتقول إن '+cl.name+' ('+ti.short+') بيتابعك. لسه مفيش حاجة رسمية.',[{k:'calm',t:'كلّم الإدارة بهدوء'},{k:'pub',t:'رد علني على الإشاعة'},{k:'ign',t:'تجاهل'}],'rum');
  addNews(c,'transfer','إشاعة (غير مؤكدة): '+cl.name+' مهتم بضم '+c.name);feedPost(c,'@kora_news','مصادر: '+cl.name+' بيتابع '+c.name+' (غير مؤكد)');}
 }catch(e){try{console.warn('phone',e);}catch(_){}}};

/* لما يجي عرض رسمي (ميل فيه action offer) الوكيل يسأل في الشات */
window.phoneOnMail=function(c,action){try{if(action&&action.k==='offer'&&action.offer){say(c,'agent','وصلك عرض رسمي من '+action.offer.club.name+' في الميل. لو الإدارة رفضت أو المرتب قليل، تحب أضغط بشدة ولا أهدّي الجو؟',[{k:'push',t:'اضغط بشدة'},{k:'soft',t:'هدّي الجو'}],'offer');}}catch(e){}};

/* ===== شاشة الموبايل ===== */
function newCount(list,topKey,getTxt){const t=getTxt;let n=0;for(const x of list){if(getTxt(x)===topKey)break;n++;if(n>=9)break;}return n;}
window.renderPhone=function(){const c=App.c;if(!c)return;phInit(c);wInit(c);
 const nn=newCount(c.news,c.ph.nt,x=>x.txt),fn=newCount(c.feed,c.ph.ft,x=>x.text);
 const un=c.inbox.filter(m=>!m.read).length,cu=unread(c);
 const app=(id,ic,n,col,b)=>`<button class="phapp" data-ph="${id}"><span class="phic" style="background:${col}">${ic}${b?`<span class="phbd">${b}</span>`:''}</span>${n}</button>`;
 const rum=c.chat.rum?`<div class="sub" style="margin-top:10px">إشاعة اليوم: ${hesc(c.chat.rum.club)} بيتابعك <b class="gold">(غير مؤكد)</b></div>`:'';
 $('phBody').innerHTML=`<div class="split"><div class="panel side col" style="min-width:210px"><div class="sub">رصيدك</div><div class="ttl" style="font-size:26px;color:var(--gold)">${money(c.money)}</div><div class="sub">محفظة الاستثمار: ${money(invTotal(c))}</div><div class="sub">${num(c.followers)} متابع</div>${rum}</div><div class="panel scroll" style="flex:1"><div class="phg">${app('inbox','✉','الميل','#2b6cb0',un)}${app('chat','◉','الشات','#1f9d55',cu)}${app('news','☰','الأخبار','#c05621',nn)}${app('social','♥','السوشيال','#805ad5',fn)}${app('invest','↗','الاستثمار','#2c7a7b',0)}${app('agent','☎','الوكيل','#8a5a14',0)}${app('coach','✦','المدرب','#38a169',0)}${app('fifa','⚖','الفيفا','#4a5568',0)}</div></div></div>`;
 $('phBody').querySelectorAll('[data-ph]').forEach(b=>b.onclick=()=>{const id=b.dataset.ph;if(id==='news'&&c.news[0])c.ph.nt=c.news[0].txt;if(id==='social'&&c.feed[0])c.ph.ft=c.feed[0].text;show(id);});};

/* ===== الشات ===== */
window.renderChat=function(){const c=App.c;if(!c)return;phInit(c);const ch=c.chat;
 if(!ch.m.length)say(c,'agent','أهلاً يا '+c.name.split(' ')[0]+'. أنا كابتن سامح، وكيلك. أي عرض أو إشاعة هتوصلك هنا، والعروض الرسمية هتلاقيها في الميل.');
 const who={agent:'وكيلك — كابتن سامح',press:'صحفي (مصدر غير مؤكد)',me:'',sys:'النظام'};
 $('chBody').innerHTML=ch.m.map(m=>`<div class="chbub ${m.from==='me'?'me':m.from==='press'||m.from==='sys'?'sys':''}">${who[m.from]?`<small>${who[m.from]}</small>`:''}${hesc(m.text)}</div>${m.opts&&!m.done?`<div class="chopt">${m.opts.map(o=>`<button class="btn sm ghost" data-ch="${m.id}|${o.k}">${hesc(o.t)}</button>`).join('')}</div>`:''}`).join('');
 ch.m.forEach(m=>m.read=true);store();
 $('chBody').querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{const[id,k]=b.dataset.ch.split('|');const m=ch.m.find(x=>x.id===+id);if(!m||m.done)return;m.done=true;const o=m.opts.find(x=>x.k===k);say(c,'me',o.t);
  if(k==='calm'){ch.boost=Math.min(.1,(ch.boost||0)+.05);say(c,'agent','تمام، هكلّم الإدارة بهدوء. لو جه عرض، فرصتك مع الإدارة هتبقى أحسن شوية.');}
  else if(k==='pub'){c.followers+=Math.round(c.followers*.01+20);c.coach=clamp(c.coach-2,0,100);say(c,'agent','رد علني: الجمهور حب ردك، بس المدرب مش بيحب الكلام العلني فى الموضوع ده.');feedPost(c,c.name,'مش بشغل بالي بالإشاعات. تركيزي على ماتش الجاي.',true);}
  else if(k==='ign'){say(c,'agent','تمام، نسيب الإشاعة تعدي.');}
  else if(k==='push'){ch.boost=Math.min(.1,(ch.boost||0)+.05);say(c,'agent','تمام، هضغط على الإدارة بقوة. الفرصة بتتحسن شوية، بس برضه مش مضمونة.');}
  else if(k==='soft'){say(c,'agent','تمام، هتكلم معاهم بهدوء من غير ضغط.');}
  store();renderChat();});
 const bx=$('chBody');bx.scrollTop=bx.scrollHeight;};

/* ===== الاستثمار ===== */
window.renderInvest=function(){const c=App.c;if(!c)return;phInit(c);const cap=invCap(c),tot=invTotal(c);
 const log=c.inv.log.slice(0,4).map(x=>(x>=0?'+':'')+money(x)).join(' · ');
 const card=k=>{const A=ASSETS[k],v=Math.round(c.inv.a[k]||0),ch=Math.round(cap*CHUNK);const canIn=c.money>=ch&&tot+ch<=cap&&v+ch<=cap*.5+1;return`<div class="ivc"><div class="r"><span class="phic" style="background:${A.col};width:44px;height:44px;font-size:20px;border-radius:12px">${A.ic}</span><div class="g"><b>${A.n}</b><div class="sub">${A.d} · ${A.risk} · عائد شهري ${A.lo===A.hi?A.lo:A.lo+' إلى '+A.hi}%</div></div><b>${money(v)}</b></div><div class="r" style="margin-top:8px"><button class="btn sm" data-iv="in|${k}" ${canIn?'':'disabled'}>استثمر ${money(ch)}</button><button class="btn sm ghost" data-iv="out|${k}" ${v>0?'':'disabled'}>اسحب ${A.fee?'(رسوم 2%)':''}</button></div></div>`;};
 $('ivBody').innerHTML=`<div class="split"><div class="panel side col" style="min-width:220px"><div class="sub">قيمة المحفظة</div><div class="ttl" style="font-size:26px;color:var(--acc)">${money(tot)}</div><div class="sub">السقف: ${money(cap)} (مرتب سنة)</div><div class="ivb"><i style="width:${Math.min(100,tot/cap*100)}%"></i></div><div class="sub" style="margin-top:8px">رصيدك: ${money(c.money)}</div>${log?`<div class="sub" style="margin-top:8px">آخر الأرباح: ${log}</div>`:''}<div class="sub" style="margin-top:10px">فلوس داخل اللعبة فقط. مفيش رهان على الماتشات ولا شراء بفلوس حقيقية. العائد بيتحسب كل ماتش دوري.</div></div><div class="panel scroll" style="flex:1">${Object.keys(ASSETS).map(card).join('')}</div></div>`;
 $('ivBody').querySelectorAll('[data-iv]').forEach(b=>b.onclick=()=>{const[a,k]=b.dataset.iv.split('|');const A=ASSETS[k],ch=Math.round(cap*CHUNK);
  if(a==='in'){if(c.money<ch||invTotal(c)+ch>cap)return;c.money-=ch;c.inv.a[k]=(c.inv.a[k]||0)+ch;toast('اتستثمر '+money(ch)+' في '+A.n);}
  else{const v=c.inv.a[k]||0;if(v<=0)return;const out=Math.round(v*(1-A.fee));c.money+=out;c.inv.a[k]=0;toast('سحبت '+money(out));}
  store();renderInvest();});};

const _rs=window.renderSocial;
window.renderSocial=function(){_rs();try{const c=App.c;
 const cols=['#F4BD32','#4FC3F7','#F5C542','#FF8A80','#B388FF','#80CBC4'];
 const sp=$('soPost');if(sp&&!sp.querySelector('.sfcov'))sp.insertAdjacentHTML('afterbegin',`<div class="sfcov"></div>`);
 const ago=p=>{const d=Math.max(0,c.si-(p.t||0));return d===0?'الآن':d===1?'من ماتش':'من '+d+' ماتشات';};
 $('soFeed').innerHTML=c.feed.slice(0,30).map((p,i)=>`<div class="sfp ${p.mine?'mine':''}"><div class="sfh"><div class="av" style="background:${cols[p.user.length%cols.length]};width:38px;height:38px">${hesc(p.user.replace('@','')[0]||'?')}</div><div><b style="font-size:14px">${hesc(p.user)}</b><div class="t">${ago(p)} · عام</div></div></div><div class="sfx">${hesc(p.text)}</div><div class="sfst"><span>${num(p.likes)} إعجاب إعجاب</span><span>${num(p.rt)} مشاركة</span></div><div class="sfa"><button data-lk="${i}" class="${p.liked?'on':''}">أعجبني</button><button data-cm="1">تعليق</button><button data-sh="1">مشاركة</button></div></div>`).join('')||'<div class="sub">الجمهور لسه مايعرفكش… العب واعمل اسم</div>';
 $('soFeed').querySelectorAll('[data-lk]').forEach(b=>b.onclick=()=>{const p=c.feed[+b.dataset.lk];if(!p)return;p.liked=!p.liked;p.likes+=p.liked?1:-1;store();renderSocial();});
 $('soFeed').querySelectorAll('[data-cm],[data-sh]').forEach(b=>b.onclick=()=>toast('قريبا'));
 }catch(e){try{console.warn('phone social',e);}catch(_){}}};
const _ri=window.renderInvest;
window.renderInvest=function(){_ri();try{const c=App.c;const L=c.inv.log.slice(0,8).reverse();if(!L.length)return;const mx=Math.max(...L.map(Math.abs),1);const ch=`<div class="ivch">${L.map(x=>`<i class="${x<0?'n':''}" style="height:${Math.max(6,Math.abs(x)/mx*100)}%"></i>`).join('')}</div>`;const sd=$('ivBody').querySelector('.side');if(sd)sd.insertAdjacentHTML('beforeend',ch);}catch(e){}};

/* ===== v356: الوكلاء ===== */
const AGENTS=[
 {n:'كابتن سامح (وكيل محلي)',price:0,cap:3,d:'عروض من دوري بلدك فقط (الدرجات 1 إلى 3)'},
 {n:'وكيل إقليمي',price:50000,cap:4,d:'عروض من دوري أقوى بره بلدك'},
 {n:'وكيل أوروبي',price:400000,cap:5,d:'عروض من دوريات أوروبا الكبيرة'},
 {n:'وكيل النخبة',price:2500000,cap:6,d:'عروض من الأندية العملاقة'},
 {n:'وكيل عالمي',price:10000000,cap:7,d:'عروض من قمة العالم'}];
function agentLv(c){return Math.max(0,Math.min(4,+(c.agent||0)));}
function agentCap(c){return Math.max(AGENTS[agentLv(c)].cap,(c.path&&c.path.tier)||0);}
window.agentCap=agentCap;window.agentLv=agentLv;window.AGENTS=AGENTS;
/* (v383) الوكيل بقى في التفاوض بس — شيلنا فلتر سعة الوكيل من مسار العروض بالكامل */
window.renderAgent=function(){const c=App.c;if(!c)return;phInit(c);const lv=agentLv(c),o=ovr(c);
 $('agBody').innerHTML=`<div class="split"><div class="panel side col" style="min-width:210px"><div class="sub">وكيلك الحالي</div><div class="ttl" style="font-size:18px;color:var(--gold)">${hesc(AGENTS[lv].n)}</div><div class="sub">${hesc(AGENTS[lv].d)}</div><div class="sub" style="margin-top:8px">رصيدك: ${money(c.money)}</div><div class="sub" style="margin-top:8px">تقييمك ${o} · سنك ${c.age}</div><div class="sub" style="margin-top:8px">الوكيل الأعلى بيوسّع الدوريات بس. العرض بيوصل لو أداءك وتقييمك يأهلوك، ومفيش وكيل بيبعتك لنادي كبير لوحده.</div></div><div class="panel scroll" style="flex:1">${AGENTS.map((A,i)=>{const need=TIER_REQ[A.cap]-3,ok=o>=need;const st=i<=lv?'<b class="gold">'+(i===lv?'وكيلك':'اتجاوز')+'</b>':'';return`<div class="ivc"><div class="r"><span class="phic" style="background:#8a5a14;width:44px;height:44px;font-size:20px;border-radius:12px">${i+1}</span><div class="g"><b>${hesc(A.n)}</b><div class="sub">${hesc(A.d)}</div><div class="sub">الحد الأدنى للتقييم: ${need}${ok?' (مؤهل)':' (ناقصك '+(need-o)+')'} ${A.cap>=5&&c.age<=21?'· ممكن عرض مشروع شاب للتطوير':''}</div></div><b>${A.price?money(A.price):'مجاني'}</b></div>${i>lv?`<div class="r" style="margin-top:8px"><button class="btn sm" data-ag="${i}" ${c.money>=A.price?'':'disabled'}>${c._agc===i?'اضغط تاني للتأكيد':'تعاقد'}</button></div>`:`<div class="r" style="margin-top:6px">${st}</div>`}</div>`;}).join('')}</div></div>`;
 $('agBody').querySelectorAll('[data-ag]').forEach(b=>b.onclick=()=>{const i=+b.dataset.ag,A=AGENTS[i];if(i<=agentLv(c)||c.money<A.price)return;if(c._agc!==i){c._agc=i;renderAgent();return;}c._agc=null;c.money-=A.price;c.agent=i;say(c,'agent','تشرفت يا نجم. من النهارده أنا '+A.n+'. العروض من '+A.d.replace('عروض من ','')+' هتوصلك لو مستواك يسمح.');mail(c,'agent',A.n,'تعاقد جديد مع '+A.n,'اتعاقدنا بـ '+money(A.price)+'. العروض هتجيلك على قد مستواك.');store();toast('اتعاقدت مع '+A.n);renderAgent();});};

/* ===== v356: الذهب والأسهم (فلوس لعبة بس) ===== */
const MK={gold:{n:'الذهب',p0:100,sg:.006,cap:.015,ic:'◆',col:'#b8860b'},bnk:{n:'سهم البنك',p0:50,sg:.0125,cap:.03,ic:'▲',col:'#2b6cb0'},tel:{n:'سهم الاتصالات',p0:30,sg:.016,cap:.03,ic:'●',col:'#805ad5'},kor:{n:'سهم الكورة',p0:20,sg:.02,cap:.03,ic:'★',col:'#c05621'}};
const MK_FEE=.005,MK_MAXH=168,HRS=3600000;
function mkHash(a,h){let x=(a*2654435761^h*40503)>>>0;x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x;}
function mkZ(a,h){const u=(mkHash(a,h)+1)/4294967297,v=(mkHash(a+977,h+13)+1)/4294967297;return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185*v);}
function mkInit(c){phInit(c);if(!c.mkt)c.mkt={h:Math.floor(Date.now()/HRS),p:{},pos:{},hist:{}};const M=c.mkt;M.p=M.p||{};M.pos=M.pos||{};M.hist=M.hist||{};Object.keys(MK).forEach((k,i)=>{if(!M.p[k]){M.p[k]=MK[k].p0;M.hist[k]=[MK[k].p0];}});return M;}
window.mkCatch=function(c){const M=mkInit(c);const now=Math.floor(Date.now()/HRS);if(now<=M.h)return M;/* ساعة الجهاز رجعت لورا = ما بنرجعش ولا بنكرر */
 let from=M.h;if(now-from>MK_MAXH)from=now-MK_MAXH;/* غياب طويل: سقف أسبوع */
 Object.keys(MK).forEach((k,i)=>{const A=MK[k];let p=M.p[k];const H=M.hist[k]=M.hist[k]||[p];for(let h=from+1;h<=now;h++){const dev=Math.log(p/A.p0);let st=-0.015*dev+A.sg*mkZ(i+1,h);st=Math.max(-A.cap,Math.min(A.cap,st));p=Math.max(A.p0*.5,Math.min(A.p0*2,p*Math.exp(st)));H.push(+p.toFixed(3));}if(H.length>48)H.splice(0,H.length-48);M.p[k]=p;});
 M.h=now;return M;};
function mkVal(c){const M=mkInit(c);let t=0;for(const k in M.pos)t+=(M.pos[k].u||0)*M.p[k]*(1-MK_FEE);return Math.round(t);}
window.mkValue=mkVal;
let ivTab='pr';
function mkSpark(H){const a=H.slice(-24);const mn=Math.min(...a),mx=Math.max(...a),r=(mx-mn)||1;return `<div class="ivch" style="height:34px;margin:0 8px">${a.map((v,i)=>`<i class="${i&&v<a[i-1]?'n':''}" style="height:${Math.max(8,(v-mn)/r*100)}%"></i>`).join('')}</div>`;}
function renderMarket(){const c=App.c,M=mkCatch(c);const cap=invCap(c),held=mkVal(c);const ch=Math.round(cap*CHUNK);
 const idx=Object.keys(MK).filter(k=>k!=='gold').reduce((a,k)=>a+M.p[k]/MK[k].p0,0)/3*100;
 const card=k=>{const A=MK[k],p=M.p[k],H=M.hist[k]||[p],p24=H[Math.max(0,H.length-25)]||p,chg=(p/p24-1)*100,ps=M.pos[k]||{u:0,cost:0},val=ps.u*p*(1-MK_FEE),pl=ps.u?val-ps.cost:0;const buy=p*(1+MK_FEE);const canB=c.money>=ch&&held+ch<=cap&&(val+ch)<=cap*.5+1;
  return`<div class="ivc"><div class="r"><span class="phic" style="background:${A.col};width:44px;height:44px;font-size:20px;border-radius:12px">${A.ic}</span><div class="g"><b>${A.n}</b><div class="sub">السعر ${p.toFixed(2)} · <span style="color:${chg>=0?'#5eead4':'#ff5a5f'}">${chg>=0?'+':''}${chg.toFixed(1)}% في 24 ساعة</span></div></div><b>${ps.u?money(val):'$0'}</b></div>${mkSpark(H)}<div class="sub" style="margin-top:4px">${ps.u?`معاك ${ps.u.toFixed(2)} وحدة · ${pl>=0?'ربح':'خسارة'} ${money(Math.abs(pl))}`:'مفيش مركز'}</div><div class="r" style="margin-top:8px"><button class="btn sm" data-mk="b|${k}" ${canB?'':'disabled'}>اشتري ${money(ch)}</button><button class="btn sm ghost" data-mk="s|${k}|h" ${ps.u?'':'disabled'}>بيع النص</button><button class="btn sm ghost" data-mk="s|${k}|a" ${ps.u?'':'disabled'}>بيع الكل</button></div></div>`;};
 $('ivBody').innerHTML=`<div class="split"><div class="panel side col" style="min-width:220px"><div class="sub">قيمة المحفظة المالية</div><div class="ttl" style="font-size:26px;color:var(--acc)">${money(held)}</div><div class="sub">السقف ${money(cap)} · كل أصل لحد 50%</div><div class="sub" style="margin-top:6px">مؤشر الأسهم ${idx.toFixed(1)}</div><div class="sub" style="margin-top:6px">الأسعار بتتغير كل ساعة حقيقية، وبتتحسب لما تفتح اللعبة. فرق شراء/بيع وعمولة 0.5%. فلوس لعبة فقط، مفيش رهان ولا شراء حقيقي.</div></div><div class="panel scroll" style="flex:1">${Object.keys(MK).map(card).join('')}</div></div>`;
 $('ivBody').querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{const[a,k,w]=b.dataset.mk.split('|');const p=M.p[k];if(a==='b'){if(c.money<ch||mkVal(c)+ch>cap)return;const u=ch/(p*(1+MK_FEE));const ps=M.pos[k]=M.pos[k]||{u:0,cost:0};ps.u+=u;ps.cost+=ch;c.money-=ch;toast('اشتريت '+u.toFixed(2)+' وحدة من '+MK[k].n);}else{const ps=M.pos[k];if(!ps||!ps.u)return;const f=w==='a'?1:.5;const u=ps.u*f;const out=Math.round(u*p*(1-MK_FEE));c.money+=out;ps.cost*=1-f;ps.u-=u;if(ps.u<1e-6){delete M.pos[k];}toast('بعت بـ '+money(out));}
  store();renderInvest();});}
const _ri2=window.renderInvest;
window.renderInvest=function(){const c=App.c;if(!c)return;if(ivTab==='mk'){renderMarket();}else{_ri2();}
 try{const bd=$('ivBody');if(!bd.querySelector('.ivtabs')){bd.insertAdjacentHTML('afterbegin',`<div class="ivtabs" style="display:flex;gap:8px;margin-bottom:8px"><button class="btn sm ${ivTab==='pr'?'':'ghost'}" data-ivt="pr">مشاريع</button><button class="btn sm ${ivTab==='mk'?'':'ghost'}" data-ivt="mk">ذهب وأسهم</button></div>`);bd.querySelectorAll('[data-ivt]').forEach(b=>b.onclick=()=>{ivTab=b.dataset.ivt;window.renderInvest();});}}catch(e){}};
/* ===== v357: مكافأة الدخول + المدرب الشخصي + ركن الفيفا + فتح الحركات ===== */
/* مكافأة الدخول: كل 12 ساعة حقيقية، بإعلان بمكافأة، ومحمية ضد ترجيع الساعة (mx = أعلى وقت اتشاف) */
const RW_MS=12*3600000;
window.rwState=function(c){if(!c.rw)c.rw={last:0,mx:0};const R=c.rw;const now=Date.now();if(now>R.mx)R.mx=now;const eff=Math.max(now,R.mx);const amt=clamp(Math.round(((c.contract&&c.contract.wage)||1000)/7),250,30000);return{due:eff-R.last>=RW_MS,left:Math.max(0,R.last+RW_MS-eff),amt};};
window.rwClaim=function(c){const st=window.rwState(c);if(!st.due)return 0;const R=c.rw;R.last=Math.max(Date.now(),R.mx);c.money+=st.amt;return st.amt;};

/* المدرب الشخصي: مدرب تسجيل واحد، 5 مستويات بسعر مرة واحدة ومرتب على كل ماتش دوري */
const COACHES=[{n:'مدرب شباب صاعد',pr:2000,sal:300,pct:.04},{n:'مدرب محترف',pr:25000,sal:2500,pct:.08},{n:'مدرب خبير',pr:250000,sal:20000,pct:.12},{n:'مدرب النجوم',pr:1500000,sal:70000,pct:.16},{n:'أسطورة التهديف',pr:6000000,sal:180000,pct:.20}];
function pcj(c){if(!c.pcoach)c.pcoach={lv:-1,off:0};return c.pcoach;}
window.coachPct=function(c){const p=pcj(c);return p.lv>=0&&!p.off?COACHES[p.lv].pct:0;};
window.coachAfterMatch=function(c){const p=pcj(c);if(p.lv<0)return;const co=COACHES[p.lv];const due=Math.round(co.sal/4);
 if(c.money>=due){c.money-=due;if(p.off){p.off=0;mail(c,'coach',co.n,'رجعنا نشتغل','الرصيد اتوفر واتخصم المرتب ('+money(due)+'). مستنيك في التمرين.');}}
 else if(!p.off){p.off=1;mail(c,'coach',co.n,'المرتب واقف','الرصيد مش كفاية مرتبي ('+money(due)+' في ماتش الدوري). هوقف شغل معاك لحد ما الرصيد يكفي، وبعدها هرجع لوحدي.');}};
window.renderCoach=function(){const c=typeof App!=='undefined'&&App.c;if(!c)return;const el=document.getElementById('coachBody');if(!el)return;const p=pcj(c);
 let h='';
 if(p.lv>=0){const co=COACHES[p.lv];
  h+=`<div class="ivc"><div class="ttl">مدربك: ${hesc(co.n)}</div><div class="row">تأثير التسجيل: <b style="color:var(--good)">+${Math.round(co.pct*100)}%</b>${p.off?' <b style="color:var(--bad)">(واقف — الرصيد مش كفاية المرتب)</b>':''}</div><div class="row">المرتب: <b>${money(Math.round(co.sal/4))}</b> على كل ماتش دوري</div><div style="margin-top:8px"><button class="btn ghost" id="pcFire">استغنى عنه</button></div></div>`;}
 h+=`<div class="ivc"><div class="ttl">${p.lv>=0?'بدّل مدربك':'عيّن مدرب تسجيل'}</div>${COACHES.map((co,i)=>`<div class="row" style="justify-content:space-between;gap:8px;${i===p.lv?'opacity:.55':''}"><div style="font-size:13px"><b>${hesc(co.n)}</b> · <span style="color:var(--good)">+${Math.round(co.pct*100)}%</span> تسجيل<br><span style="color:var(--mut)">سعر ${money(co.pr)} · مرتب ${money(Math.round(co.sal/4))}/ماتش دوري</span></div><button class="btn sm" data-hire="${i}" ${i===p.lv?'disabled':''}>${i===p.lv?'مدربك':'عيّن'}</button></div>`).join('')}<div style="font-size:12px;color:var(--mut);margin-top:8px">المدرب بيزوّد فرص تسجيلك في الملعب. التبديل بيخصم سعر الجديد والقديم مش بيرجع. لو الرصيد مكفيش المرتب، المدرب بيوقف لحد ما يتوفر. تقدر كمان تعمل إحماء مركّز بإعلان قبل أي ماتش (+10% للماتش ده) حتى من غير مدرب.</div></div>`;
 el.innerHTML=h;
 el.querySelectorAll('[data-hire]').forEach(b=>b.onclick=()=>{const i=+b.dataset.hire;const co=COACHES[i];if(c.money<co.pr){toast('رصيدك مش كفاية — محتاج '+money(co.pr));return;}c.money-=co.pr;p.lv=i;p.off=0;mail(c,'coach',co.n,'مدربك الجديد','شرف كبير أشتغل معاك. هتحس بالفرق في التسجيل من أول ماتش. مرتبي '+money(Math.round(co.sal/4))+' على كل ماتش دوري.');store();toast('عيّنت '+co.n+' — خصم '+money(co.pr));renderCoach();});
 const f=el.querySelector('#pcFire');if(f)f.onclick=()=>{const co=COACHES[p.lv];mail(c,'coach',co.n,'سلام عليكم','تمام يا صديقي، التوفيق في اللي جاي.');p.lv=-1;p.off=0;store();renderCoach();};};

/* ركن الفيفا: قواعد الإيقاف، التظلم بإعلان، شكوى رفض الانتقال، وتنبيهات وغرامات الأخطاء */
function ff(c){if(!c.fifa)c.fifa={cases:[],nw:[],yh:[],acc:0,wrn:0,fin:0,tr:null};return c.fifa;}
function fifaNote(c,t){const F=ff(c);F.nw.unshift('م'+c.season+': '+t);if(F.nw.length>8)F.nw.length=8;}
window.fifaFine=function(c,x){const F=ff(c);F.fin=(F.fin||0)+x;};
window.fifaCase=function(c,kind,sev,txt){const F=ff(c);const p=clamp(.72-sev*.7,.08,.62);F.cases.push({kind,sev,p,txt});fifaNote(c,txt);return p;};
window.fifaAfterMatch=function(c,o){const s=o.s,news=o.news,F=ff(c);if(!s)return;
 /* إنذارين في ماتشين ورا بعض = إيقاف ماتش */
 F.yh.push(s.yc>0||s.rc>0?1:0);if(F.yh.length>2)F.yh.shift();
 if(F.yh.length===2&&F.yh[0]===1&&F.yh[1]===1&&!(c.susp>0)){F.yh=[];c.susp=1;fifaNote(c,'إنذارين في ماتشين ورا بعض — إيقاف ماتش');news.push('الفيفا: إنذارين ورا بعض = إيقاف الماتش الجاي');mail(c,'club','ركن الفيفا','إيقاف بسبب الإنذارات','إنذارين في ماتشين ورا بعض، واللوائح واضحة: إيقاف ماتش. بلاش تهور.');}
 /* تجميع 5 إنذارات في الموسم = إيقاف ماتش */
 while(c.ss.yc>=(F.acc||0)+5){F.acc=(F.acc||0)+5;c.susp=(c.susp||0)+1;fifaNote(c,'تجميع '+F.acc+' إنذارات في الموسم — إيقاف ماتش');news.push('الفيفا: '+F.acc+' إنذارات في الموسم = إيقاف ماتش إضافي');mail(c,'club','ركن الفيفا','إيقاف بسبب تجميع الإنذارات','وصلت '+F.acc+' إنذارات في الموسم. إيقاف ماتش إضافي حسب اللوائح.');}
 /* أخطاء كتير في ماتش واحد: أول مرة تنبيه، وبعدها غرامة 15% من مرتب الأسبوع */
 if(s.fl>=3){F.wrn=(F.wrn||0)+1;
  if(F.wrn===1){fifaNote(c,'تنبيه: أخطاء كتير في ماتش واحد');news.push('تنبيه من الفيفا: أخطاءك المتكررة تحت المراقبة');mail(c,'club','ركن الفيفا','تنبيه رسمي','عملت '+s.fl+' أخطاء في ماتش واحد. ده تنبيه رسمي: المرة الجاية هتبقى غرامة.');}
  else{const fine=Math.round(((c.contract&&c.contract.wage)||0)*.15);if(fine>0){c.money-=fine;F.fin=(F.fin||0)+fine;}fifaNote(c,'غرامة '+money(fine)+' بسبب أخطاء متكررة');news.push('الفيفا: غرامة '+money(fine)+' بسبب الأخطاء المتكررة');mail(c,'club','ركن الفيفا','غرامة أخطاء متكررة','أخطاء كتير تاني في ماتش واحد. اتخصم منك '+money(fine)+'.');}}
 /* قضية الانتقال ليها أجل: ماتشين وبعدين الملف بيتقفل */
 if(F.tr&&c.si>F.tr.si+2){fifaNote(c,'قضية الانتقال اتقفلت — عدّى وقتها');F.tr=null;}};
window.fifaRefused=function(c,of,ch){const F=ff(c);F.tr={of,si:c.si,p:clamp((ch||0)+.1,.15,.7),txt:'إدارة '+c.club.name+' رفضت عرض '+of.club.name};fifaNote(c,'النادي رفض يمشّيك — تقدر تشتكي في الفيفا');};
window.fifaSeasonEnd=function(c){const F=ff(c);const RR=c.league&&c.league.rounds?c.league.rounds.length:30;
 /* اللعب النظيف: موسم من غير طرد وإنذارات قليلة ومشاركة كافية = أسبوعين مرتب هدية */
 if(c.ss.rc===0&&c.ss.yc<=3&&c.ss.apps>=RR*.5){const bn=Math.round(((c.contract&&c.contract.wage)||0)*2);if(bn>0){c.money+=bn;mail(c,'club','ركن الفيفا','جائزة اللعب النظيف','موسم كامل من غير طرد وإنذارات قليلة. الفيفا بتكافئك: '+money(bn)+'.');addNews(c,'me',c.name+' يفوز بجائزة اللعب النظيف');fifaNote(c,'جائزة اللعب النظيف +'+money(bn));}}
 F.yh=[];F.acc=0;F.wrn=0;};
window.renderFifa=function(){const c=typeof App!=='undefined'&&App.c;if(!c)return;const el=document.getElementById('fifaBody');if(!el)return;const F=ff(c);
 const tier=p=>p>=.45?'قوية':p>=.25?'متوسطة':'ضعيفة';
 let h=`<div class="ivc"><div class="ttl">ملفك الانضباطي — موسم ${c.season}</div>
  <div class="row">إنذارات: <b>${c.ss.yc}</b> · طرد: <b>${c.ss.rc}</b> · غرامات الموسم: <b>${money(F.fin||0)}</b></div>
  ${c.susp>0?`<div class="row" style="color:var(--bad)">موقوف: فاضل <b>${c.susp}</b> ماتش إيقاف</div>`:`<div class="row" style="color:var(--good)">مفيش إيقاف عليك دلوقتي</div>`}
  <div style="font-size:12px;color:var(--mut)">القواعد: إنذارين في ماتشين ورا بعض = إيقاف ماتش. كل 5 إنذارات في الموسم = إيقاف ماتش. الطرد بإنذارين = ماتش، والمباشر = ماتشين، ولو بعنف زيادة = 3. الأخطاء الكتير في ماتش واحد بتجيب تنبيه وبعدين غرامة.</div></div>`;
 const open=F.cases.filter(cs=>cs.kind==='red');
 if(open.length&&c.susp>0)h+=`<div class="ivc"><div class="ttl">تظلم من الإيقاف</div>${open.map((cs,i)=>`<div class="row" style="justify-content:space-between;gap:8px"><div style="font-size:13px">${hesc(cs.txt)}<br><span style="color:var(--mut)">حظوظ التظلم: <b>${tier(cs.p)}</b> (حوالي ${Math.round(cs.p*100)}%)</span></div><button class="btn sm gold" data-ape="${i}">تظلم 📺</button></div>`).join('')}<div style="font-size:12px;color:var(--mut);margin-top:6px">التظلم بمشاهدة إعلان. لو الفيفا قبل، الإيقاف بيتلغي فوراً. مرة واحدة لكل طرد.</div></div>`;
 if(F.tr)h+=`<div class="ivc"><div class="ttl">قضية انتقال مفتوحة</div><div class="row" style="justify-content:space-between;gap:8px"><div style="font-size:13px">${hesc(F.tr.txt)}<br><span style="color:var(--mut)">حظوظ كسب القضية: <b>${tier(F.tr.p)}</b> (حوالي ${Math.round(F.tr.p*100)}%) — لو كسبت، النادي مضطر يفتح التفاوض</span></div><button class="btn sm gold" id="ffTr">اشتكي النادي 📺</button></div><div style="font-size:12px;color:var(--mut);margin-top:6px">الشكوى بمشاهدة إعلان. لو ماتشين عدّوا من غير شكوى، الملف بيتقفل لوحده.</div></div>`;
 if(F.nw.length)h+=`<div class="ivc"><div class="ttl">آخر قرارات الفيفا</div>${F.nw.map(t=>`<div class="row" style="font-size:13px">${hesc(t)}</div>`).join('')}</div>`;
 el.innerHTML=h;
 el.querySelectorAll('[data-ape]').forEach(b=>b.onclick=async()=>{const cs=F.cases.filter(x=>x.kind==='red')[+b.dataset.ape];if(!cs)return;b.disabled=true;b.textContent='بيحمّل الإعلان…';const r=await Ads.reward();
  if(r!=='ok'){b.disabled=false;b.textContent='تظلم 📺';toast(r==='cancel'?'لازم تكمّل الإعلان للآخر':'مفيش إعلان متاح دلوقتي');return;}
  F.cases=F.cases.filter(x=>x!==cs);
  if(Math.random()<cs.p){c.susp=0;fifaNote(c,'الفيفا قبل التظلم — الإيقاف اتلغى');addNews(c,'me','الفيفا يقبل تظلم '+c.name+' ويلغي الإيقاف');toast('مبروك! الفيفا قبل التظلم وشال الإيقاف 🎉');}
  else{fifaNote(c,'الفيفا رفض التظلم');addNews(c,'me','الفيفا يرفض تظلم '+c.name+' ضد الإيقاف');toast('للأسف الفيفا رفض التظلم');}
  store();renderFifa();});
 const tb=el.querySelector('#ffTr');if(tb)tb.onclick=async()=>{const T=F.tr;if(!T)return;tb.disabled=true;tb.textContent='بيحمّل الإعلان…';const r=await Ads.reward();
  if(r!=='ok'){tb.disabled=false;tb.textContent='اشتكي النادي 📺';toast(r==='cancel'?'لازم تكمّل الإعلان للآخر':'مفيش إعلان متاح دلوقتي');return;}
  if(Math.random()<T.p){const of=T.of;F.tr=null;of.clubOk=true;fifaNote(c,'كسبت القضية — النادي مضطر يتفاوض');addNews(c,'transfer','الفيفا يُلزم '+c.club.name+' بالتفاوض على رحيل '+c.name);/* (v361) أحياناً الفيفا كمان بيوقف قيد النادي المتعنت — (v362) والوقف حقيقي: قوة النادي في الدوري بتقل (events.js) */if(Math.random()<.35&&typeof evTransferBan==='function')evTransferBan(c);toast('كسبت القضية! النادي هيفتح التفاوض');store();openNegotiation(of,()=>show('phone'));}
  else{F.tr=null;c.coach=clamp(c.coach-5,0,100);fifaNote(c,'خسرت القضية — النادي متمسك بيك');addNews(c,'transfer','الفيفا يرفض شكوى '+c.name+' ضد إدارة '+c.club.name);toast('خسرت القضية… والمدرب مش مبسوط');store();renderFifa();}};};

/* الحركات اللي بتتفتح بالبطولات */
window.sklTrophy=function(c,k){const M={L:'el',C:'db',K:'lt',N:'rb',W:'rb'};const mv=M[k];if(!mv)return;if(!c.sklU)c.sklU={};if(c.sklU[mv])return;c.sklU[mv]=1;
 const nm={el:'إلاستيكو',db:'سحب ولف',lt:'لفة كرويف',rb:'رينبو فليك'}[mv];
 mail(c,'coach','المدرب','حركة جديدة اتفتحت','بعد اللقب اتعلمت '+nm+'! روح صفحة اللاعب وجهّز حركاتك.');
 addNews(c,'me',c.name+' يتقن حركة جديدة: '+nm);};
/* (v356) واجهة الموبايل الجديدة (phone2.js) بتستخدم نفس القواعد دي بالظبط — مفيش تغيير في الفلوس ولا السقوف */
window.PHX={MK,MK_FEE,ASSETS,CHUNK,invCap,invTotal,mkVal,mkInit,hesc,unread,newCount,AGENTS,agentLv,store:()=>store()};
})();

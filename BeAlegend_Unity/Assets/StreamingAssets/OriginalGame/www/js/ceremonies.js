/* Approved 3D ceremonies, connected to real career events. No save schema changes. */
'use strict';
/* (23 نوفمبر — طلب عمر: مفيش فيديوهات خالص — لقطة ثابتة عالية الجودة من لحظة التتويج وبعدين البطاقة) */
const STILL_AT={signing:6.5,trophy:11.8,motm:11.8,award:11.8};
const CareerCeremony={
 active:null,bgFrame:null,
 run(kind,details,then,fallback){
  if(this.active)this.active();
  const c=App.c;if(!c)return fallback();
  const box=$('cer'),screen=$('scr-cer');screen.classList.toggle('signing-static',kind==='signing');if(kind==='motm'&&details.clubObj&&this.motm&&this.motm(details,then))return;if(kind==='signing'){let ended=false;const finish=e=>{if(e)e.stopPropagation();if(ended)return;ended=true;$('cerSkip').onclick=null;App.pres=null;screen.classList.remove('pres');{const dm=$('dim');if(dm)dm.classList.remove('off');}try{SFX.crowd(0,.1);}catch(e){}box.replaceChildren();screen.classList.remove('signing-static');if(this.active===finish)this.active=null;then&&then();};const prs=(()=>{try{if(typeof R3==='undefined'||!R3||!gfxReady||!App.c||!details.clubObj)return null;const c=App.c,cl=details.clubObj;const sl=POS[c.pos].slot;
  const home=Object.assign({},cl,{R:cl.R||60,nm:(CBY[cl.cc]&&CBY[cl.cc].nm)||'ar',star:{slot:sl,st:c.attrs,name:c.name,num:c.num,skin:c.skin,hair:c.hair}});const away=genClubs('ES',1,60,new Set(),2)[0];away.nm='es';
  const pm=new Match({home,away,demo:true,halfLen:60});const st=pm.t[0].star;if(!st)return null;for(const q of pm.all){if(q!==st){q.x=-500;q.y=-500;q.vx=q.vy=0;}}if(pm.referee){pm.referee.x=-500;pm.referee.y=-500;}
  st.x=CX;st.y=CY;st.vx=st.vy=0;st.fx=0;st.fy=-1;pm.ball.owner=null;pm.ball.x=CX+.7;pm.ball.y=CY-.35;pm.ball.z=0;pm.ball.vx=pm.ball.vy=0;pm.phase='present';pm.presT=0;if(renderBudget.level>=2)pm.tod='dusk';return pm;}catch(e){console.error(e);return null;}})();
 if(prs){const ky=kitOf(details.clubObj),nmx=esc(details.name||App.c.name||''),nn=(details.num!=null?details.num:App.c.num);const r=document.createElement('div');r.className='pr';
  r.innerHTML=`<div class="pr-bar t"></div><div class="pr-bar b"></div><div class="pr-flash"></div><div class="pr-num">${nn!=null?esc(String(nn)):''}</div><div class="pr-txt"><div class="pr-crest">${typeof crestHTML==='function'?crestHTML(details.clubObj):''}</div><div class="pr-wel">${esc(details.title||'توقيع العقد')}</div><div class="pr-name">${nmx}</div><div class="pr-club">${esc(details.club||'')}</div><div class="pr-sub">${esc(details.subtitle||'')}</div></div>`;
  box.replaceChildren(r);screen.classList.add('pres');App.pres=prs;try{if(+App.settings.sound){SFX.init();SFX.crowd(.12,.5);}}catch(e){}
  $('cerSkip').textContent='كمّل';$('cerSkip').onclick=finish;this.active=finish;show('cer');{const dm=$('dim');if(dm)dm.classList.add('off');}{const bg=$('demobg'),gv=$('game');if(bg)bg.style.display='none';if(gv)gv.style.visibility='visible';}if(typeof Comm!=='undefined')Comm.stop();return;}
 const C0=App.c||{};const nm=esc(details.name||C0.name||''),nu=(details.num!=null?details.num:C0.num);const root=document.createElement('div');root.className='sg';root.innerHTML=`<div class="sg-brand">${window.I18N&&I18N.en?'PLAYER CAREER':'MASIRET NAGM'}</div><div class="sg-title">${esc(details.title||'توقيع العقد')}</div><div class="sg-paper"><div class="sg-lbl">عقد رسمي</div><div class="sg-crest">${typeof crestHTML==='function'&&details.clubObj?crestHTML(details.clubObj):''}</div><div class="sg-club">${esc(details.club||'')}</div><div class="sg-sub">${esc(details.subtitle||'')}</div><div class="sg-name">${nm}${nu!=null?' · '+nu:''}</div><svg class="sg-sig" viewBox="0 0 220 60" aria-hidden="true"><path pathLength="1" d="M6 40 C 22 8, 34 8, 30 34 S 46 52, 58 22 C 62 12, 70 14, 66 30 S 84 48, 96 26 C 104 12, 112 30, 124 28 S 150 14, 160 30 C 166 40, 176 36, 214 24"/></svg><div class="sg-line"></div><div class="sg-stamp">تم التوقيع</div></div>`;box.replaceChildren(root);$('cerSkip').textContent='كمّل';$('cerSkip').onclick=finish;this.active=finish;show('cer');if(typeof Comm!=='undefined')Comm.stop();return;}const frame=document.createElement('iframe');let ended=false,ready=false,timer;
  const cfg={kind,quality:Math.max(0,Math.min(2,+App.settings.gfx||0)),name:details.name||c.name,num:(details.num!=null?details.num:c.num),skin:details.skin||c.skin||'#C68E64',hair:details.hair||c.hair||'#1A1A1A',kit:details.kit||kitOf(c.club),club:details.club||c.club.name,subtitle:details.subtitle||'',sound:!!(+App.settings.sound),voice:false,still:STILL_AT[kind]===undefined?null:STILL_AT[kind]};/* الصوت البشري متوقف حالياً بقرار عمر (23 نوفمبر) — الجمهور والأجواء بس */
  cfg.shirtName=lastName(cfg.name);
  frame.ceremonyConfig=cfg;frame.title=kind==='signing'?'توقيع العقد ثلاثي الأبعاد':'حفل ثلاثي الأبعاد';
  frame.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;border:0;background:#080d16';
  frame.allow='autoplay';
  const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',message);document.removeEventListener('visibilitychange',visible);frame.remove();$('cerSkip').onclick=null;box.onclick=null;if(this.active===skip)this.active=null;};
  const finish=()=>{if(ended)return;ended=true;cleanup();then&&then();};
  const fail=()=>{if(ended)return;ended=true;cleanup();fallback();};
  const skip=e=>{e&&e.stopPropagation();finish();};
  const message=e=>{if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
   if((e.data==null?void 0:e.data.type)==='masiret-ceremony-ready'){ready=true;clearTimeout(timer);}
   if((e.data==null?void 0:e.data.type)==='masiret-ceremony-still'){ready=true;clearTimeout(timer);const sk=$('cerSkip');if(sk)sk.textContent='كمّل';}
   if((e.data==null?void 0:e.data.type)==='masiret-ceremony-done')finish();
   if((e.data==null?void 0:e.data.type)==='masiret-ceremony-error')fail();
  };
  const visible=()=>{if(!document.hidden&&!ready){clearTimeout(timer);timer=setTimeout(fail,20000);}};
  window.addEventListener('message',message);document.addEventListener('visibilitychange',visible);this.active=skip;
  box.replaceChildren(frame);box.onclick=null;$('cerSkip').onclick=skip;show('cer');
  if(typeof Comm!=='undefined')Comm.stop();
  frame.src='ceremonies/'+(kind==='signing'?'signing':'ceremony')+'.html';
  timer=setTimeout(fail,20000);
 }
};

/* ---------- رجل المباراة: مشهد من محرك اللعبة (تصميم 24 نوفمبر) ----------
   لاعب واحد في الملعب + طبقة DOM/CSS (transform/opacity بس). من غير iframe ومن غير صور/أصوات جديدة.
   البطاقة 1080×1350 بتترسم بس لما اللاعب يدوس مشاركة/تحميل. */
function presMatch(clubObj,star,opts){opts=opts||{};try{
 if(typeof R3==='undefined'||!R3||!gfxReady||!clubObj)return null;
 const home=Object.assign({},clubObj,{R:clubObj.R||60,nm:(CBY[clubObj.cc]&&CBY[clubObj.cc].nm)||'ar',star});
 const away=genClubs('ES',1,60,new Set(),2)[0];away.nm='es';
 const pm=new Match({home,away,demo:true,halfLen:60});const st=pm.t[0].star;if(!st)return null;
 for(const q of pm.all){if(q!==st){q.x=-500;q.y=-500;q.vx=q.vy=0;}}
 if(pm.referee){pm.referee.x=-500;pm.referee.y=-500;}
 st.x=CX;st.y=CY;st.vx=st.vy=0;st.fx=0;st.fy=-1;
 pm.ball.owner=null;pm.ball.x=-500;pm.ball.y=-500;pm.ball.z=0;pm.ball.vx=pm.ball.vy=0;
 pm.phase='present';pm.presT=0;pm.presCam=opts.cam||'';if(renderBudget.level>=2)pm.tod='dusk';return pm;
}catch(e){console.error(e);return null;}}
CareerCeremony.motm=function(d,then){
 const c=App.c,box=$('cer'),screen=$('scr-cer');if(!c||!box||!screen)return false;
 const me=!!d.me,en=!!(window.I18N&&I18N.en),low=!(renderBudget.level>=2);
 const L=en?{t:'Man of the Match',rt:'Rating',g:'Goals',a:'Assists',p:'Touches',vs:'vs',sh:'Share',sv:'Save card',go:'Continue',
   shOk:'Share opened',shNo:'Sharing works in the Android app',shErr:"Couldn't open share",svOk:'Saved to Documents',svNo:'Saving works in the Android app',svErr:'Save failed'}
  :{t:'رجل المباراة',rt:'التقييم',g:'أهداف',a:'أسيست',p:'لمسة',vs:'ضد',sh:'مشاركة',sv:'تحميل',go:'كمّل',
   shOk:'اتفتحت المشاركة',shNo:'المشاركة بتشتغل من تطبيق الأندرويد',shErr:'المشاركة مافتحتش',svOk:'اتحفظت في المستندات',svNo:'الحفظ بيشتغل من تطبيق الأندرويد',svErr:'الحفظ ما نجحش'};
 let ended=false,cv=null,busy=false;const tm=[];
 const finish=e=>{if(e)e.stopPropagation();if(ended)return;ended=true;tm.forEach(clearTimeout);
  $('cerSkip').onclick=null;App.pres=null;screen.classList.remove('pres','motm');{const dm=$('dim');if(dm)dm.classList.remove('off');}
  try{SFX.crowd(0,.1);}catch(e){}box.replaceChildren();if(this.active===finish)this.active=null;then&&then();};
 const prs=(POS[c.pos]&&d.clubObj)?presMatch(d.clubObj,{slot:POS[c.pos].slot,st:c.attrs,name:d.name,num:d.num,skin:d.skin,hair:d.hair},{cam:'hero'}):null;
 /* التقييم: كل رقم شريط 0-9 مرتين بيتحرك بـ transform بس */
 const rv=Math.min(10,Math.max(0,+d.rt||0)),rs=rv>=10?'10':rv.toFixed(1),rc=rv>=8?'#F5C84B':rv>=7?'#F4BD32':'#8fd0ff';
 let di=0;const roll=rs.split('').map(ch=>/\d/.test(ch)
  ?`<span class="mo-dg"><span class="mo-strip" style="--d:${ch};--i:${di++}">${'01234567890123456789'.split('').join('<br>')}</span></span>`
  :`<span class="mo-dot">${esc(ch)}</span>`).join('');
 const chips=[[d.g,L.g],[d.a,L.a],[d.tch,L.p]].filter(x=>+x[0]>0)
  .map((x,i)=>`<div class="mo-chip" style="--i:${i}"><b>${esc(String(+x[0]||0))}</b><span>${esc(x[1])}</span></div>`).join('');
 const act=(me?`<button class="btn gold sm mo-sh" data-k="share">📤 ${L.sh}</button><button class="btn ghost sm mo-sh" data-k="save">⬇ ${L.sv}</button>`:'')
  +`<button class="btn ${me?'ghost':'gold'} sm mo-go" data-k="go">${L.go}</button>`;
 const kit=d.kit||[];
 const r=document.createElement('div');r.className='mo'+(low?' lo':'')+(prs?'':' flat');
 r.style.setProperty('--k1',kit[0]||'#F4BD32');r.style.setProperty('--k2',kit[1]||kit[0]||'#fff');r.style.setProperty('--rc',rc);
 r.innerHTML=`<div class="mo-flatk"></div><div class="mo-beam"></div>
<div class="mo-numw"><span class="mo-num">${d.num!=null?esc(String(d.num)):''}</span></div>
<div class="mo-flash"></div><div class="mo-bar t"></div><div class="mo-bar b"></div>
<div class="mo-txt">
 <div class="mo-tag"><span>★</span>${esc(L.t)}</div>
 <div class="mo-id"><div class="mo-crest">${typeof crestHTML==='function'&&d.clubObj?crestHTML(d.clubObj):''}</div><div class="mo-name">${esc(d.name||'')}</div></div>
 <div class="mo-kit"></div>
 <div class="mo-club">${esc(d.club||'')}</div>
 <div class="mo-meta">${d.vs?esc(L.vs+' '+d.vs):''}${d.vs&&d.comp?' · ':''}${esc(d.comp||'')}</div>
 <div class="mo-row"><div class="mo-rate"><div class="mo-rv">${roll}</div><div class="mo-rl">${esc(L.rt)}</div></div><div class="mo-chips">${chips}</div></div>
 <div class="mo-act">${act}</div>
</div>`;
 const card=async()=>{if(cv)return cv;const o=d.poster;try{if(typeof cardPhoto==='function')o.photo=(await cardPhoto())||null;}catch(e){}cv=Poster.draw(o);return cv;};
 const ff=()=>{if(r.classList.contains('done'))return;r.classList.add('ff','done');if(prs)prs.presT=Math.max(prs.presT||0,4.8);};
 r.onclick=async e=>{const b=e.target.closest('button[data-k]');if(!b){ff();return;}e.stopPropagation();const k=b.dataset.k;
  if(k==='go')return finish(e);if(busy||!d.poster)return;busy=true;
  try{const cc=await card();
   if(k==='share'){try{const x=await Poster.share(cc,d.poster.title);toast(x.ok?L.shOk:L.shNo);}catch(er){toast(L.shErr);}}
   else{try{const x=await Poster.save(cc);toast(x.ok?L.svOk:L.svNo);}catch(er){toast(L.svErr);}}
  }catch(er){console.warn('poster',er);toast(k==='share'?L.shErr:L.svErr);}busy=false;};
 if(this.active)this.active();
 box.replaceChildren(r);screen.classList.add('motm');
 tm.push(setTimeout(()=>r.classList.add('done'),4600));
 try{if(+App.settings.sound){SFX.init();SFX.crowd(.12,.5);if(!low){tm.push(setTimeout(()=>{try{SFX.crowd(.24,.3);}catch(e){}},3500));tm.push(setTimeout(()=>{try{SFX.crowd(.12,1.5);}catch(e){}},4300));}}}catch(e){}
 $('cerSkip').onclick=finish;this.active=finish;show('cer');
 if(prs){screen.classList.add('pres');App.pres=prs;{const dm=$('dim');if(dm)dm.classList.add('off');}
  {const bg=$('demobg'),gv=$('game');if(bg)bg.style.display='none';if(gv)gv.style.visibility='visible';}}
 if(typeof Comm!=='undefined')Comm.stop();return true;
};
/* مشهد رجل المباراة: نفس الشاشة للاعب نفسه وللاعب تاني. البطاقة للاعب نفسه بس (مشاركة/تحميل) */
function motmScene(M,c,info,rt,s,then){const me=!!M.me;
 const cl=(M.team===c.club.name||me)?c.club:(M.team===info.opp.name?info.opp:c.club);
 const mine=cl===c.club;
 const d={me,name:me?c.name:M.name,num:me?c.num:M.num,skin:me?c.skin:pick(FSKIN),hair:me?c.hair:pick(FHAIR),
  clubObj:cl,club:cl.name,kit:kitOf(cl),vs:mine?info.opp.name:c.club.name,comp:info.label,
  rt:me?rt:M.rt,g:me?s.g:(M.g||0),a:me?s.a:(M.a||0),tch:me?(s.p||0):0,poster:me?motmPoster(c,info,rt,s):null};
 if(typeof CareerCeremony==='undefined'||!CareerCeremony.motm(d,then))return me?showPoster(d.poster,then):motmFilm(M,then);}

/* خلفية لقطة الحفل الثابتة داخل شاشة البطاقة (تصميم عمر المعتمد 23 نوفمبر: المشهد ورا البطاقة، التصدير للبطاقة بس) */
CareerCeremony.stillBg=function(box,kind,details){
 const c=App.c;if(!c||!box)return null;
 if(this.bgFrame)this.bgFrame.remove();
 const frame=document.createElement('iframe');
 const cfg={kind,quality:Math.max(0,Math.min(2,+App.settings.gfx||0)),name:details.name||c.name,num:(details.num!=null?details.num:c.num),skin:details.skin||c.skin||'#C68E64',hair:details.hair||c.hair||'#1A1A1A',kit:details.kit||kitOf(c.club),club:details.club||c.club.name,subtitle:details.subtitle||'',sound:false,voice:false,still:STILL_AT[kind]===undefined?11.8:STILL_AT[kind],rise:.3,shift:.6};
 cfg.shirtName=lastName(cfg.name);
 frame.ceremonyConfig=cfg;frame.title='مشهد حفل الجائزة';frame.setAttribute('aria-hidden','true');
 frame.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;border:0;background:#080d16';
 box.replaceChildren(frame);
 frame.src='ceremonies/ceremony.html';
 this.bgFrame=frame;return frame;
};
CareerCeremony.stillBgClear=function(){if(this.bgFrame){this.bgFrame.remove();this.bgFrame=null;}};
{
 const oldSign=showSign,oldTrophy=trophyFilm,oldMotm=motmFilm,oldBallon=ballonFilm;
 showSign=function(club,title,subtitle,then){CareerCeremony.run('signing',{club:club.name,clubObj:club,kit:kitOf(club),subtitle,title},then,()=>oldSign(club,title,subtitle,then));};
 trophyFilm=function(o,then){const c=App.c;CareerCeremony.run('trophy',{name:o.me===false?'الكابتن':c.name,num:o.num,kit:o.k,club:o.team,subtitle:o.comp},then,()=>oldTrophy(o,then));};
 motmFilm=function(o,then){CareerCeremony.run('motm',{name:o.name,num:o.num,kit:o.k,club:o.team,subtitle:'رجل المباراة · '+o.rt.toFixed(1),skin:o.me?App.c.skin:'#C68E64',hair:o.me?App.c.hair:'#1A1A1A'},then,()=>oldMotm(o,then));};
 ballonFilm=function(o,then){const w=o.top[0];CareerCeremony.run('award',{name:w.me?App.c.name:w.n,club:w.club||'الكرة الذهبية',subtitle:'الكرة الذهبية '+o.year,kit:w.me?kitOf(App.c.club):['#14161c','#C9A227','#14161c'],skin:w.me?App.c.skin:'#C68E64',hair:w.me?App.c.hair:'#1A1A1A'},then,()=>oldBallon(o,then));};
}

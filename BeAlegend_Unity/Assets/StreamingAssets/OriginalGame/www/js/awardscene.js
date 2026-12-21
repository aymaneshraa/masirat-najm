/* مشاهد جوايز الموسم: نفس لغة تصميم رجل المباراة (لاعب واحد على ملعب اللعبة + طبقة DOM) مع اختلاف الإضاءة والكاميرا والألوان لكل جائزة.
   البطاقة 1080×1350 هي نفسها الطبقة اللي بتتشارك/تتحمّل (بتترسم عند الضغط بس). من غير صور/أصوات جديدة. */
'use strict';
const AWARD_V={
 scorer:{ar:'هداف الدوري',en:'Golden Boot',tod:'night',ac:'#F5C84B',cam:{a:.62,s:.46,h:.4,r0:13.5,r1:6.2},bx:'14vw',bw:'24vw',bo:.14},
 assist:{ar:'ملك الأسيست',en:'Assist King',tod:'dusk',ac:'#F4BD32',cam:{a:-.5,s:-.34,h:.8,r0:13,r1:6.8},bx:'30vw',bw:'30vw',bo:.1},
 mvp:{ar:'أفضل لاعب في الدوري',en:'League Player of the Season',tod:'',ac:'#6FB7FF',cam:{a:.14,s:.08,h:.55,r0:12.5,r1:6.4},bx:'20vw',bw:'34vw',bo:.1},
 young:{ar:'أحسن لاعب شاب',en:'Young Player of the Season',tod:'fog',ac:'#7DE3E0',cam:{a:-.22,s:-.12,h:1.05,r0:11.5,r1:6.9},bx:'8vw',bw:'22vw',bo:.16},
 xi:{ar:'تشكيلة الموسم',en:'Team of the Season',tod:'',ac:'#E7ECF5',cam:{a:.92,s:.5,h:.6,r0:14.5,r1:7.2},bx:'26vw',bw:'28vw',bo:.1},
 cont:{ar:'أفضل لاعب في القارة',en:'Continental Player of the Year',tod:'night',ac:'#8FB0FF',cam:{a:-.7,s:-.5,h:.3,r0:14,r1:6},bx:'18vw',bw:'30vw',bo:.16},
 world:{ar:'الكرة الذهبية',en:"Ballon d'Or",tod:'night',ac:'#FFE08A',cam:{a:0,s:0,h:.15,r0:15.5,r1:5.4},bx:'12vw',bw:'44vw',bo:.22}};
/* قايمة الجوايز اللي اللاعب كسبها الموسم ده (مشهد لكل واحدة). غير كده الجايزة بتفضل صف نص في شاشة الحفل */
function awardQueue(c,I){if(!c||!I)return null;const out=[],won=n=>(I.la||[]).some(a=>a.me&&a.n===n);
 const avgS=c.ss.apps?c.ss.rs/c.ss.apps:0,avgL=c.ssL.apps?c.ssL.rs/c.ssL.apps:0,yr=seasonYear(c),L=c.ssL,S=c.ss;
 const lg=(k,tl,vs,hv,hlA,hlE,tier)=>out.push({key:k,hv,hlA,hlE,chips:vs,tier:tier||'league',poster:{tier:tier||'league',tierLabel:'جائزة نهاية الموسم',title:AWARD_V[k].ar,comp:c.tierName+' · موسم '+yr,name:c.name,club:c.club.name,stats:[[L.apps,'ماتش'],[L.g,'هدف'],[L.a,'أسيست'],[avgL.toFixed(1),'تقييم']]},comp:c.tierName+' · '+yr});
 const base=[[L.apps,'apps'],[L.g,'g'],[L.a,'a']];
 if(won('هداف الدوري'))lg('scorer',0,[[L.apps,'apps'],[L.a,'a'],[avgL.toFixed(1),'rt']],L.g,'هدف','Goals');
 if(won('ملك الأسيست'))lg('assist',0,[[L.apps,'apps'],[L.g,'g'],[avgL.toFixed(1),'rt']],L.a,'أسيست','Assists');
 if(I.lgBest)lg('mvp',0,base,avgL.toFixed(1),'التقييم','Rating');
 if(won('أحسن لاعب شاب'))lg('young',0,base,avgL.toFixed(1),'التقييم','Rating');
 if(won('تشكيلة الموسم'))lg('xi',0,base,avgL.toFixed(1),'التقييم','Rating');
 const big=(k,tier,title,comp)=>out.push({key:k,hv:avgS.toFixed(1),hlA:'التقييم',hlE:'Rating',chips:[[S.apps,'apps'],[S.g,'g'],[S.a,'a']],tier,comp,poster:{tier,tierLabel:'جائزة نهاية الموسم',title,comp:comp,name:c.name,club:c.club.name,stats:[[S.apps,'ماتش'],[S.g,'هدف'],[S.a,'أسيست'],[avgS.toFixed(1),'تقييم']]}});
 if(I.contBest)big('cont','cont','أفضل لاعب في القارة',(c.cont&&c.cont.name||'البطولة القارية')+' · موسم '+yr);
 if(I.ballon)big('world','world','أفضل لاعب في العالم','الكرة الذهبية · موسم '+yr);
 return out.length?out:null;}
CareerCeremony.award=function(o,then){
 const c=App.c,box=$('cer'),screen=$('scr-cer'),V=AWARD_V[o.key]||AWARD_V.mvp;if(!c||!box||!screen)throw new Error('award');
 const en=!!(window.I18N&&I18N.en),low=!(renderBudget.level>=2);
 const T=en?{apps:'Apps',g:'Goals',a:'Assists',rt:'Rating',sh:'Share',sv:'Save card',go:'Continue',shOk:'Share opened',shNo:'Sharing works in the Android app',shErr:"Couldn't open share",svOk:'Saved to Documents',svNo:'Saving works in the Android app',svErr:'Save failed',tg:'Season Award'}
  :{apps:'ماتش',g:'أهداف',a:'أسيست',rt:'التقييم',sh:'مشاركة',sv:'تحميل',go:'كمّل',shOk:'اتفتحت المشاركة',shNo:'المشاركة بتشتغل من تطبيق الأندرويد',shErr:'المشاركة مافتحتش',svOk:'اتحفظت في المستندات',svNo:'الحفظ بيشتغل من تطبيق الأندرويد',svErr:'الحفظ ما نجحش',tg:'جائزة الموسم'};
 let ended=false,cv=null,busy=false;const tm=[];
 const finish=e=>{if(e)e.stopPropagation();if(ended)return;ended=true;tm.forEach(clearTimeout);
  $('cerSkip').onclick=null;App.pres=null;screen.classList.remove('pres','motm');{const dm=$('dim');if(dm)dm.classList.remove('off');}
  try{SFX.crowd(0,.1);}catch(e){}box.replaceChildren();if(this.active===finish)this.active=null;then&&then();};
 const prs=(typeof presMatch==='function'&&POS[c.pos])?presMatch(c.club,{slot:POS[c.pos].slot,st:c.attrs,name:c.name,num:c.num,skin:c.skin,hair:c.hair},{cam:'hero'}):null;
 if(prs){prs.presVar=V.cam;if(V.tod&&renderBudget.level>=2)prs.tod=V.tod;else if(!V.tod)prs.tod=undefined;}
 const hv=String(o.hv),hc=V.ac;let di=0;
 const roll=hv.split('').map(ch=>/\d/.test(ch)?`<span class="mo-dg"><span class="mo-strip" style="--d:${ch};--i:${di++}">${'01234567890123456789'.split('').join('<br>')}</span></span>`:`<span class="mo-dot">${esc(ch)}</span>`).join('');
 const chips=o.chips.filter(x=>+x[0]>0||x[1]==='rt').map((x,i)=>`<div class="mo-chip" style="--i:${i}"><b>${esc(String(x[0]))}</b><span>${esc(T[x[1]])}</span></div>`).join('');
 const act=`<button class="btn gold sm mo-sh" data-k="share">📤 ${T.sh}</button><button class="btn ghost sm mo-sh" data-k="save">⬇ ${T.sv}</button><button class="btn ghost sm mo-go" data-k="go">${T.go}</button>`;
 const kit=kitOf(c.club);
 const r=document.createElement('div');r.className='mo aw aw-'+o.key+(low?' lo':'')+(prs?'':' flat');
 r.style.setProperty('--k1',kit[0]||'#F4BD32');r.style.setProperty('--k2',kit[1]||kit[0]||'#fff');r.style.setProperty('--rc',hc);r.style.setProperty('--ac',hc);r.style.setProperty('--bx',V.bx);r.style.setProperty('--bw',V.bw);r.style.setProperty('--bo',V.bo);
 r.innerHTML=`<div class="mo-flatk"></div><div class="mo-beam"></div><div class="mo-beam b2"></div>
<div class="mo-numw"><span class="mo-num">${c.num!=null?esc(String(c.num)):''}</span></div>
<div class="mo-flash"></div><div class="mo-bar t"></div><div class="mo-bar b"></div>
<div class="mo-txt">
 <div class="mo-tag"><span>★</span>${esc(en?V.en:V.ar)}</div>
 <div class="mo-id"><div class="mo-crest">${typeof crestHTML==='function'?crestHTML(c.club):''}</div><div class="mo-name">${esc(c.name||'')}</div></div>
 <div class="mo-kit"></div>
 <div class="mo-club">${esc(c.club.name||'')}</div>
 <div class="mo-meta">${esc(en?T.tg+' '+seasonYear(c):T.tg+' '+seasonYear(c))}</div>
 <div class="mo-row"><div class="mo-rate"><div class="mo-rv">${roll}</div><div class="mo-rl">${esc(en?o.hlE:o.hlA)}</div></div><div class="mo-chips">${chips}</div></div>
 <div class="mo-act">${act}</div>
</div>`;
 const card=async()=>{if(cv)return cv;const p=o.poster;try{if(typeof cardPhoto==='function')p.photo=(await cardPhoto())||null;}catch(e){}cv=Poster.draw(p);return cv;};
 const ff=()=>{if(r.classList.contains('done'))return;r.classList.add('ff','done');if(prs)prs.presT=Math.max(prs.presT||0,4.8);};
 r.onclick=async e=>{const b=e.target.closest('button[data-k]');if(!b){ff();return;}e.stopPropagation();const k=b.dataset.k;
  if(k==='go')return finish(e);if(busy)return;busy=true;
  try{const cc=await card();
   if(k==='share'){try{const x=await Poster.share(cc,o.poster.title);toast(x.ok?T.shOk:T.shNo);}catch(er){toast(T.shErr);}}
   else{try{const x=await Poster.save(cc);toast(x.ok?T.svOk:T.svNo);}catch(er){toast(T.svErr);}}
  }catch(er){console.warn('poster',er);toast(k==='share'?T.shErr:T.svErr);}busy=false;};
 if(this.active)this.active();
 box.replaceChildren(r);screen.classList.add('motm');
 tm.push(setTimeout(()=>r.classList.add('done'),4600));
 try{if(+App.settings.sound){SFX.init();SFX.crowd(.12,.5);if(!low){tm.push(setTimeout(()=>{try{SFX.crowd(.24,.3);}catch(e){}},3500));tm.push(setTimeout(()=>{try{SFX.crowd(.12,1.5);}catch(e){}},4300));}}}catch(e){}
 $('cerSkip').onclick=finish;this.active=finish;show('cer');
 if(prs){screen.classList.add('pres');App.pres=prs;{const dm=$('dim');if(dm)dm.classList.add('off');}
  {const bg=$('demobg'),gv=$('game');if(bg)bg.style.display='none';if(gv)gv.style.visibility='visible';}}
 if(typeof Comm!=='undefined')Comm.stop();return true;
};

/* مسيرة نجم V36 — ضغط تكتيكي أذكى، صراع جسماني أكثر توازناً، وتفاصيل لاعب محسّنة */
(function(){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function pressScore(m,t,p,target,carrier){
  const px=Number.isFinite(p.x)?p.x:target[0],py=Number.isFinite(p.y)?p.y:target[1];
  const dx=target[0]-px,dy=target[1]-py,d=hyp(dx,dy);
  const stamina=clamp(Number.isFinite(p.stam)?p.stam/100:.75,.25,1);
  const stats=p.st||{},accStat=Number.isFinite(stats.acc)?stats.acc:65,reactStat=Number.isFinite(stats.react)?stats.react:65;
  const acc=clamp(.90+(accStat-65)/520+(reactStat-65)/1200,.78,1.10);
  const baseSpeed=Number.isFinite(p.mse)?p.mse:(Number.isFinite(p.ms)?p.ms:6);
  const speed=Math.max(3.2,baseSpeed*(.84+.16*stamina)*acc);
  const fx=Number.isFinite(p.fx)?p.fx:1,fy=Number.isFinite(p.fy)?p.fy:0;
  const facing=hyp(fx,fy)||1;
  const dot=clamp((fx*dx+fy*dy)/(facing*(d||1)),-1,1);
  const turn=(1-dot)*.16;
  const fatigue=(1-stamina)*.11;
  let lane=0;
  if(carrier){
   // إعطاء أفضلية بسيطة للمدافع الذي يسبق حامل الكرة ويستطيع إغلاق طريقه، لا لمجرد الأقرب خلفه.
   const ahead=(px-carrier.x)*(t.dir||1);
   if(ahead>1.5)lane-=Math.min(.12,(ahead-1.5)*.008);
   else if(ahead< -5)lane+=Math.min(.16,(-ahead-5)*.009);
  }
  const role=p.role==='FW'?.055:p.role==='MF'?-.025:0;
  const score=d/speed+turn+fatigue+lane+role;
  return Number.isFinite(score)?score:1e6;
 }
 function updatePressers(m,t){
  const b=m.ball,carrier=b.owner&&b.owner.team!==t?b.owner:null;
  if(m.phase!=='play'||m.restartKind||b.inHands||(b.owner&&b.owner.team===t))return;
  if(!carrier&&b.target&&b.target.team===t)return;
  if(m.time-(t._v36PressAt||-9)<.14)return;
  t._v36PressAt=m.time;
  let target;
  if(carrier){const cvx=Number.isFinite(carrier.vx)?carrier.vx:0,cvy=Number.isFinite(carrier.vy)?carrier.vy:0;target=[carrier.x+clamp(cvx*.22,-1.8,1.8),carrier.y+clamp(cvy*.22,-1.8,1.8)];}
  else{
   try{target=typeof m.ballAt==='function'?m.ballAt(.22):[b.x+b.vx*.22,b.y+b.vy*.22];}
   catch(_){target=[b.x+b.vx*.18,b.y+b.vy*.18];}
  }
  if(!target||!Number.isFinite(target[0])||!Number.isFinite(target[1]))return;
  const h=m.human;
  const eligible=t.pl.filter(p=>p&&p.role!=='GK'&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&!p.off&&!(p.stun>0)&&!(p.enterT>0)&&!(p.upT>0)&&!(p.slide>0)&&!(p.diveT>0)&&!p.tkL&&!(h&&(p===h.ctrl||p===h.p2)));
  if(!eligible.length)return;
  const ranked=eligible.map(p=>({p,c:pressScore(m,t,p,target,carrier)})).sort((a,z)=>a.c-z.c);
  let first=ranked[0];
  const old=ranked.find(x=>x.p===t.chaser);
  // منع التبديل المتكرر بين مدافعين متقاربين في زمن الوصول.
  if(old&&old.c<=first.c+.14)first=old;
  let rest=ranked.filter(x=>x.p!==first.p);
  if(rest.length){
   rest=rest.map(x=>({p:x.p,c:x.c+(hyp(x.p.x-first.p.x,x.p.y-first.p.y)<2.8?.13:0)})).sort((a,z)=>a.c-z.c);
  }
  let second=rest[0]||null;
  const oldSecond=rest.find(x=>x.p===t.second);
  if(oldSecond&&second&&oldSecond.c<=second.c+.12)second=oldSecond;
  t.chaser=first.p;
  t.second=second?second.p:null;
 }
 try{
  if(typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.tactic==='function'&&!Match.prototype._v36TacticPatch){
   const originalTactic=Match.prototype.tactic;
   Match.prototype.tactic=function(t,o,bx){
    const result=originalTactic.call(this,t,o,bx);
    try{if(t)updatePressers(this,t);}catch(e){console.warn('V36 presser update skipped',e);}
    return result;
   };
   Match.prototype._v36TacticPatch=true;
  }
 }catch(e){console.warn('V36 tactical polish skipped',e);}
 window.V36_BUILD='V36';
})();

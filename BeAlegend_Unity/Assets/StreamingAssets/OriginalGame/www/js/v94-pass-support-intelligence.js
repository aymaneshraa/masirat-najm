/* Masirat Najm V94 — safer pass choice and restrained off-ball support.
   This layer is deliberately additive and conservative:
   - It may replace an AI ground pass only when the core's chosen receiver is
     poorly served by the current lane and another teammate has a clearly safer,
     reachable outlet. Existing through balls, lobs, restarts, and human choices
     remain untouched.
   - It may shift one already-assigned AI support target by less than one metre
     when that small move materially improves a passing lane. It does not create
     a new run, change speed, or override marking/set-piece duties.
   Match.pass(), movement integration, offside, and ball physics remain core-owned.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.bestPass==='function'&&typeof Match.prototype.think==='function'&&
  typeof Match.prototype.other==='function'&&typeof window!=='undefined'&&
  window.__V93_FIRST_TOUCH_PROTECTION===true&&window.__V92_PATCHED===true&&
  window.__V91_PATCHED===true;
 window.V94_BUILD=ready?'V94-SAFE-PASS-AND-SUPPORT':'V94-CORE-MISSING';
 window.__V94_PASS_SUPPORT=!!ready;
 if(!ready){console.warn('V94 pass/support layer not attached; V93 gameplay remains available.');return;}
 if(window.__V94_PATCHED)return;
 const oldBestPass=Match.prototype.bestPass;
 const oldThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;
 const midX=()=>typeof CX==='number'?CX:52.5;
 const midY=()=>typeof CY==='number'?CY:34;
 function humanOwns(m,p){const h=m&&m.human;return !!(h&&(h.ctrl===p||h.p2===p));}
 function activeOutfield(p){return !!(p&&p.role!=='GK'&&!p.off&&!p.subbed&&
  finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&finite(p.upT,0)<=0&&
  finite(p.enterT,0)<=0&&finite(p.diveT,0)<=0&&!p.pend&&!p.tkL);}
 function segmentMetrics(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy||1;
  const u=clamp(((px-ax)*dx+(py-ay)*dy)/den,0,1);
  return {u,d:hyp(px-(ax+dx*u),py-(ay+dy*u)),x:ax+dx*u,y:ay+dy*u};
 }
 function offsideSafe(m,t,x){
  if(typeof window!=='undefined'&&window.__noOffside)return true;
  if(typeof m.offLine!=='function'||typeof m.offAdv!=='function')return true;
  const limit=Math.max(midX(),m.offLine(t)-.6);
  return m.offAdv(t,x)<=limit+.015;
 }
 function passMeasure(m,p,q){
  if(!p||!q||!activeOutfield(q)||q===p||q.team!==p.team)return null;
  const t=p.team,o=m.other(t);if(!t||!o||!Array.isArray(o.pl))return null;
  const tx=q.x+finite(q.vx,0)*.35,ty=q.y+finite(q.vy,0)*.35;
  const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy),progress=dx*(t.dir===-1?-1:1);
  if(d<4.5||d>29||progress< -7||progress>25)return null;
  if(!offsideSafe(m,t,tx))return null;
  const ballSpeed=clamp(9+d*.45,10,24)*.82,ballTime=d/ballSpeed;
  const receiverSpeed=clamp(finite(q.mse,finite(q.ms,6.5)),4.1,9.5);
  const receiverTime=hyp(tx-q.x,ty-q.y)/receiverSpeed;
  if(receiverTime>ballTime+.3)return null;
  let lane=99,space=99,blockTime=99,nearest=null;
  for(const r of o.pl){
   if(!activeOutfield(r))continue;
   const rx=r.x+clamp(finite(r.vx,0),-4.5,4.5)*.16;
   const ry=r.y+clamp(finite(r.vy,0),-4.5,4.5)*.16;
   const seg=segmentMetrics(rx,ry,p.x,p.y,tx,ty);
   if(seg.d<lane)lane=seg.d;
   const end=hyp(rx-tx,ry-ty);if(end<space){space=end;nearest=r;}
   const rSpeed=clamp(finite(r.mse,finite(r.ms,6.5)),4.1,9.5);
   const reach=Math.max(0,hyp(rx-seg.x,ry-seg.y)-.8)/rSpeed;
   const ballAt=seg.u*ballTime;
   if(seg.d<2.45&&reach<=ballAt+.08)blockTime=Math.min(blockTime,reach);
  }
  if(lane<1.9||space<3.05||blockTime<99)return null;
  const oppSpeed=nearest?clamp(finite(nearest.mse,finite(nearest.ms,6.5)),4.1,9.5):9.5;
  const opponentTime=nearest?Math.max(0,space-.85)/oppSpeed:99;
  if(opponentTime<receiverTime+.12)return null;
  const forwardRun=clamp(finite(q.vx,0)*(t.dir===-1?-1:1)*.16,-.7,1.15);
  const roleBonus=q.role==='FW'?.18:q.role==='MF'?.13:.02;
  const score=Math.min(lane,6)*.88+Math.min(space,8)*.43+
   clamp(progress,-7,20)*.105-d*.042-receiverTime*.32+forwardRun+roleBonus;
  return {q,tx,ty,d,progress,lane,space,receiverTime,opponentTime,score,
   risk:clamp(.22-lane*.035+(4.2-space)*.025,0,.28)};
 }
 function choosePassUpgrade(m,p,base,lobOK,forceLob){
  if(!base||!base.p||base.lob||base.thru||forceLob||m.restartKind||
     m.phase!=='play'||!p||p.role==='GK'||humanOwns(m,p)||
     (m.ball&&m.ball.owner!==p)||hyp(base.p.x-p.x,base.p.y-p.y)>29)return base;
  // Never replace a deliberate pass to the user's selected player.
  if(humanOwns(m,base.p))return base;
  const baseM=passMeasure(m,p,base.p);
  // The core choice is retained whenever it is already a dependable ground pass.
  if(baseM&&baseM.lane>=2.35&&baseM.space>=3.85&&finite(base.risk,0)<=.34)return base;
  let best=null;
  for(const q of p.team.pl||[]){
   if(q===base.p||q===p||q.role==='GK'||!activeOutfield(q)||humanOwns(m,q))continue;
   const mt=passMeasure(m,p,q);if(!mt)continue;
   // Prefer a genuinely clearer route; do not trade away meaningful progression.
   const baseProg=baseM?baseM.progress:(base.p.x-p.x)*(p.team.dir===-1?-1:1);
   if(mt.progress<baseProg-4.5)continue;
   if(!best||mt.score>best.score)best=mt;
  }
  if(!best)return base;
  const baseScore=baseM?baseM.score:-2;
  if(best.lane<2.3||best.space<3.7||best.score<baseScore+1.05)return base;
  return {p:best.q,lob:false,thru:false,risk:best.risk,
   v94SaferOutlet:true,v94Lane:best.lane,v94Space:best.space};
 }
 Match.prototype.bestPass=function(p,lobOK,forceLob){
  const base=oldBestPass.apply(this,arguments);
  try{return choosePassUpgrade(this,p,base,lobOK,forceLob);}
  catch(e){console.warn('V94 pass selection skipped; core choice retained.',e);return base;}
 };
 function supportEligible(m,t,p,c){
  if(!activeOutfield(p)||p.team!==t||p===c||humanOwns(m,p)||
     !['near','wide','cover'].includes(p.supRole)||
     !Array.isArray(p.tgt)||p.tgt.length<2||!p.supT||p.des||
     p===t.chaser||p===t.second||p._v91SupportAngle)return false;
  if(t.run&&t.run.p===p||t.third&&t.third.p===p||t.cut&&t.cut.p===p)return false;
  if(t.mk&&typeof t.mk.has==='function'&&t.mk.has(p))return false;
  if(t._v80Screen&&t._v80Screen.p===p||t._v85Runner&&t._v85Runner.p===p||
     t._v82WideRun&&t._v82WideRun.p===p)return false;
  return true;
 }
 function nearestPressure(m,t,c){
  let best=99,closing=0;
  for(const q of m.other(t).pl||[]){
   if(!activeOutfield(q))continue;
   const dx=c.x-q.x,dy=c.y-q.y,d=hyp(dx,dy);if(d>=best)continue;
   const ux=dx/(d||1),uy=dy/(d||1);
   closing=(finite(q.vx,0)-finite(c.vx,0))*ux+(finite(q.vy,0)-finite(c.vy,0))*uy;
   best=d;
  }
  return {d:best,closing};
 }
 function supportTargetMetrics(m,t,c,p,pt,opp){
  const d=hyp(pt[0]-c.x,pt[1]-c.y);
  if(d<5||d>18.5||pt[0]<2.5||pt[0]>fieldL()-2.5||pt[1]<3||pt[1]>fieldW()-3||!offsideSafe(m,t,pt[0]))return null;
  let lane=99,space=99,nearest=null;
  for(const q of opp){
   const seg=segmentMetrics(q.x+finite(q.vx,0)*.12,q.y+finite(q.vy,0)*.12,c.x,c.y,pt[0],pt[1]);
   if(seg.d<lane)lane=seg.d;
   const end=hyp(q.x+finite(q.vx,0)*.12-pt[0],q.y+finite(q.vy,0)*.12-pt[1]);
   if(end<space){space=end;nearest=q;}
  }
  let mateSpace=99;
  for(const mate of t.pl||[]){if(!activeOutfield(mate)||mate===p)continue;mateSpace=Math.min(mateSpace,hyp(mate.x-pt[0],mate.y-pt[1]));}
  if(mateSpace<1.75||lane<1.65||space<2.9)return null;
  const ownSpeed=clamp(finite(p.mse,finite(p.ms,6.5)),4.1,9.5),eta=hyp(p.x-pt[0],p.y-pt[1])/ownSpeed;
  const oppSpeed=nearest?clamp(finite(nearest.mse,finite(nearest.ms,6.5)),4.1,9.5):9.5;
  const oppEta=nearest?Math.max(0,space-.85)/oppSpeed:99;
  if(eta>2.35||eta>oppEta+.78)return null;
  return {lane,space,mateSpace,eta,oppEta,
   score:Math.min(lane,5)*.82+Math.min(space,7)*.34+Math.min(mateSpace,5)*.12-eta*.18};
 }
 function applySupportOutlet(m){
  const b=m&&m.ball;
  if(!b||m.phase!=='play'||m.restartKind||!b.owner||b.inHands||b.owner.role==='GK')return null;
  const c=b.owner,t=c.team;
  if(!t||!Array.isArray(t.sup)||!t.sup.length)return null;
  // Close pressure belongs to V91's pressure-aware angle layer.
  const pressure=nearestPressure(m,t,c);
  if(pressure.d<=5.8||(pressure.d<=8.2&&pressure.closing>1.25))return null;
  const opp=(m.other(t).pl||[]).filter(activeOutfield);if(!opp.length)return null;
  let best=null,bestGain=.22;
  for(const p of t.sup){
   if(!supportEligible(m,t,p,c))continue;
   const base=[p.tgt[0],p.tgt[1]],baseM=supportTargetMetrics(m,t,c,p,base,opp);
   let baseLane=99,baseSpace=99;
   for(const q of opp){baseLane=Math.min(baseLane,segmentMetrics(q.x,q.y,c.x,c.y,base[0],base[1]).d);baseSpace=Math.min(baseSpace,hyp(q.x-base[0],q.y-base[1]));}
   if(baseLane>=2.15&&baseSpace>=3.7)continue;
   const baseScore=baseM?baseM.score:-1.1;
   let chosen=null,chosenScore=-1e9;
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    for(const r of [.48,.68,.86]){
     const pt=[base[0]+Math.cos(a)*r,base[1]+Math.sin(a)*r];
     const mt=supportTargetMetrics(m,t,c,p,pt,opp);if(!mt)continue;
     if(mt.lane<Math.max(1.4,baseLane+.32)||mt.space<Math.max(3.35,baseSpace+.18))continue;
     const score=mt.score-r*.2;
     if(score>chosenScore){chosenScore=score;chosen={pt,mt,r};}
    }
   }
   if(!chosen)continue;
   const gain=chosenScore-baseScore;
   if(gain>bestGain){bestGain=gain;best={p,pt:chosen.pt,base,shift:chosen.r,gain,metrics:chosen.mt};}
  }
  if(!best)return null;
  // Change only one existing support destination; movement speed and assignment stay core-owned.
  best.p.tgt=[best.pt[0],best.pt[1]];
  best.p._v94SupportOutlet={time:finite(m.time,0),shift:best.shift,gain:best.gain};
  m._v94SupportAdjustments=(m._v94SupportAdjustments||0)+1;
  return best;
 }
 Match.prototype.think=function(dt){
  const out=oldThink.apply(this,arguments);
  try{applySupportOutlet(this);}catch(e){console.warn('V94 off-ball support skipped; core movement retained.',e);}
  return out;
 };
 window.__V94_CHOOSE_PASS_UPGRADE=choosePassUpgrade;
 window.__V94_APPLY_SUPPORT_OUTLET=applySupportOutlet;
 window.__V94_PATCHED=true;
})();

/* Masirat Najm V91 — pressure-aware support angles.
   A very small, reversible movement refinement: when the ball carrier is under
   close pressure, one already-assigned AI support player may shift its current
   support target by at most 2 metres to open a safer diagonal passing lane.
   It does not create a new runner, alter player speed, change pass selection,
   touch ball physics, or take control of a human player.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.think==='function'&&typeof Match.prototype.other==='function'&&
  window.__V89_PATCHED===true&&typeof window.__V90_VERIFY_RIG==='function';
 window.V91_BUILD=ready?'V91-PRESSURE-AWARE-SUPPORT-ANGLE':'V91-CORE-MISSING';
 window.__V91_SUPPORT_ANGLE=!!ready;
 if(!ready){console.warn('V91 support-angle layer not attached; V90/V89 remain unchanged.');return;}
 if(window.__V91_PATCHED)return;
 const oldThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const FIELD_L=()=>typeof L==='number'?L:105;
 const FIELD_W=()=>typeof W==='number'?W:68;
 const MID_X=()=>typeof CX==='number'?CX:52.5;
 const MID_Y=()=>typeof CY==='number'?CY:34;
 function humanOwns(m,p){const h=m.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function segmentDistance(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy||1;
  const u=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1);
  return hyp(px-(ax+dx*u),py-(ay+dy*u));
 }
 function activeOutfield(p){return !!(p&&p.role!=='GK'&&!p.off&&!p.subbed&&
  finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&finite(p.upT,0)<=0&&
  finite(p.enterT,0)<=0&&!p.pend&&!p.tkL);
 }
 function supportEligible(m,t,p,c){
  if(!activeOutfield(p)||p.team!==t||p===c||humanOwns(m,p)||
     !(p.supRole==='near'||p.supRole==='wide'||p.supRole==='cover')||
     !Array.isArray(p.tgt)||p.tgt.length<2||!Number.isFinite(p.tgt[0])||!Number.isFinite(p.tgt[1])||
     !Array.isArray(p.supT)||p.des||p===t.chaser||p===t.second)return false;
  if(t.run&&t.run.p===p||t.third&&t.third.p===p||t.cut&&t.cut.p===p)return false;
  if(t.mk&&typeof t.mk.has==='function'&&t.mk.has(p))return false;
  if(t._v80Screen&&t._v80Screen.p===p||t._v85Runner&&t._v85Runner.p===p||t._v82WideRun&&t._v82WideRun.p===p)return false;
  return true;
 }
 function getPressure(m,t,c){
  const o=m.other(t);let best=null,bestD=1e9;
  for(const q of o.pl||[]){
   if(!activeOutfield(q))continue;
   const d=hyp(q.x-c.x,q.y-c.y);if(d>=bestD)continue;
   const dx=(c.x-q.x)/(d||1),dy=(c.y-q.y)/(d||1);
   const closing=((finite(q.vx,0)-finite(c.vx,0))*dx+(finite(q.vy,0)-finite(c.vy,0))*dy);
   // Close pressure counts immediately; an opponent approaching from a little
   // farther away also counts, but a player running away does not.
   if(d>5.8&&!(d<8.2&&closing>1.25))continue;
   bestD=d;best={player:q,d,awayX:dx,awayY:dy,closing};
  }
  return best;
 }
 function offsideSafe(m,t,x){
  if(typeof window!=='undefined'&&window.__noOffside)return true;
  if(typeof m.offLine!=='function')return true;
  const ax=t.dir===1?x:FIELD_L()-x;
  if(ax<=MID_X())return true;
  const line=m.offLine(t);
  return ax<=line-.28;
 }
 function pointMetrics(m,t,c,press,opp,p,pt,base){
  const d=hyp(pt[0]-c.x,pt[1]-c.y);
  if(d<5.2||d>17.5)return null;
  const prog=(pt[0]-c.x)*t.dir;
  if(prog< -11||prog>14||pt[0]<2.5||pt[0]>FIELD_L()-2.5||pt[1]<3||pt[1]>FIELD_W()-3)return null;
  if(!offsideSafe(m,t,pt[0]))return null;
  let lane=99,space=99,oppEta=99;
  for(const q of opp){
   const speed=clamp(finite(q.mse,finite(q.ms,6.5)),4,9.5);
   lane=Math.min(lane,segmentDistance(q.x,q.y,c.x,c.y,pt[0],pt[1]));
   const sd=hyp(q.x-pt[0],q.y-pt[1]);space=Math.min(space,sd);
   oppEta=Math.min(oppEta,Math.max(0,sd-.85)/speed);
  }
  if(lane<1.72||space<3.0)return null;
  const pSpeed=clamp(finite(p.mse,finite(p.ms,6.5)),4,9.5);
  const eta=hyp(p.x-pt[0],p.y-pt[1])/pSpeed;
  if(eta>2.25||eta>oppEta+.72)return null;
  const away=((pt[0]-c.x)/d)*press.awayX+((pt[1]-c.y)/d)*press.awayY;
  const shift=hyp(pt[0]-base[0],pt[1]-base[1]);
  return {lane,space,eta,oppEta,away,shift,dist:d,progress:prog,
   score:Math.min(lane,6)*.62+Math.min(space,8)*.48+away*1.28-
    Math.abs(d-9.2)*.075-Math.max(0,eta-oppEta)*.45-shift*.48+clamp(prog,-8,10)*.025};
 }
 function chooseSupportShift(m,t,c,press){
  if(!press||!m||!t||!c)return null;
  const o=m.other(t),opp=(o.pl||[]).filter(activeOutfield);
  if(!opp.length)return null;
  const dirs=[];for(let i=0;i<16;i++){const a=i*Math.PI/8;dirs.push([Math.cos(a),Math.sin(a)]);}
  let best=null,bestGain=.28;
  for(const p of t.sup||[]){
   if(!supportEligible(m,t,p,c))continue;
   const base=[p.tgt[0],p.tgt[1]],baseD=hyp(base[0]-c.x,base[1]-c.y);
   if(baseD<5.2||baseD>17.5)continue;
   const baseAway=((base[0]-c.x)/baseD)*press.awayX+((base[1]-c.y)/baseD)*press.awayY;
   // If the existing angle is already safe and faces away from the pressure,
   // do not move it. This is deliberately conservative.
   let baseLane=99,baseSpace=99;
   for(const q of opp){baseLane=Math.min(baseLane,segmentDistance(q.x,q.y,c.x,c.y,base[0],base[1]));baseSpace=Math.min(baseSpace,hyp(q.x-base[0],q.y-base[1]));}
   if(baseLane>=2.55&&baseSpace>=3.8&&baseAway>=.08)continue;
   const baseMetrics=pointMetrics(m,t,c,press,opp,p,base,base);
   const baseScore=baseMetrics?baseMetrics.score:-1.5;
   let chosen=null,chosenScore=-1e9;
   for(const radius of [0.72,1.22,1.72,1.98])for(const v of dirs){
    const pt=[base[0]+v[0]*radius,base[1]+v[1]*radius];
    const mt=pointMetrics(m,t,c,press,opp,p,pt,base);if(!mt)continue;
    if(mt.away<Math.max(-.05,baseAway+.08))continue;
    if(mt.score>chosenScore){chosenScore=mt.score;chosen={pt,mt};}
   }
   if(!chosen)continue;
   const gain=chosenScore-baseScore;
   if(gain>bestGain){bestGain=gain;best={p,pt:chosen.pt,base,metrics:chosen.mt,gain,pressure:press};}
  }
  return best;
 }
 function applySupportAngle(m){
  const b=m&&m.ball;
  if(!b||m.phase!=='play'||m.restartKind||!b.owner||b.inHands||b.owner.role==='GK')return null;
  const t=b.owner.team;if(!t||!Array.isArray(t.sup)||!t.sup.length)return null;
  const press=getPressure(m,t,b.owner);if(!press)return null;
  const d=press.d;
  if(d>5.8&&press.closing<=1.25)return null;
  const shift=chooseSupportShift(m,t,b.owner,press);if(!shift)return null;
  // Only alter this frame's already-smoothed target, not the support assignment
  // or goS smoothing state. The next core think refreshes it normally.
  shift.p.tgt=[shift.pt[0],shift.pt[1]];
  shift.p._v91SupportAngle=true;
  m._v91SupportAdjustments=(m._v91SupportAdjustments||0)+1;
  return shift;
 }
 Match.prototype.think=function(dt){const out=oldThink.apply(this,arguments);try{applySupportAngle(this);}catch(e){console.warn('V91 pressure-aware support skipped',e);}return out;};
 window.__V91_CHOOSE_SUPPORT_SHIFT=chooseSupportShift;
 window.__V91_APPLY_SUPPORT_ANGLE=applySupportAngle;
 window.__V91_PATCHED=true;
})();

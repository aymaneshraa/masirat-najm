/* Masirat Najm V55 — goalkeeper adaptation to contextual chip/finesse finishes.
   Reads the actual simulated shot path, gives a small curve-reading benefit against
   finesse, and a measured goalward recovery step against a high chip when advanced.
   Does not change shot physics, save probabilities, keeper attributes, or human controls. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.shoot==='function'&&typeof Match.prototype.gkAI==='function'&&
   typeof Match.prototype.shotCrossing==='function'&&typeof Match.prototype.ownG==='function'&&
   window.V54_BUILD==='V54-CONTEXTUAL-AI-FINISHING'&&!!window.__V54_AI_FINISHING;
 window.V55_BUILD=ready?'V55-GOALKEEPER-TECHNIQUE-READ':'V55-CORE-MISSING';
 if(!ready){console.warn('V55 goalkeeper technique read not attached; verify V54 and script order.');return;}
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const originalShoot=Match.prototype.shoot;
 const originalGKAI=Match.prototype.gkAI;
 const fieldL=()=>typeof L==='number'?L:105;
 const midY=()=>typeof CY==='number'?CY:34;
 const goalHalf=()=>typeof GW==='number'?GW*.5:3.66;

 function readV54Choice(match,p){
  const c=match._v54LastShotChoice;
  if(c&&c.player===p&&c.time===finite(match.time,0)&&(c.type==='chip'||c.type==='finesse'))
   return {type:c.type,source:'v54',at:finite(c.time,0)};
  return null;
 }
 function isOpenPlay(match,p){
  return !!(p&&p.team&&p.role!=='GK'&&match.phase==='play'&&!match.restartKind&&!match.pen&&
   match.ball&&match.ball.owner===p&&!match.ball.inHands);
 }
 function attachShotTechnique(match,p){
  const b=match.ball,shot=b&&b.shot,pending=p&&p._v55PendingTechnique;
  if(!shot||shot.by!==p||!pending||!Number.isFinite(shot.t))return false;
  if(Math.abs(shot.t-pending.at)>1.35)return false;
  shot.v55Technique=pending.type;
  shot.v55TechniqueSource=pending.source;
  shot.v55TechniqueAt=shot.t;
  p._v55PendingTechnique=null;
  return true;
 }

 // V54 selects the technique before calling the core shoot method. The core may
 // defer the actual contact into a wind-up callback, so retain the choice per player
 // and attach it only when the real shot object is created.
 Match.prototype.shoot=function(p,power,aim,fin,chip){
  const result=originalShoot.apply(this,arguments);
  try{
   if(p){
    const picked=readV54Choice(this,p);
    if(picked)p._v55PendingTechnique=picked;
    else if((fin||chip)&&isOpenPlay(this,p))p._v55PendingTechnique={
     type:chip?'chip':'finesse',source:'explicit',at:finite(this.time,0)
    };
    if(p._v55PendingTechnique)attachShotTechnique(this,p);
    if(p._v55PendingTechnique&&(!isOpenPlay(this,p)||finite(this.time,0)-p._v55PendingTechnique.at>1.35))
     p._v55PendingTechnique=null;
   }
  }catch(e){console.warn('V55 shot tagging skipped',e);}
  return result;
 };

 function keeperShot(match,p){
  const b=match.ball,s=b&&b.shot;
  if(!s||!s.by||s.by.team===p.team||s.pen||s.fk||s.hdr||
     (s.v55Technique!=='chip'&&s.v55Technique!=='finesse'))return null;
  if(match.phase!=='play'||match.restartKind||match.pen)return null;
  return s;
 }
 function validCross(c){
  return !!(c&&Number.isFinite(c.t)&&Number.isFinite(c.y)&&Number.isFinite(c.z)&&c.t>.04&&c.t<1.55);
 }
 function finesseRead(match,p,shot){
  let plane=null,goalCross=null;
  try{
   plane=match.shotCrossing(p.x);
   const goal=match.ownG(p.team);
   goalCross=match.shotCrossing(goal[0]);
  }catch(_){return null;}
  if(!validCross(plane)||Math.abs(plane.y-midY())>goalHalf()+1.1)return null;
  const ref=clamp(finite(p.st&&p.st.ref,60),20,99);
  const gpos=clamp(finite(p.st&&p.st.gpos,60),20,99);
  // A small bonus for reading the curve, limited by V40's existing reaction-credit cap.
  const bonus=clamp(.012+(ref-50)*.00024+(gpos-50)*.00016,.008,.032);
  const sameShooter=p._v40GKPrepShooter===shot.by&&Number.isFinite(p._v40GKPrepAt);
  const observed=sameShooter?clamp(finite(match.time,0)-p._v40GKPrepAt,0,.14):clamp(finite(p._v40GKReactCredit,0),0,.14);
  const targetCredit=clamp(observed+bonus,0,.14);
  // V40 recomputes its credit inside gkAI, so advance its stored read-time by the
  // same tiny amount rather than setting a value that the inner wrapper would erase.
  if(targetCredit>observed+1e-6){
   p._v40GKPrepShooter=shot.by;
   p._v40GKPrepAt=sameShooter?Math.min(p._v40GKPrepAt,finite(match.time,0)-targetCredit):finite(match.time,0)-targetCredit;
  }
  p._v40GKReactCredit=targetCredit;
  return {mode:'read-curve',plane,goalCross:validCross(goalCross)?goalCross:null,
   bonus:targetCredit-observed,shot};
 }
 function chipRead(match,p,shot){
  let plane=null;
  try{plane=match.shotCrossing(p.x);}catch(_){return null;}
  if(!validCross(plane))return null;
  const half=goalHalf(),cy=midY();
  if(Math.abs(plane.y-cy)>half+.72||plane.z<1.62||plane.z>2.95)return null;
  const goal=match.ownG(p.team),depth=Math.abs(p.x-goal[0]);
  if(depth<1.65)return null;
  const dir=goal[0]<fieldL()*.5?1:-1;
  const ref=clamp(finite(p.st&&p.st.ref,60),20,99);
  const gpos=clamp(finite(p.st&&p.st.gpos,60),20,99);
  // Keep a stable retreat depth for this shot to avoid frame-to-frame oscillation.
  if(p._v55ChipShot!==shot||!Number.isFinite(p._v55ChipTargetDepth)){
   const timeFactor=clamp(plane.t/.62,.28,1);
   const readSkill=clamp(.82+(ref-50)*.002+(gpos-50)*.0015,.78,1.08);
   const retreat=clamp((.30+(plane.z-1.55)*.42+Math.max(0,depth-2)*.105)*timeFactor*readSkill,.32,1.22);
   p._v55ChipShot=shot;
   p._v55ChipTargetDepth=clamp(depth-retreat,.72,depth);
   p._v55ChipTargetY=clamp(plane.y,cy-half+.28,cy+half-.28);
  }
  return {mode:'chip-retreat',plane,shot,depth,targetDepth:p._v55ChipTargetDepth,
   targetY:p._v55ChipTargetY,point:[goal[0]+dir*p._v55ChipTargetDepth,p._v55ChipTargetY]};
 }

 Match.prototype.gkAI=function(p,dt){
  if(!p||p.role!=='GK'||!p.team)return originalGKAI.call(this,p,dt);
  const shot=keeperShot(this,p);
  let read=null;
  try{
   if(shot&&shot.v55Technique==='finesse')read=finesseRead(this,p,shot);
  }catch(e){console.warn('V55 curve read skipped',e);}
  const result=originalGKAI.call(this,p,dt);
  try{
   const b=this.ball;
   if(!shot||!b||b.shot!==shot){p._v55KeeperDecision=null;return result;}
   if(p.diveT>0||p.upT>0||p.stun>0||p.rushOn||p.gkHi>0||b.owner===p){
    p._v55KeeperDecision=read?{mode:'read-curve',bonus:read.bonus,time:finite(this.time,0)}:null;
    return result;
   }
   if(shot.v55Technique==='chip'){
    const decision=chipRead(this,p,shot);
    if(decision){
     // The base goalkeeper AI still owns diving/saving; V55 only asks an advanced
     // keeper to recover a little toward the goal line when the chip is high.
     const depthBefore=Math.abs(p.x-this.ownG(p.team)[0]);
     const blend=clamp(.18+decision.plane.t*.09,.18,.31);
     const currentY=Array.isArray(p.tgt)&&Number.isFinite(p.tgt[1])?p.tgt[1]:p.y;
     const targetY=clamp(currentY+(decision.targetY-currentY)*blend,midY()-3.35,midY()+3.35);
     const goal=this.ownG(p.team),dir=goal[0]<fieldL()*.5?1:-1;
     const targetX=goal[0]+dir*decision.targetDepth;
     if(depthBefore-decision.targetDepth>.18){
      this.go(p,[targetX,targetY],clamp(.84+finite(p.st&&p.st.ref,60)/650,.86,1.02));
      p._v55KeeperDecision={mode:'chip-retreat',time:finite(this.time,0),
       timeToKeeperPlane:decision.plane.t,height:decision.plane.z,
       retreatMeters:depthBefore-decision.targetDepth,target:[targetX,targetY]};
      return result;
     }
    }
   }else if(read){
    // Against a curved shot, make only a small lane correction using the actual
    // simulated trajectory at the keeper's plane; no speculative dive is added.
    const c=read.plane,half=goalHalf(),cy=midY();
    if(Array.isArray(p.tgt)&&Math.abs(c.y-cy)<half+.45){
     const blend=clamp(.12+(c.t<.55?.06:0),.12,.18);
     const y=clamp(p.tgt[1]+(c.y-p.tgt[1])*blend,cy-3.35,cy+3.35);
     p.tgt=[p.tgt[0],y];
    }
    p._v55KeeperDecision={mode:'read-curve',time:finite(this.time,0),
     timeToKeeperPlane:c.t,curveLane:c.y,reactBonus:read.bonus};
   }else p._v55KeeperDecision=null;
  }catch(e){console.warn('V55 goalkeeper adaptation skipped',e);}
  return result;
 };
 window.__V55_GK_TECHNIQUE_READ=true;
})();

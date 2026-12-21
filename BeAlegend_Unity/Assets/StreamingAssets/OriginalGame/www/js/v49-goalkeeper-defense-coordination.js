/* Masirat Najm V49 — goalkeeper and back-line coordination.
   The keeper claims only reachable central/near-goal crosses, yields to a clearly
   earlier defender, and takes a controlled sweeper step for dangerous ground through balls.
   Core ball physics, possession, offside, tackling, and keeper save outcomes are unchanged. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.gkAI==='function'&&typeof Match.prototype.think==='function'&&
   window.V48_BUILD==='V48-DEFENSIVE-LINE-COHESION'&&!!window.__V48_LINE_COHESION;
 window.V49_BUILD=ready?'V49-GOALKEEPER-DEFENSE-COORDINATION':'V49-CORE-MISSING';
 if(!ready){console.warn('V49 goalkeeper coordination not attached; verify V48 and script order.');return;}
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const originalGKAI=Match.prototype.gkAI;
 const originalThink=Match.prototype.think;

 function reach(match,p,zCap,slow){
  try{return typeof match.reachT==='function'?finite(match.reachT(p,zCap,slow),9):9;}
  catch(_){return 9;}
 }
 function crossRead(match,gk){
  const b=match.ball,team=gk.team;
  if(match.phase!=='play'||match.restartKind||!b||b.owner||!b.cross||b.shot||b.inHands||
     !b.last||b.last.team===team||b.z<.72)return null;
  let landingTime=9,landing=null;
  try{
   landingTime=finite(match.landT(),9);
   if(landingTime<.12||landingTime>3.2)return null;
   landing=match.ballAt(landingTime);
  }catch(_){return null;}
  if(!landing||!Number.isFinite(landing[0])||!Number.isFinite(landing[1]))return null;
  const goal=match.ownG(team),cy=typeof CY==='number'?CY:34;
  const insideKeeperArea=Math.abs(landing[0]-goal[0])<8.5&&Math.abs(landing[1]-cy)<10;
  const keeperEta=reach(match,gk,2.7,.95);
  let defender=null,defenderEta=9,attackerEta=9;
  for(const q of team.pl){
   if(!q||q===gk||q.off||q.stun>0||q.slide>0||q.upT>0||q.role==='GK')continue;
   const eta=reach(match,q,2.35,.95);
   if(eta<defenderEta){defenderEta=eta;defender=q;}
  }
  const opp=match.other(team);
  if(opp&&Array.isArray(opp.pl))for(const q of opp.pl){
   if(!q||q.off||q.stun>0||q.slide>0||q.upT>0||q.role==='GK')continue;
   attackerEta=Math.min(attackerEta,reach(match,q,2.35,.95));
  }
  const gpos=clamp(finite(gk.st&&gk.st.gpos,60),20,99);
  const skillEdge=clamp((gpos-50)/300,-.10,.16);
  const canClaim=insideKeeperArea&&keeperEta<2.8&&
   keeperEta<=attackerEta+.08+skillEdge&&keeperEta<=defenderEta+(.05+clamp((gpos-50)/1200,-.025,.035));
  return {
   passT:b.passT,mode:canClaim?'claim':'hold',insideKeeperArea,
   landing:[landing[0],landing[1]],landingTime,keeperEta,defenderEta,attackerEta,
   defender,receiver:b.target||null
  };
 }
 function throughRead(match,gk){
  const b=match.ball,team=gk.team;
  if(match.phase!=='play'||match.restartKind||!b||b.owner||b.cross||b.shot||b.inHands||
     b.z>.72||Math.abs(finite(b.vz,0))>1.7||!b.target||b.target.role==='GK'||
     b.target.team===team||b.target.off||!b.last||b.last.team===team)return null;
  const target=b.target,passer=b.passFrom||b.passer;
  if(!passer||passer.team!==target.team)return null;
  const forwardRun=(target.x-passer.x)*target.team.dir;
  const speed=hyp(finite(b.vx,0),finite(b.vy,0));
  if(forwardRun<5.5||speed<3.2)return null;
  const goal=match.ownG(team),dx=goal[0]-target.x,dy=goal[1]-target.y;
  const goalDistance=hyp(dx,dy);
  const cy=typeof CY==='number'?CY:34;
  if(goalDistance>29||goalDistance<4||Math.abs(target.y-cy)>21)return null;
  const lineBreak=!!(team._v46ThroughMark&&team._v46ThroughMark.target===target)||
   team.pl.some(q=>q&&q.role==='DF'&&!q.off&&((q.x-target.x)*team.dir)>1.7&&hyp(q.x-target.x,q.y-target.y)<24);
  if(!lineBreak)return null;
  const ballDistance=hyp(b.x-target.x,b.y-target.y);
  const eta=clamp(ballDistance/Math.max(3.2,speed),0,1.25);
  const predX=clamp(target.x+finite(target.vx,0)*Math.min(.34,eta),2,(typeof L==='number'?L:105)-2);
  const predY=clamp(target.y+finite(target.vy,0)*Math.min(.34,eta),2.5,(typeof W==='number'?W:68)-2.5);
  const gpos=clamp(finite(gk.st&&gk.st.gpos,60),20,99);
  const depth=clamp(2.05+(29-goalDistance)*.064,2.05,3.65);
  const urgency=clamp((.8-eta)/.8,0,1);
  const safeDepth=clamp(depth-urgency*.42,1.8,3.65);
  const yBlend=clamp(safeDepth/(goalDistance+4),.10,.27);
  const y=clamp(cy+(predY-cy)*yBlend,cy-2.65,cy+2.65);
  return {
   mode:'sweeper-step',target,passT:b.passT,eta,goalDistance,
   point:[goal[0]+(team.dir||1)*safeDepth,y],gpos,predictedReceiver:[predX,predY]
  };
 }
 function duelRead(match,gk){
  const b=match.ball,team=gk.team,c=b&&b.owner;
  if(match.phase!=='play'||match.restartKind||!c||c.team===team||c.role==='GK'||b.inHands||b.shot)return null;
  const goal=match.ownG(team),gd=hyp(c.x-goal[0],c.y-goal[1]);
  if(gd>20||Math.abs(c.y-(typeof CY==='number'?CY:34))>19)return null;
  const covered=team.pl.some(q=>q&&q!==gk&&q.role!=='GK'&&!q.off&&q.stun<=0&&q.slide<=0&&
   hyp(q.x-goal[0],q.y-(typeof CY==='number'?CY:34))<gd-.8&&
   hyp(q.x-c.x,q.y-c.y)<gd&&typeof segDist==='function'&&
   segDist(q.x,q.y,c.x,c.y,goal[0],typeof CY==='number'?CY:34)<1.35);
  return {mode:covered?'covered-one-on-one':'open-one-on-one',carrier:c,goalDistance:gd,covered};
 }
 Match.prototype.gkAI=function(p,dt){
  if(!p||p.role!=='GK'||!p.team)return originalGKAI.call(this,p,dt);
  const b=this.ball;
  let cross=null,through=null,duel=null;
  try{
   cross=crossRead(this,p);
   if(cross){
    // Feed the base keeper's existing claim/interception routine with the coordinated choice.
    // The core still checks the actual ball path and keeper reach before moving to claim it.
    p.claimK=cross.passT;
    p.claim=cross.mode==='claim';
    p._v49CrossDecision=cross;
   }else{
    p._v49CrossDecision=null;
   }
   through=throughRead(this,p);
   duel=duelRead(this,p);
  }catch(e){console.warn('V49 goalkeeper read skipped',e);}
  const result=originalGKAI.call(this,p,dt);
  try{
   const urgent=!!(p.diveT>0||p.rushOn||p.upT>0||p.stun>0||b.owner===p||b.inHands||b.shot||this.pen);
   if(!urgent&&through&&this.phase==='play'&&!this.restartKind){
    // A small, smoothed step off the line closes the angle without committing to a dive.
    this.goS(p,through.point,.90);
    p.spd=Math.max(finite(p.spd,0),finite(p.mse,p.ms||5.5)*(.84+through.gpos/650));
    p._v49ThroughDecision=through;
   }else{
    p._v49ThroughDecision=null;
   }
   p._v49DuelDecision=duel;
   p._v49DecisionTime=finite(this.time,0);
   p.team._v49KeeperDecision={
    mode:cross?cross.mode:through&&!urgent?through.mode:duel?duel.mode:'base-position',
    passT:cross?cross.passT:through?through.passT:null,
    time:finite(this.time,0)
   };
  }catch(e){console.warn('V49 goalkeeper coordination skipped',e);}
  return result;
 };

 // Keep team-level state fresh and drop stale keeper decisions immediately after a restart/possession change.
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt);
  const b=this.ball;
  for(const team of this.t||[]){
   const gk=team.pl&&team.pl.find(p=>p&&p.role==='GK'&&!p.off);
   const state=gk&&gk._v49DecisionTime===finite(this.time,0)?gk.team._v49KeeperDecision:null;
   const valid=!!(this.phase==='play'&&!this.restartKind&&state&&b&&!b.shot&&
    (state.mode==='claim'||state.mode==='hold'||state.mode==='sweeper-step'||
     state.mode==='covered-one-on-one'||state.mode==='open-one-on-one'||state.mode==='base-position'));
   team._v49KeeperCoordination=valid?state:null;
  }
  return result;
 };
 window.__V49_GK_DEFENSE_COORDINATION=true;
})();

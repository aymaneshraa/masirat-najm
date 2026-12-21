/* Masirat Najm V58 — coordinated second-ball support after woodwork.
   When a live open-play shot hits the post or crossbar and rebounds into play,
   one attacker and one defender may contest the loose second ball. The attacker
   approaches from the field side; the defender protects the goal side. Existing
   chasers, human control, and specialist assignments retain priority. No ball
   physics, shot outcome, possession, offside, or player attributes are changed. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.think==='function'&&typeof Match.prototype.wood==='function'&&
   typeof Match.prototype.goS==='function'&&typeof Match.prototype.reachT==='function'&&
   typeof Match.prototype.ballAt==='function'&&typeof Match.prototype.attG==='function'&&
   typeof Match.prototype.ownG==='function'&&typeof Match.prototype.other==='function'&&
   window.V57_BUILD==='V57-ATTACKING-REBOUND-FOLLOWUP'&&!!window.__V57_ATTACKING_REBOUND_FOLLOWUP;
 window.V58_BUILD=ready?'V58-WOODWORK-REBOUND-SUPPORT':'V58-CORE-MISSING';
 if(!ready){console.warn('V58 woodwork rebound support not attached; verify V57 and script order.');return;}
 const originalThink=Match.prototype.think;
 const originalWood=Match.prototype.wood;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;
 const midY=()=>typeof CY==='number'?CY:fieldW()*.5;

 // The core records woodwork on the live shot before clearing ball.shot.
 // Capture the precise impact time and set-piece flag without changing the core.
 Match.prototype.wood=function(ball){
  const b=ball||this.ball;
  const live=b&&b.sr;
  const activeShot=b&&b.shot;
  const setPiece=!!(activeShot&&(activeShot.fk||activeShot.pen));
  const result=originalWood.apply(this,arguments);
  try{
   const s=b&&b.sr;
   if(s&&s===live&&s.wood&&s.out==null){
    if(!Number.isFinite(s.v58WoodAt))s.v58WoodAt=finite(this.time,0);
    if(setPiece||s.pen)s.v58SetPiece=true;
   }
  }catch(e){console.warn('V58 woodwork tagging skipped',e);}
  return result;
 };

 function humanOwns(match,p){
  const h=match.human;
  return !!(h&&(p===h.ctrl||p===h.p2));
 }
 function reserved(team,p){
  if(!team||!p)return true;
  if(p===team.chaser||p===team.second||p===team.air||p===team.xrun)return true;
  if((team.run&&team.run.p===p)||(team.third&&team.third.p===p)||(team.cut&&team.cut.p===p))return true;
  if(team.mk instanceof Map&&team.mk.has(p))return true;
  if(team._v45CrossMark&&team._v45CrossMark.p===p)return true;
  if(team._v46ThroughMark&&team._v46ThroughMark.player===p)return true;
  if(team._v47LaneScreen&&team._v47LaneScreen.player===p)return true;
  if(team._v48LineCohesion&&Array.isArray(team._v48LineCohesion.players)&&team._v48LineCohesion.players.includes(p))return true;
  const c=team._v50CounterAttack,w=team._v51WideCounterSupport,k=team._v52CutbackSupport;
  if(c&&((c.outlet&&c.outlet.player===p)||(c.runner&&c.runner.player===p)))return true;
  if((w&&w.player===p)||(k&&k.player===p))return true;
  if(team._v56ReboundRecovery&&team._v56ReboundRecovery.player===p)return true;
  if(team._v57AttackRebound&&team._v57AttackRebound.player===p)return true;
  return false;
 }
 function eligible(match,team,p,mode){
  if(!p||p.team!==team||p.off||humanOwns(match,p)||reserved(team,p))return false;
  if(mode==='attack'?(p.role!=='FW'&&p.role!=='MF'):(p.role!=='DF'&&p.role!=='MF'))return false;
  return finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&finite(p.upT,0)<=0&&
   finite(p.enterT,0)<=0&&finite(p.stam,100)>22&&!p.pend&&!p.wallP&&
   !p.spT&&!(finite(p.windT,0)>.05)&&!p.windNow;
 }
 function woodRebound(match,team){
  const b=match.ball,s=b&&b.sr;
  if(match.phase!=='play'||match.restartKind||match.pen||!b||b.owner||b.inHands||b.shot||!s)return null;
  if(s.out!=null||!s.wood||s.v58SetPiece||s.pen||!s.by||s.by.team!==team||s.team!==team.idx)return null;
  if(!Number.isFinite(s.v58WoodAt))return null;
  const age=finite(match.time,0)-s.v58WoodAt;
  if(age<-.03||age>1.55)return null;
  if(b.x<.4||b.x>fieldL()-.4||b.y<.4||b.y>fieldW()-.4)return null;
  const speed=hyp(finite(b.vx,0),finite(b.vy,0));
  if(speed<.55||finite(b.z,0)>3.25)return null;
  const goal=match.attG(team),goalDist=hyp(b.x-goal[0],b.y-goal[1]);
  if(goalDist>20.5||Math.abs(b.y-midY())>19.5)return null;
  return {ball:b,shot:s,age,goal,goalDist};
 }
 function eta(match,p,zCap){
  try{const v=match.reachT(p,zCap,.92);return Number.isFinite(v)?v:9;}catch(_){return 9;}
 }
 function choose(match,team,wood,previous,mode){
  if(previous&&previous.shot===wood.shot&&previous.mode===mode&&eligible(match,team,previous.player,mode)){
   const t=eta(match,previous.player,wood.ball.z>1.15?2.35:1.18);
   if(t<2.75)return {player:previous.player,eta:t,reused:true};
  }
  let best=null,bestScore=9e9;
  for(const p of team.pl||[]){
   if(!eligible(match,team,p,mode))continue;
   const t=eta(match,p,wood.ball.z>1.15?2.35:1.18);
   if(t<.04||t>2.75)continue;
   const roleBias=mode==='attack'?(p.role==='MF'?.09:0):(p.role==='MF'?.10:0);
   const shooterBias=mode==='attack'&&p===wood.shot.by?-.07:0;
   const staminaBias=(100-clamp(finite(p.stam,65),0,100))*.0013;
   const score=t+roleBias+shooterBias+staminaBias;
   if(score<bestScore){bestScore=score;best={player:p,eta:t,reused:false};}
  }
  return best;
 }
 function pointFor(match,wood,etaTime,mode){
  const t=clamp(etaTime,.06,1.30);
  let q;try{q=match.ballAt(t);}catch(_){return null;}
  if(!q||!Number.isFinite(q[0])||!Number.isFinite(q[1]))return null;
  const gx=wood.goal[0]-q[0],gy=wood.goal[1]-q[1],d=hyp(gx,gy)||1;
  // Attacker approaches from the field side to attack the rebound; defender
  // occupies the goal side to block a clean second attempt or clear the ball.
  const offset=mode==='attack'?.27:.38;
  const sign=mode==='attack'?-1:1;
  const x=clamp(q[0]+gx/d*offset*sign,1.5,fieldL()-1.5);
  const y=clamp(q[1]+gy/d*offset*sign*.7+(midY()-q[1])*.018,2.3,fieldW()-2.3);
  return {point:[x,y],ballPoint:[q[0],q[1]],at:t};
 }
 function clearTeam(team){if(team)team._v58WoodworkRebound=null;}
 function clearAll(match){for(const t of match.t||[])clearTeam(t);}
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt);
  const b=this.ball,teams=this.t||[];
  if(!b||this.phase!=='play'||this.restartKind||this.pen||b.owner||b.inHands||b.shot){clearAll(this);return result;}
  let attackTeam=null,wood=null;
  for(const team of teams){const state=woodRebound(this,team);if(state){attackTeam=team;wood=state;break;}}
  if(!attackTeam||!wood){clearAll(this);return result;}
  const defendTeam=this.other(attackTeam);
  for(const team of teams)if(team!==attackTeam&&team!==defendTeam)clearTeam(team);
  const oldAttack=attackTeam._v58WoodworkRebound;
  const oldDefend=defendTeam&&defendTeam._v58WoodworkRebound;
  const attacker=choose(this,attackTeam,wood,oldAttack,'attack');
  const defender=defendTeam?choose(this,defendTeam,wood,oldDefend,'defend'):null;
  // Keep at most one helper on each side and only when the opponent can contest.
  const attackOkay=!!(attacker&&attacker.eta<=Math.min(2.75,(defender?defender.eta:2.0)+1.05));
  const defendOkay=!!(defender&&defender.eta<=Math.min(2.75,(attacker?attacker.eta:2.0)+1.05));
  if(!attackOkay)clearTeam(attackTeam);
  if(!defendOkay)clearTeam(defendTeam);
  if(attackOkay){
   const target=pointFor(this,wood,attacker.eta,'attack');
   if(target){const p=attacker.player;this.goS(p,target.point,.96);attackTeam._v58WoodworkRebound={
    mode:'attack',player:p,shot:wood.shot,started:oldAttack&&oldAttack.shot===wood.shot?oldAttack.started:finite(this.time,0),
    age:wood.age,eta:attacker.eta,point:target.point.slice(),ballPoint:target.ballPoint.slice(),reused:attacker.reused
   };}else clearTeam(attackTeam);
  }
  if(defendOkay){
   const target=pointFor(this,wood,defender.eta,'defend');
   if(target){const p=defender.player;this.goS(p,target.point,.94);defendTeam._v58WoodworkRebound={
    mode:'defend',player:p,shot:wood.shot,started:oldDefend&&oldDefend.shot===wood.shot?oldDefend.started:finite(this.time,0),
    age:wood.age,eta:defender.eta,point:target.point.slice(),ballPoint:target.ballPoint.slice(),reused:defender.reused
   };}else clearTeam(defendTeam);
  }
  return result;
 };
 window.__V58_WOODWORK_REBOUND_SUPPORT=true;
})();

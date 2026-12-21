/* Masirat Najm V57 — attacking follow-up after an opposing goalkeeper parry.
   Complements V56: when our shot is saved but parried into a live loose ball,
   one available AI attacker moves toward the projected second-ball point.
   It does not change shot/ball physics, possession, save outcomes, or human control. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.think==='function'&&typeof Match.prototype.goS==='function'&&
   typeof Match.prototype.reachT==='function'&&typeof Match.prototype.ballAt==='function'&&
   typeof Match.prototype.attG==='function'&&typeof Match.prototype.other==='function'&&
   window.V56_BUILD==='V56-GOALKEEPER-REBOUND-RECOVERY'&&!!window.__V56_GK_REBOUND_RECOVERY;
 window.V57_BUILD=ready?'V57-ATTACKING-REBOUND-FOLLOWUP':'V57-CORE-MISSING';
 if(!ready){console.warn('V57 attacking rebound follow-up not attached; verify V56 and script order.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;
 const midY=()=>typeof CY==='number'?CY:fieldW()*.5;

 function humanOwns(match,p){
  const h=match.human;
  return !!(h&&(p===h.ctrl||p===h.p2));
 }
 function reserved(match,team,p){
  if(!p)return true;
  if(p===team.chaser||p===team.second||p===team.air||p===team.xrun)return true;
  if(team.run&&team.run.p===p||team.third&&team.third.p===p||team.cut&&team.cut.p===p)return true;
  if(team.mk instanceof Map&&team.mk.has(p))return true;
  if(team._v45CrossMark&&team._v45CrossMark.p===p)return true;
  if(team._v46ThroughMark&&team._v46ThroughMark.player===p)return true;
  if(team._v47LaneScreen&&team._v47LaneScreen.player===p)return true;
  if(team._v48LineCohesion&&Array.isArray(team._v48LineCohesion.players)&&team._v48LineCohesion.players.includes(p))return true;
  const c=team._v50CounterAttack,w=team._v51WideCounterSupport,k=team._v52CutbackSupport;
  if(c&&(c.outlet&&c.outlet.player===p||c.runner&&c.runner.player===p))return true;
  if(w&&w.player===p||k&&k.player===p)return true;
  if(team._v56ReboundRecovery&&team._v56ReboundRecovery.player===p)return true;
  return false;
 }
 function eligible(match,team,p){
  return !!p&&p.team===team&&(p.role==='FW'||p.role==='MF')&&!p.off&&
   finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&finite(p.upT,0)<=0&&
   finite(p.enterT,0)<=0&&finite(p.stam,100)>22&&!p.pend&&!p.wallP&&
   !p.spT&&!humanOwns(match,p)&&!reserved(match,team,p);
 }
 function attackingRebound(match,team){
  const b=match.ball,s=b&&b.sr;
  if(match.phase!=='play'||match.restartKind||!b||b.owner||b.inHands||b.shot||!s)return null;
  if(s.out!=='saved'||s.pen||!s.endBy||s.endBy.role!=='GK'||s.endBy.team===team||
     s.team!==team.idx||!s.by||s.by.team!==team||b.last!==s.endBy)return null;
  const age=finite(match.time,0)-finite(s.tEnd,-99);
  if(age<-.03||age>1.7)return null;
  const goal=match.attG(team),cy=midY(),goalDist=hyp(b.x-goal[0],b.y-goal[1]);
  if(goalDist>29||Math.abs(b.y-cy)>22||b.x<.4||b.x>fieldL()-.4||b.y<.4||b.y>fieldW()-.4)return null;
  if(hyp(finite(b.vx,0),finite(b.vy,0))<.42)return null;
  return {ball:b,shot:s,keeper:s.endBy,age,goal,goalDist};
 }
 function eta(match,p){
  try{
   const v=match.reachT(p,1.18,.91);
   return Number.isFinite(v)?v:9;
  }catch(_){return 9;}
 }
 function nearestDefenderEta(match,team){
  let best=9;const opp=match.other(team);
  for(const p of (opp&&opp.pl)||[]){
   if(!p||p.off||p.role==='GK'||finite(p.stun,0)>0||finite(p.slide,0)>0||finite(p.upT,0)>0)continue;
   best=Math.min(best,eta(match,p));
  }
  return best;
 }
 function chooseAttacker(match,team,save,previous){
  if(previous&&previous.shot===save.shot&&eligible(match,team,previous.player)){
   const t=eta(match,previous.player);
   if(t<2.75)return {player:previous.player,eta:t,reused:true};
  }
  let best=null,bestScore=9e9;
  for(const p of team.pl||[]){
   if(!eligible(match,team,p))continue;
   const t=eta(match,p);
   if(t<.04||t>2.75)continue;
   // Prefer a forward slightly, but still choose the player who can actually reach the rebound.
   const roleBias=p.role==='MF'?.10:0;
   const shooterBias=p===save.shot.by?-.08:0;
   const staminaBias=(100-clamp(finite(p.stam,65),0,100))*.0012;
   const score=t+roleBias+shooterBias+staminaBias;
   if(score<bestScore){bestScore=score;best={player:p,eta:t,reused:false};}
  }
  return best;
 }
 function followPoint(match,team,save,etaTime){
  const t=clamp(etaTime,.06,1.35);
  let q;
  try{q=match.ballAt(t);}catch(_){return null;}
  if(!q||!Number.isFinite(q[0])||!Number.isFinite(q[1]))return null;
  const gx=save.goal[0]-q[0],gy=save.goal[1]-q[1],d=hyp(gx,gy)||1;
  // Attack the rebound slightly on the goal side of its projected contact point.
  const x=clamp(q[0]+gx/d*.28,1.5,fieldL()-1.5);
  const y=clamp(q[1]+gy/d*.16+(midY()-q[1])*.025,2.3,fieldW()-2.3);
  return {point:[x,y],ballPoint:[q[0],q[1]],at:t};
 }
 function clearTeam(team){if(team)team._v57AttackRebound=null;}
 function clearAll(match){for(const t of match.t||[])clearTeam(t);}
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt);
  const b=this.ball,teams=this.t||[];
  if(!b||this.phase!=='play'||this.restartKind||b.owner||b.inHands||b.shot){clearAll(this);return result;}
  let attackTeam=null,save=null;
  for(const team of teams){
   const state=attackingRebound(this,team);
   if(state){attackTeam=team;save=state;break;}
  }
  if(!attackTeam||!save){clearAll(this);return result;}
  for(const team of teams)if(team!==attackTeam)clearTeam(team);
  const defenderEta=nearestDefenderEta(this,attackTeam);
  // Do not pull an attacker toward a second ball that the defending team cannot contest.
  if(defenderEta>3.15){clearTeam(attackTeam);return result;}
  const previous=attackTeam._v57AttackRebound;
  const picked=chooseAttacker(this,attackTeam,save,previous);
  if(!picked||picked.eta>Math.min(2.75,defenderEta+1.20)){
   clearTeam(attackTeam);return result;
  }
  const follow=followPoint(this,attackTeam,save,picked.eta);
  if(!follow){clearTeam(attackTeam);return result;}
  const player=picked.player;
  this.goS(player,follow.point,.97);
  attackTeam._v57AttackRebound={
   player,keeper:save.keeper,shot:save.shot,
   started:previous&&previous.shot===save.shot?previous.started:finite(this.time,0),
   age:save.age,eta:picked.eta,defenderEta,
   point:follow.point.slice(),ballPoint:follow.ballPoint.slice(),
   reused:picked.reused,goalDistance:save.goalDist
  };
  return result;
 };
 window.__V57_ATTACKING_REBOUND_FOLLOWUP=true;
})();

/* Masirat Najm V56 — second-ball recovery after a goalkeeper parry.
   After a recorded save (not a catch), one available outfield teammate reads the
   reachable rebound point and provides a goal-side recovery option. The core
   chaser, keeper, human-controlled player, and existing specialist assignments
   keep priority. Ball physics, save odds, possession, tackles, and shot outcomes
   are not changed. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.think==='function'&&typeof Match.prototype.goS==='function'&&
   typeof Match.prototype.reachT==='function'&&typeof Match.prototype.ballAt==='function'&&
   typeof Match.prototype.ownG==='function'&&typeof Match.prototype.other==='function'&&
   window.V55_BUILD==='V55-GOALKEEPER-TECHNIQUE-READ'&&!!window.__V55_GK_TECHNIQUE_READ;
 window.V56_BUILD=ready?'V56-GOALKEEPER-REBOUND-RECOVERY':'V56-CORE-MISSING';
 if(!ready){console.warn('V56 rebound recovery not attached; verify V55 and script order.');return;}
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
 function specialistAssigned(team,p){
  if(!team||!p)return false;
  if(p===team.chaser||p===team.second||p===team.air||p===team.xrun)return true;
  if(team.run&&team.run.p===p||team.third&&team.third.p===p||team.cut&&team.cut.p===p)return true;
  if(team.mk instanceof Map&&team.mk.has(p))return true;
  if(team._v45CrossMark&&team._v45CrossMark.p===p)return true;
  if(team._v46ThroughMark&&team._v46ThroughMark.player===p)return true;
  if(team._v47LaneScreen&&team._v47LaneScreen.player===p)return true;
  const c=team._v50CounterAttack,w=team._v51WideCounterSupport,k=team._v52CutbackSupport;
  if(c&&(c.outlet&&c.outlet.player===p||c.runner&&c.runner.player===p))return true;
  if(w&&w.player===p||k&&k.player===p)return true;
  return false;
 }
 function eligible(match,team,p){
  return !!p&&p.team===team&&(p.role==='DF'||p.role==='MF')&&!p.off&&
   finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&finite(p.upT,0)<=0&&
   finite(p.enterT,0)<=0&&finite(p.stam,100)>22&&!p.pend&&!p.wallP&&
   !p.spT&&!humanOwns(match,p)&&!specialistAssigned(team,p);
 }
 function saveRebound(match,team){
  const b=match.ball,s=b&&b.sr;
  if(match.phase!=='play'||match.restartKind||!b||b.owner||b.inHands||b.shot||!s)return null;
  if(s.out!=='saved'||!s.endBy||s.endBy.role!=='GK'||s.endBy.team!==team||b.last!==s.endBy)return null;
  const age=finite(match.time,0)-finite(s.tEnd,-99);
  if(age<-.03||age>1.75)return null;
  const goal=match.ownG(team),cy=midY(),goalDist=hyp(b.x-goal[0],b.y-goal[1]);
  if(goalDist>27.5||Math.abs(b.y-cy)>21.5||b.x<.4||b.x>fieldL()-.4||b.y<.4||b.y>fieldW()-.4)return null;
  if(hyp(finite(b.vx,0),finite(b.vy,0))<.45)return null;
  return {ball:b,shot:s,keeper:s.endBy,age,goal,goalDist};
 }
 function eta(match,p){
  try{
   const v=match.reachT(p,1.18,.90);
   return Number.isFinite(v)?v:9;
  }catch(_){return 9;}
 }
 function opponentEta(match,team){
  let best=9;const opp=match.other(team);
  for(const p of (opp&&opp.pl)||[]){
   if(!p||p.off||p.role==='GK'||finite(p.stun,0)>0||finite(p.slide,0)>0||finite(p.upT,0)>0)continue;
   best=Math.min(best,eta(match,p));
  }
  return best;
 }
 function chooseHelper(match,team,save,previous){
  if(previous&&previous.shot===save.shot&&eligible(match,team,previous.player)){
   const t=eta(match,previous.player);
   if(t<2.65)return {player:previous.player,eta:t,reused:true};
  }
  let best=null,bestScore=9e9;
  for(const p of team.pl||[]){
   if(!eligible(match,team,p))continue;
   const t=eta(match,p);
   if(t<.04||t>2.65)continue;
   // A modest preference for midfielders keeps the back line from opening needlessly.
   const roleBias=p.role==='DF'?.12:0;
   const staminaBias=(100-clamp(finite(p.stam,65),0,100))*.0015;
   const score=t+roleBias+staminaBias;
   if(score<bestScore){bestScore=score;best={player:p,eta:t,reused:false};}
  }
  return best;
 }
 function recoveryPoint(match,team,save,etaTime){
  const t=clamp(etaTime,.06,1.35);
  let q;
  try{q=match.ballAt(t);}catch(_){return null;}
  if(!q||!Number.isFinite(q[0])||!Number.isFinite(q[1]))return null;
  const gx=save.goal[0]-q[0],gy=save.goal[1]-q[1],d=hyp(gx,gy)||1;
  // The helper arrives just goal-side of the projected contact point, not on top
  // of the primary chaser. A slight central bias protects the dangerous lane.
  const x=clamp(q[0]+gx/d*.42,1.5,fieldL()-1.5);
  const y=clamp(q[1]+gy/d*.30+(midY()-q[1])*.035,2.3,fieldW()-2.3);
  return {point:[x,y],ballPoint:[q[0],q[1]],at:t};
 }
 function clearTeam(team){if(team)team._v56ReboundRecovery=null;}
 function clearAll(match){for(const t of match.t||[])clearTeam(t);}
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt);
  const teams=this.t||[],b=this.ball;
  if(!b||this.phase!=='play'||this.restartKind||b.owner||b.inHands||b.shot){clearAll(this);return result;}
  let activeTeam=null,save=null;
  for(const team of teams){
   const state=saveRebound(this,team);
   if(state){activeTeam=team;save=state;break;}
  }
  if(!activeTeam||!save){clearAll(this);return result;}
  for(const team of teams)if(team!==activeTeam)clearTeam(team);
  const threatEta=opponentEta(this,activeTeam);
  // Do not create an emergency assignment if no opponent can contest the loose ball soon.
  if(threatEta>2.85){clearTeam(activeTeam);return result;}
  const previous=activeTeam._v56ReboundRecovery;
  const picked=chooseHelper(this,activeTeam,save,previous);
  if(!picked||picked.eta>Math.min(2.65,threatEta+1.05)){
   clearTeam(activeTeam);return result;
  }
  const recovery=recoveryPoint(this,activeTeam,save,picked.eta);
  if(!recovery){clearTeam(activeTeam);return result;}
  const player=picked.player;
  this.goS(player,recovery.point,.94);
  activeTeam._v56ReboundRecovery={
   player,keeper:save.keeper,shot:save.shot,started:previous&&previous.shot===save.shot?previous.started:finite(this.time,0),
   age:save.age,eta:picked.eta,opponentEta:threatEta,point:recovery.point.slice(),ballPoint:recovery.ballPoint.slice(),
   reused:picked.reused,goalDistance:save.goalDist
  };
  return result;
 };
 window.__V56_GK_REBOUND_RECOVERY=true;
})();

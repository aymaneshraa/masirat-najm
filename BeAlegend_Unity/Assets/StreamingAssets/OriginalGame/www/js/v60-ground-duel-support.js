/* Masirat Najm V60 — coordinated ground 50/50 duels after a real tackle deflection.
   When a challenge knocks the ball loose, one additional field player per team
   moves to opposite shoulder-side support lanes around the predicted ball point.
   The original tackler and ball carrier remain the primary duelists; this layer
   only coordinates the next support runners. It never changes tackle odds,
   ball physics, possession, fouls, attributes, or user control. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.think==='function'&&typeof Match.prototype.tackle==='function'&&
  typeof Match.prototype.slideCheck==='function'&&typeof Match.prototype.tkResolve==='function'&&typeof Match.prototype.goS==='function'&&
  typeof Match.prototype.reachT==='function'&&typeof Match.prototype.ballAt==='function'&&
  typeof Match.prototype.other==='function'&&
  window.V59_BUILD==='V59-BOX-AERIAL-DUELS'&&!!window.__V59_BOX_AERIAL_DUELS;
 window.V60_BUILD=ready?'V60-GROUND-DUEL-SUPPORT':'V60-CORE-MISSING';
 if(!ready){console.warn('V60 ground duel support not attached; verify V59 and script order.');return;}
 const originalThink=Match.prototype.think;
 const originalTkResolve=Match.prototype.tkResolve;
 const originalSlideCheck=Match.prototype.slideCheck;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;

 function recordLooseDuel(match,p,opponent,beforeOwner,beforeBall){
  const b=match&&match.ball;
  if(!b||!p||!opponent||!beforeOwner||beforeOwner!==opponent)return;
  if(match.phase!=='play'||match.restartKind||match.pen||p.role==='GK'||opponent.role==='GK')return;
  // Only a real defensive challenge that has just turned an opponent-owned
  // ball into a loose ball is recorded. Failed tackles and clean possession wins
  // are deliberately ignored.
  if(b.owner!==null||b.inHands||b.last!==p||beforeOwner.team===p.team)return;
  const speed=hyp(finite(b.vx,0),finite(b.vy,0));
  if(speed<.28||finite(b.z,0)>1.35||b.cross||b.shot)return;
  const dx=b.x-finite(beforeBall&&beforeBall.x,b.x),dy=b.y-finite(beforeBall&&beforeBall.y,b.y);
  if(hyp(dx,dy)>2.8)return;
  match._v60GroundDuelEvent={
   id:(finite(match._v60GroundDuelSeq,0)+1),team:p.team,opponentTeam:opponent.team,
   initiator:p,opponent,createdAt:finite(match.time,0),x:b.x,y:b.y,
   vx:b.vx,vy:b.vy,ball:b,passT:b.passT
  };
  match._v60GroundDuelSeq=match._v60GroundDuelEvent.id;
 }
 Match.prototype.tkResolve=function(p){
  const b=this.ball,owner=b&&b.owner,before=owner&&owner.team!==p.team?{x:b.x,y:b.y}:null;
  const result=originalTkResolve.apply(this,arguments);
  if(before&&owner)recordLooseDuel(this,p,owner,owner,before);
  return result;
 };
 Match.prototype.slideCheck=function(p){
  const b=this.ball,owner=b&&b.owner,before=owner&&owner.team!==p.team?{x:b.x,y:b.y}:null;
  const result=originalSlideCheck.apply(this,arguments);
  if(before&&owner)recordLooseDuel(this,p,owner,owner,before);
  return result;
 };

 function humanOwns(match,p){const h=match.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function specialistReserved(team,p){
  if(!team||!p)return true;
  if(p===team.chaser||p===team.second||p===team.air||p===team.xrun)return true;
  if((team.run&&team.run.p===p)||(team.third&&team.third.p===p)||(team.cut&&team.cut.p===p))return true;
  if(team.mk instanceof Map&&team.mk.has(p))return true;
  if(team._v45CrossMark&&team._v45CrossMark.p===p)return true;
  if(team._v46ThroughMark&&team._v46ThroughMark.player===p)return true;
  if(team._v47LaneScreen&&team._v47LaneScreen.player===p)return true;
  if(team._v48LineCohesion&&Array.isArray(team._v48LineCohesion.players)&&team._v48LineCohesion.players.includes(p))return true;
  if(team._v49GKCoord&&team._v49GKCoord.player===p)return true;
  const c=team._v50CounterAttack,w=team._v51WideCounterSupport,k=team._v52CutbackSupport;
  if(c&&((c.outlet&&c.outlet.player===p)||(c.runner&&c.runner.player===p)))return true;
  if((w&&w.player===p)||(k&&k.player===p))return true;
  if(team._v56ReboundRecovery&&team._v56ReboundRecovery.player===p)return true;
  if(team._v57AttackRebound&&team._v57AttackRebound.player===p)return true;
  if(team._v58WoodworkRebound&&team._v58WoodworkRebound.player===p)return true;
  if(team._v59CrossMark&&team._v59CrossMark.player===p)return true;
  if(team._v59CrossRunner&&team._v59CrossRunner.player===p)return true;
  return false;
 }
 function eligible(match,team,p,event){
  if(!p||p.team!==team||p===event.initiator||p===event.opponent||p.role==='GK'||p.off)return false;
  if(humanOwns(match,p)||specialistReserved(team,p))return false;
  if(finite(p.stun,0)>0||finite(p.slide,0)>0||finite(p.upT,0)>0||finite(p.enterT,0)>0)return false;
  if(finite(p.stam,100)<18||p.pend||p.wallP||p.spT||finite(p.windT,0)>.06||p.windNow)return false;
  return p.role==='DF'||p.role==='MF'||p.role==='FW';
 }
 function duelETA(match,p){
  try{const t=match.reachT(p,1.18,.94);return Number.isFinite(t)?t:9;}catch(_){return 9;}
 }
 function skillBonus(p){
  const s=p.st||{},tackle=clamp(finite(s.tackle,50),0,100),str=clamp(finite(s.str,50),0,100),
   bal=clamp(finite(s.bal,50),0,100),agi=clamp(finite(s.agi,50),0,100),aware=clamp(finite(s.aware,50),0,100);
  return (tackle*.26+str*.20+bal*.22+agi*.14+aware*.08)/100*.36;
 }
 function chooseHelper(match,team,event,previous){
  if(previous&&previous.event===event&&eligible(match,team,previous.player,event)){
   const t=duelETA(match,previous.player);
   if(t>.03&&t<2.15)return {player:previous.player,eta:t,reused:true};
  }
  let best=null,bestScore=9e9;
  for(const p of team.pl||[]){
   if(!eligible(match,team,p,event))continue;
   const t=duelETA(match,p);if(t<.04||t>2.15)continue;
   const stamina=(100-clamp(finite(p.stam,65),0,100))*.0014;
   const roleBias=p.role==='MF'?0:p.role==='DF'?.055:.10;
   const score=t+stamina+roleBias-skillBonus(p);
   if(score<bestScore){bestScore=score;best={player:p,eta:t,reused:false,score};}
  }
  return best;
 }
 function duelPoint(match,event,team,eta){
  const t=clamp(eta*.62,.08,.62);let q;
  try{q=match.ballAt(t);}catch(_){return null;}
  if(!q||!Number.isFinite(q[0])||!Number.isFinite(q[1]))return null;
  let vx=finite(match.ball.vx,event.vx),vy=finite(match.ball.vy,event.vy),speed=hyp(vx,vy);
  if(speed<.45){vx=finite(event.opponent.x,0)-finite(event.initiator.x,0);vy=finite(event.opponent.y,0)-finite(event.initiator.y,0);speed=hyp(vx,vy);}
  if(speed<.1){vx=team.idx===0?1:-1;vy=0;speed=1;}
  const px=-vy/speed,py=vx/speed;
  let side=team===event.team?1:-1;
  // Prefer the side on which that team's original duelist approached. If both
  // participants were almost collinear with the ball path, retain opposite sides.
  const participant=team===event.team?event.initiator:event.opponent;
  const cross=(vx*(finite(participant.y,q[1])-q[1])-vy*(finite(participant.x,q[0])-q[0]))/speed;
  if(Math.abs(cross)>.24)side=Math.sign(cross);
  const offset=.78;
  const x=clamp(q[0]+px*side*offset+vx/speed*.12,1.25,fieldL()-1.25);
  const y=clamp(q[1]+py*side*offset+vy/speed*.12,1.8,fieldW()-1.8);
  return [x,y];
 }
 function clearStates(match){for(const team of match.t||[])team._v60GroundDuel=null;}
 function liveEvent(match,event){
  const b=match.ball;if(!event||!b||event.ball!==b)return false;
  if(match.phase!=='play'||match.restartKind||match.pen||b.owner||b.inHands||b.shot||b.cross)return false;
  const age=finite(match.time,0)-event.createdAt;
  if(age<-.03||age>.96||finite(b.z,0)>1.35||b.last!==event.initiator)return false;
  if(hyp(b.x-event.x,b.y-event.y)>10.5)return false;
  if(hyp(finite(b.vx,0),finite(b.vy,0))<.22)return false;
  return true;
 }
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt),event=this._v60GroundDuelEvent;
  if(!liveEvent(this,event)){clearStates(this);if(event&&this._v60GroundDuelEvent===event)this._v60GroundDuelEvent=null;return result;}
  const teams=this.t||[],teamA=event.team,teamB=event.opponentTeam;
  if(!teamA||!teamB||!teams.includes(teamA)||!teams.includes(teamB)){clearStates(this);return result;}
  const oldA=teamA._v60GroundDuel,oldB=teamB._v60GroundDuel;
  const a=chooseHelper(this,teamA,event,oldA),b=chooseHelper(this,teamB,event,oldB);
  const etaA=a?a.eta:9,etaB=b?b.eta:9;
  // Do not overcommit a helper if the opposite side has no realistic chance to
  // contest the loose ball. The original two duelists remain free to continue.
  const allowA=!!(a&&etaA<=Math.min(2.15,etaB+1.05));
  const allowB=!!(b&&etaB<=Math.min(2.15,etaA+1.05));
  for(const team of teams)if(team!==teamA&&team!==teamB)team._v60GroundDuel=null;
  if(allowA){
   const point=duelPoint(this,event,teamA,etaA);
   if(point){this.goS(a.player,point,.94);teamA._v60GroundDuel={event,player:a.player,mode:'support',point,eta:etaA,reused:a.reused};}
   else teamA._v60GroundDuel=null;
  }else teamA._v60GroundDuel=null;
  if(allowB){
   const point=duelPoint(this,event,teamB,etaB);
   if(point){this.goS(b.player,point,.92);teamB._v60GroundDuel={event,player:b.player,mode:'support',point,eta:etaB,reused:b.reused};}
   else teamB._v60GroundDuel=null;
  }else teamB._v60GroundDuel=null;
  return result;
 };
 window.__V60_GROUND_DUEL_SUPPORT=true;
})();

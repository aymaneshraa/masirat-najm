/* Masirat Najm V59 — coordinated box aerial duels.
   Separates the defender who attacks the cross from the defender who marks its
   receiver, and selects an available attacking secondary runner by realistic
   arrival time plus aerial skill. The ball, heading, foul and offside physics
   remain owned by the original match engine. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.think==='function'&&typeof Match.prototype.go==='function'&&
  typeof Match.prototype.reachT==='function'&&typeof Match.prototype.airPt==='function'&&
  typeof Match.prototype.attG==='function'&&typeof Match.prototype.ownG==='function'&&
  window.V58_BUILD==='V58-WOODWORK-REBOUND-SUPPORT'&&!!window.__V58_WOODWORK_REBOUND_SUPPORT;
 window.V59_BUILD=ready?'V59-BOX-AERIAL-DUELS':'V59-CORE-MISSING';
 if(!ready){console.warn('V59 box aerial duels not attached; verify V58 and script order.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;
 const midY=()=>typeof CY==='number'?CY:fieldW()*.5;
 function humanOwns(match,p){const h=match.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function crossActive(match,team,mode){
  const b=match.ball,t=b&&b.target;
  return !!(match.phase==='play'&&!match.restartKind&&!match.pen&&b&&!b.owner&&!b.shot&&b.cross&&
   b.last&&t&&!t.off&&t.team&&((mode==='defend'&&b.last.team!==team&&t.team!==team)||(mode==='attack'&&b.last.team===team&&t.team===team))&&
   finite(b.z,0)>(mode==='defend'?.3:.5)&&b.last.team===t.team);
 }
 function crossMarkConflict(team,p,state){
  if(!p)return true;
  if(p===team.air||p===team.chaser||p===team.second||p===team.xrun)return true;
  if(team.run&&team.run.p===p||team.third&&team.third.p===p||team.cut&&team.cut.p===p)return true;
  if(team._v46ThroughMark&&team._v46ThroughMark.player===p)return true;
  if(team._v47LaneScreen&&team._v47LaneScreen.player===p)return true;
  if(team._v48LineCohesion&&Array.isArray(team._v48LineCohesion.players)&&team._v48LineCohesion.players.includes(p))return true;
  const c=team._v50CounterAttack,w=team._v51WideCounterSupport,k=team._v52CutbackSupport;
  if(c&&(c.outlet&&c.outlet.player===p||c.runner&&c.runner.player===p))return true;
  if(w&&w.player===p||k&&k.player===p)return true;
  if(team._v56ReboundRecovery&&team._v56ReboundRecovery.player===p)return true;
  if(team._v57AttackRebound&&team._v57AttackRebound.player===p)return true;
  if(team._v58WoodworkRebound&&team._v58WoodworkRebound.player===p)return true;
  if(team.mk instanceof Map&&team.mk.has(p)){
   const own=state&&state.p===p&&team.mk.get(p)===state.q;
   if(!own)return true;
  }
  return false;
 }
 function eligibleMarker(match,team,p,state){
  if(!p||p.team!==team||(p.role!=='DF'&&p.role!=='MF')||p.off||humanOwns(match,p))return false;
  if(finite(p.stun,0)>0||finite(p.slide,0)>0||finite(p.upT,0)>0||finite(p.enterT,0)>0||finite(p.stam,100)<18)return false;
  if(p.pend||p.wallP||p.spT||finite(p.windT,0)>.05||p.windNow)return false;
  return !crossMarkConflict(team,p,state);
 }
 function removeMark(team){
  const s=team&&team._v45CrossMark;if(!s)return;
  if(team.mk instanceof Map&&team.mk.get(s.p)===s.q)team.mk.delete(s.p);
  team._v45CrossMark=null;
 }
 function restoreAerialChallenger(match,team){
  const air=team&&team.air;
  if(!air||air.role==='GK'||air.off||finite(air.stun,0)>0)return;
  let point=null;try{point=match.airPt(air,2.35);}catch(_){}
  if(point&&Number.isFinite(point[0])&&Number.isFinite(point[1]))match.go(air,point,1);
 }
 function markerPoint(match,team,target,b){
  const goal=match.ownG(team),gx=goal[0]-target.x,gy=goal[1]-target.y,gd=hyp(gx,gy)||1;
  const bx=finite(b.x,target.x)-target.x,by=finite(b.y,target.y)-target.y,bd=hyp(bx,by)||1;
  const px=target.x+finite(target.vx,0)*.18+gx/gd*1.02+bx/bd*.10;
  const py=target.y+finite(target.vy,0)*.18+gy/gd*1.02+by/bd*.10;
  return [clamp(px,2,fieldL()-2),clamp(py,2.5,fieldW()-2.5)];
 }
 function repairDefensiveMark(match,team){
  const b=match.ball,state=team._v45CrossMark,target=b.target;
  if(!crossActive(match,team,'defend')){team._v59CrossMark=null;return;}
  const current=state&&state.q===target&&state.passT===b.passT?state:null;
  const conflicted=!!(current&&crossMarkConflict(team,current.p,current));
  if(!current){team._v59CrossMark=null;return;}
  if(!conflicted){
   team._v59CrossMark={player:current.p,target,passT:b.passT,repaired:false};
   return;
  }
  const px=target.x+finite(target.vx,0)*.18,py=target.y+finite(target.vy,0)*.18;
  const old=current.p;
  if(team.mk instanceof Map&&team.mk.get(old)===target)team.mk.delete(old);
  let best=null,bestScore=9e9;
  for(const p of team.pl||[]){
   if(!eligibleMarker(match,team,p,null))continue;
   const dist=hyp(p.x-px,p.y-py);if(dist>19)continue;
   const speed=Math.max(3.5,finite(p.mse,5.5)*.88);
   const eta=dist/speed;
   const st=p.st||{},def=clamp(finite(st.def,50),0,100),head=clamp(finite(st.head,50),0,100),jump=clamp(finite(st.jump,50),0,100);
   const roleBias=p.role==='DF'?0:.13;
   const skillBias=def*.0018+head*.0015+jump*.0012;
   const staminaBias=(100-clamp(finite(p.stam,65),0,100))*.001;
   const score=eta+roleBias+staminaBias-skillBias;
   if(score<bestScore){bestScore=score;best={player:p,eta};}
  }
  if(!best){removeMark(team);team._v59CrossMark=null;restoreAerialChallenger(match,team);return;}
  const p=best.player,point=markerPoint(match,team,target,b);
  if(!(team.mk instanceof Map))team.mk=new Map();
  team.mk.set(p,target);
  team._v45CrossMark={p,q:target,passT:b.passT};
  team._v59CrossMark={player:p,target,passT:b.passT,repaired:true,former:old,eta:best.eta};
  match.go(p,point,.96);
  restoreAerialChallenger(match,team);
 }
 function runnerReserved(match,team,p){
  if(!p)return true;
  if(p===team.chaser||p===team.second||p===team.air)return true;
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
  if(team._v57AttackRebound&&team._v57AttackRebound.player===p)return true;
  if(team._v58WoodworkRebound&&team._v58WoodworkRebound.player===p)return true;
  return !!(p.off||humanOwns(match,p)||finite(p.stun,0)>0||finite(p.slide,0)>0||finite(p.upT,0)>0||finite(p.enterT,0)>0||finite(p.stam,100)<16||p.pend||p.wallP||p.spT||finite(p.windT,0)>.05||p.windNow);
 }
 function chooseRunner(match,team,previous){
  const b=match.ball,target=b.target;
  if(previous&&previous.passT===b.passT&&previous.player&&previous.player!==target&&!runnerReserved(match,team,previous.player)){
   const t=match.reachT(previous.player,2.35,.95);if(Number.isFinite(t)&&t<3.8)return {player:previous.player,eta:t,reused:true};
  }
  let best=null,scoreBest=9e9;
  for(const p of team.pl||[]){
   if(p===target||(p.role!=='FW'&&p.role!=='MF')||runnerReserved(match,team,p))continue;
   let t;try{t=match.reachT(p,2.35,.95);}catch(_){t=9;}
   if(!Number.isFinite(t)||t<.03||t>3.8)continue;
   const st=p.st||{},head=clamp(finite(st.head,50),0,100),jump=clamp(finite(st.jump,50),0,100),phys=clamp(finite(st.phys,50),0,100);
   const aerialBonus=Math.min(.52,head*.0025+jump*.0022+phys*.0006);
   const roleBias=p.role==='FW'?0:.08;
   const staminaBias=(100-clamp(finite(p.stam,65),0,100))*.0011;
   const score=t+roleBias+staminaBias-aerialBonus;
   if(score<scoreBest){scoreBest=score;best={player:p,eta:t,reused:false};}
  }
  return best;
 }
 function attackRunnerPoint(match,team){
  const b=match.ball,target=b.target,g=match.attG(team);
  const farSide=target&&Math.abs(target.y-midY())>.5?-Math.sign(target.y-midY()):-Math.sign(b.y-midY()||1);
  return [clamp(g[0]-team.dir*7,2,fieldL()-2),clamp(midY()+farSide*3.6,midY()-9,midY()+9)];
 }
 function coordinateAttackCross(match,team){
  const b=match.ball;
  if(!crossActive(match,team,'attack')){team._v59CrossRunner=null;return;}
  const previous=team._v59CrossRunner,picked=chooseRunner(match,team,previous);
  if(!picked){team._v59CrossRunner=null;return;}
  const point=attackRunnerPoint(match,team),p=picked.player;
  team.xrun=p;team.xrunP=b.passT;
  match.go(p,point,.98);
  team._v59CrossRunner={player:p,passT:b.passT,eta:picked.eta,reused:picked.reused,point:point.slice()};
 }
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt),teams=this.t||[],b=this.ball;
  if(!b||this.phase!=='play'||this.restartKind||this.pen){
   for(const t of teams){t._v59CrossMark=null;t._v59CrossRunner=null;}
   return result;
  }
  for(const team of teams){
   if(crossActive(this,team,'defend'))repairDefensiveMark(this,team);
   else team._v59CrossMark=null;
   if(crossActive(this,team,'attack'))coordinateAttackCross(this,team);
   else team._v59CrossRunner=null;
  }
  return result;
 };
 window.__V59_BOX_AERIAL_DUELS=true;
})();

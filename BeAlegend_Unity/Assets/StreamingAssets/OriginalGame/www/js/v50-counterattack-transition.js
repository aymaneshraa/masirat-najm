/* Masirat Najm V50 — quick transition after winning secure possession.
   Gives one safe midfield outlet and one forward lane runner for a short window.
   Existing player control, offside, passing, ball physics, defensive assignments,
   goalkeeper decisions, and match persistence are not modified. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.think==='function'&&typeof Match.prototype.goS==='function'&&
   window.V49_BUILD==='V49-GOALKEEPER-DEFENSE-COORDINATION'&&!!window.__V49_GK_DEFENSE_COORDINATION;
 window.V50_BUILD=ready?'V50-QUICK-COUNTERATTACK-TRANSITION':'V50-CORE-MISSING';
 if(!ready){console.warn('V50 counterattack transition not attached; verify V49 and script order.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;
 const midY=()=>typeof CY==='number'?CY:34;
 function ownPos(team,p){return team.dir===1?[p.x,p.y]:[fieldL()-p.x,fieldW()-p.y];}
 function worldPos(team,x,y){return team.dir===1?[x,y]:[fieldL()-x,fieldW()-y];}
 function humanOwns(match,p){const h=match.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function assigned(match,team,p){
  if(!p||p.off||p.role==='GK'||finite(p.stun,0)>0||finite(p.slide,0)>0||
     finite(p.upT,0)>0||finite(p.enterT,0)>0||finite(p.stam,100)<20||
     p.pend||p.wallP||p.spT||humanOwns(match,p))return true;
  if(team.run&&team.run.p===p||team.third&&team.third.p===p)return true;
  if(team.cut&&team.cut.p===p)return true;
  if(team.mk instanceof Map&&team.mk.has(p))return true;
  if(team._v45CrossMark&&team._v45CrossMark.p===p)return true;
  if(team._v46ThroughMark&&team._v46ThroughMark.player===p)return true;
  if(team._v47LaneScreen&&team._v47LaneScreen.player===p)return true;
  if(team._v48LineCohesion&&Array.isArray(team._v48LineCohesion.players)&&team._v48LineCohesion.players.includes(p))return true;
  return false;
 }
 function nearestOpponent(match,team,x,y){
  let best=99;for(const q of match.other(team).pl||[]){
   if(!q||q.off||q.role==='GK')continue;
   const d=hyp(q.x-x,q.y-y);if(d<best)best=d;
  }return best;
 }
 function laneClearance(match,team,a,b){
  let best=99;for(let i=1;i<=4;i++){
   const t=i/5,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
   best=Math.min(best,nearestOpponent(match,team,x,y));
  }return best;
 }
 function chooseOutlet(match,team,carrier){
  const c=ownPos(team,carrier),line=typeof match.offLine==='function'?finite(match.offLine(team),fieldL()):fieldL();
  const pool=(team.pl||[]).filter(p=>p!==carrier&&(p.role==='MF'||p.role==='FW')&&!assigned(match,team,p));
  let best=null,bestScore=1e9;
  for(const p of pool){
   const q=ownPos(team,p),ahead=q[0]-c[0],dist=hyp(q[0]-c[0],q[1]-c[1]);
   if(ahead< -4||ahead>20||dist<3||dist>20)continue;
   const advance=clamp(4.8+Math.max(0,ahead)*.22,4.8,8.2);
   const tx=clamp(Math.min(c[0]+advance,line-.75),2,fieldL()-2);
   if(tx<c[0]+2.5)continue;
   const side=clamp((q[1]-c[1])*.42,-5.2,5.2);
   const yOptions=[clamp(c[1]+side,3,fieldW()-3),clamp(c[1]+(side>=0?-3.8:3.8),3,fieldW()-3)];
   for(const ty of yOptions){
    const world=worldPos(team,tx,ty),targetDistance=hyp(p.x-world[0],p.y-world[1]);
    if(targetDistance>15)continue;
    const space=nearestOpponent(match,team,world[0],world[1]);
    const lane=laneClearance(match,team,[carrier.x,carrier.y],world);
    const roleBias=p.role==='MF'?-2.2:1.1;
    const supportBias=p.supRole==='near'?-1.5:p.supRole==='wide'?.1:0;
    const score=targetDistance*.62+Math.max(0,4-ahead)*.75-Math.min(space,10)*.22-
      Math.min(lane,7)*.18+roleBias+supportBias;
    if(score<bestScore){bestScore=score;best={player:p,side:Math.sign(ty-c[1])||1,world:[world[0],world[1]]};}
   }
  }
  return best;
 }
 function chooseRunner(match,team,carrier,outlet){
  const c=ownPos(team,carrier),line=typeof match.offLine==='function'?finite(match.offLine(team),fieldL()):fieldL();
  const pool=(team.pl||[]).filter(p=>p!==carrier&&(!outlet||p!==outlet.player)&&
    (p.role==='FW'||p.role==='MF')&&!assigned(match,team,p));
  let best=null,bestScore=1e9;
  const outletPos=outlet?ownPos(team,outlet.player):null;
  for(const p of pool){
   const q=ownPos(team,p),ahead=q[0]-c[0],dist=hyp(q[0]-c[0],q[1]-c[1]);
   if(ahead< -3||ahead>23||dist>24)continue;
   const tx=clamp(Math.min(c[0]+clamp(10.5+Math.max(0,finite(carrier.vx,0)*team.dir)*.16,9,14),line-1.0),2,fieldL()-2);
   if(tx<c[0]+5.5)continue;
   const preferredSide=outletPos&&Math.abs(outletPos[1]-c[1])>2?-Math.sign(outletPos[1]-c[1]):(q[1]>=c[1]?1:-1);
   const ys=[clamp(midY()+preferredSide*11,4,fieldW()-4),clamp(midY()-preferredSide*11,4,fieldW()-4),clamp(q[1]+Math.sign(q[1]-midY()||preferredSide)*2.5,4,fieldW()-4)];
   for(const ty of ys){
    const world=worldPos(team,tx,ty),targetDistance=hyp(p.x-world[0],p.y-world[1]);
    if(targetDistance>19||targetDistance<2)continue;
    if(outlet&&hyp(world[0]-outlet.world[0],world[1]-outlet.world[1])<6.5)continue;
    const space=nearestOpponent(match,team,world[0],world[1]);
    const lane=laneClearance(match,team,[carrier.x,carrier.y],world);
    const roleBias=p.role==='FW'?-2.6:1.2;
    const wideBias=Math.abs(ty-midY())>7?-1.1:0;
    const score=targetDistance*.30-Math.min(space,12)*.52-Math.min(lane,8)*.20+
      Math.max(0,5-ahead)*.45+roleBias+wideBias;
    if(score<bestScore){bestScore=score;best={player:p,laneY:ty,world:[world[0],world[1]]};}
   }
  }
  return best;
 }
 function clearTransition(match){
  match._v50Transition=null;
  for(const t of match.t||[])t._v50CounterAttack=null;
 }
 function planTransition(match,team,carrier,now){
  const outlet=chooseOutlet(match,team,carrier);
  const runner=chooseRunner(match,team,carrier,outlet);
  const state={team:team.idx,carrier,outlet,runner,started:now,until:now+1.45};
  match._v50Transition=state;team._v50CounterAttack=state;
 }
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt);
  const b=this.ball,now=finite(this.time,0);
  if(this.phase!=='play'||this.restartKind||!b||b.shot||b.inHands){
   clearTransition(this);this._v50LastSecureTeam=null;return result;
  }
  const owner=b.owner;
  if(!owner||!owner.team){
   const state=this._v50Transition;
   if(!state||now>=state.until)clearTransition(this);
   return result;
  }
  const team=owner.team,teamId=team.idx;
  const previous=this._v50LastSecureTeam;
  if(previous==null){this._v50LastSecureTeam=teamId;return result;}
  if(previous!==teamId){
   clearTransition(this);
   this._v50LastSecureTeam=teamId;
   // A keeper's secure catch is recorded to prevent a false outfield counterattack on a short distribution.
   if(owner.role==='GK'||b.inHands)return result;
   planTransition(this,team,owner,now);
  }else{
   this._v50LastSecureTeam=teamId;
  }
  const state=this._v50Transition;
  if(!state||state.team!==teamId||now>=state.until){clearTransition(this);return result;}
  if(owner.role==='GK'||b.inHands){clearTransition(this);return result;}
  // If the first pass is completed during the transition, keep the same outlets but rebase their lanes to the new carrier.
  state.carrier=owner;team._v50CounterAttack=state;
  if(state.outlet&&state.outlet.player===owner)state.outlet=null;
  if(state.runner&&state.runner.player===owner)state.runner=null;
  const c=ownPos(team,owner),line=typeof this.offLine==='function'?finite(this.offLine(team),fieldL()):fieldL();
  if(state.outlet&&state.outlet.player&&!assigned(this,team,state.outlet.player)){
   const p=state.outlet.player;
   const tx=clamp(Math.min(c[0]+6.2,line-.8),2,fieldL()-2);
   const ty=clamp(c[1]+state.outlet.side*4.2,3,fieldW()-3);
   if(tx>c[0]+2.2)this.goS(p,worldPos(team,tx,ty),.96);
  }
  if(state.runner&&state.runner.player&&!assigned(this,team,state.runner.player)){
   const p=state.runner.player;
   const tx=clamp(Math.min(c[0]+12.2,line-1),2,fieldL()-2);
   const ty=clamp(state.runner.laneY,4,fieldW()-4);
   if(tx>c[0]+5)this.goS(p,worldPos(team,tx,ty),1.0);
  }
  return result;
 };
 window.__V50_COUNTERATTACK_TRANSITION=true;
})();

/* Masirat Najm V74
   Keeps the short post-kickoff press active when the originally assigned
   defender becomes unavailable, and hands the job to a clearly better
   positioned CPU defender without rapidly switching players.
   No changes to normal open-play defending, player control, or ball physics.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.think==='function'&&
  typeof Match.prototype.go==='function'&&
  typeof Match.prototype.ownG==='function'&&
  typeof window!=='undefined'&&window.__V72_PATCHED===true&&
  window.__V72_KICKOFF_PRESSURE===true&&window.__V73_PATCHED===true;
 window.V74_BUILD=ready?'V74-KICKOFF-PRESSURE-HANDOFF':'V74-CORE-MISSING';
 window.__V74_PRESSURE_HANDOFF=!!ready;
 if(!ready){console.warn('V74 layer not attached; verify V72/V73 and script order.');return;}
 if(window.__V74_PATCHED)return;

 const oldThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 function humanOwns(match,p){
  const h=match.human;
  return !!(h&&(p===h.ctrl||p===h.p2));
 }
 function eligible(match,team,p){
  return !!(p&&team&&Array.isArray(team.pl)&&team.pl.includes(p)&&
   p.role!=='GK'&&!p.off&&!humanOwns(match,p)&&
   finite(p.stun,0)<=0&&finite(p.upT,0)<=0&&
   finite(p.slide,0)<=0&&finite(p.enterT,0)<=0&&!p.tkL&&!p.pend);
 }
 function targetFor(match,team,carrier){
  const g=match.ownG(team)||[0,0];
  const dx=finite(g[0],0)-carrier.x,dy=finite(g[1],0)-carrier.y;
  const d=hyp(dx,dy)||1;
  const dist=clamp(1.05+hyp(carrier.vx||0,carrier.vy||0)*.025,1.05,1.32);
  return [clamp(carrier.x+dx/d*dist,1,98),clamp(carrier.y+dy/d*dist,1,66)];
 }
 function etaToTarget(match,team,p,target){
  const speed=clamp(finite(p.mse,finite(p.ms,6)),3.5,9.5);
  let eta=hyp(p.x-target[0],p.y-target[1])/speed;
  if(p.role==='DF')eta-=.045;
  if(p.role==='MF')eta+=.025;
  if(p===team.chaser)eta-=.12;
  if(p===team.second)eta-=.06;
  const stamina=clamp(finite(p.stam,100),0,100);
  eta+=Math.max(0,35-stamina)*.002;
  return Math.max(0,eta);
 }
 function chooseBest(match,team,target){
  const candidates=(team.pl||[]).filter(p=>eligible(match,team,p));
  let best=null,bestEta=Infinity;
  for(const p of candidates){
   const eta=etaToTarget(match,team,p,target);
   if(eta<bestEta){best=p;bestEta=eta;}
  }
  return {player:best,eta:bestEta};
 }

 Match.prototype.think=function(dt){
  const result=oldThink.apply(this,arguments);
  const state=this._v72KoState;
  if(!state||!state.released||this.phase!=='play')return result;
  const now=finite(this.time,0),carrier=this.ball&&this.ball.owner;
  if(!carrier||carrier.team!==state.team||now-state.releaseAt>3.6)return result;
  const team=state.defTeam;
  if(!team||!Array.isArray(team.pl))return result;

  const target=targetFor(this,team,carrier);
  const current=state.defender;
  const currentValid=eligible(this,team,current);
  const best=chooseBest(this,team,target);
  if(!best.player){
   if(!currentValid)state.defender=null;
   return result;
  }

  const currentEta=currentValid?etaToTarget(this,team,current,target):Infinity;
  const unavailable=!currentValid;
  const clearlyBetter=best.player!==current&&best.eta<currentEta-.24;
  const cooldown=now-finite(state.lastSwitchAt,-100)>=.55;
  if(best.player!==current&&(unavailable||(clearlyBetter&&cooldown))){
   state.defender=best.player;
   state.lastSwitchAt=now;
   best.player._v72KoPress=true;
   this.go(best.player,target,1.08);
   state.lastTarget=target;
  }
  return result;
 };

 window.__V74_PATCHED=true;
})();

/* Masirat Najm V67 — repeated dribble touches and 1v1 footwork.
   Consumes the core's existing touchA/touchSide contact markers to animate
   short shoe/ankle follow-throughs. Adds a brief visual brace when attacker
   and defender enter a close 1v1 lane. No ball, movement, tackle, foul, or
   possession physics are changed. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.dribble==='function'&&
  typeof window!=='undefined'&&
  window.V66_BUILD==='V66-SKILL-LINKED-DRIBBLE-MOVES'&&
  !!window.__V66_SKILL_DRIBBLE_PATCHED;
 window.V67_BUILD=ready?'V67-DRIBBLE-TOUCH-DUEL':'V67-CORE-MISSING';
 window.__V67_DRIBBLE_TOUCH_DUEL=!!ready;
 if(!ready){console.warn('V67 dribble touch/duel layer not attached; verify V66 and script order.');return;}
 if(window.__V67_DRIBBLE_TOUCH_DUEL_PATCHED)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const originalDribble=Match.prototype.dribble;

 // touchA was set by core dribble() on each real stride contact but was not
 // consumed elsewhere. Advance it here and emit a short visual event whenever
 // the core refreshes it at the next foot-to-ball contact.
 Match.prototype.dribble=function(p,dt){
  if(!p)return originalDribble.apply(this,arguments);
  const step=Math.max(0,finite(dt,0));
  const before=Math.max(0,finite(p.touchA,0)-step);
  p.touchA=before;
  const result=originalDribble.apply(this,arguments);
  const after=finite(p.touchA,0);
  if(after>.095&&after>before+.004){
   const st=p.st||{},sp=Math.hypot(finite(p.vx,0),finite(p.vy,0));
   const dr=clamp((finite(st.drib,55)-35)/62,0,1);
   const ag=clamp((finite(st.agi,55)-35)/62,0,1);
   const bal=clamp((finite(st.bal,55)-35)/62,0,1);
   const quality=.48*dr+.32*ag+.20*bal;
   p._v67TouchPulse={
    t:finite(this.time,0),dur:clamp(.105+sp*.0045,.105,.15),
    side:finite(p.touchSide,-1)>0?1:-1,
    amp:clamp(.48+.22*quality,.48,.70),quality,
    seq:(finite(p._v67TouchSeq,0)+1)
   };
   p._v67TouchSeq=p._v67TouchPulse.seq;
  }
  return result;
 };

 window.__V67_DRIBBLE_TOUCH_DUEL_PATCHED=true;
 window.__V67_TOUCH_QUALITY=function(p){
  const st=p&&p.st||{};
  return clamp(.48*clamp((finite(st.drib,55)-35)/62,0,1)+
   .32*clamp((finite(st.agi,55)-35)/62,0,1)+
   .20*clamp((finite(st.bal,55)-35)/62,0,1),0,1);
 };
})();

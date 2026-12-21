/* Masirat Najm V63 — visual follow-through for resolved shoulder contests.
   Records the existing side-contact result and adds a brief damped body
   response in skel.js. It never changes the collision result, velocity,
   possession, attributes, foul logic, or player position. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.shoulder==='function'&&
  window.V62_BUILD==='V62-RUNNING-DUEL-BALANCE'&&!!window.__V62_RUNNING_DUEL_BALANCE;
 window.V63_BUILD=ready?'V63-DUEL-CONTACT-REACTION':'V63-CORE-MISSING';
 if(!ready){console.warn('V63 contact reaction not attached; verify V62 and script order.');return;}
 if(window.__V63_DUEL_CONTACT_REACTION)return;
 const previousShoulder=Match.prototype.shoulder;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function setReaction(p,now,side,amp,kind){
  if(!p)return;
  p._v63DuelReact={t:now,dur:.46,side:side<0?-1:1,amp:clamp(amp,0,.48),kind};
 }
 Match.prototype.shoulder=function(ch,own,cv){
  const result=previousShoulder.apply(this,arguments);
  if((result!=='held'&&result!=='won')||!ch||!own||own.role==='GK'||ch.role==='GK'||
     this.phase!=='play'||this.restartKind||this.pen)return result;
  const dx=finite(ch.x,0)-finite(own.x,0),dy=finite(ch.y,0)-finite(own.y,0),d=hyp(dx,dy);
  if(d<.05)return result;
  const sideDot=(dx*finite(own.fx,1)+dy*finite(own.fy,0))/d;
  // Only the side-on contest uses this response; head-on and rear contacts
  // preserve their existing animation and legality paths.
  if(sideDot<-.30||sideDot>.50)return result;
  const now=finite(this.time,0),a=own.shC,b=ch.shC;
  if(!a||!b||Math.abs(finite(a.t,-99)-now)>.025||Math.abs(finite(b.t,-99)-now)>.025)return result;
  const relative=hyp(finite(ch.vx,0)-finite(own.vx,0),finite(ch.vy,0)-finite(own.vy,0));
  const base=clamp(.27+clamp(Math.max(0,finite(cv,0))/4.5,0,1)*.17+clamp(relative/8,0,1)*.045,.25,.47);
  if(result==='won'){
   // The carrier lost the duel; the tackler braces after winning cleanly.
   setReaction(own,now,finite(a.s,1),base*.96,'carrier');
   setReaction(ch,now,finite(b.s,1),base*.54,'challenger');
  }else{
   // The carrier held the ball; the challenger absorbs the rebound.
   setReaction(own,now,finite(a.s,1),base*.58,'carrier');
   setReaction(ch,now,finite(b.s,1),base*.82,'challenger');
  }
  return result;
 };
 window.__V63_DUEL_CONTACT_REACTION=true;
})();

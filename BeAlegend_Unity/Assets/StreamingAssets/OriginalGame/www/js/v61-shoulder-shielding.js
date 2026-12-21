/* Masirat Najm V61 — skill-based shoulder shielding.
   Builds on the original shoulder/contact solver: when the carrier has placed
   the ball on the far side of their body, a short-lived virtual brace bonus
   makes a clean side challenge harder in proportion to balance, strength and
   close control. It does not alter foul checks, rear-challenge rules, ball
   physics, base player attributes, or possession rules. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.shoulder==='function'&&typeof Match.prototype.shVis==='function'&&
  window.V60_BUILD==='V60-GROUND-DUEL-SUPPORT'&&!!window.__V60_GROUND_DUEL_SUPPORT;
 window.V61_BUILD=ready?'V61-SHOULDER-SHIELDING':'V61-CORE-MISSING';
 if(!ready){console.warn('V61 shoulder shielding not attached; verify V60 and script order.');return;}
 if(window.__V61_SHOULDER_SHIELDING)return;
 const originalShoulder=Match.prototype.shoulder;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);

 function shieldContext(match,ch,own){
  const ball=match&&match.ball;
  if(!ball||!ch||!own||ball.owner!==own||ball.inHands||own.role==='GK'||
     match.phase!=='play'||match.restartKind||match.pen||finite(ball.z,0)>.62)return null;
  const dx=finite(ch.x,0)-finite(own.x,0),dy=finite(ch.y,0)-finite(own.y,0),d=hyp(dx,dy);
  if(d<.05)return null;
  const nx=dx/d,ny=dy/d,cs=nx*finite(own.fx,1)+ny*finite(own.fy,0);
  // A true side-on contest only. Rear and head-on challenges retain the
  // original solver and its existing foul/legality rules without modification.
  if(cs<-.28||cs>.52)return null;
  const bx=finite(ball.x,0)-finite(own.x,0),by=finite(ball.y,0)-finite(own.y,0),bd=hyp(bx,by);
  if(bd<.16||bd>1.18)return null;
  // The ball must be beyond the carrier's body, opposite the challenger.
  // This is the defining geometry of shielding rather than ordinary dribbling.
  const awayDot=bx*nx+by*ny;
  if(awayDot>-.075)return null;
  const forward=bx*finite(own.fx,1)+by*finite(own.fy,0);
  if(forward<-.38)return null;
  const st=own.st||{};
  const balance=clamp((finite(st.bal,50)-40)/60,0,1);
  const strength=clamp((finite(st.str,50)-40)/60,0,1);
  const control=clamp((finite(st.drib,50)-40)/60,0,1);
  const stamina=clamp(finite(own.stam,65)/100,.35,1);
  const skill=.38+.34*balance+.20*strength+.08*control;
  const proximity=clamp((1.18-bd)/.88,0,1);
  const reach=clamp((1.10-d)/.75,0,1);
  const cover=proximity*(.72+.28*reach)*stamina;
  if(cover<.08)return null;
  return {
   cover,
   // Temporary modifiers used only during the existing synchronous shoulder
   // calculation; both values are restored in finally, even if a foul occurs.
   str:cover*(6+9*skill),
   bal:cover*(8+12*skill)
  };
 }

 Match.prototype.shoulder=function(ch,own,cv){
  const ctx=shieldContext(this,ch,own);
  if(!ctx)return originalShoulder.apply(this,arguments);
  const st=own.st||{},oldStr=finite(st.str,50),oldBal=finite(st.bal,50);
  let result;
  try{
   st.str=oldStr+ctx.str;
   st.bal=oldBal+ctx.bal;
   result=originalShoulder.apply(this,arguments);
  }finally{
   st.str=oldStr;
   st.bal=oldBal;
  }
  // A small visual brace accent reinforces the existing shoulder animation;
  // it does not change the player's position or movement vector.
  if(result!=='won'&&result!=='foul'&&own.shC&&Number.isFinite(own.shC.k)){
   own.shC.k=Math.min(1,own.shC.k+.06*ctx.cover);
  }
  return result;
 };
 window.__V61_SHOULDER_SHIELDING=true;
})();

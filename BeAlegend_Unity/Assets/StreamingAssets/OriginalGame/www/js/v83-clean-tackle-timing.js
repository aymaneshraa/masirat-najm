/* Masirat Najm V83 — more disciplined AI tackle timing.
   Preserves human-controlled tackle estimates. AI challenges are discounted
   when arriving from behind, into a shielded ball, or while already booked;
   exposed-ball/front-side opportunities keep their original estimate.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.tkEst==='function'&&window.__V82_PATCHED===true;
 window.V83_BUILD=ready?'V83-CLEAN-TACKLE-TIMING':'V83-CORE-MISSING';
 window.__V83_TACKLE_DISCIPLINE=!!ready;
 if(!ready){console.warn('V83 tackle timing layer not attached; verify V82 and script order.');return;}
 if(window.__V83_PATCHED)return;
 const oldTkEst=Match.prototype.tkEst;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 Match.prototype.tkEst=function(p,T,realFace){
  const base=oldTkEst.apply(this,arguments);
  try{
   const b=this.ball,c=b&&b.owner,h=this.human;
   if(!p||!c||c.team===p.team||p.role==='GK'||!Number.isFinite(base)||
      (h&&(p===h.ctrl||p===h.p2))||this.phase!=='play'||this.restartKind)return base;
   const dx=p.x-c.x,dy=p.y-c.y,d=hyp(dx,dy)||.01;
   // Positive projection means the defender is in front of the carrier's facing direction.
   const facing=(dx*(c.fx||0)+dy*(c.fy||0))/d;
   const exposed=hyp(b.x-c.x,b.y-c.y)>.76;
   let factor=1;
   if(facing<-.28)factor*=exposed?.83:.66;
   else if(facing<-.05)factor*=exposed?.92:.82;
   if(p.yc>0)factor*=p.yc>1?.68:.82;
   const own=this.ownG(p.team)||[0,0],gd=hyp(c.x-own[0],c.y-own[1]);
   if(gd<19&&facing<.18)factor*=.9;
   if(exposed&&facing>.12&&hyp(p.x-b.x,p.y-b.y)<2.2)factor=Math.min(1.04,factor*1.035);
   return clamp(base*factor,0,1);
  }catch(e){console.warn('V83 tackle discipline skipped',e);return base;}
 };
 window.__V83_TACKLE_FACTOR=function(p,c,b,ownGoal){
  if(!p||!c)return 1;const dx=p.x-c.x,dy=p.y-c.y,d=hyp(dx,dy)||.01;
  const facing=(dx*(c.fx||0)+dy*(c.fy||0))/d,exposed=b&&hyp(b.x-c.x,b.y-c.y)>.76;
  let factor=1;if(facing<-.28)factor*=exposed?.83:.66;else if(facing<-.05)factor*=exposed?.92:.82;
  if(p.yc>0)factor*=p.yc>1?.68:.82;if(ownGoal&&hyp(c.x-ownGoal[0],c.y-ownGoal[1])<19&&facing<.18)factor*=.9;
  if(exposed&&facing>.12&&b&&hyp(p.x-b.x,p.y-b.y)<2.2)factor=Math.min(1.04,factor*1.035);return factor;
 };
 window.__V83_PATCHED=true;
})();

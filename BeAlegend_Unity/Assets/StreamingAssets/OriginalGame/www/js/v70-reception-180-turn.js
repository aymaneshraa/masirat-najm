/* Masirat Najm V70 — receive and turn through 180 degrees.
   Detects a ground reception when an already-moving player has a clear carry
   intent almost opposite the current body facing. The existing turn180 clip
   is blended in immediately over the first-touch/locomotion blend. This layer
   does not rotate/teleport the player, change velocity, alter ball impulse,
   shorten rcvT, or change the original heavy-touch/foul model. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.firstTouch==='function'&&typeof window!=='undefined'&&
  window.__V69_RECEPTION_CARRY_PATCHED===true&&
  typeof window.__V69_CARRY_INTENT==='function';
 window.V70_BUILD=ready?'V70-RECEPTION-180-TURN':'V70-CORE-MISSING';
 window.__V70_RECEPTION_TURN=!!ready;
 if(!ready){console.warn('V70 reception-turn layer not attached; verify V69 and script order.');return;}
 if(window.__V70_RECEPTION_TURN_PATCHED)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 const previousFirstTouch=Match.prototype.firstTouch;

 function nearestPressure(match,p){
  const team=match&&typeof match.other==='function'?match.other(p.team):null;
  let best=99;
  for(const q of team&&team.pl||[]){
   if(!q||q.off||q.role==='GK'||!Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
   best=Math.min(best,hyp(q.x-p.x,q.y-p.y));
  }
  return best;
 }
 Match.prototype.firstTouch=function(p,wasT){
  if(p)p._v70ReceptionTurn=null;
  const b=this&&this.ball;
  const pre={
   speed:p?hyp(finite(p.vx,0),finite(p.vy,0)):0,
   fx:p?finite(p.fx,1):1,fy:p?finite(p.fy,0):0,
   bvx:finite(b&&b.vx,0),bvy:finite(b&&b.vy,0),z:finite(b&&b.z,0)
  };
  const result=previousFirstTouch.apply(this,arguments);
  try{
   if(!p||!b||this.phase!=='play'||this.restartKind||this.pen||
      p.role==='GK'||b.owner!==p||b.inHands||pre.z>.25||
      p.rcvK==='rcvHeavy'||p.rcvK==='rcvHigh'||
      !Number.isFinite(p.rcvA)||p.rcvA<=0||pre.speed<1.35||
      p.slide>0||p.stun>0||p.jumpT>0||p.diveT>0||p.windT>0||p.kickT>0||
      p.skT>0||p.spinT>0)return result;

   const intent=window.__V69_CARRY_INTENT(this,p);
   if(!intent||!['stick','des','target'].includes(intent.source))return result;
   const il=hyp(finite(intent.x,0),finite(intent.y,0));
   const fl=hyp(pre.fx,pre.fy)||1,vl=hyp(finite(p.vx,0),finite(p.vy,0))||1;
   const ix=finite(intent.x,0)/(il||1),iy=finite(intent.y,0)/(il||1);
   const fx=pre.fx/fl,fy=pre.fy/fl;
   const vx=finite(p.vx,0)/vl,vy=finite(p.vy,0)/vl;
   const faceDot=clamp(fx*ix+fy*iy,-1,1);
   const moveDot=clamp(vx*ix+vy*iy,-1,1);
   const angle=Math.acos(faceDot);
   // At least ~125 degrees of body reversal, while momentum already supports
   // the new line. Side cuts and uncertain/stationary turns retain normal touch.
   if(faceDot>-.58||angle<2.18||moveDot<.20)return result;

   const incoming=hyp(pre.bvx,pre.bvy);
   if(incoming<2.2||incoming>25)return result;
   const pressure=nearestPressure(this,p);
   if(pressure<.78)return result;

   const stats=p.st||{};
   const dr=clamp((finite(stats.drib,55)-35)/62,0,1);
   const ag=clamp((finite(stats.agi,55)-35)/62,0,1);
   const bal=clamp((finite(stats.bal,55)-35)/62,0,1);
   const quality=.48*dr+.32*ag+.20*bal;
   const human=!!(this.human&&this.human.ctrl===p&&!this.human.auto);
   const rate0=pre.speed<2.5?13:Math.max(5.4,12-pre.speed*.7);
   const rate=rate0*(human?1.10:1)*(1+(finite(stats.agi,65)-65)/200);
   const duration=clamp(angle/Math.max(4.8,rate)+.13,.42,.70);
   const side=(pre.fx*iy-pre.fy*ix)>=0?1:-1;
   const now=finite(this.time,0);
   p._v70ReceptionTurn={
    t:now,dur:duration,side,angle,
    amp:clamp(.28+quality*.36+Math.max(0,moveDot)*.12,.28,.78),
    source:intent.source,wasTarget:!!wasT,
    fromX:fx,fromY:fy,toX:ix,toY:iy,
    startRcvA:clamp(finite(p.rcvA,.34),.12,.5),
    speed:pre.speed,quality
   };
  }catch(e){console.warn('V70 reception turn skipped',e);}
  return result;
 };
 window.__V70_RECEPTION_TURN_PATCHED=true;
 window.__V70_TURN_PRESSURE=nearestPressure;
})();

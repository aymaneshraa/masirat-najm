/* Masirat Najm V69 — smooth first-touch to dribble transition.
   Keeps the original reception/ball impulse, but shortens only the settling
   window when a field player is already moving in the same direction as the
   intended carry. No teleport, no forced turn, and no guaranteed clean touch. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.firstTouch==='function'&&typeof window!=='undefined'&&
  window.V68_BUILD==='V68-TIGHT-SPACE-CARRY'&&!!window.__V68_TIGHT_SPACE_CARRY_PATCHED;
 window.V69_BUILD=ready?'V69-RECEPTION-TO-CARRY':'V69-CORE-MISSING';
 window.__V69_RECEPTION_CARRY=!!ready;
 if(!ready){console.warn('V69 reception-to-carry layer not attached; verify V68 and script order.');return;}
 if(window.__V69_RECEPTION_CARRY_PATCHED)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const len=(x,y)=>Math.hypot(x,y);
 const originalFirstTouch=Match.prototype.firstTouch;

 function nearestPressure(match,p){
  let d=99;const opp=match&&typeof match.other==='function'?match.other(p.team):null;
  for(const q of (opp&&opp.pl)||[]){
   if(!q||q.off||!Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
   d=Math.min(d,len(q.x-p.x,q.y-p.y));
  }
  return d;
 }
 function carryIntent(match,p){
  const h=match&&match.human;
  if(h&&h.ctrl===p&&!h.auto&&typeof Input!=='undefined'){
   const ix=finite(Input.jx,0),iy=finite(Input.jy,0),mag=len(ix,iy);
   if(mag>.18){
    const cb=match.inputBasis||{rx:1,ry:0,ux:0,uy:1};
    const x=ix*finite(cb.rx,1)-iy*finite(cb.ux,0);
    const y=ix*finite(cb.ry,0)-iy*finite(cb.uy,1);
    const n=len(x,y)||1;
    return {x:x/n,y:y/n,active:true,source:'stick'};
   }
  }
  const des=p&&p.des;
  if(Array.isArray(des)&&len(finite(des[0],0),finite(des[1],0))>.55){
   const n=len(des[0],des[1]);return {x:des[0]/n,y:des[1]/n,active:false,source:'des'};
  }
  const tgt=p&&p.tgt;
  if(Array.isArray(tgt)){
   const x=finite(tgt[0],p.x)-p.x,y=finite(tgt[1],p.y)-p.y,n=len(x,y);
   if(n>.55)return {x:x/n,y:y/n,active:false,source:'target'};
  }
  const vx=finite(p&&p.vx,0),vy=finite(p&&p.vy,0),n=len(vx,vy);
  if(n>.55)return {x:vx/n,y:vy/n,active:false,source:'momentum'};
  return null;
 }

 Match.prototype.firstTouch=function(p,wasT){
  const b=this.ball;
  const incoming=len(finite(b&&b.vx,0),finite(b&&b.vy,0));
  const speedBefore=len(finite(p&&p.vx,0),finite(p&&p.vy,0));
  const result=originalFirstTouch.apply(this,arguments);
  try{
   if(!p||!b||this.phase!=='play'||this.restartKind||p.role==='GK'||b.owner!==p||b.inHands||
      finite(b.z,0)>.25||p.rcvK==='rcvHeavy'||!Number.isFinite(p.rcvT)||p.rcvT<=.145||speedBefore<1.35||p.slide>0||p.stun>0)return result;

   const intent=carryIntent(this,p);
   if(!intent)return result;
   const vx=finite(p.vx,0),vy=finite(p.vy,0),sp=len(vx,vy)||1;
   const velAlign=clamp((vx*intent.x+vy*intent.y)/sp,-1,1);
   const fx=finite(p.fx,1),fy=finite(p.fy,0),faceLen=len(fx,fy)||1;
   const faceAlign=clamp((fx*intent.x+fy*intent.y)/faceLen,-1,1);
   // Sharp reversals and side cuts keep the full cushioning window.
   if(velAlign<.42||faceAlign<-.12)return result;

   const stats=p.st||{};
   const quality=clamp((finite(stats.drib,60)*.50+finite(stats.agi,60)*.30+finite(stats.bal,60)*.20-42)/55,0,1);
   const speedFactor=clamp((speedBefore-1.25)/4.0,0,1);
   const alignFactor=clamp((velAlign-.35)/.65,0,1);
   const faceFactor=clamp((faceAlign+.05)/.80,0,1);
   const pressure=clamp((2.65-nearestPressure(this,p))/2.0,0,1);
   const pressureFactor=1-.58*pressure;
   const incomingFactor=1-.68*clamp((incoming-11)/12,0,1);
   const ix=incoming>.5?b.vx/incoming:intent.x,iy=incoming>.5?b.vy/incoming:intent.y;
   const turnLoad=clamp((1-(ix*intent.x+iy*intent.y))*.5,0,1);
   const turnFactor=1-.22*turnLoad;
   const inputFactor=intent.active?1:.78;
   const amount=clamp((.016+.050*(.42+.58*quality))*speedFactor*alignFactor*faceFactor*
    pressureFactor*incomingFactor*turnFactor*inputFactor,0,.062);
   if(amount<.009)return result;

   const before=clamp(p.rcvT,.145,.45);
   const after=Math.max(.145,before-amount);
   p.rcvT=after;
   if(before-after>.008){
    const cross=fx*intent.y-fy*intent.x;
    p._v69CarryTransition={t:finite(this.time,0),dur:clamp(.20+speedFactor*.035,.20,.235),
     side:Math.abs(cross)>.08?Math.sign(cross):((p.i||0)%2?1:-1),
     amp:clamp(.34+quality*.34+speedFactor*.16,.34,.84),
     source:intent.source,rcvBefore:before,rcvAfter:after};
   }
  }catch(e){console.warn('V69 reception carry transition skipped',e);}
  return result;
 };
 window.__V69_CARRY_INTENT=carryIntent;
 window.__V69_RECEPTION_CARRY_PATCHED=true;
})();

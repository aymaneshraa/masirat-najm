/* Masirat Najm V78 — goalkeeper recovery position after a parry.
   After a confirmed save and a safe, travelling rebound, the goalkeeper makes
   a measured return toward the goal line while the existing V56 outfield
   rebound helper contests the second ball. No save odds or ball physics change.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.gkAI==='function'&&typeof Match.prototype.go==='function'&&
  typeof Match.prototype.ownG==='function'&&window.__V77_PATCHED===true;
 window.V78_BUILD=ready?'V78-GOALKEEPER-REBOUND-RESET':'V78-CORE-MISSING';
 window.__V78_GK_REBOUND_RESET=!!ready;
 if(!ready){console.warn('V78 keeper reset not attached; verify V77 and script order.');return;}
 if(window.__V78_PATCHED)return;
 const oldGkAI=Match.prototype.gkAI;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 Match.prototype.gkAI=function(p,dt){
  const out=oldGkAI.apply(this,arguments);
  try{
   const b=this.ball,s=b&&b.sr;
   if(!p||p.role!=='GK'||!s||s.out!=='saved'||s.endBy!==p||b.last!==p||
      (p._v78ReboundReset&&p._v78ReboundReset.shot===s)||this.phase!=='play'||this.restartKind||b.owner||b.inHands||b.shot||
      p.diveT>0||p.upT>0||p.stun>0||p.pend)return out;
   const age=finite(this.time,0)-finite(s.tEnd,-99);
   if(age<0||age>1.05||b.z>.9||hyp(b.vx||0,b.vy||0)>17)return out;
   const goal=this.ownG(p.team),cy=typeof CY==='number'?CY:34;
   const gd=hyp(b.x-goal[0],b.y-cy);
   // Only reset after the ball has moved clear of the immediate goalmouth.
   if(gd<13.5)return out;
   const dir=goal[0]<(typeof L==='number'?L:105)*.5?1:-1;
   const target=[goal[0]+dir*1.55,clamp(cy+(b.y-cy)*.12,cy-2.8,cy+2.8)];
   const depth=Math.abs(p.x-goal[0]);
   const offLine=hyp(p.x-target[0],p.y-target[1]);
   if(depth>2.65&&offLine>1.0){
    this.go(p,target,.88);
    p._v78ReboundReset={shot:s,at:finite(this.time,0),target:target.slice()};
   }
  }catch(e){console.warn('V78 keeper rebound reset skipped',e);}
  return out;
 };
 window.__V78_PATCHED=true;
})();

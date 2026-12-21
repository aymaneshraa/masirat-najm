/* Masirat Najm V77 — safer forward through-pass recognition.
   A normal forward pass is upgraded to a through ball only when the selected
   receiver is moving into space and the projected passing lane is clear.
   Match.pass() continues to own the actual kick timing and ball trajectory.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.bestPass==='function'&&typeof Match.prototype.other==='function'&&
  window.__V76_PATCHED===true;
 window.V77_BUILD=ready?'V77-SAFE-THROUGH-PASS':'V77-CORE-MISSING';
 window.__V77_PASS_LANE=!!ready;
 if(!ready){console.warn('V77 pass lane layer not attached; verify V76 and script order.');return;}
 if(window.__V77_PATCHED)return;
 const oldBestPass=Match.prototype.bestPass;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function segDist(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy||1;
  const u=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1);
  return hyp(px-(ax+dx*u),py-(ay+dy*u));
 }
 Match.prototype.bestPass=function(p,lobOK,forceLob){
  const best=oldBestPass.apply(this,arguments);
  if(!best||!best.p||best.lob||best.thru||forceLob||this.restartKind||!p||p.role==='GK')return best;
  const t=p.team,q=best.p,o=this.other(t),dir=t&&t.dir===-1?-1:1;
  if(!t||!q||!Array.isArray(o&&o.pl))return best;
  const forward=dir*(q.x-p.x),attackX=dir===1?q.x:(typeof L==='number'?L:105)-q.x;
  const qSpeed=(q.vx||0)*dir;
  if(forward<7.5||attackX<49||qSpeed<1.05||(q.role!=='FW'&&q.role!=='MF'))return best;
  const tx=q.x+(q.vx||0)*.3,ty=q.y+(q.vy||0)*.3;
  let lane=99,space=99;
  for(const z of o.pl){
   if(!z||z.off||z.role==='GK')continue;
   lane=Math.min(lane,segDist(z.x,z.y,p.x,p.y,tx,ty));
   space=Math.min(space,hyp(z.x-tx,z.y-ty));
  }
  if(lane<2.35||space<4.2)return best;
  // Prefer a through ball only for a real forward run, not a static short option.
  const assignedRun=!!(t.third&&t.third.b===p&&t.third.p===q||t.run&&t.run.carrier===p&&t.run.p===q);
  if(!assignedRun&&qSpeed<1.75)return best;
  return Object.assign({},best,{thru:true,v77Lane:lane,v77Space:space});
 };
 window.__V77_PATCHED=true;
})();

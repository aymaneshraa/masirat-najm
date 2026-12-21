/* Masirat Najm V76 — additional third-player attacking support.
   Adds a disciplined forward run only when a receiver has taken a pass and a
   teammate can reach a genuinely open, on-field lane. Existing human control,
   run assignments, tackle logic, and offside decisions remain with the core.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.thirdMan==='function'&&typeof Match.prototype.landT==='function'&&
  typeof Match.prototype.other==='function'&&window.__V75_PATCHED===true;
 window.V76_BUILD=ready?'V76-THIRD-MAN-ATTACK-SUPPORT':'V76-CORE-MISSING';
 window.__V76_ATTACK_SUPPORT=!!ready;
 if(!ready){console.warn('V76 third-man support not attached; verify V75 and script order.');return;}
 if(window.__V76_PATCHED)return;
 const oldThirdMan=Match.prototype.thirdMan;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const L0=()=>typeof L==='number'?L:105;
 const W0=()=>typeof W==='number'?W:68;
 const CY0=()=>typeof CY==='number'?CY:34;
 function segDist(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy||1;
  const u=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1);
  return hyp(px-(ax+dx*u),py-(ay+dy*u));
 }
 function controlled(match,p){const h=match.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function extraRun(match,t,o,a,bR){
  if(!t||!o||!bR||!Array.isArray(t.pl)||!Array.isArray(o.pl)||t.third||t.run||match.restartKind)return;
  if(match.phase!=='play'||match.ball&&match.ball.z>.9)return;
  const dir=t.dir===-1?-1:1,L=L0(),W=W0(),cy=CY0();
  const bAx=dir===1?bR.x:L-bR.x;
  if(bAx<43||dir*(bR.x-a.x)<3)return;
  const h=match.human,starIn=!!(h&&h.lock&&h.ctrl&&(a===h.ctrl||bR===h.ctrl));
  let best=null,bestScore=6.8;
  for(const c of t.pl){
   if(c===a||c===bR||c.role==='GK'||c.off||c.stun>0||c.upT>0||c.slide>0||c.stam<44||c.pend||controlled(match,c))continue;
   if(c.supRole==='near'&&hyp(c.x-bR.x,c.y-bR.y)<5)continue;
   for(const fw of [8,11,14])for(const lat of [-8,-4,4,8]){
    const ax=Math.min(bAx+fw,L-2);if(ax<bAx+6)continue;
    const sideY=dir===1?bR.y:W-bR.y;
    const wy=clamp(sideY+lat,4,W-4);
    const pt=dir===1?[ax,wy]:[L-ax,W-wy];
    const d=hyp(pt[0]-c.x,pt[1]-c.y),speed=clamp(c.mse||c.ms||6.5,4.5,9.5),arrival=d/speed;
    if(arrival>2.75||d<4)continue;
    let space=99,lane=99,oppEta=99;
    for(const q of o.pl){
     if(!q||q.off||q.role==='GK')continue;
     const dq=hyp(q.x-pt[0],q.y-pt[1]);space=Math.min(space,dq);
     lane=Math.min(lane,segDist(q.x,q.y,bR.x,bR.y,pt[0],pt[1]));
     oppEta=Math.min(oppEta,dq/clamp(q.mse||q.ms||6.5,4.2,9.5));
    }
    if(space<4.1||lane<2.35||arrival>oppEta+.55)continue;
    const score=Math.min(space,8)+Math.min(lane,4)-arrival*1.15+(c.role==='FW'?.55:c.role==='MF'?.25:0);
    if(score>bestScore) {bestScore=score;best={p:c,pt};}
   }
  }
  if(!best)return;
  const TT=t.T||{},chance=clamp(.16+(finite(TT.runs,.5)*.34)+(starIn?.08:0),.16,.64);
  if(Math.random()>=chance)return;
  t.third={p:best.p,pt:best.pt,b:bR,a,until:match.time+3.15,t0:match.time,v76:true};
  best.p._v76ThirdRunAt=match.time;
 }
 function finite(v,d){return Number.isFinite(v)?v:d;}
 Match.prototype.thirdMan=function(t,o,a,bR){
  const out=oldThirdMan.apply(this,arguments);
  try{extraRun(this,t,o,a,bR);}catch(e){console.warn('V76 support run skipped',e);}
  return out;
 };
 window.__V76_PATCHED=true;
})();

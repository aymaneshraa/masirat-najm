/* Masirat Najm V89 — third throw-in outlet.
   Adds one central short/diagonal option when the original two throw-in options
   exist. It never replaces the taker or the two original support assignments. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.restart==='function'&&window.__V88_PATCHED===true;
 window.V89_BUILD=ready?'V89-THROWIN-THIRD-OUTLET':'V89-CORE-MISSING';
 window.__V89_THROWIN_OUTLET=!!ready;
 if(!ready){console.warn('V89 throw-in outlet not attached; verify V88 and script order.');return;}
 if(window.__V89_PATCHED)return;
 const oldRestart=Match.prototype.restart;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function addOutlet(m,kind,ti,x,y){
  if(kind!=='throw'||m.phase==='end')return;
  const t=m.t&&m.t[ti],tk=m.ball&&m.ball.owner;if(!t||!tk)return;
  const h=m.human,W0=typeof W==='number'?W:68,L0=typeof L==='number'?L:105,into=y<1?1:-1;
  const target=[clamp(x+t.dir*5.4,3,L0-3),clamp(y+into*6.2,5,W0-5)];
  let best=null,bs=-1e9;
  for(const p of t.pl||[]){
   if(!p||p===tk||p.role==='GK'||p.off||p.spT||p.stun>0||p.slide>0||h&&(p===h.ctrl||p===h.p2))continue;
   const d=hyp(p.x-x,p.y-y);if(d<4||d>23)continue;
   const reach=hyp(p.x-target[0],p.y-target[1])/Math.max(4,p.mse||p.ms||6.5);if(reach>2.6)continue;
   let space=99,lane=99;
   for(const q of m.other(t).pl||[]){if(!q||q.off||q.role==='GK')continue;
    space=Math.min(space,hyp(q.x-target[0],q.y-target[1]));
    const dx=target[0]-x,dy=target[1]-y,d2=dx*dx+dy*dy||1,u=clamp(((q.x-x)*dx+(q.y-y)*dy)/d2,0,1);
    lane=Math.min(lane,hyp(q.x-(x+dx*u),q.y-(y+dy*u)));
   }
   if(space<3.2||lane<1.6)continue;
   const score=Math.min(space,9)*.65+Math.min(lane,5)*.45-reach*1.4+(p.role==='MF'?1.1:p.role==='FW'?.6:0);
   if(score>bs){bs=score;best=p;}
  }
  if(best&&bs>3.1){best.spT=target;best._v89ThrowOutlet=1;t._v89ThrowOutlet=best;}
 }
 Match.prototype.restart=function(kind,ti,x,y){const out=oldRestart.apply(this,arguments);try{addOutlet(this,kind,ti,x,y);}catch(e){console.warn('V89 throw-in outlet skipped',e);}return out;};
 window.__V89_ADD_THROW_OUTLET=addOutlet;
 window.__V89_PATCHED=true;
})();

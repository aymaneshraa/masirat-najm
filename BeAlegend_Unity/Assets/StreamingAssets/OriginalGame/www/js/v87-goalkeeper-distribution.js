/* Masirat Najm V87 — safer goalkeeper distribution choices.
   Prefers a clear short/medium outlet over a speculative punt when a teammate
   is reachable and the passing lane is genuinely open. Core pass() remains in charge. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.bestPass==='function'&&window.__V86_PATCHED===true;
 window.V87_BUILD=ready?'V87-GOALKEEPER-DISTRIBUTION':'V87-CORE-MISSING';
 window.__V87_GK_DISTRIBUTION=!!ready;
 if(!ready){console.warn('V87 goalkeeper distribution not attached; verify V86 and script order.');return;}
 if(window.__V87_PATCHED)return;
 const oldBestPass=Match.prototype.bestPass;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy||1,u=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1);return hyp(px-(ax+dx*u),py-(ay+dy*u));}
 function choose(m,p,base){
  if(!p||p.role!=='GK'||!p.team||m.ball.owner!==p||m.phase!=='play')return base;
  const t=p.team,o=m.other(t),sx=m.ball.x,sy=m.ball.y,offL=m.offLine(t);
  // A clean existing short pass is already the best outcome; never churn it.
  if(base&&base.p&&!base.lob&&!base.thru&&(base.risk||0)<.16&&hyp(base.p.x-p.x,base.p.y-p.y)<27)return base;
  let best=null,bs=-1e9;
  for(const q of t.pl||[]){
   if(!q||q===p||q.role==='GK'||q.off||q.stun>0||q.slide>0)continue;
   if(!(typeof window!=='undefined'&&window.__noOffside)&&m.isOffPos&&m.isOffPos(q,t,offL))continue;
   const tx=q.x+(q.vx||0)*.25,ty=q.y+(q.vy||0)*.25,dx=tx-sx,dy=ty-sy,d=hyp(dx,dy);
   if(d<5||d>31)continue;
   const prog=t.dir*dx;if(prog< -5)continue;
   let lane=99,space=99,etaOpp=99;
   for(const z of o.pl||[]){if(!z||z.off||z.role==='GK')continue;
    const zx=z.x+(z.vx||0)*.12,zy=z.y+(z.vy||0)*.12;
    const ld=segDist(zx,zy,sx,sy,tx,ty),sd=hyp(zx-tx,zy-ty);
    lane=Math.min(lane,ld);space=Math.min(space,sd);
    etaOpp=Math.min(etaOpp,Math.max(0,sd-.8)/clamp(z.mse||z.ms||6.5,4,9));
   }
   const eta=d/clamp(q.mse||q.ms||6.5,4,9);
   if(lane<2.0||space<3.0||eta>etaOpp+.65)continue;
   const roleBonus=q.role==='DF'?2.2:q.role==='MF'?1.8:.2;
   const score=Math.min(lane,7)*.9+Math.min(space,9)*.5+roleBonus+Math.min(prog,15)*.12-eta*2.0-Math.max(0,d-20)*.22;
   if(score>bs){bs=score;best={p:q,lob:false,thru:false,risk:clamp(.12-lane*.012,0,.12),v87GKOutlet:true};}
  }
  if(best&&(!base||base.lob||base.thru||(base.risk||0)>.2||bs>4.2))return best;
  return base;
 }
 Match.prototype.bestPass=function(p,lobOK,forceLob){const base=oldBestPass.apply(this,arguments);try{return choose(this,p,base);}catch(e){console.warn('V87 goalkeeper distribution skipped',e);return base;}};
 window.__V87_CHOOSE_GK_OUTLET=choose;
 window.__V87_PATCHED=true;
})();

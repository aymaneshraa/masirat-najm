/* Masirat Najm V81 — safer short build-up triangles and wall-pass options.
   It can prefer a nearby receiver only when the pass lane is open, the receiver
   is reachable before pressure arrives, and a third teammate forms a real
   passing triangle. Existing through-ball and lofted-pass choices are retained.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.bestPass==='function'&&window.__V80_PATCHED===true;
 window.V81_BUILD=ready?'V81-BUILD-UP-TRIANGLES':'V81-CORE-MISSING';
 window.__V81_BUILDUP_TRIANGLES=!!ready;
 if(!ready){console.warn('V81 triangle pass layer not attached; verify V80 and script order.');return;}
 if(window.__V81_PATCHED)return;
 const oldBestPass=Match.prototype.bestPass;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy||1;const u=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1);return hyp(px-(ax+dx*u),py-(ay+dy*u));}
 function humanOwns(m,p){const h=m.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function chooseTriangle(m,p,base){
  if(!p||!p.team||m.phase!=='play'||m.restartKind||m.ball.owner!==p||p.role==='GK')return base;
  if(base&&(base.lob||base.thru))return base;
  const t=p.team,o=m.other(t),T=t.T||{},pressers=(o.pl||[]).filter(q=>q&&q.role!=='GK'&&!q.off);
  const pressure=pressers.reduce((d,q)=>Math.min(d,hyp(q.x-p.x,q.y-p.y)),99);
  if(!(T.oneTwo||T.tri||T.direct<.29)||pressure>6.2)return base;
  if(base&&base.p&&base.risk<.24&&hyp(base.p.x-p.x,base.p.y-p.y)<15.5)return base;
  let best=null,bestScore=-1e9;
  for(const q of t.pl||[]){
   if(!q||q===p||q.role==='GK'||q.off||q.stun>0||q.slide>0||humanOwns(m,q))continue;
   const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy),prog=dx*(t.dir===-1?-1:1);
   if(d<5.2||d>15.8||prog<-2.2||prog>13.5)continue;
   const tx=q.x+(q.vx||0)*.18,ty=q.y+(q.vy||0)*.18;
   let lane=99,space=99,oppEta=99;
   for(const z of pressers){
    const zx=z.x+(z.vx||0)*.14,zy=z.y+(z.vy||0)*.14;
    const ld=segDist(zx,zy,p.x,p.y,tx,ty),sd=hyp(zx-tx,zy-ty);
    lane=Math.min(lane,ld);space=Math.min(space,sd);
    oppEta=Math.min(oppEta,Math.max(0,sd-.85)/clamp(z.mse||z.ms||6.5,4,9));
   }
   const speed=clamp(q.mse||q.ms||6.5,4.2,9.5),eta=d/speed;
   if(lane<2.0||space<3.25||eta>oppEta+.55)continue;
   let third=null,triQuality=0;
   for(const r of t.pl||[]){
    if(!r||r===p||r===q||r.role==='GK'||r.off||r.stun>0)continue;
    const rq=hyp(r.x-q.x,r.y-q.y),rp=hyp(r.x-p.x,r.y-p.y);
    if(rq<4.2||rq>16||rp<4.5||rp>22)continue;
    const area=Math.abs(dx*(r.y-p.y)-dy*(r.x-p.x))*.5;
    if(area<17)continue;
    const quality=Math.min(rq,12)*.16+Math.min(area,70)*.035-Math.abs(rq-9)*.025;
    if(quality>triQuality){triQuality=quality;third=r;}
   }
   if(!third)continue;
   const score=Math.min(lane,6)*.55+Math.min(space,8)*.42-Math.min(eta,3)*1.15+prog*.07+triQuality*.8+(q.role==='MF'?.22:0);
   if(score>bestScore){bestScore=score;best={p:q,third,lane,space,eta,score};}
  }
  if(!best||bestScore<2.8)return base;
  // Keep a very safe existing option unless the triangle is materially better.
  if(base&&base.p){const d0=hyp(base.p.x-p.x,base.p.y-p.y);if(d0<12&&finiteRisk(base.risk)<.18&&best.score<5.2)return base;}
  return {p:best.p,lob:false,thru:false,risk:clamp(.22-best.lane*.018,0,.18),v81Triangle:true,v81Third:best.third};
 }
 function finiteRisk(v){return Number.isFinite(v)?v:1;}
 Match.prototype.bestPass=function(p,lobOK,forceLob){const base=oldBestPass.apply(this,arguments);try{return chooseTriangle(this,p,base);}catch(e){console.warn('V81 triangle selection skipped',e);return base;}};
 window.__V81_CHOOSE_TRIANGLE=chooseTriangle;
 window.__V81_PATCHED=true;
})();

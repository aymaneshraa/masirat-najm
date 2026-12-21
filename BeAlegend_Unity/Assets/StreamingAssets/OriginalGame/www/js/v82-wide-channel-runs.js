/* Masirat Najm V82 — coordinated wide-channel support run.
   Adds one timed overlap/underlap outlet when a carrier is isolated on a flank.
   It never overrides an existing flankRun/third-man assignment or a human player.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.think==='function'&&window.__V81_PATCHED===true;
 window.V82_BUILD=ready?'V82-WIDE-CHANNEL-SUPPORT':'V82-CORE-MISSING';
 window.__V82_WIDE_SUPPORT=!!ready;
 if(!ready){console.warn('V82 wide support not attached; verify V81 and script order.');return;}
 if(window.__V82_PATCHED)return;
 const oldThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function humanOwns(m,p){const h=m.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function validRunner(m,t,p){return !!(p&&p.team===t&&p!==m.ball.owner&&p.role!=='GK'&&!p.off&&
  !humanOwns(m,p)&&!(p.stun>0)&&!(p.upT>0)&&!(p.slide>0)&&!(p.enterT>0)&&
  !(p.pend||p.tkL)&&p.stam>36&&!((t.sup||[]).includes(p))&&!(t.third&&t.third.p===p));}
 function laneDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy||1;const u=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1);return hyp(px-(ax+dx*u),py-(ay+dy*u));}
 function createRun(m,t,c){
  const bx=t.dir===-1?(typeof L==='number'?L:105)-c.x:c.x;
  if(bx<49||bx>91||Math.abs(c.y-(typeof CY==='number'?CY:34))<18)return null;
  const side=Math.sign(c.y-(typeof CY==='number'?CY:34))||1,W0=typeof W==='number'?W:68,L0=typeof L==='number'?L:105;
  const target=[clamp(c.x+t.dir*9.2,3,L0-3),clamp(c.y+side*3.2,4.5,W0-4.5)];
  const o=m.other(t);let best=null,bestScore=-1e9;
  for(const p of t.pl||[]){
   if(!validRunner(m,t,p))continue;
   if(Math.sign(p.y-(typeof CY==='number'?CY:34))!==side&&p.role!=='MF')continue;
   const rel=(p.x-c.x)*t.dir;if(rel>2||rel< -21)continue;
   if(p.role!=='DF'&&p.role!=='MF')continue;
   const speed=clamp(p.mse||p.ms||6.5,4.2,9.4),eta=hyp(p.x-target[0],p.y-target[1])/speed;
   if(eta>2.65)continue;
   let space=99,lane=99,oppEta=99;
   for(const q of o.pl||[]){if(!q||q.off||q.role==='GK')continue;
    const d=hyp(q.x-target[0],q.y-target[1]);space=Math.min(space,d);
    lane=Math.min(lane,laneDist(q.x,q.y,c.x,c.y,target[0],target[1]));
    oppEta=Math.min(oppEta,Math.max(0,d-1)/clamp(q.mse||q.ms||6.5,4,9));
   }
   if(space<3.6||lane<1.7||eta>oppEta+.85)continue;
   const score=Math.min(space,9)*.65+Math.min(lane,5)*.45-eta*1.25+(p.role==='DF'?.35:0)+(rel< -6?.25:0);
   if(score>bestScore){bestScore=score;best={p,target:target.slice(),carrier:c,until:m.time+2.6,score};}
  }
  return bestScore>3.2?best:null;
 }
 function applyWide(m){
  const b=m.ball;if(m.phase!=='play'||m.restartKind||!b||!b.owner||b.cross){for(const t of m.t||[])t._v82WideRun=null;return;}
  const c=b.owner,now=Number.isFinite(m.time)?m.time:0;
  for(const t of m.t||[]){
   if(t!==c.team){t._v82WideRun=null;continue;}
   if(t.run||t.third){t._v82WideRun=null;continue;}
   let r=t._v82WideRun;
   const valid=!!(r&&r.carrier===c&&now<=r.until&&validRunner(m,t,r.p));
   if(!valid){
    if(now<(t._v82Next||0)){t._v82WideRun=null;continue;}
    t._v82Next=now+.42;r=createRun(m,t,c);t._v82WideRun=r;
   }
   if(!r)continue;
   const p=r.p;if(!validRunner(m,t,p)){t._v82WideRun=null;continue;}
   p.des=null;p.tgt=r.target.slice();p.spd=clamp((p.mse||p.ms||6.5)*.92,4.2,8.6);p._v82RunUntil=r.until;
  }
 }
 Match.prototype.think=function(dt){const out=oldThink.apply(this,arguments);try{applyWide(this);}catch(e){console.warn('V82 wide run skipped',e);}return out;};
 window.__V82_APPLY_WIDE=applyWide;
 window.__V82_PATCHED=true;
})();

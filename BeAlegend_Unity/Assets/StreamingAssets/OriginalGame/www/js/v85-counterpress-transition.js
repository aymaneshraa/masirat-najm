/* Masirat Najm V85 — short counterpress after a clean possession loss.
   Adds at most one extra AI presser for a brief transition window. The core
   chaser/second defender, V80 cover screen, human control and restart rules win. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.think==='function'&&window.__V84_PATCHED===true;
 window.V85_BUILD=ready?'V85-COUNTERPRESS-TRANSITION':'V85-CORE-MISSING';
 window.__V85_COUNTERPRESS=!!ready;
 if(!ready){console.warn('V85 counterpress layer not attached; verify V84 and script order.');return;}
 if(window.__V85_PATCHED)return;
 const oldThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 function humanOwns(m,p){const h=m.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function eligible(m,t,p){return !!(p&&p.team===t&&p.role!=='GK'&&!p.off&&!p.subbed&&!humanOwns(m,p)&&
  finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&finite(p.upT,0)<=0&&finite(p.enterT,0)<=0&&
  !p.pend&&!p.tkL&&p.stam>25&&!(t.chaser===p)&&!(t.second===p)&&!(t.cut&&t.cut.p===p)&&
  !(t.mk&&typeof t.mk.has==='function'&&t.mk.has(p))&&!(t._v80Screen&&t._v80Screen.p===p)&&
  !(t.run&&t.run.p===p)&&!(t.third&&t.third.p===p));}
 function apply(m){
  const b=m.ball,now=finite(m.time,0);
  if(m.phase!=='play'||m.restartKind||!b){for(const t of m.t||[]){t._v85Runner=null;t._v85CounterUntil=0;}m._v85PrevOwner=null;return;}
  const current=b.owner||null,previous=m._v85PrevOwner||null;
  if(current&&previous&&current.team!==previous.team){
   const lost=previous.team;lost._v85CounterCarrier=current;lost._v85CounterUntil=now+1.25;lost._v85Runner=null;
  }
  if(current)m._v85PrevOwner=current;else if(b.last&&b.last.team)m._v85PrevOwner=b.last;
  if(!current)return;
  for(const t of m.t||[]){
   if(t===current.team||now>finite(t._v85CounterUntil,0)||t._v85CounterCarrier!==current){t._v85Runner=null;continue;}
   let r=t._v85Runner;
   if(!r||!eligible(m,t,r.p)||now>r.until){
    let best=null,bs=1e9;
    for(const p of t.pl||[]){if(!eligible(m,t,p)||(p.role!=='FW'&&p.role!=='MF'))continue;
     const speed=clamp(finite(p.mse,finite(p.ms,6.5)),4,9.5);
     const eta=hyp(p.x-current.x,p.y-current.y)/speed;
     if(eta>1.65)continue;
     const score=eta+(p.role==='FW'?.08:0)+Math.max(0,42-finite(p.stam,100))*.006;
     if(score<bs){bs=score;best=p;}
    }
    r=best?{p:best,until:now+.48}:null;t._v85Runner=r;
   }
   if(!r||!eligible(m,t,r.p))continue;
   const p=r.p;
   p.des=null;p.tgt=[clamp(current.x+finite(current.vx,0)*.18,2,(typeof L==='number'?L:105)-2),clamp(current.y+finite(current.vy,0)*.18,2,(typeof W==='number'?W:68)-2)];
   p.spd=clamp(finite(p.mse,finite(p.ms,6.5))*.88,4,8.4);p._v85PressUntil=r.until;
  }
 }
 Match.prototype.think=function(dt){const out=oldThink.apply(this,arguments);try{apply(this);}catch(e){console.warn('V85 counterpress skipped',e);}return out;};
 window.__V85_APPLY_COUNTERPRESS=apply;
 window.__V85_PATCHED=true;
})();

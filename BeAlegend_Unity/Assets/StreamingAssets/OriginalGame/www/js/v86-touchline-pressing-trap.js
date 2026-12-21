/* Masirat Najm V86 — sideline pressing trap.
   The primary chaser keeps pressing; the second defender shades the inside
   escape lane only when the carrier is genuinely pinned near a touchline. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.think==='function'&&window.__V85_PATCHED===true;
 window.V86_BUILD=ready?'V86-TOUCHLINE-PRESSING-TRAP':'V86-CORE-MISSING';
 window.__V86_TOUCHLINE_TRAP=!!ready;
 if(!ready){console.warn('V86 touchline trap not attached; verify V85 and script order.');return;}
 if(window.__V86_PATCHED)return;
 const oldThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function humanOwns(m,p){const h=m.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function apply(m){
  const b=m.ball;
  if(m.phase!=='play'||m.restartKind||!b||!b.owner){for(const t of m.t||[])t._v86Trap=null;return;}
  const c=b.owner,W0=typeof W==='number'?W:68,L0=typeof L==='number'?L:105,now=Number.isFinite(m.time)?m.time:0;
  for(const t of m.t||[]){
   if(t===c.team){t._v86Trap=null;continue;}
   const edge=Math.min(c.y,W0-c.y),speed=hyp(c.vx||0,c.vy||0);
   const towardEdge=(c.y< W0/2 ? -(c.vy||0) : (c.vy||0));
   if(edge>7.2||(speed>6.3&&towardEdge<.4)||!t.chaser||hyp(t.chaser.x-c.x,t.chaser.y-c.y)>12){t._v86Trap=null;continue;}
   const p=t.second,h=m.human;
   if(!p||p===t.chaser||p.role==='GK'||p.off||p.stun>0||p.slide>0||humanOwns(m,p)||
      (t._v80Screen&&t._v80Screen.p===p)||(t._v85Runner&&t._v85Runner.p===p)||
      (t.mk&&typeof t.mk.has==='function'&&t.mk.has(p))){t._v86Trap=null;continue;}
   const inward=c.y<W0/2?1:-1;
   const target=[clamp(c.x-t.dir*1.65,2,L0-2),clamp(c.y+inward*2.7,3,W0-3)];
   // Avoid dragging a second defender across the entire field to create a trap.
   if(hyp(p.x-target[0],p.y-target[1])>15){t._v86Trap=null;continue;}
   t._v86Trap={p,target,until:now+.36,carrier:c};
   p.des=null;p.tgt=target;p.spd=Math.max(3.8,(p.mse||p.ms||6.5)*.82);p._v86TrapUntil=now+.36;
  }
 }
 Match.prototype.think=function(dt){const out=oldThink.apply(this,arguments);try{apply(this);}catch(e){console.warn('V86 touchline trap skipped',e);}return out;};
 window.__V86_APPLY_TRAP=apply;
 window.__V86_PATCHED=true;
})();

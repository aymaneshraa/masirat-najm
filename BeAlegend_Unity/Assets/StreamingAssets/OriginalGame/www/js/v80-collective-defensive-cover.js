/* Masirat Najm V80 — collective defensive cover screen.
   Adds one spare AI cover player to a dangerous carrier-to-receiver lane.
   Existing chaser, second defender, marking, human control, and tackle systems
   remain authoritative. The layer only redirects an otherwise free AI player.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.think==='function'&&
  typeof Match.prototype.ownG==='function'&&
  typeof Match.prototype.other==='function'&&window.__V79_SHOULDER_REPAIR===true;
 window.V80_BUILD=ready?'V80-COLLECTIVE-DEFENSIVE-COVER':'V80-CORE-MISSING';
 window.__V80_DEFENSIVE_COVER=!!ready;
 if(!ready){console.warn('V80 cover layer not attached; verify V79 and script order.');return;}
 if(window.__V80_PATCHED)return;
 const oldThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 function humanOwns(m,p){const h=m.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function eligible(m,t,p){return !!(p&&p.team===t&&p.role!=='GK'&&!p.off&&!p.subbed&&
  !humanOwns(m,p)&&finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&
  finite(p.upT,0)<=0&&finite(p.enterT,0)<=0&&!p.pend&&!p.tkL&&
  !(t.run&&t.run.p===p)&&!(t.third&&t.third.p===p)&&!(t.cut&&t.cut.p===p)&&
  !(t.mk&&typeof t.mk.has==='function'&&t.mk.has(p)));}
 function makeScreen(m,t,carrier){
  const own=m.ownG(t),defDist=hyp(carrier.x-own[0],carrier.y-own[1]);
  if(defDist>55||defDist<10||carrier.role==='GK')return null;
  const o=m.other(t),threats=[];
  for(const q of o.pl||[]){
   if(!q||q===carrier||q.off||q.role==='GK'||finite(q.stun,0)>0)continue;
   const qd=hyp(q.x-own[0],q.y-own[1]),d=hyp(q.x-carrier.x,q.y-carrier.y);
   // A receiver must be closer to the defending goal and within a plausible lane.
   if(qd>=defDist-1.4||d<4.5||d>21)continue;
   const central=1-Math.min(1,Math.abs(q.y-(typeof CY==='number'?CY:34))/34);
   const threat=(q.role==='FW'?2.2:q.role==='MF'?1.25:.35)+central*.75-d*.045+(defDist-qd)*.025;
   threats.push({q,d,threat});
  }
  threats.sort((a,b)=>b.threat-a.threat);
  for(const item of threats.slice(0,4)){
   const q=item.q;
   const target=[clamp(carrier.x+(q.x-carrier.x)*.52,2,(typeof L==='number'?L:105)-2),
    clamp(carrier.y+(q.y-carrier.y)*.52,3,(typeof W==='number'?W:68)-3)];
   let chosen=null,best=Infinity;
   for(const p of t.pl||[]){
    if(!eligible(m,t,p)||p===t.chaser||p===t.second)continue;
    const speed=clamp(finite(p.mse,finite(p.ms,6.5)),4,9.5);
    const eta=hyp(p.x-target[0],p.y-target[1])/speed;
    if(eta>2.35)continue;
    const score=eta+(p.role==='MF'?.04:0)+Math.max(0,38-finite(p.stam,100))*.002;
    if(score<best){best=score;chosen=p;}
   }
   if(chosen)return {p:chosen,target,carrier,receiver:q,until:finite(m.time,0)+.62};
  }
  return null;
 }
 function applyCover(m){
  if(m.phase!=='play'||m.restartKind||!m.ball||!m.ball.owner){for(const t of m.t||[])t._v80Screen=null;return;}
  const now=finite(m.time,0),carrier=m.ball.owner;
  for(const t of m.t||[]){
   if(t===carrier.team){t._v80Screen=null;continue;}
   let s=t._v80Screen;
   const valid=!!(s&&s.carrier===carrier&&now<=s.until&&eligible(m,t,s.p)&&s.p!==t.chaser&&s.p!==t.second);
   if(!valid){
    if(now<finite(t._v80Next,0)){t._v80Screen=null;continue;}
    t._v80Next=now+.28;s=makeScreen(m,t,carrier);t._v80Screen=s;
   }
   if(!s)continue;
   const p=s.p;
   if(!eligible(m,t,p)||p===t.chaser||p===t.second){t._v80Screen=null;continue;}
   p.des=null;p.tgt=s.target.slice();p.spd=clamp(finite(p.mse,finite(p.ms,6.5))*.86,4.2,8.8);
   p._v80CoverUntil=s.until;
  }
 }
 Match.prototype.think=function(dt){const out=oldThink.apply(this,arguments);try{applyCover(this);}catch(e){console.warn('V80 collective cover skipped',e);}return out;};
 window.__V80_APPLY_COVER=applyCover;
 window.__V80_PATCHED=true;
})();

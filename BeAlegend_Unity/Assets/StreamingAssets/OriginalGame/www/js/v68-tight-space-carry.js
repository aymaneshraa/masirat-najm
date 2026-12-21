/* Masirat Najm V68 — alternating running-foot contacts and tight-space carry touch.
   V67 remains responsible for the real contact pulse. This layer only annotates
   that pulse with the nearest defender/open side for a small visual shoe/ankle turn. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.dribble==='function'&&typeof window!=='undefined'&&
  window.V67_BUILD==='V67-DRIBBLE-TOUCH-DUEL'&&!!window.__V67_DRIBBLE_TOUCH_DUEL_PATCHED;
 window.V68_BUILD=ready?'V68-TIGHT-SPACE-CARRY':'V68-CORE-MISSING';
 window.__V68_TIGHT_SPACE_CARRY=!!ready;
 if(!ready){console.warn('V68 tight-space carry layer not attached; verify V67 and script order.');return;}
 if(window.__V68_TIGHT_SPACE_CARRY_PATCHED)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const originalDribble=Match.prototype.dribble;
 function nearestLane(match,p){
  const all=match&&Array.isArray(match.all)?match.all:[];
  let best=99,side=0,left=0,right=0;
  for(const q of all){
   if(!q||q===p||q.team===p.team||q.role==='GK'||q.off||q.slide>0||q.fallK||finite(q.stun,0)>.5)continue;
   const dx=finite(q.x,0)-finite(p.x,0),dy=finite(q.y,0)-finite(p.y,0),d=Math.hypot(dx,dy);
   if(d<.48||d>3.05)continue;
   const forward=(dx*finite(p.fx,1)+dy*finite(p.fy,0))/d;
   const lateral=(dx*-finite(p.fy,0)+dy*finite(p.fx,1))/d;
   if(forward<-.85||forward>3.0||Math.abs(lateral)>2.55)continue;
   if(lateral>.12)left++;else if(lateral<-.12)right++;
   if(d<best){best=d;side=Math.abs(lateral)>.10?Math.sign(lateral):0;}
  }
  if(best>=3.05)return null;
  // Escape away from the closest marker; if square-on, prefer the less crowded side.
  const escape=side? -side : (left<=right?1:-1);
  return {distance:best,escape,left,right};
 }
 Match.prototype.dribble=function(p,dt){
  if(!p)return originalDribble.apply(this,arguments);
  const before=finite(p._v67TouchSeq,0),result=originalDribble.apply(this,arguments),after=finite(p._v67TouchSeq,0);
  if(after>before){
   const sp=Math.hypot(finite(p.vx,0),finite(p.vy,0)),b=this.ball||{};
   const eligible=p.role!=='GK'&&b.owner===p&&!b.inHands&&finite(b.z,0)<.45&&!this.restartKind&&this.phase==='play'&&sp>1.25&&sp<7.1;
   const lane=eligible?nearestLane(this,p):null;
   if(lane){
    const st=p.st||{},dr=clamp((finite(st.drib,50)-35)/65,0,1),ag=clamp((finite(st.agi,50)-35)/65,0,1),bal=clamp((finite(st.bal,50)-35)/65,0,1);
    const quality=.48*dr+.34*ag+.18*bal,pressure=clamp((3.05-lane.distance)/2.25,0,1);
    p._v68TightTouch={t:finite(this.time,0),dur:clamp(.135+pressure*.045,.135,.18),
     foot:finite(p.touchSide,-1)>0?1:-1,escape:lane.escape,
     amp:clamp(.16+pressure*.14+quality*.07,.16,.37),quality,pressure,
     seq:after};
   }else p._v68TightTouch=null;
  }
  return result;
 };
 window.__V68_NEAREST_LANE=nearestLane;
 window.__V68_TIGHT_SPACE_CARRY_PATCHED=true;
})();

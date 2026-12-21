/* Masirat Najm V65 — visual upper-body feint on a sharp dribble turn.
   Depends on V64. The match solver, user input, and ball control remain untouched. */
(function(){
 'use strict';
 const ready=typeof window!=='undefined'&&window.V64_BUILD==='V64-DRIBBLE-PIVOT-FOOTWORK'&&!!window.__V64_DRIBBLE_PIVOT_FOOTWORK;
 window.V65_BUILD=ready?'V65-BODY-FEINT':'V65-CORE-MISSING';
 window.__V65_BODY_FEINT=!!ready;
 if(!ready){console.warn('V65 body feint not attached; verify V64 and script order.');return;}
 if(window.__V65_UPDATE_FEINT)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 function nearbyDefender(match,p){
  const all=match&&Array.isArray(match.all)?match.all:[];
  let best=99;
  for(const q of all){
   if(!q||q===p||q.team===p.team||q.role==='GK'||q.off||q.fallK||q.stun>.45)continue;
   const dx=finite(q.x,0)-finite(p.x,0),dy=finite(q.y,0)-finite(p.y,0),d=Math.hypot(dx,dy);
   if(d<.62||d>4.35)continue;
   const forward=dx*finite(p.fx,1)+dy*finite(p.fy,0);
   const lateral=Math.abs(dx*finite(p.fy,0)-dy*finite(p.fx,1));
   if(forward< -1.65||forward>4.7||lateral>3.45)continue;
   if(d<best)best=d;
  }
  return best<4.35?clamp((4.55-best)/3.8,.12,1):0;
 }
 window.__V65_UPDATE_FEINT=function(p,match,t,sp,own,gk,slide,dive,act){
  if(!p||!match)return null;
  const tn=finite(t,0),vx=finite(p.vx,0),vy=finite(p.vy,0),ang=Math.atan2(vy,vx);
  const prev=p._v65Prev,dt=prev==null?0:Math.min(.12,Math.max(0,tn-prev.t));
  const sameOwner=p._v65Own===!!own;
  let turnRate=0;
  if(prev&&sameOwner&&dt>.001&&dt<.12&&sp>2.15&&prev.sp>1.8){
   const da=Math.atan2(Math.sin(ang-prev.a),Math.cos(ang-prev.a));turnRate=da/dt;
  }
  if(!sameOwner)p._v65FeintState=null;
  p._v65Own=!!own;p._v65Prev={a:ang,t:tn,sp:finite(sp,0)};
  const ball=match.ball||{};
  const eligible=!!own&&!gk&&!ball.inHands&&!match.restartKind&&match.phase==='play'&&finite(ball.z,0)<.48&&
   sp>2.15&&finite(p.stun,0)<.18&&!slide&&!dive&&!(p.jumpT>0)&&!act&&
   !(p.windT>0||p.kickT>0)&&!p.fallK&&(p._aw||0)<.08;
  const threat=eligible?nearbyDefender(match,p):0;
  const rate=Math.abs(turnRate),fast=eligible&&threat>.08&&rate>1.9&&rate<9.8;
  const fs=p._v65FeintState||(p._v65FeintState={fast:false,last:-99,event:null});
  if(fast&&!fs.fast&&tn-fs.last>.27){
   const st=p.st||{},ag=clamp((finite(st.agi,50)-35)/65,0,1),dr=clamp((finite(st.drib,50)-35)/65,0,1);
   const speedW=clamp((sp-1.95)/3.0,0,1),turnW=clamp((rate-1.65)/4.65,0,1);
   const amp=clamp(speedW*turnW*(.48+.52*(.5*ag+.5*dr))*(.38+.62*threat),0,.82);
   if(amp>.065){fs.event={t:tn,dur:.31,dir:turnRate>0?1:-1,amp};fs.last=tn;}
  }
  if(!eligible||rate<1.30||threat<=.08)fs.fast=false;else if(fast)fs.fast=true;
  if(!eligible)fs.event=null;
  if(fs.event&&tn-fs.event.t>=fs.event.dur)fs.event=null;
  return fs.event;
 };
 window.__V65_FEINT_POSE=function(event,t){
  if(!event||!Number.isFinite(t))return null;
  const e=t-event.t;if(e<0||e>=event.dur)return null;
  const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
  const fake=e<.13?Math.sin(Math.PI*cap(e/.13,0,1)):0;
  const follow=e>.055&&e<.31?Math.sin(Math.PI*cap((e-.055)/.255,0,1)):0;
  return {
   lean:event.amp*(-fake*.135+follow*.060),
   twist:event.amp*(-fake*.155+follow*.082),
   dir:event.dir
  };
 };
})();

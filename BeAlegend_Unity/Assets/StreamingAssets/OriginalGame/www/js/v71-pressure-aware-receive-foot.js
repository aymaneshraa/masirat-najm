/* Masirat Najm V71 — pressure-aware receiving foot.
   Chooses the safer foot for a grounded first touch from the incoming-ball side
   and the nearest lateral defender. The event is visual-only: it never changes
   possession, player/ball velocity, first-touch quality, or control input. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.firstTouch==='function'&&typeof window!=='undefined'&&
  window.__V70_RECEPTION_TURN_PATCHED===true&&window.__V70_RECEPTION_TURN===true;
 window.V71_BUILD=ready?'V71-PRESSURE-AWARE-RECEIVE-FOOT':'V71-CORE-MISSING';
 window.__V71_RECEIVING_FOOT=!!ready;
 if(!ready){console.warn('V71 receiving-foot layer not attached; verify V70 and script order.');return;}
 if(window.__V71_RECEIVING_FOOT_PATCHED)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 const previousFirstTouch=Match.prototype.firstTouch;

 function nearestPressure(match,p){
  const team=match&&typeof match.other==='function'?match.other(p.team):null;
  let best=null,bestD=99;
  for(const q of team&&team.pl||[]){
   if(!q||q.off||q.role==='GK'||!Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
   const d=hyp(q.x-p.x,q.y-p.y);
   if(d<bestD){best=q;bestD=d;}
  }
  return {player:best,d:bestD};
 }
 function clearState(p){if(p)p._v71ReceiveFoot=null;}
 Match.prototype.firstTouch=function(p,wasT){
  clearState(p);
  const b=this&&this.ball;
  const pre={
   x:p?finite(p.x,0):0,y:p?finite(p.y,0):0,
   fx:p?finite(p.fx,1):1,fy:p?finite(p.fy,0):0,
   bvx:finite(b&&b.vx,0),bvy:finite(b&&b.vy,0),z:finite(b&&b.z,0),
   inHands:!!(b&&b.inHands)
  };
  const result=previousFirstTouch.apply(this,arguments);
  try{
   if(!p||!b||this.phase!=='play'||this.restartKind||this.pen||
      p.role==='GK'||b.owner!==p||b.inHands||pre.inHands||pre.z>.25||
      !Number.isFinite(p.rcvA)||p.rcvA<=0||
      !['rcvRun','rcvInside','rcvSole','skFirstTouch','recv'].includes(p.rcvK)||
      p.slide>0||p.stun>.35||p.jumpT>0||p.diveT>0||p.windT>0||p.kickT>0||p.skT>0||p.spinT>0)return result;

   const incoming=hyp(pre.bvx,pre.bvy);
   if(incoming<1.25||incoming>22)return result;
   const pressure=nearestPressure(this,p),def=pressure.player,dist=pressure.d;
   if(!def||dist<.82||dist>4.25)return result;

   const fl=hyp(pre.fx,pre.fy)||1,fx=pre.fx/fl,fy=pre.fy/fl;
   const dx=finite(def.x,pre.x)-pre.x,dy=finite(def.y,pre.y)-pre.y;
   const inv=1/(dist||1),nx=dx*inv,ny=dy*inv;
   const front=fx*nx+fy*ny;
   const pressureSide=fx*ny-fy*nx;
   // Ignore pressure arriving clearly from behind or directly along the player's spine.
   if(front<-.68||Math.abs(pressureSide)<.105&&front<.25)return result;

   // The pass source is opposite the incoming velocity. Prefer its side unless
   // that is also the defender's side; in that case receive with the far foot.
   const sx=-pre.bvx/incoming,sy=-pre.bvy/incoming;
   const sourceCross=fx*sy-fy*sx;
   const sourceSide=Math.abs(sourceCross)>.13?Math.sign(sourceCross):0;
   const defSide=Math.abs(pressureSide)>.105?Math.sign(pressureSide):0;
   const dominant=p.lefty?1:-1; // +1 = left foot, -1 = right foot
   let foot=sourceSide||dominant;
   if(defSide&&(!sourceSide||sourceSide===defSide))foot=-defSide;
   if(!foot)foot=dominant;

   const st=p.st||{};
   const dr=clamp((finite(st.drib,55)-35)/62,0,1);
   const ag=clamp((finite(st.agi,55)-35)/62,0,1);
   const bal=clamp((finite(st.bal,55)-35)/62,0,1);
   const wf=clamp((finite(st.wf,3)-1)/4,0,1);
   const weakFoot=foot!==dominant;
   const weakFactor=weakFoot?.70+.30*wf:1;
   const quality=.42*dr+.30*ag+.28*bal;
   const pressureK=clamp((4.25-dist)/3.15,0,1);
   const sourceLean=clamp(Math.abs(sourceCross),0,1);
   const amp=clamp((.17+.16*pressureK+.13*quality+.045*sourceLean)*weakFactor,.16,.48);
   const duration=clamp(.27+.075*pressureK+.045*(incoming/22),.27,.40);
   const now=finite(this.time,0);
   p._v71ReceiveFoot={
    t:now,dur:duration,foot,amp,pressureD:dist,front,
    pressureSide:defSide||Math.sign(pressureSide||1),sourceSide,
    weakFoot,weakFootRating:finite(st.wf,3),
    source: this.human&&this.human.ctrl===p&&!this.human.auto?'human':'ai',
    receiveClip:p.rcvK,turn180:!!p._v70ReceptionTurn
   };
  }catch(e){console.warn('V71 receiving-foot selection skipped',e);}
  return result;
 };
 window.__V71_RECEIVING_FOOT_PATCHED=true;
 window.__V71_SELECT_RECEIVE_FOOT=(p,ball,def)=>{
  if(!p||!ball||!def)return null;
  const fx=finite(p.fx,1),fy=finite(p.fy,0),fl=hyp(fx,fy)||1;
  const d=hyp(def.x-p.x,def.y-p.y)||1;
  const dc=(fx*(def.y-p.y)-fy*(def.x-p.x))/d;
  const incoming=hyp(ball.vx,ball.vy)||1;
  const sc=(fx*(-ball.vy/incoming)-fy*(-ball.vx/incoming));
  const sourceSide=Math.abs(sc)>.13?Math.sign(sc):0;
  const defSide=Math.abs(dc)>.105?Math.sign(dc):0;
  const dominant=p.lefty?1:-1;
  return defSide&&(!sourceSide||sourceSide===defSide)?-defSide:(sourceSide||dominant);
 };
})();

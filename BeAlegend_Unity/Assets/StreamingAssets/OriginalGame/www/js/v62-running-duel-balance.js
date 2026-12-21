/* Masirat Najm V62 — balanced shoulder contests while sprint-dribbling.
   Adds a small, temporary stability adjustment only when the carrier is
   moving forward at pace, the ball is in the stride lane, and the defender
   is running alongside in a genuine side contest. It leaves V61's far-side
   shielding, rear/head-on rules, foul checks, and ball physics untouched. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.shoulder==='function'&&
  window.V61_BUILD==='V61-SHOULDER-SHIELDING'&&!!window.__V61_SHOULDER_SHIELDING;
 window.V62_BUILD=ready?'V62-RUNNING-DUEL-BALANCE':'V62-CORE-MISSING';
 if(!ready){console.warn('V62 running duel balance not attached; verify V61 and script order.');return;}
 if(window.__V62_RUNNING_DUEL_BALANCE)return;
 const previousShoulder=Match.prototype.shoulder;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);

 function runningContext(match,ch,own,cv){
  const ball=match&&match.ball;
  if(!ball||!ch||!own||ball.owner!==own||ball.inHands||own.role==='GK'||
     match.phase!=='play'||match.restartKind||match.pen||finite(ball.z,0)>.48||
     finite(own.stun,0)>.02||finite(own.slide,0)>0||finite(ch.stun,0)>.02||finite(ch.slide,0)>0)return null;
  const dx=finite(ch.x,0)-finite(own.x,0),dy=finite(ch.y,0)-finite(own.y,0),d=hyp(dx,dy);
  if(d<.12||d>1.05)return null;
  const nx=dx/d,ny=dy/d,cs=nx*finite(own.fx,1)+ny*finite(own.fy,0);
  // Side-running contest only; front blocks and rear contact stay with core rules.
  if(cs<-.20||cs>.42)return null;
  const ox=finite(own.vx,0),oy=finite(own.vy,0),cx=finite(ch.vx,0),cy=finite(ch.vy,0);
  const ownSpeed=hyp(ox,oy),chSpeed=hyp(cx,cy);
  if(ownSpeed<2.05||chSpeed<1.05)return null;
  const forwardSpeed=ox*finite(own.fx,1)+oy*finite(own.fy,0);
  const alignment=forwardSpeed/(ownSpeed||1);
  if(forwardSpeed<1.72||alignment<.76)return null;
  const parallel=(ox*cx+oy*cy)/(ownSpeed*chSpeed||1);
  if(parallel<.20)return null;
  const impact=finite(cv,0);
  // High-impact contacts continue to use the untouched foul/impact path.
  if(impact<-.05||impact>3.45)return null;
  const bx=finite(ball.x,0)-finite(own.x,0),by=finite(ball.y,0)-finite(own.y,0),bd=hyp(bx,by);
  if(bd<.22||bd>1.16)return null;
  const forwardBall=bx*finite(own.fx,1)+by*finite(own.fy,0);
  const lateralBall=Math.abs(bx*(-finite(own.fy,0))+by*finite(own.fx,1));
  if(forwardBall<.16||forwardBall>1.10||lateralBall>.62)return null;
  // Do not stack V62 with V61's separate far-side shielding case.
  const awayDot=bx*nx+by*ny;
  if(awayDot<=-.075)return null;
  const st=own.st||{};
  const balance=clamp((finite(st.bal,50)-42)/58,0,1);
  const agility=clamp((finite(st.agi,50)-42)/58,0,1);
  const dribble=clamp((finite(st.drib,50)-42)/58,0,1);
  const skill=.42*balance+.33*agility+.25*dribble;
  const stamina=clamp(finite(own.stam,65)/82,.30,1);
  const run=clamp((forwardSpeed-1.72)/2.75,0,1);
  const parallelFactor=clamp((parallel-.12)/.82,0,1);
  const contact=clamp((1.08-d)/.78,0,1);
  const stride=clamp((1.18-bd)/.88,0,1)*clamp(1-lateralBall/.78,.18,1);
  const intensity=clamp(run*(.38+.62*skill)*(.55+.45*stamina)*(.48+.52*parallelFactor)*contact*stride,0,1);
  if(intensity<.035)return null;
  return {
   intensity,
   // Small temporary values: a running carrier absorbs a shoulder better,
   // but a defender can still win a clean challenge. No change to foul odds.
   bal:1.5+5.8*intensity,
   str:.35+1.55*intensity
  };
 }

 Match.prototype.shoulder=function(ch,own,cv){
  const ctx=runningContext(this,ch,own,cv);
  if(!ctx)return previousShoulder.apply(this,arguments);
  const st=own.st||{},oldBal=finite(st.bal,50),oldStr=finite(st.str,50);
  let result;
  try{
   st.bal=oldBal+ctx.bal;
   st.str=oldStr+ctx.str;
   result=previousShoulder.apply(this,arguments);
  }finally{
   st.bal=oldBal;
   st.str=oldStr;
  }
  // Slight reinforcement of the existing brace animation only; no positional
  // correction, speed change, or new animation state is introduced.
  if(result!=='won'&&result!=='foul'&&own.shC&&Number.isFinite(own.shC.k)){
   own.shC.k=Math.min(1,own.shC.k+.035*ctx.intensity);
  }
  return result;
 };
 window.__V62_RUNNING_DUEL_BALANCE=true;
})();

/* Masirat Najm V46 — temporary defensive tracking for dangerous ground through balls.
   Adds a small off-ball marking assignment only while a forward ground pass is travelling
   to a receiver who has moved beyond the defensive line. Core pass/possession/offside physics stay unchanged. */
(function(){
 'use strict';
 const canPatch=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.think==='function'&&window.V45_BUILD==='V45-AERIAL-CROSS-RECEIVER-MARKING';
 window.V46_BUILD=canPatch?'V46-GROUND-THROUGH-BALL-MARKING':'V46-CORE-MISSING';
 if(!canPatch){console.warn('V46 through-ball marking layer not attached; check V45 and core cache.');return;}
 const originalThink=Match.prototype.think;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 function clearOwnMark(team){team._v46ThroughMark=null;}
 function validCandidate(p,team,match){
  const h=match.human;
  return !!p&&p.team===team&&(p.role==='DF'||p.role==='MF')&&!p.off&&p.stun<=0&&p.slide<=0&&p.upT<=0&&p.enterT<=0&&p.stam>18&&
   p!==team.chaser&&p!==team.second&&!(team.cut&&team.cut.p===p)&&!(team.mk instanceof Map&&team.mk.has(p))&&
   !(h&&(p===h.ctrl||p===h.p2));
 }
 Match.prototype.think=function(dt){
  originalThink.call(this,dt);
  const b=this.ball;
  if(!b)return;
  for(const team of this.t){
   const target=b.target,passer=b.passFrom||b.passer,opponent=target&&target.team;
   const active=this.phase==='play'&&!this.restartKind&&!b.owner&&!b.cross&&!b.shot&&
    b.z<.72&&Math.abs(finite(b.vz,0))<1.7&&!!target&&target.role!=='GK'&&!target.off&&
    !!passer&&passer.team===opponent&&opponent!==team&&b.last&&b.last.team===opponent&&
    this.time-finite(b.passT,-99)>=0&&this.time-finite(b.passT,-99)<2.2;
   if(!active){clearOwnMark(team);continue;}

   const goal=this.ownG(team),gx=goal[0]-target.x,gy=goal[1]-target.y,goalDist=hyp(gx,gy)||1;
   const forwardRun=(target.x-passer.x)*opponent.dir;
   const passVelocityForward=finite(b.vx,0)*opponent.dir;
   const dangerZone=goalDist<39&&Math.abs(target.y-(typeof CY==='number'?CY:34))<30.5;
   // Only track a genuine forward pass into a threatening lane, not ordinary sideways circulation.
   if(!dangerZone||forwardRun<5.5||passVelocityForward<2.5){clearOwnMark(team);continue;}

   const lineBreak=team.pl.some(p=>p.role==='DF'&&!p.off&&((p.x-target.x)*team.dir)>1.8&&hyp(p.x-target.x,p.y-target.y)<23);
   if(!lineBreak){clearOwnMark(team);continue;}

   // If the base defensive system already assigned a marker to this receiver, leave it alone.
   if(team.mk instanceof Map){let already=false;for(const [p,q] of team.mk){if(q===target&&p.role!=='GK'&&!p.off){already=true;break;}}if(already){clearOwnMark(team);continue;}}

   let marker=null;
   const previous=team._v46ThroughMark;
   if(previous&&previous.target===target&&previous.passT===b.passT&&validCandidate(previous.player,team,this)&&hyp(previous.player.x-target.x,previous.player.y-target.y)<21){marker=previous.player;}
   if(!marker){
    const candidates=team.pl.filter(p=>validCandidate(p,team,this));
    candidates.sort((a,z)=>{
     const da=hyp(a.x-target.x,a.y-target.y),dz=hyp(z.x-target.x,z.y-target.y);
     const aGoalSide=((a.x-target.x)*team.dir)<-.4,zGoalSide=((z.x-target.x)*team.dir)<-.4;
     return da+(a.role==='DF'?-1.0:0)+(aGoalSide?-1.6:0)-(a.stam/100)*.25-
      (dz+(z.role==='DF'?-1.0:0)+(zGoalSide?-1.6:0)-(z.stam/100)*.25);
    });
    marker=candidates[0]||null;
   }
   if(!marker){clearOwnMark(team);continue;}

   const ux=gx/goalDist,uy=gy/goalDist;
   const tx=clamp(target.x+finite(target.vx,0)*.20+ux*.92,2, (typeof L==='number'?L:105)-2);
   const ty=clamp(target.y+finite(target.vy,0)*.20+uy*.92,2.5,(typeof W==='number'?W:68)-2.5);
   team._v46ThroughMark={player:marker,target,passT:b.passT};
   // A controlled, goal-side shadow — no tackle, no slide and no change to the ball itself.
   this.go(marker,[tx,ty],.92);
  }
 };
 window.__V46_THROUGH_MARKING=true;
})();

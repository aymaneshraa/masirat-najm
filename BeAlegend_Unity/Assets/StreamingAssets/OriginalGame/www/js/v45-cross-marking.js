/* Masirat Najm V45 — smarter defensive marking on airborne crosses.
   Keeps the base match physics and possession rules unchanged. */
(function(){
 'use strict';
 const canPatch=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.think==='function'&&window.V44_BUILD==='V44-PRESSURE-AWARE-FIRST-TOUCH';
 window.V45_BUILD=canPatch?'V45-AERIAL-CROSS-RECEIVER-MARKING':'V45-CORE-MISSING';
 if(!canPatch){console.warn('V45 cross-marking layer not attached; check V44 and core cache.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp0=(x,y)=>Math.hypot(x,y);
 function removeOwnMark(team){
  const s=team._v45CrossMark;
  if(!s)return;
  if(team.mk instanceof Map&&team.mk.get(s.p)===s.q)team.mk.delete(s.p);
  team._v45CrossMark=null;
 }
 Match.prototype.think=function(dt){
  originalThink.call(this,dt);
  const b=this.ball;
  for(const team of this.t){
   const target=b&&b.target;
   const active=this.phase==='play'&&!this.restartKind&&!!b&&!b.owner&&!!b.cross&&!!target&&
    target.team!==team&&b.last&&b.last.team===target.team&&!target.off&&target.role!=='GK';
   if(!active){removeOwnMark(team);continue;}
   const goal=this.ownG(team);
   const gx=goal[0]-target.x,gy=goal[1]-target.y,gd=hyp0(gx,gy)||1;
   const fromBall=hyp0(b.x-goal[0],b.y-goal[1]);
   // Crosses into the final defensive third only; avoid pulling defenders out for harmless wide balls.
   if(gd>34||Math.abs(target.y-(typeof CY==='number'?CY:34))>33||fromBall>58){removeOwnMark(team);continue;}
   let map=team.mk instanceof Map?team.mk:new Map();
   if(!(team.mk instanceof Map))team.mk=map;
   let marker=null;
   const previous=team._v45CrossMark;
   if(previous&&previous.q===target&&previous.passT===b.passT&&map.get(previous.p)===target)marker=previous.p;
   if(!marker){
    for(const [p,q] of map){if(q===target&&p.role!=='GK'&&!p.off&&p.stun<=0){marker=p;break;}}
   }
   const human=this.human;
   const eligible=team.pl.filter(p=>p.role!=='GK'&&p.role!=='FW'&&!p.off&&p.stun<=0&&p.slide<=0&&p.upT<=0&&
    p!==team.chaser&&p!==team.second&&!(team.cut&&team.cut.p===p)&&
    !(human&&(p===human.ctrl||p===human.p2)));
   if(!marker){
    const free=eligible.filter(p=>!map.has(p));
    free.sort((a,z)=>hyp0(a.x-target.x,a.y-target.y)-hyp0(z.x-target.x,z.y-target.y));
    marker=free[0]||null;
   }
   if(!marker){removeOwnMark(team);continue;}
   map.set(marker,target);
   team._v45CrossMark={p:marker,q:target,passT:b.passT};
   // Stay slightly goal-side of the receiver, with a small ball-side bias to contest the flight.
   const ux=gx/gd,uy=gy/gd;
   const bx=finite(b.x,target.x)-target.x,by=finite(b.y,target.y)-target.y,bd=hyp0(bx,by)||1;
   const px=target.x+finite(target.vx,0)*.18+ux*1.05+(bx/bd)*.12;
   const py=target.y+finite(target.vy,0)*.18+uy*1.05+(by/bd)*.12;
   const tx=Math.max(2,Math.min((typeof L==='number'?L:105)-2,px));
   const ty=Math.max(2.5,Math.min((typeof W==='number'?W:68)-2.5,py));
   this.go(marker,[tx,ty],.96);
  }
 };
})();

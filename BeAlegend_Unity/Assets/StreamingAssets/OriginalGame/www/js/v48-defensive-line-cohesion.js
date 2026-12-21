/* Masirat Najm V48 — compact, synchronized defensive-line shifting.
   Adds a small shared lateral/depth correction to available back-line defenders
   while the opponent builds an attack. Existing press, marking, cut, keeper,
   offside, tackle, possession and ball systems keep priority. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.think==='function'&&
   window.V47_BUILD==='V47-CENTRAL-LANE-SCREEN'&&!!window.__V47_LANE_SCREEN;
 window.V48_BUILD=ready?'V48-DEFENSIVE-LINE-COHESION':'V48-CORE-MISSING';
 if(!ready){console.warn('V48 defensive-line layer not attached; verify V47 and script order.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function median(values){
  if(!values.length)return 0;
  const a=values.slice().sort((x,y)=>x-y),m=a.length>>1;
  return a.length%2?a[m]:(a[m-1]+a[m])*.5;
 }
 function clear(team){team._v48LineCohesion=null;}
 function assignedElsewhere(p,team,match){
  const h=match.human;
  return p===team.chaser||p===team.second||
   !!(team.cut&&team.cut.p===p)||!!(team.run&&team.run.p===p)||!!(team.third&&team.third.p===p)||
   !!(team.mk instanceof Map&&team.mk.has(p))||
   !!(team._v45CrossMark&&team._v45CrossMark.p===p)||
   !!(team._v46ThroughMark&&team._v46ThroughMark.player===p)||
   !!(team._v47LaneScreen&&team._v47LaneScreen.player===p)||
   !!(h&&(p===h.ctrl||p===h.p2));
 }
 function eligible(p,team,match){
  return !!p&&p.team===team&&p.role==='DF'&&!p.off&&finite(p.stun,0)<=0&&finite(p.slide,0)<=0&&
   finite(p.upT,0)<=0&&finite(p.enterT,0)<=0&&finite(p.stam,0)>18&&!p.spT&&!p.wallP&&
   !assignedElsewhere(p,team,match);
 }
 Match.prototype.think=function(dt){
  originalThink.call(this,dt);
  const b=this.ball;
  if(!b){for(const t of this.t)clear(t);return;}
  for(const team of this.t){
   const carrier=b.owner;
   const opponentControl=!!carrier&&carrier.team!==team&&carrier.role!=='GK';
   const opponentPassFlight=!carrier&&!b.shot&&!b.inHands&&!!b.last&&b.last.team!==team&&
    !!b.target&&b.target.team!==team&&!b.target.off&&
    this.time-finite(b.passT,-99)>=0&&this.time-finite(b.passT,-99)<2.4;
   const active=this.phase==='play'&&!this.restartKind&&!b.shot&&!b.inHands&&(opponentControl||opponentPassFlight);
   if(!active){clear(team);continue;}

   const ballOwnX=team.dir===1?b.x:(typeof L==='number'?L:105)-b.x;
   // The compact line layer is only useful once the opponent has entered our half.
   if(ballOwnX>76){clear(team);continue;}
   const ballOwnY=team.dir===1?b.y:(typeof W==='number'?W:68)-b.y;
   const members=team.pl.filter(p=>eligible(p,team,this));
   if(members.length<2){clear(team);continue;}

   const rows=[];
   for(const p of members){
    const base=this.shape(p,false);
    if(!base||!Number.isFinite(base[0])||!Number.isFinite(base[1]))continue;
    rows.push({p,x:team.dir===1?base[0]:(typeof L==='number'?L:105)-base[0],
      y:team.dir===1?base[1]:(typeof W==='number'?W:68)-base[1]});
   }
   if(rows.length<2){clear(team);continue;}

   // Preserve the formation's natural stagger, but reduce excessive depth gaps
   // so the back four step and drop together rather than leaving one isolated.
   const centerDepth=median(rows.map(r=>r.x));
   const threatDrop=clamp((24-ballOwnX)*.035,0,.78);
   // Shape() already shades toward the ball. This adds a modest shared shift so
   // the whole line slides together without dragging the far-side fullback too far.
   const sharedY=clamp((ballOwnY-(typeof CY==='number'?CY:34))*.075,-1.35,1.35);
   const assignments=[];
   for(const r of rows){
    const ownX=clamp(centerDepth+(r.x-centerDepth)*.82-threatDrop,6,90);
    const ownY=clamp((typeof CY==='number'?CY:34)+(r.y-(typeof CY==='number'?CY:34))*.975+sharedY,
      2.7,(typeof W==='number'?W:68)-2.7);
    const world=team.dir===1?[ownX,ownY]:[(typeof L==='number'?L:105)-ownX,(typeof W==='number'?W:68)-ownY];
    this.goS(r.p,world,.92);
    assignments.push({player:r.p,x:world[0],y:world[1]});
   }
   team._v48LineCohesion={players:assignments.map(a=>a.player),targets:assignments.map(a=>[a.x,a.y]),depth:centerDepth,shift:sharedY};
  }
 };
 window.__V48_LINE_COHESION=true;
})();

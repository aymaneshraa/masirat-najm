/* Masirat Najm V51 — adds one far-side passing option to V50's short counterattack window.
   It is deliberately a third option only: V50's outlet and runner remain untouched.
   No changes to player control, offside rules, passing, ball physics, or match persistence. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.think==='function'&&typeof Match.prototype.goS==='function'&&
   window.V50_BUILD==='V50-QUICK-COUNTERATTACK-TRANSITION'&&!!window.__V50_COUNTERATTACK_TRANSITION;
 window.V51_BUILD=ready?'V51-WIDE-COUNTERATTACK-SUPPORT':'V51-CORE-MISSING';
 if(!ready){console.warn('V51 wide counterattack support not attached; verify V50 and script order.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const L0=()=>typeof L==='number'?L:105;
 const W0=()=>typeof W==='number'?W:68;
 const CY0=()=>typeof CY==='number'?CY:34;
 function ownPos(team,p){return team.dir===1?[p.x,p.y]:[L0()-p.x,W0()-p.y];}
 function worldPos(team,x,y){return team.dir===1?[x,y]:[L0()-x,W0()-y];}
 function humanOwns(match,p){const h=match.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function reserved(match,team,p,state,carrier){
  if(!p||p===carrier||p.off||p.role==='GK'||finite(p.stun,0)>0||finite(p.slide,0)>0||
     finite(p.upT,0)>0||finite(p.enterT,0)>0||finite(p.stam,100)<24||p.pend||p.wallP||p.spT||
     humanOwns(match,p))return true;
  if(state.outlet&&state.outlet.player===p||state.runner&&state.runner.player===p)return true;
  if(team.chaser===p||team.second===p||team.air===p||team.xrun===p)return true;
  if(team.run&&team.run.p===p||team.third&&team.third.p===p||team.cut&&team.cut.p===p)return true;
  if(team.mk instanceof Map&&team.mk.has(p))return true;
  if(team._v45CrossMark&&team._v45CrossMark.p===p)return true;
  if(team._v46ThroughMark&&team._v46ThroughMark.player===p)return true;
  if(team._v47LaneScreen&&team._v47LaneScreen.player===p)return true;
  if(team._v48LineCohesion&&Array.isArray(team._v48LineCohesion.players)&&team._v48LineCohesion.players.includes(p))return true;
  return false;
 }
 function nearestOpponent(match,team,x,y){
  let best=99;const opp=match.other(team);
  for(const q of (opp&&opp.pl)||[]){
   if(!q||q.off||q.role==='GK')continue;
   const d=hyp(q.x-x,q.y-y);if(d<best)best=d;
  }
  return best;
 }
 function pointSegmentDistance(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;
  const t=den?clamp(((px-ax)*dx+(py-ay)*dy)/den,0,1):0;
  return hyp(px-(ax+dx*t),py-(ay+dy*t));
 }
 function laneClearance(match,team,a,b){
  let best=99;const opp=match.other(team);
  for(const q of (opp&&opp.pl)||[]){
   if(!q||q.off||q.role==='GK')continue;
   best=Math.min(best,pointSegmentDistance(q.x,q.y,a[0],a[1],b[0],b[1]));
  }
  return best;
 }
 function chooseWide(match,team,state,carrier){
  const c=ownPos(team,carrier),line=typeof match.offLine==='function'?finite(match.offLine(team),L0()):L0();
  const tx=clamp(Math.min(c[0]+7.6,line-1.35),2,L0()-2);
  if(tx<c[0]+3.2)return null;
  const oldTargets=[];
  if(state.outlet&&state.outlet.world)oldTargets.push(state.outlet.world);
  if(state.runner&&state.runner.world)oldTargets.push(state.runner.world);
  // Candidate lanes are deliberately on opposite sides of the central channel.
  // The scorer then chooses the side least occupied by defenders and existing supports.
  const ys=[clamp(CY0()-13.2,4,W0()-4),clamp(CY0()+13.2,4,W0()-4),
            clamp(c[1]<CY0()?CY0()+18:CY0()-18,4,W0()-4)];
  const pool=(team.pl||[]).filter(p=>p!==carrier&&(p.role==='MF'||p.role==='FW')&&!reserved(match,team,p,state,carrier));
  let best=null,bestScore=1e9;
  for(const p of pool){
   for(const ty of ys){
    const world=worldPos(team,tx,ty),dist=hyp(p.x-world[0],p.y-world[1]);
    if(dist<2.2||dist>18.5)continue;
    let separation=99;
    for(const target of oldTargets)separation=Math.min(separation,hyp(world[0]-target[0],world[1]-target[1]));
    if(separation<6.2)continue;
    const space=nearestOpponent(match,team,world[0],world[1]);
    const lane=laneClearance(match,team,[carrier.x,carrier.y],world);
    if(lane<1.0)continue;
    const own=ownPos(team,p),sideFit=Math.abs(own[1]-ty);
    const roleBias=p.supRole==='wide'?-1.6:(p.role==='FW'?.25:0);
    const score=dist*.34+sideFit*.055-Math.min(space,14)*.38-Math.min(lane,8)*.22-
      Math.min(separation,14)*.12+roleBias;
    if(score<bestScore){bestScore=score;best={player:p,laneY:ty,world:[world[0],world[1]]};}
   }
  }
  return best;
 }
 function clearTeam(team){if(team)team._v51WideCounterSupport=null;}
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt);
  const state=this._v50Transition,b=this.ball,now=finite(this.time,0);
  if(!state){for(const t of this.t||[])clearTeam(t);return result;}
  const team=(this.t||[]).find(t=>t&&t.idx===state.team);
  const carrier=b&&b.owner;
  const valid=!!(team&&this.phase==='play'&&!this.restartKind&&b&&!b.shot&&!b.inHands&&
    carrier&&carrier.team===team&&carrier.role!=='GK'&&now<finite(state.until,-1));
  if(!valid){for(const t of this.t||[])if(!team||t!==team)clearTeam(t);clearTeam(team);return result;}
  if(state.wide&&state.wide.player===carrier){state.wide=null;state.wideConsumed=true;clearTeam(team);return result;}
  if(!state.wide&&!state.wideConsumed){state.wide=chooseWide(this,team,state,carrier);}
  const wide=state.wide;
  if(!wide||!wide.player){clearTeam(team);return result;}
  team._v51WideCounterSupport=wide;
  if(reserved(this,team,wide.player,state,carrier)){return result;}
  const c=ownPos(team,carrier),line=typeof this.offLine==='function'?finite(this.offLine(team),L0()):L0();
  const tx=clamp(Math.min(c[0]+7.6,line-1.35),2,L0()-2);
  if(tx<c[0]+3.2)return result;
  const target=worldPos(team,tx,wide.laneY);
  this.goS(wide.player,target,.91);
  wide.world=target;
  return result;
 };
 window.__V51_WIDE_COUNTERATTACK_SUPPORT=true;
})();

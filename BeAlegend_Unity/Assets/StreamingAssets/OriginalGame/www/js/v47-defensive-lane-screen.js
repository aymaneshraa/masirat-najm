/* Masirat Najm V47 — coordinated central passing-lane screen.
   Adds one temporary screen player between an opposing ball carrier and a dangerous central runner.
   It does not alter tackling, offside, ball physics, possession, or existing marking assignments. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.think==='function'&&
   window.V46_BUILD==='V46-GROUND-THROUGH-BALL-MARKING'&&!!window.__V46_THROUGH_MARKING;
 window.V47_BUILD=ready?'V47-CENTRAL-LANE-SCREEN':'V47-CORE-MISSING';
 if(!ready){console.warn('V47 lane-screen layer not attached; verify V46 and script order.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function clear(team){team._v47LaneScreen=null;}
 function alreadyAssigned(team,runner){
  if(team.mk instanceof Map){for(const [p,q] of team.mk)if(q===runner&&p&&p.role!=='GK'&&!p.off)return true;}
  const a=team._v45CrossMark,b=team._v46ThroughMark;
  return !!((a&&a.q===runner)||(b&&b.target===runner));
 }
 function eligible(p,team,match){
  const h=match.human;
  return !!p&&p.team===team&&(p.role==='MF'||p.role==='DF')&&!p.off&&p.stun<=0&&p.slide<=0&&p.upT<=0&&p.enterT<=0&&finite(p.stam,0)>20&&
   p!==team.chaser&&p!==team.second&&!(team.cut&&team.cut.p===p)&&!(team.mk instanceof Map&&team.mk.has(p))&&
   !(team._v45CrossMark&&team._v45CrossMark.p===p)&&!(team._v46ThroughMark&&team._v46ThroughMark.player===p)&&
   !(h&&(p===h.ctrl||p===h.p2));
 }
 function selectRunner(match,team,carrier,goal,carrierGoalDist){
  const opp=match.other(team),dir=finite(team.dir,1);let best=null,bestScore=1e9;
  for(const q of opp.pl){
   if(!q||q===carrier||q.role==='GK'||q.role==='DF'||q.off||q.stun>0||q.enterT>0||alreadyAssigned(team,q))continue;
   const qGoalDist=hyp(goal[0]-q.x,goal[1]-q.y);
   const forward=(carrier.x-q.x)*dir;
   const separation=hyp(carrier.x-q.x,carrier.y-q.y);
   if(qGoalDist>35||qGoalDist<5||qGoalDist>carrierGoalDist-3.5)continue;
   if(forward<5||forward>29||separation<8||separation>31)continue;
   if(Math.abs(q.y-(typeof CY==='number'?CY:34))>25||Math.abs(q.y-carrier.y)>17)continue;
   const centrality=Math.abs(q.y-(typeof CY==='number'?CY:34));
   const score=qGoalDist+separation*.22+centrality*.12-forward*.035;
   if(score<bestScore){bestScore=score;best=q;}
  }
  return best;
 }
 Match.prototype.think=function(dt){
  originalThink.call(this,dt);
  const b=this.ball;if(!b)return;
  for(const team of this.t){
   const carrier=b.owner;
   const active=this.phase==='play'&&!this.restartKind&&!!carrier&&carrier.team!==team&&!b.inHands&&!b.shot&&b.z<.7&&carrier.role!=='GK';
   if(!active){clear(team);continue;}
   const goal=this.ownG(team),carrierGoalDist=hyp(goal[0]-carrier.x,goal[1]-carrier.y);
   // Restrict to a central threat in the attacking build-up/final approach; avoid emergency box defence.
   if(carrierGoalDist<14||carrierGoalDist>45||Math.abs(carrier.y-(typeof CY==='number'?CY:34))>25){clear(team);continue;}
   const runner=selectRunner(this,team,carrier,goal,carrierGoalDist);
   if(!runner){clear(team);continue;}
   const dx=runner.x-carrier.x,dy=runner.y-carrier.y,dist=hyp(dx,dy)||1;
   // Screen just beyond the middle of the passing lane, slightly goal-side, not on the receiver's body.
   const ugx=(goal[0]-runner.x)/(hyp(goal[0]-runner.x,goal[1]-runner.y)||1);
   const ugy=(goal[1]-runner.y)/(hyp(goal[0]-runner.x,goal[1]-runner.y)||1);
   const tx=clamp(carrier.x+dx*.53+ugx*.42,2,(typeof L==='number'?L:105)-2);
   const ty=clamp(carrier.y+dy*.53+ugy*.42,2.5,(typeof W==='number'?W:68)-2.5);
   let marker=null;
   const prev=team._v47LaneScreen;
   if(prev&&prev.runner===runner&&prev.carrier===carrier&&eligible(prev.player,team,this)&&hyp(prev.player.x-tx,prev.player.y-ty)<20)marker=prev.player;
   const reassign=!marker;
   if(!marker){
    const candidates=team.pl.filter(p=>eligible(p,team,this));
    candidates.sort((a,z)=>{
     const ac=hyp(a.x-tx,a.y-ty)+(a.role==='DF'?1.7:0)-(finite(a.stam,0)/100)*.25;
     const zc=hyp(z.x-tx,z.y-ty)+(z.role==='DF'?1.7:0)-(finite(z.stam,0)/100)*.25;
     return ac-zc;
    });
    marker=candidates[0]||null;
   }
   if(!marker||hyp(marker.x-tx,marker.y-ty)>19){clear(team);continue;}
   team._v47LaneScreen={player:marker,runner,carrier};
   // Reset stale shape interpolation only on a new assignment; the player still moves normally toward the point.
   if(reassign)marker.sT=null;
   // This is a screen only: no tackle, slide, or automatic challenge is issued.
   this.goS(marker,[tx,ty],.88);
  }
 };
 window.__V47_LANE_SCREEN=true;
})();

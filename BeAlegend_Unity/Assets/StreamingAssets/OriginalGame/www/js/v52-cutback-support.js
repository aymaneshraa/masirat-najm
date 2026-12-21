/* Masirat Najm V52 — situational cutback pocket for an existing box support runner.
   Re-uses the core's box/box2 support assignment when a wide carrier reaches the final third.
   It does not add another runner or change passing, shooting, ball physics, offside, or control. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.think==='function'&&typeof Match.prototype.goS==='function'&&
   window.V51_BUILD==='V51-WIDE-COUNTERATTACK-SUPPORT'&&!!window.__V51_WIDE_COUNTERATTACK_SUPPORT;
 window.V52_BUILD=ready?'V52-CUTBACK-POCKET-SUPPORT':'V52-CORE-MISSING';
 if(!ready){console.warn('V52 cutback support not attached; verify V51 and script order.');return;}
 const originalThink=Match.prototype.think;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const L0=()=>typeof L==='number'?L:105;
 const W0=()=>typeof W==='number'?W:68;
 const CY0=()=>typeof CY==='number'?CY:W0()*.5;
 const copyPoint=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])?[p[0],p[1]]:null;
 const samePoint=(a,b,eps)=>!!(a&&b&&hyp(a[0]-b[0],a[1]-b[1])<=(eps||.12));
 function ownPos(team,p){return team.dir===1?[p.x,p.y]:[L0()-p.x,W0()-p.y];}
 function worldPos(team,x,y){return team.dir===1?[x,y]:[L0()-x,W0()-y];}
 function humanOwns(match,p){const h=match.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function reserved(match,team,p){
  if(!p||p.off||p.role==='GK'||finite(p.stun,0)>0||finite(p.slide,0)>0||
     finite(p.upT,0)>0||finite(p.enterT,0)>0||finite(p.stam,100)<22||
     p.pend||p.wallP||p.spT||humanOwns(match,p))return true;
  if(p===team.chaser||p===team.second||team.air===p||team.xrun===p||
     team.run&&team.run.p===p||team.third&&team.third.p===p||team.cut&&team.cut.p===p||
     team.mk instanceof Map&&team.mk.has(p))return true;
  const counter=team._v50CounterAttack;
  if(counter&&(counter.outlet&&counter.outlet.player===p||counter.runner&&counter.runner.player===p))return true;
  if(team._v51WideCounterSupport&&team._v51WideCounterSupport.player===p)return true;
  if(team._v45CrossMark&&team._v45CrossMark.p===p||
     team._v46ThroughMark&&team._v46ThroughMark.player===p||
     team._v47LaneScreen&&team._v47LaneScreen.player===p||
     team._v48LineCohesion&&Array.isArray(team._v48LineCohesion.players)&&team._v48LineCohesion.players.includes(p))return true;
  return false;
 }
 function nearestOpponent(match,team,x,y){
  let best=99;const opp=match.other(team);
  for(const q of (opp&&opp.pl)||[]){if(!q||q.off||q.role==='GK')continue;best=Math.min(best,hyp(q.x-x,q.y-y));}
  return best;
 }
 function laneClearance(match,team,a,b){
  let best=99;const opp=match.other(team);
  for(const q of (opp&&opp.pl)||[]){
   if(!q||q.off||q.role==='GK')continue;
   const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
   const t=den?clamp(((q.x-a[0])*dx+(q.y-a[1])*dy)/den,0,1):0;
   best=Math.min(best,hyp(q.x-(a[0]+dx*t),q.y-(a[1]+dy*t)));
  }
  return best;
 }
 function cutbackTarget(match,team,carrier,p){
  const c=ownPos(team,carrier),line=typeof match.offLine==='function'?finite(match.offLine(team),L0()):L0();
  // A wide attacker must be in the attacking third and close enough to a touchline to threaten a cutback.
  if(c[0]<76||c[0]>101||Math.abs(c[1]-CY0())<13.5)return null;
  // Before the byline, the support attacks the penalty-spot lane; near the byline it drops behind the ball.
  const rawX=c[0]>=89?c[0]-7.6:c[0]+6.8;
  const maxX=Math.min(94,line-1.25);
  if(maxX<81)return null;
  const tx=clamp(rawX,81,maxX);
  const ys=[CY0(),CY0()-4.8,CY0()+4.8,CY0()-8.2,CY0()+8.2];
  const others=(team.sup||[]).filter(q=>q&&q!==p&&q!==carrier&&copyPoint(q.supT));
  let best=null,bestScore=1e9;
  for(const ty0 of ys){
   const ty=clamp(ty0,14,W0()-14),world=worldPos(team,tx,ty);
   const dist=hyp(p.x-world[0],p.y-world[1]);
   if(dist<1.6||dist>23)continue;
   let separation=99;
   for(const q of others){const pt=copyPoint(q.supT);if(pt)separation=Math.min(separation,hyp(pt[0]-world[0],pt[1]-world[1]));}
   if(separation<5.2)continue;
   const space=nearestOpponent(match,team,world[0],world[1]);
   const lane=laneClearance(match,team,[carrier.x,carrier.y],world);
   if(space<2.6||lane<1.05)continue;
   const roleBias=p.supRole==='box2'?-1.5:0;
   const finishBias=-clamp(finite(p.st&&p.st.fin,60)-60,-20,35)*.025;
   const score=dist*.43-Math.min(space,13)*.43-Math.min(lane,8)*.25-
     Math.min(separation,12)*.12+roleBias+finishBias;
   if(score<bestScore){bestScore=score;best={world,own:[tx,ty],score};}
  }
  return best;
 }
 function release(team,match){
  const s=team&&team._v52CutbackSupport;
  if(s&&s.player){
   const p=s.player;
   // If the base tactic has not re-issued a new target, restore the support point it owned before V52.
   if(samePoint(p.supT,s.target,.35)){
    p.supT=copyPoint(s.baseTarget);
    if(p.supT)match.goS(p,p.supT,.92);
    else if(typeof match.shape==='function')match.goS(p,match.shape(p,true),.88);
   }
  }
  if(team)team._v52CutbackSupport=null;
 }
 function transitionActive(match,now){
  const s=match._v50Transition;
  return !!(s&&finite(s.until,-1)>now);
 }
 function chooseSupport(match,team,carrier){
  const pool=(team.sup||[]).filter(p=>p&&p!==carrier&&
    (p.supRole==='box2'||p.supRole==='box')&&(p.role==='MF'||p.role==='FW')&&
    !reserved(match,team,p)&&copyPoint(p.supT));
  if(!pool.length)return null;
  const previous=team._v52CutbackSupport;
  if(previous&&pool.includes(previous.player)){
   const target=cutbackTarget(match,team,carrier,previous.player);
   if(target)return {player:previous.player,target:target.world,own:target.own};
  }
  let best=null,bestScore=1e9;
  for(const p of pool){
   const target=cutbackTarget(match,team,carrier,p);if(!target)continue;
   const oldBias=previous&&previous.player===p?-1.8:0;
   const roleBias=p.supRole==='box2'?-1.25:0;
   const score=target.score+oldBias+roleBias;
   if(score<bestScore){bestScore=score;best={player:p,target:target.world,own:target.own};}
  }
  return best;
 }
 Match.prototype.think=function(dt){
  const result=originalThink.call(this,dt);
  const b=this.ball,now=finite(this.time,0),teams=this.t||[];
  if(this.phase!=='play'||this.restartKind||!b||b.shot||b.inHands||
     finite(b.z,0)>1.05||transitionActive(this,now)){
   for(const t of teams)release(t,this);
   return result;
  }
  const carrier=b.owner;
  for(const team of teams){
   if(!carrier||carrier.team!==team||carrier.role==='GK'||team._v51WideCounterSupport){release(team,this);continue;}
   const picked=chooseSupport(this,team,carrier);
   if(!picked){release(team,this);continue;}
   const prior=team._v52CutbackSupport;
   if(prior&&prior.player!==picked.player)release(team,this);
   const p=picked.player,prev=team._v52CutbackSupport;
   let baseTarget=prev&&prev.player===p?copyPoint(prev.baseTarget):copyPoint(p.supT);
   // Core tactics refresh every 0.3 s. Detect a fresh base target and retain it for clean release.
   if(prev&&prev.player===p&&!samePoint(p.supT,prev.target,.35)&&p.supT)baseTarget=copyPoint(p.supT);
   p.supT=[picked.target[0],picked.target[1]];
   this.goS(p,p.supT,.96);
   team._v52CutbackSupport={player:p,target:[p.supT[0],p.supT[1]],baseTarget,carrier,
     time:now,role:p.supRole,own:picked.own};
  }
  return result;
 };
 window.__V52_CUTBACK_POCKET_SUPPORT=true;
})();

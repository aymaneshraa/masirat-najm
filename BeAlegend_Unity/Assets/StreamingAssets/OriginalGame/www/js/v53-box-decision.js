/* Masirat Najm V53 — situational shot-or-pass choice in the penalty area.
   Only intervenes in ordinary AI carrier decisions: pass when a teammate has a
   clearly superior, legal close-range chance; shoot when the carrier has a clear
   high-quality chance and the requested receiver is not in a better position.
   Human control, scripted runs, set pieces, long balls, keepers, physics and
   the core shot/pass implementations remain untouched. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.carrierAI==='function'&&typeof Match.prototype.bestPass==='function'&&
   typeof Match.prototype.shoot==='function'&&typeof Match.prototype.pass==='function'&&
   window.V52_BUILD==='V52-CUTBACK-POCKET-SUPPORT'&&!!window.__V52_CUTBACK_POCKET_SUPPORT;
 window.V53_BUILD=ready?'V53-BOX-SHOT-PASS-DECISION':'V53-CORE-MISSING';
 if(!ready){console.warn('V53 box decision not attached; verify V52 and script order.');return;}
 const originalCarrierAI=Match.prototype.carrierAI;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;
 const midY=()=>typeof CY==='number'?CY:fieldW()*.5;
 const goalHalf=()=>typeof GW==='number'?GW*.5:3.66;
 function ownX(team,x){return team.dir===1?x:fieldL()-x;}
 function ownY(team,y){return team.dir===1?y:fieldW()-y;}
 function humanControlled(match,p){const h=match.human;return !!(h&&(h.ctrl===p||h.p2===p));}
 function segmentDistance(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;
  const t=den?clamp(((px-ax)*dx+(py-ay)*dy)/den,0,1):0;
  return hyp(px-(ax+dx*t),py-(ay+dy*t));
 }
 function eligible(match,p){
  const b=match.ball,t=p&&p.team;
  if(!p||!t||p.role==='GK'||(p.role!=='FW'&&p.role!=='MF')||humanControlled(match,p))return false;
  if(match.phase!=='play'||match.restartKind||!b||b.owner!==p||b.shot||b.inHands||finite(b.z,0)>.85||p.pend||finite(p.hold,0)>.0)return false;
  const g=match.attG(t),dG=hyp(g[0]-p.x,g[1]-p.y),ax=ownX(t,p.x),ay=ownY(t,p.y);
  // Keep the feature in the final third and near the box, not in midfield build-up.
  return ax>=78&&dG<=23.5&&Math.abs(ay-midY())<=22.5;
 }
 function shotProfile(match,team,x,y){
  const g=match.attG(team),dG=hyp(g[0]-x,g[1]-y),ax=ownX(team,x),ay=ownY(team,y),cy=midY();
  if(ax<82||dG>23.5||Math.abs(ay-cy)>23)return {score:-1,dG,axis:ax,angle:0,lane:0,keeperOpen:0,aim:0};
  const opp=match.other(team),keeper=(opp&&opp.pl||[]).find(q=>q&&q.role==='GK'&&!q.off);
  const distance=clamp((22.5-dG)/15.5,0,1);
  const angle=clamp(1-Math.abs(ay-cy)/22,.08,1);
  const aims=[-.76,0,.76];
  let best=null;
  for(const aim of aims){
   const ty=clamp(cy+aim*goalHalf(),cy-goalHalf()+.25,cy+goalHalf()-.25);
   let nearest=99;
   for(const q of (opp&&opp.pl)||[]){
    if(!q||q.off||q.role==='GK')continue;
    nearest=Math.min(nearest,segmentDistance(q.x,q.y,x,y,g[0],ty));
   }
   const lane=clamp((nearest-.72)/4.6,0,1);
   const keeperDistance=keeper?hyp(keeper.x-g[0],keeper.y-ty):8;
   const keeperOpen=clamp((keeperDistance-.55)/4.7,0,1);
   const score=distance*.32+angle*.22+lane*.25+keeperOpen*.21;
   if(!best||score>best.score)best={score,dG,axis:ax,angle,lane,keeperOpen,aim};
  }
  return best||{score:-1,dG,axis:ax,angle,lane:0,keeperOpen:0,aim:0};
 }
 function receiverProfile(match,team,q){
  if(!q||q.off||q.role==='GK'||q.stun>0)return null;
  const x=q.x+finite(q.vx,0)*.28,y=q.y+finite(q.vy,0)*.28;
  const profile=shotProfile(match,team,x,y);
  const own=ownX(team,x),side=Math.abs(ownY(team,y)-midY());
  const inBox=own>=88.3&&side<=20.5;
  if(!inBox||profile.dG>19.2)return null;
  return Object.assign({x,y,inBox},profile);
 }
 function receiverClearlyBetter(shooter,receiver){
  if(!receiver||receiver.score<.48)return false;
  const scoreAdv=receiver.score-shooter.score;
  const distanceAdv=shooter.dG-receiver.dG;
  const centralAdv=Math.abs(shooter.angle-receiver.angle);
  return scoreAdv>=.135||
    (distanceAdv>=3.0&&scoreAdv>=-.035)||
    (centralAdv>=.19&&scoreAdv>=.045&&distanceAdv>=1.0);
 }
 function bestClosePass(match,p,shooter){
  if(typeof match.bestPass!=='function')return null;
  let candidate=null;
  try{candidate=match.bestPass(p,false,false);}catch(_){return null;}
  if(!candidate||!candidate.p||candidate.lob||finite(candidate.risk,1)>.31)return null;
  const q=candidate.p,d=hyp(q.x-p.x,q.y-p.y);
  if(d<4.2||d>21.5||humanControlled(match,q))return null;
  const receiver=receiverProfile(match,p.team,q);
  if(!receiver||!receiverClearlyBetter(shooter,receiver))return null;
  // The core bestPass already checks offside and the full passing lane. Keep one
  // additional receiving-space check so a nominally good shot isn't traded for a trap.
  let nearest=99;
  for(const r of (match.other(p.team).pl||[]))if(r&&!r.off&&r.role!=='GK')nearest=Math.min(nearest,hyp(r.x-receiver.x,r.y-receiver.y));
  if(nearest<1.75)return null;
  return {candidate,receiver};
 }
 function shouldConvertPassToShot(match,p,q,thru,lob){
  if(thru||lob||!eligible(match,p))return null;
  const h=match.human;
  if(h&&h.lock&&p.team.idx===h.team&&(q===h.ctrl||q===h.p2))return null;
  const shooter=shotProfile(match,p.team,p.x,p.y);
  // Require a genuinely close, central enough and unobstructed opportunity.
  if(shooter.dG>16.8||shooter.score<.735||shooter.lane<.38)return null;
  const receiver=receiverProfile(match,p.team,q);
  if(receiver&&(receiver.score>=shooter.score-.055||receiverClearlyBetter(shooter,receiver)))return null;
  return {power:clamp(.57+(16.8-shooter.dG)*.018,.58,.82),aim:shooter.aim,profile:shooter};
 }
 function plannedPass(match,p,q){
  const t=p.team,h=match.human;
  if(t.run&&t.run.carrier===p)return true;
  if(t.third&&t.third.b===p)return true;
  if(h&&h.lock&&t.idx===h.team&&(q===h.ctrl||q===h.p2))return true;
  return false;
 }
 Match.prototype.carrierAI=function(p,dt){
  if(!eligible(this,p))return originalCarrierAI.call(this,p,dt);
  const match=this,baseShoot=this.shoot,basePass=this.pass;
  this.shoot=function(actor,power,aim,fin,chip){
   if(actor===p&&eligible(match,p)){
    const shooter=shotProfile(match,p.team,p.x,p.y);
    if(shooter.dG<=22.5&&shooter.score>=.28){
     const better=bestClosePass(match,p,shooter);
     if(better){
      match._v53LastDecision={kind:'pass-over-shot',from:p,to:better.candidate.p,score:shooter.score,receiverScore:better.receiver.score,time:finite(match.time,0)};
      return basePass.call(match,p,better.candidate.p,!!better.candidate.thru,false);
     }
    }
   }
   return baseShoot.apply(match,arguments);
  };
  this.pass=function(actor,target,thru,lob,power){
   if(actor===p&&!plannedPass(match,p,target)&&eligible(match,p)){
    const choice=shouldConvertPassToShot(match,p,target,!!thru,!!lob);
    if(choice){
     match._v53LastDecision={kind:'shot-over-pass',from:p,to:target,score:choice.profile.score,time:finite(match.time,0)};
     return baseShoot.call(match,p,choice.power,choice.aim);
    }
   }
   return basePass.apply(match,arguments);
  };
  try{return originalCarrierAI.call(this,p,dt);}
  finally{this.shoot=baseShoot;this.pass=basePass;}
 };
 window.__V53_BOX_SHOT_PASS_DECISION=true;
})();

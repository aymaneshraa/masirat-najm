/* Masirat Najm V54 — contextual AI finishing technique.
   Chooses a chip only when the goalkeeper has advanced clearly off the line,
   or a finesse finish from a suitable wide angle with sufficient finishing skill.
   Does not alter shot physics, power, player stats, human input, or set pieces. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
   typeof Match.prototype.shoot==='function'&&
   window.V53_BUILD==='V53-BOX-SHOT-PASS-DECISION'&&!!window.__V53_BOX_SHOT_PASS_DECISION;
 window.V54_BUILD=ready?'V54-CONTEXTUAL-AI-FINISHING':'V54-CORE-MISSING';
 if(!ready){console.warn('V54 AI finishing not attached; verify V53 and script order.');return;}
 const originalShoot=Match.prototype.shoot;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const midY=()=>typeof CY==='number'?CY:34;
 const goalHalf=()=>typeof GW==='number'?GW*.5:3.66;
 function humanControlled(match,p){const h=match.human;return !!(h&&(h.ctrl===p||h.p2===p));}
 function openPlayAI(match,p){
  const b=match.ball,t=p&&p.team;
  if(!p||!t||p.role==='GK'||humanControlled(match,p))return false;
  if(match.phase!=='play'||match.restartKind||!b||b.owner!==p||b.shot||b.inHands||finite(b.z,0)>.85)return false;
  if(p.windNow||p.pend||finite(p.hold,0)>0)return false;
  if(t.run&&t.run.carrier===p||t.third&&t.third.b===p)return false;
  if(t.cut&&t.cut.p===p)return false;
  return true;
 }
 function aimAwayFromKeeper(match,p,keeper,goal){
  const cy=midY(),offset=Math.min(2.25,goalHalf()*.62);
  const low=cy-offset,high=cy+offset;
  let sign=0;
  if(keeper){
   const lowGap=Math.abs(keeper.y-low),highGap=Math.abs(keeper.y-high);
   if(Math.abs(lowGap-highGap)>.22)sign=highGap>lowGap?1:-1;
  }
  if(!sign){
   const side=p.y-cy;
   if(Math.abs(side)>2.8)sign=side<0?1:-1;
  }
  if(!sign)return null;
  return sign*clamp(offset/3.05,.58,.78);
 }
 function nearestPressure(match,p){
  let nearest=99;
  for(const q of match.other(p.team).pl||[]){
   if(!q||q.off||q.role==='GK')continue;
   nearest=Math.min(nearest,hyp(q.x-p.x,q.y-p.y));
  }
  return nearest;
 }
 function chooseTechnique(match,p,power,aim,fin,chip){
  if(fin||chip||!openPlayAI(match,p))return null;
  if(typeof match.attG!=='function'||typeof match.other!=='function')return null;
  const goal=match.attG(p.team),dist=hyp(goal[0]-p.x,goal[1]-p.y),cy=midY();
  if(!Number.isFinite(dist)||dist<6.2||dist>21.5)return null;
  const stats=p.st||{},finish=finite(stats.fin,finite(stats.shot,60));
  const keeper=(match.other(p.team).pl||[]).find(q=>q&&q.role==='GK'&&!q.off&&finite(q.stun,0)<=0);
  const pressure=nearestPressure(match,p);
  const keeperDistance=keeper?hyp(keeper.x-p.x,keeper.y-p.y):99;
  const keeperOffLine=keeper?Math.abs(keeper.x-goal[0]):0;
  const aimFar=keeper?aimAwayFromKeeper(match,p,keeper,goal):null;

  // A chip is only selected when the keeper is genuinely advancing and is
  // close enough to challenge the shooter; otherwise a normal shot is safer.
  if(keeper&&dist>=7.0&&dist<=18.8&&keeperOffLine>=4.2&&
     keeperDistance>=3.0&&keeperDistance<=13.2&&finish>=52&&pressure>=1.05){
   const chosenAim=aimFar==null?aim:aimFar;
   return {type:'chip',fin:false,chip:true,aim:chosenAim,power,reason:'keeper-advanced',
    keeperOffLine,keeperDistance,dist,finish};
  }

  // A finesse finish is reserved for a real side angle, a capable finisher,
  // and a player who is not being crowded at the instant of the strike.
  const side=Math.abs(p.y-cy);
  if(keeper&&dist>=8.4&&dist<=19.8&&side>=6.0&&side<=20.0&&
     finish>=64&&pressure>=2.0&&keeperOffLine<5.0&&aimFar!=null){
   return {type:'finesse',fin:true,chip:false,aim:aimFar,power,reason:'wide-angle-finish',
    keeperOffLine,keeperDistance,dist,finish};
  }
  return null;
 }
 Match.prototype.shoot=function(p,power,aim,fin,chip){
  const choice=chooseTechnique(this,p,power,aim,!!fin,!!chip);
  if(!choice)return originalShoot.apply(this,arguments);
  this._v54LastShotChoice={type:choice.type,reason:choice.reason,player:p,
   time:finite(this.time,0),distance:choice.dist,keeperOffLine:choice.keeperOffLine,
   keeperDistance:choice.keeperDistance,finish:choice.finish};
  return originalShoot.call(this,p,choice.power,choice.aim,choice.fin,choice.chip);
 };
 window.__V54_AI_FINISHING=true;
})();

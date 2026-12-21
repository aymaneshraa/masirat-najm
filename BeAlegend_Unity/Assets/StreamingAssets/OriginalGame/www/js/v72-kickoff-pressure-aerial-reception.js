/* Masirat Najm V72
   - Symmetric two-player kickoff setup, regardless of field direction.
   - Prevents a kickoff carrier from dribbling forward with restart spacing still active.
   - Assigns one nearby CPU defender to press the first live carrier after kickoff.
   - Enables existing chest/thigh first-touch clips for mid-height aerial balls.
   - Does not change ball physics, pass result, double-touch rules, or player ratings.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  ['kickoff','think','rcvPick','other','ownG','go','toW'].every(k=>typeof Match.prototype[k]==='function')&&
  typeof window!=='undefined'&&window.__V71_RECEIVING_FOOT_PATCHED===true;
 window.V72_BUILD=ready?'V72-KICKOFF-PRESSURE-AERIAL-RECEPTION':'V72-CORE-MISSING';
 window.__V72_KICKOFF_PRESSURE=!!ready;
 if(!ready){console.warn('V72 layer not attached; verify V71 and script order.');return;}
 if(window.__V72_PATCHED)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 const oldKickoff=Match.prototype.kickoff;
 const oldThink=Match.prototype.think;
 const oldRcvPick=Match.prototype.rcvPick;

 function humanOwns(match,p){const h=match.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function validMate(team,kicker,p){return !!(p&&p!==kicker&&p.team===team&&team.pl.includes(p)&&p.role!=='GK'&&!p.off);}
 function chooseKickoffMate(match,team,kicker){
  const candidates=(team.pl||[]).filter(p=>validMate(team,kicker,p));
  if(!candidates.length)return null;
  const by6=candidates.find(p=>p.i===6);
  if(by6)return by6;
  const mf=candidates.find(p=>p.role==='MF');
  if(mf)return mf;
  return candidates.sort((a,b)=>hyp(a.x-match.ball.x,a.y-match.ball.y)-hyp(b.x-match.ball.x,b.y-match.ball.y))[0];
 }
 function choosePressDefender(match,defTeam,carrier){
  const valid=p=>!!(p&&defTeam.pl.includes(p)&&p.role!=='GK'&&!p.off&&p.stun<=0&&p.upT<=0&&p.slide<=0&&!humanOwns(match,p));
  const primary=[defTeam.chaser,defTeam.second].filter((p,i,a)=>valid(p)&&a.indexOf(p)===i);
  const pool=primary.length?primary:(defTeam.pl||[]).filter(valid);
  let best=null,bestEta=1e9;
  for(const p of pool){
   const d=hyp(p.x-carrier.x,p.y-carrier.y);
   const speed=clamp(finite(p.mse,finite(p.ms,6)),3.5,9.5);
   let eta=d/speed;
   if(p.role==='DF')eta-=.045;
   if(p.role==='MF')eta+=.025;
   if(p===defTeam.chaser)eta-=.12;
   if(p===defTeam.second)eta-=.06;
   if(eta<bestEta){bestEta=eta;best=p;}
  }
  return best;
 }
 function pressCarrier(match,state,carrier){
  if(!state||!carrier||carrier.team!==state.team)return;
  if(state.carrier!==carrier||!state.defender||!state.defTeam.pl.includes(state.defender)||state.defender.off||humanOwns(match,state.defender)){
   state.carrier=carrier;
   state.defender=choosePressDefender(match,state.defTeam,carrier);
  }
  const p=state.defender;
  if(!p)return;
  const og=match.ownG(state.defTeam);
  const dx=finite(og&&og[0],0)-carrier.x,dy=finite(og&&og[1],0)-carrier.y,d=hyp(dx,dy)||1;
  const dist=clamp(1.05+Math.hypot(carrier.vx||0,carrier.vy||0)*.025,1.05,1.32);
  const target=[clamp(carrier.x+dx/d*dist,1,98),clamp(carrier.y+dy/d*dist,1,66)];
  match.go(p,target,1.08);
  state.lastTarget=target;
 }
 function clearKoState(match){
  const state=match._v72KoState;
  if(state&&state.defender){state.defender._v72KoPress=false;}
  match._v72KoState=null;
 }

 Match.prototype.kickoff=function(ti,walk){
  clearKoState(this);
  const result=oldKickoff.apply(this,arguments);
  const team=this.t&&this.t[ti],kicker=(this.ball&&this.ball.owner)||(this.walk&&this.walk.own)||null;
  if(!team||!kicker||kicker.team!==team){this._v72KoState=null;return result;}
  let mate=this.koMate;
  if(!validMate(team,kicker,mate))mate=chooseKickoffMate(this,team,kicker);
  if(mate){
   this.koMate=mate;
   // Keep the support player visibly close to the center spot on either field direction.
   const wp=this.toW(team,48.25,typeof CY!=='undefined'?CY-1.25:32.75);
   if(wp&&Number.isFinite(wp[0])&&Number.isFinite(wp[1])){
    if(walk&&mate.wT){mate.wT[0]=wp[0];mate.wT[1]=wp[1];}
    else{mate.x=wp[0];mate.y=wp[1];}
   }
   mate.vx=mate.vy=0;mate.fx=team.dir;mate.fy=0;
  }
  this._v72KoState={team,kicker,mate:validMate(team,kicker,mate)?mate:null,
   startX:finite(kicker.wT&&kicker.wT[0],finite(kicker.x,typeof CX!=='undefined'?CX:50)),startY:finite(kicker.wT&&kicker.wT[1],finite(kicker.y,typeof CY!=='undefined'?CY:34)),
   at:finite(this.time,0),released:false,releaseAt:0,carrier:null,defTeam:this.other(team),defender:null};
  return result;
 };

 Match.prototype.think=function(dt){
  const result=oldThink.apply(this,arguments);
  const state=this._v72KoState;
  if(!state)return result;
  const b=this.ball,now=finite(this.time,0),kicker=state.kicker;
  if(this.phase!=='play'||!kicker||!(state.team.pl||[]).includes(kicker)||now-state.at>9){
   if(this.phase!=='kickoff')clearKoState(this);
   return result;
  }
  if(!state.released){
   if(this.restartKind!=='ko'){
    state.released=true;state.releaseAt=now;
   }else if(b.owner===kicker){
    const moved=hyp(kicker.x-state.startX,kicker.y-state.startY);
    const ballMoved=hyp(b.x-(typeof CX!=='undefined'?CX:50),b.y-(typeof CY!=='undefined'?CY:34));
    // If the carrier walks away from the kickoff spot instead of making the first touch,
    // treat that movement as the ball entering play so defenders are no longer held 10m away.
    if(moved>.48||ballMoved>.48){
     this.restartKind=null;
     this.spKick=now;
     state.released=true;state.releaseAt=now;
    }
   }
  }
  if(!state.released)return result;
  if(now-state.releaseAt>3.6){clearKoState(this);return result;}
  const owner=b.owner;
  if(owner){
   if(owner.team!==state.team){clearKoState(this);return result;}
   pressCarrier(this,state,owner);
  }else if(b.target&&b.target.team===state.team){
   // Ball is travelling to the kickoff receiver; the ordinary chase still follows the pass.
   return result;
  }else if(b.last&&b.last.team!==state.team){clearKoState(this);return result;}
  return result;
 };

 // Mid-height first touches used to return null in core.js, although the rig has chestR and thigh clips.
 Match.prototype.rcvPick=function(p){
  const b=this.ball;
  if(p&&p.role!=='GK'&&b&&!b.inHands){
   if(b.z>=.95&&b.z<=1.5)return 'chestR';
   if(b.z>=.50&&b.z<.92)return 'thigh';
  }
  return oldRcvPick.apply(this,arguments);
 };

 window.__V72_PRESS_CARRIER=pressCarrier;
 window.__V72_CHOOSE_KICKOFF_MATE=chooseKickoffMate;
 window.__V72_PATCHED=true;
})();

/* Masirat Najm V75 — unified two-player kickoff guard.
   Uses the same opening pass path for human-controlled and CPU-controlled
   kickoff takers, for both field directions. It leaves Match.pass() in charge
   of the legal restart release, animation wind-up, and ball physics.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  ['kickoff','think','humanCtl','carrierAI','pass'].every(k=>typeof Match.prototype[k]==='function')&&
  typeof window!=='undefined'&&window.__V72_PATCHED===true&&
  window.__V73_PATCHED===true&&window.__V74_PATCHED===true;
 window.V75_BUILD=ready?'V75-UNIFIED-KICKOFF-GUARD':'V75-CORE-MISSING';
 window.__V75_KICKOFF_GUARD=!!ready;
 if(!ready){console.warn('V75 kickoff guard not attached; verify V72–V74 and script order.');return;}
 if(window.__V75_PATCHED)return;
 const oldKickoff=Match.prototype.kickoff;
 const oldHumanCtl=Match.prototype.humanCtl;
 const oldCarrierAI=Match.prototype.carrierAI;
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 function validMate(state,kicker,mate){
  return !!(state&&state.team&&kicker&&mate&&mate!==kicker&&mate.team===state.team&&
   Array.isArray(state.team.pl)&&state.team.pl.includes(mate)&&mate.role!=='GK'&&!mate.off);
 }
 function pickMate(match,state,kicker){
  let mate=state&&state.mate;
  if(!validMate(state,kicker,mate)&&typeof window.__V72_CHOOSE_KICKOFF_MATE==='function'){
   try{mate=window.__V72_CHOOSE_KICKOFF_MATE(match,state.team,kicker);}catch(_){mate=null;}
   if(validMate(state,kicker,mate))state.mate=mate;
  }
  return validMate(state,kicker,mate)?mate:null;
 }
 function activeKicker(match,p){
  const s=match&&match._v72KoState,b=match&&match.ball;
  return !!(s&&p&&p===s.kicker&&match.phase==='play'&&match.restartKind==='ko'&&
   b&&b.owner===p&&!s.released&&s.team&&p.team===s.team);
 }
 function issueOpeningPass(match,kicker,state){
  if(state.openingPassIssued||state.playerKickoffPass)return true;
  if(kicker.pend){state.openingPassIssued=true;state.playerKickoffPass=true;return true;}
  const mate=pickMate(match,state,kicker);
  if(!mate)return false;
  state.openingPassIssued=true;
  state.playerKickoffPass=true; // retain compatibility with the V73 state name
  state.openingPassAt=finite(match.time,0);
  try{
   match.pass(kicker,mate,false,false);
   // pass() schedules a wind-up in the normal game. A false result without a
   // pending wind-up means no legal opening pass was accepted.
   if(match.ball&&match.ball.owner===kicker&&match.restartKind==='ko'&&!kicker.pend){
    state.openingPassIssued=false;state.playerKickoffPass=false;return false;
   }
   return true;
  }catch(e){
   state.openingPassIssued=false;state.playerKickoffPass=false;
   console.warn('V75 opening pass failed; falling back to the core control path.',e);
   return false;
  }
 }
 Match.prototype.kickoff=function(){
  const out=oldKickoff.apply(this,arguments);
  const s=this._v72KoState;
  if(s){
   s.openingPassIssued=false;s.playerKickoffPass=false;s.openingPassAt=0;
   s.lastSwitchAt=-100;s.defender=null;
   // V72 has already selected and positioned the second taker. Revalidate it
   // here so both the player and CPU branches use the same teammate.
   const mate=pickMate(this,s,s.kicker);
   if(mate)s.mate=mate;
  }
  return out;
 };
 Match.prototype.humanCtl=function(dt){
  const s=this._v72KoState,k=s&&s.kicker,h=this.human;
  if(activeKicker(this,k)&&h&&(h.ctrl===k||h.p2===k)){
   if(issueOpeningPass(this,k,s))return;
  }
  return oldHumanCtl.apply(this,arguments);
 };
 Match.prototype.carrierAI=function(p,dt){
  const s=this._v72KoState;
  if(activeKicker(this,p)){
   if(p.pend){s.openingPassIssued=true;s.playerKickoffPass=true;return;}
   // Match the core kickoff hold timer; issue the pass as soon as it expires.
   if(p.hold>0){p.hold=Math.max(0,p.hold-dt);p.des=[0,0];if(p.hold>0)return;}
   if(issueOpeningPass(this,p,s))return;
  }
  return oldCarrierAI.apply(this,arguments);
 };
 window.__V75_ISSUE_KICKOFF_PASS=issueOpeningPass;
 window.__V75_PATCHED=true;
})();

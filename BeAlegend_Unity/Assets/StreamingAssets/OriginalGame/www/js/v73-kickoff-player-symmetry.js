/* Masirat Najm V73
   Makes the opening two-player kickoff pass consistent when the kickoff taker
   is the human-controlled player. CPU-controlled kickoffs keep the V72 logic.
   The normal pass pipeline is used, so ball laws, pass physics, and receiver
   control switching remain owned by core.js.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.humanCtl==='function'&&
  typeof Match.prototype.pass==='function'&&
  typeof window!=='undefined'&&window.__V72_PATCHED===true&&
  window.__V72_KICKOFF_PRESSURE===true;
 window.V73_BUILD=ready?'V73-KICKOFF-PLAYER-SYMMETRY':'V73-CORE-MISSING';
 window.__V73_KICKOFF_SYMMETRY=!!ready;
 if(!ready){console.warn('V73 layer not attached; verify V72 and script order.');return;}
 if(window.__V73_PATCHED)return;

 const oldHumanCtl=Match.prototype.humanCtl;
 const validMate=(state,kicker,mate)=>!!(
  state&&state.team&&mate&&mate!==kicker&&mate.team===state.team&&
  Array.isArray(state.team.pl)&&state.team.pl.includes(mate)&&
  mate.role!=='GK'&&!mate.off
 );

 Match.prototype.humanCtl=function(dt){
  const state=this._v72KoState;
  const ball=this.ball;
  const human=this.human;
  const kicker=state&&state.kicker;
  let mate=state&&state.mate;

  // The CPU already makes this pass in carrierAI(). This branch covers only
  // the otherwise-unhandled case where humanCtl owns the kickoff taker.
  if(this.phase==='play'&&this.restartKind==='ko'&&ball&&
     ball.owner===kicker&&human&&human.ctrl===kicker){
   if(!validMate(state,kicker,mate)&&typeof window.__V72_CHOOSE_KICKOFF_MATE==='function'){
    try{mate=window.__V72_CHOOSE_KICKOFF_MATE(this,state.team,kicker);}catch(e){mate=null;}
    if(validMate(state,kicker,mate))state.mate=mate;
   }
   if(!validMate(state,kicker,mate))return oldHumanCtl.apply(this,arguments);

   // Keep manual movement/actions from turning this kickoff into a solo run.
   // Match.pass() uses the normal restart release and receiver-selection path.
   if(!state.playerKickoffPass){
    state.playerKickoffPass=true;
    try{this.pass(kicker,mate,false,false);}
    catch(e){state.playerKickoffPass=false;console.warn('V73 kickoff pass failed; using normal controls.',e);return oldHumanCtl.apply(this,arguments);}
   }
   return;
  }
  return oldHumanCtl.apply(this,arguments);
 };

 window.__V73_PATCHED=true;
})();

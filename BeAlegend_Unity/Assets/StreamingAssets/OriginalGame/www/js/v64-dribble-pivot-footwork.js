/* Masirat Najm V64 — short planted-foot pivot during a sharp dribble turn.
   The match simulation and ball control stay untouched. skel.js consumes this
   opt-in flag after its ordinary animation and foot-plant IK have run. */
(function(){
 'use strict';
 const ready=typeof window!=='undefined'&&
  window.V63_BUILD==='V63-DUEL-CONTACT-REACTION'&&!!window.__V63_DUEL_CONTACT_REACTION;
 window.V64_BUILD=ready?'V64-DRIBBLE-PIVOT-FOOTWORK':'V64-CORE-MISSING';
 window.__V64_DRIBBLE_PIVOT_FOOTWORK=!!ready;
 if(!ready)console.warn('V64 dribble pivot footwork not attached; verify V63 and script order.');
})();

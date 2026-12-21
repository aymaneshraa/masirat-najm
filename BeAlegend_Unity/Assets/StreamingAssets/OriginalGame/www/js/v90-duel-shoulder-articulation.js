/* Masirat Najm V90 — visual shoulder follow-through after a resolved side-on duel.
   The small pose-only addition lives in skel.js; this file verifies the lazy rig. */
(function(){
 'use strict';
 window.V90_BUILD='V90-SHOULDER-POSE-WAITING-RIG';
 window.__V90_VERIFY_RIG=function(){
  const names=typeof RIG!=='undefined'&&RIG&&Array.isArray(RIG.names)?RIG.names:[];
  const shoulders=names.includes('LeftShoulder')&&names.includes('RightShoulder');
  const arms=names.includes('LeftArm')&&names.includes('RightArm');
  const skel=typeof Skel!=='undefined'&&Skel&&typeof Skel.pose==='function'&&window.__V90_SKEL_DUEL_POSE===true;
  const ok=!!(shoulders&&arms&&skel);
  window.V90_BUILD=ok?'V90-DUEL-SHOULDER-ARTICULATION':'V90-RIG-CHECK-FAILED';
  if(!ok)console.warn('V90 shoulder articulation check failed; the original pose remains available.');
  return ok;
 };
})();

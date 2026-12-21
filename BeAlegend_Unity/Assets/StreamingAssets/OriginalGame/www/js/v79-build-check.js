/* Masirat Najm V79 build/rig check. The actual foul shoulder correction is
   integrated into skel.js and loaded lazily after the menu has appeared. */
(function(){
 'use strict';
 const ready=window.__V78_PATCHED===true;
 window.V79_BUILD=ready?'V79-FOUL-SHOULDER-RIG-AWAITING-LAZY-LOAD':'V79-CORE-MISSING';
 window.__V79_SHOULDER_REPAIR=!!ready;
 window.__V79_VERIFY_RIG=function(){
  const rig=typeof RIG!=='undefined'&&RIG&&Array.isArray(RIG.names);
  const shoulders=!!(rig&&RIG.names.includes('LeftShoulder')&&RIG.names.includes('RightShoulder'));
  const hit=!!(rig&&RIG.clips&&RIG.clips.shHit&&RIG.clips.shHit.n>1);
  const sk=typeof Skel!=='undefined'&&Skel&&typeof Skel.pose==='function';
  const aliases=!!(sk&&Skel.J&&Skel.J['shoulder.L']!=null&&Skel.J['shoulder.R']!=null&&Skel.J['upper_arm.L']!=null&&Skel.J['upper_arm.R']!=null);
  const ok=!!(ready&&shoulders&&hit&&sk&&aliases);
  window.V79_BUILD=ok?'V79-FOUL-SHOULDER-RIG':'V79-RIG-CHECK-FAILED';
  window.__V79_SHOULDER_REPAIR=ok;
  if(!ok)console.warn('V79 shoulder rig check failed; verify RIG, Skel, and V78 load order.');
  return ok;
 };
})();

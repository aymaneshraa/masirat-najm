/* Masirat Najm V93 — contextual first-touch protection.
   The gameplay tuning lives in core.js; this guard confirms the right core and
   V92 layer are loaded together. It does not override Match.firstTouch.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.firstTouch==='function'&&typeof window!=='undefined'&&
  window.__V93_CORE_TOUCH_CONTROL===true&&window.__V92_PATCHED===true;
 window.V93_BUILD=ready?'V93-CONTEXTUAL-FIRST-TOUCH':'V93-CORE-MISSING';
 window.__V93_FIRST_TOUCH_PROTECTION=!!ready;
 if(!ready)console.warn('V93 first-touch protection not confirmed; verify core.js cache and V92 script order.');
})();

/* v19: Landscape-only game UI. The CSS blocker protects every menu in portrait.
   The Orientation API is attempted only from the user's button gesture, where browsers permit it. */
(function(){
  'use strict';
  var ua = (navigator.userAgent || '');
  var isAndroid = /Android/i.test(ua);
  var isTouch = (navigator.maxTouchPoints || 0) > 0 || !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  var isMobile = isAndroid || isTouch;
  var root = document.documentElement;
  var btn, hint, rotate;
  function isPortrait(){
    try { if (screen.orientation && screen.orientation.type) return screen.orientation.type.indexOf('portrait') === 0; } catch(e) {}
    return (window.matchMedia && matchMedia('(orientation:portrait)').matches) || (innerHeight > innerWidth);
  }
  function sync(){
    var blocked = isPortrait();
    try { root.classList.toggle('mn-landscape-required', isMobile); } catch(e) {}
    if (rotate) rotate.setAttribute('aria-hidden', blocked ? 'false' : 'true');
    if (blocked) {
      try { document.documentElement.style.overflow='hidden'; document.body.style.overflow='hidden'; } catch(e) {}
    } else {
      try { document.documentElement.style.overflow=''; document.body.style.overflow=''; } catch(e) {}
    }
  }
  function showHint(message){ if (hint) hint.textContent = message; }
  async function lockLandscapeFromGesture(){
    if (!isMobile) return false;
    var enteredFullscreen = false;
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        try {
          await document.documentElement.requestFullscreen({navigationUI:'hide'});
          enteredFullscreen = !!document.fullscreenElement;
        } catch(e) {
          // Some WebViews allow orientation locking without Fullscreen; continue to try.
        }
      }
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock('landscape');
        showHint('تم طلب تثبيت العرض الأفقي.');
        return true;
      }
      showHint('المتصفح لا يدعم قفل الاتجاه هنا؛ أدر الهاتف يدويًا.');
      return false;
    } catch(e) {
      showHint(enteredFullscreen ? 'تعذّر قفل الاتجاه من المتصفح؛ أدر الهاتف يدويًا.' : 'القفل متاح في التطبيق المثبّت أو وضع ملء الشاشة؛ أدر الهاتف يدويًا الآن.');
      return false;
    } finally {
      setTimeout(sync, 80);
    }
  }
  function init(){
    rotate = document.getElementById('rotate');
    btn = document.getElementById('rotateLock');
    hint = document.getElementById('rotateHint');
    if (btn) btn.addEventListener('click', async function(){
      btn.disabled = true;
      await lockLandscapeFromGesture();
      btn.disabled = false;
    });
    window.addEventListener('resize', sync, {passive:true});
    window.addEventListener('orientationchange', function(){ setTimeout(sync, 80); }, {passive:true});
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) setTimeout(sync, 100); });
    try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', sync); } catch(e) {}
    // Installed Android PWAs honour manifest orientation; retry lock after the first trusted gesture.
    var standalone = false;
    try { standalone = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true; } catch(e) {}
    if (isAndroid && standalone) {
      var retry = function(){
        try { if (screen.orientation && screen.orientation.lock && !isPortrait()) screen.orientation.lock('landscape').catch(function(){}); } catch(e) {}
        window.removeEventListener('pointerdown', retry, true);
      };
      window.addEventListener('pointerdown', retry, true);
    }
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true}); else init();
  window.MasiratOrientation = {isLandscape:function(){return !isPortrait();}, requestLandscape:lockLandscapeFromGesture};
})();

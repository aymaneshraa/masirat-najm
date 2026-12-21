/* مسيرة نجم V106 — بصمة البناء (Build tag)
   الغرض: أي حد — حتى لو مش تقني — يعرف بالظبط أنهي نسخة شغالة على الجهاز من غير ما يدوّر.
   بتظهر سطر صغير فوق في القائمة الرئيسية وشاشة الإعدادات، وبتتطبع في الكونسول وقت التشغيل.
   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html. */
(function () {
  'use strict';
  var DATE = '12-13 02:07 · V142 تدريب';
  var TAG = 'بناء ' + DATE;
  window.BUILD_TAG = TAG;
  window.__V106_BUILD_TAG = TAG;
  try { console.log('[BUILD] ' + TAG); } catch (e) {}

  var el = null, lastId = '', lastW = 0, lastH = 0;
  /* (v115) البصمة مابقتش تفضل على الشاشة: بتظهر 7 ثواني عند التشغيل وبعدها تختفي،
     وبعد كده مكانها الوحيد شاشة الإعدادات (عشان يفضل يقدر يتأكد من النسخة). */
  var BOOT_AT = Date.now(), SHOW_MS = 7000;

  function ensure() {
    if (el && el.parentNode) return el;
    el = document.createElement('div');
    el.id = 'v106BuildTag';
    el.setAttribute('dir', 'rtl');
    el.style.cssText = [
      'position:fixed',
      'top:1px',
      'top:calc(env(safe-area-inset-top,0px) + 1px)',
      'left:50%',
      'transform:translateX(-50%)',
      'z-index:40',
      'pointer-events:none',
      'user-select:none',
      '-webkit-user-select:none',
      'margin:0',
      'padding:2px 9px',
      'border-radius:999px',
      'border:1px solid rgba(255,255,255,.16)',
      'background:rgba(11,14,20,.55)',
      'color:rgba(238,242,255,.85)',
      'font:600 12px/1.2 system-ui,-apple-system,"Noto Sans Arabic","Segoe UI",Tahoma,sans-serif',
      'white-space:nowrap',
      'direction:rtl',
      'letter-spacing:0',
      'text-shadow:0 1px 2px rgba(0,0,0,.6)',
      'display:none'
    ].join(';');
    /* الأرقام في جوه عنصر LTR معزول، عشان التاريخ ما يتقلبش في السياق العربي (10-12 مش 12-10) */
    var w = document.createElement('span');
    w.textContent = 'بناء';
    var n = document.createElement('span');
    n.setAttribute('dir', 'ltr');
    n.style.cssText = 'unicode-bidi:isolate;display:inline-block';
    n.textContent = DATE;
    el.appendChild(w);
    el.appendChild(document.createTextNode(' '));
    el.appendChild(n);
    (document.body || document.documentElement).appendChild(el);
    return el;
  }

  function activeScreen() {
    var s = document.querySelector('.screen.on');
    return s ? s.id : '';
  }

  /* في شاشة الإعدادات فيه عنوان في ناحية وأزرار في الناحية التانية على نفس الشريط العلوي،
     فبنوسّط البصمة في الفراغ اللي بينهم بدل ما تتراكب على زرار. */
  function place(n, id) {
    n.style.transform = 'translateX(-50%)';
    n.style.left = '50%';
    if (id !== 'scr-settings') return;
    var scr = document.getElementById('scr-settings');
    var bar = scr ? scr.querySelector('.topbar') : null;
    var kids = bar ? bar.children : null;
    if (!kids || kids.length < 2) return;
    var a = kids[0].getBoundingClientRect();
    var b = kids[kids.length - 1].getBoundingClientRect();
    var start = (a.left < b.left ? a.right : b.right) + 8;
    var end = (a.left < b.left ? b.left : a.left) - 8;
    if (end - start > n.offsetWidth + 8) n.style.left = ((start + end) / 2) + 'px';
  }

  function sync() {
    try {
      var id = activeScreen();
      var on = (id === 'scr-settings') || (id === 'scr-title' && (Date.now() - BOOT_AT) < SHOW_MS);
      var n = ensure();
      n.style.display = on ? 'block' : 'none';
      if (on && (id !== lastId || window.innerWidth !== lastW || window.innerHeight !== lastH)) {
        lastId = id; lastW = window.innerWidth; lastH = window.innerHeight;
        place(n, id);
      }
    } catch (e) {}
  }

  function boot() {
    sync();
    try { setInterval(sync, 400); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

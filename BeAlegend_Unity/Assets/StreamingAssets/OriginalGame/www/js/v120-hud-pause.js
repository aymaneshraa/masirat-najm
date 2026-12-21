/* مسيرة نجم V120 — شريط الماتش: زرار الإيقاف لوحده جنب شريط النتيجة، وزرار الكاميرا اتشال
   طلب أيمن (١٢-١٢): «شيل أيقونة الكاميرا خالص، وزرار الإيقاف يبقى لوحده جنب النتيجة على الشمال».
   الملف ده بيعمل حاجتين بس: بيشيل زرار الكاميرا من الشريط، وبيحط زرار الإيقاف
   على شمال الشاشة ملزوق في شريط النتيجة (بعد آخر خانة فيه + ٨ بكسل).
   ملف مستقل: مفيش أي لمس لمنطق الماتش ولا للكاميرا نفسها (اختيار الكاميرا لسه في الإعدادات).
   التحميل: سطر واحد في index.html بعد v119. */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }

  /* مكان زرار الإيقاف: جنب شريط النتيجة على الشمال، بنفس ارتفاعه */
  function place() {
    try {
      var bug = $('bug'), pb = $('pauseBtn'), hud = $('hud');
      if (!bug || !pb || !hud) return;
      if (!hud.classList.contains('on')) return;
      var r = bug.getBoundingClientRect();
      if (!r || !r.width) return;
      var h = Math.round(r.height) || 32;
      pb.style.left = (Math.round(r.right) + 8) + 'px';
      pb.style.right = 'auto';
      pb.style.top = Math.round(r.top) + 'px';
      pb.style.width = h + 'px';
      pb.style.height = h + 'px';
      pb.style.borderRadius = '6px';
    } catch (e) {}
  }

  function killCam() {
    try {
      var c = $('camBtn');
      if (c && c.parentNode) c.parentNode.removeChild(c);
    } catch (e) {}
  }

  killCam();
  place();
  /* الشريط بيظهر/يختفي وبيمتد حسب طول أسماء الفرق — بنعيد الحساب كل نص ثانية */
  setInterval(function () { killCam(); place(); }, 500);
  addEventListener('resize', function () { setTimeout(place, 60); });
  addEventListener('orientationchange', function () { setTimeout(place, 260); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { killCam(); place(); });
  window.addEventListener('load', function () { killCam(); place(); });
})();

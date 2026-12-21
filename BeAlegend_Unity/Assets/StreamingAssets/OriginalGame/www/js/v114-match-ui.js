/* مسيرة نجم V114 — تعديلات شاشة الماتش
   ---------------------------------------------------------------------------
   ملف مستقل: مفيش أي لمس لأي ملف قديم.
   1) زرار «R2» الإنجليزي بقى بالعربي زي باقي الأزرار: «بينية» و«لفّة».
   2) مربع الرادار (الميني ماب) بيصغر لـ72% ويلزق في قاع الشاشة من النص،
      بدل ما ياخد مساحة من نص الملعب.
*/
(function () {
  'use strict';

  /* ---------------- 1) أسماء الأزرار ---------------- */
  var LABELS = [['lT', 'بينية'], ['lF', 'لفّة']];

  function fixLabels() {
    for (var i = 0; i < LABELS.length; i++) {
      var e = document.getElementById(LABELS[i][0]);
      if (e && e.textContent !== LABELS[i][1]) e.textContent = LABELS[i][1];
    }
  }

  /* ---------------- 2) الرادار ---------------- */
  function patchRadar() {
    try {
      if (typeof Match === 'undefined' || !Match || !Match.prototype) return false;
      var p = Match.prototype;
      if (p.__v114radar || typeof p.radar !== 'function') return !!p.__v114radar;
      var orig = p.radar;
      p.radar = function (ctx, w, h) {
        try {
          var k = 0.72;                       /* الحجم */
          ctx.save();
          /* بنصغّر حول نقطة قاع الشاشة من النص، فالرادار يفضل ملزوق في القاع */
          ctx.translate(w / 2, h);
          ctx.scale(k, k);
          ctx.translate(-w / 2, -h);
          orig.call(this, ctx, w, h);
          ctx.restore();
        } catch (e) {
          try { ctx.restore(); } catch (x) {}
          try { orig.call(this, ctx, w, h); } catch (x) {}
        }
      };
      p.__v114radar = 1;
      return true;
    } catch (e) { return false; }
  }

  function boot() {
    fixLabels();
    if (!patchRadar()) {
      var n = 0;
      var iv = setInterval(function () {
        fixLabels();
        if (patchRadar() || ++n > 40) clearInterval(iv);
      }, 250);
    }
    try { setInterval(fixLabels, 1500); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

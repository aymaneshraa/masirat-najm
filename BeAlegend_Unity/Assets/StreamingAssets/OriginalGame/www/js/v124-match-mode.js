/* مسيرة نجم V124 — مسار بدء مستقل لكل وضع (فكّ الكأس والبطولات والدوري عن الماتش السريع)
   المشكلة: App.quick كان بيتحدد من زرار الماتش السريع وبيفضل زي ما هو. الكأس وكن مدرب والبطولات
   كلهم بيدخلوا من نفس البوابة (qtStart ← quickBegin)، فماتش الكأس كان بيشتغل والبرنامج فاكره «ماتش ودي»
   — وده اللي كان بيسمح بتبديل الفريق في الكأس وبيخلي سلوك الماتش السريع يتسرّب لكل الأوضاع.
   الحل: كل وضع بيعلن نفسه قبل ما يبدأ (window.__MN_MODE)، وbeginMatch هو المكان الوحيد اللي بيحسب منه
   App.quick وApp.mode. أي وضع جديد بيتحدد لوحده، ومفيش وضع بيورث حالة اللي قبله.
   ملف مستقل: مفيش أي لمس لمنطق الماتش ولا لشاشاته. */
(function () {
  'use strict';
  function A() { try { return (typeof App !== 'undefined' && App) ? App : null; } catch (e) { return null; } }
  var MODES = { quick: 1, cup: 1, coach: 1, tournament: 1, continental: 1, career: 1, train: 1 };
  function norm(v) { v = String(v || '').toLowerCase(); return MODES[v] ? v : 'career'; }

  function install() {
    var ob = window.beginMatch;
    if (typeof ob !== 'function' || ob.__v124) return false;
    var w = function (m, info, home, away) {
      var mode = norm(window.__MN_MODE);
      window.__MN_MODE = null;
      try {
        var a = A();
        if (a) { a.mode = mode; a.quick = (mode === 'quick'); }
      } catch (e) {}
      try { if (m) m.mode = mode; } catch (e) {}
      return ob.apply(this, arguments);
    };
    w.__v124 = 1;
    window.beginMatch = w;

    var oq = window.qtStart;
    if (typeof oq === 'function' && !oq.__v124) {
      var q = function () {
        if (!window.__MN_MODE) window.__MN_MODE = 'quick';
        return oq.apply(this, arguments);
      };
      q.__v124 = 1;
      window.qtStart = q;
    }

    /* MNMatch.start هو المدخل الموحّد: بياخد الوضع من صاحبه */
    var mm = window.MNMatch;
    if (mm && typeof mm.start === 'function' && !mm.start.__v124) {
      var os = mm.start;
      var ns = function (o) {
        o = o || {};
        if (o.mode) window.__MN_MODE = norm(o.mode);
        return os.apply(this, arguments);
      };
      ns.__v124 = 1;
      mm.start = ns;
    }
    return true;
  }

  /* التبديلات: مسموحة في الماتش السريع والكأس والبطولات وكن مدرب، ممنوعة في كن أسطورة والتدريب
     (كانت مربوطة بـApp.quick، فكانت بتظهر وتختفي غلط مع فكّ الأوضاع) */
  function subsOK() {
    var a = A();
    var m = a && a.match;
    if (!a || !m || !m.human || !m.t || !m.t[m.human.team]) return false;
    var modes = [a.mode, m.mode, window.__MN_MODE].map(function (v) { return String(v || '').toLowerCase(); });
    var allowed = ['quick', 'cup', 'coach', 'tournament', 'continental'];
    /* نفس قاعدة إظهار الزر في V121: ما نخليش قيمة career قديمة تمنع مباراة quick/cup الفعلية. */
    if (a.quick || modes.some(function (v) { return allowed.indexOf(v) >= 0; })) return true;
    if (modes.some(function (v) { return v === 'career' || v === 'train'; })) return false;
    if (a.c) return false;
    if (window.__v122 && typeof window.__v122.mode === 'function' && window.__v122.mode() === 'legend') return false;
    return true;
  }
  function gateSubs() {
    try {
      var b = document.getElementById('paSubs');
      if (!b || b.__v124) return;
      var orig = b.onclick;
      if (typeof orig !== 'function') return;
      b.__v124 = 1;
      b.onclick = function () {
        var a = A(), m = a && a.match;
        if (!m) return;
        if (!subsOK()) {
          var box = document.getElementById('subPanel');
          if (box) { box.innerHTML = ''; box.style.display = 'none'; }
          var pz = document.getElementById('pause');
          if (pz) pz.classList.remove('v121subs');
          return;
        }
        return orig.apply(this, arguments);
      };
      window.__v124subsOK = subsOK;
    } catch (e) {}
  }

  function boot() {
    if (!install()) setTimeout(install, 300);
    gateSubs();
    setTimeout(gateSubs, 800);
    setTimeout(gateSubs, 2000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', boot);
})();

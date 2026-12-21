/* مسيرة نجم V145 — التحكم في المسيرة: المدرب بيقرر (قاعدة ١٢-١٢، اتقفلت ١٤-١٢)
   ---------------------------------------------------------------------------
   الجزء اللي كان ناقص من قاعدة «التحكم حسب الوضع»:
     • في المسيرة شاشة ما قبل الماتش مابتعرضش اختيار تحكم خالص — السطر بيقول
       «التشكيلة والتحكم: المدرب بيقرر»، والاختيار القديم (لاعبي بس / الفريق كله) بيتشال.
     • الماتش في المسيرة مقفول على لاعبك دايمًا، حتى لو فيه إعداد قديم محفوظ
       (cmode=2 مع cmodeSet=1) — القفل مابيتفتحش بيه.
   مش بنلمس كلاسيك/كأس/بطولات/كن مدرب: افتراضياتهم مقاسة صح وبتفضل زي ما هي.
   ملف مستقل: بيلفّ openPre وbeginMatch (نفس طريقة v122) ومابيعدّلش أي ملف تاني. */
(function () {
  'use strict';

  var COACH_TXT = 'التشكيلة والتحكم: المدرب بيقرر';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function inCareer() {
    try { return !!(typeof App !== 'undefined' && App && App.c); } catch (e) { return false; }
  }
  function inCoachMode() {
    try { return !!(window.__v122 && window.__v122.mode && window.__v122.mode() === 'coach'); } catch (e) { return false; }
  }

  /* ١) شاشة ما قبل الماتش في المسيرة: نشيل الاختيار ونسيب سطر المدرب */
  function applySeg() {
    if (!inCareer()) return;
    var ctl = $('preCtl');
    if (!ctl) return;
    var lb = ctl.previousElementSibling;
    if (lb && lb.classList && lb.classList.contains('lbl')) lb.textContent = COACH_TXT;
    if (ctl.parentNode) ctl.parentNode.removeChild(ctl);
  }

  /* ٢) القفل: لاعبك بس، والاختيار المحفوظ القديم ما بيفتحوش */
  function enforce(m) {
    if (!m || !m.human || !m.t) return;
    if (!inCareer() || inCoachMode()) return;
    var h = m.human;
    h.auto = false;
    h.lock = true;
    var t = m.t[h.team | 0] || m.t[0];
    if (!t || !t.pl || !t.pl.length) return;
    var star = (t.star && !t.star.off) ? t.star : null;
    h.ctrl = star || t.pl.filter(function (p) { return p.role !== 'GK'; })[0] || t.pl[0] || null;
    window.__v145CareerLock = true;
  }

  var _open = window.openPre;
  if (typeof _open === 'function') {
    var wrappedOpen = function () {
      var r;
      try { r = _open.apply(this, arguments); }
      finally { try { applySeg(); } catch (e) {} }
      return r;
    };
    wrappedOpen.__v145 = 1;
    window.openPre = wrappedOpen;
  }

  var _bm = window.beginMatch;
  if (typeof _bm === 'function') {
    var wrappedBM = function (m) {
      var r;
      try { r = _bm.apply(this, arguments); }
      finally { try { enforce(m); } catch (e) {} }
      return r;
    };
    wrappedBM.__v145 = 1;
    window.beginMatch = wrappedBM;
  }

  window.__v145 = { applySeg: applySeg, enforce: enforce, coachTxt: COACH_TXT };
})();

/* مسيرة نجم V122 — نموذج التحكم حسب الوضع (طلب أيمن، ١٢-١٢ ٤:٢٨)
   ---------------------------------------------------------------------------
   التلاتة أنظمة منفصلة، وكل واحد له افتراضي مختلف:
     • كن مدرب: بيتحكم في الفريق كله — عمره ما يتقفل على لاعب واحد.
     • كن أسطورة (المسيرة): الافتراضي لاعب واحد (اللاعب اللي بدأ بيه)، وفيه اختيار «الفريق كله».
     • مباريات كلاسيكية / كأس / بطولات: الافتراضي الفريق كله.
   الاختيار اليدوي من شاشة ما قبل الماتش (cmode) بيتحترم لو اللاعب غيّره بنفسه (cmodeSet).
   ملف مستقل: مفيش أي لمس لمنطق الماتش. بيقرا الوضع من الشاشة اللي فتحت الماتش + من App.c. */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function S() { try { return (typeof App !== 'undefined' && App && App.settings) ? App.settings : null; } catch (e) { return null; } }

  var _show = window.show;
  if (typeof _show === 'function') {
    window.show = function (id) {
      try { window.__v122Prev = (document.querySelector('.screen.on') || {}).id || window.__v122Prev; } catch (e) {}
      return _show.apply(this, arguments);
    };
  }

  function mode() {
    try {
      if (window.__v122Prev === 'scr-coach') return 'coach';
      if (typeof App !== 'undefined' && App && App.c) return 'legend';
    } catch (e) {}
    return 'team';
  }

  function wireManual() {
    try {
      var el = $('preCtl');
      if (!el || el.__v122) return;
      el.__v122 = 1;
      el.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-ctl]') : null;
        if (!b) return;
        var s = S();
        if (s) s.cmodeSet = 1;
      }, true);
    } catch (e) {}
  }

  function decide() {
    var s = S() || {};
    var cm = Number(s.cmode) === 2 ? 2 : 1;
    var set = !!s.cmodeSet;
    var md = mode();
    if (md === 'coach') return { lock: false, why: 'coach' };
    if (md === 'legend') return { lock: !(set && cm === 2), why: 'legend' };
    return { lock: set && cm === 1, why: 'team' };
  }

  function apply(m) {
    if (!m || !m.human || !m.t) return;
    var d = decide();
    var h = m.human;
    h.auto = false;
    h.lock = !!d.lock;
    var t = m.t[h.team | 0] || m.t[0];
    if (h.lock) {
      var star = (t.star && !t.star.off) ? t.star : null;
      h.ctrl = star || (t.pl.filter(function (p) { return p.role !== 'GK'; })[0]) || t.pl[0] || null;
    }
    window.__v122Mode = d.why;
  }

  var _bm = window.beginMatch;
  if (typeof _bm === 'function') {
    window.beginMatch = function (m) {
      var r = _bm.apply(this, arguments);
      try { apply(m); } catch (e) {}
      return r;
    };
  }

  function boot() {
    wireManual();
    setInterval(wireManual, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.__v122 = { mode: mode, decide: decide, apply: apply };
})();

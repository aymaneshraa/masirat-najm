/* مسيرة نجم V121 — قائمة الإيقاف: تبديل الفريق اللي بتلعبه + زرار الانسحاب على الجنب
   طلب أيمن (١٢-١٢ ٤:٢٠): «قائمة الإيقاف تبقى إعدادات، والاختيار الوحيد فيها هو الفريق اللي بتلعبه»،
   «شيل صفّ التحكم»، «الانسحاب يروح على الجنب»، «القائمة تظهر كلها مرة واحدة من غير حركة».
   قاعدة الاتحاد: التبديل في الماتش السريع بس — ممنوع في الكأس والبطولات وكن مدرب وكن أسطورة والتدريب
   (عشان مايقدرش يلعب على الفريقين ويظبّط النتيجة).
   ملف مستقل: مفيش أي لمس لمنطق الماتش. */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function EN() { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); }
  function T(ar, en) { return EN() ? en : ar; }
  var GOLD = '#E7BE4C';

  var CSS = [
    /* تظهر مرة واحدة: مفيش أنيميشن ولا ترانزيشن على القائمة ولا جواها */
    '#pause, #pause *{transition:none !important;animation:none !important;opacity:1 !important;transform:none !important}',
    /* الانسحاب على الجنب (مش في نص القائمة): زرار صغير على طرف الكارت الشمال */
    '#pause #paQuit{position:static;align-self:flex-end;width:auto;min-width:0;max-width:none;margin:2px 0 0;',
    '  padding:6px 13px;font-size:11.5px;opacity:.9;background:rgba(255,255,255,.05)}',
    /* صفّ تبديل الفريق */
    '#pause #v121side{display:flex;align-items:center;justify-content:center;gap:8px;margin:2px 0 6px;width:100%}',
    '#pause #v121side .lb{display:inline-block;width:auto;height:auto;background:none;box-shadow:none;padding:0;',
    '  font:700 12px Changa,sans-serif;color:#A99D86;white-space:nowrap}',
    '#pause #v121side .sw{display:flex;gap:6px;width:auto;height:auto;background:none}',
    '#pause #v121side button{font:800 12px Changa,sans-serif;padding:6px 12px;border-radius:999px;border:0;cursor:pointer;',
    '  background:rgba(255,255,255,.07);color:#F6F1E6;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}',
    '#pause #v121side button.on{background:linear-gradient(180deg,#F3D67A,#C99A2B);color:#12100A;box-shadow:none}',
    '#pause #v121cam{display:flex;align-items:center;justify-content:center;gap:6px;margin:2px 0 6px;width:100%;flex-wrap:wrap}',
    '#pause #v121cam .lb{display:inline-block;width:auto;height:auto;background:none;box-shadow:none;padding:0;',
    '  font:700 12px Changa,sans-serif;color:#A99D86;white-space:nowrap}',
    '#pause #v121cam .sw{display:flex;gap:5px;width:auto;height:auto;background:none;flex-wrap:wrap;justify-content:center}',
    '#pause #v121cam button{font:800 11px Changa,sans-serif;padding:5px 9px;border-radius:999px;border:0;cursor:pointer;',
    '  background:rgba(255,255,255,.07);color:#F6F1E6;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}',
    '#pause #v121cam button.on{background:linear-gradient(180deg,#F3D67A,#C99A2B);color:#12100A;box-shadow:none}',
    /* (٤:٢٦) «التبديلات» بتفتح لوحة التبديلات الحقيقية (اللي في app.js) على الشاشة كلها
       بدل ما تبقى قايمة صغيرة جوه كارت الإيقاف — نفس اللوحة، مش نسخة تانية */
    '#pause.v121subs .pcard{width:min(96vw,980px);max-width:96vw;max-height:94vh;padding:10px 14px}',
    '#pause.v121subs .pcard > *:not(#subPanel){display:none !important}',
    '#pause.v121subs #subPanel{display:block;max-height:86vh;overflow:auto}',
    '#pause.v121subs #subPanel .subrow{min-height:34px;font-size:14px}',
    '#pause.v121subs #subPanel .subh{font-size:12px}',
    '#pause.v121subs #subPanel .ttl{font-size:17px}'
  ].join('\n');

  function injectCSS() {
    if ($('v121CSS')) return;
    var st = document.createElement('style');
    st.id = 'v121CSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  /* الماتش السريع بس: مش مسيرة (App.c)، مش تدريب، والمسابقة «ماتش ودي» */
  function isQuick() {
    try {
      var m = (typeof App !== 'undefined' && App) ? App.match : null;
      if (!m || !m.human) return false;
      if (typeof App !== 'undefined' && App.c) return false;
      try { if (window.MNTrain && MNTrain.state && MNTrain.state.on) return false; } catch (e) {}
      var comp = String(m.comp || '');
      return comp.indexOf('ماتش ودي') === 0 || comp.indexOf('ودية') >= 0;
    } catch (e) { return false; }
  }

  function sideRow() {
    var p = $('pause');
    if (!p) return null;
    var row = $('v121side');
    if (row) return row;
    row = document.createElement('div');
    row.id = 'v121side';
    p.appendChild(row);
    return row;
  }

  function switchTo(idx) {
    var m = (typeof App !== 'undefined' && App) ? App.match : null;
    if (!m || !m.human || !m.t || !m.t[idx]) return;
    var h = m.human;
    if (h.team === idx) return;
    h.team = idx;
    h.auto = false;
    h.lock = false;
    h.charge = -1; h.crossCharge = -1; h.fin = false; h.chip = false;
    var t = m.t[idx];
    /* الفريق اللي بيسيبه: الذكاء الاصطناعي بياخده على طول (مفيش أي فلاج تاني بيتغيّر) */
    h.ctrl = (t.star && !t.star.off ? t.star : (t.pl.filter(function (q) { return q.role !== 'GK'; })[0] || t.pl[0])) || null;
    try { if (typeof Input !== 'undefined' && Input.clear) Input.clear(); } catch (e) {}
    refresh();
    try { if (typeof toast === 'function') toast(T('بقت تلعب بـ', 'Now playing as ') + (t.short || t.name)); } catch (e) {}
  }

  var CAMS = ['بث تلفزيوني', 'قريبة', 'واسعة', 'ورا لاعبي', 'تكتيكية'];
  function CAMS_EN() { return ['Broadcast', 'Close', 'Wide', 'Behind players', 'Tactical']; }
  function camRow() {
    var p = $('pause');
    if (!p) return null;
    var row = $('v121cam');
    if (row) return row;
    row = document.createElement('div');
    row.id = 'v121cam';
    p.appendChild(row);
    return row;
  }
  function camSet(n) {
    try {
      if (typeof App === 'undefined' || !App.settings) return;
      App.settings.cam = (n | 0) % 5;
      try { if (typeof store === 'function') store(); } catch (e) {}
      var m = App.match;
      if (m) m.banner = { t: T('الكاميرا: ', 'Camera: ') + (EN() ? CAMS_EN()[App.settings.cam] : CAMS[App.settings.cam]), life: 1.2, small: true };
    } catch (e) {}
    camRefresh();
  }
  function camRefresh() {
    var row = camRow();
    if (!row) return;
    var cur = 0;
    try { cur = ((+((App.settings || {}).cam) || 0) % 5 + 5) % 5; } catch (e) {}
    var names = EN() ? CAMS_EN() : CAMS;
    var html = '<span class="lb">' + T('الكاميرا', 'Camera') + '</span><span class="sw">';
    for (var i = 0; i < names.length; i++) html += '<button type="button" data-c="' + i + '" class="' + (i === cur ? 'on' : '') + '">' + names[i] + '</button>';
    html += '</span>';
    if (row.__h !== html) { row.innerHTML = html; row.__h = html; }
  }

  /* (٤:٢٩) التبديلات بتاعته في الماتش السريع والكأس وكن مدرب — في كن أسطورة هو لاعب واحد
     والمدرب/الذكاء الاصطناعي هو اللي بيبدّل، فالصفّ بيتخفي هناك */
  function subsAllowed() {
    try {
      if (typeof App === 'undefined' || !App) return false;
      var m = App.match || null;
      var modes = [App.mode, m && m.mode, window.__MN_MODE].map(function (v) { return String(v || '').toLowerCase(); });
      var allowed = ['quick', 'cup', 'coach', 'tournament', 'continental'];
      /* أي إشارة صريحة لوضع مباراة مسموح تتغلب على قيمة قديمة متبقية من مسيرة سابقة. */
      if (App.quick || modes.some(function (v) { return allowed.indexOf(v) >= 0; })) return true;
      if (modes.some(function (v) { return v === 'career' || v === 'train'; })) return false;
      if (App.c) return false;
      if (window.__v122 && typeof window.__v122.mode === 'function' && window.__v122.mode() === 'legend') return false;
      return !!(m && m.human && m.t && m.t[m.human.team]);
    } catch (e) { return false; }
  }
  function syncSubs() {
    try {
      var b = $('paSubs');
      if (!b) return;
      var ok = subsAllowed();
      b.style.display = ok ? '' : 'none';
      if (!ok) { var sp = $('subPanel'); if (sp) { sp.innerHTML = ''; sp.style.display = 'none'; } }
    } catch (e) {}
  }

  function refresh() {
    var m = (typeof App !== 'undefined' && App) ? App.match : null;
    var row = sideRow();
    try { syncSubs(); } catch (e) {}
    if (!row || !m || !m.t) return;
    if (!isQuick()) { row.style.display = 'none'; row.innerHTML = ''; return; }
    var h = m.human || {};
    var a = m.t[0], b = m.t[1];
    var act = (h.team | 0) === 1 ? 1 : 0;
    var html = '<span class="lb">' + T('الفريق اللي بتلعبه', 'Your side') + '</span><span class="sw">' +
      '<button type="button" data-s="0" class="' + (act === 0 ? 'on' : '') + '">' + (a.short || a.name) + '</button>' +
      '<button type="button" data-s="1" class="' + (act === 1 ? 'on' : '') + '">' + (b.short || b.name) + '</button>' +
      '</span>';
    if (row.__h !== html) { row.innerHTML = html; row.__h = html; }
    row.style.display = 'flex';
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    /* «التحكم» بتتشال من قائمة الإيقاف (بطلب أيمن) */
    try { var hp = $('paHelp'); if (hp && hp.parentNode) hp.parentNode.removeChild(hp); } catch (e) {}
    try { var hpanel = $('helpP'); if (hpanel) hpanel.style.display = 'none'; } catch (e) {}
    /* صفّ تبديل الفريق بيتحط قبل «كمّل الماتش» */
    try {
      var p = $('pause');
      var row = sideRow();
      /* الصفّ بيتحط جوه نفس الكارت بتاع الأزرار — قبل «كمّل الماتش» بالظبط */
      var anchor = $('paRes');
      if (row && anchor && anchor.parentNode) anchor.parentNode.insertBefore(row, anchor);
      else if (p && row && row.nextSibling !== p.firstChild) p.insertBefore(row, p.firstChild);
      var cr = camRow();
      if (cr && row && row.parentNode) { if (row.nextSibling !== cr) row.parentNode.insertBefore(cr, row.nextSibling); }
      if (cr) cr.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-c]') : null;
        if (b) camSet(+b.getAttribute('data-c'));
      });
      try {
        var seg = $('btnLookSegP');
        var fld = seg && seg.closest ? seg.closest('.field') : null;
        if (fld && fld.parentNode) fld.parentNode.removeChild(fld);
        else if (seg && seg.parentNode && seg.parentNode.parentNode) seg.parentNode.parentNode.removeChild(seg.parentNode);
      } catch (e) {}
      if (p && row) {
        row.addEventListener('click', function (e) {
          var b = e.target && e.target.closest ? e.target.closest('button[data-s]') : null;
          if (!b) return;
          switchTo(+b.getAttribute('data-s'));
        });
      }
    } catch (e) {}
    /* (٥:١١) اتشال الـMutationObserver: كان بيعمل لوب لا نهائي (٨٠٣٧ نداء في ٣ ثواني) لما #pause
       يفقد كلاس «on» — ده كان سبب إن «كمّل الماتش» بيعلّق اللعبة. التحديث بقى من v123 كل ٣٠٠ مللي. */
    try { window.__v121 = { refresh: refresh, camRefresh: camRefresh, syncSubs: syncSubs, isQuick: isQuick }; } catch (e) {}
    /* «التبديلات» = اللوحة الحقيقية على الشاشة كلها */
    try {
      var sb = $('paSubs'), sp = $('subPanel'), pz = $('pause');
      if (sb && sp && pz) {
        sb.addEventListener('click', function () {
          setTimeout(function () {
            try { if (sp.innerHTML && getComputedStyle(sp).display !== 'none') pz.classList.add('v121subs'); } catch (e) {}
          }, 30);
        });
        /* (٥:١١) الـobservers الاتنين اتشالوا (كانوا بيلفّوا في لوب مع كلاس «on») —
           v123 بيقفل اللوحة ويرجّع القائمة لشكلها كل ٣٠٠ مللي. */
      }
    } catch (e) {}
    refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', boot);
})();

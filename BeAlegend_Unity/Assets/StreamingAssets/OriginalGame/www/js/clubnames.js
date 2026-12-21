/* (v1) أسماء الأندية من غير كلمة اللون — ملف إضافي واحد (js/clubnames.js)
   "ليفربول الأحمر" بقت "ليفربول" و"ريال مدريد الأبيض" بقت "ريال مدريد" و"تشيلسي الأزرق" بقت "تشيلسي".
   الملف بيتحمّل بعد js/real.js على طول، يعني قبل أي حاجة بتقرأ الأسماء، وبيعمل 5 حاجات:
   1) بيشيل كلمة اللون من آخر اسم كل نادي في REAL و REAL_D2 و REAL_X. المنتخبات (REAL_NAT) زي ما هي.
   2) أي اسم بعد شيل اللون بيبقى زي نادي تاني في بلد تانية (الأهلي المصري × الأهلي السعودي) بيتفرّق بالبلد،
      لأن الشعار ونمط القميص وبيانات النجوم كلها مفتاحة بالاسم في اللعبة كلها.
   3) كل الخرايط المفتاحة بالاسم بتفضل شغالة: الشعار CREST_DATA، نمط القميص KITPAT، بيانات النجوم REALIDX،
      وقاموس الإنجليزي. الاسم الجديد بيتضاف جانب الاسم القديم، فمفيش أي لوكاب بيفشل والحفظ القديم بيفضل مقروء.
   4) حفظ المسيرة الشغال بيتنقل للاسم الجديد: أندية الدوري والكأس والقارة والاختصارات وأسماء الأبطال،
      وتشكيلات اللاعيبة المخزّنة بتفضل زي ما هي (بتتنقل على الاسم الجديد مش بتتمسح).
   5) فرق آسيا المثبتة في season.js (أوراوا الأحمر، كاواساكي الأزرق ...) بتتسمى من غير لون برضه.
   مفيش لمس لأي ملف تاني ومفيش تغيير في مفاتيح الحفظ. */
(function () {
  'use strict';
  if (typeof REAL === 'undefined') return;

  /* كلمات اللون اللي بتتشاف في آخر اسم النادي */
  var COL = { 'الأحمر': 1, 'الأبيض': 1, 'الأزرق': 1, 'الأسود': 1, 'الأخضر': 1, 'الأصفر': 1, 'البرتقالي': 1, 'البنفسجي': 1, 'الرمادي': 1, 'السماوي': 1, 'العنابي': 1, 'البني': 1, 'الذهبي': 1, 'الوردي': 1 };

  /* الأسماء اللي بعد شيل اللون بتبقى مكررة على نادي تاني: بنفرّقها بالبلد (ومكتوبة بنفس صيغة النادي) */
  var QUAL = {
    'SA|الأهلي الأخضر': 'الأهلي السعودي',
    'AE|النصر الأزرق': 'النصر الإماراتي',
    'KW|القادسية الأصفر': 'القادسية الكويتي',
    'LB|النجمة الأحمر': 'النجمة اللبنانية',
    'AE|الوحدة العنابي': 'الوحدة الإماراتية',
    'SY|الوحدة الأبيض': 'الوحدة السورية',
    'JO|الجزيرة الأزرق': 'الجزيرة الأردنية',
    'KW|العربي الأخضر': 'العربي الكويتي',
    'MX|سانتوس الأحمر': 'سانتوس المكسيكي'
  };
  var ENQ = { 'السعودي': 'Saudi', 'الإماراتي': 'UAE', 'الإماراتية': 'UAE', 'الكويتي': 'Kuwait', 'اللبنانية': 'Lebanon', 'السورية': 'Syria', 'الأردنية': 'Jordan', 'المكسيكي': 'Mexico' };

  var RENAME = {};   /* الاسم القديم ← الاسم الجديد */
  var NSHORT = {};   /* الاسم القديم ← الاختصار الجديد */
  var SKIPPED = [];  /* أسماء ما اتغيّرتش عشان كانت هتتصادم */

  function lastWord(s) { var w = String(s == null ? '' : s).trim().split(' '); return w.length > 1 ? w[w.length - 1] : ''; }
  function isColour(w) { return !!COL[w]; }
  function strip(s) { var w = String(s == null ? '' : s).trim().split(' '); if (w.length < 2 || !COL[w[w.length - 1]]) return String(s == null ? '' : s); return w.slice(0, -1).join(' '); }

  /* ---- 1) الأسماء الجديدة ---- */
  var LISTS = [REAL];
  if (typeof REAL_D2 !== 'undefined') LISTS.push(REAL_D2);
  if (typeof REAL_X !== 'undefined') LISTS.push(REAL_X);

  var taken = Object.create(null);   /* كل الأسماء الموجودة حاليًا: عشان نضمن إن الاسم الجديد مش بيتصادم */
  var rows = [];
  var li, cc, arr, i, r;
  for (li = 0; li < LISTS.length; li++) {
    var L = LISTS[li];
    if (!L) continue;
    for (cc in L) {
      arr = L[cc];
      if (!arr || !arr.length) continue;
      for (i = 0; i < arr.length; i++) {
        r = arr[i];
        if (!r || !r[0]) continue;
        taken[r[0]] = 1;
        rows.push({ cc: cc, row: r });
      }
    }
  }
  if (typeof REAL_NAT !== 'undefined') {
    for (var nc in REAL_NAT) {
      var na = REAL_NAT[nc];
      for (var j = 0; j < (na ? na.length : 0); j++) if (na[j] && na[j][0]) taken[na[j][0]] = 1;
    }
  }

  for (var k = 0; k < rows.length; k++) {
    var row = rows[k].row, old = row[0];
    if (!isColour(lastWord(old))) continue;         /* اسم من غير لون في آخره: ما بيتلمسش */
    var neu = QUAL[rows[k].cc + '|' + old] || strip(old);
    if (!neu || neu === old) continue;
    if (taken[neu]) { SKIPPED.push(old); continue; } /* احتياط: لو الاسم الجديد مكرر وما فيش تفريق، الاسم بيفضل زي ما هو */
    taken[neu] = 1;
    var sh = row[6];
    var nsh = (sh && !isColour(lastWord(sh))) ? sh : (strip(sh) || neu);
    row[0] = neu;
    row[6] = nsh;
    RENAME[old] = neu;
    NSHORT[old] = nsh;
  }

  /* ---- 2) الخرايط المفتاحة بالاسم ---- */
  function aliasMap(M) {
    if (!M) return;
    for (var o in RENAME) {
      var n = RENAME[o];
      if (M[n] === undefined && M[o] !== undefined) M[n] = M[o];
    }
  }
  try { aliasMap(typeof CREST_DATA !== 'undefined' ? CREST_DATA : null); } catch (e) {}
  try { aliasMap(typeof KITPAT !== 'undefined' ? KITPAT : null); } catch (e) {}
  try {
    if (typeof REALIDX !== 'undefined') {
      for (var o2 in RENAME) {
        var n2 = RENAME[o2];
        if (REALIDX[o2] && REALIDX[n2] === undefined) REALIDX[n2] = REALIDX[o2];
        if (REALIDX[n2] && NSHORT[o2]) REALIDX[n2].short = NSHORT[o2];
      }
    }
  } catch (e) {}

  /* ---- 3) الإنجليزي: الاسم الجديد ياخد نفس الترجمة من غير كلمة اللون ---- */
  try {
    var I = window.I18N;
    if (I && I.en && I.ex && I.add) {
      var add = {}, any = 0;
      for (var o3 in RENAME) {
        var n3 = RENAME[o3];
        if (I.ex[n3] !== undefined) continue;
        var base = strip(o3), v = I.ex[base];
        if (v === undefined) continue;
        var extra = (n3.indexOf(base + ' ') === 0) ? n3.slice(base.length + 1) : '';
        if (extra && ENQ[extra]) v = v + ' ' + ENQ[extra];
        add[n3] = v;
        any = 1;
      }
      if (any) I.add(add);
    }
  } catch (e) {}

  /* ---- 4) حفظ المسيرة الشغال: نفس الأندية بالاسم الجديد ---- */
  function fixSave(c, W) {
    if (!c || !W || W.cn1) return;
    W.cn1 = 1;
    var hit = 0;
    var nm = function (n) { return (n && RENAME[n]) || n; };
    var fix = function (x) {
      if (!x || !x.name) return;
      var n = RENAME[x.name];
      if (!n) return;
      x.name = n; hit = 1;
      var ix = (typeof REALIDX !== 'undefined') ? REALIDX[n] : null;
      if (ix) { x.short = ix.short; x.kitArr = ix.kit; x.real = true; }
    };
    try {
      for (var key in W.lg) {
        var Lg = W.lg[key];
        if (!Lg) continue;
        if (Lg.clubs) Lg.clubs.forEach(fix);
        if (Lg.up) Lg.up = Lg.up.map(nm);
        if (Lg.down) Lg.down = Lg.down.map(nm);
        if (Lg.champ) Lg.champ = nm(Lg.champ);
      }
      if (c.league && c.league.teams) c.league.teams.forEach(fix);
      fix(c.club);
      if (c.cup) { if (c.cup.teams) c.cup.teams.forEach(fix); if (c.cup.winner) c.cup.winner = nm(c.cup.winner); }
      if (c.cont) { if (c.cont.teams) c.cont.teams.forEach(fix); if (c.cont.winner) c.cont.winner = nm(c.cont.winner); }
      if (W.stars) for (var s = 0; s < W.stars.length; s++) { var st = W.stars[s]; if (st && st.club) st.club = nm(st.club); }
      /* تشكيلات اللاعيبة المخزّنة بتتنقل للاسم الجديد بدل ما تتمسح، عشان مسيرته تكمل زي ما هي */
      if (W.sq) {
        for (var o in W.sq) {
          var n2 = nm(o);
          if (n2 !== o) { if (!W.sq[n2]) W.sq[n2] = W.sq[o]; delete W.sq[o]; }
        }
      }
      if (hit && c.league) delete c.league.sc;
    } catch (e) {}
  }
  try {
    if (typeof window.wInit === 'function' && !window.wInit.__cn) {
      var _wInit = window.wInit;
      var wrapped = function (c) { var W = _wInit.apply(this, arguments); try { fixSave(c, W); } catch (e) {} return W; };
      wrapped.__cn = 1;
      window.wInit = wrapped;
    }
  } catch (e) {}

  /* ---- 5) فرق آسيا المثبتة في season.js (أوراوا الأحمر، كاواساكي الأزرق ...) بتتسمى من غير لون برضه.
     season.js بيتحمّل بعد الملف ده، فالربط بيتم لما الصفحة تخلص تحميل (وقبل أي ماتش) ---- */
  function wrapSeason() {
    try {
      if (typeof window.contAfterGroups === 'function' && !window.contAfterGroups.__cn) {
        var _ca = window.contAfterGroups;
        var wrapCA = function (K) {
          var out = _ca.apply(this, arguments);
          try {
            if (K && K.teams) for (var t = 0; t < K.teams.length; t++) {
              var tm = K.teams[t];
              if (tm && tm.name) { var sn = strip(tm.name); if (sn && sn !== tm.name) tm.name = sn; }
            }
          } catch (e) {}
          return out;
        };
        wrapCA.__cn = 1;
        window.contAfterGroups = wrapCA;
        try { if (window.CLUB_NAMES) window.CLUB_NAMES.seasonWrapped = true; } catch (e) {}
      }
    } catch (e) {}
  }
  try { wrapSeason(); } catch (e) {}
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapSeason); } catch (e) {}
  try { window.addEventListener('load', wrapSeason); } catch (e) {}

  /* للمراجعة في الكونسول */
  window.CLUB_NAMES = { rename: RENAME, short: NSHORT, skipped: SKIPPED, count: Object.keys(RENAME).length };
})();

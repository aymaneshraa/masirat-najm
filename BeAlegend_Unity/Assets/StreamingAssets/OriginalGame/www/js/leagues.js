/* (v1) هيكل الدوريات: الدرجة التانية المصرية بدل الدرجات الرابعة والتالتة + بداية المسيرة (نادي محلي أو نادي كبير)
   ملف إضافي واحد (js/leagues.js) بيتحمّل بعد js/clubnames.js، وبيكمّل عليه (مش بيشيله).
   بيعمل 6 حاجات:
   1) REAL_D2.EG بقت الدوري المصري الدرجة التانية: 18 نادي حقيقي بدل 4 أندية + أندية مولّدة.
   2) الدرجات الرابعة والتالتة اتشالت: الدوري المحلي بقى درجتين بس — الدرجة التانية (المحطة الأولى) والدوري الممتاز.
      أي حفظ قديم كان في الدرجة التالتة أو الرابعة بينزل على الدرجة التانية لوحده.
   3) شعارات ونمط قمصان وأسماء إنجليزي لكل نادي جديد، ومفاتيح REALIDX بتاعته.
   4) الدرجة التانية هي آخر درجة: مفيش هبوط منها، والصعود منها للممتاز.
   5) شاشة بداية المسيرة: اختيار «نادي محلي (الدرجة التانية)» أو «نادي كبير» من أي دوري كبير.
   6) سلم المحطات في شاشة المسيرة بقى 6 محطات، والكأس ووضع المدرب بيقروا الدرجة التانية كدوري.
   مفيش لمس لأي ملف تاني، ولا لمفاتيح الحفظ، ولا لـ ads.js/guard.js. */

(function () {
  'use strict';
  if (typeof REAL === 'undefined' || typeof REAL_D2 === 'undefined' || typeof tierInfo !== 'function') return;

  /* ============ 1) الدوري المصري الدرجة التانية — 18 نادي ============
     كل نادي: [الاسم، التقييم، لون القميص، لون الشورت، لون الشراب، النجوم، الاختصار]
     الأندية اللي في الدوري الممتاز في اللعبة (القناة، بترول أسيوط، أبو قير للأسمدة) مش هنا عشان مفيش تكرار. */
  var EG2 = [
    ['الإسماعيلي', 60, '#FFD100', '#C8102E', '#FFD100', '', 'الإسماعيلي'],
    ['حرس الحدود', 58, '#0B6E3A', '#FFFFFF', '#0B6E3A', '', 'حرس الحدود'],
    ['فاركو', 57, '#1E5AA8', '#FFFFFF', '#1E5AA8', '', 'فاركو'],
    ['كهرباء الإسماعيلية', 56, '#FFD100', '#0B3D91', '#FFD100', '', 'الكهرباء'],
    ['بلدية المحلة', 56, '#0B8F4D', '#FFFFFF', '#0B8F4D', '', 'البلدية'],
    ['الترسانة', 55, '#C8102E', '#FFD100', '#C8102E', '', 'الترسانة'],
    ['المنصورة', 55, '#0B8F4D', '#FFFFFF', '#0B8F4D', '', 'المنصورة'],
    ['أسوان', 55, '#1E5AA8', '#FFFFFF', '#1E5AA8', '', 'أسوان'],
    ['الاتصالات', 54, '#0B4EA2', '#FFFFFF', '#0B4EA2', '', 'الاتصالات'],
    ['طنطا', 54, '#C8102E', '#FFFFFF', '#C8102E', '', 'طنطا'],
    ['السكة الحديد', 54, '#111111', '#FFD100', '#111111', '', 'السكة'],
    ['بروكسي', 53, '#F58220', '#111111', '#F58220', '', 'بروكسي'],
    ['الداخلية', 53, '#0B6E3A', '#FFFFFF', '#0B6E3A', '', 'الداخلية'],
    ['الإنتاج الحربي', 53, '#F2C200', '#111111', '#F2C200', '', 'الإنتاج'],
    ['راية', 52, '#1446A0', '#FFFFFF', '#1446A0', '', 'راية'],
    ['لافيينا', 52, '#5B2C83', '#FFFFFF', '#5B2C83', '', 'لافيينا'],
    ['ديروط', 52, '#B5121B', '#FFFFFF', '#B5121B', '', 'ديروط'],
    ['مالية كفر الزيات', 51, '#0B8F4D', '#FFD100', '#0B8F4D', '', 'كفر الزيات']
  ];
  /* لو نادي في القايمة دي موجود كمان في الدوري الممتاز، بنشيله من هنا عشان مفيش اسم متكرر */
  var inPrem = {};
  (REAL.EG || []).forEach(function (r) { if (r && r[0]) inPrem[r[0]] = 1; });
  EG2 = EG2.filter(function (r) { return !inPrem[r[0]]; });

  /* الأسماء الإنجليزية */
  var EG2_EN = {
    'الإسماعيلي': 'Ismaily', 'حرس الحدود': 'Haras El Hodoud', 'فاركو': 'Farco',
    'كهرباء الإسماعيلية': 'Kahraba Ismailia', 'بلدية المحلة': 'Baladeyet El Mahalla',
    'الترسانة': 'Tersana', 'المنصورة': 'El Mansoura', 'أسوان': 'Aswan',
    'الاتصالات': 'Telecom Egypt', 'طنطا': 'Tanta', 'السكة الحديد': 'El Sekka El Hadid',
    'بروكسي': 'Proxy', 'الداخلية': 'El Dakhlia', 'الإنتاج الحربي': 'El Entag El Harby',
    'راية': 'Raya', 'لافيينا': 'La Viena', 'ديروط': 'Dairut',
    'مالية كفر الزيات': 'Maleyat Kafr El Zayat'
  };

  /* الشعارات: [شكل، رمز، نوع التلوين، اللون الأساسي، اللون التاني] — شكل رمزي بألوان النادي زي باقي اللعيبة */
  var SYM = [1, 2, 4, 6, 7, 9, 10, 11, 0, 3, 5, 8];
  var SHAPE = [0, 1, 2, 3, 4, 5];

  REAL_D2.EG = EG2;
  /* نسخة تحت اسم دوري مستقل، عشان شاشة التعديل (edit.js) تلاقي فرق الدرجة التانية
     زي أي دوري تاني وتقدر تعدّل أسماءها وتقييماتها */
  try {
    if (typeof REAL !== 'undefined' && !REAL.EG2) {
      /* مخفي من العدّ: كده مفيش نادي من الدرجة التانية بيتحط في بطولة قارية ولا في أي لستة بتلف على REAL */
      Object.defineProperty(REAL, 'EG2', { value: EG2, writable: true, configurable: true, enumerable: false });
    }
  } catch (e) {}

  /* بيانات الدوري كأنه بلد، عشان أي كود بيقرا CBY[cc] ما يقعش (اسم الدوري والعلم والقارة).
     مخفي من العدّ (non-enumerable) عشان ما يظهرش كمنتخب وطني ولا كبلد في أي لستة */
  try {
    if (typeof CBY !== 'undefined' && !CBY.EG2) {
      Object.defineProperty(CBY, 'EG2', {
        value: {
          c: 'EG2', n: 'الدوري المصري الدرجة التانية', nm: 'الدوري المصري الدرجة التانية',
          cont: 'af', flag: ['#FFD100', '#C8102E', '#111111'], dir: 'h', s: 0.5, style: 'ar',
          cities: ['الإسماعيلية', 'المحلة', 'طنطا', 'المنصورة', 'أسوان', 'السويس', 'بنها', 'دمنهور']
        },
        writable: true, configurable: true, enumerable: false
      });
    }
  } catch (e) {}

  /* ============ 2) الشعار ونمط القميص وبيانات النجوم لكل نادي جديد ============ */
  var i, r, nm, addEn = {};
  for (i = 0; i < EG2.length; i++) {
    r = EG2[i]; nm = r[0];
    try {
      if (typeof CREST_DATA !== 'undefined' && CREST_DATA[nm] === undefined) {
        CREST_DATA[nm] = [SHAPE[i % SHAPE.length], SYM[i % SYM.length], (i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 0), r[2], r[3]];
      }
    } catch (e) {}
    try {
      if (typeof REALIDX !== 'undefined') {
        REALIDX[nm] = { cc: 'EG', R: r[1], kit: [r[2], r[3], r[4]], short: r[6], stars: [] };
      }
    } catch (e) {}
    if (EG2_EN[nm]) addEn[nm] = EG2_EN[nm];
  }
  addEn['الدوري المصري الدرجة التانية'] = 'Egyptian Second Division';
  addEn['نادي محلي — الدرجة التانية'] = 'Local club - second division';
  addEn['نادي كبير'] = 'Big club';
  addEn['تبدأ مسيرتك فين؟'] = 'Where do you start?';
  addEn['الدوري المصري الدرجة التانية — اختار النادي'] = 'Egyptian Second Division - pick your club';
  addEn['اختار الدوري'] = 'Pick a league';
  addEn['اختار النادي اللي هتمضي له أول عقد'] = 'Pick the club for your first contract';
  addEn['الدرجة التانية'] = 'Second Division';
  /* «أول 3 بيصعدوا» — الرقم بيتغير، فبنستخدم نمط مش نص ثابت */
  try { if (window.I18N && I18N.add) I18N.add(addEn, [['أول {0} بيصعدوا', 'Top {0} promoted']]); } catch (e) {}

  /* الدوري ده يظهر في الكأس ووضع المدرب كدوري بيتختار منه
     (qtLeagues/qtClubs بيتعرّفوا في app.js اللي بيتحمّل بعد الملف ده، فبنربطهم بعد تحميل الصفحة) */
  try { if (typeof LG_TITLE !== 'undefined') LG_TITLE.EG2 = 'الدوري المصري الدرجة التانية'; } catch (e) {}
  function wrapQuick() {
    try {
      if (typeof window.qtLeagues === 'function' && !window.qtLeagues.__lg) {
        var _qtL = window.qtLeagues;
        var qL = function () {
          var a = _qtL.apply(this, arguments) || [];
          if (a.indexOf('EG2') < 0 && REAL_D2.EG && REAL_D2.EG.length) a = a.concat(['EG2']);
          return a;
        };
        qL.__lg = 1;
        window.qtLeagues = qL;
      }
      if (typeof window.qtClubs === 'function' && !window.qtClubs.__lg) {
        var _qtC = window.qtClubs;
        var qC = function (cc) {
          if (cc === 'EG2') {
            return (REAL_D2.EG || []).map(function (q) {
              return { name: q[0], short: q[6] || q[0], kitArr: [q[2], q[3], q[4]], R: q[1], cc: 'EG', real: true };
            });
          }
          return _qtC.apply(this, arguments);
        };
        qC.__lg = 1;
        window.qtClubs = qC;
      }
    } catch (e) {}
  }
  /* جدول الدوري: الدرجة التانية آخر درجة، فمفيش «آخر اتنين بيهبطوا» في هيدر الجدول */
  function wrapComps() {
    try {
      if (typeof window.renderComps !== 'function' || window.renderComps.__lg) return;
      var _rC = window.renderComps;
      var rC = function () {
        var r = _rC.apply(this, arguments);
        try {
          var app = (typeof App !== 'undefined') ? App : null;
          if (app && app.c && app.c.path && app.c.path.tier <= 2) {
            var sub = document.querySelector('#cpBody .sub');
            if (sub) {
              if (sub.innerHTML.indexOf('آخر اتنين بيهبطوا') >= 0) {
                sub.innerHTML = sub.innerHTML.replace(/ · آخر اتنين بيهبطوا/g, '');
              }
              /* عدد الصاعدين الحقيقي من الدرجة التانية (3 مع 20 فريق في الممتاز) */
              var upN = 2;
              try { upN = relegN(app.c, 3) || 2; } catch (e) {}
              if (upN > 2 && sub.innerHTML.indexOf('أول اتنين بيصعدوا') >= 0) {
                var en = !!(window.I18N && I18N.en);
                sub.innerHTML = sub.innerHTML.replace(/أول اتنين بيصعدوا/g, en ? ('Top ' + upN + ' promoted') : ('أول ' + upN + ' بيصعدوا'));
              }
            }
          }
        } catch (e) {}
        return r;
      };
      rC.__lg = 1;
      window.renderComps = rC;
    } catch (e) {}
  }

  /* شاشة التعديل (edit.js) بتاخد لستة الدوريات من qtLeagues وقت تحميلها،
     فبنزوّد دوري الدرجة التانية في نسختها من البيانات بنفسنا عشان يظهر فيها ويتعدّل عادي */
  /* شاشة الماتش السريع بتكتب تحت كل دوري «الدوري الممتاز · عدد الفرق»، فبنصلّح النص ده للدرجة التانية */
  function wrapQt() {
    try {
      if (typeof window.qtRender !== 'function' || window.qtRender.__lg) return;
      var _q = window.qtRender;
      var q = function () {
        var r = _q.apply(this, arguments);
        try {
          var d = document.querySelector('.qlg[data-cc="EG2"] .meta');
          if (d) d.textContent = 'الدرجة التانية · ' + (REAL_D2.EG || []).length;
        } catch (e) {}
        return r;
      };
      q.__lg = 1;
      window.qtRender = q;
    } catch (e) {}
  }

  function patchEdit() {
    try {
      if (!window.EDIT || !EDIT.orig || EDIT.__lg) return;
      var orig = EDIT.orig, changed = false, i, r, k;
      for (i = 0; i < EG2.length; i++) {
        r = EG2[i]; k = 'EG2|' + r[0];
        if (orig[k]) continue;
        orig[k] = { cc: 'EG2', row: r, name: r[0], R: +r[1] || EG2_BASE, short: r[6] || '', kit: [r[2], r[3], r[4]], stars: [] };
        changed = true;
      }
      EDIT.__lg = 1;
      if (changed && typeof EDIT.apply === 'function') EDIT.apply();
    } catch (e) {}
  }

  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapQuick);
    else wrapQuick();
    window.addEventListener('load', wrapQuick);
    /* wrapCreate/wrapComps كمان بعد تحميل app.js */
    var wrapLate = function () { wrapCreate(); wrapComps(); wrapReleg(); wrapQt(); patchEdit(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapLate);
    else wrapLate();
    window.addEventListener('load', wrapLate);
  } catch (e) {}

  /* ============ 3) درجتين محليين بس: الدرجة التانية والممتاز ============ */
  var DOM = ['الدوري المصري الدرجة التانية', 'الدوري المصري الدرجة التانية', 'الدوري المصري الدرجة التانية', 'الدوري المصري الممتاز'];
  try { for (var d = 0; d < 4; d++) if (typeof DOM_TIER !== 'undefined') DOM_TIER[d] = DOM[d]; } catch (e) {}

  var EG2_BASE = 52;
  var _tierInfo = window.tierInfo;
  window.tierInfo = function (path, t) {
    if (t < 2) t = 2;                       /* مفيش درجة رابعة ولا تالتة خلاص */
    var o = _tierInfo.call(this, path, t);
    try {
      if (o && o.domestic) {
        var home = (path && path.home) || 'EG';
        if (t === 2) {
          if (home === 'EG') { o.base = EG2_BASE; o.name = 'الدوري المصري الدرجة التانية'; o.short = 'الدرجة التانية'; }
        } else if (t === 3 && home === 'EG') {
          o.name = 'الدوري المصري الممتاز'; o.short = 'الدوري الممتاز';
        }
      }
    } catch (e) {}
    return o;
  };

  /* الدرجة التانية آخر درجة: مفيش هبوط منها (كان هيهبط لدرجة مش موجودة)
     relegN بيتعرّف في season.js اللي بيتحمّل بعد الملف ده، فبنربطه مع الباقي بعد التحميل */
  function wrapReleg() {
    try {
      if (typeof window.relegN !== 'function' || window.relegN.__lg) return;
      var _relegN = window.relegN;
      var rN = function (c, t) {
        try {
          var ti = tierInfo(c.path, t);
          if (ti && ti.domestic && t <= 2) return 0;
        } catch (e) {}
        return _relegN.apply(this, arguments);
      };
      rN.__lg = 1;
      window.relegN = rN;
    } catch (e) {}
  }

  /* حفظ قديم كان في الدرجة التالتة/الرابعة: بينزل على الدرجة التانية */
  try {
    if (typeof window.wInit === 'function' && !window.wInit.__lg) {
      var _wInit = window.wInit;
      var w2 = function (c) {
        var W = _wInit.apply(this, arguments);
        try {
          if (c && c.path && !c.path.lg2) {
            c.path.lg2 = 1;
            if ((c.path.tier || 0) < 2) c.path.tier = 2;
            if (c.world && c.world.lg) { delete c.world.lg['EG|0']; delete c.world.lg['EG|1']; }
            if (c.league) delete c.league.sc;
          }
        } catch (e) {}
        return W;
      };
      w2.__lg = 1;
      window.wInit = w2;
    }
  } catch (e) {}

  /* ============ 4) بداية المسيرة: نادي محلي أو نادي كبير ============ */
  function rowToClub(r, cc) {
    return { name: r[0], short: r[6] || r[0], kitArr: [r[2], r[3], r[4]], R: r[1], cc: cc, real: true };
  }
  var BIG_ORDER = ['EG', 'EN', 'ES', 'IT', 'DE', 'FR', 'PT', 'NL', 'TR', 'SA', 'BR', 'AR', 'US', 'MA', 'DZ', 'TN', 'AE', 'QA', 'IQ', 'JO', 'SD', 'SY', 'LB', 'KW', 'BH', 'OM', 'PS', 'YE', 'LY', 'MR'];
  function bigLeagues() {
    var out = [];
    for (var k = 0; k < BIG_ORDER.length; k++) { var cc = BIG_ORDER[k]; if (REAL[cc] && REAL[cc].length >= 8) out.push(cc); }
    for (var cc2 in REAL) { if (out.indexOf(cc2) < 0 && REAL[cc2] && REAL[cc2].length >= 8) out.push(cc2); }
    return out;
  }
  /* محطة البداية للأندية الكبيرة: التقييم بيحدد المحطة زي ما اللعبة بتعمل في الترقيات */
  function tierForBig(R, cc) {
    if (cc === 'EG') return 3;
    R = +R || 70;
    return R >= 86 ? 7 : R >= 82 ? 6 : R >= 77 ? 5 : 4;
  }

  function step3() {
    var B = document.getElementById('crBody');
    if (!B) return;
    if (!NEW.mode || NEW.clubs === null || !NEW.clubs) { NEW.mode = NEW.mode || 'local'; }
    if (!NEW.lgcc) NEW.lgcc = 'EN';
    if (NEW.mode === 'local') NEW.clubs = (REAL_D2.EG || []).map(function (r) { return rowToClub(r, 'EG'); });
    else NEW.clubs = (REAL[NEW.lgcc] || []).map(function (r) { return rowToClub(r, NEW.lgcc); });
    if (NEW.club === null || NEW.club === undefined || !NEW.clubs[NEW.club]) NEW.club = 0;

    var h = '<div class="field"><label>تبدأ مسيرتك فين؟</label><div class="seg" id="cMode">' +
      '<button data-m="local" class="' + (NEW.mode === 'local' ? 'on' : '') + '">نادي محلي — الدرجة التانية</button>' +
      '<button data-m="big" class="' + (NEW.mode === 'big' ? 'on' : '') + '">نادي كبير</button></div></div>';
    if (NEW.mode === 'big') {
      h += '<div class="field"><label>اختار الدوري</label><div class="cgrid">' + bigLeagues().map(function (cc) {
        var n = (typeof LG_TITLE !== 'undefined' && LG_TITLE[cc]) || (CBY[cc] && CBY[cc].n) || cc;
        return '<button class="cbtn ' + (NEW.lgcc === cc ? 'on' : '') + '" data-l="' + cc + '">' + flagHTML(cc) + esc(n) + '</button>';
      }).join('') + '</div></div>';
    }
    var ttl = NEW.mode === 'local' ? 'الدوري المصري الدرجة التانية — اختار النادي' : 'اختار النادي اللي هتمضي له أول عقد';
    h += '<div class="field"><label>' + esc(ttl) + '</label><div class="clubs">' + NEW.clubs.map(function (t, k) {
      return '<button class="clubc ' + (NEW.club === k ? 'on' : '') + '" data-k="' + k + '">' + crestHTML(t, 's') +
        '<span>' + esc(t.name) + '</span><span class="sub">تقييم ' + t.R + ' · ' +
        (NEW.mode === 'local' ? 'الدرجة التانية' : ((typeof LG_TITLE !== 'undefined' && LG_TITLE[NEW.lgcc]) || '')) + '</span></button>';
    }).join('') + '</div></div>';
    if (NEW.mode === 'local') {
      h += '<div class="sub">الدرجة التانية تحت الدوري الممتاز مباشرة — أول 3 أندية بتصعد للممتاز، ومفيش هبوط منها.</div>';
    } else {
      h += '<div class="sub">هتبدأ في المحطة اللي على مقاس النادي: الأندية العملاقة من «قمة العالم»، والوسط من «دوري أوروبي كبير».</div>';
    }
    B.innerHTML = h;
    var mode = document.getElementById('cMode');
    if (mode) [].forEach.call(mode.querySelectorAll('button'), function (b) {
      b.onclick = function () { NEW.mode = b.dataset.m; NEW.club = 0; NEW.clubs = null; renderCreate(); };
    });
    B.querySelectorAll('[data-l]').forEach(function (b) {
      b.onclick = function () { NEW.lgcc = b.dataset.l; NEW.club = 0; NEW.clubs = null; renderCreate(); };
    });
    B.querySelectorAll('[data-k]').forEach(function (b) {
      b.onclick = function () { NEW.club = +b.dataset.k; renderCreate(); };
    });
    sideCard();
  }

  function startCareer() {
    var nameEl = document.getElementById('cName');
    var live = (nameEl ? nameEl.value : NEW.name) || '';
    if (live.trim()) NEW.name = live;
    if (!NEW.name || !NEW.name.trim()) { toast('اكتب اسم لاعبك الأول'); return; }
    if (!NEW.clubs || NEW.club === null || !NEW.clubs[NEW.club]) { toast('اختار النادي'); return; }
    var cl = NEW.clubs[NEW.club];
    var big = NEW.mode === 'big';
    var tier = big ? tierForBig(cl.R, cl.cc) : 2;
    var club = { name: cl.name, short: cl.short, kitArr: cl.kitArr, R: cl.R, cc: cl.cc, real: true, nm: cl.cc === 'EG' ? 'eg' : undefined };
    var c = newCareer({
      name: NEW.name.trim().replace(/\s+/g, ' '), nat: NEW.nat, pos: NEW.pos, num: NEW.num,
      skin: NEW.skin, hair: NEW.hair, start: 'EG', club: club
    });
    try {
      c.path.tier = tier;
      if (tier >= 4) { for (var t = 4; t <= 7; t++) c.path.abroad[t] = cl.cc; }
      c.contract.wage = (typeof WAGE !== 'undefined' && WAGE[tier]) || c.contract.wage;
      buildSeason(c);                       /* بنبني الموسم تاني على المحطة الصح */
      if (big && cl.R >= 86) { c.followers += 400; c.fans = 60; }
    } catch (e) { try { console.warn('lg2 start', e); } catch (_) {} }
    App.c = c;
    store();
    showSign(club, 'أول عقد احترافي!', 'عقد لمدة سنتين · ' + money(c.contract.wage) + ' في الأسبوع', function () { show('hub'); });
  }

  /* renderCreate بيتعرّف في app.js اللي بيتحمّل بعد الملف ده — بنربطه بعد تحميل الصفحة */
  function wrapCreate() {
    try {
      if (typeof window.renderCreate !== 'function' || window.renderCreate.__lg) return;
      var _rc = window.renderCreate;
      var nextBtn = document.getElementById('crNext');
      var _next = nextBtn ? nextBtn.onclick : null;
      var rc2 = function () {
        var out = _rc.apply(this, arguments);
        try {
          var btn = document.getElementById('crNext');
          if (NEW.step === 3) { step3(); if (btn) { btn.textContent = 'ابدأ المسيرة'; btn.onclick = function () { startCareer(); }; } }
          else if (btn && _next) { btn.onclick = _next; }
        } catch (e) { try { console.warn('lg2 step3', e); } catch (_) {} }
        return out;
      };
      rc2.__lg = 1;
      window.renderCreate = rc2;
    } catch (e) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapCreate);
    else wrapCreate();
    window.addEventListener('load', wrapCreate);
  } catch (e) {}

  /* ============ 5) سلم المحطات: 6 محطات بدل 8 ============ */
  var LAD = [2, 3, 4, 5, 6, 7];
  function ladderFix() {
    var lad = document.getElementById('lad');
    var app = (typeof App !== 'undefined') ? App : null;
    if (!lad || !app || !app.c || !app.c.path) return;
    var cur = Math.max(2, app.c.path.tier | 0);
    var html = LAD.map(function (t, k) {
      var T = tierInfo(app.c.path, t);
      var cls = t < cur ? 'done' : t === cur ? 'now' : '';
      return '<div class="step ' + cls + (t === 7 ? ' final' : '') + '"><span class="n">' + (k + 1) + '</span><span class="t">' +
        esc(t === cur ? T.name : T.short) + '</span><span class="r">' +
        (t === cur ? 'إنت هنا' : t < cur ? 'اتعدّت' : 'تقييم ' + TIER_REQ[t] + '+') + '</span></div>';
    }).join('');
    if (lad.dataset.lg2 !== html) { lad.dataset.lg2 = html; lad.innerHTML = html; }
    var p = Math.round((cur - 2) / 5 * 100 * 0.92) + '%';
    if (lad.style.getPropertyValue('--prog') !== p) lad.style.setProperty('--prog', p);
  }
  try {
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { try { ladderFix(); } catch (e) {} });
      function watchLad() {
        var lad = document.getElementById('lad');
        if (lad && !lad.__lg2) { lad.__lg2 = 1; mo.observe(lad, { childList: true, attributes: true, attributeFilter: ['style'] }); ladderFix(); }
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchLad); else watchLad();
      window.addEventListener('load', watchLad);
    }
  } catch (e) {}

  /* للمراجعة في الكونسول */
  window.LG2 = { clubs: EG2, count: EG2.length, base: EG2_BASE, tierForBig: tierForBig };
})();

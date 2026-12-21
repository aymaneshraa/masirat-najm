/* مسيرة نجم V143 — القائمة الرئيسية الجديدة (التصميم المعتمد ١٣-١٢)
   هيرو بثلاث صور ومؤشرات، رَفّان بنظام كارت واحد بتدرّج زمردي→ذهبي، شريط «كمّل» الأبيض،
   شريط أقسام سفلي، وشاشة «الحقوق». ملف مستقل: بيبني الدوم جوه #scr-title وبيربط كل زر
   بشاشة موجودة فعلاً في اللعبة. مفيش أي لمس لمنطق الماتش ولا للهيكل ولا للحراس. */
(function () {
  'use strict';

  /* بصمة إصدار القائمة: ثابت واحد هنا بس، وبيتطابق مع اسم ملف التسليم (الساعة في الاسم
     هي نفسها اللي في السطر ده). قاعدة البناء بتاعة التدريب بتفضل جنبه زي ما هي،
     عشان السطر يقول القائمة راكبة على أنهي بناء. */
  var RELEASE = 'القائمة V149 · 14-12 2055';

  var EN = !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en'));
  function T(ar, en) { return EN ? en : ar; }
  function $(id) { return document.getElementById(id); }
  function click(id) { var b = $(id); if (b && b.click) { try { b.click(); return true; } catch (e) {} } return false; }
  function go(id) { if (typeof window.show === 'function') { try { window.show(id); return true; } catch (e) {} } return false; }
  function appState() { try { return (typeof App !== 'undefined' && App) ? App : null; } catch (e) { return null; } }

  /* ---------- أيقونات ---------- */
  var I = {
    shield: '<svg viewBox="0 0 100 100" style="stroke-width:3.4"><path d="M10 8H90V52Q90 82 50 94Q10 82 10 52Z"/><polygon points="50,34 55.6,45.6 68.6,47.5 59.2,56.6 61.4,69.5 50,63.5 38.6,69.5 40.8,56.6 31.4,47.5 44.4,45.6"/></svg>',
    globe: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="23"/><path d="M9 32h46"/><path d="M32 9c6.5 5.5 6.5 40.5 0 46M32 9c-6.5 5.5-6.5 40.5 0 46"/><path d="M12.6 20h38.8M12.6 44h38.8"/></svg>',
    clip: '<svg viewBox="0 0 64 64"><rect x="11" y="11" width="42" height="45" rx="5"/><path d="M24 11V7.5h16V11"/><path d="M22 45 32 29l10 16"/><circle cx="22" cy="45" r="2.6"/><circle cx="32" cy="29" r="2.6"/><circle cx="42" cy="45" r="2.6"/></svg>',
    ball: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="4"/><path d="M6 6l12 12"/></svg>',
    pen: '<svg viewBox="0 0 64 64"><path d="M42.5 9.5 54.5 21.5 26.5 49.5 12 53l3.5-14.5z"/><path d="M36 16 48 28"/><path d="M15.5 38.5 25.5 48.5"/></svg>',
    bars: '<svg viewBox="0 0 64 64"><path d="M8 56h48"/><rect x="11" y="36" width="10" height="18" rx="2.5"/><rect x="27" y="26" width="10" height="28" rx="2.5"/><rect x="43" y="16" width="10" height="38" rx="2.5"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z"/></svg>',
    fb: '<svg viewBox="0 0 24 24"><path d="M4.4 5.6h15.2v10.2H12l-4.6 3.6v-3.6H4.4z"/><path d="M8.6 10.6h6.8"/></svg>',
    gear: '<svg viewBox="0 0 64 64"><path d="M26 6.2h12v7.3l2.9 1.1 5.1-5.1 8.5 8.5-5.1 5.1 1.1 2.9h7.3v12h-7.3l-1.1 2.9 5.1 5.1-8.5 8.5-5.1-5.1-2.9 1.1v7.3H26v-7.3l-2.9-1.1-5.1 5.1-8.5-8.5 5.1-5.1-1.1-2.9H6.2v-12h7.3l1.1-2.9-5.1-5.1 8.5-8.5 5.1 5.1 2.9-1.1z"/><circle cx="32" cy="32" r="7.5"/></svg>',
    exit: '<svg viewBox="0 0 24 24"><path d="M12 3.2v8.2"/><path d="M7.3 6.4a7.6 7.6 0 1 0 9.4 0"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.6" r="4.1"/><path d="M4.4 20.4c1.5-3.7 4.2-5.6 7.6-5.6s6.1 1.9 7.6 5.6"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2" fill="#F4BD32"/><circle cx="12" cy="12" r="9.2" fill="none" stroke="#8A6410" stroke-width="1.4"/><circle cx="12" cy="12" r="5.6" fill="none" stroke="#8A6410" stroke-width="1.6"/></svg>',
    hero: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="23"/><path d="M32 19.5 43.2 27.6l-4.3 13.1H25.1l-4.3-13.1z"/><path d="M32 19.5V9M43.2 27.6 52.6 24M38.9 40.7 44.6 51.6M25.1 40.7 19.4 51.6M20.8 27.6 11.4 24"/></svg>',
    tPlay: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.4 15.9 10.2 14.4 14.8H9.6L8.1 10.2z"/></svg>',
    tStar: '<svg viewBox="0 0 24 24"><path d="M12 3.6l2.5 5.1 5.6.8-4 3.9 1 5.5L12 16.3 6.9 18.9l1-5.5-4-3.9 5.6-.8z"/></svg>',
    tGrow: '<svg viewBox="0 0 24 24"><path d="M4 20h16"/><path d="M7 20v-6M12 20v-9M17 20V8"/></svg>',
    tShop: '<svg viewBox="0 0 24 24"><path d="M4.5 8h15l-1.3 11.2H5.8z"/><path d="M8.6 8V6.2a3.4 3.4 0 0 1 6.8 0V8"/></svg>',
    tSet: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.6v2.6M12 17.8v2.6M20.4 12h-2.6M6.2 12H3.6M17.9 6.1l-1.8 1.8M7.9 16.1l-1.8 1.8M17.9 17.9l-1.8-1.8M7.9 7.9 6.1 6.1"/></svg>'
  };

  var SLIDES = ['img/menu/slide1.jpg', 'img/menu/slide2.jpg', 'img/menu/slide3.jpg'];

  function card(cls, label, sub, icon, kick) {
    var cx = kick
      ? '<span class="cx"><em>' + kick + '</em><b>' + label + '</b></span>'
      : '<span class="cx"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>';
    return '<button class="crd ' + cls + '">' + cx + '<span class="ci">' + icon + '</span></button>';
  }

  function markup() {
    return '' +
      '<div class="bg"></div>' +
      '<main class="app opt-a v5 thm th2">' +
      '  <header class="pbar">' +
      '    <div class="pl">' +
      '      <div class="who" id="mnWho"><span class="ava">' + I.user + '</span>' +
      '        <span class="nm"><b id="mnName">—</b><span class="lv"><em id="mnLv">—</em></span></span></div>' +
      '    </div>' +
      '    <div class="pc" id="mnPc"><span class="coin">' + I.coin + '<b id="mnCoins">0</b></span></div>' +
      '    <div class="acts">' +
      '      <button class="ibtn" id="mnFb" title="' + T('تابعنا على فيسبوك', 'Follow us on Facebook') + '">' + I.fb + '</button>' +
      '      <button class="ibtn" id="mnSet" title="' + T('الإعدادات', 'Settings') + '">' + I.gear + '</button>' +
      '      <button class="xbtn" id="mnExit">' + I.exit + T('خروج', 'Exit') + '</button>' +
      '    </div>' +
      '  </header>' +
      '  <header class="hdr"><div class="logo"><span class="brand">' + T('كن <span>أسطورة</span>', 'Be a <span>Legend</span>') + '</span>' +
      '    <span class="tagline">' + T('الطريق إلى الشهرة', 'The road to stardom') + '</span></div></header>' +
      '  <div class="body">' +
      '    <aside class="rail rail-r">' +
      card('crd-mode is-feat', T('كن أسطورة', 'Be a legend'), T('الطريق إلى الشهرة', 'The road to stardom'), I.shield) +
      card('crd-mode', T('أونلاين', 'Online'), T('تجريبي · خصوم محليين', 'Demo · local rivals'), I.globe) +
      card('crd-mode', T('كن مدرب', 'Be a coach'), T('درّب فريقك', 'Run your club'), I.clip) +
      '    </aside>' +
      '    <section class="hero">' +
      '      <div class="art">' + SLIDES.map(function (s, i) { return '<img class="sl' + (i === 0 ? ' on' : '') + '" src="' + s + '" alt="">'; }).join('') + '</div>' +
      '      <div class="htitle"><span class="hb">' + T('كن <span>أسطورة</span>', 'Be a <span>Legend</span>') + '</span><small>' + T('الطريق إلى الشهرة', 'The road to stardom') + '</small></div>' +
      '      <div class="dots"><i class="on"></i><i></i><i></i></div>' +
      '      <button class="cont" id="mnCont">' +
      '        <span class="cico">' + I.hero + '</span>' +
      '        <span class="ptx"><b id="mnContT">' + T('مباريات كلاسيكية', 'Classic matches') + '</b>' +
      '          <small id="mnContS">' + T('مباراة سريعة · كأس · بطولات', 'Quick match · Cup · Tournaments') + '</small></span>' +
      '        <span class="ply">' + I.play + '</span>' +
      '      </button>' +
      '    </section>' +
      '    <aside class="rail rail-l">' +
      '      <button class="crd crd-photo" id="mnStars"><span class="cx"><b>' + T('نجوم الموسم', 'Stars of the season') + '</b><small>' + T('أبرز لاعبي الموسم', 'The season\'s standouts') + '</small></span>' +
      '        <span class="cp"><img src="img/menu/stars-thumb.jpg" alt=""></span></button>' +
      '      <button class="crd crd-next" id="mnQuick"><span class="cx"><em>' + T('المباراة القادمة', 'Next match') + '</em><b>' + T('مباراة سريعة', 'Quick match') + '</b></span>' +
      '        <span class="cpl">' + I.play + '</span></button>' +
      card('crd-btn', T('التدريب', 'Training'), '', I.ball) +
      card('crd-btn', T('تعديل', 'Edit'), '', I.pen) +
      card('crd-btn', T('السجلات', 'Records'), '', I.bars) +
      '    </aside>' +
      '  </div>' +
      '  <nav class="sec">' +
      '    <span class="tab on">' + I.tPlay + T('العب', 'Play') + '</span>' +
      '    <span class="tab" id="mnTabCareer">' + I.tStar + T('المسيرة', 'Career') + '</span>' +
      '    <span class="tab" id="mnTabGrow">' + I.tGrow + T('طوّر', 'Develop') + '</span>' +
      '    <span class="tab" id="mnTabShop">' + I.tShop + T('المتجر', 'Store') + '</span>' +
      '    <span class="tab" id="mnTabSet">' + I.tSet + T('الإعدادات', 'Settings') + '</span>' +
      '  </nav>' +
      '</main>' +
      '<div class="vig"></div>';
  }

  /* ---------- شاشة الحقوق ---------- */
  function creditsMarkup() {
    return '' +
      '<div class="bg"></div>' +
      '<main class="app opt-a v5 thm th2 cr">' +
      '  <div class="cr-wrap"><div class="cr-inner">' +
      '    <div class="cr-h"><h1>' + T('الحقوق', 'Credits') + '</h1><p>' + T('مصادر الصور في القائمة الرئيسية ورخصها', 'Photo sources and licences for the main menu') + '</p></div>' +
      '    <ul class="cr-list">' +
      '      <li><span class="cr-n">١</span><span class="cr-t"><b>' + T('منتخب مصر — صورة الشريحة الأولى', 'Egypt national team — first slide') + '</b><small>Nanx12 · CC BY-SA 4.0 · Wikimedia Commons</small></span></li>' +
      '      <li><span class="cr-n">٢</span><span class="cr-t"><b>' + T('الدوري الإنجليزي ٢٠٢٥/٢٦ — رفع الكأس', 'Premier League 2025/26 — trophy lift') + '</b><small>Chensiyuan · CC BY-SA 4.0 · Wikimedia Commons</small></span></li>' +
      '      <li><span class="cr-n">٣</span><span class="cr-t"><b>' + T('نهائي كأس ملك إسبانيا ٢٠٢٥ — احتفال', 'Copa del Rey final 2025 — celebration') + '</b><small>Junta de Andalucía · CC BY-SA 2.0 · Wikimedia Commons</small></span></li>' +
      '    </ul>' +
      '    <div class="cr-f"><p>' + T('الصور معدّلة بالقصّ والتدريج اللوني، وتُستخدم وفق رخص المشاع الإبداعي المذكورة أعلاه. الرخصة لا تُخلّ بحقوق الأشخاص الظاهرين في الصور.',
        'Photos are cropped and colour-graded, and used under the Creative Commons licences listed above. The licence does not affect the personality rights of the people shown.') + '</p>' +
      '      <button class="cr-back" id="mnCredBack"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7"/></svg>' + T('رجوع', 'Back') + '</button></div>' +
      '  </div></div>' +
      '</main>';
  }

  function buildCredits() {
    var scr = $('scr-credits');
    if (!scr || scr.dataset.mn143) return;
    scr.dataset.mn143 = '1';

    scr.innerHTML = creditsMarkup();
    var b = $('mnCredBack');
    if (b) b.onclick = function () { go('settings'); };
  }

  /* ---------- بيانات المستخدم ---------- */
  function refreshWho() {
    var A = appState(), c = A && A.c;
    var who = $('mnWho'), pc = $('mnPc');
    var has = !!(c && !c.retired);
    if (who) who.style.display = has ? '' : 'none';
    if (pc) pc.style.display = has ? '' : 'none';
    if (!has) return;
    var nm = $('mnName'), lv = $('mnLv'), co = $('mnCoins');
    if (nm) nm.textContent = c.name || '';
    if (lv) {
      var r = null;
      try { r = (typeof ovr === 'function') ? ovr(c) : null; } catch (e) { r = null; }
      lv.textContent = (r !== null && isFinite(r)) ? T('التقييم ', 'Rating ') + r : '';
    }
    if (co) {
      var s = '';
      try { s = (typeof money === 'function') ? String(money(c.money || 0)).replace('$', '') : String(c.money || 0); } catch (e) { s = String(c.money || 0); }
      co.textContent = s;
    }
  }

  /* ---------- البناء ---------- */
  function build() {
    var scr = $('scr-title');
    if (!scr || scr.dataset.mn143) return;
    scr.dataset.mn143 = '1';

    /* القايمة القديمة (v115/v116/v117/v118/v119) بتفضل في الدوم وكل معالجاتها شغالة،
       بس مش ظاهرة — الأزرار الجديدة بتضغط عليها بالـ id */
    var old = scr.querySelectorAll('.hm-head,.v115car,.hm-grid,.keys');
    var wrap = document.createElement('div');
    wrap.className = 'mn-old';
    wrap.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < old.length; i++) wrap.appendChild(old[i]);   /* نقل حقيقي: المعالجات بتفضل شغالة */
    scr.insertAdjacentHTML('afterbegin', markup());
    scr.appendChild(wrap);

    /* ربط الكروت بشاشات موجودة فعلاً */
    function wire(sel, fn) {
      var el = scr.querySelector(sel);
      if (!el) return;
      el.addEventListener('click', function (e) { e.preventDefault(); fn(); });
    }
    wire('.rail-r .crd:nth-child(1)', function () { click('mLegend'); });
    wire('.rail-r .crd:nth-child(2)', function () { click('mOnline'); });
    wire('.rail-r .crd:nth-child(3)', function () { click('mCoach'); });
    wire('#mnStars', function () { click('mRec'); });
    wire('#mnQuick', function () { if (typeof window.openQuick === 'function') window.openQuick(); else click('mQuick'); });
    var btns = scr.querySelectorAll('.rail-l .crd-btn');
    if (btns[0]) btns[0].addEventListener('click', function () { click('vTrain'); });
    if (btns[1]) btns[1].addEventListener('click', function () { click('mEdit'); });
    if (btns[2]) btns[2].addEventListener('click', function () { click('mRec'); });
    wire('#mnCont', function () { click('mClassic'); });
    wire('#mnFb', function () { click('mFb'); });
    wire('#mnSet', function () { click('mSettings'); });
    wire('#mnExit', function () { if (!click('v118Exit')) click('mSettings'); });

    /* الشريط السفلي */
    wire('#mnTabCareer', function () {
      var A = appState();
      if (A && A.c && !A.c.retired) go('hub'); else click('mLegend');
    });
    wire('#mnTabGrow', function () {
      var tab = $('mnTabGrow');
      var on = tab && !tab.classList.contains('on');
      scr.querySelectorAll('.sec .tab').forEach(function (t) { t.classList.remove('on'); });
      if (tab) tab.classList.add('on');
      scr.querySelectorAll('.rail-l .crd-btn').forEach(function (b) { b.classList.toggle('is-focus', !!on); });
      if (on && btns[0] && btns[0].focus) { try { btns[0].focus(); } catch (e) {} }
    });
    wire('#mnTabShop', function () {
      var t = $('soonT');
      if (t) t.textContent = T('المتجر', 'Store');
      var b = $('soonBack');
      if (b) b.onclick = function () { go('title'); };
      go('soon');
    });
    wire('#mnTabSet', function () { click('mSettings'); });

    /* الهيرو: ثلاث شرائح + مؤشرات + سحب */
    var sls = scr.querySelectorAll('.hero .art .sl');
    var dts = scr.querySelectorAll('.hero .dots i');
    var si = 0, timer = null;
    function showSlide(n) {
      si = (n + sls.length) % sls.length;
      for (var k = 0; k < sls.length; k++) {
        sls[k].classList.toggle('on', k === si);
        if (dts[k]) dts[k].classList.toggle('on', k === si);
      }
    }
    for (var d = 0; d < dts.length; d++) (function (k) {
      dts[k].addEventListener('click', function (e) { e.stopPropagation(); showSlide(k); });
    })(d);
    timer = setInterval(function () { showSlide(si + 1); }, 4500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) showSlide(si); });
    var hero = scr.querySelector('.hero'), sx = 0, sy = 0;
    if (hero) {
      hero.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
      hero.addEventListener('touchend', function (e) {
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) showSlide(si + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }

    /* إعدادات: صفوف الحقوق والإضافات */
    var cr = $('mnCredits'), ex = $('mnExtras');
    if (cr) cr.onclick = function () { buildCredits(); go('credits'); };
    if (ex) ex.onclick = function () {
      var t = $('soonT');
      if (t) t.textContent = T('إضافات', 'Extras');
      var b = $('soonBack');
      if (b) b.onclick = function () { go('settings'); };
      go('soon');
    };

    refreshWho();
    try { buildVer(); } catch (e) {}
    /* ═══ علامة جاهزية القائمة ═══
       شاشة التحميل (js/v144-boot.js) مستنية العلامة دي بالاسم عشان تعرف إن القائمة اتبنت
       فعلاً وتقفل على طول. لو أي دمج أو إعادة كتابة لشاشة البداية شالت السطر ده، التحميل
       هيقعد لحد سقفه (٨ ثواني) وبعدين يفتح — الشاشة مش هتعلّق، بس هتبقى أبطأ.
       الاسم الرسمي: window.__MENU_READY_V143. متشيلهاش في أي دمج. */
    window.__MENU_READY_V143 = 1;
    window.__mnReady143 = 1; /* الاسم القديم، لسه مقروء عند الاحتياط */
    try { if (window.__bc) window.__bc('menu-ready'); } catch (e) {}
  }

  /* إعادة تحديث بيانات اللاعب كل مرة ترجع للقائمة */
  function hookShow() {
    if (typeof window.show !== 'function' || window.show.__mn143) return;
    var prev = window.show;
    var wrapped = function (id) {
      var r = prev.apply(this, arguments);
      if (id === 'title') { try { refreshWho(); } catch (e) {} }
      if (id === 'settings' || id === 'credits') { try { buildCredits(); buildVer(); } catch (e) {} }
      return r;
    };
    wrapped.__mn143 = 1;
    window.show = wrapped;
  }

  /* النسخة اللي شغالة على الجهاز: بتتقرأ من بصمة البناء اللي اللعبة نفسها بتكتبها
     (window.BUILD_TAG من v106/v109، أو نص العنصر المخفي كخطة بديلة). مفيش أي رقم ثابت هنا
     عشان ما يبقاش عندنا نص قديم محفوظ بالغلط. */
  function buildVer() {
    var el = $('mnVer');
    if (!el) return;
    var v = '';
    try { v = window.BUILD_TAG || window.__V109_BUILD_TAG || window.__V106_BUILD_TAG || ''; } catch (e) {}
    if (!v) {
      var tag = document.getElementById('v109BuildTag') || document.getElementById('v106BuildTag');
      if (tag) v = String(tag.textContent || '').replace(/\s+/g, ' ').trim();
    }
    el.textContent = v || T('غير معروفة', 'unknown');
    /* بصمة إصدار القائمة جنب بصمة التدريب، في نفس السطر وبعدها */
    var rel = el.querySelector('.mn-rel');
    if (!rel) { rel = document.createElement('span'); rel.className = 'mn-rel'; el.appendChild(rel); }
    rel.textContent = ' · ' + T(RELEASE, RELEASE.replace('القائمة', 'Menu'));
    var row = $('mnVerRow'), lb = row ? row.querySelector('label') : null;
    if (lb) lb.textContent = T('النسخة', 'Version');
  }

  function boot() {
    try { build(); } catch (e) { try { console.warn('v143 menu', e); } catch (_) {} }
    try { buildCredits(); } catch (e) {}
    try { hookShow(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () { setTimeout(boot, 120); });
})();

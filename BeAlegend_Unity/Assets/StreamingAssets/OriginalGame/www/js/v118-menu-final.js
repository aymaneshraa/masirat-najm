/* مسيرة نجم V118 — القائمة الرئيسية: أيقونة كبيرة لكل بلاطة + زرار خروج + السطر الجديد تحت الاسم
   طلبات أيمن (فويس نوت ١٢-١٢ ١:٠٠ و ١:٠١):
   ١) نشيل الأيقونة الصغيرة من كورنر البلاطة، ونستخدم الفراغ اللي جواها لأيقونة كبيرة واحدة مميزة لكل بلاطة.
   ٢) نشيل زرار «تابعنا على فيسبوك» ونحط مكانه زرار خروج (بتأكيد قبل ما يخرج).
   ٣) السطر تحت الاسم يبقى «الطريق إلى الشهرة» بدل القديم.
   الأيقونات مرسومة من الأول على viewBox 64 بسماكة مناسبة للحجم الكبير — مش جليف ٢٤ مكبّر.
   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html + البصمة.
   مفيش أي لمس لمنطق الماتش ولا لأي شاشة تانية. */
(function () {
  'use strict';

  /* نسختين للأيقونة الكبيرة: a = دهبي صريح (لاين آرت)، b = ووترمارك كبير ورا النص.
     أيمن اختار (أ) في ١٢-١٢ — النسخة (ب) سايبها خلف ?ic=b لو احتاجها تاني. الافتراضي دايمًا (أ). */
  var VAR = (window.__V118VAR === 'b' || /[?&]ic=b(&|$)/.test(location.search)) ? 'b' : 'a';
  /* lay=2: «مباريات كلاسيكية» بلاطة عريضة بعرض خانتين بدل خانة التدريب المحجوزة */
  var LAY = (window.__V118LAY === '2' || /[?&]lay=2(&|$)/.test(location.search)) ? '2' : '1';
  var GOLD = '#E7BE4C';
  var EN = !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en'));
  function T(ar, en) { return EN ? en : ar; }
  function $(id) { return document.getElementById(id); }

  /* ---------- الأيقونات (viewBox 64، خط 2.6، نهايات مدوّرة) ---------- */
  var ICO = {
    quick:
      '<circle cx="40" cy="32" r="15"/>' +
      '<path d="M40 21.6 46.2 26l-2.4 7h-7.6L34 26z"/>' +
      '<path d="M6 24h11M3.5 32h9.5M8 40h9"/>',
    classic:
      '<circle cx="32" cy="32" r="23"/>' +
      '<path d="M32 19.5 43.2 27.6l-4.3 13.1H25.1l-4.3-13.1z"/>' +
      '<path d="M32 19.5V9M43.2 27.6 52.6 24M38.9 40.7 44.6 51.6M25.1 40.7 19.4 51.6M20.8 27.6 11.4 24"/>',
    legend:
      '<path d="M30 9.5l6.4 13 14.3 2.1-10.4 10.1 2.5 14.3L30 42.3 17.2 49l2.5-14.3L9.3 24.6l14.3-2.1z"/>' +
      '<path d="M50.5 8.5l1.9 4 4 1.9-4 1.9-1.9 4-1.9-4-4-1.9 4-1.9z"/>',
    coach:
      '<rect x="11" y="11" width="42" height="45" rx="5"/>' +
      '<path d="M24 11V7.5h16V11"/>' +
      '<path d="M22 45 32 29l10 16"/>' +
      '<circle cx="22" cy="45" r="2.6"/><circle cx="32" cy="29" r="2.6"/><circle cx="42" cy="45" r="2.6"/>',
    online:
      '<circle cx="32" cy="32" r="23"/>' +
      '<path d="M9 32h46"/>' +
      '<path d="M32 9c6.5 5.5 6.5 40.5 0 46M32 9c-6.5 5.5-6.5 40.5 0 46"/>' +
      '<path d="M12.6 20h38.8M12.6 44h38.8"/>',
    rec:
      '<path d="M8 56h48"/>' +
      '<rect x="11" y="36" width="10" height="18" rx="2.5"/>' +
      '<rect x="27" y="26" width="10" height="28" rx="2.5"/>' +
      '<rect x="43" y="16" width="10" height="38" rx="2.5"/>',
    edit:
      '<path d="M42.5 9.5 54.5 21.5 26.5 49.5 12 53l3.5-14.5z"/>' +
      '<path d="M36 16 48 28"/>' +
      '<path d="M15.5 38.5 25.5 48.5"/>',
    train:
      '<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="4"/>' +
      '<path d="M6 6l12 12"/>',
    set:
      '<path d="M26.0 6.2 L38.0 6.2 L38.0 13.5 L40.9 14.6 L46.0 9.5 L54.5 18.0 L49.4 23.1 L50.5 26.0 L57.8 26.0 L57.8 38.0 L50.5 38.0 L49.4 40.9 L54.5 46.0 L46.0 54.5 L40.9 49.4 L38.0 50.5 L38.0 57.8 L26.0 57.8 L26.0 50.5 L23.1 49.4 L18.0 54.5 L9.5 46.0 L14.6 40.9 L13.5 38.0 L6.2 38.0 L6.2 26.0 L13.5 26.0 L14.6 23.1 L9.5 18.0 L18.0 9.5 L23.1 14.6 L26.0 13.5 Z"/>' +
      '<circle cx="32" cy="32" r="7.5"/>'
  };

  var MAP = [
    ['#v115Quick', 'quick'],
    ['.t-classic', 'classic'],
    ['.t-legend', 'legend'],
    ['.t-coach', 'coach'],
    ['.t-online', 'online'],
    ['.t-rec', 'rec'],
    ['.t-edit', 'edit'],
    ['.t-set', 'set']
  ];

  var CSS_COMMON = [
    /* الأيقونة الصغيرة اللي في الكورنر بتتشال في النسختين */
    'body #scr-title .hm-tile .ico{display:none}',
    'body #scr-title .v118ico{position:absolute;top:52%;transform:translateY(-50%);right:9px;pointer-events:none;color:' + GOLD + '}',
    'body #scr-title .v118ico svg{width:100%;height:100%;display:block;fill:none;stroke:' + GOLD + ';stroke-linecap:round;stroke-linejoin:round}',
    'body #scr-title .hm-tile b,body #scr-title .hm-tile small{position:relative;z-index:2}',
    /* «مباراة سريعة» اندمجت جوه «مباريات كلاسيكية» — البلاطة المكررة بتتشال من القايمة بس */
    'body #scr-title #v115Quick{display:none}',
    /* ٧ بلاطات: ٤ فوق و٣ تحت في النص، كلها بنفس الحجم بالظبط */
    'body #scr-title .hm-grid{display:flex;flex-wrap:wrap;justify-content:center;align-content:stretch;gap:7px;padding-bottom:10px}',
    'body #scr-title .hm-tile{flex:0 0 calc((100% - 21px)/4);height:calc((100% - 7px)/2);min-height:0}',
    /* زرار الخروج مكان زرار فيسبوك */
    'body #scr-title #mFb{display:none}',
    'body #scr-title .v118exit{background:linear-gradient(180deg,#1B160C,#0B0906);color:#F3D67A;',
    '  box-shadow:inset 0 0 0 1px rgba(231,190,76,.45),0 6px 18px rgba(0,0,0,.5);font-weight:800}',
    'body #scr-title .v118exit:hover,body #scr-title .v118exit:focus-visible{',
    '  background:linear-gradient(180deg,#2A2110,#12100A);box-shadow:inset 0 0 0 1px rgba(231,190,76,.8),0 0 18px rgba(231,190,76,.28)}',
    'body #scr-title .v118exit svg{stroke:#F3D67A}'
  ];

  var CSS_A = [
    'body #scr-title .hm-tile{--v118ico:clamp(28px,10vh,44px)}',
    'body #scr-title .v118ico{width:var(--v118ico);height:var(--v118ico);z-index:1;opacity:1;',
    '  filter:drop-shadow(0 0 12px rgba(231,190,76,.30))}',
    'body #scr-title .v118ico svg{stroke-width:2.6}',
    'body #scr-title .hm-tile b,body #scr-title .hm-tile small{max-width:calc(100% - var(--v118ico) - 6px)}'
  ];

  var CSS_B = [
    'body #scr-title .hm-tile{--v118ico:clamp(50px,16.5vh,78px)}',
    'body #scr-title .v118ico{width:var(--v118ico);height:var(--v118ico);right:-2px;top:50%;z-index:0;opacity:.19;filter:none}',
    'body #scr-title .v118ico svg{stroke-width:2.2}',
    'body #scr-title .hm-tile b,body #scr-title .hm-tile small{max-width:100%}'
  ];

  var CSS_L2 = [
    'body #scr-title .hm-tile.t-classic{grid-column:span 2}',
    'body #scr-title .hm-tile.v118soon{display:none}'
  ];

  var CSS_DLG = [
    '.v118cfm{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;',
    '  background:rgba(4,3,2,.74);font-family:Changa,sans-serif;direction:rtl}',
    '.v118cfm.on{display:flex}',
    '.v118cfm-card{width:min(400px,84vw);background:linear-gradient(180deg,#16120B,#0A0806);',
    '  border:1px solid rgba(231,190,76,.35);border-radius:16px;padding:16px 20px 18px;text-align:center;color:#F6F1E6;',
    '  box-shadow:0 24px 60px rgba(0,0,0,.72)}',
    '.v118cfm-card h3{margin:0 0 6px;font-size:clamp(15px,4.2vh,20px);color:' + GOLD + ';font-weight:800}',
    '.v118cfm-card p{margin:0 0 14px;font-size:clamp(11px,2.7vh,14px);color:#A99D86;line-height:1.55}',
    '.v118cfm-btns{display:flex;gap:10px;justify-content:center}',
    '.v118cfm-btns button{flex:1;min-height:44px;border:0;border-radius:10px;font:700 15px Changa,sans-serif;cursor:pointer}',
    '.v118yes{background:linear-gradient(180deg,#F3D67A,#C99A2B);color:#12100A}',
    '.v118no{background:rgba(255,255,255,.08);color:#F6F1E6;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}',
    '.v118note{margin:12px 0 0;font-size:12px;color:#8E8371;line-height:1.5;display:none}',
    '.v118note.on{display:block}'
  ];

  function injectCSS() {
    if ($('v118MenuCSS')) return;
    var st = document.createElement('style');
    st.id = 'v118MenuCSS';
    st.appendChild(document.createTextNode(CSS_COMMON.concat(VAR === 'b' ? CSS_B : CSS_A, LAY === '2' ? CSS_L2 : [], CSS_DLG).join('\n')));
    document.head.appendChild(st);
  }

  /* ---------- الأيقونة الكبيرة ---------- */
  function bigIcons() {
    var scr = $('scr-title');
    if (!scr) return;
    for (var i = 0; i < MAP.length; i++) {
      var tile = scr.querySelector(MAP[i][0]);
      if (!tile || tile.querySelector('.v118ico')) continue;
      var sp = document.createElement('span');
      sp.className = 'v118ico';
      sp.setAttribute('aria-hidden', 'true');
      sp.innerHTML = '<svg viewBox="0 0 64 64">' + (ICO[MAP[i][1]] || '') + '</svg>';
      tile.appendChild(sp);
    }
  }

  /* ---------- زرار الخروج ---------- */
  function exitButton() {
    var head = document.querySelector('#scr-title .hm-head');
    if (!head || $('v118Exit')) return;
    var fb = $('mFb');
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'v118Exit';
    b.className = 'fbbtn v118exit';
    b.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2v8.2"/>' +
      '<path d="M7.3 6.4a7.6 7.6 0 1 0 9.4 0"/></svg>' +
      '<span>' + T('خروج', 'Exit') + '</span>';
    b.addEventListener('click', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      askExit();
    });
    if (fb && fb.parentNode === head) head.insertBefore(b, fb.nextSibling);
    else head.appendChild(b);
  }

  function dialog() {
    var d = $('v118Cfm');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'v118Cfm';
    d.className = 'v118cfm';
    d.innerHTML =
      '<div class="v118cfm-card">' +
        '<h3>' + T('تخرج من اللعبة؟', 'Leave the game?') + '</h3>' +
        '<p>' + T('تقدّمك محفوظ، بس اللعبة هتقفل خالص.', 'Your progress is saved, but the game will close completely.') + '</p>' +
        '<div class="v118cfm-btns">' +
          '<button type="button" class="v118no">' + T('رجوع', 'Back') + '</button>' +
          '<button type="button" class="v118yes">' + T('خروج', 'Exit') + '</button>' +
        '</div>' +
        '<p class="v118note"></p>' +
      '</div>';
    document.body.appendChild(d);
    d.querySelector('.v118no').addEventListener('click', function () { d.className = 'v118cfm'; });
    d.querySelector('.v118yes').addEventListener('click', doExit);
    d.addEventListener('click', function (e) { if (e.target === d) d.className = 'v118cfm'; });
    return d;
  }

  function askExit() {
    var d = dialog();
    d.querySelector('.v118note').className = 'v118note';
    d.className = 'v118cfm on';
  }

  /* الخروج الحقيقي: بنجرّب كل جسر موجود بالترتيب.
     Capacitor App.exitApp → Cordova navigator.app.exitApp → window.close().
     لو مفيش أي جسر (متصفح عادي) الصفحة مش مسموح لها تقفل نفسها، فبنقول للمستخدم الحقيقة. */
  function doExit() {
    var tried = false;
    try {
      var Cap = window.Capacitor;
      if (Cap && Cap.Plugins && Cap.Plugins.App && Cap.Plugins.App.exitApp) { Cap.Plugins.App.exitApp(); tried = true; }
    } catch (e) {}
    try { if (navigator.app && navigator.app.exitApp) { navigator.app.exitApp(); tried = true; } } catch (e) {}
    try { if (window.Nat && typeof window.Nat.exit === 'function') { window.Nat.exit(); tried = true; } } catch (e) {}
    try { window.close(); } catch (e) {}
    setTimeout(function () {
      var d = $('v118Cfm');
      if (!d || !document.body.contains(d)) return;
      var n = d.querySelector('.v118note');
      if (!n) return;
      n.textContent = tried
        ? T('لو اللعبة لسه مفتوحة، اقفلها من زرار الرجوع أو من قائمة التطبيقات.',
            'If the game is still open, close it with the back button or from your apps list.')
        : T('المتصفح مش بيسمح للصفحة تقفل نفسها. اقفل التاب، أو في التطبيق اضغط زرار الرجوع.',
            'The browser will not let a page close itself. Close the tab, or in the app press back.');
      n.className = 'v118note on';
    }, 700);
  }

  /* ---------- السطر تحت الاسم ---------- */
  function tagline() {
    try {
      if (window.I18N && window.I18N.add) window.I18N.add({ 'الطريق إلى الشهرة': 'The road to stardom' });
    } catch (e) {}
    var t = document.querySelector('#scr-title .tag');
    if (t) t.textContent = T('الطريق إلى الشهرة', 'The road to stardom');
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    try { tagline(); } catch (e) {}
    try { exitButton(); } catch (e) {}
    try { bigIcons(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* كروت الكوتش والأونلاين بيتحقنوا بعد التحميل */
  window.addEventListener('load', function () {
    try { bigIcons(); } catch (e) {}
    try { exitButton(); } catch (e) {}
    try { tagline(); } catch (e) {}
  });
})();

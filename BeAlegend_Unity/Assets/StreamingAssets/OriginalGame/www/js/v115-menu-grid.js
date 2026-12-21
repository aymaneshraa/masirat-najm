/* مسيرة نجم V115 — القائمة الرئيسية ٤+٤ + شريط قصير متغيّر
   التصميم ده معتمد من أيمن (صور ١٢-١٢): بلاطات ٤+٤ كلها بنفس الحجم، الترتيب من الشمال،
   شريط فوقها بحوالي ربع الشاشة بيتغيّر لوحده.
   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html + بصمة البناء.
   مفيش أي لمس لمنطق الماتش ولا لأي شاشة تانية. */
(function () {
  'use strict';

  var GOLD = '#E7BE4C';
  var EN = !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en'));
  function T(ar, en) { return EN ? en : ar; }
  function $(id) { return document.getElementById(id); }
  function click(id) { var b = $(id); if (b && b.click) { try { b.click(); } catch (e) {} } }

  var ART = {
    ball: '<svg viewBox="0 0 24 24" fill="none" stroke="' + GOLD + '" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="9.2"/><path d="M12 6.4 15.6 9l-1.4 4.4h-4.4L8.4 9z"/>' +
      '<path d="M12 3v3.4M4.2 9.6 8.4 9M19.8 9.6 15.6 9M7 20l2.8-6.6M17 20l-2.8-6.6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="' + GOLD + '" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 3.4l2.6 5.4 5.9.8-4.3 4.2 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.6l5.9-.8z"/></svg>',
    cup: '<svg viewBox="0 0 24 24" fill="none" stroke="' + GOLD + '" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4.6v1.8A3.4 3.4 0 0 0 8 10.2M17 5h2.4v1.8A3.4 3.4 0 0 1 16 10.2"/>' +
      '<path d="M12 14v3.4M8.6 20.4h6.8"/><path d="M9.4 20.4c0-1.7 1.1-3 2.6-3s2.6 1.3 2.6 3"/></svg>',
    wm: '<svg viewBox="0 0 24 24" fill="none" stroke="' + GOLD + '" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="10"/><path d="M12 5.6 16.4 8.9l-1.7 5.2H9.3L7.6 8.9z"/>' +
      '<path d="M12 2v3.6M3.3 10 7.6 8.9M20.7 10 16.4 8.9M6.6 21.4l2.7-7.3M17.4 21.4l-2.7-7.3"/></svg>'
  };

  /* الشرائط: كل واحدة بتفتح حاجة موجودة فعلاً في اللعبة. مفيش زرار بيفتح مكان فاضي. */
  var SLIDES = [
    { kick: T('الوضع الرئيسي', 'Main mode'),
      title: T('مباراة سريعة', 'Quick match'),
      sub: T('اختار فريقين وابدأ على طول · ٣ دقايق', 'Pick two teams and go · 3 min'),
      cta: T('ابدأ ▸', 'Start ▸'),
      art: ART.ball,
      go: function () { if (typeof window.openQuick === 'function') { window.openQuick(); } else { click('mQuick'); } } },
    { kick: T('المسيرة', 'Career'),
      title: T('كن أسطورة', 'Be a legend'),
      sub: T('من الدرجة الرابعة للكرة الذهبية', 'From the fourth tier to the Ballon d\'Or'),
      cta: T('افتح المسيرة', 'Open career'),
      art: ART.star,
      go: function () { click('mLegend'); } },
    { kick: T('البطولة', 'Cup'),
      title: T('مباراة كأس', 'Cup match'),
      sub: T('خروج مغلوب · اختار فريقك والعب', 'Knockout · pick your team'),
      cta: T('افتح', 'Open'),
      art: ART.cup,
      go: function () { click('mClassic'); } }
  ];

  var CSS = [
    /* ---- الشبكة: ٤ فوق ٤ تحت، كل البلاطات بنفس الحجم، الترتيب من الشمال ---- */
    'body #scr-title .hm-grid{grid-template-columns:repeat(4,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr);gap:7px;direction:ltr;padding-bottom:10px}',
    'body #scr-title .hm-tile{grid-column:auto;grid-row:auto;padding:6px 9px 8px;gap:0;',
    '  border-top:1px solid rgba(231,190,76,.14);',
    '  clip-path:polygon(0 10px,10px 0,100% 0,100% 100%,0 100%);',
    '  background:radial-gradient(120% 90% at 84% 0%,rgba(231,190,76,.10),transparent 62%),linear-gradient(180deg,#151109,#090805);',
    '  box-shadow:0 6px 16px rgba(0,0,0,.45)}',
    'body #scr-title .hm-tile::after{content:"";position:absolute;top:10px;bottom:0;inset-inline-start:0;width:3.5px;z-index:2;',
    '  background:linear-gradient(180deg,#F3D67A,#B98D22)}',
    'body #scr-title .hm-tile .ico{top:6px;inset-inline-start:9px;width:clamp(18px,5vh,26px);height:clamp(18px,5vh,26px);opacity:1}',
    'body #scr-title .hm-tile.big .ico{width:clamp(18px,5vh,26px);height:clamp(18px,5vh,26px);top:6px}',
    'body #scr-title .hm-tile b{font-size:clamp(13px,4vh,17px);line-height:1.12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body #scr-title .hm-tile.big b{font-size:clamp(13px,4vh,17px)}',
    'body #scr-title .hm-tile small{font-size:clamp(8.5px,2.2vh,10.5px);color:#A99D86;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'body #scr-title .hm-tile:hover,body #scr-title .hm-tile:focus-visible{',
    '  background:radial-gradient(120% 90% at 84% 0%,rgba(231,190,76,.20),transparent 62%),linear-gradient(180deg,#1D1710,#0B0906)}',
    'body #scr-title .hm-tile.t-online{',
    '  background:radial-gradient(120% 90% at 84% 0%,rgba(255,194,26,.22),transparent 62%),linear-gradient(160deg,rgba(255,194,26,.26),rgba(12,9,4,.95) 62%)}',
    /* الترتيب بالـ order مش بالـ DOM — عشان لو أونلاين/المدرب اتحقنوا بعد الملف ده يفضلوا في مكانهم */
    'body #scr-title #v115Quick{order:1}',
    'body #scr-title .t-classic{order:2}',
    'body #scr-title .t-legend{order:3}',
    'body #scr-title .t-coach{order:4}',
    'body #scr-title .t-online{order:5}',
    'body #scr-title .t-rec{order:6}',
    'body #scr-title .t-edit{order:7}',
    'body #scr-title .t-set{order:8}',
    /* بلاطة المدرب كانت زرقا في نظام دهبي — بنرجعها لنفس لون باقي البلاطات */
    'body #scr-title .hm-tile.t-coach .ico svg{stroke:var(--acc);filter:drop-shadow(0 0 10px rgba(255,194,26,.45))}',
    /* سطر اختصارات الكمبيوتر مش مفيد على الموبايل وفي المقاسات القصيرة بياكل مساحة الشبكة */
    '@media (max-height:430px){body #scr-title .keys{display:none}}',
    /* هامش سفلي حقيقي: الشبكة بتاخد كل المساحة الفاضلة، فبنحجز ١٠px من تحت
       عشان البلاطة متبقاش ملزوقة في حرف الشاشة */
    /* ---- الشريط القصير ---- */
    'body #scr-title .v115car{position:relative;flex:0 0 auto;height:clamp(58px,18vh,104px);border-radius:12px;overflow:hidden;',
    '  border:1px solid rgba(231,190,76,.20);background:#0A0806;margin-bottom:7px;direction:ltr;',
    '  box-shadow:0 12px 30px rgba(0,0,0,.55),inset 0 1px 0 rgba(243,214,122,.14)}',
    'body #scr-title .v115track{display:flex;height:100%;width:300%;transition:transform .55s cubic-bezier(.4,0,.2,1)}',
    'body #scr-title .v115nofade .v115track{transition:none}',
    'body #scr-title .v115slide{position:relative;flex:0 0 calc(100%/3);height:100%;display:flex;align-items:center;',
    '  justify-content:flex-start;gap:clamp(6px,2.2vh,14px);padding:0 clamp(10px,3vh,18px);overflow:hidden;direction:rtl;',
    '  border:0;background:none;color:#fff;font-family:inherit}',
    'body #scr-title .v115slide::before{content:"";position:absolute;inset:0;pointer-events:none;',
    '  background:radial-gradient(65% 140% at 82% 40%,rgba(231,190,76,.22),transparent 62%),',
    '    repeating-linear-gradient(45deg,rgba(255,255,255,.03) 0 2px,transparent 2px 9px),',
    '    linear-gradient(180deg,#17120B,#080605)}',
    'body #scr-title .v115wm{position:absolute;left:-6%;top:50%;transform:translateY(-50%);width:24%;opacity:.03}',
    'body #scr-title .v115wm svg{width:100%;height:100%;display:block}',
    'body #scr-title .v115txt{position:relative;display:flex;flex-direction:column;gap:1px;max-width:64%}',
    'body #scr-title .v115kick{font-size:clamp(7px,1.8vh,9.5px);color:#8E6A17;letter-spacing:.4px;line-height:1.2}',
    'body #scr-title .v115title{font-size:clamp(15px,4.6vh,22px);font-weight:800;line-height:1.1}',
    'body #scr-title .v115sub{font-size:clamp(8px,2.1vh,10.5px);color:#A99D86;line-height:1.25}',
    'body #scr-title .v115cta{align-self:flex-start;margin-top:3px;background:linear-gradient(180deg,#F3D67A,#C79A2C);',
    '  color:#1A1405;font-weight:700;font-size:clamp(8px,2.2vh,11px);padding:2px 12px;border-radius:7px;border:0;',
    '  font-family:inherit;cursor:pointer;box-shadow:0 3px 12px rgba(231,190,76,.2)}',
    'body #scr-title .v115art{position:relative;flex:0 0 auto;width:clamp(34px,10.5vh,58px);height:clamp(34px,10.5vh,58px)}',
    'body #scr-title .v115art svg{width:100%;height:100%;display:block}',
    'body #scr-title .v115dots{position:absolute;left:0;right:0;bottom:4px;display:flex;gap:5px;justify-content:center;z-index:3}',
    'body #scr-title .v115dots i{width:14px;height:3px;border-radius:2px;background:rgba(255,255,255,.18);display:block;',
    '  transition:background .3s,width .3s;cursor:pointer}',
    'body #scr-title .v115dots i.on{background:' + GOLD + ';width:20px}'
  ].join('\n');

  function injectCSS() {
    if ($('v115MenuCSS')) return;
    var st = document.createElement('style');
    st.id = 'v115MenuCSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  /* كارت «مباراة سريعة» في الصف الأول. الزرار الأصلي #mQuick سايبه مكانه في شاشة
     المباريات الكلاسيكية زي ما هو، والكارت الجديد بينده عليه — فمفيش أي حاجة اتشالت. */
  function quickTile() {
    var g = document.querySelector('#scr-title .hm-grid');
    if (!g || $('v115Quick')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'v115Quick';
    b.className = 'hm-tile';
    b.innerHTML = '<span class="ico"><svg viewBox="0 0 24 24" style="stroke-width:1.6" fill="none" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="M13.4 2.6 5.6 13.2h5.2l-1.2 8.2 7.8-10.6h-5.2z"/></svg></span>' +
      '<b>' + T('مباراة سريعة', 'Quick match') + '</b><small>' + T('اختار فريقين والعب', 'Pick two teams') + '</small>';
    b.addEventListener('click', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      if (typeof window.openQuick === 'function') { window.openQuick(); } else { click('mQuick'); }
    });
    g.appendChild(b);
  }

  var track = null, dots = null, idx = 0, timer = null;

  function go(i) {
    idx = ((i % SLIDES.length) + SLIDES.length) % SLIDES.length;
    if (track) track.style.transform = 'translateX(-' + (idx * (100 / SLIDES.length)) + '%)';
    if (dots) for (var k = 0; k < dots.length; k++) dots[k].className = (k === idx ? 'on' : '');
  }

  function tick() {
    var scr = $('scr-title');
    if (!scr || !scr.classList.contains('on') || document.hidden) return;
    go(idx + 1);
  }

  function carousel() {
    var scr = $('scr-title');
    if (!scr || $('v115Car')) return;
    var grid = scr.querySelector('.hm-grid');
    var head = scr.querySelector('.hm-head');
    if (!grid) return;

    var car = document.createElement('div');
    car.className = 'v115car';
    car.id = 'v115Car';

    var tr = document.createElement('div');
    tr.className = 'v115track';
    tr.id = 'v115Track';

    SLIDES.forEach(function (s) {
      var sl = document.createElement('div');
      sl.className = 'v115slide';
      sl.setAttribute('dir', EN ? 'ltr' : 'rtl');
      sl.style.textAlign = EN ? 'left' : 'right';
      sl.innerHTML = '<div class="v115wm">' + ART.wm + '</div>' +
        '<div class="v115txt"><div class="v115kick">' + s.kick + '</div>' +
        '<div class="v115title">' + s.title + '</div>' +
        '<div class="v115sub">' + s.sub + '</div>' +
        '<button type="button" class="v115cta">' + s.cta + '</button></div>' +
        '<div class="v115art">' + s.art + '</div>';
      var btn = sl.querySelector('.v115cta');
      if (btn) btn.addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); s.go(); });
      tr.appendChild(sl);
    });

    var dt = document.createElement('div');
    dt.className = 'v115dots';
    SLIDES.forEach(function (s, i) {
      var d = document.createElement('i');
      d.addEventListener('click', function () { go(i); });
      dt.appendChild(d);
    });

    car.appendChild(tr);
    car.appendChild(dt);
    if (head && head.nextSibling) scr.insertBefore(car, head.nextSibling);
    else scr.insertBefore(car, grid);

    track = tr;
    dots = dt.querySelectorAll('i');
    go(0);

    /* الشريط بيلف لوحده كل ٣.٥ ث — بس وهو على شاشة القائمة واللعبة في المقدمة،
       عشان ميستهلكش بطارية على الموبايلات الضعيفة */
    timer = setInterval(tick, 3500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) go(idx); });
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    try { carousel(); } catch (e) {}
    try { quickTile(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* الكوتش/أونلاين بيحقنوا كروتهم بعد التحميل — بنتأكد إن كارت مباراة سريعة موجود */
  window.addEventListener('load', function () { try { quickTile(); } catch (e) {} });
})();

/* مسيرة نجم V144 — شاشة التحميل (بين فتح اللعبة والقائمة الرئيسية)
   الشريط بيمتلئ من شغل حقيقي: خطوط Changa، صور الهيرو، تحميل الصفحة نفسها،
   وبناء القائمة (v143). مفيش نسبة وهمية: كل وحدة في الشريط = مهمة خلصت فعلاً،
   ولو مؤشر الخطوط مش موجود في المتصفح بنقفل النسبة ونشتغل بمؤشر متحرك بلا رقم.
   القائمة نفسها مش مستنية أي مؤقت: الشاشة بتقفل أول ما كل الشغل يخلص، مع أرضية
   عرض قصيرة عشان ما ترمشش على الأجهزة السريعة. الحركة كلها transform/opacity. */
(function () {
  'use strict';
  var boot = document.getElementById('boot');
  if (!boot) return;
  var doc = document, win = window;
  var fill = boot.querySelector('.bt-fill');
  var bar = boot.querySelector('.bt-bar');
  var st = boot.querySelector('.bt-st');
  var gate = boot.querySelector('.bt-gate');
  var pill = boot.querySelector('.bt-pill');

  /* ===== سطر واحد بس: صورة المونتاج =====
     حطّ مسار الصورة هنا (1830x824، يعني ضعف 915x412). وهي فاضية، الشاشة زي المعتمدة
     بالظبط من غير صورة. لما تحطها: بتبقى خلفية كاملة + تدرّج + سكرم ورا الشعار،
     وبتتحسب كوحدة تحميل رقم ١١ (بتتفك قبل ما الشاشة تظهر، فمافيش صورة بتظهر متأخرة). */
  var ART = '';

  var EN = !!(win.I18N && (win.I18N.en || win.I18N.lang === 'en'));
  function T(ar, en) { return EN ? en : ar; }

  /* الإنجليزي: نفس كلمات القائمة (Be a Legend / The road to stardom) */
  if (EN) {
    var w1 = boot.querySelector('.bt-mark .w1'), w2 = boot.querySelector('.bt-mark .w2'), tg = boot.querySelector('.bt-tag');
    if (w1) w1.textContent = 'Be a';
    if (w2) w2.textContent = 'Legend';
    if (tg) tg.textContent = 'The road to stardom';
    boot.setAttribute('dir', 'ltr');
    if (st) st.textContent = 'Loading fonts';
  }

  if (ART) {
    boot.style.setProperty('--bt-art', 'url("' + ART + '")');
    boot.classList.add('has-art');
  }

  var MIN_MS = 1150;     /* أرضية عرض: تسلسل الشعار كامل، ومافيش رمشة */
  var FADE_MS = 340;
  var CAP_MS = 8000;     /* سقف أمان: حاجة علّقت؟ القائمة تظهر برضه */

  var perf = (win.performance && win.performance.now) ? win.performance : null;
  function now() { return perf ? perf.now() : Date.now(); }
  var t0 = now();
  function elapsed() { return now() - t0; }

  var tasks = [], doneW = 0, totalW = 0, closing = false;

  function task(kind) { var t = { kind: kind, ok: false }; tasks.push(t); totalW += 1; return t; }
  function complete(t) { if (!t || t.ok) return; t.ok = true; doneW += 1; paint(); }
  function pending(kind) {
    for (var i = 0; i < tasks.length; i++) if (!tasks[i].ok && (!kind || tasks[i].kind === kind)) return true;
    return false;
  }
  function allDone() { return !pending(); }

  function label() {
    if (allDone()) return T('جاهز', 'Ready');
    if (pending('font')) return T('تجهيز الخطوط', 'Loading fonts');
    if (pending('img')) return T('تجهيز الصور', 'Preparing images');
    return T('اللمسات الأخيرة', 'Finishing up');
  }

  function paint() {
    var p = totalW ? (doneW / totalW) : 0;
    if (fill) fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    var s = label();
    if (st && st._s !== s) { st._s = s; st.textContent = s; }
    if (allDone()) maybeClose();
  }

  /* البوابة: بتتسلّح لما آخر وحدة تخلص (وبعد أرضية العرض). مفيش مؤقت بيفتح اللعبة:
     الدخول بيحصل على اللمس بس. سقف الـ8 ثواني بيسلّح البوابة كمان، مش بيدخل لوحده. */
  var armed = false, arming = false;
  function armGate() {
    if (armed || closing) return;
    armed = true;
    boot.classList.add('is-ready');
    boot.setAttribute('aria-hidden', 'false');
    if (gate) gate.setAttribute('aria-hidden', 'false');
    if (pill && pill.focus) { try { pill.focus({ preventScroll: true }); } catch (e) {} }
  }
  function enter() {
    if (!armed || closing) return;
    close();
  }

  function maybeClose() {
    if (closing || armed || arming || !allDone()) return;
    var wait = MIN_MS - elapsed();
    if (wait > 0) { win.setTimeout(maybeClose, wait + 16); return; }
    arming = true;
    win.setTimeout(function () { if (!closing && !armed) armGate(); }, 220);
  }

  function close() {
    if (closing) return;
    closing = true;
    try { win.__bootDone = 1; } catch (e) {}
    boot.classList.add('is-out');
    win.setTimeout(function () {
      boot.classList.add('is-gone');
      boot.setAttribute('aria-hidden', 'true');
    }, FADE_MS + 190);
  }

  /* ---------- ١) الخطوط: كل وزن بنستخدمه فعلاً ---------- */
  if (doc.fonts && doc.fonts.load) {
    ['800', '700', '600', '400'].forEach(function (w) {
      var t = task('font');
      var p;
      try { p = doc.fonts.load(w + ' 24px Changa', 'كن أسطورة الطريق إلى الشهرة 0123'); } catch (e) { p = null; }
      if (p && p.then) p.then(function () { complete(t); }, function () { complete(t); });
      else complete(t);
    });
  } else if (bar) {
    bar.classList.add('ind'); /* مفيش قياس نسبة للخطوط: مؤشر متحرك بلا رقم */
  }

  /* ---------- ٢) صور الهيرو: بتتحمّل وتتفك (decode) قبل ما القائمة تظهر ---------- */
  ['img/menu/slide1.jpg', 'img/menu/slide2.jpg', 'img/menu/slide3.jpg', 'img/menu/stars-thumb.jpg']
    .forEach(function (src) {
      var t = task('img');
      var done = function () { complete(t); };
      var im = new Image();
      im.onload = function () { if (im.decode) im.decode().then(done, done); else done(); };
      im.onerror = done;
      im.src = src;
      win.setTimeout(done, 4000); /* صورة بطيئة ما تمنعش القائمة */
    });

  /* ---------- ٢ب) صورة المونتاج: بتتحمّل وتتفك قبل الظهور، ولو فشلت بتتحسب خلصت
       من غير ما تترسم — الشاشة تكمّل عادي وما تقفش على السقف ---------- */
  if (ART) {
    var ta = task('art');
    var artDone = function (ok) {
      if (!ok) boot.classList.remove('has-art');
      complete(ta);
    };
    var ai = new Image();
    ai.onload = function () {
      if (ai.decode) ai.decode().then(function () { artDone(true); }, function () { artDone(false); });
      else artDone(true);
    };
    ai.onerror = function () { artDone(false); };
    ai.src = ART;
    win.setTimeout(function () { if (!ta.ok) artDone(false); }, 4000);
  }

  /* ---------- ٣) تحميل الصفحة ---------- */
  var tl = task('load');
  if (doc.readyState === 'complete') complete(tl);
  else win.addEventListener('load', function () { complete(tl); });

  /* ---------- ٤) القائمة نفسها اتبنت (v143) ---------- */
  /* علامة جاهزية القائمة — الاسم الرسمي في js/v143-menu-hero.js هو __MENU_READY_V143
     (والاسم القديم __mnReady143 لسه مقروء). ووجود #scr-title .app لوحده كفاية كاحتياط. */
  var MENU_READY = ['__MENU_READY_V143', '__mnReady143'];
  function menuReady() {
    for (var i = 0; i < MENU_READY.length; i++) { try { if (win[MENU_READY[i]]) return true; } catch (e) {} }
    return false;
  }
  var tm = task('menu');
  (function poll() {
    if (closing) return;
    var app = doc.querySelector('#scr-title .app');
    if (app && (menuReady() || doc.querySelector('#scr-title .crd'))) { complete(tm); return; }
    win.setTimeout(poll, 60);
  })();

  /* سقف الأمان: ناس كتير على أجهزة بطيئة، لكن مش هستنى أكتر من كده */
  win.setTimeout(function () { if (!closing && !armed) { try { armGate(); } catch (e) {} } }, CAP_MS);

  /* اللمس/الكيبورد: الزرار هدف لمس واسع، والشاشة كلها بتستجيب */
  boot.addEventListener('pointerdown', function (e) {
    if (!armed) return;
    try { e.preventDefault(); } catch (_) {}
    enter();
  }, { passive: false });
  boot.addEventListener('click', function () { if (armed) enter(); });
  win.addEventListener('keydown', function (e) {
    if (armed && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
      try { e.preventDefault(); } catch (_) {}
      enter();
    }
  });

})();

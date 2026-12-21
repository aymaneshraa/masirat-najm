/* مسيرة نجم V142 — التدريب نسخة ٢: اختيار الفريق، جزاء حقيقي، فاول بمنطقة، تمرير متواصل
   طلب أيمن: «التدريب سطحي». الشكل الجديد:
     1) أول ما تدخل التدريب بتختار فريقك — فريق واحد بس، مفيش اختيار خصم (الخصم مش بيظهر إلا حارس).
     2) الجزاء بيتنفّذ بتقنية الماتش نفسها: restart('pen') من المحرك (خطوة، وقفة، ارتماء الحارس).
     3) الفاول: بتختار المنطقة (يمين/نص/شمال × قريب/بعيد) والكورة بتتحط هناك وrestart('fk')
        من المحرك، فالحيطة والحارس واللفّة كلهم بتوع الماتش.
     4) التمرير متواصل: الكورة بترجع لك على طول بعد كل تمريرة — مفيش توقف ولا إعادة ترتيب.
   كل حاجة برّه core.js: الملف ده بيستخدم واجهة المحرك العامة بس. التحميل بعد v141. */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function EN() { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); }
  function T(ar, en) { return EN() ? en : ar; }
  function Lx() { return (typeof L === 'number') ? L : 105; }
  function CYx() { return (typeof CY === 'number') ? CY : 34; }
  function toast2(s) { try { if (typeof toast === 'function') toast(s); } catch (e) {} }

  var D = { on: false, kind: null, m: null, team: null, n: 0, goals: 0, passes: 0, lost: 0, wait: 0, lastOwner: null, raf: null, lastT: 0, zone: null, pick: null, phase: '' };

  /* ---------- قائمة الأندية للاختيار ---------- */
  function clubs() {
    var out = [];
    try {
      var real = (typeof REAL !== 'undefined' && REAL) ? REAL : null;
      if (!real) return out;
      var keys = Object.keys(real);
      for (var i = 0; i < keys.length && out.length < 120; i++) {
        var arr = real[keys[i]] || [];
        for (var j = 0; j < arr.length && out.length < 120; j++) {
          var r = arr[j];
          if (!r || !r[0]) continue;
          out.push({ name: r[0], short: r[6] || String(r[0]).slice(0, 3), kitArr: [r[2], r[3], r[4]], R: r[1], cc: keys[i] });
        }
      }
    } catch (e) {}
    return out;
  }

  var CSS = [
    '#v142pick{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:rgba(4,6,9,.86);padding:10px}',
    '#v142pick.on{display:flex}',
    '#v142pick .box{width:min(760px,96vw);max-height:92vh;overflow:auto;background:linear-gradient(180deg,#181B22,#0C0E12);border-radius:14px;padding:12px 14px;color:#EEF2FF;box-shadow:0 18px 44px rgba(0,0,0,.6)}',
    '#v142pick h3{margin:0 0 4px;font-size:15px}',
    '#v142pick p{margin:0 0 10px;font-size:11.5px;color:#A99D86}',
    '#v142pick .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}',
    '#v142pick button{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px 10px;border-radius:9px;border:0;cursor:pointer;background:rgba(255,255,255,.06);color:#F6F1E6;font:700 12.5px Changa,sans-serif;text-align:start}',
    '#v142pick button:active,#v142pick button.on{background:linear-gradient(180deg,#F3D67A,#C99A2B);color:#12100A}',
    '#v142pick .r{font-size:11px;opacity:.75}',
    '#v142zones{position:fixed;inset:0;z-index:81;display:none;align-items:center;justify-content:center;background:rgba(4,6,9,.86);padding:10px}',
    '#v142zones.on{display:flex}',
    '#v142zones .box{width:min(620px,96vw);background:linear-gradient(180deg,#181B22,#0C0E12);border-radius:14px;padding:12px 14px;color:#EEF2FF}',
    '#v142zones h3{margin:0 0 8px;font-size:15px;text-align:center}',
    '#v142zones .pg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;direction:ltr}',
    '#v142zones button{padding:16px 8px;border-radius:10px;border:0;cursor:pointer;background:rgba(255,255,255,.07);color:#F6F1E6;font:800 12px Changa,sans-serif}',
    '#v142zones button:active{background:linear-gradient(180deg,#F3D67A,#C99A2B);color:#12100A}',
    '#v142zones .hint{margin-top:8px;font-size:11px;color:#A99D86;text-align:center}',
    '#v142hud{position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:70;display:none;align-items:center;gap:10px;padding:5px 12px;border-radius:999px;background:rgba(8,11,16,.78);color:#F3E9CF;font:800 12.5px Changa,sans-serif}',
    '#v142hud.on{display:flex}',
    '#v142hud b{color:#F3D67A}',
    '#v142hud button{border:0;border-radius:999px;padding:4px 10px;background:rgba(255,255,255,.1);color:#F6F1E6;font:700 11px Changa,sans-serif;cursor:pointer}'
  ].join('\n');

  function inject() {
    if ($('v142CSS')) return;
    var st = document.createElement('style');
    st.id = 'v142CSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  /* ---------- واجهة اختيار الفريق ---------- */
  function picker(open, cb) {
    if (cb) picker.cb = cb;
    var box = $('v142pick');
    if (!box) {
      box = document.createElement('div');
      box.id = 'v142pick';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-club]') : null;
        if (!b) return;
        var i = +b.getAttribute('data-club');
        var list = clubs();
        var c = list[i];
        box.className = '';
        if (c && picker.cb) picker.cb(c);
      });
    }
    if (!open) { box.className = ''; return; }
    var list = clubs();
    var html = '<div class="box"><h3>' + T('بتتدرّب مع مين؟', 'Which team are you training with?') + '</h3>' +
      '<p>' + T('اختار فريقك — فريق واحد بس، من غير خصم.', 'Pick your team — one team only, no opponent.') + '</p><div class="grid">';
    for (var i = 0; i < list.length; i++) {
      html += '<button type="button" data-club="' + i + '"><span>' + list[i].name + '</span><span class="r">' + (list[i].R || '') + '</span></button>';
    }
    html += '</div></div>';
    box.innerHTML = html;
    box.className = 'on';
  }

  /* ---------- اختيار منطقة الفاول ---------- */
  function zones(open, cb) {
    if (cb) zones.cb = cb;
    var box = $('v142zones');
    if (!box) {
      box = document.createElement('div');
      box.id = 'v142zones';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-z]') : null;
        if (!b) return;
        box.className = '';
        if (zones.cb) zones.cb(b.getAttribute('data-z'));
      });
    }
    if (!open) { box.className = ''; return; }
    var names = [['farL', T('بعيد · شمال', 'Far · left')], ['farC', T('بعيد · نص', 'Far · centre')], ['farR', T('بعيد · يمين', 'Far · right')],
      ['nearL', T('قريب · شمال', 'Near · left')], ['nearC', T('قريب · نص', 'Near · centre')], ['nearR', T('قريب · يمين', 'Near · right')]];
    var html = '<div class="box"><h3>' + T('الفاول من فين؟', 'Where is the free kick?') + '</h3><div class="pg">';
    for (var i = 0; i < names.length; i++) html += '<button type="button" data-z="' + names[i][0] + '">' + names[i][1] + '</button>';
    html += '</div><div class="hint">' + T('الحيطة والحارس واللفّة من محرك الماتش نفسه.', 'Wall, keeper and curl come from the match engine.') + '</div></div>';
    box.innerHTML = html;
    box.className = 'on';
  }

  /* أسماء المناطق بالعربي/الإنجليزي حسب لغة اللعبة — ممنوع يظهر مفتاح داخلي زي nearC */
  function zoneLabel(z) {
    var m = {
      farL: ['بعيد · شمال', 'Far · left'], farC: ['بعيد · نص', 'Far · centre'], farR: ['بعيد · يمين', 'Far · right'],
      nearL: ['قريب · شمال', 'Near · left'], nearC: ['قريب · نص', 'Near · centre'], nearR: ['قريب · يمين', 'Near · right']
    };
    var e = m[z] || null;
    return e ? T(e[0], e[1]) : '';
  }

  /* الشريط ميقعدش فوق بانر المحرك («ضربة حرة» وغيره): بنقيس البانر وننزل تحته */
  function placeHud() {
    try {
      var el = $('v142hud');
      if (!el) return;
      var bn = document.getElementById('banner');
      var top = 6;
      if (bn) {
        var r = bn.getBoundingClientRect();
        if (r && r.height > 0 && r.bottom > 0 && r.bottom < 160) top = Math.round(r.bottom) + 6;
      }
      el.style.top = top + 'px';
    } catch (e) {}
  }

  /* ---------- شريط الحالة ---------- */
  function hud(on) {
    var el = $('v142hud');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v142hud';
      el.innerHTML = '<span id="v142hudT"></span><button type="button" id="v142zone">' + T('منطقة الفاول', 'Free-kick zone') + '</button><button type="button" id="v142exit">' + T('خروج', 'Exit') + '</button>';
      document.body.appendChild(el);
      el.querySelector('#v142exit').onclick = function () { stop(); };
      el.querySelector('#v142zone').onclick = function () { if (D.kind === 'fk') zones(true, startFk); };
      try { if (!window.__v142ph) window.__v142ph = setInterval(placeHud, 400); } catch (e) {}
    }
    el.className = on ? 'on' : '';
    update();
  }
  function update() {
    placeHud();
    var t = $('v142hudT');
    if (!t) return;
    var name = D.team ? D.team.name : '';
    if (D.kind === 'shoot') t.innerHTML = name + ' · ' + T('تسديدات', 'Shots') + ' <b>' + D.n + '</b> · ' + T('أهداف', 'Goals') + ' <b>' + D.goals + '</b>';
    else if (D.kind === 'pen') t.innerHTML = name + ' · ' + T('ضربات جزاء', 'Penalties') + ' <b>' + D.n + '</b> · ' + T('أهداف', 'Goals') + ' <b>' + D.goals + '</b>';
    else if (D.kind === 'fk') t.innerHTML = name + ' · ' + T('فاولات', 'Free kicks') + ' <b>' + D.n + '</b> · ' + T('أهداف', 'Goals') + ' <b>' + D.goals + '</b>' + (D.zone ? ' · ' + T('المنطقة', 'Zone') + ' ' + zoneLabel(D.zone) : '');
    else t.innerHTML = name + ' · ' + T('تمريرات', 'Passes') + ' <b>' + D.passes + '</b> · ' + T('ضايع', 'Lost') + ' <b>' + D.lost + '</b>';
  }

  /* ---------- مساعدات الملعب ---------- */
  function parkAll(m, keepTeamIdx) {
    /* الخصم كله بره الملعب ما عدا حارسه: التدريب بفريق واحد */
    try {
      var opp = m.t[1];
      var gk = m.gkOf ? m.gkOf(opp) : null;
      for (var i = 0; i < opp.pl.length; i++) {
        var p = opp.pl[i];
        if (p === gk) continue;
        p.x = 4; p.y = 4 + i * 1.4; p.vx = p.vy = 0; p.wT = null;
      }
      if (gk) { gk.x = Lx() - 1.2; gk.y = CYx(); gk.vx = gk.vy = 0; gk.wT = null; }
    } catch (e) {}
  }

  function myEleven(m) {
    var t = m.t[0];
    return t.pl.filter(function (p) { return p.role !== 'GK'; });
  }

  function humanTo(m, p) {
    if (!m.human) return;
    m.human.ctrl = p; m.human.auto = false; m.human.lock = false;
    m.human.charge = -1; m.human.crossCharge = -1; m.human.fin = false; m.human.chip = false;
  }

  function begin(kind) {
    if (D.on) return;
    var list = clubs();
    if (!list.length) { toast2(T('مفيش فرق متاحة', 'No clubs available')); return; }
    D.kind = kind;
    picker(true, function (team) {
      D.team = team;
      D.n = 0; D.goals = 0; D.passes = 0; D.lost = 0;
      var opp = null;
      for (var i = 0; i < list.length; i++) { if (list[i].name !== team.name) { opp = list[i]; break; } }
      var comp = kind === 'pen' ? T('تدريب · ضربات جزاء', 'Training · penalties')
        : kind === 'fk' ? T('تدريب · فاولات', 'Training · free kicks')
        : kind === 'shoot' ? T('تدريب · تسديد', 'Training · shooting')
        : T('تدريب · تمرير متواصل', 'Training · continuous passing');
      var m = null;
      try { m = window.MNMatch.start({ A: team, B: opp, comp: comp, form: '433', mode: 'train' }); } catch (e) {}
      if (!m) { toast2(T('مقدرتش أبدأ التدريب', 'Could not start the drill')); return; }
      D.m = m; D.on = true; D.wait = 0; D.lastOwner = null; D.zone = null;
      try { m.halfLen = 999999; m.half = 1; m.score[0] = 0; m.score[1] = 0; } catch (e) {}
      hud(true);
      if (kind === 'fk') zones(true, startFk);
      else if (kind === 'pen') startPen();
      else if (kind === 'shoot') startShoot();
      else startPass();
      if (D.raf) { try { cancelAnimationFrame(D.raf); } catch (e) {} }
      D.lastT = 0;
      D.raf = requestAnimationFrame(loop);
    });
  }

  /* ---------- جزاء حقيقي ---------- */
  function startPen() {
    var m = D.m; if (!m) return;
    try {
      parkAll(m);
      m.ff = true;
      m.paused = false;
      m.restart('pen', 0);           /* مسار المحرك: خطوة للمنطقة + ارتماء الحارس */
    } catch (e) {}
    D.phase = 'pen'; D.armAt = Date.now(); D.shotSeen = false; D.armed = true;
    update();
  }

  /* ---------- فاول بمنطقة ---------- */
  function startFk(zone) {
    var m = D.m; if (!m) return;
    D.zone = zone || D.zone || 'farC';
    var zx = 20, zy = 0;
    var near = D.zone.indexOf('near') === 0;
    var dist = near ? 18 : 25;              /* المسافة من المرمى */
    zx = Lx() - dist;
    if (D.zone.indexOf('C') > 0) zy = CYx();
    else if (D.zone.indexOf('L') > 0) zy = CYx() + 9;
    else zy = CYx() - 9;
    try {
      parkAll(m);
      m.ff = true;
      m.paused = false;
      m.restart('fk', 0, zx, zy);     /* مسار المحرك: حيطة + حارس + لفّة */
    } catch (e) {}
    D.phase = 'fk'; D.armAt = Date.now(); D.shotSeen = false; D.armed = true;
    update();
  }

  /* ---------- تمرير متواصل ---------- */
  function startPass() {
    var m = D.m; if (!m) return;
    try {
      parkAll(m);
      m.ff = true;
      m.paused = false;
      m.phase = 'play'; m.pt = 0; m.restartKind = null; m.walk = null; m.banner = null;
      var me = myEleven(m)[0];
      me.x = 40; me.y = CYx(); me.vx = me.vy = 0; me.wT = null; me.fx = 1; me.fy = 0;
      var mates = myEleven(m).slice(1, 4);
      var spots = [[54, CYx() - 10], [58, CYx() + 9], [47, CYx() + 14]];
      for (var i = 0; i < mates.length; i++) { mates[i].x = spots[i][0]; mates[i].y = spots[i][1]; mates[i].vx = mates[i].vy = 0; mates[i].wT = null; }
      var b = m.ball;
      b.owner = me; b.last = me; b.x = me.x + 0.35; b.y = me.y; b.z = 0; b.vx = b.vy = b.vz = 0; b.shot = null;
      humanTo(m, me);
      D.p = me; D.lastOwner = me;
    } catch (e) {}
    D.phase = 'pass';
    update();
  }

  /* ---------- تسديد من اللعب: نفس مسار التسديد في الماتش ---------- */
  function startShoot() {
    var m = D.m; if (!m) return;
    try {
      parkAll(m);
      m.ff = true; m.paused = false;
      m.phase = 'play'; m.pt = 0; m.restartKind = null; m.walk = null; m.banner = null;
      var me = myEleven(m)[0];
      me.x = Lx() - 19; me.y = CYx() + 1.5; me.vx = me.vy = 0; me.wT = null; me.fx = 1; me.fy = 0;
      var mates = myEleven(m).slice(1, 3);
      mates[0] && (mates[0].x = Lx() - 26, mates[0].y = CYx() + 12, mates[0].vx = mates[0].vy = 0);
      var b = m.ball;
      b.owner = me; b.last = me; b.x = me.x + 0.35; b.y = me.y; b.z = 0; b.vx = b.vy = b.vz = 0; b.shot = null;
      humanTo(m, me);
      D.p = me; D.lastOwner = me;
    } catch (e) {}
    D.phase = 'shoot'; D.armAt = Date.now(); D.shotSeen = false; D.armed = true;
    update();
  }

  /* بعد كل تمريرة: الكورة بترجع للاعب على طول — من غير توقف */
  function passTick() {
    var m = D.m; if (!m) return;
    var b = m.ball, o = b.owner;
    /* وصلت لزميل: التمريرة اتحسبت والتحكم بيتنقل له على طول — من غير أي توقف */
    if (o && o.team && o.team.idx === 0) {
      /* أي كورة توصل لزميل بعد ما سابت رجل اللاعب = تمريرة وصلت، حتى لو رجعت لنفس الزميل */
      if (D.inFlight || o !== D.lastOwner) { D.passes++; D.inFlight = false; }
      D.lastOwner = o; D.p = o;
      humanTo(m, o);
      update();
      return;
    }
    if (!o && D.lastOwner && D.lastOwner === m.human.ctrl) D.inFlight = true;
    /* رايحة للخصم: ضايعة، والكورة بترجع للاعب على طول */
    if (o && o.team && o.team.idx === 1) { D.lost++; D.lastOwner = o; update(); giveBack(); return; }
    /* الكورة وقفت أو اللعب اتقطع (بره/ريستارت): نكمّل من غير ما نقف */
    if (m.phase !== 'play') { giveBack(); return; }
    if (!o && Math.hypot(b.vx, b.vy) < 1.5) giveBack();
  }
  function giveBack() {
    var m = D.m; if (!m || !D.p) return;
    try {
      var p = D.p, b = m.ball;
      b.owner = p; b.last = p; b.x = p.x + 0.35; b.y = p.y; b.z = 0; b.vx = b.vy = b.vz = 0; b.shot = null;
      m.restartKind = null; m.phase = 'play'; m.paused = false;
      humanTo(m, p);
      D.lastOwner = p;
    } catch (e) {}
  }

  function loop(ts) {
    if (!D.on) { D.raf = null; return; }
    var now = (typeof ts === 'number' && ts > 0) ? ts : Date.now();
    if (!D.lastT) D.lastT = now;
    var dt = now - D.lastT;
    if (dt >= 60) {
      D.lastT = now;
      try {
        var m = D.m;
        if (m && (typeof App === 'undefined' || App.match === m)) {
          if (D.kind === 'pass') passTick();
          if (D.kind === 'pen' || D.kind === 'fk' || D.kind === 'shoot') {
            var sc = (m.score && m.score[0]) || 0;
            if (sc > (D.base || 0)) {
              D.base = sc; D.goals++; D.n++; D.armed = false; update();
              setTimeout(function () { if (D.kind === 'pen') startPen(); else if (D.kind === 'fk') startFk(); else if (D.kind === 'shoot') startShoot(); }, 1500);
            } else if (D.armed) {
              if (!m.ball.owner && m.phase === 'play') D.shotSeen = true;
              /* الضربة خلصت من غير جون: محاولة ضايعة، ونعيد من غير ما نقف */
              if (D.shotSeen && m.phase === 'play' && m.restartKind !== 'pen' && m.restartKind !== 'fk' && Date.now() - D.armAt > 2500 && (m.ball.owner || Math.hypot(m.ball.vx, m.ball.vy) < 2)) {
                D.n++; D.armed = false; update();
                setTimeout(function () { if (D.kind === 'pen') startPen(); else if (D.kind === 'fk') startFk(); else if (D.kind === 'shoot') startShoot(); }, 1200);
              }
            }
          }
        }
      } catch (e) {}
    }
    D.raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (D.raf) { try { cancelAnimationFrame(D.raf); } catch (e) {} D.raf = null; }
    var m = D.m;
    D.on = false; D.m = null; D.phase = '';
    hud(false);
    picker(false); zones(false);
    try { if (m) { m.paused = true; m.ff = false; } } catch (e) {}
    try { if (typeof App !== 'undefined' && App && App.match) App.match = null; } catch (e) {}
    try { if (window.MNTrain && typeof MNTrain.stop === 'function') { /* الحالة القديمة */ } } catch (e) {}
  }

  /* ---------- الواجهة: نستبدل أزرار التدريب القديمة ---------- */
  function boot() {
    inject();
    /* نضيف طبقة أزرار فوق شاشة التدريب القديمة: جزاء حقيقي · فاول بمنطقة · تمرير متواصل */
    var scr = $('scr-train');
    if (!scr) return;
    if ($('v142bar')) return;
    var bar = document.createElement('div');
    bar.id = 'v142bar';
    bar.style.cssText = 'display:flex;gap:6px;padding:4px 8px 8px;flex-wrap:wrap;justify-content:center';
    bar.innerHTML =
      '<button type="button" class="btn gold" data-v142="shoot">' + T('التسديد', 'Shooting') + '</button>' +
      '<button type="button" class="btn gold" data-v142="pen">' + T('ضربات الجزاء (حقيقية)', 'Penalties (real)') + '</button>' +
      '<button type="button" class="btn gold" data-v142="fk">' + T('فاول بمنطقة', 'Free kick by zone') + '</button>' +
      '<button type="button" class="btn gold" data-v142="pass">' + T('تمرير متواصل', 'Continuous passing') + '</button>';
    bar.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-v142]') : null;
      if (!b) return;
      begin(b.getAttribute('data-v142'));
    });
    var grid = scr.querySelector('.tr-grid');
    /* (١٢-١٣) مجموعة التدريبات القديمة بتتشال خالص: مجموعة واحدة بس اللي تظهر */
    if (grid) { grid.style.display = 'none'; try { grid.innerHTML = ''; } catch (e) {} }
    var oldTitle = scr.querySelector('.tr-note,.tr-head');
    if (oldTitle) oldTitle.style.display = 'none';
    if (grid && grid.parentNode) grid.parentNode.insertBefore(bar, grid);
    else scr.appendChild(bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', boot);
  setTimeout(boot, 1500);

  window.__V142 = { begin: begin, stop: stop, state: D, clubs: clubs };
})();

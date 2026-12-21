/* مسيرة نجم V119 — التدريب: شاشة التدريب + تدريب التسديد + تدريب التمرير
   أيمن طلب مود تدريب فيه ٤ تدريبات (تسديد · تمرير · فاولات · ضربات جزاء).
   البناء ده فيه التلاتة الأولى (تسديد · تمرير · جزاء)؛ الفاولات بس اللي لسه «قريباً».
   كل تدريب بيعيد استخدام الماتش نفسه: نفس المحرك، نفس الحكم، نفس الحارس.
   مفيش أي تعديل في منطق الماتش — الملف ده بس بيحط الكورة واللاعيبة في مكان السيناريو
   وبيعدّ المحاولات ويقرأ النتيجة من المحرك.
   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html + البصمة.
   (١٢-١٢) شرح «أول ماتش» اتشال من اللعبة كلها، فالتدريب مش محتاج يخبّيه. */
(function () {
  'use strict';

  /* بلاطة «التدريب» في القايمة. البناء ١ بيسيبها شغالة (٤ + ٤). */
  var TRAIN_LIVE = true;
  var GOLD = '#E7BE4C';
  var EN = !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en'));
  function T(ar, en) { return EN ? en : ar; }
  function $(id) { return document.getElementById(id); }
  function toast2(msg) { try { if (typeof toast === 'function') toast(msg); } catch (e) {} }
  function nowMs() { try { return (window.performance && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }

  /* ---------- أيقونات ---------- */
  var IC = {
    shoot: '<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="4"/><path d="M6 6l12 12"/>',
    pass: '<circle cx="14" cy="44" r="6"/><circle cx="48" cy="20" r="6"/><path d="M19 40 43 24"/><path d="M36 18h12v12"/>',
    foul: '<path d="M32 8 56 50H8z"/><path d="M32 26v10"/><circle cx="32" cy="43" r="1.6"/>',
    pen: '<rect x="8" y="16" width="48" height="32" rx="3"/><path d="M8 32h48"/><circle cx="32" cy="32" r="5"/>'
  };

  /* ---------- الشاشة ---------- */
  var CSS = [
    'body #scr-train .tr-grid{display:grid;grid-template-columns:1fr 1fr;gap:clamp(6px,1.6vh,12px);flex:1;min-height:0;padding-bottom:6px}',
    'body #scr-train .hm-tile{padding:8px 14px}',
    'body #scr-train .hm-tile .ico{width:clamp(26px,7vh,44px);height:clamp(26px,7vh,44px);opacity:.9}',
    'body #scr-train .hm-tile b{font-size:clamp(14px,3.6vh,20px)}',
    'body #scr-train .hm-tile small{font-size:clamp(9px,2.3vh,12px)}',
    'body #scr-train .hm-tile.tr-soon{pointer-events:none;opacity:.72;background:linear-gradient(180deg,rgba(21,17,9,.55),rgba(9,8,5,.62));box-shadow:inset 0 0 0 1px rgba(231,190,76,.16)}',
    'body #scr-train .hm-tile.tr-soon b{color:#9C9077}',
    'body #scr-train .tr-chip{position:relative;z-index:2;align-self:flex-start;font-size:clamp(8px,2vh,10px);font-weight:800;color:#C9A34A;background:rgba(231,190,76,.10);border-radius:999px;padding:1px 7px;margin-top:2px}',
    /* شريط التدريب فوق في الماتش */
    '#v119hud{position:fixed;left:50%;top:max(30px,calc(env(safe-area-inset-top) + 26px));transform:translateX(-50%);z-index:60;display:none;',
    '  align-items:center;gap:10px;padding:4px 10px;border-radius:999px;background:rgba(10,8,6,.86);',
    '  border:1px solid rgba(231,190,76,.35);font-family:Changa,sans-serif;color:#F6F1E6;font-size:13px;font-weight:700;direction:rtl}',
    '#v119hud.on{display:flex}',
    '#v119hud b{color:' + GOLD + '}',
    '#v119hud button{font:700 12px Changa,sans-serif;background:rgba(255,255,255,.08);color:#F6F1E6;border:0;border-radius:999px;padding:3px 10px;cursor:pointer}',
    /* نتيجة التدريب */
    '#v119res{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:rgba(4,3,2,.76);direction:rtl;font-family:Changa,sans-serif}',
    '#v119res.on{display:flex}',
    '#v119res .v119c{width:min(400px,84vw);background:linear-gradient(180deg,#16120B,#0A0806);border:1px solid rgba(231,190,76,.35);',
    '  border-radius:16px;padding:16px 20px 18px;text-align:center;color:#F6F1E6;box-shadow:0 24px 60px rgba(0,0,0,.72)}',
    '#v119res .v119h3{margin:0 0 4px;font-size:clamp(16px,4.4vh,22px);color:' + GOLD + ';font-weight:800}',
    '#v119res .v119big{font-size:clamp(26px,8vh,44px);font-weight:800;line-height:1.1;margin:2px 0 2px}',
    '#v119res .v119p{margin:0 0 14px;font-size:clamp(11px,2.7vh,14px);color:#A99D86}',
    '#v119res .v119b{display:flex;gap:10px;width:100%}',
    '#v119res .v119b button{flex:1;min-height:44px;border:0;border-radius:10px;font:700 15px Changa,sans-serif;cursor:pointer}',
    '#v119res .v119again{background:linear-gradient(180deg,#F3D67A,#C99A2B);color:#12100A}',
    '#v119res .v119back{background:rgba(255,255,255,.08);color:#F6F1E6;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}',
    /* (٤:٢٠) لوحة اختيار لاعب التدريب + صفاته */
    '#v119pick{position:fixed;left:0;right:0;bottom:0;z-index:2147482000;display:none;flex-direction:column;',
    '  gap:6px;padding:8px 10px max(10px,env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(12,10,7,.94),rgba(6,5,4,.98));',
    '  border-top:1px solid rgba(231,190,76,.35);direction:rtl;font-family:Changa,sans-serif;color:#F6F1E6}',
    '#v119pick.on{display:flex}',
    '#v119pick .hd{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '#v119pick .hd b{font-size:13px;color:' + GOLD + '}',
    '#v119pick .hd button{font:700 12px Changa,sans-serif;background:rgba(255,255,255,.08);color:#F6F1E6;border:0;border-radius:999px;padding:4px 12px}',
    '#v119pick .row{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;-webkit-overflow-scrolling:touch}',
    '#v119pick .pl{flex:0 0 auto;min-width:132px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,.05);',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.10);text-align:right;cursor:pointer}',
    '#v119pick .pl.on{background:rgba(231,190,76,.16);box-shadow:inset 0 0 0 1px rgba(231,190,76,.75)}',
    '#v119pick .pl b{display:block;font-size:12px;font-weight:800;white-space:nowrap}',
    '#v119pick .pl i{font-style:normal;font-size:10px;color:#A99D86}',
    '#v119pick .pl .at{display:flex;gap:7px;margin-top:3px;font-size:10px;color:#D8CFB8;direction:ltr;justify-content:flex-end}',
    '#v119pick .pl .at u{text-decoration:none;color:#8E8371}',
    'body #v119hud button#v119pickBtn{background:rgba(231,190,76,.18)}',
    /* بلاطة التدريب في القايمة */
    'body #scr-title #v118Soon{display:none}'
  ].join('\n');

  function injectCSS() {
    if ($('v119TrainCSS')) return;
    var st = document.createElement('style');
    st.id = 'v119TrainCSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  function tile(kind, label, sub, soon) {
    var b = document.createElement(soon ? 'div' : 'button');
    if (!soon) b.type = 'button';
    b.className = 'hm-tile' + (soon ? ' tr-soon' : '');
    if (!soon) b.setAttribute('data-drill', kind);
    b.innerHTML = '<span class="ico"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + IC[kind] + '</svg></span>' +
      '<b>' + label + '</b>' + (soon ? '<span class="tr-chip">' + T('قريباً', 'Soon') + '</span>' : '<small>' + sub + '</small>');
    return b;
  }

  function buildScreen() {
    if ($('scr-train')) return;
    var s = document.createElement('section');
    s.className = 'screen';
    s.id = 'scr-train';
    s.innerHTML = '<div class="topbar"><h2 class="ttl">' + T('التدريب', 'Training') + '</h2>' +
      '<div class="row"><button class="btn ghost sm" id="trBack" type="button">' + T('رجوع', 'Back') + '</button></div></div>' +
      '<div class="tr-grid"></div>';
    document.body.appendChild(s);
    var g = s.querySelector('.tr-grid');
    g.appendChild(tile('shoot', T('التسديد', 'Shooting'), T('١٠ محاولات · سجّل أكبر عدد', '10 shots · score as many')));
    g.appendChild(tile('pass', T('التمرير', 'Passing'), T('١٠ تمريرات من غير ما تتقطع', '10 passes without losing it')));
    g.appendChild(tile('foul', T('الفاولات', 'Fouls'), T('فاولات من برّه الصندوق · حيطة وحارس', 'Free kicks · wall and keeper')));
    g.appendChild(tile('pen', T('ضربات الجزاء', 'Penalties'), T('١٠ ضربات · سجّل أكبر عدد', '10 penalties · score as many')));
    $('trBack').addEventListener('click', function () { try { show('title'); } catch (e) {} });
    g.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-drill]') : null;
      if (!el) return;
      var k = el.getAttribute('data-drill');
      if (k === 'shoot') startDrill('shoot');
      else if (k === 'pass') startDrill('pass');
      else if (k === 'foul') startDrill('foul');
      else if (k === 'pen') startDrill('pen');
    });
  }

  /* ---------- بلاطة «التدريب» في القايمة ---------- */
  function menuTile() {
    if (!TRAIN_LIVE) return;
    var scr = $('scr-title');
    if (!scr || $('vTrain')) return;
    var grid = scr.querySelector('.hm-grid');
    if (!grid) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'vTrain';
    b.className = 'hm-tile t-train';
    b.style.order = '9';/* بعد «الإعدادات» (order 8) — كده الشبكة بترجع ٤ + ٤ والتدريب تامن بلاطة */
    b.innerHTML = '<span class="v118ico"><svg viewBox="0 0 64 64">' + IC.shoot + '</svg></span>' +
      '<b>' + T('التدريب', 'Training') + '</b>' +
      '<small>' + T('تسديد · تمرير · فاولات · جزاء', 'Shooting · passing · free kicks · penalties') + '</small>';
    b.addEventListener('click', function () { try { show('train'); } catch (e) {} });
    grid.appendChild(b);
  }

  /* ---------- أدوات المحرك ---------- */
  function L0() { return (typeof L === 'number') ? L : 105; }
  function CY0() { return (typeof CY === 'number') ? CY : 34; }

  function park(t, m, baseX) {
    for (var i = 0; i < t.pl.length; i++) {
      var p = t.pl[i];
      if (!p || p.role === 'GK') continue;
      p.x = baseX + (i % 3) * 2.2;
      p.y = 8 + (i % 8) * 5.2;
      p.vx = p.vy = 0; p.wT = null; p.des = null; p.tgt = null;
    }
  }

  /* (٤:٢٠) اللاعب اللي بيتدرّب: لو اختار واحد من لوحة اللاعبين نستخدمه، وإلا أول لاعب مش حارس */
  function pickOf(team) {
    var p = DR.pick;
    if (p && team && team.pl && team.pl.indexOf(p) >= 0 && p.role !== 'GK') return p;
    return (team.pl.filter(function (x) { return x.role !== 'GK'; })[0]) || team.pl[0];
  }

  function resetBallTo(m, p) {
    var b = m.ball;
    b.owner = p; b.last = p; b.x = p.x + 0.35; b.y = p.y;
    b.z = 0; b.vx = b.vy = b.vz = 0; b.shot = null; b.passFrom = null; b.target = null;
  }

  /* ---------- مشغّل التدريب ---------- */
  var DR = {
    on: false, kind: null, m: null, n: 0, total: 10, goals: 0, passes: 0, lost: 0,
    ended: false, wait: 0, after: 'setup', attT: 0, shot: false, shotT: 0, base: 0,
    p: null, pick: null, freeze: false, raf: null, last: 0, lastOwner: null
  };

  function clubs() {
    var A = null, B = null;
    try {
      var real = (typeof REAL !== 'undefined' && REAL) ? REAL : (window.REAL || null);
      if (real) {
        var keys = Object.keys(real);
        for (var i = 0; i < keys.length && !A; i++) {
          var arr = real[keys[i]] || [];
          for (var j = 0; j < arr.length; j++) {
            var r = arr[j];
            if (!r || !r[0]) continue;
            var c = { name: r[0], short: r[6] || ((typeof realShort === 'function') ? realShort(r[0]) : String(r[0]).slice(0, 3)), kitArr: [r[2], r[3], r[4]], R: r[1], cc: keys[i] };
            if (!A) A = c;
            else if (!B && c.name !== A.name) B = c;
          }
        }
      }
    } catch (e) {}
    return { A: A, B: B };
  }

  function startDrill(kind) {
    if (DR.on) return;
    if (!window.MNMatch || typeof window.MNMatch.start !== 'function') { toast2(T('التدريب محتاج ماتش', 'Training needs the match engine')); return; }
    var cs = clubs();
    if (!cs.A || !cs.B) { toast2(T('مفيش فرق متاحة', 'No clubs available')); return; }
    var comp = kind === 'shoot' ? T('تدريب · تسديد', 'Training · shooting')
      : kind === 'pen' ? T('تدريب · جزاء', 'Training · penalties')
      : kind === 'foul' ? T('تدريب · فاولات', 'Training · free kicks')
      : T('تدريب · تمرير', 'Training · passing');
    var m = null;
    try { m = window.MNMatch.start({ A: cs.A, B: cs.B, comp: comp, form: '433', mode: 'train' }); } catch (e) {}
    if (!m) { toast2(T('مقدرتش أبدأ التدريب', 'Could not start the drill')); return; }

    DR.on = true; DR.kind = kind; DR.m = m; DR.n = 0; DR.goals = 0; DR.passes = 0; DR.lost = 0;
    DR.ended = false; DR.wait = 0; DR.after = 'setup'; DR.attT = 0; DR.shot = false; DR.shotT = 0;
    DR.base = 0; DR.freeze = false; DR.p = null; DR.pick = null; DR.lastOwner = null; DR.looseFrom = null;
    try { m.halfLen = 999999; m.half = 1; m.score[0] = 0; m.score[1] = 0; } catch (e) {}
    /* بنسمع أحداث المحرك نفسه: جون/صد/خارج — أسرع وأدق من الاستطلاع */
    try {
      var prev = m.onEvent;
      m.onEvent = function (type, d, mm) {
        try { if (DR.on && DR.m === mm) onEngineEvent(type, d || {}); } catch (e) {}
        if (prev) return prev.apply(this, arguments);
      };
    } catch (e) {}
    hud(true);
    setup();
    if (DR.raf) { try { cancelAnimationFrame(DR.raf); } catch (e) {} }
    DR.last = 0;
    DR.raf = requestAnimationFrame(loop);
    setTimeout(function () {
      try {
        if (DR.on && DR.kind === kind) {
          if (kind === 'pass') toast2(T('مرّر بزرار ✕', 'Pass with the ✕ button'));
          else if (kind === 'foul') toast2(T('سدّد بزرار □ — اسحب لفوق عشان تلفّها حوالين الحيطة', 'Shoot with □ — drag up to curl it round the wall'));
          else toast2(T('سدّد بزرار □', 'Shoot with the □ button'));
        }
      } catch (e) {}
    }, 1200);
  }

  /* أحداث المحرك اللي بتحسم المحاولة */
  function onEngineEvent(type, d) {
    var mine = !d.p || !d.p.team || d.p.team.idx === 0;
    if (DR.kind === 'shoot' || DR.kind === 'pen' || DR.kind === 'foul') {
      if (type === 'goal') { endAttempt(d.team === 0); return; }
      if (type === 'save' || type === 'miss' || type === 'woodwork') { if (mine) endAttempt(false); return; }
      if (type === 'shot' && mine) { DR.shot = true; DR.shotT = DR.attT; }
    }
  }

  function setup() {
    var m = DR.m; if (!m) return;
    try {
      m.phase = 'play'; m.pt = 0; m.walk = null; m.rpFrames = null; m.rpHold = null;
      m.celebrator = null; m.pen = null; m.restartKind = null; m.started = true;
      m.banner = null; m.paused = false; m.subPause = 0; m.ff = false;
      var b = m.ball;
      b.z = 0; b.vx = b.vy = b.vz = 0; b.shot = null; b.passFrom = null; b.target = null; b.inHands = null;
      if (DR.kind === 'shoot') {
        var me = m.t[0], opp = m.t[1];
        park(opp, m, 6);
        var gk = m.gkOf(opp);
        if (gk) { gk.x = L0() - 1.4; gk.y = CY0(); gk.vx = gk.vy = 0; gk.wT = null; }
        park(me, m, 30);
        var st = pickOf(me);
        st.x = L0() - 16.5; st.y = CY0() + 1.5; st.vx = st.vy = 0; st.wT = null; st.fx = 1; st.fy = 0;
        resetBallTo(m, st);
        b.x = st.x + 0.35; b.y = st.y;
        DR.p = st;
        if (m.human) {
          m.human.ctrl = st; m.human.charge = -1; m.human.auto = false;
          /* لو الإعدادات على «تحكم لاعب واحد» المحرك بيربط التحكم بالنجم، والتدريب مفيش فيه نجم — بنفكّها هنا بس */
          m.human.lock = false;
        }
      } else if (DR.kind === 'pen') {
        /* ضربة جزاء: الكورة على علامة الجزاء بالظبط (١١ م) والمنفّذ واقف وراها والحارس على خط مرماه.
           (١٢-١٢) مابنستعملش restart('pen') بتاع المحرك هنا: بيفرّز اللاعب البشري (penWait) لحد ما
           تسجيل التسديدة يحصل، وده مسار متبني للمنفّذ الآلي. بنستخدم نفس مسار التسديد العادي من علامة
           الجزاء، فالحارس بيرتمي والكورة بتتحسب من المحرك نفسه. */
        var me3 = m.t[0], opp3 = m.t[1];
        park(opp3, m, 6);
        var gk3 = m.gkOf(opp3);
        if (gk3) { gk3.x = L0() - 1.2; gk3.y = CY0(); gk3.vx = gk3.vy = 0; gk3.wT = null; }
        park(me3, m, 30);
        var tk3 = pickOf(me3);
        tk3.x = L0() - 11.35; tk3.y = CY0(); tk3.vx = tk3.vy = 0; tk3.wT = null; tk3.fx = 1; tk3.fy = 0;
        resetBallTo(m, tk3);
        b.x = L0() - 11; b.y = CY0();
        DR.p = tk3;
        if (m.human) { m.human.ctrl = tk3; m.human.charge = -1; m.human.auto = false; m.human.lock = false; }
      } else if (DR.kind === 'foul') {
        /* فاول من برّه الصندوق: الكورة على ٢٢ م، والحيطة ٤ لاعبين على ٩.١٥ م من الكورة على خط المرمى،
           والحارس على خطه. اللاعب بيسدّد بنفس مسار التسديد العادي، فالحارس والحيطة بيتفاعلوا من المحرك. */
        var me4 = m.t[0], opp4 = m.t[1];
        park(opp4, m, 86);
        var gk4 = m.gkOf(opp4);
        if (gk4) { gk4.x = L0() - 1.3; gk4.y = CY0(); gk4.vx = gk4.vy = 0; gk4.wT = null; }
        park(me4, m, 34);
        var sh = pickOf(me4);
        var bx = L0() - 22, by = CY0() + 7;
        sh.x = bx - 1.2; sh.y = by + 0.4; sh.vx = sh.vy = 0; sh.wT = null; sh.fx = 1; sh.fy = 0;
        resetBallTo(m, sh);
        b.x = bx; b.y = by;
        DR.p = sh;
        var dx = L0() - bx, dy = CY0() - by, dl = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / dl, uy = dy / dl, px = -uy, py = ux;
        var wx = bx + ux * 9.15, wy = by + uy * 9.15;
        var wall = opp4.pl.filter(function (q) { return q.role !== 'GK'; }).slice(0, 4);
        var offs = [-2.9, -1.0, 0.9, 2.8];
        for (var wi = 0; wi < wall.length; wi++) {
          var o2 = offs[wi] == null ? 0 : offs[wi];
          wall[wi].x = wx + px * o2; wall[wi].y = wy + py * o2;
          wall[wi].vx = wall[wi].vy = 0; wall[wi].wT = null;
        }
        if (m.human) { m.human.ctrl = sh; m.human.charge = -1; m.human.auto = false; m.human.lock = false; }
      } else {
        var me2 = m.t[0], opp2 = m.t[1];
        park(opp2, m, 84);
        park(me2, m, 30);
        var h = pickOf(me2);
        h.x = 40; h.y = CY0(); h.vx = h.vy = 0; h.wT = null; h.fx = 1; h.fy = 0;
        var mates = me2.pl.filter(function (p) { return p !== h && p.role !== 'GK'; }).slice(0, 3);
        var spots = [[54, CY0() - 11], [58, CY0() + 10], [47, CY0() + 15]];
        for (var i = 0; i < mates.length; i++) { mates[i].x = spots[i][0]; mates[i].y = spots[i][1]; mates[i].vx = mates[i].vy = 0; mates[i].wT = null; }
        var pres = opp2.pl.filter(function (p) { return p.role !== 'GK'; }).slice(0, 3);
        var pspots = [[80, CY0() - 9], [82, CY0() + 8], [74, CY0() + 15]];
        for (var k = 0; k < pres.length; k++) { pres[k].x = pspots[k][0]; pres[k].y = pspots[k][1]; pres[k].vx = pres[k].vy = 0; pres[k].wT = null; }
        resetBallTo(m, h);
        DR.p = h;
        if (m.human) { m.human.ctrl = h; m.human.charge = -1; m.human.auto = false; m.human.lock = false; }
      }
      DR.ended = false; DR.attT = 0; DR.shot = false; DR.shotT = 0; DR.lastOwner = m.ball.owner; DR.looseFrom = null;
      DR.base = (m.score && m.score[0]) || 0;
    } catch (e) {}
    snapCam();
    hudUpdate();
  }

  /* الكاميرا بتقعد على مكان التدريب على طول — من غير ما تتحرك من نص الملعب (كانت بتاخد ثواني
     لحد ما توصل، فأول ما تدخل التدريب كنت بتشوف الملعب كله قبل ما تلاقي اللاعب) */
  function snapCam() {
    var m = DR.m, p = DR.p;
    if (!m || !p) return;
    try {
      var Lx = L0();
      if (m.cam) {
        m.cam.lx = 0;
        m.cam.x = Math.max(20, Math.min(Lx - 20, p.x));
        if (m.cam.F && m.cam.want) m.cam.cy = m.cam.want(p.y);
      }
    } catch (e) {}
  }

  /* الكورة ترجع للاعب التدريب من غير ما نعيد ترتيب الملعب */
  function giveBall() {
    var m = DR.m, p = DR.p;
    if (!m || !p) return;
    try {
      m.phase = 'play'; m.restartKind = null; m.walk = null; m.banner = null; m.paused = false; m.subPause = 0;
      resetBallTo(m, p);
      if (m.human) { m.human.ctrl = p; m.human.charge = -1; m.human.auto = false; m.human.lock = false; }
      DR.lastOwner = m.ball.owner;
      DR.base = (m.score && m.score[0]) || 0;
      DR.ended = false; DR.attT = 0; DR.shot = false; DR.shotT = 0; DR.looseFrom = null;
    } catch (e) {}
    snapCam();
    hudUpdate();
  }

  function endAttempt(goal) {
    var m = DR.m; if (!m || DR.ended) return;
    DR.ended = true;
    if (goal) DR.goals++;
    DR.n++;
    hudUpdate();
    /* (٤:٢٠) تدريب من غير سقف: العدّاد بيفضل يعد ومافيش نهاية للمحاولات */
    /* بنجمّد المحرك في حالة الهدف/الصد، وبعد ١.٤ ث نعيد ترتيب المحاولة من الأول */
    DR.freeze = true;
    try { m.paused = true; } catch (e) {}
    DR.wait = 1400; DR.after = 'setup';
  }

  function endPass(ok) {
    var m = DR.m; if (!m || DR.ended) return;
    DR.ended = true;
    if (ok) DR.passes++; else DR.lost++;
    hudUpdate();
    /* (٤:٢٠) من غير سقف — بيمرّر قد ما يحب */
    DR.freeze = true;
    try { m.paused = true; } catch (e) {}
    DR.wait = 800; DR.after = 'ball';
  }

  /* عدّاد مربوط بالرسم نفسه (rAF) — بيتحرك بالوقت الحقيقي، مش بـsetInterval اللي بيتبطّن على جهاز ضعيف */
  function loop(ts) {
    if (!DR.on) { DR.raf = null; return; }
    var now = (typeof ts === 'number' && ts > 0) ? ts : nowMs();
    if (!DR.last) DR.last = now;
    var dt = now - DR.last;
    if (dt >= 50) { DR.last = now; try { step(dt); } catch (e) {} }
    DR.raf = requestAnimationFrame(loop);
  }

  function step(dt) {
    var m = DR.m;
    if (!DR.on || !m) return;
    if (typeof App !== 'undefined' && App && App.match !== m) { stopDrill(true); return; }
    try { if (m.rec && m.rec.length > 18) m.rec.length = 0; } catch (e) {}
    if (DR.freeze) { try { m.paused = true; } catch (e) {} }

    if (DR.wait > 0) {
      DR.wait -= dt;
      if (DR.wait <= 0) { DR.freeze = false; if (DR.after === 'ball') giveBall(); else setup(); }
      return;
    }
    if (DR.ended) return;

    if (DR.kind === 'shoot' || DR.kind === 'pen' || DR.kind === 'foul') {
      DR.attT += dt;
      var own = m.ball.owner;
      var sc = 0;
      try { sc = (m.score[0] || 0) - DR.base; } catch (e) {}
      if (sc > 0) { endAttempt(true); return; }
      if (!DR.shot) {
        /* الكورة سابت رجل اللاعب من غير تسديدة (تدخل/لمسة) — محاولة ضايعة.
           لو واقف بالكورة بلا ما يسدّد مفيش استعجال: المحاولة بتستنى لحد ما يشوط. */
        if (own !== DR.p && DR.attT > 3500) { endAttempt(false); return; }
        return;
      }
      /* التسديدة في الهوا/اتصدّت: بنقرا الحالة من المحرك نفسه، مش من الأحداث بس
         (الحارس بيلمّ الكورة من غير ما يطلع حدث «صد» في كل الحالات) */
      var since = DR.attT - DR.shotT;
      if (m.phase === 'goal') { endAttempt(false); return; }
      if (since > 500) {
        if (own || m.ball.inHands) { endAttempt(false); return; }
        if (m.phase !== 'play') { endAttempt(false); return; }
        if (since > 6000) { endAttempt(false); return; }
      }
      return;
    }

    /* تمرير: بنعد التمريرة اللي وصلت لزميل، وأي كورة تروح للخصم بتتحسب ضايعة */
    var o = m.ball.owner;
    if (o && DR.lastOwner && o !== DR.lastOwner) {
      if (o.team && o.team.idx === 0) { DR.lastOwner = o; endPass(true); return; }
      if (o.team && o.team.idx === 1) { DR.lastOwner = o; endPass(false); return; }
    }
    DR.lastOwner = o;
    DR.attT += dt;
    if (!o) {
      /* الكورة في الهوا/سايبة: بنستناها ٤.٥ ث، لو محدش خدها بقت ضايعة */
      if (DR.looseFrom == null) DR.looseFrom = DR.attT;
      if (DR.attT - DR.looseFrom > 4500) { endPass(false); return; }
    } else {
      DR.looseFrom = null;
      /* شبكة أمان: الكورة بقت عند زميل من غير ما نلحظ لحظة التغيير */
      if (o !== DR.p && o.team && o.team.idx === 0) { endPass(true); return; }
    }
  }

  /* ---------- لوحة اختيار اللاعب (مع صفاته) ---------- */
  var ATTR = [['shot', 'تسديد', 'SH'], ['pass', 'تمرير', 'PS'], ['drib', 'مراوغة', 'DR'], ['pace', 'سرعة', 'SP']];
  function picker(open) {
    var m = DR.m;
    var box = $('v119pick');
    if (!box) {
      box = document.createElement('div');
      box.id = 'v119pick';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var el = e.target && e.target.closest ? e.target.closest('[data-pl]') : null;
        if (el) {
          var i = +el.getAttribute('data-pl');
          var t = DR.m && DR.m.t && DR.m.t[0];
          var pl = t && t.pl && t.pl[i];
          if (pl) { DR.pick = pl; DR.ended = false; DR.wait = 0; DR.after = 'setup'; setup(); }
          picker(false);
          return;
        }
        if (e.target && e.target.id === 'v119pickX') picker(false);
      });
    }
    if (!open) { box.className = ''; return; }
    if (!m || !m.t || !m.t[0]) return;
    var team = m.t[0];
    var cur = DR.p || null;
    var rows = '';
    for (var i = 0; i < team.pl.length; i++) {
      var p = team.pl[i];
      if (!p || p.role === 'GK') continue;
      var st = p.st || {};
      var at = '';
      for (var k = 0; k < ATTR.length; k++) {
        var v = st[ATTR[k][0]];
        at += '<span><u>' + T(ATTR[k][1], ATTR[k][2]) + '</u> ' + (v == null ? '-' : v) + '</span>';
      }
      rows += '<div class="pl' + (p === cur ? ' on' : '') + '" data-pl="' + i + '">' +
        '<b>' + p.name + '</b><i>' + (p.role || '') + '</i><div class="at">' + at + '</div></div>';
    }
    box.innerHTML = '<div class="hd"><b>' + T('مين بيتدرّب؟', 'Who is training?') + '</b>' +
      '<button type="button" id="v119pickX">' + T('قفل', 'Close') + '</button></div>' +
      '<div class="row">' + rows + '</div>';
    box.className = 'on';
  }

  function hud(on) {
    var el = $('v119hud');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v119hud';
      el.innerHTML = '<span id="v119hudT"></span><button type="button" id="v119pickBtn">' + T('اللاعب', 'Player') + '</button><button type="button" id="v119hudX">' + T('رجوع', 'Back') + '</button>';
      document.body.appendChild(el);
      /* (٤:٢٠) الزرار بيرجّع لشاشة التدريب (يبدّل تمرين) — مفيش كارت نهاية بيقفل التدريب */
      $('v119hudX').addEventListener('click', function () { stopDrill(false); });
      $('v119pickBtn').addEventListener('click', function () { picker(true); });
    }
    el.className = on ? 'on' : '';
    hudUpdate();
  }

  function hudUpdate() {
    var t = $('v119hudT');
    if (!t) return;
    if (DR.kind === 'shoot') t.innerHTML = T('تسديدات', 'Shots') + ' <b>' + DR.n + '</b> · ' + T('أهداف', 'Goals') + ' <b>' + DR.goals + '</b>';
    else if (DR.kind === 'pen') t.innerHTML = T('ضربات', 'Penalties') + ' <b>' + DR.n + '</b> · ' + T('أهداف', 'Goals') + ' <b>' + DR.goals + '</b>';
    else if (DR.kind === 'foul') t.innerHTML = T('فاولات', 'Free kicks') + ' <b>' + DR.n + '</b> · ' + T('أهداف', 'Goals') + ' <b>' + DR.goals + '</b>';
    else t.innerHTML = T('تمريرات', 'Passes') + ' <b>' + DR.passes + '</b> · ' + T('ضايع', 'Lost') + ' <b>' + DR.lost + '</b>';
  }

  function stopDrill(silent) {
    if (DR.raf) { try { cancelAnimationFrame(DR.raf); } catch (e) {} DR.raf = null; }
    var m = DR.m;
    DR.m = null; DR.on = false; DR.freeze = false; DR.p = null;
    hud(false);
    try { if (m) { m.paused = true; } } catch (e) {}
    try { if (typeof App !== 'undefined' && App && App.match) App.match = null; } catch (e) {}
    try { if (typeof Comm !== 'undefined' && Comm && Comm.stop) Comm.stop(); } catch (e) {}
    try { if (typeof SFX !== 'undefined' && SFX && SFX.rain) SFX.rain(false); } catch (e) {}
    var r = $('v119res'); if (r) r.className = '';
    var pk = $('v119pick'); if (pk) pk.className = '';
    if (!silent) { try { show('train'); } catch (e) {} }
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    try { buildScreen(); } catch (e) {}
    try { menuTile(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () { try { menuTile(); } catch (e) {} });
  window.MNTrain = { start: startDrill, stop: stopDrill, setup: function () { setup(); }, state: DR };
})();

/* مسيرة نجم V110 — قسم أونلاين (نسخة غير متزامنة)
   ---------------------------------------------------------------------------
   قسم مستقل بالكامل: ملف واحد + سطر تحميل واحد في index.html، ومفيش أي لمس لأي
   ملف قديم. بيدخل الماتش من نفس مدخل v107 (window.MNMatch.start) — يعني نفس مسار
   الماتش السريع بالظبط اللي المستخدم بيحبه: اختيار فريق ← ماتش ← نتيجة.

   إزاي شغال دلوقتي (غير متزامن): بتلعب ضد فرقة لاعب تاني مش ضده في نفس اللحظة —
   الخصم بيتختار من مجموعة فرق محفوظة (الأسماء والتقييمات في النص تحت)، والنتيجة
   بتتحسب على تقييمك وبتتسجل في لوحة النقاط. مفيش سيرفر: كل حاجة في localStorage
   تحت مفتاح mn-online-v1.

   نقطة التوصيل بعدين (سطر واحد): loadPool() و pushResult() هما المكانين الوحيدين
   اللي بيتعاملوا مع مصدر البيانات. لما يبقى فيه خدمة مستضافة، بيتغيروا هما بس
   (fetch بدل localStorage) والباقي زي ما هو.
*/
(function () {
  'use strict';

  function app() { try { return (typeof App !== 'undefined' && App) ? App : null; } catch (e) { return null; } }
  var EN = !!(window.I18N && window.I18N.en);
  function T(ar, en) { return EN ? en : ar; }

  var KEY = 'mn-online-v1';
  var S = null, opp = null, busy = false;

  /* ------------------------------------------------------------------ */
  /*  التخزين                                                            */
  /* ------------------------------------------------------------------ */
  function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!d || typeof d !== 'object') d = {};
    d.rating = +d.rating || 1240;
    d.w = +d.w || 0; d.d = +d.d || 0; d.l = +d.l || 0;
    d.hist = Array.isArray(d.hist) ? d.hist : [];
    d.team = d.team || '';
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* مجموعة الخصوم — ثابتة لكل جهاز، وبتتقري من نفس المكان اللي هيتغيّر بعدين */
  var NAMES = ['كريم ٩٢', 'محمود صلاح', 'حسن عادل', 'يوسف طارق', 'سيف الدين', 'أدهم فتحي',
               'زياد منير', 'عمر خالد', 'مالك أشرف', 'أنس رفعت', 'طارق سامي', 'باسم فؤاد'];
  function loadPool() {
    /* v111: لو لوحة النقاط المشتركة متوصّلة، بنقرا منها — وإلا المحلي زي ما هو */
    try {
      var nn = window.MNOnlineNet;
      if (nn && typeof nn.enabled === 'function' && nn.enabled()) {
        var rr = nn.pool();
        if (rr && rr.length) return rr;
      }
    } catch (e) {}
    var out = [];
    for (var i = 0; i < NAMES.length; i++) out.push({ name: NAMES[i], pts: 1100 + ((i * 137) % 520) });
    return out;
  }
  function board() {
    var rows = loadPool().map(function (p) { return { name: p.name, pts: p.pts, me: false }; });
    var meName = S.name || T('أنت', 'You');
    rows.push({ name: meName, pts: S.rating, me: true });
    rows.sort(function (a, b) { return b.pts - a.pts; });
    return rows;
  }
  function myRank() {
    var rows = board();
    for (var i = 0; i < rows.length; i++) if (rows[i].me) return { pos: i + 1, total: rows.length };
    return { pos: rows.length, total: rows.length };
  }

  /* ------------------------------------------------------------------ */
  /*  الفرق                                                              */
  /* ------------------------------------------------------------------ */
  var CLUBS = null;
  function clubs() {
    if (CLUBS && CLUBS.length) return CLUBS;
    CLUBS = [];
    try { if (typeof window.qtClubs === 'function') { var a = window.qtClubs('EG'); if (a && a.length) CLUBS = a; } } catch (e) {}
    if (!CLUBS.length) { try { if (typeof window.genClubs === 'function') CLUBS = window.genClubs('EG', 10, 84, {}, 1); } catch (e) {} }
    return CLUBS;
  }
  function kitOf(c) {
    if (!c) return '#2A3140';
    if (c.kitArr && c.kitArr[0]) return c.kitArr[0];
    try {
      if (typeof KITS !== 'undefined' && KITS && KITS[c.kit]) {
        var k = KITS[c.kit];
        return Array.isArray(k) ? k[0] : k;
      }
    } catch (e) {}
    return '#2A3140';
  }
  /* لون النص على شعار الفريق: أبيض على الغامق، غامق على الفاتح (الزمالك مثلًا) */
  function ink(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length < 6) return '#fff';
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if (!isFinite(r) || !isFinite(g) || !isFinite(b)) return '#fff';
    return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#0B1016' : '#fff';
  }
  function myClub() {
    var cs = clubs();
    if (!cs.length) return null;
    for (var i = 0; i < cs.length; i++) if (cs[i].name === S.team) return cs[i];
    S.team = cs[0].name;
    return cs[0];
  }
  function pickOpponent() {
    var cs = clubs(), me = myClub();
    var pool = [];
    for (var i = 0; i < cs.length; i++) if (!me || cs[i].name !== me.name) pool.push(cs[i]);
    var club = pool.length ? pool[Math.floor(Math.random() * pool.length)] : (me || cs[0]);
    /* الخصم بيتختار من نفس مستوى تقييمك (أقرب 3 تقييمات) */
    var lp = loadPool().slice().sort(function (a, b) {
      return Math.abs(a.pts - S.rating) - Math.abs(b.pts - S.rating);
    });
    var who = lp[Math.floor(Math.random() * Math.min(3, lp.length))] || lp[0];
    return { club: club, name: who ? who.name : T('خصم', 'Rival'), pts: who ? who.pts : S.rating };
  }

  /* ------------------------------------------------------------------ */
  /*  الشكل                                                              */
  /* ------------------------------------------------------------------ */
  var CSS = [
    '#mnOnline,#mnResult{position:fixed;inset:0;z-index:44;display:none;flex-direction:column;',
    '  padding:max(10px,env(safe-area-inset-top)) 16px max(10px,env(safe-area-inset-bottom));',
    '  background:radial-gradient(120% 90% at 50% 0%,#141a22 0%,#080a0d 70%);color:#EEF2FF;',
    '  font-family:Changa,system-ui,sans-serif;direction:rtl;}',
    '#mnOnline.on,#mnResult.on{display:flex;}',
    '.mnx-head{display:flex;align-items:center;gap:10px;height:34px;flex:none;}',
    '.mnx-back{width:30px;height:30px;border-radius:9px;background:rgba(255,255,255,.06);border:none;color:#EEF2FF;',
    '  font-size:17px;line-height:1;display:flex;align-items:center;justify-content:center;',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.10);cursor:pointer;}',
    '.mnx-head h2{font-size:17px;font-weight:800;margin:0;}',
    '.mnx-chip{margin-inline-start:auto;display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;',
    '  color:#B9C2D4;background:rgba(255,255,255,.06);border-radius:999px;padding:3px 10px;',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);}',
    '.mnx-chip b{color:#F4BD32;}',
    '.mnx-chips{margin-inline-start:auto;display:flex;align-items:center;gap:6px;}',
    '.mnx-chips .mnx-chip{margin-inline-start:0;}',
    '.mnx-card{flex:1;min-height:0;margin-top:8px;border-radius:14px;padding:9px 14px 10px;display:flex;',
    '  flex-direction:column;gap:7px;background:linear-gradient(180deg,#181B22 0%,#0C0E12 100%);',
    '  box-shadow:0 26px 60px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.09);}',
    '.mnx-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:1;min-height:0;}',
    '.mnx-slot{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;',
    '  padding:8px;border-radius:12px;background:rgba(255,255,255,.035);',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);min-height:0;}',
    '.mnx-crest{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;',
    '  font-size:18px;font-weight:800;color:#fff;background:var(--c,#2A3140);',
    '  box-shadow:0 4px 12px rgba(0,0,0,.45),inset 0 0 0 2px rgba(255,255,255,.22);}',
    '.mnx-slot.opp.empty .mnx-crest{background:rgba(255,255,255,.05);color:#7E8798;',
    '  box-shadow:inset 0 0 0 2px rgba(255,255,255,.14);}',
    '.mnx-nm{font-size:14px;font-weight:800;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.mnx-meta{font-size:10.5px;font-weight:700;color:#9AA4B6;}',
    '.mnx-vs{font-size:13px;font-weight:800;color:#F4BD32;letter-spacing:.16em;flex:none;}',
    '.mnx-spin{width:44px;height:44px;border-radius:50%;border:3px solid rgba(244,189,50,.22);',
    '  border-top-color:#F4BD32;animation:mnxsp .9s linear infinite;}',
    '@keyframes mnxsp{to{transform:rotate(360deg)}}',
    '.mnx-bar{height:5px;border-radius:3px;background:rgba(255,255,255,.13);overflow:hidden;flex:none;',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);}',
    '.mnx-bar i{display:block;height:100%;width:0;border-radius:3px;',
    '  background:linear-gradient(90deg,#F4BD32,#FFD469);box-shadow:0 0 12px rgba(244,189,50,.5);',
    '  transition:width .5s linear;}',
    '.mnx-acts{display:flex;gap:8px;flex:none;}',
    '.mnx-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:none;',
    '  cursor:pointer;font-family:inherit;font-weight:800;border-radius:10px;min-height:36px;padding:0 16px;',
    '  font-size:13.5px;transition:transform .12s;}',
    '.mnx-btn:active{transform:scale(.985);}',
    '.mnx-btn.g{background:linear-gradient(180deg,#FFD469 0%,#F4BD32 100%);color:#0B1016;',
    '  box-shadow:0 6px 16px rgba(244,189,50,.28);}',
    '.mnx-btn.gh{background:rgba(255,255,255,.07);color:#EEF2FF;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);}',
    '.mnx-btn[disabled]{opacity:.7;cursor:default;}',
    '.mnx-hint{font-size:10.5px;font-weight:700;color:#8C96A8;text-align:center;line-height:1.45;flex:none;}',
    '.mnx-pick{display:flex;gap:6px;align-items:center;flex:none;margin-top:7px;overflow:hidden;}',
    '.mnx-pick b{font-size:10.5px;color:#8C96A8;font-weight:800;flex:none;}',
    '.mnx-pick .cl{display:flex;align-items:center;gap:5px;border:none;cursor:pointer;font-family:inherit;',
    '  font-size:10.5px;font-weight:800;color:#C3CBDC;background:rgba(255,255,255,.05);border-radius:999px;',
    '  padding:3px 9px;white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);}',
    '.mnx-pick .cl i{width:8px;height:8px;border-radius:50%;flex:none;}',
    '.mnx-pick .cl.on{color:#0B1016;background:#F4BD32;box-shadow:none;}',
    '.mnx-pick .cl.on i{box-shadow:inset 0 0 0 1px rgba(0,0,0,.25);}',
    /* نتيجة */
    '.mnx-res{flex:1;min-height:0;display:flex;gap:10px;margin-top:8px;}',
    '.mnx-rcard{flex:1.35;min-height:0;border-radius:14px;padding:9px 14px;display:flex;flex-direction:column;',
    '  gap:5px;background:linear-gradient(180deg,#181B22 0%,#0C0E12 100%);',
    '  box-shadow:0 26px 60px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.09);}',
    '.mnx-badge{align-self:center;font-size:11px;font-weight:800;color:#0B1016;border-radius:999px;',
    '  padding:2px 14px;letter-spacing:.06em;background:linear-gradient(180deg,#FFD469,#F4BD32);}',
    '.mnx-badge.lose{background:linear-gradient(180deg,#FF8A8A,#E53935);color:#fff;}',
    '.mnx-badge.draw{background:rgba(255,255,255,.16);color:#EEF2FF;}',
    '.mnx-score{text-align:center;font-size:29px;font-weight:800;line-height:1.05;direction:ltr;',
    '  font-variant-numeric:tabular-nums;letter-spacing:.02em;}',
    '.mnx-teams{text-align:center;font-size:11px;font-weight:700;color:#AEB7C8;margin-top:-3px;direction:ltr;}',
    '.mnx-teams b{color:#EEF2FF;}',
    '.mnx-rows{display:flex;flex-direction:column;gap:3px;}',
    '.mnx-row2{display:flex;align-items:center;justify-content:space-between;font-size:10.5px;font-weight:700;',
    '  color:#9AA4B6;background:rgba(255,255,255,.035);border-radius:7px;padding:3px 8px;}',
    '.mnx-row2 b{direction:ltr;color:#EEF2FF;font-variant-numeric:tabular-nums;}',
    '.mnx-rk{display:flex;align-items:center;justify-content:center;gap:7px;font-size:11px;font-weight:800;',
    '  color:#EEF2FF;background:rgba(244,189,50,.10);border-radius:9px;padding:4px 8px;',
    '  box-shadow:inset 0 0 0 1px rgba(244,189,50,.28);}',
    '.mnx-rk b{color:#F4BD32;font-size:13px;direction:ltr;}',
    '.mnx-lb{flex:1;min-height:0;border-radius:14px;padding:9px 10px;display:flex;flex-direction:column;gap:3px;',
    '  background:linear-gradient(180deg,#181B22 0%,#0C0E12 100%);',
    '  box-shadow:0 26px 60px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.09);}',
    '.mnx-lb h3{font-size:11px;font-weight:800;color:#AEB7C8;letter-spacing:.05em;margin:0 0 2px;}',
    '.mnx-lrow{display:flex;align-items:center;gap:7px;font-size:11px;font-weight:700;padding:3px 6px;border-radius:7px;}',
    '.mnx-lrow.me{background:rgba(244,189,50,.13);box-shadow:inset 0 0 0 1px rgba(244,189,50,.30);}',
    '.mnx-lrow .pos{width:16px;color:#7E8798;font-weight:800;font-size:10px;flex:none;}',
    '.mnx-lrow.me .pos{color:#F4BD32;}',
    '.mnx-lrow .nm2{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.mnx-lrow .pt{color:#F4BD32;font-weight:800;font-variant-numeric:tabular-nums;}',
    '.mnx-lrow.top .nm2{color:#FFD469;}',
    /* اختيار الفريق + الاسم */
    '#mnTeams,#mnName{position:fixed;inset:0;z-index:46;display:none;flex-direction:column;',
    '  padding:max(10px,env(safe-area-inset-top)) 16px max(10px,env(safe-area-inset-bottom));',
    '  background:radial-gradient(120% 90% at 50% 0%,#141a22 0%,#080a0d 70%);color:#EEF2FF;',
    '  font-family:Changa,system-ui,sans-serif;direction:rtl;}',
    '#mnTeams.on,#mnName.on{display:flex;}',
    '.mnt-tabs{display:flex;gap:6px;flex:none;margin:4px 0 6px;}',
    '.mnt-tab{border:none;cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:800;color:#C3CBDC;',
    '  background:rgba(255,255,255,.05);border-radius:999px;padding:5px 12px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);}',
    '.mnt-tab.on{color:#0B1016;background:#F4BD32;box-shadow:none;}',
    '.mnt-search{flex:none;width:100%;height:30px;border-radius:9px;border:none;padding:0 10px;font-family:inherit;',
    '  font-size:12px;font-weight:700;color:#EEF2FF;background:rgba(255,255,255,.06);',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.10);outline:none;margin-bottom:6px;}',
    '.mnt-search:focus{box-shadow:inset 0 0 0 1.5px rgba(244,189,50,.75);}',
    '.mnt-grid{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;display:grid;',
    '  grid-template-columns:repeat(4,1fr);gap:6px;padding-bottom:4px;}',
    '.mnt-cl{display:flex;align-items:center;gap:6px;border:none;cursor:pointer;font-family:inherit;text-align:right;',
    '  background:rgba(255,255,255,.045);border-radius:9px;padding:5px 7px;min-height:34px;',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);overflow:hidden;}',
    '.mnt-cl i{width:18px;height:18px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;',
    '  font-size:7.5px;font-weight:800;font-style:normal;}',
    '.mnt-cl b{font-size:10.5px;font-weight:800;color:#DDE3EF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.mnt-cl.on{box-shadow:inset 0 0 0 1.5px #F4BD32;background:rgba(244,189,50,.12);}',
    '.mnt-cl.on b{color:#FFD469;}',
    '.mnt-empty{grid-column:1/-1;text-align:center;font-size:11.5px;color:#8C96A8;padding:20px 0;}',
    '.mnx-change{color:#F4BD32;font-weight:800;}',
    '#mnName{align-items:center;justify-content:center;background:rgba(6,8,11,.74);}',
    '.mnn-card{width:min(430px,100%);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px;',
    '  background:linear-gradient(180deg,#181B22 0%,#0C0E12 100%);',
    '  box-shadow:0 26px 60px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.10);}',
    '.mnn-card h3{margin:0;font-size:14px;font-weight:800;}',
    '.mnn-card input{height:36px;border-radius:9px;border:none;padding:0 10px;font-family:inherit;font-size:13px;',
    '  font-weight:700;color:#EEF2FF;background:rgba(255,255,255,.07);',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);outline:none;}',
    '.mnn-card input:focus{box-shadow:inset 0 0 0 1.5px #F4BD32;}',
    '.mnn-hint{font-size:10.5px;color:#8C96A8;font-weight:700;}'
  ].join('\n');

  /* ------------------------------------------------------------------ */
  /*  بناء الشاشات                                                       */
  /* ------------------------------------------------------------------ */
  var elO = null, elR = null, elT = null, elN = null;

  function inject() {
    if (document.getElementById('mnOnline')) return;
    var st = document.createElement('style');
    st.id = 'v110OnlineCSS';
    st.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(st);

    var o = document.createElement('div');
    o.id = 'mnOnline';
    o.setAttribute('dir', EN ? 'ltr' : 'rtl');
    o.innerHTML =
      '<div class="mnx-head"><button class="mnx-back" type="button">›</button>' +
        '<h2>' + T('أونلاين', 'Online') + '</h2>' +
        '<span class="mnx-chips">' +
          '<span class="mnx-chip mnx-demo" style="display:none;color:#FFE3A6">' + T('تجريبي', 'Demo') + '</span>' +
          '<span class="mnx-chip mnx-nchip" style="cursor:pointer">—</span>' +
          '<span class="mnx-chip">' + T('مستواك', 'Rating') + ' <b class="mnx-rate">0</b></span>' +
        '</span></div>' +
      '<div class="mnx-card">' +
        '<div class="mnx-row">' +
          '<div class="mnx-slot me" style="cursor:pointer"><div class="mnx-crest">?</div>' +
            '<div class="mnx-nm">—</div><div class="mnx-meta mnx-myr"></div>' +
            '<div class="mnx-meta mnx-change">' + T('تغيير الفريق ▸', 'Change team ▸') + '</div></div>' +
          '<div class="mnx-vs">VS</div>' +
          '<div class="mnx-slot opp empty"><div class="mnx-crest">؟</div>' +
            '<div class="mnx-nm">' + T('خصم من مستواك', 'Rival near you') + '</div>' +
            '<div class="mnx-meta">' + T('اضغط ابحث عن خصم', 'Tap to find a rival') + '</div></div>' +
        '</div>' +
        '<div class="mnx-bar"><i></i></div>' +
        '<div class="mnx-acts"><button class="mnx-btn g mnx-go" type="button">' +
          T('ابحث عن خصم', 'Find a rival') + '</button>' +
          '<button class="mnx-btn gh mnx-cancel" type="button" style="flex:0 0 96px">' +
          T('القائمة', 'Menu') + '</button></div>' +
        '<div class="mnx-hint mnx-hint2"></div>' +
      '</div>';
    document.body.appendChild(o);

    var r = document.createElement('div');
    r.id = 'mnResult';
    r.setAttribute('dir', EN ? 'ltr' : 'rtl');
    r.innerHTML =
      '<div class="mnx-head"><button class="mnx-back" type="button">›</button>' +
        '<h2>' + T('النتيجة · أونلاين', 'Result · Online') + '</h2>' +
        '<span class="mnx-chip">' + T('مباراة مصنّفة', 'Ranked match') + '</span></div>' +
      '<div class="mnx-res">' +
        '<div class="mnx-rcard">' +
          '<div class="mnx-badge">—</div>' +
          '<div class="mnx-score">0 - 0</div>' +
          '<div class="mnx-teams"></div>' +
          '<div class="mnx-rows"></div>' +
          '<div class="mnx-rk"></div>' +
          '<div class="mnx-acts" style="margin-top:auto">' +
            '<button class="mnx-btn g mnx-again" type="button">' + T('مباراة تانية', 'Play again') + '</button>' +
            '<button class="mnx-btn gh mnx-close" type="button" style="flex:0 0 88px">' +
            T('القائمة', 'Menu') + '</button></div>' +
        '</div>' +
        '<div class="mnx-lb"><h3>' + T('أعلى النقاط', 'Top rated') + '</h3><div class="mnx-lbrows"></div></div>' +
      '</div>';
    document.body.appendChild(r);

    var tm = document.createElement('div');
    tm.id = 'mnTeams';
    tm.setAttribute('dir', EN ? 'ltr' : 'rtl');
    tm.innerHTML =
      '<div class="mnx-head"><button class="mnx-back" type="button">›</button>' +
        '<h2>' + T('اختار فريقك', 'Pick your team') + '</h2>' +
        '<span class="mnx-chip"><b class="mnt-count">0</b> ' + T('فريق', 'clubs') + '</span></div>' +
      '<div class="mnt-tabs">' +
        '<button class="mnt-tab" data-lg="EG" type="button">' + T('الدوري الممتاز', 'Premier League') + '</button>' +
        '<button class="mnt-tab" data-lg="EG2" type="button">' + T('الدرجة التانية', 'Second Division') + '</button>' +
      '</div>' +
      '<input class="mnt-search" type="text" placeholder="' + T('دوّر على فريق…', 'Search clubs…') + '" />' +
      '<div class="mnt-grid"></div>';
    document.body.appendChild(tm);

    var nm = document.createElement('div');
    nm.id = 'mnName';
    nm.setAttribute('dir', EN ? 'ltr' : 'rtl');
    nm.innerHTML =
      '<div class="mnn-card"><h3>' + T('اسمك في اللوحة', 'Your name on the board') + '</h3>' +
        '<input class="mnn-in" type="text" maxlength="18" />' +
        '<div class="mnn-hint">' + T('من 2 لـ 18 حرف، وبيظهر للاعبين التانيين في أعلى النقاط.', '2 to 18 characters, shown to other players.') + '</div>' +
        '<div class="mnx-acts">' +
          '<button class="mnx-btn g mnn-ok" type="button">' + T('حفظ', 'Save') + '</button>' +
          '<button class="mnx-btn gh mnn-cancel" type="button" style="flex:0 0 88px">' + T('إلغاء', 'Cancel') + '</button>' +
        '</div></div>';
    document.body.appendChild(nm);

    elO = o; elR = r; elT = tm; elN = nm;
    o.querySelector('.mnx-back').addEventListener('click', close);
    o.querySelector('.mnx-cancel').addEventListener('click', close);
    o.querySelector('.mnx-go').addEventListener('click', onGo);
    r.querySelector('.mnx-back').addEventListener('click', close);
    r.querySelector('.mnx-close').addEventListener('click', close);
    r.querySelector('.mnx-again').addEventListener('click', function () { hide(r); showOnline(true); });
    o.querySelector('.mnx-nchip').addEventListener('click', openName);
    o.querySelector('.mnx-slot.me').addEventListener('click', openTeams);
    tm.querySelector('.mnx-back').addEventListener('click', function () { hide(tm); });
    tm.querySelector('.mnt-search').addEventListener('input', renderTeams);
    tm.querySelector('.mnt-tabs').addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.mnt-tab') : null;
      if (!b) return;
      tTab = b.getAttribute('data-lg') || 'EG';
      markTabs(); renderTeams();
    });
    tm.querySelector('.mnt-grid').addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.mnt-cl') : null;
      if (!b) return;
      pickTeam(b.getAttribute('data-name'));
    });
    nm.querySelector('.mnn-ok').addEventListener('click', saveName);
    nm.querySelector('.mnn-cancel').addEventListener('click', function () { hide(nm); });
    nm.querySelector('.mnn-in').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.keyCode === 13) saveName();
    });
    buildTabs();
    renderMe(); renderName();
  }

  /* ---------------- اختيار الفريق (كل الفرق، دوري أولى وتانية) ---------------- */
  var TEAMS = null, tTab = 'EG';
  function allClubs() {
    if (TEAMS && TEAMS.length) return TEAMS;
    TEAMS = [];
    try {
      if (typeof window.qtClubs === 'function') {
        var a = window.qtClubs('EG') || [], b = window.qtClubs('EG2') || [], i;
        for (i = 0; i < a.length; i++) TEAMS.push({ c: a[i], lg: 'EG' });
        for (i = 0; i < b.length; i++) TEAMS.push({ c: b[i], lg: 'EG2' });
      }
    } catch (e) {}
    if (!TEAMS.length) {
      var cs = clubs();
      for (var k = 0; k < cs.length; k++) TEAMS.push({ c: cs[k], lg: 'EG' });
    }
    return TEAMS;
  }
  function leagueOf(nm) {
    var l = allClubs();
    for (var i = 0; i < l.length; i++) if (l[i].c.name === nm) return l[i].lg;
    return 'EG';
  }
  function buildTabs() { markTabs(); }
  function markTabs() {
    if (!elT) return;
    var bs = elT.querySelectorAll('.mnt-tab');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-lg') === tTab);
  }
  function renderTeams() {
    if (!elT) return;
    var q = String(elT.querySelector('.mnt-search').value || '').trim();
    var grid = elT.querySelector('.mnt-grid'), html = '', n = 0, l = allClubs();
    for (var i = 0; i < l.length; i++) {
      if (l[i].lg !== tTab) continue;
      var c = l[i].c;
      if (q && String(c.name).indexOf(q) < 0 && String(c.short || '').indexOf(q) < 0) continue;
      n++;
      html += '<button class="mnt-cl' + (c.name === S.team ? ' on' : '') + '" type="button" data-name="' + c.name + '">' +
        '<i style="background:' + kitOf(c) + ';color:' + ink(kitOf(c)) + '">' +
        String(c.short || c.name || '').slice(0, 2) + '</i><b>' + c.name + '</b></button>';
    }
    grid.innerHTML = html || '<div class="mnt-empty">' + T('مفيش فريق بالاسم ده', 'No club with that name') + '</div>';
    elT.querySelector('.mnt-count').textContent = n;
  }
  function openTeams() {
    if (!elT) return;
    tTab = leagueOf(S.team);
    elT.querySelector('.mnt-search').value = '';
    elT.classList.add('on');
    markTabs(); renderTeams();
    try { elT.querySelector('.mnt-search').blur(); } catch (e) {}
  }
  function pickTeam(nm) {
    if (!nm) return;
    S.team = nm; save();
    renderMe(); renderName();
    if (elT) elT.classList.remove('on');
  }
  function markPicker() { renderName(); }

  /* ---------------- اسم اللاعب ---------------- */
  function myName() {
    if (S.name) return S.name;
    try { if (window.MNOnlineNet && window.MNOnlineNet.name) return window.MNOnlineNet.name(); } catch (e) {}
    return T('لاعب', 'Player');
  }
  function renderName() {
    if (!elO) return;
    var chip = elO.querySelector('.mnx-nchip');
    if (chip) chip.textContent = myName() + ' ✎';
  }
  function openName() {
    if (!elN) return;
    var inp = elN.querySelector('.mnn-in');
    inp.value = myName();
    elN.classList.add('on');
    setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 60);
  }
  function saveName() {
    if (!elN) return;
    var inp = elN.querySelector('.mnn-in');
    var v = String(inp.value || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (v.length < 2) { try { inp.focus(); } catch (e) {} return; }
    S.name = v; save();
    try { if (window.MNOnlineNet && window.MNOnlineNet.setName) window.MNOnlineNet.setName(v); } catch (e) {}
    renderName();
    elN.classList.remove('on');
  }

  function renderMe() {
    var me = myClub();
    if (!me) return;
    var slot = elO.querySelector('.mnx-slot.me');
    slot.querySelector('.mnx-crest').style.setProperty('--c', kitOf(me));
    slot.querySelector('.mnx-crest').style.color = ink(kitOf(me));
    slot.querySelector('.mnx-crest').textContent = (me.short || me.name || '?').slice(0, 2);
    slot.querySelector('.mnx-nm').textContent = me.name;
    slot.querySelector('.mnx-myr').textContent = T('تقييمك ', 'Your rating ') + S.rating;
    elO.querySelector('.mnx-rate').textContent = S.rating;
  }

  function renderOpp() {
    var slot = elO.querySelector('.mnx-slot.opp');
    if (!opp) {
      slot.className = 'mnx-slot opp empty';
      slot.innerHTML = '<div class="mnx-crest">؟</div>' +
        '<div class="mnx-nm">' + T('خصم من مستواك', 'Rival near you') + '</div>' +
        '<div class="mnx-meta">' + T('اضغط ابحث عن خصم', 'Tap to find a rival') + '</div>';
      return;
    }
    slot.className = 'mnx-slot opp';
    slot.innerHTML = '<div class="mnx-crest" style="--c:' + kitOf(opp.club) + ';color:' + ink(kitOf(opp.club)) + '">' +
      ((opp.club.short || opp.club.name || '?').slice(0, 2)) + '</div>' +
      '<div class="mnx-nm">' + opp.name + '</div>' +
      '<div class="mnx-meta">' + (opp.club.short || opp.club.name) + ' · ' + opp.pts + '</div>';
  }
  function renderSearching() {
    var slot = elO.querySelector('.mnx-slot.opp');
    slot.className = 'mnx-slot opp';
    slot.innerHTML = '<div class="mnx-spin"></div>' +
      '<div class="mnx-nm">' + T('بندوّر على خصم', 'Finding a rival') + '</div>' +
      '<div class="mnx-meta">' + T('نفس مستواك تقريباً', 'Around your level') + '</div>';
  }

  /* ------------------------------------------------------------------ */
  /*  المسار                                                             */
  /* ------------------------------------------------------------------ */
  function hide(e) { if (e) e.classList.remove('on'); }

  function isLive() { return live(); }
  function paintHonest() {
    try {
      var on = isLive();
      var h = elO.querySelector('.mnx-hint2');
      if (h) h.textContent = on
        ? T('بتلعب ضد فرقة لاعب تاني بنفس مستواك — النتيجة بتتحسب على تقييمك.', 'You play a squad from another player near your level.')
        : T('وضع تجريبي: الخصوم والأسماء محلية على جهازك، ولوحة النقاط المشتركة لسه مش متوصّلة.', 'Demo mode: rivals and names are local to this device. The shared board is not connected yet.');
      var d = elO.querySelector('.mnx-demo');
      if (d) d.style.display = on ? 'none' : 'inline-flex';
      var rc = elR.querySelector('.mnx-head .mnx-chip');
      if (rc) rc.textContent = on ? T('مباراة مصنّفة', 'Ranked match') : T('مباراة تجريبية', 'Demo match');
      var tl = document.getElementById('mOnline');
      if (tl) paintTile(tl);
    } catch (e) {}
  }
  function showOnline(auto) {
    elO.classList.add('on'); hide(elR);
    renderMe(); markPicker(); paintHonest();
    try { if (window.MNOnlineNet && window.MNOnlineNet.warm) window.MNOnlineNet.warm(); } catch (e) {}
    if (!opp) { resetGo(); renderOpp(); }
    if (auto) onGo();
  }
  function close() {
    hide(elO); hide(elR); hide(elT); hide(elN);
    try { if (typeof show === 'function') show('title'); } catch (e) {}
  }
  function resetGo() {
    var go = elO.querySelector('.mnx-go');
    go.setAttribute('data-mode', 'search');
    go.textContent = T('ابحث عن خصم', 'Find a rival');
    go.disabled = false;
    elO.querySelector('.mnx-bar i').style.width = '0%';
  }

  function onGo() {
    var go = elO.querySelector('.mnx-go');
    if (busy) return;
    if (go.getAttribute('data-mode') === 'start') { startMatch(); return; }
    busy = true; go.disabled = true;
    go.textContent = T('جاري البحث…', 'Searching…');
    renderSearching();
    var bar = elO.querySelector('.mnx-bar i'), t0 = Date.now(), dur = 1100;
    bar.style.width = '8%';
    var iv = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / dur);
      bar.style.width = Math.round(8 + k * 92) + '%';
      if (k < 1) return;
      clearInterval(iv);
      opp = pickOpponent();
      renderOpp();
      go.disabled = false;
      go.textContent = T('ابدأ الماتش', 'Kick off');
      go.setAttribute('data-mode', 'start');
      busy = false;
      setTimeout(function () { bar.style.width = '0%'; }, 450);
    }, 60);
  }

  function startMatch() {
    var me = myClub();
    if (!me || !opp) return;
    if (!window.MNMatch || typeof window.MNMatch.start !== 'function') return;
    hide(elO); hide(elR);
    var m = window.MNMatch.start({
      A: me, B: opp.club,
      comp: T('أونلاين · ضد ', 'Online · vs ') + opp.name,
      onEnd: onEnd
    });
    if (!m) showOnline(false);
  }

  function onEnd(r) {
    try { if (app()) app().match = null; } catch (e) {}
    var sc = (r && r.score) ? r.score : [0, 0];
    var me = sc[0] | 0, them = sc[1] | 0;
    var res = me > them ? 'w' : (me < them ? 'l' : 'd');
    var delta = res === 'w' ? 18 : (res === 'd' ? 4 : -12);
    if (r && r.abandoned != null) { res = 'l'; delta = -12; }
    S.rating = Math.max(600, S.rating + delta);
    if (res === 'w') S.w++; else if (res === 'd') S.d++; else S.l++;
    S.hist.push({ t: Date.now(), opp: opp ? opp.name : '', me: me, them: them, r: res, d: delta });
    if (S.hist.length > 50) S.hist = S.hist.slice(-50);
    save();
    /* v111: نبعت النتيجة للوحة المشتركة (ولو النت قطع بتتحفظ في طابور) */
    try {
      var nn2 = window.MNOnlineNet;
      if (nn2 && typeof nn2.pushResult === 'function' && nn2.enabled()) {
        nn2.pushResult({ pts: S.rating, w: S.w, d: S.d, l: S.l });
      }
    } catch (e) {}
    var oppName = opp ? opp.name : '';
    opp = null;
    renderResult({ me: me, them: them, res: res, delta: delta, oppName: oppName,
                   poss: (r && r.poss), shots: (r && r.shots) });
  }

  function lrow(r2, pos, me) {
    var lbl = (me && r2.name !== T('أنت', 'You')) ? T('أنت · ', 'You · ') : '';
    return '<div class="mnx-lrow' + (me ? ' me' : '') + (pos <= 3 ? ' top' : '') + '">' +
      '<span class="pos">' + pos + '</span>' +
      '<span class="nm2">' + lbl + r2.name + '</span>' +
      '<span class="pt">' + r2.pts + '</span></div>';
  }

  function renderResult(d) {
    var badge = elR.querySelector('.mnx-badge');
    badge.className = 'mnx-badge' + (d.res === 'l' ? ' lose' : (d.res === 'd' ? ' draw' : ''));
    badge.textContent = d.res === 'w' ? T('فوز', 'Win') : (d.res === 'l' ? T('خسارة', 'Loss') : T('تعادل', 'Draw'));
    elR.querySelector('.mnx-score').textContent = d.me + ' - ' + d.them;
    var me = myClub();
    elR.querySelector('.mnx-teams').innerHTML = '<b>' + (me ? (me.short || me.name) : '') + '</b> · ' +
      T('ضد', 'vs') + ' · <b>' + (d.oppName || '') + '</b>';
    var rows = '';
    if (d.poss != null && isFinite(d.poss) && d.poss > 0) rows += '<div class="mnx-row2"><span>' + T('الاستحواذ', 'Possession') + '</span><b>' + Math.round(d.poss) + '%</b></div>';
    if (d.shots && d.shots.length >= 2) rows += '<div class="mnx-row2"><span>' + T('التسديدات', 'Shots') + '</span><b>' + (d.shots[0] | 0) + ' - ' + (d.shots[1] | 0) + '</b></div>';
    rows += '<div class="mnx-row2"><span>' + T('سجلك', 'Your record') + '</span><b>' + S.w + ' - ' + S.d + ' - ' + S.l + '</b></div>';
    elR.querySelector('.mnx-rows').innerHTML = rows;
    var rk = myRank();
    elR.querySelector('.mnx-rk').innerHTML = '<b>' + (d.delta > 0 ? '+' : '') + d.delta + '</b> ' +
      T('نقطة · المرتبة', 'pts · rank') + ' ' + rk.pos + ' ' + T('من', 'of') + ' ' + rk.total;
    var b = board(), out = '', shown = 0;
    var limit = rk.pos <= 6 ? 6 : 5;   /* لو مرتبتك فوق، بتظهر في مكانها الطبيعي */
    for (var i = 0; i < b.length && shown < limit; i++) {
      out += lrow(b[i], i + 1, !!b[i].me); shown++;
    }
    if (rk.pos > limit) out += lrow(b[rk.pos - 1], rk.pos, true);
    elR.querySelector('.mnx-lbrows').innerHTML = out;
    hide(elO); elR.classList.add('on'); paintHonest();
  }

  /* ------------------------------------------------------------------ */
  /*  بلاطة القائمة                                                      */
  /* ------------------------------------------------------------------ */
  /* اللوحة المشتركة متوصّلة فعلاً ولا لأ — التسمية بتتغيّر على أساسها */
  function live() {
    try { var n = window.MNOnlineNet; return !!(n && typeof n.enabled === 'function' && n.enabled()); } catch (e) { return false; }
  }
  function tile() {
    var g = document.querySelector('.hm-grid');
    if (!g) return;
    var ext = document.getElementById('mExt');
    if (ext && ext.parentNode) ext.parentNode.removeChild(ext);   /* كان بيفتح شاشة «قريبًا» فاضية */
    var b = document.getElementById('mOnline');
    if (b) { paintTile(b); return; }
    if (!document.getElementById('v110TileCSS')) {
      var st = document.createElement('style');
      st.id = 'v110TileCSS';
      st.appendChild(document.createTextNode([
        /* البلاطة بقت في مكان «إضافات» اللي كان بيفتح شاشة فاضية — نفس الشبكة الأصلية
           بالظبط، فمفيش أي ضغط على المقاسات ولا قطع في الجوانب على الشاشات الأعرض */
        'body .t-online{grid-column:4;grid-row:2;background:linear-gradient(160deg,rgba(255,194,26,.26),rgba(12,9,4,.95) 62%)}',
        'body .t-online .ico svg{stroke:#FFD469;filter:drop-shadow(0 0 10px rgba(244,189,50,.5))}',
        'body .t-online .live{position:absolute;top:9px;inset-inline-end:10px;display:flex;align-items:center;gap:4px;',
        '  font-size:9px;font-weight:800;color:#FFE3A6;background:rgba(58,42,10,.85);border-radius:999px;padding:1px 7px;',
        '  box-shadow:inset 0 0 0 1px rgba(244,189,50,.45)}'
      ].join('\n')));
      document.head.appendChild(st);
    }
    b = document.createElement('button');
    b.className = 'hm-tile t-online'; b.id = 'mOnline'; b.type = 'button';
    b.innerHTML = '<span class="ico"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17"/>' +
      '<path d="M7 24h34M24 7c5.5 5 5.5 29 0 34M24 7c-5.5 5-5.5 29 0 34"/></svg></span>' +
      '<b>' + T('أونلاين', 'Online') + '</b><small></small>' +
      '<span class="live"></span>';
    b.addEventListener('click', function () { showOnline(false); });
    g.appendChild(b);
    paintTile(b);
  }
  /* التسمية صادقة: لحد ما اللوحة المشتركة تتوصّل، بنقول تجريبي مش أونلاين حقيقي */
  function paintTile(b) {
    if (!b) return;
    var sm = b.querySelector('small');
    var lv = b.querySelector('.live');
    if (sm) sm.textContent = live() ? (T('مستواك ', 'Rating ') + S.rating)
                                    : T('تجريبي · خصوم محليين', 'Demo · local rivals');
    if (lv) lv.textContent = live() ? T('مباشر', 'Live') : T('تجريبي', 'Demo');
  }

  /* ------------------------------------------------------------------ */
  function boot() {
    S = load();
    inject();
    tile();
    try { if (window.MNOnlineNet && window.MNOnlineNet.warm) window.MNOnlineNet.warm(); } catch (e) {}
    try {
      setInterval(function () {
        try {
          if (!document.getElementById('mOnline')) tile();
          var r = document.querySelector('.mnx-rate');
          if (r && +r.textContent !== S.rating) r.textContent = S.rating;
        } catch (e) {}
      }, 1500);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

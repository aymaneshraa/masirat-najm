/* كن أسطورة — البطولة القارية جوه مسيرة اللاعب (v2)
   ملف إضافي واحد: js/player-continental.js — بيتحمّل بعد js/competitions.js في index.html.

   إيه اللي بيعمله:
   بياخد البطولة القارية اللي js/competitions.js ببنيها (نفس الفرق، نفس القارة، نفس البراكت)
   وبيشغّلها جنب موسم مسيرة اللاعب لناديه الحالي: شريط في الهوم بيقول الدور والخصم،
   وزرار «العب» (نفس مسار الماتش السريع QT.A/QT.B + qtStart) وزرار «محاكاة»، وشاشة براكت بالدوار.

   اللي بيتعمل من غير أي تعديل على ملف تاني:
   - البراكت نفسه من COMPETITIONS._buildCont (مفيش أي نسخة تانية من منطق البطولة).
   - الماتش بيتفتح بنفس مسار الكأس/المدرب: QT.A/QT.B ثم window.qtStart() ثم App.match.onEnd.
   - المحاكاة بتستخدم simScore و koWinner بتوع اللعبة نفسها (app.js) مش محاكاة مكتوبة من الأول.

   اللي competitions.js مش بيسيبه بره (اتعمل هنا لأن مفيش hook عام ليه):
   closeRound / simRest / finishIfDone / applyMyResult / startCupMatch كلهم جوّه الـIIFE
   بتاع competitions.js ومش على window.COMPETITIONS، فتقفيل الدور وترقية الفايزين وتطبيق
   نتيجة ماتشك مكتوبين هنا على نفس شكل براكت competitions.js بالظبط.

   إمتى البطولة بتتفتح: زي وضع المدرب — الدور الجديد بيستنى جولات الدوري
   (عدد جولات الدوري ÷ 5، بحد أدنى جولتين)، ولو الموسم خلص الباقي بيتحاكى لوحده.

   v2 — بطولة قارية واحدة + إحصائيات اللاعب:
   1) البطولة القارية بتاعة js/season.js (تبويب «القارية» في البطولات) بتتشال من مسيرة
      اللاعب، والبراكت بتاع الملف ده يبقى البطولة القارية الوحيدة. من غير أي تعديل على
      season.js ولا app.js:
      - buildSeason بتتلفّل: c.contQ بيتصفّر وقت البناء بس، فمفيش ماتشات K بتتولد
        في الموسم الجديد أصلاً (يعني مفيش تبويب قارية تاني ومفيش ماتشات زيادة في التقويم).
      - في حفظ قديم فيه ماتشات K: بيتشالوا من التقويم، و c.cont بيبقى null، و c.si
        بيتظبط على عدد اللي اتشال قبله (نفس اللي joinMidSeason في season.js بيعمله
        في الانتقال النص موسم).
      الدوري والكأس المحلي والمنتخب مالهمش أي لمس.
   2) الماتش اللي بتلعبه بيتحسب في إحصائيات لاعبك (ماتش، أهداف، أسيست، تقييم) زي ماتش
      الدوري: الماتش السريع أصلاً مالوش «لاعب نجم» (quickBegin بتحط star:null)، فالملف
      ده بيحطّ لاعبك في تشكيلة الماتش (خانة مركزه + صفاته + اسمه ورقمه) قبل صافرة
      البداية، فالتحصيل بيطلع من أحداث الماتش نفسه مش تخمين. التحصيل بيتم مرة واحدة
      في onEnd وبنفس شكل بلوك finishFix في app.js، ومن غير أرقام الدوري (c.ssL)
      لأنه مش ماتش دوري. المحاكاة مش بتحصّل أي حاجة.

   الحفظ في مفتاح جديد لوحده: mn-pcont-v1. مفيش أي لمس لمفاتيح الحفظ القديمة
   ولا لملفات js التانية ولا لـ index.html غير سطر السكريبت. */

(function () {
  'use strict';
  var C0 = window.COMPETITIONS;
  if (!C0 || typeof C0._buildCont !== 'function') return;
  if (window.PCCONT) return;

  var KEY = 'mn-pcont-v1', VER = 1;
  var $ = function (id) { return document.getElementById(id); };
  /* App معرّفة const في app.js يعني مش على window — بنقراها بالاسم */
  function APP() { try { return typeof App !== 'undefined' ? App : null; } catch (e) { return null; } }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  try {
    if (window.I18N && I18N.add) I18N.add({
      'البطولة القارية': 'Continental cup',
      'البراكت': 'Bracket',
      'العب': 'Play',
      'بتتفتح بعد الجولة': 'Opens after league round',
      'إنت في الجولة': 'you are on round',
      'فاضل في البطولة': 'Teams left in the cup:',
      'في الدوري': 'in the league',
      'مفيش بطولة قارية للنادي ده': 'No continental cup for this club',
      'شوف البراكت': 'See the bracket',
      'دور': 'Round',
      'من': 'of',
      'أرقامك في الماتش': 'Your numbers in the match'
    });
  } catch (e) {}

  /* ================= 1) الحفظ ================= */
  function loadStore() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || s.v !== VER) return null;
      return s;
    } catch (e) { return null; }
  }
  var ST = loadStore();
  function save() { try { if (ST) { ST.v = VER; ST.updated = Date.now(); localStorage.setItem(KEY, JSON.stringify(ST)); } } catch (e) {} }

  /* ================= 2) حالة مسيرة اللاعب ================= */
  function career() {
    try {
      var A = APP(); var c = A && A.c;
      if (!c || !c.club || !c.sched || c.retired) return null;
      return c;
    } catch (e) { return null; }
  }
  function ccOf(c) { try { return c.club.cc || (c.path && c.path.country) || 'EG'; } catch (e) { return 'EG'; } }
  function leagueMd(c) { try { return (c.league && +c.league.md) || 0; } catch (e) { return 0; } }
  function leagueRounds(c) { try { var r = c.league && c.league.rounds; return r && r.length ? r.length : 30; } catch (e) { return 30; } }
  function gapOf(c) { return Math.max(2, Math.floor(leagueRounds(c) / 5)); }
  function seasonOver(c) { try { return !c.sched || (c.si | 0) >= c.sched.length; } catch (e) { return true; } }

  /* نادي المسيرة بشكل يفهمه _buildCont: بنجيب التقييم والكيت من جدول الدوري نفسه لو موجودين */
  function clubOf(c) {
    var row = null, L = (c.league && c.league.teams) || [];
    for (var i = 0; i < L.length; i++) { if (L[i] && L[i].name === c.club.name) { row = L[i]; break; } }
    return {
      name: c.club.name,
      short: c.club.short || (row && row.short) || c.club.name,
      cc: (row && row.cc) || ccOf(c),
      kitArr: (row && row.kitArr) || c.club.kitArr || ['#888', '#888', '#888'],
      R: +((row && row.R) || c.club.R || 72)
    };
  }

  /* ================= 2ب) البطولة القارية بتاعة season.js بتتشال ================= */
  /* ماتشات القارية القديمة (t:'K') بتتشال من التقويم و c.cont بيبقى null، عشان تبويب
     «القارية» في البطولات مايظهرش وماتبقاش فيه بطولة قارية تانية. لو مفيش حاجة اتغيرت
     بنرجّع false عشان مايبقاش فيه حفظ زيادة مع كل رسم. */
  function dropOldCont(c) {
    if (!c || !c.sched) return false;
    var sched = c.sched, si = +c.si || 0, before = 0, out = [], killed = 0, i, f;
    for (i = 0; i < sched.length; i++) {
      f = sched[i];
      if (f && f.t === 'K') { if (i < si) before++; killed++; continue; }
      out.push(f);
    }
    var had = !!c.cont;
    if (!killed && !had) return false;
    if (killed) { c.sched = out; c.si = Math.max(0, si - before); }
    c.cont = null;
    return true;
  }
  function sanitize(c) {
    if (!dropOldCont(c)) return false;
    try { if (typeof skipInvalid === 'function') skipInvalid(c); } catch (e) {}
    try { if (typeof store === 'function') store(); } catch (e) {}
    return true;
  }
  /* buildSeason بتتلفّل: contQ=0 وقت البناء بس، فالموسم الجديد مايبنيش بطولة قارية تانية.
     اللفّة على مسيرة اللاعب بس — أي حالة تانية بتعدّي زي ما هي. */
  function hookSeason() {
    try {
      if (window.__pccSeasonHooked) return;
      var orig = window.buildSeason;
      if (typeof orig !== 'function') return;
      window.__pccSeasonHooked = 1;
      window.buildSeason = function (c) {
        var mine = false;
        try { var A = APP(); mine = !!(A && c && A.c === c); } catch (e) {}
        if (!mine) return orig.apply(this, arguments);
        var q = c.contQ;
        c.contQ = 0;
        try { return orig.apply(this, arguments); }
        finally { c.contQ = q; c.cont = null; }
      };
    } catch (e) {}
  }

  /* ================= 3) البراكت ================= */
  function winnerOf(f) { return f ? (f.winner === 'h' ? f.h : f.winner === 'a' ? f.a : null) : null; }
  function finalFx(cup) { var r = cup.rounds[cup.rounds.length - 1]; return r ? r[0] : null; }
  function cupOver(cup) { var f = finalFx(cup); return !!(f && f.winner); }
  function isMe(cup, t) { return !!(cup && t && cup.team && t.name === cup.team.name && t.cc === cup.team.cc); }
  function myFx(cup) {
    var rd = cup.rounds[cup.ri]; if (!rd) return null;
    for (var i = 0; i < rd.length; i++) if ((rd[i].h && isMe(cup, rd[i].h)) || (rd[i].a && isMe(cup, rd[i].a))) return rd[i];
    return null;
  }
  function mySide(cup, fx) { return fx && isMe(cup, fx.h) ? 'h' : 'a'; }
  function rdName(n) { return n >= 8 ? 'دور الـ16' : n === 4 ? 'ربع النهائي' : n === 2 ? 'نصف النهائي' : 'النهائي'; }
  function tShort(t) { return t ? String(t.short || t.name || '') : '—'; }
  function tFull(t) { return t ? String(t.name || t.short || '') : '—'; }
  function teamOf(x) { return { name: x.name, short: x.short || x.name, kitArr: (x.kitArr || ['#888', '#888', '#888']).slice(), R: +x.R || 70, cc: x.cc }; }
  function nmOf(t) { try { return typeof qtNm === 'function' ? qtNm(t) : ''; } catch (e) { return ''; } }
  function toastMsg(m) { try { if (typeof toast === 'function') toast(m); } catch (e) {} }
  function pensFor(hw) { return hw ? [5, 4] : [4, 5]; }

  /* ماتش واحد بالمحاكاة — بنستخدم simScore و koWinner بتوع اللعبة نفسها */
  function simFixture(cup, fx) {
    if (!fx) return null;
    if (fx.winner) return winnerOf(fx);
    if (!fx.h || !fx.a) { if (!fx.h && fx.a) fx.winner = 'a'; else if (fx.h && !fx.a) fx.winner = 'h'; return winnerOf(fx); }
    var Ra = +fx.h.R || 70, Rb = +fx.a.R || 70;
    var sc = (typeof simScore === 'function') ? simScore(Ra, Rb) : [1, 1];
    var hw = sc[0] !== sc[1] ? sc[0] > sc[1] : (typeof koWinner === 'function' ? koWinner(sc[0], sc[1], Ra, Rb) : Math.random() < 0.5);
    fx.hs = sc[0]; fx.as = sc[1];
    fx.pens = sc[0] === sc[1] ? pensFor(hw) : null;
    fx.winner = hw ? 'h' : 'a';
    return winnerOf(fx);
  }

  /* تقفيل الدور: نكمّل ماتشات الدور بالمحاكاة ونرقّي الفايزين — نفس شكل makeBracket بتاع competitions.js */
  function closeRound(cup) {
    var rd = cup.rounds[cup.ri]; if (!rd) return false;
    for (var i = 0; i < rd.length; i++) { if (!rd[i].winner) simFixture(cup, rd[i]); }
    var nx = cup.rounds[cup.ri + 1];
    if (!nx) return false;
    for (var j = 0; j < rd.length; j++) if (!rd[j].winner) return false;
    for (var k = 0; k < nx.length; k++) {
      var a = winnerOf(rd[2 * k]), b = winnerOf(rd[2 * k + 1]);
      if (!a || !b) return false;
      nx[k].h = a; nx[k].a = b;
    }
    cup.ri++;
    return true;
  }
  function simRest(cup) { var g = 0; while (!cupOver(cup) && g++ < 12) { if (!closeRound(cup)) break; } return cupOver(cup); }
  function finish(cup) {
    if (!cupOver(cup)) return false;
    var w = winnerOf(finalFx(cup));
    cup.champ = w ? { name: w.name, short: w.short, kitArr: w.kitArr, R: w.R, cc: w.cc } : null;
    cup.status = (cup.champ && isMe(cup, cup.champ)) ? 'won' : 'out';
    return true;
  }
  function unlocked(c, cup) { return seasonOver(c) || leagueMd(c) >= (cup.gap || 6) * (cup.ri + 1); }

  /* ================= 4) مزامنة البطولة مع الموسم ================= */
  function sync() {
    var c = career(); if (!c) return null;
    sanitize(c);   /* v2: مفيش بطولة قارية تانية في مسيرة اللاعب */
    var sig = ccOf(c) + '|' + c.club.name + '|' + (+c.season || 1);
    if (!ST || ST.sig !== sig) {
      var cup = null;
      try { cup = C0._buildCont(clubOf(c)); } catch (e) { cup = null; }
      ST = { v: VER, sig: sig, season: +c.season || 1, cc: ccOf(c), cup: cup || null };
      if (cup) cup.gap = gapOf(c);
      save();
    }
    var cp = ST && ST.cup;
    if (!cp) return null;
    if (cp.gap == null) { cp.gap = gapOf(c); save(); }
    if (cp.status === 'active') {
      if (seasonOver(c)) {
        var fx = myFx(cp);
        if (fx && !fx.winner) simFixture(cp, fx);
        simRest(cp); finish(cp); save();
      } else if (!myFx(cp)) {
        simRest(cp); finish(cp); save();
      }
    }
    return cp;
  }

  /* ================= 5) نتيجة ماتشك ================= */
  var pending = null;
  function applyMyResult(cup, p, r) {
    var my = r && r.score ? +r.score[0] || 0 : 0, op = r && r.score ? +r.score[1] || 0 : 0;
    var pens = r && r.pso && r.pso.length ? [+r.pso[0], +r.pso[1]] : null;
    var win = pens ? pens[0] > pens[1] : my > op;
    var fx = p.fx;
    if (p.side === 'h') { fx.hs = my; fx.as = op; fx.pens = pens; }
    else { fx.hs = op; fx.as = my; fx.pens = pens ? [pens[1], pens[0]] : null; }
    fx.winner = win ? p.side : (p.side === 'h' ? 'a' : 'h');
    cup.log = cup.log || [];
    cup.log.push({ round: p.round, win: win, me: my, op: op, pens: pens, opp: tShort(p.side === 'h' ? fx.a : fx.h) });
    return { win: win, my: my, op: op, pens: pens, opp: tFull(p.side === 'h' ? fx.a : fx.h) };
  }

  /* ================= 5ب) لاعبك في تشكيلة ماتش البطولة ================= */
  /* الماتش السريع بيتبني من غير لاعب نجم، فمفيش إحصائيات شخصية أصلاً. قبل ما beginMatch
     تشتغل بنحطّ لاعبك في خانة مركزه بنفس اللي mkTeam بتعمله مع def.star (الصفات، الاسم،
     الرقم، لون البشرة والشعر) — بعد كده التحصيل من أحداث الماتش نفسه. */
  var starPending = null;
  function CL(v, a, b) { v = +v; return v < a ? a : v > b ? b : v; }
  function putStar(t, c) {
    if (!t || !t.pl || !c) return null;
    var slot = 9;
    try { slot = POS[c.pos].slot; } catch (e) {}
    var p = t.pl[slot]; if (!p) return null;
    var st = { gk: 20 }, k;
    try { for (k in c.attrs) st[k] = CL(c.attrs[k], 20, 99); } catch (e) {}
    p.st = st;
    p.ms = 5.35 + (+p.st.pace || 60) / 100 * 2.6; p.mse = p.ms;
    p.name = c.name; p.num = c.num; p.star = true;
    if (c.energy != null) { p.stam = CL(45 + c.energy * .55, 45, 100); p.mse = p.ms * (.78 + .22 * p.stam / 100); }
    p.skin = c.skin; p.hair = c.hair;
    if (slot === 6) p.bx = 38; if (slot === 5) p.bx = 34;
    t.star = p;
    try { if (typeof extStats === 'function') extStats(p.st, String(p.name || '') + p.num); } catch (e) {}
    return p;
  }
  function hookBeginMatch() {
    try {
      if (window.__pccBeginHooked) return;
      var orig = window.beginMatch;
      if (typeof orig !== 'function') return;
      window.__pccBeginHooked = 1;
      window.beginMatch = function (m) {
        var c = starPending; starPending = null;
        if (c && m && m.t && m.t[0]) { try { putStar(m.t[0], c); } catch (e) {} }
        return orig.apply(this, arguments);
      };
    } catch (e) {}
  }

  /* ================= 5ج) إحصائيات الماتش اللي بتلعبه ================= */
  /* نفس بلوك (s && f.t!=='N') في finishFix بتاع app.js، من غير أرقام الدوري (c.ssL)
     لأنه مش ماتش دوري. المحاكاة مش بتعدّي من هنا خالص. */
  function creditPlayed(c, s, r) {
    if (!c || !s || !c.ss || !c.tot) return null;
    var res = r && r.score ? (r.score[0] > r.score[1] ? 1 : r.score[0] < r.score[1] ? -1 : 0) : 0;
    var rt = 6.5;
    try { if (typeof rate === 'function') rt = rate(s, res); } catch (e) { rt = 6.5; }
    if (!isFinite(rt)) rt = 6.5;
    var mn = s.min == null ? 90 : +s.min;
    var g = +s.g || 0, a = +s.a || 0, S = c.ss, T = c.tot;
    try { if (typeof wInit === 'function') wInit(c); } catch (e) {}
    c.form = (c.form || []).concat([rt]).slice(-4);
    c.gaH = (c.gaH || []).concat([[g, a]]).slice(-4);
    S.min = (S.min || 0) + mn;
    S.apps = (S.apps || 0) + 1; S.g = (S.g || 0) + g; S.a = (S.a || 0) + a; S.rs = (S.rs || 0) + rt;
    S.yc = (S.yc || 0) + (+s.yc || 0); S.sh = (S.sh || 0) + (+s.sh || 0); S.sot = (S.sot || 0) + (+s.sot || 0);
    S.p = (S.p || 0) + (+s.p || 0); S.pc = (S.pc || 0) + (+s.pc || 0);
    S.tk = (S.tk || 0) + (+s.tk || 0); S.rc = (S.rc || 0) + (+s.rc || 0);
    T.apps = (T.apps || 0) + 1; T.g = (T.g || 0) + g; T.a = (T.a || 0) + a;
    T.yc = (T.yc || 0) + (+s.yc || 0); T.rc = (T.rc || 0) + (+s.rc || 0);
    if (rt >= 8) { S.motm = (S.motm || 0) + 1; T.motm = (T.motm || 0) + 1; }
    return { g: g, a: a, rt: rt, min: mn };
  }

  /* ================= 6) زراير اللعب والمحاكاة ================= */
  function play() {
    var c = career(), cup = sync();
    if (!c || !cup || cup.status !== 'active' || pending) return;
    if (!unlocked(c, cup)) { toastMsg('البطولة القارية بتتفتح كل شوية جولات في الدوري'); return; }
    var A0 = APP(); if (A0 && A0.match) return;
    var fx = myFx(cup); if (!fx || !fx.h || !fx.a) return;
    var side = mySide(cup, fx), me = side === 'h' ? fx.h : fx.a, op = side === 'h' ? fx.a : fx.h;
    if (typeof window.qtStart !== 'function') { toastMsg('تعذر بدء المباراة. حاول مرة أخرى'); return; }
    var A = teamOf(me), B = teamOf(op);
    A.nm = nmOf(A); B.nm = nmOf(B);
    starPending = c;   /* v2: لاعبك بيتحط في التشكيلة قبل صافرة البداية */
    try {
      QT.A = A; QT.B = B; QT.presub = []; QT.presubAway = []; QT._squadCache = {};
      window.__MN_MODE='continental';window.qtStart();
    } catch (err) {
      starPending = null;
      window.__MN_QUICK_STARTING = false;
      try { console.error('continental cup match start failed', err); } catch (e) {}
      toastMsg('تعذر بدء المباراة. حاول مرة أخرى');
      return;
    }
    starPending = null;
    var A1 = APP(); var m = A1 && A1.match;
    if (!m) { toastMsg('تعذر بدء المباراة. حاول مرة أخرى'); return; }
    pending = { fx: fx, side: side, round: rdName(cup.rounds[cup.ri].length) };
    m.onEnd = onEnd; m.needWin = true;
    m.comp = cup.name + ' · ' + pending.round;
    try { var ct = $('compTag'), ic = $('inComp'); if (ct) ct.textContent = m.comp; if (ic) ic.textContent = m.comp; } catch (e) {}
    try { if (typeof SFX !== 'undefined' && SFX.init) SFX.init(); } catch (e) {}
  }

  function onEnd(r) {
    try { var A2 = APP(); if (A2) A2.match = null; } catch (e) {}
    try { Comm.stop(); SFX.rain(false); } catch (e) {}
    var p = pending; pending = null;
    var cup = ST && ST.cup;
    if (!cup || !p || !r) { try { show('hub'); } catch (e) {} return; }
    /* v2: إحصائيات الماتش اللي اتلعب — مرة واحدة هنا، والمحاكاة مش بتعدّي من هنا */
    var cc = career();
    var st = (cc && r && r.star) ? creditPlayed(cc, r.star, r) : null;
    var res = applyMyResult(cup, p, r);
    closeRound(cup);
    if (!res.win && !cupOver(cup)) simRest(cup);
    finish(cup);
    save();
    showPost(cup, p, res, st);
  }

  function showPost(cup, p, res, st) {
    try {
      if ($('poS')) $('poS').textContent = cup.name + ' · ' + p.round;
      if ($('poScore')) $('poScore').innerHTML = '<div class="big-score bs2"><span>' + res.my + '</span><span>-</span><span>' + res.op + '</span></div>' +
        '<div class="ttl">' + esc(res.win ? 'فزت' : 'خسرت') + '</div>' +
        '<div class="sub">' + esc('ضد') + ' ' + esc(res.opp) + (res.pens ? ' · ' + esc('ترجيح') + ' ' + res.pens[0] + '-' + res.pens[1] : '') + '</div>';
      if ($('poStats')) {
        var nx = cup.status === 'active' ? rdName((cup.rounds[cup.ri] || []).length) : '';
        var left = cup.status === 'active' ? 2 * ((cup.rounds[cup.ri] || []).length) : 0;
        $('poStats').innerHTML = '<div class="ttl">' + esc(cup.name) + '</div>' +
          '<div class="sub">' + esc(cup.status === 'won' ? 'بطل البطولة' : cup.status === 'out' ? 'خرجت من البطولة' : 'الدور الجاي') + ': ' + esc(nx || (cup.champ ? cup.champ.name : '-')) + '</div>' +
          (st ? '<div class="sub">' + esc('أرقامك في الماتش') + ': ' + st.g + ' ' + esc('هدف') + ' · ' + st.a + ' ' + esc('أسيست') + ' · ' + esc('تقييم') + ' ' + (+st.rt).toFixed(1) + '</div>' : '') +
          (left ? '<div class="sub">' + esc('فاضل في البطولة') + ' ' + left + ' ' + esc('فرق') + '</div>' : '') +
          (cup.log || []).slice(-4).reverse().map(function (x) {
            return '<div class="sub">' + esc(x.round) + ' · ' + (x.win ? 'فزت' : 'خسرت') + ' ' + x.me + '-' + x.op + ' ' + esc('ضد') + ' ' + esc(x.opp) + '</div>';
          }).join('');
      }
      if ($('poGo')) $('poGo').onclick = function () { try { show('hub'); } catch (e) {} };
      show('post');
    } catch (e) { try { show('hub'); } catch (_) {} }
  }

  function sim() {
    var c = career(), cup = sync();
    if (!c || !cup || cup.status !== 'active' || pending) return;
    if (!unlocked(c, cup)) { toastMsg('البطولة القارية بتتفتح كل شوية جولات في الدوري'); return; }
    var fx = myFx(cup); if (!fx || !fx.h || !fx.a) return;
    var side = mySide(cup, fx);
    var opp = tFull(side === 'h' ? fx.a : fx.h);
    simFixture(cup, fx);
    var myIsH = side === 'h';
    var my = myIsH ? fx.hs : fx.as, op = myIsH ? fx.as : fx.hs;
    var pens = fx.pens ? (myIsH ? fx.pens : [fx.pens[1], fx.pens[0]]) : null;
    var win = fx.winner === side;
    cup.log = cup.log || [];
    cup.log.push({ round: rdName(cup.rounds[cup.ri].length), win: win, me: my, op: op, pens: pens, opp: opp });
    closeRound(cup);
    if (!win && !cupOver(cup)) simRest(cup);
    finish(cup);
    save();
    toastMsg(win ? 'فزت ' + my + '-' + op + ' وعديت' : 'خرجت من ' + cup.name);
    paint();
    if ($('scr-pcup') && $('scr-pcup').classList.contains('on')) renderScreen();
  }

  /* ================= 7) الستايل ================= */
  function ensureCss() {
    if ($('pccCss')) return;
    var CSS = [
      '#pccStrip{flex:none;padding:6px 11px;margin-bottom:8px;background:rgba(31,28,21,.88);box-shadow:inset 0 0 0 1px var(--line)}',
      '#pccStrip .pcc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '#pccStrip .pcc-h{font-weight:800;color:var(--gold);font-size:clamp(12px,2.4vh,15px)}',
      '#pccStrip .pcc-r{color:var(--mut);font-weight:700;font-size:clamp(10px,2vh,12px);white-space:nowrap}',
      '#pccStrip .pcc-s{color:var(--txt);font-size:clamp(11px,2.2vh,13px);font-weight:700;white-space:nowrap}',
      '#pccStrip .pcc-s2{color:var(--mut);font-size:clamp(10px,2vh,12px)}',
      '#pccStrip .pcc-b{display:flex;gap:6px;flex-wrap:wrap;margin-inline-start:auto}',
      '#pccStrip .btn{min-height:30px;padding:0 13px;font-size:clamp(11px,2.2vh,13px)}',
      '@media (max-height:430px){#pccStrip{padding:4px 9px}#pccStrip .btn{min-height:26px}#pccStrip .pcc-b{margin-inline-start:0}}',
      '#scr-pcup .pcc-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}',
      '#scr-pcup .pcc-actions .sub{flex:1;min-width:140px}',
      '#scr-pcup .pcc-brk{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;align-items:flex-start;padding-bottom:8px;touch-action:pan-x}',
      '#scr-pcup .pcc-round{flex:none;width:min(250px,68vw);display:flex;flex-direction:column;gap:6px}',
      '@media (max-height:430px){#scr-pcup .pcc-round{width:min(186px,42vw)}#scr-pcup .pcc-fx{padding:3px 6px;font-size:clamp(9.5px,2vh,11.5px)}}',
      '#scr-pcup .pcc-rt{font-weight:800;font-size:clamp(11px,2.3vh,13px);color:var(--acc);padding:2px 0}',
      '#scr-pcup .pcc-fx{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;padding:5px 8px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);font-size:clamp(10.5px,2.1vh,12.5px)}',
      '#scr-pcup .pcc-fx.me{box-shadow:inset 0 0 0 1.5px var(--acc);background:rgba(244,189,50,.1)}',
      '#scr-pcup .pcc-fx .win{color:var(--gold);font-weight:800}',
      '#scr-pcup .pcc-t1{text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#scr-pcup .pcc-t2{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#scr-pcup .pcc-sc{font-weight:800;color:var(--mut);min-width:38px;text-align:center}',
      '#scr-pcup .pcc-champ{margin-top:10px;font-weight:800;color:var(--gold)}'
    ];
    var st = document.createElement('style');
    st.id = 'pccCss'; st.textContent = CSS.join('');
    (document.head || document.documentElement).appendChild(st);
  }

  /* ================= 8) شريط الهوم ================= */
  function stripHTML(c, cup) {
    var h = '<div class="pcc-row"><b class="pcc-h">' + esc(cup.name) + '</b><span class="pcc-r">' + esc(rdName((cup.rounds[cup.ri] || []).length)) + '</span>';
    if (cup.status !== 'active') {
      h += '<span class="pcc-s">' + esc(cup.status === 'won' ? 'بطل البطولة' : 'خرجت من البطولة') + ' · ' + esc(cup.champ ? cup.champ.name : '-') + '</span>' +
        '<span class="pcc-b"><button type="button" class="btn ghost sm" data-pc-brk="1">البراكت</button></span></div>';
      return h;
    }
    var fx = myFx(cup);
    if (!fx) {
      h += '<span class="pcc-s">معاك في البطولة القارية</span>' +
        '<span class="pcc-b"><button type="button" class="btn ghost sm" data-pc-brk="1">البراكت</button></span></div>';
      return h;
    }
    var side = mySide(cup, fx), me = side === 'h' ? fx.h : fx.a, op = side === 'h' ? fx.a : fx.h;
    h += '<span class="pcc-s">' + esc(tShort(me)) + ' ' + esc('ضد') + ' ' + esc(tShort(op)) + '</span>';
    if (unlocked(c, cup)) {
      h += '<span class="pcc-b"><button type="button" class="btn sm" data-pc-play="1">العب</button>' +
           '<button type="button" class="btn ghost sm" data-pc-sim="1">محاكاة</button>' +
           '<button type="button" class="btn ghost sm" data-pc-brk="1">البراكت</button></span>';
    } else {
      var need = (cup.gap || 6) * (cup.ri + 1);
      h += '<span class="pcc-s2">' + esc('بتتفتح بعد الجولة') + ' ' + need + ' ' + esc('في الدوري') + '</span>' +
           '<span class="pcc-b"><button type="button" class="btn ghost sm" data-pc-brk="1">البراكت</button></span>';
    }
    h += '</div>';
    return h;
  }

  function paint() {
    try {
      var hub = $('scr-hub'); if (!hub) return;
      var c = career();
      var old = $('pccStrip');
      if (!c) { if (old && old.parentNode) old.parentNode.removeChild(old); return; }
      var cup = sync();
      if (!cup) { if (old && old.parentNode) old.parentNode.removeChild(old); return; }
      ensureCss();
      var html = stripHTML(c, cup);
      var sig = cup.status + '|' + cup.ri + '|' + (cup.champ ? cup.champ.name : '') + '|' + leagueMd(c) + '|' + (unlocked(c, cup) ? 1 : 0) + '|' + c.club.name + '|' + c.season;
      if (old) { if (old.__sig !== sig) { old.innerHTML = html; old.__sig = sig; } return; }
      var el = document.createElement('div');
      el.id = 'pccStrip'; el.className = 'pcc-strip cut'; el.__sig = sig;
      el.innerHTML = html;
      var grid = hub.querySelector('.hubg');
      if (grid && grid.parentNode === hub) hub.insertBefore(el, grid); else hub.appendChild(el);
      el.addEventListener('click', onStripClick);
    } catch (e) {}
  }

  function onStripClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('[data-pc-play]')) { e.preventDefault(); play(); return; }
    if (t.closest('[data-pc-sim]')) { e.preventDefault(); sim(); return; }
    if (t.closest('[data-pc-brk]')) { e.preventDefault(); openScreen(); return; }
  }

  /* ================= 9) شاشة البراكت ================= */
  function ensureScreen() {
    var s = $('scr-pcup');
    if (s) return s;
    s = document.createElement('section');
    s.className = 'screen'; s.id = 'scr-pcup';
    s.innerHTML = '<div class="topbar"><div><h2 class="ttl" id="pcT">البطولة القارية</h2><div class="sub" id="pcS"></div></div>' +
      '<button class="btn ghost sm" id="pcBack">رجوع</button></div>' +
      '<div class="panel scroll" style="flex:1" id="pcBody"></div>';
    document.body.appendChild(s);
    $('pcBack').onclick = function () { try { show('hub'); } catch (e) {} };
    $('pcBody').addEventListener('click', onStripClick);
    return s;
  }
  function openScreen() { try { ensureScreen(); renderScreen(); show('pcup'); } catch (e) {} }

  function fxRow(cup, f) {
    var me = isMe(cup, f.h) || isMe(cup, f.a);
    var w = winnerOf(f);
    var hs = f.hs == null ? '' : f.hs, as = f.as == null ? '' : f.as;
    var sc = hs === '' ? 'vs' : (hs + '-' + as + (f.pens ? ' · ' + f.pens[0] + '-' + f.pens[1] : ''));
    return '<div class="pcc-fx' + (me ? ' me' : '') + '">' +
      '<span class="pcc-t1' + (w && w === f.h ? ' win' : '') + '">' + esc(f.h ? tShort(f.h) : '—') + '</span>' +
      '<span class="pcc-sc">' + esc(sc) + '</span>' +
      '<span class="pcc-t2' + (w && w === f.a ? ' win' : '') + '">' + esc(f.a ? tShort(f.a) : '—') + '</span></div>';
  }

  function renderScreen() {
    var c = career(), cup = c ? sync() : null;
    ensureScreen(); ensureCss();
    if (!cup) {
      $('pcT').textContent = 'البطولة القارية';
      $('pcS').textContent = '';
      $('pcBody').innerHTML = '<div class="sub">' + esc('مفيش بطولة قارية للنادي ده') + '</div>';
      return;
    }
    $('pcT').textContent = cup.name;
    $('pcS').textContent = 'موسم ' + (+c.season || 1) + ' · ' + (cup.status === 'active' ? rdName((cup.rounds[cup.ri] || []).length) : 'خلصت');
    var act = '';
    if (cup.status === 'active') {
      var fx = myFx(cup);
      if (fx && unlocked(c, cup)) {
        act = '<div class="pcc-actions"><button type="button" class="btn sm" data-pc-play="1">العب</button>' +
              '<button type="button" class="btn ghost sm" data-pc-sim="1">محاكاة</button>' +
              '<span class="sub">' + esc(tShort(fx.h)) + ' ' + esc('ضد') + ' ' + esc(tShort(fx.a)) + '</span></div>';
      } else if (fx) {
        var need = (cup.gap || 6) * (cup.ri + 1);
        act = '<div class="pcc-actions"><span class="sub">' + esc('بتتفتح بعد الجولة') + ' ' + need + ' ' + esc('في الدوري') + ' · ' + esc('إنت في الجولة') + ' ' + leagueMd(c) + '</span></div>';
      }
    }
    var html = act + '<div class="pcc-brk">';
    cup.rounds.forEach(function (rd) {
      html += '<div class="pcc-round"><div class="pcc-rt">' + esc(rdName(rd.length)) + '</div>';
      rd.forEach(function (f) { if (f) html += fxRow(cup, f); });
      html += '</div>';
    });
    html += '</div>';
    if (cup.champ) html += '<div class="pcc-champ">' + esc('بطل البطولة') + ': ' + esc(tFull(cup.champ)) + '</div>';
    $('pcBody').innerHTML = html;
  }

  /* ================= 10) التحديث مع كل رسم ================= */
  function hookShow() {
    try {
      if (window.__pccShowHooked) return;
      var orig = window.show;
      if (typeof orig !== 'function') return;
      window.__pccShowHooked = 1;
      window.show = function (id) {
        var r = orig.apply(this, arguments);
        try { if (id === 'hub') paint(); else if (id === 'pcup') renderScreen(); } catch (e) {}
        return r;
      };
    } catch (e) {}
  }
  /* تحديث مؤجل: رسم الهوم بيعمل تغييرات كتير، فبنستنى لحد ما يهدى بدل ما نشغّل paint مع كل تغيير */
  var paintT = 0;
  function paintSoon() {
    if (paintT) return;
    paintT = setTimeout(function () { paintT = 0; try { paint(); } catch (e) {} }, 80);
  }
  function watchHub() {
    try {
      var hub = $('scr-hub');
      if (!hub || !window.MutationObserver) return;
      new MutationObserver(paintSoon).observe(hub, { childList: true, subtree: true });
    } catch (e) {}
  }

  function boot() {
    hookShow(); watchHub(); hookSeason(); hookBeginMatch();
    try { var A3 = APP(); if (A3 && A3.c) { sanitize(A3.c); paint(); } } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  try {
    window.PCCONT = {
      strip: paint,
      open: openScreen,
      play: play,
      sim: sim,
      cup: function () { return (ST && ST.cup) || null; },
      sync: sync,
      reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} ST = null; }
    };
  } catch (e) {}
})();

/* كن أسطورة — البطولات الكبيرة (v1)
   ملف إضافي واحد: js/competitions.js — بيتحمّل بعد js/leagues.js و js/coach.js.

   بيضيف 3 أنواع بطولات على نفس شاشة الكأس اللي موجودة:
   1) البطولة القارية: دوري أبطال أوروبا / أفريقيا / آسيا / ليبرتادوريس — بتتحدد من قارة بلد نادي المستخدم.
   2) كأس محلي لكل دوري، بفرق الدوري نفسه.
   3) كأس السوبر: بطل الدوري ضد بطل الكأس.

   كل بطولة بتستخدم نفس البراكت ونفس مسار الماتش بتاع الكأس:
   QT.A/QT.B + window.qtStart() + App.match.onEnd (زي js/cup.js بالظبط).

   الحفظ في مفتاح جديد لوحده: mn-comp-v1.
   مفيش أي تعديل على ads.js أو guard.js أو cup.js أو coach.js ولا على أي مفتاح حفظ قديم. */

(function () {
  'use strict';
  if (typeof QT === 'undefined' || typeof qtClubs !== 'function' || typeof qtLeagues !== 'function') return;
  if (window.COMPETITIONS) return;

  var KEY = 'mn-comp-v1', VER = 1;
  var $ = function (id) { return document.getElementById(id); };
  var escH = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cl = function (v, a, b) { v = +v; return v < a ? a : v > b ? b : v; };

  /* ================= 1) أسماء البطولات ================= */
  var CONT_CUP = {
    eu: 'دوري أبطال أوروبا', af: 'دوري أبطال أفريقيا', as: 'دوري أبطال آسيا',
    sa: 'كأس ليبرتادوريس', na: 'دوري أبطال أمريكا الشمالية'
  };
  var CUPNAME = {
    EG: 'كأس مصر', EN: 'كأس الاتحاد الإنجليزي', ES: 'كأس الملك', IT: 'كأس إيطاليا', DE: 'كأس ألمانيا',
    FR: 'كأس فرنسا', PT: 'كأس البرتغال', NL: 'كأس هولندا', TR: 'كأس تركيا', SA: 'كأس خادم الحرمين الشريفين',
    MA: 'كأس العرش', DZ: 'كأس الجزائر', TN: 'كأس تونس', AE: 'كأس رئيس الدولة', QA: 'كأس أمير قطر',
    JO: 'كأس الأردن', IQ: 'كأس العراق', SD: 'كأس السودان', SY: 'كأس سوريا', LB: 'كأس لبنان',
    KW: 'كأس الأمير', BH: 'كأس البحرين', OM: 'كأس السلطان', PS: 'كأس فلسطين', YE: 'كأس الوحدة',
    LY: 'كأس ليبيا', MR: 'كأس موريتانيا', BR: 'كأس البرازيل', AR: 'كأس الأرجنتين', US: 'كأس أمريكا المفتوحة'
  };

  try {
    if (window.I18N && I18N.add) I18N.add({
      'البطولات': 'Competitions',
      'دوري أبطال · كأس محلي · سوبر': 'Continental · Domestic cup · Super cup',
      'البطولة القارية': 'Continental cup',
      'كأس محلي': 'Domestic cup',
      'كأس السوبر': 'Super cup',
      'دوري أبطال أوروبا': 'Champions League',
      'دوري أبطال أفريقيا': 'CAF Champions League',
      'دوري أبطال آسيا': 'AFC Champions League',
      'كأس ليبرتادوريس': 'Copa Libertadores',
      'دوري أبطال أمريكا الشمالية': 'CONCACAF Champions Cup',
      'البطولة القارية بتتحدد من بلد ناديك: أوروبا لأندية أوروبا، أفريقيا لأندية أفريقيا.': 'The continental cup follows your club country: Europe for European clubs, Africa for African clubs.',
      'كأس كل دوري بفرق الدوري نفسه، خروج مغلوب.': 'A knockout cup for each league, using that league own clubs.',
      'بطل الدوري ضد بطل الكأس، ماتش واحد.': 'League champion against cup winner, one match.',
      'اختار الدوري': 'Pick a league',
      'اختار نادي': 'Pick a club',
      'اختار نادي — البطولة القارية بتتحدد من بلده': 'Pick a club - the continental cup follows its country',
      'ابدأ البطولة': 'Start',
      'ابدأ الكأس': 'Start the cup',
      'بطل الدوري': 'League champion',
      'بطل الكأس': 'Cup winner',
      'آخر الأبطال': 'Recent winners',
      'لسه مفيش أبطال': 'No winners yet',
      'خرجت من البطولة': 'Knocked out',
      'بطل': 'Champion',
      'دور الـ16': 'Round of 16',
      'ربع النهائي': 'Quarter-final',
      'نصف النهائي': 'Semi-final',
      'النهائي': 'Final',
      'العب الماتش': 'Play match',
      'بطولة جديدة': 'New competition',
      'كمّل': 'Continue',
      'كمّل البطولة': 'Continue',
      'البطولة محفوظة': 'Competition saved',
      'مفيش فرق كفاية': 'Not enough teams',
      'اختار فريق الأول': 'Pick a team first',
      'تعذر بدء المباراة. حاول مرة أخرى': 'Could not start the match. Try again',
      'نتايجك': 'Your results',
      'فزت': 'Won',
      'خسرت': 'Lost',
      'ضد': 'vs',
      'تقييم': 'Rating',
      'البطولة القارية': 'Continental cup',
      'الكأس المحلي': 'Domestic cup',
      'السوبر': 'Super cup',
      'البطولات الكبيرة': 'Big competitions',
      'أقوى فريق في الدوري (مفيش موسم دوري متسجل)': 'Strongest club (no league season recorded)',
      'بطل كأس متسجل': 'Recorded cup winner',
      'تقديري': 'estimated',
      'العب السوبر': 'Play the super cup',
      'اختار الفريق اللي تلعبه': 'Pick the side you play',
      'الفرق': 'teams',
      'الدور الجاي': 'Next round',
      'بطل البطولة': 'Competition winner',
      'دور': 'Round',
      'من': 'of',
      'استنى': 'Wait',
      'البطولة القارية بتتفتح كل شوية جولات في الدوري': 'The continental cup opens every few league rounds',
      'العب ماتش البطولة': 'Play the cup match',
      'محاكاة': 'Simulate',
      'شوف البراكت': 'See the bracket',
      'معاك في البطولة القارية': 'With you in the continental cup',
      'خلصت البطولة': 'Competition finished',
      'اختار نادي تاني': 'Pick another club',
      'معلومة': 'Info'
    });
  } catch (e) {}

  /* ================= 2) ستايل الشاشة (نفس ستايل الكأس بالظبط) ================= */
  try {
    var cupCss = document.getElementById('cupcss');
    if (cupCss) {
      var st = document.createElement('style'); st.id = 'compcss';
      st.textContent = String(cupCss.textContent || '').replace(/#scr-cup/g, '#scr-comp');
      (document.head || document.documentElement).appendChild(st);
    }
  } catch (e) {}

  (function () {
    var CSS = [
      '#scr-comp .cp-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:9px;padding:2px 2px 10px}',
      '#scr-comp .cp-card{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:5px;min-height:104px;padding:14px 13px;border:0;cursor:pointer;font-family:inherit;color:var(--txt);text-align:start;background:linear-gradient(180deg,rgba(255,255,255,.11),rgba(255,255,255,.03));box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}',
      '#scr-comp .cp-card b{font-size:clamp(13px,2.7vh,17px);font-weight:800}',
      '#scr-comp .cp-card small{color:var(--mut);font-size:clamp(10px,2.2vh,12px);line-height:1.5}',
      '#scr-comp .cp-card:active,#scr-comp .cp-card.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a}',
      '#scr-comp .cp-card.on small{color:#08110a;opacity:.8}',
      '#scr-comp .cp-note{color:var(--mut);font-size:clamp(10px,2.2vh,12px);line-height:1.6;padding:2px 2px 6px}',
      '#scr-comp .cp-h{font-weight:800;font-size:clamp(13px,2.8vh,17px)}',
      '#scr-comp .cp-two{display:flex;gap:9px;flex-wrap:wrap;padding:2px}',
      '#scr-comp .cp-side2{flex:1 1 150px;display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px;cursor:pointer;border:0;font-family:inherit;color:var(--txt);background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.03));box-shadow:inset 0 0 0 1px rgba(255,255,255,.13)}',
      '#scr-comp .cp-side2.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
      '#scr-comp .cp-side2 .crest{width:clamp(30px,7vh,42px);height:clamp(30px,7vh,42px);font-size:10px}',
      '#scr-comp .cp-side2 b{font-size:clamp(12px,2.5vh,15px);font-weight:800;text-align:center}',
      '#scr-comp .cp-side2 small{font-size:clamp(10px,2.1vh,12px);opacity:.8;text-align:center;line-height:1.45}',
      '#scr-comp .cp-rec{display:flex;flex-direction:column;gap:5px}',
      '#scr-comp .cp-rec .cp-r{display:flex;align-items:center;gap:6px;font-size:clamp(10px,2.1vh,12px);font-weight:700;color:var(--mut)}',
      '#scr-comp .cp-rec .cp-r b{color:var(--txt)}',
      '#scr-comp .cp-rec .cp-r .crest{width:16px;height:16px;font-size:7px;flex:none}',
      '.cp-strip{display:flex;flex-direction:column;gap:6px;padding:9px 10px;margin-bottom:8px;flex:none;background:linear-gradient(180deg,rgba(244,189,50,.15),rgba(244,189,50,.04));box-shadow:inset 0 0 0 1px rgba(244,189,50,.38)}',
      '.cp-strip .cp-sh{display:flex;align-items:center;gap:7px;font-weight:800;font-size:clamp(12px,2.5vh,15px);color:var(--txt)}',
      '.cp-strip .cp-sh .crest{width:20px;height:20px;font-size:8px;flex:none}',
      '.cp-strip .cp-ss{color:var(--mut);font-size:clamp(10px,2.1vh,12px);line-height:1.55}',
      '.cp-strip .cp-srow{display:flex;align-items:center;gap:7px;flex-wrap:wrap}',
      '.cp-strip .cp-sb{min-height:32px;padding:0 12px;border:0;cursor:pointer;font-family:inherit;font-weight:800;font-size:clamp(11px,2.2vh,13px);background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a}',
      '.cp-strip .cp-sb.ghost{background:rgba(255,255,255,.09);color:var(--txt);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}',
      '.cp-strip .cp-sb[disabled]{opacity:.45;cursor:default}'
    ].join('\n');
    var s = document.createElement('style'); s.id = 'compcss2'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  })();

  /* ================= 3) أدوات ================= */
  function teamOf(x) { return { name: x.name, short: x.short || x.name, kitArr: (x.kitArr || ['#888', '#888', '#888']).slice(), R: +x.R || 70, cc: x.cc }; }
  function sameTeam(a, b) { return !!(a && b && a.name === b.name && a.cc === b.cc); }
  function tName(t) { return t ? String(t.short || t.name || '') : ''; }
  function tFull(t) { return t ? String(t.name || t.short || '') : ''; }
  function leaguesAll() { try { return qtLeagues() || []; } catch (e) { return []; } }
  function clubsOf(cc) { try { return qtClubs(cc) || []; } catch (e) { return []; } }
  function contOf(cc) { try { return (typeof CBY !== 'undefined' && CBY[cc] && CBY[cc].cont) || 'eu'; } catch (e) { return 'eu'; } }
  function strength(cc) { try { return +((CBY[cc] || {}).s) || 0; } catch (e) { return 0; } }
  function lgName(cc) { try { return (typeof LG_TITLE !== 'undefined' && LG_TITLE[cc]) || (CBY[cc] && CBY[cc].n) || cc; } catch (e) { return cc; } }
  function contName(cont) { return CONT_CUP[cont] || 'بطولة قارية'; }
  function cupNameFor(cc) { return CUPNAME[cc] || ('كأس ' + lgName(cc)); }
  function crest(t) { try { return crestHTML(t, 's') || ''; } catch (e) { return ''; } }
  function qtNmOf(t) { try { return typeof qtNm === 'function' ? qtNm(t) : ''; } catch (e) { return ''; } }
  function toastMsg(m) { try { if (typeof toast === 'function') toast(m); } catch (e) {} }
  function roundName(n) { return n >= 8 ? 'دور الـ16' : n === 4 ? 'ربع النهائي' : n === 2 ? 'نصف النهائي' : 'النهائي'; }
  function mix(a) { for (var q = a.length - 1; q > 0; q--) { var w = Math.floor(Math.random() * (q + 1)), z = a[q]; a[q] = a[w]; a[w] = z; } return a; }
  function pois(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
  function simFx(h, a) {
    var d = ((+h.R || 70) - (+a.R || 70)) / 7;
    var hs = pois(cl(1.3 + d * .42, .25, 3.4)), as = pois(cl(1.3 - d * .42, .25, 3.4)), pens = null;
    if (hs === as) {
      var pr = 1 / (1 + Math.pow(10, ((+a.R || 70) - (+h.R || 70)) / 40)), pa = 0, pb = 0, i;
      for (i = 0; i < 5; i++) { if (Math.random() < pr) pa++; if (Math.random() < 1 - pr) pb++; }
      var g = 0; while (pa === pb && g < 20) { g++; if (Math.random() < pr) pa++; if (Math.random() < 1 - pr) pb++; }
      if (pa === pb) pa++;
      pens = [pa, pb];
    }
    return { hs: hs, as: as, pens: pens, winner: (pens ? (pens[0] > pens[1] ? 'h' : 'a') : (hs > as ? 'h' : hs < as ? 'a' : null)) };
  }
  function fxWinner(fx) { return fx && fx.winner ? (fx.winner === 'h' ? fx.h : fx.a) : null; }

  /* ================= 4) الحفظ ================= */
  function blank() { return { v: VER, cup: null, coach: null, rec: [], champ: {}, cupwin: {} }; }
  function loadStore() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || s.v !== VER) return blank();
      s.rec = s.rec || []; s.champ = s.champ || {}; s.cupwin = s.cupwin || {};
      return s;
    } catch (e) { return blank(); }
  }
  var S = loadStore();
  function saveStore() { try { S.v = VER; S.updated = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ================= 5) البراكت ================= */
  function nextPow2(n) { var p = 2; while (p < n) p *= 2; return p; }

  /* teams: كل الفرق اللي هتدخل. بيرجع الأدوار، مع باي للفرق الزيادة (بدور أول ناقص) */
  function makeBracket(teams, size) {
    var list = teams.slice(0, size), i, rd = [], rounds, n;
    if (list.length < 2) return null;
    size = nextPow2(list.length);
    if (size > list.length) size = nextPow2(list.length);
    /* توزيع بالتقييم: نص قوي ونص أضعف، كل واحد بياخد واحد من النص التاني (زي قرعة البوط) */
    list.sort(function (a, b) { return (+b.R || 0) - (+a.R || 0); });
    var half = Math.ceil(list.length / 2), top = mix(list.slice(0, half)), bot = mix(list.slice(half));
    var pairs = [];
    for (i = 0; i < top.length; i++) pairs.push({ h: top[i], a: bot[i] || null });
    mix(pairs);
    for (i = 0; i < pairs.length; i++) {
      rd.push({ h: pairs[i].h, a: pairs[i].a, hs: null, as: null, pens: null, winner: pairs[i].a ? null : 'h' });
    }
    rounds = [rd];
    n = rd.length;
    while (n >= 1) {
      n = Math.floor(n / 2);
      if (!n) break;
      var rr = [];
      for (i = 0; i < n; i++) rr.push({ h: null, a: null, hs: null, as: null, pens: null, winner: null });
      rounds.push(rr);
    }
    return rounds;
  }
  function roundDone(rd) { for (var i = 0; i < rd.length; i++) if (!rd[i].winner) return false; return true; }
  /* بيكمّل ماتشات الدور الحالي بالمحاكاة، ولو الدور خلص بيرقّي الفايزين */
  function closeRound(cup) {
    var rd = cup.rounds[cup.ri], i, f, s;
    if (!rd) return false;
    for (i = 0; i < rd.length; i++) {
      f = rd[i];
      if (f.winner) continue;
      if (!f.h && !f.a) continue;
      if (!f.h) { f.winner = 'a'; continue; }
      if (!f.a) { f.winner = 'h'; continue; }
      s = simFx(f.h, f.a); f.hs = s.hs; f.as = s.as; f.pens = s.pens; f.winner = s.winner;
    }
    var nx = cup.rounds[cup.ri + 1];
    if (!nx || !roundDone(rd)) return false;
    for (i = 0; i < nx.length; i++) {
      var a = fxWinner(rd[2 * i]), b = fxWinner(rd[2 * i + 1]);
      if (!a || !b) return false;
      nx[i].h = a; nx[i].a = b;
    }
    cup.ri++;
    return true;
  }
  function finalFx(cup) { var r = cup.rounds[cup.rounds.length - 1]; return r ? r[0] : null; }
  function cupOver(cup) { var f = finalFx(cup); return !!(f && f.winner); }
  /* لو المستخدم خرج أو الموسم خلص: بنخلّص باقي البطولة بالمحاكاة عشان يبقى فيه بطل */
  function simRest(cup) {
    var g = 0;
    while (!cupOver(cup) && g++ < 12) { if (!closeRound(cup)) break; }
    return cupOver(cup);
  }

  /* ================= 6) الفرق المشاركة ================= */
  function contLeagues(cont) {
    return leaguesAll().filter(function (cc) { return cc !== 'EG2' && contOf(cc) === cont; })
      .sort(function (a, b) { return strength(b) - strength(a); });
  }
  /* أعلى الفرق في القارة: نصيب لكل دوري، وأهم حاجة نادي المستخدم داخل */
  function contPool(cont, me) {
    var lgs = contLeagues(cont), per = lgs.length ? Math.ceil(16 / lgs.length) : 0;
    var list = [], seen = {}, i;
    lgs.forEach(function (cc) {
      var cs = clubsOf(cc).slice().sort(function (a, b) { return (+b.R || 0) - (+a.R || 0); });
      for (i = 0; i < cs.length && i < per; i++) {
        var k = cs[i].name + '|' + cc;
        if (seen[k]) continue; seen[k] = 1; list.push(teamOf(cs[i]));
      }
    });
    list.sort(function (a, b) { return (+b.R || 0) - (+a.R || 0); });
    var mine = me ? teamOf(me) : null;
    var out = list.filter(function (t) { return !mine || !sameTeam(t, mine); }).slice(0, mine ? 15 : 16);
    if (mine) out.push(mine);
    return out;
  }
  function domPool(cc) { return clubsOf(cc).map(teamOf).sort(function (a, b) { return (+b.R || 0) - (+a.R || 0); }); }
  function domSize(n) { return n >= 16 ? 16 : n >= 8 ? 8 : n >= 4 ? 4 : 2; }

  /* كأس السوبر: بطل الدوري (من سجل مواسم المدرب) ضد بطل الكأس (من سجل الكؤوس المحلية) */
  function superTeams(cc) {
    var cs = domPool(cc);
    if (cs.length < 2) return null;
    var ch = S.champ[cc] || null, cw = S.cupwin[cc] || null;
    var a = ch ? teamOf(ch) : cs[0];
    var b = null, i;
    if (cw) { b = teamOf(cw); if (sameTeam(a, b)) b = null; }
    if (!b) { for (i = 0; i < cs.length; i++) { if (!sameTeam(cs[i], a)) { b = cs[i]; break; } } }
    return { a: a, b: b, chKnown: !!ch, cwKnown: !!cw };
  }

  /* ================= 7) حالة الشاشة ================= */
  var view = 'hub', kind = null, selCC = null, selTeam = null, selSuper = null, pending = null, armT = 0;

  function myFx(cup) {
    var rd = cup.rounds[cup.ri]; if (!rd) return null;
    for (var i = 0; i < rd.length; i++) if ((rd[i].h && isMe(cup, rd[i].h)) || (rd[i].a && isMe(cup, rd[i].a))) return rd[i];
    return null;
  }
  function isMe(cup, t) { return !!(cup && t && cup.team && t.name === cup.team.name && t.cc === cup.team.cc); }
  function mySide(cup, fx) { return fx && isMe(cup, fx.h) ? 'h' : 'a'; }

  /* ================= 8) بناء البطولات ================= */
  function buildCont(club) {
    var cont = contOf(club.cc);
    var pool = contPool(cont, club);
    if (pool.length < 8) { toastMsg('مفيش فرق كفاية'); return null; }
    var size = pool.length >= 16 ? 16 : 8;
    var rounds = makeBracket(pool.slice(0, size), size);
    return {
      kind: 'cont', cc: club.cc, cont: cont, name: contName(cont),
      team: teamOf(club), size: size, rounds: rounds, ri: 0, status: 'active', log: [], champ: null
    };
  }
  function buildDom(cc, club) {
    var pool = domPool(cc);
    if (pool.length < 2) { toastMsg('مفيش فرق كفاية'); return null; }
    var size = domSize(pool.length);
    var rounds = makeBracket(pool.slice(0, size), size);
    return {
      kind: 'dom', cc: cc, cont: null, name: cupNameFor(cc),
      team: teamOf(club), size: pool.length, rounds: rounds, ri: 0, status: 'active', log: [], champ: null
    };
  }
  function buildSuper(cc, me) {
    var t = superTeams(cc);
    if (!t) { toastMsg('مفيش فرق كفاية'); return null; }
    var a = t.a, b = t.b;
    if (me && sameTeam(me, b)) { var z = a; a = b; b = z; }
    var rounds = [[{ h: a, a: b, hs: null, as: null, pens: null, winner: null }]];
    return {
      kind: 'super', cc: cc, cont: null, name: 'كأس السوبر',
      team: teamOf(me || a), size: 2, rounds: rounds, ri: 0, status: 'active', log: [], champ: null,
      chKnown: t.chKnown, cwKnown: t.cwKnown
    };
  }

  /* ================= 9) تسجيل الأبطال ================= */
  function recordWinner(cup) {
    if (!cup || !cup.champ || cup.__rec) return;
    cup.__rec = 1;
    S.rec = S.rec || [];
    S.rec.unshift({
      comp: cup.name, kind: cup.kind, cc: cup.cc, when: Date.now(),
      winner: { name: cup.champ.name, short: cup.champ.short, kitArr: cup.champ.kitArr, cc: cup.champ.cc, R: cup.champ.R }
    });
    if (S.rec.length > 20) S.rec.length = 20;
    if (cup.kind === 'dom' && cup.cc) {
      S.cupwin[cup.cc] = { name: cup.champ.name, short: cup.champ.short, kitArr: cup.champ.kitArr, cc: cup.champ.cc, R: cup.champ.R };
    }
    saveStore();
  }
  function finishIfDone(cup) {
    if (!cupOver(cup)) return false;
    var f = finalFx(cup), w = fxWinner(f);
    cup.champ = w ? teamOf(w) : null;
    cup.status = (cup.champ && sameTeam(cup.champ, cup.team)) ? 'won' : 'out';
    recordWinner(cup);
    return true;
  }

  /* ================= 10) الماتش (نفس مسار الكأس) ================= */
  function startCupMatch(cup, onEnd) {
    if (!cup || cup.status !== 'active' || App.match) return false;
    var fx = myFx(cup); if (!fx || !fx.h || !fx.a) return false;
    var me = mySide(cup, fx) === 'h' ? fx.h : fx.a, op = mySide(cup, fx) === 'h' ? fx.a : fx.h;
    var A = teamOf(me), B = teamOf(op);
    A.nm = qtNmOf(A); B.nm = qtNmOf(B);
    if (typeof window.qtStart !== 'function') { toastMsg('تعذر بدء المباراة. حاول مرة أخرى'); return false; }
    var pk = { fx: fx, me: mySide(cup, fx), round: roundName(cup.rounds[cup.ri].length) };
    try {
      QT.A = A; QT.B = B; QT.presub = []; QT.presubAway = []; QT._squadCache = {};
      window.__MN_MODE='tournament';window.qtStart();
    } catch (err) {
      window.__MN_QUICK_STARTING = false;
      try { console.error('competition match start failed', err); } catch (e) {}
      toastMsg('تعذر بدء المباراة. حاول مرة أخرى');
      return false;
    }
    var m = App.match;
    if (!m) { toastMsg('تعذر بدء المباراة. حاول مرة أخرى'); return false; }
    pending = pk;
    m.onEnd = onEnd; m.needWin = true;
    m.comp = cup.name + ' · ' + pk.round;
    try {
      var ct = $('compTag'), ic = $('inComp');
      if (ct) ct.textContent = m.comp; if (ic) ic.textContent = m.comp;
    } catch (e) {}
    try { SFX.init(); } catch (e) {}
    return true;
  }

  function applyMyResult(cup, pk, r) {
    var my = r.score ? +r.score[0] || 0 : 0, op = r.score ? +r.score[1] || 0 : 0;
    var pens = r.pso && r.pso.length ? [+r.pso[0], +r.pso[1]] : null;
    var win = pens ? (pens[0] > pens[1]) : (my > op);
    var fx = pk.fx;
    if (pk.me === 'h') { fx.hs = my; fx.as = op; fx.pens = pens; }
    else { fx.hs = op; fx.as = my; fx.pens = pens ? [pens[1], pens[0]] : null; }
    fx.winner = win ? pk.me : (pk.me === 'h' ? 'a' : 'h');
    cup.log = cup.log || [];
    cup.log.push({ round: pk.round, win: win, me: my, op: op, pens: pens, opp: tName(pk.me === 'h' ? fx.a : fx.h) });
    return win;
  }

  /* ================= 11) رسم الشاشة ================= */
  (function () {
    var sec = document.createElement('section');
    sec.className = 'screen'; sec.id = 'scr-comp';
    sec.innerHTML =
      '<div class="topbar"><div><h2 class="ttl" id="cpTitle">البطولات</h2><div class="sub" id="cpSub">دوري أبطال · كأس محلي · سوبر</div></div>' +
      '<div class="row"><button class="btn ghost sm" id="cpNew" type="button">بطولة جديدة</button><button class="btn ghost sm" id="cpBack" type="button">رجوع</button></div></div>' +
      '<div class="cupbody"><div class="cup-main" id="cpMain"></div><div class="cup-side panel" id="cpSide"></div></div>';
    document.body.appendChild(sec);
  })();

  function fxHTML(cup, fx) {
    var meH = isMe(cup, fx.h), meA = isMe(cup, fx.a);
    var winH = fx.winner === 'h', winA = fx.winner === 'a';
    var ph = fx.pens ? '<i class="cup-pk">(' + fx.pens[0] + ')</i>' : '', pa = fx.pens ? '<i class="cup-pk">(' + fx.pens[1] + ')</i>' : '';
    var live = (cup.status === 'active' && (meH || meA) && fx.hs == null && fx === myFx(cup)) ? ' live' : '';
    return '<div class="cup-fx' + (meH || meA ? ' mine' : '') + live + '">' +
      '<div class="cup-t2' + (winH ? ' win' : '') + (meH ? ' me' : '') + (fx.h ? '' : ' tbd') + '">' + (fx.h ? crest(fx.h) : '<span class="cup-cr-ph"></span>') + '<span class="cup-tn">' + escH(fx.h ? tName(fx.h) : '—') + '</span><span class="cup-sc">' + (fx.hs == null ? '' : fx.hs) + ph + '</span></div>' +
      '<div class="cup-t2' + (winA ? ' win' : '') + (meA ? ' me' : '') + (fx.a ? '' : ' tbd') + '">' + (fx.a ? crest(fx.a) : '<span class="cup-cr-ph"></span>') + '<span class="cup-tn">' + escH(fx.a ? tName(fx.a) : '—') + '</span><span class="cup-sc">' + (fx.as == null ? '' : fx.as) + pa + '</span></div></div>';
  }
  function brkHTML(cup) {
    var out = '', r, i, rd;
    for (r = 0; r < cup.rounds.length; r++) {
      rd = cup.rounds[r];
      out += '<div class="cup-col' + (r === cup.ri && cup.status === 'active' ? ' now' : '') + '"><div class="cup-colh">' + escH(roundName(rd.length)) + '</div><div class="cup-fxs">';
      for (i = 0; i < rd.length; i++) out += fxHTML(cup, rd[i]);
      out += '</div></div>';
    }
    return '<div class="cup-brk" id="cpBrk">' + out + '</div>';
  }

  function hubHTML() {
    var c = S.cup, h = '<div class="cp-cards">';
    h += '<button type="button" class="cp-card" data-kind="cont"><b>البطولة القارية</b><small>' + escH('البطولة القارية بتتحدد من بلد ناديك: أوروبا لأندية أوروبا، أفريقيا لأندية أفريقيا.') + '</small></button>';
    h += '<button type="button" class="cp-card" data-kind="dom"><b>كأس محلي</b><small>' + escH('كأس كل دوري بفرق الدوري نفسه، خروج مغلوب.') + '</small></button>';
    h += '<button type="button" class="cp-card" data-kind="super"><b>كأس السوبر</b><small>' + escH('بطل الدوري ضد بطل الكأس، ماتش واحد.') + '</small></button>';
    h += '</div>';
    if (c) {
      h += '<div class="cp-note">' + escH(c.name) + ' · ' + escH(c.team ? tFull(c.team) : '') + '</div>';
      h += '<div style="padding:2px"><button class="btn" type="button" data-open="1">' + escH(c.status === 'active' ? 'كمّل' : 'شوف البراكت') + '</button></div>';
    }
    return h;
  }

  function leagueStripHTML() {
    var lg = leaguesAll(), i, h = '<div class="cup-league" id="cpLeagues">';
    if (!selCC || lg.indexOf(selCC) < 0) selCC = lg[0];
    for (i = 0; i < lg.length; i++) {
      h += '<button type="button" data-cc="' + lg[i] + '"' + (lg[i] === selCC ? ' class="on"' : '') + '>' + escH(lgName(lg[i])) + '</button>';
    }
    return h + '</div>';
  }

  function pickHTML() {
    var h = '', i, t;
    if (kind === 'super') {
      var st = superTeams(selCC);
      if (!st) return '<div class="cp-note">' + escH('مفيش فرق كفاية') + '</div>';
      if (!selSuper || (!sameTeam(selSuper, st.a) && !sameTeam(selSuper, st.b))) selSuper = st.a;
      h += '<div class="cp-note">' + escH('بطل الدوري ضد بطل الكأس. دوس على الفريق اللي عايز تلعبه.') + '</div>';
      h += '<div class="cp-two">';
      h += '<button type="button" class="cp-side2' + (sameTeam(selSuper, st.a) ? ' on' : '') + '" data-side="a">' + crest(st.a) + '<b>' + escH(tFull(st.a)) + '</b><small>' + escH('بطل الدوري') + ' · ' + (st.chKnown ? escH('متسجل') : escH('أقوى فريق في الدوري (مفيش موسم دوري متسجل)')) + '</small></button>';
      h += '<button type="button" class="cp-side2' + (sameTeam(selSuper, st.b) ? ' on' : '') + '" data-side="b">' + crest(st.b) + '<b>' + escH(tFull(st.b)) + '</b><small>' + escH('بطل الكأس') + ' · ' + (st.cwKnown ? escH('بطل كأس متسجل') : escH('تقديري')) + '</small></button>';
      h += '</div>';
      h += '<div class="cup-foot"><button class="btn cup-go" id="cpGo" type="button">' + escH('العب السوبر') + '</button></div>';
      return h;
    }
    var teams = kind === 'dom' ? domPool(selCC) : clubsOf(selCC).map(teamOf);
    if (kind === 'cont') teams = teams.sort(function (a, b) { return (+b.R || 0) - (+a.R || 0); });
    h += '<div class="cup-teams" id="cpTeams">';
    for (i = 0; i < teams.length; i++) {
      t = teams[i];
      h += '<button type="button" class="cup-tm' + (selTeam && sameTeam(selTeam, t) ? ' on' : '') + '" data-i="' + i + '">' + crest(t) + '<span class="cup-tmn">' + escH(tName(t)) + '</span><b>' + (+t.R || 0) + '</b></button>';
    }
    h += '</div>';
    h += '<div class="cup-foot"><button class="btn cup-go" id="cpGo" type="button"' + (selTeam ? '' : ' disabled') + '>' + escH(kind === 'dom' ? 'ابدأ الكأس' : 'ابدأ البطولة') + '</button></div>';
    return h;
  }

  function sideHTML() {
    var h = '', cup = S.cup;
    if (view === 'hub') {
      h += '<div class="cp-h">' + escH('آخر الأبطال') + '</div>';
      if (!S.rec || !S.rec.length) h += '<div class="cup-t">' + escH('لسه مفيش أبطال') + '</div>';
      else {
        h += '<div class="cp-rec">';
        for (var i = 0; i < S.rec.length && i < 8; i++) {
          var r = S.rec[i];
          h += '<div class="cp-r">' + crest(r.winner) + '<b>' + escH(tName(r.winner)) + '</b><span style="opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escH(r.comp) + '</span></div>';
        }
        h += '</div>';
      }
      return h;
    }
    if (view === 'pick') {
      if (kind === 'cont') {
        h += '<div class="cp-h">' + escH('اختار نادي') + '</div><div class="cup-t">' + escH('اختار نادي — البطولة القارية بتتحدد من بلده') + '</div>';
        if (selTeam) h += '<div class="cup-vs" style="justify-content:flex-start">' + crest(selTeam) + '<div style="min-width:0"><div class="cup-nm2">' + escH(tFull(selTeam)) + '</div><div class="cup-t">' + escH(contName(contOf(selTeam.cc))) + '</div></div></div>';
      } else if (kind === 'dom') {
        h += '<div class="cp-h">' + escH('الكأس المحلي') + '</div><div class="cup-t">' + escH(cupNameFor(selCC)) + '</div>';
        if (selTeam) h += '<div class="cup-vs" style="justify-content:flex-start">' + crest(selTeam) + '<div style="min-width:0"><div class="cup-nm2">' + escH(tFull(selTeam)) + '</div><div class="cup-t">' + escH(lgName(selCC)) + '</div></div></div>';
      } else {
        h += '<div class="cp-h">' + escH('كأس السوبر') + '</div><div class="cup-t">' + escH(lgName(selCC)) + '</div>';
      }
      return h;
    }
    /* البراكت */
    if (!cup) return h;
    if (cup.status === 'active') {
      var fx = myFx(cup);
      if (!fx) { h += '<div class="cup-t">' + escH('خلصت كل ماتشات الدور.') + '</div>'; }
      else {
        var me = mySide(cup, fx) === 'h' ? fx.h : fx.a, op = mySide(cup, fx) === 'h' ? fx.a : fx.h;
        h += '<div class="cup-h">' + escH(roundName(cup.rounds[cup.ri].length)) + '</div>';
        h += '<div class="cup-t">' + escH('دور') + ' ' + (cup.ri + 1) + ' / ' + cup.rounds.length + '</div>';
        h += '<div class="cup-vs"><div class="cup-vt">' + crest(me) + '<span>' + escH(tName(me)) + '</span></div><div class="cup-x"></div><div class="cup-vt">' + crest(op) + '<span>' + escH(tName(op)) + '</span></div></div>';
        h += '<button class="btn" id="cpPlay" type="button" style="width:100%">' + escH('العب الماتش') + '</button>';
        h += '<button class="btn ghost sm" id="cpSim" type="button" style="width:100%">' + escH('محاكاة') + '</button>';
      }
    } else {
      h += '<div class="cup-champ"><div class="cup-tr" style="font-size:clamp(22px,5.5vh,34px);line-height:1">🏆</div><div class="cup-ct">' + escH(cup.status === 'won' ? 'بطل' : 'خرجت من البطولة') + '</div>' + (cup.champ ? crest(cup.champ) : '') + '<div class="cup-nm2">' + escH(cup.champ ? tFull(cup.champ) : '') + '</div><div class="cup-t">' + escH(cup.name) + '</div></div>';
      h += '<button class="btn" id="cpAgain" type="button" style="width:100%">' + escH('بطولة جديدة') + '</button>';
    }
    if (cup.log && cup.log.length) {
      h += '<div class="cup-sep"></div><div class="cup-h" style="font-size:clamp(11px,2.3vh,13px)">' + escH('نتايجك') + '</div><div class="cup-log">';
      for (var k = cup.log.length - 1; k >= 0; k--) {
        var L = cup.log[k];
        h += '<div class="cup-lg"><span class="' + (L.win ? 'cup-w' : 'cup-l') + '">' + escH(L.win ? 'فزت' : 'خسرت') + '</span><span>' + escH(L.round) + '</span><b>' + L.me + ' - ' + L.op + '</b>' + (L.pens ? '<span class="cup-pk">(' + L.pens[0] + '-' + L.pens[1] + ')</span>' : '') + '</div>';
      }
      h += '</div>';
    }
    return h;
  }

  function render() {
    if (view === 'bracket' && !S.cup) view = 'hub';
    if (view === 'hub') { $('cpTitle').textContent = 'البطولات'; $('cpSub').textContent = 'دوري أبطال · كأس محلي · سوبر'; $('cpNew').style.display = 'none'; }
    else if (view === 'pick') { $('cpTitle').textContent = kind === 'cont' ? 'البطولة القارية' : kind === 'dom' ? 'كأس محلي' : 'كأس السوبر'; $('cpSub').textContent = lgName(selCC); $('cpNew').style.display = 'none'; }
    else { $('cpTitle').textContent = S.cup.name; $('cpSub').textContent = S.cup.team ? tFull(S.cup.team) : ''; $('cpNew').style.display = ''; }
    var main = '';
    if (view === 'hub') main = hubHTML();
    else if (view === 'pick') main = leagueStripHTML() + '<div style="flex:1;display:flex;flex-direction:column;min-height:0">' + pickHTML() + '</div>';
    else main = brkHTML(S.cup);
    $('cpMain').innerHTML = main;
    $('cpSide').innerHTML = sideHTML();
    wire();
  }

  function wire() {
    var main = $('cpMain'), side = $('cpSide');
    main.onclick = function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var b;
      if ((b = t.closest('[data-kind]'))) { kind = b.getAttribute('data-kind'); selTeam = null; selSuper = null; view = 'pick'; render(); return; }
      if ((b = t.closest('[data-open]'))) { view = 'bracket'; render(); return; }
      if ((b = t.closest('[data-cc]'))) { selCC = b.getAttribute('data-cc'); selTeam = null; selSuper = null; render(); return; }
      if ((b = t.closest('[data-side]'))) {
        var st = superTeams(selCC); if (!st) return;
        selSuper = b.getAttribute('data-side') === 'a' ? st.a : st.b; render(); return;
      }
      if ((b = t.closest('[data-i]'))) {
        var list = kind === 'dom' ? domPool(selCC) : clubsOf(selCC).map(teamOf);
        if (kind === 'cont') list = list.sort(function (a, b2) { return (+b2.R || 0) - (+a.R || 0); });
        selTeam = list[+b.getAttribute('data-i')] || null;
        try { SFX.init(); } catch (x) {}
        render(); return;
      }
      if ((b = t.closest('#cpGo'))) { go(); return; }
      if ((b = t.closest('#cpPlay'))) { playCup(); return; }
      if ((b = t.closest('#cpSim'))) { simCup(); return; }
      if ((b = t.closest('#cpAgain'))) { newCup(); return; }
    };
    side.onclick = function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#cpPlay')) { playCup(); return; }
      if (t.closest('#cpSim')) { simCup(); return; }
      if (t.closest('#cpAgain')) { newCup(); return; }
    };
  }

  function go() {
    var cup = null;
    if (kind === 'super') {
      var st = superTeams(selCC);
      if (!st) { toastMsg('مفيش فرق كفاية'); return; }
      cup = buildSuper(selCC, selSuper || st.a);
    } else {
      if (!selTeam) { toastMsg('اختار فريق الأول'); return; }
      cup = kind === 'dom' ? buildDom(selCC, selTeam) : buildCont(selTeam);
    }
    if (!cup) return;
    S.cup = cup; saveStore();
    view = 'bracket'; render();
    try { SFX.init(); } catch (e) {}
  }

  function newCup() {
    if (S.cup && S.cup.status === 'active' && armT && Date.now() - armT < 3000) {
      armT = 0; S.cup = null; saveStore(); view = 'hub'; selTeam = null; selSuper = null; render();
      toastMsg('بطولة جديدة'); return;
    }
    if (S.cup && S.cup.status === 'active') {
      armT = Date.now(); toastMsg('دوس تاني عشان تبدأ بطولة جديدة');
      setTimeout(function () { armT = 0; }, 3200); return;
    }
    S.cup = null; saveStore(); view = 'hub'; selTeam = null; selSuper = null; render();
  }

  function playCup() {
    var cup = S.cup; if (!cup || cup.status !== 'active') return;
    startCupMatch(cup, compEnd);
  }

  /* محاكاة ماتشك في البطولة (بدون المحرك) */
  function simCup() {
    var cup = S.cup; if (!cup || cup.status !== 'active' || App.match) return;
    var fx = myFx(cup); if (!fx || !fx.h || !fx.a) return;
    var myIsH = isMe(cup, fx.h);
    var sim = simFx(fx.h, fx.a);
    fx.hs = sim.hs; fx.as = sim.as; fx.pens = sim.pens; fx.winner = sim.winner;
    var my = myIsH ? sim.hs : sim.as, op = myIsH ? sim.as : sim.hs;
    var pens = sim.pens ? (myIsH ? sim.pens : [sim.pens[1], sim.pens[0]]) : null;
    var win = pens ? (pens[0] > pens[1]) : (my > op);
    cup.log = cup.log || [];
    cup.log.push({ round: roundName(cup.rounds[cup.ri].length), win: win, me: my, op: op, pens: pens, opp: tName(myIsH ? fx.a : fx.h) });
    closeRound(cup);
    if (!win && !cupOver(cup)) simRest(cup);
    finishIfDone(cup);
    saveStore();
    view = 'bracket'; render();
  }

  function compEnd(r) {
    try { App.match = null; } catch (e) {}
    try { Comm.stop(); SFX.rain(false); } catch (e) {}
    var p = pending; pending = null;
    var cup = S.cup;
    if (!cup || !p || !r) return;
    var win = applyMyResult(cup, p, r);
    closeRound(cup);
    if (!win || cupOver(cup)) { if (!win && !cupOver(cup)) simRest(cup); }
    finishIfDone(cup);
    saveStore();
    view = 'bracket';
    try { render(); show('comp'); document.body.classList.add('pes-menu'); } catch (e) {}
  }

  /* ================= 12) شاشة المدرب: البطولة القارية جنب الدوري ================= */
  function coachTable(s) {
    var rows = (s.teams || []).map(function (t, i) { return { i: i, t: t, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; });
    (s.rounds || []).forEach(function (rd) {
      rd.forEach(function (f) {
        if (f.hs == null || f.as == null) return;
        var H = rows[f.h], A = rows[f.a]; if (!H || !A) return;
        H.p++; A.p++; H.gf += f.hs; H.ga += f.as; A.gf += f.as; A.ga += f.hs;
        if (f.hs > f.as) { H.w++; A.l++; H.pts += 3; }
        else if (f.hs < f.as) { A.w++; H.l++; A.pts += 3; }
        else { H.d++; A.d++; H.pts++; A.pts++; }
      });
    });
    rows.sort(function (a, b) {
      return (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf) || String(a.t.name).localeCompare(String(b.t.name));
    });
    return rows;
  }
  function recordLeagueChamp(s) {
    if (!s || s.phase !== 'ended' || !s.cc) return;
    var rows = coachTable(s);
    if (!rows.length) return;
    var old = S.champ[s.cc];
    if (old && old.season === (+s.season || 1)) return;
    var t = rows[0].t;
    S.champ[s.cc] = { name: t.name, short: t.short, kitArr: t.kitArr, cc: t.cc, R: t.R, season: +s.season || 1 };
    saveStore();
  }
  function coachGap(s) { var n = (s.rounds || []).length || 30; return Math.max(2, Math.floor(n / 5)); }
  function newCoachCup(s) {
    var club = s.club, cont = contOf(s.cc);
    var pool = contPool(cont, club);
    if (pool.length < 8) return null;
    var size = pool.length >= 16 ? 16 : 8;
    return {
      kind: 'cont', cc: s.cc, cont: cont, name: contName(cont), season: +s.season || 1,
      team: teamOf(club), size: size, rounds: makeBracket(pool.slice(0, size), size), ri: 0,
      status: 'active', log: [], champ: null, gap: coachGap(s)
    };
  }
  function coachUnlocked(s, cup) { return s.phase === 'ended' || (s.ri >= (cup.gap || 6) * (cup.ri + 1)); }

  function coachSync(s) {
    if (!s || !s.club || !s.cc) return null;
    var sig = s.cc + '|' + s.club.name + '|' + (+s.season || 1);
    if (!S.coach || !S.coach.cup || S.coach.sig !== sig) {
      var c = newCoachCup(s);
      S.coach = c ? { sig: sig, cup: c } : null;
      saveStore();
    }
    recordLeagueChamp(s);
    var cup = S.coach && S.coach.cup;
    if (!cup) return null;
    /* لو الموسم خلص والبطل لسه مش معروف: بنخلّص البطولة بالمحاكاة */
    if (s.phase === 'ended' && cup.status === 'active') {
      var fx = myFx(cup);
      if (fx && !fx.winner) {
        var sim = simFx(fx.h, fx.a);
        fx.hs = sim.hs; fx.as = sim.as; fx.pens = sim.pens; fx.winner = sim.winner;
      }
      simRest(cup); finishIfDone(cup); saveStore();
    }
    /* لو المستخدم خرج: باقي البطولة بيكمل لوحده */
    if (cup.status === 'active' && !myFx(cup)) { simRest(cup); finishIfDone(cup); saveStore(); }
    return cup;
  }

  function coachStripHTML(s, cup) {
    if (!cup) return '<div class="cp-sh">' + escH('البطولة القارية') + '</div><div class="cp-ss">' + escH('مفيش فرق كفاية للبطولة القارية') + '</div>';
    var h = '<div class="cp-sh">' + escH(cup.name) + '</div>';
    if (cup.status === 'active') {
      var fx = myFx(cup), rd = cup.rounds[cup.ri] || [];
      var unlocked = coachUnlocked(s, cup);
      if (fx) {
        var me = mySide(cup, fx) === 'h' ? fx.h : fx.a, op = mySide(cup, fx) === 'h' ? fx.a : fx.h;
        h += '<div class="cp-ss">' + escH(roundName(rd.length)) + ' · ' + escH(tName(me)) + ' ' + escH('ضد') + ' ' + escH(tName(op)) + '</div>';
        if (unlocked) {
          h += '<div class="cp-srow"><button type="button" class="cp-sb" data-cp-play="1">' + escH('العب ماتش البطولة') + '</button>' +
               '<button type="button" class="cp-sb ghost" data-cp-sim="1">' + escH('محاكاة') + '</button>' +
               '<button type="button" class="cp-sb ghost" data-cp-open="1">' + escH('شوف البراكت') + '</button></div>';
        } else {
          var need = (cup.gap || 6) * (cup.ri + 1);
          h += '<div class="cp-ss">' + escH('البطولة القارية بتتفتح كل شوية جولات في الدوري') + ' — ' + escH('الدور الجاي') + ': ' + escH('الجولة ' + need) + '</div>';
          h += '<div class="cp-srow"><button type="button" class="cp-sb ghost" data-cp-open="1">' + escH('شوف البراكت') + '</button></div>';
        }
      } else {
        h += '<div class="cp-ss">' + escH('معاك في البطولة القارية') + '</div>';
      }
    } else {
      h += '<div class="cp-ss">' + escH('خلصت البطولة') + ' · ' + escH('بطل البطولة') + ': ' + escH(cup.champ ? tFull(cup.champ) : '-') + '</div>' +
           '<div class="cp-srow"><button type="button" class="cp-sb ghost" data-cp-open="1">' + escH('شوف البراكت') + '</button></div>';
    }
    return h;
  }

  var coachSigCache = '';
  function injectCoachStrip() {
    var main = $('coMain'); if (!main) return;
    var s = (window.MNCOACH && MNCOACH.state) || null;
    var pane = main.querySelector('.co-pane');
    var old = $('cpCoach');
    if (!s || !s.club || !pane) { if (old && old.parentNode) old.parentNode.removeChild(old); return; }
    var cup = coachSync(s);
    var html = coachStripHTML(s, cup);
    var sig = (cup ? cup.status + cup.ri + '|' + (cup.champ ? cup.champ.name : '') : 'x') + '|' + (s.ri || 0) + '|' + s.phase;
    if (old) { if (coachSigCache !== sig) { old.innerHTML = html; coachSigCache = sig; } return; }
    var el = document.createElement('div');
    el.id = 'cpCoach'; el.className = 'cp-strip'; el.innerHTML = html;
    pane.insertBefore(el, pane.firstChild);
    coachSigCache = sig;
  }

  function coachCupPlay() {
    var s = (window.MNCOACH && MNCOACH.state) || null; if (!s) return;
    var cup = coachSync(s); if (!cup || cup.status !== 'active') return;
    if (!coachUnlocked(s, cup)) { toastMsg('البطولة القارية بتتفتح كل شوية جولات في الدوري'); return; }
    if (App.match) return;
    startCupMatch(cup, coachCupEnd);
  }
  function coachCupEnd(r) {
    try { App.match = null; } catch (e) {}
    try { Comm.stop(); SFX.rain(false); } catch (e) {}
    var p = pending; pending = null;
    var s = (window.MNCOACH && MNCOACH.state) || null;
    var cup = S.coach && S.coach.cup;
    if (!cup || !p || !r) return;
    var win = applyMyResult(cup, p, r);
    closeRound(cup);
    if (!win && !cupOver(cup)) simRest(cup);
    finishIfDone(cup);
    saveStore();
    try { if (window.MNCOACH && MNCOACH.open) MNCOACH.open(); } catch (e) {}
  }
  function coachCupSim() {
    var s = (window.MNCOACH && MNCOACH.state) || null; if (!s) return;
    var cup = coachSync(s); if (!cup || cup.status !== 'active') return;
    if (!coachUnlocked(s, cup)) { toastMsg('البطولة القارية بتتفتح كل شوية جولات في الدوري'); return; }
    var fx = myFx(cup); if (!fx) return;
    var sim = simFx(fx.h, fx.a);
    fx.hs = sim.hs; fx.as = sim.as; fx.pens = sim.pens; fx.winner = sim.winner;
    var myIsH = isMe(cup, fx.h);
    var my = myIsH ? sim.hs : sim.as, op = myIsH ? sim.as : sim.hs;
    var pens = sim.pens ? (myIsH ? sim.pens : [sim.pens[1], sim.pens[0]]) : null;
    var win = pens ? (pens[0] > pens[1]) : (my > op);
    cup.log = cup.log || [];
    cup.log.push({ round: roundName(cup.rounds[cup.ri].length), win: win, me: my, op: op, pens: pens, opp: tName(myIsH ? fx.a : fx.h) });
    closeRound(cup);
    if (!win && !cupOver(cup)) simRest(cup);
    finishIfDone(cup);
    saveStore();
    coachSigCache = '';
    try { if (window.MNCOACH && MNCOACH.open) MNCOACH.open(); } catch (e) {}
  }

  /* ================= 13) الأزرار والمداخل ================= */
  function openComp() {
    if (App && App.match) return;
    try { SFX.init(); } catch (e) {}
    S = loadStore();
    view = S.cup ? 'bracket' : 'hub';
    render();
    try { show('comp'); document.body.classList.add('pes-menu'); } catch (e) {}
  }

  (function () {
    var back = $('cpBack');
    if (back) back.addEventListener('click', function () { try { show('classic'); } catch (e) {} });
    var nw = $('cpNew');
    if (nw) nw.addEventListener('click', function () { newCup(); });
  })();

  /* كارت في قسم الكأس (جنب مباراة سريعة ومباراة كأس) + زرار جوه شاشة الكأس */
  (function () {
    var grid = document.querySelector('#scr-classic .sub-grid');
    if (grid && !document.getElementById('mComp')) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'mComp'; b.className = 'hm-tile big';
      b.innerHTML = '<span class="ico"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5l6 12 13 2-9.5 9 2.5 13-12-6.5L12 41l2.5-13L5 19l13-2z"/></svg></span><b>البطولات</b><small>أبطال أوروبا وأفريقيا · كأس محلي · سوبر</small>';
      b.addEventListener('click', function (e) { if (e && e.preventDefault) e.preventDefault(); openComp(); });
      grid.appendChild(b);
    }
    var cupBar = document.querySelector('#scr-cup .topbar .row');
    if (cupBar && !document.getElementById('cupComp')) {
      var cb = document.createElement('button');
      cb.type = 'button'; cb.id = 'cupComp'; cb.className = 'btn ghost sm';
      cb.textContent = 'البطولات';
      cb.addEventListener('click', function (e) { if (e && e.preventDefault) e.preventDefault(); openComp(); });
      cupBar.insertBefore(cb, cupBar.firstChild);
    }
    /* شاشة المدرب: الشريط بيتحط لوحده مع كل رسم */
    var coMain = $('coMain');
    if (coMain && window.MutationObserver) {
      new MutationObserver(function () { try { injectCoachStrip(); } catch (e) {} }).observe(coMain, { childList: true });
    }
    if (coMain) coMain.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-cp-play]')) { e.preventDefault(); coachCupPlay(); return; }
      if (t.closest('[data-cp-sim]')) { e.preventDefault(); coachCupSim(); return; }
      if (t.closest('[data-cp-open]')) {
        e.preventDefault();
        var s = (window.MNCOACH && MNCOACH.state) || null;
        if (s) coachSync(s);
        S = loadStore();
        if (S.coach && S.coach.cup) {
          var keep = S.cup; S.cup = S.coach.cup;
          view = 'bracket'; render(); show('comp'); document.body.classList.add('pes-menu');
          S.cup = keep;
        }
      }
    });
  })();

  try {
    window.COMPETITIONS = {
      open: openComp,
      store: function () { return S; },
      _buildCont: buildCont, _buildDom: buildDom, _buildSuper: buildSuper,
      _coachSync: coachSync, _coachTable: coachTable,
      reset: function () { S = blank(); saveStore(); }
    };
  } catch (e) {}
})();

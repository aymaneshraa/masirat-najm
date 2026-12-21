/* مسيرة نجم V126 — قائمة إيقاف عريضة بأسلوب مركز المباراة
   مبنية على V125. طبقة عرض فقط: لا تغيّر حالة اللعب أو التبديلات أو الكاميرا.
   تحافظ على عناصر التحكم الأصلية IDs حتى تظل كل المعالجات الحالية فعالة.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function en() {
    try { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); }
    catch (e) { return false; }
  }
  function T(ar, english) { return en() ? english : ar; }
  var CSS = [
    '#pause.v126ready{background:radial-gradient(ellipse at 50% 12%,rgba(43,62,66,.58),rgba(4,8,12,.92) 58%,rgba(2,4,8,.96))!important;',
    'backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);padding:9px!important}',
    '#pause.v126ready .pcard{width:min(960px,96vw)!important;max-width:960px!important;max-height:92vh!important;',
    'padding:13px 15px!important;box-sizing:border-box!important;display:grid!important;',
    'grid-template-columns:minmax(0,1.12fr) minmax(245px,.82fr);',
    'grid-template-rows:auto 42px 42px minmax(78px,1fr) 36px;',
    'grid-template-areas:"hero hero" "side statsbtn" "cam resume" "summary subs" "summary quit";',
    'align-items:stretch;gap:8px 12px;border-radius:19px!important;',
    'border:1px solid rgba(218,190,112,.32);',
    'background:linear-gradient(145deg,rgba(23,31,37,.98),rgba(9,14,20,.985) 62%,rgba(7,11,16,.99))!important;',
    'box-shadow:0 24px 70px rgba(0,0,0,.66),inset 0 1px 0 rgba(255,255,255,.08)!important;',
    'overflow:auto!important;scrollbar-width:thin;scrollbar-color:rgba(218,190,112,.35) transparent}',
    '#pause.v126ready .pcard>.ttl{display:none!important}',
    '#pause.v126ready #v126Hero{grid-area:hero;grid-column:1/-1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);',
    'grid-template-rows:auto auto;align-items:center;gap:5px 12px;padding:9px 12px 11px;border-radius:13px;',
    'background:linear-gradient(105deg,rgba(255,255,255,.055),rgba(255,255,255,.018));',
    'box-shadow:inset 0 0 0 1px rgba(255,255,255,.075);direction:ltr}',
    '#pause.v126ready .v126-kicker{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;',
    'font:800 10px/1.2 Changa,system-ui,sans-serif;letter-spacing:.13em;color:#C8B77F;text-transform:uppercase;direction:rtl}',
    '#pause.v126ready .v126-live{display:inline-flex;align-items:center;gap:6px;color:#9ABDB0;letter-spacing:.04em}',
    '#pause.v126ready .v126-live i{width:7px;height:7px;border-radius:50%;background:#8FCA9B;box-shadow:0 0 9px rgba(143,202,155,.7)}',
    '#pause.v126ready .v126-side{display:flex;align-items:center;gap:8px;min-width:0;color:#F3F5F6}',
    '#pause.v126ready .v126-side.away{flex-direction:row-reverse;text-align:right}',
    '#pause.v126ready .v126-crest{width:34px;height:34px;display:grid;place-items:center;flex:none;border-radius:10px;',
    'background:linear-gradient(145deg,rgba(255,255,255,.15),rgba(255,255,255,.035));',
    'box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);font:900 11px Changa,sans-serif;color:#F3D67A}',
    '#pause.v126ready .v126-teamname{font:900 13px/1.25 Changa,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#pause.v126ready .v126-teamlabel{font:700 9px/1.3 Changa,system-ui,sans-serif;color:#8E9AA5;letter-spacing:.08em}',
    '#pause.v126ready .v126-score{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:102px;padding:0 8px}',
    '#pause.v126ready .v126-scoreline{font:900 25px/1 Changa,system-ui,sans-serif;color:#fff;letter-spacing:.06em;font-variant-numeric:tabular-nums}',
    '#pause.v126ready .v126-clock{margin-top:4px;font:800 10px/1.2 Changa,system-ui,sans-serif;color:#E8C96E;direction:ltr}',
    '#pause.v126ready #v121side{grid-area:side!important;min-width:0;min-height:40px;margin:0!important;padding:5px 8px;',
    'border-radius:11px;background:rgba(255,255,255,.045);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);gap:7px!important}',
    '#pause.v126ready #v121cam{grid-area:cam!important;min-width:0;min-height:40px;margin:0!important;padding:5px 8px;',
    'border-radius:11px;background:rgba(255,255,255,.045);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);gap:6px!important}',
    '#pause.v126ready #v121side .lb,#pause.v126ready #v121cam .lb{font:800 10px Changa,system-ui,sans-serif!important;color:#B4C0C8!important}',
    '#pause.v126ready #v121side .sw,#pause.v126ready #v121cam .sw{gap:4px!important;flex-wrap:nowrap!important;min-width:0}',
    '#pause.v126ready #v121side button,#pause.v126ready #v121cam button{min-height:27px;padding:4px 8px!important;border-radius:8px!important;',
    'font:800 10px Changa,system-ui,sans-serif!important;background:rgba(255,255,255,.07)!important;',
    'color:#E7EDF0!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.09)!important}',
    '#pause.v126ready #v121side button.on,#pause.v126ready #v121cam button.on{background:linear-gradient(180deg,#F1D98B,#C79A38)!important;',
    'color:#16140E!important;box-shadow:none!important}',
    '#pause.v126ready #v126Summary{grid-area:summary;min-width:0;display:flex;flex-direction:column;gap:8px;padding:10px 11px;',
    'border-radius:13px;background:linear-gradient(140deg,rgba(20,39,43,.78),rgba(255,255,255,.025));',
    'box-shadow:inset 0 0 0 1px rgba(141,190,170,.18)}',
    '#pause.v126ready .v126-summaryhead{display:flex;align-items:center;justify-content:space-between;gap:8px;',
    'font:900 11px Changa,system-ui,sans-serif;color:#DCE9E4}',
    '#pause.v126ready .v126-summaryhead small{font:800 9px Changa,system-ui,sans-serif;color:#92A69F}',
    '#pause.v126ready .v126-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;flex:1}',
    '#pause.v126ready .v126-metric{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;padding:7px 8px;',
    'border-radius:9px;background:rgba(0,0,0,.18);box-shadow:inset 0 0 0 1px rgba(255,255,255,.045)}',
    '#pause.v126ready .v126-metric b{font:900 17px/1.1 Changa,system-ui,sans-serif;color:#F4D77D;font-variant-numeric:tabular-nums}',
    '#pause.v126ready .v126-metric span{font:700 9px Changa,system-ui,sans-serif;color:#9EAFAB}',
    '#pause.v126ready #paRes{grid-area:resume!important;min-height:42px!important;width:100%!important;margin:0!important;',
    'border:0!important;border-radius:11px!important;background:linear-gradient(110deg,#F3DE9A,#C89B3E)!important;',
    'color:#16130B!important;font:900 13px Changa,system-ui,sans-serif!important;',
    'box-shadow:0 7px 18px rgba(191,145,48,.2),inset 0 1px 0 rgba(255,255,255,.5)!important}',
    '#pause.v126ready #paRes:before{content:"▶";font-size:10px;margin-inline-end:9px}',
    '#pause.v126ready #v125StatsBtn{grid-area:statsbtn!important;min-height:42px!important;width:100%!important;margin:0!important;',
    'border-radius:11px!important;border:1px solid rgba(209,190,127,.4)!important;',
    'background:linear-gradient(110deg,rgba(198,164,87,.17),rgba(255,255,255,.045))!important;',
    'color:#F3E5B7!important;font:900 12px Changa,system-ui,sans-serif!important}',
    '#pause.v126ready #v125StatsBtn:before{content:"▤";font-size:16px;margin-inline-end:9px;color:#E8C96E}',
    '#pause.v126ready #paSubs{grid-area:subs!important;min-height:42px!important;width:100%!important;margin:0!important;',
    'border-radius:11px!important;border:1px solid rgba(255,255,255,.1)!important;',
    'background:rgba(255,255,255,.07)!important;color:#E7EDF0!important;font:800 12px Changa,system-ui,sans-serif!important}',
    '#pause.v126ready #paSubs:before{content:"⇄";font-size:17px;margin-inline-end:9px;color:#B7C9C0}',
    '#pause.v126ready #paQuit{grid-area:quit!important;min-height:34px!important;width:100%!important;margin:0!important;',
    'border-radius:9px!important;border:1px solid rgba(213,112,105,.18)!important;',
    'background:rgba(117,39,39,.17)!important;color:#DCA5A0!important;font:700 10px Changa,system-ui,sans-serif!important}',
    '#pause.v126ready #paQuit:before{content:"↩";margin-inline-end:7px}',
    '#pause.v126ready #subPanel{grid-column:1/-1!important;grid-row:6!important;min-width:0}',
    '#pause.v126ready #helpP{display:none!important}',
    '#pause.v126ready button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#pause.v126ready.v125stats .pcard{display:flex!important;width:min(900px,96vw)!important;max-width:96vw!important;',
    'max-height:94vh!important;overflow:auto!important}',
    '#pause.v126ready.v121subs .pcard{display:block!important;width:min(960px,96vw)!important;max-width:96vw!important;',
    'max-height:94vh!important;overflow:auto!important}',
    '@media(max-width:650px){#pause.v126ready .pcard{width:97vw!important;padding:9px!important;gap:6px 7px!important;',
    'grid-template-columns:minmax(0,1fr) minmax(190px,.88fr);grid-template-rows:auto 40px 40px minmax(68px,1fr) 32px}}',
    '@media(max-height:430px){#pause.v126ready .pcard{max-height:91vh!important;padding:7px 9px!important;gap:5px 8px!important;',
    'grid-template-rows:auto 36px 36px minmax(60px,1fr) 30px}#pause.v126ready #v126Hero{padding:6px 9px}',
    '#pause.v126ready .v126-crest{width:28px;height:28px}#pause.v126ready .v126-scoreline{font-size:21px}',
    '#pause.v126ready .v126-metric{padding:4px 6px}#pause.v126ready .v126-metric b{font-size:14px}}',
    '@media(max-width:440px){#pause.v126ready .pcard{grid-template-columns:minmax(0,1fr) minmax(165px,.9fr)}',
    '#pause.v126ready #v121side .lb,#pause.v126ready #v121cam .lb{font-size:9px!important}',
    '#pause.v126ready #v121side button,#pause.v126ready #v121cam button{padding:3px 5px!important;font-size:9px!important}',
    '#pause.v126ready .v126-teamname{font-size:11px}#pause.v126ready .v126-score{min-width:78px}}'
  ].join('\n');

  function injectCSS() {
    if ($('v126PauseCSS')) return;
    var s = document.createElement('style');
    s.id = 'v126PauseCSS';
    s.appendChild(document.createTextNode(CSS));
    document.head.appendChild(s);
  }

  function ensureHero(card) {
    var hero = $('v126Hero');
    if (hero) return hero;
    hero = el('section', '', null);
    hero.id = 'v126Hero';
    var kicker = el('div', 'v126-kicker');
    kicker.appendChild(el('span', '', T('مركز المباراة  /  إيقاف مؤقت', 'MATCH CENTRE  /  PAUSED')));
    var live = el('span', 'v126-live');
    live.appendChild(el('i', '', ''));
    live.appendChild(el('span', '', T('مباشر', 'LIVE')));
    kicker.appendChild(live);
    hero.appendChild(kicker);
    var home = el('div', 'v126-side home');
    home.appendChild(el('i', 'v126-crest', 'H'));
    var htxt = el('div', '');
    htxt.appendChild(el('div', 'v126-teamlabel', T('صاحب الأرض', 'HOME')));
    htxt.appendChild(el('div', 'v126-teamname', '—'));
    home.appendChild(htxt);
    var score = el('div', 'v126-score');
    score.appendChild(el('b', 'v126-scoreline', '0 - 0'));
    score.appendChild(el('span', 'v126-clock', '—'));
    var away = el('div', 'v126-side away');
    away.appendChild(el('i', 'v126-crest', 'A'));
    var atxt = el('div', '');
    atxt.appendChild(el('div', 'v126-teamlabel', T('الضيف', 'AWAY')));
    atxt.appendChild(el('div', 'v126-teamname', '—'));
    away.appendChild(atxt);
    hero.appendChild(home); hero.appendChild(score); hero.appendChild(away);
    card.insertBefore(hero, card.firstChild);
    return hero;
  }

  function ensureSummary(card) {
    var box = $('v126Summary');
    if (box) return box;
    box = el('section', '', null); box.id = 'v126Summary';
    var head = el('div', 'v126-summaryhead');
    head.appendChild(el('b', '', T('لمحة سريعة', 'QUICK SNAPSHOT')));
    head.appendChild(el('small', '', T('أرقام اللقاء الحالية', 'LIVE MATCH DATA')));
    box.appendChild(head);
    var grid = el('div', 'v126-metrics');
    [['pos','الاستحواذ','Possession'],['shots','التسديدات','Shots'],['sot','على المرمى','On target'],['minute','الدقيقة','Minute']].forEach(function (item) {
      var m = el('div', 'v126-metric');
      m.appendChild(el('b', 'v126-value-' + item[0], '—'));
      m.appendChild(el('span', '', T(item[1], item[2])));
      grid.appendChild(m);
    });
    box.appendChild(grid);
    card.appendChild(box);
    return box;
  }

  function update() {
    try {
      var p = $('pause'), a = (typeof App !== 'undefined' && App) ? App : null, m = a && a.match;
      if (!p || !m || !p.classList.contains('on')) return;
      var card = p.querySelector(':scope > .pcard');
      if (!card) return;
      var hero = ensureHero(card);
      ensureSummary(card);
      var t0 = m.t && m.t[0] || {}, t1 = m.t && m.t[1] || {};
      var name0 = String(t0.short || t0.name || 'HOME').slice(0,28);
      var name1 = String(t1.short || t1.name || 'AWAY').slice(0,28);
      var score = Array.isArray(m.score) ? m.score : [0,0];
      var clock = '';
      try { clock = typeof m.clock === 'function' ? String(m.clock()) : ''; } catch (e) {}
      if (!clock) {
        try { clock = (typeof m.minute === 'function' ? m.minute() : Math.floor(Number(m.time)||0)) + "'"; } catch (e) { clock = '—'; }
      }
      hero.querySelector('.home .v126-teamname').textContent = name0;
      hero.querySelector('.away .v126-teamname').textContent = name1;
      hero.querySelector('.v126-scoreline').textContent = (Number(score[0])||0) + ' - ' + (Number(score[1])||0);
      hero.querySelector('.v126-clock').textContent = clock;
      var stats = null;
      try { if (window.__MNMatchAnalysis && typeof window.__MNMatchAnalysis.collect === 'function') stats = window.__MNMatchAnalysis.collect(m); } catch (e) {}
      var box = $('v126Summary');
      if (box) {
        var teams = stats && stats.teams || [];
        var poss = teams[0] && teams[0].possession != null ? teams[0].possession + '%' : '—';
        var shots = teams.length ? (teams[0].shots + ' - ' + teams[1].shots) : '—';
        var sot = teams.length ? (teams[0].onTarget + ' - ' + teams[1].onTarget) : '—';
        box.querySelector('.v126-value-pos').textContent = poss;
        box.querySelector('.v126-value-shots').textContent = shots;
        box.querySelector('.v126-value-sot').textContent = sot;
        box.querySelector('.v126-value-minute').textContent = clock;
      }
      p.classList.add('v126ready');
    } catch (e) {}
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    var p = $('pause');
    if (p && !p.__v126Bound) {
      p.__v126Bound = 1;
      p.addEventListener('click', function () { setTimeout(update, 0); setTimeout(update, 120); });
    }
    update();
    try { if (!window.__v126PauseTimer) window.__v126PauseTimer = setInterval(update, 400); } catch (e) {}
  }

  window.__MNPausePremium = { update: update, boot: boot };
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(update, 500); });
})();

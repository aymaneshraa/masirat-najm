/* مسيرة نجم V125 — لوحة تحليل المباراة
   ---------------------------------------------------------------------------
   لوحة اختيارية داخل قائمة الإيقاف تعرض بيانات المحرك الموجودة بالفعل:
   الاستحواذ، التسديدات، التسديدات على المرمى، التمريرات، الافتكاكات، الأخطاء
   والبطاقات، مع أبرز ثلاثة لاعبين من كل فريق.

   حدود التغيير:
   - لا يغيّر نتيجة المباراة أو احتمالات اللعب أو حركة اللاعبين.
   - لا يكتب إلى بيانات اللاعبين أو الإحصائيات؛ قراءة فقط.
   - لا يغيّر نظام الهيكل/اليد (V109) أو مسارات أوضاع المباريات (V124).
   - واجهة عربية/إنجليزية وتعمل داخل كارت الإيقاف الموجود.
*/
(function () {
  'use strict';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function finite(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function safeText(v) { return String(v == null ? '' : v).slice(0, 48); }
  function en() {
    try { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); } catch (e) { return false; }
  }
  function T(ar, english) { return en() ? english : ar; }

  function teamPlayers(team) {
    var a = team && Array.isArray(team.pl) ? team.pl.slice() : [];
    var b = team && Array.isArray(team.off) ? team.off.slice() : [];
    return a.concat(b);
  }

  function sum(players, key) {
    var total = 0;
    for (var i = 0; i < players.length; i++) {
      var st = players[i] && players[i].stats;
      if (st) total += Math.max(0, finite(st[key]));
    }
    return total;
  }

  function rateOf(match, p) {
    try {
      if (match && typeof match.liveR === 'function') return finite(match.liveR(p));
    } catch (e) {}
    var s = (p && p.stats) || {};
    return 6 + finite(s.g) * 1.1 + finite(s.a) * .7 + finite(s.pc) * .05 +
      finite(s.tk) * .25 + finite(s.sot) * .2 - finite(s.pf) * .1 -
      finite(s.lost) * .06 - finite(s.yc) * .3;
  }

  function collect(match) {
    if (!match || !Array.isArray(match.t) || !match.t[0] || !match.t[1]) return null;
    var players = [teamPlayers(match.t[0]), teamPlayers(match.t[1])];
    var poss = Array.isArray(match.possF) ? [finite(match.possF[0]), finite(match.possF[1])] : [0, 0];
    var possTotal = Math.max(0, poss[0]) + Math.max(0, poss[1]);
    var shots = Array.isArray(match.shotsT) ? [finite(match.shotsT[0]), finite(match.shotsT[1])] : [0, 0];
    var teams = [];

    for (var ti = 0; ti < 2; ti++) {
      var ps = players[ti];
      var attempted = sum(ps, 'p');
      var completed = Math.min(attempted, sum(ps, 'pc'));
      var sot = sum(ps, 'sot');
      var perf = [];
      for (var pi = 0; pi < ps.length; pi++) {
        var p = ps[pi], st = p && p.stats;
        if (!p || !st) continue;
        var involvement = finite(st.g) + finite(st.a) + finite(st.sh) + finite(st.p) + finite(st.tk) + finite(st.lost);
        if (!involvement) continue;
        perf.push({
          name: safeText(p.name || (en() ? 'Player' : 'لاعب')),
          num: Math.max(0, finite(p.num)),
          role: safeText(p.role || ''),
          rating: rateOf(match, p),
          goals: Math.max(0, finite(st.g)),
          assists: Math.max(0, finite(st.a)),
          tackles: Math.max(0, finite(st.tk)),
          passes: Math.max(0, finite(st.pc))
        });
      }
      perf.sort(function (a, b) {
        return b.rating - a.rating || b.goals - a.goals || b.assists - a.assists || b.tackles - a.tackles;
      });
      teams.push({
        name: safeText(match.t[ti].name || match.t[ti].short || (ti ? 'Away' : 'Home')),
        short: safeText(match.t[ti].short || match.t[ti].name || (ti ? 'Away' : 'Home')),
        kit: safeText((match.t[ti].kit && match.t[ti].kit[0]) || (match.t[ti].kitArr && match.t[ti].kitArr[0]) || '#8B93A3'),
        possession: possTotal > 0 ? Math.round(Math.max(0, poss[ti]) / possTotal * 100) : null,
        shots: Math.max(0, shots[ti]),
        onTarget: sot,
        passes: attempted,
        completed: completed,
        accuracy: attempted > 0 ? Math.round(completed / attempted * 100) : null,
        tackles: sum(ps, 'tk'),
        fouls: sum(ps, 'fl'),
        yellow: sum(ps, 'yc'),
        red: sum(ps, 'rc'),
        goals: sum(ps, 'g'),
        leaders: perf.slice(0, 3)
      });
    }

    var clock = '';
    try { clock = typeof match.clock === 'function' ? String(match.clock()) : ''; } catch (e) {}
    if (!clock) {
      try { clock = (typeof match.minute === 'function' ? match.minute() : Math.floor(finite(match.time))) + "'"; } catch (e) {}
    }
    return {
      teams: teams,
      score: Array.isArray(match.score) ? [finite(match.score[0]), finite(match.score[1])] : [0, 0],
      clock: safeText(clock),
      half: Math.max(1, finite(match.half) || 1)
    };
  }

  function element(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function metricRow(label, value) {
    var row = element('div', 'v125-metric');
    row.appendChild(element('span', 'v125-label', label));
    row.appendChild(element('b', 'v125-val', value));
    return row;
  }

  function teamStats(team) {
    var box = element('div', 'v125-statlist');
    var data = [
      [T('الاستحواذ', 'Possession'), team.possession == null ? '—' : team.possession + '%'],
      [T('التسديدات', 'Shots'), team.shots],
      [T('على المرمى', 'On target'), team.onTarget],
      [T('التمريرات الصحيحة', 'Completed passes'), team.completed + ' / ' + team.passes],
      [T('دقة التمرير', 'Pass accuracy'), team.accuracy == null ? '—' : team.accuracy + '%'],
      [T('الافتكاكات', 'Tackles'), team.tackles],
      [T('الأخطاء', 'Fouls'), team.fouls],
      [T('بطاقات صفراء / حمراء', 'Yellow / red cards'), team.yellow + ' / ' + team.red]
    ];
    for (var i = 0; i < data.length; i++) box.appendChild(metricRow(data[i][0], String(data[i][1])));
    return box;
  }

  function leaders(team) {
    var box = element('div', 'v125-leaders');
    if (!team.leaders.length) {
      box.appendChild(element('div', 'v125-empty', T('لا توجد مساهمات مسجلة بعد', 'No player contributions recorded yet')));
      return box;
    }
    for (var i = 0; i < team.leaders.length; i++) {
      var p = team.leaders[i];
      var row = element('div', 'v125-player');
      row.appendChild(element('span', 'v125-rank', String(i + 1)));
      var details = element('span', 'v125-pname');
      details.appendChild(element('b', '', (p.num ? '#' + p.num + ' ' : '') + p.name));
      details.appendChild(element('small', '', T('أهداف ', 'G ') + p.goals + ' · ' + T('أسيست ', 'A ') + p.assists + ' · ' + T('افتكاك ', 'Tkl ') + p.tackles));
      row.appendChild(details);
      row.appendChild(element('b', 'v125-rating', p.rating.toFixed(1)));
      box.appendChild(row);
    }
    return box;
  }

  var CSS = [
    '#pause.v125stats .pcard{width:min(820px,96vw)!important;max-width:96vw!important;max-height:94vh!important;padding:10px 12px!important;}',
    '#pause.v125stats .pcard>*:not(#v125StatsPanel):not(#v126Hero){display:none!important}',
    '#v125StatsPanel{display:none;flex-direction:column;gap:8px;width:100%;min-height:0;color:#EEF2FF;font-family:Changa,system-ui,sans-serif;direction:rtl;}',
    '#pause.v125stats #v125StatsPanel{display:flex!important}',
    '#v125StatsPanel .v125-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;}',
    '#v125StatsPanel .v125-head b{font-size:15px;font-weight:900;color:#F4BD32}',
    '#v125StatsPanel button{border:0;border-radius:9px;padding:6px 13px;background:rgba(255,255,255,.09);color:#EEF2FF;font:800 12px Changa,system-ui,sans-serif;min-height:32px;touch-action:manipulation}',
    '#v125StatsPanel .v125-score{display:flex;align-items:center;justify-content:center;gap:10px;direction:ltr;padding:4px 0;border-top:1px solid rgba(255,255,255,.09);border-bottom:1px solid rgba(255,255,255,.09);}',
    '#v125StatsPanel .v125-score b{font-size:23px;font-weight:900;font-variant-numeric:tabular-nums;color:#fff}',
    '#v125StatsPanel .v125-score span{font-size:11px;font-weight:800;color:#AEB7C8;max-width:30%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#v125StatsPanel .v125-clock{font-size:11px;color:#F4BD32;font-weight:900;direction:ltr}',
    '#v125StatsPanel .v125-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-height:0;overflow:auto;}',
    '#v125StatsPanel .v125-team{min-width:0;border-radius:10px;background:rgba(255,255,255,.035);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);padding:8px;}',
    '#v125StatsPanel .v125-teamhead{display:flex;align-items:center;gap:7px;margin-bottom:6px;font-size:12px;font-weight:900;}',
    '#v125StatsPanel .v125-dot{width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.16);flex:none}',
    '#v125StatsPanel .v125-statlist{display:flex;flex-direction:column;gap:4px}',
    '#v125StatsPanel .v125-metric{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;align-items:center;min-height:22px;border-bottom:1px solid rgba(255,255,255,.055);}',
    '#v125StatsPanel .v125-val{font-size:11px;font-weight:900;color:#F5F7FB;font-variant-numeric:tabular-nums;text-align:end;direction:ltr}',
    '#v125StatsPanel .v125-label{font-size:10px;font-weight:700;color:#AEB7C8;text-align:start;}',
    '#v125StatsPanel .v125-perform{margin-top:7px;padding-top:6px;border-top:1px solid rgba(255,255,255,.09)}',
    '#v125StatsPanel .v125-perform h4{font-size:11px;margin:0 0 4px;color:#F4BD32}',
    '#v125StatsPanel .v125-leaders{display:flex;flex-direction:column;gap:4px}',
    '#v125StatsPanel .v125-player{display:flex;align-items:center;gap:6px;min-width:0;padding:3px 4px;border-radius:6px;background:rgba(0,0,0,.16)}',
    '#v125StatsPanel .v125-rank{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;flex:none;background:rgba(244,189,50,.15);color:#F4BD32;font-size:10px;font-weight:900}',
    '#v125StatsPanel .v125-pname{display:flex;flex:1;min-width:0;flex-direction:column;}',
    '#v125StatsPanel .v125-pname b{font-size:10.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#EEF2FF}',
    '#v125StatsPanel .v125-pname small{font-size:9px;color:#9AA4B6;white-space:nowrap;}',
    '#v125StatsPanel .v125-rating{font-size:11px;color:#F4BD32;direction:ltr;font-variant-numeric:tabular-nums}',
    '#v125StatsPanel .v125-empty{font-size:10px;color:#8C96A8;text-align:center;padding:8px 2px}',
    '@media(max-height:430px){#pause.v125stats .pcard{max-height:92vh!important}#v125StatsPanel .v125-columns{max-height:calc(90vh - 110px)}#v125StatsPanel .v125-team{padding:5px}#v125StatsPanel .v125-statlist{gap:2px}#v125StatsPanel .v125-metric{min-height:19px}}',
    '@media(max-width:520px){#v125StatsPanel .v125-columns{gap:6px}#v125StatsPanel .v125-team{padding:5px}#v125StatsPanel .v125-metric{grid-template-columns:26px minmax(60px,1fr) 26px;gap:2px}#v125StatsPanel .v125-label{font-size:9px}}'
  ].join('\n');

  function injectCSS() {
    if ($('v125MatchAnalysisCSS')) return;
    var st = document.createElement('style');
    st.id = 'v125MatchAnalysisCSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  function findCard() {
    var p = $('pause');
    if (!p) return null;
    return p.querySelector(':scope > .pcard') || p.querySelector('.pcard') || null;
  }

  function createPanel(card) {
    var panel = $('v125StatsPanel');
    if (panel && panel.parentNode !== card) panel.parentNode.removeChild(panel);
    if (panel) return panel;
    panel = element('section', '', null);
    panel.id = 'v125StatsPanel';
    var head = element('div', 'v125-head');
    head.appendChild(element('b', '', T('تحليل المباراة', 'Match analysis')));
    var back = element('button', '', T('رجوع للقائمة', 'Back to menu'));
    back.type = 'button'; back.setAttribute('data-v125-back', '1');
    head.appendChild(back);
    panel.appendChild(head);
    /* V138: no repeated team names/score here; the top pause hero is the single scoreboard. */
    var cols = element('div', 'v125-columns');
    for (var i = 0; i < 2; i++) {
      var team = element('section', 'v125-team');
      var th = element('div', 'v125-teamhead');
      th.appendChild(element('i', 'v125-dot'));
      th.appendChild(element('b', 'v125-team-name', '—'));
      team.appendChild(th);
      team.appendChild(element('div', 'v125-stat-host'));
      var perf = element('div', 'v125-perform');
      perf.appendChild(element('h4', '', T('أبرز اللاعبين', 'Top performers')));
      perf.appendChild(element('div', 'v125-leader-host'));
      team.appendChild(perf);
      cols.appendChild(team);
    }
    panel.appendChild(cols);
    card.appendChild(panel);
    return panel;
  }

  function render() {
    var a = (typeof App !== 'undefined' && App) ? App : null;
    var match = a && a.match;
    var card = findCard();
    if (!match || !card) return false;
    var data = collect(match);
    if (!data) return false;
    var panel = createPanel(card);
    var q = function (sel) { return panel.querySelector(sel); };
    /* V138: the duplicate score strip was removed; team identity remains on each stats column. */
    var sections = panel.querySelectorAll('.v125-team');
    for (var i = 0; i < 2; i++) {
      var t = data.teams[i], s = sections[i];
      s.querySelector('.v125-dot').style.background = t.kit;
      s.querySelector('.v125-team-name').textContent = T(i === 0 ? 'إحصائيات صاحب الأرض' : 'إحصائيات الضيف', i === 0 ? 'HOME TEAM STATS' : 'AWAY TEAM STATS');
      var host = s.querySelector('.v125-stat-host');
      host.innerHTML = '';
      host.appendChild(teamStats(t));
      var lead = s.querySelector('.v125-leader-host');
      lead.innerHTML = '';
      lead.appendChild(leaders(t));
    }
    return true;
  }

  function ensureButton() {
    var card = findCard();
    if (!card || $('v125StatsBtn')) return;
    var anchor = $('paRes');
    var b = element('button', 'btn ghost', T('إحصائيات المباراة', 'Match statistics'));
    b.id = 'v125StatsBtn'; b.type = 'button'; b.setAttribute('data-v125-open', '1');
    if (anchor && anchor.parentNode === card) card.insertBefore(b, anchor);
    else card.appendChild(b);
  }

  function sync() {
    try {
      var p = $('pause'), a = (typeof App !== 'undefined' && App) ? App : null;
      if (!p) return;
      if ((!p.classList.contains('on') || !a || !a.match || !a.match.paused) && p.classList.contains('v125stats')) {
        p.classList.remove('v125stats');
      }
      if (p.classList.contains('v125stats')) render();
    } catch (e) {}
  }

  function onPauseClick(e) {
    var open = e.target && e.target.closest ? e.target.closest('[data-v125-open]') : null;
    if (open) {
      e.preventDefault();
      var p = $('pause');
      if (!p || !p.classList.contains('on')) return;
      if (p.classList.contains('v121subs')) p.classList.remove('v121subs');
      if (!render()) return;
      p.classList.add('v125stats');
      return;
    }
    var back = e.target && e.target.closest ? e.target.closest('[data-v125-back]') : null;
    if (back) {
      e.preventDefault();
      var pp = $('pause');
      if (pp) pp.classList.remove('v125stats');
    }
  }

  function boot() {
    try { injectCSS(); ensureButton(); } catch (e) {}
    var p = $('pause');
    if (p && !p.__v125Bound) { p.__v125Bound = 1; p.addEventListener('click', onPauseClick); }
    try { if (!window.__v125StatsTimer) window.__v125StatsTimer = setInterval(function () { ensureButton(); sync(); }, 500); } catch (e) {}
  }

  window.__MNMatchAnalysis = { collect: collect, render: render, boot: boot };
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', boot);
})();

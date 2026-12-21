/* مسيرة نجم V138 — إزالة شريط النتيجة المكرر من تفاصيل إحصائيات الفريق
   + ضبط كثافة قوائم الإيقاف وإدارة الفريق للشاشات الضيقة/التكبير العالي.
   الشريط العلوي V126 هو المكان الوحيد لاسمَي الفريقين والنتيجة.
   لا تغيير في منطق المباراة أو التكتيكات أو التبديلات أو الهيكل/اليد.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  var CSS = [
    /* Remove the lower analysis score strip only; keep each team's stats heading and figures. */
    '#pause.v137pause #v125StatsPanel>.v125-score{display:none!important}',

    /* Slightly denser pause card; keep all primary actions comfortably tappable. */
    '#pause.v138compact:not(.v134management) .pcard{width:min(690px,94vw)!important;max-width:94vw!important;',
    'max-height:90vh!important;padding:7px!important;gap:5px!important;overflow:auto!important;overscroll-behavior:contain!important;',
    'grid-template-rows:auto 35px 35px minmax(44px,1fr) 31px!important}',
    '#pause.v138compact:not(.v134management) #v126Hero{padding:6px 9px 7px!important;gap:3px 8px!important;border-radius:10px!important}',
    '#pause.v138compact:not(.v134management) .v126-kicker{font-size:8px!important;letter-spacing:.08em!important}',
    '#pause.v138compact:not(.v134management) .v126-crest{width:27px!important;height:27px!important;border-radius:8px!important}',
    '#pause.v138compact:not(.v134management) .v126-teamname{font-size:10.5px!important;line-height:1.2!important}',
    '#pause.v138compact:not(.v134management) .v126-teamlabel{font-size:7.5px!important}',
    '#pause.v138compact:not(.v134management) .v126-score{min-width:76px!important;padding:0 5px!important}',
    '#pause.v138compact:not(.v134management) .v126-scoreline{font-size:20px!important}',
    '#pause.v138compact:not(.v134management) .v126-clock{font-size:8px!important;margin-top:2px!important}',
    '#pause.v138compact:not(.v134management) #paTeamManagement{min-height:35px!important;padding:4px 8px!important;font-size:10px!important;border-radius:8px!important}',
    '#pause.v138compact:not(.v134management) #v137SideSwitch,#pause.v138compact:not(.v134management) #paRes{min-height:35px!important;padding:4px 7px!important;font-size:10px!important;border-radius:8px!important}',
    '#pause.v138compact:not(.v134management) #paSettings,#pause.v138compact:not(.v134management) #paQuit{min-height:31px!important;padding:3px 7px!important;font-size:9px!important;border-radius:8px!important}',
    '#pause.v138compact:not(.v134management) #v126Summary{padding:7px 8px!important;gap:5px!important;border-radius:10px!important}',
    '#pause.v138compact:not(.v134management) #v126Summary .v126-summaryhead{font-size:9.5px!important;gap:5px!important}',
    '#pause.v138compact:not(.v134management) #v126Summary .v126-summaryhead small{font-size:7.5px!important}',
    '#pause.v138compact:not(.v134management) #v126Summary .v126-metrics{gap:5px!important}',
    '#pause.v138compact:not(.v134management) #v126Summary .v126-metric{padding:5px 6px!important;gap:2px!important;border-radius:7px!important}',
    '#pause.v138compact:not(.v134management) #v126Summary .v126-metric b{font-size:14px!important;line-height:1.05!important}',
    '#pause.v138compact:not(.v134management) #v126Summary .v126-metric span{font-size:8px!important;line-height:1.2!important}',

    /* Unified Team Management: compact dimensions with independent scrolling. */
    '#pause.v138compact.v134management .pcard{width:min(760px,95vw)!important;max-width:95vw!important;max-height:88vh!important;padding:7px!important;gap:5px!important}',
    '#pause.v138compact #v134TeamManagementPanel{max-height:85vh!important;gap:5px!important;min-height:0!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-head{gap:6px!important;padding-bottom:4px!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-title strong{font-size:13px!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-title small{font-size:7.5px!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-back{min-height:30px!important;padding:3px 8px!important;font-size:8.5px!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-tabs{gap:4px!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-tab{min-height:32px!important;padding:3px 4px!important;font-size:9px!important;border-radius:7px!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-tab .v134-tabicon{font-size:11px!important;margin-inline-end:3px!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-status{min-height:11px!important;font-size:7.5px!important;line-height:1.35!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-content{padding:5px!important;border-radius:8px!important;min-height:0!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-pane{min-height:0!important;overflow:auto!important;overscroll-behavior:contain!important}',

    /* Tactics tab. */
    '#pause.v138compact.v134management #v130TacticsPanel{gap:5px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-teams{gap:4px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-team{padding:5px 6px!important;border-radius:7px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-team b{font-size:9.5px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-team em{font-size:8px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-section{gap:3px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-label{font-size:8.5px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel select{min-height:31px!important;padding:4px 6px!important;font-size:9px!important;border-radius:7px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-desc{font-size:8px!important;line-height:1.4!important;min-height:11px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-modes{gap:4px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-mode{min-height:32px!important;padding:4px!important;font-size:9px!important;border-radius:7px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-mode small{font-size:7px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-note{padding:4px 6px!important;font-size:8px!important;line-height:1.4!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-apply,#pause.v138compact.v134management #v130TacticsPanel .v130-cancel{min-height:32px!important;padding:4px 8px!important;font-size:9px!important}',

    /* Player roles and substitutions. */
    '#pause.v138compact.v134management #v131RolesPanel{gap:5px!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-list{gap:4px!important;max-height:62vh!important;padding:1px!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-player{gap:4px!important;padding:4px 5px!important;border-radius:7px!important;grid-template-columns:minmax(0,1fr) minmax(104px,.82fr)!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-name{font-size:9px!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-position{font-size:7.5px!important}',
    '#pause.v138compact.v134management #v131RolesPanel select{min-height:29px!important;padding:3px 5px!important;font-size:8.5px!important;border-radius:6px!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-note{font-size:7.5px!important;line-height:1.35!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-apply,#pause.v138compact.v134management #v131RolesPanel .v131-cancel{min-height:31px!important;padding:3px 8px!important;font-size:8.5px!important}',
    '#pause.v138compact.v134management #subPanel .subhead{margin-bottom:4px!important}',
    '#pause.v138compact.v134management #subPanel .subhead .ttl{font-size:10.5px!important}',
    '#pause.v138compact.v134management #subPanel .subcols{gap:0 5px!important}',
    '#pause.v138compact.v134management #subPanel .subcol{margin-bottom:3px!important}',
    '#pause.v138compact.v134management #subPanel .subh{font-size:8px!important;margin:3px 0!important}',
    '#pause.v138compact.v134management #subPanel .v128-subrow{min-height:31px!important;padding:3px 5px!important;gap:4px!important;margin-bottom:2px!important;font-size:8.5px!important;border-radius:5px!important}',
    '#pause.v138compact.v134management #subPanel .v128-rowstate{font-size:7.5px!important}',
    '#pause.v138compact.v134management #subPanel .v128-pendingnote,#pause.v138compact.v134management #subPanel .v128-limitnote{padding:4px 6px!important;margin:2px 0 4px!important;font-size:8px!important}',

    /* High zoom / reduced CSS viewport: use a narrower, scroll-friendly layout. */
    '@media(max-width:900px),(max-height:540px){',
    '#pause.v138compact:not(.v134management) .pcard{width:96vw!important;max-width:96vw!important;max-height:92vh!important;padding:6px!important;gap:4px!important;grid-template-rows:auto 33px 33px minmax(42px,1fr) 30px!important}',
    '#pause.v138compact:not(.v134management) #paTeamManagement,#pause.v138compact:not(.v134management) #v137SideSwitch,#pause.v138compact:not(.v134management) #paRes{min-height:33px!important;font-size:9.5px!important}',
    '#pause.v138compact:not(.v134management) #paSettings,#pause.v138compact:not(.v134management) #paQuit{min-height:30px!important}',
    '#pause.v138compact.v134management .pcard{width:97vw!important;max-width:97vw!important;max-height:92vh!important;padding:6px!important}',
    '#pause.v138compact #v134TeamManagementPanel{max-height:89vh!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-content{padding:4px!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-list{max-height:60vh!important}',
    '#pause.v138compact.v134management #v130TacticsPanel select{min-height:30px!important}',
    '#pause.v138compact.v134management #v130TacticsPanel .v130-mode{min-height:31px!important}',
    '}',
    '@media(max-width:480px){',
    '#pause.v138compact:not(.v134management) #v126Hero{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)!important;gap:2px 4px!important;padding:5px 6px!important}',
    '#pause.v138compact:not(.v134management) .v126-crest{width:23px!important;height:23px!important}',
    '#pause.v138compact:not(.v134management) .v126-teamname{font-size:9px!important}',
    '#pause.v138compact:not(.v134management) .v126-teamlabel{font-size:7px!important}',
    '#pause.v138compact:not(.v134management) .v126-score{min-width:62px!important;padding:0 3px!important}',
    '#pause.v138compact:not(.v134management) .v126-scoreline{font-size:17px!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-player{grid-template-columns:minmax(0,1fr) minmax(96px,.82fr)!important}',
    '#pause.v138compact.v134management #subPanel .subcols{grid-template-columns:repeat(2,minmax(0,1fr))!important;}',
    '}',
    '@media(max-height:430px){',
    '#pause.v138compact:not(.v134management) .pcard{max-height:91vh!important;grid-template-rows:auto 31px 31px minmax(38px,1fr) 29px!important}',
    '#pause.v138compact:not(.v134management) #paTeamManagement,#pause.v138compact:not(.v134management) #v137SideSwitch,#pause.v138compact:not(.v134management) #paRes{min-height:31px!important}',
    '#pause.v138compact #v134TeamManagementPanel{max-height:88vh!important}',
    '#pause.v138compact #v134TeamManagementPanel .v134-tab{min-height:30px!important}',
    '#pause.v138compact.v134management #v131RolesPanel .v131-list{max-height:52vh!important}',
    '#pause.v138compact.v134management #subPanel .v128-subrow{min-height:29px!important}',
    '}'
  ].join('\n');

  function injectCSS() {
    if ($('v138PauseZoomCSS')) return;
    var s = document.createElement('style');
    s.id = 'v138PauseZoomCSS';
    s.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(s);
  }

  function removeDuplicateScoreStrip() {
    var panel = $('v125StatsPanel');
    if (!panel) return;
    var rows = panel.querySelectorAll('.v125-score');
    Array.prototype.forEach.call(rows, function (row) {
      if (row && row.parentNode) row.parentNode.removeChild(row);
    });
  }

  function boot() {
    try {
      injectCSS();
      var pause = $('pause');
      if (pause) pause.classList.add('v138compact');
      removeDuplicateScoreStrip();
    } catch (e) {}
  }

  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 260); });
  /* Catch the stats panel if a legacy view is recreated after this patch loads. */
  try {
    var root = $('pause');
    if (root && typeof MutationObserver !== 'undefined') {
      var observer = new MutationObserver(function () { removeDuplicateScoreStrip(); });
      observer.observe(root, { childList: true, subtree: true });
    }
  } catch (e) {}
  window.__V138Pause = { removeDuplicateScoreStrip: removeDuplicateScoreStrip, boot: boot };
})();

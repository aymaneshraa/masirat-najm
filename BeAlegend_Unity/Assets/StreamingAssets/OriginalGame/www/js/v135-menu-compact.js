/* مسيرة نجم V135 — Compact Menu Polish
   تنسيق أخف لقائمة الإيقاف وإدارة الفريق فقط.
   لا يغيّر وظائف الأزرار أو حالة المباراة أو بيانات التشكيل أو الهيكل.
*/
(function () {
  'use strict';
  var ID = 'v135CompactMenuCSS';
  var CSS = [
    /* Pause card: slightly narrower, tighter spacing, still touch friendly. */
    '#pause.v134ready button,#v134TeamManagementPanel button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#pause.v134ready .pcard{width:min(748px,95vw)!important;max-width:95vw!important;',
    'max-height:92vh!important;padding:9px!important;gap:6px!important;',
    'grid-template-rows:auto 36px 36px minmax(52px,1fr) 34px 32px!important;',
    'border-radius:16px!important}',
    '#pause.v134ready #paTeamManagement{min-height:34px!important;font-size:11px!important;border-radius:9px!important}',
    '#pause.v134ready #paTeamManagement:before{font-size:14px!important;margin-inline-end:7px!important}',
    '#pause.v134ready #paHelp{min-height:34px!important;font-size:10px!important}',
    '#pause.v134ready #paSettings,#pause.v134ready #paQuit{min-height:32px!important;font-size:9.5px!important}',
    '#pause.v134ready #paRes{min-height:36px!important;font-size:12px!important;border-radius:9px!important}',
    '#pause.v134ready #v125StatsBtn{min-height:36px!important;font-size:10.5px!important;border-radius:9px!important}',
    '#pause.v134ready #v121side,#pause.v134ready #v121cam{min-height:34px!important;padding:4px 6px!important;gap:5px!important}',
    '#pause.v134ready #v121side .lb,#pause.v134ready #v121cam .lb{font-size:9px!important}',
    '#pause.v134ready #v121side button,#pause.v134ready #v121cam button{min-height:25px!important;padding:3px 6px!important;font-size:9px!important;border-radius:7px!important}',

    /* Team-management shell. */
    '#pause.v134management .pcard{width:min(880px,95vw)!important;max-width:95vw!important;',
    'max-height:91vh!important;padding:9px!important;gap:7px!important;border-radius:15px!important}',
    '#v134TeamManagementPanel{max-height:88vh!important;gap:7px!important}',
    '#v134TeamManagementPanel .v134-head{gap:8px!important;padding-bottom:6px!important}',
    '#v134TeamManagementPanel .v134-title strong{font-size:15px!important;line-height:1.25!important}',
    '#v134TeamManagementPanel .v134-title small{font-size:8px!important;line-height:1.35!important}',
    '#v134TeamManagementPanel .v134-back{min-height:31px!important;padding:4px 10px!important;font-size:9px!important;border-radius:8px!important}',
    '#v134TeamManagementPanel .v134-tabs{gap:5px!important}',
    '#v134TeamManagementPanel .v134-tab{min-height:35px!important;padding:4px 5px!important;font-size:10px!important;border-radius:8px!important;line-height:1.2!important}',
    '#v134TeamManagementPanel .v134-tab .v134-tabicon{margin-inline-end:4px!important;font-size:12px!important}',
    '#v134TeamManagementPanel .v134-status{min-height:13px!important;font-size:8px!important;line-height:1.4!important}',
    '#v134TeamManagementPanel .v134-content{padding:7px!important;border-radius:10px!important}',
    '#v134TeamManagementPanel .v134-pane{scrollbar-width:thin;scrollbar-color:rgba(210,190,130,.25) transparent}',

    /* Tactics tab: smaller team cards, selectors and mode buttons. */
    '#pause.v134management #v130TacticsPanel{gap:7px!important}',
    '#pause.v134management #v130TacticsPanel .v130-teams{gap:6px!important}',
    '#pause.v134management #v130TacticsPanel .v130-team{padding:7px 8px!important;border-radius:9px!important}',
    '#pause.v134management #v130TacticsPanel .v130-team b{font-size:11px!important}',
    '#pause.v134management #v130TacticsPanel .v130-team em{font-size:9px!important;margin-top:2px!important}',
    '#pause.v134management #v130TacticsPanel .v130-section{gap:4px!important}',
    '#pause.v134management #v130TacticsPanel .v130-label{font-size:10px!important}',
    '#pause.v134management #v130TacticsPanel select{min-height:35px!important;padding:5px 8px!important;font-size:10.5px!important;border-radius:8px!important}',
    '#pause.v134management #v130TacticsPanel .v130-desc{font-size:9px!important;line-height:1.5!important;min-height:14px!important}',
    '#pause.v134management #v130TacticsPanel .v130-modes{gap:6px!important}',
    '#pause.v134management #v130TacticsPanel .v130-mode{min-height:36px!important;padding:5px!important;font-size:10px!important;border-radius:8px!important}',
    '#pause.v134management #v130TacticsPanel .v130-mode small{font-size:8px!important;margin-top:2px!important}',
    '#pause.v134management #v130TacticsPanel .v130-note{padding:6px 8px!important;font-size:9px!important;line-height:1.5!important;border-radius:8px!important}',
    '#pause.v134management #v130TacticsPanel .v130-actions{gap:6px!important}',
    '#pause.v134management #v130TacticsPanel .v130-apply,#pause.v134management #v130TacticsPanel .v130-cancel{min-height:35px!important;font-size:10px!important;border-radius:8px!important}',

    /* Player roles tab: denser rows while retaining readable names and tap targets. */
    '#pause.v134management #v131RolesPanel{gap:7px!important}',
    '#pause.v134management #v131RolesPanel .v131-list{gap:5px!important;max-height:67vh!important;padding:1px 1px 3px!important}',
    '#pause.v134management #v131RolesPanel .v131-player{gap:5px!important;padding:5px 6px!important;border-radius:8px!important;',
    'grid-template-columns:minmax(0,1fr) minmax(112px,.9fr)!important}',
    '#pause.v134management #v131RolesPanel .v131-meta{gap:1px!important}',
    '#pause.v134management #v131RolesPanel .v131-name{font-size:10px!important}',
    '#pause.v134management #v131RolesPanel .v131-position{font-size:8px!important}',
    '#pause.v134management #v131RolesPanel select{min-height:31px!important;padding:4px 6px!important;font-size:9px!important;border-radius:7px!important}',
    '#pause.v134management #v131RolesPanel .v131-foot{gap:6px!important}',
    '#pause.v134management #v131RolesPanel .v131-note{font-size:8px!important;line-height:1.45!important}',
    '#pause.v134management #v131RolesPanel .v131-actions{gap:5px!important}',
    '#pause.v134management #v131RolesPanel .v131-apply,#pause.v134management #v131RolesPanel .v131-cancel{min-height:33px!important;padding:4px 10px!important;font-size:9px!important;border-radius:8px!important}',

    /* Substitutions tab: compact rows with visible pending / locked states. */
    '#pause.v134management #subPanel .subhead{margin-bottom:6px!important}',
    '#pause.v134management #subPanel .subhead .ttl{font-size:12px!important}',
    '#pause.v134management #subPanel .subcols{gap:0 7px!important}',
    '#pause.v134management #subPanel .subcol{margin-bottom:4px!important}',
    '#pause.v134management #subPanel .subh{font-size:9px!important;margin:4px 0!important}',
    '#pause.v134management #subPanel .v128-subrow{min-height:34px!important;padding:4px 7px!important;gap:5px!important;',
    'margin-bottom:2px!important;font-size:9px!important;border-radius:6px!important}',
    '#pause.v134management #subPanel .v128-rowstate{font-size:8px!important}',
    '#pause.v134management #subPanel .v128-pendingnote,#pause.v134management #subPanel .v128-limitnote{padding:5px 8px!important;',
    'margin:3px 0 5px!important;font-size:9px!important;border-radius:7px!important}',
    '#v134TeamManagementPanel .v134-unavailable{padding:12px 8px!important;font-size:11px!important;line-height:1.7!important}',

    /* Short landscape screens: compress vertical rhythm, never below 32px for primary actions. */
    '@media(max-height:430px){#pause.v134ready .pcard{max-height:90vh!important;padding:7px!important;gap:5px!important;',
    'grid-template-rows:auto 32px 32px minmax(44px,1fr) 30px 30px!important}',
    '#pause.v134ready #paRes,#pause.v134ready #v125StatsBtn{min-height:32px!important}',
    '#pause.v134ready #paTeamManagement,#pause.v134ready #paHelp{min-height:30px!important}',
    '#pause.v134ready #paSettings,#pause.v134ready #paQuit{min-height:30px!important}',
    '#pause.v134management .pcard{max-height:90vh!important;padding:7px!important;gap:5px!important}',
    '#v134TeamManagementPanel{max-height:88vh!important;gap:5px!important}',
    '#v134TeamManagementPanel .v134-tab{min-height:32px!important}',
    '#v134TeamManagementPanel .v134-content{padding:5px!important}',
    '#pause.v134management #v131RolesPanel .v131-list{max-height:58vh!important}',
    '#pause.v134management #v130TacticsPanel select{min-height:32px!important}',
    '#pause.v134management #v130TacticsPanel .v130-mode{min-height:33px!important}',
    '#pause.v134management #v130TacticsPanel .v130-apply,#pause.v134management #v130TacticsPanel .v130-cancel{min-height:32px!important}',
    '#pause.v134management #v131RolesPanel .v131-apply,#pause.v134management #v131RolesPanel .v131-cancel{min-height:32px!important}}',
    '@media(max-width:460px){#pause.v134management #v131RolesPanel .v131-player{grid-template-columns:minmax(0,1fr) minmax(105px,.9fr)!important}}'
  ].join('\n');

  function inject() {
    if (document.getElementById(ID)) return;
    var style = document.createElement('style');
    style.id = ID;
    style.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(style);
  }
  function boot() {
    try {
      inject();
      var pause = document.getElementById('pause');
      if (pause) pause.classList.add('v135compact');
    } catch (e) {}
  }
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', boot);
})();

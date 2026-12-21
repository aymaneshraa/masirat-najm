/* Masirat Najm V139 — final pause-menu layout correction.
   Fixes the actual legacy duplicate scoreboard created by V109 (.phead),
   not the V125 analysis score strip that had already been removed in V138.
   Removes Quick Snapshot from the main pause card so the footer contains
   Settings and Exit only. Detailed statistics remain in Match Analysis.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  var CSS = [
    /* V109 inserted this old team-name/score row below the V126 hero. */
    '#pause.v139final:not(.v134management) .pcard>.phead{display:none!important}',
    '#pause.v139final:not(.v134management) #v126Summary{display:none!important;visibility:hidden!important}',
    /* Four rows only: scoreboard, team management, match actions, footer. */
    '#pause.v139final:not(.v134management) .pcard{grid-template-rows:auto 36px 36px 32px!important;',
    'grid-template-areas:"hero hero" "manager manager" "switch resume" "settings quit"!important;',
    'align-content:center!important;row-gap:5px!important}',
    '#pause.v139final:not(.v134management) #v126Hero{grid-area:hero!important}',
    '#pause.v139final:not(.v134management) #paTeamManagement{grid-area:manager!important;min-height:36px!important}',
    '#pause.v139final:not(.v134management) #v137SideSwitch{grid-area:switch!important;min-height:36px!important}',
    '#pause.v139final:not(.v134management) #paRes{grid-area:resume!important;min-height:36px!important}',
    '#pause.v139final:not(.v134management) #paSettings{grid-area:settings!important;min-height:32px!important}',
    '#pause.v139final:not(.v134management) #paQuit{grid-area:quit!important;min-height:32px!important}',
    '#pause.v139final:not(.v134management).v137-no-side .pcard{grid-template-rows:auto 36px 36px 32px!important;',
    'grid-template-areas:"hero hero" "manager manager" "resume resume" "settings quit"!important}',
    '#pause.v139final:not(.v134management).v137-no-side #v137SideSwitch{display:none!important}',
    /* Small viewport / high browser zoom: retain all actions without an empty snapshot row. */
    '@media(max-width:900px),(max-height:540px){',
    '#pause.v139final:not(.v134management) .pcard{grid-template-rows:auto 33px 33px 30px!important;',
    'grid-template-areas:"hero hero" "manager manager" "switch resume" "settings quit"!important;row-gap:4px!important}',
    '#pause.v139final:not(.v134management) #paTeamManagement,#pause.v139final:not(.v134management) #v137SideSwitch,#pause.v139final:not(.v134management) #paRes{min-height:33px!important}',
    '#pause.v139final:not(.v134management) #paSettings,#pause.v139final:not(.v134management) #paQuit{min-height:30px!important}',
    '#pause.v139final:not(.v134management).v137-no-side .pcard{grid-template-rows:auto 33px 33px 30px!important;',
    'grid-template-areas:"hero hero" "manager manager" "resume resume" "settings quit"!important}',
    '}',
    '@media(max-height:430px){',
    '#pause.v139final:not(.v134management) .pcard{grid-template-rows:auto 31px 31px 29px!important;row-gap:3px!important}',
    '#pause.v139final:not(.v134management) #paTeamManagement,#pause.v139final:not(.v134management) #v137SideSwitch,#pause.v139final:not(.v134management) #paRes{min-height:31px!important}',
    '#pause.v139final:not(.v134management) #paSettings,#pause.v139final:not(.v134management) #paQuit{min-height:29px!important}',
    '#pause.v139final:not(.v134management).v137-no-side .pcard{grid-template-rows:auto 31px 31px 29px!important}',
    '}'
  ].join('\n');

  function injectCSS() {
    if ($('v139PauseFinalCSS')) return;
    var style = document.createElement('style');
    style.id = 'v139PauseFinalCSS';
    style.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(style);
  }

  function cleanupLegacyScoreboard() {
    var pause = $('pause');
    if (!pause) return;
    pause.classList.add('v139final');
    var card = pause.querySelector(':scope > .pcard') || pause.querySelector('.pcard');
    if (!card) return;
    /* Remove the V109 row itself. V126Hero is the single remaining scoreboard. */
    var legacy = card.querySelector(':scope > .phead');
    if (legacy && legacy.parentNode) legacy.parentNode.removeChild(legacy);
    /* Keep quick snapshot out of pause; the detailed stats panel remains accessible. */
    var quick = $('v126Summary');
    if (quick && quick.parentNode === card) quick.style.setProperty('display', 'none', 'important');
  }

  function boot() {
    try { injectCSS(); cleanupLegacyScoreboard(); } catch (e) {}
  }
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 150); });
  try {
    var pause = $('pause');
    if (pause && typeof MutationObserver !== 'undefined') {
      var observer = new MutationObserver(function () { cleanupLegacyScoreboard(); });
      observer.observe(pause, { childList: true, subtree: true });
    }
  } catch (e) {}
  try { if (window.__MNPausePremium && typeof window.__MNPausePremium.update === 'function') window.__MNPausePremium.update(); } catch (e) {}
  window.__V139Pause = { cleanup: cleanupLegacyScoreboard, boot: boot };
})();

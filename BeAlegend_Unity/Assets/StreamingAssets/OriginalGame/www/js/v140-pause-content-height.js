/* مسيرة نجم V140 — إزالة الفراغ العلوي والسفلي من قائمة الإيقاف
   V139 أخفى «لمحة سريعة» بصورة صحيحة، لكن .pcard ظل يرث height:100% من
   تنسيق الكروت العام. هذه الطبقة تجعل ارتفاع كارت الإيقاف على قد الصفوف
   الظاهرة، مع الإبقاء على حد الارتفاع والتمرير الآمن للشاشات القصيرة.
   لا تغيّر نظام إدارة الفريق أو منطق المباراة أو الهيكل/اليد.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  var CSS = [
    /* Override the generic .pcard{height:100%}: main pause card is content-sized. */
    '#pause.v140fit:not(.v134management) .pcard{height:auto!important;min-height:0!important;',
    'align-content:start!important;box-sizing:border-box!important}',
    /* Keep the card within the available viewport; overflow remains scroll-safe. */
    '#pause.v140fit:not(.v134management) .pcard{max-height:90vh!important;overflow:auto!important;',
    'overscroll-behavior:contain!important}',
    '@media(max-height:540px){#pause.v140fit:not(.v134management) .pcard{max-height:92vh!important}}',
    '@media(max-height:430px){#pause.v140fit:not(.v134management) .pcard{max-height:91vh!important;padding:6px!important}}'
  ].join('\n');

  function boot() {
    try {
      var pause = $('pause');
      if (pause) pause.classList.add('v140fit');
      if (!$('v140PauseFitCSS')) {
        var style = document.createElement('style');
        style.id = 'v140PauseFitCSS';
        style.appendChild(document.createTextNode(CSS));
        (document.head || document.documentElement).appendChild(style);
      }
    } catch (e) {}
  }
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', boot);
  window.__V140PauseFit = { boot: boot };
})();

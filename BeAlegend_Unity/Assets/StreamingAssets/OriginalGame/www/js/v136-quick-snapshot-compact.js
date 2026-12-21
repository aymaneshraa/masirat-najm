/* مسيرة نجم V136 — تصغير بسيط لبطاقة «لمحة سريعة» فقط.
   طبقة عرض فقط؛ لا تغيّر بيانات المباراة أو وظائف الأزرار أو أي نظام لعب.
*/
(function () {
  'use strict';
  var ID = 'v136QuickSnapshotCompactCSS';
  var CSS = [
    '#pause.v126ready #v126Summary{padding:9px 10px!important;gap:6px!important}',
    '#pause.v126ready #v126Summary .v126-summaryhead{font-size:10.5px!important;gap:7px!important}',
    '#pause.v126ready #v126Summary .v126-summaryhead small{font-size:8.5px!important}',
    '#pause.v126ready #v126Summary .v126-metrics{gap:6px!important}',
    '#pause.v126ready #v126Summary .v126-metric{padding:6px 7px!important;gap:2px!important;border-radius:8px!important}',
    '#pause.v126ready #v126Summary .v126-metric b{font-size:16px!important;line-height:1.05!important}',
    '#pause.v126ready #v126Summary .v126-metric span{font-size:8.5px!important;line-height:1.25!important}',
    '@media(max-height:430px){#pause.v126ready #v126Summary{padding:7px 8px!important;gap:5px!important}',
    '#pause.v126ready #v126Summary .v126-metrics{gap:5px!important}',
    '#pause.v126ready #v126Summary .v126-metric{padding:5px 6px!important}',
    '#pause.v126ready #v126Summary .v126-metric b{font-size:14px!important}}'
  ].join('\n');

  function inject() {
    if (document.getElementById(ID)) return;
    var style = document.createElement('style');
    style.id = ID;
    style.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(style);
  }
  function boot() {
    try { inject(); } catch (e) {}
  }
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', boot);
})();

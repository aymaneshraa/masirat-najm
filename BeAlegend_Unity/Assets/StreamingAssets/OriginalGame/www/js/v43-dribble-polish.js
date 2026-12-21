/* مسيرة نجم V43 — تحسين توجيه الكرة أثناء المراوغة حسب المهارة */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.dribble==='function'&&String(Match.prototype.dribble).includes('turnCap');
 if(!ready){console.warn('V43 close-control core layer not detected; verify core.js cache.');window.V43_BUILD='V43-CORE-MISSING';return;}
 window.V43_BUILD='V43-SKILL-AWARE-CLOSE-CONTROL';
})();

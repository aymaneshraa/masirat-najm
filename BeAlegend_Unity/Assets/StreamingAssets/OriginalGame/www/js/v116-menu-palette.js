/* مسيرة نجم V116 — باليت الألوان الجديدة على القائمة الرئيسية بس
   أيمن وافق على الباليت (٤ خلفيات · ٦ درجات دهبي · ٤ رمادي دافئ · ٣ طبقات عمق).
   الملف ده بيلوّن شاشة القائمة بس (#scr-title) — باقي الشاشات زي ما هي لحد ما يقول.
   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html. */
(function () {
  'use strict';

  var CSS = [
    /* خلفية القائمة: طبقة أغمق وأدفأ + هالة دهبية من فوق يمين (خلفيات ٣ ← ٠) */
    'body #scr-title{--acc:#E7BE4C;',
    '  background:radial-gradient(110% 85% at 78% -10%,rgba(29,23,16,.86) 0%,rgba(12,10,6,.40) 46%,',
    '    rgba(5,4,3,.55) 100%)}',
    /* الهوية فوق: الاسم دهبي من الباليت، والسطر الصغير رمادي دافئ */
    'body #scr-title .tag{color:#8E8371;opacity:1}',
    'body #scr-title .brand span{color:#E7BE4C;text-shadow:0 0 26px rgba(231,190,76,.45)}',
    /* البلاطة: سطح مرفوع (#12100A) على خلفية أغمق، حد دهبي رفيع، وظل خفيف */
    'body #scr-title .hm-tile{',
    '  background:radial-gradient(130% 100% at 84% 0%,rgba(231,190,76,.17),transparent 60%),',
    '    linear-gradient(180deg,#151109,#090805);',
    '  border-top-color:rgba(231,190,76,.14);box-shadow:0 6px 16px rgba(0,0,0,.5)}',
    'body #scr-title .hm-tile:hover,body #scr-title .hm-tile:focus-visible{',
    '  background:radial-gradient(120% 90% at 84% 0%,rgba(231,190,76,.20),transparent 62%),',
    '    linear-gradient(180deg,#1B160D,#0A0806)}',
    'body #scr-title .hm-tile b{color:#F6F1E6}',
    'body #scr-title .hm-tile small{color:#A99D86}',
    'body #scr-title .hm-tile .ico svg{stroke:#E7BE4C;filter:drop-shadow(0 0 10px rgba(231,190,76,.42))}',
    'body #scr-title .hm-tile.t-online{',
    '  background:radial-gradient(120% 90% at 84% 0%,rgba(231,190,76,.24),transparent 62%),',
    '    linear-gradient(160deg,rgba(231,190,76,.20),rgba(10,8,6,.95) 62%)}',
    /* الشريط: نفس طبقة السطح المرفوع + حد دهبي + ظل أعمق */
    'body #scr-title .v115car{border-color:rgba(231,190,76,.20);background:#0A0806;',
    '  box-shadow:0 12px 30px rgba(0,0,0,.6),inset 0 1px 0 rgba(243,214,122,.14)}',
    'body #scr-title .v115kick{color:#8E6A17}',
    'body #scr-title .v115title{color:#F6F1E6}',
    'body #scr-title .v115sub{color:#A99D86}',
    'body #scr-title .v115cta{background:linear-gradient(180deg,#F3D67A,#C99A2B);color:#12100A}',
    'body #scr-title .v115dots i{background:rgba(246,241,230,.16)}',
    'body #scr-title .v115dots i.on{background:#E7BE4C}'
  ].join('\n');

  function inject() {
    if (document.getElementById('v116PaletteCSS')) return;
    var st = document.createElement('style');
    st.id = 'v116PaletteCSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
})();

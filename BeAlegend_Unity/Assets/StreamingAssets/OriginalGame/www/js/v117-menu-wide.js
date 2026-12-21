/* مسيرة نجم V117 — القائمة الرئيسية بعرض الشاشة
   أيمن جرّب v17 وقال إن في فراغ على الجنبين والبلاطات مش واخدة عرض الشاشة.
   السبب: #scr-title في style.css عنده align-items:center، فالأولاد (الشريط والشبكة
   والهيدر) بيقعدوا بعرض المحتوى في النص ويسيبوا حزامين فاضيين يمين وشمال.
   الحل هنا: الأولاد يتمددوا على عرض الشاشة ناقص الهامش الصغير بتاع .screen بس.
   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html + بصمة البناء.
   مفيش أي لمس للترتيب ٤+٤ ولا للشريط ولا للباليت ولا لمنطق الماتش. */
(function () {
  'use strict';

  var CSS = [
    /* الأولاد يتمددوا بدل ما يتوسّطوا */
    'body #scr-title{align-items:stretch}',
    'body #scr-title > .hm-head,',
    'body #scr-title > .v115car,',
    'body #scr-title > .hm-grid{width:100%;max-width:none;align-self:stretch;box-sizing:border-box}',
    /* الهيدر بياخد العرض كله: الاسم من اليمين وزرار فيسبوك من الشمال */
    'body #scr-title .hm-head{text-align:start}',
    'body #scr-title .hm-logo{min-width:0}'
  ].join('\n');

  function inject() {
    if (document.getElementById('v117WideCSS')) return;
    var st = document.createElement('style');
    st.id = 'v117WideCSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  /* الشريط بيتحقن بعد التحميل في بعض الحالات — بنتأكد بعد الـ load كمان */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
  window.addEventListener('load', function () { try { inject(); } catch (e) {} });
})();

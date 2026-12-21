/* مسيرة نجم V123 — قائمة الإيقاف: الغلاف الناقص + الضغطات اللي بتضيع
   شكوى أيمن (١٢-١٢ ٤:٥٠): «بضغط على الفريق أو الكاميرا مفيش حاجة بتحصل غير لما أدوس ٣–١٠ مرات،
   و«كمّل الماتش» مابيرجّعنيش للماتش».
   السبب: #pause اتشال منه الغلاف .pcard اللي v109 وv121 الاتنين بيعتمدوا عليه،
   فالأزرار كانت بتترص في صف أفقي واحد (صف الأزرار وصف الفريق وصف الكاميرا كلهم مع بعض)،
   وصفّ «الفريق اللي بتلعبه» وصفّ الكاميرا كانوا بيمتدوا بره الكارت ويغطّوا على أزرار بعض
   (العنوان .lb كان عرضه ٤٢٠ بكسل فوق الأزرار) — فالضغطة كانت بتقع على العنوان مش على الزرار.
   وكمان #pause مكانش ليه position ولا z-index، فكان بيتحط في مسار الصفحة مش فوق الملعب.
   الملف ده: بيرجّع الغلاف .pcard، ويحط #pause كطبقة فوق الملعب، ويمنع العنوان إنه يبلع الضغطات.
   ملف مستقل: مفيش أي لمس لمنطق الماتش ولا لحالة الإيقاف (togglePause زي ما هي). */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }

  var CSS = [
    /* الطبقة فوق الملعب: position ثابت + z-index فوق الـHUD، ومفيش أي حركة */
    '#pause{position:fixed !important;inset:0 !important;z-index:60 !important;display:flex !important;',
    '  align-items:center;justify-content:center;box-sizing:border-box;padding:10px;',
    '  background:rgba(6,8,11,.78);overflow:auto;transition:none !important;animation:none !important;',
    '  visibility:hidden;pointer-events:none}',
    '#pause.on{visibility:visible !important;pointer-events:auto !important}',
    /* (٥:٠٧) ممنوع display:none للطبقة: قياس على الشجرة الأصلية أثبت إن إخفاءها بـdisplay بيجمّد
       الـmain thread لثواني (الكانفس بيتعرض من جديد على GPU ضعيف) — الإخفاء بـvisibility بس */
    '#pause:not(.on){opacity:0 !important}',
    /* الغلاف اللي v109 وv121 بيدوّروا عليه */
    '#pause .pcard{width:min(420px,94vw);max-height:94vh;overflow:auto;display:flex;flex-direction:column;',
    '  align-items:stretch;gap:6px;padding:12px 14px;border-radius:14px;box-sizing:border-box;',
    '  background:linear-gradient(180deg,#181B22 0%,#0C0E12 100%);box-shadow:0 18px 44px rgba(0,0,0,.6)}',
    '#pause .pcard .ttl{margin:0;font-size:15.5px;line-height:1.2;text-align:center;color:#EEF2FF}',
    '#pause .pcard .btn{width:100%;justify-content:center;border-radius:10px;min-height:34px;font-size:13px}',
    /* الأزرار فوق أي عنصر تاني، والعناوين مابتاخدش ضغطات */
    '#pause button{position:relative;z-index:2;pointer-events:auto;touch-action:manipulation}',
    '#pause #v121side,#pause #v121cam{position:relative;z-index:2}',
    '#pause #v121side .lb,#pause #v121cam .lb{position:static !important;display:inline-block !important;',
    '  width:auto !important;max-width:none !important;flex:0 0 auto;height:auto !important;',
    '  pointer-events:none !important;background:none !important;box-shadow:none !important;',
    '  padding:0 !important;margin:0 !important;overflow:visible !important}',
    '#pause #v121side .sw,#pause #v121cam .sw{display:flex;gap:5px;width:auto !important;height:auto !important;',
    '  background:none !important;flex-wrap:wrap;justify-content:center;min-width:0}',
    '#pause #v121side button,#pause #v121cam button{white-space:nowrap}',
    /* لوحة التبديلات على الشاشة كلها: كانت معتمدة على .pcard اللي كان ناقص */
    '#pause.v121subs .pcard{width:min(96vw,980px);max-width:96vw;max-height:94vh}',
    '#pause.v121subs .pcard > *:not(#subPanel){display:none !important}',
    '#pause.v121subs #subPanel{display:block !important;max-height:86vh;overflow:auto}'
  ].join('\n');

  function css() {
    var old = $('v123CSS');
    if (old) old.parentNode.removeChild(old);
    var st = document.createElement('style');
    st.id = 'v123CSS';
    st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  }

  /* الغلاف: كل عيال #pause بيتنقلوا جوه .pcard مرة واحدة بالترتيب اللي هم فيه */
  function wrap() {
    var p = $('pause');
    if (!p) return;
    var card = p.querySelector(':scope > .pcard');
    if (!card) {
      card = document.createElement('div');
      card.className = 'pcard';
      while (p.firstChild) card.appendChild(p.firstChild);
      p.appendChild(card);
    }
    /* صفّ الفريق وصفّ الكاميرا لازم يكونوا جوه الكارت (v121 بيحطهم جنب الأزرار) */
    ['v121side', 'v121cam'].forEach(function (id) {
      var row = $(id);
      if (row && row.parentNode !== card) {
        var anchor = $('paRes');
        if (anchor && anchor.parentNode === card) card.insertBefore(row, anchor);
        else card.appendChild(row);
      }
    });
    var sub = $('subPanel');
    if (sub && sub.parentNode !== card) card.appendChild(sub);
  }

  /* شبكة أمان: لو الحالة اتلغت (كمّل الماتش) والطبقة لسه ظاهرة، تتشال على طول.
     وكمان ده اللي بيشغّل تحديث صفوف v121 (الفريق/الكاميرا/التبديلات) بدل الـMutationObserver
     اللي كان بيعمل لوب لا نهائي على كلاس «on». */
  function sync() {
    try {
      var p = $('pause');
      if (!p) return;
      var on = p.classList.contains('on');
      var m = (typeof App !== 'undefined' && App) ? App.match : null;
      if (on && (!m || !m.paused)) {
        p.classList.remove('on');
        p.classList.remove('v121subs');
        on = false;
      }
      var v = window.__v121;
      if (on) {
        if (v) { try { v.refresh(); v.camRefresh(); v.syncSubs(); } catch (e) {} }
        /* لو لوحة التبديلات اتقفلت («تمام») القائمة بترجع لشكلها */
        var sp = $('subPanel');
        if (p.classList.contains('v121subs') && sp && sp.style.display === 'none') p.classList.remove('v121subs');
      } else {
        if (p.classList.contains('v121subs')) p.classList.remove('v121subs');
      }
    } catch (e) {}
  }

  function boot() {
    css();
    wrap();
    /* تحديث فوري للصفوف لحظة فتح/قفل القائمة (بدل ما نستنى نبضة الـ300 مللي) */
    try {
      var pb = $('pauseBtn');
      if (pb && !pb.__v123h) { pb.__v123h = 1; pb.addEventListener('click', function () { setTimeout(sync, 0); setTimeout(sync, 120); }); }
      var pr = $('paRes');
      if (pr && !pr.__v123h) { pr.__v123h = 1; pr.addEventListener('click', function () { setTimeout(sync, 0); }); }
    } catch (e) {}
    try { if (!window.__v123int) { window.__v123int = setInterval(sync, 300); } } catch (e) {}
  }

  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(wrap, 400); });
  /* v121 بيبني صفوفه بعد التحميل — بنعيد التغليف مرة كمان بعد ما يستقر */
  setTimeout(wrap, 1200);
  setTimeout(wrap, 2500);
})();

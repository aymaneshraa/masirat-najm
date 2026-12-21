/* مسيرة نجم V112 — إصلاحات شاشة إنشاء اللاعب وخانات الحفظ
   ---------------------------------------------------------------------------
   ملف مستقل: مفيش أي لمس لأي ملف قديم.
   1) «مين إنت؟»: لو الاسم فاضي، الزرار مابيسكتش — الحقل بيتحدد بإطار أحمر،
      ورسالة بتظهر تحته، والمؤشر بيروح عليه.
   2) خانات «كن أسطورة»: الكروت بقت على مقاس الشاشة (مش 168px ثابتة) والاسم
      بياخد سطرين بدل ما يتقص.
*/
(function () {
  'use strict';

  var CSS = [
    /* 1) رسالة الاسم */
    '#scr-create .field input.bad{border-color:#FF5A5F !important;',
    '  box-shadow:0 0 0 2px rgba(255,90,95,.28) !important;background:rgba(255,90,95,.06);}',
    '#scr-create .fld-err{color:#FF9A9E;font-size:12px;font-weight:800;margin-top:6px;line-height:1.4;',
    '  display:flex;align-items:center;gap:6px;}',
    '#scr-create .fld-err:empty{display:none;}',
    '#scr-create .fld-err::before{content:"!";flex:none;width:15px;height:15px;border-radius:50%;',
    '  display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;',
    '  background:#FF5A5F;color:#fff;}',
    /* 2) خانات الحفظ على مقاس الشاشة */
    'body #scr-legend .cslots{gap:10px;min-height:0;align-items:flex-start;flex:0 0 auto;}',
    'body #scr-legend .csq{flex:0 1 auto;width:clamp(104px,20vw,168px);height:clamp(92px,26vh,148px);',
    '  padding:8px 6px;gap:4px;border-radius:16px;min-height:0;}',
    'body #scr-legend .csq .cr{width:clamp(28px,9vh,50px);height:clamp(28px,9vh,50px);border-radius:12px;',
    '  font-size:clamp(10px,3.2vh,15px);}',
    'body #scr-legend .csq.new .cr{font-size:clamp(16px,5.5vh,24px);}',
    'body #scr-legend .csq .n1{font-size:clamp(10.5px,3vh,15px);white-space:normal;overflow:hidden;',
    '  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.15;max-width:100%;}',
    'body #scr-legend .csq .n2{font-size:clamp(9px,2.3vh,11.5px);}',
    'body #scr-legend .lg-wrap{min-height:0;}',
    'body #scr-legend .lg-info{overflow:hidden;}'
  ].join('\n');

  function style() {
    if (document.getElementById('v112CSS')) return;
    var st = document.createElement('style');
    st.id = 'v112CSS';
    st.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------------- 1) الاسم الفاضي ---------------- */
  function fieldOf(inp) { return (inp.closest && inp.closest('.field')) || inp.parentNode; }

  function errBox(inp) {
    var f = fieldOf(inp);
    if (!f) return null;
    var e = f.querySelector('.fld-err');
    if (!e) { e = document.createElement('div'); e.className = 'fld-err'; f.appendChild(e); }
    return e;
  }

  function clearErr(inp) {
    try {
      inp.classList.remove('bad');
      var e = fieldOf(inp) && fieldOf(inp).querySelector('.fld-err');
      if (e) e.textContent = '';
    } catch (x) {}
  }

  function showErr(inp, msg) {
    try {
      inp.classList.add('bad');
      var e = errBox(inp);
      if (e) e.textContent = msg;
      try { inp.focus(); } catch (x) {}
      try { if (typeof toast === 'function') toast(msg); } catch (x) {}
    } catch (x) {}
  }

  function hookInput() {
    var inp = document.getElementById('cName');
    if (!inp || inp.__v112) return;
    inp.__v112 = 1;
    inp.addEventListener('input', function () { if (String(inp.value || '').trim()) clearErr(inp); });
  }

  /* بنمسك الدوسة في مرحلة الالتقاط على الدوكيومنت، فبتحصل قبل أي هاندلر في اللعبة
     حتى لو اللعبة عيّنت onclick من جديد */
  var CAUGHT = false;
  function hookNext() {
    if (CAUGHT) return;
    CAUGHT = true;
    document.addEventListener('click', function (ev) {
      try {
        var t = ev.target;
        var b = t && t.closest ? t.closest('#crNext') : null;
        if (!b) return;
        var inp = document.getElementById('cName');   /* الحقل موجود بس في الخطوة ١ */
        if (!inp) return;
        if (!String(inp.value || '').trim()) {
          ev.preventDefault();
          ev.stopPropagation();
          if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
          showErr(inp, 'اكتب اسم لاعبك الأول عشان نكمّل');
        } else {
          clearErr(inp);
        }
      } catch (x) {}
    }, true);
  }

  function boot() {
    style();
    hookNext(); hookInput();
    try {
      setInterval(function () { hookNext(); hookInput(); }, 700);
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

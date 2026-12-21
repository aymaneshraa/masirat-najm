/* مسيرة نجم V107 — حاجز شاشة الماتش (Match shell guard) + مدخل موحّد لبدء أي ماتش
   ---------------------------------------------------------------------------
   المشكلة اللي بيحلها الملف ده:
   خلفية قوائم PES (#pesbg) لونها غامق وفيها خطوط قطرية باهتة، وz-index بتاعها 2.
   الكانفس بتاع الملعب (#game) مالوش z-index، فالخلفية دي بتترسم فوقه وتغطي الملعب كله،
   والـHUD (z-index 5) وطبقة الرسم الزيادة (#ov، z-index 4) بيفضلوا فوقها.
   الخلفية بتظهر لما body ياخد كلاس «pes-menu».

   الماتش السريع والمسيرة بيدخلوا الماتش من شاشة .screen حقيقية، فلمّا show('match')
   بيشيل الكلاس من الشاشات، المراقب اللي في pes.js بيشتغل وبيشيل «pes-menu» — فالملعب بيبان.
   لكن كأس / كن مدرب / البطولات بيضيفوا «pes-menu» بنفسهم على body، وشاشاتهم مش .screen،
   فمفيش تغيير في كلاسات .screen وقت دخول الماتش، والمراقب مابيشتغلش، والكلاس بيفضل،
   والملعب بيفضل مستخبي ورا الخلفية الغامقة (وده بالظبط اللي بيظهر على الموبايل).

   الحل: كل دخول لشاشة الماتش بيمر من show('match')، فبنشيل الخلفية ساعتها.
   وأي قسم يضيف الكلاس بعد كده بيتشال طول ما فيه ماتش شغال، وأي قسم جديد بيدخل
   من MNMatch.start() وبس. مفيش أي قسم محتاج يعرف حاجة عن التاني.

   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html.
*/
(function () {
  'use strict';

  function App0() { try { return (typeof App !== 'undefined' && App) ? App : null; } catch (e) { return null; } }
  function inMatch() { var a = App0(); return !!(a && a.match); }
  function bgEl() { try { return document.getElementById('pesbg'); } catch (e) { return null; } }

  /* شاشة الماتش شغالة: مفيش خلفية قوائم خالص */
  function hideShell() {
    try {
      if (!inMatch()) return;
      var b = document.body;
      if (b && b.classList && b.classList.contains('pes-menu')) b.classList.remove('pes-menu');
      var p = bgEl();
      if (p && p.style.display !== 'none') p.style.display = 'none';
    } catch (e) {}
  }

  /* مفيش ماتش: بنرجّع الخلفية للقاعدة بتاعة الـCSS (pes.js هو اللي بيقرر تظهر ولا لأ) */
  function restoreShell() {
    try {
      var p = bgEl();
      if (p && p.style.display === 'none') p.style.display = '';
    } catch (e) {}
  }

  /* 1) أي دخول لشاشة الماتش من أي وضع */
  try {
    var _show = window.show;
    if (typeof _show === 'function') {
      window.show = function (id) {
        var r = _show.apply(this, arguments);
        try {
          if (id === 'match') { hideShell(); setTimeout(hideShell, 0); setTimeout(hideShell, 120); }
          else if (!inMatch()) restoreShell();
        } catch (e) {}
        return r;
      };
    }
  } catch (e) {}

  /* 2) لو قسم ضاف «pes-menu» على body بعد ما الماتش بدأ، بيتشال فوراً */
  try {
    new MutationObserver(function () { hideShell(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}

  /* 3) شبكة أمان رخيصة: قراءة كلاس واحدة كل نص ثانية (الماتش بيتفتح من مسارات كتير) */
  try {
    setInterval(function () { if (inMatch()) hideShell(); else restoreShell(); }, 500);
  } catch (e) {}

  /* ---------------------------------------------------------------------------
     MNMatch.start — المدخل الموحّد اللي أي وضع (كأس / كن مدرب / بطولة / أي قسم جديد)
     بيدخل منه الماتش. نفس مسار الماتش السريع بالظبط (window.qtStart ← quickBegin ← beginMatch)،
     وكل وضع بيبعت حاجاته هو بس: الفريقين، اسم المسابقة، ومعالج نهاية الماتش.
     --------------------------------------------------------------------------- */
  var MNMatch = {
    /* o = { A, B, comp, onEnd, needWin, presub, presubAway, form } */
    start: function (o) {
      o = o || {};
      if (!o.A || !o.B) return null;
      if (typeof window.qtStart !== 'function') return null;
      try {
        if (typeof QT !== 'undefined' && QT) {
          QT.A = o.A; QT.B = o.B;
          QT.presub = (o.presub || []).slice();
          QT.presubAway = (o.presubAway || []).slice();
          QT._squadCache = {};
          if (o.form) QT.form = o.form;
        }
      } catch (e) {}
      try { window.qtStart(); } catch (e) { return null; }
      var a = App0(), m = a && a.match;
      if (!m) return null;
      try {
        if (o.onEnd) m.onEnd = o.onEnd;
        if (o.needWin) m.needWin = true;
        if (o.comp) {
          m.comp = o.comp;
          var ct = document.getElementById('compTag'), ic = document.getElementById('inComp');
          if (ct) ct.textContent = o.comp;
          if (ic) ic.textContent = o.comp;
        }
      } catch (e) {}
      hideShell();
      return m;
    },
    hide: hideShell,
    restore: restoreShell,
    inMatch: inMatch
  };
  window.MNMatchShell = { hide: hideShell, restore: restoreShell, inMatch: inMatch };
  window.MNMatch = MNMatch;
})();

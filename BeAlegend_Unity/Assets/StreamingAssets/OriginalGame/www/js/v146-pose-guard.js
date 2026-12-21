/* مسيرة نجم V146 — حارس وضعية اللاعب (الدراعات بتفضل واقفة)
   ---------------------------------------------------------------------------
   المشكلة: اللاعبين بيترسموا في وضع الثبات (الدراعات واقفة ومختلفة من لاعب للتاني
   وبتتغيّر من فريم لفريم) مش لأن موضعهم باظ، لكن لأن Skel.pose بيطلّع ماتريكس
   فيها NaN في بعض الفريمات (٢٣ مرة من ٨٠٤ نداء في ماتش عادي). الحراس اللي جوه
   render3d (سطر ١٣٧) بيشوف الماتريكس باظت فيصفّر أنيميشن اللاعب (anim وampS
   وكيك/ارتماء/زحلقة) ويعيد الرسم من غير أنيميشن — والأنيميشن مابيرجعش تاني،
   فاللاعب بيفضل في وضع الثبات لآخر الماتش.

   الحل هنا: بنلف Skel.pose. لو الماتريكس طلعت بأرقام مش منتهية، بنعيد نفس النداء
   (النداء التاني بيرجّع أرقام سليمة — مقاس ٥/٥ في التشخيص)، فالحارس بتاع render3d
   مابيشتغلش خالص والأنيميشن بيكمل. لو الاتنين فشلوا (مافيش سابقة ليه)، بنرسم
   وضعية ساكنة للحظة ونرجّع عدّادات الأنيميشن زي ما كانت بدل ما نضيّعها.

   ملف مستقل: مابيلمسش أي ملف تاني، وبيتركّب أول ما سكربتات الـ3D تتحمّل (هي
   بتتحمّل متأخرة عن index.html). */
(function () {
  'use strict';

  var stats = { calls: 0, retry: 0, safe: 0, installed: 0 };
  window.__poseFix = stats;

  var FIELDS = ['kickT', 'windT', 'slide', 'diveT', 'jumpT', 'catchT', 'throwT', 'lungeT'];

  function bad(out) {
    for (var i = 0; i < out.length; i++) { if (!isFinite(out[i])) return true; }
    return false;
  }

  function install() {
    if (stats.installed) return true;
    var S = null;
    try { S = (typeof Skel !== 'undefined' && Skel && typeof Skel.pose === 'function') ? Skel : null; } catch (e) { S = null; }
    if (!S) return false;
    var pose = S.pose;
    S.pose = function (p, m, t, out, off, W) {
      pose.call(S, p, m, t, out, off, W);
      stats.calls++;
      if (!bad(out)) return;
      /* النداء الأول بيرجّع أرقام بايظة في فريمات نادرة؛ إعادة النداء بترجّع وضعية سليمة */
      stats.retry++;
      for (var k = 0; k < 2; k++) {
        pose.call(S, p, m, t, out, off, W);
        if (!bad(out)) return;
      }
      /* احتياطي أخير: وضعية ساكنة للحظة واحدة، وعدّادات اللاعب ترجع زي ما كانت */
      stats.safe++;
      if (p) {
        var keep = [p.anim, p.ampS], f = [];
        for (var i = 0; i < FIELDS.length; i++) f.push(p[FIELDS[i]]);
        p.anim = 0; p.ampS = 0;
        for (var i = 0; i < FIELDS.length; i++) p[FIELDS[i]] = 0;
        pose.call(S, p, m, t, out, off, W);
        p.anim = keep[0]; p.ampS = keep[1];
        for (var i = 0; i < FIELDS.length; i++) p[FIELDS[i]] = f[i];
      }
      if (bad(out)) { for (var i = 0; i < out.length; i++) { if (!isFinite(out[i])) out[i] = 0; } }
    };
    stats.installed = 1;
    try { console.log('[posefix] armed'); } catch (e) { }
    return true;
  }

  if (install()) return;
  /* سكربتات الـ3D (skel وrender3d) بتتحمّل بعد index.html، فبنستنى ظهورها */
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    if (install() || tries > 1200) { clearInterval(iv); }
  }, 20);
  try { addEventListener('load', function () { install(); }); } catch (e) { }
})();

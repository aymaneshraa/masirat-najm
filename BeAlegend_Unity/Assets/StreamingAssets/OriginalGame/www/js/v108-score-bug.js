/* مسيرة نجم V108 — بص المباراة بشكل بث تلفزيوني (Broadcast score bug)
   ---------------------------------------------------------------------------
   اللي بيعمله الملف ده:
   1) بيعيد شكل شريط النتيجة اللي فوق بشكل بث تلفزيوني.
   2) بيشيل سطر الحداد «رحم الله شهداء الدائري» من الشريط نهائي.
   3) تنظيف بسيط لشاشة الماتش: شارة المسابقة بقت لسان صغير ملزوق تحت الشريط،
      وزرار الكاميرا والإيقاف بقوا بنفس الشكل والحجم والمحاذاة.

   أربع نسخ للشريط (المتغير بيتحدد من window.MN_SCOREBUG قبل التحميل، الافتراضي 'd'):
   'a' = شريط غامق + خط أكسنت دهبي فوق + بلوك نتيجة أبيض + بلوك وقت دهبي (ستايل PES).
   'b' = بلوكات بلون قميص كل فريق + النتيجة والوقت في بلوك غامق (ستايل بث تلفزيوني).

   كل حاجة هنا CSS (وشوية مزامنة ألوان في نسخة b). مفيش أي لمس للوجيك:
   نفس العناصر ونفس الـids اللي hud() بيكتب فيها، فالنصوص والنتيجة والوقت زي ما هي.
   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html.
*/
(function () {
  'use strict';

  var RAW = (typeof window.MN_SCOREBUG === 'string' ? window.MN_SCOREBUG.toLowerCase() : 'd');
  var VARIANT = (RAW === 'b' || RAW === 'c' || RAW === 'd') ? RAW : 'a';

  /* مشترك بين النسختين: شارة المسابقة + زرار الكاميرا والإيقاف */
  var SHARED = [
    '#hud #compTag{top:calc(max(10px,env(safe-area-inset-top)) + 34px);',
    '  left:max(14px,env(safe-area-inset-left));font-size:10px;line-height:15px;padding:0 9px;',
    '  border-inline-start:0;border-radius:0 0 5px 5px;background:rgba(12,10,8,.72);',
    '  box-shadow:0 2px 8px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.07);',
    '  max-width:min(280px,44vw);}',
    '#hud #pauseBtn{top:max(8px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));',
    '  width:38px;height:38px;border-radius:9px;background:rgba(18,15,11,.74);',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.10),0 4px 12px rgba(0,0,0,.4);}',
    '#hud #camBtn{top:max(8px,env(safe-area-inset-top));right:calc(max(14px,env(safe-area-inset-right)) + 46px);',
    '  width:38px;height:38px;border-radius:9px;background:rgba(18,15,11,.74);',
    '  border:1px solid rgba(255,255,255,.10);box-shadow:0 4px 12px rgba(0,0,0,.4);}'
  ].join('\n');

  /* نسخة أ: شريط غامق + أكسنت دهبي + بلوك نتيجة أبيض + بلوك وقت دهبي */
  var A = [
    '#hud #bug{top:max(10px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));',
    '  height:32px;border-top:0;border-radius:6px;overflow:hidden;filter:none;',
    '  background:linear-gradient(180deg,#2C261D 0%,#1A1611 58%,#110E0A 100%);',
    '  box-shadow:0 6px 18px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.09);}',
    '#hud #bug::before{content:"";position:absolute;top:0;left:0;right:0;height:2px;',
    '  background:linear-gradient(90deg,#F4BD32 0%,#F4BD32 38%,rgba(244,189,50,.30) 70%,rgba(244,189,50,0) 100%);}',
    '#hud #bug .tm{background:transparent;padding:0 11px;gap:7px;letter-spacing:.07em;max-width:clamp(70px,18vw,150px);}',
    '#hud #bug .tm:first-child{padding-left:0;}',
    '#hud #bug .tm:last-of-type{padding-right:9px;}',
    '#hud #bug .tm i{width:4px;align-self:stretch;}',
    '#hud #bug .tm u{width:17px;height:17px;}',
    '#hud #bug .tm span{line-height:30px;font-size:11.5px;}',
    '#hud #bug #sc{background:#F4F7FC;color:#0A1016;font-size:17px;font-weight:900;',
    '  min-width:58px;padding:0 10px;letter-spacing:.09em;box-shadow:inset 0 0 0 1px rgba(0,0,0,.10);}',
    '#hud #bug #clk{background:linear-gradient(180deg,#FFD469 0%,#F4BD32 100%);color:#0A1016;',
    '  font-size:12px;font-weight:900;min-width:44px;padding:0 9px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);}'
  ].join('\n');

  /* نسخة ب: بلوكات بلون الفريق + النتيجة والوقت في بلوك غامق */
  var B = [
    '#hud #bug{top:max(10px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));',
    '  height:34px;border-top:0;border-radius:5px;overflow:hidden;filter:none;background:#0A0D12;',
    '  box-shadow:0 6px 18px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.11);}',
    '#hud #bug::before{content:none;}',
    '#hud #bug .tm{background:#1A1F27;color:#F2F5FA;padding:0 12px;gap:8px;letter-spacing:.06em;',
    '  max-width:clamp(72px,18vw,150px);}',
    '#hud #bug .tm:first-child{border-radius:5px 0 0 5px;}',
    '#hud #bug .tm:last-of-type{border-radius:0;}',
    '#hud #bug .tm i{display:none;}',
    '#hud #bug .tm u{width:17px;height:17px;}',
    '#hud #bug .tm span{line-height:32px;font-size:12px;text-shadow:0 1px 2px rgba(0,0,0,.45);}',
    '#hud #bug #sc{background:#0A0D12;color:#FFFFFF;font-size:19px;font-weight:900;min-width:62px;padding:0 10px;',
    '  letter-spacing:.06em;box-shadow:inset 1px 0 0 rgba(255,255,255,.14),inset -1px 0 0 rgba(255,255,255,.14);}',
    '#hud #bug #clk{background:#0A0D12;color:#F4BD32;font-size:13px;font-weight:900;min-width:46px;padding:0 9px;',
    '  box-shadow:inset 1px 0 0 rgba(255,255,255,.14);}'
  ].join('\n');

  /* نسخة ج: شريط رفيع شفاف، خط رفيع، بدون بلوكات، فاصل دهبي شعرة بين الفريقين، والوقت نص صغير */
  var C = [
    '#hud #bug{top:max(11px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));',
    '  height:26px;border-top:0;border-radius:7px;overflow:hidden;filter:none;',
    '  background:rgba(9,11,15,.58);box-shadow:0 1px 0 rgba(255,255,255,.08),0 4px 14px rgba(0,0,0,.36);}',
    '#hud #bug::before{content:none;}',
    '#hud #bug .tm{background:transparent;padding:0 10px;gap:6px;letter-spacing:.10em;',
    '  max-width:clamp(66px,17vw,140px);}',
    '#hud #bug .tm:first-child{padding-left:12px;}',
    '#hud #bug .tm:last-of-type{padding-right:4px;}',
    '#hud #bug .tm i{display:none;}',
    '#hud #bug .tm u{width:14px;height:14px;opacity:.85;}',
    '#hud #bug .tm span{line-height:24px;font-size:11px;font-weight:600;color:rgba(236,241,248,.95);}',
    '#hud #bug #sc{background:transparent;color:#FFFFFF;font-size:13.5px;font-weight:800;min-width:46px;',
    '  padding:0 9px;letter-spacing:.06em;box-shadow:none;',
    '  border-left:1px solid rgba(244,189,50,.55);border-right:1px solid rgba(244,189,50,.55);}',
    '#hud #bug #clk{background:transparent;color:rgba(238,242,255,.70);font-size:10px;font-weight:700;',
    '  min-width:34px;padding:0 10px 0 4px;letter-spacing:.04em;box-shadow:none;}'
  ].join('\n');

  /* نسخة د: شريط مقسّم بألوان الفرق، نتيجة في كبسولة في النص، وقت في كبسولة دهبي، وبلور خلفية */
  var D = [
    '#hud #bug{top:max(9px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));',
    '  height:38px;border-top:0;border-radius:11px;overflow:hidden;filter:none;padding:3px;gap:3px;',
    '  background:rgba(8,10,14,.66);',
    '  box-shadow:0 8px 22px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.10);}',
    '#hud #bug::before{content:none;}',
    '#hud #bug .tm{background:#1A1F27;color:#FFFFFF;padding:0 12px;gap:8px;letter-spacing:.06em;',
    '  border-radius:8px;max-width:clamp(74px,19vw,160px);}',
    '#hud #bug .tm:first-child{border-radius:9px 3px 3px 9px;}',
    '#hud #bug .tm:last-of-type{border-radius:3px 9px 9px 3px;}',
    '#hud #bug .tm i{display:none;}',
    '#hud #bug .tm u{width:18px;height:18px;}',
    '#hud #bug .tm span{line-height:32px;font-size:12.5px;font-weight:900;}',
    '#hud #bug #sc{background:#0A0D12;color:#FFFFFF;border-radius:999px;min-width:66px;padding:0 12px;',
    '  font-size:18px;font-weight:900;letter-spacing:.07em;',
    '  box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),0 2px 10px rgba(0,0,0,.45);}',
    '#hud #bug #clk{background:linear-gradient(180deg,#FFD469 0%,#F4BD32 100%);color:#0A1016;',
    '  border-radius:999px;min-width:48px;padding:0 10px;font-size:12.5px;font-weight:900;',
    '  box-shadow:0 2px 10px rgba(244,189,50,.32);}'
  ].join('\n');

  /* نسخة د: مقياس الشريط — بيتحكم فيه رقم واحد SCALE (1 = الحجم المسلّم بالظبط).
     transform على #bug بس، فالكريستات وألوان القميص وكبسولة النتيجة وكبسولة الوقت
     بيصغروا مع بعض. شارة المسابقة مابتتصغّرش (أرضية 8px) وبتتحرك لفوق بنفس النسبة.
     عند 1 مفيش أي قاعدة بتتضاف، يعني الشريط الأصلي ما بيتغيّرش ولا بكسل. */
  var SCALE = 0.65;   /* الحجم المسلّم: 65% من شريط D الأصلي (اختيار المستخدم) */
  function scaleCSS() {
    if (!(SCALE > 0) || Math.abs(SCALE - 1) < 0.001) return '';
    var k = String(Math.round(SCALE * 1000) / 1000);
    var barH = (38 * SCALE).toFixed(1);
    /* شارة المسابقة مابتتصغّرش مع الشريط: أرضية 8px عشان تفضل مقروءة على الموبايل */
    var fs = (Math.max(8, 10 * SCALE)).toFixed(2);
    return [
      '#hud #bug{transform:scale(' + k + ');transform-origin:top left;}',
      '#hud #compTag{transform:none;font-size:' + fs + 'px;line-height:14px;padding:0 8px;',
      '  top:calc(max(9px,env(safe-area-inset-top)) + ' + barH + 'px + 1px);}'
    ].join('\n');
  }
  function cssText() {
    return PICK[VARIANT] + '\n' + SHARED + (VARIANT === 'd' ? '\n' + scaleCSS() : '');
  }

  var PICK = { a: A, b: B, c: C, d: D };
  var CSS = cssText();

  function inject() {
    try {
      var s = document.getElementById('v108ScoreBug');
      if (s) { s.textContent = cssText(); return; }
      s = document.createElement('style');
      s.id = 'v108ScoreBug';
      s.appendChild(document.createTextNode(cssText()));
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
  }

  /* سطر الحداد بيتحط جوه شريط النتيجة من app.js وقت التحميل، وبيتشال هنا */
  function dropMourn() {
    try {
      var n = document.getElementById('mourn');
      if (n && n.parentNode) n.parentNode.removeChild(n);
    } catch (e) {}
  }

  /* نسخة ب: بلوك كل فريق بياخد لون قميصه من الشريط الصغير اللي hud() بيكتب فيه اللون */
  function hexLum(h) {
    var s = String(h || '').trim(), r, g, b;
    var m1 = /^#?([0-9a-f]{6})$/i.exec(s);
    var m2 = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(s);
    if (m1) { var n = parseInt(m1[1], 16); r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255; }
    else if (m2) { r = +m2[1]; g = +m2[2]; b = +m2[3]; }
    else return -1;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  function paintBlock(block, chip) {
    if (!block || !chip) return;
    var c = chip.style.backgroundColor || chip.style.background || '';
    if (!/^#|rgb/i.test(c)) return;
    if (block.getAttribute('data-kit') === c) return;
    block.setAttribute('data-kit', c);
    /* القميص الفاتح (أبيض/رمادي) بيتغمّق شوية عشان الاسم يفضل أبيض ومقروء على أي طقم */
    var l = hexLum(c), k = (l >= 0 && l > 0.60) ? 0.52 : 0.10;
    block.style.background = 'linear-gradient(0deg,rgba(0,0,0,' + k + '),rgba(0,0,0,' + k + ')),' +
      'linear-gradient(180deg,' + c + ' 0%,' + c + ' 100%)';
    block.style.color = '#FFFFFF';
    var sp = block.querySelector('span');
    if (sp) sp.style.textShadow = '0 1px 2px rgba(0,0,0,.45)';
  }
  function syncKits() {
    try {
      var bug = document.getElementById('bug');
      if (!bug) return;
      var tms = bug.querySelectorAll('.tm');
      if (tms.length < 2) return;
      paintBlock(tms[0], document.getElementById('kA'));
      paintBlock(tms[1], document.getElementById('kB'));
    } catch (e) {}
  }

  /* واجهة صغيرة عشان المعاينات وأي ضبط بعدين: MNSetScoreScale(0.8) */
  window.MNSetScoreScale = function (k) {
    var v = Number(k);
    if (!isFinite(v) || v <= 0) v = 1;
    SCALE = v;
    inject();
    return v;
  };
  try {
    var K0 = Number(window.MN_SCOREBUG_SCALE);
    if (isFinite(K0) && K0 > 0 && K0 !== 1) SCALE = K0;
  } catch (e) {}

  inject();
  dropMourn();
  if (VARIANT === 'b' || VARIANT === 'd') {
    syncKits();
    try { setInterval(syncKits, 400); } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { inject(); dropMourn(); if (VARIANT === 'b' || VARIANT === 'd') syncKits(); });
  }
  /* شبكة أمان: لو أي حاجة ضافت سطر الحداد تاني، بيتشال */
  try {
    var bug = document.getElementById('bug');
    if (bug) new MutationObserver(function () { dropMourn(); }).observe(bug, { childList: true });
  } catch (e) {}
  try { setInterval(dropMourn, 2000); } catch (e) {}
})();

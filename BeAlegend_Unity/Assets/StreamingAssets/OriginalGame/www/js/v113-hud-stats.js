/* مسيرة نجم V113 — شريط إحصائيات الماتش تحت شريط النتيجة
   ---------------------------------------------------------------------------
   ملف مستقل: مفيش أي لمس لأي ملف قديم ولا للوجيك.
   بيقرا من الماتش نفسه (possF / shotsT / poss) وبيعرض في شريط صغير تحت
   شريط النتيجة: التسديدات، ومين معاه الكورة دلوقتي. (نسبة الاستحواذ اتشالت ١٢-١٢)
   بيختفي لوحده لما يبقى مفيش ماتش.
*/
(function () {
  'use strict';

  var el = null;

  var CSS = [
    '#mnStats{position:absolute;top:calc(max(9px,env(safe-area-inset-top)) + 44px);',
    '  right:max(14px,env(safe-area-inset-right));display:none;align-items:center;gap:7px;',
    '  height:21px;padding:0 8px;border-radius:7px;background:rgba(8,10,14,.62);',
    '  box-shadow:0 4px 14px rgba(0,0,0,.42),0 0 0 1px rgba(255,255,255,.09);',
    '  font:800 10.5px/1 Changa,system-ui,sans-serif;color:#DCE3EF;direction:rtl;',
    '  white-space:nowrap;letter-spacing:0;}',
    '#mnStats .ms-i{display:inline-flex;align-items:center;gap:4px;color:#AEB7C8;}',
    '#mnStats .ms-i b{color:#FFFFFF;font-weight:900;direction:ltr;font-variant-numeric:tabular-nums;}',
    '#mnStats .ms-sep{width:1px;height:11px;background:rgba(255,255,255,.16);flex:none;}',
    '#mnStats .ms-ball{display:inline-flex;align-items:center;gap:5px;color:#AEB7C8;}',
    '#mnStats .ms-ball em{width:8px;height:8px;border-radius:50%;flex:none;background:#6B7484;',
    '  box-shadow:0 0 0 1.5px rgba(255,255,255,.22);}',
    '#mnStats .ms-ball b{color:#FFFFFF;font-weight:900;}'
  ].join('\n');

  function build() {
    if (el && el.parentNode) return el;
    var hud = document.getElementById('hud');
    if (!hud) return null;
    if (!document.getElementById('v113CSS')) {
      var st = document.createElement('style');
      st.id = 'v113CSS';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    }
    el = document.createElement('div');
    el.id = 'mnStats';
    el.setAttribute('dir', 'rtl');
    hud.appendChild(el);
    return el;
  }

  function kitOf(t) {
    try { return (t && t.kit && t.kit[0]) || '#6B7484'; } catch (e) { return '#6B7484'; }
  }

  function tick() {
    try {
      var m = (typeof App !== 'undefined' && App) ? App.match : null;
      var box = build();
      if (!box) return;
      if (!m || !m.t || !m.t[0] || !m.t[1] || !m.score) { box.style.display = 'none'; return; }
      /* الشريط بيختفي وقت المقدمة والإعادة عشان ما يزحمش اللقطة */
      var ph = m.phase;
      if (ph === 'intro' || ph === 'replay') { box.style.display = 'none'; return; }
      /* (١٢-١٢) نسبة الاستحواذ اتشالت من شريط الماتش بقرار أيمن: «مش حلوة ومش مظبوطة» (كانت بتطلع ١٠٠٪ في التدريب) */
      var sh = m.shotsT || [0, 0];
      var own = (typeof m.poss === 'number') ? m.poss : -1;
      var ownerName = own === 0 ? (m.t[0].short || m.t[0].name)
                    : own === 1 ? (m.t[1].short || m.t[1].name) : 'حرة';
      var ownerKit = own === 0 ? kitOf(m.t[0]) : own === 1 ? kitOf(m.t[1]) : '#6B7484';
      var html =
        '<span class="ms-i">تسديدات <b>' + (sh[0] | 0) + ' - ' + (sh[1] | 0) + '</b></span>' +
        '<span class="ms-sep"></span>' +
        '<span class="ms-ball"><em style="background:' + ownerKit + '"></em>الكورة: <b>' + ownerName + '</b></span>';
      if (box.__h !== html) { box.innerHTML = html; box.__h = html; }
      box.style.display = 'flex';
    } catch (e) {}
  }

  function boot() {
    try {
      setInterval(tick, 400);
      tick();
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

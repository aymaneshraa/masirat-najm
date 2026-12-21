/* مسيرة نجم V109 — واجهة الماتش: قائمة الإيقاف + شاشة ما بين الشوطين
   ---------------------------------------------------------------------------
   1) قائمة الإيقاف: بتتحول لكارت مرتّب في وسط الشاشة — عنوان، سطر نتيجة وفريقين،
      أزرار بعرض واحد من غير قص مايل، وشكل أزرار التحكم في سطر، وزرار الانسحاب لوحده
      بلون خطر. مفيش سكرول على 800×360 (قبل كده كانت بتطلع برّه الشاشة).
   2) ما بين الشوطين: لما الشوط الأول يخلص الماتش بيقف ويظهر كارت فيه النتيجة
      والاستحواذ والتسديدات وزرار «ابدأ الشوط التاني». الشوط التاني مبيبدأش لوحده.

   إزاي الشوط التاني بيتأجل من غير أي لمس للوجيك:
   المحرك أصلاً بيعمل وقفة شوط (phase='half') بيعدّها بعدّاد جوّه update().
   أول ما بنشوف phase==='half' بنحط m.paused=true، و update() بترجع فوراً عند أول سطر
   فيها (if(this.paused)return)، فالعدّاد بيقف والماتش واقف زي ما هو. لما اللاعب يدوس
   الزر بنشيل paused وبس، والمحرك بيكمّل عدّاده وبيعمل انتقال الشوط العادي بتاعه
   (تبديل الاتجاه، رجوع اللياقة، ركلة البداية) — يعني كل اللوجيك القديم شغال زي ما هو
   في كل الأوضاع: الماتش السريع، الكأس، البطولات، كن مدرب، ومسيرة اللاعب.

   ملف مستقل: مفيش أي ملف قديم اتغيّر غير سطر تحميل واحد في index.html.
*/
(function () {
  'use strict';

  function app() { try { return (typeof App !== 'undefined' && App) ? App : null; } catch (e) { return null; } }
  var EN = !!(window.I18N && window.I18N.en);
  function T(ar, en) { return EN ? en : ar; }

  var CSS = [
    /* ================= قائمة الإيقاف ================= */
    '#pause{background:rgba(6,8,11,.74);padding:12px;}',
    '#pause.on{display:flex;}',
    '#pause .pcard{width:min(420px,92vw);max-height:96vh;overflow:auto;display:flex;flex-direction:column;',
    '  align-items:stretch;gap:5px;padding:11px 14px 12px;border-radius:14px;',
    '  background:linear-gradient(180deg,#181B22 0%,#0C0E12 100%);',
    '  box-shadow:0 26px 60px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.09);}',
    '#pause .pcard h2.ttl{margin:0;font-size:15.5px;line-height:1.2;text-align:center;color:#EEF2FF;letter-spacing:.02em;}',
    '#pause .pcard .phead{display:flex;align-items:center;justify-content:center;gap:9px;direction:ltr;',
    '  padding:3px 0 6px;margin-bottom:0;border-bottom:1px solid rgba(255,255,255,.09);}',
    '#pause .pcard .phead .ph-t{font-size:12px;font-weight:800;color:#B9C2D4;letter-spacing:.05em;',
    '  max-width:34%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '#pause .pcard .phead .ph-s{font-size:17px;font-weight:900;color:#FFF;font-variant-numeric:tabular-nums;',
    '  background:rgba(255,255,255,.10);border-radius:6px;padding:1px 10px;letter-spacing:.06em;}',
    '#pause .pcard .phead .ph-c{font-size:11px;font-weight:800;color:#F4BD32;font-variant-numeric:tabular-nums;',
    '  background:rgba(244,189,50,.13);border-radius:5px;padding:1px 7px;}',
    '#pause .pcard .btn{width:100%;justify-content:center;clip-path:none;border-radius:10px;',
    '  min-height:34px;padding:0 14px;font-size:13.5px;letter-spacing:.01em;}',
    '#pause .pcard .btn.ghost{background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);}',
    '#pause .pcard .field{display:flex;align-items:center;justify-content:space-between;gap:10px;',
    '  padding:5px 2px 0;margin-top:1px;border-top:1px solid rgba(255,255,255,.08);}',
    '#pause .pcard .field label{font-size:11.5px;font-weight:700;color:#AEB7C8;margin:0;}',
    '#pause .pcard .seg{display:flex;gap:5px;}',
    '#pause .pcard .seg button{min-height:26px;padding:0 12px;border-radius:8px;border:none;cursor:pointer;',
    '  font-size:12px;font-weight:800;background:rgba(255,255,255,.07);color:#D7DEEC;clip-path:none;}',
    '#pause .pcard .seg button.on{background:#F4BD32;color:#0B1016;}',
    '#pause .pcard #paQuit{margin-top:3px;min-height:30px;font-size:12px;font-weight:800;',
    '  background:rgba(229,57,53,.14);color:#FF8A85;box-shadow:inset 0 0 0 1px rgba(229,57,53,.42);}',
    '#pause .pcard #paQuit:hover{background:rgba(229,57,53,.24);}',
    '#pause .pcard #helpP{width:100%;}',
    /* اللوحة الأصلية position:fixed على الشاشة كلها، فجوه الكارت بقت في المكان العادي */
    '#pause .pcard #subPanel{position:static;inset:auto;width:100%;max-height:calc(96vh - 118px);',
    '  overflow:auto;-webkit-overflow-scrolling:touch;padding:0;border:0;border-radius:0;',
    '  background:transparent;box-shadow:none;text-align:start;}',
    /* لوحة التبديلات: عمودين بيدخلوا جوه الكارت، والصفوف بتقص الاسم بدل ما تطلع برّه */
    '#pause .pcard #subPanel .subcols{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 8px;}',
    '#pause .pcard #subPanel .subcol{min-width:0;}',
    '#pause .pcard #subPanel .subrow .sr,#pause .pcard #subPanel .subrow .ss{flex:none;}',
    '#pause .pcard #subPanel .subrow{min-width:0;padding:0 6px;font-size:10.5px;line-height:1.25;}',
    '#pause .pcard #subPanel .subrow .sn{min-width:0;}',
    '#pause .pcard #subPanel .subh{font-size:9.5px;margin:1px 0;}',
    '#pause .pcard #subPanel .subhead .ttl{font-size:12.5px !important;}',
    '#pause .pcard #subPanel .subhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px;}',
    '#pause .pcard #subPanel .subhead .ttl{flex:1;min-width:0;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px !important;line-height:24px;font-weight:700;color:#f2f5f9;}',
    '#pause .pcard #subPanel .subx{width:auto;flex:none;min-height:24px;font-size:11px;padding:0 12px;clip-path:none;border-radius:8px;}',
    /* اللوحة مفتوحة: بتاخد الكارت لوحدها وبتسكرول جواها */
    '#pause .pcard.subs .phead,#pause .pcard.subs .field,#pause .pcard.subs #paQuit,',
    '#pause .pcard.subs #paHelp,#pause .pcard.subs #paSubs{display:none;}',
    '#pause .pcard.subs{align-self:center;height:auto;justify-content:flex-start;}',
    '#pause .pcard.subs #paRes{min-height:30px;font-size:12.5px;}',
    '#pause .pcard.subs #subPanel{margin-top:6px;flex:1 1 auto;min-height:0;}',
    '#pause .pcard.subs #subPanel{max-height:calc(96vh - 118px);overflow:auto;-webkit-overflow-scrolling:touch;}',

    /* ================= ما بين الشوطين ================= */
    '#halfPause{position:absolute;inset:0;z-index:38;display:none;align-items:center;justify-content:center;',
    '  background:rgba(6,8,11,.76);pointer-events:auto;}',
    '#halfPause.on{display:flex;}',
    '#halfPause .hp-card{width:min(420px,92vw);max-height:92vh;overflow:auto;display:flex;flex-direction:column;',
    '  align-items:stretch;gap:8px;padding:16px 18px;border-radius:15px;text-align:center;',
    '  background:linear-gradient(180deg,#181B22 0%,#0C0E12 100%);',
    '  box-shadow:0 26px 60px rgba(0,0,0,.62),0 0 0 1px rgba(255,255,255,.09);}',
    '#halfPause .hp-kicker{font-size:12px;font-weight:800;letter-spacing:.14em;color:#F4BD32;text-transform:uppercase;}',
    '#halfPause .hp-score{display:flex;align-items:center;justify-content:center;gap:10px;padding:2px 0 6px;direction:ltr;}',
    '#halfPause .hp-score .hp-t{font-size:13px;font-weight:800;color:#C3CBDC;max-width:34%;overflow:hidden;',
    '  text-overflow:ellipsis;white-space:nowrap;}',
    '#halfPause .hp-score b{font-size:26px;font-weight:900;color:#FFF;font-variant-numeric:tabular-nums;',
    '  background:rgba(255,255,255,.09);border-radius:8px;padding:2px 14px;letter-spacing:.06em;}',
    '#halfPause .hp-stats{display:flex;flex-direction:column;gap:5px;margin:2px 0 4px;',
    '  border-top:1px solid rgba(255,255,255,.09);border-bottom:1px solid rgba(255,255,255,.09);padding:8px 0;}',
    '#halfPause .hp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;',
    '  font-size:12px;color:#AEB7C8;font-weight:700;}',
    '#halfPause .hp-row b{color:#EEF2FF;font-weight:800;font-variant-numeric:tabular-nums;}',
    '#halfPause .hp-btn{margin-top:4px;min-height:44px;border:none;border-radius:10px;cursor:pointer;',
    '  font-size:15px;font-weight:900;color:#0B1016;background:linear-gradient(180deg,#FFD469,#F4BD32);',
    '  box-shadow:0 6px 16px rgba(244,189,50,.25);}',
    '#halfPause .hp-btn:active{transform:scale(.985);}'
  ].join('\n');

  function inject() {
    try {
      if (document.getElementById('v109Style')) return;
      var s = document.createElement('style');
      s.id = 'v109Style';
      s.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
  }

  /* ---------- كارت قائمة الإيقاف ---------- */
  function wrapPause() {
    try {
      var p = document.getElementById('pause');
      if (!p || p.querySelector('.pcard')) return;
      var card = document.createElement('div');
      card.className = 'pcard';
      while (p.firstChild) card.appendChild(p.firstChild);
      var head = document.createElement('div');
      head.className = 'phead';
      head.innerHTML = '<span class="ph-t"></span><span class="ph-s">0 - 0</span><span class="ph-t"></span><span class="ph-c"></span>';
      var ttl = card.querySelector('h2.ttl');
      if (ttl && ttl.nextSibling) card.insertBefore(head, ttl.nextSibling);
      else card.insertBefore(head, card.firstChild);
      p.appendChild(card);
    } catch (e) {}
  }

  function fillPauseHead() {
    try {
      var m = app() && app().match;
      var p = document.getElementById('pause');
      if (!m || !p) return;
      var h = p.querySelector('.phead');
      if (!h) return;
      var a = m.t[0], b = m.t[1];
      h.querySelectorAll('.ph-t')[0].textContent = a.short || a.name || '';
      h.querySelectorAll('.ph-t')[1].textContent = b.short || b.name || '';
      h.querySelector('.ph-s').textContent = m.score[0] + ' - ' + m.score[1];
      h.querySelector('.ph-c').textContent = m.clock();
    } catch (e) {}
  }

  /* ---------- ما بين الشوطين ---------- */
  var halfEl = null, halfOpen = false;
  /* استراحة مقفولة: لكل ماتش ولكل شوط. الـwatcher ما يقدرش يلغيها. */
  var dismissedM = null, dismissedHalf = -1;
  function isDismissed(m) { return dismissedM === m && dismissedHalf === m.half; }

  function buildHalf() {
    if (halfEl && halfEl.parentNode) return halfEl;
    var host = document.getElementById('hud') || document.body;
    halfEl = document.createElement('div');
    halfEl.id = 'halfPause';
    halfEl.setAttribute('dir', EN ? 'ltr' : 'rtl');
    halfEl.innerHTML = '<div class="hp-card"><div class="hp-kicker"></div>' +
      '<div class="hp-score"><span class="hp-t"></span><b>0 - 0</b><span class="hp-t"></span></div>' +
      '<div class="hp-stats"></div><button class="hp-btn" type="button"></button></div>';
    halfEl.querySelector('.hp-btn').addEventListener('click', function () { startNextHalf(); });
    host.appendChild(halfEl);
    return halfEl;
  }

  function openHalf(m) {
    var el = buildHalf();
    var extra = m.half === 3;
    el.querySelector('.hp-kicker').textContent = extra
      ? T('نهاية الشوط الإضافي الأول', 'End of first extra time')
      : T('نهاية الشوط الأول', 'Half-time');
    var a = m.t[0], b = m.t[1];
    el.querySelectorAll('.hp-t')[0].textContent = a.short || a.name || '';
    el.querySelectorAll('.hp-t')[1].textContent = b.short || b.name || '';
    el.querySelector('.hp-score b').textContent = m.score[0] + ' - ' + m.score[1];
    var rows = '';
    try {
      var pf = m.possF || [0, 0], tot = (pf[0] + pf[1]) || 1;
      var hp = Math.round(pf[0] / tot * 100), ap = 100 - hp;
      rows += '<div class="hp-row"><span>' + T('الاستحواذ', 'Possession') + '</span><b>' + hp + '% - ' + ap + '%</b></div>';
      var sh = m.shotsT || [0, 0];
      rows += '<div class="hp-row"><span>' + T('التسديدات', 'Shots') + '</span><b>' + (sh[0] | 0) + ' - ' + (sh[1] | 0) + '</b></div>';
    } catch (e) {}
    el.querySelector('.hp-stats').innerHTML = rows;
    el.querySelector('.hp-btn').textContent = extra
      ? T('ابدأ الشوط الإضافي التاني', 'Start second extra time')
      : T('ابدأ الشوط التاني', 'Start second half');
    el.classList.add('on');
    halfOpen = true;
    try { m.paused = true; } catch (e) {}
  }

  function closeHalf() {
    halfOpen = false;
    try { if (halfEl) halfEl.classList.remove('on'); } catch (e) {}
  }

  /* الدوسة على «ابدأ الشوط التاني» بتعمل الانتقال بنفسها — من غير أي عدّاد ومن غير
     ما نستنى المحرك. بنقصّ عدّاد المحرك لصفر وبننده update(0) مرة واحدة، فالمحرك
     بينفّذ نفس كود انتقال الشوط اللي بينفّذه لما عدّاده يخلص (تبديل الجهات،
     الكيك أوف، الوقت). لو المحرك لأي سبب مرجعش، بنعمل نفس الخطوات بالإيد.
     idempotent: بعد أول دوسة phase بيبقى 'kickoff'، فأي دوسة تانية (حتى في نفس
     اللحظة) بتلاقي phase مش 'half' ومبتعملش حاجة — مفيش شوط بيتخطى ولا انتقال
     بيتنفّذ مرتين. */
  function startNextHalf() {
    var m = app() && app().match;
    if (!m) return;
    dismissedM = m;
    dismissedHalf = m.half;
    closeHalf();
    try { m.paused = false; } catch (e) {}
    if (m.phase !== 'half') return;
    try { m.pt = 0; m.update(0); } catch (e) {}
    if (m.phase === 'half') {
      try {
        var nh = m.half + 1;
        m.half = nh; m.ht = 0; m.addShown = 0;
        for (var i = 0; i < m.t.length; i++) {
          var t = m.t[i]; t.dir *= -1;
          t.gkKit = t.dir === 1 ? '#26A69A' : '#F06292'; t._c = null;
        }
        for (var j = 0; j < m.all.length; j++) m.all[j].stam = Math.min(100, m.all[j].stam + 14);
        m.kickoff(nh % 2 === 0 ? 1 - m.firstKick : m.firstKick);
      } catch (e) {}
    }
  }

  function tick() {
    try {
      var m = app() && app().match;
      if (!m || m.demo) { if (halfOpen) closeHalf(); return; }
      var atBreak = m.phase === 'half' && (m.half === 1 || m.half === 3);
      if (atBreak) {
        if (isDismissed(m)) {
          /* الاستراحة دي اتقفلت بالزرار: ممنوع نفتح الكارت تاني أو نوقف الماتش. */
          if (halfOpen) closeHalf();
        } else if (!halfOpen) openHalf(m);
        else if (!m.paused) { /* أي حاجة رجّعت الماتش شغال: نوقف تاني ونقفل قائمة الإيقاف */
          m.paused = true;
          var p = document.getElementById('pause');
          if (p && p.classList.contains('on')) p.classList.remove('on');
        }
      } else if (halfOpen) closeHalf();
      /* شبكة أمان: بانر المحرك (زي «نهاية الشوط الأول») بيمشي بلحظة life بتعدّ مع
         وقت اللعب. لو الجهاز ضعيف والرسم مش لحق يشيله من الشاشة، بنشيله إحنا خلال
         150ms بعد ما المحرك يخلّصه — نفس قاعدة hud() بالظبط (مفيش بانر = مخفي). */
      var bnEl = document.getElementById('banner');
      if (bnEl && !m.banner && bnEl.className.indexOf('on') === 0) bnEl.className = '';

      var p2 = document.getElementById('pause');
      if (p2 && p2.classList.contains('on')) {
        fillPauseHead();
        var card = p2.querySelector('.pcard'), sp = document.getElementById('subPanel');
        if (card && sp) card.classList.toggle('subs', sp.style.display === 'block');
      }
    } catch (e) {}
  }

  inject();
  wrapPause();
  try { setInterval(tick, 150); } catch (e) {}
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { inject(); wrapPause(); });
  }
})();

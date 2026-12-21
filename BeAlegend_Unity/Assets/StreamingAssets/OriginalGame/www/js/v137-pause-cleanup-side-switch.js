/* مسيرة نجم V137 — ترتيب الإيقاف وإعدادات مختصرة واختيار الجانبين
   - بطاقة النتيجة العلوية هي المكان الوحيد لأسماء الفريقين والنتيجة.
   - استبدال مدخل إحصائيات المباراة في قائمة الإيقاف بمدخل إدارة الفريق.
   - الإبقاء على لمحة سريعة، ثم إعدادات وخروج فقط في الصف السفلي.
   - إعدادات الإيقاف تعرض التحكم والصوت والكاميرا فقط، وتعيد باقي الإعدادات
     كما كانت عند الرجوع إلى المباراة أو فتح الإعدادات العادية لاحقًا.
   - اختيار الجانبين متاح للمباراة الودية فقط؛ ممنوع في الكأس/البطولات/المسيرة/المدرب/التدريب.
   لا تغيير في core.js أو rig.js أو ملفات أوزان اليد V109.
*/
(function () {
  'use strict';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function A() { try { return (typeof App !== 'undefined' && App) ? App : (window.App || null); } catch (e) { return window.App || null; } }
  function EN() { try { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); } catch (e) { return false; } }
  function T(ar, en) { return EN() ? en : ar; }
  function toast(msg) { try { if (typeof window.toast === 'function') window.toast(msg); } catch (e) {} }
  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function card() {
    var p = $('pause');
    return p ? (p.querySelector(':scope > .pcard') || p.querySelector('.pcard')) : null;
  }

  var CSS = [
    /* Main pause layout: one scoreboard, one team-management entry, one quick snapshot. */
    '#pause.v137pause:not(.v134management) .pcard{display:grid!important;box-sizing:border-box!important;',
    'width:min(748px,95vw)!important;max-width:95vw!important;max-height:92vh!important;',
    'padding:9px!important;gap:7px!important;overflow:auto!important;align-items:stretch!important;',
    'grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;',
    'grid-template-rows:auto 39px 39px minmax(54px,1fr) 34px!important;',
    'grid-template-areas:"hero hero" "manager manager" "switch resume" "summary summary" "settings quit"!important}',
    '#pause.v137pause:not(.v134management) #v126Hero{grid-area:hero!important;grid-column:1/-1!important;margin:0!important}',
    '#pause.v137pause:not(.v134management) #v126Summary{grid-area:summary!important;grid-column:1/-1!important;min-height:0!important}',
    '#pause.v137pause:not(.v134management) #v125StatsBtn,#pause.v137pause:not(.v134management) #paSubs,#pause.v137pause:not(.v134management) #paHelp,',
    '#pause.v137pause:not(.v134management) #paTactics,#pause.v137pause:not(.v134management) #paRoles,#pause.v137pause:not(.v134management) #v121side,#pause.v137pause:not(.v134management) #v121cam,',
    '#pause.v137pause:not(.v134management) #helpP{display:none!important}',
    '#pause.v137pause:not(.v134management) #paTeamManagement{grid-area:manager!important;grid-column:1/-1!important;',
    'display:flex!important;align-items:center;justify-content:center;min-height:39px!important;width:100%!important;',
    'margin:0!important;padding:5px 10px!important;border-radius:10px!important;',
    'border:1px solid rgba(117,185,158,.4)!important;',
    'background:linear-gradient(110deg,rgba(49,116,94,.36),rgba(255,255,255,.055))!important;',
    'color:#E6F4EC!important;font:900 12px Changa,system-ui,sans-serif!important}',
    '#pause.v137pause:not(.v134management) #paTeamManagement:before{content:"♟";font-size:15px;margin-inline-end:8px;color:#DCC27A}',
    '#pause.v137pause:not(.v134management) #v137SideSwitch{grid-area:switch!important;display:flex;align-items:center;justify-content:center;',
    'min-width:0;min-height:39px!important;width:100%!important;margin:0!important;padding:5px 8px!important;',
    'border:1px solid rgba(209,190,127,.36)!important;border-radius:10px!important;',
    'background:linear-gradient(110deg,rgba(198,164,87,.16),rgba(255,255,255,.045))!important;',
    'color:#F3E5B7!important;font:900 11px Changa,system-ui,sans-serif!important;',
    'touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#pause.v137pause:not(.v134management) #v137SideSwitch:before{content:"⇄";font-size:16px;margin-inline-end:7px;color:#E8C96E}',
    '#pause.v137pause:not(.v134management) #paRes{grid-area:resume!important;min-height:39px!important;width:100%!important;',
    'margin:0!important;border-radius:10px!important;font-size:12px!important}',
    '#pause.v137pause:not(.v134management) #paSettings{grid-area:settings!important;min-height:34px!important;width:100%!important;',
    'margin:0!important;border-radius:9px!important;font-size:10px!important}',
    '#pause.v137pause:not(.v134management) #paQuit{grid-area:quit!important;min-height:34px!important;width:100%!important;',
    'margin:0!important;border-radius:9px!important;font-size:10px!important}',
    '#pause.v137pause:not(.v134management) .pcard>.field{display:none!important}',
    '#pause.v137pause:not(.v134management).v137-no-side .pcard{grid-template-areas:"hero hero" "manager manager" "resume resume" "summary summary" "settings quit"!important}',
    '#pause.v137pause:not(.v134management).v137-no-side #v137SideSwitch{display:none!important}',
    '@media(max-width:620px){#pause.v137pause:not(.v134management) .pcard{width:97vw!important;padding:7px!important;gap:6px!important;',
    'grid-template-rows:auto 37px 37px minmax(50px,1fr) 33px!important}',
    '#pause.v137pause:not(.v134management) #paTeamManagement,#pause.v137pause:not(.v134management) #v137SideSwitch,#pause.v137pause:not(.v134management) #paRes{min-height:37px!important}}',
    '@media(max-height:430px){#pause.v137pause:not(.v134management) .pcard{max-height:91vh!important;padding:6px!important;gap:5px!important;',
    'grid-template-rows:auto 33px 33px minmax(42px,1fr) 30px!important}',
    '#pause.v137pause:not(.v134management) #paTeamManagement,#pause.v137pause:not(.v134management) #v137SideSwitch,#pause.v137pause:not(.v134management) #paRes{min-height:33px!important}',
    '#pause.v137pause:not(.v134management) #paSettings,#pause.v137pause:not(.v134management) #paQuit{min-height:30px!important}}',

    /* Pause-only settings: exactly Controls, Sound and Camera. */
    '#scr-settings.v137-pause-only .topbar{min-height:34px!important;margin-bottom:6px!important}',
    '#scr-settings.v137-pause-only .topbar .ttl{font-size:17px!important;color:#E8C96E!important}',
    '#scr-settings.v137-pause-only #setFb,#scr-settings.v137-pause-only #setPriv{display:none!important}',
    '#scr-settings.v137-pause-only .setwrap{display:flex!important;flex-direction:column!important;gap:7px!important;min-height:0!important}',
    '#scr-settings.v137-pause-only .settabs{display:flex!important;flex-direction:row!important;direction:rtl!important;',
    'width:100%!important;flex:0 0 auto!important;gap:6px!important}',
    '#scr-settings.v137-pause-only .settabs button{display:block!important;flex:1 1 0!important;min-width:0!important;',
    'min-height:36px!important;padding:4px 5px!important;border-radius:8px!important;font-size:11px!important}',
    '#scr-settings.v137-pause-only .settabs button:nth-child(1),#scr-settings.v137-pause-only .settabs button:nth-child(5){display:none!important}',
    '#scr-settings.v137-pause-only .settabs button:nth-child(2){order:1!important}',
    '#scr-settings.v137-pause-only .settabs button:nth-child(4){order:2!important}',
    '#scr-settings.v137-pause-only .settabs button:nth-child(3){order:3!important}',
    '#scr-settings.v137-pause-only .setpanes{display:block!important;flex:1 1 auto!important;min-height:0!important;',
    'width:100%!important;overflow:auto!important;padding:7px 9px!important}',
    '#scr-settings.v137-pause-only .setpane:nth-child(1),#scr-settings.v137-pause-only .setpane:nth-child(5){display:none!important}',
    '#scr-settings.v137-pause-only .setpane:nth-child(3)>:not(.v137-camera-field){display:none!important}',
    '#scr-settings.v137-pause-only .setpane:nth-child(3)>.v137-camera-field{display:flex!important}',
    '#scr-settings.v137-pause-only .setpane .field{gap:4px 8px!important;margin-bottom:6px!important}',
    '#scr-settings.v137-pause-only .setpane .field>label{font-size:11px!important;line-height:1.35!important}',
    '#scr-settings.v137-pause-only .setpane .seg button{min-height:31px!important;padding:3px 7px!important;font-size:10.5px!important}',
    '#scr-settings.v137-pause-only .setpane .field input[type=range]{min-height:28px!important}',
    '@media(max-height:430px){#scr-settings.v137-pause-only .settabs button{min-height:31px!important}',
    '#scr-settings.v137-pause-only .setpanes{padding:5px 7px!important}',
    '#scr-settings.v137-pause-only .setpane .field{margin-bottom:3px!important}',
    '#scr-settings.v137-pause-only .setpane .seg button{min-height:28px!important}}'
  ].join('\n');

  function injectCSS() {
    if ($('v137PauseCleanupCSS')) return;
    var s = document.createElement('style');
    s.id = 'v137PauseCleanupCSS';
    s.appendChild(document.createTextNode(CSS));
    document.head.appendChild(s);
  }

  /* Friendly-only guard. Do not trust App.quick alone: it can be left over from another mode. */
  function isFriendlyQuick() {
    try {
      var a = A(), m = a && a.match;
      if (!a || !m || !m.human || !Array.isArray(m.t) || !m.t[0] || !m.t[1]) return false;
      if (a.c) return false;
      try { if (window.MNTrain && window.MNTrain.state && window.MNTrain.state.on) return false; } catch (e) {}
      if (window.__v122 && typeof window.__v122.mode === 'function' && window.__v122.mode() === 'legend') return false;
      var modes = [a.mode, m.mode, window.__MN_MODE].map(function (v) { return String(v || '').toLowerCase().trim(); }).filter(Boolean);
      var blocked = ['cup', 'coach', 'tournament', 'continental', 'career', 'train', 'legend'];
      if (modes.some(function (v) { return blocked.indexOf(v) >= 0; })) return false;
      if (modes.some(function (v) { return v !== 'quick'; })) return false;
      var explicitQuick = modes.indexOf('quick') >= 0 || a.quick === true;
      if (!explicitQuick) return false;
      var comp = String(m.comp || '').toLowerCase();
      var friendly = /ماتش\s*ودي|مباراة\s*ودية|ودية|friendly/.test(comp);
      return friendly;
    } catch (e) { return false; }
  }

  function syncSideButton() {
    var p = $('pause'), b = $('v137SideSwitch');
    if (!p || !b) return;
    var allowed = isFriendlyQuick();
    p.classList.toggle('v137-no-side', !allowed);
    b.style.display = allowed ? 'flex' : 'none';
    b.disabled = !allowed;
    b.setAttribute('aria-hidden', allowed ? 'false' : 'true');
    b.setAttribute('aria-label', T('اختيار الجانبين — للمباراة الودية فقط', 'Choose sides — friendly matches only'));
  }

  function makeSideSwitch() {
    var c = card();
    if (!c) return null;
    var b = $('v137SideSwitch');
    if (!b) {
      b = el('button', 'btn ghost', T('اختيار الجانبين', 'Choose sides'));
      b.id = 'v137SideSwitch';
      b.type = 'button';
      var resume = $('paRes');
      if (resume && resume.parentNode === c) c.insertBefore(b, resume);
      else c.appendChild(b);
    }
    b.textContent = T('اختيار الجانبين', 'Choose sides');
    if (!b.__v137Bound) {
      b.__v137Bound = true;
      b.addEventListener('click', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (!isFriendlyQuick()) {
          syncSideButton();
          toast(T('اختيار الجانبين متاح في المباراة الودية فقط.', 'Side selection is available in friendly matches only.'));
          return;
        }
        var a = A(), m = a && a.match, h = m && m.human;
        if (!h) return;
        var next = Number(h.team) === 1 ? 0 : 1;
        try { if (window.__v121 && typeof window.__v121.refresh === 'function') window.__v121.refresh(); } catch (err) {}
        var row = $('v121side');
        var target = row && row.querySelector('button[data-s="' + next + '"]');
        if (target) {
          /* Reuse the established V121 side-switch path; do not duplicate its input reset logic. */
          target.click();
          syncSideButton();
        } else {
          toast(T('تعذّر تبديل الجانب الآن. أعد فتح قائمة الإيقاف.', 'Could not switch sides now. Reopen the pause menu.'));
        }
      });
    }
    syncSideButton();
    return b;
  }

  function guardLegacySideRow() {
    var row = $('v121side');
    if (!row || row.__v137Guarded) return;
    row.__v137Guarded = true;
    row.addEventListener('click', function (e) {
      var sideBtn = e.target && e.target.closest ? e.target.closest('button[data-s]') : null;
      if (!sideBtn) return;
      if (!isFriendlyQuick()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        toast(T('تبديل الجانب ممنوع في هذا الوضع.', 'Side switching is disabled in this mode.'));
      }
    }, true);
  }

  function hideLegacyDuplicateEntries() {
    var stats = $('v125StatsBtn');
    if (stats) stats.style.display = 'none';
    var side = $('v121side'); if (side) side.style.display = 'none';
    var cam = $('v121cam'); if (cam) cam.style.display = 'none';
    var subs = $('paSubs'); if (subs) subs.style.display = 'none';
    var help = $('paHelp'); if (help) help.style.display = 'none';
  }

  /* Pause-only settings reuses the real settings controls and their original handlers. */
  function settingsScreen() { return $('scr-settings'); }
  function cameraFields() {
    var s = settingsScreen();
    if (!s) return;
    var panes = s.querySelectorAll('.setpane');
    var graphics = panes && panes[2];
    if (!graphics) return;
    Array.prototype.forEach.call(graphics.children, function (node) {
      if (!node || !node.classList || !node.classList.contains('field')) {
        if (node && node.classList) node.classList.remove('v137-camera-field');
        return;
      }
      var label = node.querySelector('label');
      var text = label ? String(label.textContent || '').toLowerCase() : '';
      var isCamera = !!node.querySelector('#camH,#camZ') ||
        text.indexOf('زاوية الكاميرا') >= 0 || text.indexOf('تتبع الكاميرا') >= 0 ||
        text.indexOf('camera angle') >= 0 || text.indexOf('camera tracking') >= 0;
      node.classList.toggle('v137-camera-field', isCamera);
    });
  }
  function restoreSettingsLabels() {
    var s = settingsScreen();
    if (!s) return;
    var tabs = s.querySelectorAll('.settabs button');
    if (tabs[2] && tabs[2].dataset.v137OriginalText != null) {
      tabs[2].textContent = tabs[2].dataset.v137OriginalText;
      delete tabs[2].dataset.v137OriginalText;
    }
    var title = s.querySelector('.topbar .ttl');
    if (title && title.dataset.v137OriginalText != null) {
      title.textContent = title.dataset.v137OriginalText;
      delete title.dataset.v137OriginalText;
    }
    s.classList.remove('v137-pause-only');
  }
  function activatePauseSettings() {
    var s = settingsScreen(), a = A();
    if (!s || !a || !a._v127PauseSettings) return;
    var tabs = s.querySelectorAll('.settabs button');
    if (!tabs || tabs.length < 5) return;
    s.classList.add('v137-pause-only');
    if (tabs[2].dataset.v137OriginalText == null) tabs[2].dataset.v137OriginalText = tabs[2].textContent;
    tabs[2].textContent = T('الكاميرا', 'Camera');
    var title = s.querySelector('.topbar .ttl');
    if (title && title.dataset.v137OriginalText == null) title.dataset.v137OriginalText = title.textContent;
    if (title) title.textContent = T('إعدادات المباراة', 'Match settings');
    cameraFields();
    /* Keep the original app.js tab click handlers and data-bound settings controls. */
    if (tabs[1]) tabs[1].click();
  }

  function bindSettingsEntry() {
    var b = $('paSettings');
    if (b && !b.__v137SettingsBound) {
      b.__v137SettingsBound = true;
      b.addEventListener('click', function () { setTimeout(activatePauseSettings, 30); }, true);
    }
    var back = $('setBack');
    if (back && !back.__v137BackBound) {
      back.__v137BackBound = true;
      back.addEventListener('click', function () { restoreSettingsLabels(); }, true);
    }
    if (!document.__v137SettingsKeyBound) {
      document.__v137SettingsKeyBound = true;
      document.addEventListener('keydown', function (e) {
        var s = settingsScreen();
        if (!s || !s.classList.contains('v137-pause-only')) return;
        if (e.key === 'Escape' || e.key === 'Backspace') {
          e.preventDefault();
          var backBtn = $('setBack');
          if (backBtn) backBtn.click();
        }
      }, true);
    }
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    var p = $('pause');
    if (p) p.classList.add('v137pause');
    try { if (window.__V134TEAM && typeof window.__V134TEAM.boot === 'function') window.__V134TEAM.boot(); } catch (e) {}
    try { makeSideSwitch(); } catch (e) {}
    try { guardLegacySideRow(); } catch (e) {}
    try { hideLegacyDuplicateEntries(); } catch (e) {}
    try { bindSettingsEntry(); } catch (e) {}
    try { syncSideButton(); } catch (e) {}
  }

  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 300); });
  /* Pause screens are rebuilt by earlier UI layers. Keep presentation and mode gate synchronized. */
  if (!window.__MN_V137_TIMER) {
    window.__MN_V137_TIMER = setInterval(function () {
      var p = $('pause');
      if (!p) return;
      if (p.classList.contains('on')) {
        makeSideSwitch();
        guardLegacySideRow();
        hideLegacyDuplicateEntries();
        syncSideButton();
      }
    }, 420);
  }

  window.__V137Pause = {
    isFriendlyQuick: isFriendlyQuick,
    syncSideButton: syncSideButton,
    activatePauseSettings: activatePauseSettings,
    restoreSettingsLabels: restoreSettingsLabels
  };
})();

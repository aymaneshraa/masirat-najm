/* مسيرة نجم V134 — إدارة الفريق الموحدة
   تجمع أدوار اللاعبين (V131) والتكتيكات (V130) والتبديلات (V128)
   في قسم واحد داخل قائمة الإيقاف. لا تستبدل محركات الأنظمة الأصلية؛
   تعيد استخدام واجهاتها ولوحاتها وأزرار تطبيقها كما هي.
   V109 hand-safe baseline remains untouched.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function app() { try { return (typeof App !== 'undefined' && App) ? App : (window.App || null); } catch (e) { return window.App || null; } }
  function en() { try { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); } catch (e) { return false; } }
  function T(ar, english) { return en() ? english : ar; }
  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function toast(msg) { try { if (typeof window.toast === 'function') window.toast(msg); } catch (e) {} }
  function card() {
    var p = $('pause');
    return p ? (p.querySelector(':scope > .pcard') || p.querySelector('.pcard')) : null;
  }

  var activeTab = 'tactics';
  var subsRefreshTimer = null;
  var CSS = [
    /* Pause menu: three separate actions become one full-width Team Management entry. */
    '#pause.v134ready .pcard{display:grid!important;width:min(780px,97vw)!important;max-width:97vw!important;',
    'max-height:94vh!important;overflow:auto!important;padding:11px!important;gap:7px!important;',
    'grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;',
    'grid-template-rows:auto 40px 40px minmax(58px,1fr) 38px 34px!important;',
    'grid-template-areas:"hero hero" "side statsbtn" "cam resume" "summary summary" "help manager" "settings quit"!important}',
    '#pause.v134ready #paSubs,#pause.v134ready #paTactics,#pause.v134ready #paRoles{display:none!important}',
    '#pause.v134ready #subPanel,#pause.v134ready #v130TacticsPanel,#pause.v134ready #v131RolesPanel{display:none}',
    '#pause.v134ready #paTeamManagement{grid-area:manager!important;display:flex!important;align-items:center;justify-content:center;',
    'min-height:38px!important;width:100%!important;margin:0!important;border-radius:10px!important;',
    'border:1px solid rgba(117,185,158,.38)!important;background:linear-gradient(110deg,rgba(49,116,94,.34),rgba(255,255,255,.055))!important;',
    'color:#E6F4EC!important;font:900 12px Changa,system-ui,sans-serif!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)!important}',
    '#pause.v134ready #paTeamManagement:before{content:"♟";font-size:16px;margin-inline-end:9px;color:#DCC27A}',
    '#pause.v134ready #paHelp{grid-area:help!important;min-height:38px!important}',
    '#pause.v134ready #paSettings{grid-area:settings!important;min-height:34px!important}',
    '#pause.v134ready #paQuit{grid-area:quit!important;min-height:34px!important}',
    '#pause.v134ready .pcard>.field{display:none!important}',
    '@media(max-height:430px){#pause.v134ready .pcard{max-height:92vh!important;padding:7px!important;gap:5px!important;',
    'grid-template-rows:auto 34px 34px minmax(48px,1fr) 32px 30px!important}}',

    /* Unified panel shell. All three original feature panels are embedded as-is. */
    '#pause.v134management .pcard{display:flex!important;flex-direction:column!important;align-items:stretch!important;',
    'justify-content:flex-start!important;width:min(920px,97vw)!important;max-width:97vw!important;',
    'max-height:93vh!important;min-height:0!important;overflow:hidden!important;padding:11px!important;gap:9px!important}',
    '#pause.v134management .pcard>*:not(#v134TeamManagementPanel){display:none!important}',
    '#pause.v134management #v134TeamManagementPanel{display:flex!important}',
    '#v134TeamManagementPanel{display:none;flex-direction:column;gap:9px;width:100%;min-width:0;min-height:0;',
    'max-height:90vh;color:#EEF3F4;direction:rtl;font-family:Changa,system-ui,sans-serif}',
    '#v134TeamManagementPanel button{touch-action:manipulation;-webkit-tap-highlight-color:transparent;cursor:pointer}',
    '#v134TeamManagementPanel .v134-head{display:flex;align-items:center;justify-content:space-between;gap:10px;',
    'padding:0 1px 8px;border-bottom:1px solid rgba(255,255,255,.1)}',
    '#v134TeamManagementPanel .v134-title{display:flex;flex-direction:column;gap:1px;min-width:0}',
    '#v134TeamManagementPanel .v134-title strong{font-size:17px;font-weight:900;color:#E8C96E}',
    '#v134TeamManagementPanel .v134-title small{font-size:9px;color:#9EAFB1}',
    '#v134TeamManagementPanel .v134-back{min-height:34px;border:1px solid rgba(255,255,255,.12);border-radius:9px;',
    'padding:5px 12px;background:rgba(255,255,255,.07);color:#E9EFF0;font:800 10px Changa,system-ui,sans-serif;white-space:nowrap}',
    '#v134TeamManagementPanel .v134-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}',
    '#v134TeamManagementPanel .v134-tab{min-width:0;min-height:39px;border-radius:10px;',
    'border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.045);color:#C5D1D2;',
    'font:800 11px Changa,system-ui,sans-serif;padding:5px 7px}',
    '#v134TeamManagementPanel .v134-tab[aria-selected="true"]{border-color:rgba(232,201,110,.55);',
    'background:linear-gradient(115deg,rgba(178,139,55,.23),rgba(53,115,95,.2));color:#F4DEA0}',
    '#v134TeamManagementPanel .v134-tab .v134-tabicon{display:inline-block;margin-inline-end:5px;color:#D8C27E}',
    '#v134TeamManagementPanel .v134-status{min-height:15px;font-size:9px;color:#93A8A6;line-height:1.5}',
    '#v134TeamManagementPanel .v134-content{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow:hidden;',
    'border-radius:12px;background:linear-gradient(145deg,rgba(20,31,37,.86),rgba(11,17,22,.9));',
    'border:1px solid rgba(255,255,255,.07);padding:9px}',
    '#v134TeamManagementPanel .v134-pane{display:none;flex-direction:column;min-height:0;min-width:0;flex:1 1 auto;overflow:auto;overscroll-behavior:contain}',
    '#v134TeamManagementPanel .v134-pane.active{display:flex}',
    '#pause.v134management .v134-pane[data-v134-pane="tactics"] #v130TacticsPanel{display:flex!important;max-height:none!important;width:100%!important;max-width:none!important;overflow:visible!important}',
    '#pause.v134management .v134-pane[data-v134-pane="roles"] #v131RolesPanel{display:flex!important;max-height:none!important;width:100%!important;overflow:visible!important}',
    '#pause.v134management .v134-pane[data-v134-pane="subs"] #subPanel{display:block!important;position:relative!important;inset:auto!important;',
    'width:100%!important;max-height:none!important;overflow:visible!important;padding:0!important;margin:0!important;',
    'border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;z-index:auto!important}',
    '#pause.v134management #v130TacticsPanel .v130-head,#pause.v134management #v131RolesPanel .v131-head{display:none!important}',
    '#pause.v134management #v130TacticsPanel .v130-cancel,#pause.v134management #v130TacticsPanel [data-v130-close],',
    '#pause.v134management #v131RolesPanel .v131-cancel,#pause.v134management #v131RolesPanel [data-v131-close],',
    '#pause.v134management #subPanel [data-v128-close]{display:none!important}',
    '#pause.v134management #v130TacticsPanel .v130-actions{grid-template-columns:1fr!important}',
    '#pause.v134management #v130TacticsPanel .v130-apply{width:100%;min-height:40px}',
    '#pause.v134management #v131RolesPanel .v131-foot{align-items:center}',
    '#pause.v134management #v131RolesPanel .v131-actions{margin-inline-start:auto}',
    '#pause.v134management #v131RolesPanel .v131-apply{min-height:38px}',
    '#pause.v134management #subPanel .subhead{justify-content:flex-start!important;margin-bottom:8px!important}',
    '#pause.v134management #subPanel .subhead .ttl{font:900 13px Changa,system-ui,sans-serif;color:#E8D18A}',
    '#pause.v134management #subPanel .subcols{gap:0 9px}',
    '#pause.v134management #subPanel .subcol{min-width:0;margin-bottom:5px}',
    '#pause.v134management #subPanel .subh{font:800 10px Changa,system-ui,sans-serif;color:#AAB9B9;margin:5px 0}',
    '#pause.v134management #subPanel .v128-subrow{position:relative;cursor:pointer;touch-action:manipulation;min-height:39px;',
    'padding:6px 8px;gap:6px;border-radius:7px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);',
    'display:flex;align-items:center;font:700 10px Changa,system-ui,sans-serif;color:#EDF2F2;margin-bottom:3px}',
    '#pause.v134management #subPanel .v128-subrow.out{background:rgba(212,170,82,.17);box-shadow:inset 0 0 0 1px rgba(238,204,119,.5)}',
    '#pause.v134management #subPanel .v128-subrow.v128-pending{opacity:.5;cursor:default}',
    '#pause.v134management #subPanel .v128-subrow.v128-locked{opacity:.34;cursor:default}',
    '#pause.v134management #subPanel .v128-rowstate{font:700 9px Changa,system-ui,sans-serif;color:#C8D3D0;white-space:nowrap}',
    '#pause.v134management #subPanel .v128-pendingnote,#pause.v134management #subPanel .v128-limitnote{padding:7px 10px;margin:4px 0 7px;border-radius:8px;font:800 10px Changa,system-ui,sans-serif}',
    '#pause.v134management #subPanel .v128-pendingnote{color:#F2D58A;background:rgba(190,145,48,.13);border:1px solid rgba(190,145,48,.25)}',
    '#pause.v134management #subPanel .v128-limitnote{color:#E4B1AB;background:rgba(160,55,55,.13);border:1px solid rgba(160,55,55,.22)}',
    '#v134TeamManagementPanel .v134-unavailable{padding:18px 12px;text-align:center;color:#C3CECE;',
    'font:800 12px/1.8 Changa,system-ui,sans-serif}',
    '@media(max-width:620px){#v134TeamManagementPanel .v134-tab{font-size:10px;padding:4px 3px}',
    '#v134TeamManagementPanel .v134-tab .v134-tabicon{margin-inline-end:3px}}',
    '@media(max-height:430px){#pause.v134management .pcard{max-height:91vh!important;padding:7px!important;gap:6px!important}',
    '#v134TeamManagementPanel{max-height:89vh;gap:6px}',
    '#v134TeamManagementPanel .v134-head{padding-bottom:5px}',
    '#v134TeamManagementPanel .v134-title strong{font-size:14px}',
    '#v134TeamManagementPanel .v134-tabs{gap:5px}',
    '#v134TeamManagementPanel .v134-tab{min-height:31px;font-size:9px}',
    '#v134TeamManagementPanel .v134-content{padding:6px}',
    '#pause.v134management #v131RolesPanel .v131-list{max-height:49vh!important}',
    '#pause.v134management #v131RolesPanel .v131-player{padding:4px 5px}',
    '#pause.v134management #v131RolesPanel select{min-height:29px}',
    '#pause.v134management #v130TacticsPanel select{min-height:32px}',
    '#pause.v134management #v130TacticsPanel .v130-apply{min-height:32px}}'
  ].join('\n');

  function injectCSS() {
    if ($('v134TeamManagementCSS')) return;
    var s = el('style', '', CSS); s.id = 'v134TeamManagementCSS';
    document.head.appendChild(s);
  }

  function ensureButton() {
    var c = card(); if (!c) return null;
    var b = $('paTeamManagement');
    if (!b) {
      b = el('button', 'btn ghost', T('إدارة الفريق', 'Team management'));
      b.id = 'paTeamManagement'; b.type = 'button';
      var settings = $('paSettings'), quit = $('paQuit'), anchor = $('paRoles') || $('paTactics') || $('paSubs') || settings || quit;
      if (anchor && anchor.parentNode === c) c.insertBefore(b, anchor);
      else c.appendChild(b);
    }
    b.textContent = T('إدارة الفريق', 'Team management');
    b.setAttribute('aria-label', T('التكتيكات والأدوار والتبديلات', 'Tactics, player roles and substitutions'));
    if (!b.__v134Bound) { b.__v134Bound = true; b.addEventListener('click', open); }
    return b;
  }

  function buildShell() {
    var c = card(); if (!c) return null;
    var panel = $('v134TeamManagementPanel');
    if (panel && panel.parentNode !== c) panel.parentNode.removeChild(panel);
    if (panel) return panel;

    panel = el('section', '', null); panel.id = 'v134TeamManagementPanel';
    var head = el('div', 'v134-head');
    var title = el('div', 'v134-title');
    title.appendChild(el('strong', '', T('إدارة الفريق', 'Team management')));
    title.appendChild(el('small', '', T('التكتيكات · الأدوار الفردية · التبديلات', 'Tactics · Individual roles · Substitutions')));
    head.appendChild(title);
    var back = el('button', 'v134-back', T('رجوع للإيقاف', 'Back to pause')); back.type = 'button'; back.setAttribute('data-v134-close', '1'); head.appendChild(back);
    panel.appendChild(head);

    var tabs = el('div', 'v134-tabs'); tabs.setAttribute('role', 'tablist');
    [
      ['tactics', '⚙', 'التكتيكات', 'Tactics'],
      ['roles', '♟', 'أدوار اللاعبين', 'Player roles'],
      ['subs', '⇄', 'التبديلات', 'Substitutions']
    ].forEach(function (item) {
      var b = el('button', 'v134-tab', null); b.type = 'button'; b.setAttribute('role', 'tab');
      b.setAttribute('data-v134-tab', item[0]); b.setAttribute('aria-selected', 'false');
      b.appendChild(el('span', 'v134-tabicon', item[1])); b.appendChild(document.createTextNode(T(item[2], item[3])));
      tabs.appendChild(b);
    });
    panel.appendChild(tabs);
    panel.appendChild(el('div', 'v134-status', T('اختر القسم الذي تريد إدارته. كل تغيير يُحفظ من زر التطبيق داخل القسم.', 'Choose a section. Each change is saved with that section’s Apply button.')));

    var content = el('div', 'v134-content');
    ['tactics', 'roles', 'subs'].forEach(function (key) {
      var pane = el('div', 'v134-pane'); pane.setAttribute('data-v134-pane', key); pane.setAttribute('role', 'tabpanel');
      content.appendChild(pane);
    });
    panel.appendChild(content);
    c.appendChild(panel);
    return panel;
  }

  function embedLegacyPanels() {
    var panel = buildShell(); if (!panel) return false;
    var panes = {};
    Array.prototype.forEach.call(panel.querySelectorAll('[data-v134-pane]'), function (p) { panes[p.getAttribute('data-v134-pane')] = p; });
    var pairs = [
      ['v130TacticsPanel', 'tactics'],
      ['v131RolesPanel', 'roles'],
      ['subPanel', 'subs']
    ];
    pairs.forEach(function (pair) {
      var node = $(pair[0]), target = panes[pair[1]];
      if (node && target && node.parentNode !== target) target.appendChild(node);
    });
    return !!(panes.tactics && panes.roles && panes.subs);
  }

  function currentTacticDraft() {
    var api = window.__V130TACTICS;
    if (!api || typeof api.state !== 'function' || typeof api.setDraft !== 'function') return false;
    var st = api.state(); if (!st || !st.team || !st.tactics) return false;
    var team = st.team, ts = st.tactics;
    var key = ts[team.tacK] ? team.tacK : null;
    if (!key && team.T) {
      Object.keys(ts).some(function (k) { if (ts[k] === team.T) { key = k; return true; } return false; });
    }
    if (!key) key = ts.bal ? 'bal' : Object.keys(ts)[0];
    var mode = team.tacMode === 'fixed' ? 'fixed' : 'adaptive';
    return key ? api.setDraft(key, mode) : false;
  }

  function stopSubsRefresh() {
    if (subsRefreshTimer) { clearInterval(subsRefreshTimer); subsRefreshTimer = null; }
  }

  function setStatus(text) {
    var node = $('v134TeamManagementPanel');
    var status = node && node.querySelector('.v134-status');
    if (status) status.textContent = text || T('اختر القسم الذي تريد إدارته.', 'Choose a section.');
  }

  function canSubstitute() {
    var a = app(), m = a && a.match, api = window.__V128Subs;
    if (!api || typeof api.modeAllowed !== 'function') return false;
    try { return !!api.modeAllowed(a, m); } catch (e) { return false; }
  }

  function showTab(key) {
    if (['tactics', 'roles', 'subs'].indexOf(key) < 0) return false;
    activeTab = key;
    var panel = $('v134TeamManagementPanel'); if (!panel) return false;
    Array.prototype.forEach.call(panel.querySelectorAll('[data-v134-tab]'), function (b) {
      var active = b.getAttribute('data-v134-tab') === key;
      b.setAttribute('aria-selected', active ? 'true' : 'false');
      b.classList.toggle('active', active);
    });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-v134-pane]'), function (pane) {
      var active = pane.getAttribute('data-v134-pane') === key;
      pane.classList.toggle('active', active);
      pane.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    stopSubsRefresh();

    if (key === 'tactics') {
      var tacticsApi = window.__V130TACTICS;
      if (tacticsApi && typeof tacticsApi.render === 'function') tacticsApi.render();
      setStatus(T('غيّر أسلوب فريقك وطريقة الالتزام بالخطة، ثم اضغط تطبيق الخطة.', 'Choose your team style and execution mode, then apply.'));
    } else if (key === 'roles') {
      var rolesApi = window.__V131ROLES;
      if (rolesApi && typeof rolesApi.render === 'function') rolesApi.render();
      setStatus(T('حدد دور كل لاعب في فريقك، ثم اضغط تطبيق الأدوار لحفظ التعليمات.', 'Assign duties to your players, then apply the roles.'));
    } else {
      var subBox = $('subPanel'), subApi = window.__V128Subs;
      if (!canSubstitute()) {
        if (subBox) subBox.style.display = 'none';
        var pane = panel.querySelector('[data-v134-pane="subs"]');
        var unavailable = pane && pane.querySelector('.v134-unavailable');
        if (!unavailable && pane) { unavailable = el('div', 'v134-unavailable', T('التبديلات غير متاحة في وضع اللعب الحالي.', 'Substitutions are unavailable in the current mode.')); pane.appendChild(unavailable); }
        setStatus(T('هذا الوضع لا يسمح بإجراء تبديلات أثناء المباراة.', 'This mode does not allow in-match substitutions.'));
      } else {
        var pane2 = panel.querySelector('[data-v134-pane="subs"]');
        var msg = pane2 && pane2.querySelector('.v134-unavailable'); if (msg) msg.remove();
        if (subApi && typeof subApi.render === 'function') subApi.render();
        setStatus(T('اختار لاعبًا من الملعب ثم اختار البديل. التبديل المعلّق ينفّذ عند أول توقف للعب.', 'Choose an on-field player, then a substitute. Pending swaps execute at the next stoppage.'));
        if (subApi && typeof subApi.render === 'function') {
          subsRefreshTimer = setInterval(function () {
            var p = $('pause');
            if (!p || !p.classList.contains('v134management') || activeTab !== 'subs') { stopSubsRefresh(); return; }
            if (canSubstitute()) subApi.render();
          }, 1400);
        }
      }
    }
    return true;
  }

  function open(e) {
    if (e && e.preventDefault) e.preventDefault();
    var a = app(), m = a && a.match, p = $('pause');
    if (!m || !m.paused || !p) { toast(T('إدارة الفريق متاحة من قائمة إيقاف المباراة.', 'Open Team Management from the pause menu.')); return; }
    if (!embedLegacyPanels()) { toast(T('تعذّر تحميل أقسام إدارة الفريق. أعد فتح قائمة الإيقاف.', 'Team Management could not load. Reopen pause menu.')); return; }
    try { currentTacticDraft(); } catch (err) {}
    try { if (window.__V131ROLES && window.__V131ROLES.render) window.__V131ROLES.render(); } catch (err2) {}
    try { if (window.__V128Subs && window.__V128Subs.syncVisibility) window.__V128Subs.syncVisibility(); } catch (err3) {}
    window.__V134_MANAGEMENT_OPEN = true;
    p.classList.remove('v125stats', 'v121subs', 'v130tactics', 'v131roles');
    p.classList.add('v134management');
    showTab(activeTab || 'tactics');
  }

  function close() {
    stopSubsRefresh();
    window.__V134_MANAGEMENT_OPEN = false;
    var p = $('pause'); if (p) p.classList.remove('v134management');
    var subBox = $('subPanel'); if (subBox) subBox.style.display = 'none';
  }

  function onClick(e) {
    var t = e.target;
    var closeBtn = t && t.closest ? t.closest('[data-v134-close]') : null;
    if (closeBtn) { e.preventDefault(); close(); return; }
    var tab = t && t.closest ? t.closest('[data-v134-tab]') : null;
    if (tab) { e.preventDefault(); showTab(tab.getAttribute('data-v134-tab')); return; }
    if (t && t.closest && (t.closest('[data-v130-apply]') || t.closest('[data-v131-apply]'))) {
      setTimeout(function () {
        if (activeTab === 'tactics' && window.__V130TACTICS) window.__V130TACTICS.render();
        if (activeTab === 'roles' && window.__V131ROLES) window.__V131ROLES.render();
        setStatus(T('تم حفظ التعديلات. يمكنك الانتقال إلى قسم آخر أو الرجوع للمباراة.', 'Changes saved. You can switch sections or return to the match.'));
      }, 0);
    }
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    var pause = $('pause'); if (pause) pause.classList.add('v134ready');
    try { ensureButton(); } catch (e) {}
    try { embedLegacyPanels(); } catch (e) {}
    var p = $('pause');
    var panel = $('v134TeamManagementPanel');
    if (panel && !panel.__v134Bound) { panel.__v134Bound = true; panel.addEventListener('click', onClick); }
    var resume = $('paRes');
    if (resume && !resume.__v134Bound) { resume.__v134Bound = true; resume.addEventListener('click', function () { close(); }); }
    var settings = $('paSettings');
    if (settings && !settings.__v134Bound) { settings.__v134Bound = true; settings.addEventListener('click', function () { close(); }); }
    var quit = $('paQuit');
    if (quit && !quit.__v134Bound) { quit.__v134Bound = true; quit.addEventListener('click', function () { close(); }); }
    if (p && !p.__v134PauseWatch) {
      p.__v134PauseWatch = true;
      p.addEventListener('click', function () {
        setTimeout(function () {
          var match = app() && app().match;
          if (!match || !match.paused) close();
        }, 0);
      });
    }
    try { window.__V134TEAM = { boot: boot, open: open, close: close, showTab: showTab, activeTab: function () { return activeTab; }, canSubstitute: canSubstitute }; } catch (e) {}
  }

  document.addEventListener('keydown', function (e) {
    var p = $('pause');
    if ((e.key === 'Escape' || e.key === 'Backspace') && p && p.classList.contains('v134management')) {
      e.preventDefault(); e.stopPropagation(); close();
    }
  }, true);

  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 350); });
})();

/* مسيرة نجم V127 — استكمال قائمة الإيقاف
   - إعادة زر الإعدادات مع رجوع مضمون إلى نفس المباراة وهي متوقفة.
   - إظهار التبديلات وتشغيلها في الأوضاع المسموح بها حسب V124.
   - تغيير «انسحب» إلى «خروج» مع تأكيد واضح بخسارة 3-0 قبل التسجيل.
   لا تغيير في محرك اللعب أو الذكاء الاصطناعي أو الهيكل/اليد.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function A() { try { return (typeof App !== 'undefined' && App) ? App : (window.App || null); } catch (e) { return window.App || null; } }
  function EN() { try { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); } catch (e) { return false; } }
  function T(ar, en) { return EN() ? en : ar; }
  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  var CSS = [
    '#pause.v126ready .pcard{grid-template-rows:auto 42px 42px minmax(78px,1fr) 36px 36px!important;',
    'grid-template-areas:"hero hero" "side statsbtn" "cam resume" "summary subs" "summary settings" "summary quit"!important}',
    '#pause.v126ready #paSettings{grid-area:settings!important;min-height:36px!important;width:100%!important;margin:0!important;',
    'border-radius:9px!important;border:1px solid rgba(216,196,137,.25)!important;',
    'background:rgba(255,255,255,.055)!important;color:#D9E3E4!important;font:800 11px Changa,system-ui,sans-serif!important}',
    '#pause.v126ready #paSettings:before{content:"⚙";font-size:14px;margin-inline-end:8px;color:#E8C96E}',
    '#pause.v126ready #paQuit{grid-area:quit!important;min-height:36px!important;font-size:11px!important;',
    'border-color:rgba(213,112,105,.34)!important;background:rgba(117,39,39,.24)!important;color:#E9B5AF!important}',
    '#pause.v126ready #paQuit:before{content:"↩";font-size:13px;margin-inline-end:7px}',
    '#pause.v126ready #paSubs{grid-area:subs!important;min-height:36px!important;width:100%!important;margin:0!important}',
    '#v127QuitConfirm{position:fixed;inset:0;z-index:120;display:none;align-items:center;justify-content:center;',
    'padding:18px;box-sizing:border-box;background:rgba(0,0,0,.76);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);direction:rtl}',
    '#v127QuitConfirm.on{display:flex}',
    '#v127QuitConfirm .v127-qcard{width:min(420px,94vw);padding:22px 20px 18px;border-radius:18px;',
    'border:1px solid rgba(219,177,105,.38);background:linear-gradient(145deg,#202932,#0B1016);',
    'box-shadow:0 24px 80px rgba(0,0,0,.7);font-family:Changa,system-ui,sans-serif;text-align:center}',
    '#v127QuitConfirm h3{margin:0 0 8px;color:#F4D989;font-size:18px;font-weight:900}',
    '#v127QuitConfirm p{margin:0 0 16px;color:#E6EAEC;font-size:13px;line-height:1.8}',
    '#v127QuitConfirm strong{color:#F0C86B;white-space:nowrap}',
    '#v127QuitConfirm .v127-qactions{display:grid;grid-template-columns:1fr 1fr;gap:9px}',
    '#v127QuitConfirm button{min-height:42px;border:0;border-radius:10px;padding:7px 10px;font:900 12px Changa,system-ui,sans-serif;touch-action:manipulation}',
    '#v127QuitConfirm #v127QuitYes{background:linear-gradient(110deg,#C94D49,#8F2F35);color:#fff}',
    '#v127QuitConfirm #v127QuitNo{background:rgba(255,255,255,.1);color:#EDF2F5;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}',
    '@media(max-width:650px){#pause.v126ready .pcard{grid-template-rows:auto 40px 40px minmax(68px,1fr) 34px 34px!important;}}',
    '@media(max-height:430px){#pause.v126ready .pcard{grid-template-rows:auto 36px 36px minmax(60px,1fr) 30px 30px!important;}}',
    '@media(max-width:440px){#pause.v126ready #paSettings{font-size:10px!important;padding:4px 5px!important;}#pause.v126ready #paSettings:before{margin-inline-end:4px}}'
  ].join('\n');

  function injectCSS() {
    if ($('v127PauseCSS')) return;
    var s = document.createElement('style');
    s.id = 'v127PauseCSS';
    s.appendChild(document.createTextNode(CSS));
    document.head.appendChild(s);
  }

  function findCard() {
    var p = $('pause');
    if (!p) return null;
    return p.querySelector(':scope > .pcard') || p.querySelector('.pcard') || null;
  }

  function ensureSettingsButton() {
    var card = findCard();
    if (!card) return null;
    var b = $('paSettings');
    if (!b) {
      b = el('button', 'btn ghost', T('الإعدادات', 'Settings'));
      b.id = 'paSettings';
      b.type = 'button';
      b.setAttribute('aria-label', T('فتح إعدادات المباراة واللعبة', 'Open game settings'));
      var quit = $('paQuit');
      if (quit && quit.parentNode === card) card.insertBefore(b, quit);
      else card.appendChild(b);
    }
    b.textContent = T('الإعدادات', 'Settings');
    if (!b.__v127Click) {
      b.__v127Click = true;
      b.addEventListener('click', openSettings);
    }
    return b;
  }

  function ensureQuitDialog() {
    var p = $('pause');
    if (!p) return null;
    var dlg = $('v127QuitConfirm');
    if (dlg) return dlg;
    dlg = el('div', '', null);
    dlg.id = 'v127QuitConfirm';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-labelledby', 'v127QuitTitle');
    var card = el('div', 'v127-qcard');
    card.appendChild(el('h3', '', T('تأكيد الخروج من المباراة؟', 'Exit this match?')));
    var ptxt = el('p', '', '');
    ptxt.appendChild(document.createTextNode(T('لو أكدت الخروج، هتتحسب عليك خسارة ', 'Confirming exit will count as a ')));
    ptxt.appendChild(el('strong', '', T('3–0', '3–0')));
    ptxt.appendChild(document.createTextNode(T('، ومش هتقدر تكمل المباراة. هل أنت متأكد؟', ' loss and you will not be able to continue the match. Are you sure?')));
    card.appendChild(ptxt);
    var actions = el('div', 'v127-qactions');
    var yes = el('button', '', T('نعم، خروج', 'Yes, exit'));
    yes.id = 'v127QuitYes'; yes.type = 'button';
    var no = el('button', '', T('لا، كمّل المباراة', 'No, continue'));
    no.id = 'v127QuitNo'; no.type = 'button';
    actions.appendChild(yes); actions.appendChild(no); card.appendChild(actions);
    dlg.appendChild(card); p.appendChild(dlg);
    yes.addEventListener('click', finishExit);
    no.addEventListener('click', closeQuitDialog);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeQuitDialog(); });
    return dlg;
  }

  function openQuitDialog(e) {
    if (e && e.preventDefault) e.preventDefault();
    var a = A();
    if (!a || !a.match) return;
    var dlg = ensureQuitDialog();
    if (!dlg) return;
    dlg.classList.add('on');
  }

  function closeQuitDialog() {
    var dlg = $('v127QuitConfirm');
    if (dlg) dlg.classList.remove('on');
  }

  function buildForfeitResult(match) {
    if (!match || typeof match.result !== 'function') return null;
    var r = match.result();
    if (!r || typeof r !== 'object') return null;
    var loseTeam = match.human && Number.isFinite(Number(match.human.team))
      ? (Number(match.human.team) === 1 ? 1 : 0) : 0;
    var winTeam = 1 - loseTeam;
    r.score = winTeam === 0 ? [3, 0] : [0, 3];
    r.events = Array.isArray(r.events) ? r.events.slice() : [];
    r.events.push({ type: 'forfeit', team: loseTeam, min: 90, name: T('خروج', 'Exit') });
    r.forfeit = true;
    r.exitByUser = true;
    r.exitTeam = loseTeam;
    return r;
  }

  function finishExit() {
    var a = A();
    var m = a && a.match;
    if (!m) { closeQuitDialog(); return; }
    var r = buildForfeitResult(m);
    if (!r) { closeQuitDialog(); return; }
    closeQuitDialog();
    var p = $('pause');
    if (p) p.classList.remove('on', 'v121subs', 'v125stats');
    m.paused = false;
    m.phase = 'end';
    m.ff = false;
    var cb = m.onEnd;
    /* استدعاء نفس مسار نهاية المباراة المسجل لكل وضع (مسيرة/كأس/مدرب/ماتش سريع). */
    if (typeof cb === 'function') {
      m.onEnd = null;
      try { cb.call(m, r); }
      catch (err) {
        try { console.error('V127 exit callback failed', err); } catch (_) {}
        fallbackExit();
      }
    } else fallbackExit();
  }

  function fallbackExit() {
    try { if (typeof Comm !== 'undefined' && Comm.stop) Comm.stop(); } catch (e) {}
    try { if (typeof Stadium !== 'undefined' && Stadium.stop) Stadium.stop(); } catch (e) {}
    try { if (typeof SFX !== 'undefined' && SFX.rain) SFX.rain(false); } catch (e) {}
    try { var a = A(); if (a) a.match = null; } catch (e) {}
    try { if (typeof window.show === 'function') window.show('title'); } catch (e) {}
  }

  function openSettings(e) {
    if (e && e.preventDefault) e.preventDefault();
    var a = A(), m = a && a.match, p = $('pause');
    if (!a || !m || !m.paused || !p) return;
    closeQuitDialog();
    p.classList.remove('on', 'v121subs', 'v125stats');
    a._v127PauseSettings = true;
    a.returnTo = 'match';
    if (typeof window.show === 'function') window.show('settings');
    var back = $('setBack');
    if (back) {
      back.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        backToPause();
      };
    }
  }

  function backToPause() {
    var a = A(), m = a && a.match;
    closeQuitDialog();
    if (!m) {
      if (typeof window.show === 'function') window.show('title');
      if (a) a._v127PauseSettings = false;
      return;
    }
    m.paused = true;
    if (typeof window.show === 'function') window.show('match');
    var p = $('pause');
    if (p) p.classList.add('on');
    if (a) a._v127PauseSettings = false;
    try { if (window.__v121) { window.__v121.refresh(); window.__v121.camRefresh(); window.__v121.syncSubs(); } } catch (e) {}
    try { if (window.__MNPausePremium && window.__MNPausePremium.update) window.__MNPausePremium.update(); } catch (e) {}
  }

  function bindQuit() {
    var b = $('paQuit');
    if (!b) return;
    b.textContent = T('خروج', 'Exit');
    b.setAttribute('aria-label', T('خروج من المباراة', 'Exit match'));
    b.onclick = openQuitDialog;
  }

  function boot() {
    try { injectCSS(); } catch (e) {}
    try { ensureSettingsButton(); } catch (e) {}
    try { ensureQuitDialog(); } catch (e) {}
    try { bindQuit(); } catch (e) {}
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('v127QuitConfirm') && $('v127QuitConfirm').classList.contains('on')) {
      e.preventDefault(); closeQuitDialog();
    }
  });

  window.__V127Pause = {
    boot: boot,
    isQuitOpen: function () { var d = $('v127QuitConfirm'); return !!(d && d.classList.contains('on')); },
    openQuit: openQuitDialog,
    closeQuit: closeQuitDialog,
    buildForfeitResult: buildForfeitResult,
    finishExit: finishExit,
    openSettings: openSettings,
    backToPause: backToPause
  };
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 350); });
})();

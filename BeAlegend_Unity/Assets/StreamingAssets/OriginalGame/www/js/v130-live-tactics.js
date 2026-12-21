/* مسيرة نجم V130 — إدارة التكتيك أثناء المباراة
   تضيف لوحة تغيير الخطة من قائمة الإيقاف. لا تستبدل محرك التكتيكات؛
   بل تحدّث TACTICS/tacK/tacS التي يستخدمها Match بالفعل.
   V109 hand baseline and all previous match systems remain untouched.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function app() { try { return (typeof App !== 'undefined' && App) ? App : (window.App || null); } catch (e) { return window.App || null; } }
  function tactics() { try { return (typeof TACTICS !== 'undefined' && TACTICS) ? TACTICS : (window.TACTICS || null); } catch (e) { return window.TACTICS || null; } }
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
  function state() {
    var a = app(), m = a && a.match, ts = tactics();
    if (!m || !Array.isArray(m.t) || !m.human || !ts) return null;
    var ti = Number(m.human.team);
    if (!Number.isInteger(ti) || ti < 0 || ti > 1) return null;
    var team = m.t[ti], opp = m.t[1 - ti];
    if (!team || !Array.isArray(team.pl)) return null;
    return { app: a, match: m, team: team, opponent: opp, tactics: ts };
  }
  var draft = { key: 'bal', mode: 'fixed' };
  var panelBound = false;

  var CSS = [
    '#pause.v126ready .pcard{grid-template-rows:auto 40px 40px minmax(68px,1fr) 34px 34px 34px!important;',
    'grid-template-areas:"hero hero" "side statsbtn" "cam resume" "summary subs" "summary tactics" "summary settings" "summary quit"!important}',
    '#pause.v126ready #paTactics{grid-area:tactics!important;min-height:34px!important;width:100%!important;margin:0!important;',
    'border-radius:9px!important;border:1px solid rgba(113,177,160,.28)!important;',
    'background:linear-gradient(110deg,rgba(38,89,78,.30),rgba(255,255,255,.045))!important;',
    'color:#D8ECE4!important;font:800 11px Changa,system-ui,sans-serif!important}',
    '#pause.v126ready #paTactics:before{content:"♟";font-size:14px;margin-inline-end:7px;color:#9DD7BC}',
    '#pause.v126ready.v130tactics .pcard{display:flex!important;width:min(760px,96vw)!important;max-width:96vw!important;',
    'max-height:92vh!important;overflow:auto!important;padding:12px!important;}',
    '#pause.v130tactics .pcard>*:not(#v130TacticsPanel){display:none!important}',
    '#v130TacticsPanel{display:none;flex-direction:column;gap:11px;width:100%;min-width:0;color:#EEF3F4;',
    'direction:rtl;font-family:Changa,system-ui,sans-serif}',
    '#pause.v130tactics #v130TacticsPanel{display:flex!important}',
    '#v130TacticsPanel .v130-head{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:9px}',
    '#v130TacticsPanel .v130-head strong{font-size:16px;color:#E8C96E;font-weight:900}',
    '#v130TacticsPanel button{touch-action:manipulation;-webkit-tap-highlight-color:transparent;cursor:pointer}',
    '#v130TacticsPanel .v130-close{min-height:34px;border:0;border-radius:9px;padding:5px 12px;background:rgba(255,255,255,.1);color:#EAF0F2;font:800 11px Changa,system-ui,sans-serif}',
    '#v130TacticsPanel .v130-teams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '#v130TacticsPanel .v130-team{padding:9px 10px;border-radius:11px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.075);min-width:0}',
    '#v130TacticsPanel .v130-team small{display:block;font-size:9px;color:#92A4A5;font-weight:800;margin-bottom:3px}',
    '#v130TacticsPanel .v130-team b{display:block;font-size:12px;color:#F2F4F5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#v130TacticsPanel .v130-team em{display:block;font-style:normal;font-size:10px;color:#E7C879;margin-top:3px}',
    '#v130TacticsPanel .v130-section{display:flex;flex-direction:column;gap:6px}',
    '#v130TacticsPanel .v130-label{font-size:11px;font-weight:900;color:#D7E0E2}',
    '#v130TacticsPanel select{width:100%;min-height:42px;padding:7px 10px;border-radius:10px;border:1px solid rgba(226,201,137,.25);',
    'background:#17232B;color:#F5F7F8;font:800 12px Changa,system-ui,sans-serif;outline:none}',
    '#v130TacticsPanel .v130-desc{font-size:10px;line-height:1.7;color:#9FB1B5;margin:0;min-height:18px}',
    '#v130TacticsPanel .v130-modes{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '#v130TacticsPanel .v130-mode{min-height:42px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.045);',
    'color:#CFD9DB;font:800 11px Changa,system-ui,sans-serif;padding:7px}',
    '#v130TacticsPanel .v130-mode.active{border-color:rgba(232,201,110,.58);background:linear-gradient(120deg,rgba(178,139,55,.25),rgba(53,115,95,.22));color:#F6DF9A}',
    '#v130TacticsPanel .v130-mode small{display:block;font-size:9px;font-weight:600;color:#9EAFB1;margin-top:3px}',
    '#v130TacticsPanel .v130-note{padding:8px 10px;border-radius:9px;background:rgba(91,143,121,.11);border:1px solid rgba(120,187,150,.18);',
    'font-size:10px;line-height:1.7;color:#B8D5C9}',
    '#v130TacticsPanel .v130-actions{display:grid;grid-template-columns:1.3fr 1fr;gap:8px}',
    '#v130TacticsPanel .v130-apply{min-height:42px;border:0;border-radius:10px;background:linear-gradient(110deg,#E9D18D,#B98D3B);color:#182026;font:900 12px Changa,system-ui,sans-serif}',
    '#v130TacticsPanel .v130-cancel{min-height:42px;border:1px solid rgba(255,255,255,.12);border-radius:10px;background:rgba(255,255,255,.06);color:#DFE7E8;font:800 11px Changa,system-ui,sans-serif}',
    '@media(max-height:430px){#pause.v126ready.v130tactics .pcard{max-height:90vh!important;padding:8px!important}#v130TacticsPanel{gap:7px}#v130TacticsPanel .v130-team{padding:6px 8px}#v130TacticsPanel select{min-height:34px}#v130TacticsPanel .v130-mode{min-height:34px}#v130TacticsPanel .v130-apply,#v130TacticsPanel .v130-cancel{min-height:34px}}',
    '@media(max-width:460px){#v130TacticsPanel .v130-teams{gap:5px}#v130TacticsPanel .v130-team{padding:7px}#v130TacticsPanel .v130-team b{font-size:10px}#v130TacticsPanel .v130-modes{gap:5px}}'
  ].join('\n');

  function injectCSS() {
    if ($('v130TacticsCSS')) return;
    var s = el('style', '', CSS); s.id = 'v130TacticsCSS';
    document.head.appendChild(s);
  }
  function ensureButton() {
    var c = card(); if (!c) return null;
    var b = $('paTactics');
    if (!b) {
      b = el('button', 'btn ghost', T('التكتيك أثناء المباراة', 'Match tactics'));
      b.id = 'paTactics'; b.type = 'button';
      var settings = $('paSettings'), quit = $('paQuit');
      if (settings && settings.parentNode === c) c.insertBefore(b, settings);
      else if (quit && quit.parentNode === c) c.insertBefore(b, quit);
      else c.appendChild(b);
    }
    b.textContent = T('التكتيك أثناء المباراة', 'Match tactics');
    b.setAttribute('aria-label', T('تغيير خطة اللعب أثناء المباراة', 'Change tactics during match'));
    if (!b.__v130Bound) { b.__v130Bound = true; b.addEventListener('click', open); }
    return b;
  }
  function currentKey(team, ts) { return ts[team.tacK] ? team.tacK : (team.T && Object.keys(ts).find(function (k) { return ts[k] === team.T; }) || 'bal'); }
  function ensurePanel() {
    var c = card(); if (!c) return null;
    var panel = $('v130TacticsPanel');
    /* V134 keeps this live panel nested inside the unified Team Management shell. */
    if (panel && panel.parentNode !== c && !(panel.closest && panel.closest('#v134TeamManagementPanel'))) panel.parentNode.removeChild(panel);
    if (panel) return panel;
    panel = el('section', '', null); panel.id = 'v130TacticsPanel';
    var head = el('div', 'v130-head'); head.appendChild(el('strong', '', T('إدارة التكتيك', 'Tactical board')));
    var close = el('button', 'v130-close', T('رجوع للقائمة', 'Back to menu')); close.type = 'button'; close.setAttribute('data-v130-close', '1'); head.appendChild(close); panel.appendChild(head);
    var teams = el('div', 'v130-teams');
    var mine = el('div', 'v130-team'); mine.appendChild(el('small', '', T('فريقك · الخطة الحالية', 'Your team · Current plan'))); mine.appendChild(el('b', '', '—')); mine.appendChild(el('em', '', '—')); teams.appendChild(mine);
    var opp = el('div', 'v130-team'); opp.appendChild(el('small', '', T('المنافس · خطته الحالية', 'Opponent · Current plan'))); opp.appendChild(el('b', '', '—')); opp.appendChild(el('em', '', '—')); teams.appendChild(opp);
    panel.appendChild(teams);
    var sec = el('div', 'v130-section'); sec.appendChild(el('label', 'v130-label', T('اختار أسلوب اللعب', 'Choose tactical style')));
    var select = el('select', '', null); select.id = 'v130TacticSelect'; select.setAttribute('aria-label', T('نظام التكتيك', 'Tactical style')); sec.appendChild(select);
    sec.appendChild(el('p', 'v130-desc', '')); panel.appendChild(sec);
    var modes = el('div', 'v130-section'); modes.appendChild(el('div', 'v130-label', T('طريقة تطبيق الخطة', 'Tactical execution')));
    var mg = el('div', 'v130-modes');
    var fixed = el('button', 'v130-mode', T('التزم بالخطة', 'Stick to plan')); fixed.type = 'button'; fixed.setAttribute('data-v130-mode', 'fixed'); fixed.appendChild(el('small', '', T('لن يغيّر الفريق أسلوبه تلقائيًا', 'No automatic tactical switching')));
    var adaptive = el('button', 'v130-mode', T('تكيّف حسب النتيجة', 'Adapt to score')); adaptive.type = 'button'; adaptive.setAttribute('data-v130-mode', 'adaptive'); adaptive.appendChild(el('small', '', T('يتحوّل للهجوم أو الدفاع حسب المباراة', 'Switch according to match state')));
    mg.appendChild(fixed); mg.appendChild(adaptive); modes.appendChild(mg); panel.appendChild(modes);
    panel.appendChild(el('div', 'v130-note', T('تغيير التكتيك يطبّق عند استئناف اللعب. في وضع التكيّف سيحافظ الفريق على اختيارك الأساسي ست دقائق على الأقل قبل أي تحوّل تلقائي.', 'Changes apply when play resumes. Adaptive mode keeps your selected base plan for at least six match minutes before an automatic switch.')));
    var actions = el('div', 'v130-actions'); var apply = el('button', 'v130-apply', T('تطبيق الخطة', 'Apply plan')); apply.type = 'button'; apply.setAttribute('data-v130-apply', '1');
    var cancel = el('button', 'v130-cancel', T('إلغاء', 'Cancel')); cancel.type = 'button'; cancel.setAttribute('data-v130-close', '1'); actions.appendChild(apply); actions.appendChild(cancel); panel.appendChild(actions);
    c.appendChild(panel);
    if (!panelBound) { panelBound = true; panel.addEventListener('change', onChange); panel.addEventListener('click', onPanelClick); }
    return panel;
  }
  function populateSelect(panel, ts) {
    var sel = panel.querySelector('#v130TacticSelect'); if (!sel) return;
    var keys = Object.keys(ts);
    var sig = keys.join('|');
    if (sel.getAttribute('data-v130-keys') !== sig) {
      sel.innerHTML = '';
      keys.forEach(function (key) { var op = el('option', '', ts[key].n || key); op.value = key; sel.appendChild(op); });
      sel.setAttribute('data-v130-keys', sig);
    }
    sel.value = draft.key;
    updateDesc(panel, ts);
  }
  function updateDesc(panel, ts) {
    var key = draft.key, tactic = ts[key];
    var desc = panel.querySelector('.v130-desc');
    if (desc) desc.textContent = tactic ? String(tactic.d || '') : '';
    Array.prototype.forEach.call(panel.querySelectorAll('[data-v130-mode]'), function (b) {
      var on = b.getAttribute('data-v130-mode') === draft.mode;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function render() {
    var st = state(), p = $('pause'), panel = ensurePanel();
    if (!st || !panel || !p) return false;
    var ts = st.tactics, t = st.team, o = st.opponent;
    populateSelect(panel, ts);
    var teamBoxes = panel.querySelectorAll('.v130-team');
    if (teamBoxes[0]) { teamBoxes[0].querySelector('b').textContent = t.short || t.name || T('فريقك', 'Your team'); teamBoxes[0].querySelector('em').textContent = (ts[currentKey(t, ts)] || ts.bal).n + ' · ' + (t.tacMode === 'adaptive' ? T('تكيّف', 'Adaptive') : T('ثابت', 'Fixed')); }
    if (teamBoxes[1]) { teamBoxes[1].querySelector('b').textContent = o ? (o.short || o.name || T('المنافس', 'Opponent')) : '—'; teamBoxes[1].querySelector('em').textContent = o ? ((ts[currentKey(o, ts)] || ts.bal).n + ' · ' + (o.tacMode === 'fixed' ? T('ثابت', 'Fixed') : T('تكيّف', 'Adaptive'))) : '—'; }
    updateDesc(panel, ts); return true;
  }
  function open(e) {
    if (e && e.preventDefault) e.preventDefault();
    var st = state(), p = $('pause');
    if (!st || !p || !st.match.paused) { toast(T('لوحة التكتيك متاحة من قائمة إيقاف المباراة.', 'Open the tactical board from the pause menu.')); return; }
    var ts = st.tactics;
    draft.key = currentKey(st.team, ts);
    draft.mode = st.team.tacMode === 'fixed' ? 'fixed' : 'adaptive';
    if (!render()) return;
    p.classList.remove('v125stats', 'v121subs');
    p.classList.add('v130tactics');
  }
  function close() {
    var p = $('pause'); if (p) p.classList.remove('v130tactics');
  }
  function onChange(e) {
    if (e.target && e.target.id === 'v130TacticSelect') {
      var ts = tactics(), key = e.target.value;
      if (ts && ts[key]) { draft.key = key; var panel = $('v130TacticsPanel'); if (panel) updateDesc(panel, ts); }
    }
  }
  function onPanelClick(e) {
    var closeBtn = e.target && e.target.closest ? e.target.closest('[data-v130-close]') : null;
    if (closeBtn) { e.preventDefault(); close(); return; }
    var modeBtn = e.target && e.target.closest ? e.target.closest('[data-v130-mode]') : null;
    if (modeBtn) { e.preventDefault(); var mode = modeBtn.getAttribute('data-v130-mode'); if (mode === 'fixed' || mode === 'adaptive') { draft.mode = mode; var panel = $('v130TacticsPanel'), ts = tactics(); if (panel && ts) updateDesc(panel, ts); } return; }
    var applyBtn = e.target && e.target.closest ? e.target.closest('[data-v130-apply]') : null;
    if (applyBtn) { e.preventDefault(); var res = apply(); if (res.ok) close(); else toast(res.message); }
  }
  function setDraft(key, mode) {
    var ts = tactics();
    if (!ts || !ts[key]) return false;
    if (mode !== 'fixed' && mode !== 'adaptive') return false;
    draft.key = key; draft.mode = mode;
    var panel = $('v130TacticsPanel'); if (panel) { try { panel.querySelector('#v130TacticSelect').value = key; updateDesc(panel, ts); } catch (e) {} }
    return true;
  }
  function apply() {
    var st = state();
    if (!st || !st.match.paused) return { ok: false, message: T('المباراة لازم تكون متوقفة لتغيير التكتيك.', 'Pause the match before changing tactics.') };
    var t = st.team, ts = st.tactics, key = draft.key;
    if (!ts[key]) return { ok: false, message: T('التكتيك المختار غير متاح.', 'Selected tactic is unavailable.') };
    var minute = 0; try { minute = typeof st.match.minute === 'function' ? Number(st.match.minute()) || 0 : Math.floor(Number(st.match.time) || 0); } catch (e) {}
    t.tacK = key;
    t.T = ts[key];
    t.tacMode = draft.mode === 'adaptive' ? 'adaptive' : 'fixed';
    try {
      if (typeof tacSetOf === 'function') t.tacS = tacSetOf(key, t.tacS && t.tacS.ch, t.tacS && t.tacS.pr);
      else t.tacS = { main: key, ch: t.tacS && t.tacS.ch || 'atk', pr: t.tacS && t.tacS.pr || 'def' };
    } catch (e) { t.tacS = { main: key, ch: 'atk', pr: 'def' }; }
    /* In adaptive mode, protect the user's manual choice for six match minutes. */
    t.tacM = minute;
    t.tacNext = (Number(st.match.time) || 0) + .1;
    t.tacAt = 0;
    t.tacSw = (Number(t.tacSw) || 0) + 1;
    st.match.tacSw = (Number(st.match.tacSw) || 0) + 1;
    st.match.banner = { t: T('تم تعديل الخطة', 'Tactical plan updated'), s: (t.name || T('فريقك', 'Your team')) + ' · ' + ts[key].n, life: 2.5, small: true };
    try { if (typeof st.match.ev === 'function') st.match.ev('tacsw', { team: t.idx, tac: key, manual: true, mode: t.tacMode }); } catch (e) {}
    try { if (typeof window.__MNPausePremium !== 'undefined' && window.__MNPausePremium.update) window.__MNPausePremium.update(); } catch (e) {}
    try { console.log('[V130] tactic applied', key, t.tacMode); } catch (e) {}
    return { ok: true, key: key, mode: t.tacMode, team: t.idx, tactic: ts[key] };
  }
  function boot() {
    try { injectCSS(); } catch (e) {}
    try { ensureButton(); } catch (e) {}
    try { ensurePanel(); } catch (e) {}
  }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Backspace') && $('pause') && $('pause').classList.contains('v130tactics')) {
      e.preventDefault(); e.stopPropagation(); close();
    }
  }, true);
  window.__V130TACTICS = { boot: boot, open: open, close: close, render: render, setDraft: setDraft, apply: apply, state: state };
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 250); });
})();

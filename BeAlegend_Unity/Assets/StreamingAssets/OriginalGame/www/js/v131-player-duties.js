/* مسيرة نجم V131 — أدوار اللاعبين الفردية
   طبقة آمنة فوق تمركز Match.shape؛ لا تغيّر ملفات الهيكل أو شبكة اليد.
   التعليمات تُطبّق على فريق المستخدم فقط، مع تجاوزها في الكرات الثابتة.
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function app() { try { return (typeof App !== 'undefined' && App) ? App : (window.App || null); } catch (e) { return window.App || null; } }
  function en() { try { return !!(window.I18N && (window.I18N.en || window.I18N.lang === 'en')); } catch (e) { return false; } }
  function T(ar, english) { return en() ? english : ar; }
  function toast(msg) { try { if (typeof window.toast === 'function') window.toast(msg); } catch (e) {} }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function pauseCard() { var p = $('pause'); return p ? (p.querySelector(':scope > .pcard') || p.querySelector('.pcard')) : null; }

  var ROLE = {
    gk: { label: ['حارس مرمى', 'Goalkeeper'], options: [
      ['auto', 'حسب أسلوب الحراسة', 'Default'], ['gk_sweeper', 'حارس متقدم', 'Sweeper keeper']
    ] },
    fb: { label: ['ظهير', 'Full-back'], options: [
      ['auto', 'متوازن', 'Balanced'], ['fb_stay', 'ابقَ في الخلف', 'Stay back'], ['fb_overlap', 'تداخل هجومي', 'Overlap'], ['fb_invert', 'دخول للعمق', 'Invert']
    ] },
    cb: { label: ['قلب دفاع', 'Centre-back'], options: [
      ['auto', 'متوازن', 'Balanced'], ['cb_cover', 'تغطية خلفية', 'Cover'], ['cb_stop', 'مدافع متقدم', 'Stopper'], ['cb_build', 'بناء اللعب', 'Build-up']
    ] },
    dm: { label: ['ارتكاز', 'Defensive midfielder'], options: [
      ['auto', 'متوازن', 'Balanced'], ['dm_anchor', 'ارتكاز ثابت', 'Anchor'], ['dm_ballwinner', 'قاطع كرات', 'Ball winner'], ['dm_deepplay', 'صانع لعب متأخر', 'Deep playmaker']
    ] },
    cm: { label: ['وسط مركزي', 'Central midfielder'], options: [
      ['auto', 'متوازن', 'Balanced'], ['cm_box', 'لاعب صندوق لصندوق', 'Box-to-box'], ['cm_playmaker', 'صانع لعب', 'Playmaker']
    ] },
    wm: { label: ['وسط طرفي', 'Wide midfielder'], options: [
      ['auto', 'متوازن', 'Balanced'], ['wm_hold', 'الحفاظ على العرض', 'Hold width'], ['wm_inside', 'دخول للعمق', 'Move inside'], ['wm_track', 'مساندة دفاعية', 'Track back']
    ] },
    wg: { label: ['جناح', 'Winger'], options: [
      ['auto', 'متوازن', 'Balanced'], ['wg_wide', 'الالتزام بالخط', 'Stay wide'], ['wg_inside', 'مهاجم طرفي', 'Inside forward'], ['wg_track', 'العودة للدفاع', 'Track back']
    ] },
    st: { label: ['مهاجم', 'Striker'], options: [
      ['auto', 'متوازن', 'Balanced'], ['st_target', 'مهاجم محطة', 'Target forward'], ['st_poacher', 'قناص', 'Poacher'], ['st_false9', 'مهاجم وهمي', 'False nine']
    ] }
  };

  function classify(p) {
    if (!p) return 'cm';
    var r = p.role || 'MF', y = Number(p.by), x = Number(p.bx), wide = Number.isFinite(y) && Math.abs(y - 34) >= 13;
    if (r === 'GK') return 'gk';
    if (r === 'DF') return wide ? 'fb' : 'cb';
    if (r === 'FW') return wide ? 'wg' : 'st';
    if (r === 'MF') return wide ? 'wm' : (Number.isFinite(x) && x <= 31.5 ? 'dm' : 'cm');
    return 'cm';
  }
  function optionsFor(p) { return ROLE[classify(p)].options; }
  function labelFor(p) { var r = ROLE[classify(p)]; return T(r.label[0], r.label[1]); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function towardCenter(y, amount) { return y + (34 - y) * amount; }

  /* Pure transformation, in team-local coordinates, then converted back to world.
     All offsets are intentionally small and bounded to preserve the selected formation. */
  function transform(match, p, att, target) {
    if (!match || !p || !target || !Array.isArray(target) || target.length < 2) return target;
    if (!p.v131Duty || p.v131Duty === 'auto' || p.off || match.restartKind || match.phase !== 'play') return target;
    var t = p.team;
    if (!t || !match.human || Number(match.human.team) !== Number(t.idx)) return target;
    var dir = Number(t.dir) === -1 ? -1 : 1;
    var x = dir === 1 ? Number(target[0]) : 105 - Number(target[0]);
    var y = dir === 1 ? Number(target[1]) : 68 - Number(target[1]);
    var b = match.ball || {}, bx = dir === 1 ? Number(b.x) : 105 - Number(b.x), by = dir === 1 ? Number(b.y) : 68 - Number(b.y);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(bx) || !Number.isFinite(by)) return target;
    var dx = 0, dy = 0, duty = p.v131Duty, side = Math.sign(Number(p.by) - 34) || (Number(p.i) % 2 ? 1 : -1);
    switch (duty) {
      case 'fb_stay': if (att) dx -= 4.0; else dx -= .7; break;
      case 'fb_overlap': if (att && bx > 43 && side * (by - 34) > -5) { dx += 4.2; dy += side * 1.8; } break;
      case 'fb_invert': if (att) { dx += 1.5; y = towardCenter(y, .18); } else y = towardCenter(y, .08); break;
      case 'cb_cover': if (!att) dx -= 1.8; else dx -= 1.0; y = towardCenter(y, .10); break;
      case 'cb_stop': if (!att) { dx += 1.5; dy += clamp((by - y) * .08, -1.4, 1.4); } break;
      case 'cb_build': if (att) { dx += 1.6; y = towardCenter(y, .12); } break;
      case 'dm_anchor': if (att) dx -= 4.0; y = towardCenter(y, .20); break;
      case 'dm_ballwinner': if (!att) { dx += 1.4; dy += clamp((by - y) * .12, -2.0, 2.0); } break;
      case 'dm_deepplay': if (att) dx -= 2.0; y = towardCenter(y, .18); break;
      case 'cm_box': if (att && bx > 34) dx += 3.8; break;
      case 'cm_playmaker': y = towardCenter(y, .24); if (att) dx += 1.0; break;
      case 'wm_hold': dy += side * 2.5; break;
      case 'wm_inside': y = towardCenter(y, .20); if (att) dx += 1.8; break;
      case 'wm_track': if (!att) dx -= 2.6; dy += side * .8; break;
      case 'wg_wide': if (att) dy += side * 3.2; break;
      case 'wg_inside': if (att) { y = towardCenter(y, .27); dx += 3.2; } break;
      case 'wg_track': if (!att) dx -= 3.0; break;
      case 'st_target': if (att) { dx += 2.2; y = towardCenter(y, .10); } break;
      case 'st_poacher': if (att && bx > 38) { dx += 4.6; y = towardCenter(y, .16); } break;
      case 'st_false9': if (att) { dx -= 3.3; y = towardCenter(y, .24); } break;
      default: return target;
    }
    x = clamp(x + dx, 4, 101);
    y = clamp(y + dy, 2.5, 65.5);
    return dir === 1 ? [x, y] : [105 - x, 68 - y];
  }

  function matchState() {
    var a = app(), m = a && a.match;
    if (!m || !Array.isArray(m.t) || !m.human || !m.paused) return null;
    var ti = Number(m.human.team);
    if (!Number.isInteger(ti) || ti < 0 || ti > 1) return null;
    var team = m.t[ti];
    if (!team || !Array.isArray(team.pl)) return null;
    return { app: a, match: m, team: team };
  }

  var draftPlayers = [];
  function injectCSS() {
    if ($('v131RolesCSS')) return;
    var css = [
      '#pause.v126ready .pcard{grid-template-rows:auto 40px 40px minmax(68px,1fr) 34px 34px 34px 34px!important;grid-template-areas:"hero hero" "side statsbtn" "cam resume" "summary subs" "summary tactics" "summary roles" "summary settings" "summary quit"!important}',
      '#pause.v126ready #paRoles{grid-area:roles!important;min-height:34px!important;width:100%!important;margin:0!important;border-radius:9px!important;border:1px solid rgba(132,181,215,.25)!important;background:linear-gradient(110deg,rgba(55,105,143,.22),rgba(255,255,255,.045))!important;color:#D9EAF4!important;font:800 11px Changa,system-ui,sans-serif!important}',
      '#pause.v126ready #paRoles:before{content:"♟";font-size:14px;margin-inline-end:7px;color:#A9D3E8}',
      '#pause.v126ready.v131roles .pcard{display:flex!important;flex-direction:column!important;width:min(900px,97vw)!important;max-width:900px!important;max-height:93vh!important;overflow:hidden!important;padding:12px!important}',
      '#pause.v131roles .pcard>*:not(#v131RolesPanel){display:none!important}',
      '#v131RolesPanel{display:none;flex-direction:column;gap:9px;min-width:0;width:100%;max-height:88vh;min-height:0;color:#EEF3F4;direction:rtl;font-family:Changa,system-ui,sans-serif}',
      '#pause.v131roles #v131RolesPanel{display:flex!important}',
      '#v131RolesPanel .v131-head{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:8px}',
      '#v131RolesPanel .v131-head strong{font-size:16px;color:#E8C96E;font-weight:900}',
      '#v131RolesPanel .v131-sub{font-size:10px;color:#9FB1B5;line-height:1.65}',
      '#v131RolesPanel button,#v131RolesPanel select{touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
      '#v131RolesPanel .v131-close{min-height:32px;border:0;border-radius:8px;padding:5px 11px;background:rgba(255,255,255,.1);color:#EAF0F2;font:800 11px Changa,system-ui,sans-serif}',
      '#v131RolesPanel .v131-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;min-height:0;max-height:64vh;flex:1 1 auto;overflow:auto;padding:1px 2px 4px;overscroll-behavior:contain}',
      '#v131RolesPanel .v131-player{display:grid;grid-template-columns:minmax(0,1fr) minmax(118px,.95fr);align-items:center;gap:7px;min-width:0;padding:7px 8px;border-radius:9px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.07)}',
      '#v131RolesPanel .v131-meta{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '#v131RolesPanel .v131-name{font-size:11px;font-weight:900;color:#F1F4F5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#v131RolesPanel .v131-position{font-size:9px;color:#9FB0B7}',
      '#v131RolesPanel select{width:100%;min-width:0;min-height:35px;padding:5px 7px;border-radius:8px;border:1px solid rgba(220,198,134,.22);background:#17232B;color:#F5F7F8;font:800 10px Changa,system-ui,sans-serif}',
      '#v131RolesPanel .v131-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '#v131RolesPanel .v131-note{font-size:9px;line-height:1.6;color:#9FB1B5;flex:1}',
      '#v131RolesPanel .v131-actions{display:flex;gap:7px;flex:none}',
      '#v131RolesPanel .v131-apply{min-height:38px;border:0;border-radius:9px;padding:6px 14px;background:linear-gradient(110deg,#E9D18D,#B98D3B);color:#182026;font:900 11px Changa,system-ui,sans-serif}',
      '#v131RolesPanel .v131-cancel{min-height:38px;border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:6px 12px;background:rgba(255,255,255,.06);color:#DFE7E8;font:800 10px Changa,system-ui,sans-serif}',
      '@media(max-height:430px){#pause.v126ready.v131roles .pcard{max-height:91vh!important;padding:8px!important}#pause.v126ready .pcard{grid-template-rows:auto 36px 36px minmax(60px,1fr) 30px 30px 30px 30px!important}#v131RolesPanel{gap:6px}#v131RolesPanel .v131-player{padding:5px 6px}#v131RolesPanel select{min-height:30px}#v131RolesPanel .v131-list{gap:5px;max-height:60vh}#v131RolesPanel .v131-head strong{font-size:14px}}',
      '@media(max-width:520px){#v131RolesPanel .v131-list{grid-template-columns:1fr}#v131RolesPanel .v131-player{grid-template-columns:minmax(0,1fr) minmax(130px,.9fr)}}'
    ].join('\n');
    var s = el('style', '', css); s.id = 'v131RolesCSS'; document.head.appendChild(s);
  }

  function ensureButton() {
    var c = pauseCard(); if (!c) return null;
    var b = $('paRoles');
    if (!b) {
      b = el('button', 'btn ghost', T('أدوار اللاعبين', 'Player roles'));
      b.id = 'paRoles'; b.type = 'button';
      var settings = $('paSettings');
      if (settings && settings.parentNode === c) c.insertBefore(b, settings);
      else c.appendChild(b);
    }
    b.textContent = T('أدوار اللاعبين', 'Player roles');
    b.setAttribute('aria-label', T('تحديد الدور الفردي لكل لاعب', "Set each player individual role"));
    if (!b.__v131Bound) { b.__v131Bound = true; b.addEventListener('click', open); }
    return b;
  }

  function ensurePanel() {
    var c = pauseCard(); if (!c) return null;
    var p = $('v131RolesPanel');
    /* V134 keeps this live panel nested inside the unified Team Management shell. */
    if (p && p.parentNode !== c && !(p.closest && p.closest('#v134TeamManagementPanel'))) p.parentNode.removeChild(p);
    if (p) return p;
    p = el('section', '', null); p.id = 'v131RolesPanel';
    var head = el('div', 'v131-head');
    head.appendChild(el('strong', '', T('الأدوار الفردية للاعبين', 'Individual player roles')));
    var close = el('button', 'v131-close', T('رجوع للقائمة', 'Back to pause')); close.type = 'button'; close.setAttribute('data-v131-close', '1'); head.appendChild(close); p.appendChild(head);
    p.appendChild(el('div', 'v131-sub', T('اختر وظيفة كل لاعب داخل تشكيلتك. التعليمات تغيّر تمركزه الهجومي والدفاعي بدرجات محدودة، وتظل الخطة الجماعية والتكتيك المختار هما الأساس.', 'Assign each player a duty. Instructions make bounded positional adjustments while preserving your formation and team tactic.')));
    var list = el('div', 'v131-list'); list.id = 'v131RoleList'; p.appendChild(list);
    var foot = el('div', 'v131-foot'); foot.appendChild(el('div', 'v131-note', T('الحارس المتقدم يتقدم قليلًا فقط عند تهديد مرماه. الأدوار تتوقف تلقائيًا أثناء الركنيات والفاولات ورميات التماس.', 'Sweeper keeper advances only slightly when threatened. Duties are suspended during set pieces.')));
    var actions = el('div', 'v131-actions'); var cancel = el('button', 'v131-cancel', T('إلغاء', 'Cancel')); cancel.type = 'button'; cancel.setAttribute('data-v131-close', '1');
    var apply = el('button', 'v131-apply', T('تطبيق الأدوار', 'Apply roles')); apply.type = 'button'; apply.setAttribute('data-v131-apply', '1'); actions.appendChild(cancel); actions.appendChild(apply); foot.appendChild(actions); p.appendChild(foot);
    c.appendChild(p);
    if (!p.__v131Bound) { p.__v131Bound = true; p.addEventListener('change', onChange); p.addEventListener('click', onClick); }
    return p;
  }

  function playerIdentity(p) { return String(p.num == null ? '' : p.num) + '|' + String(p.name || ''); }
  function render() {
    var st = matchState(), panel = ensurePanel(); if (!st || !panel) return false;
    var list = $('v131RoleList'); if (!list) return false;
    list.textContent = ''; draftPlayers = st.team.pl.filter(function (p) { return p && !p.off; }).slice();
    draftPlayers.forEach(function (p, i) {
      var cat = classify(p), role = ROLE[cat], row = el('div', 'v131-player');
      var meta = el('div', 'v131-meta');
      var name = String(p.name || T('لاعب', 'Player'));
      meta.appendChild(el('div', 'v131-name', (p.num != null ? '#' + p.num + ' · ' : '') + name));
      meta.appendChild(el('div', 'v131-position', labelFor(p) + (p.role ? ' · ' + p.role : '')));
      row.appendChild(meta);
      var sel = el('select', ''); sel.setAttribute('aria-label', T('دور اللاعب ', 'Role for ') + name); sel.setAttribute('data-v131-player', String(i));
      role.options.forEach(function (opt) { var o = el('option', '', T(opt[1], opt[2])); o.value = opt[0]; sel.appendChild(o); });
      var current = p.v131Duty || 'auto';
      if (!role.options.some(function (o) { return o[0] === current; })) current = 'auto';
      sel.value = current; row.appendChild(sel); list.appendChild(row);
    });
    return true;
  }
  function open(e) {
    if (e && e.preventDefault) e.preventDefault();
    var st = matchState(), p = $('pause');
    if (!st || !p) { toast(T('افتح أدوار اللاعبين من قائمة إيقاف المباراة.', 'Open player roles from the match pause menu.')); return; }
    if (!render()) return;
    p.classList.remove('v125stats', 'v121subs', 'v130tactics');
    p.classList.add('v131roles');
  }
  function close() { var p = $('pause'); if (p) p.classList.remove('v131roles'); }
  function onChange(e) { if (e.target && e.target.matches && e.target.matches('[data-v131-player]')) { /* draft stays in the selects until Apply */ } }
  function onClick(e) {
    var closeBtn = e.target && e.target.closest ? e.target.closest('[data-v131-close]') : null;
    if (closeBtn) { e.preventDefault(); close(); return; }
    var applyBtn = e.target && e.target.closest ? e.target.closest('[data-v131-apply]') : null;
    if (applyBtn) { e.preventDefault(); var r = apply(); if (r.ok) close(); else toast(r.message); }
  }
  function apply() {
    var st = matchState(); if (!st) return { ok: false, message: T('المباراة لازم تكون متوقفة لتعديل الأدوار.', 'Pause the match before changing player roles.') };
    var list = $('v131RoleList'); if (!list) return { ok: false, message: T('قائمة اللاعبين غير متاحة.', 'Player list is unavailable.') };
    var updates = [], selects = list.querySelectorAll('[data-v131-player]');
    selects.forEach(function (sel) {
      var i = Number(sel.getAttribute('data-v131-player')), p = draftPlayers[i]; if (!p) return;
      var allowed = optionsFor(p).some(function (o) { return o[0] === sel.value; });
      if (!allowed) return;
      p.v131Duty = sel.value === 'auto' ? '' : sel.value;
      updates.push({ num: p.num, name: p.name, duty: p.v131Duty || 'auto', position: classify(p) });
    });
    st.team.v131DutyPlan = updates.map(function (u) { return { num: u.num, name: u.name, duty: u.duty }; });
    st.team.v131DutyRevision = (Number(st.team.v131DutyRevision) || 0) + 1;
    try { if (typeof st.match.ev === 'function') st.match.ev('playerduties', { team: st.team.idx, count: updates.length, revision: st.team.v131DutyRevision }); } catch (e) {}
    st.match.banner = { t: T('تم تطبيق أدوار اللاعبين', 'Player roles applied'), s: updates.filter(function (u) { return u.duty !== 'auto'; }).length + ' · ' + T('تعليمات فردية', 'individual duties'), life: 2.4, small: true };
    try { console.log('[V131] player duties applied', st.team.idx, updates); } catch (e) {}
    return { ok: true, count: updates.length, assigned: updates.filter(function (u) { return u.duty !== 'auto'; }).length };
  }

  function patchEngine() {
    try {
      var C = typeof Match !== 'undefined' ? Match : null;
      if (!C || !C.prototype) return false;
      var proto = C.prototype;
      if (!proto.__v131ShapeWrapped && typeof proto.shape === 'function') {
        var baseShape = proto.shape;
        proto.shape = function (p, att) {
          var target = baseShape.call(this, p, att);
          return transform(this, p, att, target);
        };
        Object.defineProperty(proto, '__v131ShapeWrapped', { value: true, configurable: false });
      }
      if (!proto.__v131GoWrapped && typeof proto.go === 'function') {
        var baseGo = proto.go;
        proto.go = function (p, target, speed) {
          if (p && p.role === 'GK' && p.v131Duty === 'gk_sweeper' && target && this.phase === 'play' && !this.restartKind && this.ball && !this.ball.shot && (!this.ball.owner || this.ball.owner.team !== p.team)) {
            var goal = this.ownG(p.team), threat = this.ball;
            if (Math.hypot(threat.x - goal[0], threat.y - goal[1]) < 28 && Math.hypot(target[0] - goal[0], target[1] - goal[1]) < 15) {
              target = [target[0] + p.team.dir * 1.15, target[1]];
            }
          }
          return baseGo.call(this, p, target, speed);
        };
        Object.defineProperty(proto, '__v131GoWrapped', { value: true, configurable: false });
      }
      return true;
    } catch (e) { try { console.warn('[V131] engine hook unavailable', e); } catch (_) {} return false; }
  }

  function boot() { try { injectCSS(); ensureButton(); ensurePanel(); patchEngine(); } catch (e) {} }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Backspace') && $('pause') && $('pause').classList.contains('v131roles')) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);
  window.__V131ROLES = { boot: boot, open: open, close: close, render: render, apply: apply, classify: classify, optionsFor: optionsFor, transform: transform, state: matchState, patchEngine: patchEngine };
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 300); });
})();

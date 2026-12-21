/* مسيرة نجم V128 — إصلاح تفاعل التبديلات
   يطابق شرط إظهار الزر مع شرط تشغيله، ويعرض التبديلات المعلّقة التي تنتظر توقف اللعب.
   لا يغير قواعد المحرك؛ التنفيذ الفعلي يمر عبر Match.sub() الأصلية. */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function A() { try { return (typeof App !== 'undefined' && App) ? App : (window.App || null); } catch (e) { return window.App || null; } }
  function toast(msg) { try { var fn = window.toast; if (typeof fn === 'function') fn(msg); } catch (e) {} }
  function escapeHTML(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); }
  var ALLOWED = ['quick', 'cup', 'coach', 'tournament', 'continental'];
  var selectedOut = null;
  var refreshTimer = null;

  function modeAllowed(a, m) {
    if (!a || !m || !m.human || !m.t || !m.t[m.human.team]) return false;
    var modes = [a.mode, m.mode, window.__MN_MODE].map(function (v) { return String(v || '').toLowerCase(); });
    if (a.quick || modes.some(function (v) { return ALLOWED.indexOf(v) >= 0; })) return true;
    if (modes.some(function (v) { return v === 'career' || v === 'train'; })) return false;
    try { if (a.c) return false; } catch (e) {}
    try { if (window.__v122 && typeof window.__v122.mode === 'function' && window.__v122.mode() === 'legend') return false; } catch (e) {}
    return true;
  }
  function current() {
    var a = A(), m = a && a.match;
    if (!m || !m.human || !m.t) return null;
    var team = m.t[m.human.team];
    if (!team || !Array.isArray(team.pl) || !Array.isArray(team.bench)) return null;
    return { app: a, match: m, team: team };
  }
  function pendingFor(m, team) {
    return Array.isArray(m && m.subQ) ? m.subQ.filter(function (q) { return q && q.t === team; }) : [];
  }
  function pendingCount(m, team) { return pendingFor(m, team).length; }
  function notifyClass() {
    /* V134 embeds the substitution picker inside the unified Team Management panel.
       In that mode, do not activate V121's full-card takeover layout. */
    try { if (window.__V134_MANAGEMENT_OPEN) return; } catch (e) {}
    var p = $('pause');
    if (p) p.classList.add('v121subs');
  }
  function close() {
    var p = $('pause'), box = $('subPanel');
    selectedOut = null;
    if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
    if (box) { box.innerHTML = ''; box.style.display = 'none'; }
    if (p) p.classList.remove('v121subs');
  }
  function makeRow(player, index, kind, selected, queued, locked) {
    var cls = 'subrow v128-subrow' + (selected ? ' out' : '') + (queued ? ' v128-pending' : '') + (locked ? ' v128-locked' : '');
    var attr = queued || locked ? '' : ' data-v128-' + kind + '="' + index + '"';
    var label = queued ? 'قيد الانتظار' : (locked ? 'غير متاح' : (kind === 'out' ? 'اختيار للخروج' : 'اختيار للدخول'));
    return '<div class="' + cls + '"' + attr + ' role="button" tabindex="' + (queued || locked ? '-1' : '0') + '">' +
      '<span class="sn">' + escapeHTML(player.name) + '</span>' +
      '<span class="sr">' + escapeHTML(player.nat || player.role || '') + '</span>' +
      '<span class="ss">' + Math.round(Number(player.stam) || 0) + '%</span>' +
      '<small class="v128-rowstate">' + label + '</small></div>';
  }
  function render() {
    var state = current(), box = $('subPanel');
    if (!state || !box) { close(); return; }
    var m = state.match, t = state.team, pending = pendingFor(m, t);
    if (selectedOut && t.pl.indexOf(selectedOut) < 0) selectedOut = null;
    var remaining = Math.max(0, 5 - (Number(t.subs) || 0) - pending.length);
    var pendingOut = pending.map(function (q) { return q.out; });
    var pendingIn = pending.map(function (q) { return q.inp; });
    var html = '<div class="subhead"><span class="ttl">التبديلات — متاح ' + remaining + ' من 5</span>' +
      '<button class="btn ghost subx" type="button" data-v128-close>تمام</button></div>';
    html += '<div class="subh">اختار لاعبًا من الملعب، ثم اختار البديل. أثناء اللعب يُسجّل التبديل وينفّذ عند أول توقف.</div>';
    if (pending.length) {
      html += '<div class="v128-pendingnote">⏳ ' + pending.length + ' تبديل معلّق — هيتنفذ عند توقف اللعب.</div>';
    }
    if (remaining <= 0) html += '<div class="v128-limitnote">اكتملت التبديلات الخمسة لهذا الفريق.</div>';
    html += '<div class="subcols"><div class="subcol"><div class="subh">في الملعب — اللياقة</div>';
    html += t.pl.map(function (p, i) { return makeRow(p, i, 'out', selectedOut === p, pendingOut.indexOf(p) >= 0, false); }).join('');
    html += '</div><div class="subcol"><div class="subh">البدلاء — اللياقة</div>';
    html += t.bench.length ? t.bench.map(function (p, i) { return makeRow(p, i, 'in', false, pendingIn.indexOf(p) >= 0, remaining <= 0); }).join('') : '<div class="subh">مفيش بدلاء متاحين</div>';
    html += '</div></div>';
    if (box.innerHTML !== html) box.innerHTML = html;
    box.style.display = 'block';
    notifyClass();
  }
  function performSwap(m, team, out, incoming) {
    var pending = pendingCount(m, team);
    if ((Number(team.subs) || 0) + pending >= 5) return { ok: false, reason: 'limit' };
    if (!out || team.pl.indexOf(out) < 0 || !incoming || team.bench.indexOf(incoming) < 0) return { ok: false, reason: 'players' };
    if (pendingFor(m, team).some(function (q) { return q.out === out || q.inp === incoming; })) return { ok: false, reason: 'pending' };
    if (typeof m.sub !== 'function') return { ok: false, reason: 'engine' };
    var ok = false;
    try { ok = !!m.sub(team, out, incoming); } catch (e) { ok = false; }
    if (!ok) return { ok: false, reason: 'window' };
    var queued = pendingFor(m, team).some(function (q) { return q.out === out && q.inp === incoming; });
    return { ok: true, queued: queued };
  }
  function handlePanelClick(e) {
    var closeBtn = e.target && e.target.closest ? e.target.closest('[data-v128-close]') : null;
    if (closeBtn) { e.preventDefault(); close(); return; }
    var outRow = e.target && e.target.closest ? e.target.closest('[data-v128-out]') : null;
    var inRow = e.target && e.target.closest ? e.target.closest('[data-v128-in]') : null;
    if (!outRow && !inRow) return;
    e.preventDefault();
    var state = current();
    if (!state) { close(); return; }
    if (!modeAllowed(state.app, state.match)) { toast('التبديلات غير متاحة في هذا الوضع.'); close(); return; }
    if (outRow) {
      var oi = Number(outRow.getAttribute('data-v128-out'));
      selectedOut = Number.isInteger(oi) ? state.team.pl[oi] || null : null;
      render();
      if (selectedOut) toast('تم اختيار ' + selectedOut.name + ' للخروج. اختار البديل.');
      return;
    }
    if (inRow) {
      if (!selectedOut) { toast('اختار اللاعب اللي هيخرج أولًا.'); return; }
      var ii = Number(inRow.getAttribute('data-v128-in'));
      var incoming = Number.isInteger(ii) ? state.team.bench[ii] || null : null;
      var outgoing = selectedOut;
      var result = performSwap(state.match, state.team, outgoing, incoming);
      if (!result.ok) {
        var msg = result.reason === 'limit' ? 'اكتملت التبديلات الخمسة.' :
          result.reason === 'players' ? 'اختيار اللاعبين لم يعد صالحًا. حدّث القائمة وحاول مجددًا.' :
          result.reason === 'pending' ? 'أحد اللاعبين موجود بالفعل في تبديل معلّق.' :
          result.reason === 'engine' ? 'نظام التبديلات غير متاح في هذه المباراة.' :
          'التبديل غير متاح الآن؛ قد تكون نافذة التبديل مغلقة أو اللاعب مرتبطًا باستئناف اللعب.';
        toast(msg); render(); return;
      }
      selectedOut = null;
      toast(result.queued ? 'تم تسجيل التبديل؛ هيتنفذ عند أول توقف للعب.' : 'تم التبديل بنجاح.');
      render();
    }
  }
  function open() {
    var state = current(), btn = $('paSubs'), box = $('subPanel'), p = $('pause');
    if (!state || !btn || !box || !p) return;
    if (!modeAllowed(state.app, state.match)) { toast('التبديلات غير متاحة في هذا الوضع.'); return; }
    if (box.style.display === 'block' && p.classList.contains('v121subs')) { close(); return; }
    selectedOut = null;
    render();
    if (!refreshTimer) refreshTimer = setInterval(function () {
      var pause = $('pause');
      if (!pause || !pause.classList.contains('v121subs')) { close(); return; }
      render();
    }, 700);
  }
  function syncVisibility() {
    var btn = $('paSubs'), state = current();
    if (btn) btn.style.display = state && modeAllowed(state.app, state.match) ? '' : 'none';
  }
  function boot() {
    var btn = $('paSubs'), box = $('subPanel');
    if (!btn || !box) return false;
    /* overwrite the legacy inline handlers: V124's old click gate could disagree with V121's visibility gate. */
    btn.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); open(); };
    box.onclick = handlePanelClick;
    syncVisibility();
    try { window.__V128Subs = { modeAllowed: modeAllowed, pendingCount: pendingCount, performSwap: performSwap, open: open, close: close, render: render, syncVisibility: syncVisibility }; } catch (e) {}
    return true;
  }
  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', function () { boot(); setTimeout(boot, 250); });
})();

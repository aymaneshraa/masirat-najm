/* مسيرة نجم V132 — دعم الحارس المتقدم وقراءة الكرات خلف الدفاع
   يوسّع دور الحارس المتقدم المختار في V131 فقط:
   - عمق تمركز متدرج ومحدود عند استحواذ الخصم في اللعب المفتوح.
   - اعتراض محسوب للكرة الأرضية المتجهة إلى منطقة الجزاء إذا كان الحارس قادرًا على الوصول قبل الجميع.
   لا يغير فيزياء الكرة أو احتمالات التصدي أو توقيت الارتماء أو تحكم اللاعب البشري.
*/
(function () {
  'use strict';
  if (typeof Match === 'undefined' || !Match.prototype || window.__V132_GK_ROLE_AWARENESS) return;
  var proto = Match.prototype;
  if (typeof proto.gkAI !== 'function' || typeof proto.go !== 'function') return;

  var oldGKAI = proto.gkAI;
  var oldGo = proto.go;
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var finite = function (v, fallback) { return Number.isFinite(v) ? v : fallback; };
  var hyp = function (x, y) { return Math.hypot(x, y); };
  var humanKeeper = function (m, p) {
    return !!(m && p && p.role === 'GK' && p.team && p.v131Duty === 'gk_sweeper' &&
      m.human && Number(m.human.team) === Number(p.team.idx));
  };
  var otherTeam = function (m, team) {
    if (!m || !Array.isArray(m.t)) return null;
    return m.t.find(function (t) { return t && t !== team; }) || null;
  };
  function estimateETA(player, point, factor) {
    if (!player || player.off || player.stun > .12 || player.slide > .12 || player.upT > .12) return 99;
    var speed = clamp(finite(player.mse, finite(player.ms, 6.2)) * (factor || .9), 3.8, 10.5);
    return hyp(finite(player.x, 0) - point[0], finite(player.y, 0) - point[1]) / speed;
  }

  /* Returns a candidate only for a realistic, reachable through-ball situation. */
  function interceptCandidate(m, p) {
    if (!humanKeeper(m, p) || !m.ball || m.phase !== 'play' || m.restartKind || m.pen) return null;
    var b = m.ball, t = p.team;
    if (b.owner || b.inHands || b.shot || !b.last || b.last.team === t) return null;
    if (p.off || finite(p.diveT, 0) > 0 || finite(p.upT, 0) > .05 || finite(p.stun, 0) > .12 || finite(p.slide, 0) > .12 || p.pend) return null;
    if (finite(b.z, 0) > .72) return null;

    var goal;
    try { goal = m.ownG(t); } catch (_) { return null; }
    if (!Array.isArray(goal) || !Number.isFinite(goal[0]) || !Number.isFinite(goal[1])) return null;
    var vx = finite(b.vx, 0), vy = finite(b.vy, 0);
    if (hyp(vx, vy) < 2.0 || Math.abs(vx) < .55) return null;
    var lineTime = (goal[0] - finite(b.x, NaN)) / vx;
    if (!Number.isFinite(lineTime) || lineTime < .08 || lineTime > 1.55) return null;
    var lineY = finite(b.y, 34) + vy * lineTime;
    var cy = typeof CY === 'number' ? CY : 34;
    var halfGoal = typeof GW === 'number' ? GW * .5 : 3.66;
    if (Math.abs(lineY - cy) > halfGoal + 8.4) return null;
    var goalDistance = hyp(finite(b.x, 0) - goal[0], finite(b.y, cy) - cy);
    if (goalDistance > 34) return null;

    var meetTime = clamp(lineTime * .76, .14, 1.05);
    var point;
    try { point = typeof m.ballAt === 'function' ? m.ballAt(meetTime) : [b.x + vx * meetTime, b.y + vy * meetTime]; }
    catch (_) { point = [b.x + vx * meetTime, b.y + vy * meetTime]; }
    if (!Array.isArray(point) || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return null;
    if (hyp(point[0] - goal[0], point[1] - goal[1]) > 26) return null;
    if (typeof m.inArea === 'function') {
      var inside = false;
      try { inside = !!m.inArea(t, point[0], point[1]); } catch (_) {}
      // A sweeper may meet the ball just outside the box, but never chase it far upfield.
      if (!inside && hyp(point[0] - goal[0], point[1] - goal[1]) > 18.5) return null;
    }

    var keeperETA = estimateETA(p, point, .9);
    if (keeperETA > meetTime + .12) return null;
    var mates = (t.pl || []).filter(function (q) { return q && q !== p && q.role !== 'GK'; });
    for (var i = 0; i < mates.length; i++) {
      if (estimateETA(mates[i], point, .92) + .22 < keeperETA) return null;
    }
    var opp = otherTeam(m, t);
    if (opp && Array.isArray(opp.pl)) {
      for (var j = 0; j < opp.pl.length; j++) {
        var rival = opp.pl[j];
        if (!rival || rival.role === 'GK') continue;
        if (estimateETA(rival, point, .92) + .08 < keeperETA) return null;
      }
    }
    return { point: [point[0], point[1]], eta: keeperETA, meetTime: meetTime, lineTime: lineTime, reason: 'reachable-through-ball' };
  }

  /* Add a little sweeper depth behind the defensive line, without moving into the ball itself. */
  proto.go = function (p, target, speed) {
    var result = oldGo.apply(this, arguments);
    try {
      if (!humanKeeper(this, p) || !Array.isArray(p.tgt) || this.phase !== 'play' || this.restartKind || this.pen) return result;
      var b = this.ball, t = p.team;
      if (!b || b.shot || b.inHands || !b.owner || b.owner.team === t || b.owner.role === 'GK') return result;
      if (finite(p.diveT, 0) > 0 || finite(p.upT, 0) > .05 || finite(p.stun, 0) > .12) return result;
      // Do not bend an urgent charge/claim target toward the goal line.
      if (hyp(p.tgt[0] - b.x, p.tgt[1] - b.y) < 4.8) return result;
      var goal = this.ownG(t), dir = Number(t.dir) === -1 ? -1 : 1;
      var depth = (p.tgt[0] - goal[0]) * dir;
      if (!Number.isFinite(depth) || depth < .35 || depth > 7.2) return result;
      var ballForward = (b.x - goal[0]) * dir;
      if (!Number.isFinite(ballForward) || ballForward < 9 || ballForward > 78) return result;
      var line = finite(t.T && t.T.line, 0);
      var extra = clamp(.22 + ballForward * .016 + clamp(line, -8, 8) * .035, .20, 1.55);
      // Keep a conservative line when the carrier is already close to the penalty area.
      if (ballForward < 18) extra *= .48;
      var desiredDepth = clamp(depth + extra, depth, 6.35);
      p.tgt = [goal[0] + dir * desiredDepth, clamp(p.tgt[1], 2.5, (typeof W === 'number' ? W : 68) - 2.5)];
      p._v132SweeperDepth = { base: depth, final: desiredDepth, ballForward: ballForward };
    } catch (e) { try { console.warn('[V132] sweeper depth skipped', e); } catch (_) {} }
    return result;
  };

  /* After the standard keeper logic, optionally step out to a ball already travelling into the box. */
  proto.gkAI = function (p, dt) {
    var result = oldGKAI.apply(this, arguments);
    try {
      var candidate = interceptCandidate(this, p);
      if (!candidate) { if (p && p._v132Intercept) p._v132Intercept = null; return result; }
      var speed = Math.max(3.8, finite(p.mse, finite(p.ms, 6.2)));
      p.tgt = candidate.point.slice();
      p.spd = speed * clamp(candidate.eta / candidate.meetTime, .78, 1.04);
      p._v132Intercept = { at: finite(this.time, 0), point: candidate.point.slice(), eta: candidate.eta, meetTime: candidate.meetTime };
    } catch (e) { try { console.warn('[V132] through-ball read skipped', e); } catch (_) {} }
    return result;
  };

  window.__V132_GK_ROLE_AWARENESS = true;
  window.__V132GK = { interceptCandidate: interceptCandidate, humanKeeper: humanKeeper };
  window.V132_BUILD = 'V132-GK-ROLE-AWARENESS';
})();

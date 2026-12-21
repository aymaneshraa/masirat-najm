/* مسيرة نجم V133 — تغطية قناة الظهير عند الارتداد الدفاعي
   بعد فقدان الكرة بينما الظهير متقدم، يكلّف لاعب ارتكاز أو قلب دفاع متاحًا
   بتغطية نصف المساحة خلف الظهير. لا يسحب الضاغط أو المراقب أو اللاعب البشري
   من مهمته، ويحترم التكتيك والأدوار الفردية والكرات الثابتة.
*/
(function () {
  'use strict';
  if (typeof Match === 'undefined' || !Match.prototype || window.__V133_CHANNEL_COVER) return;
  var proto = Match.prototype;
  if (typeof proto.think !== 'function' || typeof proto.goS !== 'function') return;

  var oldThink = proto.think;
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var finite = function (v, fallback) { return Number.isFinite(v) ? v : fallback; };
  var hyp = function (x, y) { return Math.hypot(x, y); };
  var pitchL = function () { return typeof L === 'number' && L > 20 ? L : 105; };
  var pitchW = function () { return typeof W === 'number' && W > 20 ? W : 68; };
  var ownPoint = function (team, p) {
    var dir = Number(team && team.dir) === -1 ? -1 : 1;
    return dir === 1 ? [finite(p.x, NaN), finite(p.y, NaN)] : [pitchL() - finite(p.x, NaN), pitchW() - finite(p.y, NaN)];
  };
  var worldPoint = function (team, p) {
    var dir = Number(team && team.dir) === -1 ? -1 : 1;
    return dir === 1 ? [p[0], p[1]] : [pitchL() - p[0], pitchW() - p[1]];
  };
  var humanControls = function (m, p) {
    var h = m && m.human;
    return !!(h && (p === h.ctrl || p === h.p2));
  };
  function clearTeam(team) {
    if (team && team._v133ChannelCover && team._v133ChannelCover.player) {
      team._v133ChannelCover.player._v133ChannelCover = false;
    }
    if (team) team._v133ChannelCover = null;
  }
  function assignedElsewhere(team, p) {
    if (!team || !p) return true;
    if (p === team.chaser || p === team.second) return true;
    if (team.cut && team.cut.p === p) return true;
    if (team.run && team.run.p === p) return true;
    if (team.third && team.third.p === p) return true;
    if (team.mk && typeof team.mk.has === 'function' && team.mk.has(p)) return true;
    if (team._v45CrossMark && team._v45CrossMark.p === p) return true;
    if (team._v46ThroughMark && team._v46ThroughMark.player === p) return true;
    if (team._v47LaneScreen && team._v47LaneScreen.player === p) return true;
    if (team._v80Screen && team._v80Screen.p === p) return true;
    return false;
  }
  function eligibleCoverPlayer(m, team, p) {
    if (!p || p.team !== team || (p.role !== 'DF' && p.role !== 'MF') || p.off || p.subbed) return false;
    if (finite(p.stun, 0) > .12 || finite(p.slide, 0) > .12 || finite(p.upT, 0) > .12 || finite(p.enterT, 0) > .12) return false;
    if (finite(p.stam, 100) < 26 || p.wallP || p.spT || p.pend || humanControls(m, p)) return false;
    if (assignedElsewhere(team, p)) return false;
    // Protect player instructions that explicitly pull a central midfielder forward.
    if (p.v131Duty === 'cm_box' || p.v131Duty === 'cm_playmaker' || p.v131Duty === 'wg_inside' || p.v131Duty === 'st_false9') return false;
    return true;
  }
  function isCentralCoverCandidate(team, p) {
    var baseY = finite(p.by, 34);
    if (Math.abs(baseY - 34) > 15.5) return false;
    if (p.role === 'DF') return true; // centre-back
    if (p.role === 'MF') {
      var baseX = finite(p.bx, 50);
      return baseX <= 38.5 || p.v131Duty === 'dm_anchor' || p.v131Duty === 'dm_ballwinner' || p.v131Duty === 'dm_deepplay';
    }
    return false;
  }
  function findThreat(m, team, carrier) {
    var carrierPos = ownPoint(team, carrier);
    if (!Number.isFinite(carrierPos[0]) || !Number.isFinite(carrierPos[1])) return null;
    var best = null;
    for (var i = 0; i < (team.pl || []).length; i++) {
      var fb = team.pl[i];
      if (!fb || fb.role !== 'DF' || fb.off || fb.subbed) continue;
      var side = Math.sign(finite(fb.by, 34) - 34);
      if (!side) continue;
      var pos = ownPoint(team, fb);
      if (!Number.isFinite(pos[0]) || !Number.isFinite(pos[1])) continue;
      // A selected overlap duty can trigger slightly earlier; otherwise detect a naturally high fullback.
      var minAdvanced = fb.v131Duty === 'fb_overlap' ? 46 : 56;
      if (pos[0] < minAdvanced) continue;
      if (side * (carrierPos[1] - 34) < -2 || Math.abs(carrierPos[1] - 34) < 6.5 || Math.abs(carrierPos[1] - 34) > 26) continue;
      if (Math.abs(carrierPos[1] - pos[1]) > 18) continue;
      // The opponent has attacked the space behind or level with the advanced fullback.
      var relativeDepth = pos[0] - carrierPos[0];
      if (relativeDepth < -13 || relativeDepth > 27) continue;
      if (carrierPos[0] > 80 || carrierPos[0] < 10) continue;
      var score = Math.abs(carrierPos[1] - pos[1]) + Math.max(0, 58 - pos[0]) * .08 + (fb.v131Duty === 'fb_overlap' ? -.8 : 0);
      if (!best || score < best.score) best = { fullback: fb, side: side, fullbackPos: pos, carrierPos: carrierPos, score: score };
    }
    return best;
  }
  function chooseCoverPlayer(m, team, threat, target) {
    var state = team._v133ChannelCover;
    if (state && state.fullback === threat.fullback && eligibleCoverPlayer(m, team, state.player) &&
        isCentralCoverCandidate(team, state.player)) return state.player;
    var best = null, bestScore = Infinity;
    for (var i = 0; i < (team.pl || []).length; i++) {
      var p = team.pl[i];
      if (!eligibleCoverPlayer(m, team, p) || !isCentralCoverCandidate(team, p)) continue;
      var pos = ownPoint(team, p);
      if (!Number.isFinite(pos[0]) || !Number.isFinite(pos[1])) continue;
      var dist = hyp(pos[0] - target[0], pos[1] - target[1]);
      if (dist > 25) continue;
      var speed = clamp(finite(p.mse, finite(p.ms, 6.5)), 4, 10);
      var eta = dist / speed;
      var dutyBonus = p.v131Duty === 'dm_anchor' || p.v131Duty === 'dm_ballwinner' ? .42 :
        p.v131Duty === 'dm_deepplay' ? .24 : 0;
      var roleCost = p.role === 'MF' ? -.18 : .22; // use the pivot before splitting the centre-back pair
      var score = eta + roleCost - dutyBonus + Math.abs(pos[1] - target[1]) * .012;
      if (score < bestScore) { bestScore = score; best = p; }
    }
    return best;
  }
  function applyTeamCover(m, team, carrier) {
    if (!m || !team || !carrier || carrier.team === team || carrier.role === 'GK') { clearTeam(team); return; }
    var b = m.ball;
    if (m.phase !== 'play' || m.restartKind || m.pen || !b || b.shot || b.inHands || finite(b.z, 0) > 1.25) { clearTeam(team); return; }
    var threat = findThreat(m, team, carrier);
    if (!threat) { clearTeam(team); return; }

    var tactics = team.T || {};
    var line = clamp(finite(tactics.line, 0), -12, 12);
    // High lines hold the cover a little closer to the ball; low blocks protect the goal-side space.
    var depthOffset = clamp(5.7 - line * .13, 4.0, 7.4);
    var target = [clamp(threat.carrierPos[0] - depthOffset, 7, 76), clamp(34 + threat.side * 11.5, 4, pitchW() - 4)];
    var player = chooseCoverPlayer(m, team, threat, target);
    if (!player) { clearTeam(team); return; }

    var state = team._v133ChannelCover;
    if (state && state.player && state.player !== player) state.player._v133ChannelCover = false;
    team._v133ChannelCover = { player: player, fullback: threat.fullback, carrier: carrier, target: target.slice(), at: finite(m.time, 0), side: threat.side };
    player._v133ChannelCover = true;
    var world = worldPoint(team, target);
    try { m.goS(player, world, .86); } catch (_) { clearTeam(team); }
  }

  proto.think = function () {
    var result = oldThink.apply(this, arguments);
    try {
      var b = this.ball;
      if (!b || !Array.isArray(this.t) || this.phase !== 'play' || this.restartKind || !b.owner || b.shot || b.inHands) {
        (this.t || []).forEach(clearTeam);
        return result;
      }
      for (var i = 0; i < this.t.length; i++) {
        applyTeamCover(this, this.t[i], b.owner);
      }
    } catch (e) {
      try { console.warn('[V133] defensive channel cover skipped', e); } catch (_) {}
    }
    return result;
  };

  window.__V133_CHANNEL_COVER = true;
  window.__V133DEF = {
    findThreat: findThreat,
    eligibleCoverPlayer: eligibleCoverPlayer,
    applyTeamCover: applyTeamCover,
    clearTeam: clearTeam
  };
  window.V133_BUILD = 'V133-FULLBACK-CHANNEL-COVER';
})();

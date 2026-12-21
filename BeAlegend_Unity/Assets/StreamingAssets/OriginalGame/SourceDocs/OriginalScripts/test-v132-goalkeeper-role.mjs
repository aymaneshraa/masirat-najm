import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve('www');
const noop = () => {};
class FakeMatch {
  constructor(dir = 1) {
    this.phase = 'play'; this.restartKind = null; this.pen = null; this.time = 12;
    this.human = { team: 0 };
    this.t = [
      { idx: 0, dir, T: { line: 3 }, pl: [] },
      { idx: 1, dir: -dir, T: { line: 0 }, pl: [] }
    ];
    this.ball = { x: dir === 1 ? 15 : 90, y: 34, z: 0, vx: dir === 1 ? -10 : 10, vy: 0, owner: null, inHands: false, shot: null, last: { team: this.t[1] } };
  }
  ownG(team) { return team.dir === 1 ? [0, 34] : [105, 34]; }
  ballAt(t) { return [this.ball.x + this.ball.vx * t, this.ball.y + this.ball.vy * t]; }
  inArea(team, x, y) { const g = this.ownG(team); return Math.abs(x - g[0]) <= 18 && Math.abs(y - 34) <= 22; }
  go(p, target, speed) { p.tgt = target ? target.slice() : null; p.spd = (p.mse || 6) * speed; return true; }
  gkAI(p) { this.go(p, [this.ownG(p.team)[0] + p.team.dir * 3, 34], .8); return 'base'; }
}
const document = { readyState: 'complete', getElementById: () => null, createElement: () => ({ style: {}, classList: { add: noop, remove: noop }, appendChild: noop }), addEventListener: noop };
const window = { App: null, I18N: { lang: 'ar' }, addEventListener: noop };
const sandbox = { window, document, Match: FakeMatch, console: { log: noop, warn: noop }, setTimeout: noop, clearInterval: noop, setInterval: noop, Math, Number, Array, Object, String, JSON };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/v131-player-duties.js'), 'utf8'), sandbox, { filename: 'v131-player-duties.js' });
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/v132-goalkeeper-role-awareness.js'), 'utf8'), sandbox, { filename: 'v132-goalkeeper-role-awareness.js' });
const api = window.__V132GK;
assert.ok(api, 'V132 goalkeeper API exposed');

function makeKeeper(m, x = 2) {
  const p = { role: 'GK', team: m.t[0], v131Duty: 'gk_sweeper', x, y: 34, mse: 7.2, ms: 6.2, diveT: 0, upT: 0, stun: 0, slide: 0, tgt: null };
  m.t[0].pl.push(p); return p;
}
const m1 = new FakeMatch(1), k1 = makeKeeper(m1, 2);
const c1 = api.interceptCandidate(m1, k1);
assert.ok(c1, 'reachable ground through-ball produces a sweeper intercept candidate');
assert.ok(c1.point[0] > 0 && c1.point[0] < 15, 'candidate stays between keeper and approaching ball');
m1.gkAI(k1, 1 / 60);
assert.deepEqual(k1.tgt, c1.point, 'gkAI uses calculated interception point');
assert.ok(k1._v132Intercept, 'interception decision is traceable');

const away = new FakeMatch(1); away.ball.vx = 8; const ka = makeKeeper(away);
assert.equal(api.interceptCandidate(away, ka), null, 'ball moving away from own goal is ignored');
const restart = new FakeMatch(1); restart.restartKind = 'corner'; const kr = makeKeeper(restart);
assert.equal(api.interceptCandidate(restart, kr), null, 'set pieces are ignored');
const shot = new FakeMatch(1); shot.ball.shot = { by: shot.t[1].pl[0] }; const ks = makeKeeper(shot);
assert.equal(api.interceptCandidate(shot, ks), null, 'active shots remain under core goalkeeper logic');
const opponent = new FakeMatch(1); opponent.human = { team: 1 }; const ko = makeKeeper(opponent);
assert.equal(api.interceptCandidate(opponent, ko), null, 'the patch does not affect a non-user goalkeeper');
const covered = new FakeMatch(1); const kc = makeKeeper(covered); covered.t[0].pl.push({ role: 'DF', team: covered.t[0], x: 4.6, y: 34, mse: 8.5, off: false, stun: 0, slide: 0, upT: 0 });
assert.equal(api.interceptCandidate(covered, kc), null, 'a closer teammate keeps responsibility for the ball');
const rivalFirst = new FakeMatch(1); const kf = makeKeeper(rivalFirst); rivalFirst.t[1].pl.push({ role: 'FW', team: rivalFirst.t[1], x: 4.6, y: 34, mse: 8.2, off: false, stun: 0, slide: 0, upT: 0 });
assert.equal(api.interceptCandidate(rivalFirst, kf), null, 'the keeper does not rush when an opponent arrives first');
const normal = new FakeMatch(1), kn = { role: 'GK', team: normal.t[0], v131Duty: '', x: 2, y: 34, mse: 7, tgt: null };
normal.t[0].pl.push(kn); normal.ball.owner = { team: normal.t[1], role: 'FW', x: 32, y: 34 };
normal.go(kn, [4, 34], .8);
assert.deepEqual(kn.tgt, [4, 34], 'traditional keeper movement remains unchanged');

const attacking = new FakeMatch(1), ka2 = makeKeeper(attacking, 2);
attacking.ball.owner = { team: attacking.t[1], role: 'FW', x: 52, y: 34 };
attacking.go(ka2, [4, 34], .8);
assert.ok(ka2.tgt[0] > 4, 'sweeper keeper advances beyond the regular keeper target');
assert.ok(ka2.tgt[0] <= 6.35, 'sweeper depth remains bounded');
const mirrored = new FakeMatch(-1), km = makeKeeper(mirrored, 103);
mirrored.ball.owner = { team: mirrored.t[1], role: 'FW', x: 53, y: 34 };
mirrored.go(km, [101, 34], .8);
assert.ok(km.tgt[0] < 101 && km.tgt[0] >= 98.65, 'sweeper depth mirrors correctly for opposite direction');

console.log('V132 goalkeeper-role tests passed: through-ball interception, opponent/set-piece/shot guards, traditional keeper isolation, bounded and mirrored sweeper depth.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve('www');
const source = fs.readFileSync(path.join(root, 'js/v133-fullback-channel-cover.js'), 'utf8');
const noop = () => {};
class FakeMatch {
  constructor(dir = 1) {
    this.phase = 'play'; this.restartKind = null; this.pen = null; this.time = 12;
    this.human = { team: 0, ctrl: null, p2: null };
    this.ball = { owner: null, shot: null, inHands: false, z: 0 };
    this.t = [];
    this.goSCalls = [];
  }
  think() { this._thinkCalled = true; return 'base-think'; }
  goS(p, target, speed) { this.goSCalls.push({ p, target: target.slice(), speed }); p._target = target.slice(); }
}
function makeTeam(idx, dir) {
  return { idx, dir, T: { line: 0 }, pl: [], chaser: null, second: null, mk: new Map() };
}
function makeScenario(dir = 1) {
  const m = new FakeMatch(dir);
  const home = makeTeam(0, dir), away = makeTeam(1, -dir);
  const toWorld = (x, y) => dir === 1 ? [x, y] : [105 - x, 68 - y];
  const at = (team, role, num, ownX, ownY, props = {}) => {
    const [x, y] = toWorld(ownX, ownY);
    const p = { team, role, num, x, y, bx: props.bx ?? 30, by: props.by ?? 34, mse: 7, ms: 6.5, stam: 90, ...props };
    team.pl.push(p); return p;
  };
  const fullback = at(home, 'DF', 2, 65, 58, { bx: 17, by: 58, v131Duty: 'fb_overlap' });
  const centreBack = at(home, 'DF', 5, 42, 34, { bx: 16, by: 34 });
  const dm = at(home, 'MF', 6, 48, 37, { bx: 30, by: 34, v131Duty: 'dm_anchor' });
  const human = at(home, 'FW', 10, 70, 34, { bx: 60, by: 34 });
  m.human = { team: 0, ctrl: human, p2: null };
  const carrierWorld = toWorld(54, 58);
  const carrier = { team: away, role: 'FW', x: carrierWorld[0], y: carrierWorld[1], num: 9 };
  away.pl.push(carrier);
  m.t = [home, away]; m.ball.owner = carrier;
  return { m, home, away, fullback, centreBack, dm, human, carrier, toWorld };
}

const document = { readyState: 'complete', addEventListener: noop, getElementById: () => null };
function load(dir = 1) {
  const sandbox = { window: {}, document, Match: FakeMatch, console: { log: noop, warn: noop }, Number, Math, Array, Object, String, JSON, Map };
  vm.runInNewContext(source, sandbox, { filename: 'v133-fullback-channel-cover.js' });
  assert.equal(sandbox.window.__V133_CHANNEL_COVER, true, 'V133 hook attaches');
  return { sandbox, api: sandbox.window.__V133DEF };
}

// Normal orientation: an overlap full-back is caught high by a same-side counter.
{
  const { api } = load();
  const s = makeScenario(1);
  const out = s.m.think(1 / 60);
  assert.equal(out, 'base-think', 'base Match.think return value is preserved');
  assert.ok(s.m._thinkCalled, 'base match simulation still runs');
  assert.equal(s.home._v133ChannelCover.player, s.dm, 'holding midfielder is selected for cover');
  assert.equal(s.dm._v133ChannelCover, true, 'cover assignment is traceable on the selected player');
  const call = s.m.goSCalls.find((x) => x.p === s.dm);
  assert.ok(call, 'selected DM receives a movement target');
  assert.ok(call.target[0] < s.carrier.x && call.target[1] > 34, 'cover target sits goal-side in the attacked half-space');
  assert.equal(s.away._v133ChannelCover, null, 'the team in possession is not assigned a defensive cover');
  assert.ok(api.findThreat(s.m, s.home, s.carrier), 'threat detector identifies the overlap channel');
}

// Mirrored orientation: own-space calculations map correctly to the other end.
{
  load();
  const s = makeScenario(-1);
  s.m.think(1 / 60);
  const call = s.m.goSCalls.find((x) => x.p === s.dm);
  assert.ok(call, 'mirrored team also receives a cover target');
  assert.ok(call.target[0] > s.carrier.x && call.target[1] > s.carrier.y, 'mirrored target is reflected across both axes');
}

// A set piece clears the cover assignment and does not redirect any defender.
{
  load();
  const s = makeScenario(1);
  s.m.think(1 / 60);
  assert.ok(s.home._v133ChannelCover);
  s.m.goSCalls.length = 0;
  s.m.restartKind = 'corner';
  s.m.think(1 / 60);
  assert.equal(s.home._v133ChannelCover, null, 'set piece clears the cover assignment');
  assert.equal(s.m.goSCalls.length, 0, 'set piece does not redirect defenders');
}

// Possession recovery clears the cover.
{
  load();
  const s = makeScenario(1);
  s.m.think(1 / 60);
  s.m.ball.owner = s.dm;
  s.m.think(1 / 60);
  assert.equal(s.home._v133ChannelCover, null, 'cover is cleared when the team regains possession');
}

// A marked/assigned pivot is not stolen; another valid centre-back can cover.
{
  load();
  const s = makeScenario(1);
  s.home.mk.set(s.dm, s.carrier);
  s.m.think(1 / 60);
  assert.equal(s.home._v133ChannelCover.player, s.centreBack, 'existing marking assignment is preserved');
  assert.equal(s.dm._v133ChannelCover, undefined, 'marked DM is not redirected');
}

// User-controlled defenders must never be pulled away by the new layer.
{
  load();
  const s = makeScenario(1);
  s.m.human.ctrl = s.dm;
  s.m.think(1 / 60);
  assert.equal(s.home._v133ChannelCover.player, s.centreBack, 'human-controlled DM is excluded');
  assert.equal(s.dm._v133ChannelCover, undefined, 'human input remains authoritative');
}

// No advanced same-side full-back means no extra assignment.
{
  load();
  const s = makeScenario(1);
  s.fullback.x = 40;
  s.m.think(1 / 60);
  assert.equal(s.home._v133ChannelCover, null, 'no cover is generated without an advanced full-back');
}

console.log('V133 tests passed: overlap-channel recovery, DM/CB selection, mirrored direction, set-piece/possession reset, assignment protection, human-control protection.');

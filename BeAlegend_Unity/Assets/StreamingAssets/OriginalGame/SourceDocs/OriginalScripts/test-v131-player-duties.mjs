import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve('www');
const source = fs.readFileSync(path.join(root, 'js/v131-player-duties.js'), 'utf8');
const noop = () => {};
const fakeHead = { appendChild: noop };
const document = {
  readyState: 'complete',
  head: fakeHead,
  getElementById: () => null,
  createElement: (tag) => ({ tagName: tag, appendChild: noop, setAttribute: noop, addEventListener: noop, classList: { add: noop, remove: noop, contains: () => false }, style: {} }),
  addEventListener: noop
};
const window = { addEventListener: noop, App: null, I18N: { lang: 'ar' } };
class FakeMatch {
  constructor(dir = 1) { this.phase = 'play'; this.restartKind = null; this.human = { team: 0 }; this.ball = { x: dir === 1 ? 70 : 35, y: dir === 1 ? 58 : 10, shot: null, owner: null }; this.t = [{ idx: 0, dir, pl: [] }, { idx: 1, dir: -dir, pl: [] }]; }
  shape() { return [40, 30]; }
  go(p, target) { p._lastTarget = target; }
  ownG() { return [0, 34]; }
}
const sandbox = { window, document, Match: FakeMatch, console: { log: noop, warn: noop }, setTimeout: noop };
vm.runInNewContext(source, sandbox, { filename: 'v131-player-duties.js' });
const api = window.__V131ROLES;
assert.ok(api, 'V131 API is exposed');
assert.equal(api.patchEngine(), true, 'Match movement hooks are installed');
assert.equal(FakeMatch.prototype.__v131ShapeWrapped, true, 'shape hook is wrapped exactly once');
assert.equal(FakeMatch.prototype.__v131GoWrapped, true, 'goalkeeper go hook is wrapped exactly once');

const p = { team: { idx: 0, dir: 1 }, role: 'DF', bx: 18, by: 58, i: 1, v131Duty: 'fb_overlap' };
const m = new FakeMatch(1); m.human = { team: 0 };
const overlap = api.transform(m, p, true, [40, 50]);
assert.ok(overlap[0] > 40 && overlap[1] > 50, 'overlap moves the attacking full-back forward and wider');
const stay = api.transform(m, { ...p, v131Duty: 'fb_stay' }, true, [40, 50]);
assert.ok(stay[0] < 40, 'stay-back keeps the full-back deeper');
const invert = api.transform(m, { ...p, v131Duty: 'fb_invert' }, true, [40, 58]);
assert.ok(invert[1] < 58, 'inverted full-back moves toward the centre');
const poacher = api.transform(m, { ...p, role: 'FW', bx: 50, by: 34, v131Duty: 'st_poacher' }, true, [60, 34]);
assert.ok(poacher[0] > 60, 'poacher attacks the space behind the defence');

const mirrored = new FakeMatch(-1); mirrored.human = { team: 0 };
const mirroredTarget = api.transform(mirrored, { ...p, team: mirrored.t[0] }, true, [65, 18]);
assert.ok(mirroredTarget[0] < 65 && mirroredTarget[1] < 18, 'duty adjustment mirrors correctly for the opposite direction');

const fixed = [40, 30];
assert.deepEqual(api.transform(m, { ...p, v131Duty: '' }, true, fixed), fixed, 'auto duty leaves base shape unchanged');
const restart = new FakeMatch(1); restart.restartKind = 'corner';
assert.deepEqual(api.transform(restart, p, true, fixed), fixed, 'duties are suspended during set pieces');
const dead = new FakeMatch(1); dead.phase = 'kickoff';
assert.deepEqual(api.transform(dead, p, true, fixed), fixed, 'duties are suspended outside open play');
const opponent = { ...p, team: { idx: 1, dir: -1 } };
assert.deepEqual(api.transform(m, opponent, true, fixed), fixed, 'user duties never affect the opponent');

const keeper = { team: m.t[0], role: 'GK', v131Duty: 'gk_sweeper' };
const keeperMatch = new FakeMatch(1);
keeperMatch.ball = { x: 8, y: 34, shot: null, owner: { team: keeperMatch.t[1] } };
keeperMatch.go(keeper, [4, 34], 1);
assert.ok(keeper._lastTarget[0] > 4, 'sweeper keeper advances a controlled amount when the opponent threatens');

const roleSlots = [
  [{ role: 'GK', bx: 4, by: 34 }, 'gk'],
  [{ role: 'DF', bx: 18, by: 58 }, 'fb'],
  [{ role: 'DF', bx: 16, by: 42 }, 'cb'],
  [{ role: 'MF', bx: 30, by: 34 }, 'dm'],
  [{ role: 'MF', bx: 32, by: 34 }, 'cm'],
  [{ role: 'MF', bx: 46, by: 34 }, 'cm'],
  [{ role: 'MF', bx: 34, by: 50 }, 'wm'],
  [{ role: 'FW', bx: 50, by: 56 }, 'wg'],
  [{ role: 'FW', bx: 52, by: 34 }, 'st']
];
for (const [slot, want] of roleSlots) assert.equal(api.classify(slot), want, `role slot ${want} is classified correctly`);

console.log('V131 player-duty tests passed: 8 role groups; attack/defence instructions; mirror direction; set-piece and opponent isolation.');

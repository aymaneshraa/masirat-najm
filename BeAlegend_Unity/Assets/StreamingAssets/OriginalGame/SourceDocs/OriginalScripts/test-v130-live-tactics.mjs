import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve('www');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const src = fs.readFileSync(path.join(root, 'js/v130-live-tactics.js'), 'utf8');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
assert.match(html, /v128-substitution-interaction\.js[\s\S]*v130-live-tactics\.js/, 'V130 loads after the V128 pause/substitution layer');
assert.match(src, /Object\.keys\(ts\)/, 'tactic selector is generated from the engine registry');
assert.match(src, /t\.tacK = key/);
assert.match(src, /t\.T = ts\[key\]/);
assert.match(src, /t\.tacMode = draft\.mode/);
assert.match(src, /t\.tacM = minute/);
assert.match(src, /classList\.remove\('v130tactics'\)/, 'closing tactical board leaves match pause active');
assert.match(src, /tacSetOf\(key/);

const previous = ['js/rig.js','js/core.js','js/v128-substitution-interaction.js','js/v127-pause-actions.js','js/v126-pause-premium.js'];
const before = {};
for (const p of previous) before[p] = fs.readFileSync(path.join('/mnt/data/work_v129/masirat_najm_v109_hand_weight_safety/www', p));

const tactics = {
  bal: { n: 'متوازن', d: 'دفاع منظم وهجوم بالعدد', press: .5, line: 0, width: 1, direct: .5, runs: .5, cross: .4 },
  press: { n: 'ضغط عالي', d: 'الفريق كله بيضغط في نص ملعب الخصم', press: 1, line: 9, width: 1, direct: .55, runs: .6, cross: .4 },
  def: { n: 'دفاع منخفض', d: 'كتلة قريبة من الجون', press: .15, line: -12, width: .85, direct: .6, runs: .5, cross: .3 }
};
function tacSetOf(main, ch, pr) { return { main, ch: ch || 'atk', pr: pr || 'def' }; }
const events = [];
const team0 = { idx: 0, name: 'HOME', short: 'HOM', tacK: 'bal', T: tactics.bal, tacMode: 'fixed', tacS: tacSetOf('bal'), tacM: -99, tacSw: 0, pl: [] };
const team1 = { idx: 1, name: 'AWAY', short: 'AWY', tacK: 'def', T: tactics.def, tacMode: 'adaptive', tacS: tacSetOf('def'), pl: [] };
const match = { paused: true, phase: 'play', time: 123, t: [team0, team1], human: { team: 0 }, score: [0, 1], minute: () => 47,
  ev: (name, payload) => events.push([name, payload]) };
const document = {
  readyState: 'complete',
  getElementById: () => null,
  createElement: () => ({ style: {}, appendChild() {}, setAttribute() {}, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} } }),
  head: { appendChild() {} },
  addEventListener() {}
};
const window = { App: { match }, addEventListener() {}, console: { log() {} } };
const sandbox = { window, App: window.App, TACTICS: tactics, tacSetOf, document, console: { log() {}, warn() {} }, setTimeout() {} };
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'v130-live-tactics.js' });
const api = window.__V130TACTICS;
assert.ok(api, 'V130 API attaches');
assert.equal(api.state().team, team0, 'board targets the human team');
assert.equal(api.setDraft('press', 'fixed'), true);
let result = api.apply();
assert.equal(result.ok, true);
assert.equal(team0.tacK, 'press');
assert.equal(team0.T, tactics.press);
assert.equal(team0.tacMode, 'fixed');
assert.equal(team0.tacS.main, 'press');
assert.equal(match.tacSw, 1);
assert.equal(events[0][0], 'tacsw');
assert.equal(events[0][1].manual, true);
assert.equal(team1.tacK, 'def', 'opponent tactic remains untouched');
assert.equal(api.setDraft('def', 'adaptive'), true);
result = api.apply();
assert.equal(result.ok, true);
assert.equal(team0.tacK, 'def');
assert.equal(team0.T, tactics.def);
assert.equal(team0.tacMode, 'adaptive');
assert.equal(team0.tacS.main, 'def');
assert.equal(team0.tacM, 47, 'adaptive timer protects manual selection for six minutes');
assert.equal(match.tacSw, 2);
assert.equal(api.setDraft('unknown', 'fixed'), false);
match.paused = false;
assert.equal(api.apply().ok, false, 'cannot apply while match is running');

for (const p of previous) {
  assert.deepEqual(fs.readFileSync(path.join('/mnt/data/work_v130/masirat_najm_v109_hand_weight_safety/www', p)), before[p], `${p} is unchanged from V129`);
}
const manifest = JSON.parse(read('V130_BUILD_MANIFEST.json'));
assert.equal(manifest.handBaseline, 'V109');
assert.ok(manifest.preserved.includes('53-bone skeleton'));
assert.ok(manifest.preserved.includes('139 animations'));
console.log('V130 tests passed: registry-driven tactic selection, fixed/adaptive runtime application, human-team scope, pause guard, V109 rig preservation.');

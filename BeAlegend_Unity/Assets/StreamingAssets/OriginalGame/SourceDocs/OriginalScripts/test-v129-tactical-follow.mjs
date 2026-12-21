import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root = new URL('../www/', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');
const core = read('js/core.js');
const quick = read('js/qteam2.js');
const html = read('index.html');
const css = read('pes.css');
const coach = read('js/coach.js');

// The selector must expose every actual engine tactic, not a disconnected mock list.
const tacticBlock = core.match(/const TACTICS=\{([\s\S]*?)\};\s*\/\* \(v281\)/);
assert.ok(tacticBlock, 'TACTICS registry is present');
const tacticKeys = [...tacticBlock[1].matchAll(/(?:^|[,{])\s*([A-Za-z][A-Za-z0-9]*):\{/g)].map((m) => m[1]);
assert.ok(tacticKeys.length >= 17, `expected all defined tactics, got ${tacticKeys.length}`);
assert.match(quick, /Object\.keys\(TACTICS\)\.map/, 'tactic selector derives options from engine registry');
assert.match(quick, /id="qtHomeTactic"/, 'pre-match screen contains tactic selector');
assert.match(quick, /data-home-tactic-mode="fixed"/, 'fixed tactical mode exists');
assert.match(quick, /data-home-tactic-mode="adaptive"/, 'adaptive tactical mode exists');
assert.match(quick, /homeTacticMode:saved\.homeTacticMode==='adaptive'\?'adaptive':'fixed'/, 'saved mode is validated');
assert.match(quick, /A\.tac=TACTICS\[QT\.preMatch\.homeTactic\]/, 'quick-match uses selected home tactic');
assert.match(quick, /if\(isQuickMode\|\|!validForm\(A\.form\)\)/, 'quick match uses user formation while other modes preserve explicitly assigned formation');
assert.match(quick, /if\(isQuickMode\|\|!TACTICS\[B\.tac\]\)/, 'AI plan is assigned only for quick mode or missing away tactic');
assert.match(css, /\.qt-tactic-panel/, 'compact tactical selector styling exists');
assert.match(coach, /Object\.keys\(TACTICS\)/, 'coach mode exposes the full engine tactics list');
assert.match(coach, /data-tac-mode=\"fixed\"/, 'coach mode supports fixed tactical execution');
assert.match(coach, /data-tac-mode=\"adaptive\"/, 'coach mode supports adaptive tactical execution');
assert.match(coach, /A\.tacMode=state\.lineup\.tacMode==='adaptive'\?'adaptive':'fixed'/, 'coach tactic mode is passed into the match engine');
assert.match(html, /core\.js\?v=129/);
assert.match(html, /qteam2\.js\?v=129/);

// Extract the actual tacAuto method and exercise fixed and adaptive behavior.
const methodStart = core.indexOf(' tacAuto(t,o){');
assert.notEqual(methodStart, -1, 'tacAuto method exists');
const openBrace = core.indexOf('{', methodStart);
let depth = 0, end = -1;
for (let i = openBrace; i < core.length; i++) {
  if (core[i] === '{') depth++;
  else if (core[i] === '}') {
    depth--;
    if (depth === 0) { end = i + 1; break; }
  }
}
assert.ok(end > openBrace, 'tacAuto method extracted');
const methodSource = core.slice(methodStart, end).trim();
const sandbox = { TACTICS: {
  bal: { n: 'متوازن', press: .5, line: 0, runs: .5 },
  atk: { n: 'هجوم شامل', press: .8, line: 7, runs: .9 },
  def: { n: 'دفاع منخفض', press: .15, line: -12, runs: .5 }
}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
vm.createContext(sandbox);
const tacAuto = vm.runInContext(`({${methodSource}}).tacAuto`, sandbox);

const makeContext = (mode, minute, score, tacK='bal') => ({
  demo: false, phase: 'play', time: 100, tacSw: 0,
  minute: () => minute,
  ev: () => {}, banner: null,
  score,
  other: (t) => ({ idx: 1 - t.idx, pl: Array(11).fill({}), R: 60 }),
});
const fixedCtx = makeContext('fixed', 82, [0, 2]);
const fixedTeam = { idx: 0, pl: Array(11).fill({}), tacMode: 'fixed', tacS: { main: 'bal', ch: 'atk', pr: 'def' }, tacK: 'bal', tacM: -99, tacSw: 0, tacNext: 0, R: 60 };
tacAuto.call(fixedCtx, fixedTeam, { idx: 1, pl: Array(11).fill({}), R: 60 });
assert.equal(fixedTeam.tacK, 'bal', 'fixed mode does not auto-switch while behind');
assert.equal(fixedTeam.T, sandbox.TACTICS.bal, 'fixed mode retains the selected tactic object');

const adaptiveCtx = makeContext('adaptive', 60, [0, 1]);
adaptiveCtx.tacSw = 0;
const adaptiveTeam = { idx: 0, pl: Array(11).fill({}), tacMode: 'adaptive', tacS: { main: 'bal', ch: 'atk', pr: 'def' }, tacK: 'bal', tacM: -99, tacSw: 0, tacNext: 0, R: 60 };
tacAuto.call(adaptiveCtx, adaptiveTeam, { idx: 1, pl: Array(11).fill({}), R: 60 });
assert.equal(adaptiveTeam.tacK, 'atk', 'adaptive mode changes to attacking plan when trailing after minute 55');
assert.equal(adaptiveTeam.T, sandbox.TACTICS.atk, 'adaptive switch updates active tactic values');

const defenseCtx = makeContext('adaptive', 75, [2, 0]);
const defenseTeam = { idx: 0, pl: Array(11).fill({}), tacMode: 'adaptive', tacS: { main: 'bal', ch: 'atk', pr: 'def' }, tacK: 'bal', tacM: -99, tacSw: 0, tacNext: 0, R: 60 };
tacAuto.call(defenseCtx, defenseTeam, { idx: 1, pl: Array(11).fill({}), R: 60 });
assert.equal(defenseTeam.tacK, 'def', 'adaptive mode changes to defensive plan when leading after minute 70');

// Guarded tactical influence points and unchanged hand baseline.
assert.match(core, /approachRange=clamp\(3\.5\+\(0\.5-pressLevel\)\*1\.4/);
assert.match(core, /widthK=clamp\(1\+\(\(T0\.width\|\|1\)-1\)\*\.35/);
assert.match(core, /this\.t\[i\]\.tacMode=d&&d\.tacMode==='fixed'\?'fixed':'adaptive'/);
const manifest = JSON.parse(read('V129_BUILD_MANIFEST.json'));
assert.equal(manifest.handBaseline, 'V109');
assert.ok(manifest.preserved.includes('53-bone skeleton'));
assert.ok(manifest.preserved.includes('139 animations'));

console.log(`V129 tactical tests passed: ${tacticKeys.length} tactics; fixed/adaptive switching; home preference wiring; formation/tactic preservation.`);

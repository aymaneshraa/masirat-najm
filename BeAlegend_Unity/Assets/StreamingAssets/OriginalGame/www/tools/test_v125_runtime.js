'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../js/v125-match-analysis.js'), 'utf8');
const document = {
  readyState: 'complete',
  head: { appendChild() {} },
  getElementById() { return null; },
  addEventListener() {},
  createElement() { return { id: '', appendChild() {}, setAttribute() {}, style: {}, classList: { add() {}, remove() {}, contains() { return false; } } }; }
};
const window = { I18N: { lang: 'ar' }, addEventListener() {} };
const ctx = { window, document, console, setInterval() { return 1; }, clearInterval() {}, App: null, isFinite, Number, String, Math, Array, Object };
vm.runInNewContext(src, ctx, { filename: 'v125-match-analysis.js' });
const api = window.__MNMatchAnalysis;
if (!api || typeof api.collect !== 'function') throw new Error('V125 API did not install');
const sample = {
  t: [
    { name: 'الأهلي', short: 'AHL', pl: [
      { name: 'Player A', num: 9, role: 'FW', stats: { g: 1, a: 0, sh: 2, sot: 1, p: 5, pc: 4, tk: 0, fl: 1, yc: 0, rc: 0, lost: 1 } },
      { name: 'Player B', num: 8, role: 'MF', stats: { g: 0, a: 1, sh: 1, sot: 0, p: 5, pc: 4, tk: 3, fl: 0, yc: 1, rc: 0, lost: 0 } }
    ], off: [], kit: ['#ff0000'] },
    { name: 'الزمالك', short: 'ZAM', pl: [
      { name: 'Player C', num: 10, role: 'MF', stats: { g: 0, a: 0, sh: 3, sot: 2, p: 7, pc: 5, tk: 2, fl: 2, yc: 0, rc: 0, lost: 2 } }
    ], off: [], kit: ['#ffffff'] }
  ],
  possF: [60, 40], shotsT: [4, 3], score: [1, 0], half: 2,
  time: 70, minute() { return 70; }, liveR(p) { return 6 + (p.stats.g || 0) + (p.stats.tk || 0) * .1; },
  clock() { return "70'"; }
};
const before = JSON.stringify(sample);
const got = api.collect(sample);
if (!got) throw new Error('V125 failed to collect match');
if (got.teams[0].possession !== 60 || got.teams[1].possession !== 40) throw new Error('Possession calculation failed');
if (got.teams[0].shots !== 4 || got.teams[1].shots !== 3) throw new Error('Shot totals failed');
if (got.teams[0].passes !== 10 || got.teams[0].completed !== 8 || got.teams[0].accuracy !== 80) throw new Error('Pass statistics failed');
if (got.teams[0].tackles !== 3 || got.teams[0].fouls !== 1 || got.teams[0].yellow !== 1) throw new Error('Discipline statistics failed');
if (!got.teams[0].leaders.length || got.teams[0].leaders[0].name !== 'Player A') throw new Error('Player ranking failed');
if (JSON.stringify(sample) !== before) throw new Error('V125 mutated source match data');
if (api.collect(null) !== null) throw new Error('Invalid match guard failed');
console.log(JSON.stringify({ ok: true, metrics: 10, teams: 2, leadersPerTeamMax: 3, sourceMutated: false }));

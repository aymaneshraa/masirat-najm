"use strict";
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../js/v127-pause-actions.js'), 'utf8');
const document = {
  readyState: 'complete',
  head: { appendChild() {} },
  addEventListener() {},
  getElementById() { return null; },
  createElement() { return { appendChild() {}, setAttribute() {}, classList: { add() {}, remove() {}, contains() { return false; } } }; },
  createTextNode(text) { return { textContent: text }; }
};
const window = { I18N: { lang: 'ar' }, App: null, addEventListener() {} };
const ctx = { window, document, console, setTimeout() {}, Number, String, Math, Array, Object, isFinite };
vm.runInNewContext(src, ctx, { filename: 'v127-pause-actions.js' });
const api = window.__V127Pause;
if (!api || typeof api.buildForfeitResult !== 'function') throw new Error('V127 API did not install');
const source0 = { score: [1, 2], events: [] };
const homeLoss = api.buildForfeitResult({ human: { team: 0 }, result() { return { score: source0.score.slice(), events: source0.events.slice() }; } });
if (String(homeLoss.score) !== '0,3') throw new Error('Home-controlled side should lose 0-3');
if (!homeLoss.forfeit || homeLoss.exitTeam !== 0 || homeLoss.events.at(-1).type !== 'forfeit') throw new Error('Forfeit metadata missing');
const awayLoss = api.buildForfeitResult({ human: { team: 1 }, result() { return { score: [2, 1], events: [] }; } });
if (String(awayLoss.score) !== '3,0') throw new Error('Away-controlled side should lose 3-0');
if (String(source0.score) !== '1,2' || source0.events.length !== 0) throw new Error('Source match result was mutated');
if (api.buildForfeitResult(null) !== null) throw new Error('Invalid match guard failed');
console.log(JSON.stringify({ ok: true, tested: ['home-team forfeit', 'away-team forfeit', 'source result isolation', 'invalid match guard'] }));

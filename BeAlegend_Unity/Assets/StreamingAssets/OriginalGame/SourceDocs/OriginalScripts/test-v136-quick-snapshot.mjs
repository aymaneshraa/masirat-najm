import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('www');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'js/v136-quick-snapshot-compact.js'), 'utf8');
const previous = fs.readFileSync(path.join(root, 'js/v135-menu-compact.js'), 'utf8');

assert.match(html, /js\/v135-menu-compact\.js\?v=135[\s\S]*js\/v136-quick-snapshot-compact\.js\?v=136/, 'V136 loads after V135');
assert.match(css, /v136QuickSnapshotCompactCSS/, 'V136 CSS has stable one-time id');
assert.match(css, /#pause\.v126ready #v126Summary\{padding:9px 10px!important;gap:6px!important\}/, 'only quick snapshot card gets slightly tighter padding');
assert.match(css, /v126-summaryhead small\{font-size:8\.5px!important\}/, 'small quick snapshot subtitle is subtly reduced');
assert.match(css, /v126-metric b\{font-size:16px!important/, 'quick snapshot metric numbers are slightly reduced');
assert.match(css, /@media\(max-height:430px\)/, 'short landscape screens have a compact adjustment');
assert.doesNotMatch(css, /#paRes|#paSubs|#paSettings|#paQuit|v134TeamManagementPanel|App\.match|core\.js|rig\.js/, 'V136 does not alter other menus or gameplay');
const open=(css.match(/\{/g)||[]).length, close=(css.match(/\}/g)||[]).length;
assert.equal(open,close,'V136 CSS blocks are balanced');
console.log('V136 tests passed: quick snapshot only, subtle sizing, short-landscape support, and presentation-only scope.');

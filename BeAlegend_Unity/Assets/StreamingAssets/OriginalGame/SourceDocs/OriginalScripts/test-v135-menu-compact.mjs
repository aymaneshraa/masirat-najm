import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('www');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'js/v135-menu-compact.js'), 'utf8');
const v134 = fs.readFileSync(path.join(root, 'js/v134-team-management.js'), 'utf8');

assert.match(html, /js\/v134-team-management\.js\?v=134[\s\S]*js\/v135-menu-compact\.js\?v=135/, 'compact styling loads after V134');
assert.match(css, /v135CompactMenuCSS/, 'CSS injection has a stable one-time id');
assert.match(css, /#pause\.v134ready \.pcard\{width:min\(748px,95vw\)!important/, 'pause card is slightly smaller');
assert.match(css, /#v134TeamManagementPanel \.v134-tab\{min-height:35px!important/, 'management tabs use a compact height');
assert.match(css, /#pause\.v134management #v130TacticsPanel select\{min-height:35px!important/, 'tactic selectors are compacted');
assert.match(css, /#pause\.v134management #v131RolesPanel \.v131-player\{gap:5px!important;padding:5px 6px!important/, 'player role rows are compacted');
assert.match(css, /#pause\.v134management #subPanel \.v128-subrow\{min-height:34px!important/, 'substitution rows are compacted');
assert.match(css, /touch-action:manipulation/, 'touch interaction remains enabled');
assert.match(v134, /data-v134-tab/, 'V134 tabs and behavior remain present');
assert.match(v134, /window\.__V128Subs/, 'V128 substitutions API remains wired');
assert.match(v134, /window\.__V130TACTICS/, 'V130 tactics API remains wired');
assert.match(v134, /window\.__V131ROLES/, 'V131 roles API remains wired');

// Keep the new layer presentation-only: no gameplay, player, or rig APIs are referenced.
assert.doesNotMatch(css, /App\.match|\.match\.|__V128Subs|__V130TACTICS|__V131ROLES|\.apply\(/, 'style layer does not modify gameplay systems');
const open = (css.match(/\{/g) || []).length;
const close = (css.match(/\}/g) || []).length;
assert.equal(open, close, 'CSS blocks are balanced');

console.log('V135 compact-menu tests passed: pause/menu sizing, unified tabs, tactics/roles/substitution row spacing, touch support, and presentation-only scope.');

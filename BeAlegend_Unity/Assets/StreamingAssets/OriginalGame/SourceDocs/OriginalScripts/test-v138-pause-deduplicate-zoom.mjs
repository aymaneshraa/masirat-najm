import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('www');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const v125 = fs.readFileSync(path.join(root, 'js/v125-match-analysis.js'), 'utf8');
const v138 = fs.readFileSync(path.join(root, 'js/v138-pause-zoom-deduplicate.js'), 'utf8');
const v137 = fs.readFileSync(path.join(root, 'js/v137-pause-cleanup-side-switch.js'), 'utf8');
const v134 = fs.readFileSync(path.join(root, 'js/v134-team-management.js'), 'utf8');
const v109 = fs.readFileSync(path.join(root, 'js/v109-hand-weight-safety.js'), 'utf8');

assert.match(html, /js\/v137-pause-cleanup-side-switch\.js\?v=137[\s\S]*js\/v138-pause-zoom-deduplicate\.js\?v=138/, 'V138 loads after V137');
assert.doesNotMatch(v125, /element\('div',\s*'v125-score'/, 'V125 analysis panel no longer creates the repeated score strip');
assert.doesNotMatch(v125, /\.v125-home-name|\.v125-away-name|\.v125-scoreline/, 'V125 render no longer requires the removed score row');
assert.match(v125, /V138: no repeated team names\/score here/, 'V125 analysis keeps team statistics but delegates scoreboard to top hero');
assert.match(v125, /إحصائيات صاحب الأرض[\s\S]*إحصائيات الضيف/, 'analysis columns use generic home/away labels instead of repeating team names');
assert.match(v125, /:not\(#v125StatsPanel\):not\(#v126Hero\)/, 'top scoreboard remains visible even when team analysis is opened');
assert.match(v138, /#v125StatsPanel>\.v125-score\{display:none!important\}/, 'existing legacy score strip is hidden too');
assert.match(v138, /function removeDuplicateScoreStrip\(\)/, 'runtime cleanup function exists');
assert.match(v138, /MutationObserver/, 'recreated legacy score strips are caught');
assert.match(v138, /@media\(max-width:900px\),\(max-height:540px\)/, 'responsive layout covers reduced viewport / high zoom');
assert.match(v138, /#v134TeamManagementPanel \.v134-tab\{min-height:32px/, 'team-management tabs are compacted');
assert.match(v138, /#subPanel \.v128-subrow\{min-height:31px/, 'substitution rows are compacted without removing touch height');
assert.match(v137, /function isFriendlyQuick\(\)/, 'friendly-only side selection remains');
assert.match(v134, /data-v134-pane/, 'unified team management remains');
assert.ok(v109.length > 0, 'V109 hand safety module remains present');

const braces = (v138.match(/\{/g) || []).length;
assert.equal(braces, (v138.match(/\}/g) || []).length, 'V138 CSS/JS braces are balanced');
console.log('V138 tests passed: lower duplicate scoreboard removed, upper scoreboard retained, pause and team lists compacted for narrow/high-zoom viewports, and prior systems preserved.');

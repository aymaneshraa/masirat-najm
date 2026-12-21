import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve('www');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const v134 = read('js/v134-team-management.js');
const v128 = read('js/v128-substitution-interaction.js');
const v130 = read('js/v130-live-tactics.js');
const v131 = read('js/v131-player-duties.js');
const html = read('index.html');

assert.match(html, /js\/v133-fullback-channel-cover\.js\?v=133[\s\S]*js\/v134-team-management\.js\?v=134/, 'V134 loads after all feature modules');
assert.match(v134, /id = 'paTeamManagement'/, 'single pause entry button is created');
assert.match(v134, /إدارة الفريق/, 'unified section is labelled in Arabic');
for (const tab of ['tactics', 'roles', 'subs']) {
  assert.ok(v134.includes("['" + tab + "'"), `tab ${tab} is declared`);
  assert.ok(v134.includes(`data-v134-pane`,), 'tab panes exist');
}
assert.match(v134, /\['v130TacticsPanel', 'tactics'\]/, 'original tactics panel is embedded');
assert.match(v134, /\['v131RolesPanel', 'roles'\]/, 'original player roles panel is embedded');
assert.match(v134, /\['subPanel', 'subs'\]/, 'original substitutions panel is embedded');
assert.match(v134, /window\.__V130TACTICS\.render\(\)/, 'tactics module original render API is reused');
assert.match(v134, /window\.__V131ROLES\.render\(\)/, 'roles module original render API is reused');
assert.match(v134, /subApi\.render\(\)/, 'substitutions module original render API is reused');
assert.match(v134, /#pause\.v134ready #paSubs,#pause\.v134ready #paTactics,#pause\.v134ready #paRoles\{display:none!important\}/, 'old separate pause entries are hidden');
assert.match(v134, /#pause\.v134management \.pcard>\*:not\(#v134TeamManagementPanel\)\{display:none!important\}/, 'unified shell owns the pause card while open');
assert.match(v128, /if \(window\.__V134_MANAGEMENT_OPEN\) return;/, 'embedded substitutions do not trigger legacy full-card takeover');
assert.match(v130, /panel\.closest\('#v134TeamManagementPanel'\)/, 'tactics panel survives reinitialization after embedding');
assert.match(v131, /p\.closest\('#v134TeamManagementPanel'\)/, 'player roles panel survives reinitialization after embedding');
assert.match(v134, /v128-subrow/, 'substitution row interaction styling is retained');
assert.match(v134, /data-v134-close/, 'unified back-to-pause action is wired');
assert.match(v134, /showTab\(activeTab \|\| 'tactics'\)/, 'manager opens on a usable tab');

console.log('V134 static integration checks passed: one manager entry, three embedded feature panes, original feature APIs, legacy layout suppression, and reinitialization-safe panels.');

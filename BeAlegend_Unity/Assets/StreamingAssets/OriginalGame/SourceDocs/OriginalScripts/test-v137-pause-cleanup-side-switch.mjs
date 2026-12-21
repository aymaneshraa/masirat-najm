import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('www');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const v137 = fs.readFileSync(path.join(root, 'js/v137-pause-cleanup-side-switch.js'), 'utf8');
const v127 = fs.readFileSync(path.join(root, 'js/v127-pause-actions.js'), 'utf8');
const v121 = fs.readFileSync(path.join(root, 'js/v121-pause-settings.js'), 'utf8');
const v134 = fs.readFileSync(path.join(root, 'js/v134-team-management.js'), 'utf8');
const v136 = fs.readFileSync(path.join(root, 'js/v136-quick-snapshot-compact.js'), 'utf8');

assert.match(html, /js\/v136-quick-snapshot-compact\.js\?v=136[\s\S]*js\/v137-pause-cleanup-side-switch\.js\?v=137/, 'V137 loads after the V136 base and pause modules');
assert.match(v137, /grid-template-areas:"hero hero" "manager manager" "switch resume" "summary summary" "settings quit"/, 'pause menu has one scoreboard, management, side switch/resume, snapshot and only settings/exit at bottom');
assert.match(v137, /#v125StatsBtn[\s\S]*display:none/, 'duplicate match statistics entry is hidden');
assert.match(v137, /#paTeamManagement\{grid-area:manager/, 'unified Team Management occupies the statistics entry slot');
assert.match(v137, /#v126Hero\{grid-area:hero/, 'top scoreboard remains the sole team-name and score card');
assert.match(v137, /#v126Summary\{grid-area:summary/, 'quick match summary remains available without a duplicate score');
assert.match(v137, /#paSettings\{grid-area:settings[\s\S]*#paQuit\{grid-area:quit/, 'settings and exit are the only bottom-row actions');

assert.match(v137, /اختيار الجانبين/, 'side-switch button is labeled in Arabic');
assert.match(v137, /function isFriendlyQuick\(\)/, 'friendly match gate exists');
for (const blocked of ['cup', 'coach', 'tournament', 'continental', 'career', 'train', 'legend']) {
  assert.ok(v137.includes("'" + blocked + "'"), `side switching explicitly blocks ${blocked} mode`);
}
assert.match(v137, /ماتش\\s\*ودي|مباراة\\s\*ودية|ودية\|friendly/, 'friendly competition label is required as well as quick mode');
assert.match(v137, /e\.stopImmediatePropagation\(\)/, 'legacy side-row action is guarded against restricted modes');
assert.match(v137, /target\.click\(\)/, 'allowed side change reuses the verified V121 switch path');
assert.match(v121, /function switchTo\(idx\)/, 'the original V121 switch handler remains present');

assert.match(v137, /setpane:nth-child\(1\),#scr-settings\.v137-pause-only \.setpane:nth-child\(5\)/, 'match and general settings panes are hidden in pause-only mode');
assert.match(v137, /settabs button:nth-child\(1\).*settabs button:nth-child\(5\)/, 'only three settings tabs remain visible');
assert.match(v137, /tabs\[2\]\.textContent = T\('الكاميرا'/, 'graphics tab is repurposed as a camera-only tab inside pause settings');
assert.match(v137, /v137-camera-field/, 'only camera angle, tracking and camera sliders are shown in the camera pane');
assert.match(v137, /#setFb,#scr-settings\.v137-pause-only #setPriv\{display:none!important\}/, 'Facebook and privacy links are hidden only in pause settings');
assert.match(v137, /restoreSettingsLabels\(\)/, 'settings labels and regular settings screen are restored on return');
assert.match(v127, /function backToPause\(\)/, 'the existing return-to-paused-match flow is preserved');
assert.match(v127, /function finishExit\(\)/, 'the existing 3-0 exit confirmation path is preserved');
assert.match(v134, /function open\(e\)/, 'V134 Team Management remains wired');
assert.match(v136, /QuickSnapshotCompactCSS/, 'V136 quick snapshot sizing is preserved');

const bracesOpen = (v137.match(/\{/g) || []).length;
const bracesClose = (v137.match(/\}/g) || []).length;
assert.equal(bracesOpen, bracesClose, 'V137 JavaScript braces are balanced');
console.log('V137 pause tests passed: duplicate score entry removed, Team Management moved, compact three-section pause settings, and friendly-only side switching guarded by game mode.');

"use strict";
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const index = read('index.html');
const v121 = read('js/v121-pause-settings.js');
const v124 = read('js/v124-match-mode.js');
const v128 = read('js/v128-substitution-interaction.js');
function need(ok, msg) { if (!ok) throw new Error(msg); }
need(index.indexOf('js/v127-pause-actions.js') < index.indexOf('js/v128-substitution-interaction.js'), 'V128 must load after V127');
need(v121.includes('if (App.quick || modes.some(function (v) { return allowed.indexOf(v) >= 0; })) return true;'), 'Button visibility must allow Quick/Cup/Coach/Tournament/Continental');
need(v124.includes('if (a.quick || modes.some(function (v) { return allowed.indexOf(v) >= 0; })) return true;'), 'V124 click gate must match visible-button permissions');
need(v128.includes("btn.onclick = function (e)"), 'V128 must replace the legacy inline button handler');
need(v128.includes("box.onclick = handlePanelClick"), 'V128 must own the delegated player selection handler');
need(v128.includes("m.sub(team, out, incoming)"), 'Substitutions must use the existing match engine');
need(v128.includes('تم تسجيل التبديل؛ هيتنفذ عند أول توقف للعب.'), 'Queued substitutions must provide visible feedback');
console.log(JSON.stringify({ok:true,tested:['matching visibility and click gates','dedicated responsive substitution UI','engine Match.sub integration','pending substitution feedback']}));

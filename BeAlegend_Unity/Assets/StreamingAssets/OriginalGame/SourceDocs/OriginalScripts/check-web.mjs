import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve('www');
const jsDir = path.join(root, 'js');
const required = [
  'index.html', 'privacy.html', 'style.css', 'pes.css',
  'manifest.webmanifest', 'js/app.js', 'js/core.js', 'js/qteam2.js',
  'js/render3d.js', 'js/stad3d.js', 'js/stadgen.js', 'js/orientation.js'
];
let errors = 0;
for (const relative of required) {
  if (!fs.existsSync(path.join(root, relative))) {
    console.error(`Missing required file: www/${relative}`);
    errors++;
  }
}

const jsFiles = fs.readdirSync(jsDir).filter((name) => name.endsWith('.js'));
for (const name of jsFiles) {
  const file = path.join(jsDir, name);
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(`JavaScript syntax error: www/js/${name}`);
    process.stderr.write(result.stderr || result.stdout || 'Unknown parser error\n');
    errors++;
  }
}

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const localRefs = [];
for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)) {
  const ref = match[1].trim();
  if (!ref || /^(?:[a-z]+:|\/\/|#|data:|mailto:|tel:)/i.test(ref)) continue;
  const clean = ref.split(/[?#]/)[0];
  if (clean) localRefs.push(clean);
}
for (const ref of localRefs) {
  const target = path.resolve(root, ref);
  if (!target.startsWith(root + path.sep) && target !== root) {
    console.error(`Unsafe local path reference: ${ref}`);
    errors++;
  } else if (!fs.existsSync(target)) {
    console.error(`Missing local HTML asset: www/${ref}`);
    errors++;
  }
}

if (errors) {
  console.error(`\nWeb check failed with ${errors} issue(s).`);
  process.exit(1);
}
console.log(`Web check passed: ${jsFiles.length} JavaScript files parsed; required files and ${localRefs.length} local HTML references found.`);

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const read = (p) => readFileSync(p, 'utf8');
const errors = [];
const check = (label, fn) => { try { fn(); console.log('PASS', label); } catch (e) { errors.push(label + ': ' + e.message); console.error('FAIL', label, e.message); } };

const html = read('index.html');
const manifest = JSON.parse(read('manifest.json'));
check('manifest.json is valid JSON', () => { if (!manifest.name || !manifest.start_url || !manifest.icons?.length) throw new Error('Required PWA fields are missing'); });

check('HTML IDs are unique', () => {
  const ids = [...html.matchAll(/\\bid\\s*=\\s*["']([^"']+)["']/g)].map(m => m[1]);
  const seen = new Set(), duplicates = new Set();
  for (const id of ids) { if (seen.has(id)) duplicates.add(id); seen.add(id); }
  if (duplicates.size) throw new Error('Duplicate IDs: ' + [...duplicates].join(', '));
});

check('inline JavaScript parses', () => {
  const blocks = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)];
  let count = 0;
  for (const [, attrs, source] of blocks) {
    if (/\\bsrc\\s*=/.test(attrs) || !source.trim()) continue;
    if (/\\btype\\s*=\\s*["']application\\/(?:ld\\+)?json["']/i.test(attrs)) continue;
    new vm.Script(source, { filename: 'index.html:inline-script-' + (++count) });
  }
  if (!count) throw new Error('No inline scripts were checked');
});

for (const file of ['treadly-hq.js', 'treadly-experience.js', 'treadly-redesign.js', 'sw.js']) {
  check(file + ' parses', () => new vm.Script(read(file), { filename: file }));
}

for (const file of ['treadly-hq.css', 'treadly-experience.css', 'treadly-redesign.css']) {
  check(file + ' has balanced braces', () => {
    const css = read(file).replace(/\\/\\*[\\s\\S]*?\\*\\//g, '').replace(/"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'/g, '');
    let depth = 0;
    for (const c of css) { if (c === '{') depth++; if (c === '}' && --depth < 0) throw new Error('Unexpected closing brace'); }
    if (depth !== 0) throw new Error('Unclosed CSS block');
  });
}

check('index references all app assets', () => {
  const required = ['treadly-hq.css','treadly-experience.css','treadly-redesign.css','treadly-hq.js','treadly-experience.js','treadly-redesign.js'];
  for (const asset of required) if (!html.includes(asset)) throw new Error('Missing reference: ' + asset);
});
check('service worker precaches all app assets', () => {
  const sw = read('sw.js');
  for (const asset of ['index.html','manifest.json','icon.svg','treadly-hq.css','treadly-hq.js','treadly-experience.css','treadly-experience.js','treadly-redesign.css','treadly-redesign.js']) {
    if (!sw.includes("'./" + asset + "'")) throw new Error('Missing precache entry: ' + asset);
  }
  if (!/treadly-pwa-v\\d+/.test(sw)) throw new Error('Cache version is missing');
});

if (errors.length) process.exit(1);
console.log('All Treadly validation checks passed.');

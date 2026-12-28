/**
 * Only path that may write dist/ for Gumroad.
 * npm test packs to tmp (PACK_OUT).
 *
 * Usage: npm run release
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(fileURLToPath(new URL('.', import.meta.url)), '..');
const dist = path.join(root, 'dist');

function die(msg) {
  console.error('release FAIL:', msg);
  process.exit(1);
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

const manifest = JSON.parse(read('manifest.json'));
const version = manifest.version;
if (!/^\d+\.\d+\.\d+$/.test(version)) die(`bad manifest.version ${version}`);

const changelog = read('CHANGELOG.md');
const heading = changelog.match(/^## .+ — v(\d+\.\d+\.\d+):/m);
if (!heading) die('CHANGELOG has no version heading');
if (heading[1] !== version) {
  die(`CHANGELOG newest v${heading[1]} ≠ manifest ${version}`);
}

const features = read('FEATURES.md');
if (!features.includes(`v${version}`)) {
  die(`FEATURES.md must name v${version}`);
}
if (!/\*\*Does\*\*/.test(features) || !/\*\*Does not\*\*/.test(features)) {
  die('FEATURES.md must use **Does** / **Does not** (buyer lists only)');
}
for (const bad of ['CHANGELOG', 'diary', 'Buyer-facing', 'not a diary', 'internal_docs']) {
  if (features.includes(bad)) die(`FEATURES.md is buyer-facing; remove: ${bad}`);
}

const repoReadme = read('README.md');
if (!repoReadme.includes(`v${version}`)) {
  die(`repo README.md does not mention v${version}`);
}
if (repoReadme.includes('not scaffolded')) {
  die('repo README still says not scaffolded');
}

const sideload = read('README.sideload.md');
for (const bad of ['/Users/', 'internal_docs', 'test.html', 'python3 -m http.server']) {
  if (sideload.includes(bad)) die(`README.sideload.md contains lab marker: ${bad}`);
}

const lic = read('LICENSE.txt');
for (const need of ['LILO Labs', 'Personal use', 'organization-wide']) {
  if (!lic.includes(need)) die(`LICENSE.txt missing: ${need}`);
}

console.log(`release ${version}: npm test (no dist write)`);
execFileSync('npm', ['test'], { cwd: root, stdio: 'inherit' });

console.log(`release ${version}: pack → dist/`);
fs.mkdirSync(dist, { recursive: true });
execFileSync('npm', ['run', 'pack'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, PACK_OUT: dist },
});

const zipName = `advanced-copying-${version}.zip`;
const zipPath = path.join(dist, zipName);
if (!fs.existsSync(zipPath)) die(`missing ${zipName}`);

const names = execFileSync('unzip', ['-Z', '-1', zipPath], { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter(Boolean);

const required = [
  'manifest.json',
  'background.js',
  'content.js',
  'offscreen.js',
  'offscreen.html',
  'icons/icon16.png',
  'icons/icon48.png',
  'icons/icon128.png',
  'README.md',
  'FEATURES.md',
  'LICENSE.txt',
];
for (const f of required) {
  if (!names.includes(f)) die(`zip missing ${f}`);
}
if (names.includes('CHANGELOG.md')) die('zip must not contain CHANGELOG.md');
for (const n of names) {
  if (n === 'core.js' || n.startsWith('test/') || n.startsWith('internal_docs') || n.startsWith('node_modules') || n.startsWith('.git')) {
    die(`zip must not contain ${n}`);
  }
}

const inner = JSON.parse(execFileSync('unzip', ['-p', zipPath, 'manifest.json'], { encoding: 'utf8' }));
if (inner.version !== version) {
  die(`inner manifest ${inner.version} ≠ ${version} (do not upload this zip)`);
}
if (JSON.stringify(inner.content_scripts?.[0]?.js) !== JSON.stringify(['content.js'])) {
  die('packed manifest must inject content.js only');
}

const packedReadme = execFileSync('unzip', ['-p', zipPath, 'README.md'], { encoding: 'utf8' });
if (packedReadme !== sideload) die('packed README.md is not README.sideload.md');

const packedJs = execFileSync('unzip', ['-p', zipPath, 'content.js'], { encoding: 'utf8' });
if (packedJs.includes('function extractNow')) die('packed content.js still has function extractNow');

const extras = fs.readdirSync(dist).filter((n) => n.endsWith('.zip') && n !== zipName);
if (extras.length) {
  console.warn('release WARN: other zips in dist/ — upload only', zipName, extras);
}

const stamp = [
  `upload: ${zipPath}`,
  `version: ${version}`,
  'do_not_upload: git checkout, dist/ext, repo README.md',
  `built: ${new Date().toISOString()}`,
  `host: ${os.hostname()}`,
].join('\n') + '\n';
fs.writeFileSync(path.join(dist, 'SHIP.txt'), stamp);

console.log('\nrelease OK');
console.log(stamp);

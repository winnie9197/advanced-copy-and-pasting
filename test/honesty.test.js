const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PACK = [
  'manifest.json',
  'background.js',
  'content.js',
  'offscreen.js',
  'offscreen.html',
  'icons/icon16.png',
  'icons/icon48.png',
  'icons/icon128.png',
  'README.md',
  'CHANGELOG.md',
  'LICENSE.txt',
];

describe('listing + sideload zip — v0.1.4', () => {
  it('H4 manifest version is 0.1.4', () => {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
    assert.equal(m.version, '0.1.4');
  });

  it('H1 H2 README matches the running extension', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    assert.equal(readme.includes('not scaffolded'), false);
    assert.match(readme, /Copy as Markdown/);
    assert.match(readme, /offscreen/);
    assert.equal(readme.includes('input-output-types.md'), false);
  });

  it('H3 LICENSE is personal-use LILO Labs', () => {
    const lic = fs.readFileSync(path.join(ROOT, 'LICENSE.txt'), 'utf8');
    assert.match(lic, /LILO Labs/);
    assert.match(lic, /Personal use/);
    assert.match(lic, /No warranty/i);
    assert.match(lic, /organization-wide/);
    assert.match(lic, /no data collected/i);
  });

  it('H5 H6 customer zip is minified pack, no tests or repo core.js', () => {
    execFileSync('npm', ['run', 'pack'], { cwd: ROOT, stdio: 'pipe' });
    const zip = path.join(ROOT, 'dist', 'advanced-copying-0.1.4.zip');
    const listing = execFileSync('unzip', ['-Z', '-1', zip], { encoding: 'utf8' });
    const names = listing.trim().split('\n').filter(Boolean);
    for (const f of PACK) assert.ok(names.includes(f), `missing ${f}`);
    assert.equal(names.includes('core.js'), false);
    assert.equal(names.some((n) => n.startsWith('node_modules')), false);
    assert.equal(names.some((n) => n.startsWith('internal_docs')), false);
    assert.equal(names.some((n) => n.startsWith('test/')), false);
    const packed = execFileSync('unzip', ['-p', zip, 'content.js'], { encoding: 'utf8' });
    assert.equal(packed.includes('function extractNow'), false);
  });
});

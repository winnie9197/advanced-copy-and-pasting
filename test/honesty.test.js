const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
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
  'FEATURES.md',
  'LICENSE.txt',
];

describe('listing + sideload zip — v0.1.4', () => {
  it('H4 manifest version matches newest CHANGELOG heading', () => {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
    const cl = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    const heading = cl.match(/^## .+ — v(\d+\.\d+\.\d+):/m);
    assert.ok(heading, 'CHANGELOG version heading');
    assert.equal(m.version, heading[1]);
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    assert.ok(readme.includes(`v${m.version}`), 'repo README mentions this version');
    const feat = fs.readFileSync(path.join(ROOT, 'FEATURES.md'), 'utf8');
    assert.ok(feat.includes(`v${m.version}`), 'FEATURES.md version');
    assert.match(feat, /\*\*Does\*\*/);
    assert.match(feat, /\*\*Does not\*\*/);
    assert.equal(feat.includes('CHANGELOG'), false);
    assert.equal(feat.includes('diary'), false);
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

  it('H5 H6 customer zip is minified pack, sideload README, no tests or repo core.js', () => {
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8')).version;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ac-pack-'));
    execFileSync('npm', ['run', 'pack'], {
      cwd: ROOT,
      stdio: 'pipe',
      env: { ...process.env, PACK_OUT: tmp },
    });
    const zip = path.join(tmp, `advanced-copying-${version}.zip`);
    const listing = execFileSync('unzip', ['-Z', '-1', zip], { encoding: 'utf8' });
    const names = listing.trim().split('\n').filter(Boolean);
    for (const f of PACK) assert.ok(names.includes(f), `missing ${f}`);
    assert.equal(names.includes('CHANGELOG.md'), false);
    assert.equal(names.includes('core.js'), false);
    assert.equal(names.some((n) => n.startsWith('node_modules')), false);
    assert.equal(names.some((n) => n.startsWith('internal_docs')), false);
    assert.equal(names.some((n) => n.startsWith('test/')), false);
    const packed = execFileSync('unzip', ['-p', zip, 'content.js'], { encoding: 'utf8' });
    assert.equal(packed.includes('function extractNow'), false);
    const inner = JSON.parse(execFileSync('unzip', ['-p', zip, 'manifest.json'], { encoding: 'utf8' }));
    assert.equal(inner.version, version);
    const packedReadme = execFileSync('unzip', ['-p', zip, 'README.md'], { encoding: 'utf8' });
    const sideload = fs.readFileSync(path.join(ROOT, 'README.sideload.md'), 'utf8');
    assert.equal(packedReadme, sideload);
    assert.equal(packedReadme.includes('/Users/'), false);
    assert.equal(packedReadme.includes('test.html'), false);
    const packedFeat = execFileSync('unzip', ['-p', zip, 'FEATURES.md'], { encoding: 'utf8' });
    assert.match(packedFeat, /\*\*Does\*\*/);
    assert.match(packedFeat, /\*\*Does not\*\*/);
    assert.equal(packedFeat.includes('CHANGELOG'), false);
  });
});

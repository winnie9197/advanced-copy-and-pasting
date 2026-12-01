import * as esbuild from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(fileURLToPath(new URL('.', import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const version = manifest.version;
const outRoot = process.env.PACK_OUT || path.join(root, 'dist');
const outDir = path.join(outRoot, 'ext');
const zipPath = path.join(outRoot, `advanced-copying-${version}.zip`);
const sideloadReadme = path.join(root, 'README.sideload.md');

if (!fs.existsSync(sideloadReadme)) {
  throw new Error('README.sideload.md missing — refusing to pack the lab README');
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const minify = {
  minify: true,
  legalComments: 'none',
  target: ['chrome120'],
};

await esbuild.build({
  ...minify,
  stdin: {
    contents:
      fs.readFileSync(path.join(root, 'core.js'), 'utf8') +
      '\n' +
      fs.readFileSync(path.join(root, 'content.js'), 'utf8'),
    loader: 'js',
    sourcefile: 'content.js',
  },
  outfile: path.join(outDir, 'content.js'),
});

await esbuild.build({
  ...minify,
  entryPoints: [path.join(root, 'background.js')],
  outfile: path.join(outDir, 'background.js'),
});
let bg = fs.readFileSync(path.join(outDir, 'background.js'), 'utf8');
bg = bg.replace(/\[.core\.js.,.content\.js.\]/g, "['content.js']");
fs.writeFileSync(path.join(outDir, 'background.js'), bg);

await esbuild.build({
  ...minify,
  entryPoints: [path.join(root, 'offscreen.js')],
  outfile: path.join(outDir, 'offscreen.js'),
});

manifest.content_scripts[0].js = ['content.js'];
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest));

fs.copyFileSync(sideloadReadme, path.join(outDir, 'README.md'));
for (const f of ['offscreen.html', 'CHANGELOG.md', 'LICENSE.txt']) {
  fs.copyFileSync(path.join(root, f), path.join(outDir, f));
}
fs.cpSync(path.join(root, 'icons'), path.join(outDir, 'icons'), { recursive: true });

if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
execFileSync('zip', ['-r', zipPath, '.'], { cwd: outDir });
console.log('wrote', zipPath);

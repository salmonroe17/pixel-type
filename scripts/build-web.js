// Builds a copy of the app that needs no server, for putting on a website: node scripts/build-web.js [folder]
// Every address is made relative, so it works from any folder. Clips are made in the visitor's browser.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'dist-web'));
rmSync(path.join(root, 'dist-web'), { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const copy = (from, to, filter) => cpSync(path.join(root, from), path.join(out, to), { recursive: true, filter });
copy('app', 'app');
copy('src', 'src', (f) => !f.endsWith('-node.js'));
for (const [kind, name] of [['regular', 'Phosphor'], ['fill', 'Phosphor-Fill']]) {
  const to = kind === 'fill' ? 'vendor/phosphor-fill' : 'vendor/phosphor';
  for (const f of ['style.css', `${name}.woff2`, `${name}.woff`]) copy(`node_modules/@phosphor-icons/web/src/${kind}/${f}`, `${to}/${f}`);
}
for (const f of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) copy(`node_modules/@ffmpeg/core/dist/esm/${f}`, `vendor/ffmpeg/${f}`);
writeFileSync(path.join(out, 'vendor/ffmpeg/LICENSE.txt'),
  'ffmpeg-core 0.13.0 is FFmpeg (with x264) compiled to WebAssembly, unmodified, under GPL-2.0-or-later.\nSource: https://github.com/ffmpegwasm/ffmpeg.wasm and https://ffmpeg.org\n');

// "/src/x.js" in app/app.js becomes "../src/x.js"; in index.html it becomes "src/x.js".
const relative = (file, prefix) => {
  const p = path.join(out, file);
  writeFileSync(p, readFileSync(p, 'utf8').replace(/(['"`])\/(src|app|vendor)\//g, `$1${prefix}$2/`));
};
for (const f of readdirSync(path.join(out, 'app'))) if (/\.(js|css)$/.test(f)) relative(`app/${f}`, '../');
rmSync(path.join(out, 'index.html'), { force: true });
cpSync(path.join(out, 'app/index.html'), path.join(out, 'index.html'));
rmSync(path.join(out, 'app/index.html'));
relative('index.html', '');
const page = path.join(out, 'index.html');
writeFileSync(page, readFileSync(page, 'utf8').replace('<script type="module" src="app/app.js">', '<script type="module" src="app/web.js"></script>\n  <script type="module" src="app/app.js">'));
console.log(`Web copy in ${out}`);

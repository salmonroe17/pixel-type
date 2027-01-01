// Checks the drawn fonts for mistakes and renders a specimen sheet to look at.
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { FONT_LIST, ICON_LIST, renderStill, clipInfo } from '../src/engine.js';
import { ICON_PROBLEMS } from '../src/icons.js';
import { PICTURE_PROBLEMS, PICTURE_LIST } from '../src/pictures.js';
import { topicProblems } from '../src/icon-topics.js';
import { catalogText } from './build-library.js';
import { UI_PAGES, UI_THEMES, renderUi } from '../src/ui.js';

let bad = 0;
const listFile = new URL('../src/catalog.json', import.meta.url);
if (!existsSync(listFile) || readFileSync(listFile, 'utf8') !== catalogText()) { console.log('PROBLEM', 'src/catalog.json is out of date: npm run library'); bad++; }
for (const f of FONT_LIST) for (const p of f.problems) { console.log('PROBLEM', p); bad++; }
for (const p of ICON_PROBLEMS) { console.log('PROBLEM', p); bad++; }
for (const i of ICON_LIST) if (!i.bm) { console.log('PROBLEM', `icon ${i.id} did not load`); bad++; }
for (const p of topicProblems(ICON_LIST.map((i) => i.id))) { console.log('PROBLEM', p); bad++; }
console.log(`icons: ${ICON_LIST.length}`);
for (const p of PICTURE_PROBLEMS) { console.log('PROBLEM', p); bad++; }
console.log(`pictures: ${PICTURE_LIST.length}`);
// Pixel UI: every piece must draw in every theme, all the way round its loop.
let pieces = 0;
for (const page of UI_PAGES) for (const item of page.pieces) {
  pieces++;
  try { for (const th of UI_THEMES) for (let f = 0; f < 300; f += 3) renderUi(item, f, th); } catch (e) { console.log('PROBLEM', `Pixel UI ${page.id} / ${item.name}: ${e.message}`); bad++; }
}
console.log(`pixel ui: ${pieces} pieces on ${UI_PAGES.length} pages, ${UI_THEMES.length} themes`);
console.log(bad ? `${bad} font problems` : `fonts ok: ${FONT_LIST.map((f) => `${f.id} (${Object.keys(f.glyphs).length})`).join(', ')}`);

const out = process.argv[2];
if (out) {
  const only = process.argv[3];
  FONT_LIST.filter((f) => !only || only.split(',').includes(f.id)).forEach((f) => {
    const rows = ['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', ...(f.mixedCase ? ['abcdefghijklm', 'nopqrstuvwxyz', 'Pixel Type Fox Jumps'] : ['PIXEL TYPE AVATAR']), "0123456789 .,!?'-:+#/"];
    const big = f.height > 16;
    const spec = { text: rows.join('\n'), font: f.id, treatment: 'flat', palette: 'mono', width: big ? 520 : 400, height: big ? 330 : 190, pixel: 1, scale: big ? 1 : 2, bg: '#141414' };
    const { W, H } = clipInfo(spec);
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', 'scale=iw*2:ih*2:flags=neighbor', '-frames:v', '1', `${out}/specimen-${f.id}.png`], { input: Buffer.from(renderStill(spec).buffer) });
    if (r.status) console.log(String(r.stderr));
  });
}
process.exit(bad ? 1 : 0);

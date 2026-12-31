// Draws icons on one sheet to look at: node scripts/icon-sheet.js out.png [first] [count]
import { spawnSync } from 'node:child_process';
import { ICON_LIST } from '../src/icons.js';

const [out, first = 0, count = 999] = process.argv.slice(2);
const list = ICON_LIST.slice(+first, +first + +count), cols = 12, cell = 16, rows = Math.ceil(list.length / cols);
const W = cols * cell, H = rows * cell, px = new Uint8Array(W * H * 4);
for (let i = 0; i < W * H; i++) px.set((Math.floor(i / W / cell) + Math.floor((i % W) / cell)) % 2 ? [36, 23, 74, 255] : [27, 16, 54, 255], i * 4);
list.forEach((icon, n) => icon.bm && icon.bm.rows.forEach((r, y) => r.forEach((v, x) => { if (v) px.set([255, 210, 63, 255], ((Math.floor(n / cols) * cell + 2 + y) * W + (n % cols) * cell + 2 + x) * 4); })));
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', 'scale=iw*8:ih*8:flags=neighbor', '-frames:v', '1', out], { input: Buffer.from(px.buffer) });
if (r.status) { console.error(String(r.stderr)); process.exit(1); }
console.log(`${list.length} icons, ${cols} across, from "${list[0].id}"`);

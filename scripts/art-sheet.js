// Draw art pieces on one sheet to look at them.
//   node scripts/art-sheet.js out.png <module under src, e.g. art.js> [ids or "all"] [times, e.g. 0,0.5] [scale]
// One row per time. Reads the module's ART or PIECES list.
import { spawnSync } from 'node:child_process';
const [out, mod = 'art.js', ids = 'all', times = '0,0.5', scale = '4'] = process.argv.slice(2);
const m = await import(new URL(`../src/${mod}`, import.meta.url)), all = m.PIECES || m.ART;
const list = ids === 'all' ? all : ids.split(',').map((i) => all.find((x) => x.id === i)), ts = times.split(',').map(Number);
const CW = Math.max(...list.map((p) => p.w)) + 6, CH = Math.max(...list.map((p) => p.h)) + 4, cols = Math.min(list.length, Math.max(1, Math.floor(1900 / (CW * scale))));
const rows = Math.ceil(list.length / cols), W = CW * cols, H = CH * rows * ts.length, px = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < px.length; i += 4) { px[i] = 42; px[i + 1] = 30; px[i + 2] = 96; px[i + 3] = 255; }
list.forEach((it, n) => ts.forEach((t, r) => {
  const d = it.draw((it.at || 0) + t), ox = (n % cols) * CW + ((CW - it.w) >> 1), oy = (Math.floor(n / cols) * ts.length + r) * CH + CH - it.h - 1;
  for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) { const p = (y * it.w + x) * 4, q = ((oy + y) * W + ox + x) * 4, al = d[p + 3] / 255; if (al) for (let k = 0; k < 3; k++) px[q + k] += (d[p + k] - px[q + k]) * al; }
}));
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', `scale=iw*${scale}:ih*${scale}:flags=neighbor`, '-frames:v', '1', out], { input: Buffer.from(px.buffer) });
console.log(`${list.length} pieces -> ${out}`, r.stderr.toString().slice(0, 300));

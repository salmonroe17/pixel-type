// Renders a grid of stills to one image, to look over many settings at once.
//   node scripts/sheet.js out.png '[{"text":"A"},{"text":"B"}]' [columns]
import { spawnSync } from 'node:child_process';
import { renderStill, renderFrame, clipInfo } from '../src/engine.js';

const [out, json, cols = '3'] = process.argv.slice(2);
const specs = JSON.parse(json);
const n = +cols, cw = +(process.env.CELL_W || 320), chh = +(process.env.CELL_H || 120);
const rows = Math.ceil(specs.length / n);
const sheet = new Uint8ClampedArray(cw * n * chh * rows * 4);
specs.forEach((sp, k) => {
  const spec = { width: cw, height: chh, pixel: 1, scale: 2, bg: '#1c1c22', ...sp };
  const { W, H } = clipInfo(spec);
  const px = sp.frame === undefined ? renderStill(spec) : renderFrame(spec, sp.frame);
  const ox = (k % n) * cw, oy = Math.floor(k / n) * chh;
  for (let y = 0; y < H; y++) sheet.set(px.subarray(y * W * 4, (y + 1) * W * 4), ((oy + y) * cw * n + ox) * 4);
});
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${cw * n}x${chh * rows}`, '-i', '-', '-vf', 'scale=iw*2:ih*2:flags=neighbor', '-frames:v', '1', out], { input: Buffer.from(sheet.buffer) });
if (r.status) console.error(String(r.stderr));

// The backdrops taken apart. Each world in art-rooms-b.js and room in art-rooms-a.js is also a list of separate pieces
// (a barn, a cloud, a far train) placed back to front; stacking them gives the world again.
// The five files were split by hand in parallel and record moving pieces a little differently,
// so each gets a small rule here that answers one question: where is this entry at time t,
// and at what time should its piece be drawn.
import { ART_FPS } from './art-kit.js';
import * as A from './art-parts-a.js';
import * as B from './art-parts-b.js';
import * as C from './art-parts-c.js';
import * as D from './art-parts-d.js';
import * as E from './art-parts-e.js';
import * as F from './art-parts-f.js';
import * as G from './art-parts-g.js';
import * as H from './art-parts-h.js';
import * as I from './art-parts-i.js';
import * as J from './art-parts-j.js';
import * as K from './art-sets-k.js';
import * as L from './art-sets-l.js';
import * as M from './art-sets-m.js';
import * as N from './art-sets-n.js';

const mod = (n, m) => ((n % m) + m) % m;
const frame = (t) => Math.floor(t * ART_FPS + 1e-6);
const RULES = [
  [A, (e, t) => ({ x: e.x, y: e.y, t: t + (e.dt || 0) })],
  [B, (e, t) => { const [x, y] = B.placeAt(e, t); return { x, y, t: t + (e.t0 || 0) }; }],
  [C, (e, t) => C.placeAt(e, t)],
  [D, (e, t) => { const p = e.path; return { x: p ? p.min + mod(e.x - p.min + Math.floor(frame(t) / p.every) * p.step, p.wrap) : e.x, y: e.y, t }; }],
  [E, (e, t) => { const p = e.path; if (!p) return { x: e.x, y: e.y, t }; const x = p.min + mod(e.x - p.min + Math.floor((frame(t) * p.dx) / ART_FPS), p.wrap); return { x, y: e.y, t, hidden: p.minX != null && x < p.minX }; }],
  // The rooms (art-rooms-a.js) were split after the worlds, to one format: each file answers for itself.
  ...[F, G, H, I, J].map((m) => [m, (e, t) => m.placeAt(e, t)]),
  // The green-screen sets (art-sets-*.js) were drawn as pieces from the start; each has `spots` for a person.
  ...[K, L, M, N].map((m) => [m, (e, t) => m.placeAt(e, t)]),
];

export const PARTS = RULES.flatMap(([m]) => m.PARTS);
const BY = new Map(PARTS.map((p) => [p.id, p]));
export const partById = (id) => BY.get(id);
// Every world as { id, name, w, h, parts, place(entry, t) }.
export const PART_SCENES = RULES.flatMap(([m, place]) => m.SCENES.map((s) => ({ ...s, place })));
// The sets: scenes for a real person, with no single-picture original.
export const SETS = PART_SCENES.filter((s) => s.kind === 'sets');
export const LAYERS = ['sky', 'far', 'mid', 'near', 'front', 'light'];

// Stack entries into a frame. `layers`, when given, keeps only pieces on those layers.
export function stack(scene, t, layers) {
  const W = scene.w, H = scene.h, out = new Uint8ClampedArray(W * H * 4);
  for (const e of scene.parts) {
    const part = BY.get(e.part);
    if (layers && !layers.includes(part.layer)) continue;
    const at = scene.place(e, t);
    if (at.hidden) continue;
    const px = part.draw(at.t), pw = part.w, ph = part.h;
    for (let y = Math.max(0, -at.y); y < ph && y + at.y < H; y++) for (let x = Math.max(0, -at.x); x < pw && x + at.x < W; x++) {
      const i = (y * pw + x) * 4;
      if (!px[i + 3]) continue;
      const o = ((y + at.y) * W + x + at.x) * 4;
      const a = px[i + 3], b = out[o + 3];
      if (a === 255 || !b) { out[o] = px[i]; out[o + 1] = px[i + 1]; out[o + 2] = px[i + 2]; out[o + 3] = a; continue; }
      // A part see-through piece (a glow, a light shaft) is laid over what is under it.
      const k = a / 255, r = (b / 255) * (1 - k), n = k + r;
      out[o] = Math.round((px[i] * k + out[o] * r) / n); out[o + 1] = Math.round((px[i + 1] * k + out[o + 1] * r) / n); out[o + 2] = Math.round((px[i + 2] * k + out[o + 2] * r) / n); out[o + 3] = Math.round(n * 255);
    }
  }
  return out;
}

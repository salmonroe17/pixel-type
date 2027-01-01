// Six of the rooms in art-rooms-a.js, pulled apart into pieces: the convention booth, the rooftop
// room, the curtain stage, the flat colour studio, the pedestal under a beam and the shelf wall.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists, back to front, where
// each piece sits so that stacking them gives the original picture again.
// A scene entry may carry two timing fields, both read by placeAt:
//   df: the piece is drawn this many frames ahead (the same piece on a different beat)
//   path: { step, loop }: the piece moves `step` pixels a frame and jumps back every `loop` frames
import { Art, hex, hash, ART_FPS, HLT } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const WHITE = hex('#ffffff');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
// Drawing stops at the frame's edge unless the piece clears `clip` (a shape that runs past the
// edge is then kept whole, so it can be used anywhere).
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; this.clip = [0, 0, W - 1, H - 1]; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (k && (x < k[0] || y < k[1] || x > k[2] || y > k[3])) return; super.put(x - this.ox, y - this.oy, c, a); }
}

// ---------- the shared shapes, copied from art-rooms-a.js ----------
const dz = (a, x, y, w, h, c, ph = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + y + j + ph) & 1) a.put(x + i, y + j, c); };
const quad = (a, y0, l0, r0, y1, l1, r1, c, dither) => {
  for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0), l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k); for (let x = l; x <= r; x++) if (!dither || ((x + y) & 1)) a.put(x, y, c); }
};
const disc = (a, cx, cy, rx, ry, c, dither) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1 && (!dither || ((cx + x + cy + y) & 1))) a.put(cx + x, cy + y, c); };
const box = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// the room shell, in its two halves: the wall fills the whole frame, the floor is a strip
function wallOf(a, wall, fy, o = {}) {
  a.rect(0, 0, W, H, wall[1]);
  if (o.ceil !== 0) a.rect(0, 0, W, o.ceil || 4, wall[2]);
  if (o.base) { a.rect(0, fy - 4, W, 4, o.base[1]); a.rect(0, fy - 4, W, 1, o.base[0]); }
}
function floorOf(a, fl, fy, planks = 1) {
  a.rect(0, fy, W, H - fy, fl[1]); a.rect(0, fy, W, 1, fl[2]);
  if (planks) {
    for (const d of [7, 17, 30]) a.rect(0, fy + d, W, 1, fl[2]);
    for (const [x, d, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8]]) a.rect(x, fy + d, 1, n, fl[2]);
  }
}
function skyline(s, w, base, maxH, f, [body, edge, on, off], seed = 3, minW = 7) {
  let x = -2, i = 0;
  while (x < w) {
    const bw = minW + Math.floor(hash(i, seed) * 7), bh = Math.round(maxH * (0.35 + hash(i, seed + 2) * 0.65)), y = base - bh;
    s.rect(x, y, bw, bh + 40, body); s.rect(x, y, 1, bh + 40, edge); s.rect(x, y, bw, 1, edge);
    for (let wy = y + 3; wy < base - 1; wy += 4) for (let wx = x + 2; wx < x + bw - 1; wx += 3) {
      const r = hash(wx + i * 31, wy + seed); let lit = r > 0.55; if (r > 0.9) lit = ((f >> 4) + wx) % 3 > 0;
      s.put(wx, wy, lit ? on : off); s.put(wx, wy + 1, lit ? on : off);
    }
    x += bw + (hash(i, seed + 7) > 0.7 ? 2 : 0); i++;
  }
}
function books(a, x, y, w, h, cols, dk, seed = 1) {
  let cx = x, i = 0;
  while (cx < x + w - 2) {
    const bw = 3 + Math.floor(hash(i, seed + 5) * 3), bh = h - Math.floor(hash(i, seed + 9) * 4);
    if (hash(i, seed) < 0.13) { cx += bw + 2; i++; continue; }
    if (cx + bw > x + w) break;
    a.rect(cx, y + h - bh, bw - 1, bh, cols[Math.floor(hash(i, seed + 3) * cols.length)]); a.rect(cx + bw - 1, y + h - bh, 1, bh, dk);
    if (bw > 3 && hash(i, seed + 11) > 0.5) a.rect(cx, y + h - bh + 2, bw - 1, 1, dk);
    cx += bw; i++;
  }
}
function shelf(a, x, y, w, [l, m, d], sh) { if (sh) a.rect(x + 3, y + 3, w, 3, sh); a.rect(x, y, w, 3, m); a.rect(x, y, w, 1, l); a.rect(x, y + 2, w, 1, d); a.rect(x + 4, y + 3, 1, 3, d); a.rect(x + w - 5, y + 3, 1, 3, d); }
function monitor(a, x, y, w, h, [l, m, d], scr, stand = 1) {
  if (stand) { a.rect(x + (w >> 1) - 2, y + h, 4, 3, d); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 2, m); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 1, l); }
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x + w - 1, y + 1, 1, h - 1, d); a.rect(x, y + h - 1, w, 1, d);
  scr(x + 2, y + 2, w - 4, h - 4);
}
function plant(a, x, y, kind, pot, [l, m, d]) {
  if (kind === 0) { disc(a, x + 4, y - 14, 6, 5, m); disc(a, x + 1, y - 11, 4, 3, m); disc(a, x + 8, y - 11, 4, 3, d); disc(a, x + 3, y - 16, 3, 2, l); a.rect(x + 4, y - 9, 1, 3, d); }
  if (kind === 1) for (const [dx, hh, c] of [[1, 15, m], [3, 20, l], [5, 17, m], [7, 12, d]]) { a.rect(x + dx, y - 6 - hh, 2, hh, c); a.put(x + dx, y - 7 - hh, c); }
  if (kind === 2) { a.rect(x + 3, y - 18, 4, 12, m); a.rect(x + 3, y - 18, 1, 12, l); a.rect(x + 6, y - 17, 1, 11, d); a.rect(x + 4, y - 19, 2, 1, m); a.rect(x, y - 13, 2, 4, m); a.rect(x, y - 10, 3, 2, m); a.rect(x + 8, y - 15, 2, 5, d); a.rect(x + 7, y - 11, 2, 2, d); }
  if (kind === 3) for (const [dx, dy, ex, ey, c] of [[4, -8, -3, -14, m], [4, -8, 0, -18, l], [5, -8, 6, -19, m], [5, -8, 11, -15, d], [4, -8, -4, -8, d], [5, -8, 12, -9, d]]) { a.line(x + dx, y + dy, x + ex, y + ey, c); a.line(x + dx + 1, y + dy, x + ex + 1, y + ey, c); }
  box(a, x, y - 7, 9, 7, pot, 2, 1); a.rect(x - 1, y - 8, 11, 2, pot[0]); a.rect(x + 8, y - 8, 2, 2, pot[1]);
}
function clock(a, cx, cy, r, f, [rim, face, hand, tick]) {
  disc(a, cx, cy, r, r, rim); disc(a, cx, cy, r - 1, r - 1, face);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) a.put(cx + dx * (r - 2), cy + dy * (r - 2), rim);
  a.line(cx, cy, cx + 2, cy - 1, hand); a.line(cx, cy, cx, cy - r + 3, hand);
  const k = Math.floor(f / 6) % 8, D = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][k], n = r - 3;
  a.line(cx, cy, cx + D[0] * (D[0] && D[1] ? n - 1 : n), cy + D[1] * (D[0] && D[1] ? n - 1 : n), tick);
}
function mug(a, x, y, [l, m, d]) { a.rect(x, y - 5, 5, 5, m); a.rect(x, y - 5, 5, 1, l); a.rect(x + 4, y - 4, 1, 4, d); a.rect(x + 5, y - 4, 1, 1, m); a.put(x + 6, y - 3, m); a.rect(x + 5, y - 2, 1, 1, d); }
function fairy(a, x0, x1, y, sag, f, cols, wire, off) {
  for (let x = x0; x <= x1; x++) { const u = (x - x0) / (x1 - x0), yy = y + Math.round(sag * 4 * u * (1 - u)); a.put(x, yy, wire); if ((x - x0) % 9 === 4) { const i = Math.floor((x - x0) / 9), on = (i + (f >> 3)) % 3 !== 0; a.rect(x, yy + 1, 2, 2, on ? cols[i % cols.length] : off); } }
}
function fgLeaves(a, x, y, c, flip = 1) { for (const [dx, dy, r] of [[2, -26, 9], [16, -14, 8], [-6, -10, 7], [26, 0, 7], [8, 2, 8]]) { disc(a, x + flip * dx, y + dy, r, Math.round(r * 0.6), c); a.line(x + flip * dx, y + dy, x + flip * 6, y + 18, c); a.line(x + flip * dx + 1, y + dy, x + flip * 6 + 1, y + 18, c); } }
// a foreground shape painted on its own layer, then given a lighter rim along its top and left edges
function rimmed(a, rim, draw) {
  const s = new Art(W, H); draw(s); a.stamp(s, 0, 0);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (s.has(x, y) && (!s.has(x, y - 1) || !s.has(x - 1, y))) a.put(x, y, rim);
}

// ---------- the list ----------
// Each piece's box in its scene: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'hall-wall': [0, 0, 240, 135], 'hall-light': [10, 2, 20, 3], 'hall-carpet': [0, 100, 240, 35], 'banner-wall': [34, 26, 172, 74], 'truss-post': [26, 16, 7, 85], 'truss-beam': [26, 12, 188, 7], 'spot-yellow': [65, 19, 17, 22], 'spot-blue': [115, 19, 17, 22], 'spot-pink': [165, 19, 17, 22], 'bunting': [40, 30, 162, 7], 'demo-table': [116, 78, 86, 26], 'screen-game': [122, 52, 34, 27], 'screen-bars': [162, 52, 34, 27], 'flag-banner': [48, 44, 26, 56], 'visitor-cap': [2, 106, 36, 29], 'visitor-small': [42, 111, 32, 24], 'visitor-big': [203, 108, 38, 27], 'queue-post': [98, 107, 7, 28], 'queue-rope': [103, 114, 76, 9], 'roof-wall': [0, 0, 240, 135], 'dusk-panel': [10, 12, 220, 74], 'night-skyline': [10, 47, 220, 39], 'dusk-stars': [36, 14, 96, 12], 'pale-moon': [167, 21, 11, 11], 'aerial-tall': [64, 29, 1, 15], 'aerial-short': [148, 33, 1, 13], 'far-plane': [19, 20, 2, 1], 'window-frame': [8, 10, 224, 80], 'light-string': [8, 12, 224, 9], 'roof-floor': [0, 100, 240, 35], 'pink-couch': [22, 74, 92, 30], 'cushion-yellow': [34, 76, 12, 8], 'cushion-blue': [88, 77, 12, 7], 'telescope': [174, 64, 23, 37], 'blade-plant': [131, 73, 11, 27], 'bushy-plant': [211, 81, 16, 19], 'mauve-rug': [120, 110, 70, 10], 'dark-leaves': [-1, 85, 47, 50], 'dark-table': [186, 122, 54, 13], 'dark-cup': [204, 114, 13, 8], 'stage-wall': [0, 0, 240, 135], 'stage-boards': [0, 92, 240, 43], 'stage-beam': [84, 0, 77, 92], 'stage-pool': [74, 93, 93, 15], 'curtain-left': [0, 0, 49, 96], 'curtain-right': [191, 0, 49, 96], 'valance': [0, 0, 240, 17], 'stage-front': [0, 120, 240, 15], 'footlight': [8, 114, 13, 12], 'yellow-wall': [0, 0, 240, 135], 'wall-light': [0, 0, 91, 92], 'yellow-floor': [0, 92, 240, 43], 'floor-shadow': [79, 105, 91, 15], 'tape-cross': [70, 121, 8, 8], 'softbox': [196, 26, 44, 83], 'dust': [20, 14, 38, 56], 'floor-cable': [24, 126, 95, 9], 'fresnel-lamp': [2, 3, 51, 132], 'flight-case': [176, 116, 64, 19], 'teal-wall': [0, 0, 240, 135], 'teal-floor': [0, 96, 240, 39], 'top-beam': [84, 0, 73, 96], 'beam-pool': [70, 98, 101, 17], 'stone-pedestal': [98, 58, 61, 56], 'glint': [118, 46, 5, 5], 'motes': [108, 8, 22, 87], 'gallery-post': [25, 90, 14, 45], 'rope-left': [0, 102, 31, 12], 'rope-right': [212, 102, 28, 12], 'peach-wall': [0, 0, 240, 135], 'tan-floor': [0, 104, 240, 31], 'long-shelf': [16, 30, 211, 6], 'book-row': [22, 18, 30, 12], 'flat-book': [54, 26, 14, 4], 'trailing-plant': [194, 11, 18, 19], 'blob-lamp': [28, 33, 10, 23], 'shelf-clock': [193, 40, 15, 16], 'cactus': [23, 63, 11, 19], 'leaning-picture': [184, 66, 18, 16], 'white-mug': [210, 77, 7, 5], 'sofa-back': [2, 105, 134, 30], 'floor-lamp': [200, 70, 31, 65] };

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'pi-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
// a scene entry: the piece where it was drawn, or moved by (dx, dy); `more` adds df or path
const at = (id, dx = 0, dy = 0, more) => { const b = BOX[id] || FULL; return { part: 'pi-' + id, x: b[0] + dx, y: b[1] + dy, ...more }; };

// Where an entry's piece sits at time t, and the time to draw the piece at.
export function placeAt(e, t) {
  const f = Math.floor(t * ART_FPS);
  return { x: e.path ? e.x + (f % e.path.loop) * e.path.step : e.x, y: e.y, t: e.df ? (f + e.df + 0.5) / ART_FPS : t, hidden: false };
}

export const SCENES = [];

// ===== the convention booth =====
{
  const S = 'ra-booth', WL = C('56607e 3e4662 2a3048'), FL = C('d05a6a b04458 8a3048'), FG = hex('#141626'), TR = C('e6ebf5 a9b2c8 68708c'), MC = C('70789a 484e70 2a3050');
  P('hall-wall', 'Convention hall wall', 'sky', 'walls', S, (a) => { wallOf(a, WL, 100, { ceil: 0 }); a.rect(0, 0, W, 10, WL[2]); });
  P('hall-light', 'Far hall light', 'far', 'lights', S, (a) => a.rect(10, 2, 20, 3, hex('#7a84a4')));
  P('hall-carpet', 'Red hall carpet', 'mid', 'floors', S, (a) => { floorOf(a, FL, 100, 0); a.rect(0, 112, W, 1, FL[2]); });
  P('banner-wall', 'Purple banner wall', 'far', 'decor', S, (a) => {
    a.rect(34, 26, 172, 74, hex('#5a4ad0')); a.rect(34, 26, 172, 2, hex('#8a7af0')); a.rect(202, 28, 4, 72, hex('#3e32a0')); a.rect(34, 92, 172, 8, hex('#3e32a0'));
    disc(a, 60, 84, 14, 14, hex('#7a6ae8')); quad(a, 58, 70, 70, 92, 50, 94, hex('#8a7af0')); a.rect(34, 92, 172, 8, hex('#3e32a0'));
  });
  const truss = (a, x, y, w, h) => { a.rect(x, y, w, h, TR[2]); if (w > h) { a.rect(x, y, w, 1, TR[0]); a.rect(x, y + h - 1, w, 1, TR[1]); for (let i = x; i < x + w - 5; i += 6) { a.line(i, y + h - 2, i + 3, y + 1, TR[1]); a.line(i + 3, y + 1, i + 6, y + h - 2, TR[1]); } } else { a.rect(x, y, 1, h, TR[0]); a.rect(x + w - 1, y, 1, h, TR[1]); for (let i = y; i < y + h - 5; i += 6) { a.line(x + 1, i, x + w - 2, i + 3, TR[1]); a.line(x + w - 2, i + 3, x + 1, i + 6, TR[1]); } } };
  P('truss-post', 'Truss post', 'mid', 'structures', S, (a) => truss(a, 26, 16, 7, 84));
  P('truss-beam', 'Truss beam', 'mid', 'structures', S, (a) => truss(a, 26, 12, 188, 7));
  const spot = (i) => (a, f) => { const x = 70 + i * 50, on = (f / 8 | 0) % 3 === i, c = C('ffe08a 8ae8ff ff9ad0')[i]; a.rect(x, 19, 6, 5, FG); a.rect(x + 1, 24, 4, 2, on ? c : hex('#68708c')); if (on) quad(a, 26, x + 1, x + 4, 40, x - 6, x + 11, hex('#6a5ae0'), true); };
  P('spot-yellow', 'Truss spotlight, yellow, first turn', 'mid', 'lights', S, spot(0));
  P('spot-blue', 'Truss spotlight, blue, second turn', 'mid', 'lights', S, spot(1));
  P('spot-pink', 'Truss spotlight, pink, third turn', 'mid', 'lights', S, spot(2));
  P('bunting', 'Bunting, twelve flags', 'mid', 'decor', S, (a) => { for (let i = 0; i < 12; i++) { const x = 40 + i * 14; quad(a, 30, x, x + 7, 36, x + 3, x + 4, C('ffe08a ff9ad0 8ae8ff')[i % 3]); } });
  P('demo-table', 'Demo table with a cloth', 'mid', 'furniture', S, (a) => { a.rect(122, 96, 80, 8, hex('#3e32a0')); a.rect(116, 78, 84, 22, hex('#fff4e0')); a.rect(116, 78, 84, 2, WHITE); a.rect(196, 80, 4, 20, hex('#d0c4a8')); for (const x of [130, 152, 176]) a.rect(x, 82, 1, 18, hex('#d0c4a8')); a.rect(144, 84, 22, 10, hex('#ffe08a')); disc(a, 155, 89, 3, 3, hex('#ff9ad0')); });
  P('screen-game', 'Demo screen, jumping game', 'near', 'screens', S, (a, f) => monitor(a, 122, 52, 34, 22, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#141a3a')); const st = (f >> 2) % 6; a.rect(x, y + h - 5, w, 5, hex('#3ab87a')); a.rect(x + 3 + st * 4, y + h - 10 - [0, 3, 5, 5, 3, 0][st], 4, 5, hex('#ffe08a')); a.rect(x + 20, y + 4, 6, 2, WHITE); }));
  P('screen-bars', 'Demo screen, pink bars', 'near', 'screens', S, (a, f) => monitor(a, 162, 52, 34, 22, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#2a1a4a')); for (let i = 0; i < 5; i++) a.rect(x + 3 + i * 5, y + 14 - [6, 10, 4, 8, 12][(i + (f >> 3) % 3) % 5], 3, [6, 10, 4, 8, 12][(i + (f >> 3) % 3) % 5], hex('#ff9ad0')); }));
  P('flag-banner', 'Tall yellow flag banner', 'mid', 'decor', S, (a) => { a.rect(54, 44, 2, 56, TR[1]); a.rect(56, 44, 18, 44, hex('#ffe08a')); a.rect(56, 44, 18, 1, HLT); a.rect(72, 45, 2, 43, hex('#e0a92e')); disc(a, 64, 56, 4, 4, hex('#5a4ad0')); a.rect(60, 66, 9, 2, hex('#5a4ad0')); a.rect(60, 70, 6, 2, hex('#5a4ad0')); a.rect(48, 98, 14, 2, TR[2]); });
  const head = (x, r, hat) => (a) => { a.clip = null; disc(a, x, 120, r, r, FG); a.rect(x - r - 7, 130, r * 2 + 14, 5, FG); if (hat) a.rect(10, 106, 20, 6, FG); };
  P('visitor-cap', 'Visitor in a cap, from behind', 'front', 'foreground', S, head(20, 11, 1));
  P('visitor-small', 'Visitor from behind, small', 'front', 'foreground', S, head(58, 9));
  P('visitor-big', 'Visitor from behind, big', 'front', 'foreground', S, head(222, 12));
  P('queue-post', 'Dark rope post', 'front', 'foreground', S, (a) => { a.rect(100, 112, 3, 23, FG); disc(a, 101, 110, 3, 3, FG); });
  P('queue-rope', 'Dark sagging rope', 'front', 'foreground', S, (a) => { a.line(103, 114, 140, 122, FG); a.line(140, 122, 178, 114, FG); });
  SCENES.push({ id: S, name: 'Convention booth', w: W, h: H, parts: [
    at('hall-wall'), ...[0, 1, 2, 3, 4].map((i) => at('hall-light', i * 46)), at('hall-carpet'), at('banner-wall'),
    at('truss-post'), at('truss-post', 181), at('truss-beam'), at('spot-yellow'), at('spot-blue'), at('spot-pink'), at('bunting'),
    at('demo-table'), at('screen-game'), at('screen-bars'), at('flag-banner'),
    at('visitor-cap'), at('visitor-small'), at('visitor-big'), at('queue-post'), at('queue-rope'), at('queue-post', 76),
  ] });
}

// ===== the rooftop room =====
{
  const S = 'ra-rooftop', WL = C('5a4a7a 40335e 2a2144'), FL = C('6a4a60 50364c 382438'), FG = hex('#120c1e'), SK = C('3a2a6a 6a3a8a b04a8a f07a7a ffb86a'), SF = C('f08a8a d0606e 9a3e58');
  const POT = C('ffd0a0 e0a070 a06a48'), LEAF = C('8ae0a0 4aa878 2a7058');
  P('roof-wall', 'Plum room wall', 'sky', 'walls', S, (a) => wallOf(a, WL, 100, { ceil: 6 }));
  P('dusk-panel', 'Dusk sky in bands, window sized', 'sky', 'skies', S, (a) => { let y = 12; [16, 14, 14, 14, 16].forEach((h, i) => { a.rect(10, y, 220, h, SK[i]); if (i) dz(a, 10, y, 220, 2, SK[i - 1]); y += h; }); });
  P('night-skyline', 'City skyline with lit windows', 'sky', 'buildings', S, (a, f) => { const s = new Art(220, 74); skyline(s, 220, 74, 40, f, C('241a44 3a2a60 ffd27a 34285a'), 12, 9); a.stamp(s, 10, 12); });
  P('dusk-stars', 'First stars, twinkling', 'sky', 'lights', S, (a, f) => { for (let i = 0; i < 9; i++) if (((f >> 3) + i * 5) % 6) a.put(14 + Math.floor(hash(i, 9) * 210), 14 + Math.floor(hash(i, 13) * 12), hex('#e8dcff')); });
  P('pale-moon', 'Pale moon', 'sky', 'sun-moon', S, (a) => disc(a, 172, 26, 5, 5, hex('#fff0c8')));
  P('aerial-tall', 'Tall aerial with a red light', 'sky', 'structures', S, (a, f) => { a.rect(64, 30, 1, 14, hex('#241a44')); a.put(64, 29, (f >> 3) % 2 ? hex('#ff5a6a') : hex('#7a2a3a')); });
  P('aerial-short', 'Short aerial with a red light', 'sky', 'structures', S, (a, f) => { a.rect(148, 34, 1, 12, hex('#241a44')); a.put(148, 33, (f >> 3) % 2 ? hex('#7a2a3a') : hex('#ff5a6a')); });
  P('far-plane', 'Far plane, blinking', 'sky', 'vehicles', S, (a, f) => { a.put(20, 20, f % 4 < 2 ? WHITE : hex('#ff5a6a')); a.put(19, 20, hex('#8a7ab0')); });
  P('window-frame', 'Wall of windows, frame', 'far', 'windows', S, (a) => { for (const x of [8, 82, 156, 230]) { a.rect(x, 10, 2, 78, WL[0]); } a.rect(8, 10, 224, 2, WL[0]); a.rect(8, 86, 224, 3, WL[0]); a.rect(8, 89, 224, 1, WL[2]); });
  P('light-string', 'String of little lights', 'far', 'lights', S, (a, f) => fairy(a, 8, 231, 12, 6, f, C('ffe27a ff9ad0 8ae8ff'), hex('#2a2144'), hex('#6a5a8a')));
  P('roof-floor', 'Dark plum floorboards', 'mid', 'floors', S, (a) => floorOf(a, FL, 100));
  P('pink-couch', 'Low pink couch', 'mid', 'furniture', S, (a) => { a.rect(30, 98, 84, 6, FL[2]); a.rect(26, 74, 82, 14, SF[1]); a.rect(26, 74, 82, 2, SF[0]); a.rect(106, 76, 2, 12, SF[2]); a.rect(22, 82, 90, 10, SF[0]); a.rect(22, 91, 90, 1, SF[1]); a.rect(22, 92, 90, 8, SF[2]); a.rect(66, 82, 1, 10, SF[1]); });
  P('cushion-yellow', 'Yellow cushion', 'near', 'props', S, (a) => { a.rect(34, 76, 12, 8, hex('#ffe08a')); a.rect(44, 77, 2, 7, hex('#e0a92e')); });
  P('cushion-blue', 'Blue cushion', 'near', 'props', S, (a) => { a.rect(88, 77, 12, 7, hex('#8ae8ff')); a.rect(98, 78, 2, 6, hex('#4aa8c8')); });
  P('telescope', 'Telescope on a tripod', 'mid', 'props', S, (a) => { a.line(176, 100, 184, 76, hex('#9a94b8')); a.line(192, 100, 184, 76, hex('#9a94b8')); a.line(184, 100, 184, 76, hex('#68608a')); quad(a, 64, 190, 196, 76, 176, 184, hex('#e6ebf5')); quad(a, 70, 186, 190, 76, 180, 184, hex('#a9b2c8')); a.rect(174, 75, 4, 4, hex('#68708c')); });
  P('blade-plant', 'Tall blade plant in a pot', 'mid', 'plants', S, (a) => plant(a, 132, 100, 1, POT, LEAF));
  P('bushy-plant', 'Bushy plant in a pot', 'mid', 'plants', S, (a) => plant(a, 214, 100, 0, POT, LEAF));
  P('mauve-rug', 'Mauve rug', 'mid', 'decor', S, (a) => { a.rect(120, 110, 70, 10, hex('#8a5a8a')); a.rect(120, 110, 70, 1, hex('#b07ab0')); a.rect(120, 119, 70, 1, FL[2]); });
  P('dark-leaves', 'Dark leafy plant, foreground corner', 'front', 'foreground', S, (a) => { a.clip = null; fgLeaves(a, 12, 116, FG); a.rect(0, 128, 44, 7, FG); });
  P('dark-table', 'Dark low table, foreground', 'front', 'foreground', S, (a) => { a.rect(186, 122, 54, 13, FG); a.rect(186, 122, 54, 2, hex('#2a1c3a')); });
  P('dark-cup', 'Dark cup, foreground', 'front', 'foreground', S, (a) => { a.rect(204, 114, 10, 8, FG); a.rect(214, 116, 3, 4, FG); });
  SCENES.push({ id: S, name: 'Rooftop room', w: W, h: H, parts: [
    at('roof-wall'), at('dusk-panel'), at('night-skyline'), at('dusk-stars'), at('pale-moon'), at('aerial-tall'), at('aerial-short'),
    at('far-plane', 0, 0, { path: { step: 4, loop: 48 } }), at('window-frame'), at('light-string'),
    at('roof-floor'), at('pink-couch'), at('cushion-yellow'), at('cushion-blue'), at('telescope'), at('blade-plant'), at('bushy-plant'), at('mauve-rug'),
    at('dark-leaves'), at('dark-table'), at('dark-cup'),
  ] });
}

// ===== the curtain stage =====
{
  const S = 'ra-stage-curtains', WL = C('4a3058 33203e 22142c'), FL = C('d89a60 b87840 8a5428'), FG = hex('#160c18'), CU = C('e0505a b03048 7a1c38');
  const sway = (f) => 120 + [0, 2, 0, -2][(f / 12 | 0) % 4];
  P('stage-wall', 'Dark plum stage wall', 'sky', 'walls', S, (a) => wallOf(a, WL, 92, { ceil: 0 }));
  P('stage-boards', 'Stage boards', 'mid', 'floors', S, (a) => floorOf(a, FL, 92));
  P('stage-beam', 'Spotlight beam, swaying', 'light', 'lights', S, (a, f) => { const sx = sway(f); quad(a, 0, 150, 160, 91, sx - 34, sx + 34, WL[0], true); });
  P('stage-pool', 'Pool of light on the boards, swaying', 'mid', 'lights', S, (a, f) => disc(a, sway(f), 100, 44, 7, hex('#f4c080')));
  const curtain = (x0, dir) => (a) => {
    for (let i = 0; i < 7; i++) { const x = x0 + dir * i * 7 - (dir < 0 ? 6 : 0), h = 96 - i * 2 - (i > 4 ? (i - 4) * 14 : 0); a.rect(x, 0, 7, h, CU[1]); a.rect(x + (dir > 0 ? 0 : 5), 0, 2, h, CU[0]); a.rect(x + (dir > 0 ? 5 : 0), 0, 2, h, CU[2]); }
    const tx = dir > 0 ? 34 : 198; a.rect(tx, 60, 8, 4, hex('#ffd27a')); a.rect(tx, 63, 8, 1, hex('#c08a2a'));
  };
  P('curtain-left', 'Red curtain, left, tied back', 'mid', 'decor', S, curtain(0, 1));
  P('curtain-right', 'Red curtain, right, tied back', 'mid', 'decor', S, curtain(239, -1));
  P('valance', 'Scalloped red valance with tassels', 'mid', 'decor', S, (a) => { a.rect(0, 0, W, 10, CU[1]); a.rect(0, 0, W, 2, CU[0]); for (let x = 0; x < W; x += 20) { disc(a, x + 10, 10, 10, 6, CU[1]); disc(a, x + 10, 14, 6, 2, CU[2]); } a.rect(0, 9, W, 1, CU[2]); for (let x = 0; x < W; x += 20) a.rect(x - 1, 10, 2, 5, hex('#ffd27a')); });
  P('stage-front', 'Dark stage front', 'front', 'foreground', S, (a) => { a.rect(0, 120, W, 15, FG); a.rect(0, 120, W, 2, hex('#3a2230')); });
  P('footlight', 'Footlight, twinkling', 'front', 'lights', S, (a, f) => { disc(a, 14, 120, 6, 5, FG); a.rect(12, 114, 5, 2, (f >> 3) % 3 ? HLT : hex('#c09a50')); });
  SCENES.push({ id: S, name: 'Curtain stage', w: W, h: H, parts: [
    at('stage-wall'), at('stage-boards'), at('stage-beam'), at('stage-pool'), at('curtain-left'), at('curtain-right'), at('valance'),
    at('stage-front'), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => at('footlight', i * 30, 0, { df: (i % 3) * 8 })),
  ] });
}

// ===== the flat colour studio =====
{
  const S = 'ra-studio-flat', WL = C('ffe89a ffd86a f0bc48'), FL = C('f4c050 e8a83a c88a28'), FG = hex('#4a2c1e'), LT = C('8a7a70 64544c 42342e');
  P('yellow-wall', 'Flat yellow studio wall', 'sky', 'walls', S, (a) => a.rect(0, 0, W, H, WL[1]));
  P('wall-light', 'Wedge of light on the wall', 'far', 'lights', S, (a) => quad(a, 0, 0, 90, 91, 0, 30, WL[0]));
  P('yellow-floor', 'Flat amber studio floor', 'mid', 'floors', S, (a) => { a.rect(0, 92, W, 43, FL[1]); a.rect(0, 92, W, 1, FL[0]); a.rect(0, 93, W, 1, FL[2]); });
  P('floor-shadow', 'Soft floor shadow', 'mid', 'floors', S, (a) => { disc(a, 124, 112, 46, 7, FL[2], true); disc(a, 124, 112, 30, 4, FL[2]); });
  P('tape-cross', 'Tape cross on the floor', 'near', 'props', S, (a) => { a.rect(70, 124, 8, 2, WHITE); a.rect(73, 121, 2, 8, WHITE); });
  P('softbox', 'Softbox on a stand with its cable', 'mid', 'lights', S, (a, f) => {
    a.rect(210, 56, 2, 42, LT[1]); a.line(210, 96, 202, 102, LT[1]); a.line(211, 96, 219, 102, LT[1]); a.rect(198, 26, 26, 32, LT[2]); a.rect(196, 28, 22, 28, f % 48 < 40 || f % 4 < 2 ? WHITE : hex('#ffe8a8')); a.rect(196, 28, 22, 1, LT[0]); a.rect(196, 41, 22, 1, hex('#f0dca0')); a.rect(206, 28, 1, 28, hex('#f0dca0'));
    a.line(212, 100, 236, 108, LT[2]); a.line(236, 108, 239, 108, LT[2]);
  });
  P('dust', 'Dust drifting in the light', 'near', 'weather', S, (a, f) => { for (let i = 0; i < 5; i++) { const st = ((f >> 2) + i * 5) % 12; a.put(20 + i * 9 + (st & 1), 14 + i * 11 + st, WHITE); } });
  P('floor-cable', 'Dark cable on the floor', 'front', 'foreground', S, (a) => { for (const [x0, y0, x1, y1] of [[24, 131, 52, 126], [52, 126, 88, 131], [88, 131, 118, 134]]) { a.line(x0, y0, x1, y1, FG); a.line(x0, y0 + 1, x1, y1 + 1, FG); } });
  P('fresnel-lamp', 'Near studio lamp with barn doors', 'front', 'foreground', S, (a, f) => {
    rimmed(a, hex('#a8744a'), (s) => {
      s.rect(6, 16, 26, 28, FG); s.rect(4, 18, 2, 24, FG); s.rect(2, 22, 2, 16, FG); s.rect(32, 13, 4, 34, FG);
      for (let k = 0; k < 3; k++) { s.line(36, 13 + k, 52, 3 + k, FG); s.line(36, 44 + k, 52, 54 + k, FG); }
      s.rect(9, 44, 3, 8, FG); s.rect(26, 44, 3, 8, FG); s.rect(9, 50, 20, 3, FG);
      s.rect(17, 53, 4, 82, FG); s.rect(15, 64, 8, 4, FG); s.rect(15, 108, 8, 4, FG);
      for (let k = 0; k < 2; k++) { s.line(17 + k, 112, 2 + k, 135, FG); s.line(20 + k, 112, 35 + k, 135, FG); }
    });
    a.rect(36, 17, 2, 26, hex('#fff6d0')); for (const x of [10, 14, 18]) a.rect(x, 21, 1, 18, hex('#6e4836'));
    a.put(26, 38, f % 12 < 6 ? hex('#ff5a4a') : hex('#8a3024')); a.rect(25, 22, 2, 2, hex('#7affb0'));
  });
  P('flight-case', 'Flight case, foreground', 'front', 'foreground', S, (a) => { a.rect(176, 116, 64, 19, FG); a.rect(176, 116, 64, 2, hex('#6e4836')); a.rect(204, 124, 10, 4, hex('#6e4836')); a.rect(180, 120, 3, 3, hex('#6e4836')); a.rect(233, 120, 3, 3, hex('#6e4836')); });
  SCENES.push({ id: S, name: 'Flat colour studio', w: W, h: H, parts: [
    at('yellow-wall'), at('wall-light'), at('yellow-floor'), at('floor-shadow'), at('tape-cross'), at('softbox'), at('dust'),
    at('floor-cable'), at('fresnel-lamp'), at('flight-case'),
  ] });
}

// ===== the pedestal under a beam =====
{
  const S = 'ra-pedestal', WL = C('2e5a66 1f4450 14323c'), FL = C('2a4a58 1e3a46 142a34'), FG = hex('#08141a'), ST = C('f0f4e8 c4ccc0 8e9a98');
  P('teal-wall', 'Deep teal gallery wall', 'sky', 'walls', S, (a) => { wallOf(a, WL, 96, { ceil: 0 }); a.rect(0, 92, W, 4, WL[2]); });
  P('teal-floor', 'Deep teal gallery floor', 'mid', 'floors', S, (a) => floorOf(a, FL, 96, 0));
  P('top-beam', 'Beam of light from above', 'light', 'lights', S, (a) => { quad(a, 0, 104, 136, 95, 84, 156, WL[0], true); quad(a, 0, 110, 130, 60, 102, 138, hex('#3e7080')); quad(a, 60, 102, 138, 95, 96, 144, hex('#3e7080')); });
  P('beam-pool', 'Pool of light on the floor', 'mid', 'lights', S, (a) => disc(a, 120, 106, 50, 8, hex('#3a6676')));
  P('stone-pedestal', 'Stone pedestal with its shadow', 'mid', 'furniture', S, (a) => {
    disc(a, 128, 108, 30, 5, FL[2]);
    a.rect(100, 58, 40, 5, ST[1]); a.rect(100, 58, 40, 1, ST[0]); a.rect(136, 59, 4, 4, ST[2]); a.rect(104, 63, 32, 2, ST[2]);
    a.rect(106, 65, 28, 34, ST[1]); a.rect(106, 65, 4, 34, ST[0]); a.rect(128, 65, 6, 34, ST[2]); a.rect(114, 68, 1, 28, ST[2]); a.rect(121, 68, 1, 28, ST[2]);
    a.rect(102, 99, 36, 3, ST[1]); a.rect(102, 99, 36, 1, ST[0]); a.rect(98, 102, 44, 4, ST[1]); a.rect(136, 103, 6, 3, ST[2]); a.rect(98, 105, 44, 1, ST[2]);
  });
  P('glint', 'Glint, twinkling', 'near', 'lights', S, (a, f) => { const g = (f >> 2) % 6; if (g < 3) { a.put(120, 48, WHITE); if (g === 1) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(120 + dx, 48 + dy, HLT); else for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(120 + dx, 48 + dy, HLT); } });
  P('motes', 'Motes rising in the beam', 'near', 'weather', S, (a, f) => { for (let i = 0; i < 6; i++) { const st = ((f >> 2) + i * 2) % 12; a.put(108 + ((i * 5) % 24) + (st & 1), 52 - st * 4 + (i & 1) * 2 + 40 * (i % 2), hex('#c8f0e8')); } });
  P('gallery-post', 'Dark gallery rope post', 'front', 'foreground', S, (a) => { const x = 30; a.rect(x, 96, 4, 39, FG); disc(a, x + 1, 94, 4, 4, FG); a.rect(x - 5, 132, 14, 3, FG); a.put(x, 92, hex('#24404a')); });
  P('rope-left', 'Dark rope end, left', 'front', 'foreground', S, (a) => { a.line(0, 112, 30, 102, FG); a.line(0, 113, 30, 103, FG); });
  P('rope-right', 'Dark rope end, right', 'front', 'foreground', S, (a) => { a.line(212, 102, 239, 112, FG); a.line(212, 103, 239, 113, FG); });
  SCENES.push({ id: S, name: 'Pedestal and beam', w: W, h: H, parts: [
    at('teal-wall'), at('teal-floor'), at('top-beam'), at('beam-pool'), at('stone-pedestal'), at('glint'), at('motes'),
    at('gallery-post'), at('gallery-post', 178), at('rope-left'), at('rope-right'),
  ] });
}

// ===== the shelf wall =====
{
  const S = 'ra-shelf-wall', WL = C('f0c4b0 e4a898 c88878'), FL = C('c09878 a47c60 84604a'), FG = hex('#3c2030'), SH = hex('#cc8e7e'), WD = C('fff4e0 f0dcc0 c4a888');
  P('peach-wall', 'Peach wall with a skirting board', 'sky', 'walls', S, (a) => wallOf(a, WL, 104, { base: WD, ceil: 3 }));
  P('tan-floor', 'Tan floorboards', 'mid', 'floors', S, (a) => floorOf(a, FL, 104));
  P('long-shelf', 'Long cream wall shelf', 'far', 'furniture', S, (a) => shelf(a, 16, 30, 208, WD, SH));
  P('book-row', 'Short row of books', 'near', 'props', S, (a) => books(a, 22, 18, 30, 12, C('e0607a 5a9ad0 f0c060 5ab890'), SH, 6));
  P('flat-book', 'Blue book lying flat', 'near', 'props', S, (a) => { a.rect(54, 26, 14, 4, hex('#5a9ad0')); a.rect(54, 26, 14, 1, hex('#a0d0f0')); });
  P('trailing-plant', 'Trailing plant in a white pot', 'near', 'plants', S, (a) => plant(a, 198, 30, 3, C('ffffff e6e0d4 b8ae98'), C('8ae07a 58b860 3a8a50')));
  P('blob-lamp', 'Pink lamp with rising blobs', 'near', 'lights', S, (a, f) => { a.rect(28, 52, 10, 4, hex('#68708c')); a.rect(28, 52, 10, 1, hex('#a9b2c8')); a.rect(29, 36, 8, 16, hex('#ffb0d0')); a.rect(29, 36, 2, 16, hex('#ffd8e8')); a.rect(30, 33, 6, 3, hex('#68708c')); const bl = (f >> 3) % 6; a.rect(31, 48 - bl * 2, 3, 3, hex('#e0407a')); a.rect(33, 38 + bl * 2, 2, 2, hex('#e0407a')); });
  P('shelf-clock', 'Small round clock on a foot', 'near', 'decor', S, (a, f) => { clock(a, 200, 47, 7, f, [hex('#5a4a5a'), WHITE, hex('#5a4a5a'), hex('#ff5a4a')]); a.rect(196, 54, 9, 2, hex('#5a4a5a')); });
  P('cactus', 'Cactus in a yellow pot', 'near', 'plants', S, (a) => plant(a, 24, 82, 2, C('ffd07a e0a040 a87020'), C('8ae0a0 4aa878 2a7058')));
  P('leaning-picture', 'Small framed picture, leaning', 'near', 'decor', S, (a) => { a.rect(184, 66, 18, 16, WD[0]); a.rect(186, 68, 14, 12, hex('#5a9ad0')); disc(a, 193, 73, 2, 2, hex('#ffd07a')); a.rect(186, 77, 14, 3, hex('#5ab890')); a.rect(200, 67, 2, 15, WD[2]); });
  P('white-mug', 'White mug', 'near', 'props', S, (a) => mug(a, 210, 82, C('ffffff f0e8d8 c8c0b0')));
  P('sofa-back', 'Back of a sofa, foreground', 'front', 'foreground', S, (a) => {
    rimmed(a, hex('#85566c'), (s) => {
      for (const x of [16, 70]) { s.rect(x + 5, 105, 42, 1, FG); s.rect(x + 2, 106, 48, 1, FG); s.rect(x + 1, 107, 50, 1, FG); s.rect(x, 108, 52, 6, FG); }
      s.rect(16, 113, 106, 22, FG);
      for (const x of [2, 122]) { s.rect(x + 3, 114, 8, 1, FG); s.rect(x + 1, 115, 12, 1, FG); s.rect(x, 116, 14, 19, FG); }
    });
    a.rect(68, 113, 2, 22, hex('#2a1422')); a.rect(15, 118, 1, 17, hex('#2a1422')); a.rect(122, 118, 1, 17, hex('#2a1422'));
  });
  P('floor-lamp', 'Dark floor lamp, foreground', 'front', 'foreground', S, (a, f) => { a.rect(214, 84, 3, 51, FG); quad(a, 70, 208, 222, 86, 200, 230, FG); a.rect(200, 86, 31, 1, f % 48 < 46 ? hex('#ffd07a') : hex('#c09a50')); });
  SCENES.push({ id: S, name: 'Shelf wall', w: W, h: H, parts: [
    at('peach-wall'), at('tan-floor'), at('long-shelf'), at('long-shelf', 0, 26), at('long-shelf', 0, 52),
    at('book-row'), at('flat-book'), at('trailing-plant'), at('blob-lamp'), at('shelf-clock'), at('cactus'), at('leaning-picture'), at('white-mug'),
    at('sofa-back'), at('floor-lamp'),
  ] });
}

export const PIECES = PARTS;

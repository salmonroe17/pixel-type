// Six of the rooms in art-rooms-a.js, pulled apart into pieces: the kitchen, the cafe counter, the
// library, the maker garage, the attic and the school hallway.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists, back to front, where
// each piece sits so that stacking them gives the original picture again.
// A room's back wall fills the whole frame; its floor is a full-width strip laid over it. A window
// is two or more pieces: what is seen through it, then the frame, whose panes are real holes.
// Nothing here travels, so placeAt only passes an entry's position on (plus `dt`, a time shift, if
// an entry carries one).
import { Art, hex, hash, ART_FPS, HLT } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const WHITE = hex('#ffffff');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; this.clip = [0, 0, W - 1, H - 1]; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (k && (x < k[0] || y < k[1] || x > k[2] || y > k[3])) return; super.put(x - this.ox, y - this.oy, c, a); }
}
// clear whatever `fn` would have drawn
const erase = (a, fn) => { const b = new Off(a.w, a.h, a.ox, a.oy); fn(b); for (let i = 3; i < b.px.length; i += 4) if (b.px[i]) a.px.fill(0, i - 3, i + 1); };

// ---------- the shared shapes, copied from art-rooms-a.js ----------
const quad = (a, y0, l0, r0, y1, l1, r1, c, dither) => {
  for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0), l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k); for (let x = l; x <= r; x++) if (!dither || ((x + y) & 1)) a.put(x, y, c); }
};
const disc = (a, cx, cy, rx, ry, c, dither) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1 && (!dither || ((cx + x + cy + y) & 1))) a.put(cx + x, cy + y, c); };
const box = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// the room shell, in its two halves. The wall fills the frame so it can stand alone.
function wall(a, wl, o = {}) {
  a.rect(0, 0, W, H, wl[1]);
  if (o.ceil !== 0) a.rect(0, 0, W, o.ceil || 4, wl[2]);
  if (o.base) { a.rect(0, o.fy - 4, W, 4, o.base[1]); a.rect(0, o.fy - 4, W, 1, o.base[0]); }
}
function floorOf(a, fl, fy, planks = 1) {
  a.rect(0, fy, W, H - fy, fl[1]); a.rect(0, fy, W, 1, fl[2]);
  if (planks) {
    for (const d of [7, 17, 30]) a.rect(0, fy + d, W, 1, fl[2]);
    for (const [x, d, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8]]) a.rect(x, fy + d, 1, n, fl[2]);
  }
}
function tiles(a, fy, c1, c2, size = 12) {
  let y = fy, row = 0, h = 5;
  while (y < H) { for (let x = -size; x < W + size; x += size) a.rect(x + (row & 1 ? size / 2 : 0), y, size / 2, h, ((Math.floor(x / size) + row) & 1) ? c1 : c2); y += h; h += 3; row++; }
}
// a window in two halves. view: what is outside, painted on a small canvas the size of the panes.
// frame: the frame with its wall shadow, bars and sill; the panes are cleared.
const view = (a, x, y, w, h, draw) => { const s = new Art(w - 4, h - 4); draw(s, w - 4, h - 4); a.stamp(s, x + 2, y + 2); };
function frame(a, x, y, w, h, [l, m, d], o = {}) {
  if (o.shadow) a.rect(x + 3, y + 3, w, h + 3, o.shadow);
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x, y, 1, h, l); a.rect(x + w - 1, y + 1, 1, h - 1, d);
  erase(a, (b) => b.rect(x + 2, y + 2, w - 4, h - 4, d));
  const cols = o.cols || 2, rows = o.rows || 1;
  for (let i = 1; i < cols; i++) a.rect(x + Math.round(w * i / cols) - 1, y + 2, 2, h - 4, m);
  for (let j = 1; j < rows; j++) a.rect(x + 2, y + Math.round(h * j / rows) - 1, w - 4, 2, m);
  if (o.sill !== 0) { a.rect(x - 2, y + h, w + 4, 2, l); a.rect(x - 2, y + h + 2, w + 4, 1, d); }
}
function bands(s, w, h, list) { let y = 0; list.forEach(([c, k], i) => { const n = i === list.length - 1 ? h - y : Math.round(h * k); s.rect(0, y, w, n, c); y += n; }); }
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
function rain(s, w, h, f, c, n = 14, seed = 5) {
  const st = (f >> 1) % 24;
  for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, seed) * (w + 8)), y0 = Math.floor(hash(i, seed + 2) * 24) * 4; for (let k = 0; k * 96 - 96 < h; k++) { const y = ((y0 + st * 4) % 96) + k * 96 - 96; s.put(x, y, c); s.put(x, y + 1, c); s.put(x - 1, y + 2, c); } }
}
function cloud(s, x, y, w, c, c2) { s.rect(x, y, w, 3, c); s.rect(x + 2, y - 2, w - 6, 2, c); s.rect(x + 5, y - 3, Math.max(2, w - 14), 1, c); if (c2) s.rect(x + 1, y + 2, w - 2, 1, c2); }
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
const INKISH = hex('#1a1226');
function bookcase(a, x, y, w, h, fc, rows, bcols, seed = 1, fill = 1) {
  box(a, x, y, w, h, fc, 2, 2); const ih = Math.floor((h - 4) / rows);
  for (let r = 0; r < rows; r++) { const sy = y + 2 + r * ih; a.rect(x + 2, sy, w - 5, ih - 2, fc[2]); a.rect(x + 2, sy, w - 5, 1, INKISH); if (hash(r, seed) < fill) books(a, x + 3, sy + 2, w - 7, ih - 4, bcols, fc[2], seed + r * 13); }
}
function table(a, x, y, w, h, [l, m, d], legW = 3, inset = 3) {
  a.rect(x + inset, y + 3, legW, h - 3, m); a.rect(x + inset + legW - 1, y + 3, 1, h - 3, d);
  a.rect(x + w - inset - legW, y + 3, legW, h - 3, m); a.rect(x + w - inset - 1, y + 3, 1, h - 3, d);
  a.rect(x, y, w, 3, m); a.rect(x, y, w, 1, l); a.rect(x, y + 3, w, 1, d);
}
// a bushy potted plant standing on y
function plant(a, x, y, pot, [l, m, d]) {
  disc(a, x + 4, y - 14, 6, 5, m); disc(a, x + 1, y - 11, 4, 3, m); disc(a, x + 8, y - 11, 4, 3, d); disc(a, x + 3, y - 16, 3, 2, l); a.rect(x + 4, y - 9, 1, 3, d);
  box(a, x, y - 7, 9, 7, pot, 2, 1); a.rect(x - 1, y - 8, 11, 2, pot[0]); a.rect(x + 8, y - 8, 2, 2, pot[1]);
}
function clock(a, cx, cy, r, f, [rim, face, hand, tick], sh) {
  if (sh) disc(a, cx + 2, cy + 2, r, r, sh);
  disc(a, cx, cy, r, r, rim); disc(a, cx, cy, r - 1, r - 1, face);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) a.put(cx + dx * (r - 2), cy + dy * (r - 2), rim);
  a.line(cx, cy, cx + 2, cy - 1, hand); a.line(cx, cy, cx, cy - r + 3, hand);
  const k = Math.floor(f / 6) % 8, D = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][k], n = r - 3;
  a.line(cx, cy, cx + D[0] * (D[0] && D[1] ? n - 1 : n), cy + D[1] * (D[0] && D[1] ? n - 1 : n), tick);
}
function steam(a, x, y, f, c1, c2, n = 2) { const ph = (f >> 2) % 3; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) a.put(x + i * 3 + ((k + ph + i) % 2), y - k * 2 - ph, k > 1 ? c2 : c1); }
function mug(a, x, y, [l, m, d], f, s1, s2) { a.rect(x, y - 5, 5, 5, m); a.rect(x, y - 5, 5, 1, l); a.rect(x + 4, y - 4, 1, 4, d); a.rect(x + 5, y - 4, 1, 1, m); a.put(x + 6, y - 3, m); a.rect(x + 5, y - 2, 1, 1, d); if (s1) steam(a, x + 1, y - 7, f, s1, s2); }
// a foreground shape painted on its own layer, then given a lighter rim along its top and left edges
function rimmed(a, rim, draw) {
  const s = new Art(W, H); draw(s); a.stamp(s, 0, 0);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (s.has(x, y) && (!s.has(x, y - 1) || !s.has(x - 1, y))) a.put(x, y, rim);
}
function curve(a, [x0, y0], [x1, y1], [x2, y2], th, c) { for (let i = 0; i <= 40; i++) { const k = i / 40, u = 1 - k; a.rect(Math.round(u * u * x0 + 2 * u * k * x1 + k * k * x2), Math.round(u * u * y0 + 2 * u * k * y1 + k * k * y2), 2, th, c); } }
function pendant(a, x, len, [l, m, d], glow) { a.rect(x, 0, 1, len, d); quad(a, len, x - 2, x + 2, len + 6, x - 7, x + 7, m); quad(a, len, x - 2, x - 1, len + 6, x - 7, x - 4, l); a.rect(x - 7, len + 7, 15, 1, glow); a.rect(x - 2, len + 8, 5, 1, glow); }

// ---------- the list ----------
// Each piece's box in its scene: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'kitchen-wall': [0, 0, 240, 135], 'kitchen-floor': [0, 100, 240, 35], 'wall-tiles': [0, 50, 240, 22], 'wall-cupboard-wide': [6, 10, 55, 33], 'wall-cupboard': [150, 10, 49, 33], 'kitchen-view': [76, 14, 54, 30], 'window-cloud': [100, 21, 20, 6], 'pink-curtains': [76, 14, 54, 30], 'kitchen-window': [72, 12, 63, 40], 'kitchen-clock': [207, 15, 21, 21], 'counter-run': [0, 72, 198, 30], 'sink-tap': [96, 62, 8, 10], 'pot-plant': [111, 53, 16, 19], 'stove': [152, 72, 40, 28], 'cooking-pot': [154, 50, 26, 22], 'fridge': [200, 40, 40, 64], 'table-edge': [0, 122, 150, 13], 'dark-banana': [62, 89, 28, 21], 'dark-orange': [60, 95, 15, 15], 'dark-apple': [48, 95, 13, 16], 'dark-bowl': [36, 109, 50, 13], 'cafe-wall': [0, 0, 240, 135], 'cafe-floor': [0, 98, 240, 37], 'rainy-city-view': [12, 20, 60, 48], 'window-rain': [12, 20, 43, 47], 'cafe-window': [8, 18, 69, 58], 'pendant-lamp': [89, 0, 15, 27], 'pendant-lamp-flicker': [89, 0, 15, 27], 'menu-board': [146, 12, 43, 29], 'cafe-counter': [140, 68, 100, 34], 'coffee-machine': [196, 46, 32, 22], 'cake-case': [148, 52, 38, 16], 'cup-stack': [232, 56, 6, 12], 'cafe-table': [38, 80, 46, 23], 'coffee-mug': [52, 65, 7, 15], 'pink-stool': [92, 88, 14, 14], 'near-table': [0, 120, 118, 15], 'dark-laptop': [44, 98, 56, 22], 'dark-cup': [16, 110, 16, 10], 'library-wall': [0, 0, 240, 135], 'library-floor': [0, 100, 240, 35], 'light-shaft': [104, 18, 93, 82], 'arched-glass': [104, 14, 29, 56], 'arched-window': [100, 12, 38, 62], 'bookcase-full': [4, 10, 87, 92], 'bookcase-gap': [154, 10, 82, 92], 'ladder': [62, 22, 26, 79], 'pendulum-clock': [140, 32, 11, 33], 'reading-table': [106, 84, 58, 19], 'open-book': [116, 81, 14, 3], 'green-lamp': [139, 70, 14, 14], 'chair-back': [20, 106, 30, 29], 'book-pile': [188, 107, 38, 27], 'library-dust': [114, 40, 26, 42], 'garage-wall': [0, 0, 240, 135], 'garage-floor': [0, 98, 240, 37], 'hanging-bulb': [114, 0, 13, 30], 'pegboard': [20, 18, 97, 47], 'hammer': [30, 24, 12, 23], 'spanner': [48, 22, 7, 26], 'hand-saw': [62, 24, 29, 18], 'screwdriver-red': [95, 24, 4, 22], 'screwdriver-blue': [101, 24, 4, 22], 'spirit-level': [62, 50, 24, 6], 'wall-shelf': [170, 28, 63, 6], 'tin-red': [174, 18, 9, 10], 'tin-blue': [186, 18, 9, 10], 'tin-yellow': [198, 18, 9, 10], 'tin-green-short': [216, 20, 9, 8], 'tin-green': [178, 42, 9, 10], 'tin-red-short': [192, 44, 9, 8], 'tin-grey': [210, 42, 9, 10], 'workbench': [28, 76, 156, 26], 'bench-vice': [36, 64, 20, 12], 'printer-3d': [108, 42, 44, 34], 'plan-sheet': [70, 72, 18, 4], 'roller-door': [194, 60, 46, 38], 'dark-toolbox': [8, 106, 56, 29], 'dark-trestle': [180, 116, 60, 19], 'attic-wall': [0, 0, 240, 135], 'attic-floor': [0, 100, 240, 35], 'attic-light': [108, 34, 107, 79], 'round-glass': [108, 24, 25, 25], 'round-window': [105, 21, 31, 31], 'roof-slope-left': [0, 0, 101, 63], 'roof-slope-right': [140, 0, 100, 63], 'cobweb': [50, 18, 21, 17], 'box-large': [8, 72, 36, 32], 'box-labelled': [44, 80, 46, 24], 'box-open': [12, 46, 33, 26], 'mouse': [23, 45, 8, 7], 'trunk': [154, 78, 60, 26], 'sheeted-lamp': [210, 56, 23, 44], 'dark-crates': [0, 100, 50, 35], 'rolled-rug': [192, 118, 48, 17], 'attic-dust': [120, 44, 58, 52], 'hall-wall': [0, 0, 240, 135], 'light-tube': [30, 2, 50, 5], 'light-tube-flicker': [30, 2, 50, 5], 'hall-floor': [0, 100, 240, 35], 'floor-shine': [0, 103, 150, 4], 'wall-stripe': [0, 26, 240, 4], 'locker': [4, 40, 18, 60], 'locker-end-left': [0, 40, 4, 60], 'locker-end-right': [148, 40, 4, 60], 'locker-open': [76, 40, 23, 60], 'locker-note': [114, 54, 8, 9], 'double-doors': [166, 32, 62, 70], 'exit-sign': [184, 20, 22, 9], 'school-bell': [156, 14, 10, 9], 'dark-bin': [6, 106, 37, 29], 'wet-floor-sign': [204, 106, 25, 29] };

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'ph-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
// a scene entry: the piece where it was drawn, or moved by (dx, dy)
const at = (id, dx = 0, dy = 0) => { const b = BOX[id] || FULL; return { part: 'ph-' + id, x: b[0] + dx, y: b[1] + dy }; };
// where an entry's piece sits at time t, and the time to draw it at
export const placeAt = (e, t) => ({ x: e.x, y: e.y, t: t + (e.dt || 0), hidden: false });

export const SCENES = [];

// ================= kitchen =================
{
  const R = 'ra-kitchen', WL = C('f4fbe8 e0f0d0 bcd4ac'), FL = C('f0dcc0 dcc4a0 b89c78'), FG = hex('#4a3428'), SH = hex('#c4dab4'), CB = C('ffffff f0ece0 c8c0ac'), CT = C('f0b078 d08a50 a06434'), PK = C('ff9a8a e0607a a83a58'), RK = hex('#a07c5e');
  const WN = [74, 12, 58, 34];
  P('kitchen-wall', 'Kitchen wall, pale green', 'sky', 'walls', R, (a) => wall(a, WL, { ceil: 3 }));
  P('kitchen-floor', 'Kitchen floor, cream checker', 'mid', 'floors', R, (a) => { floorOf(a, FL, 100, 0); tiles(a, 101, hex('#e8d4b4'), hex('#f4e6cc'), 24); a.rect(0, 100, W, 1, hex('#b89c78')); });
  P('wall-tiles', 'Band of wall tiles, a few in colour', 'far', 'walls', R, (a) => { a.rect(0, 50, W, 22, hex('#f8fcf0')); for (let x = 0; x < W; x += 11) a.rect(x, 50, 1, 22, SH); a.rect(0, 60, W, 1, SH); for (const [i, j, c] of [[3, 0, '8ad0c0'], [9, 1, 'ffd07a'], [14, 0, '8ad0c0'], [19, 1, 'ff9a8a']]) a.rect(i * 11 + 1, 50 + j * 11, 10, 10, hex('#' + c)); });
  const cup = (x, w) => (a) => { a.rect(x + 3, 13, w, 30, SH); box(a, x, 10, w, 30, CB, 2, 2); a.rect(x + (w >> 1), 12, 1, 26, CB[2]); a.rect(x + (w >> 1) - 4, 30, 2, 5, CT[1]); a.rect(x + (w >> 1) + 3, 30, 2, 5, CT[1]); };
  P('wall-cupboard-wide', 'White wall cupboard, wide', 'far', 'furniture', R, cup(6, 52));
  P('wall-cupboard', 'White wall cupboard', 'far', 'furniture', R, cup(150, 46));
  P('kitchen-view', 'Window view, blue sky over a green hill', 'sky', 'skies', R, (a) => view(a, ...WN, (s, w, h) => { bands(s, w, h, [[hex('#8fd0f2'), 0.55], [hex('#b5e3f8'), 0.45]]); disc(s, 40, h + 2, 22, 10, hex('#7ac870')); }));
  P('window-cloud', 'Small white cloud, drifting a little', 'sky', 'clouds', R, (a, f) => view(a, ...WN, (s) => cloud(s, 24 + [0, 1, 2, 1][(f / 12 | 0) % 4], 10, 18, WHITE)));
  P('pink-curtains', 'Pink curtains, a pair', 'far', 'decor', R, (a) => view(a, ...WN, (s, w, h) => { s.rect(0, 0, 8, h, hex('#ff9a8a')); s.rect(6, 0, 2, h, hex('#e0607a')); s.rect(w - 8, 0, 8, h, hex('#ff9a8a')); s.rect(w - 8, 0, 2, h, hex('#ffc0b0')); }));
  P('kitchen-window', 'White window frame with a sill', 'far', 'windows', R, (a) => frame(a, ...WN, CB, { cols: 2, shadow: SH }));
  P('kitchen-clock', 'Pink wall clock, ticking', 'far', 'decor', R, (a, f) => clock(a, 216, 24, 9, f, [hex('#e0607a'), WHITE, hex('#5a4a5a'), hex('#e0607a')], SH));
  P('counter-run', 'Kitchen counter with cupboards', 'mid', 'furniture', R, (a) => {
    a.rect(0, 76, 196, 26, CB[1]); a.rect(0, 98, 196, 2, CB[2]); for (const x of [36, 74, 112, 150]) { a.rect(x, 78, 1, 20, CB[2]); a.rect(x - 8, 82, 5, 2, CT[1]); }
    a.rect(0, 72, 198, 4, CT[0]); a.rect(0, 72, 198, 1, hex('#ffd0a0')); a.rect(0, 76, 198, 1, CT[2]);
  });
  P('sink-tap', 'Sink tap, dripping', 'near', 'props', R, (a, f) => { a.rect(96, 62, 2, 10, hex('#a9b2c8')); a.rect(96, 62, 8, 2, hex('#a9b2c8')); a.rect(102, 64, 2, 2, hex('#68708c')); if ((f >> 2) % 6 === 0) a.put(103, 68, hex('#8fd0f2')); });
  P('pot-plant', 'Bushy plant in a pink pot', 'near', 'plants', R, (a) => plant(a, 114, 72, PK, C('a0e870 60b858 3a8a50')));
  P('stove', 'Stove with a glowing oven', 'mid', 'furniture', R, (a, f) => { box(a, 152, 72, 40, 28, C('8a94a8 687088 4a5068'), 2, 2); a.rect(152, 72, 40, 3, hex('#3a3e54')); a.rect(158, 80, 28, 14, hex('#3a3e54')); a.rect(160, 82, 24, 10, f % 8 < 6 ? hex('#ffb84a') : hex('#ff9a3a')); a.rect(158, 77, 28, 1, hex('#c8d0e0')); });
  P('cooking-pot', 'Pink cooking pot, steaming', 'near', 'props', R, (a, f) => { box(a, 158, 62, 18, 10, PK, 2, 1); a.rect(156, 61, 22, 2, hex('#ffc0b0')); a.rect(154, 65, 2, 2, hex('#a83a58')); a.rect(178, 65, 2, 2, hex('#a83a58')); steam(a, 162, 58, f, WHITE, hex('#e0f0d0'), 3); });
  P('fridge', 'Fridge with magnets and a note', 'mid', 'furniture', R, (a) => { a.rect(204, 44, 36, 60, SH); box(a, 200, 40, 40, 60, C('d8f0f0 b0d8dc 80b0b8'), 2, 2); a.rect(200, 60, 38, 1, hex('#80b0b8')); a.rect(204, 48, 2, 8, hex('#68708c')); a.rect(204, 66, 2, 12, hex('#68708c')); a.rect(216, 46, 4, 4, hex('#ffd07a')); a.rect(224, 50, 3, 3, hex('#e0607a')); a.rect(214, 66, 10, 8, WHITE); a.put(219, 66, hex('#e0607a')); });
  P('table-edge', 'Dark table edge, kitchen', 'front', 'foreground', R, (a) => { a.rect(0, 122, 150, 13, FG); a.rect(0, 122, 150, 2, hex('#6a4c3c')); });
  P('dark-banana', 'Dark banana', 'front', 'foreground', R, (a) => rimmed(a, RK, (s) => { curve(s, [62, 106], [80, 108], [88, 92], 4, FG); s.rect(88, 89, 2, 4, FG); }));
  P('dark-orange', 'Dark orange', 'front', 'foreground', R, (a) => rimmed(a, RK, (s) => { disc(s, 67, 102, 7, 7, FG); }));
  P('dark-apple', 'Dark apple with a leaf', 'front', 'foreground', R, (a) => rimmed(a, RK, (s) => { disc(s, 54, 104, 6, 6, FG); s.rect(54, 95, 1, 4, FG); s.rect(55, 95, 4, 2, FG); }));
  P('dark-bowl', 'Dark fruit bowl, empty', 'front', 'foreground', R, (a) => rimmed(a, RK, (s) => { s.rect(36, 109, 50, 2, FG); quad(s, 111, 38, 83, 118, 48, 73, FG); s.rect(52, 119, 18, 3, FG); }));
  SCENES.push({ id: R, name: 'Kitchen', w: W, h: H, parts: [
    at('kitchen-wall'), at('kitchen-floor'), at('wall-tiles'), at('wall-cupboard-wide'), at('wall-cupboard'),
    at('kitchen-view'), at('window-cloud'), at('pink-curtains'), at('kitchen-window'), at('kitchen-clock'),
    at('counter-run'), at('sink-tap'), at('pot-plant'), at('stove'), at('cooking-pot'), at('fridge'),
    at('table-edge'), at('dark-banana'), at('dark-orange'), at('dark-apple'), at('dark-bowl'),
  ] });
}

// ================= cafe counter =================
{
  const R = 'ra-cafe', WL = C('6ab0a4 4a9088 326e6c'), FL = C('d8a878 b8865a 90623e'), FG = hex('#1e2a30'), SH = hex('#3a7a74'), WD = C('f0c088 d09858 a06c38'), MC = C('e8ecf4 b0b8c8 78809a');
  const WN = [10, 18, 64, 52];
  P('cafe-wall', 'Cafe wall, teal with a wooden skirting', 'sky', 'walls', R, (a) => wall(a, WL, { ceil: 3, base: WD, fy: 98 }));
  P('cafe-floor', 'Cafe floor, warm planks', 'mid', 'floors', R, (a) => floorOf(a, FL, 98));
  P('rainy-city-view', 'Window view, grey city street', 'sky', 'skies', R, (a) => view(a, ...WN, (s, w, h) => { bands(s, w, h, [[hex('#8aa8c0'), 0.5], [hex('#a8c4d4'), 0.5]]); skyline(s, w, h, 26, 0, C('7a98b4 98b4cc ffe8a0 6a88a8'), 9, 10); s.rect(0, h - 6, w, 6, hex('#5a7890')); }));
  P('window-rain', 'Rain on a window, falling', 'sky', 'weather', R, (a, f) => view(a, ...WN, (s, w, h) => rain(s, w, h, f, hex('#e0f0f8'), 12)));
  P('cafe-window', 'Wooden window frame, large', 'far', 'windows', R, (a) => frame(a, ...WN, WD, { cols: 2, shadow: SH }));
  const lamp = (flick) => (a, f) => pendant(a, 96, 18, C('ffd0a0 ff9a6a c0603a'), !flick || f % 48 < 42 || f % 4 < 2 ? HLT : hex('#c8b070'));
  P('pendant-lamp', 'Hanging lamp, orange shade', 'far', 'lights', R, lamp(0));
  P('pendant-lamp-flicker', 'Hanging lamp, orange shade, flickering', 'far', 'lights', R, lamp(1));
  P('menu-board', 'Chalk menu board', 'far', 'decor', R, (a) => { const x = 146, w = 40; a.rect(x + 3, 15, w, 26, SH); a.rect(x, 12, w, 26, WD[1]); a.rect(x + 2, 14, w - 4, 22, hex('#26343a')); a.rect(x + 5, 17, 14, 2, hex('#ffd07a')); for (let i = 0; i < 4; i++) { a.rect(x + 5, 22 + i * 3, [18, 14, 20, 12][i], 1, hex('#c8d8d8')); a.rect(x + w - 10, 22 + i * 3, 4, 1, hex('#ff9a6a')); } });
  P('cafe-counter', 'Cafe counter, wood with a pale top', 'mid', 'furniture', R, (a) => { a.rect(146, 84, 94, 18, SH); box(a, 142, 72, 98, 28, WD, 0, 2); a.rect(140, 68, 100, 4, hex('#fff4e0')); a.rect(140, 71, 100, 1, hex('#c8b898')); for (let x = 150; x < 240; x += 14) a.rect(x, 74, 1, 24, WD[2]); });
  P('coffee-machine', 'Coffee machine, steaming', 'near', 'props', R, (a, f) => { box(a, 196, 46, 32, 22, MC, 3, 2); a.rect(196, 46, 32, 4, hex('#e0607a')); a.rect(200, 54, 8, 5, hex('#2a3448')); a.put(202, 56, f % 12 < 6 ? hex('#7affb0') : hex('#3a8a60')); a.rect(212, 58, 3, 5, MC[2]); a.rect(220, 58, 3, 5, MC[2]); a.rect(210, 63, 6, 5, WHITE); a.rect(215, 64, 1, 4, hex('#c8c0b0')); steam(a, 211, 60, f, WHITE, hex('#a8d4cc')); });
  P('cake-case', 'Glass case of cakes', 'near', 'props', R, (a) => { a.rect(148, 52, 38, 16, hex('#c4ece4')); a.rect(148, 52, 38, 1, WHITE); a.rect(184, 53, 2, 15, hex('#8ac4bc')); a.rect(148, 60, 36, 1, hex('#8ac4bc')); for (const [x, y, c] of [[152, 56, 'ff9a8a'], [162, 56, 'ffd07a'], [172, 56, 'c08060'], [154, 64, 'c08060'], [166, 64, 'ff9a8a']]) { a.rect(x, y, 7, 4, hex('#' + c)); a.rect(x, y, 7, 1, hex('#fff4e0')); } });
  P('cup-stack', 'Stack of white cups', 'near', 'props', R, (a) => { for (let i = 0; i < 3; i++) { a.rect(232, 56 + i * 4, 6, 4, WHITE); a.rect(232, 59 + i * 4, 6, 1, hex('#c8c0b0')); } });
  P('cafe-table', 'Small round-foot cafe table', 'mid', 'furniture', R, (a) => { a.rect(40, 100, 44, 3, FL[2]); a.rect(56, 84, 3, 18, WD[2]); a.rect(48, 100, 19, 2, WD[2]); a.rect(38, 80, 40, 4, WD[1]); a.rect(38, 80, 40, 1, WD[0]); a.rect(38, 83, 40, 1, WD[2]); });
  P('coffee-mug', 'White mug of coffee, steaming', 'near', 'props', R, (a, f) => mug(a, 52, 80, C('ffffff f0e8d8 c8c0b0'), f, WHITE, hex('#a8d4cc')));
  P('pink-stool', 'Stool with a pink seat', 'mid', 'furniture', R, (a) => { a.rect(92, 88, 14, 3, hex('#e0607a')); a.rect(92, 88, 14, 1, hex('#ff9a8a')); a.rect(94, 91, 2, 11, WD[2]); a.rect(102, 91, 2, 11, WD[2]); });
  P('near-table', 'Dark table edge, cafe', 'front', 'foreground', R, (a) => { a.rect(0, 120, 118, 15, FG); a.rect(0, 120, 118, 2, hex('#34464e')); });
  P('dark-laptop', 'Dark open laptop, seen from behind', 'front', 'foreground', R, (a) => { quad(a, 98, 56, 92, 119, 50, 88, FG); a.rect(44, 118, 56, 2, FG); a.rect(60, 102, 26, 12, hex('#34464e')); });
  P('dark-cup', 'Dark cup', 'front', 'foreground', R, (a) => { a.rect(16, 110, 12, 10, FG); a.rect(28, 112, 4, 5, FG); });
  SCENES.push({ id: R, name: 'Cafe counter', w: W, h: H, parts: [
    at('cafe-wall'), at('cafe-floor'), at('rainy-city-view'), at('window-rain'), at('cafe-window'),
    at('pendant-lamp'), at('pendant-lamp-flicker', 30, 0), at('menu-board'), at('menu-board', 44, 0),
    at('cafe-counter'), at('coffee-machine'), at('cake-case'), at('cup-stack'), at('cafe-table'), at('coffee-mug'), at('pink-stool'),
    at('near-table'), at('dark-laptop'), at('dark-cup'),
  ] });
}

// ================= library =================
{
  const R = 'ra-library', WL = C('d8b890 c09c74 9c7a58'), FL = C('a06848 80503a 5e382c'), FG = hex('#2c1820'), SH = hex('#a4805c'), BC = C('b07848 8a5630 603a22'), BK = C('c0504a 4a7aa8 d8a848 5a9a70 8a5a98 e0d0b0'), CR = hex('#f0e0c0');
  const glass = (a, c1, c2) => { disc(a, 118, 26, 14, 12, c1); a.rect(104, 26, 29, 44, c1); a.rect(104, 52, 29, 18, c2); };
  P('library-wall', 'Library wall, warm tan', 'sky', 'walls', R, (a) => wall(a, WL, { ceil: 4 }));
  P('library-floor', 'Library floor, dark planks', 'mid', 'floors', R, (a) => floorOf(a, FL, 100));
  P('light-shaft', 'Shaft of window light, dithered', 'far', 'lights', R, (a) => quad(a, 18, 104, 136, 99, 128, 196, hex('#e8cca0'), true));
  P('arched-glass', 'Arched window glass, pale blue', 'sky', 'windows', R, (a) => glass(a, hex('#bfe4f0'), hex('#dff2f4')));
  P('arched-window', 'Tall arched window frame', 'far', 'windows', R, (a) => {
    a.rect(104, 14, 34, 60, SH); disc(a, 118, 26, 16, 14, CR); a.rect(102, 26, 33, 46, CR); erase(a, (b) => glass(b, CR, CR));
    a.rect(118, 13, 2, 58, CR); a.rect(104, 40, 29, 2, CR); a.rect(100, 70, 38, 3, CR); a.rect(100, 73, 38, 1, SH);
  });
  P('bookcase-full', 'Tall bookcase, full', 'mid', 'furniture', R, (a) => { bookcase(a, 4, 10, 84, 92, BC, 5, BK, 3); a.rect(88, 12, 3, 90, SH); });
  P('bookcase-gap', 'Tall bookcase, one empty shelf', 'mid', 'furniture', R, (a) => bookcase(a, 154, 10, 82, 92, BC, 5, BK, 21, 0.85));
  P('ladder', 'Leaning wooden ladder', 'mid', 'structures', R, (a) => { a.line(62, 100, 74, 22, hex('#e0b070')); a.line(63, 100, 75, 22, hex('#e0b070')); a.line(76, 100, 86, 22, hex('#b08040')); a.line(77, 100, 87, 22, hex('#b08040')); for (let i = 0; i < 6; i++) { const y = 92 - i * 12, x = Math.round(62 + (100 - y) * 12 / 78); a.rect(x + 1, y, 14, 2, hex('#e0b070')); a.rect(x + 1, y + 1, 14, 1, hex('#b08040')); } });
  P('pendulum-clock', 'Pendulum wall clock, swinging', 'far', 'decor', R, (a, f) => { const pd = [-2, 0, 2, 0][(f / 6 | 0) % 4]; a.rect(143, 35, 8, 30, SH); box(a, 140, 32, 8, 30, BC, 1, 1); disc(a, 144, 37, 3, 3, hex('#f4ead0')); a.put(144, 37, FG); a.put(144, 35, FG); a.rect(142, 44, 4, 15, hex('#3a2418')); a.line(144, 44, 144 + pd, 54, hex('#e0b040')); a.rect(143 + pd, 54, 2, 2, hex('#ffd860')); });
  P('reading-table', 'Reading table', 'mid', 'furniture', R, (a) => { a.rect(112, 100, 52, 3, FL[2]); table(a, 106, 84, 52, 16, BC, 3, 4); });
  P('open-book', 'Open book', 'near', 'props', R, (a) => { a.rect(116, 81, 14, 3, hex('#f4ead0')); a.rect(122, 81, 1, 3, SH); a.rect(116, 83, 14, 1, hex('#c8b890')); });
  P('green-lamp', 'Green reading lamp, lit', 'near', 'lights', R, (a, f) => { a.rect(142, 82, 8, 2, hex('#b08040')); a.rect(145, 74, 2, 8, hex('#b08040')); a.rect(139, 70, 14, 4, f % 48 < 46 ? hex('#5ac890') : hex('#4aa878')); a.rect(139, 70, 14, 1, hex('#a0f0c0')); a.rect(141, 74, 10, 1, HLT); });
  P('chair-back', 'Dark chair back', 'front', 'foreground', R, (a) => { const x = 20; a.rect(x, 108, 30, 27, FG); a.rect(x + 2, 106, 26, 2, FG); a.rect(x + 6, 112, 18, 2, hex('#4a2c34')); a.rect(x + 6, 118, 18, 2, hex('#4a2c34')); });
  P('book-pile', 'Dark pile of books', 'front', 'foreground', R, (a) => { for (const [x, y, w] of [[190, 127, 36], [194, 120, 30], [188, 113, 34], [196, 107, 24]]) { a.rect(x, y, w, 7, FG); a.rect(x, y, w, 1, hex('#4a2c34')); } });
  P('library-dust', 'Dust motes in the light, falling', 'light', 'weather', R, (a, f) => { for (let i = 0; i < 4; i++) { const st = ((f >> 2) + i * 5) % 12; a.put(114 + i * 8 + (st & 1), 40 + i * 10 + st, hex('#fff4d0')); } });
  SCENES.push({ id: R, name: 'Library', w: W, h: H, parts: [
    at('library-wall'), at('library-floor'), at('light-shaft'), at('arched-glass'), at('arched-window'),
    at('bookcase-full'), at('bookcase-gap'), at('ladder'), at('pendulum-clock'), at('reading-table'), at('open-book'), at('green-lamp'),
    at('chair-back'), at('chair-back', 44, 0), at('book-pile'), at('library-dust'),
  ] });
}

// ================= maker garage =================
{
  const R = 'ra-workshop', WL = C('b8c4d0 98a6b6 76869a'), FL = C('8a8e98 72767e 585c66'), FG = hex('#1e222e'), SH = hex('#7e8ea0'), WD = C('e8b878 c89050 98683a'), PR = C('5a6278 3e4458 262a3a'), X = WHITE;
  P('garage-wall', 'Garage wall, cool grey', 'sky', 'walls', R, (a) => wall(a, WL, { ceil: 4 }));
  P('garage-floor', 'Concrete floor with seams', 'mid', 'floors', R, (a) => { floorOf(a, FL, 98, 0); a.rect(0, 108, W, 1, FL[2]); a.rect(60, 98, 1, 10, FL[2]); a.rect(150, 109, 1, 26, FL[2]); });
  P('hanging-bulb', 'Bare bulb on a cord, swinging', 'far', 'lights', R, (a, f) => { const sw = [-3, 0, 3, 0][(f / 6 | 0) % 4]; a.line(120, 0, 120 + sw, 20, hex('#3a4250')); a.rect(118 + sw, 20, 5, 3, hex('#3a4250')); disc(a, 120 + sw, 26, 3, 3, HLT); a.put(120 + sw, 26, WHITE); });
  P('pegboard', 'Pegboard, empty', 'far', 'decor', R, (a) => { a.rect(23, 21, 94, 44, SH); a.rect(20, 18, 94, 44, hex('#e8d8b8')); a.rect(20, 18, 94, 1, hex('#fff0d0')); a.rect(112, 19, 2, 43, hex('#c0ae8c')); for (let y = 23; y < 60; y += 6) for (let x = 25; x < 110; x += 6) a.put(x, y, hex('#c0ae8c')); });
  P('hammer', 'Hammer', 'far', 'props', R, (a) => { a.rect(30, 24, 12, 5, hex('#68708c')); a.rect(34, 29, 3, 18, WD[1]); a.rect(36, 29, 1, 18, WD[2]); });
  P('spanner', 'Spanner', 'far', 'props', R, (a) => { a.rect(50, 24, 3, 22, hex('#a9b2c8')); a.rect(48, 22, 7, 4, hex('#a9b2c8')); a.rect(48, 44, 7, 4, hex('#a9b2c8')); erase(a, (b) => { b.rect(50, 22, 3, 2, X); b.rect(50, 46, 3, 2, X); }); });
  P('hand-saw', 'Hand saw, pink handle', 'far', 'props', R, (a) => { quad(a, 24, 64, 90, 34, 64, 84, hex('#c8d0e0')); a.rect(62, 30, 8, 12, hex('#e0607a')); erase(a, (b) => b.rect(64, 33, 4, 6, X)); for (let x = 72; x < 88; x += 3) a.put(x, 34, hex('#8a94a8')); });
  P('screwdriver-red', 'Screwdriver, red handle', 'far', 'props', R, (a) => { a.rect(96, 24, 2, 14, hex('#ffd07a')); a.rect(95, 38, 4, 8, hex('#e0607a')); });
  P('screwdriver-blue', 'Screwdriver, blue handle', 'far', 'props', R, (a) => { a.rect(102, 24, 2, 12, hex('#a9b2c8')); a.rect(101, 36, 4, 10, hex('#4a8ad0')); });
  P('spirit-level', 'Spirit level, yellow', 'far', 'props', R, (a) => { a.rect(62, 50, 24, 6, hex('#ffd07a')); a.rect(62, 50, 24, 1, HLT); a.rect(66, 52, 8, 2, hex('#5a4a3a')); });
  P('wall-shelf', 'Wooden wall shelf', 'far', 'furniture', R, (a) => shelf(a, 170, 28, 60, WD, SH));
  const tin = (x, y, c) => (a) => { const h = 28 - y + (y > 30 ? 24 : 0); a.rect(x, y, 9, h, hex('#' + c)); a.rect(x, y, 9, 2, hex('#e6ebf5')); a.rect(x + 7, y + 2, 2, h - 2, hex('#585c66')); };
  const TINS = [['tin-red', 'Paint tin, red', 174, 18, 'e0607a'], ['tin-blue', 'Paint tin, blue', 186, 18, '4a8ad0'], ['tin-yellow', 'Paint tin, yellow', 198, 18, 'ffd07a'], ['tin-green-short', 'Paint tin, green, short', 216, 20, '5ab890'], ['tin-green', 'Paint tin, green', 178, 42, '5ab890'], ['tin-red-short', 'Paint tin, red, short', 192, 44, 'e0607a'], ['tin-grey', 'Paint tin, grey', 210, 42, 'a9b2c8']];
  for (const [id, name, x, y, c] of TINS) P(id, name, 'far', 'props', R, tin(x, y, c));
  P('workbench', 'Long wooden workbench', 'mid', 'furniture', R, (a) => { a.rect(34, 84, 150, 18, SH); table(a, 28, 76, 150, 24, WD, 4, 4); a.rect(40, 86, 126, 3, WD[2]); });
  P('bench-vice', 'Blue bench vice', 'near', 'props', R, (a) => { a.rect(40, 68, 12, 8, hex('#4a8ad0')); a.rect(40, 68, 12, 1, hex('#8ac0f0')); a.rect(36, 64, 6, 6, hex('#68708c')); a.rect(50, 64, 6, 6, hex('#68708c')); a.rect(42, 66, 8, 1, hex('#a9b2c8')); });
  P('printer-3d', '3D printer, printing a green block', 'near', 'props', R, (a, f) => {
    const hd = [0, 5, 10, 16, 10, 5][(f >> 2) % 6], lay = Math.floor((f % 48) / 8);
    a.rect(110, 42, 3, 34, PR[1]); a.rect(147, 42, 3, 34, PR[1]); a.rect(110, 42, 40, 3, PR[0]); a.rect(108, 73, 44, 3, PR[1]); a.rect(108, 75, 44, 1, PR[2]); a.rect(113, 52, 34, 2, PR[2]);
    a.rect(118 + hd, 50, 6, 6, hex('#ff8a4a')); a.put(120 + hd, 56, HLT); a.rect(122, 72 - lay, 16, lay + 1, hex('#5ad8a0')); a.rect(122, 72 - lay, 16, 1, hex('#a0f8d0'));
  });
  P('plan-sheet', 'Sheet of plans', 'near', 'props', R, (a) => { a.rect(70, 72, 18, 4, hex('#e8e0d0')); a.rect(70, 75, 18, 1, hex('#b8ae98')); a.line(72, 73, 84, 73, hex('#4a8ad0')); });
  P('roller-door', 'Roller door', 'far', 'structures', R, (a) => { a.rect(196, 62, 44, 36, hex('#8a94a8')); for (let y = 62; y < 98; y += 6) { a.rect(196, y, 44, 1, hex('#c8d0e0')); a.rect(196, y + 5, 44, 1, hex('#5e6a80')); } a.rect(194, 60, 2, 38, hex('#5e6a80')); });
  P('dark-toolbox', 'Dark toolbox with a handle', 'front', 'foreground', R, (a) => { a.rect(8, 114, 56, 21, FG); a.rect(8, 114, 56, 2, hex('#3a4254')); a.rect(24, 106, 24, 3, FG); a.rect(24, 108, 3, 6, FG); a.rect(45, 108, 3, 6, FG); a.rect(32, 122, 8, 4, hex('#3a4254')); });
  P('dark-trestle', 'Dark trestle', 'front', 'foreground', R, (a) => { a.rect(180, 116, 60, 5, FG); a.line(190, 120, 182, 134, FG); a.line(191, 120, 183, 134, FG); a.line(198, 120, 206, 134, FG); a.line(199, 120, 207, 134, FG); a.rect(180, 116, 60, 1, hex('#3a4254')); });
  SCENES.push({ id: R, name: 'Maker garage', w: W, h: H, parts: [
    at('garage-wall'), at('garage-floor'), at('hanging-bulb'), at('pegboard'), at('hammer'), at('spanner'), at('hand-saw'), at('screwdriver-red'), at('screwdriver-blue'), at('spirit-level'),
    at('wall-shelf'), at('wall-shelf', 0, 24), ...TINS.map(([id]) => at(id)),
    at('workbench'), at('bench-vice'), at('printer-3d'), at('plan-sheet'), at('roller-door'), at('dark-toolbox'), at('dark-trestle'),
  ] });
}

// ================= attic =================
{
  const R = 'ra-attic', WL = C('c09a78 a07c60 7c5c4a'), FL = C('9a7050 7c563e 5a3c2e'), FG = hex('#24161c'), RF = C('8a6450 64463a 44302a'), BX = C('e8c088 cca068 a07a48'), TR = C('6a9a90 487a76 2e5a5c');
  const pane = (a, c1, c2) => { disc(a, 120, 36, 12, 12, c1); a.rect(109, 36, 23, 12, c2); disc(a, 120, 36, 12, 12, c1, true); };
  P('attic-wall', 'Attic wall, wooden boards', 'sky', 'walls', R, (a) => { wall(a, WL, { ceil: 0 }); for (let x = 20; x < W; x += 34) a.rect(x, 0, 1, 100, WL[2]); });
  P('attic-floor', 'Attic floor, old planks', 'mid', 'floors', R, (a) => floorOf(a, FL, 100));
  P('attic-light', 'Light from a round window, on wall and floor', 'far', 'lights', R, (a) => { quad(a, 34, 108, 132, 100, 130, 200, hex('#d8b890'), true); quad(a, 101, 130, 200, 112, 136, 214, FL[0]); });
  P('round-glass', 'Round window glass, pale blue', 'sky', 'windows', R, (a) => pane(a, hex('#cfeaf4'), hex('#e4f4f8')));
  P('round-window', 'Round window frame with a cross', 'far', 'windows', R, (a) => { disc(a, 120, 36, 15, 15, RF[1]); erase(a, (b) => pane(b, RF[1], RF[1])); a.rect(119, 24, 2, 24, RF[1]); a.rect(108, 35, 24, 2, RF[1]); });
  P('roof-slope-left', 'Sloping roof with a beam, left', 'far', 'walls', R, (a) => { quad(a, 0, 0, 100, 62, 0, 0, RF[1]); for (let k = 0; k < 4; k++) a.line(100 - k, 0, 0 - k, 62, k < 1 ? RF[0] : RF[2]); a.line(40, 8, 10, 26, RF[2]); });
  P('roof-slope-right', 'Sloping roof with a beam, right', 'far', 'walls', R, (a) => { quad(a, 0, 140, 239, 62, 239, 239, RF[1]); for (let k = 0; k < 4; k++) a.line(140 + k, 0, 240 + k, 62, k < 1 ? RF[0] : RF[2]); a.line(200, 8, 228, 24, RF[2]); });
  P('cobweb', 'Cobweb', 'far', 'decor', R, (a) => { for (const [x, y] of [[62, 24], [58, 34], [50, 32], [70, 18]]) a.line(66, 21, x, y, hex('#e8dcc8')); a.line(58, 34, 50, 32, hex('#e8dcc8')); a.line(62, 24, 70, 18, hex('#e8dcc8')); });
  P('box-large', 'Cardboard box, taped', 'mid', 'props', R, (a) => { a.rect(14, 96, 30, 8, FL[2]); box(a, 8, 72, 34, 28, BX, 3, 2); a.rect(8, 72, 34, 3, hex('#fff0c8')); a.rect(22, 72, 6, 12, hex('#f4e0b0')); });
  P('box-labelled', 'Cardboard box with a label', 'mid', 'props', R, (a) => { a.rect(44, 96, 46, 8, FL[2]); box(a, 44, 80, 30, 20, BX, 3, 2); a.rect(54, 86, 10, 6, hex('#f4e0b0')); a.rect(56, 88, 6, 1, BX[2]); });
  P('box-open', 'Open cardboard box, flaps up', 'mid', 'props', R, (a) => { box(a, 14, 52, 26, 20, C('d8a878 b88858 8c6438'), 3, 2); quad(a, 46, 12, 22, 52, 14, 26, BX[0]); quad(a, 46, 34, 44, 52, 28, 40, BX[1]); });
  P('mouse', 'Mouse, popping up to look', 'near', 'animals', R, (a, f) => { const up = f % 48 >= 12 && f % 48 < 36; if (up) { a.rect(24, 46, 6, 6, hex('#b8b0c0')); a.put(23, 45, hex('#e8a0b0')); a.put(30, 45, hex('#e8a0b0')); a.put(25, 48, FG); a.put(28, 48, FG); if (f % 8 < 4) a.put(27, 50, hex('#e8a0b0')); } });
  P('trunk', 'Teal trunk with brass straps', 'mid', 'furniture', R, (a) => { a.rect(158, 96, 56, 8, FL[2]); box(a, 154, 78, 52, 22, TR, 3, 2); a.rect(154, 78, 52, 7, TR[0]); a.rect(154, 84, 52, 1, TR[2]); for (const x of [162, 194]) a.rect(x, 78, 3, 22, hex('#e0b050')); a.rect(177, 83, 6, 5, hex('#e0b050')); a.put(180, 86, FG); });
  P('sheeted-lamp', 'Standing lamp under a dust sheet', 'mid', 'furniture', R, (a) => { a.rect(220, 70, 2, 30, RF[2]); a.rect(214, 98, 14, 2, RF[2]); quad(a, 56, 216, 226, 70, 210, 232, hex('#f0e4d0')); a.rect(210, 70, 23, 1, hex('#c8b8a0')); a.rect(226, 58, 4, 12, hex('#d8cab0')); });
  P('dark-crates', 'Dark crates, two stacked', 'front', 'foreground', R, (a) => { a.rect(0, 112, 50, 23, FG); a.rect(0, 112, 50, 2, hex('#402a30')); a.rect(6, 100, 30, 12, FG); a.rect(6, 100, 30, 1, hex('#402a30')); });
  P('rolled-rug', 'Dark rolled rug', 'front', 'foreground', R, (a) => { a.rect(200, 118, 40, 17, FG); disc(a, 200, 126, 8, 8, FG); disc(a, 200, 126, 4, 4, hex('#402a30')); });
  P('attic-dust', 'Dust drifting through the light', 'light', 'weather', R, (a, f) => { for (let i = 0; i < 6; i++) { const st = ((f >> 2) + i * 4) % 12; a.put(122 + i * 11 - (st >> 2), 44 + i * 8 + st, hex('#fff4d8')); } });
  SCENES.push({ id: R, name: 'Attic', w: W, h: H, parts: [
    at('attic-wall'), at('attic-floor'), at('attic-light'), at('round-glass'), at('round-window'), at('roof-slope-left'), at('roof-slope-right'), at('cobweb'),
    at('box-large'), at('box-labelled'), at('box-open'), at('mouse'), at('trunk'), at('sheeted-lamp'),
    at('dark-crates'), at('rolled-rug'), at('attic-dust'),
  ] });
}

// ================= school hallway =================
{
  const R = 'ra-hallway', WL = C('fff4d0 f0e0b0 d4c08c'), FL = C('e0d4c0 c8bca8 a89c88'), FG = hex('#2a2c44'), SH = hex('#d4c08c'), LK = C('7ab8e8 4a90cc 2e6aa0'), DR = C('f0a070 d07c4c a85a34');
  // one locker of the bank, its left edge at x
  const locker = (a, x) => {
    a.rect(x, 40, 18, 60, LK[1]); a.rect(x, 40, 18, 2, LK[0]); a.rect(x, 97, 18, 3, LK[2]);
    a.rect(x + 17, 42, 1, 55, LK[2]); a.rect(x, 42, 1, 55, LK[0]); for (let k = 0; k < 3; k++) a.rect(x + 4, 46 + k * 3, 9, 1, LK[2]); a.rect(x + 12, 68, 2, 5, hex('#e6ebf5')); a.rect(x + 12, 72, 2, 1, hex('#68708c')); a.rect(x + 6, 60, 5, 3, hex('#e6ebf5'));
  };
  const cap = (a, x) => { a.rect(x, 40, 4, 60, LK[1]); a.rect(x, 40, 4, 2, LK[0]); a.rect(x, 97, 4, 3, LK[2]); };
  P('hall-wall', 'Hallway wall, cream with a white ceiling', 'sky', 'walls', R, (a) => { wall(a, WL, { ceil: 0 }); a.rect(0, 0, W, 8, hex('#fffaf0')); a.rect(0, 8, W, 1, SH); });
  const tube = (flick) => (a, f) => { const on = f % 48 < 30 || f % 48 >= 38 || f % 4 < 2, x = 30; a.rect(x, 2, 50, 4, flick && !on ? hex('#d8d4c0') : hex('#fffde0')); a.rect(x, 6, 50, 1, SH); };
  P('light-tube', 'Ceiling light tube', 'far', 'lights', R, tube(0));
  P('light-tube-flicker', 'Ceiling light tube, flickering', 'far', 'lights', R, tube(1));
  P('hall-floor', 'Hallway floor, pale lino', 'mid', 'floors', R, (a) => { floorOf(a, FL, 100, 0); a.rect(0, 100, W, 3, hex('#f4ece0')); a.rect(0, 112, W, 1, FL[2]); });
  P('floor-shine', 'Blue shine on the floor', 'mid', 'lights', R, (a) => a.rect(0, 103, 150, 4, hex('#d0dce8')));
  P('wall-stripe', 'Painted wall stripe, pink', 'far', 'walls', R, (a) => { a.rect(0, 26, W, 3, hex('#e0607a')); a.rect(0, 29, W, 1, hex('#a83a58')); });
  P('locker', 'Blue locker, closed', 'mid', 'furniture', R, (a) => locker(a, 4));
  P('locker-end-left', 'Locker bank end, left', 'mid', 'furniture', R, (a) => cap(a, 0));
  P('locker-end-right', 'Locker bank end, right', 'mid', 'furniture', R, (a) => { cap(a, 148); a.rect(150, 42, 2, 58, LK[2]); });
  P('locker-open', 'Blue locker, open, with a book and a bag', 'mid', 'furniture', R, (a) => {
    locker(a, 76);
    a.rect(77, 42, 16, 55, hex('#1e3a5c')); a.rect(79, 62, 12, 2, LK[2]); a.rect(81, 52, 8, 10, hex('#ffd07a')); a.rect(81, 52, 8, 1, HLT); a.rect(80, 66, 10, 14, hex('#e0607a')); quad(a, 42, 93, 98, 97, 93, 98, LK[0]); a.rect(98, 42, 1, 55, LK[2]);
  });
  P('locker-note', 'Note stuck on a locker, corner lifting', 'near', 'decor', R, (a, f) => { const flap = (f >> 3) % 3 === 0; a.rect(114, 54, 8, 9, hex('#fffde0')); a.rect(115, 56, 5, 1, SH); a.rect(115, 58, 4, 1, SH); a.put(118, 54, hex('#e0607a')); if (flap) { a.rect(120, 61, 2, 2, LK[1]); a.put(120, 61, hex('#d8d4c0')); } });
  P('double-doors', 'Double doors with lit panes', 'mid', 'structures', R, (a) => {
    a.rect(172, 38, 56, 64, SH); a.rect(166, 32, 58, 68, hex('#fffaf0')); box(a, 169, 35, 26, 65, DR, 2, 0); box(a, 196, 35, 26, 65, DR, 2, 0);
    for (const x of [174, 201]) { a.rect(x, 42, 16, 22, hex('#cfeaf4')); a.rect(x, 42, 16, 1, DR[2]); a.rect(x, 42, 1, 22, DR[2]); quad(a, 44, x + 8, x + 12, 56, x + 2, x + 6, WHITE); } a.rect(190, 68, 3, 6, hex('#e6ebf5')); a.rect(198, 68, 3, 6, hex('#e6ebf5'));
  });
  P('exit-sign', 'Green exit sign', 'far', 'decor', R, (a) => { a.rect(184, 20, 22, 9, hex('#3ab87a')); a.rect(184, 20, 22, 1, hex('#8af0b0')); a.rect(188, 23, 8, 3, WHITE); a.rect(198, 23, 4, 3, WHITE); });
  P('school-bell', 'School bell, ringing now and then', 'far', 'decor', R, (a, f) => { const rg = f % 48 < 8 ? (f & 1) : 0; disc(a, 160 + rg, 18, 4, 4, hex('#e0607a')); a.put(159 + rg, 16, hex('#ffb0c0')); a.put(160 + rg, 18, FG); });
  P('dark-bin', 'Dark bin', 'front', 'foreground', R, (a) => { quad(a, 108, 8, 40, 134, 12, 36, FG); a.rect(6, 106, 37, 3, FG); a.rect(6, 106, 37, 1, hex('#44486a')); });
  P('wet-floor-sign', 'Dark wet-floor sign', 'front', 'foreground', R, (a) => { quad(a, 106, 214, 218, 134, 204, 228, FG); quad(a, 112, 215, 217, 124, 212, 220, hex('#44486a')); });
  SCENES.push({ id: R, name: 'School hallway', w: W, h: H, parts: [
    at('hall-wall'), at('light-tube'), at('light-tube-flicker', 100, 0), at('hall-floor'), at('floor-shine'), at('wall-stripe'),
    at('locker-end-left'), ...[0, 1, 2, 3, 5, 6, 7].map((i) => at('locker', i * 18, 0)), at('locker-end-right'), at('locker-open'), at('locker-note'),
    at('double-doors'), at('exit-sign'), at('school-bell'), at('dark-bin'), at('wet-floor-sign'),
  ] });
}

export const PIECES = PARTS;

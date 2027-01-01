// Six of the worlds in art-rooms-b.js taken apart into pieces: sky islands, starter village, forest
// path, snowy mountain pass, lantern wood and swamp. Each piece is drawn alone on a canvas cropped
// to it; SCENES lists, back to front, where each piece sits so that stacking them gives the
// original picture again. The drawing code is copied from art-rooms-b.js and regrouped, unchanged.
//
// A scene entry is { part, x, y } plus, when needed:
//   t0:   seconds added to the time before drawing (the same piece at another point in its loop)
//   path: { dx, wrap, min, hold } for a piece that crosses the scene. It moves one pixel every
//         `hold` frames (dx pixels a second) and wraps over `wrap` pixels starting at `min`.
// placeAt(entry, t) gives the entry's position at a time.
import { Art, hex, hash, ART_FPS, T, HLT, star } from './art-kit.js';

const W = 240, H = 135;
const FL = T('#fff3a8', '#ffb02e', '#e8541c');
const IRON = hex('#1a1622');

// ---------- helpers copied from art-rooms-b.js ----------
const disc = (a, cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, c); };
const ell = (a, cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + ry * 0.5))); a.rect(cx - w, cy + y, w * 2 + 1, 1, c); } };
function poly(a, pts, c) {
  let y0 = 1e9, y1 = -1e9;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = y0; y <= y1; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(Math.round(ax + ((y - ay) / (by - ay)) * (bx - ax))); }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) a.rect(xs[i], y, xs[i + 1] - xs[i] + 1, 1, c);
  }
}
function sky(a, bands, seam = 1) {
  let y = 0;
  bands.forEach(([h, c], i) => {
    const col = hex(c); a.rect(0, y, W, h, col);
    if (i && seam) { const prev = hex(bands[i - 1][1]); for (let x = 0; x < W; x++) { if ((x + y) % 2 === 0) a.put(x, y - 1, col); if (x % 4 === 1) a.put(x, y - 2, col); if (x % 4 === 3) a.put(x, y, prev); } }
    y += h;
  });
}
const prof = (y0, amp, seed, step = 4, k = 0.03) => (x) => { const q = Math.floor(x / step) * step; return y0 - Math.round(amp * (0.6 * Math.sin(q * k + seed) + 0.4 * Math.sin(q * k * 2.7 + seed * 1.7))); };
function land(a, fn, c, lit, to = H, x0 = 0, x1 = W) { for (let x = x0; x < x1; x++) { const y = fn(x); a.rect(x, y, 1, Math.max(0, to - y), c); if (lit) a.put(x, y, lit); } }
function mount(a, cx, top, base, slope, [l, m, d], snow = 0, SN = T('#ffffff', '#c4d4f0')) {
  for (let y = top; y < base; y++) {
    const k = y - top, hw = Math.round(k * slope) + 1, mid = cx + [0, 1, 2, 1, 0, -1][(k >> 2) % 6] + (k >> 3);
    for (let x = cx - hw; x <= cx + hw; x++) { const right = x > mid, sn = k < snow - [0, 1, 3, 4, 2, 0, 0, 1, 2][(x + cx * 3) % 9]; a.put(x, y, sn ? SN[right ? 1 : 0] : right ? d : x === cx - hw ? l : m); }
  }
}
function cloud(a, x, y, w, l, d, kind = 0) {
  a.rect(x, y, w, 3, l); a.rect(x + 3, y - 2, w - 8, 2, l); a.rect(x + (kind ? 5 : (w >> 1) - 1), y - 4, Math.floor(w / 3), 2, l);
  if (kind === 2) a.rect(x + w - 12, y - 3, 6, 1, l);
  if (d) { a.rect(x + 2, y + 2, w - 4, 1, d); a.rect(x + w - 5, y, 3, 2, d); }
}
function stars(a, pts, f, c = HLT, c2) { pts.forEach(([x, y], i) => { const on = ((f >> 3) + i * 3) % 7; if (on === 0 && c2) star(a, x, y, c, c2); else if (on !== 3) a.put(x, y, c); }); }
function water(a, x, y, w, h, [l, m, d], f, seed = 1, gap = 3) {
  a.rect(x, y, w, h, m); a.rect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), d);
  for (let j = 1, r = 0; j < h - 1; j += gap, r++) for (let i = 0; i < w; i += 7) { const k = hash(i + seed, r); if (k > 0.45) { const len = 2 + Math.floor(k * 4), sx = x + i + ((((f >> 3) + r) % 3) - 1) * 2; for (let q = 0; q < len; q++) if (sx + q >= x && sx + q < x + w) a.put(sx + q, y + j, j > h * 0.55 ? m : l); } }
}
function tree(a, x, y, r, [l, m, d], trunk, th = 6) {
  a.rect(x - 1, y - th, 2, th, trunk); a.put(x, y - th, trunk);
  const cy = y - th - r + 2;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) a.put(x + i, cy + j, i + j < -r * 0.6 ? l : i + j > r * 0.75 ? d : m);
}
function pine(a, x, y, h, [l, m, d], trunk) {
  a.rect(x, y - 3, 1, 3, trunk || d);
  const tiers = 3, th = Math.floor((h - 3) / tiers) + 2;
  for (let k = 0; k < tiers; k++) { const top = y - h + k * (th - 2), hw0 = 1 + k; for (let j = 0; j < th; j++) { const hw = hw0 + Math.floor(j / 2) + (k ? 1 : 0); a.rect(x - hw, top + j, hw + 1, 1, m); a.rect(x + 1, top + j, hw, 1, d); a.put(x - hw, top + j, l); } }
}
function glow(a, cx, cy, r, c1, c2, f, k = 0) { const b = (Math.floor(f / 3) + k) % 3 === 1 ? 1 : 0; disc(a, cx, cy, r + b, c2); disc(a, cx, cy, Math.floor(r * 0.55) + b, c1); }
function house(a, x, y, w, h, Wl, R, o = {}) {
  const rh = o.rh || Math.floor(w / 3), dk = o.dark || IRON, win = o.win || hex('#ffe9a0');
  a.rect(x, y - h, w, h, Wl[1]); a.rect(x, y - h, 1, h, Wl[0]); a.rect(x + w - 2, y - h, 2, h, Wl[2]); a.rect(x, y - h, w, 1, Wl[2]);
  for (let j = 0; j < rh; j++) { const inset = Math.round(((rh - 1 - j) * (w / 2 + 2)) / rh); a.rect(x - 2 + inset, y - h - rh + j, w + 4 - inset * 2, 1, j < 1 ? R[0] : R[1]); a.rect(x + (w >> 1) + 1, y - h - rh + j, Math.max(0, (w >> 1) + 1 - inset), 1, R[2]); a.put(x - 2 + inset, y - h - rh + j, R[0]); }
  if (o.chim) { a.rect(x + w - 7, y - h - rh + 1, 3, Math.max(3, rh - 3), Wl[2]); a.rect(x + w - 8, y - h - rh, 5, 1, Wl[0]); }
  const dx = x + (o.door ?? 3);
  a.rect(dx, y - 7, 4, 7, o.doorC || hex('#6a3a22')); a.put(dx + 3, y - 4, win);
  const wx = x + (o.wx ?? w - 8);
  a.rect(wx - 1, y - h + 3, 6, 6, dk); a.rect(wx, y - h + 4, 4, 4, win); a.rect(wx + 2, y - h + 4, 1, 4, dk);
}
function island(a, cx, y, w, depth, G, R) {
  for (let j = 0; j < depth; j++) { const k = j / depth, hw = Math.round((w / 2) * (1 - k * k) - (j % 5 < 2 ? 2 : 0) - (j > 2 ? 2 : 0)); if (hw < 1) break; a.rect(cx - hw, y + j, hw * 2, 1, R[1]); a.rect(cx + Math.round(hw * 0.25), y + j, hw - Math.round(hw * 0.25), 1, R[2]); a.rect(cx - hw, y + j, Math.max(1, hw >> 2), 1, R[0]); }
  a.rect(cx - (w >> 1) - 1, y - 3, w + 2, 4, G[1]); a.rect(cx - (w >> 1), y - 4, w, 1, G[0]); a.rect(cx + (w >> 2), y - 1, (w >> 2) + 1, 2, G[2]);
  for (let x = cx - (w >> 1) + 2; x < cx + (w >> 1); x += 5) a.rect(x, y + 1, 2, 1 + (x % 3), G[1]);
}
function canopy(a, y, r, c, seed, x0 = 0, x1 = W) {
  a.rect(x0, 0, x1 - x0, Math.max(0, y - 2), c);
  for (let x = x0, i = 0; x <= x1; x += Math.floor(r * 1.2), i++) disc(a, x, y - Math.floor(hash(i, seed) * 5), r - Math.floor(hash(i, seed + 3) * 4), c);
}
function trunk(a, x, w, y0, y1, [l, m, d], sh) {
  if (sh) poly(a, [[x + w, y1], [x + w + 16, y1 + 8], [x + 6, y1 + 8], [x, y1]], sh);
  a.rect(x, y0, w, y1 - y0, m); a.rect(x, y0, Math.max(2, w >> 2), y1 - y0, l); a.rect(x + w - Math.max(2, w >> 2), y0, Math.max(2, w >> 2), y1 - y0, d);
  a.rect(x - 2, y1 - 3, 2, 3, m); a.rect(x - 3, y1 - 1, 2, 1, m); a.rect(x + w, y1 - 3, 2, 3, d); a.rect(x + w + 1, y1 - 1, 3, 1, d);
  const q = Math.floor((y1 - y0) / 4);
  for (let k = 1; k < 4; k++) { a.rect(x + (w >> 1) - 1 + (k % 2), y0 + k * q, 1, 5, d); a.rect(x + (w >> 1) + 1 - (k % 2) * 3, y0 + k * q - 7, 1, 3, d); }
}
const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };
// one bird in two held wing shapes; `i` picks which beat it is on
const bird = (a, x, y, f, i, c) => { const by = y + (((f >> 4) + i) % 2), up = ((f >> 2) + i) % 2; a.put(x, by, c); a.put(x - 1, by - (up ? 1 : 0), c); a.put(x + 1, by - (up ? 1 : 0), c); a.put(x - 2, by + (up ? -1 : 1), c); a.put(x + 2, by + (up ? -1 : 1), c); };
// chimney smoke: three puffs that climb in four held steps
const smoke = (a, x, y, f, k, c1, c2) => { const sm = ((f >> 3) + k) % 4; for (let q = 0; q < 3; q++) a.rect(x + ((q + sm) % 2), y - q * 4 - sm, 2 + (q > 1 ? 1 : 0), 2, q > 1 ? c2 : c1); };

// ---------- the piece canvas ----------
// A painter whose canvas is a window onto the scene: drawing code keeps the scene's coordinates.
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; }
  put(x, y, c, a = 1) { super.put(Math.round(x) - this.ox, Math.round(y) - this.oy, c, a); }
}
// Where each piece sits in its own scene and its size: [x, y, w, h], cropped tight over its whole loop.
/*BOX-START*/
const BOX = {
  'pb-islands-sky': [0, 0, 240, 135],
  'pb-islands-far-island-a': [22, 66, 36, 19],
  'pb-islands-far-island-b': [100, 84, 24, 13],
  'pb-islands-far-island-c': [141, 48, 18, 10],
  'pb-islands-cloud-a': [0, 36, 34, 7],
  'pb-islands-cloud-b': [0, 22, 26, 7],
  'pb-islands-cloud-c': [0, 94, 44, 7],
  'pb-islands-home-island': [143, 74, 86, 43],
  'pb-islands-waterfall': [149, 72, 18, 64],
  'pb-islands-cottage': [194, 41, 22, 33],
  'pb-islands-tree-large': [171, 55, 15, 19],
  'pb-islands-tree-small': [217, 61, 11, 13],
  'pb-islands-step-island': [98, 108, 28, 14],
  'pb-islands-pine': [102, 96, 13, 12],
  'pb-islands-bird': [-2, 33, 5, 4],
  'pb-islands-bird-b': [-2, 33, 5, 4],
  'pb-islands-front-cliff': [0, 96, 61, 39],
  'pb-islands-front-tree': [2, 60, 31, 40],
  'pb-village-sky': [0, 0, 240, 135],
  'pb-village-cloud-a': [0, 20, 36, 7],
  'pb-village-cloud-b': [0, 36, 24, 7],
  'pb-village-mountains': [58, 38, 190, 46],
  'pb-village-far-hills': [0, 68, 240, 67],
  'pb-village-meadow': [0, 82, 240, 53],
  'pb-village-path': [60, 94, 73, 42],
  'pb-village-windmill': [36, 40, 47, 64],
  'pb-village-cottage-red': [110, 63, 30, 37],
  'pb-village-cottage-blue': [148, 79, 34, 25],
  'pb-village-cottage-yellow': [190, 63, 28, 37],
  'pb-village-tree-small': [134, 82, 13, 16],
  'pb-village-tree-medium': [175, 84, 15, 18],
  'pb-village-tree-large': [216, 79, 17, 21],
  'pb-village-pine': [84, 78, 13, 14],
  'pb-village-bird': [-2, 29, 5, 4],
  'pb-village-bird-b': [-2, 29, 5, 4],
  'pb-village-hedge': [0, 123, 240, 12],
  'pb-village-fence': [146, 114, 94, 14],
  'pb-forest-sky': [0, 0, 240, 135],
  'pb-forest-far-trunks': [22, 0, 212, 96],
  'pb-forest-far-canopy': [-8, 0, 259, 41],
  'pb-forest-mid-trunks': [36, 0, 185, 98],
  'pb-forest-mid-canopy': [-11, 0, 256, 33],
  'pb-forest-ground': [0, 94, 240, 41],
  'pb-forest-path': [99, 94, 80, 42],
  'pb-forest-trunk-a': [57, 0, 30, 112],
  'pb-forest-trunk-b': [181, 0, 33, 118],
  'pb-forest-canopy': [-12, -3, 261, 26],
  'pb-forest-signpost': [150, 88, 22, 21],
  'pb-forest-mushroom-large': [170, 105, 6, 6],
  'pb-forest-mushroom-small': [177, 108, 4, 6],
  'pb-forest-leaves': [88, 26, 72, 88],
  'pb-forest-butterfly-white': [109, 67, 8, 4],
  'pb-forest-butterfly-yellow': [137, 81, 8, 4],
  'pb-forest-front-trunk': [0, 0, 58, 135],
  'pb-forest-front-ferns-left': [11, 117, 44, 18],
  'pb-forest-front-ferns-right': [191, 113, 52, 22],
  'pb-forest-front-strip': [0, 131, 240, 4],
  'pb-snow-sky': [0, 0, 240, 135],
  'pb-snow-cloud-a': [0, 18, 40, 7],
  'pb-snow-cloud-b': [0, 40, 26, 7],
  'pb-snow-far-mountains': [44, 42, 185, 58],
  'pb-snow-peak-left': [-79, 18, 215, 86],
  'pb-snow-peak-right': [113, 10, 207, 94],
  'pb-snow-ground': [0, 97, 240, 38],
  'pb-snow-flag-short': [122, 91, 7, 9],
  'pb-snow-flag-medium': [110, 94, 7, 12],
  'pb-snow-flag-tall': [92, 100, 7, 16],
  'pb-snow-cabin': [148, 69, 41, 43],
  'pb-snow-pine-tall': [179, 86, 17, 23],
  'pb-snow-pine-medium': [131, 88, 17, 19],
  'pb-snow-pine-small': [54, 88, 16, 17],
  'pb-snow-pine-short': [194, 89, 16, 16],
  'pb-snow-snowfall': [2, 0, 230, 135],
  'pb-snow-front-rock-left': [0, 109, 52, 26],
  'pb-snow-front-rock-right': [188, 119, 53, 16],
  'pb-lantern-sky': [0, 0, 240, 135],
  'pb-lantern-moon': [151, 17, 43, 43],
  'pb-lantern-stars': [19, 5, 213, 35],
  'pb-lantern-far-tree': [10, 44, 18, 52],
  'pb-lantern-mist': [0, 87, 70, 3],
  'pb-lantern-ground': [0, 93, 240, 42],
  'pb-lantern-path': [85, 97, 66, 39],
  'pb-lantern-glow': [39, 48, 27, 27],
  'pb-lantern-tree-left': [42, 12, 55, 99],
  'pb-lantern-tree-right': [158, 10, 51, 105],
  'pb-lantern-hanging': [50, 46, 5, 14],
  'pb-lantern-post': [148, 78, 5, 29],
  'pb-lantern-owl': [203, 69, 7, 10],
  'pb-lantern-mushroom': [56, 99, 5, 5],
  'pb-lantern-fireflies': [103, 54, 43, 21],
  'pb-lantern-front-trunk': [196, 0, 44, 135],
  'pb-lantern-front-grass': [0, 114, 240, 21],
  'pb-lantern-front-bush': [-1, 112, 36, 25],
  'pb-swamp-sky': [0, 0, 240, 135],
  'pb-swamp-moon': [139, 15, 23, 23],
  'pb-swamp-far-tree-thin': [104, 34, 21, 56],
  'pb-swamp-far-tree': [76, 34, 21, 56],
  'pb-swamp-far-tree-thick': [130, 34, 21, 56],
  'pb-swamp-far-bank': [0, 81, 240, 54],
  'pb-swamp-water': [0, 91, 240, 44],
  'pb-swamp-fog': [0, 85, 60, 3],
  'pb-swamp-tree-left': [14, 25, 55, 74],
  'pb-swamp-tree-right': [92, 37, 55, 62],
  'pb-swamp-glow': [198, 59, 27, 27],
  'pb-swamp-hut': [159, 48, 55, 61],
  'pb-swamp-lily-flower': [65, 105, 11, 5],
  'pb-swamp-lily': [91, 115, 11, 3],
  'pb-swamp-bubble': [82, 111, 6, 2],
  'pb-swamp-fireflies': [67, 59, 117, 34],
  'pb-swamp-front-strip': [0, 129, 240, 6],
  'pb-swamp-front-reeds-left': [6, 91, 25, 42],
  'pb-swamp-front-reeds-right': [202, 87, 39, 46],
  'pb-swamp-front-reed': [108, 122, 7, 11],
  'pb-swamp-front-vine': [229, 0, 6, 33],
};
/*BOX-END*/
const WIDE = [-120, -60, 480, 255];
export const PARTS = [];
const BY = {};
function def(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || WIDE;
  const p = { id, name, kind: 'parts', layer, group, w, h, from, home: [x, y], draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS + 1e-6)); return a.px; } };
  PARTS.push(p); BY[id] = p;
}
const at = (id, dx = 0, dy = 0, more) => ({ part: id, x: BY[id].home[0] + dx, y: BY[id].home[1] + dy, ...more });
// a piece drawn with its anchor at x = 0 that crosses the scene like `drift` in art-rooms-b.js
const drifts = (id, x0, hold, span = W + 60, dy = 0) => { const hx = BY[id].home[0]; return { part: id, x: hx - 40 + ((x0 % span) + span) % span, y: BY[id].home[1] + dy, path: { dx: ART_FPS / hold, wrap: span, min: hx - 40, hold } }; };
export const placeAt = (e, t) => { if (!e.path) return [e.x, e.y]; const { wrap, min, hold } = e.path, s = Math.floor(Math.floor(t * ART_FPS + 1e-6) / hold); return [min + (((e.x - min + s) % wrap) + wrap) % wrap, e.y]; };
const fr = (n) => n / ART_FPS;

// ================= sky islands =================
{
  const S = 'rb-sky-islands', G = T('#b4ec6a', '#5cb84a', '#2f7a44'), R = T('#d8b890', '#a07858', '#6a4a44'), DK = hex('#14324a'), CL = hex('#ffffff'), CS = hex('#c4dcf4');
  const P = T('#a6cdf2', '#94c0ec', '#82b0e2'), PG = T('#b8dcf4', '#a6d0ee', '#94c0ec');
  def('pb-islands-sky', 'Sky, bright blue', 'sky', 'skies', S, (a) => sky(a, [[30, '#3d7fe0'], [28, '#5b9cee'], [26, '#86bdf6'], [24, '#b6dafa'], [27, '#e2f2fc']]));
  def('pb-islands-far-island-a', 'Far floating island, large', 'far', 'ground', S, (a) => island(a, 40, 70, 34, 16, PG, P));
  def('pb-islands-far-island-b', 'Far floating island, small', 'far', 'ground', S, (a) => island(a, 112, 88, 22, 10, PG, P));
  def('pb-islands-far-island-c', 'Far floating island, tiny', 'far', 'ground', S, (a) => island(a, 150, 52, 16, 8, T('#a6d0ee', '#94c0ec', '#94c0ec'), T('#94c0ec', '#82b0e2', '#82b0e2')));
  def('pb-islands-cloud-a', 'White cloud, middle bump', 'far', 'clouds', S, (a) => cloud(a, 0, 40, 34, CL, CS, 0));
  def('pb-islands-cloud-b', 'White cloud, small', 'far', 'clouds', S, (a) => cloud(a, 0, 26, 26, CL, CS, 1));
  def('pb-islands-cloud-c', 'White cloud, long', 'far', 'clouds', S, (a) => cloud(a, 0, 98, 44, CL, CS, 2));
  def('pb-islands-home-island', 'Floating island, large', 'mid', 'ground', S, (a) => {
    island(a, 186, 78, 84, 40, G, R);
    for (const [x, y, w] of [[160, 88, 12], [190, 96, 16], [176, 106, 8]]) a.rect(x, y, w, 1, R[2]);
    a.rect(150, 86, 6, 1, R[0]); a.rect(168, 98, 5, 1, R[0]);
  });
  def('pb-islands-waterfall', 'Waterfall off an edge', 'mid', 'water', S, (a, f) => {
    a.rect(150, 75, 5, 60, hex('#9ad8fa')); a.rect(150, 75, 1, 60, CL); a.rect(154, 79, 1, 56, hex('#5aa8e0'));
    for (let y = 76 + ((f >> 1) % 5); y < H; y += 5) a.rect(152, y, 1, 2, CL);
    a.rect(149, 73, 14, 2, hex('#9ad8fa')); a.rect(155, 72, 12, 1, CL);
  });
  def('pb-islands-cottage', 'Cottage, red roof, small', 'mid', 'buildings', S, (a, f) => {
    house(a, 196, 74, 18, 11, T('#fff4d8', '#ecd8b0', '#b89a78'), T('#ff9a7a', '#d8503e', '#9a2c34'), { chim: 1 });
    smoke(a, 208, 52, f, 0, CL, CS);
  });
  def('pb-islands-tree-large', 'Round tree, bright green', 'mid', 'trees', S, (a) => tree(a, 178, 74, 7, G, R[2], 7));
  def('pb-islands-tree-small', 'Round tree, bright green, small', 'mid', 'trees', S, (a) => tree(a, 222, 74, 5, G, R[2], 5));
  def('pb-islands-step-island', 'Floating island, stepping stone', 'mid', 'ground', S, (a) => island(a, 112, 112, 26, 12, G, R));
  def('pb-islands-pine', 'Pine, bright green, small', 'mid', 'trees', S, (a) => pine(a, 108, 108, 12, G, R[2]));
  def('pb-islands-bird', 'Bird, dark blue', 'near', 'animals', S, (a, f) => bird(a, 0, 34, f, 0, hex('#2a4a7a')));
  def('pb-islands-bird-b', 'Bird, dark blue, other wingbeat', 'near', 'animals', S, (a, f) => bird(a, 0, 34, f, 1, hex('#2a4a7a')));
  def('pb-islands-front-cliff', 'Dark cliff edge', 'front', 'foreground', S, (a) => {
    poly(a, [[0, 100], [26, 98], [44, 104], [52, 116], [60, 135], [0, 135]], DK); a.line(0, 100, 26, 98, hex('#3a7a6a')); a.line(26, 98, 44, 104, hex('#3a7a6a'));
    a.rect(36, 99, 1, 3, DK); a.rect(3, 96, 1, 3, DK); a.rect(48, 110, 1, 3, DK);
  });
  def('pb-islands-front-tree', 'Dark tree silhouette', 'front', 'foreground', S, (a) => { a.rect(16, 76, 3, 24, DK); disc(a, 17, 70, 10, DK); disc(a, 26, 76, 6, DK); disc(a, 8, 78, 6, DK); });
}

// ================= starter village =================
{
  const S = 'rb-village', G = T('#a4e06a', '#62b44a', '#347a40'), DK = hex('#143026'), WL = T('#fff4d8', '#ecd8b0', '#b89a78'), TR = hex('#6a4430'), CL = hex('#ffffff'), CS = hex('#cfe4f6');
  def('pb-village-sky', 'Sky, soft day blue', 'sky', 'skies', S, (a) => sky(a, [[26, '#62b4ee'], [24, '#86c8f4'], [22, '#b0dcf8'], [63, '#daf0fa']]));
  def('pb-village-cloud-a', 'White cloud, soft, middle bump', 'far', 'clouds', S, (a) => cloud(a, 0, 24, 36, CL, CS, 0));
  def('pb-village-cloud-b', 'White cloud, soft, small', 'far', 'clouds', S, (a) => cloud(a, 0, 40, 24, CL, CS, 1));
  def('pb-village-mountains', 'Far mountains, snow caps, pale blue', 'far', 'mountains', S, (a) => { for (const [cx, top, s] of [[150, 46, 1.3], [196, 38, 1.1], [100, 56, 1.5]]) mount(a, cx, top, 84, s, T('#c4dcec', '#b0d0e6', '#9cc0dc'), 7, T('#f4fbff', '#d8e8f6')); });
  def('pb-village-far-hills', 'Far hills, pale green', 'far', 'ground', S, (a) => land(a, prof(74, 6, 1.1, 6, 0.03), hex('#9ad0a8'), hex('#b4e0b8')));
  def('pb-village-meadow', 'Meadow with rolling top', 'mid', 'ground', S, (a) => {
    land(a, prof(86, 5, 3.3, 5, 0.04), G[1], G[0]);
    a.rect(0, 100, W, 35, G[1]);
    for (const [x, y] of [[150, 108], [170, 120], [30, 112], [200, 104], [120, 98]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 5, y + 2, 2, 1, G[2]); }
  });
  def('pb-village-path', 'Winding dirt path', 'mid', 'ground', S, (a) => { poly(a, [[92, 135], [132, 135], [100, 112], [78, 100], [64, 94], [60, 94], [66, 102], [80, 114]], hex('#ecd8a0')); a.line(132, 135, 100, 112, hex('#c4a870')); a.line(100, 112, 78, 100, hex('#c4a870')); });
  def('pb-village-windmill', 'Windmill', 'mid', 'buildings', S, (a, f) => {
    poly(a, [[46, 94], [66, 94], [62, 58], [50, 58]], WL[1]); poly(a, [[58, 94], [66, 94], [62, 58], [58, 58]], WL[2]); a.line(46, 94, 50, 58, WL[0]);
    poly(a, [[48, 58], [64, 58], [56, 48]], hex('#d8503e')); poly(a, [[57, 58], [64, 58], [56, 48]], hex('#9a2c34'));
    a.rect(54, 86, 4, 8, TR); a.rect(54, 68, 4, 4, IRON); a.rect(55, 69, 2, 2, hex('#ffe9a0'));
    poly(a, [[66, 96], [84, 104], [66, 104], [48, 96]], G[2]);
    const ang = ((f >> 3) % 4) * (Math.PI / 8);
    for (let k = 0; k < 4; k++) { const th = ang + k * Math.PI / 2, ex = Math.round(56 + Math.cos(th) * 20), ey = Math.round(60 + Math.sin(th) * 20), nx = -Math.sin(th), ny = Math.cos(th); a.line(56, 60, ex, ey, TR); for (let q = 6; q <= 20; q += 1) { const bx = 56 + Math.cos(th) * q, by = 60 + Math.sin(th) * q; a.line(bx, by, bx + nx * 4, by + ny * 4, q % 4 === 0 ? hex('#c8b898') : hex('#fff4d8')); } a.line(56, 60, ex, ey, TR); }
    a.rect(55, 59, 3, 3, IRON);
  });
  const cot = (a, x, y, w, h, R, o) => { poly(a, [[x + w, y], [x + w + 9, y + 4], [x + 4, y + 4], [x, y]], G[2]); house(a, x, y, w, h, WL, R, o); };
  def('pb-village-cottage-red', 'Cottage, red roof', 'mid', 'buildings', S, (a, f) => { cot(a, 112, 96, 20, 11, T('#ff9a7a', '#d8503e', '#9a2c34'), { chim: 1 }); smoke(a, 127, 74, f, 0, CL, CS); });
  def('pb-village-cottage-blue', 'Cottage, blue roof', 'mid', 'buildings', S, (a) => cot(a, 150, 100, 24, 13, T('#8ac4f0', '#3e7ec8', '#27508c'), { door: 14, wx: 4 }));
  def('pb-village-cottage-yellow', 'Cottage, yellow roof', 'mid', 'buildings', S, (a, f) => { cot(a, 192, 96, 18, 10, T('#ffd86a', '#e0a030', '#9a6a1c'), { chim: 1 }); smoke(a, 205, 74, f, 2, CL, CS); });
  def('pb-village-tree-small', 'Round tree, small', 'mid', 'trees', S, (a) => tree(a, 140, 98, 6, G, TR, 6));
  def('pb-village-tree-medium', 'Round tree, medium', 'mid', 'trees', S, (a) => tree(a, 182, 102, 7, G, TR, 6));
  def('pb-village-tree-large', 'Round tree, large', 'mid', 'trees', S, (a) => tree(a, 224, 100, 8, G, TR, 7));
  def('pb-village-pine', 'Pine, green', 'mid', 'trees', S, (a) => pine(a, 90, 92, 14, G, TR));
  def('pb-village-bird', 'Bird, slate blue', 'near', 'animals', S, (a, f) => bird(a, 0, 30, f, 0, hex('#3a5a8a')));
  def('pb-village-bird-b', 'Bird, slate blue, other wingbeat', 'near', 'animals', S, (a, f) => bird(a, 0, 30, f, 1, hex('#3a5a8a')));
  def('pb-village-hedge', 'Dark hedge with flowers', 'front', 'foreground', S, (a) => {
    land(a, prof(126, 3, 2, 3, 0.2), DK);
    for (const [x, y, c] of [[12, 124, '#ff7a9a'], [30, 126, '#ffe066'], [52, 125, '#ff7a9a'], [70, 127, '#ffe066']]) a.put(x, y, hex(c));
  });
  def('pb-village-fence', 'Dark fence', 'front', 'structures', S, (a) => { for (let x = 150; x < 240; x += 9) { a.rect(x, 114, 2, 14, DK); } a.rect(146, 117, 94, 2, DK); a.rect(146, 122, 94, 1, DK); });
}

// ================= forest path =================
{
  const S = 'rb-forest-path', G = T('#a0dc6c', '#4ea04a', '#2c6a3e'), B = T('#b08c62', '#6e4c38', '#46302c'), DK = hex('#0e2418'), P1 = hex('#a6d296'), P2 = hex('#6c9c6c');
  def('pb-forest-sky', 'Forest light, pale yellow green', 'sky', 'skies', S, (a) => sky(a, [[44, '#f6f9c8'], [28, '#e0f2b6'], [63, '#c6e6a6']]));
  def('pb-forest-far-trunks', 'Far tree trunks, pale row', 'far', 'trees', S, (a) => { for (const [x, w] of [[22, 6], [50, 4], [74, 7], [106, 4], [124, 5], [150, 4], [170, 7], [200, 5], [228, 6]]) { a.rect(x, 0, w, 96, P1); a.rect(x + w - 2, 0, 2, 96, hex('#94c488')); } });
  def('pb-forest-far-canopy', 'Far leaf canopy, pale', 'far', 'trees', S, (a) => canopy(a, 30, 10, P1, 2));
  def('pb-forest-mid-trunks', 'Tree trunks, soft green row', 'far', 'trees', S, (a) => { for (const [x, w] of [[36, 8], [94, 6], [158, 6], [212, 9]]) { a.rect(x, 0, w, 98, P2); a.rect(x, 0, 2, 98, hex('#82b27c')); } });
  def('pb-forest-mid-canopy', 'Leaf canopy, soft green', 'far', 'trees', S, (a) => canopy(a, 21, 11, P2, 5));
  def('pb-forest-ground', 'Forest floor, grass', 'mid', 'ground', S, (a) => {
    a.rect(0, 94, W, 41, G[1]); a.rect(0, 94, W, 2, hex('#84c672'));
    for (const [x, y] of [[30, 108], [80, 118], [196, 112], [222, 124], [90, 102], [170, 102]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 4, y + 2, 2, 1, G[2]); }
  });
  def('pb-forest-path', 'Sandy path running away', 'mid', 'ground', S, (a) => {
    poly(a, [[98, 135], [178, 135], [142, 108], [128, 97], [123, 94], [118, 94], [120, 100], [114, 112]], hex('#e6d29c'));
    a.line(178, 135, 142, 108, hex('#bfa46c')); a.line(142, 108, 128, 97, hex('#bfa46c'));
    for (const [x, y, w] of [[122, 118, 10], [136, 126, 14], [124, 104, 5]]) a.rect(x, y, w, 1, hex('#bfa46c'));
  });
  def('pb-forest-trunk-a', 'Tall tree trunk with a branch stub', 'mid', 'trees', S, (a) => { trunk(a, 60, 12, 0, 104, B, G[2]); a.rect(72, 34, 10, 3, B[1]); a.rect(80, 30, 2, 5, B[1]); a.rect(72, 36, 10, 1, B[2]); });
  def('pb-forest-trunk-b', 'Tall tree trunk, thick', 'mid', 'trees', S, (a) => trunk(a, 184, 15, 0, 110, B, G[2]));
  def('pb-forest-canopy', 'Leaf canopy, green', 'mid', 'trees', S, (a) => {
    canopy(a, 11, 12, G[1], 9);
    for (const [x, y] of [[20, 8], [52, 12], [96, 6], [140, 10], [176, 7], [214, 12]]) { a.rect(x, y, 5, 1, G[0]); a.rect(x + 2, y + 2, 4, 1, G[0]); a.rect(x + 12, y + 5, 4, 1, G[2]); }
  });
  def('pb-forest-signpost', 'Wooden signpost, two arrows', 'near', 'structures', S, (a) => {
    a.rect(160, 88, 2, 20, B[1]); a.rect(161, 88, 1, 20, B[2]); a.rect(156, 90, 14, 4, B[0]); a.rect(156, 93, 14, 1, B[1]); a.rect(170, 91, 2, 2, B[0]); a.rect(152, 97, 12, 4, B[0]); a.rect(152, 100, 12, 1, B[1]); a.rect(150, 98, 2, 2, B[0]);
    a.rect(159, 91, 7, 1, B[2]); a.rect(155, 98, 6, 1, B[2]); a.rect(158, 108, 9, 1, G[2]);
  });
  const shroom = (a, x, y, s) => { a.rect(x, y - 2, 1 + (s > 2 ? 1 : 0), 3, HLT); a.rect(x - s + 1, y - 3 - (s >> 1), s * 2, 1 + (s >> 1), hex('#e8484e')); a.rect(x - s + 2, y - 4 - (s >> 1), s * 2 - 2, 1, hex('#ff7a6a')); a.put(x, y - 3, HLT); a.put(x + s - 1, y - 2 - (s >> 1), hex('#a82a3a')); };
  def('pb-forest-mushroom-large', 'Red mushroom', 'near', 'plants', S, (a) => shroom(a, 172, 110, 3));
  def('pb-forest-mushroom-small', 'Red mushroom, small', 'near', 'plants', S, (a) => shroom(a, 178, 113, 2));
  def('pb-forest-leaves', 'Falling leaves', 'near', 'weather', S, (a, f) => { for (let i = 0; i < 5; i++) { const p = ((f >> 2) + i * 9) % 30, x = 88 + i * 17 + [0, 1, 2, 1][p % 4]; a.rect(x, 26 + p * 3, 2, 1, i % 2 ? hex('#ffd86a') : G[0]); } });
  const fly = (a, f, x, y, k, c) => { const p = ((f >> 2) + k) % 6, bx = x + [0, 2, 4, 5, 3, 1][p], by = y - [0, 1, 3, 2, 3, 1][p]; a.put(bx, by, hex(c)); if (p % 2) { a.put(bx - 1, by - 1, hex(c)); a.put(bx + 1, by - 1, hex(c)); } else { a.put(bx - 1, by, hex(c)); a.put(bx + 1, by, hex(c)); } };
  def('pb-forest-butterfly-white', 'Butterfly, white', 'near', 'animals', S, (a, f) => fly(a, f, 110, 70, 0, '#ffffff'));
  def('pb-forest-butterfly-yellow', 'Butterfly, yellow', 'near', 'animals', S, (a, f) => fly(a, f, 138, 84, 3, '#ffd86a'));
  def('pb-forest-front-trunk', 'Dark trunk with a leafy bough', 'front', 'foreground', S, (a) => { a.rect(0, 0, 14, H, DK); a.rect(14, 40, 3, 60, DK); poly(a, [[14, 52], [40, 44], [52, 46], [40, 48], [14, 60]], DK); disc(a, 50, 44, 7, DK); disc(a, 40, 40, 5, DK); });
  const ferns = (a, list) => { for (const [x, h, w] of list) { poly(a, [[x, 135], [x + w, 135], [x + w + 4, 135 - h], [x + (w >> 1), 135 - (h >> 1)]], DK); poly(a, [[x - 2, 135], [x + 4, 135], [x - 5, 135 - h + 3]], DK); } };
  def('pb-forest-front-ferns-left', 'Dark ferns, left clump', 'front', 'foreground', S, (a) => ferns(a, [[16, 18, 10], [30, 10, 8], [44, 6, 6]]));
  def('pb-forest-front-ferns-right', 'Dark ferns, right clump', 'front', 'foreground', S, (a) => ferns(a, [[212, 14, 10], [226, 22, 12], [196, 8, 7]]));
  def('pb-forest-front-strip', 'Dark ground edge', 'front', 'foreground', S, (a) => a.rect(0, 131, W, 4, DK));
}

// ================= snowy mountain pass =================
{
  const S = 'rb-snow-pass', R = T('#98a2c8', '#5e6a96', '#3e486e'), DK = hex('#141c3c'), SN = T('#ffffff', '#dfe8fa', '#b8c8ea'), PG = T('#6aa89a', '#2e6a6a', '#1c4454'), CL = hex('#e8f0fc'), CS = hex('#b4c6ec');
  const ledges = (a, list) => { for (const [x, y, w] of list) { a.rect(x, y, w, 2, SN[0]); a.rect(x + 2, y + 2, w - 3, 1, SN[1]); } };
  def('pb-snow-sky', 'Sky, cold blue', 'sky', 'skies', S, (a) => sky(a, [[26, '#4668c0'], [24, '#6686d4'], [24, '#8eaae6'], [61, '#c0d2f4']]));
  def('pb-snow-cloud-a', 'Pale cloud, long', 'far', 'clouds', S, (a) => cloud(a, 0, 22, 40, CL, CS, 2));
  def('pb-snow-cloud-b', 'Pale cloud, small', 'far', 'clouds', S, (a) => cloud(a, 0, 44, 26, CL, CS, 1));
  def('pb-snow-far-mountains', 'Far mountains, snow caps, pale lilac', 'far', 'mountains', S, (a) => { for (const [cx, top, s] of [[104, 50, 1.2], [142, 42, 1.0], [170, 58, 1.4]]) mount(a, cx, top, 100, s, T('#c6d4f2', '#b2c4ea', '#9eb2e0'), 9, T('#f2f6ff', '#d6e0f6')); });
  def('pb-snow-peak-left', 'Snowy peak', 'far', 'mountains', S, (a) => { mount(a, 28, 18, 104, 1.25, R, 30, SN); ledges(a, [[20, 62, 10], [44, 80, 12], [8, 88, 8]]); });
  def('pb-snow-peak-right', 'Snowy peak, taller', 'far', 'mountains', S, (a) => { mount(a, 216, 10, 104, 1.1, R, 34, SN); ledges(a, [[204, 56, 9], [226, 76, 10]]); });
  def('pb-snow-ground', 'Snow ground, banded, with footprints', 'mid', 'ground', S, (a) => {
    a.rect(0, 100, W, 35, SN[1]); land(a, prof(100, 3, 2, 8, 0.03), SN[0], null, 112); a.rect(0, 118, W, 17, SN[2]); land(a, prof(118, 2, 6, 10, 0.04), SN[1], null, 122);
    for (const [x, y] of [[116, 102], [104, 108], [99, 112], [86, 120], [78, 126]]) a.rect(x, y, 3, 1, SN[2]);
  });
  const flag = (a, f, x, y, h, k) => { a.rect(x, y - h, 1, h, DK); const w = ((f >> 2) + k) % 3; a.rect(x + 1, y - h, 4 + (h > 9 ? 2 : 0), 3, hex('#e8484e')); a.put(x + 4 + (h > 9 ? 2 : 0), y - h + (w === 1 ? 0 : 2), SN[1]); if (w === 2) a.rect(x + 2, y - h + 3, 3, 1, hex('#e8484e')); a.rect(x + 1, y + 1, 6, 1, SN[2]); };
  def('pb-snow-flag-short', 'Trail marker flag, short', 'mid', 'structures', S, (a, f) => flag(a, f, 122, 98, 7, 0));
  def('pb-snow-flag-medium', 'Trail marker flag, medium', 'mid', 'structures', S, (a, f) => flag(a, f, 110, 104, 10, 1));
  def('pb-snow-flag-tall', 'Trail marker flag, tall', 'near', 'structures', S, (a, f) => flag(a, f, 92, 114, 14, 2));
  def('pb-snow-cabin', 'Log cabin with a snowy roof', 'mid', 'buildings', S, (a, f) => {
    poly(a, [[176, 106], [190, 112], [158, 112], [150, 106]], SN[2]);
    house(a, 150, 106, 26, 12, T('#b8845a', '#8a5a3c', '#5e3a30'), [SN[0], SN[0], SN[1]], { chim: 1, door: 4, wx: 15, rh: 9 });
    smoke(a, 170, 80, f, 0, SN[0], CS);
    a.rect(165, 110, 6, 1, hex('#ffe9a0'));
  });
  const spine = (a, x, y, h) => { pine(a, x, y, h, PG, DK); for (let k = 0; k < 3; k++) a.rect(x - 1 - k, y - h + k * (Math.floor((h - 3) / 3)) + 1, 2 + k, 1, SN[0]); a.rect(x + 2, y, 8, 1, SN[2]); };
  def('pb-snow-pine-tall', 'Snowy pine, tall', 'mid', 'trees', S, (a) => spine(a, 186, 108, 22));
  def('pb-snow-pine-medium', 'Snowy pine, medium', 'mid', 'trees', S, (a) => spine(a, 138, 106, 18));
  def('pb-snow-pine-small', 'Snowy pine, small', 'mid', 'trees', S, (a) => spine(a, 60, 104, 16));
  def('pb-snow-pine-short', 'Snowy pine, short', 'mid', 'trees', S, (a) => spine(a, 200, 104, 15));
  def('pb-snow-snowfall', 'Falling snow', 'near', 'weather', S, (a, f) => { for (let i = 0; i < 34; i++) { const x = Math.floor(hash(i, 2) * W) + ((((f >> 3) + i) % 2)), y = (Math.floor(hash(i, 7) * H) + (f >> 1) * (1 + (i % 2))) % H; a.put(x, y, i % 3 ? SN[0] : SN[1]); } });
  def('pb-snow-front-rock-left', 'Dark rock with a snow cap, left', 'front', 'rocks', S, (a) => { poly(a, [[0, 110], [22, 112], [40, 122], [52, 135], [0, 135]], DK); a.line(0, 109, 22, 111, SN[0]); a.line(22, 111, 40, 121, SN[0]); a.line(0, 110, 22, 112, SN[2]); });
  def('pb-snow-front-rock-right', 'Dark rock with a snow cap, right', 'front', 'rocks', S, (a) => { poly(a, [[186, 135], [204, 124], [228, 120], [240, 122], [240, 135]], DK); a.line(204, 123, 228, 119, SN[0]); a.line(228, 119, 240, 121, SN[0]); });
}

// ================= lantern wood =================
{
  const S = 'rb-lantern-wood', DK = hex('#0a0716'), TR = T('#5a4a8e', '#2a2048', '#1a1432'), GR = T('#6254a0', '#3c3068', '#2a2250'), P = hex('#6a5ca6'), LN = hex('#ffd86a');
  def('pb-lantern-sky', 'Night sky, purple', 'sky', 'skies', S, (a) => sky(a, [[28, '#282056'], [26, '#3a3074'], [24, '#564894'], [57, '#7666b0']]));
  def('pb-lantern-moon', 'Full moon with a halo', 'sky', 'sun-moon', S, (a) => { disc(a, 172, 38, 21, hex('#8a7cc0')); disc(a, 172, 38, 16, hex('#fff6d8')); a.rect(164, 32, 4, 2, hex('#e4dcc0')); a.rect(176, 42, 5, 3, hex('#e4dcc0')); a.rect(170, 48, 2, 1, hex('#e4dcc0')); });
  def('pb-lantern-stars', 'Twinkling stars', 'sky', 'skies', S, (a, f) => stars(a, [[20, 10], [44, 22], [70, 8], [96, 18], [124, 6], [214, 14], [230, 30], [106, 34], [30, 38]], f, HLT, hex('#9a8cd0')));
  // the far trees differ only in height, so one tall tree is placed lower for the short ones and the ground hides the rest
  def('pb-lantern-far-tree', 'Far bare tree, pale purple', 'far', 'trees', S, (a) => { const x = 18, h = 50; a.rect(x, 96 - h, 3, h, P); limb(a, x + 1, 96 - h + 12, x - 8, 96 - h + 2, 1, P); limb(a, x + 1, 96 - h + 8, x + 9, 96 - h - 2, 1, P); limb(a, x + 1, 96 - h + 20, x + 7, 96 - h + 12, 1, P); a.rect(x - 8, 96 - h, 1, 3, P); });
  def('pb-lantern-mist', 'Mist band, purple', 'far', 'weather', S, (a) => { a.rect(0, 88, 70, 2, hex('#8a7cc0')); a.rect(10, 87, 34, 1, hex('#8a7cc0')); });
  def('pb-lantern-ground', 'Wood floor at night, purple', 'mid', 'ground', S, (a) => { land(a, prof(96, 3, 2, 8, 0.04), GR[1], GR[0]); a.rect(0, 110, W, 25, GR[2]); land(a, prof(110, 2, 4, 10, 0.05), GR[1], null, 114); });
  def('pb-lantern-path', 'Path at night, lilac', 'mid', 'ground', S, (a) => { poly(a, [[84, 135], [150, 135], [128, 116], [134, 104], [126, 97], [120, 97], [122, 104], [106, 118]], hex('#6a5c9c')); a.line(150, 135, 128, 116, GR[0]); a.line(128, 116, 134, 104, GR[0]); });
  def('pb-lantern-glow', 'Lantern glow, rose', 'mid', 'lights', S, (a, f) => glow(a, 52, 61, 12, hex('#9a6a86'), hex('#6c5494'), f, 0));
  const bare = (a, x, base, h, dir) => {
    poly(a, [[x + 14, base], [x + 34, base + 9], [x + 12, base + 9], [x, base]], GR[2]);
    poly(a, [[x - 2, base], [x + 12, base], [x + 8 + dir * 3, base - (h >> 1)], [x + 7 + dir * 6, base - h], [x + 2 + dir * 6, base - h], [x + 1 + dir * 3, base - (h >> 1)]], TR[1]);
    a.line(x - 1, base - 1, x + 1 + dir * 3, base - (h >> 1), TR[0]); a.line(x + 1 + dir * 3, base - (h >> 1), x + 2 + dir * 6, base - h, TR[0]);
    const tx = x + 4 + dir * 6, ty = base - h;
    limb(a, tx, ty + 14, tx - 22 * dir, ty + 2, 3, TR[1]); limb(a, tx - 22 * dir, ty + 2, tx - 28 * dir, ty - 8, 2, TR[1]); limb(a, tx - 12 * dir, ty + 8, tx - 14 * dir, ty - 6, 1, TR[1]);
    limb(a, tx, ty + 2, tx + 18 * dir, ty - 10, 3, TR[1]); limb(a, tx + 18 * dir, ty - 10, tx + 20 * dir, ty - 20, 1, TR[1]); limb(a, tx + 8 * dir, ty - 4, tx + 4 * dir, ty - 16, 2, TR[1]); limb(a, tx, ty + 24, tx + 20 * dir, ty + 16, 2, TR[1]);
    a.rect(x + 4, base - 14, 2, 3, TR[2]); a.rect(x + 6, base - 30, 1, 4, TR[2]);
  };
  def('pb-lantern-tree-left', 'Bare tree, leaning left', 'mid', 'trees', S, (a) => bare(a, 64, 102, 70, -1));
  def('pb-lantern-tree-right', 'Bare tree, leaning right', 'mid', 'trees', S, (a) => bare(a, 176, 106, 76, 1));
  const lant = (a, f, x, y, k) => { a.rect(x, y - 6, 1, 6, DK); a.rect(x - 2, y, 5, 1, DK); a.rect(x - 2, y + 1, 5, 6, DK); a.rect(x - 1, y + 2, 3, 4, (Math.floor(f / 3) + k) % 5 ? LN : FL[1]); a.put(x, y + 3, HLT); a.rect(x - 1, y + 7, 3, 1, DK); };
  def('pb-lantern-hanging', 'Hanging lantern', 'near', 'lights', S, (a, f) => lant(a, f, 52, 52, 0));
  def('pb-lantern-post', 'Lantern on a post', 'near', 'lights', S, (a, f) => { a.rect(150, 86, 1, 20, DK); a.rect(148, 106, 5, 1, DK); lant(a, f, 150, 84, 1); });
  def('pb-lantern-owl', 'Owl, blinking', 'near', 'animals', S, (a, f) => {
    a.rect(203, 70, 7, 9, hex('#8a6a5a')); a.rect(203, 70, 7, 2, hex('#b08c70')); a.put(203, 69, hex('#8a6a5a')); a.put(209, 69, hex('#8a6a5a')); a.rect(205, 75, 3, 4, hex('#d8c4a0'));
    if (f % 40 < 36) { a.rect(204, 72, 2, 2, LN); a.rect(207, 72, 2, 2, LN); a.put(205, 73, DK); a.put(208, 73, DK); } else { a.rect(204, 73, 2, 1, DK); a.rect(207, 73, 2, 1, DK); }
  });
  def('pb-lantern-mushroom', 'Glowing mushroom, teal', 'near', 'plants', S, (a, f) => { const x = 58, y = 104, on = (f >> 3) % 4 !== 0; a.rect(x, y - 2, 1, 2, hex('#c8c0e8')); a.rect(x - 2, y - 4, 5, 2, on ? hex('#7af0e0') : hex('#3aa8a8')); a.rect(x - 1, y - 5, 3, 1, on ? hex('#d0fff4') : hex('#7af0e0')); });
  def('pb-lantern-fireflies', 'Fireflies, gold', 'near', 'animals', S, (a, f) => { for (let i = 0; i < 8; i++) { const on = ((f >> 2) + i * 4) % 10; if (on < 5) a.put(100 + Math.floor(hash(i, 3) * 60), 50 + Math.floor(hash(i, 9) * 40) + (on >> 1), LN); } });
  def('pb-lantern-front-trunk', 'Dark trunk with a branch', 'front', 'foreground', S, (a) => { a.rect(226, 0, 14, H, DK); poly(a, [[226, 30], [204, 18], [196, 20], [226, 44]], DK); });
  def('pb-lantern-front-grass', 'Dark ground edge with grass', 'front', 'foreground', S, (a) => {
    a.rect(0, 130, W, 5, DK);
    for (const [x, h] of [[4, 12], [10, 18], [16, 9], [24, 14], [180, 8], [190, 14], [212, 18], [220, 10], [40, 6]]) { a.line(x, 132, x - 2, 132 - h, DK); a.line(x + 1, 132, x + 3, 132 - h + 3, DK); }
  });
  def('pb-lantern-front-bush', 'Dark bush with blinking eyes', 'front', 'foreground', S, (a, f) => {
    disc(a, 22, 124, 12, DK); disc(a, 8, 126, 9, DK);
    if (f % 56 < 50) { a.rect(16, 120, 3, 3, HLT); a.rect(23, 120, 3, 3, HLT); a.put(17 + ((f >> 5) % 2), 121, DK); a.put(24 + ((f >> 5) % 2), 121, DK); } else { a.rect(16, 121, 3, 1, GR[0]); a.rect(23, 121, 3, 1, GR[0]); }
  });
}

// ================= swamp =================
{
  const S = 'rb-swamp', DK = hex('#0c1a18'), WT = T('#6e9e72', '#3c6c5c', '#264c4a'), B = T('#7a7a58', '#464a3c', '#2c302c'), MS = hex('#6e9c58'), FF = hex('#eaff8a'), FT = hex('#6c8e62');
  def('pb-swamp-sky', 'Sky, murky green', 'sky', 'skies', S, (a) => sky(a, [[26, '#30544a'], [24, '#446c56'], [22, '#628660'], [63, '#84a06c']]));
  def('pb-swamp-moon', 'Hazy moon, pale green', 'sky', 'sun-moon', S, (a) => { disc(a, 150, 26, 11, hex('#a8c088')); disc(a, 150, 26, 8, hex('#dcecaa')); });
  const droop = (a, x, w) => { a.rect(x, 40, w, 50, FT); disc(a, x + 2, 44, 10, FT); a.rect(x - 8, 44, 1, 12, FT); a.rect(x + 9, 46, 1, 9, FT); a.rect(x - 4, 50, 1, 10, FT); };
  def('pb-swamp-far-tree-thin', 'Far drooping tree, thin trunk', 'far', 'trees', S, (a) => droop(a, 112, 4));
  def('pb-swamp-far-tree', 'Far drooping tree', 'far', 'trees', S, (a) => droop(a, 84, 5));
  def('pb-swamp-far-tree-thick', 'Far drooping tree, thick trunk', 'far', 'trees', S, (a) => droop(a, 138, 6));
  def('pb-swamp-far-bank', 'Far bank, dull green', 'far', 'ground', S, (a) => land(a, prof(84, 3, 1, 8, 0.04), hex('#4c7050'), hex('#648a58')));
  def('pb-swamp-water', 'Swamp water', 'mid', 'water', S, (a, f) => { water(a, 0, 92, W, 43, WT, f, 3, 6); a.rect(0, 91, W, 1, hex('#2c4c40')); });
  def('pb-swamp-fog', 'Low fog band, green', 'mid', 'weather', S, (a) => { a.rect(0, 86, 60, 2, hex('#98b682')); a.rect(8, 85, 30, 1, hex('#98b682')); });
  const crook = (a, f, x, top, lean) => {
    poly(a, [[x, 98], [x + 8, 98], [x + 6 + lean, top + 30], [x + 8 + lean * 2, top], [x + 3 + lean * 2, top], [x + lean, top + 30]], B[1]); a.line(x, 98, x + lean, top + 30, B[0]); a.line(x + lean, top + 30, x + 3 + lean * 2, top, B[0]); a.rect(x - 3, 96, 14, 2, B[2]);
    poly(a, [[x + 4 + lean * 2, top + 6], [x + 30 + lean * 2, top - 4], [x + 34 + lean * 2, top - 2], [x + 6 + lean * 2, top + 10]], B[1]); poly(a, [[x + 4 + lean * 2, top + 10], [x - 18 + lean * 2, top + 2], [x - 20 + lean * 2, top + 4], [x + 3 + lean * 2, top + 14]], B[1]);
    ell(a, x + 6 + lean * 2, top - 2, 26, 7, hex('#3a5c44')); ell(a, x + 2 + lean * 2, top - 4, 18, 4, hex('#4e7450'));
    for (let i = -22; i <= 30; i += 6) { const len = 6 + Math.floor(hash(i, x) * 12), sw = ((f >> 4) + i) % 2 ? 0 : 1; a.rect(x + 6 + lean * 2 + i, top + 3, 1, len - 3, MS); a.rect(x + 6 + lean * 2 + i + sw, top + len, 1, 3, MS); }
  };
  def('pb-swamp-tree-left', 'Crooked tree with hanging moss, tall', 'mid', 'trees', S, (a, f) => crook(a, f, 26, 34, 4));
  def('pb-swamp-tree-right', 'Crooked tree with hanging moss', 'mid', 'trees', S, (a, f) => crook(a, f, 118, 46, -3));
  def('pb-swamp-glow', 'Lantern glow, moss green', 'mid', 'lights', S, (a, f) => glow(a, 211, 72, 12, hex('#8a9a5a'), hex('#6c8a58'), f, 0));
  def('pb-swamp-hut', 'Stilt hut with a lantern', 'mid', 'buildings', S, (a, f) => {
    for (const x of [172, 186, 200]) { a.rect(x, 80, 2, 18, B[2]); a.rect(x, 98, 2, 6, hex('#2c4c40')); }
    a.rect(166, 78, 44, 3, B[0]); a.rect(166, 80, 44, 1, B[2]);
    a.rect(170, 60, 32, 18, B[1]); a.rect(170, 60, 2, 18, B[0]); a.rect(198, 60, 4, 18, B[2]); for (const y of [66, 72]) a.rect(172, y, 26, 1, B[2]);
    poly(a, [[164, 61], [208, 61], [196, 48], [176, 48]], hex('#8a7a4a')); poly(a, [[188, 61], [208, 61], [196, 48], [188, 48]], hex('#5e5238')); a.rect(176, 48, 20, 1, hex('#b8a866'));
    a.rect(176, 66, 6, 12, B[2]); a.rect(187, 65, 7, 6, IRON); a.rect(188, 66, 5, 4, hex('#ffd86a')); a.rect(190, 66, 1, 4, IRON);
    a.rect(204, 64, 8, 1, B[2]); a.rect(210, 65, 1, 4, IRON); a.rect(209, 69, 4, 5, IRON); a.rect(210, 70, 2, 3, (f >> 2) % 5 ? hex('#ffe9a0') : hex('#ffb02e'));
    for (let y = 80; y < 98; y += 3) a.rect(160, y, 5, 1, B[0]); a.rect(159, 78, 1, 20, B[2]); a.rect(165, 80, 1, 18, B[2]);
    for (const [y, w, o] of [[100, 6, 0], [104, 4, 1], [108, 5, -1]]) a.rect(207 + o + (((f >> 3) + y) % 2), y, w, 1, hex('#ffd86a'));
  });
  const pad = (a, x, y, fl) => { ell(a, x, y, 5, 1, hex('#5a9a4c')); a.rect(x - 3, y - 1, 5, 1, hex('#7cbc5c')); a.put(x + 2, y, WT[1]); if (fl) { a.rect(x - 1, y - 2, 2, 1, hex('#ffb0d0')); a.put(x, y - 3, HLT); } };
  def('pb-swamp-lily-flower', 'Lily pad with a flower', 'near', 'plants', S, (a) => pad(a, 70, 108, 1));
  def('pb-swamp-lily', 'Lily pad', 'near', 'plants', S, (a) => pad(a, 96, 116, 0));
  def('pb-swamp-bubble', 'Bubble popping on water', 'near', 'water', S, (a, f) => { const x = 84, p = f % 36; if (p < 6) a.put(x, 112, WT[0]); else if (p < 12) a.rect(x, 111, 2, 2, WT[0]); else if (p < 16) { a.rect(x - 2, 112, 2, 1, WT[0]); a.rect(x + 2, 112, 2, 1, WT[0]); } });
  def('pb-swamp-fireflies', 'Fireflies, green', 'near', 'animals', S, (a, f) => { for (let i = 0; i < 10; i++) { const on = ((f >> 2) + i * 5) % 11; if (on < 5) { const x = 60 + Math.floor(hash(i, 4) * 130), y = 52 + Math.floor(hash(i, 6) * 40) + (on >> 1); a.put(x, y, FF); if (on === 2) star(a, x, y, FF, hex('#a8c86a')); } } });
  def('pb-swamp-front-strip', 'Dark bank edge', 'front', 'foreground', S, (a) => a.rect(0, 129, W, 6, DK));
  const reeds = (a, list) => { for (const [x, h, c] of list) { a.line(x, 132, x + (c ? 1 : -2), 132 - h, DK); if (c) a.rect(x, 132 - h - 1, 3, 7, DK); else a.line(x + 1, 132, x + 4, 132 - h + 4, DK); } };
  def('pb-swamp-front-reeds-left', 'Dark reeds and cattails, left clump', 'front', 'foreground', S, (a) => reeds(a, [[6, 34, 1], [12, 24, 0], [18, 40, 1], [26, 18, 0]]));
  def('pb-swamp-front-reeds-right', 'Dark reeds and cattails, right clump', 'front', 'foreground', S, (a) => reeds(a, [[204, 22, 0], [214, 38, 1], [222, 28, 0], [232, 44, 1], [236, 20, 0]]));
  def('pb-swamp-front-reed', 'Dark reed, single', 'front', 'foreground', S, (a) => reeds(a, [[110, 10, 0]]));
  def('pb-swamp-front-vine', 'Hanging vine, dark', 'front', 'foreground', S, (a) => { for (let y = 0; y < 30; y += 2) a.rect(232 + [0, 1, 1, 0, -1][(y >> 1) % 5], y, 2, 2, DK); a.rect(229, 30, 4, 3, DK); });
}

// ---------- the scenes, back to front ----------
const birdsOf = (id, n, hold, x0) => Array.from({ length: n }, (_, i) => drifts(i % 2 ? id + '-b' : id, x0 + i * 13, hold, W + 40, i * 4));
export const SCENES = [
  { id: 'rb-sky-islands', name: 'Sky islands', w: W, h: H, parts: [
    at('pb-islands-sky'), at('pb-islands-far-island-a'), at('pb-islands-far-island-b'), at('pb-islands-far-island-c'),
    drifts('pb-islands-cloud-a', 30, 6), drifts('pb-islands-cloud-b', 170, 6), drifts('pb-islands-cloud-c', 250, 9),
    at('pb-islands-home-island'), at('pb-islands-waterfall'), at('pb-islands-cottage'), at('pb-islands-tree-large'), at('pb-islands-tree-small'),
    at('pb-islands-step-island'), at('pb-islands-pine'), ...birdsOf('pb-islands-bird', 3, 2, 60),
    at('pb-islands-front-cliff'), at('pb-islands-front-tree'),
  ] },
  { id: 'rb-village', name: 'Starter village', w: W, h: H, parts: [
    at('pb-village-sky'), drifts('pb-village-cloud-a', 120, 8), drifts('pb-village-cloud-b', 260, 8),
    at('pb-village-mountains'), at('pb-village-far-hills'), at('pb-village-meadow'), at('pb-village-path'), at('pb-village-windmill'),
    at('pb-village-cottage-red'), at('pb-village-cottage-blue'), at('pb-village-cottage-yellow'),
    at('pb-village-tree-small'), at('pb-village-tree-medium'), at('pb-village-tree-large'), at('pb-village-tree-large', -202, 0), at('pb-village-pine'),
    ...birdsOf('pb-village-bird', 2, 3, 100), at('pb-village-hedge'), at('pb-village-fence'),
  ] },
  { id: 'rb-forest-path', name: 'Forest path', w: W, h: H, parts: [
    at('pb-forest-sky'), at('pb-forest-far-trunks'), at('pb-forest-far-canopy'), at('pb-forest-mid-trunks'), at('pb-forest-mid-canopy'),
    at('pb-forest-ground'), at('pb-forest-path'), at('pb-forest-trunk-a'), at('pb-forest-trunk-b'), at('pb-forest-canopy'),
    at('pb-forest-signpost'), at('pb-forest-mushroom-large'), at('pb-forest-mushroom-small'), at('pb-forest-mushroom-small', -32, 1),
    at('pb-forest-leaves'), at('pb-forest-butterfly-white'), at('pb-forest-butterfly-yellow'),
    at('pb-forest-front-trunk'), at('pb-forest-front-ferns-left'), at('pb-forest-front-ferns-right'), at('pb-forest-front-strip'),
  ] },
  { id: 'rb-snow-pass', name: 'Snowy mountain pass', w: W, h: H, parts: [
    at('pb-snow-sky'), drifts('pb-snow-cloud-a', 60, 10), drifts('pb-snow-cloud-b', 210, 10),
    at('pb-snow-far-mountains'), at('pb-snow-peak-left'), at('pb-snow-peak-right'), at('pb-snow-ground'),
    at('pb-snow-flag-short'), at('pb-snow-flag-medium'), at('pb-snow-flag-tall'), at('pb-snow-cabin'),
    at('pb-snow-pine-medium'), at('pb-snow-pine-tall'), at('pb-snow-pine-short'), at('pb-snow-pine-small'), at('pb-snow-pine-tall', -142, 0),
    at('pb-snow-snowfall'), at('pb-snow-front-rock-left'), at('pb-snow-front-rock-right'),
  ] },
  { id: 'rb-lantern-wood', name: 'Lantern wood', w: W, h: H, parts: [
    at('pb-lantern-sky'), at('pb-lantern-moon'), at('pb-lantern-stars'),
    ...[[18, 50], [46, 38], [84, 46], [116, 34], [146, 42], [204, 48], [228, 36]].map(([x, h]) => at('pb-lantern-far-tree', x - 18, 50 - h)),
    drifts('pb-lantern-mist', 0, 8, 280), drifts('pb-lantern-mist', 140, 8, 280, 4),
    at('pb-lantern-ground'), at('pb-lantern-path'),
    ...[[52, 58, 0], [86, 70, 1], [196, 62, 2], [150, 86, 1]].map(([x, y, k]) => at('pb-lantern-glow', x - 52, y - 58, { t0: fr(3 * k) })),
    at('pb-lantern-tree-left'), at('pb-lantern-tree-right'),
    ...[[52, 52, 0], [86, 64, 1], [196, 56, 2]].map(([x, y, k]) => at('pb-lantern-hanging', x - 52, y - 52, { t0: fr(3 * k) })),
    at('pb-lantern-post'), at('pb-lantern-owl'),
    ...[[58, 104, 0], [98, 110, 2], [172, 110, 1], [206, 112, 3]].map(([x, y, k]) => at('pb-lantern-mushroom', x - 58, y - 104, { t0: fr(8 * k) })),
    at('pb-lantern-fireflies'), at('pb-lantern-front-trunk'), at('pb-lantern-front-grass'), at('pb-lantern-front-bush'),
  ] },
  { id: 'rb-swamp', name: 'Swamp', w: W, h: H, parts: [
    at('pb-swamp-sky'), at('pb-swamp-moon'),
    at('pb-swamp-far-tree'), at('pb-swamp-far-tree-thin'), at('pb-swamp-far-tree-thick'), at('pb-swamp-far-tree-thin', 84, 0), at('pb-swamp-far-tree', 142, 0), at('pb-swamp-far-tree-thin', -98, 0),
    at('pb-swamp-far-bank'), at('pb-swamp-water'), drifts('pb-swamp-fog', 0, 6, 300), drifts('pb-swamp-fog', 150, 6, 300, 3),
    at('pb-swamp-tree-left'), at('pb-swamp-tree-right'), at('pb-swamp-glow'), at('pb-swamp-hut'),
    at('pb-swamp-lily-flower'), at('pb-swamp-lily'), at('pb-swamp-lily', 50, -10), at('pb-swamp-lily-flower', 60, 16), at('pb-swamp-lily', -44, 6),
    at('pb-swamp-bubble'), at('pb-swamp-bubble', 66, 0, { t0: fr(11) }), at('pb-swamp-fireflies'),
    at('pb-swamp-front-strip'), at('pb-swamp-front-reeds-left'), at('pb-swamp-front-reeds-right'), at('pb-swamp-front-reed'), at('pb-swamp-front-vine'),
  ] },
];
export const PIECES = PARTS;

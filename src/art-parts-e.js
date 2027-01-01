// Six of the street worlds in art-rooms-b.js, pulled apart into pieces: the park with a pond, the
// beach boardwalk, the train platform, the harbour, the mountain lookout and the farm.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists, back to front, where
// each piece sits so that stacking them gives the original picture again.
// A scene entry may carry a path for a thing that crosses the frame:
//   path: { dx, wrap, min, minX }
//   f = floor(t * ART_FPS); step = floor(f * dx / ART_FPS), dx in pixels a second (negative goes left)
//   x at time t = min + ((x - min + step) mod wrap); the piece is hidden while that x is under minX.
import { Art, hex, hash, ART_FPS, T, HLT, star } from './art-kit.js';

const W = 240, H = 135;
const IRON = hex('#1a1622'), WHITE = hex('#ffffff');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
// Drawing stops at the frame's edge unless the piece clears `clip` (a peak or a bush that runs
// past the edge is kept whole, so it can be used anywhere).
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; this.clip = [0, 0, W - 1, H - 1]; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (k && (x < k[0] || y < k[1] || x > k[2] || y > k[3])) return; super.put(x - this.ox, y - this.oy, c, a); }
}
// clear whatever `fn` would have drawn
const erase = (a, fn) => { const b = new Off(a.w, a.h, a.ox, a.oy); fn(b); for (let i = 3; i < b.px.length; i += 4) if (b.px[i]) a.px.fill(0, i - 3, i + 1); };

// ---------- the shared shapes, copied from art-rooms-b.js ----------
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
function bricks(a, x, y, w, h, d, l, seed = 1, bw = 10, bh = 5, many = 0.2) {
  for (let j = 0, r = 0; j + bh <= h; j += bh, r++) for (let i = (r % 2) * (bw >> 1) - bw; i < w; i += bw) {
    const k = hash(i * 0.37 + seed, r * 1.3 + seed);
    if (k < many) { for (let q = Math.max(0, i); q < Math.min(w, i + bw); q++) a.put(x + q, y + j + bh - 1, d); if (i + bw - 1 >= 0 && i + bw - 1 < w) a.rect(x + i + bw - 1, y + j, 1, bh, d); } else if (l && k > 0.95) { for (let q = Math.max(0, i + 1); q < Math.min(w, i + bw - 2); q++) a.put(x + q, y + j, l); }
  }
}
function lamp(a, x, y, h, c, on, L = hex('#ffe9a0')) { a.rect(x, y - h, 1, h, c); a.rect(x - 1, y - 1, 3, 1, c); a.rect(x - 2, y - h - 1, 5, 1, c); a.rect(x - 1, y - h - 4, 3, 3, on ? L : c); a.rect(x - 1, y - h - 5, 3, 1, c); }
const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };
function skyline(a, base, c, seed, lo, hi, win, x0 = 0, x1 = W) {
  for (let x = x0, i = 0; x < x1; i++) {
    const w = 8 + Math.floor(hash(i, seed) * 14), h = lo + Math.floor(hash(i, seed + 7) * (hi - lo)), ww = Math.min(w, x1 - x);
    a.rect(x, base - h, ww, h, c); if (hash(i, seed + 2) > 0.6 && ww > 7) a.rect(x + 2, base - h - 3, ww - 5, 3, c);
    if (win) for (let wy = base - h + 3; wy < base - 3; wy += 5) for (let wx = x + 2; wx < x + ww - 2; wx += 4) if (hash(wx, wy + seed) > 0.66) a.rect(wx, wy, 2, 2, win);
    x += w;
  }
}
function awning(a, x, y, w, c1, c2, sh) { if (sh) a.rect(x + 2, y + 6, w, 3, sh); for (let i = 0; i < w; i++) { const c = (i >> 2) % 2 ? c1 : c2; a.rect(x + i, y, 1, 5 + (i % 4 === 1 || i % 4 === 2 ? 1 : 0), c); } a.rect(x, y, w, 1, HLT); }
function bench(a, x, y, c, d) { a.rect(x, y - 6, 16, 2, c); a.rect(x, y - 10, 16, 3, c); a.rect(x, y - 10, 16, 1, HLT); a.rect(x + 1, y - 4, 1, 4, d); a.rect(x + 14, y - 4, 1, 4, d); a.rect(x, y - 5, 16, 1, d); a.rect(x + 3, y, 16, 1, d); }
// one bird of a flock: two held wing shapes and a slow bob; `i` is its place in the flock
function bird(a, f, x, y, c, i) { const by = y + (((f >> 4) + i) % 2), up = ((f >> 2) + i) % 2; a.put(x, by, c); a.put(x - 1, by - (up ? 1 : 0), c); a.put(x + 1, by - (up ? 1 : 0), c); a.put(x - 2, by + (up ? -1 : 1), c); a.put(x + 2, by + (up ? -1 : 1), c); }

// ---------- the list ----------
// Each piece's box in its scene: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'park-sky': [0, 0, 240, 135], 'park-cloud-a': [20, 24, 34, 7], 'park-cloud-b': [160, 14, 28, 7], 'park-skyline': [0, 46, 240, 38], 'park-tree-line': [0, 67, 240, 17], 'park-grass': [0, 84, 240, 51], 'pond': [88, 96, 125, 29], 'duck-white': [114, 104, 54, 5], 'duck-green': [156, 111, 54, 5], 'lily-pad': [186, 105, 9, 3], 'willow': [6, 32, 69, 80], 'wooden-bench': [50, 96, 19, 11], 'park-lamp': [74, 75, 5, 29], 'footpath': [0, 113, 96, 22], 'flower-row': [204, 100, 26, 3], 'park-tree': [217, 71, 19, 25], 'kite': [190, 24, 25, 61], 'park-bushes': [96, 110, 151, 30], 'park-branch': [195, -7, 51, 32], 'dusk-sky': [0, 0, 240, 135], 'low-sun': [47, 65, 27, 27], 'dusk-cloud-a': [60, 26, 40, 7], 'dusk-cloud-b': [200, 42, 26, 7], 'pink-headland': [0, 70, 68, 14], 'dusk-sea': [0, 84, 240, 18], 'sun-glitter': [52, 86, 18, 13], 'wheel-pier': [150, 90, 90, 12], 'ferris-wheel': [160, 20, 65, 71], 'boardwalk-deck': [0, 102, 240, 33], 'white-railing': [0, 90, 240, 12], 'ice-stand': [18, 64, 61, 54], 'boardwalk-lamp': [117, 55, 8, 55], 'lamp-string': [66, 61, 50, 12], 'teal-bench': [136, 102, 19, 11], 'dusk-gull-a': [98, 29, 5, 4], 'dusk-gull-b': [98, 33, 5, 4], 'boardwalk-edge': [0, 131, 240, 4], 'mooring-post': [9, 110, 8, 22], 'rope-short': [16, 116, 84, 9], 'rope-long': [106, 116, 120, 11], 'post-gull': [224, 102, 11, 8], 'station-sky': [0, 0, 240, 135], 'station-cloud': [110, 18, 34, 7], 'far-peak-tall': [131, 38, 139, 46], 'far-peak-low': [96, 50, 109, 34], 'station-hills': [0, 73, 240, 62], 'rail-bridge': [120, 76, 120, 10], 'far-train-engine': [200, 72, 11, 4], 'far-train-car': [200, 72, 11, 4], 'station-verge': [0, 84, 240, 12], 'small-tree': [190, 77, 13, 15], 'platform': [0, 92, 200, 18], 'canopy-roof': [0, 40, 169, 10], 'canopy-post': [13, 50, 22, 48], 'station-clock': [53, 50, 11, 17], 'departure-board': [94, 50, 32, 17], 'red-bin': [64, 80, 6, 12], 'ticket-machine': [112, 78, 12, 14], 'pigeon-right': [134, 87, 5, 5], 'pigeon-left': [159, 87, 5, 5], 'rail-signal': [203, 55, 8, 55], 'ballast': [0, 110, 240, 25], 'railway-track': [0, 118, 240, 10], 'station-edge': [0, 130, 240, 5], 'dark-mast': [220, 0, 20, 135], 'station-grass-a': [4, 121, 12, 11], 'station-grass-b': [118, 120, 12, 12], 'station-grass-c': [212, 119, 6, 13], 'harbour-sky': [0, 0, 240, 135], 'harbour-cloud-a': [20, 18, 36, 7], 'harbour-cloud-b': [150, 34, 26, 7], 'blue-headland': [0, 58, 94, 22], 'far-shore': [66, 71, 174, 9], 'lighthouse': [23, 33, 8, 26], 'lighthouse-beam': [0, 30, 71, 14], 'harbour-water': [0, 80, 240, 55], 'breakwater': [70, 84, 80, 5], 'buoy': [110, 91, 10, 14], 'quay': [150, 92, 90, 43], 'brick-shed': [165, 50, 69, 42], 'crate-stack': [198, 80, 15, 12], 'dock-crane': [126, 30, 36, 62], 'boat-teal': [44, 84, 43, 37], 'boat-orange': [96, 94, 49, 37], 'mooring-line-dark': [142, 100, 11, 14], 'mooring-line-pale': [84, 96, 17, 9], 'white-gull-a': [98, 43, 5, 4], 'white-gull-b': [98, 47, 5, 4], 'roof-gull': [220, 44, 7, 5], 'near-dock': [0, 118, 60, 17], 'bollard': [14, 104, 56, 19], 'harbour-edge': [0, 131, 240, 4], 'dark-crates': [214, 104, 24, 27], 'lookout-sky': [0, 0, 240, 135], 'lookout-cloud-a': [10, 16, 38, 7], 'lookout-cloud-b': [140, 30, 26, 7], 'lookout-cloud-c': [200, 46, 30, 7], 'snow-peak-a': [-39, 40, 159, 50], 'snow-peak-b': [18, 34, 157, 56], 'snow-peak-c': [72, 44, 157, 46], 'snow-peak-d': [126, 38, 157, 52], 'blue-ridge-far': [0, 65, 240, 70], 'blue-ridge-near': [0, 78, 240, 57], 'valley-lake': [44, 88, 103, 10], 'lake-glint': [95, 90, 3, 3], 'wooded-slope': [0, 92, 240, 43], 'pine-10': [35, 91, 11, 10], 'pine-12': [43, 90, 13, 12], 'pine-14': [52, 91, 13, 14], 'pine-16': [61, 91, 13, 16], 'mountain-road': [60, 103, 180, 32], 'guard-rail': [112, 98, 128, 19], 'camper': [177, 97, 51, 29], 'viewing-scope': [151, 96, 9, 15], 'road-sign': [226, 84, 12, 22], 'hawk': [88, 46, 45, 12], 'rock-ledge': [0, 99, 64, 36], 'dark-pine-tall': [1, 60, 23, 44], 'dark-pine-short': [21, 82, 19, 30], 'lookout-edge': [0, 131, 240, 4], 'verge-grass-a': [68, 124, 12, 9], 'verge-grass-b': [148, 126, 6, 7], 'verge-grass-c': [230, 123, 6, 10], 'farm-sky': [0, 0, 240, 135], 'farm-cloud-a': [60, 22, 44, 7], 'farm-cloud-b': [110, 14, 30, 7], 'farm-cloud-c': [210, 40, 26, 7], 'farm-hills-far': [0, 69, 240, 66], 'farm-hills-near': [0, 81, 240, 54], 'far-bush-6': [14, 78, 13, 10], 'far-bush-8': [26, 76, 17, 12], 'far-bush-7': [125, 77, 15, 11], 'pasture': [0, 88, 240, 47], 'crop-field': [0, 95, 207, 40], 'silo': [150, 53, 15, 45], 'red-barn': [166, 40, 74, 66], 'wind-pump': [85, 44, 26, 58], 'field-fence': [0, 90, 150, 8], 'hay-bale': [30, 112, 15, 10], 'tractor': [222, 98, 17, 19], 'hen-white': [160, 100, 6, 7], 'hen-brown': [168, 100, 6, 7], 'hen-white-b': [176, 100, 6, 7], 'blue-bird-a': [98, 35, 5, 4], 'blue-bird-b': [98, 39, 5, 4], 'farm-edge': [0, 131, 240, 4], 'crop-ears-left': [1, 106, 67, 27], 'crop-ears-right': [183, 106, 53, 27] };

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'pe-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
const BIRD_X = 100;
const cloudP = (id, name, from, x, y, w, l, d, kind) => P(id, name, 'sky', 'clouds', from, (a) => cloud(a, x, y, w, l, d, kind));
const birdP = (id, name, from, y, c, i) => P(id, name, 'mid', 'animals', from, (a, f) => bird(a, f, BIRD_X, y, c, i));
const stripP = (id, name, from, y, h, c) => P(id, name, 'front', 'foreground', from, (a) => a.rect(0, y, W, h, c));

// a scene entry: the piece where it was drawn, or moved by (dx, dy)
const at = (id, dx = 0, dy = 0, path) => { const b = BOX[id] || FULL, e = { part: 'pe-' + id, x: b[0] + dx, y: b[1] + dy }; if (path) e.path = path; return e; };
// a thing that crosses the frame: drawn with its anchor at `home`, starting with its anchor at `x0`, wrapping from `lo`
const mover = (id, home, x0, dx, wrap, lo, dy = 0, minX) => { const b = BOX[id] || FULL, path = { dx, wrap, min: lo + b[0] - home }; if (minX != null) path.minX = minX; return at(id, x0 - home, dy, path); };
const drift0 = (x0, span = W + 60) => ((x0 % span) + span) % span - 40;
const cloudAt = (id, home, start, slow) => mover(id, home, drift0(start), ART_FPS / slow, W + 60, -40);
const birdAt = (id, start, i, slow) => mover(id, BIRD_X, drift0(start + i * 13, W + 40), ART_FPS / slow, W + 40, -40, (i >> 1) * 8);

export const SCENES = [];

// ================= park with a pond =================
{
  const F = 'rb-park-pond', DK = hex('#10281e'), G = T('#b0e878', '#62b850', '#33804a'), WT = T('#d8fbff', '#48b4e0', '#2c86c4'), TR = hex('#6a4430');
  P('park-sky', 'Park sky, clear blue', 'sky', 'skies', F, (a) => sky(a, [[26, '#56b0ec'], [24, '#7cc6f2'], [22, '#a8daf6'], [63, '#d2eefa']]));
  cloudP('park-cloud-a', 'Park cloud, large', F, 20, 28, 34, WHITE, hex('#d4e8f8'), 1);
  cloudP('park-cloud-b', 'Park cloud, small', F, 160, 18, 28, WHITE, hex('#d4e8f8'), 0);
  P('park-skyline', 'Far city skyline, pale blue', 'far', 'buildings', F, (a) => skyline(a, 84, hex('#bcd8ee'), 4, 14, 40));
  P('park-tree-line', 'Far tree line, pale green', 'far', 'trees', F, (a) => { a.clip = [0, 0, W - 1, 83]; for (const [x, r] of [[6, 10], [26, 13], [52, 9], [104, 10], [128, 12], [156, 9], [184, 12], [212, 10], [236, 12]]) disc(a, x, 80, r, hex('#98cfa8')); });
  P('park-grass', 'Park lawn', 'mid', 'ground', F, (a) => {
    a.rect(0, 84, W, 51, G[1]); a.rect(0, 84, W, 1, G[0]);
    for (const [x, y] of [[14, 96], [60, 124], [110, 92], [220, 94], [30, 114], [196, 126]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 5, y + 2, 2, 1, G[2]); }
  });
  P('pond', 'Pond with a sandy rim', 'mid', 'water', F, (a, f) => {
    ell(a, 150, 110, 62, 14, hex('#d8c490')); ell(a, 150, 110, 58, 12, WT[1]);
    for (let y = 112; y <= 122; y++) { const w = Math.round(58 * Math.sqrt(1 - ((y - 110) ** 2) / 150)); a.rect(150 - w, y, w * 2 + 1, 1, WT[2]); }
    for (const [x, y, w, k] of [[120, 103, 10, 0], [160, 106, 14, 1], [136, 114, 12, 2], [178, 112, 8, 0], [150, 100, 8, 1]]) a.rect(x + ((((f >> 3) + k) % 3) - 1) * 2, y, w, 1, y > 111 ? WT[1] : WT[0]);
    const rp = f % 60; if (rp < 12) { const r = 1 + (rp >> 2) * 2; a.rect(172 - r, 103, 2, 1, WT[0]); a.rect(172 + r, 103, 2, 1, WT[0]); }
  });
  const duck = (x0, y, k) => (a, f) => { const p = (Math.floor(f / 4) + k) % 80, x = x0 + (p < 40 ? p : 80 - p), d = p < 40 ? 1 : -1; a.rect(x, y, 6, 3, WHITE); a.rect(x, y + 2, 6, 1, hex('#c4d4e4')); a.rect(d > 0 ? x + 5 : x - 1, y - 2, 2, 3, d > 0 && k ? hex('#2e8a5a') : WHITE); a.put(d > 0 ? x + 7 : x - 2, y - 1, hex('#ffb02e')); a.rect(d > 0 ? x - 4 : x + 7, y + 2, 3, 1, WT[0]); };
  P('duck-white', 'White duck, paddling to and fro', 'mid', 'animals', F, duck(118, 106, 0));
  P('duck-green', 'Duck with a green head, paddling to and fro', 'mid', 'animals', F, duck(160, 113, 40));
  P('lily-pad', 'Lily pad', 'mid', 'plants', F, (a) => { ell(a, 190, 106, 4, 1, G[2]); a.rect(188, 105, 4, 1, G[0]); });
  P('willow', 'Weeping willow', 'mid', 'trees', F, (a, f) => {
    poly(a, [[44, 104], [70, 112], [40, 112], [30, 104]], G[2]);
    poly(a, [[30, 104], [42, 104], [40, 80], [44, 56], [36, 56], [34, 80]], TR); a.line(30, 104, 34, 80, hex('#9a6a48')); a.line(34, 80, 36, 56, hex('#9a6a48'));
    ell(a, 40, 46, 34, 14, G[1]); ell(a, 34, 42, 26, 9, G[0]); for (let x = 8; x <= 72; x += 4) { const len = 20 + Math.floor(hash(x, 3) * 22), s = ((f >> 4) + (x >> 2)) % 2; a.rect(x, 48, 2, len - 5, x > 50 ? G[2] : G[1]); a.rect(x + (s ? 1 : 0), 48 + len - 5, 2, 5, x > 50 ? G[2] : G[1]); a.put(x, 50 + (x % 7), G[0]); }
  });
  P('wooden-bench', 'Wooden bench', 'mid', 'props', F, (a) => bench(a, 50, 106, hex('#c08a54'), hex('#5e3a30')));
  P('park-lamp', 'Park lamp post, unlit', 'mid', 'structures', F, (a) => lamp(a, 76, 104, 24, DK, false));
  P('footpath', 'Sandy footpath', 'mid', 'ground', F, (a) => { poly(a, [[0, 118], [40, 114], [84, 120], [96, 135], [0, 135]], hex('#ecd8a0')); a.line(0, 117, 40, 113, hex('#fbeab8')); a.line(40, 113, 84, 119, hex('#fbeab8')); });
  P('flower-row', 'Row of flowers', 'mid', 'plants', F, (a) => { for (const [x, c] of [[204, '#ff7a9a'], [210, '#ffe066'], [216, '#ff7a9a'], [222, '#ffffff'], [228, '#ffe066']]) { a.rect(x, 100, 2, 2, hex(c)); a.put(x, 102, G[2]); } });
  P('park-tree', 'Round park tree', 'mid', 'trees', F, (a) => tree(a, 226, 96, 9, G, TR, 9));
  P('kite', 'Red kite on its string', 'mid', 'props', F, (a, f) => {
    const kx = 196 + [0, 1, 2, 1][(f >> 3) % 4], ky = 30 + [0, -1, 0, 1][(f >> 3) % 4];
    poly(a, [[kx, ky - 5], [kx + 4, ky], [kx, ky + 6], [kx - 4, ky]], hex('#ff5d7a')); poly(a, [[kx, ky - 5], [kx + 4, ky], [kx, ky + 6]], hex('#c8304e')); a.line(kx, ky + 6, 214, 84, hex('#6a8ab0'));
    for (let q = 0; q < 3; q++) a.rect(kx - 2 - q * 2 + (((f >> 3) + q) % 2), ky + 8 + q * 3, 2, 1, hex('#ffe066'));
  });
  P('park-bushes', 'Dark bushes, right corner', 'front', 'foreground', F, (a) => { a.clip = null; land(a, prof(130, 3, 4, 3, 0.25), DK, null, H, 110, W); disc(a, 232, 124, 14, DK); disc(a, 212, 130, 9, DK); a.rect(96, 132, 14, 3, DK); });
  P('park-branch', 'Dark overhanging branch', 'front', 'foreground', F, (a) => { a.clip = null; limb(a, 240, 6, 196, 14, 3, DK); for (const [x, y, r] of [[200, 14, 5], [212, 10, 6], [226, 8, 8], [236, 2, 9], [220, 20, 4]]) disc(a, x, y, r, DK); });
  SCENES.push({ id: F, name: 'Park with a pond', w: W, h: H, parts: [
    at('park-sky'), cloudAt('park-cloud-a', 20, 60, 9), cloudAt('park-cloud-b', 160, 200, 9), at('park-skyline'), at('park-tree-line'), at('park-grass'),
    at('pond'), at('duck-white'), at('duck-green'), at('lily-pad'), at('lily-pad', -82, 6),
    at('willow'), at('wooden-bench'), at('park-lamp'), at('footpath'), at('flower-row'), at('park-tree'), at('kite'), at('park-bushes'), at('park-branch'),
  ] });
}

// ================= beach boardwalk =================
{
  const F = 'rb-boardwalk', DK = hex('#1a1230'), WD = T('#e8b884', '#b87c54', '#7a4a44'), SEA = T('#ffc8d8', '#4a70b8', '#34508e'), FW = hex('#7a5a9a');
  P('dusk-sky', 'Dusk sky, violet to peach', 'sky', 'skies', F, (a) => sky(a, [[20, '#5668c6'], [20, '#8a78cc'], [20, '#d890c0'], [18, '#ffb8a4'], [57, '#ffe2b4']]));
  P('low-sun', 'Low pale sun', 'sky', 'sun-moon', F, (a) => disc(a, 60, 78, 13, hex('#fff6d8')));
  cloudP('dusk-cloud-a', 'Pink dusk cloud, large', F, 60, 30, 40, hex('#ffd0c0'), hex('#d890c0'), 2);
  cloudP('dusk-cloud-b', 'Peach dusk cloud, small', F, 200, 46, 26, hex('#ffe2c8'), hex('#ffb8a4'), 0);
  P('pink-headland', 'Far headland, pink', 'far', 'mountains', F, (a) => { a.clip = [0, 0, W - 1, 83]; poly(a, [[0, 84], [0, 74], [24, 70], [50, 78], [70, 84]], hex('#d8a0c0')); });
  P('dusk-sea', 'Evening sea', 'mid', 'water', F, (a, f) => { water(a, 0, 84, W, 18, SEA, f, 6, 3); a.rect(0, 84, W, 1, hex('#ffe2b4')); });
  P('sun-glitter', 'Sun path on the sea', 'mid', 'water', F, (a, f) => { for (let r = 0; r < 5; r++) a.rect(52 + r * 2 + (((f >> 3) + r) % 2) * 2, 86 + r * 3, 16 - r * 3, 1, hex('#fff6d8')); });
  P('wheel-pier', 'Far pier on posts', 'mid', 'structures', F, (a) => { a.rect(150, 90, 90, 3, FW); for (let x = 154; x < W; x += 12) a.rect(x, 93, 2, 9, FW); });
  P('ferris-wheel', 'Ferris wheel, turning', 'mid', 'structures', F, (a, f) => {
    const cx = 192, cy = 50, R = 30, step = (f >> 3) % 16;
    limb(a, cx, cy, cx - 16, 90, 2, FW); limb(a, cx, cy, cx + 16, 90, 2, FW);
    for (let k = 0; k < 8; k++) { const th = (k / 8 + step / 128) * Math.PI * 2; a.line(cx, cy, Math.round(cx + Math.cos(th) * R), Math.round(cy + Math.sin(th) * R), FW); }
    for (let i = 0; i < 64; i++) { const th = (i / 64) * Math.PI * 2; a.put(Math.round(cx + Math.cos(th) * R), Math.round(cy + Math.sin(th) * R), FW); a.put(Math.round(cx + Math.cos(th) * (R - 8)), Math.round(cy + Math.sin(th) * (R - 8)), FW); }
    for (let k = 0; k < 8; k++) { const th = (k / 8 + step / 128) * Math.PI * 2, x = Math.round(cx + Math.cos(th) * R), y = Math.round(cy + Math.sin(th) * R), c = ['#ff5d7a', '#ffd23f', '#3ae8f0', '#ffffff'].map(hex)[k % 4]; a.rect(x - 2, y + 1, 5, 4, c); a.rect(x - 2, y + 1, 5, 1, HLT); a.rect(x - 2, y + 4, 5, 1, FW); a.put(x, y, FW); }
    disc(a, cx, cy, 2, hex('#ffd23f')); a.put(cx, cy, HLT);
  });
  P('boardwalk-deck', 'Boardwalk planks', 'mid', 'ground', F, (a) => { a.rect(0, 102, W, 33, WD[1]); a.rect(0, 102, W, 1, WD[0]); for (const y of [109, 117, 126]) a.rect(0, y, W, 1, WD[2]); for (const [x, y] of [[30, 103], [90, 110], [150, 103], [200, 110], [60, 118], [170, 118], [110, 127]]) a.rect(x, y, 1, y > 116 ? 9 : 7, WD[2]); });
  P('white-railing', 'White seafront railing', 'mid', 'structures', F, (a) => { for (let x = 4; x < W; x += 20) { a.rect(x, 90, 2, 12, HLT); a.rect(x + 1, 90, 1, 12, hex('#d8b8c8')); } a.rect(0, 90, W, 2, HLT); a.rect(0, 92, W, 1, hex('#d8b8c8')); a.rect(0, 96, W, 1, HLT); });
  P('ice-stand', 'Ice cream stand', 'mid', 'buildings', F, (a) => {
    poly(a, [[62, 110], [80, 118], [36, 118], [22, 110]], WD[2]);
    a.rect(22, 84, 40, 26, hex('#fff4d8')); a.rect(22, 84, 2, 26, HLT); a.rect(58, 84, 4, 26, hex('#d8c4a8')); a.rect(26, 88, 30, 10, hex('#5a3a5a')); a.rect(22, 98, 40, 2, hex('#3ad0c8')); a.rect(22, 100, 40, 1, hex('#1c8a90'));
    for (const [x, c] of [[30, '#ff9ad0'], [38, '#fff4d8'], [46, '#8a5a3a']]) { a.rect(x, 91, 5, 3, hex(c)); a.put(x + 1, 91, HLT); a.rect(x + 1, 94, 3, 3, hex('#e0a92e')); a.put(x + 2, 97, hex('#e0a92e')); }
    awning(a, 18, 76, 48, hex('#ff5d7a'), hex('#fff4d8'), hex('#c8b090'));
    a.rect(38, 64, 8, 12, hex('#ff9ad0')); a.rect(38, 64, 8, 2, HLT); a.rect(40, 70, 4, 8, hex('#e0a92e')); a.rect(36, 66, 12, 4, hex('#ff9ad0')); a.rect(36, 66, 3, 1, HLT);
  });
  P('boardwalk-lamp', 'Boardwalk lamp post, lit', 'mid', 'lights', F, (a, f) => { a.rect(120, 60, 2, 50, DK); a.rect(117, 108, 8, 2, DK); a.rect(118, 56, 6, 4, f % 48 < 44 ? hex('#fff3a8') : hex('#ffb02e')); a.rect(117, 55, 8, 1, DK); });
  P('lamp-string', 'String of coloured lamps', 'mid', 'lights', F, (a, f) => { for (let i = 0; i < 9; i++) { const x = 66 + i * 6, y = 70 - i + [0, 2, 3, 4, 4, 4, 3, 2, 0][i]; a.put(x, y - 1, DK); a.rect(x, y, 2, 2, ((f >> 3) + i) % 3 === 0 ? HLT : ['#ffd23f', '#ff5d7a', '#3ae8f0'].map(hex)[i % 3]); } });
  P('teal-bench', 'Teal bench', 'mid', 'props', F, (a) => bench(a, 136, 112, hex('#3ad0c8'), hex('#1c6a7c')));
  birdP('dusk-gull-a', 'Pale gull in flight', F, 30, hex('#fff6d8'), 0);
  birdP('dusk-gull-b', 'Pale gull in flight, off beat', F, 34, hex('#fff6d8'), 1);
  stripP('boardwalk-edge', 'Dark foreground edge, boardwalk', F, 131, 4, DK);
  P('mooring-post', 'Dark mooring post', 'front', 'foreground', F, (a) => { a.rect(10, 112, 6, 20, DK); a.rect(9, 110, 8, 3, DK); });
  P('rope-short', 'Sagging rope, short', 'front', 'foreground', F, (a) => { for (let x = 16; x < 100; x++) a.put(x, 116 + Math.round(8 * Math.sin(((x - 16) / 84) * Math.PI)), DK); });
  P('rope-long', 'Sagging rope, long', 'front', 'foreground', F, (a) => { for (let x = 106; x < 226; x++) a.put(x, 116 + Math.round(10 * Math.sin(((x - 106) / 120) * Math.PI)), DK); });
  P('post-gull', 'Gull standing, looking about', 'near', 'animals', F, (a, f) => { const gh = (f >> 4) % 4 === 0 ? 1 : 0; a.rect(226, 105, 6, 4, HLT); a.rect(230 + gh, 102, 3, 3, HLT); a.put(233 + gh, 103, hex('#ffb02e')); a.rect(224, 106, 3, 2, hex('#a8b0c8')); a.put(228, 109, hex('#ffb02e')); });
  SCENES.push({ id: F, name: 'Beach boardwalk', w: W, h: H, parts: [
    at('dusk-sky'), at('low-sun'), cloudAt('dusk-cloud-a', 60, 100, 10), cloudAt('dusk-cloud-b', 200, 240, 10), at('pink-headland'), at('dusk-sea'), at('sun-glitter'),
    at('wheel-pier'), at('ferris-wheel'), at('boardwalk-deck'), at('white-railing'), at('ice-stand'), at('boardwalk-lamp'), at('lamp-string'), at('teal-bench'),
    birdAt('dusk-gull-a', 30, 0, 2), birdAt('dusk-gull-b', 30, 1, 2), birdAt('dusk-gull-a', 30, 2, 2),
    at('boardwalk-edge'), at('mooring-post'), at('mooring-post', 90, 0), at('mooring-post', 216, 0), at('rope-short'), at('rope-long'), at('post-gull'),
  ] });
}

// ================= train platform =================
{
  const F = 'rb-train-platform', DK = hex('#14182a'), ST = T('#d0d6e6', '#8a92ac', '#565e7c'), RF = T('#6ad0c0', '#2e9a94', '#1e6a70'), G = T('#a8e070', '#5cb04c', '#2e7444');
  const MT = T('#cfe0f0', '#bcd4ea', '#a8c4e0'), SN = T('#f6fbff', '#dce8f6');
  P('station-sky', 'Station sky, pale blue', 'sky', 'skies', F, (a) => sky(a, [[24, '#7ab8ec'], [22, '#9ccef2'], [22, '#c0e0f6'], [67, '#e2f2fa']]));
  cloudP('station-cloud', 'Station cloud', F, 110, 22, 34, WHITE, hex('#d4e8f8'), 0);
  P('far-peak-tall', 'Far snowy peak, tall', 'far', 'mountains', F, (a) => { a.clip = null; mount(a, 200, 38, 84, 1.5, MT, 6, SN); });
  P('far-peak-low', 'Far snowy peak, low', 'far', 'mountains', F, (a) => { a.clip = null; mount(a, 150, 50, 84, 1.6, MT, 6, SN); });
  P('station-hills', 'Far hills, mint green', 'far', 'mountains', F, (a) => land(a, prof(78, 5, 1.4, 6, 0.03), hex('#a8d4b8'), hex('#bce0c4')));
  P('rail-bridge', 'Far low rail bridge', 'far', 'structures', F, (a) => { a.rect(120, 76, 120, 2, hex('#98b8c8')); for (let x = 126; x < W; x += 16) { a.rect(x, 78, 2, 8, hex('#98b8c8')); a.rect(x + 2, 78, 4, 1, hex('#98b8c8')); } });
  const car = (c) => (a) => { a.rect(200, 72, 11, 4, hex(c)); a.rect(202, 73, 7, 1, hex('#f6fbff')); };
  P('far-train-engine', 'Far train, front car', 'far', 'vehicles', F, car('#d87060'));
  P('far-train-car', 'Far train, carriage', 'far', 'vehicles', F, car('#e8a090'));
  P('station-verge', 'Grass verge', 'mid', 'ground', F, (a) => { a.rect(0, 84, W, 12, G[1]); a.rect(0, 84, W, 1, G[0]); });
  P('small-tree', 'Small round tree', 'mid', 'trees', F, (a) => tree(a, 196, 92, 6, G, hex('#6a4430'), 5));
  P('platform', 'Station platform slab', 'mid', 'structures', F, (a) => {
    a.rect(0, 92, 186, 18, ST[0]); a.rect(0, 92, 186, 1, HLT); a.rect(0, 100, 186, 2, hex('#ffd23f')); a.rect(0, 104, 186, 6, ST[1]); a.rect(0, 104, 186, 1, ST[2]); for (let x = 10; x < 186; x += 22) a.rect(x, 105, 1, 5, ST[2]);
    poly(a, [[186, 92], [200, 110], [186, 110]], ST[2]);
  });
  P('canopy-roof', 'Platform canopy roof, teal', 'mid', 'structures', F, (a) => { poly(a, [[8, 40], [160, 40], [168, 48], [0, 48]], RF[1]); a.rect(8, 40, 152, 1, RF[0]); a.rect(0, 48, 169, 2, RF[2]); for (let x = 14; x < 160; x += 12) a.rect(x, 42, 1, 6, RF[2]); });
  P('canopy-post', 'Canopy post with brackets', 'mid', 'structures', F, (a) => { const x = 22; poly(a, [[x + 4, 92], [x + 14, 98], [x + 8, 98], [x, 92]], ST[1]); a.rect(x, 50, 4, 42, HLT); a.rect(x + 2, 50, 2, 42, ST[1]); limb(a, x + 4, 58, x + 12, 50, 1, ST[1]); limb(a, x - 1, 58, x - 9, 50, 1, ST[1]); a.rect(x - 1, 90, 6, 2, ST[2]); });
  P('station-clock', 'Hanging station clock', 'mid', 'props', F, (a, f) => { a.rect(58, 50, 1, 6, DK); disc(a, 58, 61, 5, DK); disc(a, 58, 61, 4, HLT); const hd = Math.floor(f / 12) % 8, HX = [0, 2, 3, 2, 0, -2, -3, -2], HY = [-3, -2, 0, 2, 3, 2, 0, -2]; a.line(58, 61, 58 + HX[hd], 61 + HY[hd], DK); a.line(58, 61, 58, 59, hex('#e8484e')); });
  P('departure-board', 'Departure board', 'mid', 'props', F, (a, f) => { a.rect(100, 50, 1, 5, DK); a.rect(118, 50, 1, 5, DK); a.rect(94, 55, 32, 12, DK); const fl = Math.floor(f / 30) % 3; for (let r = 0; r < 3; r++) { a.rect(96, 57 + r * 3, 8 + ((r + fl) % 3) * 3, 2, hex('#ffd23f')); a.rect(118, 57 + r * 3, 5, 2, r === 0 && f % 12 < 6 ? hex('#62f08e') : hex('#7ad7ff')); } });
  P('red-bin', 'Red bin', 'mid', 'props', F, (a) => { a.rect(64, 82, 6, 10, hex('#e8484e')); a.rect(64, 82, 6, 1, hex('#ff9a8a')); a.rect(68, 83, 2, 9, hex('#a82a3a')); a.rect(66, 80, 2, 2, DK); });
  P('ticket-machine', 'Blue ticket machine', 'mid', 'props', F, (a, f) => { a.rect(112, 78, 12, 14, hex('#3e7ec8')); a.rect(112, 78, 12, 1, hex('#8ac4f0')); a.rect(121, 79, 3, 13, hex('#27508c')); a.rect(114, 80, 6, 6, hex('#bfe4fa')); a.put(122, 88, (f >> 3) % 2 ? hex('#62f08e') : hex('#1f7a46')); });
  const pigeon = (x, d) => (a, f) => { const pk = (f >> 2) % 5 === 0 ? 1 : 0; a.rect(x, 89, 4, 2, ST[2]); a.rect(d > 0 ? x + 3 : x - 1, 87 + (d > 0 ? pk : 1 - pk), 2, 2, ST[2]); a.put(x + 1, 91, hex('#e8484e')); };
  P('pigeon-right', 'Pigeon pecking, facing right', 'mid', 'animals', F, pigeon(134, 1));
  P('pigeon-left', 'Pigeon pecking, facing left', 'mid', 'animals', F, pigeon(160, -1));
  P('rail-signal', 'Rail signal, changing', 'mid', 'structures', F, (a, f) => { a.rect(206, 56, 2, 54, DK); a.rect(203, 56, 8, 14, DK); const sg = Math.floor(f / 36) % 2; a.rect(206, 58, 2, 3, sg ? hex('#5a1c1c') : hex('#ff5d4a')); a.rect(206, 64, 2, 3, sg ? hex('#62f08e') : hex('#1c4a2a')); a.rect(203, 55, 8, 1, ST[1]); });
  P('ballast', 'Track ballast', 'mid', 'ground', F, (a) => { a.rect(0, 110, W, 25, hex('#6a6478')); a.rect(0, 110, W, 1, hex('#8a84a0')); for (const [x, y] of [[20, 113], [70, 116], [130, 112], [190, 115], [226, 113]]) { a.rect(x, y, 2, 1, hex('#8a84a0')); a.rect(x + 6, y + 1, 2, 1, hex('#4a4658')); } });
  P('railway-track', 'Railway track with sleepers', 'mid', 'structures', F, (a) => {
    for (let x = 2; x < W; x += 14) { a.rect(x, 118, 7, 10, hex('#8a5a3c')); a.rect(x, 118, 7, 1, hex('#b8845a')); a.rect(x + 6, 119, 1, 9, hex('#5e3a30')); }
    for (const y of [119, 125]) { a.rect(0, y, W, 2, ST[1]); a.rect(0, y, W, 1, HLT); a.rect(0, y + 2, W, 1, hex('#4a4658')); }
  });
  stripP('station-edge', 'Dark foreground edge, station', F, 130, 5, DK);
  P('dark-mast', 'Dark mast and bracket, right edge', 'front', 'foreground', F, (a) => { a.rect(232, 0, 8, H, DK); a.rect(220, 0, 12, 4, DK); poly(a, [[232, 30], [222, 4], [226, 4], [232, 20]], DK); });
  const tuft = (list, y0, y1, DKc) => (a) => { for (const [x, h] of list) { a.line(x, y0, x - 2, y0 - h, DKc); a.line(x + 1, y0, x + 3, y1 - h, DKc); } };
  P('station-grass-a', 'Dark grass blades, tall then short', 'front', 'foreground', F, tuft([[6, 10], [12, 6]], 131, 133, DK));
  P('station-grass-b', 'Dark grass blades, short then tall', 'front', 'foreground', F, tuft([[120, 7], [126, 11]], 131, 133, DK));
  P('station-grass-c', 'Dark grass blades, single', 'front', 'foreground', F, tuft([[214, 12]], 131, 133, DK));
  const trainAt = (id, q) => mover(id, 200, 240 + q * 12, -18, 270, -29 + q * 12, 0, 119);
  SCENES.push({ id: F, name: 'Train platform', w: W, h: H, parts: [
    at('station-sky'), cloudAt('station-cloud', 110, 150, 10), at('far-peak-tall'), at('far-peak-low'), at('station-hills'), at('rail-bridge'),
    trainAt('far-train-engine', 0), trainAt('far-train-car', 1), trainAt('far-train-car', 2), trainAt('far-train-car', 3),
    at('station-verge'), at('small-tree'), at('small-tree', 18, 0), at('small-tree', 34, 0), at('platform'), at('canopy-roof'),
    at('canopy-post'), at('canopy-post', 62, 0), at('canopy-post', 124, 0), at('station-clock'), at('departure-board'), { ...at('wooden-bench', -16, -14) }, at('red-bin'), at('ticket-machine'),
    at('pigeon-right'), at('pigeon-left'), at('rail-signal'), at('ballast'), at('railway-track'),
    at('station-edge'), at('dark-mast'), at('station-grass-a'), at('station-grass-b'), at('station-grass-c'),
  ] });
}

// ================= harbour with boats =================
{
  const F = 'rb-harbour', DK = hex('#101c30'), SEA = T('#e0f8fc', '#3a98c4', '#2872a4'), BR = T('#e8a084', '#c0644c', '#86403e'), ST = T('#d8dce8', '#9aa2b8', '#626c88');
  P('harbour-sky', 'Harbour sky, soft blue', 'sky', 'skies', F, (a) => sky(a, [[24, '#62a8de'], [22, '#8cc2e8'], [22, '#b6d8ee'], [67, '#dcecf4']]));
  cloudP('harbour-cloud-a', 'Harbour cloud, large', F, 20, 22, 36, WHITE, hex('#d4e4f2'), 0);
  cloudP('harbour-cloud-b', 'Harbour cloud, small', F, 150, 38, 26, WHITE, hex('#d4e4f2'), 2);
  P('blue-headland', 'Far headland, pale blue', 'far', 'mountains', F, (a) => { a.clip = [0, 0, W - 1, 79]; poly(a, [[0, 80], [0, 62], [30, 58], [60, 66], [96, 80]], hex('#b0cfe0')); });
  P('far-shore', 'Far shore, low and pale', 'far', 'mountains', F, (a) => { a.clip = [0, 0, W - 1, 79]; poly(a, [[60, 80], [110, 72], [170, 76], [240, 70], [240, 80]], hex('#c2dae8')); });
  P('lighthouse', 'Far lighthouse, lamp turning', 'far', 'buildings', F, (a, f) => {
    a.rect(24, 40, 6, 19, hex('#f4f8fc')); a.rect(28, 40, 2, 19, hex('#c8d8e6')); a.rect(24, 46, 6, 3, hex('#e8a0a0')); a.rect(24, 53, 6, 3, hex('#e8a0a0')); a.rect(23, 36, 8, 4, hex('#8aa0b8')); a.rect(25, 33, 4, 3, hex('#8aa0b8'));
    const lh = Math.floor(f / 10) % 4; a.rect(25, 37, 4, 2, lh < 2 ? HLT : hex('#c8d8e6'));
  });
  P('lighthouse-beam', 'Lighthouse beam, sweeping', 'far', 'lights', F, (a, f) => { const lh = Math.floor(f / 10) % 4; if (lh === 0) poly(a, [[29, 37], [70, 30], [70, 44], [29, 39]], hex('#f4fbff')); if (lh === 1) poly(a, [[25, 37], [0, 32], [0, 44], [25, 39]], hex('#f4fbff')); });
  P('harbour-water', 'Harbour water', 'mid', 'water', F, (a, f) => { water(a, 0, 80, W, 55, SEA, f, 7, 5); a.rect(0, 80, W, 1, hex('#a8dcec')); });
  P('breakwater', 'Stone breakwater', 'mid', 'structures', F, (a) => { a.rect(70, 84, 80, 3, hex('#8aa4b8')); a.rect(70, 84, 80, 1, hex('#b8ccd8')); for (let x = 74; x < 150; x += 10) a.rect(x, 87, 4, 2, hex('#6a88a0')); });
  P('buoy', 'Red buoy, bobbing', 'mid', 'props', F, (a, f) => { const bb = (f >> 4) % 2; a.rect(112, 98 + bb, 6, 5, hex('#e8484e')); a.rect(112, 98 + bb, 6, 1, hex('#ff9a8a')); a.rect(114, 93 + bb, 2, 5, DK); a.rect(114, 91 + bb, 2, 2, f % 24 < 8 ? HLT : hex('#ffb02e')); a.rect(110, 104, 10, 1, SEA[0]); });
  P('quay', 'Stone quay', 'mid', 'ground', F, (a) => {
    a.rect(150, 92, 90, 43, ST[1]); a.rect(150, 92, 90, 2, ST[0]); a.rect(150, 94, 3, 41, ST[2]); for (let y = 100; y < 130; y += 8) a.rect(153, y, 87, 1, ST[2]); for (const x of [150, 170]) { a.rect(x + 6, 104, 3, 12, hex('#4a5670')); }
    poly(a, [[230, 92], [240, 96], [240, 98], [176, 98], [168, 92]], ST[2]);
  });
  P('brick-shed', 'Brick harbour shed', 'mid', 'buildings', F, (a) => {
    a.rect(168, 62, 62, 30, BR[1]); a.rect(168, 62, 2, 30, BR[0]); a.rect(224, 62, 6, 30, BR[2]); bricks(a, 170, 64, 54, 28, BR[2], BR[0], 5, 8, 4, 0.12);
    poly(a, [[164, 62], [234, 62], [222, 50], [176, 50]], hex('#5a6a8a')); poly(a, [[200, 62], [234, 62], [222, 50], [200, 50]], hex('#44526e')); a.rect(176, 50, 46, 1, hex('#8a9ab8'));
    a.rect(176, 74, 16, 18, hex('#3a4a6a')); for (const x of [180, 184, 188]) a.rect(x, 74, 1, 18, hex('#2a3650')); a.rect(200, 70, 8, 7, IRON); a.rect(201, 71, 6, 5, hex('#bfe4fa')); a.rect(212, 70, 8, 7, IRON); a.rect(213, 71, 6, 5, hex('#bfe4fa'));
  });
  P('crate-stack', 'Stack of three crates', 'mid', 'props', F, (a) => { for (const [x, c] of [[198, '#e0a92e'], [206, '#3ab0a8'], [202, '#e0a92e']]) a.rect(x, x === 202 ? 80 : 86, 7, 6, hex(c)); });
  P('dock-crane', 'Yellow dock crane, lifting a crate', 'mid', 'structures', F, (a, f) => {
    a.rect(156, 40, 3, 52, hex('#e0a92e')); a.rect(158, 40, 1, 52, hex('#9a6a14')); limb(a, 157, 42, 128, 30, 2, hex('#e0a92e')); a.line(157, 40, 140, 34, DK); a.rect(152, 36, 10, 6, hex('#e0a92e')); a.rect(152, 36, 10, 1, HLT);
    const hk = [0, 1, 2, 3, 2, 1][(f >> 4) % 6]; a.rect(130, 32, 1, 26 + hk * 2, DK); a.rect(126, 58 + hk * 2, 9, 7, hex('#8a5a3c')); a.rect(126, 58 + hk * 2, 9, 1, hex('#c08a54')); a.rect(133, 59 + hk * 2, 2, 6, hex('#5e3a30'));
  });
  const boat = (x, y0, w, C, cab, k) => (a, f) => { const b = ((f >> 4) + k) % 2, y = y0 + b;
    for (let r = 0; r < 3; r++) a.rect(x + 2 + r * 3 + (((f >> 3) + r) % 2), y + 9 + r * 3, w - r * 7, 1, SEA[2]);
    poly(a, [[x, y], [x + w, y], [x + w - 5, y + 8], [x + 4, y + 8]], C[1]); poly(a, [[x + w - 10, y], [x + w, y], [x + w - 5, y + 8], [x + w - 10, y + 8]], C[2]); a.rect(x, y - 1, w + 1, 2, C[0]); a.rect(x + 3, y + 4, w - 8, 1, HLT);
    a.rect(x + cab, y - 10, 12, 9, hex('#f4f0e0')); a.rect(x + cab, y - 11, 13, 2, C[2]); a.rect(x + cab + 9, y - 9, 3, 8, hex('#c8c0a8')); a.rect(x + cab + 2, y - 7, 3, 3, hex('#3a5a8a')); a.rect(x + cab + 6, y - 7, 3, 3, hex('#3a5a8a'));
    a.rect(x + cab - 6, y - 20, 1, 19, DK); a.line(x + cab - 6, y - 20, x + 3, y - 2, DK); a.rect(x + cab - 5, y - 20, 4, 3, ((f >> 2) + k) % 3 ? C[0] : C[1]); };
  P('boat-teal', 'Teal fishing boat, bobbing', 'mid', 'vehicles', F, boat(44, 104, 40, T('#8ae0d8', '#3ab0a8', '#1e6a70'), 20, 0));
  P('boat-orange', 'Orange fishing boat, bobbing', 'mid', 'vehicles', F, boat(96, 114, 46, T('#ffd88a', '#f0a03a', '#a8602a'), 24, 1));
  P('mooring-line-dark', 'Mooring line, dark', 'mid', 'props', F, (a) => a.line(142, 113, 152, 100, DK));
  P('mooring-line-pale', 'Mooring line, pale', 'mid', 'props', F, (a) => a.line(84, 104, 100, 96, hex('#6a88a0')));
  birdP('white-gull-a', 'White gull in flight', F, 44, WHITE, 0);
  birdP('white-gull-b', 'White gull in flight, off beat', F, 48, WHITE, 1);
  P('roof-gull', 'Gull perched, bobbing its head', 'mid', 'animals', F, (a, f) => { const gp = (f >> 4) % 4 === 0 ? 1 : 0; a.rect(220, 46, 5, 3, HLT); a.rect(224, 44 + gp, 2, 2, HLT); a.put(226, 45 + gp, hex('#ffb02e')); });
  P('near-dock', 'Dark dock corner', 'front', 'foreground', F, (a) => { poly(a, [[0, 118], [40, 120], [60, 135], [0, 135]], DK); for (const y of [123, 128]) a.rect(0, y, 40 + (y - 120), 1, hex('#2a3a54')); });
  P('bollard', 'Dark bollard with a rope', 'front', 'foreground', F, (a) => { a.rect(16, 106, 8, 12, DK); a.rect(14, 104, 12, 3, DK); a.rect(14, 111, 12, 2, DK); for (let x = 26; x < 70; x++) a.put(x, 112 + Math.round(10 * Math.sin(((x - 26) / 44) * Math.PI * 0.8)), DK); });
  stripP('harbour-edge', 'Dark foreground edge, harbour', F, 131, 4, DK);
  P('dark-crates', 'Dark crates, stacked', 'front', 'foreground', F, (a) => { a.rect(214, 116, 20, 15, DK); a.rect(224, 104, 14, 12, DK); });
  SCENES.push({ id: F, name: 'Harbour with boats', w: W, h: H, parts: [
    at('harbour-sky'), cloudAt('harbour-cloud-a', 20, 60, 10), cloudAt('harbour-cloud-b', 150, 190, 10), at('blue-headland'), at('far-shore'), at('lighthouse'), at('lighthouse-beam'),
    at('harbour-water'), at('breakwater'), at('buoy'), at('quay'), at('brick-shed'), at('crate-stack'), at('dock-crane'), at('boat-teal'), at('boat-orange'), at('mooring-line-dark'), at('mooring-line-pale'),
    birdAt('white-gull-a', 100, 0, 2), birdAt('white-gull-b', 100, 1, 2), birdAt('white-gull-a', 100, 2, 2), at('roof-gull'),
    at('near-dock'), at('bollard'), at('harbour-edge'), at('dark-crates'),
  ] });
}

// ================= mountain road lookout =================
{
  const F = 'rb-lookout', DK = hex('#10202c'), PG = T('#7ab87a', '#3a7a5a', '#245248'), RD = T('#8a8ea0', '#5c6076', '#40445a'), SEA = T('#e0f8fc', '#58b0d8', '#3a88bc');
  const MT = T('#c4dcf2', '#b4d0ec', '#a2c2e4'), SN = T('#f4faff', '#dce8f6'), SLOPE = prof(98, 6, 1.9, 3, 0.04);
  P('lookout-sky', 'Mountain sky, deep blue', 'sky', 'skies', F, (a) => sky(a, [[24, '#4c98e0'], [22, '#72b2ea'], [22, '#9ccdf2'], [67, '#c8e4f8']]));
  cloudP('lookout-cloud-a', 'Mountain cloud, large', F, 10, 20, 38, WHITE, hex('#d4e6f6'), 0);
  cloudP('lookout-cloud-b', 'Mountain cloud, small', F, 140, 34, 26, WHITE, hex('#d4e6f6'), 1);
  cloudP('lookout-cloud-c', 'Thin haze cloud, slow', F, 200, 50, 30, hex('#eef6fc'), null, 2);
  [[40, 40, 1.6, 'a', 'first'], [96, 34, 1.4, 'b', 'tallest'], [150, 44, 1.7, 'c', 'low and wide'], [204, 38, 1.5, 'd', 'right']].forEach(([cx, top, s, k, n]) => P('snow-peak-' + k, 'Far snow peak, ' + n, 'far', 'mountains', F, (a) => { a.clip = null; mount(a, cx, top, 90, s, MT, 8, SN); }));
  P('blue-ridge-far', 'Far ridge, pale blue', 'far', 'mountains', F, (a) => land(a, prof(72, 7, 0.4, 5, 0.035), hex('#8eb8d4'), hex('#a4c8de')));
  P('blue-ridge-near', 'Nearer ridge, slate blue', 'far', 'mountains', F, (a) => land(a, prof(82, 5, 2.8, 4, 0.05), hex('#6a9ab0')));
  P('valley-lake', 'Valley lake', 'far', 'water', F, (a, f) => {
    water(a, 40, 88, 110, 10, SEA, f, 3, 3);
    erase(a, (b) => { poly(b, [[40, 88], [70, 88], [40, 98]], DK); poly(b, [[150, 88], [120, 88], [150, 98]], DK); });
  });
  P('lake-glint', 'Glint on the lake, now and then', 'far', 'lights', F, (a, f) => { if ((f >> 3) % 5 === 0) star(a, 96, 91, HLT, SEA[0]); });
  P('wooded-slope', 'Wooded slope', 'mid', 'ground', F, (a) => land(a, SLOPE, PG[1], PG[0]));
  for (const [hx, h] of [[40, 10], [49, 12], [58, 14], [67, 16]]) P('pine-' + h, 'Green pine, ' + h + ' tall', 'mid', 'trees', F, (a) => pine(a, hx, SLOPE(hx) + 4, h, PG, PG[2]));
  P('mountain-road', 'Mountain road, curving', 'mid', 'ground', F, (a) => {
    poly(a, [[60, 135], [110, 114], [160, 106], [240, 104], [240, 135]], RD[1]); a.line(60, 134, 110, 113, RD[0]); a.line(110, 113, 160, 105, RD[0]); a.line(160, 105, 240, 103, RD[0]);
    for (const [x0, y0, x1, y1] of [[96, 130, 112, 124], [128, 120, 146, 116], [164, 114, 184, 113], [204, 113, 226, 113]]) limb(a, x0, y0, x1, y1, 2, hex('#ffe066'));
  });
  P('guard-rail', 'Roadside guard rail', 'mid', 'structures', F, (a) => { for (const [x, y] of [[112, 110], [132, 105], [154, 101], [178, 99], [202, 98], [226, 98]]) { a.rect(x, y, 2, 7, HLT); a.rect(x + 1, y, 1, 7, hex('#a8b0c4')); } a.line(112, 111, 154, 102, HLT); a.line(154, 102, 240, 99, HLT); a.line(112, 113, 154, 104, hex('#a8b0c4')); a.line(154, 104, 240, 101, hex('#a8b0c4')); });
  P('camper', 'Camper van, parked', 'mid', 'vehicles', F, (a) => {
    poly(a, [[214, 120], [230, 126], [190, 126], [178, 120]], RD[2]);
    a.rect(178, 100, 36, 18, hex('#fff4d8')); a.rect(178, 100, 36, 1, HLT); a.rect(178, 110, 36, 3, hex('#ff8a5a')); a.rect(178, 113, 36, 5, hex('#e0d0b0')); a.rect(208, 101, 6, 17, hex('#d8c8a8')); a.rect(178, 100, 4, 6, hex('#fff4d8'));
    a.rect(180, 103, 7, 6, hex('#3a5a8a')); a.rect(180, 103, 7, 1, hex('#bfe4fa')); a.rect(192, 103, 6, 5, hex('#3a5a8a')); a.rect(201, 103, 5, 5, hex('#3a5a8a')); a.rect(184, 97, 24, 3, hex('#ff8a5a')); a.rect(184, 97, 24, 1, hex('#ffc0a0'));
    for (const x of [186, 206]) { disc(a, x, 119, 3, IRON); a.put(x, 119, hex('#a9b2c8')); } a.rect(177, 112, 1, 2, hex('#fff3a8'));
  });
  P('viewing-scope', 'Viewing scope on a stand', 'mid', 'props', F, (a) => { a.rect(156, 100, 1, 10, DK); a.rect(152, 96, 8, 4, hex('#a8b0c4')); a.rect(152, 96, 8, 1, HLT); a.put(151, 97, DK); a.rect(154, 110, 5, 1, DK); });
  P('road-sign', 'Green road sign', 'mid', 'structures', F, (a) => { a.rect(232, 88, 1, 18, DK); a.rect(226, 84, 12, 6, hex('#3e9a6a')); a.rect(226, 84, 12, 1, hex('#8ae0a8')); a.rect(228, 86, 6, 1, HLT); a.rect(228, 88, 4, 1, HLT); });
  P('hawk', 'Hawk, circling', 'mid', 'animals', F, (a, f) => { const hp = (f >> 2) % 16, hx = 110 + Math.round(Math.cos(hp / 16 * 6.283) * 18), hy = 52 + Math.round(Math.sin(hp / 16 * 6.283) * 5), up = (f >> 3) % 2; a.rect(hx - 1, hy, 3, 1, DK); a.rect(hx - 4, hy - (up ? 1 : 0), 3, 1, DK); a.rect(hx + 2, hy - (up ? 1 : 0), 3, 1, DK); });
  P('rock-ledge', 'Dark rock ledge, left corner', 'front', 'foreground', F, (a) => { poly(a, [[0, 100], [20, 104], [44, 116], [64, 135], [0, 135]], DK); a.line(0, 99, 20, 103, hex('#3a6a5a')); a.line(20, 103, 44, 115, hex('#3a6a5a')); });
  P('dark-pine-tall', 'Dark pine, tall', 'front', 'foreground', F, (a) => pine(a, 12, 104, 44, [DK, DK, DK], DK));
  P('dark-pine-short', 'Dark pine, short', 'front', 'foreground', F, (a) => pine(a, 30, 112, 30, [DK, DK, DK], DK));
  stripP('lookout-edge', 'Dark foreground edge, lookout', F, 131, 4, DK);
  const tuft = (list) => (a) => { for (const [x, h] of list) { a.line(x, 132, x - 2, 132 - h, DK); a.line(x + 1, 132, x + 3, 134 - h, DK); } };
  P('verge-grass-a', 'Dark verge grass, pair', 'front', 'foreground', F, tuft([[70, 8], [76, 5]]));
  P('verge-grass-b', 'Dark verge grass, short', 'front', 'foreground', F, tuft([[150, 6]]));
  P('verge-grass-c', 'Dark verge grass, tall', 'front', 'foreground', F, tuft([[232, 9]]));
  const pines = []; for (let x = 4; x < 150; x += 9) { const k = x % 4, hx = [40, 49, 58, 67][k]; pines.push(at('pine-' + (10 + k * 2), x - hx, SLOPE(x) - SLOPE(hx))); }
  SCENES.push({ id: F, name: 'Mountain road lookout', w: W, h: H, parts: [
    at('lookout-sky'), cloudAt('lookout-cloud-a', 10, 50, 9), cloudAt('lookout-cloud-b', 140, 180, 9), cloudAt('lookout-cloud-c', 200, 270, 13),
    at('snow-peak-a'), at('snow-peak-b'), at('snow-peak-c'), at('snow-peak-d'), at('blue-ridge-far'), at('blue-ridge-near'), at('valley-lake'), at('wooded-slope'), ...pines,
    at('mountain-road'), at('guard-rail'), at('camper'), at('viewing-scope'), at('road-sign'), at('hawk'), at('lake-glint'),
    at('rock-ledge'), at('dark-pine-tall'), at('dark-pine-short'), at('lookout-edge'), at('verge-grass-a'), at('verge-grass-b'), at('verge-grass-c'),
  ] });
}

// ================= farm field with a barn =================
{
  const F = 'rb-farm', DK = hex('#1c2a1c'), G = T('#b8e878', '#74c058', '#3e8a4a'), RD = T('#f08a74', '#c8443e', '#8a2a36'), WH = T('#ffffff', '#f0e8dc', '#c4b4a8'), YL = T('#ffe88a', '#f0c048', '#c08a2a');
  P('farm-sky', 'Farm sky, bright blue', 'sky', 'skies', F, (a) => sky(a, [[24, '#58b4ee'], [22, '#7cc8f4'], [22, '#a6dcf8'], [67, '#d4f0fc']]));
  cloudP('farm-cloud-a', 'Farm cloud, large', F, 60, 26, 44, WHITE, hex('#d4e8f8'), 0);
  cloudP('farm-cloud-b', 'Farm cloud, medium', F, 110, 18, 30, WHITE, hex('#d4e8f8'), 1);
  cloudP('farm-cloud-c', 'Farm cloud, small and slow', F, 210, 44, 26, WHITE, hex('#d4e8f8'), 2);
  P('farm-hills-far', 'Far hills, pale mint', 'far', 'mountains', F, (a) => land(a, prof(74, 7, 1.7, 6, 0.025), hex('#a8d8c0'), hex('#bce4cc')));
  P('farm-hills-near', 'Nearer hills, soft green', 'far', 'mountains', F, (a) => land(a, prof(84, 4, 4.2, 5, 0.04), hex('#8ccc8a')));
  for (const [x, r, n] of [[20, 6, 'small'], [34, 8, 'large'], [132, 7, 'medium']]) P('far-bush-' + r, 'Far round bush, ' + n, 'far', 'trees', F, (a) => { a.clip = [0, 0, W - 1, 87]; disc(a, x, 84, r, hex('#7abc7c')); });
  P('pasture', 'Green pasture', 'mid', 'ground', F, (a) => { a.rect(0, 88, W, 47, G[1]); a.rect(0, 88, W, 1, G[0]); for (const [x, y] of [[170, 100], [200, 124], [226, 112], [160, 118]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 5, y + 2, 2, 1, G[2]); } });
  P('crop-field', 'Yellow crop field in rows', 'mid', 'ground', F, (a) => { poly(a, [[0, 100], [150, 96], [150, 135], [0, 135]], YL[1]); a.line(0, 99, 150, 95, YL[0]); for (let k = 0; k < 9; k++) a.line(72 + (k - 4) * 4, 97, 72 + (k - 4) * 34, 135, YL[2]); });
  P('silo', 'White grain silo', 'mid', 'buildings', F, (a) => { a.rect(150, 58, 14, 40, WH[1]); a.rect(150, 58, 3, 40, WH[0]); a.rect(160, 58, 4, 40, WH[2]); for (const y of [68, 78, 88]) a.rect(150, y, 14, 1, WH[2]); ell(a, 157, 57, 7, 4, hex('#8a9ab8')); a.rect(152, 54, 6, 1, hex('#c8d4e8')); });
  P('red-barn', 'Red barn with a weathervane', 'mid', 'buildings', F, (a, f) => {
    poly(a, [[224, 98], [240, 104], [240, 106], [186, 106], [170, 98]], G[2]);
    a.rect(170, 70, 54, 28, RD[1]); a.rect(170, 70, 2, 28, RD[0]); a.rect(218, 70, 6, 28, RD[2]); for (let x = 178; x < 218; x += 8) a.rect(x, 72, 1, 26, RD[2]);
    poly(a, [[166, 70], [228, 70], [220, 56], [206, 48], [188, 48], [174, 56]], hex('#6a5a6a')); poly(a, [[197, 70], [228, 70], [220, 56], [206, 48], [197, 48]], hex('#4c4050')); a.line(166, 70, 174, 56, hex('#9a8a9a')); a.line(174, 56, 188, 48, hex('#9a8a9a')); a.rect(188, 48, 18, 1, hex('#9a8a9a'));
    poly(a, [[176, 70], [218, 70], [212, 60], [204, 54], [190, 54], [182, 60]], RD[1]); a.rect(193, 58, 8, 7, WH[0]); a.rect(194, 59, 6, 5, hex('#3a2a3a'));
    a.rect(186, 78, 22, 20, WH[0]); a.rect(188, 80, 18, 18, RD[2]); a.line(188, 80, 205, 97, WH[0]); a.line(205, 80, 188, 97, WH[0]); a.rect(196, 80, 2, 18, WH[0]);
    a.rect(196, 40, 1, 8, DK); const wv = (f >> 4) % 2; if (wv) { a.rect(191, 42, 11, 1, DK); a.rect(200, 41, 2, 3, DK); } else { a.rect(193, 42, 7, 1, DK); a.rect(193, 41, 2, 3, DK); }
  });
  P('wind-pump', 'Wind pump, turning', 'mid', 'structures', F, (a, f) => {
    poly(a, [[100, 96], [112, 102], [96, 102], [88, 96]], G[2]);
    limb(a, 94, 56, 88, 96, 1, hex('#8a9ab8')); limb(a, 96, 56, 102, 96, 1, hex('#6a7a98')); for (const y of [66, 76, 86]) a.rect(93 - ((y - 56) >> 3), y, 6 + ((y - 56) >> 2), 1, hex('#8a9ab8'));
    const an = ((f >> 2) % 4) * (Math.PI / 12); for (let k = 0; k < 6; k++) { const th = an + k * Math.PI / 3; a.line(95, 54, Math.round(95 + Math.cos(th) * 10), Math.round(54 + Math.sin(th) * 10), k % 2 ? hex('#c8d4e8') : hex('#8a9ab8')); a.line(95, 54, Math.round(95 + Math.cos(th + 0.25) * 9), Math.round(54 + Math.sin(th + 0.25) * 9), hex('#c8d4e8')); }
    a.rect(94, 53, 3, 3, DK); a.rect(97, 54, 8, 1, DK); a.rect(104, 52, 3, 5, hex('#e8484e'));
  });
  P('field-fence', 'Wooden field fence', 'mid', 'structures', F, (a) => { for (let x = 2; x < 150; x += 12) { a.rect(x, 90, 2, 8, hex('#c08a54')); a.put(x, 90, hex('#e8b884')); } a.rect(0, 92, 150, 1, hex('#c08a54')); a.rect(0, 95, 150, 1, hex('#8a5a3c')); });
  P('hay-bale', 'Hay bale', 'mid', 'props', F, (a) => { const x = 30, y = 112; a.rect(x + 3, y + 8, 12, 2, YL[2]); a.rect(x, y, 12, 8, YL[0]); a.rect(x, y, 12, 1, HLT); a.rect(x + 9, y + 1, 3, 7, YL[1]); a.rect(x + 3, y, 1, 8, YL[2]); a.rect(x + 7, y, 1, 8, YL[2]); });
  P('tractor', 'Green tractor', 'mid', 'vehicles', F, (a) => { a.rect(226, 104, 12, 7, hex('#3e9a6a')); a.rect(226, 104, 12, 1, hex('#8ae0a8')); a.rect(222, 100, 7, 8, hex('#3e9a6a')); a.rect(223, 101, 4, 4, hex('#bfe4fa')); disc(a, 226, 112, 4, IRON); a.put(226, 112, YL[1]); disc(a, 236, 113, 2, IRON); a.rect(237, 98, 1, 6, DK); });
  const hen = (x, k, c) => (a, f) => { const pk = ((f >> 2) + k) % 4 === 0 ? 1 : 0; a.rect(x, 103, 4, 3, c); a.rect(x + 3, 101 + pk * 2, 2, 2, c); a.put(x + 5, 102 + pk * 2, hex('#ffb02e')); a.put(x + 3, 100 + pk * 2, hex('#e8484e')); a.put(x + 1, 106, hex('#ffb02e')); };
  P('hen-white', 'White hen, pecking', 'mid', 'animals', F, hen(160, 0, WH[0]));
  P('hen-brown', 'Brown hen, pecking', 'mid', 'animals', F, hen(168, 2, hex('#d89a6a')));
  P('hen-white-b', 'White hen, pecking off beat', 'mid', 'animals', F, hen(176, 1, WH[0]));
  birdP('blue-bird-a', 'Far bird in flight', F, 36, hex('#3a5a8a'), 0);
  birdP('blue-bird-b', 'Far bird in flight, off beat', F, 40, hex('#3a5a8a'), 1);
  stripP('farm-edge', 'Dark foreground edge, farm', F, 131, 4, DK);
  const ears = (x0, x1) => (a, f) => { for (let x = 2; x < W; x += 7) { if (x > 66 && x < 180) continue; if (x < x0 || x > x1) continue; const h = 8 + Math.floor(hash(x, 4) * 14), s = ((f >> 4) + (x >> 3)) % 2 ? 1 : 0; a.line(x, 132, x + s, 132 - h, DK); a.rect(x + s - 1, 132 - h - 4, 3, 5, DK); a.put(x + s, 132 - h - 5, DK); } };
  P('crop-ears-left', 'Dark ears of crop, left, swaying', 'front', 'foreground', F, ears(0, 120));
  P('crop-ears-right', 'Dark ears of crop, right, swaying', 'front', 'foreground', F, ears(121, W));
  SCENES.push({ id: F, name: 'Farm field with a barn', w: W, h: H, parts: [
    at('farm-sky'), cloudAt('farm-cloud-a', 60, 30, 9), cloudAt('farm-cloud-b', 110, 150, 9), cloudAt('farm-cloud-c', 210, 250, 12),
    at('farm-hills-far'), at('farm-hills-near'), at('far-bush-6'), at('far-bush-8'), at('far-bush-6', 100, 0), at('far-bush-7'),
    at('pasture'), at('crop-field'), at('silo'), at('red-barn'), at('wind-pump'), at('field-fence'), at('hay-bale'), at('hay-bale', 24, 8), at('hay-bale', 90, -2), at('tractor'),
    at('hen-white'), at('hen-brown'), at('hen-white-b'), birdAt('blue-bird-a', 40, 0, 3), birdAt('blue-bird-b', 40, 1, 3), birdAt('blue-bird-a', 40, 2, 3),
    at('farm-edge'), at('crop-ears-left'), at('crop-ears-right'),
  ] });
}

export const PIECES = PARTS;

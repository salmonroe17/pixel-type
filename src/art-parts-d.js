// Six street scenes from art-rooms-b.js pulled apart into pieces: city by day, neon night, suburb,
// bus stop in the rain, rooftop at sunset, market street. Each piece is drawn alone on a canvas
// cropped tight to it; stacking a scene's `parts` back to front rebuilds the original picture.
// A part with a `path` travels: at frame f = floor(t * ART_FPS) its x is
//   min + mod(x - min + floor(f / every) * step, wrap)     (dx is the same speed in pixels a second)
import { Art, hex, hash, ART_FPS, T, HLT } from './art-kit.js';

const W = 240, H = 135;
const FL = T('#fff3a8', '#ffb02e', '#e8541c'), IRON = hex('#1a1622');

// a canvas that takes scene coordinates and keeps only its own box
class Cel extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; }
  put(x, y, c, a = 1) { super.put(Math.round(x) - this.ox, Math.round(y) - this.oy, c, a); }
}

export const PARTS = [], SCENES = [];
const at = {};
let cur = null;
const scene = (id, name) => { cur = { id, name, w: W, h: H, parts: [] }; SCENES.push(cur); };
// place a piece: offset from where it was drawn, and a path if it travels
const put = (id, dx = 0, dy = 0, path) => {
  const x = at[id][0] + dx, y = at[id][1] + dy, e = { part: id, x, y };
  if (path) e.path = { dx: +(path.step * ART_FPS / path.every).toFixed(3), wrap: path.wrap, every: path.every, step: path.step, min: x + path.lo };
  cur.parts.push(e);
};
// a piece: `box` is where it sits in its scene, `fn(a, f)` draws it in scene coordinates
function part(id, name, layer, group, [x, y, w, h], fn, place = true) {
  PARTS.push({ id, name, kind: 'parts', layer, group, w, h, from: cur.id, draw(t) { const a = new Cel(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
  at[id] = [x, y];
  if (place) put(id);
}

// ---------- shapes and things, as in art-rooms-b.js ----------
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
function cloud(a, x, y, w, l, d, kind = 0) {
  a.rect(x, y, w, 3, l); a.rect(x + 3, y - 2, w - 8, 2, l); a.rect(x + (kind ? 5 : (w >> 1) - 1), y - 4, Math.floor(w / 3), 2, l);
  if (kind === 2) a.rect(x + w - 12, y - 3, 6, 1, l);
  if (d) { a.rect(x + 2, y + 2, w - 4, 1, d); a.rect(x + w - 5, y, 3, 2, d); }
}
// one bird in two held wing shapes; `i` is its beat (0 or 1)
function bird(a, f, x, y, c, i) { const by = y + (((f >> 4) + i) % 2), up = ((f >> 2) + i) % 2; a.put(x, by, c); a.put(x - 1, by - (up ? 1 : 0), c); a.put(x + 1, by - (up ? 1 : 0), c); a.put(x - 2, by + (up ? -1 : 1), c); a.put(x + 2, by + (up ? -1 : 1), c); }
function rain(a, f, c, n = 40, slant = 1) { for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, 5) * (W + 40)) - 20, y0 = Math.floor(hash(i, 9) * H), y = (y0 + (f >> 0) * 6 + i * 7) % (H + 10) - 5; for (let q = 0; q < 4; q++) a.put(x - Math.floor(q * slant / 2), y + q, c); } }
function tree(a, x, y, r, [l, m, d], trunk, th = 6) {
  a.rect(x - 1, y - th, 2, th, trunk); a.put(x, y - th, trunk);
  const cy = y - th - r + 2;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) a.put(x + i, cy + j, i + j < -r * 0.6 ? l : i + j > r * 0.75 ? d : m);
}
function bricks(a, x, y, w, h, d, l, seed = 1, bw = 10, bh = 5, many = 0.2) {
  for (let j = 0, r = 0; j + bh <= h; j += bh, r++) for (let i = (r % 2) * (bw >> 1) - bw; i < w; i += bw) {
    const k = hash(i * 0.37 + seed, r * 1.3 + seed);
    if (k < many) { for (let q = Math.max(0, i); q < Math.min(w, i + bw); q++) a.put(x + q, y + j + bh - 1, d); if (i + bw - 1 >= 0 && i + bw - 1 < w) a.rect(x + i + bw - 1, y + j, 1, bh, d); } else if (l && k > 0.95) { for (let q = Math.max(0, i + 1); q < Math.min(w, i + bw - 2); q++) a.put(x + q, y + j, l); }
  }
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
function orbc(a, cx, cy, r, [l, m, d]) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, x + y < -r * 0.7 ? l : x + y > r * 0.7 ? d : m); }
const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };
function skyline(a, base, c, seed, lo, hi, win, x0 = 0, x1 = W) {
  for (let x = x0, i = 0; x < x1; i++) {
    const w = 8 + Math.floor(hash(i, seed) * 14), h = lo + Math.floor(hash(i, seed + 7) * (hi - lo)), ww = Math.min(w, x1 - x);
    a.rect(x, base - h, ww, h, c); if (hash(i, seed + 2) > 0.6 && ww > 7) a.rect(x + 2, base - h - 3, ww - 5, 3, c);
    if (win) for (let wy = base - h + 3; wy < base - 3; wy += 5) for (let wx = x + 2; wx < x + ww - 2; wx += 4) if (hash(wx, wy + seed) > 0.66) a.rect(wx, wy, 2, 2, win);
    x += w;
  }
}
function bldg(a, x, y, w, h, [l, m, d], o = {}) {
  a.rect(x, y - h, w, h, m); a.rect(x, y - h, 2, h, l); a.rect(x + w - 3, y - h, 3, h, d); a.rect(x - 1, y - h - 2, w + 2, 3, l); a.rect(x - 1, y - h + 1, w + 2, 1, d);
  const win = o.win || hex('#bfe4fa'), cols = o.cols || Math.floor((w - 6) / 11), rows = o.rows ?? Math.floor((h - (o.shop || 0) - 8) / 14), gap = (w - 5 - cols * 6) / (cols + 1);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const wx = Math.round(x + 2 + gap + c * (6 + gap)), wy = y - h + 7 + r * 14; a.rect(wx, wy, 6, 8, d); a.rect(wx, wy, 5, 7, o.lit && o.lit(r, c) ? o.litC : win); a.rect(wx, wy + 3, 5, 1, d); a.rect(wx - 1, wy + 8, 8, 1, l); }
}
function car(a, x, y, [l, m, d], dir = 1, glass = hex('#bfe4fa')) {
  a.rect(x + 2, y, 22, 1, hex('#2a2c3e'));
  a.rect(x, y - 7, 24, 5, m); a.rect(x + 5, y - 11, 13, 4, m); a.rect(x + 5, y - 11, 13, 1, l); a.rect(x, y - 7, 5, 1, l); a.rect(x + 18, y - 7, 6, 1, l); a.rect(x, y - 3, 24, 1, d);
  a.rect(x + 7, y - 10, 4, 3, glass); a.rect(x + 12, y - 10, 4, 3, glass);
  for (const wx of [x + 5, x + 18]) { disc(a, wx, y - 2, 2, IRON); a.put(wx, y - 2, hex('#a9b2c8')); }
  a.rect(dir > 0 ? x + 23 : x, y - 6, 1, 2, hex('#fff3a8')); a.rect(dir > 0 ? x : x + 23, y - 6, 1, 2, hex('#e8484e'));
}
function awning(a, x, y, w, c1, c2, sh) { if (sh) a.rect(x + 2, y + 6, w, 3, sh); for (let i = 0; i < w; i++) { const c = (i >> 2) % 2 ? c1 : c2; a.rect(x + i, y, 1, 5 + (i % 4 === 1 || i % 4 === 2 ? 1 : 0), c); } a.rect(x, y, w, 1, HLT); }
function bench(a, x, y, c, d) { a.rect(x, y - 6, 16, 2, c); a.rect(x, y - 10, 16, 3, c); a.rect(x, y - 10, 16, 1, HLT); a.rect(x + 1, y - 4, 1, 4, d); a.rect(x + 14, y - 4, 1, 4, d); a.rect(x, y - 5, 16, 1, d); a.rect(x + 3, y, 16, 1, d); }

// two bird pieces (one per wing beat) and the flock's places: the same crossing as `birds` in art-rooms-b.js
function flock(pre, what, y, c, n, slow, x0) {
  for (let i = 0; i < 2; i++) part(`${pre}-bird-${'ab'[i]}`, i ? `${what}, off beat` : what, 'sky', 'animals', [0, 0, 5, 4], (a, f) => bird(a, f, 2, 1, c, i), false);
  for (let i = 0; i < n; i++) { const m = (x0 + i * 13) % (W + 40); put(`${pre}-bird-${'ab'[i % 2]}`, m - 42, y + i * 4 - 1, { every: slow, step: 1, wrap: W + 40, lo: -m }); }
}

// ================= City street by day =================
scene('rb-city-day', 'City street by day');
{
  const DK = hex('#161a2c'), RDW = hex('#4c5068'), BR = T('#e89a7a', '#c4604a', '#8a3a3c'), CR = T('#fff4d8', '#ecd8b0', '#b89a78'), TL = T('#8adcd0', '#3a9a9c', '#226a78'), G = T('#a4e06a', '#58b04a', '#2e7444');
  part('pd-city-sky', 'Blue day sky', 'sky', 'skies', [0, 0, 240, 135], (a) => sky(a, [[26, '#4aa4ec'], [24, '#6ebcf2'], [22, '#9ad2f6'], [63, '#c8e8fa']]));
  part('pd-city-cloud-wide', 'White cloud, wide', 'sky', 'clouds', [60, 22, 36, 7], (a) => cloud(a, 60, 26, 36, hex('#ffffff'), hex('#d4e8f8'), 0), false);
  put('pd-city-cloud-wide', 0, 0, { every: 9, step: 1, wrap: W + 60, lo: -100 });
  part('pd-city-cloud-small', 'White cloud, small', 'sky', 'clouds', [190, 40, 24, 7], (a) => cloud(a, 190, 44, 24, hex('#ffffff'), hex('#d4e8f8'), 1), false);
  put('pd-city-cloud-small', 0, 0, { every: 9, step: 1, wrap: W + 60, lo: -230 });
  part('pd-city-skyline-far', 'Far skyline, pale blue', 'far', 'buildings', [0, 47, 240, 53], (a) => skyline(a, 100, hex('#b4d4ee'), 3, 26, 52));
  part('pd-city-skyline-near', 'Near skyline with windows, blue', 'far', 'buildings', [0, 68, 240, 32], (a) => skyline(a, 100, hex('#98c0e4'), 8, 14, 34, hex('#c8e8fa')));
  part('pd-city-ground', 'Pavement and road', 'mid', 'ground', [0, 100, 240, 35], (a) => {
    a.rect(0, 100, W, 10, hex('#c8ccd8')); a.rect(0, 100, W, 1, hex('#e8ecf4')); a.rect(0, 109, W, 2, hex('#8a90a8')); a.rect(0, 111, W, 24, RDW);
    for (let x = 6; x < W; x += 30) a.rect(x, 121, 16, 2, hex('#e8ecf4')); for (let x = 20; x < W; x += 26) a.rect(x, 101, 1, 8, hex('#a8aec0'));
    poly(a, [[236, 100], [240, 100], [240, 109], [240, 109]], hex('#a8aec0'));   // the teal shop's shadow, where it runs off the frame
  });
  part('pd-city-cafe', 'Brick corner cafe', 'mid', 'buildings', [9, 18, 56, 82], (a) => {
    bldg(a, 10, 100, 54, 80, BR, { shop: 24, cols: 4 }); bricks(a, 12, 24, 48, 52, BR[2], BR[0], 2, 8, 4, 0.1);
    a.rect(14, 80, 46, 20, hex('#3a2a3a')); a.rect(16, 84, 18, 12, hex('#bfe4fa')); a.rect(16, 84, 18, 2, hex('#8ec8f2')); a.rect(25, 84, 1, 12, BR[2]); a.rect(40, 82, 12, 18, hex('#6a3a2a')); a.rect(42, 84, 8, 8, hex('#bfe4fa')); a.put(50, 92, HLT);
    awning(a, 12, 74, 50, hex('#e8484e'), hex('#fff4d8'), hex('#2a1c2a'));
  });
  part('pd-city-cafe-table', 'Cafe table and stool', 'near', 'props', [3, 94, 10, 6], (a) => { a.rect(6, 94, 7, 1, HLT); a.rect(9, 95, 1, 5, DK); a.rect(3, 97, 3, 1, BR[2]); a.rect(4, 98, 1, 2, DK); });
  part('pd-city-cream-shop', 'Cream shop with a blue front', 'mid', 'buildings', [63, 42, 49, 67], (a) => {
    poly(a, [[64, 100], [100, 100], [112, 109], [76, 109]], hex('#a8aec0'));
    bldg(a, 64, 100, 36, 56, CR, { shop: 22, cols: 2 }); a.rect(68, 82, 28, 18, hex('#27508c')); a.rect(70, 84, 12, 12, hex('#bfe4fa')); a.rect(86, 84, 8, 16, hex('#3e7ec8')); a.rect(68, 80, 28, 3, hex('#3e7ec8')); a.rect(68, 80, 28, 1, hex('#8ac4f0'));
    for (const [x, w] of [[72, 4], [78, 2], [82, 6]]) a.rect(x, 81, w, 1, HLT);
  });
  part('pd-city-teal-shop', 'Teal shop with a yellow awning', 'mid', 'buildings', [171, 26, 64, 74], (a) => {
    bldg(a, 172, 100, 62, 72, TL, { shop: 22, cols: 4 }); a.rect(176, 82, 54, 18, hex('#1c4454')); a.rect(178, 85, 22, 11, hex('#bfe4fa')); a.rect(178, 85, 22, 2, hex('#8ec8f2')); a.rect(206, 83, 10, 17, hex('#6a3a2a')); a.rect(220, 85, 8, 11, hex('#bfe4fa'));
    awning(a, 174, 76, 58, hex('#ffd23f'), hex('#fff4d8'), hex('#143040'));
    for (const [x, c] of [[180, '#e8484e'], [185, '#ffd23f'], [190, '#58b04a'], [195, '#e8484e']]) a.rect(x, 92, 3, 3, hex(c));
  });
  part('pd-city-wall', 'Low stone wall', 'mid', 'structures', [100, 90, 72, 10], (a) => { a.rect(100, 90, 72, 10, hex('#d8c8b0')); a.rect(100, 90, 72, 1, HLT); a.rect(100, 98, 72, 2, hex('#a89880')); for (let x = 106; x < 170; x += 12) a.rect(x, 92, 1, 6, hex('#a89880')); });
  part('pd-city-tree', 'Round street tree', 'mid', 'trees', [121, 68, 32, 41], (a) => { poly(a, [[136, 100], [154, 109], [142, 109], [130, 100]], hex('#a8aec0')); tree(a, 132, 100, 11, G, hex('#6a4430'), 12); });
  part('pd-city-traffic-light', 'Traffic light', 'mid', 'structures', [155, 58, 8, 42], (a, f) => {
    const tl = Math.floor(f / 24) % 3; a.rect(158, 70, 2, 30, DK); a.rect(155, 58, 8, 14, DK); a.rect(158, 60, 2, 2, tl === 2 ? hex('#ff5d4a') : hex('#5a1c1c')); a.rect(158, 64, 2, 2, tl === 1 ? hex('#ffd23f') : hex('#5a4a1c')); a.rect(158, 68, 2, 2, tl === 0 ? hex('#62f08e') : hex('#1c4a2a'));
  });
  part('pd-city-car', 'Yellow car', 'mid', 'vehicles', [-30, 109, 24, 12], (a) => car(a, -30, 120, T('#ffe27a', '#f0b030', '#a87020'), 1), false);
  put('pd-city-car', 0, 0, { every: 1, step: 3, wrap: 360, lo: 0 });
  part('pd-city-pigeon', 'Pigeon, pecking', 'near', 'animals', [114, 104, 6, 5], (a, f) => { const pk = (f >> 2) % 6 === 0 ? 1 : 0; a.rect(114, 106, 4, 2, hex('#6a7088')); a.rect(117, 104 + pk, 2, 2, hex('#6a7088')); a.put(119, 105 + pk, hex('#ffb02e')); a.put(114, 108, hex('#e8484e')); });
  flock('pd-city', 'Bird, blue', 34, hex('#3a5a8a'), 2, 3, 150);
  part('pd-city-kerb', 'Kerb in shadow', 'front', 'foreground', [0, 130, 240, 5], (a) => a.rect(0, 130, W, 5, DK));
  part('pd-city-lamp', 'Street lamp silhouette', 'front', 'foreground', [204, 20, 26, 112], (a) => { a.rect(224, 20, 3, 112, DK); a.rect(206, 20, 20, 2, DK); a.rect(204, 22, 8, 3, DK); a.rect(221, 126, 9, 4, DK); });
  part('pd-city-hydrant', 'Hydrant silhouette', 'front', 'foreground', [20, 118, 10, 12], (a) => { a.rect(22, 120, 6, 10, DK); a.rect(20, 123, 10, 2, DK); a.rect(23, 118, 4, 2, DK); });
}

// ================= Neon street at night =================
scene('rb-neon-night', 'Neon street at night');
{
  const DK = hex('#07050f'), B = T('#3c3670', '#211c48', '#14102e'), PK = hex('#ff4da6'), CY = hex('#3ae8f0'), YL = hex('#ffe066'), RD = hex('#1b1740');
  part('pd-neon-sky', 'Violet night sky', 'sky', 'skies', [0, 0, 240, 135], (a) => sky(a, [[28, '#130b2e'], [26, '#221348'], [24, '#381b60'], [57, '#552676']]));
  part('pd-neon-stars', 'Five faint stars', 'sky', 'skies', [30, 6, 121, 23], (a, f) => { [[30, 8], [90, 14], [120, 6], [150, 20], [110, 28]].forEach(([x, y], i) => { if (((f >> 3) + i * 3) % 7 !== 3) a.put(x, y, hex('#c8b8f0')); }); });
  part('pd-neon-skyline-far', 'Far towers, violet, lit windows', 'far', 'buildings', [0, 32, 240, 68], (a) => skyline(a, 100, hex('#4c3c88'), 5, 40, 74, hex('#8a7cc4')));
  part('pd-neon-skyline-near', 'Near skyline, deep violet', 'far', 'buildings', [0, 59, 240, 41], (a) => skyline(a, 100, hex('#2e2462'), 11, 20, 44, hex('#6a5aa8')));
  part('pd-neon-road', 'Wet night road with a kerb', 'mid', 'ground', [0, 100, 240, 35], (a) => { a.rect(0, 100, W, 8, hex('#3a3468')); a.rect(0, 100, W, 1, hex('#5a5290')); a.rect(0, 108, W, 27, RD); a.rect(0, 108, W, 1, DK); });
  part('pd-neon-tall-block', 'Tall block with a lit bottle shop', 'mid', 'buildings', [-1, 2, 72, 98], (a) => {
    bldg(a, 0, 100, 70, 96, B, { shop: 24, cols: 5, win: hex('#161230'), lit: (r, c) => (r * 3 + c * 5) % 7 === 0, litC: hex('#ffd890') });
    a.rect(6, 78, 58, 22, DK); a.rect(8, 82, 30, 14, hex('#ffd890')); a.rect(8, 82, 30, 3, hex('#ffb060')); a.rect(18, 82, 1, 14, DK); a.rect(28, 82, 1, 14, DK); a.rect(44, 82, 12, 18, hex('#5a2a4a')); a.rect(46, 84, 8, 8, hex('#ffb060'));
    for (const [x, h] of [[10, 5], [14, 7], [22, 4], [31, 6]]) a.rect(x, 96 - h, 3, h, hex('#8a4a30'));
    a.rect(6, 74, 58, 3, hex('#7a2a6a')); a.rect(6, 74, 58, 1, PK);
  });
  part('pd-neon-standing-sign', 'Standing neon sign, pink', 'mid', 'lights', [56, 22, 12, 50], (a, f) => {
    const on1 = f % 40 < 34 && f % 40 !== 2;
    a.rect(56, 22, 12, 50, DK); a.rect(57, 23, 10, 48, hex('#3a1440')); if (on1) { a.rect(58, 24, 8, 1, PK); a.rect(58, 69, 8, 1, PK); a.rect(58, 24, 1, 46, PK); a.rect(65, 24, 1, 46, PK); for (const [y, w, x] of [[29, 4, 60], [33, 2, 61], [38, 4, 60], [42, 4, 60], [47, 2, 60], [51, 4, 60], [56, 2, 62], [60, 4, 60], [64, 4, 60]]) a.rect(x, y, w, 2, HLT); }
  });
  part('pd-neon-noodle-bar', 'Noodle bar front, cyan trim', 'mid', 'buildings', [149, 28, 52, 72], (a) => {
    bldg(a, 150, 100, 50, 70, B, { shop: 22, cols: 4, win: hex('#161230'), lit: (r, c) => (r + c * 2) % 5 === 1, litC: hex('#8adcf0') });
    a.rect(154, 80, 42, 20, DK); a.rect(156, 84, 24, 12, hex('#8adcf0')); a.rect(156, 84, 24, 3, hex('#4ab0d8')); a.rect(184, 82, 10, 18, hex('#2a3a6a'));
    a.rect(150, 76, 50, 2, hex('#1c6a7c')); a.rect(150, 76, 50, 1, CY);
  });
  part('pd-neon-lamp-shop', 'Shop front with chasing lamps', 'mid', 'buildings', [199, 14, 42, 86], (a, f) => {
    bldg(a, 200, 100, 40, 84, T('#443a78', '#28204e', '#171232'), { shop: 22, cols: 3, win: hex('#161230'), lit: (r, c) => (r * 2 + c) % 6 === 2, litC: hex('#ffd890') });
    a.rect(204, 80, 32, 20, DK); a.rect(206, 84, 28, 12, hex('#ffd890')); a.rect(206, 84, 28, 3, hex('#ffb060')); a.rect(219, 84, 2, 12, DK);
    for (let i = 0; i < 10; i++) a.rect(204 + i * 3, 76, 2, 2, ((f >> 2) + i) % 5 === 0 ? HLT : ((f >> 2) + i) % 5 === 1 ? YL : hex('#7a5a2a'));
  });
  part('pd-neon-bowl-sign', 'Neon bowl sign with steam', 'mid', 'lights', [160, 54, 30, 20], (a, f) => {
    a.rect(160, 54, 30, 20, DK); a.rect(161, 55, 28, 18, hex('#0c2a3a'));
    const on2 = f % 56 > 4; if (on2) { a.rect(167, 64, 16, 1, CY); a.rect(168, 65, 14, 3, CY); a.rect(170, 68, 10, 1, CY); a.rect(172, 69, 6, 1, CY); a.rect(178, 60, 8, 1, YL); a.rect(179, 61, 1, 3, YL); const sp = (f >> 3) % 2; for (const x of [170, 174]) { a.rect(x + sp, 59, 1, 3, HLT); a.rect(x + 1 - sp, 57, 1, 2, HLT); } }
  });
  part('pd-neon-arrow-sign', 'Hanging arrow sign', 'mid', 'lights', [96, 40, 30, 22], (a, f) => {
    const ar = (f >> 2) % 4; a.rect(96, 50, 30, 12, DK); for (let i = 0; i < 3; i++) { const c = i === ar ? HLT : i < ar || ar === 3 ? PK : hex('#5a1c4a'); poly(a, [[100 + i * 8, 52], [104 + i * 8, 56], [100 + i * 8, 60]], c); }
    a.rect(110, 40, 1, 10, DK);
  });
  part('pd-neon-lamp-string', 'Wire of hanging lamps', 'mid', 'lights', [70, 36, 81, 16], (a, f) => {
    a.line(70, 36, 150, 44, DK);
    for (const [x, c] of [[84, YL], [104, PK], [124, CY], [140, YL]]) { const y = 36 + Math.round((x - 70) / 10) + 2; a.rect(x, y, 1, 3, DK); a.rect(x - 1, y + 3, 3, 4, ((f >> 3) + x) % 6 ? c : hex('#4a3a6a')); }
  });
  part('pd-neon-reflections', 'Neon reflections on the wet road', 'mid', 'water', [6, 111, 230, 17], (a, f) => {
    for (const [x, w, c, k] of [[8, 30, '#ffb060', 0], [58, 8, '#ff4da6', 1], [96, 26, '#ff4da6', 2], [156, 24, '#3ae8f0', 0], [206, 28, '#ffb060', 1]]) for (let r = 0; r < 5; r++) { const sx = x + ((((f >> 3) + r + k) % 3) - 1) * 2 + r; a.rect(sx, 111 + r * 4, Math.max(3, w - r * 5), 1, hex(c)); }
  });
  part('pd-neon-car', 'Dark car with tail lamps', 'mid', 'vehicles', [250, 109, 30, 13], (a) => { const cx = 250; a.rect(cx, 113, 20, 6, DK); a.rect(cx + 4, 109, 11, 4, DK); a.rect(cx + 19, 114, 1, 2, hex('#ff3a4a')); a.rect(cx, 114, 1, 2, YL); a.rect(cx + 22, 115, 8, 1, hex('#a81e44')); a.rect(cx + 2, 121, 16, 1, hex('#ff3a4a')); }, false);
  put('pd-neon-car', 0, 0, { every: 1, step: -4, wrap: 576, lo: -572 });
  part('pd-neon-grate', 'Steaming street grate', 'near', 'props', [128, 82, 10, 24], (a, f) => { const st = (f >> 3) % 4; a.rect(128, 104, 10, 2, DK); for (let q = 0; q < 4; q++) a.rect(130 + ((q + st) % 2) * 2, 100 - q * 5 - st, 3 + (q > 1 ? 1 : 0), 2, q > 1 ? hex('#4c3c88') : hex('#8a7cc4')); });
  part('pd-neon-kerb', 'Kerb in shadow, night', 'front', 'foreground', [0, 130, 240, 5], (a) => a.rect(0, 130, W, 5, DK));
  part('pd-neon-pole', 'Utility pole and wires', 'front', 'foreground', [0, 0, 241, 135], (a) => { a.rect(0, 0, 4, H, DK); a.rect(0, 12, 12, 2, DK); a.rect(4, 16, 6, 8, DK); a.line(4, 13, 240, 2, DK); a.line(4, 16, 240, 9, DK); });
  part('pd-neon-railing', 'Railing silhouette', 'front', 'foreground', [164, 118, 76, 14], (a) => { for (let x = 168; x < W; x += 12) a.rect(x, 118, 2, 14, DK); a.rect(164, 118, 76, 2, DK); a.rect(164, 124, 76, 1, DK); });
}

// ================= Suburban street =================
scene('rb-suburb', 'Suburban street');
{
  const DK = hex('#1c2a30'), G = T('#b4e87a', '#6cbc56', '#3a8248'), WH = T('#ffffff', '#f0e8dc', '#c4b4a8'), TR = hex('#6a4430'), LV = hex('#c8c0e4'), FT = hex('#a8c4a8');
  part('pd-suburb-sky', 'Peach morning sky', 'sky', 'skies', [0, 0, 240, 135], (a) => sky(a, [[24, '#ffb088'], [22, '#ffc89c'], [22, '#ffdfb8'], [67, '#fff1d8']]));
  part('pd-suburb-sun', 'Pale morning sun', 'sky', 'sun-moon', [28, 38, 25, 25], (a) => disc(a, 40, 50, 12, hex('#fff8e0')));
  part('pd-suburb-cloud-wide', 'Cream cloud, wide', 'sky', 'clouds', [100, 20, 34, 7], (a) => cloud(a, 100, 24, 34, hex('#fff8ec'), hex('#ffd8c0'), 2), false);
  put('pd-suburb-cloud-wide', 0, 0, { every: 10, step: 1, wrap: W + 60, lo: -140 });
  part('pd-suburb-cloud-small', 'Cream cloud, small', 'sky', 'clouds', [230, 36, 24, 7], (a) => cloud(a, 230, 40, 24, hex('#fff8ec'), hex('#ffd8c0'), 0), false);
  put('pd-suburb-cloud-small', 0, 0, { every: 10, step: 1, wrap: W + 60, lo: -270 });
  part('pd-suburb-hills', 'Far hills, pale lilac', 'far', 'mountains', [0, 66, 240, 24], (a) => land(a, prof(72, 6, 2.2, 6, 0.03), LV, hex('#d8d2ee'), 90));
  const far = (r) => (a) => { disc(a, 30, 80, r, FT); a.rect(29, 84, 2, 10, FT); };
  part('pd-suburb-far-tree-8', 'Far tree, hazy, smallest', 'far', 'trees', [22, 72, 17, 22], far(8), false);
  part('pd-suburb-far-tree-9', 'Far tree, hazy, small', 'far', 'trees', [21, 71, 19, 23], far(9), false);
  part('pd-suburb-far-tree-10', 'Far tree, hazy, medium', 'far', 'trees', [20, 70, 21, 24], far(10), false);
  part('pd-suburb-far-tree-11', 'Far tree, hazy, large', 'far', 'trees', [19, 69, 23, 25], far(11), false);
  part('pd-suburb-far-tree-12', 'Far tree, hazy, largest', 'far', 'trees', [18, 68, 25, 26], far(12), false);
  for (const [x, r] of [[8, 9], [30, 12], [100, 10], [118, 8], [196, 11], [230, 10]]) put(`pd-suburb-far-tree-${r}`, x - 30, 0);
  part('pd-suburb-lawn', 'Lawn strip', 'mid', 'ground', [0, 90, 240, 18], (a) => { a.rect(0, 90, W, 18, G[1]); a.rect(0, 90, W, 1, G[0]); });
  part('pd-suburb-road', 'Pavement and road, suburb', 'mid', 'ground', [0, 108, 240, 27], (a) => {
    a.rect(0, 108, W, 6, hex('#e0d8cc')); a.rect(0, 108, W, 1, HLT); a.rect(0, 114, W, 21, hex('#6a6878')); a.rect(0, 114, W, 1, hex('#4a4858'));
    for (let x = 14; x < W; x += 34) a.rect(x, 123, 18, 1, hex('#e0d8cc')); for (let x = 12; x < W; x += 30) a.rect(x, 109, 1, 5, hex('#b8ac9c'));
  });
  part('pd-suburb-drive', 'Driveway', 'mid', 'ground', [104, 96, 23, 12], (a) => poly(a, [[104, 108], [126, 108], [124, 96], [108, 96]], hex('#d8d0c4')));
  part('pd-suburb-house-blue', 'Cream house with a blue roof and garage', 'mid', 'buildings', [40, 45, 72, 55], (a, f) => {
    poly(a, [[98, 94], [114, 100], [58, 100], [42, 94]], G[2]);
    house(a, 42, 94, 40, 18, T('#fff4d8', '#f0dcb4', '#bca07c'), T('#8ac4f0', '#3e7ec8', '#27508c'), { chim: 1, door: 6, wx: 24, rh: 12 });
    a.rect(56, 82, 6, 6, IRON); a.rect(57, 83, 4, 4, hex('#bfe4fa')); a.rect(59, 83, 1, 4, IRON);
    a.rect(82, 80, 24, 14, hex('#f0dcb4')); a.rect(82, 78, 26, 3, hex('#3e7ec8')); a.rect(82, 78, 26, 1, hex('#8ac4f0')); a.rect(85, 83, 18, 11, WH[2]); for (const y of [85, 88, 91]) a.rect(85, y, 18, 1, hex('#9a8c80')); a.rect(104, 81, 2, 13, hex('#bca07c'));
    const sm = (f >> 3) % 4; for (let q = 0; q < 3; q++) a.rect(76 + ((q + sm) % 2), 56 - q * 4 - sm, 2 + (q > 1 ? 1 : 0), 2, q > 1 ? hex('#ffd8c0') : WH[0]);
  });
  part('pd-suburb-car', 'Red car, parked', 'mid', 'vehicles', [104, 95, 24, 12], (a) => car(a, 104, 106, T('#ff9a8a', '#e05a4a', '#a0303a'), -1));
  part('pd-suburb-house-pink', 'Pink house with a window box', 'mid', 'buildings', [170, 63, 65, 39], (a) => {
    poly(a, [[222, 96], [236, 102], [186, 102], [172, 96]], G[2]);
    house(a, 172, 96, 50, 20, T('#ffe0d0', '#f0b8a0', '#b88070'), T('#a8848c', '#7a5866', '#523a4a'), { door: 22, wx: 36, rh: 13, chim: 1 });
    a.rect(178, 82, 10, 8, IRON); a.rect(179, 83, 8, 6, hex('#bfe4fa')); a.rect(183, 83, 1, 6, IRON); a.rect(177, 90, 12, 2, hex('#e8484e')); a.put(179, 89, hex('#ffe066')); a.put(183, 89, hex('#ff9ad0')); a.put(186, 89, hex('#ffe066'));
  });
  part('pd-suburb-fence', 'White picket fence', 'mid', 'structures', [128, 97, 44, 9], (a) => { for (let x = 128; x < 172; x += 4) { a.rect(x, 98, 2, 8, WH[0]); a.put(x, 97, WH[0]); a.put(x + 1, 98, WH[2]); } a.rect(128, 100, 44, 1, WH[1]); a.rect(128, 104, 44, 1, WH[2]); });
  part('pd-suburb-mailbox', 'Blue mailbox', 'mid', 'props', [161, 95, 8, 13], (a) => { a.rect(164, 100, 1, 8, DK); a.rect(161, 96, 7, 4, hex('#3e7ec8')); a.rect(161, 96, 7, 1, hex('#8ac4f0')); a.rect(168, 95, 1, 3, hex('#e8484e')); });
  part('pd-suburb-big-tree', 'Big tree with a tyre swing', 'mid', 'trees', [-2, 35, 46, 73], (a, f) => {
    poly(a, [[26, 102], [46, 108], [22, 108], [14, 102]], G[2]);
    a.rect(16, 64, 5, 38, TR); a.rect(16, 64, 1, 38, hex('#9a6a48')); a.rect(21, 74, 14, 2, TR); orbc(a, 18, 52, 17, G); orbc(a, 32, 60, 9, G); orbc(a, 6, 62, 8, G);
    const sw = [-2, 0, 2, 0][(f >> 3) % 4]; a.line(32, 76, 32 + sw, 90, DK); disc(a, 32 + sw, 93, 3, DK); a.put(32 + sw, 93, G[1]);
  });
  part('pd-suburb-sprinkler', 'Lawn sprinkler', 'near', 'props', [129, 102, 33, 6], (a, f) => { const sp = (f >> 2) % 4; a.rect(144, 106, 2, 2, DK); for (let q = 1; q < 5; q++) { a.put(145 - q * (sp + 1), 105 - [0, 2, 3, 3, 2][q], hex('#d8f4ff')); a.put(145 + q * (4 - sp), 105 - [0, 2, 3, 3, 2][q], hex('#d8f4ff')); } });
  flock('pd-suburb', 'Bird, dusty red', 30, hex('#8a5a5a'), 2, 3, 80);
  part('pd-suburb-hedge', 'Dark hedge', 'front', 'foreground', [0, 126, 240, 9], (a) => { land(a, prof(128, 2, 1, 4, 0.3), DK); a.rect(0, 131, W, 4, DK); });
  part('pd-suburb-leaves', 'Corner leaves, dark', 'front', 'foreground', [199, -6, 47, 36], (a) => { for (const [x, y, r] of [[232, 6, 12], [216, 2, 8], [238, 22, 7], [204, 0, 5]]) disc(a, x, y, r, DK); });
}

// ================= Bus stop in the rain =================
scene('rb-bus-stop-rain', 'Bus stop in the rain');
{
  const DK = hex('#10141f'), MT = T('#c4d0e0', '#7e8ca4', '#505c76'), RD = hex('#363e54'), WARM = hex('#ffd890');
  const rc = (x, w) => (a) => { a.rect(x, 12, w, 5, hex('#525f7c')); a.rect(x + 8, 8, w - 20, 4, hex('#525f7c')); a.rect(x + 4, 17, w - 10, 2, hex('#465370')); };
  const puddle = (x, y, k) => (a, f) => { ell(a, x, y, 9, 1, hex('#55627e')); const p = (f + k) % 24; if (p < 12) { const r = 1 + (p >> 2) * 2; a.rect(x - r - 1, y, 2, 1, MT[0]); a.rect(x + r, y, 2, 1, MT[0]); } };
  part('pd-bus-sky', 'Grey rain sky', 'sky', 'skies', [0, 0, 240, 135], (a) => sky(a, [[28, '#3c4864'], [26, '#525f7c'], [24, '#6a7894'], [57, '#8494aa']]));
  part('pd-bus-cloud-wide', 'Rain cloud, wide', 'sky', 'clouds', [0, 8, 60, 11], rc(0, 60), false);
  put('pd-bus-cloud-wide', 0, 0, { every: 12, step: 1, wrap: W + 60, lo: -40 });
  part('pd-bus-cloud-small', 'Rain cloud, small', 'sky', 'clouds', [150, 8, 44, 11], rc(150, 44), false);
  put('pd-bus-cloud-small', 0, 0, { every: 12, step: 1, wrap: W + 60, lo: -190 });
  part('pd-bus-skyline-far', 'Far skyline, grey', 'far', 'buildings', [0, 35, 240, 61], (a) => skyline(a, 96, hex('#7888a2'), 6, 30, 60, hex('#9aa8bc')));
  part('pd-bus-skyline-near', 'Near skyline, slate, warm windows', 'far', 'buildings', [0, 58, 240, 38], (a) => skyline(a, 96, hex('#627190'), 13, 16, 36, WARM));
  part('pd-bus-ground', 'Pavement and wet road', 'mid', 'ground', [0, 96, 240, 39], (a) => {
    a.rect(0, 96, W, 12, hex('#6c7890')); a.rect(0, 96, W, 1, hex('#8e9ab0')); a.rect(0, 107, W, 2, hex('#4c566e')); a.rect(0, 109, W, 26, RD);
    for (let x = 16; x < W; x += 28) a.rect(x, 97, 1, 10, hex('#5a657e'));
  });
  part('pd-bus-lamp', 'Street lamp with its glow', 'mid', 'lights', [155, 26, 39, 81], (a, f) => {
    glow(a, 172, 42, 15, hex('#a8aa9c'), hex('#8e9aa4'), f, 0); poly(a, [[160, 96], [186, 96], [194, 107], [154, 107]], hex('#8e9ab0'));
    a.rect(171, 46, 2, 50, DK); a.rect(169, 94, 6, 2, DK); a.rect(166, 38, 12, 2, DK); a.rect(168, 40, 8, 4, WARM); a.rect(170, 40, 4, 2, HLT);
  });
  part('pd-bus-shelter', 'Bus stop shelter', 'mid', 'structures', [34, 52, 90, 44], (a) => {
    a.rect(40, 62, 78, 34, hex('#7a8aa4')); a.rect(40, 62, 78, 12, hex('#8c9cb4')); for (const x of [40, 66, 92, 116]) a.rect(x, 58, 2, 38, DK);
    a.rect(44, 66, 6, 1, HLT); a.rect(46, 68, 3, 1, HLT); a.rect(70, 70, 6, 1, HLT);
    a.rect(34, 52, 90, 5, MT[1]); a.rect(34, 52, 90, 1, MT[0]); a.rect(34, 56, 90, 2, MT[2]); a.rect(120, 53, 4, 3, MT[2]);
  });
  part('pd-bus-bench', 'Wooden bench', 'mid', 'props', [50, 86, 19, 11], (a) => bench(a, 50, 96, hex('#d8a468'), hex('#5e3e2a')));
  part('pd-bus-advert', 'Lit advert panel', 'mid', 'lights', [96, 64, 28, 43], (a, f) => {
    a.rect(96, 64, 18, 28, DK); a.rect(98, 66, 14, 24, f % 90 > 3 ? hex('#fff0c0') : WARM); a.rect(98, 82, 14, 8, hex('#ff8a6a')); disc(a, 105, 74, 3, hex('#ffd23f')); a.rect(100, 84, 10, 1, hex('#fff0c0')); a.rect(100, 87, 6, 1, hex('#fff0c0'));
    poly(a, [[96, 96], [116, 96], [124, 107], [100, 107]], hex('#98a0a8'));
  });
  part('pd-bus-stop-sign', 'Bus stop sign with a timetable', 'mid', 'structures', [129, 51, 11, 45], (a) => { a.rect(134, 60, 2, 36, DK); disc(a, 134, 56, 5, hex('#3e7ec8')); disc(a, 134, 56, 3, HLT); a.rect(132, 55, 5, 2, hex('#3e7ec8')); a.rect(130, 64, 10, 8, MT[0]); for (const y of [66, 68, 70]) a.rect(132, y, 6, 1, MT[2]); });
  part('pd-bus-bin', 'Litter bin', 'mid', 'props', [21, 82, 10, 14], (a) => { a.rect(22, 84, 8, 12, MT[2]); a.rect(21, 82, 10, 2, MT[1]); a.rect(24, 86, 1, 8, MT[1]); });
  part('pd-bus-bus', 'Teal bus with wipers going', 'mid', 'vehicles', [178, 62, 62, 45], (a, f) => {
    const bx = 190;
    a.rect(bx, 62, 50, 40, hex('#3ab0a8')); a.rect(bx, 62, 50, 2, hex('#8ae0d8')); a.rect(bx, 90, 50, 8, hex('#f4f0e0')); a.rect(bx, 98, 50, 4, hex('#1e6a70')); a.rect(bx, 62, 2, 38, hex('#8ae0d8'));
    a.rect(bx + 2, 68, 10, 16, hex('#1c2a4a')); a.rect(bx + 3, 69, 8, 14, hex('#55627e')); const wp = (f >> 2) % 4; a.line(bx + 7, 82, bx + 7 + [-3, -1, 2, 0][wp], 72, DK);
    for (let x = bx + 16; x < W; x += 12) { a.rect(x, 68, 10, 12, WARM); a.rect(x, 68, 10, 2, hex('#fff0c0')); a.rect(x + 3, 74, 4, 6, hex('#8a6a5a')); a.rect(x + 3, 72, 4, 3, hex('#c89a7a')); }
    a.rect(bx + 14, 64, 34, 3, DK); for (const [x, w] of [[bx + 18, 6], [bx + 26, 3], [bx + 31, 8]]) a.rect(x, 65, w, 1, hex('#ffb02e'));
    a.rect(bx, 92, 3, 3, HLT); a.rect(bx - 12, 93, 12, 1, hex('#c4d0e0')); disc(a, bx + 14, 102, 4, DK); disc(a, bx + 42, 102, 4, DK); a.put(bx + 14, 102, MT[1]); a.put(bx + 42, 102, MT[1]);
  });
  part('pd-bus-reflections', 'Light reflections on the wet road', 'mid', 'water', [96, 112, 138, 13], (a, f) => {
    for (const [x, w, c, k] of [[164, 18, '#ffd890', 0], [98, 14, '#ff8a6a', 1], [192, 40, '#ffd890', 2], [186, 6, '#ffffff', 1]]) for (let r = 0; r < 4; r++) a.rect(x + ((((f >> 3) + r + k) % 3) - 1) * 2 + r, 112 + r * 4, Math.max(3, w - r * 4), 1, hex(c));
  });
  part('pd-bus-puddle-a', 'Puddle with rain rings', 'mid', 'water', [31, 117, 19, 3], puddle(40, 118, 0));
  part('pd-bus-puddle-b', 'Puddle with rain rings, second beat', 'mid', 'water', [111, 123, 19, 3], puddle(120, 124, 9));
  part('pd-bus-puddle-c', 'Puddle with rain rings, third beat', 'mid', 'water', [65, 111, 19, 3], puddle(74, 112, 17));
  part('pd-bus-rain', 'Slanting rain', 'near', 'weather', [0, 0, 240, 135], (a, f) => rain(a, f, hex('#aebace'), 46, 1));
  part('pd-bus-splashes', 'Rain splashes on the pavement', 'near', 'weather', [8, 96, 213, 2], (a, f) => { for (let i = 0; i < 8; i++) { const p = (f + i * 5) % 12; if (p < 4) { const x = 10 + i * 29 + (i % 3) * 5; a.put(x - 1 - (p >> 1), 97 - (p >> 1), MT[0]); a.put(x + 1 + (p >> 1), 97 - (p >> 1), MT[0]); } } });
  part('pd-bus-kerb', 'Kerb in shadow, rain', 'front', 'foreground', [0, 130, 240, 5], (a) => a.rect(0, 130, W, 5, DK));
  part('pd-bus-drain-pipe', 'Drain pipe silhouette', 'front', 'foreground', [0, 0, 7, 135], (a) => { a.rect(0, 0, 5, H, DK); a.rect(5, 30, 2, 4, DK); a.rect(5, 80, 2, 4, DK); });
  part('pd-bus-bollard', 'Bollard silhouette', 'front', 'foreground', [13, 116, 8, 14], (a) => { a.rect(14, 118, 6, 12, DK); a.rect(13, 116, 8, 2, DK); });
}

// ================= Rooftop at sunset =================
scene('rb-rooftop-sunset', 'Rooftop at sunset');
{
  const DK = hex('#140c22'), RF = T('#9a7090', '#5a3c62', '#3a2848'), WD = T('#e0a070', '#a86448', '#6e3c40');
  part('pd-roof-sky', 'Sunset sky, violet to gold', 'sky', 'skies', [0, 0, 240, 135], (a) => sky(a, [[20, '#46388a'], [20, '#86489a'], [20, '#d4588a'], [18, '#ff8868'], [57, '#ffc678']]));
  part('pd-roof-sun', 'Low sun with a halo', 'sky', 'sun-moon', [55, 53, 39, 39], (a) => { disc(a, 74, 72, 19, hex('#ffdc98')); disc(a, 74, 72, 15, hex('#fff2b8')); });
  part('pd-roof-cloud-wide', 'Sunset cloud, coral', 'sky', 'clouds', [80, 26, 44, 7], (a) => cloud(a, 80, 30, 44, hex('#ff8868'), hex('#d4588a'), 2), false);
  put('pd-roof-cloud-wide', 0, 0, { every: 12, step: 1, wrap: W + 60, lo: -120 });
  part('pd-roof-cloud-small', 'Sunset cloud, gold', 'sky', 'clouds', [220, 46, 30, 7], (a) => cloud(a, 220, 50, 30, hex('#ffc678'), hex('#ff8868'), 0), false);
  put('pd-roof-cloud-small', 0, 0, { every: 12, step: 1, wrap: W + 60, lo: -260 });
  part('pd-roof-skyline-far', 'Far skyline, coral', 'far', 'buildings', [0, 56, 240, 44], (a) => skyline(a, 100, hex('#f09a84'), 2, 20, 46));
  part('pd-roof-skyline-mid', 'Middle skyline, rose, lit windows', 'far', 'buildings', [0, 68, 240, 32], (a) => skyline(a, 100, hex('#b8607e'), 9, 12, 34, hex('#ffc678')));
  part('pd-roof-skyline-near', 'Near skyline, plum, lit windows', 'far', 'buildings', [0, 81, 240, 19], (a) => skyline(a, 100, hex('#6a3868'), 15, 4, 20, hex('#ffdc98')));
  flock('pd-roof', 'Bird, plum', 58, hex('#6a3868'), 4, 2, 20);
  part('pd-roof-deck', 'Tar roof with a parapet lip', 'mid', 'ground', [0, 96, 240, 39], (a) => {
    a.rect(0, 100, W, 35, RF[1]); a.rect(0, 96, W, 5, RF[0]); a.rect(0, 96, W, 1, hex('#ffc6a0')); a.rect(0, 100, W, 1, RF[2]);
    for (const [x, y, w] of [[20, 112, 50], [100, 120, 70], [150, 108, 30]]) a.rect(x, y, w, 1, RF[2]); for (const x of [70, 100, 180]) a.rect(x, 108, 1, 14, RF[2]);
  });
  part('pd-roof-tank', 'Water tank on legs', 'mid', 'structures', [168, 20, 67, 96], (a) => {
    poly(a, [[208, 104], [236, 116], [200, 116], [176, 104]], RF[2]);
    for (const x of [176, 190, 204]) { a.rect(x, 78, 2, 26, DK); } limb(a, 177, 80, 204, 102, 1, DK); limb(a, 205, 80, 178, 102, 1, DK); a.rect(174, 76, 36, 3, DK);
    a.rect(172, 40, 40, 36, WD[1]); a.rect(172, 40, 6, 36, WD[0]); a.rect(200, 40, 12, 36, WD[2]); for (const x of [182, 190, 198, 206]) a.rect(x, 40, 1, 36, WD[2]); a.rect(172, 50, 40, 2, DK); a.rect(172, 66, 40, 2, DK);
    poly(a, [[168, 40], [216, 40], [192, 24]], RF[1]); poly(a, [[192, 40], [216, 40], [192, 24]], RF[2]); a.line(168, 40, 192, 24, hex('#ffc6a0')); a.rect(191, 20, 2, 4, DK);
    a.rect(212, 44, 1, 58, DK); for (let y = 48; y < 100; y += 5) a.rect(212, y, 4, 1, DK); a.rect(216, 44, 1, 58, DK);
  });
  part('pd-roof-fan', 'Roof fan unit', 'mid', 'props', [110, 88, 39, 22], (a, f) => {
    poly(a, [[136, 104], [150, 110], [122, 110], [110, 104]], RF[2]);
    a.rect(110, 88, 26, 16, hex('#b8a8c0')); a.rect(110, 88, 26, 1, HLT); a.rect(131, 89, 5, 15, hex('#7a6a8a')); a.rect(110, 102, 26, 2, hex('#7a6a8a')); disc(a, 120, 96, 6, DK); disc(a, 120, 96, 5, hex('#4a3a5a'));
    if ((f >> 1) % 2) { a.rect(115, 96, 11, 1, hex('#b8a8c0')); a.rect(120, 91, 1, 11, hex('#b8a8c0')); } else { a.line(116, 92, 124, 100, hex('#b8a8c0')); a.line(124, 92, 116, 100, hex('#b8a8c0')); } a.put(120, 96, HLT);
  });
  part('pd-roof-chair', 'Teal chair', 'mid', 'props', [40, 84, 10, 20], (a) => { a.rect(40, 94, 10, 2, hex('#3ad0c8')); a.rect(40, 84, 2, 18, hex('#3ad0c8')); a.rect(40, 84, 10, 2, hex('#8af0e8')); a.rect(48, 96, 2, 8, hex('#1c8a90')); a.rect(41, 96, 1, 8, hex('#1c8a90')); });
  part('pd-roof-plant', 'Potted plant', 'mid', 'plants', [58, 84, 8, 19], (a) => { a.rect(58, 96, 8, 7, hex('#d87060')); a.rect(58, 96, 8, 1, hex('#ff9a8a')); a.rect(64, 97, 2, 6, hex('#a84a4a')); a.rect(61, 88, 2, 8, hex('#3a8a5a')); a.rect(58, 90, 3, 2, hex('#5ab86a')); a.rect(63, 86, 3, 2, hex('#5ab86a')); a.rect(60, 84, 2, 3, hex('#5ab86a')); });
  part('pd-roof-aerial', 'Aerial with a blinking light', 'mid', 'structures', [12, 47, 13, 49], (a, f) => { a.rect(18, 50, 1, 46, DK); a.rect(12, 56, 13, 1, DK); a.rect(14, 62, 9, 1, DK); a.rect(17, 47, 3, 3, f % 24 < 12 ? hex('#ff3a4a') : hex('#6a1c2a')); });
  part('pd-roof-party-lights', 'String of party lights', 'mid', 'lights', [20, 41, 150, 15], (a, f) => { for (let i = 0; i < 12; i++) { const x = 20 + i * 13, y = 52 - Math.round(i * 0.9) + Math.round(7 * Math.sin((i / 11) * Math.PI)); a.put(x, y - 1, DK); a.put(x + 6, y - 1 + (i < 5 ? 1 : 0), DK); a.rect(x, y, 2, 2, ((f >> 3) + i) % 4 === 0 ? HLT : ['#ffd23f', '#ff9ad0', '#8af0e8'].map(hex)[i % 3]); } });
  const pigeon = (x, d) => (a, f) => { const pk = (f >> 2) % 6 === 0 ? 1 : 0; a.rect(x, 92, 5, 3, hex('#7a6a8a')); a.rect(d > 0 ? x + 4 : x - 1, 90 + (d > 0 ? pk : 0), 2, 2, hex('#7a6a8a')); a.put(x + 2, 95, hex('#ff8868')); };
  part('pd-roof-pigeon-pecking', 'Roof pigeon, pecking', 'near', 'animals', [84, 90, 6, 6], pigeon(84, 1));
  part('pd-roof-pigeon', 'Roof pigeon, facing left', 'near', 'animals', [93, 90, 6, 6], pigeon(94, -1));
  part('pd-roof-near-wall', 'Near parapet wall, dark', 'front', 'foreground', [0, 112, 240, 23], (a) => { a.rect(0, 127, W, 8, DK); a.rect(0, 112, 10, 15, DK); a.rect(150, 122, 40, 5, DK); });
  part('pd-roof-vent', 'Roof vent silhouette', 'front', 'foreground', [20, 110, 14, 17], (a) => { a.rect(20, 118, 14, 9, DK); a.rect(24, 112, 6, 6, DK); a.rect(22, 110, 10, 2, DK); });
}

// ================= Market street =================
scene('rb-market', 'Market street');
{
  const DK = hex('#2a1620'), WD = T('#d8a468', '#a06c40', '#6a4030'), CB = T('#e8d0a8', '#c8a880', '#a0805e'), CAT = hex('#3a3040');
  const stall = (x, w, c1, c2, fruit, k) => (a, f) => {
    poly(a, [[x + w, 104], [x + w + 14, 112], [x + 10, 112], [x, 104]], CB[2]);
    a.rect(x + 1, 62, 2, 42, WD[1]); a.rect(x + w - 3, 62, 2, 42, WD[2]);
    a.rect(x, 86, w, 18, WD[1]); a.rect(x, 86, w, 2, WD[0]); a.rect(x + w - 4, 88, 4, 16, WD[2]); a.rect(x, 94, w - 4, 1, WD[2]); a.rect(x + (w >> 1), 88, 1, 16, WD[2]);
    for (let i = 0; i < 3; i++) { const cx = x + 3 + i * Math.floor((w - 4) / 3), cw = Math.floor((w - 4) / 3) - 2; a.rect(cx, 80, cw, 6, WD[2]); a.rect(cx, 80, cw, 1, WD[0]); for (let q = 1; q < cw - 1; q += 3) { a.rect(cx + q, 78, 2, 2, hex(fruit[i % fruit.length])); a.put(cx + q, 78, HLT); } }
    a.rect(x - 3, 60, w + 6, 3, hex(c1)); awning(a, x - 3, 62, w + 6, hex(c1), hex(c2), null);
    const sw = ((f >> 4) + k) % 2; a.rect(x + 6, 68, 1, 4, DK); a.rect(x + 4 + sw, 72, 5, 5, hex(c1)); a.rect(x + 4 + sw, 72, 5, 1, HLT);
  };
  const basket = (x, c) => (a) => { a.rect(x, 98, 10, 7, WD[1]); a.rect(x, 98, 10, 1, WD[0]); a.rect(x + 8, 99, 2, 6, WD[2]); for (let q = 1; q < 9; q += 3) { a.rect(x + q, 96, 2, 2, hex(c)); a.put(x + q, 96, HLT); } a.rect(x + 3, 105, 10, 1, CB[2]); };
  part('pd-market-sky', 'Warm gold sky', 'sky', 'skies', [0, 0, 240, 135], (a) => sky(a, [[24, '#f6b866'], [22, '#f9cc80'], [22, '#fbdf9e'], [67, '#fdeec4']]));
  part('pd-market-far-houses', 'Far houses, pale, flat roofs', 'far', 'buildings', [0, 30, 240, 66], (a) => {
    for (const [x, w, h, c] of [[0, 34, 58, '#f4d4b0'], [34, 26, 44, '#f8dcbc'], [60, 40, 66, '#f4d4b0'], [100, 30, 50, '#f8dcbc'], [130, 44, 62, '#f4d4b0'], [174, 28, 46, '#f8dcbc'], [202, 38, 60, '#f4d4b0']]) { a.rect(x, 96 - h, w, h, hex(c)); a.rect(x + w - 4, 96 - h, 4, h, hex('#e8c09c')); a.rect(x, 96 - h, w, 2, hex('#fdeccc')); for (let wy = 96 - h + 8; wy < 70; wy += 12) for (let wx = x + 5; wx < x + w - 8; wx += 10) a.rect(wx, wy, 4, 6, hex('#e0b48c')); }
  });
  part('pd-market-cobbles', 'Cobbled street', 'mid', 'ground', [0, 96, 240, 39], (a) => { a.rect(0, 96, W, 39, CB[1]); a.rect(0, 96, W, 1, CB[0]); bricks(a, 0, 98, W, 37, CB[2], CB[0], 6, 10, 5, 0.18); });
  part('pd-market-stall-red', 'Fruit stall, red awning', 'mid', 'buildings', [15, 60, 66, 52], stall(18, 50, '#e8484e', '#fff4d8', ['#ff9a3a', '#e8484e', '#ffe066'], 0));
  part('pd-market-stall-green', 'Vegetable stall, green awning', 'mid', 'buildings', [147, 60, 60, 52], stall(150, 44, '#3e9a6a', '#fff4d8', ['#6cc04a', '#a84ac0', '#ff9a3a'], 1));
  part('pd-market-stall-blue', 'Fruit stall, blue and yellow awning', 'mid', 'buildings', [197, 60, 56, 52], stall(200, 40, '#3e7ec8', '#ffe066', ['#e8484e', '#ffe066'], 0));
  part('pd-market-basket-oranges', 'Basket of oranges', 'near', 'props', [76, 96, 13, 10], basket(76, '#ff9a3a'));
  part('pd-market-basket-limes', 'Basket of limes', 'near', 'props', [88, 96, 13, 10], basket(88, '#6cc04a'));
  part('pd-market-crate', 'Wooden crate', 'near', 'props', [122, 94, 16, 12], (a) => { a.rect(122, 94, 12, 11, WD[1]); a.rect(122, 94, 12, 1, WD[0]); a.rect(131, 95, 3, 10, WD[2]); a.rect(122, 99, 9, 1, WD[2]); a.rect(126, 105, 12, 1, CB[2]); });
  part('pd-market-cat', 'Black cat flicking its tail', 'near', 'animals', [124, 83, 11, 11], (a, f) => {
    a.rect(124, 88, 7, 6, CAT); a.rect(125, 84, 5, 5, CAT); a.put(125, 83, CAT); a.put(129, 83, CAT); a.put(126, 86, hex('#ffe066')); a.put(128, 86, hex('#ffe066'));
    const tl = (f >> 3) % 4; a.rect(131, 92, 2, 1, CAT); a.rect(133, 91 - [0, 1, 2, 1][tl], 1, 2, CAT); a.put(134, 89 - [0, 1, 2, 1][tl] + (tl === 2 ? 0 : 1), CAT);
  });
  part('pd-market-well', 'Well-head with a bucket', 'mid', 'structures', [100, 76, 14, 22], (a, f) => { a.rect(100, 90, 14, 8, hex('#b8a8a0')); a.rect(100, 90, 14, 1, HLT); a.rect(110, 91, 4, 7, hex('#8a7a78')); a.rect(102, 78, 1, 12, WD[2]); a.rect(111, 78, 1, 12, WD[2]); a.rect(100, 76, 14, 2, WD[1]); a.rect(107, 78, 1, 6 + ((f >> 4) % 2), DK); a.rect(105, 84 + ((f >> 4) % 2), 4, 3, WD[2]); });
  part('pd-market-bunting', 'Bunting across the street', 'near', 'props', [-2, 17, 240, 15], (a, f) => { for (let i = 0; i < 20; i++) { const x = 4 + i * 12, y = 18 + Math.round(9 * Math.sin((i / 19) * Math.PI)), s = ((f >> 3) + i) % 3 === 0 ? 1 : 0, c = hex(['#e8484e', '#3e9a6a', '#ffe066', '#3e7ec8'][i % 4]); a.rect(x - 6, y - 1, 12, 1, DK); poly(a, [[x, y], [x + 5, y], [x + 2 + s, y + 5]], c); } });
  flock('pd-market', 'Bird, brown', 40, hex('#a06c40'), 2, 3, 60);
  part('pd-market-kerb', 'Ground edge in shadow', 'front', 'foreground', [0, 130, 240, 5], (a) => a.rect(0, 130, W, 5, DK));
  part('pd-market-crates-left', 'Crate stack silhouette, tall', 'front', 'foreground', [0, 102, 18, 28], (a) => { a.rect(0, 112, 16, 18, DK); a.rect(4, 102, 14, 10, DK); });
  part('pd-market-crates-right', 'Crate stack silhouette, low', 'front', 'foreground', [206, 118, 34, 12], (a) => { a.rect(222, 118, 18, 12, DK); a.rect(206, 124, 14, 6, DK); });
  part('pd-market-lantern-post', 'Post with a lantern', 'front', 'foreground', [224, 0, 16, 135], (a, f) => { a.rect(236, 0, 4, H, DK); a.rect(226, 40, 10, 2, DK); a.rect(227, 42, 1, 5, DK); a.rect(224, 47, 7, 9, DK); a.rect(226, 49, 3, 5, (f >> 2) % 6 ? hex('#ffd890') : FL[1]); });
}

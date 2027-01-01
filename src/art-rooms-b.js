// Backdrops for videos about making games: eighteen game worlds and twelve streets and places.
// Each fills a 240 by 135 frame in the house style: flat bands, light from the upper left, three
// or four depth layers (sky, pale far shapes, middle ground, a dark foreground edge), one busy
// corner and calm space for a title. Dither is used only between bands of sky.
import { Art, hex, hash, ART_FPS, T, HLT, star } from './art-kit.js';

const W = 240, H = 135;
const start = (t) => ({ a: new Art(W, H), f: Math.floor(t * ART_FPS) });
const FL = T('#fff3a8', '#ffb02e', '#e8541c');

// ---------- shapes ----------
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

// ---------- sky, land, weather ----------
// bands of sky from the top down, [height, colour]; a dithered seam joins each pair
function sky(a, bands, seam = 1) {
  let y = 0;
  bands.forEach(([h, c], i) => {
    const col = hex(c); a.rect(0, y, W, h, col);
    if (i && seam) { const prev = hex(bands[i - 1][1]); for (let x = 0; x < W; x++) { if ((x + y) % 2 === 0) a.put(x, y - 1, col); if (x % 4 === 1) a.put(x, y - 2, col); if (x % 4 === 3) a.put(x, y, prev); } }
    y += h;
  });
}
// a stepped skyline: returns the ground height at x. `step` is the width of each terrace
const prof = (y0, amp, seed, step = 4, k = 0.03) => (x) => { const q = Math.floor(x / step) * step; return y0 - Math.round(amp * (0.6 * Math.sin(q * k + seed) + 0.4 * Math.sin(q * k * 2.7 + seed * 1.7))); };
function land(a, fn, c, lit, to = H, x0 = 0, x1 = W) { for (let x = x0; x < x1; x++) { const y = fn(x); a.rect(x, y, 1, Math.max(0, to - y), c); if (lit) a.put(x, y, lit); } }
// a peak: lit left face, dark right face, a jagged ridge between them, snow on top if asked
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
const drift = (x0, f, slow, span = W + 60) => ((x0 + Math.floor(f / slow)) % span + span) % span - 40;
function stars(a, pts, f, c = HLT, c2) { pts.forEach(([x, y], i) => { const on = ((f >> 3) + i * 3) % 7; if (on === 0 && c2) star(a, x, y, c, c2); else if (on !== 3) a.put(x, y, c); }); }
// birds in two held wing shapes, crossing left to right
function birds(a, f, y, c, n = 2, slow = 2, x0 = 0) {
  for (let i = 0; i < n; i++) { const x = drift(x0 + i * 13, f, slow, W + 40) - 0, by = y + i * 4 + (((f >> 4) + i) % 2), up = ((f >> 2) + i) % 2; a.put(x, by, c); a.put(x - 1, by - (up ? 1 : 0), c); a.put(x + 1, by - (up ? 1 : 0), c); a.put(x - 2, by + (up ? -1 : 1), c); a.put(x + 2, by + (up ? -1 : 1), c); }
}
// water: a mid tone, a deeper lower part, and short bright dashes that step sideways
function water(a, x, y, w, h, [l, m, d], f, seed = 1, gap = 3) {
  a.rect(x, y, w, h, m); a.rect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), d);
  for (let j = 1, r = 0; j < h - 1; j += gap, r++) for (let i = 0; i < w; i += 7) { const k = hash(i + seed, r); if (k > 0.45) { const len = 2 + Math.floor(k * 4), sx = x + i + ((((f >> 3) + r) % 3) - 1) * 2; for (let q = 0; q < len; q++) if (sx + q >= x && sx + q < x + w) a.put(sx + q, y + j, j > h * 0.55 ? m : l); } }
}
function rain(a, f, c, n = 40, slant = 1) { for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, 5) * (W + 40)) - 20, y0 = Math.floor(hash(i, 9) * H), y = (y0 + (f >> 0) * 6 + i * 7) % (H + 10) - 5; for (let q = 0; q < 4; q++) a.put(x - Math.floor(q * slant / 2), y + q, c); } }

// ---------- things ----------
// a round tree in three flat bands, or a pine in three tiers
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
// brick or block marks: only a few blocks are picked out, never the whole wall
function bricks(a, x, y, w, h, d, l, seed = 1, bw = 10, bh = 5, many = 0.2) {
  for (let j = 0, r = 0; j + bh <= h; j += bh, r++) for (let i = (r % 2) * (bw >> 1) - bw; i < w; i += bw) {
    const k = hash(i * 0.37 + seed, r * 1.3 + seed);
    if (k < many) { for (let q = Math.max(0, i); q < Math.min(w, i + bw); q++) a.put(x + q, y + j + bh - 1, d); if (i + bw - 1 >= 0 && i + bw - 1 < w) a.rect(x + i + bw - 1, y + j, 1, bh, d); } else if (l && k > 0.95) { for (let q = Math.max(0, i + 1); q < Math.min(w, i + bw - 2); q++) a.put(x + q, y + j, l); }
  }
}
const IRON = hex('#1a1622');
// a wall torch: three held flames
function torch(a, x, y, f, k = 0) {
  const ph = (Math.floor(f / 3) + k) % 3;
  a.rect(x - 1, y, 5, 2, IRON); a.rect(x + 1, y + 2, 1, 4, IRON);
  const F = [[[0, -4, 3, 4], [1, -6, 1, 2]], [[0, -3, 3, 3], [0, -5, 2, 2]], [[0, -4, 3, 4], [2, -7, 1, 3]]][ph];
  for (const [dx, dy, w, h] of F) a.rect(x + dx, y + dy, w, h, FL[1]);
  a.rect(x, y - 1, 3, 1, FL[2]); a.rect(x + 1, y - 3, 1, 2, FL[0]); a.put(x + (ph === 1 ? 0 : 1), y - 4, FL[0]);
}
// a bigger fire for braziers and camp fires
function fire(a, x, y, f, k = 0, F3 = FL) {
  const ph = (Math.floor(f / 3) + k) % 4, tip = [0, 1, -1, 2][ph];
  a.rect(x - 3, y - 4, 7, 4, F3[2]); a.rect(x - 2, y - 7, 5, 6, F3[1]); a.rect(x - 1 + (tip > 0 ? 1 : 0), y - 10 - (ph % 2), 2, 4, F3[1]);
  a.rect(x - 1, y - 4, 3, 3, F3[0]); a.put(x + (tip < 0 ? -1 : 0), y - 6, F3[0]); a.put(x - 3 + ph * 2, y - 12 - ph, F3[1]);
}
// flat light on a wall: two rings that breathe by one pixel
function glow(a, cx, cy, r, c1, c2, f, k = 0) { const b = (Math.floor(f / 3) + k) % 3 === 1 ? 1 : 0; disc(a, cx, cy, r + b, c2); disc(a, cx, cy, Math.floor(r * 0.55) + b, c1); }
// a crystal: light left facet, dark right facet, a pale cap
function crystal(a, x, base, w, h, lean, [l, m, d], hl) {
  const tx = x + lean, hw = w >> 1;
  poly(a, [[x - hw, base], [x - hw + Math.round(lean * 0.6), base - h + hw + 1], [tx, base - h], [tx, base]], m);
  poly(a, [[x + hw, base], [x + hw + Math.round(lean * 0.6), base - h + hw + 1], [tx, base - h], [Math.min(tx, x), base]], d);
  a.line(x - hw, base - 1, x - hw + Math.round(lean * 0.6), base - h + hw + 1, l);
  if (hl) { a.put(tx, base - h, hl); a.put(tx - 1, base - h + 2, hl); }
}
// a cottage: wall, pitched roof with a lit slope, door, one window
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
// a lamp post with a flat pool of light
function lamp(a, x, y, h, c, on, L = hex('#ffe9a0')) { a.rect(x, y - h, 1, h, c); a.rect(x - 1, y - 1, 3, 1, c); a.rect(x - 2, y - h - 1, 5, 1, c); a.rect(x - 1, y - h - 4, 3, 3, on ? L : c); a.rect(x - 1, y - h - 5, 3, 1, c); }

// ---------- game worlds ----------

function dungeon(t) {
  const { a, f } = start(t), S = T('#66709a', '#3e4668', '#2a3050'), DK = hex('#0e0e1c'), FAR = hex('#171a30');
  a.rect(0, 0, W, H, S[1]);
  for (const [x, k] of [[62, 0], [164, 1]]) glow(a, x + 1, 44, 19, hex('#7a6a78'), hex('#52506e'), f, k);
  bricks(a, 0, 13, W, 84, S[2], hex('#4a5278'), 3, 12, 6, 0.24);
  a.rect(0, 0, W, 12, S[2]); a.rect(0, 12, W, 1, DK);
  for (let x = 6; x < W; x += 24) a.rect(x, 9, 12, 3, hex('#343a5c'));
  // the way on: an arch, a paler passage behind it and one far light
  a.rect(184, 50, 38, 47, FAR); ell(a, 203, 50, 19, 12, FAR);
  a.rect(194, 64, 18, 33, hex('#262c4c')); ell(a, 203, 64, 9, 6, hex('#262c4c'));
  a.rect(199, 76, 8, 21, hex('#3a4268')); a.put(203, 80, FL[(f >> 3) % 2]);
  for (let y = 42; y < 97; y += 8) { a.rect(181, y, 3, 7, S[0]); a.rect(222, y, 3, 7, S[2]); }
  a.rect(184, 37, 38, 1, S[0]);
  // floor: a lit lip, then slabs
  a.rect(0, 97, W, 38, hex('#4a5278')); a.rect(0, 97, W, 2, S[0]); a.rect(0, 99, W, 1, S[2]);
  for (const [x, y, w] of [[30, 106, 44], [96, 112, 60], [170, 105, 40], [60, 120, 50], [140, 122, 70]]) a.rect(x, y, w, 1, S[1]);
  for (const [x, y] of [[74, 106], [120, 112], [96, 113], [110, 120], [170, 106]]) a.rect(x, y, 1, 6, S[1]);
  poly(a, [[186, 97], [220, 97], [236, 112], [196, 112]], hex('#2f3658'));   // the dark of the arch spills on the floor
  // two pillars, lit on the left, their shadows falling right
  for (const x of [18, 132]) {
    poly(a, [[x + 12, 99], [x + 26, 110], [x + 14, 110], [x, 99]], S[2]);
    a.rect(x, 13, 12, 84, S[1]); a.rect(x, 13, 3, 84, S[0]); a.rect(x + 9, 13, 3, 84, S[2]);
    a.rect(x - 2, 13, 16, 4, S[0]); a.rect(x - 2, 16, 16, 1, S[2]); a.rect(x - 2, 92, 16, 6, S[0]); a.rect(x + 11, 93, 3, 5, S[2]); a.rect(x - 2, 97, 16, 1, DK);
    a.rect(x + 4, 40, 2, 1, S[2]); a.rect(x + 5, 41, 1, 5, S[2]);
  }
  torch(a, 62, 44, f, 0); torch(a, 164, 44, f, 1);
  // a chain, and a drip that falls into a small puddle
  for (let y = 13; y < 34; y += 3) a.rect(108 + ((y / 3) & 1), y, 1, 2, DK);
  a.rect(107, 34, 3, 3, DK); a.put(108, 35, S[1]);
  const d = f % 48; a.rect(84, 108, 9, 1, hex('#8aa0d8')); a.rect(86, 109, 6, 1, hex('#5a6aa8'));
  if (d < 14) a.rect(88, 14 + d * 7, 1, 2, hex('#b8c8f8')); else if (d < 20) { a.rect(82 - ((d - 14) >> 1), 107, 2, 1, hex('#b8c8f8')); a.rect(93 + ((d - 14) >> 1), 107, 2, 1, hex('#b8c8f8')); }
  // foreground: the near arch we stand under
  a.rect(0, 0, 8, H, DK); a.rect(232, 0, 8, H, DK); a.rect(0, 127, W, 8, DK);
  for (const [x, w, h] of [[8, 10, 4], [26, 6, 2], [204, 9, 3], [220, 12, 5], [120, 8, 2]]) a.rect(x, 127 - h, w, h, DK);
  a.rect(8, 0, 6, 5, DK); a.rect(226, 0, 6, 7, DK);
  return a.px;
}

function lavaCave(t) {
  const { a, f } = start(t), DK = hex('#12070e'), R = T('#a8584a', '#4a202c', '#30121e'), L = T('#ffe066', '#ff8a1e', '#d8401a');
  a.rect(0, 0, W, H, hex('#241020'));
  land(a, prof(46, 14, 1.2, 8, 0.024), hex('#6a3440'), hex('#8a4a50'));       // the far wall, pale in the heat
  land(a, prof(66, 10, 4.1, 6, 0.04), hex('#4c2232'));
  a.rect(0, 86, W, 8, hex('#86382c'));                                         // the glow that hangs over the lava
  // lava in stepped bands
  a.rect(0, 94, W, 41, L[1]); a.rect(0, 94, W, 2, L[0]); a.rect(0, 116, W, 19, L[2]);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { const x = Math.floor(hash(i, r + 20) * W) + ((((f >> 3) + r) % 4) - 1) * 2, y = 99 + r * 6; a.rect(x, y, 5 + Math.floor(hash(i, r) * 8), 1, r > 2 ? L[1] : L[0]); }
  for (const [x, y, w] of [[60, 108, 16], [120, 103, 10], [150, 122, 22], [24, 124, 12]]) { a.rect(x, y, w, 2, hex('#7a1c1c')); a.rect(x + 1, y - 1, w - 3, 1, hex('#a82a1c')); }
  // the lava fall on the right, from a lip of rock
  poly(a, [[168, 0], [240, 0], [240, 94], [214, 94], [208, 60], [190, 52], [172, 30]], hex('#3a1826'));
  a.line(172, 30, 190, 52, R[0]); a.line(190, 52, 208, 60, R[0]); a.rect(208, 60, 1, 34, R[2]);
  for (const [x, y, w] of [[200, 20, 14], [214, 40, 12], [222, 70, 10]]) { a.rect(x, y, w, 1, R[2]); a.rect(x + w, y, 1, 4, R[2]); }
  a.rect(193, 52, 9, 44, L[1]); a.rect(193, 52, 2, 44, L[0]); a.rect(200, 52, 2, 44, L[2]);
  for (let y = 52 + ((f >> 1) % 6); y < 94; y += 6) { a.rect(196, y, 2, 3, L[0]); a.put(199, y + 2, L[0]); }
  const sp = (f >> 2) % 3; a.rect(188 - sp, 93 - sp, 3, 2, L[0]); a.rect(203 + sp, 93 - sp, 3, 2, L[0]); a.rect(190, 95, 15, 2, L[0]);
  // a ledge on the left, lit along its top
  poly(a, [[0, 58], [34, 62], [58, 74], [66, 94], [0, 94]], hex('#3a1826')); a.line(0, 58, 34, 62, R[0]); a.line(34, 62, 58, 74, R[0]);
  poly(a, [[40, 78], [58, 76], [66, 94], [44, 94]], R[2]); a.rect(8, 72, 14, 1, R[2]); a.rect(22, 72, 1, 5, R[2]);
  a.rect(0, 92, 68, 2, hex('#c85a2a'));
  // bubbles swell and burst
  for (const [x, y, k] of [[96, 106, 0], [140, 112, 13], [82, 124, 27]]) { const p = (f + k) % 40; if (p < 8) a.rect(x, y, 2, 1, L[0]); else if (p < 16) { a.rect(x - 1, y - 1, 4, 2, L[0]); a.put(x, y - 1, HLT); } else if (p < 22) { a.rect(x - 1, y - 2, 4, 3, L[0]); a.rect(x, y - 3, 2, 1, L[0]); a.put(x, y - 2, HLT); } else if (p < 26) { a.put(x - 3, y - 2, L[0]); a.put(x + 4, y - 2, L[0]); a.put(x, y - 5, L[0]); a.rect(x - 2, y, 6, 1, L[0]); } }
  // embers
  for (let i = 0; i < 7; i++) { const p = ((f >> 2) + i * 5) % 20, x = 70 + i * 19 + (p % 3); a.put(x, 90 - p * 3, p < 12 ? L[0] : L[1]); }
  // foreground: teeth of rock above, boulders below
  a.rect(0, 0, W, 5, DK);
  for (const [x, w, h] of [[10, 12, 18], [34, 8, 10], [70, 14, 14], [104, 8, 8], [130, 10, 12], [160, 14, 22], [218, 12, 16]]) poly(a, [[x, 4], [x + w, 4], [x + (w >> 1) + 1, 4 + h]], DK);
  poly(a, [[0, 112], [14, 108], [30, 120], [38, 135], [0, 135]], DK); poly(a, [[196, 135], [206, 120], [226, 114], [240, 118], [240, 135]], DK);
  a.line(2, 112, 14, 109, hex('#5a2420')); a.line(207, 120, 226, 115, hex('#5a2420'));
  return a.px;
}

function crystalCave(t) {
  const { a, f } = start(t), DK = hex('#0a0a20'), CY = T('#c8fbff', '#4cc8e8', '#1e6aa8'), MG = T('#ffd0f4', '#d85ad0', '#7a2a9a'), R = T('#5a6ab0', '#2a3064', '#1c2048');
  a.rect(0, 0, W, H, hex('#141838'));
  land(a, prof(34, 12, 2.2, 8, 0.02), hex('#34447c'), hex('#465a98'));         // far wall, pale
  land(a, prof(60, 9, 0.7, 6, 0.045), hex('#242c60'));
  // tiny far crystals, only their tips bright
  for (const [x, y, c] of [[112, 58, CY], [120, 61, CY], [150, 55, MG], [176, 60, CY], [96, 62, MG]]) { a.rect(x, y - 5, 2, 5, c[2]); a.put(x, y - 5, c[1]); }
  // floor
  a.rect(0, 92, W, 43, R[1]); land(a, prof(92, 3, 5, 10, 0.05), R[1], R[0], 96);
  for (const [x, y, w] of [[90, 104, 20], [130, 112, 30], [60, 118, 16], [150, 100, 14]]) { a.rect(x, y, w, 1, R[2]); a.rect(x + w, y - 2, 1, 3, R[2]); }
  // a still pool on the right
  ell(a, 186, 108, 40, 9, R[2]); water(a, 150, 103, 72, 10, T('#9ae8ff', '#2a88b8', '#1c5a90'), f, 4);
  for (let x = 146; x < 228; x++) { const e = Math.abs(x - 186) / 40, cutY = Math.round(5 * e * e * e); a.rect(x, 103, 1, cutY, R[1]); a.rect(x, 113 - cutY, 1, cutY + 1, R[1]); }
  a.rect(160, 102, 52, 1, R[0]);
  // the big cluster, left of centre
  crystal(a, 34, 96, 10, 34, -8, MG); crystal(a, 74, 97, 9, 30, 9, CY); crystal(a, 45, 98, 12, 58, -3, CY, HLT); crystal(a, 60, 98, 13, 46, 4, MG, HLT); crystal(a, 52, 100, 8, 20, 1, CY); crystal(a, 24, 99, 7, 16, -5, CY); crystal(a, 84, 100, 7, 14, 6, MG);
  poly(a, [[14, 100], [22, 96], [90, 97], [98, 101], [104, 112], [76, 116], [20, 112]], R[2]); a.line(22, 96, 90, 97, R[0]);
  poly(a, [[62, 104], [100, 104], [120, 114], [80, 117]], hex('#161a40'));       // their flat shadow
  crystal(a, 196, 102, 7, 18, 4, CY); crystal(a, 204, 103, 6, 11, -2, MG);
  // glints take turns; motes of light blink
  const g = [[42, 44], [64, 58], [26, 70], [83, 72], [200, 86]], gi = (f >> 3) % 6; if (gi < 5) star(a, g[gi][0], g[gi][1], HLT, CY[0]);
  for (let i = 0; i < 9; i++) { const on = ((f >> 2) + i * 4) % 9; if (on < 5) a.put(100 + Math.floor(hash(i, 3) * 120), 30 + Math.floor(hash(i, 8) * 50) - (on >> 1), on < 2 ? CY[0] : CY[1]); }
  // foreground
  a.rect(0, 0, W, 4, DK);
  for (const [x, w, h] of [[0, 14, 26], [20, 8, 12], [96, 10, 9], [150, 14, 16], [186, 8, 10], [222, 18, 30]]) poly(a, [[x, 3], [x + w, 3], [x + (w >> 1), 3 + h]], DK);
  for (const [x, w, h] of [[0, 20, 22], [118, 14, 12], [214, 26, 26]]) poly(a, [[x, 135], [x + w, 135], [x + (w >> 1) - 2, 135 - h]], DK);
  a.rect(0, 130, W, 5, DK); a.line(8, 114, 2, 130, hex('#3a4a8a')); a.line(225, 110, 216, 130, hex('#3a4a8a'));
  return a.px;
}

// a floating island: grass on top, rock tapering below, lit left and dark right
function island(a, cx, y, w, depth, G, R) {
  for (let j = 0; j < depth; j++) { const k = j / depth, hw = Math.round((w / 2) * (1 - k * k) - (j % 5 < 2 ? 2 : 0) - (j > 2 ? 2 : 0)); if (hw < 1) break; a.rect(cx - hw, y + j, hw * 2, 1, R[1]); a.rect(cx + Math.round(hw * 0.25), y + j, hw - Math.round(hw * 0.25), 1, R[2]); a.rect(cx - hw, y + j, Math.max(1, hw >> 2), 1, R[0]); }
  a.rect(cx - (w >> 1) - 1, y - 3, w + 2, 4, G[1]); a.rect(cx - (w >> 1), y - 4, w, 1, G[0]); a.rect(cx + (w >> 2), y - 1, (w >> 2) + 1, 2, G[2]);
  for (let x = cx - (w >> 1) + 2; x < cx + (w >> 1); x += 5) a.rect(x, y + 1, 2, 1 + (x % 3), G[1]);
}

function skyIslands(t) {
  const { a, f } = start(t), G = T('#b4ec6a', '#5cb84a', '#2f7a44'), R = T('#d8b890', '#a07858', '#6a4a44'), DK = hex('#14324a'), CL = hex('#ffffff'), CS = hex('#c4dcf4');
  sky(a, [[30, '#3d7fe0'], [28, '#5b9cee'], [26, '#86bdf6'], [24, '#b6dafa'], [27, '#e2f2fc']]);
  // far islands: pale, almost sky
  const P = T('#a6cdf2', '#94c0ec', '#82b0e2');
  island(a, 40, 70, 34, 16, T('#b8dcf4', '#a6d0ee', '#94c0ec'), P); island(a, 112, 88, 22, 10, T('#b8dcf4', '#a6d0ee', '#94c0ec'), P); island(a, 150, 52, 16, 8, T('#a6d0ee', '#94c0ec', '#94c0ec'), T('#94c0ec', '#82b0e2', '#82b0e2'));
  cloud(a, drift(30, f, 6), 40, 34, CL, CS, 0); cloud(a, drift(170, f, 6), 26, 26, CL, CS, 1); cloud(a, drift(250, f, 9), 98, 44, CL, CS, 2);
  // the home island, right
  island(a, 186, 78, 84, 40, G, R);
  for (const [x, y, w] of [[160, 88, 12], [190, 96, 16], [176, 106, 8]]) a.rect(x, y, w, 1, R[2]);
  a.rect(150, 86, 6, 1, R[0]); a.rect(168, 98, 5, 1, R[0]);
  // a waterfall off its left lip, falling into the sky
  a.rect(150, 75, 5, 60, hex('#9ad8fa')); a.rect(150, 75, 1, 60, CL); a.rect(154, 79, 1, 56, hex('#5aa8e0'));
  for (let y = 76 + ((f >> 1) % 5); y < H; y += 5) a.rect(152, y, 1, 2, CL);
  a.rect(149, 73, 14, 2, hex('#9ad8fa')); a.rect(155, 72, 12, 1, CL);
  house(a, 196, 74, 18, 11, T('#fff4d8', '#ecd8b0', '#b89a78'), T('#ff9a7a', '#d8503e', '#9a2c34'), { chim: 1 });
  tree(a, 178, 74, 7, G, R[2], 7); tree(a, 222, 74, 5, G, R[2], 5);
  const sm = (f >> 3) % 4; for (let k = 0; k < 3; k++) a.rect(208 + ((k + sm) % 2), 52 - k * 4 - sm, 2 + (k > 1 ? 1 : 0), 2, k > 1 ? CS : CL);
  // a small stepping-stone island between
  island(a, 112, 112, 26, 12, G, R); pine(a, 108, 108, 12, G, R[2]);
  birds(a, f, 34, hex('#2a4a7a'), 3, 2, 60);
  // foreground: a dark cliff and tree, lower left
  poly(a, [[0, 100], [26, 98], [44, 104], [52, 116], [60, 135], [0, 135]], DK); a.line(0, 100, 26, 98, hex('#3a7a6a')); a.line(26, 98, 44, 104, hex('#3a7a6a'));
  a.rect(16, 76, 3, 24, DK); disc(a, 17, 70, 10, DK); disc(a, 26, 76, 6, DK); disc(a, 8, 78, 6, DK);
  a.rect(36, 99, 1, 3, DK); a.rect(3, 96, 1, 3, DK); a.rect(48, 110, 1, 3, DK);
  return a.px;
}

function village(t) {
  const { a, f } = start(t), G = T('#a4e06a', '#62b44a', '#347a40'), DK = hex('#143026'), WL = T('#fff4d8', '#ecd8b0', '#b89a78'), TR = hex('#6a4430');
  sky(a, [[26, '#62b4ee'], [24, '#86c8f4'], [22, '#b0dcf8'], [63, '#daf0fa']]);
  cloud(a, drift(120, f, 8), 24, 36, hex('#ffffff'), hex('#cfe4f6'), 0); cloud(a, drift(260, f, 8), 40, 24, hex('#ffffff'), hex('#cfe4f6'), 1);
  for (const [cx, top, s] of [[150, 46, 1.3], [196, 38, 1.1], [100, 56, 1.5]]) mount(a, cx, top, 84, s, T('#c4dcec', '#b0d0e6', '#9cc0dc'), 7, T('#f4fbff', '#d8e8f6'));
  land(a, prof(74, 6, 1.1, 6, 0.03), hex('#9ad0a8'), hex('#b4e0b8'));          // far hills, pale
  land(a, prof(86, 5, 3.3, 5, 0.04), G[1], G[0]);
  a.rect(0, 100, W, 35, G[1]);
  // the path winds up to the mill
  poly(a, [[92, 135], [132, 135], [100, 112], [78, 100], [64, 94], [60, 94], [66, 102], [80, 114]], hex('#ecd8a0')); a.line(132, 135, 100, 112, hex('#c4a870')); a.line(100, 112, 78, 100, hex('#c4a870'));
  for (const [x, y] of [[150, 108], [170, 120], [30, 112], [200, 104], [120, 98]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 5, y + 2, 2, 1, G[2]); }
  // the windmill, left: its sails turn in four held steps
  poly(a, [[46, 94], [66, 94], [62, 58], [50, 58]], WL[1]); poly(a, [[58, 94], [66, 94], [62, 58], [58, 58]], WL[2]); a.line(46, 94, 50, 58, WL[0]);
  poly(a, [[48, 58], [64, 58], [56, 48]], hex('#d8503e')); poly(a, [[57, 58], [64, 58], [56, 48]], hex('#9a2c34'));
  a.rect(54, 86, 4, 8, TR); a.rect(54, 68, 4, 4, IRON); a.rect(55, 69, 2, 2, hex('#ffe9a0'));
  poly(a, [[66, 96], [84, 104], [66, 104], [48, 96]], G[2]);
  const ang = ((f >> 3) % 4) * (Math.PI / 8);
  for (let k = 0; k < 4; k++) { const th = ang + k * Math.PI / 2, ex = Math.round(56 + Math.cos(th) * 20), ey = Math.round(60 + Math.sin(th) * 20), nx = -Math.sin(th), ny = Math.cos(th); a.line(56, 60, ex, ey, TR); for (let q = 6; q <= 20; q += 1) { const bx = 56 + Math.cos(th) * q, by = 60 + Math.sin(th) * q; a.line(bx, by, bx + nx * 4, by + ny * 4, q % 4 === 0 ? hex('#c8b898') : hex('#fff4d8')); } a.line(56, 60, ex, ey, TR); }
  a.rect(55, 59, 3, 3, IRON);
  // cottages, each with its flat shadow to the right
  for (const [x, y, w, h, R, o] of [[112, 96, 20, 11, T('#ff9a7a', '#d8503e', '#9a2c34'), { chim: 1 }], [150, 100, 24, 13, T('#8ac4f0', '#3e7ec8', '#27508c'), { door: 14, wx: 4 }], [192, 96, 18, 10, T('#ffd86a', '#e0a030', '#9a6a1c'), { chim: 1 }]]) { poly(a, [[x + w, y], [x + w + 9, y + 4], [x + 4, y + 4], [x, y]], G[2]); house(a, x, y, w, h, WL, R, o); }
  for (const [x, k] of [[127, 0], [205, 2]]) { const sm = ((f >> 3) + k) % 4; for (let q = 0; q < 3; q++) a.rect(x + ((q + sm) % 2), 74 - q * 4 - sm, 2 + (q > 1 ? 1 : 0), 2, q > 1 ? hex('#cfe4f6') : hex('#ffffff')); }
  tree(a, 140, 98, 6, G, TR, 6); tree(a, 182, 102, 7, G, TR, 6); tree(a, 224, 100, 8, G, TR, 7); tree(a, 22, 100, 8, G, TR, 7); pine(a, 90, 92, 14, G, TR);
  birds(a, f, 30, hex('#3a5a8a'), 2, 3, 100);
  // foreground: a dark hedge and fence
  land(a, prof(126, 3, 2, 3, 0.2), DK);
  for (let x = 150; x < 240; x += 9) { a.rect(x, 114, 2, 14, DK); } a.rect(146, 117, 94, 2, DK); a.rect(146, 122, 94, 1, DK);
  for (const [x, y, c] of [[12, 124, '#ff7a9a'], [30, 126, '#ffe066'], [52, 125, '#ff7a9a'], [70, 127, '#ffe066']]) a.put(x, y, hex(c));
  return a.px;
}

function bossArena(t) {
  const { a, f } = start(t), S = T('#8a7aa8', '#4a3c66', '#2e2444'), DK = hex('#0e0a18'), RD = T('#ff7a6a', '#c8303e', '#7a1c34');
  a.rect(0, 0, W, H, hex('#221a36'));
  // far wall: tall pale alcoves, plain
  for (let x = 22; x < W; x += 40) { a.rect(x, 18, 18, 66, hex('#2e2648')); ell(a, x + 9, 18, 9, 7, hex('#2e2648')); a.rect(x, 18, 2, 66, hex('#3a3058')); }
  a.rect(0, 84, W, 2, hex('#3a3058'));
  // the great door, low and centre, its seam pulsing
  const pul = [0, 1, 2, 1][(f >> 3) % 4];
  glow(a, 120, 80, 30, hex('#4a2a4a'), hex('#34244a'), f, 0);
  a.rect(100, 56, 40, 40, S[2]); ell(a, 120, 56, 20, 12, S[2]); a.rect(103, 58, 34, 38, hex('#3a2c50')); ell(a, 120, 58, 17, 10, hex('#3a2c50'));
  a.rect(103, 58, 2, 38, S[1]); a.rect(103, 68, 34, 2, S[2]); a.rect(103, 84, 34, 2, S[2]);
  a.rect(119, 48, 2, 48, pul === 2 ? FL[0] : pul ? RD[0] : RD[1]); if (pul) { a.rect(118, 74, 4, 6, RD[0]); a.rect(119, 75, 2, 4, FL[0]); } else a.rect(118, 75, 4, 4, RD[2]);
  for (const x of [108, 130]) { a.rect(x, 62, 2, 2, S[0]); a.rect(x, 76, 2, 2, S[0]); a.rect(x, 90, 2, 2, S[0]); }
  // steps and the round floor
  a.rect(0, 96, W, 39, S[1]); a.rect(0, 96, W, 1, S[0]);
  a.rect(92, 96, 56, 3, S[0]); a.rect(92, 99, 56, 1, S[2]); a.rect(86, 100, 68, 3, hex('#6a5a88')); a.rect(86, 103, 68, 1, S[2]);
  ell(a, 120, 122, 96, 15, hex('#5a4a78')); ell(a, 120, 123, 84, 12, S[1]); ell(a, 120, 123, 80, 11, hex('#54446e'));
  for (const [x, y, w] of [[70, 118, 18], [150, 126, 24], [110, 114, 12]]) { a.rect(x, y, w, 1, S[2]); a.rect(x + w, y, 1, 3, S[2]); }
  // pillars with banners that stir
  for (const [x, k] of [[36, 0], [190, 1]]) {
    poly(a, [[x + 14, 100], [x + 34, 112], [x + 18, 112], [x, 100]], S[2]);
    a.rect(x, 0, 14, 98, S[1]); a.rect(x, 0, 3, 98, S[0]); a.rect(x + 10, 0, 4, 98, S[2]); a.rect(x - 3, 92, 20, 7, S[0]); a.rect(x + 13, 93, 4, 6, S[2]); a.rect(x - 3, 99, 20, 1, DK);
    for (const y of [24, 50, 74]) a.rect(x, y, 14, 1, S[2]);
    const bx = x + (k ? -16 : 18), w = ((f >> 3) + k) % 3;
    a.rect(bx - 1, 8, 14, 2, GOLDC); a.rect(bx, 10, 12, 38, RD[1]); a.rect(bx, 10, 2, 38, RD[0]); a.rect(bx + 9, 10, 3, 38, RD[2]);
    for (let i = 0; i < 12; i++) { const z = [0, 1, 2, 1][(i + w * 2) % 4] + (i < 6 ? i >> 1 : (11 - i) >> 1); a.rect(bx + i, 48, 1, 3 + z, i > 8 ? RD[2] : RD[1]); }
    poly(a, [[bx + 6, 20], [bx + 9, 26], [bx + 6, 32], [bx + 3, 26]], GOLDC); a.put(bx + 5, 24, HLT);
  }
  // braziers
  for (const [x, k] of [[74, 0], [166, 2]]) { glow(a, x, 74, 11, hex('#6a4a5a'), hex('#3e2e4e'), f, k); a.rect(x - 1, 86, 3, 12, IRON); a.rect(x - 4, 97, 9, 2, IRON); a.rect(x - 5, 82, 11, 4, hex('#5a4a3a')); a.rect(x - 5, 82, 11, 1, hex('#a88a5a')); fire(a, x, 82, f, k); }
  for (let i = 0; i < 6; i++) { const p = ((f >> 2) + i * 7) % 24, x = [74, 166][i % 2] + ((i * 5 + p) % 7) - 3; if (p < 18) a.put(x, 66 - p * 3, p < 9 ? FL[1] : RD[1]); }
  // foreground: broken stubs and a dark lip
  a.rect(0, 129, W, 6, DK); poly(a, [[0, 104], [10, 100], [20, 108], [24, 135], [0, 135]], DK); poly(a, [[212, 135], [216, 112], [226, 106], [240, 110], [240, 135]], DK);
  a.rect(40, 125, 12, 4, DK); a.rect(180, 126, 9, 3, DK); a.line(1, 104, 10, 101, hex('#4a3c66')); a.line(217, 112, 226, 107, hex('#4a3c66'));
  return a.px;
}
const GOLDC = hex('#e0a92e');

// a row of leafy lumps hanging from the top of the frame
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

function forestPath(t) {
  const { a, f } = start(t), G = T('#a0dc6c', '#4ea04a', '#2c6a3e'), B = T('#b08c62', '#6e4c38', '#46302c'), DK = hex('#0e2418'), P1 = hex('#a6d296'), P2 = hex('#6c9c6c');
  sky(a, [[44, '#f6f9c8'], [28, '#e0f2b6'], [63, '#c6e6a6']]);
  // far trunks, pale in the light
  for (const [x, w] of [[22, 6], [50, 4], [74, 7], [106, 4], [124, 5], [150, 4], [170, 7], [200, 5], [228, 6]]) { a.rect(x, 0, w, 96, P1); a.rect(x + w - 2, 0, 2, 96, hex('#94c488')); }
  canopy(a, 30, 10, P1, 2);
  for (const [x, w] of [[36, 8], [94, 6], [158, 6], [212, 9]]) { a.rect(x, 0, w, 98, P2); a.rect(x, 0, 2, 98, hex('#82b27c')); }
  canopy(a, 21, 11, P2, 5);
  // ground and the path running away between the trees
  a.rect(0, 94, W, 41, G[1]); a.rect(0, 94, W, 2, hex('#84c672'));
  poly(a, [[98, 135], [178, 135], [142, 108], [128, 97], [123, 94], [118, 94], [120, 100], [114, 112]], hex('#e6d29c'));
  a.line(178, 135, 142, 108, hex('#bfa46c')); a.line(142, 108, 128, 97, hex('#bfa46c'));
  for (const [x, y, w] of [[122, 118, 10], [136, 126, 14], [124, 104, 5]]) a.rect(x, y, w, 1, hex('#bfa46c'));
  for (const [x, y] of [[30, 108], [80, 118], [196, 112], [222, 124], [90, 102], [170, 102]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 4, y + 2, 2, 1, G[2]); }
  // the near trunks
  trunk(a, 60, 12, 0, 104, B, G[2]); trunk(a, 184, 15, 0, 110, B, G[2]);
  a.rect(72, 34, 10, 3, B[1]); a.rect(80, 30, 2, 5, B[1]); a.rect(72, 36, 10, 1, B[2]);
  canopy(a, 11, 12, G[1], 9);
  for (const [x, y] of [[20, 8], [52, 12], [96, 6], [140, 10], [176, 7], [214, 12]]) { a.rect(x, y, 5, 1, G[0]); a.rect(x + 2, y + 2, 4, 1, G[0]); a.rect(x + 12, y + 5, 4, 1, G[2]); }
  // a signpost and mushrooms by the path
  a.rect(160, 88, 2, 20, B[1]); a.rect(161, 88, 1, 20, B[2]); a.rect(156, 90, 14, 4, B[0]); a.rect(156, 93, 14, 1, B[1]); a.rect(170, 91, 2, 2, B[0]); a.rect(152, 97, 12, 4, B[0]); a.rect(152, 100, 12, 1, B[1]); a.rect(150, 98, 2, 2, B[0]);
  a.rect(159, 91, 7, 1, B[2]); a.rect(155, 98, 6, 1, B[2]); a.rect(158, 108, 9, 1, G[2]);
  for (const [x, y, s] of [[172, 110, 3], [178, 113, 2], [146, 114, 2]]) { a.rect(x, y - 2, 1 + (s > 2 ? 1 : 0), 3, HLT); a.rect(x - s + 1, y - 3 - (s >> 1), s * 2, 1 + (s >> 1), hex('#e8484e')); a.rect(x - s + 2, y - 4 - (s >> 1), s * 2 - 2, 1, hex('#ff7a6a')); a.put(x, y - 3, HLT); a.put(x + s - 1, y - 2 - (s >> 1), hex('#a82a3a')); }
  // leaves drift down; two butterflies blink along
  for (let i = 0; i < 5; i++) { const p = ((f >> 2) + i * 9) % 30, x = 88 + i * 17 + [0, 1, 2, 1][p % 4]; a.rect(x, 26 + p * 3, 2, 1, i % 2 ? hex('#ffd86a') : G[0]); }
  for (const [x, y, k, c] of [[110, 70, 0, '#ffffff'], [138, 84, 3, '#ffd86a']]) { const p = ((f >> 2) + k) % 6, bx = x + [0, 2, 4, 5, 3, 1][p], by = y - [0, 1, 3, 2, 3, 1][p]; a.put(bx, by, hex(c)); if (p % 2) { a.put(bx - 1, by - 1, hex(c)); a.put(bx + 1, by - 1, hex(c)); } else { a.put(bx - 1, by, hex(c)); a.put(bx + 1, by, hex(c)); } }
  // foreground: a dark trunk, a bough and ferns
  a.rect(0, 0, 14, H, DK); a.rect(14, 40, 3, 60, DK); poly(a, [[14, 52], [40, 44], [52, 46], [40, 48], [14, 60]], DK); disc(a, 50, 44, 7, DK); disc(a, 40, 40, 5, DK);
  for (const [x, h, w] of [[16, 18, 10], [30, 10, 8], [212, 14, 10], [226, 22, 12], [196, 8, 7], [44, 6, 6]]) { poly(a, [[x, 135], [x + w, 135], [x + w + 4, 135 - h], [x + (w >> 1), 135 - (h >> 1)]], DK); poly(a, [[x - 2, 135], [x + 4, 135], [x - 5, 135 - h + 3]], DK); }
  a.rect(0, 131, W, 4, DK);
  return a.px;
}

function snowPass(t) {
  const { a, f } = start(t), R = T('#98a2c8', '#5e6a96', '#3e486e'), DK = hex('#141c3c'), SN = T('#ffffff', '#dfe8fa', '#b8c8ea'), PG = T('#6aa89a', '#2e6a6a', '#1c4454');
  sky(a, [[26, '#4668c0'], [24, '#6686d4'], [24, '#8eaae6'], [61, '#c0d2f4']]);
  cloud(a, drift(60, f, 10), 22, 40, hex('#e8f0fc'), hex('#b4c6ec'), 2); cloud(a, drift(210, f, 10), 44, 26, hex('#e8f0fc'), hex('#b4c6ec'), 1);
  for (const [cx, top, s] of [[104, 50, 1.2], [142, 42, 1.0], [170, 58, 1.4]]) mount(a, cx, top, 100, s, T('#c6d4f2', '#b2c4ea', '#9eb2e0'), 9, T('#f2f6ff', '#d6e0f6'));
  // the two shoulders of the pass
  mount(a, 28, 18, 104, 1.25, R, 30, SN); mount(a, 216, 10, 104, 1.1, R, 34, SN);
  for (const [x, y, w] of [[20, 62, 10], [44, 80, 12], [204, 56, 9], [226, 76, 10], [8, 88, 8]]) { a.rect(x, y, w, 2, SN[0]); a.rect(x + 2, y + 2, w - 3, 1, SN[1]); }
  // snow ground, banded
  a.rect(0, 100, W, 35, SN[1]); land(a, prof(100, 3, 2, 8, 0.03), SN[0], null, 112); a.rect(0, 118, W, 17, SN[2]); land(a, prof(118, 2, 6, 10, 0.04), SN[1], null, 122);
  // the trail: marker poles with flags going up to the gap
  for (const [x, y, h, k] of [[122, 98, 7, 0], [110, 104, 10, 1], [92, 114, 14, 2]]) { a.rect(x, y - h, 1, h, DK); const w = ((f >> 2) + k) % 3; a.rect(x + 1, y - h, 4 + (h > 9 ? 2 : 0), 3, hex('#e8484e')); a.put(x + 4 + (h > 9 ? 2 : 0), y - h + (w === 1 ? 0 : 2), SN[1]); if (w === 2) a.rect(x + 2, y - h + 3, 3, 1, hex('#e8484e')); a.rect(x + 1, y + 1, 6, 1, SN[2]); }
  for (const [x, y] of [[116, 102], [104, 108], [99, 112], [86, 120], [78, 126]]) a.rect(x, y, 3, 1, SN[2]);
  // a cabin with a lit window, and pines heavy with snow
  poly(a, [[176, 106], [190, 112], [158, 112], [150, 106]], SN[2]);
  house(a, 150, 106, 26, 12, T('#b8845a', '#8a5a3c', '#5e3a30'), [SN[0], SN[0], SN[1]], { chim: 1, door: 4, wx: 15, rh: 9 });
  const sm = (f >> 3) % 4; for (let q = 0; q < 3; q++) a.rect(170 + ((q + sm) % 2), 80 - q * 4 - sm, 2 + (q > 1 ? 1 : 0), 2, q > 1 ? hex('#b4c6ec') : SN[0]);
  a.rect(165, 110, 6, 1, hex('#ffe9a0'));
  for (const [x, y, h] of [[138, 106, 18], [186, 108, 22], [200, 104, 15], [60, 104, 16], [44, 108, 22]]) { pine(a, x, y, h, PG, DK); for (let k = 0; k < 3; k++) a.rect(x - 1 - k, y - h + k * (Math.floor((h - 3) / 3)) + 1, 2 + k, 1, SN[0]); a.rect(x + 2, y, 8, 1, SN[2]); }
  // snow falls in steps
  for (let i = 0; i < 34; i++) { const x = Math.floor(hash(i, 2) * W) + ((((f >> 3) + i) % 2)), y = (Math.floor(hash(i, 7) * H) + (f >> 1) * (1 + (i % 2))) % H; a.put(x, y, i % 3 ? SN[0] : SN[1]); }
  // foreground: dark rock with a cap of snow
  poly(a, [[0, 110], [22, 112], [40, 122], [52, 135], [0, 135]], DK); a.line(0, 109, 22, 111, SN[0]); a.line(22, 111, 40, 121, SN[0]); a.line(0, 110, 22, 112, SN[2]);
  poly(a, [[186, 135], [204, 124], [228, 120], [240, 122], [240, 135]], DK); a.line(204, 123, 228, 119, SN[0]); a.line(228, 119, 240, 121, SN[0]);
  return a.px;
}

function desertRuins(t) {
  const { a, f } = start(t), S = T('#f8e2b0', '#d4aa70', '#9c704a'), DK = hex('#341a1c'), D = T('#f8d48c', '#e8b060', '#c08440'), CG = T('#9ad070', '#4c9a4c', '#2c6a40');
  sky(a, [[24, '#f59a52'], [22, '#f9b668'], [22, '#fcd088'], [67, '#fde6b4']]);
  disc(a, 186, 44, 15, hex('#fdeec4')); disc(a, 186, 44, 11, hex('#fffbe0'));
  // far mesas, pale
  for (const [x, y, w, c] of [[96, 66, 40, '#f2c49c'], [150, 72, 56, '#f2c49c'], [0, 70, 30, '#f2c49c'], [210, 62, 30, '#ebb088']]) { a.rect(x, y, w, 40, hex(c)); a.rect(x + 3, y - 3, w - 8, 3, hex(c)); a.rect(x + w - 6, y, 6, 40, hex('#e6a680')); }
  land(a, prof(88, 4, 1, 4, 0.02), D[0]); land(a, prof(92, 4, 1, 4, 0.02), D[1]);
  land(a, prof(106, 6, 3.4, 3, 0.022), D[0]); land(a, prof(109, 6, 3.4, 3, 0.022), D[1]);
  poly(a, [[120, 135], [170, 112], [210, 108], [240, 116], [240, 135]], D[2]); a.line(120, 134, 170, 111, D[0]); a.line(170, 111, 210, 107, D[0]);
  for (const [x, y, w] of [[90, 100, 14], [130, 96, 10], [60, 122, 18], [100, 128, 12]]) a.rect(x, y, w, 1, D[2]);
  // the ruins, left: two columns under a lintel, a broken third, fallen blocks
  const col = (x, top, base) => { poly(a, [[x + 8, base], [x + 26, base + 8], [x + 16, base + 8], [x, base]], D[2]); a.rect(x, top, 8, base - top, S[1]); a.rect(x, top, 2, base - top, S[0]); a.rect(x + 6, top, 2, base - top, S[2]); for (let y = top + 8; y < base - 4; y += 9) a.rect(x, y, 8, 1, S[2]); a.rect(x - 2, base - 3, 12, 3, S[0]); a.rect(x + 8, base - 2, 2, 2, S[2]); };
  col(28, 56, 104); col(52, 56, 104); col(82, 80, 106);
  a.rect(24, 48, 40, 8, S[1]); a.rect(24, 48, 40, 2, S[0]); a.rect(60, 50, 4, 6, S[2]); a.rect(24, 55, 40, 1, S[2]); a.rect(26, 53, 36, 1, S[2]);
  for (let x = 28; x < 60; x += 6) a.rect(x, 51, 3, 1, S[2]);
  a.rect(82, 78, 8, 2, S[0]); a.put(89, 78, D[1]); a.put(88, 78, D[1]); a.put(89, 79, D[1]);
  for (const [x, y, w, h] of [[96, 106, 12, 6], [70, 110, 9, 5], [106, 100, 7, 4]]) { a.rect(x + 3, y + h, w + 4, 2, D[2]); a.rect(x, y, w, h, S[1]); a.rect(x, y, w, 1, S[0]); a.rect(x + w - 2, y + 1, 2, h - 1, S[2]); }
  a.rect(32, 70, 1, 6, S[2]); a.rect(33, 75, 2, 1, S[2]);
  // a cactus, a tumbleweed that hops by, sand lifting off the dune
  poly(a, [[170, 112], [186, 118], [178, 118], [164, 112]], D[2]);
  a.rect(164, 90, 6, 22, CG[1]); a.rect(164, 90, 2, 22, CG[0]); a.rect(168, 91, 2, 21, CG[2]); a.rect(165, 89, 4, 1, CG[1]);
  a.rect(158, 98, 3, 6, CG[1]); a.rect(158, 98, 1, 6, CG[0]); a.rect(158, 103, 6, 2, CG[1]); a.rect(173, 94, 3, 6, CG[2]); a.rect(170, 99, 6, 2, CG[2]); a.put(166, 88, hex('#ff7a9a'));
  const tp = f % 96, tx = 240 - Math.floor(tp * 2.7), ty = 124 - [0, 2, 3, 2][(f >> 1) % 4];
  disc(a, tx, ty, 3, hex('#8a5a34')); a.put(tx - 1, ty - 1, D[0]); a.put(tx + 1, ty + 1, DK); a.put(tx - 2, ty + 1, D[0]); a.put(tx + 1, ty - 2, DK);
  for (let i = 0; i < 6; i++) { const p = ((f >> 2) + i * 3) % 12; a.rect(100 + i * 22 + p * 2, 97 + (i % 3) * 4 - (p >> 2), 4 - (p >> 2), 1, HLT); }
  birds(a, f, 24, hex('#6a3a30'), 2, 4, 40);
  // foreground
  poly(a, [[0, 118], [16, 114], [30, 122], [40, 135], [0, 135]], DK); poly(a, [[196, 135], [210, 126], [232, 122], [240, 124], [240, 135]], DK); a.rect(0, 132, W, 3, DK);
  a.line(1, 117, 16, 114, hex('#8a4a30')); a.line(211, 125, 232, 121, hex('#8a4a30'));
  for (const x of [44, 50, 58, 180, 188]) { a.line(x, 132, x - 2, 124, DK); a.line(x, 132, x + 3, 126, DK); }
  return a.px;
}

function swamp(t) {
  const { a, f } = start(t), DK = hex('#0c1a18'), WT = T('#6e9e72', '#3c6c5c', '#264c4a'), B = T('#7a7a58', '#464a3c', '#2c302c'), MS = hex('#6e9c58'), FF = hex('#eaff8a');
  sky(a, [[26, '#30544a'], [24, '#446c56'], [22, '#628660'], [63, '#84a06c']]);
  disc(a, 150, 26, 11, hex('#a8c088')); disc(a, 150, 26, 8, hex('#dcecaa'));
  // far trees, pale and drooping
  for (const [x, w] of [[84, 5], [112, 4], [138, 6], [196, 4], [226, 5], [14, 4]]) { a.rect(x, 40, w, 50, hex('#6c8e62')); disc(a, x + 2, 44, 10, hex('#6c8e62')); a.rect(x - 8, 44, 1, 12, hex('#6c8e62')); a.rect(x + 9, 46, 1, 9, hex('#6c8e62')); a.rect(x - 4, 50, 1, 10, hex('#6c8e62')); }
  land(a, prof(84, 3, 1, 8, 0.04), hex('#4c7050'), hex('#648a58'));
  // water with slow bands
  water(a, 0, 92, W, 43, WT, f, 3, 6);
  a.rect(0, 91, W, 1, hex('#2c4c40'));
  for (const k of [0, 1]) { const x = drift(k * 150, f, 6, 300); a.rect(x, 86 + k * 3, 60, 2, hex('#98b682')); a.rect(x + 8, 85 + k * 3, 30, 1, hex('#98b682')); }   // low fog
  // crooked trees with hanging moss
  const crook = (x, top, lean) => { poly(a, [[x, 98], [x + 8, 98], [x + 6 + lean, top + 30], [x + 8 + lean * 2, top], [x + 3 + lean * 2, top], [x + lean, top + 30]], B[1]); a.line(x, 98, x + lean, top + 30, B[0]); a.line(x + lean, top + 30, x + 3 + lean * 2, top, B[0]); a.rect(x - 3, 96, 14, 2, B[2]);
    poly(a, [[x + 4 + lean * 2, top + 6], [x + 30 + lean * 2, top - 4], [x + 34 + lean * 2, top - 2], [x + 6 + lean * 2, top + 10]], B[1]); poly(a, [[x + 4 + lean * 2, top + 10], [x - 18 + lean * 2, top + 2], [x - 20 + lean * 2, top + 4], [x + 3 + lean * 2, top + 14]], B[1]);
    ell(a, x + 6 + lean * 2, top - 2, 26, 7, hex('#3a5c44')); ell(a, x + 2 + lean * 2, top - 4, 18, 4, hex('#4e7450'));
    for (let i = -22; i <= 30; i += 6) { const len = 6 + Math.floor(hash(i, x) * 12), sw = ((f >> 4) + i) % 2 ? 0 : 1; a.rect(x + 6 + lean * 2 + i, top + 3, 1, len - 3, MS); a.rect(x + 6 + lean * 2 + i + sw, top + len, 1, 3, MS); } };
  crook(26, 34, 4); crook(118, 46, -3);
  // the stilt hut and its lantern, right
  glow(a, 211, 72, 12, hex('#8a9a5a'), hex('#6c8a58'), f, 0);
  for (const x of [172, 186, 200]) { a.rect(x, 80, 2, 18, B[2]); a.rect(x, 98, 2, 6, hex('#2c4c40')); }
  a.rect(166, 78, 44, 3, B[0]); a.rect(166, 80, 44, 1, B[2]);
  a.rect(170, 60, 32, 18, B[1]); a.rect(170, 60, 2, 18, B[0]); a.rect(198, 60, 4, 18, B[2]); for (const y of [66, 72]) a.rect(172, y, 26, 1, B[2]);
  poly(a, [[164, 61], [208, 61], [196, 48], [176, 48]], hex('#8a7a4a')); poly(a, [[188, 61], [208, 61], [196, 48], [188, 48]], hex('#5e5238')); a.rect(176, 48, 20, 1, hex('#b8a866'));
  a.rect(176, 66, 6, 12, B[2]); a.rect(187, 65, 7, 6, IRON); a.rect(188, 66, 5, 4, hex('#ffd86a')); a.rect(190, 66, 1, 4, IRON);
  a.rect(204, 64, 8, 1, B[2]); a.rect(210, 65, 1, 4, IRON); a.rect(209, 69, 4, 5, IRON); a.rect(210, 70, 2, 3, (f >> 2) % 5 ? hex('#ffe9a0') : hex('#ffb02e'));
  for (let y = 80; y < 98; y += 3) a.rect(160, y, 5, 1, B[0]); a.rect(159, 78, 1, 20, B[2]); a.rect(165, 80, 1, 18, B[2]);
  for (const [y, w, o] of [[100, 6, 0], [104, 4, 1], [108, 5, -1]]) a.rect(207 + o + (((f >> 3) + y) % 2), y, w, 1, hex('#ffd86a'));
  // lily pads, bubbles, fireflies
  for (const [x, y, fl] of [[70, 108, 1], [96, 116, 0], [146, 106, 0], [130, 124, 1], [52, 122, 0]]) { ell(a, x, y, 5, 1, hex('#5a9a4c')); a.rect(x - 3, y - 1, 5, 1, hex('#7cbc5c')); a.put(x + 2, y, WT[1]); if (fl) { a.rect(x - 1, y - 2, 2, 1, hex('#ffb0d0')); a.put(x, y - 3, HLT); } }
  for (const [x, k] of [[84, 0], [150, 11]]) { const p = (f + k) % 36; if (p < 6) a.put(x, 112, WT[0]); else if (p < 12) a.rect(x, 111, 2, 2, WT[0]); else if (p < 16) { a.rect(x - 2, 112, 2, 1, WT[0]); a.rect(x + 2, 112, 2, 1, WT[0]); } }
  for (let i = 0; i < 10; i++) { const on = ((f >> 2) + i * 5) % 11; if (on < 5) { const x = 60 + Math.floor(hash(i, 4) * 130), y = 52 + Math.floor(hash(i, 6) * 40) + (on >> 1); a.put(x, y, FF); if (on === 2) star(a, x, y, FF, hex('#a8c86a')); } }
  // foreground: reeds and cattails, a vine
  a.rect(0, 129, W, 6, DK);
  for (const [x, h, c] of [[6, 34, 1], [12, 24, 0], [18, 40, 1], [26, 18, 0], [204, 22, 0], [214, 38, 1], [222, 28, 0], [232, 44, 1], [236, 20, 0], [110, 10, 0]]) { a.line(x, 132, x + (c ? 1 : -2), 132 - h, DK); if (c) a.rect(x, 132 - h - 1, 3, 7, DK); else a.line(x + 1, 132, x + 4, 132 - h + 4, DK); }
  for (let y = 0; y < 30; y += 2) a.rect(232 + [0, 1, 1, 0, -1][(y >> 1) % 5], y, 2, 2, DK); a.rect(229, 30, 4, 3, DK);
  return a.px;
}

function reef(t) {
  const { a, f } = start(t), DK = hex('#0a1c3a'), SD = T('#f4e6b0', '#d8c488', '#a89a78'), PK = T('#ffc0d0', '#f0688c', '#a83a6c'), OR = T('#ffd08a', '#f58a3c', '#b8502c'), PU = T('#d8b0ff', '#9a64e0', '#5c3aa0'), KG = T('#8ae08a', '#3aa86a', '#1e6e5c');
  sky(a, [[12, '#86e4ea'], [22, '#3cb8d8'], [26, '#2692c6'], [30, '#1e6eac'], [45, '#1a508c']]);
  for (let i = 0; i < 14; i++) { const x = i * 18 + ((((f >> 3) + i) % 3) - 1) * 3; a.rect(x, 2 + (i % 3) * 3, 8 + (i % 2) * 4, 1, hex('#e8fbff')); }
  // far rock, pale in the blue
  land(a, prof(84, 10, 0.6, 8, 0.03), hex('#2a7cb4'), hex('#3a90c4')); land(a, prof(98, 7, 3.2, 6, 0.05), hex('#1e5e9a'));
  for (const [x, h] of [[120, 14], [128, 9], [176, 12], [60, 10]]) { a.rect(x, 90 - h, 2, h, hex('#2a7cb4')); a.rect(x + 2, 92 - h, 1, 3, hex('#2a7cb4')); }
  // sand
  a.rect(0, 112, W, 23, SD[1]); land(a, prof(112, 2, 1, 12, 0.05), SD[1], SD[0], 116); a.rect(0, 124, W, 11, SD[2]);
  for (const [x, y, w] of [[110, 118, 16], [140, 121, 10], [176, 117, 14], [96, 127, 20], [150, 129, 14]]) a.rect(x, y, w, 1, y > 123 ? SD[1] : SD[2]);
  // the reef, left: rock, then corals on it
  poly(a, [[8, 116], [16, 96], [40, 88], [72, 92], [92, 104], [98, 116]], hex('#4a5a8c')); a.line(16, 96, 40, 88, hex('#7a8cc0')); a.line(40, 88, 72, 92, hex('#7a8cc0')); poly(a, [[64, 100], [92, 104], [98, 116], [70, 116]], hex('#34406c'));
  poly(a, [[98, 116], [118, 122], [60, 122], [50, 116]], SD[2]);
  orbc(a, 36, 82, 10, PK); for (const [x, y, w] of [[30, 78, 6], [34, 84, 8], [40, 80, 4], [31, 88, 5]]) a.rect(x, y, w, 1, PK[2]);
  for (const [x, h, k] of [[58, 26, 0], [66, 18, 1]]) { a.rect(x, 92 - h, 3, h, OR[1]); a.rect(x, 92 - h, 1, h, OR[0]); a.rect(x - 6, 92 - h + 8, 6, 2, OR[1]); a.rect(x - 6, 92 - h + 2, 2, 6, OR[1]); a.rect(x - 6, 92 - h + 2, 1, 6, OR[0]); a.rect(x + 3, 92 - h + 12 - k * 4, 6, 2, OR[2]); a.rect(x + 7, 92 - h + 5 - k * 2, 2, 7, OR[2]); a.put(x + 1, 92 - h - 1, OR[0]); a.put(x - 6, 92 - h + 1, OR[0]); }
  // a sea fan, tube sponges and an anemone whose arms sway
  for (let i = -3; i <= 3; i++) { a.line(82, 104, 82 + i * 4, 84 + Math.abs(i) * 3, i > 0 ? PU[2] : PU[1]); } a.rect(72, 90, 20, 1, PU[1]); a.rect(75, 95, 14, 1, PU[2]); a.put(70, 93, PU[0]); a.put(82, 83, PU[0]);
  for (const [x, h] of [[18, 12], [23, 8]]) { a.rect(x, 98 - h, 4, h, hex('#ffe066')); a.rect(x, 98 - h, 1, h, HLT); a.rect(x + 3, 98 - h, 1, h, hex('#c89a2e')); a.rect(x + 1, 98 - h, 2, 1, hex('#8a5a1c')); }
  const sw = (f >> 3) % 4; a.rect(46, 108, 10, 5, hex('#e8484e')); a.rect(46, 108, 10, 1, hex('#ff8a7a')); for (let i = 0; i < 5; i++) { const dx = [0, 1, 0, -1][(sw + i) % 4]; a.rect(46 + i * 2, 103, 1, 5, hex('#ff8a7a')); a.rect(46 + i * 2 + dx, 100, 1, 3, HLT); }
  for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, 1], [0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(112 + dx, 119 + dy, OR[1]); a.put(112, 119, OR[0]);
  // weed on the right, swaying in two held shapes
  for (const [x, h, k] of [[190, 40, 0], [198, 54, 1], [206, 32, 0], [178, 22, 1]]) for (let j = 0; j < h; j += 4) { const dx = [0, 1, 2, 1, 0, -1][((j >> 2) + ((f >> 4) + k) % 2 * 2) % 6]; a.rect(x + dx, 116 - j - 4, 2, 4, KG[1]); a.put(x + dx, 116 - j - 4, KG[0]); a.put(x + dx + 2, 116 - j - 2, KG[2]); }
  // a school crosses, one bigger fish idles, bubbles climb
  for (let i = 0; i < 6; i++) { const x = W + 20 - ((Math.floor(f / 2) * 2 + i * 9) % (W + 60)), y = 50 + [0, 6, -4, 9, 3, -7][i] + (((f >> 3) + i) % 2); a.rect(x, y, 4, 2, OR[1]); a.put(x, y, OR[0]); a.rect(x + 4, y - 1 + ((f >> 2) % 2), 1, 3, OR[2]); a.put(x + 1, y, HLT); }
  const bx = 150 + [0, 1, 2, 3, 2, 1][(f >> 4) % 6]; a.rect(bx, 74, 10, 5, hex('#ffe066')); a.rect(bx + 1, 73, 7, 1, hex('#ffe066')); a.rect(bx + 1, 79, 7, 1, hex('#c89a2e')); a.rect(bx + 3, 73, 2, 7, hex('#2a4a8a')); a.rect(bx + 10, 74 + ((f >> 3) % 2), 2, 4, hex('#c89a2e')); a.put(bx + 1, 75, DK);
  for (const [x, k] of [[38, 0], [84, 9], [200, 17]]) for (let q = 0; q < 3; q++) { const p = ((f >> 1) + k + q * 11) % 34, y = 70 - p * 2, xx = x + [0, 1, 0, -1][p % 4]; if (y > 14) { a.put(xx, y, hex('#d8f8ff')); if (q === 0) { a.put(xx + 1, y, hex('#d8f8ff')); a.put(xx, y + 1, hex('#8ad8f0')); a.put(xx + 1, y + 1, hex('#8ad8f0')); } } }
  // foreground rock and kelp
  poly(a, [[0, 106], [10, 110], [22, 124], [26, 135], [0, 135]], DK); poly(a, [[206, 135], [214, 122], [230, 112], [240, 110], [240, 135]], DK); a.rect(0, 132, W, 3, DK);
  for (const [x, h] of [[228, 70], [236, 90]]) for (let j = 0; j < h; j += 5) a.rect(x + [0, 1, 2, 1][(j / 5 + ((f >> 4) % 2)) % 4 | 0], 124 - j - 5, 3, 5, DK);
  return a.px;
}
// a ball in three bands, for corals and boulders
function orbc(a, cx, cy, r, [l, m, d]) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, x + y < -r * 0.7 ? l : x + y > r * 0.7 ? d : m); }

function throneRoom(t) {
  const { a, f } = start(t), S = T('#a4869a', '#5e4460', '#40304e'), DK = hex('#140c1c'), RD = T('#ff8a7a', '#c83a48', '#7c2038'), GD = T('#ffe27a', '#e0a92e', '#9a6a14'), FLR = T('#9c8294', '#6e5670', '#4c3a58');
  a.rect(0, 0, W, H, S[1]);
  bricks(a, 0, 0, W, 90, S[2], hex('#6a5070'), 7, 14, 7, 0.16);
  a.rect(0, 86, W, 4, S[2]); a.rect(0, 86, W, 1, hex('#6a5070'));
  // tall plain windows on the left, each throwing a slab of light on the floor
  a.rect(0, 90, W, 45, FLR[1]); a.rect(0, 90, W, 1, FLR[0]);
  for (const x of [30, 72, 114]) {
    a.rect(x - 2, 26, 22, 52, S[2]); ell(a, x + 9, 26, 11, 9, S[2]);
    a.rect(x, 28, 18, 48, hex('#bfe4fa')); ell(a, x + 9, 28, 9, 7, hex('#bfe4fa')); a.rect(x, 21, 18, 22, hex('#8ec8f2')); ell(a, x + 9, 28, 9, 7, hex('#8ec8f2'));
    a.rect(x, 43, 18, 1, hex('#a6d6f6'));
    a.rect(x + 5, 21, 1, 55, S[2]); a.rect(x + 12, 21, 1, 55, S[2]); a.rect(x - 2, 76, 22, 3, S[0]); a.rect(x - 2, 78, 22, 1, S[2]);
    poly(a, [[x + 14, 94], [x + 34, 94], [x + 58, 124], [x + 32, 124]], FLR[0]);
  }
  const cx = drift(0, f, 12, 200); for (const x of [30, 72, 114]) for (let i = 0; i < 12; i++) { const px = cx - 60 + i + 0; if (px >= x && px < x + 18 && px !== x + 5 && px !== x + 12) a.rect(px, 33, 1, 3, HLT); }
  for (const [x, y, w] of [[20, 100, 30], [150, 110, 40], [40, 122, 36], [120, 98, 20]]) { a.rect(x, y, w, 1, FLR[2]); a.rect(x + w, y, 1, 5, FLR[2]); }
  // the carpet runs to the dais on the right
  a.rect(0, 104, 170, 12, RD[1]); a.rect(0, 104, 170, 1, GD[1]); a.rect(0, 115, 170, 1, GD[2]); a.rect(0, 112, 170, 3, RD[2]);
  for (const [y, x, w] of [[100, 156, 84], [94, 164, 76], [88, 172, 68]]) { a.rect(x, y, w, 6, FLR[0]); a.rect(x, y, w, 1, hex('#c4aebc')); a.rect(x, y + 5, w, 1, FLR[2]); }
  a.rect(156, 106, 84, 10, FLR[1]); a.rect(156, 106, 84, 1, FLR[2]);
  a.rect(172, 90, 30, 10, RD[1]); a.rect(164, 96, 30, 8, RD[1]); a.rect(156, 102, 30, 6, RD[1]); a.rect(172, 90, 30, 1, RD[0]); a.rect(164, 96, 8, 1, RD[0]); a.rect(156, 102, 8, 1, RD[0]);
  // the throne: tall gold back, red cushion, round finials
  glow(a, 196, 58, 30, hex('#74567a'), hex('#684c6c'), f, 0);
  a.rect(184, 44, 24, 44, GD[1]); a.rect(184, 44, 2, 44, GD[0]); a.rect(205, 44, 3, 44, GD[2]); a.rect(184, 44, 24, 2, GD[0]);
  a.rect(188, 38, 16, 6, GD[1]); a.rect(188, 38, 16, 1, GD[0]); a.rect(192, 34, 8, 4, GD[1]); a.rect(192, 34, 8, 1, GD[0]);
  disc(a, 185, 41, 2, GD[0]); disc(a, 207, 41, 2, GD[1]); a.rect(194, 40, 4, 3, hex('#5ad8e8')); a.put(194, 40, HLT);
  a.rect(188, 48, 16, 28, RD[1]); a.rect(188, 48, 2, 28, RD[0]); a.rect(201, 48, 3, 28, RD[2]); for (const y of [56, 66]) { a.put(193, y, RD[2]); a.put(199, y, RD[2]); }
  a.rect(180, 70, 6, 18, GD[1]); a.rect(180, 70, 6, 2, GD[0]); a.rect(206, 70, 6, 18, GD[2]); a.rect(206, 70, 6, 2, GD[1]);
  a.rect(186, 76, 20, 6, RD[1]); a.rect(186, 76, 20, 2, RD[0]); a.rect(186, 82, 20, 6, GD[2]); a.rect(186, 82, 20, 1, GD[1]);
  poly(a, [[212, 88], [226, 94], [196, 94], [186, 88]], FLR[2]);
  // banners and standing candles either side
  for (const [bx, k] of [[150, 0], [222, 1]]) { const w = ((f >> 3) + k) % 3; a.rect(bx - 1, 18, 14, 2, GD[1]); a.rect(bx, 20, 12, 36, hex('#3e6ec8')); a.rect(bx, 20, 2, 36, hex('#6a9cf0')); a.rect(bx + 9, 20, 3, 36, hex('#27488c')); for (let i = 0; i < 12; i++) a.rect(bx + i, 56, 1, 2 + [0, 1, 2, 1][(i + w * 2) % 4] + (i < 6 ? i >> 1 : (11 - i) >> 1), i > 8 ? hex('#27488c') : hex('#3e6ec8')); for (let i = 0; i < 4; i++) { a.rect(bx + 2 + i, 34 - i, 1, 2, GD[1]); a.rect(bx + 9 - i, 34 - i, 1, 2, GD[1]); } }
  for (const [x, k] of [[170, 0], [218, 2]]) { a.rect(x, 66, 1, 22, GD[2]); a.rect(x - 2, 86, 5, 2, GD[2]); a.rect(x - 3, 64, 7, 2, GD[1]); for (const dx of [-3, 0, 3]) { a.rect(x + dx, 60, 1, 4, HLT); const p = ((f >> 2) + k + dx) % 3; a.rect(x + dx, 57 - (p === 1 ? 1 : 0), 1, 2 + (p === 1 ? 1 : 0), FL[1]); a.put(x + dx, 58, FL[0]); } }
  // dust in the window light
  for (let i = 0; i < 8; i++) { const on = ((f >> 3) + i * 3) % 7; if (on < 4) a.put(52 + Math.floor(hash(i, 2) * 100), 84 + Math.floor(hash(i, 5) * 34) + on, HLT); }
  // foreground: a near pillar, a swag of curtain, a dark lip
  a.rect(0, 0, 12, H, DK); a.rect(12, 0, 3, 10, DK); a.rect(10, 120, 6, 15, DK); a.rect(0, 130, W, 5, DK);
  a.rect(0, 0, W, 6, DK); for (let x = 12; x < W; x += 38) ell(a, x + 19, 6, 19, 7, DK);
  for (let x = 12; x < W; x += 38) a.rect(x - 1, 6, 3, 14, DK);
  return a.px;
}

const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };

function mine(t) {
  const { a, f } = start(t), R = T('#8e6c58', '#56403a', '#3a2a2c'), DK = hex('#120c10'), WD = T('#dca86a', '#9c6c3e', '#5e3e2a'), ST = T('#ccd4e2', '#828aa2', '#4a506a'), AU = T('#ffe27a', '#e0a92e', '#9a6a14');
  a.rect(0, 0, W, H, R[1]);
  for (const [x, k] of [[100, 0], [164, 1], [226, 2]]) glow(a, x, 38, 17, hex('#92705a'), hex('#6c5044'), f, k);
  bricks(a, 0, 14, W, 86, R[2], R[0], 4, 22, 9, 0.16);
  // the way out: daylight and a pale hill, far off
  a.rect(20, 50, 48, 50, R[2]); ell(a, 44, 50, 24, 14, R[2]);
  a.rect(25, 52, 38, 48, hex('#e4f3fa')); ell(a, 44, 52, 19, 11, hex('#e4f3fa')); a.rect(25, 70, 38, 30, hex('#c4e2f2'));
  poly(a, [[25, 88], [36, 80], [50, 84], [63, 78], [63, 100], [25, 100]], hex('#a4cfbc')); a.rect(25, 94, 38, 6, hex('#8cbc9c'));
  a.rect(20, 50, 2, 50, R[0]);
  // seams of gold in the rock
  for (const [x, y] of [[122, 58], [126, 61], [120, 63], [130, 56], [196, 66], [200, 70], [194, 72], [128, 64]]) { a.rect(x, y, 2, 1, AU[1]); a.put(x, y, AU[0]); }
  const gl = (f >> 3) % 5; if (gl === 0) star(a, 126, 60, HLT, AU[0]); if (gl === 2) star(a, 198, 69, HLT, AU[0]);
  a.rect(0, 0, W, 12, R[2]); for (const [x, w, h] of [[30, 12, 6], [120, 10, 5], [186, 14, 7]]) poly(a, [[x, 11], [x + w, 11], [x + (w >> 1), 11 + h]], R[2]);
  // floor, sleepers and two rails
  a.rect(0, 100, W, 35, hex('#6c5248')); a.rect(0, 100, W, 1, R[0]); a.rect(0, 118, W, 17, R[1]);
  for (const [x, y, w] of [[90, 121, 14], [150, 125, 20], [40, 123, 10], [200, 120, 9]]) { a.rect(x, y, w, 1, R[2]); a.put(x + w + 2, y - 1, R[0]); }
  for (let x = 30; x < W; x += 12) { a.rect(x, 103, 5, 9, WD[1]); a.rect(x, 103, 5, 1, WD[0]); a.rect(x + 4, 104, 1, 8, WD[2]); }
  for (const y of [104, 110]) { a.rect(24, y, W - 24, 2, ST[1]); a.rect(24, y, W - 24, 1, ST[0]); a.rect(24, y + 2, W - 24, 1, R[2]); }
  // timber frames hold up the roof
  a.rect(70, 13, W - 70, 6, WD[1]); a.rect(70, 13, W - 70, 1, WD[0]); a.rect(70, 18, W - 70, 1, WD[2]);
  for (const x of [84, 148, 210]) { a.rect(x, 19, 7, 81, WD[1]); a.rect(x, 19, 2, 81, WD[0]); a.rect(x + 5, 19, 2, 81, WD[2]); limb(a, x + 7, 34, x + 20, 19, 3, WD[2]); a.rect(x + 2, 40, 1, 8, WD[2]); a.rect(x + 3, 70, 1, 6, WD[2]); a.rect(x + 1, 14, 2, 2, IRON); a.rect(x + 4, 14, 2, 2, IRON); }
  for (const [x, k] of [[100, 0], [164, 1], [226, 2]]) { const sw = ((f >> 4) + k) % 4 === 0 ? 1 : 0; a.rect(x, 19, 1, 12, IRON); a.rect(x - 2 + sw, 31, 5, 2, IRON); a.rect(x - 2 + sw, 33, 5, 6, IRON); a.rect(x - 1 + sw, 34, 3, 4, (Math.floor(f / 3) + k) % 4 ? hex('#ffe9a0') : FL[1]); a.rect(x - 2 + sw, 39, 5, 1, IRON); }
  // the cart, heaped with ore
  poly(a, [[200, 112], [216, 118], [182, 118], [168, 112]], R[2]);
  for (const [x, y, c] of [[172, 80, 1], [178, 77, 0], [184, 79, 1], [190, 76, 1], [195, 80, 2], [181, 81, 2], [187, 82, 1]]) { a.rect(x, y, 5, 5, AU[c]); a.put(x, y, AU[0]); }
  poly(a, [[166, 84], [201, 84], [196, 101], [171, 101]], ST[1]); poly(a, [[190, 84], [201, 84], [196, 101], [190, 101]], ST[2]); a.rect(165, 83, 37, 2, ST[0]); a.rect(196, 83, 6, 2, ST[1]);
  for (const x of [176, 184]) a.rect(x, 86, 1, 14, ST[2]); a.put(169, 87, HLT); a.put(170, 92, ST[0]);
  for (const x of [174, 192]) { disc(a, x, 103, 3, IRON); a.put(x, 103, ST[0]); a.put(x - 1, 101, ST[1]); }
  if (gl === 1) star(a, 179, 77, HLT, AU[0]); if (gl === 3) star(a, 191, 76, HLT, AU[0]);
  // a pick against the post, a crate
  a.line(132, 99, 144, 72, WD[0]); a.line(133, 99, 145, 72, WD[2]); a.rect(139, 70, 10, 2, ST[1]); a.rect(137, 71, 3, 2, ST[0]); a.rect(148, 72, 2, 2, ST[2]);
  a.rect(108, 88, 14, 12, WD[1]); a.rect(108, 88, 14, 1, WD[0]); a.rect(119, 89, 3, 11, WD[2]); a.rect(108, 93, 14, 1, WD[2]); a.rect(122, 98, 6, 2, R[2]);
  // grit falls from the roof now and then
  for (const [x, k] of [[136, 0], [70, 21]]) { const p = (f + k) % 42; if (p < 14) { a.put(x, 14 + p * 6, R[0]); a.put(x + 2, 8 + p * 6, R[0]); } }
  // foreground
  poly(a, [[0, 0], [16, 0], [12, 40], [18, 80], [10, 112], [22, 135], [0, 135]], DK); poly(a, [[204, 135], [214, 126], [232, 124], [240, 128], [240, 135]], DK); a.rect(0, 131, W, 4, DK);
  a.line(13, 40, 18, 80, hex('#5a4038')); a.line(214, 125, 232, 123, hex('#5a4038'));
  return a.px;
}

function lanternWood(t) {
  const { a, f } = start(t), DK = hex('#0a0716'), TR = T('#5a4a8e', '#2a2048', '#1a1432'), GR = T('#6254a0', '#3c3068', '#2a2250'), P = hex('#6a5ca6'), LN = hex('#ffd86a');
  sky(a, [[28, '#282056'], [26, '#3a3074'], [24, '#564894'], [57, '#7666b0']]);
  disc(a, 172, 38, 21, hex('#8a7cc0')); disc(a, 172, 38, 16, hex('#fff6d8')); a.rect(164, 32, 4, 2, hex('#e4dcc0')); a.rect(176, 42, 5, 3, hex('#e4dcc0')); a.rect(170, 48, 2, 1, hex('#e4dcc0'));
  stars(a, [[20, 10], [44, 22], [70, 8], [96, 18], [124, 6], [214, 14], [230, 30], [106, 34], [30, 38]], f, HLT, hex('#9a8cd0'));
  // far trees, pale
  for (const [x, h] of [[18, 50], [46, 38], [84, 46], [116, 34], [146, 42], [204, 48], [228, 36]]) { a.rect(x, 96 - h, 3, h, P); limb(a, x + 1, 96 - h + 12, x - 8, 96 - h + 2, 1, P); limb(a, x + 1, 96 - h + 8, x + 9, 96 - h - 2, 1, P); limb(a, x + 1, 96 - h + 20, x + 7, 96 - h + 12, 1, P); a.rect(x - 8, 96 - h, 1, 3, P); }
  for (const k of [0, 1]) { const x = drift(k * 140, f, 8, 280); a.rect(x, 88 + k * 4, 70, 2, hex('#8a7cc0')); a.rect(x + 10, 87 + k * 4, 34, 1, hex('#8a7cc0')); }
  land(a, prof(96, 3, 2, 8, 0.04), GR[1], GR[0]); a.rect(0, 110, W, 25, GR[2]); land(a, prof(110, 2, 4, 10, 0.05), GR[1], null, 114);
  poly(a, [[84, 135], [150, 135], [128, 116], [134, 104], [126, 97], [120, 97], [122, 104], [106, 118]], hex('#6a5c9c')); a.line(150, 135, 128, 116, GR[0]); a.line(128, 116, 134, 104, GR[0]);
  // lantern light, then the trees it hangs from
  const LS = [[52, 58, 0], [86, 70, 1], [196, 62, 2], [150, 86, 1]];
  for (const [x, y, k] of LS) glow(a, x, y + 3, 12, hex('#9a6a86'), hex('#6c5494'), f, k);
  const bare = (x, base, h, dir) => {
    poly(a, [[x + 14, base], [x + 34, base + 9], [x + 12, base + 9], [x, base]], GR[2]);
    poly(a, [[x - 2, base], [x + 12, base], [x + 8 + dir * 3, base - (h >> 1)], [x + 7 + dir * 6, base - h], [x + 2 + dir * 6, base - h], [x + 1 + dir * 3, base - (h >> 1)]], TR[1]);
    a.line(x - 1, base - 1, x + 1 + dir * 3, base - (h >> 1), TR[0]); a.line(x + 1 + dir * 3, base - (h >> 1), x + 2 + dir * 6, base - h, TR[0]);
    const tx = x + 4 + dir * 6, ty = base - h;
    limb(a, tx, ty + 14, tx - 22 * dir, ty + 2, 3, TR[1]); limb(a, tx - 22 * dir, ty + 2, tx - 28 * dir, ty - 8, 2, TR[1]); limb(a, tx - 12 * dir, ty + 8, tx - 14 * dir, ty - 6, 1, TR[1]);
    limb(a, tx, ty + 2, tx + 18 * dir, ty - 10, 3, TR[1]); limb(a, tx + 18 * dir, ty - 10, tx + 20 * dir, ty - 20, 1, TR[1]); limb(a, tx + 8 * dir, ty - 4, tx + 4 * dir, ty - 16, 2, TR[1]); limb(a, tx, ty + 24, tx + 20 * dir, ty + 16, 2, TR[1]);
    a.rect(x + 4, base - 14, 2, 3, TR[2]); a.rect(x + 6, base - 30, 1, 4, TR[2]);
  };
  bare(64, 102, 70, -1); bare(176, 106, 76, 1);
  const lant = (x, y, k) => { a.rect(x, y - 6, 1, 6, DK); a.rect(x - 2, y, 5, 1, DK); a.rect(x - 2, y + 1, 5, 6, DK); a.rect(x - 1, y + 2, 3, 4, (Math.floor(f / 3) + k) % 5 ? LN : FL[1]); a.put(x, y + 3, HLT); a.rect(x - 1, y + 7, 3, 1, DK); };
  lant(52, 52, 0); lant(86, 64, 1); lant(196, 56, 2);
  a.rect(150, 86, 1, 20, DK); a.rect(148, 106, 5, 1, DK); a.rect(150, 84, 0, 0, DK); lant(150, 84, 1);
  // an owl on a bough blinks; little caps glow at the roots
  a.rect(203, 70, 7, 9, hex('#8a6a5a')); a.rect(203, 70, 7, 2, hex('#b08c70')); a.put(203, 69, hex('#8a6a5a')); a.put(209, 69, hex('#8a6a5a')); a.rect(205, 75, 3, 4, hex('#d8c4a0'));
  if (f % 40 < 36) { a.rect(204, 72, 2, 2, LN); a.rect(207, 72, 2, 2, LN); a.put(205, 73, DK); a.put(208, 73, DK); } else { a.rect(204, 73, 2, 1, DK); a.rect(207, 73, 2, 1, DK); }
  for (const [x, y, k] of [[58, 104, 0], [98, 110, 2], [172, 110, 1], [206, 112, 3]]) { const on = ((f >> 3) + k) % 4 !== 0; a.rect(x, y - 2, 1, 2, hex('#c8c0e8')); a.rect(x - 2, y - 4, 5, 2, on ? hex('#7af0e0') : hex('#3aa8a8')); a.rect(x - 1, y - 5, 3, 1, on ? hex('#d0fff4') : hex('#7af0e0')); }
  for (let i = 0; i < 8; i++) { const on = ((f >> 2) + i * 4) % 10; if (on < 5) a.put(100 + Math.floor(hash(i, 3) * 60), 50 + Math.floor(hash(i, 9) * 40) + (on >> 1), LN); }
  // foreground: a dark trunk with a friendly pair of eyes, and grass
  a.rect(226, 0, 14, H, DK); poly(a, [[226, 30], [204, 18], [196, 20], [226, 44]], DK); a.rect(0, 130, W, 5, DK);
  for (const [x, h] of [[4, 12], [10, 18], [16, 9], [24, 14], [180, 8], [190, 14], [212, 18], [220, 10], [40, 6]]) { a.line(x, 132, x - 2, 132 - h, DK); a.line(x + 1, 132, x + 3, 132 - h + 3, DK); }
  disc(a, 22, 124, 12, DK); disc(a, 8, 126, 9, DK);
  if (f % 56 < 50) { a.rect(16, 120, 3, 3, HLT); a.rect(23, 120, 3, 3, HLT); a.put(17 + ((f >> 5) % 2), 121, DK); a.put(24 + ((f >> 5) % 2), 121, DK); } else { a.rect(16, 121, 3, 1, GR[0]); a.rect(23, 121, 3, 1, GR[0]); }
  return a.px;
}

function pirateCove(t) {
  const { a, f } = start(t), DK = hex('#0e2030'), RK = T('#b8a4a8', '#7c6a7c', '#52465e'), SD = T('#fbeab8', '#e8cc8c', '#c0a068'), WD = T('#c08a54', '#7e4e30', '#4e2e26'), SEA = T('#d4faf4', '#2eacbc', '#1e80a0'), G = T('#a4e06a', '#4cae4a', '#2a7444');
  sky(a, [[22, '#2894d6'], [22, '#48b0e4'], [20, '#84cdee'], [71, '#c2eaf6']]);
  cloud(a, drift(90, f, 9), 20, 38, hex('#ffffff'), hex('#cfe6f6'), 0); cloud(a, drift(220, f, 9), 36, 24, hex('#ffffff'), hex('#cfe6f6'), 1);
  // far headland, pale
  poly(a, [[120, 82], [140, 70], [168, 66], [188, 72], [240, 60], [240, 82]], hex('#a4d4e4')); poly(a, [[196, 82], [214, 70], [240, 66], [240, 82]], hex('#8cc4da'));
  water(a, 0, 82, W, 53, SEA, f, 2, 5); a.rect(0, 82, W, 1, hex('#8cdce4'));
  // the ship at anchor, bobbing a pixel
  const by = (f >> 4) % 2, sx = 146, sy = 84 + by;
  for (const [y, w, o] of [[108, 44, 0], [112, 30, 6], [116, 18, 12]]) a.rect(sx + 4 + o + (((f >> 3) + y) % 2), y, w, 1, hex('#1a5c80'));
  poly(a, [[sx, sy + 4], [sx + 58, sy + 4], [sx + 52, sy + 18], [sx + 6, sy + 18]], WD[1]); poly(a, [[sx + 40, sy + 4], [sx + 58, sy + 4], [sx + 52, sy + 18], [sx + 40, sy + 18]], WD[2]);
  a.rect(sx, sy + 3, 60, 2, WD[0]); a.rect(sx + 2, sy + 8, 55, 2, hex('#f4e6c0')); a.rect(sx + 42, sy + 8, 15, 2, hex('#c8b690'));
  a.rect(sx + 44, sy - 6, 16, 10, WD[1]); a.rect(sx + 44, sy - 6, 16, 1, WD[0]); a.rect(sx + 56, sy - 5, 4, 9, WD[2]); a.rect(sx + 47, sy - 3, 3, 3, hex('#ffe9a0')); a.rect(sx + 52, sy - 3, 3, 3, hex('#ffe9a0'));
  for (const x of [10, 20, 30]) a.rect(sx + x, sy + 12, 2, 2, DK);
  limb(a, sx, sy + 3, sx - 14, sy - 3, 1, WD[2]);
  for (const [mx, top] of [[sx + 18, 34], [sx + 36, 42]]) { a.rect(mx, top + by, 2, sy + 3 - top - by, WD[2]); a.put(mx, top + by + 6, WD[0]); for (const [yy, w] of [[top + 8, 22], [top + 24, 26]]) { a.rect(mx - (w >> 1) + 1, yy + by, w, 1, WD[2]); a.rect(mx - (w >> 1) + 2, yy + by + 1, w - 2, 5, hex('#f4e6c0')); a.rect(mx + 2, yy + by + 1, (w >> 1) - 2, 5, hex('#d8c8a0')); a.rect(mx - (w >> 1) + 2, yy + by + 5, w - 2, 1, hex('#c8b690')); for (let q = 4; q < w - 2; q += 6) a.rect(mx - (w >> 1) + q, yy + by + 1, 1, 5, WD[1]); } }
  a.line(sx - 14, sy - 3, sx + 18, 36 + by, WD[2]); a.line(sx + 37, 44 + by, sx + 59, sy - 6, WD[2]);
  const fw = (f >> 2) % 3; a.rect(sx + 20, 34 + by, 8, 4, hex('#e8484e')); a.rect(sx + 26, 34 + by + [0, 1, -1][fw], 4, 3, hex('#e8484e')); a.rect(sx + 20, 37 + by, 8, 1, hex('#a82a3a'));
  // the cove's rock arm on the left with an arch, grass on top
  poly(a, [[0, 26], [30, 22], [58, 30], [78, 50], [84, 88], [76, 108], [0, 112]], RK[1]); poly(a, [[54, 36], [78, 50], [84, 88], [76, 108], [60, 108], [66, 70]], RK[2]);
  poly(a, [[0, 26], [30, 22], [58, 30], [64, 36], [30, 30], [0, 34]], G[1]); a.line(0, 25, 30, 21, G[0]); a.line(30, 21, 58, 29, G[0]); for (const x of [8, 24, 40, 52]) a.rect(x, 31 + (x >> 4), 2, 3, G[1]);
  a.rect(26, 62, 26, 50, hex('#84cdee')); ell(a, 39, 62, 13, 10, hex('#84cdee')); a.rect(26, 82, 26, 30, SEA[1]); a.rect(26, 82, 26, 1, hex('#8cdce4')); a.rect(28, 64, 2, 40, RK[2]); a.rect(26, 62, 2, 44, RK[2]);
  for (const [x, y, w] of [[6, 46, 14], [60, 60, 10], [8, 76, 12], [62, 90, 12]]) { a.rect(x, y, w, 1, RK[2]); a.rect(x, y + 1, 1, 4, RK[2]); a.rect(x + 2, y - 1, w - 4, 1, RK[0]); }
  // the beach: a palm, a chest, a rowing boat
  poly(a, [[0, 104], [60, 102], [104, 108], [132, 120], [146, 135], [0, 135]], SD[1]); a.line(0, 103, 60, 101, SD[0]); a.line(60, 101, 104, 107, SD[0]); a.line(104, 107, 132, 119, SD[0]);
  const fo = (f >> 3) % 2; for (let i = 0; i < 5; i++) a.rect(106 + i * 8 + fo * 2, 110 + i * 5 - (i > 2 ? 2 : 0), 6, 1, hex('#ffffff'));
  poly(a, [[40, 124], [110, 126], [140, 135], [30, 135]], SD[2]);
  limb(a, 92, 108, 98, 84, 3, WD[1]); limb(a, 98, 84, 102, 68, 3, WD[1]); a.line(92, 108, 98, 84, WD[0]); a.line(98, 84, 102, 68, WD[0]); for (const y of [76, 88, 98]) a.rect(97 - ((y - 68) >> 3), y, 3, 1, WD[2]);
  for (const [dx, dy, c] of [[-18, 4, 1], [-14, -8, 0], [2, -12, 1], [16, -6, 2], [18, 6, 2], [-8, 10, 2]]) { limb(a, 103, 67, 103 + dx, 67 + dy, 3, G[c]); a.rect(103 + dx - 1, 67 + dy + 2, 2, 4, G[c]); }
  a.rect(102, 68, 3, 3, WD[2]); a.rect(100, 70, 2, 2, hex('#6a4a2a'));
  a.rect(56, 110, 14, 8, WD[1]); a.rect(56, 108, 14, 3, WD[0]); a.rect(67, 110, 3, 8, WD[2]); a.rect(56, 111, 14, 1, hex('#e0a92e')); a.rect(62, 111, 2, 3, hex('#ffe27a')); a.rect(70, 116, 6, 2, SD[2]);
  if ((f >> 3) % 6 === 0) star(a, 64, 106, HLT, hex('#ffe27a'));
  poly(a, [[112, 122], [136, 122], [132, 128], [116, 128]], WD[1]); a.rect(112, 121, 25, 1, WD[0]); a.rect(128, 123, 5, 5, WD[2]); a.line(120, 120, 128, 114, WD[2]);
  birds(a, f, 48, hex('#ffffff'), 3, 2, 120);
  // foreground: dark fronds and rock
  poly(a, [[0, 118], [14, 116], [24, 124], [30, 135], [0, 135]], DK);
  for (const [dx, dy] of [[-40, 10], [-34, 24], [-22, 36], [-46, -2]]) { limb(a, 240, 0, 240 + dx, dy + 8, 4, DK); for (let q = 1; q < 6; q++) a.rect(240 + Math.round(dx * q / 6), Math.round((dy + 8) * q / 6) + 2, 2, 5, DK); }
  a.rect(234, 0, 6, 60, DK);
  return a.px;
}

function station(t) {
  const { a, f } = start(t), P = T('#c8d0e4', '#7e88a8', '#525a7c'), DK = hex('#0c0e1e'), SP = hex('#0c1030'), CY = hex('#7af0ff');
  a.rect(0, 0, W, H, P[1]);
  for (const x of [8, 140, 176, 212]) a.rect(x, 14, 1, 84, P[2]); a.rect(0, 56, 14, 1, P[2]); a.rect(141, 40, 99, 1, P[2]); a.rect(141, 41, 99, 1, P[0]);
  // ceiling with light strips, one of them faulty
  a.rect(0, 0, W, 14, P[2]); a.rect(0, 13, W, 1, DK);
  for (const [x, k] of [[30, 0], [96, 1], [162, 2]]) { const on = k !== 1 || f % 60 > 6 && f % 60 !== 10; a.rect(x, 9, 36, 3, on ? hex('#eaffff') : hex('#6a86a8')); a.rect(x, 12, 36, 1, on ? CY : P[2]); }
  for (let x = 6; x < W; x += 22) a.rect(x, 3, 12, 2, hex('#3e4666'));
  // the long window: stars, a blue world, a far ship going by
  a.rect(20, 24, 114, 62, P[0]); a.rect(22, 26, 110, 58, P[2]); a.rect(24, 28, 106, 54, SP);
  stars(a, [[30, 34], [44, 60], [52, 40], [60, 72], [70, 32], [84, 50], [34, 76], [120, 34], [126, 56], [66, 56], [112, 46]], f, HLT, hex('#7a8cd0'));
  const keep = (x, y) => x >= 24 && x < 130 && y >= 28 && y < 82;
  for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) if (x * x + y * y <= 26 * 26 + 14 && keep(98 + x, 78 + y)) a.put(98 + x, 78 + y, x + y < -22 ? hex('#8ad8ff') : x + y > 16 ? hex('#1c4a9c') : hex('#3a8ae0'));
  for (const [x, y, w, h] of [[84, 62, 10, 4], [88, 66, 12, 5], [104, 70, 8, 6], [96, 58, 5, 2], [110, 64, 4, 3]]) a.rect(x, y, w, h, hex('#5ac88a')); a.rect(90, 70, 6, 1, hex('#2e8a6a')); a.rect(80, 74, 14, 2, hex('#eaffff')); a.rect(102, 60, 9, 1, hex('#eaffff'));
  const shx = 24 + (Math.floor(f / 3) % 130); if (shx < 126) { a.rect(shx, 40, 3, 1, P[0]); a.put(shx - 1, 40, f % 6 < 3 ? FL[1] : FL[2]); }
  a.rect(60, 26, 2, 58, P[2]); a.rect(96, 26, 2, 58, P[2]); a.rect(24, 28, 106, 1, DK);
  for (const [x, y] of [[21, 25], [131, 25], [21, 83], [131, 83], [60, 24], [96, 24]]) a.put(x, y, P[2]);
  a.rect(20, 86, 114, 2, P[2]);
  // the console on the right: a screen of bars, lamps that take turns
  a.rect(146, 62, 60, 36, P[2]); a.rect(146, 62, 60, 2, P[0]); a.rect(200, 64, 6, 34, hex('#3e4666')); poly(a, [[146, 62], [206, 62], [202, 54], [150, 54]], P[0]); a.rect(150, 54, 52, 1, HLT);
  a.rect(152, 44, 34, 12, DK); a.rect(153, 45, 32, 10, hex('#0d2b1c')); a.rect(151, 43, 36, 1, P[0]);
  for (let i = 0; i < 7; i++) { const h = 2 + ((i * 5 + (f >> 2) * 3) % 7); a.rect(155 + i * 4, 54 - h, 3, h, hex('#62f08e')); }
  for (let i = 0; i < 6; i++) a.rect(152 + i * 6, 57, 4, 2, ((f >> 3) + i) % 6 === 0 ? FL[0] : ['#ff6a5a', '#62f08e', '#7af0ff'].map(hex)[i % 3]);
  a.rect(190, 46, 12, 8, DK); a.rect(191, 47, 10, 6, hex('#1c2a5c')); a.rect(192 + ((f >> 3) % 4) * 2, 48, 2, 4, CY);
  for (const [x, y] of [[152, 70], [152, 78], [152, 86]]) { a.rect(x, y, 40, 5, hex('#3e4666')); a.rect(x, y, 40, 1, DK); a.rect(x + 34, y + 2, 3, 1, P[0]); }
  // the door, far right
  a.rect(214, 44, 22, 54, P[2]); a.rect(216, 46, 18, 52, hex('#9aa4c0')); a.rect(225, 46, 1, 52, P[2]); a.rect(216, 46, 18, 1, P[0]); a.rect(216, 60, 18, 3, hex('#ffd23f')); for (let x = 217; x < 234; x += 4) a.rect(x, 60, 2, 3, DK);
  a.rect(222, 38, 6, 3, f % 36 < 24 ? hex('#62f08e') : hex('#1f7a46'));
  // pipes under the ceiling
  a.rect(140, 20, 100, 4, hex('#d89a5a')); a.rect(140, 20, 100, 1, hex('#f4c88a')); a.rect(140, 23, 100, 1, hex('#9a6038')); for (const x of [158, 196, 230]) a.rect(x, 19, 3, 6, P[2]);
  a.rect(140, 28, 100, 2, P[0]); a.rect(140, 30, 100, 1, P[2]);
  // floor: a lit lip, a yellow line, pools of light under the strips, a small cleaning robot
  a.rect(0, 98, W, 37, hex('#464e70')); a.rect(0, 98, W, 2, P[0]); a.rect(0, 100, W, 1, DK); a.rect(0, 106, W, 2, hex('#ffd23f')); a.rect(0, 108, W, 1, hex('#9a7a1c'));
  for (const x of [34, 166]) poly(a, [[x, 112], [x + 40, 112], [x + 52, 124], [x + 6, 124]], hex('#5c6690'));
  for (let x = 20; x < W; x += 44) a.rect(x, 110, 1, 18, hex('#363c5a'));
  const rp = Math.floor(f / 4) % 80, rx = 60 + (rp < 40 ? rp : 80 - rp) * 2;
  a.rect(rx + 3, 122, 12, 1, hex('#363c5a')); a.rect(rx, 116, 12, 6, P[0]); a.rect(rx, 116, 12, 1, HLT); a.rect(rx + 9, 117, 3, 5, P[1]); a.rect(rx + 2, 113, 1, 3, DK); a.put(rx + 2, 112, f % 8 < 4 ? hex('#ff6a5a') : hex('#7a2a1c')); a.rect(rx + 4, 118, 4, 2, DK); a.put(rx + 5, 118, CY); a.put(rx + 7, 118, CY);
  // foreground: a strut across the corner and a rail
  poly(a, [[0, 84], [8, 84], [36, 135], [0, 135]], DK); a.rect(0, 0, 6, 90, DK); a.rect(0, 131, W, 4, DK);
  for (let x = 170; x < W; x += 22) a.rect(x, 120, 2, 12, DK); a.rect(164, 120, 76, 2, DK); a.rect(236, 0, 4, H, DK);
  return a.px;
}

function alienPlanet(t) {
  const { a, f } = start(t), DK = hex('#180a28'), G = T('#f09ad8', '#a84ea0', '#642c78'), TL = T('#8af0e0', '#2ea8a8', '#1c6a7c'), OR = T('#fff0a0', '#ffb040', '#e0602a');
  sky(a, [[20, '#1a3668'], [20, '#28668a'], [22, '#489ca0'], [22, '#86cca8'], [51, '#d4ecb2']]);
  stars(a, [[16, 8], [120, 12], [150, 5], [204, 16], [230, 8], [96, 24], [180, 28]], f, HLT, hex('#8ac0d0'));
  // a ringed world and a small moon
  orbc(a, 56, 36, 17, T('#ffe0d0', '#f0a8a8', '#c07890')); a.rect(42, 30, 26, 2, hex('#f8c8b8')); a.rect(44, 40, 24, 2, hex('#d88c98')); a.rect(40, 35, 33, 1, hex('#ffe0d0'));
  a.rect(28, 41, 14, 1, HLT); a.rect(70, 33, 16, 1, HLT); a.rect(24, 42, 6, 1, HLT); a.rect(84, 32, 6, 1, HLT); a.rect(32, 40, 8, 1, hex('#c8e8c0')); a.rect(72, 34, 10, 1, hex('#c8e8c0'));
  orbc(a, 206, 40, 5, T('#f4ffe0', '#c4e4b8', '#98c0a0'));
  const mp = f % 84; if (mp < 8) { const mx = 150 - mp * 5, my = 6 + mp * 3; a.line(mx, my, mx + 9, my - 5, hex('#86cca8')); a.rect(mx, my, 2, 1, HLT); }
  // far needles of rock, pale
  for (const [x, h, w] of [[100, 44, 8], [118, 30, 6], [140, 52, 10], [22, 28, 8], [228, 36, 8], [164, 24, 6]]) { poly(a, [[x - w, 98], [x + w, 98], [x + 1, 98 - h], [x - 1, 98 - h]], hex('#9cccaa')); poly(a, [[x + 1, 98], [x + w, 98], [x + 1, 98 - h]], hex('#84b89e')); }
  land(a, prof(90, 4, 2.4, 6, 0.03), hex('#c480b4'), hex('#dc9cc8'));
  land(a, prof(100, 4, 0.8, 5, 0.035), G[1], G[0]); a.rect(0, 118, W, 17, G[2]); land(a, prof(118, 2, 3, 9, 0.05), G[1], null, 122);
  for (const [x, y, rx] of [[70, 110, 14], [126, 116, 9], [30, 122, 8]]) { ell(a, x, y, rx, 2, G[2]); a.rect(x - rx + 2, y - 3, rx * 2 - 4, 1, G[0]); a.rect(x - rx + 3, y + 1, rx * 2 - 6, 1, hex('#4a2060')); }
  // the grove on the right: a capped tree and bulb plants whose lights pulse
  poly(a, [[196, 106], [222, 114], [190, 114], [180, 106]], G[2]);
  poly(a, [[184, 106], [194, 106], [192, 80], [194, 60], [188, 60], [186, 80]], TL[1]); a.line(184, 106, 186, 80, TL[0]); a.line(186, 80, 188, 60, TL[0]); a.rect(192, 70, 2, 30, TL[2]);
  ell(a, 191, 54, 24, 9, TL[1]); ell(a, 188, 51, 20, 5, TL[0]); a.rect(170, 59, 44, 3, TL[2]); for (let x = 172; x < 212; x += 6) a.rect(x, 62, 2, 3, TL[2]);
  for (const [x, y] of [[178, 52], [190, 48], [202, 53], [196, 56], [184, 57]]) a.rect(x, y, 3, 2, HLT);
  for (const [x, base, h, lean, k] of [[160, 108, 26, -4, 0], [214, 110, 34, 5, 2], [146, 112, 14, -2, 1], [228, 112, 18, 3, 3]]) {
    const on = ((f >> 3) + k) % 4, c = on === 0 ? [HLT, OR[0], OR[1]] : on === 2 ? [OR[1], OR[2], hex('#a03a2a')] : OR;
    limb(a, x, base, x + lean, base - h, 2, TL[1]); a.line(x, base, x + lean, base - h, TL[0]); a.rect(x - 3, base - 2, 3, 1, TL[1]); a.rect(x + 2, base - 4, 3, 1, TL[2]);
    const r = h > 20 ? 5 : 3; orbc(a, x + lean + (lean > 0 ? 2 : -1), base - h - r + 1, r, c); if (on === 0) star(a, x + lean - 2, base - h - r - 2, HLT, OR[0]);
  }
  for (let i = 0; i < 9; i++) { const p = ((f >> 2) + i * 5) % 22, x = 150 + Math.floor(hash(i, 6) * 80) + [0, 1, 0, -1][p % 4]; if (p < 16) a.put(x, 84 - p * 3, p < 8 ? OR[0] : TL[0]); }
  // wavering grass
  for (const [x, y, k] of [[96, 104, 0], [102, 105, 1], [110, 104, 2], [44, 106, 1], [50, 107, 0]]) { const s = ((f >> 3) + k) % 2; a.rect(x, y - 4, 1, 4, TL[1]); a.rect(x + (s ? 1 : -1), y - 7, 1, 3, TL[0]); }
  // foreground: dark rock and curled stalks
  poly(a, [[0, 110], [18, 108], [34, 118], [44, 135], [0, 135]], DK); poly(a, [[190, 135], [204, 126], [226, 124], [240, 128], [240, 135]], DK); a.rect(0, 131, W, 4, DK);
  a.line(1, 109, 18, 107, hex('#6a3a80')); a.line(205, 125, 226, 123, hex('#6a3a80'));
  for (const [x, h] of [[10, 28], [22, 18]]) { limb(a, x, 110, x + 2, 110 - h, 2, DK); a.rect(x + 2, 110 - h - 2, 5, 2, DK); a.rect(x + 6, 110 - h, 2, 4, DK); a.rect(x + 4, 110 - h + 3, 2, 2, DK); }
  return a.px;
}

// a canyon run of our own: plank and stone ledges, a rope-rail lift, feathers to collect, a bell arch
function platformer(t) {
  const { a, f } = start(t), DK = hex('#1a2038'), DK2 = hex('#2c3a52');
  const S = T('#d6d8e4', '#9498b4', '#5e6088'), WD = T('#f0c078', '#b87a42', '#744a30'), G = T('#b8ee70', '#5cba4c', '#2f7e48');
  const C = T('#f4bc84', '#d48c5c', '#a4604c'), M2 = T('#f6d4ac', '#e6b490', '#cc9880'), WT = T('#e2fcff', '#3cb8cc', '#2088ac'), ROPE = hex('#5a3828');
  sky(a, [[26, '#48a8e8'], [24, '#70c0f0'], [22, '#a0d8f4'], [63, '#d4ecf0']]);
  cloud(a, drift(50, f, 7), 20, 34, hex('#ffffff'), hex('#cfe6fa'), 0); cloud(a, drift(170, f, 7), 34, 26, hex('#ffffff'), hex('#cfe6fa'), 2); cloud(a, drift(262, f, 11), 14, 22, hex('#ffffff'), hex('#cfe6fa'), 1);
  // far cliffs: pale flat-topped mesas
  const mesa = (pts, c, lit) => { poly(a, pts, c); if (lit) for (let i = 0; i + 1 < pts.length - 2; i++) if (pts[i][1] === pts[i + 1][1]) a.rect(pts[i][0], pts[i][1], pts[i + 1][0] - pts[i][0] + 1, 1, lit); };
  mesa([[28, 120], [34, 66], [40, 62], [74, 62], [78, 70], [92, 72], [98, 120]], hex('#e4d0cc'));
  mesa([[84, 120], [90, 80], [96, 76], [128, 76], [132, 84], [150, 86], [154, 120]], hex('#ead8d0'));
  mesa([[140, 120], [146, 58], [150, 54], [178, 54], [182, 62], [204, 64], [208, 120]], hex('#e4d0cc'));
  for (const [x, y, w] of [[42, 74, 20], [150, 68, 18], [100, 90, 16], [160, 84, 26], [50, 92, 30]]) a.rect(x, y, w, 1, hex('#d8c0c0'));
  birds(a, f, 30, hex('#3a5a8a'), 2, 2, 90);
  // middle cliffs: a mesa with a waterfall, and the canyon walls left and right
  mesa([[112, 121], [118, 70], [124, 66], [196, 66], [200, 121]], M2[1], M2[0]);
  a.rect(184, 67, 14, 54, M2[2]); for (const [x, y, w] of [[126, 78, 22], [140, 92, 30], [122, 106, 18], [160, 100, 12]]) a.rect(x, y, w, 1, M2[2]);
  a.rect(173, 64, 12, 2, WT[1]); a.rect(173, 64, 12, 1, WT[0]);
  a.rect(174, 66, 8, 56, hex('#8adcec')); a.rect(174, 66, 2, 56, hex('#ffffff')); a.rect(180, 66, 2, 56, WT[1]);
  for (let y = 67 + ((f >> 1) % 6); y < 120; y += 6) { a.rect(177, y, 1, 3, hex('#ffffff')); a.rect(179, y + 3, 1, 2, WT[0]); }
  mesa([[0, 121], [0, 44], [16, 44], [22, 56], [36, 58], [42, 74], [52, 78], [58, 121]], C[1], C[0]);
  a.rect(0, 45, 2, 76, C[0]); for (const [x, y, w] of [[4, 62, 14], [10, 76, 24], [2, 90, 18], [30, 96, 20]]) a.rect(x, y, w, 1, C[2]);
  mesa([[240, 121], [240, 30], [222, 30], [216, 42], [204, 44], [198, 58], [194, 121]], C[1], C[0]);
  poly(a, [[240, 121], [240, 31], [232, 31], [228, 46], [226, 121]], C[2]);
  for (const [x, y, w] of [[206, 54, 16], [200, 84, 22], [210, 102, 14]]) a.rect(x, y, w, 1, C[2]);
  // the river, with foam where the fall lands
  water(a, 0, 121, W, 14, WT, f, 3, 3); a.rect(0, 121, W, 1, WT[0]);
  const fm = (f >> 2) % 3; a.rect(170 - fm, 119, 16 + fm * 2, 2, hex('#ffffff')); a.rect(168 + fm * 2, 121, 5, 1, hex('#ffffff')); a.rect(183 - fm, 122, 6, 1, hex('#ffffff'));
  // a ledge: planks or moss on stone, light top band, shadowed underside; floating ones taper below
  const ledge = (x, y, w, h, top, float) => {
    for (let j = 0; j < h; j++) { const q = float ? Math.max(0, j - (h - 4)) * 3 + (j > 1 ? 1 : 0) : 0, ww = w - q * 2; if (ww < 2) break; a.rect(x + q, y + 3 + j, ww, 1, float && j >= h - 2 ? S[2] : S[1]); a.put(x + q, y + 3 + j, S[0]); a.rect(x + q + ww - 3, y + 3 + j, 3, 1, S[2]); }
    a.rect(x + 1, y + 3, w - 2, 1, S[2]);
    a.rect(x + 5, y + 7, 7, 1, S[2]); a.rect(x + 11, y + 5, 1, 2, S[2]); a.rect(x + w - 15, y + 6, 6, 1, S[0]); if (h > 12) { a.rect(x + 8, y + 14, 10, 1, S[2]); a.rect(x + 17, y + 14, 1, 4, S[2]); a.rect(x + w - 18, y + 20, 8, 1, S[2]); a.rect(x + 3, y + 24, 6, 1, S[0]); }
    if (top === 'wood') { a.rect(x - 1, y, w + 2, 3, WD[1]); a.rect(x - 1, y, w + 2, 1, WD[0]); a.rect(x - 1, y + 2, w + 2, 1, WD[2]); for (let i = x + 6; i < x + w; i += 8) a.rect(i, y, 1, 3, WD[2]); a.rect(x + w - 1, y + 1, 2, 2, WD[2]); }
    else { a.rect(x - 1, y, w + 2, 3, G[1]); a.rect(x - 1, y, w + 2, 1, G[0]); a.rect(x + w - 3, y + 1, 4, 2, G[2]); for (let i = x + 1; i < x + w - 1; i += 5) a.rect(i, y + 3, 2, 1 + (i % 3), G[1]); a.rect(x + 2, y + 3, 1, 6, G[2]); a.rect(x + w - 7, y + 3, 1, 5, G[2]); }
  };
  ledge(0, 104, 54, 40, 'moss'); ledge(198, 66, 42, 80, 'moss');
  ledge(64, 88, 36, 10, 'wood', 1); ledge(136, 78, 34, 11, 'moss', 1); ledge(100, 108, 28, 7, 'wood', 1);
  // wooden spikes on the low slab
  for (let x = 103; x < 124; x += 5) { poly(a, [[x, 107], [x + 2, 100], [x + 4, 107]], WD[1]); a.line(x, 107, x + 2, 100, WD[0]); a.line(x + 3, 103, x + 4, 107, WD[2]); a.put(x + 2, 100, HLT); }
  // a rope ladder under the plank ledge
  a.rect(59, 86, 1, 22, ROPE); a.rect(64, 86, 1, 22, ROPE); for (let y = 89; y < 108; y += 4) a.rect(60, y, 4, 1, WD[0]); a.rect(58, 86, 8, 2, WD[2]);
  // the lift: a plank hung from a pulley that shifts along a rope rail in held steps
  a.rect(96, 66, 2, 22, WD[1]); a.rect(96, 66, 1, 22, WD[0]); a.rect(95, 65, 4, 2, WD[2]); a.rect(138, 56, 2, 22, WD[1]); a.rect(138, 56, 1, 22, WD[0]); a.rect(137, 55, 4, 2, WD[2]);
  a.line(97, 66, 138, 56, ROPE);
  const st = [0, 1, 2, 3, 3, 2, 1, 0][Math.floor(f / 5) % 8], cx = 107 + st * 7, ry = 66 - Math.round(((cx - 97) * 10) / 41);
  a.rect(cx - 1, ry - 1, 3, 3, S[2]); a.put(cx, ry, S[0]); a.line(cx, ry + 2, cx - 7, ry + 11, ROPE); a.line(cx, ry + 2, cx + 7, ry + 11, ROPE);
  a.rect(cx - 9, ry + 11, 19, 3, WD[1]); a.rect(cx - 9, ry + 11, 19, 1, WD[0]); a.rect(cx - 9, ry + 13, 19, 1, WD[2]); a.rect(cx - 3, ry + 11, 1, 3, WD[2]); a.rect(cx + 4, ry + 11, 1, 3, WD[2]);
  // a rope bridge to the goal ledge; it sags one pixel more now and then
  const sag = (f >> 3) % 4 === 1 ? 4 : 3;
  for (let i = 0; i <= 29; i++) { const x = 170 + i, y = 78 - Math.round((i * 12) / 29) + Math.round(sag * Math.sin((Math.PI * i) / 29)); a.rect(x, y, 1, 2, i % 3 === 2 ? WD[2] : WD[1]); if (i % 3 !== 2) a.put(x, y, WD[0]); a.put(x, y - 6, ROPE); if (i % 6 === 3) a.rect(x, y - 5, 1, 5, ROPE); }
  a.rect(169, 70, 2, 8, WD[1]); a.rect(169, 70, 1, 8, WD[0]); a.rect(199, 58, 2, 8, WD[1]); a.rect(199, 58, 1, 8, WD[0]);
  // the goal: a stone arch with a bell that swings
  a.rect(211, 42, 6, 24, S[1]); a.rect(211, 42, 1, 24, S[0]); a.rect(215, 42, 2, 24, S[2]); a.rect(229, 42, 6, 24, S[1]); a.rect(229, 42, 1, 24, S[0]); a.rect(233, 42, 2, 24, S[2]);
  a.rect(209, 36, 28, 7, S[1]); a.rect(211, 34, 24, 2, S[1]); a.rect(211, 34, 24, 1, S[0]); a.rect(209, 36, 2, 1, S[0]); a.rect(209, 36, 1, 7, S[0]); a.rect(235, 37, 2, 6, S[2]); a.rect(217, 42, 12, 1, S[2]);
  a.rect(217, 43, 1, 2, S[1]); a.rect(228, 43, 1, 2, S[2]); a.rect(221, 35, 4, 5, S[0]); a.rect(224, 36, 1, 4, S[2]); a.rect(210, 62, 8, 4, S[1]); a.rect(210, 62, 8, 1, S[0]); a.rect(228, 62, 8, 4, S[1]); a.rect(228, 62, 8, 1, S[0]); a.rect(234, 63, 2, 3, S[2]);
  a.rect(212, 50, 3, 1, S[2]); a.rect(230, 54, 3, 1, S[2]); a.rect(209, 35, 3, 2, G[1]); a.rect(209, 37, 1, 3, G[1]); a.rect(231, 33, 5, 2, G[1]); a.rect(231, 33, 5, 1, G[0]);
  const sw = [0, 1, 0, -1][(f >> 2) % 4], bx = 223 + sw;
  a.rect(222, 43, 2, 2, ROPE); a.rect(bx - 2, 46, 5, 4, hex('#e0a92e')); a.rect(bx - 1, 45, 3, 1, hex('#e0a92e')); a.rect(bx - 3, 50, 7, 1, hex('#e0a92e')); a.rect(bx - 2, 46, 1, 4, hex('#ffe27a')); a.put(bx - 1, 45, hex('#ffe27a')); a.rect(bx + 2, 46, 1, 4, hex('#9a6a14')); a.put(bx - sw, 51, hex('#9a6a14')); a.put(bx - 3, 50, hex('#ffe27a'));
  if (sw) { a.put(bx + sw * 5, 46, HLT); a.put(bx + sw * 6, 44, HLT); a.put(bx + sw * 6, 48, HLT); }
  // a beetle on patrol: round shell, two legs that swap
  const bs = Math.floor(f / 3) % 20, bp = bs < 10 ? bs : 19 - bs, dir = bs < 10 ? 1 : -1, ex = 142 + bp * 2, BE = T('#c4b0ff', '#7e5ee4', '#4a3498');
  orbc(a, ex, 73, 4, BE); a.rect(ex - 4, 76, 9, 2, BE[2]); a.rect(ex, 69, 1, 7, BE[2]); a.put(ex - 2, 71, HLT);
  a.rect(ex + dir * 4, 74, 2, 3, DK); a.put(ex + dir * 5, 74, HLT); a.put(ex + dir * 5, 72, DK); a.put(ex + dir * 6, 71, DK);
  const lg = bs % 2; a.put(ex - 3 + lg, 78, DK); a.put(ex + lg, 78, DK); a.put(ex + 3 - lg, 78, DK);
  // feathers to collect: each bobs on its own beat, with a glint
  const FE = T('#ffffff', '#fff08a', '#ff9e4a');
  [[26, 92], [80, 74], [114, 94], [154, 60], [186, 52]].forEach(([x, y0], k) => { const y = y0 + [0, -1, -2, -1][((f >> 2) + k) % 4];
    for (const [dx, dy, w] of [[1, -4, 2], [0, -3, 3], [-1, -2, 4], [-1, -1, 3], [-2, 0, 4], [-2, 1, 3], [-2, 2, 2]]) a.rect(x + dx, y + dy, w, 1, FE[1]);
    a.put(x + 1, y - 4, FE[0]); a.put(x, y - 3, FE[0]); a.put(x - 1, y - 2, FE[0]); a.put(x - 1, y - 1, FE[0]); a.put(x + 2, y - 2, FE[2]); a.put(x + 1, y, FE[2]); a.put(x, y + 1, FE[2]); a.put(x - 1, y + 2, FE[2]); a.put(x - 3, y + 3, FE[2]); a.put(x - 4, y + 4, FE[2]);
    if (((f >> 2) + k * 2) % 6 === 0) star(a, x + 4, y - 5, hex('#ffffff'), FE[1]); });
  // a way-marker and ferns on the start ledge
  a.rect(12, 94, 2, 10, WD[2]); a.rect(8, 93, 11, 4, WD[1]); a.rect(8, 93, 11, 1, WD[0]); a.rect(19, 94, 1, 2, WD[1]); a.rect(20, 95, 1, 1, WD[1]); a.rect(10, 95, 5, 1, WD[2]);
  for (const x of [36, 44]) { a.rect(x, 100, 1, 4, G[2]); a.rect(x - 2, 101, 2, 1, G[1]); a.rect(x + 1, 100, 2, 1, G[0]); a.put(x - 3, 102, G[1]); a.put(x + 3, 101, G[0]); }
  // foreground: dark rock and leaves in the corners
  poly(a, [[0, 118], [14, 116], [26, 122], [34, 135], [0, 135]], DK); a.line(0, 118, 14, 116, DK2); a.line(14, 116, 26, 122, DK2);
  poly(a, [[240, 112], [228, 112], [218, 120], [208, 135], [240, 135]], DK); a.line(228, 112, 239, 112, DK2); a.line(218, 120, 228, 112, DK2);
  const leaf = (x, y, len, lean) => { poly(a, [[x, y], [x + 3 + lean, y + (len >> 1)], [x + lean * 2, y + len], [x - 3 + lean, y + (len >> 1)]], DK); a.put(x + lean - 1, y + (len >> 1) - 1, DK2); };
  for (const [x, y, w] of [[0, 0, 34], [0, 3, 24], [0, 6, 12]]) a.rect(x, y, w, 3, DK);
  for (const [x, y, len, lean] of [[4, 7, 14, 1], [13, 5, 11, 0], [21, 4, 12, 1], [29, 2, 8, 1], [36, 0, 6, 1]]) leaf(x, y, len, lean);
  for (const [x, y, w] of [[212, 0, 28], [224, 3, 16]]) a.rect(x, y, w, 3, DK);
  for (const [x, y, len, lean] of [[214, 1, 8, -1], [222, 3, 11, -1], [231, 5, 12, 0], [238, 4, 14, -1]]) leaf(x, y, len, lean);
  return a.px;
}

// ---------- streets and places ----------
// a far skyline of plain blocks; `win` dots a few windows
function skyline(a, base, c, seed, lo, hi, win, x0 = 0, x1 = W) {
  for (let x = x0, i = 0; x < x1; i++) {
    const w = 8 + Math.floor(hash(i, seed) * 14), h = lo + Math.floor(hash(i, seed + 7) * (hi - lo)), ww = Math.min(w, x1 - x);
    a.rect(x, base - h, ww, h, c); if (hash(i, seed + 2) > 0.6 && ww > 7) a.rect(x + 2, base - h - 3, ww - 5, 3, c);
    if (win) for (let wy = base - h + 3; wy < base - 3; wy += 5) for (let wx = x + 2; wx < x + ww - 2; wx += 4) if (hash(wx, wy + seed) > 0.66) a.rect(wx, wy, 2, 2, win);
    x += w;
  }
}
// a building front: lit left edge, dark right edge, a cornice, rows of plain windows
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

function cityDay(t) {
  const { a, f } = start(t), DK = hex('#161a2c'), RDW = hex('#4c5068'), BR = T('#e89a7a', '#c4604a', '#8a3a3c'), CR = T('#fff4d8', '#ecd8b0', '#b89a78'), TL = T('#8adcd0', '#3a9a9c', '#226a78'), G = T('#a4e06a', '#58b04a', '#2e7444');
  sky(a, [[26, '#4aa4ec'], [24, '#6ebcf2'], [22, '#9ad2f6'], [63, '#c8e8fa']]);
  cloud(a, drift(100, f, 9), 26, 36, hex('#ffffff'), hex('#d4e8f8'), 0); cloud(a, drift(230, f, 9), 44, 24, hex('#ffffff'), hex('#d4e8f8'), 1);
  skyline(a, 100, hex('#b4d4ee'), 3, 26, 52); skyline(a, 100, hex('#98c0e4'), 8, 14, 34, hex('#c8e8fa'));
  // pavement and road
  a.rect(0, 100, W, 10, hex('#c8ccd8')); a.rect(0, 100, W, 1, hex('#e8ecf4')); a.rect(0, 109, W, 2, hex('#8a90a8')); a.rect(0, 111, W, 24, RDW);
  for (let x = 6; x < W; x += 30) a.rect(x, 121, 16, 2, hex('#e8ecf4')); for (let x = 20; x < W; x += 26) a.rect(x, 101, 1, 8, hex('#a8aec0'));
  // left block: a brick corner with a cafe, then a cream shop
  poly(a, [[64, 100], [100, 100], [112, 109], [76, 109]], hex('#a8aec0'));
  bldg(a, 10, 100, 54, 80, BR, { shop: 24, cols: 4 }); bricks(a, 12, 24, 48, 52, BR[2], BR[0], 2, 8, 4, 0.1);
  a.rect(14, 80, 46, 20, hex('#3a2a3a')); a.rect(16, 84, 18, 12, hex('#bfe4fa')); a.rect(16, 84, 18, 2, hex('#8ec8f2')); a.rect(25, 84, 1, 12, BR[2]); a.rect(40, 82, 12, 18, hex('#6a3a2a')); a.rect(42, 84, 8, 8, hex('#bfe4fa')); a.put(50, 92, HLT);
  awning(a, 12, 74, 50, hex('#e8484e'), hex('#fff4d8'), hex('#2a1c2a'));
  a.rect(6, 94, 7, 1, HLT); a.rect(9, 95, 1, 5, DK); a.rect(3, 97, 3, 1, BR[2]); a.rect(4, 98, 1, 2, DK);
  bldg(a, 64, 100, 36, 56, CR, { shop: 22, cols: 2 }); a.rect(68, 82, 28, 18, hex('#27508c')); a.rect(70, 84, 12, 12, hex('#bfe4fa')); a.rect(86, 84, 8, 16, hex('#3e7ec8')); a.rect(68, 80, 28, 3, hex('#3e7ec8')); a.rect(68, 80, 28, 1, hex('#8ac4f0'));
  for (const [x, w] of [[72, 4], [78, 2], [82, 6]]) a.rect(x, 81, w, 1, HLT);
  // right block: a teal front with a yellow awning
  poly(a, [[236, 100], [240, 100], [240, 109], [240, 109]], hex('#a8aec0'));
  bldg(a, 172, 100, 62, 72, TL, { shop: 22, cols: 4 }); a.rect(176, 82, 54, 18, hex('#1c4454')); a.rect(178, 85, 22, 11, hex('#bfe4fa')); a.rect(178, 85, 22, 2, hex('#8ec8f2')); a.rect(206, 83, 10, 17, hex('#6a3a2a')); a.rect(220, 85, 8, 11, hex('#bfe4fa'));
  awning(a, 174, 76, 58, hex('#ffd23f'), hex('#fff4d8'), hex('#143040'));
  for (const [x, c] of [[180, '#e8484e'], [185, '#ffd23f'], [190, '#58b04a'], [195, '#e8484e']]) a.rect(x, 92, 3, 3, hex(c));
  // between them: a low wall, a tree, a traffic light that changes
  a.rect(100, 90, 72, 10, hex('#d8c8b0')); a.rect(100, 90, 72, 1, HLT); a.rect(100, 98, 72, 2, hex('#a89880')); for (let x = 106; x < 170; x += 12) a.rect(x, 92, 1, 6, hex('#a89880'));
  poly(a, [[136, 100], [154, 109], [142, 109], [130, 100]], hex('#a8aec0')); tree(a, 132, 100, 11, G, hex('#6a4430'), 12);
  const tl = Math.floor(f / 24) % 3; a.rect(158, 70, 2, 30, DK); a.rect(155, 58, 8, 14, DK); a.rect(158, 60, 2, 2, tl === 2 ? hex('#ff5d4a') : hex('#5a1c1c')); a.rect(158, 64, 2, 2, tl === 1 ? hex('#ffd23f') : hex('#5a4a1c')); a.rect(158, 68, 2, 2, tl === 0 ? hex('#62f08e') : hex('#1c4a2a'));
  // a car goes by; a pigeon pecks
  const cp = f % 120; if (cp < 90) car(a, -30 + cp * 3, 120, T('#ffe27a', '#f0b030', '#a87020'), 1);
  const pk = (f >> 2) % 6 === 0 ? 1 : 0; a.rect(114, 106, 4, 2, hex('#6a7088')); a.rect(117, 104 + pk, 2, 2, hex('#6a7088')); a.put(119, 105 + pk, hex('#ffb02e')); a.put(114, 108, hex('#e8484e'));
  birds(a, f, 34, hex('#3a5a8a'), 2, 3, 150);
  // foreground: kerb in shadow, a lamp post, a hydrant
  a.rect(0, 130, W, 5, DK); a.rect(224, 20, 3, 112, DK); a.rect(206, 20, 20, 2, DK); a.rect(204, 22, 8, 3, DK); a.rect(221, 126, 9, 4, DK);
  a.rect(22, 120, 6, 10, DK); a.rect(20, 123, 10, 2, DK); a.rect(23, 118, 4, 2, DK);
  return a.px;
}

function neonNight(t) {
  const { a, f } = start(t), DK = hex('#07050f'), B = T('#3c3670', '#211c48', '#14102e'), PK = hex('#ff4da6'), CY = hex('#3ae8f0'), YL = hex('#ffe066'), RD = hex('#1b1740');
  sky(a, [[28, '#130b2e'], [26, '#221348'], [24, '#381b60'], [57, '#552676']]);
  stars(a, [[30, 8], [90, 14], [120, 6], [150, 20], [110, 28]], f, hex('#c8b8f0'));
  skyline(a, 100, hex('#4c3c88'), 5, 40, 74, hex('#8a7cc4')); skyline(a, 100, hex('#2e2462'), 11, 20, 44, hex('#6a5aa8'));
  // wet road with a kerb
  a.rect(0, 100, W, 8, hex('#3a3468')); a.rect(0, 100, W, 1, hex('#5a5290')); a.rect(0, 108, W, 27, RD); a.rect(0, 108, W, 1, DK);
  // left: a tall block with a standing sign and a lit shop
  bldg(a, 0, 100, 70, 96, B, { shop: 24, cols: 5, win: hex('#161230'), lit: (r, c) => (r * 3 + c * 5) % 7 === 0, litC: hex('#ffd890') });
  a.rect(6, 78, 58, 22, DK); a.rect(8, 82, 30, 14, hex('#ffd890')); a.rect(8, 82, 30, 3, hex('#ffb060')); a.rect(18, 82, 1, 14, DK); a.rect(28, 82, 1, 14, DK); a.rect(44, 82, 12, 18, hex('#5a2a4a')); a.rect(46, 84, 8, 8, hex('#ffb060'));
  for (const [x, h] of [[10, 5], [14, 7], [22, 4], [31, 6]]) a.rect(x, 96 - h, 3, h, hex('#8a4a30'));
  const on1 = f % 40 < 34 && f % 40 !== 2;
  a.rect(56, 22, 12, 50, DK); a.rect(57, 23, 10, 48, hex('#3a1440')); if (on1) { a.rect(58, 24, 8, 1, PK); a.rect(58, 69, 8, 1, PK); a.rect(58, 24, 1, 46, PK); a.rect(65, 24, 1, 46, PK); for (const [y, w, x] of [[29, 4, 60], [33, 2, 61], [38, 4, 60], [42, 4, 60], [47, 2, 60], [51, 4, 60], [56, 2, 62], [60, 4, 60], [64, 4, 60]]) a.rect(x, y, w, 2, HLT); }
  a.rect(6, 74, 58, 3, hex('#7a2a6a')); a.rect(6, 74, 58, 1, PK);
  // right: lower fronts, a bowl sign with steam, a row of chasing lamps
  bldg(a, 150, 100, 50, 70, B, { shop: 22, cols: 4, win: hex('#161230'), lit: (r, c) => (r + c * 2) % 5 === 1, litC: hex('#8adcf0') });
  bldg(a, 200, 100, 40, 84, T('#443a78', '#28204e', '#171232'), { shop: 22, cols: 3, win: hex('#161230'), lit: (r, c) => (r * 2 + c) % 6 === 2, litC: hex('#ffd890') });
  a.rect(154, 80, 42, 20, DK); a.rect(156, 84, 24, 12, hex('#8adcf0')); a.rect(156, 84, 24, 3, hex('#4ab0d8')); a.rect(184, 82, 10, 18, hex('#2a3a6a')); a.rect(204, 80, 32, 20, DK); a.rect(206, 84, 28, 12, hex('#ffd890')); a.rect(206, 84, 28, 3, hex('#ffb060')); a.rect(219, 84, 2, 12, DK);
  a.rect(160, 54, 30, 20, DK); a.rect(161, 55, 28, 18, hex('#0c2a3a'));
  const on2 = f % 56 > 4; if (on2) { a.rect(167, 64, 16, 1, CY); a.rect(168, 65, 14, 3, CY); a.rect(170, 68, 10, 1, CY); a.rect(172, 69, 6, 1, CY); a.rect(178, 60, 8, 1, YL); a.rect(179, 61, 1, 3, YL); const sp = (f >> 3) % 2; for (const x of [170, 174]) { a.rect(x + sp, 59, 1, 3, HLT); a.rect(x + 1 - sp, 57, 1, 2, HLT); } }
  for (let i = 0; i < 10; i++) a.rect(204 + i * 3, 76, 2, 2, ((f >> 2) + i) % 5 === 0 ? HLT : ((f >> 2) + i) % 5 === 1 ? YL : hex('#7a5a2a'));
  a.rect(150, 76, 50, 2, hex('#1c6a7c')); a.rect(150, 76, 50, 1, CY);
  // the gap between: far towers, a hanging arrow sign, wires
  const ar = (f >> 2) % 4; a.rect(96, 50, 30, 12, DK); for (let i = 0; i < 3; i++) { const c = i === ar ? HLT : i < ar || ar === 3 ? PK : hex('#5a1c4a'); poly(a, [[100 + i * 8, 52], [104 + i * 8, 56], [100 + i * 8, 60]], c); }
  a.rect(110, 40, 1, 10, DK); a.line(70, 36, 150, 44, DK);
  for (const [x, c] of [[84, YL], [104, PK], [124, CY], [140, YL]]) { const y = 36 + Math.round((x - 70) / 10) + 2; a.rect(x, y, 1, 3, DK); a.rect(x - 1, y + 3, 3, 4, ((f >> 3) + x) % 6 ? c : hex('#4a3a6a')); }
  // reflections in the wet road, stepping; a car's tail lamps pass; steam from a grate
  for (const [x, w, c, k] of [[8, 30, '#ffb060', 0], [58, 8, '#ff4da6', 1], [96, 26, '#ff4da6', 2], [156, 24, '#3ae8f0', 0], [206, 28, '#ffb060', 1]]) for (let r = 0; r < 5; r++) { const sx = x + ((((f >> 3) + r + k) % 3) - 1) * 2 + r; a.rect(sx, 111 + r * 4, Math.max(3, w - r * 5), 1, hex(c)); }
  a.rect(0, 120, W, 1, RD);
  const cp = f % 144; if (cp < 80) { const cx = 250 - cp * 4; a.rect(cx, 113, 20, 6, DK); a.rect(cx + 4, 109, 11, 4, DK); a.rect(cx + 19, 114, 1, 2, hex('#ff3a4a')); a.rect(cx, 114, 1, 2, YL); a.rect(cx + 22, 115, 8, 1, hex('#a81e44')); a.rect(cx + 2, 121, 16, 1, hex('#ff3a4a')); }
  const st = (f >> 3) % 4; a.rect(128, 104, 10, 2, DK); for (let q = 0; q < 4; q++) a.rect(130 + ((q + st) % 2) * 2, 100 - q * 5 - st, 3 + (q > 1 ? 1 : 0), 2, q > 1 ? hex('#4c3c88') : hex('#8a7cc4'));
  // foreground: a pole, its wires and a railing
  a.rect(0, 130, W, 5, DK); a.rect(0, 0, 4, H, DK); a.rect(0, 12, 12, 2, DK); a.rect(4, 16, 6, 8, DK); a.line(4, 13, 240, 2, DK); a.line(4, 16, 240, 9, DK);
  for (let x = 168; x < W; x += 12) a.rect(x, 118, 2, 14, DK); a.rect(164, 118, 76, 2, DK); a.rect(164, 124, 76, 1, DK);
  return a.px;
}

function suburb(t) {
  const { a, f } = start(t), DK = hex('#1c2a30'), G = T('#b4e87a', '#6cbc56', '#3a8248'), WH = T('#ffffff', '#f0e8dc', '#c4b4a8'), TR = hex('#6a4430'), LV = hex('#c8c0e4');
  sky(a, [[24, '#ffb088'], [22, '#ffc89c'], [22, '#ffdfb8'], [67, '#fff1d8']]);
  disc(a, 40, 50, 12, hex('#fff8e0')); cloud(a, drift(140, f, 10), 24, 34, hex('#fff8ec'), hex('#ffd8c0'), 2); cloud(a, drift(270, f, 10), 40, 24, hex('#fff8ec'), hex('#ffd8c0'), 0);
  land(a, prof(72, 6, 2.2, 6, 0.03), LV, hex('#d8d2ee'));                    // far hills, pale
  for (const [x, r] of [[8, 9], [30, 12], [100, 10], [118, 8], [196, 11], [230, 10]]) { disc(a, x, 80, r, hex('#a8c4a8')); a.rect(x - 1, 84, 2, 10, hex('#a8c4a8')); }
  // lawn, pavement, road
  a.rect(0, 90, W, 20, G[1]); a.rect(0, 90, W, 1, G[0]); a.rect(0, 108, W, 6, hex('#e0d8cc')); a.rect(0, 108, W, 1, HLT); a.rect(0, 114, W, 21, hex('#6a6878')); a.rect(0, 114, W, 1, hex('#4a4858'));
  for (let x = 14; x < W; x += 34) a.rect(x, 123, 18, 1, hex('#e0d8cc')); for (let x = 12; x < W; x += 30) a.rect(x, 109, 1, 5, hex('#b8ac9c'));
  // the first house with a garage and a car in the drive
  poly(a, [[104, 108], [126, 108], [124, 96], [108, 96]], hex('#d8d0c4'));
  poly(a, [[98, 94], [114, 100], [58, 100], [42, 94]], G[2]);
  house(a, 42, 94, 40, 18, T('#fff4d8', '#f0dcb4', '#bca07c'), T('#8ac4f0', '#3e7ec8', '#27508c'), { chim: 1, door: 6, wx: 24, rh: 12 });
  a.rect(56, 82, 6, 6, IRON); a.rect(57, 83, 4, 4, hex('#bfe4fa')); a.rect(59, 83, 1, 4, IRON);
  a.rect(82, 80, 24, 14, hex('#f0dcb4')); a.rect(82, 78, 26, 3, hex('#3e7ec8')); a.rect(82, 78, 26, 1, hex('#8ac4f0')); a.rect(85, 83, 18, 11, WH[2]); for (const y of [85, 88, 91]) a.rect(85, y, 18, 1, hex('#9a8c80')); a.rect(104, 81, 2, 13, hex('#bca07c'));
  car(a, 104, 106, T('#ff9a8a', '#e05a4a', '#a0303a'), -1);
  // the second house, a picket fence, a mailbox
  poly(a, [[222, 96], [236, 102], [186, 102], [172, 96]], G[2]);
  house(a, 172, 96, 50, 20, T('#ffe0d0', '#f0b8a0', '#b88070'), T('#a8848c', '#7a5866', '#523a4a'), { door: 22, wx: 36, rh: 13, chim: 1 });
  a.rect(178, 82, 10, 8, IRON); a.rect(179, 83, 8, 6, hex('#bfe4fa')); a.rect(183, 83, 1, 6, IRON); a.rect(177, 90, 12, 2, hex('#e8484e')); a.put(179, 89, hex('#ffe066')); a.put(183, 89, hex('#ff9ad0')); a.put(186, 89, hex('#ffe066'));
  for (let x = 128; x < 172; x += 4) { a.rect(x, 98, 2, 8, WH[0]); a.put(x, 97, WH[0]); a.put(x + 1, 98, WH[2]); } a.rect(128, 100, 44, 1, WH[1]); a.rect(128, 104, 44, 1, WH[2]);
  a.rect(164, 100, 1, 8, DK); a.rect(161, 96, 7, 4, hex('#3e7ec8')); a.rect(161, 96, 7, 1, hex('#8ac4f0')); a.rect(168, 95, 1, 3, hex('#e8484e'));
  // the big tree with a tyre swing; a sprinkler on the lawn
  poly(a, [[26, 102], [46, 108], [22, 108], [14, 102]], G[2]);
  a.rect(16, 64, 5, 38, TR); a.rect(16, 64, 1, 38, hex('#9a6a48')); a.rect(21, 74, 14, 2, TR); orbc(a, 18, 52, 17, G); orbc(a, 32, 60, 9, G); orbc(a, 6, 62, 8, G);
  const sw = [-2, 0, 2, 0][(f >> 3) % 4]; a.line(32, 76, 32 + sw, 90, DK); disc(a, 32 + sw, 93, 3, DK); a.put(32 + sw, 93, G[1]);
  const sp = (f >> 2) % 4; a.rect(144, 106, 2, 2, DK); for (let q = 1; q < 5; q++) { a.put(145 - q * (sp + 1), 105 - [0, 2, 3, 3, 2][q], hex('#d8f4ff')); a.put(145 + q * (4 - sp), 105 - [0, 2, 3, 3, 2][q], hex('#d8f4ff')); }
  const sm = (f >> 3) % 4; for (let q = 0; q < 3; q++) a.rect(76 + ((q + sm) % 2), 56 - q * 4 - sm, 2 + (q > 1 ? 1 : 0), 2, q > 1 ? hex('#ffd8c0') : WH[0]);
  birds(a, f, 30, hex('#8a5a5a'), 2, 3, 80);
  // foreground: a dark hedge along the near side, leaves in the corner
  land(a, prof(128, 2, 1, 4, 0.3), DK); a.rect(0, 131, W, 4, DK);
  for (const [x, y, r] of [[232, 6, 12], [216, 2, 8], [238, 22, 7], [204, 0, 5]]) disc(a, x, y, r, DK);
  return a.px;
}

function parkPond(t) {
  const { a, f } = start(t), DK = hex('#10281e'), G = T('#b0e878', '#62b850', '#33804a'), WT = T('#d8fbff', '#48b4e0', '#2c86c4'), TR = hex('#6a4430');
  sky(a, [[26, '#56b0ec'], [24, '#7cc6f2'], [22, '#a8daf6'], [63, '#d2eefa']]);
  cloud(a, drift(60, f, 9), 28, 34, hex('#ffffff'), hex('#d4e8f8'), 1); cloud(a, drift(200, f, 9), 18, 28, hex('#ffffff'), hex('#d4e8f8'), 0);
  skyline(a, 84, hex('#bcd8ee'), 4, 14, 40);
  for (const [x, r] of [[6, 10], [26, 13], [52, 9], [104, 10], [128, 12], [156, 9], [184, 12], [212, 10], [236, 12]]) disc(a, x, 80, r, hex('#98cfa8'));
  a.rect(0, 84, W, 51, G[1]); a.rect(0, 84, W, 1, G[0]);
  for (const [x, y] of [[14, 96], [60, 124], [110, 92], [220, 94], [30, 114], [196, 126]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 5, y + 2, 2, 1, G[2]); }
  // the pond, with two ducks paddling and a ring now and then
  ell(a, 150, 110, 62, 14, hex('#d8c490')); ell(a, 150, 110, 58, 12, WT[1]);
  for (let y = 112; y <= 122; y++) { const w = Math.round(58 * Math.sqrt(1 - ((y - 110) ** 2) / 150)); a.rect(150 - w, y, w * 2 + 1, 1, WT[2]); }
  for (const [x, y, w, k] of [[120, 103, 10, 0], [160, 106, 14, 1], [136, 114, 12, 2], [178, 112, 8, 0], [150, 100, 8, 1]]) a.rect(x + ((((f >> 3) + k) % 3) - 1) * 2, y, w, 1, y > 111 ? WT[1] : WT[0]);
  for (const [x0, y, k] of [[118, 106, 0], [160, 113, 40]]) { const p = (Math.floor(f / 4) + k) % 80, x = x0 + (p < 40 ? p : 80 - p), d = p < 40 ? 1 : -1; a.rect(x, y, 6, 3, hex('#ffffff')); a.rect(x, y + 2, 6, 1, hex('#c4d4e4')); a.rect(d > 0 ? x + 5 : x - 1, y - 2, 2, 3, d > 0 && k ? hex('#2e8a5a') : hex('#ffffff')); a.put(d > 0 ? x + 7 : x - 2, y - 1, hex('#ffb02e')); a.rect(d > 0 ? x - 4 : x + 7, y + 2, 3, 1, WT[0]); }
  for (const [x, y] of [[190, 106], [108, 112]]) { ell(a, x, y, 4, 1, G[2]); a.rect(x - 2, y - 1, 4, 1, G[0]); }
  const rp = f % 60; if (rp < 12) { const r = 1 + (rp >> 2) * 2; a.rect(172 - r, 103, 2, 1, WT[0]); a.rect(172 + r, 103, 2, 1, WT[0]); }
  // the willow on the left, its strands swaying; a bench and a lamp under it
  poly(a, [[44, 104], [70, 112], [40, 112], [30, 104]], G[2]);
  poly(a, [[30, 104], [42, 104], [40, 80], [44, 56], [36, 56], [34, 80]], TR); a.line(30, 104, 34, 80, hex('#9a6a48')); a.line(34, 80, 36, 56, hex('#9a6a48'));
  ell(a, 40, 46, 34, 14, G[1]); ell(a, 34, 42, 26, 9, G[0]); for (let x = 8; x <= 72; x += 4) { const len = 20 + Math.floor(hash(x, 3) * 22), s = ((f >> 4) + (x >> 2)) % 2; a.rect(x, 48, 2, len - 5, x > 50 ? G[2] : G[1]); a.rect(x + (s ? 1 : 0), 48 + len - 5, 2, 5, x > 50 ? G[2] : G[1]); a.put(x, 50 + (x % 7), G[0]); }
  bench(a, 50, 106, hex('#c08a54'), hex('#5e3a30')); lamp(a, 76, 104, 24, DK, false);
  poly(a, [[0, 118], [40, 114], [84, 120], [96, 135], [0, 135]], hex('#ecd8a0')); a.line(0, 117, 40, 113, hex('#fbeab8')); a.line(40, 113, 84, 119, hex('#fbeab8'));
  for (const [x, c] of [[204, '#ff7a9a'], [210, '#ffe066'], [216, '#ff7a9a'], [222, '#ffffff'], [228, '#ffe066']]) { a.rect(x, 100, 2, 2, hex(c)); a.put(x, 102, G[2]); } tree(a, 226, 96, 9, G, TR, 9);
  // a kite up on the right
  const kx = 196 + [0, 1, 2, 1][(f >> 3) % 4], ky = 30 + [0, -1, 0, 1][(f >> 3) % 4];
  poly(a, [[kx, ky - 5], [kx + 4, ky], [kx, ky + 6], [kx - 4, ky]], hex('#ff5d7a')); poly(a, [[kx, ky - 5], [kx + 4, ky], [kx, ky + 6]], hex('#c8304e')); a.line(kx, ky + 6, 214, 84, hex('#6a8ab0'));
  for (let q = 0; q < 3; q++) a.rect(kx - 2 - q * 2 + (((f >> 3) + q) % 2), ky + 8 + q * 3, 2, 1, hex('#ffe066'));
  // foreground: bushes and an overhanging branch
  land(a, prof(130, 3, 4, 3, 0.25), DK, null, H, 110, W); disc(a, 232, 124, 14, DK); disc(a, 212, 130, 9, DK);
  limb(a, 240, 6, 196, 14, 3, DK); for (const [x, y, r] of [[200, 14, 5], [212, 10, 6], [226, 8, 8], [236, 2, 9], [220, 20, 4]]) disc(a, x, y, r, DK);
  a.rect(96, 132, 14, 3, DK);
  return a.px;
}

function boardwalk(t) {
  const { a, f } = start(t), DK = hex('#1a1230'), WD = T('#e8b884', '#b87c54', '#7a4a44'), SEA = T('#ffc8d8', '#4a70b8', '#34508e'), FW = hex('#7a5a9a');
  sky(a, [[20, '#5668c6'], [20, '#8a78cc'], [20, '#d890c0'], [18, '#ffb8a4'], [57, '#ffe2b4']]);
  disc(a, 60, 78, 13, hex('#fff6d8')); cloud(a, drift(100, f, 10), 30, 40, hex('#ffd0c0'), hex('#d890c0'), 2); cloud(a, drift(240, f, 10), 46, 26, hex('#ffe2c8'), hex('#ffb8a4'), 0);
  // far: a pale headland
  poly(a, [[0, 84], [0, 74], [24, 70], [50, 78], [70, 84]], hex('#d8a0c0'));
  water(a, 0, 84, W, 18, SEA, f, 6, 3); a.rect(0, 84, W, 1, hex('#ffe2b4')); for (let r = 0; r < 5; r++) a.rect(52 + r * 2 + (((f >> 3) + r) % 2) * 2, 86 + r * 3, 16 - r * 3, 1, hex('#fff6d8'));
  // the wheel on its pier, turning in held steps, its lamps taking turns
  a.rect(150, 90, 90, 3, FW); for (let x = 154; x < W; x += 12) a.rect(x, 93, 2, 9, FW);
  const cx = 192, cy = 50, R = 30, step = (f >> 3) % 16;
  limb(a, cx, cy, cx - 16, 90, 2, FW); limb(a, cx, cy, cx + 16, 90, 2, FW);
  for (let k = 0; k < 8; k++) { const th = (k / 8 + step / 128) * Math.PI * 2; a.line(cx, cy, Math.round(cx + Math.cos(th) * R), Math.round(cy + Math.sin(th) * R), FW); }
  for (let i = 0; i < 64; i++) { const th = (i / 64) * Math.PI * 2; a.put(Math.round(cx + Math.cos(th) * R), Math.round(cy + Math.sin(th) * R), FW); a.put(Math.round(cx + Math.cos(th) * (R - 8)), Math.round(cy + Math.sin(th) * (R - 8)), FW); }
  for (let k = 0; k < 8; k++) { const th = (k / 8 + step / 128) * Math.PI * 2, x = Math.round(cx + Math.cos(th) * R), y = Math.round(cy + Math.sin(th) * R), c = ['#ff5d7a', '#ffd23f', '#3ae8f0', '#ffffff'].map(hex)[k % 4]; a.rect(x - 2, y + 1, 5, 4, c); a.rect(x - 2, y + 1, 5, 1, HLT); a.rect(x - 2, y + 4, 5, 1, FW); a.put(x, y, FW); }
  disc(a, cx, cy, 2, hex('#ffd23f')); a.put(cx, cy, HLT);
  // the boardwalk and its rail
  a.rect(0, 102, W, 33, WD[1]); a.rect(0, 102, W, 1, WD[0]); for (const y of [109, 117, 126]) a.rect(0, y, W, 1, WD[2]); for (const [x, y] of [[30, 103], [90, 110], [150, 103], [200, 110], [60, 118], [170, 118], [110, 127]]) a.rect(x, y, 1, y > 116 ? 9 : 7, WD[2]);
  for (let x = 4; x < W; x += 20) { a.rect(x, 90, 2, 12, HLT); a.rect(x + 1, 90, 1, 12, hex('#d8b8c8')); } a.rect(0, 90, W, 2, HLT); a.rect(0, 92, W, 1, hex('#d8b8c8')); a.rect(0, 96, W, 1, HLT);
  // an ice stand with a striped roof, a string of lamps to a post
  poly(a, [[62, 110], [80, 118], [36, 118], [22, 110]], WD[2]);
  a.rect(22, 84, 40, 26, hex('#fff4d8')); a.rect(22, 84, 2, 26, HLT); a.rect(58, 84, 4, 26, hex('#d8c4a8')); a.rect(26, 88, 30, 10, hex('#5a3a5a')); a.rect(22, 98, 40, 2, hex('#3ad0c8')); a.rect(22, 100, 40, 1, hex('#1c8a90'));
  for (const [x, c] of [[30, '#ff9ad0'], [38, '#fff4d8'], [46, '#8a5a3a']]) { a.rect(x, 91, 5, 3, hex(c)); a.put(x + 1, 91, HLT); a.rect(x + 1, 94, 3, 3, hex('#e0a92e')); a.put(x + 2, 97, hex('#e0a92e')); }
  awning(a, 18, 76, 48, hex('#ff5d7a'), hex('#fff4d8'), hex('#c8b090'));
  a.rect(38, 64, 8, 12, hex('#ff9ad0')); a.rect(38, 64, 8, 2, HLT); a.rect(40, 70, 4, 8, hex('#e0a92e')); a.rect(36, 66, 12, 4, hex('#ff9ad0')); a.rect(36, 66, 3, 1, HLT);
  a.rect(120, 60, 2, 50, DK); a.rect(117, 108, 8, 2, DK); a.rect(118, 56, 6, 4, f % 48 < 44 ? hex('#fff3a8') : hex('#ffb02e')); a.rect(117, 55, 8, 1, DK);
  for (let i = 0; i < 9; i++) { const x = 66 + i * 6, y = 70 - i + [0, 2, 3, 4, 4, 4, 3, 2, 0][i]; a.put(x, y - 1, DK); a.rect(x, y, 2, 2, ((f >> 3) + i) % 3 === 0 ? HLT : ['#ffd23f', '#ff5d7a', '#3ae8f0'].map(hex)[i % 3]); }
  bench(a, 136, 112, hex('#3ad0c8'), hex('#1c6a7c'));
  birds(a, f, 30, hex('#fff6d8'), 3, 2, 30);
  // foreground: near posts and rope, a gull on one
  a.rect(0, 131, W, 4, DK); for (const x of [10, 100, 226]) { a.rect(x, 112, 6, 20, DK); a.rect(x - 1, 110, 8, 3, DK); }
  for (let x = 16; x < 100; x++) a.put(x, 116 + Math.round(8 * Math.sin(((x - 16) / 84) * Math.PI)), DK); for (let x = 106; x < 226; x++) a.put(x, 116 + Math.round(10 * Math.sin(((x - 106) / 120) * Math.PI)), DK);
  const gh = (f >> 4) % 4 === 0 ? 1 : 0; a.rect(226, 105, 6, 4, HLT); a.rect(230 + gh, 102, 3, 3, HLT); a.put(233 + gh, 103, hex('#ffb02e')); a.rect(224, 106, 3, 2, hex('#a8b0c8')); a.put(228, 109, hex('#ffb02e'));
  return a.px;
}

function trainPlatform(t) {
  const { a, f } = start(t), DK = hex('#14182a'), ST = T('#d0d6e6', '#8a92ac', '#565e7c'), RF = T('#6ad0c0', '#2e9a94', '#1e6a70'), G = T('#a8e070', '#5cb04c', '#2e7444');
  sky(a, [[24, '#7ab8ec'], [22, '#9ccef2'], [22, '#c0e0f6'], [67, '#e2f2fa']]);
  cloud(a, drift(150, f, 10), 22, 34, hex('#ffffff'), hex('#d4e8f8'), 0);
  for (const [cx, top, s] of [[200, 38, 1.5], [150, 50, 1.6]]) mount(a, cx, top, 84, s, T('#cfe0f0', '#bcd4ea', '#a8c4e0'), 6, T('#f6fbff', '#dce8f6'));
  land(a, prof(78, 5, 1.4, 6, 0.03), hex('#a8d4b8'), hex('#bce0c4'));
  // a far train crosses a low bridge
  a.rect(120, 76, 120, 2, hex('#98b8c8')); for (let x = 126; x < W; x += 16) { a.rect(x, 78, 2, 8, hex('#98b8c8')); a.rect(x + 2, 78, 4, 1, hex('#98b8c8')); }
  const tp = f % 180; if (tp < 120) { const tx = 240 - tp * 1.5 | 0; for (let q = 0; q < 4; q++) if (tx + q * 12 > 118) { a.rect(tx + q * 12, 72, 11, 4, q ? hex('#e8a090') : hex('#d87060')); a.rect(tx + q * 12 + 2, 73, 7, 1, hex('#f6fbff')); } }
  a.rect(0, 84, W, 12, G[1]); a.rect(0, 84, W, 1, G[0]); for (const x of [196, 214, 230]) tree(a, x, 92, 6, G, hex('#6a4430'), 5);
  // the platform slab, a yellow line along its edge
  a.rect(0, 92, 186, 18, ST[0]); a.rect(0, 92, 186, 1, HLT); a.rect(0, 100, 186, 2, hex('#ffd23f')); a.rect(0, 104, 186, 6, ST[1]); a.rect(0, 104, 186, 1, ST[2]); for (let x = 10; x < 186; x += 22) a.rect(x, 105, 1, 5, ST[2]);
  poly(a, [[186, 92], [200, 110], [186, 110]], ST[2]);
  // the roof on its posts, a clock, a board, a bench
  poly(a, [[8, 40], [160, 40], [168, 48], [0, 48]], RF[1]); a.rect(8, 40, 152, 1, RF[0]); a.rect(0, 48, 169, 2, RF[2]); for (let x = 14; x < 160; x += 12) a.rect(x, 42, 1, 6, RF[2]);
  for (const x of [22, 84, 146]) { poly(a, [[x + 4, 92], [x + 14, 98], [x + 8, 98], [x, 92]], ST[1]); a.rect(x, 50, 4, 42, HLT); a.rect(x + 2, 50, 2, 42, ST[1]); limb(a, x + 4, 58, x + 12, 50, 1, ST[1]); limb(a, x - 1, 58, x - 9, 50, 1, ST[1]); a.rect(x - 1, 90, 6, 2, ST[2]); }
  a.rect(58, 50, 1, 6, DK); disc(a, 58, 61, 5, DK); disc(a, 58, 61, 4, HLT); const hd = Math.floor(f / 12) % 8, HX = [0, 2, 3, 2, 0, -2, -3, -2], HY = [-3, -2, 0, 2, 3, 2, 0, -2]; a.line(58, 61, 58 + HX[hd], 61 + HY[hd], DK); a.line(58, 61, 58, 59, hex('#e8484e'));
  a.rect(100, 50, 1, 5, DK); a.rect(118, 50, 1, 5, DK); a.rect(94, 55, 32, 12, DK); const fl = Math.floor(f / 30) % 3; for (let r = 0; r < 3; r++) { a.rect(96, 57 + r * 3, 8 + ((r + fl) % 3) * 3, 2, hex('#ffd23f')); a.rect(118, 57 + r * 3, 5, 2, r === 0 && f % 12 < 6 ? hex('#62f08e') : hex('#7ad7ff')); }
  bench(a, 34, 92, hex('#c08a54'), hex('#5e3a30')); a.rect(64, 82, 6, 10, hex('#e8484e')); a.rect(64, 82, 6, 1, hex('#ff9a8a')); a.rect(68, 83, 2, 9, hex('#a82a3a')); a.rect(66, 80, 2, 2, DK);
  a.rect(112, 78, 12, 14, hex('#3e7ec8')); a.rect(112, 78, 12, 1, hex('#8ac4f0')); a.rect(121, 79, 3, 13, hex('#27508c')); a.rect(114, 80, 6, 6, hex('#bfe4fa')); a.put(122, 88, (f >> 3) % 2 ? hex('#62f08e') : hex('#1f7a46'));
  const pk = (f >> 2) % 5 === 0 ? 1 : 0; for (const [x, d] of [[134, 1], [160, -1]]) { a.rect(x, 89, 4, 2, ST[2]); a.rect(d > 0 ? x + 3 : x - 1, 87 + (d > 0 ? pk : 1 - pk), 2, 2, ST[2]); a.put(x + 1, 91, hex('#e8484e')); }
  // the signal at the platform's end, changing
  a.rect(206, 56, 2, 54, DK); a.rect(203, 56, 8, 14, DK); const sg = Math.floor(f / 36) % 2; a.rect(206, 58, 2, 3, sg ? hex('#5a1c1c') : hex('#ff5d4a')); a.rect(206, 64, 2, 3, sg ? hex('#62f08e') : hex('#1c4a2a')); a.rect(203, 55, 8, 1, ST[1]);
  // ballast and rails
  a.rect(0, 110, W, 25, hex('#6a6478')); a.rect(0, 110, W, 1, hex('#8a84a0')); for (const [x, y] of [[20, 113], [70, 116], [130, 112], [190, 115], [226, 113]]) { a.rect(x, y, 2, 1, hex('#8a84a0')); a.rect(x + 6, y + 1, 2, 1, hex('#4a4658')); }
  for (let x = 2; x < W; x += 14) { a.rect(x, 118, 7, 10, hex('#8a5a3c')); a.rect(x, 118, 7, 1, hex('#b8845a')); a.rect(x + 6, 119, 1, 9, hex('#5e3a30')); }
  for (const y of [119, 125]) { a.rect(0, y, W, 2, ST[1]); a.rect(0, y, W, 1, HLT); a.rect(0, y + 2, W, 1, hex('#4a4658')); }
  // foreground
  a.rect(0, 130, W, 5, DK); a.rect(232, 0, 8, H, DK); a.rect(220, 0, 12, 4, DK); poly(a, [[232, 30], [222, 4], [226, 4], [232, 20]], DK);
  for (const [x, h] of [[6, 10], [12, 6], [120, 7], [126, 11], [214, 12]]) { a.line(x, 131, x - 2, 131 - h, DK); a.line(x + 1, 131, x + 3, 133 - h, DK); }
  return a.px;
}


function busStop(t) {
  const { a, f } = start(t), DK = hex('#10141f'), MT = T('#c4d0e0', '#7e8ca4', '#505c76'), RD = hex('#363e54'), WARM = hex('#ffd890');
  sky(a, [[28, '#3c4864'], [26, '#525f7c'], [24, '#6a7894'], [57, '#8494aa']]);
  for (const [x, w] of [[drift(40, f, 12), 60], [drift(190, f, 12), 44]]) { a.rect(x, 12, w, 5, hex('#525f7c')); a.rect(x + 8, 8, w - 20, 4, hex('#525f7c')); a.rect(x + 4, 17, w - 10, 2, hex('#465370')); }
  skyline(a, 96, hex('#7888a2'), 6, 30, 60, hex('#9aa8bc')); skyline(a, 96, hex('#627190'), 13, 16, 36, WARM);
  // pavement and the wet road
  a.rect(0, 96, W, 12, hex('#6c7890')); a.rect(0, 96, W, 1, hex('#8e9ab0')); a.rect(0, 107, W, 2, hex('#4c566e')); a.rect(0, 109, W, 26, RD);
  for (let x = 16; x < W; x += 28) a.rect(x, 97, 1, 10, hex('#5a657e'));
  // the lamp and its flat pool of light
  glow(a, 172, 42, 15, hex('#a8aa9c'), hex('#8e9aa4'), f, 0); poly(a, [[160, 96], [186, 96], [194, 107], [154, 107]], hex('#8e9ab0'));
  a.rect(171, 46, 2, 50, DK); a.rect(169, 94, 6, 2, DK); a.rect(166, 38, 12, 2, DK); a.rect(168, 40, 8, 4, WARM); a.rect(170, 40, 4, 2, HLT);
  // the shelter: a roof, glass, a bench, a lit panel at its end
  a.rect(40, 62, 78, 34, hex('#7a8aa4')); a.rect(40, 62, 78, 12, hex('#8c9cb4')); for (const x of [40, 66, 92, 116]) a.rect(x, 58, 2, 38, DK);
  a.rect(44, 66, 6, 1, HLT); a.rect(46, 68, 3, 1, HLT); a.rect(70, 70, 6, 1, HLT);
  a.rect(34, 52, 90, 5, MT[1]); a.rect(34, 52, 90, 1, MT[0]); a.rect(34, 56, 90, 2, MT[2]); a.rect(120, 53, 4, 3, MT[2]);
  bench(a, 50, 96, hex('#d8a468'), hex('#5e3e2a'));
  a.rect(96, 64, 18, 28, DK); a.rect(98, 66, 14, 24, f % 90 > 3 ? hex('#fff0c0') : WARM); a.rect(98, 82, 14, 8, hex('#ff8a6a')); disc(a, 105, 74, 3, hex('#ffd23f')); a.rect(100, 84, 10, 1, hex('#fff0c0')); a.rect(100, 87, 6, 1, hex('#fff0c0'));
  poly(a, [[96, 96], [116, 96], [124, 107], [100, 107]], hex('#98a0a8'));
  a.rect(134, 60, 2, 36, DK); disc(a, 134, 56, 5, hex('#3e7ec8')); disc(a, 134, 56, 3, HLT); a.rect(132, 55, 5, 2, hex('#3e7ec8')); a.rect(130, 64, 10, 8, MT[0]); for (const y of [66, 68, 70]) a.rect(132, y, 6, 1, MT[2]);
  a.rect(22, 84, 8, 12, MT[2]); a.rect(21, 82, 10, 2, MT[1]); a.rect(24, 86, 1, 8, MT[1]);
  // the bus pulls in at the right, its wipers going
  const bx = 190;
  a.rect(bx, 62, 50, 40, hex('#3ab0a8')); a.rect(bx, 62, 50, 2, hex('#8ae0d8')); a.rect(bx, 90, 50, 8, hex('#f4f0e0')); a.rect(bx, 98, 50, 4, hex('#1e6a70')); a.rect(bx, 62, 2, 38, hex('#8ae0d8'));
  a.rect(bx + 2, 68, 10, 16, hex('#1c2a4a')); a.rect(bx + 3, 69, 8, 14, hex('#55627e')); const wp = (f >> 2) % 4; a.line(bx + 7, 82, bx + 7 + [-3, -1, 2, 0][wp], 72, DK);
  for (let x = bx + 16; x < W; x += 12) { a.rect(x, 68, 10, 12, WARM); a.rect(x, 68, 10, 2, hex('#fff0c0')); a.rect(x + 3, 74, 4, 6, hex('#8a6a5a')); a.rect(x + 3, 72, 4, 3, hex('#c89a7a')); }
  a.rect(bx + 14, 64, 34, 3, DK); for (const [x, w] of [[bx + 18, 6], [bx + 26, 3], [bx + 31, 8]]) a.rect(x, 65, w, 1, hex('#ffb02e'));
  a.rect(bx, 92, 3, 3, HLT); a.rect(bx - 12, 93, 12, 1, hex('#c4d0e0')); disc(a, bx + 14, 102, 4, DK); disc(a, bx + 42, 102, 4, DK); a.put(bx + 14, 102, MT[1]); a.put(bx + 42, 102, MT[1]);
  // reflections and puddles with rings
  for (const [x, w, c, k] of [[164, 18, '#ffd890', 0], [98, 14, '#ff8a6a', 1], [192, 40, '#ffd890', 2], [186, 6, '#ffffff', 1]]) for (let r = 0; r < 4; r++) a.rect(x + ((((f >> 3) + r + k) % 3) - 1) * 2 + r, 112 + r * 4, Math.max(3, w - r * 4), 1, hex(c));
  for (const [x, y, k] of [[40, 118, 0], [120, 124, 9], [74, 112, 17]]) { ell(a, x, y, 9, 1, hex('#55627e')); const p = (f + k) % 24; if (p < 12) { const r = 1 + (p >> 2) * 2; a.rect(x - r - 1, y, 2, 1, MT[0]); a.rect(x + r, y, 2, 1, MT[0]); } }
  rain(a, f, hex('#aebace'), 46, 1);
  for (let i = 0; i < 8; i++) { const p = (f + i * 5) % 12; if (p < 4) { const x = 10 + i * 29 + (i % 3) * 5; a.put(x - 1 - (p >> 1), 97 - (p >> 1), MT[0]); a.put(x + 1 + (p >> 1), 97 - (p >> 1), MT[0]); } }
  // foreground: kerb, a bollard, a drain pipe
  a.rect(0, 130, W, 5, DK); a.rect(0, 0, 5, H, DK); a.rect(5, 30, 2, 4, DK); a.rect(5, 80, 2, 4, DK); a.rect(14, 118, 6, 12, DK); a.rect(13, 116, 8, 2, DK);
  return a.px;
}

function rooftop(t) {
  const { a, f } = start(t), DK = hex('#140c22'), RF = T('#9a7090', '#5a3c62', '#3a2848'), WD = T('#e0a070', '#a86448', '#6e3c40');
  sky(a, [[20, '#46388a'], [20, '#86489a'], [20, '#d4588a'], [18, '#ff8868'], [57, '#ffc678']]);
  disc(a, 74, 72, 19, hex('#ffdc98')); disc(a, 74, 72, 15, hex('#fff2b8'));
  cloud(a, drift(120, f, 12), 30, 44, hex('#ff8868'), hex('#d4588a'), 2); cloud(a, drift(260, f, 12), 50, 30, hex('#ffc678'), hex('#ff8868'), 0);
  skyline(a, 100, hex('#f09a84'), 2, 20, 46); skyline(a, 100, hex('#b8607e'), 9, 12, 34, hex('#ffc678')); skyline(a, 100, hex('#6a3868'), 15, 4, 20, hex('#ffdc98'));
  birds(a, f, 58, hex('#6a3868'), 4, 2, 20);
  // the roof: a lit lip along the parapet, tar with a few seams
  a.rect(0, 100, W, 35, RF[1]); a.rect(0, 96, W, 5, RF[0]); a.rect(0, 96, W, 1, hex('#ffc6a0')); a.rect(0, 100, W, 1, RF[2]);
  for (const [x, y, w] of [[20, 112, 50], [100, 120, 70], [150, 108, 30]]) a.rect(x, y, w, 1, RF[2]); for (const x of [70, 100, 180]) a.rect(x, 108, 1, 14, RF[2]);
  // the water tank on its legs, right
  poly(a, [[208, 104], [236, 116], [200, 116], [176, 104]], RF[2]);
  for (const x of [176, 190, 204]) { a.rect(x, 78, 2, 26, DK); } limb(a, 177, 80, 204, 102, 1, DK); limb(a, 205, 80, 178, 102, 1, DK); a.rect(174, 76, 36, 3, DK);
  a.rect(172, 40, 40, 36, WD[1]); a.rect(172, 40, 6, 36, WD[0]); a.rect(200, 40, 12, 36, WD[2]); for (const x of [182, 190, 198, 206]) a.rect(x, 40, 1, 36, WD[2]); a.rect(172, 50, 40, 2, DK); a.rect(172, 66, 40, 2, DK);
  poly(a, [[168, 40], [216, 40], [192, 24]], RF[1]); poly(a, [[192, 40], [216, 40], [192, 24]], RF[2]); a.line(168, 40, 192, 24, hex('#ffc6a0')); a.rect(191, 20, 2, 4, DK);
  a.rect(212, 44, 1, 58, DK); for (let y = 48; y < 100; y += 5) a.rect(212, y, 4, 1, DK); a.rect(216, 44, 1, 58, DK);
  // a fan unit, a chair and a plant, an aerial that blinks, pigeons
  poly(a, [[136, 104], [150, 110], [122, 110], [110, 104]], RF[2]);
  a.rect(110, 88, 26, 16, hex('#b8a8c0')); a.rect(110, 88, 26, 1, HLT); a.rect(131, 89, 5, 15, hex('#7a6a8a')); a.rect(110, 102, 26, 2, hex('#7a6a8a')); disc(a, 120, 96, 6, DK); disc(a, 120, 96, 5, hex('#4a3a5a'));
  if ((f >> 1) % 2) { a.rect(115, 96, 11, 1, hex('#b8a8c0')); a.rect(120, 91, 1, 11, hex('#b8a8c0')); } else { a.line(116, 92, 124, 100, hex('#b8a8c0')); a.line(124, 92, 116, 100, hex('#b8a8c0')); } a.put(120, 96, HLT);
  a.rect(40, 94, 10, 2, hex('#3ad0c8')); a.rect(40, 84, 2, 18, hex('#3ad0c8')); a.rect(40, 84, 10, 2, hex('#8af0e8')); a.rect(48, 96, 2, 8, hex('#1c8a90')); a.rect(41, 96, 1, 8, hex('#1c8a90'));
  a.rect(58, 96, 8, 7, hex('#d87060')); a.rect(58, 96, 8, 1, hex('#ff9a8a')); a.rect(64, 97, 2, 6, hex('#a84a4a')); a.rect(61, 88, 2, 8, hex('#3a8a5a')); a.rect(58, 90, 3, 2, hex('#5ab86a')); a.rect(63, 86, 3, 2, hex('#5ab86a')); a.rect(60, 84, 2, 3, hex('#5ab86a'));
  a.rect(18, 50, 1, 46, DK); a.rect(12, 56, 13, 1, DK); a.rect(14, 62, 9, 1, DK); a.rect(17, 47, 3, 3, f % 24 < 12 ? hex('#ff3a4a') : hex('#6a1c2a'));
  for (let i = 0; i < 12; i++) { const x = 20 + i * 13, y = 52 - Math.round(i * 0.9) + Math.round(7 * Math.sin((i / 11) * Math.PI)); a.put(x, y - 1, DK); a.put(x + 6, y - 1 + (i < 5 ? 1 : 0), DK); a.rect(x, y, 2, 2, ((f >> 3) + i) % 4 === 0 ? HLT : ['#ffd23f', '#ff9ad0', '#8af0e8'].map(hex)[i % 3]); }
  const pk = (f >> 2) % 6 === 0 ? 1 : 0; for (const [x, d] of [[84, 1], [94, -1]]) { a.rect(x, 92, 5, 3, hex('#7a6a8a')); a.rect(d > 0 ? x + 4 : x - 1, 90 + (d > 0 ? pk : 0), 2, 2, hex('#7a6a8a')); a.put(x + 2, 95, hex('#ff8868')); }
  // foreground: the near wall and a vent
  a.rect(0, 127, W, 8, DK); a.rect(0, 112, 10, 15, DK); a.rect(20, 118, 14, 9, DK); a.rect(24, 112, 6, 6, DK); a.rect(22, 110, 10, 2, DK); a.rect(150, 122, 40, 5, DK);
  return a.px;
}

function harbour(t) {
  const { a, f } = start(t), DK = hex('#101c30'), SEA = T('#e0f8fc', '#3a98c4', '#2872a4'), BR = T('#e8a084', '#c0644c', '#86403e'), ST = T('#d8dce8', '#9aa2b8', '#626c88');
  sky(a, [[24, '#62a8de'], [22, '#8cc2e8'], [22, '#b6d8ee'], [67, '#dcecf4']]);
  cloud(a, drift(60, f, 10), 22, 36, hex('#ffffff'), hex('#d4e4f2'), 0); cloud(a, drift(190, f, 10), 38, 26, hex('#ffffff'), hex('#d4e4f2'), 2);
  // far headland with a lighthouse whose lamp turns on and off
  poly(a, [[0, 80], [0, 62], [30, 58], [60, 66], [96, 80]], hex('#b0cfe0')); poly(a, [[60, 80], [110, 72], [170, 76], [240, 70], [240, 80]], hex('#c2dae8'));
  a.rect(24, 40, 6, 19, hex('#f4f8fc')); a.rect(28, 40, 2, 19, hex('#c8d8e6')); a.rect(24, 46, 6, 3, hex('#e8a0a0')); a.rect(24, 53, 6, 3, hex('#e8a0a0')); a.rect(23, 36, 8, 4, hex('#8aa0b8')); a.rect(25, 33, 4, 3, hex('#8aa0b8'));
  const lh = Math.floor(f / 10) % 4; a.rect(25, 37, 4, 2, lh < 2 ? HLT : hex('#c8d8e6')); if (lh === 0) poly(a, [[29, 37], [70, 30], [70, 44], [29, 39]], hex('#f4fbff')); if (lh === 1) poly(a, [[25, 37], [0, 32], [0, 44], [25, 39]], hex('#f4fbff'));
  water(a, 0, 80, W, 55, SEA, f, 7, 5); a.rect(0, 80, W, 1, hex('#a8dcec'));
  // the breakwater, a buoy
  a.rect(70, 84, 80, 3, hex('#8aa4b8')); a.rect(70, 84, 80, 1, hex('#b8ccd8')); for (let x = 74; x < 150; x += 10) a.rect(x, 87, 4, 2, hex('#6a88a0'));
  const bb = (f >> 4) % 2; a.rect(112, 98 + bb, 6, 5, hex('#e8484e')); a.rect(112, 98 + bb, 6, 1, hex('#ff9a8a')); a.rect(114, 93 + bb, 2, 5, DK); a.rect(114, 91 + bb, 2, 2, f % 24 < 8 ? HLT : hex('#ffb02e')); a.rect(110, 104, 10, 1, SEA[0]);
  // the quay on the right: a brick shed, a crane
  a.rect(150, 92, 90, 43, ST[1]); a.rect(150, 92, 90, 2, ST[0]); a.rect(150, 94, 3, 41, ST[2]); for (let y = 100; y < 130; y += 8) a.rect(153, y, 87, 1, ST[2]); for (const x of [150, 170]) { a.rect(x + 6, 104, 3, 12, hex('#4a5670')); }
  poly(a, [[230, 92], [240, 96], [240, 98], [176, 98], [168, 92]], ST[2]);
  a.rect(168, 62, 62, 30, BR[1]); a.rect(168, 62, 2, 30, BR[0]); a.rect(224, 62, 6, 30, BR[2]); bricks(a, 170, 64, 54, 28, BR[2], BR[0], 5, 8, 4, 0.12);
  poly(a, [[164, 62], [234, 62], [222, 50], [176, 50]], hex('#5a6a8a')); poly(a, [[200, 62], [234, 62], [222, 50], [200, 50]], hex('#44526e')); a.rect(176, 50, 46, 1, hex('#8a9ab8'));
  a.rect(176, 74, 16, 18, hex('#3a4a6a')); for (const x of [180, 184, 188]) a.rect(x, 74, 1, 18, hex('#2a3650')); a.rect(200, 70, 8, 7, IRON); a.rect(201, 71, 6, 5, hex('#bfe4fa')); a.rect(212, 70, 8, 7, IRON); a.rect(213, 71, 6, 5, hex('#bfe4fa'));
  for (const [x, c] of [[198, '#e0a92e'], [206, '#3ab0a8'], [202, '#e0a92e']]) a.rect(x, x === 202 ? 80 : 86, 7, 6, hex(c));
  a.rect(156, 40, 3, 52, hex('#e0a92e')); a.rect(158, 40, 1, 52, hex('#9a6a14')); limb(a, 157, 42, 128, 30, 2, hex('#e0a92e')); a.line(157, 40, 140, 34, DK); a.rect(152, 36, 10, 6, hex('#e0a92e')); a.rect(152, 36, 10, 1, HLT);
  const hk = [0, 1, 2, 3, 2, 1][(f >> 4) % 6]; a.rect(130, 32, 1, 26 + hk * 2, DK); a.rect(126, 58 + hk * 2, 9, 7, hex('#8a5a3c')); a.rect(126, 58 + hk * 2, 9, 1, hex('#c08a54')); a.rect(133, 59 + hk * 2, 2, 6, hex('#5e3a30'));
  // two boats tied up, bobbing in turn
  const boat = (x, y, w, C, cab, k) => { const b = ((f >> 4) + k) % 2; y += b;
    for (let r = 0; r < 3; r++) a.rect(x + 2 + r * 3 + (((f >> 3) + r) % 2), y + 9 + r * 3, w - r * 7, 1, SEA[2]);
    poly(a, [[x, y], [x + w, y], [x + w - 5, y + 8], [x + 4, y + 8]], C[1]); poly(a, [[x + w - 10, y], [x + w, y], [x + w - 5, y + 8], [x + w - 10, y + 8]], C[2]); a.rect(x, y - 1, w + 1, 2, C[0]); a.rect(x + 3, y + 4, w - 8, 1, HLT);
    a.rect(x + cab, y - 10, 12, 9, hex('#f4f0e0')); a.rect(x + cab, y - 11, 13, 2, C[2]); a.rect(x + cab + 9, y - 9, 3, 8, hex('#c8c0a8')); a.rect(x + cab + 2, y - 7, 3, 3, hex('#3a5a8a')); a.rect(x + cab + 6, y - 7, 3, 3, hex('#3a5a8a'));
    a.rect(x + cab - 6, y - 20, 1, 19, DK); a.line(x + cab - 6, y - 20, x + 3, y - 2, DK); a.rect(x + cab - 5, y - 20, 4, 3, ((f >> 2) + k) % 3 ? C[0] : C[1]); };
  boat(44, 104, 40, T('#8ae0d8', '#3ab0a8', '#1e6a70'), 20, 0); boat(96, 114, 46, T('#ffd88a', '#f0a03a', '#a8602a'), 24, 1);
  a.line(142, 113, 152, 100, DK); a.line(84, 104, 100, 96, hex('#6a88a0'));
  birds(a, f, 44, hex('#ffffff'), 3, 2, 100); const gp = (f >> 4) % 4 === 0 ? 1 : 0; a.rect(220, 46, 5, 3, HLT); a.rect(224, 44 + gp, 2, 2, HLT); a.put(226, 45 + gp, hex('#ffb02e'));
  // foreground: the near dock, a bollard and its rope, crates
  poly(a, [[0, 118], [40, 120], [60, 135], [0, 135]], DK); for (const y of [123, 128]) a.rect(0, y, 40 + (y - 120), 1, hex('#2a3a54'));
  a.rect(16, 106, 8, 12, DK); a.rect(14, 104, 12, 3, DK); a.rect(14, 111, 12, 2, DK); for (let x = 26; x < 70; x++) a.put(x, 112 + Math.round(10 * Math.sin(((x - 26) / 44) * Math.PI * 0.8)), DK);
  a.rect(0, 131, W, 4, DK); a.rect(214, 116, 20, 15, DK); a.rect(224, 104, 14, 12, DK);
  return a.px;
}

function market(t) {
  const { a, f } = start(t), DK = hex('#2a1620'), WL = T('#fdeccc', '#ecc89c', '#c09470'), WD = T('#d8a468', '#a06c40', '#6a4030'), CB = T('#e8d0a8', '#c8a880', '#a0805e');
  sky(a, [[24, '#f6b866'], [22, '#f9cc80'], [22, '#fbdf9e'], [67, '#fdeec4']]);
  // far houses, pale, with flat roofs
  for (const [x, w, h, c] of [[0, 34, 58, '#f4d4b0'], [34, 26, 44, '#f8dcbc'], [60, 40, 66, '#f4d4b0'], [100, 30, 50, '#f8dcbc'], [130, 44, 62, '#f4d4b0'], [174, 28, 46, '#f8dcbc'], [202, 38, 60, '#f4d4b0']]) { a.rect(x, 96 - h, w, h, hex(c)); a.rect(x + w - 4, 96 - h, 4, h, hex('#e8c09c')); a.rect(x, 96 - h, w, 2, hex('#fdeccc')); for (let wy = 96 - h + 8; wy < 70; wy += 12) for (let wx = x + 5; wx < x + w - 8; wx += 10) a.rect(wx, wy, 4, 6, hex('#e0b48c')); }
  // cobbles
  a.rect(0, 96, W, 39, CB[1]); a.rect(0, 96, W, 1, CB[0]); bricks(a, 0, 98, W, 37, CB[2], CB[0], 6, 10, 5, 0.18);
  // three stalls, each its own colours, crates of fruit in rows
  const stall = (x, w, c1, c2, fruit, k) => {
    poly(a, [[x + w, 104], [x + w + 14, 112], [x + 10, 112], [x, 104]], CB[2]);
    a.rect(x + 1, 62, 2, 42, WD[1]); a.rect(x + w - 3, 62, 2, 42, WD[2]);
    a.rect(x, 86, w, 18, WD[1]); a.rect(x, 86, w, 2, WD[0]); a.rect(x + w - 4, 88, 4, 16, WD[2]); a.rect(x, 94, w - 4, 1, WD[2]); a.rect(x + (w >> 1), 88, 1, 16, WD[2]);
    for (let i = 0; i < 3; i++) { const cx = x + 3 + i * Math.floor((w - 4) / 3), cw = Math.floor((w - 4) / 3) - 2; a.rect(cx, 80, cw, 6, WD[2]); a.rect(cx, 80, cw, 1, WD[0]); for (let q = 1; q < cw - 1; q += 3) { a.rect(cx + q, 78, 2, 2, hex(fruit[i % fruit.length])); a.put(cx + q, 78, HLT); } }
    a.rect(x - 3, 60, w + 6, 3, hex(c1)); awning(a, x - 3, 62, w + 6, hex(c1), hex(c2), null);
    const sw = ((f >> 4) + k) % 2; a.rect(x + 6, 68, 1, 4, DK); a.rect(x + 4 + sw, 72, 5, 5, hex(c1)); a.rect(x + 4 + sw, 72, 5, 1, HLT); };
  stall(18, 50, '#e8484e', '#fff4d8', ['#ff9a3a', '#e8484e', '#ffe066'], 0);
  stall(150, 44, '#3e9a6a', '#fff4d8', ['#6cc04a', '#a84ac0', '#ff9a3a'], 1);
  stall(200, 40, '#3e7ec8', '#ffe066', ['#e8484e', '#ffe066'], 0);
  // baskets and sacks in front, a cat on a crate flicking its tail
  for (const [x, c] of [[76, '#ff9a3a'], [88, '#6cc04a']]) { a.rect(x, 98, 10, 7, WD[1]); a.rect(x, 98, 10, 1, WD[0]); a.rect(x + 8, 99, 2, 6, WD[2]); for (let q = 1; q < 9; q += 3) { a.rect(x + q, 96, 2, 2, hex(c)); a.put(x + q, 96, HLT); } a.rect(x + 3, 105, 10, 1, CB[2]); }
  a.rect(122, 94, 12, 11, WD[1]); a.rect(122, 94, 12, 1, WD[0]); a.rect(131, 95, 3, 10, WD[2]); a.rect(122, 99, 9, 1, WD[2]); a.rect(126, 105, 12, 1, CB[2]);
  a.rect(124, 88, 7, 6, hex('#3a3040')); a.rect(125, 84, 5, 5, hex('#3a3040')); a.put(125, 83, hex('#3a3040')); a.put(129, 83, hex('#3a3040')); a.put(126, 86, hex('#ffe066')); a.put(128, 86, hex('#ffe066'));
  const tl = (f >> 3) % 4; a.rect(131, 92, 2, 1, hex('#3a3040')); a.rect(133, 91 - [0, 1, 2, 1][tl], 1, 2, hex('#3a3040')); a.put(134, 89 - [0, 1, 2, 1][tl] + (tl === 2 ? 0 : 1), hex('#3a3040'));
  // a well-head in the gap, pigeons
  a.rect(100, 90, 14, 8, hex('#b8a8a0')); a.rect(100, 90, 14, 1, HLT); a.rect(110, 91, 4, 7, hex('#8a7a78')); a.rect(102, 78, 1, 12, WD[2]); a.rect(111, 78, 1, 12, WD[2]); a.rect(100, 76, 14, 2, WD[1]); a.rect(107, 78, 1, 6 + ((f >> 4) % 2), DK); a.rect(105, 84 + ((f >> 4) % 2), 4, 3, WD[2]);
  // bunting across the street, stepping in the breeze
  for (let i = 0; i < 20; i++) { const x = 4 + i * 12, y = 18 + Math.round(9 * Math.sin((i / 19) * Math.PI)), s = ((f >> 3) + i) % 3 === 0 ? 1 : 0, c = hex(['#e8484e', '#3e9a6a', '#ffe066', '#3e7ec8'][i % 4]); a.rect(x - 6, y - 1 - (i && i < 10 ? 0 : 0), 12, 1, DK); poly(a, [[x, y], [x + 5, y], [x + 2 + s, y + 5]], c); }
  birds(a, f, 40, hex('#a06c40'), 2, 3, 60);
  // foreground: crates and a post with a lantern
  a.rect(0, 130, W, 5, DK); a.rect(0, 112, 16, 18, DK); a.rect(4, 102, 14, 10, DK); a.rect(222, 118, 18, 12, DK); a.rect(206, 124, 14, 6, DK);
  a.rect(236, 0, 4, H, DK); a.rect(226, 40, 10, 2, DK); a.rect(227, 42, 1, 5, DK); a.rect(224, 47, 7, 9, DK); a.rect(226, 49, 3, 5, (f >> 2) % 6 ? hex('#ffd890') : FL[1]);
  return a.px;
}

function lookout(t) {
  const { a, f } = start(t), DK = hex('#10202c'), PG = T('#7ab87a', '#3a7a5a', '#245248'), RD = T('#8a8ea0', '#5c6076', '#40445a'), SEA = T('#e0f8fc', '#58b0d8', '#3a88bc');
  sky(a, [[24, '#4c98e0'], [22, '#72b2ea'], [22, '#9ccdf2'], [67, '#c8e4f8']]);
  cloud(a, drift(50, f, 9), 20, 38, hex('#ffffff'), hex('#d4e6f6'), 0); cloud(a, drift(180, f, 9), 34, 26, hex('#ffffff'), hex('#d4e6f6'), 1); cloud(a, drift(270, f, 13), 50, 30, hex('#eef6fc'), null, 2);
  // three ranges, each paler than the one in front
  for (const [cx, top, s] of [[40, 40, 1.6], [96, 34, 1.4], [150, 44, 1.7], [204, 38, 1.5]]) mount(a, cx, top, 90, s, T('#c4dcf2', '#b4d0ec', '#a2c2e4'), 8, T('#f4faff', '#dce8f6'));
  land(a, prof(72, 7, 0.4, 5, 0.035), hex('#8eb8d4'), hex('#a4c8de')); land(a, prof(82, 5, 2.8, 4, 0.05), hex('#6a9ab0'));
  // the lake in the valley
  water(a, 40, 88, 110, 10, SEA, f, 3, 3); poly(a, [[40, 88], [70, 88], [40, 98]], hex('#6a9ab0')); poly(a, [[150, 88], [120, 88], [150, 98]], hex('#6a9ab0'));
  // wooded slopes, nearer and darker
  land(a, prof(98, 6, 1.9, 3, 0.04), PG[1], PG[0]);
  for (let x = 4; x < 150; x += 9) { const y = prof(98, 6, 1.9, 3, 0.04)(x); pine(a, x, y + 4, 10 + (x % 4) * 2, PG, PG[2]); }
  // the road swings round to a lay-by on the right
  poly(a, [[60, 135], [110, 114], [160, 106], [240, 104], [240, 135]], RD[1]); a.line(60, 134, 110, 113, RD[0]); a.line(110, 113, 160, 105, RD[0]); a.line(160, 105, 240, 103, RD[0]);
  for (const [x0, y0, x1, y1] of [[96, 130, 112, 124], [128, 120, 146, 116], [164, 114, 184, 113], [204, 113, 226, 113]]) limb(a, x0, y0, x1, y1, 2, hex('#ffe066'));
  for (const [x, y] of [[112, 110], [132, 105], [154, 101], [178, 99], [202, 98], [226, 98]]) { a.rect(x, y, 2, 7, HLT); a.rect(x + 1, y, 1, 7, hex('#a8b0c4')); } a.line(112, 111, 154, 102, HLT); a.line(154, 102, 240, 99, HLT); a.line(112, 113, 154, 104, hex('#a8b0c4')); a.line(154, 104, 240, 101, hex('#a8b0c4'));
  // a camper parked up, a viewing scope, a sign
  poly(a, [[214, 120], [230, 126], [190, 126], [178, 120]], RD[2]);
  a.rect(178, 100, 36, 18, hex('#fff4d8')); a.rect(178, 100, 36, 1, HLT); a.rect(178, 110, 36, 3, hex('#ff8a5a')); a.rect(178, 113, 36, 5, hex('#e0d0b0')); a.rect(208, 101, 6, 17, hex('#d8c8a8')); a.rect(178, 100, 4, 6, hex('#fff4d8'));
  a.rect(180, 103, 7, 6, hex('#3a5a8a')); a.rect(180, 103, 7, 1, hex('#bfe4fa')); a.rect(192, 103, 6, 5, hex('#3a5a8a')); a.rect(201, 103, 5, 5, hex('#3a5a8a')); a.rect(184, 97, 24, 3, hex('#ff8a5a')); a.rect(184, 97, 24, 1, hex('#ffc0a0'));
  for (const x of [186, 206]) { disc(a, x, 119, 3, IRON); a.put(x, 119, hex('#a9b2c8')); } a.rect(177, 112, 1, 2, hex('#fff3a8'));
  a.rect(156, 100, 1, 10, DK); a.rect(152, 96, 8, 4, hex('#a8b0c4')); a.rect(152, 96, 8, 1, HLT); a.put(151, 97, DK); a.rect(154, 110, 5, 1, DK);
  a.rect(232, 88, 1, 18, DK); a.rect(226, 84, 12, 6, hex('#3e9a6a')); a.rect(226, 84, 12, 1, hex('#8ae0a8')); a.rect(228, 86, 6, 1, HLT); a.rect(228, 88, 4, 1, HLT);
  // a hawk circles; the lake glints
  const hp = (f >> 2) % 16, hx = 110 + Math.round(Math.cos(hp / 16 * 6.283) * 18), hy = 52 + Math.round(Math.sin(hp / 16 * 6.283) * 5), up = (f >> 3) % 2; a.rect(hx - 1, hy, 3, 1, DK); a.rect(hx - 4, hy - (up ? 1 : 0), 3, 1, DK); a.rect(hx + 2, hy - (up ? 1 : 0), 3, 1, DK);
  if ((f >> 3) % 5 === 0) star(a, 96, 91, HLT, SEA[0]);
  // foreground: dark rock and pines on the left, grass along the verge
  poly(a, [[0, 100], [20, 104], [44, 116], [64, 135], [0, 135]], DK); a.line(0, 99, 20, 103, hex('#3a6a5a')); a.line(20, 103, 44, 115, hex('#3a6a5a'));
  pine(a, 12, 104, 44, [DK, DK, DK], DK); pine(a, 30, 112, 30, [DK, DK, DK], DK); a.rect(0, 131, W, 4, DK);
  for (const [x, h] of [[70, 8], [76, 5], [150, 6], [232, 9]]) { a.line(x, 132, x - 2, 132 - h, DK); a.line(x + 1, 132, x + 3, 134 - h, DK); }
  return a.px;
}

function farm(t) {
  const { a, f } = start(t), DK = hex('#1c2a1c'), G = T('#b8e878', '#74c058', '#3e8a4a'), RD = T('#f08a74', '#c8443e', '#8a2a36'), WH = T('#ffffff', '#f0e8dc', '#c4b4a8'), YL = T('#ffe88a', '#f0c048', '#c08a2a');
  sky(a, [[24, '#58b4ee'], [22, '#7cc8f4'], [22, '#a6dcf8'], [67, '#d4f0fc']]);
  cloud(a, drift(30, f, 9), 26, 44, hex('#ffffff'), hex('#d4e8f8'), 0); cloud(a, drift(150, f, 9), 18, 30, hex('#ffffff'), hex('#d4e8f8'), 1); cloud(a, drift(250, f, 12), 44, 26, hex('#ffffff'), hex('#d4e8f8'), 2);
  land(a, prof(74, 7, 1.7, 6, 0.025), hex('#a8d8c0'), hex('#bce4cc'));        // far hills, pale
  land(a, prof(84, 4, 4.2, 5, 0.04), hex('#8ccc8a'));
  for (const [x, r] of [[20, 6], [34, 8], [120, 6], [132, 7]]) disc(a, x, 84, r, hex('#7abc7c'));
  // fields in bands: green pasture, then rows of a yellow crop
  a.rect(0, 88, W, 47, G[1]); a.rect(0, 88, W, 1, G[0]);
  poly(a, [[0, 100], [150, 96], [150, 135], [0, 135]], YL[1]); a.line(0, 99, 150, 95, YL[0]);
  for (let k = 0; k < 9; k++) a.line(72 + (k - 4) * 4, 97, 72 + (k - 4) * 34, 135, YL[2]);
  for (const [x, y] of [[170, 100], [200, 124], [226, 112], [160, 118]]) { a.rect(x, y, 3, 1, G[0]); a.rect(x + 5, y + 2, 2, 1, G[2]); }
  // the barn and its silo, right
  poly(a, [[224, 98], [240, 104], [240, 106], [186, 106], [170, 98]], G[2]);
  a.rect(150, 58, 14, 40, WH[1]); a.rect(150, 58, 3, 40, WH[0]); a.rect(160, 58, 4, 40, WH[2]); for (const y of [68, 78, 88]) a.rect(150, y, 14, 1, WH[2]); ell(a, 157, 57, 7, 4, hex('#8a9ab8')); a.rect(152, 54, 6, 1, hex('#c8d4e8'));
  a.rect(170, 70, 54, 28, RD[1]); a.rect(170, 70, 2, 28, RD[0]); a.rect(218, 70, 6, 28, RD[2]); for (let x = 178; x < 218; x += 8) a.rect(x, 72, 1, 26, RD[2]);
  poly(a, [[166, 70], [228, 70], [220, 56], [206, 48], [188, 48], [174, 56]], hex('#6a5a6a')); poly(a, [[197, 70], [228, 70], [220, 56], [206, 48], [197, 48]], hex('#4c4050')); a.line(166, 70, 174, 56, hex('#9a8a9a')); a.line(174, 56, 188, 48, hex('#9a8a9a')); a.rect(188, 48, 18, 1, hex('#9a8a9a'));
  poly(a, [[176, 70], [218, 70], [212, 60], [204, 54], [190, 54], [182, 60]], RD[1]); a.rect(193, 58, 8, 7, WH[0]); a.rect(194, 59, 6, 5, hex('#3a2a3a'));
  a.rect(186, 78, 22, 20, WH[0]); a.rect(188, 80, 18, 18, RD[2]); a.line(188, 80, 205, 97, WH[0]); a.line(205, 80, 188, 97, WH[0]); a.rect(196, 80, 2, 18, WH[0]);
  a.rect(196, 40, 1, 8, DK); const wv = (f >> 4) % 2; if (wv) { a.rect(191, 42, 11, 1, DK); a.rect(200, 41, 2, 3, DK); } else { a.rect(193, 42, 7, 1, DK); a.rect(193, 41, 2, 3, DK); }
  // a wind pump turning, left of centre
  poly(a, [[100, 96], [112, 102], [96, 102], [88, 96]], G[2]);
  limb(a, 94, 56, 88, 96, 1, hex('#8a9ab8')); limb(a, 96, 56, 102, 96, 1, hex('#6a7a98')); for (const y of [66, 76, 86]) a.rect(93 - ((y - 56) >> 3), y, 6 + ((y - 56) >> 2), 1, hex('#8a9ab8'));
  const an = ((f >> 2) % 4) * (Math.PI / 12); for (let k = 0; k < 6; k++) { const th = an + k * Math.PI / 3; a.line(95, 54, Math.round(95 + Math.cos(th) * 10), Math.round(54 + Math.sin(th) * 10), k % 2 ? hex('#c8d4e8') : hex('#8a9ab8')); a.line(95, 54, Math.round(95 + Math.cos(th + 0.25) * 9), Math.round(54 + Math.sin(th + 0.25) * 9), hex('#c8d4e8')); }
  a.rect(94, 53, 3, 3, DK); a.rect(97, 54, 8, 1, DK); a.rect(104, 52, 3, 5, hex('#e8484e'));
  // fence, bales, a tractor, hens pecking
  for (let x = 2; x < 150; x += 12) { a.rect(x, 90, 2, 8, hex('#c08a54')); a.put(x, 90, hex('#e8b884')); } a.rect(0, 92, 150, 1, hex('#c08a54')); a.rect(0, 95, 150, 1, hex('#8a5a3c'));
  for (const [x, y] of [[30, 112], [54, 120], [120, 110]]) { a.rect(x + 3, y + 8, 12, 2, YL[2]); a.rect(x, y, 12, 8, YL[0]); a.rect(x, y, 12, 1, HLT); a.rect(x + 9, y + 1, 3, 7, YL[1]); a.rect(x + 3, y, 1, 8, YL[2]); a.rect(x + 7, y, 1, 8, YL[2]); }
  a.rect(226, 104, 12, 7, hex('#3e9a6a')); a.rect(226, 104, 12, 1, hex('#8ae0a8')); a.rect(222, 100, 7, 8, hex('#3e9a6a')); a.rect(223, 101, 4, 4, hex('#bfe4fa')); disc(a, 226, 112, 4, IRON); a.put(226, 112, YL[1]); disc(a, 236, 113, 2, IRON); a.rect(237, 98, 1, 6, DK);
  for (const [x, k, c] of [[160, 0, WH[0]], [168, 2, hex('#d89a6a')], [176, 1, WH[0]]]) { const pk = ((f >> 2) + k) % 4 === 0 ? 1 : 0; a.rect(x, 103, 4, 3, c); a.rect(x + 3, 101 + pk * 2, 2, 2, c); a.put(x + 5, 102 + pk * 2, hex('#ffb02e')); a.put(x + 3, 100 + pk * 2, hex('#e8484e')); a.put(x + 1, 106, hex('#ffb02e')); }
  birds(a, f, 36, hex('#3a5a8a'), 3, 3, 40);
  // foreground: ears of the crop, swaying in two held shapes
  a.rect(0, 131, W, 4, DK);
  for (let x = 2; x < W; x += 7) { if (x > 66 && x < 180) continue; const h = 8 + Math.floor(hash(x, 4) * 14), s = ((f >> 4) + (x >> 3)) % 2 ? 1 : 0; a.line(x, 132, x + s, 132 - h, DK); a.rect(x + s - 1, 132 - h - 4, 3, 5, DK); a.put(x + s, 132 - h - 5, DK); }
  return a.px;
}

export const PIECES = [
  { id: 'rb-dungeon', name: 'Dungeon corridor', kind: 'worlds', w: W, h: H, draw: dungeon },
  { id: 'rb-lava-cave', name: 'Lava cave', kind: 'worlds', w: W, h: H, draw: lavaCave },
  { id: 'rb-crystal-cave', name: 'Crystal cave', kind: 'worlds', w: W, h: H, draw: crystalCave },
  { id: 'rb-sky-islands', name: 'Sky islands', kind: 'worlds', w: W, h: H, draw: skyIslands },
  { id: 'rb-village', name: 'Starter village', kind: 'worlds', w: W, h: H, draw: village },
  { id: 'rb-boss-arena', name: 'Boss arena', kind: 'worlds', w: W, h: H, draw: bossArena },
  { id: 'rb-forest-path', name: 'Forest path', kind: 'worlds', w: W, h: H, draw: forestPath },
  { id: 'rb-snow-pass', name: 'Snowy mountain pass', kind: 'worlds', w: W, h: H, draw: snowPass },
  { id: 'rb-desert-ruins', name: 'Desert ruins', kind: 'worlds', w: W, h: H, draw: desertRuins },
  { id: 'rb-swamp', name: 'Swamp', kind: 'worlds', w: W, h: H, draw: swamp },
  { id: 'rb-reef', name: 'Underwater reef', kind: 'worlds', w: W, h: H, draw: reef },
  { id: 'rb-throne-room', name: 'Throne room', kind: 'worlds', w: W, h: H, draw: throneRoom },
  { id: 'rb-mine', name: 'Mine with rails', kind: 'worlds', w: W, h: H, draw: mine },
  { id: 'rb-lantern-wood', name: 'Lantern wood', kind: 'worlds', w: W, h: H, draw: lanternWood },
  { id: 'rb-pirate-cove', name: 'Pirate cove', kind: 'worlds', w: W, h: H, draw: pirateCove },
  { id: 'rb-station', name: 'Space station', kind: 'worlds', w: W, h: H, draw: station },
  { id: 'rb-alien-planet', name: 'Alien planet', kind: 'worlds', w: W, h: H, draw: alienPlanet },
  { id: 'rb-platformer', name: 'Platformer level', kind: 'worlds', w: W, h: H, draw: platformer },
  { id: 'rb-city-day', name: 'City street by day', kind: 'worlds', w: W, h: H, draw: cityDay },
  { id: 'rb-neon-night', name: 'Neon street at night', kind: 'worlds', w: W, h: H, draw: neonNight },
  { id: 'rb-suburb', name: 'Suburban street', kind: 'worlds', w: W, h: H, draw: suburb },
  { id: 'rb-park-pond', name: 'Park with a pond', kind: 'worlds', w: W, h: H, draw: parkPond },
  { id: 'rb-boardwalk', name: 'Beach boardwalk', kind: 'worlds', w: W, h: H, draw: boardwalk },
  { id: 'rb-train-platform', name: 'Train platform', kind: 'worlds', w: W, h: H, draw: trainPlatform },
  { id: 'rb-bus-stop-rain', name: 'Bus stop in the rain', kind: 'worlds', w: W, h: H, draw: busStop },
  { id: 'rb-rooftop-sunset', name: 'Rooftop at sunset', kind: 'worlds', w: W, h: H, draw: rooftop },
  { id: 'rb-harbour', name: 'Harbour with boats', kind: 'worlds', w: W, h: H, draw: harbour },
  { id: 'rb-market', name: 'Market street', kind: 'worlds', w: W, h: H, draw: market },
  { id: 'rb-lookout', name: 'Mountain road lookout', kind: 'worlds', w: W, h: H, draw: lookout },
  { id: 'rb-farm', name: 'Farm field with a barn', kind: 'worlds', w: W, h: H, draw: farm },
];

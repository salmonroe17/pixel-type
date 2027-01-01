// Six of the worlds in art-rooms-b.js pulled apart into their pieces: the dungeon corridor, the
// lava cave, the crystal cave, the boss arena, the throne room and the mine. PARTS are the
// pieces, each cropped tight and see-through outside itself; SCENES lists, back to front, where
// each piece sits so that stacking them gives the original picture again.
//
// A scene entry is { part, x, y } and may carry `dt`: seconds added to the time that piece is
// drawn at, which is how one piece placed twice keeps the two flames (or banners) out of step.
// Every piece also carries `ox`, `oy`: where its canvas sat in the world it was taken from.
import { Art, hex, hash, ART_FPS, T, HLT, star } from './art-kit.js';

const W = 240, H = 135;
const FL = T('#fff3a8', '#ffb02e', '#e8541c');
const IRON = hex('#1a1622'), GOLDC = hex('#e0a92e');

// ---------- shapes (the same helpers art-rooms-b.js draws with) ----------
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
const prof = (y0, amp, seed, step = 4, k = 0.03) => (x) => { const q = Math.floor(x / step) * step; return y0 - Math.round(amp * (0.6 * Math.sin(q * k + seed) + 0.4 * Math.sin(q * k * 2.7 + seed * 1.7))); };
function land(a, fn, c, lit, to = H, x0 = 0, x1 = W) { for (let x = x0; x < x1; x++) { const y = fn(x); a.rect(x, y, 1, Math.max(0, to - y), c); if (lit) a.put(x, y, lit); } }
const drift = (x0, f, slow, span = W + 60) => ((x0 + Math.floor(f / slow)) % span + span) % span - 40;
function water(a, x, y, w, h, [l, m, d], f, seed = 1, gap = 3) {
  a.rect(x, y, w, h, m); a.rect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), d);
  for (let j = 1, r = 0; j < h - 1; j += gap, r++) for (let i = 0; i < w; i += 7) { const k = hash(i + seed, r); if (k > 0.45) { const len = 2 + Math.floor(k * 4), sx = x + i + ((((f >> 3) + r) % 3) - 1) * 2; for (let q = 0; q < len; q++) if (sx + q >= x && sx + q < x + w) a.put(sx + q, y + j, j > h * 0.55 ? m : l); } }
}
function bricks(a, x, y, w, h, d, l, seed = 1, bw = 10, bh = 5, many = 0.2) {
  for (let j = 0, r = 0; j + bh <= h; j += bh, r++) for (let i = (r % 2) * (bw >> 1) - bw; i < w; i += bw) {
    const k = hash(i * 0.37 + seed, r * 1.3 + seed);
    if (k < many) { for (let q = Math.max(0, i); q < Math.min(w, i + bw); q++) a.put(x + q, y + j + bh - 1, d); if (i + bw - 1 >= 0 && i + bw - 1 < w) a.rect(x + i + bw - 1, y + j, 1, bh, d); } else if (l && k > 0.95) { for (let q = Math.max(0, i + 1); q < Math.min(w, i + bw - 2); q++) a.put(x + q, y + j, l); }
  }
}
function torch(a, x, y, f, k = 0) {
  const ph = (Math.floor(f / 3) + k) % 3;
  a.rect(x - 1, y, 5, 2, IRON); a.rect(x + 1, y + 2, 1, 4, IRON);
  const F = [[[0, -4, 3, 4], [1, -6, 1, 2]], [[0, -3, 3, 3], [0, -5, 2, 2]], [[0, -4, 3, 4], [2, -7, 1, 3]]][ph];
  for (const [dx, dy, w, h] of F) a.rect(x + dx, y + dy, w, h, FL[1]);
  a.rect(x, y - 1, 3, 1, FL[2]); a.rect(x + 1, y - 3, 1, 2, FL[0]); a.put(x + (ph === 1 ? 0 : 1), y - 4, FL[0]);
}
function fire(a, x, y, f, k = 0, F3 = FL) {
  const ph = (Math.floor(f / 3) + k) % 4, tip = [0, 1, -1, 2][ph];
  a.rect(x - 3, y - 4, 7, 4, F3[2]); a.rect(x - 2, y - 7, 5, 6, F3[1]); a.rect(x - 1 + (tip > 0 ? 1 : 0), y - 10 - (ph % 2), 2, 4, F3[1]);
  a.rect(x - 1, y - 4, 3, 3, F3[0]); a.put(x + (tip < 0 ? -1 : 0), y - 6, F3[0]); a.put(x - 3 + ph * 2, y - 12 - ph, F3[1]);
}
function glow(a, cx, cy, r, c1, c2, f, k = 0) { const b = (Math.floor(f / 3) + k) % 3 === 1 ? 1 : 0; disc(a, cx, cy, r + b, c2); disc(a, cx, cy, Math.floor(r * 0.55) + b, c1); }
function crystal(a, x, base, w, h, lean, [l, m, d], hl) {
  const tx = x + lean, hw = w >> 1;
  poly(a, [[x - hw, base], [x - hw + Math.round(lean * 0.6), base - h + hw + 1], [tx, base - h], [tx, base]], m);
  poly(a, [[x + hw, base], [x + hw + Math.round(lean * 0.6), base - h + hw + 1], [tx, base - h], [Math.min(tx, x), base]], d);
  a.line(x - hw, base - 1, x - hw + Math.round(lean * 0.6), base - h + hw + 1, l);
  if (hl) { a.put(tx, base - h, hl); a.put(tx - 1, base - h + 2, hl); }
}
const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };
// make a box see-through again
const clr = (a, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const px = x + i, py = y + j; if (px >= 0 && py >= 0 && px < a.w && py < a.h) a.px.fill(0, (py * a.w + px) * 4, (py * a.w + px) * 4 + 4); } };

// ---------- the piece maker ----------
// A piece is drawn where it stood in its world, on a full frame, and then cropped to its box
// [x, y, w, h]. `fn(a, f)` gets the painter and the frame number.
export const PARTS = [];
function P(id, box, name, layer, group, from, fn) {
  const [ox, oy, w, h] = box;
  PARTS.push({ id, name, kind: 'parts', layer, group, w, h, from, ox, oy, draw(t) {
    const a = new Art(W, H); fn(a, Math.floor(t * ART_FPS + 1e-6));
    if (w === W && h === H && !ox && !oy) return a.px;
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) { const sy = oy + y; if (sy < 0 || sy >= H) continue; const x0 = Math.max(0, -ox), x1 = Math.min(w, W - ox); if (x1 > x0) out.set(a.px.subarray((sy * W + ox + x0) * 4, (sy * W + ox + x1) * 4), (y * w + x0) * 4); }
    return out;
  } });
}
const FR = (n) => n / ART_FPS;   // frames as seconds, for `dt`

// ================= dungeon corridor =================
{
  const from = 'rb-dungeon', S = T('#66709a', '#3e4668', '#2a3050'), DK = hex('#0e0e1c'), FAR = hex('#171a30');
  const marks = (a) => bricks(a, 0, 13, W, 84, S[2], hex('#4a5278'), 3, 12, 6, 0.24);
  P('pa-dungeon-wall', [0, 0, 240, 97], 'Dungeon stone wall', 'far', 'buildings', from, (a) => {
    a.rect(0, 0, W, 97, S[1]); marks(a);
    a.rect(0, 0, W, 12, S[2]); a.rect(0, 12, W, 1, DK);
    for (let x = 6; x < W; x += 24) a.rect(x, 9, 12, 3, hex('#343a5c'));
  });
  P('pa-torch-glow', [43, 24, 41, 41], 'Torch glow on a wall', 'light', 'lights', from, (a, f) => glow(a, 63, 44, 19, hex('#7a6a78'), hex('#52506e'), f, 0));
  P('pa-dungeon-brick-marks', [0, 13, 240, 84], 'Dungeon brick marks', 'far', 'buildings', from, (a) => marks(a));
  P('pa-dungeon-floor', [0, 97, 240, 38], 'Dungeon slab floor', 'mid', 'ground', from, (a) => {
    a.rect(0, 97, W, 38, hex('#4a5278')); a.rect(0, 97, W, 2, S[0]); a.rect(0, 99, W, 1, S[2]);
    for (const [x, y, w] of [[30, 106, 44], [96, 112, 60], [170, 105, 40], [60, 120, 50], [140, 122, 70]]) a.rect(x, y, w, 1, S[1]);
    for (const [x, y] of [[74, 106], [120, 112], [96, 113], [110, 120], [170, 106]]) a.rect(x, y, 1, 6, S[1]);
  });
  P('pa-dungeon-archway', [181, 37, 55, 75], 'Dark archway with a far light', 'mid', 'buildings', from, (a, f) => {
    a.rect(184, 50, 38, 47, FAR); ell(a, 203, 50, 19, 12, FAR);
    a.rect(194, 64, 18, 33, hex('#262c4c')); ell(a, 203, 64, 9, 6, hex('#262c4c'));
    a.rect(199, 76, 8, 21, hex('#3a4268')); a.put(203, 80, FL[(f >> 3) % 2]);
    for (let y = 42; y < 97; y += 8) { a.rect(181, y, 3, 7, S[0]); a.rect(222, y, 3, 7, S[2]); }
    a.rect(184, 37, 38, 1, S[0]);
    poly(a, [[186, 97], [220, 97], [236, 112], [196, 112]], hex('#2f3658'));
  });
  P('pa-dungeon-pillar', [16, 13, 28, 97], 'Dungeon pillar', 'mid', 'structures', from, (a) => {
    const x = 18;
    poly(a, [[x + 12, 99], [x + 26, 110], [x + 14, 110], [x, 99]], S[2]);
    a.rect(x, 13, 12, 84, S[1]); a.rect(x, 13, 3, 84, S[0]); a.rect(x + 9, 13, 3, 84, S[2]);
    a.rect(x - 2, 13, 16, 4, S[0]); a.rect(x - 2, 16, 16, 1, S[2]); a.rect(x - 2, 92, 16, 6, S[0]); a.rect(x + 11, 93, 3, 5, S[2]); a.rect(x - 2, 97, 16, 1, DK);
    a.rect(x + 4, 40, 2, 1, S[2]); a.rect(x + 5, 41, 1, 5, S[2]);
  });
  P('pa-wall-torch', [61, 37, 5, 13], 'Wall torch', 'mid', 'lights', from, (a, f) => torch(a, 62, 44, f, 0));
  P('pa-dungeon-chain', [107, 13, 3, 24], 'Hanging chain', 'mid', 'props', from, (a) => {
    for (let y = 13; y < 34; y += 3) a.rect(108 + ((y / 3) & 1), y, 1, 2, DK);
    a.rect(107, 34, 3, 3, DK); a.put(108, 35, S[1]);
  });
  P('pa-dungeon-drip', [80, 14, 17, 96], 'Drip and puddle', 'near', 'water', from, (a, f) => {
    const d = f % 48; a.rect(84, 108, 9, 1, hex('#8aa0d8')); a.rect(86, 109, 6, 1, hex('#5a6aa8'));
    if (d < 14) a.rect(88, 14 + d * 7, 1, 2, hex('#b8c8f8')); else if (d < 20) { a.rect(82 - ((d - 14) >> 1), 107, 2, 1, hex('#b8c8f8')); a.rect(93 + ((d - 14) >> 1), 107, 2, 1, hex('#b8c8f8')); }
  });
  P('pa-dungeon-near-arch', [0, 0, 240, 135], 'Near arch frame, dark', 'front', 'foreground', from, (a) => {
    a.rect(0, 0, 8, H, DK); a.rect(232, 0, 8, H, DK); a.rect(0, 127, W, 8, DK);
    for (const [x, w, h] of [[8, 10, 4], [26, 6, 2], [204, 9, 3], [220, 12, 5], [120, 8, 2]]) a.rect(x, 127 - h, w, h, DK);
    a.rect(8, 0, 6, 5, DK); a.rect(226, 0, 6, 7, DK);
  });
}

// ================= lava cave =================
{
  const from = 'rb-lava-cave', DK = hex('#12070e'), R = T('#a8584a', '#4a202c', '#30121e'), L = T('#ffe066', '#ff8a1e', '#d8401a');
  P('pa-lava-cave-back', [0, 0, 240, 135], 'Lava cave dark', 'sky', 'skies', from, (a) => a.rect(0, 0, W, H, hex('#241020')));
  P('pa-lava-far-wall', [0, 33, 240, 102], 'Far cave wall, pale in the heat', 'far', 'rocks', from, (a) => land(a, prof(46, 14, 1.2, 8, 0.024), hex('#6a3440'), hex('#8a4a50')));
  P('pa-lava-mid-wall', [0, 58, 240, 77], 'Cave wall, dark red', 'far', 'rocks', from, (a) => land(a, prof(66, 10, 4.1, 6, 0.04), hex('#4c2232')));
  P('pa-lava-lake', [0, 86, 240, 49], 'Lava lake with crust', 'mid', 'water', from, (a, f) => {
    a.rect(0, 86, W, 8, hex('#86382c'));
    a.rect(0, 94, W, 41, L[1]); a.rect(0, 94, W, 2, L[0]); a.rect(0, 116, W, 19, L[2]);
    for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { const x = Math.floor(hash(i, r + 20) * W) + ((((f >> 3) + r) % 4) - 1) * 2, y = 99 + r * 6; a.rect(x, y, 5 + Math.floor(hash(i, r) * 8), 1, r > 2 ? L[1] : L[0]); }
    for (const [x, y, w] of [[60, 108, 16], [120, 103, 10], [150, 122, 22], [24, 124, 12]]) { a.rect(x, y, w, 2, hex('#7a1c1c')); a.rect(x + 1, y - 1, w - 3, 1, hex('#a82a1c')); }
  });
  P('pa-lava-rock-wall', [168, 0, 72, 94], 'Rock wall with a lip', 'mid', 'rocks', from, (a) => {
    poly(a, [[168, 0], [240, 0], [240, 94], [214, 94], [208, 60], [190, 52], [172, 30]], hex('#3a1826'));
    a.line(172, 30, 190, 52, R[0]); a.line(190, 52, 208, 60, R[0]); a.rect(208, 60, 1, 34, R[2]);
    for (const [x, y, w] of [[200, 20, 14], [214, 40, 12], [222, 70, 10]]) { a.rect(x, y, w, 1, R[2]); a.rect(x + w, y, 1, 4, R[2]); }
  });
  P('pa-lava-fall', [186, 52, 22, 45], 'Lava fall', 'mid', 'water', from, (a, f) => {
    a.rect(193, 52, 9, 44, L[1]); a.rect(193, 52, 2, 44, L[0]); a.rect(200, 52, 2, 44, L[2]);
    for (let y = 52 + ((f >> 1) % 6); y < 94; y += 6) { a.rect(196, y, 2, 3, L[0]); a.put(199, y + 2, L[0]); }
    const sp = (f >> 2) % 3; a.rect(188 - sp, 93 - sp, 3, 2, L[0]); a.rect(203 + sp, 93 - sp, 3, 2, L[0]); a.rect(190, 95, 15, 2, L[0]);
  });
  P('pa-lava-ledge', [0, 58, 68, 36], 'Rock ledge, lit from below', 'mid', 'rocks', from, (a) => {
    poly(a, [[0, 58], [34, 62], [58, 74], [66, 94], [0, 94]], hex('#3a1826')); a.line(0, 58, 34, 62, R[0]); a.line(34, 62, 58, 74, R[0]);
    poly(a, [[40, 78], [58, 76], [66, 94], [44, 94]], R[2]); a.rect(8, 72, 14, 1, R[2]); a.rect(22, 72, 1, 5, R[2]);
    a.rect(0, 92, 68, 2, hex('#c85a2a'));
  });
  P('pa-lava-bubble', [93, 101, 8, 6], 'Lava bubble', 'near', 'water', from, (a, f) => {
    const x = 96, y = 106, p = f % 40;
    if (p < 8) a.rect(x, y, 2, 1, L[0]); else if (p < 16) { a.rect(x - 1, y - 1, 4, 2, L[0]); a.put(x, y - 1, HLT); } else if (p < 22) { a.rect(x - 1, y - 2, 4, 3, L[0]); a.rect(x, y - 3, 2, 1, L[0]); a.put(x, y - 2, HLT); } else if (p < 26) { a.put(x - 3, y - 2, L[0]); a.put(x + 4, y - 2, L[0]); a.put(x, y - 5, L[0]); a.rect(x - 2, y, 6, 1, L[0]); }
  });
  P('pa-lava-embers', [70, 33, 117, 58], 'Rising embers', 'near', 'weather', from, (a, f) => {
    for (let i = 0; i < 7; i++) { const p = ((f >> 2) + i * 5) % 20, x = 70 + i * 19 + (p % 3); a.put(x, 90 - p * 3, p < 12 ? L[0] : L[1]); }
  });
  P('pa-lava-stalactites', [0, 0, 240, 26], 'Cave ceiling, teeth of rock', 'front', 'foreground', from, (a) => {
    a.rect(0, 0, W, 5, DK);
    for (const [x, w, h] of [[10, 12, 18], [34, 8, 10], [70, 14, 14], [104, 8, 8], [130, 10, 12], [160, 14, 22], [218, 12, 16]]) poly(a, [[x, 4], [x + w, 4], [x + (w >> 1) + 1, 4 + h]], DK);
  });
  P('pa-lava-boulder-left', [0, 108, 38, 27], 'Dark boulder, left', 'front', 'foreground', from, (a) => { poly(a, [[0, 112], [14, 108], [30, 120], [38, 135], [0, 135]], DK); a.line(2, 112, 14, 109, hex('#5a2420')); });
  P('pa-lava-boulder-right', [197, 114, 43, 21], 'Dark boulder, right', 'front', 'foreground', from, (a) => { poly(a, [[196, 135], [206, 120], [226, 114], [240, 118], [240, 135]], DK); a.line(207, 120, 226, 115, hex('#5a2420')); });
}

// ================= crystal cave =================
{
  const from = 'rb-crystal-cave', DK = hex('#0a0a20'), CY = T('#c8fbff', '#4cc8e8', '#1e6aa8'), MG = T('#ffd0f4', '#d85ad0', '#7a2a9a'), R = T('#5a6ab0', '#2a3064', '#1c2048');
  // the pool's corners are rounded by cutting them away; `cut(x)` is how deep at column x
  const poolCut = (x) => { const e = Math.abs(x - 186) / 40; return Math.round(5 * e * e * e); };
  P('pa-crystal-cave-back', [0, 0, 240, 135], 'Crystal cave dark', 'sky', 'skies', from, (a) => a.rect(0, 0, W, H, hex('#141838')));
  P('pa-crystal-far-wall', [0, 30, 240, 105], 'Far cave wall, pale blue', 'far', 'rocks', from, (a) => land(a, prof(34, 12, 2.2, 8, 0.02), hex('#34447c'), hex('#465a98')));
  P('pa-crystal-mid-wall', [0, 51, 240, 84], 'Cave wall, deep blue', 'far', 'rocks', from, (a) => land(a, prof(60, 9, 0.7, 6, 0.045), hex('#242c60')));
  P('pa-crystal-far-crystals', [96, 50, 82, 12], 'Far crystals', 'far', 'rocks', from, (a) => {
    for (const [x, y, c] of [[112, 58, CY], [120, 61, CY], [150, 55, MG], [176, 60, CY], [96, 62, MG]]) { a.rect(x, y - 5, 2, 5, c[2]); a.put(x, y - 5, c[1]); }
  });
  P('pa-crystal-floor', [0, 89, 240, 46], 'Crystal cave floor', 'mid', 'ground', from, (a) => {
    a.rect(0, 92, W, 43, R[1]); land(a, prof(92, 3, 5, 10, 0.05), R[1], R[0], 96);
    for (const [x, y, w] of [[90, 104, 20], [130, 112, 30], [60, 118, 16], [150, 100, 14]]) { a.rect(x, y, w, 1, R[2]); a.rect(x + w, y - 2, 1, 3, R[2]); }
    for (let x = 146; x < 228; x++) { const c = poolCut(x); a.rect(x, 103, 1, c, R[1]); a.rect(x, 113 - c, 1, c + 1, R[1]); }   // plain floor round the pool
  });
  P('pa-crystal-pool', [148, 99, 77, 19], 'Still cave pool', 'mid', 'water', from, (a, f) => {
    ell(a, 186, 108, 40, 9, R[2]); water(a, 150, 103, 72, 10, T('#9ae8ff', '#2a88b8', '#1c5a90'), f, 4);
    for (let x = 146; x < 228; x++) { const c = poolCut(x); clr(a, x, 103, 1, c); clr(a, x, 113 - c, 1, c + 1); }
    a.rect(160, 102, 52, 1, R[0]);
  });
  const gem = (id, box, name, ...args) => P(id, box, name, 'mid', 'rocks', from, (a) => crystal(a, ...args));
  gem('pa-crystal-pink-left', [24, 62, 16, 34], 'Pink crystal, leaning left', 34, 96, 10, 34, -8, MG);
  gem('pa-crystal-cyan-right', [70, 67, 14, 30], 'Cyan crystal, leaning right', 74, 97, 9, 30, 9, CY);
  gem('pa-crystal-cyan-tall', [37, 40, 15, 58], 'Tall cyan crystal', 45, 98, 12, 58, -3, CY, HLT);
  gem('pa-crystal-pink-tall', [54, 52, 15, 46], 'Tall pink crystal', 60, 98, 13, 46, 4, MG, HLT);
  gem('pa-crystal-cyan-short', [48, 80, 10, 20], 'Short cyan crystal', 52, 100, 8, 20, 1, CY);
  gem('pa-crystal-cyan-small', [18, 83, 10, 16], 'Small cyan crystal, leaning left', 24, 99, 7, 16, -5, CY);
  gem('pa-crystal-pink-small', [81, 86, 11, 14], 'Small pink crystal, leaning right', 84, 100, 7, 14, 6, MG);
  P('pa-crystal-rock-base', [14, 96, 107, 21], 'Rock base with a flat shadow', 'mid', 'rocks', from, (a) => {
    poly(a, [[14, 100], [22, 96], [90, 97], [98, 101], [104, 112], [76, 116], [20, 112]], R[2]); a.line(22, 96, 90, 97, R[0]);
    poly(a, [[62, 104], [100, 104], [120, 114], [80, 117]], hex('#161a40'));
  });
  gem('pa-crystal-cyan-shard', [193, 84, 9, 18], 'Cyan crystal shard', 196, 102, 7, 18, 4, CY);
  gem('pa-crystal-pink-shard', [200, 92, 8, 11], 'Pink crystal shard', 204, 103, 6, 11, -2, MG);
  P('pa-crystal-glint', [41, 43, 3, 3], 'Crystal glint', 'light', 'lights', from, (a, f) => { if ((f >> 3) % 6 === 0) star(a, 42, 44, HLT, CY[0]); });
  P('pa-crystal-motes', [106, 33, 85, 40], 'Motes of light', 'near', 'weather', from, (a, f) => {
    for (let i = 0; i < 9; i++) { const on = ((f >> 2) + i * 4) % 9; if (on < 5) a.put(100 + Math.floor(hash(i, 3) * 120), 30 + Math.floor(hash(i, 8) * 50) - (on >> 1), on < 2 ? CY[0] : CY[1]); }
  });
  P('pa-crystal-stalactites', [0, 0, 240, 33], 'Cave ceiling, stalactites', 'front', 'foreground', from, (a) => {
    a.rect(0, 0, W, 4, DK);
    for (const [x, w, h] of [[0, 14, 26], [20, 8, 12], [96, 10, 9], [150, 14, 16], [186, 8, 10], [222, 18, 30]]) poly(a, [[x, 3], [x + w, 3], [x + (w >> 1), 3 + h]], DK);
  });
  P('pa-crystal-stalagmites', [0, 109, 240, 26], 'Cave floor edge, stalagmites', 'front', 'foreground', from, (a) => {
    for (const [x, w, h] of [[0, 20, 22], [118, 14, 12], [214, 26, 26]]) poly(a, [[x, 135], [x + w, 135], [x + (w >> 1) - 2, 135 - h]], DK);
    a.rect(0, 130, W, 5, DK); a.line(8, 114, 2, 130, hex('#3a4a8a')); a.line(225, 110, 216, 130, hex('#3a4a8a'));
  });
}

// ================= boss arena =================
{
  const from = 'rb-boss-arena', S = T('#8a7aa8', '#4a3c66', '#2e2444'), DK = hex('#0e0a18'), RD = T('#ff7a6a', '#c8303e', '#7a1c34');
  P('pa-arena-wall', [0, 0, 240, 135], 'Arena back wall, plain', 'sky', 'skies', from, (a) => { a.rect(0, 0, W, H, hex('#221a36')); a.rect(0, 84, W, 2, hex('#3a3058')); });
  P('pa-arena-alcove', [22, 11, 19, 73], 'Tall wall alcove', 'far', 'buildings', from, (a) => { const x = 22; a.rect(x, 18, 18, 66, hex('#2e2648')); ell(a, x + 9, 18, 9, 7, hex('#2e2648')); a.rect(x, 18, 2, 66, hex('#3a3058')); });
  P('pa-arena-door-glow', [89, 49, 63, 63], 'Door glow, dim purple', 'light', 'lights', from, (a, f) => glow(a, 120, 80, 30, hex('#4a2a4a'), hex('#34244a'), f, 0));
  P('pa-arena-door', [100, 44, 41, 52], 'Great door with a pulsing seam', 'mid', 'buildings', from, (a, f) => {
    const pul = [0, 1, 2, 1][(f >> 3) % 4];
    a.rect(100, 56, 40, 40, S[2]); ell(a, 120, 56, 20, 12, S[2]); a.rect(103, 58, 34, 38, hex('#3a2c50')); ell(a, 120, 58, 17, 10, hex('#3a2c50'));
    a.rect(103, 58, 2, 38, S[1]); a.rect(103, 68, 34, 2, S[2]); a.rect(103, 84, 34, 2, S[2]);
    a.rect(119, 48, 2, 48, pul === 2 ? FL[0] : pul ? RD[0] : RD[1]); if (pul) { a.rect(118, 74, 4, 6, RD[0]); a.rect(119, 75, 2, 4, FL[0]); } else a.rect(118, 75, 4, 4, RD[2]);
    for (const x of [108, 130]) { a.rect(x, 62, 2, 2, S[0]); a.rect(x, 76, 2, 2, S[0]); a.rect(x, 90, 2, 2, S[0]); }
  });
  P('pa-arena-floor', [0, 96, 240, 39], 'Arena floor with a round ring', 'mid', 'ground', from, (a) => {
    a.rect(0, 96, W, 39, S[1]); a.rect(0, 96, W, 1, S[0]);
    ell(a, 120, 122, 96, 15, hex('#5a4a78')); ell(a, 120, 123, 84, 12, S[1]); ell(a, 120, 123, 80, 11, hex('#54446e'));
    for (const [x, y, w] of [[70, 118, 18], [150, 126, 24], [110, 114, 12]]) { a.rect(x, y, w, 1, S[2]); a.rect(x + w, y, 1, 3, S[2]); }
  });
  P('pa-arena-steps', [86, 96, 68, 8], 'Two door steps', 'mid', 'structures', from, (a) => {
    a.rect(92, 96, 56, 3, S[0]); a.rect(92, 99, 56, 1, S[2]); a.rect(86, 100, 68, 3, hex('#6a5a88')); a.rect(86, 103, 68, 1, S[2]);
  });
  P('pa-arena-pillar', [33, 0, 36, 112], 'Arena pillar', 'mid', 'structures', from, (a) => {
    const x = 36;
    poly(a, [[x + 14, 100], [x + 34, 112], [x + 18, 112], [x, 100]], S[2]);
    a.rect(x, 0, 14, 98, S[1]); a.rect(x, 0, 3, 98, S[0]); a.rect(x + 10, 0, 4, 98, S[2]); a.rect(x - 3, 92, 20, 7, S[0]); a.rect(x + 13, 93, 4, 6, S[2]); a.rect(x - 3, 99, 20, 1, DK);
    for (const y of [24, 50, 74]) a.rect(x, y, 14, 1, S[2]);
  });
  P('pa-red-banner', [53, 8, 14, 47], 'Red banner with a gold diamond', 'mid', 'props', from, (a, f) => {
    const bx = 54, w = (f >> 3) % 3;
    a.rect(bx - 1, 8, 14, 2, GOLDC); a.rect(bx, 10, 12, 38, RD[1]); a.rect(bx, 10, 2, 38, RD[0]); a.rect(bx + 9, 10, 3, 38, RD[2]);
    for (let i = 0; i < 12; i++) { const z = [0, 1, 2, 1][(i + w * 2) % 4] + (i < 6 ? i >> 1 : (11 - i) >> 1); a.rect(bx + i, 48, 1, 3 + z, i > 8 ? RD[2] : RD[1]); }
    poly(a, [[bx + 6, 20], [bx + 9, 26], [bx + 6, 32], [bx + 3, 26]], GOLDC); a.put(bx + 5, 24, HLT);
  });
  P('pa-brazier-glow', [62, 62, 25, 25], 'Brazier glow on a wall', 'light', 'lights', from, (a, f) => glow(a, 74, 74, 11, hex('#6a4a5a'), hex('#3e2e4e'), f, 0));
  P('pa-brazier', [69, 67, 11, 32], 'Standing brazier', 'mid', 'lights', from, (a, f) => {
    const x = 74; a.rect(x - 1, 86, 3, 12, IRON); a.rect(x - 4, 97, 9, 2, IRON); a.rect(x - 5, 82, 11, 4, hex('#5a4a3a')); a.rect(x - 5, 82, 11, 1, hex('#a88a5a')); fire(a, x, 82, f, 0);
  });
  const sparks = (a, f, ids) => { for (const i of ids) { const p = ((f >> 2) + i * 7) % 24, x = [74, 166][i % 2] + ((i * 5 + p) % 7) - 3; if (p < 18) a.put(x, 66 - p * 3, p < 9 ? FL[1] : RD[1]); } };
  P('pa-brazier-sparks-a', [71, 15, 7, 52], 'Brazier sparks, first set', 'near', 'weather', from, (a, f) => sparks(a, f, [0, 2, 4]));
  P('pa-brazier-sparks-b', [163, 15, 7, 52], 'Brazier sparks, second set', 'near', 'weather', from, (a, f) => sparks(a, f, [1, 3, 5]));
  P('pa-arena-foreground', [0, 100, 240, 35], 'Broken stubs and a dark lip', 'front', 'foreground', from, (a) => {
    a.rect(0, 129, W, 6, DK); poly(a, [[0, 104], [10, 100], [20, 108], [24, 135], [0, 135]], DK); poly(a, [[212, 135], [216, 112], [226, 106], [240, 110], [240, 135]], DK);
    a.rect(40, 125, 12, 4, DK); a.rect(180, 126, 9, 3, DK); a.line(1, 104, 10, 101, hex('#4a3c66')); a.line(217, 112, 226, 107, hex('#4a3c66'));
  });
}

// ================= throne room =================
{
  const from = 'rb-throne-room', S = T('#a4869a', '#5e4460', '#40304e'), DK = hex('#140c1c'), RD = T('#ff8a7a', '#c83a48', '#7c2038'), GD = T('#ffe27a', '#e0a92e', '#9a6a14'), FLR = T('#9c8294', '#6e5670', '#4c3a58');
  const cracks = (a) => { for (const [x, y, w] of [[20, 100, 30], [150, 110, 40], [40, 122, 36], [120, 98, 20]]) { a.rect(x, y, w, 1, FLR[2]); a.rect(x + w, y, 1, 5, FLR[2]); } };
  P('pa-throne-wall', [0, 0, 240, 90], 'Throne room wall', 'far', 'buildings', from, (a) => {
    a.rect(0, 0, W, 90, S[1]); bricks(a, 0, 0, W, 90, S[2], hex('#6a5070'), 7, 14, 7, 0.16);
    a.rect(0, 86, W, 4, S[2]); a.rect(0, 86, W, 1, hex('#6a5070'));
  });
  P('pa-throne-floor', [0, 90, 240, 45], 'Throne room floor', 'mid', 'ground', from, (a) => { a.rect(0, 90, W, 45, FLR[1]); a.rect(0, 90, W, 1, FLR[0]); cracks(a); });
  P('pa-tall-window', [28, 17, 23, 62], 'Tall arched window', 'far', 'buildings', from, (a) => {
    const x = 30;
    a.rect(x - 2, 26, 22, 52, S[2]); ell(a, x + 9, 26, 11, 9, S[2]);
    a.rect(x, 28, 18, 48, hex('#bfe4fa')); ell(a, x + 9, 28, 9, 7, hex('#bfe4fa')); a.rect(x, 21, 18, 22, hex('#8ec8f2')); ell(a, x + 9, 28, 9, 7, hex('#8ec8f2'));
    a.rect(x, 43, 18, 1, hex('#a6d6f6'));
    a.rect(x + 5, 21, 1, 55, S[2]); a.rect(x + 12, 21, 1, 55, S[2]); a.rect(x - 2, 76, 22, 3, S[0]); a.rect(x - 2, 78, 22, 1, S[2]);
  });
  // a shine that crosses the glass now and then (about once in 200 seconds), broken by the two bars
  P('pa-window-shine', [30, 33, 18, 3], 'Shine crossing a window', 'light', 'lights', from, (a, f) => {
    const x = 30, cx = drift(0, f, 12, 200); for (let i = 0; i < 12; i++) { const px = cx - 60 + i; if (px >= x && px < x + 18 && px !== x + 5 && px !== x + 12) a.rect(px, 33, 1, 3, HLT); }
  });
  P('pa-window-light', [44, 94, 44, 30], 'Slab of window light on a floor', 'light', 'lights', from, (a) => { const x = 30; poly(a, [[x + 14, 94], [x + 34, 94], [x + 58, 124], [x + 32, 124]], FLR[0]); });
  P('pa-throne-floor-cracks', [20, 98, 171, 29], 'Floor cracks', 'mid', 'ground', from, (a) => cracks(a));
  P('pa-red-carpet', [0, 104, 170, 12], 'Red carpet runner', 'mid', 'props', from, (a) => { a.rect(0, 104, 170, 12, RD[1]); a.rect(0, 104, 170, 1, GD[1]); a.rect(0, 115, 170, 1, GD[2]); a.rect(0, 112, 170, 3, RD[2]); });
  P('pa-throne-dais', [156, 88, 84, 28], 'Dais of three steps', 'mid', 'structures', from, (a) => {
    for (const [y, x, w] of [[100, 156, 84], [94, 164, 76], [88, 172, 68]]) { a.rect(x, y, w, 6, FLR[0]); a.rect(x, y, w, 1, hex('#c4aebc')); a.rect(x, y + 5, w, 1, FLR[2]); }
    a.rect(156, 106, 84, 10, FLR[1]); a.rect(156, 106, 84, 1, FLR[2]);
  });
  P('pa-dais-carpet', [156, 90, 46, 18], 'Carpet on the dais steps', 'mid', 'props', from, (a) => {
    a.rect(172, 90, 30, 10, RD[1]); a.rect(164, 96, 30, 8, RD[1]); a.rect(156, 102, 30, 6, RD[1]); a.rect(172, 90, 30, 1, RD[0]); a.rect(164, 96, 8, 1, RD[0]); a.rect(156, 102, 8, 1, RD[0]);
  });
  P('pa-throne-glow', [165, 27, 63, 63], 'Throne glow, soft mauve', 'light', 'lights', from, (a, f) => glow(a, 196, 58, 30, hex('#74567a'), hex('#684c6c'), f, 0));
  P('pa-throne', [180, 34, 45, 60], 'Gold throne', 'mid', 'props', from, (a) => {
    a.rect(184, 44, 24, 44, GD[1]); a.rect(184, 44, 2, 44, GD[0]); a.rect(205, 44, 3, 44, GD[2]); a.rect(184, 44, 24, 2, GD[0]);
    a.rect(188, 38, 16, 6, GD[1]); a.rect(188, 38, 16, 1, GD[0]); a.rect(192, 34, 8, 4, GD[1]); a.rect(192, 34, 8, 1, GD[0]);
    disc(a, 185, 41, 2, GD[0]); disc(a, 207, 41, 2, GD[1]); a.rect(194, 40, 4, 3, hex('#5ad8e8')); a.put(194, 40, HLT);
    a.rect(188, 48, 16, 28, RD[1]); a.rect(188, 48, 2, 28, RD[0]); a.rect(201, 48, 3, 28, RD[2]); for (const y of [56, 66]) { a.put(193, y, RD[2]); a.put(199, y, RD[2]); }
    a.rect(180, 70, 6, 18, GD[1]); a.rect(180, 70, 6, 2, GD[0]); a.rect(206, 70, 6, 18, GD[2]); a.rect(206, 70, 6, 2, GD[1]);
    a.rect(186, 76, 20, 6, RD[1]); a.rect(186, 76, 20, 2, RD[0]); a.rect(186, 82, 20, 6, GD[2]); a.rect(186, 82, 20, 1, GD[1]);
    poly(a, [[212, 88], [226, 94], [196, 94], [186, 88]], FLR[2]);
  });
  P('pa-blue-banner', [149, 18, 14, 44], 'Blue banner with a gold chevron', 'mid', 'props', from, (a, f) => {
    const bx = 150, w = (f >> 3) % 3;
    a.rect(bx - 1, 18, 14, 2, GD[1]); a.rect(bx, 20, 12, 36, hex('#3e6ec8')); a.rect(bx, 20, 2, 36, hex('#6a9cf0')); a.rect(bx + 9, 20, 3, 36, hex('#27488c'));
    for (let i = 0; i < 12; i++) a.rect(bx + i, 56, 1, 2 + [0, 1, 2, 1][(i + w * 2) % 4] + (i < 6 ? i >> 1 : (11 - i) >> 1), i > 8 ? hex('#27488c') : hex('#3e6ec8'));
    for (let i = 0; i < 4; i++) { a.rect(bx + 2 + i, 34 - i, 1, 2, GD[1]); a.rect(bx + 9 - i, 34 - i, 1, 2, GD[1]); }
  });
  P('pa-candle-stand', [167, 56, 7, 32], 'Standing candles', 'mid', 'lights', from, (a, f) => {
    const x = 170;
    a.rect(x, 66, 1, 22, GD[2]); a.rect(x - 2, 86, 5, 2, GD[2]); a.rect(x - 3, 64, 7, 2, GD[1]);
    for (const dx of [-3, 0, 3]) { a.rect(x + dx, 60, 1, 4, HLT); const p = ((f >> 2) + dx) % 3; a.rect(x + dx, 57 - (p === 1 ? 1 : 0), 1, 2 + (p === 1 ? 1 : 0), FL[1]); a.put(x + dx, 58, FL[0]); }
  });
  P('pa-throne-dust', [60, 84, 78, 25], 'Dust in window light', 'near', 'weather', from, (a, f) => {
    for (let i = 0; i < 8; i++) { const on = ((f >> 3) + i * 3) % 7; if (on < 4) a.put(52 + Math.floor(hash(i, 2) * 100), 84 + Math.floor(hash(i, 5) * 34) + on, HLT); }
  });
  P('pa-throne-near-pillar', [0, 0, 16, 135], 'Near pillar, dark', 'front', 'foreground', from, (a) => { a.rect(0, 0, 12, H, DK); a.rect(12, 0, 3, 10, DK); a.rect(10, 120, 6, 15, DK); });
  P('pa-curtain-swags', [0, 0, 240, 20], 'Curtain swags, dark', 'front', 'foreground', from, (a) => {
    a.rect(0, 0, W, 6, DK); for (let x = 12; x < W; x += 38) ell(a, x + 19, 6, 19, 7, DK);
    for (let x = 12; x < W; x += 38) a.rect(x - 1, 6, 3, 14, DK);
  });
  P('pa-throne-floor-lip', [0, 130, 240, 5], 'Dark floor lip', 'front', 'foreground', from, (a) => a.rect(0, 130, W, 5, DK));
}

// ================= mine with rails =================
{
  const from = 'rb-mine', R = T('#8e6c58', '#56403a', '#3a2a2c'), DK = hex('#120c10'), WD = T('#dca86a', '#9c6c3e', '#5e3e2a'), ST = T('#ccd4e2', '#828aa2', '#4a506a'), AU = T('#ffe27a', '#e0a92e', '#9a6a14');
  const marks = (a) => bricks(a, 0, 14, W, 86, R[2], R[0], 4, 22, 9, 0.16);
  const seam = (a, pts) => { for (const [x, y] of pts) { a.rect(x, y, 2, 1, AU[1]); a.put(x, y, AU[0]); } };
  P('pa-mine-wall', [0, 0, 240, 100], 'Mine rock wall', 'far', 'rocks', from, (a) => {
    a.rect(0, 0, W, 100, R[1]); marks(a);
    a.rect(0, 0, W, 12, R[2]); for (const [x, w, h] of [[30, 12, 6], [120, 10, 5], [186, 14, 7]]) poly(a, [[x, 11], [x + w, 11], [x + (w >> 1), 11 + h]], R[2]);
  });
  P('pa-lantern-glow', [82, 20, 37, 37], 'Lantern glow on rock', 'light', 'lights', from, (a, f) => glow(a, 100, 38, 17, hex('#92705a'), hex('#6c5044'), f, 0));
  P('pa-mine-rock-marks', [0, 14, 240, 81], 'Mine rock marks', 'far', 'rocks', from, (a) => marks(a));
  P('pa-mine-exit', [20, 36, 49, 64], 'Mine mouth with daylight', 'far', 'structures', from, (a) => {
    a.rect(20, 50, 48, 50, R[2]); ell(a, 44, 50, 24, 14, R[2]);
    a.rect(25, 52, 38, 48, hex('#e4f3fa')); ell(a, 44, 52, 19, 11, hex('#e4f3fa')); a.rect(25, 70, 38, 30, hex('#c4e2f2'));
    poly(a, [[25, 88], [36, 80], [50, 84], [63, 78], [63, 100], [25, 100]], hex('#a4cfbc')); a.rect(25, 94, 38, 6, hex('#8cbc9c'));
    a.rect(20, 50, 2, 50, R[0]);
  });
  P('pa-gold-seam-a', [120, 56, 12, 9], 'Gold seam, five flecks', 'mid', 'rocks', from, (a) => seam(a, [[122, 58], [126, 61], [120, 63], [130, 56], [128, 64]]));
  P('pa-gold-seam-b', [194, 66, 8, 7], 'Gold seam, three flecks', 'mid', 'rocks', from, (a) => seam(a, [[196, 66], [200, 70], [194, 72]]));
  P('pa-mine-floor', [0, 100, 240, 35], 'Mine floor', 'mid', 'ground', from, (a) => {
    a.rect(0, 100, W, 35, hex('#6c5248')); a.rect(0, 100, W, 1, R[0]); a.rect(0, 118, W, 17, R[1]);
    for (const [x, y, w] of [[90, 121, 14], [150, 125, 20], [40, 123, 10], [200, 120, 9]]) { a.rect(x, y, w, 1, R[2]); a.put(x + w + 2, y - 1, R[0]); }
  });
  P('pa-rail-track', [0, 103, 240, 10], 'Rail track with sleepers', 'mid', 'structures', from, (a) => {
    for (let x = 30; x < W; x += 12) { a.rect(x, 103, 5, 9, WD[1]); a.rect(x, 103, 5, 1, WD[0]); a.rect(x + 4, 104, 1, 8, WD[2]); }
    for (const y of [104, 110]) { a.rect(24, y, W - 24, 2, ST[1]); a.rect(24, y, W - 24, 1, ST[0]); a.rect(24, y + 2, W - 24, 1, R[2]); }
  });
  P('pa-timber-beam', [70, 13, 170, 6], 'Timber roof beam with bolts', 'mid', 'structures', from, (a) => { a.rect(70, 13, W - 70, 6, WD[1]); a.rect(70, 13, W - 70, 1, WD[0]); a.rect(70, 18, W - 70, 1, WD[2]); for (const x of [84, 148, 210]) { a.rect(x + 1, 14, 2, 2, IRON); a.rect(x + 4, 14, 2, 2, IRON); } });
  P('pa-timber-post', [84, 19, 23, 81], 'Timber post with a brace', 'mid', 'structures', from, (a) => {
    const x = 84; a.rect(x, 19, 7, 81, WD[1]); a.rect(x, 19, 2, 81, WD[0]); a.rect(x + 5, 19, 2, 81, WD[2]); limb(a, x + 7, 34, x + 20, 19, 3, WD[2]); a.rect(x + 2, 40, 1, 8, WD[2]); a.rect(x + 3, 70, 1, 6, WD[2]);
  });
  P('pa-hanging-lantern', [98, 19, 6, 21], 'Hanging lantern', 'mid', 'lights', from, (a, f) => {
    const x = 100, sw = (f >> 4) % 4 === 0 ? 1 : 0;
    a.rect(x, 19, 1, 12, IRON); a.rect(x - 2 + sw, 31, 5, 2, IRON); a.rect(x - 2 + sw, 33, 5, 6, IRON); a.rect(x - 1 + sw, 34, 3, 4, Math.floor(f / 3) % 4 ? hex('#ffe9a0') : FL[1]); a.rect(x - 2 + sw, 39, 5, 1, IRON);
  });
  P('pa-ore-cart', [165, 76, 49, 42], 'Ore cart heaped with gold', 'mid', 'vehicles', from, (a) => {
    poly(a, [[200, 112], [216, 118], [182, 118], [168, 112]], R[2]);
    for (const [x, y, c] of [[172, 80, 1], [178, 77, 0], [184, 79, 1], [190, 76, 1], [195, 80, 2], [181, 81, 2], [187, 82, 1]]) { a.rect(x, y, 5, 5, AU[c]); a.put(x, y, AU[0]); }
    poly(a, [[166, 84], [201, 84], [196, 101], [171, 101]], ST[1]); poly(a, [[190, 84], [201, 84], [196, 101], [190, 101]], ST[2]); a.rect(165, 83, 37, 2, ST[0]); a.rect(196, 83, 6, 2, ST[1]);
    for (const x of [176, 184]) a.rect(x, 86, 1, 14, ST[2]); a.put(169, 87, HLT); a.put(170, 92, ST[0]);
    for (const x of [174, 192]) { disc(a, x, 103, 3, IRON); a.put(x, 103, ST[0]); a.put(x - 1, 101, ST[1]); }
  });
  P('pa-gold-glint', [125, 59, 3, 3], 'Gold glint', 'light', 'lights', from, (a, f) => { if ((f >> 3) % 5 === 0) star(a, 126, 60, HLT, AU[0]); });
  P('pa-pickaxe', [132, 70, 18, 30], 'Pickaxe, leaning', 'near', 'props', from, (a) => {
    a.line(132, 99, 144, 72, WD[0]); a.line(133, 99, 145, 72, WD[2]); a.rect(139, 70, 10, 2, ST[1]); a.rect(137, 71, 3, 2, ST[0]); a.rect(148, 72, 2, 2, ST[2]);
  });
  P('pa-mine-crate', [108, 88, 20, 12], 'Wooden crate', 'near', 'props', from, (a) => {
    a.rect(108, 88, 14, 12, WD[1]); a.rect(108, 88, 14, 1, WD[0]); a.rect(119, 89, 3, 11, WD[2]); a.rect(108, 93, 14, 1, WD[2]); a.rect(122, 98, 6, 2, R[2]);
  });
  P('pa-falling-grit', [136, 8, 3, 85], 'Falling grit', 'near', 'weather', from, (a, f) => { const x = 136, p = f % 42; if (p < 14) { a.put(x, 14 + p * 6, R[0]); a.put(x + 2, 8 + p * 6, R[0]); } });
  P('pa-mine-near-wall', [0, 0, 22, 135], 'Near rock wall, dark', 'front', 'foreground', from, (a) => { poly(a, [[0, 0], [16, 0], [12, 40], [18, 80], [10, 112], [22, 135], [0, 135]], DK); a.line(13, 40, 18, 80, hex('#5a4038')); });
  P('pa-mine-floor-edge', [0, 123, 240, 12], 'Dark floor edge with a boulder', 'front', 'foreground', from, (a) => { poly(a, [[204, 135], [214, 126], [232, 124], [240, 128], [240, 135]], DK); a.rect(0, 131, W, 4, DK); a.line(214, 125, 232, 123, hex('#5a4038')); });
}

// ---------- the scenes, back to front ----------
// Each row is [piece id, shift x, shift y, dt]: the shift is from where the piece stood in its
// own world, so a piece used once is just its id.
const byId = new Map(PARTS.map((p) => [p.id, p]));
const scene = (id, name, rows) => ({ id, name, w: W, h: H, parts: rows.map((r) => { const [pid, dx = 0, dy = 0, dt = 0] = typeof r === 'string' ? [r] : r, p = byId.get(pid), e = { part: pid, x: p.ox + dx, y: p.oy + dy }; if (dt) e.dt = dt; return e; }) });

export const SCENES = [
  scene('rb-dungeon', 'Dungeon corridor', [
    'pa-dungeon-wall', 'pa-torch-glow', ['pa-torch-glow', 102, 0, FR(3)], 'pa-dungeon-brick-marks', 'pa-dungeon-floor', 'pa-dungeon-archway',
    'pa-dungeon-pillar', ['pa-dungeon-pillar', 114], 'pa-wall-torch', ['pa-wall-torch', 102, 0, FR(3)], 'pa-dungeon-chain', 'pa-dungeon-drip', 'pa-dungeon-near-arch',
  ]),
  scene('rb-lava-cave', 'Lava cave', [
    'pa-lava-cave-back', 'pa-lava-far-wall', 'pa-lava-mid-wall', 'pa-lava-lake', 'pa-lava-rock-wall', 'pa-lava-fall', 'pa-lava-ledge',
    'pa-lava-bubble', ['pa-lava-bubble', 44, 6, FR(13)], ['pa-lava-bubble', -14, 18, FR(27)], 'pa-lava-embers',
    'pa-lava-stalactites', 'pa-lava-boulder-left', 'pa-lava-boulder-right',
  ]),
  scene('rb-crystal-cave', 'Crystal cave', [
    'pa-crystal-cave-back', 'pa-crystal-far-wall', 'pa-crystal-mid-wall', 'pa-crystal-far-crystals', 'pa-crystal-floor', 'pa-crystal-pool',
    'pa-crystal-pink-left', 'pa-crystal-cyan-right', 'pa-crystal-cyan-tall', 'pa-crystal-pink-tall', 'pa-crystal-cyan-short', 'pa-crystal-cyan-small', 'pa-crystal-pink-small',
    'pa-crystal-rock-base', 'pa-crystal-cyan-shard', 'pa-crystal-pink-shard',
    'pa-crystal-glint', ['pa-crystal-glint', 22, 14, FR(40)], ['pa-crystal-glint', -16, 26, FR(32)], ['pa-crystal-glint', 41, 28, FR(24)], ['pa-crystal-glint', 158, 42, FR(16)],
    'pa-crystal-motes', 'pa-crystal-stalactites', 'pa-crystal-stalagmites',
  ]),
  scene('rb-boss-arena', 'Boss arena', [
    'pa-arena-wall', ...[0, 40, 80, 120, 160, 200].map((dx) => ['pa-arena-alcove', dx]), 'pa-arena-door-glow', 'pa-arena-door', 'pa-arena-floor', 'pa-arena-steps',
    'pa-arena-pillar', ['pa-arena-pillar', 154], 'pa-red-banner', ['pa-red-banner', 120, 0, FR(8)],
    'pa-brazier-glow', ['pa-brazier-glow', 92, 0, FR(6)], 'pa-brazier', ['pa-brazier', 92, 0, FR(6)], 'pa-brazier-sparks-a', 'pa-brazier-sparks-b', 'pa-arena-foreground',
  ]),
  scene('rb-throne-room', 'Throne room', [
    'pa-throne-wall', 'pa-throne-floor', 'pa-tall-window', ['pa-tall-window', 42], ['pa-tall-window', 84], 'pa-window-shine', ['pa-window-shine', 42, 0, 158],
    'pa-window-light', ['pa-window-light', 42], ['pa-window-light', 84], 'pa-throne-floor-cracks',
    'pa-red-carpet', 'pa-throne-dais', 'pa-dais-carpet', 'pa-throne-glow', 'pa-throne', 'pa-blue-banner', ['pa-blue-banner', 72, 0, FR(8)],
    'pa-candle-stand', ['pa-candle-stand', 48, 0, FR(8)], 'pa-throne-dust', 'pa-throne-near-pillar', 'pa-curtain-swags', 'pa-throne-floor-lip',
  ]),
  scene('rb-mine', 'Mine with rails', [
    'pa-mine-wall', 'pa-lantern-glow', ['pa-lantern-glow', 64, 0, FR(3)], ['pa-lantern-glow', 126, 0, FR(6)], 'pa-mine-rock-marks', 'pa-mine-exit',
    'pa-gold-seam-a', 'pa-gold-seam-b', 'pa-mine-floor', 'pa-rail-track', 'pa-timber-beam', 'pa-timber-post', ['pa-timber-post', 64], ['pa-timber-post', 126],
    'pa-hanging-lantern', ['pa-hanging-lantern', 64, 0, FR(16)], ['pa-hanging-lantern', 126, 0, FR(32)], 'pa-ore-cart',
    'pa-gold-glint', ['pa-gold-glint', 72, 9, FR(24)], ['pa-gold-glint', 53, 17, FR(32)], ['pa-gold-glint', 65, 16, FR(16)],
    'pa-pickaxe', 'pa-mine-crate', 'pa-falling-grit', ['pa-falling-grit', -66, 0, FR(21)], 'pa-mine-near-wall', 'pa-mine-floor-edge',
  ]),
];

// the same list under the name scripts/art-sheet.js reads
export const PIECES = PARTS;

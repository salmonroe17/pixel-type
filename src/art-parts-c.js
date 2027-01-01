// Six worlds from art-rooms-b.js pulled apart into their pieces: Desert ruins, Underwater reef,
// Pirate cove, Space station, Alien planet and Platformer level. Each piece is cropped tight and
// see-through outside itself. SCENES lists, back to front, where each piece sits to rebuild its world.
//
// A scene entry is { part, x, y } and may also carry:
//   dt:   seconds added to the time the piece is drawn at (the same piece on a different beat);
//   path: how the piece travels, in whole pixels. { dx: pixels a second (negative goes left),
//         step: move in jumps of this many pixels, wrap: start again after this many pixels,
//         lead: pixels already travelled at time 0, bounce: go this far, then come back }.
// placeAt(entry, t) works both out; drawScene(id, t) stacks a whole scene.
import { Art, hex, hash, ART_FPS, T, HLT, star } from './art-kit.js';

const W = 240, H = 135;
const FL = T('#fff3a8', '#ffb02e', '#e8541c');

// ---------- the painter: scene coordinates in, a cropped canvas out ----------
class Crop extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; }
  put(x, y, c, a = 1) { super.put(Math.round(x) - this.ox, Math.round(y) - this.oy, c, a); }
}
// a colour that is cleared at the end: holes that the scene used to paint with sky or sand
const KEY = [1, 255, 2];
function unkey(a) { const d = a.px; for (let p = 0; p < d.length; p += 4) if (d[p] === 1 && d[p + 1] === 255 && d[p + 2] === 2) d[p + 3] = d[p] = d[p + 1] = d[p + 2] = 0; }

export const PARTS = [];
// box is [x, y, w, h]: where the piece sits in its own world, and its size
function P(id, name, layer, group, from, box, paint, keyed) {
  const [bx, by, w, h] = box;
  PARTS.push({ id, name, kind: 'parts', layer, group, w, h, from, home: [bx, by], paint, keyed,
    draw(t) { const a = new Crop(w, h, bx, by); paint(a, Math.floor(t * ART_FPS)); if (keyed) unkey(a); return a.px; } });
}

// ---------- shapes (copied from art-rooms-b.js) ----------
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
function stars(a, pts, f, c = HLT, c2) { pts.forEach(([x, y], i) => { const on = ((f >> 3) + i * 3) % 7; if (on === 0 && c2) star(a, x, y, c, c2); else if (on !== 3) a.put(x, y, c); }); }
// a flock in two held wing shapes, drawn in place; the scene carries it across
function flock(a, f, x, y, c, n) {
  for (let i = 0; i < n; i++) { const bx = x + i * 13, by = y + i * 4 + (((f >> 4) + i) % 2), up = ((f >> 2) + i) % 2; a.put(bx, by, c); a.put(bx - 1, by - (up ? 1 : 0), c); a.put(bx + 1, by - (up ? 1 : 0), c); a.put(bx - 2, by + (up ? -1 : 1), c); a.put(bx + 2, by + (up ? -1 : 1), c); }
}
function water(a, x, y, w, h, [l, m, d], f, seed = 1, gap = 3) {
  a.rect(x, y, w, h, m); a.rect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), d);
  for (let j = 1, r = 0; j < h - 1; j += gap, r++) for (let i = 0; i < w; i += 7) { const k = hash(i + seed, r); if (k > 0.45) { const len = 2 + Math.floor(k * 4), sx = x + i + ((((f >> 3) + r) % 3) - 1) * 2; for (let q = 0; q < len; q++) if (sx + q >= x && sx + q < x + w) a.put(sx + q, y + j, j > h * 0.55 ? m : l); } }
}
function orbc(a, cx, cy, r, [l, m, d]) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, x + y < -r * 0.7 ? l : x + y > r * 0.7 ? d : m); }
const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };

// =====================================================================================
// Desert ruins
// =====================================================================================
{
  const FROM = 'rb-desert-ruins', S = T('#f8e2b0', '#d4aa70', '#9c704a'), DK = hex('#341a1c'), D = T('#f8d48c', '#e8b060', '#c08440'), CG = T('#9ad070', '#4c9a4c', '#2c6a40');
  P('pc-desert-sky', 'Desert sky, hot afternoon', 'sky', 'skies', FROM, [0, 0, 240, 135], (a) => sky(a, [[24, '#f59a52'], [22, '#f9b668'], [22, '#fcd088'], [67, '#fde6b4']]));
  P('pc-desert-sun', 'Pale desert sun', 'sky', 'sun-moon', FROM, [171, 29, 31, 31], (a) => { disc(a, 186, 44, 15, hex('#fdeec4')); disc(a, 186, 44, 11, hex('#fffbe0')); });
  const mesa = (x, y, w, c) => (a) => { a.rect(x, y, w, 40, hex(c)); a.rect(x + 3, y - 3, w - 8, 3, hex(c)); a.rect(x + w - 6, y, 6, 40, hex('#e6a680')); };
  P('pc-desert-mesa', 'Far mesa', 'far', 'mountains', FROM, [96, 63, 40, 43], mesa(96, 66, 40, '#f2c49c'));
  P('pc-desert-mesa-wide', 'Far mesa, wide', 'far', 'mountains', FROM, [150, 69, 56, 43], mesa(150, 72, 56, '#f2c49c'));
  P('pc-desert-mesa-small', 'Far mesa, small', 'far', 'mountains', FROM, [0, 67, 30, 43], mesa(0, 70, 30, '#f2c49c'));
  P('pc-desert-mesa-dusky', 'Far mesa, dusky', 'far', 'mountains', FROM, [210, 59, 30, 43], mesa(210, 62, 30, '#ebb088'));
  P('pc-far-dunes', 'Far dunes', 'far', 'ground', FROM, [0, 84, 240, 51], (a) => {
    land(a, prof(88, 4, 1, 4, 0.02), D[0]); land(a, prof(92, 4, 1, 4, 0.02), D[1]);
    for (const [x, y, w] of [[90, 100, 14], [130, 96, 10]]) a.rect(x, y, w, 1, D[2]);
  });
  P('pc-near-dunes', 'Near dunes', 'mid', 'ground', FROM, [0, 101, 240, 34], (a) => {
    land(a, prof(106, 6, 3.4, 3, 0.022), D[0]); land(a, prof(109, 6, 3.4, 3, 0.022), D[1]);
    for (const [x, y, w] of [[60, 122, 18], [100, 128, 12]]) a.rect(x, y, w, 1, D[2]);
  });
  P('pc-sand-bank', 'Sand bank, shaded', 'mid', 'ground', FROM, [120, 107, 120, 28], (a) => { poly(a, [[120, 135], [170, 112], [210, 108], [240, 116], [240, 135]], D[2]); a.line(120, 134, 170, 111, D[0]); a.line(170, 111, 210, 107, D[0]); });
  const col = (a, x, top, base) => { poly(a, [[x + 8, base], [x + 26, base + 8], [x + 16, base + 8], [x, base]], D[2]); a.rect(x, top, 8, base - top, S[1]); a.rect(x, top, 2, base - top, S[0]); a.rect(x + 6, top, 2, base - top, S[2]); for (let y = top + 8; y < base - 4; y += 9) a.rect(x, y, 8, 1, S[2]); a.rect(x - 2, base - 3, 12, 3, S[0]); a.rect(x + 8, base - 2, 2, 2, S[2]); };
  P('pc-column-cracked', 'Sandstone column, cracked', 'mid', 'buildings', FROM, [26, 56, 27, 56], (a) => { col(a, 28, 56, 104); a.rect(32, 70, 1, 6, S[2]); a.rect(33, 75, 2, 1, S[2]); });
  P('pc-column', 'Sandstone column', 'mid', 'buildings', FROM, [50, 56, 27, 56], (a) => col(a, 52, 56, 104));
  P('pc-lintel', 'Carved stone lintel', 'mid', 'buildings', FROM, [24, 48, 40, 8], (a) => {
    a.rect(24, 48, 40, 8, S[1]); a.rect(24, 48, 40, 2, S[0]); a.rect(60, 50, 4, 6, S[2]); a.rect(24, 55, 40, 1, S[2]); a.rect(26, 53, 36, 1, S[2]);
    for (let x = 28; x < 60; x += 6) a.rect(x, 51, 3, 1, S[2]);
  });
  P('pc-column-broken', 'Broken column', 'mid', 'buildings', FROM, [80, 78, 27, 36], (a) => { col(a, 82, 80, 106); a.rect(82, 78, 8, 2, S[0]); a.put(89, 78, KEY); a.put(88, 78, KEY); a.put(89, 79, KEY); }, 1);
  const block = (x, y, w, h) => (a) => { a.rect(x + 3, y + h, w + 4, 2, D[2]); a.rect(x, y, w, h, S[1]); a.rect(x, y, w, 1, S[0]); a.rect(x + w - 2, y + 1, 2, h - 1, S[2]); };
  P('pc-fallen-block', 'Fallen stone block', 'near', 'props', FROM, [96, 106, 19, 8], block(96, 106, 12, 6));
  P('pc-fallen-block-mid', 'Fallen stone block, medium', 'near', 'props', FROM, [70, 110, 16, 7], block(70, 110, 9, 5));
  P('pc-fallen-block-small', 'Fallen stone block, small', 'near', 'props', FROM, [106, 100, 14, 6], block(106, 100, 7, 4));
  P('pc-cactus', 'Cactus in flower', 'mid', 'plants', FROM, [158, 88, 26, 30], (a) => {
    poly(a, [[170, 112], [186, 118], [178, 118], [164, 112]], D[2]);
    a.rect(164, 90, 6, 22, CG[1]); a.rect(164, 90, 2, 22, CG[0]); a.rect(168, 91, 2, 21, CG[2]); a.rect(165, 89, 4, 1, CG[1]);
    a.rect(158, 98, 3, 6, CG[1]); a.rect(158, 98, 1, 6, CG[0]); a.rect(158, 103, 6, 2, CG[1]); a.rect(173, 94, 3, 6, CG[2]); a.rect(170, 99, 6, 2, CG[2]); a.put(166, 88, hex('#ff7a9a'));
  });
  // drawn hopping in place at x 120; the scene rolls it right to left
  P('pc-tumbleweed', 'Tumbleweed, hopping', 'near', 'plants', FROM, [117, 118, 7, 10], (a, f) => {
    const tx = 120, ty = 124 - [0, 2, 3, 2][(f >> 1) % 4];
    disc(a, tx, ty, 3, hex('#8a5a34')); a.put(tx - 1, ty - 1, D[0]); a.put(tx + 1, ty + 1, DK); a.put(tx - 2, ty + 1, D[0]); a.put(tx + 1, ty - 2, DK);
  });
  P('pc-blowing-sand', 'Blowing sand', 'mid', 'weather', FROM, [100, 95, 134, 11], (a, f) => { for (let i = 0; i < 6; i++) { const p = ((f >> 2) + i * 3) % 12; a.rect(100 + i * 22 + p * 2, 97 + (i % 3) * 4 - (p >> 2), 4 - (p >> 2), 1, HLT); } });
  P('pc-desert-birds', 'Two desert birds', 'far', 'animals', FROM, [98, 23, 18, 8], (a, f) => flock(a, f, 100, 24, hex('#6a3a30'), 2));
  P('pc-desert-rock-left', 'Dark rock, left corner', 'front', 'foreground', FROM, [0, 114, 40, 21], (a) => { poly(a, [[0, 118], [16, 114], [30, 122], [40, 135], [0, 135]], DK); a.line(1, 117, 16, 114, hex('#8a4a30')); });
  P('pc-desert-rock-right', 'Dark rock, right corner', 'front', 'foreground', FROM, [198, 121, 42, 14], (a) => { poly(a, [[196, 135], [210, 126], [232, 122], [240, 124], [240, 135]], DK); a.line(211, 125, 232, 121, hex('#8a4a30')); });
  P('pc-desert-front-edge', 'Dark ground edge', 'front', 'foreground', FROM, [0, 132, 240, 3], (a) => a.rect(0, 132, W, 3, DK));
  P('pc-dry-grass', 'Dry grass tuft, dark', 'front', 'foreground', FROM, [42, 124, 6, 9], (a) => { a.line(44, 132, 42, 124, DK); a.line(44, 132, 47, 126, DK); });
}

// =====================================================================================
// Underwater reef
// =====================================================================================
{
  const FROM = 'rb-reef', DK = hex('#0a1c3a'), SD = T('#f4e6b0', '#d8c488', '#a89a78'), PK = T('#ffc0d0', '#f0688c', '#a83a6c'), OR = T('#ffd08a', '#f58a3c', '#b8502c'), PU = T('#d8b0ff', '#9a64e0', '#5c3aa0'), KG = T('#8ae08a', '#3aa86a', '#1e6e5c');
  P('pc-reef-water', 'Open water, light to deep', 'sky', 'skies', FROM, [0, 0, 240, 135], (a) => sky(a, [[12, '#86e4ea'], [22, '#3cb8d8'], [26, '#2692c6'], [30, '#1e6eac'], [45, '#1a508c']]));
  P('pc-surface-shimmer', 'Surface shimmer', 'sky', 'water', FROM, [0, 2, 240, 7], (a, f) => { for (let i = 0; i < 14; i++) { const x = i * 18 + ((((f >> 3) + i) % 3) - 1) * 3; a.rect(x, 2 + (i % 3) * 3, 8 + (i % 2) * 4, 1, hex('#e8fbff')); } });
  P('pc-far-reef-ridge', 'Far sea ridge with spires', 'far', 'mountains', FROM, [0, 75, 240, 60], (a) => {
    land(a, prof(84, 10, 0.6, 8, 0.03), hex('#2a7cb4'), hex('#3a90c4'));
    for (const [x, h] of [[120, 14], [128, 9], [176, 12], [60, 10]]) { a.rect(x, 90 - h, 2, h, hex('#2a7cb4')); a.rect(x + 2, 92 - h, 1, 3, hex('#2a7cb4')); }
  });
  P('pc-near-reef-ridge', 'Sea ridge, deeper blue', 'far', 'mountains', FROM, [0, 92, 240, 43], (a) => land(a, prof(98, 7, 3.2, 6, 0.05), hex('#1e5e9a')));
  P('pc-sea-floor', 'Sandy sea floor', 'mid', 'ground', FROM, [0, 110, 240, 25], (a) => {
    a.rect(0, 112, W, 23, SD[1]); land(a, prof(112, 2, 1, 12, 0.05), SD[1], SD[0], 116); a.rect(0, 124, W, 11, SD[2]);
    for (const [x, y, w] of [[110, 118, 16], [140, 121, 10], [176, 117, 14], [96, 127, 20], [150, 129, 14]]) a.rect(x, y, w, 1, y > 123 ? SD[1] : SD[2]);
  });
  P('pc-reef-rock', 'Reef rock', 'mid', 'rocks', FROM, [8, 88, 108, 34], (a) => {
    poly(a, [[8, 116], [16, 96], [40, 88], [72, 92], [92, 104], [98, 116]], hex('#4a5a8c')); a.line(16, 96, 40, 88, hex('#7a8cc0')); a.line(40, 88, 72, 92, hex('#7a8cc0')); poly(a, [[64, 100], [92, 104], [98, 116], [70, 116]], hex('#34406c'));
    poly(a, [[98, 116], [118, 122], [60, 122], [50, 116]], SD[2]);
  });
  P('pc-brain-coral', 'Pink brain coral', 'mid', 'plants', FROM, [26, 72, 21, 21], (a) => { orbc(a, 36, 82, 10, PK); for (const [x, y, w] of [[30, 78, 6], [34, 84, 8], [40, 80, 4], [31, 88, 5]]) a.rect(x, y, w, 1, PK[2]); });
  const stag = (x, h, k) => (a) => { a.rect(x, 92 - h, 3, h, OR[1]); a.rect(x, 92 - h, 1, h, OR[0]); a.rect(x - 6, 92 - h + 8, 6, 2, OR[1]); a.rect(x - 6, 92 - h + 2, 2, 6, OR[1]); a.rect(x - 6, 92 - h + 2, 1, 6, OR[0]); a.rect(x + 3, 92 - h + 12 - k * 4, 6, 2, OR[2]); a.rect(x + 7, 92 - h + 5 - k * 2, 2, 7, OR[2]); a.put(x + 1, 92 - h - 1, OR[0]); a.put(x - 6, 92 - h + 1, OR[0]); };
  P('pc-branch-coral-tall', 'Orange branch coral, tall', 'mid', 'plants', FROM, [52, 65, 15, 27], stag(58, 26, 0));
  P('pc-branch-coral', 'Orange branch coral', 'mid', 'plants', FROM, [60, 73, 15, 19], stag(66, 18, 1));
  P('pc-sea-fan', 'Purple sea fan', 'mid', 'plants', FROM, [70, 83, 25, 22], (a) => { for (let i = -3; i <= 3; i++) { a.line(82, 104, 82 + i * 4, 84 + Math.abs(i) * 3, i > 0 ? PU[2] : PU[1]); } a.rect(72, 90, 20, 1, PU[1]); a.rect(75, 95, 14, 1, PU[2]); a.put(70, 93, PU[0]); a.put(82, 83, PU[0]); });
  P('pc-tube-sponges', 'Yellow tube sponges', 'mid', 'plants', FROM, [18, 86, 9, 12], (a) => { for (const [x, h] of [[18, 12], [23, 8]]) { a.rect(x, 98 - h, 4, h, hex('#ffe066')); a.rect(x, 98 - h, 1, h, HLT); a.rect(x + 3, 98 - h, 1, h, hex('#c89a2e')); a.rect(x + 1, 98 - h, 2, 1, hex('#8a5a1c')); } });
  P('pc-anemone', 'Red anemone, swaying', 'mid', 'animals', FROM, [45, 100, 11, 13], (a, f) => { const sw = (f >> 3) % 4; a.rect(46, 108, 10, 5, hex('#e8484e')); a.rect(46, 108, 10, 1, hex('#ff8a7a')); for (let i = 0; i < 5; i++) { const dx = [0, 1, 0, -1][(sw + i) % 4]; a.rect(46 + i * 2, 103, 1, 5, hex('#ff8a7a')); a.rect(46 + i * 2 + dx, 100, 1, 3, HLT); } });
  P('pc-starfish', 'Starfish', 'near', 'animals', FROM, [110, 117, 5, 5], (a) => { for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, 1], [0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(112 + dx, 119 + dy, OR[1]); a.put(112, 119, OR[0]); });
  const weed = (x, h, k) => (a, f) => { for (let j = 0; j < h; j += 4) { const dx = [0, 1, 2, 1, 0, -1][((j >> 2) + ((f >> 4) + k) % 2 * 2) % 6]; a.rect(x + dx, 116 - j - 4, 2, 4, KG[1]); a.put(x + dx, 116 - j - 4, KG[0]); a.put(x + dx + 2, 116 - j - 2, KG[2]); } };
  P('pc-sea-weed-short', 'Sea weed, short', 'mid', 'plants', FROM, [177, 92, 6, 24], weed(178, 22, 1));
  P('pc-sea-weed', 'Sea weed', 'mid', 'plants', FROM, [205, 84, 6, 32], weed(206, 32, 0));
  P('pc-sea-weed-tall', 'Sea weed, tall', 'mid', 'plants', FROM, [189, 76, 6, 40], weed(190, 40, 0));
  P('pc-sea-weed-giant', 'Sea weed, very tall', 'mid', 'plants', FROM, [197, 60, 6, 56], weed(198, 54, 1));
  // the school swims in place with its first fish at x 105; the scene carries it right to left
  P('pc-fish-school', 'School of orange fish', 'mid', 'animals', FROM, [105, 42, 50, 21], (a, f) => { for (let i = 0; i < 6; i++) { const x = 150 - i * 9, y = 50 + [0, 6, -4, 9, 3, -7][i] + (((f >> 3) + i) % 2); a.rect(x, y, 4, 2, OR[1]); a.put(x, y, OR[0]); a.rect(x + 4, y - 1 + ((f >> 2) % 2), 1, 3, OR[2]); a.put(x + 1, y, HLT); } });
  P('pc-striped-fish', 'Yellow striped fish, idling', 'mid', 'animals', FROM, [150, 73, 15, 7], (a, f) => { const bx = 150 + [0, 1, 2, 3, 2, 1][(f >> 4) % 6]; a.rect(bx, 74, 10, 5, hex('#ffe066')); a.rect(bx + 1, 73, 7, 1, hex('#ffe066')); a.rect(bx + 1, 79, 7, 1, hex('#c89a2e')); a.rect(bx + 3, 73, 2, 7, hex('#2a4a8a')); a.rect(bx + 10, 74 + ((f >> 3) % 2), 2, 4, hex('#c89a2e')); a.put(bx + 1, 75, DK); });
  P('pc-bubbles', 'Rising bubbles', 'mid', 'weather', FROM, [37, 16, 4, 56], (a, f) => { const x = 38; for (let q = 0; q < 3; q++) { const p = ((f >> 1) + q * 11) % 34, y = 70 - p * 2, xx = x + [0, 1, 0, -1][p % 4]; if (y > 14) { a.put(xx, y, hex('#d8f8ff')); if (q === 0) { a.put(xx + 1, y, hex('#d8f8ff')); a.put(xx, y + 1, hex('#8ad8f0')); a.put(xx + 1, y + 1, hex('#8ad8f0')); } } } });
  P('pc-reef-rock-left', 'Dark rock, left corner', 'front', 'foreground', FROM, [0, 106, 27, 29], (a) => { poly(a, [[0, 106], [10, 110], [22, 124], [26, 135], [0, 135]], DK); });
  P('pc-reef-rock-right', 'Dark rock, right corner', 'front', 'foreground', FROM, [207, 111, 33, 24], (a) => { poly(a, [[206, 135], [214, 122], [230, 112], [240, 110], [240, 135]], DK); });
  P('pc-reef-front-edge', 'Dark sea floor edge', 'front', 'foreground', FROM, [0, 132, 240, 3], (a) => a.rect(0, 132, W, 3, DK));
  const kelp = (x, h) => (a, f) => { for (let j = 0; j < h; j += 5) a.rect(x + [0, 1, 2, 1][(j / 5 + ((f >> 4) % 2)) % 4 | 0], 124 - j - 5, 3, 5, DK); };
  P('pc-dark-kelp', 'Dark kelp strand', 'front', 'foreground', FROM, [228, 54, 5, 70], kelp(228, 70));
  P('pc-dark-kelp-tall', 'Dark kelp strand, tall', 'front', 'foreground', FROM, [236, 34, 4, 90], kelp(236, 90));
}

// =====================================================================================
// Pirate cove
// =====================================================================================
{
  const FROM = 'rb-pirate-cove', DK = hex('#0e2030'), RK = T('#b8a4a8', '#7c6a7c', '#52465e'), SD = T('#fbeab8', '#e8cc8c', '#c0a068'), WD = T('#c08a54', '#7e4e30', '#4e2e26'), SEA = T('#d4faf4', '#2eacbc', '#1e80a0'), G = T('#a4e06a', '#4cae4a', '#2a7444');
  P('pc-cove-sky', 'Clear blue sky', 'sky', 'skies', FROM, [0, 0, 240, 135], (a) => sky(a, [[22, '#2894d6'], [22, '#48b0e4'], [20, '#84cdee'], [71, '#c2eaf6']]));
  P('pc-cove-cloud', 'White cloud', 'sky', 'clouds', FROM, [100, 16, 38, 7], (a) => cloud(a, 100, 20, 38, hex('#ffffff'), hex('#cfe6f6'), 0));
  P('pc-cove-cloud-small', 'White cloud, small', 'sky', 'clouds', FROM, [100, 32, 24, 7], (a) => cloud(a, 100, 36, 24, hex('#ffffff'), hex('#cfe6f6'), 1));
  P('pc-far-headland', 'Far headland, pale', 'far', 'mountains', FROM, [122, 61, 118, 21], (a) => { poly(a, [[120, 82], [140, 70], [168, 66], [188, 72], [240, 60], [240, 82]], hex('#a4d4e4')); poly(a, [[196, 82], [214, 70], [240, 66], [240, 82]], hex('#8cc4da')); });
  P('pc-cove-sea', 'Turquoise sea', 'mid', 'water', FROM, [0, 82, 240, 53], (a, f) => { water(a, 0, 82, W, 53, SEA, f, 2, 5); a.rect(0, 82, W, 1, hex('#8cdce4')); });
  P('pc-pirate-ship', 'Sailing ship at anchor', 'mid', 'vehicles', FROM, [132, 33, 74, 84], (a, f) => {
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
  });
  // the arch is a real hole here; the scene used to paint sky and sea into it
  P('pc-rock-arch', 'Sea cliff with an arch', 'mid', 'rocks', FROM, [0, 21, 85, 91], (a) => {
    poly(a, [[0, 26], [30, 22], [58, 30], [78, 50], [84, 88], [76, 108], [0, 112]], RK[1]); poly(a, [[54, 36], [78, 50], [84, 88], [76, 108], [60, 108], [66, 70]], RK[2]);
    poly(a, [[0, 26], [30, 22], [58, 30], [64, 36], [30, 30], [0, 34]], G[1]); a.line(0, 25, 30, 21, G[0]); a.line(30, 21, 58, 29, G[0]); for (const x of [8, 24, 40, 52]) a.rect(x, 31 + (x >> 4), 2, 3, G[1]);
    a.rect(26, 62, 26, 50, KEY); ell(a, 39, 62, 13, 10, KEY); a.rect(28, 64, 2, 40, RK[2]); a.rect(26, 62, 2, 44, RK[2]);
    for (const [x, y, w] of [[6, 46, 14], [60, 60, 10], [8, 76, 12], [62, 90, 12]]) { a.rect(x, y, w, 1, RK[2]); a.rect(x, y + 1, 1, 4, RK[2]); a.rect(x + 2, y - 1, w - 4, 1, RK[0]); }
  }, 1);
  P('pc-beach', 'Sandy beach', 'mid', 'ground', FROM, [0, 101, 146, 34], (a) => {
    poly(a, [[0, 104], [60, 102], [104, 108], [132, 120], [146, 135], [0, 135]], SD[1]); a.line(0, 103, 60, 101, SD[0]); a.line(60, 101, 104, 107, SD[0]); a.line(104, 107, 132, 119, SD[0]);
    poly(a, [[40, 124], [110, 126], [140, 135], [30, 135]], SD[2]);
  });
  P('pc-surf-foam', 'Surf foam', 'mid', 'water', FROM, [106, 110, 40, 19], (a, f) => { const fo = (f >> 3) % 2; for (let i = 0; i < 5; i++) a.rect(106 + i * 8 + fo * 2, 110 + i * 5 - (i > 2 ? 2 : 0), 6, 1, hex('#ffffff')); });
  P('pc-palm', 'Leaning palm tree', 'mid', 'trees', FROM, [84, 55, 40, 54], (a) => {
    limb(a, 92, 108, 98, 84, 3, WD[1]); limb(a, 98, 84, 102, 68, 3, WD[1]); a.line(92, 108, 98, 84, WD[0]); a.line(98, 84, 102, 68, WD[0]); for (const y of [76, 88, 98]) a.rect(97 - ((y - 68) >> 3), y, 3, 1, WD[2]);
    for (const [dx, dy, c] of [[-18, 4, 1], [-14, -8, 0], [2, -12, 1], [16, -6, 2], [18, 6, 2], [-8, 10, 2]]) { limb(a, 103, 67, 103 + dx, 67 + dy, 3, G[c]); a.rect(103 + dx - 1, 67 + dy + 2, 2, 4, G[c]); }
    a.rect(102, 68, 3, 3, WD[2]); a.rect(100, 70, 2, 2, hex('#6a4a2a'));
  });
  P('pc-beach-chest', 'Treasure chest on the sand', 'near', 'props', FROM, [56, 105, 20, 13], (a, f) => {
    a.rect(56, 110, 14, 8, WD[1]); a.rect(56, 108, 14, 3, WD[0]); a.rect(67, 110, 3, 8, WD[2]); a.rect(56, 111, 14, 1, hex('#e0a92e')); a.rect(62, 111, 2, 3, hex('#ffe27a')); a.rect(70, 116, 6, 2, SD[2]);
    if ((f >> 3) % 6 === 0) star(a, 64, 106, HLT, hex('#ffe27a'));
  });
  P('pc-rowing-boat', 'Rowing boat', 'near', 'vehicles', FROM, [112, 114, 25, 14], (a) => { poly(a, [[112, 122], [136, 122], [132, 128], [116, 128]], WD[1]); a.rect(112, 121, 25, 1, WD[0]); a.rect(128, 123, 5, 5, WD[2]); a.line(120, 120, 128, 114, WD[2]); });
  P('pc-gulls', 'Three gulls', 'far', 'animals', FROM, [98, 47, 31, 12], (a, f) => flock(a, f, 100, 48, hex('#ffffff'), 3));
  P('pc-cove-rock-left', 'Dark rock, left corner', 'front', 'foreground', FROM, [0, 116, 30, 19], (a) => poly(a, [[0, 118], [14, 116], [24, 124], [30, 135], [0, 135]], DK));
  P('pc-dark-fronds', 'Dark palm fronds, top right', 'front', 'foreground', FROM, [194, 0, 46, 60], (a) => {
    for (const [dx, dy] of [[-40, 10], [-34, 24], [-22, 36], [-46, -2]]) { limb(a, 240, 0, 240 + dx, dy + 8, 4, DK); for (let q = 1; q < 6; q++) a.rect(240 + Math.round(dx * q / 6), Math.round((dy + 8) * q / 6) + 2, 2, 5, DK); }
    a.rect(234, 0, 6, 60, DK);
  });
}

// =====================================================================================
// Space station
// =====================================================================================
{
  const FROM = 'rb-station', P3 = T('#c8d0e4', '#7e88a8', '#525a7c'), DK = hex('#0c0e1e'), SP = hex('#0c1030'), CY = hex('#7af0ff');
  P('pc-station-wall', 'Station wall panels', 'sky', 'buildings', FROM, [0, 0, 240, 135], (a) => {
    a.rect(0, 0, W, H, P3[1]);
    for (const x of [8, 140, 176, 212]) a.rect(x, 14, 1, 84, P3[2]); a.rect(0, 56, 14, 1, P3[2]); a.rect(141, 40, 99, 1, P3[2]); a.rect(141, 41, 99, 1, P3[0]);
  });
  P('pc-station-ceiling', 'Station ceiling with vents', 'far', 'buildings', FROM, [0, 0, 240, 14], (a) => { a.rect(0, 0, W, 14, P3[2]); a.rect(0, 13, W, 1, DK); for (let x = 6; x < W; x += 22) a.rect(x, 3, 12, 2, hex('#3e4666')); });
  P('pc-light-strip', 'Ceiling light strip', 'far', 'lights', FROM, [30, 9, 36, 4], (a) => { a.rect(30, 9, 36, 3, hex('#eaffff')); a.rect(30, 12, 36, 1, CY); });
  P('pc-light-strip-faulty', 'Ceiling light strip, faulty', 'far', 'lights', FROM, [96, 9, 36, 4], (a, f) => { const on = f % 60 > 6 && f % 60 !== 10; a.rect(96, 9, 36, 3, on ? hex('#eaffff') : hex('#6a86a8')); a.rect(96, 12, 36, 1, on ? CY : P3[2]); });
  P('pc-starfield', 'Starfield', 'far', 'skies', FROM, [24, 28, 106, 54], (a, f) => {
    a.rect(24, 28, 106, 54, SP);
    stars(a, [[30, 34], [44, 60], [52, 40], [60, 72], [70, 32], [84, 50], [34, 76], [120, 34], [126, 56], [66, 56], [112, 46]], f, HLT, hex('#7a8cd0'));
  });
  P('pc-blue-world', 'Blue world, rising', 'far', 'sun-moon', FROM, [72, 52, 53, 30], (a) => {
    const keep = (x, y) => x >= 24 && x < 130 && y >= 28 && y < 82;
    for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) if (x * x + y * y <= 26 * 26 + 14 && keep(98 + x, 78 + y)) a.put(98 + x, 78 + y, x + y < -22 ? hex('#8ad8ff') : x + y > 16 ? hex('#1c4a9c') : hex('#3a8ae0'));
    for (const [x, y, w, h] of [[84, 62, 10, 4], [88, 66, 12, 5], [104, 70, 8, 6], [96, 58, 5, 2], [110, 64, 4, 3]]) a.rect(x, y, w, h, hex('#5ac88a')); a.rect(90, 70, 6, 1, hex('#2e8a6a')); a.rect(80, 74, 14, 2, hex('#eaffff')); a.rect(102, 60, 9, 1, hex('#eaffff'));
  });
  // a speck with a flickering engine; the scene flies it left to right behind the window frame
  P('pc-far-ship', 'Far ship', 'far', 'vehicles', FROM, [59, 40, 4, 1], (a, f) => { a.rect(60, 40, 3, 1, P3[0]); a.put(59, 40, f % 6 < 3 ? FL[1] : FL[2]); });
  P('pc-long-window', 'Long window frame', 'mid', 'buildings', FROM, [20, 24, 114, 64], (a) => {
    a.rect(20, 24, 114, 62, P3[0]); a.rect(22, 26, 110, 58, P3[2]); a.rect(24, 28, 106, 54, KEY);
    a.rect(60, 26, 2, 58, P3[2]); a.rect(96, 26, 2, 58, P3[2]); a.rect(24, 28, 106, 1, DK);
    for (const [x, y] of [[21, 25], [131, 25], [21, 83], [131, 83], [60, 24], [96, 24]]) a.put(x, y, P3[2]);
    a.rect(20, 86, 114, 2, P3[2]);
  }, 1);
  P('pc-console', 'Control console', 'mid', 'props', FROM, [146, 43, 61, 55], (a, f) => {
    a.rect(146, 62, 60, 36, P3[2]); a.rect(146, 62, 60, 2, P3[0]); a.rect(200, 64, 6, 34, hex('#3e4666')); poly(a, [[146, 62], [206, 62], [202, 54], [150, 54]], P3[0]); a.rect(150, 54, 52, 1, HLT);
    a.rect(152, 44, 34, 12, DK); a.rect(153, 45, 32, 10, hex('#0d2b1c')); a.rect(151, 43, 36, 1, P3[0]);
    for (let i = 0; i < 7; i++) { const h = 2 + ((i * 5 + (f >> 2) * 3) % 7); a.rect(155 + i * 4, 54 - h, 3, h, hex('#62f08e')); }
    for (let i = 0; i < 6; i++) a.rect(152 + i * 6, 57, 4, 2, ((f >> 3) + i) % 6 === 0 ? FL[0] : ['#ff6a5a', '#62f08e', '#7af0ff'].map(hex)[i % 3]);
    a.rect(190, 46, 12, 8, DK); a.rect(191, 47, 10, 6, hex('#1c2a5c')); a.rect(192 + ((f >> 3) % 4) * 2, 48, 2, 4, CY);
    for (const [x, y] of [[152, 70], [152, 78], [152, 86]]) { a.rect(x, y, 40, 5, hex('#3e4666')); a.rect(x, y, 40, 1, DK); a.rect(x + 34, y + 2, 3, 1, P3[0]); }
  });
  P('pc-station-door', 'Sliding door with a status light', 'mid', 'buildings', FROM, [214, 38, 22, 60], (a, f) => {
    a.rect(214, 44, 22, 54, P3[2]); a.rect(216, 46, 18, 52, hex('#9aa4c0')); a.rect(225, 46, 1, 52, P3[2]); a.rect(216, 46, 18, 1, P3[0]); a.rect(216, 60, 18, 3, hex('#ffd23f')); for (let x = 217; x < 234; x += 4) a.rect(x, 60, 2, 3, DK);
    a.rect(222, 38, 6, 3, f % 36 < 24 ? hex('#62f08e') : hex('#1f7a46'));
  });
  P('pc-ceiling-pipes', 'Copper pipe and conduit', 'mid', 'structures', FROM, [140, 19, 100, 12], (a) => {
    a.rect(140, 20, 100, 4, hex('#d89a5a')); a.rect(140, 20, 100, 1, hex('#f4c88a')); a.rect(140, 23, 100, 1, hex('#9a6038')); for (const x of [158, 196, 230]) a.rect(x, 19, 3, 6, P3[2]);
    a.rect(140, 28, 100, 2, P3[0]); a.rect(140, 30, 100, 1, P3[2]);
  });
  P('pc-station-floor', 'Deck floor with light pools', 'mid', 'ground', FROM, [0, 98, 240, 37], (a) => {
    a.rect(0, 98, W, 37, hex('#464e70')); a.rect(0, 98, W, 2, P3[0]); a.rect(0, 100, W, 1, DK); a.rect(0, 106, W, 2, hex('#ffd23f')); a.rect(0, 108, W, 1, hex('#9a7a1c'));
    for (const x of [34, 166]) poly(a, [[x, 112], [x + 40, 112], [x + 52, 124], [x + 6, 124]], hex('#5c6690'));
    for (let x = 20; x < W; x += 44) a.rect(x, 110, 1, 18, hex('#363c5a'));
  });
  // drawn in place at x 60; the scene drives it out and back
  P('pc-cleaning-robot', 'Cleaning robot', 'near', 'props', FROM, [60, 112, 15, 11], (a, f) => {
    const rx = 60;
    a.rect(rx + 3, 122, 12, 1, hex('#363c5a')); a.rect(rx, 116, 12, 6, P3[0]); a.rect(rx, 116, 12, 1, HLT); a.rect(rx + 9, 117, 3, 5, P3[1]); a.rect(rx + 2, 113, 1, 3, DK); a.put(rx + 2, 112, f % 8 < 4 ? hex('#ff6a5a') : hex('#7a2a1c')); a.rect(rx + 4, 118, 4, 2, DK); a.put(rx + 5, 118, CY); a.put(rx + 7, 118, CY);
  });
  P('pc-dark-strut', 'Dark corner strut', 'front', 'foreground', FROM, [0, 0, 36, 135], (a) => { poly(a, [[0, 84], [8, 84], [36, 135], [0, 135]], DK); a.rect(0, 0, 6, 90, DK); });
  P('pc-station-front-edge', 'Dark deck edge', 'front', 'foreground', FROM, [0, 131, 240, 4], (a) => a.rect(0, 131, W, 4, DK));
  P('pc-dark-rail', 'Dark hand rail', 'front', 'foreground', FROM, [164, 120, 76, 12], (a) => { for (let x = 170; x < W; x += 22) a.rect(x, 120, 2, 12, DK); a.rect(164, 120, 76, 2, DK); });
  P('pc-dark-side-bar', 'Dark side bar', 'front', 'foreground', FROM, [236, 0, 4, 135], (a) => a.rect(236, 0, 4, H, DK));
}

// =====================================================================================
// Alien planet
// =====================================================================================
{
  const FROM = 'rb-alien-planet', DK = hex('#180a28'), G = T('#f09ad8', '#a84ea0', '#642c78'), TL = T('#8af0e0', '#2ea8a8', '#1c6a7c'), OR = T('#fff0a0', '#ffb040', '#e0602a');
  P('pc-alien-sky', 'Alien sky, teal to cream', 'sky', 'skies', FROM, [0, 0, 240, 135], (a) => sky(a, [[20, '#1a3668'], [20, '#28668a'], [22, '#489ca0'], [22, '#86cca8'], [51, '#d4ecb2']]));
  P('pc-alien-stars', 'Twinkling stars', 'sky', 'skies', FROM, [15, 4, 217, 26], (a, f) => stars(a, [[16, 8], [120, 12], [150, 5], [204, 16], [230, 8], [96, 24], [180, 28]], f, HLT, hex('#8ac0d0')));
  P('pc-ringed-world', 'Ringed world', 'sky', 'sun-moon', FROM, [24, 19, 66, 35], (a) => {
    orbc(a, 56, 36, 17, T('#ffe0d0', '#f0a8a8', '#c07890')); a.rect(42, 30, 26, 2, hex('#f8c8b8')); a.rect(44, 40, 24, 2, hex('#d88c98')); a.rect(40, 35, 33, 1, hex('#ffe0d0'));
    a.rect(28, 41, 14, 1, HLT); a.rect(70, 33, 16, 1, HLT); a.rect(24, 42, 6, 1, HLT); a.rect(84, 32, 6, 1, HLT); a.rect(32, 40, 8, 1, hex('#c8e8c0')); a.rect(72, 34, 10, 1, hex('#c8e8c0'));
  });
  P('pc-small-moon', 'Small pale moon', 'sky', 'sun-moon', FROM, [201, 35, 11, 11], (a) => orbc(a, 206, 40, 5, T('#f4ffe0', '#c4e4b8', '#98c0a0')));
  P('pc-shooting-star', 'Shooting star', 'sky', 'lights', FROM, [115, 1, 45, 27], (a, f) => { const mp = f % 84; if (mp < 8) { const mx = 150 - mp * 5, my = 6 + mp * 3; a.line(mx, my, mx + 9, my - 5, hex('#86cca8')); a.rect(mx, my, 2, 1, HLT); } });
  const needle = (x, h, w) => (a) => { poly(a, [[x - w, 98], [x + w, 98], [x + 1, 98 - h], [x - 1, 98 - h]], hex('#9cccaa')); poly(a, [[x + 1, 98], [x + w, 98], [x + 1, 98 - h]], hex('#84b89e')); };
  P('pc-rock-needle-giant', 'Far rock needle, giant', 'far', 'mountains', FROM, [130, 46, 21, 52], needle(140, 52, 10));
  P('pc-rock-needle-tall', 'Far rock needle, tall', 'far', 'mountains', FROM, [92, 54, 17, 44], needle(100, 44, 8));
  P('pc-rock-needle', 'Far rock needle', 'far', 'mountains', FROM, [220, 62, 17, 36], needle(228, 36, 8));
  P('pc-rock-needle-thin', 'Far rock needle, thin', 'far', 'mountains', FROM, [112, 68, 13, 30], needle(118, 30, 6));
  P('pc-rock-needle-short', 'Far rock needle, short', 'far', 'mountains', FROM, [14, 70, 17, 28], needle(22, 28, 8));
  P('pc-rock-needle-small', 'Far rock needle, small', 'far', 'mountains', FROM, [158, 74, 13, 24], needle(164, 24, 6));
  P('pc-alien-far-hills', 'Far pink hills', 'far', 'ground', FROM, [0, 86, 240, 49], (a) => land(a, prof(90, 4, 2.4, 6, 0.03), hex('#c480b4'), hex('#dc9cc8')));
  P('pc-alien-ground', 'Magenta plain', 'mid', 'ground', FROM, [0, 96, 240, 39], (a) => { land(a, prof(100, 4, 0.8, 5, 0.035), G[1], G[0]); a.rect(0, 118, W, 17, G[2]); land(a, prof(118, 2, 3, 9, 0.05), G[1], null, 122); });
  const crater = (x, y, rx) => (a) => { ell(a, x, y, rx, 2, G[2]); a.rect(x - rx + 2, y - 3, rx * 2 - 4, 1, G[0]); a.rect(x - rx + 3, y + 1, rx * 2 - 6, 1, hex('#4a2060')); };
  P('pc-crater-large', 'Crater, large', 'mid', 'rocks', FROM, [56, 107, 29, 6], crater(70, 110, 14));
  P('pc-crater', 'Crater', 'mid', 'rocks', FROM, [117, 113, 19, 6], crater(126, 116, 9));
  P('pc-crater-small', 'Crater, small', 'mid', 'rocks', FROM, [22, 119, 17, 6], crater(30, 122, 8));
  P('pc-cap-tree', 'Teal cap tree', 'mid', 'trees', FROM, [167, 45, 53, 69], (a) => {
    poly(a, [[196, 106], [222, 114], [190, 114], [180, 106]], G[2]);
    poly(a, [[184, 106], [194, 106], [192, 80], [194, 60], [188, 60], [186, 80]], TL[1]); a.line(184, 106, 186, 80, TL[0]); a.line(186, 80, 188, 60, TL[0]); a.rect(192, 70, 2, 30, TL[2]);
    ell(a, 191, 54, 24, 9, TL[1]); ell(a, 188, 51, 20, 5, TL[0]); a.rect(170, 59, 44, 3, TL[2]); for (let x = 172; x < 212; x += 6) a.rect(x, 62, 2, 3, TL[2]);
    for (const [x, y] of [[178, 52], [190, 48], [202, 53], [196, 56], [184, 57]]) a.rect(x, y, 3, 2, HLT);
  });
  const bulb = (x, base, h, lean, k) => (a, f) => {
    const on = ((f >> 3) + k) % 4, c = on === 0 ? [HLT, OR[0], OR[1]] : on === 2 ? [OR[1], OR[2], hex('#a03a2a')] : OR;
    limb(a, x, base, x + lean, base - h, 2, TL[1]); a.line(x, base, x + lean, base - h, TL[0]); a.rect(x - 3, base - 2, 3, 1, TL[1]); a.rect(x + 2, base - 4, 3, 1, TL[2]);
    const r = h > 20 ? 5 : 3; orbc(a, x + lean + (lean > 0 ? 2 : -1), base - h - r + 1, r, c); if (on === 0) star(a, x + lean - 2, base - h - r - 2, HLT, OR[0]);
  };
  P('pc-bulb-plant', 'Glowing bulb plant', 'mid', 'plants', FROM, [150, 73, 15, 36], bulb(160, 108, 26, -4, 0));
  P('pc-bulb-plant-tall', 'Glowing bulb plant, tall', 'mid', 'plants', FROM, [211, 67, 16, 44], bulb(214, 110, 34, 5, 2));
  P('pc-bulb-sprout', 'Glowing bulb sprout', 'mid', 'plants', FROM, [140, 92, 11, 21], bulb(146, 112, 14, -2, 1));
  P('pc-bulb-sprout-right', 'Glowing bulb sprout, leaning right', 'mid', 'plants', FROM, [225, 88, 12, 25], bulb(228, 112, 18, 3, 3));
  P('pc-rising-spores', 'Rising spores', 'mid', 'weather', FROM, [164, 39, 65, 46], (a, f) => { for (let i = 0; i < 9; i++) { const p = ((f >> 2) + i * 5) % 22, x = 150 + Math.floor(hash(i, 6) * 80) + [0, 1, 0, -1][p % 4]; if (p < 16) a.put(x, 84 - p * 3, p < 8 ? OR[0] : TL[0]); } });
  P('pc-teal-grass', 'Teal grass blade, wavering', 'near', 'plants', FROM, [95, 97, 3, 7], (a, f) => { const s = (f >> 3) % 2; a.rect(96, 100, 1, 4, TL[1]); a.rect(96 + (s ? 1 : -1), 97, 1, 3, TL[0]); });
  P('pc-alien-rock-left', 'Dark rock, left corner', 'front', 'foreground', FROM, [0, 107, 44, 28], (a) => { poly(a, [[0, 110], [18, 108], [34, 118], [44, 135], [0, 135]], DK); a.line(1, 109, 18, 107, hex('#6a3a80')); });
  P('pc-alien-rock-right', 'Dark rock, right corner', 'front', 'foreground', FROM, [192, 123, 48, 12], (a) => { poly(a, [[190, 135], [204, 126], [226, 124], [240, 128], [240, 135]], DK); a.line(205, 125, 226, 123, hex('#6a3a80')); });
  P('pc-alien-front-edge', 'Dark ground edge', 'front', 'foreground', FROM, [0, 131, 240, 4], (a) => a.rect(0, 131, W, 4, DK));
  const stalk = (x, h) => (a) => { limb(a, x, 110, x + 2, 110 - h, 2, DK); a.rect(x + 2, 110 - h - 2, 5, 2, DK); a.rect(x + 6, 110 - h, 2, 4, DK); a.rect(x + 4, 110 - h + 3, 2, 2, DK); };
  P('pc-curled-stalk-tall', 'Dark curled stalk, tall', 'front', 'foreground', FROM, [10, 80, 8, 31], stalk(10, 28));
  P('pc-curled-stalk', 'Dark curled stalk', 'front', 'foreground', FROM, [22, 90, 8, 21], stalk(22, 18));
}

// =====================================================================================
// Platformer level
// =====================================================================================
{
  const FROM = 'rb-platformer', DK = hex('#1a2038'), DK2 = hex('#2c3a52');
  const S = T('#d6d8e4', '#9498b4', '#5e6088'), WD = T('#f0c078', '#b87a42', '#744a30'), G = T('#b8ee70', '#5cba4c', '#2f7e48');
  const C = T('#f4bc84', '#d48c5c', '#a4604c'), M2 = T('#f6d4ac', '#e6b490', '#cc9880'), WT = T('#e2fcff', '#3cb8cc', '#2088ac'), ROPE = hex('#5a3828');
  const mesa = (a, pts, c, lit) => { poly(a, pts, c); if (lit) for (let i = 0; i + 1 < pts.length - 2; i++) if (pts[i][1] === pts[i + 1][1]) a.rect(pts[i][0], pts[i][1], pts[i + 1][0] - pts[i][0] + 1, 1, lit); };
  const marks = (a, list, c) => { for (const [x, y, w] of list) a.rect(x, y, w, 1, c); };
  P('pc-level-sky', 'Bright day sky', 'sky', 'skies', FROM, [0, 0, 240, 135], (a) => sky(a, [[26, '#48a8e8'], [24, '#70c0f0'], [22, '#a0d8f4'], [63, '#d4ecf0']]));
  P('pc-level-cloud', 'Puffy cloud', 'sky', 'clouds', FROM, [100, 16, 34, 7], (a) => cloud(a, 100, 20, 34, hex('#ffffff'), hex('#cfe6fa'), 0));
  P('pc-level-cloud-long', 'Puffy cloud with a wisp', 'sky', 'clouds', FROM, [100, 30, 26, 7], (a) => cloud(a, 100, 34, 26, hex('#ffffff'), hex('#cfe6fa'), 2));
  P('pc-level-cloud-small', 'Puffy cloud, small', 'sky', 'clouds', FROM, [100, 10, 22, 7], (a) => cloud(a, 100, 14, 22, hex('#ffffff'), hex('#cfe6fa'), 1));
  P('pc-pale-mesa-left', 'Pale far mesa, stepped', 'far', 'mountains', FROM, [28, 62, 71, 58], (a) => { mesa(a, [[28, 120], [34, 66], [40, 62], [74, 62], [78, 70], [92, 72], [98, 120]], hex('#e4d0cc')); marks(a, [[42, 74, 20], [50, 92, 30]], hex('#d8c0c0')); });
  P('pc-pale-mesa-low', 'Pale far mesa, low', 'far', 'mountains', FROM, [84, 76, 71, 44], (a) => { mesa(a, [[84, 120], [90, 80], [96, 76], [128, 76], [132, 84], [150, 86], [154, 120]], hex('#ead8d0')); marks(a, [[100, 90, 16]], hex('#d8c0c0')); });
  P('pc-pale-mesa-tall', 'Pale far mesa, tall', 'far', 'mountains', FROM, [140, 54, 69, 66], (a) => { mesa(a, [[140, 120], [146, 58], [150, 54], [178, 54], [182, 62], [204, 64], [208, 120]], hex('#e4d0cc')); marks(a, [[150, 68, 18], [160, 84, 26]], hex('#d8c0c0')); });
  P('pc-level-birds', 'Two blue birds', 'far', 'animals', FROM, [98, 29, 18, 8], (a, f) => flock(a, f, 100, 30, hex('#3a5a8a'), 2));
  P('pc-sandstone-mesa', 'Sandstone mesa', 'mid', 'mountains', FROM, [112, 66, 89, 55], (a) => {
    mesa(a, [[112, 121], [118, 70], [124, 66], [196, 66], [200, 121]], M2[1], M2[0]);
    a.rect(184, 67, 14, 54, M2[2]); marks(a, [[126, 78, 22], [140, 92, 30], [122, 106, 18], [160, 100, 12]], M2[2]);
  });
  P('pc-waterfall', 'Waterfall', 'mid', 'water', FROM, [173, 64, 12, 60], (a, f) => {
    a.rect(173, 64, 12, 2, WT[1]); a.rect(173, 64, 12, 1, WT[0]);
    a.rect(174, 66, 8, 56, hex('#8adcec')); a.rect(174, 66, 2, 56, hex('#ffffff')); a.rect(180, 66, 2, 56, WT[1]);
    for (let y = 67 + ((f >> 1) % 6); y < 120; y += 6) { a.rect(177, y, 1, 3, hex('#ffffff')); a.rect(179, y + 3, 1, 2, WT[0]); }
  });
  P('pc-canyon-wall-left', 'Canyon wall, left', 'mid', 'mountains', FROM, [0, 44, 59, 77], (a) => {
    mesa(a, [[0, 121], [0, 44], [16, 44], [22, 56], [36, 58], [42, 74], [52, 78], [58, 121]], C[1], C[0]);
    a.rect(0, 45, 2, 76, C[0]); marks(a, [[4, 62, 14], [10, 76, 24], [2, 90, 18], [30, 96, 20]], C[2]);
  });
  P('pc-canyon-wall-right', 'Canyon wall, right', 'mid', 'mountains', FROM, [194, 30, 46, 91], (a) => {
    mesa(a, [[240, 121], [240, 30], [222, 30], [216, 42], [204, 44], [198, 58], [194, 121]], C[1], C[0]);
    poly(a, [[240, 121], [240, 31], [232, 31], [228, 46], [226, 121]], C[2]);
    marks(a, [[206, 54, 16], [200, 84, 22], [210, 102, 14]], C[2]);
  });
  P('pc-river', 'Canyon river', 'mid', 'water', FROM, [0, 121, 240, 14], (a, f) => { water(a, 0, 121, W, 14, WT, f, 3, 3); a.rect(0, 121, W, 1, WT[0]); });
  P('pc-waterfall-foam', 'Waterfall foam', 'mid', 'water', FROM, [168, 119, 21, 4], (a, f) => { const fm = (f >> 2) % 3; a.rect(170 - fm, 119, 16 + fm * 2, 2, hex('#ffffff')); a.rect(168 + fm * 2, 121, 5, 1, hex('#ffffff')); a.rect(183 - fm, 122, 6, 1, hex('#ffffff')); });
  const ledge = (x, y, w, h, top, float) => (a) => {
    for (let j = 0; j < h; j++) { const q = float ? Math.max(0, j - (h - 4)) * 3 + (j > 1 ? 1 : 0) : 0, ww = w - q * 2; if (ww < 2) break; a.rect(x + q, y + 3 + j, ww, 1, float && j >= h - 2 ? S[2] : S[1]); a.put(x + q, y + 3 + j, S[0]); a.rect(x + q + ww - 3, y + 3 + j, 3, 1, S[2]); }
    a.rect(x + 1, y + 3, w - 2, 1, S[2]);
    a.rect(x + 5, y + 7, 7, 1, S[2]); a.rect(x + 11, y + 5, 1, 2, S[2]); a.rect(x + w - 15, y + 6, 6, 1, S[0]); if (h > 12) { a.rect(x + 8, y + 14, 10, 1, S[2]); a.rect(x + 17, y + 14, 1, 4, S[2]); a.rect(x + w - 18, y + 20, 8, 1, S[2]); a.rect(x + 3, y + 24, 6, 1, S[0]); }
    if (top === 'wood') { a.rect(x - 1, y, w + 2, 3, WD[1]); a.rect(x - 1, y, w + 2, 1, WD[0]); a.rect(x - 1, y + 2, w + 2, 1, WD[2]); for (let i = x + 6; i < x + w; i += 8) a.rect(i, y, 1, 3, WD[2]); a.rect(x + w - 1, y + 1, 2, 2, WD[2]); }
    else { a.rect(x - 1, y, w + 2, 3, G[1]); a.rect(x - 1, y, w + 2, 1, G[0]); a.rect(x + w - 3, y + 1, 4, 2, G[2]); for (let i = x + 1; i < x + w - 1; i += 5) a.rect(i, y + 3, 2, 1 + (i % 3), G[1]); a.rect(x + 2, y + 3, 1, 6, G[2]); a.rect(x + w - 7, y + 3, 1, 5, G[2]); }
  };
  P('pc-start-ledge', 'Mossy stone block, wide', 'mid', 'structures', FROM, [0, 104, 55, 31], ledge(0, 104, 54, 40, 'moss'));
  P('pc-goal-pillar', 'Mossy stone pillar', 'mid', 'structures', FROM, [197, 66, 43, 69], ledge(198, 66, 42, 80, 'moss'));
  P('pc-plank-ledge', 'Floating ledge, plank top', 'mid', 'structures', FROM, [63, 88, 38, 13], ledge(64, 88, 36, 10, 'wood', 1));
  P('pc-moss-ledge', 'Floating ledge, moss top', 'mid', 'structures', FROM, [135, 78, 36, 14], ledge(136, 78, 34, 11, 'moss', 1));
  P('pc-low-slab', 'Floating slab, plank top', 'mid', 'structures', FROM, [99, 108, 30, 10], ledge(100, 108, 28, 7, 'wood', 1));
  P('pc-wooden-spike', 'Wooden spike', 'near', 'props', FROM, [103, 100, 5, 8], (a) => { const x = 103; poly(a, [[x, 107], [x + 2, 100], [x + 4, 107]], WD[1]); a.line(x, 107, x + 2, 100, WD[0]); a.line(x + 3, 103, x + 4, 107, WD[2]); a.put(x + 2, 100, HLT); });
  P('pc-rope-ladder', 'Rope ladder', 'mid', 'structures', FROM, [58, 86, 8, 22], (a) => { a.rect(59, 86, 1, 22, ROPE); a.rect(64, 86, 1, 22, ROPE); for (let y = 89; y < 108; y += 4) a.rect(60, y, 4, 1, WD[0]); a.rect(58, 86, 8, 2, WD[2]); });
  P('pc-rope-lift', 'Rope-rail lift', 'mid', 'structures', FROM, [95, 55, 46, 33], (a, f) => {
    a.rect(96, 66, 2, 22, WD[1]); a.rect(96, 66, 1, 22, WD[0]); a.rect(95, 65, 4, 2, WD[2]); a.rect(138, 56, 2, 22, WD[1]); a.rect(138, 56, 1, 22, WD[0]); a.rect(137, 55, 4, 2, WD[2]);
    a.line(97, 66, 138, 56, ROPE);
    const st = [0, 1, 2, 3, 3, 2, 1, 0][Math.floor(f / 5) % 8], cx = 107 + st * 7, ry = 66 - Math.round(((cx - 97) * 10) / 41);
    a.rect(cx - 1, ry - 1, 3, 3, S[2]); a.put(cx, ry, S[0]); a.line(cx, ry + 2, cx - 7, ry + 11, ROPE); a.line(cx, ry + 2, cx + 7, ry + 11, ROPE);
    a.rect(cx - 9, ry + 11, 19, 3, WD[1]); a.rect(cx - 9, ry + 11, 19, 1, WD[0]); a.rect(cx - 9, ry + 13, 19, 1, WD[2]); a.rect(cx - 3, ry + 11, 1, 3, WD[2]); a.rect(cx + 4, ry + 11, 1, 3, WD[2]);
  });
  P('pc-rope-bridge', 'Rope bridge', 'mid', 'structures', FROM, [169, 58, 32, 22], (a, f) => {
    const sag = (f >> 3) % 4 === 1 ? 4 : 3;
    for (let i = 0; i <= 29; i++) { const x = 170 + i, y = 78 - Math.round((i * 12) / 29) + Math.round(sag * Math.sin((Math.PI * i) / 29)); a.rect(x, y, 1, 2, i % 3 === 2 ? WD[2] : WD[1]); if (i % 3 !== 2) a.put(x, y, WD[0]); a.put(x, y - 6, ROPE); if (i % 6 === 3) a.rect(x, y - 5, 1, 5, ROPE); }
    a.rect(169, 70, 2, 8, WD[1]); a.rect(169, 70, 1, 8, WD[0]); a.rect(199, 58, 2, 8, WD[1]); a.rect(199, 58, 1, 8, WD[0]);
  });
  P('pc-bell-arch', 'Stone arch with a bell', 'mid', 'buildings', FROM, [209, 33, 28, 33], (a, f) => {
    a.rect(211, 42, 6, 24, S[1]); a.rect(211, 42, 1, 24, S[0]); a.rect(215, 42, 2, 24, S[2]); a.rect(229, 42, 6, 24, S[1]); a.rect(229, 42, 1, 24, S[0]); a.rect(233, 42, 2, 24, S[2]);
    a.rect(209, 36, 28, 7, S[1]); a.rect(211, 34, 24, 2, S[1]); a.rect(211, 34, 24, 1, S[0]); a.rect(209, 36, 2, 1, S[0]); a.rect(209, 36, 1, 7, S[0]); a.rect(235, 37, 2, 6, S[2]); a.rect(217, 42, 12, 1, S[2]);
    a.rect(217, 43, 1, 2, S[1]); a.rect(228, 43, 1, 2, S[2]); a.rect(221, 35, 4, 5, S[0]); a.rect(224, 36, 1, 4, S[2]); a.rect(210, 62, 8, 4, S[1]); a.rect(210, 62, 8, 1, S[0]); a.rect(228, 62, 8, 4, S[1]); a.rect(228, 62, 8, 1, S[0]); a.rect(234, 63, 2, 3, S[2]);
    a.rect(212, 50, 3, 1, S[2]); a.rect(230, 54, 3, 1, S[2]); a.rect(209, 35, 3, 2, G[1]); a.rect(209, 37, 1, 3, G[1]); a.rect(231, 33, 5, 2, G[1]); a.rect(231, 33, 5, 1, G[0]);
    const sw = [0, 1, 0, -1][(f >> 2) % 4], bx = 223 + sw;
    a.rect(222, 43, 2, 2, ROPE); a.rect(bx - 2, 46, 5, 4, hex('#e0a92e')); a.rect(bx - 1, 45, 3, 1, hex('#e0a92e')); a.rect(bx - 3, 50, 7, 1, hex('#e0a92e')); a.rect(bx - 2, 46, 1, 4, hex('#ffe27a')); a.put(bx - 1, 45, hex('#ffe27a')); a.rect(bx + 2, 46, 1, 4, hex('#9a6a14')); a.put(bx - sw, 51, hex('#9a6a14')); a.put(bx - 3, 50, hex('#ffe27a'));
    if (sw) { a.put(bx + sw * 5, 46, HLT); a.put(bx + sw * 6, 44, HLT); a.put(bx + sw * 6, 48, HLT); }
  });
  // the beetle walks its whole beat inside its own canvas
  P('pc-beetle', 'Purple beetle on patrol', 'near', 'animals', FROM, [136, 69, 31, 10], (a, f) => {
    const bs = Math.floor(f / 3) % 20, bp = bs < 10 ? bs : 19 - bs, dir = bs < 10 ? 1 : -1, ex = 142 + bp * 2, BE = T('#c4b0ff', '#7e5ee4', '#4a3498');
    orbc(a, ex, 73, 4, BE); a.rect(ex - 4, 76, 9, 2, BE[2]); a.rect(ex, 69, 1, 7, BE[2]); a.put(ex - 2, 71, HLT);
    a.rect(ex + dir * 4, 74, 2, 3, DK); a.put(ex + dir * 5, 74, HLT); a.put(ex + dir * 5, 72, DK); a.put(ex + dir * 6, 71, DK);
    const lg = bs % 2; a.put(ex - 3 + lg, 78, DK); a.put(ex + lg, 78, DK); a.put(ex + 3 - lg, 78, DK);
  });
  P('pc-feather', 'Golden feather, bobbing', 'near', 'props', FROM, [22, 84, 10, 13], (a, f) => {
    const FE = T('#ffffff', '#fff08a', '#ff9e4a'), x = 26, y = 92 + [0, -1, -2, -1][(f >> 2) % 4];
    for (const [dx, dy, w] of [[1, -4, 2], [0, -3, 3], [-1, -2, 4], [-1, -1, 3], [-2, 0, 4], [-2, 1, 3], [-2, 2, 2]]) a.rect(x + dx, y + dy, w, 1, FE[1]);
    a.put(x + 1, y - 4, FE[0]); a.put(x, y - 3, FE[0]); a.put(x - 1, y - 2, FE[0]); a.put(x - 1, y - 1, FE[0]); a.put(x + 2, y - 2, FE[2]); a.put(x + 1, y, FE[2]); a.put(x, y + 1, FE[2]); a.put(x - 1, y + 2, FE[2]); a.put(x - 3, y + 3, FE[2]); a.put(x - 4, y + 4, FE[2]);
    if ((f >> 2) % 6 === 0) star(a, x + 4, y - 5, hex('#ffffff'), FE[1]);
  });
  P('pc-way-marker', 'Wooden way-marker', 'near', 'structures', FROM, [8, 93, 13, 11], (a) => { a.rect(12, 94, 2, 10, WD[2]); a.rect(8, 93, 11, 4, WD[1]); a.rect(8, 93, 11, 1, WD[0]); a.rect(19, 94, 1, 2, WD[1]); a.rect(20, 95, 1, 1, WD[1]); a.rect(10, 95, 5, 1, WD[2]); });
  P('pc-fern', 'Small fern', 'near', 'plants', FROM, [33, 100, 7, 4], (a) => { const x = 36; a.rect(x, 100, 1, 4, G[2]); a.rect(x - 2, 101, 2, 1, G[1]); a.rect(x + 1, 100, 2, 1, G[0]); a.put(x - 3, 102, G[1]); a.put(x + 3, 101, G[0]); });
  P('pc-level-rock-left', 'Dark rock, left corner', 'front', 'foreground', FROM, [0, 116, 34, 19], (a) => { poly(a, [[0, 118], [14, 116], [26, 122], [34, 135], [0, 135]], DK); a.line(0, 118, 14, 116, DK2); a.line(14, 116, 26, 122, DK2); });
  P('pc-level-rock-right', 'Dark rock, right corner', 'front', 'foreground', FROM, [209, 112, 31, 23], (a) => { poly(a, [[240, 112], [228, 112], [218, 120], [208, 135], [240, 135]], DK); a.line(228, 112, 239, 112, DK2); a.line(218, 120, 228, 112, DK2); });
  const leaf = (a, x, y, len, lean) => { poly(a, [[x, y], [x + 3 + lean, y + (len >> 1)], [x + lean * 2, y + len], [x - 3 + lean, y + (len >> 1)]], DK); a.put(x + lean - 1, y + (len >> 1) - 1, DK2); };
  P('pc-hanging-leaves-left', 'Hanging leaves, top left', 'front', 'foreground', FROM, [0, 0, 41, 21], (a) => {
    for (const [x, y, w] of [[0, 0, 34], [0, 3, 24], [0, 6, 12]]) a.rect(x, y, w, 3, DK);
    for (const [x, y, len, lean] of [[4, 7, 14, 1], [13, 5, 11, 0], [21, 4, 12, 1], [29, 2, 8, 1], [36, 0, 6, 1]]) leaf(a, x, y, len, lean);
  });
  P('pc-hanging-leaves-right', 'Hanging leaves, top right', 'front', 'foreground', FROM, [210, 0, 30, 18], (a) => {
    for (const [x, y, w] of [[212, 0, 28], [224, 3, 16]]) a.rect(x, y, w, 3, DK);
    for (const [x, y, len, lean] of [[214, 1, 8, -1], [222, 3, 11, -1], [231, 5, 12, 0], [238, 4, 14, -1]]) leaf(a, x, y, len, lean);
  });
}

// ---------- the worlds, rebuilt from their pieces (back to front) ----------
const BY = new Map(PARTS.map((p) => [p.id, p]));
// a piece where it sits in its own world, moved by dx, dy
const at = (id, dx = 0, dy = 0, more) => { const p = BY.get(id); return { part: id, x: p.home[0] + dx, y: p.home[1] + dy, ...more }; };
const fr = (n) => n / ART_FPS;   // frames to seconds

export const SCENES = [
  { id: 'rb-desert-ruins', name: 'Desert ruins', w: W, h: H, parts: [
    at('pc-desert-sky'), at('pc-desert-sun'),
    at('pc-desert-mesa'), at('pc-desert-mesa-wide'), at('pc-desert-mesa-small'), at('pc-desert-mesa-dusky'),
    at('pc-far-dunes'), at('pc-near-dunes'), at('pc-sand-bank'),
    at('pc-column-cracked'), at('pc-column'), at('pc-lintel'), at('pc-column-broken'),
    at('pc-fallen-block'), at('pc-fallen-block-mid'), at('pc-fallen-block-small'),
    at('pc-cactus'),
    at('pc-tumbleweed', 120, 0, { path: { dx: -32.4, wrap: 259.2 } }),
    at('pc-blowing-sand'),
    at('pc-desert-birds', -140, 0, { path: { dx: 3, wrap: 280, lead: 40 } }),
    at('pc-desert-rock-left'), at('pc-desert-rock-right'), at('pc-desert-front-edge'),
    ...[44, 50, 58, 180, 188].map((x) => at('pc-dry-grass', x - 44)),
  ] },
  { id: 'rb-reef', name: 'Underwater reef', w: W, h: H, parts: [
    at('pc-reef-water'), at('pc-surface-shimmer'), at('pc-far-reef-ridge'), at('pc-near-reef-ridge'), at('pc-sea-floor'),
    at('pc-reef-rock'), at('pc-brain-coral'), at('pc-branch-coral-tall'), at('pc-branch-coral'), at('pc-sea-fan'), at('pc-tube-sponges'), at('pc-anemone'), at('pc-starfish'),
    at('pc-sea-weed-tall'), at('pc-sea-weed-giant'), at('pc-sea-weed'), at('pc-sea-weed-short'),
    at('pc-fish-school', 135, 0, { path: { dx: -12, step: 2, wrap: 300, lead: 25 } }),
    at('pc-striped-fish'),
    at('pc-bubbles'), at('pc-bubbles', 46, 0, { dt: fr(18) }), at('pc-bubbles', 162, 0, { dt: fr(34) }),
    at('pc-reef-rock-left'), at('pc-reef-rock-right'), at('pc-reef-front-edge'),
    at('pc-dark-kelp'), at('pc-dark-kelp-tall'),
  ] },
  { id: 'rb-pirate-cove', name: 'Pirate cove', w: W, h: H, parts: [
    at('pc-cove-sky'),
    at('pc-cove-cloud', -140, 0, { path: { dx: 12 / 9, wrap: 300, lead: 90 } }), at('pc-cove-cloud-small', -140, 0, { path: { dx: 12 / 9, wrap: 300, lead: 220 } }),
    at('pc-far-headland'), at('pc-cove-sea'), at('pc-pirate-ship'), at('pc-rock-arch'), at('pc-beach'), at('pc-surf-foam'),
    at('pc-palm'), at('pc-beach-chest'), at('pc-rowing-boat'),
    at('pc-gulls', -140, 0, { path: { dx: 6, wrap: 280, lead: 120 } }),
    at('pc-cove-rock-left'), at('pc-dark-fronds'),
  ] },
  { id: 'rb-station', name: 'Space station', w: W, h: H, parts: [
    at('pc-station-wall'), at('pc-station-ceiling'), at('pc-light-strip'), at('pc-light-strip-faulty'), at('pc-light-strip', 132),
    at('pc-starfield'), at('pc-blue-world'), at('pc-far-ship', -36, 0, { path: { dx: 4, wrap: 102 } }), at('pc-long-window'),
    at('pc-console'), at('pc-station-door'), at('pc-ceiling-pipes'), at('pc-station-floor'),
    at('pc-cleaning-robot', 0, 0, { path: { dx: 6, step: 2, bounce: 80 } }),
    at('pc-dark-strut'), at('pc-station-front-edge'), at('pc-dark-rail'), at('pc-dark-side-bar'),
  ] },
  { id: 'rb-alien-planet', name: 'Alien planet', w: W, h: H, parts: [
    at('pc-alien-sky'), at('pc-alien-stars'), at('pc-ringed-world'), at('pc-small-moon'), at('pc-shooting-star'),
    at('pc-rock-needle-tall'), at('pc-rock-needle-thin'), at('pc-rock-needle-giant'), at('pc-rock-needle-short'), at('pc-rock-needle'), at('pc-rock-needle-small'),
    at('pc-alien-far-hills'), at('pc-alien-ground'), at('pc-crater-large'), at('pc-crater'), at('pc-crater-small'),
    at('pc-cap-tree'), at('pc-bulb-plant'), at('pc-bulb-plant-tall'), at('pc-bulb-sprout'), at('pc-bulb-sprout-right'), at('pc-rising-spores'),
    ...[[96, 104, 0], [102, 105, 1], [110, 104, 2], [44, 106, 1], [50, 107, 0]].map(([x, y, k]) => at('pc-teal-grass', x - 96, y - 104, k % 2 ? { dt: fr(8) } : undefined)),
    at('pc-alien-rock-left'), at('pc-alien-rock-right'), at('pc-alien-front-edge'), at('pc-curled-stalk-tall'), at('pc-curled-stalk'),
  ] },
  { id: 'rb-platformer', name: 'Platformer level', w: W, h: H, parts: [
    at('pc-level-sky'),
    at('pc-level-cloud', -140, 0, { path: { dx: 12 / 7, wrap: 300, lead: 50 } }), at('pc-level-cloud-long', -140, 0, { path: { dx: 12 / 7, wrap: 300, lead: 170 } }), at('pc-level-cloud-small', -140, 0, { path: { dx: 12 / 11, wrap: 300, lead: 262 } }),
    at('pc-pale-mesa-left'), at('pc-pale-mesa-low'), at('pc-pale-mesa-tall'),
    at('pc-level-birds', -140, 0, { path: { dx: 6, wrap: 280, lead: 90 } }),
    at('pc-sandstone-mesa'), at('pc-waterfall'), at('pc-canyon-wall-left'), at('pc-canyon-wall-right'), at('pc-river'), at('pc-waterfall-foam'),
    at('pc-start-ledge'), at('pc-goal-pillar'), at('pc-plank-ledge'), at('pc-moss-ledge'), at('pc-low-slab'),
    ...[0, 5, 10, 15, 20].map((dx) => at('pc-wooden-spike', dx)),
    at('pc-rope-ladder'), at('pc-rope-lift'), at('pc-rope-bridge'), at('pc-bell-arch'), at('pc-beetle'),
    // the bob of each feather is on its own beat; the glint of the second and fourth is not the original's
    ...[[26, 92, 0], [80, 74, 1], [114, 94, 10], [154, 60, 3], [186, 52, 8]].map(([x, y, s]) => at('pc-feather', x - 26, y - 92, s ? { dt: fr(s * 4) } : undefined)),
    at('pc-way-marker'), at('pc-fern'), at('pc-fern', 8),
    at('pc-level-rock-left'), at('pc-level-rock-right'), at('pc-hanging-leaves-left'), at('pc-hanging-leaves-right'),
  ] },
];

// where an entry's piece is at time t, and the time to draw it at
export function placeAt(e, t) {
  let x = e.x;
  const p = e.path;
  if (p) {
    let go = (Math.floor(t * ART_FPS) * Math.abs(p.dx)) / ART_FPS;
    if (p.step) go = Math.floor(go / p.step + 1e-6) * p.step;
    if (p.bounce) { const m = go % (p.bounce * 2); go = m < p.bounce ? m : p.bounce * 2 - m; } else if (p.wrap) go = (go + (p.lead || 0) + 1e-6) % p.wrap;
    x += Math.sign(p.dx) * Math.floor(go + (p.wrap ? 0 : 1e-6));
  }
  return { x, y: e.y, t: e.dt ? t + e.dt + 1e-6 : t };
}
// a whole world stacked from its pieces
export function drawScene(id, t) {
  const sc = SCENES.find((s) => s.id === id), out = new Uint8ClampedArray(sc.w * sc.h * 4);
  for (const e of sc.parts) {
    const part = BY.get(e.part), at2 = placeAt(e, t), d = part.draw(at2.t);
    for (let y = 0; y < part.h; y++) { const oy = at2.y + y; if (oy < 0 || oy >= sc.h) continue; for (let x = 0; x < part.w; x++) { const ox = at2.x + x, q = (y * part.w + x) * 4; if (ox < 0 || ox >= sc.w || !d[q + 3]) continue; const o = (oy * sc.w + ox) * 4; out[o] = d[q]; out[o + 1] = d[q + 1]; out[o + 2] = d[q + 2]; out[o + 3] = 255; } }
  }
  return out;
}

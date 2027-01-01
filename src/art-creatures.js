// Creatures and small people for Pixel Illustration, in the house style: three flat tones a
// material, light from the upper left, an outline, one ground shadow, motion in held frames.
import { Art, hex, ART_FPS, INK, GROUND, cut, floor, T, box3, orb, star, HLT, GOLD, STEEL, BROWN } from './art-kit.js';

const F = (t) => Math.floor(t * ART_FPS);
const WHITE = hex('#ffffff'), PINK = hex('#ff8fa3'), ORANGE = T('#ffc05a', '#f08a24', '#b05a14');
// an oval in three flat bands: a light crescent upper left, a dark one lower right
const ell = (a, cx, cy, rx, ry, [l, m, d], keep) => {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const nx = x / (rx + 0.35), ny = y / (ry + 0.35);
    if (nx * nx + ny * ny > 1 || (keep && !keep(cx + x, cy + y))) continue;
    const s = nx + ny; a.put(cx + x, cy + y, s < -0.8 ? l : s > 0.72 ? d : m);
  }
};
// a box with its corners taken off: light along the top, dark down the right and underneath
const rbox = (a, x, y, w, h, [l, m, d], r = 2, sd = 2, bd = 1) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < r) continue;
    a.put(x + i, y + j, j === 0 || (j === 1 && Math.min(i, w - 1 - i) < r) ? l : i >= w - sd || j >= h - bd ? d : m);
  }
};
// a thick line through points
const tube = (a, pts, c, w = 2) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) a.rect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w, w, c);
  }
};
// colour only where something is already drawn (a stripe or patch on a body)
const over = (a, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (a.has(x + i, y + j)) a.put(x + i, y + j, c); };
const eye = (a, x, y, shut, h = 3, c = INK) => { if (shut) a.rect(x, y + h - 1, 2, 1, c); else { a.rect(x, y, 2, h, c); a.put(x, y, WHITE); } };
// an ear: a right-angled triangle, its upright edge on the outside (dir 1) or inside (dir -1)
const ear = (a, x, y, h, dir, c) => { for (let i = 0; i < h; i++) a.rect(dir > 0 ? x : x - i, y + i, i + 1, 1, c); };
// a small hand-placed shape: each letter of a row picks a colour from `map`, anything else is clear
const grid = (a, x, y, rows, map, flip = 0) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (map[ch]) a.put(x + i, y + (flip ? rows.length - 1 - j : j), map[ch]); }));
const blinks = (f, n = 44, o = 0) => (f + o) % n < 2;
// a filled shape through corner points
const poly = (a, pts, c) => {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
    const xs = [];
    pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length], yy = y + 0.01; if ((y0 > yy) !== (y1 > yy)) xs.push(x0 + (x1 - x0) * (yy - y0) / (y1 - y0)); });
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) a.put(x, y, c);
  }
};

// ---------- creatures ----------

function cat(t) {
  const a = new Art(40, 36), f = F(t), O = T('#ffc27a', '#f0903a', '#b05a1e'), W = hex('#fff1dc');
  const tl = [0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 1, 2, 1, 0, 0, 0][(f >> 1) % 16];
  tube(a, [[[23, 30], [30, 30], [32, 27], [32, 22], [30, 20]], [[23, 30], [31, 30], [34, 27], [35, 22]], [[23, 30], [32, 30], [36, 28], [37, 24]]][tl], O[1]);
  const tip = [[30, 20], [35, 22], [37, 24]][tl]; a.rect(tip[0], tip[1], 2, 2, W);
  ell(a, 16, 25, 8, 7, O); over(a, 21, 22, 4, 1, O[2]); over(a, 20, 25, 5, 1, O[2]);
  rbox(a, 13, 21, 6, 8, [W, W, W], 1, 0, 0);
  a.rect(11, 31, 4, 2, W); a.rect(17, 31, 4, 2, W); a.rect(14, 32, 1, 1, O[2]); a.rect(20, 32, 1, 1, O[2]);
  ear(a, 8, 2, 5, 1, O[1]); ear(a, 24, 2, 5, -1, O[2]); a.put(9, 5, PINK); a.rect(9, 6, 2, 1, PINK); a.put(23, 5, PINK); a.rect(22, 6, 2, 1, PINK);
  ell(a, 16, 12, 9, 7, O);
  a.rect(16, 5, 1, 3, O[2]); a.rect(13, 6, 1, 2, O[2]); a.rect(19, 6, 1, 2, O[2]);
  rbox(a, 13, 14, 7, 4, [W, W, W], 1, 0, 0); a.rect(15, 14, 3, 1, PINK); a.put(16, 15, PINK); a.put(15, 16, O[2]); a.put(17, 16, O[2]);
  eye(a, 11, 10, blinks(f, 48)); eye(a, 20, 10, blinks(f, 48));
  a.outline(INK); floor(a, 34, 6, 30);
  return a.px;
}

function dog(t) {
  const a = new Art(40, 36), f = F(t), D = T('#f2d6a4', '#d8a868', '#9a6a3a'), E = T('#a8683a', '#7a4424', '#4c2814'), W = hex('#fff6e6'), RED = T('#ff8a8a', '#e0404a', '#8f2238');
  const wag = (f >> 1) % 2, pant = (f >> 2) % 2;
  tube(a, [[23, 28], [28, 25], [wag ? 32 : 29, 20]], D[1]); a.rect(wag ? 32 : 29, 19, 2, 2, W);
  ell(a, 16, 26, 8, 6, D); rbox(a, 13, 22, 6, 8, [W, W, W], 1, 0, 0);
  a.rect(11, 31, 4, 2, W); a.rect(17, 31, 4, 2, W); a.put(14, 32, D[2]); a.put(20, 32, D[2]);
  ell(a, 16, 12, 9, 7, D);
  over(a, 17, 6, 8, 9, E[1]); over(a, 17, 6, 8, 1, E[0]);                       // a patch over one eye
  rbox(a, 5, 6, 5, 11, E, 2, 1, 1); rbox(a, 23, 6, 5, 11, [E[1], E[1], E[2]], 2, 2, 1);   // floppy ears
  a.rect(11, 19, 11, 2, RED[1]); a.rect(11, 19, 11, 1, RED[0]); a.rect(20, 19, 2, 2, RED[2]); a.rect(15, 20, 2, 2, GOLD[1]); a.put(15, 20, GOLD[0]);
  rbox(a, 12, 12, 8, 6, [W, W, W], 2, 0, 0); a.rect(15, 12, 3, 2, INK); a.put(15, 12, STEEL[1]);
  a.rect(15, 16, 2, 2 + pant, PINK); a.put(16, 17 + pant, hex('#d05a78')); a.put(13, 15, D[2]); a.put(18, 15, D[2]);
  eye(a, 10, 9, blinks(f, 52)); eye(a, 20, 9, blinks(f, 52));
  a.outline(INK); floor(a, 34, 6, 28);
  return a.px;
}

function rabbit(t) {
  const a = new Art(36, 46), f = F(t), W = T('#ffffff', '#e9e6f4', '#b6b0d0'), p = f % 24;
  const lift = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 8, 10, 10, 8, 4, 0, 0, 0, 0, 0, 0, 0, 0][p], sq = p === 8 || p === 9 || p === 16 || p === 17 ? 1 : 0;
  const by = 42 - lift, lean = p >= 10 && p < 13 ? -1 : p >= 13 && p < 16 ? 1 : 0, hy = by - 18 + sq * 2;
  for (const [x, c] of [[12, W[1]], [19, W[1]]]) {                              // tall ears that lag behind the hop
    a.rect(x, hy - 12 - lean, 4, 9 + lean, c); a.rect(x, hy - 12 - lean, 4, 1, W[0]); a.rect(x + 3, hy - 10 - lean, 1, 7 + lean, W[2]); a.rect(x + 1, hy - 10 - lean, 2, 6 + lean, PINK);
    cut(a, [x, hy - 12 - lean], [x + 3, hy - 12 - lean]);
  }
  orb(a, 26, by - 7, 2, W);                                                     // the tail
  ell(a, 17, by - 7, 8 + sq, 6 - sq, W);
  a.rect(10 - sq, by - 2, 6, 2, W[0]); a.rect(19 + sq, by - 2, 6, 2, W[0]); a.put(15 - sq, by - 1, W[2]); a.put(24 + sq, by - 1, W[2]);
  ell(a, 17, hy, 7, 6, W);
  eye(a, 13, hy - 2, blinks(f, 48, 30)); eye(a, 20, hy - 2, blinks(f, 48, 30));
  a.rect(16, hy + 2, 3, 1, PINK); a.put(17, hy + 3, PINK); a.rect(11, hy + 2, 2, 1, hex('#ffc8d4')); a.rect(22, hy + 2, 2, 1, hex('#ffc8d4'));
  a.outline(INK); floor(a, 43, 7 + (lift >> 1), 28 - (lift >> 1));
  return a.px;
}

function fox(t) {
  const a = new Art(42, 38), f = F(t), O = T('#ffa65a', '#ee6c2a', '#a83e18'), W = hex('#fff4e4'), K = hex('#4a2a2a');
  const sw = [0, 0, 1, 1, 2, 2, 1, 1][(f >> 2) % 8], tw = f % 56 > 50 ? 1 : 0;
  const tx = 30 + sw, ty = 26 - sw * 2;                                         // the brush sways
  tube(a, [[23, 31], [tx - 1, ty + 3]], O[1], 3); ell(a, tx, ty, 5, 6, O); ell(a, tx + 1, ty - 4, 3, 3, [W, W, hex('#d8c8c0')]);
  ell(a, 16, 27, 7, 7, O); rbox(a, 13, 22, 7, 9, [W, W, W], 2, 0, 0);
  a.rect(11, 31, 3, 4, K); a.rect(18, 31, 3, 4, K);
  ear(a, 7, 2, 6, 1, O[1]); ear(a, 25, 2 + tw, 6, -1, O[2]); a.rect(7, 2, 2, 2, K); a.rect(24, 2 + tw, 2, 2, K); a.put(8, 6, W); a.rect(8, 7, 2, 1, W); a.put(24, 6 + tw, W); a.rect(23, 7 + tw, 2, 1, W);
  ell(a, 16, 13, 9, 7, O);
  for (let i = 0; i < 6; i++) { over(a, 7, 14 + i, 4 + i, 1, W); over(a, 22 - i, 14 + i, 4 + i, 1, W); }   // white cheeks meet under the nose
  over(a, 14, 18, 5, 3, W); a.rect(15, 15, 3, 2, K); a.put(15, 15, STEEL[2]); a.put(16, 18, O[2]);
  eye(a, 11, 11, blinks(f, 56, 8)); eye(a, 20, 11, blinks(f, 56, 8));
  a.outline(INK); floor(a, 36, 6, 34);
  return a.px;
}

function owl(t) {
  const a = new Art(36, 38), f = F(t), B = T('#d8a468', '#a87442', '#6c4424'), C = T('#fff0cc', '#f0d8a4', '#c8a870');
  const d = [0, 0, 0, 0, 2, 2, 2, 0, 0, -2, -2, 0][(f >> 2) % 12], bl = blinks(f, 48, 6);
  box3(a, 2, 31, 32, 3, BROWN, 0, 1); cut(a, [2, 31], [33, 33]); a.rect(6, 32, 3, 1, BROWN[2]); a.rect(22, 32, 2, 1, BROWN[0]);
  a.rect(29, 28, 3, 3, hex('#5ec46a')); a.put(29, 28, hex('#b6f09a')); cut(a, [31, 28]);
  ell(a, 18, 18, 11, 13, B);
  ell(a, 18, 23, 6, 7, C); for (const [x, y] of [[15, 21], [20, 21], [17, 24], [22, 24], [15, 27], [20, 27]]) { a.put(x, y, C[2]); a.put(x + 1, y + 1, C[2]); }
  ell(a, 8, 21, 2, 6, [B[1], B[2], B[2]]); ell(a, 28, 21, 2, 6, [B[2], B[2], B[2]]);
  for (const x of [12 + d, 23 + d]) {
    orb(a, x, 12, 4, [WHITE, C[0], C[1]]);
    if (bl) a.rect(x - 2, 13, 5, 1, B[2]); else { a.rect(x - 1 + Math.sign(d), 11, 3, 3, INK); a.put(x - 1 + Math.sign(d), 11, WHITE); }
  }
  a.rect(9 + d, 6, 5, 1, B[2]); a.rect(22 + d, 6, 5, 1, B[2]); a.put(14 + d, 7, B[2]); a.put(21 + d, 7, B[2]);   // brows
  a.rect(17 + d, 14, 2, 3, ORANGE[1]); a.put(17 + d, 14, ORANGE[0]); a.put(18 + d, 16, ORANGE[2]);
  a.rect(13, 30, 3, 2, ORANGE[1]); a.rect(21, 30, 3, 2, ORANGE[1]);
  a.outline(INK);
  return a.px;
}

function frog(t) {
  const a = new Art(40, 32), f = F(t), G = T('#b4f07a', '#5cc044', '#2c802e'), Y = T('#fffbd0', '#f4eca0', '#c4c070');
  const p = [0, 0, 0, 1, 2, 2, 2, 1][(f >> 2) % 8], bl = blinks(f, 40, 12);
  ell(a, 7, 23, 4, 4, G); ell(a, 33, 23, 4, 4, [G[1], G[1], G[2]]);             // back legs
  ell(a, 20, 19, 12, 8, G);
  for (const x of [12, 28]) { orb(a, x, 9, 4, G); if (bl) a.rect(x - 2, 9, 5, 1, G[2]); else { a.rect(x - 2, 7, 4, 4, WHITE); a.rect(x - 1, 8, 2, 3, INK); } }
  ell(a, 20, 24 + (p > 1 ? 1 : 0), 6 + p, 3 + p, Y);                            // the throat puffs
  a.rect(11, 19, 19, 1, G[2]); a.put(10, 18, G[2]); a.put(30, 18, G[2]);
  a.put(18, 15, G[2]); a.put(22, 15, G[2]);
  a.rect(25, 12, 2, 1, G[2]); a.rect(16, 11, 2, 1, G[0]);
  a.rect(9, 26, 4, 3, G[1]); a.rect(8, 28, 6, 1, G[0]); a.rect(27, 26, 4, 3, G[1]); a.rect(26, 28, 6, 1, G[2]);
  a.outline(INK); floor(a, 30, 4, 36);
  return a.px;
}

function duck(t) {
  const a = new Art(38, 34), f = F(t), Y = T('#fff6a0', '#ffd43f', '#dc9a1a'), w = (f >> 2) % 4, dy = w & 1, open = f % 48 >= 20 && f % 48 < 26 && (f >> 1) % 2 === 0;
  const leg = (x, up) => { a.rect(x, 26, 1, up ? 2 : 4, ORANGE[1]); a.rect(x, up ? 28 : 30, 3, 1, ORANGE[1]); };
  leg(13, w === 1); leg(19, w === 3);
  a.rect(4, 15 - dy, 3, 4, Y[1]); a.rect(4, 15 - dy, 2, 1, Y[0]); a.rect(6, 17 - dy, 3, 3, Y[1]);   // the tail tips up
  ell(a, 16, 21 - dy, 10, 6, Y);
  ell(a, 14, 21 - dy, 5, 3, [Y[1], Y[2], Y[2]]); a.rect(10, 20 - dy, 7, 1, Y[1]);                    // a folded wing
  orb(a, 25, 11 - dy, 5, Y); a.rect(22, 15 - dy, 5, 3, Y[1]);
  a.rect(30, 11 - dy, 5, open ? 1 : 2, ORANGE[1]); a.rect(30, 11 - dy, 5, 1, ORANGE[0]); if (open) a.rect(30, 13 - dy, 4, 1, ORANGE[2]); else a.rect(33, 12 - dy, 2, 1, ORANGE[2]);
  a.rect(26, 9 - dy, 2, 2, INK); a.put(26, 9 - dy, WHITE); a.put(23, 6 - dy, Y[0]); a.rect(24, 4 - dy, 1, 2, Y[1]);
  a.outline(INK); floor(a, 31, 6, 28);
  return a.px;
}

function chicken(t) {
  const a = new Art(40, 36), f = F(t), W = T('#ffffff', '#f0e8dc', '#c0b0a4'), RED = T('#ff8a8a', '#e0404a', '#8f2238');
  const k = [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 1, 2, 2, 1, 0][(f >> 1) % 16], [hx, hy] = [[25, 10], [28, 17], [28, 24]][k];
  a.rect(13, 28, 1, 4, ORANGE[1]); a.rect(13, 32, 3, 1, ORANGE[1]); a.rect(18, 28, 1, 4, ORANGE[1]); a.rect(18, 32, 3, 1, ORANGE[1]);
  a.rect(4, 12, 3, 7, W[1]); a.rect(4, 12, 3, 1, W[0]); a.rect(6, 10, 3, 6, W[1]); a.rect(6, 10, 3, 1, W[0]); a.rect(8, 14, 3, 4, W[1]);   // tail feathers
  tube(a, [[20, 18], [hx - 2, hy + 1]], W[1], 4);
  ell(a, 15, 21, 9, 7, W); ell(a, 13, 21, 5, 4, [W[1], W[1], W[2]]); a.rect(10, 23, 5, 1, W[2]);
  orb(a, hx, hy, 4, W);
  a.rect(hx - 3, hy - 6, 2, 2, RED[1]); a.rect(hx - 1, hy - 7, 2, 3, RED[1]); a.rect(hx + 1, hy - 6, 2, 2, RED[1]); a.put(hx - 1, hy - 7, RED[0]);   // the comb
  a.rect(hx + 4, hy, 3, 2, ORANGE[1]); a.rect(hx + 4, hy, 3, 1, ORANGE[0]); a.rect(hx + 3, hy + 2, 2, 3, RED[1]); a.put(hx + 4, hy + 4, RED[2]);
  a.rect(hx + 1, hy - 2, 2, 2, INK); a.put(hx + 1, hy - 2, WHITE);
  a.outline(INK); floor(a, 33, 6, 28);
  if (k < 2) a.put(34, 32, GOLD[0]); a.put(36, 33, GOLD[1]); a.put(32, 33, GOLD[1]);   // grain
  return a.px;
}

function pig(t) {
  const a = new Art(40, 34), f = F(t), P = T('#ffd0d8', '#ff9cb0', '#d4607e'), sn = (f % 36) < 4 || ((f % 36) >= 8 && (f % 36) < 12) ? 1 : 0, fl = f % 60 > 54 ? 1 : 0, wg = (f >> 2) % 2;
  for (const [x, y] of [[31, 19], [32, 18], [33, 17], [34, 17], [35, 18], [35, 19], [34, 20 - wg], [33, 19 - wg]]) a.put(x, y - wg, P[2]);   // a curl of tail
  a.rect(10, 27, 5, 4, P[1]); a.rect(10, 30, 5, 1, P[2]); a.rect(24, 27, 5, 4, P[1]); a.rect(24, 30, 5, 1, P[2]); a.put(12, 30, P[1]); a.put(26, 30, P[1]);
  ell(a, 19, 18, 12, 10, P);
  ear(a, 8, 6, 5, 1, P[2]); ear(a, 30, 6 + fl, 5, -1, P[2]); a.put(9, 9, P[1]); a.put(29, 9 + fl, P[1]);
  ell(a, 19, 20 - sn, 5, 3, [P[0], P[0], P[1]]); a.rect(17, 19 - sn, 1, 2, P[2]); a.rect(21, 19 - sn, 1, 2, P[2]);
  eye(a, 11, 14, blinks(f, 44, 20)); eye(a, 25, 14, blinks(f, 44, 20));
  a.rect(9, 19, 2, 1, hex('#ff7a9a')); a.rect(27, 19, 2, 1, hex('#ff7a9a')); a.rect(18, 25, 3, 1, P[2]);
  a.outline(INK); floor(a, 32, 6, 33);
  return a.px;
}

function sheep(t) {
  const a = new Art(42, 34), f = F(t), W = T('#ffffff', '#ece8f4', '#b8b0d0'), D = T('#7a6a8c', '#54446a', '#322644'), ch = (f >> 2) % 4, fl = f % 50 > 45 ? 1 : 0;
  for (const x of [14, 19, 28, 33]) { a.rect(x, 24, 3, 7, D[1]); a.rect(x, 30, 3, 1, D[2]); }
  for (const x of [15, 21, 27, 33]) orb(a, x, 10, 3, [W[0], W[0], W[1]]);
  for (const x of [15, 21, 27, 33]) orb(a, x, 24, 3, [W[1], W[2], W[2]]);
  orb(a, 37, 14, 3, [W[1], W[1], W[2]]); orb(a, 37, 20, 3, [W[1], W[2], W[2]]);
  ell(a, 24, 17, 13, 8, W);
  for (const [x, y] of [[18, 14], [26, 12], [31, 18], [22, 20]]) { a.rect(x, y, 3, 1, W[2]); a.put(x + 3, y + 1, W[2]); }   // curls
  a.rect(1, 13 + fl, 3, 2, D[1]); a.rect(12, 12, 3, 2, D[2]);
  ell(a, 8, 17, 4, 6, D); orb(a, 8, 10, 3, W);
  a.rect(5, 15, 2, 2, WHITE); a.put(6, 16, INK); a.rect(10, 15, 2, 2, WHITE); a.put(11, 16, INK);
  a.rect(7 + (ch === 1 ? 1 : ch === 3 ? -1 : 0), 21, 2, 1, PINK);
  a.outline(INK); floor(a, 32, 6, 38);
  return a.px;
}

function cow(t) {
  const a = new Art(46, 34), f = F(t), W = T('#ffffff', '#f2ecf0', '#bcb0c4'), K = hex('#3c3048'), P = T('#ffc8d0', '#f49ab0', '#c8627e');
  const sw = [0, 1, 0, -1][(f >> 2) % 4], ch = (f >> 2) % 4 === 1 ? 1 : 0;
  tube(a, [[39, 11], [41, 14], [41 + sw, 21]], W[2], 1); a.rect(40 + sw, 21, 3, 3, K);
  for (const x of [15, 20, 31, 35]) { a.rect(x, 23, 3, 8, x === 20 || x === 31 ? W[2] : W[1]); a.rect(x, 29, 3, 2, K); }
  a.rect(25, 23, 5, 2, P[1]); a.put(26, 25, P[2]); a.put(28, 25, P[2]);
  rbox(a, 12, 9, 28, 15, W, 3, 2, 2);
  over(a, 19, 9, 8, 5, K); over(a, 21, 14, 4, 2, K); over(a, 30, 15, 7, 7, K); over(a, 36, 9, 4, 4, K); cut(a, [30, 15], [36, 21]); a.put(30, 15, W[1]); a.put(36, 21, W[1]);
  a.rect(1, 8, 3, 2, P[1]); a.rect(13, 7, 3, 2, P[2]);                            // ears
  rbox(a, 3, 6, 11, 13, W, 2, 2, 0); over(a, 9, 6, 5, 6, K);
  rbox(a, 2 + ch, 14, 12, 6, P, 2, 2, 1); a.rect(5 + ch, 16, 1, 2, P[2]); a.rect(10 + ch, 16, 1, 2, P[2]);
  eye(a, 5, 10, blinks(f, 52, 14)); a.rect(10, 10, 2, 3, WHITE); a.put(11, 11, INK); if (blinks(f, 52, 14)) a.rect(10, 10, 2, 2, K);
  a.rect(12, 20, 2, 3, GOLD[1]); a.put(12, 20, GOLD[0]);
  a.outline(INK); floor(a, 32, 8, 40);
  return a.px;
}

function turtle(t) {
  const a = new Art(42, 28), f = F(t), S = T('#9ce078', '#4fa44c', '#2c6a3c'), K = T('#e4ee98', '#b4cc62', '#728e3c'), R = T('#f4dc9a', '#d0a85c', '#94703a');
  const p = f % 60, hide = p >= 36 && p < 52 ? (p < 38 || p >= 50 ? 1 : 2) : 0, st = hide ? 0 : (f >> 2) % 2, hd = [0, -3, -7][hide];
  if (hide < 2) { a.rect(10 + st, 20, 4, 4, K[1]); a.rect(10 + st, 23, 4, 1, K[2]); a.rect(24 - st, 20, 4, 4, K[1]); a.rect(24 - st, 23, 4, 1, K[2]); }
  const d = hide === 2 ? 4 : 0;
  a.rect(5, 18 + d, 3, 2, K[1]);
  if (hide < 2) { a.rect(28, 15, 5 + hd, 4, K[1]); orb(a, 34 + hd, 15, 3, K); a.rect(35 + hd, 14, 2, 2, INK); a.put(35 + hd, 14, WHITE); a.put(36 + hd, 17, K[2]); }
  ell(a, 18, 18 + d, 12, 10, S, (x, y) => y <= 18 + d);
  a.rect(6, 19 + d, 25, 2, R[1]); a.rect(6, 19 + d, 25, 1, R[0]); a.rect(27, 20 + d, 4, 1, R[2]);
  a.rect(14, 11 + d, 9, 1, S[2]); a.rect(13, 12 + d, 1, 4, S[2]); a.rect(23, 12 + d, 1, 4, S[2]); a.rect(14, 16 + d, 9, 1, S[2]);   // the plates
  a.rect(10, 14 + d, 3, 1, S[2]); a.rect(24, 14 + d, 3, 1, S[2]); a.rect(16, 13 + d, 2, 1, S[0]);
  a.outline(INK); floor(a, 25, 5, 33);
  return a.px;
}

function fish(t) {
  const a = new Art(38, 28), f = F(t), O = T('#9ae0ff', '#3a9ae0', '#1c5aa8'), W = hex('#ffe27a'), sw = (f >> 2) % 2, dy = [0, 0, 1, 1][(f >> 3) % 4], cy = 15 + dy;
  for (let i = 0; i < 6; i++) { const h = sw ? i + 1 : i * 2 + 1; a.rect(8 - i, cy - (h >> 1), 1, h, i > 3 ? O[2] : O[1]); }   // the tail swishes
  a.rect(14, cy - 9, 7, 3, O[2]); a.rect(15, cy - 9, 5, 1, O[1]); cut(a, [14, cy - 9], [20, cy - 9]);
  ell(a, 19, cy, 10, 7, O);
  over(a, 13, cy - 8, 3, 17, W); over(a, 20, cy - 8, 3, 17, W); over(a, 15, cy - 8, 1, 17, hex('#d8c8c0')); over(a, 22, cy - 8, 1, 17, hex('#d8c8c0'));
  a.rect(17, cy + 2, 3, 2, O[2]); a.put(16 + sw, cy + 4, O[2]);
  a.rect(24, cy - 3, 3, 3, WHITE); a.rect(25, cy - 2, 2, 2, INK); a.put(28, cy + 2, O[2]);
  a.outline(INK);
  const b = (f >> 1) % 10; a.rect(32, cy - 4 - b, 2, 2, hex('#bfe8ff')); a.put(32, cy - 4 - b, WHITE); if (b > 3) a.put(34, cy - b, hex('#bfe8ff'));
  return a.px;
}

function crab(t) {
  const a = new Art(44, 30), f = F(t), R = T('#ffa080', '#ec4a30', '#a4221e'), s = (f >> 2) % 8, dx = [0, 0, 1, 1, 0, 0, -1, -1][s], snapL = s === 1 || s === 3, snapR = s === 5 || s === 7, st = (f >> 2) % 2;
  for (let i = 0; i < 3; i++) {                                                 // six legs step in turn
    const k = (i + st) % 2;
    tube(a, [[13 + dx, 19 + i * 2], [8 + dx - i, 21 + i * 2 - k], [7 + dx - i, 25 + (i > 0 ? 1 : 0) - k]], R[1], 1);
    tube(a, [[31 + dx, 19 + i * 2], [36 + dx + i, 21 + i * 2 - 1 + k], [37 + dx + i, 25 + (i > 0 ? 1 : 0) - 1 + k]], R[2], 1);
  }
  const claw = (cx, open, c) => { tube(a, [[cx < 22 ? 13 + dx : 30 + dx, 15], [cx, 11]], c[1]); orb(a, cx, 8, 3, c); if (open) cut(a, [cx, 4], [cx, 5], [cx, 6], [cx + 1, 5], [cx - 1, 5], [cx, 7]); else a.rect(cx, 5, 1, 3, c[2]); };
  claw(7 + dx, !snapL, R); claw(37 + dx, !snapR, [R[1], R[1], R[2]]);
  ell(a, 22 + dx, 19, 10, 6, R);
  for (const x of [18, 25]) { a.rect(x + dx, 10, 1, 4, R[1]); a.rect(x - 1 + dx, 7, 3, 3, WHITE); a.rect(x + dx, 8, 1, 2, INK); }
  a.rect(20 + dx, 21, 5, 1, R[2]); a.put(19 + dx, 20, R[2]); a.put(25 + dx, 20, R[2]); a.rect(16 + dx, 16, 2, 1, R[0]);
  a.outline(INK); floor(a, 27, 8, 36);
  return a.px;
}

function bee(t) {
  const a = new Art(36, 34), f = F(t), Y = T('#fff08a', '#ffc830', '#d08a14'), K = hex('#3a2c3c'), W = T('#f4fcff', '#c8e6f8', '#8eb6dc'), dy = [0, 1, 2, 1][(f >> 2) % 4], cy = 16 + dy, up = f % 2;
  if (up) { ell(a, 13, cy - 10, 4, 5, W); ell(a, 19, cy - 9, 3, 4, [W[1], W[1], W[2]]); } else { ell(a, 11, cy - 6, 6, 2, W); ell(a, 20, cy - 7, 4, 2, [W[1], W[1], W[2]]); }
  a.rect(6, cy, 3, 1, K); a.rect(7, cy - 1, 2, 3, K);                            // the sting
  ell(a, 17, cy, 9, 6, Y);
  over(a, 10, cy - 7, 3, 14, K); over(a, 15, cy - 7, 3, 14, K);
  tube(a, [[22, cy - 6], [23, cy - 9]], K, 1); tube(a, [[24, cy - 5], [27, cy - 8]], K, 1); a.rect(23, cy - 10, 2, 2, K); a.rect(27, cy - 9, 2, 2, K);
  eye(a, 21, cy - 2, blinks(f, 48)); a.put(25, cy - 1, K); a.put(25, cy, K); a.rect(22, cy + 2, 3, 1, Y[2]); a.rect(19, cy + 1, 2, 1, hex('#ff9a8a'));
  a.outline(INK); floor(a, 31, 10 + dy, 24 - dy);
  return a.px;
}

function butterfly(t) {
  const a = new Art(40, 36), f = F(t), P = T('#ffb8e6', '#ec62bc', '#9e2c86'), B = T('#a8e4ff', '#4cacf0', '#2866b8'), K = hex('#3a2c3c'), k = [0, 1, 2, 1][(f >> 1) % 4], dy = k === 2 ? 1 : 0;
  const rx = [7, 4, 1][k], rl = [5, 3, 1][k];
  ell(a, 18 - rx, 12 + dy, rx, 7, P); ell(a, 21 + rx, 12 + dy, rx, 7, [P[1], P[1], P[2]]);
  ell(a, 18 - rl, 23 + dy, rl, 5, B); ell(a, 21 + rl, 23 + dy, rl, 5, [B[1], B[1], B[2]]);
  if (k < 2) { for (const s of [-1, 1]) { const x = s < 0 ? 18 - rx : 21 + rx; a.rect(x - 1, 10 + dy, 2, 3, HLT); a.put(x + s * (rx - 2), 15 + dy, P[0]); a.put(s < 0 ? 18 - rl : 21 + rl, 24 + dy, WHITE); } }
  a.rect(19, 8 + dy, 2, 19, K); a.rect(19, 12 + dy, 2, 1, STEEL[2]); a.rect(19, 16 + dy, 2, 1, STEEL[2]); a.rect(19, 20 + dy, 2, 1, STEEL[2]);
  a.rect(18, 6 + dy, 4, 3, K); a.put(18, 7 + dy, WHITE); a.put(21, 7 + dy, WHITE);
  tube(a, [[18, 5 + dy], [16, 2 + dy]], K, 1); tube(a, [[21, 5 + dy], [23, 2 + dy]], K, 1); a.put(15, 2 + dy, K); a.put(24, 2 + dy, K);
  a.outline(INK); floor(a, 33, 13 + k * 2, 26 - k * 2);
  return a.px;
}

function bat(t) {
  const a = new Art(46, 32), f = F(t), P = T('#c0a8f0', '#8464cc', '#4e3890'), k = [0, 1, 2, 1][(f >> 1) % 4], u = [6, 0, -6][k], cy = 14 + [0, 1, 2][k];
  for (let i = 0; i < 13; i++) {                                                // wings in three held positions
    const top = cy - 3 - Math.round(i * u / 12), h = 8 - Math.round(i * 5 / 12) - (i % 4 === 2 ? 1 : 0);
    a.rect(17 - i, top, 1, h, i % 4 === 0 ? P[2] : P[1]); a.put(17 - i, top, P[0]);
    a.rect(28 + i, top, 1, h, P[2]); a.put(28 + i, top, P[1]);
  }
  ear(a, 17, cy - 10, 4, 1, P[1]); ear(a, 28, cy - 10, 4, -1, P[2]); a.put(18, cy - 7, PINK); a.put(27, cy - 7, PINK);
  ell(a, 22, cy, 6, 7, P); a.rect(18, cy - 6, 2, 1, P[1]);
  ell(a, 23, cy + 3, 3, 3, [P[0], P[0], P[1]]);
  a.rect(19, cy - 3, 3, 3, WHITE); a.rect(20, cy - 2, 2, 2, INK); a.rect(24, cy - 3, 3, 3, WHITE); a.rect(25, cy - 2, 2, 2, INK);
  a.rect(21, cy + 1, 4, 1, P[2]); a.put(22, cy + 2, WHITE);
  a.rect(20, cy + 8, 2, 1, P[2]); a.rect(24, cy + 8, 2, 1, P[2]);
  a.outline(INK); floor(a, 29, 14 + k, 31 - k);
  return a.px;
}

function bird(t) {
  const a = new Art(40, 32), f = F(t), B = T('#a8dcff', '#4ea0f0', '#2c60b8'), C = T('#fff6dc', '#f4e2b0', '#c8b080'), k = [0, 1, 2, 1][(f >> 1) % 4], cy = 15 + [1, 0, -1][k];
  a.rect(4, cy - 2, 6, 2, B[2]); a.rect(5, cy, 6, 2, B[1]); a.rect(3, cy - 3, 3, 1, B[2]);   // tail
  ell(a, 18, cy, 9, 5, B); ell(a, 20, cy + 2, 6, 3, C, (x, y) => a.has(x, y));
  orb(a, 27, cy - 4, 4, B);
  a.rect(31, cy - 4, 4, 2, ORANGE[1]); a.rect(31, cy - 4, 4, 1, ORANGE[0]); a.put(34, cy - 3, ORANGE[2]);
  a.rect(28, cy - 6, 2, 2, INK); a.put(28, cy - 6, WHITE); a.rect(26, cy - 2, 2, 1, hex('#ff9a8a'));
  for (let i = 0; i < 7; i++) {
    if (k === 0) { a.rect(11 + (i >> 1), cy - 3 - i, 9 - i, 1, i ? B[1] : B[2]); a.put(11 + (i >> 1), cy - 3 - i, B[0]); }
    if (k === 2) a.rect(11 + (i >> 1), cy + 1 + i, 9 - i, 1, B[2]);
  }
  if (k === 1) { ell(a, 15, cy - 1, 6, 2, [B[1], B[2], B[2]]); a.rect(10, cy - 2, 8, 1, B[2]); }
  a.outline(INK); floor(a, 29, 12, 26);
  return a.px;
}

function snail(t) {
  const a = new Art(42, 28), f = F(t), S = T('#ffd890', '#ec964a', '#aa562a'), B = T('#fff4b8', '#ecd680', '#b49c4c'), st = [0, 0, 1, 2, 2, 1][(f >> 2) % 6], ev = (f >> 3) % 2;
  a.rect(5, 21, 27 + st, 4, B[1]); a.rect(5, 21, 27 + st, 1, B[0]); a.rect(5, 24, 27 + st, 1, B[2]); cut(a, [5, 21], [5, 24], [6, 24]);
  a.rect(28 + st, 14, 5, 10, B[1]); a.rect(28 + st, 14, 1, 7, B[0]); a.rect(32 + st, 16, 1, 8, B[2]); a.rect(33 + st, 18, 2, 6, B[1]); a.rect(33 + st, 23, 2, 1, B[2]);
  a.rect(28 + st, 10 + ev, 1, 4 - ev, B[1]); a.rect(32 + st, 11 - ev, 1, 3 + ev, B[1]); a.rect(27 + st, 8 + ev, 3, 3, B[1]); a.rect(31 + st, 9 - ev, 3, 3, B[1]); a.rect(28 + st, 9 + ev, 2, 2, INK); a.rect(32 + st, 10 - ev, 2, 2, INK);
  a.rect(31 + st, 19, 3, 1, B[2]); a.put(30 + st, 18, B[2]);
  orb(a, 17, 13, 8, S);
  a.rect(13, 9, 8, 1, S[2]); a.rect(21, 10, 1, 7, S[2]); a.rect(13, 17, 8, 1, S[2]); a.rect(12, 12, 1, 5, S[2]); a.rect(13, 12, 5, 1, S[2]); a.rect(18, 13, 1, 2, S[2]); a.rect(15, 14, 3, 1, S[2]);
  a.rect(11, 8, 2, 1, HLT);
  a.outline(INK); floor(a, 26, 4, 36);
  return a.px;
}

function mouse(t) {
  const a = new Art(40, 34), f = F(t), M = T('#e4e0f0', '#aea8c4', '#706a8e'), W = hex('#ffffff'), p = f % 48, bites = Math.min(3, Math.floor(p / 12)), nib = p % 12 < 6 && (f >> 1) % 2 ? 1 : 0, tl = (f >> 3) % 2;
  tube(a, [[22, 28], [29, 29], [32, 26 - tl], [31, 22 - tl * 2]], PINK, 1); tube(a, [[22, 29], [29, 30]], PINK, 1);
  ell(a, 17, 24, 7, 6, M);
  a.rect(12, 30, 4, 2, PINK); a.rect(18, 30, 4, 2, PINK);
  for (const [x, c] of [[9, M], [25, [M[1], M[1], M[2]]]]) { orb(a, x, 6, 4, c); orb(a, x, 6, 2, [PINK, PINK, hex('#d06a84')]); }
  ell(a, 17, 13 + nib, 8, 6, M);
  eye(a, 12, 11 + nib, blinks(f, 44, 9)); eye(a, 21, 11 + nib, blinks(f, 44, 9));
  a.rect(16, 15 + nib, 2, 1, PINK); a.put(11, 15 + nib, M[0]); a.put(23, 15 + nib, M[2]);
  grid(a, 13 + bites, 19, ['......hh.', '....hhmm.', '..hhmmmmm', 'hhmmdmmmm', 'mmmmmmdmm', 'ddddddddd'].map((r) => r.slice(bites)), { h: GOLD[0], m: GOLD[1], d: GOLD[2] });   // a wedge of cheese, nibbled shorter
  a.rect(11, 22, 2, 2, M[0]); a.rect(22, 22, 2, 2, M[1]);
  a.outline(INK); floor(a, 32, 8, 30);
  return a.px;
}

function hedgehog(t) {
  const a = new Art(42, 30), f = F(t), S = T('#c09a74', '#86604a', '#4e342a'), C = T('#fff0d4', '#f0d4a8', '#c09c70'), br = f % 40 > 33 ? 1 : 0, sn = (f >> 2) % 4 === 1 ? -1 : 0;
  for (let x = 6; x <= 28; x += 2) { const top = 18 - Math.round(11 * Math.sqrt(Math.max(0, 1 - ((x - 17) / 12.4) ** 2))); a.rect(x, top - 1 - br - (x % 4 ? 0 : 1), 1, 3 + br, S[x < 14 ? 1 : 2]); }   // spines, which bristle
  ell(a, 17, 18, 12, 10, S, (x, y) => y <= 22);
  for (const [x, y] of [[10, 13], [15, 11], [20, 13], [13, 17], [19, 18], [24, 16]]) { a.put(x, y, S[0]); a.put(x + 1, y + 1, S[0]); a.put(x + 1, y + 2, S[2]); }
  a.rect(9, 22, 19, 2, C[2]);
  ell(a, 30, 19, 5, 4, C); a.rect(34, 19 + sn, 4, 3, C[1]); a.rect(34, 19 + sn, 4, 1, C[0]); a.rect(37, 19 + sn, 2, 2, INK);
  orb(a, 27, 14, 2, [C[1], C[2], C[2]]);
  a.rect(31, 17, 2, 2, INK); a.put(31, 17, WHITE); a.rect(29, 21, 2, 1, hex('#ffa8a0')); a.put(34, 22, C[2]);
  a.rect(11, 24, 4, 2, C[1]); a.rect(24, 24, 4, 2, C[1]); a.put(14, 25, C[2]); a.put(27, 25, C[2]);
  a.outline(INK); floor(a, 27, 6, 36);
  return a.px;
}

function penguin(t) {
  const a = new Art(36, 38), f = F(t), K = T('#66709a', '#3a4266', '#1e223c'), W = T('#ffffff', '#eef0f8', '#c0c4dc'), w = (f >> 2) % 4, dx = w === 1 ? -1 : w === 3 ? 1 : 0;
  a.rect(11, 32 - (w === 3 ? 1 : 0), 6, 2, ORANGE[1]); a.rect(11, 32 - (w === 3 ? 1 : 0), 6, 1, ORANGE[0]); a.rect(19, 32 - (w === 1 ? 1 : 0), 6, 2, ORANGE[1]); a.rect(23, 33 - (w === 1 ? 1 : 0), 2, 1, ORANGE[2]);
  if (w === 1) tube(a, [[9, 18], [4, 23]], K[1], 3); else a.rect(6 + dx, 17, 3, 10, K[1]);
  if (w === 3) tube(a, [[25, 18], [30, 23]], K[2], 3); else a.rect(27 + dx, 17, 3, 10, K[2]);
  ell(a, 18 + dx, 19, 9, 13, K);
  ell(a, 18 + dx, 23, 6, 8, W); ell(a, 15 + dx, 12, 3, 3, [W[0], W[0], W[0]]); ell(a, 21 + dx, 12, 3, 3, [W[0], W[0], W[1]]);
  eye(a, 14 + dx, 11, blinks(f, 48, 5)); eye(a, 21 + dx, 11, blinks(f, 48, 5));
  a.rect(17 + dx, 14, 3, 2, ORANGE[1]); a.rect(17 + dx, 14, 3, 1, ORANGE[0]); a.put(18 + dx, 16, ORANGE[2]);
  a.rect(12 + dx, 15, 2, 1, PINK); a.rect(23 + dx, 15, 2, 1, PINK);
  a.outline(INK); floor(a, 35, 7, 29);
  return a.px;
}

function robot(t) {
  const a = new Art(40, 42), f = F(t), R = T('#eef2f8', '#aab6cc', '#6c7694'), SC = hex('#14213c'), CY = hex('#6cf0ff'), on = (f >> 2) % 4 < 2, dy = (f >> 3) % 2, wave = f % 48 >= 24 && f % 48 < 40 ? 1 + ((f >> 2) % 2) : 0, happy = wave > 0;
  a.rect(12, 35, 5, 3, R[1]); a.rect(21, 35, 5, 3, R[2]); a.rect(10, 38, 8, 2, R[2]); a.rect(20, 38, 8, 2, R[2]); a.rect(10, 38, 8, 1, R[1]);
  a.rect(5, 25 + dy, 4, 8, R[1]); a.rect(5, 25 + dy, 1, 8, R[0]); a.rect(4, 33 + dy, 2, 3, R[2]); a.rect(8, 33 + dy, 2, 3, R[2]);   // left arm and its claw
  if (wave) { const hx = wave === 1 ? 33 : 35; tube(a, [[29, 26 + dy], [hx - 1, 19 + dy]], R[2], 3); a.rect(hx - 2, 15 + dy, 2, 3, R[1]); a.rect(hx + 2, 15 + dy, 2, 3, R[1]); }
  else { a.rect(29, 25 + dy, 4, 8, R[2]); a.rect(28, 33 + dy, 2, 3, R[2]); a.rect(32, 33 + dy, 2, 3, R[2]); }
  rbox(a, 10, 23 + dy, 18, 13, R, 2, 3, 2);
  a.rect(13, 26 + dy, 7, 5, SC); for (let i = 0; i < 3; i++) a.rect(14 + i * 2, 29 + dy - ((f >> 2) + i) % 3, 1, 1 + ((f >> 2) + i) % 3, hex('#7dff9a'));   // a little level meter
  a.rect(22, 26 + dy, 2, 2, hex('#ffd23f')); a.rect(22, 29 + dy, 2, 2, hex('#ff5d7a'));
  a.rect(16, 21 + dy, 6, 2, R[2]);
  a.rect(18, 3 + dy, 2, 5, R[2]); a.rect(17, 1 + dy, 4, 3, on ? hex('#ff5d5d') : hex('#8a2c3c')); a.put(17, 1 + dy, on ? HLT : hex('#c04a5a'));
  a.rect(5, 12 + dy, 3, 6, R[1]); a.rect(30, 12 + dy, 3, 6, R[2]);
  rbox(a, 8, 8 + dy, 22, 14, R, 2, 3, 2);
  a.rect(11, 11 + dy, 16, 8, SC); a.rect(11, 11 + dy, 16, 1, R[2]); a.rect(24, 12 + dy, 2, 1, hex('#2c4470'));
  for (const x of [14, 21]) { if (happy) { a.rect(x, 14 + dy, 3, 1, CY); a.put(x - 1, 15 + dy, CY); a.put(x + 3, 15 + dy, CY); } else if (blinks(f, 40, 20)) a.rect(x, 15 + dy, 3, 1, CY); else { a.rect(x, 13 + dy, 3, 3, CY); a.put(x, 13 + dy, WHITE); } }
  a.rect(17, 17 + dy, 4, 1, CY);
  a.outline(INK); floor(a, 40, 7, 31);
  if (on) { a.put(15, 2 + dy, hex('#ff9a9a')); a.put(22, 2 + dy, hex('#ff9a9a')); a.put(19, dy - 1, hex('#ff9a9a')); }
  return a.px;
}

function ghost(t) {
  const a = new Art(36, 40), f = F(t), W = T('#ffffff', '#eaeefa', '#b4bedc'), dy = [0, 1, 2, 1][(f >> 2) % 4], ph = (f >> 2) % 2, top = 4 + dy;
  ell(a, 18, top + 10, 10, 10, W, (x, y) => y <= top + 10);
  a.rect(8, top + 11, 21, 15, W[1]); a.rect(8, top + 11, 2, 12, W[0]); a.rect(26, top + 11, 3, 15, W[2]);
  for (let i = 0; i < 5; i++) { const x = 8 + i * 4 + (i ? 1 : 0), w = i ? 4 : 5, long = (i + ph) % 2; a.rect(x, top + 26, w, long ? 3 : 1, i > 3 ? W[2] : W[1]); if (long) cut(a, [x, top + 28], [x + w - 1, top + 28]); }   // the hem ripples
  a.rect(5, top + 14 + ph, 3, 4, W[1]); a.rect(5, top + 14 + ph, 3, 1, W[0]); a.rect(29, top + 15 - ph, 3, 4, W[2]);
  for (const x of [13, 21]) { if (blinks(f, 56, 12)) a.rect(x, top + 11, 3, 1, INK); else { a.rect(x, top + 8, 3, 4, INK); a.put(x, top + 8, WHITE); } }
  a.rect(17, top + 14, 3, 2, INK); a.put(17, top + 14, hex('#3a2c4c')); a.rect(11, top + 13, 2, 1, PINK); a.rect(24, top + 13, 2, 1, PINK);
  a.outline(INK); floor(a, 37, 9 + dy, 27 - dy);
  return a.px;
}

function skeleton(t) {
  const a = new Art(36, 44), f = F(t), B = T('#ffffff', '#ece8d8', '#b4ac94'), DK = hex('#2c2440'), dy = (f >> 2) % 2, jaw = f % 36 >= 24 && (f >> 1) % 2 ? 1 : 0, wv = (f >> 2) % 2;
  a.rect(13, 35, 2, 5, B[1]); a.rect(20, 35, 2, 5, B[2]); a.rect(11, 39, 5, 2, B[1]); a.rect(20, 39, 5, 2, B[1]); a.rect(11, 39, 5, 1, B[0]);
  a.rect(12, 32 + dy, 11, 3, B[1]); a.rect(12, 32 + dy, 11, 1, B[0]); a.rect(21, 33 + dy, 2, 2, B[2]); a.rect(16, 34 + dy, 3, 1, DK);
  a.rect(12, 22 + dy, 11, 10, DK); a.rect(17, 21 + dy, 2, 11, B[1]);
  for (let i = 0; i < 3; i++) { a.rect(11 + (i === 2 ? 1 : 0), 23 + dy + i * 3, 13 - (i === 2 ? 2 : 0), 2, B[1]); a.rect(11 + (i === 2 ? 1 : 0), 23 + dy + i * 3, 11, 1, B[0]); a.rect(22 - (i === 2 ? 1 : 0), 23 + dy + i * 3, 2, 2, B[2]); }
  tube(a, [[10, 23 + dy], [7, 28 + dy], [7, 33 + dy]], B[1]); a.rect(6, 33 + dy, 4, 3, B[1]);
  tube(a, [[24, 23 + dy], [28, 21 + dy], [wv ? 31 : 29, 15 + dy]], B[2]); a.rect(wv ? 30 : 28, 11 + dy, 4, 4, B[1]); a.rect(wv ? 30 : 28, 11 + dy, 4, 1, B[0]);   // a wave
  rbox(a, 13, 15 + dy, 10, 5 + jaw, B, 1, 2, 1);
  rbox(a, 9, 3 + dy, 18, 14, B, 3, 3, 0);
  a.rect(12, 8 + dy, 4, 5, INK); a.rect(20, 8 + dy, 4, 5, INK); a.put(13, 10 + dy, WHITE); a.put(21, 10 + dy, WHITE);
  a.put(17, 13 + dy, INK); a.put(18, 13 + dy, INK); a.put(18, 14 + dy, INK);
  a.rect(14, 17 + dy, 8, 1 + jaw, INK); for (const x of [15, 17, 19]) a.put(x, 17 + dy, B[0]);
  a.outline(INK); floor(a, 41, 8, 28);
  return a.px;
}

function mushroom(t) {
  const a = new Art(38, 38), f = F(t), R = T('#ff9a86', '#ea443e', '#a22036'), C = T('#fffaea', '#f4e4c4', '#c8ae8e'), SH = T('#b07a4c', '#7c4e2c', '#4c2c18'), w = (f >> 2) % 4, dy = w & 1;
  const foot = (x, up) => { a.rect(x, 32 - up, 6, 3, SH[1]); a.rect(x, 32 - up, 6, 1, SH[0]); a.rect(x + 4, 33 - up, 2, 2, SH[2]); };
  foot(w === 1 ? 9 : 11, w === 1 ? 2 : 0); foot(w === 3 ? 23 : 21, w === 3 ? 2 : 0);
  a.rect(8, 22 - dy + (w === 1 ? -1 : 0), 3, 4, C[1]); a.rect(27, 22 - dy + (w === 3 ? -1 : 0), 3, 4, C[2]);
  rbox(a, 11, 16 - dy, 16, 17, C, 2, 3, 1);
  ell(a, 19, 15 - dy, 15, 11, R, (x, y) => y <= 17 - dy);
  a.rect(6, 17 - dy, 27, 1, R[2]); a.rect(12, 18 - dy, 14, 1, C[2]);
  for (const [x, y, r] of [[11, 10, 2], [20, 7, 2], [27, 12, 2]]) orb(a, x, y - dy, r, [WHITE, WHITE, hex('#f0d8d0')]);
  a.rect(15, 13 - dy, 2, 2, WHITE); a.rect(7, 14 - dy, 2, 1, WHITE);
  eye(a, 14, 22 - dy, blinks(f, 52, 3)); eye(a, 21, 22 - dy, blinks(f, 52, 3));
  a.rect(17, 26 - dy, 3, 1, C[2]); a.put(16, 25 - dy, C[2]); a.put(20, 25 - dy, C[2]); a.rect(12, 25 - dy, 2, 1, PINK); a.rect(23, 25 - dy, 2, 1, PINK);
  a.outline(INK); floor(a, 35, 7, 31);
  return a.px;
}

function dragon(t) {
  const a = new Art(56, 44), f = F(t), G = T('#a8f0b8', '#48c488', '#1f7e5e'), Y = T('#fff8c8', '#f8e490', '#c8b058'), M = T('#ffd08a', '#f58a4a', '#a8442c');
  const k = [0, 1, 2, 1][Math.floor(f / 3) % 4], p = f % 48, bl = blinks(f, 48, 30), fire = p >= 4 && p < 9 ? (p < 6 ? 1 : 2) : 0;
  // a bat wing behind the body: an arm to the wrist, three fingers, skin stretched between them
  const root = [22, 25], W = [
    { w: [13, 4], f: [[2, 6], [4, 17], [12, 22]], m: [[9, 10], [10, 16]] },
    { w: [10, 12], f: [[0, 13], [2, 23], [10, 27]], m: [[6, 16], [8, 21]] },
    { w: [9, 18], f: [[1, 21], [3, 29], [11, 30]], m: [[6, 22], [8, 26]] },
  ][k];
  poly(a, [root, W.w, W.f[0], W.m[0], W.f[1], W.m[1], W.f[2]], M[1]);
  poly(a, [root, W.w, W.f[2]], M[0]);
  for (const q of W.f) a.line(W.w[0], W.w[1], q[0], q[1], M[2]);
  tube(a, [root, W.w], G[1], 2); a.rect(W.w[0], W.w[1], 2, 2, G[0]);
  // the tail, with a leaf at its tip
  tube(a, [[19, 35], [11, 37], [6, 36]], G[1], 3); a.rect(8, 39, 9, 1, G[2]);
  grid(a, 0, 32, ['...ll.', '..lmmm', '.lmmmm', 'lmmmmm', '.mmmmd', '..mmdd', '...dd.'], { l: M[0], m: M[1], d: M[2] });
  a.rect(11, 36, 2, 1, M[1]); a.rect(15, 35, 2, 1, M[1]);                         // two soft bumps along it
  a.rect(19, 37, 7, 3, G[1]); a.rect(19, 37, 7, 1, G[0]); a.rect(30, 37, 7, 3, G[1]); a.rect(30, 39, 7, 1, G[2]);
  ell(a, 26, 29, 10, 9, G);
  ell(a, 29, 31, 6, 7, Y, (x, y) => a.has(x, y)); over(a, 24, 27, 11, 1, Y[2]); over(a, 23, 30, 13, 1, Y[2]); over(a, 23, 33, 13, 1, Y[2]); over(a, 24, 36, 11, 1, Y[2]);
  a.put(25, 39, WHITE); a.put(23, 39, WHITE); a.put(36, 39, WHITE); a.put(34, 39, WHITE);
  grid(a, 20, 9, ['.lll..', 'lmddm.', 'lmdddm', '.mmmmm', '..mmmm'], { l: G[0], m: G[1], d: M[1] });   // a rounded ear fin
  ell(a, 34, 13, 9, 8, G); rbox(a, 37, 12, 10, 8, G, 3, 2, 1);
  a.rect(34, 24, 5, 3, G[1]); a.rect(34, 24, 5, 1, G[0]); a.put(38, 26, WHITE);   // a small arm
  a.put(44, 14, G[2]); a.put(42, 14, G[2]); a.rect(32, 17, 2, 1, PINK);
  if (fire) { a.rect(42, 17, 4, 2, hex('#7a2a34')); a.put(42, 17, WHITE); } else { a.rect(40, 17, 5, 1, G[2]); a.put(39, 16, G[2]); }
  if (bl) a.rect(35, 12, 3, 1, INK); else { a.rect(35, 9, 3, 4, INK); a.rect(35, 9, 2, 2, WHITE); }
  const FL = { o: hex('#ff9a2a'), y: hex('#ffe27a'), w: WHITE, r: hex('#e0404a') };
  if (fire === 1) grid(a, 48, 16, ['.o.', 'oyo', '.o.'], FL);
  if (fire === 2) grid(a, 48, 15, ['.oo....', 'oyyoo..', 'oywyyor', 'oyyoo..', '.oo....'], FL);
  a.outline(INK); floor(a, 41, 5, 40);
  const SM = T('#f4f4ff', '#c4c8e0', '#8a8eb0');                                 // then a puff of smoke
  if (p >= 9 && p < 12) orb(a, 50, 13, 2, SM);
  if (p >= 12 && p < 15) { a.rect(50, 7, 3, 2, SM[1]); a.put(53, 9, SM[2]); a.put(49, 10, SM[2]); }
  if (p >= 15 && p < 18) { a.put(51, 3, SM[2]); a.put(53, 5, SM[2]); }
  return a.px;
}

function golem(t) {
  const a = new Art(42, 42), f = F(t), S = T('#d0d4e0', '#9096aa', '#5a5e78'), MS = T('#b4f08a', '#5cb84c', '#2e7a34'), g = [0, 1, 2, 2, 1, 0, 0, 0][(f >> 2) % 8], GL = [hex('#2e7894'), hex('#5cdcff'), hex('#e4fbff')][g], dy = (f >> 3) % 4 === 1 ? 1 : 0;
  rbox(a, 11, 30, 9, 9, S, 2, 2, 2); rbox(a, 22, 30, 9, 9, [S[1], S[1], S[2]], 2, 3, 2);
  rbox(a, 2, 16 + dy, 9, 12, S, 2, 2, 1); rbox(a, 1, 26 + dy, 10, 8, S, 2, 2, 2);                       // boulder arms
  rbox(a, 31, 16 + dy, 9, 12, [S[1], S[1], S[2]], 2, 3, 1); rbox(a, 31, 26 + dy, 10, 8, [S[1], S[1], S[2]], 2, 3, 2);
  rbox(a, 9, 14 + dy, 24, 18, S, 3, 4, 2);
  rbox(a, 13, 3 + dy, 16, 12, S, 2, 3, 1);
  a.rect(15, 7 + dy, 12, 4, INK); a.rect(17, 8 + dy, 3, 2, GL); a.rect(23, 8 + dy, 3, 2, GL);
  a.rect(19, 20 + dy, 4, 4, INK); a.rect(20, 21 + dy, 2, 2, GL); a.put(19, 20 + dy, S[2]); a.put(22, 20 + dy, S[2]); a.put(19, 23 + dy, S[2]); a.put(22, 23 + dy, S[2]);   // a stone heart
  a.rect(13, 3 + dy, 7, 2, MS[1]); a.rect(14, 3 + dy, 4, 1, MS[0]); a.put(15, 5 + dy, MS[1]); a.put(18, 5 + dy, MS[2]);
  a.rect(2, 16 + dy, 6, 2, MS[1]); a.rect(3, 16 + dy, 3, 1, MS[0]); a.put(4, 18 + dy, MS[2]); a.rect(26, 14 + dy, 5, 2, MS[1]); a.put(27, 14 + dy, MS[0]); a.put(29, 16 + dy, MS[2]);
  a.rect(12, 26 + dy, 1, 3, S[2]); a.put(13, 28 + dy, S[2]); a.rect(14, 29 + dy, 2, 1, S[2]); a.rect(26, 18 + dy, 3, 1, S[0]); a.rect(33, 29 + dy, 3, 1, S[1]); a.rect(4, 29 + dy, 3, 1, S[0]);
  a.outline(INK); floor(a, 40, 6, 36);
  if (g === 2) { a.put(16, 8 + dy, GL); a.put(26, 9 + dy, GL); a.put(18, 7 + dy, hex('#5cdcff')); a.put(24, 7 + dy, hex('#5cdcff')); }
  return a.px;
}

// ---------- people ----------
// A small chunky person, front on: a big head, a short body, two eyes. `cx` is the middle, `by` the
// ground. Hands are placed by their top-left corner, measured from (cx, by); arms follow them.
const SKIN = [T('#ffe4cc', '#f6c6a0', '#cc8e6c'), T('#f4c898', '#dca06a', '#a46e44'), T('#cc9060', '#a66c40', '#704626'), T('#94643f', '#70462c', '#462816')];
const HAIR = { black: T('#5a4a6a', '#3a2c4c', '#20162c'), brown: T('#a8683a', '#7a4424', '#4c2814'), blond: T('#fff0a0', '#f0c850', '#b88a24'), red: T('#ff9a5a', '#e0582a', '#9a3218'), pink: T('#ffb0d8', '#f06aa8', '#a83874'), grey: T('#eef0f8', '#c0c4d8', '#8a8eac'), teal: T('#9af0e0', '#3cc0b0', '#1c7a78') };
const CLOTH = { red: T('#ff8a8a', '#e0404a', '#8f2238'), blue: T('#8ac4ff', '#3f7ee0', '#24489a'), green: T('#9af0a8', '#3cbc6a', '#1c7a4a'), yellow: T('#fff08a', '#ffc830', '#c88a14'), purple: T('#c8a8ff', '#8a5ce0', '#52309a'), orange: T('#ffc07a', '#f08a30', '#a8541a'), white: T('#ffffff', '#e6e8f4', '#b0b4cc'), teal: T('#9af0e0', '#3cc0b0', '#1c7a78'), navy: T('#7a8ac0', '#4a5890', '#2c3660'), grey: T('#b8bccc', '#82869c', '#54586e'), pink: T('#ffc0dc', '#f47eb0', '#b04478') };
function person(a, cx, by, o) {
  const { skin: S, hair: H, style = 0, shirt: C, pants: P = CLOTH.navy, shoes = hex('#3a2c3c'), L = [-9, -8], R = [6, -8], hd = 0, bob = 0, legs = 0, eyes = 'open', mouth = 'smile', look = 0, part = 'all', glasses = 0, fist = 0 } = o;
  const uy = by - bob, top = uy - 28 + hd;
  const arm = ([hx, hy], side) => {
    tube(a, [[cx + (side < 0 ? -9 : 6), uy - 14], [cx + hx, uy + hy]], side < 0 ? C[1] : C[2], 3);
    a.rect(cx + hx, uy + hy, 3, 3, S[1]); a.put(cx + hx, uy + hy, S[0]); a.put(cx + hx + 2, uy + hy + 2, S[2]);
  };
  if (part === 'all' || part === 'body') {
    if (legs >= 0) {
      const l = legs === 1 ? 2 : 0, r = legs === 2 ? 2 : 0;
      a.rect(cx - 5, by - 7, 4, 7 - l, P[1]); a.rect(cx + 1, by - 7, 4, 7 - r, P[2]); a.rect(cx - 5, by - 7, 1, 5 - l, P[0]);
      a.rect(cx - 6, by - 2 - l, 5, 2, shoes); a.rect(cx + 1, by - 2 - r, 5, 2, shoes); a.put(cx - 6, by - 2 - l, STEEL[2]); a.put(cx + 1, by - 2 - r, STEEL[2]);
    }
    if (!o.Lf && !o.noArms) arm(L, -1); if (!o.Rf && !o.noArms) arm(R, 1);
    rbox(a, cx - 6, uy - 15, 12, 10, C, 1, 2, 1);
    if (legs >= 0) a.rect(cx - 6, uy - 6, 12, 1, P[2]);
  }
  if (part === 'all' || part === 'head') {
    if (style === 1) { a.rect(cx - 9, top + 3, 3, 15, H[1]); a.rect(cx - 9, top + 3, 1, 14, H[0]); a.rect(cx + 6, top + 3, 3, 15, H[2]); }
    if (style === 3) ell(a, cx, top + 5, 10, 8, H, (x, y) => y <= top + 8);
    if (style === 5) { a.rect(cx + 7, top + 2, 4, 9, H[2]); a.rect(cx + 8, top + 11, 2, 2, H[2]); a.rect(cx + 7, top + 2, 4, 1, H[1]); }
    rbox(a, cx - 8, top, 16, 14, S, 3, 2, 1);
    if (style === 3) { ell(a, cx, top + 5, 10, 8, H, (x, y) => y <= top + 3); a.rect(cx - 8, top + 4, 2, 3, H[1]); a.rect(cx + 6, top + 4, 2, 3, H[2]); a.put(cx - 4, top + 1, H[0]); a.put(cx + 2, top + 2, H[2]); a.put(cx - 1, top - 1, H[0]); }
    else if (style === 6) { over(a, cx - 8, top, 16, 2, H[1]); over(a, cx + 5, top, 3, 2, H[2]); }
    else {
      over(a, cx - 8, top, 16, 4, H[1]); over(a, cx - 8, top, 16, 1, H[0]); over(a, cx + 6, top + 1, 2, 3, H[2]);
      if (style === 4) { a.rect(cx - 8, top + 4, 16, 1, H[2]); a.rect(cx - 9, top + 4, 12, 2, H[1]); a.rect(cx - 9, top + 4, 12, 1, H[0]); }   // a cap, its peak to the left
      else { over(a, cx - 8, top + 4, 2, 4, H[1]); over(a, cx + 6, top + 4, 2, 4, H[2]); over(a, cx - 6, top + 4, 5, 1, H[1]); }
      if (style === 2) orb(a, cx, top - 2, 3, H);
      if (style === 7) for (let x = cx - 6; x <= cx + 4; x += 3) { a.rect(x, top - 2, 2, 2, x > cx + 2 ? H[2] : H[1]); a.put(x, top - 3, H[0]); }
    }
    const ey = top + 6 + (eyes === 'up' ? -1 : 0);
    for (const ex of [cx - 5 + look, cx + 3 + look]) {
      const e = eyes === 'wink' ? (ex < cx ? 'open' : 'happy') : eyes;
      if (e === 'shut') a.rect(ex - 1, ey + 2, 4, 1, INK);
      else if (e === 'happy') { a.rect(ex, ey + 1, 2, 1, INK); a.put(ex - 1, ey + 2, INK); a.put(ex + 2, ey + 2, INK); }
      else if (e === 'cross') { const s = ex < cx ? 0 : 1; a.put(ex + s, ey, INK); a.put(ex + 1 - s, ey + 1, INK); a.put(ex + s, ey + 2, INK); }
      else { a.rect(ex, ey, 2, 3, INK); a.put(ex, ey, WHITE); }
    }
    if (glasses) { for (const gx of [cx - 7 + look, cx + 1 + look]) { a.rect(gx, top + 5, 6, 1, STEEL[2]); a.rect(gx, top + 9, 6, 1, STEEL[2]); a.rect(gx, top + 5, 1, 5, STEEL[2]); a.rect(gx + 5, top + 5, 1, 5, STEEL[2]); } a.rect(cx - 1 + look, top + 7, 2, 1, STEEL[2]); }
    const my = top + 11, DR = hex('#7a2a34');
    if (mouth === 'smile') { a.rect(cx - 2, my, 4, 1, S[2]); a.put(cx - 3, my - 1, S[2]); a.put(cx + 2, my - 1, S[2]); }
    if (mouth === 'open') { a.rect(cx - 2, my - 1, 4, 2, DR); a.rect(cx - 1, my, 2, 1, PINK); }
    if (mouth === 'flat') a.rect(cx - 2, my, 4, 1, S[2]);
    if (mouth === 'frown') { a.rect(cx - 2, my - 1, 4, 1, S[2]); a.put(cx - 3, my, S[2]); a.put(cx + 2, my, S[2]); }
    if (mouth === 'o') a.rect(cx - 1, my - 1, 2, 2, DR);
  }
  if (part === 'all' || part === 'body') { if (o.Lf) arm(L, -1); if (o.Rf) arm(R, 1); }
  if (fist) { const [hx, hy] = R; a.rect(cx + hx, uy + hy, 4, 4, S[1]); a.rect(cx + hx, uy + hy - 3, 2, 3, S[1]); a.put(cx + hx, uy + hy - 3, S[0]); a.rect(cx + hx + 3, uy + hy + 1, 1, 3, S[2]); a.put(cx + hx + 1, uy + hy + 2, S[2]); }
}
// a box desk with a plank line, and a small monitor
const desk = (a, x, y, w, h) => { box3(a, x + 1, y + 3, w - 2, h - 3, BROWN, 3, 1); a.rect(x, y, w, 3, BROWN[0]); a.rect(x, y, w, 1, HLT); a.rect(x, y + 2, w, 1, BROWN[1]); a.rect(x + (w >> 1), y + 5, 1, h - 7, BROWN[2]); a.rect(x + 6, y + 7, 3, 1, BROWN[0]); };
const monitor = (a, x, y, f, on = 1) => {
  const C = T('#f2e8cc', '#c8ba98', '#8e816a'), BG = hex('#0d2b1c'), TXT = hex('#62f08e');
  a.rect(x + 6, y + 13, 5, 3, C[2]); a.rect(x + 3, y + 15, 11, 1, C[1]);
  rbox(a, x, y, 17, 13, C, 1, 2, 2); a.rect(x + 2, y + 2, 12, 8, on ? BG : hex('#1a1c2c'));
  if (on) { const n = Math.min(3, Math.floor((f % 40) / 8)); [[7, 0], [5, 1], [8, 1]].slice(0, n).forEach(([len, ind], i) => a.rect(x + 3 + ind, y + 3 + i * 2, len, 1, TXT)); if (f % 8 < 4) a.rect(x + 3 + (n < 3 ? [0, 1, 1][n] : 1), y + 3 + Math.min(n, 3) * 2 - (n === 3 ? 0 : 0), 2, 1, WHITE); }
  else { a.put(x + 4 + (f >> 3) % 8, y + 4 + ((f >> 3) % 3), hex('#5a6090')); }
  a.put(x + 13, y + 11, on ? hex('#6bff8f') : hex('#8a2c3c'));
};

function typing(t) {
  const a = new Art(58, 44), f = F(t), k = (f >> 1) % 2, cx = 19, by = 37;
  person(a, cx, by, { skin: SKIN[1], hair: HAIR.black, style: 0, shirt: CLOTH.green, legs: -1, look: 1, glasses: 1, L: [-8, -12 - k], R: [4, -12 - (1 - k)], Lf: 1, Rf: 1, eyes: blinks(f, 50) ? 'shut' : 'open', mouth: 'flat' });
  desk(a, 2, 28, 54, 12);
  a.rect(9, 26, 18, 2, STEEL[1]); a.rect(9, 26, 18, 1, STEEL[0]); for (let x = 10; x < 26; x += 2) a.put(x, 27, STEEL[2]);
  monitor(a, 34, 12, f);
  a.outline(INK); floor(a, 41, 2, 56);
  return a.px;
}

function thinking(t) {
  const a = new Art(46, 46), f = F(t), s = Math.floor(f / 3) % 8, cx = 18, by = 42, S = SKIN[2], SL = CLOTH.purple, idea = s >= 6;
  const o = { skin: S, hair: HAIR.black, style: 3, shirt: CLOTH.yellow, pants: CLOTH.grey, eyes: idea ? 'open' : 'up', look: 1, mouth: idea ? 'o' : 'flat' };
  person(a, cx, by, { ...o, part: 'body', noArms: 1 });
  // one arm across the body
  a.rect(cx - 9, by - 14, 3, 6, SL[1]); a.rect(cx - 9, by - 14, 1, 5, SL[0]);
  a.rect(cx - 9, by - 10, 14, 3, SL[1]); a.rect(cx - 8, by - 10, 13, 1, SL[0]); a.rect(cx - 8, by - 8, 13, 1, SL[2]);
  a.rect(cx + 5, by - 10, 3, 3, S[1]); a.put(cx + 5, by - 10, S[0]); a.rect(cx + 5, by - 8, 3, 1, S[2]);
  // the head, its top leaning one pixel
  const h = new Art(46, 46), top = by - 28; person(h, cx, by, { ...o, part: 'head' });
  for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) { const q = (y * 46 + x) * 4; if (h.px[q + 3]) a.put(x + (y < top + 8 ? 1 : 0), y, [h.px[q], h.px[q + 1], h.px[q + 2]]); }
  // the other elbow rests on it, the hand at the chin
  a.rect(cx + 6, by - 14, 3, 3, SL[2]);
  tube(a, [[cx + 7, by - 12], [cx + 4, by - 15]], SL[1], 3); a.rect(cx + 7, by - 11, 3, 2, SL[2]);
  a.rect(cx + 2, by - 18, 4, 4, S[0]); a.rect(cx + 3, by - 15, 3, 1, S[1]); a.rect(cx + 1, by - 18, 1, 4, S[2]); a.rect(cx + 2, by - 19, 4, 1, S[2]); a.put(cx + 3, by - 17, S[1]); a.put(cx + 3, by - 16, S[1]);
  if (s >= 0) a.rect(31, 15, 2, 2, WHITE);
  if (s >= 1) a.rect(34, 11, 3, 3, WHITE);
  if (s >= 2) rbox(a, 31, 1, 14, 9, [WHITE, WHITE, STEEL[0]], 2, 1, 1);
  if (s >= 3 && s < 6) for (let i = 0; i < s - 2; i++) a.rect(34 + i * 3, 5, 2, 2, STEEL[2]);
  if (idea) { a.rect(36, 3, 4, 4, GOLD[1]); a.rect(36, 3, 2, 2, HLT); a.rect(37, 7, 2, 1, STEEL[2]); if (s === 7) { a.put(34, 4, GOLD[0]); a.put(41, 4, GOLD[0]); a.put(34, 7, GOLD[0]); a.put(41, 7, GOLD[0]); } }   // the idea arrives
  a.outline(INK); floor(a, 43, 7, 30);
  return a.px;
}

function pointing(t) {
  const a = new Art(50, 42), f = F(t), j = [0, 0, 2, 2, 2, 2, 0, 0][(f >> 1) % 8], cx = 17, by = 38;
  person(a, cx, by, { skin: SKIN[0], hair: HAIR.red, style: 5, shirt: CLOTH.blue, L: [-8, -9], R: [14 + j, -15], Rf: 1, look: 1, eyes: blinks(f, 46) ? 'shut' : 'open', mouth: j ? 'open' : 'smile' });
  a.rect(cx + 17 + j, by - 14, 3, 1, SKIN[0][1]); a.put(cx + 19 + j, by - 14, SKIN[0][2]);        // the finger
  a.outline(INK); floor(a, 39, 6, 29);
  if (j) { a.rect(42, 19, 3, 1, HLT); a.rect(41, 15, 2, 1, HLT); a.put(43, 14, HLT); a.rect(41, 28, 2, 1, HLT); a.put(43, 29, HLT); }
  return a.px;
}

function celebrating(t) {
  const a = new Art(46, 52), f = F(t), p = f % 16, lift = [0, 0, 0, 3, 6, 8, 8, 6, 3, 0, 0, 0, 0, 0, 0, 0][p], up = lift > 0 || p < 3, cx = 22, by = 48 - lift;
  person(a, cx, by, { skin: SKIN[3], hair: HAIR.pink, style: 7, shirt: CLOTH.orange, pants: CLOTH.purple, L: up ? [-14, -28] : [-14, -22], R: up ? [11, -28] : [11, -22], eyes: 'happy', mouth: 'open', legs: lift > 4 ? 1 : 0 });
  a.outline(INK); floor(a, 49, 12 + (lift >> 1), 33 - (lift >> 1));
  const cols = ['#ff5d7a', '#ffd23f', '#6cf0ff', '#9dff8a', '#c8a8ff'].map(hex);   // confetti falls in steps
  for (let i = 0; i < 12; i++) { const x = 2 + (i * 11) % 42, y = ((f >> 1) * 2 + i * 9) % 48; if (!a.has(x, y)) { a.put(x, y, cols[i % 5]); if (i % 2) a.put(x + 1, y, cols[i % 5]); else a.put(x, y + 1, cols[i % 5]); } }
  return a.px;
}

function waving(t) {
  const a = new Art(44, 42), f = F(t), w = (f >> 2) % 2, cx = 19, by = 38;
  person(a, cx, by, { skin: SKIN[1], hair: HAIR.blond, style: 1, shirt: CLOTH.pink, pants: CLOTH.blue, R: w ? [13, -25] : [10, -26], eyes: blinks(f, 48, 10) ? 'shut' : f % 48 > 30 ? 'happy' : 'open', mouth: 'open' });
  const hx = cx + (w ? 13 : 10), hy = by + (w ? -25 : -26); a.rect(hx, hy - 2, 4, 3, SKIN[1][1]); a.rect(hx, hy - 2, 4, 1, SKIN[1][0]); a.put(hx + 3, hy, SKIN[1][2]);   // an open hand
  a.outline(INK); floor(a, 39, 8, 31);
  if (w) { a.put(37, 9, HLT); a.put(38, 12, HLT); } else { a.put(27, 8, HLT); a.put(26, 11, HLT); }
  return a.px;
}

function shrugging(t) {
  const a = new Art(46, 42), f = F(t), s = [0, 0, 0, 1, 1, 1, 1, 1][(f >> 2) % 8], cx = 22, by = 38;
  person(a, cx, by, { skin: SKIN[2], hair: HAIR.brown, style: 0, shirt: CLOTH.teal, pants: CLOTH.grey, L: s ? [-15, -17] : [-9, -8], R: s ? [12, -17] : [6, -8], hd: s ? 1 : 0, eyes: s ? 'shut' : 'open', mouth: 'flat' });
  if (s) { a.rect(cx - 16, by - 18, 5, 1, SKIN[2][0]); a.rect(cx + 11, by - 18, 5, 1, SKIN[2][1]); }   // palms turned up
  a.outline(INK); floor(a, 39, 10, 34);
  if (s) { a.put(cx - 12, 6, HLT); a.put(cx + 11, 6, HLT); a.put(cx - 14, 9, HLT); a.put(cx + 13, 9, HLT); }
  return a.px;
}

function frustrated(t) {
  const a = new Art(42, 46), f = F(t), k = (f >> 1) % 2, sh = [0, 1, 0, -1][(f >> 1) % 4], cx = 20 + sh, by = 42;
  person(a, cx, by, { skin: SKIN[0], hair: HAIR.black, style: 7, shirt: CLOTH.red, L: [-10, -24], R: [7, -24], Lf: 1, Rf: 1, eyes: 'cross', mouth: 'frown' });
  a.outline(INK); floor(a, 43, 8, 32);
  const SC = hex('#ff5d5d'), pts = k ? [[13, 8], [17, 3], [19, 8], [23, 2], [25, 7], [28, 4]] : [[12, 5], [16, 8], [18, 3], [22, 8], [25, 3], [28, 7]];
  for (let i = 0; i < pts.length - 1; i++) a.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], SC);   // a scribble over the head
  return a.px;
}

function sleeping(t) {
  const a = new Art(58, 44), f = F(t), br = (f >> 3) % 2, n = (f >> 3) % 4, cx = 20, by = 37, SK = SKIN[3];
  person(a, cx, by, { skin: SK, hair: HAIR.teal, style: 0, shirt: CLOTH.purple, legs: -1, part: 'body', L: [-9, -16], R: [6, -16] });
  desk(a, 2, 28, 54, 12);
  monitor(a, 36, 12, f, 0);
  a.rect(8, 25, 24, 3, CLOTH.purple[1]); a.rect(8, 25, 24, 1, CLOTH.purple[0]); a.rect(28, 26, 4, 2, CLOTH.purple[2]); a.rect(17, 25, 6, 3, SK[1]);   // arms folded on the desk
  person(a, cx, by, { skin: SK, hair: HAIR.teal, style: 0, shirt: CLOTH.purple, part: 'head', hd: 6 + br, eyes: 'shut', mouth: 'o' });
  a.outline(INK); floor(a, 41, 2, 56);
  const Z = hex('#d8dcff'), z = (x, y, k) => { a.rect(x, y, k, 1, Z); a.rect(x, y + k - 1, k, 1, Z); for (let i = 1; i < k - 1; i++) a.put(x + k - 1 - i, y + i, Z); };
  if (n >= 1) z(29, 10, 3); if (n >= 2) z(32, 5, 4); if (n >= 3) z(27, 1, 4);
  return a.px;
}

function coffee(t) {
  const a = new Art(42, 44), f = F(t), p = f % 48, st = p < 20 ? 0 : p < 23 ? 1 : p < 35 ? 2 : p < 38 ? 1 : 3, cx = 19, by = 40, R = CLOTH.red;
  const hand = [[9, -12], [5, -15], [1, -18], [9, -12]][st];
  person(a, cx, by, { skin: SKIN[1], hair: HAIR.grey, style: 6, shirt: CLOTH.white, pants: CLOTH.navy, R: hand, Rf: 1, eyes: st === 2 ? 'shut' : st === 3 ? 'happy' : blinks(f, 48, 6) ? 'shut' : 'open', mouth: st === 3 ? 'open' : 'smile' });
  const mx = cx + hand[0] - 5, my = by + hand[1] - 3;
  box3(a, mx, my, 6, 6, R, 1, 1); a.rect(mx - 2, my + 1, 2, 1, R[1]); a.rect(mx - 2, my + 1, 1, 4, R[1]); a.rect(mx - 2, my + 4, 2, 1, R[2]); if (st !== 2) a.rect(mx + 1, my, 4, 1, hex('#3a1c10'));
  a.outline(INK); floor(a, 41, 8, 30);
  if (st === 0 || st === 3) { const ph = (f >> 2) % 3; for (let k = 0; k < 3; k++) if (!a.has(mx + 2 + ((k + ph) % 2), my - 2 - k * 2 - ph)) a.put(mx + 2 + ((k + ph) % 2), my - 2 - k * 2 - ph, hex(k > 1 ? '#8a8ec0' : '#d8dcff')); }
  return a.px;
}

function presenting(t) {
  const a = new Art(62, 46), f = F(t), n = Math.min(4, Math.floor((f % 60) / 10)), talk = (f >> 2) % 2, cx = 14, by = 42, tgt = [[34, 24], [34, 24], [40, 21], [46, 17], [52, 13]][n];
  a.rect(30, 32, 2, 10, STEEL[2]); a.rect(54, 32, 2, 10, STEEL[2]); a.rect(27, 41, 8, 1, STEEL[2]); a.rect(51, 41, 8, 1, STEEL[2]);
  box3(a, 26, 3, 34, 30, STEEL, 2, 2); a.rect(28, 5, 30, 25, WHITE); a.rect(28, 5, 30, 1, STEEL[0]); a.rect(30, 31, 6, 1, hex('#ff5d7a')); a.rect(38, 31, 4, 1, hex('#3f7ee0'));
  a.rect(31, 8, 1, 20, STEEL[2]); a.rect(31, 27, 25, 1, STEEL[2]);                          // a chart whose bars arrive one by one
  const cols = [CLOTH.blue, CLOTH.green, CLOTH.yellow, CLOTH.red];
  for (let i = 0; i < n; i++) { const h = 5 + i * 4; a.rect(34 + i * 6, 27 - h, 4, h, cols[i][1]); a.rect(34 + i * 6, 27 - h, 1, h, cols[i][0]); a.rect(37 + i * 6, 27 - h, 1, h, cols[i][2]); }
  if (n === 4) { a.line(35, 20, 53, 8, hex('#ff5d7a')); star(a, 53, 8, HLT, GOLD[0]); }
  person(a, cx, by, { skin: SKIN[2], hair: HAIR.black, style: 1, shirt: CLOTH.purple, pants: CLOTH.grey, R: [8, -19], Rf: 1, look: 1, eyes: blinks(f, 50, 4) ? 'shut' : 'open', mouth: talk ? 'open' : 'smile' });
  a.line(cx + 10, by - 18, tgt[0], tgt[1] + 6, BROWN[2]); a.put(tgt[0], tgt[1] + 6, hex('#ff5d7a'));
  a.outline(INK); floor(a, 43, 4, 59);
  return a.px;
}

// A side view, facing right: contact, passing, contact, passing.
// A side view, facing right: contact, passing, contact, passing.
// A side view, facing right: contact, passing, contact, passing.
function walking(t) {
  const a = new Art(38, 42), f = F(t), s = Math.floor(f / 3) % 4, cx = 17, by = 38, bob = s & 1, uy = by - bob, top = uy - 28;
  const S = SKIN[3], C = CLOTH.white, P = CLOTH.green, CAP = CLOTH.yellow, SH = CLOTH.red, H = HAIR.black;
  const leg = (pose, near) => {                                                  // 0 forward, 1 back, 2 planted, 3 lifted
    const c = near ? P[1] : P[2], sh = near ? SH[1] : SH[2];
    const shoe = (x, y) => { a.rect(x, y, 5, 2, sh); if (near) a.rect(x, y, 4, 1, SH[0]); };
    if (pose === 0) { tube(a, [[cx - 2, uy - 7], [cx + 2, by - 5]], c, 3); shoe(cx + 2, by - 2); }
    if (pose === 1) { tube(a, [[cx - 2, uy - 7], [cx - 6, by - 5]], c, 3); a.rect(cx - 7, by - 3, 3, 2, sh); a.rect(cx - 6, by - 2, 4, 2, sh); }
    if (pose === 2) { a.rect(cx - 2, uy - 7, 3, 6, c); shoe(cx - 2, by - 2); }
    if (pose === 3) { tube(a, [[cx - 2, uy - 7], [cx + 1, uy - 5]], c, 3); shoe(cx - 1, by - 5); }
    if (near && pose !== 3) a.rect(cx - 2, uy - 7, 1, 3, P[0]);
  };
  const arm = (dx, near) => {
    const pts = [[cx - 2, uy - 14], [cx - 2 + dx, uy - 9]];
    tube(a, pts, C[2], 3); if (near) tube(a, pts, C[0], 2);
    a.rect(cx - 2 + dx, uy - 6, 3, 2, near ? S[1] : S[2]); if (near) a.put(cx - 2 + dx, uy - 6, S[0]);
  };
  const sw = [4, 0, -4, 0][s];
  arm(sw, 0);
  leg([1, 3, 0, 2][s], 0); leg([0, 2, 1, 3][s], 1);
  rbox(a, cx - 6, uy - 15, 9, 10, [C[0], C[1], C[2]], 1, 2, 1); a.rect(cx - 6, uy - 6, 9, 1, P[2]);
  arm(-sw, 1);
  rbox(a, cx - 8, top, 16, 14, S, 3, 2, 1);
  over(a, cx - 8, top + 5, 4, 4, H[1]); over(a, cx - 8, top + 9, 2, 1, H[1]); a.rect(cx - 3, top + 7, 2, 3, S[2]); a.put(cx - 3, top + 7, S[1]);   // hair under the cap, an ear
  over(a, cx - 8, top, 16, 5, CAP[1]); over(a, cx - 8, top, 12, 1, CAP[0]); over(a, cx - 8, top + 1, 3, 2, CAP[0]); over(a, cx - 8, top + 4, 16, 1, CAP[2]); over(a, cx + 5, top, 3, 4, CAP[2]);
  a.rect(cx + 7, top + 3, 6, 2, CAP[1]); a.rect(cx + 7, top + 3, 6, 1, CAP[0]); a.rect(cx + 8, top + 5, 4, 1, CAP[2]); a.rect(cx - 1, top - 1, 2, 1, CAP[1]);   // the brim out in front, a button on top
  if (blinks(f, 48, 7)) a.rect(cx + 3, top + 8, 3, 1, INK); else { a.rect(cx + 3, top + 6, 2, 3, INK); a.put(cx + 3, top + 6, WHITE); }
  a.rect(cx + 8, top + 8, 1, 2, S[1]); a.rect(cx + 4, top + 11, 3, 1, S[2]); a.put(cx + 7, top + 10, S[2]);
  a.outline(INK); floor(a, 39, 8, 28);
  return a.px;
}

function thumbsUp(t) {
  const a = new Art(44, 42), f = F(t), p = f % 36, out = p >= 6, g = p >= 10 && p < 22 ? (p >> 2) % 2 : -1, cx = 18, by = 38;
  person(a, cx, by, { skin: SKIN[0], hair: HAIR.red, style: 0, shirt: CLOTH.green, pants: CLOTH.navy, L: [-8, -9], R: out ? [13, -17] : [8, -13], Rf: 1, fist: 1, eyes: out ? 'wink' : 'open', mouth: out ? 'open' : 'smile' });
  a.outline(INK); floor(a, 39, 7, 30);
  if (g >= 0) star(a, g ? 38 : 35, g ? 12 : 14, HLT, GOLD[0]);
  return a.px;
}

export const PIECES = [
  { id: 'cr-cat', name: 'Cat', kind: 'creatures', w: 40, h: 36, draw: cat },
  { id: 'cr-dog', name: 'Dog', kind: 'creatures', w: 40, h: 36, draw: dog },
  { id: 'cr-rabbit', name: 'Rabbit', kind: 'creatures', w: 36, h: 46, draw: rabbit },
  { id: 'cr-fox', name: 'Fox', kind: 'creatures', w: 42, h: 38, draw: fox },
  { id: 'cr-owl', name: 'Owl', kind: 'creatures', w: 36, h: 38, draw: owl },
  { id: 'cr-frog', name: 'Frog', kind: 'creatures', w: 40, h: 32, draw: frog },
  { id: 'cr-duck', name: 'Duck', kind: 'creatures', w: 38, h: 34, draw: duck },
  { id: 'cr-chicken', name: 'Chicken', kind: 'creatures', w: 40, h: 36, draw: chicken },
  { id: 'cr-pig', name: 'Pig', kind: 'creatures', w: 40, h: 34, draw: pig },
  { id: 'cr-sheep', name: 'Sheep', kind: 'creatures', w: 42, h: 34, draw: sheep },
  { id: 'cr-cow', name: 'Cow', kind: 'creatures', w: 46, h: 34, draw: cow },
  { id: 'cr-turtle', name: 'Turtle', kind: 'creatures', w: 42, h: 28, draw: turtle },
  { id: 'cr-fish', name: 'Fish', kind: 'creatures', w: 38, h: 28, draw: fish },
  { id: 'cr-crab', name: 'Crab', kind: 'creatures', w: 44, h: 30, draw: crab },
  { id: 'cr-bee', name: 'Bee', kind: 'creatures', w: 36, h: 34, draw: bee },
  { id: 'cr-butterfly', name: 'Butterfly', kind: 'creatures', w: 40, h: 36, draw: butterfly },
  { id: 'cr-bat', name: 'Bat', kind: 'creatures', w: 46, h: 32, draw: bat },
  { id: 'cr-bird', name: 'Bird', kind: 'creatures', w: 40, h: 32, draw: bird },
  { id: 'cr-snail', name: 'Snail', kind: 'creatures', w: 42, h: 28, draw: snail },
  { id: 'cr-mouse', name: 'Mouse', kind: 'creatures', w: 40, h: 34, draw: mouse },
  { id: 'cr-hedgehog', name: 'Hedgehog', kind: 'creatures', w: 42, h: 30, draw: hedgehog },
  { id: 'cr-penguin', name: 'Penguin', kind: 'creatures', w: 36, h: 38, draw: penguin },
  { id: 'cr-robot', name: 'Little robot', kind: 'creatures', w: 40, h: 42, draw: robot },
  { id: 'cr-ghost', name: 'Ghost', kind: 'creatures', w: 36, h: 40, draw: ghost },
  { id: 'cr-skeleton', name: 'Friendly skeleton', kind: 'creatures', w: 36, h: 44, draw: skeleton },
  { id: 'cr-mushroom', name: 'Mushroom walker', kind: 'creatures', w: 38, h: 38, draw: mushroom },
  { id: 'cr-dragon', name: 'Little dragon', kind: 'creatures', w: 56, h: 44, at: 0.5, draw: dragon },
  { id: 'cr-golem', name: 'Rock golem', kind: 'creatures', w: 42, h: 42, draw: golem },
  { id: 'cr-person-typing', name: 'Typing at a desk', kind: 'people', w: 58, h: 44, draw: typing },
  { id: 'cr-person-thinking', name: 'Thinking', kind: 'people', w: 46, h: 46, at: 1.25, draw: thinking },
  { id: 'cr-person-pointing', name: 'Pointing', kind: 'people', w: 50, h: 42, draw: pointing },
  { id: 'cr-person-celebrating', name: 'Celebrating', kind: 'people', w: 46, h: 52, draw: celebrating },
  { id: 'cr-person-waving', name: 'Waving hello', kind: 'people', w: 44, h: 42, draw: waving },
  { id: 'cr-person-shrugging', name: 'Shrugging', kind: 'people', w: 46, h: 42, draw: shrugging },
  { id: 'cr-person-frustrated', name: 'Frustrated', kind: 'people', w: 42, h: 46, draw: frustrated },
  { id: 'cr-person-sleeping', name: 'Asleep at the desk', kind: 'people', w: 58, h: 44, draw: sleeping },
  { id: 'cr-person-coffee', name: 'Coffee break', kind: 'people', w: 42, h: 44, draw: coffee },
  { id: 'cr-person-presenting', name: 'Presenting', kind: 'people', w: 62, h: 46, draw: presenting },
  { id: 'cr-person-walking', name: 'Walking', kind: 'people', w: 38, h: 42, draw: walking },
  { id: 'cr-person-thumbs-up', name: 'Thumbs up', kind: 'people', w: 44, h: 42, draw: thumbsUp },
];

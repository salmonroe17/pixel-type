// Objects, batch B: game items, world props, buildings and vehicles, in the house style of
// src/art.js (three flat tones a material, one highlight, light from the upper left, an outline,
// one ground shadow, motion in a few held frames).
import { Art, hex, hash, ART_FPS, INK, GROUND, cut, floor, T, box3, orb, star, HLT, GOLD, STEEL, BROWN } from './art-kit.js';

// ---- small helpers of this file ----
// A filled shape from corner points. `c` is a colour or a function (x, y) that returns one.
const poly = (a, pts, c) => {
  let y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.ceil(y0); y <= Math.floor(y1); y++) {
    const ys = Math.min(y, y1 - 0.001), xs = [];
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= ys && by > ys) || (by <= ys && ay > ys)) xs.push(ax + ((ys - ay) / (by - ay)) * (bx - ax)); }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) a.put(x, y, typeof c === 'function' ? c(x, y) : c);
  }
};
// An oval in three flat bands, light at the upper left.
const ell = (a, cx, cy, rx, ry, [l, m, d], keep) => {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    if ((x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 > 1 || (keep && !keep(cx + x, cy + y))) continue;
    const v = x / rx + y / ry; a.put(cx + x, cy + y, v < -0.7 ? l : v > 0.65 ? d : m);
  }
};
// A post or bar: mid tone with a light left edge and a dark right edge.
const post = (a, x, y, w, h, [l, m, d]) => { a.rect(x, y, w, h, m); a.rect(x, y, 1, h, l); a.rect(x + w - 1, y, 1, h, d); };
// A flame in three held shapes. (cx, by) is the middle of its base.
const FIRE = T('#fff6c8', '#ffd23f', '#ff7a1a', '#d8421a');
const FLAMES = {
  big: [[[3, 4, 4, 4, 3, 3, 2, 2, 1, 1, 0], [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2]], [[3, 4, 4, 3, 3, 2, 2, 1, 1, 0], [0, 0, 0, 0, -1, -1, -1, -1, -2, -2]], [[3, 4, 4, 4, 3, 2, 2, 1, 0], [0, 0, 0, 1, 1, 0, 0, -1, -1]]],
  mid: [[[2, 3, 3, 2, 2, 1, 1, 0], [0, 0, 0, 0, 1, 1, 1, 2]], [[2, 3, 3, 2, 1, 1, 0], [0, 0, 0, -1, -1, -1, -2]], [[2, 3, 3, 2, 2, 1, 0], [0, 0, 0, 0, 0, 1, 1]]],
  small: [[[1, 2, 2, 1, 1, 0], [0, 0, 0, 0, 1, 1]], [[1, 2, 1, 1, 0], [0, 0, 0, -1, -1]], [[1, 2, 2, 1, 0, 0], [0, 0, 0, 0, 0, -1]]],
};
const flame = (a, cx, by, ph, size = 'big', dir = 1) => {
  const [hw, off] = FLAMES[size][ph % 3], n = hw.length;
  for (let i = 0; i < n; i++) {
    const y = by - i * dir, x = cx + off[i];
    a.rect(x - hw[i], y, hw[i] * 2 + 1, 1, FIRE[2]);
    if (i < n - 3 && hw[i] >= 1) a.rect(x - hw[i] + 1, y, hw[i] * 2 - 1, 1, FIRE[1]);
    if (i < n - 6 && hw[i] >= 3) a.rect(x - hw[i] + 2, y, hw[i] * 2 - 3, 1, FIRE[0]);
  }
};
const RED = T('#ff9aa8', '#e8384f', '#9c1f3c'), GREEN = T('#9be86a', '#4fae3c', '#2a6e34'), STONE = T('#c9cbd8', '#9497ac', '#5f6180');
const ROOF = T('#f08a66', '#b84c3a', '#74282c'), WHT = T('#ffffff', '#e6e2f2', '#a8a2c4'), WALL = T('#fff1d8', '#e8d4b0', '#b09870'), TYRE = T('#6a6a90', '#34344e', '#1a1a2c'), GLASS = T('#e0f6ff', '#8ac8e8', '#4a7aa8');
// A drawing moved down onto a taller sheet, to leave room above it.
const lift = (b, dy) => { const a = new Art(b.w, b.h + dy); a.stamp(b, 0, dy); return a; };
const PAPER = T('#fff1c8', '#e8cf94', '#b8965a'), IRON = T('#8a8fb0', '#555a7a', '#2e3150'), DARK = hex('#1a0e1a');

// ================= game items =================

function heart(t) {
  const a = new Art(34, 34), f = Math.floor(t * ART_FPS), b = f % 16, s = b < 2 || (b >= 4 && b < 6) ? 10 : 9;
  const inH = (x, y, k) => { const X = x / k, Y = -y / k + 0.25, q = X * X + Y * Y - 1; return q * q * q - X * X * Y * Y * Y <= 0; };
  for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) {
    if (inH(x, y, s + 1.7)) a.put(17 + x, 15 + y, x + y < -5 ? GOLD[0] : x + y > 6 ? GOLD[2] : GOLD[1]);   // the gold setting
    if (inH(x, y, s)) a.put(17 + x, 15 + y, x + y < -s * 0.7 ? RED[0] : x + y > s * 0.6 ? RED[2] : RED[1]);
  }
  a.rect(11, 9, 2, 1, HLT); a.rect(10, 10, 1, 2, HLT);
  a.outline(INK); floor(a, 31, s === 10 ? 8 : 9, s === 10 ? 26 : 25);
  return a.px;
}

function gem(t) {
  const a = new Art(32, 36), f = Math.floor(t * ART_FPS), ph = (f >> 2) % 8, C = T('#d6fcff', '#6fe0f4', '#2f9ad0', '#1a5c98', '#ffffff');
  poly(a, [[5, 13], [10, 7], [11, 13]], ph === 0 ? C[4] : C[1]);
  poly(a, [[10, 7], [21, 7], [20, 13], [11, 13]], ph === 1 ? C[4] : C[0]);
  poly(a, [[21, 7], [26, 13], [20, 13]], ph === 2 ? C[0] : C[2]);
  poly(a, [[5, 14], [11, 14], [15, 29]], C[1]);
  poly(a, [[11, 14], [20, 14], [16, 29], [15, 29]], ph === 3 ? C[1] : C[2]);
  poly(a, [[20, 14], [26, 14], [16, 29]], C[3]);
  a.rect(5, 13, 22, 1, C[2]); a.rect(11, 7, 9, 1, C[4]);            // the girdle line and the bright top edge
  a.outline(INK); floor(a, 32, 9, 22);
  if (ph === 2 || ph === 3) star(a, 24, 6, C[4], C[0]);
  return a.px;
}

function starPickup(t) {
  const a = new Art(32, 34), f = Math.floor(t * ART_FPS), st = (f >> 1) % 8, k = [1, 0.75, 0.42, 0.1, 0.42, 0.75, 1, 1][st];
  const pts = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 5.2 : 12.4, an = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([16 + Math.cos(an) * r * k, 15 + Math.sin(an) * r]); }
  if (k < 0.2) { a.rect(15, 3, 2, 22, GOLD[1]); a.rect(15, 3, 1, 22, GOLD[0]); }
  else poly(a, pts, (x, y) => (x - 16 < -3 * k && y < 18 ? GOLD[0] : x - 16 > 3 * k || y > 20 ? GOLD[2] : GOLD[1]));
  if (k === 1) { a.rect(12, 11, 2, 1, HLT); a.put(11, 12, HLT); }
  a.outline(INK); floor(a, 31, 9, 23);
  if (st === 7) star(a, 26, 5, HLT, GOLD[0]);
  return a.px;
}

function crown(t) {
  const a = new Art(36, 30), f = Math.floor(t * ART_FPS), ph = (f >> 2) % 6;
  poly(a, [[6, 19], [6, 8], [12, 14], [18, 5], [24, 14], [30, 8], [30, 19]], (x, y) => (x < 9 || (x > 13 && x < 18 && y < 14) ? GOLD[0] : x > 26 || (x > 19 && x < 24 && y < 15) ? GOLD[2] : GOLD[1]));
  a.rect(8, 15, 20, 4, hex('#8f2238'));                              // the velvet showing between the points
  poly(a, [[8, 19], [8, 13], [12, 17], [18, 9], [24, 17], [28, 13], [28, 19]], hex('#c2304e'));
  poly(a, [[6, 19], [6, 8], [9, 11], [9, 19]], GOLD[0]); poly(a, [[27, 19], [27, 11], [30, 8], [30, 19]], GOLD[2]);
  poly(a, [[16, 19], [16, 8], [18, 5], [20, 8], [20, 19]], GOLD[1]); a.rect(16, 8, 1, 11, GOLD[0]);
  box3(a, 5, 19, 26, 6, GOLD, 3, 1); a.rect(5, 19, 26, 1, HLT);
  for (const [x, c] of [[9, T('#9af0c4', '#3ac88a', '#1c7a56')], [17, RED], [25, T('#9ad0ff', '#3a78d8', '#1f428c')]]) { a.rect(x, 21, 2, 2, c[1]); a.put(x, 21, c[0]); a.put(x + 1, 22, c[2]); }
  for (const [i, x, y] of [[0, 6, 6], [1, 18, 3], [2, 30, 6]]) { a.rect(x - 1, y, 2, 2, ph === i ? HLT : GOLD[0]); a.put(x, y + 1, GOLD[1]); }
  a.outline(INK); floor(a, 27, 4, 32);
  if (ph < 3) star(a, [6, 18, 30][ph] - 1, [6, 3, 6][ph] - 3 + 2, HLT, GOLD[0]);
  return a.px;
}

function bow(t) {
  const a = new Art(46, 46), f = Math.floor(t * ART_FPS), at = f % 40, pull = at < 12 ? 0 : at < 28 ? Math.min(3, (at - 12) >> 1) : at < 30 ? -1 : 0;
  const nx = 14 - Math.max(0, pull) * 3, shot = at >= 28 && at < 36, STR = hex('#e8e4f4');
  for (let y = 4; y <= 40; y++) { const x = 28 - Math.round((((y - 22) / 18) ** 2) * 14) + (pull > 0 && Math.abs(y - 22) > 12 ? -1 : 0); a.rect(x, y, 2, 1, BROWN[1]); a.put(x, y, y < 22 ? BROWN[0] : BROWN[1]); a.put(x + 2, y, BROWN[2]); }
  a.rect(27, 19, 4, 7, hex('#8f2238')); a.rect(27, 19, 1, 7, RED[1]); a.rect(27, 21, 4, 1, RED[2]); a.rect(27, 24, 4, 1, RED[2]);   // the grip wrap
  const tip = pull > 0 ? 13 : 14;
  a.line(tip, 4, nx, 22, STR); a.line(nx, 22, tip, 40, STR);
  if (!shot) {                                                       // the arrow, nocked on the string
    a.rect(nx, 22, 26, 1, BROWN[0]); a.rect(nx + 26, 21, 2, 3, STEEL[1]); a.rect(nx + 28, 22, 2, 1, STEEL[0]); a.put(nx + 26, 21, STEEL[0]); a.put(nx + 27, 23, STEEL[2]);
    for (const dx of [1, 3]) { a.put(nx + dx, 21, RED[1]); a.put(nx + dx, 23, RED[2]); a.put(nx + dx - 1, 20, RED[0]); a.put(nx + dx - 1, 24, RED[2]); }
  } else if (at < 31) { a.rect(34, 22, 7, 1, HLT); a.rect(28, 22, 4, 1, STEEL[0]); }   // gone: a streak where it flew
  a.outline(INK); floor(a, 43, 12, 32);
  return a.px;
}

function staff(t) {
  const a = new Art(30, 54), f = Math.floor(t * ART_FPS), ph = (f >> 2) % 6, lit = ph >= 3;
  const O = lit ? T('#ffffff', '#b8fff0', '#5fe0c0') : T('#d8fff4', '#5fe0c0', '#1f9a8a');
  post(a, 14, 18, 3, 31, BROWN); a.rect(14, 26, 3, 1, BROWN[2]); a.rect(14, 38, 3, 1, BROWN[2]); a.put(15, 31, BROWN[2]);
  a.rect(13, 47, 5, 3, GOLD[1]); a.rect(13, 47, 1, 3, GOLD[0]); a.rect(17, 47, 1, 3, GOLD[2]);
  // the claw that holds the orb
  a.rect(11, 16, 9, 2, GOLD[1]); a.rect(11, 16, 9, 1, GOLD[0]); a.rect(9, 12, 2, 5, GOLD[1]); a.rect(9, 12, 1, 5, GOLD[0]); a.rect(20, 12, 2, 5, GOLD[2]);
  a.rect(8, 8, 2, 4, GOLD[0]); a.rect(21, 8, 2, 4, GOLD[2]); a.rect(13, 18, 5, 2, GOLD[2]);
  orb(a, 15, 9, 5, O); a.put(12, 7, HLT); a.put(13, 6, HLT);
  a.outline(INK); floor(a, 51, 9, 21);
  if (lit) for (const [x, y] of [[[5, 5], [25, 12]], [[24, 3], [6, 14]], [[15, 1], [26, 8]]][ph - 3]) star(a, x, y, HLT, O[1]);
  return a.px;
}

function axe(t) {
  const a = new Art(34, 46), f = Math.floor(t * ART_FPS), at = f % 44;
  post(a, 17, 5, 3, 36, BROWN); for (const y of [31, 34, 37]) a.rect(17, y, 3, 1, BROWN[2]);
  a.rect(16, 41, 5, 2, BROWN[2]); a.rect(16, 41, 5, 1, BROWN[1]);
  const EDGE = [[8, 6], [6, 8], [5, 11], [4, 14], [4, 17], [5, 20], [7, 23], [9, 25]];
  poly(a, [[17, 10], [9, 5], [5, 10], [4, 16], [6, 22], [10, 26], [17, 20]], (x, y) => (x < 8 + (Math.abs(y - 15) > 7 ? 2 : 0) ? STEEL[0] : y > 18 ? STEEL[2] : STEEL[1]));
  a.rect(16, 9, 5, 12, STEEL[2]); a.rect(16, 9, 5, 1, STEEL[1]); a.rect(21, 12, 3, 6, STEEL[1]); a.rect(21, 17, 3, 1, STEEL[2]); a.put(23, 12, STEEL[2]);
  a.put(18, 12, STEEL[0]); a.put(18, 17, STEEL[0]);                   // two rivets
  if (at < 8) { const [x, y] = EDGE[at]; a.rect(x, y, 2, 2, hex('#ffffff')); }   // a glint runs down the edge
  a.outline(INK); floor(a, 44, 10, 26);
  if (at === 8 || at === 9) star(a, 4, 27, HLT, STEEL[0]);
  return a.px;
}

function hammer(t) {
  const a = new Art(38, 46), f = Math.floor(t * ART_FPS), at = f % 44;
  post(a, 17, 16, 3, 25, BROWN); for (const y of [30, 33, 36]) a.rect(17, y, 3, 1, BROWN[2]);
  a.rect(16, 40, 5, 3, GOLD[1]); a.rect(16, 40, 1, 3, GOLD[0]); a.rect(20, 40, 1, 3, GOLD[2]);
  box3(a, 8, 6, 22, 10, STEEL, 0, 2);
  box3(a, 4, 4, 6, 14, STEEL, 2, 2); box3(a, 28, 4, 6, 14, STEEL, 2, 2); a.rect(4, 5, 1, 11, STEEL[0]); a.rect(28, 5, 1, 11, STEEL[0]);
  a.rect(15, 5, 7, 12, GOLD[1]); a.rect(15, 5, 7, 1, GOLD[0]); a.rect(15, 5, 1, 12, GOLD[0]); a.rect(21, 6, 1, 11, GOLD[2]); a.rect(15, 16, 7, 1, GOLD[2]);
  a.rect(18, 9, 2, 3, RED[1]); a.put(18, 9, RED[0]); a.put(19, 11, RED[2]);
  for (const x of [11, 25]) { a.put(x, 8, STEEL[2]); a.put(x, 13, STEEL[2]); }
  if (at < 10) for (let y = 5; y < 17; y++) { const x = 2 + at * 4 + (16 - y); if (x >= 4 && x <= 32 && !(x > 9 && x < 28 && (y < 6 || y > 15))) { a.put(x, y, HLT); a.put(x + 1, y, HLT); } }
  a.outline(INK); floor(a, 44, 10, 27);
  return a.px;
}

function lantern(t) {
  const a = new Art(28, 42), f = Math.floor(t * ART_FPS), ph = (f >> 1) % 3, big = (f >> 2) % 3 !== 1;
  a.rect(11, 2, 6, 1, IRON[0]); a.rect(10, 3, 1, 4, IRON[0]); a.rect(17, 3, 1, 4, IRON[2]);   // the carrying ring
  a.rect(12, 6, 4, 2, IRON[1]); a.rect(10, 8, 8, 2, IRON[1]); a.rect(8, 10, 12, 2, IRON[1]); a.rect(12, 6, 2, 1, IRON[0]); a.rect(10, 8, 2, 1, IRON[0]); a.rect(8, 10, 12, 1, IRON[0]); a.rect(17, 11, 3, 1, IRON[2]);
  a.rect(9, 12, 10, 16, hex('#5a3214'));
  orb(a, 14, 22, big ? 4 : 3, T('#c8781e', '#9a5216', '#74380f'), (x, y) => x > 9 && x < 18 && y < 28);
  flame(a, 14, 25, ph, 'small');
  a.rect(9, 12, 1, 16, IRON[0]); a.rect(18, 12, 1, 16, IRON[2]); a.rect(11, 13, 1, 5, hex('#c8a060'));   // bars, and a shine on the glass
  box3(a, 8, 28, 12, 3, IRON, 2, 1); box3(a, 7, 31, 14, 3, IRON, 3, 1);
  a.outline(INK); floor(a, 35, 5, 22);
  if (big) for (const [x, y] of [[5, 20], [23, 20], [6, 14], [22, 14]]) a.put(x, y, FIRE[1]);
  return a.px;
}

function torch(t) {
  const a = new Art(26, 48), f = Math.floor(t * ART_FPS), ph = (f >> 1) % 3, e = (f >> 1) % 6;
  poly(a, [[10, 25], [16, 25], [14, 43], [12, 43]], (x) => (x < 12 ? BROWN[0] : x > 13 ? BROWN[2] : BROWN[1]));
  a.rect(11, 31, 4, 1, BROWN[2]); a.rect(11, 36, 3, 1, BROWN[2]);
  box3(a, 8, 21, 10, 4, IRON, 3, 1); a.rect(9, 19, 8, 2, hex('#3a2418')); a.put(10, 23, IRON[2]); a.put(15, 23, IRON[2]);
  flame(a, 13, 19, ph, 'big');
  a.outline(INK); floor(a, 45, 7, 19);
  for (const [x, y0, k] of [[8, 9, 0], [18, 7, 2], [12, 4, 4]]) { const y = y0 - ((e + k) % 6); if ((e + k) % 6 < 4) a.put(x + (((e + k) >> 1) & 1), y, FIRE[(e + k) % 6 < 2 ? 1 : 2]); }   // embers
  return a.px;
}

function scroll(t) {
  const a = new Art(38, 44), f = Math.floor(t * ART_FPS), at = f % 72, k = at < 10 ? 0 : at < 22 ? 1 + Math.floor((at - 10) / 3) : at < 60 ? 4 : 4 - Math.floor((at - 60) / 3), L = k * 6;
  const roll = (y) => { a.rect(7, y, 24, 5, PAPER[1]); a.rect(7, y, 24, 1, PAPER[0]); a.rect(7, y + 4, 24, 1, PAPER[2]); a.rect(28, y + 1, 3, 3, PAPER[2]); box3(a, 4, y + 1, 3, 3, BROWN, 0, 1); box3(a, 31, y + 1, 3, 3, BROWN, 1, 1); };
  if (L) {                                                           // the sheet, with lines of writing and a seal
    a.rect(9, 34 - L, 20, L, PAPER[0]); a.rect(27, 34 - L, 2, L, PAPER[1]); a.rect(9, 34 - L, 20, 1, PAPER[2]);
    for (let i = 0; i < k * 1.5 - 0.5; i++) a.rect(12, 31 - i * 4, i % 3 === 1 ? 9 : 13, 1, hex('#7a5a3a'));
    if (k === 4) { a.rect(22, 13, 3, 3, RED[1]); a.put(22, 13, RED[0]); a.put(24, 15, RED[2]); }
  }
  roll(34); roll(29 - L);
  a.outline(INK); floor(a, 41, 5, 32);
  return a.px;
}

function book(t) {
  const a = new Art(44, 36), f = Math.floor(t * ART_FPS), at = f % 36, turn = at >= 24 && at < 32 ? (at - 24) >> 1 : -1, C = T('#b79cff', '#7a56e0', '#46308c');
  box3(a, 3, 11, 38, 18, C, 3, 2); a.rect(21, 11, 2, 18, C[2]);
  for (const [x, c] of [[5, PAPER[0]], [23, PAPER[1]]]) { a.rect(x, 9, 16, 17, c); a.rect(x, 24, 16, 1, PAPER[2]); a.rect(x, 26, 16, 1, PAPER[2]); a.rect(x, 25, 16, 1, PAPER[0]); }
  a.rect(5, 9, 16, 1, HLT); a.rect(20, 10, 1, 14, PAPER[1]); a.rect(23, 10, 1, 14, PAPER[2]); cut(a, [5, 9], [38, 9]);
  for (let i = 0; i < 5; i++) { a.rect(8, 12 + i * 2, i === 2 ? 6 : 10, 1, hex('#8a7048')); if (turn < 1) a.rect(26, 12 + i * 2, i === 4 ? 5 : 10, 1, hex('#8a7048')); }
  if (turn === 0) poly(a, [[22, 24], [22, 9], [35, 4], [35, 19]], (x) => (x > 33 ? PAPER[2] : PAPER[0]));       // a page lifts,
  if (turn === 1) { a.rect(21, 2, 2, 23, PAPER[0]); a.rect(22, 2, 1, 23, PAPER[2]); }                            // stands,
  if (turn === 2) poly(a, [[21, 24], [21, 9], [8, 4], [8, 19]], (x) => (x < 10 ? HLT : PAPER[0]));               // and falls to the left
  a.rect(21, 27, 2, 5, RED[1]); a.put(21, 31, RED[2]); a.put(22, 27, RED[2]);   // the ribbon marker
  a.outline(INK); floor(a, 33, 2, 41);
  const sp = (f >> 2) % 6; if (sp < 3) { const [x, y] = [[13, 5], [31, 3], [22, 1]][sp]; if (turn < 0 || sp === 0) star(a, x, y, HLT, hex('#9ad0ff')); }
  return a.px;
}

function mushroom(t) {
  const a = new Art(32, 34), f = Math.floor(t * ART_FPS), up = (f >> 3) % 2, y = -up * 2, S = T('#fff1d8', '#e8d4b0', '#b09870');
  a.rect(11, 16 + y, 10, 11, S[1]); a.rect(11, 16 + y, 2, 11, S[0]); a.rect(18, 16 + y, 3, 11, S[2]); a.rect(11, 16 + y, 10, 2, S[2]);
  cut(a, [11, 26 + y], [20, 26 + y]);
  const CAP = T('#8fe6d8', '#2fa89a', '#176a6c');   // a teal cap, our own colours
  ell(a, 16, 15 + y, 12, 11, CAP, (px, py) => py <= 15 + y); a.rect(5, 16 + y, 22, 1, CAP[2]);
  for (const [x, yy, w, h] of [[8, 9, 4, 3], [15, 5, 5, 4], [22, 10, 3, 3]]) { a.rect(x, yy + y, w, h, S[0]); cut(a, [x, yy + y], [x + w - 1, yy + y + h - 1]); }
  a.put(8, 7 + y, HLT); a.put(9, 6 + y, HLT);
  a.outline(INK); floor(a, 30, 8 + up * 2, 24 - up * 2);
  return a.px;
}

function crate(t) {
  const a = new Art(38, 38), f = Math.floor(t * ART_FPS), at = f % 56, open = at >= 30 && at < 48, ly = open ? 5 : 9;
  a.rect(6, 12, 26, 20, BROWN[1]);
  a.rect(14, 15, 1, 14, BROWN[2]); a.rect(23, 15, 1, 14, BROWN[2]);
  poly(a, [[9, 29], [9, 26], [26, 15], [29, 15], [29, 18], [12, 29]], BROWN[2]); poly(a, [[9, 27], [9, 25], [26, 15], [29, 15], [29, 16], [11, 27]], BROWN[0]);   // the brace
  a.rect(6, 12, 26, 3, BROWN[0]); a.rect(6, 14, 26, 1, BROWN[1]); a.rect(6, 29, 26, 3, BROWN[1]); a.rect(6, 31, 26, 1, BROWN[2]);
  a.rect(6, 12, 3, 20, BROWN[0]); a.rect(8, 15, 1, 14, BROWN[1]); a.rect(29, 12, 3, 20, BROWN[2]);
  for (const [x, y] of [[7, 13], [30, 13], [7, 30], [30, 30]]) a.put(x, y, INK);
  if (open) {                                                        // something in there lifts the lid and looks out
    a.rect(7, 8, 24, 4, DARK);
    if (at < 38 || at > 40) { const ex = at < 36 ? 15 : at < 44 ? 17 : 15; a.rect(ex, 9, 2, 2, HLT); a.rect(ex + 5, 9, 2, 2, HLT); a.put(ex + 1, 10, INK); a.put(ex + 6, 10, INK); }
  }
  a.rect(5, ly, 28, 3, BROWN[0]); a.rect(5, ly + 2, 28, 1, BROWN[2]); a.rect(30, ly, 3, 2, BROWN[1]); a.rect(5, ly, 28, 1, HLT); a.put(7, ly + 1, INK); a.put(30, ly + 1, INK);
  a.outline(INK); floor(a, 34, 4, 35);
  return a.px;
}

function barrel(t) {
  const a = new Art(38, 40), f = Math.floor(t * ART_FPS), at = f % 36, W = T('#4a8fe0', '#9ad0ff');
  for (let y = 5; y <= 33; y++) {
    const hw = 9 + Math.round(2.4 * Math.sin((Math.PI * (y - 5)) / 28)), hoop = (y >= 8 && y <= 10) || (y >= 28 && y <= 30), M = hoop ? STEEL : BROWN;
    for (let x = -hw; x <= hw; x++) a.put(16 + x, y, x < -hw + 3 ? M[0] : x > hw - 4 ? M[2] : !hoop && (x === -3 || x === 3) ? BROWN[2] : M[1]);
  }
  a.rect(8, 5, 17, 1, BROWN[0]); a.rect(7, 33, 19, 1, BROWN[2]); a.put(12, 9, HLT); a.put(12, 29, HLT);
  a.rect(27, 22, 5, 2, STEEL[1]); a.rect(27, 22, 5, 1, STEEL[0]); a.rect(29, 20, 1, 2, STEEL[2]); a.rect(28, 19, 3, 1, STEEL[1]); a.rect(31, 24, 1, 1, STEEL[2]);   // the tap
  a.outline(INK); floor(a, 35, 4, 29);
  // a drop swells, falls and splashes
  if (at < 12) { if (at >= 6) a.put(31, 26, W[0]); } else if (at < 20) { const y = 26 + (at - 12); a.put(31, y, W[0]); a.put(31, y - 1, W[1]); } else if (at < 24) { a.put(29, 34, W[1]); a.put(33, 34, W[1]); a.rect(30, 35, 3, 1, W[0]); } else a.rect(30, 35, 3, 1, W[0]);
  return a.px;
}

function signpost(t) {
  const a = new Art(40, 46), f = Math.floor(t * ART_FPS), at = f % 48, tilt = at >= 30 && at < 34 ? 1 : at >= 38 && at < 41 ? 1 : 0;
  post(a, 18, 6, 4, 35, BROWN); a.rect(18, 5, 4, 1, BROWN[0]); a.rect(19, 30, 1, 6, BROWN[2]);
  // a board: a plank with an arrow point, which can hang a pixel low at its far end
  const board = (x0, x1, y, dir, sag) => {
    for (let x = x0; x <= x1; x++) { const dy = sag && (dir > 0 ? x > 26 : x < 13) ? 1 : 0; a.rect(x, y + dy, 1, 8, BROWN[1]); a.put(x, y + dy, BROWN[0]); a.rect(x, y + dy + 6, 1, 2, BROWN[2]); }
    for (let i = 1; i <= 4; i++) { const x = dir > 0 ? x1 + i : x0 - i; a.rect(x, y + i + (sag ? 1 : 0), 1, 8 - i * 2, i === 4 ? BROWN[2] : BROWN[1]); }
  };
  board(8, 30, 9, 1, tilt); board(10, 32, 21, -1, 0);
  for (const [x, y, w] of [[11, 12 + 0, 5], [18, 12, 3], [23, 12 + tilt, 5], [14, 24, 4], [20, 24, 7], [29, 24, 2]]) a.rect(x, y, w, 2, BROWN[2]);   // painted marks, not letters
  a.put(20, 11, STEEL[0]); a.put(20, 23, STEEL[0]);                   // the nails
  a.outline(INK); floor(a, 42, 11, 29);
  for (const [x, h] of [[13, 2], [15, 3], [24, 3], [26, 2]]) a.rect(x, 42 - h, 1, h, GREEN[1]);
  return a.px;
}

// ================= world props =================

function oak(t) {
  const a = new Art(50, 56), f = Math.floor(t * ART_FPS), sw = (f >> 3) % 2, at = f % 60;
  poly(a, [[19, 52], [21, 40], [21, 30], [28, 30], [28, 40], [31, 52]], (x) => (x < 22 ? BROWN[0] : x > 26 ? BROWN[2] : BROWN[1]));
  a.rect(24, 36, 1, 8, BROWN[2]); a.rect(22, 44, 1, 5, BROWN[2]); a.rect(16, 50, 4, 2, BROWN[1]); a.rect(30, 50, 4, 2, BROWN[2]);
  // the crown: clumps, each lit on its upper left
  ell(a, 33, 25, 10, 8, [GREEN[1], GREEN[2], GREEN[2]]); ell(a, 14, 25, 9, 8, [GREEN[1], GREEN[1], GREEN[2]]);
  ell(a, 25, 19, 16, 13, GREEN); ell(a, 37, 17, 8, 7, [GREEN[1], GREEN[1], GREEN[2]]); ell(a, 12, 16, 8, 7, GREEN); ell(a, 24, 9, 10, 7, GREEN);
  // a few leaf marks, which change places as it rustles
  for (const [x, y] of [[17, 8], [9, 15], [24, 15], [14, 24]]) a.rect(x + sw, y, 2, 1, HLT);
  for (const [x, y] of [[30, 12], [22, 22], [36, 21], [30, 28], [18, 18]]) a.rect(x - sw, y + sw, 3, 1, GREEN[2]);
  for (const [x, y] of [[28, 6], [19, 13], [33, 16]]) a.rect(x + sw, y, 2, 1, GREEN[0]);
  a.outline(INK); floor(a, 53, 12, 38);
  if (at < 40) { const k = at >> 2; a.rect(40 + [0, 1, 2, 1, 0, -1, 0, 1, 2, 1][k], 30 + k * 2, 2, 1, GREEN[0]); } else if (at < 52) a.rect(41, 51, 2, 1, GREEN[0]);   // one leaf comes down
  return a.px;
}

function pine(t) {
  const a = new Art(38, 56), f = Math.floor(t * ART_FPS), sw = [0, 0, 1, 0, 0, 0, -1, 0][(f >> 2) % 8], P = T('#7ad89a', '#2f8f5a', '#1c5a44');
  post(a, 17, 44, 4, 8, BROWN); a.rect(17, 44, 4, 2, BROWN[2]);
  const tier = (top, base, hw, dx) => {
    poly(a, [[19 + dx, top], [19 - hw, base], [19 + hw, base]], (x, y) => (y >= base - 1 ? P[2] : x > 19 + dx + 1 ? P[2] : P[1]));
    for (let y = top + 2; y < base - 1; y += 3) { const e = 19 + dx - Math.round(((y - top) / (base - top)) * hw); a.rect(e + 1, y, 2, 1, P[0]); }   // light catching the left edge
    a.rect(19 - hw + 1, base - 2, 3, 1, P[0]);
  };
  tier(24, 45, 15, 0); tier(13, 32, 12, 0); tier(3, 20, 9, sw);
  a.put(19 + sw, 3, P[0]);
  a.outline(INK); floor(a, 53, 8, 30);
  return a.px;
}

function palm(t) {
  const a = new Art(52, 56), f = Math.floor(t * ART_FPS), sw = (f >> 3) % 2, TR = T('#e0b982', '#aa7c4a', '#6e4a2a'), G = T('#b4ec6a', '#58b03e', '#2a7038');
  for (let y = 52; y >= 16; y--) { const x = 20 + Math.round(7 * ((52 - y) / 36) ** 2), w = y > 46 ? 5 : 4; a.rect(x, y, w, 1, (y & 3) === 0 ? TR[2] : TR[1]); a.put(x, y, TR[0]); a.put(x + w - 1, y, TR[2]); }
  const frond = (pts, drop) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], e0 = i === 0 ? 0 : i === 1 ? 0 : drop, e1 = i + 1 === pts.length - 1 ? drop : i + 1 === 1 ? 0 : 0;
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 + e1 - y0 - e0));
      for (let k = 0; k <= n; k++) { const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + e0 + ((y1 + e1 - y0 - e0) * k) / n); a.put(x, y - 1, G[0]); a.put(x, y, G[1]); a.put(x, y + 1, G[2]); if ((x & 1) === 0) a.put(x, y + 2, G[2]); if (x % 4 === 0 && i > 0) a.put(x, y + 3, G[2]); }
    }
  };
  frond([[29, 15], [36, 15], [42, 20], [45, 27]], sw); frond([[28, 15], [20, 15], [13, 20], [10, 27]], 1 - sw);
  frond([[29, 13], [37, 7], [44, 8], [49, 14]], 1 - sw); frond([[27, 13], [19, 7], [11, 8], [5, 14]], sw); frond([[28, 13], [26, 6], [21, 3], [17, 4]], 0);
  orb(a, 26, 17, 2, TR.map((c, i) => [BROWN[0], BROWN[1], BROWN[2]][i])); orb(a, 31, 18, 2, BROWN);
  a.outline(INK); floor(a, 53, 14, 32);
  return a.px;
}

function bush(t) {
  const a = new Art(44, 32), f = Math.floor(t * ART_FPS), at = f % 60, dx = (at >= 30 && at < 32) || (at >= 34 && at < 36) ? 1 : 0, keep = (x, y) => y <= 25;
  ell(a, 12 + dx, 18, 9, 8, GREEN, keep); ell(a, 31 + dx, 18, 10, 8, [GREEN[1], GREEN[1], GREEN[2]], keep); ell(a, 22 + dx, 14, 12, 10, GREEN, keep);
  a.rect(5, 25, 34, 1, GREEN[2]);
  for (const [x, y] of [[15, 8], [8, 15], [22, 14]]) a.rect(x + dx, y, 2, 1, HLT);
  for (const [x, y] of [[27, 10], [19, 21], [33, 21]]) a.rect(x + dx, y, 3, 1, GREEN[2]);
  const berry = (x, y) => { a.rect(x, y, 2, 2, RED[1]); a.put(x, y, RED[0]); a.put(x + 1, y + 1, RED[2]); };
  for (const [x, y] of [[11, 19], [18, 11], [25, 18], [35, 16]]) berry(x + dx, y);
  if (at < 36) berry(30 + dx, 12);                                   // this one is shaken loose
  a.outline(INK); floor(a, 27, 3, 40);
  if (at >= 36) { const y = Math.min(25, 12 + (at - 36) * 3), x = at >= 42 ? Math.min(41, 33 + ((at - 42) >> 1)) : 32; if (at < 56) berry(Math.min(x, 40), at >= 42 ? 25 : y); }
  return a.px;
}

function rock(t) {
  const a = new Art(44, 32), f = Math.floor(t * ART_FPS), st = (f >> 2) % 36, bx = 13 + (st < 18 ? st : 35 - st);
  poly(a, [[4, 27], [6, 16], [13, 8], [25, 6], [33, 10], [38, 18], [39, 27]], STONE[1]);
  poly(a, [[6, 16], [13, 8], [25, 6], [21, 13], [11, 18]], STONE[0]);
  poly(a, [[25, 6], [33, 10], [38, 18], [39, 27], [29, 27], [27, 15]], STONE[2]);
  a.rect(4, 26, 36, 2, STONE[2]); a.line(16, 17, 19, 21, STONE[2]); a.line(19, 21, 18, 24, STONE[2]); a.rect(9, 21, 3, 1, STONE[0]);   // one crack, one chip
  const top = (x) => { for (let y = 0; y < 30; y++) if (a.has(x, y)) return y; return 30; }, tops = [];
  for (let x = 0; x < 44; x++) tops[x] = top(x);
  for (let x = 10; x <= 34; x++) { const d = [2, 3, 2, 4, 3, 2, 2, 5, 3, 2, 3, 2, 4][x % 13] - (x < 12 || x > 32 ? 1 : 0); a.rect(x, tops[x], 1, d, GREEN[1]); a.put(x, tops[x], x < 26 ? GREEN[0] : GREEN[1]); a.put(x, tops[x] + d - 1, GREEN[2]); }
  a.outline(INK); floor(a, 29, 2, 41);
  const by = tops[bx] - 2, right = st < 18;                          // a beetle walks the top and back
  a.rect(bx, by, 2, 2, RED[1]); a.put(bx, by, RED[0]); a.put(right ? bx + 2 : bx - 1, by + 1, INK); a.put(bx + (st & 1), by + 2, INK);
  return a.px;
}

function flower(t) {
  const a = new Art(32, 40), f = Math.floor(t * ART_FPS), sw = [0, 1, 1, 0, -1, -1][(f >> 2) % 6], PT = T('#ffffff', '#ffc4de', '#e0709e'), hx = 16 + sw * 2, hy = 11;
  for (let y = 34; y >= 16; y--) { const x = 16 + Math.round((sw * 2 * (34 - y)) / 18); a.put(x, y, GREEN[1]); a.put(x + 1, y, GREEN[2]); }
  a.rect(18 + sw, 25, 3, 1, GREEN[0]); a.rect(19 + sw, 24, 4, 1, GREEN[0]); a.rect(20 + sw, 25, 3, 1, GREEN[1]);
  a.rect(12 + sw, 28, 3, 1, GREEN[0]); a.rect(10 + sw, 27, 4, 1, GREEN[0]); a.rect(10 + sw, 28, 2, 1, GREEN[1]);
  for (const [dx, dy] of [[0, -5], [5, -1], [3, 4], [-3, 4], [-5, -1]]) orb(a, hx + dx, hy + dy, 2, dx + dy > 3 ? [PT[1], PT[1], PT[2]] : PT);
  orb(a, hx, hy, 2, GOLD); a.put(hx - 1, hy - 1, HLT);
  for (const [x, h, c] of [[6, 4, 1], [8, 6, 0], [10, 3, 2], [13, 4, 1], [20, 3, 2], [22, 6, 0], [24, 4, 1], [26, 3, 2]]) a.rect(x + (h > 5 ? sw : 0), 35 - h, 1, h, GREEN[c]);
  a.rect(5, 34, 23, 2, GREEN[2]);
  a.outline(INK); floor(a, 37, 4, 28);
  return a.px;
}

function cactus(t) {
  const a = new Art(36, 46), f = Math.floor(t * ART_FPS), at = f % 60, bloom = at < 18 ? 0 : at < 22 ? 1 : 2, C = T('#b0e884', '#5aa84a', '#2f6e3c'), PK = T('#ffd0e4', '#ff7ab6', '#c2407e'), SAND = T('#f0d8a0', '#c8a868', '#8a6e3e');
  const limb = (x, y, w, h) => { a.rect(x, y, w, h, C[1]); a.rect(x, y, 2, h, C[0]); a.rect(x + w - 2, y, 2, h, C[2]); };
  limb(5, 17, 5, 10); a.rect(5, 24, 10, 4, C[1]); a.rect(5, 27, 10, 1, C[2]); a.rect(5, 24, 2, 3, C[0]); cut(a, [5, 17], [9, 17], [5, 27]);
  limb(26, 11, 5, 10); a.rect(21, 18, 10, 4, C[1]); a.rect(21, 21, 10, 1, C[2]); a.rect(29, 18, 2, 4, C[2]); cut(a, [26, 11], [30, 11], [30, 21]);
  limb(13, 7, 9, 34); cut(a, [13, 7], [21, 7], [13, 8], [21, 8], [14, 7], [20, 7]);
  for (const [x, y] of [[17, 11], [17, 17], [17, 23], [17, 29], [17, 35], [7, 20], [28, 14]]) { a.put(x, y, HLT); a.put(x + 1, y + 1, C[2]); }   // spines
  a.rect(8, 40, 20, 2, SAND[1]); a.rect(8, 40, 20, 1, SAND[0]); a.rect(24, 41, 4, 1, SAND[2]);
  // the flower on top opens
  if (bloom === 0) { a.rect(16, 5, 3, 2, PK[1]); a.put(16, 5, PK[0]); }
  if (bloom === 1) { a.rect(15, 4, 5, 3, PK[1]); a.rect(15, 4, 2, 1, PK[0]); a.put(19, 6, PK[2]); }
  if (bloom === 2) { a.rect(14, 4, 7, 3, PK[1]); a.rect(16, 2, 3, 2, PK[1]); a.rect(14, 4, 2, 1, PK[0]); a.put(16, 2, PK[0]); a.rect(19, 5, 2, 2, PK[2]); a.rect(17, 4, 1, 2, GOLD[0]); }
  a.outline(INK); floor(a, 43, 6, 30);
  if (bloom === 2 && at >= 24 && at < 32) star(a, 24, 3, HLT, PK[0]);
  return a.px;
}

function stump(t) {
  const a = new Art(48, 40), f = Math.floor(t * ART_FPS), at = f % 48, BK = T('#a87048', '#7a4a2c', '#4a2c1c'), CUT = T('#f2d8a0', '#d8b070', '#a87c44');
  a.rect(8, 20, 24, 15, BK[1]); a.rect(8, 20, 3, 15, BK[0]); a.rect(27, 20, 5, 15, BK[2]);
  a.rect(5, 32, 5, 3, BK[1]); a.rect(5, 32, 2, 2, BK[0]); a.rect(31, 32, 4, 3, BK[2]); cut(a, [5, 32], [34, 32]);
  a.rect(14, 25, 1, 8, BK[2]); a.rect(21, 27, 1, 6, BK[2]); a.rect(17, 24, 1, 3, BK[0]);
  ell(a, 20, 19, 12, 4, [CUT[0], CUT[0], CUT[1]]);                     // the cut top and its rings
  a.rect(13, 18, 14, 1, CUT[2]); a.rect(13, 21, 14, 1, CUT[2]); a.rect(11, 19, 2, 2, CUT[2]); a.rect(27, 19, 2, 2, CUT[2]); a.rect(18, 19, 5, 1, CUT[2]);
  // the axe, left in the wood
  for (let i = 0; i <= 16; i++) { const x = 26 + i, y = 14 - Math.round(i * 0.7); a.put(x, y, BROWN[0]); a.put(x, y + 1, BROWN[1]); a.put(x, y + 2, BROWN[2]); }
  poly(a, [[20, 9], [27, 6], [30, 15], [24, 19]], (x, y) => (x + y < 31 ? STEEL[0] : x + y > 40 ? STEEL[2] : STEEL[1]));
  a.rect(26, 9, 3, 5, STEEL[2]);
  if (at < 4) { a.rect(20 + at, 10 + at * 2, 2, 2, hex('#ffffff')); }
  a.outline(INK); floor(a, 36, 4, 37);
  if (at === 4 || at === 5) star(a, 19, 7, HLT, STEEL[0]);
  for (const [x, y] of [[38, 34], [41, 35]]) a.rect(x, y, 2, 1, CUT[1]);   // chips on the ground
  return a.px;
}

function fence(t) {
  let a = new Art(48, 34); const f = Math.floor(t * ART_FPS), st = (f >> 2) % 16, BL = T('#a8d4ff', '#4f8fe0', '#2a4f9a');
  for (const y of [14, 23]) { a.rect(2, y, 44, 3, BROWN[1]); a.rect(2, y, 44, 1, BROWN[0]); a.rect(2, y + 2, 44, 1, BROWN[2]); }
  for (const x of [5, 16, 27, 38]) {
    post(a, x, 9, 6, 21, BROWN); a.rect(x + 4, 9, 2, 21, BROWN[2]); a.rect(x + 1, 7, 4, 2, BROWN[1]); a.put(x + 1, 8, BROWN[0]); a.rect(x + 2, 5, 2, 2, BROWN[0]); a.put(x + 4, 8, BROWN[2]);
    a.put(x + 2, 15, INK); a.put(x + 2, 24, INK); a.rect(x + 2, 18, 1, 3, BROWN[2]);
  }
  a = lift(a, 4);
  // a bird on the third post: it looks about, pecks, hops
  const flip = st >= 8, k = st % 8, peck = k === 4, up = k === 6 ? 2 : 0, bx = 27, by = 4 - up, s = flip ? -1 : 1, cx = flip ? bx + 5 : bx;
  const P = (x, y, c) => a.put(cx + s * x, by + y, c);
  for (let y = 1; y <= 3; y++) for (let x = 1; x <= 4; x++) P(x, y, y === 3 ? BL[2] : BL[1]);
  P(0, 1, BL[2]); P(-1, 0, BL[2]);                                    // the tail
  P(4, peck ? 2 : 0, BL[1]); P(5, peck ? 2 : 0, BL[1]); P(5, peck ? 3 : 1, BL[1]); P(4, 1, BL[0]); P(3, 2, BL[0]);
  P(5, peck ? 2 : 0, INK); P(6, peck ? 3 : 1, GOLD[1]);
  if (!up) { a.put(bx + 2, 8, GOLD[2]); a.put(bx + 3, 8, GOLD[2]); }
  a.outline(INK); floor(a, 35, 2, 45);
  return a.px;
}

function well(t) {
  const a = new Art(44, 50), f = Math.floor(t * ART_FPS), k = (f >> 2) % 16, by = [17, 17, 17, 18, 20, 22, 24, 26, 26, 26, 24, 22, 20, 18, 17, 17][k], moving = by !== 17 && by !== 26;
  const RF = T('#f08a66', '#b84c3a', '#74282c'), ROPE = hex('#e0c890');
  post(a, 9, 10, 3, 20, BROWN); post(a, 32, 10, 3, 20, BROWN);
  poly(a, [[3, 12], [22, 2], [41, 12]], (x, y) => (y > 10 ? RF[2] : x < 22 ? (y < 5 ? RF[0] : RF[1]) : RF[2]));
  a.rect(13, 8, 4, 1, RF[0]); a.rect(9, 10, 4, 1, RF[0]); a.rect(18, 6, 3, 1, RF[2]);
  a.rect(3, 12, 39, 1, RF[2]); a.rect(21, 1, 3, 2, RF[0]);
  a.rect(12, 15, 20, 2, BROWN[1]); a.rect(12, 15, 20, 1, BROWN[0]); a.rect(18, 14, 8, 4, ROPE); a.rect(18, 17, 8, 1, PAPER[2]); a.rect(20, 14, 1, 4, PAPER[2]); a.rect(23, 14, 1, 4, PAPER[2]);
  a.rect(35, 15, 3, 1, IRON[0]); a.rect(37, moving && (k & 1) ? 12 : 15, 1, 4, IRON[1]);    // the crank
  // the wall: a ring of stone with a dark mouth
  a.rect(7, 30, 30, 15, STONE[1]); a.rect(7, 30, 4, 15, STONE[0]); a.rect(32, 30, 5, 15, STONE[2]); a.rect(7, 43, 30, 2, STONE[2]);
  for (const [x, y, w] of [[12, 34, 6], [22, 34, 7], [8, 38, 5], [16, 38, 8], [27, 38, 6], [12, 42, 7], [23, 42, 6]]) { a.rect(x, y, w, 1, STONE[2]); a.put(x, y - 1, STONE[2]); }
  ell(a, 22, 29, 15, 4, [STONE[0], STONE[0], STONE[1]]); ell(a, 22, 29, 11, 2, [DARK, DARK, DARK]);
  a.rect(22, 17, 1, by - 17, ROPE);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) if (by + y <= 29 && !(y === 4 && (x === 0 || x === 6))) a.put(19 + x, by + y, y === 0 ? STEEL[0] : x < 2 ? BROWN[0] : x > 4 ? BROWN[2] : y === 2 ? STEEL[1] : BROWN[1]);
  if (by >= 24) ell(a, 22, 29, 15, 4, [STONE[0], STONE[0], STONE[1]], (x, y) => y >= 30 && ((x - 22) / 11.4) ** 2 + ((y - 29) / 2.4) ** 2 > 1);
  a.outline(INK); floor(a, 47, 5, 39);
  if (k === 7 || k === 8) { a.put(16, 26, hex('#9ad0ff')); a.put(28, 25, hex('#9ad0ff')); }   // a splash from below
  return a.px;
}

function streetLamp(t) {
  const a = new Art(30, 58), f = Math.floor(t * ART_FPS), at = f % 72, on = at >= 20 || at === 12 || at === 13 || at === 16, far = (f >> 3) % 2;
  post(a, 13, 16, 3, 34, IRON); a.rect(12, 20, 5, 2, IRON[1]); a.rect(12, 20, 5, 1, IRON[0]); a.rect(12, 42, 5, 1, IRON[2]);
  box3(a, 11, 46, 7, 3, IRON, 2, 1); box3(a, 9, 49, 11, 3, IRON, 3, 1);
  a.rect(13, 2, 3, 2, IRON[0]); a.rect(10, 4, 9, 2, IRON[1]); a.rect(10, 4, 9, 1, IRON[0]); a.rect(8, 6, 13, 1, IRON[1]); a.rect(17, 5, 2, 1, IRON[2]);
  const G = on ? T('#fffbd6', '#ffd84a', '#e09a1a') : T('#5a6088', '#3a3f64', '#282b48');
  poly(a, [[9, 7], [19, 7], [17, 14], [11, 14]], (x) => (x < 12 ? G[0] : x > 16 ? G[2] : G[1]));
  a.rect(11, 15, 7, 1, IRON[1]); a.rect(12, 16, 5, 1, IRON[2]);
  if (on) a.rect(13, 9, 3, 4, hex('#ffffff')); else a.rect(14, 9, 1, 4, IRON[1]);
  a.outline(INK); floor(a, 54, 7, 22);
  if (on && at >= 20) {                                              // rays, and a moth that found it
    for (const [dx, dy] of [[-1, 0], [1, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]]) for (let i = 0; i < 2 + far; i++) a.put(14 + dx * (9 + i) - (dy ? dx * 2 : 0), 10 + dy * (6 + i), G[1]);
    const m = (f >> 1) % 8, [mx, my] = [[4, 14], [6, 17], [10, 19], [18, 19], [23, 17], [25, 13], [21, 18], [8, 18]][m]; a.put(mx, my, HLT); a.put(mx + (m & 1 ? 1 : -1), my - 1, STEEL[1]);
  }
  return a.px;
}

function bench(t) {
  const a = new Art(52, 34), f = Math.floor(t * ART_FPS), at = f % 72, LEAF = T('#ffb24a', '#e0702a');
  for (const x of [9, 41]) { a.rect(x, 6, 2, 13, IRON[1]); a.rect(x, 6, 1, 13, IRON[0]); }
  for (const y of [7, 12]) { a.rect(6, y, 40, 3, BROWN[1]); a.rect(6, y, 40, 1, BROWN[0]); a.rect(6, y + 2, 40, 1, BROWN[2]); a.put(9, y + 1, INK); a.put(42, y + 1, INK); }
  a.rect(5, 18, 42, 3, BROWN[0]); a.rect(5, 18, 42, 1, HLT); a.rect(5, 21, 42, 2, BROWN[2]); a.rect(18, 19, 1, 2, BROWN[1]); a.rect(33, 19, 1, 2, BROWN[1]);
  for (const x of [3, 46]) { a.rect(x, 14, 3, 2, IRON[0]); a.rect(x + (x < 20 ? 0 : 2), 16, 1, 3, IRON[1]); }
  for (const x of [8, 42]) { a.rect(x, 23, 2, 7, IRON[1]); a.rect(x, 23, 1, 7, IRON[0]); a.rect(x - 2, 30, 6, 1, IRON[2]); }
  a.rect(10, 26, 32, 1, IRON[2]);
  a.outline(INK); floor(a, 32, 4, 48);
  // a leaf drifts down, rests on the seat, and is blown off
  let lx, ly; if (at < 26) { const k = at >> 1; lx = 28 + [0, 1, 2, 3, 2, 1, 0, -1, -2, -1, 0, 1, 2][k]; ly = 1 + Math.round(k * 1.3); } else if (at < 52) { lx = 30; ly = 17; } else { const k = (at - 52) >> 1; lx = 30 + k * 3; ly = 17 - [0, 2, 3, 3, 2, 0, -3, -6, -9, -12][k]; }
  if (lx < 50 && ly < 32) { a.rect(lx, ly, 2, 1, LEAF[0]); a.put(lx + 1, ly + (at < 26 && (at >> 1) % 2 ? -1 : 1) * (at >= 26 && at < 52 ? 0 : 1), LEAF[1]); }
  return a.px;
}

// ================= buildings =================

function cottage(t) {
  let a = new Art(56, 56); const f = Math.floor(t * ART_FPS), ph = (f >> 2) % 3, lit = f % 40 < 36 ? hex('#ffd84a') : hex('#ffb83a');
  box3(a, 36, 3, 6, 12, STONE, 2, 0); a.rect(35, 2, 8, 2, STONE[0]); a.rect(41, 2, 2, 2, STONE[1]); a.put(38, 7, STONE[2]); a.rect(37, 10, 2, 1, STONE[2]);
  a.rect(10, 27, 36, 22, WALL[1]); a.rect(10, 27, 2, 22, WALL[0]); a.rect(41, 27, 5, 22, WALL[2]); a.rect(10, 27, 36, 2, WALL[2]);
  a.rect(9, 47, 38, 3, STONE[1]); a.rect(9, 47, 38, 1, STONE[0]); a.rect(41, 48, 6, 2, STONE[2]);
  poly(a, [[4, 28], [15, 11], [41, 11], [52, 28]], (x, y) => (y <= 12 ? ROOF[0] : y >= 26 ? ROOF[2] : x > 41 + (y - 11) * 0.3 ? ROOF[2] : ROOF[1]));
  for (const [x, y] of [[15, 17], [24, 17], [33, 17], [11, 22], [20, 22], [29, 22], [38, 22]]) a.rect(x, y, 4, 1, ROOF[2]);   // tiles
  a.rect(17, 14, 3, 1, ROOF[0]); a.rect(9, 24, 3, 1, ROOF[0]);
  box3(a, 24, 35, 8, 12, BROWN, 2, 0); cut(a, [24, 35], [31, 35]); a.put(29, 41, GOLD[0]); a.rect(27, 36, 1, 11, BROWN[2]);
  for (const x of [13, 35]) { a.rect(x, 33, 8, 8, BROWN[2]); a.rect(x + 1, 34, 6, 6, lit); a.rect(x + 4, 34, 1, 6, BROWN[2]); a.rect(x + 1, 37, 6, 1, BROWN[2]); a.put(x + 1, 34, HLT); }
  a.rect(13, 42, 8, 2, BROWN[1]); a.rect(13, 43, 8, 1, BROWN[2]); for (const [x, c] of [[14, RED[1]], [16, GREEN[0]], [18, RED[0]], [20, GREEN[1]]]) a.put(x, 41, c);   // a window box
  a = lift(a, 6);
  a.outline(INK); floor(a, 57, 6, 50);
  for (let i = 0; i < 3; i++) { const x = 38 + i * 2 + ((i + ph) & 1), y = 6 - i * 3 - ph, c = hex(i < 2 ? '#e6e8ff' : '#9a9ec8'); if (y >= 0) a.rect(x, y, 2 + (i > 0 ? 1 : 0), 2, c); }   // smoke
  return a.px;
}

function shop(t) {
  const a = new Art(54, 54), f = Math.floor(t * ART_FPS), ch = (f >> 2) % 6, WL = T('#9fe8dc', '#4fb8aa', '#287a78'), NIGHT = hex('#2a3a6a');
  a.rect(7, 8, 40, 40, WL[1]); a.rect(7, 8, 2, 40, WL[0]); a.rect(42, 8, 5, 40, WL[2]);
  a.rect(5, 5, 44, 4, WL[0]); a.rect(5, 8, 44, 1, WL[2]); a.rect(45, 5, 4, 3, WL[1]);
  for (let i = 0; i < 6; i++) a.rect(9 + i * 7, 6, 2, 2, i === ch ? HLT : GOLD[2]);      // bulbs that chase along the top
  a.rect(11, 11, 32, 8, PAPER[0]); a.rect(11, 18, 32, 1, PAPER[2]); a.rect(41, 11, 2, 7, PAPER[1]);
  for (const [x, w, c] of [[14, 4, RED[1]], [20, 2, hex('#3a78d8')], [24, 6, RED[1]], [32, 3, hex('#3ac88a')], [37, 3, RED[1]]]) a.rect(x, 13, w, 3, c);   // the sign: marks, not letters
  a.rect(7, 30, 40, 2, WL[2]);
  for (let x = 4; x <= 49; x++) { const c = Math.floor((x - 4) / 5) % 2 ? WHT : RED, e = (x - 4) % 5; a.rect(x, 22, 1, 7, c[1]); a.put(x, 22, c[0]); a.put(x, 28, c[2]); if (e > 0 && e < 4) a.put(x, 29, c[2]); }   // the awning
  a.rect(10, 33, 20, 12, BROWN[2]); a.rect(11, 34, 18, 10, NIGHT); a.rect(13, 35, 1, 4, hex('#6a8ac8')); a.put(14, 35, hex('#6a8ac8'));
  a.rect(11, 42, 18, 1, BROWN[1]);                                   // the shelf and what is for sale
  a.rect(14, 39, 3, 3, RED[1]); a.put(14, 39, RED[0]); a.rect(15, 38, 1, 1, STONE[0]); a.rect(19, 38, 2, 4, GOLD[1]); a.rect(19, 38, 1, 4, GOLD[0]); a.rect(24, 39, 3, 2, hex('#6fe0f4')); a.put(25, 41, hex('#2f9ad0'));
  box3(a, 34, 33, 10, 15, BROWN, 2, 0); a.rect(36, 35, 6, 6, NIGHT); a.rect(37, 37, 4, 2, PAPER[0]); a.put(42, 42, GOLD[0]);
  a.rect(5, 48, 44, 2, STONE[1]); a.rect(5, 48, 44, 1, STONE[0]); a.rect(44, 49, 5, 1, STONE[2]);
  a.outline(INK); floor(a, 51, 3, 50);
  const tw = (f >> 3) % 6; if (tw < 3) a.put([15, 20, 25][tw], [37, 37, 38][tw], hex('#ffffff'));
  return a.px;
}

// One sail at each of the four held angles, set out in grid steps so every edge is a tidy stair:
// i runs out along the spar, j across the cloth.
const SAILS = [
  { L: 21, i0: 5, W: 6, at: (i, j) => [[i, j]] },
  { L: 19, i0: 5, W: 7, at: (i, j) => { const x = i - (j >> 1); return [[x, j + (x >> 1)]]; } },
  { L: 15, i0: 4, W: 4, at: (i, j) => [[i - j, i + j], [i - j + 1, i + j]] },
  { L: 19, i0: 5, W: 7, at: (i, j) => { const x = i + ((j + 1) >> 1); return [[(x >> 1) - j, x]]; } },
];
function windmill(t) {
  const a = new Art(58, 76), f = Math.floor(t * ART_FPS), S = SAILS[(f >> 2) % 4], HX = 29, HY = 23, FOOT = [STONE[1], STONE[2], IRON[2]];
  // a stout stone tower on a darker foot
  poly(a, [[15, 69], [21, 25], [37, 25], [43, 69]], (x, y) => { const k = ((y - 25) * 6) / 44, m = y >= 65 ? FOOT : STONE; return x < 25 - k ? m[0] : x > 32 + k ? m[2] : m[1]; });
  a.rect(21, 25, 17, 1, STONE[2]);
  box3(a, 26, 55, 7, 10, BROWN, 2, 0); a.put(26, 55, STONE[1]); a.put(32, 55, STONE[1]); a.rect(29, 56, 1, 9, BROWN[2]); a.put(28, 60, GOLD[0]);
  a.rect(27, 46, 5, 6, hex('#2a3a6a')); a.rect(29, 46, 1, 6, STONE[2]); a.rect(26, 52, 7, 1, STONE[0]); a.put(27, 46, GLASS[1]);
  a.rect(34, 49, 3, 1, STONE[2]); a.rect(21, 59, 3, 1, STONE[2]); a.rect(35, 61, 3, 1, STONE[2]);
  // the cap
  [2, 4, 5, 6, 7, 8, 8, 9, 9, 9, 9, 9].forEach((hw, r) => { const y = 13 + r; for (let x = HX - hw; x <= HX + hw; x++) a.put(x, y, r === 11 ? ROOF[2] : x > HX + 3 ? ROOF[2] : x < HX - 3 && r < 8 ? ROOF[0] : ROOF[1]); });
  a.put(HX, 12, GOLD[0]);
  // four sails, turning in four held steps
  const mid = (S.W + 1) >> 1;
  for (let k = 0; k < 4; k++) {
    const P = (x, y, c) => { for (let n = 0; n < k; n++) [x, y] = [-y, x]; a.put(HX + x, HY + y, c); };
    for (let i = S.i0; i <= S.L; i++) for (let j = 1; j <= S.W; j++) for (const [x, y] of S.at(i, j)) P(x, y, j === S.W || i === S.L || i === S.i0 ? BROWN[1] : (i - S.i0) % 4 === 0 || j === mid ? PAPER[2] : PAPER[0]);
    for (let i = 0; i <= S.L; i++) { const [x, y] = S.at(i, 0)[0]; P(x, y, BROWN[2]); }
  }
  orb(a, HX, HY, 2, IRON);
  a.outline(INK); floor(a, 72, 11, 47);
  return a.px;
}

function lighthouse(t) {
  const a = new Art(64, 64), f = Math.floor(t * ART_FPS), ph = (f >> 2) % 8, lamp = ph === 2 ? hex('#ffffff') : ph < 5 ? hex('#ffd84a') : hex('#8a5a1a');
  poly(a, [[13, 59], [17, 52], [24, 50], [41, 50], [48, 53], [51, 59]], (x, y) => (y < 52 && x < 34 ? STONE[0] : x > 42 || y > 56 ? STONE[2] : STONE[1]));
  a.rect(20, 55, 4, 1, STONE[2]); a.rect(33, 54, 5, 1, STONE[2]);
  poly(a, [[24, 50], [27, 18], [37, 18], [40, 50]], (x, y) => { const k = ((y - 18) * 3) / 32, M = ((y - 18) >> 3) & 1 ? WHT : RED; return x < 29 - k ? M[0] : x > 34 + k ? M[2] : M[1]; });
  a.rect(30, 43, 4, 7, BROWN[2]); a.rect(30, 43, 1, 7, BROWN[1]); a.rect(31, 29, 2, 4, hex('#2a3a6a'));
  a.rect(24, 16, 16, 2, IRON[1]); a.rect(24, 16, 16, 1, IRON[0]); for (let x = 24; x <= 39; x += 3) a.rect(x, 13, 1, 3, IRON[1]); a.rect(24, 13, 16, 1, IRON[0]);
  a.rect(27, 8, 10, 8, lamp); a.rect(27, 8, 1, 8, IRON[0]); a.rect(36, 8, 1, 8, IRON[2]); a.rect(31, 8, 1, 8, IRON[1]); if (ph === 2) a.rect(31, 8, 1, 8, HLT);
  poly(a, [[25, 8], [32, 2], [39, 8]], (x) => (x < 31 ? RED[1] : RED[2])); a.rect(26, 7, 6, 1, RED[0]); a.rect(31, 1, 2, 2, GOLD[1]);
  a.outline(INK); floor(a, 60, 11, 53);
  // the beam goes round: right, toward us, left, then away
  const beam = (pts, c) => { const b = new Art(64, 64); poly(b, pts, c); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (b.has(x, y) && !a.has(x, y)) a.put(x, y, c); };
  const Y = hex('#ffe98a'), Y2 = hex('#fff6c8');
  if (ph === 0) { beam([[39, 10], [63, 3], [63, 21], [39, 13]], Y); beam([[39, 11], [63, 9], [63, 14], [39, 12]], Y2); }
  if (ph === 1) { beam([[39, 10], [54, 6], [54, 19], [39, 13]], Y); }
  if (ph === 2) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let i = 0; i < 3; i++) a.put(32 + dx * (8 + i) , 11 + dy * (8 + i), Y2); }
  if (ph === 3) { beam([[25, 10], [10, 6], [10, 19], [25, 13]], Y); }
  if (ph === 4) { beam([[25, 10], [1, 3], [1, 21], [25, 13]], Y); beam([[25, 11], [1, 9], [1, 14], [25, 12]], Y2); }
  return a.px;
}

function castleTower(t) {
  const a = new Art(44, 64), f = Math.floor(t * ART_FPS), ph = (f >> 2) % 3;
  a.rect(10, 22, 24, 36, STONE[1]); a.rect(10, 22, 3, 36, STONE[0]); a.rect(29, 22, 5, 36, STONE[2]); a.rect(10, 22, 24, 2, STONE[2]);
  a.rect(7, 16, 30, 6, STONE[1]); a.rect(7, 16, 30, 1, STONE[0]); a.rect(32, 17, 5, 5, STONE[2]); a.rect(7, 21, 30, 1, STONE[2]);
  for (const x of [7, 14, 20, 26, 33]) { a.rect(x, 11, 4, 5, STONE[1]); a.rect(x, 11, 4, 1, STONE[0]); a.rect(x + 3, 12, 1, 4, STONE[2]); }
  for (const [x, y, w] of [[15, 28, 5], [24, 31, 4], [14, 36, 4], [22, 41, 6], [14, 47, 3], [25, 50, 3]]) { a.rect(x, y, w, 1, STONE[2]); a.put(x, y - 1, STONE[2]); }   // a few stones picked out
  a.rect(21, 28, 2, 7, DARK); a.rect(20, 35, 4, 1, STONE[0]);                               // the arrow slit
  a.rect(18, 46, 8, 12, BROWN[1]); a.rect(18, 46, 1, 12, BROWN[0]); a.rect(24, 46, 2, 12, BROWN[2]); a.rect(22, 47, 1, 11, BROWN[2]); a.rect(18, 49, 8, 1, IRON[1]); a.rect(18, 54, 8, 1, IRON[1]);
  a.put(18, 46, STONE[2]); a.put(25, 46, STONE[2]); a.put(24, 52, GOLD[0]);
  a.rect(8, 58, 28, 2, STONE[2]); a.rect(8, 58, 28, 1, STONE[1]);
  a.rect(22, 1, 1, 10, STEEL[1]); a.put(22, 1, GOLD[0]);
  for (let i = 0; i < 9; i++) { const dy = [[0, 0, 1, 1, 1, 0, 0, 0, 0], [0, 1, 1, 0, 0, 0, 1, 1, 0], [0, 0, 0, 1, 1, 0, 0, 1, 1]][ph][i], h = i > 6 ? 3 : 5; a.rect(23 + i, 2 + dy + (i > 6 ? 1 : 0), 1, h, RED[1]); a.put(23 + i, 2 + dy + (i > 6 ? 1 : 0), RED[0]); a.put(23 + i, 1 + dy + (i > 6 ? 1 : 0) + h, RED[2]); }
  a.outline(INK); floor(a, 61, 6, 38);
  return a.px;
}

function tent(t) {
  const a = new Art(52, 42), f = Math.floor(t * ART_FPS), big = (f >> 2) % 3 !== 1, ph = (f >> 2) % 2, C = T('#ffe09a', '#e8a850', '#a86a2c');
  a.line(10, 28, 3, 35, PAPER[1]); a.line(42, 28, 49, 35, PAPER[2]); a.rect(2, 34, 2, 3, BROWN[1]); a.rect(48, 34, 2, 3, BROWN[2]);
  poly(a, [[5, 37], [26, 9], [47, 37]], (x, y) => (x < 26 ? (x < 8 + (37 - y) * 0.75 ? C[0] : C[1]) : C[2]));
  poly(a, [[17, 37], [26, 18], [35, 37]], DARK);
  orb(a, 26, 32, big ? 4 : 3, T('#c8781e', '#9a5216', '#74380f'), (x, y) => y < 37 && Math.abs(x - 26) < (y - 18) * 0.45);
  a.rect(25, 31, 3, 4, FIRE[1]); a.rect(26, 32, 1, 2, HLT); a.rect(25, 30, 3, 1, IRON[1]); a.rect(25, 35, 3, 1, IRON[1]);   // a lantern left burning inside
  poly(a, [[17, 37], [26, 18], [20, 37]], C[0]); poly(a, [[32, 37], [26, 18], [35, 37]], C[1]);   // the flaps, tied back
  a.rect(13, 28, 4, 4, C[2]); a.rect(14, 29, 2, 2, C[1]);                                       // a patch
  a.rect(5, 36, 42, 1, C[2]);
  a.rect(25, 3, 2, 7, BROWN[1]); a.rect(25, 3, 1, 7, BROWN[0]);
  a.rect(27, 3 + ph, 3, 3, RED[1]); a.rect(30, 4 - ph, 3, 3, RED[1]); a.rect(27, 3 + ph, 3, 1, RED[0]); a.rect(30, 6 - ph, 3, 1, RED[2]);   // a pennant
  a.outline(INK); floor(a, 38, 4, 48);
  return a.px;
}

function watchtower(t) {
  const a = new Art(50, 68), f = Math.floor(t * ART_FPS), sw = [-1, 0, 1, 0][(f >> 2) % 4], ph = (f >> 2) % 2, ST = T('#f4dc92', '#cca64e', '#8a6a2a'), BACK = hex('#4a2a18');
  // the back pair of legs, in shadow
  a.rect(18, 32, 2, 27, BACK); a.rect(26, 32, 2, 27, BACK);
  // the front brace, then the front legs
  a.line(13, 59, 32, 35, BROWN[0]); a.line(13, 60, 32, 36, BROWN[1]); a.line(13, 61, 32, 37, BROWN[2]);
  for (let y = 32; y <= 63; y++) { const k = Math.round(((y - 32) * 3) / 31); a.rect(11 - k, y, 3, 1, BROWN[1]); a.put(11 - k, y, BROWN[0]); a.rect(32 + k, y, 3, 1, BROWN[2]); a.put(32 + k, y, BROWN[1]); }
  // a ladder up the right side
  a.rect(40, 26, 1, 38, BROWN[0]); a.rect(44, 26, 1, 38, BROWN[2]); for (let y = 30; y < 63; y += 4) a.rect(41, y, 3, 1, BROWN[1]);
  // the deck
  a.rect(6, 29, 34, 3, BROWN[0]); a.rect(6, 29, 34, 1, HLT); a.rect(6, 31, 34, 1, BROWN[2]); a.rect(36, 30, 4, 1, BROWN[1]);
  // the cabin, a lantern swinging in its window
  a.rect(10, 18, 26, 11, BROWN[1]); a.rect(10, 18, 2, 11, BROWN[0]); a.rect(32, 18, 4, 11, BROWN[2]); a.rect(10, 18, 26, 1, BROWN[2]);
  a.rect(15, 20, 16, 6, DARK); a.rect(14, 26, 18, 1, BROWN[0]);
  a.put(22 + (sw > 0 ? 1 : 0), 20, IRON[0]); a.rect(21 + sw, 21, 3, 1, IRON[1]); a.rect(21 + sw, 22, 3, 3, FIRE[1]); a.put(22 + sw, 23, HLT); a.rect(21 + sw, 25, 3, 1, IRON[2]);
  // the roof, in flat bands
  poly(a, [[4, 17], [22, 6], [23, 6], [41, 17]], (x, y) => (y >= 16 ? ST[2] : x < 23 ? (y < 10 ? ST[0] : ST[1]) : y < 10 ? ST[1] : ST[2]));
  a.rect(22, 1, 1, 5, STEEL[1]); a.rect(23, 1 + ph, 3, 2, RED[1]); a.rect(26, 2 - ph, 2, 2, RED[2]);
  a.outline(INK); floor(a, 65, 5, 46);
  return a.px;
}

function barn(t) {
  const a = new Art(58, 58), f = Math.floor(t * ART_FPS), st = (f >> 3) % 4, B = T('#f47a60', '#c23a34', '#7a1f2a'), CR = hex('#fff1d8');
  poly(a, [[4, 31], [9, 18], [21, 8], [37, 8], [49, 18], [54, 31]], (x, y) => (x < 29 ? (y < 10 || x < 12 ? IRON[0] : IRON[1]) : IRON[2]));
  const face = (x) => (x > 44 ? B[2] : x < 10 ? B[0] : B[1]);
  poly(a, [[8, 31], [12, 20], [22, 11], [36, 11], [46, 20], [50, 31]], face);
  for (let x = 8; x <= 50; x++) a.rect(x, 31, 1, 21, face(x));
  a.rect(8, 31, 43, 1, B[2]); a.rect(15, 33, 1, 19, B[2]); a.rect(41, 33, 1, 19, B[2]);
  a.rect(6, 52, 46, 2, STONE[1]); a.rect(6, 52, 46, 1, STONE[0]); a.rect(45, 53, 7, 1, STONE[2]);
  a.rect(20, 34, 18, 18, CR); a.rect(21, 35, 16, 17, B[1]); a.line(21, 35, 36, 51, CR); a.line(36, 35, 21, 51, CR); a.rect(28, 35, 2, 17, CR); a.rect(36, 36, 1, 16, B[2]);   // the big doors
  a.rect(25, 15, 8, 8, CR); a.rect(26, 16, 6, 6, DARK); a.rect(26, 20, 6, 2, GOLD[1]); a.put(27, 19, GOLD[0]); a.put(30, 19, GOLD[1]); a.put(28, 20, GOLD[0]);   // hay in the loft
  // the weathervane swings round
  a.rect(29, 2, 1, 6, IRON[1]);
  if (st % 2 === 0) { const s = st ? -1 : 1; a.rect(24, 3, 11, 1, GOLD[1]); a.put(29 + s * 5, 2, GOLD[0]); a.put(29 + s * 5, 4, GOLD[2]); a.put(29 + s * 6, 3, GOLD[0]); a.put(29 - s * 5, 2, GOLD[1]); a.put(29 - s * 5, 4, GOLD[2]); }
  else { a.rect(29, 2, 1, 3, GOLD[1]); a.put(29, 2, GOLD[0]); }
  a.outline(INK); floor(a, 55, 4, 54);
  return a.px;
}

// ================= vehicles =================

function rocket(t) {
  const a = new Art(34, 64), f = Math.floor(t * ART_FPS), up = (f >> 3) % 2, y = 2 - up * 2, ph = (f >> 1) % 3, PT = T('#c8f0ff', '#5ab8f0', '#2a6aa8');
  poly(a, [[10, 33 + y], [3, 43 + y], [3, 48 + y], [10, 42 + y]], (x) => (x < 5 ? RED[0] : RED[1])); poly(a, [[24, 33 + y], [31, 43 + y], [31, 48 + y], [24, 42 + y]], RED[2]);
  a.rect(10, 18 + y, 15, 24, WHT[1]); a.rect(10, 18 + y, 3, 24, WHT[0]); a.rect(21, 18 + y, 4, 24, WHT[2]);
  [0, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 7, 7].forEach((hw, r) => { for (let x = 17 - hw; x <= 17 + hw; x++) a.put(x, 2 + y + r, x > 20 ? RED[2] : x < 13 || (hw > 1 && x === 17 - hw) ? RED[0] : RED[1]); });
  a.rect(10, 18 + y, 15, 1, RED[2]); a.rect(10, 36 + y, 15, 2, RED[1]); a.rect(21, 36 + y, 4, 2, RED[2]); a.rect(10, 36 + y, 3, 2, RED[0]);
  a.rect(13, 34 + y, 8, 1, WHT[2]);
  // the porthole: a dark ring, round glass and one glint
  for (let dy = -5; dy <= 5; dy++) { const hw = [5, 5, 5, 4, 3, 2][Math.abs(dy)], gw = [3, 3, 2, 1, -1, -1][Math.abs(dy)]; for (let dx = -hw; dx <= hw; dx++) {
    const v = dx + dy;
    a.put(17 + dx, 26 + y + dy, Math.abs(dx) <= gw ? (v >= 3 ? PT[2] : PT[1]) : v < -4 ? IRON[0] : v > 3 ? IRON[2] : IRON[1]);
  } }
  a.put(15, 25 + y, HLT); a.put(16, 24 + y, HLT);
  a.rect(16, 38 + y, 3, 4, RED[1]); a.rect(16, 38 + y, 1, 4, RED[0]);                       // the fin that faces us
  a.rect(12, 42 + y, 11, 2, IRON[1]); a.rect(12, 42 + y, 11, 1, IRON[0]); a.rect(19, 42 + y, 4, 2, IRON[2]);
  flame(a, 17, 44 + y, ph, 'big', -1);
  a.outline(INK); floor(a, 60, 10 + up * 2, 24 - up * 2);
  return a.px;
}

function car(t) {
  const a = new Art(54, 32), f = Math.floor(t * ART_FPS), up = (f >> 2) % 4 === 0 ? 1 : 0, y = -up, sp = (f >> 1) % 4, ph = (f >> 2) % 3, C = T('#a6f0c8', '#3ac88a', '#1c7a56');
  poly(a, [[17, 15 + y], [21, 6 + y], [37, 6 + y], [42, 15 + y]], C[1]); a.rect(21, 6 + y, 16, 1, C[0]);
  poly(a, [[20, 14 + y], [22, 8 + y], [28, 8 + y], [28, 14 + y]], GLASS[1]); poly(a, [[31, 8 + y], [36, 8 + y], [39, 14 + y], [31, 14 + y]], GLASS[1]);
  a.line(23, 12 + y, 25, 9 + y, GLASS[0]); a.line(32, 12 + y, 34, 9 + y, GLASS[0]); a.rect(31, 13 + y, 8, 1, GLASS[2]); a.rect(21, 13 + y, 7, 1, GLASS[2]);
  a.rect(8, 15 + y, 42, 9, C[1]); a.rect(8, 15 + y, 42, 1, C[0]); a.rect(8, 22 + y, 42, 2, C[2]); cut(a, [8, 15 + y], [49, 15 + y]);
  a.rect(29, 16 + y, 1, 6, C[2]); a.rect(31, 17 + y, 2, 1, C[2]); a.rect(12, 18 + y, 8, 1, C[0]);
  a.rect(49, 17 + y, 1, 3, HLT); a.rect(8, 17 + y, 1, 3, RED[1]); a.rect(48, 21 + y, 4, 2, STEEL[1]); a.rect(6, 21 + y, 4, 2, STEEL[1]); a.rect(48, 21 + y, 4, 1, STEEL[0]);
  for (const cx of [17, 41]) { orb(a, cx, 21, 5, [DARK, DARK, DARK], (px, py) => py <= 23 + y); orb(a, cx, 24, 4, TYRE); a.rect(cx - 1, 23, 3, 3, STEEL[1]); a.put(cx + [-1, 1, 1, -1][sp], 24 + [-1, -1, 1, 1][sp], STEEL[0]); a.put(cx, 24, STEEL[2]); }
  a.outline(INK); floor(a, 29, 8, 50);
  for (let i = 0; i < 2; i++) a.rect(4 - i * 2 - ph, 20 - i * 2 - ph, 2, 2, hex(i ? '#9a9ec8' : '#e6e8ff'));   // puffs from the exhaust
  return a.px;
}

function pickup(t) {
  const a = new Art(68, 34), f = Math.floor(t * ART_FPS), up = (f >> 2) % 4 === 0 ? 1 : 0, y = -2 - up, cb = (f >> 2) % 4 === 1 ? 1 : 0, sp = (f >> 1) % 4, B = T('#a4d4ff', '#3a78d8', '#1f428c');
  box3(a, 8, 6 + y - cb, 9, 9, BROWN, 2, 1); a.rect(12, 7 + y - cb, 1, 7, BROWN[2]); box3(a, 19, 8 + y - cb, 9, 7, GOLD, 2, 1); a.rect(19, 11 + y - cb, 9, 1, GOLD[2]); a.rect(23, 8 + y - cb, 1, 7, BROWN[2]);   // a crate and a hay bale in the back
  a.rect(4, 14 + y, 28, 4, B[1]); a.rect(4, 14 + y, 28, 1, B[0]);
  poly(a, [[31, 17 + y], [31, 5 + y], [45, 5 + y], [51, 14 + y], [51, 17 + y]], B[1]); a.rect(31, 5 + y, 15, 1, B[0]); a.rect(31, 6 + y, 1, 11, B[0]);
  poly(a, [[34, 7 + y], [44, 7 + y], [48, 13 + y], [34, 13 + y]], GLASS[1]); a.line(36, 11 + y, 39, 8 + y, GLASS[0]); a.rect(34, 13 + y, 15, 1, GLASS[2]);
  a.rect(51, 14 + y, 11, 4, B[1]); a.rect(51, 14 + y, 11, 1, B[0]);
  a.rect(4, 17 + y, 58, 11, B[1]); a.rect(4, 26 + y, 58, 2, B[2]); a.rect(59, 15 + y, 3, 13, B[2]);
  a.rect(32, 15 + y, 1, 11, B[2]); a.rect(48, 15 + y, 1, 11, B[2]); a.rect(35, 19 + y, 3, 1, B[2]); a.rect(7, 20 + y, 22, 1, B[0]); a.rect(6, 17 + y, 24, 1, B[2]);
  a.rect(61, 17 + y, 1, 3, HLT); a.rect(4, 18 + y, 1, 3, RED[1]); a.rect(60, 24 + y, 4, 2, STEEL[1]); a.rect(60, 24 + y, 4, 1, STEEL[0]); a.rect(2, 24 + y, 4, 2, STEEL[1]);
  for (const cx of [16, 50]) { orb(a, cx, 24, 6, [DARK, DARK, DARK], (px, py) => py <= 27 + y); orb(a, cx, 25, 4, TYRE); a.rect(cx - 1, 24, 3, 3, STEEL[1]); a.put(cx + [-1, 1, 1, -1][sp], 25 + [-1, -1, 1, 1][sp], STEEL[0]); a.put(cx, 25, STEEL[2]); }
  a.outline(INK); floor(a, 30, 5, 63);
  return a.px;
}

function sailboat(t) {
  const a = new Art(48, 54), f = Math.floor(t * ART_FPS), y = (f >> 3) % 2, ph = (f >> 2) % 2, ws = (f >> 2) % 4, NAVY = T('#6a9ae0', '#2f55a8', '#1c2f6a');
  a.rect(23, 4 + y, 2, 34, BROWN[1]); a.rect(23, 4 + y, 1, 34, BROWN[0]);
  poly(a, [[26, 8 + y], [26, 34 + y], [43, 34 + y]], (x, yy) => (yy >= 33 + y ? PAPER[2] : x - 26 > ((yy - 8 - y) * 17) / 26 - 3 ? PAPER[1] : PAPER[0]));
  a.rect(26, 28 + y, 13, 2, RED[1]); a.rect(36, 28 + y, 3, 2, RED[2]); a.rect(26, 19 + y, 6, 1, PAPER[1]);
  poly(a, [[21, 12 + y], [21, 34 + y], [7, 34 + y]], (x, yy) => (yy >= 33 + y ? PAPER[2] : x < 9 + ((34 + y - yy) * 14) / 22 + 1 ? HLT : PAPER[0]));
  a.rect(15, 24 + y, 6, 1, PAPER[1]);
  a.rect(25, 4 + y, 4, 3, RED[1]); a.rect(29, 4 + y + ph, 3, 3, RED[1]); a.rect(25, 4 + y, 4, 1, RED[0]); a.rect(29, 6 + y + ph, 3, 1, RED[2]);
  poly(a, [[4, 37 + y], [44, 37 + y], [39, 46 + y], [9, 46 + y]], (x, yy) => (yy <= 38 + y ? WHT[0] : yy <= 40 + y ? RED[1] : x > 35 ? NAVY[2] : NAVY[1]));
  a.rect(40, 37 + y, 4, 2, WHT[1]); for (const x of [14, 22, 30]) a.put(x, 42 + y, NAVY[0]);   // portholes
  a.outline(INK);
  // the water it sits in, in place of a shadow
  for (let x = 1; x <= 46; x++) { if ((x + ws * 2) % 8 < 4) a.put(x, 46, hex('#c8ecff')); else a.put(x, 46, hex('#4a8fe0')); a.put(x, 47, hex('#4a8fe0')); if (x > 3 && x < 44) a.put(x, 48, (x + ws * 2 + 4) % 8 < 4 ? hex('#2f55a8') : hex('#4a8fe0')); if (x > 7 && x < 40) a.put(x, 49, hex('#2f55a8')); }
  return a.px;
}

function balloon(t) {
  const a = new Art(38, 60), f = Math.floor(t * ART_FPS), hi = [0, 1, 2, 1][(f >> 3) % 4], y = 2 - hi, burn = f % 24 < 10, CRM = T('#fff6d8', '#f2dca0', '#c0a060');
  for (let j = 2; j <= 36; j++) {
    const hw = Math.round(j <= 17 ? 15 * Math.sqrt(1 - ((j - 17) / 15.5) ** 2) : 15 * Math.cos(((j - 17) / 19) * 1.27));
    for (let x = -hw; x <= hw; x++) { const M = Math.abs(x) <= 3 || Math.abs(x) > 9 ? RED : CRM, v = x / 15 + (j - 17) / 17; a.put(19 + x, j + y, v < -0.65 ? M[0] : v > 0.55 ? M[2] : M[1]); }
  }
  a.rect(12, 9 + y, 2, 3, HLT); a.put(11, 12 + y, HLT);
  a.rect(15, 37 + y, 9, 2, RED[2]); a.rect(15, 37 + y, 9, 1, RED[1]);
  a.line(15, 39 + y, 15, 46 + y, BROWN[2]); a.line(23, 39 + y, 23, 46 + y, BROWN[2]);
  if (burn) flame(a, 19, 43 + y, (f >> 1) % 3, 'small'); a.rect(18, 44 + y, 3, 1, IRON[1]);
  box3(a, 14, 46 + y, 11, 7, BROWN, 2, 1); a.rect(14, 46 + y, 11, 1, HLT); a.rect(15, 49 + y, 8, 1, BROWN[2]); a.rect(17, 47 + y, 1, 5, BROWN[2]); a.rect(21, 47 + y, 1, 5, BROWN[2]);
  a.rect(12, 48 + y, 2, 3, PAPER[1]); a.put(12, 50 + y, PAPER[2]);                            // a sandbag
  a.outline(INK); floor(a, 57, 12 + hi, 26 - hi);
  return a.px;
}

function ufo(t) {
  const a = new Art(50, 38), f = Math.floor(t * ART_FPS), y = [0, -1, -2, -1][(f >> 3) % 4] + 2, ch = (f >> 1) % 7, blink = f % 40 > 36, DM = T('#e8fff4', '#8ae8c8', '#3aa890'), AL = T('#b8f07a', '#6cc04a', '#3a8038');
  a.rect(25, 2 + y, 1, 4, STEEL[1]); a.rect(24, 1 + y, 3, 2, (f >> 2) % 2 ? RED[0] : RED[1]);
  ell(a, 25, 23 + y, 13, 4, IRON);
  ell(a, 25, 14 + y, 9, 8, DM, (px, py) => py <= 16 + y);
  ell(a, 25, 15 + y, 4, 4, AL, (px, py) => py <= 16 + y); if (!blink) { a.rect(23, 13 + y, 1, 2, INK); a.rect(26, 13 + y, 1, 2, INK); }   // whoever is flying it
  a.rect(19, 9 + y, 1, 4, HLT); a.put(20, 8 + y, HLT);
  ell(a, 25, 19 + y, 21, 4, STEEL); a.rect(8, 17 + y, 34, 1, STEEL[0]); a.rect(16, 16 + y, 18, 1, STEEL[2]);
  for (let i = 0; i < 7; i++) { const x = 7 + i * 6, on = i === ch; a.rect(x, 19 + y, 2, 2, on ? HLT : GOLD[2]); if (on) a.put(x, 19 + y, hex('#ffffff')); }   // lights chase round the rim
  a.rect(22, 26 + y, 7, 1, IRON[2]);
  a.outline(INK); floor(a, 35, 12 - (y - 2), 38 + (y - 2));
  return a.px;
}

function mineCart(t) {
  const a = new Art(48, 38), f = Math.floor(t * ART_FPS), y = (f >> 1) % 6 === 0 ? -1 : 0, sp = (f >> 1) % 4, tw = (f >> 2) % 4;
  for (let x = 8; x <= 38; x++) { const top = 12 - Math.round(5 * Math.sin(((x - 8) / 30) * Math.PI)) + y; a.rect(x, top, 1, 14 + y - top, GOLD[1]); a.put(x, top, GOLD[0]); }   // the ore, heaped
  for (const [x, yy, w] of [[12, 11, 2], [18, 9, 3], [27, 10, 2], [33, 12, 2], [22, 12, 3]]) a.rect(x, yy + y, w, 1, GOLD[2]);
  a.rect(15, 9 + y, 2, 2, hex('#6fe0f4')); a.put(15, 9 + y, hex('#ffffff')); a.rect(29, 8 + y, 2, 2, RED[1]); a.put(29, 8 + y, RED[0]);
  poly(a, [[6, 14 + y], [41, 14 + y], [37, 27 + y], [10, 27 + y]], (x, yy) => (yy >= 26 + y ? IRON[2] : x > 33 ? IRON[2] : x < 10 ? IRON[0] : IRON[1]));
  a.rect(5, 13 + y, 38, 2, STEEL[1]); a.rect(5, 13 + y, 38, 1, STEEL[0]); a.rect(39, 14 + y, 4, 1, STEEL[2]);
  a.rect(18, 15 + y, 1, 11, IRON[2]); a.rect(29, 15 + y, 1, 11, IRON[2]);
  for (const [x, yy] of [[12, 17], [23, 17], [12, 23], [23, 23]]) a.put(x, yy + y, STEEL[0]);      // rivets
  a.rect(12, 27 + y, 24, 1, IRON[2]);
  for (const cx of [15, 33]) { orb(a, cx, 29, 3, STEEL); a.put(cx, 29, IRON[2]); a.put(cx + [-1, 1, 1, -1][sp], 29 + [-1, -1, 1, 1][sp], IRON[2]); }
  a.rect(2, 33, 44, 1, STEEL[1]); a.rect(2, 34, 44, 1, STEEL[2]); for (const x of [5, 16, 27, 38]) { a.rect(x, 35, 5, 2, BROWN[1]); a.rect(x, 36, 5, 1, BROWN[2]); }   // a length of track
  a.outline(INK);
  const [sx, sy] = [[16, 6], [30, 5], [23, 4], [36, 8]][tw]; star(a, sx, sy + y, HLT, GOLD[0]);
  return a.px;
}

export const PIECES = [
  { id: 'ob-heart-container', name: 'Heart container', kind: 'objects', w: 34, h: 34, draw: heart },
  { id: 'ob-gem', name: 'Gem', kind: 'objects', w: 32, h: 36, draw: gem },
  { id: 'ob-star-pickup', name: 'Star pickup', kind: 'objects', w: 32, h: 34, draw: starPickup },
  { id: 'ob-crown', name: 'Crown', kind: 'objects', w: 36, h: 30, draw: crown },
  { id: 'ob-bow', name: 'Bow and arrow', kind: 'objects', w: 46, h: 46, draw: bow },
  { id: 'ob-magic-staff', name: 'Magic staff', kind: 'objects', w: 30, h: 54, draw: staff },
  { id: 'ob-axe', name: 'Axe', kind: 'objects', w: 34, h: 46, draw: axe },
  { id: 'ob-war-hammer', name: 'War hammer', kind: 'objects', w: 38, h: 46, draw: hammer },
  { id: 'ob-lantern', name: 'Lantern', kind: 'objects', w: 28, h: 42, draw: lantern },
  { id: 'ob-torch', name: 'Torch', kind: 'objects', w: 26, h: 48, draw: torch },
  { id: 'ob-scroll', name: 'Scroll', kind: 'objects', w: 38, h: 44, at: 2, draw: scroll },
  { id: 'ob-spell-book', name: 'Spell book', kind: 'objects', w: 44, h: 36, draw: book },
  { id: 'ob-mushroom', name: 'Mushroom power-up', kind: 'objects', w: 32, h: 34, draw: mushroom },
  { id: 'ob-crate', name: 'Wooden crate', kind: 'objects', w: 38, h: 38, draw: crate },
  { id: 'ob-barrel', name: 'Barrel', kind: 'objects', w: 38, h: 40, draw: barrel },
  { id: 'ob-signpost', name: 'Signpost', kind: 'objects', w: 40, h: 46, draw: signpost },
  { id: 'ob-oak-tree', name: 'Oak tree', kind: 'objects', w: 50, h: 56, draw: oak },
  { id: 'ob-pine-tree', name: 'Pine tree', kind: 'objects', w: 38, h: 56, draw: pine },
  { id: 'ob-palm-tree', name: 'Palm tree', kind: 'objects', w: 52, h: 56, draw: palm },
  { id: 'ob-berry-bush', name: 'Berry bush', kind: 'objects', w: 44, h: 32, draw: bush },
  { id: 'ob-mossy-rock', name: 'Mossy rock', kind: 'objects', w: 44, h: 32, draw: rock },
  { id: 'ob-flower', name: 'Flower in grass', kind: 'objects', w: 32, h: 40, draw: flower },
  { id: 'ob-cactus', name: 'Cactus', kind: 'objects', w: 36, h: 46, at: 2, draw: cactus },
  { id: 'ob-stump-axe', name: 'Stump with axe', kind: 'objects', w: 48, h: 40, draw: stump },
  { id: 'ob-fence', name: 'Wooden fence', kind: 'objects', w: 48, h: 38, draw: fence },
  { id: 'ob-stone-well', name: 'Stone well', kind: 'objects', w: 44, h: 50, draw: well },
  { id: 'ob-street-lamp', name: 'Street lamp', kind: 'objects', w: 30, h: 58, at: 2, draw: streetLamp },
  { id: 'ob-park-bench', name: 'Park bench', kind: 'objects', w: 52, h: 34, draw: bench },
  { id: 'ob-cottage', name: 'Cottage', kind: 'objects', w: 56, h: 62, draw: cottage },
  { id: 'ob-shop', name: 'Shop with awning', kind: 'objects', w: 54, h: 54, draw: shop },
  { id: 'ob-windmill', name: 'Windmill', kind: 'objects', w: 58, h: 76, draw: windmill },
  { id: 'ob-lighthouse', name: 'Lighthouse', kind: 'objects', w: 64, h: 64, draw: lighthouse },
  { id: 'ob-castle-tower', name: 'Castle tower', kind: 'objects', w: 44, h: 64, draw: castleTower },
  { id: 'ob-tent', name: 'Tent', kind: 'objects', w: 52, h: 42, draw: tent },
  { id: 'ob-watchtower', name: 'Watchtower', kind: 'objects', w: 50, h: 68, draw: watchtower },
  { id: 'ob-barn', name: 'Barn', kind: 'objects', w: 58, h: 58, draw: barn },
  { id: 'ob-rocket', name: 'Rocket', kind: 'objects', w: 34, h: 64, draw: rocket },
  { id: 'ob-small-car', name: 'Small car', kind: 'objects', w: 54, h: 32, draw: car },
  { id: 'ob-pickup-truck', name: 'Pickup truck', kind: 'objects', w: 68, h: 34, draw: pickup },
  { id: 'ob-sailboat', name: 'Sailboat', kind: 'objects', w: 48, h: 54, draw: sailboat },
  { id: 'ob-hot-air-balloon', name: 'Hot air balloon', kind: 'objects', w: 38, h: 60, draw: balloon },
  { id: 'ob-ufo', name: 'UFO', kind: 'objects', w: 50, h: 38, draw: ufo },
  { id: 'ob-mine-cart', name: 'Mine cart', kind: 'objects', w: 48, h: 38, draw: mineCart },
];

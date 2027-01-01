// Backdrops, set A: twenty interiors and ten plain studio stages, 240 by 135, in the house style.
// Every room has three depths (a wall or sky, the furniture, a dark foreground edge), one focal
// area, and a few small things moving in held frames. Every loop repeats after 48 frames (4 s).
import { Art, hex, hash, ART_FPS, HLT } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const F = (t) => Math.floor(t * ART_FPS);
const WHITE = hex('#ffffff');

// ---------- small shapes ----------
// a checker of one colour over what is there (the one dither a room may have)
const dz = (a, x, y, w, h, c, ph = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + y + j + ph) & 1) a.put(x + i, y + j, c); };
// a four-sided shape with flat top and bottom edges
const quad = (a, y0, l0, r0, y1, l1, r1, c, dither) => {
  for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0), l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k); for (let x = l; x <= r; x++) if (!dither || ((x + y) & 1)) a.put(x, y, c); }
};
const disc = (a, cx, cy, rx, ry, c, dither) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1 && (!dither || ((cx + x + cy + y) & 1))) a.put(cx + x, cy + y, c); };
// a box: light top line, dark right side and bottom
const box = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };

// ---------- the room shell ----------
// wall and floor are [light, mid, dark]. Options: ceil (height of the dark strip), base (skirting
// colours), planks (0 for none), fy (where the floor starts).
function shell(a, wall, fl, fy = 96, o = {}) {
  a.rect(0, 0, W, fy, wall[1]);
  if (o.ceil !== 0) a.rect(0, 0, W, o.ceil || 4, wall[2]);
  a.rect(0, fy, W, H - fy, fl[1]); a.rect(0, fy, W, 1, fl[2]);
  if (o.base) { a.rect(0, fy - 4, W, 4, o.base[1]); a.rect(0, fy - 4, W, 1, o.base[0]); }
  if (o.planks !== 0) {
    for (const d of [7, 17, 30]) a.rect(0, fy + d, W, 1, fl[2]);
    for (const [x, d, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8]]) a.rect(x, fy + d, 1, n, fl[2]);
  }
}
// a checkered floor of two colours, squares growing toward the viewer
function tiles(a, fy, c1, c2, size = 12) {
  let y = fy, row = 0, h = 5;
  while (y < H) { for (let x = -size; x < W + size; x += size) a.rect(x + (row & 1 ? size / 2 : 0), y, size / 2 + (row & 1 ? 0 : 0), h, ((Math.floor(x / size) + row) & 1) ? c1 : c2); y += h; h += 3; row++; }
}

// ---------- windows and what is outside ----------
// fc = frame [light, mid, dark]; draw(s, w, h) paints the view on its own small canvas
function win(a, x, y, w, h, fc, draw, o = {}) {
  const [l, m, d] = fc;
  if (o.shadow) a.rect(x + 3, y + 3, w, h + 3, o.shadow);
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x, y, 1, h, l); a.rect(x + w - 1, y + 1, 1, h - 1, d);
  const s = new Art(w - 4, h - 4); s.rect(0, 0, w - 4, h - 4, d); draw(s, w - 4, h - 4); a.stamp(s, x + 2, y + 2);
  const cols = o.cols || 2, rows = o.rows || 1;
  for (let i = 1; i < cols; i++) a.rect(x + Math.round(w * i / cols) - 1, y + 2, 2, h - 4, m);
  for (let j = 1; j < rows; j++) a.rect(x + 2, y + Math.round(h * j / rows) - 1, w - 4, 2, m);
  if (o.sill !== 0) { a.rect(x - 2, y + h, w + 4, 2, l); a.rect(x - 2, y + h + 2, w + 4, 1, d); }
}
// flat bands of sky from a list of [colour, share of the height]
function bands(s, w, h, list) { let y = 0; list.forEach(([c, k], i) => { const n = i === list.length - 1 ? h - y : Math.round(h * k); s.rect(0, y, w, n, c); y += n; }); }
function stars(s, w, h, f, n, c, seed = 1) { for (let i = 0; i < n; i++) if (((f >> 3) + i * 5) % 6) s.put(Math.floor(hash(i, seed) * w), Math.floor(hash(i, seed + 4) * h), c); }
// a row of towers with lit windows; a few windows switch on and off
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
// rain in held frames: slanted streaks that fall 4 pixels every other frame and wrap every 96
function rain(s, w, h, f, c, n = 14, seed = 5) {
  const st = (f >> 1) % 24;
  for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, seed) * (w + 8)), y0 = Math.floor(hash(i, seed + 2) * 24) * 4; for (let k = 0; k * 96 - 96 < h; k++) { const y = ((y0 + st * 4) % 96) + k * 96 - 96; s.put(x, y, c); s.put(x, y + 1, c); s.put(x - 1, y + 2, c); } }
}
function cloud(s, x, y, w, c, c2) { s.rect(x, y, w, 3, c); s.rect(x + 2, y - 2, w - 6, 2, c); s.rect(x + 5, y - 3, Math.max(2, w - 14), 1, c); if (c2) s.rect(x + 1, y + 2, w - 2, 1, c2); }

// ---------- furniture ----------
// a row of book spines standing on y + h; dk is the gap colour between them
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
// a case of shelves with books on every shelf
function bookcase(a, x, y, w, h, fc, rows, bcols, seed = 1, fill = 1) {
  box(a, x, y, w, h, fc, 2, 2); const ih = Math.floor((h - 4) / rows);
  for (let r = 0; r < rows; r++) { const sy = y + 2 + r * ih; a.rect(x + 2, sy, w - 5, ih - 2, fc[2]); a.rect(x + 2, sy, w - 5, 1, INKISH); if (hash(r, seed) < fill) books(a, x + 3, sy + 2, w - 7, ih - 4, bcols, fc[2], seed + r * 13); }
}
const INKISH = hex('#1a1226');
// a screen on a stand; scr(x, y, w, h) paints the picture
function monitor(a, x, y, w, h, [l, m, d], scr, stand = 1) {
  if (stand) { a.rect(x + (w >> 1) - 2, y + h, 4, 3, d); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 2, m); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 1, l); }
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x + w - 1, y + 1, 1, h - 1, d); a.rect(x, y + h - 1, w, 1, d);
  scr(x + 2, y + 2, w - 4, h - 4);
}
// lines of code that arrive one by one, with a blinking cursor
function code(a, x, y, w, h, f, bg, cols, seed = 1) {
  a.rect(x, y, w, h, bg);
  const n = Math.floor((h - 2) / 2), shown = Math.min(n, Math.floor((f % 48) * (n + 2) / 44));
  let cx = x + 1, cy = y + 1;
  for (let i = 0; i < shown; i++) { const ind = Math.floor(hash(i, seed) * 3) * 2, len = 3 + Math.floor(hash(i, seed + 2) * (w - 8 - ind)); a.rect(x + 1 + ind, y + 1 + i * 2, len, 1, cols[i % cols.length]); if (len > 6) a.rect(x + 1 + ind, y + 1 + i * 2, 2, 1, cols[(i + 1) % cols.length]); cx = x + 2 + ind + len; cy = y + 1 + i * 2; }
  if (f % 8 < 4) a.rect(Math.min(cx, x + w - 2), cy, 1, 1, WHITE);
}
// a table: a top slab on two legs
function table(a, x, y, w, h, [l, m, d], legW = 3, inset = 3) {
  a.rect(x + inset, y + 3, legW, h - 3, m); a.rect(x + inset + legW - 1, y + 3, 1, h - 3, d);
  a.rect(x + w - inset - legW, y + 3, legW, h - 3, m); a.rect(x + w - inset - 1, y + 3, 1, h - 3, d);
  a.rect(x, y, w, 3, m); a.rect(x, y, w, 1, l); a.rect(x, y + 3, w, 1, d);
}
// a potted plant standing on y. kind: 0 bushy, 1 tall blades, 2 cactus, 3 drooping
function plant(a, x, y, kind, pot, [l, m, d]) {
  if (kind === 0) { disc(a, x + 4, y - 14, 6, 5, m); disc(a, x + 1, y - 11, 4, 3, m); disc(a, x + 8, y - 11, 4, 3, d); disc(a, x + 3, y - 16, 3, 2, l); a.rect(x + 4, y - 9, 1, 3, d); }
  if (kind === 1) for (const [dx, hh, c] of [[1, 15, m], [3, 20, l], [5, 17, m], [7, 12, d]]) { a.rect(x + dx, y - 6 - hh, 2, hh, c); a.put(x + dx, y - 7 - hh, c); }
  if (kind === 2) { a.rect(x + 3, y - 18, 4, 12, m); a.rect(x + 3, y - 18, 1, 12, l); a.rect(x + 6, y - 17, 1, 11, d); a.rect(x + 4, y - 19, 2, 1, m); a.rect(x, y - 13, 2, 4, m); a.rect(x, y - 10, 3, 2, m); a.rect(x + 8, y - 15, 2, 5, d); a.rect(x + 7, y - 11, 2, 2, d); }
  if (kind === 3) for (const [dx, dy, ex, ey, c] of [[4, -8, -3, -14, m], [4, -8, 0, -18, l], [5, -8, 6, -19, m], [5, -8, 11, -15, d], [4, -8, -4, -8, d], [5, -8, 12, -9, d]]) { a.line(x + dx, y + dy, x + ex, y + ey, c); a.line(x + dx + 1, y + dy, x + ex + 1, y + ey, c); }
  box(a, x, y - 7, 9, 7, pot, 2, 1); a.rect(x - 1, y - 8, 11, 2, pot[0]); a.rect(x + 8, y - 8, 2, 2, pot[1]);
}
// a picture on the wall. kind: 0 a sun over hills, 1 a big shape, 2 stripes
function poster(a, x, y, w, h, [bg, c1, c2], kind = 0, sh) {
  if (sh) a.rect(x + 2, y + 2, w, h, sh);
  a.rect(x, y, w, h, bg);
  if (kind === 0) { disc(a, x + (w >> 1), y + (h >> 1) - 1, 3, 3, c1); quad(a, y + h - 6, x + 1, x + 1, y + h - 2, x + 1, x + w - 2, c2); a.rect(x + 1, y + h - 2, w - 2, 1, c2); }
  if (kind === 1) { quad(a, y + 3, x + (w >> 1), x + (w >> 1), y + h - 4, x + 3, x + w - 4, c1); a.rect(x + 3, y + h - 3, w - 6, 1, c2); }
  if (kind === 2) for (let i = 0; i < 3; i++) a.rect(x + 2, y + 3 + i * Math.floor((h - 4) / 3), w - 4 - i * 3, 2, i & 1 ? c2 : c1);
}
// a round clock whose second hand ticks round eight places
function clock(a, cx, cy, r, f, [rim, face, hand, tick], sh) {
  if (sh) disc(a, cx + 2, cy + 2, r, r, sh);
  disc(a, cx, cy, r, r, rim); disc(a, cx, cy, r - 1, r - 1, face);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) a.put(cx + dx * (r - 2), cy + dy * (r - 2), rim);
  a.line(cx, cy, cx + 2, cy - 1, hand); a.line(cx, cy, cx, cy - r + 3, hand);
  const k = Math.floor(f / 6) % 8, D = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][k], n = r - 3;
  a.line(cx, cy, cx + D[0] * (D[0] && D[1] ? n - 1 : n), cy + D[1] * (D[0] && D[1] ? n - 1 : n), tick);
}
// steam in three held frames
function steam(a, x, y, f, c1, c2, n = 2) { const ph = (f >> 2) % 3; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) a.put(x + i * 3 + ((k + ph + i) % 2), y - k * 2 - ph, k > 1 ? c2 : c1); }
function mug(a, x, y, [l, m, d], f, s1, s2) { a.rect(x, y - 5, 5, 5, m); a.rect(x, y - 5, 5, 1, l); a.rect(x + 4, y - 4, 1, 4, d); a.rect(x + 5, y - 4, 1, 1, m); a.put(x + 6, y - 3, m); a.rect(x + 5, y - 2, 1, 1, d); if (s1) steam(a, x + 1, y - 7, f, s1, s2); }
// a string of little lights that take turns being lit
function fairy(a, x0, x1, y, sag, f, cols, wire, off) {
  for (let x = x0; x <= x1; x++) { const u = (x - x0) / (x1 - x0), yy = y + Math.round(sag * 4 * u * (1 - u)); a.put(x, yy, wire); if ((x - x0) % 9 === 4) { const i = Math.floor((x - x0) / 9), on = (i + (f >> 3)) % 3 !== 0; a.rect(x, yy + 1, 2, 2, on ? cols[i % cols.length] : off); } }
}
// a ceiling fan in four held positions
function fan(a, cx, y, f, [l, m, d], len = 15) {
  a.rect(cx - 1, y, 2, 5, d); a.rect(cx - 3, y + 5, 6, 3, m); a.rect(cx - 3, y + 5, 6, 1, l);
  const n = [len, Math.round(len * 0.7), Math.round(len * 0.3), Math.round(len * 0.7)][(f >> 1) % 4];
  a.rect(cx - 3 - n, y + 6, n, 2, m); a.rect(cx + 3, y + 6, n, 2, d); a.rect(cx - 3 - n, y + 6, n, 1, l);
}
// a sleeping cat whose tail flicks now and then
function cat(a, x, y, [l, m, d], f) {
  a.rect(x + 2, y - 6, 13, 6, m); a.rect(x + 3, y - 7, 10, 1, m); a.rect(x + 3, y - 7, 6, 1, l); a.rect(x + 2, y - 1, 13, 1, d);
  a.rect(x, y - 6, 6, 5, m); a.put(x, y - 7, m); a.put(x + 1, y - 8, m); a.put(x + 1, y - 7, m); a.put(x + 4, y - 7, m); a.put(x + 5, y - 8, m); a.put(x + 5, y - 7, m); a.rect(x + 1, y - 4, 2, 1, d); a.rect(x + 4, y - 4, 1, 1, d);
  const k = f % 48 < 8 ? ((f >> 2) % 2 ? 2 : 1) : 0;
  if (k === 0) { a.rect(x + 15, y - 2, 4, 2, m); a.rect(x + 18, y - 3, 1, 1, d); } else if (k === 1) { a.rect(x + 15, y - 3, 2, 2, m); a.rect(x + 16, y - 5, 2, 2, m); a.put(x + 17, y - 6, d); } else { a.rect(x + 15, y - 3, 2, 2, m); a.rect(x + 16, y - 6, 1, 3, m); a.put(x + 15, y - 7, d); }
}
// a dark leafy plant for the foreground corner
function fgLeaves(a, x, y, c, flip = 1) { for (const [dx, dy, r] of [[2, -26, 9], [16, -14, 8], [-6, -10, 7], [26, 0, 7], [8, 2, 8]]) { disc(a, x + flip * dx, y + dy, r, Math.round(r * 0.6), c); a.line(x + flip * dx, y + dy, x + flip * 6, y + 18, c); a.line(x + flip * dx + 1, y + dy, x + flip * 6 + 1, y + 18, c); } }
// a foreground shape painted on its own layer, then given a lighter rim along its top and left edges
function rimmed(a, rim, draw) {
  const s = new Art(W, H); draw(s); a.stamp(s, 0, 0);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (s.has(x, y) && (!s.has(x, y - 1) || !s.has(x - 1, y))) a.put(x, y, rim);
}
// a curved band from three points (start, pull, end), th pixels tall
function curve(a, [x0, y0], [x1, y1], [x2, y2], th, c) { for (let i = 0; i <= 40; i++) { const k = i / 40, u = 1 - k; a.rect(Math.round(u * u * x0 + 2 * u * k * x1 + k * k * x2), Math.round(u * u * y0 + 2 * u * k * y1 + k * k * y2), 2, th, c); } }

// =====================================================================================
// INTERIORS
// =====================================================================================

// a developer's desk at night: two glowing screens, rain city in the window
function devNight(t) {
  const a = new Art(W, H), f = F(t), WL = C('3d3676 2d2858 211d44'), FL = C('2c2552 201b40 15122b'), FG = hex('#0d0a1c');
  shell(a, WL, FL, 98, { base: C('3d3676 28234e 1a1738') });
  win(a, 14, 14, 56, 48, C('6a64a4 4a4484 2a2650'), (s, w, h) => {
    bands(s, w, h, [[hex('#0f0c2a'), 0.45], [hex('#181445'), 0.3], [hex('#241c5a'), 0.25]]);
    stars(s, w, 18, f, 9, hex('#c9c4ff')); s.rect(38, 5, 5, 5, hex('#f4efc9')); s.rect(39, 4, 3, 7, hex('#f4efc9')); s.rect(40, 5, 3, 3, hex('#0f0c2a'));
    skyline(s, w, h, 24, f, C('0a0820 1a1640 ffd27a 2a2560'));
    rain(s, w, h, f, hex('#5d6bc4'), 9);
  }, { cols: 2, rows: 2, shadow: WL[2] });
  // the screens' glow on the wall: the one dithered thing
  disc(a, 172, 60, 52, 30, WL[0], true); disc(a, 172, 60, 36, 21, WL[0]);
  shelf(a, 190, 20, 42, C('8a5a6a 6a4058 44263c'), WL[2]); books(a, 192, 10, 24, 10, C('e0607a 5fb0e8 f0c060 7ad0a0'), WL[2], 4); plant(a, 220, 20, 2, C('e8a06a c07848 8a5030'), C('8ae0a0 4aa878 2a7058'));
  // desk
  const DK = C('9a6470 70424e 482838'); a.rect(122, 86, 112, 14, WL[2]);
  a.rect(124, 84, 4, 22, DK[2]); a.rect(196, 84, 36, 22, DK[1]); a.rect(230, 84, 2, 22, DK[2]); a.rect(199, 88, 28, 7, DK[2]); a.rect(199, 97, 28, 7, DK[2]); a.rect(211, 91, 4, 1, DK[0]); a.rect(211, 100, 4, 1, DK[0]);
  a.rect(118, 80, 118, 4, DK[1]); a.rect(118, 80, 118, 1, DK[0]); a.rect(118, 84, 118, 1, DK[2]);
  const MC = C('5a5680 38345c 1c1a38');
  monitor(a, 138, 46, 44, 28, MC, (x, y, w, h) => code(a, x, y, w, h, f, hex('#0d1830'), C('62f0c0 7ab8ff ffd27a ff8aa8'), 2));
  monitor(a, 186, 40, 24, 34, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#101c3a')); for (let i = 0; i < 6; i++) a.rect(x + 2, y + 2 + i * 5, [12, 8, 15, 6, 11, 9][i], 2, i === (f >> 3) % 6 ? hex('#ffd27a') : hex('#3f5fa8')); });
  a.rect(146, 77, 28, 3, MC[1]); a.rect(146, 77, 28, 1, MC[0]); for (let x = 148; x < 173; x += 3) a.put(x, 78, MC[2]); a.rect(178, 77, 5, 3, MC[0]);
  mug(a, 126, 80, C('ff9a8a e0607a 9a3050'), f, hex('#9a96d8'), hex('#5d5898'));
  // desk lamp
  a.rect(216, 78, 8, 2, MC[1]); a.line(220, 78, 224, 64, MC[0]); a.line(224, 64, 217, 57, MC[0]); quad(a, 53, 212, 217, 58, 208, 219, hex('#ffd27a')); a.rect(209, 58, 10, 1, HLT);
  // foreground: the chair back and a plant, almost black
  a.rect(150, 96, 34, 39, FG); a.rect(153, 92, 28, 4, FG); a.rect(144, 112, 6, 4, FG); a.rect(184, 112, 6, 4, FG); a.rect(156, 100, 22, 1, hex('#1c1736'));
  fgLeaves(a, 14, 118, FG); a.rect(0, 128, 60, 7, FG);
  return a.px;
}

// a bright home office in the morning
function officeMorning(t) {
  const a = new Art(W, H), f = F(t), WL = C('fff6dc f6e6c0 e0cba0'), FL = C('ecc08a d6a06a b47e4a'), FG = hex('#5a3a30'), SH = hex('#e3cfa4');
  shell(a, WL, FL, 96, { base: C('fffdf4 f0e8d8 d0c4a8'), ceil: 3 });
  quad(a, 97, 58, 128, 134, 96, 186, FL[0]); a.rect(58, 96, 71, 1, FL[1]);   // sunlight across the floor
  const drift = [0, 1, 2, 1][(f / 12 | 0) % 4];
  win(a, 14, 12, 78, 60, C('ffffff f0ebe0 c9bfa8'), (s, w, h) => {
    bands(s, w, h, [[hex('#8fd0f2'), 0.5], [hex('#b5e3f8'), 0.5]]);
    cloud(s, 8 + drift, 12, 22, WHITE, hex('#d8eefa')); cloud(s, 44 - drift, 26, 18, WHITE, hex('#d8eefa'));
    disc(s, 14, h + 4, 20, 14, hex('#7ac870')); disc(s, 52, h + 6, 24, 14, hex('#5aae60')); const sw = (f >> 3) % 2;
    s.rect(60, h - 22, 2, 14, hex('#8a6a4a')); disc(s, 61 + sw, h - 24, 5, 5, hex('#3f9050')); disc(s, 59 + sw, h - 26, 2, 2, hex('#7ac870'));
  }, { cols: 2, rows: 2, shadow: SH });
  // shelf, clock
  shelf(a, 150, 30, 50, C('ffffff eadfca c2b498'), SH); books(a, 152, 19, 26, 11, C('ff8a6a 5ab8e8 ffd05a 6acc9a f4a0c0'), hex('#c2b498'), 7); plant(a, 186, 30, 3, C('ffb08a e8805a b05a3a'), C('8ae07a 58b860 3a8a50'));
  clock(a, 218, 24, 8, f, [hex('#5a4a5a'), WHITE, hex('#5a4a5a'), hex('#ff5a4a')], SH);
  // desk with a laptop
  const DK = C('ffffff eee6d6 c8bba0'); a.rect(140, 84, 96, 14, SH);
  quad(a, 80, 142, 145, 100, 138, 141, hex('#c8935c')); quad(a, 80, 226, 229, 100, 230, 233, hex('#a87442')); quad(a, 80, 156, 159, 100, 160, 163, hex('#a87442')); quad(a, 80, 212, 215, 100, 208, 211, hex('#c8935c'));
  a.rect(134, 76, 102, 4, DK[1]); a.rect(134, 76, 102, 1, DK[0]); a.rect(134, 80, 102, 1, DK[2]);
  const LP = C('d8dce8 aab0c4 787e98');
  a.rect(166, 52, 34, 22, LP[1]); a.rect(166, 52, 34, 1, LP[0]); a.rect(199, 53, 1, 21, LP[2]); a.rect(168, 54, 30, 18, hex('#f4f8ff'));
  for (let i = 0; i < 6; i++) { const hh = [6, 10, 7, 13, 9, 12][(i + ((f / 12 | 0) % 4 < 2 ? 0 : 3)) % 6]; a.rect(171 + i * 4, 70 - hh, 3, hh, i & 1 ? hex('#5ab8e8') : hex('#ff8a6a')); }
  a.rect(162, 74, 42, 2, LP[0]); a.rect(162, 75, 42, 1, LP[2]);
  mug(a, 146, 76, C('8ad8e8 4aa8c8 2a7898'), f, WHITE, hex('#f0e8d8'));
  plant(a, 214, 76, 0, C('ffffff e6e0d4 b8ae98'), C('a0e870 60b858 3a8a50'));
  // foreground: a chair and a leafy plant, dark brown
  a.rect(172, 98, 30, 37, FG); a.rect(175, 95, 24, 3, FG); a.rect(177, 103, 20, 1, hex('#75503e')); a.rect(177, 107, 20, 1, hex('#75503e'));
  fgLeaves(a, 12, 116, FG); a.rect(0, 126, 34, 9, FG); a.rect(0, 126, 34, 1, hex('#75503e'));
  return a.px;
}

// a cosy bedroom with a console under the television
function bedroom(t) {
  const a = new Art(W, H), f = F(t), WL = C('a4699c 87508a 683a72'), FL = C('7a4a64 5e3650 44243c'), FG = hex('#25122c');
  shell(a, WL, FL, 98, { base: C('c48ab0 a06a94 683a72') });
  win(a, 18, 20, 40, 34, C('f0c8d8 d09ab8 8a5a88'), (s, w, h) => { bands(s, w, h, [[hex('#5a3a8a'), 0.3], [hex('#c0508a'), 0.25], [hex('#ff8a6a'), 0.25], [hex('#ffd07a'), 0.2]]); s.rect(22, 18, 8, 8, hex('#fff0b0')); s.rect(0, h - 5, w, 5, hex('#3a2050')); s.rect(6, h - 9, 7, 4, hex('#3a2050')); s.rect(26, h - 7, 10, 2, hex('#3a2050')); }, { cols: 2, shadow: WL[2] });
  fairy(a, 0, 239, 7, 7, f, C('ffe27a ff8ab0 8ae8ff'), hex('#44243c'), WL[2]);
  poster(a, 214, 28, 18, 24, C('2a2050 ffd27a 6ad0ff'), 1, WL[2]);
  // bed
  const BD = C('d8a070 b07848 7a4c30'), BL = C('7ad8d0 48a8a8 2a7880');
  a.rect(8, 92, 96, 14, FL[2]);
  a.rect(4, 58, 6, 44, BD[1]); a.rect(4, 58, 6, 1, BD[0]); a.rect(9, 59, 1, 43, BD[2]);
  a.rect(10, 78, 90, 8, hex('#fff4e8')); a.rect(10, 86, 90, 10, BD[1]); a.rect(10, 95, 90, 1, BD[2]); a.rect(98, 74, 4, 28, BD[1]); a.rect(101, 75, 1, 27, BD[2]); a.rect(98, 74, 4, 1, BD[0]);
  a.rect(12, 71, 20, 8, hex('#fff4e8')); a.rect(12, 78, 20, 1, hex('#d8c0c8')); a.rect(31, 72, 1, 7, hex('#d8c0c8'));
  a.rect(36, 75, 62, 14, BL[1]); a.rect(36, 75, 62, 2, BL[0]); a.rect(36, 87, 62, 2, BL[2]); a.rect(36, 75, 3, 14, BL[0]); for (const x of [54, 72, 88]) a.rect(x, 79, 1, 8, BL[2]);
  // television on a low stand, playing a bat-and-ball game
  const ST = C('c89060 a06c40 6e4628'); a.rect(144, 92, 80, 12, FL[2]);
  box(a, 140, 84, 80, 14, ST, 2, 2); a.rect(144, 88, 34, 7, ST[2]); a.rect(182, 88, 34, 7, ST[2]);
  a.rect(148, 90, 18, 4, hex('#e8e4f4')); a.rect(148, 93, 18, 1, hex('#a8a0c0')); a.put(163, 91, f % 24 < 18 ? hex('#7aff9a') : hex('#3a7a50'));
  monitor(a, 150, 44, 58, 36, C('4a4468 2c2848 18152c'), (x, y, w, h) => {
    a.rect(x, y, w, h, hex('#10183a')); const st = (f >> 1) % 12, p = [[8, 26], [14, 20], [20, 14], [26, 8], [32, 14], [38, 20], [44, 26], [38, 20], [32, 14], [26, 8], [20, 14], [14, 20]][st];
    for (let i = 0; i < 8; i++) a.rect(x + 3 + i * 6, y + 3, 5, 2, C('ff7ab6 ffd36a 7ad7ff 9dff8a')[i % 4]);
    a.rect(x + p[0], y + p[1], 2, 2, WHITE); a.rect(x + Math.max(2, Math.min(w - 12, p[0] - 4)), y + h - 3, 10, 1, hex('#7ad7ff'));
  }, 1);
  // rug, controller and its cable
  a.rect(108, 108, 86, 14, hex('#e07a90')); a.rect(108, 108, 86, 1, hex('#ffa8b8')); a.rect(112, 111, 78, 1, hex('#ffd07a')); a.rect(112, 118, 78, 1, hex('#ffd07a')); a.rect(108, 121, 86, 1, hex('#a84a68'));
  a.rect(160, 112, 10, 4, hex('#e8e4f4')); a.rect(160, 115, 10, 1, hex('#a8a0c0')); a.put(162, 113, hex('#ff5a7a')); a.put(167, 113, hex('#5ab8ff')); a.line(165, 111, 158, 98, hex('#44243c'));
  // foreground: the back of a gaming chair, and the end of a shelf
  rimmed(a, hex('#8e549c'), (s) => {
    s.rect(53, 88, 20, 1, FG); s.rect(51, 89, 24, 2, FG); s.rect(50, 91, 26, 10, FG); s.rect(52, 101, 22, 1, FG); s.rect(56, 102, 14, 3, FG);   // headrest and neck
    s.rect(48, 105, 30, 1, FG); s.rect(45, 106, 36, 1, FG); quad(s, 107, 43, 82, 113, 41, 84, FG); quad(s, 114, 41, 84, 134, 46, 79, FG);          // winged back
    for (const x of [28, 86]) { s.rect(x, 119, 12, 3, FG); s.rect(x + 4, 122, 3, 13, FG); }                                                         // armrests
  });
  a.rect(56, 110, 2, 25, hex('#4a2654')); a.rect(68, 110, 2, 25, hex('#4a2654')); a.rect(57, 94, 12, 1, hex('#4a2654'));
  a.rect(226, 70, 14, 65, FG); a.rect(220, 104, 6, 31, FG);
  return a.px;
}

// a messy student dorm: loft bed, laundry, pizza box
function dorm(t) {
  const a = new Art(W, H), f = F(t), WL = C('c4e6cc a2d2b2 7cb494'), FL = C('9a8cc0 8072ac 64568e'), FG = hex('#1e2c3a'), SH = hex('#86bc9c');
  shell(a, WL, FL, 98, { base: C('e8f4e0 c8dcc0 7cb494'), planks: 0 });
  // window with a half-open blind, one slat hanging crooked
  win(a, 14, 16, 40, 40, C('ffffff e4eadc aab8a0'), (s, w, h) => { bands(s, w, h, [[hex('#8acdf0'), 0.6], [hex('#b8e4f6'), 0.4]]); cloud(s, 18 + [0, 1][(f / 24 | 0) % 2], 28, 14, WHITE); for (let i = 0; i < 4; i++) { s.rect(0, i * 4, w, 3, hex('#f4f0dc')); s.rect(0, i * 4 + 2, w, 1, hex('#c8c0a0')); } s.line(0, 16, w, 19, hex('#f4f0dc')); s.line(0, 17, w, 20, hex('#c8c0a0')); }, { shadow: SH, cols: 1 });
  // posters, one crooked, one with a loose corner
  poster(a, 66, 22, 20, 26, C('ff8a6a ffe08a c0503a'), 0, SH); poster(a, 92, 30, 16, 14, C('5a6ad0 ffe08a a0b0ff'), 2, SH);
  quad(a, 52, 112, 129, 70, 110, 127, SH); quad(a, 50, 110, 127, 68, 108, 125, hex('#ffe08a')); disc(a, 118, 59, 4, 4, hex('#e0607a')); a.put(126, 51, SH); a.put(125, 51, hex('#fff6c0'));
  // loft bed with a desk under it
  const WD = C('f0c890 d0a068 a07040'), BL = C('ff9ab0 e0607a a83a58');
  a.rect(142, 44, 94, 58, SH);
  a.rect(138, 24, 4, 78, WD[1]); a.rect(141, 24, 1, 78, WD[2]); a.rect(230, 24, 4, 78, WD[1]); a.rect(233, 24, 1, 78, WD[2]);
  a.rect(138, 40, 96, 6, WD[1]); a.rect(138, 40, 96, 1, WD[0]); a.rect(138, 45, 96, 1, WD[2]); a.rect(142, 34, 88, 6, hex('#fff8ec'));
  a.rect(150, 31, 18, 5, WHITE); a.rect(150, 35, 18, 1, hex('#d0c8c0'));
  a.rect(172, 31, 58, 9, BL[1]); a.rect(172, 31, 58, 1, BL[0]); quad(a, 40, 186, 212, 52, 190, 206, BL[1]); quad(a, 40, 208, 212, 52, 204, 206, BL[2]);   // the blanket slides off
  for (let y = 52; y < 98; y += 9) a.rect(224, y, 6, 2, WD[2]);   // ladder rungs
  a.rect(223, 46, 1, 56, WD[2]);
  table(a, 146, 78, 70, 22, WD, 3, 2);
  a.rect(160, 62, 24, 15, hex('#8088a8')); a.rect(162, 64, 20, 11, f % 16 < 14 ? hex('#d8f0ff') : hex('#b8d8f0')); a.rect(164, 66, 10, 1, hex('#5a6ad0')); a.rect(164, 68, 14, 1, hex('#8088a8')); a.rect(164, 70, 7, 1, hex('#8088a8')); a.rect(156, 77, 32, 1, hex('#c4c8dc'));
  // desk fan
  const st = (f >> 1) % 3; a.rect(198, 75, 8, 3, hex('#5a6ad0')); a.rect(201, 70, 2, 5, hex('#5a6ad0')); disc(a, 202, 65, 6, 6, hex('#5a6ad0')); disc(a, 202, 65, 5, 5, hex('#dce8ff'));
  [[[-4, 0, 4, 0]], [[-3, -3, 3, 3]], [[-3, 3, 3, -3]]][st].forEach(([x0, y0, x1, y1]) => { a.line(202 + x0, 65 + y0, 202 + x1, 65 + y1, hex('#8a9ad8')); }); a.put(202, 65, hex('#3a4aa0'));
  books(a, 146, 70, 10, 8, C('ffd05a 5ab8e8'), WD[2], 3);
  // floor mess: clothes, pizza box, a sock
  disc(a, 40, 100, 18, 7, hex('#e0607a')); disc(a, 32, 97, 8, 4, hex('#ff9ab0')); disc(a, 50, 102, 10, 4, hex('#5a6ad0')); a.rect(22, 105, 38, 2, FL[2]);
  a.rect(84, 104, 26, 5, hex('#f0c890')); a.rect(84, 104, 26, 1, hex('#fff0c8')); a.rect(84, 108, 26, 1, hex('#a07040')); disc(a, 97, 106, 3, 1, hex('#e0607a')); a.rect(88, 110, 26, 1, FL[2]);
  a.rect(122, 112, 8, 3, WHITE); a.rect(128, 109, 3, 4, WHITE); a.rect(122, 112, 2, 3, hex('#e0607a'));
  // foreground: a backpack and a laundry basket
  disc(a, 20, 124, 18, 16, FG); a.rect(2, 124, 37, 11, FG); a.rect(10, 116, 20, 1, hex('#34485a')); a.rect(14, 104, 12, 5, FG); a.rect(17, 106, 6, 2, FL[1]);
  quad(a, 112, 186, 236, 134, 192, 230, FG); disc(a, 204, 110, 12, 5, FG); disc(a, 222, 108, 10, 6, FG); for (let x = 196; x < 228; x += 6) a.rect(x, 118, 2, 12, hex('#34485a'));
  return a.px;
}

// a cabinet for the arcade hall; game picks the little animation on its screen
function cabinet(a, x, y, P, f, game, sh) {
  a.rect(x + 4, y + 6, 30, 52, sh);
  box(a, x, y, 30, 56, P, 3, 2);
  a.rect(x, y, 30, 7, hex('#ffe27a')); a.rect(x, y, 30, 1, HLT); a.rect(x + 27, y + 1, 3, 6, hex('#e0a92e')); for (const [dx, w] of [[4, 5], [11, 3], [16, 7]]) a.rect(x + dx, y + 3, w, 2, P[2]);
  a.rect(x + 3, y + 9, 23, 19, P[2]); a.rect(x + 4, y + 10, 21, 17, hex('#0c1030'));
  const sx = x + 4, sy = y + 10;
  if (game === 0) { const st = (f >> 1) % 8, p = [[3, 12], [6, 9], [9, 6], [12, 9], [15, 12], [12, 9], [9, 6], [6, 9]][st]; for (let i = 0; i < 4; i++) a.rect(sx + 2 + i * 5, sy + 2, 3, 1, C('ff7ab6 ffd36a 7ad7ff 9dff8a')[i]); a.put(sx + p[0], sy + p[1], WHITE); a.rect(sx + Math.max(1, p[0] - 2), sy + 15, 5, 1, hex('#7ad7ff')); }
  if (game === 1) { const o = (f >> 3) % 2; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) a.rect(sx + 2 + i * 4 + o * 2, sy + 2 + r * 3, 2, 2, C('9dff8a ffd36a ff7ab6')[r]); a.rect(sx + 9, sy + 14, 3, 2, WHITE); if ((f >> 2) % 3 === 0) a.rect(sx + 10, sy + 10, 1, 3, hex('#7ad7ff')); }
  if (game === 2) { const o = (f >> 1) % 6; a.rect(sx, sy + 12, 21, 5, hex('#3a4a9a')); for (let i = 0; i < 4; i++) a.rect(sx + ((i * 6 - o + 24) % 21), sy + 13, 2, 1, WHITE); a.rect(sx + 5, sy + 9, 5, 3, hex('#ff5a7a')); a.rect(sx + 6, sy + 8, 3, 1, hex('#ffd36a')); a.rect(sx + 14, sy + 3, 4, 2, hex('#ffd36a')); }
  if (game === 3) { const k = (f >> 2) % 4; for (let i = 0; i < 4; i++) a.rect(sx + 2 + i * 5, sy + 14 - [8, 4, 11, 6][(i + k) % 4], 3, [8, 4, 11, 6][(i + k) % 4], C('7ad7ff 9dff8a ffd36a ff7ab6')[i]); }
  a.rect(x - 1, y + 29, 32, 5, P[0]); a.rect(x - 1, y + 33, 32, 1, P[1]); a.rect(x + 28, y + 29, 3, 5, P[1]);
  a.rect(x + 6, y + 26, 1, 4, hex('#a9b2c8')); a.rect(x + 5, y + 25, 3, 2, hex('#ff4d6d')); a.rect(x + 15, y + 30, 2, 1, hex('#ffe27a')); a.rect(x + 20, y + 30, 2, 1, hex('#5affb0'));
  a.rect(x + 10, y + 39, 8, 10, P[2]); a.rect(x + 13, y + 41, 2, 4, hex('#ffe27a'));
}
// an arcade hall: a row of cabinets under a neon zigzag
function arcadeHall(t) {
  const a = new Art(W, H), f = F(t), WL = C('4a2a78 341c58 22103e'), FG = hex('#0c0618');
  shell(a, WL, C('3a2060 2a1650 1c0e3a'), 100, { planks: 0, ceil: 6 });
  tiles(a, 101, hex('#2a1650'), hex('#3a2066'), 24);
  a.rect(0, 100, W, 1, hex('#1c0e3a'));
  // neon: a zigzag and a ring; the zigzag blinks off for a beat
  const on = f % 48 < 40 || f % 48 >= 44, PK = on ? hex('#ff5ab8') : hex('#6a2a6a'), CY = hex('#5af0ff'), ring = (f >> 3) % 3;
  if (on) dz(a, 16, 12, 76, 20, hex('#5a2a78'));
  for (let i = 0; i < 6; i++) { const x = 20 + i * 12; a.line(x, i & 1 ? 16 : 27, x + 12, i & 1 ? 27 : 16, PK); a.line(x, (i & 1 ? 16 : 27) + 1, x + 12, (i & 1 ? 27 : 16) + 1, PK); }
  for (const [r, c] of [[9, CY], [8, WL[1]], [5, ring === 0 ? CY : hex('#2a7a9a')], [4, WL[1]], [1, ring === 1 ? WHITE : CY]]) disc(a, 214, 22, r, r, c);
  a.rect(0, 40, W, 2, WL[0]); a.rect(0, 42, W, 1, WL[2]);   // a rail along the wall
  const PS = [C('ff8a8a e04a5a 8a2240'), C('7ab0ff 4a6ae0 2a3a9a'), C('ffe08a e8a83a 9a6a1a'), C('8af0b0 3ab87a 1a7050'), C('ff9ae0 d050b0 7a2a7a')];
  PS.forEach((P, i) => cabinet(a, 22 + i * 42, 50, P, f, i % 4, hex('#1c0e3a')));
  // foreground: the side of a near cabinet and a stool
  a.rect(0, 30, 14, 105, FG); a.rect(14, 64, 4, 8, FG); a.rect(0, 30, 14, 2, hex('#241440'));
  a.rect(196, 112, 26, 4, FG); a.rect(207, 116, 4, 19, FG); a.rect(198, 128, 22, 2, FG); a.rect(196, 112, 26, 1, hex('#241440'));
  return a.px;
}

// a game shop: shelves of boxes, a counter, a fan overhead
function gameShop(t) {
  const a = new Art(W, H), f = F(t), WL = C('ffe8b0 f6d48c d8b068'), FG = hex('#4a2c3a'), SH = hex('#dcb870');
  shell(a, WL, C('f0e4d0 d8c8b0 b8a488'), 98, { planks: 0, base: C('c07050 a05040 703028'), ceil: 3 });
  tiles(a, 99, hex('#e8dcc4'), hex('#d0bfa2'), 28); a.rect(0, 98, W, 1, hex('#b8a488'));
  a.rect(0, 12, W, 3, hex('#e05a4a')); a.rect(0, 15, W, 1, hex('#a83a38'));   // a red stripe round the shop
  fan(a, 120, 0, f, C('ffffff d8d0c0 a89c88'), 18);
  // shelves of game boxes: every box a spine colour and one label mark
  const SF = C('d89a60 b07840 7a5028'); a.rect(12, 26, 88, 76, SH);
  box(a, 8, 22, 88, 78, SF, 2, 2);
  const BX = C('ff6a5a 5aa8f0 ffd04a 5ac88a c07ae0 ff9a4a');
  for (let r = 0; r < 4; r++) { const y = 25 + r * 18; a.rect(10, y, 83, 15, SF[2]); for (let i = 0; i < 10; i++) { const k = Math.floor(hash(i, r + 2) * 6), x = 12 + i * 8; if (hash(i, r + 9) < 0.14) continue; a.rect(x, y + 3, 6, 12, BX[k]); a.rect(x, y + 3, 6, 1, WHITE); a.rect(x + 1, y + 6, 4, 3, BX[(k + 2) % 6]); a.rect(x + 5, y + 4, 1, 11, SF[2]); } }
  // the counter with a till and a small screen
  const CT = C('e07a6a c05048 8a3038'); a.rect(156, 82, 84, 22, SH);
  box(a, 150, 72, 86, 30, CT, 3, 2); a.rect(148, 69, 90, 4, hex('#fff4e0')); a.rect(148, 72, 90, 1, hex('#c8b898')); a.rect(156, 78, 70, 2, CT[0]); a.rect(156, 94, 70, 2, CT[2]);
  box(a, 200, 55, 22, 14, C('a0a8c0 70789a 484e70'), 2, 1); a.rect(203, 50, 14, 6, hex('#2a3050')); a.rect(204, 51, 12, 4, f % 24 < 12 ? hex('#7affb0') : hex('#3aa878')); for (let i = 0; i < 4; i++) a.rect(203 + i * 4, 60, 2, 2, hex('#e8ecf8'));
  monitor(a, 160, 48, 26, 17, C('70789a 484e70 2a3050'), (x, y, w, h) => { a.rect(x, y, w, h, hex('#1a2040')); const k = (f >> 3) % 3; a.rect(x + 3 + k * 6, y + 3, 5, 5, C('ff6a5a ffd04a 5ac88a')[k]); a.rect(x + 2, y + 10, w - 4, 1, hex('#5aa8f0')); });
  // behind the counter: a board of hanging pads
  a.rect(156, 22, 76, 22, hex('#fff4e0')); a.rect(156, 43, 76, 1, SH); a.rect(231, 22, 1, 22, SH);
  for (let i = 0; i < 6; i++) { const x = 161 + i * 12, c = BX[(i * 5 + 1) % 6]; a.put(x + 3, 25, hex('#8a7a68')); a.rect(x, 29, 8, 5, c); a.rect(x - 1, 31, 10, 4, c); a.rect(x, 29, 8, 1, WHITE); a.put(x + 1, 32, INKISH); a.put(x + 6, 32, INKISH); }
  // foreground: a bargain bin and a post
  quad(a, 112, 96, 144, 134, 100, 140, FG); a.rect(94, 110, 52, 3, FG); a.rect(94, 110, 52, 1, hex('#6a4250'));
  for (const [x, c] of [[102, 0], [112, 2], [124, 1], [134, 4]]) { a.rect(x, 104, 7, 6, FG); a.rect(x + 1, 105, 5, 1, hex('#6a4250')); }
  return a.px;
}

// a classroom: a wide chalkboard, a ticking clock, rows of desks in front
function classroom(t) {
  const a = new Art(W, H), f = F(t), WL = C('fff2d0 f2e0b4 d8c090'), FL = C('d8b080 c09460 9a7040'), FG = hex('#3a2a30'), SH = hex('#d8c294');
  shell(a, WL, FL, 98, { ceil: 3 });
  a.rect(0, 70, W, 28, hex('#9ac8a8')); a.rect(0, 70, W, 2, hex('#c4e4c8')); a.rect(0, 94, W, 4, hex('#6a9a80'));   // painted lower wall
  win(a, 8, 14, 30, 46, C('ffffff ece4d0 c0b498'), (s, w, h) => { bands(s, w, h, [[hex('#8fd0f2'), 0.6], [hex('#b5e3f8'), 0.4]]); const sw = (f >> 3) % 2; s.rect(12, 20, 3, 30, hex('#8a6a4a')); disc(s, 13 + sw, 16, 9, 8, hex('#5aae60')); disc(s, 10 + sw, 12, 4, 3, hex('#8ad07a')); }, { cols: 1, rows: 2, shadow: SH });
  // the chalkboard: big and calm, a few chalk marks in one corner
  const BD = C('4a8a6a 2f6e54 1f5240'), WD = C('e0a868 b87c40 8a5628');
  a.rect(54, 18, 136, 50, SH); a.rect(50, 14, 136, 50, WD[1]); a.rect(50, 14, 136, 1, WD[0]); a.rect(184, 15, 2, 49, WD[2]); a.rect(50, 62, 136, 2, WD[2]);
  a.rect(53, 17, 129, 44, BD[1]); a.rect(53, 17, 129, 1, BD[2]); a.rect(53, 17, 1, 44, BD[2]);
  a.rect(150, 22, 22, 1, hex('#e8f4e0')); a.rect(150, 26, 14, 1, hex('#c0dcc8')); a.rect(150, 30, 18, 1, hex('#c0dcc8')); a.line(152, 50, 160, 40, hex('#ffe08a')); a.line(160, 40, 168, 50, hex('#ffe08a')); a.rect(152, 50, 17, 1, hex('#ffe08a'));
  quad(a, 52, 58, 70, 56, 62, 84, BD[0]);   // a wiped patch
  a.rect(50, 64, 136, 3, WD[0]); a.rect(50, 66, 136, 1, WD[2]); a.rect(70, 62, 6, 2, WHITE); a.rect(80, 63, 4, 1, hex('#ffe08a')); a.rect(120, 61, 12, 3, hex('#5a4a5a')); a.rect(120, 61, 12, 1, hex('#e0d8c8'));
  clock(a, 212, 20, 9, f, [hex('#5a4a5a'), WHITE, hex('#5a4a5a'), hex('#ff5a4a')], SH);
  // the teacher's desk with a globe that turns
  a.rect(200, 84, 40, 18, hex('#6a9a80')); box(a, 196, 78, 44, 22, WD, 2, 2); a.rect(194, 75, 46, 3, WD[0]); a.rect(194, 77, 46, 1, WD[2]); a.rect(202, 84, 14, 6, WD[2]); a.rect(207, 86, 4, 1, WD[0]);
  const g = (f >> 3) % 3; a.rect(222, 73, 8, 2, hex('#5a4a5a')); a.rect(225, 69, 2, 4, hex('#5a4a5a')); disc(a, 226, 62, 7, 7, hex('#5ab8e8')); disc(a, 224, 60, 3, 3, hex('#9adcf8')); a.rect(221 + g * 3, 60, 4, 3, hex('#5aae60')); a.rect(223 + ((g + 1) % 3) * 3, 65, 3, 2, hex('#5aae60'));
  disc(a, 204, 72, 3, 3, hex('#ff5a4a')); a.put(203, 70, hex('#ffb0a0')); a.put(205, 68, hex('#5aae60'));
  // foreground: the backs of two rows of desks
  for (const x of [6, 66, 126]) { a.rect(x, 116, 44, 4, FG); a.rect(x + 3, 120, 3, 15, FG); a.rect(x + 38, 120, 3, 15, FG); a.rect(x + 12, 104, 20, 10, FG); a.rect(x, 116, 44, 1, hex('#5a4248')); a.rect(x + 12, 104, 20, 1, hex('#5a4248')); }
  return a.px;
}

// a lecture stage: projector screen, lectern, the heads of the audience
function lecture(t) {
  const a = new Art(W, H), f = F(t), WL = C('4a4a78 33335a 222240'), FL = C('c89060 a06c40 74482a'), FG = hex('#0e0e1e'), CU = C('b04a5a 8a3048 5e1e34');
  shell(a, WL, FL, 92, { ceil: 5 });
  a.rect(0, 92, W, 2, FL[0]); a.rect(0, 104, W, 31, hex('#1a1a30')); a.rect(0, 102, W, 2, FL[2]);   // stage lip, then the dark hall
  for (const x of [0, 216]) { a.rect(x, 0, 24, 94, CU[1]); for (let i = 0; i < 4; i++) { a.rect(x + 1 + i * 6, 0, 2, 94, CU[0]); a.rect(x + 4 + i * 6, 0, 2, 94, CU[2]); } a.rect(x, 0, 24, 6, CU[2]); }
  // the beam from the projector: the one dithered thing
  quad(a, 6, 118, 122, 12, 70, 170, hex('#55558a'), true);
  a.rect(112, 0, 16, 7, hex('#6a6a98')); a.rect(112, 6, 16, 1, WL[2]); a.rect(118, 7, 4, 2, f % 24 < 20 ? hex('#fff6c8') : hex('#c8c0a0'));
  // the screen: calm, with one slide corner of marks and a progress bar
  a.rect(58, 18, 130, 62, WL[2]); a.rect(54, 14, 132, 2, hex('#8a8ab0')); a.rect(54, 16, 130, 60, hex('#f4f0e4')); a.rect(54, 16, 130, 1, WHITE); a.rect(182, 17, 2, 59, hex('#d0cab8')); a.rect(54, 74, 130, 2, hex('#d0cab8'));
  a.rect(62, 24, 30, 3, hex('#ff8a5a')); a.rect(62, 30, 18, 1, hex('#b8b4c8')); a.rect(62, 33, 24, 1, hex('#b8b4c8'));
  const pg = 1 + Math.floor((f % 48) / 12); a.rect(62, 68, 114, 1, hex('#d0cab8')); a.rect(62, 68, pg * 28, 1, hex('#5a8af0')); a.rect(62 + pg * 28, 67, 2, 3, hex('#5a8af0'));
  // lectern with a microphone and a reading light
  const LC = C('e0a868 b87c40 8a5628'); a.rect(30, 90, 24, 4, FL[2]);
  quad(a, 62, 28, 46, 66, 26, 48, LC[0]); a.rect(28, 66, 18, 28, LC[1]); a.rect(44, 66, 2, 28, LC[2]); a.rect(32, 72, 8, 8, LC[2]); a.rect(33, 73, 6, 6, hex('#ffd27a'));
  a.line(40, 62, 46, 52, hex('#9a9ac0')); a.rect(45, 50, 3, 3, hex('#33335a')); a.put(30, 60, f % 16 < 8 ? hex('#7affb0') : hex('#3a8a60'));
  // foreground: heads in the dark, one holding up a lit phone
  for (const [x, r] of [[14, 9], [50, 10], [90, 9], [128, 10], [168, 9], [206, 10], [236, 9]]) { disc(a, x, 122, r, r, FG); a.rect(x - r - 6, 130, r * 2 + 12, 5, FG); }
  if (f % 48 < 30) { a.rect(108, 112, 5, 8, FG); a.rect(109, 113, 3, 5, hex('#9ad0ff')); } 
  return a.px;
}

// one server rack: lights that blink in their own time
function rack(a, x, y, w, h, P, f, seed, sh) {
  a.rect(x + 3, y + 3, w, h, sh); box(a, x, y, w, h, P, 2, 2);
  for (let r = 0; r * 8 + 12 < h; r++) { const yy = y + 4 + r * 8; a.rect(x + 3, yy, w - 7, 6, P[2]); a.rect(x + 3, yy, w - 7, 1, INKISH);
    if (hash(r, seed) < 0.25) { for (let i = 0; i < 4; i++) a.rect(x + 5 + i * 4, yy + 2, 2, 3, hex('#1a2a3a')); continue; }
    for (let i = 0; i < 3; i++) { const k = hash(r * 7 + i, seed), on = k < 0.3 ? true : ((f >> (k > 0.7 ? 1 : 3)) + r + i * 3) % 3 !== 0; a.put(x + 5 + i * 2, yy + 3, on ? (k > 0.85 ? hex('#ffb84a') : hex('#5affa0')) : hex('#1f5a4a')); }
    a.rect(x + 13, yy + 2, w - 19, 1, hex('#3a5a7a')); a.rect(x + 13, yy + 4, w - 21, 1, hex('#3a5a7a')); }
}
// a server room: racks either side of a calm back wall
function serverRoom(t) {
  const a = new Art(W, H), f = F(t), WL = C('5a86a0 40687e 2a4a5e'), FG = hex('#0a1620'), RK = C('4a5a78 2e3a54 1a2236');
  shell(a, WL, C('8ab0c0 6a92a4 4a7084'), 100, { planks: 0, ceil: 8 });
  tiles(a, 101, hex('#7aa2b4'), hex('#6a92a4'), 32); a.rect(0, 100, W, 1, hex('#4a7084'));
  a.rect(0, 8, W, 2, WL[0]); for (let x = 12; x < W; x += 40) { a.rect(x, 9, 2, 5, WL[2]); }
  a.rect(0, 14, W, 4, hex('#33485a')); a.rect(0, 14, W, 1, hex('#5a7890'));   // cable tray
  for (const [x, c] of [[30, 'ffb84a'], [34, '5ab8ff'], [150, '5ab8ff'], [154, 'ff6a7a']]) a.rect(x, 18, 2, 14, hex('#' + c));
  const lit = f % 48 < 44 || f % 4 < 2; a.rect(96, 0, 48, 4, lit ? hex('#e8fbff') : hex('#9ac0d0')); a.rect(96, 4, 48, 1, WL[2]);
  // back wall: a door with a small lit window, the only detail in the calm middle
  a.rect(108, 50, 28, 50, hex('#33586c')); a.rect(108, 50, 28, 1, WL[0]); a.rect(134, 51, 2, 49, WL[2]); a.rect(116, 58, 12, 10, hex('#bfeaf4')); a.rect(116, 58, 12, 1, WL[2]); a.rect(130, 78, 2, 4, hex('#c8d8e0'));
  a.rect(140, 70, 6, 8, hex('#2a4a5e')); a.put(142, 72, f % 24 < 12 ? hex('#ff6a7a') : hex('#7a2a3a')); a.put(144, 72, hex('#5affa0'));
  [[10, 2], [46, 5], [158, 8], [194, 11]].forEach(([x, s]) => rack(a, x, 32, 34, 70, RK, f, s, WL[2]));
  // a floor fan unit turning
  const st = (f >> 1) % 2; a.rect(84, 88, 18, 14, WL[2]); box(a, 82, 86, 18, 14, C('c8d8e0 98aebb 6a8494'), 2, 1); disc(a, 90, 93, 4, 4, hex('#33485a')); if (st) { a.rect(87, 93, 7, 1, hex('#c8d8e0')); } else { a.rect(90, 90, 1, 7, hex('#c8d8e0')); }
  // foreground: a dark rack edge and hanging cables
  a.rect(226, 0, 14, 135, FG); a.rect(226, 0, 1, 135, hex('#1c3040')); for (let y = 20; y < 130; y += 16) a.put(230, y, (f >> 3) % 2 ? hex('#5affa0') : hex('#1f5a4a'));
  a.rect(0, 118, 40, 17, FG); a.rect(0, 118, 40, 1, hex('#1c3040')); a.rect(40, 124, 12, 11, FG);
  return a.px;
}

// an office of cubicles under strip lights
function cubicles(t) {
  const a = new Art(W, H), f = F(t), WL = C('eef2f8 dce4ee b8c4d4'), FG = hex('#2a3448'), SH = hex('#c4cedc'), PT = C('8ac4c0 62a4a4 42807e');
  shell(a, WL, C('a8b4c8 909cb4 74809a'), 100, { planks: 0, ceil: 0 });
  a.rect(0, 0, W, 10, hex('#f8fafc')); a.rect(0, 10, W, 1, WL[2]);
  for (const [x, i] of [[20, 0], [100, 1], [180, 2]]) { const on = i !== 1 || f % 48 < 36 || f % 4 < 2; a.rect(x, 3, 40, 4, on ? hex('#fffde8') : hex('#d8dcd0')); a.rect(x, 7, 40, 1, WL[2]); }
  for (const d of [8, 20]) a.rect(0, 100 + d, W, 1, hex('#74809a'));
  win(a, 12, 22, 50, 30, C('ffffff eef0f4 b8c4d4'), (s, w, h) => { bands(s, w, h, [[hex('#9ad4f4'), 0.55], [hex('#c4e8fa'), 0.45]]); skyline(s, w, h, 18, 0, C('a8c4dc c4dcec e4f4ff 8aaccc'), 6, 8); cloud(s, 6 + [0, 1][(f / 24 | 0) % 2], 7, 14, WHITE); }, { cols: 3, shadow: SH });
  clock(a, 206, 30, 8, f, [hex('#4a546a'), WHITE, hex('#4a546a'), hex('#ff5a4a')], SH);
  // water cooler with a bubble rising
  a.rect(100, 62, 14, 42, SH); box(a, 96, 72, 14, 28, C('ffffff e4e8f0 b0b8c8'), 2, 1); a.rect(98, 52, 10, 20, hex('#9adcf8')); a.rect(98, 52, 10, 2, hex('#d8f4ff')); a.rect(106, 54, 2, 18, hex('#6ab8e0')); a.rect(100, 50, 6, 2, hex('#6ab8e0')); a.put(102, 68 - ((f >> 2) % 6) * 3, WHITE); a.rect(100, 80, 2, 2, hex('#5a8af0')); a.rect(104, 80, 2, 2, hex('#ff6a7a'));
  // two rows of partitions with screens peeking over
  for (const [x, w, s] of [[124, 56, 0], [184, 56, 1]]) {
    a.rect(x + 4, 72, w, 32, hex('#74809a')); monitor(a, x + 14, 52, 24, 16, C('6a748c 4a546a 2a3448'), (sx, sy, sw, sh) => { a.rect(sx, sy, sw, sh, hex('#e8f4ff')); for (let i = 0; i < 4; i++) a.rect(sx + 2, sy + 2 + i * 3, [12, 8, 14, 6][(i + s + ((f / 12) | 0) * s) % 4], 1, i === 0 ? hex('#5a8af0') : hex('#a8b4c8')); }, 1);
    box(a, x, 68, w, 34, PT, 2, 2); a.rect(x, 66, w, 2, hex('#e4e8f0')); a.rect(x + 4, 74, w - 10, 12, PT[0]); a.rect(x + 8, 77, 8, 6, s ? hex('#ffe08a') : hex('#ffb0b8')); a.rect(x + 20, 77, 6, 6, WHITE);
  }
  plant(a, 168, 66, 3, C('ffffff e4e8f0 b0b8c8'), C('8ae07a 58b860 3a8a50'));
  // foreground: a near partition with the back of a screen and a chair
  a.rect(0, 108, 92, 27, FG); a.rect(0, 108, 92, 2, hex('#44506a')); a.rect(24, 88, 30, 18, FG); a.rect(36, 106, 6, 2, FG); a.rect(64, 100, 8, 8, FG);
  return a.px;
}

// a streaming room: foam wall, ring light, microphone, a sign that blinks
function streamRoom(t) {
  const a = new Art(W, H), f = F(t), WL = C('4a3a80 362a64 241c48'), FG = hex('#0e0a20'), LED = C('ff5ab8 5ad8ff 8aff9a')[(f / 16 | 0) % 3];
  shell(a, WL, C('3a2e60 2a2048 1c1534'), 98, { ceil: 0 });
  a.rect(0, 0, W, 3, WL[2]); a.rect(0, 3, W, 1, LED); dz(a, 0, 4, W, 3, LED);   // the light strip and its glow
  // foam panels: a block of squares, two tones, on the right
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = 142 + i * 15, y = 14 + j * 15, d = (i + j) & 1; a.rect(x, y, 14, 14, d ? hex('#5a4a98') : hex('#44367c')); a.rect(x, y, 14, 1, d ? hex('#7a6ab8') : hex('#5a4a98')); a.rect(x + 13, y + 1, 1, 13, WL[2]); a.rect(x, y + 13, 14, 1, WL[2]); }
  // the sign: a lit box with a dot
  const on = f % 24 < 14; a.rect(23, 19, 34, 14, WL[2]); a.rect(20, 16, 34, 14, hex('#1c1534')); a.rect(21, 17, 32, 12, on ? hex('#ff4a5a') : hex('#6a2238')); disc(a, 28, 23, 2, 2, on ? WHITE : hex('#a84a5a')); a.rect(34, 21, 14, 1, on ? HLT : hex('#a84a5a')); a.rect(34, 24, 10, 1, on ? HLT : hex('#a84a5a'));
  shelf(a, 68, 40, 44, C('8a6ab0 6a4a94 44306a'), WL[2]); box(a, 72, 31, 8, 9, C('ffd27a e0a040 9a6a1a'), 2, 1); disc(a, 90, 35, 4, 4, hex('#5ad8ff')); a.rect(88, 38, 5, 2, hex('#2a88b0')); plant(a, 100, 40, 2, C('ff9ab0 e0607a a83a58'), C('8ae0a0 4aa878 2a7058'));
  // desk, two screens, microphone on an arm
  const DK = C('6a5a90 4a3c70 2e2450'), MC = C('5a5680 38345c 1c1a38'); a.rect(126, 88, 108, 14, WL[2]);
  a.rect(126, 84, 4, 18, DK[2]); a.rect(226, 84, 4, 18, DK[2]); a.rect(120, 80, 116, 4, DK[1]); a.rect(120, 80, 116, 1, DK[0]); a.rect(120, 84, 116, 1, DK[2]);
  monitor(a, 150, 48, 42, 26, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#141a3a')); a.rect(x + 2, y + 2, 24, 15, hex('#2a3a7a')); const st = (f >> 2) % 4; a.rect(x + 8 + [0, 3, 6, 3][st], y + 8, 5, 6, hex('#ffd27a')); a.rect(x + 28, y + 2, 8, 1, LED); for (let i = 0; i < 5; i++) a.rect(x + 28, y + 5 + i * 3, [8, 5, 7, 4, 6][(i + (f >> 3) % 3) % 5], 1, hex('#8a8ac0')); a.rect(x + 2, y + 19, 34, 2, hex('#ff4a5a')); });
  monitor(a, 196, 52, 28, 22, MC, (x, y, w, h) => code(a, x, y, w, h, f, hex('#141a3a'), C('5ad8ff ff5ab8 8aff9a'), 5));
  a.rect(156, 77, 26, 3, MC[1]); a.rect(156, 77, 26, 1, MC[0]);
  a.rect(130, 78, 6, 2, MC[0]); a.line(133, 78, 130, 58, MC[0]); a.line(130, 58, 142, 66, MC[0]); a.rect(140, 64, 5, 10, hex('#c8c4e0')); a.rect(140, 64, 5, 2, WHITE); a.rect(144, 66, 1, 8, hex('#8a84b0')); a.rect(141, 74, 3, 2, MC[2]);
  // ring light on a stand
  a.rect(34, 58, 2, 42, hex('#5a5680')); a.rect(26, 98, 18, 2, hex('#5a5680')); disc(a, 35, 52, 11, 11, f % 48 < 46 ? hex('#fff6dc') : hex('#d8d0b8')); disc(a, 35, 52, 7, 7, WL[1]);
  // foreground: a tall chair back and a camera on a tripod
  a.rect(166, 92, 32, 43, FG); disc(a, 182, 92, 16, 6, FG); a.rect(176, 84, 12, 6, FG); a.rect(172, 100, 20, 1, hex('#221a44')); a.rect(160, 112, 6, 5, FG); a.rect(198, 112, 6, 5, FG);
  a.rect(70, 106, 20, 12, FG); a.rect(90, 109, 6, 6, FG); a.rect(78, 118, 4, 17, FG); a.line(79, 120, 68, 134, FG); a.line(80, 120, 92, 134, FG); a.put(73, 109, f % 12 < 6 ? hex('#ff4a5a') : FG);
  return a.px;
}

// a living room in the evening: sofa, lamp, television, a cat asleep
function livingRoom(t) {
  const a = new Art(W, H), f = F(t), WL = C('f4c48a e0a070 c07a58'), FL = C('b07050 8e5440 6a3a30'), FG = hex('#3a1c28'), SH = hex('#c88460');
  shell(a, WL, FL, 98, { base: C('fff0d8 f0d8b8 c07a58') });
  win(a, 14, 16, 44, 44, C('fff4e0 f0d8b8 c09a78'), (s, w, h) => { bands(s, w, h, [[hex('#7a5aa8'), 0.3], [hex('#e0709a'), 0.25], [hex('#ff9a6a'), 0.25], [hex('#ffd07a'), 0.2]]); disc(s, 28, h - 8, 6, 6, hex('#fff0b0')); s.rect(0, h - 6, w, 6, hex('#5a3a70')); disc(s, 8, h - 6, 8, 5, hex('#5a3a70')); }, { cols: 2, rows: 2, shadow: SH });
  // the lamp's light on the wall: a flat lighter shape
  quad(a, 44, 116, 132, 96, 96, 152, WL[0]);
  a.rect(123, 52, 2, 46, hex('#6a3a30')); a.rect(117, 96, 14, 2, hex('#6a3a30')); quad(a, 36, 118, 130, 50, 112, 136, f % 48 < 46 ? hex('#fff0b0') : hex('#ffe08a')); a.rect(112, 50, 25, 1, hex('#e0a040'));
  poster(a, 72, 24, 18, 14, C('fff4e0 ff8a6a 5aa8a8'), 0, SH); poster(a, 94, 28, 12, 12, C('5aa8a8 fff4e0 2a7880'), 1, SH);
  // sofa with two cushions and a cat on the arm
  const SF = C('6ac4b8 409a98 286e78'); a.rect(24, 92, 88, 12, FL[2]);
  a.rect(22, 62, 84, 24, SF[1]); a.rect(22, 62, 84, 2, SF[0]); a.rect(104, 64, 2, 22, SF[2]); a.rect(63, 66, 1, 16, SF[2]);
  a.rect(14, 72, 12, 28, SF[1]); a.rect(14, 72, 12, 2, SF[0]); a.rect(24, 74, 2, 26, SF[2]); a.rect(102, 72, 12, 28, SF[1]); a.rect(102, 72, 12, 2, SF[0]); a.rect(112, 74, 2, 26, SF[2]);
  a.rect(26, 84, 76, 8, SF[0]); a.rect(26, 91, 76, 1, SF[1]); a.rect(26, 92, 76, 8, SF[2]); a.rect(63, 84, 1, 8, SF[1]);
  a.rect(30, 72, 14, 12, hex('#ffd07a')); a.rect(30, 72, 14, 1, HLT); a.rect(42, 73, 2, 11, hex('#e0a040')); a.rect(84, 74, 12, 10, hex('#ff8a6a')); a.rect(94, 75, 2, 9, hex('#c0503a'));
  cat(a, 52, 84, C('fff4e0 f0e0d0 b8a090'), f);
  // television on the wall, a low table with a mug
  monitor(a, 164, 38, 56, 34, C('5a4a5a 3a2c3c 201824'), (x, y, w, h) => { a.rect(x, y, w, h, hex('#2a3a6a')); const k = (f >> 3) % 3; a.rect(x, y + h - 10, w, 10, hex('#3a8a6a')); disc(a, x + 12 + k * 4, y + 9, 4, 4, hex('#ffe08a')); quad(a, y + 10, x + 34, x + 34, y + h - 10, x + 22, x + 46, hex('#5a6aa8')); a.rect(x + 4 + k * 14, y + h - 6, 6, 2, hex('#8ad0a0')); }, 0);
  a.rect(167, 75, 56, 2, SH); box(a, 168, 80, 48, 6, C('e0a868 b87c40 8a5628'), 2, 1); a.rect(176, 82, 10, 2, hex('#201824')); a.put(210, 82, f % 24 < 18 ? hex('#7aff9a') : hex('#3a7a50')); a.rect(172, 90, 48, 2, SH);
  const TB = C('e0a868 b87c40 8a5628'); a.rect(138, 108, 52, 3, FL[2]); table(a, 134, 96, 52, 14, TB, 3, 4); mug(a, 146, 96, C('fff4e0 f0d8b8 c09a78'), f, WHITE, hex('#f0d8b8')); a.rect(160, 94, 14, 2, hex('#ff8a6a')); a.rect(162, 92, 12, 2, hex('#5aa8a8'));
  // foreground: the back of an armchair and a side plant
  disc(a, 212, 118, 24, 12, FG); a.rect(188, 118, 49, 17, FG); a.rect(196, 110, 30, 1, hex('#5a3040')); fgLeaves(a, 12, 120, FG); a.rect(0, 130, 40, 5, FG);
  return a.px;
}

// a kitchen: a pot steaming on the stove, a clock, a window over the sink
function kitchen(t) {
  const a = new Art(W, H), f = F(t), WL = C('f4fbe8 e0f0d0 bcd4ac'), FG = hex('#4a3428'), SH = hex('#c4dab4'), CB = C('ffffff f0ece0 c8c0ac'), CT = C('f0b078 d08a50 a06434');
  shell(a, WL, C('f0dcc0 dcc4a0 b89c78'), 100, { planks: 0, ceil: 3 });
  tiles(a, 101, hex('#e8d4b4'), hex('#f4e6cc'), 24); a.rect(0, 100, W, 1, hex('#b89c78'));
  // a band of wall tiles behind the counter, a few picked out in colour
  a.rect(0, 50, W, 22, hex('#f8fcf0')); for (let x = 0; x < W; x += 11) a.rect(x, 50, 1, 22, SH); a.rect(0, 60, W, 1, SH); for (const [i, j, c] of [[3, 0, '8ad0c0'], [9, 1, 'ffd07a'], [14, 0, '8ad0c0'], [19, 1, 'ff9a8a']]) a.rect(i * 11 + 1, 50 + j * 11, 10, 10, hex('#' + c));
  // upper cupboards either side of the window
  for (const [x, w] of [[6, 52], [150, 46]]) { a.rect(x + 3, 13, w, 30, SH); box(a, x, 10, w, 30, CB, 2, 2); a.rect(x + (w >> 1), 12, 1, 26, CB[2]); a.rect(x + (w >> 1) - 4, 30, 2, 5, CT[1]); a.rect(x + (w >> 1) + 3, 30, 2, 5, CT[1]); }
  win(a, 74, 12, 58, 34, C('ffffff f0ece0 c8c0ac'), (s, w, h) => { bands(s, w, h, [[hex('#8fd0f2'), 0.55], [hex('#b5e3f8'), 0.45]]); cloud(s, 24 + [0, 1, 2, 1][(f / 12 | 0) % 4], 10, 18, WHITE); disc(s, 40, h + 2, 22, 10, hex('#7ac870')); s.rect(0, 0, 8, h, hex('#ff9a8a')); s.rect(6, 0, 2, h, hex('#e0607a')); s.rect(w - 8, 0, 8, h, hex('#ff9a8a')); s.rect(w - 8, 0, 2, h, hex('#ffc0b0')); }, { cols: 2, shadow: SH });
  clock(a, 216, 24, 9, f, [hex('#e0607a'), WHITE, hex('#5a4a5a'), hex('#e0607a')], SH);
  // the counter run: cupboards, a sink tap, the stove
  a.rect(0, 76, 196, 26, CB[1]); a.rect(0, 98, 196, 2, CB[2]); for (const x of [36, 74, 112, 150]) { a.rect(x, 78, 1, 20, CB[2]); a.rect(x - 8, 82, 5, 2, CT[1]); }
  a.rect(0, 72, 198, 4, CT[0]); a.rect(0, 72, 198, 1, hex('#ffd0a0')); a.rect(0, 76, 198, 1, CT[2]);
  a.rect(96, 62, 2, 10, hex('#a9b2c8')); a.rect(96, 62, 8, 2, hex('#a9b2c8')); a.rect(102, 64, 2, 2, hex('#68708c')); if ((f >> 2) % 6 === 0) a.put(103, 68, hex('#8fd0f2'));
  plant(a, 114, 72, 0, C('ff9a8a e0607a a83a58'), C('a0e870 60b858 3a8a50'));
  // stove: oven door, two rings, a pot
  box(a, 152, 72, 40, 28, C('8a94a8 687088 4a5068'), 2, 2); a.rect(152, 72, 40, 3, hex('#3a3e54')); a.rect(158, 80, 28, 14, hex('#3a3e54')); a.rect(160, 82, 24, 10, f % 8 < 6 ? hex('#ffb84a') : hex('#ff9a3a')); a.rect(158, 77, 28, 1, hex('#c8d0e0'));
  box(a, 158, 62, 18, 10, C('ff9a8a e0607a a83a58'), 2, 1); a.rect(156, 61, 22, 2, hex('#ffc0b0')); a.rect(154, 65, 2, 2, hex('#a83a58')); a.rect(178, 65, 2, 2, hex('#a83a58')); steam(a, 162, 58, f, WHITE, hex('#e0f0d0'), 3);
  // fridge with magnets
  a.rect(204, 44, 36, 60, SH); box(a, 200, 40, 40, 60, C('d8f0f0 b0d8dc 80b0b8'), 2, 2); a.rect(200, 60, 38, 1, hex('#80b0b8')); a.rect(204, 48, 2, 8, hex('#68708c')); a.rect(204, 66, 2, 12, hex('#68708c')); a.rect(216, 46, 4, 4, hex('#ffd07a')); a.rect(224, 50, 3, 3, hex('#e0607a')); a.rect(214, 66, 10, 8, WHITE); a.put(219, 66, hex('#e0607a'));
  // foreground: the table edge with a fruit bowl
  a.rect(0, 122, 150, 13, FG); a.rect(0, 122, 150, 2, hex('#6a4c3c')); const RK = hex('#a07c5e');
  rimmed(a, RK, (s) => { curve(s, [62, 106], [80, 108], [88, 92], 4, FG); s.rect(88, 89, 2, 4, FG); });                                   // a banana
  rimmed(a, RK, (s) => { disc(s, 67, 102, 7, 7, FG); });                                                                                 // an orange
  rimmed(a, RK, (s) => { disc(s, 54, 104, 6, 6, FG); s.rect(54, 95, 1, 4, FG); s.rect(55, 95, 4, 2, FG); });                              // an apple with a leaf
  rimmed(a, RK, (s) => { s.rect(36, 109, 50, 2, FG); quad(s, 111, 38, 83, 118, 48, 73, FG); s.rect(52, 119, 18, 3, FG); });              // the bowl
  return a.px;
}

// a hanging lamp: a cord, a shade, a lit underside
function pendant(a, x, len, [l, m, d], glow) { a.rect(x, 0, 1, len, d); quad(a, len, x - 2, x + 2, len + 6, x - 7, x + 7, m); quad(a, len, x - 2, x - 1, len + 6, x - 7, x - 4, l); a.rect(x - 7, len + 7, 15, 1, glow); a.rect(x - 2, len + 8, 5, 1, glow); }
// a cafe: the counter and its coffee machine, rain on the window
function cafe(t) {
  const a = new Art(W, H), f = F(t), WL = C('6ab0a4 4a9088 326e6c'), FL = C('d8a878 b8865a 90623e'), FG = hex('#1e2a30'), SH = hex('#3a7a74'), WD = C('f0c088 d09858 a06c38');
  shell(a, WL, FL, 98, { ceil: 3, base: C('f0c088 d09858 a06c38') });
  win(a, 10, 18, 64, 52, C('f0c088 d09858 a06c38'), (s, w, h) => { bands(s, w, h, [[hex('#8aa8c0'), 0.5], [hex('#a8c4d4'), 0.5]]); skyline(s, w, h, 26, 0, C('7a98b4 98b4cc ffe8a0 6a88a8'), 9, 10); s.rect(0, h - 6, w, 6, hex('#5a7890')); rain(s, w, h, f, hex('#e0f0f8'), 12); }, { cols: 2, shadow: SH });
  for (const [x, on] of [[96, 1], [126, f % 48 < 42 || f % 4 < 2]]) pendant(a, x, 18, C('ffd0a0 ff9a6a c0603a'), on ? HLT : hex('#c8b070'));
  // menu boards: chalk lines, one price column
  for (const [x, w] of [[146, 40], [190, 40]]) { a.rect(x + 3, 15, w, 26, SH); a.rect(x, 12, w, 26, WD[1]); a.rect(x + 2, 14, w - 4, 22, hex('#26343a')); a.rect(x + 5, 17, 14, 2, hex('#ffd07a')); for (let i = 0; i < 4; i++) { a.rect(x + 5, 22 + i * 3, [18, 14, 20, 12][i], 1, hex('#c8d8d8')); a.rect(x + w - 10, 22 + i * 3, 4, 1, hex('#ff9a6a')); } }
  // the counter
  a.rect(146, 84, 94, 18, SH); box(a, 142, 72, 98, 28, WD, 0, 2); a.rect(140, 68, 100, 4, hex('#fff4e0')); a.rect(140, 71, 100, 1, hex('#c8b898')); for (let x = 150; x < 240; x += 14) a.rect(x, 74, 1, 24, WD[2]);
  // coffee machine with steam and a blinking light
  const MC = C('e8ecf4 b0b8c8 78809a'); box(a, 196, 46, 32, 22, MC, 3, 2); a.rect(196, 46, 32, 4, hex('#e0607a')); a.rect(200, 54, 8, 5, hex('#2a3448')); a.put(202, 56, f % 12 < 6 ? hex('#7affb0') : hex('#3a8a60')); a.rect(212, 58, 3, 5, MC[2]); a.rect(220, 58, 3, 5, MC[2]); a.rect(210, 63, 6, 5, WHITE); a.rect(215, 64, 1, 4, hex('#c8c0b0')); steam(a, 211, 60, f, WHITE, hex('#a8d4cc'));
  // glass case of cakes, a stack of cups
  a.rect(148, 52, 38, 16, hex('#c4ece4')); a.rect(148, 52, 38, 1, WHITE); a.rect(184, 53, 2, 15, hex('#8ac4bc')); a.rect(148, 60, 36, 1, hex('#8ac4bc')); for (const [x, y, c] of [[152, 56, 'ff9a8a'], [162, 56, 'ffd07a'], [172, 56, 'c08060'], [154, 64, 'c08060'], [166, 64, 'ff9a8a']]) { a.rect(x, y, 7, 4, hex('#' + c)); a.rect(x, y, 7, 1, hex('#fff4e0')); }
  for (let i = 0; i < 3; i++) { a.rect(232, 56 + i * 4, 6, 4, WHITE); a.rect(232, 59 + i * 4, 6, 1, hex('#c8c0b0')); }
  // a small table and stool by the window
  a.rect(40, 100, 44, 3, FL[2]); a.rect(56, 84, 3, 18, WD[2]); a.rect(48, 100, 19, 2, WD[2]); a.rect(38, 80, 40, 4, WD[1]); a.rect(38, 80, 40, 1, WD[0]); a.rect(38, 83, 40, 1, WD[2]); mug(a, 52, 80, C('ffffff f0e8d8 c8c0b0'), f, WHITE, hex('#a8d4cc'));
  a.rect(92, 88, 14, 3, hex('#e0607a')); a.rect(92, 88, 14, 1, hex('#ff9a8a')); a.rect(94, 91, 2, 11, WD[2]); a.rect(102, 91, 2, 11, WD[2]);
  // foreground: a near table with a cup and an open laptop
  a.rect(0, 120, 118, 15, FG); a.rect(0, 120, 118, 2, hex('#34464e')); quad(a, 98, 56, 92, 119, 50, 88, FG); a.rect(44, 118, 56, 2, FG); a.rect(16, 110, 12, 10, FG); a.rect(28, 112, 4, 5, FG); a.rect(60, 102, 26, 12, hex('#34464e'));
  return a.px;
}

// a library: tall shelves, a ladder, a reading lamp, a swinging pendulum
function library(t) {
  const a = new Art(W, H), f = F(t), WL = C('d8b890 c09c74 9c7a58'), FL = C('a06848 80503a 5e382c'), FG = hex('#2c1820'), SH = hex('#a4805c'), BC = C('b07848 8a5630 603a22'), BK = C('c0504a 4a7aa8 d8a848 5a9a70 8a5a98 e0d0b0');
  shell(a, WL, FL, 100, { ceil: 4 });
  // tall window, its light falling in one dithered shaft
  quad(a, 18, 104, 136, 99, 128, 196, hex('#e8cca0'), true);
  a.rect(104, 14, 34, 60, SH); disc(a, 118, 26, 16, 14, hex('#f0e0c0')); a.rect(102, 26, 33, 46, hex('#f0e0c0')); disc(a, 118, 26, 14, 12, hex('#bfe4f0')); a.rect(104, 26, 29, 44, hex('#bfe4f0')); a.rect(104, 52, 29, 18, hex('#dff2f4'));
  a.rect(118, 13, 2, 58, hex('#f0e0c0')); a.rect(104, 40, 29, 2, hex('#f0e0c0')); a.rect(100, 70, 38, 3, hex('#f0e0c0')); a.rect(100, 73, 38, 1, SH);
  bookcase(a, 4, 10, 84, 92, BC, 5, BK, 3); bookcase(a, 154, 10, 82, 92, BC, 5, BK, 21, 0.85); a.rect(88, 12, 3, 90, SH); 
  // ladder leaning on the left shelves
  a.line(62, 100, 74, 22, hex('#e0b070')); a.line(63, 100, 75, 22, hex('#e0b070')); a.line(76, 100, 86, 22, hex('#b08040')); a.line(77, 100, 87, 22, hex('#b08040')); for (let i = 0; i < 6; i++) { const y = 92 - i * 12, x = Math.round(62 + (100 - y) * 12 / 78); a.rect(x + 1, y, 14, 2, hex('#e0b070')); a.rect(x + 1, y + 1, 14, 1, hex('#b08040')); }
  // pendulum clock between window and shelf
  const pd = [-2, 0, 2, 0][(f / 6 | 0) % 4]; a.rect(143, 35, 8, 30, SH); box(a, 140, 32, 8, 30, BC, 1, 1); disc(a, 144, 37, 3, 3, hex('#f4ead0')); a.put(144, 37, FG); a.put(144, 35, FG); a.rect(142, 44, 4, 15, hex('#3a2418')); a.line(144, 44, 144 + pd, 54, hex('#e0b040')); a.rect(143 + pd, 54, 2, 2, hex('#ffd860'));
  // reading table with a green lamp and an open book
  a.rect(112, 100, 52, 3, FL[2]); table(a, 106, 84, 52, 16, BC, 3, 4); a.rect(116, 81, 14, 3, hex('#f4ead0')); a.rect(122, 81, 1, 3, SH); a.rect(116, 83, 14, 1, hex('#c8b890'));
  a.rect(142, 82, 8, 2, hex('#b08040')); a.rect(145, 74, 2, 8, hex('#b08040')); a.rect(139, 70, 14, 4, f % 48 < 46 ? hex('#5ac890') : hex('#4aa878')); a.rect(139, 70, 14, 1, hex('#a0f0c0')); a.rect(141, 74, 10, 1, HLT);
  // dust in the light
  for (let i = 0; i < 4; i++) { const st = ((f >> 2) + i * 5) % 12; a.put(114 + i * 8 + (st & 1), 40 + i * 10 + st, hex('#fff4d0')); }
  // foreground: chair backs and a pile of books
  for (const x of [20, 64]) { a.rect(x, 108, 30, 27, FG); a.rect(x + 2, 106, 26, 2, FG); a.rect(x + 6, 112, 18, 2, hex('#4a2c34')); a.rect(x + 6, 118, 18, 2, hex('#4a2c34')); }
  for (const [x, y, w] of [[190, 127, 36], [194, 120, 30], [188, 113, 34], [196, 107, 24]]) { a.rect(x, y, w, 7, FG); a.rect(x, y, w, 1, hex('#4a2c34')); }
  return a.px;
}

// a maker's garage: tools on a board, a bench, a printer at work, a swinging bulb
function workshop(t) {
  const a = new Art(W, H), f = F(t), WL = C('b8c4d0 98a6b6 76869a'), FL = C('8a8e98 72767e 585c66'), FG = hex('#1e222e'), SH = hex('#7e8ea0'), WD = C('e8b878 c89050 98683a');
  shell(a, WL, FL, 98, { planks: 0, ceil: 4 }); a.rect(0, 108, W, 1, FL[2]); a.rect(60, 98, 1, 10, FL[2]); a.rect(150, 109, 1, 26, FL[2]);
  // the bulb swings, and its pool of light goes with it
  const sw = [-3, 0, 3, 0][(f / 6 | 0) % 4]; a.line(120, 0, 120 + sw, 20, hex('#3a4250')); a.rect(118 + sw, 20, 5, 3, hex('#3a4250')); disc(a, 120 + sw, 26, 3, 3, HLT); a.put(120 + sw, 26, WHITE);
  // pegboard with a few tools, each a clear shape
  a.rect(23, 21, 94, 44, SH); a.rect(20, 18, 94, 44, hex('#e8d8b8')); a.rect(20, 18, 94, 1, hex('#fff0d0')); a.rect(112, 19, 2, 43, hex('#c0ae8c')); for (let y = 23; y < 60; y += 6) for (let x = 25; x < 110; x += 6) a.put(x, y, hex('#c0ae8c'));
  a.rect(30, 24, 12, 5, hex('#68708c')); a.rect(34, 29, 3, 18, WD[1]); a.rect(36, 29, 1, 18, WD[2]);                       // hammer
  a.rect(50, 24, 3, 22, hex('#a9b2c8')); a.rect(48, 22, 7, 4, hex('#a9b2c8')); a.rect(50, 22, 3, 2, hex('#e8d8b8')); a.rect(48, 44, 7, 4, hex('#a9b2c8')); a.rect(50, 46, 3, 2, hex('#e8d8b8'));   // spanner
  quad(a, 24, 64, 90, 34, 64, 84, hex('#c8d0e0')); a.rect(62, 30, 8, 12, hex('#e0607a')); a.rect(64, 33, 4, 6, hex('#e8d8b8')); for (let x = 72; x < 88; x += 3) a.put(x, 34 - Math.round((x - 64) / 26 * 0), hex('#8a94a8'));   // saw
  a.rect(96, 24, 2, 14, hex('#ffd07a')); a.rect(95, 38, 4, 8, hex('#e0607a')); a.rect(102, 24, 2, 12, hex('#a9b2c8')); a.rect(101, 36, 4, 10, hex('#4a8ad0'));   // screwdrivers
  a.rect(62, 50, 24, 6, hex('#ffd07a')); a.rect(62, 50, 24, 1, HLT); a.rect(66, 52, 8, 2, hex('#5a4a3a'));   // level
  // shelves of tins on the right
  shelf(a, 170, 28, 60, WD, SH); shelf(a, 170, 52, 60, WD, SH);
  for (const [x, y, c] of [[174, 18, 'e0607a'], [186, 18, '4a8ad0'], [198, 18, 'ffd07a'], [216, 20, '5ab890'], [178, 42, '5ab890'], [192, 44, 'e0607a'], [210, 42, 'a9b2c8']]) { const h = 28 - y + (y > 30 ? 24 : 0); a.rect(x, y, 9, h, hex('#' + c)); a.rect(x, y, 9, 2, hex('#e6ebf5')); a.rect(x + 7, y + 2, 2, h - 2, hex('#585c66')); }
  // the bench with a vice and a printer whose head moves across
  a.rect(34, 84, 150, 18, SH); table(a, 28, 76, 150, 24, WD, 4, 4); a.rect(40, 86, 126, 3, WD[2]);
  a.rect(40, 68, 12, 8, hex('#4a8ad0')); a.rect(40, 68, 12, 1, hex('#8ac0f0')); a.rect(36, 64, 6, 6, hex('#68708c')); a.rect(50, 64, 6, 6, hex('#68708c')); a.rect(42, 66, 8, 1, hex('#a9b2c8'));
  const PR = C('5a6278 3e4458 262a3a'), hd = [0, 5, 10, 16, 10, 5][(f >> 2) % 6], lay = Math.floor((f % 48) / 8);
  a.rect(110, 42, 3, 34, PR[1]); a.rect(147, 42, 3, 34, PR[1]); a.rect(110, 42, 40, 3, PR[0]); a.rect(108, 73, 44, 3, PR[1]); a.rect(108, 75, 44, 1, PR[2]); a.rect(113, 52, 34, 2, PR[2]);
  a.rect(118 + hd, 50, 6, 6, hex('#ff8a4a')); a.put(120 + hd, 56, HLT); a.rect(122, 72 - lay, 16, lay + 1, hex('#5ad8a0')); a.rect(122, 72 - lay, 16, 1, hex('#a0f8d0'));
  a.rect(70, 72, 18, 4, hex('#e8e0d0')); a.rect(70, 75, 18, 1, hex('#b8ae98')); a.line(72, 73, 84, 73, hex('#4a8ad0'));
  // roller door, partly seen at the right edge
  a.rect(196, 62, 44, 36, hex('#8a94a8')); for (let y = 62; y < 98; y += 6) { a.rect(196, y, 44, 1, hex('#c8d0e0')); a.rect(196, y + 5, 44, 1, hex('#5e6a80')); } a.rect(194, 60, 2, 38, hex('#5e6a80'));
  // foreground: a toolbox and a trestle
  a.rect(8, 114, 56, 21, FG); a.rect(8, 114, 56, 2, hex('#3a4254')); a.rect(24, 106, 24, 3, FG); a.rect(24, 108, 3, 6, FG); a.rect(45, 108, 3, 6, FG); a.rect(32, 122, 8, 4, hex('#3a4254'));
  a.rect(180, 116, 60, 5, FG); a.line(190, 120, 182, 134, FG); a.line(191, 120, 183, 134, FG); a.line(198, 120, 206, 134, FG); a.line(199, 120, 207, 134, FG); a.rect(180, 116, 60, 1, hex('#3a4254'));
  return a.px;
}

// an attic: sloping roof, a round window, boxes, a mouse that looks out
function attic(t) {
  const a = new Art(W, H), f = F(t), WL = C('c09a78 a07c60 7c5c4a'), FL = C('9a7050 7c563e 5a3c2e'), FG = hex('#24161c'), RF = C('8a6450 64463a 44302a'), BX = C('e8c088 cca068 a07a48');
  shell(a, WL, FL, 100, { ceil: 0 });
  for (let x = 20; x < W; x += 34) a.rect(x, 0, 1, 100, WL[2]);   // wall boards
  // the light from the round window: the one dithered thing
  quad(a, 34, 108, 132, 100, 130, 200, hex('#d8b890'), true); quad(a, 101, 130, 200, 112, 136, 214, FL[0]);
  disc(a, 120, 36, 15, 15, RF[1]); disc(a, 120, 36, 12, 12, hex('#cfeaf4')); a.rect(109, 36, 23, 12, hex('#e4f4f8')); disc(a, 120, 36, 12, 12, hex('#cfeaf4'), true); a.rect(119, 24, 2, 24, RF[1]); a.rect(108, 35, 24, 2, RF[1]);
  // the roof slopes in from both sides, with a beam along each edge
  quad(a, 0, 0, 100, 62, 0, 0, RF[1]); quad(a, 0, 140, 239, 62, 239, 239, RF[1]); 
  for (let k = 0; k < 4; k++) { a.line(100 - k, 0, 0 - k, 62, k < 1 ? RF[0] : RF[2]); a.line(140 + k, 0, 240 + k, 62, k < 1 ? RF[0] : RF[2]); }
  a.line(40, 8, 10, 26, RF[2]); a.line(200, 8, 228, 24, RF[2]);
  // cobweb in the left corner
  for (const [x, y] of [[62, 24], [58, 34], [50, 32], [70, 18]]) a.line(66, 21, x, y, hex('#e8dcc8')); a.line(58, 34, 50, 32, hex('#e8dcc8')); a.line(62, 24, 70, 18, hex('#e8dcc8'));
  // boxes on the left, one with a mouse in it
  a.rect(14, 96, 76, 8, FL[2]);
  box(a, 8, 72, 34, 28, BX, 3, 2); a.rect(8, 72, 34, 3, hex('#fff0c8')); a.rect(22, 72, 6, 12, hex('#f4e0b0')); 
  box(a, 44, 80, 30, 20, BX, 3, 2); a.rect(54, 86, 10, 6, hex('#f4e0b0')); a.rect(56, 88, 6, 1, BX[2]);
  box(a, 14, 52, 26, 20, C('d8a878 b88858 8c6438'), 3, 2); quad(a, 46, 12, 22, 52, 14, 26, BX[0]); quad(a, 46, 34, 44, 52, 28, 40, BX[1]);
  const up = f % 48 >= 12 && f % 48 < 36; if (up) { a.rect(24, 46, 6, 6, hex('#b8b0c0')); a.put(23, 45, hex('#e8a0b0')); a.put(30, 45, hex('#e8a0b0')); a.put(25, 48, FG); a.put(28, 48, FG); if (f % 8 < 4) a.put(27, 50, hex('#e8a0b0')); }
  // a trunk and a covered lamp on the right
  a.rect(158, 96, 56, 8, FL[2]); const TR = C('6a9a90 487a76 2e5a5c'); box(a, 154, 78, 52, 22, TR, 3, 2); a.rect(154, 78, 52, 7, TR[0]); a.rect(154, 84, 52, 1, TR[2]); for (const x of [162, 194]) a.rect(x, 78, 3, 22, hex('#e0b050')); a.rect(177, 83, 6, 5, hex('#e0b050')); a.put(180, 86, FG);
  a.rect(220, 70, 2, 30, RF[2]); a.rect(214, 98, 14, 2, RF[2]); quad(a, 56, 216, 226, 70, 210, 232, hex('#f0e4d0')); a.rect(210, 70, 23, 1, hex('#c8b8a0')); a.rect(226, 58, 4, 12, hex('#d8cab0'));
  // dust drifting through the light
  for (let i = 0; i < 6; i++) { const st = ((f >> 2) + i * 4) % 12; a.put(122 + i * 11 - (st >> 2), 44 + i * 8 + st, hex('#fff4d8')); }
  // foreground: crates and a rolled rug
  a.rect(0, 112, 50, 23, FG); a.rect(0, 112, 50, 2, hex('#402a30')); a.rect(6, 100, 30, 12, FG); a.rect(6, 100, 30, 1, hex('#402a30')); a.rect(200, 118, 40, 17, FG); disc(a, 200, 126, 8, 8, FG); disc(a, 200, 126, 4, 4, hex('#402a30'));
  return a.px;
}

// a school hallway: a bank of lockers, double doors, a flickering tube
function hallway(t) {
  const a = new Art(W, H), f = F(t), WL = C('fff4d0 f0e0b0 d4c08c'), FL = C('e0d4c0 c8bca8 a89c88'), FG = hex('#2a2c44'), SH = hex('#d4c08c'), LK = C('7ab8e8 4a90cc 2e6aa0');
  shell(a, WL, FL, 100, { planks: 0, ceil: 0 });
  a.rect(0, 0, W, 8, hex('#fffaf0')); a.rect(0, 8, W, 1, SH); const on = f % 48 < 30 || f % 48 >= 38 || f % 4 < 2;
  for (const [x, fl] of [[30, 0], [130, 1]]) { a.rect(x, 2, 50, 4, fl && !on ? hex('#d8d4c0') : hex('#fffde0')); a.rect(x, 6, 50, 1, SH); }
  a.rect(0, 100, W, 3, hex('#f4ece0')); a.rect(0, 112, W, 1, FL[2]); a.rect(0, 103, 150, 4, hex('#d0dce8'));   // the lockers' shine on the floor
  a.rect(0, 26, W, 3, hex('#e0607a')); a.rect(0, 29, W, 1, hex('#a83a58'));   // a painted stripe
  // lockers: vents, a handle each, one open, one with a note that lifts
  a.rect(0, 40, 152, 60, LK[1]); a.rect(0, 40, 152, 2, LK[0]); a.rect(0, 97, 152, 3, LK[2]); a.rect(150, 42, 2, 58, LK[2]);
  for (let i = 0; i < 8; i++) { const x = 4 + i * 18; a.rect(x + 17, 42, 1, 55, LK[2]); a.rect(x, 42, 1, 55, LK[0]); for (let k = 0; k < 3; k++) a.rect(x + 4, 46 + k * 3, 9, 1, LK[2]); a.rect(x + 12, 68, 2, 5, hex('#e6ebf5')); a.rect(x + 12, 72, 2, 1, hex('#68708c')); a.rect(x + 6, 60, 5, 3, hex('#e6ebf5')); }
  a.rect(77, 42, 16, 55, hex('#1e3a5c')); a.rect(79, 62, 12, 2, LK[2]); a.rect(81, 52, 8, 10, hex('#ffd07a')); a.rect(81, 52, 8, 1, HLT); a.rect(80, 66, 10, 14, hex('#e0607a')); quad(a, 42, 93, 98, 97, 93, 98, LK[0]); a.rect(98, 42, 1, 55, LK[2]);
  const flap = (f >> 3) % 3 === 0; a.rect(114, 54, 8, 9, hex('#fffde0')); a.rect(115, 56, 5, 1, SH); a.rect(115, 58, 4, 1, SH); a.put(118, 54, hex('#e0607a')); if (flap) { a.rect(120, 61, 2, 2, LK[1]); a.put(120, 61, hex('#d8d4c0')); }
  // double doors with lit panes
  a.rect(172, 38, 56, 64, SH); const DR = C('f0a070 d07c4c a85a34'); a.rect(166, 32, 58, 68, hex('#fffaf0')); box(a, 169, 35, 26, 65, DR, 2, 0); box(a, 196, 35, 26, 65, DR, 2, 0);
  for (const x of [174, 201]) { a.rect(x, 42, 16, 22, hex('#cfeaf4')); a.rect(x, 42, 16, 1, DR[2]); a.rect(x, 42, 1, 22, DR[2]); quad(a, 44, x + 8, x + 12, 56, x + 2, x + 6, WHITE); } a.rect(190, 68, 3, 6, hex('#e6ebf5')); a.rect(198, 68, 3, 6, hex('#e6ebf5'));
  a.rect(184, 20, 22, 9, hex('#3ab87a')); a.rect(184, 20, 22, 1, hex('#8af0b0')); a.rect(188, 23, 8, 3, WHITE); a.rect(198, 23, 4, 3, WHITE);
  // a bell that shakes
  const rg = f % 48 < 8 ? (f & 1) : 0; disc(a, 160 + rg, 18, 4, 4, hex('#e0607a')); a.put(159 + rg, 16, hex('#ffb0c0')); a.put(160 + rg, 18, FG);
  // foreground: a bin and a wet-floor sign
  quad(a, 108, 8, 40, 134, 12, 36, FG); a.rect(6, 106, 37, 3, FG); a.rect(6, 106, 37, 1, hex('#44486a')); quad(a, 106, 214, 218, 134, 204, 228, FG); quad(a, 112, 215, 217, 124, 212, 220, hex('#44486a'));
  return a.px;
}

// a convention booth: a frame of trusses, a banner wall, two demo screens
function booth(t) {
  const a = new Art(W, H), f = F(t), WL = C('56607e 3e4662 2a3048'), FL = C('d05a6a b04458 8a3048'), FG = hex('#141626'), TR = C('e6ebf5 a9b2c8 68708c');
  shell(a, WL, FL, 100, { planks: 0, ceil: 0 }); a.rect(0, 112, W, 1, FL[2]); a.rect(0, 0, W, 10, WL[2]);
  for (let x = 10; x < W; x += 46) { a.rect(x, 2, 20, 3, hex('#7a84a4')); }                      // hall lights far away
  // the banner wall: calm colour with two big shapes low in one corner
  a.rect(34, 26, 172, 74, hex('#5a4ad0')); a.rect(34, 26, 172, 2, hex('#8a7af0')); a.rect(202, 28, 4, 72, hex('#3e32a0')); a.rect(34, 92, 172, 8, hex('#3e32a0'));
  disc(a, 60, 84, 14, 14, hex('#7a6ae8')); quad(a, 58, 70, 70, 92, 50, 94, hex('#8a7af0')); a.rect(34, 92, 172, 8, hex('#3e32a0'));
  // the truss: two posts and a beam, crossed struts
  const truss = (x, y, w, h) => { a.rect(x, y, w, h, TR[2]); if (w > h) { a.rect(x, y, w, 1, TR[0]); a.rect(x, y + h - 1, w, 1, TR[1]); for (let i = x; i < x + w - 5; i += 6) { a.line(i, y + h - 2, i + 3, y + 1, TR[1]); a.line(i + 3, y + 1, i + 6, y + h - 2, TR[1]); } } else { a.rect(x, y, 1, h, TR[0]); a.rect(x + w - 1, y, 1, h, TR[1]); for (let i = y; i < y + h - 5; i += 6) { a.line(x + 1, i, x + w - 2, i + 3, TR[1]); a.line(x + w - 2, i + 3, x + 1, i + 6, TR[1]); } } };
  truss(26, 16, 7, 84); truss(207, 16, 7, 84); truss(26, 12, 188, 7);
  // three spotlights on the beam take turns
  for (let i = 0; i < 3; i++) { const x = 70 + i * 50, on = (f / 8 | 0) % 3 === i, c = C('ffe08a 8ae8ff ff9ad0')[i]; a.rect(x, 19, 6, 5, FG); a.rect(x + 1, 24, 4, 2, on ? c : hex('#68708c')); if (on) quad(a, 26, x + 1, x + 4, 40, x - 6, x + 11, hex('#6a5ae0'), true); }
  // bunting
  for (let i = 0; i < 12; i++) { const x = 40 + i * 14; quad(a, 30, x, x + 7, 36, x + 3, x + 4, C('ffe08a ff9ad0 8ae8ff')[i % 3]); }
  // table with a cloth, two screens on it
  a.rect(122, 96, 80, 8, hex('#3e32a0')); a.rect(116, 78, 84, 22, hex('#fff4e0')); a.rect(116, 78, 84, 2, WHITE); a.rect(196, 80, 4, 20, hex('#d0c4a8')); for (const x of [130, 152, 176]) a.rect(x, 82, 1, 18, hex('#d0c4a8')); a.rect(144, 84, 22, 10, hex('#ffe08a')); disc(a, 155, 89, 3, 3, hex('#ff9ad0'));
  const MC = C('70789a 484e70 2a3050');
  monitor(a, 122, 52, 34, 22, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#141a3a')); const st = (f >> 2) % 6; a.rect(x, y + h - 5, w, 5, hex('#3ab87a')); a.rect(x + 3 + st * 4, y + h - 10 - [0, 3, 5, 5, 3, 0][st], 4, 5, hex('#ffe08a')); a.rect(x + 20, y + 4, 6, 2, WHITE); });
  monitor(a, 162, 52, 34, 22, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#2a1a4a')); for (let i = 0; i < 5; i++) a.rect(x + 3 + i * 5, y + 14 - [6, 10, 4, 8, 12][(i + (f >> 3) % 3) % 5], 3, [6, 10, 4, 8, 12][(i + (f >> 3) % 3) % 5], hex('#ff9ad0')); });
  // a tall flag banner at the left
  a.rect(54, 44, 2, 56, TR[1]); a.rect(56, 44, 18, 44, hex('#ffe08a')); a.rect(56, 44, 18, 1, HLT); a.rect(72, 45, 2, 43, hex('#e0a92e')); disc(a, 64, 56, 4, 4, hex('#5a4ad0')); a.rect(60, 66, 9, 2, hex('#5a4ad0')); a.rect(60, 70, 6, 2, hex('#5a4ad0')); a.rect(48, 98, 14, 2, TR[2]);
  // foreground: visitors' heads and a rope post
  for (const [x, r] of [[20, 11], [58, 9], [222, 12]]) { disc(a, x, 120, r, r, FG); a.rect(x - r - 7, 130, r * 2 + 14, 5, FG); } a.rect(10, 106, 20, 6, FG);
  a.rect(100, 112, 3, 23, FG); disc(a, 101, 110, 3, 3, FG); a.line(103, 114, 140, 122, FG); a.line(140, 122, 178, 114, FG); a.rect(176, 112, 3, 23, FG); disc(a, 177, 110, 3, 3, FG);
  return a.px;
}

// a rooftop room at dusk: one huge window over the city
function rooftop(t) {
  const a = new Art(W, H), f = F(t), WL = C('5a4a7a 40335e 2a2144'), FL = C('6a4a60 50364c 382438'), FG = hex('#120c1e');
  shell(a, WL, FL, 100, { ceil: 6 });
  // the window wall: sky in bands with dithered joins, the one dither here
  const SK = C('3a2a6a 6a3a8a b04a8a f07a7a ffb86a');
  a.rect(8, 10, 224, 78, WL[2]); let y = 12; [16, 14, 14, 14, 16].forEach((h, i) => { a.rect(10, y, 220, h, SK[i]); if (i) dz(a, 10, y, 220, 2, SK[i - 1]); y += h; });
  { const s = new Art(220, 74); skyline(s, 220, 74, 40, f, C('241a44 3a2a60 ffd27a 34285a'), 12, 9); a.stamp(s, 10, 12); }
  for (let i = 0; i < 9; i++) if (((f >> 3) + i * 5) % 6) a.put(14 + Math.floor(hash(i, 9) * 210), 14 + Math.floor(hash(i, 13) * 12), hex('#e8dcff'));
  disc(a, 172, 26, 5, 5, hex('#fff0c8'));
  // two aerials with red lights, a plane crossing
  a.rect(64, 30, 1, 14, hex('#241a44')); a.put(64, 29, (f >> 3) % 2 ? hex('#ff5a6a') : hex('#7a2a3a')); a.rect(148, 34, 1, 12, hex('#241a44')); a.put(148, 33, (f >> 3) % 2 ? hex('#7a2a3a') : hex('#ff5a6a'));
  const px = 20 + (f % 48) * 4; if (px < 226) { a.put(px, 20, f % 4 < 2 ? WHITE : hex('#ff5a6a')); a.put(px - 1, 20, hex('#8a7ab0')); }
  for (const x of [8, 82, 156, 230]) { a.rect(x, 10, 2, 78, WL[0]); } a.rect(8, 10, 224, 2, WL[0]); a.rect(8, 86, 224, 3, WL[0]); a.rect(8, 89, 224, 1, WL[2]);
  fairy(a, 8, 231, 12, 6, f, C('ffe27a ff9ad0 8ae8ff'), hex('#2a2144'), hex('#6a5a8a'));
  // a low couch, a floor lamp, a telescope
  const SF = C('f08a8a d0606e 9a3e58'); a.rect(30, 98, 84, 6, FL[2]);
  a.rect(26, 74, 82, 14, SF[1]); a.rect(26, 74, 82, 2, SF[0]); a.rect(106, 76, 2, 12, SF[2]); a.rect(22, 82, 90, 10, SF[0]); a.rect(22, 91, 90, 1, SF[1]); a.rect(22, 92, 90, 8, SF[2]); a.rect(66, 82, 1, 10, SF[1]);
  a.rect(34, 76, 12, 8, hex('#ffe08a')); a.rect(44, 77, 2, 7, hex('#e0a92e')); a.rect(88, 77, 12, 7, hex('#8ae8ff')); a.rect(98, 78, 2, 6, hex('#4aa8c8'));
  a.line(176, 100, 184, 76, hex('#9a94b8')); a.line(192, 100, 184, 76, hex('#9a94b8')); a.line(184, 100, 184, 76, hex('#68608a')); quad(a, 64, 190, 196, 76, 176, 184, hex('#e6ebf5')); quad(a, 70, 186, 190, 76, 180, 184, hex('#a9b2c8')); a.rect(174, 75, 4, 4, hex('#68708c'));
  plant(a, 132, 100, 1, C('ffd0a0 e0a070 a06a48'), C('8ae0a0 4aa878 2a7058')); plant(a, 214, 100, 0, C('ffd0a0 e0a070 a06a48'), C('8ae0a0 4aa878 2a7058'));
  a.rect(120, 110, 70, 10, hex('#8a5a8a')); a.rect(120, 110, 70, 1, hex('#b07ab0')); a.rect(120, 119, 70, 1, FL[2]);
  // foreground: big leaves and a low table with a cup
  fgLeaves(a, 12, 116, FG); a.rect(0, 128, 44, 7, FG); a.rect(186, 122, 54, 13, FG); a.rect(186, 122, 54, 2, hex('#2a1c3a')); a.rect(204, 114, 10, 8, FG); a.rect(214, 116, 3, 4, FG);
  return a.px;
}


// =====================================================================================
// STUDIO STAGES: plain, calm, made for putting things on
// =====================================================================================

// a stage: red curtains, a spotlight on the boards, footlights
function stageCurtains(t) {
  const a = new Art(W, H), f = F(t), WL = C('4a3058 33203e 22142c'), FL = C('d89a60 b87840 8a5428'), FG = hex('#160c18'), CU = C('e0505a b03048 7a1c38');
  shell(a, WL, FL, 92, { ceil: 0 });
  // the spotlight: a beam (the one dither), a lit round on the wall and on the boards
  const sx = 120 + [0, 2, 0, -2][(f / 12 | 0) % 4];
  quad(a, 0, 150, 160, 91, sx - 34, sx + 34, WL[0], true); disc(a, sx, 100, 44, 7, hex('#f4c080'));
  // curtains drawn to each side, a scalloped valance along the top
  for (const [x0, dir] of [[0, 1], [239, -1]]) for (let i = 0; i < 7; i++) { const x = x0 + dir * i * 7 - (dir < 0 ? 6 : 0), h = 96 - i * 2 - (i > 4 ? (i - 4) * 14 : 0); a.rect(x, 0, 7, h, CU[1]); a.rect(x + (dir > 0 ? 0 : 5), 0, 2, h, CU[0]); a.rect(x + (dir > 0 ? 5 : 0), 0, 2, h, CU[2]); }
  a.rect(34, 60, 8, 4, hex('#ffd27a')); a.rect(198, 60, 8, 4, hex('#ffd27a')); a.rect(34, 63, 8, 1, hex('#c08a2a')); a.rect(198, 63, 8, 1, hex('#c08a2a'));
  a.rect(0, 0, W, 10, CU[1]); a.rect(0, 0, W, 2, CU[0]); for (let x = 0; x < W; x += 20) { disc(a, x + 10, 10, 10, 6, CU[1]); disc(a, x + 10, 14, 6, 2, CU[2]); } a.rect(0, 9, W, 1, CU[2]); for (let x = 0; x < W; x += 20) a.rect(x - 1, 10, 2, 5, hex('#ffd27a'));
  // foreground: the front of the stage with footlights that twinkle
  a.rect(0, 120, W, 15, FG); a.rect(0, 120, W, 2, hex('#3a2230'));
  for (let i = 0; i < 8; i++) { const x = 14 + i * 30; disc(a, x, 120, 6, 5, FG); a.rect(x - 2, 114, 5, 2, ((f >> 3) + i) % 3 ? HLT : hex('#c09a50')); }
  return a.px;
}

// a flat colour studio: a floor line, a soft shadow, two lamps on stands
function studioFlat(t) {
  const a = new Art(W, H), f = F(t), WL = C('ffe89a ffd86a f0bc48'), FL = C('f4c050 e8a83a c88a28'), FG = hex('#4a2c1e');
  a.rect(0, 0, W, 92, WL[1]); a.rect(0, 92, W, 43, FL[1]); a.rect(0, 92, W, 1, FL[0]); a.rect(0, 93, W, 1, FL[2]);
  quad(a, 0, 0, 90, 91, 0, 30, WL[0]);                                      // light across the wall from the left lamp
  disc(a, 124, 112, 46, 7, FL[2], true); disc(a, 124, 112, 30, 4, FL[2]);   // the soft floor shadow
  a.rect(70, 124, 8, 2, WHITE); a.rect(73, 121, 2, 8, WHITE);               // a tape cross
  // a softbox on a stand, middle distance
  const LT = C('8a7a70 64544c 42342e'); a.rect(210, 56, 2, 42, LT[1]); a.line(210, 96, 202, 102, LT[1]); a.line(211, 96, 219, 102, LT[1]); a.rect(198, 26, 26, 32, LT[2]); a.rect(196, 28, 22, 28, f % 48 < 40 || f % 4 < 2 ? WHITE : hex('#ffe8a8')); a.rect(196, 28, 22, 1, LT[0]); a.rect(196, 41, 22, 1, hex('#f0dca0')); a.rect(206, 28, 1, 28, hex('#f0dca0'));
  a.line(212, 100, 236, 108, LT[2]); a.line(236, 108, 239, 108, LT[2]);
  for (let i = 0; i < 5; i++) { const st = ((f >> 2) + i * 5) % 12; a.put(20 + i * 9 + (st & 1), 14 + i * 11 + st, WHITE); }   // dust in the light
  // foreground: a near fresnel lamp with barn doors on its tripod, a flight case
  for (const [x0, y0, x1, y1] of [[24, 131, 52, 126], [52, 126, 88, 131], [88, 131, 118, 134]]) { a.line(x0, y0, x1, y1, FG); a.line(x0, y0 + 1, x1, y1 + 1, FG); }   // its cable on the floor
  rimmed(a, hex('#a8744a'), (s) => {
    s.rect(6, 16, 26, 28, FG); s.rect(4, 18, 2, 24, FG); s.rect(2, 22, 2, 16, FG); s.rect(32, 13, 4, 34, FG);                   // the drum, its rounded back, the lens ring
    for (let k = 0; k < 3; k++) { s.line(36, 13 + k, 52, 3 + k, FG); s.line(36, 44 + k, 52, 54 + k, FG); }                       // barn doors, top and bottom
    s.rect(9, 44, 3, 8, FG); s.rect(26, 44, 3, 8, FG); s.rect(9, 50, 20, 3, FG);                                                 // the yoke
    s.rect(17, 53, 4, 82, FG); s.rect(15, 64, 8, 4, FG); s.rect(15, 108, 8, 4, FG);                                              // the stand and its collars
    for (let k = 0; k < 2; k++) { s.line(17 + k, 112, 2 + k, 135, FG); s.line(20 + k, 112, 35 + k, 135, FG); }                   // tripod legs
  });
  a.rect(36, 17, 2, 26, hex('#fff6d0')); for (const x of [10, 14, 18]) a.rect(x, 21, 1, 18, hex('#6e4836'));
  a.put(26, 38, f % 12 < 6 ? hex('#ff5a4a') : hex('#8a3024')); a.rect(25, 22, 2, 2, hex('#7affb0'));
  a.rect(176, 116, 64, 19, FG); a.rect(176, 116, 64, 2, hex('#6e4836')); a.rect(204, 124, 10, 4, hex('#6e4836')); a.rect(180, 120, 3, 3, hex('#6e4836')); a.rect(233, 120, 3, 3, hex('#6e4836'));
  return a.px;
}

// a pedestal under a beam of light
function pedestal(t) {
  const a = new Art(W, H), f = F(t), WL = C('2e5a66 1f4450 14323c'), FL = C('2a4a58 1e3a46 142a34'), FG = hex('#08141a'), ST = C('f0f4e8 c4ccc0 8e9a98');
  shell(a, WL, FL, 96, { planks: 0, ceil: 0 }); a.rect(0, 92, W, 4, WL[2]);
  quad(a, 0, 104, 136, 95, 84, 156, WL[0], true); quad(a, 0, 110, 130, 60, 102, 138, hex('#3e7080'));   // the beam: dithered outside, flat inside
  quad(a, 60, 102, 138, 95, 96, 144, hex('#3e7080'));
  disc(a, 120, 106, 50, 8, hex('#3a6676')); disc(a, 128, 108, 30, 5, FL[2]);
  // the pedestal: cap, shaft with two flutes, base
  a.rect(100, 58, 40, 5, ST[1]); a.rect(100, 58, 40, 1, ST[0]); a.rect(136, 59, 4, 4, ST[2]); a.rect(104, 63, 32, 2, ST[2]);
  a.rect(106, 65, 28, 34, ST[1]); a.rect(106, 65, 4, 34, ST[0]); a.rect(128, 65, 6, 34, ST[2]); a.rect(114, 68, 1, 28, ST[2]); a.rect(121, 68, 1, 28, ST[2]);
  a.rect(102, 99, 36, 3, ST[1]); a.rect(102, 99, 36, 1, ST[0]); a.rect(98, 102, 44, 4, ST[1]); a.rect(136, 103, 6, 3, ST[2]); a.rect(98, 105, 44, 1, ST[2]);
  // a glint above the top, and motes rising in the beam
  const g = (f >> 2) % 6; if (g < 3) { a.put(120, 48, WHITE); if (g === 1) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(120 + dx, 48 + dy, HLT); else for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(120 + dx, 48 + dy, HLT); }
  for (let i = 0; i < 6; i++) { const st = ((f >> 2) + i * 2) % 12; a.put(108 + ((i * 5) % 24) + (st & 1), 52 - st * 4 + (i & 1) * 2 + 40 * (i % 2), hex('#c8f0e8')); }
  // foreground: rope posts either side
  for (const x of [30, 208]) { a.rect(x, 96, 4, 39, FG); disc(a, x + 1, 94, 4, 4, FG); a.rect(x - 5, 132, 14, 3, FG); a.put(x, 92, hex('#24404a')); }
  a.line(0, 112, 30, 102, FG); a.line(0, 113, 30, 103, FG); a.line(212, 102, 239, 112, FG); a.line(212, 103, 239, 113, FG);
  return a.px;
}

// a wall of long shelves, nearly bare
function shelfWall(t) {
  const a = new Art(W, H), f = F(t), WL = C('f0c4b0 e4a898 c88878'), FL = C('c09878 a47c60 84604a'), FG = hex('#3c2030'), SH = hex('#cc8e7e'), WD = C('fff4e0 f0dcc0 c4a888');
  shell(a, WL, FL, 104, { base: C('fff4e0 f0dcc0 c4a888'), ceil: 3 });
  for (const y of [30, 56, 82]) shelf(a, 16, y, 208, WD, SH);
  // top shelf: books at the left end, a plant at the right
  books(a, 22, 18, 30, 12, C('e0607a 5a9ad0 f0c060 5ab890'), SH, 6); a.rect(54, 26, 14, 4, hex('#5a9ad0')); a.rect(54, 26, 14, 1, hex('#a0d0f0')); plant(a, 198, 30, 3, C('ffffff e6e0d4 b8ae98'), C('8ae07a 58b860 3a8a50'));
  // middle shelf: a lamp whose blobs rise, a small clock
  a.rect(28, 52, 10, 4, hex('#68708c')); a.rect(28, 52, 10, 1, hex('#a9b2c8')); a.rect(29, 36, 8, 16, hex('#ffb0d0')); a.rect(29, 36, 2, 16, hex('#ffd8e8')); a.rect(30, 33, 6, 3, hex('#68708c')); const bl = (f >> 3) % 6; a.rect(31, 48 - bl * 2, 3, 3, hex('#e0407a')); a.rect(33, 38 + bl * 2, 2, 2, hex('#e0407a'));
  clock(a, 200, 47, 7, f, [hex('#5a4a5a'), WHITE, hex('#5a4a5a'), hex('#ff5a4a')]); a.rect(196, 54, 9, 2, hex('#5a4a5a'));
  // bottom shelf: a cactus, a picture leaning, a small cup
  plant(a, 24, 82, 2, C('ffd07a e0a040 a87020'), C('8ae0a0 4aa878 2a7058')); a.rect(184, 66, 18, 16, WD[0]); a.rect(186, 68, 14, 12, hex('#5a9ad0')); disc(a, 193, 73, 2, 2, hex('#ffd07a')); a.rect(186, 77, 14, 3, hex('#5ab890')); a.rect(200, 67, 2, 15, WD[2]);
  mug(a, 210, 82, C('ffffff f0e8d8 c8c0b0'), f);
  // foreground: the back of a sofa and a lamp
  rimmed(a, hex('#85566c'), (s) => {
    for (const x of [16, 70]) { s.rect(x + 5, 105, 42, 1, FG); s.rect(x + 2, 106, 48, 1, FG); s.rect(x + 1, 107, 50, 1, FG); s.rect(x, 108, 52, 6, FG); }   // two cushion humps
    s.rect(16, 113, 106, 22, FG);
    for (const x of [2, 122]) { s.rect(x + 3, 114, 8, 1, FG); s.rect(x + 1, 115, 12, 1, FG); s.rect(x, 116, 14, 19, FG); }                                 // rounded arms
  });
  a.rect(68, 113, 2, 22, hex('#2a1422')); a.rect(15, 118, 1, 17, hex('#2a1422')); a.rect(122, 118, 1, 17, hex('#2a1422'));
  a.rect(214, 84, 3, 51, FG); quad(a, 70, 208, 222, 86, 200, 230, FG); a.rect(200, 86, 31, 1, f % 48 < 46 ? hex('#ffd07a') : hex('#c09a50'));
  return a.px;
}

// a cork board with a few notes pinned at its edges
function corkBoard(t) {
  const a = new Art(W, H), f = F(t), WL = C('a8d4d8 88bcc4 689ca8'), FG = hex('#243040'), CK = C('e8b878 d49c58 b07c3c'), WD = C('fff4e0 f0dcc0 c0a888'), SH = hex('#70a4b0');
  a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 3, WL[2]);
  a.rect(24, 18, 200, 100, SH); a.rect(18, 12, 204, 100, WD[1]); a.rect(18, 12, 204, 1, WD[0]); a.rect(220, 13, 2, 99, WD[2]); a.rect(18, 110, 204, 2, WD[2]);
  a.rect(22, 16, 196, 92, CK[1]); a.rect(22, 16, 196, 1, CK[2]); a.rect(22, 16, 1, 92, CK[2]);
  for (const [x, y] of [[60, 30], [140, 24], [96, 70], [176, 84], [44, 92], [124, 100], [200, 44], [84, 48]]) { a.put(x, y, CK[2]); a.put(x + 1, y, CK[0]); }   // flecks of cork
  const note = (x, y, w, h, c, d, pin) => { a.rect(x + 1, y + 1, w, h, CK[2]); a.rect(x, y, w, h, c); for (let i = 0; i < 3 && i * 3 + 5 < h; i++) a.rect(x + 2, y + 4 + i * 3, w - 4 - (i & 1) * 3, 1, d); a.rect(x + (w >> 1) - 1, y - 1, 2, 2, pin); a.put(x + (w >> 1) - 1, y - 1, WHITE); };
  note(28, 22, 20, 18, hex('#fff08a'), hex('#c8a83a'), hex('#e0405a')); note(52, 26, 16, 14, hex('#ffb0c8'), hex('#c0607a'), hex('#4a8ad0'));
  note(190, 22, 22, 26, WHITE, hex('#a8b4c0'), hex('#e0405a')); note(186, 80, 26, 20, hex('#a0e8c0'), hex('#4aa878'), hex('#ffd04a'));
  // a photo whose corner lifts, a string between two pins
  a.rect(31, 75, 26, 24, CK[2]); a.rect(30, 74, 26, 24, WHITE); a.rect(32, 76, 22, 16, hex('#6ab8e0')); disc(a, 38, 81, 2, 2, hex('#fff08a')); quad(a, 84, 44, 44, 91, 34, 53, hex('#4aa878')); a.rect(42, 73, 2, 2, hex('#4a8ad0'));
  if ((f >> 3) % 3 === 0) { a.rect(53, 95, 3, 3, CK[1]); a.put(53, 95, hex('#d0d8e0')); a.put(54, 94, hex('#d0d8e0')); a.put(52, 96, hex('#d0d8e0')); }
  a.line(61, 28, 110, 34, hex('#e0405a')); a.line(110, 34, 188, 24, hex('#e0405a')); a.rect(109, 33, 2, 2, hex('#ffd04a'));
  fairy(a, 0, 239, 2, 6, f, C('fff08a ffb0c8 a0e8c0'), hex('#486878'), hex('#689ca8'));
  // foreground: a desk edge with a pot of pencils and a lamp head
  a.rect(0, 124, W, 11, FG); a.rect(0, 124, W, 2, hex('#3c4c60')); a.rect(20, 110, 14, 14, FG); a.line(23, 110, 20, 98, FG); a.line(27, 110, 28, 96, FG); a.line(31, 110, 35, 100, FG); a.rect(27, 95, 2, 2, hex('#ffd04a'));
  a.rect(198, 120, 20, 4, FG); a.line(208, 120, 216, 102, FG); a.line(209, 120, 217, 102, FG); quad(a, 96, 206, 216, 104, 198, 222, FG); 
  return a.px;
}

// a blueprint wall: a grid, a few drafted shapes, a line being drawn
function blueprint(t) {
  const a = new Art(W, H), f = F(t), BL = C('4a86d8 2f68be 2050a0'), LN = hex('#6aa0e8'), CH = hex('#e8f4ff'), FG = hex('#0e1c3c');
  a.rect(0, 0, W, H, BL[1]);
  for (let x = 0; x < W; x += 8) a.rect(x, 0, 1, H, x % 40 === 0 ? LN : BL[0]); for (let y = 7; y < H; y += 8) a.rect(0, y, W, 1, (y - 7) % 40 === 0 ? LN : BL[0]);
  for (let x = 0; x < W; x += 40) for (let y = 7; y < H; y += 40) a.put(x, y, CH);
  // top left: a drafted wheel with its centre lines
  for (const r of [16, 15]) disc(a, 40, 39, r, r, r === 16 ? CH : BL[1]);
  disc(a, 40, 39, 5, 5, CH); disc(a, 40, 39, 4, 4, BL[1]); for (let k = 18; k < 64; k += 4) { a.rect(k, 39, 2, 1, CH); a.rect(40, k - 1, 1, 2, CH); }
  // bottom right: a block with a measured side and a title box
  a.rect(168, 84, 50, 1, CH); a.rect(168, 84, 1, 24, CH); a.rect(218, 84, 1, 25, CH); a.rect(168, 108, 50, 1, CH); a.line(168, 84, 182, 74, CH); a.line(218, 84, 232, 74, CH); a.rect(182, 74, 51, 1, CH); a.rect(232, 74, 1, 24, CH); a.line(218, 108, 232, 98, CH);
  a.rect(168, 114, 50, 1, LN); a.rect(168, 112, 1, 5, LN); a.rect(218, 112, 1, 5, LN); a.rect(190, 112, 8, 1, CH);
  a.rect(176, 12, 54, 18, BL[2]); a.rect(176, 12, 54, 1, CH); a.rect(176, 29, 54, 1, CH); a.rect(176, 12, 1, 18, CH); a.rect(229, 12, 1, 18, CH); a.rect(180, 16, 24, 2, CH); a.rect(180, 21, 40, 1, LN); a.rect(180, 24, 30, 1, LN);
  // a dashed line that marches, and a cross cursor at its end that blinks
  const st = (f >> 1) % 6; for (let x = 60; x < 160; x++) if ((x - st + 600) % 6 < 3) a.put(x, 39 + Math.round((x - 60) * 0.45), CH);
  if (f % 12 < 8) { a.rect(157, 84, 7, 1, HLT); a.rect(160, 81, 1, 7, HLT); }
  // foreground: the edge of a drawing table, rolled plans, a set square
  quad(a, 118, 0, 110, 134, 0, 150, FG); a.line(0, 118, 110, 118, hex('#24386a')); for (const [x, w] of [[10, 44], [24, 52]]) { a.rect(x, 106 + (x > 10 ? 5 : 0), w, 6, FG); a.rect(x, 106 + (x > 10 ? 5 : 0), w, 1, hex('#24386a')); }
  quad(a, 96, 84, 84, 117, 84, 108, FG); quad(a, 106, 88, 88, 113, 88, 94, BL[1]);
  return a.px;
}

// a dark room corner: a neon ring on one wall, a neon triangle on the other
function neonCorner(t) {
  const a = new Art(W, H), f = F(t), FG = hex('#08060f'), LW = hex('#191330'), RW = hex('#2e2452'), FLR = hex('#1f1838'), EDGE = hex('#0d0a1a'), LN = hex('#2c2350'), PK = hex('#ff5ab8'), CY = hex('#5af0ff'), CLIP = hex('#68608a');
  const flick = f % 48 < 34 || f % 48 >= 40 || f % 2, cOn = f % 48 < 20 || f % 48 >= 24;
  const CX = 84, CB = 92, ly = (x) => CB + Math.round((CX - x) * 24 / 84), ry = (x) => CB + Math.round((x - CX) * 14 / 155);
  // floor, then the two walls: the left one in shadow, the right one lighter
  a.rect(0, 0, W, H, FLR);
  for (let x = 0; x < W; x++) { const b = x < CX ? ly(x) : ry(x); a.rect(x, 0, 1, b, x < CX ? LW : RW); a.rect(x, b - 3, 1, 3, x < CX ? EDGE : hex('#211a40')); a.put(x, b - 4, x < CX ? hex('#241c44') : hex('#40346c')); a.put(x, b, EDGE); }
  a.rect(CX, 0, 1, CB, EDGE); a.rect(CX + 1, 0, 1, CB - 4, hex('#40346c'));
  // the neon's light on walls and floor: flat inside, a dithered fringe (the one dithered thing)
  if (flick) { disc(a, 40, 46, 28, 34, hex('#3e1f58'), true); disc(a, 40, 46, 21, 27, hex('#3e1f58')); disc(a, 38, 122, 32, 7, hex('#43225c'), true); disc(a, 38, 122, 22, 4, hex('#43225c')); }
  if (cOn) { disc(a, 136, 52, 38, 31, hex('#2a4478'), true); disc(a, 136, 52, 29, 23, hex('#2a4478')); disc(a, 138, 112, 36, 6, hex('#25406c'), true); disc(a, 138, 112, 25, 3, hex('#25406c')); }
  // floor lines running out from the corner, and two rows that follow the walls
  for (const ex of [-150, -40, 30, 84, 150, 240, 420]) { const k = 0.22; a.line(Math.round(CX + (ex - CX) * k), Math.round(CB + (134 - CB) * k), ex, 134, LN); }
  for (const d of [13, 30]) { a.line(0, ly(0) + d * 2, CX, CB + d, LN); a.line(CX, CB + d, 239, ry(239) + Math.round(d * 1.6), LN); }
  // left wall: a pink ring
  const pk = flick ? PK : hex('#6a2a5a');
  disc(a, 40, 46, 13, 19, pk); if (flick) disc(a, 40, 46, 12, 18, hex('#ffd0ec')); disc(a, 40, 46, 11, 17, pk); disc(a, 40, 46, 10, 16, flick ? hex('#3e1f58') : LW);
  a.rect(38, 24, 5, 2, CLIP); a.rect(38, 66, 5, 2, CLIP); a.line(40, 68, 40, ly(40) - 5, EDGE);
  // right wall: a blue triangle
  const cc = cOn ? CY : hex('#2a6a7a');
  for (let k = -1; k <= 1; k++) { a.line(114 + k, 70, 136 + k, 28, cc); a.line(136 + k, 28, 158 + k, 70, cc); } a.rect(113, 69, 47, 3, cc);
  if (cOn) { a.line(114, 70, 136, 28, WHITE); a.line(136, 28, 158, 70, WHITE); a.rect(114, 70, 45, 1, WHITE); }
  a.rect(134, 25, 5, 2, CLIP); a.rect(111, 70, 2, 4, CLIP); a.rect(160, 70, 2, 4, CLIP);
  // a cable down to a small box with a light
  a.line(161, 74, 164, 90, EDGE); a.rect(160, 90, 12, 8, hex('#3a2c60')); a.rect(160, 90, 12, 1, hex('#5a4a88')); a.rect(170, 91, 2, 7, hex('#241c44')); a.put(163, 93, cOn ? hex('#7affb0') : hex('#2a6a4a'));
  // a stool, lit from the left by the blue
  disc(a, 187, 125, 16, 2, EDGE);
  rimmed(a, cOn ? hex('#4a86b4') : hex('#3a2f66'), (s) => {
    s.rect(174, 95, 26, 5, FG); s.rect(176, 100, 22, 1, FG); s.rect(176, 113, 22, 2, FG);
    for (let k = 0; k < 3; k++) { s.line(177 + k, 101, 173 + k, 124, FG); s.line(194 + k, 101, 198 + k, 124, FG); }
  });
  // foreground: a tall plant in a pot
  rimmed(a, hex('#3a2f66'), (s) => {
    for (const [bx, tx, ty] of [[213, 200, 92], [217, 208, 74], [221, 219, 62], [225, 230, 72], [229, 239, 88]]) quad(s, ty, tx, tx, 114, bx - 3, bx + 3, FG);
    s.rect(206, 114, 30, 3, FG); quad(s, 117, 208, 233, 134, 212, 229, FG);
  });
  return a.px;
}

// a grid floor running to a far horizon
function gridFloor(t) {
  const a = new Art(W, H), f = F(t), SK = C('1c1444 3a1c6a 7a2a8a d04a8a ff8a6a'), FG = hex('#0a0618'), HZ = 78;
  let y = 0; [22, 18, 16, 12, 10].forEach((h, i) => { a.rect(0, y, W, h, SK[i]); if (i) dz(a, 0, y, W, 2, SK[i - 1]); y += h; });
  for (let i = 0; i < 14; i++) if (((f >> 3) + i * 5) % 6) a.put(Math.floor(hash(i, 21) * W), Math.floor(hash(i, 25) * 34), hex('#e8dcff'));
  // the sun, cut by dark slits that climb
  disc(a, 120, 70, 22, 22, hex('#ffe08a')); for (let yy = 60; yy <= 78; yy++) for (let x = 96; x < 145; x++) { const p = (yy * W + x) * 4; if (a.px[p] === 255 && a.px[p + 1] === 0xe0 && yy > 64) a.put(x, yy, hex('#ff9a6a')); }
  const sl = (f / 12 | 0) % 4; for (let k = 0; k < 4; k++) { const yy = 56 + k * 6 + (3 - sl); a.rect(96, yy, 50, 1 + (k >> 1), SK[3 + (yy > 66 ? 1 : 0)]); }
  // far hills, then the floor
  for (const [x, w, h] of [[-10, 70, 14], [40, 50, 9], [150, 60, 12], [196, 60, 16]]) quad(a, HZ - h, x + w / 2, x + w / 2, HZ, x, x + w, hex('#2a1450'));
  a.rect(0, HZ, W, H - HZ, hex('#160c30')); a.rect(0, HZ, W, 1, hex('#ff5ab8'));
  for (let i = -12; i <= 12; i++) a.line(120 + i * 8, HZ, 120 + i * 44, H, hex('#7a3aa8'));
  const st = (f >> 1) % 6; for (let k = 0; k < 7; k++) { const d = k + st / 6, yy = HZ + Math.round(1.2 * d * d + 1); if (yy < H) a.rect(0, yy, W, 1, k < 2 ? hex('#7a3aa8') : hex('#c05ad0')); }
  // foreground: two dark pylons with a light on each
  for (const [x, d] of [[10, 1], [229, -1]]) { quad(a, 70, x - 2, x + 2, 134, x - 9, x + 9, FG); a.rect(x - 9, 128, 19, 7, FG); a.rect(x - 1, 67, 2, 3, (f >> 3) % 2 === (d > 0 ? 0 : 1) ? hex('#5af0ff') : hex('#2a6a7a')); }
  return a.px;
}

// a winners' podium with three steps and falling paper
function podium(t) {
  const a = new Art(W, H), f = F(t), WL = C('7ab0f4 5a90e4 4070c8'), FL = C('5078d0 4062b8 304c98'), FG = hex('#141c44'), ST = C('ffffff e8ecf8 b4bcd8');
  a.rect(0, 0, W, 98, WL[1]); a.rect(0, 98, W, 37, FL[1]); a.rect(0, 98, W, 1, FL[0]); a.rect(0, 99, W, 1, FL[2]);
  quad(a, 0, 30, 60, 97, 64, 176, WL[0]); quad(a, 0, 180, 210, 97, 64, 176, WL[0]);   // two lights crossing, flat
  a.rect(70, 100, 112, 6, FL[2]);
  // the steps: second, first, third; each with a gold plate
  for (const [x, y, w, n] of [[66, 76, 36, 2], [102, 62, 38, 1], [140, 84, 36, 3]]) { a.rect(x, y, w, 100 - y, ST[1]); a.rect(x, y, w, 2, ST[0]); a.rect(x, y + 2, w, 1, ST[2]); a.rect(x + w - 3, y + 3, 3, 97 - y, ST[2]); disc(a, x + (w >> 1) - 1, y + 12, 5, 5, hex('#ffd04a')); disc(a, x + (w >> 1) - 1, y + 12, 3, 3, hex('#ffe89a')); for (let i = 0; i < n; i++) a.rect(x + (w >> 1) - n * 2 + 1 + i * 3, y + 10, 1, 5, hex('#b07c14')); }
  a.rect(62, 98, 118, 2, ST[2]);
  // paper falling in held steps
  const PC = C('ffd04a ff7a9a 8af0c0 ffffff');
  for (let i = 0; i < 18; i++) { const st = ((f >> 2) + Math.floor(hash(i, 3) * 12)) % 12, x = 40 + Math.floor(hash(i, 5) * 160) + [0, 1, 0, -1][st % 4], yy = st * 8 + Math.floor(hash(i, 8) * 8) - 4; if (yy < 96) a.rect(x, yy, st & 1 ? 2 : 1, st & 1 ? 1 : 2, PC[i % 4]); }
  // foreground: plants in tubs at each side and a low rail
  for (const [x, fl] of [[8, 1], [231, -1]]) { fgLeaves(a, x, 112, FG, fl); a.rect(x - 12, 124, 26, 11, FG); a.rect(x - 12, 124, 26, 1, hex('#2a3670')); }
  return a.px;
}

// a wall of blank monitors; a few wake up
function monitorWall(t) {
  const a = new Art(W, H), f = F(t), WL = C('3a4458 2a3242 1c2230'), FG = hex('#0a0e16'), MC = C('5a6478 3e4658 262c3a'), OFF = hex('#141a24');
  a.rect(0, 0, W, 104, WL[1]); a.rect(0, 0, W, 4, WL[2]); a.rect(0, 104, W, 31, hex('#222a38')); a.rect(0, 104, W, 1, WL[0]); a.rect(0, 112, W, 1, WL[2]);
  a.rect(14, 12, 216, 86, WL[2]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const x = 16 + c * 42, y = 12 + r * 28, k = r * 5 + c;
    a.rect(x, y, 40, 26, MC[1]); a.rect(x, y, 40, 1, MC[0]); a.rect(x + 39, y + 1, 1, 25, MC[2]); a.rect(x, y + 25, 40, 1, MC[2]);
    const sx = x + 2, sy = y + 2, sw = 36, sh = 21; a.rect(sx, sy, sw, sh, OFF); a.rect(sx + 26, sy + 2, 6, 1, hex('#222c3c')); a.rect(sx + 30, sy + 3, 2, 1, hex('#222c3c'));
    a.put(x + 36, y + 24, k === 7 || k === 3 || k === 11 ? hex('#7affb0') : hex('#5a2a30'));
    if (k === 7) { a.rect(sx, sy, sw, sh, hex('#101c30')); a.rect(sx + 3, sy + 3, 10, 1, hex('#7affb0')); if (f % 12 < 6) a.rect(sx + 3, sy + 6, 3, 1, hex('#7affb0')); }
    if (k === 3) { const on = f % 48 < 24; if (on) { const CB = C('e8e8e8 ffe04a 5ae0e0 5ad05a e05ad0 e05a5a 5a5ae0'); for (let i = 0; i < 7; i++) a.rect(sx + 1 + i * 5, sy + 1, 5, sh - 2, CB[i]); } }
    if (k === 11) { const ph = (f >> 1) % 4; a.rect(sx, sy, sw, sh, hex('#2a3242')); for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) if (hash(i + ph * 17, j + 3) > 0.5) a.rect(sx + i * 4, sy + j * 4 + 1, 4, 3, hex('#8a94a8')); a.rect(sx, sy + ((f >> 1) % 6) * 3, sw, 1, hex('#c8d0e0')); }
  }
  // foreground: a control desk and a chair
  a.rect(0, 118, W, 17, FG); a.rect(0, 118, W, 2, hex('#1c2432')); quad(a, 110, 30, 96, 118, 24, 102, FG); for (let i = 0; i < 6; i++) a.put(40 + i * 9, 114, ((f >> 3) + i) % 3 ? hex('#ffb84a') : hex('#5a4020'));
  a.rect(150, 98, 32, 37, FG); disc(a, 166, 98, 16, 6, FG); a.rect(156, 104, 20, 1, hex('#1c2432'));
  return a.px;
}

export const PIECES = [
  { id: 'ra-dev-night', name: 'Dev desk at night', kind: 'rooms', w: W, h: H, draw: devNight, at: 2 },
  { id: 'ra-office-morning', name: 'Morning home office', kind: 'rooms', w: W, h: H, draw: officeMorning },
  { id: 'ra-bedroom', name: 'Cosy bedroom', kind: 'rooms', w: W, h: H, draw: bedroom },
  { id: 'ra-dorm', name: 'Messy dorm', kind: 'rooms', w: W, h: H, draw: dorm },
  { id: 'ra-arcade', name: 'Arcade hall', kind: 'rooms', w: W, h: H, draw: arcadeHall },
  { id: 'ra-game-shop', name: 'Game shop', kind: 'rooms', w: W, h: H, draw: gameShop },
  { id: 'ra-classroom', name: 'Classroom', kind: 'rooms', w: W, h: H, draw: classroom },
  { id: 'ra-lecture', name: 'Lecture stage', kind: 'rooms', w: W, h: H, draw: lecture },
  { id: 'ra-server-room', name: 'Server room', kind: 'rooms', w: W, h: H, draw: serverRoom },
  { id: 'ra-cubicles', name: 'Cubicle office', kind: 'rooms', w: W, h: H, draw: cubicles },
  { id: 'ra-stream-room', name: 'Streaming room', kind: 'rooms', w: W, h: H, draw: streamRoom, at: 2 },
  { id: 'ra-living-room', name: 'Living room', kind: 'rooms', w: W, h: H, draw: livingRoom },
  { id: 'ra-kitchen', name: 'Kitchen', kind: 'rooms', w: W, h: H, draw: kitchen },
  { id: 'ra-cafe', name: 'Cafe counter', kind: 'rooms', w: W, h: H, draw: cafe },
  { id: 'ra-library', name: 'Library', kind: 'rooms', w: W, h: H, draw: library },
  { id: 'ra-workshop', name: 'Maker garage', kind: 'rooms', w: W, h: H, draw: workshop },
  { id: 'ra-attic', name: 'Attic', kind: 'rooms', w: W, h: H, draw: attic },
  { id: 'ra-hallway', name: 'School hallway', kind: 'rooms', w: W, h: H, draw: hallway },
  { id: 'ra-booth', name: 'Convention booth', kind: 'rooms', w: W, h: H, draw: booth },
  { id: 'ra-rooftop', name: 'Rooftop room', kind: 'rooms', w: W, h: H, draw: rooftop },
  { id: 'ra-stage-curtains', name: 'Curtain stage', kind: 'rooms', w: W, h: H, draw: stageCurtains },
  { id: 'ra-studio-flat', name: 'Flat colour studio', kind: 'rooms', w: W, h: H, draw: studioFlat },
  { id: 'ra-pedestal', name: 'Pedestal and beam', kind: 'rooms', w: W, h: H, draw: pedestal },
  { id: 'ra-shelf-wall', name: 'Shelf wall', kind: 'rooms', w: W, h: H, draw: shelfWall },
  { id: 'ra-cork-board', name: 'Cork board', kind: 'rooms', w: W, h: H, draw: corkBoard },
  { id: 'ra-blueprint', name: 'Blueprint wall', kind: 'rooms', w: W, h: H, draw: blueprint },
  { id: 'ra-neon-corner', name: 'Neon corner', kind: 'rooms', w: W, h: H, draw: neonCorner },
  { id: 'ra-grid-floor', name: 'Grid floor horizon', kind: 'rooms', w: W, h: H, draw: gridFloor },
  { id: 'ra-podium', name: 'Podium', kind: 'rooms', w: W, h: H, draw: podium },
  { id: 'ra-monitor-wall', name: 'Monitor wall', kind: 'rooms', w: W, h: H, draw: monitorWall },
];

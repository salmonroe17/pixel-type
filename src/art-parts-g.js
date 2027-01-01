// Six of the rooms in art-rooms-a.js, pulled apart into pieces: the arcade hall, the game shop,
// the classroom, the lecture stage, the server room and the cubicle office.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists, back to front, where
// each piece sits so that stacking them gives the original picture again.
// Nothing in these rooms travels, so placeAt only shifts time: an entry may carry `dt` (seconds)
// to play its piece on a different beat.
import { Art, hex, hash, ART_FPS, HLT } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const WHITE = hex('#ffffff'), INKISH = hex('#1a1226');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
// Drawing stops at the frame's edge unless the piece clears `clip` (a head that runs past the
// edge is kept whole, so it can be used anywhere).
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; this.clip = [0, 0, W - 1, H - 1]; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (k && (x < k[0] || y < k[1] || x > k[2] || y > k[3])) return; super.put(x - this.ox, y - this.oy, c, a); }
}
// clear whatever `fn` would have drawn
const erase = (a, fn) => { const b = new Off(a.w, a.h, a.ox, a.oy); b.clip = a.clip; fn(b); for (let i = 3; i < b.px.length; i += 4) if (b.px[i]) a.px.fill(0, i - 3, i + 1); };

// ---------- the shared shapes, copied from art-rooms-a.js ----------
const dz = (a, x, y, w, h, c, ph = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + y + j + ph) & 1) a.put(x + i, y + j, c); };
const quad = (a, y0, l0, r0, y1, l1, r1, c, dither) => {
  for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0), l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k); for (let x = l; x <= r; x++) if (!dither || ((x + y) & 1)) a.put(x, y, c); }
};
const disc = (a, cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1) a.put(cx + x, cy + y, c); };
const box = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// the floor half of the room shell: the slab, its top line and, if asked, the plank seams
function slab(a, fl, fy, planks) {
  a.rect(0, fy, W, H - fy, fl[1]); a.rect(0, fy, W, 1, fl[2]);
  if (planks) {
    for (const d of [7, 17, 30]) a.rect(0, fy + d, W, 1, fl[2]);
    for (const [x, d, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8]]) a.rect(x, fy + d, 1, n, fl[2]);
  }
}
// the whole shell: wall, ceiling strip, skirting, and the floor under it so the piece is opaque
function shell(a, wall, fl, fy, o = {}) {
  a.rect(0, 0, W, fy, wall[1]);
  if (o.ceil !== 0) a.rect(0, 0, W, o.ceil || 4, wall[2]);
  slab(a, fl, fy, o.planks !== 0);
  if (o.base) { a.rect(0, fy - 4, W, 4, o.base[1]); a.rect(0, fy - 4, W, 1, o.base[0]); }
}
function tiles(a, fy, c1, c2, size = 12) {
  let y = fy, row = 0, h = 5;
  while (y < H) { for (let x = -size; x < W + size; x += size) a.rect(x + (row & 1 ? size / 2 : 0), y, size / 2, h, ((Math.floor(x / size) + row) & 1) ? c1 : c2); y += h; h += 3; row++; }
}
// a window in two pieces: what is seen through it, and the frame with a real hole for the glass
function winView(a, x, y, w, h, dark, draw) { const s = new Art(w - 4, h - 4); s.rect(0, 0, w - 4, h - 4, dark); draw(s, w - 4, h - 4); a.stamp(s, x + 2, y + 2); }
function winFrame(a, x, y, w, h, [l, m, d], o = {}) {
  if (o.shadow) a.rect(x + 3, y + 3, w, h + 3, o.shadow);
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x, y, 1, h, l); a.rect(x + w - 1, y + 1, 1, h - 1, d);
  erase(a, (b) => b.rect(x + 2, y + 2, w - 4, h - 4, m));
  const cols = o.cols || 2, rows = o.rows || 1;
  for (let i = 1; i < cols; i++) a.rect(x + Math.round(w * i / cols) - 1, y + 2, 2, h - 4, m);
  for (let j = 1; j < rows; j++) a.rect(x + 2, y + Math.round(h * j / rows) - 1, w - 4, 2, m);
  a.rect(x - 2, y + h, w + 4, 2, l); a.rect(x - 2, y + h + 2, w + 4, 1, d);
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
function cloud(s, x, y, w, c, c2) { s.rect(x, y, w, 3, c); s.rect(x + 2, y - 2, w - 6, 2, c); s.rect(x + 5, y - 3, Math.max(2, w - 14), 1, c); if (c2) s.rect(x + 1, y + 2, w - 2, 1, c2); }
function monitor(a, x, y, w, h, [l, m, d], scr) {
  a.rect(x + (w >> 1) - 2, y + h, 4, 3, d); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 2, m); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 1, l);
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x + w - 1, y + 1, 1, h - 1, d); a.rect(x, y + h - 1, w, 1, d);
  scr(x + 2, y + 2, w - 4, h - 4);
}
// a drooping plant in a pot, standing on y
function plant(a, x, y, pot, [l, m, d]) {
  for (const [dx, dy, ex, ey, c] of [[4, -8, -3, -14, m], [4, -8, 0, -18, l], [5, -8, 6, -19, m], [5, -8, 11, -15, d], [4, -8, -4, -8, d], [5, -8, 12, -9, d]]) { a.line(x + dx, y + dy, x + ex, y + ey, c); a.line(x + dx + 1, y + dy, x + ex + 1, y + ey, c); }
  box(a, x, y - 7, 9, 7, pot, 2, 1); a.rect(x - 1, y - 8, 11, 2, pot[0]); a.rect(x + 8, y - 8, 2, 2, pot[1]);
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
// a ceiling fan in four held positions
function fan(a, cx, y, f, [l, m, d], len = 15) {
  a.rect(cx - 1, y, 2, 5, d); a.rect(cx - 3, y + 5, 6, 3, m); a.rect(cx - 3, y + 5, 6, 1, l);
  const n = [len, Math.round(len * 0.7), Math.round(len * 0.3), Math.round(len * 0.7)][(f >> 1) % 4];
  a.rect(cx - 3 - n, y + 6, n, 2, m); a.rect(cx + 3, y + 6, n, 2, d); a.rect(cx - 3 - n, y + 6, n, 1, l);
}
// an arcade cabinet with its wall shadow; game picks the little animation on its screen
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
// one server rack with its wall shadow: lights that blink in their own time
function rack(a, x, y, w, h, P, f, seed, sh) {
  a.rect(x + 3, y + 3, w, h, sh); box(a, x, y, w, h, P, 2, 2);
  for (let r = 0; r * 8 + 12 < h; r++) { const yy = y + 4 + r * 8; a.rect(x + 3, yy, w - 7, 6, P[2]); a.rect(x + 3, yy, w - 7, 1, INKISH);
    if (hash(r, seed) < 0.25) { for (let i = 0; i < 4; i++) a.rect(x + 5 + i * 4, yy + 2, 2, 3, hex('#1a2a3a')); continue; }
    for (let i = 0; i < 3; i++) { const k = hash(r * 7 + i, seed), on = k < 0.3 ? true : ((f >> (k > 0.7 ? 1 : 3)) + r + i * 3) % 3 !== 0; a.put(x + 5 + i * 2, yy + 3, on ? (k > 0.85 ? hex('#ffb84a') : hex('#5affa0')) : hex('#1f5a4a')); }
    a.rect(x + 13, yy + 2, w - 19, 1, hex('#3a5a7a')); a.rect(x + 13, yy + 4, w - 21, 1, hex('#3a5a7a')); }
}

// ---------- the list ----------
// Each piece's box in its scene: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'arcade-wall': [0, 0, 240, 135], 'arcade-floor': [0, 100, 240, 35], 'neon-zigzag': [16, 12, 77, 20], 'neon-ring': [205, 13, 19, 19], 'cabinet-red': [21, 50, 35, 58], 'cabinet-blue': [63, 50, 35, 58], 'cabinet-yellow': [105, 50, 35, 58], 'cabinet-green': [147, 50, 35, 58], 'cabinet-pink': [189, 50, 35, 58], 'near-cabinet-side': [0, 30, 18, 105], 'dark-stool': [196, 112, 26, 23], 'shop-wall': [0, 0, 240, 135], 'shop-floor': [0, 98, 240, 37], 'ceiling-fan': [99, 0, 42, 8], 'game-shelf': [8, 22, 92, 80], 'peg-board': [156, 22, 76, 22], 'game-pad-blue': [160, 29, 10, 6], 'game-pad-red': [172, 29, 10, 6], 'game-pad-orange': [184, 29, 10, 6], 'game-pad-purple': [196, 29, 10, 6], 'game-pad-green': [208, 29, 10, 6], 'game-pad-yellow': [220, 29, 10, 6], 'shop-counter': [148, 69, 92, 35], 'till': [200, 50, 22, 19], 'shop-screen': [160, 48, 26, 22], 'bargain-bin': [94, 104, 52, 31], 'class-wall': [0, 0, 240, 135], 'class-floor': [0, 98, 240, 37], 'class-window-view': [10, 16, 26, 42], 'class-window': [6, 14, 35, 52], 'chalkboard': [50, 14, 140, 54], 'chalk-writing': [150, 22, 22, 29], 'chalk-sticks': [70, 62, 14, 2], 'board-eraser': [120, 61, 12, 3], 'class-clock': [203, 11, 21, 21], 'teacher-desk': [194, 75, 46, 27], 'globe': [219, 55, 15, 20], 'apple': [201, 68, 7, 8], 'pupil-desk': [6, 104, 44, 31], 'hall-wall': [0, 0, 240, 135], 'stage-floor': [0, 92, 240, 12], 'dark-hall-floor': [0, 104, 240, 31], 'stage-curtain': [0, 0, 24, 94], 'ceiling-projector': [112, 0, 16, 9], 'projector-beam': [71, 7, 99, 6], 'projection-screen': [54, 14, 134, 66], 'slide': [62, 24, 114, 46], 'lectern': [26, 50, 28, 44], 'audience-head-small': [75, 113, 30, 22], 'audience-head-large': [112, 112, 32, 23], 'raised-phone': [108, 112, 5, 8], 'server-wall': [0, 0, 240, 135], 'server-floor': [0, 100, 240, 35], 'cable-tray': [0, 9, 240, 9], 'cables-amber-blue': [30, 18, 6, 14], 'cables-blue-red': [150, 18, 6, 14], 'strip-light': [96, 0, 48, 5], 'server-door': [108, 50, 28, 50], 'door-keypad': [140, 70, 6, 8], 'server-rack-a': [10, 32, 37, 73], 'server-rack-b': [46, 32, 37, 73], 'server-rack-c': [158, 32, 37, 73], 'server-rack-d': [194, 32, 37, 73], 'cooling-unit': [82, 86, 20, 16], 'near-rack-edge': [226, 0, 14, 135], 'dark-crates': [0, 118, 52, 17], 'office-wall': [0, 0, 240, 135], 'office-carpet': [0, 100, 240, 35], 'panel-light': [20, 3, 40, 5], 'panel-light-flicker': [20, 3, 40, 5], 'office-window-view': [14, 24, 46, 26], 'office-window': [10, 22, 55, 36], 'office-clock': [198, 22, 19, 19], 'water-cooler': [96, 50, 18, 54], 'desk-screen-still': [138, 52, 24, 21], 'partition-pink': [124, 66, 60, 38], 'desk-screen-busy': [198, 52, 24, 21], 'partition-yellow': [184, 66, 56, 38], 'desk-plant': [164, 47, 18, 19], 'near-partition': [0, 108, 92, 27], 'dark-screen-back': [24, 88, 30, 20], 'dark-desk-box': [64, 100, 8, 8] };

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'pg-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
// a scene entry: the piece where it was drawn, or moved by (dx, dy)
const at = (id, dx = 0, dy = 0) => { const b = BOX[id] || FULL; return { part: 'pg-' + id, x: b[0] + dx, y: b[1] + dy }; };
// where an entry's piece sits at time t, and the time to draw it at
export const placeAt = (e, t) => ({ x: e.x, y: e.y, t: t + (e.dt || 0), hidden: false });

export const SCENES = [];

// ================= arcade hall =================
{
  const F = 'ra-arcade', WL = C('4a2a78 341c58 22103e'), FL = C('3a2060 2a1650 1c0e3a'), FG = hex('#0c0618'), RIM = hex('#241440');
  P('arcade-wall', 'Arcade wall, deep purple with a rail', 'sky', 'walls', F, (a) => { shell(a, WL, FL, 100, { planks: 0, ceil: 6 }); a.rect(0, 40, W, 2, WL[0]); a.rect(0, 42, W, 1, WL[2]); });
  P('arcade-floor', 'Arcade floor, purple checker', 'mid', 'floors', F, (a) => { slab(a, FL, 100); tiles(a, 101, hex('#2a1650'), hex('#3a2066'), 24); a.rect(0, 100, W, 1, hex('#1c0e3a')); });
  P('neon-zigzag', 'Pink neon zigzag, blinking', 'far', 'lights', F, (a, f) => {
    const on = f % 48 < 40 || f % 48 >= 44, PK = on ? hex('#ff5ab8') : hex('#6a2a6a');
    if (on) dz(a, 16, 12, 76, 20, hex('#5a2a78'));
    for (let i = 0; i < 6; i++) { const x = 20 + i * 12; a.line(x, i & 1 ? 16 : 27, x + 12, i & 1 ? 27 : 16, PK); a.line(x, (i & 1 ? 16 : 27) + 1, x + 12, (i & 1 ? 27 : 16) + 1, PK); }
  });
  P('neon-ring', 'Cyan neon rings, pulsing', 'far', 'lights', F, (a, f) => {
    const CY = hex('#5af0ff'), ring = (f >> 3) % 3;
    disc(a, 214, 22, 9, 9, CY); erase(a, (b) => disc(b, 214, 22, 8, 8, CY));
    disc(a, 214, 22, 5, 5, ring === 0 ? CY : hex('#2a7a9a')); erase(a, (b) => disc(b, 214, 22, 4, 4, CY));
    disc(a, 214, 22, 1, 1, ring === 1 ? WHITE : CY);
  });
  const PS = [['red', 'ff8a8a e04a5a 8a2240', 'bouncing ball game'], ['blue', '7ab0ff 4a6ae0 2a3a9a', 'invaders game'], ['yellow', 'ffe08a e8a83a 9a6a1a', 'racing game'], ['green', '8af0b0 3ab87a 1a7050', 'rhythm bars game'], ['pink', 'ff9ae0 d050b0 7a2a7a', 'bouncing ball game']];
  PS.forEach(([n, cols, g], i) => P('cabinet-' + n, 'Arcade cabinet, ' + n + ', ' + g, 'mid', 'furniture', F, (a, f) => cabinet(a, 22 + i * 42, 50, C(cols), f, i % 4, hex('#1c0e3a'))));
  P('near-cabinet-side', 'Dark side of a near cabinet', 'front', 'foreground', F, (a) => { a.rect(0, 30, 14, 105, FG); a.rect(14, 64, 4, 8, FG); a.rect(0, 30, 14, 2, RIM); });
  P('dark-stool', 'Dark stool', 'front', 'foreground', F, (a) => { a.rect(196, 112, 26, 4, FG); a.rect(207, 116, 4, 19, FG); a.rect(198, 128, 22, 2, FG); a.rect(196, 112, 26, 1, RIM); });
  SCENES.push({ id: F, name: 'Arcade hall', w: W, h: H, parts: [
    at('arcade-wall'), at('neon-zigzag'), at('neon-ring'), at('arcade-floor'),
    ...PS.map(([n]) => at('cabinet-' + n)), at('near-cabinet-side'), at('dark-stool'),
  ] });
}

// ================= game shop =================
{
  const F = 'ra-game-shop', WL = C('ffe8b0 f6d48c d8b068'), FL = C('f0e4d0 d8c8b0 b8a488'), FG = hex('#4a2c3a'), SH = hex('#dcb870');
  const BX = C('ff6a5a 5aa8f0 ffd04a 5ac88a c07ae0 ff9a4a'), BXN = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];
  P('shop-wall', 'Shop wall, warm yellow with a red stripe', 'sky', 'walls', F, (a) => { shell(a, WL, FL, 98, { planks: 0, base: C('c07050 a05040 703028'), ceil: 3 }); a.rect(0, 12, W, 3, hex('#e05a4a')); a.rect(0, 15, W, 1, hex('#a83a38')); });
  P('shop-floor', 'Shop floor, cream checker', 'mid', 'floors', F, (a) => { slab(a, FL, 98); tiles(a, 99, hex('#e8dcc4'), hex('#d0bfa2'), 28); a.rect(0, 98, W, 1, hex('#b8a488')); });
  P('ceiling-fan', 'Ceiling fan, turning', 'far', 'props', F, (a, f) => fan(a, 120, 0, f, C('ffffff d8d0c0 a89c88'), 18));
  P('game-shelf', 'Shelf unit full of game boxes', 'mid', 'furniture', F, (a) => {
    const SF = C('d89a60 b07840 7a5028'); a.rect(12, 26, 88, 76, SH);
    box(a, 8, 22, 88, 78, SF, 2, 2);
    for (let r = 0; r < 4; r++) { const y = 25 + r * 18; a.rect(10, y, 83, 15, SF[2]); for (let i = 0; i < 10; i++) { const k = Math.floor(hash(i, r + 2) * 6), x = 12 + i * 8; if (hash(i, r + 9) < 0.14) continue; a.rect(x, y + 3, 6, 12, BX[k]); a.rect(x, y + 3, 6, 1, WHITE); a.rect(x + 1, y + 6, 4, 3, BX[(k + 2) % 6]); a.rect(x + 5, y + 4, 1, 11, SF[2]); } }
  });
  P('peg-board', 'White peg board', 'far', 'decor', F, (a) => { a.rect(156, 22, 76, 22, hex('#fff4e0')); a.rect(156, 43, 76, 1, SH); a.rect(231, 22, 1, 22, SH); for (let i = 0; i < 6; i++) a.put(164 + i * 12, 25, hex('#8a7a68')); });
  const PADS = [1, 0, 5, 4, 3, 2];
  PADS.forEach((k, i) => P('game-pad-' + BXN[k], 'Game pad, ' + BXN[k], 'far', 'props', F, (a) => { const x = 161 + i * 12, c = BX[k]; a.rect(x, 29, 8, 5, c); a.rect(x - 1, 31, 10, 4, c); a.rect(x, 29, 8, 1, WHITE); a.put(x + 1, 32, INKISH); a.put(x + 6, 32, INKISH); }));
  P('shop-counter', 'Red shop counter with a cream top', 'mid', 'furniture', F, (a) => {
    const CT = C('e07a6a c05048 8a3038'); a.rect(156, 82, 84, 22, SH);
    box(a, 150, 72, 86, 30, CT, 3, 2); a.rect(148, 69, 90, 4, hex('#fff4e0')); a.rect(148, 72, 90, 1, hex('#c8b898')); a.rect(156, 78, 70, 2, CT[0]); a.rect(156, 94, 70, 2, CT[2]);
  });
  P('till', 'Till with a blinking display', 'near', 'props', F, (a, f) => { box(a, 200, 55, 22, 14, C('a0a8c0 70789a 484e70'), 2, 1); a.rect(203, 50, 14, 6, hex('#2a3050')); a.rect(204, 51, 12, 4, f % 24 < 12 ? hex('#7affb0') : hex('#3aa878')); for (let i = 0; i < 4; i++) a.rect(203 + i * 4, 60, 2, 2, hex('#e8ecf8')); });
  P('shop-screen', 'Small counter screen, game demo', 'near', 'screens', F, (a, f) => monitor(a, 160, 48, 26, 17, C('70789a 484e70 2a3050'), (x, y, w, h) => { a.rect(x, y, w, h, hex('#1a2040')); const k = (f >> 3) % 3; a.rect(x + 3 + k * 6, y + 3, 5, 5, C('ff6a5a ffd04a 5ac88a')[k]); a.rect(x + 2, y + 10, w - 4, 1, hex('#5aa8f0')); }));
  P('bargain-bin', 'Dark bargain bin of boxes', 'front', 'foreground', F, (a) => {
    quad(a, 112, 96, 144, 134, 100, 140, FG); a.rect(94, 110, 52, 3, FG); a.rect(94, 110, 52, 1, hex('#6a4250'));
    for (const x of [102, 112, 124, 134]) { a.rect(x, 104, 7, 6, FG); a.rect(x + 1, 105, 5, 1, hex('#6a4250')); }
  });
  SCENES.push({ id: F, name: 'Game shop', w: W, h: H, parts: [
    at('shop-wall'), at('ceiling-fan'), at('peg-board'), ...PADS.map((k) => at('game-pad-' + BXN[k])), at('shop-floor'),
    at('game-shelf'), at('shop-counter'), at('till'), at('shop-screen'), at('bargain-bin'),
  ] });
}

// ================= classroom =================
{
  const F = 'ra-classroom', WL = C('fff2d0 f2e0b4 d8c090'), FL = C('d8b080 c09460 9a7040'), FG = hex('#3a2a30'), SH = hex('#d8c294');
  const BD = C('4a8a6a 2f6e54 1f5240'), WD = C('e0a868 b87c40 8a5628'), WF = C('ffffff ece4d0 c0b498');
  P('class-wall', 'Classroom wall, cream over green', 'sky', 'walls', F, (a) => { shell(a, WL, FL, 98, { ceil: 3 }); a.rect(0, 70, W, 28, hex('#9ac8a8')); a.rect(0, 70, W, 2, hex('#c4e4c8')); a.rect(0, 94, W, 4, hex('#6a9a80')); });
  P('class-floor', 'Wooden plank floor', 'mid', 'floors', F, (a) => slab(a, FL, 98, true));
  P('class-window-view', 'Window view, a tree swaying under a blue sky', 'sky', 'skies', F, (a, f) => winView(a, 8, 14, 30, 46, WF[2], (s, w, h) => { bands(s, w, h, [[hex('#8fd0f2'), 0.6], [hex('#b5e3f8'), 0.4]]); const sw = (f >> 3) % 2; s.rect(12, 20, 3, 30, hex('#8a6a4a')); disc(s, 13 + sw, 16, 9, 8, hex('#5aae60')); disc(s, 10 + sw, 12, 4, 3, hex('#8ad07a')); }));
  P('class-window', 'Tall white window frame, two panes', 'far', 'windows', F, (a) => winFrame(a, 8, 14, 30, 46, WF, { cols: 1, rows: 2, shadow: SH }));
  P('chalkboard', 'Chalkboard with a wiped patch and a tray', 'far', 'decor', F, (a) => {
    a.rect(54, 18, 136, 50, SH); a.rect(50, 14, 136, 50, WD[1]); a.rect(50, 14, 136, 1, WD[0]); a.rect(184, 15, 2, 49, WD[2]); a.rect(50, 62, 136, 2, WD[2]);
    a.rect(53, 17, 129, 44, BD[1]); a.rect(53, 17, 129, 1, BD[2]); a.rect(53, 17, 1, 44, BD[2]);
    quad(a, 52, 58, 70, 56, 62, 84, BD[0]);
    a.rect(50, 64, 136, 3, WD[0]); a.rect(50, 66, 136, 1, WD[2]);
  });
  P('chalk-writing', 'Chalk writing and a triangle', 'far', 'decor', F, (a) => { a.rect(150, 22, 22, 1, hex('#e8f4e0')); a.rect(150, 26, 14, 1, hex('#c0dcc8')); a.rect(150, 30, 18, 1, hex('#c0dcc8')); a.line(152, 50, 160, 40, hex('#ffe08a')); a.line(160, 40, 168, 50, hex('#ffe08a')); a.rect(152, 50, 17, 1, hex('#ffe08a')); });
  P('chalk-sticks', 'Two sticks of chalk', 'near', 'props', F, (a) => { a.rect(70, 62, 6, 2, WHITE); a.rect(80, 63, 4, 1, hex('#ffe08a')); });
  P('board-eraser', 'Board eraser', 'near', 'props', F, (a) => { a.rect(120, 61, 12, 3, hex('#5a4a5a')); a.rect(120, 61, 12, 1, hex('#e0d8c8')); });
  P('class-clock', 'Wall clock, ticking', 'far', 'decor', F, (a, f) => clock(a, 212, 20, 9, f, [hex('#5a4a5a'), WHITE, hex('#5a4a5a'), hex('#ff5a4a')], SH));
  P('teacher-desk', 'Teacher desk with a drawer', 'mid', 'furniture', F, (a) => { a.rect(200, 84, 40, 18, hex('#6a9a80')); box(a, 196, 78, 44, 22, WD, 2, 2); a.rect(194, 75, 46, 3, WD[0]); a.rect(194, 77, 46, 1, WD[2]); a.rect(202, 84, 14, 6, WD[2]); a.rect(207, 86, 4, 1, WD[0]); });
  P('globe', 'Globe on a stand, turning', 'near', 'props', F, (a, f) => { const g = (f >> 3) % 3; a.rect(222, 73, 8, 2, hex('#5a4a5a')); a.rect(225, 69, 2, 4, hex('#5a4a5a')); disc(a, 226, 62, 7, 7, hex('#5ab8e8')); disc(a, 224, 60, 3, 3, hex('#9adcf8')); a.rect(221 + g * 3, 60, 4, 3, hex('#5aae60')); a.rect(223 + ((g + 1) % 3) * 3, 65, 3, 2, hex('#5aae60')); });
  P('apple', 'Red apple', 'near', 'props', F, (a) => { disc(a, 204, 72, 3, 3, hex('#ff5a4a')); a.put(203, 70, hex('#ffb0a0')); a.put(205, 68, hex('#5aae60')); });
  P('pupil-desk', 'Dark pupil desk and chair back', 'front', 'foreground', F, (a) => { const x = 6; a.rect(x, 116, 44, 4, FG); a.rect(x + 3, 120, 3, 15, FG); a.rect(x + 38, 120, 3, 15, FG); a.rect(x + 12, 104, 20, 10, FG); a.rect(x, 116, 44, 1, hex('#5a4248')); a.rect(x + 12, 104, 20, 1, hex('#5a4248')); });
  SCENES.push({ id: F, name: 'Classroom', w: W, h: H, parts: [
    at('class-wall'), at('class-window-view'), at('class-window'), at('chalkboard'), at('chalk-writing'), at('class-clock'), at('class-floor'),
    at('chalk-sticks'), at('board-eraser'), at('teacher-desk'), at('globe'), at('apple'),
    at('pupil-desk'), at('pupil-desk', 60, 0), at('pupil-desk', 120, 0),
  ] });
}

// ================= lecture stage =================
{
  const F = 'ra-lecture', WL = C('4a4a78 33335a 222240'), FL = C('c89060 a06c40 74482a'), FG = hex('#0e0e1e'), CU = C('b04a5a 8a3048 5e1e34');
  const projector = (a, f) => { a.rect(112, 0, 16, 7, hex('#6a6a98')); a.rect(112, 6, 16, 1, WL[2]); a.rect(118, 7, 4, 2, f % 24 < 20 ? hex('#fff6c8') : hex('#c8c0a0')); };
  P('hall-wall', 'Lecture hall wall, dark indigo', 'sky', 'walls', F, (a) => shell(a, WL, FL, 92, { ceil: 5 }));
  P('stage-floor', 'Wooden stage with a front lip', 'mid', 'floors', F, (a) => { a.clip = [0, 92, W - 1, 103]; slab(a, FL, 92, true); a.rect(0, 92, W, 2, FL[0]); a.rect(0, 102, W, 2, FL[2]); });
  P('dark-hall-floor', 'Dark auditorium floor', 'mid', 'floors', F, (a) => a.rect(0, 104, W, 31, hex('#1a1a30')));
  P('stage-curtain', 'Red stage curtain', 'far', 'decor', F, (a) => { const x = 0; a.rect(x, 0, 24, 94, CU[1]); for (let i = 0; i < 4; i++) { a.rect(x + 1 + i * 6, 0, 2, 94, CU[0]); a.rect(x + 4 + i * 6, 0, 2, 94, CU[2]); } a.rect(x, 0, 24, 6, CU[2]); });
  P('ceiling-projector', 'Ceiling projector, lamp flickering', 'far', 'props', F, projector);
  P('projector-beam', 'Projector beam, dithered', 'light', 'lights', F, (a) => { quad(a, 6, 118, 122, 12, 70, 170, hex('#55558a'), true); erase(a, (b) => projector(b, 0)); });
  P('projection-screen', 'Projection screen, blank', 'far', 'screens', F, (a) => { a.rect(58, 18, 130, 62, WL[2]); a.rect(54, 14, 132, 2, hex('#8a8ab0')); a.rect(54, 16, 130, 60, hex('#f4f0e4')); a.rect(54, 16, 130, 1, WHITE); a.rect(182, 17, 2, 59, hex('#d0cab8')); a.rect(54, 74, 130, 2, hex('#d0cab8')); });
  P('slide', 'Slide: a heading and a progress bar, advancing', 'far', 'screens', F, (a, f) => {
    a.rect(62, 24, 30, 3, hex('#ff8a5a')); a.rect(62, 30, 18, 1, hex('#b8b4c8')); a.rect(62, 33, 24, 1, hex('#b8b4c8'));
    const pg = 1 + Math.floor((f % 48) / 12); a.rect(62, 68, 114, 1, hex('#d0cab8')); a.rect(62, 68, pg * 28, 1, hex('#5a8af0')); a.rect(62 + pg * 28, 67, 2, 3, hex('#5a8af0'));
  });
  P('lectern', 'Lectern with a microphone', 'mid', 'furniture', F, (a, f) => {
    const LC = C('e0a868 b87c40 8a5628'); a.rect(30, 90, 24, 4, FL[2]);
    quad(a, 62, 28, 46, 66, 26, 48, LC[0]); a.rect(28, 66, 18, 28, LC[1]); a.rect(44, 66, 2, 28, LC[2]); a.rect(32, 72, 8, 8, LC[2]); a.rect(33, 73, 6, 6, hex('#ffd27a'));
    a.line(40, 62, 46, 52, hex('#9a9ac0')); a.rect(45, 50, 3, 3, hex('#33335a')); a.put(30, 60, f % 16 < 8 ? hex('#7affb0') : hex('#3a8a60'));
  });
  const head = (x, r) => (a) => { a.clip = null; disc(a, x, 122, r, r, FG); a.rect(x - r - 6, 130, r * 2 + 12, 5, FG); };
  P('audience-head-small', 'Dark audience head, small', 'front', 'foreground', F, head(90, 9));
  P('audience-head-large', 'Dark audience head, large', 'front', 'foreground', F, head(128, 10));
  P('raised-phone', 'Hand holding up a lit phone, now and then', 'front', 'foreground', F, (a, f) => { if (f % 48 < 30) { a.rect(108, 112, 5, 8, FG); a.rect(109, 113, 3, 5, hex('#9ad0ff')); } });
  SCENES.push({ id: F, name: 'Lecture stage', w: W, h: H, parts: [
    at('hall-wall'), at('stage-floor'), at('dark-hall-floor'), at('stage-curtain'), at('stage-curtain', 216, 0),
    at('ceiling-projector'), at('projection-screen'), at('slide'), at('lectern'),
    ...[14, 50, 90, 128, 168, 206, 236].map((x, i) => (i & 1 ? at('audience-head-large', x - 128, 0) : at('audience-head-small', x - 90, 0))),
    at('raised-phone'), at('projector-beam'),
  ] });
}

// ================= server room =================
{
  const F = 'ra-server-room', WL = C('5a86a0 40687e 2a4a5e'), FL = C('8ab0c0 6a92a4 4a7084'), FG = hex('#0a1620'), RK = C('4a5a78 2e3a54 1a2236'), RIM = hex('#1c3040');
  P('server-wall', 'Server room wall, steel blue', 'sky', 'walls', F, (a) => { shell(a, WL, FL, 100, { planks: 0, ceil: 8 }); a.rect(0, 8, W, 2, WL[0]); });
  P('server-floor', 'Raised floor tiles, pale blue', 'mid', 'floors', F, (a) => { slab(a, FL, 100); tiles(a, 101, hex('#7aa2b4'), hex('#6a92a4'), 32); a.rect(0, 100, W, 1, hex('#4a7084')); });
  P('cable-tray', 'Cable tray on hangers', 'far', 'structures', F, (a) => { for (let x = 12; x < W; x += 40) a.rect(x, 9, 2, 5, WL[2]); a.rect(0, 14, W, 4, hex('#33485a')); a.rect(0, 14, W, 1, hex('#5a7890')); });
  P('cables-amber-blue', 'Hanging cables, amber and blue', 'far', 'props', F, (a) => { a.rect(30, 18, 2, 14, hex('#ffb84a')); a.rect(34, 18, 2, 14, hex('#5ab8ff')); });
  P('cables-blue-red', 'Hanging cables, blue and red', 'far', 'props', F, (a) => { a.rect(150, 18, 2, 14, hex('#5ab8ff')); a.rect(154, 18, 2, 14, hex('#ff6a7a')); });
  P('strip-light', 'Ceiling strip light, flickering', 'far', 'lights', F, (a, f) => { const lit = f % 48 < 44 || f % 4 < 2; a.rect(96, 0, 48, 4, lit ? hex('#e8fbff') : hex('#9ac0d0')); a.rect(96, 4, 48, 1, WL[2]); });
  P('server-door', 'Steel door with a lit window', 'far', 'structures', F, (a) => { a.rect(108, 50, 28, 50, hex('#33586c')); a.rect(108, 50, 28, 1, WL[0]); a.rect(134, 51, 2, 49, WL[2]); a.rect(116, 58, 12, 10, hex('#bfeaf4')); a.rect(116, 58, 12, 1, WL[2]); a.rect(130, 78, 2, 4, hex('#c8d8e0')); });
  P('door-keypad', 'Door keypad, red light blinking', 'far', 'props', F, (a, f) => { a.rect(140, 70, 6, 8, hex('#2a4a5e')); a.put(142, 72, f % 24 < 12 ? hex('#ff6a7a') : hex('#7a2a3a')); a.put(144, 72, hex('#5affa0')); });
  const RACKS = [['a', 10, 2], ['b', 46, 5], ['c', 158, 8], ['d', 194, 11]];
  RACKS.forEach(([k, x, s], i) => P('server-rack-' + k, 'Server rack, blinking lights, ' + ['first', 'second', 'third', 'fourth'][i], 'mid', 'furniture', F, (a, f) => rack(a, x, 32, 34, 70, RK, f, s, WL[2])));
  P('cooling-unit', 'Floor cooling unit, fan turning', 'near', 'props', F, (a, f) => { const st = (f >> 1) % 2; a.rect(84, 88, 18, 14, WL[2]); box(a, 82, 86, 18, 14, C('c8d8e0 98aebb 6a8494'), 2, 1); disc(a, 90, 93, 4, 4, hex('#33485a')); if (st) a.rect(87, 93, 7, 1, hex('#c8d8e0')); else a.rect(90, 90, 1, 7, hex('#c8d8e0')); });
  P('near-rack-edge', 'Dark rack edge with blinking lights', 'front', 'foreground', F, (a, f) => { a.rect(226, 0, 14, 135, FG); a.rect(226, 0, 1, 135, RIM); for (let y = 20; y < 130; y += 16) a.put(230, y, (f >> 3) % 2 ? hex('#5affa0') : hex('#1f5a4a')); });
  P('dark-crates', 'Dark equipment cases, left corner', 'front', 'foreground', F, (a) => { a.rect(0, 118, 40, 17, FG); a.rect(0, 118, 40, 1, RIM); a.rect(40, 124, 12, 11, FG); });
  SCENES.push({ id: F, name: 'Server room', w: W, h: H, parts: [
    at('server-wall'), at('cable-tray'), at('cables-amber-blue'), at('cables-blue-red'), at('strip-light'), at('server-door'), at('door-keypad'), at('server-floor'),
    ...RACKS.map(([k]) => at('server-rack-' + k)), at('cooling-unit'), at('near-rack-edge'), at('dark-crates'),
  ] });
}

// ================= cubicle office =================
{
  const F = 'ra-cubicles', WL = C('eef2f8 dce4ee b8c4d4'), FL = C('a8b4c8 909cb4 74809a'), FG = hex('#2a3448'), SH = hex('#c4cedc'), PT = C('8ac4c0 62a4a4 42807e'), WF = C('ffffff eef0f4 b8c4d4');
  P('office-wall', 'Office wall, pale grey with a white ceiling', 'sky', 'walls', F, (a) => { shell(a, WL, FL, 100, { planks: 0, ceil: 0 }); a.rect(0, 0, W, 10, hex('#f8fafc')); a.rect(0, 10, W, 1, WL[2]); });
  P('office-carpet', 'Office carpet, grey blue', 'mid', 'floors', F, (a) => { slab(a, FL, 100); for (const d of [8, 20]) a.rect(0, 100 + d, W, 1, hex('#74809a')); });
  const light = (flick) => (a, f) => { const on = !flick || f % 48 < 36 || f % 4 < 2; a.rect(20, 3, 40, 4, on ? hex('#fffde8') : hex('#d8dcd0')); a.rect(20, 7, 40, 1, WL[2]); };
  P('panel-light', 'Ceiling panel light', 'far', 'lights', F, light(false));
  P('panel-light-flicker', 'Ceiling panel light, flickering', 'far', 'lights', F, light(true));
  P('office-window-view', 'Window view, pale city and a drifting cloud', 'sky', 'skies', F, (a, f) => winView(a, 12, 22, 50, 30, WF[2], (s, w, h) => { bands(s, w, h, [[hex('#9ad4f4'), 0.55], [hex('#c4e8fa'), 0.45]]); skyline(s, w, h, 18, 0, C('a8c4dc c4dcec e4f4ff 8aaccc'), 6, 8); cloud(s, 6 + [0, 1][(f / 24 | 0) % 2], 7, 14, WHITE); }));
  P('office-window', 'Wide white window frame, three panes', 'far', 'windows', F, (a) => winFrame(a, 12, 22, 50, 30, WF, { cols: 3, shadow: SH }));
  P('office-clock', 'Office wall clock, ticking', 'far', 'decor', F, (a, f) => clock(a, 206, 30, 8, f, [hex('#4a546a'), WHITE, hex('#4a546a'), hex('#ff5a4a')], SH));
  P('water-cooler', 'Water cooler, a bubble rising', 'mid', 'furniture', F, (a, f) => { a.rect(100, 62, 14, 42, SH); box(a, 96, 72, 14, 28, C('ffffff e4e8f0 b0b8c8'), 2, 1); a.rect(98, 52, 10, 20, hex('#9adcf8')); a.rect(98, 52, 10, 2, hex('#d8f4ff')); a.rect(106, 54, 2, 18, hex('#6ab8e0')); a.rect(100, 50, 6, 2, hex('#6ab8e0')); a.put(102, 68 - ((f >> 2) % 6) * 3, WHITE); a.rect(100, 80, 2, 2, hex('#5a8af0')); a.rect(104, 80, 2, 2, hex('#ff6a7a')); });
  const CUBES = [[124, 0, 'pink'], [184, 1, 'yellow']];
  for (const [x, s, n] of CUBES) {
    P('desk-screen-' + (s ? 'busy' : 'still'), s ? 'Office screen, text changing' : 'Office screen, a page of text', 'mid', 'screens', F, (a, f) => monitor(a, x + 14, 52, 24, 16, C('6a748c 4a546a 2a3448'), (sx, sy, sw, sh) => { a.rect(sx, sy, sw, sh, hex('#e8f4ff')); for (let i = 0; i < 4; i++) a.rect(sx + 2, sy + 2 + i * 3, [12, 8, 14, 6][(i + s + ((f / 12) | 0) * s) % 4], 1, i === 0 ? hex('#5a8af0') : hex('#a8b4c8')); }));
    P('partition-' + n, 'Teal cubicle partition, ' + n + ' note', 'mid', 'furniture', F, (a) => { const w = 56; a.rect(x + 4, 72, w, 32, hex('#74809a')); box(a, x, 68, w, 34, PT, 2, 2); a.rect(x, 66, w, 2, hex('#e4e8f0')); a.rect(x + 4, 74, w - 10, 12, PT[0]); a.rect(x + 8, 77, 8, 6, s ? hex('#ffe08a') : hex('#ffb0b8')); a.rect(x + 20, 77, 6, 6, WHITE); });
  }
  P('desk-plant', 'Drooping plant in a white pot', 'near', 'plants', F, (a) => plant(a, 168, 66, C('ffffff e4e8f0 b0b8c8'), C('8ae07a 58b860 3a8a50')));
  P('near-partition', 'Dark near partition', 'front', 'foreground', F, (a) => { a.rect(0, 108, 92, 27, FG); a.rect(0, 108, 92, 2, hex('#44506a')); });
  P('dark-screen-back', 'Dark back of a screen', 'front', 'foreground', F, (a) => { a.rect(24, 88, 30, 18, FG); a.rect(36, 106, 6, 2, FG); });
  P('dark-desk-box', 'Dark box on the partition', 'front', 'foreground', F, (a) => a.rect(64, 100, 8, 8, FG));
  SCENES.push({ id: F, name: 'Cubicle office', w: W, h: H, parts: [
    at('office-wall'), at('panel-light'), at('panel-light-flicker', 80, 0), at('panel-light', 160, 0), at('office-window-view'), at('office-window'), at('office-clock'), at('office-carpet'),
    at('water-cooler'), at('desk-screen-still'), at('partition-pink'), at('desk-screen-busy'), at('partition-yellow'), at('desk-plant'),
    at('near-partition'), at('dark-screen-back'), at('dark-desk-box'),
  ] });
}

export const PIECES = PARTS;

// Green-screen sets, group K: five food and drink places, each built from pieces from the start.
// A set is a stage for a filmed person: some pieces sit behind them, and the `front` pieces (the
// counter they stand behind, the cup on it) are drawn over them. Every set shares one scale: the
// floor meets the back wall at y = 96, a standing adult is 96 tall with feet at y = 126, and a
// counter top is 44 above that. Every loop repeats after 48 frames (4 s).
// A scene entry is { part, x, y } and may carry `dt`, seconds added to the time its piece is drawn
// at, so two copies of one piece do not flicker together.
import { Art, hex, ART_FPS, T, HLT, GOLD, STEEL } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const WHITE = hex('#ffffff'), DARK = hex('#2a2a38');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; super.put(x - this.ox, y - this.oy, c, a); }
  clear(x, y) { x -= this.ox; y -= this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px.fill(0, (y * this.w + x) * 4, (y * this.w + x) * 4 + 4); }
}

// ---------- small shapes ----------
const disc = (a, cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1) a.put(cx + x, cy + y, c); };
// a four-sided shape with flat top and bottom edges
const quad = (a, y0, l0, r0, y1, l1, r1, c) => { for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0); a.rect(Math.round(l0 + (l1 - l0) * k), y, Math.round(r0 + (r1 - r0) * k) - Math.round(l0 + (l1 - l0) * k) + 1, 1, c); } };
// a box: light top line, dark right side and bottom
const box = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// the upper half of a dome as a one-pixel line
const dome = (a, cx, base, rx, ry, c) => { let py = base; for (let x = -rx; x <= rx; x++) { const y = base - Math.round(ry * Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx + rx * 0.5)))); const lo = Math.max(y, x <= 0 ? y : py), hi = x <= 0 ? Math.max(y, py - 1) : Math.max(y, py); for (let q = Math.min(lo, y); q <= Math.max(hi, y); q++) a.put(cx + x, q, c); if (x === -rx || x === rx) for (let q = y; q <= base; q++) a.put(cx + x, q, c); py = y; } };
// steam in three held steps
const steam = (a, x, y, f, c1, c2, n = 2) => { const ph = (f >> 2) % 3; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) a.put(x + i * 3 + ((k + ph + i) % 2), y - k * 2 - ph, k > 1 ? c2 : c1); };
// wooden floor boards from y = 96 down
function planks(a, [, m, d]) {
  a.rect(0, 96, W, H - 96, m); a.rect(0, 96, W, 1, d);
  for (const k of [7, 17, 30]) a.rect(0, 96 + k, W, 1, d);
  for (const [x, k, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8], [18, 31, 8]]) a.rect(x, 96 + k, 1, n, d);
}
// floor tiles seen from chest height: the column a pixel falls in, and the five rows they sit in
const tileCol = (x, y) => Math.floor(((x - 120) * 5.6) / (y - 40)) + 100;
const TILE_ROWS = [96, 100, 105, 112, 122, 135];
// a wall clock; the thin hand steps round in eight held positions
function clock(a, cx, cy, r, f, [rim, face, hand, tick]) {
  disc(a, cx, cy, r, r, rim); disc(a, cx, cy, r - 2, r - 2, face);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) a.put(cx + dx * (r - 3), cy + dy * (r - 3), rim);
  a.line(cx, cy, cx + 2, cy - 1, hand); a.line(cx, cy, cx, cy - r + 4, hand);
  const D = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][Math.floor(f / 6) % 8], n = r - 4;
  a.line(cx, cy, cx + D[0] * (D[0] && D[1] ? n - 1 : n), cy + D[1] * (D[0] && D[1] ? n - 1 : n), tick);
}
// a candle flame in four held shapes, its foot at (x, y)
function flame(a, x, y, f, big) {
  const k = (f >> 2) % 4, O = hex('#ff9a3a'), Y = hex('#ffd860');
  if (!big) { a.put(x, y, O); a.put(x + (k === 1 ? -1 : k === 3 ? 1 : 0), y - 1, Y); if (k !== 2) a.put(x, y - 2, k ? Y : HLT); return; }
  const lean = k === 1 ? -1 : k === 3 ? 1 : 0, top = k === 2 ? 3 : k === 0 ? 5 : 4;
  a.rect(x - 1, y - 1, 3, 2, O); a.rect(x - 1, y - 3, 3, 2, Y); a.put(x, y - 1, HLT); a.put(x, y - 2, HLT);
  for (let q = 4; q <= top; q++) a.put(x + (q > 4 ? lean : 0), y - q, q === top ? O : Y);
}

// ---------- the list ----------
// Each piece's box in its set: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = {'cafe-wall': [0, 0, 240, 135], 'cafe-floor': [0, 96, 240, 39], 'chalk-menu': [74, 10, 48, 32], 'cup-shelf': [196, 19, 42, 11], 'jar-shelf': [196, 34, 42, 16], 'back-bench': [78, 60, 162, 38], 'espresso-machine': [88, 40, 37, 20], 'cup-stack': [224, 48, 7, 12], 'floor-plant': [0, 57, 20, 45], 'pendant-lamp': [206, 0, 17, 24], 'cafe-counter': [81, 82, 159, 53], 'coffee-cup': [121, 66, 12, 19], 'cake-stand': [97, 59, 25, 26], 'tip-jar': [196, 69, 12, 15], 'restaurant-wall': [0, 0, 240, 135], 'evening-view': [16, 20, 44, 42], 'restaurant-window': [5, 11, 66, 61], 'framed-landscape': [168, 24, 24, 18], 'framed-still-life': [204, 20, 16, 22], 'wall-sconce': [76, 29, 9, 17], 'restaurant-floor': [0, 96, 240, 39], 'back-table': [16, 72, 29, 30], 'back-chair-left': [6, 71, 9, 31], 'back-chair-right': [46, 71, 9, 31], 'dining-chair': [101, 63, 38, 63], 'dining-table': [44, 92, 153, 43], 'dinner-plate': [109, 91, 23, 7], 'table-fork': [103, 91, 3, 7], 'table-knife': [135, 91, 2, 7], 'water-glass': [142, 82, 7, 14], 'table-candle': [82, 72, 13, 26], 'bud-vase': [160, 73, 7, 24], 'diner-wall': [0, 0, 240, 135], 'diner-floor': [0, 96, 240, 39], 'open-sign': [126, 3, 48, 21], 'diner-clock': [200, 11, 17, 17], 'kitchen-hatch': [74, 22, 46, 25], 'globe-lamp': [95, 0, 11, 20], 'diner-bench': [68, 60, 172, 38], 'pie-case': [188, 36, 44, 24], 'coffee-pot': [78, 34, 17, 26], 'diner-stool': [21, 95, 19, 32], 'diner-counter': [60, 82, 180, 53], 'milkshake': [92, 59, 9, 26], 'napkin-holder': [110, 72, 15, 13], 'ketchup-bottle': [184, 68, 6, 17], 'burger-plate': [194, 71, 26, 14], 'bakery-wall': [0, 0, 240, 135], 'street-view': [11, 19, 50, 44], 'striped-awning': [11, 19, 48, 10], 'bakery-window': [6, 16, 58, 54], 'loaf-shelf': [140, 25, 58, 15], 'baguette-shelf': [140, 34, 58, 26], 'pretzel-sign': [88, 3, 32, 20], 'bakery-floor': [0, 96, 240, 39], 'brick-oven': [198, 0, 42, 99], 'bread-peel': [192, 37, 9, 64], 'work-table': [140, 70, 50, 29], 'flour-sack': [144, 53, 23, 17], 'mixing-bowl': [166, 50, 19, 20], 'display-case': [34, 82, 172, 53], 'shop-till': [168, 61, 26, 24], 'bun-tray': [43, 64, 34, 21], 'paper-bag': [146, 57, 13, 28], 'juice-wall': [0, 0, 240, 135], 'juice-floor': [0, 96, 240, 39], 'citrus-sign': [15, 13, 27, 27], 'juice-menu': [58, 12, 34, 30], 'orange-crate': [2, 75, 27, 27], 'lime-crate': [24, 81, 27, 27], 'juice-bench': [58, 60, 132, 38], 'blender': [65, 34, 19, 27], 'juice-bottles': [160, 45, 26, 15], 'drinks-fridge': [192, 22, 44, 78], 'hanging-plant': [3, 0, 34, 47], 'juice-bar-top': [49, 82, 191, 53], 'tall-glass': [80, 60, 15, 25], 'fruit-bowl': [175, 64, 31, 21], 'menu-stand': [216, 62, 15, 23]};

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'pk-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS + 1e-6)); return a.px; } });
}
// a scene entry: the piece where it was drawn, or moved by (dx, dy), drawn `dt` seconds ahead
const at = (id, dx = 0, dy = 0, dt = 0) => { const b = BOX[id] || FULL, e = { part: 'pk-' + id, x: b[0] + dx, y: b[1] + dy }; if (dt) e.dt = dt; return e; };
export const SCENES = [];
const spot = (name, pose, x, feet) => ({ name, pose, x, feet, height: 96, behind: 'front' });

// ================= cafe counter =================
{
  const F = 'st-cafe', WL = C('6ab0a4 4a9088 326e6c'), SH = hex('#3a7a74'), FL = C('d8a878 b8865a 90623e'), WD = C('f0c088 d09858 a06c38'), TOP = C('fff4e0 ecdcc0 c8b898'), MC = C('e8ecf4 b0b8c8 78809a'), SLATE = hex('#26343a'), CUP = C('ffffff f0e8d8 c8c0b0'), BN = C('f8eed8 e4d4b4 b8a888');
  P('cafe-wall', 'Cafe wall, teal with a dark dado', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 3, WL[2]);
    a.rect(0, 66, W, 30, WL[2]); a.rect(0, 66, W, 1, WL[0]); a.rect(0, 67, W, 1, SH);
    for (let x = 14; x < W; x += 26) { a.rect(x, 71, 1, 18, hex('#285c5c')); a.rect(x + 1, 71, 1, 18, SH); }
    a.rect(0, 92, W, 4, WD[1]); a.rect(0, 92, W, 1, WD[0]); a.rect(0, 96, W, H - 96, FL[2]);
    a.rect(77, 8, 48, 32, SH); a.rect(198, 23, 42, 2, SH); a.rect(198, 43, 42, 2, SH);
  });
  P('cafe-floor', 'Cafe floor, warm boards', 'mid', 'floors', F, (a) => { planks(a, FL); a.rect(80, 98, 160, 3, FL[2]); a.rect(3, 101, 15, 2, FL[2]); });
  P('chalk-menu', 'Chalk menu board', 'far', 'decor', F, (a) => {
    box(a, 74, 10, 48, 32, WD, 1, 1); a.rect(74, 10, 1, 32, WD[0]); a.rect(77, 13, 42, 26, SLATE);
    a.rect(80, 16, 16, 2, hex('#ffd07a'));
    for (let i = 0; i < 5; i++) { a.rect(80, 21 + i * 3, [18, 14, 20, 12, 16][i], 1, hex('#c8d8d8')); a.rect(102, 21 + i * 3, 3, 1, hex('#ff9a6a')); }
    // a chalk cup with its steam
    a.rect(109, 26, 6, 1, WHITE); a.rect(109, 27, 1, 5, WHITE); a.rect(114, 27, 1, 5, WHITE); a.rect(110, 32, 4, 1, WHITE); a.rect(115, 28, 2, 1, WHITE); a.put(116, 29, WHITE); a.rect(115, 30, 2, 1, WHITE);
    a.put(111, 23, hex('#c8d8d8')); a.put(112, 21, hex('#c8d8d8')); a.put(113, 23, hex('#c8d8d8')); a.rect(108, 35, 9, 1, hex('#ffd07a'));
  });
  const plank = (a, x, y, w) => { a.rect(x, y, w, 1, WD[0]); a.rect(x, y + 1, w, 1, WD[1]); a.rect(x, y + 2, w, 1, WD[2]); a.rect(x + 4, y + 3, 2, 3, WD[2]); a.rect(x + w - 6, y + 3, 2, 3, WD[2]); };
  P('cup-shelf', 'Shelf of coffee cups', 'far', 'furniture', F, (a) => {
    plank(a, 196, 24, 42);
    ['ffffff', 'ff9a8a', 'ffffff', 'ffd07a', 'ffffff'].forEach((c, i) => { const x = 199 + i * 8; a.rect(x, 19, 5, 5, hex('#' + c)); a.rect(x + 4, 20, 1, 4, i % 2 ? hex('#c07a5a') : CUP[2]); a.rect(x, 19, 5, 1, i % 2 ? HLT : WHITE); a.put(x + 5, 20, CUP[1]); a.put(x + 5, 22, CUP[2]); });
  });
  P('jar-shelf', 'Shelf of jars, beans and sugar', 'far', 'furniture', F, (a) => {
    plank(a, 196, 44, 42);
    ['6a4030', 'f4ead0', '8a5a3a', '7ab070'].forEach((c, i) => { const x = 199 + i * 10; a.rect(x, 36, 7, 8, hex('#d4f0ec')); a.rect(x + 1, 39 - (i & 1), 5, 5 + (i & 1), hex('#' + c)); a.rect(x, 36, 1, 8, WHITE); a.rect(x + 6, 37, 1, 7, hex('#8ac4bc')); a.rect(x, 34, 7, 2, i % 2 ? MC[1] : hex('#e0607a')); a.rect(x, 34, 7, 1, i % 2 ? MC[0] : hex('#ff9a8a')); });
  });
  P('back-bench', 'Back bench, cream cupboards', 'mid', 'furniture', F, (a) => {
    box(a, 80, 64, 160, 34, BN, 0, 2); a.rect(80, 64, 160, 1, BN[2]);
    a.rect(78, 60, 162, 3, WD[1]); a.rect(78, 60, 162, 1, WD[0]); a.rect(78, 63, 162, 1, WD[2]);
    for (let x = 80; x < 240; x += 27) { a.rect(x, 65, 1, 31, BN[2]); a.rect(x + 1, 65, 1, 31, BN[0]); a.rect(x + 20, 69, 4, 1, WD[1]); a.rect(x + 20, 70, 4, 1, WD[2]); }
  });
  P('espresso-machine', 'Espresso machine, steaming', 'near', 'props', F, (a, f) => {
    box(a, 88, 40, 32, 20, MC, 3, 2); a.rect(88, 40, 32, 4, hex('#e0607a')); a.rect(88, 40, 32, 1, hex('#ff9a8a')); a.rect(117, 41, 3, 3, hex('#a83c58'));
    a.rect(91, 47, 9, 5, hex('#2a3448')); a.put(93, 49, f % 12 < 6 ? hex('#7affb0') : hex('#3a8a60')); a.rect(95, 49, 3, 1, hex('#5a6a88'));
    disc(a, 109, 49, 2, 2, WHITE); a.put(109, 49, hex('#e0607a')); a.put(110, 48, hex('#2a3448'));
    a.rect(102, 53, 3, 3, MC[2]); a.rect(111, 53, 3, 3, MC[2]); a.rect(90, 58, 26, 1, hex('#2a3448'));
    a.rect(101, 55, 5, 3, WHITE); a.rect(105, 56, 1, 2, CUP[2]);
    a.line(120, 48, 123, 56, MC[2]); a.put(123, 57, MC[2]);
    steam(a, 102, 52, f, WHITE, hex('#a8d4cc')); steam(a, 123, 55, f + 5, WHITE, hex('#a8d4cc'), 1);
  });
  P('cup-stack', 'Stack of paper cups', 'near', 'props', F, (a) => { for (let i = 0; i < 3; i++) { a.rect(224, 48 + i * 4, 7, 4, WHITE); a.rect(224, 51 + i * 4, 7, 1, CUP[2]); a.rect(230, 48 + i * 4, 1, 3, CUP[1]); } a.rect(225, 58, 5, 2, hex('#e0607a')); });
  P('floor-plant', 'Tall plant in a clay pot', 'mid', 'plants', F, (a, f) => {
    const G = C('9ad878 5aa858 2e7048'), PT = C('e89a6a c8704a 94483a'), s = [0, 1, 0, -1][(f >> 3) % 4];
    for (const [dx, hh, c, lean] of [[0, 20, G[2], -4], [2, 30, G[1], -2], [5, 36, G[0], 0], [7, 28, G[1], 3], [9, 18, G[2], 5]]) for (let k = 0; k < hh; k++) { const x = 5 + dx + Math.round(((lean + (k > hh - 6 ? s : 0)) * k * k) / (hh * hh)); a.rect(x, 92 - k, k < hh - 3 ? 2 : 1, 1, c); }
    box(a, 4, 92, 13, 10, PT, 3, 1); a.rect(3, 91, 15, 2, PT[0]); a.rect(15, 91, 3, 2, PT[1]);
  });
  P('pendant-lamp', 'Hanging lamp, coral shade', 'front', 'lights', F, (a, f) => {
    const L = C('ffd0a0 ff9a6a c0603a'), on = f % 48 < 42 || f % 4 < 2, x = 214, len = 14;
    a.rect(x, 0, 1, len, hex('#2a3a40')); a.rect(x - 1, len - 2, 3, 2, L[2]);
    quad(a, len, x - 2, x + 2, len + 6, x - 8, x + 8, L[1]); quad(a, len, x - 2, x - 1, len + 6, x - 8, x - 5, L[0]); quad(a, len + 1, x + 2, x + 2, len + 6, x + 6, x + 8, L[2]);
    a.rect(x - 8, len + 7, 17, 1, on ? HLT : hex('#c8b070')); a.rect(x - 2, len + 8, 5, 2, on ? HLT : hex('#c8b070')); if (on) a.rect(x - 1, len + 9, 3, 1, WHITE);
  });
  P('cafe-counter', 'Cafe counter, wood front', 'front', 'furniture', F, (a) => {
    a.rect(84, 86, 156, 49, WD[1]);
    for (let x = 84; x < 240; x += 20) { a.rect(x, 88, 1, 43, WD[2]); a.rect(x + 1, 88, 1, 43, WD[0]); }
    a.rect(84, 86, 156, 2, hex('#7a5230')); a.rect(84, 96, 156, 1, WD[2]); a.rect(84, 97, 156, 1, WD[0]);
    a.rect(84, 130, 156, 5, hex('#704a28')); a.rect(84, 130, 156, 1, WD[2]); a.rect(84, 88, 2, 42, WD[0]);
    a.rect(81, 82, 159, 4, TOP[1]); a.rect(81, 82, 159, 1, TOP[0]); a.rect(81, 85, 159, 1, TOP[2]);
  });
  P('coffee-cup', 'Cup of coffee on a saucer, steaming', 'front', 'props', F, (a, f) => {
    a.rect(121, 83, 11, 1, CUP[0]); a.rect(122, 84, 9, 1, CUP[2]);
    a.rect(123, 77, 7, 6, CUP[0]); a.rect(129, 78, 1, 5, CUP[2]); a.rect(124, 82, 5, 1, CUP[1]); a.rect(124, 77, 5, 1, hex('#6a4030')); a.put(125, 77, hex('#b08060'));
    a.rect(130, 78, 2, 1, CUP[1]); a.put(132, 79, CUP[1]); a.put(132, 80, CUP[1]); a.rect(130, 81, 2, 1, CUP[2]);
    steam(a, 124, 74, f, WHITE, hex('#d8ecec'));
  });
  P('cake-stand', 'Cake under a glass dome', 'front', 'props', F, (a, f) => {
    a.rect(104, 84, 11, 1, CUP[2]); a.rect(105, 83, 9, 1, CUP[0]); a.rect(108, 80, 3, 3, CUP[1]); a.rect(108, 80, 1, 3, CUP[0]);
    a.rect(97, 78, 25, 1, CUP[0]); a.rect(99, 79, 21, 1, CUP[2]);
    a.rect(102, 70, 15, 8, hex('#f8dca8')); a.rect(102, 73, 15, 1, hex('#c07a5a')); a.rect(115, 70, 2, 8, hex('#d8b480'));
    a.rect(102, 68, 15, 3, hex('#ff9a8a')); a.rect(102, 68, 15, 1, hex('#ffc8b8')); a.put(104, 71, hex('#ff9a8a')); a.put(109, 71, hex('#ff9a8a')); a.put(113, 71, hex('#ff9a8a'));
    for (const x of [104, 109, 114]) { a.put(x, 67, hex('#d83a4a')); a.put(x, 66, hex('#ff7a7a')); }
    dome(a, 109, 77, 11, 15, hex('#d8f4f0')); a.rect(108, 59, 3, 3, hex('#d8f4f0')); a.put(109, 59, WHITE);
    const g = (f >> 3) % 6; a.rect(101, 66 + (g < 2 ? 0 : 1), 1, 5, WHITE); a.put(102, 64, WHITE); if (g === 0) a.put(103, 62, WHITE);
  });
  P('tip-jar', 'Tip jar with coins', 'front', 'props', F, (a, f) => {
    a.rect(197, 73, 10, 11, hex('#d4f0ec')); a.rect(197, 73, 1, 11, WHITE); a.rect(206, 74, 1, 10, hex('#8ac4bc')); a.rect(197, 83, 10, 1, hex('#8ac4bc')); a.rect(196, 72, 12, 1, hex('#8ac4bc')); a.rect(196, 72, 6, 1, WHITE);
    a.rect(198, 80, 8, 3, GOLD[1]); a.rect(198, 80, 3, 1, GOLD[0]); a.rect(202, 79, 3, 1, GOLD[0]); a.rect(203, 82, 3, 1, GOLD[2]); a.rect(199, 78, 2, 1, STEEL[0]);
    a.rect(201, 69, 4, 8, hex('#8ad09a')); a.rect(201, 69, 4, 1, hex('#c8f0c8')); a.rect(204, 70, 1, 7, hex('#5aa070')); a.put(202, 72, hex('#5aa070'));
    if ((f >> 2) % 6 === 0) { a.put(199, 75, WHITE); a.put(198, 75, HLT); a.put(200, 75, HLT); a.put(199, 74, HLT); a.put(199, 76, HLT); }
  });
  SCENES.push({ id: F, name: 'Cafe counter', kind: 'sets', w: W, h: H,
    spots: [spot('Behind the counter', 'stand', 160, 126), spot('Customer at the end of the counter', 'stand', 42, 126)],
    parts: [at('cafe-wall'), at('chalk-menu', 0, -5), at('cup-shelf', 0, -4), at('jar-shelf', 0, -4), at('cafe-floor'), at('floor-plant'), at('back-bench'), at('espresso-machine'), at('cup-stack'),
      at('cafe-counter'), at('cake-stand'), at('coffee-cup'), at('tip-jar'), at('pendant-lamp', -32), at('pendant-lamp', -174, 0, 1.5)] });
}

// ================= restaurant table =================
{
  const F = 'st-restaurant', WL = C('cc6e62 a84c50 7c3444'), SH = hex('#863a48'), WD = C('a06c48 7c4c36 573226'), FL = C('9a6448 7c4c3a 5a3428'), FR = C('f4dca0 d4aa60 946c38'), CL = C('ffffff f2eadc cfc4b0'), CU = C('6aaa84 3c7a60 285a4c'), RED = C('e8706a c04850 8a2c40');
  P('restaurant-wall', 'Restaurant wall, striped red over wood panels', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 3, WL[2]); a.rect(0, 8, W, 1, FR[1]);
    for (let x = 6; x < W; x += 12) a.rect(x, 9, 1, 57, SH);
    box(a, 0, 66, W, 30, WD, 0, 2); a.rect(0, 66, W, 2, WD[0]); a.rect(0, 68, W, 1, WD[2]);
    for (let x = 4; x < W; x += 30) { a.rect(x, 72, 22, 1, WD[2]); a.rect(x, 72, 1, 18, WD[2]); a.rect(x + 21, 73, 1, 17, WD[0]); a.rect(x + 1, 89, 21, 1, WD[0]); }
    a.rect(0, 96, W, H - 96, FL[2]);
    a.rect(161, 27, 24, 18, SH); a.rect(131, 23, 16, 22, SH);
  });
  P('evening-view', 'Evening sky over rooftops', 'sky', 'skies', F, (a, f) => {
    a.rect(16, 20, 44, 14, hex('#6a4a8a')); a.rect(16, 34, 44, 10, hex('#b8587c')); a.rect(16, 44, 44, 8, hex('#f08a5a')); a.rect(16, 52, 44, 10, hex('#ffc070'));
    disc(a, 44, 52, 4, 4, hex('#fff0b0'));
    a.put(22, 24, WHITE); a.put(50, 27, (f >> 3) % 4 ? WHITE : hex('#6a4a8a')); a.put(34, 22, (f >> 3) % 4 === 2 ? hex('#6a4a8a') : WHITE);
    [[16, 12, 8], [24, 18, 7], [31, 9, 9], [40, 14, 6], [46, 20, 8], [54, 11, 6]].forEach(([x, hh, w], i) => {
      a.rect(x, 62 - hh, w, hh, hex('#3a2a50')); a.rect(x, 62 - hh, 1, hh, hex('#5a4070'));
      for (let wy = 64 - hh; wy < 60; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 3) { const k = (wx * 7 + wy * 3 + i) % 5; if (k < 2 || (k === 2 && ((f >> 4) + wx) % 3)) a.rect(wx, wy, 1, 2, hex('#ffd880')); }
    });
  });
  P('restaurant-window', 'Window with green curtains', 'far', 'windows', F, (a) => {
    a.rect(12, 16, 52, 4, FR[1]); a.rect(12, 62, 52, 4, FR[1]); a.rect(12, 16, 4, 50, FR[1]); a.rect(60, 16, 4, 50, FR[1]);
    a.rect(12, 16, 52, 1, FR[0]); a.rect(12, 16, 1, 50, FR[0]); a.rect(63, 17, 1, 49, FR[2]); a.rect(16, 62, 44, 1, FR[2]); a.rect(59, 20, 1, 42, FR[2]);
    a.rect(37, 20, 2, 42, FR[1]); a.rect(16, 40, 44, 2, FR[1]); a.rect(16, 42, 44, 1, FR[2]);
    a.rect(9, 66, 58, 3, FR[0]); a.rect(9, 68, 58, 1, FR[1]); a.rect(9, 69, 58, 1, FR[2]);
    a.rect(6, 12, 64, 2, GOLD[1]); a.rect(6, 12, 64, 1, GOLD[0]); a.rect(5, 11, 2, 4, GOLD[2]); a.rect(69, 11, 2, 4, GOLD[2]);
    for (const [x, flip] of [[8, 0], [56, 1]]) {
      a.rect(x, 14, 12, 58, CU[1]);
      for (let i = 0; i < 12; i += 4) { a.rect(x + i + (flip ? 3 : 0), 14, 1, 58, flip ? CU[2] : CU[0]); a.rect(x + i + (flip ? 0 : 3), 14, 1, 58, flip ? CU[1] : CU[2]); }
      a.rect(x, 50, 12, 2, GOLD[1]); a.rect(x, 50, 12, 1, GOLD[0]); a.rect(x, 71, 12, 1, CU[2]);
    }
  });
  P('framed-landscape', 'Framed picture, hills', 'far', 'decor', F, (a) => {
    box(a, 168, 24, 24, 18, GOLD, 1, 1); a.rect(168, 24, 1, 18, GOLD[0]); a.rect(171, 27, 18, 12, hex('#bfe4f0'));
    disc(a, 184, 31, 2, 2, hex('#fff0b0')); quad(a, 33, 174, 176, 38, 171, 182, hex('#7ab070')); quad(a, 35, 182, 184, 38, 177, 188, hex('#4a8a60')); a.rect(171, 38, 18, 1, hex('#2e7048'));
  });
  P('framed-still-life', 'Framed picture, a pear', 'far', 'decor', F, (a) => {
    box(a, 204, 20, 16, 22, GOLD, 1, 1); a.rect(204, 20, 1, 22, GOLD[0]); a.rect(207, 23, 10, 16, hex('#3a3050'));
    a.rect(207, 35, 10, 4, hex('#8a5a3a')); a.rect(207, 35, 10, 1, hex('#b07a4a'));
    disc(a, 212, 33, 2, 2, hex('#d8c850')); a.rect(211, 28, 3, 3, hex('#d8c850')); a.put(211, 29, hex('#f4ec90')); a.put(213, 34, hex('#a89030')); a.put(212, 27, hex('#6a4030')); a.put(213, 26, hex('#5aa858'));
  });
  P('wall-sconce', 'Wall light, flickering', 'far', 'lights', F, (a, f) => {
    const on = f % 48 < 40 || f % 4 < 2, G = on ? HLT : hex('#e0c070');
    a.rect(79, 40, 3, 6, GOLD[1]); a.rect(79, 40, 1, 6, GOLD[0]); a.rect(78, 45, 5, 1, GOLD[2]); a.rect(80, 37, 1, 3, GOLD[2]);
    quad(a, 30, 78, 82, 36, 76, 84, hex('#ffe0a0')); quad(a, 30, 78, 78, 36, 76, 77, WHITE); quad(a, 31, 82, 82, 36, 83, 84, hex('#e0a860'));
    a.rect(77, 37, 7, 1, G); a.rect(78, 29, 5, 1, G);
  });
  P('restaurant-floor', 'Restaurant floor, dark boards', 'mid', 'floors', F, (a) => { planks(a, FL); for (const x of [8, 176]) a.rect(x, 101, 48, 2, FL[2]); a.rect(100, 124, 40, 3, FL[2]); });
  P('back-table', 'Small table with a candle', 'mid', 'furniture', F, (a, f) => {
    a.rect(29, 91, 3, 10, WD[2]); a.rect(29, 91, 1, 10, WD[1]); a.rect(24, 100, 13, 2, WD[2]); a.rect(24, 100, 13, 1, WD[1]);
    a.rect(16, 80, 29, 2, CL[0]); a.rect(17, 82, 27, 9, CL[1]); a.rect(41, 82, 3, 9, CL[2]); a.rect(17, 82, 27, 1, CL[2]);
    for (let x = 17; x < 44; x += 4) a.clear(x, 90);
    a.rect(21, 79, 6, 1, CL[2]); a.rect(34, 79, 6, 1, CL[2]); a.rect(29, 75, 2, 5, hex('#fff0d0')); a.put(30, 76, CL[2]); flame(a, 29, 74, f);
  });
  const chair = (flip) => (a) => { const m = (x) => (flip ? 60 - x : x), r = (x, y, w, h, c) => a.rect(flip ? 60 - x - w + 1 : x, y, w, h, c);
    r(6, 72, 2, 30, WD[1]); r(6, 72, 1, 30, flip ? WD[2] : WD[0]); r(13, 88, 2, 14, WD[2]); r(6, 88, 9, 2, WD[1]); r(7, 86, 8, 2, RED[1]); r(7, 86, 8, 1, RED[0]); r(6, 95, 8, 1, WD[2]); a.put(m(6), 71, WD[1]); };
  P('back-chair-left', 'Dining chair, side on, facing right', 'mid', 'furniture', F, chair(0));
  P('back-chair-right', 'Dining chair, side on, facing left', 'mid', 'furniture', F, chair(1));
  P('dining-chair', 'High-backed dining chair, red padding', 'mid', 'furniture', F, (a) => {
    a.rect(103, 66, 3, 60, WD[1]); a.rect(134, 66, 3, 60, WD[1]); a.rect(103, 66, 1, 60, WD[0]); a.rect(136, 66, 1, 60, WD[2]);
    a.rect(103, 64, 34, 4, WD[1]); a.rect(105, 63, 30, 1, WD[1]); a.rect(105, 63, 28, 1, WD[0]); a.rect(106, 68, 28, 1, WD[2]);
    a.rect(107, 70, 26, 31, RED[1]); a.rect(107, 70, 26, 1, RED[0]); a.rect(131, 71, 2, 30, RED[2]);
    for (const [x, y] of [[113, 77], [126, 77], [119, 85], [113, 93], [126, 93]]) { a.put(x, y, RED[2]); a.put(x, y - 1, RED[0]); }
    a.rect(101, 104, 38, 4, RED[1]); a.rect(101, 104, 38, 1, RED[0]); a.rect(101, 107, 38, 1, RED[2]); a.rect(101, 108, 38, 2, WD[2]);
    a.rect(102, 110, 3, 16, WD[1]); a.rect(135, 110, 3, 16, WD[2]);
  });
  P('dining-table', 'Dining table with a white cloth', 'front', 'furniture', F, (a) => {
    a.rect(44, 99, 153, 36, CL[1]); a.rect(191, 100, 6, 35, CL[2]); a.rect(44, 99, 2, 36, CL[0]);
    a.rect(44, 92, 153, 7, CL[0]); a.rect(44, 98, 153, 1, CL[2]); a.rect(44, 92, 153, 1, hex('#e4dac8')); a.rect(44, 99, 153, 1, CL[0]);
    a.rect(56, 103, 1, 32, CL[2]); a.rect(70, 108, 1, 27, CL[2]); a.rect(176, 104, 1, 31, CL[2]);
    for (let x = 50; x < 188; x += 8) { a.put(x, 117, CL[2]); a.put(x + 1, 116, CL[2]); a.put(x + 2, 117, CL[2]); a.put(x + 1, 118, CL[2]); }
    a.rect(46, 124, 145, 1, hex('#e4dac8'));
  });
  P('dinner-plate', 'Plate of pasta', 'front', 'props', F, (a) => {
    disc(a, 120, 95, 11, 2, hex('#5a8ac8')); a.rect(110, 97, 21, 1, hex('#3a5a94')); disc(a, 120, 95, 9, 1, WHITE);
    a.rect(115, 93, 10, 2, hex('#f8d070')); a.rect(116, 92, 8, 1, hex('#ffe8a0')); a.rect(116, 95, 8, 1, hex('#d8a040')); a.rect(118, 92, 3, 1, hex('#e0503a')); a.put(122, 93, hex('#e0503a')); a.put(121, 91, hex('#5aa858')); a.put(122, 92, hex('#5aa858'));
  });
  P('table-fork', 'Fork', 'front', 'props', F, (a) => { a.rect(104, 94, 1, 4, STEEL[1]); a.rect(103, 92, 3, 2, STEEL[1]); a.put(104, 92, CL[1]); a.put(103, 91, STEEL[1]); a.put(105, 91, STEEL[1]); a.put(104, 97, STEEL[2]); });
  P('table-knife', 'Knife', 'front', 'props', F, (a) => { a.rect(135, 91, 2, 4, STEEL[1]); a.rect(135, 91, 1, 4, STEEL[0]); a.put(136, 91, CL[1]); a.rect(135, 95, 1, 3, STEEL[2]); });
  P('water-glass', 'Glass of water', 'front', 'props', F, (a, f) => {
    a.rect(142, 82, 7, 8, hex('#e0f4f6')); a.rect(143, 85, 5, 4, hex('#9cd4e8')); a.rect(143, 85, 5, 1, hex('#c8ecf4')); a.rect(142, 82, 1, 8, WHITE); a.rect(148, 83, 1, 7, hex('#9cc8d0'));
    a.put(142, 89, hex('#9cc8d0')); a.rect(143, 90, 5, 1, hex('#9cc8d0')); a.rect(145, 91, 1, 4, hex('#c8e8ec')); a.rect(142, 95, 7, 1, hex('#c8e8ec')); a.rect(142, 95, 3, 1, WHITE);
    if ((f >> 3) % 6 === 1) a.put(144, 83, HLT);
  });
  P('table-candle', 'Candle in a brass holder, flickering', 'front', 'props', F, (a, f) => {
    a.rect(82, 95, 11, 2, GOLD[1]); a.rect(82, 95, 11, 1, GOLD[0]); a.rect(83, 97, 9, 1, GOLD[2]); a.rect(86, 90, 3, 5, GOLD[1]); a.rect(88, 90, 1, 5, GOLD[2]); a.rect(84, 89, 7, 1, GOLD[0]); a.rect(92, 93, 2, 1, GOLD[2]); a.put(94, 92, GOLD[2]);
    a.rect(86, 79, 3, 10, hex('#fff4e0')); a.rect(88, 80, 1, 9, hex('#d8c8a8')); a.put(86, 80, hex('#fff4e0')); a.put(85, 81, hex('#fff4e0')); a.put(85, 82, hex('#d8c8a8'));
    a.put(87, 78, DARK); flame(a, 87, 77, f, 1);
  });
  P('bud-vase', 'Small vase with a rose', 'front', 'props', F, (a, f) => {
    const B = C('8ab8e8 5a8ac8 3a5a94'), s = (f >> 4) % 2;
    a.rect(160, 89, 7, 7, B[1]); a.rect(160, 89, 2, 7, B[0]); a.rect(165, 90, 2, 6, B[2]); a.rect(161, 96, 5, 1, B[2]); a.rect(162, 86, 3, 3, B[1]); a.rect(161, 85, 5, 1, B[0]);
    a.rect(163, 78, 1, 7, hex('#3c7a60')); a.rect(164, 81, 2, 1, hex('#5aa858')); a.put(166, 80, hex('#5aa858')); a.put(162, 83, hex('#5aa858'));
    disc(a, 163 + s, 75, 2, 2, RED[1]); a.put(162 + s, 74, RED[0]); a.put(164 + s, 76, RED[2]); a.put(163 + s, 75, RED[2]);
  });
  SCENES.push({ id: F, name: 'Restaurant table', kind: 'sets', w: W, h: H,
    spots: [spot('Seated at the table', 'sit', 120, 104), spot('Standing by the table', 'stand', 218, 126)],
    parts: [at('restaurant-wall'), at('evening-view'), at('restaurant-window'), at('framed-landscape', -10), at('framed-still-life', -76), at('wall-sconce'), at('wall-sconce', 110, 0, 1.3),
      at('restaurant-floor'), at('back-chair-left'), at('back-table'), at('back-chair-right'), at('back-chair-left', 168), at('back-table', 168, 0, 0.6), at('dining-chair'),
      at('dining-table'), at('dinner-plate'), at('table-fork'), at('table-knife'), at('water-glass'), at('table-candle'), at('bud-vase')] });
}

// ================= diner counter =================
{
  const F = 'st-diner', CR = C('fff4d8 f4e0b4 d0b888'), MT = C('c4f0e0 94d4c4 62aca0'), RED = C('f0786a d04840 922c38'), BN = C('f8f0dc e8dcc0 c0b090');
  P('diner-wall', 'Diner wall, cream over mint tiles', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, CR[1]); a.rect(0, 0, W, 3, CR[2]);
    a.rect(0, 54, W, 42, MT[1]); for (let x = 5; x < W; x += 10) a.rect(x, 55, 1, 37, MT[2]); for (let y = 64; y < 92; y += 10) a.rect(0, y, W, 1, MT[2]); a.rect(0, 54, W, 1, MT[0]);
    a.rect(0, 49, W, 4, RED[1]); a.rect(0, 49, W, 1, RED[0]); a.rect(0, 53, W, 1, STEEL[1]);
    a.rect(0, 92, W, 4, DARK); a.rect(0, 96, W, H - 96, DARK);
    a.rect(129, 9, 48, 18, CR[2]); disc(a, 210, 21, 8, 8, CR[2]); a.rect(78, 21, 42, 24, CR[2]);
  });
  P('diner-floor', 'Checkered floor, black and white', 'mid', 'floors', F, (a) => {
    const A = hex('#f4f0e4'), B = hex('#2e2e40');
    for (let r = 0; r < 5; r++) for (let y = TILE_ROWS[r]; y < TILE_ROWS[r + 1]; y++) for (let x = 0; x < W; x++) { const lit = (tileCol(x, y) + r) & 1, sh = y > 97 && y < 101 && x >= 70; a.put(x, y, lit ? (sh ? hex('#b0ac9c') : A) : sh ? hex('#1e1e2a') : B); }
    a.rect(0, 96, W, 1, hex('#1e1e2a')); a.rect(22, 127, 17, 1, hex('#1e1e2a'));
  });
  const GL = { O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', E: '11111 10000 10000 11110 10000 10000 11111', N: '10001 11001 10101 10011 10001 10001 10001' };
  P('open-sign', 'Neon sign that says open, blinking', 'far', 'lights', F, (a, f) => {
    const p = f % 48, on = p < 30 || (p >= 34 && p < 38) || p >= 42, L = on ? hex('#ff8ab0') : hex('#6a3a50'), TB = hex('#7af0ff');
    a.rect(126, 6, 48, 18, DARK); a.rect(126, 6, 48, 1, hex('#4a4a60')); a.rect(126, 6, 1, 18, hex('#4a4a60')); a.rect(173, 7, 1, 17, hex('#16161e')); a.rect(126, 23, 48, 1, hex('#16161e'));
    a.rect(129, 8, 42, 1, TB); a.rect(129, 21, 42, 1, TB); a.rect(128, 9, 1, 12, TB); a.rect(171, 9, 1, 12, TB);
    'OPEN'.split('').forEach((ch, i) => GL[ch].split(' ').forEach((row, y) => { for (let x = 0; x < 5; x++) if (row[x] === '1') a.put(135 + i * 8 + x, 11 + y, L); }));
    if (on) { a.put(135, 12, WHITE); a.put(143, 11, WHITE); a.put(151, 11, WHITE); a.put(159, 11, WHITE); }
    a.rect(136, 3, 1, 3, STEEL[2]); a.rect(163, 3, 1, 3, STEEL[2]);
  });
  P('diner-clock', 'Chrome wall clock', 'far', 'decor', F, (a, f) => { clock(a, 208, 19, 8, f, [STEEL[1], hex('#fff8ec'), DARK, RED[1]]); for (let x = 203; x <= 208; x++) a.put(x, x < 205 ? 13 - (x - 203) + 1 : 11, STEEL[0]); a.put(202, 15, STEEL[0]); a.put(201, 17, STEEL[0]); });
  P('kitchen-hatch', 'Kitchen hatch with order tickets', 'far', 'windows', F, (a, f) => {
    box(a, 76, 22, 42, 24, STEEL, 1, 1); a.rect(76, 22, 1, 24, STEEL[0]); a.rect(79, 25, 36, 18, hex('#3a3040')); a.rect(79, 25, 36, 1, hex('#241c2c'));
    a.rect(84, 36, 12, 7, hex('#5a4a60')); a.rect(100, 33, 10, 10, hex('#4a3c54')); a.rect(84, 36, 12, 1, hex('#7a6880'));
    a.rect(82, 27, 30, 2, f % 24 < 20 ? hex('#ffb85a') : hex('#e89040')); a.rect(82, 29, 30, 1, hex('#8a5a48'));
    a.rect(79, 25, 36, 1, STEEL[2]);
    [83, 90, 103].forEach((x, i) => { const s = i === 1 && (f >> 2) % 6 < 2 ? 1 : 0; a.rect(x, 26, 4, 3, WHITE); a.rect(x + s, 29, 4, 4, WHITE); a.put(x + 1 + s, 30, hex('#8a90a0')); a.put(x + 2 + s, 30, hex('#8a90a0')); a.put(x + 1 + s, 32, RED[1]); });
    a.rect(74, 44, 46, 3, STEEL[0]); a.rect(74, 46, 46, 1, STEEL[2]);
    a.rect(108, 41, 5, 3, GOLD[1]); a.rect(109, 40, 3, 1, GOLD[0]); a.put(110, 39, GOLD[2]); a.put(108, 41, GOLD[0]);
  });
  P('globe-lamp', 'Hanging globe lamp', 'far', 'lights', F, (a, f) => {
    const on = f % 48 < 44 || f % 4 < 2;
    a.rect(100, 0, 1, 7, DARK); a.rect(98, 7, 5, 2, STEEL[2]); a.rect(98, 7, 5, 1, STEEL[1]);
    disc(a, 100, 14, 5, 5, on ? hex('#fff4c8') : hex('#e8d8a0')); disc(a, 98, 12, 2, 2, on ? WHITE : hex('#fff4c8')); for (const [x, y] of [[103, 17], [104, 16], [102, 18], [104, 15]]) a.put(x, y, hex('#e0c078'));
  });
  P('diner-bench', 'Back bench, cream with a steel top', 'mid', 'furniture', F, (a) => {
    box(a, 70, 64, 170, 34, BN, 0, 2); a.rect(70, 64, 170, 1, BN[2]);
    for (let x = 70; x < 240; x += 28) { a.rect(x, 65, 1, 31, BN[2]); a.rect(x + 12, 68, 5, 1, STEEL[2]); a.rect(x + 12, 67, 5, 1, STEEL[0]); }
    a.rect(70, 88, 170, 2, RED[1]); a.rect(70, 88, 170, 1, RED[0]);
    a.rect(68, 60, 172, 4, STEEL[1]); a.rect(68, 60, 172, 1, STEEL[0]); a.rect(68, 63, 172, 1, STEEL[2]);
  });
  P('pie-case', 'Glass pie case', 'near', 'props', F, (a, f) => {
    a.rect(188, 36, 44, 24, hex('#d8f2ee')); a.rect(188, 36, 44, 2, STEEL[1]); a.rect(188, 36, 44, 1, STEEL[0]); a.rect(188, 58, 44, 2, STEEL[1]); a.rect(188, 59, 44, 1, STEEL[2]);
    a.rect(188, 38, 1, 20, WHITE); a.rect(231, 38, 1, 20, STEEL[2]); a.rect(189, 47, 42, 1, hex('#8ac4bc'));
    const pie = (x, y, top, lit, gap) => { a.rect(x, y - 2, 16, 2, hex('#d89a50')); a.rect(x + 1, y, 14, 1, hex('#a86a30')); a.rect(x + 1, y - 4, 14, 2, top); a.rect(x + 2, y - 5, 12, 1, lit); if (gap) { a.rect(x + 10, y - 5, 4, 3, hex('#d8f2ee')); a.rect(x + 9, y - 4, 1, 2, hex('#a86a30')); } };
    pie(191, 46, hex('#fff4dc'), WHITE, 0); for (const x of [194, 198, 202]) a.put(x, 40, WHITE);
    a.rect(212, 41, 8, 5, hex('#f8dca8')); a.rect(212, 40, 8, 2, hex('#ff9a8a')); a.rect(212, 43, 8, 1, hex('#c07a5a')); a.put(215, 39, RED[1]); a.rect(222, 44, 6, 2, hex('#d89a50')); a.rect(222, 43, 6, 1, hex('#8a4a60'));
    pie(193, 57, hex('#c8404a'), hex('#f07a6a'), 1); pie(213, 57, hex('#e8b050'), hex('#ffd888'), 0); for (const x of [216, 220, 224]) a.put(x, 53, hex('#a86a30'));
    const g = (f >> 3) % 6; if (g < 2) { a.line(191 + g * 3, 45, 196 + g * 3, 39, WHITE); a.line(193 + g * 3, 45, 197 + g * 3, 40, WHITE); }
  });
  P('coffee-pot', 'Coffee pot on a hot plate, steaming', 'near', 'props', F, (a, f) => {
    a.rect(78, 56, 16, 4, DARK); a.rect(78, 56, 16, 1, hex('#4a4a60')); a.put(91, 58, f % 12 < 8 ? hex('#ff5a4a') : hex('#8a2c38'));
    a.rect(81, 47, 10, 9, hex('#d8f0ec')); a.rect(80, 49, 12, 6, hex('#d8f0ec')); a.rect(81, 51, 10, 5, hex('#4a2c20')); a.rect(80, 51, 1, 4, hex('#4a2c20')); a.rect(91, 51, 1, 4, hex('#2e1a14')); a.rect(81, 51, 10, 1, hex('#7a4a30')); a.rect(81, 48, 1, 3, WHITE);
    a.rect(81, 45, 10, 2, DARK); a.put(80, 46, DARK); a.rect(92, 47, 2, 1, DARK); a.rect(94, 47, 1, 7, DARK); a.rect(92, 53, 2, 1, DARK);
    steam(a, 84, 42, f, WHITE, hex('#e8dcc0'));
  });
  P('diner-stool', 'Chrome stool, red seat', 'mid', 'furniture', F, (a) => {
    a.rect(22, 124, 17, 2, STEEL[1]); a.rect(22, 124, 17, 1, STEEL[0]); a.rect(24, 126, 13, 1, STEEL[2]);
    a.rect(29, 102, 3, 22, STEEL[1]); a.rect(29, 102, 1, 22, STEEL[0]); a.rect(31, 102, 1, 22, STEEL[2]);
    a.rect(24, 114, 13, 1, STEEL[0]); a.rect(24, 115, 13, 1, STEEL[2]); a.rect(24, 112, 1, 2, STEEL[1]); a.rect(36, 112, 1, 2, STEEL[2]);
    a.rect(21, 96, 19, 4, RED[1]); a.rect(22, 95, 17, 1, RED[0]); a.rect(36, 97, 4, 3, RED[2]); a.rect(21, 100, 19, 2, STEEL[1]); a.rect(21, 100, 19, 1, STEEL[0]); a.rect(23, 102, 15, 1, STEEL[2]); a.clear(21, 101); a.clear(39, 101);
  });
  P('diner-counter', 'Diner counter, red with a chrome edge', 'front', 'furniture', F, (a, f) => {
    a.rect(62, 88, 178, 47, RED[1]); a.rect(62, 88, 178, 2, RED[2]); a.rect(62, 90, 3, 38, RED[0]);
    a.rect(62, 100, 178, 2, CR[0]); a.rect(62, 104, 178, 1, CR[0]);
    for (let x = 98; x < 240; x += 44) { a.rect(x, 90, 3, 38, STEEL[1]); a.rect(x, 90, 1, 38, STEEL[0]); a.rect(x + 2, 90, 1, 38, STEEL[2]); }
    a.rect(62, 128, 178, 7, DARK); a.rect(62, 128, 178, 1, STEEL[2]);
    a.rect(60, 82, 180, 3, hex('#fff8ec')); a.rect(60, 84, 180, 1, hex('#e0d4c0'));
    a.rect(60, 85, 180, 3, STEEL[1]); a.rect(60, 85, 180, 1, STEEL[0]); a.rect(60, 87, 180, 1, STEEL[2]);
    const g = f % 48; if (g < 24) { const x = 64 + (g >> 1) * 15; a.rect(x, 85, 6, 1, WHITE); a.rect(x + 2, 86, 6, 1, WHITE); }
  });
  P('milkshake', 'Strawberry milkshake with a cherry', 'front', 'props', F, (a, f) => {
    const PK = C('ffd8e4 ffb0c8 e080a0');
    for (let y = 70; y <= 80; y++) { const ins = y > 77 ? 1 : 0; a.rect(92 + ins, y, 8 - ins * 2, 1, PK[1]); a.put(92 + ins, y, PK[0]); a.put(99 - ins, y, PK[2]); }
    a.rect(95, 81, 2, 2, hex('#d8f0ec')); a.rect(93, 83, 6, 1, hex('#d8f0ec')); a.rect(93, 84, 6, 1, hex('#9cc8d0')); a.rect(93, 73, 1, 4, WHITE);
    a.rect(92, 68, 8, 2, WHITE); a.rect(93, 66, 6, 2, WHITE); a.rect(94, 65, 4, 1, WHITE); a.rect(98, 69, 2, 1, hex('#e0d4c8')); a.rect(97, 67, 2, 1, hex('#e0d4c8'));
    a.rect(94, 63, 3, 2, RED[1]); a.put(94, 63, RED[0]); a.put(96, 62, hex('#6a4030')); a.put(97, 61, hex('#6a4030'));
    for (let k = 0; k < 9; k++) a.put(98 + (k > 5 ? 1 : 0) + (k > 7 ? 1 : 0), 67 - k, (k + (f >> 3)) % 2 ? RED[1] : WHITE);
  });
  P('napkin-holder', 'Chrome napkin holder', 'front', 'props', F, (a) => {
    a.rect(113, 73, 9, 4, WHITE); a.rect(113, 73, 9, 1, hex('#e0d4c8')); a.rect(115, 72, 6, 1, WHITE);
    box(a, 111, 76, 13, 8, STEEL, 2, 1); a.rect(111, 76, 1, 8, STEEL[0]); a.rect(114, 79, 6, 3, WHITE); a.rect(114, 79, 6, 1, STEEL[2]); a.rect(110, 84, 15, 1, STEEL[2]);
  });
  P('ketchup-bottle', 'Ketchup bottle', 'front', 'props', F, (a) => {
    a.rect(184, 75, 6, 10, RED[1]); a.rect(184, 75, 1, 10, RED[0]); a.rect(189, 75, 1, 10, RED[2]); a.rect(185, 73, 4, 2, RED[1]); a.put(185, 73, RED[0]); a.rect(184, 84, 6, 1, RED[2]);
    a.rect(185, 78, 4, 3, CR[0]); a.put(186, 79, RED[1]); a.put(187, 79, RED[1]); a.rect(185, 70, 4, 3, WHITE); a.rect(188, 71, 1, 2, hex('#d0c8c0')); a.rect(186, 68, 2, 2, WHITE);
  });
  P('burger-plate', 'Burger and fries on a plate', 'front', 'props', F, (a) => {
    a.rect(194, 83, 26, 1, WHITE); a.rect(196, 84, 22, 1, hex('#c8c0b0'));
    a.rect(198, 80, 12, 3, hex('#d89a50')); a.rect(198, 82, 12, 1, hex('#a86a30')); a.rect(197, 78, 14, 2, hex('#6a3a28')); a.rect(197, 78, 14, 1, hex('#8a5038'));
    a.rect(197, 77, 14, 1, hex('#ffd040')); a.put(200, 78, hex('#ffd040')); a.put(207, 78, hex('#ffd040')); a.put(208, 79, hex('#ffd040'));
    for (let x = 196; x < 212; x++) a.put(x, 76 - (x % 3 === 0 ? 0 : 0), hex('#6ac850')); for (const x of [196, 199, 203, 206, 210]) a.put(x, 77, hex('#6ac850'));
    a.rect(198, 72, 12, 4, hex('#e8aa5c')); a.rect(199, 71, 10, 1, hex('#e8aa5c')); a.rect(199, 72, 8, 1, hex('#f8cc88')); a.rect(208, 73, 2, 3, hex('#c0843c')); for (const [x, y] of [[201, 73], [204, 72], [206, 74]]) a.put(x, y, HLT);
    [[212, 6], [213, 8], [214, 5], [215, 9], [216, 7], [217, 5], [218, 4]].forEach(([x, hh], i) => { a.rect(x, 83 - hh, 1, hh, i % 2 ? hex('#e0a830') : hex('#ffd860')); });
  });
  SCENES.push({ id: F, name: 'Diner counter', kind: 'sets', w: W, h: H,
    spots: [spot('Behind the counter', 'stand', 150, 126), spot('On the end stool', 'sit', 30, 96)],
    parts: [at('diner-wall'), at('open-sign'), at('diner-clock'), at('kitchen-hatch', 0, -4), at('globe-lamp', -40), at('globe-lamp', -88, 0, 2), at('diner-floor'), at('diner-bench'), at('pie-case'), at('coffee-pot'), at('diner-stool'),
      at('diner-counter'), at('milkshake'), at('napkin-holder'), at('ketchup-bottle'), at('burger-plate')] });
}

// ================= bakery =================
{
  const F = 'st-bakery', CR = C('fdecc8 f2d8a4 d2b484'), BL = C('b4dce0 88bccc 6094ac'), FRW = C('ffffff f0e8d8 c0b4a0'), WD = C('f0c088 d09858 a06c38'), BR = C('e8a280 c87c5c 9a5646'), TL = C('ecc09a d6a47c ae8260'), ST = C('f0e8d8 d8ccb8 a89c8c'), BD = C('f8cc80 e0a050 a86a30');
  P('bakery-wall', 'Bakery wall, cream over blue', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, CR[1]); a.rect(0, 0, W, 3, CR[2]);
    a.rect(0, 68, W, 28, BL[1]); a.rect(0, 68, W, 2, FRW[0]); a.rect(0, 70, W, 1, BL[2]);
    for (let x = 10; x < W; x += 20) { a.rect(x, 73, 1, 17, BL[2]); a.rect(x + 1, 73, 1, 17, BL[0]); }
    a.rect(0, 92, W, 4, FRW[1]); a.rect(0, 92, W, 1, FRW[0]); a.rect(0, 96, W, H - 96, TL[2]);
    a.rect(142, 31, 58, 2, CR[2]); a.rect(142, 51, 58, 2, CR[2]); a.rect(11, 19, 54, 52, CR[2]);
  });
  P('street-view', 'Street outside, a shop across the road', 'sky', 'skies', F, (a, f) => {
    a.rect(11, 19, 48, 44, hex('#a8daf6')); a.rect(11, 19, 48, 10, hex('#7cc6f2'));
    a.rect(11, 36, 22, 20, hex('#f4b8a4')); a.rect(11, 36, 22, 1, hex('#fcd8c8')); a.rect(33, 32, 26, 24, hex('#f4dca0')); a.rect(33, 32, 26, 1, hex('#fff0c8')); a.rect(33, 33, 1, 23, hex('#d0b070'));
    a.rect(15, 41, 6, 7, hex('#7a98b4')); a.rect(24, 41, 6, 7, hex('#7a98b4')); a.rect(15, 41, 6, 1, WHITE); a.rect(24, 41, 6, 1, WHITE);
    a.rect(38, 37, 7, 8, hex('#7a98b4')); a.rect(49, 37, 7, 8, hex('#7a98b4')); a.rect(42, 48, 8, 8, hex('#5a7a68')); a.rect(42, 48, 8, 1, hex('#8ab098')); a.put(48, 52, HLT);
    a.rect(11, 56, 48, 3, hex('#d8d0c4')); a.rect(11, 59, 48, 4, hex('#8a8a98')); a.rect(11, 56, 48, 1, hex('#f0ece0'));
    const bx = 14 + ((f >> 2) % 12) * 4; a.rect(bx, 24, 2, 1, DARK); a.put(bx - 1, 23 + ((f >> 2) & 1), DARK); a.put(bx + 2, 23 + ((f >> 2) & 1), DARK);
  });
  P('striped-awning', 'Striped awning, red and white', 'sky', 'structures', F, (a, f) => {
    const s = (f >> 3) % 2;
    for (let x = 11; x < 59; x++) { const red = ((x - 11) >> 2) % 2 === 0, c = red ? hex('#e0505a') : hex('#fff4e8'), k = (x - 11 + s) % 8; a.rect(x, 19, 1, 8 + (k === 2 || k === 3 || k === 4 ? 2 : k === 1 || k === 5 ? 1 : 0), c); a.put(x, 26, red ? hex('#a83a48') : hex('#d8c8b8')); }
    a.rect(11, 19, 48, 1, hex('#fff4e8'));
  });
  P('bakery-window', 'Shop window, white frame', 'far', 'windows', F, (a) => {
    a.rect(8, 16, 54, 3, FRW[1]); a.rect(8, 63, 54, 3, FRW[1]); a.rect(8, 16, 3, 50, FRW[1]); a.rect(59, 16, 3, 50, FRW[1]);
    a.rect(8, 16, 54, 1, FRW[0]); a.rect(8, 16, 1, 50, FRW[0]); a.rect(61, 17, 1, 49, FRW[2]); a.rect(11, 63, 48, 1, FRW[2]); a.rect(58, 19, 1, 44, FRW[2]);
    a.rect(34, 19, 2, 44, FRW[1]); a.rect(35, 19, 1, 44, FRW[2]);
    a.rect(6, 66, 58, 3, FRW[0]); a.rect(6, 68, 58, 1, FRW[1]); a.rect(6, 69, 58, 1, FRW[2]);
  });
  const shelf = (a, y) => { a.rect(140, y, 58, 1, WD[0]); a.rect(140, y + 1, 58, 1, WD[1]); a.rect(140, y + 2, 58, 1, WD[2]); a.rect(145, y + 3, 2, 3, WD[2]); a.rect(191, y + 3, 2, 3, WD[2]); };
  const loaf = (a, x, y, w, h, score) => { a.rect(x, y - h + 2, w, h - 2, BD[1]); a.rect(x + 1, y - h, w - 2, 2, BD[1]); a.rect(x + 1, y - h, w - 3, 1, BD[0]); a.rect(x, y - h + 2, 1, h - 3, BD[0]); a.rect(x + w - 1, y - h + 2, 1, h - 2, BD[2]); a.rect(x, y - 1, w, 1, BD[2]); for (let i = 0; i < score; i++) a.line(x + 2 + i * 3, y - h + 3, x + 3 + i * 3, y - h + 1, BD[2]); };
  P('loaf-shelf', 'Shelf of loaves', 'far', 'furniture', F, (a) => {
    shelf(a, 34); loaf(a, 143, 34, 13, 8, 3); disc(a, 165, 29, 6, 4, BD[1]); a.rect(160, 33, 11, 1, BD[2]); a.rect(161, 25, 6, 1, BD[0]); a.line(163, 30, 167, 26, BD[2]); a.line(166, 31, 169, 28, BD[2]);
    loaf(a, 175, 34, 11, 6, 2); loaf(a, 187, 34, 9, 9, 2);
  });
  P('baguette-shelf', 'Shelf with a basket of baguettes', 'far', 'furniture', F, (a) => {
    shelf(a, 54);
    [[144, 17], [147, 19], [150, 16], [153, 18]].forEach(([x, hh], i) => { a.rect(x, 54 - hh, 3, hh, BD[1]); a.rect(x, 54 - hh, 1, hh, BD[0]); a.rect(x + 2, 54 - hh + 1, 1, hh - 1, BD[2]); a.put(x + 1, 53 - hh, BD[1]); for (let k = 3; k < hh - 8; k += 4) a.put(x + 1, 54 - hh + k + (i & 1), BD[2]); });
    box(a, 142, 46, 16, 8, C('e8c890 c8a060 94703c'), 2, 1); for (let x = 144; x < 157; x += 3) a.rect(x, 47, 1, 6, hex('#94703c'));
    for (const [x, y] of [[166, 51], [173, 51], [169, 47]]) { disc(a, x, y, 3, 2, BD[1]); a.rect(x - 2, y - 2, 3, 1, BD[0]); a.rect(x - 2, y + 2, 5, 1, BD[2]); }
    a.rect(181, 50, 14, 4, hex('#d89a50')); a.rect(182, 48, 12, 2, hex('#c8404a')); a.rect(182, 48, 12, 1, hex('#f07a6a')); a.rect(181, 53, 14, 1, BD[2]); for (const x of [184, 188, 191]) a.put(x, 49, BD[0]);
  });
  P('pretzel-sign', 'Hanging pretzel sign, swinging', 'far', 'decor', F, (a, f) => {
    const s = [-1, 0, 1, 0][(f >> 3) % 4], x = 90 + s;
    a.rect(88, 3, 32, 2, DARK); a.line(96, 5, 95 + s, 9, DARK); a.line(112, 5, 111 + s, 9, DARK);
    box(a, x, 9, 28, 14, WD, 2, 1); a.rect(x, 9, 1, 14, WD[0]);
    const B = hex('#8a4a28'), px = x + 8, py = 12;
    ['..###..###..', '.#...##...#.', '.#...##...#.', '..#.#..#.#..', '...##..##...', '..#.####.#..', '.##......##.'].forEach((row, j) => { for (let i = 0; i < 12; i++) if (row[i] === '#') a.put(px + i, py + j, B); });
    a.put(px + 2, py, hex('#c8804a')); a.put(px + 8, py, hex('#c8804a'));
  });
  P('bakery-floor', 'Bakery floor, clay tiles', 'mid', 'floors', F, (a) => {
    a.rect(0, 96, W, H - 96, TL[1]);
    for (let r = 0; r < 5; r++) for (let y = TILE_ROWS[r]; y < TILE_ROWS[r + 1]; y++) { for (let x = 1; x < W; x++) if (tileCol(x, y) !== tileCol(x - 1, y)) { a.put(x, y, TL[2]); a.put(x + 1, y, TL[0]); } if (y === TILE_ROWS[r]) a.rect(0, y, W, 1, TL[2]); }
    a.rect(6, 99, 52, 2, TL[2]); a.rect(198, 99, 42, 2, TL[2]);
  });
  P('brick-oven', 'Brick oven, fire glowing', 'mid', 'structures', F, (a, f) => {
    quad(a, 4, 214, 232, 36, 204, 239, hex('#8a8494')); quad(a, 4, 214, 215, 36, 204, 206, hex('#b4aec0')); quad(a, 5, 231, 232, 36, 236, 239, hex('#5e586c')); a.rect(216, 0, 14, 5, hex('#6a6478')); a.rect(216, 0, 2, 5, hex('#8a8494'));
    a.rect(200, 40, 40, 59, BR[1]);
    for (let y = 45, r = 0; y < 98; y += 6, r++) { a.rect(200, y, 40, 1, BR[2]); for (let x = 200 + (r % 2 ? 5 : 0); x < 240; x += 10) a.rect(x, y - 5, 1, 5, BR[2]); }
    a.rect(200, 40, 1, 58, BR[0]); a.rect(198, 36, 42, 4, ST[0]); a.rect(198, 39, 42, 1, ST[2]);
    disc(a, 220, 68, 14, 13, ST[1]); a.rect(206, 68, 29, 14, ST[1]); disc(a, 220, 68, 14, 13, ST[1]); for (const [x, y] of [[208, 60], [213, 56], [220, 54], [227, 56], [232, 60]]) a.put(x, y, ST[2]);
    disc(a, 220, 69, 11, 10, hex('#3a1c20')); a.rect(209, 69, 23, 11, hex('#3a1c20')); disc(a, 220, 72, 8, 6, hex('#7a2a20'));
    a.rect(210, 77, 21, 3, hex('#ff8a3a')); a.rect(212, 79, 17, 1, hex('#c8502a'));
    const k = (f >> 2) % 4;
    [[213, [5, 7, 4, 6]], [217, [8, 5, 9, 6]], [221, [6, 9, 7, 10]], [225, [7, 4, 6, 5]]].forEach(([x, hs]) => { const hh = hs[k]; a.rect(x, 77 - hh, 3, hh, hex('#ff8a3a')); a.rect(x + 1, 77 - hh + 2, 1, hh - 2, hex('#ffd860')); a.put(x + 1, 76 - hh, hex('#ff8a3a')); });
    a.rect(216, 75, 8, 2, HLT);
    a.rect(203, 80, 35, 3, ST[0]); a.rect(203, 82, 35, 1, ST[2]);
  });
  P('bread-peel', 'Baker\u2019s peel, leaning', 'mid', 'props', F, (a) => {
    a.line(193, 100, 196, 52, WD[1]); a.line(194, 100, 197, 52, WD[2]);
    a.rect(192, 38, 9, 14, WD[1]); a.rect(192, 38, 2, 14, WD[0]); a.rect(199, 39, 2, 13, WD[2]); a.rect(193, 37, 7, 1, WD[0]); a.rect(194, 52, 5, 1, WD[2]);
  });
  P('work-table', 'Wooden work table', 'mid', 'furniture', F, (a) => {
    a.rect(142, 73, 3, 26, WD[1]); a.rect(144, 73, 1, 26, WD[2]); a.rect(185, 73, 3, 26, WD[1]); a.rect(187, 73, 1, 26, WD[2]); a.rect(145, 90, 40, 2, WD[2]); a.rect(145, 90, 40, 1, WD[1]);
    a.rect(140, 70, 50, 4, WD[1]); a.rect(140, 70, 50, 1, WD[0]); a.rect(140, 73, 50, 1, WD[2]);
  });
  P('flour-sack', 'Sack of flour', 'near', 'props', F, (a, f) => {
    const S = C('fff8e8 ecdcc0 c4b090');
    a.rect(145, 57, 14, 13, S[1]); a.rect(144, 59, 16, 9, S[1]); a.rect(145, 57, 3, 13, S[0]); a.rect(157, 58, 2, 12, S[2]); a.rect(145, 69, 14, 1, S[2]);
    a.rect(148, 54, 8, 3, S[1]); a.rect(147, 53, 3, 2, S[0]); a.rect(154, 53, 3, 2, S[2]); a.rect(148, 56, 8, 1, hex('#94703c'));
    a.rect(149, 61, 6, 1, hex('#c87c5c')); a.rect(151, 60, 2, 5, hex('#c87c5c')); a.rect(150, 65, 4, 1, hex('#c87c5c'));
    const p = (f >> 2) % 12; if (p < 4) { a.put(161 + p, 68 - p, WHITE); a.put(163 + p, 69 - p * 2, WHITE); }
  });
  P('mixing-bowl', 'Mixing bowl with a whisk', 'near', 'props', F, (a) => {
    quad(a, 63, 166, 182, 69, 170, 178, hex('#5a8ac8')); quad(a, 63, 166, 168, 69, 170, 171, hex('#8ab8e8')); quad(a, 64, 181, 182, 69, 177, 178, hex('#3a5a94')); a.rect(166, 62, 17, 1, hex('#fff8e8')); a.rect(168, 61, 13, 1, hex('#fff8e8'));
    a.line(177, 61, 183, 52, STEEL[1]); a.line(178, 61, 184, 52, STEEL[2]); a.rect(183, 50, 2, 3, WD[2]);
  });
  // small pastries for the case; (x, y) is the left end of each one's foot
  const PASTRY = {
    croissant: (a, x, y) => { a.rect(x + 1, y - 3, 8, 3, BD[1]); a.rect(x + 2, y - 4, 6, 1, BD[0]); a.put(x, y - 1, BD[1]); a.put(x + 9, y - 1, BD[1]); a.rect(x + 3, y - 3, 1, 3, BD[2]); a.rect(x + 6, y - 3, 1, 3, BD[2]); a.rect(x + 1, y - 1, 8, 1, BD[2]); },
    donut: (a, x, y, c, c2) => { a.rect(x, y - 3, 9, 3, BD[1]); a.rect(x + 1, y - 1, 7, 1, BD[2]); a.rect(x, y - 4, 9, 2, c); a.rect(x + 1, y - 5, 7, 1, c2); a.rect(x + 3, y - 4, 3, 1, hex('#7a4a30')); a.put(x + 1, y - 3, c); a.put(x + 6, y - 3, c); a.put(x + 7, y - 4, WHITE); a.put(x + 2, y - 4, HLT); },
    cupcake: (a, x, y, c, c2) => { a.rect(x + 1, y - 4, 6, 4, hex('#c88a5a')); a.rect(x + 2, y - 4, 1, 4, hex('#9a5e3a')); a.rect(x + 5, y - 4, 1, 4, hex('#9a5e3a')); a.rect(x, y - 6, 8, 2, c); a.rect(x + 1, y - 8, 6, 2, c); a.rect(x + 1, y - 8, 4, 1, c2); a.rect(x + 3, y - 9, 2, 1, c); a.put(x + 4, y - 10, hex('#d83a4a')); },
    tart: (a, x, y, c, c2) => { a.rect(x, y - 2, 11, 2, BD[1]); a.rect(x + 1, y - 1, 9, 1, BD[2]); a.rect(x + 1, y - 3, 9, 1, c); for (const i of [2, 5, 8]) a.put(x + i, y - 4, c2); },
    eclair: (a, x, y) => { a.rect(x, y - 3, 12, 3, BD[1]); a.rect(x + 1, y - 1, 10, 1, BD[2]); a.rect(x, y - 4, 12, 2, hex('#6a3a28')); a.rect(x + 1, y - 5, 10, 1, hex('#8a5038')); a.rect(x + 2, y - 4, 4, 1, hex('#b07a5a')); },
    slice: (a, x, y, c, c2) => { a.rect(x, y - 7, 8, 7, hex('#f8dca8')); a.rect(x + 6, y - 7, 2, 7, hex('#d8b480')); a.rect(x, y - 4, 8, 1, c); a.rect(x, y - 9, 8, 2, c); a.rect(x, y - 9, 6, 1, c2); a.put(x + 3, y - 10, hex('#d83a4a')); },
    cookies: (a, x, y) => { for (let i = 0; i < 4; i++) { a.rect(x + (i & 1), y - 2 - i * 2, 8, 2, i % 2 ? BD[1] : hex('#c8843c')); a.put(x + 2 + (i & 1) * 3, y - 2 - i * 2, hex('#6a3a28')); a.put(x + 5, y - 1 - i * 2, hex('#6a3a28')); } },
  };
  P('display-case', 'Glass display case of pastries', 'front', 'furniture', F, (a, f) => {
    const PK = hex('#ff9ab4'), PK2 = hex('#ffc8d8'), CH = hex('#6a3a28'), CH2 = hex('#8a5038'), YL = hex('#ffd860'), RD = hex('#d83a4a');
    a.rect(36, 86, 168, 38, hex('#fff6e0')); a.rect(36, 86, 168, 3, hex('#e8dcc0')); a.rect(36, 104, 168, 2, hex('#e8dcc0'));
    a.rect(38, 103, 164, 1, hex('#9cccc8')); a.rect(38, 122, 164, 2, hex('#e0d0b0'));
    // top shelf, then the bottom one
    PASTRY.croissant(a, 42, 103); PASTRY.croissant(a, 54, 103); PASTRY.donut(a, 68, 103, PK, PK2); PASTRY.donut(a, 80, 103, CH, CH2); PASTRY.cupcake(a, 93, 103, PK, PK2); PASTRY.cupcake(a, 103, 103, hex('#fff4dc'), WHITE);
    PASTRY.eclair(a, 124, 103); PASTRY.eclair(a, 139, 103); PASTRY.tart(a, 155, 103, RD, hex('#ff7a7a')); PASTRY.tart(a, 169, 103, YL, HLT); PASTRY.cookies(a, 186, 103);
    PASTRY.slice(a, 42, 122, PK, PK2); PASTRY.slice(a, 53, 122, CH, CH2); loaf(a, 66, 122, 14, 8, 3); PASTRY.tart(a, 84, 122, hex('#8a5ab0'), hex('#b48ad8')); PASTRY.donut(a, 100, 122, YL, HLT);
    PASTRY.cupcake(a, 124, 122, CH, CH2); PASTRY.cupcake(a, 134, 122, hex('#a8e0b0'), hex('#d0f4d4')); PASTRY.croissant(a, 146, 122); loaf(a, 160, 122, 12, 7, 2); PASTRY.slice(a, 176, 122, YL, HLT); PASTRY.slice(a, 188, 122, RD, hex('#ff7a7a'));
    for (let x = 44; x < 200; x += 13) if (x < 114 || x > 124) { a.rect(x, 124 - 1, 3, 1, WHITE); }
    // the glass: posts, and two glints that slide along
    for (const x of [36, 118, 202]) { a.rect(x, 86, 2, 38, STEEL[1]); a.rect(x, 86, 1, 38, STEEL[0]); }
    a.rect(203, 86, 1, 38, STEEL[2]);
    const g = ((f >> 3) % 6) * 2; for (const x of [46 + g, 128 + g]) { a.line(x, 100, x + 10, 90, WHITE); a.line(x + 4, 100, x + 12, 92, WHITE); }
    a.rect(36, 124, 168, 11, WD[1]); a.rect(36, 124, 168, 1, WD[2]); a.rect(36, 125, 168, 1, WD[0]); a.rect(36, 131, 168, 4, hex('#704a28'));
    a.rect(34, 82, 172, 4, WD[1]); a.rect(34, 82, 172, 1, WD[0]); a.rect(34, 85, 172, 1, WD[2]);
  });
  P('shop-till', 'Cash register', 'front', 'props', F, (a, f) => {
    const TQ = C('8cdcd0 52b0a8 2e7c80');
    box(a, 168, 77, 26, 8, TQ, 3, 1); a.rect(168, 77, 1, 8, TQ[0]); a.rect(171, 80, 18, 1, TQ[2]); a.rect(177, 81, 6, 1, GOLD[0]); a.rect(177, 82, 6, 1, GOLD[2]);
    quad(a, 68, 174, 190, 76, 170, 190, TQ[1]); quad(a, 68, 174, 174, 76, 170, 171, TQ[0]); a.rect(189, 68, 2, 9, TQ[2]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { a.put(175 + i * 3, 70 + j * 2, hex('#fff8e8')); }
    a.put(187, 70, hex('#ff7a6a')); a.put(187, 72, hex('#ffd860')); a.put(187, 74, hex('#7ae08a'));
    a.rect(173, 61, 16, 7, TQ[2]); a.rect(173, 61, 16, 1, TQ[1]); a.rect(175, 63, 12, 3, hex('#1e2a30'));
    const k = (f >> 3) % 3; for (let i = 0; i < 4; i++) if (i >= k || k === 0) a.rect(176 + i * 3, 64, 2, 1, hex('#7affb0'));
    a.rect(192, 66, 1, 9, STEEL[1]); a.rect(191, 64, 3, 2, hex('#d83a4a'));
  });
  P('bun-tray', 'Tray of warm buns', 'front', 'props', F, (a, f) => {
    a.rect(44, 83, 32, 2, hex('#5a5a6c')); a.rect(44, 83, 32, 1, hex('#9a9aac')); a.rect(43, 82, 2, 2, hex('#9a9aac')); a.rect(75, 82, 2, 2, hex('#5a5a6c'));
    for (const x of [49, 57, 65, 72]) { disc(a, x, 80, 3, 2, BD[1]); a.rect(x - 2, 78, 4, 1, BD[0]); a.rect(x - 2, 82, 5, 1, BD[2]); a.put(x - 1, 79, HLT); }
    for (const x of [53, 61, 69]) { disc(a, x, 77, 3, 2, BD[1]); a.rect(x - 2, 75, 4, 1, BD[0]); a.rect(x + 2, 77, 2, 2, BD[2]); a.put(x - 1, 76, HLT); }
    steam(a, 55, 72, f, WHITE, hex('#f0e4d0')); steam(a, 66, 72, f + 4, WHITE, hex('#f0e4d0'), 1);
  });
  P('paper-bag', 'Paper bag with baguettes', 'front', 'props', F, (a) => {
    const K = C('ecc89c d8b080 b08858');
    for (const [x, top] of [[150, 58], [154, 61]]) { a.rect(x, top, 3, 14, BD[1]); a.rect(x, top, 1, 14, BD[0]); a.rect(x + 2, top + 1, 1, 13, BD[2]); a.put(x + 1, top - 1, BD[1]); a.put(x + 1, top + 3, BD[2]); a.put(x + 1, top + 7, BD[2]); }
    a.rect(146, 71, 13, 14, K[1]); a.rect(146, 71, 2, 14, K[0]); a.rect(156, 72, 3, 13, K[2]); a.rect(146, 84, 13, 1, K[2]);
    for (let x = 146; x < 159; x += 2) a.put(x, 70, K[1]); a.rect(146, 71, 13, 1, K[0]);
    a.rect(150, 76, 4, 1, K[2]); a.rect(151, 75, 2, 4, K[2]); a.put(150, 78, K[2]); a.put(153, 78, K[2]);
  });
  SCENES.push({ id: F, name: 'Bakery', kind: 'sets', w: W, h: H,
    spots: [spot('Behind the display case', 'stand', 114, 126)],
    parts: [at('bakery-wall'), at('street-view'), at('striped-awning'), at('bakery-window'), at('loaf-shelf', 0, -4), at('baguette-shelf', 0, -4), at('pretzel-sign', 10),
      at('bakery-floor'), at('brick-oven'), at('bread-peel'), at('work-table', -134), at('flour-sack', -132), at('mixing-bowl', -132),
      at('display-case'), at('bun-tray', 6), at('paper-bag'), at('shop-till'), at('pendant-lamp', -130, 0, 0.7)] });
}

// ================= juice bar =================
{
  const F = 'st-juice-bar', TI = C('ffffff f4faf6 cfe4de'), TQ = C('6ee0d4 2eb4aa 1e8488'), YL = C('fff0a8 fcd05a d09a30'), CO = C('ffa88c f4745e c04c4c'), WD = C('f0c088 d09858 a06c38'), FLR = C('c4ecdc 9cd4c0 70b0a0'), BN = C('ffffff e4f0ec b4ccc8'), OR = C('ffc060 ff9a2e d06a1a'), LM = C('c8f070 8cd048 549a38');
  P('juice-wall', 'Tiled wall, white with a bright stripe', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, TI[1]);
    for (let x = 7; x < W; x += 8) a.rect(x, 0, 1, 96, TI[2]); for (let y = 7; y < 96; y += 8) a.rect(0, y, W, 1, TI[2]);
    for (let x = 0, i = 0; x < W; x += 8, i++) { const c = [YL, CO, TQ][i % 3]; a.rect(x, 48, 7, 7, c[1]); a.rect(x, 48, 7, 1, c[0]); }
    a.rect(0, 0, W, 3, TQ[1]); a.rect(0, 3, W, 1, TQ[2]); a.rect(0, 92, W, 4, TQ[1]); a.rect(0, 92, W, 1, TQ[0]); a.rect(0, 96, W, H - 96, FLR[2]);
    disc(a, 172, 28, 13, 13, TI[2]); a.rect(61, 15, 34, 30, TI[2]);
  });
  P('juice-floor', 'Mint floor with flecks', 'mid', 'floors', F, (a) => {
    a.rect(0, 96, W, H - 96, FLR[1]); a.rect(0, 96, W, 1, FLR[2]);
    for (const [x, y, k] of [[12, 104, 0], [40, 118, 1], [66, 108, 2], [96, 126, 0], [120, 112, 1], [150, 104, 2], [176, 122, 0], [206, 110, 1], [228, 128, 2], [84, 100, 1], [22, 130, 2], [140, 130, 0]]) { a.rect(x, y, 3, 1, [FLR[0], WHITE, FLR[2]][k]); a.put(x + 4, y + 2, [CO[0], YL[0], FLR[0]][k]); }
    a.rect(58, 98, 182, 3, FLR[2]); a.rect(2, 101, 52, 2, FLR[2]); a.rect(24, 107, 30, 2, FLR[2]);
  });
  P('citrus-sign', 'Orange slice sign, lit round', 'far', 'decor', F, (a, f) => {
    const cx = 28, cy = 26, lit = Math.floor(f / 6) % 8;
    disc(a, cx, cy, 13, 13, OR[1]); disc(a, cx, cy, 11, 11, hex('#fff4d0')); disc(a, cx, cy, 10, 10, OR[0]);
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { if (x * x + y * y > 105 || (!x && !y)) continue; const seg = Math.floor(((Math.atan2(y, x) + Math.PI * 2 + Math.PI / 2) % (Math.PI * 2)) / (Math.PI / 4)); if (seg === lit) a.put(cx + x, cy + y, YL[0]); else if (x + y > 6) a.put(cx + x, cy + y, OR[1]); }
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) a.line(cx - dx * 10, cy - dy * 10 * (dx && dy ? 0.7 : 1), cx + dx * 10, cy + dy * 10 * (dx && dy ? 0.7 : 1), hex('#fff4d0'));
    disc(a, cx, cy, 1, 1, hex('#fff4d0'));
    for (let k = -13; k <= 13; k++) { const y = Math.round(Math.sqrt(Math.max(0, 182 - k * k))); if (k > 2) a.put(cx + k, cy + y, OR[2]); }
  });
  P('juice-menu', 'Menu board with fruit', 'far', 'decor', F, (a) => {
    box(a, 58, 12, 34, 30, TQ, 2, 1); a.rect(58, 12, 1, 30, TQ[0]); a.rect(61, 15, 28, 24, hex('#fff8e8'));
    a.rect(63, 17, 14, 2, CO[1]);
    [OR[1], LM[1], CO[1], hex('#a070d0')].forEach((c, i) => { const y = 22 + i * 4; a.rect(63, y, 3, 3, c); a.put(63, y, WHITE); a.rect(68, y + 1, [12, 9, 13, 10][i], 1, hex('#8a9aa0')); a.rect(84, y + 1, 3, 1, TQ[1]); });
  });
  const crate = (fr, x0, y0) => (a) => {
    for (const [x, y] of [[4, -3], [10, -4], [16, -3], [22, -4], [7, -7], [13, -8], [19, -7]]) { disc(a, x0 + x, y0 + y, 3, 3, fr[1]); a.put(x0 + x - 1, y0 + y - 2, fr[0]); a.put(x0 + x - 2, y0 + y - 1, fr[0]); a.put(x0 + x + 2, y0 + y + 2, fr[2]); a.put(x0 + x + 1, y0 + y + 2, fr[2]); }
    a.rect(x0, y0, 27, 16, WD[1]); for (const y of [0, 5, 10]) { a.rect(x0, y0 + y, 27, 1, WD[0]); a.rect(x0, y0 + y + 4, 27, 1, WD[2]); }
    a.rect(x0, y0, 3, 16, WD[1]); a.rect(x0, y0, 1, 16, WD[0]); a.rect(x0 + 24, y0, 3, 16, WD[2]); a.rect(x0, y0 + 15, 27, 1, WD[2]); a.put(x0 + 1, y0 + 2, WD[2]); a.put(x0 + 1, y0 + 12, WD[2]); a.put(x0 + 25, y0 + 2, hex('#704a28')); a.put(x0 + 25, y0 + 12, hex('#704a28'));
  };
  P('orange-crate', 'Crate of oranges', 'mid', 'props', F, crate(OR, 2, 86));
  P('lime-crate', 'Crate of limes', 'mid', 'props', F, crate(LM, 24, 92));
  P('juice-bench', 'Back bench, white cupboards', 'mid', 'furniture', F, (a) => {
    box(a, 60, 64, 128, 34, BN, 2, 2); a.rect(60, 64, 128, 1, BN[2]);
    for (let x = 60; x < 186; x += 32) { a.rect(x, 65, 1, 31, BN[2]); a.rect(x + 13, 69, 6, 2, CO[1]); a.rect(x + 13, 69, 6, 1, CO[0]); }
    a.rect(58, 60, 132, 4, YL[1]); a.rect(58, 60, 132, 1, YL[0]); a.rect(58, 63, 132, 1, YL[2]);
  });
  P('blender', 'Blender, whirring', 'near', 'props', F, (a, f) => {
    const on = f % 48 < 34, j = on ? f & 1 : 0, k = (f >> 1) % 4, G = hex('#e4f8f6'), JU = C('ffa0c0 f0608c b83c68');
    box(a, 67, 53, 13, 7, CO, 3, 1); a.rect(67, 53, 1, 7, CO[0]); disc(a, 72, 56, 1, 1, WHITE); a.put(72 + (on ? 1 : 0), 55 + (on ? 0 : -0), DARK); a.put(77, 56, on ? hex('#7affb0') : hex('#3a8a60')); a.rect(66, 60, 15, 1, CO[2]);
    for (let y = 38; y <= 52; y++) { const ins = Math.round((y - 38) / 7); a.rect(66 + ins + j, y, 14 - ins * 2, 1, G); a.put(66 + ins + j, y, WHITE); a.put(79 - ins + j, y, hex('#9cccc8')); }
    const lv = on ? 42 + (k & 1) : 43;
    for (let y = lv; y <= 52; y++) { const ins = Math.round((y - 38) / 7); a.rect(67 + ins + j, y, 12 - ins * 2, 1, JU[1]); a.put(78 - ins + j, y, JU[2]); }
    if (on) { a.rect(68 + j + k, lv, 3, 1, JU[0]); a.rect(74 + j - k, lv + 3, 3, 1, JU[0]); a.put(71 + j + (k ^ 1), lv + 6, JU[0]); a.put(70 + j + k, lv - 2, JU[0]); } else a.rect(68, lv, 8, 1, JU[0]);
    a.rect(65 + j, 36, 16, 2, hex('#3a4a58')); a.rect(65 + j, 36, 16, 1, hex('#5a6e80')); a.rect(70 + j, 34, 6, 2, hex('#3a4a58')); a.rect(80 + j, 40, 2, 1, hex('#9cccc8')); a.rect(82 + j, 40, 1, 9, hex('#9cccc8')); a.rect(80 + j, 48, 2, 1, hex('#9cccc8'));
  });
  P('juice-bottles', 'Row of juice bottles', 'near', 'props', F, (a) => {
    [OR, LM, CO, YL].forEach((c, i) => { const x = 160 + i * 7; a.rect(x, 50, 5, 10, c[1]); a.rect(x, 50, 1, 10, c[0]); a.rect(x + 4, 50, 1, 10, c[2]); a.rect(x + 1, 47, 3, 3, c[1]); a.rect(x + 1, 45, 3, 2, WHITE); a.rect(x + 3, 46, 1, 1, BN[2]); a.rect(x, 53, 5, 3, WHITE); a.put(x + 2, 54, c[1]); });
  });
  P('drinks-fridge', 'Drinks fridge, its light humming', 'mid', 'furniture', F, (a, f) => {
    const p = f % 48, dim = p === 20 || p === 21 || p === 25 || p === 40, IN = dim ? hex('#c4dcd8') : hex('#ecfcf8');
    box(a, 192, 22, 44, 78, STEEL, 3, 2); a.rect(192, 22, 1, 78, STEEL[0]);
    a.rect(192, 22, 44, 8, TQ[1]); a.rect(192, 22, 44, 1, TQ[0]); a.rect(233, 23, 3, 7, TQ[2]); a.rect(198, 25, 10, 2, WHITE); a.rect(210, 25, 4, 2, YL[1]); a.rect(216, 25, 4, 2, CO[1]);
    a.rect(196, 33, 33, 57, IN); a.rect(196, 33, 33, 1, dim ? hex('#e0e8d8') : WHITE); a.rect(196, 34, 33, 1, dim ? IN : HLT);
    [OR, CO, LM, YL, TQ].forEach((c, r) => { if (r > 3) return; const y = 47 + r * 14; a.rect(196, y, 33, 1, hex('#8ac4bc')); for (let i = 0; i < 5; i++) { const cc = [OR, CO, LM, YL, TQ][(i + r * 2) % 5], x = 198 + i * 6; a.rect(x, y - 8, 4, 8, cc[1]); a.rect(x, y - 8, 1, 8, cc[0]); a.rect(x + 3, y - 8, 1, 8, cc[2]); a.rect(x + 1, y - 10, 2, 2, WHITE); a.rect(x, y - 5, 4, 2, WHITE); } });
    a.rect(195, 32, 35, 1, STEEL[2]); a.rect(195, 32, 1, 59, STEEL[2]); a.rect(229, 33, 1, 58, STEEL[0]); a.rect(195, 90, 35, 1, STEEL[0]);
    a.rect(231, 48, 2, 22, STEEL[2]); a.rect(231, 48, 1, 22, WHITE);
    a.rect(195, 93, 36, 4, hex('#4a5068')); for (let x = 197; x < 230; x += 3) a.rect(x, 94, 1, 2, STEEL[1]);
    a.put(198, 98, dim ? hex('#3a8a60') : hex('#7affb0'));
  });
  P('hanging-plant', 'Hanging plant, trailing', 'front', 'plants', F, (a, f) => {
    const G = C('a8e080 62b858 2e7c48'), s = [0, 1, 0, -1][(f >> 3) % 4];
    a.line(14, 0, 17, 9, hex('#8a7a60')); a.line(26, 0, 23, 9, hex('#8a7a60'));
    [[12, 24, G[2], -3], [15, 30, G[1], -1], [19, 22, G[0], 0], [23, 34, G[1], 1], [27, 26, G[2], 3], [9, 16, G[1], -4], [30, 18, G[0], 4]].forEach(([x, len, c, lean], i) => {
      for (let k = 0; k < len; k++) { const xx = x + Math.round((lean * k) / len) + (k > len - 8 ? s : 0), yy = 12 + k; a.put(xx, yy, c); if (k % 5 === 2 + (i % 2)) { a.rect(xx - 2, yy, 2, 2, c); a.put(xx - 2, yy, G[0]); } if (k % 5 === 4 - (i % 2)) { a.rect(xx + 1, yy, 2, 2, c); a.put(xx + 2, yy + 1, G[2]); } }
    });
    disc(a, 20, 10, 8, 3, G[1]); disc(a, 17, 9, 4, 2, G[0]); disc(a, 25, 11, 3, 2, G[2]);
    quad(a, 10, 13, 27, 17, 15, 25, CO[1]); quad(a, 10, 13, 15, 17, 15, 16, CO[0]); quad(a, 11, 26, 27, 17, 24, 25, CO[2]); a.rect(12, 9, 17, 2, CO[0]); a.rect(26, 9, 3, 2, CO[1]);
    disc(a, 20, 8, 7, 2, G[1]); disc(a, 16, 7, 3, 1, G[0]); disc(a, 24, 8, 3, 1, G[2]);
  });
  P('juice-bar-top', 'Juice bar, turquoise with painted fruit', 'front', 'furniture', F, (a) => {
    a.rect(52, 86, 188, 49, TQ[1]); a.rect(52, 86, 188, 2, TQ[2]); a.rect(52, 88, 2, 42, TQ[0]);
    for (let x = 62; x < 240; x += 10) a.rect(x, 88, 1, 42, TQ[2]);
    a.rect(52, 98, 188, 15, hex('#fff8e8')); a.rect(52, 98, 188, 1, WHITE); a.rect(52, 112, 188, 1, hex('#d8ccb0'));
    [OR, LM, CO, YL].forEach((c, k) => { for (let x = 70 + k * 22; x < 240; x += 88) { disc(a, x, 105, 4, 4, c[1]); disc(a, x, 105, 2, 2, c[0]); a.put(x, 105, WHITE); a.put(x + 3, 108, c[2]); a.put(x + 2, 109, c[2]); a.rect(x - 1, 100, 2, 1, LM[2]); } });
    a.rect(52, 130, 188, 5, hex('#1a6468')); a.rect(52, 130, 188, 1, TQ[2]);
    a.rect(49, 82, 191, 4, YL[1]); a.rect(49, 82, 191, 1, YL[0]); a.rect(49, 85, 191, 1, YL[2]);
  });
  P('tall-glass', 'Tall glass of orange juice with a straw', 'front', 'props', F, (a, f) => {
    a.rect(82, 68, 9, 17, hex('#e4f8f6')); a.rect(83, 71, 7, 13, OR[1]); a.rect(83, 71, 7, 1, OR[0]); a.rect(88, 72, 2, 12, OR[2]); a.rect(82, 68, 1, 17, WHITE); a.rect(90, 69, 1, 16, hex('#9cccc8')); a.rect(82, 84, 9, 1, hex('#9cccc8'));
    a.rect(84, 73, 3, 3, YL[0]); a.rect(86, 78, 3, 3, YL[0]); a.put(84, 73, WHITE); a.put(86, 78, WHITE);
    const b = (f >> 2) % 6; a.put(84, 83 - b, HLT); a.put(87, 82 - ((b + 3) % 6), HLT);
    for (let k = 0; k < 13; k++) a.put(86 - Math.floor(k / 5), 72 - k, k % 4 < 2 ? LM[1] : WHITE); a.rect(81, 60, 3, 1, LM[1]); a.put(80, 60, WHITE);
    disc(a, 91, 68, 3, 3, OR[1]); disc(a, 91, 68, 2, 2, OR[0]); a.put(91, 68, hex('#fff4d0')); a.rect(88, 69, 2, 3, hex('#e4f8f6'));
  });
  P('fruit-bowl', 'Bowl of fruit', 'front', 'props', F, (a, f) => {
    const AP = C('ff8a7a e04848 a02c3c');
    disc(a, 182, 73, 4, 4, AP[1]); a.put(180, 71, AP[0]); a.put(181, 70, AP[0]); a.put(185, 75, AP[2]); a.put(182, 68, hex('#6a4030')); a.put(183, 67, LM[2]);
    disc(a, 191, 72, 4, 4, OR[1]); a.put(189, 70, OR[0]); a.put(190, 69, OR[0]); a.put(194, 74, OR[2]);
    [76, 75, 74, 74, 73, 73, 72, 71, 70, 68, 66].forEach((y, k) => { a.rect(194 + k, y, 1, k > 8 ? 2 : 4, YL[1]); a.put(194 + k, y, YL[0]); a.put(194 + k, y + (k > 8 ? 1 : 3), YL[2]); }); a.rect(204, 64, 2, 2, hex('#6a4030'));
    for (const [x, y] of [[186, 76], [188, 77], [184, 77], [187, 75]]) { a.rect(x, y, 2, 2, hex('#8a5ab0')); a.put(x, y, hex('#b48ad8')); }
    quad(a, 77, 175, 205, 83, 183, 197, BN[1]); quad(a, 77, 175, 180, 83, 183, 185, BN[0]); quad(a, 78, 200, 205, 83, 194, 197, BN[2]); a.rect(175, 76, 31, 1, WHITE); a.rect(177, 79, 27, 1, TQ[1]); a.rect(185, 84, 11, 1, BN[2]);
    if ((f >> 3) % 6 === 2) a.put(181, 71, WHITE);
  });
  P('menu-stand', 'Menu card on a stand', 'front', 'props', F, (a) => {
    a.rect(218, 83, 11, 2, hex('#3a4a58')); a.rect(218, 83, 11, 1, hex('#5a6e80')); a.rect(223, 80, 1, 3, hex('#3a4a58'));
    a.rect(216, 62, 15, 19, hex('#fff8e8')); a.rect(216, 62, 15, 4, CO[1]); a.rect(216, 62, 15, 1, CO[0]); a.rect(229, 66, 2, 15, hex('#e0d4b8')); a.rect(216, 80, 15, 1, hex('#c8bc9c'));
    disc(a, 220, 70, 2, 2, OR[1]); a.put(219, 69, OR[0]); a.rect(224, 69, 4, 1, hex('#8a9aa0')); a.rect(224, 71, 3, 1, TQ[1]);
    disc(a, 220, 76, 2, 2, LM[1]); a.put(219, 75, LM[0]); a.rect(224, 75, 4, 1, hex('#8a9aa0')); a.rect(224, 77, 3, 1, TQ[1]);
  });
  SCENES.push({ id: F, name: 'Juice bar', kind: 'sets', w: W, h: H,
    spots: [spot('Behind the bar', 'stand', 132, 126)],
    parts: [at('juice-wall'), at('citrus-sign', 142), at('juice-menu'), at('juice-floor'), at('orange-crate'), at('lime-crate'), at('juice-bench'), at('blender', 20), at('juice-bottles'), at('drinks-fridge'),
      at('juice-bar-top'), at('tall-glass', -18), at('fruit-bowl'), at('menu-stand'), at('hanging-plant')] });
}

export const PIECES = PARTS;
// where an entry sits at time t, the time to draw its piece at, and whether it is hidden
export function placeAt(entry, t) { return { x: entry.x, y: entry.y, t: t + (entry.dt || 0), hidden: false }; }

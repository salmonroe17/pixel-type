// Green-screen sets, group N: five presenting and home sets for a filmed person to be placed in.
// A cooking-show kitchen, a news desk, a podcast room, the front of a classroom and a living room
// couch. Each set is built from pieces from the start: PARTS is every piece on its own tight,
// see-through canvas, SCENES lists where each one sits, back to front, and `spots` says where the
// person goes. Pieces on the `front` layer are drawn over the person.
// The shared scale: 240 by 135, floor meets wall at y 96, a standing adult is 96 tall with feet
// at y 126. Every loop repeats after 48 frames (4 s).
import { Art, hex, ART_FPS, HLT } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const WHITE = hex('#ffffff');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; this.clip = [0, 0, W - 1, H - 1]; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (x < k[0] || y < k[1] || x > k[2] || y > k[3]) return; super.put(x - this.ox, y - this.oy, c, a); }
  // clear a box of pixels (a window pane, a slot in a chair back)
  hole(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const px = x + i - this.ox, py = y + j - this.oy; if (px >= 0 && py >= 0 && px < this.w && py < this.h) this.px.fill(0, (py * this.w + px) * 4, (py * this.w + px) * 4 + 4); } }
  // a dark line round everything drawn so far (small props that must read over a person)
  rim(c) {
    const edge = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) this.put(x + this.ox, y + this.oy, c);
  }
}

// ---------- small shapes ----------
const disc = (a, cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1) a.put(cx + x, cy + y, c); };
// a four-sided shape with flat top and bottom edges
const quad = (a, y0, l0, r0, y1, l1, r1, c) => { for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0); a.rect(Math.round(l0 + (l1 - l0) * k), y, Math.round(r0 + (r1 - r0) * k) - Math.round(l0 + (l1 - l0) * k) + 1, 1, c); } };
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
// a box: light top line, dark right side and bottom
const box = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// a box with its four corner pixels left off
const soft = (a, x, y, w, h, c) => { a.rect(x + 1, y, w - 2, h, c); a.rect(x, y + 1, w, h - 2, c); };
const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };
// steam in held frames: a few puffs that climb and drift, then vanish
const WOB = [0, 1, 1, 0, -1, -1, 0, 1];
function steam(a, x, y, f, c, n = 3) { for (let k = 0; k < n; k++) { const p = ((f >> 2) + k * 4) % 12; if (p > 7) continue; a.put(x + WOB[(p + k * 3) % 8], y - p, c); if (p < 4) a.put(x + WOB[(p + k * 3 + 1) % 8], y - p, c); } }
// a wall clock: the second hand ticks round in twelve steps
function clock(a, cx, cy, r, f, [rimc, face, hand, sec]) {
  disc(a, cx, cy, r, r, rimc); disc(a, cx, cy, r - 2, r - 2, face);
  for (let k = 0; k < 4; k++) a.put(cx + Math.round(Math.cos(k * 1.5708) * (r - 3)), cy + Math.round(Math.sin(k * 1.5708) * (r - 3)), hand);
  a.line(cx, cy, cx + 2, cy - 3, hand); a.line(cx, cy, cx - 3, cy + 1, hand);
  const th = ((f >> 2) % 12) / 12 * 6.2832 - 1.5708; a.line(cx, cy, cx + Math.round(Math.cos(th) * (r - 3)), cy + Math.round(Math.sin(th) * (r - 3)), sec); a.put(cx, cy, hand);
}
// a window frame with see-through panes; `cols` panes across
function frame(a, x, y, w, h, [l, m, d], cols = 2, rows = 1) {
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x, y, 1, h, l); a.rect(x + w - 1, y + 1, 1, h - 1, d); a.hole(x + 2, y + 2, w - 4, h - 4);
  for (let i = 1; i < cols; i++) a.rect(x + Math.round(w * i / cols) - 1, y + 2, 2, h - 4, m);
  for (let j = 1; j < rows; j++) a.rect(x + 2, y + Math.round(h * j / rows) - 1, w - 4, 2, m);
  a.rect(x - 2, y + h, w + 4, 2, l); a.rect(x - 2, y + h + 2, w + 4, 1, d);
}
const cloud = (a, x, y, w, c) => { a.rect(x, y, w, 3, c); a.rect(x + 3, y - 2, w - 7, 2, c); };
// a mug with a handle on the right; its box is 8 by 7 with the handle
function mug(a, x, y, [l, m, d], drink) { a.rect(x, y, 6, 7, m); a.rect(x, y, 1, 7, l); a.rect(x + 5, y + 1, 1, 6, d); a.rect(x + 1, y, 4, 1, drink); a.rect(x + 6, y + 2, 2, 1, m); a.rect(x + 7, y + 3, 1, 2, m); a.rect(x + 6, y + 5, 2, 1, d); }

// ---------- the list ----------
// Each piece's box in its set: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'kitchen-wall': [0, 0, 240, 135], 'garden-view': [10, 18, 46, 32], 'kitchen-window': [6, 16, 54, 39], 'pan-rail': [64, 10, 42, 5], 'hanging-pan': [68, 15, 11, 21], 'hanging-ladle': [100, 15, 9, 18], 'wall-cupboard': [140, 8, 42, 28], 'base-cabinet': [80, 68, 40, 32], 'hob-oven': [40, 66, 40, 34], 'cooking-pot': [43, 44, 18, 22], 'fridge': [202, 42, 36, 58], 'utensil-jar': [168, 50, 8, 18], 'sill-herb': [39, 40, 9, 12], 'kitchen-floor': [0, 96, 240, 39], 'show-counter': [0, 80, 240, 55], 'chopping-board': [64, 81, 38, 6], 'tomato': [68, 74, 9, 11], 'carrot': [75, 78, 17, 7], 'green-pepper': [92, 75, 8, 10], 'chef-knife': [105, 82, 21, 5], 'mixing-bowl': [147, 58, 27, 29], 'coffee-cup': [187, 68, 10, 18], 'pepper-mill': [22, 69, 8, 17], 'oil-bottle': [32, 67, 8, 19], 'studio-wall': [0, 0, 240, 135], 'backlit-panel': [86, 14, 68, 74], 'screen-map': [8, 18, 72, 46], 'screen-bars': [160, 16, 36, 28], 'screen-line': [200, 16, 36, 28], 'screen-ring': [160, 48, 36, 28], 'screen-ticker': [200, 48, 36, 28], 'light-truss': [0, 3, 240, 5], 'studio-light': [24, 7, 14, 14], 'studio-light-faulty': [159, 7, 14, 14], 'studio-floor': [0, 96, 240, 39], 'studio-riser': [24, 98, 192, 8], 'news-desk': [32, 83, 177, 52], 'news-mug': [149, 74, 10, 18], 'paper-stack': [88, 85, 20, 9], 'desk-microphone': [122, 72, 15, 23], 'studio-camera': [0, 78, 46, 57], 'studio-beam': [87, 21, 68, 75], 'podcast-wall': [0, 0, 240, 135], 'acoustic-panel-teal': [6, 10, 18, 18], 'acoustic-panel-dark': [6, 10, 18, 18], 'neon-ring': [101, 11, 39, 39], 'wall-shelf': [174, 43, 60, 6], 'shelf-lamp': [179, 27, 14, 16], 'trailing-plant': [207, 28, 20, 26], 'shelf-books': [196, 30, 15, 13], 'shelf-speaker': [182, 58, 12, 14], 'shelf-records': [206, 58, 26, 14], 'podcast-floor': [0, 96, 240, 39], 'round-rug': [24, 109, 193, 25], 'studio-chair': [61, 66, 35, 60], 'round-table': [64, 88, 113, 47], 'mic-arm-left': [90, 55, 23, 38], 'mic-arm-right': [129, 55, 22, 38], 'headphones': [110, 84, 21, 13], 'laptop': [146, 79, 28, 18], 'water-glass': [83, 85, 7, 10], 'classroom-wall': [0, 0, 240, 135], 'chalkboard': [42, 14, 130, 63], 'wall-clock': [177, 15, 19, 19], 'schoolyard-view': [200, 16, 36, 42], 'class-window': [196, 14, 44, 49], 'globe-shelf': [4, 55, 34, 9], 'globe': [9, 33, 19, 22], 'pencil-pot': [29, 42, 7, 13], 'classroom-floor': [0, 96, 240, 39], 'teacher-chair': [184, 76, 25, 46], 'waste-bin': [122, 94, 13, 19], 'teacher-desk': [148, 90, 92, 45], 'red-apple': [160, 81, 9, 11], 'book-stack': [206, 79, 25, 14], 'pointer': [165, 90, 39, 4], 'pupil-chair': [9, 109, 36, 26], 'window-light': [129, 60, 109, 68], 'lounge-wall': [0, 0, 240, 135], 'dusk-view': [14, 18, 50, 42], 'lounge-window': [10, 16, 58, 49], 'curtain': [4, 12, 10, 56], 'curtain-rod': [0, 9, 80, 4], 'picture-hills': [82, 20, 28, 24], 'picture-shapes': [122, 24, 22, 20], 'lounge-floor': [0, 96, 240, 39], 'oval-rug': [20, 113, 201, 22], 'bookshelf': [188, 22, 48, 76], 'sleeping-cat': [195, 13, 28, 9], 'floor-lamp': [163, 28, 23, 75], 'sofa-back': [60, 70, 120, 54], 'sofa-arm-left': [50, 88, 18, 37], 'sofa-arm-right': [172, 88, 18, 37], 'throw-cushion': [142, 87, 24, 22], 'coffee-table': [40, 116, 160, 19], 'couch-mug': [77, 101, 10, 18], 'game-controller': [119, 111, 22, 9], 'magazines': [153, 114, 24, 6], 'corner-plant': [0, 66, 46, 69], 'lamp-glow': [150, 16, 49, 49] };

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'pn-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
// a set entry: the piece where it was drawn, or moved by (dx, dy)
const at = (id, dx = 0, dy = 0) => { const b = BOX[id] || FULL; return { part: 'pn-' + id, x: b[0] + dx, y: b[1] + dy }; };
export const SCENES = [];
const spot = (name, pose, x, feet) => ({ name, pose, x, feet, height: 96, behind: 'front' });

// ================= cooking-show kitchen =================
{
  const F = 'st-kitchen', WL = C('fff6dc f8e6bc dcc490'), SH = hex('#e4d0a0'), CB = C('8adccc 52b4a6 34867e'), WT = C('ffffff f0ece0 c4bcaa'), WD = C('f0b078 d08a50 a06434');
  const ST = C('dde3f0 9aa4ba 5a6078'), DK = hex('#3a2a34'), RD = C('ff9a8a e0607a a83a58'), GR = C('a0e870 60b858 3a8a50'), CU = C('f8b080 d07a4a 8a4430');
  P('kitchen-wall', 'Kitchen wall, cream with a tile band', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 4, WL[2]); a.rect(0, 96, W, H - 96, WL[2]);
    a.rect(0, 52, W, 16, hex('#fffdf4')); a.rect(0, 51, W, 1, WL[0]); for (let x = 3; x < W; x += 8) a.rect(x, 52, 1, 16, SH); a.rect(0, 60, W, 1, SH);
    for (const [i, j, c] of [[2, 0, '8adccc'], [8, 1, 'ffd07a'], [11, 0, 'ff9a8a'], [17, 1, '8adccc'], [21, 0, 'ffd07a'], [26, 1, 'ff9a8a']]) a.rect(i * 8 + 4, 52 + j * 8 + (j ? 1 : 0), 7, j ? 7 : 8, hex('#' + c));
    // the shadows the window, the cupboards, the rail and the fridge throw on the wall
    a.rect(11, 19, 50, 38, SH); for (const x of [140, 184]) a.rect(x + 3, 11, 42, 28, SH); a.rect(66, 16, 42, 1, SH); a.rect(198, 46, 6, 50, SH);
  });
  P('garden-view', 'Garden view, blue sky and a drifting cloud', 'sky', 'skies', F, (a, f) => {
    a.clip = [10, 18, 55, 49]; a.rect(10, 18, 46, 18, hex('#8fd0f2')); a.rect(10, 36, 46, 14, hex('#b5e3f8'));
    cloud(a, 20 + [0, 1, 2, 1][(f / 12 | 0) % 4], 25, 16, WHITE); disc(a, 46, 54, 20, 10, hex('#7ac870')); disc(a, 14, 56, 14, 9, hex('#60b858'));
    a.rect(23, 40, 2, 8, WD[2]); disc(a, 24, 38, 4, 4, GR[2]); a.rect(21, 35, 3, 2, GR[1]);
  });
  P('kitchen-window', 'Kitchen window with a coral pelmet', 'far', 'windows', F, (a) => {
    frame(a, 8, 16, 50, 36, WT, 2); a.rect(10, 18, 46, 5, RD[0]); a.rect(10, 18, 46, 1, hex('#ffc8bc')); for (let x = 10; x < 56; x += 6) a.rect(x, 23, 4, 1, RD[0]); a.rect(10, 22, 46, 1, RD[1]);
  });
  P('pan-rail', 'Steel hanging rail', 'far', 'decor', F, (a) => { a.rect(64, 13, 42, 2, ST[1]); a.rect(64, 13, 42, 1, ST[0]); a.rect(64, 10, 2, 5, ST[2]); a.rect(104, 10, 2, 5, ST[2]); });
  P('hanging-pan', 'Copper pan, hanging', 'far', 'props', F, (a) => { a.rect(72, 15, 2, 3, ST[2]); a.rect(72, 18, 2, 7, DK); disc(a, 73, 30, 5, 5, CU[2]); disc(a, 73, 30, 4, 4, CU[1]); a.rect(70, 27, 3, 1, CU[0]); a.rect(70, 28, 1, 2, CU[0]); });
  P('hanging-ladle', 'Ladle on a hook, swaying', 'far', 'props', F, (a, f) => { const s = [0, 1, 0, -1][(f >> 3) % 4]; a.rect(104, 15, 1, 2, ST[2]); a.line(104, 17, 104 + s, 27, ST[1]); disc(a, 104 + s, 30, 3, 2, ST[1]); a.rect(102 + s, 29, 2, 1, ST[0]); a.rect(103 + s, 32, 3, 1, ST[2]); });
  P('wall-cupboard', 'Wall cupboard, teal, two doors', 'far', 'furniture', F, (a) => {
    box(a, 140, 8, 42, 28, CB, 2, 2); a.rect(161, 10, 1, 24, CB[2]); for (const x of [143, 164]) { a.rect(x, 12, 15, 1, CB[2]); a.rect(x, 12, 1, 19, CB[2]); a.rect(x, 31, 16, 1, CB[0]); a.rect(x + 15, 12, 1, 19, CB[0]); }
    a.rect(157, 24, 2, 5, WT[0]); a.rect(164, 24, 2, 5, WT[0]);
  });
  P('base-cabinet', 'Base cabinet, teal with a white worktop', 'mid', 'furniture', F, (a) => {
    a.rect(80, 72, 40, 28, CB[1]); a.rect(80, 72, 40, 1, CB[2]); a.rect(80, 98, 40, 2, CB[2]); a.rect(99, 73, 1, 25, CB[2]); a.rect(100, 73, 1, 25, CB[0]);
    a.rect(93, 77, 2, 6, WT[0]); a.rect(105, 77, 2, 6, WT[0]); a.rect(80, 68, 40, 4, WT[0]); a.rect(80, 71, 40, 1, WT[2]);
  });
  P('hob-oven', 'Cooker, hob alight and oven glowing', 'mid', 'furniture', F, (a, f) => {
    box(a, 40, 72, 40, 28, ST, 2, 2); a.rect(40, 68, 40, 4, hex('#3a3e54')); a.rect(40, 68, 40, 1, hex('#5a6078')); a.rect(44, 67, 14, 1, DK); a.rect(62, 67, 14, 1, DK);
    for (let i = 0; i < 5; i++) a.put(46 + i * 2, 66, ((f >> 1) + i) % 2 ? hex('#6ab8ff') : HLT);
    for (const x of [46, 54, 62, 70]) a.rect(x, 74, 2, 2, DK); a.rect(45, 80, 30, 15, hex('#3a3e54')); a.rect(47, 82, 26, 11, f % 8 < 6 ? hex('#ffb84a') : hex('#ff9a3a')); a.rect(47, 87, 26, 1, hex('#c8702a')); a.rect(45, 78, 30, 1, ST[0]);
  });
  P('cooking-pot', 'Red pot on the boil, steaming', 'near', 'props', F, (a, f) => {
    a.rect(45, 57, 14, 9, RD[1]); a.rect(45, 57, 2, 9, RD[0]); a.rect(56, 58, 3, 8, RD[2]); a.rect(44, 55, 16, 2, RD[0]); a.rect(44, 56, 16, 1, RD[2]); a.rect(51, 53, 2, 2, DK); a.rect(43, 59, 2, 2, RD[2]); a.rect(59, 59, 2, 2, RD[2]);
    steam(a, 50, 51, f, WHITE, 3); steam(a, 55, 52, f + 6, WHITE, 2);
  });
  P('fridge', 'Pale blue fridge with magnets', 'mid', 'furniture', F, (a) => {
    const FR = C('eef8fa c4dce4 94b4c0'); box(a, 202, 42, 36, 58, FR, 3, 2); a.rect(202, 42, 2, 56, FR[0]); a.rect(202, 60, 33, 1, FR[2]); a.rect(207, 47, 2, 9, ST[2]); a.rect(207, 64, 2, 13, ST[2]);
    a.rect(220, 47, 4, 4, hex('#ffd07a')); a.rect(228, 52, 3, 3, RD[1]); a.rect(217, 66, 10, 9, WHITE); a.rect(219, 69, 6, 1, ST[1]); a.rect(219, 71, 4, 1, ST[1]); a.put(222, 66, RD[1]);
  });
  P('utensil-jar', 'Jar of wooden spoons', 'near', 'props', F, (a) => { a.line(170, 52, 171, 61, WD[1]); a.rect(169, 50, 3, 3, WD[0]); a.line(174, 53, 173, 61, WD[2]); a.rect(173, 50, 3, 4, WD[1]); a.rect(168, 60, 8, 8, WT[1]); a.rect(168, 60, 2, 8, WT[0]); a.rect(174, 61, 2, 7, WT[2]); a.rect(168, 63, 8, 1, CB[1]); });
  P('sill-herb', 'Herb in a clay pot', 'near', 'plants', F, (a) => { disc(a, 43, 44, 4, 3, GR[1]); a.rect(40, 42, 3, 2, GR[0]); a.rect(44, 45, 3, 2, GR[2]); a.rect(43, 40, 2, 2, GR[1]); a.rect(40, 47, 7, 5, CU[1]); a.rect(40, 47, 7, 1, CU[0]); a.rect(45, 48, 2, 4, CU[2]); });
  P('kitchen-floor', 'Kitchen floor, cream checks', 'mid', 'floors', F, (a) => {
    let y = 96, row = 0, h = 5;
    while (y < H) { for (let i = -1; i < 12; i++) a.rect(i * 24 + (row & 1 ? 12 : 0), y, 12, h, hex('#f6e8cc')); for (let i = -1; i < 12; i++) a.rect(i * 24 + (row & 1 ? 0 : 12), y, 12, h, hex('#e6d2ae')); y += h; h += 3; row++; }
    a.rect(0, 96, W, 1, hex('#b89c78')); a.rect(0, 100, 240, 2, hex('#cdb68e'));
  });
  // ---- in front of the person ----
  P('show-counter', 'Long show counter, white top on wood', 'front', 'furniture', F, (a) => {
    a.rect(0, 80, W, 7, WT[0]); a.rect(0, 86, W, 1, WT[1]); for (const [x, y, n] of [[30, 82, 9], [36, 83, 5], [128, 84, 8], [136, 83, 6], [214, 82, 10]]) a.rect(x, y, n, 1, WT[1]);
    a.rect(0, 87, W, 2, WT[1]); a.rect(0, 89, W, 1, WT[2]); a.rect(0, 90, W, 45, WD[1]); a.rect(0, 90, W, 2, WD[2]);
    for (let x = 0; x < W; x += 60) { a.rect(x + 5, 97, 50, 1, WD[2]); a.rect(x + 5, 97, 1, 38, WD[2]); a.rect(x + 54, 98, 1, 37, WD[0]); a.rect(x + 59, 92, 1, 43, WD[2]); }
  });
  const BRD = C('f8dca4 dcb478 a88048');
  P('chopping-board', 'Chopping board', 'front', 'props', F, (a) => { a.rect(64, 81, 38, 4, BRD[0]); a.rect(64, 85, 38, 1, BRD[1]); a.rect(64, 86, 38, 1, BRD[2]); a.rect(66, 83, 2, 1, BRD[2]); a.rect(74, 82, 12, 1, BRD[1]); a.rect(84, 84, 10, 1, BRD[1]); });
  P('tomato', 'Tomato', 'front', 'props', F, (a) => { disc(a, 72, 80, 3, 3, hex('#e8484e')); a.rect(70, 78, 2, 2, hex('#ff8a7a')); a.rect(73, 82, 2, 1, hex('#a82a3e')); a.rect(71, 76, 3, 1, GR[2]); a.put(72, 75, GR[2]); a.rim(DK); });
  P('carrot', 'Carrot with its greens', 'front', 'props', F, (a) => { a.rect(80, 81, 5, 3, hex('#ff9a3a')); a.rect(85, 82, 4, 2, hex('#ff9a3a')); a.rect(89, 83, 2, 1, hex('#e07020')); a.rect(80, 81, 6, 1, hex('#ffc070')); a.rect(76, 80, 4, 2, GR[1]); a.rect(76, 83, 4, 1, GR[2]); a.put(77, 79, GR[0]); a.rim(DK); });
  P('green-pepper', 'Green pepper', 'front', 'props', F, (a) => { soft(a, 93, 78, 6, 6, GR[1]); a.rect(93, 79, 1, 3, GR[0]); a.rect(97, 80, 2, 4, GR[2]); a.rect(95, 76, 2, 2, GR[2]); a.rim(DK); });
  P('chef-knife', 'Chef knife', 'front', 'props', F, (a) => { a.rect(107, 83, 11, 2, ST[0]); a.rect(106, 84, 1, 1, ST[0]); a.rect(107, 85, 11, 1, ST[1]); a.rect(118, 83, 7, 2, DK); a.put(120, 83, ST[1]); a.put(123, 83, ST[1]); a.rim(DK); });
  P('mixing-bowl', 'Mixing bowl with a whisk', 'front', 'props', F, (a) => {
    const YL = C('fff0a8 f4cc60 c09a3a'); a.line(163, 73, 170, 62, ST[1]); a.line(164, 73, 171, 62, ST[2]); a.rect(170, 59, 3, 3, DK);
    quad(a, 74, 149, 171, 84, 155, 165, YL[1]); quad(a, 75, 150, 153, 83, 155, 157, YL[0]); quad(a, 75, 166, 170, 84, 162, 165, YL[2]); a.rect(148, 73, 25, 2, YL[0]); a.rect(148, 74, 25, 1, YL[2]); a.rect(155, 85, 11, 1, YL[2]); a.rim(DK);
  });
  P('coffee-cup', 'Cup of coffee, steaming', 'front', 'props', F, (a, f) => { mug(a, 188, 78, WT, hex('#6a4028')); a.rim(DK); steam(a, 190, 75, f, WHITE, 3); });
  P('pepper-mill', 'Wooden pepper mill', 'front', 'props', F, (a) => { a.rect(25, 70, 2, 2, WD[2]); a.rect(24, 72, 4, 3, WD[0]); a.rect(24, 75, 4, 1, ST[1]); a.rect(23, 76, 6, 9, WD[1]); a.rect(23, 76, 1, 9, WD[0]); a.rect(27, 76, 2, 9, WD[2]); a.rim(DK); });
  P('oil-bottle', 'Bottle of olive oil', 'front', 'props', F, (a) => { a.rect(35, 68, 2, 2, DK); a.rect(35, 70, 2, 4, hex('#c8d878')); a.rect(33, 74, 6, 11, hex('#c8c048')); a.rect(33, 74, 1, 11, hex('#eef0a0')); a.rect(37, 75, 2, 10, hex('#8a8a2a')); a.rect(34, 78, 4, 4, WT[0]); a.rim(DK); });
  SCENES.push({ id: F, name: 'Cooking-show kitchen', kind: 'sets', w: W, h: H, spots: [spot('Behind the counter', 'stand', 120, 126)], parts: [
    at('kitchen-wall'), at('garden-view'), at('kitchen-window'), at('pan-rail'), at('hanging-pan'), at('hanging-pan', 12, 0), at('hanging-ladle', -8, 0), at('wall-cupboard'), at('wall-cupboard', 44, 0),
    at('kitchen-floor'), at('base-cabinet', -80, 0), at('hob-oven'), at('base-cabinet'), at('base-cabinet', 40, 0), at('base-cabinet', 80, 0), at('fridge'), at('cooking-pot'), at('utensil-jar'), at('sill-herb'),
    at('show-counter'), at('pepper-mill'), at('oil-bottle'), at('chopping-board'), at('tomato'), at('carrot'), at('green-pepper'), at('chef-knife'), at('mixing-bowl'), at('coffee-cup'),
  ] });
}

// ================= news desk =================
{
  const F = 'st-news-desk', NV = C('4a5c9c 2c3a78 1c2450'), DK = hex('#12142c'), CY = C('a8f4ff 4ad0ec 2a8ab8'), OR = C('ffd07a ff9a3a d8642a'), DW = C('ffffff e4e8f6 b0b8d6'), SC = hex('#16204a'), PK = hex('#ff6a8a');
  P('studio-wall', 'Studio wall, navy panels with a light strip', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, NV[1]); a.rect(0, 0, W, 10, NV[2]); for (let x = 0; x < W; x += 40) { a.rect(x, 10, 1, 86, NV[2]); a.rect(x + 1, 10, 1, 86, NV[0]); }
    a.rect(0, 78, W, 2, CY[2]); a.rect(0, 78, W, 1, CY[1]); a.rect(0, 90, W, 6, NV[2]); a.rect(0, 96, W, H - 96, NV[2]);
  });
  P('backlit-panel', 'Backlit panel, plain blue', 'far', 'screens', F, (a) => { a.rect(86, 14, 68, 74, NV[2]); a.rect(88, 16, 64, 70, hex('#5a7ac8')); a.rect(88, 16, 64, 1, hex('#8aa8ec')); a.rect(88, 62, 64, 24, hex('#4a68b4')); a.rect(88, 16, 1, 70, hex('#8aa8ec')); });
  const screen = (a, x, y, w, h) => { a.rect(x, y, w, h, DK); a.rect(x, y, w, 1, NV[0]); a.rect(x + 2, y + 2, w - 4, h - 4, SC); };
  P('screen-map', 'Screen with a world map and a blinking pin', 'far', 'screens', F, (a, f) => {
    screen(a, 8, 18, 72, 46); const ox = 10, oy = 21, L = hex('#58c8a0'), L2 = hex('#3a9a88');
    for (let x = 8; x < 68; x += 12) a.rect(ox + x, 20, 1, 42, hex('#20306a')); for (let y = 8; y < 40; y += 10) a.rect(10, oy + y, 68, 1, hex('#20306a'));
    for (const pts of [[[5, 6], [19, 4], [24, 9], [18, 15], [15, 20], [10, 15], [4, 11]], [[17, 22], [23, 22], [24, 29], [20, 36], [17, 29]], [[31, 6], [39, 4], [41, 10], [37, 13], [41, 19], [38, 29], [34, 29], [30, 19], [32, 13]], [[43, 5], [59, 3], [64, 10], [58, 16], [52, 15], [48, 19], [44, 12]], [[54, 25], [62, 24], [63, 30], [56, 31]]]) { poly(a, pts.map(([x, y]) => [ox + x, oy + y + 1]), L2); poly(a, pts.map(([x, y]) => [ox + x, oy + y]), L); }
    const k = (f >> 2) % 6; a.put(ox + 36, oy + 10, PK); if (k < 3) { a.put(ox + 35, oy + 10, PK); a.put(ox + 37, oy + 10, PK); a.put(ox + 36, oy + 9, PK); a.put(ox + 36, oy + 11, PK); } if (k === 1 || k === 2) for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) a.put(ox + 36 + dx, oy + 10 + dy, WHITE);
    a.put(ox + 12, oy + 10, OR[0]); a.put(ox + 55, oy + 9, OR[0]); a.put(ox + 58, oy + 27, OR[0]);
  });
  P('screen-bars', 'Screen with a bar chart, bars moving', 'far', 'screens', F, (a, f) => {
    screen(a, 160, 16, 36, 28); a.rect(164, 39, 28, 1, NV[0]); const s = (f >> 3) % 6;
    for (let i = 0; i < 5; i++) { const h = [6, 11, 8, 15, 12][i] + [0, 1, 2, 1, 0, -1][(s + i * 2) % 6]; a.rect(165 + i * 5, 39 - h, 4, h, i === 3 ? OR[1] : CY[1]); a.rect(165 + i * 5, 39 - h, 1, h, i === 3 ? OR[0] : CY[0]); }
  });
  P('screen-line', 'Screen with a line chart, its head pulsing', 'far', 'screens', F, (a, f) => {
    screen(a, 200, 16, 36, 28); for (const y of [24, 31, 38]) a.rect(203, y, 30, 1, hex('#20306a'));
    const pts = [[203, 37], [209, 33], [214, 35], [220, 27], [225, 29], [231, 22]]; for (let i = 0; i + 1 < pts.length; i++) a.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], PK);
    a.rect(230, 21, 3, 3, (f >> 2) % 3 ? HLT : PK);
  });
  P('screen-ring', 'Screen with a ring chart', 'far', 'screens', F, (a) => {
    screen(a, 160, 48, 36, 28); for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = x * x + y * y; if (d <= 68 && d >= 18) a.put(172 + x, 62 + y, x > 0 && y < 2 ? OR[1] : x <= 0 && y < -1 ? PK : CY[1]); }
    for (const [y, c] of [[55, OR[1]], [60, PK], [65, CY[1]]]) { a.rect(184, y, 2, 2, c); a.rect(187, y, 6, 1, NV[0]); }
  });
  P('screen-ticker', 'Screen with scrolling headlines as plain marks', 'far', 'screens', F, (a, f) => {
    screen(a, 200, 48, 36, 28); a.clip = [202, 50, 233, 73]; const s = (f >> 2) % 12;
    for (let r = -1; r < 4; r++) { const y = 51 + r * 6 + (s >> 1); a.rect(204, y, 3, 3, r % 2 ? OR[1] : CY[1]); a.rect(209, y, [18, 12, 20, 14, 16][r + 1], 1, DW[1]); a.rect(209, y + 2, [10, 16, 8, 12, 14][r + 1], 1, NV[0]); }
  });
  P('light-truss', 'Lighting truss', 'far', 'lights', F, (a) => { a.rect(0, 3, W, 2, hex('#3a4468')); a.rect(0, 3, W, 1, hex('#5a6894')); a.rect(0, 7, W, 1, hex('#3a4468')); for (let x = 2; x < W; x += 8) { a.put(x, 5, hex('#3a4468')); a.put(x + 1, 6, hex('#3a4468')); a.put(x + 4, 6, hex('#3a4468')); a.put(x + 5, 5, hex('#3a4468')); } });
  const can = (a, x, lit) => { a.rect(x, 7, 2, 3, hex('#5a6894')); a.rect(x - 4, 10, 10, 7, hex('#2a3050')); a.rect(x - 4, 10, 10, 1, hex('#5a6894')); a.rect(x - 4, 10, 1, 7, hex('#5a6894')); a.rect(x - 5, 17, 12, 1, DK); a.rect(x - 3, 18, 8, 2, lit ? HLT : OR[2]); if (lit) { a.rect(x - 4, 20, 10, 1, OR[0]); a.put(x - 6, 18, OR[0]); a.put(x + 7, 18, OR[0]); } };
  P('studio-light', 'Studio light, on', 'far', 'lights', F, (a) => can(a, 30, 1));
  P('studio-light-faulty', 'Studio light, flickering', 'far', 'lights', F, (a, f) => can(a, 165, !(f % 48 === 20 || f % 48 === 21 || f % 48 === 24 || f % 48 === 40)));
  P('studio-floor', 'Studio floor, dark and glossy', 'mid', 'floors', F, (a) => {
    const FL = C('5a5480 3a3658 26223e'); a.rect(0, 96, W, 39, FL[1]); a.rect(0, 96, W, 1, FL[0]); a.rect(0, 118, W, 17, FL[2]);
    for (const [x, w] of [[14, 60], [164, 30], [204, 30]]) { a.rect(x, 110, w, 1, FL[0]); a.rect(x + 4, 113, w - 8, 1, FL[0]); } a.rect(92, 112, 56, 1, hex('#5a7ac8')); a.rect(100, 115, 40, 1, hex('#4a68b4'));
    a.rect(26, 106, 188, 3, FL[2]);
  });
  P('studio-riser', 'Low stage riser with a lit edge', 'mid', 'structures', F, (a) => { a.rect(24, 98, 192, 5, hex('#6a6494')); a.rect(24, 98, 192, 1, hex('#8a84b4')); a.rect(24, 103, 192, 1, CY[1]); a.rect(24, 104, 192, 2, hex('#3a3658')); });
  // ---- in front of the person ----
  const U = (x) => (x - 120) / 88, yb = (x) => 83 + Math.round(3 * (1 - U(x) ** 2)), yf = (x) => 88 + Math.round(6 * (1 - U(x) ** 2));
  P('news-desk', 'Curved news desk, white with a lit strip', 'front', 'furniture', F, (a) => {
    for (let x = 32; x <= 208; x++) {
      const b = yb(x), t = yf(x), side = x > 186 ? 2 : x < 36 ? 0 : 1;
      a.rect(x, b, 1, t - b, DW[0]); a.put(x, b, x > 40 && x < 200 ? DW[0] : DW[1]); a.rect(x, t, 1, 2, DW[1]); a.put(x, t + 2, DW[2]);
      a.rect(x, t + 3, 1, 8, DW[side === 2 ? 2 : side === 0 ? 0 : 1]); a.rect(x, t + 11, 1, 2, OR[side === 2 ? 2 : 1]); a.put(x, t + 11, OR[0]); a.rect(x, t + 13, 1, H - t - 13, side === 2 ? NV[2] : NV[1]); a.put(x, t + 13, DK);
      if (x % 44 === 10) a.rect(x, t + 14, 1, H - t - 14, NV[2]); if (x % 44 === 11) a.rect(x, t + 14, 1, H - t - 14, NV[0]);
    }
    for (const [x, n] of [[60, 14], [150, 10]]) a.rect(x, yb(x) + 2, n, 1, DW[1]);
  });
  P('news-mug', 'Orange mug, steaming', 'front', 'props', F, (a, f) => { mug(a, 150, 84, OR, hex('#6a4028')); a.rim(DK); steam(a, 152, 81, f, DW[1], 2); });
  P('paper-stack', 'Stack of papers', 'front', 'props', F, (a) => { a.rect(90, 90, 17, 3, DW[2]); a.rect(89, 88, 17, 3, DW[1]); a.rect(90, 86, 17, 4, WHITE); a.rect(92, 87, 10, 1, NV[0]); a.rect(92, 89, 7, 1, DW[2]); a.rim(DK); });
  P('desk-microphone', 'Desk microphone on a stand', 'front', 'props', F, (a) => { a.rect(128, 92, 8, 2, hex('#3a4468')); a.rect(128, 92, 8, 1, hex('#5a6894')); a.rect(131, 82, 2, 10, hex('#3a4468')); a.line(131, 82, 127, 78, hex('#3a4468')); a.line(132, 82, 128, 78, hex('#3a4468')); soft(a, 123, 73, 5, 6, hex('#8a94a8')); a.rect(124, 73, 3, 2, DW[1]); a.rect(123, 76, 5, 1, PK); a.rim(DK); });
  P('studio-camera', 'Studio camera, dark, its red lamp blinking', 'front', 'foreground', F, (a, f) => {
    const B = hex('#0e1026'), R = hex('#3a4a86'); limb(a, 18, 106, 4, 135, 3, B); limb(a, 20, 106, 34, 135, 3, B); a.rect(18, 104, 5, 31, B);
    a.rect(2, 84, 32, 20, B); a.rect(34, 88, 8, 12, B); a.rect(42, 86, 4, 16, B); a.rect(8, 78, 18, 3, B); a.rect(10, 81, 2, 3, B); a.rect(22, 81, 2, 3, B); a.rect(0, 90, 2, 8, B);
    a.rect(2, 84, 32, 1, R); a.rect(8, 78, 18, 1, R); a.rect(42, 86, 4, 1, R); a.rect(2, 85, 1, 19, R); if ((f >> 3) % 2 === 0) a.rect(28, 87, 3, 2, hex('#ff4a4a')); else a.rect(28, 87, 3, 2, hex('#6a2030'));
  });
  P('studio-beam', 'Studio light beam', 'light', 'lights', F, (a) => { for (let y = 21; y < 96; y++) { const k = (y - 21) / 75; const hw = Math.round(4 + k * 30); a.rect(121 - hw, y, hw * 2, 1, HLT, 0.08); } });
  SCENES.push({ id: F, name: 'News desk', kind: 'sets', w: W, h: H, spots: [spot('Sitting behind the desk', 'sit', 120, 100)], parts: [
    at('studio-wall'), at('backlit-panel'), at('screen-map'), at('screen-bars'), at('screen-line'), at('screen-ring'), at('screen-ticker'), at('light-truss'), at('studio-light'), at('studio-light', 45, 0), at('studio-light', 90, 0), at('studio-light-faulty'), at('studio-light', 180, 0),
    at('studio-floor'), at('studio-riser'),
    at('news-desk'), at('paper-stack'), at('desk-microphone'), at('news-mug'), at('studio-camera'), at('studio-beam'),
  ] });
}

// ================= podcast room =================
{
  const F = 'st-podcast', PL = C('7a5aa0 543c80 3a2860'), DK = hex('#1e1434'), WD = C('f0b078 c88450 94562e'), CO = C('ff9a7a e8644e a83a3e'), GR = C('8ae0a0 4ab07a 2a7a5e'), MT = C('6a6488 44405e 2a2840');
  P('podcast-wall', 'Podcast room wall, plum', 'sky', 'walls', F, (a) => { a.rect(0, 0, W, H, PL[1]); a.rect(0, 0, W, 4, PL[2]); a.rect(0, 90, W, 6, PL[2]); a.rect(0, 90, W, 1, PL[0]); a.rect(0, 96, W, H - 96, PL[2]); for (const y of [46, 72]) a.rect(176, y, 58, 2, PL[2]); });
  const foam = (a, [l, m, d]) => { a.rect(6, 10, 18, 18, m); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = 6 + i * 6, y = 10 + j * 6; a.rect(x, y, 6, 1, l); a.rect(x, y, 1, 6, l); a.rect(x + 5, y + 1, 1, 5, d); a.rect(x + 1, y + 5, 5, 1, d); a.rect(x + 2, y + 2, 2, 2, l); } };
  P('acoustic-panel-teal', 'Acoustic foam panel, teal', 'far', 'decor', F, (a) => foam(a, C('5ac8c0 38a0a0 247478')));
  P('acoustic-panel-dark', 'Acoustic foam panel, dark plum', 'far', 'decor', F, (a) => foam(a, C('5a4488 3e2c68 2a1c4c')));
  P('neon-ring', 'Neon ring with a sound wave, flickering', 'far', 'lights', F, (a, f) => {
    const k = f % 48, on = !(k === 30 || k === 31 || k === 34 || k === 44), cx = 120, cy = 30, P1 = on ? hex('#ff7ab8') : hex('#7a4a8a'), P2 = on ? HLT : hex('#8a5a9a'), B1 = on ? hex('#6ae8ff') : hex('#4a5a8a');
    if (on) for (let y = -19; y <= 19; y++) for (let x = -21; x <= 21; x++) { const d = x * x + y * y; if (d < 400 && d > 110 && ((x + y) & 1)) a.put(cx + x, cy + y, PL[0]); }
    for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const d = x * x + y * y; if (d <= 236 && d >= 170) a.put(cx + x, cy + y, d < 200 ? P2 : P1); }
    const wv = [[-9, 0], [-6, -4], [-3, 5], [0, -8], [3, 6], [6, -3], [9, 0]]; for (let i = 0; i + 1 < wv.length; i++) { a.line(cx + wv[i][0], cy + wv[i][1], cx + wv[i + 1][0], cy + wv[i + 1][1], B1); }
    if (on) for (const [x, y] of wv) a.put(cx + x, cy + y, WHITE);
  });
  P('wall-shelf', 'Wooden wall shelf', 'far', 'furniture', F, (a) => { a.rect(174, 43, 60, 3, WD[1]); a.rect(174, 43, 60, 1, WD[0]); a.rect(174, 45, 60, 1, WD[2]); a.rect(180, 46, 2, 3, WD[2]); a.rect(226, 46, 2, 3, WD[2]); });
  P('shelf-lamp', 'Small shelf lamp, glowing', 'near', 'lights', F, (a, f) => { const hot = (f >> 3) % 6 !== 4; a.rect(183, 41, 6, 2, MT[1]); a.rect(185, 35, 2, 6, MT[0]); quad(a, 27, 183, 188, 34, 180, 191, hot ? hex('#ffe08a') : hex('#f4c860')); a.rect(183, 27, 6, 1, HLT); quad(a, 28, 188, 188, 34, 189, 191, hex('#e8a84a')); if (hot) { a.put(179, 35, hex('#ffe08a')); a.put(192, 35, hex('#ffe08a')); } });
  P('trailing-plant', 'Trailing plant in a white pot, swaying', 'near', 'plants', F, (a, f) => {
    const s = [0, 1, 0, -1][(f >> 3) % 4]; disc(a, 215, 33, 6, 4, GR[1]); a.rect(210, 30, 4, 2, GR[0]); a.rect(217, 34, 4, 2, GR[2]); a.rect(213, 28, 3, 2, GR[1]);
    a.rect(211, 37, 9, 6, hex('#f4f0e8')); a.rect(211, 37, 2, 6, WHITE); a.rect(218, 38, 2, 5, hex('#c8c0b4'));
    for (const [x, n, k] of [[208, 12, 1], [222, 16, 0], [224, 9, 1]]) for (let j = 0; j < n; j += 3) { const sx = x + (j > 5 ? s * k + (k ? 0 : -s) : 0) + (j % 6 ? 1 : 0); a.rect(sx, 36 + j, 2, 2, j % 6 ? GR[1] : GR[0]); a.put(sx + 1, 38 + j, GR[2]); }
  });
  P('shelf-books', 'Row of books with a bookend', 'near', 'props', F, (a) => { for (const [x, h, c, w] of [[196, 12, 'ff9a7a', 3], [199, 10, '6ae8ff', 2], [201, 13, 'ffd07a', 3], [204, 9, 'f4f0e8', 2]]) { a.rect(x, 43 - h, w, h, hex('#' + c)); a.rect(x + w - 1, 44 - h, 1, h - 1, PL[2]); } limb(a, 206, 42, 209, 33, 2, hex('#8ae0a0')); });
  P('shelf-speaker', 'Small speaker', 'near', 'props', F, (a, f) => { box(a, 182, 58, 12, 14, MT, 2, 1); disc(a, 187, 67, 3, 3, DK); a.put(187, 67, MT[0]); disc(a, 187, 61, 1, 1, DK); a.put(192, 59, (f >> 3) % 2 ? GR[0] : MT[2]); });
  P('shelf-records', 'Leaning records', 'near', 'props', F, (a) => { for (let i = 0; i < 6; i++) { a.rect(206 + i * 3, 58, 2, 14, [CO[1], hex('#f4f0e8'), hex('#38a0a0'), hex('#ffd07a'), CO[0], MT[0]][i]); a.rect(208 + i * 3, 59, 1, 13, PL[2]); } a.rect(224, 64, 8, 8, DK); disc(a, 228, 68, 3, 3, MT[1]); a.put(228, 68, CO[1]); });
  P('podcast-floor', 'Dark wood floor', 'mid', 'floors', F, (a) => {
    const FL = C('b87a5a 8a5640 643a30'); a.rect(0, 96, W, 39, FL[1]); a.rect(0, 96, W, 1, FL[2]); for (const d of [8, 19, 31]) a.rect(0, 96 + d, W, 1, FL[2]);
    for (const [x, d, n] of [[30, 1, 7], [150, 1, 7], [92, 9, 10], [210, 9, 10], [50, 20, 11], [176, 20, 11], [116, 32, 7]]) a.rect(x, 96 + d, 1, n, FL[2]);
  });
  P('round-rug', 'Round rug, teal with a cream ring', 'mid', 'floors', F, (a) => { disc(a, 120, 121, 96, 12, hex('#247478')); disc(a, 120, 120, 96, 11, hex('#38a0a0')); disc(a, 120, 120, 84, 9, hex('#f4e8cc')); disc(a, 120, 120, 80, 8, hex('#38a0a0')); disc(a, 120, 121, 30, 4, hex('#247478')); });
  P('studio-chair', 'High-backed studio chair, coral', 'mid', 'furniture', F, (a) => {
    const x = 78; a.rect(x - 1, 108, 3, 12, MT[1]); for (const dx of [-11, 10]) { a.line(x, 120, x + dx, 124, MT[1]); a.rect(x + dx - 1, 124, 3, 2, DK); } a.rect(x - 1, 120, 3, 4, MT[2]); a.rect(x - 1, 124, 3, 2, DK);
    soft(a, x - 13, 66, 27, 40, CO[1]); a.rect(x - 12, 66, 25, 1, CO[0]); a.rect(x - 13, 67, 2, 38, CO[0]); a.rect(x + 11, 68, 3, 37, CO[2]); a.rect(x - 9, 72, 19, 1, CO[2]); a.rect(x - 14, 103, 29, 5, CO[2]); a.rect(x - 14, 103, 29, 1, CO[1]);
    a.rect(x - 17, 92, 4, 3, MT[0]); a.rect(x + 14, 92, 4, 3, MT[1]); a.rect(x - 16, 95, 2, 9, MT[2]); a.rect(x + 15, 95, 2, 9, MT[2]);
  });
  // ---- in front of the people ----
  P('round-table', 'Round wooden table', 'front', 'furniture', F, (a) => {
    a.rect(115, 100, 10, 30, WD[1]); a.rect(115, 100, 2, 30, WD[0]); a.rect(122, 100, 3, 30, WD[2]); disc(a, 120, 131, 20, 3, WD[2]); disc(a, 120, 130, 20, 2, WD[1]);
    disc(a, 120, 98, 56, 7, WD[2]); disc(a, 120, 95, 56, 7, WD[1]); disc(a, 120, 95, 54, 6, WD[0]); disc(a, 124, 96, 50, 5, hex('#e4a068')); a.rect(84, 91, 26, 1, HLT); a.rect(118, 90, 8, 1, HLT);
  });
  const arm = (a, f, bx, dir, k) => {
    const ex = bx + dir * 8, tx = bx - dir * 7, L = MT[0], M = MT[1];
    a.rect(bx - 2, 88, 5, 4, M); a.rect(bx - 2, 88, 5, 1, L); limb(a, bx, 88, ex, 58, 2, M); a.line(bx, 88, ex, 58, L); limb(a, ex, 58, tx, 61, 2, M); a.line(ex, 57, tx, 60, L); a.rect(ex - 1, 56, 4, 4, DK);
    a.rect(tx - 1, 61, 4, 2, DK); soft(a, tx - 3, 63, 7, 11, M); a.rect(tx - 2, 63, 5, 5, hex('#a8a4c4')); a.rect(tx - 2, 63, 1, 5, WHITE); for (const y of [64, 66]) a.rect(tx - 1, y, 4, 1, MT[0]); a.rect(tx - 3, 69, 7, 1, ((f >> 3) + k) % 4 ? hex('#ff5a6a') : hex('#8a2a3e')); a.rect(tx + 2, 70, 2, 4, MT[2]); a.rim(DK);
  };
  P('mic-arm-left', 'Microphone on a boom arm, left seat', 'front', 'props', F, (a, f) => arm(a, f, 101, 1, 0));
  P('mic-arm-right', 'Microphone on a boom arm, right seat', 'front', 'props', F, (a, f) => arm(a, f, 139, -1, 2));
  P('headphones', 'Headphones, lying on the table', 'front', 'props', F, (a) => { a.rect(114, 85, 13, 2, MT[0]); a.rect(113, 86, 2, 4, MT[1]); a.rect(126, 86, 2, 4, MT[1]); soft(a, 111, 89, 6, 7, CO[1]); soft(a, 124, 89, 6, 7, CO[1]); a.rect(112, 89, 2, 6, CO[0]); a.rect(128, 90, 2, 5, CO[2]); a.rect(125, 89, 2, 6, CO[0]); a.rect(115, 90, 2, 5, CO[2]); a.rim(DK); });
  P('laptop', 'Laptop, seen from behind, its light blinking', 'front', 'props', F, (a, f) => { quad(a, 80, 149, 171, 93, 151, 169, hex('#c8ccdc')); a.rect(149, 80, 23, 1, WHITE); quad(a, 81, 168, 171, 93, 166, 169, hex('#8a90a8')); disc(a, 159, 86, 2, 2, hex('#38a0a0')); a.put(159, 86, WHITE); a.rect(147, 94, 26, 2, hex('#a8aec4')); a.rect(147, 95, 26, 1, hex('#686e88')); a.put(150, 94, (f >> 2) % 4 ? GR[0] : MT[2]); a.rim(DK); });
  P('water-glass', 'Glass of water', 'front', 'props', F, (a) => { a.rect(84, 86, 5, 8, hex('#d8f0fa')); a.rect(84, 89, 5, 5, hex('#8ad0f0')); a.rect(84, 86, 1, 8, WHITE); a.rect(88, 89, 1, 5, hex('#5aa8d0')); a.rim(DK); });
  SCENES.push({ id: F, name: 'Podcast room', kind: 'sets', w: W, h: H, spots: [spot('Sitting left', 'sit', 78, 104), spot('Sitting right', 'sit', 162, 104)], parts: [
    at('podcast-wall'),
    ...[0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => at((i + j) % 2 ? 'acoustic-panel-dark' : 'acoustic-panel-teal', i * 19, j * 19))),
    ...[0, 1, 2].map((i) => at(i % 2 ? 'acoustic-panel-teal' : 'acoustic-panel-dark', 172 + i * 19, 0)),
    at('neon-ring'), at('wall-shelf'), at('wall-shelf', 0, 29), at('shelf-lamp'), at('shelf-books'), at('trailing-plant'), at('shelf-speaker'), at('shelf-records'),
    at('podcast-floor'), at('round-rug'), at('studio-chair'), at('studio-chair', 84, 0),
    at('round-table'), at('water-glass'), at('headphones'), at('laptop'), at('mic-arm-left'), at('mic-arm-right'),
  ] });
}

// ================= classroom front =================
{
  const F = 'st-teacher', WL = C('fff0d0 f6dca8 d8b884'), SH = hex('#e4c890'), WN = C('a8d8b8 7cb89c 5a9880'), WD = C('f0b078 d08a50 a06434'), BD = C('5a9a78 2e6a54 1e4a40'), CK = hex('#f4f8e8'), DK = hex('#33241f'), BL = C('7ab0f0 4a80d0 2e5aa0');
  P('classroom-wall', 'Classroom wall, butter yellow over green panelling', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 4, WL[2]); a.rect(0, 78, W, 18, WN[1]); a.rect(0, 78, W, 2, WN[0]); a.rect(0, 80, W, 1, WN[2]); for (let x = 14; x < W; x += 30) { a.rect(x, 82, 1, 12, WN[2]); a.rect(x + 1, 82, 1, 12, WN[0]); } a.rect(0, 94, W, 2, WN[2]); a.rect(0, 96, W, H - 96, WN[2]);
    a.rect(45, 17, 130, 61, SH); a.rect(201, 17, 40, 50, SH); a.rect(6, 58, 34, 2, SH); for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 90) a.put(188 + x, 26 + y, SH);
  });
  P('chalkboard', 'Chalkboard with a sun and planet diagram', 'far', 'decor', F, (a) => {
    a.rect(42, 14, 130, 60, WD[1]); a.rect(42, 14, 130, 1, WD[0]); a.rect(42, 14, 1, 60, WD[0]); a.rect(170, 15, 2, 59, WD[2]); a.rect(44, 16, 126, 56, BD[1]); a.rect(44, 16, 126, 1, BD[2]); a.rect(44, 16, 1, 56, BD[2]);
    for (const [x, y, n] of [[52, 60, 18], [60, 64, 10], [96, 24, 7]]) a.rect(x, y, n, 1, BD[0]);
    // the diagram: a sun, an orbit, a planet with a moon, an arrow and three note lines
    const cx = 134, cy = 42; disc(a, cx, cy, 5, 5, CK); disc(a, cx, cy, 3, 3, BD[1]); disc(a, cx, cy, 2, 2, hex('#ffe27a'));
    for (let k = 0; k < 8; k++) { const th = k * 0.7854; a.line(cx + Math.round(Math.cos(th) * 8), cy + Math.round(Math.sin(th) * 8), cx + Math.round(Math.cos(th) * 10), cy + Math.round(Math.sin(th) * 10), hex('#ffe27a')); }
    for (let k = 0; k < 40; k++) if (k % 2) { const th = k / 40 * 6.2832; a.put(cx + Math.round(Math.cos(th) * 28), cy + Math.round(Math.sin(th) * 17), CK); }
    disc(a, cx - 24, cy + 9, 3, 3, hex('#8ad0f0')); a.put(cx - 25, cy + 8, WHITE); a.put(cx - 19, cy + 4, CK); a.put(cx - 18, cy + 4, CK);
    a.line(cx + 14, cy - 18, cx + 24, cy - 12, hex('#ff9a8a')); a.rect(cx + 22, cy - 14, 3, 1, hex('#ff9a8a')); a.rect(cx + 24, cy - 15, 1, 3, hex('#ff9a8a'));
    for (const [y, n] of [[20, 22], [24, 16], [28, 19]]) for (let x = 0; x < n; x += 2) if (x % 6 !== 4) a.put(108 + x, y, CK);
    a.rect(140, 64, 24, 1, CK); a.rect(146, 67, 14, 1, hex('#ff9a8a'));
    // the tray, with chalk and a duster
    a.rect(42, 74, 130, 3, WD[0]); a.rect(42, 76, 130, 1, WD[2]); a.rect(60, 73, 5, 1, CK); a.rect(68, 73, 4, 1, hex('#ff9a8a')); a.rect(150, 71, 10, 3, hex('#6a5a6a')); a.rect(150, 71, 10, 1, WD[0]);
  });
  P('wall-clock', 'Wall clock, ticking', 'far', 'decor', F, (a, f) => clock(a, 186, 24, 9, f, [hex('#e0607a'), WHITE, hex('#4a3a4a'), hex('#e0607a')]));
  P('schoolyard-view', 'Schoolyard view, a tree and a drifting cloud', 'sky', 'skies', F, (a, f) => {
    a.clip = [200, 16, 235, 57]; a.rect(200, 16, 36, 24, hex('#8fd0f2')); a.rect(200, 40, 36, 18, hex('#b5e3f8')); cloud(a, 204 + [0, 1, 2, 3, 2, 1][(f >> 3) % 6], 24, 14, WHITE);
    a.rect(200, 52, 36, 6, hex('#7ac870')); a.rect(225, 40, 3, 13, WD[2]); disc(a, 226, 36, 8, 7, hex('#60b858')); disc(a, 224, 34, 5, 4, hex('#a0e870')); disc(a, 230, 40, 4, 3, hex('#3a8a50'));
    const b = (f >> 2) % 12; a.put(206 + b * 2, 32 - (b & 1), hex('#3a5a8a')); a.put(205 + b * 2, 31 + (b & 1), hex('#3a5a8a')); a.put(207 + b * 2, 31 + (b & 1), hex('#3a5a8a'));
  });
  P('class-window', 'Tall classroom window, white frame', 'far', 'windows', F, (a) => frame(a, 198, 14, 40, 46, C('ffffff f0ece0 c8c0ac'), 2, 2));
  P('globe-shelf', 'Short wall shelf on brackets', 'far', 'furniture', F, (a) => { a.rect(4, 55, 34, 3, WD[1]); a.rect(4, 55, 34, 1, WD[0]); a.rect(4, 57, 34, 1, WD[2]); for (const x of [8, 32]) { a.rect(x, 58, 2, 5, WD[2]); a.put(x + 1, 63, WD[2]); } });
  P('globe', 'Globe on a stand, turning', 'near', 'props', F, (a, f) => {
    const cx = 17, cy = 41, s = (f >> 3) % 6; disc(a, cx, cy, 8, 8, hex('#4aa8e0'));
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) if (x * x + y * y <= 68) { const u = (x + 8 + s * 4) % 24, land = (u < 7 && y > -6 && y < 1 + (u >> 1)) || (u > 3 && u < 8 && y >= 1 && y < 6) || (u > 12 && u < 20 && y > -5 + ((u - 12) >> 2) && y < 3) || (u > 15 && u < 19 && y > 3 && y < 7); if (land) a.put(cx + x, cy + y, hex('#7ad070')); else if (x + y > 7) a.put(cx + x, cy + y, hex('#2e7ab8')); }
    a.rect(cx - 5, cy - 6, 3, 1, hex('#bfe8ff')); a.rect(cx - 6, cy - 5, 1, 2, hex('#bfe8ff'));
    for (let k = -6; k <= 10; k++) { const th = k / 10 * 1.5708; a.put(cx + Math.round(Math.cos(th) * 10), cy + Math.round(Math.sin(th) * 10), WD[2]); } a.rect(cx - 1, 51, 3, 2, WD[2]); a.rect(cx - 5, 53, 11, 2, WD[1]); a.rect(cx - 5, 53, 11, 1, WD[0]);
  });
  P('pencil-pot', 'Pot of pencils', 'near', 'props', F, (a) => { a.rect(30, 45, 1, 5, hex('#ffd07a')); a.put(30, 44, DK); a.rect(32, 43, 1, 7, hex('#e0607a')); a.put(32, 42, DK); a.rect(34, 46, 1, 4, BL[0]); a.rect(29, 49, 7, 6, BL[1]); a.rect(29, 49, 2, 6, BL[0]); a.rect(34, 50, 2, 5, BL[2]); });
  P('classroom-floor', 'Classroom floor, pale boards', 'mid', 'floors', F, (a) => {
    const FL = C('f0d8a8 dcc08c b89c6c'); a.rect(0, 96, W, 39, FL[1]); a.rect(0, 96, W, 1, FL[2]); for (const d of [7, 17, 30]) a.rect(0, 96 + d, W, 1, FL[2]);
    for (const [x, d, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8]]) a.rect(x, 96 + d, 1, n, FL[2]);
    a.rect(30, 99, 40, 1, FL[0]); a.rect(100, 110, 30, 1, FL[0]);
  });
  P('teacher-chair', 'Wooden teacher chair', 'mid', 'furniture', F, (a) => {
    const x = 196; a.rect(x - 10, 78, 3, 30, WD[1]); a.rect(x + 8, 78, 3, 30, WD[2]); soft(a, x - 11, 76, 23, 9, WD[1]); a.rect(x - 10, 76, 21, 1, WD[0]); a.rect(x - 11, 84, 23, 1, WD[2]); a.rect(x - 7, 88, 15, 3, WD[1]); a.rect(x - 7, 90, 15, 1, WD[2]);
    a.rect(x - 12, 103, 25, 3, WD[0]); a.rect(x - 12, 105, 25, 1, WD[2]); a.rect(x - 11, 106, 2, 16, WD[1]); a.rect(x + 9, 106, 2, 16, WD[2]);
  });
  P('waste-bin', 'Waste paper bin', 'mid', 'props', F, (a) => { quad(a, 98, 122, 134, 112, 124, 132, hex('#8a94a8')); quad(a, 98, 122, 124, 112, 124, 125, hex('#c8d0e0')); quad(a, 99, 132, 134, 112, 130, 132, hex('#5a6078')); a.rect(122, 97, 13, 1, hex('#c8d0e0')); a.rect(126, 95, 5, 2, WHITE); a.rect(129, 94, 3, 1, hex('#e0e0e0')); });
  // ---- in front of the person ----
  P('teacher-desk', 'Teacher desk with drawers', 'front', 'furniture', F, (a) => {
    a.rect(148, 90, 92, 5, WD[0]); a.rect(148, 90, 92, 1, HLT); a.rect(148, 95, 92, 2, WD[1]); a.rect(148, 97, 92, 1, WD[2]); a.rect(151, 98, 89, 37, WD[1]); a.rect(151, 98, 89, 2, WD[2]); a.rect(151, 100, 2, 35, WD[0]);
    a.rect(157, 104, 42, 31, hex('#b87840')); a.rect(157, 104, 42, 1, WD[2]); a.rect(157, 104, 1, 31, WD[2]); a.rect(198, 105, 1, 30, WD[0]);
    for (const y of [103, 119]) { a.rect(204, y, 32, 14, WD[0]); a.rect(204, y + 13, 32, 1, WD[2]); a.rect(235, y + 1, 1, 13, WD[2]); a.rect(217, y + 5, 6, 3, hex('#fff6c8')); a.rect(217, y + 7, 6, 1, WD[2]); }
  });
  P('red-apple', 'Red apple', 'front', 'props', F, (a) => { disc(a, 164, 87, 3, 3, hex('#e8484e')); a.rect(162, 85, 2, 2, hex('#ff8a7a')); a.rect(165, 89, 2, 1, hex('#a82a3e')); a.rect(164, 82, 1, 2, DK); a.rect(165, 82, 2, 1, hex('#60b858')); a.rim(DK); });
  P('book-stack', 'Stack of three books', 'front', 'props', F, (a) => {
    for (const [x, y, w, c, d] of [[208, 88, 22, '4a80d0', '2e5aa0'], [210, 84, 19, 'ffd07a', 'c89a3a'], [207, 80, 21, 'e0607a', 'a83a58']]) { a.rect(x, y, w, 4, hex('#' + c)); a.rect(x, y + 3, w, 1, hex('#' + d)); a.rect(x + w - 3, y + 1, 3, 2, WHITE); a.rect(x + 2, y, 1, 4, hex('#' + d)); }
    a.rim(DK);
  });
  P('pointer', 'Wooden pointer', 'front', 'props', F, (a) => { a.rect(170, 92, 28, 1, WD[2]); a.rect(170, 91, 28, 1, hex('#ffd8a0')); a.rect(198, 91, 5, 2, DK); a.rect(166, 91, 4, 1, hex('#e8484e')); a.rim(DK); });
  P('pupil-chair', 'Back of a pupil chair, blue', 'front', 'foreground', F, (a) => {
    soft(a, 10, 110, 34, 14, BL[1]); a.rect(11, 110, 32, 1, BL[0]); a.rect(10, 111, 1, 12, BL[0]); a.rect(41, 112, 3, 11, BL[2]); a.rect(11, 122, 32, 2, BL[2]); a.hole(21, 115, 12, 3); a.rect(21, 114, 12, 1, BL[2]);
    a.rect(14, 124, 3, 11, hex('#8a94a8')); a.rect(37, 124, 3, 11, hex('#5a6078')); a.rect(14, 124, 1, 11, hex('#c8d0e0')); a.rim(DK);
  });
  P('window-light', 'Window light with drifting dust', 'light', 'lights', F, (a, f) => {
    for (let y = 60; y < 128; y++) { const k = (y - 60) / 68; a.rect(Math.round(198 - k * 70), y, Math.round(40 + k * 14), 1, HLT, 0.1); }
    for (let i = 0; i < 7; i++) { const p = ((f >> 2) + i * 5) % 12, x = 150 + ((i * 37) % 64) - (i % 3) * 8, y = 70 + ((i * 23) % 44); a.put(x - (p >> 1), y + (p >> 2), HLT, p % 4 === 3 ? 0.4 : 0.9); }
  });
  SCENES.push({ id: F, name: 'Classroom front', kind: 'sets', w: W, h: H, spots: [spot('Standing at the board', 'stand', 76, 126), spot('Sitting at the desk', 'sit', 196, 104)], parts: [
    at('classroom-wall'), at('schoolyard-view'), at('class-window'), at('chalkboard'), at('wall-clock'), at('globe-shelf'), at('globe'), at('pencil-pot'),
    at('classroom-floor'), at('waste-bin', 14, 0), at('teacher-chair'),
    at('teacher-desk'), at('red-apple'), at('pointer'), at('book-stack'), at('pupil-chair'), at('pupil-chair', 86, 0), at('window-light'),
  ] });
}

// ================= living room couch =================
{
  const F = 'st-couch', WL = C('ffe4d0 f8ccb4 d8a490'), SH = hex('#e8b8a0'), SF = C('6accd0 3aa0ac 247484'), WD = C('f0b078 c88450 94562e'), MU = C('ffe08a f0b840 b8801e'), GR = C('8ae0a0 4ab07a 2a7a5e'), DK = hex('#2e1e34'), CR = C('fff8ec f0e4d0 c8b8a4');
  P('lounge-wall', 'Living room wall, warm peach', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 4, WL[2]); a.rect(0, 90, W, 6, CR[0]); a.rect(0, 95, W, 1, CR[2]); a.rect(0, 96, W, H - 96, WL[2]);
    a.rect(15, 19, 54, 50, SH); a.rect(85, 23, 28, 24, SH); a.rect(125, 27, 22, 20, SH); a.rect(184, 26, 6, 64, SH);
  });
  P('dusk-view', 'Dusk city view, windows coming on', 'sky', 'skies', F, (a, f) => {
    a.clip = [14, 18, 63, 59]; a.rect(14, 18, 50, 14, hex('#7a6ac0')); a.rect(14, 32, 50, 12, hex('#c87ab8')); a.rect(14, 44, 50, 16, hex('#ffb07a')); cloud(a, 34 - [0, 1, 2, 1][(f / 12 | 0) % 4], 27, 18, hex('#e8a0c8'));
    a.put(20, 22, HLT); a.put(56, 20, HLT); if ((f >> 3) % 3) a.put(44, 23, HLT);
    for (const [x, w, h, k] of [[14, 9, 20, 0], [24, 7, 14, 1], [32, 10, 24, 2], [43, 8, 12, 3], [52, 12, 18, 4]]) { a.rect(x, 60 - h, w, h, hex('#4a3a7a')); a.rect(x, 60 - h, 1, h, hex('#6a5a9a')); for (let j = 3; j < h - 2; j += 4) for (let i = 2; i < w - 2; i += 3) if ((i * 7 + j * 3 + k * 5) % 4 !== 0 && !(((f >> 3) + i + j + k) % 9 === 0)) a.rect(x + i, 60 - h + j, 1, 2, hex('#ffe08a')); }
  });
  P('lounge-window', 'Living room window, cream frame', 'far', 'windows', F, (a) => frame(a, 12, 16, 54, 46, CR, 2));
  P('curtain', 'Mustard curtain', 'far', 'decor', F, (a) => { a.rect(4, 12, 10, 56, MU[1]); for (const x of [4, 8, 11]) a.rect(x, 14, 1, 54, MU[0]); for (const x of [6, 13]) a.rect(x, 14, 1, 54, MU[2]); a.rect(4, 12, 10, 2, MU[2]); a.rect(4, 67, 10, 1, MU[2]); });
  P('curtain-rod', 'Curtain rod', 'far', 'decor', F, (a) => { a.rect(2, 10, 76, 2, WD[2]); a.rect(2, 10, 76, 1, WD[1]); a.rect(0, 9, 3, 4, WD[1]); a.rect(77, 9, 3, 4, WD[1]); });
  P('picture-hills', 'Framed picture, hills at sunrise', 'far', 'decor', F, (a) => { a.rect(82, 20, 28, 24, CR[0]); a.rect(109, 21, 1, 23, CR[2]); a.rect(82, 43, 28, 1, CR[2]); a.rect(85, 23, 22, 18, hex('#ffd0a0')); disc(a, 100, 31, 3, 3, hex('#ff8a6a')); a.clip = [85, 23, 106, 40]; disc(a, 90, 44, 12, 8, GR[1]); disc(a, 104, 46, 10, 8, GR[2]); });
  P('picture-shapes', 'Framed picture, plain shapes', 'far', 'decor', F, (a) => { a.rect(122, 24, 22, 20, WD[1]); a.rect(122, 24, 22, 1, WD[0]); a.rect(143, 25, 1, 19, WD[2]); a.rect(124, 26, 18, 16, CR[0]); a.rect(127, 29, 7, 7, SF[1]); disc(a, 136, 36, 3, 3, MU[1]); a.rect(127, 39, 12, 1, hex('#e8644e')); });
  P('lounge-floor', 'Living room floor, honey boards', 'mid', 'floors', F, (a) => {
    const FL = C('e8b888 cc9868 a47448'); a.rect(0, 96, W, 39, FL[1]); a.rect(0, 96, W, 1, FL[2]); for (const d of [7, 17, 30]) a.rect(0, 96 + d, W, 1, FL[2]);
    for (const [x, d, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8]]) a.rect(x, 96 + d, 1, n, FL[2]);
    a.rect(186, 98, 52, 2, FL[2]);
  });
  P('oval-rug', 'Oval rug, cream with coral bands', 'mid', 'floors', F, (a) => { disc(a, 120, 124, 100, 11, CR[2]); disc(a, 120, 123, 100, 10, CR[1]); disc(a, 120, 123, 90, 8, hex('#f08a6a')); disc(a, 120, 123, 86, 7, CR[1]); disc(a, 120, 123, 60, 4, hex('#f8b8a0')); a.rect(56, 120, 128, 3, hex('#d0a890')); });
  P('bookshelf', 'Bookshelf, full', 'mid', 'furniture', F, (a) => {
    a.rect(188, 22, 48, 76, WD[1]); a.rect(188, 22, 48, 2, WD[0]); a.rect(188, 22, 2, 76, WD[0]); a.rect(234, 24, 2, 74, WD[2]); a.rect(190, 24, 44, 72, hex('#7a4428')); a.rect(188, 96, 48, 2, WD[2]);
    const cols = ['e8644e', 'ffe08a', '3aa0ac', 'fff8ec', '8ae0a0', 'c87ab8', 'f0b840', '6accd0'];
    [40, 58, 76, 94].forEach((y, r) => {
      a.rect(190, y, 44, 2, WD[1]); a.rect(190, y, 44, 1, WD[0]);
      let x = 191, i = r * 3; const end = r === 1 ? 214 : r === 3 ? 222 : 232;
      while (x < end - 2) { const w = 2 + ((i * 7 + r) % 3), h = 10 + ((i * 5 + r * 3) % 5); a.rect(x, y - h, w, h, hex('#' + cols[(i * 3 + r) % 8])); a.rect(x + w - 1, y - h + 1, 1, h - 1, hex('#5a3020')); if (w > 2) a.put(x + 1, y - h + 3, CR[0]); x += w + (i % 4 === 3 ? 2 : 0); i++; }
      if (r === 1) { a.rect(219, y - 5, 8, 5, hex('#e8644e')); a.rect(219, y - 5, 8, 1, hex('#ff9a7a')); disc(a, 223, y - 9, 4, 3, GR[1]); a.rect(220, y - 12, 3, 2, GR[0]); a.rect(225, y - 8, 2, 2, GR[2]); }
      if (r === 3) { a.rect(224, y - 8, 8, 8, CR[1]); a.rect(224, y - 8, 8, 1, CR[0]); a.rect(226, y - 6, 4, 4, SF[1]); }
    });
  });
  P('sleeping-cat', 'Cat asleep, breathing', 'near', 'animals', F, (a, f) => {
    const up = (f >> 4) % 3 === 0 ? 1 : 0, CT = C('ffc890 f0a060 c07038'); soft(a, 200, 15 - up, 18, 7 + up, CT[1]); a.rect(201, 15 - up, 16, 1, CT[0]); a.rect(203, 17, 2, 5, CT[2]); a.rect(208, 16, 2, 6, CT[2]); a.rect(213, 17, 2, 5, CT[2]);
    soft(a, 195, 15, 8, 7, CT[1]); a.rect(195, 13, 2, 2, CT[1]); a.rect(200, 13, 2, 2, CT[1]); a.rect(196, 15, 6, 1, CT[0]); a.rect(197, 18, 2, 1, DK); a.rect(200, 18, 2, 1, DK); a.put(199, 19, hex('#e8644e'));
    const tl = (f >> 3) % 8 === 0; a.rect(216, 20, 6, 2, CT[1]); a.rect(221, tl ? 17 : 19, 2, tl ? 3 : 2, CT[2]);
  });
  P('floor-lamp', 'Floor lamp, glowing', 'mid', 'lights', F, (a, f) => {
    const hot = !(f % 48 === 14 || f % 48 === 15 || f % 48 === 38); a.rect(173, 44, 2, 56, DK); a.rect(173, 44, 1, 56, hex('#6a5a6a')); disc(a, 174, 100, 7, 2, DK); a.rect(168, 99, 12, 1, hex('#6a5a6a'));
    quad(a, 28, 168, 180, 44, 163, 185, hot ? hex('#ffe9a0') : hex('#f0cc78')); quad(a, 29, 178, 180, 44, 181, 185, hex('#e8b050')); a.rect(168, 28, 13, 1, HLT); a.rect(163, 44, 23, 1, hex('#c88a30')); if (hot) a.rect(166, 45, 17, 1, HLT);
  });
  P('sofa-back', 'Sofa back and seat, teal', 'mid', 'furniture', F, (a) => {
    a.rect(66, 120, 4, 4, WD[2]); a.rect(170, 120, 4, 4, WD[2]); soft(a, 60, 70, 120, 40, SF[1]); a.rect(61, 70, 118, 1, SF[0]); a.rect(60, 72, 2, 34, SF[0]); a.rect(176, 72, 4, 36, SF[2]);
    for (const x of [99, 139]) { a.rect(x, 72, 1, 32, SF[2]); a.rect(x + 1, 72, 1, 32, SF[0]); } for (const x of [80, 120, 160]) a.rect(x - 1, 86, 2, 2, SF[2]);
    a.rect(60, 103, 120, 6, SF[0]); a.rect(60, 103, 120, 1, hex('#a8ecec')); a.rect(60, 108, 120, 1, SF[2]); a.rect(120, 104, 1, 4, SF[1]); a.rect(60, 109, 120, 11, SF[1]); a.rect(60, 118, 120, 2, SF[2]); a.rect(120, 109, 1, 9, SF[2]);
  });
  // ---- in front of the person ----
  const sofaArm = (a, x, right) => { soft(a, x, 88, 18, 34, SF[1]); a.rect(x + 1, 88, 16, 1, hex('#a8ecec')); a.rect(x, 89, 18, 5, SF[0]); a.rect(x, 94, 18, 1, SF[2]); a.rect(x, 95, 2, 26, SF[0]); a.rect(x + (right ? 14 : 15), 95, right ? 4 : 3, 26, SF[2]); a.rect(x, 120, 18, 2, SF[2]); a.rect(x + 2, 122, 4, 3, WD[2]); a.rect(x + 12, 122, 4, 3, WD[2]); };
  P('sofa-arm-left', 'Sofa arm, left', 'front', 'furniture', F, (a) => sofaArm(a, 50, 0));
  P('sofa-arm-right', 'Sofa arm, right', 'front', 'furniture', F, (a) => sofaArm(a, 172, 1));
  P('throw-cushion', 'Mustard cushion with a stripe', 'front', 'props', F, (a) => { poly(a, [[146, 88], [164, 90], [162, 107], [143, 105]], MU[1]); a.line(146, 88, 164, 90, MU[0]); a.line(146, 88, 143, 105, MU[0]); a.line(164, 91, 162, 107, MU[2]); a.line(143, 105, 162, 107, MU[2]); a.line(149, 93, 160, 94, CR[0]); a.line(148, 99, 159, 100, CR[0]); a.rim(DK); });
  P('coffee-table', 'Low coffee table with a shelf', 'front', 'furniture', F, (a) => {
    a.rect(40, 116, 160, 5, WD[0]); a.rect(40, 116, 160, 1, HLT); a.rect(40, 121, 160, 2, WD[1]); a.rect(40, 123, 160, 1, WD[2]); a.rect(44, 124, 5, 11, WD[1]); a.rect(191, 124, 5, 11, WD[2]); a.rect(44, 124, 1, 11, WD[0]);
    a.rect(49, 130, 142, 2, WD[1]); a.rect(49, 132, 142, 1, WD[2]); a.rect(49, 124, 142, 1, WD[2]); a.rect(70, 118, 22, 1, WD[1]); a.rect(150, 119, 18, 1, WD[1]);
  });
  P('couch-mug', 'Teal mug, steaming', 'front', 'props', F, (a, f) => { mug(a, 78, 111, SF, hex('#6a4028')); a.rim(DK); steam(a, 80, 108, f, WHITE, 3); });
  P('game-controller', 'Game controller, its light blinking', 'front', 'props', F, (a, f) => {
    soft(a, 120, 112, 20, 6, CR[0]); a.rect(120, 116, 5, 3, CR[1]); a.rect(135, 116, 5, 3, CR[2]); a.rect(121, 117, 18, 1, CR[2]); a.rect(123, 113, 1, 3, DK); a.rect(122, 114, 3, 1, DK);
    a.put(134, 113, hex('#e8644e')); a.put(136, 114, MU[1]); a.put(134, 115, SF[1]); a.rect(128, 114, 2, 2, hex('#8a94a8')); a.put(130, 112, (f >> 3) % 2 ? GR[0] : CR[2]); a.rim(DK);
  });
  P('magazines', 'Two magazines', 'front', 'props', F, (a) => { a.rect(154, 117, 22, 2, hex('#e8644e')); a.rect(154, 118, 22, 1, hex('#a83a3e')); a.rect(156, 115, 20, 2, hex('#6accd0')); a.rect(156, 116, 20, 1, SF[1]); a.rect(159, 115, 8, 1, WHITE); a.rim(DK); });
  P('corner-plant', 'Big leafy plant at the frame edge, swaying', 'front', 'plants', F, (a, f) => {
    const s = [0, 1, 0, -1][(f >> 3) % 4], D = hex('#1e5a4a'); a.clip = [-20, 0, W - 1, H + 20];
    quad(a, 118, 2, 24, 135, 5, 21, hex('#e8644e')); quad(a, 118, 2, 6, 135, 5, 8, hex('#ff9a7a')); quad(a, 118, 20, 24, 135, 18, 21, hex('#a83a3e')); a.rect(1, 116, 25, 3, hex('#ff9a7a')); a.rect(1, 118, 25, 1, hex('#a83a3e'));
    const leaf = (x0, y0, x1, y1, w, c, c2, sw) => { const tx = x1 + s * sw, mx = (x0 + tx) / 2, my = (y0 + y1) / 2, nx = -(y1 - y0), ny = tx - x0, n = Math.hypot(nx, ny) || 1, px = Math.round(nx / n * w), py = Math.round(ny / n * w); poly(a, [[x0, y0], [Math.round(mx + px), Math.round(my + py)], [tx, y1], [Math.round(mx - px), Math.round(my - py)]], c); a.line(x0, y0, tx, y1, c2); };
    leaf(13, 117, -6, 84, 6, GR[2], D, 1); leaf(13, 117, 36, 86, 6, GR[2], D, 1); leaf(13, 117, 8, 66, 7, GR[1], GR[2], 2); leaf(13, 117, 28, 72, 6, GR[1], GR[2], 2); leaf(13, 117, 44, 100, 5, GR[1], GR[2], 1); leaf(13, 117, -8, 100, 5, GR[1], GR[2], 1); leaf(13, 117, 18, 80, 5, GR[0], GR[1], 1);
  });
  P('lamp-glow', 'Warm lamp glow, flickering', 'light', 'lights', F, (a, f) => { const hot = !(f % 48 === 14 || f % 48 === 15 || f % 48 === 38), r = hot ? 24 : 20; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) a.put(174 + x, 40 + y, hex('#ffe08a'), x * x + y * y < 196 ? 0.12 : 0.06); });
  SCENES.push({ id: F, name: 'Living room couch', kind: 'sets', w: W, h: H, spots: [spot('Sitting on the sofa', 'sit', 120, 106)], parts: [
    at('lounge-wall'), at('dusk-view'), at('lounge-window'), at('curtain-rod'), at('curtain'), at('curtain', 60, 0), at('picture-hills'), at('picture-shapes'),
    at('lounge-floor'), at('oval-rug'), at('bookshelf'), at('sleeping-cat'), at('floor-lamp'), at('sofa-back'),
    at('sofa-arm-left'), at('sofa-arm-right'), at('throw-cushion'), at('coffee-table'), at('couch-mug'), at('game-controller'), at('magazines'), at('corner-plant'), at('lamp-glow'),
  ] });
}

export const PIECES = PARTS;
// Where a set entry sits at time t: its position, the time to draw its piece at, and whether it is hidden.
export function placeAt(entry, t) { return { x: entry.x, y: entry.y, t, hidden: false }; }

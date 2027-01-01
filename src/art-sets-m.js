// Green-screen sets, places of work: a factory floor, a workshop, a garage, a science lab and a
// warehouse. Each is built from pieces from the start, for a filmed person to be put INTO: some
// pieces sit behind the person and the `front` ones are drawn over them.
// The shared scale: frame 240 by 135, the floor meets the back wall at y = 96, a standing adult is
// 96 tall with feet at y = 126, and a counter or bench top the person stands at is at y = 82.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists each set back to front,
// with `spots` saying where a person goes. A scene entry may carry
//   path: { every, step, wrap, min }   the piece jumps `step` pixels every `every` frames and wraps
//   t0                                 seconds added to the time the piece is drawn at
import { Art, hex, hash, ART_FPS, T, HLT, STEEL } from './art-kit.js';

const W = 240, H = 135;
const WHITE = hex('#ffffff'), INKD = hex('#1a1626'), RUB = T('#4a4e60', '#2c2e3e', '#1a1a28');
const mod = (v, n) => ((v % n) + n) % n;

// A canvas that takes scene coordinates: the piece's box is cut out of the frame.
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; }
  put(x, y, c, a = 1) { super.put(Math.round(x) - this.ox, Math.round(y) - this.oy, c, a); }
  // a dark line round everything drawn so far
  ol(c) {
    const e = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) e.push([x, y]);
    for (const [x, y] of e) super.put(x, y, c);
  }
  // clear pixels, in scene coordinates
  cut(...pts) { for (const [x, y] of pts) { const lx = x - this.ox, ly = y - this.oy; if (lx >= 0 && ly >= 0 && lx < this.w && ly < this.h) this.px.fill(0, (ly * this.w + lx) * 4, (ly * this.w + lx) * 4 + 4); } }
}

// ---------- small shapes ----------
const disc = (a, cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, c); };
// a ball or wheel in three flat bands
const ball = (a, cx, cy, r, [l, m, d]) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, x + y < -r * 0.75 ? l : x + y > r * 0.7 ? d : m); };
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
// a box lit from the upper left: light top edge, dark right side and underside
const bx = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// an upright tube or post: light left edge, dark right edge
const post = (a, x, y, w, h, [l, m, d]) => { a.rect(x, y, w, h, m); a.rect(x, y, 1, h, l); a.rect(x + w - 1, y, 1, h, d); };
// a level tube or rail: light along the top, dark along the bottom
const rail = (a, x, y, w, h, [l, m, d]) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x, y + h - 1, w, 1, d); };
// a thick arm between two joints
function limb(a, x0, y0, x1, y1, r, [l, m, d]) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1, at = (i) => [Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)];
  for (let i = 0; i <= n; i++) { const [x, y] = at(i); disc(a, x + 1, y + 1, r, d); }
  for (let i = 0; i <= n; i++) { const [x, y] = at(i); disc(a, x, y, r, m); }
  for (let i = 0; i <= n; i++) { const [x, y] = at(i); a.put(x - 1, y - 1, l); }
}
// a cardboard box with a strip of tape
function carton(a, x, y, w, h, [l, m, d], tape) { bx(a, x, y, w, h, [l, m, d], 3, 1); a.rect(x + (w >> 1) - 1, y, 3, h - 1, tape); a.rect(x + (w >> 1) - 1, y, 3, 1, HLT); a.rect(x + 2, y + h - 4, 3, 2, d); }
// a wheel seen from the side
function wheel(a, cx, cy, r, hub) { disc(a, cx, cy, r, RUB[1]); for (let k = -r + 1; k < 0; k++) a.put(cx + k, cy - r - k - 1 + (r > 5 ? 1 : 0), RUB[0]); disc(a, cx, cy, Math.max(1, r >> 1), hub[1]); a.put(cx - 1, cy - 1, hub[0]); a.put(cx, cy, hub[2]); }
// a castor under a trolley
const castor = (a, x, y, c) => { a.rect(x, y, 3, 2, c); disc(a, x + 1, y + 4, 2, RUB[1]); a.put(x + 1, y + 4, STEEL[1]); };

// ---------- the list ----------
// Each piece's box in its set: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'carton': [0, 0, 14, 11], 'carton-wide': [0, 0, 22, 13], 'carton-tall': [0, 0, 15, 18], 'tote-blue': [0, 0, 16, 10], 'factory-wall': [0, 0, 240, 135], 'high-window': [19, 10, 46, 20], 'pipe-run': [0, 27, 240, 63], 'steam-leak': [70, 12, 6, 21], 'warning-light': [194, 47, 14, 15], 'factory-floor': [0, 96, 240, 39], 'parts-tray': [7, 52, 22, 20], 'conveyor': [0, 70, 240, 31], 'robot-arm': [12, 22, 50, 48], 'control-desk': [61, 81, 118, 55], 'push-buttons': [89, 73, 28, 10], 'lever': [133, 62, 16, 21], 'clipboard': [151, 66, 17, 18], 'hard-hat': [66, 71, 19, 12], 'safety-rail': [189, 83, 52, 53], 'workshop-wall': [0, 0, 240, 135], 'pegboard': [8, 12, 82, 48], 'peg-hammer': [15, 18, 15, 25], 'peg-spanner': [36, 17, 7, 30], 'peg-saw': [48, 18, 37, 13], 'peg-level': [50, 42, 32, 7], 'peg-tape': [20, 46, 9, 9], 'hanging-bulb': [91, 0, 19, 30], 'wall-clock': [133, 7, 19, 19], 'wall-shelf': [160, 30, 72, 8], 'paint-tin-red': [0, 0, 10, 12], 'paint-tin-blue': [0, 0, 10, 12], 'paint-tin-yellow': [0, 0, 10, 12], 'paint-tin-green': [0, 0, 10, 12], 'workshop-floor': [0, 96, 240, 39], 'sawhorse': [10, 72, 60, 28], 'back-cabinet': [154, 70, 84, 29], 'bench-vice': [163, 60, 27, 11], 'desk-fan': [208, 48, 17, 22], 'workbench': [33, 81, 174, 55], 'hammer': [59, 72, 26, 11], 'screwdriver': [91, 78, 22, 5], 'wooden-box': [131, 63, 37, 21], 'pencil-mug': [174, 68, 12, 15], 'garage-wall': [0, 0, 240, 135], 'roller-door': [28, 16, 84, 80], 'tube-light': [38, 2, 64, 9], 'tyre-flat': [3, 92, 24, 8], 'oil-drum': [99, 73, 18, 27], 'car-lift': [116, 28, 120, 73], 'plain-car': [127, 36, 98, 40], 'drip-pan': [196, 80, 18, 21], 'tool-chest': [134, 58, 36, 44], 'garage-floor': [0, 96, 240, 39], 'tool-trolley': [157, 75, 65, 60], 'wrench': [165, 77, 23, 6], 'oily-rag': [193, 79, 15, 17], 'leaning-tyre': [-14, 90, 45, 45], 'lab-wall': [0, 0, 240, 135], 'fume-cupboard': [4, 0, 54, 99], 'whiteboard': [62, 14, 50, 36], 'lab-shelf': [156, 28, 78, 9], 'flask-round': [1, 0, 9, 13], 'flask-cone': [1, 0, 10, 13], 'bottle-amber': [0, 0, 8, 14], 'jar-green': [0, 0, 9, 11], 'lab-machine': [198, 58, 42, 41], 'lab-floor': [-40, 96, 320, 40], 'lab-bench': [53, 81, 144, 55], 'boiling-flask': [62, 41, 22, 42], 'fizzing-flask': [85, 65, 19, 19], 'notebook': [109, 76, 20, 7], 'tube-rack': [140, 65, 31, 18], 'microscope': [179, 44, 25, 39], 'yard-view': [62, 30, 64, 66], 'warehouse-wall': [0, 0, 243, 135], 'loading-door': [56, 20, 84, 82], 'dome-lamp': [21, 0, 19, 26], 'pallet-rack': [151, 6, 89, 95], 'forklift': [4, 32, 63, 70], 'warehouse-floor': [0, 96, 243, 39], 'dust-motes': [69, 47, 53, 52], 'pallet-stack': [-1, 79, 56, 55], 'hand-truck': [191, 61, 42, 74], 'packing-table': [89, 81, 102, 55], 'parcel': [145, 67, 26, 16], 'tape-gun': [107, 70, 17, 13], 'marker-pen': [127, 79, 14, 4] };
const LOOSE = [-40, -40, 320, 215];

export const PARTS = [];
function P(id, name, layer, group, from, fn, ink) {
  const [x, y, w, h] = BOX[id] || LOOSE;
  PARTS.push({ id: 'pm-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); if (ink) a.ol(ink); return a.px; } });
}
// a scene entry: the piece where it was drawn, or moved by (dx, dy)
const at = (id, dx = 0, dy = 0, more) => { const b = BOX[id] || LOOSE; return { part: 'pm-' + id, x: b[0] + dx, y: b[1] + dy, ...more }; };

export const SCENES = [];
const spot = (name, pose, x, feet = 126, height = 96) => ({ name, pose, x, feet, height, behind: 'front' });

// the plain cartons, shared by the factory belt and the warehouse shelves
const BXC = T('#f4d29c', '#d8aa70', '#a87e4c'), TAPE = hex('#f0e2bc');
P('carton', 'Cardboard carton', 'near', 'props', 'st-factory', (a) => carton(a, 0, 0, 14, 11, BXC, TAPE));
P('carton-wide', 'Cardboard carton, wide', 'near', 'props', 'st-warehouse', (a) => { carton(a, 0, 0, 22, 13, BXC, TAPE); a.rect(15, 3, 4, 3, WHITE); a.rect(15, 5, 4, 1, hex('#c8ccd4')); });
P('carton-tall', 'Cardboard carton, tall', 'near', 'props', 'st-warehouse', (a) => { carton(a, 0, 0, 15, 18, T('#eac48c', '#cc9c62', '#9c7242'), TAPE); for (const x of [3, 9]) { a.put(x, 4, hex('#9c7242')); a.rect(x - 1, 5, 3, 1, hex('#9c7242')); a.rect(x, 6, 1, 3, hex('#9c7242')); } a.rect(2, 10, 9, 1, hex('#9c7242')); });
P('tote-blue', 'Blue storage tote', 'near', 'props', 'st-warehouse', (a) => { const B = T('#8ac4f4', '#4a8ad0', '#2c5c9c'); bx(a, 1, 2, 14, 8, B, 2, 1); a.rect(0, 0, 16, 2, B[0]); a.rect(0, 1, 16, 1, B[1]); a.rect(6, 4, 4, 2, B[2]); });

// ================= factory floor =================
{
  const F = 'st-factory', WL = T('#a3b4c6', '#8a9cb0', '#6c8098'), FLR = T('#b0b6c0', '#959caa', '#767e90'), YL = T('#ffe27a', '#f2b62e', '#b87a14');
  const DS = T('#7488a8', '#56688a', '#3a4866'), RB = T('#ffbe62', '#f0842c', '#b0501c'), PIPE = T('#a4e0cc', '#62b09c', '#3c7e78'), GRN = T('#a8f0a0', '#58c868', '#2e8a4a');
  P('factory-wall', 'Factory wall, steel panels', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 5, WL[2]); a.rect(0, 5, W, 1, DS[2]);
    for (let x = 0; x < W; x += 48) { a.rect(x, 6, 1, 84, WL[2]); a.rect(x + 1, 6, 1, 84, WL[0]); for (const y of [10, 50, 86]) { a.put(x + 4, y, WL[2]); a.put(x + 44, y, WL[2]); } }
    a.rect(0, 39, W, 2, WL[2]); a.rect(0, 46, W, 1, WL[2]);   // the shadow of the pipes
    a.rect(0, 90, W, 6, WL[2]); a.rect(0, 90, W, 1, WL[0]);
  });
  P('high-window', 'High factory window', 'far', 'windows', F, (a) => {
    const x = 20, y = 10; a.rect(x, y, 44, 18, DS[2]); a.rect(x, y, 44, 1, DS[1]); a.rect(x + 2, y + 2, 40, 14, hex('#bfe4fa')); a.rect(x + 2, y + 10, 40, 6, hex('#dff2fc'));
    a.line(x + 8, y + 15, x + 20, y + 3, WHITE); a.line(x + 11, y + 15, x + 23, y + 3, WHITE); a.line(x + 30, y + 15, x + 40, y + 5, WHITE);
    a.rect(x + 15, y + 2, 1, 14, DS[2]); a.rect(x + 29, y + 2, 1, 14, DS[2]); a.rect(x - 1, y + 18, 46, 2, DS[1]); a.rect(x - 1, y + 18, 46, 1, DS[0]);
  });
  P('pipe-run', 'Pipe run with a valve', 'far', 'structures', F, (a) => {
    rail(a, 0, 33, W, 5, PIPE); for (let x = 22; x < W; x += 48) { a.rect(x, 32, 3, 7, PIPE[2]); a.rect(x, 32, 3, 1, PIPE[1]); }
    rail(a, 0, 42, W, 3, T('#ffc890', '#e08a4c', '#a85a30'));
    post(a, 224, 38, 5, 52, PIPE); a.rect(223, 60, 7, 3, PIPE[2]);
    a.rect(150, 30, 4, 3, STEEL[2]); a.rect(145, 27, 14, 3, hex('#e8484e')); a.rect(145, 27, 14, 1, hex('#ff9a8a')); a.rect(145, 29, 14, 1, hex('#a02a36')); a.rect(148, 28, 2, 1, INKD); a.rect(154, 28, 2, 1, INKD);
  });
  P('steam-leak', 'Steam leak, puffing', 'far', 'weather', F, (a, f) => {
    const k = (f >> 2) % 6, x = 72, y = 31, C1 = WHITE, C2 = hex('#d8e6f0');
    if (k < 5) { a.rect(x, y - 1 - k, 2, 2, C1); }
    if (k > 0 && k < 5) { a.rect(x - 2 + (k % 2) * 3, y - 4 - k * 2, 3, 2, C2); a.put(x + 2 - (k % 2) * 4, y - 6 - k * 2, C1); }
    if (k > 2) { a.rect(x - 1 + (k % 2), y - 14 - k, 2, 1, C2); }
    a.rect(x - 1, y + 1, 4, 1, PIPE[2]);
  });
  P('warning-light', 'Warning light, flashing', 'far', 'lights', F, (a, f) => {
    const k = (f >> 2) % 4, x = 198, y = 52, on = k === 0, half = k === 1 || k === 3;
    a.rect(x - 3, y + 7, 12, 3, DS[2]); a.rect(x - 3, y + 7, 12, 1, DS[1]); a.rect(x - 1, y + 5, 8, 2, STEEL[2]);
    const c = on ? hex('#ffd24a') : half ? hex('#ff8a2a') : hex('#b0501c'); a.rect(x, y - 1, 6, 6, c); a.rect(x + 1, y - 2, 4, 1, c); a.rect(x + 4, y, 2, 5, on ? hex('#ff8a2a') : hex('#8a3a1c')); a.put(x + 1, y, on ? WHITE : hex('#ffb45a'));
    if (on) for (const [dx, dy] of [[-3, -2], [8, -2], [-4, 2], [9, 2], [2, -5], [3, -5]]) a.put(x + dx, y + dy, hex('#ffd24a'));
    if (half) { a.put(x - 2, y + 1, hex('#ff8a2a')); a.put(x + 7, y + 1, hex('#ff8a2a')); }
  });
  P('factory-floor', 'Factory floor, concrete with a safety line', 'mid', 'floors', F, (a) => {
    a.rect(0, 96, W, 39, FLR[1]); a.rect(0, 96, W, 1, FLR[2]); a.rect(0, 97, W, 5, FLR[2]);   // the shadow under the belt
    for (let x = 0; x < W; x += 12) { a.rect(x, 106, 8, 2, YL[1]); a.rect(x, 106, 8, 1, YL[0]); }
    a.rect(0, 116, W, 1, FLR[2]); a.rect(70, 116, 1, 19, FLR[2]); a.rect(186, 108, 1, 8, FLR[2]); a.rect(30, 124, 6, 1, FLR[0]); a.rect(206, 128, 8, 1, FLR[0]);
  });
  P('parts-tray', 'Parts tray on a stand', 'mid', 'props', F, (a) => {
    post(a, 16, 60, 4, 12, DS); bx(a, 7, 55, 22, 6, DS, 2, 1);
    for (const x of [10, 15, 21]) { a.rect(x, 52, 4, 3, GRN[1]); a.rect(x, 52, 4, 1, GRN[0]); a.put(x + 3, 54, GRN[2]); }
  });
  P('conveyor', 'Conveyor belt, running', 'mid', 'structures', F, (a, f) => {
    const sh = ((f / 6 | 0) * 4) % 12;
    a.rect(0, 70, W, 4, RUB[1]); a.rect(0, 70, W, 1, RUB[0]); for (let x = sh; x < W - 1; x += 12) a.rect(x, 71, 2, 3, RUB[0]);
    rail(a, 0, 74, W, 6, STEEL); for (let x = 6; x < W; x += 12) { a.rect(x, 76, 2, 2, STEEL[2]); a.put(x + ((f / 6 | 0) % 2), 76, STEEL[0]); }
    a.rect(0, 80, W, 2, DS[2]);
    for (const x of [16, 76, 160, 220]) { post(a, x, 82, 4, 17, DS); a.rect(x - 3, 99, 10, 2, DS[2]); a.rect(x - 3, 99, 10, 1, DS[1]); }
    a.rect(20, 90, 56, 2, DS[1]); a.rect(164, 90, 56, 2, DS[1]); a.rect(20, 91, 56, 1, DS[2]); a.rect(164, 91, 56, 1, DS[2]);
    // a motor box with a small lamp
    bx(a, 100, 82, 22, 12, YL, 3, 1); for (let k = 0; k < 4; k++) a.line(103 + k * 4, 92, 107 + k * 4, 88, INKD); a.rect(104, 84, 3, 2, (f >> 3) % 2 ? GRN[0] : GRN[2]);
  });
  // the arm picks a part from the tray, swings over and sets it down on the belt, every 108 frames
  const POSE = { A: [40, 32, 54, 24], Bu: [46, 33, 58, 44], Bd: [50, 35, 58, 51], Cu: [32, 34, 16, 38], Cd: [30, 36, 17, 47] };
  const CYCLE = ['Cd', 'Cd', 'Cu', 'Cu', 'A', 'A', 'Bu', 'Bu', 'Bd', 'Bu', 'Bu', 'A', 'A', 'A', 'A', 'Cu', 'Cu', 'Cu'];
  P('robot-arm', 'Robot arm, picking', 'mid', 'structures', F, (a, f) => {
    const s = (f / 6 | 0) % 18, [ex, ey, wx, wy] = POSE[CYCLE[s]], hold = s >= 1 && s <= 7, shut = hold || s === 0;
    bx(a, 33, 58, 15, 12, DS, 3, 1); a.rect(31, 68, 19, 2, DS[2]); a.rect(36, 61, 4, 2, (f >> 2) % 2 ? hex('#ff6a5a') : hex('#8a2a36'));
    // gripper first, so the wrist joint sits over it
    a.rect(wx - 1, wy, 2, 3, STEEL[2]); a.rect(wx - 4, wy + 3, 8, 2, STEEL[1]); a.rect(wx - 4, wy + 3, 8, 1, STEEL[0]);
    const g = shut ? 0 : 1; a.rect(wx - 3 - g, wy + 5, 1, 4, STEEL[1]); a.rect(wx + 2 + g, wy + 5, 1, 4, STEEL[2]);
    if (hold) { a.rect(wx - 2, wy + 5, 4, 3, GRN[1]); a.rect(wx - 2, wy + 5, 4, 1, GRN[0]); a.put(wx + 1, wy + 7, GRN[2]); }
    limb(a, 40, 54, ex, ey, 3, RB); limb(a, ex, ey, wx, wy, 2, RB);
    ball(a, 40, 54, 4, STEEL); a.put(40, 54, INKD); ball(a, ex, ey, 3, STEEL); a.put(ex, ey, INKD); ball(a, wx, wy, 2, STEEL);
  });
  P('control-desk', 'Control desk, steel', 'front', 'furniture', F, (a, f) => {
    a.rect(62, 82, 116, 4, STEEL[1]); a.rect(62, 82, 116, 1, STEEL[0]); a.rect(62, 85, 116, 1, STEEL[2]);
    bx(a, 64, 86, 112, 49, DS, 4, 0); a.rect(64, 86, 112, 2, DS[2]);
    // a panel of lamps that blink in turn
    a.rect(71, 93, 32, 18, DS[2]); a.rect(71, 93, 32, 1, INKD);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const on = hash(c + r * 7, (f / 6 | 0) % 8) > 0.55; a.rect(74 + c * 5, 96 + r * 5, 2, 2, on ? [GRN[0], YL[0], hex('#ff8a7a')][r] : [GRN[2], YL[2], hex('#8a2a36')][r]); }
    // a dial whose needle twitches
    disc(a, 122, 102, 8, STEEL[2]); disc(a, 122, 102, 7, hex('#f4f0e4')); for (const [dx, dy] of [[-5, 0], [-4, -3], [0, -5], [4, -3], [5, 0]]) a.put(122 + dx, 102 + dy, INKD);
    const nd = [[-3, -3], [-1, -4], [2, -4], [-1, -4]][(f >> 3) % 4]; a.line(122, 102, 122 + nd[0], 102 + nd[1], hex('#e8484e')); a.put(122, 102, INKD);
    // vents and a hazard strip
    for (let y = 95; y < 110; y += 3) a.rect(142, y, 26, 1, DS[2]);
    for (let x = 64; x < 164; x += 8) { poly(a, [[x, 128], [x + 4, 128], [x + 8, 124], [x + 4, 124]], YL[1]); } a.rect(64, 123, 108, 1, DS[2]); a.rect(64, 129, 108, 6, DS[2]); a.rect(172, 123, 4, 12, DS[2]);
    a.rect(110, 116, 20, 3, STEEL[1]); a.rect(110, 116, 20, 1, STEEL[0]);
  }, INKD);
  P('push-buttons', 'Push buttons, three', 'front', 'props', F, (a, f) => {
    a.rect(90, 80, 26, 2, DS[2]); a.rect(90, 80, 26, 1, DS[1]);
    const B = [[T('#ff9a8a', '#e8484e', '#a02a36'), 0], [(f >> 3) % 2 ? T('#e0ffd0', '#8af080', '#3aa858') : GRN, 1], [YL, 2]];
    for (const [c, i] of B) { const x = 92 + i * 8; a.rect(x + 1, 78, 4, 2, STEEL[2]); a.rect(x, 75, 6, 3, c[1]); a.rect(x + 1, 74, 4, 1, c[1]); a.rect(x + 1, 75, 2, 1, c[0]); a.rect(x + 4, 76, 2, 2, c[2]); }
  }, INKD);
  P('lever', 'Control lever', 'front', 'props', F, (a, f) => {
    bx(a, 134, 78, 12, 4, DS, 2, 1); a.rect(138, 78, 4, 1, INKD); a.line(140, 78, 144, 67, STEEL[1]); a.line(141, 78, 145, 67, STEEL[2]); ball(a, 145, 65, 2, T('#ff9a8a', '#e8484e', '#a02a36'));
    a.put(135, 79, (f >> 3) % 2 ? YL[0] : YL[2]);
  }, INKD);
  P('clipboard', 'Clipboard, propped up', 'front', 'props', F, (a) => {
    const BR = T('#d8a06a', '#b07a48', '#80542e'); poly(a, [[152, 82], [155, 68], [166, 68], [163, 82]], BR[1]); a.line(163, 82, 166, 68, BR[2]);
    poly(a, [[154, 80], [156, 70], [164, 70], [162, 80]], hex('#fff8ea')); a.rect(158, 67, 5, 2, STEEL[1]); a.rect(158, 67, 5, 1, STEEL[0]);
    a.rect(157, 72, 5, 1, hex('#8a94a8')); a.rect(157, 74, 4, 1, hex('#8a94a8')); a.rect(156, 76, 5, 1, hex('#8a94a8')); a.put(161, 77, hex('#e8484e')); a.put(162, 76, hex('#e8484e'));
  }, INKD);
  P('hard-hat', 'Hard hat, yellow', 'front', 'props', F, (a) => {
    a.rect(69, 75, 12, 5, YL[1]); a.rect(70, 73, 10, 2, YL[1]); a.rect(72, 72, 6, 1, YL[1]); a.rect(71, 73, 4, 1, YL[0]); a.rect(70, 74, 2, 3, YL[0]); a.rect(74, 72, 2, 8, YL[0]); a.rect(79, 75, 2, 5, YL[2]);
    a.rect(67, 80, 17, 2, YL[1]); a.rect(67, 81, 17, 1, YL[2]); a.rect(81, 80, 3, 1, YL[0]);
  }, INKD);
  P('safety-rail', 'Safety rail, yellow', 'front', 'structures', F, (a) => {
    for (const x of [194, 234]) { post(a, x, 86, 4, 49, YL); a.rect(x - 1, 132, 6, 3, YL[2]); }
    rail(a, 190, 84, 50, 4, YL); rail(a, 198, 106, 36, 3, YL); a.rect(198, 126, 36, 6, YL[2]); a.rect(198, 126, 36, 1, YL[1]); for (let x = 200; x < 232; x += 8) poly(a, [[x, 131], [x + 3, 131], [x + 7, 127], [x + 4, 127]], INKD);
  }, INKD);
  const belt = (x0) => at('carton', x0, 61, { path: { every: 6, step: 4, wrap: 288, min: -24 } });
  SCENES.push({ id: F, name: 'Factory floor', kind: 'sets', w: W, h: H,
    spots: [spot('At the control desk', 'stand', 120)],
    parts: [
      at('factory-wall'), at('high-window'), at('high-window', 78, 0), at('high-window', 156, 0), at('pipe-run'), at('steam-leak'), at('warning-light'),
      at('factory-floor'), at('parts-tray'), at('robot-arm'), at('conveyor'), belt(19), belt(91), belt(163), belt(235),
      at('control-desk'), at('hard-hat'), at('push-buttons'), at('lever'), at('clipboard'), at('safety-rail'), at('safety-rail', -190, 0),
    ] });
}

// ================= workshop =================
{
  const F = 'st-workshop', WL = T('#f0e2c6', '#e0ceac', '#bca888'), DADO = T('#8cb0a2', '#6e9486', '#52766c'), FLR = T('#c49a6c', '#a87c50', '#80593a'), WD = T('#f0c488', '#d29c5c', '#a0703c'), WD2 = T('#c89060', '#a06c40', '#744a2a');
  const RED = T('#ff9a8a', '#e8484e', '#a02a36'), BLU = T('#8ac4f4', '#4a8ad0', '#2c5c9c'), SH = hex('#c8b490');
  P('workshop-wall', 'Workshop wall, plaster over green boards', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 4, WL[2]);
    a.rect(11, 15, 82, 48, SH); a.rect(163, 33, 72, 3, SH); a.rect(163, 55, 72, 3, SH); disc(a, 144, 18, 9, SH);   // shadows of the board, shelves and clock
    a.rect(0, 64, W, 32, DADO[1]); a.rect(0, 64, W, 2, WL[0]); a.rect(0, 66, W, 1, DADO[2]); for (let x = 14; x < W; x += 20) a.rect(x, 67, 1, 26, DADO[2]);
    a.rect(0, 93, W, 3, DADO[2]); a.rect(0, 93, W, 1, DADO[0]);
  });
  P('pegboard', 'Pegboard', 'far', 'decor', F, (a) => {
    a.rect(8, 12, 82, 48, WD2[1]); a.rect(8, 12, 82, 1, WD2[0]); a.rect(10, 14, 78, 44, hex('#f4e6c4')); a.rect(10, 14, 78, 1, WHITE); a.rect(86, 15, 2, 43, hex('#d8c6a0'));
    for (let y = 18; y < 56; y += 5) for (let x = 14; x < 86; x += 5) a.put(x, y, hex('#b8a47c'));
  });
  P('peg-hammer', 'Hammer on a peg', 'far', 'props', F, (a) => { a.rect(17, 18, 13, 5, STEEL[1]); a.rect(17, 18, 13, 1, STEEL[0]); a.rect(27, 19, 3, 4, STEEL[2]); a.rect(15, 19, 2, 3, STEEL[2]); post(a, 22, 23, 3, 20, WD); a.rect(22, 38, 3, 5, WD2[1]); });
  P('peg-spanner', 'Spanner on a peg', 'far', 'props', F, (a) => { post(a, 38, 20, 3, 24, STEEL); for (const y of [17, 43]) { a.rect(36, y, 7, 4, STEEL[1]); a.rect(36, y, 1, 4, STEEL[0]); a.rect(42, y, 1, 4, STEEL[2]); } a.cut([38, 17], [39, 17], [40, 17], [38, 18], [39, 18], [40, 18], [38, 46], [39, 46], [40, 46], [38, 45], [39, 45], [40, 45]); });
  P('peg-saw', 'Hand saw on a peg', 'far', 'props', F, (a) => {
    poly(a, [[56, 19], [84, 19], [84, 23], [56, 30]], STEEL[0]); a.line(56, 30, 84, 23, STEEL[2]); for (let x = 58; x < 84; x += 3) a.put(x, 30 - Math.round((x - 56) / 4) + 1, STEEL[2]);
    bx(a, 48, 18, 10, 13, RED, 2, 1); a.rect(51, 21, 4, 7, hex('#f4e6c4')); a.put(56, 20, HLT); a.put(56, 28, HLT);
  });
  P('peg-level', 'Spirit level on a peg', 'far', 'props', F, (a, f) => { const Y = T('#ffe27a', '#f2b62e', '#b87a14'); bx(a, 50, 42, 32, 7, Y, 2, 1); a.rect(61, 44, 10, 3, hex('#c8f0d0')); a.rect(65 + [0, 1, 0, -1][(f >> 4) % 4], 44, 3, 3, hex('#8ae07a')); a.rect(54, 44, 3, 3, Y[2]); a.rect(75, 44, 3, 3, Y[2]); });
  P('peg-tape', 'Roll of tape on a peg', 'far', 'props', F, (a) => { ball(a, 24, 50, 4, BLU); disc(a, 24, 50, 1, hex('#f4e6c4')); });
  P('hanging-bulb', 'Hanging bulb, swaying', 'far', 'lights', F, (a, f) => {
    const sw = [-3, -1, 0, 1, 3, 1, 0, -1][(f / 5 | 0) % 8], x = 100; a.line(x, 0, x + sw, 16, INKD); a.rect(x + sw - 1, 16, 3, 3, hex('#5a4a3a'));
    disc(a, x + sw, 22, 3, HLT); a.put(x + sw - 1, 21, WHITE); a.put(x + sw, 26, hex('#ffd07a'));
    if ((f / 5 | 0) % 2 === 0) for (const [dx, dy] of [[-6, 22], [6, 22], [-5, 27], [5, 27], [0, 29]]) a.put(x + sw + dx, dy, hex('#ffe9a0'));
  });
  P('wall-clock', 'Wall clock, ticking', 'far', 'decor', F, (a, f) => {
    disc(a, 142, 16, 9, RED[1]); disc(a, 142, 16, 7, hex('#fff8ea')); for (const [dx, dy] of [[0, -6], [6, 0], [0, 6], [-6, 0]]) a.put(142 + dx, 16 + dy, INKD);
    a.line(142, 16, 145, 13, INKD); a.line(142, 16, 142, 11, INKD); const s = (f / 12 | 0) % 12, th = s / 12 * 6.283; a.line(142, 16, 142 + Math.round(Math.sin(th) * 5), 16 - Math.round(Math.cos(th) * 5), RED[1]); a.put(142, 16, INKD); a.put(137, 10, RED[0]); a.put(138, 9, RED[0]);
  });
  P('wall-shelf', 'Wooden wall shelf', 'far', 'furniture', F, (a) => { rail(a, 160, 30, 72, 3, WD); for (const x of [166, 224]) { a.rect(x, 33, 2, 5, WD[2]); a.put(x - 1, 33, WD[2]); a.put(x + 2, 33, WD[2]); } });
  const tin = (id, name, c, drip) => P(id, name, 'far', 'props', F, (a) => {
    bx(a, 0, 2, 10, 10, c, 2, 1); a.rect(0, 2, 2, 10, c[0]); a.rect(0, 0, 10, 2, STEEL[1]); a.rect(0, 0, 10, 1, STEEL[0]); a.rect(8, 1, 2, 1, STEEL[2]); a.rect(2, 5, 6, 4, hex('#fff8ea')); a.rect(3, 6, 4, 1, c[1]); a.rect(3, 8, 3, 1, c[2]);
    if (drip) { a.rect(1, 1, 3, 1, c[1]); a.rect(2, 2, 1, 4, c[1]); a.rect(6, 1, 2, 2, c[1]); }
  });
  tin('paint-tin-red', 'Paint tin, red', RED, 1); tin('paint-tin-blue', 'Paint tin, blue', BLU); tin('paint-tin-yellow', 'Paint tin, yellow', T('#ffe27a', '#f2b62e', '#b87a14'), 1); tin('paint-tin-green', 'Paint tin, green', T('#a8f0a0', '#58c868', '#2e8a4a'));
  P('workshop-floor', 'Workshop floor, boards', 'mid', 'floors', F, (a) => {
    a.rect(0, 96, W, 39, FLR[1]); a.rect(0, 96, W, 1, FLR[2]); a.rect(150, 97, 90, 4, FLR[2]); a.rect(10, 97, 56, 3, FLR[2]);
    for (const y of [104, 114, 126]) a.rect(0, y, W, 1, FLR[2]); for (const [x, y, h] of [[40, 105, 9], [130, 97, 7], [96, 115, 11], [200, 105, 9], [170, 127, 8], [22, 127, 8]]) a.rect(x, y, 1, h, FLR[2]);
    a.rect(60, 109, 10, 1, FLR[0]); a.rect(150, 120, 12, 1, FLR[0]);
  });
  P('sawhorse', 'Sawhorse with a plank', 'mid', 'furniture', F, (a) => {
    a.line(20, 80, 14, 99, WD2[1]); a.line(21, 80, 15, 99, WD2[2]); a.line(24, 80, 30, 99, WD2[1]); a.line(25, 80, 31, 99, WD2[2]); a.line(52, 80, 46, 99, WD2[1]); a.line(53, 80, 47, 99, WD2[2]); a.line(56, 80, 62, 99, WD2[1]); a.line(57, 80, 63, 99, WD2[2]);
    rail(a, 16, 77, 46, 4, WD2); rail(a, 10, 72, 60, 5, WD); a.rect(30, 74, 8, 1, WD[2]); a.rect(52, 73, 5, 1, WD[2]);
  });
  P('back-cabinet', 'Low cabinet, slate blue', 'mid', 'furniture', F, (a) => {
    a.rect(154, 70, 84, 3, WD[1]); a.rect(154, 70, 84, 1, WD[0]); a.rect(154, 72, 84, 1, WD[2]); const CB = T('#8ea4bc', '#6c84a0', '#4c627e'); bx(a, 156, 73, 80, 26, CB, 3, 2);
    for (const x of [160, 186, 212]) { a.rect(x, 77, 22, 18, CB[0]); a.rect(x, 77, 22, 1, hex('#b4c6d8')); a.rect(x + 20, 78, 2, 17, CB[1]); a.rect(x + 9, 80, 4, 2, STEEL[1]); }
  });
  P('bench-vice', 'Bench vice, blue', 'near', 'props', F, (a) => {
    bx(a, 166, 62, 8, 8, BLU, 2, 1); bx(a, 177, 62, 6, 8, BLU, 2, 1); a.rect(166, 60, 8, 2, STEEL[1]); a.rect(177, 60, 6, 2, STEEL[1]); a.rect(166, 60, 8, 1, STEEL[0]); a.rect(174, 65, 3, 2, STEEL[2]);
    a.rect(183, 65, 6, 2, STEEL[1]); a.rect(189, 61, 1, 10, STEEL[2]); a.put(189, 60, STEEL[0]); a.rect(163, 68, 24, 2, BLU[2]);
  });
  P('desk-fan', 'Desk fan, turning', 'near', 'props', F, (a, f) => {
    const cx = 216, cy = 56, k = (f >> 1) % 3; a.rect(cx - 1, 64, 2, 4, STEEL[2]); a.rect(cx - 5, 68, 10, 2, STEEL[1]); a.rect(cx - 5, 68, 10, 1, STEEL[0]);
    disc(a, cx, cy, 8, STEEL[2]); disc(a, cx, cy, 7, hex('#e8f0f4'));
    for (let b = 0; b < 3; b++) { const th = (k / 3 + b) * 2.094; for (let r = 2; r <= 6; r++) { a.put(cx + Math.round(Math.cos(th) * r), cy + Math.round(Math.sin(th) * r), BLU[1]); a.put(cx + Math.round(Math.cos(th + 0.3) * r), cy + Math.round(Math.sin(th + 0.3) * r), BLU[0]); } }
    a.rect(cx - 1, cy - 1, 2, 2, STEEL[2]);
  });
  P('workbench', 'Workbench, heavy wood', 'front', 'furniture', F, (a) => {
    a.rect(34, 82, 172, 5, WD[1]); a.rect(34, 82, 172, 2, WD[0]); a.rect(34, 86, 172, 1, WD[2]); for (const x of [70, 118, 166]) a.rect(x, 82, 1, 2, WD[1]);
    for (const x of [40, 190]) { a.rect(x, 87, 10, 48, WD2[1]); a.rect(x, 87, 2, 48, WD2[0]); a.rect(x + 7, 87, 3, 48, WD2[2]); }
    a.rect(50, 87, 140, 9, WD2[1]); a.rect(50, 87, 140, 2, WD2[2]); a.rect(50, 95, 140, 1, WD2[2]);
    a.rect(146, 89, 36, 6, WD[1]); a.rect(146, 89, 36, 1, WD[0]); a.rect(161, 91, 6, 2, STEEL[1]); a.rect(161, 91, 6, 1, STEEL[0]);
    rail(a, 50, 118, 140, 4, WD2); a.rect(50, 122, 140, 1, INKD);
    // a toolbox on the lower shelf
    bx(a, 64, 106, 30, 12, RED, 3, 1); a.rect(64, 110, 30, 1, RED[2]); a.rect(76, 111, 6, 3, STEEL[1]); a.rect(72, 103, 14, 1, STEEL[1]); a.rect(72, 104, 1, 2, STEEL[2]); a.rect(85, 104, 1, 2, STEEL[2]);
  }, INKD);
  P('hammer', 'Claw hammer, lying', 'front', 'props', F, (a) => { rail(a, 60, 78, 20, 3, WD); a.rect(60, 78, 6, 3, WD2[1]); a.rect(79, 74, 5, 8, STEEL[1]); a.rect(79, 74, 5, 1, STEEL[0]); a.rect(83, 75, 1, 7, STEEL[2]); a.rect(78, 73, 3, 2, STEEL[2]); }, INKD);
  P('screwdriver', 'Screwdriver, red handle', 'front', 'props', F, (a) => { rail(a, 92, 79, 9, 3, RED); a.rect(92, 79, 1, 3, RED[2]); a.rect(101, 80, 9, 1, STEEL[1]); a.rect(110, 80, 2, 1, STEEL[2]); a.rect(96, 79, 1, 3, RED[2]); }, INKD);
  P('wooden-box', 'Half-built wooden box', 'front', 'props', F, (a) => {
    a.rect(134, 68, 26, 14, WD2[2]);   // the dark inside
    bx(a, 132, 72, 28, 10, WD, 2, 1); a.rect(132, 76, 28, 1, WD[2]); post(a, 132, 66, 3, 16, WD); post(a, 157, 66, 3, 16, WD);
    for (const [x, y] of [[133, 74], [133, 79], [158, 74], [158, 79]]) a.put(x, y, INKD);
    a.cut([135, 66], [136, 66], [137, 66], [138, 66], [139, 66], [140, 66], [141, 66]); a.rect(135, 68, 22, 1, WD2[1]);
    // one slat still loose, leaning on it
    poly(a, [[162, 82], [166, 82], [160, 64], [157, 64]], WD[1]); a.line(157, 64, 162, 82, WD[0]); a.put(159, 68, INKD);
  }, INKD);
  P('pencil-mug', 'Mug of pencils', 'front', 'props', F, (a) => {
    a.rect(176, 72, 1, 4, hex('#f2b62e')); a.put(176, 71, INKD); a.rect(178, 70, 1, 6, RED[1]); a.put(178, 69, hex('#f0c8a0')); a.rect(180, 71, 1, 5, BLU[1]); a.put(180, 70, hex('#f0c8a0')); a.line(181, 75, 183, 70, hex('#58c868'));
    bx(a, 175, 76, 8, 6, T('#ffffff', '#e8e4dc', '#b8b0a4'), 2, 1); a.rect(183, 77, 2, 1, hex('#e8e4dc')); a.rect(184, 78, 1, 2, hex('#e8e4dc')); a.rect(183, 80, 2, 1, hex('#b8b0a4')); a.rect(176, 78, 4, 1, BLU[1]);
  }, INKD);
  SCENES.push({ id: F, name: 'Workshop', kind: 'sets', w: W, h: H,
    spots: [spot('At the workbench', 'stand', 120)],
    parts: [
      at('workshop-wall'), at('pegboard'), at('peg-hammer'), at('peg-spanner'), at('peg-saw'), at('peg-level'), at('peg-tape'), at('hanging-bulb'), at('wall-clock'),
      at('wall-shelf'), at('wall-shelf', 0, 22),
      at('paint-tin-red', 164, 18), at('paint-tin-blue', 177, 18), at('paint-tin-yellow', 196, 18), at('paint-tin-green', 218, 18),
      at('paint-tin-green', 166, 40), at('paint-tin-yellow', 186, 40), at('paint-tin-red', 199, 40), at('paint-tin-blue', 216, 40),
      at('workshop-floor'), at('sawhorse'), at('back-cabinet'), at('bench-vice', 44, 0), at('desk-fan', -158, 2),
      at('workbench'), at('hammer', 14, 0), at('screwdriver', 12, 0), at('wooden-box'), at('pencil-mug'),
    ] });
}

// ================= garage =================
{
  const F = 'st-garage', WL = T('#dde0e6', '#c6cad4', '#a2a8b6'), LOW = T('#9aa4b4', '#7e8a9c', '#626e82'), FLR = T('#a0a4ae', '#838792', '#666a78'), RED = T('#ff8e84', '#e0444a', '#98283a');
  const LIFT = T('#ffd06a', '#f2a22c', '#b46a1a'), CAR = T('#a4ecd8', '#48bea8', '#2a8c86'), GL = T('#e6f8ff', '#a4d8f0', '#629cc8'), DR = T('#8ab4e8', '#4e7ec4', '#30528e');
  P('garage-wall', 'Garage wall, painted block', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 4, WL[2]); for (let y = 12; y < 54; y += 10) for (let x = ((y / 10 | 0) % 2) * 12; x < W; x += 24) { a.rect(x, y, 10, 1, WL[2]); a.rect(x, y - 4, 1, 4, WL[2]); }
    a.rect(0, 54, W, 5, RED[1]); a.rect(0, 54, W, 1, RED[0]); a.rect(0, 58, W, 1, RED[2]); a.rect(0, 59, W, 37, LOW[1]); a.rect(0, 92, W, 4, LOW[2]); a.rect(0, 92, W, 1, LOW[0]);
  });
  P('roller-door', 'Roller door, a hand open', 'far', 'structures', F, (a) => {
    a.rect(28, 16, 84, 80, LOW[2]); a.rect(28, 16, 84, 1, LOW[0]); bx(a, 30, 18, 80, 8, STEEL, 2, 1);
    a.rect(31, 26, 78, 62, hex('#aab2c2')); for (let y = 26; y < 88; y += 6) { a.rect(31, y, 78, 1, hex('#d0d6e2')); a.rect(31, y + 5, 78, 1, hex('#7c869a')); }
    a.rect(31, 86, 78, 2, STEEL[2]); a.rect(64, 82, 12, 2, INKD);
    a.rect(31, 88, 78, 8, hex('#fff6cc')); a.rect(31, 93, 78, 3, hex('#e8e0b4')); a.rect(31, 88, 78, 1, hex('#8a8e98'));   // daylight under it
  });
  P('tube-light', 'Strip light, flickering', 'far', 'lights', F, (a, f) => {
    const k = f % 60, dim = k === 31 || k === 32 || k === 36; a.rect(38, 5, 64, 2, STEEL[2]); a.rect(44, 2, 1, 3, STEEL[2]); a.rect(95, 2, 1, 3, STEEL[2]);
    a.rect(40, 7, 60, 3, dim ? hex('#c8d0e0') : WHITE); a.rect(40, 9, 60, 1, dim ? hex('#a2a8b6') : hex('#d8f0ff')); if (!dim) { a.rect(44, 10, 52, 1, hex('#e6f8ff')); }
  });
  P('tyre-flat', 'Tyre, lying flat', 'mid', 'props', F, (a) => {
    a.rect(3, 92, 24, 8, RUB[1]); a.cut([3, 92], [26, 92], [3, 99], [26, 99]); a.rect(5, 92, 20, 2, RUB[0]); a.rect(9, 93, 12, 1, RUB[2]); for (let x = 5; x < 26; x += 3) a.rect(x, 95, 1, 4, RUB[2]); a.rect(4, 99, 22, 1, RUB[2]);
  });
  P('oil-drum', 'Oil drum, blue', 'mid', 'props', F, (a) => {
    a.rect(100, 76, 16, 24, DR[1]); a.rect(100, 76, 3, 24, DR[0]); a.rect(112, 76, 4, 24, DR[2]); for (const y of [76, 84, 92, 99]) { a.rect(99, y, 18, 1, DR[2]); } a.rect(99, 75, 18, 1, DR[0]);
    a.rect(105, 86, 6, 5, hex('#ffd06a')); a.rect(107, 87, 2, 2, INKD); a.rect(109, 73, 3, 2, STEEL[2]);
  });
  P('car-lift', 'Car lift, four posts', 'mid', 'structures', F, (a, f) => {
    for (const x of [118, 226]) { post(a, x, 30, 8, 70, LIFT); a.rect(x - 2, 99, 12, 2, LIFT[2]); a.rect(x - 1, 28, 10, 2, LIFT[2]); for (let y = 36; y < 96; y += 10) a.rect(x + 3, y, 2, 4, LIFT[2]); }
    rail(a, 126, 74, 100, 5, LIFT); a.rect(126, 79, 100, 1, INKD); for (let x = 132; x < 224; x += 12) a.rect(x, 76, 6, 1, LIFT[2]);
    a.rect(120, 44, 4, 4, (f >> 4) % 2 ? hex('#8af080') : hex('#2e8a4a')); bx(a, 119, 52, 6, 8, STEEL, 1, 1); a.put(121, 55, RED[1]);
  });
  P('plain-car', 'Small car, mint', 'mid', 'vehicles', F, (a, f) => {
    poly(a, [[146, 50], [155, 36], [190, 36], [203, 50]], CAR[1]); a.rect(155, 36, 35, 1, CAR[0]); a.line(146, 50, 155, 36, CAR[0]);
    a.rect(128, 50, 96, 13, CAR[1]); a.rect(128, 50, 96, 1, CAR[0]); a.rect(128, 59, 96, 4, CAR[2]); a.cut([128, 50], [129, 50], [128, 51], [223, 50], [222, 50], [223, 51], [223, 62], [128, 62]);
    poly(a, [[151, 49], [157, 39], [172, 39], [172, 49]], GL[1]); poly(a, [[175, 39], [189, 39], [199, 49], [175, 49]], GL[1]); a.line(153, 48, 158, 40, GL[0]); a.line(177, 48, 183, 40, GL[0]); a.line(179, 48, 185, 40, GL[0]); a.rect(175, 48, 24, 2, GL[2]); a.rect(151, 48, 22, 2, GL[2]);
    a.rect(173, 50, 1, 10, CAR[2]); a.rect(177, 53, 4, 1, CAR[2]); a.rect(150, 53, 4, 1, CAR[2]);
    for (const x of [148, 204]) { disc(a, x, 65, 10, INKD); wheel(a, x, 66, 8, STEEL); }
    a.rect(221, 58, 4, 3, STEEL[1]); a.rect(127, 58, 3, 3, STEEL[1]); a.rect(220, 52, 3, 3, HLT); a.rect(128, 52, 2, 4, RED[1]);
    a.rect(216, 56, 3, 2, (f >> 3) % 2 ? hex('#ffd24a') : hex('#c87a1c'));
  });
  P('drip-pan', 'Drip pan with a falling drop', 'mid', 'props', F, (a, f) => {
    a.rect(196, 98, 18, 3, STEEL[1]); a.rect(196, 98, 18, 1, STEEL[0]); a.rect(198, 98, 14, 1, INKD); a.rect(196, 100, 18, 1, STEEL[2]);
    const k = (f >> 2) % 12; if (k < 5) a.rect(205, 80 + k * 4, 1, 2, INKD); if (k === 5) { a.put(203, 97, INKD); a.put(207, 97, INKD); a.put(205, 96, INKD); }
  });
  P('tool-chest', 'Rolling tool chest with a radio', 'mid', 'furniture', F, (a, f) => {
    bx(a, 134, 80, 36, 15, RED, 3, 1); bx(a, 136, 70, 32, 10, RED, 3, 1); a.rect(134, 80, 36, 1, RED[0]);
    for (const y of [73, 77]) { a.rect(139, y, 24, 1, RED[2]); a.rect(147, y - 1, 8, 1, STEEL[0]); } for (const y of [84, 88, 92]) { a.rect(137, y, 28, 1, RED[2]); a.rect(147, y - 1, 8, 1, STEEL[0]); }
    castor(a, 137, 95, STEEL[2]); castor(a, 164, 95, STEEL[2]);
    // a radio on top, its light blinking
    a.rect(141, 64, 14, 6, INKD); a.rect(142, 65, 6, 4, hex('#4a4e60')); a.rect(150, 66, 3, 1, STEEL[1]); a.rect(153, 58, 1, 6, STEEL[2]); a.put(151, 68, (f >> 3) % 2 ? hex('#8af080') : hex('#2e8a4a'));
  });
  P('garage-floor', 'Garage floor, sealed concrete', 'mid', 'floors', F, (a) => {
    a.rect(0, 96, W, 39, FLR[1]); a.rect(0, 96, W, 1, FLR[2]); a.rect(31, 96, 78, 6, hex('#d8d4b8')); a.rect(31, 102, 78, 1, FLR[0]);   // daylight spilling in under the door
    a.rect(116, 101, 124, 4, FLR[2]); a.rect(0, 101, 38, 2, FLR[2]); a.rect(100, 100, 18, 2, FLR[2]);
    a.rect(0, 112, W, 1, FLR[2]); a.rect(120, 113, 1, 22, FLR[2]); for (const [x, y, w] of [[60, 120, 12], [64, 122, 6], [180, 126, 9]]) a.rect(x, y, w, 1, FLR[2]);
    a.rect(20, 118, 8, 1, FLR[0]); a.rect(150, 116, 10, 1, FLR[0]);
  });
  P('tool-trolley', 'Tool trolley, red', 'front', 'furniture', F, (a) => {
    for (const x of [160, 212]) post(a, x, 80, 3, 50, RED);
    bx(a, 158, 82, 58, 7, RED, 3, 1); a.rect(161, 82, 52, 1, INKD); bx(a, 160, 104, 54, 4, RED, 2, 1); bx(a, 160, 122, 54, 4, RED, 2, 1);
    a.rect(215, 76, 6, 2, STEEL[1]); a.rect(219, 76, 2, 10, STEEL[2]); a.rect(215, 84, 5, 2, STEEL[2]);
    // a can and a box on the shelves
    bx(a, 168, 95, 12, 9, STEEL, 2, 1); a.rect(170, 93, 8, 2, STEEL[2]); bx(a, 186, 98, 18, 6, T('#8ab4e8', '#4e7ec4', '#30528e'), 2, 1); bx(a, 172, 114, 26, 8, T('#6a7288', '#4a5068', '#30344a'), 3, 1); a.rect(182, 116, 6, 2, STEEL[1]);
    castor(a, 160, 127, STEEL[2]); castor(a, 211, 127, STEEL[2]);
  }, INKD);
  P('wrench', 'Wrench', 'front', 'props', F, (a) => { rail(a, 170, 79, 14, 2, STEEL); a.rect(166, 78, 5, 4, STEEL[1]); a.rect(166, 78, 5, 1, STEEL[0]); a.cut([166, 79], [166, 80], [167, 79], [167, 80]); a.rect(183, 78, 4, 4, STEEL[1]); a.rect(186, 79, 1, 3, STEEL[2]); a.put(184, 80, INKD); }, INKD);
  P('oily-rag', 'Oily rag, hanging', 'front', 'props', F, (a) => {
    const RG = T('#fff4e0', '#ecd8b8', '#c0a684'); a.rect(194, 80, 12, 3, RG[1]); a.rect(194, 80, 12, 1, RG[0]); poly(a, [[195, 83], [206, 83], [205, 93], [201, 90], [197, 95]], RG[1]); a.line(205, 84, 204, 92, RG[2]); a.line(199, 84, 199, 90, RG[2]);
    a.rect(196, 85, 3, 2, hex('#5a4a3a')); a.rect(201, 87, 2, 2, hex('#5a4a3a')); a.put(203, 81, hex('#5a4a3a'));
  }, INKD);
  P('leaning-tyre', 'Tyre, standing', 'front', 'props', F, (a) => {
    disc(a, 8, 112, 21, RUB[1]); for (let k = 0; k < 24; k++) { const th = k / 24 * 6.283; a.put(8 + Math.round(Math.cos(th) * 20), 112 + Math.round(Math.sin(th) * 20), RUB[2]); a.put(8 + Math.round(Math.cos(th) * 19), 112 + Math.round(Math.sin(th) * 19), RUB[2]); }
    for (let k = 13; k < 20; k++) { const th = k / 24 * 6.283 - 0.13; a.put(8 + Math.round(Math.cos(th) * 17), 112 + Math.round(Math.sin(th) * 17), RUB[0]); a.put(8 + Math.round(Math.cos(th + 0.1) * 17), 112 + Math.round(Math.sin(th + 0.1) * 17), RUB[0]); }
    disc(a, 8, 112, 12, RUB[2]); ball(a, 8, 112, 10, STEEL); for (let k = 0; k < 5; k++) { const th = k / 5 * 6.283 - 1.57; disc(a, 8 + Math.round(Math.cos(th) * 6), 112 + Math.round(Math.sin(th) * 6), 2, RUB[2]); } disc(a, 8, 112, 2, STEEL[2]); a.put(8, 112, STEEL[0]);
  }, INKD);
  SCENES.push({ id: F, name: 'Garage', kind: 'sets', w: W, h: H,
    spots: [spot('By the car', 'stand', 70), spot('Leaning on the trolley', 'lean', 140)],
    parts: [
      at('garage-wall'), at('roller-door'), at('tube-light'), at('tube-light', 104, 0, { t0: 1.5 }),
      at('garage-floor'), at('tool-chest', -134, 0), at('oil-drum'), at('drip-pan'), at('car-lift'), at('plain-car'), at('tyre-flat', 126, 0), at('tyre-flat', 127, -7), at('tyre-flat', 125, -14),
      at('tool-trolley'), at('wrench'), at('oily-rag'), at('leaning-tyre'),
    ] });
}

// ================= science lab =================
{
  const F = 'st-lab', WL = T('#f6fbfa', '#e6f1ef', '#c2d8d4'), TILE = T('#c4ece6', '#a2d8d2', '#78b6b4'), FLR = T('#d8e0e8', '#bcc8d4', '#98a6b6'), CAB = T('#8adcd2', '#52b2ae', '#30848a'), WHT = T('#ffffff', '#eceff4', '#c0c8d4');
  const GLS = T('#f4fcff', '#cfeaf4', '#9cc8dc'), PNK = T('#ffc0dc', '#f472a8', '#b8407a'), GRN = T('#c0f8a0', '#6cd868', '#369a50'), BLU = T('#a4d8ff', '#52a0e8', '#2e68b4'), AMB = T('#ffe08a', '#f0a83a', '#b06c1c'), SH = hex('#cfe0dc');
  P('lab-wall', 'Lab wall, white over mint tiles', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 4, WL[2]); a.rect(65, 11, 50, 36, SH); a.rect(159, 33, 78, 3, SH); a.rect(159, 57, 78, 3, SH);
    a.rect(0, 66, W, 30, TILE[1]); a.rect(0, 66, W, 1, TILE[0]); for (let x = 8; x < W; x += 16) a.rect(x, 67, 1, 29, TILE[2]); for (const y of [76, 86]) a.rect(0, y, W, 1, TILE[2]); a.rect(0, 93, W, 3, TILE[2]);
  });
  P('fume-cupboard', 'Fume cupboard, vapour rising', 'mid', 'furniture', F, (a, f) => {
    post(a, 24, 0, 14, 22, WHT); a.rect(22, 20, 18, 2, WHT[2]);
    bx(a, 4, 22, 54, 48, WHT, 3, 1); a.rect(9, 27, 43, 36, GLS[1]); a.rect(9, 27, 43, 1, WHT[2]); a.rect(9, 27, 1, 36, WHT[2]); a.rect(9, 44, 43, 2, WHT[1]); a.rect(9, 46, 43, 1, WHT[2]);
    a.line(13, 42, 24, 30, GLS[0]); a.line(16, 42, 27, 30, GLS[0]); a.rect(10, 60, 42, 3, hex('#5a6278'));
    // a flask inside, on a stand
    a.rect(26, 56, 10, 1, INKD); a.rect(27, 57, 1, 3, INKD); a.rect(34, 57, 1, 3, INKD); ball(a, 31, 51, 4, AMB); a.rect(30, 44, 3, 4, GLS[0]); a.rect(30, 47, 3, 1, AMB[1]);
    const k = (f >> 2) % 6; for (let j = 0; j < 3; j++) { const y = 41 - ((k + j * 2) % 6) * 2; if (y > 28) a.rect(30 + ((k + j) % 2) * 2 - 1, y, 2, 1, WHITE); }
    for (let i = 0; i < 4; i++) a.rect(12 + i * 5, 65, 3, 2, i === (f >> 3) % 4 ? GRN[0] : GRN[2]); a.rect(46, 65, 3, 2, (f >> 2) % 2 ? hex('#ff6a5a') : hex('#a02a36'));
    bx(a, 6, 70, 50, 29, CAB, 3, 2); a.rect(30, 72, 1, 25, CAB[2]); a.rect(26, 80, 2, 6, WHT[0]); a.rect(33, 80, 2, 6, WHT[0]);
  });
  P('whiteboard', 'Whiteboard with a chart', 'far', 'screens', F, (a) => {
    a.rect(62, 14, 50, 36, STEEL[1]); a.rect(62, 14, 50, 1, STEEL[0]); a.rect(110, 15, 2, 35, STEEL[2]); a.rect(64, 16, 46, 31, WHITE); a.rect(64, 44, 46, 3, hex('#eef2f6'));
    a.rect(69, 20, 1, 21, INKD); a.rect(69, 40, 36, 1, INKD);
    for (const [x, h, c] of [[73, 5, BLU], [80, 9, BLU], [87, 8, BLU], [94, 14, BLU], [101, 17, BLU]]) { a.rect(x, 40 - h, 4, h, c[1]); a.rect(x, 40 - h, 1, h, c[0]); }
    a.line(72, 36, 82, 30, PNK[1]); a.line(82, 30, 89, 32, PNK[1]); a.line(89, 32, 104, 20, PNK[1]); for (const [x, y] of [[72, 36], [82, 30], [89, 32], [104, 20]]) a.rect(x - 1, y - 1, 2, 2, PNK[2]);
    a.rect(64, 47, 46, 3, STEEL[1]); a.rect(64, 49, 46, 1, STEEL[2]); a.rect(70, 46, 6, 2, PNK[1]); a.rect(79, 46, 6, 2, BLU[1]); a.rect(98, 45, 8, 3, hex('#5a6278'));
    a.rect(105, 17, 3, 3, GRN[1]); a.rect(66, 17, 3, 3, AMB[1]);
  });
  P('lab-shelf', 'Glass wall shelf', 'far', 'furniture', F, (a) => { a.rect(156, 30, 78, 3, GLS[1]); a.rect(156, 30, 78, 1, WHITE); a.rect(156, 32, 78, 1, GLS[2]); for (const x of [162, 226]) { a.rect(x, 33, 2, 4, STEEL[2]); a.rect(x, 28, 2, 2, STEEL[1]); } });
  const liquid = (a, x, y, w, c) => { a.rect(x, y, w, 1, c[0]); };
  P('flask-round', 'Round flask, blue', 'far', 'props', F, (a) => { ball(a, 5, 8, 4, GLS); for (let y = 8; y <= 12; y++) for (let x = 1; x <= 9; x++) if ((x - 5) ** 2 + (y - 8) ** 2 <= 18) a.put(x, y, x > 6 ? BLU[2] : BLU[1]); liquid(a, 2, 8, 7, BLU); a.rect(4, 0, 3, 4, GLS[1]); a.rect(4, 0, 1, 4, GLS[0]); a.rect(3, 0, 5, 1, GLS[2]); a.put(3, 6, WHITE); });
  P('flask-cone', 'Conical flask, pink', 'far', 'props', F, (a) => { poly(a, [[4, 4], [6, 4], [10, 12], [0, 12]], GLS[1]); poly(a, [[3, 8], [7, 8], [10, 12], [0, 12]], PNK[1]); a.rect(2, 8, 7, 1, PNK[0]); a.line(8, 9, 10, 12, PNK[2]); a.rect(4, 0, 3, 4, GLS[1]); a.rect(4, 0, 1, 4, GLS[0]); a.rect(3, 0, 5, 1, GLS[2]); a.put(3, 6, WHITE); });
  P('bottle-amber', 'Amber bottle with a label', 'far', 'props', F, (a) => { bx(a, 0, 4, 8, 10, AMB, 2, 1); a.rect(0, 4, 1, 10, AMB[0]); a.rect(2, 1, 4, 3, AMB[1]); a.rect(2, 0, 4, 2, INKD); a.rect(1, 7, 5, 4, WHITE); a.rect(2, 8, 3, 1, INKD); a.rect(2, 10, 2, 1, hex('#8a94a8')); });
  P('jar-green', 'Specimen jar, green', 'far', 'props', F, (a) => { bx(a, 0, 2, 9, 9, GLS, 2, 1); a.rect(1, 5, 7, 5, GRN[1]); a.rect(1, 5, 7, 1, GRN[0]); a.rect(6, 6, 2, 4, GRN[2]); a.rect(0, 0, 9, 2, STEEL[1]); a.rect(0, 0, 9, 1, STEEL[0]); a.rect(3, 7, 2, 2, GRN[0]); });
  P('lab-machine', 'Analyser with blinking lights', 'mid', 'screens', F, (a, f) => {
    const M = T('#fff6e4', '#eadcc0', '#bca888'); bx(a, 200, 60, 38, 39, M, 4, 2); a.rect(198, 58, 42, 3, M[1]); a.rect(198, 58, 42, 1, M[0]); a.rect(198, 60, 42, 1, M[2]);
    a.rect(203, 64, 22, 14, INKD); a.rect(204, 65, 20, 12, hex('#14342c'));
    const ph = (f >> 2) % 6; for (let i = 0; i < 18; i++) { const y = 71 + [0, 0, -1, -4, 3, 1, 0, 0, 0, -2, 2, 0][(i + ph * 2) % 12]; a.put(205 + i, y, GRN[0]); } a.put(205 + ((f >> 1) % 18), 66, GRN[1]);
    for (let i = 0; i < 4; i++) { const on = ((f >> 3) + i * 3) % 5 < 2; a.rect(228, 64 + i * 4, 3, 3, on ? [hex('#ff8a7a'), AMB[0], GRN[0], BLU[0]][i] : [hex('#a02a36'), AMB[2], GRN[2], BLU[2]][i]); }
    disc(a, 208, 85, 3, STEEL[1]); a.put(207 + (f >> 4) % 2, 83, INKD); disc(a, 218, 85, 3, STEEL[1]); a.put(218, 83, INKD); a.rect(225, 83, 7, 4, M[2]); a.rect(226, 84, 5, 1, WHITE);
    for (let x = 204; x < 232; x += 4) a.rect(x, 91, 2, 5, M[2]);
  });
  P('lab-floor', 'Lab floor, pale tiles', 'mid', 'floors', F, (a) => {
    a.rect(0, 96, W, 39, FLR[1]); a.rect(0, 96, W, 1, FLR[2]); a.rect(4, 97, 58, 4, FLR[2]); a.rect(200, 97, 40, 4, FLR[2]);
    for (const y of [106, 120]) a.rect(0, y, W, 1, FLR[2]); for (let k = -4; k < 12; k++) { a.line(120 + k * 22, 96, 120 + k * 40, 135, FLR[2]); }
    a.rect(40, 110, 8, 1, FLR[0]); a.rect(200, 124, 10, 1, FLR[0]);
  });
  P('lab-bench', 'Lab bench, white top', 'front', 'furniture', F, (a) => {
    a.rect(54, 82, 142, 4, WHT[1]); a.rect(54, 82, 142, 2, WHT[0]); a.rect(54, 85, 142, 1, WHT[2]);
    bx(a, 57, 86, 136, 44, CAB, 4, 0); a.rect(57, 86, 136, 2, CAB[2]); a.rect(59, 130, 130, 5, hex('#24404a'));
    for (const x of [62, 94, 126, 158]) { a.rect(x, 92, 28, 9, CAB[0]); a.rect(x, 92, 28, 1, WHT[0]); a.rect(x + 26, 93, 2, 8, CAB[1]); a.rect(x + 10, 96, 8, 2, WHT[0]); a.rect(x + 10, 97, 8, 1, WHT[2]);
      a.rect(x, 104, 28, 23, CAB[0]); a.rect(x, 104, 28, 1, WHT[0]); a.rect(x + 26, 105, 2, 22, CAB[1]); a.rect(x + 22, 108, 2, 7, WHT[0]); }
  }, INKD);
  P('boiling-flask', 'Boiling flask on a burner', 'front', 'props', F, (a, f) => {
    // tripod and burner
    a.rect(64, 70, 18, 1, INKD); a.line(65, 71, 63, 81, INKD); a.line(80, 71, 82, 81, INKD); bx(a, 69, 78, 8, 4, STEEL, 2, 1); a.rect(72, 75, 2, 3, STEEL[2]);
    const fl = (f >> 1) % 3; a.rect(72, 72 + (fl === 1 ? 1 : 0), 2, 3, BLU[1]); a.put(72 + (fl === 2 ? 1 : 0), 71, BLU[0]); a.put(73, 73, HLT);
    ball(a, 73, 62, 7, GLS); for (let y = 61; y <= 69; y++) for (let x = 66; x <= 80; x++) if ((x - 73) ** 2 + (y - 62) ** 2 <= 53) a.put(x, y, x + y > 141 ? GRN[2] : GRN[1]); a.rect(67, 61, 13, 1, GRN[0]);
    a.rect(71, 48, 5, 8, GLS[1]); a.rect(71, 48, 1, 8, GLS[0]); a.rect(70, 48, 7, 1, GLS[2]); a.put(68, 58, WHITE); a.put(69, 57, WHITE);
    for (let j = 0; j < 4; j++) { const p = ((f >> 1) + j * 3) % 8, x = 69 + ((j * 3 + (p >> 1)) % 8), y = 68 - p; if (y > 61) a.put(x, y, WHITE); else if (y === 61) a.rect(x, 60, 2, 1, WHITE); }
    const s = (f >> 2) % 4; a.put(73 + (s % 2), 46 - s, WHITE); if (s > 1) a.put(72, 45 - s, hex('#cfeaf4'));
  }, INKD);
  P('fizzing-flask', 'Conical flask, fizzing', 'front', 'props', F, (a, f) => {
    poly(a, [[92, 72], [96, 72], [102, 82], [86, 82]], GLS[1]); poly(a, [[90, 76], [98, 76], [102, 82], [86, 82]], PNK[1]); a.rect(90, 76, 9, 1, PNK[0]); a.line(99, 77, 102, 82, PNK[2]); a.rect(86, 81, 16, 1, PNK[2]);
    a.rect(92, 66, 5, 6, GLS[1]); a.rect(92, 66, 1, 6, GLS[0]); a.rect(91, 66, 7, 1, GLS[2]); a.put(89, 78, WHITE);
    for (let j = 0; j < 3; j++) { const p = ((f >> 2) + j * 2) % 6, y = 80 - p; if (y > 76) a.put(90 + j * 4 + (p % 2), y, WHITE); }
    if ((f >> 2) % 3 === 0) { a.put(93, 75, WHITE); a.put(96, 75, WHITE); }
  }, INKD);
  P('notebook', 'Notebook with a pen', 'front', 'props', F, (a) => { a.rect(110, 79, 18, 3, BLU[1]); a.rect(110, 79, 18, 1, BLU[0]); a.rect(111, 80, 17, 1, WHITE); a.rect(110, 81, 18, 1, BLU[2]); a.rect(113, 79, 2, 3, AMB[1]); a.rect(116, 77, 10, 2, PNK[1]); a.rect(116, 77, 10, 1, PNK[0]); a.rect(126, 77, 2, 2, STEEL[1]); }, INKD);
  P('tube-rack', 'Rack of test tubes', 'front', 'props', F, (a, f) => {
    const WDc = T('#f0c488', '#d29c5c', '#a0703c'), cols = [PNK, BLU, GRN, AMB, PNK];
    for (let i = 0; i < 5; i++) { const x = 144 + i * 5, c = cols[i], lv = 73 + (i * 3) % 4; a.rect(x, 66, 3, 14, GLS[1]); a.rect(x, 66, 1, 14, GLS[0]); a.rect(x - 1, 66, 5, 1, GLS[2]); a.rect(x, lv, 3, 80 - lv, c[1]); a.rect(x, lv, 3, 1, c[0]); a.rect(x + 2, lv + 1, 1, 79 - lv, c[2]); }
    a.put(150, 74 - (f >> 2) % 3, WHITE); a.put(160, 75 - ((f >> 2) + 1) % 3, WHITE);
    rail(a, 141, 71, 29, 2, WDc); rail(a, 141, 79, 29, 3, WDc); a.rect(141, 71, 2, 10, WDc[1]); a.rect(168, 71, 2, 10, WDc[2]);
  }, INKD);
  P('microscope', 'Microscope', 'front', 'props', F, (a) => {
    const D = T('#6a7288', '#464c62', '#2c3044'); bx(a, 180, 78, 22, 4, D, 3, 1); a.rect(197, 58, 4, 20, D[1]); a.rect(200, 58, 1, 20, D[2]); a.rect(190, 56, 11, 4, D[1]); a.rect(190, 56, 11, 1, D[0]);
    a.rect(183, 70, 14, 2, STEEL[1]); a.rect(183, 70, 14, 1, STEEL[0]); a.rect(186, 72, 4, 3, D[2]); a.rect(187, 69, 5, 1, GLS[1]);
    a.rect(188, 60, 4, 6, WHT[1]); a.rect(188, 60, 1, 6, WHT[0]); a.rect(189, 66, 2, 2, STEEL[2]);
    limb(a, 186, 48, 190, 55, 1, WHT); a.rect(183, 45, 5, 2, D[1]); ball(a, 200, 66, 2, STEEL);
  }, INKD);
  SCENES.push({ id: F, name: 'Science lab', kind: 'sets', w: W, h: H,
    spots: [spot('At the lab bench', 'stand', 132)],
    parts: [
      at('lab-wall'), at('whiteboard', 0, -6), at('lab-shelf'), at('lab-shelf', 0, 24),
      at('flask-round', 160, 17), at('bottle-amber', 174, 16), at('flask-cone', 186, 17), at('jar-green', 201, 19), at('flask-round', 216, 17),
      at('bottle-amber', 190, 40), at('bottle-amber', 200, 40), at('flask-cone', 212, 41), at('jar-green', 225, 43),
      at('lab-floor'), at('fume-cupboard'), at('lab-machine'),
      at('lab-bench'), at('boiling-flask'), at('fizzing-flask'), at('notebook', -4, 0), at('tube-rack', -5, 0), at('microscope', -12, 0),
    ] });
}

// ================= warehouse =================
{
  const F = 'st-warehouse', WL = T('#e4d6b8', '#d2c2a0', '#b09e7e'), FLR = T('#b4b2b0', '#98969a', '#78768a'), YL = T('#ffe27a', '#f2b62e', '#b87a14'), BLU = T('#8ab4e8', '#4e7ec4', '#30528e'), ORG = T('#ffb45a', '#f07e2a', '#b04e1c');
  const WD = T('#f0c488', '#d29c5c', '#a0703c'), FK = T('#ffd65a', '#f0a624', '#b06e14'), DK = T('#6a7288', '#464c62', '#2c3044'), RED = T('#ff8e84', '#e0444a', '#98283a');
  P('yard-view', 'Yard seen through the door', 'sky', 'skies', F, (a, f) => {
    a.rect(62, 30, 64, 24, hex('#7cc8f4')); a.rect(62, 54, 64, 18, hex('#a6dcf8')); a.rect(62, 72, 64, 12, hex('#d4f0fc'));
    const cx = 62 + mod(20 + (f / 12 | 0) * 2, 90) - 22; for (const [dx, dy, w] of [[0, 0, 20], [4, -2, 12], [7, -4, 6]]) for (let i = 0; i < w; i++) { const x = cx + dx + i; if (x >= 62 && x < 126) { a.put(x, 44 + dy, WHITE); a.put(x, 45 + dy, WHITE); } }
    for (const [x, h, w] of [[62, 10, 12], [74, 16, 10], [84, 8, 14], [98, 13, 10], [108, 7, 18]]) a.rect(x, 84 - h, w, h, hex('#9cc0d8')); a.rect(76, 72, 2, 2, hex('#d4f0fc')); a.rect(80, 76, 2, 2, hex('#d4f0fc')); a.rect(100, 75, 2, 2, hex('#d4f0fc'));
    a.rect(62, 84, 64, 12, hex('#e8e0c8')); a.rect(62, 84, 64, 1, hex('#fff8e0')); a.rect(62, 90, 64, 1, hex('#d0c6a8'));
    for (let x = 62; x < 126; x += 6) a.rect(x, 80, 1, 5, hex('#6a8aa0')); a.rect(62, 80, 64, 1, hex('#6a8aa0'));
  });
  P('warehouse-wall', 'Warehouse wall, ribbed sheet, with a doorway', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 6, DK[2]); a.rect(0, 6, W, 2, DK[1]); for (let x = 3; x < W; x += 6) a.rect(x, 8, 1, 82, WL[2]); for (let x = 0; x < W; x += 6) a.rect(x, 8, 1, 82, WL[0]);
    for (let x = 18; x < W; x += 56) { a.line(x, 0, x + 28, 6, DK[0]); a.line(x + 28, 6, x + 56, 0, DK[0]); }
    a.rect(0, 90, W, 6, WL[2]); a.rect(0, 90, W, 1, WL[0]);
    for (let y = 30; y < 96; y++) for (let x = 62; x < 126; x++) a.cut([x, y]);   // the doorway
  });
  P('loading-door', 'Loading door, rolled up', 'far', 'structures', F, (a) => {
    post(a, 58, 22, 4, 74, DK); post(a, 126, 22, 4, 74, DK); bx(a, 56, 20, 76, 10, STEEL, 3, 1); for (const y of [23, 26]) a.rect(58, y, 70, 1, STEEL[2]); a.rect(62, 30, 64, 3, hex('#aab2c2')); a.rect(62, 32, 64, 1, hex('#7c869a'));
    for (const x of [58, 126]) for (let y = 70; y < 96; y += 8) { a.rect(x, y, 4, 4, YL[1]); a.rect(x, y, 4, 1, YL[0]); a.rect(x, y + 4, 4, 4, INKD); }
    a.rect(134, 50, 6, 9, DK[1]); a.rect(135, 51, 4, 3, hex('#8af080')); a.rect(135, 55, 4, 3, RED[1]);
  });
  P('dome-lamp', 'Hanging dome lamp', 'far', 'lights', F, (a, f) => {
    const G = T('#6ab49a', '#3e8a76', '#285e58'); a.rect(30, 0, 1, 12, INKD); a.rect(28, 12, 5, 2, G[2]); poly(a, [[26, 14], [34, 14], [39, 20], [21, 20]], G[1]); a.line(26, 14, 21, 20, G[0]); a.line(34, 14, 39, 20, G[2]); a.rect(21, 20, 19, 1, G[2]);
    const dim = f % 72 === 40 || f % 72 === 43; a.rect(26, 21, 9, 2, dim ? hex('#ffd07a') : HLT); a.rect(28, 23, 5, 1, dim ? hex('#e0a92e') : hex('#ffe9a0')); if (!dim) { a.put(24, 23, hex('#ffe9a0')); a.put(36, 23, hex('#ffe9a0')); a.put(30, 25, hex('#ffe9a0')); }
  });
  P('pallet-rack', 'Pallet racking, three levels', 'mid', 'structures', F, (a) => {
    for (const x of [152, 194, 235]) { post(a, x, 6, 4, 94, BLU); a.rect(x - 1, 99, 6, 2, BLU[2]); for (let y = 12; y < 96; y += 8) a.put(x + 1, y, BLU[2]); }
    for (const y of [28, 52, 76]) { rail(a, 152, y, 87, 4, ORG); a.rect(152, y + 4, 87, 1, INKD); }
    a.line(156, 8, 193, 27, BLU[2]); a.line(198, 8, 234, 27, BLU[2]);
  });
  P('forklift', 'Forklift, parked', 'mid', 'vehicles', F, (a, f) => {
    post(a, 44, 34, 3, 64, STEEL); post(a, 49, 34, 3, 64, STEEL); for (const y of [36, 58, 80]) a.rect(44, y, 8, 2, STEEL[2]); bx(a, 42, 84, 12, 10, DK, 2, 1); a.rect(53, 86, 2, 12, STEEL[2]); a.rect(53, 97, 14, 2, STEEL[1]); a.rect(53, 97, 14, 1, STEEL[0]);
    a.rect(12, 44, 2, 28, DK[1]); a.line(38, 44, 41, 72, DK[1]); a.line(39, 44, 42, 72, DK[2]); a.rect(10, 41, 32, 3, DK[1]); a.rect(10, 41, 32, 1, DK[0]);
    a.rect(16, 54, 3, 14, DK[2]); a.rect(16, 64, 12, 5, DK[1]); a.rect(16, 64, 12, 1, DK[0]); a.line(34, 70, 31, 60, DK[2]); a.rect(28, 58, 6, 2, DK[1]);
    bx(a, 4, 68, 40, 24, FK, 4, 2); a.rect(4, 68, 10, 24, DK[1]); a.rect(4, 68, 10, 1, DK[0]); a.cut([4, 68], [5, 68], [4, 69]); for (let y = 74; y < 90; y += 6) poly(a, [[5, y + 4], [12, y], [12, y + 2], [5, y + 6]], FK[1]);
    a.rect(20, 76, 14, 6, FK[0]); a.rect(22, 78, 10, 1, FK[2]); a.rect(22, 80, 7, 1, FK[2]);
    disc(a, 14, 93, 8, INKD); wheel(a, 14, 94, 6, FK); disc(a, 36, 94, 7, INKD); wheel(a, 36, 95, 5, FK);
    const k = (f >> 2) % 4; a.rect(22, 39, 6, 2, DK[2]); a.rect(23, 35, 4, 4, k === 0 ? hex('#ffd24a') : k === 2 ? hex('#b0501c') : hex('#ff8a2a')); a.put(23, 35, k === 0 ? WHITE : hex('#ffb45a')); if (k === 0) { a.put(20, 35, hex('#ffd24a')); a.put(29, 35, hex('#ffd24a')); a.put(24, 32, hex('#ffd24a')); a.put(25, 32, hex('#ffd24a')); }
  });
  P('warehouse-floor', 'Warehouse floor with daylight', 'mid', 'floors', F, (a) => {
    a.rect(0, 96, W, 39, FLR[1]); a.rect(0, 96, W, 1, FLR[2]);
    poly(a, [[62, 96], [126, 96], [150, 135], [30, 135]], FLR[0]); poly(a, [[70, 96], [118, 96], [128, 112], [58, 112]], hex('#d0ccc4'));   // daylight from the door
    a.rect(0, 99, 58, 4, FLR[2]); a.rect(150, 100, 90, 3, FLR[2]);
    for (let x = 150; x < W; x += 14) { a.rect(x, 110, 9, 2, YL[1]); a.rect(x, 110, 9, 1, YL[0]); } a.rect(0, 118, 34, 1, FLR[2]); a.rect(160, 122, 80, 1, FLR[2]); a.rect(200, 123, 1, 12, FLR[2]);
  });
  P('dust-motes', 'Dust in the daylight', 'light', 'weather', F, (a, f) => {
    for (let i = 0; i < 9; i++) { const p = ((f >> 3) + i * 5) % 12, x = 66 + Math.floor(hash(i, 3) * 70) + (p >> 2), y = 40 + Math.floor(hash(i, 8) * 56) + p; if (y < 112 && (p + i) % 3) a.put(x, y, HLT, 0.8); }
  });
  P('pallet-stack', 'Pallet stacked with boxes', 'front', 'foreground', F, (a) => {
    rail(a, 0, 122, 54, 3, WD); rail(a, 0, 130, 54, 3, WD); for (const x of [1, 22, 46]) { a.rect(x, 125, 7, 5, WD[1]); a.rect(x + 5, 125, 2, 5, WD[2]); }
    carton(a, 1, 100, 26, 22, BXC, TAPE); carton(a, 27, 100, 25, 22, T('#eac48c', '#cc9c62', '#9c7242'), TAPE); carton(a, 4, 80, 28, 20, T('#eac48c', '#cc9c62', '#9c7242'), TAPE); carton(a, 33, 88, 16, 12, BXC, TAPE);
    a.rect(6, 104, 6, 5, WHITE); a.rect(7, 105, 4, 1, INKD); a.rect(7, 107, 3, 1, hex('#8a94a8')); a.line(40, 106, 40, 112, RED[1]); a.line(38, 108, 40, 106, RED[1]); a.line(42, 108, 40, 106, RED[1]);
  }, INKD);
  P('hand-truck', 'Hand truck, red', 'front', 'props', F, (a) => {
    for (const x of [204, 220]) post(a, x, 66, 3, 62, RED); for (const y of [72, 90, 108]) rail(a, 204, y, 19, 3, RED); a.rect(202, 62, 23, 3, RED[1]); a.rect(202, 62, 23, 1, RED[0]); a.rect(202, 65, 3, 3, RED[1]); a.rect(222, 65, 3, 3, RED[2]);
    a.rect(192, 127, 32, 3, STEEL[1]); a.rect(192, 127, 32, 1, STEEL[0]); a.rect(192, 129, 32, 1, STEEL[2]);
    wheel(a, 225, 127, 6, STEEL);
  }, INKD);
  P('packing-table', 'Packing table with a paper roll', 'front', 'furniture', F, (a) => {
    a.rect(90, 82, 100, 5, WD[1]); a.rect(90, 82, 100, 2, WD[0]); a.rect(90, 86, 100, 1, WD[2]);
    for (const x of [94, 182]) post(a, x, 87, 4, 48, DK); rail(a, 98, 88, 84, 3, DK); rail(a, 98, 116, 84, 3, DK);
    // kraft paper on a roll under the top
    a.rect(106, 92, 50, 9, WD[1]); a.rect(106, 92, 50, 2, WD[0]); a.rect(106, 99, 50, 2, WD[2]); a.rect(103, 94, 3, 5, STEEL[2]); a.rect(156, 94, 3, 5, STEEL[2]); a.rect(103, 91, 2, 3, DK[1]); a.rect(157, 91, 2, 3, DK[1]);
    // flat cartons on the lower shelf
    for (let k = 0; k < 4; k++) { a.rect(120 - k, 113 - k * 2, 44, 2, k % 2 ? BXC[1] : BXC[0]); a.rect(120 - k, 114 - k * 2, 44, 1, BXC[2]); }
  }, INKD);
  P('parcel', 'Parcel with a label', 'front', 'props', F, (a) => {
    carton(a, 146, 68, 24, 14, BXC, TAPE); a.rect(146, 74, 24, 2, TAPE); a.rect(150, 70, 6, 4, WHITE); a.rect(151, 71, 4, 1, INKD); a.rect(151, 73, 3, 1, hex('#8a94a8')); a.rect(163, 77, 4, 3, RED[1]);
  }, INKD);
  P('tape-gun', 'Tape dispenser', 'front', 'props', F, (a) => {
    ball(a, 112, 75, 4, T('#f4e6c4', '#d8c090', '#a89060')); disc(a, 112, 75, 1, INKD); bx(a, 108, 78, 14, 4, RED, 2, 1); a.rect(115, 74, 6, 4, RED[1]); a.rect(115, 74, 6, 1, RED[0]); a.rect(121, 75, 2, 2, STEEL[1]); a.rect(122, 77, 1, 2, STEEL[2]);
  }, INKD);
  P('marker-pen', 'Marker pen', 'front', 'props', F, (a) => { a.rect(128, 80, 9, 2, INKD); a.rect(128, 80, 9, 1, DK[0]); a.rect(137, 80, 3, 2, BLU[1]); }, DK[2]);
  SCENES.push({ id: F, name: 'Warehouse', kind: 'sets', w: W, h: H,
    spots: [spot('At the packing table', 'stand', 138)],
    parts: [
      at('yard-view'), at('warehouse-wall'), at('loading-door'), at('dome-lamp'), at('dome-lamp', 112, 0, { t0: 2 }),
      at('warehouse-floor'), at('forklift'), at('pallet-rack'),
      at('carton-wide', 158, 15), at('carton', 178, 17), at('tote-blue', 198, 18), at('carton-tall', 217, 10),
      at('carton-tall', 157, 34), at('tote-blue', 174, 42), at('carton-wide', 199, 39), at('carton', 221, 41),
      at('carton', 158, 65), at('carton-wide', 171, 63), at('carton-tall', 199, 58), at('tote-blue', 217, 66),
      at('carton-wide', 158, 87), at('carton-wide', 199, 87), at('carton', 222, 89), at('carton', 203, 76),
      at('hand-truck', -142, 0), at('packing-table'), at('tape-gun'), at('marker-pen'), at('parcel', 12, 0), at('pallet-stack', 186, 0), at('dust-motes'),
    ] });
}

export const PIECES = PARTS;
// where an entry sits at time t, the time to draw its piece at, and whether it is hidden
export function placeAt(e, t) {
  const p = e.path, f = Math.floor(t * ART_FPS);
  const x = p ? p.min + mod(e.x - p.min + Math.floor(f / p.every) * p.step, p.wrap) : e.x;
  return { x, y: e.y, t: t + (e.t0 || 0), hidden: false };
}

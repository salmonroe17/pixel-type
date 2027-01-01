// Five green-screen sets, castle and adventure places: a throne room, a banquet hall, a tavern,
// a scholar's study and a blacksmith's forge. Each is a SET for a filmed person, built from pieces.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists, back to front, where
// each piece sits, and `spots` says where the person goes: they are drawn after every layer before
// `front` and before the `front` pieces (the throne's armrests, a table, a bar, a desk, an anvil).
// The shared scale: 240 by 135, floor meets wall at y 96, a standing adult is 96 tall, feet at y 126.
// A scene entry may carry `dt` (seconds), so a repeated candle or lantern flickers out of step.
import { Art, hex, hash, ART_FPS, T, HLT, GOLD, STEEL, BROWN } from './art-kit.js';

const W = 240, H = 135;
const IRON = T('#6a667e', '#3e3a54', '#221e34'), FL = T('#fff6c8', '#ffc23a', '#f0762a'), WAX = T('#fff8e0', '#ecd9b0', '#b89c74');
const DW = T('#9a6540', '#6e4329', '#4a2a1c'), WINE = hex('#8e1f3c'), STEAM = hex('#f4f0ff');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; super.put(x - this.ox, y - this.oy, c, a); }
}

// ---------- shared shapes ----------
const disc = (a, cx, cy, r, c, al = 1) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, c, al); };
const ball = (a, cx, cy, r, [l, m, d]) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, x + y < -r * 0.75 ? l : x + y > r * 0.7 ? d : m); };
const ell = (a, cx, cy, rx, ry, c, al = 1) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + ry * 0.5))); a.rect(cx - w, cy + y, w * 2 + 1, 1, c, al); } };
function poly(a, pts, c, al = 1) {
  let y0 = 1e9, y1 = -1e9;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = y0; y <= y1; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(Math.round(ax + ((y - ay) / (by - ay)) * (bx - ax))); }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) a.rect(xs[i], y, xs[i + 1] - xs[i] + 1, 1, c, al);
  }
}
const limb = (a, x0, y0, x1, y1, w, c) => { for (let k = 0; k < w; k++) a.line(x0 + k, y0, x1 + k, y1, c); };
// a lit box: light top row, dark right side and bottom row
const box = (a, x, y, w, h, [l, m, d], sd = 1, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// a few deliberate block joints on a wall, never a full grid
function blocks(a, x, y, w, h, d, l, seed = 1, bw = 24, bh = 12, many = 0.2) {
  for (let j = 0, r = 0; j + bh <= h; j += bh, r++) for (let i = (r % 2) * (bw >> 1) - bw; i < w; i += bw) {
    const k = hash(i * 0.37 + seed, r * 1.3 + seed);
    if (k < many) { for (let q = Math.max(0, i); q < Math.min(w, i + bw); q++) a.put(x + q, y + j + bh - 1, d); if (i + bw - 1 >= 0 && i + bw - 1 < w) a.rect(x + i + bw - 1, y + j, 1, bh, d); } else if (l && k > 0.93) { for (let q = Math.max(0, i + 1); q < Math.min(w, i + bw - 2); q++) a.put(x + q, y + j, l); }
  }
}
// a floor seen from chest height: rows that widen toward the camera, staggered joints
function floorRows(a, y0, [l, m, d], seed, step = 34) {
  a.rect(0, y0, W, H - y0, m); a.rect(0, y0, W, 1, d);
  const rows = [y0 + 6, y0 + 14, y0 + 25];
  rows.forEach((y, r) => { a.rect(0, y, W, 1, d); });
  [y0 + 1, ...rows.map((y) => y + 1)].forEach((y, r) => { const end = r < 3 ? rows[r] : H; for (let x = Math.floor(hash(r, seed) * step); x < W; x += step + r * 8) { a.rect(x, y, 1, end - y, d); if (hash(x, seed + r) > 0.6) a.rect(x + 3, y + 1, 5 + r * 2, 1, l); } });
}
// a candle flame in four held shapes; its base is `s` * 2 wide at x, its bottom row is y
function flame(a, x, y, f, k = 0, s = 1) {
  const p = ((f >> 2) + k * 3) % 4, lean = [0, 0, 1, 0][p], tall = [1, 0, 1, 0][p], R = (i, j, c) => a.rect(x + i * s, y - (j + 1) * s + 1, s, s, c);
  R(0, 0, FL[2]); R(1, 0, FL[2]); R(0, 1, FL[1]); R(1, 1, FL[1]); R(0, 2, FL[1]); R(1, 2, FL[1]); R(lean, 3, FL[1]); if (tall) R(lean, 4, FL[2]);
  R(lean ? 1 : 0, 1, FL[0]); if (s > 1) a.rect(x + s - 1, y - s, 2, s, FL[0]);
}
// a wood fire: columns of three flat colours that jump between held heights
function fire(a, x, y, w, h, f, seed = 0) {
  const p = (f >> 2) % 6;
  for (let i = 0; i < w; i += 2) {
    const n = i >> 1, tent = 1 - Math.abs(((i + 1) / w) * 2 - 1), j = Math.floor(hash(n + seed * 7, p) * 4);
    const hh = Math.max(2, Math.round(h * (0.25 + 0.75 * tent)) - j * Math.max(1, h >> 3));
    a.rect(x + i, y - hh + 1, 2, hh, FL[2]);
    const h2 = Math.round(hh * 0.62) - (j & 1); if (h2 > 0 && tent > 0.2) a.rect(x + i, y - h2 + 1, 2, h2, FL[1]);
    const h3 = Math.round(hh * 0.3); if (tent > 0.55 && h3 > 0) a.rect(x + i, y - h3 + 1, 2, h3, FL[0]);
  }
}
// a wisp of steam: dots that climb and sway in held steps
function steam(a, x, y, f, k = 0, n = 4, c = STEAM) { const p = ((f >> 2) + k * 2) % 6; for (let i = 0; i < n; i++) { if ((i + p) % 5 === 4) continue; a.put(x + [0, 1, 1, 0, -1, -1][(p + i) % 6], y - i * 2 - (p % 2), c); } }
function candle(a, x, y, h, f, k = 0) { a.rect(x, y - h + 1, 2, h, WAX[1]); a.rect(x, y - h + 1, 1, h, WAX[0]); a.put(x + 1, y - h + 3, WAX[2]); flame(a, x, y - h, f, k); }
const goblet = (a, x, y, G = GOLD) => { a.rect(x, y - 9, 6, 4, G[1]); a.rect(x, y - 9, 6, 1, G[0]); a.rect(x, y - 8, 1, 3, G[0]); a.rect(x + 5, y - 8, 1, 3, G[2]); a.rect(x + 1, y - 5, 4, 1, G[2]); a.rect(x + 2, y - 4, 2, 3, G[1]); a.put(x + 3, y - 3, G[2]); a.rect(x, y - 1, 6, 1, G[1]); a.put(x, y - 1, G[0]); a.put(x + 5, y - 1, G[2]); a.rect(x + 1, y, 4, 1, G[2]); };
// a round-headed opening
const inArch = (x, y, x0, y0, w, h) => { const r = (w - 1) / 2; if (x < x0 || x >= x0 + w || y < y0 || y >= y0 + h) return false; if (y >= y0 + r) return true; const dx = x - x0 - r, dy = y - y0 - r; return dx * dx + dy * dy <= r * r + r * 0.6; };

// ---------- the list ----------
// Each piece's box in its set: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = {'warm-halo': [111,51,19,19], 'gold-goblet': [117,60,6,10], 'throne-wall': [0,0,240,135], 'arch-sky': [17,16,27,62], 'arch-window': [12,13,37,68], 'banner-red': [47,7,26,47], 'banner-blue': [135,7,26,47], 'throne-floor': [0,96,240,39], 'stone-dais': [50,104,108,29], 'carpet-runner': [90,104,29,31], 'throne': [82,18,45,101], 'throne-arm-left': [77,77,8,43], 'throne-arm-right': [124,77,8,43], 'candle-stand': [61,50,8,68], 'carpet-edge': [84,127,41,8], 'side-table': [212,95,27,40], 'floor-candle': [4,32,13,103], 'light-shaft': [23,18,81,116], 'hall-wall': [0,0,240,135], 'fireplace': [8,7,90,91], 'log-fire': [35,48,36,46], 'shield-red': [47,15,13,16], 'shield-blue': [110,10,13,16], 'shield-green': [178,10,13,16], 'tapestry': [193,11,46,63], 'chandelier': [127,5,47,15], 'hall-floor': [0,96,240,39], 'long-bench': [104,104,92,18], 'banquet-table': [24,87,194,48], 'roast-platter': [82,67,29,24], 'fruit-bowl': [188,73,25,17], 'candelabra': [43,54,20,36], 'hearth-glow': [9,98,89,13], 'tavern-wall': [0,0,240,135], 'mug-rail': [108,12,56,9], 'hanging-lantern': [53,7,7,17], 'tavern-floor': [0,96,240,39], 'tavern-stair': [0,36,32,67], 'bar-stool': [48,98,17,29], 'barrel-end': [180,52,29,29], 'barrel-tap': [192,69,5,9], 'bar-counter': [82,78,158,57], 'ale-mug': [102,70,9,12], 'bread-cheese': [167,73,23,10], 'bottle-candle': [89,56,6,26], 'study-wall': [0,0,240,135], 'night-window-sky': [156,18,30,50], 'study-window': [151,15,40,59], 'bookcase': [1,8,60,88], 'study-floor': [0,96,240,39], 'floor-globe': [65,58,27,44], 'wing-chair': [100,66,40,58], 'writing-desk': [42,87,156,48], 'open-book': [103,76,35,15], 'quill-inkwell': [148,69,16,22], 'desk-candle': [58,74,13,17], 'book-stack': [166,78,23,12], 'moonbeam': [99,20,86,114], 'fireside-glow': [0,99,65,35], 'forge-wall': [0,0,240,135], 'tool-rack': [160,26,60,28], 'forge-floor': [0,96,240,39], 'furnace': [2,0,72,99], 'forge-fire': [22,32,32,54], 'bellows': [72,67,37,31], 'water-trough': [168,100,58,19], 'quench-steam': [187,82,21,17], 'anvil-block': [88,84,62,51], 'smith-hammer': [139,75,26,9], 'hot-blade': [91,77,43,9], 'water-bucket': [186,104,21,31], 'furnace-glow': [0,98,87,15]};

export const PARTS = [];
const FULL = [0, 0, W, H], ANCHOR = {};
// `anchor` is the point of the piece (in its home set's coordinates) that `put` places
function P(id, name, layer, group, from, fn, anchor) {
  const [x, y, w, h] = BOX[id] || FULL;
  if (anchor) ANCHOR[id] = anchor;
  PARTS.push({ id: 'pl-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
// a set entry: the piece where it was drawn, or moved by (dx, dy); `dt` shifts its clock
const at = (id, dx = 0, dy = 0, dt = 0) => { const b = BOX[id] || FULL, e = { part: 'pl-' + id, x: b[0] + dx, y: b[1] + dy }; if (dt) e.dt = dt; return e; };
// the piece with its anchor at (x, y)
const put = (id, x, y, dt = 0) => at(id, x - ANCHOR[id][0], y - ANCHOR[id][1], dt);

export const SCENES = [];
export function placeAt(entry, t) { return { x: entry.x, y: entry.y, t: t + (entry.dt || 0), hidden: false }; }

// ---------- pieces every set shares ----------
P('warm-halo', 'Warm glow round a flame, flickering', 'light', 'lights', 'st-throne-room', (a, f) => { const r = 9 - ((f >> 2) % 4 === 1 ? 1 : 0); disc(a, 120, 60, r, FL[1], 0.14); disc(a, 120, 60, 5, FL[0], 0.16); }, [120, 60]);
P('gold-goblet', 'Gold goblet', 'front', 'props', 'st-throne-room', (a, f) => { goblet(a, 117, 69); a.put(120, 62, hex('#e8607a')); if ((f >> 3) % 6 === 0) a.put(118, 61, HLT); }, [120, 69]);

// ================= throne room =================
{
  const F = 'st-throne-room', ST = T('#a29ebc', '#807c9f', '#625e84'), DKS = hex('#48446a'), LST = T('#d8d4e8', '#b6b2cc', '#8a86a8');
  const RED = T('#ec6a80', '#bf3654', '#832142'), BLU = T('#74a4e6', '#4068ba', '#2a4684');
  const WX = 17, WY = 16, WW = 27, WH = 62;
  P('throne-wall', 'Castle wall, violet stone', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, ST[1]); blocks(a, 0, 7, W, 84, ST[2], ST[0], 3);
    a.rect(0, 0, W, 6, ST[2]); a.rect(0, 6, W, 1, DKS); a.rect(0, 89, W, 7, ST[2]); a.rect(0, 89, W, 1, ST[0]); a.rect(0, 96, W, 39, DKS);
  });
  P('arch-sky', 'Daylight seen through an arched window', 'sky', 'skies', F, (a, f) => {
    const cx = WX - 16 + ((f >> 4) % (WW + 30));
    for (let y = WY; y < WY + WH; y++) for (let x = WX; x < WX + WW; x++) if (inArch(x, y, WX, WY, WW, WH)) {
      const cl = (y >= WY + 22 && y < WY + 25 && x >= cx && x < cx + 13) || (y >= WY + 20 && y < WY + 22 && x >= cx + 3 && x < cx + 10);
      a.put(x, y, cl ? hex('#ffffff') : y < WY + 26 ? hex('#86bfee') : y < WY + 46 ? hex('#a8d4f4') : hex('#cfe8f8'));
    }
  });
  P('arch-window', 'Arched stone window with lead bars', 'far', 'windows', F, (a) => {
    for (let y = WY - 3; y < WY + WH; y++) for (let x = WX - 3; x < WX + WW + 3; x++) {
      const inn = inArch(x, y, WX, WY, WW, WH);
      if (!inn && inArch(x, y, WX - 3, WY - 3, WW + 6, WH + 3)) a.put(x, y, x >= WX + WW ? LST[2] : x < WX - 1 || !inArch(x, y, WX - 2, WY - 2, WW + 4, WH + 2) ? LST[0] : LST[1]);
      else if (inn && (!inArch(x - 1, y, WX, WY, WW, WH) || !inArch(x, y - 1, WX, WY, WW, WH) || !inArch(x - 2, y, WX, WY, WW, WH))) a.put(x, y, DKS);
      else if (inn && (x === WX + 13 || (y - WY - 14) % 12 === 0)) a.put(x, y, IRON[2]);
    }
    a.rect(WX - 5, WY + WH, WW + 10, 2, LST[0]); a.rect(WX - 4, WY + WH + 2, WW + 8, 1, ST[2]); a.rect(WX + WW + 3, WY + WH, 2, 2, LST[2]);
  });
  const banner = (x, y, C, emblem, k) => (a, f) => {
    a.rect(x - 3, y, 22, 2, GOLD[1]); a.rect(x - 3, y, 22, 1, GOLD[0]); a.rect(x - 5, y - 1, 2, 4, GOLD[1]); a.rect(x + 19, y - 1, 2, 4, GOLD[2]); a.put(x - 5, y - 1, GOLD[0]);
    const sw = [0, 1, 0, -1][((f >> 3) + k) % 4];
    for (let j = 0; j < 44; j++) {
      const s = j > 30 ? sw : 0, gap = j >= 37 ? j - 36 : 0, yy = y + 2 + j;
      for (let i = 0; i < 16; i++) { if (gap && Math.abs(i - 7.5) < gap) continue; a.put(x + i + s, yy, i === 0 ? C[0] : i >= 14 ? C[2] : i === 2 || i === 12 ? GOLD[1] : C[1]); }
      if (j === 0) a.rect(x, yy, 16, 1, C[2]);
      if (j === 31 && sw) a.rect(x + 1, yy, 13, 1, C[2]);
    }
    const cx = x + 7, cy = y + 18;
    if (emblem === 'diamond') { for (let j = -5; j <= 5; j++) { const hw = Math.round((5 - Math.abs(j)) * 0.7); a.rect(cx - hw, cy + j, hw * 2 + 2, 1, j < 0 ? GOLD[0] : GOLD[1]); } }
    else { for (let i = -4; i <= 5; i++) { const d = Math.abs(i - 0.5) - 0.5; a.rect(cx + i, cy - 4 + d, 1, 3, GOLD[0]); a.rect(cx + i, cy + 2 + d, 1, 3, GOLD[1]); } }
  };
  P('banner-red', 'Red banner with a gold diamond, swaying', 'far', 'decor', F, banner(52, 8, RED, 'diamond', 0), [60, 8]);
  P('banner-blue', 'Blue banner with gold chevrons, swaying', 'far', 'decor', F, banner(140, 8, BLU, 'chevron', 2), [148, 8]);
  P('throne-floor', 'Flagstone floor, violet', 'mid', 'floors', F, (a) => { floorRows(a, 96, T('#9692b2', '#74709a', '#58547c'), 5); a.rect(56, 133, 106, 2, DKS); a.rect(158, 127, 4, 6, DKS); });
  P('stone-dais', 'Stone dais, two steps', 'mid', 'structures', F, (a) => {
    a.rect(56, 104, 96, 18, LST[1]); a.rect(56, 104, 96, 1, LST[2]); a.rect(56, 121, 96, 1, LST[0]);
    a.rect(56, 122, 96, 4, ST[1]); a.rect(56, 125, 96, 1, ST[2]);
    a.rect(50, 126, 108, 3, LST[1]); a.rect(50, 128, 108, 1, LST[0]); a.rect(50, 129, 108, 4, ST[1]); a.rect(50, 132, 108, 1, ST[2]);
    for (const x of [78, 128]) a.rect(x, 122, 1, 3, ST[2]); for (const x of [68, 104, 140]) a.rect(x, 129, 1, 3, ST[2]);
    a.rect(150, 105, 2, 17, LST[2]); a.rect(156, 127, 2, 2, LST[2]);
  });
  P('carpet-runner', 'Red carpet running down the dais', 'mid', 'decor', F, (a) => {
    const row = (y, h, c) => { a.rect(90, y, 29, h, c); a.rect(92, y, 1, h, GOLD[1]); a.rect(116, y, 1, h, GOLD[1]); };
    row(104, 18, RED[1]); row(122, 4, RED[2]); row(126, 3, RED[1]); row(129, 4, RED[2]); row(133, 2, RED[1]); a.rect(90, 121, 29, 1, RED[0]); a.rect(90, 128, 29, 1, RED[0]);
  });
  P('throne', 'Throne, seat and tall back', 'mid', 'furniture', F, (a, f) => {
    a.rect(89, 106, 31, 11, hex('#3a1c38'));
    box(a, 86, 34, 37, 62, GOLD, 2, 0); a.rect(90, 31, 29, 3, GOLD[1]); a.rect(90, 31, 29, 1, GOLD[0]); a.rect(97, 28, 15, 3, GOLD[1]); a.rect(97, 28, 15, 1, GOLD[0]); a.rect(110, 29, 2, 2, GOLD[2]);
    for (let j = -4; j <= 4; j++) a.rect(104 - (4 - Math.abs(j)), 22 + j, (4 - Math.abs(j)) * 2 + 1, 1, j < -1 ? GOLD[0] : GOLD[1]); a.put(104, 22, (f >> 3) % 8 === 0 ? hex('#ffffff') : RED[0]); a.put(105, 23, RED[1]);
    for (const x of [83, 122]) { box(a, x, 32, 4, 64, GOLD, 1, 0); ball(a, x + 1, 29, 2, GOLD); }
    box(a, 90, 38, 29, 56, RED, 2, 0); a.rect(90, 38, 1, 56, RED[0]);
    for (const [x, y] of [[97, 48], [111, 48], [104, 59], [97, 70], [111, 70], [104, 81]]) { a.put(x, y, RED[2]); a.put(x - 1, y - 1, RED[0]); }
    a.rect(86, 94, 37, 5, RED[1]); a.rect(86, 94, 37, 1, RED[0]); a.rect(86, 98, 37, 1, RED[2]);
    box(a, 83, 99, 43, 7, GOLD, 2, 1); for (const x of [93, 104, 115]) a.put(x, 102, GOLD[2]);
    box(a, 83, 106, 5, 12, GOLD, 1, 0); box(a, 121, 106, 5, 12, GOLD, 2, 0); a.rect(82, 117, 7, 2, GOLD[2]); a.rect(120, 117, 7, 2, GOLD[2]);
  });
  const arm = (x) => (a) => { box(a, x, 87, 6, 32, GOLD, 2, 0); a.rect(x - 1, 84, 8, 3, RED[1]); a.rect(x - 1, 84, 8, 1, RED[0]); a.rect(x - 1, 87, 8, 1, GOLD[2]); ball(a, x + 2, 80, 3, GOLD); a.rect(x - 1, 118, 8, 2, GOLD[2]); a.put(x + 2, 98, GOLD[0]); a.put(x + 2, 106, GOLD[0]); };
  P('throne-arm-left', 'Throne armrest, left', 'front', 'furniture', F, arm(78));
  P('throne-arm-right', 'Throne armrest, right', 'front', 'furniture', F, arm(125));
  P('candle-stand', 'Tall iron candle stand, flickering', 'mid', 'lights', F, (a, f) => {
    a.rect(61, 117, 8, 1, IRON[2]); a.rect(62, 116, 6, 1, IRON[1]); a.rect(64, 66, 2, 50, IRON[1]); a.rect(64, 66, 1, 50, IRON[0]); a.rect(63, 88, 4, 2, IRON[1]); a.rect(63, 88, 4, 1, IRON[0]);
    a.rect(61, 64, 8, 2, GOLD[1]); a.rect(61, 64, 8, 1, GOLD[0]); a.rect(67, 65, 2, 1, GOLD[2]); candle(a, 64, 63, 9, f);
  }, [65, 117]);
  P('carpet-edge', 'Red carpet edge with a gold fringe', 'front', 'decor', F, (a) => {
    a.rect(84, 128, 41, 7, RED[1]); a.rect(84, 128, 41, 1, RED[0]); a.rect(84, 130, 41, 1, GOLD[1]); a.rect(84, 133, 41, 2, RED[2]); a.rect(122, 129, 3, 6, RED[2]);
    for (let x = 84; x < 125; x += 2) a.put(x, 127, GOLD[0]);
  });
  P('side-table', 'Small round side table', 'front', 'furniture', F, (a) => {
    ell(a, 225, 97, 13, 2, BROWN[0]); a.rect(213, 99, 25, 2, BROWN[1]); a.rect(214, 101, 23, 1, BROWN[2]); a.rect(215, 95, 18, 1, hex('#e8b27a'));
    a.rect(223, 102, 4, 30, BROWN[1]); a.rect(226, 102, 1, 30, BROWN[2]); a.rect(222, 112, 6, 2, BROWN[0]); a.rect(217, 132, 16, 3, BROWN[1]); a.rect(217, 134, 16, 1, BROWN[2]); a.rect(219, 131, 12, 1, BROWN[0]);
  });
  P('floor-candle', 'Standing candle at the frame edge, flickering', 'front', 'lights', F, (a, f) => {
    a.rect(9, 60, 3, 75, IRON[1]); a.rect(9, 60, 1, 75, IRON[0]); a.rect(8, 92, 5, 3, IRON[1]); a.rect(8, 92, 5, 1, IRON[0]);
    a.rect(4, 56, 13, 4, GOLD[1]); a.rect(4, 56, 13, 1, GOLD[0]); a.rect(14, 57, 3, 3, GOLD[2]); a.rect(6, 60, 9, 1, GOLD[2]);
    a.rect(8, 42, 5, 14, WAX[1]); a.rect(8, 42, 2, 14, WAX[0]); a.rect(12, 43, 1, 13, WAX[2]); a.rect(11, 42, 1, 4, WAX[0]); a.put(12, 47, WAX[0]);
    flame(a, 9, 41, f, 1, 2);
  });
  P('light-shaft', 'Slanting shaft of window light with dust', 'light', 'lights', F, (a, f) => {
    poly(a, [[WX + 6, WY + 6], [WX + WW - 1, WY + 2], [104, 134], [52, 134]], hex('#fff4c8'), 0.1);
    for (const [x, y, k] of [[40, 60, 0], [52, 84, 2], [60, 104, 1], [70, 118, 3], [46, 96, 4]]) if (((f >> 3) + k) % 5 < 2) a.put(x + (((f >> 3) + k) % 2), y, hex('#ffffff'), 0.6);
  });
  SCENES.push({ id: F, name: 'Throne room', kind: 'sets', w: W, h: H,
    spots: [{ name: 'On the throne', pose: 'sit', x: 104, feet: 96, height: 96, behind: 'front' }, { name: 'Beside the throne', pose: 'stand', x: 186, feet: 126, height: 96, behind: 'front' }],
    parts: [
      at('throne-wall'), at('arch-sky'), at('arch-sky', 192, 0, 20), at('arch-window'), at('arch-window', 192), at('banner-red'), at('banner-blue'),
      at('throne-floor'), at('stone-dais'), at('carpet-runner'), at('throne'), at('candle-stand'), at('candle-stand', 79, 0, 0.5),
      at('throne-arm-left'), at('throne-arm-right'), at('carpet-edge'), at('side-table'), put('gold-goblet', 224, 95), at('floor-candle'),
      at('light-shaft'), put('warm-halo', 65, 52), put('warm-halo', 144, 52, 0.5), put('warm-halo', 10, 37, 0.25),
    ] });
}

// ================= banquet hall =================
{
  const F = 'st-great-hall', WS = T('#bcad9c', '#9a8b7e', '#786a62'), DKW = hex('#564a4c'), LS = T('#e0d3c2', '#bcae9c', '#908176'), HOLE = hex('#2a1a26');
  const RED = T('#ec6a80', '#bf3654', '#832142'), BLU = T('#74a4e6', '#4068ba', '#2a4684'), GRN = T('#8fd48a', '#4c9a5c', '#2f6a4a'), TB = T('#e8b478', '#c98a4b', '#9a5f2e');
  P('hall-wall', 'Great hall wall, warm stone under a beam', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WS[1]); blocks(a, 0, 7, W, 84, WS[2], WS[0], 9);
    a.rect(0, 0, W, 6, DW[1]); a.rect(0, 5, W, 1, DW[2]); for (let x = 18; x < W; x += 52) { a.rect(x, 1, 6, 4, DW[0]); a.rect(x + 5, 1, 1, 4, DW[2]); }
    a.rect(0, 6, W, 1, WS[2]); a.rect(0, 89, W, 7, WS[2]); a.rect(0, 89, W, 1, WS[0]); a.rect(0, 96, W, 39, DKW);
  });
  P('fireplace', 'Stone fireplace with a hood', 'far', 'structures', F, (a) => {
    poly(a, [[28, 7], [78, 7], [92, 34], [14, 34]], LS[1]); a.line(28, 7, 14, 34, LS[0]); a.line(78, 7, 92, 34, LS[2]); a.line(77, 7, 91, 34, LS[2]);
    a.rect(23, 18, 62, 1, LS[2]); a.rect(18, 27, 72, 1, LS[2]); a.rect(40, 8, 1, 10, LS[2]); a.rect(66, 19, 1, 8, LS[2]); a.rect(34, 28, 1, 6, LS[2]);
    box(a, 10, 34, 86, 5, LS, 2, 1); a.rect(10, 34, 86, 1, hex('#f4ecdc'));
    a.rect(14, 39, 78, 57, LS[1]); a.rect(14, 39, 78, 1, LS[2]); a.rect(14, 40, 1, 56, LS[0]); a.rect(90, 40, 2, 56, LS[2]);
    for (let y = 48; y < 96; y++) for (let x = 26; x < 80; x++) { if (inArch(x, y, 28, 50, 50, 46)) a.put(x, y, !inArch(x - 2, y, 28, 50, 50, 46) || !inArch(x, y - 2, 28, 50, 50, 46) ? hex('#1c1020') : HOLE); else if (inArch(x, y, 26, 48, 54, 48)) a.put(x, y, LS[0]); }
    for (const [x, y, w] of [[40, 66, 9], [58, 70, 8], [48, 76, 10], [62, 60, 7]]) a.rect(x, y, w, 1, hex('#40283a'));
    for (const [x, y] of [[20, 58], [20, 74], [85, 64], [85, 82], [52, 43]]) a.rect(x - 3, y, 7, 1, LS[2]);
    a.rect(8, 94, 90, 2, LS[0]); a.rect(8, 96, 90, 2, LS[2]); a.rect(96, 94, 2, 2, LS[2]);
  });
  P('log-fire', 'Log fire, burning', 'far', 'lights', F, (a, f) => {
    a.rect(35, 82, 2, 12, IRON[2]); a.rect(69, 82, 2, 12, IRON[2]); a.put(35, 81, IRON[0]); a.put(69, 81, IRON[0]);
    fire(a, 37, 90, 32, 34, f, 1);
    a.rect(38, 91, 30, 3, BROWN[2]); a.rect(38, 91, 30, 1, BROWN[1]); a.rect(43, 88, 20, 3, BROWN[1]); a.rect(43, 88, 20, 1, BROWN[0]); a.rect(61, 89, 2, 2, hex('#f0762a')); a.rect(38, 92, 2, 2, hex('#f0762a'));
    for (let k = 0; k < 3; k++) { const p = ((f >> 1) + k * 5) % 15; if (p < 9) a.put(44 + k * 8 + [0, 1, 0, -1][p % 4], 64 - p * 2 + k * 3, p < 6 ? FL[1] : FL[2]); }
  }, [53, 94]);
  const shield = (cx, cy, C, em) => (a) => {
    const HW = [6, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4, 3, 2, 1, 0];
    HW.forEach((hw, j) => { a.rect(cx - hw, cy + j, hw * 2 + 1, 1, STEEL[j ? 1 : 0]); if (j && hw > 0) { a.rect(cx - hw + 1, cy + j, hw, 1, j === 1 ? C[0] : C[1]); a.rect(cx + 1, cy + j, hw - 1, 1, C[2]); a.put(cx, cy + j, C[1]); } a.put(cx + hw, cy + j, STEEL[2]); });
    if (em === 'chevron') for (let i = -3; i <= 3; i++) a.rect(cx + i, cy + 4 + Math.abs(i), 1, 2, GOLD[0]);
    else if (em === 'diamond') for (let j = -3; j <= 3; j++) a.rect(cx - (3 - Math.abs(j)), cy + 6 + j, (3 - Math.abs(j)) * 2 + 1, 1, GOLD[0]);
    else { a.rect(cx - 3, cy + 6, 7, 1, GOLD[0]); a.rect(cx, cy + 3, 1, 7, GOLD[0]); a.rect(cx - 1, cy + 5, 3, 3, GOLD[0]); }
  };
  P('shield-red', 'Wall shield, red with a gold chevron', 'far', 'decor', F, shield(53, 15, RED, 'chevron'), [53, 15]);
  P('shield-blue', 'Wall shield, blue with a gold diamond', 'far', 'decor', F, shield(116, 10, BLU, 'diamond'), [116, 10]);
  P('shield-green', 'Wall shield, green with a gold star', 'far', 'decor', F, shield(184, 10, GRN, 'star'), [184, 10]);
  P('tapestry', 'Tapestry of hills and a sun', 'far', 'decor', F, (a) => {
    a.rect(195, 12, 42, 2, DW[1]); a.rect(195, 12, 42, 1, DW[0]); a.rect(193, 11, 2, 4, GOLD[1]); a.rect(237, 11, 2, 4, GOLD[2]);
    a.rect(198, 14, 36, 57, RED[2]); a.rect(198, 14, 1, 57, RED[1]); a.rect(200, 16, 32, 53, GOLD[2]);
    a.rect(201, 17, 30, 51, hex('#f0d8a0')); a.rect(201, 17, 30, 12, hex('#f4c27a')); disc(a, 222, 28, 4, hex('#fff6c8'));
    poly(a, [[201, 46], [210, 38], [218, 44], [226, 36], [230, 40], [230, 67], [201, 67]], hex('#7ab07a'));
    poly(a, [[201, 56], [212, 50], [222, 56], [230, 52], [230, 67], [201, 67]], hex('#4c8a62'));
    a.rect(201, 62, 30, 6, hex('#2f6a52')); a.rect(204, 64, 8, 1, hex('#4c8a62')); a.rect(218, 65, 9, 1, hex('#4c8a62'));
    a.rect(208, 50, 2, 10, hex('#6a4430')); disc(a, 209, 46, 4, hex('#2f6a52')); a.rect(206, 44, 3, 1, hex('#7ab07a'));
    a.rect(198, 71, 36, 1, RED[2]); for (let x = 198; x < 234; x += 2) a.rect(x, 72, 1, 2, GOLD[1]);
    a.rect(232, 15, 2, 56, hex('#641a36'));
  });
  P('chandelier', 'Iron ring chandelier with candles, flickering', 'far', 'lights', F, (a, f) => {
    for (const x of [133, 150, 167]) for (let y = 6; y < 15; y += 2) a.put(x, y, IRON[2]);
    a.rect(127, 15, 47, 3, IRON[1]); a.rect(127, 15, 47, 1, IRON[0]); a.rect(127, 17, 47, 1, IRON[2]); a.rect(149, 18, 3, 2, IRON[2]);
    [130, 143, 156, 169].forEach((x, i) => candle(a, x, 14, 5, f, i));
  }, [150, 6]);
  P('hall-floor', 'Flagstone floor, warm grey', 'mid', 'floors', F, (a) => { floorRows(a, 96, T('#a89a90', '#887a72', '#685c5a'), 11); });
  P('long-bench', 'Long wooden bench', 'mid', 'furniture', F, (a) => { box(a, 104, 104, 92, 3, BROWN, 2, 1); a.rect(108, 107, 4, 15, BROWN[2]); a.rect(188, 107, 4, 15, BROWN[2]); a.rect(112, 113, 76, 2, BROWN[2]); });
  P('banquet-table', 'Long trestle table', 'front', 'furniture', F, (a) => {
    for (const cx of [54, 186]) { limb(a, cx, 94, cx - 9, 134, 5, BROWN[1]); limb(a, cx + 1, 94, cx + 10, 134, 5, BROWN[2]); a.rect(cx - 2, 94, 10, 5, BROWN[1]); }
    a.rect(52, 114, 142, 3, BROWN[1]); a.rect(52, 114, 142, 1, BROWN[0]); a.rect(52, 116, 142, 1, BROWN[2]);
    a.rect(24, 87, 194, 4, TB[0]); a.rect(24, 87, 194, 1, hex('#f8d4a0')); for (const x of [70, 118, 160, 200]) a.rect(x, 88, 1, 3, TB[1]);
    a.rect(24, 91, 194, 3, TB[1]); a.rect(24, 93, 194, 1, TB[2]); a.rect(216, 88, 2, 5, TB[2]); a.rect(27, 94, 188, 1, BROWN[2]);
  });
  P('roast-platter', 'Roast on a silver platter, steaming', 'front', 'props', F, (a, f) => {
    const RB = T('#f0b06a', '#c8763c', '#8e4826');
    ell(a, 96, 88, 14, 2, STEEL[1]); a.rect(84, 86, 25, 1, STEEL[0]); a.rect(86, 90, 21, 1, STEEL[2]);
    ell(a, 95, 82, 8, 4, RB[1]); a.rect(89, 79, 7, 1, RB[0]); a.rect(88, 80, 3, 1, RB[0]); a.rect(90, 86, 12, 1, RB[2]); a.rect(100, 83, 3, 3, RB[2]);
    disc(a, 104, 81, 2, RB[1]); a.put(103, 80, RB[0]); a.rect(106, 79, 2, 1, WAX[0]); a.put(108, 78, WAX[0]); disc(a, 103, 85, 2, RB[2]); a.rect(105, 86, 3, 1, WAX[0]);
    for (const [x, y] of [[84, 87], [86, 86], [108, 88], [83, 88]]) a.put(x, y, GRN[1]); a.put(85, 87, RED[0]);
    steam(a, 91, 75, f, 0); steam(a, 98, 74, f, 2);
  }, [96, 89]);
  P('fruit-bowl', 'Bowl of fruit', 'front', 'props', F, (a) => {
    const CE = T('#9adcd4', '#4aa49e', '#2c7076'), PU = T('#c09cf0', '#8052c8', '#54308e'), OR = T('#ffd07a', '#f09a36', '#b8641c');
    ball(a, 192, 80, 3, RED); a.put(192, 76, DW[2]); ball(a, 204, 80, 3, OR); ball(a, 198, 78, 3, GRN); a.put(198, 74, DW[2]); a.put(199, 73, GRN[1]);
    for (const [x, y] of [[207, 81], [209, 80], [208, 83], [210, 82], [211, 84], [209, 85]]) { a.rect(x, y, 2, 2, PU[1]); a.put(x, y, PU[0]); }
    [0, 0, 1, 2, 4, 6].forEach((k, j) => { const hw = 11 - k; a.rect(199 - hw, 83 + j, hw * 2 + 1, 1, j ? CE[1] : CE[0]); if (j) { a.rect(199 - hw, 83 + j, 2, 1, CE[0]); a.rect(199 + hw - 2, 83 + j, 3, 1, CE[2]); } });
    a.rect(195, 89, 9, 1, CE[2]); a.rect(192, 85, 12, 1, hex('#e8f8f4'));
  }, [199, 89]);
  P('candelabra', 'Gold candelabra, three candles flickering', 'front', 'lights', F, (a, f) => {
    a.rect(48, 88, 10, 2, GOLD[1]); a.rect(48, 88, 10, 1, GOLD[0]); a.rect(50, 87, 6, 1, GOLD[1]); a.rect(56, 89, 2, 1, GOLD[2]);
    a.rect(52, 70, 2, 17, GOLD[1]); a.rect(53, 70, 1, 17, GOLD[2]); a.rect(51, 78, 4, 2, GOLD[0]);
    a.rect(44, 73, 18, 2, GOLD[1]); a.rect(44, 73, 18, 1, GOLD[0]); a.rect(44, 69, 2, 4, GOLD[1]); a.rect(60, 69, 2, 4, GOLD[2]);
    for (const [x, y] of [[43, 68], [51, 66], [59, 68]]) { a.rect(x, y, 4, 1, GOLD[0]); a.put(x + 3, y, GOLD[2]); }
    a.rect(52, 67, 2, 3, GOLD[1]); candle(a, 44, 67, 6, f, 0); candle(a, 52, 65, 7, f, 1); candle(a, 60, 67, 6, f, 2);
  }, [53, 89]);
  P('hearth-glow', 'Firelight on the floor, flickering', 'light', 'lights', F, (a, f) => { const k = (f >> 2) % 4 === 2 ? 1 : 0; ell(a, 53, 104, 44 - k * 3, 6 - k, FL[1], 0.13); ell(a, 53, 102, 26, 3, FL[0], 0.13); }, [53, 104]);
  SCENES.push({ id: F, name: 'Banquet hall', kind: 'sets', w: W, h: H,
    spots: [{ name: 'Standing behind the table', pose: 'stand', x: 150, feet: 126, height: 96, behind: 'front' }, { name: 'Seated at the table', pose: 'sit', x: 150, feet: 104, height: 96, behind: 'front' }],
    parts: [
      at('hall-wall'), at('fireplace'), at('log-fire'), at('shield-red'), at('shield-blue'), at('shield-green'), at('tapestry'), at('chandelier'),
      at('hall-floor'), at('long-bench'),
      at('banquet-table'), put('roast-platter', 104, 89), put('gold-goblet', 128, 89), put('fruit-bowl', 180, 89), put('candelabra', 206, 89, 0.25),
      at('hearth-glow'), put('warm-halo', 206, 61, 0.25),
    ] });
}

// ================= tavern =================
{
  const F = 'st-tavern', PL = T('#e6cda0', '#ccae7e', '#a6885e'), FLW = T('#b09474', '#8c7258', '#6a5442'), BT = T('#f2c488', '#d99a5c', '#a86e3c'), WN = T('#b88456', '#94663c', '#6e482a'), DB = T('#7c4c32', '#5a3422', '#3c2218');
  P('tavern-wall', 'Tavern wall, plaster and timber', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, PL[1]);
    for (const [x, y] of [[60, 22], [126, 46], [208, 18], [150, 26], [16, 40]]) { a.rect(x, y, 4, 1, PL[2]); a.put(x + 4, y + 1, PL[2]); } for (const [x, y] of [[76, 42], [190, 52], [120, 16]]) a.rect(x, y, 5, 1, PL[0]);
    a.rect(0, 0, W, 7, DW[1]); a.rect(0, 6, W, 1, DW[2]);
    for (const x of [30, 98, 170, 236]) { a.rect(x, 7, 5, 57, DW[1]); a.rect(x, 7, 1, 57, DW[0]); a.rect(x + 4, 7, 1, 57, DW[2]); }
    a.rect(0, 64, W, 32, WN[1]); a.rect(0, 64, W, 2, WN[0]); a.rect(0, 66, W, 1, WN[2]); for (let x = 8; x < W; x += 14) a.rect(x, 67, 1, 26, WN[2]); a.rect(0, 93, W, 3, WN[2]);
    a.rect(0, 96, W, 39, FLW[2]);
  });
  P('mug-rail', 'Rail of hanging pewter mugs', 'far', 'decor', F, (a) => {
    a.rect(108, 12, 56, 2, DW[1]); a.rect(108, 12, 56, 1, DW[0]);
    for (let i = 0; i < 5; i++) { const x = 111 + i * 11; a.put(x + 2, 14, IRON[2]); a.rect(x, 15, 5, 6, STEEL[1]); a.rect(x, 15, 1, 6, STEEL[0]); a.rect(x + 4, 15, 1, 6, STEEL[2]); a.rect(x, 20, 5, 1, STEEL[2]); a.rect(x + 5, 17, 1, 2, STEEL[2]); }
  });
  P('hanging-lantern', 'Hanging iron lantern, flickering', 'far', 'lights', F, (a, f) => {
    const x = 56, lit = (f >> 2) % 5 !== 0;
    for (let y = 7; y < 12; y += 2) a.put(x, y, IRON[2]); a.rect(x - 1, 11, 3, 1, IRON[2]); a.rect(x - 3, 12, 7, 2, IRON[1]); a.rect(x - 3, 12, 7, 1, IRON[0]);
    a.rect(x - 3, 14, 7, 8, FL[1]); a.rect(x - 1, 16, 3, 4, lit ? FL[0] : FL[1]); a.rect(x - 2, 20, 5, 2, FL[2]);
    a.rect(x - 3, 14, 1, 8, IRON[2]); a.rect(x + 3, 14, 1, 8, IRON[2]); a.rect(x, 14, 1, 2, IRON[2]); a.rect(x - 3, 22, 7, 1, IRON[1]); a.rect(x - 1, 23, 3, 1, IRON[2]);
  }, [56, 7]);
  P('tavern-floor', 'Plank floor, dark oak', 'mid', 'floors', F, (a) => { floorRows(a, 96, FLW, 21, 44); });
  P('tavern-stair', 'Wooden stair with a handrail', 'mid', 'structures', F, (a) => {
    for (let i = 0; i < 7; i++) { const w = 31 - i * 5, y = 96 - i * 6; a.rect(0, y, w, 6, BROWN[1]); a.rect(0, y, w, 1, BROWN[0]); a.rect(w - 1, y + 1, 1, 5, BROWN[2]); a.rect(0, y + 5, w - 5, 1, BROWN[2]); }
    a.rect(0, 102, 31, 1, BROWN[2]);
    const rail = (x) => 72 - Math.round((30 - x) * 1.2);
    for (let x = 3; x < 28; x += 5) a.rect(x, rail(x), 1, 96 - Math.floor((30 - x) / 5) * 6 - rail(x), DW[2]);
    for (let x = 0; x <= 30; x++) { a.put(x, rail(x), DW[0]); a.put(x, rail(x) + 1, DW[1]); }
    a.rect(28, 70, 4, 26, DW[1]); a.rect(28, 70, 1, 26, DW[0]); a.rect(31, 70, 1, 26, DW[2]); ball(a, 29, 67, 2, DW);
  });
  P('bar-stool', 'Tall bar stool', 'mid', 'furniture', F, (a) => {
    limb(a, 51, 101, 48, 126, 2, BROWN[1]); limb(a, 60, 101, 63, 126, 2, BROWN[2]); a.rect(55, 101, 2, 22, BROWN[2]); a.rect(50, 114, 13, 1, BROWN[2]);
    a.rect(49, 98, 15, 3, BROWN[1]); a.rect(49, 98, 15, 1, hex('#e8b27a')); a.rect(62, 99, 2, 2, BROWN[2]); a.rect(50, 101, 13, 1, BROWN[2]);
  }, [56, 126]);
  P('barrel-end', 'Barrel, end on', 'mid', 'props', F, (a) => {
    const cx = 194, cy = 66, r = 14;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (d > r * r + r * 0.6) continue; a.put(cx + x, cy + y, d > 11.5 * 11.5 ? (x + y < -6 ? IRON[0] : x + y > 8 ? IRON[2] : IRON[1]) : (x === -6 || x === 0 || x === 6) ? BROWN[2] : x + y > 12 ? BROWN[2] : x + y < -11 ? hex('#e8b27a') : y < -8 ? BROWN[0] : BROWN[1]); }
    a.rect(cx - 1, cy - 6, 2, 2, DW[2]);
  }, [194, 66]);
  P('barrel-tap', 'Brass barrel tap, dripping', 'near', 'props', F, (a, f) => {
    a.rect(193, 70, 3, 2, GOLD[1]); a.put(193, 70, GOLD[0]); a.rect(194, 72, 2, 2, GOLD[2]); a.rect(192, 69, 5, 1, GOLD[1]);
    const p = (f >> 1) % 18; if (p < 4) a.put(194, 74 + p, hex('#e0a92e'));
  }, [194, 70]);
  P('bar-counter', 'Tavern bar, oak with iron bands', 'front', 'furniture', F, (a) => {
    a.rect(86, 85, 154, 50, DB[1]); a.rect(86, 85, 3, 50, DB[0]); for (let x = 110; x < W; x += 22) a.rect(x, 87, 1, 48, DB[2]); a.rect(86, 85, 154, 2, DB[2]);
    for (const y of [97, 123]) { a.rect(86, y, 154, 2, IRON[1]); a.rect(86, y, 154, 1, IRON[0]); for (let x = 98; x < W; x += 22) a.put(x, y + 1, IRON[2]); }
    a.rect(82, 78, 158, 4, BT[1]); a.rect(82, 78, 158, 1, BT[0]); for (const x of [128, 182, 220]) a.rect(x, 79, 1, 3, BT[2]); a.rect(82, 82, 158, 3, BT[2]); a.rect(82, 84, 158, 1, DB[2]);
  });
  P('ale-mug', 'Wooden mug with foam', 'front', 'props', F, (a, f) => {
    a.rect(103, 74, 6, 8, BROWN[1]); a.rect(103, 74, 1, 8, BROWN[0]); a.rect(108, 74, 1, 8, BROWN[2]); a.rect(103, 76, 6, 1, IRON[1]); a.rect(103, 80, 6, 1, IRON[1]);
    a.rect(109, 76, 2, 1, BROWN[2]); a.rect(110, 77, 1, 3, BROWN[2]); a.rect(109, 80, 2, 1, BROWN[2]);
    a.rect(102, 72, 8, 2, hex('#fff8e8')); a.rect(103, 71, 2, 1, hex('#ffffff')); a.rect(106, 71, 2, 1, hex('#ffffff')); a.rect(102, 74, 1, 2, hex('#fff8e8')); a.rect(108, 73, 2, 1, WAX[1]);
    const p = (f >> 3) % 4; if (p === 1) a.put(105, 70, hex('#ffffff')); if (p === 3) a.put(108, 70, hex('#ffffff'));
  }, [106, 81]);
  P('bread-cheese', 'Plate of bread and cheese', 'front', 'props', F, (a) => {
    const CR = T('#f0c27a', '#c88c44', '#905a28'), CH = T('#fff0a0', '#f4c846', '#c8962a');
    ell(a, 178, 81, 11, 1, STEEL[1]); a.rect(168, 80, 21, 1, STEEL[0]); a.rect(170, 82, 17, 1, STEEL[2]);
    ell(a, 174, 76, 5, 3, CR[1]); a.rect(170, 74, 7, 1, CR[0]); a.rect(171, 79, 8, 1, CR[2]); a.rect(172, 75, 1, 2, CR[0]); a.rect(175, 75, 1, 2, CR[0]); a.rect(177, 76, 1, 2, CR[2]);
    poly(a, [[180, 79], [188, 79], [188, 73]], CH[1]); a.line(180, 79, 188, 73, CH[0]); a.rect(188, 74, 1, 6, CH[2]); a.put(185, 77, CH[2]); a.put(187, 78, CH[2]); a.rect(181, 79, 8, 1, CH[2]);
  }, [178, 81]);
  P('bottle-candle', 'Candle in a green bottle, flickering', 'front', 'lights', F, (a, f) => {
    const GB = T('#8fd49a', '#3f8a5a', '#285c44');
    a.rect(89, 72, 6, 10, GB[1]); a.rect(89, 72, 1, 10, GB[0]); a.rect(94, 72, 1, 10, GB[2]); a.rect(89, 81, 6, 1, GB[2]); a.rect(90, 70, 4, 2, GB[1]); a.put(90, 70, GB[0]); a.rect(91, 66, 2, 4, GB[1]); a.put(91, 74, HLT); a.put(91, 75, HLT);
    a.put(90, 67, WAX[0]); a.put(93, 67, WAX[1]); a.put(93, 68, WAX[1]); a.put(90, 68, WAX[0]); a.put(90, 69, WAX[1]); a.rect(90, 65, 4, 1, WAX[0]);
    candle(a, 91, 64, 4, f, 2);
  }, [92, 81]);
  SCENES.push({ id: F, name: 'Tavern', kind: 'sets', w: W, h: H,
    spots: [{ name: 'Behind the bar', pose: 'stand', x: 140, feet: 126, height: 96, behind: 'front' }, { name: 'On the stool at the end of the bar', pose: 'sit', x: 56, feet: 98, height: 96, behind: 'front' }],
    parts: [
      at('tavern-wall'), at('mug-rail'), at('hanging-lantern'), put('hanging-lantern', 208, 7, 0.9),
      at('tavern-floor'), at('tavern-stair'), at('bar-stool'), put('barrel-end', 209, 41), at('barrel-end'), put('barrel-end', 224, 66), at('barrel-tap'),
      at('bar-counter'), at('bottle-candle'), at('ale-mug'), at('bread-cheese'),
      put('warm-halo', 56, 18), put('warm-halo', 208, 18, 0.9), put('warm-halo', 92, 58, 0.25),
    ] });
}

// ================= scholar's study =================
{
  const F = 'st-study', WL = T('#628e92', '#49737a', '#345860'), FLW = T('#8c6042', '#6c4730', '#4e3124'), DK = T('#b47a4c', '#8a5532', '#5e3620'), RED = T('#d8607a', '#a83550', '#741f3e');
  const COLS = [['#b8465a', '#de6c7c'], ['#3f68b8', '#74a4e6'], ['#3f8a5a', '#7fc88a'], ['#c89440', '#f0c878'], ['#6a4c8c', '#9a7cc0'], ['#8a4a2e', '#c07a4a'], ['#d8cdb4', '#f4ecd8']].map(([m, l]) => [hex(m), hex(l)]);
  P('study-wall', 'Study wall, teal over wood panels', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 5, DW[2]); a.rect(0, 5, W, 1, DW[1]); a.rect(0, 6, W, 1, WL[2]);
    for (let y = 16, r = 0; y < 60; y += 14, r++) for (let x = 12 + (r % 2) * 12; x < W; x += 24) { a.put(x, y, WL[0]); a.put(x - 1, y + 1, WL[2]); a.put(x + 1, y + 1, WL[2]); a.put(x, y + 2, WL[2]); }
    a.rect(0, 64, W, 32, DW[1]); a.rect(0, 64, W, 2, DW[0]); a.rect(0, 66, W, 1, DW[2]);
    for (let x = 6; x < W; x += 30) { a.rect(x, 71, 24, 1, DW[2]); a.rect(x, 71, 1, 19, DW[2]); a.rect(x, 90, 24, 1, DW[0]); a.rect(x + 23, 72, 1, 19, DW[0]); }
    a.rect(0, 93, W, 3, DW[2]); a.rect(0, 96, W, 39, FLW[2]);
  });
  P('night-window-sky', 'Night sky with a moon, seen through a window', 'sky', 'skies', F, (a, f) => {
    a.rect(156, 18, 30, 50, hex('#1e2c5c')); a.rect(156, 44, 30, 24, hex('#2c3e78')); a.rect(156, 60, 30, 8, hex('#3c5090'));
    disc(a, 176, 31, 5, hex('#fff6d8')); a.put(178, 30, hex('#d8d0b4')); a.put(175, 33, hex('#d8d0b4')); a.rect(173, 27, 3, 1, hex('#ffffff'));
    [[160, 24, 0], [166, 38, 2], [162, 52, 1], [181, 48, 3], [169, 21, 4], [183, 58, 2]].forEach(([x, y, k]) => { const on = ((f >> 3) + k) % 5; if (on !== 0) a.put(x, y, on === 2 ? hex('#ffffff') : hex('#a8b8e8')); });
    poly(a, [[156, 67], [156, 60], [164, 56], [172, 61], [180, 57], [185, 60], [185, 67]], hex('#141c40'));
  });
  P('study-window', 'Wooden window, four panes', 'far', 'windows', F, (a) => {
    for (let y = 15; y < 71; y++) for (let x = 153; x < 189; x++) { const inn = x >= 156 && x < 186 && y >= 18 && y < 68; if (!inn) a.put(x, y, x >= 186 ? DW[1] : y >= 68 ? DW[1] : DW[0]); else if (x === 156 || y === 18) a.put(x, y, DW[2]); else if (x === 170 || x === 171 || y === 42 || y === 43) a.put(x, y, x === 171 || y === 43 ? DW[1] : DW[0]); }
    a.rect(151, 71, 40, 2, hex('#c08858')); a.rect(152, 73, 38, 1, DW[2]); a.rect(189, 71, 2, 2, DW[1]); a.rect(153, 15, 36, 1, hex('#c08858'));
  });
  P('bookcase', 'Tall bookcase, full of books', 'mid', 'furniture', F, (a) => {
    const x = 2, y = 8, w = 58, h = 88;
    box(a, x, y, w, h, DW, 2, 0); a.rect(x - 1, y, w + 2, 3, DW[0]); a.rect(x - 1, y + 2, w + 2, 1, DW[2]); a.rect(x - 1, y + h - 5, w + 2, 5, DW[1]); a.rect(x - 1, y + h - 5, w + 2, 1, DW[0]); a.rect(x + w - 1, y + h - 4, 2, 4, DW[2]);
    for (let s = 0; s < 4; s++) {
      const top = y + 5 + s * 19; a.rect(x + 3, top, w - 6, 18, hex('#2a181e')); a.rect(x + 3, top, w - 6, 1, hex('#1c1016')); a.rect(x + 3, top + 18, w - 6, 1, DW[0]);
      let last = -1;
      for (let bx = x + 4; bx < x + w - 6;) {
        const k = hash(bx * 1.7 + s * 9, s + 3), bw = 2 + Math.floor(k * 3), bh = 10 + Math.floor(hash(bx, s * 5 + 1) * 6);
        if (hash(bx + 2, s + 11) > 0.9) { bx += 4; last = -1; continue; }
        let ci = Math.floor(hash(bx * 0.9 + 4, s * 3 + 2) * COLS.length); if (ci === last) ci = (ci + 1) % COLS.length; last = ci;
        const w2 = Math.min(bw, x + w - 4 - bx); a.rect(bx, top + 18 - bh, w2, bh, COLS[ci][0]); a.rect(bx, top + 18 - bh, 1, bh, COLS[ci][1]); if (w2 > 2) { a.put(bx + 1, top + 18 - bh + 2, GOLD[1]); if (k > 0.5) a.put(bx + 1, top + 14, GOLD[1]); }
        bx += w2;
      }
    }
  }, [2, 96]);
  P('study-floor', 'Plank floor with a red rug', 'mid', 'floors', F, (a) => {
    floorRows(a, 96, FLW, 41, 46);
    a.rect(10, 110, 220, 21, RED[1]); a.rect(10, 110, 220, 1, RED[0]); a.rect(13, 112, 214, 1, GOLD[1]); a.rect(13, 128, 214, 1, GOLD[1]); a.rect(13, 112, 1, 17, GOLD[1]); a.rect(226, 112, 1, 17, GOLD[1]); a.rect(10, 130, 220, 1, RED[2]);
    for (let x = 10; x < 230; x += 3) { a.put(x, 109, WAX[1]); a.put(x, 131, WAX[1]); }
  });
  P('floor-globe', 'Globe on a stand, turning', 'mid', 'props', F, (a, f) => {
    const cx = 78, cy = 72, OC = T('#9ad8ee', '#4a9aca', '#2f6a9e');
    a.rect(72, 100, 13, 2, DW[1]); a.rect(72, 100, 13, 1, DW[0]); a.rect(74, 99, 9, 1, DW[1]); a.rect(77, 85, 3, 14, DW[1]); a.rect(77, 85, 1, 14, DW[0]); a.rect(76, 90, 5, 2, DW[0]);
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const d = x * x + y * y; if (d >= 132 && d <= 172 && !(x > 4 && y < -4)) a.put(cx + x, cy + y, x + y < -4 ? GOLD[0] : x + y > 8 ? GOLD[2] : GOLD[1]); }
    ball(a, cx, cy, 10, OC);
    const s = (f >> 3) % 48;
    for (const [u, v, w, h] of [[2, -6, 7, 4], [5, -2, 5, 6], [7, 4, 3, 3], [18, -7, 5, 3], [21, -2, 8, 6], [24, 4, 4, 3], [35, -4, 6, 3], [39, 1, 3, 5], [44, -7, 3, 2]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = ((u + i - s + 96) % 48) - 12, dy = v + j; if (Math.abs(dx) <= 10 && dx * dx + dy * dy <= 94) a.put(cx + dx, cy + dy, dx + dy > 6 ? hex('#3f8a5a') : dx + dy < -8 ? hex('#c4f0a8') : hex('#7fc88a')); }
    a.rect(cx - 1, cy - 14, 2, 2, GOLD[0]); a.rect(cx - 1, cy + 12, 2, 2, GOLD[2]);
  }, [78, 102]);
  P('wing-chair', 'Leather wing chair', 'mid', 'furniture', F, (a) => {
    const LE = T('#c86a50', '#9a4434', '#682c28');
    a.rect(104, 108, 3, 16, DW[2]); a.rect(133, 108, 3, 16, DW[2]);
    a.rect(106, 66, 28, 2, LE[1]); a.rect(106, 66, 28, 1, LE[0]); box(a, 104, 68, 32, 38, LE, 2, 0); a.rect(104, 68, 1, 38, LE[0]);
    a.rect(100, 72, 4, 34, LE[1]); a.rect(100, 72, 1, 34, LE[0]); a.rect(136, 72, 4, 34, LE[2]); a.rect(101, 71, 3, 1, LE[0]); a.rect(136, 71, 3, 1, LE[1]);
    for (const [x, y] of [[112, 74], [127, 74], [120, 82], [112, 90], [127, 90]]) { a.put(x, y, LE[2]); a.put(x - 1, y - 1, LE[0]); }
    a.rect(100, 104, 40, 4, LE[1]); a.rect(100, 104, 40, 1, LE[0]); a.rect(100, 107, 40, 1, LE[2]);
  });
  P('writing-desk', 'Heavy writing desk with drawers', 'front', 'furniture', F, (a) => {
    a.rect(94, 94, 52, 36, DK[2]); a.rect(94, 94, 52, 3, hex('#43241a')); a.rect(98, 100, 44, 1, hex('#43241a')); a.rect(98, 100, 1, 26, hex('#43241a')); a.rect(98, 126, 44, 1, DK[1]); a.rect(141, 101, 1, 26, DK[1]);
    for (const x of [46, 146]) {
      box(a, x, 94, 48, 41, DK, 2, 0); a.rect(x, 94, 48, 2, DK[2]); a.rect(x, 96, 1, 39, DK[0]);
      for (const y of [100, 118]) { a.rect(x + 4, y, 40, 1, DK[2]); a.rect(x + 4, y, 1, 14, DK[2]); a.rect(x + 4, y + 13, 40, 1, DK[0]); a.rect(x + 43, y + 1, 1, 13, DK[0]); a.rect(x + 22, y + 6, 4, 2, GOLD[1]); a.put(x + 22, y + 6, GOLD[0]); a.put(x + 25, y + 7, GOLD[2]); }
    }
    a.rect(42, 87, 156, 4, DK[0]); a.rect(42, 87, 156, 1, hex('#dca672')); a.rect(42, 91, 156, 3, DK[1]); a.rect(42, 93, 156, 1, DK[2]); a.rect(196, 88, 2, 5, DK[2]);
    a.rect(60, 88, 120, 3, hex('#3f8a5a')); a.rect(60, 88, 120, 1, hex('#5cae74')); a.rect(178, 89, 2, 2, hex('#285c44'));
  });
  P('open-book', 'Open book, a page turning', 'front', 'props', F, (a, f) => {
    a.rect(103, 90, 35, 1, RED[2]); a.rect(103, 89, 1, 1, RED[1]); a.rect(137, 89, 1, 1, RED[2]);
    a.rect(104, 85, 16, 5, WAX[0]); a.rect(120, 85, 17, 5, WAX[0]); a.rect(104, 89, 33, 1, WAX[1]); a.rect(119, 85, 2, 5, WAX[2]); a.rect(104, 85, 15, 1, hex('#ffffff')); a.rect(121, 85, 16, 1, hex('#ffffff'));
    for (const [x, y, w] of [[106, 86, 10], [106, 88, 8], [123, 86, 11], [123, 88, 7]]) a.rect(x, y, w, 1, hex('#b0a690'));
    const p = f % 72; if (p < 20) { const [x, y] = [[134, 82], [130, 78], [120, 76], [110, 78], [106, 82]][p >> 2]; a.line(120, 85, x, y, hex('#ffffff')); a.line(120, 86, x, y + 1, WAX[1]); }
  }, [120, 90]);
  P('quill-inkwell', 'Quill in an inkwell', 'front', 'props', F, (a, f) => {
    const s = (f >> 4) % 2;
    for (let i = 0; i <= 16; i++) { const x = 153 + Math.round(i * 0.5) + (i > 8 ? s : 0), y = 85 - i; a.put(x, y, WAX[1]); if (i > 5) { a.put(x - 1, y, hex('#ffffff')); if (i < 15) a.put(x - 2, y + 1, hex('#ffffff')); a.put(x + 1, y, WAX[1]); if (i > 7 && i < 14) a.put(x + 2, y + 1, WAX[2]); } }
    a.rect(149, 85, 8, 5, hex('#2c2c48')); a.rect(149, 85, 8, 1, IRON[0]); a.rect(150, 86, 1, 3, IRON[0]); a.rect(156, 86, 1, 4, hex('#1a1a2c')); a.rect(148, 90, 10, 1, hex('#1a1a2c'));
  }, [153, 90]);
  P('desk-candle', 'Candle in a brass holder, flickering', 'front', 'lights', F, (a, f) => {
    a.rect(58, 89, 10, 1, GOLD[1]); a.rect(58, 89, 4, 1, GOLD[0]); a.rect(59, 90, 8, 1, GOLD[2]); a.rect(68, 88, 2, 1, GOLD[1]); a.put(70, 87, GOLD[1]); a.put(69, 86, GOLD[2]);
    a.rect(61, 87, 4, 2, GOLD[1]); candle(a, 62, 86, 8, f, 1);
  }, [63, 90]);
  P('book-stack', 'Stack of three books', 'front', 'props', F, (a) => {
    const bk = (x, y, w, [m, l]) => { a.rect(x, y, w, 4, m); a.rect(x, y, w, 1, l); a.rect(x + w - 3, y + 1, 3, 2, WAX[0]); a.put(x + w - 1, y + 1, WAX[1]); a.rect(x + 3, y + 1, 1, 3, GOLD[1]); a.rect(x, y + 3, w, 1, hex('#1c1016'), 0.35); };
    bk(166, 86, 23, COLS[1]); bk(168, 82, 20, COLS[0]); bk(167, 78, 17, COLS[2]);
  }, [177, 90]);
  P('moonbeam', 'Moonlight through the window with dust', 'light', 'lights', F, (a, f) => {
    poly(a, [[158, 20], [184, 20], [150, 134], [98, 134]], hex('#cfe0ff'), 0.08);
    for (const [x, y, k] of [[160, 50, 0], [150, 76, 2], [140, 100, 1], [128, 120, 3], [156, 62, 4]]) if (((f >> 3) + k) % 5 < 2) a.put(x - (((f >> 3) + k) % 2), y, hex('#ffffff'), 0.55);
  });
  P('fireside-glow', 'Glow from a fire off to the left, flickering', 'light', 'lights', F, (a, f) => {
    const k = (f >> 2) % 4 === 1 ? 1 : 0; ell(a, 0, 116, 64 - k * 4, 17 - k, FL[1], 0.13); ell(a, 0, 118, 36, 9, FL[0], 0.12);
  });
  SCENES.push({ id: F, name: "Scholar's study", kind: 'sets', w: W, h: H,
    spots: [{ name: 'Sitting at the desk', pose: 'sit', x: 120, feet: 104, height: 96, behind: 'front' }],
    parts: [
      at('study-wall'), at('night-window-sky'), at('study-window'),
      at('study-floor'), at('bookcase'), put('bookcase', 194, 96), at('floor-globe'), at('wing-chair'),
      at('writing-desk'), put('desk-candle', 52, 90), at('open-book'), at('quill-inkwell'), at('book-stack'),
      at('moonbeam'), at('fireside-glow'), put('warm-halo', 52, 75, 0.3),
    ] });
}

// ================= blacksmith's forge =================
{
  const F = 'st-forge', WS = T('#9a909e', '#786e80', '#5a5066'), DKW = hex('#3e3648'), BR = T('#cc8262', '#a05842', '#703a34'), LST = T('#cfc5cf', '#a89dac', '#7c7288');
  const AN = T('#98a0b8', '#626a86', '#3e425c'), WTR = T('#b4e4f4', '#4ea6d2', '#2f74a8');
  P('forge-wall', 'Forge wall, smoky stone under a beam', 'sky', 'walls', F, (a) => {
    a.rect(0, 0, W, H, WS[1]); blocks(a, 0, 7, W, 84, WS[2], WS[0], 14);
    a.rect(0, 0, W, 6, DW[2]); a.rect(0, 5, W, 1, hex('#2e1a14')); a.rect(0, 6, W, 1, WS[2]); a.rect(0, 89, W, 7, WS[2]); a.rect(0, 89, W, 1, WS[0]); a.rect(0, 96, W, 39, DKW);
  });
  P('tool-rack', 'Wall rack of smithing tools', 'far', 'decor', F, (a) => {
    a.rect(160, 26, 60, 3, DW[1]); a.rect(160, 26, 60, 1, DW[0]); a.rect(160, 29, 60, 1, WS[2]);
    for (const x of [168, 183, 197, 210]) a.put(x, 27, IRON[2]);
    a.line(168, 29, 165, 52, IRON[1]); a.line(168, 29, 171, 52, IRON[2]); a.rect(167, 36, 3, 2, IRON[0]); a.rect(164, 52, 2, 2, IRON[1]); a.rect(171, 52, 2, 2, IRON[2]);
    box(a, 178, 30, 11, 6, STEEL, 2, 1); a.rect(182, 36, 3, 18, BROWN[1]); a.rect(182, 36, 1, 18, BROWN[0]); a.rect(184, 37, 1, 17, BROWN[2]);
    a.rect(196, 29, 3, 17, STEEL[1]); a.rect(196, 29, 1, 17, STEEL[0]); a.rect(198, 30, 1, 16, STEEL[2]); a.rect(195, 46, 5, 7, BROWN[1]); a.rect(195, 46, 1, 7, BROWN[0]); a.rect(199, 47, 1, 6, BROWN[2]);
    for (let y = -5; y <= 6; y++) for (let x = -5; x <= 5; x++) { const d = x * x + y * y; if (d >= 12 && d <= 32 && !(y > 2 && Math.abs(x) < 3)) a.put(210 + x, 35 + y, x + y < -2 ? STEEL[0] : x + y > 4 ? STEEL[2] : STEEL[1]); }
  });
  P('forge-floor', 'Packed stone floor with ash', 'mid', 'floors', F, (a) => {
    floorRows(a, 96, T('#8a7d80', '#6a5e64', '#4c424c'), 31, 40);
    a.rect(6, 100, 66, 2, hex('#4c424c')); a.rect(14, 102, 40, 1, hex('#4c424c')); for (const [x, y] of [[80, 104], [60, 108], [92, 100]]) a.rect(x, y, 3, 1, hex('#3a3240'));
  });
  P('furnace', 'Brick furnace with a hood', 'mid', 'structures', F, (a, f) => {
    poly(a, [[22, 0], [52, 0], [72, 50], [4, 50]], BR[1]); a.line(22, 0, 4, 50, BR[0]); a.line(52, 0, 72, 50, BR[2]); a.line(51, 0, 71, 50, BR[2]);
    for (const [x, y, w] of [[20, 12, 30], [16, 24, 40], [11, 36, 52]]) a.rect(x, y, w, 1, BR[2]); for (const [x, y] of [[34, 1], [28, 13], [44, 13], [36, 25], [24, 37], [48, 37]]) a.rect(x, y, 1, 11, BR[2]);
    box(a, 2, 50, 72, 5, LST, 2, 1);
    a.rect(4, 55, 68, 43, BR[1]); blocks(a, 4, 55, 68, 42, BR[2], BR[0], 4, 12, 6, 0.32); a.rect(4, 55, 1, 43, BR[0]); a.rect(70, 55, 2, 43, BR[2]); a.rect(4, 55, 68, 1, BR[2]);
    for (let y = 56; y < 90; y++) for (let x = 14; x < 62; x++) { if (inArch(x, y, 16, 58, 44, 30)) a.put(x, y, y > 82 ? hex('#8c2a26') : !inArch(x - 2, y, 16, 58, 44, 30) || !inArch(x, y - 2, 16, 58, 44, 30) ? hex('#241018') : hex('#4a1a20')); else if (inArch(x, y, 14, 56, 48, 32)) a.put(x, y, LST[1]); }
    a.rect(12, 88, 52, 3, LST[1]); a.rect(12, 88, 52, 1, LST[0]); a.rect(62, 89, 2, 2, LST[2]);
    for (let x = 18; x < 58; x += 3) a.rect(x, 85 + (x % 2), 2, 2, ((x / 3 + (f >> 3)) | 0) % 3 ? hex('#f0762a') : FL[1]);
    a.rect(2, 97, 72, 2, LST[2]);
  });
  P('forge-fire', 'Forge flames and sparks', 'mid', 'lights', F, (a, f) => {
    fire(a, 22, 85, 32, 18, f, 3);
    for (let k = 0; k < 4; k++) { const p = ((f >> 1) + k * 4) % 16; if (p < 11) a.put(26 + k * 8 + [0, 1, 0, -1][p % 4], 62 - p * 3 + k * 2, p < 6 ? FL[0] : p < 9 ? FL[1] : FL[2]); }
  }, [38, 85]);
  P('bellows', 'Leather bellows on a stand, pumping', 'mid', 'props', F, (a, f) => {
    const LE = T('#d0a070', '#a07248', '#6c4a32'), open = [11, 9, 6, 9][(f >> 3) % 4];
    a.rect(81, 83, 2, 15, DW[2]); a.rect(95, 83, 2, 15, DW[2]); a.rect(79, 97, 6, 1, DW[2]); a.rect(93, 97, 6, 1, DW[2]);
    poly(a, [[78, 81], [101, 81], [101, 81 - open], [78, 79]], LE[1]);
    for (let x = 83; x < 101; x += 5) a.line(x, 81, x, 80 - Math.round(open * (x - 78) / 23), LE[2]);
    a.rect(72, 79, 7, 2, IRON[1]); a.rect(72, 79, 7, 1, IRON[0]);
    a.rect(76, 81, 26, 2, DW[1]); a.rect(76, 81, 26, 1, DW[0]);
    limb(a, 76, 77, 101, 79 - open, 1, DW[0]); limb(a, 76, 78, 101, 80 - open, 1, DW[1]); a.rect(101, 79 - open, 7, 2, DW[1]); a.rect(101, 79 - open, 7, 1, DW[0]); a.rect(107, 78 - open, 2, 4, DW[2]);
  }, [88, 98]);
  P('water-trough', 'Quenching trough', 'mid', 'props', F, (a, f) => {
    box(a, 168, 100, 58, 16, DW, 2, 2); a.rect(168, 100, 58, 1, hex('#c08858')); a.rect(170, 101, 54, 3, WTR[1]); a.rect(170, 103, 54, 1, WTR[2]);
    for (const [x, w, k] of [[174, 8, 0], [192, 10, 1], [210, 7, 2]]) a.rect(x + ((((f >> 3) + k) % 3) - 1) * 2, 101, w, 1, WTR[0]);
    for (const x of [180, 212]) { a.rect(x, 104, 2, 12, IRON[1]); a.rect(x, 104, 1, 12, IRON[0]); } for (const x of [192, 202]) a.rect(x, 105, 1, 9, DW[2]);
    a.rect(170, 116, 4, 3, DW[2]); a.rect(220, 116, 4, 3, DW[2]);
  });
  P('quench-steam', 'Steam rising in wisps', 'near', 'weather', F, (a, f) => { steam(a, 188, 98, f, 0, 6); steam(a, 197, 97, f, 1, 8); steam(a, 206, 98, f, 2, 5); }, [197, 99]);
  P('anvil-block', 'Anvil on a wooden block', 'front', 'furniture', F, (a) => {
    a.rect(106, 106, 36, 29, BROWN[1]); a.rect(106, 106, 3, 29, BROWN[0]); a.rect(138, 106, 4, 29, BROWN[2]); for (const x of [116, 125, 132]) a.rect(x, 109, 1, 26, BROWN[2]); a.rect(120, 118, 1, 10, BROWN[0]);
    a.rect(106, 103, 36, 3, hex('#e8b882')); a.rect(112, 104, 24, 1, BROWN[0]); a.rect(106, 106, 36, 1, BROWN[2]);
    a.rect(106, 116, 36, 2, IRON[1]); a.rect(106, 116, 36, 1, IRON[0]); a.rect(138, 116, 4, 2, IRON[2]);
    a.rect(106, 98, 38, 5, AN[1]); a.rect(106, 98, 38, 1, AN[0]); a.rect(140, 99, 4, 4, AN[2]); a.rect(106, 102, 38, 1, AN[2]);
    a.rect(112, 91, 26, 7, AN[1]); a.rect(134, 91, 4, 7, AN[2]); a.rect(109, 96, 3, 2, AN[1]); a.rect(138, 96, 3, 2, AN[2]); a.rect(112, 91, 1, 7, AN[0]);
    a.rect(100, 84, 50, 3, AN[0]); a.rect(100, 84, 50, 1, hex('#c4cadc')); a.rect(100, 87, 50, 4, AN[1]); a.rect(146, 87, 4, 4, AN[2]); a.rect(100, 90, 50, 1, AN[2]);
    poly(a, [[100, 84], [100, 90], [94, 89], [88, 86], [88, 85], [94, 84]], AN[1]); a.rect(90, 84, 10, 1, AN[0]); a.rect(92, 88, 8, 1, AN[2]); a.rect(97, 89, 3, 1, AN[2]);
    a.rect(142, 85, 2, 1, AN[2]);
  });
  P('smith-hammer', 'Smith\'s hammer, resting', 'front', 'props', F, (a) => {
    a.rect(146, 80, 19, 2, BROWN[1]); a.rect(146, 80, 19, 1, BROWN[0]); a.rect(163, 80, 2, 2, BROWN[2]);
    box(a, 139, 75, 7, 9, STEEL, 2, 1); a.rect(139, 75, 2, 9, STEEL[0]);
  }, [141, 83]);
  P('hot-blade', 'Glowing blade held in tongs', 'front', 'props', F, (a, f) => {
    const hot = (f >> 3) % 4;
    a.line(119, 82, 133, 80, IRON[1]); a.line(119, 83, 133, 85, IRON[2]); a.rect(115, 81, 5, 3, IRON[1]); a.rect(115, 81, 5, 1, IRON[0]); a.put(121, 82, IRON[0]);
    a.rect(93, 82, 23, 2, FL[2]); a.rect(93, 82, 15 - (hot === 3 ? 3 : 0), 2, FL[1]); a.rect(93, 82, 8 + (hot === 1 ? 3 : 0), 1, FL[0]); a.rect(110, 82, 6, 2, hex('#c03a28')); a.put(92, 83, FL[1]); a.put(91, 83, FL[2]);
    if (hot === 0) { a.put(98, 79, FL[0]); a.put(104, 80, FL[1]); } if (hot === 2) { a.put(95, 78, FL[1]); a.put(101, 77, FL[0]); }
  }, [104, 83]);
  P('water-bucket', 'Wooden bucket of water', 'front', 'props', F, (a, f) => {
    for (let i = 0; i <= 9; i++) { a.put(187 + i, 112 - Math.round(Math.sqrt(81 - (9 - i) * (9 - i)) * 0.9), IRON[1]); a.put(205 - i, 112 - Math.round(Math.sqrt(81 - (9 - i) * (9 - i)) * 0.9), IRON[2]); }
    for (let j = 0; j < 22; j++) { const hw = 10 - Math.floor(j / 8); a.rect(196 - hw, 113 + j, hw * 2 + 1, 1, BROWN[1]); a.rect(196 - hw, 113 + j, 2, 1, BROWN[0]); a.rect(196 + hw - 2, 113 + j, 3, 1, BROWN[2]); }
    for (const x of [191, 196, 201]) a.rect(x, 115, 1, 20, BROWN[2]);
    for (const y of [117, 129]) { const hw = 10 - Math.floor((y - 113) / 8); a.rect(196 - hw, y, hw * 2 + 1, 2, IRON[1]); a.rect(196 - hw, y, hw * 2 + 1, 1, IRON[0]); }
    a.rect(186, 111, 21, 2, hex('#e8b882')); a.rect(188, 111, 17, 1, WTR[1]); a.rect(190 + ((f >> 3) % 3) * 3, 111, 4, 1, WTR[0]); a.rect(205, 111, 2, 2, BROWN[1]);
  }, [196, 134]);
  P('furnace-glow', 'Furnace light on the floor, flickering', 'light', 'lights', F, (a, f) => { const k = (f >> 2) % 4 === 2 ? 1 : 0; ell(a, 40, 105, 46 - k * 3, 7 - k, FL[1], 0.13); ell(a, 38, 103, 26, 3, FL[0], 0.13); }, [38, 105]);
  SCENES.push({ id: F, name: "Blacksmith's forge", kind: 'sets', w: W, h: H,
    spots: [{ name: 'Standing at the anvil', pose: 'stand', x: 140, feet: 126, height: 96, behind: 'front' }],
    parts: [
      at('forge-wall'), at('tool-rack', 12),
      at('forge-floor'), at('furnace'), at('forge-fire'), at('bellows'), at('water-trough', 6), at('quench-steam', 6),
      at('anvil-block', 16), at('hot-blade', 16), at('smith-hammer', 16), put('water-bucket', 88, 134),
      at('furnace-glow'),
    ] });
}

export const PIECES = PARTS;

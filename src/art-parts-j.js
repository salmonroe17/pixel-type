// Six of the studio stages in art-rooms-a.js, pulled apart into pieces: the cork board, the
// blueprint wall, the neon corner, the grid floor, the podium and the monitor wall.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists, back to front, where
// each piece sits so that stacking them gives the original picture again.
// A scene entry may carry `df`: the piece is drawn that many frames ahead, so that one piece
// placed twice can blink on a different beat. placeAt(entry, t) answers where and when.
import { Art, hex, hash, ART_FPS, HLT } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const WHITE = hex('#ffffff');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
// Drawing stops at the frame's edge unless the piece clears `clip` (a plant that runs past the
// edge is kept whole, so it can be used anywhere).
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; this.clip = [0, 0, W - 1, H - 1]; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (k && (x < k[0] || y < k[1] || x > k[2] || y > k[3])) return; super.put(x - this.ox, y - this.oy, c, a); }
}
const twin = (a) => { const b = new Off(a.w, a.h, a.ox, a.oy); b.clip = a.clip; return b; };
// clear whatever `fn` would have drawn
const erase = (a, fn) => { const b = twin(a); fn(b); for (let i = 3; i < b.px.length; i += 4) if (b.px[i]) a.px.fill(0, i - 3, i + 1); };

// ---------- the shared shapes, copied from art-rooms-a.js ----------
const dz = (a, x, y, w, h, c, ph = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + y + j + ph) & 1) a.put(x + i, y + j, c); };
const quad = (a, y0, l0, r0, y1, l1, r1, c, dither) => {
  for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0), l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k); for (let x = l; x <= r; x++) if (!dither || ((x + y) & 1)) a.put(x, y, c); }
};
const disc = (a, cx, cy, rx, ry, c, dither) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1 && (!dither || ((cx + x + cy + y) & 1))) a.put(cx + x, cy + y, c); };
// a string of little lights that take turns being lit
function fairy(a, x0, x1, y, sag, f, cols, wire, off) {
  for (let x = x0; x <= x1; x++) { const u = (x - x0) / (x1 - x0), yy = y + Math.round(sag * 4 * u * (1 - u)); a.put(x, yy, wire); if ((x - x0) % 9 === 4) { const i = Math.floor((x - x0) / 9), on = (i + (f >> 3)) % 3 !== 0; a.rect(x, yy + 1, 2, 2, on ? cols[i % cols.length] : off); } }
}
// a dark leafy plant for the foreground corner
function fgLeaves(a, x, y, c, flip = 1) { for (const [dx, dy, r] of [[2, -26, 9], [16, -14, 8], [-6, -10, 7], [26, 0, 7], [8, 2, 8]]) { disc(a, x + flip * dx, y + dy, r, Math.round(r * 0.6), c); a.line(x + flip * dx, y + dy, x + flip * 6, y + 18, c); a.line(x + flip * dx + 1, y + dy, x + flip * 6 + 1, y + 18, c); } }
// a shape painted on its own layer, then given a lighter rim along its top and left edges
function rimmed(a, rim, draw) {
  const s = twin(a); draw(s); a.px.set(s.px);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (x + s.ox >= 1 && y + s.oy >= 1 && s.has(x, y) && (!s.has(x, y - 1) || !s.has(x - 1, y))) a.put(x + s.ox, y + s.oy, rim);
}

// ---------- the list ----------
// Each piece's box in its scene: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'cork-wall': [0, 0, 240, 135], 'cork-board': [18, 12, 206, 106], 'note-yellow': [28, 21, 21, 20], 'note-pink': [52, 25, 17, 16], 'note-white': [190, 21, 23, 28], 'note-green': [186, 79, 27, 22], 'pinned-photo': [30, 73, 27, 26], 'red-string': [61, 24, 128, 11], 'cork-fairy-lights': [0, 2, 240, 9], 'cork-desk-edge': [0, 124, 240, 11], 'pencil-pot': [20, 95, 16, 29], 'dark-desk-lamp': [198, 96, 25, 28], 'blueprint-wall': [0, 0, 240, 135], 'drafted-wheel': [18, 17, 46, 46], 'drafted-block': [168, 74, 65, 35], 'dimension-line': [168, 112, 51, 5], 'title-box': [176, 12, 54, 18], 'marching-dashes': [60, 39, 100, 46], 'cross-cursor': [157, 81, 7, 7], 'drawing-table-edge': [0, 118, 151, 17], 'rolled-plan-short': [10, 106, 44, 6], 'rolled-plan-long': [24, 111, 52, 6], 'set-square': [84, 96, 25, 22], 'neon-walls': [0, 0, 240, 135], 'neon-floor': [0, 93, 240, 42], 'pink-wall-glow': [12, 12, 57, 69], 'pink-floor-glow': [7, 115, 63, 15], 'blue-wall-glow': [98, 21, 77, 63], 'blue-floor-glow': [103, 106, 71, 13], 'corner-floor-lines': [0, 101, 240, 34], 'neon-ring': [27, 24, 27, 77], 'neon-triangle': [111, 25, 51, 49], 'neon-power-box': [160, 74, 12, 24], 'dark-stool': [171, 95, 33, 33], 'dark-tall-plant': [200, 62, 40, 73], 'grid-sky': [0, 0, 240, 135], 'grid-stars': [6, 0, 228, 34], 'slit-sun': [98, 48, 45, 30], 'grid-far-hills': [0, 62, 240, 17], 'neon-grid-floor': [0, 78, 240, 57], 'dark-pylon': [1, 67, 19, 68], 'podium-wall': [0, 0, 240, 135], 'crossing-spotlights': [30, 0, 181, 98], 'podium-floor': [0, 98, 240, 37], 'podium-step-2': [66, 76, 36, 24], 'podium-step-1': [102, 62, 38, 38], 'podium-step-3': [140, 84, 36, 18], 'podium-shadow': [70, 100, 112, 6], 'podium-base': [62, 98, 118, 2], 'falling-paper': [42, 0, 147, 91], 'tub-plant-left': [-5, 81, 47, 54], 'tub-plant-right': [198, 81, 47, 54], 'control-room-wall': [0, 0, 240, 135], 'control-room-floor': [0, 104, 240, 31], 'monitor-backing': [14, 12, 216, 86], 'monitor-blank': [16, 12, 40, 26], 'monitor-prompt': [16, 12, 40, 26], 'monitor-colour-bars': [16, 12, 40, 26], 'monitor-static': [16, 12, 40, 26], 'control-desk-edge': [0, 118, 240, 17], 'control-console': [24, 110, 79, 9], 'dark-chair-back': [150, 92, 33, 43] };

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'pj-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
// a scene entry: the piece where it was drawn, or moved by (dx, dy), or drawn `df` frames ahead
const at = (id, dx = 0, dy = 0, df = 0) => { const b = BOX[id] || FULL, e = { part: 'pj-' + id, x: b[0] + dx, y: b[1] + dy }; if (df) e.df = df; return e; };

export const SCENES = [];

// ================= cork board =================
{
  const S = 'ra-cork-board', WL = C('a8d4d8 88bcc4 689ca8'), FG = hex('#243040'), CK = C('e8b878 d49c58 b07c3c'), WD = C('fff4e0 f0dcc0 c0a888'), SH = hex('#70a4b0');
  P('cork-wall', 'Pale teal wall', 'sky', 'walls', S, (a) => { a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 3, WL[2]); });
  P('cork-board', 'Cork board in a pale wood frame', 'far', 'decor', S, (a) => {
    a.rect(24, 18, 200, 100, SH); a.rect(18, 12, 204, 100, WD[1]); a.rect(18, 12, 204, 1, WD[0]); a.rect(220, 13, 2, 99, WD[2]); a.rect(18, 110, 204, 2, WD[2]);
    a.rect(22, 16, 196, 92, CK[1]); a.rect(22, 16, 196, 1, CK[2]); a.rect(22, 16, 1, 92, CK[2]);
    for (const [x, y] of [[60, 30], [140, 24], [96, 70], [176, 84], [44, 92], [124, 100], [200, 44], [84, 48]]) { a.put(x, y, CK[2]); a.put(x + 1, y, CK[0]); }   // flecks of cork
  });
  const note = (id, name, x, y, w, h, c, d, pin) => P(id, name, 'far', 'decor', S, (a) => { a.rect(x + 1, y + 1, w, h, CK[2]); a.rect(x, y, w, h, c); for (let i = 0; i < 3 && i * 3 + 5 < h; i++) a.rect(x + 2, y + 4 + i * 3, w - 4 - (i & 1) * 3, 1, d); a.rect(x + (w >> 1) - 1, y - 1, 2, 2, pin); a.put(x + (w >> 1) - 1, y - 1, WHITE); });
  note('note-yellow', 'Pinned note, yellow', 28, 22, 20, 18, hex('#fff08a'), hex('#c8a83a'), hex('#e0405a'));
  note('note-pink', 'Pinned note, pink', 52, 26, 16, 14, hex('#ffb0c8'), hex('#c0607a'), hex('#4a8ad0'));
  note('note-white', 'Pinned sheet, white', 190, 22, 22, 26, WHITE, hex('#a8b4c0'), hex('#e0405a'));
  note('note-green', 'Pinned note, green', 186, 80, 26, 20, hex('#a0e8c0'), hex('#4aa878'), hex('#ffd04a'));
  // a photo whose corner lifts now and then (the lifted corner is see-through)
  P('pinned-photo', 'Pinned photo with a lifting corner', 'far', 'decor', S, (a, f) => {
    a.rect(31, 75, 26, 24, CK[2]); a.rect(30, 74, 26, 24, WHITE); a.rect(32, 76, 22, 16, hex('#6ab8e0')); disc(a, 38, 81, 2, 2, hex('#fff08a')); quad(a, 84, 44, 44, 91, 34, 53, hex('#4aa878')); a.rect(42, 73, 2, 2, hex('#4a8ad0'));
    if ((f >> 3) % 3 === 0) { erase(a, (b) => b.rect(53, 95, 3, 3, WHITE)); a.put(53, 95, hex('#d0d8e0')); a.put(54, 94, hex('#d0d8e0')); a.put(52, 96, hex('#d0d8e0')); }
  });
  P('red-string', 'Red string with a gold pin', 'far', 'decor', S, (a) => { a.line(61, 28, 110, 34, hex('#e0405a')); a.line(110, 34, 188, 24, hex('#e0405a')); a.rect(109, 33, 2, 2, hex('#ffd04a')); });
  P('cork-fairy-lights', 'String of pastel lights', 'far', 'lights', S, (a, f) => fairy(a, 0, 239, 2, 6, f, C('fff08a ffb0c8 a0e8c0'), hex('#486878'), hex('#689ca8')));
  P('cork-desk-edge', 'Dark desk edge', 'front', 'foreground', S, (a) => { a.rect(0, 124, W, 11, FG); a.rect(0, 124, W, 2, hex('#3c4c60')); });
  P('pencil-pot', 'Dark pot of pencils', 'front', 'foreground', S, (a) => { a.rect(20, 110, 14, 14, FG); a.line(23, 110, 20, 98, FG); a.line(27, 110, 28, 96, FG); a.line(31, 110, 35, 100, FG); a.rect(27, 95, 2, 2, hex('#ffd04a')); });
  P('dark-desk-lamp', 'Dark desk lamp', 'front', 'foreground', S, (a) => { a.rect(198, 120, 20, 4, FG); a.line(208, 120, 216, 102, FG); a.line(209, 120, 217, 102, FG); quad(a, 96, 206, 216, 104, 198, 222, FG); });
  SCENES.push({ id: S, name: 'Cork board', w: W, h: H, parts: ['cork-wall', 'cork-board', 'note-yellow', 'note-pink', 'note-white', 'note-green', 'pinned-photo', 'red-string', 'cork-fairy-lights', 'cork-desk-edge', 'pencil-pot', 'dark-desk-lamp'].map((id) => at(id)) });
}

// ================= blueprint wall =================
{
  const S = 'ra-blueprint', BL = C('4a86d8 2f68be 2050a0'), LN = hex('#6aa0e8'), CH = hex('#e8f4ff'), FG = hex('#0e1c3c'), RIM = hex('#24386a');
  P('blueprint-wall', 'Blueprint paper with a grid', 'sky', 'walls', S, (a) => {
    a.rect(0, 0, W, H, BL[1]);
    for (let x = 0; x < W; x += 8) a.rect(x, 0, 1, H, x % 40 === 0 ? LN : BL[0]); for (let y = 7; y < H; y += 8) a.rect(0, y, W, 1, (y - 7) % 40 === 0 ? LN : BL[0]);
    for (let x = 0; x < W; x += 40) for (let y = 7; y < H; y += 40) a.put(x, y, CH);
  });
  P('drafted-wheel', 'Drafted wheel with centre lines', 'far', 'decor', S, (a) => {
    for (const r of [16, 15]) disc(a, 40, 39, r, r, r === 16 ? CH : BL[1]);
    disc(a, 40, 39, 5, 5, CH); disc(a, 40, 39, 4, 4, BL[1]); for (let k = 18; k < 64; k += 4) { a.rect(k, 39, 2, 1, CH); a.rect(40, k - 1, 1, 2, CH); }
  });
  P('drafted-block', 'Drafted block, line drawing', 'far', 'decor', S, (a) => { a.rect(168, 84, 50, 1, CH); a.rect(168, 84, 1, 24, CH); a.rect(218, 84, 1, 25, CH); a.rect(168, 108, 50, 1, CH); a.line(168, 84, 182, 74, CH); a.line(218, 84, 232, 74, CH); a.rect(182, 74, 51, 1, CH); a.rect(232, 74, 1, 24, CH); a.line(218, 108, 232, 98, CH); });
  P('dimension-line', 'Dimension line with end ticks', 'far', 'decor', S, (a) => { a.rect(168, 114, 50, 1, LN); a.rect(168, 112, 1, 5, LN); a.rect(218, 112, 1, 5, LN); a.rect(190, 112, 8, 1, CH); });
  P('title-box', 'Blueprint title box', 'far', 'decor', S, (a) => { a.rect(176, 12, 54, 18, BL[2]); a.rect(176, 12, 54, 1, CH); a.rect(176, 29, 54, 1, CH); a.rect(176, 12, 1, 18, CH); a.rect(229, 12, 1, 18, CH); a.rect(180, 16, 24, 2, CH); a.rect(180, 21, 40, 1, LN); a.rect(180, 24, 30, 1, LN); });
  P('marching-dashes', 'Dashed line that marches', 'far', 'decor', S, (a, f) => { const st = (f >> 1) % 6; for (let x = 60; x < 160; x++) if ((x - st + 600) % 6 < 3) a.put(x, 39 + Math.round((x - 60) * 0.45), CH); });
  P('cross-cursor', 'Blinking cross cursor', 'far', 'decor', S, (a, f) => { if (f % 12 < 8) { a.rect(157, 84, 7, 1, HLT); a.rect(160, 81, 1, 7, HLT); } });
  P('drawing-table-edge', 'Dark drawing table edge', 'front', 'foreground', S, (a) => { quad(a, 118, 0, 110, 134, 0, 150, FG); a.line(0, 118, 110, 118, RIM); });
  const roll = (id, name, x, y, w) => P(id, name, 'front', 'foreground', S, (a) => { a.rect(x, y, w, 6, FG); a.rect(x, y, w, 1, RIM); });
  roll('rolled-plan-short', 'Dark rolled plan, short', 10, 106, 44); roll('rolled-plan-long', 'Dark rolled plan, long', 24, 111, 52);
  // the hole in the set square is see-through (the original paints it the paper's colour)
  P('set-square', 'Dark set square', 'front', 'foreground', S, (a) => { quad(a, 96, 84, 84, 117, 84, 108, FG); erase(a, (b) => quad(b, 106, 88, 88, 113, 88, 94, FG)); });
  SCENES.push({ id: S, name: 'Blueprint wall', w: W, h: H, parts: ['blueprint-wall', 'drafted-wheel', 'drafted-block', 'dimension-line', 'title-box', 'marching-dashes', 'cross-cursor', 'drawing-table-edge', 'rolled-plan-short', 'rolled-plan-long', 'set-square'].map((id) => at(id)) });
}

// ================= neon corner =================
{
  const S = 'ra-neon-corner', FG = hex('#08060f'), LW = hex('#191330'), RW = hex('#2e2452'), FLR = hex('#1f1838'), EDGE = hex('#0d0a1a'), LN = hex('#2c2350'), PK = hex('#ff5ab8'), CY = hex('#5af0ff'), CLIP = hex('#68608a');
  const flick = (f) => f % 48 < 34 || f % 48 >= 40 || f % 2 === 1, cOn = (f) => f % 48 < 20 || f % 48 >= 24;
  const CX = 84, CB = 92, ly = (x) => CB + Math.round((CX - x) * 24 / 84), ry = (x) => CB + Math.round((x - CX) * 14 / 155), by = (x) => (x < CX ? ly(x) : ry(x));
  // the two walls, the left one in shadow, the right one lighter; the floor's colour fills the rest
  P('neon-walls', 'Dark room corner, two walls', 'sky', 'walls', S, (a) => {
    a.rect(0, 0, W, H, FLR);
    for (let x = 0; x < W; x++) { const b = by(x); a.rect(x, 0, 1, b, x < CX ? LW : RW); a.rect(x, b - 3, 1, 3, x < CX ? EDGE : hex('#211a40')); a.put(x, b - 4, x < CX ? hex('#241c44') : hex('#40346c')); a.put(x, b, EDGE); }
    a.rect(CX, 0, 1, CB, EDGE); a.rect(CX + 1, 0, 1, CB - 4, hex('#40346c'));
  });
  P('neon-floor', 'Dark corner floor', 'mid', 'floors', S, (a) => { for (let x = 0; x < W; x++) { const b = by(x); a.rect(x, b + 1, 1, H - b - 1, FLR); } });
  // the neon's light: flat inside, a dithered fringe (the one dithered thing). Gone while its sign is off.
  P('pink-wall-glow', 'Pink glow on the wall', 'light', 'lights', S, (a, f) => { if (flick(f)) { disc(a, 40, 46, 28, 34, hex('#3e1f58'), true); disc(a, 40, 46, 21, 27, hex('#3e1f58')); } });
  P('pink-floor-glow', 'Pink light pool on the floor', 'light', 'lights', S, (a, f) => { if (flick(f)) { disc(a, 38, 122, 32, 7, hex('#43225c'), true); disc(a, 38, 122, 22, 4, hex('#43225c')); } });
  P('blue-wall-glow', 'Blue glow on the wall', 'light', 'lights', S, (a, f) => { if (cOn(f)) { disc(a, 136, 52, 38, 31, hex('#2a4478'), true); disc(a, 136, 52, 29, 23, hex('#2a4478')); } });
  P('blue-floor-glow', 'Blue light pool on the floor', 'light', 'lights', S, (a, f) => { if (cOn(f)) { disc(a, 138, 112, 36, 6, hex('#25406c'), true); disc(a, 138, 112, 25, 3, hex('#25406c')); } });
  P('corner-floor-lines', 'Floor lines running out of the corner', 'mid', 'floors', S, (a) => {
    for (const ex of [-150, -40, 30, 84, 150, 240, 420]) { const k = 0.22; a.line(Math.round(CX + (ex - CX) * k), Math.round(CB + (134 - CB) * k), ex, 134, LN); }
    for (const d of [13, 30]) { a.line(0, ly(0) + d * 2, CX, CB + d, LN); a.line(CX, CB + d, 239, ry(239) + Math.round(d * 1.6), LN); }
  });
  P('neon-ring', 'Pink neon ring, flickering', 'far', 'lights', S, (a, f) => {
    const on = flick(f), pk = on ? PK : hex('#6a2a5a');
    disc(a, 40, 46, 13, 19, pk); if (on) disc(a, 40, 46, 12, 18, hex('#ffd0ec')); disc(a, 40, 46, 11, 17, pk); disc(a, 40, 46, 10, 16, on ? hex('#3e1f58') : LW);
    a.rect(38, 24, 5, 2, CLIP); a.rect(38, 66, 5, 2, CLIP); a.line(40, 68, 40, ly(40) - 5, EDGE);
  });
  P('neon-triangle', 'Blue neon triangle', 'far', 'lights', S, (a, f) => {
    const on = cOn(f), cc = on ? CY : hex('#2a6a7a');
    for (let k = -1; k <= 1; k++) { a.line(114 + k, 70, 136 + k, 28, cc); a.line(136 + k, 28, 158 + k, 70, cc); } a.rect(113, 69, 47, 3, cc);
    if (on) { a.line(114, 70, 136, 28, WHITE); a.line(136, 28, 158, 70, WHITE); a.rect(114, 70, 45, 1, WHITE); }
    a.rect(134, 25, 5, 2, CLIP); a.rect(111, 70, 2, 4, CLIP); a.rect(160, 70, 2, 4, CLIP);
  });
  P('neon-power-box', 'Power box on a cable', 'far', 'props', S, (a, f) => { a.line(161, 74, 164, 90, EDGE); a.rect(160, 90, 12, 8, hex('#3a2c60')); a.rect(160, 90, 12, 1, hex('#5a4a88')); a.rect(170, 91, 2, 7, hex('#241c44')); a.put(163, 93, cOn(f) ? hex('#7affb0') : hex('#2a6a4a')); });
  // a stool, lit from the left by the blue
  P('dark-stool', 'Dark stool with a lit rim', 'near', 'furniture', S, (a, f) => {
    rimmed(a, cOn(f) ? hex('#4a86b4') : hex('#3a2f66'), (s) => {
      s.rect(174, 95, 26, 5, FG); s.rect(176, 100, 22, 1, FG); s.rect(176, 113, 22, 2, FG);
      for (let k = 0; k < 3; k++) { s.line(177 + k, 101, 173 + k, 124, FG); s.line(194 + k, 101, 198 + k, 124, FG); }
    });
    const top = twin(a); top.px.set(a.px); a.px.fill(0); disc(a, 187, 125, 16, 2, EDGE); for (let i = 0; i < top.px.length; i += 4) if (top.px[i + 3]) a.px.set(top.px.subarray(i, i + 4), i);   // the shadow goes underneath
  });
  P('dark-tall-plant', 'Dark tall plant in a pot', 'front', 'foreground', S, (a) => {
    a.clip = null;
    rimmed(a, hex('#3a2f66'), (s) => {
      for (const [bx, tx, ty] of [[213, 200, 92], [217, 208, 74], [221, 219, 62], [225, 230, 72], [229, 239, 88]]) quad(s, ty, tx, tx, 114, bx - 3, bx + 3, FG);
      s.rect(206, 114, 30, 3, FG); quad(s, 117, 208, 233, 134, 212, 229, FG);
    });
  });
  SCENES.push({ id: S, name: 'Neon corner', w: W, h: H, parts: ['neon-walls', 'neon-floor', 'pink-wall-glow', 'pink-floor-glow', 'blue-wall-glow', 'blue-floor-glow', 'corner-floor-lines', 'neon-ring', 'neon-triangle', 'neon-power-box', 'dark-stool', 'dark-tall-plant'].map((id) => at(id)) });
}

// ================= grid floor horizon =================
{
  const S = 'ra-grid-floor', SK = C('1c1444 3a1c6a 7a2a8a d04a8a ff8a6a'), FG = hex('#0a0618'), HZ = 78;
  P('grid-sky', 'Dusk sky, violet to orange', 'sky', 'skies', S, (a) => { a.rect(0, 0, W, H, SK[4]); let y = 0; [22, 18, 16, 12, 10].forEach((h, i) => { a.rect(0, y, W, h, SK[i]); if (i) dz(a, 0, y, W, 2, SK[i - 1]); y += h; }); });
  P('grid-stars', 'Twinkling stars', 'sky', 'lights', S, (a, f) => { for (let i = 0; i < 14; i++) if (((f >> 3) + i * 5) % 6) a.put(Math.floor(hash(i, 21) * W), Math.floor(hash(i, 25) * 34), hex('#e8dcff')); });
  // the sun, cut by slits that climb (see-through), ending at the horizon
  P('slit-sun', 'Setting sun cut by climbing slits', 'sky', 'sun-moon', S, (a, f) => {
    a.clip = [0, 0, W - 1, HZ - 1];
    disc(a, 120, 70, 22, 22, hex('#ffe08a'));
    const lo = twin(a); lo.px.set(a.px); for (let yy = 65; yy < HZ; yy++) for (let x = 96; x < 145; x++) if (lo.has(x - a.ox, yy - a.oy)) a.put(x, yy, hex('#ff9a6a'));
    const sl = (f / 12 | 0) % 4; erase(a, (b) => { for (let k = 0; k < 4; k++) { const yy = 56 + k * 6 + (3 - sl); b.rect(96, yy, 50, 1 + (k >> 1), FG); } });
  });
  P('grid-far-hills', 'Far hills, dark violet', 'far', 'mountains', S, (a) => { for (const [x, w, h] of [[-10, 70, 14], [40, 50, 9], [150, 60, 12], [196, 60, 16]]) quad(a, HZ - h, x + w / 2, x + w / 2, HZ, x, x + w, hex('#2a1450')); });
  P('neon-grid-floor', 'Neon grid floor, rows rolling in', 'mid', 'floors', S, (a, f) => {
    a.rect(0, HZ, W, H - HZ, hex('#160c30')); a.rect(0, HZ, W, 1, hex('#ff5ab8'));
    for (let i = -12; i <= 12; i++) a.line(120 + i * 8, HZ, 120 + i * 44, H, hex('#7a3aa8'));
    const st = (f >> 1) % 6; for (let k = 0; k < 7; k++) { const d = k + st / 6, yy = HZ + Math.round(1.2 * d * d + 1); if (yy < H) a.rect(0, yy, W, 1, k < 2 ? hex('#7a3aa8') : hex('#c05ad0')); }
  });
  P('dark-pylon', 'Dark pylon with a blinking light', 'front', 'foreground', S, (a, f) => { const x = 10; quad(a, 70, x - 2, x + 2, 134, x - 9, x + 9, FG); a.rect(x - 9, 128, 19, 7, FG); a.rect(x - 1, 67, 2, 3, (f >> 3) % 2 === 0 ? hex('#5af0ff') : hex('#2a6a7a')); });
  SCENES.push({ id: S, name: 'Grid floor horizon', w: W, h: H, parts: [at('grid-sky'), at('grid-stars'), at('slit-sun'), at('grid-far-hills'), at('neon-grid-floor'), at('dark-pylon'), at('dark-pylon', 219, 0, 8)] });
}

// ================= podium =================
{
  const S = 'ra-podium', WL = C('7ab0f4 5a90e4 4070c8'), FL = C('5078d0 4062b8 304c98'), FG = hex('#141c44'), ST = C('ffffff e8ecf8 b4bcd8');
  P('podium-wall', 'Plain blue wall', 'sky', 'walls', S, (a) => a.rect(0, 0, W, H, WL[1]));
  P('crossing-spotlights', 'Two flat spotlights crossing', 'light', 'lights', S, (a) => { quad(a, 0, 30, 60, 97, 64, 176, WL[0]); quad(a, 0, 180, 210, 97, 64, 176, WL[0]); });
  P('podium-floor', 'Blue studio floor', 'mid', 'floors', S, (a) => { a.rect(0, 98, W, 37, FL[1]); a.rect(0, 98, W, 1, FL[0]); a.rect(0, 99, W, 1, FL[2]); });
  const step = (id, name, x, y, w, n) => P(id, name, 'mid', 'furniture', S, (a) => { a.rect(x, y, w, 100 - y, ST[1]); a.rect(x, y, w, 2, ST[0]); a.rect(x, y + 2, w, 1, ST[2]); a.rect(x + w - 3, y + 3, 3, 97 - y, ST[2]); disc(a, x + (w >> 1) - 1, y + 12, 5, 5, hex('#ffd04a')); disc(a, x + (w >> 1) - 1, y + 12, 3, 3, hex('#ffe89a')); for (let i = 0; i < n; i++) a.rect(x + (w >> 1) - n * 2 + 1 + i * 3, y + 10, 1, 5, hex('#b07c14')); });
  step('podium-step-2', 'Podium step, second place', 66, 76, 36, 2); step('podium-step-1', 'Podium step, first place', 102, 62, 38, 1); step('podium-step-3', 'Podium step, third place', 140, 84, 36, 3);
  P('podium-shadow', 'Podium floor shadow', 'mid', 'furniture', S, (a) => a.rect(70, 100, 112, 6, FL[2]));
  P('podium-base', 'Podium base bar', 'mid', 'furniture', S, (a) => a.rect(62, 98, 118, 2, ST[2]));
  // paper falling in held steps
  P('falling-paper', 'Falling paper', 'near', 'weather', S, (a, f) => {
    const PC = C('ffd04a ff7a9a 8af0c0 ffffff');
    for (let i = 0; i < 18; i++) { const st = ((f >> 2) + Math.floor(hash(i, 3) * 12)) % 12, x = 40 + Math.floor(hash(i, 5) * 160) + [0, 1, 0, -1][st % 4], yy = st * 8 + Math.floor(hash(i, 8) * 8) - 4; if (yy < 96) a.rect(x, yy, st & 1 ? 2 : 1, st & 1 ? 1 : 2, PC[i % 4]); }
  });
  const tub = (id, name, x, fl) => P(id, name, 'front', 'foreground', S, (a) => { a.clip = null; fgLeaves(a, x, 112, FG, fl); a.rect(x - 12, 124, 26, 11, FG); a.rect(x - 12, 124, 26, 1, hex('#2a3670')); });
  tub('tub-plant-left', 'Dark tub plant, leaning right', 8, 1); tub('tub-plant-right', 'Dark tub plant, leaning left', 231, -1);
  SCENES.push({ id: S, name: 'Podium', w: W, h: H, parts: ['podium-wall', 'crossing-spotlights', 'podium-floor', 'podium-shadow', 'podium-step-2', 'podium-step-1', 'podium-step-3', 'podium-base', 'falling-paper', 'tub-plant-left', 'tub-plant-right'].map((id) => at(id)) });
}

// ================= monitor wall =================
{
  const S = 'ra-monitor-wall', WL = C('3a4458 2a3242 1c2230'), FG = hex('#0a0e16'), MC = C('5a6478 3e4658 262c3a'), OFF = hex('#141a24'), GREEN = hex('#7affb0');
  P('control-room-wall', 'Dark slate wall', 'sky', 'walls', S, (a) => { a.rect(0, 0, W, H, WL[1]); a.rect(0, 0, W, 4, WL[2]); });
  P('control-room-floor', 'Dark slate floor', 'mid', 'floors', S, (a) => { a.rect(0, 104, W, 31, hex('#222a38')); a.rect(0, 104, W, 1, WL[0]); a.rect(0, 112, W, 1, WL[2]); });
  P('monitor-backing', 'Dark backing panel for a monitor wall', 'far', 'walls', S, (a) => a.rect(14, 12, 216, 86, WL[2]));
  // one monitor of the wall, drawn at the top left place; `live` paints what is on it
  const mon = (id, name, live) => P(id, name, 'far', 'screens', S, (a, f) => {
    const x = 16, y = 12;
    a.rect(x, y, 40, 26, MC[1]); a.rect(x, y, 40, 1, MC[0]); a.rect(x + 39, y + 1, 1, 25, MC[2]); a.rect(x, y + 25, 40, 1, MC[2]);
    const sx = x + 2, sy = y + 2, sw = 36, sh = 21; a.rect(sx, sy, sw, sh, OFF); a.rect(sx + 26, sy + 2, 6, 1, hex('#222c3c')); a.rect(sx + 30, sy + 3, 2, 1, hex('#222c3c'));
    a.put(x + 36, y + 24, live ? GREEN : hex('#5a2a30'));
    if (live) live(a, f, sx, sy, sw, sh);
  });
  mon('monitor-blank', 'Blank monitor', null);
  mon('monitor-prompt', 'Monitor with a blinking prompt', (a, f, sx, sy, sw, sh) => { a.rect(sx, sy, sw, sh, hex('#101c30')); a.rect(sx + 3, sy + 3, 10, 1, GREEN); if (f % 12 < 6) a.rect(sx + 3, sy + 6, 3, 1, GREEN); });
  mon('monitor-colour-bars', 'Monitor with colour bars, on and off', (a, f, sx, sy, sw, sh) => { if (f % 48 < 24) { const CB = C('e8e8e8 ffe04a 5ae0e0 5ad05a e05ad0 e05a5a 5a5ae0'); for (let i = 0; i < 7; i++) a.rect(sx + 1 + i * 5, sy + 1, 5, sh - 2, CB[i]); } });
  mon('monitor-static', 'Monitor with static and a scan line', (a, f, sx, sy, sw, sh) => { const ph = (f >> 1) % 4; a.rect(sx, sy, sw, sh, hex('#2a3242')); for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) if (hash(i + ph * 17, j + 3) > 0.5) a.rect(sx + i * 4, sy + j * 4 + 1, 4, 3, hex('#8a94a8')); a.rect(sx, sy + ((f >> 1) % 6) * 3, sw, 1, hex('#c8d0e0')); });
  P('control-desk-edge', 'Dark control desk edge', 'front', 'foreground', S, (a) => { a.rect(0, 118, W, 17, FG); a.rect(0, 118, W, 2, hex('#1c2432')); });
  P('control-console', 'Dark console with blinking lights', 'front', 'foreground', S, (a, f) => { quad(a, 110, 30, 96, 118, 24, 102, FG); for (let i = 0; i < 6; i++) a.put(40 + i * 9, 114, ((f >> 3) + i) % 3 ? hex('#ffb84a') : hex('#5a4020')); });
  P('dark-chair-back', 'Dark chair back', 'front', 'foreground', S, (a) => { a.rect(150, 98, 32, 37, FG); disc(a, 166, 98, 16, 6, FG); a.rect(156, 104, 20, 1, hex('#1c2432')); });
  const KIND = { 3: 'monitor-colour-bars', 7: 'monitor-prompt', 11: 'monitor-static' }, wall = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) wall.push(at(KIND[r * 5 + c] || 'monitor-blank', c * 42, r * 28));
  SCENES.push({ id: S, name: 'Monitor wall', w: W, h: H, parts: [at('control-room-wall'), at('control-room-floor'), at('monitor-backing'), ...wall, at('control-desk-edge'), at('control-console'), at('dark-chair-back')] });
}

// Where an entry's piece sits at time t, the time to draw the piece at, and whether it is hidden.
// Nothing here travels; `df` draws the piece that many frames ahead (the middle of that frame).
export function placeAt(e, t) {
  return { x: e.x, y: e.y, t: e.df ? (Math.floor(t * ART_FPS + 1e-6) + e.df + 0.5) / ART_FPS : t, hidden: false };
}
export const PIECES = PARTS;

// Six of the rooms in art-rooms-a.js, pulled apart into pieces: the dev desk at night, the morning
// home office, the cosy bedroom, the messy dorm, the streaming room and the living room.
// PARTS is every piece on its own tight, see-through canvas. SCENES lists, back to front, where
// each piece sits so that stacking them gives the original picture again.
// A room's layers: sky = the back wall and what is seen through the window; far = things on the
// wall (the window frame, shelves and what stands on them, posters, wall lights); mid = the floor
// and the main furniture; near = things on the furniture and on the floor in front; front = the
// dark foreground shapes. None of these six rooms ends with a lighting pass.
// Nothing here travels: placeAt only adds an entry's `dt` (a time shift, unused so far).
import { Art, hex, hash, ART_FPS, HLT } from './art-kit.js';

const W = 240, H = 135;
const C = (s) => s.trim().split(/\s+/).map((h) => hex('#' + h));
const WHITE = hex('#ffffff');

// A canvas that takes scene coordinates: the piece's box is cut out of the 240 by 135 frame.
class Off extends Art {
  constructor(w, h, ox, oy) { super(w, h); this.ox = ox; this.oy = oy; this.clip = [0, 0, W - 1, H - 1]; }
  put(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); const k = this.clip; if (k && (x < k[0] || y < k[1] || x > k[2] || y > k[3])) return; super.put(x - this.ox, y - this.oy, c, a); }
}
// clear whatever `fn` would have drawn
const erase = (a, fn) => { const b = new Off(a.w, a.h, a.ox, a.oy); fn(b); for (let i = 3; i < b.px.length; i += 4) if (b.px[i]) a.px.fill(0, i - 3, i + 1); };

// ---------- the shared shapes, copied from art-rooms-a.js ----------
const dz = (a, x, y, w, h, c, ph = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + y + j + ph) & 1) a.put(x + i, y + j, c); };
const quad = (a, y0, l0, r0, y1, l1, r1, c, dither) => {
  for (let y = y0; y <= y1; y++) { const k = y1 === y0 ? 0 : (y - y0) / (y1 - y0), l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k); for (let x = l; x <= r; x++) if (!dither || ((x + y) & 1)) a.put(x, y, c); }
};
const disc = (a, cx, cy, rx, ry, c, dither) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + rx * 0.5) + (y * y) / (ry * ry + ry * 0.5) <= 1 && (!dither || ((cx + x + cy + y) & 1))) a.put(cx + x, cy + y, c); };
const box = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// the room shell, in its two halves: the back wall fills the frame, the floor is a strip from fy down
function wall(a, wl, fy, o = {}) {
  a.rect(0, 0, W, H, wl[1]);
  if (o.ceil !== 0) a.rect(0, 0, W, o.ceil || 4, wl[2]);
  if (o.base) { a.rect(0, fy - 4, W, 4, o.base[1]); a.rect(0, fy - 4, W, 1, o.base[0]); }
}
function floorStrip(a, fl, fy, planks = 1) {
  a.rect(0, fy, W, H - fy, fl[1]); a.rect(0, fy, W, 1, fl[2]);
  if (planks) {
    for (const d of [7, 17, 30]) a.rect(0, fy + d, W, 1, fl[2]);
    for (const [x, d, n] of [[36, 1, 6], [142, 1, 6], [88, 8, 9], [204, 8, 9], [54, 18, 12], [170, 18, 12], [110, 31, 8]]) a.rect(x, fy + d, 1, n, fl[2]);
  }
}
// a window in two halves. `view` paints something seen through the window at (x, y, w, h), cut off
// at the glass; `frame` is the window itself with see-through panes, its shadow and its sill.
const view = (a, x, y, w, h, fn) => { const s = new Art(w - 4, h - 4); fn(s, w - 4, h - 4); a.stamp(s, x + 2, y + 2); };
function frame(a, x, y, w, h, [l, m, d], o = {}) {
  if (o.shadow) a.rect(x + 3, y + 3, w, h + 3, o.shadow);
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x, y, 1, h, l); a.rect(x + w - 1, y + 1, 1, h - 1, d);
  erase(a, (b) => b.rect(x + 2, y + 2, w - 4, h - 4, d));
  const cols = o.cols || 2, rows = o.rows || 1;
  for (let i = 1; i < cols; i++) a.rect(x + Math.round(w * i / cols) - 1, y + 2, 2, h - 4, m);
  for (let j = 1; j < rows; j++) a.rect(x + 2, y + Math.round(h * j / rows) - 1, w - 4, 2, m);
  if (o.sill !== 0) { a.rect(x - 2, y + h, w + 4, 2, l); a.rect(x - 2, y + h + 2, w + 4, 1, d); }
}
function bands(s, w, h, list) { let y = 0; list.forEach(([c, k], i) => { const n = i === list.length - 1 ? h - y : Math.round(h * k); s.rect(0, y, w, n, c); y += n; }); }
function stars(s, w, h, f, n, c, seed = 1) { for (let i = 0; i < n; i++) if (((f >> 3) + i * 5) % 6) s.put(Math.floor(hash(i, seed) * w), Math.floor(hash(i, seed + 4) * h), c); }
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
function rain(s, w, h, f, c, n = 14, seed = 5) {
  const st = (f >> 1) % 24;
  for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, seed) * (w + 8)), y0 = Math.floor(hash(i, seed + 2) * 24) * 4; for (let k = 0; k * 96 - 96 < h; k++) { const y = ((y0 + st * 4) % 96) + k * 96 - 96; s.put(x, y, c); s.put(x, y + 1, c); s.put(x - 1, y + 2, c); } }
}
function cloud(s, x, y, w, c, c2) { s.rect(x, y, w, 3, c); s.rect(x + 2, y - 2, w - 6, 2, c); s.rect(x + 5, y - 3, Math.max(2, w - 14), 1, c); if (c2) s.rect(x + 1, y + 2, w - 2, 1, c2); }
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
function monitor(a, x, y, w, h, [l, m, d], scr, stand = 1) {
  if (stand) { a.rect(x + (w >> 1) - 2, y + h, 4, 3, d); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 2, m); a.rect(x + (w >> 1) - 6, y + h + 3, 12, 1, l); }
  a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); a.rect(x + w - 1, y + 1, 1, h - 1, d); a.rect(x, y + h - 1, w, 1, d);
  scr(x + 2, y + 2, w - 4, h - 4);
}
function code(a, x, y, w, h, f, bg, cols, seed = 1) {
  a.rect(x, y, w, h, bg);
  const n = Math.floor((h - 2) / 2), shown = Math.min(n, Math.floor((f % 48) * (n + 2) / 44));
  let cx = x + 1, cy = y + 1;
  for (let i = 0; i < shown; i++) { const ind = Math.floor(hash(i, seed) * 3) * 2, len = 3 + Math.floor(hash(i, seed + 2) * (w - 8 - ind)); a.rect(x + 1 + ind, y + 1 + i * 2, len, 1, cols[i % cols.length]); if (len > 6) a.rect(x + 1 + ind, y + 1 + i * 2, 2, 1, cols[(i + 1) % cols.length]); cx = x + 2 + ind + len; cy = y + 1 + i * 2; }
  if (f % 8 < 4) a.rect(Math.min(cx, x + w - 2), cy, 1, 1, WHITE);
}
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
function clock(a, cx, cy, r, f, [rim, face, hand, tick], sh) {
  if (sh) disc(a, cx + 2, cy + 2, r, r, sh);
  disc(a, cx, cy, r, r, rim); disc(a, cx, cy, r - 1, r - 1, face);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) a.put(cx + dx * (r - 2), cy + dy * (r - 2), rim);
  a.line(cx, cy, cx + 2, cy - 1, hand); a.line(cx, cy, cx, cy - r + 3, hand);
  const k = Math.floor(f / 6) % 8, D = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][k], n = r - 3;
  a.line(cx, cy, cx + D[0] * (D[0] && D[1] ? n - 1 : n), cy + D[1] * (D[0] && D[1] ? n - 1 : n), tick);
}
function steam(a, x, y, f, c1, c2, n = 2) { const ph = (f >> 2) % 3; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) a.put(x + i * 3 + ((k + ph + i) % 2), y - k * 2 - ph, k > 1 ? c2 : c1); }
function mug(a, x, y, [l, m, d], f, s1, s2) { a.rect(x, y - 5, 5, 5, m); a.rect(x, y - 5, 5, 1, l); a.rect(x + 4, y - 4, 1, 4, d); a.rect(x + 5, y - 4, 1, 1, m); a.put(x + 6, y - 3, m); a.rect(x + 5, y - 2, 1, 1, d); if (s1) steam(a, x + 1, y - 7, f, s1, s2); }
function fairy(a, x0, x1, y, sag, f, cols, wire, off) {
  for (let x = x0; x <= x1; x++) { const u = (x - x0) / (x1 - x0), yy = y + Math.round(sag * 4 * u * (1 - u)); a.put(x, yy, wire); if ((x - x0) % 9 === 4) { const i = Math.floor((x - x0) / 9), on = (i + (f >> 3)) % 3 !== 0; a.rect(x, yy + 1, 2, 2, on ? cols[i % cols.length] : off); } }
}
function cat(a, x, y, [l, m, d], f) {
  a.rect(x + 2, y - 6, 13, 6, m); a.rect(x + 3, y - 7, 10, 1, m); a.rect(x + 3, y - 7, 6, 1, l); a.rect(x + 2, y - 1, 13, 1, d);
  a.rect(x, y - 6, 6, 5, m); a.put(x, y - 7, m); a.put(x + 1, y - 8, m); a.put(x + 1, y - 7, m); a.put(x + 4, y - 7, m); a.put(x + 5, y - 8, m); a.put(x + 5, y - 7, m); a.rect(x + 1, y - 4, 2, 1, d); a.rect(x + 4, y - 4, 1, 1, d);
  const k = f % 48 < 8 ? ((f >> 2) % 2 ? 2 : 1) : 0;
  if (k === 0) { a.rect(x + 15, y - 2, 4, 2, m); a.rect(x + 18, y - 3, 1, 1, d); } else if (k === 1) { a.rect(x + 15, y - 3, 2, 2, m); a.rect(x + 16, y - 5, 2, 2, m); a.put(x + 17, y - 6, d); } else { a.rect(x + 15, y - 3, 2, 2, m); a.rect(x + 16, y - 6, 1, 3, m); a.put(x + 15, y - 7, d); }
}
function fgLeaves(a, x, y, c, flip = 1) { for (const [dx, dy, r] of [[2, -26, 9], [16, -14, 8], [-6, -10, 7], [26, 0, 7], [8, 2, 8]]) { disc(a, x + flip * dx, y + dy, r, Math.round(r * 0.6), c); a.line(x + flip * dx, y + dy, x + flip * 6, y + 18, c); a.line(x + flip * dx + 1, y + dy, x + flip * 6 + 1, y + 18, c); } }
function rimmed(a, rim, draw) {
  const s = new Art(W, H); draw(s); a.stamp(s, 0, 0);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (s.has(x, y) && (!s.has(x, y - 1) || !s.has(x - 1, y))) a.put(x, y, rim);
}

// ---------- the list ----------
// Each piece's box in its scene: [x, y, w, h]. Worked out by the check script, not by hand.
const BOX = { 'dev-wall': [0, 0, 240, 135], 'dev-night-sky': [16, 16, 52, 44], 'dev-moon': [54, 20, 5, 7], 'dev-city': [16, 42, 52, 18], 'dev-rain': [16, 16, 38, 43], 'dev-window': [12, 14, 61, 54], 'dev-screen-glow': [120, 30, 105, 61], 'dev-shelf': [190, 20, 45, 6], 'dev-books': [192, 10, 24, 10], 'dev-cactus': [219, 1, 11, 19], 'dev-floor': [0, 98, 240, 37], 'dev-desk': [118, 80, 118, 26], 'dev-monitor-code': [138, 46, 44, 33], 'dev-monitor-tall': [186, 40, 24, 39], 'dev-keyboard': [146, 77, 28, 3], 'dev-mouse': [178, 77, 5, 3], 'dev-mug': [126, 65, 7, 15], 'dev-desk-lamp': [208, 53, 17, 27], 'dev-chair-back': [144, 92, 46, 43], 'dev-fg-plant': [0, 87, 60, 48], 'office-wall': [0, 0, 240, 135], 'office-sky': [16, 14, 74, 56], 'office-cloud-a': [24, 23, 24, 6], 'office-cloud-b': [58, 37, 20, 6], 'office-hills': [16, 60, 74, 10], 'office-tree': [72, 41, 12, 21], 'office-window': [12, 12, 83, 66], 'office-shelf': [150, 30, 53, 6], 'office-books': [152, 19, 25, 11], 'office-trailing-plant': [182, 11, 18, 19], 'office-clock': [210, 16, 19, 19], 'office-floor': [0, 96, 240, 39], 'office-sunlight': [58, 96, 129, 39], 'office-desk': [134, 76, 102, 25], 'office-laptop': [162, 52, 42, 24], 'office-mug': [146, 61, 7, 15], 'office-bushy-plant': [211, 57, 16, 19], 'office-chair-back': [172, 95, 30, 40], 'office-fg-plant': [0, 85, 46, 50], 'bed-wall': [0, 0, 240, 135], 'bed-sunset-sky': [20, 22, 36, 30], 'bed-sun': [42, 40, 8, 8], 'bed-rooftops': [20, 43, 36, 9], 'bed-window': [16, 20, 45, 40], 'bed-fairy-lights': [0, 7, 240, 10], 'bed-poster': [214, 28, 20, 26], 'bed-floor': [0, 98, 240, 37], 'bed-bed': [4, 58, 100, 48], 'bed-pillow': [12, 71, 20, 8], 'bed-blanket': [36, 75, 62, 14], 'bed-tv-stand': [140, 84, 84, 20], 'bed-console': [148, 90, 18, 4], 'bed-television': [150, 44, 58, 41], 'bed-rug': [108, 108, 86, 14], 'bed-controller': [158, 98, 12, 18], 'bed-gaming-chair': [28, 88, 70, 47], 'bed-shelf-end': [220, 70, 20, 65], 'dorm-wall': [0, 0, 240, 135], 'dorm-sky': [16, 18, 36, 36], 'dorm-cloud': [34, 43, 15, 6], 'dorm-blind': [16, 18, 36, 21], 'dorm-window': [12, 16, 45, 46], 'dorm-poster-sun': [66, 22, 22, 28], 'dorm-poster-stripes': [92, 30, 18, 16], 'dorm-poster-crooked': [108, 50, 22, 21], 'dorm-floor': [0, 98, 240, 37], 'dorm-loft-bed': [138, 24, 98, 78], 'dorm-pillow': [150, 31, 18, 5], 'dorm-blanket': [172, 31, 58, 22], 'dorm-desk': [146, 78, 70, 22], 'dorm-laptop': [156, 62, 32, 16], 'dorm-desk-fan': [196, 59, 13, 19], 'dorm-desk-books': [146, 70, 8, 8], 'dorm-clothes-pile': [22, 93, 39, 15], 'dorm-pizza-box': [84, 104, 30, 7], 'dorm-sock': [122, 109, 9, 6], 'dorm-backpack': [2, 104, 37, 31], 'dorm-laundry-basket': [186, 102, 51, 33], 'stream-wall': [0, 0, 240, 135], 'stream-led-strip': [0, 3, 240, 4], 'stream-foam-dark': [142, 14, 14, 14], 'stream-foam-light': [157, 14, 14, 14], 'stream-sign': [20, 16, 37, 17], 'stream-shelf': [68, 40, 47, 6], 'stream-gold-box': [72, 31, 8, 9], 'stream-orb': [86, 31, 9, 9], 'stream-cactus': [99, 21, 11, 19], 'stream-floor': [0, 98, 240, 37], 'stream-desk': [120, 80, 116, 22], 'stream-monitor-live': [150, 48, 42, 31], 'stream-monitor-code': [196, 52, 28, 27], 'stream-keyboard': [156, 77, 26, 3], 'stream-microphone': [130, 58, 15, 22], 'stream-ring-light': [24, 41, 23, 59], 'stream-chair-back': [160, 84, 44, 51], 'stream-camera': [68, 106, 28, 29], 'living-wall': [0, 0, 240, 135], 'living-evening-sky': [16, 18, 40, 40], 'living-sun': [38, 44, 13, 13], 'living-hill': [16, 47, 40, 11], 'living-window': [12, 16, 49, 50], 'living-lamp-light': [96, 44, 57, 53], 'living-poster-sun': [72, 24, 20, 16], 'living-poster-peak': [94, 28, 14, 14], 'living-television': [164, 38, 59, 39], 'living-media-shelf': [168, 80, 52, 12], 'living-floor': [0, 98, 240, 37], 'living-floor-lamp': [112, 36, 25, 62], 'living-sofa': [14, 62, 100, 42], 'living-cushion-yellow': [30, 72, 14, 12], 'living-cushion-orange': [84, 74, 12, 10], 'living-cat': [52, 76, 19, 8], 'living-coffee-table': [134, 96, 56, 15], 'living-mug': [146, 81, 7, 15], 'living-book-stack': [160, 92, 14, 4], 'living-armchair-back': [188, 106, 49, 29], 'living-fg-plant': [0, 89, 46, 46] };

export const PARTS = [];
const FULL = [0, 0, W, H];
function P(id, name, layer, group, from, fn) {
  const [x, y, w, h] = BOX[id] || FULL;
  PARTS.push({ id: 'pf-' + id, name, kind: 'parts', layer, group, w, h, from, draw(t) { const a = new Off(w, h, x, y); fn(a, Math.floor(t * ART_FPS)); return a.px; } });
}
// a scene entry: the piece where it was drawn, or moved by (dx, dy)
const at = (id, dx = 0, dy = 0) => { const b = BOX[id] || FULL; return { part: 'pf-' + id, x: b[0] + dx, y: b[1] + dy }; };
// where an entry's piece sits at time t, and the time to draw the piece at
export const placeAt = (e, t) => ({ x: e.x, y: e.y, t: t + (e.dt || 0), hidden: false });

export const SCENES = [];

// ================= dev desk at night =================
{
  const F = 'ra-dev-night', WL = C('3d3676 2d2858 211d44'), FL = C('2c2552 201b40 15122b'), FG = hex('#0d0a1c');
  const DK = C('9a6470 70424e 482838'), MC = C('5a5680 38345c 1c1a38'), V = [14, 14, 56, 48];
  P('dev-wall', 'Night wall, deep violet', 'sky', 'walls', F, (a) => wall(a, WL, 98, { base: C('3d3676 28234e 1a1738') }));
  P('dev-night-sky', 'Night sky through a window, stars twinkling', 'sky', 'skies', F, (a, f) => view(a, ...V, (s, w, h) => { bands(s, w, h, [[hex('#0f0c2a'), 0.45], [hex('#181445'), 0.3], [hex('#241c5a'), 0.25]]); stars(s, w, 18, f, 9, hex('#c9c4ff')); }));
  P('dev-moon', 'Crescent moon', 'sky', 'sun-moon', F, (a) => view(a, ...V, (s) => { s.rect(38, 5, 5, 5, hex('#f4efc9')); s.rect(39, 4, 3, 7, hex('#f4efc9')); for (let y = 5; y < 8; y++) s.px.fill(0, (y * s.w + 40) * 4, (y * s.w + 43) * 4); }));
  P('dev-city', 'Night city towers, windows switching on and off', 'sky', 'buildings', F, (a, f) => view(a, ...V, (s, w, h) => skyline(s, w, h, 24, f, C('0a0820 1a1640 ffd27a 2a2560'))));
  P('dev-rain', 'Rain on the window', 'sky', 'weather', F, (a, f) => view(a, ...V, (s, w, h) => rain(s, w, h, f, hex('#5d6bc4'), 9)));
  P('dev-window', 'Four-pane window, violet frame', 'far', 'windows', F, (a) => frame(a, ...V, C('6a64a4 4a4484 2a2650'), { cols: 2, rows: 2, shadow: WL[2] }));
  P('dev-screen-glow', 'Screen glow on the wall', 'far', 'lights', F, (a) => { disc(a, 172, 60, 52, 30, WL[0], true); disc(a, 172, 60, 36, 21, WL[0]); });
  P('dev-shelf', 'Wall shelf, plum wood', 'far', 'furniture', F, (a) => shelf(a, 190, 20, 42, C('8a5a6a 6a4058 44263c'), WL[2]));
  P('dev-books', 'Row of books, bright spines', 'far', 'props', F, (a) => books(a, 192, 10, 24, 10, C('e0607a 5fb0e8 f0c060 7ad0a0'), WL[2], 4));
  P('dev-cactus', 'Cactus in a clay pot', 'far', 'plants', F, (a) => plant(a, 220, 20, 2, C('e8a06a c07848 8a5030'), C('8ae0a0 4aa878 2a7058')));
  P('dev-floor', 'Dark plank floor, violet', 'mid', 'floors', F, (a) => floorStrip(a, FL, 98));
  P('dev-desk', 'Desk with drawers, rosewood', 'mid', 'furniture', F, (a) => {
    a.rect(122, 86, 112, 14, WL[2]);
    a.rect(124, 84, 4, 22, DK[2]); a.rect(196, 84, 36, 22, DK[1]); a.rect(230, 84, 2, 22, DK[2]); a.rect(199, 88, 28, 7, DK[2]); a.rect(199, 97, 28, 7, DK[2]); a.rect(211, 91, 4, 1, DK[0]); a.rect(211, 100, 4, 1, DK[0]);
    a.rect(118, 80, 118, 4, DK[1]); a.rect(118, 80, 118, 1, DK[0]); a.rect(118, 84, 118, 1, DK[2]);
  });
  P('dev-monitor-code', 'Wide monitor, code arriving line by line', 'near', 'screens', F, (a, f) => monitor(a, 138, 46, 44, 28, MC, (x, y, w, h) => code(a, x, y, w, h, f, hex('#0d1830'), C('62f0c0 7ab8ff ffd27a ff8aa8'), 2)));
  P('dev-monitor-tall', 'Tall side monitor, a list with a moving highlight', 'near', 'screens', F, (a, f) => monitor(a, 186, 40, 24, 34, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#101c3a')); for (let i = 0; i < 6; i++) a.rect(x + 2, y + 2 + i * 5, [12, 8, 15, 6, 11, 9][i], 2, i === (f >> 3) % 6 ? hex('#ffd27a') : hex('#3f5fa8')); }));
  P('dev-keyboard', 'Keyboard, slate', 'near', 'props', F, (a) => { a.rect(146, 77, 28, 3, MC[1]); a.rect(146, 77, 28, 1, MC[0]); for (let x = 148; x < 173; x += 3) a.put(x, 78, MC[2]); });
  P('dev-mouse', 'Computer mouse', 'near', 'props', F, (a) => a.rect(178, 77, 5, 3, MC[0]));
  P('dev-mug', 'Pink mug, steaming', 'near', 'props', F, (a, f) => mug(a, 126, 80, C('ff9a8a e0607a 9a3050'), f, hex('#9a96d8'), hex('#5d5898')));
  P('dev-desk-lamp', 'Desk lamp with a yellow shade', 'near', 'lights', F, (a) => { a.rect(216, 78, 8, 2, MC[1]); a.line(220, 78, 224, 64, MC[0]); a.line(224, 64, 217, 57, MC[0]); quad(a, 53, 212, 217, 58, 208, 219, hex('#ffd27a')); a.rect(209, 58, 10, 1, HLT); });
  P('dev-chair-back', 'Dark office chair back', 'front', 'foreground', F, (a) => { a.rect(150, 96, 34, 39, FG); a.rect(153, 92, 28, 4, FG); a.rect(144, 112, 6, 4, FG); a.rect(184, 112, 6, 4, FG); a.rect(156, 100, 22, 1, hex('#1c1736')); });
  P('dev-fg-plant', 'Dark leafy plant on a ledge, night', 'front', 'foreground', F, (a) => { fgLeaves(a, 14, 118, FG); a.rect(0, 128, 60, 7, FG); });
  SCENES.push({ id: F, name: 'Dev desk at night', w: W, h: H, parts: [
    at('dev-wall'), at('dev-night-sky'), at('dev-moon'), at('dev-city'), at('dev-rain'), at('dev-window'), at('dev-screen-glow'), at('dev-shelf'), at('dev-books'), at('dev-cactus'),
    at('dev-floor'), at('dev-desk'), at('dev-monitor-code'), at('dev-monitor-tall'), at('dev-keyboard'), at('dev-mouse'), at('dev-mug'), at('dev-desk-lamp'),
    at('dev-chair-back'), at('dev-fg-plant'),
  ] });
}

// ================= morning home office =================
{
  const F = 'ra-office-morning', WL = C('fff6dc f6e6c0 e0cba0'), FL = C('ecc08a d6a06a b47e4a'), FG = hex('#5a3a30'), SH = hex('#e3cfa4');
  const DK = C('ffffff eee6d6 c8bba0'), LP = C('d8dce8 aab0c4 787e98'), V = [14, 12, 78, 60];
  const drift = (f) => [0, 1, 2, 1][(f / 12 | 0) % 4];
  P('office-wall', 'Cream wall with a white skirting', 'sky', 'walls', F, (a) => wall(a, WL, 96, { base: C('fffdf4 f0e8d8 d0c4a8'), ceil: 3 }));
  P('office-sky', 'Morning sky through a window', 'sky', 'skies', F, (a) => view(a, ...V, (s, w, h) => bands(s, w, h, [[hex('#8fd0f2'), 0.5], [hex('#b5e3f8'), 0.5]])));
  P('office-cloud-a', 'Small white cloud, drifting right', 'sky', 'clouds', F, (a, f) => view(a, ...V, (s) => cloud(s, 8 + drift(f), 12, 22, WHITE, hex('#d8eefa'))));
  P('office-cloud-b', 'Small white cloud, drifting left', 'sky', 'clouds', F, (a, f) => view(a, ...V, (s) => cloud(s, 44 - drift(f), 26, 18, WHITE, hex('#d8eefa'))));
  P('office-hills', 'Green hills outside the window', 'sky', 'mountains', F, (a) => view(a, ...V, (s, w, h) => { disc(s, 14, h + 4, 20, 14, hex('#7ac870')); disc(s, 52, h + 6, 24, 14, hex('#5aae60')); }));
  P('office-tree', 'Little tree outside, swaying', 'sky', 'trees', F, (a, f) => view(a, ...V, (s, w, h) => { const sw = (f >> 3) % 2; s.rect(60, h - 22, 2, 14, hex('#8a6a4a')); disc(s, 61 + sw, h - 24, 5, 5, hex('#3f9050')); disc(s, 59 + sw, h - 26, 2, 2, hex('#7ac870')); }));
  P('office-window', 'Large four-pane window, white frame', 'far', 'windows', F, (a) => frame(a, ...V, C('ffffff f0ebe0 c9bfa8'), { cols: 2, rows: 2, shadow: SH }));
  P('office-shelf', 'Wall shelf, white', 'far', 'furniture', F, (a) => shelf(a, 150, 30, 50, C('ffffff eadfca c2b498'), SH));
  P('office-books', 'Row of books, pastel spines', 'far', 'props', F, (a) => books(a, 152, 19, 26, 11, C('ff8a6a 5ab8e8 ffd05a 6acc9a f4a0c0'), hex('#c2b498'), 7));
  P('office-trailing-plant', 'Trailing plant in an orange pot', 'far', 'plants', F, (a) => plant(a, 186, 30, 3, C('ffb08a e8805a b05a3a'), C('8ae07a 58b860 3a8a50')));
  P('office-clock', 'Round wall clock, ticking', 'far', 'decor', F, (a, f) => clock(a, 218, 24, 8, f, [hex('#5a4a5a'), WHITE, hex('#5a4a5a'), hex('#ff5a4a')], SH));
  P('office-floor', 'Warm plank floor, honey', 'mid', 'floors', F, (a) => floorStrip(a, FL, 96));
  P('office-sunlight', 'Sunlight across the floor', 'mid', 'lights', F, (a) => { quad(a, 97, 58, 128, 134, 96, 186, FL[0]); a.rect(58, 96, 71, 1, FL[1]); });
  P('office-desk', 'White desk on splayed wooden legs', 'mid', 'furniture', F, (a) => {
    a.rect(140, 84, 96, 14, SH);
    quad(a, 80, 142, 145, 100, 138, 141, hex('#c8935c')); quad(a, 80, 226, 229, 100, 230, 233, hex('#a87442')); quad(a, 80, 156, 159, 100, 160, 163, hex('#a87442')); quad(a, 80, 212, 215, 100, 208, 211, hex('#c8935c'));
    a.rect(134, 76, 102, 4, DK[1]); a.rect(134, 76, 102, 1, DK[0]); a.rect(134, 80, 102, 1, DK[2]);
  });
  P('office-laptop', 'Laptop showing a bar chart', 'near', 'screens', F, (a, f) => {
    a.rect(166, 52, 34, 22, LP[1]); a.rect(166, 52, 34, 1, LP[0]); a.rect(199, 53, 1, 21, LP[2]); a.rect(168, 54, 30, 18, hex('#f4f8ff'));
    for (let i = 0; i < 6; i++) { const hh = [6, 10, 7, 13, 9, 12][(i + ((f / 12 | 0) % 4 < 2 ? 0 : 3)) % 6]; a.rect(171 + i * 4, 70 - hh, 3, hh, i & 1 ? hex('#5ab8e8') : hex('#ff8a6a')); }
    a.rect(162, 74, 42, 2, LP[0]); a.rect(162, 75, 42, 1, LP[2]);
  });
  P('office-mug', 'Blue mug, steaming', 'near', 'props', F, (a, f) => mug(a, 146, 76, C('8ad8e8 4aa8c8 2a7898'), f, WHITE, hex('#f0e8d8')));
  P('office-bushy-plant', 'Bushy plant in a white pot', 'near', 'plants', F, (a) => plant(a, 214, 76, 0, C('ffffff e6e0d4 b8ae98'), C('a0e870 60b858 3a8a50')));
  P('office-chair-back', 'Brown slatted chair back', 'front', 'foreground', F, (a) => { a.rect(172, 98, 30, 37, FG); a.rect(175, 95, 24, 3, FG); a.rect(177, 103, 20, 1, hex('#75503e')); a.rect(177, 107, 20, 1, hex('#75503e')); });
  P('office-fg-plant', 'Brown leafy plant in a planter', 'front', 'foreground', F, (a) => { fgLeaves(a, 12, 116, FG); a.rect(0, 126, 34, 9, FG); a.rect(0, 126, 34, 1, hex('#75503e')); });
  SCENES.push({ id: F, name: 'Morning home office', w: W, h: H, parts: [
    at('office-wall'), at('office-sky'), at('office-cloud-a'), at('office-cloud-b'), at('office-hills'), at('office-tree'), at('office-window'), at('office-shelf'), at('office-books'), at('office-trailing-plant'), at('office-clock'),
    at('office-floor'), at('office-sunlight'), at('office-desk'), at('office-laptop'), at('office-mug'), at('office-bushy-plant'),
    at('office-chair-back'), at('office-fg-plant'),
  ] });
}

// ================= cosy bedroom =================
{
  const F = 'ra-bedroom', WL = C('a4699c 87508a 683a72'), FL = C('7a4a64 5e3650 44243c'), FG = hex('#25122c');
  const BD = C('d8a070 b07848 7a4c30'), BL = C('7ad8d0 48a8a8 2a7880'), ST = C('c89060 a06c40 6e4628'), V = [18, 20, 40, 34];
  P('bed-wall', 'Plum wall with a pink skirting', 'sky', 'walls', F, (a) => wall(a, WL, 98, { base: C('c48ab0 a06a94 683a72') }));
  P('bed-sunset-sky', 'Sunset sky through a window, purple to gold', 'sky', 'skies', F, (a) => view(a, ...V, (s, w, h) => bands(s, w, h, [[hex('#5a3a8a'), 0.3], [hex('#c0508a'), 0.25], [hex('#ff8a6a'), 0.25], [hex('#ffd07a'), 0.2]])));
  P('bed-sun', 'Square setting sun', 'sky', 'sun-moon', F, (a) => view(a, ...V, (s) => s.rect(22, 18, 8, 8, hex('#fff0b0'))));
  P('bed-rooftops', 'Rooftops in silhouette', 'sky', 'buildings', F, (a) => view(a, ...V, (s, w, h) => { s.rect(0, h - 5, w, 5, hex('#3a2050')); s.rect(6, h - 9, 7, 4, hex('#3a2050')); s.rect(26, h - 7, 10, 2, hex('#3a2050')); }));
  P('bed-window', 'Two-pane window, pink frame', 'far', 'windows', F, (a) => frame(a, ...V, C('f0c8d8 d09ab8 8a5a88'), { cols: 2, shadow: WL[2] }));
  P('bed-fairy-lights', 'String of fairy lights, taking turns', 'far', 'lights', F, (a, f) => fairy(a, 0, 239, 7, 7, f, C('ffe27a ff8ab0 8ae8ff'), hex('#44243c'), WL[2]));
  P('bed-poster', 'Poster, gold peak on navy', 'far', 'decor', F, (a) => poster(a, 214, 28, 18, 24, C('2a2050 ffd27a 6ad0ff'), 1, WL[2]));
  P('bed-floor', 'Plank floor, mulberry', 'mid', 'floors', F, (a) => floorStrip(a, FL, 98));
  P('bed-bed', 'Wooden bed with a white mattress', 'mid', 'furniture', F, (a) => {
    a.rect(8, 92, 96, 14, FL[2]);
    a.rect(4, 58, 6, 44, BD[1]); a.rect(4, 58, 6, 1, BD[0]); a.rect(9, 59, 1, 43, BD[2]);
    a.rect(10, 78, 90, 8, hex('#fff4e8')); a.rect(10, 86, 90, 10, BD[1]); a.rect(10, 95, 90, 1, BD[2]); a.rect(98, 74, 4, 28, BD[1]); a.rect(101, 75, 1, 27, BD[2]); a.rect(98, 74, 4, 1, BD[0]);
  });
  P('bed-pillow', 'White pillow', 'near', 'props', F, (a) => { a.rect(12, 71, 20, 8, hex('#fff4e8')); a.rect(12, 78, 20, 1, hex('#d8c0c8')); a.rect(31, 72, 1, 7, hex('#d8c0c8')); });
  P('bed-blanket', 'Teal quilted blanket', 'near', 'props', F, (a) => { a.rect(36, 75, 62, 14, BL[1]); a.rect(36, 75, 62, 2, BL[0]); a.rect(36, 87, 62, 2, BL[2]); a.rect(36, 75, 3, 14, BL[0]); for (const x of [54, 72, 88]) a.rect(x, 79, 1, 8, BL[2]); });
  P('bed-tv-stand', 'Low television stand, two doors', 'mid', 'furniture', F, (a) => { a.rect(144, 92, 80, 12, FL[2]); box(a, 140, 84, 80, 14, ST, 2, 2); a.rect(144, 88, 34, 7, ST[2]); a.rect(182, 88, 34, 7, ST[2]); });
  P('bed-console', 'White game console, light blinking', 'near', 'props', F, (a, f) => { a.rect(148, 90, 18, 4, hex('#e8e4f4')); a.rect(148, 93, 18, 1, hex('#a8a0c0')); a.put(163, 91, f % 24 < 18 ? hex('#7aff9a') : hex('#3a7a50')); });
  P('bed-television', 'Television playing a bat-and-ball game', 'near', 'screens', F, (a, f) => monitor(a, 150, 44, 58, 36, C('4a4468 2c2848 18152c'), (x, y, w, h) => {
    a.rect(x, y, w, h, hex('#10183a')); const st = (f >> 1) % 12, p = [[8, 26], [14, 20], [20, 14], [26, 8], [32, 14], [38, 20], [44, 26], [38, 20], [32, 14], [26, 8], [20, 14], [14, 20]][st];
    for (let i = 0; i < 8; i++) a.rect(x + 3 + i * 6, y + 3, 5, 2, C('ff7ab6 ffd36a 7ad7ff 9dff8a')[i % 4]);
    a.rect(x + p[0], y + p[1], 2, 2, WHITE); a.rect(x + Math.max(2, Math.min(w - 12, p[0] - 4)), y + h - 3, 10, 1, hex('#7ad7ff'));
  }, 1));
  P('bed-rug', 'Pink rug with gold stripes', 'mid', 'decor', F, (a) => { a.rect(108, 108, 86, 14, hex('#e07a90')); a.rect(108, 108, 86, 1, hex('#ffa8b8')); a.rect(112, 111, 78, 1, hex('#ffd07a')); a.rect(112, 118, 78, 1, hex('#ffd07a')); a.rect(108, 121, 86, 1, hex('#a84a68')); });
  P('bed-controller', 'Game controller and its cable', 'near', 'props', F, (a) => { a.rect(160, 112, 10, 4, hex('#e8e4f4')); a.rect(160, 115, 10, 1, hex('#a8a0c0')); a.put(162, 113, hex('#ff5a7a')); a.put(167, 113, hex('#5ab8ff')); a.line(165, 111, 158, 98, hex('#44243c')); });
  P('bed-gaming-chair', 'Dark gaming chair back with armrests', 'front', 'foreground', F, (a) => {
    rimmed(a, hex('#8e549c'), (s) => {
      s.rect(53, 88, 20, 1, FG); s.rect(51, 89, 24, 2, FG); s.rect(50, 91, 26, 10, FG); s.rect(52, 101, 22, 1, FG); s.rect(56, 102, 14, 3, FG);
      s.rect(48, 105, 30, 1, FG); s.rect(45, 106, 36, 1, FG); quad(s, 107, 43, 82, 113, 41, 84, FG); quad(s, 114, 41, 84, 134, 46, 79, FG);
      for (const x of [28, 86]) { s.rect(x, 119, 12, 3, FG); s.rect(x + 4, 122, 3, 13, FG); }
    });
    a.rect(56, 110, 2, 25, hex('#4a2654')); a.rect(68, 110, 2, 25, hex('#4a2654')); a.rect(57, 94, 12, 1, hex('#4a2654'));
  });
  P('bed-shelf-end', 'Dark shelf end', 'front', 'foreground', F, (a) => { a.rect(226, 70, 14, 65, FG); a.rect(220, 104, 6, 31, FG); });
  SCENES.push({ id: F, name: 'Cosy bedroom', w: W, h: H, parts: [
    at('bed-wall'), at('bed-sunset-sky'), at('bed-sun'), at('bed-rooftops'), at('bed-window'), at('bed-fairy-lights'), at('bed-poster'),
    at('bed-floor'), at('bed-bed'), at('bed-pillow'), at('bed-blanket'), at('bed-tv-stand'), at('bed-console'), at('bed-television'), at('bed-rug'), at('bed-controller'),
    at('bed-gaming-chair'), at('bed-shelf-end'),
  ] });
}

// ================= messy dorm =================
{
  const F = 'ra-dorm', WL = C('c4e6cc a2d2b2 7cb494'), FL = C('9a8cc0 8072ac 64568e'), FG = hex('#1e2c3a'), SH = hex('#86bc9c');
  const WD = C('f0c890 d0a068 a07040'), BL = C('ff9ab0 e0607a a83a58'), V = [14, 16, 40, 40];
  P('dorm-wall', 'Mint wall with a pale skirting', 'sky', 'walls', F, (a) => wall(a, WL, 98, { base: C('e8f4e0 c8dcc0 7cb494') }));
  P('dorm-sky', 'Day sky through a window', 'sky', 'skies', F, (a) => view(a, ...V, (s, w, h) => bands(s, w, h, [[hex('#8acdf0'), 0.6], [hex('#b8e4f6'), 0.4]])));
  P('dorm-cloud', 'Tiny white cloud, nudging along', 'sky', 'clouds', F, (a, f) => view(a, ...V, (s) => cloud(s, 18 + [0, 1][(f / 24 | 0) % 2], 28, 14, WHITE)));
  P('dorm-blind', 'Half-open blind, one slat hanging crooked', 'far', 'windows', F, (a) => view(a, ...V, (s, w) => { for (let i = 0; i < 4; i++) { s.rect(0, i * 4, w, 3, hex('#f4f0dc')); s.rect(0, i * 4 + 2, w, 1, hex('#c8c0a0')); } s.line(0, 16, w, 19, hex('#f4f0dc')); s.line(0, 17, w, 20, hex('#c8c0a0')); }));
  P('dorm-window', 'Single-pane window, white frame', 'far', 'windows', F, (a) => frame(a, ...V, C('ffffff e4eadc aab8a0'), { shadow: SH, cols: 1 }));
  P('dorm-poster-sun', 'Poster, sun over a hill, orange', 'far', 'decor', F, (a) => poster(a, 66, 22, 20, 26, C('ff8a6a ffe08a c0503a'), 0, SH));
  P('dorm-poster-stripes', 'Small poster, stripes on blue', 'far', 'decor', F, (a) => poster(a, 92, 30, 16, 14, C('5a6ad0 ffe08a a0b0ff'), 2, SH));
  P('dorm-poster-crooked', 'Crooked yellow poster with a loose corner', 'far', 'decor', F, (a) => { quad(a, 52, 112, 129, 70, 110, 127, SH); quad(a, 50, 110, 127, 68, 108, 125, hex('#ffe08a')); disc(a, 118, 59, 4, 4, hex('#e0607a')); a.put(126, 51, SH); a.put(125, 51, hex('#fff6c0')); });
  P('dorm-floor', 'Lilac floor, plain', 'mid', 'floors', F, (a) => floorStrip(a, FL, 98, 0));
  P('dorm-loft-bed', 'Loft bed with a ladder', 'mid', 'furniture', F, (a) => {
    a.rect(142, 44, 94, 58, SH);
    a.rect(138, 24, 4, 78, WD[1]); a.rect(141, 24, 1, 78, WD[2]); a.rect(230, 24, 4, 78, WD[1]); a.rect(233, 24, 1, 78, WD[2]);
    a.rect(138, 40, 96, 6, WD[1]); a.rect(138, 40, 96, 1, WD[0]); a.rect(138, 45, 96, 1, WD[2]); a.rect(142, 34, 88, 6, hex('#fff8ec'));
    for (let y = 52; y < 98; y += 9) a.rect(224, y, 6, 2, WD[2]);
    a.rect(223, 46, 1, 56, WD[2]);
  });
  P('dorm-pillow', 'Flat white pillow', 'near', 'props', F, (a) => { a.rect(150, 31, 18, 5, WHITE); a.rect(150, 35, 18, 1, hex('#d0c8c0')); });
  P('dorm-blanket', 'Pink blanket sliding off the bed', 'near', 'props', F, (a) => { a.rect(172, 31, 58, 9, BL[1]); a.rect(172, 31, 58, 1, BL[0]); quad(a, 40, 186, 212, 52, 190, 206, BL[1]); quad(a, 40, 208, 212, 52, 204, 206, BL[2]); });
  P('dorm-desk', 'Plain pine desk', 'mid', 'furniture', F, (a) => table(a, 146, 78, 70, 22, WD, 3, 2));
  P('dorm-laptop', 'Grey laptop, screen flickering', 'near', 'screens', F, (a, f) => { a.rect(160, 62, 24, 15, hex('#8088a8')); a.rect(162, 64, 20, 11, f % 16 < 14 ? hex('#d8f0ff') : hex('#b8d8f0')); a.rect(164, 66, 10, 1, hex('#5a6ad0')); a.rect(164, 68, 14, 1, hex('#8088a8')); a.rect(164, 70, 7, 1, hex('#8088a8')); a.rect(156, 77, 32, 1, hex('#c4c8dc')); });
  P('dorm-desk-fan', 'Blue desk fan, spinning', 'near', 'props', F, (a, f) => {
    const st = (f >> 1) % 3; a.rect(198, 75, 8, 3, hex('#5a6ad0')); a.rect(201, 70, 2, 5, hex('#5a6ad0')); disc(a, 202, 65, 6, 6, hex('#5a6ad0')); disc(a, 202, 65, 5, 5, hex('#dce8ff'));
    [[[-4, 0, 4, 0]], [[-3, -3, 3, 3]], [[-3, 3, 3, -3]]][st].forEach(([x0, y0, x1, y1]) => { a.line(202 + x0, 65 + y0, 202 + x1, 65 + y1, hex('#8a9ad8')); }); a.put(202, 65, hex('#3a4aa0'));
  });
  P('dorm-desk-books', 'Two books standing up', 'near', 'props', F, (a) => books(a, 146, 70, 10, 8, C('ffd05a 5ab8e8'), WD[2], 3));
  P('dorm-clothes-pile', 'Pile of clothes, pink and blue', 'near', 'props', F, (a) => { disc(a, 40, 100, 18, 7, hex('#e0607a')); disc(a, 32, 97, 8, 4, hex('#ff9ab0')); disc(a, 50, 102, 10, 4, hex('#5a6ad0')); a.rect(22, 105, 38, 2, FL[2]); });
  P('dorm-pizza-box', 'Pizza box', 'near', 'props', F, (a) => { a.rect(84, 104, 26, 5, hex('#f0c890')); a.rect(84, 104, 26, 1, hex('#fff0c8')); a.rect(84, 108, 26, 1, hex('#a07040')); disc(a, 97, 106, 3, 1, hex('#e0607a')); a.rect(88, 110, 26, 1, FL[2]); });
  P('dorm-sock', 'Lost sock', 'near', 'props', F, (a) => { a.rect(122, 112, 8, 3, WHITE); a.rect(128, 109, 3, 4, WHITE); a.rect(122, 112, 2, 3, hex('#e0607a')); });
  P('dorm-backpack', 'Dark backpack', 'front', 'foreground', F, (a) => { disc(a, 20, 124, 18, 16, FG); a.rect(2, 124, 37, 11, FG); a.rect(10, 116, 20, 1, hex('#34485a')); a.rect(14, 104, 12, 5, FG); erase(a, (b) => b.rect(17, 106, 6, 2, FG)); });
  P('dorm-laundry-basket', 'Dark laundry basket, heaped', 'front', 'foreground', F, (a) => { quad(a, 112, 186, 236, 134, 192, 230, FG); disc(a, 204, 110, 12, 5, FG); disc(a, 222, 108, 10, 6, FG); for (let x = 196; x < 228; x += 6) a.rect(x, 118, 2, 12, hex('#34485a')); });
  SCENES.push({ id: F, name: 'Messy dorm', w: W, h: H, parts: [
    at('dorm-wall'), at('dorm-sky'), at('dorm-cloud'), at('dorm-blind'), at('dorm-window'), at('dorm-poster-sun'), at('dorm-poster-stripes'), at('dorm-poster-crooked'),
    at('dorm-floor'), at('dorm-loft-bed'), at('dorm-pillow'), at('dorm-blanket'), at('dorm-desk'), at('dorm-laptop'), at('dorm-desk-fan'), at('dorm-desk-books'),
    at('dorm-clothes-pile'), at('dorm-pizza-box'), at('dorm-sock'),
    at('dorm-backpack'), at('dorm-laundry-basket'),
  ] });
}

// ================= streaming room =================
{
  const F = 'ra-stream-room', WL = C('4a3a80 362a64 241c48'), FG = hex('#0e0a20'), led = (f) => C('ff5ab8 5ad8ff 8aff9a')[(f / 16 | 0) % 3];
  const DK = C('6a5a90 4a3c70 2e2450'), MC = C('5a5680 38345c 1c1a38');
  P('stream-wall', 'Indigo studio wall', 'sky', 'walls', F, (a) => { wall(a, WL, 98, { ceil: 0 }); a.rect(0, 0, W, 3, WL[2]); });
  P('stream-led-strip', 'Ceiling light strip, changing colour', 'far', 'lights', F, (a, f) => { a.rect(0, 3, W, 1, led(f)); dz(a, 0, 4, W, 3, led(f)); });
  const foam = (d) => (a) => { const x = 142 + d * 15, y = 14; a.rect(x, y, 14, 14, d ? hex('#5a4a98') : hex('#44367c')); a.rect(x, y, 14, 1, d ? hex('#7a6ab8') : hex('#5a4a98')); a.rect(x + 13, y + 1, 1, 13, WL[2]); a.rect(x, y + 13, 14, 1, WL[2]); };
  P('stream-foam-dark', 'Foam sound panel, dark', 'far', 'decor', F, foam(0));
  P('stream-foam-light', 'Foam sound panel, light', 'far', 'decor', F, foam(1));
  P('stream-sign', 'Red lit sign, blinking', 'far', 'lights', F, (a, f) => { const on = f % 24 < 14; a.rect(23, 19, 34, 14, WL[2]); a.rect(20, 16, 34, 14, hex('#1c1534')); a.rect(21, 17, 32, 12, on ? hex('#ff4a5a') : hex('#6a2238')); disc(a, 28, 23, 2, 2, on ? WHITE : hex('#a84a5a')); a.rect(34, 21, 14, 1, on ? HLT : hex('#a84a5a')); a.rect(34, 24, 10, 1, on ? HLT : hex('#a84a5a')); });
  P('stream-shelf', 'Wall shelf, purple', 'far', 'furniture', F, (a) => shelf(a, 68, 40, 44, C('8a6ab0 6a4a94 44306a'), WL[2]));
  P('stream-gold-box', 'Gold box', 'far', 'props', F, (a) => box(a, 72, 31, 8, 9, C('ffd27a e0a040 9a6a1a'), 2, 1));
  P('stream-orb', 'Blue orb on a base', 'far', 'props', F, (a) => { disc(a, 90, 35, 4, 4, hex('#5ad8ff')); a.rect(88, 38, 5, 2, hex('#2a88b0')); });
  P('stream-cactus', 'Cactus in a pink pot', 'far', 'plants', F, (a) => plant(a, 100, 40, 2, C('ff9ab0 e0607a a83a58'), C('8ae0a0 4aa878 2a7058')));
  P('stream-floor', 'Dark plank floor, indigo', 'mid', 'floors', F, (a) => floorStrip(a, C('3a2e60 2a2048 1c1534'), 98));
  P('stream-desk', 'Long desk, purple', 'mid', 'furniture', F, (a) => { a.rect(126, 88, 108, 14, WL[2]); a.rect(126, 84, 4, 18, DK[2]); a.rect(226, 84, 4, 18, DK[2]); a.rect(120, 80, 116, 4, DK[1]); a.rect(120, 80, 116, 1, DK[0]); a.rect(120, 84, 116, 1, DK[2]); });
  P('stream-monitor-live', 'Monitor showing a live stream and chat', 'near', 'screens', F, (a, f) => monitor(a, 150, 48, 42, 26, MC, (x, y, w, h) => { a.rect(x, y, w, h, hex('#141a3a')); a.rect(x + 2, y + 2, 24, 15, hex('#2a3a7a')); const st = (f >> 2) % 4; a.rect(x + 8 + [0, 3, 6, 3][st], y + 8, 5, 6, hex('#ffd27a')); a.rect(x + 28, y + 2, 8, 1, led(f)); for (let i = 0; i < 5; i++) a.rect(x + 28, y + 5 + i * 3, [8, 5, 7, 4, 6][(i + (f >> 3) % 3) % 5], 1, hex('#8a8ac0')); a.rect(x + 2, y + 19, 34, 2, hex('#ff4a5a')); }));
  P('stream-monitor-code', 'Side monitor, code arriving line by line', 'near', 'screens', F, (a, f) => monitor(a, 196, 52, 28, 22, MC, (x, y, w, h) => code(a, x, y, w, h, f, hex('#141a3a'), C('5ad8ff ff5ab8 8aff9a'), 5)));
  P('stream-keyboard', 'Keyboard, plain slate', 'near', 'props', F, (a) => { a.rect(156, 77, 26, 3, MC[1]); a.rect(156, 77, 26, 1, MC[0]); });
  P('stream-microphone', 'Microphone on a desk arm', 'near', 'props', F, (a) => { a.rect(130, 78, 6, 2, MC[0]); a.line(133, 78, 130, 58, MC[0]); a.line(130, 58, 142, 66, MC[0]); a.rect(140, 64, 5, 10, hex('#c8c4e0')); a.rect(140, 64, 5, 2, WHITE); a.rect(144, 66, 1, 8, hex('#8a84b0')); a.rect(141, 74, 3, 2, MC[2]); });
  P('stream-ring-light', 'Ring light on a stand', 'mid', 'lights', F, (a, f) => { a.rect(34, 58, 2, 42, hex('#5a5680')); a.rect(26, 98, 18, 2, hex('#5a5680')); disc(a, 35, 52, 11, 11, f % 48 < 46 ? hex('#fff6dc') : hex('#d8d0b8')); erase(a, (b) => disc(b, 35, 52, 7, 7, FG)); });
  P('stream-chair-back', 'Tall dark chair back, rounded', 'front', 'foreground', F, (a) => { a.rect(166, 92, 32, 43, FG); disc(a, 182, 92, 16, 6, FG); a.rect(176, 84, 12, 6, FG); a.rect(172, 100, 20, 1, hex('#221a44')); a.rect(160, 112, 6, 5, FG); a.rect(198, 112, 6, 5, FG); });
  P('stream-camera', 'Dark camera on a tripod, red light blinking', 'front', 'foreground', F, (a, f) => { a.rect(70, 106, 20, 12, FG); a.rect(90, 109, 6, 6, FG); a.rect(78, 118, 4, 17, FG); a.line(79, 120, 68, 134, FG); a.line(80, 120, 92, 134, FG); a.put(73, 109, f % 12 < 6 ? hex('#ff4a5a') : FG); });
  const panels = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const d = (i + j) & 1; panels.push(at(d ? 'stream-foam-light' : 'stream-foam-dark', (i - d) * 15, j * 15)); }
  SCENES.push({ id: F, name: 'Streaming room', w: W, h: H, parts: [
    at('stream-wall'), at('stream-led-strip'), ...panels, at('stream-sign'), at('stream-shelf'), at('stream-gold-box'), at('stream-orb'), at('stream-cactus'),
    at('stream-floor'), at('stream-desk'), at('stream-monitor-live'), at('stream-monitor-code'), at('stream-keyboard'), at('stream-microphone'), at('stream-ring-light'),
    at('stream-chair-back'), at('stream-camera'),
  ] });
}

// ================= living room =================
{
  const F = 'ra-living-room', WL = C('f4c48a e0a070 c07a58'), FL = C('b07050 8e5440 6a3a30'), FG = hex('#3a1c28'), SH = hex('#c88460');
  const SF = C('6ac4b8 409a98 286e78'), TB = C('e0a868 b87c40 8a5628'), V = [14, 16, 44, 44];
  P('living-wall', 'Apricot wall with a cream skirting', 'sky', 'walls', F, (a) => wall(a, WL, 98, { base: C('fff0d8 f0d8b8 c07a58') }));
  P('living-evening-sky', 'Evening sky through a window, violet to gold', 'sky', 'skies', F, (a) => view(a, ...V, (s, w, h) => bands(s, w, h, [[hex('#7a5aa8'), 0.3], [hex('#e0709a'), 0.25], [hex('#ff9a6a'), 0.25], [hex('#ffd07a'), 0.2]])));
  P('living-sun', 'Round setting sun', 'sky', 'sun-moon', F, (a) => view(a, ...V, (s, w, h) => disc(s, 28, h - 8, 6, 6, hex('#fff0b0'))));
  P('living-hill', 'Dusk hill in silhouette', 'sky', 'mountains', F, (a) => view(a, ...V, (s, w, h) => { s.rect(0, h - 6, w, 6, hex('#5a3a70')); disc(s, 8, h - 6, 8, 5, hex('#5a3a70')); }));
  P('living-window', 'Four-pane window, cream frame', 'far', 'windows', F, (a) => frame(a, ...V, C('fff4e0 f0d8b8 c09a78'), { cols: 2, rows: 2, shadow: SH }));
  P('living-lamp-light', 'Lamp light on the wall', 'far', 'lights', F, (a) => quad(a, 44, 116, 132, 96, 96, 152, WL[0]));
  P('living-poster-sun', 'Framed print, sun over a hill', 'far', 'decor', F, (a) => poster(a, 72, 24, 18, 14, C('fff4e0 ff8a6a 5aa8a8'), 0, SH));
  P('living-poster-peak', 'Small framed print, white peak on teal', 'far', 'decor', F, (a) => poster(a, 94, 28, 12, 12, C('5aa8a8 fff4e0 2a7880'), 1, SH));
  P('living-television', 'Wall television showing a landscape', 'far', 'screens', F, (a, f) => { monitor(a, 164, 38, 56, 34, C('5a4a5a 3a2c3c 201824'), (x, y, w, h) => { a.rect(x, y, w, h, hex('#2a3a6a')); const k = (f >> 3) % 3; a.rect(x, y + h - 10, w, 10, hex('#3a8a6a')); disc(a, x + 12 + k * 4, y + 9, 4, 4, hex('#ffe08a')); quad(a, y + 10, x + 34, x + 34, y + h - 10, x + 22, x + 46, hex('#5a6aa8')); a.rect(x + 4 + k * 14, y + h - 6, 6, 2, hex('#8ad0a0')); }, 0); a.rect(167, 75, 56, 2, SH); });
  P('living-media-shelf', 'Wall shelf with a media player', 'far', 'furniture', F, (a, f) => { box(a, 168, 80, 48, 6, TB, 2, 1); a.rect(176, 82, 10, 2, hex('#201824')); a.put(210, 82, f % 24 < 18 ? hex('#7aff9a') : hex('#3a7a50')); a.rect(172, 90, 48, 2, SH); });
  P('living-floor', 'Plank floor, terracotta', 'mid', 'floors', F, (a) => floorStrip(a, FL, 98));
  P('living-floor-lamp', 'Floor lamp with a cream shade', 'mid', 'lights', F, (a, f) => { a.rect(123, 52, 2, 46, hex('#6a3a30')); a.rect(117, 96, 14, 2, hex('#6a3a30')); quad(a, 36, 118, 130, 50, 112, 136, f % 48 < 46 ? hex('#fff0b0') : hex('#ffe08a')); a.rect(112, 50, 25, 1, hex('#e0a040')); });
  P('living-sofa', 'Teal sofa', 'mid', 'furniture', F, (a) => {
    a.rect(24, 92, 88, 12, FL[2]);
    a.rect(22, 62, 84, 24, SF[1]); a.rect(22, 62, 84, 2, SF[0]); a.rect(104, 64, 2, 22, SF[2]); a.rect(63, 66, 1, 16, SF[2]);
    a.rect(14, 72, 12, 28, SF[1]); a.rect(14, 72, 12, 2, SF[0]); a.rect(24, 74, 2, 26, SF[2]); a.rect(102, 72, 12, 28, SF[1]); a.rect(102, 72, 12, 2, SF[0]); a.rect(112, 74, 2, 26, SF[2]);
    a.rect(26, 84, 76, 8, SF[0]); a.rect(26, 91, 76, 1, SF[1]); a.rect(26, 92, 76, 8, SF[2]); a.rect(63, 84, 1, 8, SF[1]);
  });
  P('living-cushion-yellow', 'Yellow cushion', 'near', 'props', F, (a) => { a.rect(30, 72, 14, 12, hex('#ffd07a')); a.rect(30, 72, 14, 1, HLT); a.rect(42, 73, 2, 11, hex('#e0a040')); });
  P('living-cushion-orange', 'Orange cushion', 'near', 'props', F, (a) => { a.rect(84, 74, 12, 10, hex('#ff8a6a')); a.rect(94, 75, 2, 9, hex('#c0503a')); });
  P('living-cat', 'Cream cat asleep, tail flicking now and then', 'near', 'animals', F, (a, f) => cat(a, 52, 84, C('fff4e0 f0e0d0 b8a090'), f));
  P('living-coffee-table', 'Low wooden coffee table', 'mid', 'furniture', F, (a) => { a.rect(138, 108, 52, 3, FL[2]); table(a, 134, 96, 52, 14, TB, 3, 4); });
  P('living-mug', 'Cream mug, steaming', 'near', 'props', F, (a, f) => mug(a, 146, 96, C('fff4e0 f0d8b8 c09a78'), f, WHITE, hex('#f0d8b8')));
  P('living-book-stack', 'Two books lying flat', 'near', 'props', F, (a) => { a.rect(160, 94, 14, 2, hex('#ff8a6a')); a.rect(162, 92, 12, 2, hex('#5aa8a8')); });
  P('living-armchair-back', 'Dark armchair back, rounded', 'front', 'foreground', F, (a) => { disc(a, 212, 118, 24, 12, FG); a.rect(188, 118, 49, 17, FG); a.rect(196, 110, 30, 1, hex('#5a3040')); });
  P('living-fg-plant', 'Dark leafy plant on a ledge, maroon', 'front', 'foreground', F, (a) => { fgLeaves(a, 12, 120, FG); a.rect(0, 130, 40, 5, FG); });
  SCENES.push({ id: F, name: 'Living room', w: W, h: H, parts: [
    at('living-wall'), at('living-evening-sky'), at('living-sun'), at('living-hill'), at('living-window'), at('living-lamp-light'), at('living-poster-sun'), at('living-poster-peak'), at('living-television'), at('living-media-shelf'),
    at('living-floor'), at('living-floor-lamp'), at('living-sofa'), at('living-cushion-yellow'), at('living-cushion-orange'), at('living-cat'), at('living-coffee-table'), at('living-mug'), at('living-book-stack'),
    at('living-armchair-back'), at('living-fg-plant'),
  ] });
}

export const PIECES = PARTS;

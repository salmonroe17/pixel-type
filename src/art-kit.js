// The painter behind the detailed illustrations in src/art.js. Everything is drawn onto a small
// grid with a fixed light (up and to the left), colour ramps that run dark to light, and ordered
// dither between the steps of a ramp, so shading stays on the pixel grid. No browser or Node APIs.

export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// A ramp: one material's colours from deepest shadow to brightest light.
export const ramp = (...list) => list.map(hex);
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
// The light every piece shares: from the upper left, a little toward the viewer.
export const LIGHT = (() => { const v = [-0.55, -0.65, 0.52], n = Math.hypot(...v); return v.map((k) => k / n); })();

export class Art {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Uint8ClampedArray(w * h * 4); }
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.px[(y * this.w + x) * 4 + 3] > 0; }
  // One pixel. `a` under 1 lays the colour over what is there.
  put(x, y, c, a = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const p = (y * this.w + x) * 4, d = this.px;
    if (a >= 1 || !d[p + 3]) { d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = a >= 1 ? 255 : Math.round(a * 255); return; }
    d[p] += (c[0] - d[p]) * a; d[p + 1] += (c[1] - d[p + 1]) * a; d[p + 2] += (c[2] - d[p + 2]) * a;
  }
  rect(x, y, w, h, c, a = 1) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c, a); }
  line(x0, y0, x1, y1, c, a = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, a); }
  // One pixel from a ramp: `v` runs 0 (shadow) to 1 (light), dithered between neighbouring steps.
  tone(x, y, r, v) { const f = clamp(v) * (r.length - 1), i = Math.floor(f); this.put(x, y, r[Math.min(r.length - 1, i + (f - i > dith(x, y) ? 1 : 0))]); }
  // A box shaded by fn(u, v, x, y), which returns 0 to 1; u and v run 0 to 1 across and down it.
  fill(x, y, w, h, r, fn) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.tone(x + i, y + j, r, fn(w > 1 ? i / (w - 1) : 0, h > 1 ? j / (h - 1) : 0, x + i, y + j)); }
  // A round form lit like a ball. `flat` (0 to 1) presses it toward one even tone.
  ball(cx, cy, rx, ry, r, flat = 0, gain = 1) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny;
      if (d > 1) continue;
      const nz = Math.sqrt(1 - d), lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      this.tone(x, y, r, clamp((0.5 + lit * 0.62) * gain) * (1 - flat) + 0.55 * flat);
    }
  }
  // A soft shadow on the ground: a dithered ellipse, only where nothing is drawn yet. Lay it after the outline.
  shadow(cx, cy, rx, ry, c, strength = 0.6) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d <= 1 && !this.has(x, y) && (1 - d) * strength * 1.6 > dith(x, y)) this.put(x, y, c);
    }
  }
  // A dark line round everything drawn so far, one pixel outside it.
  outline(c) {
    const edge = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) this.put(x, y, c);
  }
  // Another drawing laid on top, its clear pixels left clear.
  stamp(src, dx, dy) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const p = (y * src.w + x) * 4; if (src.px[p + 3]) this.put(dx + x, dy + y, [src.px[p], src.px[p + 1], src.px[p + 2]]); }
  }
}

// ---- the house style's helpers, shared by every art file ----
export const ART_FPS = 12;
export const INK = hex('#120a1c'), GROUND = hex('#0c0716');
export const cut = (a, ...pts) => { for (const [x, y] of pts) a.px.fill(0, (y * a.w + x) * 4, (y * a.w + x) * 4 + 4); };
export const floor = (a, y, x0, x1) => { for (let r = 0; r < 2; r++) for (let x = x0 + r * 2; x <= x1 - r * 2; x++) if (!a.has(x, y + r)) a.put(x, y + r, GROUND); };
export const T = (...h) => h.map(hex);
// a box lit from the upper left: light along the top, shadow down the right and along the bottom
export const box3 = (a, x, y, w, h, [l, m, d], sd = 2, bd = 1) => { a.rect(x, y, w, h, m); a.rect(x, y, w, 1, l); if (sd) a.rect(x + w - sd, y + 1, sd, h - 1, d); if (bd) a.rect(x, y + h - bd, w, bd, d); };
// a ball in three flat bands, or only the part `keep` allows
export const orb = (a, cx, cy, r, [l, m, d], keep) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6 && (!keep || keep(cx + x, cy + y))) a.put(cx + x, cy + y, x + y < -r * 0.75 ? l : x + y > r * 0.7 ? d : m); };
export const HLT = hex('#fff6c8'), GOLD = T('#ffe27a', '#e0a92e', '#9a6a14'), STEEL = T('#e6ebf5', '#a9b2c8', '#68708c'), BROWN = T('#c98a4b', '#9a5f2e', '#643a1e');
export const star = (a, x, y, c, c2) => { a.put(x, y, c); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(x + dx, y + dy, c2); };

// Pixel Cinema: one wide shot built from stacked layers, the way a film background is.
// Back to front: sky and sun, cloud banks, two hazy ridges, pylons running to the horizon, birds,
// a hill with two of our characters, a field of swaying flowers, large foreground flowers and
// drifting pollen. A lighting pass then goes over the whole picture: shadows, the time of day,
// light rays, the sun's glow, darker corners, colour fringe, grain and a dither to a few tones.
// Every amount is a setting (CINE_DEFAULTS), so the app can put a slider on it.
// It is our own scene; reference films set the ambition, not the picture.
import { CAST, drawBody } from './characters.js';

export const CINE_W = 480, CINE_H = 200, CINE_FPS = 12;
const W = CINE_W, H = CINE_H, HORIZON = 118, VANISH = 150;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (u) => u * u * (3 - 2 * u);
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

// Shared with the other shots (src/cinema-rain.js).
export const cineTools = { hex, mix, clamp, hash, noise, fbm, BAYER };

// Times of day. Each is a sky, the colour of distance (haze), of shadow and of the light's edge,
// and how much light there is on things (ambient).
const stops = (...s) => s.map(([at, c]) => [at, hex(c)]);
export const CINE_MOODS = [
  { id: 'golden', name: 'Golden hour', sky: stops([0, '#27285a'], [0.3, '#5b4689'], [0.55, '#c9647e'], [0.75, '#ff9f6e'], [0.92, '#ffd896'], [1, '#fff0bc']), haze: '#ffb884', shade: '#2c1c3a', rim: '#ffe2a4', sun: '#fffbe0', cloud: ['#4a3f7a', '#ffd2a6'], soil: ['#b06a4c', '#2a1a2c'], ambient: 1 },
  { id: 'dawn', name: 'Dawn', sky: stops([0, '#3a4a8a'], [0.4, '#8a9ad0'], [0.7, '#f0b8c8'], [0.9, '#ffe0c8'], [1, '#fff6dc']), haze: '#f6c8cc', shade: '#3a3258', rim: '#fff6e4', sun: '#ffffff', cloud: ['#6a72a8', '#ffe4d8'], soil: ['#a8788a', '#2c2440'], ambient: 0.95 },
  { id: 'dusk', name: 'Dusk', sky: stops([0, '#120f30'], [0.35, '#34205a'], [0.65, '#8a3a78'], [0.86, '#e0607a'], [1, '#ffa070']), haze: '#b45a86', shade: '#160f28', rim: '#ffae9a', sun: '#ffd0b0', cloud: ['#241a48', '#e87a8a'], soil: ['#6a3a5c', '#140c20'], ambient: 0.72 },
  { id: 'night', name: 'Night', sky: stops([0, '#05071a'], [0.45, '#0f1840'], [0.8, '#24346a'], [1, '#40508a']), haze: '#33447c', shade: '#050714', rim: '#cfe0ff', sun: '#f4f8ff', cloud: ['#0e1434', '#5a6aa4'], soil: ['#28305a', '#070814'], ambient: 0.42, stars: true },
];
// Every setting runs from 0 to 1 except `mood` (an id above) and `tones` (colour steps per channel).
export const CINE_DEFAULTS = {
  mood: 'golden',
  sun: 0.31, height: 0.32, glow: 0.55, rim: 0.7, rays: 0.3,        // light
  shadow: 0.6, vignette: 0.5,                                      // shadow
  haze: 0.55, clouds: 0.5, wind: 0.5, flowers: 0.6, foreground: 0.6, pollen: 0.5, birds: 0.5,   // the scene
  drift: 0.5, bars: 0, fringe: 0.3, grain: 0.25, tones: 14,        // camera and film
};
// The top of the ground: a long rise with its crest where the two figures stand.
const hillY = (x) => 152 - 27 * Math.exp(-(((x - 306) / 135) ** 2)) - 5 * Math.exp(-(((x - 60) / 90) ** 2));
const FIGURES = [[CAST.find((c) => c.name === 'Rookie'), 290, 0], [CAST.find((c) => c.name === 'Bolt'), 318, 0.4]];
const PETALS = ['#ff5a46', '#ff7a4a', '#ffd25a', '#fff0d8', '#ff4a6a'].map(hex);
const SKY_L = 0, FAR_L = 1, FIELD_L = 2, FIGURE_L = 3, NEAR_L = 4;

// One frame, `t` seconds into the shot. Returns RGBA, CINE_W by CINE_H.
export function drawShot(t, settings = {}) {
  const o = { ...CINE_DEFAULTS, ...settings }, mood = CINE_MOODS.find((m) => m.id === o.mood) || CINE_MOODS[0];
  const HAZE = hex(mood.haze), SHADE = hex(mood.shade), RIM = hex(mood.rim), hz = o.haze / 0.55;
  const step = Math.floor(t * CINE_FPS), ts = step / CINE_FPS, wind = 0.3 + o.wind * 1.4;
  const cam = 52 * o.drift * (1 - Math.cos(ts * Math.PI * 2 / 24));   // a slow drift to the right and back
  const data = new Uint8ClampedArray(W * H * 4), layer = new Uint8Array(W * H);
  let L = SKY_L;
  const px = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y | 0) * W + (x | 0), p = i * 4; data[p] = c[0]; data[p + 1] = c[1]; data[p + 2] = c[2]; data[p + 3] = 255; layer[i] = L; };
  const rect = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); };
  const sx = 40 + o.sun * 400 - cam * 0.02, sy = HORIZON - 5 - o.height * 80;
  const skyAt = (u) => { const s = mood.sky; for (let i = 1; i < s.length; i++) if (u <= s[i][0]) return mix(s[i - 1][1], s[i][1], (u - s[i - 1][0]) / (s[i][0] - s[i - 1][0])); return s[s.length - 1][1]; };
  // the direction from a point to the light, for shading round things
  const facing = (cx, cy) => { const vx = sx - cx, vy = Math.min(sy - cy, -8), n = Math.hypot(vx, vy); return [vx / n, vy / n]; };

  // 1. Sky, stars, sun or moon, and cloud banks lit from underneath
  const cloudDark = hex(mood.cloud[0]), cloudLight = hex(mood.cloud[1]), sunCol = hex(mood.sun), cover = 0.47 + (0.5 - o.clouds) * 0.34;
  for (let y = 0; y < H; y++) {
    const base = skyAt(clamp(y / HORIZON));
    for (let x = 0; x < W; x++) {
      let c = base;
      if (mood.stars && y < HORIZON - 8 && hash(x, y) > 0.9935 && (step + Math.floor(hash(y, x) * 40)) % 40 > 3) c = hash(x + 1, y) > 0.5 ? hex('#ffffff') : hex('#9fb4f0');
      if (Math.hypot(x - sx, (y - sy) * 1.25) < 13) c = sunCol;
      else if (y < HORIZON + 4) for (const [yc, thick, scale, speed, depth] of [[38, 20, 70, 1.6, 0.05], [74, 12, 46, 2.6, 0.09]]) {
        if (Math.abs(y - yc) > thick * 2.2) continue;
        const dens = fbm((x + cam * depth * 10 + ts * speed * wind) / scale, y / (scale * 0.32) + yc) - cover - Math.abs(y - yc) / thick * 0.26 + (x / W) * 0.05;
        if (dens <= 0) continue;
        const under = clamp((y - yc) / thick * 0.9 + 0.55) * clamp(1.25 - Math.hypot(x - sx, y - sy) / 420);
        c = mix(cloudDark, cloudLight, dens < 0.035 ? 0.6 + o.rim * 0.4 : under > 0.62 ? 0.8 : under > 0.4 ? 0.45 : 0.12);
      }
      px(x, y, c);
    }
  }

  // 2. Two ridges, paler the further away they are
  L = FAR_L;
  for (const [depth, top, height, scale, col, haze] of [[0.1, 104, 22, 95, '#6a4f86', 0.62], [0.18, 112, 18, 60, '#4c3a6c', 0.4]]) {
    const c = mix(hex(col), HAZE, clamp(haze * hz, 0, 0.95));
    for (let x = 0; x < W; x++) {
      const y0 = Math.round(top - height * fbm((x + cam * depth * 10) / scale, depth * 40));
      for (let y = y0; y < H; y++) px(x, y, y === y0 ? mix(c, RIM, 0.5 * o.rim) : c);
    }
  }

  // 3. Pylons in a line to the horizon, with sagging wires between them
  const towers = [9, 6.4, 4.5, 3.1, 2.15, 1.5, 1.08].map((d) => ({ d, x: VANISH + (330 - cam * 2.2) / d, base: HORIZON + 34 / d, h: 112 / d, w: 15 / d, c: mix(hex('#30223f'), HAZE, clamp((1 - 1.25 / d ** 0.8) * hz, 0, 0.95)) }));
  towers.forEach((tw, i) => {
    const top = tw.base - tw.h, lit = mix(tw.c, RIM, 0.7 * o.rim), thick = tw.d < 1.6 ? 2 : 1, sunLeft = sx < tw.x;
    for (let k = 0; k < thick; k++) { line(tw.x - tw.w + k, tw.base, tw.x - tw.w * 0.22 + k, top, sunLeft ? lit : tw.c); line(tw.x + tw.w - k, tw.base, tw.x + tw.w * 0.22 - k, top, sunLeft ? tw.c : lit); }
    for (let b = 0; b < 5 && tw.d < 5; b++) {
      const ya = tw.base - tw.h * b / 5, yb = tw.base - tw.h * (b + 1) / 5, wa = tw.w * (1 - 0.78 * b / 5), wb = tw.w * (1 - 0.78 * (b + 1) / 5);
      line(tw.x - wa, ya, tw.x + wb, yb, tw.c); line(tw.x + wa, ya, tw.x - wb, yb, tw.c);
    }
    for (const a of [0.02, 0.2]) rect(tw.x - tw.w * 1.25, top + tw.h * a, Math.max(2, tw.w * 2.5), thick, tw.c);
    const nx = towers[i + 1];
    if (nx) for (const a of [0.02, 0.2]) for (const side of [-1.25, 1.25]) {
      const x0 = tw.x + tw.w * side, y0 = top + tw.h * a, x1 = nx.x + nx.w * side, y1 = nx.base - nx.h + nx.h * a;
      for (let k = 0; k <= 40; k++) { const u = k / 40; px(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 9 / tw.d), mix(tw.c, nx.c, u)); }
    }
  });

  // 4. Birds crossing the sky
  const birdCol = mix(hex('#3a2a4c'), SHADE, 0.4);
  for (let i = 0; i < Math.round(o.birds * 18); i++) {
    const bx = ((hash(i, 3) * 700 + ts * (7 + hash(i, 5) * 5)) % 620) - 70, by = 48 + hash(i, 9) * 42 + Math.sin(ts * 0.8 + i) * 3, d = (step + i * 2) % 6 < 3 ? -1 : 1;
    px(bx, by, birdCol); px(bx - 1, by + d, birdCol); px(bx + 1, by + d, birdCol); px(bx - 2, by + (d < 0 ? -2 : 1), birdCol); px(bx + 2, by + (d < 0 ? -2 : 1), birdCol);
  }

  // 5. The ground under the flowers
  L = FIELD_L;
  const ground = (x) => hillY(x + cam * 0.3), soilTop = hex(mood.soil[0]), soilLow = hex(mood.soil[1]);
  for (let x = 0; x < W; x++) {
    const y0 = Math.round(ground(x));
    for (let y = y0; y < H; y++) px(x, y, mix(soilTop, soilLow, clamp((y - y0) / (H - y0) * 1.5 + 0.1)));
  }

  // 6. Flowers in rows from the crest to the camera, and the two figures standing among them.
  // Figures are lit from behind: mostly shadow, with a bright edge on the side facing the light.
  const feet = FIGURES.map(([, fx]) => { const x = fx - cam * 0.3; return [x, ground(x)]; });
  const drawFigures = () => FIGURES.forEach(([who, , phase], n) => {
    L = FIGURE_L;
    const im = drawBody(who, 'idle', (ts / 1.6 + phase) % 1, 'back'), x0 = Math.round(feet[n][0] - 28), y0 = Math.round(feet[n][1] - 54), side = sx < feet[n][0] ? -1 : 1;
    const at = (x, y) => (x < 0 || y < 0 || x >= im.w || y >= im.h ? 0 : im.data[(y * im.w + x) * 4 + 3]);
    for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
      const p = (y * im.w + x) * 4;
      if (!im.data[p + 3]) continue;
      const own = [im.data[p], im.data[p + 1], im.data[p + 2]], edge = !at(x + side, y) || (!at(x, y - 1) && !at(x + side, y - 1));
      px(x0 + x, y0 + y, edge && o.rim > 0.05 ? mix(own, RIM, 0.4 + o.rim * 0.6) : mix(own, SHADE, 0.3 + o.shadow * 0.5));
    }
    L = FIELD_L;
  });
  const ROWS = 30, dense = 0.45 + o.flowers * 1.1;
  for (let r = 0; r < ROWS; r++) {
    if (r === 3 && o.people !== 0) drawFigures();
    const u = (r / (ROWS - 1)) ** 1.7, size = 0.9 + u * 7.5, gap = Math.max(2.2, size * 2.1 / dense), par = 0.3 + u * 1.1, far = clamp((1 - u) * hz);
    const count = Math.ceil((W + 80) / gap) + 2, shift = cam * par;
    for (let i = 0; i < count; i++) {
      const id = i + Math.floor(shift / gap), wx = id * gap + (hash(id, r) - 0.5) * gap * 0.9, x = wx - shift - 20;
      const gy = ground(x - cam * (par - 0.3)), base = gy + (H + 6 - gy) * u + (hash(id, r + 50) - 0.5) * size;
      const tall = size * (2.2 + hash(id, r + 9) * 1.6), sway = Math.round((Math.sin(ts * 1.9 * wind + wx * 0.035 + r * 0.7) * 0.42 + Math.sin(ts * 0.7 * wind + r) * 0.2) * size * wind);
      const stem = mix(hex('#3f4a2a'), HAZE, far * 0.45), dark = mix(hex('#24301e'), HAZE, far * 0.35), n = Math.ceil(tall);
      for (let k = 0; k <= n; k++) { const a = k / n; rect(x + sway * a * a, base - k, size > 4 ? 2 : 1, 1, k % 3 ? stem : dark); }
      const hx = x + sway, hy = base - tall, pr = size * 0.62, petal = mix(PETALS[Math.floor(hash(id, r + 3) * PETALS.length)], HAZE, far * 0.55);
      if (pr < 1.1) { px(Math.round(hx), Math.round(hy), petal); if (size > 1.3) px(Math.round(hx), Math.round(hy) + 1, mix(petal, SHADE, 0.2 + o.shadow * 0.3)); continue; }
      // a round head: shadow side away from the light, a bright edge toward it
      const [fx, fy] = facing(hx, hy);
      for (let yy = Math.floor(hy - pr); yy <= hy + pr; yy++) for (let xx = Math.floor(hx - pr); xx <= hx + pr; xx++) {
        const dx = xx - hx, dy = yy - hy, dd = dx * dx + dy * dy;
        if (dd > pr * pr + 0.4) continue;
        const lit = (dx * fx + dy * fy) / pr;
        px(xx, yy, dd < pr * pr * 0.12 ? mix(hex('#3a2418'), HAZE, far * 0.4) : lit > 0.45 ? mix(petal, RIM, o.rim) : lit < -0.3 ? mix(petal, SHADE, 0.15 + o.shadow * 0.6) : petal);
      }
    }
  }

  // 7. Close flowers in big blocks, as if out of focus
  L = NEAR_L;
  const nearDark = mix(hex('#1c1424'), SHADE, 0.5);
  for (let i = 0; i < Math.round(o.foreground * 14); i++) {
    const wx = hash(i, 77) * 640 - 50, x = wx - cam * 2.1, by = H + 4, tall = 16 + hash(i, 78) * 42, sway = Math.round(Math.sin(ts * 1.4 * wind + i * 1.7) * 2 * wind) * 2;
    if (x > 190 && x < 350) continue;
    for (let k = 0; k < tall; k += 2) rect(Math.round((x + sway * (k / tall) ** 2) / 2) * 2, by - k, 4, 2, nearDark);
    // a leaf or two on the stem
    for (const [at, dir] of [[0.35, -1], [0.6, 1]]) for (let k = 0; k < 6; k++) rect(Math.round((x + dir * (2 + k * 2)) / 2) * 2, Math.round((by - tall * at - k) / 2) * 2, 4, 2, nearDark);
    const hx = Math.round((x + sway) / 2) * 2, hy = Math.round((by - tall) / 2) * 2, pr = 12 + hash(i, 79) * 9, [fx, fy] = facing(hx, hy), petal = PETALS[i % PETALS.length];
    for (let yy = -pr; yy <= pr; yy += 2) for (let xx = -pr; xx <= pr; xx += 2) {
      // a scalloped edge, so the head reads as petals and not a ball
      const rr = pr * (0.84 + 0.16 * Math.cos(Math.atan2(yy, xx) * 7 + i));
      if (xx * xx + yy * yy > rr * rr) continue;
      const lit = (xx * fx + yy * fy) / pr;
      rect(hx + xx, hy + yy, 2, 2, xx * xx + yy * yy < pr * pr * 0.1 ? nearDark : lit > 0.62 ? mix(petal, RIM, 0.2 + o.rim * 0.5) : mix(petal, SHADE, lit > 0.25 ? 0.62 : 0.86));
    }
  }

  // 8. Pollen in the light
  L = NEAR_L;
  for (let i = 0; i < Math.round(o.pollen * 90); i++) {
    const x = ((hash(i, 21) * W + ts * (3 + hash(i, 22) * 6) * wind - cam * (0.4 + hash(i, 23))) % W + W) % W, y = 60 + ((hash(i, 24) * 140 - ts * (1.5 + hash(i, 25) * 3)) % 140 + 140) % 140;
    if ((step + i * 3) % 14 < 10) px(Math.round(x), Math.round(y), mix(RIM, hex('#ffffff'), i % 4 ? 0 : 0.6));
  }

  // 9. The lighting pass: shadows, time of day, light rays, glow, corners, then the film look
  const stepSize = 255 / (Math.max(2, o.tones) - 1);
  const RAYS = 720, rayOn = new Uint8Array(RAYS);
  if (o.rays > 0) for (let a = 0; a < RAYS; a++) rayOn[a] = noise((a / RAYS) * Math.PI * 2 * 7 + ts * 0.05, 3.7) > 0.56 ? 1 : 0;
  const groundAt = new Float32Array(W); for (let x = 0; x < W; x++) groundAt[x] = ground(x);
  const dimFig = (1 - mood.ambient) * 0.5, dimRest = (1 - mood.ambient) * 0.85, shadowLen = 60;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, p = i * 4, lay = layer[i];
    let r = data[p], g = data[p + 1], b = data[p + 2], u = 0;
    if (lay === FIELD_L && o.shadow > 0) {
      // cloud shadows sliding over the field, and each figure's long shadow falling toward us
      const gy = groundAt[x], depth = clamp((y - gy) / (H - gy)), wxg = (x - W / 2 + cam * (0.3 + depth)) / (0.35 + depth * 1.3);
      if (noise(wxg / 60 + ts * 0.08 * wind, 2.2 / (0.2 + depth) + 7) > 0.56) u = 0.45;
      for (const [fx, fy] of o.people === 0 ? [] : feet) {
        const v = (y - fy + 2) / shadowLen;
        if (v < 0 || v > 1) continue;
        const mid = fx + (fx - sx) * 0.5 * v * (1 - o.height * 0.7);
        if (Math.abs(x - mid) < 6 + v * 8) u = Math.max(u, 0.85 * (1 - v * 0.5));
      }
      u *= o.shadow;
    }
    if (lay !== SKY_L && mood.ambient < 1) u = 1 - (1 - u) * (1 - (lay === FIGURE_L ? dimFig : dimRest));
    if (u) { r += (SHADE[0] - r) * u; g += (SHADE[1] - g) * u; b += (SHADE[2] - b) * u; }
    const dx = x - sx, dy = y - sy, dist = Math.hypot(dx, dy * 1.4);
    let light = Math.exp(-dist / 62) * o.glow;
    if (o.rays > 0 && rayOn[Math.floor((Math.atan2(dy, dx) / (Math.PI * 2) + 0.5) * RAYS) % RAYS]) light += o.rays * 0.34 * Math.exp(-dist / 230) * (lay === NEAR_L ? 0.4 : 1);
    if (light > 0.9) light = 0.9;
    r += (RIM[0] - r) * light; g += (RIM[1] - g) * light; b += (RIM[2] - b) * light;
    const vx = (x - W / 2) / (W / 2), vy = (y - H / 2) / (H / 2), dim = 1 - clamp((vx * vx * 0.55 + vy * vy * 0.45 - 0.3) * 1.1 * o.vignette, 0, 0.75);
    const add = (o.grain ? (hash(x + step * 13.7, y - step * 7.3) - 0.5) * 46 * o.grain : 0) + BAYER[(y & 3) * 4 + (x & 3)] * stepSize * 0.9;
    data[p] = Math.round(clamp(r * dim + add, 0, 255) / stepSize) * stepSize;
    data[p + 1] = Math.round(clamp(g * dim + add, 0, 255) / stepSize) * stepSize;
    data[p + 2] = Math.round(clamp(b * dim + add, 0, 255) / stepSize) * stepSize;
  }
  cineLens(data, o);
  return data;
}

// The last touches every shot shares: colour fringe toward the edges, like an old lens (red
// slides out, blue slides in), then cinema bars.
export function cineLens(data, o) {
  if (o.fringe > 0) {
    const src = data.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = (x - W / 2) / (W / 2), off = Math.round(e * Math.abs(e) * 4 * o.fringe);
      if (!off) continue;
      const p = (y * W + x) * 4, xr = clamp(x - off, 0, W - 1), xb = clamp(x + off, 0, W - 1);
      data[p] = src[(y * W + xr) * 4]; data[p + 2] = src[(y * W + xb) * 4 + 2];
    }
  }
  const bar = Math.round(o.bars * 26);
  for (let y = 0; y < bar; y++) for (let x = 0; x < W; x++) for (const yy of [y, H - 1 - y]) { const p = (yy * W + x) * 4; data[p] = data[p + 1] = data[p + 2] = 0; }
}

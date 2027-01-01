// Pixel UI's drawing kit: a small pixel canvas, the colour themes and the tokens (spacing, borders,
// shadows, motion) every Pixel UI piece is built from. No browser or Node APIs, like engine.js.
import { FONTS } from './fonts/index.js';
import { ICONS, iconArt } from './icons.js';
import { PICTURES } from './pictures.js';

export const UI_FPS = 12;   // every piece moves in steps, twelve a second
export const UI_W = 240, UI_H = 128;

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, k) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k));
export const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---------- themes: colours, two fonts, and the border and shadow each theme prefers ----------

const COLOUR_KEYS = ['bg', 'panel', 'raised', 'line', 'ink', 'text', 'dim'];
function theme(id, name, o) {
  const t = { id, name, hex: o, display: o.display, head: o.head, border: o.border, shadow: o.shadow };
  for (const k of COLOUR_KEYS) t[k] = hex(o[k]);
  t.acc = o.acc.map(hex);
  t.dark = lum(t.ink) < lum(t.text) ? t.ink : t.text;
  t.light = lum(t.panel) > lum(t.text) ? t.panel : t.text;
  t.on = (col) => (lum(col) > 140 ? t.dark : t.light);   // the text colour that reads on a fill
  return t;
}
export const UI_THEMES = [
  theme('arcade', 'Arcade', { bg: '#1b1036', panel: '#24174a', raised: '#33226a', line: '#4b3794', ink: '#0c0620', text: '#f4efff', dim: '#b4a6e0', acc: ['#ffd23f', '#ff5fa2', '#3fd9ff', '#6dff8f', '#ff9a3c'], display: 'bubble', head: 'brick', border: 'double', shadow: 'hard' }),
  theme('handheld', 'Handheld', { bg: '#0f380f', panel: '#1e4a1e', raised: '#306230', line: '#4f8f3a', ink: '#081808', text: '#e0f8a0', dim: '#8bac0f', acc: ['#9bbc0f', '#e0f8a0', '#c4e45a', '#6fa020', '#8bac0f'], display: 'turbo', head: 'wire', border: 'thick', shadow: 'dither' }),
  theme('sunset', 'Sunset', { bg: '#2b0f2e', panel: '#45163f', raised: '#6b1f4e', line: '#a33a5a', ink: '#14061a', text: '#ffe9d6', dim: '#e6a58c', acc: ['#ff9f1c', '#ff4d6d', '#ffd23f', '#ff8fc7', '#b388ff'], display: 'saloon', head: 'quill', border: 'bevel', shadow: 'long' }),
  theme('ocean', 'Ocean', { bg: '#06223d', panel: '#0b3358', raised: '#124877', line: '#1f6fa8', ink: '#020e1c', text: '#e8f4ff', dim: '#8fc3e8', acc: ['#3fd9ff', '#6dffd0', '#ffd23f', '#4c7dff', '#ff8fc7'], display: 'dash', head: 'brick', border: 'notch', shadow: 'hard' }),
  theme('candy', 'Candy', { bg: '#ffe3f1', panel: '#fff5fa', raised: '#ffc6e0', line: '#ff8fc7', ink: '#5a1a4a', text: '#4a1040', dim: '#a0558a', acc: ['#ff4d9d', '#7a5cff', '#24b5e8', '#ffab1c', '#2fc98a'], display: 'doodle', head: 'gummy', border: 'round', shadow: 'colour' }),
  theme('mono', 'Mono', { bg: '#101010', panel: '#1c1c1c', raised: '#2e2e2e', line: '#6a6a6a', ink: '#000000', text: '#ffffff', dim: '#9a9a9a', acc: ['#ffffff', '#c8c8c8', '#8c8c8c', '#e6e6e6', '#5a5a5a'], display: 'quill', head: 'wire', border: 'thin', shadow: 'dither' }),
  theme('terminal', 'Terminal', { bg: '#020a04', panel: '#06180a', raised: '#0c2a12', line: '#1f7a35', ink: '#000000', text: '#6dff8f', dim: '#2fa04f', acc: ['#6dff8f', '#ffd23f', '#3fd9ff', '#ff5f5f', '#b6ffca'], display: 'turbo', head: 'wire', border: 'dash', shadow: 'glow' }),
  theme('paper', 'Paper', { bg: '#f6ecd8', panel: '#fffaf0', raised: '#ead9b8', line: '#8a6f4a', ink: '#2a1c10', text: '#2a1c10', dim: '#7a6248', acc: ['#d1432f', '#2f6fd1', '#e8a020', '#3d9a5a', '#8a4fd1'], display: 'fizz', head: 'quill', border: 'thick', shadow: 'hard' }),
];
export const UI_THEME = Object.fromEntries(UI_THEMES.map((t) => [t.id, t]));

// ---------- tokens ----------

export const SPACE = [1, 2, 4, 6, 8, 12, 16, 24];   // pixel steps every gap and padding is picked from
// A border is a ring drawn inside a box. `ins` cuts the corners (pixels trimmed from each row, from the corner in).
export const BORDERS = {
  thin: { name: 'Thin', t: 1 },
  thick: { name: 'Thick', t: 2 },
  double: { name: 'Double', t: 3, ring: (d) => d !== 2 },
  bevel: { name: 'Bevel', t: 2, bevel: true },
  notch: { name: 'Notch', t: 2, ins: [3, 3, 3] },
  round: { name: 'Round', t: 2, ins: [4, 2, 1, 1] },
  dash: { name: 'Dash', t: 1, ring: (d, x, y) => ((x + y) % 6) < 4 },
  dotted: { name: 'Dotted', t: 1, ring: (d, x, y) => (x + y) % 2 === 0 },
  stitch: { name: 'Stitch', t: 3, ring: (d, x, y) => d === 1 || (d === 3 && (x + y) % 4 < 2) },
};
export const SHADOWS = {
  none: { name: 'None' },
  hard: { name: 'Hard', dx: 3, dy: 3 },
  long: { name: 'Long', dx: 6, dy: 6, stack: true },
  dither: { name: 'Dither', dx: 3, dy: 3, check: true },
  colour: { name: 'Colour', dx: 3, dy: 3, acc: true },
  glow: { name: 'Glow', grow: 3, check: true, acc: true },
};
// Motion: how far along something is, 0 to 1, bent by an ease. Results are rounded to whole pixels by whoever uses them.
export const EASES = {
  linear: (p) => p,
  snap: (p) => (p < 1 ? Math.floor(p * 3) / 3 : 1),
  out: (p) => 1 - (1 - p) * (1 - p),
  back: (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2,
  bounce: (p) => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) { p -= 1.5 / d; return n * p * p + 0.75; } if (p < 2.5 / d) { p -= 2.25 / d; return n * p * p + 0.9375; } p -= 2.625 / d; return n * p * p + 0.984375; },
};
export const ramp = (f, start, len) => clamp((f - start) / len);
export const blink = (f, n = 6) => f % n < n / 2;
// Steps of a stepper: which one is live now, and how many frames it has been live.
export const stepAt = (f, n, per = 18) => { const k = f % ((n + 1) * per); return { cur: Math.floor(k / per), sub: k % per }; };

// ---------- the canvas ----------

const capCache = new Map();
function caps(font) {
  if (capCache.has(font)) return capCache.get(font);
  const rows = font.glyphs.H.rows;
  let top = 0, bottom = rows.length - 1;
  const empty = (r) => { for (let i = 0; i < font.glyphs.H.w; i++) if (r[i]) return false; return true; };
  while (top < bottom && empty(rows[top])) top++;
  while (bottom > top && empty(rows[bottom])) bottom--;
  const out = { top, h: bottom - top + 1, extra: {} };
  capCache.set(font, out);
  return out;
}
// The fonts have no percent sign, so one is drawn to each font's capital height.
function glyph(font, ch) {
  const g = font.glyphs[ch] || font.glyphs[ch.toUpperCase()];
  if (g || ch !== '%') return g;
  const cap = caps(font);
  if (!cap.extra[ch]) {
    const h = cap.h, d = h >= 9 ? 3 : 2, rows = Array.from({ length: cap.top + h }, () => new Array(9).fill(0));
    for (let r = 0; r < h; r++) { const x = Math.round(7 - (r * 7) / (h - 1)); rows[cap.top + r][x] = rows[cap.top + r][x + 1] = 1; }
    for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) if (d < 3 || x !== 1 || y !== 1) { rows[cap.top + y][x] = 1; rows[cap.top + h - d + y][9 - d + x] = 1; }
    cap.extra[ch] = { w: 9, rows };
  }
  return cap.extra[ch];
}
export const fontH = (font) => caps(FONTS[font]).h;

export class Cv {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Uint8ClampedArray(w * h * 4); this.words = null; this.spy = null; this.iconSpy = null; }
  // Every string a piece draws passes through here, so its words can be listed (spy) and swapped for your own (words).
  say(str) {
    str = String(str);
    if (this.spy) this.spy.add(str);
    if (!this.words || !str) return str;
    for (const [from, to] of this.words) if (from === str) return to;
    // A part-typed line shows the same share of its replacement.
    for (const [from, to] of this.words) if (from.startsWith(str)) return to.slice(0, Math.ceil((str.length / from.length) * to.length));
    return str;
  }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 4;
    this.px[o] = c[0]; this.px[o + 1] = c[1]; this.px[o + 2] = c[2]; this.px[o + 3] = 255;
  }
  rect(x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    for (let yy = Math.max(0, y); yy < y1; yy++) for (let xx = Math.max(0, x); xx < x1; xx++) { const o = (yy * this.w + xx) * 4; this.px[o] = c[0]; this.px[o + 1] = c[1]; this.px[o + 2] = c[2]; this.px[o + 3] = 255; }
  }
  frame(x, y, w, h, c, t = 1) { this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c); this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c); }
  // A checkerboard of one colour: the only kind of half tone used here.
  check(x, y, w, h, c, k = 1, shift = 0) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if ((Math.floor(xx / k) + Math.floor(yy / k) + shift) % 2 === 0) this.set(xx, yy, c); }
  line(x0, y0, x1, y1, c, t = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (let n = 0; n < 2000; n++) {
      if (t === 1) this.set(x0, y0, c); else this.rect(x0 - (t >> 1), y0 - (t >> 1), t, t, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.set(cx + x, cy + y, c); }
  ring(cx, cy, r, c, t = 1) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (d <= r * r + r * 0.6 && d > (r - t) * (r - t) + (r - t) * 0.6) this.set(cx + x, cy + y, c); } }
  // A slice of pie between two turns (0 is straight up, going clockwise), optionally hollow.
  wedge(cx, cy, r, a0, a1, c, r0 = 0) {
    if (a1 <= a0) return;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d > r * r + r * 0.6 || d < r0 * r0) continue;
      let a = Math.atan2(x + 0.001, -y) / (Math.PI * 2);
      if (a < 0) a += 1;
      if ((a >= a0 && a < a1) || (a + 1 >= a0 && a + 1 < a1)) this.set(cx + x, cy + y, c);
    }
  }
  tw(str, font = 'gummy', s = 1) { return this.rawW(this.say(str), font, s); }
  rawW(str, font, s) {
    const f = FONTS[font];
    let w = 0;
    for (const ch of String(str)) { const g = glyph(f, ch); w += ((g ? g.w : f.space) + f.spacing) * s; }
    return Math.max(0, w - f.spacing * s);
  }
  // y is the top of the capitals, whatever the font. align: 0 left, 0.5 centre, 1 right.
  text(str, x, y, c, font = 'gummy', s = 1, align = 0) {
    str = this.say(str);
    const f = FONTS[font], w = this.rawW(str, font, s), top = caps(f).top;
    let cx = Math.round(x - w * align);
    y = Math.round(y);
    for (const ch of String(str)) {
      const g = glyph(f, ch);
      if (!g) { cx += (f.space + f.spacing) * s; continue; }
      for (let r = top; r < g.rows.length; r++) { const row = g.rows[r]; for (let i = 0; i < g.w; i++) if (row[i]) this.rect(cx + i * s, y + (r - top) * s, s, s, c); }
      cx += (g.w + f.spacing) * s;
    }
    return w;
  }
  // Every icon a piece draws passes through here, so its icons can be listed (iconSpy) and swapped
  // for any other. A swap is kept with the words, as the pair ['icon:heart', 'star'].
  swap(id) {
    if (this.iconSpy) this.iconSpy.add(id);
    if (this.words) for (const [from, to] of this.words) if (from === `icon:${id}` && ICONS[to]) return to;
    return id;
  }
  // One of the app's own 12 by 12 icons in one colour.
  icon(id, x, y, c, s = 1) {
    id = this.swap(id);
    const bm = ICONS[id]?.bm;
    if (!bm) return;
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < 12; r++) for (let i = 0; i < 12; i++) if (bm.rows[r][i]) this.rect(x + i * s, y + r * s, s, s, c);
  }
  // A coloured icon version ('heart@3s@ff4d6d') or a picture ('pic-rocket').
  art(full, x, y, s = 1) {
    if (!PICTURES[full]) { const at = full.indexOf('@'), base = at < 0 ? full : full.slice(0, at); if (ICONS[base]) full = this.swap(base) + (at < 0 ? '' : full.slice(at)); }
    const a = PICTURES[full] || iconArt(full);
    if (!a) return 0;
    x = Math.round(x); y = Math.round(y);
    a.rows.forEach((row, r) => row.forEach((col, i) => { if (col) this.rect(x + i * s, y + r * s, s, s, col); }));
    return a.size * s;
  }
}

// ---------- boxes: a fill, a border and a shadow from the tokens ----------

const insetOf = (ins, i, n) => (ins ? ins[Math.min(i, n - 1 - i)] || 0 : 0);
function shape(c, x, y, w, h, ins, col, check = false) {
  for (let r = 0; r < h; r++) {
    const i = insetOf(ins, r, h);
    if (check) c.check(x + i, y + r, w - i * 2, 1, col); else c.rect(x + i, y + r, w - i * 2, 1, col);
  }
}
export function box(c, x, y, w, h, th, o = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (w < 2 || h < 2) return;
  const b = BORDERS[o.border || th.border], s = SHADOWS[o.shadow || th.shadow], ins = b.ins;
  const fill = o.fill || th.panel, line = o.line || th.line, cast = s.acc ? (o.glow || th.acc[0]) : th.ink;
  if (s.grow) shape(c, x - s.grow, y - s.grow, w + s.grow * 2, h + s.grow * 2, ins || [2, 1], cast, true);
  else if (s.stack) for (let k = s.dx; k >= 1; k--) shape(c, x + k, y + k, w, h, ins, k % 2 ? mix(line, th.ink, 0.6) : th.ink);
  else if (s.dx) shape(c, x + s.dx, y + s.dy, w, h, ins, cast, s.check);
  shape(c, x, y, w, h, ins, fill);
  const hi = mix(line, th.light, 0.45), lo = mix(line, th.ink, 0.55);
  for (let r = 0; r < h; r++) for (let i = 0; i < w; i++) {
    const ir = insetOf(ins, r, h), ic = insetOf(ins, i, w);
    const dl = i - ir, dr = w - 1 - i - ir, dt = r - ic, db = h - 1 - r - ic;
    if (dl < 0 || dr < 0 || dt < 0 || db < 0) continue;
    const d = 1 + Math.min(dl, dr, dt, db);
    if (d > b.t || (b.ring && !b.ring(d, i, r))) continue;
    c.set(x + i, y + r, b.bevel ? (Math.min(dl, dt) < Math.min(dr, db) ? hi : lo) : line);
  }
}
// How far a box's border reaches in, so content can be padded clear of it.
export const pad = (th, border) => BORDERS[border || th.border].t + 3;

// One Pixel UI piece: a name and a draw(canvas, frame, theme). Most are the standard size.
export const piece = (name, draw, w = UI_W, h = UI_H) => ({ name, draw, w, h });
// A look is a theme with some of its choices swapped: { theme, display, head, border, shadow, rot }.
// `rot` turns the accent colours round, so a piece leads with a different one.
export const UI_DISPLAY_FONTS = ['bubble', 'turbo', 'saloon', 'dash', 'doodle', 'quill', 'fizz', 'brick', 'gummy'];
export const UI_HEAD_FONTS = ['brick', 'wire', 'quill', 'gummy', 'dash', 'turbo', 'doodle'];
export function lookTheme(look = {}) {
  const b = UI_THEME[look.theme] || UI_THEMES[0], rot = look.rot || 0;
  return { ...b, display: look.display || b.display, head: look.head || b.head, border: look.border || b.border, shadow: look.shadow || b.shadow, acc: b.acc.map((_, i) => b.acc[(i + rot) % b.acc.length]) };
}
// The words a piece shows for long enough to read, in the order they first appear: what the detail view lets you retype.
export function uiLabels(item, th) {
  const seen = new Map();
  for (let f = 0; f < 300; f += 2) {
    const c = new Cv(item.w, item.h);
    c.spy = new Set();
    item.draw(c, f, th);
    for (const s of c.spy) seen.set(s, (seen.get(s) || 0) + 1);
  }
  const kept = [...seen].filter(([s, n]) => n >= 8 && s.length >= 2 && /[A-Za-z]/.test(s)).map(([s]) => s);
  return kept.filter((s) => !kept.some((o) => o !== s && o.startsWith(s)));
}
// The icons a piece draws, in the order they first show.
export function uiIcons(item, th) {
  const seen = new Set();
  for (let f = 0; f < 300; f += 4) { const c = new Cv(item.w, item.h); c.iconSpy = seen; item.draw(c, f, th); }
  return [...seen].filter((id) => ICONS[id]);
}
// `words` is a list of [shown, yours] pairs.
export function renderUi(item, f, th, words = null) {
  const c = new Cv(item.w, item.h);
  c.words = words;
  c.rect(0, 0, item.w, item.h, th.bg);
  item.draw(c, f, th);
  return c.px;
}

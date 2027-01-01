// Draws one frame of a clip into a small pixel grid. No browser or Node APIs,
// so the app preview and the exporter share it.
import { FONTS, FONT_LIST } from './fonts/index.js';
import { TREATMENTS, TREATMENT_LIST } from './treatments.js';
import { PALETTES, PALETTE_LIST, rgb, isHex } from './palettes.js';
import { IN_ANIMS, IN_LIST, LOOP_ANIMS, LOOP_LIST } from './animations.js';
import { PICTURES, PICTURE_LIST } from './pictures.js';
export { PICTURES, PICTURE_LIST };
import { SKY_LIST, SKIES, SCENERY_LIST, SCENE_INS, SCENERIES, FX_LIST, FXS, MAX_FX, paintScene } from './scenes.js';
export { SKY_LIST, SKIES, SCENERY_LIST, SCENE_INS, SCENERIES, FX_LIST, FXS, MAX_FX };
import { ICONS, ICON_LIST, iconArt, iconColour, versionId, ICON_COLOURS } from './icons.js';
export { iconArt, iconColour, versionId, ICON_COLOURS };

export { FONTS, FONT_LIST, TREATMENTS, TREATMENT_LIST, PALETTES, PALETTE_LIST, IN_ANIMS, IN_LIST, LOOP_ANIMS, LOOP_LIST, ICONS, ICON_LIST, isHex };

export const DIRS = { dr: [1, 1], dl: [-1, 1], d: [0, 1], ur: [1, -1], ul: [-1, -1] };

export const DEFAULTS = {
  text: 'Pixel Type',
  font: 'brick',
  treatment: 'block',
  palette: 'arcade',
  anim: { in: 'drop', loop: 'none', out: 'dissolve' },
  timing: { in: 1.0, hold: 2.0, out: 0.6 },
  unit: 'letter',      // what moves together: letter, word, line, all
  stepRate: 12,        // motion steps a second
  fps: 30,
  width: 1920,
  height: 1080,
  pixel: 6,            // output pixels per grid pixel
  scale: 3,            // grid pixels per font pixel
  bg: 'transparent',   // transparent, green, or a hex colour
  depth: 0,            // 3D depth in font pixels; 0 leaves it to the style
  dir: 'dr',           // which way depth and shadows go (see DIRS)
  view: 'flat',        // flat, iso-up (climbs to the right) or iso-down
  icon: '',            // an icon id from icons.js, or empty
  iconPos: 'left',     // left, right or above
  backdrop: 'none',    // a pattern on the background colour (see BACKDROPS); not drawn when see-through
  decor: [],           // icon ids scattered around the text, up to 8
  sky: 'none',         // a banded sky in place of the plain background colour (see scenes.js)
  scenery: 'none',     // pixel scenery in front of the sky: mountains, planets, city...
  sceneIn: 'none',     // how the scenery arrives and leaves: none, rise, dissolve, wipe
  fx: [],              // animated effects behind the text, up to 3: twinkle, warp, confetti...
  kicker: '',          // a small line above the text, same font and colours
  sub: '',             // a small line below the text
};

// Patterns drawn on the background colour. Each says whether a pixel is "on".
const noise = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const BACKDROP_LIST = [
  { id: 'none', name: 'None' },
  { id: 'grid', name: 'Grid', on: (x, y) => x % 10 === 0 || y % 10 === 0 },
  { id: 'dots', name: 'Dots', on: (x, y) => x % 8 < 2 && y % 8 < 2 },
  { id: 'checker', name: 'Checker', on: (x, y) => ((x >> 3) + (y >> 3)) % 2 === 0 },
  { id: 'stripes', name: 'Stripes', on: (x, y) => ((x + y) >> 3) % 2 === 0 },
  { id: 'stars', name: 'Stars', on: (x, y, W, H, step) => noise(x, y) > 0.985 && (noise(y, x) > 0.4 || (step >> 2) % 2 === 0) },
  { id: 'rays', name: 'Sun rays', on: (x, y, W, H) => Math.floor(((Math.atan2(y - H / 2, x - W / 2) + Math.PI) / Math.PI) * 12) % 2 === 0 },
  { id: 'hills', name: 'Horizon', on: (x, y, W, H) => y > H * 0.72 && (y % 6 === 0 || Math.abs(x - W / 2) % Math.max(2, Math.round((y - H * 0.7) * 0.9)) === 0) },
];
export const BACKDROPS = Object.fromEntries(BACKDROP_LIST.map((b) => [b.id, b]));

// Where scattered icons go, as fractions of the frame, in the order they fill.
const SLOTS = [[0.1, 0.2], [0.9, 0.22], [0.13, 0.8], [0.88, 0.8], [0.32, 0.1], [0.7, 0.9], [0.5, 0.92], [0.62, 0.09]];
const mix = (a, b, t) => [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * t));

export function normalize(spec = {}) {
  return {
    ...DEFAULTS, ...spec,
    anim: { ...DEFAULTS.anim, ...(spec.anim || {}) },
    timing: { ...DEFAULTS.timing, ...(spec.timing || {}) },
  };
}

export function clipInfo(spec) {
  const s = normalize(spec);
  const W = Math.round(s.width / s.pixel), H = Math.round(s.height / s.pixel);
  const duration = s.timing.in + s.timing.hold + s.timing.out;
  return { W, H, fps: s.fps, duration, frames: Math.max(1, Math.round(duration * s.fps)), width: s.width, height: s.height };
}

const clamp = (v) => Math.max(0, Math.min(1, v));

function layout(font, s, S, W, H) {
  const lines = String(s.text).split('\n');
  const lh = font.height * S;
  const gap = Math.max(2, Math.round(font.height * 0.35)) * S;
  const blockH = lines.length * lh + (lines.length - 1) * gap;
  const glyphs = [];
  let i = 0, word = -1, y = 0, blockW = 0;
  const rows = lines.map((line, li) => {
    const row = [];
    let x = 0, afterSpace = true, prev = '';
    for (const typed of line) {
      // Fonts without lowercase show capitals, and the other way round.
      const ch = font.glyphs[typed] ? typed : font.glyphs[typed.toUpperCase()] ? typed.toUpperCase() : typed.toLowerCase();
      const bm = font.glyphs[ch];
      if (!bm) { x += font.space * S; afterSpace = true; prev = ''; continue; }
      if (afterSpace) word++;
      afterSpace = false;
      x += ((font.kern && font.kern[prev + ch]) || 0) * S;
      // Joined script letters overlap: `lead` pixels hang left of the letter's start.
      const lead = bm.adv != null && row.length ? bm.lead : 0;
      x -= lead * S;
      row.push({ ch, bm, w: bm.w, h: font.height, ps: S, x, y, i: i++, word, line: li });
      x += (bm.adv != null ? lead + bm.adv : bm.w + font.spacing) * S;
      prev = ch;
    }
    const width = row.length ? row[row.length - 1].x + row[row.length - 1].w * S : 0;
    blockW = Math.max(blockW, width);
    y += lh + gap;
    return { row, width };
  });

  // The icon sits beside or above the text block and counts as its own letter.
  const icon = ICONS[s.icon];
  let ix = 0, iy = 0, tx = 0, ty = 0, isz = 0, ips = 0;
  if (icon) {
    ips = Math.max(1, Math.round(((s.iconPos === 'above' ? 1.3 : 1) * lh) / 12));
    isz = 12 * ips;
    const pad = Math.max(2, Math.round(font.height * 0.4)) * S;
    if (s.iconPos === 'above') { ix = (Math.max(blockW, isz) - isz) / 2; tx = (Math.max(blockW, isz) - blockW) / 2; ty = isz + pad; }
    else if (s.iconPos === 'right') { ix = blockW + pad; iy = (blockH - isz) / 2; }
    else { tx = isz + pad; iy = (blockH - isz) / 2; }
  }
  const fullW = icon ? (s.iconPos === 'above' ? Math.max(blockW, isz) : blockW + isz + Math.max(2, Math.round(font.height * 0.4)) * S) : blockW;
  const fullH = icon ? (s.iconPos === 'above' ? ty + blockH : Math.max(blockH, isz)) : blockH;
  const ox = Math.round((W - fullW) / 2), oy = Math.round((H - fullH) / 2) + (icon && s.iconPos !== 'above' ? Math.max(0, Math.round((isz - blockH) / 2)) : 0);

  for (const { row, width } of rows) for (const g of row) {
    g.x += ox + Math.round(tx + (blockW - width) / 2);
    g.y += oy + Math.round(ty);
    glyphs.push(g);
  }
  let words = word + 1, nLines = lines.length;
  if (icon) {
    const first = s.iconPos !== 'right';
    if (first) for (const g of glyphs) { g.i++; g.word++; if (s.iconPos === 'above') g.line++; }
    glyphs.push({
      icon: true, bm: icon.bm, w: 12, h: 12, ps: ips, x: ox + Math.round(ix), y: oy + Math.round(iy),
      i: first ? 0 : i, word: first ? 0 : words, line: s.iconPos === 'above' ? 0 : s.iconPos === 'right' ? nLines - 1 : 0,
    });
    i++; words++;
    if (s.iconPos === 'above') nLines++;
  }
  const b = { x0: W, x1: 0, y0: H, y1: 0 };
  for (const g of glyphs) {
    b.x0 = Math.min(b.x0, g.x); b.x1 = Math.max(b.x1, g.x + g.w * g.ps);
    b.y0 = Math.min(b.y0, g.y); b.y1 = Math.max(b.y1, g.y + g.h * g.ps);
  }
  return { glyphs, bounds: b, lh, letters: i, words, lines: nLines };
}

// The main text plus its small lines above and below, stacked and centred.
function compose(font, s, S, W, H) {
  const main = layout(font, s, S, W, H);
  const S2 = Math.max(1, Math.round(S / 2));
  const small = (t) => (t && String(t).trim() ? layout(font, { ...s, text: String(t).split('\n')[0], icon: '' }, S2, W, H) : null);
  const parts = [small(s.kicker), main, small(s.sub)].filter(Boolean);
  if (parts.length === 1) return main;
  const high = (L) => Math.max(0, L.bounds.y1 - L.bounds.y0);
  const gap = Math.max(3, Math.round(font.height * 0.45)) * S2;
  let y = Math.round((H - parts.reduce((a, L) => a + high(L), 0) - gap * (parts.length - 1)) / 2), i = 0, word = 0, line = 0;
  const glyphs = [], b = { x0: W, x1: 0, y0: H, y1: 0 };
  for (const L of parts) {
    const dy = y - L.bounds.y0;
    for (const g of L.glyphs) {
      g.y += dy; g.i += i; g.word += word; g.line += line; glyphs.push(g);
      b.x0 = Math.min(b.x0, g.x); b.x1 = Math.max(b.x1, g.x + g.w * g.ps);
      b.y0 = Math.min(b.y0, g.y); b.y1 = Math.max(b.y1, g.y + g.h * g.ps);
    }
    y += high(L) + gap; i += L.letters; word += L.words; line += L.lines;
  }
  return { glyphs, bounds: b, lh: main.lh, letters: i, words: word, lines: line };
}

// The size of the text at scale 1, in grid pixels. Used to fit thumbnails.
export function textSize(spec) {
  const s = normalize({ ...spec, scale: 1 });
  const L = compose(FONTS[s.font] || FONT_LIST[0], s, 1, 4000, 4000);
  return { w: Math.max(1, L.bounds.x1 - L.bounds.x0), h: Math.max(1, L.bounds.y1 - L.bounds.y0) };
}

function drawGlyph(c, g, st) {
  const { W, H, mask, vrow } = c;
  const bm = (!g.icon && st.bm) || g.bm;
  const s = st.s ?? 1;
  const dw = Math.round(bm.w * g.ps * s), dh = Math.round(g.h * g.ps * s);
  if (dw < 1 || dh < 1) return;
  const X0 = g.x + (st.dx || 0) + Math.round((g.w * g.ps - dw) / 2);
  const Y0 = g.y + (st.dy || 0) + Math.round((g.h * g.ps - dh) / 2);
  for (let v = 0; v < dh; v++) {
    const Y = Y0 + v;
    if (Y < 0 || Y >= H) continue;
    const src = bm.rows[Math.min(g.h - 1, Math.floor((v / dh) * g.h))];
    const vr = dh > 1 ? Math.round((v / (dh - 1)) * 255) : 0;
    for (let u = 0; u < dw; u++) {
      const X = X0 + u;
      if (X < 0 || X >= W) continue;
      if (!src[Math.min(bm.w - 1, Math.floor((u / dw) * bm.w))]) continue;
      if (st.pix && !st.pix(u, v, X, Y, dw, dh)) continue;
      mask[Y * W + X] = 1;
      vrow[Y * W + X] = vr;
    }
  }
}

// Isometric view: each column slides up or down so the text runs along a
// 2-across, 1-up pixel slope. Whole columns move, so no pixel is lost.
function isometric(c, view) {
  const { W, H, S, mask, vrow, bounds } = c;
  const m2 = new Uint8Array(W * H), v2 = new Uint8Array(W * H);
  const mid = (bounds.x0 + bounds.x1) / 2, sign = view === 'iso-up' ? -1 : 1;
  for (let x = 0; x < W; x++) {
    const shift = sign * Math.round((x - mid) / (2 * S)) * S;
    for (let y = 0; y < H; y++) {
      if (!mask[y * W + x]) continue;
      const Y = y + shift;
      if (Y < 0 || Y >= H) continue;
      m2[Y * W + x] = 1; v2[Y * W + x] = vrow[y * W + x];
    }
  }
  c.mask = m2; c.vrow = v2;
}

// The three layers a clip can be split into, back to front.
export const LAYERS = [
  { id: 'background', name: 'Background' },      // sky, scenery, pattern and moving effects
  { id: 'illustrations', name: 'Illustrations' }, // the icons and pictures scattered around the text
  { id: 'text', name: 'Text' },                  // the words, their small lines and the icon beside them
];
// Which layers a clip has anything in.
export function layersOf(spec) {
  const s = normalize(spec);
  const scene = (s.bg !== 'transparent') || (Array.isArray(s.fx) && s.fx.some((id) => FXS[id]));
  const art = Array.isArray(s.decor) && s.decor.some((id) => typeof id === 'string' && (ICONS[id.split('@')[0]] || PICTURES[id]));
  return LAYERS.filter((l) => l.id === 'text' || (l.id === 'background' ? scene : art)).map((l) => l.id);
}

// `only` draws a single layer (see LAYERS) on a see-through frame; stacked, the layers make the whole frame.
export function renderFrame(spec, frame, only) {
  const s = normalize(spec);
  const { W, H } = clipInfo(s);
  const font = FONTS[s.font] || FONT_LIST[0];
  const pal = typeof s.palette === 'object' ? s.palette : PALETTES[s.palette] || PALETTE_LIST[0];
  const S = Math.max(1, Math.round(s.scale));
  const L = compose(font, s, S, W, H);

  // Time moves in steps, which is what makes the motion read as pixel art.
  const step = Math.floor((frame / s.fps) * s.stepRate + 1e-6);
  const T = step / s.stepRate;
  const { in: tin, hold, out: tout } = s.timing;
  let phase = 'hold', p = 1, anim = null;
  if (T < tin) { phase = 'in'; p = T / tin; anim = IN_ANIMS[s.anim.in] || IN_ANIMS.none; }
  else if (tout > 0 && T >= tin + hold) { phase = 'out'; p = 1 - (T - tin - hold) / tout; anim = IN_ANIMS[s.anim.out] || IN_ANIMS.none; }

  const c = { W, H, S, step, font, bounds: L.bounds, mask: new Uint8Array(W * H), vrow: new Uint8Array(W * H), p };
  const loop = LOOP_ANIMS[s.anim.loop] || LOOP_ANIMS.none;
  const lt = T - tin;

  if (phase === 'hold') {
    const ramp = clamp(Math.min(lt / 0.4, (hold - lt) / 0.4));
    for (const g of L.glyphs) drawGlyph(c, g, loop.glyph(lt, g, c, ramp));
  } else {
    const unit = anim.unit || s.unit;
    const n = unit === 'letter' ? L.letters : unit === 'word' ? L.words : unit === 'line' ? L.lines : 1;
    const d = n > 1 ? anim.d ?? 0.4 : 1;
    const delay = n > 1 ? (1 - d) / (n - 1) : 0;
    let lastShown = null;
    for (const g of L.glyphs) {
      const u = unit === 'letter' ? g.i : unit === 'word' ? g.word : unit === 'line' ? g.line : 0;
      const st = anim.glyph(clamp((p - u * delay) / d), g, c);
      if (!st) continue;
      if (!g.icon && (!lastShown || g.i > lastShown.i)) lastShown = g;
      drawGlyph(c, g, st);
    }
    const text = L.glyphs.filter((g) => !g.icon);
    if (anim.cursor && p < 1 && text.length) {
      const g = lastShown;
      const cx = g ? g.x + (g.w + font.spacing) * S : text[0].x;
      const cy = g ? g.y : text[0].y;
      const cw = Math.max(2, Math.round(font.height * 0.45)) * S;
      for (let y = cy; y < Math.min(H, cy + L.lh); y++) for (let x = cx; x < Math.min(W, cx + cw); x++) {
        c.mask[y * W + x] = 1;
        c.vrow[y * W + x] = Math.round(((y - cy) / Math.max(1, L.lh - 1)) * 255);
      }
    }
  }

  if (s.view === 'iso-up' || s.view === 'iso-down') isometric(c, s.view);

  let out = new Uint8ClampedArray(W * H * 4);
  const depth = Math.max(0, Math.round(s.depth));
  (TREATMENTS[s.treatment] || TREATMENT_LIST[0]).paint({ ...c, pal, out, depth, dir: DIRS[s.dir] || DIRS.dr });
  if (anim && anim.post) anim.post(out, W, H, p, c);
  if (phase === 'hold' && loop.post) loop.post(out, W, H, lt, c, pal, rgb);

  if (only === 'text') return out;
  if (only) out = new Uint8ClampedArray(W * H * 4);

  // Scattered icons sit behind the text: they pop in one by one, bob gently, and leave with it.
  const decor = (Array.isArray(s.decor) ? s.decor : []).filter((id) => typeof id === 'string' && (ICONS[id.split('@')[0]] || PICTURES[id])).slice(0, SLOTS.length);
  const put = (x, y, col) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    if (out[o + 3]) return;
    out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255;
  };
  const tints = [pal.fill, pal.fill2, pal.hi].map(rgb), dark = rgb(pal.shadow);
  if (only !== 'background') decor.forEach((id, k) => {
    if (phase !== 'hold' && p <= (k + 0.5) / (decor.length + 1)) return;
    const pic = PICTURES[id] || (id.includes('@') ? iconArt(id) : null);   // pictures and coloured icon versions keep their own colours
    const ps = Math.max(1, Math.round(H / 90)) * (k % 3 === 2 ? 2 : 1), size = (pic ? pic.size : 12) * ps;
    const x0 = Math.round(SLOTS[k][0] * W - size / 2), y0 = Math.round(SLOTS[k][1] * H - size / 2) + ((step + k * 3) % 8 < 4 ? 0 : ps);
    // Skip a slot the text already covers.
    if (x0 < L.bounds.x1 && x0 + size > L.bounds.x0 && y0 < L.bounds.y1 && y0 + size > L.bounds.y0) return;
    if (pic) {
      for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) { const col = pic.rows[Math.floor(v / ps)][Math.floor(u / ps)]; if (col) put(x0 + u, y0 + v, col); }
      return;
    }
    const rows = ICONS[id].bm.rows;
    for (const [dx, dy, col] of [[0, 0, tints[k % 3]], [ps, ps, dark]]) {
      for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) if (rows[Math.floor(v / ps)][Math.floor(u / ps)]) put(x0 + u + dx, y0 + v + dy, col);
    }
  });

  if (only === 'illustrations') return out;

  if (s.bg === 'green') for (let o = 0; o < out.length; o += 4) { if (!out[o + 3]) { out[o + 1] = 255; out[o + 3] = 255; } }
  const solid = s.bg !== 'transparent' && s.bg !== 'green';
  const bg = rgb(isHex(s.bg) ? s.bg : '#000000');
  paintScene({
    put, W, H, step, s, tints, bg, solid, enter: phase === 'hold' ? 1 : clamp(p / 0.8),
    pattern: BACKDROPS[s.backdrop] && BACKDROPS[s.backdrop].on, ink: mix(bg, rgb(pal.fill2), 0.22),
  });
  return out;
}

// The layers worth exporting: leaves out one that would come out blank, such as
// illustrations the text leaves no room for.
export function visibleLayers(spec) {
  const blank = (id) => { const px = renderStill(spec, id); for (let o = 3; o < px.length; o += 4) if (px[o]) return false; return true; };
  return layersOf(spec).filter((id) => id === 'text' || !blank(id));
}

// How easy the words are to read against what is behind them, 0 to 100. Every text pixel is
// compared with the background pixel under it (in OKLab, so a hue change counts as well as
// light and dark); background that looks like the text right around the words counts against it.
const toLab = (r, g, b) => {
  const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const R = f(r), G = f(g), B = f(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), q = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q];
};
export function readability(spec) {
  const s = normalize(spec), { W, H } = clipInfo(s);
  const text = renderStill(s, 'text'), back = renderStill(s, 'background'), art = renderStill(s, 'illustrations');
  const under = (o) => (art[o + 3] ? art : back);
  const ds = []; let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; const mean = [0, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    if (!text[o + 3]) continue;
    const u = under(o);
    if (!u[o + 3]) continue;   // nothing behind it (a see-through clip), so nothing to clash with
    const a = toLab(text[o], text[o + 1], text[o + 2]), b = toLab(u[o], u[o + 1], u[o + 2]);
    ds.push(Math.hypot((a[0] - b[0]) * 1.3, a[1] - b[1], a[2] - b[2])); n++;
    mean[0] += a[0]; mean[1] += a[1]; mean[2] += a[2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (!n) return 100;
  for (let i = 0; i < 3; i++) mean[i] /= n;
  // Clutter: how much of the space between and around the letters looks like the letters.
  let near = 0, like = 0;
  for (let y = Math.max(0, y0 - 2); y <= Math.min(H - 1, y1 + 2); y++) for (let x = Math.max(0, x0 - 2); x <= Math.min(W - 1, x1 + 2); x++) {
    const o = (y * W + x) * 4;
    if (text[o + 3]) continue;
    const u = under(o), b = toLab(u[o], u[o + 1], u[o + 2]);
    near++; if (Math.hypot((mean[0] - b[0]) * 1.3, mean[1] - b[1], mean[2] - b[2]) < 0.16) like++;
  }
  // Judged on the weaker half of the letters, so words half over a clashing patch do not pass on the other half.
  ds.sort((p, q) => p - q);
  let sum = 0; const half = Math.max(1, n >> 1);
  for (let i = 0; i < half; i++) sum += ds[i];
  const contrast = Math.min(1, sum / half / 0.42), clutter = near ? like / near : 0;
  return Math.round(100 * contrast * (1 - Math.min(1, clutter * 1.6)));
}

// A still of the text fully on screen, for thumbnails.
export function renderStill(spec, only) {
  return renderFrame({ ...spec, timing: { in: 0, hold: 1, out: 0 }, anim: { in: 'none', loop: 'none', out: 'none' } }, 0, only);
}

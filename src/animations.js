// Entrance animations. Each gets tg, the letter's own progress from 0 (not
// started) to 1 (settled), and returns how to draw the letter, or null to hide it.
// Exits are the same animations run backwards.
//   d     share of the whole entrance one letter takes (the rest is stagger)
//   unit  forces what moves together ('all'), whatever the user picked
//   post  runs on the finished colour buffer

export function hash(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const outBounce = (t) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};
const outBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);

export const IN_LIST = [
  { id: 'none', name: 'None (cut)', d: 1, unit: 'all', glyph: (tg) => (tg > 0 ? {} : null) },
  {
    id: 'typewriter', name: 'Typewriter', d: 0.02, cursor: true,
    glyph: (tg) => (tg > 0 ? {} : null),
  },
  {
    id: 'dissolve', name: 'Pixel dissolve', d: 0.55,
    glyph: (tg, g, c) => (tg <= 0 ? null : {
      pix: (u, v) => hash(Math.floor(u / c.S), Math.floor(v / c.S), g.i + 11) < tg,
    }),
  },
  {
    id: 'drop', name: 'Drop and bounce', d: 0.5,
    glyph: (tg, g, c) => (tg <= 0 ? null : { dy: -Math.round((1 - outBounce(tg)) * c.H * 0.45) }),
  },
  {
    id: 'scan', name: 'Scanline wipe', d: 1, unit: 'all',
    glyph: (tg, g, c) => (tg <= 0 ? null : {
      pix: (u, v, X) => {
        const f = (X - c.bounds.x0) / Math.max(1, c.bounds.x1 - c.bounds.x0);
        return Math.floor(v / c.S) % 2 === 0 ? f <= tg : 1 - f <= tg;
      },
    }),
  },
  {
    id: 'glitch', name: 'Glitch', d: 0.5,
    glyph: (tg, g, c) => {
      if (tg <= 0 || hash(g.i, c.step, 3) > tg * 1.6) return null;
      return { dx: Math.round((hash(g.i, c.step, 5) - 0.5) * (1 - tg) * 8 * c.S) };
    },
    post(out, W, H, p, c) {
      const amt = 1 - p;
      const bands = Math.round(amt * 7);
      for (let b = 0; b < bands; b++) {
        const y0 = Math.floor(hash(c.step, b, 1) * H);
        const h = 1 + Math.floor(hash(c.step, b, 2) * c.S * 3);
        const shift = Math.round((hash(c.step, b, 3) - 0.5) * amt * W * 0.3);
        if (!shift) continue;
        for (let y = y0; y < Math.min(H, y0 + h); y++) {
          const row = out.slice(y * W * 4, (y + 1) * W * 4);
          for (let x = 0; x < W; x++) {
            const sx = x - shift;
            const o = (y * W + x) * 4;
            if (sx < 0 || sx >= W) { out[o + 3] = 0; continue; }
            out[o] = row[sx * 4]; out[o + 1] = row[sx * 4 + 1]; out[o + 2] = row[sx * 4 + 2]; out[o + 3] = row[sx * 4 + 3];
          }
        }
      }
    },
  },
  {
    id: 'scramble', name: 'Scramble', d: 0.5,
    glyph: (tg, g, c) => {
      if (tg <= 0) return null;
      if (tg >= 1) return {};
      const keys = c.font.letters;
      return { bm: c.font.glyphs[keys[Math.floor(hash(g.i, c.step, 7) * keys.length)]] };
    },
  },
  {
    id: 'pop', name: 'Pop', d: 0.45,
    glyph: (tg) => (tg <= 0 ? null : { s: tg < 0.6 ? 0.2 + (1.15 * tg) / 0.6 : 1.35 - (0.35 * (tg - 0.6)) / 0.4 }),
  },
  {
    id: 'slide', name: 'Slide in', d: 0.55,
    glyph: (tg, g, c) => (tg <= 0 ? null : { dx: -Math.round((1 - outBack(tg)) * c.W * 0.5) }),
  },
  {
    id: 'rise', name: 'Rise up', d: 0.5,
    glyph: (tg, g, c) => (tg <= 0 ? null : { dy: Math.round((1 - outBack(tg)) * c.H * 0.3) }),
  },
  {
    id: 'stamp', name: 'Stamp', d: 0.5,
    glyph: (tg, g, c) => {
      if (tg <= 0) return null;
      if (tg < 0.45) return { s: 2.4 - (1.4 * tg) / 0.45 };
      const shake = (1 - tg) * 2.2 * c.S;
      return { dx: Math.round((hash(g.i, c.step, 21) - 0.5) * shake), dy: Math.round((hash(g.i, c.step, 22) - 0.5) * shake) };
    },
  },
  {
    id: 'zoom', name: 'Zoom in', d: 1, unit: 'all',
    glyph: (tg, g, c) => {
      if (tg <= 0) return null;
      const s = Math.max(0.05, outBack(tg));
      const mx = (c.bounds.x0 + c.bounds.x1) / 2, my = (c.bounds.y0 + c.bounds.y1) / 2;
      return { s, dx: Math.round((g.x + (g.w * g.ps) / 2 - mx) * (s - 1)), dy: Math.round((g.y + (g.h * g.ps) / 2 - my) * (s - 1)) };
    },
  },
  {
    id: 'wipe', name: 'Wipe across', d: 0.5,
    glyph: (tg) => (tg <= 0 ? null : { pix: (u, v, X, Y, dw) => u / dw < tg }),
  },
  {
    id: 'build', name: 'Build up', d: 0.6,
    glyph: (tg) => (tg <= 0 ? null : { pix: (u, v, X, Y, dw, dh) => (1 - v / dh) * 0.8 + (u / dw) * 0.2 < tg }),
  },
  {
    id: 'blinds', name: 'Blinds', d: 0.6,
    glyph: (tg, g, c) => (tg <= 0 ? null : { pix: (u, v) => (Math.floor(v / c.S) % 4) / 4 < tg }),
  },
  {
    id: 'flicker', name: 'Flicker on', d: 0.6,
    glyph: (tg, g, c) => (tg >= 1 || (tg > 0 && hash(g.i, c.step, 9) < 0.3 + tg * 0.6) ? {} : null),
  },
];
export const IN_ANIMS = Object.fromEntries(IN_LIST.map((a) => [a.id, a]));

// Loops play while the text holds on screen. t is seconds into the hold, ramp
// eases the motion in and out so it never jumps. post runs on the colours.
export const LOOP_LIST = [
  { id: 'none', name: 'None (still)', glyph: () => ({}) },
  {
    id: 'wave', name: 'Wave',
    glyph: (t, g, c, ramp) => ({ dy: Math.round(Math.sin(t * Math.PI * 2 * 0.9 - g.i * 0.7) * Math.max(1, c.S) * ramp) }),
  },
  {
    id: 'bob', name: 'Bob',
    glyph: (t, g, c, ramp) => ({ dy: Math.round(Math.sin(t * Math.PI * 2 * 0.6) * Math.max(1, c.S) * ramp) }),
  },
  {
    id: 'float', name: 'Float',
    glyph: (t, g, c, ramp) => ({ dy: Math.round(Math.sin(t * Math.PI * 2 * 0.35 + g.line * 1.6) * Math.max(1, c.S) * ramp) }),
  },
  {
    id: 'pulse', name: 'Pulse',
    glyph: (t, g, c, ramp) => {
      const s = 1 + 0.12 * ramp * Math.max(0, Math.sin(t * Math.PI * 2 * 1.2));
      const mx = (c.bounds.x0 + c.bounds.x1) / 2, my = (c.bounds.y0 + c.bounds.y1) / 2;
      return { s, dx: Math.round((g.x + (g.w * g.ps) / 2 - mx) * (s - 1)), dy: Math.round((g.y + (g.h * g.ps) / 2 - my) * (s - 1)) };
    },
  },
  {
    id: 'jitter', name: 'Jitter',
    glyph: (t, g, c, ramp) => ({ dx: Math.round((hash(g.i, c.step, 31) - 0.5) * 2.4 * ramp), dy: Math.round((hash(g.i, c.step, 32) - 0.5) * 2.4 * ramp) }),
  },
  {
    id: 'shimmer', name: 'Shimmer', glyph: () => ({}),
    // A bright band sweeps across the letters.
    post(out, W, H, t, c, pal, rgb) {
      const hi = rgb(pal.hi), span = c.bounds.x1 - c.bounds.x0 + 40 * c.S;
      const pos = c.bounds.x0 - 20 * c.S + ((t % 1.8) / 1.8) * span * 1.6;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!c.mask[y * W + x] || Math.abs(x + y * 0.5 - pos - c.bounds.y0 * 0.5) > 1.5 * c.S) continue;
        const o = (y * W + x) * 4;
        out[o] = hi[0]; out[o + 1] = hi[1]; out[o + 2] = hi[2];
      }
    },
  },
];
export const LOOP_ANIMS = Object.fromEntries(LOOP_LIST.map((a) => [a.id, a]));

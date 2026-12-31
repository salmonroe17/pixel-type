// Draws the skeleton with a pen to make a pixel font.
//   H        capital height in pixels
//   pw, ph   pen width and height (a wide, flat pen gives thick stems and thin bars)
//   hair     pen width for strokes marked as hairlines (defaults to pw)
//   round    pen is a disc instead of a rectangle (soft corners)
//   n        curve squareness: 2 is a true ellipse, higher is boxier
//   ws       width scale
//   xh, desc lowercase height and descender depth in pixels
//   serif    { len, h } in pixels, or leave out for no serifs
//   slant    lean to the right (italic)
//   smallCaps  lowercase letters are capitals at this scale
//   jitter   letters sit up to this many pixels off the baseline
//   skeleton a different set of letter strokes (see script.js); print letters if left out
import { skeleton } from './skeleton.js';

function disc(d) {
  const m = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) {
    const dx = i + 0.5 - d / 2, dy = j + 0.5 - d / 2;
    if (dx * dx + dy * dy <= (d * d) / 4 - 0.3 || d < 3) m.push([i, j]);
  }
  return m;
}

export function strokeFont(meta, P) {
  const { H, pw } = P;
  const ph = P.ph ?? pw;
  const hair = P.hair ?? pw;
  const ws = P.ws ?? 1, n = P.n ?? 2, slant = P.slant ?? 0, pad = P.jitter ?? 0;
  const xh = P.xh ?? Math.round(H * 0.68), desc = P.desc ?? Math.round(H * 0.3);
  const height = pad + H + desc + pad;
  const CW = 240, OX = 60;
  const roundPen = P.round ? disc(pw) : null;

  function raster(strokes, capPx, lift) {
    const span = capPx - ph;                       // centre-line distance, top to baseline
    const U = span * ws;
    const baseTop = pad + H - ph - lift;           // top row of a pen resting on the baseline
    const rows = Array.from({ length: height }, () => new Uint8Array(CW));
    const set = (x, y) => { if (y >= 0 && y < height && x >= 0 && x < CW) rows[y][x] = 1; };
    const px = (x, y) => OX + x * U + slant * y * span;
    let adv = null;
    const stamp = (x, y, thin) => {
      const w = thin ? hair : pw;
      const left = Math.round(px(x, y) + (pw - w) / 2), top = Math.round(baseTop - y * span);
      if (roundPen && !thin) { for (const [i, j] of roundPen) set(left + i, top + j); return; }
      for (let j = 0; j < ph; j++) for (let i = 0; i < w; i++) set(left + i, top + j);
    };
    for (const s of strokes) {
      if (s[0] === 'L') {
        const [, x1, y1, x2, y2, f] = s;
        const steps = Math.ceil(Math.max(Math.abs(x2 - x1) * U, Math.abs(y2 - y1) * span) * 3) + 1;
        for (let k = 0; k <= steps; k++) stamp(x1 + ((x2 - x1) * k) / steps, y1 + ((y2 - y1) * k) / steps, f === 'h');
      } else if (s[0] === 'A') {
        const [, cx, cy, rx, ry, a0, a1, f] = s;
        // Walk the curve and join each point to the last, so boxy curves leave no gaps.
        const steps = Math.ceil((Math.abs(a1 - a0) * Math.PI / 180) * Math.max(rx * U, ry * span) * 3) + 1;
        let lx = null, ly = null;
        for (let k = 0; k <= steps; k++) {
          const a = ((a0 + ((a1 - a0) * k) / steps) * Math.PI) / 180;
          const c = Math.cos(a), sn = Math.sin(a);
          const x = cx + rx * Math.sign(c) * Math.abs(c) ** (2 / n), y = cy + ry * Math.sign(sn) * Math.abs(sn) ** (2 / n);
          const sub = lx === null ? 1 : Math.ceil(Math.max(Math.abs(x - lx) * U, Math.abs(y - ly) * span) * 3) + 1;
          for (let q = 1; q <= sub; q++) stamp(lx === null ? x : lx + ((x - lx) * q) / sub, ly === null ? y : ly + ((y - ly) * q) / sub, f === 'h');
          lx = x; ly = y;
        }
      } else if (s[0] === 'ADV') {
        adv = s[1];
      } else if (s[0] === 'D') {
        const left = Math.round(px(s[1], s[2])), top = Math.round(baseTop - s[2] * span) + ph - Math.max(ph, Math.min(pw, ph + 1));
        const dh = Math.max(ph, Math.min(pw, ph + 1));
        if (roundPen) for (const [i, j] of roundPen) set(left + i, Math.round(baseTop - s[2] * span) + j);
        else for (let j = 0; j < dh; j++) for (let i = 0; i < pw; i++) set(left + i, top + j);
      } else if (s[0] === 'S' && P.serif) {
        const [, x, y, side] = s;
        const mid = px(x, y) + pw / 2, reach = pw / 2 + P.serif.len;
        const x0 = Math.round(mid - (side === 'r' ? pw / 2 : reach)), x1 = Math.round(mid + (side === 'l' ? pw / 2 : reach));
        const top = Math.round(baseTop - y * span) + (y <= 0.01 ? ph - P.serif.h : 0);
        for (let j = 0; j < P.serif.h; j++) for (let i = x0; i < x1; i++) set(i, top + j);
      }
    }
    let lo = CW, hi = -1;
    for (const r of rows) for (let x = 0; x < CW; x++) if (r[x]) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    if (hi < 0) return null;
    const g = { w: hi - lo + 1, rows: rows.map((r) => r.slice(lo, hi + 1)) };
    // Joined letters: `lead` is how much ink sits left of the starting point,
    // `adv` is the distance from there to where the next letter starts.
    if (adv !== null) { const o = Math.round(px(0, 0)); g.lead = o - lo; g.adv = Math.round(px(adv, 0)) - o; }
    else if (P.skeleton && capPx === H && strokes.cap) {
      // A leaning capital overhangs the next letter: measure its width near the baseline.
      let foot = lo;
      for (let y = pad + Math.round(H * 0.55); y < pad + H; y++) for (let x = hi; x > foot; x--) if (rows[y][x]) { foot = x; break; }
      g.lead = 0; g.adv = foot - lo + 2 - Math.round(0.09 * U);   // also swallow most of the next letter's lead-in
    }
    return g;
  }

  const span = H - ph;
  const sk = (P.skeleton || skeleton)((xh - ph) / span, desc / span);
  const glyphs = {};
  for (const [ch, strokes] of Object.entries(sk)) {
    const lower = ch >= 'a' && ch <= 'z';
    if (lower && P.lowercase === false && !P.smallCaps) continue;
    const lift = pad ? ((ch.charCodeAt(0) * 7) % (2 * pad + 1)) - pad : 0;
    strokes.cap = ch >= 'A' && ch <= 'Z';
    const g = lower && P.smallCaps
      ? raster(sk[ch.toUpperCase()], Math.round(H * P.smallCaps), /[A-Za-z]/.test(ch) ? lift : 0)
      : raster(strokes, H, /[A-Za-z]/.test(ch) ? lift : 0);
    if (g) glyphs[ch] = g;
  }
  return {
    spacing: Math.max(1, Math.round(pw * 0.6)), space: Math.max(3, Math.round(span * ws * 0.34)),
    ...meta, height, glyphs, problems: [], mixedCase: P.lowercase !== false || !!P.smallCaps,
    letters: Object.keys(glyphs).filter((c) => /[A-Z0-9]/.test(c)),
  };
}

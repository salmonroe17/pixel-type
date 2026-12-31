// Turns the drawn glyph text into bitmaps.
// Each block: first line is the character, optionally followed by where the
// rows sit when fewer rows than the font height are drawn: "bottom" or "rN"
// (first drawn row is row N). The default is the top.
const top0 = (opt, n, meta) => (opt === 'bottom' ? meta.height - n : /^r\d+$/.test(opt) ? +opt.slice(1) : 0);

export function parseFont(meta, src) {
  const glyphs = {};
  const problems = [];
  for (const block of src.trim().split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim());
    const head = lines.shift();
    const ch = head[0];
    const opt = head.slice(1).trim();
    const w = Math.max(...lines.map((r) => r.length));
    if (lines.some((r) => r.length !== w)) problems.push(`${meta.id} "${ch}": uneven row widths`);
    // meta.body is the row count of an ordinary letter when the font keeps spare rows below.
    if (!opt && lines.length !== meta.height && lines.length !== meta.body) problems.push(`${meta.id} "${ch}": ${lines.length} rows, expected ${meta.body || meta.height}`);
    if (top0(opt, lines.length, meta) + lines.length > meta.height) problems.push(`${meta.id} "${ch}": runs past the bottom`);
    const top = top0(opt, lines.length, meta);
    const rows = [];
    for (let y = 0; y < meta.height; y++) {
      const r = lines[y - top] || '';
      const a = new Uint8Array(w);
      for (let x = 0; x < w; x++) a[x] = r[x] === '#' ? 1 : 0;
      rows.push(a);
    }
    glyphs[ch] = { w, rows };
  }
  return { ...meta, glyphs, problems, letters: Object.keys(glyphs).filter((c) => /[A-Z0-9]/.test(c)) };
}

// Copies digits and punctuation from another hand-placed font into `font`,
// `drop` rows lower so both sit on the same baseline.
export function borrowSymbols(font, from, drop) {
  for (const [ch, g] of Object.entries(from.glyphs)) {
    if (/[A-Za-z]/.test(ch) || font.glyphs[ch]) continue;
    font.glyphs[ch] = { w: g.w, rows: Array.from({ length: font.height }, (_, y) => g.rows[y - drop] || new Uint8Array(g.w)) };
  }
  return font;
}

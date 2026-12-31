// Leans a hand-placed font to the right by sliding each row sideways, which
// gives the stair-stepped italic of pixel scripts. `baseRow` is the baseline
// row; rows below it slide left. Letters keep their original spacing.
export function slantFont(font, meta, k, baseRow) {
  const shift = (y) => Math.round((baseRow - y) * k);
  const left = -shift(font.height - 1), right = shift(0);
  const glyphs = {};
  for (const [ch, g] of Object.entries(font.glyphs)) {
    const w = g.w + left + right;
    const rows = g.rows.map((row, y) => {
      const out = new Uint8Array(w);
      for (let x = 0; x < g.w; x++) if (row[x]) out[x + left + shift(y)] = 1;
      return out;
    });
    glyphs[ch] = { w, rows, lead: left, adv: g.adv ?? g.w + font.spacing };
  }
  return { ...font, ...meta, glyphs };
}

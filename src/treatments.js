import { rgb } from './palettes.js';

// A treatment turns the text mask into coloured pixels.
// c = { mask, vrow, W, H, S, pal, out, depth, dir }
//   S      size of one font pixel in grid pixels
//   vrow   how far down its letter each pixel sits (0 to 255)
//   depth  3D depth in font pixels (0 = the treatment's own default)
//   dir    which way the depth and shadows go, as [x, y] steps

function paint(c, mask, dx, dy, hex) {
  const { W, H, out } = c;
  const col = rgb(hex);
  for (let y = 0; y < H; y++) {
    const Y = y + dy;
    if (Y < 0 || Y >= H) continue;
    for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue;
      const X = x + dx;
      if (X < 0 || X >= W) continue;
      const o = (Y * W + X) * 4;
      out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255;
    }
  }
}

function paintBy(c, mask, pick) {
  const { W, H, out } = c;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!mask[y * W + x]) continue;
    const col = pick(x, y);
    if (!col) continue;
    const o = (y * W + x) * 4;
    out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255;
  }
}

function clear(c, mask) {
  for (let k = 0; k < mask.length; k++) if (mask[k]) c.out[k * 4 + 3] = 0;
}

function dilate(mask, W, H, r) {
  const tmp = new Uint8Array(W * H);
  const res = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!mask[y * W + x]) continue;
    for (let k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) tmp[y * W + k] = 1;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!tmp[y * W + x]) continue;
    for (let k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++) res[k * W + x] = 1;
  }
  return res;
}

function erode(mask, W, H, r) {
  const inv = new Uint8Array(W * H);
  for (let k = 0; k < inv.length; k++) inv[k] = mask[k] ? 0 : 1;
  const grown = dilate(inv, W, H, r);
  for (let k = 0; k < inv.length; k++) inv[k] = mask[k] && !grown[k] ? 1 : 0;
  return inv;
}

const at = (c, x, y) => x >= 0 && y >= 0 && x < c.W && y < c.H && c.mask[y * c.W + x];
const edgeOf = (c) => dilate(c.mask, c.W, c.H, c.S);
const depthOf = (c, own = 0) => c.depth || own;

// Solid sides: the shape repeated step by step in the depth direction.
function extrude(c, shape, hex, d) {
  for (let k = d; k >= 1; k--) paint(c, shape, k * c.S * c.dir[0], k * c.S * c.dir[1], hex);
}

// What sits behind the face: 3D sides when there is depth, else a hard shadow.
function under(c, own = 0, shadow = true) {
  const d = depthOf(c, own);
  if (d) extrude(c, c.mask, c.pal.shade, d);
  else if (shadow) paint(c, c.mask, c.S * c.dir[0], c.S * c.dir[1], c.pal.shadow);
}
function underOutlined(c, edge, own = 0) {
  const d = depthOf(c, own);
  if (d) { extrude(c, edge, c.pal.outline, d); extrude(c, c.mask, c.pal.shade, d); }
  else paint(c, edge, c.S * c.dir[0], c.S * c.dir[1], c.pal.shadow);
  paint(c, edge, 0, 0, c.pal.outline);
}

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

export const TREATMENT_LIST = [
  {
    id: 'flat', name: 'Flat',
    paint(c) { under(c, 0, false); paint(c, c.mask, 0, 0, c.pal.fill); },
  },
  {
    id: 'shadow', name: 'Drop shadow',
    paint(c) { under(c); paint(c, c.mask, 0, 0, c.pal.fill); },
  },
  {
    id: 'long', name: 'Long shadow',
    paint(c) {
      for (let k = 10; k >= 1; k--) paint(c, c.mask, k * c.S * c.dir[0], k * c.S * c.dir[1], c.pal.shadow);
      paint(c, c.mask, 0, 0, c.pal.fill);
    },
  },
  {
    id: 'block', name: '3D block',
    paint(c) {
      under(c, 2);
      const fill = rgb(c.pal.fill), hi = rgb(c.pal.hi);
      paintBy(c, c.mask, (x, y) => (at(c, x, y - c.S) ? fill : hi));
    },
  },
  {
    id: 'bevel', name: 'Bevel',
    paint(c) {
      under(c, 2);
      const fill = rgb(c.pal.fill), hi = rgb(c.pal.hi), lo = rgb(c.pal.fill2), S = c.S;
      paintBy(c, c.mask, (x, y) => {
        if (!at(c, x, y - S) || !at(c, x - S, y)) return hi;
        if (!at(c, x, y + S) || !at(c, x + S, y)) return lo;
        return fill;
      });
    },
  },
  {
    id: 'arcade', name: 'Arcade 3D',
    paint(c) {
      underOutlined(c, edgeOf(c), 2);
      const fill = rgb(c.pal.fill), hi = rgb(c.pal.hi);
      paintBy(c, c.mask, (x, y) => (at(c, x, y - c.S) ? fill : hi));
    },
  },
  {
    id: 'outline', name: 'Outline',
    paint(c) { underOutlined(c, edgeOf(c)); paint(c, c.mask, 0, 0, c.pal.fill); },
  },
  {
    id: 'gradient', name: 'Gradient',
    paint(c) {
      // Four bands down each letter, dithered where they meet.
      underOutlined(c, edgeOf(c));
      const bands = [c.pal.hi, c.pal.fill, c.pal.fill2, c.pal.shade].map(rgb);
      paintBy(c, c.mask, (x, y) => {
        const t = (c.vrow[y * c.W + x] / 255) * 3 + (BAYER[Math.floor(y / c.S) & 3][Math.floor(x / c.S) & 3] / 16 - 0.5) * 0.9;
        return bands[Math.max(0, Math.min(3, Math.round(t)))];
      });
    },
  },
  {
    id: 'line', name: 'Outline only',
    paint(c) {
      // Just the rim of each letter, with nothing inside it.
      const ring = edgeOf(c).map((v, k) => (v && !c.mask[k] ? 1 : 0));
      const d = depthOf(c);
      if (d) extrude(c, ring, c.pal.shade, d);
      paint(c, ring, 0, 0, c.pal.fill);
    },
  },
  {
    id: 'inline', name: 'Inline stripe',
    paint(c) {
      underOutlined(c, edgeOf(c));
      paint(c, c.mask, 0, 0, c.pal.fill);
      paint(c, erode(c.mask, c.W, c.H, c.S), 0, 0, c.pal.fill2);
    },
  },
  {
    id: 'twotone', name: 'Two-tone',
    paint(c) {
      underOutlined(c, edgeOf(c));
      const a = rgb(c.pal.fill), b = rgb(c.pal.fill2);
      paintBy(c, c.mask, (x, y) => (c.vrow[y * c.W + x] < 128 ? a : b));
    },
  },
  {
    id: 'dither', name: 'Dither fade',
    paint(c) {
      under(c);
      const a = rgb(c.pal.fill), b = rgb(c.pal.fill2), S = c.S;
      paintBy(c, c.mask, (x, y) => {
        const t = c.vrow[y * c.W + x] / 255;
        const th = (BAYER[Math.floor(y / S) & 3][Math.floor(x / S) & 3] + 0.5) / 16;
        return t > th ? b : a;
      });
    },
  },
  {
    id: 'scanlines', name: 'Scanlines',
    paint(c) {
      under(c);
      const a = rgb(c.pal.fill), b = rgb(c.pal.fill2), S = c.S;
      paintBy(c, c.mask, (x, y) => (Math.floor(y / S) % 2 ? b : a));
    },
  },
  {
    id: 'hollow', name: 'Hollow 3D',
    paint(c) {
      const edge = edgeOf(c), d = depthOf(c, 2);
      const ring = edge.map((v, k) => (v && !c.mask[k] ? 1 : 0));
      // A second outline behind the first, with the front one punched clear.
      paint(c, ring, d * c.S * c.dir[0], d * c.S * c.dir[1], c.pal.fill2);
      clear(c, edge);
      paint(c, ring, 0, 0, c.pal.fill);
    },
  },
  {
    id: 'stack', name: 'Stacked',
    paint(c) {
      const [dx, dy] = c.dir, S = c.S;
      paint(c, c.mask, 3 * S * dx, 3 * S * dy, c.pal.shadow);
      paint(c, c.mask, 2 * S * dx, 2 * S * dy, c.pal.shade);
      paint(c, c.mask, S * dx, S * dy, c.pal.fill2);
      paint(c, c.mask, 0, 0, c.pal.fill);
    },
  },
  {
    id: 'split', name: 'Colour split',
    paint(c) {
      paint(c, c.mask, -c.S, 0, c.pal.fill2);
      paint(c, c.mask, c.S, 0, c.pal.shade);
      paint(c, c.mask, 0, 0, c.pal.hi);
    },
  },
];
export const TREATMENTS = Object.fromEntries(TREATMENT_LIST.map((t) => [t.id, t]));

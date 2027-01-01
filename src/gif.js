// Reads a GIF, redraws it as pixel art, and writes it back out as a GIF.
// Plain JavaScript with no browser or Node APIs, so the app and the command line can share it.

// ---------- reading ----------

function unpack(min, data, count) {
  const out = new Uint8Array(count);
  const clear = 1 << min, end = clear + 1;
  const prefix = new Uint16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
  for (let i = 0; i < clear; i++) suffix[i] = i;
  let size = min + 1, next = end + 1, prev = -1, first = 0, cur = 0, bits = 0, o = 0, sp = 0;
  for (let p = 0; p < data.length && o < count; p++) {
    cur |= data[p] << bits; bits += 8;
    while (bits >= size && o < count) {
      let code = cur & ((1 << size) - 1);
      cur >>= size; bits -= size;
      if (code === clear) { size = min + 1; next = end + 1; prev = -1; continue; }
      if (code === end) return out;
      if (prev === -1) { if (code < clear) { out[o++] = code; first = code; prev = code; } continue; }
      const given = code;
      if (code >= next) { stack[sp++] = first; code = prev; }
      while (code > end) { stack[sp++] = suffix[code]; code = prefix[code]; }
      first = suffix[code]; stack[sp++] = first;
      if (next < 4096) {
        prefix[next] = prev; suffix[next] = first; next++;
        if (next === 1 << size && size < 12) size++;
      }
      prev = given;
      while (sp && o < count) out[o++] = stack[--sp];
      sp = 0;
    }
  }
  return out;
}

// Calls onFrame(rgba, delayMs, width, height) for every frame, fully drawn. The rgba buffer is reused between calls.
export function readGif(bytes, onFrame) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 13 || String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') throw new Error('That file is not a GIF.');
  const width = b[6] | (b[7] << 8), height = b[8] | (b[9] << 8);
  if (!width || !height || width * height > 40e6) throw new Error('That GIF is too large to read.');
  let p = 13;
  const table = (flags) => { const n = 3 << ((flags & 7) + 1); const t = b.subarray(p, p + n); p += n; return t; };
  const blocks = () => {
    const start = p; let total = 0;
    while (p < b.length && b[p]) { total += b[p]; p += b[p] + 1; }
    const out = new Uint8Array(total);
    for (let q = start, o = 0; q < p; q += b[q] + 1) { out.set(b.subarray(q + 1, q + 1 + b[q]), o); o += b[q]; }
    p++;
    return out;
  };
  const shared = b[10] & 0x80 ? table(b[10]) : null;
  const canvas = new Uint8ClampedArray(width * height * 4);
  let keep = null, delay = 100, clearIndex = -1, dispose = 0, frames = 0;
  while (p < b.length) {
    const kind = b[p++];
    if (kind === 0x3b) break;
    if (kind === 0x21) {
      if (b[p++] === 0xf9 && b[p] === 4) {
        dispose = (b[p + 1] >> 2) & 7;
        const cs = b[p + 2] | (b[p + 3] << 8);
        delay = cs < 2 ? 100 : cs * 10;
        clearIndex = b[p + 1] & 1 ? b[p + 4] : -1;
      }
      blocks();
    } else if (kind === 0x2c) {
      const x0 = b[p] | (b[p + 1] << 8), y0 = b[p + 2] | (b[p + 3] << 8), w = b[p + 4] | (b[p + 5] << 8), h = b[p + 6] | (b[p + 7] << 8), flags = b[p + 8];
      p += 9;
      const colours = flags & 0x80 ? table(flags) : shared;
      const min = b[p++];
      const index = unpack(min, blocks(), w * h);
      if (!colours) continue;
      if (dispose === 3) keep = canvas.slice();
      const rows = [];
      if (flags & 0x40) for (const [from, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = from; y < h; y += step) rows.push(y);
      for (let r = 0; r < h; r++) {
        const y = y0 + (rows.length ? rows[r] : r);
        if (y >= height) continue;
        for (let x = 0; x < w; x++) {
          const c = index[r * w + x];
          if (c === clearIndex || x0 + x >= width || c * 3 + 2 >= colours.length) continue;
          const o = (y * width + x0 + x) * 4;
          canvas[o] = colours[c * 3]; canvas[o + 1] = colours[c * 3 + 1]; canvas[o + 2] = colours[c * 3 + 2]; canvas[o + 3] = 255;
        }
      }
      onFrame(canvas, delay, width, height);
      frames++;
      if (dispose === 2) for (let y = y0; y < Math.min(height, y0 + h); y++) canvas.fill(0, (y * width + x0) * 4, (y * width + Math.min(width, x0 + w)) * 4);
      else if (dispose === 3 && keep) canvas.set(keep);
      delay = 100; clearIndex = -1; dispose = 0;
    } else break;
  }
  if (!frames) throw new Error('That GIF has no pictures in it.');
  return { width, height, frames };
}

// ---------- pixel art ----------

// The shapes a GIF can be cropped to. Each is cut from the middle of the picture; `ratio` is
// width over height (none keeps the GIF's own), and `inside` says whether a point is part of the
// shape, with u and v running -1 to 1 across it. Everything outside comes out see-through.
const STAR_IN = 0.45, STAR_B = [Math.cos(Math.PI / 5), Math.sin(Math.PI / 5)];
export const GIF_SHAPES = [
  { id: 'full', name: 'Full' },
  { id: 'circle', name: 'Circle', ratio: 1, inside: (u, v) => u * u + v * v <= 1 },
  { id: 'square', name: 'Square', ratio: 1 },
  { id: 'wide', name: 'Wide', ratio: 16 / 9 },
  { id: 'tall', name: 'Tall', ratio: 9 / 16 },
  { id: 'heart', name: 'Heart', ratio: 1, inside: (u, v) => { const x = u * 1.14, y = 0.12 - v * 1.12, k = x * x + y * y - 1; return k * k * k - x * x * y * y * y <= 0; } },
  { id: 'star', name: 'Star', ratio: 1, inside: (u, v) => {
    const x = u * 0.951, y = (v + 1) * 0.9045 - 1, r = Math.hypot(x, y), step = Math.PI * 2 / 5;
    const t = Math.abs(((Math.atan2(x, -y) % step) + step) % step - step / 2), px = r * Math.cos(step / 2 - t), py = r * Math.sin(step / 2 - t);
    // the tip is on the axis here; inside means on the centre's side of the edge from the tip to the notch
    const nx = STAR_IN * STAR_B[0], ny = STAR_IN * STAR_B[1];
    return (nx - 1) * py - ny * (px - 1) >= 0;
  } },
  { id: 'hexagon', name: 'Hexagon', ratio: 1, inside: (u, v) => Math.abs(v) <= 1 - Math.abs(u) / 2 },
];

// Every frame shrunk to `cols` pixels across, each pixel the average of the area it covers.
// `crop` is { shape: an id from GIF_SHAPES, zoom: 1 and up (how far in the crop is taken) }.
export function shrinkGif(bytes, cols, crop = {}) {
  const frames = [], delays = [];
  const shape = GIF_SHAPES.find((s) => s.id === crop.shape) || GIF_SHAPES[0], zoom = Math.max(1, crop.zoom || 1);
  let w = 0, h = 0, W = 0, H = 0, cw = 0, ch = 0, x0 = 0, y0 = 0, keep = null;
  readGif(bytes, (rgba, delay, width, height) => {
    if (!w) {
      W = width; H = height;
      const ratio = shape.ratio || W / H;
      cw = Math.max(1, Math.min(W, H * ratio) / zoom); ch = Math.max(1, cw / ratio); x0 = (W - cw) / 2; y0 = (H - ch) / 2;
      w = Math.max(1, Math.min(cols, Math.round(cw))); h = Math.max(1, Math.round(w / ratio));
      if (shape.inside) { keep = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) keep[y * w + x] = shape.inside((x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1) ? 1 : 0; }
    }
    const out = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      const ya = Math.min(H - 1, Math.floor(y0 + y * ch / h)), yb = Math.min(H, Math.max(ya + 1, Math.floor(y0 + (y + 1) * ch / h)));
      for (let x = 0; x < w; x++) {
        if (keep && !keep[y * w + x]) continue;
        const xa = Math.min(W - 1, Math.floor(x0 + x * cw / w)), xb = Math.min(W, Math.max(xa + 1, Math.floor(x0 + (x + 1) * cw / w)));
        let r = 0, g = 0, bl = 0, solid = 0;
        for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) {
          const o = (yy * W + xx) * 4;
          if (rgba[o + 3] > 127) { r += rgba[o]; g += rgba[o + 1]; bl += rgba[o + 2]; solid++; }
        }
        const o = (y * w + x) * 4;
        if (solid * 2 >= (yb - ya) * (xb - xa)) { out[o] = r / solid; out[o + 1] = g / solid; out[o + 2] = bl / solid; out[o + 3] = 255; }
      }
    }
    frames.push(out); delays.push(delay);
  });
  return { w, h, frames, delays, width: W, height: H };
}

// Tints: the whole GIF in shades of one colour, from near black through the colour to near white.
export const GIF_TINTS = [
  { id: 'none', name: 'No tint' }, { id: 'grey', name: 'Grey', colour: [150, 150, 150] }, { id: 'sepia', name: 'Sepia', colour: [196, 140, 84] },
  { id: 'green', name: 'Green', colour: [110, 170, 60] }, { id: 'teal', name: 'Teal', colour: [46, 180, 170] }, { id: 'blue', name: 'Blue', colour: [70, 120, 230] },
  { id: 'purple', name: 'Purple', colour: [150, 90, 220] }, { id: 'pink', name: 'Pink', colour: [240, 100, 170] }, { id: 'red', name: 'Red', colour: [225, 70, 70] }, { id: 'gold', name: 'Gold', colour: [235, 180, 50] },
];
const tinted = ([r, g, b], t) => { const l = (r * 0.3 + g * 0.59 + b * 0.11) / 255; return t.map((c) => Math.round(l < 0.5 ? c * (0.12 + l * 1.76) : c + (255 - c) * (l - 0.5) * 1.8)); };

// Cuts the colours of all frames down to one shared palette of `colours` (median cut).
// `tint` is an id from GIF_TINTS.
export function reduceGif(small, colours, tint = 'none') {
  const sum = new Float64Array(32768 * 4);
  let clear = false;
  for (const f of small.frames) for (let o = 0; o < f.length; o += 4) {
    if (!f[o + 3]) { clear = true; continue; }
    const k = ((f[o] >> 3) << 10 | (f[o + 1] >> 3) << 5 | f[o + 2] >> 3) * 4;
    sum[k] += f[o]; sum[k + 1] += f[o + 1]; sum[k + 2] += f[o + 2]; sum[k + 3]++;
  }
  const used = [];
  for (let k = 0; k < 32768; k++) if (sum[k * 4 + 3]) used.push(k);
  const want = Math.max(1, Math.min(colours, clear ? 255 : 256, used.length || 1));
  const span = (box) => {
    const lo = [255, 255, 255], hi = [0, 0, 0];
    for (const k of box) for (let c = 0; c < 3; c++) { const v = sum[k * 4 + c] / sum[k * 4 + 3]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    const d = [hi[0] - lo[0], (hi[1] - lo[1]) * 1.2, (hi[2] - lo[2]) * 0.8];
    const axis = d.indexOf(Math.max(...d));
    return { box, axis, size: d[axis] };
  };
  let boxes = [span(used)];
  while (boxes.length < want) {
    let pick = -1;
    boxes.forEach((bx, i) => { if (bx.box.length > 1 && (pick < 0 || bx.size > boxes[pick].size)) pick = i; });
    if (pick < 0) break;
    const { box, axis } = boxes[pick];
    box.sort((a, c) => sum[a * 4 + axis] / sum[a * 4 + 3] - sum[c * 4 + axis] / sum[c * 4 + 3]);
    const total = box.reduce((n, k) => n + sum[k * 4 + 3], 0);
    let cut = 0, seen = 0;
    while (cut < box.length - 1 && seen + sum[box[cut] * 4 + 3] <= total / 2) seen += sum[box[cut++] * 4 + 3];
    cut = Math.max(1, cut);
    boxes.splice(pick, 1, span(box.slice(0, cut)), span(box.slice(cut)));
  }
  const palette = boxes.map(({ box }) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (const k of box) { r += sum[k * 4]; g += sum[k * 4 + 1]; b += sum[k * 4 + 2]; n += sum[k * 4 + 3]; }
    return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : [0, 0, 0];
  });
  const wash = (GIF_TINTS.find((t) => t.id === tint) || {}).colour;
  if (wash) palette.forEach((c, i) => { palette[i] = tinted(c, wash); });
  const near = new Int16Array(32768).fill(-1);
  boxes.forEach(({ box }, i) => { for (const k of box) near[k] = i; });
  const transparent = clear ? palette.length : -1;
  const frames = small.frames.map((f) => {
    const idx = new Uint8Array(small.w * small.h);
    for (let i = 0, o = 0; i < idx.length; i++, o += 4) idx[i] = f[o + 3] ? near[(f[o] >> 3) << 10 | (f[o + 1] >> 3) << 5 | f[o + 2] >> 3] : transparent;
    return idx;
  });
  return { w: small.w, h: small.h, palette, transparent, frames, delays: small.delays };
}

// ---------- writing ----------

// art: { w, h, palette: [[r, g, b]], transparent: index or -1, frames: [Uint8Array], delays: [ms] }. Each pixel is drawn `scale` times larger.
export function writeGif(art, scale = 1) {
  let buf = new Uint8Array(1 << 16), n = 0;
  const put = (...v) => {
    if (n + v.length > buf.length) { const bigger = new Uint8Array(Math.max(buf.length * 2, n + v.length)); bigger.set(buf); buf = bigger; }
    for (const x of v) buf[n++] = x;
  };
  const word = (v) => put(v & 255, (v >> 8) & 255);
  const W = art.w * scale, H = art.h * scale;
  const count = art.palette.length + (art.transparent >= 0 ? 1 : 0);
  let depth = 1;
  while (1 << depth < count) depth++;
  put(...[...'GIF89a'].map((c) => c.charCodeAt(0)));
  word(W); word(H); put(0xf0 | (depth - 1), 0, 0);
  for (let i = 0; i < 1 << depth; i++) put(...(art.palette[i] || [0, 0, 0]));
  put(0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0);
  const min = Math.max(2, depth);
  art.frames.forEach((frame, f) => {
    put(0x21, 0xf9, 4, art.transparent >= 0 ? 0x09 : 0x04);
    word(Math.max(2, Math.round((art.delays[f] || 100) / 10)));
    put(art.transparent >= 0 ? art.transparent : 0, 0, 0x2c);
    word(0); word(0); word(W); word(H); put(0, min);
    // LZW
    const clear = 1 << min, end = clear + 1;
    let size = min + 1, next = end + 1, cur = 0, bits = 0, seen = new Map(), start = n;
    put(0);
    const emit = (code) => {
      cur |= code << bits; bits += size;
      while (bits >= 8) {
        put(cur & 255); cur >>>= 8; bits -= 8;
        if (n - start === 256) { buf[start] = 255; start = n; put(0); }
      }
    };
    const at = (i) => frame[Math.floor(Math.floor(i / W) / scale) * art.w + Math.floor((i % W) / scale)];
    emit(clear);
    let prev = at(0);
    for (let i = 1; i < W * H; i++) {
      const k = at(i), key = prev << 8 | k, hit = seen.get(key);
      if (hit !== undefined) { prev = hit; continue; }
      emit(prev);
      if (next < 4096) { seen.set(key, next++); if (next - 1 === 1 << size) size++; }
      else { emit(clear); seen = new Map(); size = min + 1; next = end + 1; }
      prev = k;
    }
    emit(prev); emit(end);
    if (bits) { put(cur & 255); }
    buf[start] = n - start - 1;
    if (buf[start]) put(0);
  });
  put(0x3b);
  return buf.slice(0, n);
}

// The whole job in one call.
export function pixelGif(bytes, { cols = 64, colours = 16, shape = 'full', zoom = 1, tint = 'none' } = {}) {
  return reduceGif(shrinkGif(bytes, cols, { shape, zoom }), colours, tint);
}

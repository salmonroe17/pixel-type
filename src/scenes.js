// Scene art drawn behind the text: banded skies, pixel scenery and animated
// effects. Everything is worked out from numbers here, on a coarse grid of
// `u` real pixels per cell so it stays chunky. No browser or Node APIs.

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * t));
const rnd = (a, b = 0) => { let h = (Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 7919, 668265263)) | 0; h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
const RAINBOW = ['#ff5d8f', '#ffd23f', '#3ddc97', '#4cc9f0', '#b388ff', '#ff9f1c'].map(hex);

// Skies: colour bands from top to bottom, dithered where they meet.
const sky = (id, name, ...bands) => ({ id, name, bands: bands.map(hex), swatch: bands });
export const SKY_LIST = [
  { id: 'none', name: 'Plain colour' },
  sky('dusk', 'Dusk', '#1a1040', '#3b1a6b', '#8a2a8c', '#e0507a', '#ffb057'),
  sky('dawn', 'Dawn', '#2b3a8c', '#6a5acd', '#f08fb0', '#ffd29a'),
  sky('night', 'Night', '#05051a', '#0b1033', '#1a2a5c'),
  sky('day', 'Daytime', '#3a8eea', '#6fb8ff', '#bfe6ff'),
  sky('candy', 'Candy', '#ff8fc7', '#ffb3d9', '#ffe08a'),
  sky('sunny', 'Sunny', '#ffc21a', '#ffd84a', '#ffe98a'),
  sky('coral', 'Coral', '#ff5e62', '#ff8a6b', '#ffc98a'),
  sky('ember', 'Ember', '#2a0a12', '#8c1c2a', '#f0602a', '#ffd23f'),
  sky('ocean', 'Deep sea', '#031a3a', '#0a4a8c', '#19b0c8', '#8ff0e0'),
  sky('grape', 'Grape', '#1b1036', '#4a1f8c', '#b04ae0'),
  sky('arcade', 'Arcade', '#2a1466', '#5a1fb0', '#e040a0'),
  sky('jungle', 'Jungle', '#0c3b2e', '#1f7a4d', '#9be36a'),
  sky('mint', 'Mint', '#7fe0c0', '#b8f5d8', '#f0fff6'),
  sky('aurora', 'Aurora', '#06122e', '#123a6b', '#1fbf9a', '#b6f77a'),
  sky('bubblegum', 'Bubblegum', '#4cc9f0', '#b388ff', '#ff8fc7'),
  sky('sunrise', 'Sunrise', '#3a2a7a', '#c0508a', '#ff8a5a', '#ffe08a'),
  sky('lagoon', 'Lagoon', '#0a6a8c', '#19b0b0', '#7ff0c8', '#f0ffd8'),
  sky('peach', 'Peach', '#ff9a7a', '#ffc09a', '#ffe8c8'),
  sky('lava', 'Lava', '#1a0508', '#5a0a14', '#c81e1e', '#ff7a1a'),
  sky('midnight', 'Midnight', '#000008', '#0a0a2a', '#2a1a5c', '#5a2a8c'),
  sky('rose', 'Rose', '#8c1a5a', '#e0408a', '#ff9ac0'),
  sky('ice', 'Ice', '#1a4a8c', '#5aa8e0', '#c8f0ff', '#ffffff'),
  sky('storm', 'Storm', '#14181f', '#2a3442', '#4a5a70', '#8a9ab0'),
  sky('lemonade', 'Lemonade', '#ff8fb0', '#ffc47a', '#fff27a'),
  sky('vapor', 'Vapor', '#1a0a4a', '#7a2ad8', '#ff4fd8', '#3fd9ff'),
  sky('toxic', 'Toxic', '#0a1a0a', '#1a5a1a', '#6aff3a'),
  sky('sand', 'Sandstorm', '#8c5a2a', '#d99a4a', '#f2d08a'),
  sky('plum', 'Plum', '#2a0a2a', '#6a1a5a', '#c04a8a', '#ffb0a0'),
  sky('rainbow', 'Rainbow', '#ff5d8f', '#ff9f1c', '#ffd23f', '#3ddc97', '#4cc9f0', '#b388ff'),
  sky('blueprint', 'Blueprint', '#0a2a5c', '#1a4a9a', '#2a6ad8'),
];
export const SKIES = Object.fromEntries(SKY_LIST.map((s) => [s.id, s]));

function skyColour(bands, x, y, H, u) {
  const t = (y / H) * (bands.length - 1) + (BAYER[Math.floor(y / u) & 3][Math.floor(x / u) & 3] / 16 - 0.5) * 0.9;
  return bands[Math.max(0, Math.min(bands.length - 1, Math.round(t)))];
}

// A ridge line: random heights every `gap` cells, joined straight (peaks) or eased (hills).
function ridge(x, seed, gap, smooth) {
  const i = Math.floor(x / gap), f = x / gap - i;
  const t = smooth ? (1 - Math.cos(f * Math.PI)) / 2 : f;
  return rnd(i, seed) * (1 - t) + rnd(i + 1, seed) * t;
}
const C = (h) => hex(h);
const inDisc = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;

// A pine made of stacked tiers. Returns 1 for leaves, 2 for trunk, 0 for nothing.
function pine(dx, fromTop, h) {
  if (fromTop < 0 || fromTop >= h) return 0;
  if (fromTop >= h - 3) return Math.abs(dx) < 1 ? 2 : 0;
  const tier = Math.floor(fromTop / 5), w = (fromTop % 5) * 0.8 + tier * 1.3 + 0.6;
  return Math.abs(dx) <= w ? 1 : 0;
}
function trees(x, y, ground, gap, seed, min, max) {
  const slot = Math.floor(x / gap);
  for (let k = slot - 1; k <= slot + 1; k++) {
    const cx = k * gap + Math.floor(rnd(k, seed) * gap), h = Math.round(min + rnd(k, seed + 1) * (max - min));
    const hit = pine(x - cx, y - (ground - h), h);
    if (hit) return hit;
  }
  return 0;
}

// A palm leaning `lean` to the right. Returns 2 for the trunk, 1 for a frond, 0 for nothing.
function palm(x, y, bx, base, h, lean, k) {
  const up = base - y;
  if (up < 0 || up > h * 1.3) return 0;
  const cx = (u) => bx + lean * (u / h) ** 2 * h * 0.45;
  if (up <= h && Math.abs(x - cx(up)) <= 1.2 * k) return 2;
  const dx = x - cx(h), dy = y - (base - h);
  for (const [s, R] of [[1, 0.5], [-1, 0.5], [1, 0.3], [-1, 0.3], [1, 0.16], [-1, 0.16]]) {
    const t = (dx * s) / (R * h);
    if (t < 0 || t > 1) continue;
    const curve = R * h * (R > 0.4 ? -0.35 * t + 1.1 * t * t : R > 0.2 ? -1.1 * t + 1.5 * t * t : -2.6 * t + 1.6 * t * t);
    if (Math.abs(dy - curve) < 1.3 * k) return 1;
    if (dy > curve && dy < curve + 4 * k * Math.sin(t * Math.PI) && Math.floor(x / Math.max(1, k)) % 2 === 0) return 1;
  }
  return 0;
}
// A castle: towers as [offset, half width, height, roof height] in units of k, joined by a wall
// `span` wide and `wallH` high. The first tower flies the flag. cols = { wall, dark, lit, flag, roof }.
function fort(x, y, cx, base, k, T, cols, span, wallH) {
  const up = base - y;
  if (up < 0) return null;
  for (const [ox, hw, th, rh] of T) {
    const dx = x - (cx + ox * k), w = hw * k, h = th * k, r = rh * k;
    if (ox === 0 && up >= h + r && up < h + r + 8 * k) { if (Math.abs(dx) < 0.8 * k) return cols.dark; if (dx > 0 && dx < 6 * k && up >= h + r + 4 * k) return cols.flag; }
    if (Math.abs(dx) > w + 1.5 * k) continue;
    if (up >= h && up < h + r) { if (Math.abs(dx) <= (w + 1.5 * k) * (1 - (up - h) / r)) return dx > 0 ? mix(cols.roof, BLACK, 0.3) : cols.roof; continue; }
    if (Math.abs(dx) > w) continue;
    if (up < h) return Math.abs(dx) < 1.1 * k && ((up > h * 0.62 && up < h * 0.62 + 3.5 * k) || (h > 34 * k && up > h * 0.3 && up < h * 0.3 + 3.5 * k)) ? cols.lit : dx > w * 0.3 ? cols.dark : cols.wall;
  }
  if (Math.abs(x - cx) < span * k && up < wallH * k) {
    if (up > (wallH - 2) * k && Math.floor(x / (1.5 * k)) % 2) return null;
    return Math.abs(x - cx) < 3 * k && up < wallH * 0.6 * k ? mix(cols.dark, BLACK, 0.5) : cols.wall;
  }
  return null;
}

// Underwater scenes fill the whole frame themselves: banded water, slanting light, fish and bubbles.
function sea(x, y, G, bands) {
  const t = (y / G.GH) * (bands.length - 1) + (BAYER[y & 3][x & 3] / 16 - 0.5) * 0.9;
  return bands[Math.max(0, Math.min(bands.length - 1, Math.round(t)))];
}
function rays(x, y, G) {
  const u = x - y * 0.35 + G.step * 0.3, w = G.GH / 9;
  return y < G.GH * 0.75 && (Math.floor(u / w) % 3 + 3) % 3 === 0 && BAYER[y & 3][x & 3] / 16 > y / (G.GH * 0.75);
}
// Returns 0, or the number (from 1) of the fish drawn here.
function fish(x, y, G, count, seed, k) {
  for (let i = 0; i < count; i++) {
    const dir = rnd(i, seed + 3) > 0.5 ? 1 : -1, span = G.GW + 20 * k;
    const fx = (((rnd(i, seed + 1) * span + G.step * (0.3 + rnd(i, seed) * 0.5) * k * dir) % span) + span) % span - 10 * k, fy = G.GH * (0.14 + rnd(i, seed + 2) * 0.56) + Math.sin(G.step * 0.1 + i) * 2 * k;
    const dx = (x - fx) * dir, dy = Math.abs(y - fy);
    if (dx <= 0 && dx > -5 * k && dy <= 1.8 * k * (1 - Math.abs(dx + 2.5 * k) / (2.7 * k)) + 0.5) return i + 1;
    if (dx <= -4.5 * k && dx > -7 * k && dy <= (-dx - 4 * k) * 0.8) return i + 1;
  }
  return 0;
}
function bubbles(x, y, G, seed, k) {
  for (let i = 0; i < 9; i++) {
    const bx = rnd(i, seed) * G.GW + Math.sin(G.step * 0.1 + i) * 2 * k, by = G.GH - ((G.step * (0.5 + rnd(i, seed + 1)) * k + rnd(i, seed + 2) * G.GH) % (G.GH * 1.1));
    const r = (1 + rnd(i, seed + 3) * 1.3) * k, d = Math.hypot(x - bx, y - by);
    if (d <= r && d > r - 1.1) return true;
  }
  return false;
}

// Scenery: each returns the colour of a cell, or null to let the sky show.
// G = { GW, GH, step, top, bottom } where top and bottom are the sky's end colours.
const SCENERY = {
  mountains: ['Mountains', (G) => {
    const far = mix(mix(G.bottom, C('#6a4fb0'), 0.6), BLACK, 0.1), near = mix(far, C('#1a0f3a'), 0.6), snow = C('#f4f0ff');
    return (x, y) => {
      const a = G.GH * 0.72 - (ridge(x, 11, 16) * 0.75 + ridge(x, 12, 5) * 0.25) * G.GH * 0.42;
      const b = G.GH * 0.92 - (ridge(x, 21, 11) * 0.7 + ridge(x, 22, 4) * 0.3) * G.GH * 0.3;
      if (y >= b) return rnd(x, y) > 0.9 ? mix(near, BLACK, 0.25) : near;
      if (y >= a) return y - a < 2 + rnd(x, 3) * 3 && a < G.GH * 0.5 ? snow : rnd(x, y) > 0.9 ? mix(far, BLACK, 0.15) : far;
      return null;
    };
  }],
  hills: ['Rolling hills', (G) => {
    const g1 = C('#57c46a'), g2 = C('#2f9a52'), g3 = C('#1f6f3f'), flowers = [C('#ffd23f'), C('#ff8fc7'), WHITE];
    return (x, y) => {
      const a = G.GH * 0.78 - ridge(x, 31, 38, true) * G.GH * 0.2, b = G.GH * 0.9 - ridge(x + 17, 32, 30, true) * G.GH * 0.16;
      if (y >= b) return rnd(x, y) > 0.965 ? flowers[(x + y) % 3] : y - b < 1 ? g2 : g3;
      if (y >= a) return y - a < 1 ? g1 : rnd(x, y) > 0.93 ? g1 : g2;
      return null;
    };
  }],
  forest: ['Pine forest', (G) => {
    const far = mix(C('#2f7a5a'), G.bottom, 0.35), leaf = C('#14532d'), lit = C('#22804a'), trunk = C('#5a3a22'), soil = C('#0e3a22');
    const g0 = Math.round(G.GH * 0.9);
    return (x, y) => {
      if (y >= g0) return rnd(x, y) > 0.9 ? lit : soil;
      const n = trees(x, y, g0, 13, 41, G.GH * 0.22, G.GH * 0.5);
      if (n) return n === 2 ? trunk : rnd(x, y) > 0.8 ? lit : leaf;
      return trees(x, y, g0, 9, 51, G.GH * 0.12, G.GH * 0.3) ? far : null;
    };
  }],
  city: ['City skyline', (G) => {
    const far = mix(G.bottom, C('#2a2a6a'), 0.6), near = C('#141433'), lit = C('#ffd86a'), lit2 = C('#7fe0ff');
    return (x, y) => {
      const k = Math.floor(x / 9), top = G.GH * (0.92 - 0.14 - rnd(k, 61) * 0.36), lx = x - k * 9, ly = Math.floor(y - top);
      if (y >= top && lx < 8) {
        if (lx % 2 === 1 && ly % 3 === 1 && ly > 0 && y < G.GH - 3) {
          const r = rnd(k * 97 + lx, ly);
          if (r > 0.45) return r > 0.93 && (G.step >> 3) % 2 ? near : r > 0.8 ? lit2 : lit;
        }
        return near;
      }
      const k2 = Math.floor((x + 4) / 7);
      return y >= G.GH * (0.9 - 0.25 - rnd(k2, 71) * 0.3) ? far : null;
    };
  }],
  planets: ['Planets', (G) => {
    const p1 = C('#f08a7a'), p1d = C('#b8566a'), p1c = C('#d46a6e'), p2 = C('#f2c14e'), p2d = C('#d98a2b'), ring = C('#fff1c1'), moon = C('#9ad1ff'), moond = C('#5f95d6');
    const ax = G.GW * 0.12, ay = G.GH * 0.86, ar = G.GH * 0.42, bx = G.GW * 0.86, by = G.GH * 0.2, br = G.GH * 0.14, mx = G.GW * 0.66, my = G.GH * 0.88, mr = G.GH * 0.07;
    const craters = [[-0.1, -0.55, 0.14], [0.35, -0.3, 0.1], [0.1, -0.15, 0.18], [0.55, -0.6, 0.08], [0.6, 0, 0.12]];
    return (x, y) => {
      const dx = x - bx, dy = y - by;
      if (Math.abs(dy + dx * 0.3) < 1 && Math.abs(dx) < br * 1.9 && !(inDisc(x, y, bx, by, br) && dy + dx * 0.3 < 0 && dy < 0)) return ring;
      if (inDisc(x, y, bx, by, br)) return Math.floor(dy + br) % 4 === 0 || dx + dy > br * 0.6 ? p2d : p2;
      if (inDisc(x, y, mx, my, mr)) return x - mx + (y - my) > mr * 0.4 ? moond : moon;
      if (inDisc(x, y, ax, ay, ar)) {
        for (const [cx, cy, cr] of craters) if (inDisc(x, y, ax + cx * ar, ay + cy * ar, cr * ar)) return inDisc(x, y, ax + cx * ar + 1, ay + cy * ar + 1, cr * ar - 1) ? p1c : p1d;
        return x - ax + (y - ay) > ar * 0.25 ? p1d : p1;
      }
      return null;
    };
  }],
  sunset: ['Sun and grid', (G) => {
    const floor = C('#160a33'), line = C('#ff4fd8'), line2 = C('#7a2ad8'), hz = Math.round(G.GH * 0.62), cx = G.GW / 2, r = G.GH * 0.33;
    const sun = [C('#fff27a'), C('#ffd23f'), C('#ff9f43'), C('#ff5d8f'), C('#d63af9')];
    const depth = (d) => Math.floor(60 / (d + 1.5) + G.step * 0.25);
    return (x, y) => {
      if (y >= hz) {
        const d = y - hz;
        if (d === 0 || depth(d) !== depth(d + 1)) return line;
        const k = (px) => Math.floor(((px - cx) / (d + 2)) * 5);
        return k(x) !== k(x + 1) ? (d < 3 ? line2 : line) : floor;
      }
      if (!inDisc(x, y, cx, hz, r)) return null;
      const t = (y - (hz - r)) / r;
      if (t > 0.45 && Math.floor(hz - y) % 5 < 1 + (t > 0.75 ? 1 : 0)) return null;
      return sun[Math.min(4, Math.floor(t * 5))];
    };
  }],
  clouds: ['Cloud banks', (G) => {
    const top = C('#ffffff'), body = mix(WHITE, G.bottom, 0.25), shade = mix(mix(WHITE, G.top, 0.45), C('#ff8fc7'), 0.25);
    const puffs = [];
    for (let k = 0; k * 9 < G.GW + 18; k++) {
      const edge = Math.abs(k * 9 - G.GW / 2) / (G.GW / 2);   // taller towards the corners
      puffs.push([k * 9 + rnd(k, 81) * 5 - 6, G.GH + 3 - edge * edge * G.GH * 0.22, 6 + rnd(k, 82) * 5 + edge * 5]);
      if (edge > 0.45) puffs.push([k * 9 + rnd(k, 83) * 5 - 6, -3 + edge * edge * G.GH * 0.1, 5 + rnd(k, 84) * 4 + edge * 4]);
    }
    return (x, y) => {
      let best = null;
      for (const p of puffs) if (inDisc(x, y, p[0], p[1], p[2])) { const v = (y - p[1]) / p[2]; if (best === null || v < best) best = v; }
      return best === null ? null : best < -0.72 ? top : best < -0.1 ? body : shade;
    };
  }],
  ocean: ['Ocean', (G) => {
    const deep = C('#0f4fa8'), mid = C('#1f78d6'), glint = C('#8fd8ff'), sunA = C('#fff27a'), sunB = C('#ffb347'), hz = Math.round(G.GH * 0.68), cx = G.GW / 2, r = G.GH * 0.2;
    return (x, y) => {
      if (y < hz) return inDisc(x, y, cx, hz, r) ? (y < hz - r * 0.5 ? sunA : sunB) : null;
      const d = y - hz, shift = (G.step >> 1) + d * 3;
      if (d % 2 === 1 && Math.abs(x - cx) < r * (1 - d / (G.GH - hz)) + ((x + shift) % 3) && (x + shift) % 4 < 3) return sunA;
      if ((x + shift) % (9 + (d % 3) * 2) < 3 && d % 2 === 0) return glint;
      return d < 3 ? mid : deep;
    };
  }],
  desert: ['Desert dunes', (G) => {
    const a = C('#f2b866'), b = C('#d98a3d'), c = C('#a85a2a'), cactus = C('#2f8f4e'), cactusD = C('#1c6a38');
    return (x, y) => {
      const d1 = G.GH * 0.8 - ridge(x, 91, 44, true) * G.GH * 0.16, d2 = G.GH * 0.93 - ridge(x + 9, 92, 30, true) * G.GH * 0.14;
      const k = Math.floor(x / 37), cx = k * 37 + 8 + Math.floor(rnd(k, 93) * 20), h = 9 + Math.floor(rnd(k, 94) * 7), base = Math.round(G.GH * 0.93 - ridge(cx + 9, 92, 30, true) * G.GH * 0.14) + 1;
      const dx = x - cx, up = base - y;
      if (up >= 0 && up < h && (Math.abs(dx) <= 1 || (up === Math.floor(h * 0.45) && Math.abs(dx) <= 4) || (Math.abs(dx) === 4 && up > h * 0.45 && up < h * 0.8))) return dx > 0 ? cactusD : cactus;
      if (y >= d2) return y - d2 < 1 ? a : rnd(x, y) > 0.94 ? c : b;
      if (y >= d1) return y - d1 < 1 ? WHITE.map((v, i) => Math.round((v + a[i]) / 2)) : a;
      return null;
    };
  }],
  stage: ['Spotlights', (G) => {
    const floorA = C('#2a1466'), floorB = C('#3d1f8c'), hz = Math.round(G.GH * 0.8);
    const beam = mix(G.top, WHITE, 0.22);
    return (x, y) => {
      if (y >= hz) { const d = y - hz + 1; return (Math.floor(((x - G.GW / 2) / d) * 3) + Math.floor(40 / d)) % 2 ? floorA : floorB; }
      for (const [sx, lean] of [[0.2, 0.35], [0.5, 0], [0.8, -0.35]]) {
        const sway = Math.sin(G.step / 9 + sx * 9) * 0.12, mid = sx * G.GW + (lean + sway) * y;
        if (Math.abs(x - mid) < 2 + y * 0.16 && (x + y) % 2 === 0) return beam;
      }
      return null;
    };
  }],
  pyramids: ['Pyramids', (G) => {
    const sand = C('#e8b060'), sandD = C('#b87a3a'), lit = C('#ffd98a'), dark = C('#9a5a2a'), base = Math.round(G.GH * 0.84);
    const P = [[0.3, 0.46], [0.66, 0.32], [0.88, 0.2], [0.06, 0.22]];
    return (x, y) => {
      if (y >= base) return rnd(x, y) > 0.93 ? sandD : sand;
      for (const [px, ph] of P) {
        const h = ph * G.GH, up = base - y, dx = x - px * G.GW;
        if (up < h && Math.abs(dx) <= (h - up) * 1.1) return dx < 0 ? (Math.floor(up) % 4 === 0 ? sand : lit) : dark;
      }
      return null;
    };
  }],
  volcano: ['Volcano', (G) => {
    const rock = C('#2a1a2a'), rockL = C('#4a2a3a'), lava = C('#ff5a1a'), hot = C('#ffd23f'), smoke = mix(G.top, C('#9a8aa0'), 0.6), cx = G.GW * 0.5, h = G.GH * 0.58;
    return (x, y) => {
      const up = G.GH - y, dx = Math.abs(x - cx), half = 5 + (h - up) * 1.3 + rnd(Math.floor(up / 3), 5) * 3;
      if (up <= h && dx <= half) {
        if (up > h - 3 && dx < 5) return hot;
        if (Math.abs(x - cx - Math.sin(up / 5) * 4) < 1.6 && up > h * 0.25) return (Math.floor(up) + G.step) % 6 < 3 ? lava : hot;
        return x < cx - half * 0.3 ? rockL : rock;
      }
      for (let k = 0; k < 4; k++) {
        const a = (G.step * 0.3 + k * 7) % 28, py = G.GH - h - 3 - a;
        if (inDisc(x, y, cx + Math.sin(a / 6 + k) * 5, py, 2 + a / 6)) return smoke;
      }
      return null;
    };
  }],
  castle: ['Castle', (G) => {
    const wall = mix(C('#4a4280'), G.bottom, 0.15), dark = C('#221c44'), lit = C('#ffd86a'), flag = C('#ff4d6d'), hill = C('#16122c');
    const k = G.GH / 90, base = Math.round(G.GH * 0.88), cx = Math.round(G.GW * 0.5);
    const T = [[0, 6, 54], [-12, 5, 40], [13, 5, 38], [-24, 4, 28], [25, 4, 26]];
    return (x, y) => {
      if (y >= base - ridge(x, 111, 40, true) * 5 * k) return hill;
      const up = base - y;
      for (const [ox, hw, th] of T) {
        const dx = x - (cx + ox * k), w = hw * k, h = th * k;
        if (ox === 0 && up >= h && up < h + 9 * k) { if (Math.abs(dx) < 1) return dark; if (dx >= 1 && dx < 6 * k && up >= h + 5 * k + Math.round(Math.sin(G.step * 0.25 + dx * 0.6))) return flag; }
        if (Math.abs(dx) > w) continue;
        if (up < h) return Math.abs(dx) < 1.2 && up > h * 0.6 && up < h * 0.6 + 3 * k ? lit : dx > w * 0.3 ? dark : wall;
        if (up < h + 2 * k && Math.floor((dx + w) / Math.max(1, k)) % 2 === 0) return wall;
      }
      if (Math.abs(x - cx) < 26 * k && up < 15 * k) return up > 13 * k && Math.floor(x / Math.max(1, k)) % 2 ? null : Math.abs(x - cx) < 3 * k && up < 8 * k ? dark : wall;
      return null;
    };
  }],
  moonrise: ['Moonrise', (G) => {
    const moon = C('#fff6d8'), moonD = C('#e0cfa0'), land = C('#0e0a24'), land2 = C('#1c1440'), cx = G.GW * 0.5, cy = G.GH * 0.62, r = G.GH * 0.4;
    const craters = [[-0.4, -0.3, 0.16], [0.3, -0.5, 0.12], [0.15, 0, 0.2], [-0.2, 0.3, 0.1], [0.55, -0.1, 0.09]];
    return (x, y) => {
      if (y >= G.GH * 0.9 - ridge(x, 121, 9) * G.GH * 0.12) return land;
      if (y >= G.GH * 0.86 - ridge(x, 122, 14) * G.GH * 0.2) return land2;
      if (!inDisc(x, y, cx, cy, r)) return null;
      for (const [ax, ay, ar] of craters) if (inDisc(x, y, cx + ax * r, cy + ay * r, ar * r)) return moonD;
      return moon;
    };
  }],
  icebergs: ['Icebergs', (G) => {
    const sea = C('#1a5aa8'), seaL = C('#3a8ad8'), ice = C('#f4fbff'), iceS = C('#a8d8f4'), iceD = C('#6aa8d8'), hz = Math.round(G.GH * 0.72);
    const B = [[0.18, 0.34, 0.16], [0.52, 0.2, 0.1], [0.8, 0.42, 0.2]];
    return (x, y) => {
      for (const [px, ph, pw] of B) {
        const dx = x - px * G.GW, h = ph * G.GH, w = pw * G.GW, up = hz - y + Math.round(Math.sin(G.step * 0.06 + px * 9)), edge = w * (1 - up / h) + (rnd(Math.floor(up / 4), Math.floor(px * 50)) - 0.5) * 4;
        if (up >= 0 && up < h && Math.abs(dx) <= edge) return dx > edge * 0.35 ? iceD : dx > -edge * 0.2 ? iceS : ice;
        if (up < 0 && up > -h * 0.3 && Math.abs(dx) <= w * (1 + up / (h * 0.3)) && (x + y) % 2 === 0) return iceS;
      }
      if (y < hz) return null;
      return swell(x, y - hz, G, G.GH / 90) ? seaL : y - hz < 2 ? mix(sea, BLACK, 0.2) : sea;
    };
  }],
  mesas: ['Canyon', (G) => {
    const far = mix(C('#c0603a'), G.bottom, 0.4), near = C('#8a3a2a'), top = C('#e08a4a'), stripe = C('#6a2a22'), floor = C('#4a1c1c');
    const step = (v) => Math.floor(v * 4) / 4;
    return (x, y) => {
      if (y >= G.GH * 0.93) return floor;
      const b = G.GH * 0.9 - step(ridge(x, 131, 15, true)) * G.GH * 0.42, a = G.GH * 0.8 - step(ridge(x + 30, 132, 21, true)) * G.GH * 0.4;
      if (y >= b) return y - b < 1.5 ? top : Math.floor(y) % 7 === 0 ? stripe : near;
      if (y >= a) return Math.floor(y) % 6 === 0 ? mix(far, BLACK, 0.2) : far;
      return null;
    };
  }],
  floor: ['Checker floor', (G) => {
    const a = mix(G.bottom, WHITE, 0.55), b = mix(G.top, BLACK, 0.35), hz = Math.round(G.GH * 0.64), line = mix(G.bottom, WHITE, 0.8);
    return (x, y) => {
      if (y < hz) return null;
      const d = y - hz + 1;
      if (d === 1) return line;
      return (Math.floor(((x - G.GW / 2) / d) * 4) + Math.floor(70 / d + G.step * 0.12)) & 1 ? a : b;
    };
  }],
  towers: ['Block towers', (G) => {
    // Toy-block towers on a tiled floor: a light top, a lit left face with windows, a shadowed right
    // face, and a shadow thrown across the tiles.
    const k = G.GH / 90, floorY = G.GH * 0.8, tile = mix(G.bottom, BLACK, 0.5), tileL = mix(G.bottom, BLACK, 0.38), shade = mix(G.bottom, BLACK, 0.68);
    const T = [[0.1, 9, 46, 0], [0.25, 7, 26, 1], [0.88, 10, 54, 2], [0.72, 7, 30, 3], [0.5, 6, 12, 4], [0.38, 5, 18, 5], [0.61, 5, 20, 0]]
      .map(([px, w, h, c]) => ({ cx: Math.round(px * G.GW), w: w * k, h: h * k, base: G.GH * 0.95 - (w < 7 ? 7 * k : 0), top: mix(RAINBOW[c], WHITE, 0.4), left: RAINBOW[c], leftD: mix(RAINBOW[c], BLACK, 0.2), right: mix(RAINBOW[c], BLACK, 0.45), rightD: mix(RAINBOW[c], BLACK, 0.6), lit: mix(RAINBOW[c], WHITE, 0.75) }))
      .sort((p, q) => q.base - p.base);
    return (x, y) => {
      for (const t of T) {
        const dx = x - t.cx, ax = Math.abs(dx), low = t.base - ax * 0.5, th = t.h + Math.round(Math.sin(Math.floor(G.step / 4) * 0.4 + t.cx) * 2) * k;
        if (ax > t.w || y > low || y < t.base - th - t.w + ax * 0.5) continue;
        if (y < t.base - th - ax * 0.5) return y > t.base - th - ax * 0.5 - 1.2 * k && dx < 0 ? WHITE : t.top;
        const up = (low - y) / k, fl = Math.floor(up / 7), inF = up - fl * 7, col = Math.floor(ax / (2.6 * k));
        if (up < 1.5) return dx < 0 ? t.leftD : t.rightD;
        if (inF > 2.5 && inF < 5.5 && ax > 1.2 * k && ax < t.w - 1 * k && (ax / (2.6 * k)) % 1 > 0.35) return dx < 0 ? (rnd(fl * 7 + col, t.cx) > 0.45 ? t.lit : t.leftD) : t.rightD;
        return dx < 0 ? t.left : t.right;
      }
      if (y < floorY) return null;
      for (const t of T) { const dx = x - t.cx, sy = y - (t.base - dx * 0.5); if (dx > 0 && dx < t.w + t.h * 0.3 && sy <= 0 && sy > -t.w * 1.1) return shade; }
      const a = ((x + 2 * y) / (14 * k)) % 1, b = (((x - 2 * y) / (14 * k)) % 1 + 1) % 1;
      return y - floorY < 1.5 || a < 0.08 || b < 0.08 ? tileL : tile;
    };
  }],
  islands: ['Floating islands', (G) => {
    const grass = C('#6adf6a'), grassD = C('#2f9a52'), rock = C('#8a5a3a'), rockD = C('#5a3622'), fall = C('#bfeaff');
    const I = [[0.16, 0.7, 0.13], [0.84, 0.62, 0.15], [0.5, 0.9, 0.2], [0.3, 0.2, 0.07], [0.72, 0.16, 0.06]];
    return (x, y) => {
      for (let n = 0; n < I.length; n++) {
        const [px, py, pw] = I[n], w = pw * G.GW, cy = py * G.GH + ((G.step + n * 9) % 40 < 20 ? 0 : 1), dx = x - px * G.GW, dy = y - cy;
        if (Math.abs(dx) > w) continue;
        if (dy >= -2 && dy < 1) return dy < -1 ? grass : grassD;
        if (n === 1 && Math.abs(dx - w * 0.5) < 1 && dy >= 1 && (y + G.step) % 5 < 4) return fall;
        const depth = (w - Math.abs(dx)) * 0.9 + rnd(Math.floor(x / 2), n) * 3;
        if (dy >= 1 && dy < depth) return dx > 0 ? rockD : rock;
      }
      return null;
    };
  }],
  waves: ['Big waves', (G) => {
    const cols = [C('#8fe0ff'), C('#3aa8f0'), C('#1f78d6'), C('#0f4fa8')], foam = C('#ffffff');
    return (x, y) => {
      for (let n = 3; n >= 0; n--) {
        const period = 14 + n * 4, shift = G.step * (n % 2 ? 0.4 : -0.3) * (n + 1) * 0.5;
        const top = G.GH * (0.6 + n * 0.1) - Math.abs(Math.sin(((x + shift) / period) * Math.PI)) * (4 + n * 1.5) * (G.GH / 90);
        if (y >= top) return y - top < 1.2 ? foam : cols[n];
      }
      return null;
    };
  }],
  // ---- Mountains, grass and sunsets ----
  alps: ['Snowy peaks', (G) => {
    const far = mix(G.bottom, C('#8a96d8'), 0.55), mid = C('#4a4f8a'), midD = C('#363a70'), near = C('#1c1e44'), snow = C('#f6f9ff'), snowS = C('#b4c6ee');
    const peak = (x, seed, gap, base, amp) => base - (ridge(x, seed, gap) * 0.8 + ridge(x, seed + 1, 4) * 0.2) * amp;
    return (x, y) => {
      if (y >= peak(x, 141, 10, G.GH * 0.97, G.GH * 0.24)) return near;
      const b = peak(x, 143, 19, G.GH * 0.84, G.GH * 0.6);
      if (y >= b) {
        const shade = peak(x + 1, 143, 19, G.GH * 0.84, G.GH * 0.6) > b;
        if (b < G.GH * 0.58 && y - b < G.GH * 0.07 * (0.6 + rnd(Math.floor(x / 2), 7))) return shade ? snowS : snow;
        return shade ? midD : mid;
      }
      const a = peak(x + 40, 145, 27, G.GH * 0.72, G.GH * 0.5);
      if (y >= a) return y - a < 3 && a < G.GH * 0.42 ? snowS : far;
      return null;
    };
  }],
  ridges: ['Misty ridges', (G) => {
    const hazy = mix(G.bottom, C('#8a7ad8'), 0.55), cols = [0, 1, 2, 3, 4].map((n) => mix(hazy, C('#140f33'), n * 0.24));
    return (x, y) => {
      for (let n = 4; n >= 0; n--) {
        const top = G.GH * (0.46 + n * 0.12) - (ridge(x + n * 43, 150 + n, 34 - n * 4, true) * 0.8 + ridge(x, 156 + n, 7, true) * 0.2) * G.GH * 0.2;
        if (y >= top) return cols[n];
      }
      return null;
    };
  }],
  meadow: ['Meadow', (G) => {
    const g1 = C('#8ee06a'), g2 = C('#4fb955'), g3 = C('#2f9a52'), far = mix(C('#3f9a6a'), G.bottom, 0.35), stem = C('#2a7a3f'), heads = [C('#ffd23f'), C('#ff8fc7'), WHITE, C('#ff6b6b')];
    const ground = (x) => G.GH * 0.82 - ridge(x, 161, 52, true) * G.GH * 0.07;
    const flower = (x) => (rnd(x, 163) > 0.9 ? 3 + Math.floor(rnd(x, 164) * 5) : 0);
    return (x, y) => {
      const g = ground(x), up = g - y;
      if (y >= g) return Math.floor((y - g) / 3) % 2 ? (rnd(x, y) > 0.9 ? g1 : g2) : g3;
      const h = flower(x);
      if (h && up <= h) return up > h - 1.5 ? heads[x % 4] : stem;
      for (const d of [-1, 1]) { const hn = flower(x + d), un = ground(x + d) - y; if (hn && un <= hn && un > hn - 1.5 && un > hn - 0.6) return heads[(x + d) % 4]; }
      if (up <= 1 + rnd(x, 162) * 3.5) return rnd(x, 166) > 0.5 ? g1 : g2;
      return y >= G.GH * 0.74 - ridge(x + 50, 165, 46, true) * G.GH * 0.16 ? far : null;
    };
  }],
  lawn: ['Striped lawn', (G) => {
    const a = C('#7fdc72'), a2 = C('#62c462'), b = C('#45b45a'), b2 = C('#339a4c'), hedge = C('#1f7a40'), hedgeL = C('#2f9a52'), hz = Math.round(G.GH * 0.66), k = G.GH / 90;
    return (x, y) => {
      if (y >= hz) {
        // Mown stripes run to the horizon; cross bands roll towards you, so the lawn seems to pass underneath.
        const d = y - hz + 1.5, stripe = Math.floor(((x - G.GW / 2) / d) * 2.4) & 1, band = Math.floor(90 / d + G.step * 0.22) & 1;
        return stripe ? (band ? a : a2) : band ? b : b2;
      }
      const top = hz - (4 + ridge(x, 171, 6, true) * 4) * k;
      return y >= top ? (y - top < 1.5 || rnd(x, y) > 0.9 ? hedgeL : hedge) : null;
    };
  }],
  lake: ['Mountain lake', (G) => {
    // Two ranges, the far one pale; each peak has a lit face and a shadow face; pines on the shore;
    // the whole thing mirrored in the water, with reeds close to us.
    const k = G.GH / 90, hz = Math.round(G.GH * 0.62);
    const far = C('#8f8ad0'), farS = C('#dcdcf6'), rockL = C('#6a70b4'), rock = C('#454a8a'), rockD = C('#2c2f5e'), snow = C('#ffffff'), snowD = C('#b4c0ee'), pineC = C('#1a4a3a'), pineD = C('#102e28'), shore = C('#2f6a4a');
    const water = C('#2a6ac8'), waterL = C('#4a8ae0'), refl = C('#1f3f86'), reflF = C('#3558a8'), glint = C('#bfe4ff'), reed = C('#0f2a24');
    const m = (x) => hz - 2 - (ridge(x, 181, 24 * k) * 0.8 + ridge(x, 182, 7 * k) * 0.2) * G.GH * 0.42, f = (x) => hz - 6 * k - ridge(x, 183, 34 * k) * G.GH * 0.3;
    const lit = (x) => { const i = Math.floor(x / (24 * k)); return rnd(i + 1, 181) > rnd(i, 181); };
    const treed = (x) => x < G.GW * 0.36 || x > G.GW * 0.7;
    return (x, y) => {
      if (y > G.GH - (2 + rnd(Math.floor(x / 2), 186) * 7) * k && (x < G.GW * 0.2 || x > G.GW * 0.84)) return reed;
      if (y < hz) {
        if (treed(x)) { const hit = trees(x, y, hz - 1, Math.round(5 * k), 185, 7 * k, 13 * k); if (hit) return hit === 2 || Math.floor(x / k) % 3 === 0 ? pineD : pineC; }
        if (y >= hz - 2) return shore;
        const t = m(x);
        if (y >= t) {
          const d = (y - t) / k, high = t < hz - G.GH * 0.2;
          if (high && d < 4 + (Math.floor(x / (2 * k)) % 2) * 1.5) return lit(x) ? snow : snowD;
          return y > hz - 7 * k ? rockD : lit(x) ? (d < 14 ? rockL : rock) : d < 10 ? rock : rockD;
        }
        const tf = f(x);
        return y >= tf ? (y - tf < 3 * k ? farS : far) : null;
      }
      const d = y - hz, sx = x + (Math.floor(d / k) % 2 ? 1 : -1) * ((G.step >> 3) % 2) * k;
      if (d < 1.2 * k) return glint;
      if (Math.floor(d / k) % 4 === 2 && (Math.floor(x / k) + (G.step >> 2) + Math.floor(d / k) * 5) % 19 < 5) return glint;
      if (treed(sx) && d < 9 * k && trees(sx, hz - 1 - d * 1.3, hz - 1, Math.round(5 * k), 185, 7 * k, 13 * k)) return refl;
      const my = hz - d * 1.5;
      return my >= m(sx) ? refl : my >= f(sx) ? reflF : d > 22 * k ? water : waterL;
    };
  }],
  sundown: ['Big sunset', (G) => {
    const sun = [C('#fff7a8'), C('#ffd23f'), C('#ff9f43'), C('#ff6a4d'), C('#e0407a')], glow = mix(G.bottom, C('#ffd23f'), 0.5), h1 = C('#3a1a4a'), h2 = C('#1a0c2a');
    const cx = G.GW / 2, cy = G.GH * 0.8, r = G.GH * 0.44;
    return (x, y) => {
      if (y >= G.GH * 0.93 - ridge(x + 20, 192, 26, true) * G.GH * 0.1) return h2;
      if (y >= G.GH * 0.84 - ridge(x, 191, 38, true) * G.GH * 0.12) return h1;
      if (inDisc(x, y, cx, cy, r)) return sun[Math.min(4, Math.floor(((y - (cy - r)) / (r * 1.05)) * 5))];
      return inDisc(x, y, cx, cy, r + 5) && (x + y) % 2 === 0 ? glow : null;
    };
  }],
  savanna: ['Savanna', (G) => {
    const sunA = C('#fff27a'), sunB = C('#ffb347'), dark = C('#1c0f1a'), grass = C('#3a2420'), k = G.GH / 90, base = Math.round(G.GH * 0.86);
    const sx = G.GW * 0.32, sy = G.GH * 0.66, sr = G.GH * 0.24;
    const acacia = (x, y, cx, h) => {
      const up = base - y, dx = x - cx - up * 0.12;
      if (up < 0 || up > h * 1.1) return false;
      if (up < h * 0.62) return Math.abs(dx) < 1.4 * k;
      if (up < h * 0.86 && Math.abs(Math.abs(dx) - (up - h * 0.6) * 1.1) < 1.2 * k) return true;
      return ((dx) / (h * 0.8)) ** 2 + ((up - h * 0.94) / (h * 0.15)) ** 2 <= 1;
    };
    return (x, y) => {
      if (y >= base) return rnd(x, y) > 0.9 ? grass : dark;
      if (base - y <= rnd(x, 195) * 3 * k) return dark;
      if (acacia(x, y, G.GW * 0.72, 44 * k) || acacia(x, y, G.GW * 0.14, 24 * k) || acacia(x, y, G.GW * 0.93, 18 * k)) return dark;
      return inDisc(x, y, sx, sy, sr) ? (y < sy - sr * 0.3 ? sunA : sunB) : null;
    };
  }],
  palms: ['Palm sunset', (G) => {
    const sun = [C('#fff7a8'), C('#ffd23f'), C('#ff9f43'), C('#ff5d8f')], sea = C('#3a1f7a'), seaL = C('#ff9f43'), dark = C('#160a26'), k = G.GH / 90;
    const hz = Math.round(G.GH * 0.74), cx = G.GW / 2, r = G.GH * 0.26;
    return (x, y) => {
      if (y >= G.GH * 0.95 - ridge(x, 197, 30, true) * 4 * k) return dark;
      if (palm(x, y, G.GW * 0.14, G.GH * 0.96, 52 * k, 0.5, k) || palm(x, y, G.GW * 0.88, G.GH * 0.96, 40 * k, -0.45, k) || palm(x, y, G.GW * 0.03, G.GH * 0.96, 30 * k, 0.3, k)) return dark;
      if (y >= hz) { const d = y - hz; return d % 2 === 0 && Math.abs(x - cx) < r * 0.8 - d * 0.6 + ((x + (G.step >> 1)) % 3) ? seaL : sea; }
      return inDisc(x, y, cx, hz, r) ? sun[Math.min(3, Math.floor(((y - (hz - r)) / r) * 4))] : null;
    };
  }],

  // ---- Space ----
  ringed: ['Ringed giant', (G) => {
    const bands = ['#f6d08a', '#e8a85a', '#f2c14e', '#d98a3d', '#f6d08a', '#c87a4a'].map(C), ringA = C('#fff1c1'), ringB = C('#c8a878'), moon = C('#b8c8ee'), moonD = C('#7a8ac0');
    const cx = G.GW * 0.7, cy = G.GH * 0.68, r = G.GH * 0.46, ca = Math.cos(-0.32), sa = Math.sin(-0.32), mx = G.GW * 0.14, my = G.GH * 0.24, mr = G.GH * 0.07;
    return (x, y) => {
      const dx = x - cx, dy = y - cy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, q = (u / (r * 1.95)) ** 2 + (v / (r * 0.42)) ** 2;
      const onRing = (q > 0.5 && q < 0.72) || (q > 0.78 && q < 1), inside = inDisc(x, y, cx, cy, r);
      if (onRing && (v > 0 || !inside)) return q > 0.78 ? ringB : ringA;
      if (inside) { const c = bands[Math.abs(Math.floor((v + r) / (r / 4.5))) % 6]; return dx + dy > r * 0.55 ? mix(c, BLACK, 0.4) : c; }
      if (inDisc(x, y, mx, my, mr)) return x - mx + (y - my) > mr * 0.4 ? moonD : moon;
      return null;
    };
  }],
  alien: ['Alien world', (G) => {
    const ground = C('#2a7a8a'), groundD = C('#1a4a66'), pit = C('#123050'), spire = C('#5a2a8a'), spireL = C('#9a5ad8'), glow = C('#7dffb0'), m1 = C('#ffc9e8'), m1d = C('#d88ac0'), m2 = C('#9affd8');
    const k = G.GH / 90, base = Math.round(G.GH * 0.8);
    const SP = [[0.1, 46, 5], [0.22, 24, 4], [0.8, 58, 6], [0.92, 30, 4], [0.66, 18, 3]];
    return (x, y) => {
      if (y >= base) {
        const gx = Math.floor(x / (14 * k)), gy = Math.floor((y - base) / (5 * k));
        const px = (gx + 0.3 + rnd(gx, gy + 300) * 0.4) * 14 * k, py = base + (gy + 0.5) * 5 * k;
        if (((x - px) / (4 * k)) ** 2 + ((y - py) / (1.4 * k)) ** 2 <= 1) return pit;
        return y - base < 1.5 ? ground : rnd(x, y) > 0.92 ? ground : groundD;
      }
      const up = base - y;
      for (const [px, h, w] of SP) {
        const dx = x - px * G.GW + Math.sin(up / (7 * k) + px * 9) * 2 * k, hh = h * k;
        if (up >= hh) { if (inDisc(x + Math.sin(hh / (7 * k) + px * 9) * 2 * k, y, px * G.GW, base - hh - 2 * k, 1.8 * k)) return (G.step + Math.floor(px * 40)) % 12 < 8 ? glow : spireL; continue; }
        if (Math.abs(dx) <= w * k * (1 - up / hh) + 0.8) return dx < 0 ? spireL : spire;
      }
      if (inDisc(x, y, G.GW * 0.72, G.GH * 0.26, G.GH * 0.17)) return Math.floor(y / (3 * k)) % 3 === 0 || x - G.GW * 0.72 + (y - G.GH * 0.26) > G.GH * 0.1 ? m1d : m1;
      return inDisc(x, y, G.GW * 0.45, G.GH * 0.14, G.GH * 0.05) ? m2 : null;
    };
  }],
  blackhole: ['Black hole', (G) => {
    const hole = C('#05030a'), hot = [C('#fff7c8'), C('#ffd23f'), C('#ff8a2a'), C('#e0407a'), C('#7a2ad8')], cx = G.GW / 2, cy = G.GH * 0.5, r0 = G.GH * 0.17;
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), ey = dy * 3.4, rr = Math.hypot(dx, ey);
      const inDisk = rr > r0 * 1.35 && rr < r0 * 4.6;
      if (inDisk && (dy > 0 || r > r0)) {
        const t = (rr - r0 * 1.35) / (r0 * 3.25), swirl = Math.sin(Math.atan2(ey, dx) * 3 + rr * 0.22 - G.step * 0.3);
        if (t > 0.8 && (x + y) % 2) return null;
        const c = hot[Math.min(4, Math.floor(t * 5))];
        return swirl > -0.25 ? c : mix(c, BLACK, 0.4);
      }
      if (r <= r0) return hole;
      if (r <= r0 + 1.6) return hot[0];
      return null;
    };
  }],
  galaxy: ['Spiral galaxy', (G) => {
    const core = C('#fff7c8'), cols = [C('#ffd9a8'), C('#ff9fd8'), C('#9a8aff'), C('#5a6ae0')], cx = G.GW / 2, cy = G.GH * 0.5, R = G.GH * 0.78;
    return (x, y) => {
      const dx = x - cx, dy = (y - cy) * 1.9 + dx * 0.25, r = Math.hypot(dx, dy);
      if (r > R) return null;
      if (r < R * 0.1) return core;
      const arm = Math.sin(2 * Math.atan2(dy, dx) - Math.log(r + 1) * 4.2 + G.step * 0.07), t = r / R;
      if (arm + (rnd(x, y) - 0.5) * 0.9 > 0.1 + t * 0.6) return rnd(x, y + 9) > 0.93 ? WHITE : cols[Math.min(3, Math.floor(t * 4.4))];
      return r < R * 0.2 && rnd(x, y) > 0.4 ? cols[0] : null;
    };
  }],
  battle: ['Space battle', (G) => {
    const k = Math.max(1, Math.round(G.GH / 50)), A = C('#6ad8ff'), Ad = C('#2a6aa8'), B = C('#ff5a6a'), Bd = C('#8a1f3a'), win = C('#fff7c8'), flame = [C('#ffd23f'), C('#ff8a2a')], boom = [C('#fff7c8'), C('#ffd23f'), C('#ff8a2a'), C('#e0407a')];
    const BIG = ['..##.........', '.####........', '########.....', '###########..', '#############', '###########..', '########.....', '.####........', '..##.........'];
    const SMALL = ['##....', '.###..', '######', '.###..', '##....'];
    // x, y as fractions, sprite, side (1 flies right), which lasers it fires
    const ships = [[0.13, 0.3, BIG, 1], [0.08, 0.68, SMALL, 1], [0.24, 0.84, SMALL, 1], [0.87, 0.62, BIG, -1], [0.9, 0.2, SMALL, -1], [0.76, 0.9, SMALL, -1]];
    const booms = [[0.55, 0.28, 0], [0.42, 0.72, 9], [0.63, 0.86, 17]];
    return (x, y) => {
      for (let n = 0; n < ships.length; n++) {
        const [fx, fy, spr, side] = ships[n], w = spr[0].length, h = spr.length;
        const ox = Math.round(fx * G.GW - (w * k) / 2), oy = Math.round(fy * G.GH - (h * k) / 2) + ((G.step + n * 5) % 16 < 8 ? 0 : k);
        const lx = Math.floor((x - ox) / k), ly = Math.floor((y - oy) / k), col = side > 0 ? lx : w - 1 - lx;
        if (ly >= 0 && ly < h && col >= 0 && col < w && spr[ly][col] === '#') return ly === (h >> 1) && col === w - 4 ? win : ly > (h >> 1) ? (side > 0 ? Ad : Bd) : side > 0 ? A : B;
        // Engine flame behind, laser ahead.
        if (ly === (h >> 1) && col < 0 && col >= -2 && (G.step + n) % 2 === 0) return flame[-col - 1];
        const shot = (G.step + n * 7) % 18;
        if (shot < 6 && Math.abs(y - (oy + (h >> 1) * k)) < Math.max(1, k * 0.6)) {
          const ahead = side > 0 ? x - (ox + w * k) : ox - x;
          if (ahead > shot * G.GW * 0.09 && ahead < shot * G.GW * 0.09 + G.GW * 0.12) return side > 0 ? A : B;
        }
      }
      for (const [bx, by, off] of booms) {
        const t = (G.step + off) % 26;
        if (t > 9) continue;
        const d = Math.hypot(x - bx * G.GW, y - by * G.GH), r = (1.5 + t * 0.9) * k;
        if (d <= r && d > r - 2.2 * k - (t < 3 ? 9 : 0) && (t < 6 || (x + y) % 2)) return boom[Math.min(3, Math.floor(t / 2.5))];
      }
      return null;
    };
  }],
  asteroids: ['Asteroid field', (G) => {
    const lit = C('#b8a898'), mid = C('#8a7868'), dark = C('#4a3e3a'), k = G.GH / 90;
    const R = Array.from({ length: 11 }, (_, n) => ({ px: rnd(n, 401), py: 0.08 + rnd(n, 402) * 0.84, r: (3 + rnd(n, 403) * (n % 4 === 0 ? 11 : 5)) * k, v: 0.04 + rnd(n, 404) * 0.12, n }));
    return (x, y) => {
      for (const a of R) {
        const span = G.GW + 40 * k, cx = ((a.px * span + G.step * a.v * k) % span) - 20 * k, cy = a.py * G.GH, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
        if (d > a.r * 1.2) continue;
        const edge = a.r * (0.78 + 0.22 * rnd(Math.floor((Math.atan2(dy, dx) + Math.PI) * 2.2), a.n + 410));
        if (d > edge) continue;
        if (inDisc(x, y, cx - a.r * 0.25, cy + a.r * 0.1, a.r * 0.22)) return dark;
        return dx + dy > a.r * 0.35 ? dark : dx + dy < -a.r * 0.5 ? lit : mid;
      }
      return null;
    };
  }],
  earthrise: ['Earthrise', (G) => {
    // The Earth over the Moon: bands of sea, land and cloud that turn slowly, a soft edge of dusk
    // before the night side; craters with a shadowed wall and a lit rim; a small lander with a light.
    const k = G.GH / 90, cx = G.GW * 0.66, cy = G.GH * 0.36, r = G.GH * 0.25;
    const dustL = C('#d4d4e0'), dust = C('#a4a4b4'), dustD = C('#6a6a7e'), dustDD = C('#3e3e52'), farD = C('#7e7e92');
    const sea = C('#2a6ad8'), seaD = C('#1c4aa8'), land = C('#3fae56'), landD = C('#2a7a4a'), cloud = C('#f4fbff'), dusk = C('#16306e'), night = C('#0a1434'), air = C('#8fd0ff');
    const gold = C('#e0a92e'), goldL = C('#ffe27a'), goldD = C('#9a6a14'), red = C('#ff5a6a'), lx = Math.round(G.GW * 0.24);
    const g = (x) => G.GH * 0.8 - ridge(x, 201, 34 * k, true) * G.GH * 0.08, back = (x) => G.GH * 0.77 - ridge(x, 202, 22 * k, true) * G.GH * 0.09;
    const CR = [[0.1, 0.9, 9], [0.42, 0.88, 12], [0.58, 0.95, 6], [0.8, 0.9, 10], [0.93, 0.96, 5]].map(([a, b, w]) => [a * G.GW, b * G.GH, w * k]);
    return (x, y) => {
      const gl = g(lx), u = (x - lx) / k, up = (gl - y) / k;
      if (up >= 0 && up < 13 && Math.abs(u) < 7) {   // the lander
        if (up < 3 && (Math.abs(Math.abs(u) - 4 - (3 - up) * 0.6) < 0.7)) return dustDD;
        if (up >= 3 && up < 8 && Math.abs(u) < 4) return up > 7 ? goldL : u > 1.5 ? goldD : gold;
        if (up >= 8 && up < 12 && Math.abs(u + 1) < 0.6) return dustL;
        if (up >= 11 && up < 13 && Math.abs(u + 1) < 1.1) return (G.step >> 3) % 2 ? red : dustDD;
      }
      const gy = g(x);
      if (y >= gy) {
        for (const [px, py, w] of CR) { const q = ((x - px) / w) ** 2 + ((y - py) / (w * 0.3)) ** 2; if (q <= 1) return (x - px) / w + (y - py) / (w * 0.3) < -0.25 ? dustDD : q > 0.6 ? dustL : dustD; if (q <= 1.5 && (x - px) + (y - py) * 3 > 0) return dustL; }
        if (y - gy < 1.5) return dustL;
        const shadow = x > lx && x < lx + 16 * k && y - gl > 0 && y - gl < 2.5 * k;
        return shadow ? dustDD : y - gy > 9 * k && Math.floor((x + y * 2) / (9 * k)) % 4 === 0 ? dustD : dust;
      }
      if (y >= back(x)) return y - back(x) < 1.5 ? dust : farD;
      const dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      if (rr > r) return null;
      const side = dx * 0.9 + dy * 0.5;
      if (side > r * 0.5) return night;
      if (side > r * 0.36) return dusk;
      if (rr > r - 1.2 * k) return air;
      if (Math.abs(dy) > r * 0.86) return cloud;
      const turn = G.step * 0.12 * k, n = ridge(x + turn + ridge(y, 204, 7 * k, true) * 10 * k, 203, 9 * k, true) + ridge(y + (x + turn) * 0.3, 205, 8 * k, true);
      const c = ridge(x + turn * 1.6 + y * 0.8, 206, 11 * k, true) + ridge(y * 2.2, 207, 5 * k, true);
      if (c > 1.42) return cloud;
      return n > 1.12 ? (n > 1.3 ? landD : land) : side > r * 0.1 ? seaD : sea;
    };
  }],
  nebula: ['Nebula', (G) => {
    const a = C('#ff6ad8'), b = C('#9a5aff'), c = C('#3ad8d8'), d = C('#ffd9f4');
    return (x, y) => {
      const sx = x + G.step * 0.04, n = ridge(sx + ridge(y, 211, 13, true) * 22, 212, 24, true) * 0.6 + ridge(y + ridge(sx, 213, 15, true) * 18, 214, 19, true) * 0.4;
      const t = n + (BAYER[y & 3][x & 3] / 16 - 0.5) * 0.14, hue = ridge(sx * 0.7 + y, 215, 40, true);
      if (t < 0.56) return null;
      if (t > 0.8) return d;
      return t > 0.68 ? (hue > 0.5 ? a : c) : hue > 0.5 ? b : mix(b, c, 0.5);
    };
  }],
  twinsuns: ['Twin suns', (G) => {
    const s1 = C('#ffb347'), s1b = C('#ff7a3a'), s2 = C('#f4fbff'), s2b = C('#a8d8ff'), d1 = C('#c8506a'), d2 = C('#8a2a5a'), d3 = C('#4a1440'), rock = C('#2a0c2a'), k = G.GH / 90;
    return (x, y) => {
      const c = G.GH * 0.94 - ridge(x + 9, 223, 28, true) * G.GH * 0.12, b = G.GH * 0.84 - ridge(x, 222, 40, true) * G.GH * 0.14;
      if (y >= c) return y - c < 1 ? d1 : d3;
      const up = c - y, kx = Math.floor(x / (46 * k)), rx = kx * 46 * k + 12 * k + rnd(kx, 224) * 20 * k, rh = (12 + rnd(kx, 225) * 22) * k;
      if (up < rh && Math.abs(x - rx) <= (2.5 * k) * (1.2 - up / rh) + (up > rh * 0.7 && up < rh * 0.9 ? 2 * k : 0)) return rock;
      if (y >= b) return y - b < 1 ? mix(d1, WHITE, 0.3) : rnd(x, y) > 0.94 ? d1 : d2;
      if (inDisc(x, y, G.GW * 0.56, G.GH * 0.4, G.GH * 0.09)) return y > G.GH * 0.42 ? s2b : s2;
      return inDisc(x, y, G.GW * 0.34, G.GH * 0.6, G.GH * 0.22) ? (y > G.GH * 0.62 ? s1b : s1) : null;
    };
  }],
  wormhole: ['Wormhole', (G) => {
    const cols = [C('#7dffb0'), C('#3ad8ff'), C('#9a5aff'), C('#ff6ad8')], cx = G.GW / 2, cy = G.GH / 2, dark = C('#05030a');
    return (x, y) => {
      const dx = x - cx, dy = (y - cy) * 1.25, r = Math.hypot(dx, dy);
      if (r < G.GH * 0.06) return dark;
      const ring = Math.log(r) * 5 - G.step * 0.16, f = ring - Math.floor(ring), seg = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 16 + Math.floor(ring) * 0.5);
      if (f < 0.34) return cols[((Math.floor(ring) % 4) + 4) % 4];
      return f < 0.5 && seg % 2 === 0 ? mix(cols[((Math.floor(ring) % 4) + 4) % 4], BLACK, 0.5) : null;
    };
  }],
  comet: ['Comet', (G) => {
    const head = C('#f4fbff'), tail = [C('#a8e8ff'), C('#5ab8ff'), C('#5a6ae0')], hx = G.GW * 0.72, hy = G.GH * 0.3, k = G.GH / 90;
    return (x, y) => {
      if (inDisc(x, y, hx, hy, 4.5 * k)) return head;
      // The tail streams down and to the left.
      const dx = hx - x, dy = y - hy, along = dx * 0.88 + dy * 0.47, across = -dx * 0.47 + dy * 0.88, len = G.GW * 0.75;
      if (along <= 0 || along > len) return null;
      const t = along / len, width = (4 + t * 16) * k, wob = Math.sin(along / (6 * k) - G.step * 0.4) * t * 3 * k;
      if (Math.abs(across + wob) > width) return null;
      if (BAYER[y & 3][x & 3] / 16 < t * 0.95 - 0.1) return null;
      return Math.abs(across + wob) < width * 0.35 ? tail[t < 0.35 ? 0 : 1] : tail[t < 0.5 ? 1 : 2];
    };
  }],

  orrery: ['Solar system', (G) => {
    const k = G.GH / 90, cx = G.GW / 2, cy = G.GH / 2, sunA = C('#fff7a8'), sunB = C('#ffb347'), track = C('#4a4a8a');
    // radius, size, speed, colour, shade
    const P = [[16, 2, 0.09, '#c8a878'], [27, 3, 0.06, '#4a9af0'], [40, 2.5, 0.045, '#e8604a'], [58, 5.5, 0.028, '#e8a85a'], [78, 4, 0.02, '#7ad8d8'], [96, 3, 0.014, '#9a5aff']].map(([r, s, v, c], n) => ({ r: r * k, s: s * k, v, c: C(c), d: mix(C(c), BLACK, 0.4), n }));
    return (x, y) => {
      const dx = x - cx, dy = (y - cy) / 0.42;
      for (const p of P) {
        const a = G.step * p.v + p.n * 2.1, px = cx + Math.cos(a) * p.r, py = cy + Math.sin(a) * p.r * 0.42;
        if (inDisc(x, y, px, py, p.s)) return x - px + (y - py) > p.s * 0.3 ? p.d : p.c;
        if (p.n === 3 && Math.abs(y - py) < 0.7 * k && Math.abs(x - px) < p.s * 1.8) return C('#fff1c1');
      }
      if (inDisc(x, y, cx, cy, 8 * k)) return inDisc(x, y, cx, cy, 5.5 * k) ? sunA : sunB;
      const r = Math.hypot(dx, dy);
      for (const p of P) if (Math.abs(r - p.r) < 0.6 && (x + y) % 3 === 0) return track;
      return null;
    };
  }],
  ufos: ['Flying saucers', (G) => {
    const k = G.GH / 90, hull = C('#b8c8d8'), hullD = C('#6a7a9a'), dome = C('#7dffb0'), lights = [C('#ffd23f'), C('#ff5a6a')], beam = C('#b8ffd8'), land = C('#141030'), land2 = C('#241a4a');
    const U = [[0.5, 0.3, 1.5, 1], [0.16, 0.2, 0.8, 0], [0.84, 0.44, 0.9, 0]];
    return (x, y) => {
      const g2 = G.GH * 0.9 - ridge(x, 301, 12, true) * G.GH * 0.1, g1 = G.GH * 0.84 - ridge(x + 30, 302, 20, true) * G.GH * 0.14;
      if (y >= g2) return land;
      for (let n = 0; n < U.length; n++) {
        const [fx, fy, s, hasBeam] = U[n], ux = fx * G.GW + Math.sin(G.step * 0.08 + n * 2) * 4 * k, uy = fy * G.GH + ((G.step + n * 6) % 16 < 8 ? 0 : k), dx = x - ux, dy = y - uy, w = 13 * k * s, h = 3 * k * s;
        if ((dx / w) ** 2 + (dy / h) ** 2 <= 1) return Math.abs(dy) < 0.7 * k && Math.floor((dx + w + G.step) / (3 * k)) % 2 === 0 ? lights[n % 2] : dy > 0 ? hullD : hull;
        if (dy < 0 && (dx / (5 * k * s)) ** 2 + ((dy + h * 0.6) / (5 * k * s)) ** 2 <= 1) return dx < -1.5 * k * s ? WHITE : dome;
        if (hasBeam && dy > h && Math.abs(dx) < 4 * k + (dy - h) * 0.28 && (x + y + (G.step >> 1)) % 2 === 0 && y < g2) return beam;
      }
      return y >= g1 ? land2 : null;
    };
  }],
  supernova: ['Supernova', (G) => {
    const k = G.GH / 90, cx = G.GW / 2, cy = G.GH / 2, cols = [C('#ffffff'), C('#fff7a8'), C('#ffb347'), C('#ff5d8f'), C('#9a5aff')];
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) / k, a = Math.atan2(dy, dx), pulse = (G.step % 24) / 24;
      if (r < 6) return cols[0];
      const ray = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 28), len = 18 + rnd(ray, 311) * 46 + Math.sin(G.step * 0.25 + ray) * 5;
      if (r < len && Math.abs(((a + Math.PI) / (Math.PI * 2)) * 28 - ray - 0.5) < 0.5 - r / (len * 2.2)) return cols[Math.min(4, 1 + Math.floor((r / len) * 4))];
      const shell = 14 + pulse * 80;
      if (Math.abs(r - shell) < 1.6 && (x + y) % 2 === 0 && pulse < 0.85) return cols[Math.min(4, 1 + Math.floor(pulse * 4.5))];
      return r < 11 ? cols[1] : null;
    };
  }],
  station: ['Space station', (G) => {
    // A wheel station turning over a planet: the ring is lit on its upper left and dark on its
    // lower right, with windows that pass round; framed solar wings; cloud bands on the planet.
    const k = G.GH / 90, hullL = C('#eef2fa'), hull = C('#b8c2d8'), hullD = C('#6e7a9c'), hullDD = C('#3a4466'), panel = C('#2a5ad8'), panelL = C('#6a9af0'), panelD = C('#183a9a'), lit = C('#ffd86a'), red = C('#ff5a6a');
    const sea = C('#2a6ad8'), seaD = C('#1a3a8a'), land = C('#3fae56'), landD = C('#2a7a4a'), cloud = C('#eaf6ff'), air = C('#8fd8ff');
    const cx = G.GW * 0.5, cy = G.GH * 0.4, R = 26 * k, px = G.GW * 0.5, py = G.GH * 2.45, pr = G.GH * 1.62, spin = Math.floor(G.step / 3) * 0.09;
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - spin, tone = dx + dy < -4 * k ? hullL : dx + dy > 6 * k ? hullD : hull;
      if (r < 6.5 * k) return r < 2.5 * k ? ((G.step >> 3) % 2 ? red : lit) : r > 5.4 * k ? hullDD : dx + dy > 2 * k ? hullD : dx + dy < -3 * k ? hullL : hull;
      if (Math.abs(r - R) < 3.4 * k) {
        if (Math.abs(r - R) > 2.5 * k) return hullDD;
        const w = (((a / (Math.PI * 2)) * 16) % 1 + 1) % 1;
        return Math.abs(r - R) < 1.1 * k && w > 0.3 && w < 0.7 ? (Math.floor(((a + 40) / (Math.PI * 2)) * 16) % 4 === 0 ? hullDD : lit) : tone;
      }
      if (r < R && Math.abs(Math.sin(a * 2)) < (1.8 * k) / Math.max(1, r)) return dx + dy > 0 ? hullD : hull;
      for (const sd of [-1, 1]) {
        const ox = dx * sd - R - 4 * k;
        if (ox >= 0 && ox < 4 * k && Math.abs(dy) < 1.2 * k) return hullD;
        if (ox >= 4 * k && ox < 30 * k && Math.abs(dy) < 8.5 * k) {
          const cxl = ((ox - 4 * k) / (6.5 * k)) % 1, cyl = ((dy + 8.5 * k) / (4.25 * k)) % 1;
          if (Math.abs(dy) > 7.6 * k || ox < 4.9 * k || ox > 29.1 * k || cxl < 0.14 || cyl < 0.16) return hullD;
          return cxl < 0.34 && cyl < 0.5 ? panelL : cyl > 0.78 || cxl > 0.84 ? panelD : panel;
        }
      }
      const pd = Math.hypot(x - px, y - py);
      if (pd > pr) return null;
      if (pd > pr - 2.5 * k) return air;
      const c = ridge(x * 0.6 + y * 2 + G.step * 0.15 * k, 324, 13 * k, true) + ridge(y * 3, 325, 4 * k, true);
      if (c > 1.45) return cloud;
      const n = ridge(x + ridge(y, 321, 7 * k, true) * 14 * k, 322, 17 * k, true) + ridge(y * 2 + x * 0.2, 323, 9 * k, true);
      return n > 1.15 ? (n > 1.32 ? landD : land) : pd < pr - 14 * k ? seaD : sea;
    };
  }],
  moonbase: ['Moon base', (G) => {
    const k = G.GH / 90, dust = C('#9a9aa8'), dustL = C('#c8c8d4'), dustD = C('#5a5a6c'), glass = C('#8fd8ff'), glassL = C('#d8f4ff'), frame = C('#e8ecf4'), frameD = C('#8a92aa'), lit = C('#ffd86a'), red = C('#ff5a6a'), sea = C('#2a6ad8'), land = C('#3fae56'), night = C('#0f1f4a');
    const base = Math.round(G.GH * 0.8), D = [[0.3, 20], [0.52, 12], [0.7, 15]], ex = G.GW * 0.82, ey = G.GH * 0.2, er = G.GH * 0.1;
    return (x, y) => {
      if (y >= base) {
        const gx = Math.floor(x / (18 * k)), gy = Math.floor((y - base) / (6 * k)), cx2 = (gx + 0.25 + rnd(gx, gy + 330) * 0.5) * 18 * k, cy2 = base + (gy + 0.55) * 6 * k;
        if (((x - cx2) / (5 * k)) ** 2 + ((y - cy2) / (1.6 * k)) ** 2 <= 1) return y < cy2 ? dustD : dustL;
        return y - base < 1.5 ? dustL : dust;
      }
      const up = base - y;
      // Tunnels between the domes.
      if (up < 5 * k && up > 1 * k && x > D[0][0] * G.GW && x < D[2][0] * G.GW) return up > 4 * k ? frame : frameD;
      for (const [fx, r] of D) {
        const dx = x - fx * G.GW, d = Math.hypot(dx, up), R = r * k;
        if (d > R) continue;
        if (d > R - 1.5 * k || Math.abs(dx) < 0.7 * k || Math.abs(up - R * 0.45) < 0.7 * k) return frame;
        if (up < 3 * k) return Math.floor(x / (3 * k)) % 2 ? lit : frameD;
        return dx + up * -1 < -R * 0.5 ? glassL : glass;
      }
      // An aerial with a blinking lamp.
      const ax = G.GW * 0.12;
      if (Math.abs(x - ax) < 0.7 * k && up < 26 * k) return frameD;
      if (up >= 18 * k && up < 26 * k && Math.abs(x - ax) < (26 * k - up) * 0.9 && Math.floor(up / k) % 3 === 0) return frame;
      if (inDisc(x, y, ax, base - 27 * k, 1.5 * k)) return (G.step >> 3) % 2 ? red : frameD;
      if (!inDisc(x, y, ex, ey, er)) return null;
      if (x - ex + (y - ey) * 0.4 > er * 0.4) return night;
      return ridge(x + ridge(y, 331, 5, true) * 7, 332, 7, true) > 0.58 ? land : sea;
    };
  }],
  launch: ['Rocket launch', (G) => {
    const k = G.GH / 56, base = Math.round(G.GH * 0.88), cx = G.GW * 0.5, body = C('#f4f0e8'), bodyD = C('#b8b0c8'), red = C('#e84a5a'), win = C('#4a9af0'), fl = [C('#fff7a8'), C('#ffd23f'), C('#ff8a2a')], smoke = C('#e0d8e8'), smokeD = C('#9a90b0'), steel = C('#6a6488'), ground = C('#1c1830');
    return (x, y) => {
      const t = G.step % 150, lift = t < 24 ? 0 : (t - 24) ** 1.5 * 0.16 * k, yb = base - 2 * k - lift, dx = x - cx, up = yb - y;
      if (up >= 0 && up < 24 * k && Math.abs(dx) <= 4 * k) return inDisc(x, y, cx, yb - 17 * k, 1.8 * k) ? win : up > 9 * k && up < 11 * k ? red : dx > 1.5 * k ? bodyD : body;
      if (up >= 24 * k && up < 32 * k && Math.abs(dx) <= 4 * k * (1 - (up - 24 * k) / (8 * k))) return red;
      if (up >= 0 && up < 8 * k && Math.abs(dx) > 4 * k && Math.abs(dx) <= 4 * k + (8 * k - up) * 0.6) return red;
      if (t >= 18 && up < 0) {
        const len = (t < 24 ? 7 : 24 + (t % 3) * 3) * k, w = 3.6 * k * (1 + up / len);
        if (-up < len && Math.abs(dx) <= Math.max(0.6, w) && y < base + 2 * k) return fl[Math.min(2, Math.floor((-up / len) * 3))];
      }
      if (y >= base) return ground;
      if (t >= 18 && t < 120) for (let n = 0; n < 8; n++) {
        const grow = Math.min(t - 18, 50), px = cx + (n % 2 ? 1 : -1) * ((n >> 1) + 0.6) * grow * 0.2 * k, r = (2 + (3 - (n >> 1)) * 1.1 + grow * 0.07) * k;
        if (inDisc(x, y, px, base - r * 0.5, r) && (t < 95 || (x + y) % 2)) return y < base - r * 0.6 ? smoke : smokeD;
      }
      const gx = cx - 14 * k, gu = base - y;
      if (gu > 0 && gu < 30 * k && Math.abs(x - gx) <= 2.5 * k) return Math.abs(x - gx) >= 1.8 * k || Math.floor(gu / (3 * k)) !== Math.floor((gu - 1) / (3 * k)) ? steel : null;
      if (lift < 2 && gu > 18 * k && gu < 19.5 * k && x > gx && x < cx - 4 * k) return steel;
      return null;
    };
  }],
  spacewalk: ['Spacewalk', (G) => {
    const k = G.GH / 90, s = Math.max(1, Math.round(k * 1.5)), dark = C('#2a2a4a'), suit = C('#f4f4fa'), suitD = C('#b8bcd0'), visor = C('#ffb347'), visorL = C('#fff7a8'), red = C('#e84a5a'), hull = C('#aab2c8'), hullD = C('#6a7290'), lit = C('#ffd86a'), rope = C('#e8e8f0'), sea = C('#2a6ad8'), land = C('#3fae56'), air = C('#8fd8ff');
    const MAN = ['....######....', '...#wwwwww#...', '..#wvvvvvvw#..', '..#wvVvvvvw#..', '..#wvvvvvvw#..', '...#wwwwww#...', '.###wwwwww###.', '#ww#wwrrww#ww#', '#ww#wwwwww#ww#', '#w##wwwwww##w#', '.#.#wwwwww#.#.', '...#ww##ww#...', '...#ww#.#ww#..', '..#ww#...#ww#.', '..###.....###.'];
    const px = G.GW * 2.1 * 0 + G.GW * 0.5, py = G.GH * 2.5, pr = G.GH * 1.68;
    return (x, y) => {
      const ax = Math.round(G.GW * 0.36 + Math.sin(G.step * 0.05) * 5 * k), ay = Math.round(G.GH * 0.3 + Math.cos(G.step * 0.04) * 4 * k);
      const lx = Math.floor((x - ax) / s), ly = Math.floor((y - ay) / s);
      if (ly >= 0 && ly < MAN.length && lx >= 0 && lx < 14) { const c = MAN[ly][lx]; if (c !== '.') return c === '#' ? dark : c === 'w' ? (lx > 8 ? suitD : suit) : c === 'v' ? visor : c === 'V' ? visorL : red; }
      const hx = G.GW * 0.82;
      if (x >= hx) {
        const hu = x - hx;
        if (hu < 2 * k) return hullD;
        if (inDisc(x, y, hx + 14 * k, G.GH * 0.42, 6 * k)) return inDisc(x, y, hx + 14 * k, G.GH * 0.42, 4.5 * k) ? dark : hullD;
        return Math.floor(y / (12 * k)) !== Math.floor((y - 1) / (12 * k)) || Math.floor(hu / (14 * k)) !== Math.floor((hu - 1) / (14 * k)) ? hullD : (Math.floor(y / (6 * k)) % 4 === 1 && Math.floor(hu / (3 * k)) % 4 === 1 ? lit : hull);
      }
      // The tether sags between the suit and the hatch.
      const x0 = ax + 14 * s, y0 = ay + 8 * s, y1 = G.GH * 0.42;
      if (x > x0 && x < hx) { const t = (x - x0) / (hx - x0), ty = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * (14 + Math.sin(G.step * 0.05) * 4) * k; if (Math.abs(y - ty) < 0.8 * k) return rope; }
      const pd = Math.hypot(x - px, y - py);
      if (pd > pr) return null;
      if (pd > pr - 2.5 * k) return air;
      return ridge(x + ridge(y, 341, 7, true) * 14, 342, 19, true) + ridge(y * 2 + x * 0.2, 343, 9, true) > 1.15 ? land : sea;
    };
  }],
  eclipse: ['Eclipse', (G) => {
    const k = G.GH / 90, cx = G.GW / 2, cy = G.GH * 0.46, r0 = G.GH * 0.2, moon = C('#05030a'), c0 = C('#ffffff'), c1 = C('#fff1c1'), c2 = C('#ffb88a'), c3 = C('#c86aa8');
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (r <= r0) return moon;
      if (r <= r0 + 1.6 * k) return c0;
      // The diamond: one bright bead on the rim.
      if (inDisc(x, y, cx + r0 * 0.72, cy - r0 * 0.72, 3 * k) || (Math.abs(x - (cx + r0 * 0.72)) < 0.7 * k && Math.abs(y - (cy - r0 * 0.72)) < 8 * k) || (Math.abs(y - (cy - r0 * 0.72)) < 0.7 * k && Math.abs(x - (cx + r0 * 0.72)) < 8 * k)) return c0;
      const seg = ((a + Math.PI) / (Math.PI * 2)) * 40, len = r0 * (0.35 + ridge(seg + G.step * 0.02, 351, 1, true) * 1.5 + ridge(seg, 352, 5, true) * 0.6), t = (r - r0) / len;
      if (t >= 1) return null;
      if (BAYER[y & 3][x & 3] / 16 < t * 1.1 - 0.15) return null;
      return t < 0.25 ? c1 : t < 0.6 ? c2 : c3;
    };
  }],
  constellations: ['Constellations', (G) => {
    const k = G.GH / 90, star = C('#fff7c8'), line = C('#6a8ad8'), big = C('#ffffff');
    const SH = [[[0.06, 0.3], [0.13, 0.22], [0.2, 0.26], [0.27, 0.36], [0.27, 0.52], [0.37, 0.56], [0.39, 0.4], [0.27, 0.36]], [[0.56, 0.16], [0.62, 0.32], [0.69, 0.18], [0.76, 0.34], [0.84, 0.2]], [[0.7, 0.62], [0.8, 0.5], [0.93, 0.6], [0.85, 0.78], [0.7, 0.62], [0.58, 0.82]], [[0.1, 0.84], [0.2, 0.72], [0.32, 0.8], [0.44, 0.7]]]
      .map((s) => s.map(([a, b]) => [Math.round(a * G.GW), Math.round(b * G.GH)]));
    return (x, y) => {
      let onLine = false;
      for (let n = 0; n < SH.length; n++) for (let i = 0; i < SH[n].length; i++) {
        const [px, py] = SH[n][i], d = Math.abs(x - px) + Math.abs(y - py), tw = (G.step + n * 5 + i * 3) % 20 < 14;
        if (d === 0 || (d <= 1.2 * k && (x === px || y === py)) || (tw && d <= 2.4 * k && (x === px || y === py))) return i % 3 === 0 ? big : star;
        if (i + 1 < SH[n].length && !onLine) {
          const [qx, qy] = SH[n][i + 1], vx = qx - px, vy = qy - py, L = vx * vx + vy * vy, t = ((x - px) * vx + (y - py) * vy) / L;
          if (t > 0.08 && t < 0.92 && Math.abs((x - px) * vy - (y - py) * vx) / Math.sqrt(L) < 0.6 && Math.floor(t * Math.sqrt(L) / (2 * k)) % 2 === 0) onLine = true;
        }
      }
      return onLine ? line : null;
    };
  }],
  pulsar: ['Pulsar', (G) => {
    const k = G.GH / 90, cx = G.GW / 2, cy = G.GH / 2, core = C('#ffffff'), b1 = C('#d8f4ff'), b2 = C('#6ad8ff'), b3 = C('#5a6ae0'), ringA = C('#ff8ad8'), ringB = C('#9a5aff');
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
      if (r < 3.5 * k) return core;
      const beam = G.step * 0.1, d = Math.abs(Math.sin(Math.atan2(dy, dx) - beam)), t = r / (G.GW * 0.6);
      if (d < 0.05 + t * 0.09 && BAYER[y & 3][x & 3] / 16 > t * 1.1 - 0.25) return d < 0.02 + t * 0.02 ? b1 : t < 0.4 ? b2 : b3;
      if (r < 6 * k) return b1;
      const q = Math.hypot(dx, dy * 3.2) / k;
      for (let n = 0; n < 4; n++) { const rr = 14 + n * 11 + ((G.step * 0.5) % 11); if (Math.abs(q - rr) < 1 && (x + y) % 2 === 0) return n % 2 ? ringB : ringA; }
      return null;
    };
  }],
  binary: ['Binary star', (G) => {
    // A swollen star losing gas to a small bright one. Clean bands: a hot core, a rim that breathes,
    // three dark spots, two flares off the edge; the gas arcs across and winds into a flat ringed disc.
    const k = G.GH / 90, ax = G.GW * 0.28, ay = G.GH * 0.52, ar0 = G.GH * 0.3, bx0 = G.GW * 0.74, by0 = G.GH * 0.46, br = G.GH * 0.055;
    const g0 = C('#fff6c8'), g1 = C('#ffd23f'), g2 = C('#ff8a2a'), g3 = C('#e0404a'), g4 = C('#8a1f3a'), w1 = C('#ffffff'), w2 = C('#a8d8ff'), d1 = C('#d8f4ff'), d2 = C('#6a9af0'), d3 = C('#5a4ae0'), d4 = C('#2e2690');
    const beat = Math.floor(G.step / 6) % 4, ar = ar0 + [0, 1, 2, 1][beat] * k, orbit = Math.floor(G.step / 4) * 0.16;
    const SPOTS = [[-0.35, -0.2, 0.11], [0.1, 0.3, 0.08], [-0.05, -0.45, 0.06]];
    return (x, y) => {
      const bx = bx0 + Math.round(Math.cos(orbit) * 5) * k, by = by0 + Math.round(Math.sin(orbit) * 6) * k;
      if (inDisc(x, y, bx, by, br)) return (x - bx) + (y - by) < -br * 0.3 ? w1 : w2;
      const ex = x - bx, ey = (y - by) * 3.2, er = Math.hypot(ex, ey) / k;
      if (er > br / k + 2 && er < 26 && (y > by || !inDisc(x, y, bx, by, br * 1.25))) {
        const ring = Math.floor((er + (G.step >> 2)) / 3) % 4 === 0;
        return er < 11 ? (ring ? d2 : d1) : er < 18 ? (ring ? d3 : d2) : ring ? d4 : d3;
      }
      const dx = x - ax, dy = y - ay, r = Math.hypot(dx, dy), t = r / ar;
      if (t <= 1) {
        for (const [sx, sy, sr] of SPOTS) if (inDisc(x, y, ax + (sx + Math.floor(G.step / 12) * 0.01 % 0.1) * ar, ay + sy * ar, sr * ar)) return t < 0.5 ? g1 : g2;
        const lift = (dx + dy) / ar * -0.08;   // the bands sit a little toward the upper left
        return t + lift < 0.22 ? g0 : t + lift < 0.5 ? g1 : t < 0.82 ? g2 : t < 0.95 ? g3 : g4;
      }
      const s = (x - ax) / (bx - ax);
      if (s > 0.3 && s < 0.97) { const sy = ay + (by - ay) * s - Math.sin(s * Math.PI) * 10 * k, w = (7 * (1 - s) + 1.2) * k, off = y - sy; if (Math.abs(off) < w) return off < -w * 0.35 ? g1 : (Math.floor((x - G.step * 1.2) / k) % 8 + 8) % 8 < 2 ? g3 : off > w * 0.45 ? g3 : g2; }
      return null;
    };
  }],
  gasgiant: ['Gas giant', (G) => {
    const k = G.GH / 90, cx = G.GW * 0.5, cy = G.GH * 2.1, R = G.GH * 1.72, bands = ['#f6e0b0', '#e8b878', '#d8905a', '#f2c890', '#c8704a', '#e8a868', '#f6d8a0', '#b86040'].map(C), eye = C('#c8402a'), eyeL = C('#f08a5a'), moon = C('#c8d0e0'), moonD = C('#7a86a8'), shadow = C('#3a2420');
    return (x, y) => {
      const d = Math.hypot(x - cx, y - cy);
      if (d > R) return inDisc(x, y, G.GW * 0.8, G.GH * 0.16, 6 * k) ? (x - G.GW * 0.8 + (y - G.GH * 0.16) > 2 * k ? moonD : moon) : null;
      if (inDisc(x, y, G.GW * 0.68, G.GH * 0.62, 3 * k)) return shadow;
      const ex = (x - G.GW * 0.3) / (22 * k), ey = (y - G.GH * 0.72) / (9 * k), e = ex * ex + ey * ey;
      if (e <= 1) return Math.sin(Math.atan2(ey, ex) * 2 + e * 7 - G.step * 0.12) > 0 ? eye : eyeL;
      const depth = R - d, wob = Math.sin((x + G.step * (Math.floor(depth / (9 * k)) % 2 ? 0.25 : -0.18)) / (11 * k) + depth * 0.05) * 2.5 * k * (e < 2.2 ? 2 : 1);
      if (depth < 1.5 * k) return bands[0];
      return bands[Math.abs(Math.floor((depth + wob) / (9 * k))) % 8];
    };
  }],
  mars: ['Red planet', (G) => {
    const k = G.GH / 90, s = Math.max(1, Math.round(k * 1.5)), d1 = C('#d8603a'), d2 = C('#a83a2a'), d3 = C('#6a1f1f'), far = C('#e89060'), rock = C('#4a1414'), sun = C('#fff1d8'), m1 = C('#c8b0a0'), body = C('#e8ecf4'), bodyD = C('#8a92aa'), wheel = C('#2a2a3a'), gold = C('#ffd23f'), red = C('#ff5a6a');
    const ROVER = ['........m.......', '.......mm....a..', '.......m.....a..', '..pppppppp...a..', '..pppppppp...a..', '.bbbbbbbbbbbbbb.', '.bgbbbbbbbbbbbb.', '.bbbbbbbbbbbbbb.', '..l...l....l....', '.www.www..www...', '.www.www..www...'];
    return (x, y) => {
      const c = G.GH * 0.92 - ridge(x + 9, 373, 30, true) * G.GH * 0.1, b = G.GH * 0.8 - ridge(x, 372, 44, true) * G.GH * 0.12, a = G.GH * 0.7 - (ridge(x, 371, 24) * 0.8 + ridge(x, 374, 6) * 0.2) * G.GH * 0.22;
      if (y >= c) return y - c < 1 ? d1 : rnd(x, y) > 0.95 ? d2 : d3;
      const rx = Math.round(G.GW * 0.62), ry = Math.round(G.GH * 0.8 - ridge(rx, 372, 44, true) * G.GH * 0.12) - 11 * s + 2, lx = Math.floor((x - rx) / s), ly = Math.floor((y - ry) / s);
      if (ly >= 0 && ly < ROVER.length && lx >= 0 && lx < 16) { const ch = ROVER[ly][lx]; if (ch !== '.') return ch === 'w' ? wheel : ch === 'p' ? (lx % 2 ? C('#2a5ad8') : C('#6a9af0')) : ch === 'g' ? gold : ch === 'a' ? (ly === 1 && (G.step >> 3) % 2 ? red : bodyD) : ch === 'b' ? body : bodyD; }
      const kx = Math.floor(x / (23 * k)), qx = kx * 23 * k + rnd(kx, 375) * 15 * k, qr = (1.5 + rnd(kx, 376) * 3) * k, qy = G.GH * 0.8 - ridge(qx, 372, 44, true) * G.GH * 0.12;
      if (rnd(kx, 377) > 0.4 && ((x - qx) / qr) ** 2 + ((y - qy) / (qr * 0.7)) ** 2 <= 1) return y < qy - qr * 0.2 ? d2 : rock;
      if (y >= b) return y - b < 1 ? far : rnd(x, y) > 0.94 ? d1 : d2;
      if (y >= a) return far;
      if (inDisc(x, y, G.GW * 0.24, G.GH * 0.26, 5 * k)) return sun;
      return inDisc(x, y, G.GW * 0.7, G.GH * 0.14, 2.2 * k) || inDisc(x, y, G.GW * 0.82, G.GH * 0.24, 1.4 * k) ? m1 : null;
    };
  }],
  mothership: ['Mothership', (G) => {
    const k = G.GH / 90, u = Math.max(1, Math.round(k * 1.5)), hull = C('#5a48b0'), hullL = C('#9a8af0'), hullD = C('#2a1f66'), stripe = C('#ff4fd8'), win = C('#7dfff0'), glass = C('#ffd86a'), glow = [C('#ffffff'), C('#7dfff0'), C('#3a9ae0')], A = C('#7dfff0'), flame = C('#ffd23f');
    const N = 64, x0 = Math.round(G.GW / 2 - (N * u) / 2), mid = Math.round(G.GH * 0.27);
    // How many cells the hull rises above and drops below its centre line, from tail (0) to nose (1).
    const up = (t) => (t < 0.04 ? 2 : t < 0.16 ? 3 : t < 0.26 ? 5 : t < 0.34 ? 8 : t < 0.42 ? 5 : Math.max(0, Math.ceil(5 * (1 - (t - 0.42) / 0.58))));
    const down = (t) => (t < 0.04 ? 2 : t < 0.2 ? 3 : t < 0.36 ? 6 : t < 0.5 ? 4 : Math.max(0, Math.ceil(4 * (1 - (t - 0.5) / 0.47))));
    return (x, y) => {
      const c = Math.floor((x - x0) / u), r = Math.floor((y - mid) / u);
      if (c >= 0 && c < N) {
        const t = c / (N - 1), a = up(t), b = down(t);
        if (r >= -a && r < b) {
          if (r === 0 && c > 1) return stripe;
          if (t >= 0.27 && t < 0.33 && r === -7) return glass;
          if (r === -a) return hullL;
          if (r === b - 1) return hullD;
          if ((r === -2 || r === 2) && c % 2 === 1 && c > 2 && r > -a + 1 && r < b - 2) return (c + (G.step >> 3)) % 9 === 0 ? hull : win;
          return r > 0 ? mix(hull, hullD, 0.45) : hull;
        }
      }
      // Engines at the tail, and fighters leaving the bay.
      if (c < 0 && c >= -4 && Math.abs(r) < 2 + (c + 4) * 0 && (c + (G.step >> 1)) % 2 === 0) return glow[Math.min(2, -c - 1)];
      for (let n = 0; n < 5; n++) {
        const fx = ((G.GW * 0.5 + n * 53 * k + G.step * (1.2 + n * 0.3) * k) % (G.GW * 1.1)), fy = G.GH * (0.56 + n * 0.08) + Math.sin(n * 2.3) * 6 * k, dx = x - fx, dy = y - fy;
        if (dx <= 0 && dx > -7 * k && Math.abs(dy) <= (7 * k + dx) * 0.35) return A;
        if (dx <= -7 * k && dx > -10 * k && Math.abs(dy) < 0.7 * k) return flame;
      }
      return null;
    };
  }],
  limb: ['Sunrise from orbit', (G) => {
    const k = G.GH / 90, cx = G.GW * 0.5, cy = G.GH * 2.58, R = G.GH * 2.0, night = C('#070a1c'), city = C('#ffd86a'), air = [C('#ffffff'), C('#a8e8ff'), C('#4a9af0'), C('#2a4ad8'), C('#1a1f7a')], sun = C('#ffffff'), ray = C('#fff1c1');
    return (x, y) => {
      const d = Math.hypot(x - cx, y - cy), sx = cx, sy = cy - R - 1 * k;
      if (d <= R) {
        const gx = Math.floor(x / (2 * k)), gy = Math.floor(y / (2 * k));
        return ridge(gx, 392, 9, true) * ridge(gy * 2 + gx * 0.3, 391, 7, true) > 0.4 && rnd(gx, gy + 393) > 0.84 ? city : night;
      }
      const sd = Math.hypot(x - sx, y - sy);
      if (sd < 7 * k) return sun;
      const flare = Math.max(0, 1 - Math.abs(x - sx) / (G.GW * 0.5)), h = (d - R) / k - flare * flare * 7;
      if (h < 13) { const i = Math.max(0, Math.floor(h / 2.6)); if (i < 4 || BAYER[y & 3][x & 3] > 7) return air[Math.min(4, i)]; }
      const len = (40 + Math.sin(G.step * 0.2) * 4) * k;
      if ((Math.abs(y - sy) < 0.7 * k && Math.abs(x - sx) < len * 1.6) || (Math.abs(x - sx) < 0.7 * k && sy - y < len && y < sy) || (Math.abs(Math.abs(x - sx) - (sy - y)) < 0.8 * k && sy - y < len * 0.5 && y < sy)) return ray;
      return sd < 12 * k && (x + y) % 2 === 0 ? ray : null;
    };
  }],
  shattered: ['Shattered planet', (G) => {
    const k = G.GH / 90, cx = G.GW / 2, cy = G.GH / 2, R = G.GH * 0.27, crust = C('#6a8a9a'), crustL = C('#9ab8c0'), crustD = C('#3a4a66'), mag = [C('#fff7a8'), C('#ffb347'), C('#ff5a1a'), C('#a82a1a')], rock = C('#5a6a80');
    const P = [[-2.3, 0.9], [-0.55, 1.5], [0.6, 2.2], [2.1, 2.0], [3.4, 1.2]].map(([a, w], n) => ({ a, w, n }));
    return (x, y) => {
      const open = (6 + Math.sin(G.step * 0.04) * 2.5) * k;
      for (const p of P) {
        const mid = p.a + p.w / 2, ox = Math.cos(mid) * open * (1 + (p.n % 2) * 0.5), oy = Math.sin(mid) * open * (1 + (p.n % 2) * 0.5), dx = x - cx - ox, dy = y - cy - oy, r = Math.hypot(dx, dy);
        if (r > R) continue;
        let a = Math.atan2(dy, dx); while (a < p.a) a += Math.PI * 2;
        if (a > p.a + p.w) continue;
        const edge = Math.min(a - p.a, p.a + p.w - a) * r;
        if (r < R * 0.3 || edge < 1.4 * k) return r < R * 0.55 || edge < 0.7 * k ? mag[1] : mag[2];
        if (r < R * 0.55) return mag[3];
        return r > R - 1.5 * k ? crustL : dx + dy > R * 0.35 ? crustD : rnd(Math.floor(x / (3 * k)), Math.floor(y / (3 * k)) + 400) > 0.8 ? crustL : crust;
      }
      const r = Math.hypot(x - cx, y - cy);
      if (r < R * 0.26) return r < R * 0.14 ? mag[0] : mag[1];
      if (r < R * 0.5 && (x + y) % 2 === 0) return mag[2];
      for (let n = 0; n < 14; n++) {
        const a = rnd(n, 401) * Math.PI * 2 + G.step * 0.004 * (n % 2 ? 1 : -1), d = R * (1.25 + rnd(n, 402) * 1.3), px = cx + Math.cos(a) * d * 1.5, py = cy + Math.sin(a) * d * 0.8;
        if (inDisc(x, y, px, py, (1 + rnd(n, 403) * 2.5) * k)) return x - px + (y - py) > 0 ? crustD : rock;
      }
      return null;
    };
  }],
  telescopes: ['Radio telescopes', (G) => {
    const k = G.GH / 90, dark = C('#0e0a24'), dark2 = C('#1c1440'), dish = C('#d8dcea'), dishD = C('#8a90aa'), red = C('#ff5a6a'), milky = [C('#3a3a8a'), C('#6a5ab8'), C('#c8a8e8')];
    const D = [[0.22, 22], [0.55, 14], [0.8, 18]];
    return (x, y) => {
      const g = G.GH * 0.88 - ridge(x, 411, 36, true) * G.GH * 0.08;
      if (y >= g) return dark;
      for (const [fx, sz] of D) {
        const bx = fx * G.GW, by = G.GH * 0.88 - ridge(bx, 411, 36, true) * G.GH * 0.08, s = sz * k, hx = bx, hy = by - s * 1.1, dx = x - hx, dy = y - hy;
        // The bowl faces up and to the right.
        const u = dx * 0.8 + dy * 0.6, v = -dx * 0.6 + dy * 0.8, w = s * 0.95, deep = s * 0.42 * (1 - (u / w) ** 2);
        if (Math.abs(u) <= w && v >= 0 && v <= deep) return v < 1.2 * k ? dish : v > deep - 1.2 * k ? dishD : (Math.floor(u / (3 * k)) % 2 ? dish : dishD);
        if (Math.abs(u) < 0.6 * k && v < 0 && v > -s * 0.62) return dishD;
        if ((Math.abs(u - v * 0.9 - w * 0.55) < 0.6 * k || Math.abs(u + v * 0.9 + w * 0.55) < 0.6 * k) && v < 0 && v > -s * 0.6) return dishD;
        if (inDisc(x, y, hx + 0.6 * s * 0.66, hy - 0.8 * s * 0.66, 1.4 * k)) return (G.step >> 3) % 2 ? red : dish;
        if (y > hy + s * 0.2 && y < by + 2 && Math.abs(dx) <= 1.2 * k + (y - hy) * 0.14) return dishD;
      }
      if (y >= G.GH * 0.84 - ridge(x + 60, 412, 50, true) * G.GH * 0.12) return dark2;
      // The Milky Way, slanting across the sky.
      const band = (y - G.GH * 0.42 + (x - G.GW / 2) * 0.32) / (G.GH * 0.2), n = ridge(x + y * 0.5, 413, 14, true) * 0.5 + 0.5 - Math.abs(band);
      if (n > 0.35 && BAYER[y & 3][x & 3] / 16 < (n - 0.35) * 1.6) return n > 0.8 && rnd(x, y) > 0.8 ? milky[2] : n > 0.62 ? milky[1] : milky[0];
      return null;
    };
  }],
  crescent: ['Crescent moon', (G) => {
    const k = G.GH / 90, cx = G.GW * 0.5, cy = G.GH * 0.48, r = G.GH * 0.36, moon = C('#fff6d8'), moonD = C('#e0cfa0'), glow = C('#fff1c1'), star = C('#ffffff');
    const craters = [[-0.72, -0.2, 0.1], [-0.6, 0.35, 0.13], [-0.82, 0.1, 0.06], [-0.45, -0.62, 0.08], [-0.4, 0.68, 0.07]];
    return (x, y) => {
      const sx = cx + r * 0.62, sy = cy - r * 0.1, d = Math.abs(x - sx) + Math.abs(y - sy), big = (G.step % 24) < 14 ? 7 : 5;
      if ((x === Math.round(sx) || y === Math.round(sy)) && d < big * k) return star;
      if (d < 2.2 * k) return star;
      const inMoon = inDisc(x, y, cx, cy, r), cut = inDisc(x, y, cx + r * 0.42, cy - r * 0.08, r * 0.9);
      if (inMoon && !cut) { for (const [ax, ay, ar] of craters) if (inDisc(x, y, cx + ax * r, cy + ay * r, ar * r)) return moonD; return moon; }
      if (!inMoon && inDisc(x, y, cx, cy, r + 3 * k) && !inDisc(x, y, cx + r * 0.42, cy - r * 0.08, r * 0.98) && (x + y) % 2 === 0) return glow;
      return null;
    };
  }],
  hypergrid: ['Hyperspace', (G) => {
    const cx = G.GW / 2, cy = G.GH / 2, cols = [C('#3ad8ff'), C('#ff4fd8'), C('#9a5aff')], dark = C('#05030a');
    return (x, y) => {
      const dx = Math.abs(x - cx) / (G.GW / 2), dy = Math.abs(y - cy) / (G.GH / 2), m = Math.max(dx, dy);
      if (m < 0.05) return dark;
      const z = Math.log(m) * 4.5 - G.step * 0.12, f = z - Math.floor(z), n = ((Math.floor(z) % 3) + 3) % 3;
      if (f < 0.12 + m * 0.1) return cols[n];
      // Lines running down the four walls.
      const side = dx > dy ? (y - cy) / (Math.abs(x - cx) + 0.01) : (x - cx) / (Math.abs(y - cy) + 0.01), g = side * 3, gf = g - Math.floor(g);
      return gf < 0.06 + (1 - m) * 0.1 && m > 0.12 ? mix(cols[2], BLACK, 0.35) : null;
    };
  }],

  // ---- Water ----
  beach: ['Beach', (G) => {
    const sea = C('#1f8ad8'), seaD = C('#1560b0'), seaL = C('#7fd8ff'), foam = WHITE, wet = C('#c89a5a'), sand = C('#f2d08a'), sandD = C('#d8b06a'), pole = C('#8a5a3a'), u1 = C('#ff5a6a'), u2 = C('#fff7e8'), k = G.GH / 90;
    const hz = Math.round(G.GH * 0.52), ux = G.GW * 0.8, uy = G.GH * 0.66, ur = 15 * k;
    return (x, y) => {
      // The umbrella and its pole.
      const dx = x - ux, dy = y - uy;
      if (dy <= 0 && dx * dx + dy * dy * 2.2 <= ur * ur) return Math.floor((dx + ur) / (ur / 2.5)) % 2 ? u2 : u1;
      if (Math.abs(dx) < 0.8 * k && dy > 0 && dy < 22 * k) return pole;
      if (y < hz) return null;
      // The waterline comes up the sand and slides back.
      const reach = (s) => G.GH * (0.74 + 0.055 * Math.sin(s * 0.11)) + Math.sin(x / (9 * k) + s * 0.05) * 2 * k;
      const edge = reach(G.step), high = G.GH * 0.8 + Math.sin(x / (9 * k)) * 2 * k;
      if (y < edge - 1.6 * k) {
        const d = y - hz;
        if (d % 3 === 1 && (x + d * 4 + (G.step >> 1)) % 13 < 5) return seaL;
        return d < (edge - hz) * 0.45 ? seaD : sea;
      }
      if (y < edge) return foam;
      if (y < high) return wet;
      return rnd(x, y) > 0.95 ? sandD : sand;
    };
  }],
  lighthouse: ['Lighthouse', (G) => {
    // A striped tower on a grassy headland, lit from the upper left, with a keeper's cottage, rock
    // in bands, surf at the foot of the cliff and a beam that turns in steps.
    const k = G.GH / 90, hz = Math.round(G.GH * 0.8), lx = Math.round(G.GW * 0.24), ground = G.GH * 0.6, Ht = 38;
    const wL = C('#fffaf0'), w = C('#ddd4c6'), wD = C('#9a8fa6'), rL = C('#ff8a94'), r = C('#e84a5a'), rD = C('#9c2a48'), lamp = C('#fff7a8'), dark = C('#2a2342');
    const rockL = C('#7a6f9c'), rock = C('#4a4068'), rockD = C('#2e2748'), grassL = C('#6cc472'), grass = C('#2f7a4a'), far = C('#5a4a8a'), farD = C('#43386e');
    const sea1 = C('#3a7ad8'), sea2 = C('#1f52b0'), sea3 = C('#123a7a'), foam = C('#eaf6ff'), beam = mix(G.top, lamp, 0.5);
    const cliff = (x) => ground + ridge(x, 231, 10 * k, true) * 2 * k + Math.max(0, x - G.GW * 0.44) * 1.25 + (x > G.GW * 0.44 ? Math.floor((x - G.GW * 0.44) / (7 * k)) % 2 * 2 * k : 0);
    const ph = Math.floor(G.step / 7) % 8, dir = [1, 1, 1, 0, -1, -1, -1, 0][ph], slope = [-0.14, 0, 0.14, 0, 0.14, 0, -0.14, 0][ph];
    return (x, y) => {
      const u = (x - lx) / k, up = (ground + 1.5 * k - y) / k;
      if (up >= 0 && up < Ht + 5 && Math.abs(u) < 6) {
        if (up >= Ht - 1) { const half = 3.4 * (1 - (up - Ht + 1) / 5); if (Math.abs(u) <= half) return u < -half * 0.2 ? rL : rD; }
        else if (up >= Ht - 6) { if (Math.abs(u) <= 2.4) return Math.abs(u) > 1.7 || Math.abs(u) < 0.3 ? dark : dir ? lamp : wL; }
        else if (up >= Ht - 8) { if (Math.abs(u) <= 5) return up > Ht - 7.2 ? (Math.round(u) % 2 ? dark : null) ?? dark : u > 2 ? wD : w; }
        else {
          const hw = 3 + (1 - up / Ht) * 2.4;
          if (Math.abs(u) <= hw) {
            if (up < 5.5 && Math.abs(u) < 1.3) return dark;
            if (Math.abs(u) < 0.9 && ((up > 15 && up < 19) || (up > 25 && up < 28))) return up % 1 < 0 ? dark : lamp;
            const red = Math.floor(up / 7.5) % 2 === 1, tone = u < -hw * 0.35 ? 0 : u > hw * 0.3 ? 2 : 1;
            return red ? [rL, r, rD][tone] : [wL, w, wD][tone];
          }
        }
      }
      // the keeper's cottage
      const cu = u - 15;
      if (up >= 0 && up < 11 && Math.abs(cu) < 8) {
        if (up >= 6) { if (Math.abs(cu) <= 7.5 * (1 - (up - 6) / 5.5) + 0.5) return cu < -1 ? r : rD; }
        else if (Math.abs(cu) <= 6) return Math.abs(cu + 2) < 1.1 && up > 1.5 && up < 4.5 ? lamp : Math.abs(cu - 3) < 1 && up < 4 ? dark : cu > 3.5 ? wD : up > 5 ? wD : w;
      }
      const cy = cliff(x);
      if (y >= cy && x < G.GW * 0.66) {
        const d = (y - cy) / k, sloped = x > G.GW * 0.44;
        if (d < 1.5) return sloped ? rockL : grassL;
        if (d < 3.5 && !sloped) return grass;
        if (d < 5 && !sloped && Math.floor(x / (2 * k)) % 4 === 0) return grass;   // grass hanging over the edge
        const band = Math.floor((d + ridge(x, 232, 16 * k, true) * 4) / 5) % 3;
        return sloped ? (band === 0 ? rock : rockD) : band === 0 ? rockL : band === 1 ? rock : rockD;
      }
      if (y >= hz) {
        const d = (y - hz) / k;
        if (x < G.GW * 0.7 && y > cy - 3 * k && (Math.floor(x / (2 * k)) + (G.step >> 3)) % 3) return foam;
        if ((Math.floor(x / k) + Math.floor(d) * 3 + (G.step >> 2)) % 14 < 4 && Math.floor(d) % 3 === 0) return d < 6 ? foam : sea1;
        return d < 3 ? sea1 : d < 10 ? sea2 : sea3;
      }
      if (x > G.GW * 0.68) { const fy = hz - (2 + ridge(x, 233, 30 * k, true) * 7) * k; if (y >= fy) return y - fy < 1.5 * k ? far : farD; }
      const bx = (x - lx) * dir, by = y - (ground + 1.5 * k - (Ht - 3.5) * k);
      if (dir && bx > 2.6 * k && Math.abs(by - bx * slope) < 1.2 * k + bx * 0.09) return bx < 34 * k || (Math.floor(x / k) + Math.floor(y / k)) % 2 === 0 ? (bx < 70 * k ? beam : (Math.floor(x / k) + Math.floor(y / k)) % 2 === 0 ? beam : null) : null;
      return null;
    };
  }],
  island: ['Desert island', (G) => {
    const sea = C('#1f8ad8'), seaD = C('#1560b0'), seaL = C('#7fd8ff'), sand = C('#f2d08a'), sandD = C('#d8b06a'), trunk = C('#8a5a3a'), leaf = C('#2f9a52'), leafD = C('#1f6f3f'), k = G.GH / 90;
    const hz = Math.round(G.GH * 0.72), cx = G.GW * 0.5;
    return (x, y) => {
      const p = palm(x, y, cx - 4 * k, hz - 4 * k, 40 * k, 0.45, k) || palm(x, y, cx + 12 * k, hz - 3 * k, 28 * k, -0.5, k);
      if (p) return p === 2 ? trunk : (x + y) % 3 === 0 ? leafD : leaf;
      const q = ((x - cx) / (30 * k)) ** 2 + ((y - hz - 1) / (7 * k)) ** 2;
      if (y <= hz + 1 && q <= 1) return q > 0.7 || rnd(x, y) > 0.92 ? sandD : sand;
      if (y < hz) return null;
      const d = y - hz;
      if (d < 2 && Math.abs(x - cx) < 34 * k && (x + (G.step >> 2)) % 4 < 2) return WHITE;
      if (d % 3 === 1 && (x + d * 4 + (G.step >> 1)) % 13 < 5) return seaL;
      return d > 6 * k ? seaD : sea;
    };
  }],
  waterfall: ['Waterfall', (G) => {
    const rock = C('#4a4266'), rockD = C('#2a2440'), moss = C('#3fae56'), mossD = C('#2a7a4a'), w1 = C('#f4fbff'), w2 = C('#8fd8ff'), w3 = C('#3a9ae0'), pool = C('#1f6ab8'), k = G.GH / 90;
    const lip = G.GH * 0.26, poolY = Math.round(G.GH * 0.84);
    return (x, y) => {
      const left = G.GW * 0.36 + rnd(Math.floor(y / 4), 241) * 5 * k - (y > poolY ? (y - poolY) * 1.5 : 0), right = G.GW * 0.64 - rnd(Math.floor(y / 4), 242) * 5 * k + (y > poolY ? (y - poolY) * 1.5 : 0);
      const side = x < left ? -1 : x > right ? 1 : 0;
      if (side) {
        const top = lip - 8 * k + ridge(x, 243, 12, true) * 6 * k - Math.abs(x - G.GW / 2) * 0.12;
        if (y < top) return null;
        if (y - top < 3 * k) return y - top < 1.5 || rnd(x, y) > 0.7 ? moss : mossD;
        return rnd(Math.floor(x / (6 * k) + Math.floor(y / (4 * k)) * 0.5), Math.floor(y / (4 * k)) + 245) > 0.62 || rnd(x, y) > 0.93 ? rockD : rock;
      }
      if (y < lip) return null;
      if (y >= poolY) { const d = Math.hypot((x - G.GW / 2) / 2.2, y - poolY); return (Math.floor(d - G.step * 0.25) % 5 + 5) % 5 < 2 ? w2 : pool; }
      if (y > poolY - 5 * k && rnd(x + G.step, y) > 0.55) return w1;
      const v = ((y - G.step * 1.5 + rnd(x, 244) * 30) % 9 + 9) % 9;
      return v < 2 ? w1 : v < 5 ? w2 : w3;
    };
  }],
  // ---- More nature ----
  autumn: ['Autumn woods', (G) => {
    const k = G.GH / 90, base = Math.round(G.GH * 0.86), cols = [C('#ffb347'), C('#ff7a3a'), C('#e0404a'), C('#ffd23f')], trunk = C('#4a2a22'), ground = C('#7a3a22'), far = mix(C('#d8703a'), G.bottom, 0.5);
    const tree = (x, y, gap, seed, hmin, hmax, b) => {
      const i = Math.round(x / gap);
      for (const j of [i - 1, i, i + 1]) {
        const cx = j * gap + (rnd(j, seed) - 0.5) * gap * 0.5, h = (hmin + rnd(j, seed + 1) * (hmax - hmin)) * k, r = h * 0.4, cy = b - h + r * 0.4, sway = Math.round(Math.sin(G.step * 0.08 + j) * k * 0.6);
        for (const [ox, oy, rr] of [[0, -0.3, 1], [-0.75, 0.3, 0.72], [0.75, 0.25, 0.78]]) if (inDisc(x, y, cx + ox * r + sway, cy + oy * r, r * rr)) return 1 + ((j % 4) + 4) % 4 + (y < cy + oy * r - r * rr * 0.3 ? 0 : 10);
        if (Math.abs(x - cx) < 1.3 * k && y > cy && y < b) return -1;
      }
      return 0;
    };
    return (x, y) => {
      if (y >= base) return rnd(x, y) > 0.8 ? cols[(x + y) % 4] : ground;
      // Leaves coming down.
      const lf = Math.floor(x / (7 * k)), ly = ((G.step * (0.5 + rnd(lf, 421) * 0.6) * k + rnd(lf, 422) * G.GH) % G.GH), lx = lf * 7 * k + 3 * k + Math.sin(G.step * 0.15 + lf) * 2 * k;
      if (rnd(lf, 423) > 0.5 && Math.abs(x - lx) < k * 0.8 && Math.abs(y - ly) < k * 0.8) return cols[lf % 4];
      const t = tree(x, y, 30 * k, 424, 34, 52, base);
      if (t) return t < 0 ? trunk : t > 10 ? mix(cols[t - 11], BLACK, 0.22) : cols[t - 1];
      return tree(x, y, 19 * k, 427, 18, 30, base) ? far : null;
    };
  }],
  bamboo: ['Bamboo grove', (G) => {
    const k = G.GH / 90, near = C('#2f9a52'), nearL = C('#6adf6a'), nearD = C('#1c6a38'), far = mix(C('#5ab878'), G.bottom, 0.45), node = C('#14532d'), ground = C('#143a22');
    const stalk = (x, y, gap, w, seed, lean) => {
      const i = Math.round(x / gap);
      for (const j of [i - 1, i, i + 1]) {
        if (rnd(j, seed + 2) < 0.25) continue;
        const cx = j * gap + (rnd(j, seed) - 0.5) * gap * 0.7 + Math.sin(G.step * 0.05 + j * 1.7) * (G.GH - y) * lean, dx = x - cx;
        if (Math.abs(dx) <= w) return Math.floor((y + rnd(j, seed + 1) * 40) / (9 * k)) !== Math.floor((y + rnd(j, seed + 1) * 40 - 1) / (9 * k)) ? 3 : dx < -w * 0.3 ? 2 : 1;
        // Short leaves off each joint.
        const seg = Math.floor((y + rnd(j, seed + 1) * 40) / (9 * k)), side = (seg + j) % 2 ? 1 : -1, ly = (y + rnd(j, seed + 1) * 40) - seg * 9 * k;
        if (rnd(j + seg, seed + 3) > 0.55 && dx * side > w && dx * side < w + 6 * k && Math.abs(ly - (dx * side - w) * 0.6) < 0.8 * k) return 2;
      }
      return 0;
    };
    return (x, y) => {
      if (y >= G.GH * 0.94) return ground;
      const n = stalk(x, y, 26 * k, 1.8 * k, 431, 0.012);
      if (n) return n === 3 ? node : n === 2 ? nearL : near;
      const m = stalk(x, y, 11 * k, 0.9 * k, 435, 0.006);
      return m ? (m === 3 ? nearD : far) : null;
    };
  }],
  blossom: ['Cherry blossom', (G) => {
    const k = G.GH / 90, base = Math.round(G.GH * 0.84), p1 = C('#ffc9e0'), p2 = C('#ff9ac0'), p3 = C('#e86a9a'), trunk = C('#3a2230'), grass = C('#6fd06a'), grassD = C('#3fae56');
    const T = [[0.2, 46], [0.78, 54], [0.5, 30]];
    return (x, y) => {
      const g = base - ridge(x, 441, 50, true) * 6 * k;
      if (y >= g) return rnd(x, y) > 0.9 ? p1 : y - g < 2 ? grass : grassD;
      for (const L of [0, 40, 80]) {
        const pf = Math.floor(x / (6 * k)) + L * 100, py = ((G.step * (0.35 + rnd(pf, 442) * 0.5) * k + rnd(pf, 443) * G.GH) % G.GH), px = (pf - L * 100) * 6 * k + 3 * k + Math.sin(G.step * 0.1 + pf) * 3 * k;
        if (rnd(pf, 444) > 0.35 && Math.abs(x - px) < k * 0.8 && Math.abs(y - py) < k * 0.6) return L ? p2 : p1;
      }
      // Grass blades lean with the wind.
      const gu = g - y;
      if (gu > 0 && gu <= (1 + rnd(x - (gu > k ? Math.round(Math.sin(G.step * 0.1 + x * 0.06)) : 0), 446) * 3) * k) return grass;
      for (let n = 0; n < T.length; n++) {
        const [fx, hh] = T[n], cx = fx * G.GW, h = hh * k, gy = base - ridge(cx, 441, 50, true) * 6 * k, up = gy - y, r = h * 0.38;
        for (const [ox, oy, rr] of [[0, 1, 1], [-0.9, 0.75, 0.8], [0.95, 0.8, 0.85], [-0.45, 1.35, 0.7], [0.5, 1.3, 0.7]]) {
          const bx = cx + ox * r + Math.sin(G.step * 0.07 + n * 2 + oy * 3) * 1.3 * k, by = gy - h * 0.55 - oy * r * 0.6;
          if (inDisc(x, y, bx, by, r * rr)) return rnd(Math.floor(x / k), Math.floor(y / k) + 445) > 0.8 ? p3 : y < by - r * rr * 0.2 ? p1 : p2;
        }
        if (up > 0 && up < h * 0.7 && Math.abs(x - cx - Math.sin(up / (9 * k) + n) * 2 * k) < (2.4 - up / (h * 0.5)) * k + 0.8) return trunk;
        if (up > h * 0.3 && up < h * 0.8 && (Math.abs(x - cx - (up - h * 0.3) * 0.9) < 0.9 * k || Math.abs(x - cx + (up - h * 0.3) * 0.8) < 0.9 * k)) return trunk;
      }
      return null;
    };
  }],
  sunflowers: ['Sunflower field', (G) => {
    const k = G.GH / 90, petal = C('#ffd23f'), petalD = C('#f0a020'), seed = C('#5a3a1a'), stem = C('#2f8f4e'), leaf = C('#3fae56'), fieldA = C('#e8c030'), fieldB = C('#5aa84a'), soil = C('#2a5a30'), hz = Math.round(G.GH * 0.6);
    return (x, y) => {
      const gap = 24 * k, i = Math.round(x / gap);
      for (const j of [i - 1, i, i + 1]) {
        const cx = j * gap + (rnd(j, 451) - 0.5) * 8 * k, h = (26 + rnd(j, 452) * 14) * k, sway = Math.round(Math.sin(G.step * 0.07 + j * 1.3) * 1.5 * k), hx = cx + sway, hy = G.GH - h, d = Math.hypot(x - hx, y - hy);
        if (d <= 3.2 * k) return (Math.floor(x / k) + Math.floor(y / k)) % 2 ? seed : mix(seed, BLACK, 0.3);
        if (d <= 6.5 * k) return Math.floor(((Math.atan2(y - hy, x - hx) + Math.PI) / (Math.PI * 2)) * 14) % 2 ? petal : petalD;
        const up = G.GH - y;
        if (up < h && Math.abs(x - cx - sway * (up / h)) < 0.9 * k) return stem;
        for (const [lu, s] of [[0.35, 1], [0.55, -1]]) { const ldx = (x - cx) * s, ldy = up - h * lu; if (ldx > 0 && ldx < 7 * k && Math.abs(ldy - ldx * 0.3) < (1 - Math.abs(ldx - 3.5 * k) / (3.5 * k)) * 2 * k + 0.5) return leaf; }
      }
      if (y < hz) return y >= hz - (2 + ridge(x, 453, 9, true) * 4) * k ? soil : null;
      const d = y - hz + 1;
      return (Math.floor(((x - G.GW / 2) / d) * 3) + Math.floor(50 / d)) % 2 ? (rnd(x, y) > 0.55 ? fieldA : fieldB) : fieldB;
    };
  }],
  wheat: ['Wheat field', (G) => {
    const k = G.GH / 90, a = C('#f2d060'), b = C('#d8a838'), c = C('#a87a28'), far = mix(C('#8ab85a'), G.bottom, 0.35), mill = C('#f4f0e8'), millD = C('#b8b0a0'), roof = C('#a83a2a'), blade = C('#5a3a2a');
    const mx = G.GW * 0.74, my = G.GH * 0.42;
    return (x, y) => {
      const top = G.GH * 0.66 + Math.sin(x / (9 * k) + G.step * 0.12) * 1.5 * k + Math.sin(x / (3 * k) - G.step * 0.2) * 0.8 * k;
      if (y >= top) { const d = y - top, col = Math.floor((x + Math.sin(y / (5 * k) + G.step * 0.12) * 2 * k) / (2 * k)); return d < 2 * k ? (col % 2 ? a : b) : rnd(col, Math.floor(y / (3 * k)) + 461) > 0.7 ? c : col % 3 ? b : a; }
      // The windmill: its sails turn.
      const dx = x - mx, dy = y - my, r = Math.hypot(dx, dy);
      if (r < 24 * k) { const ang = Math.atan2(dy, dx) - G.step * 0.04, q = ((ang % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); if (r < 1.8 * k) return blade; if (q < 0.1 || (q < 0.42 && r > 6 * k && (Math.floor(r / (2 * k)) % 2 === 0 || q > 0.36))) return q < 0.1 ? blade : mill; }
      if (y > my - 6 * k && y < G.GH * 0.7) { const w = (4 + (y - my + 6 * k) * 0.12 / k) * k; if (Math.abs(dx) <= w) return y < my - 2 * k ? roof : dx > w * 0.3 ? millD : mill; }
      return y >= G.GH * 0.6 - ridge(x, 462, 46, true) * G.GH * 0.1 ? far : null;
    };
  }],
  jungle: ['Jungle', (G) => {
    const k = G.GH / 90, l1 = C('#0f3a22'), l2 = C('#1f6f3f'), l3 = C('#2f9a52'), l4 = C('#6adf6a'), vine = C('#14532d'), flower = C('#ff5d8f'), far = mix(C('#3f9a6a'), G.bottom, 0.4);
    const bush = (x, y, gap, seed, cy, r, amp) => { const i = Math.round(x / gap); for (const j of [i - 1, i, i + 1]) { const bx = j * gap + (rnd(j, seed) - 0.5) * gap * 0.6, by = cy + (rnd(j, seed + 1) - 0.5) * amp, rr = r * (0.7 + rnd(j, seed + 2) * 0.6); if (inDisc(x, y, bx, by, rr)) return y < by - rr * 0.4 ? 2 : 1; } return 0; };
    return (x, y) => {
      const a = bush(x, y, 15 * k, 471, G.GH + 1 * k, 12 * k, 8 * k);
      if (a) return rnd(x, y) > 0.96 ? flower : a === 2 ? l3 : l2;
      const t = bush(x, y, 18 * k, 474, -2 * k, 13 * k, 8 * k);
      if (t) return t === 2 ? l1 : l2;
      // Vines hang from the canopy and sway.
      const vi = Math.round(x / (17 * k)), vx = vi * 17 * k + (rnd(vi, 477) - 0.5) * 9 * k, len = G.GH * (0.3 + rnd(vi, 478) * 0.45), dx = x - vx - Math.sin(y / (11 * k) + G.step * 0.07 + vi) * (y / G.GH) * 5 * k;
      if (y < len) { if (Math.abs(dx) < 0.8 * k) return vine; if (Math.floor(y / (5 * k)) % 2 === 0 && Math.abs(dx) < 2.4 * k && Math.abs((y % (5 * k)) - 2 * k) < 1.2 * k) return l4; }
      const b = bush(x, y, 22 * k, 481, G.GH * 0.8, 17 * k, 14 * k);
      return b ? (b === 2 ? far : mix(far, BLACK, 0.18)) : null;
    };
  }],
  river: ['River valley', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.5), w1 = C('#3a9ae0'), w2 = C('#1f6ab8'), wl = C('#bfeaff'), g1 = C('#6fd06a'), g2 = C('#3fae56'), g3 = C('#2a7a4a'), rock = C('#4a4f8a'), rockD = C('#363a70'), snow = C('#f6f9ff'), leafC = C('#14532d'), trunk = C('#5a3a22');
    return (x, y) => {
      if (y >= hz) {
        const d = y - hz, t = d / (G.GH - hz), cx = G.GW / 2 + Math.sin(t * 4.2 + 0.6) * G.GW * 0.16 * (1 - t * 0.4), w = (1.5 + t * t * 46) * k, dx = x - cx;
        if (Math.abs(dx) <= w) { const flow = (d * 40 / (d + 6 * k) * 3 - G.step * 0.6); return Math.abs(dx) > w - 1.2 * k - t * 2 * k ? wl : (Math.floor(flow + dx / (w + 1) * 2) % 5 + 5) % 5 === 0 && Math.abs(dx) < w * 0.7 ? wl : Math.abs(dx) > w * 0.55 ? w2 : w1; }
        const n = trees(x, y, Math.round(G.GH * (0.62 + rnd(Math.floor(x / (40 * k)), 491) * 0.3)), 40 * k, 492, 12 * k, 22 * k);
        if (n && Math.abs(x - cx) > w + 4 * k) return n === 2 ? trunk : leafC;
        return Math.floor(d / (5 * k)) % 2 ? (rnd(x, y) > 0.9 ? g1 : g2) : rnd(x, y) > 0.93 ? g2 : g3;
      }
      const m = hz - (ridge(x, 493, 17) * 0.75 + ridge(x, 494, 5) * 0.25) * G.GH * 0.36;
      if (y < m) return null;
      return y - m < 3 && m < hz - G.GH * 0.2 ? snow : (ridge(x + 1, 493, 17) * 0.75 + ridge(x + 1, 494, 5) * 0.25) < (ridge(x, 493, 17) * 0.75 + ridge(x, 494, 5) * 0.25) ? rockD : rock;
    };
  }],
  pond: ['Lily pond', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.56), w1 = C('#2a7a9a'), w2 = C('#1c5a7a'), wl = C('#8fd8e8'), pad = C('#3fae56'), padL = C('#6adf6a'), fl = C('#ffb3d9'), flC = C('#ffd23f'), reed = C('#1f6f3f'), cat = C('#6a3a22'), bank = C('#14532d'), bankL = C('#2f9a52');
    const P = [[0.2, 0.74, 9], [0.36, 0.9, 12], [0.55, 0.7, 7], [0.68, 0.86, 10], [0.86, 0.72, 8], [0.45, 0.62, 5]];
    return (x, y) => {
      // Reeds at both sides, in front of everything.
      const ri = Math.round(x / (4 * k)), rx0 = ri * 4 * k, edge = Math.min(rx0, G.GW - rx0) / G.GW;
      if (edge < 0.16 && rnd(ri, 501) > 0.3) { const h = (22 + rnd(ri, 502) * 30) * k * (1 - edge * 3), up = G.GH - y, rx = rx0 + Math.sin(G.step * 0.06 + ri) * (up / h) * 2 * k; if (up < h) { if (up > h - 6 * k && up < h - 1 * k && rnd(ri, 503) > 0.5 && Math.abs(x - rx) < 1.4 * k) return cat; if (Math.abs(x - rx) < 0.7 * k) return reed; } }
      if (y < hz) { const top = hz - (5 + ridge(x, 504, 8, true) * 9) * k; return y >= top ? (y - top < 2 * k ? bankL : bank) : null; }
      for (let n = 0; n < P.length; n++) {
        const [fx, fy, r] = P[n], cx = fx * G.GW + Math.sin(G.step * 0.025 + n * 1.7) * 7 * k, cy = fy * G.GH, q = ((x - cx) / (r * k)) ** 2 + ((y - cy) / (r * k * 0.42)) ** 2;
        if (q <= 1) { if (n % 2 === 0 && inDisc(x, y, cx, cy - k, 2 * k)) return inDisc(x, y, cx, cy - k, 0.9 * k) ? flC : fl; return x - cx > 0 && Math.abs(y - cy) < (x - cx) * 0.25 ? w2 : q > 0.7 ? pad : padL; }
      }
      const d = y - hz;
      for (let n = 0; n < 3; n++) { const t = (G.step * 0.5 + n * 17) % 50, rr = Math.hypot((x - G.GW * (0.28 + n * 0.25)) / 2.4, y - G.GH * (0.8 - n * 0.06)) / k; if (Math.abs(rr - t * 0.5) < 0.6 && t < 34 && (x + y) % 2 === 0) return wl; }
      return d < 3 * k ? w2 : (x + d * 3) % 19 < 4 && d % 4 === 0 ? wl : w1;
    };
  }],
  winter: ['Snowy woods', (G) => {
    const k = G.GH / 90, snow = C('#f6f9ff'), snowS = C('#c8dcf4'), leaf = C('#1f5a4a'), leafD = C('#143a3a'), trunk = C('#4a3222'), far = mix(C('#b8cce8'), G.bottom, 0.4), base = Math.round(G.GH * 0.86);
    return (x, y) => {
      const sf = Math.floor(x / (5 * k)), sy = ((G.step * (0.4 + rnd(sf, 511) * 0.5) * k + rnd(sf, 512) * G.GH) % G.GH);
      if (rnd(sf, 513) > 0.4 && Math.abs(x - sf * 5 * k - 2 * k - Math.sin(G.step * 0.1 + sf) * k) < k * 0.7 && Math.abs(y - sy) < k * 0.7) return snow;
      const g = base - ridge(x, 514, 34, true) * 7 * k;
      if (y >= g) return y - g < 2 * k || rnd(x, y) > 0.9 ? snow : snowS;
      const gap = 24 * k, slot = Math.floor(x / gap);
      for (let j = slot - 1; j <= slot + 1; j++) {
        const cx = j * gap + Math.floor(rnd(j, 515) * gap), h = Math.round((30 + rnd(j, 516) * 30) * k), gy = base - ridge(cx, 514, 34, true) * 7 * k, ft = y - (gy - h), hit = pine((x - cx) / k, ft / k, h / k);
        if (hit) return hit === 2 ? trunk : (ft / k) % 5 < 1.6 || !pine((x - cx) / k, ft / k - 1.5, h / k) ? snow : x > cx ? leafD : leaf;
      }
      return y >= G.GH * 0.72 - ridge(x + 40, 517, 40, true) * G.GH * 0.14 ? far : null;
    };
  }],
  mushrooms: ['Mushroom forest', (G) => {
    const k = G.GH / 90, stem = C('#f4e8d8'), stemD = C('#c8b0a0'), caps = [C('#e84a5a'), C('#9a5aff'), C('#ff8a2a'), C('#3ad8c8')], spot = C('#fff7e8'), ground = C('#1c1440'), moss = C('#2a7a5a'), glow = C('#7dffb0');
    const M = [[0.16, 50, 22], [0.44, 30, 14], [0.7, 62, 26], [0.9, 26, 12], [0.3, 16, 8], [0.58, 14, 7]];
    return (x, y) => {
      const base = G.GH * 0.88 - ridge(x, 521, 30, true) * 4 * k;
      if (y >= base) return y - base < 1.5 * k ? moss : ground;
      for (let n = 0; n < M.length; n++) {
        const [fx, hh, ww] = M[n], cx = fx * G.GW, h = hh * k, w = ww * k, gy = G.GH * 0.88, up = gy - y, dx = x - cx, cu = up - h;
        if (cu >= 0 && cu < w * 0.6 && (dx / w) ** 2 + (cu / (w * 0.6)) ** 2 <= 1) {
          const c = caps[n % 4];
          for (let s = 0; s < 5; s++) if (inDisc(x, y, cx + (rnd(n, s + 522) - 0.5) * w * 1.5, gy - h - (0.15 + rnd(n, s + 527) * 0.35) * w, (0.08 + rnd(n, s + 532) * 0.07) * w)) return (G.step + n * 5 + s * 3) % 30 < 6 ? glow : spot;
          return cu < 1.5 * k ? mix(c, BLACK, 0.4) : dx > w * 0.35 ? mix(c, BLACK, 0.2) : c;
        }
        if (up > 0 && up <= h && Math.abs(dx) <= w * (0.13 + 0.07 * (1 - up / h))) return up > h - 3 * k && Math.floor(x / k) % 2 ? stemD : dx > w * 0.04 ? stemD : stem;
      }
      const ff = Math.floor(x / (9 * k)), fy = G.GH * (0.2 + rnd(ff, 541) * 0.5) + Math.sin(G.step * 0.08 + ff) * 3 * k;
      return rnd(ff, 542) > 0.6 && (G.step + ff * 7) % 20 < 12 && Math.abs(x - ff * 9 * k - 4 * k) < k * 0.7 && Math.abs(y - fy) < k * 0.7 ? glow : null;
    };
  }],
  northern: ['Northern lights', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.7), cols = [C('#7dffb0'), C('#3ad8c8'), C('#9a5aff')], dark = C('#07101c'), lake = C('#0f2a4a'), snow = C('#c8dcf4');
    const curtain = (x, y) => {
      for (let n = 0; n < 3; n++) {
        const baseY = G.GH * (0.26 + n * 0.12) + Math.sin(x / (26 * k) + n * 2 + G.step * 0.03) * 9 * k + Math.sin(x / (9 * k) - G.step * 0.05) * 3 * k, up = baseY - y, len = (18 + ridge(x + G.step * 0.4, 551 + n, 7, true) * 26) * k;
        if (up >= 0 && up < len && BAYER[y & 3][x & 3] / 16 >= up / len - 0.1 && Math.floor(x / k) % 2 === 0) return cols[(n + (up > len * 0.5 ? 1 : 0)) % 3];
        if (up >= -1.5 * k && up < 0) return cols[n];
      }
      return null;
    };
    return (x, y) => {
      const tl = hz - trees(x, hz - 1, hz, 9, 554, 7 * k, 18 * k);
      if (y < hz) { if (trees(x, y, hz, 9 * k, 554, 7 * k, 18 * k)) return dark; return y >= hz - (1 + ridge(x, 555, 20, true) * 3) * k ? snow : curtain(x, y); }
      const d = y - hz, c = curtain(x + ((d >> 1) % 2 ? 1 : -1), hz - d * 1.6);
      return c && d % 2 === 0 ? mix(c, lake, 0.45) : tl && d < 3 ? dark : lake;
    };
  }],

  // ---- More beach and water ----
  pier: ['Pier at sunset', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.58), cx = G.GW / 2, sun = [C('#fff7a8'), C('#ffd23f'), C('#ff9f43'), C('#ff6a4d')], sea = C('#3a2a7a'), seaL = C('#ff9f43'), plank = C('#8a5a3a'), plankL = C('#b07a4a'), plankD = C('#4a2a22'), post = C('#2a1a22'), lamp = C('#fff7a8');
    return (x, y) => {
      if (y >= hz) {
        const d = y - hz, t = d / (G.GH - hz), half = (2 + t * 46) * k, dx = x - cx;
        for (const s of [-1, 1]) for (const pt of [0.12, 0.3, 0.62]) { const pd = pt * (G.GH - hz), px = cx + s * (2 + pt * 46) * k, ph = (4 + pt * 16) * k, py = hz + pd; if (Math.abs(x - px) < (0.5 + pt * 1.6) * k && y <= py + 2 && y > py - ph) return y < py - ph + (1 + pt * 2) * k ? lamp : post; }
        if (Math.abs(dx) <= half) return Math.abs(dx) > half - (0.5 + t * 1.5) * k ? plankD : Math.floor(40 / (d / k + 2) * 3) % 2 ? plank : plankL;
        return d % 2 === 0 && Math.abs(dx) < G.GH * 0.22 - d * 0.4 + ((x + (G.step >> 1)) % 3) * k ? seaL : (x + d * 3 + (G.step >> 2)) % 17 < 3 && d % 3 === 0 ? seaL : sea;
      }
      for (const s of [-1, 1]) for (const pt of [0.12, 0.3, 0.62]) { const px = cx + s * (2 + pt * 46) * k, ph = (4 + pt * 16) * k, py = hz + pt * (G.GH - hz); if (Math.abs(x - px) < (0.5 + pt * 1.6) * k && y > py - ph) return y < py - ph + (1 + pt * 2) * k ? lamp : post; }
      const r = G.GH * 0.24;
      return inDisc(x, y, cx, hz, r) ? sun[Math.min(3, Math.floor(((y - (hz - r)) / r) * 4))] : null;
    };
  }],
  reef: ['Coral reef', (G) => {
    const k = G.GH / 90, bands = ['#3ac8e8', '#1f9ad8', '#1560b0', '#0f3a7a'].map(C), sand = C('#f2d8a0'), sandD = C('#d8b878'), corals = [C('#ff6a8a'), C('#ff9f43'), C('#c86aff'), C('#ffd23f')], weed = C('#2f9a52'), fishA = C('#ffd23f'), fishB = C('#ff7a3a'), ray = C('#8fe8ff'), bub = C('#d8f4ff');
    return (x, y) => {
      const base = G.GH * 0.86 - ridge(x, 561, 30, true) * 5 * k;
      if (y >= base) return y - base < 1.5 * k ? sand : rnd(x, y) > 0.92 ? sand : sandD;
      if (bubbles(x, y, G, 562, k)) return bub;
      const f = fish(x, y, G, 7, 566, k);
      if (f) return f % 2 ? fishA : fishB;
      const gap = 21 * k, i = Math.round(x / gap);
      for (const j of [i - 1, i, i + 1]) {
        const cx = j * gap + (rnd(j, 571) - 0.5) * 9 * k, by = G.GH * 0.86 - ridge(cx, 561, 30, true) * 5 * k, up = by - y, kind = Math.floor(rnd(j, 572) * 3), h = (10 + rnd(j, 573) * 16) * k, col = corals[((j % 4) + 4) % 4], dx = x - cx;
        if (up < 0 || up > h) continue;
        if (kind === 0) { if (Math.abs(dx) < 1.2 * k || (up > h * 0.3 && Math.abs(Math.abs(dx) - (up - h * 0.3) * 0.7) < 1.2 * k) || (up > h * 0.55 && Math.abs(Math.abs(dx) - (up - h * 0.55) * 0.3) < 1.1 * k)) return dx > 0 ? mix(col, BLACK, 0.2) : col; }
        else if (kind === 1) { if ((dx / (h * 0.55)) ** 2 + ((up - h * 0.35) / (h * 0.35)) ** 2 <= 1) return (Math.floor(x / (2 * k)) + Math.floor(y / (2 * k))) % 2 ? col : mix(col, BLACK, 0.22); }
        else if (Math.abs(dx - Math.sin(up / (5 * k) + G.step * 0.09 + j) * (up / h) * 3 * k) < 1.1 * k) return weed;
      }
      return rays(x, y, G) ? ray : sea(x, y, G, bands);
    };
  }],
  seastacks: ['Sea stacks', (G) => {
    // Rock towers standing in the sea: smooth outlines, a lit side and a shadow side, strata lines,
    // grass caps, pale stacks far off, foam round each foot and a dark reflection under it.
    const k = G.GH / 90, hz = Math.round(G.GH * 0.66), sea1 = C('#3f92e6'), sea2 = C('#1f78d6'), sea3 = C('#0f4fa8'), seaR = C('#0a3a80'), foam = WHITE;
    const rockL = C('#a4929a'), rock = C('#6c5a6c'), rockD = C('#42324a'), rockDD = C('#2a1e32'), grassL = C('#7ad46a'), grass = C('#3fae56'), far = C('#8fb8f0'), farD = C('#78a2e0'), bird = C('#1c1830');
    const R = [[0.2, 44, 12, 0], [0.41, 22, 6, 0], [0.7, 52, 15, 1], [0.92, 30, 8, 0]], F = [[0.05, 15, 6], [0.55, 20, 7], [0.82, 11, 5]];
    const wide = (fx, hh, ww, up) => { const h = hh * k, t = Math.max(0, up) / h; return ww * k * (1 - t * 0.42) * (t > 0.9 ? 1 - (t - 0.9) * 4 : 1) + (ridge(up + fx * 300, 341, 9 * k, true) - 0.5) * 3.5 * k; };
    return (x, y) => {
      for (let n = 0; n < 4; n++) { const bx = ((G.GW * (0.2 + n * 0.23) + G.step * (0.3 + n * 0.1) * k) % (G.GW * 1.1)) - 8 * k, by = G.GH * (0.12 + (n % 3) * 0.07), dx = Math.abs(x - bx), flap = (G.step + n * 3) % 8 < 4 ? 1 : -1; if (dx < 3.5 * k && Math.abs(y - by + flap * dx * 0.5) < 0.7 * k) return bird; }
      const up = hz - y;
      for (const [fx, hh, ww, arch] of R) {
        const cx = fx * G.GW, h = hh * k, dx = x - cx, w = wide(fx, hh, ww, up);
        if (up >= -1.5 * k && up < h && Math.abs(dx) <= w) {
          if (arch && up < h * 0.4 && ((dx + 2 * k) / (5.5 * k)) ** 2 + (up / (h * 0.4)) ** 2 < 1) { if (((dx + 2 * k) / (5.5 * k)) ** 2 + (up / (h * 0.4)) ** 2 > 0.72 && dx < -2 * k) return rockDD; break; }
          if (up > h - 2.5 * k) return dx < 0 ? grassL : grass;
          if (up > h - 5 * k && Math.floor((x + fx * 40) / (2 * k)) % 3 === 0) return grass;
          const line = Math.floor((up + dx * 0.2) / (8 * k)) !== Math.floor((up + dx * 0.2 - k) / (8 * k));
          const tone = dx < -w * 0.35 ? 0 : dx > w * 0.2 ? 2 : 1;
          return [line ? rock : rockL, line ? rockD : rock, line ? rockDD : rockD][tone];
        }
        const w0 = ww * k + 3 * k;
        if (up < 0 && up > -2.2 * k && Math.abs(dx) < w0 + ((G.step >> 3) % 2) * k) return (Math.floor(x / k) + (G.step >> 2)) % 4 ? foam : sea1;
        if (up <= -2.2 * k && up > -h * 0.28 && Math.abs(dx) < ww * k * 0.8 && Math.floor(-up / k) % 2 === 0) return seaR;
      }
      if (y < hz) { for (const [fx, hh, ww] of F) { const dx = x - fx * G.GW; if (up < hh * k && Math.abs(dx) <= wide(fx + 0.5, hh, ww, up)) return dx > 0 ? farD : far; } return null; }
      const d = (y - hz) / k;
      if ((Math.floor(x / k) + Math.floor(d) * 3 + (G.step >> 2)) % 17 < 4 && Math.floor(d) % 3 === 0) return d < 8 ? foam : sea1;
      return d < 2.5 ? sea1 : d < 12 ? sea2 : sea3;
    };
  }],
  sails: ['Sailboats', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.62), sea1 = C('#2a8ad8'), sea2 = C('#1560b0'), glint = C('#bfeaff'), hull = C('#5a3a2a'), hullL = C('#f4f0e8'), mast = C('#3a2a22'), sunA = C('#fff7c8');
    const B = [[0.24, 1.7, '#ffffff', 0.12], [0.62, 1.1, '#ff5a6a', 0.2], [0.86, 0.7, '#ffd23f', 0.3], [0.45, 0.5, '#ffffff', 0.38]];
    return (x, y) => {
      for (let n = 0; n < B.length; n++) {
        const [fx, s, sc, sp] = B[n], u = k * s, bx = ((fx * G.GW + G.step * sp * 0.25 * k) % (G.GW + 40 * k)) - 20 * k, by = hz + (6 + s * 14) * k + Math.round(Math.sin(G.step * 0.12 + n * 2) * u * 0.7), dx = x - bx, up = by - y;
        if (up >= 0 && up < 3.5 * u && Math.abs(dx) <= 9 * u - (3.5 * u - up) * 0.9) return up > 2.3 * u ? hullL : hull;
        if (up >= 3.5 * u && up < 26 * u && Math.abs(dx) < 0.5 * u) return mast;
        if (up >= 5 * u && up < 25 * u && dx > 0.5 * u && dx < (25 * u - up) * 0.55) return Math.floor(up / (4 * u)) % 2 ? C(sc) : mix(C(sc), BLACK, 0.12);
        if (up >= 6 * u && up < 21 * u && dx < -0.5 * u && dx > -(21 * u - up) * 0.4) return mix(C(sc), BLACK, 0.2);
      }
      if (y < hz) return inDisc(x, y, G.GW * 0.78, G.GH * 0.2, 7 * k) ? sunA : null;
      const d = y - hz, wave = Math.sin(x / (8 * k) + d * 0.5 + G.step * 0.15);
      return d % (4 * Math.round(k)) === 0 && wave > 0.3 ? glint : d < 5 * k ? sea1 : sea2;
    };
  }],
  surf: ['Big surf', (G) => {
    const k = G.GH / 90, face = [C('#7fe8e0'), C('#3ac8d8'), C('#1f9ad8'), C('#1560b0')], foam = WHITE, foamS = C('#c8f0ff'), sand = C('#f2d8a0');
    return (x, y) => {
      if (y >= G.GH * 0.93 + Math.sin(x / (14 * k) + G.step * 0.1) * 1.5 * k) return sand;
      // One big swell rising to the right; its crest breathes and throws spray.
      const t = Math.max(0, Math.min(1, (x - G.GW * 0.08) / (G.GW * 0.95))), crest = G.GH * 0.86 - Math.sin(t * Math.PI * 0.62) * G.GH * (0.6 + Math.sin(G.step * 0.06) * 0.03);
      if (y >= crest && t > 0) {
        const d = y - crest;
        if (d < (2.5 + Math.sin(x / (5 * k) + G.step * 0.3) * 1.5) * k) return foam;
        const stripe = Math.floor((d + x * 0.5 - G.step * 1.1) / (5 * k));
        return ((stripe % 4) + 4) % 4 === 0 ? foamS : face[Math.min(3, Math.floor(d / (G.GH * 0.16)))];
      }
      if (t > 0.1 && crest - y < 7 * k && rnd(Math.floor((x + G.step * 1.5 * k) / k), Math.floor((y + G.step * 0.8 * k) / k) + 611) > 0.9 - t * 0.12) return foam;
      if (y >= G.GH * 0.8) { const d = y - G.GH * 0.8; return swell(x, d, G, k) ? foam : face[2]; }
      return null;
    };
  }],
  huts: ['Lagoon huts', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.56), w1 = C('#3ad8c8'), w2 = C('#1faeb0'), wl = C('#c8fff0'), wood = C('#8a5a3a'), woodD = C('#4a2a22'), thatch = C('#d8a84a'), thatchD = C('#a87a28'), wall = C('#f2d8a0'), door = C('#4a2a22'), isle = C('#2f9a52'), leaf = C('#1f6f3f'), trunk = C('#6a4a2a');
    const deck = hz + 9 * k, H = [0.3, 0.52, 0.74];
    return (x, y) => {
      const p = palm(x, y, G.GW * 0.07, G.GH * 0.98, 58 * k, 0.5, k);
      if (p) return p === 2 ? trunk : leaf;
      for (const fx of H) {
        const cx = fx * G.GW, dx = x - cx, up = deck - y;
        if (up >= 12 * k && up < 24 * k && Math.abs(dx) <= (24 * k - up) * 1.15) return Math.floor(up / (2 * k)) % 2 ? thatch : thatchD;
        if (up >= 0 && up < 12 * k && Math.abs(dx) <= 9 * k) return Math.abs(dx) < 2 * k && up < 8 * k ? door : Math.abs(Math.abs(dx) - 5.5 * k) < 1.5 * k && up > 5 * k && up < 9 * k ? C('#8fd8ff') : wall;
      }
      if (y >= deck && y < deck + 2 * k && x > G.GW * 0.18 && x < G.GW * 0.86) return wood;
      if (y >= deck + 2 * k && y < deck + 12 * k && x > G.GW * 0.18 && x < G.GW * 0.86 && Math.floor(x / (9 * k)) !== Math.floor((x - 1.5 * k) / (9 * k))) return woodD;
      if (y < hz) { const ix = (x - G.GW * 0.86) / (G.GW * 0.12); return Math.abs(ix) < 1 && y >= hz - (1 - ix * ix) * 7 * k ? isle : null; }
      const d = y - hz;
      if (d > 11 * k && d < 30 * k) for (const fx of H) if (Math.abs(x - fx * G.GW + Math.sin(d / 2 + G.step * 0.2) * k) < 8 * k && d % 2 === 0) return mix(thatch, w2, 0.55);
      return swell(x, d, G, k) ? wl : d < 6 * k ? w1 : w2;
    };
  }],
  kelp: ['Kelp forest', (G) => {
    const k = G.GH / 90, bands = ['#3ad8b8', '#1fa89a', '#14707a', '#0a3a4a'].map(C), kelpA = C('#2a7a3a'), kelpB = C('#5aae4a'), kelpD = C('#143a2a'), ray = C('#a8fff0'), bub = C('#d8fff4'), fishC = C('#ffb347'), floor = C('#0a2a2a');
    const strand = (x, y, gap, seed, w, col, colL) => {
      const i = Math.round(x / gap);
      for (const j of [i - 1, i, i + 1]) {
        const h = G.GH * (0.55 + rnd(j, seed + 1) * 0.5), up = G.GH - y;
        if (up > h) continue;
        const cx = j * gap + (rnd(j, seed) - 0.5) * gap * 0.6 + Math.sin(up / (12 * k) + G.step * 0.06 + j) * (up / G.GH) * 9 * k, dx = x - cx;
        if (Math.abs(dx) < w) return col;
        const seg = Math.floor(up / (7 * k)), s = (seg + j) % 2 ? 1 : -1, lu = up - seg * 7 * k;
        if (dx * s > 0 && dx * s < 5 * w && Math.abs(lu - 3.5 * k) < (1 - dx * s / (5 * w)) * 2.4 * k) return colL;
      }
      return null;
    };
    return (x, y) => {
      if (y >= G.GH * 0.96) return floor;
      const n = strand(x, y, 30 * k, 581, 1.3 * k, kelpA, kelpB);
      if (n) return n;
      if (bubbles(x, y, G, 584, k)) return bub;
      if (fish(x, y, G, 6, 588, k)) return fishC;
      const m = strand(x, y, 17 * k, 592, 0.8 * k, kelpD, kelpD);
      return m || (rays(x, y, G) ? ray : sea(x, y, G, bands));
    };
  }],
  moonbeach: ['Moonlit beach', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.5), moon = C('#fff6d8'), moonD = C('#e0cfa0'), sea1 = C('#1a2a6a'), sea2 = C('#101a4a'), path = C('#d8e0ff'), foam = C('#e8f0ff'), wet = C('#3a3a6a'), sand = C('#5a5a8a'), sandD = C('#4a4a78'), dark = C('#080818'), mx = G.GW * 0.6, my = G.GH * 0.2, mr = G.GH * 0.09;
    return (x, y) => {
      if (palm(x, y, G.GW * 0.9, G.GH * 0.99, 56 * k, -0.5, k) || palm(x, y, G.GW * 0.99, G.GH * 0.99, 38 * k, -0.35, k)) return dark;
      if (y < hz) return inDisc(x, y, mx, my, mr) ? (inDisc(x, y, mx - mr * 0.3, my + mr * 0.2, mr * 0.22) || inDisc(x, y, mx + mr * 0.35, my - mr * 0.3, mr * 0.15) ? moonD : moon) : null;
      const reach = G.GH * (0.76 + 0.05 * Math.sin(G.step * 0.1)) + Math.sin(x / (10 * k) + G.step * 0.05) * 2 * k, high = G.GH * 0.82 + Math.sin(x / (10 * k)) * 2 * k;
      if (y < reach - 1.5 * k) { const d = y - hz; return d % 2 === 0 && Math.abs(x - mx) < (1.5 + d * 0.6) * k + ((x + (G.step >> 1)) % 3) * k && (x + d * 3 + (G.step >> 1)) % 5 < 2 ? path : d < (reach - hz) * 0.5 ? sea2 : sea1; }
      if (y < reach) return foam;
      return y < high ? wet : rnd(x, y) > 0.94 ? sandD : sand;
    };
  }],
  whale: ['Whale song', (G) => {
    const k = G.GH / 90, bands = ['#2a8ad8', '#1560b0', '#0f3a7a', '#081c4a'].map(C), body = C('#2a3a6a'), bodyD = C('#1a2448'), belly = C('#c8d8f0'), ray = C('#8fd0ff'), bub = C('#d8f4ff'), fishC = C('#8fe8ff');
    return (x, y) => {
      const span = G.GW + 150 * k, wx = span - ((G.step * 0.35 * k + span * 0.42) % span) - 75 * k, wy = G.GH * 0.52 + Math.sin(G.step * 0.04) * 5 * k, dx = x - wx, dy = y - wy;
      // Body, then the tail stalk and flukes trailing to the right.
      const q = (dx / (44 * k)) ** 2 + (dy / (13 * k)) ** 2;
      if (q <= 1) { if (inDisc(x, y, wx - 30 * k, wy - 1 * k, 1.1 * k)) return WHITE; if (dy > 4 * k && dx < 12 * k) return Math.floor((x - wx) / (3 * k)) % 2 && dy > 7 * k ? mix(belly, BLACK, 0.15) : belly; return dy < -6 * k ? mix(body, WHITE, 0.12) : body; }
      if (dx > 36 * k && dx < 66 * k) { const t = (dx - 36 * k) / (30 * k), wag = Math.sin(G.step * 0.12) * t * 6 * k; if (Math.abs(dy - wag + t * 4 * k) < (8 - t * 6) * k) return bodyD; }
      if (dx >= 62 * k && dx < 74 * k) { const wag = Math.sin(G.step * 0.12) * 6 * k, t = (dx - 62 * k) / (12 * k); if (Math.abs(dy - wag + 4 * k) < (2 + t * 11) * k && Math.abs(dy - wag + 4 * k) > t * 3 * k - 1) return bodyD; }
      if (dx > -14 * k && dx < 2 * k && dy > 8 * k && dy < 24 * k && Math.abs(dx + 6 * k - (dy - 8 * k) * 0.5) < (5 - (dy - 8 * k) / (4 * k)) * k) return bodyD;
      if (bubbles(x, y, G, 601, k)) return bub;
      if (fish(x, y, G, 8, 605, k)) return fishC;
      return rays(x, y, G) ? ray : sea(x, y, G, bands);
    };
  }],

  // ---- More city ----
  neon: ['Neon street', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.62), cx = G.GW / 2, wallA = C('#1a1240'), wallB = C('#241a5a'), road = C('#0e0a24'), signs = [C('#ff4fd8'), C('#3ad8ff'), C('#ffd23f'), C('#7dffb0'), C('#ff7a3a')], win = C('#ffd86a');
    return (x, y) => {
      const dx = x - cx, ax = Math.abs(dx), side = dx < 0 ? 0 : 1;
      // Two rows of buildings run down to a point in the middle.
      const z = ax / (G.GW / 2), roof = hz - z * G.GH * 0.62 - 2 * k, foot = hz + z * G.GH * 0.38;
      if (z > 0.1 && y >= roof && y <= foot) {
        const v = Math.log(z * 10) * 3.2 - G.step * 0.05, depth = Math.floor(v), u = (y - roof) / (foot - roof), row = Math.floor(u * 9), edge = v - depth;
        if (edge < 0.08) return road;
        if (row >= 2 && row <= 6 && rnd(depth + side * 50, 611) > 0.35 && edge > 0.25 && edge < 0.8) { const col = signs[(((depth + side * 2) % 5) + 5) % 5], on = Math.abs(G.step + depth * 5 + side * 3) % 34 > 3; if (row % 2 === 0 || rnd(depth + side * 50, row + 612) > 0.5) return on ? ((Math.floor(u * 36) % 4 === 0) ? mix(col, BLACK, 0.45) : col) : mix(col, BLACK, 0.7); }
        if (row < 2 && Math.floor(u * 36) % 3 === 1 && Math.floor(edge * 8) % 2 && rnd(depth * 9 + Math.floor(edge * 8), Math.floor(u * 36) + side) > 0.5) return win;
        return depth % 2 ? wallA : wallB;
      }
      if (y < hz) return null;
      // Wet road: the signs smear down it.
      const d = y - hz, zz = ax / (d + 1), lane = Math.floor(zz * 2.2);
      if (ax < 1.2 * k + d * 0.02 && Math.floor(60 / (d / k + 2) + G.step * 0.5) % 2) return signs[2];
      // The road rushes at you.
      if (Math.floor(40 / (d / k + 1.5) + G.step * 0.5) % 3 === 0 && ax < d * 2.4) return mix(road, signs[1], 0.16);
      return lane > 0 && lane < 5 && (y + lane) % 3 === 0 && rnd(lane + side * 9, 613) > 0.3 ? mix(signs[(lane + side * 2) % 5], road, 0.55) : road;
    };
  }],
  bridge: ['Big bridge', (G) => {
    const k = G.GH / 90, deck = Math.round(G.GH * 0.62), hz = Math.round(G.GH * 0.78), red = C('#e8503a'), redD = C('#a8302a'), cable = C('#c8402a'), water = C('#1f4fa0'), waterL = C('#6a9af0'), far = mix(C('#2a2a6a'), G.bottom, 0.45), lit = C('#ffd86a'), car = [C('#fff7a8'), C('#ff5a6a')];
    const T = [0.26, 0.74], top = G.GH * 0.14;
    return (x, y) => {
      for (const fx of T) { const tx = fx * G.GW, dx = Math.abs(x - tx); if (y >= top && y < hz + 3 * k && ((dx > 2 * k && dx < 4.5 * k) || (dx <= 2 * k && (Math.floor((y - top) / (11 * k)) !== Math.floor((y - top - 2 * k) / (11 * k))) && y < deck))) return x > tx ? redD : red; }
      if (y >= deck && y < deck + 3.5 * k) { if (y < deck + 1.2 * k) { const cn = Math.floor((x + G.step * 1.2 * k) / (13 * k)), cp = ((x + G.step * 1.2 * k) % (13 * k) + 13 * k) % (13 * k); if (rnd(cn, 621) > 0.45 && cp < 3 * k) return car[cn % 2]; } return y > deck + 2.4 * k ? redD : red; }
      // The main cables sag between the towers; hangers drop from them to the deck.
      const span = (T[1] - T[0]) * G.GW, u = (x - T[0] * G.GW) / span, cy = u >= 0 && u <= 1 ? top + 2 * k + (deck - top - 6 * k) * (1 - (2 * u - 1) ** 2) : u < 0 ? top + 2 * k + (deck - top) * Math.min(1, -u * 2.1) : top + 2 * k + (deck - top) * Math.min(1, (u - 1) * 2.1);
      if (Math.abs(y - cy) < 1 * k && y < deck) return cable;
      if (y > cy && y < deck && Math.floor(x / (7 * k)) !== Math.floor((x - 0.8 * k) / (7 * k))) return cable;
      if (y >= hz) { const d = y - hz; return (x + d * 3 + (G.step >> 2)) % 14 < 4 && d % 3 === 0 ? waterL : water; }
      const sk = Math.floor(x / (8 * k)), st = hz - (4 + rnd(sk, 622) * 16) * k;
      if (y >= st && (x % (8 * k)) < 7 * k) return (x % (2 * k)) < k && Math.floor(y / (3 * k)) % 2 && rnd(x, Math.floor(y / (3 * k))) > 0.6 ? lit : far;
      return null;
    };
  }],
  rooftops: ['Rooftops', (G) => {
    const k = G.GH / 90, b1 = C('#3a2a5a'), b1L = C('#5a4a8a'), b2 = mix(C('#6a5a9a'), G.bottom, 0.4), tank = C('#8a5a3a'), tankD = C('#5a3a2a'), lit = C('#ffd86a'), wire = C('#1a1230'), bird = C('#1a1230'), steam = mix(G.top, WHITE, 0.55);
    return (x, y) => {
      const bw = 34 * k, bi = Math.floor(x / bw), lx = x - bi * bw, top = G.GH * (0.55 + rnd(bi, 631) * 0.25);
      // A washing line sags between the first rooftops.
      const lineY = G.GH * 0.5 + ((x / G.GW - 0.5) ** 2) * -30 * k + 8 * k;
      if (x > G.GW * 0.08 && x < G.GW * 0.92 && y < top) { if (Math.abs(y - lineY) < 0.6 * k) return wire; const ci = Math.floor(x / (9 * k)), cl = x - ci * 9 * k; if (rnd(ci, 632) > 0.45 && cl > 2 * k && cl < 7 * k && y > lineY && y < lineY + (5 + rnd(ci, 633) * 3) * k + Math.sin(G.step * 0.15 + ci) * k) return [C('#ff8fc7'), C('#f4f0e8'), C('#6ad8ff'), C('#ffd23f')][ci % 4]; }
      if (y >= top && lx < bw - 2 * k) {
        if (y - top < 2 * k) return b1L;
        const wx = Math.floor(lx / (5 * k)), wy = Math.floor((y - top) / (6 * k));
        return lx % (5 * k) > 1.5 * k && lx % (5 * k) < 3.5 * k && (y - top) % (6 * k) > 2.5 * k && (y - top) % (6 * k) < 5 * k && rnd(bi * 31 + wx, wy + 634) > 0.45 ? lit : b1;
      }
      // Water tanks, aerials and a chimney with steam.
      const tx = bi * bw + bw * 0.55, up = top - y;
      if (rnd(bi, 635) > 0.4) { if (up > 3 * k && up < 12 * k && Math.abs(x - tx) < 4.5 * k) return x > tx + 1.5 * k ? tankD : tank; if (up >= 12 * k && up < 15 * k && Math.abs(x - tx) < (15 * k - up) * 1.5) return tankD; if (up > 0 && up <= 3 * k && Math.abs(Math.abs(x - tx) - 3.5 * k) < 0.6 * k) return tankD; }
      else { if (up > 0 && up < 14 * k && Math.abs(x - tx) < 0.5 * k) return wire; if (up > 9 * k && up < 13 * k && Math.abs(x - tx) < 3 * k && Math.floor(up / k) % 2 === 0) return wire; }
      const sx = bi * bw + bw * 0.2;
      if (rnd(bi, 636) > 0.5) { if (up > 0 && up < 6 * k && Math.abs(x - sx) < 1.6 * k) return tankD; for (let n = 0; n < 3; n++) { const a = (G.step * 0.35 + n * 8) % 24; if (inDisc(x, y, sx + Math.sin(a / 5 + n) * 3 * k, top - 7 * k - a * k, (1.5 + a / 7) * k) && (a < 16 || (x + y) % 2)) return steam; } }
      for (let n = 0; n < 3; n++) { const bx = ((G.GW * (0.3 + n * 0.3) + G.step * (0.5 + n * 0.1) * k) % (G.GW * 1.1)) - 8 * k, by = G.GH * (0.14 + n * 0.06), dx = Math.abs(x - bx), flap = (G.step + n * 3) % 8 < 4 ? 1 : -1; if (dx < 3 * k && Math.abs(y - by + flap * dx * 0.5) < 0.7 * k) return bird; }
      const fi = Math.floor((x + 13 * k) / (21 * k));
      return y >= G.GH * (0.4 + rnd(fi, 637) * 0.2) ? b2 : null;
    };
  }],
  waterfront: ['Waterfront', (G) => {
    const k = G.GH / 90, hz = Math.round(G.GH * 0.66), near = C('#1a1a44'), far = mix(C('#3a3a8a'), G.bottom, 0.4), lit = C('#ffd86a'), lit2 = C('#7fe0ff'), water = C('#12204a'), beacon = C('#ff5a6a');
    const height = (x) => { const bi = Math.floor(x / (11 * k)), lx = x - bi * 11 * k; return lx > 9.5 * k ? 0 : (10 + rnd(bi, 641) * 34 + (bi % 7 === 3 ? 22 : 0)) * k; };
    return (x, y) => {
      if (y < hz) {
        const h = height(x), up = hz - y, bi = Math.floor(x / (11 * k)), lx = x - bi * 11 * k;
        if (bi % 7 === 3 && Math.abs(lx - 4.7 * k) < 0.5 * k && up >= h && up < h + 8 * k) return up > h + 6.5 * k && (G.step >> 3) % 2 ? beacon : near;
        if (up < h) return lx % (3 * k) >= 1 * k && lx % (3 * k) < 2.2 * k && up % (4 * k) >= 1.5 * k && up % (4 * k) < 3.2 * k && rnd(bi * 53 + Math.floor(lx / (3 * k)), Math.floor(up / (4 * k)) + 642) > 0.42 ? (rnd(bi, Math.floor(up / (4 * k))) > 0.85 ? lit2 : lit) : near;
        const fi = Math.floor((x + 5 * k) / (15 * k));
        return up < (16 + rnd(fi, 643) * 30) * k ? far : null;
      }
      // The lights run down the water in broken streaks.
      const d = y - hz, sx = x + Math.round(Math.sin(d / (2 * k) + G.step * 0.25) * k), h = height(sx), bi = Math.floor(sx / (11 * k)), lx = sx - bi * 11 * k;
      if (d * 1.3 < h && lx % (3 * k) >= 1 * k && lx % (3 * k) < 2.2 * k && d % 2 === 0 && rnd(bi * 53 + Math.floor(lx / (3 * k)), 644) > 0.45) return mix(rnd(bi, 645) > 0.8 ? lit2 : lit, water, 0.35 + d / (G.GH - hz) * 0.5);
      return water;
    };
  }],
  fair: ['Funfair', (G) => {
    const k = G.GH / 90, base = Math.round(G.GH * 0.88), cx = G.GW * 0.32, cy = G.GH * 0.46, R = 30 * k, steel = C('#c8d0e0'), steelD = C('#6a7290'), ground = C('#1c1440'), cols = [C('#ff5d8f'), C('#ffd23f'), C('#3ddc97'), C('#4cc9f0'), C('#b388ff'), C('#ff9f1c')], tentA = C('#e84a5a'), tentB = C('#fff7e8'), bulb = C('#fff7a8');
    return (x, y) => {
      if (y >= base) return ground;
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), turn = G.step * 0.03;
      for (let n = 0; n < 8; n++) { const a = turn + n * Math.PI / 4, gx = cx + Math.cos(a) * R, gy = cy + Math.sin(a) * R + 3 * k; if (Math.abs(x - gx) < 3 * k && y > gy - 1 * k && y < gy + 3.5 * k) return cols[n % 6]; }
      if (r < 2.5 * k) return bulb;
      if (Math.abs(r - R) < 1.1 * k) return Math.floor(((Math.atan2(dy, dx) - turn + 20) / (Math.PI * 2)) * 32) % 2 ? bulb : steel;
      if (r < R) { const q = (((Math.atan2(dy, dx) - turn) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4); if (Math.min(q, Math.PI / 4 - q) * r < 0.7 * k) return steelD; }
      if (y > cy && y < base && Math.abs(Math.abs(dx) - (y - cy) * 0.32) < 1.1 * k) return steelD;
      // A striped big top and a string of bulbs.
      const tx = G.GW * 0.74, tdx = x - tx, up = base - y;
      if (up < 16 * k && Math.abs(tdx) < 26 * k) return Math.floor((tdx + 26 * k) / (6.5 * k)) % 2 ? tentA : tentB;
      if (up >= 16 * k && up < 38 * k && Math.abs(tdx) < (38 * k - up) * 1.25) return Math.floor((tdx / ((38 * k - up) * 1.25) + 1) * 4) % 2 ? tentA : tentB;
      if (up >= 38 * k && up < 46 * k) { if (Math.abs(tdx) < 0.6 * k) return steelD; if (tdx > 0 && tdx < 6 * k && up > 41 * k && up < 45 * k) return cols[1]; }
      const sag = G.GH * 0.2 + Math.sin((x / G.GW) * Math.PI * 3) * 4 * k + (x / G.GW) * 10 * k;
      return Math.abs(y - sag) < 1 * k && Math.floor(x / (5 * k)) !== Math.floor((x - 1.6 * k) / (5 * k)) ? ((Math.floor(x / (5 * k)) + (G.step >> 2)) % 3 ? cols[Math.floor(x / (5 * k)) % 6] : bulb) : null;
    };
  }],

  // ---- Castles and old stones ----
  keep: ['Hilltop castle', (G) => {
    // Three tones a material, in flat bands: light from the upper left, shadow down the right.
    const k = G.GH / 90, cx = Math.round(G.GW * 0.62);
    const far = C('#6f62a8'), far2 = C('#4f4488'), rim = C('#8fd07a'), hillL = C('#4c9a5a'), hill = C('#2f6a44'), hillD = C('#1c4632'), hillDD = C('#12301f'), path = C('#e0c184'), pathD = C('#a8874e');
    const wL = C('#c4c0dc'), w = C('#938fb2'), wD = C('#625d84'), wDD = C('#3a3658'), gate = C('#1a1630'), rL = C('#f07a8a'), r = C('#c84a5a'), rD = C('#862c44'), lit = C('#ffd86a'), flag = C('#ff4d6d'), flagD = C('#b82a4c');
    const pineL = C('#2f8a4c'), pineC = C('#1a5a36'), pineD = C('#0f3a26'), trunk = C('#3a2418');
    const top = (x) => G.GH * 0.97 - G.GH * 0.46 * Math.exp(-(((x - cx) / (G.GW * 0.21)) ** 2)) - ridge(x, 251, 30, true) * 3 * k;
    const base = Math.round(top(cx) + 3 * k);
    const pines = [[-44, 13], [-37, 17], [-30, 12], [26, 14], [33, 18], [41, 13], [49, 16]].map(([o, h]) => { const px = cx + o * k; return { px, h, gnd: top(px) + 2 * k }; });
    const shade = (du, hw) => (du < -hw * 0.45 ? wL : du > hw * 0.3 ? wD : w);
    // a few bricks picked out, one tone down
    const brick = (c, u, up) => (rnd(Math.floor(u / 3) + 90, Math.floor(up / 3)) > 0.86 && Math.floor(up) % 3 === 0 ? (c === wL ? w : c === w ? wD : c) : c);
    // one tower: centre, half width, height, roof height (0 for battlements), window heights
    const tower = (u, up, ox, hw, h, rh, wins) => {
      const du = u - ox;
      if (rh && up >= h && up < h + rh) { const half = (hw + 1.5) * (1 - (up - h) / rh); return Math.abs(du) <= half ? (du < -half * 0.35 ? rL : du > half * 0.2 ? rD : r) : null; }
      if (!rh && up >= h && up < h + 2.5) return Math.abs(du) <= hw && Math.floor((du + hw) / 2.5) % 2 === 0 ? shade(du, hw) : null;
      if (Math.abs(du) > hw || up >= h) return null;
      for (const wy of wins) if (Math.abs(du) < 1.1 && up >= wy && up < wy + 4.5) return up > wy + 3.4 ? wDD : lit;
      if (up > h - 1.6) return rh ? wDD : wD;   // the shadow under the roof
      return brick(shade(du, hw), u, up);
    };
    const castle = (u, up) => {
      if (up < 0) return null;
      let c = tower(u, up, -17, 4.5, 24, 10, [14]) || tower(u, up, 17, 4.5, 29, 10, [18, 8]);
      if (c) return c;
      // the curtain wall and its gate, in front of the keep
      if (Math.abs(u) < 21) {
        if (up >= 11 && up < 13) { if (Math.floor((u + 21) / 2.5) % 2 === 0) return u < -4 ? wL : w; }
        else if (up < 11) {
          if (Math.abs(u) < 3.5 && (up < 5 || inDisc(u, up, 0, 5, 3.5))) return Math.floor(u + 10) % 2 === 0 || Math.floor(up) % 3 === 0 ? wDD : gate;
          if (Math.abs(u) < 4.8 && (up < 5.5 || inDisc(u, up, 0, 5, 4.8))) return wL;   // the arch's stones
          if (up >= 10) return wL;
          if ((u > -12.5 && u < -9) || (u > 7.5 && u < 11) || up < 1.5) return wD;   // shadows the towers throw across it
          return brick(w, u, up);
        }
      }
      c = tower(u, up, 0, 7.5, 36, 0, [24, 15]);
      if (c) return c;
      // the turret behind the keep, and its flag
      const du = u - 4;
      if (up >= 58 && up < 67) {
        if (Math.abs(du) < 0.6) return wDD;
        const fy = up + Math.round(Math.sin(du * 0.9 - G.step * 0.3));
        if (du > 0.6 && du < 7.5 && fy >= 62 && fy < 66.5) return fy < 63.5 ? flagD : flag;
      }
      return tower(u, up, 4, 3, 50, 8, [42]);
    };
    return (x, y) => {
      for (const p of pines) { const hit = pine((x - p.px) / k, (y - (p.gnd - p.h * k)) / k, p.h); if (hit) return hit === 2 ? trunk : x < p.px - 0.5 * k ? pineL : x > p.px + 1.5 * k ? pineD : pineC; }
      const g = top(x), u = (x - cx) / k;
      if (y >= g) {
        const d = (y - g) / k, pc = Math.sin(d / 6) * 9 + d * 0.5;
        if (Math.abs(u - pc) < 1.3 + d * 0.03) return u > pc + 0.5 ? pathD : path;
        if (y > G.GH - (2 + rnd(Math.floor(x / (2 * k)), 258) * 4) * k) return hillDD;   // dark grass close to us
        const tone = u > 30 + d * 0.5 ? 3 : u > 8 + d * 0.25 ? 2 : u < -9 - d * 0.5 ? 0 : 1;
        if (d < 1.5) return tone > 1 ? hill : rim;
        const tuft = rnd(Math.floor(x / (3 * k)), Math.floor(y / (3 * k))) > 0.9 && Math.floor(x / k) % 3 === 0 && Math.floor(y / k) % 3 === 0;
        return [tuft ? rim : hillL, tuft ? hillL : hill, tuft ? hill : hillD, hillDD][tone];
      }
      const c = castle(u, (base - y) / k);
      if (c) return c;
      if (y >= G.GH * 0.86 - ridge(x, 256, 28, true) * 9 * k) return far2;
      if (y >= G.GH * 0.76 - ridge(x, 255, 40, true) * 12 * k) return far;
      return null;
    };
  }],
  fortress: ['Fortress wall', (G) => {
    const k = G.GH / 90, wall = C('#6a6488'), wallD = C('#3a3658'), brick = C('#565070'), gate = C('#1a1630'), bars = C('#8a86a8'), fire = [C('#ffd23f'), C('#ff8a2a')], ground = C('#1c1830');
    const base = Math.round(G.GH * 0.92), wh = 26 * k, cx = G.GW / 2, span = 44 * k;
    return (x, y) => {
      if (y >= base) return ground;
      const up = base - y, t = Math.round((x - cx) / span), tx = cx + t * span, dx = x - tx, tw = 7 * k, th = (t === 0 ? 44 : 38) * k;
      if (Math.abs(dx) <= tw && t !== 0 || (t === 0 && Math.abs(dx) <= tw * 1.6)) {
        const w = t === 0 ? tw * 1.6 : tw;
        if (up < th) {
          if (t === 0 && Math.abs(dx) < 6 * k && up < 18 * k && (up < 12 * k || inDisc(x, y, tx, base - 12 * k, 6 * k))) return Math.floor(x / k) % 3 === 0 || Math.floor(up / (4 * k)) !== Math.floor((up - 1) / (4 * k)) ? bars : gate;
          if (t !== 0 && Math.abs(dx) < 1.2 * k && up > th * 0.62 && up < th * 0.62 + 4 * k) return C('#ffd86a');
          return dx > w * 0.35 ? wallD : wall;
        }
        return up < th + 3 * k && Math.floor((dx + w) / (2 * k)) % 2 === 0 ? wall : null;
      }
      if (up < wh) {
        if (Math.abs(Math.abs(dx) - span / 2) < 1.2 * k && up > wh * 0.55 && up < wh * 0.55 + 4 * k) return fire[(G.step + t) % 2];
        return (Math.floor(up / (4 * k)) + Math.floor((x + (Math.floor(up / (4 * k)) % 2) * 4 * k) / (8 * k))) % 4 === 0 ? brick : wall;
      }
      return up < wh + 3 * k && Math.floor(x / (2 * k)) % 2 === 0 ? wall : null;
    };
  }],
  spires: ['Fairy-tale castle', (G) => {
    const k = G.GH / 90, hill = C('#2f6a44'), hillD = C('#1c4a34'), cx = Math.round(G.GW / 2);
    const cols = { wall: C('#f4e8f4'), dark: C('#c8b0d8'), lit: C('#ffd86a'), flag: C('#ff8fc7'), roof: C('#4a7ae0') };
    const T = [[0, 5, 50, 16], [-12, 4, 36, 12], [12, 4, 40, 13], [-24, 3.2, 24, 10], [24, 3.2, 28, 10], [-34, 2.6, 14, 8], [34, 2.6, 16, 8]];
    return (x, y) => {
      const g = G.GH * 0.9 - ridge(x, 261, 44, true) * 5 * k - Math.max(0, 1 - Math.abs(x - cx) / (G.GW * 0.32)) * 6 * k;
      if (y >= g) return y - g < 2 ? hill : hillD;
      return fort(x, y, cx, Math.round(G.GH * 0.86), k, T, cols, 36, 12);
    };
  }],
  ruins: ['Ruins', (G) => {
    // A colonnade in morning light: each column has a lit side, a shadow side and a shadow on the
    // grass; a hazy row of older ruins stands behind, and dark grass in front.
    const k = G.GH / 90, base = Math.round(G.GH * 0.8), gap = 30 * k;
    const sL = C('#f6eed6'), st = C('#d2c8ac'), sD = C('#9c937a'), sDD = C('#6a634f'), far = C('#f2bea0'), far2 = C('#e2a68c');
    const gL = C('#9cc258'), g = C('#5f8f3c'), gD = C('#3d682f'), gDD = C('#24421f'), vine = C('#2f8a44'), vineL = C('#74d068'), bloom = [C('#fff2b0'), C('#ff9fb4')];
    const HS = [44, 44, 56, 15, 38], WHOLE = [1, 1, 1, 0, 1], at = (n) => ((n % 5) + 5) % 5;
    const bands = (du) => (du < -1.8 ? sL : du > 1.4 ? sD : st);
    return (x, y) => {
      const n = Math.floor(x / gap), i = at(n), du = (x - (n + 0.5) * gap) / k, up = (base - y) / k, h = HS[i], whole = WHOLE[i];
      if (y >= base) {
        const d = -up;
        if (y > G.GH - (2 + rnd(Math.floor(x / (2 * k)), 281) * 4) * k) return gDD;
        if (d < 1.2) return gL;
        // each column's shadow falls down and to the right
        const sx = x - d * 1.7 * k, ns = Math.floor(sx / gap), ds = (sx - (ns + 0.5) * gap) / k;
        if (Math.abs(ds) < 5 && d < HS[at(ns)] * 0.3) return gD;
        if (rnd(Math.floor(x / (2 * k)), Math.floor(y / (2 * k))) > 0.965 && Math.floor(x / k) % 2 === 0 && Math.floor(y / k) % 2 === 0) return bloom[Math.floor(x / (2 * k)) % 2];
        return d > 11 ? gD : rnd(Math.floor(x / (3 * k)), Math.floor(y / (3 * k)) + 40) > 0.88 && Math.floor(y / k) % 3 === 0 ? gL : g;
      }
      // a fallen drum beside the broken column
      if (i === 3 && du > 7 && du < 23 && up < 7.5) { if (du < 8.2 || Math.abs(du - 13) < 0.5 || Math.abs(du - 18) < 0.5) return sD; return up > 5.5 ? sL : up < 2 ? sD : st; }
      // the lintel two columns still carry, one end broken off
      const j = i === 0 ? 0 : i === 1 ? 1 : -1;
      if (j >= 0) { const lu = j ? du + 30 : du; if (up >= 47 && up < 52.5 && lu > -7 && lu < 41 - (up < 49.5 ? 3 : 0)) return up >= 51 ? sL : up < 48.2 ? sDD : Math.abs(lu - 15) < 0.5 ? sD : st; }
      if (Math.abs(du) <= 6.5) {
        if (up < 3) return up > 2 ? sL : du > 3 ? sD : st;                                  // plinth
        if (whole && up >= h && up < h + 3) return up > h + 2 ? sL : du > 3 ? sD : st;      // capital
      }
      const topAt = whole ? h : h - (du < -1.5 ? 0 : du < 1.5 ? 4 : 1.5);                   // a broken column ends in steps
      if (Math.abs(du) <= 4.5 && up < topAt) {
        if ((i === 1 || i === 4) && up < h * 0.78) { const vx = Math.sin(up / 5 + G.step * 0.05) * 3; if (Math.abs(du - vx) < 0.9) return vine; if (Math.floor(up) % 5 === 0 && Math.abs(du - vx - 1.6) < 1.3) return vineL; }
        if (whole && up > h - 2.2) return sDD;                                              // shadow under the capital
        if (i === 2 && up > 24 && up < 37 && Math.abs(du - (up - 30) * 0.32) < 0.55) return sDD;   // a crack
        if (up % 11 < 1) return du < -1.8 ? st : sD;                                         // where the drums meet
        return bands(du);
      }
      // older ruins far off, pale in the haze
      const m = Math.floor(x / (11 * k)), fdu = (x - (m + 0.5) * 11 * k) / k, fh = 20 + rnd(m, 277) * 20;
      if (rnd(m, 278) > 0.35 && Math.abs(fdu) < 1.7 && up < fh) return fdu > 0.6 ? far2 : far;
      if (rnd(Math.floor(m / 3), 279) > 0.45 && up >= 40 && up < 43) return up < 41 ? far2 : far;
      if (up < 5 + ridge(x, 276, 36, true) * 7) return far2;
      return null;
    };
  }],
  ziggurat: ['Jungle temple', (G) => {
    const k = G.GH / 90, s1 = C('#b8a070'), s2 = C('#8a7450'), s3 = C('#5e4e38'), stair = C('#d8c090'), door = C('#1a1420'), leaf = C('#1f6f3f'), leafL = C('#2f9a52'), leafD = C('#0f3a22'), glow = C('#ffd86a');
    const base = Math.round(G.GH * 0.9), cx = G.GW / 2, lh = 8 * k;
    return (x, y) => {
      // Jungle in front, at both sides.
      const bush = (gapK, seed, r, col, lift) => { const gp = gapK * k, i = Math.round(x / gp); for (const j of [i - 1, i, i + 1]) { const bx = j * gp + (rnd(j, seed) - 0.5) * gp * 0.6 + Math.sin(G.step * 0.07 + j * 1.3) * 1.4 * k; if (Math.abs(bx - cx) > G.GW * 0.2 + lift * k && inDisc(x, y, bx, base - lift * k - rnd(j, seed + 1) * 6 * k, (r + rnd(j, seed + 2) * 4) * k)) return col; } return null; };
      const near = bush(13, 281, 7, leaf, 0);
      if (near) return rnd(x, y) > 0.85 ? leafL : near;
      if (y >= base) return leafD;
      const up = base - y, level = Math.floor(up / lh), dx = x - cx;
      if (level < 6) {
        const half = (46 - level * 7) * k;
        if (Math.abs(dx) <= half) {
          if (level === 5) return Math.abs(dx) < 3 * k && up - level * lh < 6 * k ? ((G.step >> 3) % 2 ? glow : door) : s1;
          if (Math.abs(dx) < 5 * k) return Math.floor(up / (2 * k)) % 2 ? stair : s1;
          return up - level * lh > lh - 1.5 * k ? stair : dx > half * 0.3 ? s3 : dx < -half * 0.3 ? s1 : s2;
        }
      }
      return bush(17, 291, 9, leafD, 8);
    };
  }],
};
// ---- Life: motion laid over a scene so it keeps moving after it arrives ----
// Each layer takes the scene's cell function and returns a new one.
const BIRD = C('#1c1830'), TAIL = C('#a8c8ff');
// Rolling water: true where a swell line catches the light. d = cells below the horizon.
function swell(x, d, G, k) {
  if (d < 0 || Math.floor(d / k) % 2) return false;
  const row = Math.floor(d / (2 * k)), len = (5 + (d * 0.25) / k) * k;
  return Math.sin(x / len + row * 1.9 + G.step * (0.1 + (row % 3) * 0.03)) > 0.45;
}
const pan = (speed = 0.12) => (at, G, k) => (x, y) => at(x + Math.floor(G.step * speed * k), y);
const drift = (ax = 2, ay = 2, sp = 0.04) => (at, G, k) => (x, y) => at(x - Math.round(Math.sin(G.step * sp) * ax * k), y - Math.round(Math.cos(G.step * sp * 0.8) * ay * k));
// Wind: everything above `base` leans with a wave that travels across. `band` limits it to just above the ground.
const sway = (amp = 1.5, base = 0.9, reach = 0.3, band = 0) => (at, G, k) => (x, y) => {
  const up = G.GH * base - y;
  if (up <= 0 || (band && up > G.GH * band)) return at(x, y);
  return at(x - Math.round(Math.sin(G.step * 0.09 + (x * 0.04) / k) * amp * k * Math.min(1, up / (G.GH * reach))), y);
};
const birds = (n = 3, lo = 0.1, hi = 0.32) => (at, G, k) => (x, y) => {
  for (let i = 0; i < n; i++) {
    const span = G.GW + 30 * k, bx = ((rnd(i, 901) * span + G.step * (0.35 + rnd(i, 902) * 0.3) * k) % span) - 15 * k, by = G.GH * (lo + rnd(i, 903) * (hi - lo)) + Math.sin(G.step * 0.07 + i * 2) * 2 * k;
    const dx = Math.abs(x - bx), flap = (G.step + i * 3) % 8 < 4 ? 1 : -1;
    if (dx < 3 * k && Math.abs(y - by + flap * dx * 0.5) < 0.7 * k) return BIRD;
  }
  return at(x, y);
};
// A shooting star now and then, only where the sky shows.
const shoot = (period = 60) => (at, G, k) => (x, y) => {
  const c = at(x, y);
  if (c) return c;
  const n = Math.floor(G.step / period), t = G.step - n * period;
  if (t < 14) {
    const sx = (0.25 + rnd(n, 911) * 0.7) * G.GW - t * 3 * k, sy = (0.04 + rnd(n, 912) * 0.3) * G.GH + t * 1.5 * k, u = (x - sx) / (2 * k);
    if (u >= 0 && u < 7 && Math.abs(y - sy + u * k) < 0.8 * k) return u < 1.5 ? WHITE : TAIL;
  }
  return null;
};
const wind = () => (at, G, k) => (x, y) => {
  for (let i = 0; i < 5; i++) {
    const span = G.GW * 1.8, hx = ((G.step * (2.2 + i * 0.5) * k + rnd(i, 921) * span) % span) - G.GW * 0.2, wy = G.GH * (0.12 + rnd(i, 922) * 0.6) + Math.sin((x / G.GW) * 6 + i) * 2 * k, dx = hx - x;
    if (dx > 0 && dx < 22 * k && Math.abs(y - wy) < 0.6 * k && (dx < 14 * k || Math.floor(dx / k) % 2 === 0)) return WHITE;
  }
  // Snow blown off the peaks.
  if (rnd(Math.floor((x + Math.floor(G.step * 1.6 * k)) / k), Math.floor((y - Math.floor(G.step * 0.4 * k)) / k) + 923) > 0.988) return WHITE;
  return at(x, y);
};
const dust = (hexc = '#fff1c1', lo = 0.6) => (at, G, k) => {
  const c = C(hexc);
  return (x, y) => {
    if (y > G.GH * lo && rnd(Math.floor((x + Math.floor(G.step * 1.2 * k)) / k), Math.floor((y + Math.floor(Math.sin(G.step * 0.05 + x * 0.02) * 2)) / k) + 931) > 0.99) return c;
    return at(x, y);
  };
};
// Small lights or wings that wander and blink.
const motes = (hexc = '#d8ffb0', n = 14, lo = 0.25, hi = 0.85) => (at, G, k) => {
  const c = C(hexc);
  return (x, y) => {
    for (let i = 0; i < n; i++) {
      const mx = rnd(i, 941) * G.GW + Math.sin(G.step * 0.04 + i) * 6 * k, my = G.GH * (lo + rnd(i, 942) * (hi - lo)) + Math.cos(G.step * 0.05 + i * 1.7) * 4 * k;
      if ((G.step + i * 5) % 24 < 16 && Math.abs(x - mx) < 0.7 * k && Math.abs(y - my) < 0.7 * k) return c;
    }
    return at(x, y);
  };
};
// Lit windows (#ffd86a) go dark now and then.
const flicker = () => (at, G, k) => (x, y) => {
  const c = at(x, y);
  return c && c[0] === 255 && c[1] === 216 && c[2] === 106 && rnd(Math.floor(x / (2 * k)) + (G.step >> 3) * 13, Math.floor(y / (2 * k))) < 0.12 ? mix(c, BLACK, 0.55) : c;
};
// Two tiny armies marching at each other across the land, with banners and arrows overhead.
const battle = () => (at, G, k) => {
  const found = new Map(), cx = G.GW / 2;
  const ground = (x) => { x = Math.round(x); if (!found.has(x)) { let y = Math.floor(G.GH * 0.6); while (y < G.GH && !at(x, y)) y++; found.set(x, y); } return found.get(x); };
  const army = [C('#ff4d6d'), C('#4cc9f0')], skin = C('#ffd9b8'), pole = C('#f4f0ff'), arrow = C('#fff1c1');
  return (x, y) => {
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, sx = Math.round(cx + side * G.GW * (0.31 + rnd(i, 951) * 0.17) - side * (Math.sin(G.step * 0.03 + rnd(i, 952) * 2) * 0.5 + 0.5) * G.GW * 0.06);
      const dx = x - sx, up = ground(sx) - y - ((G.step + i * 3) % 6 < 3 ? 0 : 1);
      if (dx >= 0 && dx < 2 * k) { if (up >= 0 && up < 3 * k) return army[i % 2]; if (up >= 3 * k && up < 4.5 * k) return skin; }
      if (i < 4) {
        if (dx === -1 && up >= 0 && up < 9 * k) return pole;
        const w = Math.round(Math.sin(G.step * 0.3 + dx * 0.7));
        if (dx * -side >= 0 && Math.abs(dx) < 4 * k && up >= 6 * k + w && up < 9 * k + w) return army[i % 2];
      }
    }
    for (let j = 0; j < 4; j++) {
      const t = (G.step * 0.035 + j * 0.27) % 1, side = j % 2 ? 1 : -1, x0 = cx + side * G.GW * 0.4, x1 = cx + side * 18 * k, ax = x0 + (x1 - x0) * t, ay = G.GH * 0.8 - Math.sin(t * Math.PI) * G.GH * 0.3 - t * G.GH * 0.2;
      if (Math.abs(x - ax) < 1.5 * k && Math.abs(y - ay - (x - ax) * (t < 0.5 ? side : -side) * 0.5) < 0.6 * k) return arrow;
    }
    return at(x, y);
  };
};
const LIFE = {
  mountains: [pan(0.1), birds()], hills: [sway(1, 0.92, 0.1, 0.05), pan(0.12), birds(2)], forest: [sway(1.5, 0.9, 0.35), birds(2)], ridges: [pan(0.1), birds()], mesas: [pan(0.12), dust('#ffd9a8', 0.5), birds(2, 0.1, 0.25)],
  desert: [dust('#fff1c1', 0.55), birds(1, 0.12, 0.2)], pyramids: [dust('#fff1c1', 0.6), birds(2, 0.08, 0.2)], savanna: [dust('#ffd9a8', 0.7), birds(4, 0.1, 0.4)], sundown: [birds(3, 0.1, 0.3)], twinsuns: [dust('#ffd9c8', 0.6), birds(2)],
  alps: [wind()], winter: [sway(1.5, 0.86, 0.4)], mushrooms: [sway(1.5, 0.88, 0.5), motes('#7dffb0', 10)], meadow: [sway(1.5, 0.84, 0.05, 0.12), motes('#ffb3d9', 6, 0.5, 0.78), birds(2, 0.1, 0.3)], palms: [sway(1.5, 0.95, 0.5), birds(2)],
  clouds: [drift(4, 1, 0.05)], planets: [drift(2, 2, 0.04), shoot()], ringed: [drift(2, 1, 0.035), shoot()], crescent: [drift(0, 2, 0.04), shoot(45)], moonrise: [shoot(50)], earthrise: [shoot(50)], limb: [shoot(50)], constellations: [shoot(40)],
  telescopes: [shoot(40)], mars: [dust('#ffb088', 0.6), shoot(80)], alien: [motes('#b6ff3b', 12), shoot(70)], moonbase: [flicker(), shoot(50)], city: [flicker(), shoot(70)], towers: [shoot(70)],
  castle: [battle(), flicker()], keep: [flicker(), birds(3, 0.08, 0.3)], spires: [flicker(), birds(3, 0.08, 0.3)], fortress: [flicker(), birds(3, 0.08, 0.3)], ruins: [motes('#ffe9a8', 10), birds(3, 0.08, 0.3)], ziggurat: [birds(3, 0.06, 0.25), motes('#ffe9a8', 8)], blossom: [birds(2, 0.06, 0.2)],
};
const alive = (id, make) => (LIFE[id] ? (G) => LIFE[id].reduce((at, layer) => layer(at, G, G.GH / 90), make(G)) : make);

export const SCENERY_LIST = [{ id: 'none', name: 'None' }, ...Object.entries(SCENERY).map(([id, [name, make]]) => ({ id, name, make: alive(id, make) }))];
export const SCENERIES = Object.fromEntries(SCENERY_LIST.map((s) => [s.id, s]));

// Effects: moving specks, streaks and shapes. `front` ones pass in front of the
// scenery; the rest stay in the sky behind it. f = { W, H, u, step, rect, tints }.
const cell = (f, v) => Math.floor(v / f.u) * f.u;
const wrap = (v, n) => ((v % n) + n) % n;
const FX = {
  flyby: ['Stars flying by', false, (f) => {
    // Three depths of stars streaming to the left; nearer ones are faster and leave a streak.
    for (let k = 0; k < 90; k++) {
      const depth = k % 3, speed = (depth + 1) * 1.4, span = f.W + 40 * f.u;
      const x = span - ((rnd(k, 601) * span + f.step * speed * f.u) % span) - 20 * f.u, y = cell(f, rnd(k, 602) * f.H);
      f.rect(cell(f, x), y, f.u * (1 + depth * 2), f.u, depth === 2 ? WHITE : depth === 1 ? f.tints[2] : f.tints[1]);
    }
  }],
  meteors: ['Meteor shower', false, (f) => {
    for (let k = 0; k < 9; k++) {
      const t = (f.step + Math.floor(rnd(k, 611) * 40)) % 40;
      if (t > 14) continue;
      const round = Math.floor((f.step + Math.floor(rnd(k, 611) * 40)) / 40), x0 = rnd(k, 612 + round) * f.W * 1.2, y0 = rnd(k, 613 + round) * f.H * 0.4;
      for (let n = 0; n < 7; n++) {
        const x = cell(f, x0 - (t - n * 0.6) * 5 * f.u), y = cell(f, y0 + (t - n * 0.6) * 3 * f.u);
        f.rect(x, y, f.u * (n < 2 ? 2 : 1), f.u * (n < 2 ? 2 : 1), n === 0 ? WHITE : n < 3 ? f.tints[2] : f.tints[0]);
      }
    }
  }],
  twinkle: ['Twinkling stars', false, (f) => {
    for (let k = 0; k < 70; k++) {
      const ph = (f.step + Math.floor(rnd(k, 3) * 16)) % 16;
      if (ph < 3) continue;
      const x = cell(f, rnd(k, 1) * f.W), y = cell(f, rnd(k, 2) * f.H), col = k % 5 === 0 ? f.tints[0] : WHITE;
      f.rect(x, y, f.u, f.u, col);
      if (k % 6 === 0 && ph > 8) { f.rect(x - f.u, y, f.u * 3, f.u, col); f.rect(x, y - f.u, f.u, f.u * 3, col); }
    }
  }],
  shooting: ['Shooting stars', false, (f) => {
    const cols = [WHITE, f.tints[0], f.tints[1], f.tints[2]];
    for (let k = 0; k < 5; k++) {
      const t = (f.step + k * 9) % 34, lap = Math.floor((f.step + k * 9) / 34);
      if (t > 16) continue;
      const sx = (0.25 + rnd(k, lap) * 0.8) * f.W, sy = rnd(k + 9, lap) * f.H * 0.45 - f.H * 0.1;
      for (let j = 0; j < 9; j++) f.rect(cell(f, sx) - (t - j) * 3 * f.u, cell(f, sy) + (t - j) * 2 * f.u, j ? f.u : f.u * 2, j ? f.u : f.u * 2, cols[Math.min(3, j >> 1)]);
    }
  }],
  warp: ['Light speed', false, (f) => {
    const far = Math.hypot(f.W, f.H) / 2;
    for (let k = 0; k < 64; k++) {
      const a = rnd(k, 1) * Math.PI * 2, t = wrap(f.step * 0.05 + rnd(k, 2), 1), d = t * t * far + f.u * 6, len = 2 + t * 12;
      const col = k % 3 === 0 ? f.tints[0] : k % 3 === 1 ? WHITE : f.tints[1];
      for (let j = 0; j < len; j++) f.rect(cell(f, f.W / 2 + Math.cos(a) * (d + j * f.u)), cell(f, f.H / 2 + Math.sin(a) * (d + j * f.u)), f.u, f.u, col);
    }
  }],
  speed: ['Speed lines', false, (f) => {
    for (let k = 0; k < 28; k++) {
      const len = (5 + Math.floor(rnd(k, 1) * 22)) * f.u, v = (2 + (k % 4)) * f.u;
      f.rect(f.W - wrap(f.step * v + rnd(k, 2) * (f.W + len), f.W + len), cell(f, rnd(k, 3) * f.H), len, f.u, k % 4 === 0 ? f.tints[0] : k % 4 === 1 ? f.tints[1] : WHITE);
    }
  }],
  shapes: ['Floating shapes', false, (f) => {
    for (let k = 0; k < 16; k++) {
      const n = 4 + (k % 4), s = n * f.u, col = RAINBOW[k % 6], kind = k % 5;
      const x = cell(f, wrap(rnd(k, 1) * f.W + f.step * (k % 2 ? 0.4 : -0.4) * f.u, f.W + s * 2) - s);
      const y = cell(f, rnd(k, 2) * f.H) + ((f.step + k * 5) % 12 < 6 ? 0 : f.u);
      for (let v = 0; v < n; v++) for (let w = 0; w < n; w++) {
        const edge = v === 0 || w === 0 || v === n - 1 || w === n - 1, c = (n - 1) / 2, r = Math.hypot(v - c, w - c);
        const on = kind === 0 ? edge : kind === 1 ? r <= c + 0.2 : kind === 2 ? w >= (n - 1 - v) / 2 && w <= (n - 1 + v) / 2 : kind === 3 ? Math.abs(v - c) < 1 || Math.abs(w - c) < 1 : r <= c + 0.2 && r > c - 1.1;
        if (on) f.rect(x + w * f.u, y + v * f.u, f.u, f.u, col);
      }
    }
  }],
  sparkle: ['Sparkles', true, (f) => {
    for (let k = 0; k < 16; k++) {
      const t = (f.step + k * 5) % 14, lap = Math.floor((f.step + k * 5) / 14), arm = [0, 1, 2, 3, 2, 1][t];
      if (arm === undefined) continue;
      const x = cell(f, rnd(k, lap) * f.W), y = cell(f, rnd(k + 31, lap) * f.H), col = k % 3 ? WHITE : f.tints[0];
      f.rect(x - arm * f.u, y, (arm * 2 + 1) * f.u, f.u, col);
      f.rect(x, y - arm * f.u, f.u, (arm * 2 + 1) * f.u, col);
    }
  }],
  confetti: ['Confetti', true, (f) => {
    for (let k = 0; k < 56; k++) {
      const flip = (f.step + k) % 4 < 2, v = (1 + (k % 3)) * 0.6 * f.u;
      f.rect(cell(f, rnd(k, 1) * f.W) + ((f.step + k) % 8 < 4 ? 0 : f.u), cell(f, wrap(rnd(k, 2) * f.H + f.step * v, f.H + 4 * f.u)) - 2 * f.u, flip ? f.u * 2 : f.u, flip ? f.u : f.u * 2, RAINBOW[k % 6]);
    }
  }],
  snow: ['Snow', true, (f) => {
    for (let k = 0; k < 70; k++) {
      const big = k % 7 === 0 ? 2 : 1;
      f.rect(cell(f, rnd(k, 1) * f.W) + ((f.step >> 2) + k) % 2 * f.u, cell(f, wrap(rnd(k, 2) * f.H + f.step * (0.5 + (k % 3) * 0.3) * f.u, f.H)), f.u * big, f.u * big, WHITE);
    }
  }],
  rain: ['Rain', true, (f) => {
    const col = [170, 215, 255];
    for (let k = 0; k < 60; k++) {
      const t = f.step * (3 + (k % 3)) * f.u, x = cell(f, wrap(rnd(k, 1) * (f.W + f.H) - t * 0.5, f.W + f.H)), y = cell(f, wrap(rnd(k, 2) * f.H + t, f.H + 6 * f.u)) - 4 * f.u;
      for (let j = 0; j < 4; j++) f.rect(x - Math.floor(j / 2) * f.u, y + j * f.u, f.u, f.u, col);
    }
  }],
  bubbles: ['Bubbles', true, (f) => {
    for (let k = 0; k < 20; k++) {
      const r = 2 + (k % 3), x = cell(f, rnd(k, 1) * f.W) + ((f.step >> 2) + k) % 2 * f.u, y = cell(f, f.H + r * 2 * f.u - wrap(rnd(k, 2) * f.H + f.step * (0.6 + (k % 4) * 0.25) * f.u, f.H + r * 4 * f.u));
      for (let v = -r; v <= r; v++) for (let w = -r; w <= r; w++) {
        const d = Math.hypot(v, w);
        if ((d <= r + 0.3 && d > r - 0.8) || (v === -r + 1 && w === -1)) f.rect(x + w * f.u, y + v * f.u, f.u, f.u, k % 2 ? WHITE : f.tints[0]);
      }
    }
  }],
  embers: ['Embers', true, (f) => {
    const cols = [C('#ffd23f'), C('#ff9f1c'), C('#ff5d3a')];
    for (let k = 0; k < 46; k++) {
      if ((f.step + k) % 5 === 0) continue;
      f.rect(cell(f, rnd(k, 1) * f.W) + ((f.step >> 1) + k) % 3 * f.u, cell(f, f.H - wrap(rnd(k, 2) * f.H + f.step * (0.7 + (k % 4) * 0.3) * f.u, f.H)), f.u, f.u, cols[k % 3]);
    }
  }],
  fireflies: ['Fireflies', true, (f) => {
    const col = C('#e8ff7a');
    for (let k = 0; k < 30; k++) {
      if ((f.step + k * 3) % 10 > 6) continue;
      f.rect(cell(f, rnd(k, 1) * f.W + Math.sin(f.step / 7 + k) * 6 * f.u), cell(f, rnd(k, 2) * f.H + Math.cos(f.step / 9 + k * 2) * 5 * f.u), f.u, f.u, k % 4 ? col : WHITE);
    }
  }],
  leaves: ['Falling leaves', true, (f) => {
    const cols = [C('#ff9f1c'), C('#e0502a'), C('#ffd23f'), C('#a8662f')];
    for (let k = 0; k < 40; k++) {
      const y = cell(f, wrap(rnd(k, 2) * f.H + f.step * (0.5 + (k % 3) * 0.25) * f.u, f.H + 4 * f.u)) - 2 * f.u, flip = (f.step + k) % 6 < 3;
      f.rect(cell(f, rnd(k, 1) * f.W + Math.sin(f.step / 6 + k) * 5 * f.u), y, flip ? f.u * 3 : f.u * 2, flip ? f.u : f.u * 2, cols[k % 4]);
    }
  }],
  petals: ['Petals', true, (f) => {
    const cols = [C('#ffb3d9'), C('#ff8fc7'), WHITE];
    for (let k = 0; k < 46; k++) {
      const t = f.step * (0.4 + (k % 3) * 0.2) * f.u, x = cell(f, wrap(rnd(k, 1) * (f.W + f.H) - t * 0.8, f.W + f.H)) - f.H * 0, y = cell(f, wrap(rnd(k, 2) * f.H + t, f.H + 4 * f.u)) - 2 * f.u;
      f.rect(x, y, f.u * 2, f.u, cols[k % 3]); f.rect(x + ((f.step + k) % 4 < 2 ? 0 : f.u), y + f.u, f.u, f.u, cols[k % 3]);
    }
  }],
  hearts: ['Rising hearts', true, (f) => {
    const shape = ['.#.#.', '#####', '#####', '.###.', '..#..'], cols = [C('#ff4d6d'), C('#ff8fc7'), WHITE];
    for (let k = 0; k < 14; k++) {
      const x = cell(f, rnd(k, 1) * f.W) + ((f.step >> 2) + k) % 2 * f.u, y = cell(f, f.H + 6 * f.u - wrap(rnd(k, 2) * f.H + f.step * (0.5 + (k % 3) * 0.25) * f.u, f.H + 12 * f.u));
      shape.forEach((row, v) => [...row].forEach((ch, w) => { if (ch === '#') f.rect(x + w * f.u, y + v * f.u, f.u, f.u, cols[k % 3]); }));
    }
  }],
  coins: ['Coin shower', true, (f) => {
    const gold = C('#ffd23f'), dark = C('#d98a2b');
    for (let k = 0; k < 20; k++) {
      const w = [4, 2, 1, 2][(f.step + k) % 4], x = cell(f, rnd(k, 1) * f.W), y = cell(f, wrap(rnd(k, 2) * f.H + f.step * (1 + (k % 3) * 0.5) * f.u, f.H + 8 * f.u)) - 4 * f.u;
      f.rect(x + ((4 - w) >> 1) * f.u, y + f.u, w * f.u, 2 * f.u, gold);
      if (w > 1) { f.rect(x + ((4 - w) >> 1) * f.u + f.u * (w > 2 ? 1 : 0), y, (w > 2 ? 2 : w) * f.u, f.u, gold); f.rect(x + ((4 - w) >> 1) * f.u + f.u * (w > 2 ? 1 : 0), y + 3 * f.u, (w > 2 ? 2 : w) * f.u, f.u, dark); }
    }
  }],
  fireworks: ['Fireworks', false, (f) => {
    for (let k = 0; k < 5; k++) {
      const t = (f.step + k * 8) % 36, lap = Math.floor((f.step + k * 8) / 36), cx = (0.12 + rnd(k, lap) * 0.76) * f.W, cy = (0.12 + rnd(k + 5, lap) * 0.4) * f.H, col = RAINBOW[(k + lap) % 6];
      if (t < 8) { f.rect(cell(f, cx), cell(f, f.H - ((f.H - cy) * t) / 8), f.u, f.u * 3, WHITE); continue; }
      const r = (t - 8) * 1.6 * f.u;
      if (t > 30) continue;
      for (let j = 0; j < 16; j++) {
        if (t > 22 && (j + t) % 2) continue;
        const a = (j / 16) * Math.PI * 2, rr = j % 2 ? r : r * 0.6;
        f.rect(cell(f, cx + Math.cos(a) * rr), cell(f, cy + Math.sin(a) * rr + (t - 8) * (t - 8) * 0.03 * f.u), f.u, f.u, j % 4 === 0 ? WHITE : col);
      }
    }
  }],
  rings: ['Pulse rings', false, (f) => {
    for (let k = 0; k < 4; k++) {
      const r = Math.floor((f.step * 1.5 + k * 22) % 88), col = k % 2 ? f.tints[0] : f.tints[1];
      for (let i = 0; i <= r; i++) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) f.rect(cell(f, f.W / 2) + sx * i * f.u * 2, cell(f, f.H / 2) + sy * (r - i) * f.u, f.u * 2, f.u, col);
    }
  }],
  drift: ['Drifting clouds', false, (f) => {
    const shade = [215, 228, 255];
    for (let k = 0; k < 7; k++) {
      const w = (10 + (k % 3) * 5) * f.u, x = cell(f, wrap(rnd(k, 1) * f.W + f.step * (0.15 + (k % 3) * 0.08) * f.u, f.W + w * 2) - w), y = cell(f, rnd(k, 2) * f.H * 0.6);
      f.rect(x + 2 * f.u, y, w - 5 * f.u, 2 * f.u, WHITE); f.rect(x + 4 * f.u, y - 2 * f.u, w * 0.4, 2 * f.u, WHITE);
      f.rect(x, y + 2 * f.u, w, 2 * f.u, WHITE); f.rect(x + f.u, y + 4 * f.u, w - 2 * f.u, f.u, shade);
    }
  }],
  matrix: ['Digital rain', false, (f) => {
    const g = C('#3dff7a'), gd = C('#1a8a3a');
    for (let k = 0; k * 4 * f.u < f.W; k++) {
      if (rnd(k, 9) < 0.35) continue;
      const head = wrap(rnd(k, 1) * f.H * 2 + f.step * (1 + rnd(k, 2) * 2) * f.u, f.H * 1.6);
      for (let j = 0; j < 9; j++) f.rect(k * 4 * f.u, cell(f, head) - j * 2 * f.u, f.u * 2, f.u, j === 0 ? WHITE : j < 4 ? g : gd);
    }
  }],
  lightning: ['Lightning', false, (f) => {
    const lap = Math.floor(f.step / 22), t = f.step % 22;
    if (t > 5 || t === 2) return;
    for (let b = 0; b < 2; b++) {
      let x = (0.15 + rnd(lap, b + 1) * 0.7) * f.W;
      for (let j = 0; j * 4 * f.u < f.H * (0.5 + rnd(lap, b + 7) * 0.3); j++) {
        const nx = x + (rnd(lap * 31 + j, b) - 0.5) * 12 * f.u;
        f.rect(cell(f, Math.min(x, nx)), j * 4 * f.u, Math.abs(cell(f, nx) - cell(f, x)) + 2 * f.u, f.u, b ? f.tints[0] : WHITE);
        f.rect(cell(f, nx), j * 4 * f.u, 2 * f.u, 4 * f.u, b ? f.tints[0] : WHITE);
        x = nx;
      }
    }
  }],
  bars: ['Equaliser', false, (f) => {
    for (let k = 0; k * 5 * f.u < f.W; k++) {
      const n = 2 + Math.floor(Math.abs(Math.sin(f.step / 3 + k * 1.7) * Math.cos(f.step / 5 + k * 0.6)) * 11 * (0.4 + rnd(k, 3) * 0.6));
      for (let j = 0; j < n; j++) f.rect(k * 5 * f.u, f.H - (j + 1) * 3 * f.u, 4 * f.u, 2 * f.u, j > 8 ? RAINBOW[0] : j > 5 ? RAINBOW[1] : RAINBOW[2]);
    }
  }],
};
export const FX_LIST = Object.entries(FX).map(([id, [name, front, draw]]) => ({ id, name, front, draw }));
export const FXS = Object.fromEntries(FX_LIST.map((f) => [f.id, f]));
export const MAX_FX = 3;
// How the scenery arrives while the text animates in (and leaves the same way).
export const SCENE_INS = [{ id: 'none', name: 'None' }, { id: 'rise', name: 'Rise' }, { id: 'dissolve', name: 'Dissolve' }, { id: 'wipe', name: 'Wipe' }, { id: 'grow', name: 'Grow' }];

const made = new Map();
// Paints everything behind the text into the empty pixels of the frame.
// `put(x, y, colour)` must only fill a pixel nothing has been drawn on yet.
export function paintScene({ put, W, H, step, s, tints, bg, solid, pattern, ink, enter = 1 }) {
  const u = Math.max(1, Math.round(H / 90));
  const rect = (x, y, w, h, col) => { x = Math.round(x); y = Math.round(y); for (let v = 0; v < h; v++) for (let q = 0; q < w; q++) put(x + q, y + v, col); };
  const fx = (Array.isArray(s.fx) ? s.fx : []).map((id) => FXS[id]).filter(Boolean).slice(0, MAX_FX);
  const f = { W, H, u, step, rect, tints };
  for (const e of fx) if (e.front) e.draw(f);
  if (!solid) { for (const e of fx) if (!e.front) e.draw(f); return; }

  const bands = SKIES[s.sky] && SKIES[s.sky].bands;
  const scenery = SCENERIES[s.scenery] && SCENERIES[s.scenery].make;
  if (scenery) {
    const GW = Math.ceil(W / u), GH = Math.ceil(H / u);
    const key = `${s.scenery}|${s.sky}|${bg}|${GW}|${GH}`;
    let G = made.get(key);
    if (!G) {
      if (made.size > 40) made.clear();
      G = { GW, GH, step, top: bands ? bands[0] : bg, bottom: bands ? bands[bands.length - 1] : bg };
      G.at = scenery(G);
      made.set(key, G);
    }
    G.step = step;
    const e = s.sceneIn && s.sceneIn !== 'none' ? enter : 1;
    const drop = s.sceneIn === 'rise' ? Math.round((1 - e) * (1 - e) * GH) : 0, edge = Math.ceil(e * GW);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      if (e < 1 && ((s.sceneIn === 'dissolve' && rnd(gx, gy + 977) >= e) || (s.sceneIn === 'wipe' && gx >= edge) || gy < drop)) continue;
      const col = s.sceneIn === 'grow' && e < 1 ? (e > 0.02 ? G.at(gx, Math.round(GH - (GH - gy) / e)) : null) : G.at(gx, gy - drop);
      if (col) rect(gx * u, gy * u, u, u, col);
    }
  }
  for (const e of fx) if (!e.front) e.draw(f);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const base = bands ? skyColour(bands, x, y, H, u) : bg;
    put(x, y, pattern && pattern(x, y, W, H, step) ? (bands ? mix(base, WHITE, 0.14) : ink) : base);
  }
}

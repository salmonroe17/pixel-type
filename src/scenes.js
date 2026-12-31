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
        if (ox === 0 && up >= h && up < h + 9 * k) { if (Math.abs(dx) < 1) return dark; if (dx >= 1 && dx < 6 * k && up >= h + 5 * k) return flag; }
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
        const dx = x - px * G.GW, h = ph * G.GH, w = pw * G.GW, up = hz - y, edge = w * (1 - up / h) + (rnd(Math.floor(up / 4), Math.floor(px * 50)) - 0.5) * 4;
        if (up >= 0 && up < h && Math.abs(dx) <= edge) return dx > edge * 0.35 ? iceD : dx > -edge * 0.2 ? iceS : ice;
        if (up < 0 && up > -h * 0.3 && Math.abs(dx) <= w * (1 + up / (h * 0.3)) && (x + y) % 2 === 0) return iceS;
      }
      if (y < hz) return null;
      return (x + (y - hz) * 3 + (G.step >> 2)) % 11 < 3 && (y - hz) % 2 === 0 ? seaL : sea;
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
    const k = G.GH / 90, ground = mix(G.bottom, BLACK, 0.55);
    const T = [[0.08, 9, 50, 0], [0.24, 7, 30, 1], [0.9, 10, 58, 2], [0.74, 7, 34, 3], [0.5, 6, 14, 4], [0.36, 5, 20, 5], [0.63, 5, 22, 0]]
      .map(([px, w, h, c]) => ({ cx: px * G.GW, w: w * k, h: h * k, base: G.GH * 0.97 - (w < 7 ? 6 * k : 0), top: mix(RAINBOW[c], WHITE, 0.35), left: RAINBOW[c], right: mix(RAINBOW[c], BLACK, 0.45) }))
      .sort((p, q) => q.base - p.base);
    return (x, y) => {
      for (const t of T) {
        const dx = x - t.cx, ax = Math.abs(dx), low = t.base - ax * 0.5;
        if (ax > t.w || y > low || y < t.base - t.h - t.w + ax * 0.5) continue;
        if (y < t.base - t.h - ax * 0.5) return t.top;
        const side = dx < 0 ? t.left : t.right;
        return Math.floor((low - y) / (6 * k)) !== Math.floor((low - y - 1) / (6 * k)) ? mix(side, BLACK, 0.3) : side;
      }
      return y >= G.GH * 0.93 ? ground : null;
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
};
export const SCENERY_LIST = [{ id: 'none', name: 'None' }, ...Object.entries(SCENERY).map(([id, [name, make]]) => ({ id, name, make }))];
export const SCENERIES = Object.fromEntries(SCENERY_LIST.map((s) => [s.id, s]));

// Effects: moving specks, streaks and shapes. `front` ones pass in front of the
// scenery; the rest stay in the sky behind it. f = { W, H, u, step, rect, tints }.
const cell = (f, v) => Math.floor(v / f.u) * f.u;
const wrap = (v, n) => ((v % n) + n) % n;
const FX = {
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

const made = new Map();
// Paints everything behind the text into the empty pixels of the frame.
// `put(x, y, colour)` must only fill a pixel nothing has been drawn on yet.
export function paintScene({ put, W, H, step, s, tints, bg, solid, pattern, ink }) {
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
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const col = G.at(gx, gy);
      if (col) rect(gx * u, gy * u, u, u, col);
    }
  }
  for (const e of fx) if (!e.front) e.draw(f);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const base = bands ? skyColour(bands, x, y, H, u) : bg;
    put(x, y, pattern && pattern(x, y, W, H, step) ? (bands ? mix(base, WHITE, 0.14) : ink) : base);
  }
}

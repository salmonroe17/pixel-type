// Pixel Cinema, shot two: a fight in the rain at night. Two of our characters trade blows in a
// back lot, lit from behind by strip lamps, on wet ground that mirrors the light, with lightning.
// Layers, back to front: storm sky and bolt, rooftops, the lot's back wall and lamps, the wet
// ground with its reflections, the fighters, mist, three depths of rain, splashes, dark shapes
// close to the camera, then a lighting pass (lamp glow, the flash, corners, grain, dither).
// Every amount is a setting (RAIN_DEFAULTS). Our own scene; reference stills set the mood only.
import { CAST, drawBody, MOVE_SECONDS } from './characters.js';
import { CINE_W as W, CINE_H as H, CINE_FPS, cineTools, cineLens } from './cinema.js';

const { hex, mix, clamp, hash, noise, fbm, BAYER } = cineTools;
const ease = (u) => u * u * (3 - 2 * u);
const GY = 140, FEET = 186, BIG = 2, MID = 241;   // where the wall meets the ground, where the fighters stand, and how large they are drawn
// Colour grades: the night's tint. sky top and bottom, wall, its dark, ground, lamp, shadow, flash.
export const RAIN_GRADES = [
  { id: 'teal', name: 'Teal', sky: ['#03070a', '#0c1d24'], wall: '#1d3c42', dark: '#0d2127', ground: '#0a1b20', lamp: '#c8fff0', shade: '#020608', flash: '#d8f4ff' },
  { id: 'steel', name: 'Steel blue', sky: ['#03050c', '#0e1730'], wall: '#1f2e50', dark: '#101a31', ground: '#0a1326', lamp: '#d8e8ff', shade: '#02040a', flash: '#e6eeff' },
  { id: 'violet', name: 'Violet', sky: ['#07040d', '#1c1032'], wall: '#36224e', dark: '#1c1231', ground: '#140c25', lamp: '#f2ccff', shade: '#060208', flash: '#f2e6ff' },
  { id: 'amber', name: 'Amber', sky: ['#090604', '#25150c'], wall: '#4c3222', dark: '#2a1a10', ground: '#1d130b', lamp: '#ffd890', shade: '#080402', flash: '#fff2dc' },
];
// Every setting runs from 0 to 1 except `grade` (an id above) and `tones` (colour steps per channel).
export const RAIN_DEFAULTS = {
  grade: 'teal',
  lamps: 0.7, lightning: 0.5, flash: 0.7, rim: 0.65,                    // light
  shadow: 0.8, vignette: 0.6,                                           // shadow
  rain: 0.7, wind: 0.35, splash: 0.6, mist: 0.5, puddles: 0.7, pace: 0.5,   // the scene
  shake: 0.5, drift: 0.3, bars: 0.35, fringe: 0.3, grain: 0.35, tones: 14,  // camera and film
};
const LAMPS = [[96, 86, 122], [268, 92, 124], [452, 82, 114]];   // x, top, bottom of each strip lamp
const A = CAST.find((c) => c.name === 'Striker'), B = CAST.find((c) => c.name === 'Champ');
// The fight, beat by beat, about half a minute, then it starts over. Each beat: seconds, each
// fighter's move, where each slides from and to, and the blow, if one lands: when in the beat
// (0 to 1), who takes it ('a' or 'b'), how hard ('light', 'heavy' or 'block'), how high above
// the ground, and whether the sky answers with lightning. `turn` names a fighter who faces away for the beat.
const hit = (at, on, kind = 'light', high = 62, strike = false) => ({ at, on, kind, high, strike });
const BEATS = [
  // they close in and test each other
  { d: 1.6, a: 'guard', b: 'guard', ax: [188, 206], bx: [294, 284] },
  { d: 0.5, a: 'run', b: 'guard', ax: [206, 244], bx: [284, 284] },
  { d: 0.6, a: 'punch', b: 'block', ax: [244, 245], bx: [284, 287], hit: hit(0.35, 'b', 'block') },
  { d: 0.6, a: 'punch', b: 'dodge', ax: [245, 246], bx: [287, 287] },
  { d: 0.7, a: 'hurt', b: 'uppercut', ax: [246, 230], bx: [287, 286], hit: hit(0.4, 'a', 'light', 84) },
  { d: 0.7, a: 'stagger', b: 'guard', ax: [230, 224], bx: [286, 270] },
  { d: 0.7, a: 'block', b: 'kick', ax: [224, 220], bx: [270, 266], hit: hit(0.4, 'a', 'block', 46) },
  { d: 0.8, a: 'spinkick', b: 'hurt', ax: [220, 224], bx: [266, 288], hit: hit(0.42, 'b', 'heavy', 78) },
  // it gets faster, and one of them goes down
  { d: 0.6, a: 'guard', b: 'stagger', ax: [224, 238], bx: [288, 292] },
  { d: 0.9, a: 'flip', b: 'backflip', ax: [238, 262], bx: [292, 318] },
  { d: 0.7, a: 'guard', b: 'guard', ax: [262, 262], bx: [318, 312] },
  { d: 0.45, a: 'guard', b: 'run', ax: [262, 262], bx: [312, 302] },
  { d: 0.55, a: 'hurt', b: 'punch', ax: [262, 252], bx: [302, 300], hit: hit(0.36, 'a') },
  { d: 0.55, a: 'hurt', b: 'punch', ax: [252, 242], bx: [300, 292], hit: hit(0.36, 'a') },
  { d: 0.9, a: 'knockdown', b: 'spinkick', ax: [242, 206], bx: [292, 290], hit: hit(0.38, 'a', 'heavy', 78, true) },
  { d: 1.5, a: 'down', b: 'tired', ax: [206, 206], bx: [290, 290] },
  { d: 1.4, a: 'getup', b: 'tired', ax: [206, 208], bx: [290, 290] },
  { d: 1.0, a: 'tired', b: 'guard', ax: [208, 208], bx: [290, 286] },
  // both are spent; it ends on one last flip
  { d: 1.0, a: 'walk', b: 'guard', ax: [208, 240], bx: [286, 280] },
  { d: 0.8, a: 'punch', b: 'block', ax: [240, 241], bx: [280, 284], hit: hit(0.35, 'b', 'block') },
  { d: 0.8, a: 'dodge', b: 'punch', ax: [241, 242], bx: [284, 283] },
  { d: 0.7, a: 'uppercut', b: 'hurt', ax: [242, 244], bx: [283, 298], hit: hit(0.4, 'b', 'heavy', 84) },
  { d: 0.9, a: 'tired', b: 'stagger', ax: [244, 244], bx: [298, 302] },
  { d: 0.6, a: 'guard', b: 'run', ax: [244, 244], bx: [302, 286] },
  { d: 0.7, a: 'hurt', b: 'kick', ax: [244, 230], bx: [286, 284], hit: hit(0.42, 'a', 'light', 46) },
  { d: 0.8, a: 'stagger', b: 'tired', ax: [230, 226], bx: [284, 284] },
  { d: 0.9, a: 'flip', b: 'knockdown', ax: [226, 250], bx: [284, 318], hit: hit(0.8, 'b', 'heavy', 70, true), late: true },
  { d: 1.7, a: 'kneel', b: 'down', ax: [250, 250], bx: [318, 318] },
  { d: 1.9, a: 'kneel', b: 'down', ax: [250, 250], bx: [318, 318] },
  { d: 1.5, a: 'tired', b: 'getup', ax: [250, 250], bx: [318, 316] },
  { d: 1.6, a: 'walk', b: 'walk', ax: [250, 188], bx: [316, 294], turn: 'a' },   // a turns and walks back to the start
];
const FIGHT = BEATS.reduce((s, b) => s + b.d, 0), LOOPING = new Set(['idle', 'walk', 'run', 'guard', 'stagger', 'tired', 'kneel', 'down']);
const OUT_OF_BREATH = new Set(['tired', 'kneel', 'down', 'getup', 'stagger']);
const SKY_L = 0, WALL_L = 1, GROUND_L = 2, FIG_L = 3, NEAR_L = 4, ROOF_L = 5;
const FLASH = [1, 0.25, 0.85, 0.5, 0.2, 0.08];   // one lightning strike, frame by frame

// One frame, `t` seconds into the shot. Returns RGBA, CINE_W by CINE_H.
export function drawRain(t, settings = {}) {
  const o = { ...RAIN_DEFAULTS, ...settings }, g = RAIN_GRADES.find((x) => x.id === o.grade) || RAIN_GRADES[0];
  const SKY0 = hex(g.sky[0]), SKY1 = hex(g.sky[1]), WALL = hex(g.wall), DARK = hex(g.dark), GROUND = hex(g.ground), LAMP = hex(g.lamp), SHADE = hex(g.shade), BOLT = hex(g.flash);
  const step = Math.floor(t * CINE_FPS), ts = step / CINE_FPS;
  const cam = 20 * o.drift * Math.sin(ts * Math.PI * 2 / 22);
  const data = new Uint8ClampedArray(W * H * 4), layer = new Uint8Array(W * H);
  let L = SKY_L;
  const px = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x, p = i * 4; data[p] = c[0]; data[p + 1] = c[1]; data[p + 2] = c[2]; data[p + 3] = 255; layer[i] = L; };
  // lay a colour over what is there, `a` strong, without changing whose pixel it is
  const add = (x, y, c, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; if (a > 1) a = 1; const p = (y * W + x) * 4; data[p] += (c[0] - data[p]) * a; data[p + 1] += (c[1] - data[p + 1]) * a; data[p + 2] += (c[2] - data[p + 2]) * a; };
  const rect = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };

  const RAINC_EARLY = mix(LAMP, WALL, 0.35);
  // Where the fight has got to.
  const ft = (ts * (0.5 + o.pace)) % FIGHT, perFrame = (0.5 + o.pace) / CINE_FPS;
  let bi = 0, bt = ft; while (bt >= BEATS[bi].d) { bt -= BEATS[bi].d; bi++; }
  const beat = BEATS[bi], u = bt / beat.d, blow = o.people === 0 ? null : beat.hit, sinceHit = blow ? Math.round((u - blow.at) * beat.d / perFrame) : -99;
  const weary = clamp((bi - 6) / 16);   // they slump more as the fight goes on
  // Lightning: now and then a strike, which flickers over six frames.
  const gapS = 9 - 7 * o.lightning, strike = Math.floor(ts / gapS), fl = o.lightning > 0.02 ? Math.round((ts - (strike * gapS + hash(strike, 4) * gapS * 0.6)) * CINE_FPS) : -1;
  // a heavy blow can call down its own strike
  const own = blow && blow.strike && sinceHit >= 0 && sinceHit < FLASH.length ? sinceHit : -1, flash = Math.max(fl >= 0 && fl < FLASH.length ? FLASH[fl] : 0, own >= 0 ? FLASH[own] : 0) * (0.35 + o.flash * 0.65), flashNow = flash;
  const lamps = LAMPS.map(([x, y0, y1], i) => ({ x: Math.round(x - cam * 0.6), y0, y1, on: o.lamps * (i === 1 && hash(Math.floor(step / 2), 31) < 0.07 ? 0.45 : 1) }));

  // 1. Storm sky: cloud that only shows its shape when the lightning is behind it, and the bolt
  for (let y = 0; y < 72; y++) for (let x = 0; x < W; x++) {
    const n = fbm((x + cam * 0.1 + ts * 3) / 80, y / 26);
    px(x, y, mix(mix(mix(SKY0, SKY1, y / 72 + (n - 0.5) * 0.5), WALL, clamp((y - 30) / 90) * (0.4 + n * 0.5)), BOLT, flash * clamp(n * 1.5 - 0.35) * 0.75));
  }
  if (fl === 0 || fl === 2 || own === 0 || own === 2) {
    let bx = 70 + hash(own >= 0 ? bi + 100 : strike, 2) * 340;
    for (let y = 0; y < 66; y++) {
      if (y % 5 === 0) bx += (hash(strike, y) - 0.5) * 14;
      px(bx, y, BOLT); px(bx + 1, y, BOLT);
      if (y > 18 && y < 50) px(bx + (y - 18) * (hash(strike, 9) > 0.5 ? 0.8 : -0.8) + (hash(strike, y + 50) - 0.5) * 3, y, BOLT);   // a branch
    }
  }

  // 2. Rooftops behind the wall, with a water tank, an aerial and a few lit windows
  L = ROOF_L;
  const roofC = mix(DARK, SHADE, 0.55), roofAt = (x) => { const wx = x + cam * 0.25 + 400, b = Math.floor(wx / 52); return 30 + Math.floor(hash(b, 61) * 30) + (hash(b, 62) > 0.7 && wx % 52 > 18 && wx % 52 < 34 ? -9 : 0); };
  for (let x = 0; x < W; x++) {
    const top = roofAt(x), wx = Math.floor(x + cam * 0.25 + 400), b = Math.floor(wx / 52);
    for (let y = top; y < 74; y++) px(x, y, y === top ? mix(roofC, LAMP, 0.1) : roofC);
    if (hash(b, 63) > 0.8 && wx % 52 === 40) for (let y = top - 14; y < top; y++) px(x, y, roofC);   // aerial
    const col = Math.floor((wx % 52) / 8), row = Math.floor((wx % 52) % 8);
    if (row > 1 && row < 6) for (let r = 0; r < 3; r++) if (hash(b * 7 + col, r + 70) > 0.965) { const wy = top + 6 + r * 10; if (wy < 64) for (let k = 0; k < 4; k++) px(x, wy + k, mix(roofC, LAMP, 0.3)); }
  }

  // 3. The back wall: panels, stains, a shutter, a door, a pipe, a ladder, a ledge, and the lamps
  L = WALL_L;
  const wx0 = -cam * 0.6;
  for (let y = 66; y < GY; y++) for (let x = 0; x < W; x++) {
    const wx = x - wx0, stain = fbm(wx / 34, y / 60) - 0.5, run = noise(wx / 5, 3) > 0.72 ? (y - 70) / 240 : 0;
    let c = mix(WALL, DARK, clamp(0.25 + stain * 0.9 + run + (y - 66) / 260));
    if (y < 71) c = mix(DARK, SHADE, 0.45);                                   // the ledge along the top
    else if (y === 71) c = mix(WALL, LAMP, 0.16);
    else if (((wx % 64) + 64) % 64 < 1) c = mix(c, SHADE, 0.45);              // panel seams
    if (wx > 150 && wx < 214 && y > 84) c = (y - 84) % 5 === 0 ? mix(DARK, SHADE, 0.5) : mix(DARK, WALL, 0.28);   // roller shutter
    if (wx > 336 && wx < 360 && y > 92) c = wx < 338 || wx > 358 || y < 94 ? mix(DARK, SHADE, 0.6) : mix(DARK, SHADE, 0.3);   // door
    if (wx > 124 && wx < 128) c = wx < 125 ? mix(WALL, LAMP, 0.12) : mix(DARK, SHADE, 0.35);   // pipe
    px(x, y, c);
  }
  for (const rail of [404, 420]) rect(rail + wx0, 52, 2, GY - 52, mix(DARK, SHADE, 0.7));   // ladder
  for (let y = 56; y < GY; y += 7) rect(404 + wx0, y, 18, 1, mix(DARK, SHADE, 0.7));
  rect(22 + wx0, GY - 24, 40, 24, mix(DARK, SHADE, 0.55)); rect(20 + wx0, GY - 27, 44, 3, mix(DARK, SHADE, 0.3));   // a bin
  rect(370 + wx0, GY - 15, 22, 15, mix(DARK, SHADE, 0.5)); rect(376 + wx0, GY - 27, 16, 12, mix(DARK, SHADE, 0.62));   // crates
  for (const l of lamps) { rect(l.x - 2, l.y0 - 2, 5, l.y1 - l.y0 + 4, mix(DARK, SHADE, 0.5)); rect(l.x - 1, l.y0, 3, l.y1 - l.y0, mix(DARK, LAMP, 0.25 + l.on * 0.75)); }

  // 4. Wet ground. It mirrors what stands above it, broken up by ripples, with dry patches that
  // mirror less, and a long streak of light under every lamp.
  L = GROUND_L;
  const wetAt = (x, d) => (noise((x + cam) / 36, d / 5 + 3) > 0.4 ? 1 : 0.4);
  for (let y = GY; y < H; y++) {
    const d = y - GY, sy = GY - 1 - Math.round(d * 1.25), far = clamp(1 - d / 80), base = mix(mix(GROUND, SHADE, 0.35 + d / 150), WALL, far * 0.25);
    for (let x = 0; x < W; x++) {
      const sxx = clamp(x + Math.round(Math.sin(y * 0.9 + ts * 5 + x * 0.05) * (1 + d / 16)), 0, W - 1), p = (Math.max(sy, 0) * W + sxx) * 4;
      px(x, y, mix(base, [data[p], data[p + 1], data[p + 2]], o.puddles * 0.62 * wetAt(x, d) * (0.35 + far * 0.65)));
    }
  }
  for (const l of lamps) for (let y = GY; y < H; y++) {
    const d = y - GY, half = 2 + Math.floor(d / 9), sway = Math.round(Math.sin(y * 0.8 + ts * 5) * (1 + d / 14));
    for (let x = l.x - half; x <= l.x + half; x++) if (hash(x, y + (step >> 1)) > 0.3) add(x + sway, y, LAMP, l.on * 0.6 * Math.exp(-d / 38) * wetAt(x, d));
  }

  // 5. The fighters. Lit from behind, so they are nearly black, with a thin bright edge from the
  // lamps and a hard white one when lightning strikes. Each has a dark mirror image at its feet.
  // someone knocked back moves after the blow lands; someone in the air covers ground while up
  const slide = ([from, to], who, move) => {
    let k = u;
    if (blow && blow.on === who) k = beat.late ? ease(clamp((u - blow.at) / (1 - blow.at))) : move === 'knockdown' ? ease(clamp((u - blow.at + 0.1) / 0.5)) : ease(clamp((u - blow.at + 0.08) / 0.4));
    else if (move === 'flip' || move === 'backflip') k = clamp((u - 0.08) / 0.84);
    return MID + (from + (to - from) * k - MID) * BIG - cam;
  };
  const fighters = [{ who: A, id: 'a', move: beat.a, x: slide(beat.ax, 'a', beat.a), flip: beat.turn === 'a' }, { who: B, id: 'b', move: beat.b, x: slide(beat.bx, 'b', beat.b), flip: true }];
  const glowAt = (x) => lamps.reduce((s, l) => Math.max(s, l.on * Math.exp(-Math.abs(x - l.x) / 80)), 0);
  const splashes = [], puffs = [];
  for (const f of o.people === 0 ? [] : fighters) {
    const { who, move, x: fx, flip } = f, struck = blow && blow.on === f.id && blow.kind !== 'block' && sinceHit >= 0 && sinceHit < 2;
    // a knocked-down fighter in a "late" beat stands guard until the blow arrives
    const shown = beat.late && blow.on === f.id && u < blow.at ? 'guard' : move, local = beat.late && blow.on === f.id ? clamp((u - blow.at) / (1 - blow.at)) : u;
    const phase = LOOPING.has(shown) ? (ts / MOVE_SECONDS[shown]) % 1 : Math.min(local, 0.99), im = drawBody(who, shown, phase, 'side', { plain: true, weary });
    const OW = im.w * BIG, OH = im.h * BIG, x0 = Math.round(fx - (flip ? im.w - 1 - 28 : 28) * BIG), y0 = FEET - 55 * BIG, rimA = o.rim * (0.5 + glowAt(fx) * 0.5);
    // the figure is drawn large, but its lit edge stays one pixel thin
    const at = (X, Y) => { if (X < 0 || Y < 0 || X >= OW || Y >= OH) return -1; const x = Math.floor(X / BIG), p = (Math.floor(Y / BIG) * im.w + (flip ? im.w - 1 - x : x)) * 4; return im.data[p + 3] ? p : -1; };
    // where the body is: its lowest point (for the shadow), and its head (for breath)
    let low = 0, left = OW, right = 0, topY = OH, topX = 0;
    for (let Y = 0; Y < OH; Y += 2) for (let X = 0; X < OW; X += 2) if (at(X, Y) >= 0) { low = Math.max(low, Y); left = Math.min(left, X); right = Math.max(right, X); if (Y < topY) { topY = Y; topX = X; } }
    const lying = shown === 'down' || (shown === 'knockdown' && local > 0.55) || (shown === 'getup' && local < 0.3), air = OH - 5 * BIG - low - 2;
    const headX = x0 + (lying ? (flip ? right - 6 : left + 6) : topX + (flip ? -6 : 6)), headY = y0 + (lying ? low - 12 : topY + 8), mid = x0 + (left + right) / 2, wide = Math.max(16, (right - left) / 2 + 2);
    for (let x = -wide; x <= wide; x++) for (let y = 0; y < 4; y++) if (Math.abs(x) < wide - y * 4) add(Math.round(mid) + x, FEET + y, SHADE, 0.7 * o.shadow * (air > 6 ? 0.45 : 1));   // shadow on the ground, fainter when airborne
    for (let Y = 0; Y < OH; Y++) for (let X = 0; X < OW; X++) if (at(X, Y) >= 0) { const ry = FEET + Math.round((55 * BIG - Y) * 0.7) + 1; add(x0 + X + Math.round(Math.sin(ry * 0.9 + ts * 5) * 1.5), ry, SHADE, 0.55 * o.puddles * o.shadow); }   // mirror image
    L = FIG_L;
    for (let Y = 0; Y < OH; Y++) for (let X = 0; X < OW; X++) {
      const p = at(X, Y);
      if (p < 0) continue;
      const own = [im.data[p], im.data[p + 1], im.data[p + 2]], side = at(X - 1, Y) < 0 || at(X + 1, Y) < 0, top = at(X, Y - 1) < 0;
      let c = mix(mix(own, WALL, 0.45), SHADE, 0.55 + o.shadow * 0.4);
      if (side || top) c = mix(c, LAMP, rimA * (top ? 1 : 0.7));
      if (flashNow && (side || top)) c = mix(c, BOLT, flashNow);
      if (struck) c = mix(c, BOLT, 0.85);   // the one who is hit goes white for two frames
      px(x0 + X, y0 + Y, c);
    }
    L = GROUND_L;
    // water thrown up where a body lands
    const lands = shown === 'knockdown' ? 0.55 : shown === 'flip' || shown === 'backflip' ? 0.92 : -1, sinceLand = lands < 0 ? -9 : Math.round((local - lands) * beat.d * (beat.late && blow.on === f.id ? 1 - blow.at : 1) / perFrame);
    if (sinceLand >= 0 && sinceLand < 6) splashes.push([mid, sinceLand, shown === 'knockdown' ? 1.5 : 1]);
    // breath in the cold air when winded
    if (OUT_OF_BREATH.has(shown) || (weary > 0.55 && shown === 'guard')) { const ph = (ts * 1.1 + (flip ? 0.45 : 0)) % 1; if (ph < 0.55) puffs.push([headX + (flip ? -1 : 1) * (5 + ph * 20) * (lying ? 0.2 : 1), headY - ph * (lying ? 22 : 8), 3 + ph * 9, (0.55 - ph) * 0.7]); }
  }
  for (const [x, y, r, a] of puffs) for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r && ((xx + yy) & 1) === 0) add(x + xx, y + yy, mix(LAMP, WALL, 0.3), a * (1 - (xx * xx + yy * yy) / (r * r + 1)));
  for (const [x, f, big] of splashes) {
    const r = (10 + f * 9) * big;
    for (let k = 0; k < 26; k++) { const an = Math.PI * (0.08 + 0.84 * hash(k, bi + 3)), sp = 0.5 + hash(k, bi + 7) * 0.7; add(x + Math.cos(an) * r * sp * 1.3, FEET - Math.sin(an) * r * sp * (1.1 - f * 0.12) + f * f * 0.9, LAMP, 0.9 - f * 0.12); }
    for (let xx = -r * 1.6; xx <= r * 1.6; xx++) if (Math.abs(xx) > r * 1.1 || f < 2) add(x + xx, FEET + 2 + (Math.abs(xx) > r ? 1 : 0), RAINC_EARLY, 0.5 - f * 0.07);
  }
  // a blow landing: a burst of light and spray between them, larger the harder it is
  if (blow && sinceHit >= 0 && sinceHit < 3) {
    const size = blow.kind === 'heavy' ? 1.6 : blow.kind === 'block' ? 0.6 : 1, victim = fighters.find((f) => f.id === blow.on), other = fighters.find((f) => f.id !== blow.on);
    const mx = Math.round(victim.x + (other.x - victim.x) * 0.28), my = FEET - blow.high, r = (7 + sinceHit * 7) * size, tint = blow.kind === 'block' ? LAMP : BOLT;
    L = NEAR_L;
    for (let k = 0; k < 8; k++) for (let q = sinceHit * 4 * size; q <= r; q++) { const an = k * Math.PI / 4 + 0.3; rect(mx + Math.cos(an) * q, my + Math.sin(an) * q * 0.8, 2, 2, tint); }
    if (!sinceHit) rect(mx - 4 * size, my - 4 * size, 9 * size, 9 * size, tint);
    // drops flung off the one who was hit, away from the blow
    const away = victim.x > other.x ? 1 : -1;
    for (let k = 0; k < 26 * size; k++) px(mx + away * hash(k, bi) * (20 + sinceHit * 26) * size + (hash(k, bi + 5) - 0.5) * 12, my + (hash(k, bi + 9) - 0.65) * (16 + sinceHit * 20) * size + sinceHit * sinceHit * 2, LAMP);
  }

  // 6. Mist hanging low, brighter near the lamps
  if (o.mist > 0) for (let y = GY - 22; y < GY + 26; y++) for (let x = 0; x < W; x++) {
    const m = fbm((x + cam * 0.8 + ts * 6) / 70, y / 14 + 5) - 0.42 - Math.abs(y - (GY + 2)) / 90;
    if (m > 0) add(x, y, mix(WALL, LAMP, 0.25 + glowAt(x) * 0.4), Math.min(m * 1.6, 0.4) * o.mist);
  }

  // 7. Rain at three depths, brighter where it falls through lamp light, and splashes on the ground
  const lean = (o.wind - 0.2) * 0.9, RAINC = RAINC_EARLY;
  for (const [count, len, speed, a, wide, seed] of [[300, 3, 250, 0.16, 1, 1], [170, 7, 420, 0.3, 1, 2], [30, 17, 640, 0.42, 2, 3]]) for (let i = 0; i < Math.round(count * o.rain); i++) {
    const y = ((hash(i, seed * 11) * (H + 40) + ts * speed * (0.8 + hash(i, seed * 13) * 0.4)) % (H + 40)) - 20, x = ((hash(i, seed * 17) * (W + 80) - 40 + y * lean - cam * seed * 0.5) % (W + 80) + W + 80) % (W + 80) - 40;
    const bright = a * (1 + glowAt(x) * 1.6 * (seed < 3 ? 1 : 0.5) + flashNow * 2.2);
    for (let k = 0; k < len; k++) for (let w = 0; w < wide; w++) add(x + k * lean + w, y + k, RAINC, bright);
  }
  for (let i = 0; i < Math.round(90 * o.splash * (0.4 + o.rain * 0.6)); i++) {
    const off = Math.floor(hash(i, 41) * 5), k = Math.floor((step + off) / 5), f = (step + off) % 5;
    if (f > 2) continue;
    const dd = hash(k, i) ** 1.4, x = Math.round(hash(i, k) * W), y = Math.round(GY + 2 + dd * (H - GY - 3)), a = 0.32 + glowAt(x) * 0.4 + flashNow * 0.5, wide = f + (dd > 0.5 ? 1 : 0);
    if (!f) add(x, y, RAINC, a);
    else { for (let q = -wide; q <= wide; q++) add(x + q, y, RAINC, a * 0.6); add(x - wide, y - 1, RAINC, a); add(x + wide, y - 1, RAINC, a); }
  }

  // 8. Dark shapes close to the camera, in big blocks
  L = NEAR_L;
  const nearC = mix(SHADE, DARK, 0.12), nx = -cam * 1.9;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const post = x - nx < 14 + (y > 150 ? (y - 150) * 0.5 : 0), hump = ((x - nx - 452) / 84) ** 2 + ((y - 214) / 34) ** 2 < 1, low = ((x - nx - 70) / 60) ** 2 + ((y - 210) / 18) ** 2 < 1;
    if (post || hump || low) rect(x, y, 2, 2, nearC);
  }

  // 9. The lighting pass: lamp glow, the lightning over everything, corners, grain and dither
  const stepSize = 255 / (Math.max(2, o.tones) - 1), gain = [0, 2.4, 2.8, 0, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, p = i * 4, lay = layer[i];
    let r = data[p], gg = data[p + 1], b = data[p + 2], glow = 0;
    for (const l of lamps) { const dy = y < l.y0 ? l.y0 - y : y > l.y1 ? y - l.y1 : 0; glow += l.on * Math.exp(-Math.hypot(x - l.x, dy * 1.3) / 24); }
    glow = Math.min(glow * (lay === NEAR_L ? 0.25 : lay === FIG_L ? 0.3 : 0.62) * (1 - flashNow * 0.5), 0.85);
    if (r > 255) r = 255; if (gg > 255) gg = 255; if (b > 255) b = 255;
    if (flashNow && gain[lay]) { const f = 1 + flashNow * gain[lay], w = flashNow * 0.12; r = r * f + BOLT[0] * w; gg = gg * f + BOLT[1] * w; b = b * f + BOLT[2] * w; }
    r += (LAMP[0] - r) * glow; gg += (LAMP[1] - gg) * glow; b += (LAMP[2] - b) * glow;
    const vx = (x - W / 2) / (W / 2), vy = (y - H / 2) / (H / 2), dim = 1 - clamp((vx * vx * 0.55 + vy * vy * 0.45 - 0.3) * 1.1 * o.vignette, 0, 0.8);
    const plus = (o.grain ? (hash(x + step * 13.7, y - step * 7.3) - 0.5) * 40 * o.grain : 0) + BAYER[(y & 3) * 4 + (x & 3)] * stepSize * 0.9;
    data[p] = Math.round(clamp(r * dim + plus, 0, 255) / stepSize) * stepSize;
    data[p + 1] = Math.round(clamp(gg * dim + plus, 0, 255) / stepSize) * stepSize;
    data[p + 2] = Math.round(clamp(b * dim + plus, 0, 255) / stepSize) * stepSize;
  }
  // the camera jolts when a blow lands
  const landed = splashes.find((sp) => sp[1] < 4), jolt = blow && sinceHit >= 0 && sinceHit < 4 ? [sinceHit, blow.kind === 'heavy' ? 2 : blow.kind === 'block' ? 0.5 : 1] : landed ? [landed[1], 1.4] : null;
  if (o.shake > 0 && jolt) {
    const jx = Math.round([3, -2, 2, -1][jolt[0]] * o.shake * jolt[1]), jy = Math.round([-2, 2, -1, 0][jolt[0]] * o.shake * jolt[1]), src = data.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (clamp(y - jy, 0, H - 1) * W + clamp(x - jx, 0, W - 1)) * 4, p = (y * W + x) * 4; data[p] = src[s]; data[p + 1] = src[s + 1]; data[p + 2] = src[s + 2]; }
  }
  // `only: 'people'` leaves just the fighters, on a see-through frame, for use as a piece elsewhere
  if (o.only === 'people') for (let i = 0; i < W * H; i++) if (layer[i] !== FIG_L) data[i * 4 + 3] = 0;
  cineLens(data, o);
  return data;
}

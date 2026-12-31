import brick from './brick.js';
import quill from './quill.js';
import wire from './wire.js';
import gummy from './gummy.js';
import bubble from './bubble.js';
import diner, { scroll } from './diner.js';
import groovy from './groovy.js';
import doodle from './doodle.js';
import gothic from './gothic.js';
import melody from './melody.js';
import { slantFont } from './slant.js';
import { strokeFont } from './stroke.js';
import { scriptSkeleton } from './script.js';

// brick, quill, wire, gummy, bubble, diner, gothic, melody, groovy, scroll and doodle are hand-placed; the rest are pen-drawn
// (see stroke.js for the settings).
export const FONT_LIST = [
  brick,
  quill,
  wire,
  strokeFont({ id: 'vogue', name: 'Vogue' }, { H: 26, pw: 4, ph: 1, hair: 1, xh: 17, desc: 8, ws: 0.95, serif: { len: 2, h: 1 } }),
  strokeFont({ id: 'vogue-italic', name: 'Vogue Italic', sample: 'Italic' }, { H: 26, pw: 4, ph: 1, hair: 1, xh: 17, desc: 8, ws: 0.95, serif: { len: 2, h: 1 }, slant: 0.22 }),
  strokeFont({ id: 'press', name: 'Press' }, { H: 20, pw: 4, ph: 2, hair: 2, xh: 14, desc: 6, serif: { len: 2, h: 2 } }),
  strokeFont({ id: 'anvil', name: 'Anvil' }, { H: 15, pw: 3, ph: 2, xh: 11, desc: 4, n: 3.5, serif: { len: 2, h: 2 } }),
  gummy,
  bubble,
  strokeFont({ id: 'turbo', name: 'Turbo' }, { H: 10, pw: 2, n: 8, ws: 1.4, desc: 3, lowercase: false }),
  strokeFont({ id: 'fizz', name: 'Fizz' }, { H: 10, pw: 2, n: 4, ws: 1.05, desc: 2, smallCaps: 0.8, jitter: 1 }),
  strokeFont({ id: 'deco', name: 'Deco', spacing: 2, kern: { AV: -4, VA: -4, AW: -3, WA: -3, AT: -3, TA: -3, AY: -4, YA: -4, LT: -3, LY: -3, LV: -3 } }, { H: 19, pw: 1, desc: 4, lowercase: false }),
  // Joined handwriting, from the script strokes in script.js.
  strokeFont({ id: 'ribbon', name: 'Ribbon', space: 7 }, { skeleton: scriptSkeleton, H: 24, pw: 1, xh: 11, desc: 8, slant: 0.35, ws: 0.95 }),
  strokeFont({ id: 'brush', name: 'Brush', space: 8 }, { skeleton: scriptSkeleton, H: 24, pw: 2, xh: 12, desc: 8, slant: 0.3, ws: 0.95 }),
  strokeFont({ id: 'marker', name: 'Marker', space: 8 }, { skeleton: scriptSkeleton, H: 22, pw: 3, round: true, xh: 12, desc: 7, slant: 0.18 }),
  diner,
  scroll,
  gothic,
  strokeFont({ id: 'saloon', name: 'Saloon' }, { H: 13, pw: 3, ph: 3, n: 5, ws: 1.25, desc: 3, serif: { len: 2, h: 3 }, lowercase: false }),
  groovy,
  strokeFont({ id: 'lores', name: 'Lores' }, { H: 14, pw: 2, n: 14, xh: 9, desc: 4, ws: 1.15 }),
  slantFont(brick, { id: 'dash', name: 'Dash' }, 0.3, 9),
  melody,
  doodle,
];
export const FONTS = Object.fromEntries(FONT_LIST.map((f) => [f.id, f]));

// Which animations suit each font, best first. The app lists these first.
//   in/out: entrance and exit ids, loop: on-screen ids (see animations.js)
const FITS = {
  brick: { in: ['drop', 'stamp', 'pop'], loop: ['bob'], why: 'Heavy blocks want weight: they fall, land and thud.' },
  quill: { in: ['dissolve', 'wipe', 'rise'], loop: ['float'], why: 'A bookish serif reads best when it appears calmly.' },
  wire: { in: ['typewriter', 'scan', 'scramble'], loop: ['none'], why: 'Thin terminal lines suit being typed or scanned in.' },
  vogue: { in: ['wipe', 'dissolve', 'rise'], loop: ['shimmer'], why: 'Fine hairlines break up under bouncy motion, so it glides.' },
  'vogue-italic': { in: ['slide', 'wipe', 'dissolve'], loop: ['shimmer'], why: 'The lean already points right, so it sweeps in that way.' },
  press: { in: ['stamp', 'typewriter', 'blinds'], loop: ['none'], why: 'Newspaper weight: stamped or printed onto the screen.' },
  anvil: { in: ['stamp', 'drop', 'slide'], loop: ['pulse'], why: 'Slab serifs are sturdy, so hits and landings suit them.' },
  gummy: { in: ['pop', 'drop', 'rise'], loop: ['wave'], why: 'Soft round shapes look right when they squash and bounce.' },
  bubble: { in: ['pop', 'zoom', 'drop'], loop: ['pulse'], why: 'Big rounded capitals are made for popping and pulsing.' },
  turbo: { in: ['glitch', 'scan', 'scramble', 'slide'], loop: ['jitter'], why: 'Wide techno shapes suit digital noise and speed.' },
  fizz: { in: ['pop', 'drop', 'build'], loop: ['wave'], why: 'Already wobbly on the baseline, so playful motion matches.' },
  ribbon: { in: ['wipe', 'typewriter', 'dissolve'], loop: ['float'], why: 'Handwriting looks written when it is revealed left to right.' },
  brush: { in: ['wipe', 'slide', 'build'], loop: ['float'], why: 'A brush stroke sweeps on in one go.' },
  marker: { in: ['wipe', 'pop', 'typewriter'], loop: ['wave'], why: 'A fat friendly marker can be written on or popped in.' },
  diner: { in: ['wipe', 'slide', 'pop'], loop: ['shimmer'], why: 'A fat retro script sweeps on like a sign being painted.' },
  scroll: { in: ['wipe', 'build', 'rise'], loop: ['float'], why: 'Upright penmanship suits being drawn on stroke by stroke.' },
  groovy: { in: ['pop', 'drop', 'zoom'], loop: ['wave', 'bob'], why: 'Fat seventies shapes want to bounce and sway.' },
  doodle: { in: ['pop', 'typewriter', 'drop'], loop: ['jitter', 'wave'], why: 'Wobbly hand-drawn letters suit a bouncy, slightly shaky entrance.' },
  lores: { in: ['build', 'scan', 'typewriter'], loop: ['none'], why: 'Square low-res letters look best assembled block by block.' },
  dash: { in: ['slide', 'zoom', 'glitch'], loop: ['jitter'], why: 'Leaning blocks already look fast, so they race in.' },
  melody: { in: ['zoom', 'rise', 'dissolve'], loop: ['pulse', 'shimmer'], why: 'Flared title letters want a big cinematic arrival.' },
  gothic: { in: ['dissolve', 'flicker', 'stamp'], loop: ['none'], why: 'Sharp old-style letters suit slow, moody arrivals.' },
  saloon: { in: ['stamp', 'slide', 'blinds'], loop: ['none'], why: 'Wide poster slabs slam on like a wanted sign.' },
  deco: { in: ['wipe', 'build', 'dissolve'], loop: ['shimmer'], why: 'One-pixel lines draw themselves on, like a neon sign.' },
};
for (const f of FONT_LIST) f.fits = FITS[f.id];

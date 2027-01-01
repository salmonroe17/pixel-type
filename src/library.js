// The one way into the illustration library from outside the app: an artifact, another project, a script.
// Everything it needs is plain code in this folder, so it runs in a browser or in Node with nothing installed.
//   import { find, draw, paint } from './src/library.js';
//   paint(canvas, 'st-cafe', seconds)                          a whole set
//   paint(canvas, 'st-cafe', seconds, { layers: BEHIND })      only what goes behind a person
//   paint(canvas, 'pk-coffee-cup', seconds)                    one see-through piece
import { ART } from './art.js';
import { ART_FPS } from './art-kit.js';
import { PARTS, PART_SCENES, SETS, stack } from './art-parts.js';

export const FPS = ART_FPS;
// What a person stands in front of, and what is laid over them.
export const BEHIND = ['sky', 'far', 'mid', 'near'], IN_FRONT = ['front', 'light'];

const PIECES = new Map([...ART, ...PARTS].map((p) => [p.id, p])), SCENES = new Map(PART_SCENES.map((s) => [s.id, s]));

// One plain entry per thing that can be drawn: illustrations, sets, then the separate pieces.
// `layered` means it can be drawn a few layers at a time.
export const catalog = () => [
  ...ART.map((p) => ({ id: p.id, name: p.name, kind: p.kind, w: p.w, h: p.h, ...(SCENES.has(p.id) ? { layered: true } : {}) })),
  ...SETS.map((s) => ({ id: s.id, name: s.name, kind: 'sets', w: s.w, h: s.h, layered: true, spots: s.spots })),
  ...PARTS.map((p) => ({ id: p.id, name: p.name, kind: 'pieces', w: p.w, h: p.h, layer: p.layer, group: p.group, from: p.from })),
];

// Everything whose name or id holds all the words, optionally of one kind: find('coffee cup', 'pieces').
export function find(words, kind) {
  const all = String(words).toLowerCase().split(/\s+/).filter(Boolean);
  return catalog().filter((c) => (!kind || c.kind === kind) && all.every((w) => `${c.name} ${c.id}`.toLowerCase().includes(w)));
}

// The pixels of one thing at a moment: { w, h, data } with data as RGBA.
export function draw(id, seconds = 0, { layers } = {}) {
  const scene = SCENES.get(id), piece = PIECES.get(id);
  if (scene && (layers || !piece)) return { w: scene.w, h: scene.h, data: stack(scene, seconds, layers) };
  if (!piece) throw new Error(`Nothing in the library is called "${id}".`);
  return { w: piece.w, h: piece.h, data: piece.draw(seconds) };
}

// Puts it on a canvas, one canvas pixel per grid pixel. Size the canvas with CSS and `image-rendering: pixelated`.
export function paint(canvas, id, seconds, options) {
  const { w, h, data } = draw(id, seconds, options);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), w, h), 0, 0);
}

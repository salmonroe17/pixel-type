// Turns one green-screen set into the frames of a clip: the part that goes behind a person,
// the part that goes in front of them, or the whole set. Shared by the Mac exporter
// (export-node.js) and the web copy (app/web-worker.js); keep it free of browser and Node APIs.
import { SETS, stack } from './art-parts.js';
import { ART_FPS } from './art-kit.js';
import { slugOf } from './export-args.js';

// What a person stands in front of, and what is laid over them.
const BACK = ['sky', 'far', 'mid', 'near'], FRONT = ['front', 'light'];
export const SET_PARTS = [['background', 'Behind you', BACK], ['foreground', 'In front of you', FRONT]];
const SECONDS = 12;

// spec: { set, part, scale, green }. `part` is 'background', 'foreground' or 'all'; `scale` is how many
// screen pixels each grid pixel becomes (8 makes 1920 by 1080); `green` fills the see-through part.
export function setClip(spec) {
  const set = SETS.find((s) => s.id === spec.set);
  if (!set) throw new Error(`No set called "${spec.set}".`);
  const layers = spec.part === 'all' ? null : (SET_PARTS.find(([id]) => id === spec.part) || SET_PARTS[0])[2];
  const scale = Math.max(1, Math.min(16, Math.round(Number(spec.scale)) || 8)), frames = SECONDS * ART_FPS;
  const frame = (f) => {
    const px = stack(set, f / ART_FPS, layers);
    if (spec.green) for (let o = 0; o < px.length; o += 4) if (!px[o + 3]) { px[o] = 0; px[o + 1] = 255; px[o + 2] = 0; px[o + 3] = 255; }
    return px;
  };
  return { info: { W: set.w, H: set.h, fps: ART_FPS, width: set.w * scale, height: set.h * scale, frames, duration: SECONDS }, frame, slug: slugOf(set.name) || set.id, set };
}

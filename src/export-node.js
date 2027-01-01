// Renders a clip with the engine and hands the frames to ffmpeg.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { renderFrame, renderStill, clipInfo, normalize, visibleLayers, LAYERS } from './engine.js';
import { FORMATS, ffmpegArgs, slugOf } from './export-args.js';
import { uiClip } from './ui-export.js';
import { setClip, SET_PARTS } from './art-export.js';

// Pipes frames into ffmpeg and gives back the file (or, for PNG frames, the folder) it wrote.
async function pipeFrames(info, format, outDir, base, frames, frameAt) {
  let target = path.join(outDir, `${base}.${format === 'still' ? 'png' : format}`);
  let shown = target;
  if (format === 'png') {
    shown = path.join(outDir, base);
    mkdirSync(shown, { recursive: true });
    target = path.join(shown, '%04d.png');
  }

  const ff = spawn('ffmpeg', ffmpegArgs(info, format, '-', target), { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = '';
  ff.stderr.on('data', (d) => { err += d; });
  const done = new Promise((resolve, reject) => {
    ff.on('error', (e) => reject(new Error(`Could not start ffmpeg: ${e.message}`)));
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(err.trim() || `ffmpeg exited with ${code}`))));
  });
  ff.stdin.on('error', () => {}); // ffmpeg's own error is reported through "close"

  for (let f = 0; f < frames; f++) {
    const px = frameAt(f);
    const buf = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  return shown;
}

// One Pixel UI piece as a clip. `spec` is described in ui-export.js.
export async function exportUi(spec, format = 'mov', outDir = 'exports') {
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}". Use mov, mp4, gif, png or still.`);
  // MP4 cannot be see-through, so a see-through piece goes out on green instead.
  const clip = uiClip(format === 'mp4' && (spec.bg || 'transparent') === 'transparent' ? { ...spec, bg: 'green' } : spec);
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(4, 14);
  mkdirSync(outDir, { recursive: true });
  const frames = format === 'still' ? 1 : clip.info.frames;
  const file = await pipeFrames(clip.info, format, outDir, `${clip.slug}-${stamp}`, frames, (f) => clip.frame(format === 'still' ? clip.still : f));
  return { file, frames, seconds: format === 'still' ? 0 : clip.info.duration };
}

// A green-screen set as two files in one folder: what goes behind the person and what goes in front.
// MP4 cannot be see-through, so there the foreground goes out on green.
export async function exportSet(spec, format = 'mov', outDir = 'exports', named) {
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}". Use mov, mp4, gif, png or still.`);
  const first = setClip({ ...spec, part: 'background' });
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(4, 14);
  const folder = path.join(outDir, named ? `${first.slug}-set` : `${first.slug}-set-${stamp}`), files = [];
  const frames = format === 'still' ? 1 : first.info.frames;
  mkdirSync(folder, { recursive: true });
  for (const [i, [part]] of SET_PARTS.entries()) {
    const clip = setClip({ ...spec, part, green: format === 'mp4' && part === 'foreground' });
    files.push(await pipeFrames(clip.info, format, folder, `${i + 1}-${part}`, frames, (f) => clip.frame(f)));
  }
  writeFileSync(path.join(folder, 'spots.json'), JSON.stringify({ set: first.set.id, name: first.set.name, scale: first.info.width / first.info.W, note: 'Grid pixels, 240 by 135. Multiply by scale for the clip. feet or seat is the y the person rests on; height is a standing adult.', spots: first.set.spots }, null, 2));
  return { folder, files, frames, seconds: format === 'still' ? 0 : first.info.duration };
}

// `only` exports one layer (see LAYERS in engine.js) in place of the whole clip.
export async function exportClip(spec, format = 'mov', outDir = 'exports', name, only) {
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}". Use mov, mp4, gif, png or still.`);
  const s = normalize(spec);
  // MP4 cannot be see-through, so a see-through clip goes out on green instead.
  if (format === 'mp4' && s.bg === 'transparent') s.bg = 'green';
  // A see-through layer has the same problem in MP4, and gets the same answer.
  const onGreen = format === 'mp4' && only && (only !== 'background' || s.bg === 'green');
  const info = clipInfo(s);

  const slug = slugOf(name || `${s.text}-${s.font}`) || 'clip';
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(4, 14);
  mkdirSync(outDir, { recursive: true });
  // A named clip keeps exactly that name; others get a time stamp.
  const base = name ? slug : `${slug}-${stamp}`;
  const frames = format === 'still' ? 1 : info.frames;
  const shown = await pipeFrames(info, format, outDir, base, frames, (f) => {
    const px = format === 'still' ? renderStill(s, only) : renderFrame(s, f, only);
    if (onGreen) for (let o = 0; o < px.length; o += 4) if (!px[o + 3]) { px[o] = 0; px[o + 1] = 255; px[o + 2] = 0; px[o + 3] = 255; }
    return px;
  });
  return { file: shown, frames, seconds: format === 'still' ? 0 : info.duration };
}

// The same clip as separate files, one per layer, in a folder of their own: background,
// illustrations and text. Each is the full frame size and length, so they line up when stacked.
export async function exportLayers(spec, format = 'mov', outDir = 'exports', name) {
  const s = normalize(spec);
  const slug = (name || `${s.text}-${s.font}`).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'clip';
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(4, 14);
  const folder = path.join(outDir, name ? `${slug}-layers` : `${slug}-layers-${stamp}`);
  const has = visibleLayers(s), files = [];
  let last;
  for (const [i, layer] of LAYERS.entries()) {
    if (!has.includes(layer.id)) continue;
    last = await exportClip(s, format, folder, `${i + 1}-${layer.id}`, layer.id);
    files.push(last.file);
  }
  return { folder, files, layers: has, frames: last.frames, seconds: last.seconds };
}

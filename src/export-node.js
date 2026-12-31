// Renders a clip with the engine and hands the frames to ffmpeg.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { renderFrame, renderStill, clipInfo, normalize } from './engine.js';
import { FORMATS, ffmpegArgs, slugOf } from './export-args.js';

export async function exportClip(spec, format = 'mov', outDir = 'exports', name) {
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}". Use mov, mp4, gif, png or still.`);
  const s = normalize(spec);
  // MP4 cannot be see-through, so a see-through clip goes out on green instead.
  if (format === 'mp4' && s.bg === 'transparent') s.bg = 'green';
  const info = clipInfo(s);

  const slug = slugOf(name || `${s.text}-${s.font}`) || 'clip';
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(4, 14);
  mkdirSync(outDir, { recursive: true });
  // A named clip keeps exactly that name; others get a time stamp.
  const base = name ? slug : `${slug}-${stamp}`;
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

  const frames = format === 'still' ? 1 : info.frames;
  for (let f = 0; f < frames; f++) {
    const buf = Buffer.from((format === 'still' ? renderStill(s) : renderFrame(s, f)).buffer);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  return { file: shown, frames, seconds: format === 'still' ? 0 : info.duration };
}

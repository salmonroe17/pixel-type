// Renders a clip with the engine and hands the frames to ffmpeg.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { renderFrame, renderStill, clipInfo, normalize } from './engine.js';

const FORMATS = {
  // See-through background, drops straight onto a timeline.
  mov: ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-vendor', 'apl0'],
  mp4: ['-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'],
  png: ['-pix_fmt', 'rgba'],
  // A looping picture for chats and posts; see-through pixels stay see-through.
  gif: ['-loop', '0'],
  // One PNG of the finished title, no motion.
  still: ['-frames:v', '1', '-pix_fmt', 'rgba'],
};

export async function exportClip(spec, format = 'mov', outDir = 'exports', name) {
  if (!FORMATS[format]) throw new Error(`Unknown format "${format}". Use mov, mp4, gif, png or still.`);
  const s = normalize(spec);
  // MP4 cannot be see-through, so a see-through clip goes out on green instead.
  if (format === 'mp4' && s.bg === 'transparent') s.bg = 'green';
  const info = clipInfo(s);

  const slug = (name || `${s.text}-${s.font}`).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'clip';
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

  const plain = format === 'png' || format === 'gif' || format === 'still';
  const colour = plain ? [] : ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  const matrix = plain ? '' : ':out_color_matrix=bt709';
  const gif = format === 'gif' ? ',split[a][b];[a]palettegen=reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128' : '';
  const args = [
    '-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${info.W}x${info.H}`, '-r', String(info.fps), '-i', '-',
    '-vf', `scale=${info.width}:${info.height}:flags=neighbor${matrix}${gif}`,
    ...FORMATS[format], ...colour, target,
  ];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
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

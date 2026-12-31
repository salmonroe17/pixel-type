// What ffmpeg is asked to do for each format. Shared by the Mac exporter (export-node.js)
// and the web copy (app/web-worker.js), so both make the same files.
export const FORMATS = {
  // See-through background, drops straight onto a timeline.
  mov: ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-vendor', 'apl0'],
  mp4: ['-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'],
  png: ['-pix_fmt', 'rgba'],
  // A looping picture for chats and posts; see-through pixels stay see-through.
  gif: ['-loop', '0'],
  // One PNG of the finished title, no motion.
  still: ['-frames:v', '1', '-pix_fmt', 'rgba'],
};

export const slugOf = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

// `info` is clipInfo(spec); `input` is "-" for frames on standard input, or a file of raw frames.
export function ffmpegArgs(info, format, input, target) {
  const plain = format === 'png' || format === 'gif' || format === 'still';
  const colour = plain ? [] : ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  const matrix = plain ? '' : ':out_color_matrix=bt709';
  const gif = format === 'gif' ? ',split[a][b];[a]palettegen=reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128' : '';
  return [
    '-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${info.W}x${info.H}`, '-r', String(info.fps), '-i', input,
    '-vf', `scale=${info.width}:${info.height}:flags=neighbor${matrix}${gif}`,
    ...FORMATS[format], ...colour, target,
  ];
}

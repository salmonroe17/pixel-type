// Web copy only: makes a clip inside the browser, with ffmpeg compiled for the web.
import { renderFrame, renderStill, clipInfo, normalize } from '/src/engine.js';
import { ffmpegArgs } from '/src/export-args.js';
import { uiClip } from '/src/ui-export.js';
import { setClip } from '/src/art-export.js';
import createCore from '/vendor/ffmpeg/ffmpeg-core.js';

let core;
async function load() {
  const at = (file) => new URL(`/vendor/ffmpeg/${file}`, import.meta.url).href;
  // The core reads the address of its .wasm file from the part after the "#".
  core = await createCore({ mainScriptUrlOrBlob: `${at('ffmpeg-core.js')}#${btoa(JSON.stringify({ wasmURL: at('ffmpeg-core.wasm') }))}` });
}

self.onmessage = async ({ data: { spec, format, only, ui, set } }) => {
  try {
    if (!core) await load();
    let info, frames, frameAt;
    if (set) {
      // One part of a green-screen set.
      const clip = setClip(set);
      info = clip.info;
      frames = format === 'still' ? 1 : info.frames;
      frameAt = (f) => clip.frame(f);
    } else if (ui) {
      // One Pixel UI piece. MP4 cannot be see-through, so a see-through piece goes out on green instead.
      const clip = uiClip(format === 'mp4' && (ui.bg || 'transparent') === 'transparent' ? { ...ui, bg: 'green' } : ui);
      info = clip.info;
      frames = format === 'still' ? 1 : info.frames;
      frameAt = (f) => clip.frame(format === 'still' ? clip.still : f);
    } else {
      const s = normalize(spec);
      // MP4 cannot be see-through, so a see-through clip goes out on green instead.
      if (format === 'mp4' && s.bg === 'transparent') s.bg = 'green';
      // A see-through layer has the same problem in MP4, and gets the same answer.
      const onGreen = format === 'mp4' && only && (only !== 'background' || s.bg === 'green');
      info = clipInfo(s);
      frames = format === 'still' ? 1 : info.frames;
      frameAt = (f) => {
        const px = format === 'still' ? renderStill(s, only) : renderFrame(s, f, only);
        if (onGreen) for (let o = 0; o < px.length; o += 4) if (!px[o + 3]) { px[o] = 0; px[o + 1] = 255; px[o + 2] = 0; px[o + 3] = 255; }
        return px;
      };
    }
    const size = info.W * info.H * 4;
    const raw = new Uint8Array(size * frames);
    for (let f = 0; f < frames; f++) { const px = frameAt(f); raw.set(new Uint8Array(px.buffer, px.byteOffset, size), f * size); }
    const log = [];
    core.setLogger(({ message }) => log.push(message));
    core.FS.writeFile('/in.raw', raw);
    core.FS.mkdir('/out');
    const code = core.exec(...ffmpegArgs(info, format, '/in.raw', format === 'png' ? '/out/%04d.png' : `/out/clip.${format === 'still' ? 'png' : format}`));
    const files = core.FS.readdir('/out').filter((n) => !n.startsWith('.')).sort().map((name) => ({ name, data: core.FS.readFile(`/out/${name}`) }));
    for (const { name } of files) core.FS.unlink(`/out/${name}`);
    core.FS.rmdir('/out');
    core.FS.unlink('/in.raw');
    core.reset();
    if (code !== 0 || !files.length) throw new Error(log.at(-1) || 'the clip could not be made');
    self.postMessage({ files }, files.map((f) => f.data.buffer));
  } catch (e) {
    core = null;   // Start afresh next time; a failed run can leave files behind.
    self.postMessage({ error: e?.message || String(e) });
  }
};

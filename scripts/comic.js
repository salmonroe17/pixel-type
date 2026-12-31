// Draws the README's comic as docs/images/comic.svg, with real Pixel Type stills on the screens.
//   node scripts/comic.js && node scripts/shots.js comic     (the second turns it into comic.png)
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportClip } from '../src/export-node.js';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../docs/images');
const tmp = mkdtempSync(path.join(tmpdir(), 'pixel-type-comic-'));
const still = async (name, spec) => `data:image/png;base64,${readFileSync((await exportClip(spec, 'still', tmp, name)).file).toString('base64')}`;
const TITLE = await still('a', { text: 'LEVEL UP', font: 'brick', treatment: 'block', palette: 'arcade', bg: '#1a1433', sky: 'grape', fx: ['twinkle'], icon: 'star', width: 480, height: 270, pixel: 3, scale: 2 });
const CLEAR = await still('b', { text: 'NEW VIDEO', font: 'brick', treatment: 'block', palette: 'candy', width: 480, height: 150, pixel: 3, scale: 2 });

const INK = '#1b1530', F = "'Chalkboard SE','Comic Sans MS',sans-serif";
const W = 480, H = 450, G = 24;
const st = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const text = (x, y, lines, size = 27, o = {}) => lines.map((l, i) => `<text x="${x}" y="${y + i * size * 1.18}" font-family="${o.f || F}" font-weight="700" font-size="${size}" text-anchor="${o.a || 'middle'}" fill="${o.fill || INK}" ${o.x || ''}>${l}</text>`).join('');
const shirt = '#ff4d8d', strip = '#ffd23f';
const caption = (lines) => `<rect x="-4" y="-4" width="${W + 8}" height="${20 + lines.length * 32}" fill="${strip}" ${st}/>` + text(W / 2, 34, lines, 25.5);
// A speech bubble with its tail pointing at tx,ty.
const bubble = (cx, y, w, lines, tx, ty, o = {}) => {
  const s = o.size || 26, h = lines.length * s * 1.18 + 22, b = y + h, k = Math.max(cx - w / 2 + 34, Math.min(cx + w / 2 - 34, tx));
  return `<path d="M${k - 13},${b - 6} L${tx},${ty} L${k + 13},${b - 6}" fill="#fff" ${st}/><rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="22" fill="#fff" ${st}/><path d="M${k - 11},${b - 5} L${k + 11},${b - 5}" stroke="#fff" stroke-width="8"/>` + text(cx, y + s * 1.05 + 8, lines, s);
};
const dots = (id, bg, c) => `<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="18" height="18" fill="${bg}"/><circle cx="9" cy="9" r="3.4" fill="${c}"/></pattern>`;
function person(x, y, o = {}) {
  const eye = {
    open: `<circle cx="-15" cy="-4" r="5" fill="${INK}"/><circle cx="19" cy="-4" r="5" fill="${INK}"/>`,
    bored: `<path d="M-24,-6h18M10,-6h18" ${st}/><circle cx="-14" cy="0" r="4" fill="${INK}"/><circle cx="20" cy="0" r="4" fill="${INK}"/>`,
    wide: `<circle cx="-15" cy="-5" r="13" fill="#fff" ${st}/><circle cx="21" cy="-5" r="13" fill="#fff" ${st}/><circle cx="-11" cy="-4" r="4" fill="${INK}"/><circle cx="25" cy="-4" r="4" fill="${INK}"/>`,
    happy: `<path d="M-24,-2q9,-13 18,0M11,-2q9,-13 18,0" fill="none" ${st}/>`,
  }[o.eyes || 'open'];
  const mouth = { smile: `<path d="M-9,18q12,13 26,0" fill="none" ${st}/>`, flat: `<path d="M-6,22h20" ${st}/>`, shout: `<ellipse cx="6" cy="25" rx="13" ry="15" fill="#8d1f3a" ${st}/>`, grin: `<path d="M-14,14h40q-4,24 -20,24t-20,-24z" fill="#fff" ${st}/>` }[o.mouth || 'smile'];
  const arm = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${shirt}" stroke-width="22" stroke-linecap="round"/>`;
  const arms = {
    desk: arm('M-48,96q-14,40 22,44M52,96q30,30 42,36') + `<circle cx="-22" cy="140" r="13" fill="#f2b48c" ${st}/><circle cx="96" cy="133" r="13" fill="#f2b48c" ${st}/>`,
    chin: arm('M52,100q34,14 6,-42') + `<circle cx="50" cy="42" r="15" fill="#f2b48c" ${st}/>`,
    up: arm('M-46,96q-44,-20 -38,-78M50,96q46,-20 40,-78') + `<circle cx="-84" cy="8" r="15" fill="#f2b48c" ${st}/><circle cx="90" cy="8" r="15" fill="#f2b48c" ${st}/>`,
  }[o.arms || 'desk'];
  return `<g transform="translate(${x},${y})"><path d="M-62,230V104q0,-36 40,-38h48q40,2 40,38V230z" fill="${shirt}" ${st}/><rect x="-12" y="44" width="30" height="30" fill="#e09b72" ${st}/>
 <path d="M-46,-14q-4,66 50,66t50,-66q0,-44 -50,-44t-50,44z" fill="#f2b48c" ${st}/>${o.sweat ? `<path d="M66,-34q14,18 0,24q-14,-6 0,-24z" fill="#7cc8ff" ${st}/>` : ''}
 <path d="M-50,-8q-12,-66 40,-66q70,-14 66,62q-10,-26 -26,-32q-50,12 -68,0q-10,12 -12,36z" fill="#33203f" ${st}/>${eye}${mouth}${arms}</g>`;
}
const desk = `<rect x="-4" y="392" width="${W + 8}" height="70" fill="#c98a55" ${st}/>`;
// The inside of a monitor is drawn 210 x 134.
const monitor = (x, y, inner, bg = '#20242f') => { const w = 226, h = 150; return `<rect x="${x + w / 2 - 20}" y="${y + h}" width="40" height="34" fill="#9aa0ad" ${st}/><rect x="${x + w / 2 - 54}" y="${y + h + 30}" width="108" height="12" rx="6" fill="#c3c8d2" ${st}/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${bg}" ${st}/><svg x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" viewBox="0 0 210 134">${inner}</svg>`; };
const burst = (x, y, word, fill = '#ff5f57') => `<g transform="translate(${x},${y})"><path d="M0,-92L22,-46L70,-72L60,-22L118,-14L72,18L104,66L46,52L30,100L0,60L-34,98L-44,50L-104,62L-70,16L-116,-18L-58,-24L-66,-74L-20,-46Z" fill="${fill}" ${st}/>${text(0, 14, [word], 40, { fill: '#fff', x: `stroke="${INK}" stroke-width="7" paint-order="stroke" transform="rotate(-8)"` })}</g>`;

// A video scene: sky, sun and hills.
const scene = (x, y, w, h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 160 90" preserveAspectRatio="none"><rect width="160" height="90" fill="#8ed0ff"/><circle cx="124" cy="24" r="13" fill="#ffe27a"/><path d="M0,62q40,-30 80,-6t80,-10V90H0z" fill="#4fbf6b"/><path d="M0,76q50,-18 100,-4t60,-6V90H0z" fill="#2f9550"/></svg>`;
// An editing timeline: the picture on top, clips underneath. `marks` adds keyframe diamonds.
const tracks = (marks) => [['#8ec5ff', 8, 96], ['#d8a6ff', 30, 150], ['#7ee0a8', 8, 60]].map(([c, x, w], i) => `<rect x="${x}" y="${88 + i * 15}" width="${w}" height="10" rx="3" fill="${c}"/>`).join('')
  + (marks ? Array.from({ length: 22 }, (_, i) => `<path transform="translate(${12 + (i % 11) * 18},${78 + Math.floor(i / 11) * 44}) rotate(45)" d="M-4,-4h8v8h-8z" fill="#ffd23f" stroke="${INK}" stroke-width="1.5"/>`).join('') : '')
  + `<path d="M118,70V134" stroke="#ff5f57" stroke-width="3"/>`;
const editor = (inner = '', marks = false) => scene(40, 6, 130, 62) + inner + tracks(marks);
const fontList = () => ['serif', 'cursive', 'monospace', 'fantasy', 'sans-serif'].map((f, i) => `<rect x="8" y="${6 + i * 25}" width="194" height="21" rx="5" fill="${i === 2 ? '#3a4260' : '#2b3040'}"/>${text(16, 23 + i * 25, ['Pixel Aa'], 16, { a: 'start', fill: '#fff', f })}<rect x="112" y="${13 + i * 25}" width="${50 + (i * 23) % 34}" height="7" rx="3" fill="#59607a"/>`).join('');
const img = (href, x, y, w, h) => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`;

const panels = [
  ['p1', caption(['Your video is almost done.']) + bubble(146, 72, 230, ['It just needs', 'a title!'], 128, 196) + desk + person(118, 278, { eyes: 'happy', mouth: 'grin' }) + monitor(236, 176, editor())],
  ['p2', caption(['You go looking for a pixel font.']) + desk + person(118, 286, { eyes: 'bored', mouth: 'flat', arms: 'chin' }) + monitor(236, 176, fontList()) + bubble(318, 72, 270, ['Font 212 of 4,000...'], 150, 236, { size: 24 })],
  ['p3', caption(['Then you animate it,', 'one letter at a time.']) + desk + person(112, 292, { eyes: 'wide', mouth: 'flat', sweat: 1 }) + monitor(236, 186, editor(text(105, 46, ['T I T L'], 22, { fill: '#fff', x: `stroke="${INK}" stroke-width="4" paint-order="stroke"` }), true)) + bubble(150, 98, 236, ['Keyframe 86...'], 126, 214)],
  ['p4', caption(['Then the background', 'will not come off.']) + desk + monitor(236, 216, editor(`<rect x="52" y="20" width="106" height="36" fill="#fff" stroke="${INK}" stroke-width="2"/>` + text(105, 46, ['TITLE'], 22))) + `<g transform="translate(388,152) scale(.68)">${burst(0, 0, 'ARGH!')}</g>` + person(118, 268, { eyes: 'wide', mouth: 'shout', arms: 'up' })],
  ['p5', caption(['Then you get Pixel Type. Type', 'the words and pick a look.']) + desk + person(104, 290, { eyes: 'happy', mouth: 'grin' }) + monitor(236, 186, img(TITLE, 0, 0, 210, 134)) + bubble(132, 98, 220, ['That was it?!'], 114, 208)],
  ['p6', caption(['It drops onto your video with', 'the background already gone.']) + desk + person(104, 290, { eyes: 'happy', mouth: 'smile' }) + monitor(236, 196, scene(0, 0, 210, 134) + img(CLEAR, 10, 34, 190, 60)) + bubble(170, 92, 300, ['It just needs...', 'nine more titles!'], 114, 208, { size: 24 })],
];
const bg = { p1: ['#cfe8ff', '#b5dafd'], p2: ['#e5defa', '#d3c6f5'], p3: ['#ffe0d1', '#ffcdb5'], p4: ['#ffe9a8', '#ffdc7a'], p5: ['#d4f5df', '#b5ecc8'], p6: ['#d9ccff', '#c5b2ff'] };
const TW = 3 * W + 4 * G, TH = 2 * H + 3 * G;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}" viewBox="0 0 ${TW} ${TH}"><defs>${Object.entries(bg).map(([k, [a, b]]) => dots('d' + k, a, b)).join('')}<clipPath id="c"><rect width="${W}" height="${H}" rx="10"/></clipPath></defs><rect width="${TW}" height="${TH}" rx="16" fill="#fff"/>${panels.map(([id, s], i) => `<g transform="translate(${G + (i % 3) * (W + G)},${G + Math.floor(i / 3) * (H + G)})"><g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#d${id})"/>${s}</g><rect width="${W}" height="${H}" rx="10" fill="none" stroke="${INK}" stroke-width="6"/></g>`).join('')}</svg>`;
writeFileSync(path.join(out, 'comic.svg'), svg);
console.log(`comic.svg  ${TW} x ${TH}`);

// bg is the backdrop used in the pickers. Clips keep their own background setting.
const P = (id, name, bg, fill, fill2, hi, shade, shadow, outline) => ({ id, name, bg, fill, fill2, hi, shade, shadow, outline });
export const PALETTE_LIST = [
  P('arcade', 'Arcade', '#1a1433', '#ffd23f', '#ff8c2e', '#fff3b0', '#d9422b', '#0d0a1f', '#7a1f2b'),
  P('gold', 'Gold', '#1f1808', '#ffcf40', '#e09a1a', '#fff2b8', '#9a6208', '#0f0b03', '#5a3a05'),
  P('lava', 'Lava', '#1c0a08', '#ff6b2c', '#ffc247', '#ffe9a8', '#a11d12', '#0d0403', '#4a0d08'),
  P('cherry', 'Cherry', '#26060c', '#ff2e4d', '#ff8095', '#ffc2cc', '#9a0f28', '#120306', '#5a0a18'),
  P('hot', 'Hot', '#e9bdf0', '#e8362a', '#ff7a3c', '#ff9a8c', '#9c1f2e', '#b98ac4', '#5a1030'),
  P('cream', 'Cream', '#f6ecd8', '#c9452b', '#e8902e', '#f6b98c', '#7a2416', '#d9c7a3', '#3d1a10'),
  P('peach', 'Peach', '#fff0e6', '#ff8a5c', '#ffc46b', '#ffe0c8', '#c9502c', '#ecc9b3', '#6e2814'),
  P('bubblegum', 'Bubblegum', '#ffe3f1', '#ff5fa8', '#ff9fd0', '#ffd6ea', '#c22a78', '#e9b3cf', '#7a1650'),
  P('sunset', 'Sunset', '#24124a', '#ff5fa2', '#7b5cff', '#ffc1dc', '#a3287a', '#120828', '#fff1f8'),
  P('candy', 'Candy', '#2a1238', '#ff7ad9', '#6ee7ff', '#ffd1f4', '#b23aa0', '#140819', '#4a1a66'),
  P('grape', 'Grape', '#1d1030', '#b98cff', '#6f4bd8', '#e6d6ff', '#4a2a9a', '#0d0718', '#2d1660'),
  P('toxic', 'Toxic', '#12081f', '#b6ff3b', '#a04bff', '#eaffc0', '#5a22b0', '#08040e', '#2a1050'),
  P('cyber', 'Cyber', '#0a0a1a', '#00f0ff', '#ff2bd6', '#d0fcff', '#0a7a99', '#04040c', '#2a0a5a'),
  P('ocean', 'Ocean', '#0b1d33', '#4fc3ff', '#1e7be0', '#c9f0ff', '#124a9c', '#050e1c', '#0a2c5c'),
  P('ice', 'Ice', '#e8f4ff', '#3aa0e8', '#7fd0ff', '#d6f1ff', '#1d5fa8', '#b7d3ea', '#123c6e'),
  P('soda', 'Soda', '#f1dadb', '#5a6a9a', '#8a7fb8', '#a9b6dd', '#39456e', '#c9a9b0', '#2c3558'),
  P('royal', 'Royal', '#0d1440', '#f5c542', '#e0902a', '#fff0b0', '#2a3fb8', '#060a22', '#1a2678'),
  P('mint', 'Mint', '#0f1f1a', '#9dffb0', '#2fd6a0', '#e6ffe9', '#1c8a6a', '#06100d', '#0b5a43'),
  P('lime', 'Lime', '#14200a', '#c6ff3d', '#6fd62a', '#f0ffc2', '#3d8a14', '#080d04', '#24500c'),
  P('forest', 'Forest', '#0e1a12', '#6fbf5f', '#2f8a4a', '#c8f0b0', '#1d5a34', '#060c08', '#123a22'),
  P('handheld', 'Handheld', '#0f380f', '#9bbc0f', '#8bac0f', '#c4e03a', '#306230', '#0a260a', '#1a4a1a'),
  P('mono', 'Mono', '#2a2a2e', '#ffffff', '#b8b8b8', '#ffffff', '#777777', '#0c0c0e', '#000000'),
  P('slate', 'Slate', '#1c232b', '#cfd8e3', '#8a9bb0', '#ffffff', '#5a6a80', '#0c1014', '#2c3846'),
  P('paper', 'Paper', '#f4f1ea', '#1f1f24', '#55555f', '#77777f', '#8a8a92', '#cfcabd', '#000000'),
];
export const PALETTES = Object.fromEntries(PALETTE_LIST.map((p) => [p.id, p]));

export const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v);

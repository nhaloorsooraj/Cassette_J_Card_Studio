// Built-in logos: original marks drawn as strokes, so they print sharp at any size and take any color.
// Letters sit on a 10-unit height. Each entry is [width, path].
const LOGO_LETTERS = {
  A: [7, 'M0 10V3a3 3 0 0 1 3-3h1a3 3 0 0 1 3 3v7M0 6h7'],
  C: [7, 'M7 0H3a3 3 0 0 0-3 3v4a3 3 0 0 0 3 3h4'],
  D: [7, 'M0 0h4a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H0z'],
  E: [6.5, 'M6.5 0H3a3 3 0 0 0-3 3v4a3 3 0 0 0 3 3h3.5M0 5h6'],
  F: [6.5, 'M6.5 0H3a3 3 0 0 0-3 3v7M0 5h6'],
  G: [7, 'M7 0H3a3 3 0 0 0-3 3v4a3 3 0 0 0 3 3h4V5.5H4'],
  H: [7, 'M0 0v10M7 0v10M0 5h7'],
  I: [0, 'M0 0v10'],
  L: [6, 'M0 0v7a3 3 0 0 0 3 3h3'],
  M: [10, 'M0 10V3a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v7M5 0v10'],
  N: [7, 'M0 10V3a3 3 0 0 1 3-3h1a3 3 0 0 1 3 3v7'],
  O: [7, 'M3 0h1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z'],
  P: [7, 'M0 10V0h4a3 3 0 0 1 0 6H0'],
  R: [7, 'M0 10V0h4a3 3 0 0 1 0 6H0M4 6a3 3 0 0 1 3 3v1'],
  S: [7, 'M7 0H2.5a2.5 2.5 0 0 0 0 5h2a2.5 2.5 0 0 1 0 5H0'],
  T: [8, 'M0 0h8M4 0v10'],
  U: [7, 'M0 0v7a3 3 0 0 0 3 3h1a3 3 0 0 0 3-3V0'],
  V: [7, 'M0 0l3.5 10L7 0'],
  Y: [7, 'M0 0v2a3 3 0 0 0 3 3h1a3 3 0 0 0 3-3V0M3.5 5v5'],
  2: [7, 'M0 0h4.5a2.5 2.5 0 0 1 0 5h-2A2.5 2.5 0 0 0 0 7.5V10h7'],
  ' ': [3, '']
};
// Sets a word with its top left corner at x, y. `weight` is the stroke in final units.
function logoWord(text, x, y, height, weight, gap = 3, extra = '') {
  const scale = height / 10;
  let left = 0;
  const paths = [...text].map(letter => {
    const [width, path] = LOGO_LETTERS[letter];
    const drawn = path && `<path transform="translate(${left})" d="${path}"/>`;
    left += width + gap;
    return drawn;
  }).join('');
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="INK" stroke-width="${weight / scale}" ${extra}>${paths}</g>`;
}
const logoWordWidth = (text, height, gap = 3) => ([...text].reduce((sum, letter) => sum + LOGO_LETTERS[letter][0] + gap, -gap)) * height / 10;
const centeredWord = (text, center, y, height, weight, gap, extra) => logoWord(text, center - logoWordWidth(text, height, gap) / 2, y, height, weight, gap, extra);

// name, drawing width and height, printed width in mm, artwork
const STUDIO_LOGOS = {
  // The last letter breaks into level-meter bars.
  hifi: { name: 'Hi-Fi', w: 88, h: 34, width: 22, body:
    logoWord('HI', 3, 4, 26, 5, 4) + logoWord('F', 50, 4, 26, 5) +
    '<path stroke="INK" stroke-width="5" d="M36.500 17h8"/><path fill="INK" d="M74 1.500h12v3.700H74zM74 8.100h12v3.700H74zM74 14.700h12v3.700H74zM74 21.300h12V25H74zM74 28h12v4.500H74z"/>' },
  // Lowercase, soft, with a tape reel for the o.
  lofi: { name: 'Lo-fi', w: 84, h: 40, width: 20, body:
    '<g fill="none" stroke="INK" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4v24a6 6 0 0 0 6 6h2"/><circle cx="32" cy="24" r="11.500"/><path d="M72 35V21M54 35V13a8 8 0 0 1 8-8h1M50 20h12"/></g><circle cx="72" cy="11" r="3.400" fill="INK"/>' +
    [0, 60, 120, 180, 240, 300].map(turn => `<path transform="rotate(${turn} 32 24)" stroke="INK" stroke-width="2.200" d="M32 12v5.500"/>`).join('') },
  // Two channels, one overlap.
  stereo: { name: 'Stereo', w: 72, h: 46, width: 18, body:
    '<path fill="INK" fill-rule="evenodd" d="M27 1a14 14 0 1 0 9 24.700A14 14 0 1 0 36 4.300 14 14 0 0 0 27 1zm9 6.500a11 11 0 0 1 0 15 11 11 0 0 1 0-15z"/>' +
    centeredWord('STEREO', 36, 35.5, 8.5, 2, 3.4) },
  // Chromium dioxide, set like a formula tile.
  chrome: { name: 'Chrome CrO₂', w: 60, h: 44, width: 15, body:
    '<path fill="INK" fill-rule="evenodd" d="M7 0h46l7 7v34a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V7zm1.200 3L3 8.200V41h54V8.200L51.800 3z"/>' +
    logoWord('C', 7.5, 9.5, 17, 3.6) + '<path fill="none" stroke="INK" stroke-width="3.600" d="M24.800 26.500V19a4 4 0 0 1 4-4h1.700"/>' + logoWord('O', 33.5, 9.5, 17, 3.6) + logoWord('2', 48.6, 21.5, 7, 1.8) +
    centeredWord('CHROME', 30, 33.5, 4, 1.1, 3.4) },
  // Three parallel lines per stroke, like machined grooves.
  metal: { name: 'Metal', w: 116, h: 28, width: 26, body:
    `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="116" height="28"><rect width="116" height="28" fill="#000"/>${[['#fff', 7], ['#000', 4.6], ['#fff', 1.8]].map(([tone, weight]) => logoWord('METAL', 6, 5, 18, weight, 5).replace('INK', tone)).join('')}</mask><rect width="116" height="28" fill="INK" mask="url(#m)"/>` },
  // A record groove that becomes a wave.
  analog: { name: 'Analog', w: 108, h: 32, width: 23, body:
    '<circle cx="16" cy="16" r="14.500" fill="none" stroke="INK" stroke-width="3"/><path fill="none" stroke="INK" stroke-width="3" d="M2 16c3.500-12 10.500-12 14 0s10.500 12 14 0"/>' + logoWord('ANALOG', 40, 10, 12, 2.7, 2.9) },
  // Broadcast plate with a recording light.
  live: { name: 'Recorded live', w: 74, h: 34, width: 18, body:
    `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="74" height="34"><rect width="74" height="34" fill="#fff"/><circle cx="14" cy="13.500" r="5.500"/>${logoWord('LIVE', 27, 7.5, 12, 3, 4).replace('INK', '#000')}${centeredWord('RECORDED', 37, 26, 3.6, 1, 4.6).replace('INK', '#000')}</mask><path fill="INK" mask="url(#m)" d="M6 0h62l6 6v25a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V6z"/>` },
  // Two reels and the tape between them.
  master: { name: 'From master tape', w: 84, h: 44, width: 20, body:
    '<g fill="none" stroke="INK" stroke-width="2.600"><circle cx="24" cy="14" r="12.500"/><circle cx="60" cy="14" r="12.500"/><path d="M24 26.500h36"/></g>' +
    [24, 60].flatMap(x => [0, 120, 240].map(turn => `<circle transform="rotate(${turn} ${x} 14)" cx="${x}" cy="8" r="3" fill="INK"/>`)).join('') + centeredWord('MASTER', 42, 33, 8.5, 2, 4) }
};
function logoMarkup(logo, ink) {
  // Mask ids must differ when several logos share one page.
  const id = `logo-${logo.name.replace(/\W/g, '')}`;
  const body = logo.body.replaceAll('INK', ink).replaceAll('id="m"', `id="${id}"`).replaceAll('url(#m)', `url(#${id})`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${logo.w} ${logo.h}" width="${logo.w * 12}" height="${logo.h * 12}">${body}</svg>`;
}
window.STUDIO_LOGOS = STUDIO_LOGOS;

// Cassette styles, layouts and badges. Styles recolor the generated layers and add one
// locked vector artwork per piece, so everything stays editable, undoable and printable.
const TAPE_STYLES = [
  // id, name, card, ink, accent, second, third, motif, title font, title weight, body font, cover, label, spine
  ['classic', 'Classic', '#E9E3D5', '#000000', '#B47C4A', '#7A6045', '#B4436C', 'none', 'display', 700, 'mono', 'classic', 'classic', 'plain'],
  ['chrome', 'Chrome', '#DDE2E7', '#10151C', '#1F4FD8', '#8FA3B8', '#10151C', 'eq', 'display', 800, 'mono', 'poster', 'classic', 'solid'],
  ['seventies', 'Seventies', '#F3D9A4', '#3B1A10', '#D9481C', '#F09A1A', '#7B2A16', 'arcs', 'google:Righteous', 400, 'sans', 'headline', 'classic', 'stripes'],
  ['synthwave', 'Synthwave', '#1B1040', '#FBE9FF', '#FF3D9A', '#FFB03B', '#27D7F5', 'sun', 'google:Audiowide', 400, 'mono', 'poster', 'album', 'solid'],
  ['citypop', 'City pop', '#BDEBF2', '#12304F', '#FF6F61', '#FFD166', '#1C8FB8', 'skyline', 'google:Shrikhand', 400, 'sans', 'headline', 'classic', 'stripes'],
  ['boombox', 'Boombox', '#E8262D', '#FFFFFF', '#141414', '#F7C600', '#FFFFFF', 'reels', 'google:Bungee', 400, 'sans', 'poster', 'album', 'solid'],
  ['dub', 'Dub plate', '#14532D', '#FFF7D1', '#F2B705', '#C8201E', '#0B1F12', 'rays', 'google:Alfa Slab One', 400, 'sans', 'band', 'classic', 'stripes'],
  ['punk', 'Punk zine', '#F7E600', '#0A0A0A', '#0A0A0A', '#E6005C', '#FFFFFF', 'shards', 'google:Permanent Marker', 400, 'mono', 'headline', 'ruled', 'solid'],
  ['jazz', 'Late jazz', '#0E2A52', '#F2F6FF', '#4FA3E3', '#E8502E', '#C9DDF2', 'geo', 'google:Bebas Neue', 400, 'sans', 'strip', 'album', 'solid'],
  ['lofi', 'Lo-fi', '#D9D2F0', '#2B2350', '#7C6BC9', '#F2A7B8', '#4A3F85', 'hills', 'google:Comfortaa', 700, 'sans', 'window', 'classic', 'plain'],
  ['notebook', 'Notebook', '#FBFCFF', '#1F3A93', '#D43A4B', '#A9C4E8', '#1F3A93', 'rules', 'google:Caveat', 700, 'google:Caveat', 'full', 'ruled', 'plain'],
  ['metal', 'Metal', '#0D0D0F', '#E6E8EC', '#A70F1A', '#5B616B', '#C9CED6', 'bolt', 'google:Metal Mania', 400, 'sans', 'poster', 'album', 'solid'],
  ['techno', 'Techno', '#F1F3F4', '#0B0B0B', '#FF4A00', '#0B0B0B', '#9AA3A8', 'check', 'google:Syncopate', 700, 'mono', 'tall', 'classic', 'solid'],
  ['ambient', 'Ambient', '#DCEFEA', '#12403A', '#4BA89A', '#A5D6CB', '#12403A', 'rings', 'google:Josefin Sans', 600, 'sans', 'window', 'album', 'plain'],
  ['disco', 'Disco', '#4A0E4E', '#FFEFC4', '#F5B82E', '#E0439B', '#8E2A93', 'dots', 'google:Fascinate', 400, 'sans', 'poster', 'classic', 'stripes'],
  ['indie', 'Indie', '#C9D8B6', '#22331D', '#5C7F45', '#E58B6B', '#22331D', 'waves', 'google:Abril Fatface', 400, 'sans', 'band', 'album', 'solid'],
  ['cinema', 'Cinema', '#5A0F1C', '#F8E3B0', '#D9A441', '#8F1F30', '#2A060C', 'curtain', 'google:Limelight', 400, 'sans', 'full', 'album', 'solid'],
  ['space', 'Space', '#070B1F', '#E9EEFF', '#8A7BFF', '#FF8E6E', '#2C3770', 'planet', 'google:Orbitron', 700, 'mono', 'poster', 'classic', 'plain'],
  ['blueprint', 'Blueprint', '#134B8A', '#EAF4FF', '#FFFFFF', '#6FA8DC', '#0D3868', 'grid', 'mono', 700, 'mono', 'band', 'ruled', 'plain'],
  ['tropical', 'Tropical', '#FFB7A1', '#0F3D3E', '#0F8B8D', '#EC4067', '#FFE66D', 'leaves', 'google:Pacifico', 400, 'sans', 'poster', 'classic', 'stripes']
].map(([id, name, bg, ink, accent, c2, c3, motif, title, titleWeight, body, cover, label, spine]) =>
  ({ id, name, motif, title, titleWeight, body, cover, label, spine, palette: { bg, ink, accent, c2, c3 } }));

// Cover positions in millimetres on the J-card front. `art` is the area kept free of text.
const COVER_LAYOUTS = {
  classic: { name: 'Framed', frame: true, kicker: [71.5, 20, 'center', 50], title: [71.5, 46, 'center', 50, 5.4], artist: [71.5, 70, 'center', 50], divider: [71.5, 78, 42], summary: [71.5, 85, 'center', 50] },
  poster: { name: 'Poster', art: [39, 0, 65, 62], title: [43.5, 71, 'left', 56, 7], artist: [43.5, 79, 'left', 56], kicker: [43.5, 91, 'left', 56], summary: [43.5, 95.5, 'left', 56] },
  headline: { name: 'Headline', title: [43.5, 11, 'left', 56, 7], artist: [43.5, 19, 'left', 56], art: [39, 26, 65, 63], kicker: [43.5, 95.5, 'left', 28], summary: [99.5, 95.5, 'right', 26] },
  band: { name: 'Band', kicker: [71.5, 9, 'center', 56], title: [71.5, 20, 'center', 56, 6.5], artist: [71.5, 28.5, 'center', 56], art: [39, 37, 65, 46], summary: [71.5, 92, 'center', 56] },
  strip: { name: 'Side strip', art: [39, 0, 18, 101.5], kicker: [61, 9, 'left', 39], title: [61, 46, 'left', 39, 7], artist: [61, 54, 'left', 39], divider: [80.5, 61, 39], summary: [61, 95, 'left', 39] },
  window: { name: 'Window', kicker: [71.5, 8, 'center', 53], art: [45, 14, 53, 53], title: [71.5, 76, 'center', 53, 6], artist: [71.5, 84, 'center', 53], summary: [71.5, 95, 'center', 53] },
  full: { name: 'Full art', art: [39, 0, 65, 101.5], panel: [71.5, 78, 55, 28], title: [71.5, 74, 'center', 49, 6], artist: [71.5, 81.5, 'center', 49], summary: [71.5, 87, 'center', 49] },
  tall: { name: 'Vertical title', art: [70, 0, 34, 101.5], title: [48, 97, 'left', 92, 12, -90], artist: [59, 97, 'left', 92, 2.8, -90], summary: [64.5, 97, 'left', 92, 2, -90] },
  minimal: { name: 'Minimal', kicker: [43.5, 9, 'left', 56], title: [43.5, 85, 'left', 56, 4.4], artist: [43.5, 91, 'left', 56], summary: [43.5, 95.8, 'left', 56] }
};
const TRACK_LAYOUTS = { stack: 'List', columns: 'Two columns', centered: 'Centered', fill: 'Large text' };
const LABEL_LAYOUTS = { classic: 'Centered', album: 'Album first', ruled: 'Ruled lines', split: 'Split' };
const SPINE_LAYOUTS = { plain: 'Plain', solid: 'Solid', stripes: 'Striped' };

const GOOGLE_STYLE_FONTS = [...new Set(TAPE_STYLES.flatMap(style => [style.title, style.body]).filter(id => id.startsWith('google:')))];

function readableOn(hex){
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b > .18 ? '#0B0B0B' : '#FFFFFF';
}

// ── Vector artwork ───────────────────────────────────────────────────────────
function motifShapes(type, w, h, p){
  const out = [], s = Math.min(w, h), range = n => [...Array(n).keys()];
  const rect = (x, y, rw, rh, fill, extra = '') => out.push(`<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${fill}" ${extra}/>`);
  const circle = (x, y, r, fill, extra = '') => out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`);
  const path = (d, fill, extra = '') => out.push(`<path d="${d}" fill="${fill}" ${extra}/>`);
  const line = (d, stroke, width) => path(d, 'none', `stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"`);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  if(type === 'eq'){
    rect(0, 0, w, h, p.accent);
    const n = Math.max(4, Math.round(w / 5)), step = w / n;
    range(n).forEach(i => {
      const level = .25 + .6 * Math.abs(Math.sin(i * 1.35 + .7)), cells = Math.floor(level * h / 3.4);
      range(cells).forEach(j => rect(i * step + .5, h - 3 - j * 3.4, step - 1, 2.4, j > cells - 3 ? p.bg : p.c2));
    });
  } else if(type === 'arcs'){
    const r = Math.max(w, h) * 1.02;
    [p.c3, p.accent, p.c2, p.bg, p.accent, p.c2, p.c3].forEach((fill, i) => circle(0, h, r * (1 - i * .125), fill));
  } else if(type === 'sun'){
    const horizon = h * .66, r = Math.min(w * .32, h * .4);
    out.push(`<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${p.c2}"/><stop offset="1" stop-color="${p.accent}"/></linearGradient></defs>`);
    circle(w / 2, horizon - r * .45, r, 'url(#g)');
    range(6).forEach(i => rect(0, horizon - r * .5 + i * r * .19, w, r * (.03 + i * .017), p.bg));
    rect(0, horizon, w, h - horizon, p.bg);
    range(7).forEach(i => { const y = horizon + (h - horizon) * (i / 6) ** 2; line(`M0 ${y}H${w}`, p.c3, .35); });
    range(17).forEach(i => line(`M${w / 2 + (i - 8) * w * .05} ${horizon}L${w / 2 + (i - 8) * w * .26} ${h}`, p.c3, .35));
  } else if(type === 'skyline'){
    circle(w * .7, h * .32, s * .2, p.c2);
    range(4).forEach(i => rect(0, h * (.44 + i * .035), w, h * .008, p.bg));
    let x = 0;
    while(x < w){
      const bw = 5 + random() * 7, bh = h * (.22 + random() * .42);
      rect(x, h - bh, bw, bh, random() > .45 ? p.c3 : p.accent);
      for(let wy = h - bh + 2; wy < h - 2; wy += 3) for(let wx = x + 1.2; wx < x + bw - 1.4; wx += 2.2) if(random() > .4) rect(wx, wy, 1, 1.5, p.c2);
      x += bw;
    }
  } else if(type === 'reels'){
    rect(0, 0, w, h, p.c2);
    const cw = Math.min(w * .9, h * 1.4), ch = cw * .63, x = (w - cw) / 2, y = (h - ch) / 2;
    rect(x, y, cw, ch, p.accent, `rx="${cw * .04}"`);
    rect(x + cw * .07, y + ch * .1, cw * .86, ch * .62, p.c3, `rx="${cw * .025}"`);
    rect(x + cw * .07, y + ch * .2, cw * .86, ch * .06, p.bg);
    rect(x + cw * .19, y + ch * .33, cw * .62, ch * .3, p.accent, `rx="${ch * .15}"`);
    [.32, .68].forEach(px => {
      circle(x + cw * px, y + ch * .48, ch * .115, p.c3);
      range(6).forEach(i => rect(x + cw * px - ch * .015, y + ch * .37, ch * .03, ch * .05, p.accent, `transform="rotate(${i * 60} ${x + cw * px} ${y + ch * .48})"`));
    });
    path(`M${x + cw * .2} ${y + ch}l${cw * .05} ${-ch * .18}h${cw * .5}l${cw * .05} ${ch * .18}z`, p.bg);
  } else if(type === 'rays'){
    rect(0, 0, w, h, p.c3);
    const cx = w / 2, cy = h, r = Math.hypot(w, h);
    range(18).forEach(i => {
      const a = Math.PI + i * Math.PI / 18, b = a + Math.PI / 18;
      path(`M${cx} ${cy}L${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}L${cx + r * Math.cos(b)} ${cy + r * Math.sin(b)}z`, [p.bg, p.accent, p.c2][i % 3]);
    });
    circle(cx, cy, s * .3, p.ink); circle(cx, cy, s * .22, p.c3); circle(cx, cy, s * .08, p.accent);
  } else if(type === 'shards'){
    rect(0, 0, w, h, p.accent);
    range(16).forEach(i => {
      const x = random() * w, y = random() * h, size = s * (.15 + random() * .4);
      path(`M${x} ${y}l${size} ${(random() - .5) * size}l${-size * random()} ${size}z`, [p.bg, p.c2, p.c3][i % 3]);
    });
  } else if(type === 'geo'){
    const columns = Math.max(1, Math.round(w / 18)), size = w / columns, rows = Math.ceil(h / size), fills = [p.accent, p.c2, p.c3, p.bg];
    range(rows).forEach(j => range(columns).forEach(i => {
      const x = i * size, y = j * size, k = (i * 3 + j * 5) % 4;
      rect(x, y, size, size, fills[(i + j) % 4]);
      const fill = fills[(i + j + 2) % 4];
      if(k === 0) circle(x + size / 2, y + size / 2, size * .36, fill);
      else if(k === 1) path(`M${x} ${y}h${size}a${size} ${size} 0 0 1 ${-size} ${size}z`, fill);
      else if(k === 2) path(`M${x} ${y + size}l${size} ${-size}v${size}z`, fill);
      else range(3).forEach(n => rect(x, y + n * size / 3, size, size / 6, fill));
    }));
  } else if(type === 'hills'){
    out.push(`<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${p.accent}"/><stop offset="1" stop-color="${p.c2}"/></linearGradient></defs>`);
    rect(0, 0, w, h, 'url(#g)'); circle(w * .68, h * .34, s * .13, p.bg);
    range(3).forEach(i => {
      const y = h * (.58 + i * .13);
      path(`M0 ${y}C${w * .25} ${y - h * (.16 - i * .06)} ${w * .4} ${y + h * .08} ${w * .62} ${y - h * .03}S${w * .9} ${y - h * .1} ${w} ${y}V${h}H0z`, p.c3, `opacity="${.4 + i * .3}"`);
    });
  } else if(type === 'rules'){
    for(let y = 8; y < h; y += 5.5) line(`M0 ${y}H${w}`, p.c2, .3);
    line(`M${w * .14} 0V${h}`, p.accent, .35);
  } else if(type === 'bolt'){
    out.push(`<defs><radialGradient id="g"><stop stop-color="${p.accent}"/><stop offset="1" stop-color="${p.bg}"/></radialGradient></defs>`);
    rect(0, 0, w, h, 'url(#g)');
    range(9).forEach(i => line(`M${w * random()} 0L${w * random()} ${h}`, p.c2, .25));
    path(`M${w * .58} 0L${w * .3} ${h * .55}H${w * .48}L${w * .38} ${h}L${w * .72} ${h * .4}H${w * .53}L${w * .7} 0z`, p.c3);
  } else if(type === 'check'){
    const size = w / Math.max(3, Math.round(w / 8.5)), rows = Math.ceil(h / size);
    range(rows).forEach(j => { const shrink = 1 - j / rows; range(Math.round(w / size)).forEach(i => {
      if((i + j) % 2 === 0) rect(i * size + size * (1 - shrink) / 2, j * size + size * (1 - shrink) / 2, size * shrink, size * shrink, j % 5 === 2 ? p.accent : p.c2);
    }); });
  } else if(type === 'rings'){
    rect(0, 0, w, h, p.c2);
    const r = Math.max(w, h) * .62;
    range(9).forEach(i => circle(w * .5, h * .5, r * (1 - i * .11), i % 2 ? p.bg : p.accent, `opacity="${.35 + i * .07}"`));
  } else if(type === 'dots'){
    rect(0, 0, w, h, p.c3);
    const step = 4.2;
    for(let y = step / 2, j = 0; y < h + step; y += step, j++) for(let x = (j % 2) * step / 2; x < w + step; x += step){
      const d = Math.hypot(x - w * .5, y - h * .5) / (Math.hypot(w, h) * .5);
      circle(x, y, Math.max(.3, 2.3 * (1 - d)), (j % 3) ? p.accent : p.c2);
    }
  } else if(type === 'waves'){
    rect(0, 0, w, h, p.accent);
    range(7).forEach(i => {
      const y = h * (.12 + i * .13), a = h * .07;
      path(`M0 ${y}q${w / 8} ${-a} ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0V${h}H0z`, [p.c2, p.bg, p.accent, p.c3][i % 4]);
    });
  } else if(type === 'curtain'){
    const n = Math.max(5, Math.round(w / 6)), step = w / n;
    range(n).forEach(i => { rect(i * step, 0, step + .1, h, p.c2); rect(i * step, 0, step * .4, h, p.c3, 'opacity=".55"'); });
    circle(w / 2, h * .33, s * .27, p.accent); circle(w / 2, h * .33, s * .235, p.c3);
    range(12).forEach(i => circle(w / 2 + s * .252 * Math.cos(i * Math.PI / 6), h * .33 + s * .252 * Math.sin(i * Math.PI / 6), s * .012, p.ink));
    path(`M${w / 2 - s * .07} ${h * .33 - s * .11}l${s * .19} ${s * .11}l${-s * .19} ${s * .11}z`, p.accent);
  } else if(type === 'planet'){
    range(60).forEach(() => circle(random() * w, random() * h, .15 + random() * .35, p.ink));
    circle(w * .55, h * .52, s * .27, p.c2); circle(w * .62, h * .46, s * .27, p.bg, 'opacity=".28"');
    path(`M${w * .55 - s * .45} ${h * .52 + s * .12}a${s * .47} ${s * .1} -15 1 0 ${s * .9} ${-s * .24}`, 'none', `stroke="${p.accent}" stroke-width="${s * .03}"`);
    circle(w * .2, h * .2, s * .06, p.c3);
  } else if(type === 'grid'){
    rect(0, 0, w, h, p.c3);
    for(let x = 0; x <= w; x += 4) line(`M${x} 0V${h}`, p.c2, x % 20 ? .1 : .3);
    for(let y = 0; y <= h; y += 4) line(`M0 ${y}H${w}`, p.c2, y % 20 ? .1 : .3);
    const outline = `fill-opacity="0" stroke="${p.accent}" stroke-width=".5"`, cw = Math.min(w * .7, h * 1.2), ch = cw * .62, x = (w - cw) / 2, y = (h - ch) / 2;
    rect(x, y, cw, ch, p.c3, outline + ' rx="2"'); rect(x + cw * .2, y + ch * .3, cw * .6, ch * .32, p.c3, outline + ` rx="${ch * .16}"`);
    [.33, .67].forEach(px => { circle(x + cw * px, y + ch * .46, ch * .1, p.c3, outline); });
  } else if(type === 'leaves'){
    rect(0, 0, w, h, p.c3); circle(w * .5, h * .42, s * .25, p.c2);
    [[0, h, -60], [0, h, -25], [w, h, -120], [w, h, -155], [0, 0, 40], [w, 0, 140]].forEach(([x, y, angle], i) => {
      const L = s * .62;
      out.push(`<g transform="translate(${x} ${y}) rotate(${angle})">`);
      range(9).forEach(n => { const px = L * (.12 + n * .1), leaf = L * .3 * (1 - n * .07);
        [1, -1].forEach(d => path(`M${px} 0q${leaf * .7} ${d * leaf * .25} ${leaf} ${d * leaf}q${-leaf * .9} ${-d * leaf * .2} ${-leaf} ${-d * leaf}`, i % 2 ? p.accent : p.ink)); });
      out.push('</g>');
    });
  }
  return out.join('');
}
function svgImage(w, h, body, background = ''){
  const base = background ? `<rect width="${w}" height="${h}" fill="${background}"/>` : '';
  // A large intrinsic size keeps the artwork sharp at print resolution.
  return 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * 20)}" height="${Math.round(h * 20)}" viewBox="0 0 ${w} ${h}">${base}${body}</svg>`);
}
const motifImage = (type, w, h, p) => svgImage(w, h, motifShapes(type, w, h, p), p.bg);
function spineImage(kind, p){
  const w = JCARD_SPINE_W, h = JCARD_H;
  const stripe = (y, fill) => `<rect y="${y}" width="${w}" height="2" fill="${fill}"/>`;
  return kind === 'solid' ? svgImage(w, h, '', p.accent) :
    svgImage(w, h, [p.accent, p.c2, p.c3].map((fill, i) => stripe(2 + i * 2.6, fill) + stripe(h - 4 - i * 2.6, fill)).join(''), p.bg);
}
function labelImage(kind, p){
  let body = `<rect y="19.5" width="89" height="12" fill="${p.accent}"/><rect y="32.3" width="89" height="1" fill="${p.c2}"/><rect y="34" width="89" height=".6" fill="${p.c3}"/>`;
  if(kind === 'ruled') body = [8.5, 14, 37.5, 43].map(y => `<rect x="7" y="${y}" width="75" height=".25" fill="${p.c2}"/>`).join('') + `<rect y="18.6" width="89" height=".9" fill="${p.accent}"/>`;
  if(kind === 'split') body = `<rect x="0" y="0" width="30" height="45" fill="${p.accent}"/><rect x="30" width="1.2" height="45" fill="${p.c2}"/><rect x="31.8" width=".6" height="45" fill="${p.c3}"/>`;
  return svgImage(89, 45, body, p.bg);
}

// ── Applying a design ────────────────────────────────────────────────────────
const layerWithRole = (pieceId, role) => state[pieceId].layers.find(layer => layer.role === role);
const currentDesign = () => state.jcard.design || { style: 'classic', cover: 'classic', tracks: 'stack', label: 'classic', spine: 'plain' };
const styleById = id => TAPE_STYLES.find(style => style.id === id) || TAPE_STYLES[0];
const designPalette = design => design.palette || styleById(design.style).palette;

function setRole(pieceId, role, props){
  state[pieceId].layers.filter(layer => layer.role === role).forEach(layer => Object.assign(layer, props));
}
function setArt(pieceId, role, name, src, box){
  const before = state[pieceId].layers, index = before.findIndex(layer => layer.role === role), old = before[index];
  const layers = before.filter(layer => layer.role !== role);
  if(src){
    const [x, y, w, h] = box, image = new Image();
    image.onload = render;
    image.src = src;
    const art = { id: uid(), type: 'image', role, name, src, _img: image, x: x + w / 2, y: y + h / 2, w, h, rotation: 0, opacity: 1, locked: true, home: box.join() };
    // New colors keep the artwork where the person put it, as long as the layout is the same.
    if(old?.home === art.home){
      const { src: _src, _img, name: _name, ...kept } = old;
      layers.splice(index, 0, { ...art, ...kept });
    } else layers.unshift(art);
  }
  state[pieceId].layers = layers;
}
// Seeded decorations come and go with layouts, but never return after the user deleted them.
function toggleSeedLayer(role, visible){
  const piece = state.jcard;
  if(!visible) piece.layers = piece.layers.filter(layer => layer.role !== role);
  else if(!layerWithRole('jcard', role) && !(piece.deletedDynamicKeys || []).includes(role)){
    const template = window.defaultLayerTemplates.jcard.find(layer => layer.role === role);
    const art = piece.layers.findLastIndex(layer => ['styleArt', 'spineArt', 'coverArt'].includes(layer.role));
    if(template) piece.layers.splice(art + 1, 0, { ...structuredClone(template), id: uid() });
  }
}

function paintDesign(design){
  const p = designPalette(design), onAccent = readableOn(p.accent);
  currentTextColor = p.ink;
  defaultFontSettings.color = p.ink;
  for(const piece of PIECES) state[piece.id].bgColor = p.bg;
  for(const piece of PIECES) for(const layer of state[piece.id].layers){
    if(!layer.role) continue;
    if(['text', 'wraptext'].includes(layer.type)) layer.color = p.ink;
    if(layer.role === 'frontFrame' || layer.role === 'frontDivider'){ layer.fill = p.accent; delete layer.stroke; }
    if(layer.role === 'coverPanel') layer.fill = p.bg;
  }
  if(design.spine === 'solid') setRole('jcard', 'spineText', { color: onAccent });
  for(const side of ['A', 'B']){
    const id = `label-${side.toLowerCase()}`, band = design.label === 'classic' || design.label === 'album';
    if(design.style === 'classic' && design.label === 'classic' && !design.palette) setArt(id, 'labelArt', '', null);
    else setArt(id, 'labelArt', 'Label design', labelImage(design.label, p), [0, 0, 89, 45]);
    if(layerWithRole(id, 'labelArt') && (band || design.label === 'split')){
      setRole(id, 'labelStereo', { color: onAccent });
      if(band) setRole(id, `labelSide${side}`, { color: onAccent });
    }
  }
  const cover = COVER_LAYOUTS[design.cover] || COVER_LAYOUTS.classic, motif = styleById(design.style).motif;
  const photo = layerWithRole('jcard', 'coverArt');
  setArt('jcard', 'styleArt', 'Style artwork', cover.art && !photo ? motifImage(motif === 'none' ? 'reels' : motif, cover.art[2], cover.art[3], p) : null, cover.art);
  setArt('jcard', 'spineArt', 'Spine design', design.spine === 'plain' ? null : spineImage(design.spine, p), [JCARD_FLAP_W, 0, JCARD_SPINE_W, JCARD_H]);
}

function fitPhoto(zone){
  const photo = layerWithRole('jcard', 'coverArt');
  if(!photo || !zone || !photo._img?.naturalWidth) return;
  const [x, y, w, h] = zone, source = photo._img.naturalWidth / photo._img.naturalHeight, target = w / h;
  const side = Math.max(0, (1 - target / source) / 2), end = Math.max(0, (1 - source / target) / 2);
  Object.assign(photo, { x: x + w / 2, y: y + h / 2, w, h, rotation: 0, crop: { left: side, right: side, top: end, bottom: end }, cropBaseSize: { w, h } });
}

function placeCover(design){
  const layout = COVER_LAYOUTS[design.cover] || COVER_LAYOUTS.classic;
  toggleSeedLayer('frontFrame', !!layout.frame);
  toggleSeedLayer('frontDivider', !!layout.divider);
  toggleSeedLayer('coverKicker', !!layout.kicker);
  state.jcard.layers = state.jcard.layers.filter(layer => layer.role !== 'coverPanel');
  if(layout.panel){
    const [x, y, w, h] = layout.panel;
    const index = state.jcard.layers.findLastIndex(layer => ['styleArt', 'spineArt', 'coverArt'].includes(layer.role));
    state.jcard.layers.splice(index + 1, 0, { id: uid(), type: 'rect', role: 'coverPanel', name: 'Title panel', fill: designPalette(design).bg, x, y, w, h, rotation: 0, opacity: 1 });
  }
  if(layout.divider) setRole('jcard', 'frontDivider', { x: layout.divider[0], y: layout.divider[1], w: layout.divider[2] });
  for(const [key, role, size] of [['kicker', 'coverKicker', 1.8], ['title', 'albumName', 5.4], ['artist', 'artistName', 2.5], ['summary', 'coverTrackSummary', 2]]){
    if(!layout[key]) continue;
    const [x, y, align, fitW, custom, rotation = 0] = layout[key];
    setRole('jcard', role, { x, y, align, fitW, size: custom || size, rotation });
  }
  if(!layout.summary) setRole('jcard', 'coverTrackSummary', { opacity: 0 });
  if(layout.art) fitPhoto(layout.art);
}

function trackPositions(layout, countA, countB){
  const x = JCARD_FLAP_W + JCARD_SPINE_W, limit = tracklistSettings.showProductionInfo ? 87 : 97, rows = countA + countB;
  const columns = layout === 'columns';
  const space = columns ? (limit - 21) / Math.max(countA, countB, 1) : (limit - 31) / Math.max(rows, 1);
  const row = Math.min(layout === 'fill' ? 7 : 4.3, space), size = Math.min(layout === 'fill' ? 4.2 : 2.8, row * .65);
  const centered = layout === 'centered', align = centered ? 'center' : 'left', fitW = columns ? 27 : 57;
  const place = (left, top, count) => ({
    head: { x: centered ? 71.5 : left, y: top, align, size: Math.min(3.4, row * .8 + 1), fitW },
    tracks: [...Array(count).keys()].map(i => ({ x: centered ? 71.5 : left + (columns ? 0 : 2), y: top + 6 + i * row, align, size, fitW }))
  });
  const top = place(x + 3, 15, countA);
  return { A: top, B: columns ? place(x + 34.5, 15, countB) : place(x + 3, 15 + 6 + countA * row + 4, countB) };
}
function trackListLayers(side){
  const layers = state['jcard-back'].layers;
  return { head: layers.find(layer => layer.role === `backSide${side}`), tracks: layers.filter(layer => layer.role === `backTrack${side}`) };
}
function placeTracks(design, textSize = true){
  const a = trackListLayers('A'), b = trackListLayers('B');
  const positions = trackPositions(design.tracks, a.tracks.length, b.tracks.length);
  for(const [side, current] of [['A', a], ['B', b]]){
    const target = positions[side];
    const apply = (layer, props) => { if(!layer) return; const { size, ...rest } = props; Object.assign(layer, rest, textSize ? { size } : { size: Math.min(layer.size, size) }); };
    apply(current.head, target.head);
    current.tracks.forEach((layer, i) => apply(layer, target.tracks[i]));
  }
  const center = design.tracks === 'centered';
  setRole('jcard-back', 'backHeader', { x: center ? 71.5 : 42, align: center ? 'center' : 'left', fitW: 58 });
}
// True while nobody has dragged the list, so adding songs may re-space it safely.
window.tracksFollowLayout = () => {
  const a = trackListLayers('A'), b = trackListLayers('B');
  const target = trackPositions(currentDesign().tracks, a.tracks.length, b.tracks.length);
  const near = (layer, spot) => !layer || (Math.abs(layer.x - spot.x) < .01 && Math.abs(layer.y - spot.y) < .01);
  return [['A', a], ['B', b]].every(([side, item]) => near(item.head, target[side].head) && item.tracks.every((layer, i) => near(layer, target[side].tracks[i])));
};
window.relayoutTracks = () => { placeTracks(currentDesign(), false); render(); };

// Where every generated label text belongs, by role, in millimetres.
window.labelSpots = (layout, side) => {
  const spots = {}, set = (role, props) => { spots[role] = { ...spots[role], ...props }; };
  const tracks = `labelTracks${side}`, letter = `labelSide${side}`;
  set('labelStereo', { x: 5, y: 25.5, align: 'left', size: 2.4, fitW: 12 });
  set(letter, { x: 79.5, y: 25.5, align: 'center', size: 3.8, fitW: 15 });
  if(layout === 'album'){
      set('labelAlbum', { x: 44.5, y: 7.5, align: 'center', size: 5, fitW: 70 }); set('labelArtist', { x: 44.5, y: 14.5, align: 'center', size: 2.8, fitW: 74 });
      set(tracks, { x: 44.5, y: 38.2, align: 'center', size: 2.1, maxW: 80, fitH: 6 }); set('labelYear', { x: 44.5, y: 42.8, align: 'center', size: 1.5, fitW: 60 });
  } else if(layout === 'ruled'){
      set('labelAlbum', { x: 8, y: 6.2, align: 'left', size: 3.4, fitW: 72 }); set('labelArtist', { x: 8, y: 11.8, align: 'left', size: 3, fitW: 72 });
      set(tracks, { x: 44.5, y: 34.4, align: 'left', size: 2, maxW: 74, fitH: 5.4 }); set('labelYear', { x: 81, y: 40.6, align: 'right', size: 1.9, fitW: 70 });
  } else if(layout === 'split'){
      set('labelAlbum', { x: 60.5, y: 7, align: 'center', size: 4, fitW: 45 }); set('labelArtist', { x: 60.5, y: 13, align: 'center', size: 2.7, fitW: 48 });
      set(tracks, { x: 60.5, y: 36.5, align: 'center', size: 2, maxW: 50, fitH: 8 }); set('labelYear', { x: 60.5, y: 42.6, align: 'center', size: 1.5, fitW: 46 });
      set('labelStereo', { x: 15, y: 38, align: 'center', size: 2.4, fitW: 24 });
  } else {
    set('labelArtist', { x: 44.5, y: 5, align: 'center', size: 3, fitW: 68 }); set(tracks, { x: 44.5, y: 13.8, align: 'center', size: 2.2, maxW: 74, fitH: 9 });
    set('labelAlbum', { x: 44.5, y: 37.4, align: 'center', size: 3.4, fitW: 76 }); set('labelYear', { x: 44.5, y: 42.2, align: 'center', size: 1.6, fitW: 70 });
  }
  return spots;
};
function placeLabels(design){
  for(const side of ['A', 'B']){
    const id = `label-${side.toLowerCase()}`;
    for(const [role, spot] of Object.entries(window.labelSpots(design.label, side))) setRole(id, role, spot);
    state[id].layers.forEach(layer => { delete layer.autoSize; });
  }
}
window.placeDefaultLabels = () => placeLabels(currentDesign());
function setDesignFonts(design){
  const style = styleById(design.style), body = style.body;
  const type = (piece, role, font, weight) => state[piece].layers.filter(layer => layer.role === role).forEach(layer =>
    Object.assign(layer, { font: fontForText(layer.text, font), fontWeight: weight, bold: weight >= 700 }));
  type('jcard', 'albumName', style.title, style.titleWeight);
  type('jcard', 'flapSideTitle', style.title, style.titleWeight);
  for(const role of ['coverKicker', 'coverTrackSummary', 'artistName', 'spineText']) type('jcard', role, body, 700);
  for(const side of ['A', 'B']){
    type('jcard-back', `backSide${side}`, style.title, style.titleWeight);
    type('jcard-back', `backTrack${side}`, body === 'mono' ? 'sans' : body, 400);
    type(`label-${side.toLowerCase()}`, 'labelAlbum', style.title, style.titleWeight);
    type(`label-${side.toLowerCase()}`, `labelSide${side}`, style.title, style.titleWeight);
  }
  type('jcard-back', 'backHeader', body, 700);
}
function placeSpine(design){
  setRole('jcard', 'spineText', { x: 32.75, y: 50.75, align: 'center', rotation: 90, fitW: design.spine === 'stripes' ? 80 : 94 });
}

async function applyDesign(change, message){
  pushHistory();
  const design = { ...currentDesign(), ...change };
  if(change.style){
    const style = styleById(change.style);
    delete design.palette;
    for(const key of ['cover', 'label', 'spine']) if(!change[key]) design[key] = style[key];
  }
  state.jcard.design = design;
  selectedLayerId = null; selectedTrackGroup = null;
  closeInlineEdit();
  if(change.style) setDesignFonts(design);
  if(change.style || change.cover) placeCover(design);
  if(change.style || change.label) placeLabels(design);
  if(change.style || change.spine) placeSpine(design);
  if(change.tracks) placeTracks(design);
  paintDesign(design);
  window.tidyLabels();
  clearFontPanel(); syncImageControls(); updateLayerToolbar();
  updateBgSwatchIndicator(currentState().bgColor); setColorMode(activeColorMode);
  render();
  refreshDesignPanel();
  projectHistory.scheduleUpdate();
  if(message) notify(message, { label: 'Undo', run: undo });
  if(change.style) await window.loadProjectFonts();
}
window.applyDesign = applyDesign;
// A new photo takes the place of the style artwork.
window.placePhotoInLayout = () => {
  const layout = COVER_LAYOUTS[state.jcard.design?.cover];
  if(currentPieceId !== 'jcard' || !layout?.art) return;
  fitPhoto(layout.art);
  state.jcard.layers = state.jcard.layers.filter(layer => layer.role !== 'styleArt');
};

// ── Panel ────────────────────────────────────────────────────────────────────
const measure = document.createElement('canvas').getContext('2d');
window.miniCover = miniCover;
function miniCover(design, titleText){
  const p = designPalette(design), style = styleById(design.style), layout = COVER_LAYOUTS[design.cover];
  const cover = document.createElement('span');
  cover.className = 'mini-cover';
  cover.style.cssText = `background:${p.bg};color:${p.ink}`;
  const box = (x, y, w, h, css) => {
    const item = document.createElement('i');
    item.style.cssText = `left:${(x - 39) / .65}%;top:${y / 1.015}%;width:${w / .65}%;height:${h / 1.015}%;${css}`;
    cover.append(item);
  };
  if(layout.art) box(...layout.art, `background:url(${motifImage(style.motif === 'none' ? 'reels' : style.motif, layout.art[2], layout.art[3], p)}) center/100% 100%`);
  if(layout.frame) box(43.5, 8.25, 56, 85, `border:1px solid ${p.accent}`);
  if(layout.panel){ const [x, y, w, h] = layout.panel; box(x - w / 2, y - h / 2, w, h, `background:${p.bg}`); }
  const title = titleText || document.getElementById('albumNameInput').value || 'Album';
  measure.font = `${style.titleWeight} 100px ${fontDefinition(style.title).css}`;
  const titleWidth = measure.measureText(title.toUpperCase()).width / 100;
  for(const key of ['title', 'artist']){
    const [x, y, align, fit, size = 2.5, rotation = 0] = layout[key];
    if(key === 'artist'){
      const w = Math.min(fit, 24), left = align === 'left' ? x : x - w / 2;
      rotation ? box(x - .8, y - w, 1.6, w, `background:${p.ink};opacity:.7`) : box(left, y - .8, w, 1.6, `background:${p.ink};opacity:.7`);
      continue;
    }
    const text = document.createElement('b');
    text.textContent = title;
    text.style.cssText = `left:${(x - 39) / .65}%;top:${y / 1.015}%;font:${style.titleWeight} ${Math.min(size, fit / titleWidth) / .65}cqw ${fontDefinition(style.title).css};transform:${rotation ? `rotate(${rotation}deg) ` : ''}translate(${align === 'center' ? '-50%' : '0'},-50%)`;
    cover.append(text);
  }
  return cover;
}
function sketch(body, w = 60, h = 40){
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
}
const bars = list => list.map(([x, y, w, h = 2.4, o = 1]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="currentColor" opacity="${o}"/>`).join('');
const holes = '<circle cx="15" cy="21" r="3.4" fill="none" stroke="currentColor"/><circle cx="45" cy="21" r="3.4" fill="none" stroke="currentColor"/>';
const SKETCHES = {
  tracks: {
    stack: bars([[8, 5, 14, 3], ...[11, 15, 19].map(y => [10, y, 30, 1.8, .55]), [8, 25, 14, 3], ...[31, 35].map(y => [10, y, 30, 1.8, .55])]),
    columns: bars([[6, 6, 12, 3], [33, 6, 12, 3], ...[13, 18, 23, 28].flatMap(y => [[6, y, 20, 1.8, .55], [33, y, 20, 1.8, .55]])]),
    centered: bars([[23, 5, 14, 3], ...[11, 15, 19].map((y, i) => [15 + i * 2, y, 30 - i * 4, 1.8, .55]), [23, 25, 14, 3], ...[31, 35].map(y => [16, y, 28, 1.8, .55])]),
    fill: bars([[6, 4, 18, 4], ...[12, 18].map(y => [8, y, 44, 3.4, .55]), [6, 24, 18, 4], [8, 32, 44, 3.4, .55]])
  },
  label: {
    classic: holes + bars([[20, 4, 20, 3], [10, 9, 40, 1.6, .5], [18, 31, 24, 3], [24, 36, 12, 1.5, .5]]),
    album: holes + bars([[12, 4, 36, 5], [22, 11, 16, 2, .5], [10, 31, 40, 1.6, .5], [14, 34, 32, 1.6, .5]]),
    ruled: holes + bars([[6, 5, 26, 3], [6, 9.5, 48, .7, .6], [6, 12, 18, 2.4], [6, 15.6, 48, .7, .6], [6, 30, 40, 1.6, .5], [6, 35, 48, .7, .6]]),
    split: '<rect width="20" height="40" fill="currentColor" opacity=".3"/>' + holes + bars([[26, 5, 28, 4], [30, 11, 20, 2, .5], [26, 31, 28, 1.6, .5]])
  },
  spine: {
    plain: bars([[27, 8, 6, 24]]),
    solid: '<rect x="21" width="18" height="40" fill="currentColor" opacity=".35"/>' + bars([[27, 8, 6, 24]]),
    stripes: bars([[21, 2, 18, 2, .4], [21, 5.5, 18, 2, .7], [27, 11, 6, 18], [21, 32.5, 18, 2, .7], [21, 36, 18, 2, .4]])
  }
};
function choiceGrid(id, entries, selected, build, choose){
  const grid = document.getElementById(id);
  grid.replaceChildren(...entries.map(([key, name]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.dataset.choice = key;
    button.setAttribute('aria-pressed', String(key === selected));
    const art = build(key);
    if(typeof art === 'string') button.innerHTML = art; else button.append(art);
    button.append(Object.assign(document.createElement('span'), { textContent: name }));
    button.addEventListener('click', () => choose(key, name));
    return button;
  }));
}
function refreshDesignPanel(){
  if(!document.querySelector('[data-panel="style"].active')) return;
  const design = currentDesign(), palette = designPalette(design);
  const focus = document.activeElement?.closest?.('.choice'), grid = focus?.parentElement.id, key = focus?.dataset.choice;
  choiceGrid('styleGrid', TAPE_STYLES.map(style => [style.id, style.name]), design.style,
    id => miniCover({ style: id, cover: styleById(id).cover }), (style, name) => applyDesign({ style }, `${name} style applied`));
  choiceGrid('coverLayoutGrid', Object.entries(COVER_LAYOUTS).map(([id, item]) => [id, item.name]), design.cover,
    cover => miniCover({ ...design, cover }), cover => { if(currentPieceId !== 'jcard') switchPiece('jcard'); applyDesign({ cover }); });
  choiceGrid('trackLayoutGrid', Object.entries(TRACK_LAYOUTS), design.tracks, id => sketch(SKETCHES.tracks[id]),
    tracks => { if(currentPieceId !== 'jcard-back') switchPiece('jcard-back'); applyDesign({ tracks }); });
  choiceGrid('labelLayoutGrid', Object.entries(LABEL_LAYOUTS), design.label, id => sketch(SKETCHES.label[id]),
    label => { if(currentPiece().shape !== 'label') switchPiece('label-a'); applyDesign({ label }); });
  choiceGrid('spineLayoutGrid', Object.entries(SPINE_LAYOUTS), design.spine, id => sketch(SKETCHES.spine[id]),
    spine => { if(currentPieceId !== 'jcard') switchPiece('jcard'); applyDesign({ spine }); });
  document.querySelectorAll('[data-palette]').forEach(input => { input.value = palette[input.dataset.palette].toLowerCase(); });
  if(grid) document.querySelector(`#${grid} [data-choice="${key}"]`)?.focus();
}
window.refreshDesignPanel = refreshDesignPanel;
document.getElementById('btnAllStyles').addEventListener('click', event => {
  const all = document.getElementById('styleGrid').classList.toggle('all');
  event.currentTarget.textContent = all ? 'Show fewer styles' : `Show all ${TAPE_STYLES.length} styles`;
});

document.querySelectorAll('[data-palette]').forEach(input => input.addEventListener('change', () =>
  applyDesign({ palette: { ...designPalette(currentDesign()), [input.dataset.palette]: input.value } })));
document.getElementById('btnShuffleStyle').addEventListener('click', () => {
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const style = pick(TAPE_STYLES.filter(item => item.id !== currentDesign().style));
  const cover = pick(Object.keys(COVER_LAYOUTS).filter(id => COVER_LAYOUTS[id].art));
  applyDesign({ style: style.id, cover, label: pick(Object.keys(LABEL_LAYOUTS)), spine: pick(Object.keys(SPINE_LAYOUTS)) }, `${style.name} with the ${COVER_LAYOUTS[cover].name} layout`);
});

// Colors taken from the cover photo: the common tones become card, accent and stripes.
function paletteFromImage(image){
  const sample = document.createElement('canvas');
  sample.width = sample.height = 48;
  const context = sample.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, 48, 48);
  const data = context.getImageData(0, 0, 48, 48).data, bins = new Map();
  for(let i = 0; i < data.length; i += 4){
    if(data[i + 3] < 200) continue;
    const key = [0, 1, 2].map(c => data[i + c] >> 5).join();
    const bin = bins.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    bin.n++; bin.r += data[i]; bin.g += data[i + 1]; bin.b += data[i + 2];
    bins.set(key, bin);
  }
  const colors = [...bins.values()].map(({ n, r, g, b }) => {
    const rgb = [r / n, g / n, b / n];
    return { n, rgb, vivid: Math.max(...rgb) - Math.min(...rgb), hex: '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('') };
  }).sort((a, b) => b.n - a.n);
  if(!colors.length) return null;
  const bg = colors[0], picked = [bg], apart = (color, gap) => picked.every(item => Math.hypot(...item.rgb.map((v, i) => v - color.rgb[i])) > gap);
  const ranked = colors.slice().sort((a, b) => b.vivid * Math.sqrt(b.n) - a.vivid * Math.sqrt(a.n));
  while(picked.length < 4) picked.push(ranked.find(color => apart(color, 70)) || ranked.find(color => apart(color, 25)) || { ...bg, hex: readableOn(bg.hex) });
  return { bg: bg.hex, ink: readableOn(bg.hex), accent: picked[1].hex, c2: picked[2].hex, c3: picked[3].hex };
}
document.getElementById('btnPaletteFromPhoto').addEventListener('click', () => {
  const image = artworkImages[selectedArtworkIdx]?.img || layerWithRole('jcard', 'coverArt')?._img;
  if(!image){ showEditorTab('artwork'); notify('Add a cover photo first, then take its colors.'); return; }
  const palette = paletteFromImage(image);
  if(palette) applyDesign({ palette }, 'Colors taken from your photo');
});

// ── Badges ───────────────────────────────────────────────────────────────────
const badgeText = (x, y, size, text, extra = '') => `<text x="${x}" y="${y}" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="${size}" text-anchor="middle" fill="INK" ${extra}>${text}</text>`;
const BADGES = [
  ['Cassette', 30, 19, '<path fill-rule="evenodd" fill="INK" d="M2 0h26a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2zm1 2.5v10h24v-10zM8 5h14a2.7 2.7 0 0 1 0 5.4H8A2.7 2.7 0 0 1 8 5zm.2 1.4a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm13.6 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/>'],
  ['Stereo', 30, 12, '<rect x=".5" y=".5" width="29" height="11" rx="5.5" fill="none" stroke="INK"/>' + badgeText(15, 8.1, 5.6, 'STEREO')],
  ['C-60', 20, 20, '<circle cx="10" cy="10" r="9.3" fill="none" stroke="INK" stroke-width="1.2"/>' + badgeText(10, 11.6, 6, 'C-60') + badgeText(10, 15.6, 2.2, 'MINUTES')],
  ['C-90', 20, 20, '<circle cx="10" cy="10" r="9.3" fill="none" stroke="INK" stroke-width="1.2"/>' + badgeText(10, 11.6, 6, 'C-90') + badgeText(10, 15.6, 2.2, 'MINUTES')],
  ['Chrome tape', 30, 14, '<path fill="INK" d="M0 0h30v2H0zM0 12h30v2H0z"/>' + badgeText(15, 7.2, 4.4, 'TYPE II') + badgeText(15, 10.7, 2.4, 'CHROME BIAS')],
  ['Side A', 16, 16, '<rect width="16" height="16" rx="3" fill="INK"/><path fill="PAPER" fill-rule="evenodd" d="M6.2 3h3.6l3.2 10h-2.8l-.5-1.8H6.3L5.8 13H3zm.8 6h2L8 5.5z"/>'],
  ['Side B', 16, 16, '<rect width="16" height="16" rx="3" fill="INK"/><path fill="PAPER" fill-rule="evenodd" d="M4 3h5a2.8 2.8 0 0 1 1.8 4.9A2.9 2.9 0 0 1 9.3 13H4zm2.6 2.1v1.9h1.8a.95.95 0 0 0 0-1.9zm0 3.8v2h2.1a1 1 0 0 0 0-2z"/>'],
  ['Transport keys', 40, 8, '<path fill="INK" d="M0 4l5-4v8zM5 4l5-4v8zM15 0l7 4-7 4zM27 0h2.5v8H27zM31 0h2.5v8H31z"/><circle cx="37.2" cy="4" r="2.8" fill="#D7263D"/>'],
  ['Level meter', 28, 16, '<rect x=".5" y=".5" width="27" height="15" rx="2" fill="none" stroke="INK"/><path d="M4 9a14 14 0 0 1 20 0" fill="none" stroke="INK" stroke-width=".8"/><path d="M19 5.8A14 14 0 0 1 24 9" fill="none" stroke="#D7263D" stroke-width="1.6"/><path d="M14 14l6-8.5" stroke="INK" stroke-width=".8"/>' + badgeText(8, 13.5, 2.8, 'VU')],
  ['Mixtape', 34, 12, '<path fill="INK" d="M0 0h34l-3 6 3 6H0l3-6z"/><text x="17" y="8" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="5" text-anchor="middle" fill="PAPER">MIXTAPE</text>'],
  ['Sound waves', 34, 10, [...Array(17).keys()].map(i => { const h = 1.5 + 8 * Math.abs(Math.sin(i * .9 + .4)); return `<rect x="${i * 2}" y="${5 - h / 2}" width="1.2" height="${h}" rx=".6" fill="INK"/>`; }).join('')],
  ['Heart', 18, 16, '<path fill="INK" d="M9 16C3 11.5 0 8.5 0 4.8A4.7 4.7 0 0 1 9 3a4.7 4.7 0 0 1 9 1.8C18 8.5 15 11.5 9 16z"/>'],
  ['Star', 18, 18, '<path fill="INK" d="M9 0l2.7 6 6.3.7-4.7 4.4 1.3 6.5L9 14.3l-5.6 3.3 1.3-6.5L0 6.7 6.3 6z"/>'],
  ['Record', 18, 18, '<path fill="INK" fill-rule="evenodd" d="M9 0a9 9 0 1 1 0 18A9 9 0 0 1 9 0zm0 5.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm0 2.7a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z"/>'],
  ['Headphones', 18, 17, '<path fill="INK" d="M9 0a9 9 0 0 0-9 9v5a3 3 0 0 0 3 3h2V9H2.3a6.7 6.7 0 0 1 13.4 0H13v8h2a3 3 0 0 0 3-3V9a9 9 0 0 0-9-9z"/>'],
  ['Home recorded', 24, 24, '<circle cx="12" cy="12" r="11.3" fill="none" stroke="INK" stroke-width="1"/><path fill="INK" d="M12 4.5l6 5h-1.5V14h-9V9.5H6z"/>' + badgeText(12, 18, 2.7, 'RECORDED') + badgeText(12, 21, 2.2, 'AT HOME')]
].map(([name, w, h, body]) => ({ name, w, h, body }));
const badgeImage = (badge, ink, paper) => svgImage(badge.w, badge.h, badge.body.replaceAll('INK', ink).replaceAll('PAPER', paper));
const badgeColor = document.getElementById('badgeColor');
let badgeColorChosen = false;
let badgeColorStarted = false;
badgeColor.addEventListener('input', () => {
  badgeColorChosen = true;
  // A selected logo or sticker takes the new color right away.
  const layer = selectedLayer(), badge = layer?.role === 'badge' && BADGES.find(item => item.name === layer.name);
  const logo = layer?.role === 'logo' && window.STUDIO_LOGOS[layer.logoId];
  if(!badge && !logo) return;
  if(!badgeColorStarted){ pushHistory(); badgeColorStarted = true; }
  const image = new Image(), ink = badgeColor.value;
  image.onload = render;
  image.src = layer.src = badge ? badgeImage(badge, ink, readableOn(ink)) : `data:image/svg+xml,${encodeURIComponent(logoMarkup(logo, ink))}`;
  layer._img = image;
});
badgeColor.addEventListener('change', () => { badgeColorChosen = true; badgeColorStarted = false; });
window.stickerColor = () => badgeColorChosen ? badgeColor.value : readableOn(currentState().bgColor);
document.getElementById('badgeGrid').append(...BADGES.map(badge => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'badge-choice';
  button.title = button.ariaLabel = `Add ${badge.name}`;
  button.innerHTML = `<svg viewBox="0 0 ${badge.w} ${badge.h}">${badge.body.replaceAll('INK', 'currentColor').replaceAll('PAPER', 'var(--surface)')}</svg><span>${badge.name}</span>`;
  button.addEventListener('click', () => {
    pushHistory();
    const p = currentPiece(), ink = window.stickerColor(), image = new Image();
    const src = badgeImage(badge, ink, readableOn(ink)), scale = Math.min(1, 24 / badge.w);
    image.onload = render; image.src = src;
    const layer = { id: uid(), type: 'image', role: 'badge', name: badge.name, src, _img: image, x: p.w === JCARD_W ? 71.5 : p.w / 2, y: p.h / 2, w: badge.w * scale, h: badge.h * scale, rotation: 0, opacity: 1 };
    currentState().layers.push(layer);
    selectedLayerId = layer.id;
    clearFontPanel(); syncImageControls(); render(); updateLayerToolbar();
    notify(`${badge.name} added. Drag it into place.`);
  });
  return button;
}));

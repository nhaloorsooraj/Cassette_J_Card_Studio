// Keeps cassette labels readable: fits the song list, finds collisions, and repairs them.
(() => {
  const SMALLEST = 1.7; // mm. Below this a printed song list cannot be read.
  const paper = document.createElement('canvas').getContext('2d');
  const sideOf = id => id === 'label-b' ? 'B' : 'A';
  const labelIds = ['label-a', 'label-b'];

  function setFont(layer, size){
    const weight = layer.fontWeight || (layer.bold ? 700 : 400);
    paper.font = `${layer.italic ? 'italic ' : ''}${weight} ${size * MM_PX}px ${fontDefinition(layer.font).css}`;
  }
  const spacing = layer => (layer.letterSpacing || 0) / MM_PX;
  const textWidth = (layer, text) => paper.measureText(text).width / MM_PX + Math.max(0, text.length - 1) * spacing(layer);
  function wrap(layer, text, size){
    setFont(layer, size);
    const lines = [], shown = layer.allCaps || layer.textCase === 'upper' ? text.toUpperCase() : text;
    for(const paragraph of shown.split('\n')){
      let line = '';
      for(const word of paragraph.split(' ')){
        const longer = line ? `${line} ${word}` : word;
        if(line && textWidth(layer, longer) > (layer.maxW || 75)){ lines.push(line); line = word; } else line = longer;
      }
      lines.push(line);
    }
    return lines;
  }
  const spotOf = (id, role) => window.labelSpots(state.jcard.design?.label || 'classic', sideOf(id))[role];
  const inPlace = (id, layer) => { const spot = spotOf(id, layer.role); return !!spot && Math.abs(spot.x - layer.x) < .01 && Math.abs(spot.y - layer.y) < .01; };
  const songLayer = id => state[id].layers.find(layer => layer.role === `labelTracks${sideOf(id)}`);
  const notes = { 'label-a': '', 'label-b': '' };

  // Tries the full list first, then drops times, then shrinks. A list that would be unreadable is left off.
  function tidySongs(id){
    const layer = songLayer(id);
    notes[id] = '';
    if(!layer || layer.isCustom || tracklistSettings.hideTracklist || !inPlace(id, layer)) return;
    if(layer.autoSize !== undefined && Math.abs(layer.autoSize - layer.size) > .001) return; // sized by hand
    if(layer.leftOff && !layer.hidden){ layer.leftOff = false; layer.keepSongs = true; } // turned back on in Layers
    const tracks = id === 'label-b' ? tracksB : tracksA, spot = spotOf(id, layer.role), wanted = tracklistSettings.labelFormat;
    const options = [[wanted, true], [wanted, false], ...(wanted === 'lines' ? [['bullet', false]] : [])];
    const fits = (text, size) => wrap(layer, text, size).length * size * (layer.lineHeight || 1.35) <= spot.fitH;
    let choice = null;
    for(const floor of [Math.max(SMALLEST, spot.size - .25), SMALLEST]){
      for(const [format, times] of options){
        const text = formatTracklistForLabel(tracks, format, { times, plain: true });
        for(let size = spot.size; size >= floor - .001 && !choice; size -= .1) if(fits(text, size)) choice = { text, size, format, times };
        if(choice) break;
      }
      if(choice) break;
    }
    if(!choice){
      layer.text = formatTracklistForLabel(tracks, 'bullet', { times: false, plain: true });
      layer.size = layer.autoSize = SMALLEST;
      if(!layer.keepSongs){ layer.hidden = layer.leftOff = true; notes[id] = 'left-off'; }
      else notes[id] = 'tiny';
      return;
    }
    if(layer.leftOff) layer.hidden = layer.leftOff = false;
    layer.text = choice.text;
    layer.size = layer.autoSize = Math.round(choice.size * 10) / 10;
    if(choice.format !== wanted) notes[id] = 'in-a-row';
    else if(!choice.times && tracklistSettings.showDuration && tracks.some(track => track.time && track.time !== '0:00')) notes[id] = 'no-times';
  }
  window.tidyLabels = () => labelIds.forEach(tidySongs);

  // Real ink boxes in millimetres. Rotated items are left to the person's eye.
  function inkBox(layer){
    if(layer.type === 'text' || layer.type === 'wraptext'){
      let size = layer.size, lines;
      if(layer.type === 'text'){
        setFont(layer, size);
        lines = applyCase(String(layer.text), layer.textCase || (layer.allCaps ? 'upper' : 'none')).split('\n');
        const widest = Math.max(...lines.map(line => textWidth(layer, line)));
        if(layer.fitW > 0 && widest > layer.fitW) size *= layer.fitW / widest;
      } else {
        lines = wrap(layer, String(layer.text), size);
        while(layer.fitH > 0 && lines.length * size * (layer.lineHeight || 1.35) > layer.fitH && size > 1){ size *= .94; lines = wrap(layer, String(layer.text), size); }
      }
      setFont(layer, size);
      const w = Math.max(...lines.map(line => textWidth(layer, line))), step = size * (layer.lineHeight || (layer.type === 'text' ? 1.25 : 1.35));
      const h = (lines.length - 1) * step + size * .85, wrapped = layer.type === 'wraptext', half = (layer.maxW || 75) / 2;
      const left = layer.align === 'center' ? layer.x - w / 2 : layer.align === 'right' ? layer.x + (wrapped ? half : 0) - w : layer.x - (wrapped ? half : 0);
      const middle = wrapped ? layer.y - step / 2 : layer.y;
      return { x: left, y: middle - h / 2, w, h };
    }
    const w = layer.type === 'circle' ? layer.r * 2 : layer.w, h = layer.type === 'circle' ? layer.r * 2 : layer.type === 'line' ? layer.thickness || 1 : layer.h;
    return { x: layer.x - w / 2, y: layer.y - h / 2, w, h };
  }
  const overlap = (a, b, slack = .25) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > slack && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > slack;
  const roomy = (box, pad) => ({ x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 });
  const nameOf = layer => layer.role?.startsWith('labelTracks') ? 'the song list' : `“${String(layer.text || layer.name || layer.type).split('\n')[0].slice(0, 24)}”`;
  const checked = id => state[id].layers.filter(layer => !layer.hidden && layer.opacity !== 0 && !layer.rotation && !['labelArt'].includes(layer.role) &&
    (['text', 'wraptext', 'barcode'].includes(layer.type) || ['logo', 'badge'].includes(layer.role)) && (layer.type === 'image' || layer.type === 'barcode' || String(layer.text).trim()));
  function troubleWith(id, layer, box, others){
    const piece = PIECES.find(item => item.id === id), shape = state[id].labelShape || {};
    const cut = shape.bevelEnabled === false || shape.bevelTop === false ? 0 : Number(shape.bevelSize ?? 6);
    if(box.x < .4 || box.y < .4 || box.x + box.w > piece.w - .4 || box.y + box.h > piece.h - .4 ||
      box.x + box.y < cut || piece.w - box.x - box.w + box.y < cut) return `${nameOf(layer)} runs over the edge`;
    if(piece.reelHoles.some(hole => Math.hypot(Math.max(box.x, Math.min(hole.x, box.x + box.w)) - hole.x, Math.max(box.y, Math.min(hole.y, box.y + box.h)) - hole.y) < hole.r - .1)) return `${nameOf(layer)} covers a reel hole`;
    const hit = others.find(other => other.layer !== layer && overlap(box, other.box));
    return hit ? `${nameOf(layer)} and ${nameOf(hit.layer)} overlap` : '';
  }
  window.checkLabel = id => {
    const items = checked(id).map(layer => ({ layer, box: inkBox(layer) })), found = [];
    items.forEach((item, i) => {
      const trouble = troubleWith(id, item.layer, item.box, items.slice(i + 1));
      if(trouble) found.push({ layer: item.layer, trouble });
    });
    return found;
  };
  // Generated text returns to its layout; things the person added move to the nearest free place.
  window.repairLabel = id => {
    pushHistory();
    const spots = window.labelSpots(state.jcard.design?.label || 'classic', sideOf(id));
    const bad = window.checkLabel(id);
    if(!bad.length) return true;
    for(const layer of state[id].layers) if(spots[layer.role]){ Object.assign(layer, spots[layer.role], { rotation: 0 }); delete layer.autoSize; }
    const songs = songLayer(id);
    if(songs) songs.isCustom = false;
    tidySongs(id);
    const items = checked(id), fixed = items.filter(layer => spots[layer.role]).map(layer => ({ layer, box: inkBox(layer) }));
    for(const layer of items.filter(item => !spots[item.role])){
      const start = { x: layer.x, y: layer.y };
      const places = [start];
      for(let y = 2; y <= 43; y += 1.5) for(let x = 3; x <= 86; x += 1.5) places.push({ x, y });
      places.sort((a, b) => Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y));
      // Keep a clear millimetre around it, and make added text smaller only when no place is big enough.
      const size = layer.size, scales = layer.type === 'text' ? [1, .85, .7, .55] : [1];
      const free = scales.some(scale => {
        if(size) layer.size = size * scale;
        return places.some(place => { Object.assign(layer, place); return !troubleWith(id, layer, roomy(inkBox(layer), .9), fixed); });
      });
      if(!free) Object.assign(layer, start, size ? { size } : {});
      fixed.push({ layer, box: inkBox(layer) });
    }
    render();
    return !window.checkLabel(id).length;
  };

  const status = document.getElementById('labelStatus');
  function showStatus(){
    if(currentPiece().shape !== 'label') return;
    const id = currentPieceId, bad = window.checkLabel(id), note = notes[id];
    const say = (kind, text, label, run) => {
      const line = Object.assign(document.createElement('span'), { textContent: text });
      status.className = `check-note ${kind}`;
      status.replaceChildren(line);
      if(label) status.append(Object.assign(document.createElement('button'), { type: 'button', className: 'text-btn', textContent: label, onclick: run }));
    };
    if(bad.length) say('warn', `${bad[0].trouble[0].toUpperCase()}${bad[0].trouble.slice(1)}.${bad.length > 1 ? ` ${bad.length - 1} more to fix.` : ''}`, 'Fix it for me', () => {
      notify(window.repairLabel(id) ? 'Label tidied' : 'There is not enough room. Make an item smaller or remove one.', { label: 'Undo', run: undo });
    });
    else if(note === 'left-off') say('info', 'There are too many songs to read at label size, so the list is left off. It is still on the J-card.', 'Show it anyway', () => {
      pushHistory(); const songs = songLayer(id); songs.hidden = songs.leftOff = false; songs.keepSongs = true; tidySongs(id); render();
    });
    else if(note === 'tiny') say('info', 'The song list is very small. It may be hard to read in print.');
    else if(note === 'no-times') say('good', 'Everything fits. Song lengths are left off to keep it readable.');
    else if(note === 'in-a-row') say('good', 'One song per line does not fit, so they run on.');
    else say('good', 'Everything fits.');
  }
  window.refreshLabelCheck = showStatus;
  // Web fonts change text widths when they arrive.
  document.fonts.addEventListener?.('loadingdone', () => { window.tidyLabels(); window.queuePiecePreviews?.(); });
})();

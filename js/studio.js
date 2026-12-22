// Studio conveniences: messages, autosave, saved designs, track tools, shortcuts and drag and drop.
const $id = id => document.getElementById(id);

// ── Messages ─────────────────────────────────────────────────────────────────
let snackTimer = 0;
window.notify = (text, action) => {
  const bar = $id('snackbar');
  bar.replaceChildren(Object.assign(document.createElement('span'), { textContent: text }));
  if(action){
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: action.label });
    button.addEventListener('click', () => { bar.classList.remove('open'); action.run(); });
    bar.append(button);
  }
  bar.classList.add('open');
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => bar.classList.remove('open'), Math.max(4000, text.length * 75));
};
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => { if(event.target === dialog || event.target.closest('[data-close]')) dialog.close(); });
});

// ── Autosave ─────────────────────────────────────────────────────────────────
let autosaveTimer = 0, autosavedSignature = '', autosaveStopped = false;
const designSignature = snapshot => JSON.stringify(snapshot, (key, value) =>
  key === 'currentPieceId' ? undefined : typeof value === 'string' && value.startsWith('data:') ? value.length + value.slice(-24) : value);
async function autosave(){
  clearTimeout(autosaveTimer);
  if(autosaveStopped || document.body.inert) return;
  const snapshot = getProjectSnapshot(), signature = designSignature(snapshot);
  if(signature === autosavedSignature) return;
  const status = $id('projectSaveStatus');
  try{
    await projectStorage.save(snapshot);
    autosavedSignature = signature;
    status.textContent = 'Saved in this browser';
  }catch(error){
    console.error('Autosave failed:', error);
    status.textContent = 'Autosave is off. Use Save to keep a file.';
  }
}
// Only a person's own input starts a save.
for(const type of ['input', 'change', 'click', 'pointerup', 'keyup', 'drop']) document.addEventListener(type, event => {
  if(!event.isTrusted) return;
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(autosave, 900);
}, true);
document.addEventListener('visibilitychange', () => { if(document.hidden && autosavedSignature) autosave(); });
window.startAutosave = () => { autosavedSignature = designSignature(getProjectSnapshot()); };
window.stopAutosave = () => { autosaveStopped = true; clearTimeout(autosaveTimer); };

// ── Saved designs ────────────────────────────────────────────────────────────
async function listDesigns(){
  const list = $id('designList');
  list.replaceChildren();
  let designs = [];
  try{ designs = (await projectStorage.readAll('design:')).sort((a, b) => b.saved - a.saved); }
  catch(error){ list.textContent = 'This browser is blocking storage, so designs cannot be kept here.'; return; }
  if(!designs.length) list.textContent = 'No saved designs yet. Save the one you are working on to start your shelf.';
  for(const design of designs){
    const card = document.createElement('div');
    card.className = 'design-card';
    const open = document.createElement('button');
    open.type = 'button';
    const image = new Image();
    image.src = design.thumb; image.alt = '';
    open.append(image, Object.assign(document.createElement('b'), { textContent: design.name }),
      Object.assign(document.createElement('small'), { textContent: new Date(design.saved).toLocaleDateString() }));
    open.addEventListener('click', async () => {
      if(!confirm(`Open “${design.name}”? It replaces the design you have open now.`)) return;
      try{
        await projectFiles.apply(await projectStorage.unpack(design.record));
        projectFiles.forgetFile();
        $id('designsDialog').close();
        await autosave();
        notify(`${design.name} opened`);
      }catch(error){ console.error(error); notify('This design could not be opened.'); }
    });
    const remove = Object.assign(document.createElement('button'), { type: 'button', className: 'font-remove', textContent: '×', title: `Delete ${design.name}` });
    remove.setAttribute('aria-label', remove.title);
    remove.addEventListener('click', async () => {
      if(!confirm(`Delete “${design.name}” from this browser?`)) return;
      await projectStorage.remove(design.key);
      listDesigns();
    });
    card.append(open, remove);
    list.append(card);
  }
}
$id('btnDesigns').addEventListener('click', () => { $id('designsDialog').showModal(); listDesigns(); });
$id('btnKeepDesign').addEventListener('click', async () => {
  const cover = renderPieceToCanvas('jcard', 60), thumb = document.createElement('canvas');
  const left = cover.width * (JCARD_FLAP_W + JCARD_SPINE_W) / JCARD_W;
  thumb.width = cover.width - left; thumb.height = cover.height;
  thumb.getContext('2d').drawImage(cover, -left, 0);
  const saved = Date.now(), key = `design:${saved}`;
  try{
    await projectStorage.write(key, { key, saved, name: $id('albumNameInput').value.trim() || 'Untitled', thumb: thumb.toDataURL('image/png'), record: projectStorage.pack(getProjectSnapshot()) });
    notify('Design saved to your shelf');
  }catch(error){ console.error(error); notify('Could not save. Browser storage may be full or blocked.'); }
  listDesigns();
});

// ── Tracks: paste, tape length, reorder ──────────────────────────────────────
function parseTracks(text){
  const sides = { A: [], B: [] };
  let side = 'A', marked = false;
  for(const raw of text.split(/\r?\n/)){
    let line = raw.trim();
    if(!line) continue;
    const heading = /^(?:side|cara|face|seite)\s*([ab12])\b[\s:.\-–—]*$/i.exec(line);
    if(heading){ side = /[a1]/i.test(heading[1]) ? 'A' : 'B'; marked = true; continue; }
    const code = /^([ab])\d{1,2}[\s.):\-–—]+/i.exec(line);
    if(code){ side = code[1].toUpperCase(); marked = true; line = line.slice(code[0].length); }
    line = line.replace(/^\d{1,3}\s*[.):\-–—]\s*/, '').replace(/^\d{1,2}\t/, '');
    let time = '0:00';
    const match = /[\s([\-–—]*\b(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)[)\]]?\s*$/.exec(line);
    if(match && match.index > 0){
      time = `${Number(match[1] || 0) * 60 + Number(match[2])}:${match[3]}`;
      line = line.slice(0, match.index).trim();
    }
    if(line) sides[side].push({ name: line, time });
  }
  return { ...sides, marked };
}
window.parseTracks = parseTracks;
const seconds = track => { const match = /^(\d{1,3}):([0-5]\d)$/.exec(track.time); return match ? match[1] * 60 + Number(match[2]) : 0; };
const clock = total => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
// Splits in playing order where both sides come out closest in length.
function splitEvenly(tracks){
  const weight = tracks.some(seconds) ? seconds : () => 1, total = tracks.reduce((sum, track) => sum + weight(track), 0);
  let best = 0, gap = Infinity, running = 0;
  tracks.forEach((track, i) => { running += weight(track); const difference = Math.abs(total - 2 * running); if(difference < gap){ gap = difference; best = i + 1; } });
  return [tracks.slice(0, best), tracks.slice(best)];
}
function pastedTracks(){
  const { A, B, marked } = parseTracks($id('pasteTracksText').value);
  return !marked && $id('pasteSplit').checked ? splitEvenly(A) : [A, B];
}
function previewPaste(){
  const [a, b] = pastedTracks(), total = list => clock(list.reduce((sum, track) => sum + seconds(track), 0));
  $id('pasteSummary').textContent = a.length + b.length ? `Side A: ${a.length} songs, ${total(a)}. Side B: ${b.length} songs, ${total(b)}.` : 'Paste one song per line. Numbers and times are recognized.';
  $id('btnUsePasted').disabled = !(a.length + b.length);
}
$id('btnPasteTracks').addEventListener('click', () => { $id('pasteDialog').showModal(); previewPaste(); $id('pasteTracksText').focus(); });
$id('pasteTracksText').addEventListener('input', previewPaste);
$id('pasteSplit').addEventListener('change', previewPaste);
$id('btnUsePasted').addEventListener('click', () => {
  pushHistory();
  [tracksA, tracksB] = pastedTracks();
  renderTracksUI();
  $id('pasteDialog').close();
  notify(`${tracksA.length + tracksB.length} songs added`, { label: 'Undo', run: undo });
});
$id('btnBalanceSides').addEventListener('click', () => {
  pushHistory();
  [tracksA, tracksB] = splitEvenly([...tracksA, ...tracksB]);
  renderTracksUI();
  notify('Sides balanced by length', { label: 'Undo', run: undo });
});

const tapeLength = $id('tapeLength');
let usualTape = '60';
try{ usualTape = localStorage.getItem('jcard_tape_length') || '60'; }catch(_){ /* Default length. */ }
const playingTime = tracks => tracks.reduce((sum, track) => sum + seconds(track), 0);
const tapeSides = () => {
  const limit = Number(tapeLength.value) * 30;
  return [['A', tracksA], ['B', tracksB]].map(([side, tracks]) => {
    const used = playingTime(tracks), over = used - limit;
    return { side, tracks, used, over, limit, kept: over > 0 && tracklistSettings.tapeOverride?.[side] === `${limit}:${used}` };
  });
};
// Accepts the length of a side as it is now. Any later change to it warns again.
function keepTape(sides){
  pushHistory();
  tracklistSettings.tapeOverride = { ...tracklistSettings.tapeOverride, ...Object.fromEntries(sides.map(item => [item.side, `${item.limit}:${item.used}`])) };
  updateTapeMeters();
}
function setTape(value){
  tracklistSettings.tapeLength = tapeLength.value = String(value);
  try{ localStorage.setItem('jcard_tape_length', tapeLength.value); }catch(_){ /* Not remembered. */ }
  updateTapeMeters();
}
function showTapeWarning(item, all){
  const box = $id(`tapeWarning${item.side}`), key = `${item.over > 0}:${item.kept}:${item.used}:${item.limit}:${all.map(other => other.used)}`;
  if(box.dataset.key === key) return;
  box.dataset.key = key;
  box.hidden = item.over <= 0;
  box.classList.toggle('kept', item.kept);
  if(item.over <= 0) return;
  const button = (text, run, className = 'action-btn') => Object.assign(document.createElement('button'), { type: 'button', className, textContent: text, onclick: run });
  const words = document.createElement('p');
  if(item.kept){
    words.textContent = `Kept at ${clock(item.over)} over. `;
    box.replaceChildren(words, button('Warn me again', () => { delete tracklistSettings.tapeOverride[item.side]; updateTapeMeters(); }, 'text-btn'));
    return;
  }
  let running = 0;
  const cut = item.tracks.find(track => (running += seconds(track)) > item.limit);
  words.textContent = `Side ${item.side} is ${clock(item.over)} too long for a C-${tapeLength.value}. The tape would stop during “${cut.name || 'the last song'}”.${item.over <= 60 ? ' Many tapes run a minute long, so it may still fit.' : ''}`;
  const actions = Object.assign(document.createElement('div'), { className: 'button-pair' });
  const roomy = [...tapeLength.options].find(option => option.value * 30 >= Math.max(...all.map(other => other.used)));
  if(all[0].used + all[1].used <= item.limit * 2 && splitEvenly([...tracksA, ...tracksB]).every(list => playingTime(list) <= item.limit)) actions.append(button('Balance sides', () => $id('btnBalanceSides').click()));
  if(roomy) actions.append(button(`Use a C-${roomy.value}`, () => setTape(roomy.value)));
  actions.append(button('Keep it anyway', () => keepTape([item]), 'text-btn'));
  box.replaceChildren(words, actions);
}
window.updateTapeMeters = () => {
  tapeLength.value = tracklistSettings.tapeLength || usualTape;
  const limit = Number(tapeLength.value) * 30;
  const sides = tapeSides();
  sides.forEach(item => showTapeWarning(item, sides));
  for(const [side, tracks] of [['A', tracksA], ['B', tracksB]]){
    const used = tracks.reduce((sum, track) => sum + seconds(track), 0), meter = $id(`meter${side}`), left = limit - used;
    meter.firstElementChild.style.width = `${Math.min(100, used / limit * 100)}%`;
    meter.classList.toggle('over', left < 0);
    $id(`meterText${side}`).textContent = !used ? `Fits ${clock(limit)}` : left < 0 ? `${clock(-left)} too long` : `${clock(left)} left`;
  }
};
tapeLength.addEventListener('change', () => setTape(tapeLength.value));
// Printing asks once about sides that are too long and not yet accepted.
const unsettledSides = () => tapeSides().filter(item => item.over > 0 && !item.kept);
$id('exportBtn').addEventListener('click', event => {
  const sides = unsettledSides();
  if(!sides.length) return;
  event.stopImmediatePropagation();
  $id('tapeDialogText').textContent = `${sides.map(item => `Side ${item.side} is ${clock(item.over)} over`).join(' and ')} on a C-${tapeLength.value}. The end would not be recorded.`;
  $id('tapeDialog').showModal();
}, true);
$id('btnPrintAnyway').addEventListener('click', () => { $id('tapeDialog').close(); keepTape(unsettledSides()); $id('exportBtn').click(); });
$id('btnFixTape').addEventListener('click', () => { $id('tapeDialog').close(); showEditorTab('tracks'); });

// Drag the grip, or use the arrow keys on it, to reorder and to move between sides.
window.moveTrack = (side, index, targetSide, targetIndex) => {
  const from = side === 'A' ? tracksA : tracksB, to = targetSide === 'A' ? tracksA : tracksB;
  if(!from[index]) return;
  pushHistory();
  const [track] = from.splice(index, 1);
  to.splice(Math.max(0, Math.min(targetIndex, to.length)), 0, track);
  renderTracksUI();
};
window.addTrackGrip = (row, side, index) => {
  row.dataset.side = side; row.dataset.index = index;
  const grip = Object.assign(document.createElement('button'), { type: 'button', className: 'track-grip', textContent: '⠿', title: 'Drag to reorder, or press the up and down arrow keys' });
  grip.setAttribute('aria-label', `Move side ${side} track ${index + 1}`);
  row.prepend(grip);
  grip.addEventListener('keydown', event => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if(!step) return;
    event.preventDefault(); event.stopPropagation();
    const list = side === 'A' ? tracksA : tracksB;
    let targetSide = side, target = index + step;
    if(target < 0){ if(side === 'A') return; targetSide = 'A'; target = tracksA.length; }
    if(target >= list.length && targetSide === side){ if(side === 'B') return; targetSide = 'B'; target = 0; }
    moveTrack(side, index, targetSide, target);
    document.querySelector(`.tl-track[data-side="${targetSide}"][data-index="${target}"] .track-grip`)?.focus();
  });
  grip.addEventListener('pointerdown', event => {
    event.preventDefault();
    grip.setPointerCapture(event.pointerId);
    row.classList.add('moving');
    let drop = null;
    const clear = () => document.querySelectorAll('.drop-before, .drop-after').forEach(item => item.classList.remove('drop-before', 'drop-after'));
    const move = moveEvent => {
      clear(); drop = null;
      const under = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY), target = under?.closest('.tl-track');
      if(target){
        const bounds = target.getBoundingClientRect(), after = moveEvent.clientY > bounds.top + bounds.height / 2;
        target.classList.add(after ? 'drop-after' : 'drop-before');
        drop = { side: target.dataset.side, index: Number(target.dataset.index) + (after ? 1 : 0) };
      } else {
        const list = under?.closest('.tracklist');
        if(list) drop = { side: list.id.at(-1), index: (list.id === 'sideA' ? tracksA : tracksB).length };
      }
    };
    const end = endEvent => {
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', end); grip.removeEventListener('pointercancel', end);
      clear(); row.classList.remove('moving');
      if(endEvent.type === 'pointercancel' || !drop) return;
      const target = drop.side === side && drop.index > index ? drop.index - 1 : drop.index;
      if(drop.side !== side || target !== index) moveTrack(side, index, drop.side, target);
    };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
  });
};

// ── Selected item actions ────────────────────────────────────────────────────
window.duplicateSelectedLayer = () => {
  const source = selectedLayer();
  if(!source || selectedTrackLayers().length) return;
  pushHistory();
  const { _img, ...data } = source, copy = { ...structuredClone(data), id: uid(), _img };
  // Copies are independent, so track edits never rewrite them.
  for(const key of ['role', 'dynamicKey', 'trackId', 'generatedText', 'isCustom', 'locked', 'home']) delete copy[key];
  const p = currentPiece();
  copy.x = Math.min(p.w - 2, source.x + 4); copy.y = Math.min(p.h - 2, source.y + 4);
  currentState().layers.splice(currentState().layers.indexOf(source) + 1, 0, copy);
  selectedLayerId = copy.id;
  render(); syncImageControls(); updateLayerToolbar();
};
window.centerSelectedLayer = () => {
  const layer = selectedLayer();
  if(!layer || refuseLocked(layer)) return;
  pushHistory();
  const p = currentPiece();
  // On the J-card, center within the panel (flap, spine or cover) the item sits on.
  const panels = p.shape === 'label' ? [[0, p.w]] : [[0, JCARD_FLAP_W], [JCARD_FLAP_W, JCARD_FLAP_W + JCARD_SPINE_W], [JCARD_FLAP_W + JCARD_SPINE_W, p.w]];
  const center = layerVisualCenter(layer).x, panel = panels.find(([from, to]) => center >= from && center <= to) || [0, p.w];
  layer.x += (panel[0] + panel[1]) / 2 - center;
  render(); updateLayerToolbar();
};
window.stepSelectedLayer = step => {
  const layers = currentState().layers, index = layers.findIndex(layer => layer.id === selectedLayerId), target = index + step;
  if(index < 0) return;
  if(target < 0 || target >= layers.length){ notify(step > 0 ? 'This item is already in front.' : 'This item is already at the back.'); return; }
  pushHistory();
  [layers[index], layers[target]] = [layers[target], layers[index]];
  render();
};

// ── Keyboard ─────────────────────────────────────────────────────────────────
let nudging = 0;
document.addEventListener('keydown', event => {
  const command = event.ctrlKey || event.metaKey, key = event.key.toLowerCase();
  const modal = document.querySelector('dialog[open], .print-preview-overlay.open, .modal-overlay.open, .tutorial-spotlight');
  if(command && key === 's'){ event.preventDefault(); if(!modal) projectFiles.save(event.shiftKey); return; }
  if(command && key === 'p'){ event.preventDefault(); if(!modal) $id('exportBtn').click(); return; }
  if(modal || event.defaultPrevented || event.target.closest('input, textarea, select, [contenteditable]')) return;
  if(command && key === 'd'){ event.preventDefault(); duplicateSelectedLayer(); return; }
  if(command || event.altKey) return;
  if(event.key === '?'){ $id('shortcutsDialog').showModal(); return; }
  if(/^[1-4]$/.test(key)){ switchPiece(PIECES[key - 1].id); return; }
  if(key === 't'){ event.preventDefault(); showEditorTab('text'); addNewTextLayer(); return; }
  if(key === 'l' && selectedLayer()){ toggleLayerLock(); return; }
  if(key === '[' || key === ']'){ stepSelectedLayer(key === ']' ? 1 : -1); return; }
  const direction = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key], layer = selectedLayer();
  if(!direction || !layer || event.target.closest('button, summary')) return;
  event.preventDefault();
  if(!selectedTrackLayers().length && refuseLocked(layer)) return;
  if(!nudging) pushHistory();
  clearTimeout(nudging);
  nudging = setTimeout(() => { nudging = 0; }, 600);
  const step = event.shiftKey ? 5 : .5, targets = selectedTrackLayers().length ? selectedTrackLayers() : [layer];
  targets.filter(item => !item.locked).forEach(item => { item.x += direction[0] * step; item.y += direction[1] * step; });
  render(); updateLayerToolbar();
});
$id('btnShortcuts').addEventListener('click', () => $id('shortcutsDialog').showModal());

// ── Drop or paste files anywhere ─────────────────────────────────────────────
async function takeFiles(files){
  const fonts = files.filter(file => /\.(ttf|otf|woff2?)$/i.test(file.name));
  const images = files.filter(file => file.type.startsWith('image/'));
  const project = files.find(file => /\.(jcard|json)$/i.test(file.name));
  if(project){
    try{ await projectFiles.openFile(project); }catch(error){ notify(`Could not open the project. ${error.message}`); }
    return;
  }
  if(fonts.length){ showEditorTab('text'); await addFontFiles(fonts); }
  if(images.length){ showEditorTab('artwork'); window.addArtworkFiles(images); }
  if(!fonts.length && !images.length) notify('Drop a picture, a font file or a .jcard project.');
}
const holdsFiles = event => event.dataTransfer?.types.includes('Files');
let dragDepth = 0;
const showDrop = visible => { if(!visible) dragDepth = 0; $id('dropOverlay').classList.toggle('open', visible); };
document.addEventListener('dragenter', event => { if(holdsFiles(event)){ dragDepth++; showDrop(true); } });
document.addEventListener('dragleave', event => { if(holdsFiles(event) && --dragDepth <= 0) showDrop(false); });
document.addEventListener('dragover', event => { if(holdsFiles(event)) event.preventDefault(); });
document.addEventListener('drop', event => {
  showDrop(false);
  if(!holdsFiles(event) || event.defaultPrevented) return;
  event.preventDefault();
  takeFiles([...event.dataTransfer.files]);
});
document.addEventListener('paste', event => {
  const files = [...(event.clipboardData?.files || [])];
  if(files.length && !document.querySelector('dialog[open]')){ event.preventDefault(); takeFiles(files); }
});

// ── Picture export ───────────────────────────────────────────────────────────
$id('btnSavePicture').addEventListener('click', async () => {
  await document.fonts.ready;
  renderPieceToCanvas(currentPieceId, 600).toBlob(blob => {
    if(!blob){ notify('Could not create the picture.'); return; }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${($id('albumNameInput').value.trim() || 'J-card').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')} - ${currentPiece().tabLabel}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    notify(`${currentPiece().tabLabel} saved as a picture`);
  });
});

// ── Phone: drag the sheet handle to give the canvas or the tools more room ───
(() => {
  const handle = $id('sheetHandle'), layout = document.querySelector('.app-layout');
  let start = null;
  const set = share => layout.style.setProperty('--sheet', `${Math.max(24, Math.min(82, share))}%`);
  handle.addEventListener('pointerdown', event => { handle.setPointerCapture(event.pointerId); start = event.clientY; });
  handle.addEventListener('pointermove', event => {
    if(start === null || Math.abs(event.clientY - start) < 4) return;
    const bounds = layout.getBoundingClientRect();
    set((bounds.bottom - event.clientY) / bounds.height * 100);
    handle.dataset.dragged = '1';
  });
  handle.addEventListener('pointerup', () => { start = null; });
  handle.addEventListener('pointercancel', () => { start = null; });
  handle.addEventListener('click', () => {
    if(handle.dataset.dragged){ delete handle.dataset.dragged; return; }
    set(parseFloat(layout.style.getPropertyValue('--sheet') || 56) > 65 ? 56 : 80);
  });
})();

// ── Glass backdrop: the cover photo glows softly behind the panels ───────────
let backdropSource = null;
window.updateBackdrop = () => {
  const photo = state.jcard.layers.find(layer => layer.role === 'coverArt' && layer._img?.naturalWidth)?._img || null;
  if(photo === backdropSource) return;
  backdropSource = photo;
  const canvas = $id('backdropPhoto');
  canvas.classList.toggle('on', !!photo);
  if(photo) canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height);
  window.refreshDots?.();
};

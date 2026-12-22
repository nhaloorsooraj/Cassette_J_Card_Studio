// ui.js
let currentTextColor = '#000000';
let activeColorMode = 'text'; // 'text' for Text Color, 'bg' for Background
const UI_COLOR_STORAGE_KEY = 'jcard_ui_color';
const UI_THEME_STORAGE_KEY = 'jcard_ui_theme';

// ── Default font settings (used when nothing is selected) ────────────────────
let defaultFontSettings = {
  font: 'ubuntu',
  revision: 2, // projects saved before Ubuntu became the standard font have none
  size: 5,
  fontWeight: 700,
  letterSpacing: 0,
  lineHeight: 1.25,
  align: 'center',
  smallCaps: false,
  italic: false,
  allCaps: false,
  shadow: false,
  outline: false,
  color: '#000000'
};

// ── Artwork state ─────────────────────────────────────────────────────────────
let artworkImages = []; // {img, url, name}
let selectedArtworkIdx = -1;
let restoredArtworkLibrary = [];
let restoredSelectedArtworkDataUrl = null;
let artSettings = { zoom: 1, rotate: 0, opacity: 1, sizing: 'fill', flipX: false, flipY: false };
let customLogoLibrary = [];
let restoredCustomLogoLibrary = [];

// ─────────────────────────────────────────────────────────────────────────────
function seedDefaults(){
  const jc = state['jcard'];
  jc.bgColor = '#E9E3D5';
  currentTextColor = '#000000';
  jc.layers.push({
    id: uid(), type: 'rect', fill: '#B47C4A', strokeOnly: true,
    w: 56, h: 85, x: 71.5, y: 50.75, rotation: 0, opacity: 1,
    role: 'frontFrame'
  });
  jc.layers.push({
    id: uid(), type: 'line', fill: '#B47C4A', thickness: 0.7,
    w: 42, x: 71.5, y: 78, rotation: 0, opacity: 1,
    role: 'frontDivider'
  });
  jc.layers.push({
    id: uid(), type: 'text', text: 'MIXTAPE • SIDE A + B',
    font: 'mono', size: 1.8, color: '#7A6045', bold: true, letterSpacing: 0.15,
    align: 'center', textCase: 'upper', x: 71.5, y: 20, rotation: 0, opacity: 1,
    role: 'coverKicker'
  });
  jc.layers.push({
    id: uid(), type: 'text', text: '10 TRACKS • 30:29',
    font: 'mono', size: 2, color: '#7A6045', bold: true, letterSpacing: 0.1,
    align: 'center', textCase: 'upper', x: 71.5, y: 85, rotation: 0, opacity: 1,
    role: 'coverTrackSummary'
  });

  // Flap Barcode
  jc.layers.push({
    id: uid(), type: 'barcode', barcodeValue: '001586476451', barcodeType: 'ean13',
    color: '#000000', bgColor: '#ffffff', w: 21, h: 10, x: 16.5, y: 84, rotation: 90, opacity: 1,
    role: 'flapBarcode'
  });

  // Flap Dolby
  jc.layers.push({
    id: uid(), type: 'text', text: 'DO STEREO SURROUND', font: 'sans', size: 2.2, color: '#000000',
    bold: true, align: 'center', textCase: 'upper', rotation: 90, opacity: 1,
    x: 5.5, y: 84, role: 'flapDolby'
  });

  const back = state['jcard-back'];
  back.bgColor = '#E9E3D5';

  state['label-a'].layers.push({
    id:uid(), type:'text', text:'Artist Name', font:'sans', size:3, color:'#1C1A16',
    bold:true, align:'center', textCase:'none', x:44.5, y:6, fitW:70, role:'labelArtist'
  });
  state['label-a'].layers.push({
    id:uid(), type:'wraptext', text:'1. TRACK 1 • 2. TRACK 2', font:'sans', size:2.4, color:'#B4436C',
    bold:true, align:'center', maxW:80, textCase:'none', x:44.5, y:13.5, fitH:10, role:'labelTracksA'
  });
  state['label-a'].layers.push({
    id:uid(), type:'text', text:'SIDE A', font:'sans', size:3.8, color:'#1C1A16',
    bold:true, align:'center', textCase:'upper', x:80, y:25.5, role:'labelSideA'
  });
  state['label-a'].layers.push({
    id:uid(), type:'text', text:'STEREO', font:'sans', size:2.4, color:'#1C1A16',
    bold:true, align:'left', textCase:'upper', x:5, y:25.5, role:'labelStereo'
  });
  state['label-a'].layers.push({
    id:uid(), type:'text', text:'Album Title', font:'sans', size:3, color:'#1C1A16',
    bold:true, align:'center', textCase:'none', x:44.5, y:39, role:'labelAlbum'
  });
  state['label-a'].layers.push({
    id:uid(), type:'text', text:'MIXTAPE', font:'sans', size:2.0, color:'#888',
    bold:false, align:'center', textCase:'none', x:44.5, y:42.5, role:'labelYear'
  });

  state['label-b'].layers.push({
    id:uid(), type:'text', text:'Artist Name', font:'sans', size:3, color:'#1C1A16',
    bold:true, align:'center', textCase:'none', x:44.5, y:6, fitW:70, role:'labelArtist'
  });
  state['label-b'].layers.push({
    id:uid(), type:'wraptext', text:'1. TRACK 5 • 2. TRACK 6', font:'sans', size:2.4, color:'#B4436C',
    bold:true, align:'center', maxW:80, textCase:'none', x:44.5, y:13.5, fitH:10, role:'labelTracksB'
  });
  state['label-b'].layers.push({
    id:uid(), type:'text', text:'SIDE B', font:'sans', size:3.8, color:'#1C1A16',
    bold:true, align:'center', textCase:'upper', x:80, y:25.5, role:'labelSideB'
  });
  state['label-b'].layers.push({
    id:uid(), type:'text', text:'STEREO', font:'sans', size:2.4, color:'#1C1A16',
    bold:true, align:'left', textCase:'upper', x:5, y:25.5, role:'labelStereo'
  });
  state['label-b'].layers.push({
    id:uid(), type:'text', text:'Album Title', font:'sans', size:3, color:'#1C1A16',
    bold:true, align:'center', textCase:'none', x:44.5, y:39, role:'labelAlbum'
  });
  state['label-b'].layers.push({
    id:uid(), type:'text', text:'MIXTAPE', font:'sans', size:2.0, color:'#888',
    bold:false, align:'center', textCase:'none', x:44.5, y:42.5, role:'labelYear'
  });
}

function updateLayerText(role, text) {
  PIECES.forEach(p => {
    state[p.id].layers.forEach(l => {
      if(l.role === role){
        l.text = text;
        if(/[\u0D00-\u0D7F]/.test(String(text))) l.font = 'malayalam';
      }
    });
  });
  render();
}

document.getElementById('albumNameInput').addEventListener('input', () => {
  const title = document.getElementById('albumNameInput').value.trim();
  const heading = document.getElementById('projectHeaderTitle');
  if(heading) heading.textContent = title || 'Untitled J-Card';
  if(window.syncTracksToCanvas) syncTracksToCanvas();
});
document.getElementById('artistNameInput').addEventListener('input', () => {
  if(window.syncTracksToCanvas) syncTracksToCanvas();
});


// ── Tab switching ─────────────────────────────────────────────────────────────
const isLabelPiece = () => currentPiece().shape === 'label';

const appLayout = document.querySelector('.app-layout');
function closePanel(){
  if(!appLayout.classList.contains('panel-open')) return;
  appLayout.classList.remove('panel-open');
  appLayout.classList.add('panel-closing');
  setTimeout(() => appLayout.classList.remove('panel-closing'), 260);
  document.querySelectorAll('.main-tab').forEach(btn => { btn.classList.remove('active'); btn.setAttribute('aria-selected', 'false'); });
  slideTabMarker();
}
// The marker glides from word to word.
function slideTabMarker(){
  const marker = document.getElementById('tabMarker'), active = document.querySelector('.main-tab.active');
  marker.classList.toggle('on', !!active);
  if(!active) return;
  marker.style.width = `${active.offsetWidth}px`;
  marker.style.transform = `translateX(${active.offsetLeft}px)`;
  active.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}
new ResizeObserver(slideTabMarker).observe(document.querySelector('.main-tabs'));
// Selecting something on the card changes the open panel, but never opens one uninvited.
window.followSelection = target => {
  if(!appLayout.classList.contains('panel-open')) return;
  showEditorTab(target);
  const type = selectedLayer()?.type, section = type === 'barcode' ? 'section-barcode' : ['rect', 'circle', 'line'].includes(type) ? 'section-shapes' : '';
  if(section) document.getElementById(section).scrollIntoView({ block: 'nearest' });
};

function showEditorTab(target){
  // Label settings only act on a cassette label.
  if(target === 'label' && !isLabelPiece()) switchPiece('label-a');
  document.querySelectorAll('.main-tab').forEach(btn => {
    const active = btn.dataset.tab === target;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
    if(active) document.getElementById('panelTitle').textContent = btn.textContent.trim();
  });
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === target);
  });
  appLayout.classList.remove('panel-closing');
  appLayout.classList.add('panel-open');
  slideTabMarker();
  document.getElementById('scrollEditor').scrollTop = 0;
  if(target === 'text' || target === 'style') window.loadFontSuggestions();
  if(target === 'style') window.refreshDesignPanel();
}
window.showEditorTab = showEditorTab;

function syncLabelTab(){
  const tab = document.getElementById('tabLabel');
  tab.hidden = !isLabelPiece();
  if(tab.hidden && tab.classList.contains('active')) showEditorTab('tracks');
}

function initTabs(){
  document.querySelectorAll('.main-tab').forEach(btn => {
    btn.addEventListener('click', () => btn.classList.contains('active') ? closePanel() : showEditorTab(btn.dataset.tab));
  });
  document.getElementById('btnClosePanel').addEventListener('click', closePanel);
  syncLabelTab();
}

// Dissolves from the old side to the new one. Nothing travels or turns, which some people find dizzying.
function fadeCard(){
  document.querySelectorAll('.card-ghost').forEach(ghost => ghost.remove());
  const box = canvas.getBoundingClientRect(), wrap = document.getElementById('canvasWrap');
  if(!box.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ghost = document.createElement('canvas'), remove = () => ghost.remove();
  ghost.className = 'card-ghost';
  ghost.width = canvas.width; ghost.height = canvas.height;
  ghost.getContext('2d').drawImage(canvas, 0, 0);
  Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  document.body.append(ghost);
  ghost.animate({ opacity: [1, 0] }, { duration: 220, easing: 'ease-out', fill: 'forwards' }).finished.then(remove, remove);
  wrap.getAnimations().forEach(animation => animation.cancel());
  wrap.animate({ opacity: [0, 1] }, { duration: 260, easing: 'ease-out' });
}

function switchPiece(pieceId){
  // Popovers and crop drafts belong to the piece being left.
  closeInlineEdit();
  if(imageCropLayerId) cancelImageCrop();
  selectedTrackGroup = null;
  if(currentPieceId !== pieceId) fadeCard();
  currentPieceId = pieceId;
  selectedLayerId = null;
  if(window.syncImageControls) window.syncImageControls();
  buildTabs();
  resizeCanvasForPiece();
  updateLayoutControls();
  updateBgSwatchIndicator(currentState().bgColor || '#F4F0E6');
  if (activeColorMode === 'bg') updateColorUI(currentState().bgColor || '#F4F0E6');
  render();
  updateLayerToolbar();
  syncLabelTab();
  syncLabelShapeControls();
  if(window.syncLabelControlsFromCanvas) window.syncLabelControlsFromCanvas();
}
window.switchPiece = switchPiece;

// ── Piece tabs ────────────────────────────────────────────────────────────────
function buildTabs(){
  document.body.dataset.piece = isLabelPiece() ? 'label' : currentPieceId;
  const wrap = document.getElementById('pieceTabs');
  // The buttons stay in place, so the active one can glide.
  if(!wrap.children.length) PIECES.forEach(p => {
    const btn = document.createElement('button'), preview = document.createElement('canvas');
    btn.type = 'button';
    btn.className = 'sub-tab';
    btn.id = `pieceTab-${p.id}`;
    btn.title = btn.ariaLabel = p.tabLabel;
    preview.dataset.preview = p.id;
    btn.append(preview, Object.assign(document.createElement('span'), { textContent: p.tabLabel.replace('J-Card ', '').replace('Label', 'Side') }));
    btn.onclick = () => switchPiece(p.id);
    wrap.appendChild(btn);
  });
  PIECES.forEach(p => {
    const btn = document.getElementById(`pieceTab-${p.id}`), active = p.id === currentPieceId;
    btn.classList.toggle('active-piece', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  drawPiecePreviews();
}

// Small live pictures of every piece, redrawn shortly after a change.
let previewTimer = null;
function drawPiecePreviews(){
  previewTimer = null;
  window.refreshLabelCheck?.();
  document.querySelectorAll('[data-preview]').forEach(preview => {
    const source = renderPieceToCanvas(preview.dataset.preview, 45);
    preview.width = source.width; preview.height = source.height;
    preview.getContext('2d').drawImage(source, 0, 0);
  });
}
window.queuePiecePreviews = () => { previewTimer ||= setTimeout(drawPiecePreviews, 200); };

function addNewTextLayer(){
  pushHistory();
  const p = currentPiece();
  const layer = {
    id: uid(), type: 'text', text: 'New Text', font: defaultFontSettings.font,
    size: defaultFontSettings.size, color: defaultFontSettings.color,
    fontWeight: defaultFontSettings.fontWeight,
    letterSpacing: defaultFontSettings.letterSpacing,
    lineHeight: defaultFontSettings.lineHeight || 1.25,
    smallCaps: defaultFontSettings.smallCaps,
    italic: defaultFontSettings.italic, allCaps: defaultFontSettings.allCaps,
    shadow: defaultFontSettings.shadow, outline: defaultFontSettings.outline,
    bold: defaultFontSettings.fontWeight >= 700,
    align: defaultFontSettings.align || 'center', textCase: defaultFontSettings.allCaps ? 'upper' : 'none', rotation: 0, opacity: 1,
    x: snapToGrid ? Math.round(newItemX(p) / gridSpacingMm) * gridSpacingMm : newItemX(p),
    y: snapToGrid ? Math.round((p.h/2) / gridSpacingMm) * gridSpacingMm : p.h/2
  };
  currentState().layers.push(layer);
  selectedLayerId = layer.id;
  syncFontPanelToLayer(layer);
  render();
  openInlineEdit(layer, null);
}
document.getElementById('btnAddTextLayer')?.addEventListener('click', addNewTextLayer);

function addBarcodeLayer(value, type) {
  pushHistory();
  const p = currentPiece();
  const layer = {
    id: uid(),
    type: 'barcode',
    barcodeValue: value || '0000000000000',
    barcodeType: type || 'ean13',
    color: barcodeDefaults.color,
    bgColor: barcodeDefaults.bgColor,
    w: 22, h: 14,
    x: newItemX(p), y: p.h/2,
    rotation: 0, opacity: 1
  };
  currentState().layers.push(layer);
  selectedLayerId = layer.id;
  clearFontPanel();
  syncImageControls();
  render();
  updateLayerToolbar();
}
window.addBarcodeLayer = addBarcodeLayer;

function addPrimitiveShape(type){
  if(!['line', 'rect', 'circle'].includes(type)) return;
  pushHistory();
  const p = currentPiece();
  const centerX = snapToGrid ? Math.round(newItemX(p) / gridSpacingMm) * gridSpacingMm : newItemX(p);
  const centerY = snapToGrid ? Math.round((p.h / 2) / gridSpacingMm) * gridSpacingMm : p.h / 2;
  const layer = {
    id: uid(),
    type,
    x: centerX,
    y: centerY,
    rotation: 0,
    opacity: 1,
    ...(type === 'line' ? { w: 30, thickness: 2, name: 'Line' } :
      type === 'circle' ? { r: 9, name: 'Circle' } : { w: 18, h: 18, name: 'Square' })
  };
  if(type === 'line') setShapeLook(layer, { stroke: shapeDefaults.stroke, width: Math.max(.5, shapeDefaults.width) });
  else setShapeLook(Object.assign(layer, { fill: shapeDefaults.fill }), shapeDefaults);
  currentState().layers.push(layer);
  selectedLayerId = layer.id;
  if(window.clearFontPanel) window.clearFontPanel();
  if(window.syncImageControls) window.syncImageControls();
  render();
  updateLayerToolbar();
}

document.getElementById('btnAddLineShape')?.addEventListener('click', () => addPrimitiveShape('line'));
document.getElementById('btnAddSquareShape')?.addEventListener('click', () => addPrimitiveShape('rect'));
document.getElementById('btnAddCircleShape')?.addEventListener('click', () => addPrimitiveShape('circle'));

// ── Shape fill and outline ───────────────────────────────────────────────────
const isShapeLayer = layer => !!layer && ['line', 'rect', 'circle'].includes(layer.type);
const LINE_UNIT_MM = .35; // one step of a line's saved thickness
let shapeDefaults = { fillOn: true, fill: '#111111', strokeOn: false, stroke: '#b4436c', width: .5 };
function shapeLook(layer){
  if(layer.type === 'line') return { fillOn: false, fill: layer.fill, strokeOn: true, stroke: layer.fill, width: (layer.thickness || 1) * LINE_UNIT_MM };
  return { fillOn: !layer.strokeOnly, fill: layer.fill, strokeOn: !!(layer.strokeOnly || layer.stroke), stroke: layer.stroke || layer.fill, width: layer.strokeWidth ?? .25 };
}
function setShapeLook(layer, change){
  const before = shapeLook(layer), look = { ...before, ...change };
  if(look.strokeOn && !before.strokeOn && !('width' in change)) look.width = shapeDefaults.width;
  if(layer.type === 'line'){
    layer.fill = look.stroke;
    layer.thickness = look.width / LINE_UNIT_MM;
    return;
  }
  // A shape always keeps a fill or an outline, so it never disappears.
  if(!look.fillOn && !look.strokeOn) look[change.fillOn === false ? 'strokeOn' : 'fillOn'] = true;
  const ownOutline = layer.stroke || 'stroke' in change || look.fillOn === !!layer.strokeOnly;
  layer.strokeOnly = !look.fillOn;
  layer.fill = look.fill;
  if(look.strokeOn){
    if(ownOutline) layer.stroke = look.stroke;
    layer.strokeWidth = look.width;
  } else { delete layer.stroke; delete layer.strokeWidth; }
}
Object.assign(window, { shapeLook, setShapeLook });
const shapeControls = Object.fromEntries(['shapeFillOn', 'shapeFill', 'shapeStrokeOn', 'shapeStroke', 'shapeStrokeWidth', 'shapeStrokeWidthValue', 'shapeStatus', 'shapeFillRow', 'shapeStrokeName'].map(id => [id, document.getElementById(id)]));
function syncShapeColorControl(){
  const layer = selectedLayer(), chosen = isShapeLayer(layer), look = chosen ? shapeLook(layer) : shapeDefaults, line = chosen && layer.type === 'line', ui = shapeControls;
  const color = value => /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000';
  ui.shapeStatus.textContent = chosen ? `Editing the selected ${(layer.name || layer.type).toLowerCase()}.` : 'New shapes use these colors.';
  ui.shapeFillRow.hidden = line;
  ui.shapeStrokeOn.hidden = line;
  ui.shapeStrokeName.textContent = line ? 'Line color' : 'Outline';
  ui.shapeFillOn.checked = look.fillOn; ui.shapeStrokeOn.checked = look.strokeOn;
  ui.shapeFill.value = color(look.fill); ui.shapeStroke.value = color(look.stroke);
  ui.shapeStrokeWidth.value = look.width;
  ui.shapeStrokeWidthValue.textContent = `${+Number(look.width).toFixed(2)} mm`;
  syncBarcodeControls();
}
window.syncShapeColorControl = syncShapeColorControl;
let shapeEditing = false;
function changeShape(change){
  const layer = selectedLayer();
  if(isShapeLayer(layer)){
    if(!shapeEditing){ pushHistory(); shapeEditing = true; }
    setShapeLook(layer, change);
    render(); updateLayerToolbar();
  } else {
    Object.assign(shapeDefaults, change);
    if(!shapeDefaults.fillOn && !shapeDefaults.strokeOn) shapeDefaults[change.fillOn === false ? 'strokeOn' : 'fillOn'] = true;
    syncShapeColorControl();
  }
}
for(const [control, read] of [
  [shapeControls.shapeFillOn, input => ({ fillOn: input.checked })], [shapeControls.shapeFill, input => ({ fillOn: true, fill: input.value })],
  [shapeControls.shapeStrokeOn, input => ({ strokeOn: input.checked })], [shapeControls.shapeStroke, input => ({ strokeOn: true, stroke: input.value })],
  [shapeControls.shapeStrokeWidth, input => ({ strokeOn: true, width: Number(input.value) })]
]){
  control.addEventListener('input', () => changeShape(read(control)));
  control.addEventListener('change', () => { shapeEditing = false; });
}

// ── Barcode ──────────────────────────────────────────────────────────────────
const barcodeControls = Object.fromEntries(['barcodeValue', 'barcodeStandard', 'barcodeFree', 'barcodeBars', 'barcodePaper', 'barcodeStatus'].map(id => [id, document.getElementById(id)]));
let barcodeDefaults = { barcodeValue: '0000000000000', barcodeType: 'ean13', color: '#000000', bgColor: '#ffffff' }, barcodeEditing = false;
function syncBarcodeControls(){
  const layer = selectedLayer(), chosen = layer?.type === 'barcode', from = chosen ? { ...barcodeDefaults, ...layer } : barcodeDefaults, ui = barcodeControls;
  const free = from.barcodeType === 'custom', digits = String(from.barcodeValue).replace(/\D/g, '').length;
  if(document.activeElement !== ui.barcodeValue || ui.barcodeValue.value !== String(from.barcodeValue)) ui.barcodeValue.value = from.barcodeValue;
  ui.barcodeValue.maxLength = free ? 20 : 13;
  ui.barcodeStandard.setAttribute('aria-pressed', String(!free)); ui.barcodeFree.setAttribute('aria-pressed', String(free));
  ui.barcodeStandard.classList.toggle('active', !free); ui.barcodeFree.classList.toggle('active', free);
  ui.barcodeBars.value = from.color; ui.barcodePaper.value = from.bgColor;
  ui.barcodeStatus.textContent = `${chosen ? 'Editing the selected barcode.' : 'New barcodes use these settings.'}${!free && digits !== 13 ? ` A standard barcode needs 13 digits, this has ${digits}.` : ''}`;
}
function changeBarcode(change){
  const layer = selectedLayer();
  if(layer?.type === 'barcode'){
    if(!barcodeEditing){ pushHistory(); barcodeEditing = true; }
    Object.assign(layer, change);
    render();
  } else { Object.assign(barcodeDefaults, change); syncBarcodeControls(); }
}
for(const [id, key] of [['barcodeValue', 'barcodeValue'], ['barcodeBars', 'color'], ['barcodePaper', 'bgColor']]){
  barcodeControls[id].addEventListener('input', event => changeBarcode({ [key]: event.target.value }));
  barcodeControls[id].addEventListener('change', () => { barcodeEditing = false; });
}
for(const [id, type] of [['barcodeStandard', 'ean13'], ['barcodeFree', 'custom']]) barcodeControls[id].addEventListener('click', () => { changeBarcode({ barcodeType: type }); barcodeEditing = false; });
document.getElementById('btnAddBarcode').addEventListener('click', () => addBarcodeLayer(barcodeDefaults.barcodeValue, barcodeDefaults.barcodeType));
window.editBarcode = layer => {
  selectedLayerId = layer.id;
  showEditorTab('extras');
  render(); updateLayerToolbar();
  document.getElementById('section-barcode').scrollIntoView({ block: 'start' });
  barcodeControls.barcodeValue.focus({ preventScroll: true }); barcodeControls.barcodeValue.select();
};

// ── Tracklist ─────────────────────────────────────────────────────────────────
let tracksA = [
  { name: 'Track 1', time: '0:00' },
  { name: 'Track 2', time: '0:00' },
  { name: 'Track 3', time: '0:00' },
  { name: 'Track 4', time: '0:00' }
];
let tracksB = [
  { name: 'Track 5', time: '0:00' },
  { name: 'Track 6', time: '0:00' },
  { name: 'Track 7', time: '0:00' },
  { name: 'Track 8', time: '0:00' },
  { name: 'Track 9', time: '0:00' },
  { name: 'Track 10', time: '0:00' }
];

function renderTracksUI(syncCanvas = true) {
  const respace = syncCanvas && state['jcard-back'].layers.length > 0 && window.tracksFollowLayout();
  const sideCount = () => ['A', 'B'].map(side => state['jcard-back'].layers.filter(layer => layer.role === `backTrack${side}`).length).join();
  const countBefore = sideCount();
  const renderList = (list, containerId, totalId, side) => {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    let totalSec = 0;
    list.forEach((t, i) => {
      const timeMatch = /^(\d{1,3}):([0-5]\d)$/.exec(String(t.time || ''));
      if(timeMatch) totalSec += parseInt(timeMatch[1], 10) * 60 + parseInt(timeMatch[2], 10);

      const row = document.createElement('div');
      row.className = 'tl-track';
      const index = document.createElement('span');
      index.className = 'idx';
      index.textContent = `${i + 1}.`;
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'name';
      nameInput.value = t.name;
      nameInput.setAttribute('aria-label', `Side ${side} track ${i + 1} name`);
      nameInput.addEventListener('input', () => updateTrack(side, i, 'name', nameInput.value));
      const timeInput = document.createElement('input');
      timeInput.type = 'text';
      timeInput.className = 'time';
      timeInput.value = t.time;
      timeInput.setAttribute('aria-label', `Side ${side} track ${i + 1} duration`);
      timeInput.addEventListener('input', () => updateTrack(side, i, 'time', timeInput.value));
      timeInput.addEventListener('change', () => {
        const time = tidyTime(timeInput.value);
        if(!time){ notify('Write the length as minutes:seconds, for example 3:45.'); return; }
        if(time !== timeInput.value){ timeInput.value = time; updateTrack(side, i, 'time', time); }
      });
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.className = 'track-remove-btn';
      removeButton.textContent = '×';
      removeButton.title = `Remove side ${side} track ${i + 1}`;
      removeButton.setAttribute('aria-label', removeButton.title);
      removeButton.addEventListener('click', () => {
        pushHistory();
        state['jcard-back'].deletedTracks ||= [];
        state['jcard-back'].deletedTracks.push({ side, index: i, track: { ...list[i] },
          layers: state['jcard-back'].layers.filter(layer => layer.trackId === list[i].id).map(layer => ({ ...layer })) });
        const [removed] = list.splice(i, 1);
        renderTracksUI();
        notify(`${removed.name || 'Song'} removed`, { label: 'Undo', run: undo });
      });
      row.append(index, nameInput, timeInput, removeButton);
      window.addTrackGrip(row, side, i);
      container.appendChild(row);
    });
    const m = Math.floor(totalSec/60);
    const s = String(totalSec%60).padStart(2,'0');
    document.getElementById(totalId).textContent = `${m}:${s}`;
  };
  renderList(tracksA, 'tracksA', 'totalA', 'A');
  renderList(tracksB, 'tracksB', 'totalB', 'B');
  if(syncCanvas) syncTracksToCanvas();
  if(respace && countBefore !== sideCount()) window.relayoutTracks();
  window.updateTapeMeters();
}

window.updateTrack = (side, idx, field, val) => {
  const list = side === 'A' ? tracksA : tracksB;
  if(!list[idx]) return;
  list[idx][field] = val;
  let totalSec = 0;
  list.forEach(track => {
    const match = /^(\d{1,3}):([0-5]\d)$/.exec(String(track.time || ''));
    if(match) totalSec += parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  });
  const total = document.getElementById(side === 'A' ? 'totalA' : 'totalB');
  if(total) total.textContent = `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
  window.updateTapeMeters();
  syncTracksToCanvas();
};

// Accepts 3:45, 3.45, 3 (minutes) and 1:02:30. Anything else is left as typed.
function tidyTime(value){
  const text = String(value).trim().replace(/[.,;]/g, ':');
  if(!text) return '0:00';
  if(/^\d{1,3}$/.test(text)) return `${Number(text)}:00`;
  const long = /^(\d{1,2}):([0-5]?\d):([0-5]\d)$/.exec(text);
  if(long) return `${long[1] * 60 + Number(long[2])}:${long[3]}`;
  return /^\d{1,3}:[0-5]\d$/.test(text) ? text : null;
}
window.tidyTime = tidyTime;

function addTrack(side) {
  const nameInput = document.getElementById(`addName${side}`);
  const timeInput = document.getElementById(`addTime${side}`);
  const list = side === 'A' ? tracksA : tracksB;
  const name = nameInput.value.trim();
  const time = tidyTime(timeInput.value);
  if(!name){
    notify('Type a song title first.');
    nameInput.focus();
    return;
  }
  if(!time){
    notify('Write the length as minutes:seconds, for example 3:45.');
    timeInput.focus();
    return;
  }
  pushHistory();
  list.push({ name, time });
  nameInput.value = '';
  timeInput.value = '';
  renderTracksUI();
  nameInput.focus();
}
document.getElementById('btnAddA').onclick = () => addTrack('A');
document.getElementById('btnAddB').onclick = () => addTrack('B');
['A', 'B'].forEach(side => {
  ['addName', 'addTime'].forEach(prefix => {
    document.getElementById(`${prefix}${side}`).addEventListener('keydown', event => {
      if(event.key === 'Enter') {
        event.preventDefault();
        addTrack(side);
      }
    });
  });
});

// ── Tracklist Settings State ──────────────────────────────────────────────────
let tracklistSettings = {
  showArtist: true,
  showTrackNum: true,
  showDuration: true,
  showBullet: true,
  sidePrefix: 'Side',
  hideTracklist: false,
  showProductionInfo: true,
  labelFormat: 'bullet' // 'bullet' | 'slash' | 'lines'
};

function formatTracklistForLabel(tracks, fmt = tracklistSettings.labelFormat, { times = true, plain = false } = {}){
  const sep = fmt === 'slash' ? ' / ' : fmt === 'lines' ? '\n' : (tracklistSettings.showBullet ? ' • ' : ' / ');
  return tracks.map((t, i) => {
    const num = tracklistSettings.showTrackNum ? `${i+1}. ` : '';
    const dur = (times && tracklistSettings.showDuration && t.time && t.time !== '0:00') ? ` (${t.time})` : '';
    return `${num}${plain ? t.name : t.name.toUpperCase()}${dur}`;
  }).join(sep);
}

function fontForText(text, fallback = 'sans'){
  return /[\u0D00-\u0D7F]/.test(String(text)) ? 'malayalam' : fallback;
}

function syncTracksToCanvas() {
  // Keep generated layer identity and user formatting while refreshing content.
  tracksA.forEach(track => track.id ||= uid());
  tracksB.forEach(track => track.id ||= uid());
  const previousLayers = new Map();
  for(const pieceId of ['jcard', 'jcard-back']){
    const counts = {};
    previousLayers.set(pieceId, (state[pieceId]?.layers || []).map(layer => {
      const index = counts[layer.role] || 0;
      counts[layer.role] = index + 1;
      if(layer.role === 'backTrackA') layer.trackId ||= tracksA[index]?.id;
      if(layer.role === 'backTrackB') layer.trackId ||= tracksB[index]?.id;
      return layer;
    }));
  }
  const jc = state['jcard'];
  if (!jc) return;

  const textColor = currentTextColor || '#000000';
  const prefix = tracklistSettings.sidePrefix || 'Side';
  const artist = document.getElementById('artistNameInput')?.value || 'Artist Name';
  const album = document.getElementById('albumNameInput')?.value || 'Album Title';
  const title = album;
  const allTracks = [...tracksA, ...tracksB];
  const runtimeSeconds = allTracks.reduce((total, track) => {
    const match = /^(\d{1,3}):([0-5]\d)$/.exec(String(track.time || ''));
    return total + (match ? Number(match[1]) * 60 + Number(match[2]) : 0);
  }, 0);
  const runtime = `${Math.floor(runtimeSeconds / 60)}:${String(runtimeSeconds % 60).padStart(2, '0')}`;

  // ── JCARD FRONT: strip ALL old dynamic layers ─────────────────────────────
  // The front side contains: Flap content + Spine text + clean Cover (album/artist title only)
  // NO tracklist on the front.
  jc.layers = jc.layers.filter(l =>
    l.role !== 'frontHeader' &&
    l.role !== 'frontSideA' &&
    l.role !== 'frontTrackA' &&
    l.role !== 'frontSideB' &&
    l.role !== 'frontTrackB' &&
    l.role !== 'spineText' &&
    l.role !== 'flapSideTitle' &&
    l.role !== 'flapTracks' &&
    l.role !== 'albumName' &&
    l.role !== 'artistName' &&
    l.role !== 'coverTrackSummary'
  );

  // 1. Spine Title (reads top to bottom, so it is upright when the case lies cover up; centred on spine strip x=26.5..39mm → centre x=32.75)
  jc.layers.push({
    id: uid(), type: 'text', text: `${artist.toUpperCase()} • ${album.toUpperCase()}`,
    font: fontForText(`${artist} ${album}`, 'mono'), size: 2.4, color: textColor, bold: true, italic: false,
    align: 'center', textCase: 'upper', rotation: 90, opacity: 1,
    x: 32.75, y: 50.75, fitW: 94, role: 'spineText'
  });

  // 2. Flap – "Side A" label (rotated 90°, sitting in the flap strip x=0..26.5)
  jc.layers.push({
    id: uid(), type: 'text', text: `${prefix} A`,
    font: fontForText(`${prefix} A`, 'display'), size: 3.6, color: textColor, bold: true, italic: false,
    align: 'center', textCase: 'none', rotation: 90, opacity: 1,
    x: 22.5, y: 35, role: 'flapSideTitle'
  });

  // 3. Flap – bullet tracklist (rotated 90°, condensed)
  if (!tracklistSettings.hideTracklist) {
    const bulletA = formatTracklistForLabel(tracksA);
    jc.layers.push({
      id: uid(), type: 'wraptext', text: bulletA,
      font: fontForText(bulletA, 'sans'), size: 2.5, color: textColor, bold: true, italic: false,
      align: 'center', rotation: 90, opacity: 1, maxW: 60, lineHeight: 1.35,
      x: 13, y: 35, fitH: 14, role: 'flapTracks'
    });
  }

  // 4. Flap – barcode (once, not duplicated)
  if (!jc.layers.some(l => l.role === 'flapBarcode')) {
    jc.layers.push({
      id: uid(), type: 'barcode', barcodeValue: '001586476451', barcodeType: 'ean13',
      color: '#000000', bgColor: '#ffffff', w: 21, h: 10, x: 16.5, y: 84, rotation: 90, opacity: 1,
      role: 'flapBarcode'
    });
  }

  // 5. Flap – stereo/dolby badge (once)
  if (!jc.layers.some(l => l.role === 'flapDolby')) {
    jc.layers.push({
      id: uid(), type: 'text', text: 'DO STEREO SURROUND',
      font: 'sans', size: 2.2, color: textColor, bold: true,
      align: 'center', rotation: 90, opacity: 1,
      x: 5.5, y: 84, role: 'flapDolby'
    });
  }

  // 6. Front Cover – artist + album title only (no tracklist on the front)
  if (tracklistSettings.showArtist) {
    jc.layers.push({
      id: uid(), type: 'text',
      text: artist.toUpperCase(),
      font: fontForText(artist, 'mono'), size: 2.3, color: textColor, bold: true, italic: false,
      align: 'center', textCase: 'none', rotation: 0, opacity: 1,
      x: 71.5, y: 70, fitW: 50, role: 'artistName'
    });
  }
  jc.layers.push({
    id: uid(), type: 'text',
    text: title,
    font: fontForText(title, 'display'), size: 5.4, color: textColor, bold: true, italic: false,
    lineHeight: 1.12, align: 'center', textCase: 'upper', rotation: 0, opacity: 1,
    x: 71.5, y: 46, fitW: 50, role: 'albumName'
  });
  jc.layers.push({
    id: uid(), type: 'text', text: `${allTracks.length} TRACKS${runtimeSeconds ? ` • ${runtime}` : ''}`,
    font: 'mono', size: 2, color: '#7A6045', bold: true, letterSpacing: 0.1,
    align: 'center', textCase: 'upper', x: 71.5, y: 85, rotation: 0, opacity: 1,
    role: 'coverTrackSummary'
  });

  // ── JCARD BACK: clear old tracklist and rebuild ──────────────────────────
  const back = state['jcard-back'];
  if (back) {
    // Remove all previously-generated dynamic back layers
    back.layers = back.layers.filter(l =>
      l.role !== 'backHeader' &&
      l.role !== 'backSideA' &&
      l.role !== 'backTrackA' &&
      l.role !== 'backSideB' &&
      l.role !== 'backTrackB' &&
      l.role !== 'productionInfo'
    );

    // The back's "visible" tracklist panel occupies x = 39..104mm of the back canvas
    // (same coordinate space as jcard: Flap=0..26.5, Spine=26.5..39, Cover=39..104)
    const panelX = JCARD_FLAP_W + JCARD_SPINE_W; // = 39mm — left edge of cover panel

    // Header: Artist  …Album
    back.layers.push({
      id: uid(), type: 'text',
      text: `${album.toUpperCase()} • MUSIC: ${artist.toUpperCase()}`,
      font: fontForText(`${album} ${artist}`, 'mono'), size: 2.1, color: textColor, bold: true, italic: false,
      align: 'left', textCase: 'none', rotation: 0, opacity: 1,
      x: panelX + 3, y: 8, fitW: 58, role: 'backHeader'
    });

    if (!tracklistSettings.hideTracklist) {
      // Side A header
      back.layers.push({
        id: uid(), type: 'text', text: `${prefix} A`,
        font: fontForText(`${prefix} A`, 'display'), size: 3.4, color: textColor, bold: true, italic: false,
        align: 'left', textCase: 'none', rotation: 0, opacity: 1,
        x: panelX + 3, y: 15, role: 'backSideA'
      });

      // Side A tracks
      tracksA.forEach((t, i) => {
        const numPrefix = tracklistSettings.showTrackNum ? `${i + 1}. ` : '';
        const durStr = (tracklistSettings.showDuration && t.time && t.time !== '0:00') ? ` (${t.time})` : '';
        back.layers.push({
          id: uid(), type: 'text',
          text: `${numPrefix}${t.name}${durStr}`,
          font: fontForText(t.name, 'sans'), size: 2.8, color: textColor, bold: false, italic: false,
          align: 'left', textCase: 'none', rotation: 0, opacity: 1,
          x: panelX + 5, y: 21 + i * 4.3, fitW: 57, role: 'backTrackA', trackId: t.id
        });
      });

      // Side B header – dynamically positioned right below Side A tracks
      const sideBY = 21 + tracksA.length * 4.3 + 4;
      back.layers.push({
        id: uid(), type: 'text', text: `${prefix} B`,
        font: fontForText(`${prefix} B`, 'display'), size: 3.4, color: textColor, bold: true, italic: false,
        align: 'left', textCase: 'none', rotation: 0, opacity: 1,
        x: panelX + 3, y: sideBY, role: 'backSideB'
      });

      // Side B tracks
      tracksB.forEach((t, i) => {
        const numPrefix = tracklistSettings.showTrackNum ? `${i + 1}. ` : '';
        const durStr = (tracklistSettings.showDuration && t.time && t.time !== '0:00') ? ` (${t.time})` : '';
        back.layers.push({
          id: uid(), type: 'text',
          text: `${numPrefix}${t.name}${durStr}`,
          font: fontForText(t.name, 'sans'), size: 2.8, color: textColor, bold: false, italic: false,
          align: 'left', textCase: 'none', rotation: 0, opacity: 1,
          x: panelX + 5, y: sideBY + 6 + i * 4.3, fitW: 57, role: 'backTrackB', trackId: t.id
        });
      });
    }

    // Production info (bottom of back panel)
    if (tracklistSettings.showProductionInfo) {
      const prodText = document.getElementById('productionInfoText')?.value
        || 'Produced by: Artist Name';
      back.layers.push({
        id: uid(), type: 'wraptext', text: prodText,
        font: fontForText(prodText, 'mono'), size: 2.4, color: textColor, bold: false,
        align: 'center', maxW: 60, x: panelX + 32.5, y: JCARD_H - 8,
        role: 'productionInfo'
      });
    }
  }

  const styleKeys = ['font', 'size', 'fontWeight', 'bold', 'italic', 'color', 'align', 'textCase', 'allCaps',
    'letterSpacing', 'lineHeight', 'smallCaps', 'shadow', 'outline', 'outlineColor', 'maxW', 'rotation', 'opacity'];
  for(const [pieceId, previous] of previousLayers){
    const pieceState = state[pieceId];
    if(!pieceState) continue;
    pieceState.layers = pieceState.layers.map(layer => {
      if(!layer.role || previous.includes(layer)) return layer;
      const old = previous.find(item => item.role === layer.role &&
        (layer.trackId ? item.trackId === layer.trackId : true));
      if(old){
        // Content follows track edits; typography, placement, and selection stay put.
        return { ...layer, ...old,
          text: old.isCustom && (old.generatedText === undefined || old.generatedText === layer.text) ? old.text : layer.text,
          generatedText: layer.text, trackId: layer.trackId };
      }
      if(layer.trackId){
        const siblings = pieceState.layers.filter(item => item.role === layer.role);
        const index = siblings.indexOf(layer);
        const preceding = siblings[index - 1];
        const template = previous.find(item => item.role === layer.role && item.trackId === preceding?.trackId)
          || previous.find(item => item.role === layer.role);
        if(template){
          styleKeys.forEach(key => { if(template[key] !== undefined) layer[key] = template[key]; });
          layer.x = template.x;
          layer.y = template.y + Math.max(4.3, (template.size || 2.8) * (template.lineHeight || 1.25)) *
            (preceding?.trackId === template.trackId ? 1 : index + 1);
        }
      }
      layer.generatedText = layer.text;
      return layer;
    });
  }

  const markDeletedDynamicLayers = (pieceId, repeatedRoles = []) => {
    const pieceState = state[pieceId];
    if(!pieceState) return;
    const repeatedRoleCounts = {};
    const repeated = new Set(repeatedRoles);
    pieceState.layers.forEach(layer => {
      if(!layer.role) return;
      if(repeated.has(layer.role)){
        const index = repeatedRoleCounts[layer.role] || 0;
        layer.dynamicKey = `${layer.role}:${layer.trackId || index}`;
        repeatedRoleCounts[layer.role] = index + 1;
      } else {
        layer.dynamicKey = layer.role;
      }
    });
    const deletedKeys = new Set(pieceState.deletedDynamicKeys || []);
    pieceState.layers = pieceState.layers.filter(layer => !deletedKeys.has(layer.dynamicKey));
  };
  markDeletedDynamicLayers('jcard', [
    'spineText', 'flapSideTitle', 'flapTracks', 'artistName', 'albumName', 'coverTrackSummary'
  ]);
  markDeletedDynamicLayers('jcard-back', [
    'backHeader', 'backSideA', 'backTrackA', 'backSideB', 'backTrackB', 'productionInfo'
  ]);

  syncTracksToLabel();
  render();
}

function syncTracksToLabel(forceOverwrite = false) {
  const bulletA = formatTracklistForLabel(tracksA);
  const bulletB = formatTracklistForLabel(tracksB);
  const album = document.getElementById('albumNameInput')?.value || '';
  const artist = document.getElementById('artistNameInput')?.value || '';
  const prefix = tracklistSettings.sidePrefix || 'SIDE';
  const stereo = document.getElementById('stereoTextInput')?.value || 'STEREO';

  // Label A
  const la = state['label-a'];
  if(la){
    la.layers.forEach(l => {
      if(forceOverwrite && ['labelTracksA', 'labelAlbum', 'labelArtist', 'labelSideA', 'labelSide', 'labelStereo'].includes(l.role)) l.isCustom = false;
      if(l.role === 'labelTracksA'){
        l.opacity = tracklistSettings.hideTracklist ? 0 : 1;
        if(!tracklistSettings.hideTracklist && (forceOverwrite || !l.isCustom)){
          l.text = bulletA;
          l.font ||= fontForText(bulletA, 'sans');
        }
      }
      if(l.role === 'labelAlbum' && (forceOverwrite || !l.isCustom)){
        l.text = album;
        l.font ||= fontForText(album, 'sans');
      }
      if(l.role === 'labelArtist'){
        if(!tracklistSettings.showArtist) l.opacity = 0;
        else {
          l.opacity = 1;
          if(forceOverwrite || !l.isCustom){
            l.text = artist;
            l.font ||= fontForText(artist, 'sans');
          }
        }
      }
      if((l.role === 'labelSideA' || l.role === 'labelSide') && (forceOverwrite || !l.isCustom)) l.text = `${prefix.toUpperCase()} A`;
      if(l.role === 'labelStereo' && (forceOverwrite || !l.isCustom)){
        l.text = stereo;
        l.font ||= fontForText(stereo, 'sans');
      }
    });
  }

  // Label B
  const lb = state['label-b'];
  if(lb){
    lb.layers.forEach(l => {
      if(forceOverwrite && ['labelTracksB', 'labelAlbum', 'labelArtist', 'labelSideB', 'labelSide', 'labelStereo'].includes(l.role)) l.isCustom = false;
      if(l.role === 'labelTracksB'){
        l.opacity = tracklistSettings.hideTracklist ? 0 : 1;
        if(!tracklistSettings.hideTracklist && (forceOverwrite || !l.isCustom)){
          l.text = bulletB;
          l.font ||= fontForText(bulletB, 'sans');
        }
      }
      if(l.role === 'labelAlbum' && (forceOverwrite || !l.isCustom)){
        l.text = album;
        l.font ||= fontForText(album, 'sans');
      }
      if(l.role === 'labelArtist'){
        if(!tracklistSettings.showArtist) l.opacity = 0;
        else {
          l.opacity = 1;
          if(forceOverwrite || !l.isCustom){
            l.text = artist;
            l.font ||= fontForText(artist, 'sans');
          }
        }
      }
      if((l.role === 'labelSideB' || l.role === 'labelSide') && (forceOverwrite || !l.isCustom)) l.text = `${prefix.toUpperCase()} B`;
      if(l.role === 'labelStereo' && (forceOverwrite || !l.isCustom)){
        l.text = stereo;
        l.font ||= fontForText(stereo, 'sans');
      }
    });
  }

  window.tidyLabels();
  if(window.syncLabelControlsFromCanvas) window.syncLabelControlsFromCanvas();
}

function syncLabelControlsFromCanvas() {
  const isLabelB = currentPieceId === 'label-b';
  const pieceId = isLabelB ? 'label-b' : 'label-a';
  const pState = state[pieceId];
  if(!pState) return;

  const trackRole = isLabelB ? 'labelTracksB' : 'labelTracksA';
  const sideRole = isLabelB ? 'labelSideB' : 'labelSideA';

  const tLayer = pState.layers.find(l => l.role === trackRole || l.type === 'wraptext');
  const sideLayer = pState.layers.find(l => l.role === sideRole || l.role === 'labelSide');
  const artistLayer = pState.layers.find(l => l.role === 'labelArtist');
  const albumLayer = pState.layers.find(l => l.role === 'labelAlbum');
  const stereoLayer = pState.layers.find(l => l.role === 'labelStereo');
  const yearLayer = pState.layers.find(l => l.role === 'labelYear');

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if(el && document.activeElement !== el) el.value = val || '';
  };

  if(tLayer) setVal('lblTracksInput', tLayer.text);
  if(sideLayer) setVal('lblSideInput', sideLayer.text);
  if(artistLayer) setVal('lblArtistInput', artistLayer.text);
  if(albumLayer) setVal('lblAlbumInput', albumLayer.text);
  if(stereoLayer) setVal('lblStereoInput', stereoLayer.text);
  if(yearLayer) setVal('lblFooterInput', yearLayer.text);
}
window.syncLabelControlsFromCanvas = syncLabelControlsFromCanvas;

function initLabelControlsUI() {
  const getActiveLabel = () => state[currentPieceId === 'label-b' ? 'label-b' : 'label-a'];

  const bindLabelInput = (inputId, role) => {
    const el = document.getElementById(inputId);
    if(!el) return;
    el.addEventListener('input', (e) => {
      const p = getActiveLabel();
      if(!p) return;
      const layerRole = typeof role === 'function' ? role() : role;
      let layer = p.layers.find(l => l.role === layerRole);
      if(layer){
        layer.text = e.target.value;
        if(/[\u0D00-\u0D7F]/.test(e.target.value)) layer.font = 'malayalam';
        layer.isCustom = true;
      }
      render();
    });
  };

  bindLabelInput('lblArtistInput', 'labelArtist');
  bindLabelInput('lblAlbumInput', 'labelAlbum');
  bindLabelInput('lblSideInput', () => currentPieceId === 'label-b' ? 'labelSideB' : 'labelSideA');
  bindLabelInput('lblStereoInput', 'labelStereo');
  bindLabelInput('lblFooterInput', 'labelYear');

  const tracksInput = document.getElementById('lblTracksInput');
  if(tracksInput){
    tracksInput.addEventListener('input', (e) => {
      const p = getActiveLabel();
      if(!p) return;
      const role = currentPieceId === 'label-b' ? 'labelTracksB' : 'labelTracksA';
      let layer = p.layers.find(l => l.role === role || l.type === 'wraptext');
      if(layer){
        layer.text = e.target.value;
        if(/[\u0D00-\u0D7F]/.test(e.target.value)) layer.font = 'malayalam';
        layer.isCustom = true;
      }
      render();
    });
  }

  // Format buttons
  const setLabelFmt = (fmt) => {
    tracklistSettings.labelFormat = fmt;
    pushHistory();
    const layer = getActiveLabel().layers.find(l => l.role === (currentPieceId === 'label-b' ? 'labelTracksB' : 'labelTracksA'));
    if(layer){ layer.isCustom = false; layer.text = formatTracklistForLabel(currentPieceId === 'label-b' ? tracksB : tracksA, fmt, { plain: true }); }
    syncTracksToLabel();
    render();
  };

  document.getElementById('btnLblFmtBullet')?.addEventListener('click', () => setLabelFmt('bullet'));
  document.getElementById('btnLblFmtSlash')?.addEventListener('click', () => setLabelFmt('slash'));
  document.getElementById('btnLblFmtLines')?.addEventListener('click', () => setLabelFmt('lines'));
  document.getElementById('btnLblSyncTracks')?.addEventListener('click', () => {
    syncTracksToLabel(true);
    render();
  });
}

function syncLabelShapeControls(){
  const pState = state[currentPieceId];
  const controls = {
    enabled: document.getElementById('lblBevelEnabled'),
    top: document.getElementById('lblBevelTop'),
    bottom: document.getElementById('lblBevelBottom'),
    size: document.getElementById('lblBevelSize'),
    value: document.getElementById('lblBevelSizeValue')
  };
  if(!pState?.labelShape || !controls.enabled) return;
  const shape = pState.labelShape;
  controls.enabled.checked = shape.bevelEnabled !== false;
  controls.top.checked = shape.bevelTop !== false;
  controls.bottom.checked = shape.bevelBottom === true;
  controls.size.value = String(shape.bevelSize ?? 6);
  controls.size.disabled = !controls.enabled.checked;
  controls.top.disabled = !controls.enabled.checked;
  controls.bottom.disabled = !controls.enabled.checked;
  controls.value.textContent = `${controls.size.value} mm`;
}

function initLabelShapeControls(){
  const updateShape = (key, value) => {
    const shape = currentState().labelShape;
    if(!shape) return;
    shape[key] = value;
    render();
  };
  document.getElementById('lblBevelEnabled')?.addEventListener('change', event => {
    updateShape('bevelEnabled', event.target.checked);
    syncLabelShapeControls();
  });
  document.getElementById('lblBevelTop')?.addEventListener('change', event => {
    updateShape('bevelTop', event.target.checked);
  });
  document.getElementById('lblBevelBottom')?.addEventListener('change', event => {
    updateShape('bevelBottom', event.target.checked);
  });
  document.getElementById('lblBevelSize')?.addEventListener('input', event => {
    updateShape('bevelSize', parseFloat(event.target.value));
    document.getElementById('lblBevelSizeValue').textContent = `${event.target.value} mm`;
  });
  syncLabelShapeControls();
}

// ── Font Controls Panel ───────────────────────────────────────────────────────
function getFontPanelValues(){
  const layer = selectedLayer();
  return {
    font: document.getElementById('fontSelect').value,
    size: parseFloat(document.getElementById('fontSizeSlider').value),
    fontWeight: parseInt(document.getElementById('fontWeightSlider').value),
    letterSpacing: parseFloat(document.getElementById('letterSpacingSlider').value),
    color: fontColorPicker.value || defaultFontSettings.color,
    lineHeight: Number(document.getElementById('fontLineHeight').value),
    align: layer && ['text', 'wraptext'].includes(layer.type) ? layer.align || 'center' : defaultFontSettings.align || 'center',
    smallCaps: document.getElementById('chkSmallCaps').checked,
    italic: document.getElementById('chkItalic').checked,
    allCaps: document.getElementById('chkAllCaps').checked,
    shadow: document.getElementById('chkShadow').checked,
    outline: document.getElementById('chkOutline').checked,
  };
}

function updateFontPanelDisplay(){
  const size = parseFloat(document.getElementById('fontSizeSlider').value);
  const ls = parseFloat(document.getElementById('letterSpacingSlider').value);
  document.getElementById('fontSizeVal').textContent = size.toFixed(1) + 'mm';

  document.getElementById('letterSpacingVal').textContent = ls.toFixed(1) + 'px';
  window.refreshTypographyPreview?.();
}

function updateAlignButtons(align){
  const left = document.getElementById('btnAlignLeft');
  const center = document.getElementById('btnAlignCenter');
  const right = document.getElementById('btnAlignRight');
  if(left) left.classList.toggle('active', align === 'left');
  if(center) center.classList.toggle('active', align === 'center');
  if(right) right.classList.toggle('active', align === 'right');
  for(const [button, value] of [[left, 'left'], [center, 'center'], [right, 'right']]) button?.setAttribute('aria-pressed', String(align === value));
}

function initFontAlignControls(){
  ['left', 'center', 'right'].forEach(al => {
    const cap = al.charAt(0).toUpperCase() + al.slice(1);
    const btn = document.getElementById(`btnAlign${cap}`);
    if(!btn) return;
    btn.addEventListener('click', () => {
      const layer = selectedLayer();
      const targets = selectedTrackLayers().length ? selectedTrackLayers() : [layer].filter(item => item && ['text', 'wraptext'].includes(item.type));
      if(targets.length){ pushHistory(); targets.forEach(item => alignText(item, al)); }
      else defaultFontSettings.align = al;
      updateAlignButtons(al);
      render();
    });
  });
}

// The part of the piece an item sits on: flap, spine or cover on a J-card, otherwise the whole label.
function panelAt(x, piece = currentPiece()){
  if(piece.shape === 'label') return { x: 0, w: piece.w };
  if(x < JCARD_FLAP_W) return { x: 0, w: JCARD_FLAP_W };
  if(x < JCARD_FLAP_W + JCARD_SPINE_W) return { x: JCARD_FLAP_W, w: JCARD_SPINE_W };
  return { x: JCARD_FLAP_W + JCARD_SPINE_W, w: JCARD_FRONT_W };
}
// Where new items land: the middle of the cover, not the fold.
const newItemX = piece => piece.shape === 'label' ? piece.w / 2 : JCARD_FLAP_W + JCARD_SPINE_W + JCARD_FRONT_W / 2;
// Upright lines move to that side of their panel. Turned text and blocks keep their place.
function alignText(layer, align){
  const before = layerVisualCenter(layer), move = layer.type === 'text' && !layer.locked && document.getElementById('freePlacementToggle').checked;
  layer.align = align;
  if(!move) return;
  if(layer.rotation){
    const after = layerVisualCenter(layer);
    layer.x += before.x - after.x; layer.y += before.y - after.y;
    return;
  }
  const panel = panelAt(before.x), margin = 4.5;
  layer.x = align === 'left' ? panel.x + margin : align === 'right' ? panel.x + panel.w - margin : panel.x + panel.w / 2;
}

function selectTrackSide(side){
  switchPiece('jcard-back');
  const layers = currentState().layers.filter(layer => layer.role === `backSide${side}` || layer.role === `backTrack${side}`);
  if(!layers.length) return;
  selectedLayerId = layers[0].id;
  selectedTrackGroup = { pieceId: currentPieceId, side, anchor: selectedLayerId };
  closeInlineEdit();
  syncFontPanelToLayer(layers.find(layer => layer.role === `backTrack${side}`) || layers[0]);
  syncImageControls();
  render();
  updateLayerToolbar();
}
for(const side of ['A', 'B']) document.getElementById(`btnSelectTracks${side}`).addEventListener('click', () => selectTrackSide(side));

function applyFontToSelected(keys){
  const layer = selectedLayer();
  const vals = getFontPanelValues();
  const properties = keys || Object.keys(vals);
  // An empty or invalid precise input must never write NaN into a project.
  if(properties.some(key => ['size', 'fontWeight', 'letterSpacing', 'lineHeight'].includes(key) && !Number.isFinite(vals[key]))) return;
  const targets = selectedTrackLayers().length ? selectedTrackLayers() : [layer].filter(item => item && ['text', 'wraptext'].includes(item.type));
  for(const target of targets.length ? targets : [defaultFontSettings]){
    properties.forEach(key => { target[key] = vals[key]; });
    // Choosing a size by hand turns off shrink-to-fit.
    if(properties.includes('size')){ target.fitW = 0; target.fitH = 0; }
    if(properties.includes('fontWeight')) target.bold = vals.fontWeight >= 700;
    if(properties.includes('allCaps')) target.textCase = vals.allCaps ? 'upper' : 'none';
  }
  updateFontPanelDisplay();
  render();
}

// Sync font panel FROM a layer (when layer clicked)
window.syncFontPanelToLayer = function(layer){
  if(!layer || (layer.type !== 'text' && layer.type !== 'wraptext')){ window.clearFontPanel(); return; }
  ensureFontOption(layer.font || 'sans');
  document.getElementById('fontSelect').value = layer.font || 'sans';
  document.getElementById('fontSizeSlider').value = layer.size || 5;
  window.ensureTypographyOption?.('fontWeightSlider', layer.fontWeight || (layer.bold ? 700 : 400));
  document.getElementById('fontWeightSlider').value = layer.fontWeight || (layer.bold ? 700 : 400);
  window.ensureTypographyOption?.('fontLineHeight', layer.lineHeight || 1.25);
  document.getElementById('fontLineHeight').value = layer.lineHeight || 1.25;
  document.getElementById('letterSpacingSlider').value = layer.letterSpacing || 0;
  document.getElementById('chkItalic').checked = !!layer.italic;
  document.getElementById('chkSmallCaps').checked = !!layer.smallCaps;
  document.getElementById('chkAllCaps').checked = !!(layer.allCaps || layer.textCase === 'upper');
  document.getElementById('chkShadow').checked = !!layer.shadow;
  document.getElementById('chkOutline').checked = !!layer.outline;
  const color = layer.color || '#1C1A16';
  document.getElementById('fontColorSwatch').style.backgroundColor = color;
  document.getElementById('fontColorPicker').value = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#1c1a16';
  updateFontPanelDisplay();
  updateAlignButtons(layer.align || 'center');
};

window.clearFontPanel = function(){
  // Reset to defaults when nothing selected
  ensureFontOption(defaultFontSettings.font);
  document.getElementById('fontSelect').value = defaultFontSettings.font;
  document.getElementById('fontSizeSlider').value = defaultFontSettings.size;
  window.ensureTypographyOption?.('fontWeightSlider', defaultFontSettings.fontWeight);
  document.getElementById('fontWeightSlider').value = defaultFontSettings.fontWeight;
  document.getElementById('letterSpacingSlider').value = defaultFontSettings.letterSpacing;
  for(const [id, key] of Object.entries({chkItalic:'italic', chkSmallCaps:'smallCaps', chkAllCaps:'allCaps', chkShadow:'shadow', chkOutline:'outline'})) document.getElementById(id).checked = !!defaultFontSettings[key];
  window.ensureTypographyOption?.('fontLineHeight', defaultFontSettings.lineHeight || 1.25);
  document.getElementById('fontLineHeight').value = defaultFontSettings.lineHeight || 1.25;
  fontColorSwatch.style.backgroundColor = defaultFontSettings.color;
  fontColorPicker.value = defaultFontSettings.color;
  updateFontPanelDisplay();
  updateAlignButtons(defaultFontSettings.align || 'center');
};

// Precise fields commit on change so partially typed numbers never distort text.
for(const [id, key] of [['fontSizeSlider', 'size'], ['letterSpacingSlider', 'letterSpacing']]){
  const input = document.getElementById(id);
  input.addEventListener('change', () => {
    if(!input.value || !Number.isFinite(Number(input.value))){
      if(selectedLayer()?.type === 'text' || selectedLayer()?.type === 'wraptext') syncFontPanelToLayer(selectedLayer());
      else clearFontPanel();
      return;
    }
    input.value = Math.max(Number(input.min), Math.min(Number(input.max), Number(input.value)));
    applyFontToSelected([key]);
  });
}
for(const [id, key] of [['fontSelect','font'], ['fontWeightSlider','fontWeight'], ['fontLineHeight','lineHeight']]){
  document.getElementById(id).addEventListener('change', () => applyFontToSelected([key]));
}
for(const [id, key] of Object.entries({chkItalic:'italic', chkAllCaps:'allCaps', chkShadow:'shadow', chkOutline:'outline', chkSmallCaps:'smallCaps'})){
  document.getElementById(id).addEventListener('change', () => applyFontToSelected([key]));
}

// Font color swatch
const fontColorSwatch = document.getElementById('fontColorSwatch');
const fontColorPicker = document.getElementById('fontColorPicker');
fontColorSwatch.addEventListener('click', () => fontColorPicker.click());
fontColorPicker.addEventListener('input', () => {
  fontColorSwatch.style.backgroundColor = fontColorPicker.value;
  applyFontToSelected(['color']);
});
document.getElementById('btnResetFontColor').addEventListener('click', () => {
  fontColorPicker.value = '#1c1a16';
  fontColorSwatch.style.backgroundColor = fontColorPicker.value;
  applyFontToSelected(['color']);
});

document.getElementById('btnSaveDefaultFont').addEventListener('click', async () => {
  const vals = getFontPanelValues();
  Object.assign(defaultFontSettings, vals);
  const saved = await saveProject();
  const status = document.getElementById('defaultFontSaveStatus');
  status.textContent = saved ? 'Default font saved' : 'Could not save default font';
  setTimeout(() => { status.textContent = ''; }, 2500);
});

// ── Track List Settings ───────────────────────────────────────────────────────
function initTracklistSettings() {
  const chkArtist = document.getElementById('chkShowArtist');
  if(chkArtist){
    chkArtist.checked = tracklistSettings.showArtist;
    chkArtist.addEventListener('change', (e) => {
      tracklistSettings.showArtist = e.target.checked;
      syncTracksToCanvas();
    });
  }

  const chkNum = document.getElementById('chkShowTrackNum');
  if(chkNum){
    chkNum.checked = tracklistSettings.showTrackNum;
    chkNum.addEventListener('change', (e) => {
      tracklistSettings.showTrackNum = e.target.checked;
      syncTracksToCanvas();
    });
  }

  const chkDur = document.getElementById('chkShowDuration');
  if(chkDur){
    chkDur.checked = tracklistSettings.showDuration;
    chkDur.addEventListener('change', (e) => {
      tracklistSettings.showDuration = e.target.checked;
      syncTracksToCanvas();
    });
  }

  const chkBullet = document.getElementById('chkShowBullet');
  if(chkBullet){
    chkBullet.checked = tracklistSettings.showBullet;
    chkBullet.addEventListener('change', (e) => {
      tracklistSettings.showBullet = e.target.checked;
      syncTracksToCanvas();
    });
  }

  const sideInput = document.getElementById('sideLabel');
  if(sideInput){
    sideInput.value = tracklistSettings.sidePrefix;
    sideInput.addEventListener('input', (e) => {
      tracklistSettings.sidePrefix = e.target.value.trim() || 'Side';
      syncTracksToCanvas();
    });
  }

  const chkHide = document.getElementById('chkHideTracklist');
  if(chkHide){
    chkHide.checked = tracklistSettings.hideTracklist;
    document.getElementById('tracksA').style.display = chkHide.checked ? 'none' : '';
    document.getElementById('tracksB').style.display = chkHide.checked ? 'none' : '';
    chkHide.addEventListener('change', (e) => {
      tracklistSettings.hideTracklist = e.target.checked;
      document.getElementById('tracksA').style.display = e.target.checked ? 'none' : '';
      document.getElementById('tracksB').style.display = e.target.checked ? 'none' : '';
      syncTracksToCanvas();
    });
  }

  const chkProd = document.getElementById('chkShowProductionInfo');
  if(chkProd){
    chkProd.checked = tracklistSettings.showProductionInfo;
    chkProd.addEventListener('change', (e) => {
      tracklistSettings.showProductionInfo = e.target.checked;
      syncTracksToCanvas();
    });
  }

  const prodTa = document.getElementById('productionInfoText');
  if(prodTa){
    prodTa.addEventListener('input', () => {
      if(tracklistSettings.showProductionInfo) syncTracksToCanvas();
    });
  }

  const stereoInput = document.getElementById('stereoTextInput');
  if(stereoInput){
    stereoInput.addEventListener('input', (e) => {
      updateLayerText('labelStereo', e.target.value);
    });
  }

  const lyricsTa = document.getElementById('lyricsBlockText');
  if(lyricsTa){
    lyricsTa.addEventListener('input', (e) => {
      const back = state['jcard-back'];
      if(e.target.value.trim() && !back.layers.some(layer => layer.role === 'lyrics')){
        back.deletedDynamicKeys = (back.deletedDynamicKeys || []).filter(key => key !== 'lyrics');
        back.layers.push({
          id: uid(), type: 'wraptext', text: '', font: 'sans', size: 1.8, color: currentTextColor,
          bold: false, align: 'left', maxW: 22, lineHeight: 1.35, rotation: 0, opacity: 1,
          x: JCARD_FLAP_W / 2, y: JCARD_H / 2, role: 'lyrics'
        });
      }
      updateLayerText('lyrics', e.target.value);
    });
  }
}

// ── Cover Art Tab ─────────────────────────────────────────────────────────────
function initCoverArt(){
  const uploadInput = document.getElementById('artworkUpload');
  const dropZone = document.getElementById('caDropZone');
  const thumbsContainer = document.getElementById('caThumbs');
  const uploadCountEl = document.getElementById('uploadCount');
  let imageControlBase = null;
  const addImageButton = document.getElementById('btnAddSelectedImage');

  function handleFiles(files){
    Array.from(files).forEach(file => {
      if(!file.type.startsWith('image/')){
        notify(`${file.name} is not a picture. Use JPG, PNG, WebP or SVG.`);
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        console.error('Failed to read artwork file:', file.name);
        alert(`Could not read "${file.name}".`);
      };
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const img = new Image();
        img.onload = () => {
          pushHistory();
          artworkImages.push({ img, url: dataUrl, dataUrl, name: file.name });
          selectedArtworkIdx = artworkImages.length - 1;
          uploadCountEl.textContent = artworkImages.length;
          renderArtThumbs();
          applyArtworkToCanvas();
        };
        img.onerror = () => {
          console.error('Failed to decode artwork image:', file.name);
          notify(`${file.name} could not be opened as a picture.`);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
    uploadInput.value = '';
  }

  window.addArtworkFiles = handleFiles;
  uploadInput.addEventListener('change', (e) => handleFiles(e.target.files));

  dropZone.addEventListener('click', event => {
    if(!event.target.closest('label')) uploadInput.click();
  });
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  // The page-wide drop handler takes the files.
  dropZone.addEventListener('drop', () => dropZone.classList.remove('dragover'));

  function renderArtThumbs(){
    thumbsContainer.innerHTML = '';
    addImageButton.disabled = selectedArtworkIdx < 0 || !artworkImages[selectedArtworkIdx];
    artworkImages.forEach((art, i) => {
      const thumb = document.createElement('div');
      thumb.className = 'ca-thumb' + (i === selectedArtworkIdx ? ' selected' : '');
      const img = document.createElement('img');
      img.src = art.url;
      thumb.appendChild(img);
      const label = document.createElement('span');
      label.textContent = `${art.img.width}px`;
      thumb.appendChild(label);
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'ca-thumb-delete';
      deleteButton.textContent = '×';
      deleteButton.setAttribute('aria-label', `Remove ${art.name || 'image'} from artwork library`);
      deleteButton.title = 'Remove from artwork library';
      deleteButton.addEventListener('click', event => {
        event.stopPropagation();
        artworkImages.splice(i, 1);
        if(artworkImages.length === 0) selectedArtworkIdx = -1;
        else if(selectedArtworkIdx === i) selectedArtworkIdx = Math.min(i, artworkImages.length-1);
        else if(selectedArtworkIdx > i) selectedArtworkIdx--;
        uploadCountEl.textContent = artworkImages.length;
        renderArtThumbs();
      });
      thumb.appendChild(deleteButton);
      thumb.addEventListener('click', () => {
        pushHistory();
        selectedArtworkIdx = i;
        renderArtThumbs();
        applyArtworkToCanvas();
      });
      thumbsContainer.appendChild(thumb);
    });
  }

  function addSelectedImageLayer(){
    const art = artworkImages[selectedArtworkIdx];
    if(!art) return;
    pushHistory();
    const p = currentPiece();
    const aspect = art.img.width / art.img.height;
    const w = Math.min(p.w * 0.45, p.h * 0.45 * aspect);
    const h = w / aspect;
    const layer = {
      id: uid(), type: 'image', _img: art.img, src: art.dataUrl,
      name: art.name, w, h, x: p.w / 2, y: p.h / 2,
      rotation: 0, opacity: 1,
      crop: { left: 0, right: 0, top: 0, bottom: 0 },
      cropBaseSize: { w, h }
    };
    currentState().layers.push(layer);
    selectedLayerId = layer.id;
    render();
    updateLayerToolbar();
    window.syncImageControls();
  }

  addImageButton.addEventListener('click', addSelectedImageLayer);

  let artworkRestoreGeneration = 0;
  window.restoreArtworkLibrary = async () => {
    const generation = ++artworkRestoreGeneration;
    const library = restoredArtworkLibrary;
    const selected = restoredSelectedArtworkDataUrl;
    artworkImages = [];
    selectedArtworkIdx = -1;
    const restored = await Promise.all(library.map(savedArt => new Promise(resolve => {
      if(!savedArt?.dataUrl) return resolve(null);
      const img = new Image();
      img.onload = () => resolve({ img, url: savedArt.dataUrl, dataUrl: savedArt.dataUrl, name: savedArt.name || 'Restored artwork' });
      img.onerror = () => resolve(null);
      img.src = savedArt.dataUrl;
    })));
    if(generation !== artworkRestoreGeneration) return;
    artworkImages = restored.filter(Boolean);
    selectedArtworkIdx = artworkImages.findIndex(art => art.dataUrl === selected);
    uploadCountEl.textContent = artworkImages.length;
    renderArtThumbs();
  };
  window.restoreArtworkLibrary();

  function applyArtworkToCanvas(){
    const p = currentPiece();

    if(selectedArtworkIdx >= 0){
      const art = artworkImages[selectedArtworkIdx];
      currentState().layers = currentState().layers.filter(l => l.role !== 'coverArt');
      const aspect = art.img.width / art.img.height;
      let fitW, fitH;
      if(artSettings.sizing === 'fit'){
        if(aspect > (p.w / p.h)){
          fitW = p.w * artSettings.zoom;
          fitH = fitW / aspect;
        } else {
          fitH = p.h * artSettings.zoom;
          fitW = fitH * aspect;
        }
      } else {
        if(aspect > (p.w / p.h)){
          fitH = p.h * artSettings.zoom;
          fitW = fitH * aspect;
        } else {
          fitW = p.w * artSettings.zoom;
          fitH = fitW / aspect;
        }
      }
      currentState().layers.unshift({
        id: uid(), type: 'image', _img: art.img,
        src: art.dataUrl,
        w: Math.round(fitW * 10) / 10,
        h: Math.round(fitH * 10) / 10,
        x: p.w/2, y: p.h/2,
        rotation: artSettings.rotate, opacity: artSettings.opacity,
        flipX: artSettings.flipX, flipY: artSettings.flipY,
        role: 'coverArt'
      });
      selectedLayerId = currentState().layers[0].id;
      window.placePhotoInLayout();
      render();
      syncImageControls();
      updateLayerToolbar();
      return;
    }

  }

  function syncImageControls(){
    window.syncImagePlacementControls?.();
    const layer = selectedLayer();
    const imageSelected = layer?.type === 'image';
    imageControlBase = imageSelected ? { id: layer.id, w: layer.w, h: layer.h } : null;
    const cropActive = imageSelected && window.isImageCropActive?.(layer.id) === true;
    if(imageSelected){
      document.getElementById('artZoom').value = '1';
      document.getElementById('artZoomVal').textContent = '1.00x';
      const rotation = layer.rotation || 0;
      const opacity = layer.opacity === undefined ? 1 : layer.opacity;
      document.getElementById('artRotate').value = String(rotation);
      document.getElementById('artRotateVal').textContent = `${rotation}°`;
      document.getElementById('artOpacity').value = String(Math.round(opacity * 100));
      document.getElementById('artOpacityVal').textContent = `${Math.round(opacity * 100)}%`;
    } else {
      document.getElementById('artZoom').value = String(artSettings.zoom);
      document.getElementById('artZoomVal').textContent = `${artSettings.zoom.toFixed(2)}x`;
      document.getElementById('artRotate').value = String(artSettings.rotate);
      document.getElementById('artRotateVal').textContent = `${artSettings.rotate}°`;
      document.getElementById('artOpacity').value = String(Math.round(artSettings.opacity * 100));
      document.getElementById('artOpacityVal').textContent = `${Math.round(artSettings.opacity * 100)}%`;
    }
    for(const id of ['artZoom', 'artRotate', 'artOpacity', 'btnArtFit', 'btnArtFill', 'btnArtWrap',
      'btnRotateCCW', 'btnRotateCW', 'btnResetRotate', 'btnResetArt']){
      document.getElementById(id).disabled = !imageSelected || cropActive;
    }
    const hasPhoto = artworkImages.length || PIECES.some(piece => state[piece.id].layers.some(item => item.type === 'image' && !['styleArt', 'spineArt', 'labelArt'].includes(item.role)));
    document.querySelector('.ca-controls').classList.toggle('idle', !hasPhoto);
    document.getElementById('btnAddSelectedImage').hidden = !hasPhoto;
    const flipTarget = imageSelected ? layer : {};
    for(const [id, axis] of [['btnFlipHorizontal', 'flipX'], ['btnFlipVertical', 'flipY']]){
      const button = document.getElementById(id);
      button.setAttribute('aria-pressed', String(!!flipTarget[axis]));
      button.disabled = !imageSelected || cropActive;
    }

    document.getElementById('btnArtFit').classList.toggle('active', imageSelected && layer.sizing === 'fit');
    document.getElementById('btnArtFill').classList.toggle('active', imageSelected && layer.sizing === 'fill');
    document.getElementById('btnArtWrap').classList.toggle('active', imageSelected && layer.sizing === 'wrap');
    document.getElementById('btnStartCrop').disabled = !imageSelected || cropActive;
    document.getElementById('btnApplyCrop').disabled = !cropActive;
    document.getElementById('btnCancelCrop').disabled = !cropActive;
    const stretchToggle = document.getElementById('chkImageStretch');
    stretchToggle.disabled = !imageSelected || cropActive;
    stretchToggle.checked = imageSelected && layer.freeTransform === true;
    document.getElementById('btnResetCrop').disabled = !imageSelected ||
      !Object.values(layer.crop || {}).some(value => Number(value) > 0);
    document.getElementById('cropStatus').textContent = cropActive
      ? 'Drag a corner inward to crop, then apply or cancel.'
      : 'Select an image layer, then adjust its crop directly on the canvas.';
  }
  window.syncImageControls = syncImageControls;
  for(const [id, axis] of [['btnFlipHorizontal', 'flipX'], ['btnFlipVertical', 'flipY']]){
    document.getElementById(id).addEventListener('click', () => {
      const layer = selectedLayer();
      if(layer?.type !== 'image' || imageCropLayerId) return;
      pushHistory();
      if(layer?.type === 'image'){
        layer[axis] = !layer[axis];
        render();
      }
      syncImageControls();
    });
  }

  document.getElementById('btnStartCrop').addEventListener('click', () => {
    const layer = selectedLayer();
    if(layer?.type === 'image' && window.startImageCrop(layer.id)){
      syncImageControls();
    }
  });
  document.getElementById('btnApplyCrop').addEventListener('click', () => {
    if(window.applyImageCrop()) syncImageControls();
  });
  document.getElementById('btnCancelCrop').addEventListener('click', () => {
    window.cancelImageCrop();
    syncImageControls();
  });
  document.getElementById('btnResetCrop').addEventListener('click', () => {
    window.resetImageCrop();
    syncImageControls();
  });
  document.getElementById('chkImageStretch').addEventListener('change', event => {
    const layer = selectedLayer();
    if(layer?.type !== 'image') return;
    layer.freeTransform = event.target.checked;
    render();
  });
  syncImageControls();

  const artZoom = document.getElementById('artZoom');
  const artRotate = document.getElementById('artRotate');
  const artOpacity = document.getElementById('artOpacity');
  const editableImage = () => {
    const layer = selectedLayer();
    return layer?.type === 'image' && !imageCropLayerId ? layer : null;
  };
  [artZoom, artRotate, artOpacity].forEach(input => {
    input.addEventListener('pointerdown', () => { if(editableImage()) pushHistory(); });
  });
  artZoom.addEventListener('input', () => {
    const layer = editableImage();
    if(!layer || imageControlBase?.id !== layer.id) return;
    const zoom = Number(artZoom.value);
    layer.w = imageControlBase.w * zoom;
    layer.h = imageControlBase.h * zoom;
    document.getElementById('artZoomVal').textContent = zoom.toFixed(2) + 'x';
    render();
  });
  artRotate.addEventListener('input', () => {
    const layer = editableImage();
    if(!layer) return;
    layer.rotation = Number(artRotate.value);
    document.getElementById('artRotateVal').textContent = layer.rotation + '°';
    render();
  });
  artOpacity.addEventListener('input', () => {
    const layer = editableImage();
    if(!layer) return;
    layer.opacity = Number(artOpacity.value) / 100;
    document.getElementById('artOpacityVal').textContent = artOpacity.value + '%';
    render();
  });
  for(const [id, sizing] of [['btnArtFit', 'fit'], ['btnArtFill', 'fill'], ['btnArtWrap', 'wrap']]){
    document.getElementById(id).addEventListener('click', () => {
      const layer = editableImage();
      if(!layer || refuseLocked(layer)) return;
      pushHistory();
      const piece = currentPiece(), panel = sizing === 'wrap' ? { x: 0, w: piece.w } : panelAt(layer.x);
      const sideways = Math.abs(layer.rotation || 0) % 180 === 90;
      const w = sideways ? piece.h : panel.w, h = sideways ? panel.w : piece.h;
      const natural = layer._img?.naturalWidth ? layer._img.naturalWidth / layer._img.naturalHeight : layer.w / layer.h;
      layer.x = panel.x + panel.w / 2; layer.y = piece.h / 2;
      if(sizing === 'fit'){
        layer.w = Math.min(w, h * natural); layer.h = layer.w / natural;
        layer.crop = { left: 0, right: 0, top: 0, bottom: 0 };
      } else {
        // Fill exactly and trim what would run over the fold.
        const across = Math.max(0, (1 - w / h / natural) / 2), down = Math.max(0, (1 - natural / (w / h)) / 2);
        layer.w = w; layer.h = h;
        layer.crop = { left: across, right: across, top: down, bottom: down };
      }
      layer.cropBaseSize = { w: layer.w, h: layer.h };
      layer.sizing = sizing;
      render();
      syncImageControls();
      updateLayerToolbar();
    });
  }
  for(const [id, delta] of [['btnRotateCCW', -90], ['btnRotateCW', 90]]){
    document.getElementById(id).addEventListener('click', () => {
      const layer = editableImage();
      if(!layer) return;
      pushHistory();
      layer.rotation = ((layer.rotation || 0) + delta + 540) % 360 - 180;
      render();
      syncImageControls();
    });
  }
  function resetRotation(){
    const layer = editableImage();
    if(!layer) return;
    pushHistory();
    layer.rotation = 0;
    render();
    syncImageControls();
  }
  document.getElementById('btnResetRotate').addEventListener('click', resetRotation);
  artRotate.addEventListener('dblclick', resetRotation);
  document.getElementById('btnResetArt').addEventListener('click', () => {
    const layer = editableImage();
    if(!layer) return;
    pushHistory();
    if(imageControlBase?.id === layer.id){ layer.w = imageControlBase.w; layer.h = imageControlBase.h; }
    layer.rotation = 0;
    layer.opacity = 1;
    layer.flipX = false;
    layer.flipY = false;
    render();
    syncImageControls();
  });
  syncImageControls();
}

// ── Studio / Logos ────────────────────────────────────────────────────────────
// The built-in logos are drawn in js/logos.js.

// Preloaded logo images cache
const logoImgCache = {};
window.logoImgCache = logoImgCache;

function getOrLoadLogoImage(src, callback) {
  if (logoImgCache[src] && logoImgCache[src].complete) {
    callback(logoImgCache[src]);
    return;
  }
  const img = new Image();
  img.onload = () => {
    logoImgCache[src] = img;
    callback(img);
  };
  img.onerror = () => {
    console.error('Failed to load logo image:', src);
  };
  img.src = src;
}

function initStudio(){
  // Handle logo clicks
  document.getElementById('studioLogosGrid').append(...Object.entries(STUDIO_LOGOS).map(([id, logo]) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'studio-logo-item';
    item.dataset.logo = id;
    item.title = item.ariaLabel = `Add the ${logo.name} logo`;
    item.innerHTML = logoMarkup(logo, 'currentColor');
    return item;
  }));
  document.querySelectorAll('.studio-logo-item').forEach(item => {
    item.addEventListener('click', () => {
      const logoId = item.dataset.logo;
      addLogoLayer(logoId);
      document.querySelectorAll('.studio-logo-item').forEach(el => el.classList.remove('selected'));
      item.classList.add('selected');
    });
  });

  const logoGrid = document.getElementById('studioLogosGrid');
  function renderCustomLogos(){
    logoGrid.querySelectorAll('[data-custom-logo]').forEach(item => item.remove());
    customLogoLibrary.forEach((logo, index) => {
      const item = document.createElement('div');
      item.className = 'studio-logo-item';
      item.dataset.customLogo = String(index);
      item.title = `${logo.name} — click to add to canvas`;

      const preview = document.createElement('div');
      preview.className = 'studio-logo-preview';
      const image = document.createElement('img');
      image.src = logo.dataUrl;
      image.alt = logo.name;
      image.className = 'studio-logo-img';
      preview.appendChild(image);

      const label = document.createElement('span');
      label.className = 'studio-logo-label';
      label.textContent = logo.name;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'ca-thumb-delete studio-logo-delete';
      remove.textContent = '×';
      remove.title = 'Remove uploaded logo from library';
      remove.setAttribute('aria-label', `Remove ${logo.name} from production logos`);
      remove.addEventListener('click', event => {
        event.stopPropagation();
        customLogoLibrary.splice(index, 1);
        renderCustomLogos();
      });

      item.append(preview, label, remove);
      item.addEventListener('click', () => addLogoLayer(`custom:${index}`));
      logoGrid.appendChild(item);
    });
  }

  window.restoreLogoLibrary = () => {
    customLogoLibrary = restoredCustomLogoLibrary
      .filter(logo => typeof logo?.dataUrl === 'string' && logo.dataUrl.startsWith('data:image/'))
      .map(logo => ({ dataUrl: logo.dataUrl, name: logo.name || 'Uploaded logo' }));
    renderCustomLogos();
  };
  window.restoreLogoLibrary();

  // Handle custom logo image upload
  const uploadInput = document.getElementById('studioLogoUpload');
  if(uploadInput){
    uploadInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if(!file) return;
      if(!file.type.startsWith('image/')){
        alert('Choose an image file for the production logo.');
        uploadInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        console.error('Could not read the uploaded production logo:', file.name);
        alert(`Could not read "${file.name}".`);
        uploadInput.value = '';
      };
      reader.onload = (evt) => {
        const customSrc = String(evt.target.result || '');
        getOrLoadLogoImage(customSrc, (img) => {
          const logo = {
            dataUrl: customSrc,
            name: file.name.replace(/\.[^/.]+$/, '') || 'Uploaded logo'
          };
          customLogoLibrary.push(logo);
          const logoIndex = customLogoLibrary.length - 1;
          renderCustomLogos();
          pushHistory();
          const p = currentPiece();
          const aspect = (img.naturalWidth || 1) / (img.naturalHeight || 1);
          const w = 18;
          const h = Math.round((w / aspect) * 10) / 10;
          const layer = {
            id: uid(),
            type: 'image',
            _img: img,
            src: customSrc,
            w: w,
            h: h,
            x: Math.round(newItemX(p) * 2) / 2,
            y: Math.max(10, Math.round(p.h - 15)),
            rotation: 0,
            opacity: 1,
            role: 'logo',
            name: logo.name
          };
          currentState().layers.push(layer);
          selectedLayerId = layer.id;
          const libraryItem = logoGrid.querySelector(`[data-custom-logo="${logoIndex}"]`);
          libraryItem?.classList.add('selected');
          render();
          syncImageControls();
          updateLayerToolbar();
        });
      };
      reader.readAsDataURL(file);
      uploadInput.value = '';
    });
  }
}

function addLogoLayer(logoId){
  if(logoId.startsWith('custom:')){
    const index = Number(logoId.slice('custom:'.length));
    const logo = customLogoLibrary[index];
    if(!logo) return;
    getOrLoadLogoImage(logo.dataUrl, img => {
      pushHistory();
      const p = currentPiece();
      const aspect = (img.naturalWidth || 1) / (img.naturalHeight || 1);
      const w = 18;
      const layer = {
        id: uid(), type: 'image', _img: img, src: logo.dataUrl,
        w, h: Math.round((w / aspect) * 10) / 10,
        x: Math.round(newItemX(p) * 2) / 2, y: Math.max(10, Math.round(p.h - 15)),
        rotation: 0, opacity: 1, role: 'logo', name: logo.name
      };
      currentState().layers.push(layer);
      selectedLayerId = layer.id;
      document.querySelectorAll('.studio-logo-item').forEach(item => item.classList.remove('selected'));
      document.querySelector(`[data-custom-logo="${index}"]`)?.classList.add('selected');
      render();
      syncImageControls();
      updateLayerToolbar();
    });
    return;
  }
  const logo = STUDIO_LOGOS[logoId];
  if(!logo) return;
  const def = { name: logo.name, w: logo.width, src: `data:image/svg+xml,${encodeURIComponent(logoMarkup(logo, window.stickerColor()))}` };

  getOrLoadLogoImage(def.src, (img) => {
    pushHistory();
    const p = currentPiece();
    const aspect = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const targetW = def.w || 18;
    const targetH = Math.round((targetW / aspect) * 10) / 10;

    const layer = {
      id: uid(),
      type: 'image',
      _img: img,
      src: def.src,
      w: targetW,
      h: targetH,
      x: Math.round(newItemX(p) * 2) / 2,
      y: Math.max(10, Math.round(p.h - 14)),
      rotation: 0,
      opacity: 1,
      role: 'logo',
      name: def.name || logoId,
      logoId
    };

    currentState().layers.push(layer);
    selectedLayerId = layer.id;
    render();
    syncImageControls();
    updateLayerToolbar();
  });
}


function getProjectSnapshot(){
  const fields = {};
  [
    'albumNameInput', 'artistNameInput', 'stereoTextInput',
    'lyricsBlockText', 'productionInfoText', 'lblSideInput',
    'lblStereoInput', 'lblArtistInput', 'lblAlbumInput',
    'lblTracksInput', 'lblFooterInput'
  ].forEach(id => {
    const field = document.getElementById(id);
    if(field) fields[id] = field.value;
  });
  const savedState = {};
  PIECES.forEach(piece => {
    const pieceState = state[piece.id];
    savedState[piece.id] = {
      ...pieceState,
      layers: pieceState.layers.map(layer => {
        const { _img, ...persistedLayer } = layer;
        return persistedLayer;
      })
    };
  });
  const selectedArtwork = artworkImages[selectedArtworkIdx];
  const artworkLibrary = artworkImages
    .filter(art => art.dataUrl)
    .map(({ dataUrl, name }) => ({ dataUrl, name }));

  return {
    version: 2,
    state: savedState,
    currentPieceId,
    tracksA,
    tracksB,
    tracklistSettings,
    fields,
    currentTextColor,
    activeColorMode,
    defaultFontSettings,
    artSettings,
    artworkLibrary,
    selectedArtworkDataUrl: selectedArtwork?.dataUrl || null,
    fonts: window.projectFontFiles(),
    customLogoLibrary: customLogoLibrary.map(({ dataUrl, name }) => ({ dataUrl, name })),
    print: { showCutMarks: printShowCutMarks, layout: structuredClone(printLayout) },
    view: {
      showGuides,
      showCenterAlignment,
      showReelWindow,
      showCutLines,
      showGrid,
      snapToGrid,
      gridSpacingMm,
      measurementUnit,
      freePlacement: document.getElementById('freePlacementToggle')?.checked ?? true
    }
  };
}

async function saveProject(){
  try{
    await projectStorage.save(getProjectSnapshot());
    return true;
  }catch(error){
    console.error('Could not save the J-Card project:', error);
    const status = document.getElementById('projectSaveStatus');
    if(status) status.textContent = 'Browser save unavailable — use Save project for a file backup';
    alert('Could not save on this device. Storage may be full or blocked. Your current design is still open. Use Save project to save a file without browser storage, or free device storage and try again.');
    return false;
  }
}

async function restoreSavedProject(saved){
  try{
    if(saved === undefined) saved = await projectStorage.load();
    if(!saved) return false;
  }catch(error){
    console.error('Could not read the saved J-Card project:', error);
    alert('The saved project could not be read. A new design will be opened.');
    return false;
  }

  const savedState = saved && saved.state && typeof saved.state === 'object' ? saved.state : saved;
  if(!savedState || typeof savedState !== 'object'){
    console.error('Saved J-Card project has an invalid format.');
    alert('The saved project is invalid. A new design will be opened.');
    return false;
  }

  // Older designs had the spine text upside down; turn it once.
  if(savedState.jcard && !savedState.jcard.spineTurned){
    savedState.jcard.layers?.forEach?.(layer => { if(layer.role === 'spineText' && layer.rotation === -90) layer.rotation = 90; });
    savedState.jcard.spineTurned = true;
  }

  PIECES.forEach(piece => {
    const pieceData = savedState[piece.id];
    if(pieceData && Array.isArray(pieceData.layers)){
      state[piece.id] = {
        ...state[piece.id],
        ...pieceData,
        layers: pieceData.layers
      };
    }
  });

  if(PIECES.some(piece => savedState[piece.id] && !Array.isArray(savedState[piece.id].layers))){
    console.error('Saved J-Card project contains malformed piece data.');
    alert('The saved project contains invalid design data. A new design will be opened.');
    return false;
  }

  if(PIECES.some(piece => savedState[piece.id] && Array.isArray(savedState[piece.id].layers))){
    if(PIECES.some(piece => !Array.isArray(state[piece.id].layers))){
      console.error('Saved J-Card project is missing a required piece.');
      return false;
    }
  }

  if(saved && saved.version){
    if(PIECES.some(piece => savedState[piece.id] && Array.isArray(savedState[piece.id].layers))){
      if(PIECES.some(piece => !savedState[piece.id] || !Array.isArray(savedState[piece.id].layers))){
        console.error('Saved J-Card project is missing one or more required pieces.');
        alert('The saved project is incomplete. A new design will be opened.');
        return false;
      }
    }
    if(Array.isArray(saved.tracksA)) tracksA = saved.tracksA;
    if(Array.isArray(saved.tracksB)) tracksB = saved.tracksB;
    if(saved.tracklistSettings && typeof saved.tracklistSettings === 'object'){
      Object.assign(tracklistSettings, saved.tracklistSettings);
    }
    if(saved.fields && typeof saved.fields === 'object'){
      Object.entries(saved.fields).forEach(([id, value]) => {
        const field = document.getElementById(id);
        if(field && typeof value === 'string') field.value = value;
      });
    }
    if(typeof saved.currentTextColor === 'string') currentTextColor = saved.currentTextColor;
    if(saved.activeColorMode === 'text' || saved.activeColorMode === 'bg') activeColorMode = saved.activeColorMode;
    if(saved.defaultFontSettings && typeof saved.defaultFontSettings === 'object'){
      Object.assign(defaultFontSettings, saved.defaultFontSettings);
      if(saved.defaultFontSettings.revision !== 2 && defaultFontSettings.font === 'sans') defaultFontSettings.font = 'ubuntu';
      defaultFontSettings.revision = 2;
    }
    if(currentTextColor.toLowerCase() === '#17393a') currentTextColor = '#000000';
    if(defaultFontSettings.color?.toLowerCase() === '#17393a') defaultFontSettings.color = '#000000';
    if(saved.artSettings && typeof saved.artSettings === 'object'){
      Object.assign(artSettings, saved.artSettings);
    }
    if(Array.isArray(saved.artworkLibrary)) restoredArtworkLibrary = saved.artworkLibrary;
    if(Array.isArray(saved.customLogoLibrary)) restoredCustomLogoLibrary = saved.customLogoLibrary;
    if(typeof saved.selectedArtworkDataUrl === 'string') restoredSelectedArtworkDataUrl = saved.selectedArtworkDataUrl;
    setPrintCutMarks(saved.print?.showCutMarks !== false);
    restorePrintLayout(saved.print?.layout);
    if(saved.view && typeof saved.view === 'object'){
      showGuides = saved.view.showGuides !== false;
      showCenterAlignment = saved.view.showCenterAlignment !== false;
      showReelWindow = saved.view.showReelWindow !== false;
      showCutLines = saved.view.showCutLines !== false;
      showGrid = saved.view.showGrid === true;
      snapToGrid = saved.view.snapToGrid === true;
      gridSpacingMm = Math.min(8, Math.max(1, Number(saved.view.gridSpacingMm) || 4));
      measurementUnit = saved.view.measurementUnit === 'mm' ? 'mm' : 'in';
      const placement = document.getElementById('freePlacementToggle');
      if(placement && typeof saved.view.freePlacement === 'boolean') placement.checked = saved.view.freePlacement;
    }
    if(PIECES.some(piece => piece.id === saved.currentPieceId)) currentPieceId = saved.currentPieceId;
  }

  const sampleAlbum = 'Bethlehem Kudumba Unit (BKU)';
  const sampleArtist = 'Vishnu Vijay';
  const albumField = document.getElementById('albumNameInput');
  const artistField = document.getElementById('artistNameInput');
  if(albumField.value === sampleAlbum) albumField.value = 'Album Title';
  if(artistField.value === sampleArtist) artistField.value = 'Artist Name';
  if(document.getElementById('productionInfoText').value ===
    'Music & score: Vishnu Vijay\nLyrics: Vinayak Sasikumar, Suhail Koya'){
    document.getElementById('productionInfoText').value = 'Produced by: Artist Name\nRecorded at: Studio Name';
  }

  const sampleTracksA = [
    ['Maanthrikam', '3:16'], ['Illey Illa', '3:30'],
    ['Varnajaalam', '3:22'], ['Muttayi Vandi', '4:00']
  ];
  const sampleTracksB = [
    ['Kanmaniye', '3:12'], ['Piditharaa', '2:30'],
    ['Cha Cha Chi Chi Choo', '3:45'], ['Rakthasahodaran', '1:00'],
    ['Kochu Thanuppu', '2:36'], ['Indrajaalam', '3:18']
  ];
  const isSampleTracklist = (tracks, samples) =>
    tracks.length === samples.length &&
    tracks.every((track, index) => track.name === samples[index][0] && track.time === samples[index][1]);
  if(isSampleTracklist(tracksA, sampleTracksA)){
    tracksA = sampleTracksA.map((_, index) => ({ name: `Track ${index + 1}`, time: '0:00' }));
  }
  if(isSampleTracklist(tracksB, sampleTracksB)){
    tracksB = sampleTracksB.map((_, index) => ({ name: `Track ${index + 5}`, time: '0:00' }));
  }

  const sampleTextReplacements = new Map([
    ['ORIGINAL MOTION PICTURE SOUNDTRACK', 'MIXTAPE • SIDE A + B'],
    [sampleArtist, 'Artist Name'],
    [sampleAlbum, 'Album Title'],
    ['2026 • BETHLEHEM KUDUMBA UNIT', 'MIXTAPE']
  ]);
  PIECES.forEach(piece => {
    state[piece.id].layers.forEach(layer => {
      if(sampleTextReplacements.has(layer.text)) layer.text = sampleTextReplacements.get(layer.text);
    });
  });
  ['label-a', 'label-b'].forEach(pieceId => {
    const pieceState = state[pieceId];
    pieceState.layers.forEach(layer => {
      if(layer.role !== 'labelSideA' && layer.role !== 'labelSideB') return;
      const wasPreviousDefault =
        (layer.x === 85 && layer.y === 25.5 && layer.align === 'right') ||
        (layer.x === 5 && layer.y === 34 && layer.align === 'left');
      if(wasPreviousDefault){
        layer.x = 80;
        layer.y = 25.5;
        layer.align = 'center';
        layer.size = 3.8;
      }
    });
  });
  return true;
}

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
  initUiColorPreference();
  seedDefaults();
  window.placeDefaultLabels();
  state.jcard.spineTurned = true;
  window.defaultLayerTemplates = Object.fromEntries(PIECES.map(piece => [piece.id, structuredClone(state[piece.id].layers)]));
  document.body.inert = true;
  let restored;
  try { await window.restoreFontLibrary(); restored = await restoreSavedProject(); }
  finally { document.body.inert = false; }
  buildTabs();
  initTabs();
  resizeCanvasForPiece();
  renderTracksUI();
  updateBgSwatchIndicator(currentState().bgColor || '#F4F0E6');
  updateColorUI(currentTextColor);
  clearFontPanel();
  fontColorSwatch.style.backgroundColor = defaultFontSettings.color;
  fontColorPicker.value = defaultFontSettings.color;
  initFontAlignControls();
  initTracklistSettings();
  initLabelControlsUI();
  initLabelShapeControls();
  initCoverArt();
  initStudio();
  updateLayoutControls();
  const heading = document.getElementById('projectHeaderTitle');
  if(heading) heading.textContent = document.getElementById('albumNameInput').value.trim() || 'Untitled J-Card';
  if(restored) document.getElementById('projectSaveStatus').textContent = 'Restored from this browser';
  window.projectHistory?.reset();
  window.refreshDeletedItems?.();
  // Load images on every piece now, so printing does not depend on viewing each one first.
  PIECES.flatMap(piece => state[piece.id].layers).forEach(layer => {
    if(layer.type !== 'image' || layer._img || !layer.src) return;
    layer._img = new Image();
    layer._img.onload = render;
    layer._img.src = layer.src;
  });
  if(activeColorMode === 'bg') setColorMode('bg');
  else setColorMode('text');
  window.startAutosave();
  window.loadProjectFonts();
  window.welcomeFirstVisit();
}
window.onload = init;

// ── Popup Logic ───────────────────────────────────────────────────────────────
const btnLayout = document.getElementById('btnLayout');
const btnColorControls = document.getElementById('btnColorControls');
const layoutPopup = document.getElementById('layoutPopup');
const colorPopup = document.getElementById('colorPopup');

btnLayout.addEventListener('click', () => {
  layoutPopup.classList.toggle('open');
  colorPopup.classList.remove('open');
});

btnColorControls.addEventListener('click', () => {
  colorPopup.classList.toggle('open');
  layoutPopup.classList.remove('open');
  if (colorPopup.classList.contains('open')) {
    const activeColor = activeColorMode === 'text' ? currentTextColor : (currentState().bgColor || '#F4F0E6');
    updateColorUI(activeColor);
    updateBgSwatchIndicator(currentState().bgColor || '#F4F0E6');
  }
});

// Toolbar menus close when attention moves elsewhere.
const toolbarMenus = document.querySelectorAll('details.deleted-items-menu');
document.addEventListener('pointerdown', event => {
  toolbarMenus.forEach(menu => { if(!menu.contains(event.target)) menu.open = false; });
  if(!event.target.closest('.popup-panel, #btnLayout, #btnColorControls')){
    layoutPopup.classList.remove('open');
    colorPopup.classList.remove('open');
  }
});
document.addEventListener('keydown', event => {
  if(event.key !== 'Escape') return;
  toolbarMenus.forEach(menu => { menu.open = false; });
  layoutPopup.classList.remove('open');
  colorPopup.classList.remove('open');
});

document.getElementById('btnTheme').addEventListener('click', () => document.getElementById('themeDialog').showModal());
document.querySelector('.overflow-menu').addEventListener('click', event => {
  if(event.target.closest('button')) event.currentTarget.open = false;
});

document.getElementById('closeLayoutBtn').addEventListener('click', () => layoutPopup.classList.remove('open'));
const closeColorBodyBtn = document.getElementById('closeColorBodyBtn');
if (closeColorBodyBtn) {
  closeColorBodyBtn.addEventListener('click', () => colorPopup.classList.remove('open'));
}

// ── Color Controls ────────────────────────────────────────────────────────────
const btnColorize = document.getElementById('btnColorize');
const btnBackground = document.getElementById('btnBackground');
const btnResetColor = document.getElementById('btnResetColor');
const cpHeaderTitle = document.getElementById('cpHeaderTitle');
const bgSwatchIndicator = document.getElementById('bgSwatchIndicator');
const activeColorPreview = document.getElementById('activeColorPreview');
const hexColorInput = document.getElementById('hexColorInput');
const nativeColorPicker = document.getElementById('nativeColorPicker');
const btnEyeDropper = document.getElementById('btnEyeDropper');

function applyUiColor(accentColor, textColor){
  const root = document.documentElement.style;
  if(!accentColor){
    for(const name of ['--user-primary', '--user-on-primary', '--user-text']) root.removeProperty(name);
    return;
  }
  const [r, g, b] = accentColor.slice(1).match(/.{2}/g).map(value => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  root.setProperty('--user-primary', accentColor);
  root.setProperty('--user-on-primary', 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#17181a' : '#ffffff');
  root.setProperty('--user-text', textColor);
}

function initUiColorPreference(){
  const picker = document.getElementById('uiColorPicker');
  const textPicker = document.getElementById('uiTextColorPicker');
  const status = document.getElementById('uiColorStatus');
  const defaults = { accentColor: picker.value, textColor: textPicker.value };
  const valid = color => /^#[0-9a-f]{6}$/i.test(color || '');
  const markPreset = () => document.querySelectorAll('[data-tape-accent]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.tapeAccent === picker.value));
  });
  const apply = () => {
    const isDefault = picker.value === defaults.accentColor && textPicker.value === defaults.textColor;
    applyUiColor(isDefault ? null : picker.value, textPicker.value);
    markPreset();
    try{
      localStorage.removeItem(UI_COLOR_STORAGE_KEY);
      if(isDefault) localStorage.removeItem(UI_THEME_STORAGE_KEY);
      else localStorage.setItem(UI_THEME_STORAGE_KEY, JSON.stringify({ accentColor: picker.value, textColor: textPicker.value }));
      status.textContent = '';
    }catch(error){
      console.error('Could not save the interface theme:', error);
      status.textContent = 'Applied, but this browser could not save it.';
    }
  };
  try{
    const theme = JSON.parse(localStorage.getItem(UI_THEME_STORAGE_KEY) || 'null');
    const accent = theme?.accentColor || localStorage.getItem(UI_COLOR_STORAGE_KEY);
    if(valid(accent)) picker.value = accent;
    // The old standard text color follows the new one.
    if(valid(theme?.textColor) && theme.textColor !== '#1c1846') textPicker.value = theme.textColor;
    if(valid(accent)) applyUiColor(picker.value, textPicker.value);
  }catch(error){
    console.error('Could not restore the saved interface theme:', error);
  }
  markPreset();
  picker.addEventListener('input', apply);
  textPicker.addEventListener('input', apply);
  document.querySelectorAll('[data-tape-accent]').forEach(button => button.addEventListener('click', () => {
    picker.value = button.dataset.tapeAccent;
    apply();
  }));
  document.getElementById('btnResetUiColor').addEventListener('click', () => {
    picker.value = defaults.accentColor;
    textPicker.value = defaults.textColor;
    apply();
  });
}

function updateBgSwatchIndicator(hex) {
  if (bgSwatchIndicator && hex) bgSwatchIndicator.style.backgroundColor = hex;
}

function updateColorUI(hex) {
  if (!hex) return;
  if (hexColorInput) hexColorInput.value = hex.toLowerCase();
  if (activeColorPreview) activeColorPreview.style.backgroundColor = hex;
  if (nativeColorPicker && /^#[0-9a-fA-F]{6}$/.test(hex)) nativeColorPicker.value = hex;
}

function colorToHex(c) {
  if (!c) return '#000000';
  if (c.startsWith('#')) return c;
  if (c.startsWith('rgb')) {
    const rgb = c.match(/\d+/g);
    if (rgb && rgb.length >= 3) return '#' + rgb.slice(0,3).map(x=>parseInt(x).toString(16).padStart(2,'0')).join('');
  }
  return c;
}

function setColorMode(mode) {
  activeColorMode = mode;
  if (mode === 'text') {
    btnColorize.classList.add('active'); btnBackground.classList.remove('active'); btnResetColor.classList.remove('active');
    if (cpHeaderTitle) cpHeaderTitle.textContent = 'All text on this design';
    updateColorUI(currentTextColor);
  } else if (mode === 'bg') {
    btnBackground.classList.add('active'); btnColorize.classList.remove('active'); btnResetColor.classList.remove('active');
    if (cpHeaderTitle) cpHeaderTitle.textContent = 'This side of the design';
    updateColorUI(currentState().bgColor || '#F4F0E6');
  }
}

if (btnColorize) btnColorize.addEventListener('click', () => setColorMode('text'));
if (btnBackground) btnBackground.addEventListener('click', () => setColorMode('bg'));

function resetColorsToDefault() {
  PIECES.forEach(p => { state[p.id].bgColor = p.bg || '#F4F0E6'; });
  updateBgSwatchIndicator(currentState().bgColor || '#E9E3D5');
  currentTextColor = '#000000';
  PIECES.forEach(p => state[p.id].layers.forEach(l => {
    const original = window.defaultLayerTemplates[p.id].find(item => item.role && item.role === l.role);
    if(l.type === 'text' || l.type === 'wraptext') l.color = original?.color || currentTextColor;
    else if(original?.fill){ l.fill = original.fill; delete l.stroke; }
  }));
  syncTracksToCanvas();
  updateColorUI(activeColorMode==='text' ? currentTextColor : (currentState().bgColor||'#F4F0E6'));
  render();
}

if (btnResetColor) btnResetColor.addEventListener('click', () => resetColorsToDefault());

const DARK_MODE_STORAGE_KEY = 'jcard_dark_mode';
const darkModeButton = document.getElementById('btnToggleDarkMode');
function setDarkMode(enabled, persist = true){
  document.body.classList.toggle('dark-mode', enabled);
  if(darkModeButton){
    darkModeButton.setAttribute('aria-pressed', String(enabled));
    darkModeButton.textContent = enabled ? 'Light mode' : 'Dark mode';
  }
  if(persist){
    try{
      localStorage.setItem(DARK_MODE_STORAGE_KEY, String(enabled));
    }catch(error){
      console.error('Could not save the display mode:', error);
    }
  }
}
try{
  setDarkMode(localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'true', false);
}catch(error){
  console.error('Could not read the display mode:', error);
}
darkModeButton?.addEventListener('click', () => {
  setDarkMode(!document.body.classList.contains('dark-mode'));
});

function applySelectedColor(hex) {
  if (!hex) return;
  updateColorUI(hex);
  if (activeColorMode === 'text') {
    currentTextColor = hex;
    PIECES.forEach(p => { state[p.id].layers.forEach(l => { if(l.type==='text' || l.type==='wraptext') l.color=hex; }); });
    syncTracksToCanvas(); render();
  } else if (activeColorMode === 'bg') {
    currentState().bgColor = hex;
    if (currentPieceId==='jcard') state['jcard-back'].bgColor=hex;
    else if (currentPieceId==='jcard-back') state['jcard'].bgColor=hex;
    updateBgSwatchIndicator(hex); render();
  }
}

document.querySelectorAll('.swatch').forEach(sw => {
  sw.addEventListener('click', () => {
    const hex = colorToHex(sw.dataset.color || sw.style.backgroundColor);
    applySelectedColor(hex);
  });
});

if (nativeColorPicker) nativeColorPicker.addEventListener('input', (e) => applySelectedColor(e.target.value));
if (activeColorPreview && nativeColorPicker) activeColorPreview.addEventListener('click', () => nativeColorPicker.click());

if (hexColorInput) {
  hexColorInput.addEventListener('input', (e) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#') && (val.length===3||val.length===6)) val = '#'+val;
    if (/^#[0-9a-fA-F]{6}$/.test(val)) applySelectedColor(val);
  });
  hexColorInput.addEventListener('blur', () => updateColorUI(activeColorMode==='text' ? currentTextColor : (currentState().bgColor||'#F4F0E6')));
}

if (btnEyeDropper) {
  if (!window.EyeDropper) { btnEyeDropper.style.display = 'none'; }
  else {
    btnEyeDropper.addEventListener('click', async () => {
      try {
        const result = await new EyeDropper().open();
        if(result?.sRGBHex) applySelectedColor(result.sRGBHex);
      } catch(error) {
        if(error.name !== 'AbortError') console.error('Could not pick a screen color:', error);
      }
    });
  }
}

// ── Layout / guide toggles ────────────────────────────────────────────────────
const btnToggleFold = document.getElementById('btnToggleFold');
const btnToggleCut = document.getElementById('btnToggleCut');
const btnToggleGrid = document.getElementById('btnToggleGrid');
const btnCenterAlignment = document.getElementById('btnCenterAlignment');
const gridSpacingInput = document.getElementById('gridSpacingInput');

function updateLayoutControls(){
  if(gridSpacingInput) gridSpacingInput.value = gridSpacingMm;
  const gridSpacingLabel = document.getElementById('gridSpacingLabel');
  if(gridSpacingLabel) gridSpacingLabel.textContent = `${gridSpacingMm} mm`;
  btnToggleFold.classList.toggle('active', showGuides);
  btnToggleCut.classList.toggle('active', showCutLines);
  if(btnToggleGrid) btnToggleGrid.classList.toggle('active', showGrid);
  if(btnCenterAlignment){
    btnCenterAlignment.classList.toggle('active', showCenterAlignment);
    btnCenterAlignment.setAttribute('aria-pressed', String(showCenterAlignment));
  }
  const btnSnapToGrid = document.getElementById('btnSnapToGrid');
  if(btnSnapToGrid){
    btnSnapToGrid.classList.toggle('active', snapToGrid);
    btnSnapToGrid.setAttribute('aria-pressed', String(snapToGrid));
  }
  document.querySelectorAll('.tg-btn[data-unit]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.unit === measurementUnit);
  });
  document.querySelectorAll('.lo-btn[data-piece]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.piece === currentPieceId);
  });
  const piece = currentPiece();
  const dimensions = document.getElementById('pieceDimensions');
  if(dimensions){
    const width = measurementUnit === 'mm' ? piece.w : piece.w / 25.4;
    const height = measurementUnit === 'mm' ? piece.h : piece.h / 25.4;
    dimensions.textContent = `${width.toFixed(1)} × ${height.toFixed(1)} ${measurementUnit}`;
  }
}

btnToggleFold.addEventListener('click', () => {
  showGuides = !showGuides;
  updateLayoutControls();
  render();
});
btnToggleCut.addEventListener('click', () => {
  showCutLines = !showCutLines;
  updateLayoutControls();
  render();
});
if(btnToggleGrid) btnToggleGrid.addEventListener('click', () => {
  showGrid = !showGrid;
  updateLayoutControls();
  render();
});
if(btnCenterAlignment) btnCenterAlignment.addEventListener('click', () => {
  showCenterAlignment = !showCenterAlignment;
  updateLayoutControls();
  render();
});
document.getElementById('btnSnapToGrid').addEventListener('click', () => {
  snapToGrid = !snapToGrid;
  updateLayoutControls();
});
if(gridSpacingInput) gridSpacingInput.addEventListener('input', () => {
  gridSpacingMm = Number(gridSpacingInput.value);
  updateLayoutControls();
  render();
});
document.getElementById('btnGridSpacingDown').addEventListener('click', () => {
  gridSpacingMm = Math.max(1, gridSpacingMm - 1);
  updateLayoutControls();
  render();
});
document.getElementById('btnGridSpacingUp').addEventListener('click', () => {
  gridSpacingMm = Math.min(8, gridSpacingMm + 1);
  updateLayoutControls();
  render();
});
document.querySelectorAll('.tg-btn[data-unit]').forEach(btn => {
  btn.addEventListener('click', () => {
    measurementUnit = btn.dataset.unit;
    updateLayoutControls();
  });
});
document.querySelectorAll('.lo-btn[data-piece]').forEach(btn => {
  btn.addEventListener('click', () => switchPiece(btn.dataset.piece));
});

// ── Action Bar ────────────────────────────────────────────────────────────────
document.getElementById('btnResetDesign').addEventListener('click', async () => {
  if(!confirm('Start a new design? The one you have open will be cleared. Designs on your shelf and your fonts are kept.')) return;
  window.stopAutosave();
  try{
    await projectStorage.clear();
    location.reload();
  }catch(error){
    console.error('Could not reset the saved J-Card project:', error);
    alert('The saved project could not be removed from browser storage.');
  }
});

// ── Wide Buttons ──────────────────────────────────────────────────────────────
document.getElementById('btnLyricSearch').addEventListener('click', () => {
  const names = [...tracksA, ...tracksB].map(track => track.name.trim()).filter(Boolean);
  if(!names.length){ notify('Add some songs first, then search for lyrics.'); return; }
  navigator.clipboard?.writeText(names.join('\n')).catch(error => console.error('Could not copy the track list:', error));
  // Every title at once matches nothing, so search the artist and paste individual titles.
  const query = document.getElementById('artistNameInput').value.trim() || names[0];
  window.open(`https://genius.com/search?q=${encodeURIComponent(query)}`, '_blank');
});

document.getElementById('btnDiscogs').addEventListener('click', () => {
  const album = document.getElementById('albumNameInput').value;
  const artist = document.getElementById('artistNameInput').value;
  const query = encodeURIComponent(`${artist} ${album}`.trim());
  if(query) window.open(`https://www.discogs.com/search/?q=${query}&type=release`, '_blank');
  else notify('Enter an artist or album name first.');
});

// ── applyCase (used by export.js) ─────────────────────────────────────────────
window.applyCase = function(str, c){
  if(c==='upper') return str.toUpperCase();
  if(c==='lower') return str.toLowerCase();
  return str;
};

// ── Panel Resizer ─────────────────────────────────────────────────────────────
(function() {
  const resizer = document.getElementById('panelResizer');
  const editor = document.getElementById('editorSection');
  if (!resizer || !editor) return;

  let isResizing = false;
  let startX = 0;
  let startWidth = 0;

  resizer.addEventListener('pointerdown', (e) => {
    isResizing = true;
    startX = e.clientX;
    startWidth = editor.getBoundingClientRect().width;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    resizer.setPointerCapture(e.pointerId);
  });

  resizer.addEventListener('pointermove', (e) => {
    if (!isResizing) return;
    const dx = startX - e.clientX; // drag left = wider panel
    const newWidth = Math.min(900, Math.max(280, startWidth + dx));
    editor.style.width = newWidth + 'px';
  });

  resizer.addEventListener('pointerup', () => {
    isResizing = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  });

  // Double-click to reset to default
  resizer.addEventListener('dblclick', () => {
    editor.style.width = '';
  });

})();

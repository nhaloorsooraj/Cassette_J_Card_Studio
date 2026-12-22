// export.js

const PRINT_DPI = 300;
const MM_TO_IN = 1/25.4;

// ── Render a single piece to an off-screen canvas ────────────────────────────
function renderPieceToCanvas(pieceId, dpi, { cutMarks = false } = {}){
  const p = PIECES.find(x=>x.id===pieceId);
  const s = state[pieceId];
  const scale = dpi * MM_TO_IN;
  const off = document.createElement('canvas');
  off.width  = Math.round(p.w * scale);
  off.height = Math.round(p.h * scale);
  const octx = off.getContext('2d');
  octx.save();
  if(p.shape === 'label') clipLabelArtwork(octx, p, scale, s.labelShape);
  octx.fillStyle = s.bgColor || '#F4F0E6';

  if(p.shape==='label'){
    traceCassetteLabelShape(octx, 0, 0, off.width, off.height, scale, s.labelShape);
    octx.fill();
  } else {
    octx.fillRect(0, 0, off.width, off.height);
  }

  s.layers.forEach(layer => drawLayerScaled(octx, layer, scale));
  octx.restore();
  if(cutMarks) drawPrintCutMarks(octx, p, scale, s.labelShape);
  return off;
}

function drawPrintCutMarks(context, piece, scale, shape){
  context.save();
  context.strokeStyle = '#828282';
  context.lineWidth = 0.25 * scale;
  context.setLineDash([1 * scale, 0.7 * scale]);
  const inset = context.lineWidth / 2;
  if(piece.shape === 'label'){
    traceCassetteLabelShape(context, inset, inset, piece.w * scale - inset * 2,
      piece.h * scale - inset * 2, scale, shape);
    context.stroke();
    for(const hole of piece.reelHoles || []){
      context.beginPath();
      context.arc(hole.x * scale, hole.y * scale, hole.r * scale, 0, Math.PI * 2);
      context.stroke();
    }
  } else context.strokeRect(inset, inset, piece.w * scale - inset * 2, piece.h * scale - inset * 2);
  context.restore();
}

// ── Draw one layer into an off-screen canvas at any DPI ──────────────────────
// Uses the editor's renderer so print output always matches the canvas.
function drawLayerScaled(octx, layer, scale){
  octx.save();
  if(layer.type === 'barcode'){
    // Bars are snapped to device pixels, so they are drawn at the target resolution.
    octx.translate(layer.x*scale, layer.y*scale);
    octx.rotate((layer.rotation||0) * Math.PI/180);
    octx.globalAlpha = layer.opacity !== undefined ? layer.opacity : 1;
    window.drawBarcodeExport(octx, layer, scale);
  } else {
    octx.scale(scale/MM_PX, scale/MM_PX);
    drawLayer(layer, octx);
  }
  octx.restore();
}

// ── Build the folded single-sheet canvas ─────────────────────────────────────
//
//  Unfolded J-card physical layout (left to right when looking at BACK of sheet):
//    [ FLAP 26.5mm ][ SPINE 12.5mm ][ FRONT COVER 65mm ][ BACK / TRACKLIST 65mm ]
//    <──────────────────────── 169mm total ────────────────────────────────────>
//
//  jcard       holds: Flap(0..26.5) + Spine(26.5..39) + Front(39..104)
//  jcard-back  holds: Flap(0..26.5) + Spine(26.5..39) + Back(39..104)
//
//  Single-sheet: blit jcard at dstX=0, then blit jcard-back[39..104] at dstX=104
//
function renderFoldedJcardCanvas(dpi, { cutMarks = false } = {}){
  const scale  = dpi * MM_TO_IN;
  const totalW = JCARD_FLAP_W + JCARD_SPINE_W + JCARD_FRONT_W + JCARD_FRONT_W; // 169mm
  const totalH = JCARD_H;

  const out  = document.createElement('canvas');
  out.width  = Math.round(totalW * scale);
  out.height = Math.round(totalH * scale);
  const octx = out.getContext('2d');

  // Draw front (left three panels)
  const frontCanvas = renderPieceToCanvas('jcard', dpi);
  octx.drawImage(frontCanvas, 0, 0);

  // Draw only the back panel (x=39..104mm) of jcard-back at dstX=104mm
  const backCanvas = renderPieceToCanvas('jcard-back', dpi);
  const srcX = Math.round((JCARD_FLAP_W + JCARD_SPINE_W) * scale);
  const srcW = Math.round(JCARD_FRONT_W * scale);
  const dstX = Math.round((JCARD_FLAP_W + JCARD_SPINE_W + JCARD_FRONT_W) * scale);

  octx.drawImage(backCanvas,
    srcX, 0, srcW, out.height,
    dstX, 0, srcW, out.height
  );

  if(cutMarks) drawPrintCutMarks(octx, { w: totalW, h: totalH }, scale);
  return out;
}

// ── jsPDF loader ─────────────────────────────────────────────────────────────
let __jspdfLoadPromise = null;
function ensureJsPDF(){
  if(window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
  if(__jspdfLoadPromise) return __jspdfLoadPromise;
  __jspdfLoadPromise = new Promise((resolve, reject)=>{
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    s.onload  = ()=>resolve();
    s.onerror = ()=>reject(new Error('Could not load PDF library'));
    document.head.appendChild(s);
  });
  return __jspdfLoadPromise;
}

const PRINT_PAGE_WIDTH_MM = 297;
const PRINT_PAGE_HEIGHT_MM = 210;
const PRINT_LABEL_WIDTH_MM = 89;
const PRINT_LABEL_HEIGHT_MM = 45;
const PRINT_LABEL_GAP_MM = 6;
let printLayout = getAutoPackedPrintLayout();
let printPreviewOpener = null;
let manualPrintPlacementEnabled = false;
let printShowCutMarks = true;
let selectedPrintItem = 'card';
let printSources = null, printSourceStamp = 0;

// ── Copies on the page ───────────────────────────────────────────────────────
// Copies live beside the originals in printLayout as 'labelA-2', 'card-2' and so on. `turn` marks a quarter turn.
const PRINT_ITEMS = { card: ['printPageCard', 'Folded J-card'], labelA: ['printPageLabelA', 'Label A'], labelB: ['printPageLabelB', 'Label B'] };
const PRINT_COPY_KEY = /^(card|labelA|labelB)-([1-9]\d{0,3})$/;
const MAX_PRINT_ITEMS = 40;
const printItemOf = key => key.split('-')[0];
const isPrintCopy = key => key.includes('-');
const printItemName = key => isPrintCopy(key) ? `${PRINT_ITEMS[printItemOf(key)][1]}, copy ${key.split('-')[1] - 1}` : PRINT_ITEMS[key][1];
const orderedPrintKeys = () => Object.keys(printLayout).sort((a, b) => isPrintCopy(a) - isPrintCopy(b));
const printItemsTouch = (a, b, gap = 0) => a.x < b.x + b.w + gap - .001 && b.x < a.x + a.w + gap - .001 && a.y < b.y + b.h + gap - .001 && b.y < a.y + a.h + gap - .001;

function turnedCanvas(source){
  const canvas = document.createElement('canvas');
  canvas.width = source.height; canvas.height = source.width;
  const context = canvas.getContext('2d');
  context.translate(canvas.width, 0);
  context.rotate(Math.PI / 2);
  context.drawImage(source, 0, 0);
  return canvas;
}
const turnRect = rect => { const { turn, ...rest } = rect; return { ...rest, w: rect.h, h: rect.w, ...(turn ? {} : { turn: true }) }; };

// The highest, then leftmost, free place that touches an edge of something already there.
function findPrintSpot(rect, taken, margin, gap){
  for(const shape of [rect, turnRect(rect)]){
    const xs = [margin, PRINT_PAGE_WIDTH_MM - margin - shape.w, ...taken.flatMap(item => [item.x + item.w + gap, item.x - gap - shape.w])].sort((a, b) => a - b);
    const ys = [margin, PRINT_PAGE_HEIGHT_MM - margin - shape.h, ...taken.flatMap(item => [item.y + item.h + gap, item.y - gap - shape.h, item.y])].sort((a, b) => a - b);
    for(const y of ys) for(const x of xs){
      if(x < margin - .001 || y < margin - .001 || x + shape.w > PRINT_PAGE_WIDTH_MM - margin + .001 || y + shape.h > PRINT_PAGE_HEIGHT_MM - margin + .001) continue;
      const placed = { ...shape, x, y };
      if(!taken.some(item => printItemsTouch(placed, item, gap))) return placed;
    }
  }
  return null;
}
const PRINT_SPACING = [[5, 4], [3, 1]]; // page margin and gap in mm, roomy first

// Places the named items around what is already there, largest first. Returns null when they do not fit.
function placePrintItems(items, keys, start){
  const order = [...keys].sort((a, b) => items[b].w * items[b].h - items[a].w * items[a].h);
  for(const [margin, gap] of PRINT_SPACING){
    const placed = { ...start };
    if(order.every(key => (placed[key] = findPrintSpot(items[key], Object.values(placed), margin, gap)))) return placed;
  }
  return null;
}
// Every piece and copy at its true size, arranged as one centered group.
function packPrintLayout(){
  const standard = getAutoPackedPrintLayout(), keys = Object.keys(printLayout);
  if(!keys.some(isPrintCopy)) return standard;
  const items = Object.fromEntries(keys.map(key => [key, { ...standard[printItemOf(key)] }]));
  // Keep the familiar arrangement when the copies fit around it.
  const around = placePrintItems(items, keys.filter(isPrintCopy), standard);
  if(around) return around;
  const packed = placePrintItems(items, keys, {});
  if(!packed) return null;
  const rects = Object.values(packed);
  const spare = (axis, size, page) => (page - Math.max(...rects.map(rect => rect[axis] + rect[size])) - Math.min(...rects.map(rect => rect[axis]))) / 2;
  const dx = spare('x', 'w', PRINT_PAGE_WIDTH_MM), dy = spare('y', 'h', PRINT_PAGE_HEIGHT_MM);
  rects.forEach(rect => { rect.x += dx; rect.y += dy; });
  return Object.fromEntries(keys.map(key => [key, packed[key]]));
}

// Adds one copy of each named item. Uses the blank space first, then rearranges the page. Returns false when nothing fits.
function addPrintCopies(sources){
  if(Object.keys(printLayout).length + sources.length > MAX_PRINT_ITEMS) return false;
  const added = { ...printLayout }, keys = [];
  for(const source of sources){
    const base = printItemOf(source);
    let number = 2;
    while(added[`${base}-${number}`]) number++;
    keys.push(`${base}-${number}`);
    added[keys.at(-1)] = { ...printLayout[source] };
  }
  let next = placePrintItems(added, keys, printLayout), moved = false;
  if(!next){
    moved = true;
    next = placePrintItems(added, Object.keys(added), {});
  }
  if(!next) return false;
  pushHistory();
  printLayout = Object.fromEntries(Object.keys(added).map(key => [key, next[key]]));
  selectedPrintItem = keys[0];
  updatePrintPreviewItems();
  window.projectHistory?.scheduleUpdate();
  return moved ? 'moved' : 'added';
}
function removePrintCopy(key){
  if(!isPrintCopy(key) || !printLayout[key]) return;
  pushHistory();
  delete printLayout[key];
  selectedPrintItem = printItemOf(key);
  updatePrintPreviewItems();
  window.projectHistory?.scheduleUpdate();
}
const printItemElement = key => isPrintCopy(key) ? document.querySelector(`#printPage [data-layout-key="${key}"]`) : document.getElementById(PRINT_ITEMS[key][0]);

// Keeps one canvas per item on the page and redraws it only when its artwork or turn changes.
function syncPrintItems(){
  if(!printLayout[selectedPrintItem]) selectedPrintItem = 'card';
  const page = document.getElementById('printPage'), keys = orderedPrintKeys();
  page.querySelectorAll('.print-page-copy').forEach(element => { if(!printLayout[element.dataset.layoutKey]) element.remove(); });
  for(const key of keys){
    let element = printItemElement(key);
    if(!element){
      element = document.createElement('canvas');
      element.className = 'print-page-item print-page-copy';
      element.dataset.layoutKey = key;
      element.setAttribute('aria-label', printItemName(key));
      element.addEventListener('pointerdown', beginPrintItemDrag);
      page.insertBefore(element, document.getElementById('printDimensions'));
    }
    const drawn = `${printSourceStamp}:${!!printLayout[key].turn}`;
    if(!printSources || element.dataset.drawn === drawn) continue;
    const source = printLayout[key].turn ? turnedCanvas(printSources[printItemOf(key)]) : printSources[printItemOf(key)];
    element.width = source.width; element.height = source.height;
    element.getContext('2d').drawImage(source, 0, 0);
    element.dataset.drawn = drawn;
  }
  const picker = document.getElementById('printSelectedItem');
  if([...picker.options].map(option => option.value).join() !== keys.join()) picker.replaceChildren(...keys.map(key => new Option(printItemName(key), key)));
  document.getElementById('printRemoveCopy').disabled = !isPrintCopy(selectedPrintItem);
}

function restorePrintLayout(saved){
  printLayout = getAutoPackedPrintLayout();
  const copies = Object.keys(saved || {}).filter(key => PRINT_COPY_KEY.test(key)).slice(0, MAX_PRINT_ITEMS - 3);
  for(const key of [...Object.keys(printLayout), ...copies]){
    const rect = saved?.[key];
    if(rect && ['x','y','w','h'].every(field => Number.isFinite(rect[field])) &&
      rect.w >= 5 && rect.h >= 5 && rect.w <= PRINT_PAGE_WIDTH_MM && rect.h <= PRINT_PAGE_HEIGHT_MM){
      printLayout[key] = {w:rect.w, h:rect.h, ...(rect.turn === true ? {turn:true} : {}),
        x:Math.max(0, Math.min(rect.x, PRINT_PAGE_WIDTH_MM-rect.w)),
        y:Math.max(0, Math.min(rect.y, PRINT_PAGE_HEIGHT_MM-rect.h))};
    }
  }
  updatePrintPreviewItems();
}

function resizePrintItem(width, height){
  if(!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
  const rect = printLayout[selectedPrintItem];
  if(document.getElementById('printLockRatio').checked){
    const scale = Math.min(PRINT_PAGE_WIDTH_MM / width, PRINT_PAGE_HEIGHT_MM / height,
      Math.max(1, 5 / width, 5 / height));
    width *= scale; height *= scale;
  }
  rect.w = Math.max(5, Math.min(PRINT_PAGE_WIDTH_MM, width));
  rect.h = Math.max(5, Math.min(PRINT_PAGE_HEIGHT_MM, height));
  rect.x = Math.max(0, Math.min(rect.x, PRINT_PAGE_WIDTH_MM - rect.w));
  rect.y = Math.max(0, Math.min(rect.y, PRINT_PAGE_HEIGHT_MM - rect.h));
  updatePrintPreviewItems();
}

function getAutoPackedPrintLayout(){
  const cardWidth = JCARD_FLAP_W + JCARD_SPINE_W + JCARD_FRONT_W * 2;
  const groupWidth = PRINT_LABEL_WIDTH_MM * 2 + PRINT_LABEL_GAP_MM;
  const cardHeight = JCARD_H;
  const labelsHeight = PRINT_LABEL_HEIGHT_MM;
  const verticalGap = 8;
  const groupHeight = cardHeight + verticalGap + labelsHeight;
  const top = (PRINT_PAGE_HEIGHT_MM - groupHeight) / 2;
  return {
    card: { x: (PRINT_PAGE_WIDTH_MM - cardWidth) / 2, y: top, w: cardWidth, h: cardHeight },
    labelA: { x: (PRINT_PAGE_WIDTH_MM - groupWidth) / 2, y: top + cardHeight + verticalGap, w: PRINT_LABEL_WIDTH_MM, h: PRINT_LABEL_HEIGHT_MM },
    labelB: { x: (PRINT_PAGE_WIDTH_MM - groupWidth) / 2 + PRINT_LABEL_WIDTH_MM + PRINT_LABEL_GAP_MM, y: top + cardHeight + verticalGap, w: PRINT_LABEL_WIDTH_MM, h: PRINT_LABEL_HEIGHT_MM }
  };
}

function updatePrintPreviewItems(){
  const page = document.getElementById('printPage');
  if(!page) return;
  const pageWidthPx = page.getBoundingClientRect().width;
  const pxPerMm = pageWidthPx / PRINT_PAGE_WIDTH_MM;
  syncPrintItems();
  Object.entries(printLayout).forEach(([key, rect]) => {
    const element = printItemElement(key);
    if(!element) return;
    element.style.left = `${rect.x * pxPerMm}px`;
    element.style.top = `${rect.y * pxPerMm}px`;
    element.style.width = `${rect.w * pxPerMm}px`;
    element.style.height = `${rect.h * pxPerMm}px`;
  });
  const rect = printLayout[selectedPrintItem];
  const overlay = document.getElementById('printDimensions');
  overlay.hidden = !manualPrintPlacementEnabled;
  Object.assign(overlay.style, {left:`${rect.x*pxPerMm}px`, top:`${rect.y*pxPerMm}px`,
    width:`${rect.w*pxPerMm}px`, height:`${rect.h*pxPerMm}px`});
  document.getElementById('printDimensionWidth').textContent = `${rect.w.toFixed(1)} mm`;
  document.getElementById('printDimensionHeight').textContent = `${rect.h.toFixed(1)} mm`;
  document.getElementById('printSelectedItem').value = selectedPrintItem;
  document.getElementById('printItemWidth').value = +rect.w.toFixed(2);
  document.getElementById('printItemHeight').value = +rect.h.toFixed(2);
}

function preparePrintPreview(){
  if(!document.getElementById('printPage')) return false;
  const previewDpi = 120;
  printSources = {
    card: renderFoldedJcardCanvas(previewDpi, { cutMarks: printShowCutMarks }),
    labelA: renderPieceToCanvas('label-a', previewDpi, { cutMarks: printShowCutMarks }),
    labelB: renderPieceToCanvas('label-b', previewDpi, { cutMarks: printShowCutMarks })
  };
  printSourceStamp++;
  updatePrintPreviewItems();
  return true;
}

function setPrintCutMarks(enabled){
  printShowCutMarks = !!enabled;
  document.getElementById('printShowCutMarks').checked = printShowCutMarks;
  if(document.getElementById('printPreviewModal').classList.contains('open')) preparePrintPreview();
}
document.getElementById('printShowCutMarks').addEventListener('change', event => setPrintCutMarks(event.target.checked));

function setManualPrintPlacement(enabled){
  manualPrintPlacementEnabled = enabled;
  const page = document.getElementById('printPage');
  const warning = document.getElementById('printManualWarning');
  const status = document.getElementById('printPreviewStatus');
  page?.classList.toggle('manual-placement', enabled);
  document.getElementById('printSizeControls').hidden = !enabled;
  updatePrintPreviewItems();
  if(warning) warning.hidden = !enabled;
  if(status) status.textContent = enabled
    ? 'Drag artwork to move it. Add copies to fill blank space on the page.'
    : 'Enable Manual placement to drag artwork.';
}

function openPrintPreview(){
  const modal = document.getElementById('printPreviewModal');
  const manualToggle = document.getElementById('printManualPlacement');
  if(!modal || !preparePrintPreview()) return;
  printPreviewOpener = document.activeElement;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  manualToggle.checked = manualPrintPlacementEnabled;
  setManualPrintPlacement(manualPrintPlacementEnabled);
  requestAnimationFrame(updatePrintPreviewItems);
  document.getElementById('printPreviewExport')?.focus();
}

function closePrintPreview(){
  const modal = document.getElementById('printPreviewModal');
  if(!modal?.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  if(printPreviewOpener instanceof HTMLElement && printPreviewOpener.isConnected) printPreviewOpener.focus();
  printPreviewOpener = null;
}

function beginPrintItemDrag(event){
  if(event.button !== 0 || !manualPrintPlacementEnabled) return;
  pushHistory();
  const item = event.currentTarget;
  const layoutKey = item.dataset.layoutKey;
  selectedPrintItem = layoutKey;
  updatePrintPreviewItems();
  const startLayout = printLayout[layoutKey];
  const page = document.getElementById('printPage');
  const bounds = page.getBoundingClientRect();
  const pxPerMm = bounds.width / PRINT_PAGE_WIDTH_MM;
  const startX = event.clientX;
  const startY = event.clientY;
  const originalX = startLayout.x;
  const originalY = startLayout.y;
  item.setPointerCapture(event.pointerId);
  event.preventDefault();

  const move = moveEvent => {
    const next = printLayout[layoutKey];
    next.x = Math.min(Math.max(0, originalX + (moveEvent.clientX - startX) / pxPerMm), PRINT_PAGE_WIDTH_MM - next.w);
    const minY = 0;
    next.y = Math.min(Math.max(minY, originalY + (moveEvent.clientY - startY) / pxPerMm), PRINT_PAGE_HEIGHT_MM - next.h);
    updatePrintPreviewItems();
    const status = document.getElementById('printPreviewStatus');
    if(status) status.textContent = `${item.getAttribute('aria-label')} at ${next.x.toFixed(1)} mm, ${next.y.toFixed(1)} mm.`;
  };
  const end = () => {
    window.projectHistory?.scheduleUpdate();
    item.removeEventListener('pointermove', move);
    item.removeEventListener('pointerup', end);
    item.removeEventListener('pointercancel', end);
  };
  item.addEventListener('pointermove', move);
  item.addEventListener('pointerup', end);
  item.addEventListener('pointercancel', end);
}

document.getElementById('printPageCard')?.addEventListener('pointerdown', beginPrintItemDrag);
document.getElementById('printPageLabelA')?.addEventListener('pointerdown', beginPrintItemDrag);
document.getElementById('printPageLabelB')?.addEventListener('pointerdown', beginPrintItemDrag);
document.getElementById('printPageCard')?.setAttribute('data-layout-key', 'card');
document.getElementById('printPageLabelA')?.setAttribute('data-layout-key', 'labelA');
document.getElementById('printPageLabelB')?.setAttribute('data-layout-key', 'labelB');
document.getElementById('printManualPlacement')?.addEventListener('change', event => setManualPrintPlacement(event.target.checked));
document.getElementById('printSelectedItem').addEventListener('change', event => {
  selectedPrintItem = event.target.value;
  updatePrintPreviewItems();
});
for(const [id, field] of [['printItemWidth','w'], ['printItemHeight','h']]){
  document.getElementById(id).addEventListener('change', event => {
    const rect = printLayout[selectedPrintItem];
    const value = Number(event.target.value);
    if(value > 0 && Number.isFinite(value)){
      pushHistory();
      const factor = value / rect[field];
      const locked = document.getElementById('printLockRatio').checked;
      resizePrintItem(field === 'w' ? value : rect.w * (locked ? factor : 1),
        field === 'h' ? value : rect.h * (locked ? factor : 1));
    }else updatePrintPreviewItems();
  });
}
document.getElementById('printResetSize').addEventListener('click', () => {
  pushHistory();
  const standard = getAutoPackedPrintLayout()[printItemOf(selectedPrintItem)], turned = printLayout[selectedPrintItem].turn;
  resizePrintItem(turned ? standard.h : standard.w, turned ? standard.w : standard.h);
});
const sayPrintStatus = text => { document.getElementById('printPreviewStatus').textContent = text; };
function copyPrintItems(sources, name){
  const result = addPrintCopies(sources);
  sayPrintStatus(!result ? `There is no room for another ${name} at this size.`
    : result === 'moved' ? `Added another ${name}. The page was rearranged to make room.` : `Added another ${name} in the blank space.`);
}
document.getElementById('printAddCopy').addEventListener('click', () => copyPrintItems([selectedPrintItem], PRINT_ITEMS[printItemOf(selectedPrintItem)][1].replace('Folded ', '')));
document.getElementById('printAddSet').addEventListener('click', () => copyPrintItems(['card', 'labelA', 'labelB'], 'full set'));
document.getElementById('printRemoveCopy').addEventListener('click', () => {
  const name = printItemName(selectedPrintItem);
  removePrintCopy(selectedPrintItem);
  sayPrintStatus(`${name} removed.`);
});
document.getElementById('printTurnItem').addEventListener('click', () => {
  const rect = printLayout[selectedPrintItem], next = turnRect(rect);
  if(next.h > PRINT_PAGE_HEIGHT_MM || next.w > PRINT_PAGE_WIDTH_MM){ sayPrintStatus('This item is too long to turn on the page.'); return; }
  pushHistory();
  next.x = Math.max(0, Math.min(rect.x + (rect.w - next.w) / 2, PRINT_PAGE_WIDTH_MM - next.w));
  next.y = Math.max(0, Math.min(rect.y + (rect.h - next.h) / 2, PRINT_PAGE_HEIGHT_MM - next.h));
  printLayout[selectedPrintItem] = next;
  updatePrintPreviewItems();
  window.projectHistory?.scheduleUpdate();
});
document.getElementById('printResizeHandle').addEventListener('pointerdown', event => {
  if(event.button !== 0 || !manualPrintPlacementEnabled) return;
  event.preventDefault();
  pushHistory();
  const handle = event.currentTarget;
  const original = {...printLayout[selectedPrintItem]};
  const startX = event.clientX, startY = event.clientY;
  const pxPerMm = document.getElementById('printPage').getBoundingClientRect().width / PRINT_PAGE_WIDTH_MM;
  handle.setPointerCapture(event.pointerId);
  const move = next => {
    let w = Math.max(5, original.w + (next.clientX-startX)/pxPerMm);
    let h = Math.max(5, original.h + (next.clientY-startY)/pxPerMm);
    if(document.getElementById('printLockRatio').checked){
      const factor = Math.abs(w/original.w-1) >= Math.abs(h/original.h-1) ? w/original.w : h/original.h;
      w = original.w*factor; h = original.h*factor;
    }
    resizePrintItem(w,h);
  };
  const end = () => {
    window.projectHistory?.scheduleUpdate();
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', end);
    handle.removeEventListener('pointercancel', end);
  };
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
});
document.getElementById('printAutoPack')?.addEventListener('click', () => {
  const packed = packPrintLayout();
  if(!packed){ sayPrintStatus('The copies do not fit together at true size. Remove one, then try again.'); return; }
  pushHistory();
  printLayout = packed;
  preparePrintPreview();
  window.projectHistory?.scheduleUpdate();
  const copies = Object.keys(packed).filter(isPrintCopy).length;
  sayPrintStatus(copies ? `Everything is at true size and arranged on the page, with your ${copies === 1 ? 'copy' : `${copies} copies`}.` : 'One of each piece, centered at its true size.');
});
document.getElementById('printPreviewClose')?.addEventListener('click', closePrintPreview);
document.getElementById('printPreviewCancel')?.addEventListener('click', closePrintPreview);
document.getElementById('printPreviewModal')?.addEventListener('click', event => {
  if(event.target.id === 'printPreviewModal') closePrintPreview();
});
window.addEventListener('resize', updatePrintPreviewItems);
document.addEventListener('keydown', event => {
  if(event.key === 'Escape') closePrintPreview();
});

// ── Main export ───────────────────────────────────────────────────────────────
async function exportJcardPDF(){
  try {
    await ensureJsPDF();
    const { jsPDF } = window.jspdf;
    const dpi = PRINT_DPI;

    // A4 landscape: 297 x 210mm  — 169mm card fits with comfortable margins
    const pageW = PRINT_PAGE_WIDTH_MM, pageH = PRINT_PAGE_HEIGHT_MM;
    const pdf = new jsPDF({ unit:'mm', format:'a4', orientation:'landscape' });

    // ── PAGE 1: SINGLE-SHEET FOLDED PRINT ─────────────────────────────────────
    const sheetW = printLayout.card.w;
    const sheetH = printLayout.card.h;
    const sheetX = printLayout.card.x;
    const sheetY = printLayout.card.y;

    const sheetCanvas  = renderFoldedJcardCanvas(dpi, { cutMarks: printShowCutMarks });
    // jsPDF stores identical image data once, so copies add almost nothing to the file.
    const images = { card: sheetCanvas };
    const turnedImages = {};
    const imageFor = key => {
      const base = printItemOf(key);
      return printLayout[key].turn ? turnedImages[base] ||= turnedCanvas(images[base]).toDataURL('image/png') : images[base].toDataURL('image/png');
    };
    // Captions are left out where they would print over another piece.
    const captionIsClear = (key, height) => {
      const { x, y, w } = printLayout[key], strip = { x, y: y - height, w, h: height - .1 };
      return strip.y >= 0 && !Object.entries(printLayout).some(([other, rect]) => other !== key && printItemsTouch(strip, rect));
    };
    pdf.addImage(imageFor('card'), 'PNG', sheetX, sheetY, sheetW, sheetH);

    // Panel labels above card
    pdf.setFontSize(6);
    pdf.setTextColor(120,60,80);
    const panelLabels = [
      { cx: JCARD_FLAP_W/2,                                     label:'FLAP' },
      { cx: JCARD_FLAP_W + JCARD_SPINE_W/2,                     label:'SPINE' },
      { cx: JCARD_FLAP_W + JCARD_SPINE_W + JCARD_FRONT_W/2,     label:'FRONT COVER' },
      { cx: JCARD_FLAP_W + JCARD_SPINE_W + JCARD_FRONT_W*1.5,   label:'BACK / TRACKLIST' },
    ];
    if(!printLayout.card.turn && captionIsClear('card', 8)) panelLabels.forEach(l=>{
      pdf.text(l.label, sheetX+l.cx * sheetW / (JCARD_FLAP_W + JCARD_SPINE_W + JCARD_FRONT_W*2), sheetY-5, { align:'center' });
    });

    // Instruction below card
    pdf.setFontSize(7);
    pdf.setTextColor(80,80,80);
    images.labelA = renderPieceToCanvas('label-a', dpi, { cutMarks: printShowCutMarks });
    images.labelB = renderPieceToCanvas('label-b', dpi, { cutMarks: printShowCutMarks });
    pdf.addImage(imageFor('labelA'), 'PNG', printLayout.labelA.x, printLayout.labelA.y, printLayout.labelA.w, printLayout.labelA.h);
    pdf.addImage(imageFor('labelB'), 'PNG', printLayout.labelB.x, printLayout.labelB.y, printLayout.labelB.w, printLayout.labelB.h);
    pdf.setFontSize(6); pdf.setTextColor(120,60,80);
    for(const key of orderedPrintKeys().filter(isPrintCopy)){
      const rect = printLayout[key];
      pdf.addImage(imageFor(key), 'PNG', rect.x, rect.y, rect.w, rect.h);
    }
    if(captionIsClear('labelA', 5)) pdf.text('LABEL A', printLayout.labelA.x + printLayout.labelA.w/2, printLayout.labelA.y - 2, { align:'center' });
    if(captionIsClear('labelB', 5)) pdf.text('LABEL B', printLayout.labelB.x + printLayout.labelB.w/2, printLayout.labelB.y - 2, { align:'center' });

    // ── PAGE 2: FRONT reference ───────────────────────────────────────────────
    pdf.addPage('a4','landscape');
    const cX=(pageW-JCARD_W)/2, cY=(pageH-JCARD_H)/2;
    pdf.addImage(renderPieceToCanvas('jcard',dpi, { cutMarks: printShowCutMarks }).toDataURL('image/png'),'PNG',cX,cY,JCARD_W,JCARD_H);
    pdf.setFontSize(7); pdf.setTextColor(80,80,80);
    pdf.text('Page 2 \u2014 FRONT SIDE (Flap + Spine + Cover) \u2014 reference for 2-sided printing', pageW/2, cY-4, {align:'center'});

    // ── PAGE 3: BACK reference ────────────────────────────────────────────────
    pdf.addPage('a4','landscape');
    pdf.addImage(renderPieceToCanvas('jcard-back',dpi, { cutMarks: printShowCutMarks }).toDataURL('image/png'),'PNG',cX,cY,JCARD_W,JCARD_H);
    pdf.setFontSize(7); pdf.setTextColor(80,80,80);
    pdf.text('Page 3 \u2014 BACK SIDE (Tracklist) \u2014 reference for 2-sided printing', pageW/2, cY-4, {align:'center'});

    pdf.save('mixtape-jcard.pdf');
    return true;

  } catch(err) {
    alert('Could not build the PDF: ' + err.message);
    console.error(err);
    return false;
  }
}

document.getElementById('exportBtn')?.addEventListener('click', openPrintPreview);
document.getElementById('printPreviewExport')?.addEventListener('click', async () => {
  const button = document.getElementById('printPreviewExport');
  button.disabled = true;
  button.textContent = 'Building PDF…';
  const exported = await exportJcardPDF();
  button.disabled = false;
  button.textContent = 'Save to PDF';
  if(exported) closePrintPreview();
});

// canvas.js

const canvas = document.getElementById('designCanvas');
const ctx = canvas.getContext('2d');
const canvasWrap = document.getElementById('canvasWrap');
const stage = canvasWrap.closest('.stage');
const selectionCanvas = document.createElement('canvas');
selectionCanvas.id = 'selectionCanvas';
selectionCanvas.setAttribute('aria-hidden', 'true');
stage.appendChild(selectionCanvas);

// Draw editor controls across the visible workspace, independently of print bounds.
function renderSelectionOverlay(){
  const viewport = stage.getBoundingClientRect();
  const artwork = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  selectionCanvas.style.left = `${viewport.left}px`;
  selectionCanvas.style.top = `${viewport.top}px`;
  selectionCanvas.style.width = `${stage.clientWidth}px`;
  selectionCanvas.style.height = `${stage.clientHeight}px`;
  selectionCanvas.width = Math.round(stage.clientWidth * dpr);
  selectionCanvas.height = Math.round(stage.clientHeight * dpr);
  const overlay = selectionCanvas.getContext('2d');
  const scaleX = artwork.width / (currentPiece().w * MM_PX);
  const scaleY = artwork.height / (currentPiece().h * MM_PX);
  overlay.setTransform(dpr * scaleX, 0, 0, dpr * scaleY,
    dpr * (artwork.left - viewport.left), dpr * (artwork.top - viewport.top));
  const layer = selectedLayer();
  const group = trackGroupBounds();
  if(group){
    overlay.strokeStyle = '#3b82f6';
    overlay.lineWidth = 1.5;
    overlay.setLineDash([6, 3]);
    overlay.strokeRect(group.x * MM_PX, group.y * MM_PX, group.w * MM_PX, group.h * MM_PX);
    return;
  }
  if(layer && imageCropLayerId === layer.id) drawImageCropOverlay(layer, overlay);
  else if(layer) drawSelection(layer, overlay);
}
window.addEventListener('resize', renderSelectionOverlay);
document.addEventListener('scroll', renderSelectionOverlay, true);
const selectionObserver = new ResizeObserver(renderSelectionOverlay);
selectionObserver.observe(canvas);
selectionObserver.observe(stage);
let imageCropLayerId = null;
let cropDraft = null;
let canvasZoom = 1;
let centerAlignmentGuides = { vertical: [], horizontal: [] };
const CENTER_SNAP_TOLERANCE_MM = 2;

function updateCanvasZoom(){
  const p = currentPiece();
  const zoomInput = document.getElementById('canvasZoom');
  if(zoomInput) zoomInput.value = String(Math.round(canvasZoom * 100));
  canvas.style.width = `${p.w * MM_PX * canvasZoom}px`;
  canvas.style.height = `${p.h * MM_PX * canvasZoom}px`;
  const resetButton = document.getElementById('btnZoomReset');
  if(resetButton) resetButton.textContent = `${Math.round(canvasZoom * 100)}%`;
  renderSelectionOverlay();
  updateLayerToolbar();
}

// Keep the whole piece visible until the user picks a zoom level.
let autoFitCanvas = true;
function fitCanvasToStage(){
  if(!autoFitCanvas) return;
  const p = currentPiece();
  const style = getComputedStyle(stage);
  const frame = canvasWrap.offsetWidth - canvas.offsetWidth;
  const width = stage.offsetWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - frame;
  const height = stage.offsetHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - frame;
  canvasZoom = Math.min(1.25, Math.max(0.15, Math.min(width / (p.w * MM_PX), height / (p.h * MM_PX))));
  updateCanvasZoom();
}
new ResizeObserver(fitCanvasToStage).observe(stage);

function resizeCanvasForPiece(){
  const p = currentPiece();
  const dpr = window.devicePixelRatio || 1;
  const wPx = p.w * MM_PX, hPx = p.h * MM_PX;
  canvas.width = wPx * dpr;
  canvas.height = hPx * dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  updateCanvasZoom();
  fitCanvasToStage();
}

function setCanvasZoom(value){
  autoFitCanvas = false;
  canvasZoom = Math.min(2, Math.max(0.3, value));
  updateCanvasZoom();
}
document.getElementById('canvasZoom')?.addEventListener('input', event => {
  setCanvasZoom(parseInt(event.target.value, 10) / 100);
});
document.getElementById('btnZoomOut')?.addEventListener('click', () => setCanvasZoom(canvasZoom - 0.1));
document.getElementById('btnZoomIn')?.addEventListener('click', () => setCanvasZoom(canvasZoom + 0.1));
document.getElementById('btnZoomReset')?.addEventListener('click', () => {
  autoFitCanvas = true;
  fitCanvasToStage();
});
canvasWrap.addEventListener('wheel', event => {
  event.preventDefault();
  const zoomStep = event.deltaY < 0 ? 0.1 : -0.1;
  setCanvasZoom(canvasZoom + zoomStep);
}, { passive: false });

function drawRoundedRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}

function applyCase(str, c){
  if(c==='upper') return str.toUpperCase();
  if(c==='lower') return str.toLowerCase();
  return str;
}

function drawCassetteLabelShape(x, y, w, h, settings = currentState().labelShape || {}) {
  traceCassetteLabelShape(ctx, x, y, w, h, MM_PX, settings);
}

function drawReelWindowShape(rw) {
  const cx = rw.x * MM_PX;
  const cy = rw.y * MM_PX;
  const w = rw.w * MM_PX;
  const h = rw.h * MM_PX;
  const r = h / 2;
  drawRoundedRect(cx - w/2, cy - h/2, w, h, r);
}

function drawImageCropOverlay(layer, ctx){
  if(!cropDraft || cropDraft.layerId !== layer.id) return;
  const { left, top, right, bottom } = cropDraft;
  const width = layer.w * MM_PX, height = layer.h * MM_PX;
  const x1 = -width/2 + left*width, x2 = -width/2 + right*width;
  const y1 = -height/2 + top*height, y2 = -height/2 + bottom*height;
  ctx.save();
  ctx.translate(layer.x*MM_PX, layer.y*MM_PX);
  ctx.rotate((layer.rotation || 0) * Math.PI/180);
  ctx.fillStyle = 'rgba(12, 20, 20, 0.58)';
  ctx.beginPath();
  ctx.rect(-width/2, -height/2, width, height);
  ctx.rect(x1, y1, x2-x1, y2-y1);
  ctx.fill('evenodd');
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 4]);
  ctx.strokeRect(x1, y1, x2-x1, y2-y1);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#276c68';
  ctx.lineWidth = 1.5;
  const handleSize = 12;
  [[x1,y1],[x2,y1],[x1,y2],[x2,y2]].forEach(([x,y]) => {
    ctx.fillStyle = '#fffefa';
    ctx.fillRect(x-handleSize/2, y-handleSize/2, handleSize, handleSize);
    ctx.strokeRect(x-handleSize/2, y-handleSize/2, handleSize, handleSize);
  });
  ctx.restore();
}

function startImageCrop(layerId){
  const layer = currentState().layers.find(item => item.id === layerId);
  if(!layer || layer.type !== 'image') return false;
  pushHistory();
  imageCropLayerId = layer.id;
  cropDraft = {
    layerId: layer.id, left: 0, top: 0, right: 1, bottom: 1,
    baseSize: layer.cropBaseSize ? { ...layer.cropBaseSize } : { w: layer.w, h: layer.h }
  };
  render();
  return true;
}

function applyImageCrop(){
  const layer = selectedLayer();
  if(!layer || layer.type !== 'image' || !cropDraft || cropDraft.layerId !== layer.id) return false;
  const { left, top, right, bottom } = cropDraft;
  layer.cropBaseSize ||= cropDraft.baseSize;
  const currentCrop = layer.crop || {};
  const oldLeft = Math.min(0.9, Math.max(0, Number(currentCrop.left) || 0));
  const oldRight = Math.min(0.9-oldLeft, Math.max(0, Number(currentCrop.right) || 0));
  const oldTop = Math.min(0.9, Math.max(0, Number(currentCrop.top) || 0));
  const oldBottom = Math.min(0.9-oldTop, Math.max(0, Number(currentCrop.bottom) || 0));
  const sourceW = 1-oldLeft-oldRight, sourceH = 1-oldTop-oldBottom;
  const offsetX = layer.w * ((left+right)/2-0.5);
  const offsetY = layer.h * ((top+bottom)/2-0.5);
  const angle = (layer.rotation || 0) * Math.PI/180;
  layer.x += offsetX*Math.cos(angle)-offsetY*Math.sin(angle);
  layer.y += offsetX*Math.sin(angle)+offsetY*Math.cos(angle);
  layer.crop = {
    left: oldLeft + (layer.flipX ? 1-right : left)*sourceW,
    right: oldRight + (layer.flipX ? left : 1-right)*sourceW,
    top: oldTop + (layer.flipY ? 1-bottom : top)*sourceH,
    bottom: oldBottom + (layer.flipY ? top : 1-bottom)*sourceH
  };
  layer.w *= right-left;
  layer.h *= bottom-top;
  imageCropLayerId = null;
  cropDraft = null;
  render();
  if(window.syncImageControls) window.syncImageControls();
  return true;
}

function cancelImageCrop(){
  imageCropLayerId = null;
  cropDraft = null;
  render();
}

function resetImageCrop(){
  const layer = selectedLayer();
  if(!layer || layer.type !== 'image') return;
  if(!layer.cropBaseSize) layer.cropBaseSize = { w: layer.w, h: layer.h };
  pushHistory();
  if(layer.cropBaseSize){
    layer.w = layer.cropBaseSize.w;
    layer.h = layer.cropBaseSize.h;
  }
  layer.crop = { left: 0, right: 0, top: 0, bottom: 0 };
  cancelImageCrop();
  if(window.syncImageControls) window.syncImageControls();
}

window.startImageCrop = startImageCrop;
window.applyImageCrop = applyImageCrop;
window.cancelImageCrop = cancelImageCrop;
window.resetImageCrop = resetImageCrop;
window.isImageCropActive = layerId => imageCropLayerId === layerId;

function render(){
  window.refreshTypographyPreview?.();
  window.projectHistory?.scheduleUpdate(); window.queuePiecePreviews?.();
  window.refreshDeletedItems?.();
  const p = currentPiece();
  const s = currentState();
  const W = p.w*MM_PX, H = p.h*MM_PX;
  ctx.clearRect(0,0,W,H);

  ctx.save();
  if(p.shape === 'label') clipLabelArtwork(ctx, p, MM_PX, s.labelShape);

  // Background
  ctx.fillStyle = s.bgColor || '#F4F0E6';
  if(p.shape === 'label'){
    drawCassetteLabelShape(0, 0, W, H);
    ctx.fill();
  } else {
    ctx.fillRect(0,0,W,H);
  }

  if(showGrid && gridSpacingMm > 0){
    ctx.save();
    ctx.strokeStyle = 'rgba(28,26,22,0.14)';
    ctx.lineWidth = 0.5;
    for(let x = gridSpacingMm * MM_PX; x < W; x += gridSpacingMm * MM_PX){
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for(let y = gridSpacingMm * MM_PX; y < H; y += gridSpacingMm * MM_PX){
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();
  }

  // Layers
  s.layers.forEach(layer => drawLayer(layer));
  ctx.restore();

  renderSelectionOverlay();

  if(showCenterAlignment && (centerAlignmentGuides.vertical.length || centerAlignmentGuides.horizontal.length)){
    ctx.save();
    ctx.strokeStyle = '#00a8e8';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    centerAlignmentGuides.vertical.forEach(centerX => {
      ctx.beginPath();
      ctx.moveTo(centerX, 0);
      ctx.lineTo(centerX, H);
      ctx.stroke();
    });
    centerAlignmentGuides.horizontal.forEach(centerY => {
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(W, centerY);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Guides
  if(showGuides){
    ctx.save();
    ctx.strokeStyle = 'rgba(180,67,108,0.55)';
    ctx.setLineDash([4,3]);
    ctx.lineWidth = 1;
    if(p.guides && p.guides.vertical){
      p.guides.vertical.forEach(g=>{
        const x = g.x * W;
        ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke();
      });
    }
    if(p.shape === 'label' && p.reelWindow && showReelWindow){
      drawReelWindowShape(p.reelWindow);
      ctx.stroke();
    }
    ctx.restore();
  }

  if(showCutLines){
    ctx.save();
    ctx.strokeStyle = 'rgba(28,26,22,0.55)';
    ctx.setLineDash([4,3]);
    ctx.lineWidth = 1;
    if(p.shape === 'label'){
      drawCassetteLabelShape(0.5, 0.5, W-1, H-1);
      ctx.stroke();
      if(p.reelHoles){
        ctx.setLineDash([1,2]);
        p.reelHoles.forEach(hole => {
          ctx.beginPath();
          ctx.arc(hole.x * MM_PX, hole.y * MM_PX, hole.r * MM_PX, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
    } else {
      ctx.strokeRect(0.5, 0.5, W-1, H-1);
    }
    ctx.restore();
  }
  renderLayerStack();
  if(window.syncShapeColorControl) window.syncShapeColorControl();
  window.updateBackdrop?.();
}

function getLayerStackLabel(layer){
  if(layer.name) return layer.name;
  if(layer.type === 'text' || layer.type === 'wraptext'){
    return String(layer.text || 'Text').replace(/\s+/g, ' ').trim().slice(0, 48) || 'Text';
  }
  if(layer.type === 'barcode') return 'Barcode';
  if(layer.type === 'image') return 'Image';
  return layer.type ? layer.type[0].toUpperCase() + layer.type.slice(1) : 'Layer';
}

function renderLayerStack(){
  const stack = document.getElementById('layerStack');
  if(!stack) return;
  stack.replaceChildren();

  const layersFrontToBack = [...currentState().layers].reverse();
  if(layersFrontToBack.length === 0){
    const empty = document.createElement('div');
    empty.className = 'layer-stack-empty';
    empty.textContent = 'Add text or artwork to see layers here.';
    stack.appendChild(empty);
    return;
  }

  layersFrontToBack.forEach(layer => {
    const row = document.createElement('div');
    row.className = `layer-stack-item${layer.id === selectedLayerId ? ' selected' : ''}`;
    row.draggable = true;
    row.dataset.layerId = layer.id;
    row.title = `${getLayerStackLabel(layer)} — drag to change front/back order`;
    row.setAttribute('aria-label', `${getLayerStackLabel(layer)}, ${layer.id === selectedLayerId ? 'selected' : 'not selected'}, drag to reorder`);

    const thumb = document.createElement('div');
    thumb.className = 'layer-stack-thumb';
    if(layer.type === 'image' && layer.src){
      const image = document.createElement('img');
      image.src = layer.src;
      image.alt = '';
      thumb.appendChild(image);
    } else {
      thumb.textContent = layer.type === 'text' || layer.type === 'wraptext' ? 'T' :
        layer.type === 'barcode' ? '▥' : layer.type === 'circle' ? '●' :
          layer.type === 'line' ? '╱' : layer.type === 'rect' ? '■' : '•';
      if(layer.fill) thumb.style.color = layer.fill;
    }

    const name = document.createElement('span');
    name.className = 'layer-stack-name';
    name.textContent = getLayerStackLabel(layer);
    row.append(thumb, name);
    for(const [key, on, off] of [['hidden', 'Show', 'Hide'], ['locked', 'Unlock', 'Lock']]){
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `layer-flag layer-${key}`;
      button.setAttribute('aria-pressed', String(!!layer[key]));
      button.title = `${layer[key] ? on : off} ${getLayerStackLabel(layer)}`;
      button.setAttribute('aria-label', button.title);
      button.innerHTML = key === 'hidden'
        ? `<svg class="icon" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 5C7 5 2.7 8.1 1 12.5 2.7 16.9 7 20 12 20s9.3-3.1 11-7.5C21.3 8.1 17 5 12 5zm0 12.5a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>${layer.hidden ? '<path d="M3 2l19 19-1.4 1.4L1.6 3.4z"/>' : ''}</svg>`
        : `<svg class="icon" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${layer.locked ? 'M18 9h-1V7A5 5 0 0 0 7 7v2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM9 7a3 3 0 0 1 6 0v2H9z' : 'M18 9H9V7a3 3 0 0 1 5.8-1h2.1A5 5 0 0 0 7 7v2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zm0 11H6v-9h12z'}"/></svg>`;
      button.addEventListener('click', event => {
        event.stopPropagation();
        pushHistory();
        layer[key] = !layer[key];
        if(key === 'hidden' && layer.hidden && selectedLayerId === layer.id){ selectedLayerId = null; window.clearFontPanel?.(); window.syncImageControls?.(); }
        render();
        updateLayerToolbar();
      });
      row.append(button);
    }

    row.addEventListener('click', () => {
      selectedTrackGroup = null;
      selectedLayerId = layer.id;
      if(layer.type === 'text' || layer.type === 'wraptext'){
        if(window.syncFontPanelToLayer) window.syncFontPanelToLayer(layer);
      } else if(window.clearFontPanel){
        window.clearFontPanel();
      }
      if(window.syncImageControls) window.syncImageControls();
      render();
      updateLayerToolbar();
    });
    row.addEventListener('dragstart', event => {
      event.dataTransfer?.setData('text/plain', layer.id);
      if(event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      row.classList.add('dragging');
    });
    row.addEventListener('dragover', event => {
      event.preventDefault();
      if(event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      stack.querySelectorAll('.drag-before, .drag-after').forEach(item => {
        item.classList.remove('drag-before', 'drag-after');
      });
      const bounds = row.getBoundingClientRect();
      row.classList.add(event.clientY < bounds.top + bounds.height / 2 ? 'drag-before' : 'drag-after');
    });
    row.addEventListener('dragleave', event => {
      if(!row.contains(event.relatedTarget)) row.classList.remove('drag-before', 'drag-after');
    });
    row.addEventListener('drop', event => {
      event.preventDefault();
      event.stopPropagation();
      const sourceId = event.dataTransfer?.getData('text/plain');
      if(!sourceId || sourceId === layer.id) return;
      const visualOrder = [...currentState().layers].reverse();
      const sourceIndex = visualOrder.findIndex(item => item.id === sourceId);
      const targetIndex = visualOrder.findIndex(item => item.id === layer.id);
      if(sourceIndex < 0 || targetIndex < 0) return;

      const [movedLayer] = visualOrder.splice(sourceIndex, 1);
      const adjustedTargetIndex = visualOrder.findIndex(item => item.id === layer.id);
      const bounds = row.getBoundingClientRect();
      const insertIndex = adjustedTargetIndex + (event.clientY >= bounds.top + bounds.height / 2 ? 1 : 0);
      visualOrder.splice(insertIndex, 0, movedLayer);
      if(visualOrder.every((item, index) => item.id === layersFrontToBack[index]?.id)) return;

      pushHistory();
      currentState().layers = visualOrder.reverse();
      selectedLayerId = movedLayer.id;
      render();
      updateLayerToolbar();
    });
    row.addEventListener('dragend', () => {
      stack.querySelectorAll('.dragging, .drag-before, .drag-after').forEach(item => {
        item.classList.remove('dragging', 'drag-before', 'drag-after');
      });
    });
    stack.appendChild(row);
  });
}

function drawLayer(layer, ctx = canvas.getContext('2d')){
  if(layer.hidden) return;
  ctx.save();
  // Canvas shadows ignore the transform, so scale them to match the target's resolution.
  const transform = ctx.getTransform();
  const pixelScale = Math.hypot(transform.a, transform.b);
  const cx = layer.x*MM_PX, cy = layer.y*MM_PX;
  ctx.translate(cx,cy);
  ctx.rotate((layer.rotation||0) * Math.PI/180);
  ctx.globalAlpha = layer.opacity!==undefined ? layer.opacity : 1;

  if(layer.type === 'text'){
    const fontDef = fontDefinition(layer.font);
    const weight = (layer.bold || layer.fontWeight >= 700) ? (layer.fontWeight||700) : (layer.fontWeight||400);
    const style = layer.italic ? 'italic' : 'normal';
    const variant = layer.smallCaps ? 'small-caps ' : '';
    let size = layer.size * MM_PX;
    ctx.font = `${style} ${variant}${weight} ${size}px ${fontDef.css}`;
    ctx.fillStyle = layer.color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = layer.align || 'left';

    // Letter spacing via manual glyph placement
    const ls = layer.letterSpacing || 0; // px extra per char

    // Apply small caps: shrink size for lowercase
    const textContent = applyCase(String(layer.text), layer.textCase || (layer.allCaps ? 'upper' : 'none'));
    const lines = textContent.split('\n');
    if(layer.fitW > 0){
      const widest = Math.max(...lines.map(line => ctx.measureText(line).width + (line.length - 1) * ls));
      if(widest > layer.fitW * MM_PX){
        size *= layer.fitW * MM_PX / widest;
        ctx.font = `${style} ${variant}${weight} ${size}px ${fontDef.css}`;
      }
    }
    const lh = size * (layer.lineHeight || 1.25);
    const totalH = lh * (lines.length - 1);

    lines.forEach((ln, i) => {
      const y = -totalH/2 + i*lh;
      ctx.save();
      if(layer.shadow){
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 4 * pixelScale;
        ctx.shadowOffsetX = 2 * pixelScale;
        ctx.shadowOffsetY = 2 * pixelScale;
      }
      drawTextWithSpacing(ctx, ln, 0, y, ls);
      ctx.restore();
      // Outline
      if(layer.outline){
        ctx.strokeStyle = layer.outlineColor || '#000000';
        ctx.lineWidth = 1.5;
        drawTextWithSpacing(ctx, ln, 0, y, ls, 'strokeText');
      }
    });

    layer._w = Math.max(...lines.map(ln=>ctx.measureText(ln).width + (ln.length-1)*ls));
    layer._h = lh*lines.length;

  } else if(layer.type === 'rect'){
    const w = layer.w*MM_PX, h = layer.h*MM_PX;
    paintShape(layer, ctx, () => ctx.fillRect(-w/2,-h/2,w,h), () => ctx.strokeRect(-w/2,-h/2,w,h));
  } else if(layer.type === 'circle'){
    ctx.beginPath(); ctx.arc(0,0,layer.r*MM_PX,0,Math.PI*2);
    paintShape(layer, ctx, () => ctx.fill(), () => ctx.stroke());
  } else if(layer.type === 'line'){
    const w = layer.w*MM_PX;
    ctx.strokeStyle = layer.fill; ctx.lineWidth = (layer.thickness||1)*MM_PX*0.35;
    ctx.beginPath(); ctx.moveTo(-w/2,0); ctx.lineTo(w/2,0); ctx.stroke();
  } else if(layer.type === 'image'){
    if(!layer._img && layer.src){
      layer._img = new Image();
      layer._img.src = layer.src;
      layer._img.onload = () => { if(window.render) window.render(); };
    }
    if(layer._img && (layer._img.complete || layer._img.naturalWidth > 0)){
      const w = layer.w*MM_PX, h = layer.h*MM_PX;
      const crop = layer.crop || {};
      const left = Math.min(0.9, Math.max(0, Number(crop.left) || 0));
      const right = Math.min(0.9 - left, Math.max(0, Number(crop.right) || 0));
      const top = Math.min(0.9, Math.max(0, Number(crop.top) || 0));
      const bottom = Math.min(0.9 - top, Math.max(0, Number(crop.bottom) || 0));
      const sourceX = layer._img.naturalWidth * left;
      const sourceY = layer._img.naturalHeight * top;
      const sourceW = layer._img.naturalWidth * (1 - left - right);
      const sourceH = layer._img.naturalHeight * (1 - top - bottom);
      ctx.save();
      ctx.globalAlpha = layer.opacity !== undefined ? layer.opacity : 1;
      ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
      ctx.drawImage(layer._img, sourceX, sourceY, sourceW, sourceH, -w/2,-h/2,w,h);
      ctx.restore();
    }
  } else if(layer.type === 'wraptext'){
    // Wrapped text block for cassette labels
    const fontDef = fontDefinition(layer.font);
    const weight = (layer.bold || (layer.fontWeight||0) >= 700) ? (layer.fontWeight||700) : (layer.fontWeight||400);
    const style = layer.italic ? 'italic' : 'normal';
    const variant = layer.smallCaps ? 'small-caps ' : '';
    let size = (layer.size||3) * MM_PX;
    ctx.font = `${style} ${variant}${weight} ${size}px ${fontDef.css}`;
    ctx.fillStyle = layer.color || '#1C1A16';
    ctx.textBaseline = 'top';
    ctx.textAlign = layer.align || 'center';
    if(layer.shadow){
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4 * pixelScale;
      ctx.shadowOffsetX = 1.5 * pixelScale;
      ctx.shadowOffsetY = 1.5 * pixelScale;
    }
    const ls = layer.letterSpacing || 0;
    const maxW = (layer.maxW || 75) * MM_PX;
    let rawStr = String(layer.text || '');
    if(layer.allCaps || layer.textCase === 'upper') rawStr = rawStr.toUpperCase();
    const rawParagraphs = rawStr.split('\n');
    let lines, lh;
    for(;;){
      lines = [];
      lh = size * (layer.lineHeight || 1.35);
      for(const p of rawParagraphs){
        const words = p.split(' ');
        let cur = '';
        for(const w of words){
          const test = cur ? cur + ' ' + w : w;
          if(ctx.measureText(test).width + (test.length-1)*ls > maxW && cur){
            lines.push(cur); cur = w;
          } else { cur = test; }
        }
        if(cur) lines.push(cur);
        else if(rawParagraphs.length > 1) lines.push('');
      }
      // Shrink long lists until they fit the space reserved for them.
      if(!(layer.fitH > 0) || lines.length * lh <= layer.fitH * MM_PX || size < MM_PX) break;
      size *= .94;
      ctx.font = `${style} ${variant}${weight} ${size}px ${fontDef.css}`;
    }
    if(lines.length === 0) lines.push('');
    const totalH = lh * lines.length;
    lines.forEach((ln, i) => {
      const tx = layer.align === 'center' ? 0 : layer.align === 'right' ? maxW/2 : -maxW/2;
      const ty = -totalH/2 + i*lh;
      if(layer.outline){
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(1, size * 0.08);
        drawTextWithSpacing(ctx, ln, tx, ty, ls, 'strokeText');
      }
      drawTextWithSpacing(ctx, ln, tx, ty, ls);
    });
    layer._w = maxW / MM_PX;
    layer._h = totalH / MM_PX;
  } else if(layer.type === 'barcode'){
    drawBarcode(ctx, layer);
  }
  ctx.restore();
}

// Outline-only shapes without their own outline color draw it in `fill`, as older projects do.
function paintShape(layer, context, fill, stroke){
  if(!layer.strokeOnly){ context.fillStyle = layer.fill; fill(); }
  if(layer.strokeOnly || layer.stroke){
    context.strokeStyle = layer.stroke || layer.fill;
    context.lineWidth = (layer.strokeWidth ?? .25) * MM_PX;
    stroke();
  }
}

function drawTextWithSpacing(ctx, text, x, y, spacing, method = 'fillText'){
  if(!spacing){ ctx[method](text, x, y); return; }
  const chars = [...text];
  let cx = x;
  // Adjust start for textAlign
  const total = chars.reduce((sum,c)=>sum+ctx.measureText(c).width+spacing,0)-spacing;
  if(ctx.textAlign==='center') cx -= total/2;
  else if(ctx.textAlign==='right') cx -= total;
  const origAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach(c=>{
    ctx[method](c, cx, y);
    cx += ctx.measureText(c).width + spacing;
  });
  ctx.textAlign = origAlign;
}

// ── EAN-13 Barcode Renderer ─────────────────────────────────────────────────
function ean13CheckDigit(d12){
  let sum = 0;
  for(let i=0;i<12;i++) sum += parseInt(d12[i])*(i%2===0?1:3);
  return (10-(sum%10))%10;
}
function encodeEAN13(raw){
  // L, G, R encoding tables for digits 0-9
  const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const G=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
  const R=['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
  // Parity of first digit determines L/G mix for left group
  const parity=[
    'LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG',
    'LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'
  ];
  let digits = raw.replace(/\D/g,'');
  if(digits.length<12) digits = digits.padStart(12,'0');
  if(digits.length>=13) digits = digits.slice(0,12);
  const check = ean13CheckDigit(digits);
  const d = (digits + check).split('').map(Number);
  const pat = parity[d[0]];
  let bits = '101'; // left guard
  for(let i=1;i<=6;i++) bits += pat[i-1]==='L'?L[d[i]]:G[d[i]];
  bits += '01010'; // center guard
  for(let i=7;i<=12;i++) bits += R[d[i]];
  bits += '101'; // right guard
  return { bits, digits: d.join('') };
}

function drawBarcode(ctx, layer){
  const W = (layer.w||20)*MM_PX;
  const H = (layer.h||12)*MM_PX;
  const color = layer.color || '#000000';
  const bg = layer.bgColor || null;

  if(bg){
    ctx.fillStyle = bg;
    ctx.fillRect(-W/2,-H/2,W,H);
  }

  const val = String(layer.barcodeValue||'0000000000000');
  let bits, digits;

  if(layer.barcodeType==='custom' || val.replace(/\D/g,'').length!==13){
    // Simple custom barcode: encode each char as narrow/wide bars (Code 39-style)
    const customChars = val.slice(0,20);
    bits = '1010011010'; // start
    for(const c of customChars){
      const code = c.charCodeAt(0);
      bits += ((code>>4)&1?'1':'0') + ((code>>3)&1?'1':'0') + ((code>>2)&1?'1':'0') + ((code>>1)&1?'1':'0') + (code&1?'1':'0') + '0';
    }
    bits += '1010011010'; // stop
    digits = val;
  } else {
    const enc = encodeEAN13(val);
    bits = enc.bits; digits = enc.digits;
  }

  const barH = H * 0.82;
  const numH = H - barH;
  const moduleW = W / bits.length;
  let bx = -W/2;

  ctx.fillStyle = color;
  for(const bit of bits){
    if(bit === '1') ctx.fillRect(Math.round(bx), -H/2, Math.max(1, Math.round(moduleW)), barH);
    bx += moduleW;
  }

  // Render number string below bars
  const fontSize = Math.max(5, numH * 0.7);
  ctx.font = `${fontSize}px 'JetBrains Mono', monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(digits, 0, H/2);
}

// Expose barcode renderer for export.js (uses scale factor instead of MM_PX)
window.drawBarcodeExport = function(octx, layer, scale) {
  const W = (layer.w||20)*scale;
  const H = (layer.h||12)*scale;
  const color = layer.color || '#000000';
  const bg = layer.bgColor || null;

  if(bg){ octx.fillStyle=bg; octx.fillRect(-W/2,-H/2,W,H); }

  const val = String(layer.barcodeValue||'0000000000000');
  let bits, digits;

  if(layer.barcodeType==='custom' || val.replace(/\D/g,'').length!==13){
    const customChars = val.slice(0,20);
    bits = '1010011010';
    for(const c of customChars){
      const code = c.charCodeAt(0);
      bits += ((code>>4)&1?'1':'0') + ((code>>3)&1?'1':'0') + ((code>>2)&1?'1':'0') + ((code>>1)&1?'1':'0') + (code&1?'1':'0') + '0';
    }
    bits += '1010011010';
    digits = val;
  } else {
    const enc = encodeEAN13(val);
    bits = enc.bits; digits = enc.digits;
  }

  const barH = H * 0.82;
  const numH = H - barH;
  const moduleW = W / bits.length;
  let bx = -W/2;

  octx.fillStyle = color;
  for(const bit of bits){
    if(bit==='1') octx.fillRect(Math.round(bx), -H/2, Math.max(1, Math.round(moduleW)), barH);
    bx += moduleW;
  }

  const fontSize = Math.max(5*scale/MM_PX, numH*0.7);
  octx.font = `${fontSize}px 'JetBrains Mono', monospace`;
  octx.fillStyle = color;
  octx.textAlign = 'center';
  octx.textBaseline = 'bottom';
  octx.fillText(digits, 0, H/2);
};


function layerBounds(layer){
  let w,h;
  if(layer.type==='text'){
    w = (layer._w || layer.size*3*MM_PX)/MM_PX + 4;
    h = (layer._h || layer.size*1.25*MM_PX)/MM_PX + 2;
  } else if(layer.type==='wraptext'){
    w = layer.maxW || 40;
    h = layer._h || (layer.size||3)*2;
  } else if(layer.type==='barcode'){
    w = layer.w || 20; h = layer.h || 12;
  } else if(layer.type==='rect' || layer.type==='image'){
    w = layer.w; h = layer.h;
  } else if(layer.type==='circle'){
    w = layer.r*2; h = layer.r*2;
  } else if(layer.type==='line'){
    w = layer.w; h = Math.max(layer.thickness||1,3);
  }
  return {x: layer.x - w/2, y: layer.y - h/2, w, h};
}

function layerVisualCenter(layer){
  let localOffsetX = 0;
  if(layer.type === 'text'){
    const bounds = layerBounds(layer);
    if(layer.align === 'left') localOffsetX = bounds.w / 2;
    else if(layer.align === 'right') localOffsetX = -bounds.w / 2;
  }
  const rotation = (layer.rotation || 0) * Math.PI / 180;
  return {
    x: layer.x + localOffsetX * Math.cos(rotation),
    y: layer.y + localOffsetX * Math.sin(rotation)
  };
}

const HANDLE_SIZE = 6;
// Handles keep their size on screen when the card is shown small.
const handleScale = () => 1 / Math.min(1, canvas.offsetWidth / (canvas.width / (window.devicePixelRatio || 1)) || 1);
// The rotate handle moves below an item that touches the top of the card, where it would be cut off.
function rotateHandle(layer, left, right, halfHeight, reach){
  const angle = (layer.rotation || 0) * Math.PI / 180, x = (left + right) / 2, piece = currentPiece();
  const visible = y => {
    const px = layer.x + x * Math.cos(angle) - y * Math.sin(angle), py = layer.y + x * Math.sin(angle) + y * Math.cos(angle);
    return px > .8 && py > .8 && px < piece.w - .8 && py < piece.h - .8;
  };
  const above = -halfHeight - reach, below = halfHeight + reach;
  return { x, y: !visible(above) && visible(below) ? below : above };
}

function drawSelection(layer, ctx){
  const b = layerBounds(layer), k = handleScale(), size = HANDLE_SIZE * k;
  ctx.save();
  ctx.translate(layer.x*MM_PX, layer.y*MM_PX);
  ctx.rotate((layer.rotation||0)*Math.PI/180);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1.5 * k;
  ctx.setLineDash(layer.locked ? [5 * k, 4 * k] : []);
  const w = b.w*MM_PX, h = b.h*MM_PX;
  let left = -w/2, right = w/2;
  if (layer.type === 'text') {
    if (layer.align === 'left') { left = 0; right = w; }
    else if (layer.align === 'right') { left = -w; right = 0; }
  }
  ctx.strokeRect(left, -h/2, w, h);
  if(layer.locked){ ctx.restore(); return; }

  const middle = (left+right)/2;
  const handles = [[left,-h/2], [right,-h/2], [left,h/2], [right,h/2]];
  if(layer.type !== 'image' || layer.freeTransform) handles.push([middle,-h/2], [right,0], [middle,h/2], [left,0]);
  ctx.fillStyle = '#fff';
  for(const [x, y] of handles){
    ctx.fillRect(x-size/2, y-size/2, size, size);
    ctx.strokeRect(x-size/2, y-size/2, size, size);
  }
  const turn = rotateHandle(layer, left/MM_PX, right/MM_PX, b.h/2, 16*k/MM_PX);
  ctx.beginPath();
  ctx.moveTo(middle, turn.y < 0 ? -h/2 : h/2);
  ctx.lineTo(middle, turn.y*MM_PX);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(middle, turn.y*MM_PX, 4.5*k, 0, Math.PI*2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// --- Handle hit testing ---
function hitHandle(mx, my, layer){
  if(layer.locked) return null;
  const b = layerBounds(layer);
  const rad = -(layer.rotation||0)*Math.PI/180;
  const dx = mx - layer.x, dy = my - layer.y;
  const lx = dx*Math.cos(rad) - dy*Math.sin(rad);
  const ly = dx*Math.sin(rad) + dy*Math.cos(rad);

  const hw = b.w/2, hh = b.h/2;
  const k = handleScale(), hs = HANDLE_SIZE*k/MM_PX; // handle size in mm
  
  let left = -hw, right = hw;
  if (layer.type === 'text') {
    if (layer.align === 'left') { left = 0; right = b.w; }
    else if (layer.align === 'right') { left = -b.w; right = 0; }
  }

  // Check rotate handle
  const turn = rotateHandle(layer, left, right, hh, 16*k/MM_PX);
  if(Math.hypot(lx - turn.x, ly - turn.y) <= 7*k/MM_PX) return 'rotate';
  // The middle of an item always moves it, however small it is.
  if(Math.abs(lx - (left+right)/2) < b.w*.2 && Math.abs(ly) < hh*.4) return null;

  const corners = [
    {id:'tl', px:left, py:-hh},
    {id:'tr', px:right, py:-hh},
    {id:'bl', px:left, py: hh},
    {id:'br', px:right, py: hh},
  ];
  const edges = [
    {id:'tm', px:(left+right)/2, py:-hh},
    {id:'rm', px:right, py:0  },
    {id:'bm', px:(left+right)/2, py: hh},
    {id:'lm', px:left, py:0  },
  ];

  const handles = layer.type === 'image' && !layer.freeTransform ? corners : [...corners, ...edges];
  for(const h of handles){
    if(Math.abs(lx - h.px) <= hs && Math.abs(ly - h.py) <= hs) return h.id;
  }
  return null;
}

function hitImageCropHandle(mx, my, layer){
  if(!cropDraft || cropDraft.layerId !== layer.id) return null;
  const dx = mx-layer.x, dy = my-layer.y;
  const angle = -(layer.rotation || 0)*Math.PI/180;
  const localX = dx*Math.cos(angle)-dy*Math.sin(angle);
  const localY = dx*Math.sin(angle)+dy*Math.cos(angle);
  const halfW = layer.w/2, halfH = layer.h/2;
  const corners = [
    { id: 'tl', x: -halfW+cropDraft.left*layer.w, y: -halfH+cropDraft.top*layer.h },
    { id: 'tr', x: -halfW+cropDraft.right*layer.w, y: -halfH+cropDraft.top*layer.h },
    { id: 'bl', x: -halfW+cropDraft.left*layer.w, y: -halfH+cropDraft.bottom*layer.h },
    { id: 'br', x: -halfW+cropDraft.right*layer.w, y: -halfH+cropDraft.bottom*layer.h }
  ];
  const hitDistance = 9/MM_PX;
  return corners.find(corner => Math.abs(localX-corner.x) <= hitDistance &&
    Math.abs(localY-corner.y) <= hitDistance)?.id || null;
}

function trackGroupBounds(){
  const layers = selectedTrackLayers();
  if(!layers.length) return null;
  const points = layers.flatMap(layer => {
    const b = layerBounds(layer);
    const left = layer.type === 'text' && layer.align === 'left' ? 0
      : layer.type === 'text' && layer.align === 'right' ? -b.w : -b.w / 2;
    const angle = (layer.rotation || 0) * Math.PI / 180;
    return [[left,-b.h/2],[left+b.w,-b.h/2],[left,b.h/2],[left+b.w,b.h/2]].map(([x,y]) => ({
      x: layer.x + x*Math.cos(angle)-y*Math.sin(angle),
      y: layer.y + x*Math.sin(angle)+y*Math.cos(angle)
    }));
  });
  const x = Math.min(...points.map(p => p.x)) - 1;
  const y = Math.min(...points.map(p => p.y)) - 1;
  return { x, y, w: Math.max(...points.map(p => p.x)) - x + 1, h: Math.max(...points.map(p => p.y)) - y + 1 };
}

// Pointer Events
function hitTest(mx,my,locked = false){
  const s = currentState();
  let near = null;
  for(let i=s.layers.length-1;i>=0;i--){
    const layer = s.layers[i];
    if(layer.hidden || layer.opacity === 0 || !!layer.locked !== locked) continue;
    const b = layerBounds(layer);
    const dx = mx - layer.x, dy = my - layer.y;
    const rad = -(layer.rotation||0)*Math.PI/180;
    const lx = dx*Math.cos(rad) - dy*Math.sin(rad);
    const ly = dx*Math.sin(rad) + dy*Math.cos(rad);
    
    let left = -b.w/2, right = b.w/2;
    if (layer.type === 'text') {
      if (layer.align === 'left') { left = 0; right = b.w; }
      else if (layer.align === 'right') { left = -b.w; right = 0; }
    }
    
    if(lx < left || lx > right || Math.abs(ly) > b.h/2) continue;
    if(layer.type !== 'text') return near?.layer || layer;
    // Lines of text sit close together, so the line whose middle is nearest wins, or the selected one when they lie on each other.
    const distance = Math.abs(ly) - (layer.id === selectedLayerId ? 1 : 0);
    if(!near || distance < near.distance) near = { layer, distance };
  }
  return near?.layer || null;
}

stage.addEventListener('pointerdown', (e)=>{
  if(e.target.closest('button, input, textarea, label')) return;
  stage.setPointerCapture(e.pointerId);
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / (window.devicePixelRatio || 1) / rect.width;
  const scaleY = canvas.height / (window.devicePixelRatio || 1) / rect.height;
  const x = (e.clientX-rect.left) * scaleX / MM_PX;
  const y = (e.clientY-rect.top) * scaleY / MM_PX;

  const group = trackGroupBounds();
  if(group && x >= group.x && x <= group.x + group.w && y >= group.y && y <= group.y + group.h){
    dragState = { mode: 'trackGroup', startX: x, startY: y,
      members: selectedTrackLayers().filter(layer => !layer.locked).map(layer => ({ layer, x: layer.x, y: layer.y })) };
    return;
  }
  selectedTrackGroup = null;
  if(imageCropLayerId && selectedLayer()?.id === imageCropLayerId){
    const layer = selectedLayer();
    const corner = hitImageCropHandle(x, y, layer);
    if(corner){
      dragState = { mode: 'crop', corner, layer };
      e.preventDefault();
    }
    return;
  }

  // Check if we're clicking a handle on the selected layer
  if(selectedLayerId){
    const layer = selectedLayer();
    if(layer){
      const handle = hitHandle(x, y, layer);
      if(handle === 'rotate'){
            dragState = {
          mode: 'rotate',
          handle: 'rotate',
          layer,
          startX: x,
          startY: y,
          origRotation: layer.rotation || 0
        };
        return;
      }
      if(handle){
            dragState = {
          mode: 'resize',
          handle,
          startX: x, startY: y,
          origX: layer.x, origY: layer.y,
          origSize: layer.size || 5,
          origW: layer.w, origH: layer.h,
          origCropBaseSize: layer.cropBaseSize ? { ...layer.cropBaseSize } : null,
          origR: layer.r,
          origMaxW: layer.maxW || 40,
          center: layerVisualCenter(layer),
          layer
        };
        return;
      }
    }
  }

  // Locked items can be selected, so they can be unlocked, but only where nothing movable is above or below them.
  const hit = hitTest(x,y) || hitTest(x,y,true);
  if(hit && hit.id !== _inlineEditLayerId) closeInlineEdit();
  if(hit?.locked){
    selectedLayerId = hit.id;
    dragState = { mode: 'locked', startX: x, startY: y, historySaved: true };
    window.clearFontPanel?.();
    window.syncImageControls?.();
  } else if(hit){
    selectedLayerId = hit.id;
    dragState = { mode:'move', startX:x, startY:y, origX:hit.x, origY:hit.y };
    centerAlignmentGuides = { vertical: [], horizontal: [] };
    // Sync font panel to this layer
    if(window.syncFontPanelToLayer) window.syncFontPanelToLayer(hit);
    if(window.syncImageControls) window.syncImageControls();
    const tab = { text: 'text', wraptext: 'text', image: 'artwork' }[hit.type] || 'extras';
    window.followSelection(tab);
  } else {
    selectedLayerId = null;
    centerAlignmentGuides = { vertical: [], horizontal: [] };
    if(window.clearFontPanel) window.clearFontPanel();
    if(window.syncImageControls) window.syncImageControls();
    closeInlineEdit();
  }
  render();
  updateLayerToolbar();
});

stage.addEventListener('dblclick', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / (window.devicePixelRatio || 1) / rect.width;
  const scaleY = canvas.height / (window.devicePixelRatio || 1) / rect.height;
  const x = (e.clientX - rect.left) * scaleX / MM_PX;
  const y = (e.clientY - rect.top) * scaleY / MM_PX;
  const hit = hitTest(x, y);
  if(hit && (hit.type === 'text' || hit.type === 'wraptext' || hit.type === 'barcode')){
    selectedLayerId = hit.id;
    if(window.syncFontPanelToLayer) window.syncFontPanelToLayer(hit);
    if(window.syncImageControls) window.syncImageControls();
    render();
    updateLayerToolbar();
    openInlineEdit(hit, e);
  }
});

stage.addEventListener('pointermove', (e)=>{
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / (window.devicePixelRatio || 1) / rect.width;
  const scaleY = canvas.height / (window.devicePixelRatio || 1) / rect.height;
  const x = (e.clientX-rect.left) * scaleX / MM_PX;
  const y = (e.clientY-rect.top) * scaleY / MM_PX;
  const layer = selectedLayer();
  if(!layer){
    if(!dragState) stage.style.cursor = hitTest(x,y) ? 'move' : hitTest(x,y,true) ? 'pointer' : 'default';
    return;
  }
  if(dragState?.mode === 'locked'){
    if(!dragState.told && Math.hypot(x-dragState.startX, y-dragState.startY) > 1){ dragState.told = true; refuseLocked(layer); }
    return;
  }
  if(['move', 'trackGroup'].includes(dragState?.mode) && !document.getElementById('freePlacementToggle').checked){
    if(!dragState.told && Math.hypot(x-dragState.startX, y-dragState.startY) > 1){
      dragState.told = true;
      notify('Moving items is turned off.', { label: 'Turn it on', run: () => { document.getElementById('freePlacementToggle').checked = true; window.projectHistory?.scheduleUpdate(); } });
    }
    return;
  }
  if(dragState && !dragState.toolbarHidden && Math.hypot(x-(dragState.startX ?? x), y-(dragState.startY ?? y)) > .2){ dragState.toolbarHidden = true; getLayerToolbar().style.display = 'none'; }

  if(dragState && !dragState.historySaved){
    if(dragState.startX !== undefined && Math.hypot(x-dragState.startX, y-dragState.startY) < 0.05) return;
    pushHistory();
    dragState.historySaved = true;
  }
  if(dragState?.mode === 'trackGroup'){
    let dx = x - dragState.startX, dy = y - dragState.startY;
    if(snapToGrid){ dx = Math.round(dx/gridSpacingMm)*gridSpacingMm; dy = Math.round(dy/gridSpacingMm)*gridSpacingMm; }
    dragState.members.forEach(member => { member.layer.x = member.x + dx; member.layer.y = member.y + dy; });
    render();
    return;
  }
  if(!dragState && trackGroupBounds()){
    const group = trackGroupBounds();
    stage.style.cursor = x >= group.x && x <= group.x + group.w && y >= group.y && y <= group.y + group.h ? 'move' : 'default';
    return;
  }
  if(dragState?.mode === 'crop' && cropDraft?.layerId === layer.id){
    const dx = x-layer.x, dy = y-layer.y;
    const angle = -(layer.rotation || 0)*Math.PI/180;
    const localX = dx*Math.cos(angle)-dy*Math.sin(angle);
    const localY = dx*Math.sin(angle)+dy*Math.cos(angle);
    const px = Math.max(0, Math.min(1, localX/layer.w+0.5));
    const py = Math.max(0, Math.min(1, localY/layer.h+0.5));
    const minSpan = Math.min(0.2, 8/Math.max(1, Math.min(layer.w, layer.h)));
    const corner = dragState.corner;
    if(corner.includes('l')) cropDraft.left = Math.min(px, cropDraft.right-minSpan);
    if(corner.includes('r')) cropDraft.right = Math.max(px, cropDraft.left+minSpan);
    if(corner.includes('t')) cropDraft.top = Math.min(py, cropDraft.bottom-minSpan);
    if(corner.includes('b')) cropDraft.bottom = Math.max(py, cropDraft.top+minSpan);
    cropDraft.left = Math.max(0, cropDraft.left);
    cropDraft.top = Math.max(0, cropDraft.top);
    cropDraft.right = Math.min(1, cropDraft.right);
    cropDraft.bottom = Math.min(1, cropDraft.bottom);
    render();
    return;
  }

  if(dragState?.mode === 'rotate'){
    // Turn by how far the pointer travelled around the anchor, so nothing jumps at the start.
    const turned = Math.atan2(y - layer.y, x - layer.x) - Math.atan2(dragState.startY - layer.y, dragState.startX - layer.x);
    let ang = dragState.origRotation + turned * 180 / Math.PI;
    while(ang > 180) ang -= 360;
    while(ang <= -180) ang += 360;
    // Snapping near cardinal angles
    if(Math.abs(ang) < 3) ang = 0;
    else if(Math.abs(ang - 90) < 3) ang = 90;
    else if(Math.abs(ang + 90) < 3) ang = -90;
    else if(Math.abs(ang - 180) < 3 || Math.abs(ang + 180) < 3) ang = 180;
    else if(Math.abs(ang - 45) < 3) ang = 45;
    else if(Math.abs(ang + 45) < 3) ang = -45;

    layer.rotation = Math.round(ang);

    if(layer.role === 'coverArt'){
      const rSlider = document.getElementById('artRotate');
      if(rSlider) rSlider.value = layer.rotation;
      const rVal = document.getElementById('artRotateVal');
      if(rVal) rVal.textContent = layer.rotation + '°';
    }
    render();
    return;
  }

  if(dragState?.mode === 'move'){
    const nextX = dragState.origX + (x-dragState.startX);
    const nextY = dragState.origY + (y-dragState.startY);
    layer.x = snapToGrid ? Math.round(nextX / gridSpacingMm) * gridSpacingMm : nextX;
    layer.y = snapToGrid ? Math.round(nextY / gridSpacingMm) * gridSpacingMm : nextY;
    const piece = currentPiece();
    centerAlignmentGuides = { vertical: [], horizontal: [] };
    if(showCenterAlignment){
      const visualCenter = layerVisualCenter(layer);
      const peerCenters = currentState().layers
        .filter(other => other.id !== layer.id && (other.opacity === undefined || other.opacity > 0))
        .map(layerVisualCenter);
      const verticalTargets = [piece.w / 2, ...peerCenters.map(center => center.x)];
      const horizontalTargets = [piece.h / 2, ...peerCenters.map(center => center.y)];
      const closestTarget = (current, targets) => targets
        .map(target => ({ target, distance: Math.abs(current - target) }))
        .filter(candidate => candidate.distance <= CENTER_SNAP_TOLERANCE_MM)
        .sort((a, b) => a.distance - b.distance)[0]?.target;
      const verticalTarget = closestTarget(visualCenter.x, verticalTargets);
      const horizontalTarget = closestTarget(visualCenter.y, horizontalTargets);
      if(verticalTarget !== undefined){
        layer.x += verticalTarget - visualCenter.x;
        centerAlignmentGuides.vertical = [verticalTarget * MM_PX];
      }
      if(horizontalTarget !== undefined){
        layer.y += horizontalTarget - visualCenter.y;
        centerAlignmentGuides.horizontal = [horizontalTarget * MM_PX];
      }
    }
    render();
  }

  if(dragState?.mode === 'resize'){
    const dx = x - dragState.startX;
    const dy = y - dragState.startY;
    const turn = (layer.rotation || 0)*Math.PI/180;
    const localDx = dx*Math.cos(turn) + dy*Math.sin(turn);
    const localDy = dy*Math.cos(turn) - dx*Math.sin(turn);
    const { center } = dragState;
    const scaleRatio = Math.hypot(x-center.x, y-center.y) /
      Math.max(1, Math.hypot(dragState.startX-center.x, dragState.startY-center.y));

    if(layer.type === 'text' || layer.type === 'wraptext'){
      const h = dragState.handle;
      if (layer.type === 'wraptext' && (h === 'rm' || h === 'lm')) {
        const dxSign = h === 'rm' ? 1 : -1;
        layer.maxW = Math.max(10, dragState.origMaxW + 2 * dxSign * localDx);
      } else {
        const newSize = Math.max(1, Math.min(30, dragState.origSize * scaleRatio));
        layer.size = Math.round(newSize * 10) / 10;
        layer.fitW = 0; layer.fitH = 0;
      }
    } else if(layer.type === 'image'){
      const h = dragState.handle;
      const aspect = (dragState.origW / dragState.origH) || 1;
      const angle = -(layer.rotation || 0)*Math.PI/180;
      const pointerX = (x-dragState.origX)*Math.cos(angle)-(y-dragState.origY)*Math.sin(angle);
      const pointerY = (x-dragState.origX)*Math.sin(angle)+(y-dragState.origY)*Math.cos(angle);
      const movesLeft = h.includes('l');
      const movesRight = h.includes('r');
      const movesTop = h.includes('t');
      const movesBottom = h.includes('b');
      const hasHorizontalHandle = movesLeft || movesRight;
      const hasVerticalHandle = movesTop || movesBottom;
      const anchorX = movesLeft ? dragState.origW/2 : -dragState.origW/2;
      const anchorY = movesTop ? dragState.origH/2 : -dragState.origH/2;
      const rawW = hasHorizontalHandle ? Math.max(3, Math.abs(pointerX-anchorX)) : dragState.origW;
      const rawH = hasVerticalHandle ? Math.max(3, Math.abs(pointerY-anchorY)) : dragState.origH;
      let newW = rawW, newH = rawH;
      if(!layer.freeTransform && hasHorizontalHandle && hasVerticalHandle){
        if(Math.abs(rawW-dragState.origW)/dragState.origW >= Math.abs(rawH-dragState.origH)/dragState.origH){
          newH = newW/aspect;
        } else {
          newW = newH*aspect;
        }
      }
      layer.w = Math.round(newW*10)/10;
      layer.h = Math.round(newH*10)/10;
      let centerLocalX = 0, centerLocalY = 0;
      if(hasHorizontalHandle) centerLocalX = (anchorX + (movesLeft ? anchorX-newW : anchorX+newW))/2;
      if(hasVerticalHandle) centerLocalY = (anchorY + (movesTop ? anchorY-newH : anchorY+newH))/2;
      const rotation = (layer.rotation || 0)*Math.PI/180;
      layer.x = dragState.origX + centerLocalX*Math.cos(rotation)-centerLocalY*Math.sin(rotation);
      layer.y = dragState.origY + centerLocalX*Math.sin(rotation)+centerLocalY*Math.cos(rotation);
      if(layer.cropBaseSize && dragState.origCropBaseSize){
        layer.cropBaseSize.w = dragState.origCropBaseSize.w * layer.w / dragState.origW;
        layer.cropBaseSize.h = dragState.origCropBaseSize.h * layer.h / dragState.origH;
      }
    } else if(['rect', 'barcode', 'line'].includes(layer.type)){
      // Resize along the layer's own axes, keeping the opposite edge in place.
      const h = dragState.handle;
      const sideX = h.includes('r') ? 1 : h.includes('l') ? -1 : 0;
      const sideY = layer.type === 'line' ? 0 : h.includes('b') ? 1 : h.includes('t') ? -1 : 0;
      let shiftX = 0, shiftY = 0;
      if(sideX){
        layer.w = Math.max(2, dragState.origW + sideX * localDx);
        shiftX = sideX * (layer.w - dragState.origW) / 2;
      }
      if(sideY){
        layer.h = Math.max(2, dragState.origH + sideY * localDy);
        shiftY = sideY * (layer.h - dragState.origH) / 2;
      }
      layer.x = dragState.origX + shiftX*Math.cos(turn) - shiftY*Math.sin(turn);
      layer.y = dragState.origY + shiftX*Math.sin(turn) + shiftY*Math.cos(turn);
    } else if(layer.type === 'circle'){
      layer.r = Math.max(1, dragState.origR * scaleRatio);
    }

    // Sync font panel if it's a text layer
    if(layer.type==='text' && window.syncFontPanelToLayer) window.syncFontPanelToLayer(layer);
    render();
  }

  // Update cursor based on handle hover
  if(!dragState){
    if(selectedLayerId){
      const layer = selectedLayer();
      if(layer){
        const handle = hitHandle(x, y, layer);
        if(handle){
          if(handle === 'rotate'){
            stage.style.cursor = 'grab';
            return;
          }
          const cursors = {tl:'nw-resize',tr:'ne-resize',bl:'sw-resize',br:'se-resize',tm:'n-resize',bm:'s-resize',lm:'w-resize',rm:'e-resize'};
          stage.style.cursor = cursors[handle] || 'default';
          return;
        }
      }
    }
    const hit = hitTest(x,y);
    stage.style.cursor = hit ? 'move' : hitTest(x,y,true) ? 'pointer' : 'default';
  }
});

stage.addEventListener('dblclick', (e)=>{
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / (window.devicePixelRatio || 1) / rect.width;
  const scaleY = canvas.height / (window.devicePixelRatio || 1) / rect.height;
  const x = (e.clientX-rect.left) * scaleX / MM_PX;
  const y = (e.clientY-rect.top) * scaleY / MM_PX;

  const hit = hitTest(x, y);
  // The editor for these types is opened by the handler above.
  if(hit && ['text', 'wraptext', 'barcode'].includes(hit.type)) return;

  if(selectedLayer()?.locked) return;
  // Double-click on anything => reset rotation
  if(selectedLayerId){
    const layer = selectedLayer();
    if(layer){
      const handle = hitHandle(x, y, layer);
      if(handle === 'rotate' || layer.rotation !== 0){
        layer.rotation = 0;
        if(layer.role === 'coverArt'){
          const rSlider = document.getElementById('artRotate');
          if(rSlider) rSlider.value = 0;
          const rVal = document.getElementById('artRotateVal');
          if(rVal) rVal.textContent = '0°';
        }
        if(window.syncImageControls) window.syncImageControls();
        render();
        return;
      }
    }
  }
  if(hit && hit.rotation !== 0){
    hit.rotation = 0;
    if(hit.role === 'coverArt'){
      const rSlider = document.getElementById('artRotate');
      if(rSlider) rSlider.value = 0;
      const rVal = document.getElementById('artRotateVal');
      if(rVal) rVal.textContent = '0°';
    }
    if(window.syncImageControls) window.syncImageControls();
    render();
  }
});

function endDrag(){
  dragState = null;
  const hadCenterGuide = centerAlignmentGuides.vertical.length > 0 || centerAlignmentGuides.horizontal.length > 0;
  centerAlignmentGuides = { vertical: [], horizontal: [] };
  stage.style.cursor = 'default';
  if(hadCenterGuide) render();
  if(window.syncImageControls) window.syncImageControls();
  updateLayerToolbar();
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

// ── Delete selected layer with Delete/Backspace key ──────────────────────────
document.addEventListener('keydown', (e) => {
  // Don't intercept when typing in an input/textarea
  const tag = document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId) {
    e.preventDefault();
    deleteSelectedLayer();
  }
  // Escape to deselect
  if (e.key === 'Escape') {
    if(imageCropLayerId) cancelImageCrop();
    selectedLayerId = null;
    closeInlineEdit();
    if (window.clearFontPanel) window.clearFontPanel();
    if(window.syncImageControls) window.syncImageControls();
    render();
    updateLayerToolbar();
  }
});

// Says why nothing happened, and offers the way out.
function refuseLocked(layer){
  if(!layer?.locked) return false;
  window.notify?.('This item is locked.', { label: 'Unlock', run: () => { if(layer.locked) toggleLayerLock(layer); } });
  return true;
}
window.refuseLocked = refuseLocked;
function toggleLayerLock(layer = selectedLayer()){
  if(!layer) return;
  pushHistory();
  layer.locked = !layer.locked;
  if(layer.locked) closeInlineEdit();
  render();
  window.syncImageControls?.();
  updateLayerToolbar();
}
window.toggleLayerLock = toggleLayerLock;

function deleteSelectedLayer(){
  if(!selectedLayerId) return;
  if(!selectedTrackLayers().length && refuseLocked(selectedLayer())) return;
  pushHistory();
  const pieceState = currentState();
  const removed = selectedTrackLayers().length ? selectedTrackLayers() : [selectedLayer()].filter(Boolean);
  pieceState.deletedLayers ||= [];
  pieceState.deletedDynamicKeys ||= [];
  removed.forEach(layer => {
    const { _img, ...savedLayer } = layer;
    pieceState.deletedLayers.push({ layer: structuredClone(savedLayer), index: pieceState.layers.indexOf(layer) });
    const key = layer.dynamicKey || layer.role;
    if(key && !pieceState.deletedDynamicKeys.includes(key)) pieceState.deletedDynamicKeys.push(key);
  });
  const ids = new Set(removed.map(layer => layer.id));
  pieceState.layers = pieceState.layers.filter(layer => !ids.has(layer.id));
  selectedTrackGroup = null;
  selectedLayerId = null;
  closeInlineEdit();
  if(window.clearFontPanel) window.clearFontPanel();
  if(window.syncImageControls) window.syncImageControls();
  render();
  updateLayerToolbar();
  window.notify?.(removed.length > 1 ? 'Track list deleted' : 'Deleted', { label: 'Undo', run: undo });
}

// ── Floating Layer Toolbar ───────────────────────────────────────────────────
// Sits beside the card, never on it, so every item stays within reach.
const TOOL_ICONS = {
  edit: 'M3 17.2V21h3.8L17.8 9.9l-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z',
  copy: 'M16 1H4a2 2 0 0 0-2 2v14h2V3h12zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11z',
  center: 'M11 2h2v4h5v4h-5v4h7v4h-7v4h-2v-4H4v-4h7v-4H6V6h5z',
  front: 'M12 3l9 7-9 7-9-7zm-7.4 10.7L12 19.5l7.4-5.8L21 15l-9 7-9-7z',
  back: 'M12 21l-9-7 9-7 9 7zm7.4-10.7L12 4.5l-7.4 5.8L3 9l9-7 9 7z',
  lock: 'M18 9H9V7a3 3 0 0 1 5.8-1h2.1A5 5 0 0 0 7 7v2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zm0 11H6v-9h12z',
  unlock: 'M18 9h-1V7A5 5 0 0 0 7 7v2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM9 7a3 3 0 0 1 6 0v2H9z',
  remove: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM8 9h8v10H8zm7.5-5l-1-1h-5l-1 1H5v2h14V4z'
};
let _layerToolbar = null;
function getLayerToolbar(){
  if(_layerToolbar) return _layerToolbar;
  _layerToolbar = document.createElement('div');
  _layerToolbar.id = 'layerToolbar';
  _layerToolbar.setAttribute('role', 'toolbar');
  _layerToolbar.setAttribute('aria-label', 'Selected item');
  _layerToolbar.style.display = 'none';
  const swatch = (key, label) => {
    const wrap = document.createElement('label'), input = document.createElement('input');
    wrap.className = 'layer-swatch';
    wrap.dataset.tool = key;
    wrap.title = label;
    input.type = 'color';
    input.setAttribute('aria-label', label);
    let started = false;
    input.addEventListener('input', () => {
      const layer = selectedLayer();
      if(!layer) return;
      if(!started){ pushHistory(); started = true; }
      if(key === 'color'){ layer.color = input.value; window.syncFontPanelToLayer?.(layer); }
      else window.setShapeLook(layer, key === 'fill' ? { fillOn: true, fill: input.value } : { strokeOn: true, stroke: input.value });
      render();
      updateLayerToolbar();
    });
    input.addEventListener('change', () => { started = false; });
    wrap.append(input, Object.assign(document.createElement('span'), { textContent: label }));
    _layerToolbar.append(wrap);
  };
  swatch('color', 'Color'); swatch('fill', 'Fill'); swatch('stroke', 'Outline');
  const tool = (key, label, run, text) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = text ? 'layer-tool wide' : 'layer-tool';
    button.dataset.tool = key;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = `<svg class="icon" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${TOOL_ICONS[key]}"/></svg>`;
    if(text) button.append(text);
    button.addEventListener('click', run);
    _layerToolbar.append(button);
  };
  tool('edit', 'Edit', () => { const layer = selectedLayer(); if(layer) openInlineEdit(layer, null); }, 'Edit');
  tool('copy', 'Duplicate', () => duplicateSelectedLayer());
  tool('center', 'Center', () => centerSelectedLayer());
  tool('front', 'Bring forward', () => stepSelectedLayer(1));
  tool('back', 'Send back', () => stepSelectedLayer(-1));
  tool('lock', 'Lock in place', () => toggleLayerLock());
  tool('unlock', 'Unlock', () => toggleLayerLock(), 'Unlock');
  tool('remove', 'Delete', () => deleteSelectedLayer());
  document.body.append(_layerToolbar);
  stage.addEventListener('scroll', () => updateLayerToolbar(), { passive: true });
  addEventListener('resize', () => updateLayerToolbar());
  new ResizeObserver(() => updateLayerToolbar()).observe(stage);
  return _layerToolbar;
}

// Item and work area on screen, in window pixels. Rotation is taken into account.
function layerScreenBox(layer){
  const card = canvas.getBoundingClientRect(), piece = currentPiece(), b = layerBounds(layer), center = layerVisualCenter(layer);
  const angle = (layer.rotation || 0) * Math.PI / 180, scale = card.width / piece.w;
  const halfW = (Math.abs(b.w * Math.cos(angle)) + Math.abs(b.h * Math.sin(angle))) / 2 * scale, halfH = (Math.abs(b.w * Math.sin(angle)) + Math.abs(b.h * Math.cos(angle))) / 2 * scale;
  const x = card.left + center.x * scale, y = card.top + center.y * scale, area = stage.getBoundingClientRect();
  return { card, area, x, top: y - halfH, bottom: y + halfH };
}
const between = (low, value, high) => Math.max(low, Math.min(value, high));

function updateLayerToolbar(){
  const bar = getLayerToolbar(), layer = selectedLayer();
  if(!layer || layer.hidden || selectedTrackLayers().length || imageCropLayerId || dragState?.toolbarHidden){
    bar.style.display = 'none';
    return;
  }
  const isText = ['text', 'wraptext'].includes(layer.type), isShape = ['rect', 'circle', 'line'].includes(layer.type);
  const shown = layer.locked ? { unlock: true } : {
    color: isText, fill: isShape && layer.type !== 'line', stroke: isShape, edit: isText || layer.type === 'barcode',
    copy: true, center: true, front: true, back: true, lock: true, remove: true
  };
  bar.querySelectorAll('[data-tool]').forEach(tool => { tool.hidden = !shown[tool.dataset.tool]; });
  const paint = (key, color, on = true) => {
    const wrap = bar.querySelector(`[data-tool="${key}"]`), input = wrap.querySelector('input');
    if(/^#[0-9a-f]{6}$/i.test(color || '')) input.value = color;
    wrap.classList.toggle('off', !on);
  };
  if(isText) paint('color', layer.color);
  if(isShape){
    const look = window.shapeLook(layer);
    paint('fill', look.fill, look.fillOn); paint('stroke', look.stroke, look.strokeOn);
    bar.querySelector('[data-tool="stroke"] span').textContent = layer.type === 'line' ? 'Color' : 'Outline';
  }
  bar.style.display = 'flex';
  const { card, area, x, top, bottom } = layerScreenBox(layer), w = bar.offsetWidth, h = bar.offsetHeight, gap = 8;
  const floor = Math.max(area.bottom, document.querySelector('.dock').getBoundingClientRect().top), ceiling = area.top;
  let y;
  if(card.top - gap - h >= ceiling) y = card.top - gap - h;
  else if(card.bottom + gap + h <= floor + 4) y = card.bottom + gap;
  else if(top - h - 34 >= ceiling) y = top - h - 34;
  else if(bottom + 34 + h <= floor) y = bottom + 34;
  else y = floor - h - 4;
  bar.style.left = `${between(8, x - w / 2, Math.max(8, Math.min(innerWidth, area.right) - w - 8))}px`;
  bar.style.top = `${y}px`;
}

// ── Inline Edit Popovers ──────────────────────────────────────────────────────
let _inlineEditEl = null;
let _inlineEditLayerId = null;

function openInlineEdit(layer, pointerEvent){
  if(refuseLocked(layer)) return;
  selectedTrackGroup = null;
  closeInlineEdit();
  if(layer.type === 'barcode'){ window.editBarcode(layer); return; }
  _inlineEditLayerId = layer.id;

  const box = document.createElement('div');
  box.id = 'inlineTextEdit';
  const area = document.createElement('textarea');
  area.value = layer.text || '';
  area.rows = Math.min(8, Math.max(2, (layer.text || '').split('\n').length));
  area.setAttribute('aria-label', 'Text');
  let started = false;
  area.addEventListener('input', () => {
    const target = currentState().layers.find(item => item.id === _inlineEditLayerId);
    if(!target) return;
    if(!started){ pushHistory(); started = true; }
    target.text = area.value;
    if(/[\u0D00-\u0D7F]/.test(area.value)){ target.font = 'malayalam'; window.syncFontPanelToLayer?.(target); }
    target.isCustom = true;
    render();
    window.syncLabelControlsFromCanvas?.();
  });
  const done = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn primary', textContent: 'Done' });
  done.addEventListener('click', closeInlineEdit);
  box.append(area, done);
  document.body.append(box);
  _inlineEditEl = box;
  const place = layerScreenBox(layer), h = box.offsetHeight, w = box.offsetWidth;
  const y = place.top - h - 12 >= place.area.top ? place.top - h - 12 : place.bottom + 12 + h <= innerHeight - 8 ? place.bottom + 12 : place.area.top + 8;
  box.style.left = `${between(8, place.x - w / 2, innerWidth - w - 8)}px`;
  box.style.top = `${y}px`;
  area.focus(); area.select();
}

function closeInlineEdit(){
  if(_inlineEditEl){ _inlineEditEl.remove(); _inlineEditEl = null; }
  _inlineEditLayerId = null;
}

// Web fonts arrive after the first paint; redraw so the canvas does not keep fallback glyphs.
document.fonts.addEventListener('loadingdone', render);

window.render = render;
window.deleteSelectedLayer = deleteSelectedLayer;

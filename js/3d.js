// Compact Audio Cassette (Philips IEC 60094 / ISO 1134) & Norelco Jewel Case 3D Preview
const PREVIEW_SCALE = 0.1; // 1 mm = 0.1 Three.js units

// Authentic real-world dimensions (mm)
const CASSETTE_MM = {
  width: 100.4,
  height: 63.8,
  bodyDepth: 8.8,
  trapezoidDepth: 12.0,
  trapezoidBottomW: 58.0,
  trapezoidTopW: 68.0,
  trapezoidH: 12.0, // physically accurate tape head height
  labelW: 89.0,
  labelH: 45.0,
  labelCenterY: 3.0, // Offset 3.0 mm up from center, matches JCardMaker 25.5mm hole position
  reelDistance: 44.0, // Center-to-center distance between reel holes (±22 mm)
  holeRadius: 4.5 // Radius of reel holes (9 mm diameter)
};

const CASSETTE = {
  width: CASSETTE_MM.width * PREVIEW_SCALE,
  height: CASSETTE_MM.height * PREVIEW_SCALE,
  depth: CASSETTE_MM.trapezoidDepth * PREVIEW_SCALE,
  bodyDepth: CASSETTE_MM.bodyDepth * PREVIEW_SCALE,
  labelW: CASSETTE_MM.labelW * PREVIEW_SCALE,
  labelH: CASSETTE_MM.labelH * PREVIEW_SCALE,
  labelCenterY: CASSETTE_MM.labelCenterY * PREVIEW_SCALE
};

// Standard Norelco Cassette Jewel Box dimensions (mm)
const CASE_MM = {
  width: 70.0,
  height: 110.0,
  depth: 16.5
};

const JCASE = {
  width: CASE_MM.width * PREVIEW_SCALE,
  height: CASE_MM.height * PREVIEW_SCALE,
  depth: CASE_MM.depth * PREVIEW_SCALE
};

const CAMERA_FOV = 34;

let renderer3d = null;
let scene3d = null;
let camera3d = null;
let product3d = null;
let rotatingProduct3d = null;
let animationFrame3d = null;
let inputController3d = null;
let buildVersion3d = 0;
let isDragging3d = false;
let dragMode3d = 'rotate';
let displayMode3d = 'cassette';
const CASE_MODES_3D = new Set(['closed-case']);
let lastPointer3d = { x: 0, y: 0 };
let rotation3d = { x: -0.08, y: 0.04 };
let targetRotation3d = { x: -0.08, y: 0.04 };
let position3d = { x: 0, y: 0 };
let targetPosition3d = { x: 0, y: 0 };
let zoom3d = 42;
let targetDistance3d = 16;
let baseDistance3d = 20;
let autoRotate3d = false;
let activeSide3d = 'A';
let labelArtworkVisible3d = true;
let tapeWindowVisible3d = true;
let tapePlaying3d = false;
let spinningReels3d = [];
let studioEnvironment3d = null;
let lastFrameTime3d = 0;

// ── 2D Canvas Helpers for Textures ──────────────────────────────────────────

function makeLabelCanvas(pieceId) {
  const piece = PIECES.find(item => item.id === pieceId);
  if (!piece || typeof renderPieceToCanvas !== 'function') {
    throw new Error(`Cannot render cassette label "${pieceId}".`);
  }
  const canvas = renderPieceToCanvas(pieceId, 400);
  const context = canvas.getContext('2d');
  if (!context) throw new Error(`Could not prepare the "${pieceId}" label texture.`);
  if (tapeWindowVisible3d && piece.reelWindow) {
    // The dashed guide in the editor marks this opening.
    const scale = canvas.width / piece.w, { x, y, w, h } = piece.reelWindow, radius = h / 2;
    context.save();
    context.globalCompositeOperation = 'destination-out';
    context.beginPath();
    context.arc((x - w / 2 + radius) * scale, y * scale, radius * scale, Math.PI / 2, Math.PI * 1.5);
    context.arc((x + w / 2 - radius) * scale, y * scale, radius * scale, -Math.PI / 2, Math.PI / 2);
    context.fill();
    context.restore();
  }

  return canvas;
}

function makeLabelTexture(pieceId, isBack = false) {
  const canvas = makeLabelCanvas(pieceId);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = Math.min(renderer3d ? renderer3d.capabilities.getMaxAnisotropy() : 4, 16);
  texture.needsUpdate = true;
  return texture;
}

function makeJcardFrontCanvas() {
  const source = renderPieceToCanvas('jcard', 400);
  const canvas = document.createElement('canvas');
  const sourceX = Math.round(((JCARD_FLAP_W + JCARD_SPINE_W) / JCARD_W) * source.width);
  const sourceWidth = Math.round((JCARD_FRONT_W / JCARD_W) * source.width);
  canvas.width = sourceWidth;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare J-card front cover texture.');
  context.drawImage(source, sourceX, 0, sourceWidth, source.height, 0, 0, sourceWidth, source.height);
  return canvas;
}

function makeJcardSpineCanvas() {
  const source = renderPieceToCanvas('jcard', 400);
  const canvas = document.createElement('canvas');
  const sourceX = Math.round((JCARD_FLAP_W / JCARD_W) * source.width);
  const sourceWidth = Math.round((JCARD_SPINE_W / JCARD_W) * source.width);
  canvas.width = sourceWidth;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare J-card spine texture.');
  context.drawImage(source, sourceX, 0, sourceWidth, source.height, 0, 0, sourceWidth, source.height);
  return canvas;
}

function makeJcardFlapCanvas() {
  const source = renderPieceToCanvas('jcard', 400);
  const canvas = document.createElement('canvas');
  const sourceWidth = Math.round((JCARD_FLAP_W / JCARD_W) * source.width);
  canvas.width = sourceWidth;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare J-card flap texture.');
  context.drawImage(source, 0, 0, sourceWidth, source.height, 0, 0, sourceWidth, source.height);
  return canvas;
}

function makeCanvasTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = Math.min(renderer3d ? renderer3d.capabilities.getMaxAnisotropy() : 4, 16);
  texture.needsUpdate = true;
  return texture;
}

// Fine molded or paper grain, used as a bump map so highlights break up naturally.
function makeGrainTexture(size, strength, repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(size, size);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = 128 + (Math.random() - 0.5) * strength;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    pixels.data[i + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  return texture;
}

function makeLabelMaterial(texture) {
  return new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.4,
    roughness: 0.62,
    metalness: 0,
    envMapIntensity: 0.9,
    bumpMap: makeGrainTexture(256, 90, 5),
    bumpScale: 0.0012,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
}

// Clear plastic: a faint tint plus an additive layer that carries only the reflections,
// so highlights stay bright however transparent the plastic is.
function addClearPlastic(group, geometry, { tint = 0xdfe9ec, opacity = 0.07, position = [0, 0, 0], rotation = [0, 0, 0], roughness = 0.04 } = {}) {
  const body = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: tint, roughness: 0.3, transparent: true, opacity, depthWrite: false, envMapIntensity: 0.9
  }));
  const gloss = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
    color: 0x000000, roughness, metalness: 0, clearcoat: 1, clearcoatRoughness: roughness, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.55
  }));
  [body, gloss].forEach((mesh, index) => {
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.renderOrder = 20 + index;
    group.add(mesh);
  });
}

function extrude(shape, depth, bevel = 0, curveSegments = 40) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSegments: 4, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, curveSegments
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

// ── Cassette Geometry Builder ───────────────────────────────────────────────

function createRoundedRectShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(r, w / 2, h / 2);
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius);
  shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function circlePath(x, y, radius) {
  const path = new THREE.Path();
  path.absarc(x, y, radius, 0, Math.PI * 2, true);
  return path;
}

function pillPath(width, height) {
  const path = new THREE.Path(), radius = height / 2;
  path.absarc(-width / 2 + radius, 0, radius, Math.PI * 1.5, Math.PI / 2, true);
  path.absarc(width / 2 - radius, 0, radius, Math.PI / 2, -Math.PI / 2, true);
  path.closePath();
  return path;
}

// Wound tape seen from the side: hundreds of layers read as fine concentric rings.
function makeTapeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const context = canvas.getContext('2d');
  context.fillStyle = '#2b1a11';
  context.fillRect(0, 0, 1024, 1024);
  for (let radius = 100; radius < 512; radius += 1.6) {
    const shade = 26 + Math.random() * 26;
    context.strokeStyle = `rgb(${shade * 1.35}, ${shade * 0.85}, ${shade * 0.6})`;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(512, 512, radius, 0, Math.PI * 2);
    context.stroke();
  }
  return makeCanvasTexture(canvas);
}

function buildCassette3d({ interactive = true } = {}) {
  const group = new THREE.Group();
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const plastic = new THREE.MeshPhysicalMaterial({
    color: 0x0c0d0f, roughness: 0.58, metalness: 0, reflectivity: 0.32, envMapIntensity: 0.5,
    bumpMap: makeGrainTexture(256, 110, 1.6), bumpScale: 0.0015
  });
  const smoothPlastic = new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.28, clearcoat: 0.4, clearcoatRoughness: 0.2 });
  const inner = new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.9, side: THREE.DoubleSide });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc3c8ce, roughness: 0.24, metalness: 1 });
  const hubPlastic = new THREE.MeshPhysicalMaterial({ color: 0xf1f0ea, roughness: 0.36, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  const tapeSide = new THREE.MeshStandardMaterial({ map: makeTapeTexture(), roughness: 0.34, metalness: 0.15 });
  const tapeFace = new THREE.MeshStandardMaterial({ color: 0x3a2115, roughness: 0.16, metalness: 0.25 });
  const felt = new THREE.MeshStandardMaterial({ color: 0xb98d5a, roughness: 1 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xc98a55, roughness: 0.3, metalness: 1 });

  const width = CASSETTE.width, height = CASSETTE.height, depth = CASSETTE.bodyDepth;
  const plate = 0.16, bottom = -height / 2, corner = 0.28;
  const reelX = CASSETTE_MM.reelDistance / 2 * PREVIEW_SCALE, holeRadius = CASSETTE_MM.holeRadius * PREVIEW_SCALE;

  // Two molded halves: face plates with reel holes and a tape window.
  const face = createRoundedRectShape(width, height, corner);
  face.holes.push(circlePath(-reelX, 0, holeRadius), circlePath(reelX, 0, holeRadius), pillPath(1.5, 0.58));
  const faceGeometry = extrude(face, plate - 0.05, 0.025);
  [-1, 1].forEach(side => add(faceGeometry, plastic, 0, 0, side * (depth / 2 - plate / 2)));

  // Side walls, open along the head area at the bottom. The gap between halves is the seam.
  const gap = 2.75, thick = 0.15, x = width / 2, y = height / 2, ix = x - thick, iy = y - thick, ic = corner - thick * 0.6;
  const wall = new THREE.Shape();
  wall.moveTo(gap, -y); wall.lineTo(x - corner, -y); wall.quadraticCurveTo(x, -y, x, -y + corner);
  wall.lineTo(x, y - corner); wall.quadraticCurveTo(x, y, x - corner, y);
  wall.lineTo(-x + corner, y); wall.quadraticCurveTo(-x, y, -x, y - corner);
  wall.lineTo(-x, -y + corner); wall.quadraticCurveTo(-x, -y, -x + corner, -y);
  wall.lineTo(-gap, -y); wall.lineTo(-gap, -iy); wall.lineTo(-ix + ic, -iy);
  wall.quadraticCurveTo(-ix, -iy, -ix, -iy + ic); wall.lineTo(-ix, iy - ic); wall.quadraticCurveTo(-ix, iy, -ix + ic, iy);
  wall.lineTo(ix - ic, iy); wall.quadraticCurveTo(ix, iy, ix, iy - ic); wall.lineTo(ix, -iy + ic);
  wall.quadraticCurveTo(ix, -iy, ix - ic, -iy); wall.lineTo(gap, -iy); wall.closePath();
  const half = depth / 2 - plate + 0.03;
  const wallGeometry = extrude(wall, half - 0.03, 0.008, 12);
  [-1, 1].forEach(side => add(wallGeometry, plastic, 0, 0, side * (half / 2 + 0.004)));
  add(extrude(wall, 0.05, 0, 12), inner).scale.set(0.997, 0.997, 1);

  // Raised head block with its capstan and locating holes.
  const blockHeight = CASSETTE_MM.trapezoidH * PREVIEW_SCALE, half1 = CASSETTE_MM.trapezoidBottomW * PREVIEW_SCALE / 2, half2 = CASSETTE_MM.trapezoidTopW * PREVIEW_SCALE / 2;
  const block = new THREE.Shape();
  block.moveTo(-half2, bottom + 0.02); block.lineTo(half2, bottom + 0.02); block.lineTo(half1, bottom + blockHeight); block.lineTo(-half1, bottom + blockHeight); block.closePath();
  [-2.35, 2.35].forEach(px => block.holes.push(circlePath(px, bottom + 0.36, 0.17)));
  [-1.2, 1.2].forEach(px => {
    const square = new THREE.Path();
    square.moveTo(px - 0.17, bottom + 0.28); square.lineTo(px - 0.17, bottom + 0.62); square.lineTo(px + 0.17, bottom + 0.62); square.lineTo(px + 0.17, bottom + 0.28); square.closePath();
    block.holes.push(square);
  });
  const blockDepth = (CASSETTE.depth - depth) / 2 + 0.05;
  const blockGeometry = extrude(block, blockDepth - 0.05, 0.025);
  [-1, 1].forEach(side => add(blockGeometry, plastic, 0, 0, side * (depth / 2 + blockDepth / 2 - 0.05)));
  // Dark lining behind the openings.
  [-1, 1].forEach(side => add(new THREE.PlaneGeometry(5.6, 0.9), inner, 0, bottom + 0.5, side * (depth / 2 - plate - 0.01)));
  add(new THREE.BoxGeometry(5.5, 0.03, depth - plate * 2), inner, 0, bottom + 0.75, 0);

  // Tape crossing the head opening, with pressure pad and guide rollers.
  add(new THREE.BoxGeometry(8.4, 0.012, 0.38), tapeFace, 0, bottom + 0.1, 0);
  add(new THREE.BoxGeometry(1.7, 0.02, 0.3), copper, 0, bottom + 0.24, 0);
  add(new THREE.BoxGeometry(0.5, 0.1, 0.3), felt, 0, bottom + 0.17, 0);
  [-1, 1].forEach(side => {
    const roller = add(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 28), hubPlastic, side * 4.35, bottom + 0.36, 0);
    roller.rotation.x = Math.PI / 2;
  });

  // Hubs with six drive teeth and the wound tape around them.
  const hub = new THREE.Shape();
  hub.absarc(0, 0, 1.08, 0, Math.PI * 2, false);
  const teeth = new THREE.Path();
  const inside = 0.43, tip = 0.3, points = [];
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3, spread = 0.1, polar = (radius, a) => new THREE.Vector2(radius * Math.cos(a), radius * Math.sin(a));
    points.push(polar(tip, angle - spread * 0.8), polar(tip, angle + spread * 0.8), polar(inside, angle + spread * 1.25));
    for (let step = 1; step < 7; step++) points.push(polar(inside, angle + spread * 1.25 + step / 7 * (Math.PI / 3 - spread * 2.5)));
    points.push(polar(inside, angle + Math.PI / 3 - spread * 1.25));
  }
  teeth.setFromPoints(points.reverse());
  hub.holes.push(teeth);
  const hubGeometry = extrude(hub, 0.42, 0.012);
  [[-reelX, 2.16, 0.2], [reelX, 1.34, 0.75]].forEach(([px, radius, angle]) => {
    const reel = new THREE.Group();
    const hubMesh = new THREE.Mesh(hubGeometry, hubPlastic);
    const ring = new THREE.Shape();
    ring.absarc(0, 0, radius, 0, Math.PI * 2, false);
    ring.holes.push(circlePath(0, 0, 1.08));
    const pack = extrude(ring, 0.38, 0, 96), uv = pack.attributes.uv, position = pack.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + position.getX(i) / 4.4, 0.5 + position.getY(i) / 4.4);
    const packMesh = new THREE.Mesh(pack, [tapeSide, tapeFace]);
    hubMesh.castShadow = hubMesh.receiveShadow = packMesh.castShadow = packMesh.receiveShadow = true;
    reel.add(hubMesh, packMesh);
    reel.position.set(px, 0, 0);
    reel.rotation.z = angle;
    group.add(reel);
    if (interactive) spinningReels3d.push(reel);
  });
  // The hidden far wall of the window stays dark.
  const windowPane = new THREE.PlaneGeometry(1.5, 0.58);
  [-1, 1].forEach(side => addClearPlastic(group, windowPane, { position: [0, 0, side * (depth / 2 - 0.05)], rotation: [0, side < 0 ? Math.PI : 0, 0], tint: 0x9fb0b8, opacity: 0.12 }));

  // Five recessed screws per side.
  const cross = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6, metalness: 0.6 });
  const head = new THREE.SphereGeometry(0.15, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  head.scale(1, 0.32, 1); head.rotateX(Math.PI / 2);
  const recess = new THREE.RingGeometry(0.145, 0.2, 32), slot = new THREE.BoxGeometry(0.15, 0.032, 0.02), slot2 = new THREE.BoxGeometry(0.032, 0.15, 0.02);
  [[-x + 0.36, y - 0.33], [x - 0.36, y - 0.33], [-x + 0.36, -y + 0.42], [x - 0.36, -y + 0.42], [0, -y + 0.98]].forEach(([px, py], index) => [-1, 1].forEach(side => {
    const screw = new THREE.Group(), base = index === 4 ? CASSETTE.depth / 2 : depth / 2;
    [[recess, inner, 0.002], [head, steel, 0.001], [slot, cross, 0.042], [slot2, cross, 0.042]].forEach(([geometry, material, z]) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.z = z;
      screw.add(mesh);
    });
    screw.position.set(px, py, side * base);
    if (side < 0) screw.rotation.y = Math.PI;
    screw.rotation.z = 0.4 + px * 1.7;
    group.add(screw);
  }));

  // Record-protect tabs and grip ribs.
  [-1, 1].forEach(side => add(new THREE.BoxGeometry(0.55, 0.05, 0.3), inner, side * 4.1, y - 0.018, 0.12));
  [-1, 1].forEach(side => { for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.02, 0.05, depth * 0.78), smoothPlastic, side * (x + 0.002), -0.5 + i * 0.2, 0); });

  // Paper labels.
  const labelGeometry = new THREE.PlaneGeometry(CASSETTE.labelW, CASSETTE.labelH);
  [['frontLabel', 'label-a', 1], ['backLabel', 'label-b', -1]].forEach(([name, pieceId, side]) => {
    const label = new THREE.Mesh(labelGeometry, makeLabelMaterial(makeLabelTexture(pieceId)));
    label.name = name;
    label.position.set(0, CASSETTE.labelCenterY, side * (depth / 2 + 0.006));
    if (side < 0) label.rotation.y = Math.PI;
    label.receiveShadow = true;
    label.visible = labelArtworkVisible3d;
    group.add(label);
  });
  return group;
}

// ── Closed Norelco Jewel Case Builder ───────────────────────────────────────

function buildClosedCase3d() {
  const group = new THREE.Group();
  const width = JCASE.width, height = JCASE.height, depth = JCASE.depth, wall = 0.11, corner = 0.12;

  // Folded J-card: cover, spine and back flap as thin sheets of card stock.
  const cardHeight = JCARD_H * PREVIEW_SCALE, frontW = JCARD_FRONT_W * PREVIEW_SCALE, spineW = JCARD_SPINE_W * PREVIEW_SCALE, flapW = JCARD_FLAP_W * PREVIEW_SCALE;
  const left = -width / 2 + wall + 0.02, frontZ = depth / 2 - wall - 0.02, backZ = frontZ - spineW;
  const paperGrain = makeGrainTexture(256, 90, 5);
  const printed = canvas => new THREE.MeshPhysicalMaterial({
    map: makeCanvasTexture(canvas), roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.9, bumpMap: paperGrain, bumpScale: 0.001
  });
  const paper = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.92 });
  const sheet = (name, sheetWidth, canvas, position, turn) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sheetWidth, cardHeight, 0.025), [paper, paper, paper, paper, printed(canvas), paper]);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.rotation.y = turn;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  sheet('closedCaseFrontArtwork', frontW, makeJcardFrontCanvas(), [left + frontW / 2, 0, frontZ], 0);
  sheet('closedCaseSpine', spineW, makeJcardSpineCanvas(), [left, 0, frontZ - spineW / 2], -Math.PI / 2);
  sheet('closedCaseFlap', flapW, makeJcardFlapCanvas(), [left + flapW / 2, 0, backZ], Math.PI);

  // The cassette itself sits inside, visible through the back and sides.
  const cassette = buildCassette3d({ interactive: false });
  cassette.rotation.z = Math.PI / 2;
  cassette.scale.set(1, 1, 0.93);
  cassette.position.set(0.06, 0, frontZ - spineW / 2);
  group.add(cassette);

  // Clear polystyrene: lid and tray plates, side walls split by the lid seam.
  const plateShape = createRoundedRectShape(width, height, corner);
  const plateGeometry = extrude(plateShape, wall - 0.05, 0.025, 12);
  [-1, 1].forEach(side => addClearPlastic(group, plateGeometry, { position: [0, 0, side * (depth / 2 - wall / 2)], opacity: side > 0 ? 0.05 : 0.09 }));
  const frame = createRoundedRectShape(width, height, corner), hole = createRoundedRectShape(width - wall * 2, height - wall * 2, corner / 2);
  frame.holes.push(new THREE.Path(hole.getPoints(8).reverse()));
  const lidDepth = depth * 0.42, trayDepth = depth - wall * 2 - lidDepth - 0.02;
  addClearPlastic(group, extrude(frame, lidDepth, 0, 12), { position: [0, 0, depth / 2 - wall - lidDepth / 2], opacity: 0.15 });
  addClearPlastic(group, extrude(frame, trayDepth, 0, 12), { position: [0, 0, -depth / 2 + wall + trayDepth / 2], opacity: 0.2, tint: 0xcfdadd });

  // Light collects along the cut edges of clear plastic.
  const edge = new THREE.MeshStandardMaterial({ color: 0xf4fbfd, roughness: 0.12, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1 });
  const strip = (w, h, d, px, py, pz) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), edge);
    mesh.position.set(px, py, pz);
    mesh.renderOrder = 24;
    group.add(mesh);
  };
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => strip(0.03, height - corner * 2, 0.03, sx * (width / 2 - 0.02), 0, sz * (depth / 2 - 0.02))));
  [-1, 1].forEach(sy => [-1, 1].forEach(sz => strip(width - corner * 2, 0.03, 0.03, 0, sy * (height / 2 - 0.02), sz * (depth / 2 - 0.02))));

  // Hinge pivots, thumb ribs and the two spindle posts that lock the reels.
  const pivot = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), post = new THREE.CylinderGeometry(0.27, 0.33, 0.6, 24);
  [-1, 1].forEach(side => {
    addClearPlastic(group, pivot, { position: [-width / 2 + 0.42, side * (height / 2 + 0.01), -depth / 2 + 0.42], opacity: 0.3 });
    addClearPlastic(group, post, { position: [0.06, side * CASSETTE_MM.reelDistance / 2 * PREVIEW_SCALE, -depth / 2 + 0.4], rotation: [Math.PI / 2, 0, 0], opacity: 0.25 });
  });
  for (let i = -3; i <= 3; i++) strip(0.025, 0.03, lidDepth * 0.7, width / 2 + 0.005, i * 0.16, depth / 2 - wall - lidDepth / 2);
  return group;
}

// ── Soft Contact Shadows ───────────────────────────────────────────────────

function makeSoftShadow(dimensions) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not create contact shadow.');

  const gradient = context.createRadialGradient(128, 128, 12, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(12, 15, 20, 0.62)');
  gradient.addColorStop(0.5, 'rgba(12, 15, 20, 0.2)');
  gradient.addColorStop(1, 'rgba(12, 15, 20, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(dimensions.width * 1.5, dimensions.width * 0.8),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -dimensions.height / 2 - 0.02;
  shadow.renderOrder = -1;
  return shadow;
}

// ── Resource Cleanup ────────────────────────────────────────────────────────

function disposeObject3d(object) {
  if (!object) return;
  object.traverse(child => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach(mat => {
        if (mat.map) mat.map.dispose();
        if (mat.bumpMap) mat.bumpMap.dispose();
        mat.dispose();
      });
    }
  });
}

// ── Zoom & View Controls ────────────────────────────────────────────────────

function updateZoomTarget() {
  const slider = document.getElementById('view3d_zoom');
  if (slider) zoom3d = Number(slider.value);
  targetDistance3d = baseDistance3d * (1 - 0.55 * (zoom3d / 100));
}

function setSide3d(side) {
  activeSide3d = side;
  const sideAButton = document.getElementById('view3d_sideA');
  const sideBButton = document.getElementById('view3d_sideB');
  if (sideAButton) {
    sideAButton.classList.toggle('active', side === 'A');
    sideAButton.setAttribute('aria-pressed', String(side === 'A'));
  }
  if (sideBButton) {
    sideBButton.classList.toggle('active', side === 'B');
    sideBButton.setAttribute('aria-pressed', String(side === 'B'));
  }

  // Smoothly turn cassette to face the chosen side (Both labels stay visible!)
  const baseAngle = CASE_MODES_3D.has(displayMode3d) ? 0.5 : -0.24;
  targetRotation3d.y = side === 'A' ? baseAngle : baseAngle + Math.PI;
}

function setProductMode3d(mode) {
  displayMode3d = mode;
  if (!product3d) return;

  const cassette = product3d.getObjectByName('cassetteView');
  const closedCase = product3d.getObjectByName('closedCaseView');

  if (cassette) cassette.visible = mode === 'cassette';
  if (closedCase) closedCase.visible = mode === 'closed-case';

  rotatingProduct3d = mode === 'cassette' ? cassette : closedCase;

  const cassetteShadow = product3d.getObjectByName('cassetteShadow');
  const closedCaseShadow = product3d.getObjectByName('closedCaseShadow');

  if (cassetteShadow) cassetteShadow.visible = mode === 'cassette';
  if (closedCaseShadow) closedCaseShadow.visible = mode === 'closed-case';

  const cassetteButton = document.getElementById('view3d_cassette');
  const closedCaseButton = document.getElementById('view3d_closedCase');
  if (cassetteButton) {
    cassetteButton.classList.toggle('active', mode === 'cassette');
    cassetteButton.setAttribute('aria-pressed', String(mode === 'cassette'));
  }
  if (closedCaseButton) {
    closedCaseButton.classList.toggle('active', mode === 'closed-case');
    closedCaseButton.setAttribute('aria-pressed', String(mode === 'closed-case'));
  }

  const modal = document.getElementById('modal3d');
  if (modal) modal.classList.toggle('case-mode', CASE_MODES_3D.has(mode));

  // Update real-world dimensions badge
  const dimCassette = document.querySelector('.preview-dimension-cassette');
  if (dimCassette) {
    const span = dimCassette.querySelector('span');
    const small = dimCassette.querySelector('small');
    if (span) {
      span.textContent = mode === 'cassette'
        ? '100.4 × 63.8 × 12.0 mm'
        : '65 × 101.5 mm';
    }
    if (small) {
      small.textContent = mode === 'cassette'
        ? '3.95 × 2.51 × 0.47 in · ISO 1134'
        : '2.56 × 4.00 in · front cover';
    }
    if (dimCassette.firstChild) {
      dimCassette.firstChild.textContent = mode === 'cassette'
        ? 'CASSETTE (W × H × D) '
        : 'J-CARD FRONT ';
    }
  }

  const dimCase = document.querySelector('.preview-dimension-case');
  if (dimCase) {
    const span = dimCase.querySelector('span');
    const small = dimCase.querySelector('small');
    if (dimCase.firstChild) {
      dimCase.firstChild.textContent = 'CASE (W × H × D) ';
    }
    if (span) span.textContent = '70 × 110 × 16.5 mm';
    if (small) small.textContent = '2.76 × 4.33 × 0.65 in';
  }

  const title = document.getElementById('modal3dTitle');
  if (title) {
    title.textContent = mode === 'cassette'
      ? 'Your cassette'
      : 'Your cassette case';
  }

  targetRotation3d.x = CASE_MODES_3D.has(mode) ? 0.14 : 0.16;
  targetRotation3d.y = CASE_MODES_3D.has(mode) ? 0.5 : -0.24;
  resizeRenderer3d();
}

function resetView3d() {
  setSide3d('A');
  const defaultRotation = CASE_MODES_3D.has(displayMode3d) ? { x: 0.14, y: 0.5 } : { x: 0.16, y: -0.24 };
  rotation3d = { ...defaultRotation };
  targetRotation3d = { ...defaultRotation };
  position3d = { x: 0, y: 0 };
  targetPosition3d = { x: 0, y: 0 };
  const slider = document.getElementById('view3d_zoom');
  if (slider) slider.value = '42';
  zoom3d = 42;
  updateZoomTarget();
}

function setLabelArtworkVisible3d(visible) {
  labelArtworkVisible3d = visible;
  const button = document.getElementById('view3d_label');
  if (button) {
    button.classList.toggle('active', visible);
    button.setAttribute('aria-pressed', String(visible));
    button.textContent = `Label artwork ${visible ? 'on' : 'off'}`;
  }

  // Toggles BOTH labels on the cassette simultaneously!
  if (product3d) {
    const frontLabel = product3d.getObjectByName('frontLabel');
    const backLabel = product3d.getObjectByName('backLabel');
    if (frontLabel) frontLabel.visible = visible;
    if (backLabel) backLabel.visible = visible;
  }
}

function resizeRenderer3d() {
  if (!renderer3d || !camera3d) return;
  const body = document.getElementById('modal3dBody');
  if (!body) return;
  const width = body.clientWidth;
  const height = body.clientHeight;
  if (!width || !height) return;

  renderer3d.setSize(width, height, false);
  camera3d.aspect = width / height;
  camera3d.updateProjectionMatrix();

  const dimensions = CASE_MODES_3D.has(displayMode3d) ? JCASE : CASSETTE;
  const halfHeight = dimensions.height / 2 + 0.35;
  const productWidth = displayMode3d === 'closed-case' ? JCASE.width : CASSETTE.width;
  const halfWidth = productWidth / 2 + 0.35;
  const halfFov = (CAMERA_FOV * Math.PI) / 360;

  baseDistance3d = (Math.max(halfHeight, halfWidth / camera3d.aspect) / Math.tan(halfFov)) * 1.72;
  updateZoomTarget();
}

// ── WebGL Engine Initialization ─────────────────────────────────────────────

function startRenderer3d(body) {
  renderer3d = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer3d.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer3d.shadowMap.enabled = true;
  renderer3d.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer3d.outputEncoding = THREE.sRGBEncoding;
  renderer3d.toneMapping = THREE.ACESFilmicToneMapping;
  renderer3d.toneMappingExposure = 1;
  body.appendChild(renderer3d.domElement);

  scene3d = new THREE.Scene();
  camera3d = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
  camera3d.position.set(0, 0, targetDistance3d);

  setupStudio3d();

  inputController3d = new AbortController();
  wireControls3d(renderer3d.domElement, inputController3d.signal);
  resizeRenderer3d();
}

// A photo studio: softboxes for reflections, one shadow-casting key light and a paper sweep.
function setupStudio3d() {
  const studio = new THREE.Scene();
  const panel = (w, h, intensity, position, color = 0xffffff) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  const room = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x1d2024, side: THREE.BackSide }));
  studio.add(room);
  panel(14, 7, 5, [-5, 15, 7]);
  panel(3.5, 16, 4.5, [-16, 3, 6], 0xfff4e6);
  panel(2, 16, 4, [16, 2, 3], 0xe8f1ff);
  panel(9, 3, 3, [5, 7, -16]);
  panel(12, 12, 0.55, [3, 1, 20]);
  panel(26, 10, 0.25, [0, -14, 4]);
  const generator = new THREE.PMREMGenerator(renderer3d);
  studioEnvironment3d = generator.fromScene(studio, 0.02);
  scene3d.environment = studioEnvironment3d.texture;
  generator.dispose();
  disposeObject3d(studio);

  const sweep = document.createElement('canvas');
  sweep.width = 512; sweep.height = 512;
  const context = sweep.getContext('2d'), glow = context.createRadialGradient(256, 210, 20, 256, 256, 400);
  glow.addColorStop(0, '#d9dde3'); glow.addColorStop(0.55, '#adb4be'); glow.addColorStop(1, '#737b87');
  context.fillStyle = glow;
  context.fillRect(0, 0, 512, 512);
  scene3d.background = makeCanvasTexture(sweep);

  const key = new THREE.DirectionalLight(0xfff7ee, 1.3);
  key.position.set(-5, 8, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  scene3d.add(key);
}

function wireControls3d(canvas, signal) {
  const onPointerDown = event => {
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
    isDragging3d = true;
    dragMode3d = event.button === 2 || event.shiftKey || event.button === 1 ? 'move' : 'rotate';
    lastPointer3d = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  canvas.addEventListener('pointerdown', onPointerDown, { signal });

  canvas.addEventListener('pointermove', event => {
    if (!isDragging3d) return;
    const dx = event.clientX - lastPointer3d.x;
    const dy = event.clientY - lastPointer3d.y;
    if (dragMode3d === 'rotate') {
      targetRotation3d.y += dx * 0.006;
      targetRotation3d.x = Math.max(-0.95, Math.min(0.95, targetRotation3d.x + dy * 0.005));
    } else {
      const unitsPerPixel = (targetDistance3d * Math.tan((CAMERA_FOV * Math.PI) / 360) * 2) / canvas.clientHeight;
      targetPosition3d.x += dx * unitsPerPixel;
      targetPosition3d.y -= dy * unitsPerPixel;
    }
    lastPointer3d = { x: event.clientX, y: event.clientY };
  }, { signal });

  const endPointer = () => { isDragging3d = false; };
  canvas.addEventListener('pointerup', endPointer, { signal });
  canvas.addEventListener('pointercancel', endPointer, { signal });
  canvas.addEventListener('lostpointercapture', endPointer, { signal });
  canvas.addEventListener('contextmenu', event => event.preventDefault(), { signal });

  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    targetDistance3d = Math.max(
      baseDistance3d * 0.42,
      Math.min(baseDistance3d * 1.15, targetDistance3d * Math.exp(event.deltaY * 0.001))
    );
    zoom3d = Math.round(((1 - targetDistance3d / baseDistance3d) / 0.55) * 100);
    const slider = document.getElementById('view3d_zoom');
    if (slider) slider.value = String(Math.max(0, Math.min(100, zoom3d)));
  }, { passive: false, signal });

  window.addEventListener('resize', resizeRenderer3d, { signal });
}

function animate3d(time) {
  animationFrame3d = requestAnimationFrame(animate3d);
  if (!renderer3d || !scene3d || !camera3d) return;

  const delta = lastFrameTime3d ? Math.min((time - lastFrameTime3d) / 1000, 0.05) : 0;
  lastFrameTime3d = time;
  const easing = 1 - Math.exp(-delta * 7.0);

  if (autoRotate3d && !isDragging3d) targetRotation3d.y += delta * 0.22;
  rotation3d.x += (targetRotation3d.x - rotation3d.x) * easing;
  rotation3d.y += (targetRotation3d.y - rotation3d.y) * easing;
  position3d.x += (targetPosition3d.x - position3d.x) * easing;
  position3d.y += (targetPosition3d.y - position3d.y) * easing;
  targetDistance3d = Math.max(baseDistance3d * 0.42, Math.min(baseDistance3d * 1.15, targetDistance3d));

  if (rotatingProduct3d) {
    rotatingProduct3d.rotation.set(rotation3d.x, rotation3d.y, 0);
  }
  if (product3d) {
    product3d.position.set(position3d.x, position3d.y, 0);
  }
  camera3d.position.set(0, 0, targetDistance3d);
  camera3d.lookAt(0, 0, 0);
  if (tapePlaying3d) spinningReels3d.forEach((reel, index) => { reel.rotation.z -= delta * (index ? 2.2 : 1.4); });
  renderer3d.render(scene3d, camera3d);
}

function showPreviewError(error) {
  console.error('Could not render the 3D cassette preview:', error);
  const loading = document.getElementById('modal3dLoading');
  const text = document.getElementById('modal3dLoadingText');
  if (loading) {
    loading.style.display = 'flex';
    const spinner = loading.querySelector('.preview-spinner');
    if (spinner) spinner.style.display = 'none';
  }
  if (text) text.textContent = 'The cassette preview could not be rendered. Close it and try again.';
}

function openPreview3d() {
  const modal = document.getElementById('modal3d');
  const body = document.getElementById('modal3dBody');
  const loading = document.getElementById('modal3dLoading');
  const loadingText = document.getElementById('modal3dLoadingText');
  const spinner = loading ? loading.querySelector('.preview-spinner') : null;
  const buildVersion = ++buildVersion3d;

  if (modal) modal.classList.add('open');
  if (loading) loading.style.display = 'flex';
  if (spinner) spinner.style.display = '';
  if (loadingText) loadingText.textContent = 'Preparing your cassette…';

  if (typeof THREE === 'undefined') {
    showPreviewError(new Error('Three.js is unavailable.'));
    return;
  }

  try {
    if (!renderer3d) startRenderer3d(body);

    spinningReels3d = [];
    const nextProduct = buildCassette3d();
    const nextClosedCase = buildClosedCase3d();

    if (buildVersion !== buildVersion3d || !modal.classList.contains('open')) {
      disposeObject3d(nextProduct);
      disposeObject3d(nextClosedCase);
      return;
    }

    if (product3d) {
      scene3d.remove(product3d);
      disposeObject3d(product3d);
    }

    product3d = new THREE.Group();

    const cassetteView = new THREE.Group();
    cassetteView.name = 'cassetteView';
    cassetteView.add(nextProduct);

    const closedCaseView = new THREE.Group();
    closedCaseView.name = 'closedCaseView';
    closedCaseView.add(nextClosedCase);
    closedCaseView.visible = false;

    const cassetteShadow = makeSoftShadow(CASSETTE);
    cassetteShadow.name = 'cassetteShadow';

    const closedCaseShadow = makeSoftShadow(JCASE);
    closedCaseShadow.name = 'closedCaseShadow';
    closedCaseShadow.visible = false;

    product3d.add(
      cassetteShadow,
      closedCaseShadow,
      cassetteView,
      closedCaseView
    );

    scene3d.add(product3d);
    setProductMode3d(displayMode3d);
    resetView3d();
    resizeRenderer3d();
    lastFrameTime3d = 0;

    if (animationFrame3d) cancelAnimationFrame(animationFrame3d);
    animate3d(performance.now());
    if (loading) loading.style.display = 'none';
  } catch (error) {
    if (buildVersion === buildVersion3d) showPreviewError(error);
  }
}

function closePreview3d() {
  buildVersion3d++;
  const modal = document.getElementById('modal3d');
  if (modal) modal.classList.remove('open');
  if (animationFrame3d) cancelAnimationFrame(animationFrame3d);
  animationFrame3d = null;
  if (inputController3d) inputController3d.abort();
  inputController3d = null;
  isDragging3d = false;
  if (product3d) disposeObject3d(product3d);
  product3d = null;
  spinningReels3d = [];
  if (scene3d?.background) scene3d.background.dispose();
  studioEnvironment3d?.dispose();
  studioEnvironment3d = null;
  rotatingProduct3d = null;
  scene3d = null;
  camera3d = null;
  if (renderer3d) {
    renderer3d.dispose();
    renderer3d.domElement.remove();
    renderer3d = null;
  }
}

// ── DOM Event Listeners ────────────────────────────────────────────────────

document.getElementById('preview3dBtn')?.addEventListener('click', openPreview3d);
document.getElementById('modal3dClose')?.addEventListener('click', closePreview3d);
document.getElementById('modal3d')?.addEventListener('click', event => {
  if (event.target === event.currentTarget) closePreview3d();
});
document.getElementById('view3d_sideA')?.addEventListener('click', () => setSide3d('A'));
document.getElementById('view3d_sideB')?.addEventListener('click', () => setSide3d('B'));
document.getElementById('view3d_label')?.addEventListener('click', () => setLabelArtworkVisible3d(!labelArtworkVisible3d));
document.getElementById('view3d_window')?.addEventListener('click', function() {
  tapeWindowVisible3d = !tapeWindowVisible3d;
  this.classList.toggle('active', tapeWindowVisible3d);
  this.setAttribute('aria-pressed', String(tapeWindowVisible3d));
  // Swap only the label textures, keeping the current view.
  product3d?.traverse(child => {
    if (child.name !== 'frontLabel' && child.name !== 'backLabel') return;
    child.material.map.dispose();
    child.material.map = makeLabelTexture(child.name === 'frontLabel' ? 'label-a' : 'label-b');
  });
});
document.getElementById('view3d_play')?.addEventListener('click', function() {
  tapePlaying3d = !tapePlaying3d;
  this.textContent = tapePlaying3d ? 'Stop tape' : 'Play tape';
  this.classList.toggle('active', tapePlaying3d);
  this.setAttribute('aria-pressed', String(tapePlaying3d));
});
document.getElementById('view3d_photo')?.addEventListener('click', () => {
  if (!renderer3d) return;
  renderer3d.render(scene3d, camera3d);
  renderer3d.domElement.toBlob(blob => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = displayMode3d === 'cassette' ? 'cassette.png' : 'cassette case.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
});
document.getElementById('view3d_cassette')?.addEventListener('click', () => setProductMode3d('cassette'));
document.getElementById('view3d_closedCase')?.addEventListener('click', () => setProductMode3d('closed-case'));
document.getElementById('view3d_reset')?.addEventListener('click', resetView3d);
document.getElementById('view3d_zoom')?.addEventListener('input', updateZoomTarget);
document.getElementById('view3d_auto')?.addEventListener('click', function() {
  autoRotate3d = !autoRotate3d;
  this.textContent = `Auto-rotate ${autoRotate3d ? 'on' : 'off'}`;
  this.classList.toggle('active', autoRotate3d);
  this.setAttribute('aria-pressed', String(autoRotate3d));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.getElementById('modal3d')?.classList.contains('open')) {
    closePreview3d();
  }
});

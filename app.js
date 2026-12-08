import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const container = document.getElementById("canvas-container");

// =========================================================
// 1. RENDERER, SCENE, CAMERA & STUDIO LIGHTING
// =========================================================
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd9d4cb);
scene.fog = new THREE.FogExp2(0xd9d4cb, 0.045);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 0.72;

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);

// Iconic three-quarter studio angle matching the reference
const CAM_PRESETS = {
  overview: {
    pos: new THREE.Vector3(-1.85, 0.85, 5.95),
    target: new THREE.Vector3(0.05, 0.05, 0.1),
  },
  keypad: {
    pos: new THREE.Vector3(-0.65, 1.25, 3.45),
    target: new THREE.Vector3(-0.1, -0.22, 0.95),
  },
  cash: {
    pos: new THREE.Vector3(-1.15, -0.55, 3.85),
    target: new THREE.Vector3(0, -1.05, 0.85),
  },
};

camera.position.copy(CAM_PRESETS.overview.pos);

// User has full manual control of camera via OrbitControls (no auto-gliding)
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(CAM_PRESETS.overview.target);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.6;
controls.maxDistance = 10.5;
controls.maxPolarAngle = Math.PI * 0.56;
controls.minPolarAngle = Math.PI * 0.18;
controls.update();

// Real-Life Bank Lobby Lighting (Warm Overhead Downlight + Natural Side Daylight)
const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.9);
keyLight.position.set(-4.0, 6.8, 5.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 22;
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -4;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

// Warm recessed ceiling spotlight directly over the ATM
const ceilingSpot = new THREE.SpotLight(0xffe9cc, 3.2, 14, Math.PI * 0.34, 0.65, 1.2);
ceilingSpot.position.set(0, 4.4, 2.1);
ceilingSpot.target.position.set(0, -0.5, 0.6);
scene.add(ceilingSpot);
scene.add(ceilingSpot.target);

const fillLight = new THREE.DirectionalLight(0xeef4f8, 0.75);
fillLight.position.set(5.5, 3.2, 4.5);
scene.add(fillLight);

scene.add(new THREE.AmbientLight(0xf5efe6, 0.42));

// =========================================================
// REAL-LIFE BANK LOBBY ENVIRONMENT (STONE FLOOR, WALL, PROPS)
// =========================================================
function createMarbleFloorTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#c8c2b8";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle stone veining
  ctx.strokeStyle = "rgba(130, 122, 112, 0.16)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 512, Math.random() * 512);
    ctx.bezierCurveTo(Math.random() * 512, Math.random() * 512, Math.random() * 512, Math.random() * 512, Math.random() * 512, Math.random() * 512);
    ctx.stroke();
  }
  // Architectural stone tile grout lines
  ctx.strokeStyle = "rgba(90, 84, 76, 0.25)";
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, 510, 510);
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e4dfd7";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle limestone grain & vertical architectural panel seams
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = `rgba(120, 112, 100, ${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 14, 3);
  }
  ctx.fillStyle = "rgba(95, 88, 78, 0.22)";
  ctx.fillRect(0, 0, 3, 512);
  ctx.fillRect(256, 0, 2, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const lobbyGroup = new THREE.Group();
scene.add(lobbyGroup);

// Polished Stone Lobby Floor
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(26, 26),
  new THREE.MeshStandardMaterial({
    map: createMarbleFloorTexture(),
    roughness: 0.28,
    metalness: 0.08,
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.25;
floor.receiveShadow = true;
lobbyGroup.add(floor);

// Warm Limestone Back Wall
const backWall = new THREE.Mesh(
  new THREE.BoxGeometry(24, 9, 0.4),
  new THREE.MeshStandardMaterial({
    map: createWallTexture(),
    roughness: 0.82,
    metalness: 0.02,
  })
);
backWall.position.set(0, 2.25, -1.25);
backWall.receiveShadow = true;
lobbyGroup.add(backWall);

// Brushed-Bronze Baseboard Molding
const bronzeMat = new THREE.MeshStandardMaterial({
  color: 0x544a3d,
  metalness: 0.65,
  roughness: 0.35,
});
const baseboard = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, 0.08), bronzeMat);
baseboard.position.set(0, -2.13, -1.03);
baseboard.receiveShadow = true;
lobbyGroup.add(baseboard);

// Dark Architectural Accent Surround Behind the ATM
const wallSurround = new THREE.Mesh(
  new RoundedBoxGeometry(3.4, 5.2, 0.12, 3, 0.03),
  new THREE.MeshStandardMaterial({ color: 0x26332e, roughness: 0.65, metalness: 0.15 })
);
wallSurround.position.set(0, 0.35, -1.02);
wallSurround.receiveShadow = true;
lobbyGroup.add(wallSurround);

// Frosted-Glass & Brushed-Bronze Privacy Divider on the Left
const privacyFrame = new THREE.Mesh(new RoundedBoxGeometry(0.06, 4.1, 1.55, 2, 0.02), bronzeMat);
privacyFrame.position.set(-1.92, -0.2, -0.15);
privacyFrame.castShadow = true;
lobbyGroup.add(privacyFrame);

const frostedGlass = new THREE.Mesh(
  new THREE.BoxGeometry(0.03, 3.85, 1.38),
  new THREE.MeshStandardMaterial({
    color: 0xeaf0ed,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.48,
  })
);
frostedGlass.position.set(-1.92, -0.2, -0.15);
lobbyGroup.add(frostedGlass);

// Modern Cylindrical Brushed-Steel Lobby Trash Bin on the Right
const binBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.32, 0.3, 1.05, 28),
  new THREE.MeshStandardMaterial({ color: 0x9aa2a8, metalness: 0.72, roughness: 0.32 })
);
binBody.position.set(1.95, -1.72, -0.35);
binBody.castShadow = true;
binBody.receiveShadow = true;
lobbyGroup.add(binBody);

const binTopHole = new THREE.Mesh(
  new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24),
  new THREE.MeshStandardMaterial({ color: 0x161a1d, roughness: 0.8 })
);
binTopHole.position.set(1.95, -1.19, -0.35);
lobbyGroup.add(binTopHole);

// =========================================================
// 2. PHOTOREALISTIC BRUSHED ALUMINUM & PBR MATERIALS
// =========================================================
function createBrushedMetalMap() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#c8cdd2";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = 188 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

const brushedTex = createBrushedMetalMap();

const satinAluminumMat = new THREE.MeshPhysicalMaterial({
  color: 0xcfd4da,
  map: brushedTex,
  bumpMap: brushedTex,
  bumpScale: 0.004,
  metalness: 0.72,
  roughness: 0.3,
  clearcoat: 0.12,
  clearcoatRoughness: 0.35,
});

const darkAluminumMat = new THREE.MeshStandardMaterial({
  color: 0x8e97a2,
  metalness: 0.68,
  roughness: 0.36,
});

const slateBezelMat = new THREE.MeshStandardMaterial({
  color: 0x18211e,
  metalness: 0.3,
  roughness: 0.34,
});

const recessDarkMat = new THREE.MeshStandardMaterial({
  color: 0x07101c,
  metalness: 0.15,
  roughness: 0.7,
});

const atmGroup = new THREE.Group();
scene.add(atmGroup);

// =========================================================
// 3. TWO-PIECE PHOTOREALISTIC ATM CABINET ARCHITECTURE
// =========================================================
// 3A. Lower Squared Vault Pedestal
const lowerPedestal = new THREE.Mesh(
  new RoundedBoxGeometry(2.34, 1.62, 1.62, 5, 0.05),
  satinAluminumMat
);
lowerPedestal.position.set(0, -1.44, -0.02);
lowerPedestal.castShadow = true;
lowerPedestal.receiveShadow = true;
atmGroup.add(lowerPedestal);

// Crisp horizontal seam line between lower pedestal and upper cabinet
const seamLine = new THREE.Mesh(
  new THREE.BoxGeometry(2.35, 0.025, 1.63),
  recessDarkMat
);
seamLine.position.set(0, -0.62, -0.02);
atmGroup.add(seamLine);

// 3B. Upper Cabinet Rear Core (recessed behind the side cheeks to form the deep alcove)
const upperCore = new THREE.Mesh(
  new RoundedBoxGeometry(2.34, 2.72, 1.24, 5, 0.1),
  satinAluminumMat
);
upperCore.position.set(0, 0.76, -0.21);
upperCore.castShadow = true;
upperCore.receiveShadow = true;
atmGroup.add(upperCore);

// Upper Top Canopy / Hood overhanging the screen
const upperCanopy = new THREE.Mesh(
  new RoundedBoxGeometry(2.34, 0.88, 1.62, 5, 0.1),
  satinAluminumMat
);
upperCanopy.position.set(0, 1.68, -0.02);
upperCanopy.castShadow = true;
upperCanopy.receiveShadow = true;
atmGroup.add(upperCanopy);

// Left & Right Swept Metallic Side Cheeks framing the recessed screen alcove
const cheekGeo = new RoundedBoxGeometry(0.16, 2.72, 1.62, 4, 0.06);
const leftCheek = new THREE.Mesh(cheekGeo, satinAluminumMat);
leftCheek.position.set(-1.09, 0.76, -0.02);
leftCheek.castShadow = true;
leftCheek.receiveShadow = true;
atmGroup.add(leftCheek);

const rightCheek = new THREE.Mesh(cheekGeo, satinAluminumMat);
rightCheek.position.set(1.09, 0.76, -0.02);
rightCheek.castShadow = true;
rightCheek.receiveShadow = true;
atmGroup.add(rightCheek);

// 3C. Glossy Forest-Emerald Top Marquee
function createMarqueeTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 512, 160);
  grad.addColorStop(0, "#13734a");
  grad.addColorStop(0.55, "#0b5435");
  grad.addColorStop(1, "#063822");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 160);

  // Subtle gold trim accent line
  ctx.fillStyle = "rgba(240, 201, 117, 0.55)";
  ctx.fillRect(0, 152, 512, 8);

  const sheen = ctx.createLinearGradient(0, 0, 0, 68);
  sheen.addColorStop(0, "rgba(255,255,255,0.22)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 68);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 94px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ATM", 256, 82);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

const marqueeTex = createMarqueeTexture();
const marqueeFace = new THREE.Mesh(
  new RoundedBoxGeometry(2.02, 0.56, 0.06, 4, 0.03),
  new THREE.MeshPhysicalMaterial({
    map: marqueeTex,
    emissive: 0x0b5435,
    emissiveMap: marqueeTex,
    emissiveIntensity: 0.38,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  })
);
marqueeFace.position.set(0, 1.68, 0.77);
atmGroup.add(marqueeFace);

// =========================================================
// 4. DEEPLY RECESSED DARK SLATE-NAVY DISPLAY + GLASS GLARE
// =========================================================
const displayGroup = new THREE.Group();
displayGroup.position.set(0, 0.52, 0.44);
displayGroup.rotation.x = -0.08;
atmGroup.add(displayGroup);

const screenBezel = new THREE.Mesh(
  new RoundedBoxGeometry(1.94, 1.38, 0.14, 4, 0.04),
  slateBezelMat
);
screenBezel.castShadow = true;
screenBezel.receiveShadow = true;
displayGroup.add(screenBezel);

const screenCanvas = document.createElement("canvas");
screenCanvas.width = 636;
screenCanvas.height = 504;
const sctx = screenCanvas.getContext("2d");

const screenTexture = new THREE.CanvasTexture(screenCanvas);
screenTexture.colorSpace = THREE.SRGBColorSpace;
screenTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

const screenMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.66, 1.14),
  new THREE.MeshPhysicalMaterial({
    map: screenTexture,
    emissive: 0xffffff,
    emissiveMap: screenTexture,
    emissiveIntensity: 0.32,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  })
);
screenMesh.position.set(0, 0, 0.072);
screenMesh.name = "atm-screen";
displayGroup.add(screenMesh);

// =========================================================
// 5. SLANTED CONTROL SHELF, RECEIPT SLOT, FLUSH KEYPAD & EMERALD CARD READER
// =========================================================
const shelfGroup = new THREE.Group();
shelfGroup.position.set(0, -0.45, 0.88);
atmGroup.add(shelfGroup);

// Main protruding slanted control deck
const shelfDeck = new THREE.Mesh(
  new RoundedBoxGeometry(2.34, 0.24, 0.86, 5, 0.06),
  satinAluminumMat
);
shelfDeck.rotation.x = 0.22;
shelfDeck.castShadow = true;
shelfDeck.receiveShadow = true;
shelfGroup.add(shelfDeck);

// Slim receipt slot on the upper-left wall just above the shelf
const receiptSlot = new THREE.Mesh(
  new RoundedBoxGeometry(0.42, 0.032, 0.04, 2, 0.01),
  recessDarkMat
);
receiptSlot.position.set(-0.62, 0.26, -0.34);
shelfGroup.add(receiptSlot);

// Flush Recessed Metallic Keypad Tray
const keypadTray = new THREE.Mesh(
  new RoundedBoxGeometry(1.08, 0.04, 0.5, 3, 0.02),
  darkAluminumMat
);
keypadTray.position.set(-0.34, 0.115, 0.05);
keypadTray.rotation.x = 0.22;
shelfGroup.add(keypadTray);

const physKeyMeshes = [];
const physKeyMap = new Map();

function makeKeyTexture(label, bg, fg, fontSize = 54) {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 112;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 112);

  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 154, 106);

  ctx.fillStyle = fg;
  ctx.font = `800 ${fontSize}px Inter, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 80, 58);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

const numLabels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", ""];
numLabels.forEach((lbl, idx) => {
  const row = Math.floor(idx / 3);
  const col = idx % 3;
  const keyGeo = new RoundedBoxGeometry(0.2, 0.055, 0.095, 2, 0.012);
  const topTex = makeKeyTexture(lbl, "#dce2e8", "#162638", 56);
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xaab4bf, roughness: 0.34, metalness: 0.4 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.28, metalness: 0.32 });
  const keyMesh = new THREE.Mesh(keyGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
  const x = -0.71 + col * 0.225;
  const z = -0.1 + row * 0.108;
  const baseY = 0.165 - row * 0.024;
  keyMesh.position.set(x, baseY, z);
  keyMesh.rotation.x = 0.22;
  keyMesh.castShadow = true;
  if (lbl) {
    keyMesh.userData = { type: "phys-key", key: lbl, baseY, pressTimer: 0 };
    physKeyMeshes.push(keyMesh);
    physKeyMap.set(lbl, keyMesh);
  }
  shelfGroup.add(keyMesh);
});

const fnSpecs = [
  { key: "cancel", label: "CANCEL", bg: "#d94343", side: 0x9e2b2b, row: 0 },
  { key: "clear", label: "CLEAR", bg: "#e8b931", side: 0xb58d1d, row: 1 },
  { key: "enter", label: "ENTER", bg: "#2eb36c", side: 0x1e804b, row: 2 },
];
fnSpecs.forEach((fn) => {
  const keyGeo = new RoundedBoxGeometry(0.25, 0.055, 0.12, 2, 0.012);
  const topTex = makeKeyTexture(fn.label, fn.bg, "#ffffff", 30);
  const sideMat = new THREE.MeshStandardMaterial({ color: fn.side, roughness: 0.32 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.25 });
  const keyMesh = new THREE.Mesh(keyGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
  const z = -0.09 + fn.row * 0.14;
  const baseY = 0.162 - fn.row * 0.031;
  keyMesh.position.set(0.02, baseY, z);
  keyMesh.rotation.x = 0.22;
  keyMesh.castShadow = true;
  keyMesh.userData = { type: "phys-key", key: fn.key, baseY, pressTimer: 0 };
  physKeyMeshes.push(keyMesh);
  physKeyMap.set(fn.key, keyMesh);
  shelfGroup.add(keyMesh);
});

// Translucent Glowing Emerald-Green Card Reader Bezel (lightweight, no extra transmission pass)
const emeraldReaderMat = new THREE.MeshStandardMaterial({
  color: 0x00e860,
  emissive: 0x00d955,
  emissiveIntensity: 1.35,
  roughness: 0.15,
  metalness: 0.1,
  transparent: true,
  opacity: 0.85,
});

const emeraldBezel = new THREE.Mesh(
  new RoundedBoxGeometry(0.48, 0.16, 0.22, 4, 0.035),
  emeraldReaderMat
);
emeraldBezel.position.set(0.58, 0.26, -0.22);
shelfGroup.add(emeraldBezel);

const cardSlotMouth = new THREE.Mesh(
  new THREE.BoxGeometry(0.4, 0.03, 0.06),
  recessDarkMat
);
cardSlotMouth.position.set(0.58, 0.25, -0.11);
shelfGroup.add(cardSlotMouth);

// Real Emerald PointLight casting a subtle green glow onto the card & aluminum shelf!
const emeraldGlowLight = new THREE.PointLight(0x00ff66, 0.75, 1.4, 2);
emeraldGlowLight.position.set(0.58, 0.3, -0.02);
shelfGroup.add(emeraldGlowLight);

// =========================================================
// 6. PREMIUM OBSIDIAN & GOLD 3D DEBIT CARD
// =========================================================
function createCardTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 800;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 512, 800);
  grad.addColorStop(0, "#232a27");
  grad.addColorStop(0.55, "#141a17");
  grad.addColorStop(1, "#0b0f0d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 800);

  ctx.fillStyle = "rgba(240, 201, 117, 0.1)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(350, 0);
  ctx.lineTo(0, 440);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f0c975";
  ctx.font = "700 52px Inter, sans-serif";
  ctx.fillText("everyday", 42, 92);

  // Metallic Gold EMV Chip
  const chipGrad = ctx.createLinearGradient(56, 210, 186, 315);
  chipGrad.addColorStop(0, "#f7e3a1");
  chipGrad.addColorStop(1, "#c99f3c");
  ctx.fillStyle = chipGrad;
  ctx.beginPath();
  ctx.roundRect(56, 210, 132, 102, 14);
  ctx.fill();
  ctx.strokeStyle = "#8f6d20";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#f0c975";
  ctx.font = "600 50px Inter, sans-serif";
  ctx.fillText("•••• 4821", 44, 650);
  ctx.fillStyle = "rgba(240, 201, 117, 0.72)";
  ctx.font = "500 32px Inter, sans-serif";
  ctx.fillText("VALID THRU 08/29", 44, 720);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

const cardTex = createCardTexture();
const cardSideMat = new THREE.MeshStandardMaterial({ color: 0xc99f3c, roughness: 0.25, metalness: 0.65 });
const cardFaceMat = new THREE.MeshPhysicalMaterial({
  map: cardTex,
  roughness: 0.14,
  metalness: 0.12,
  clearcoat: 0.85,
  clearcoatRoughness: 0.1,
});

const cardMesh = new THREE.Mesh(
  new RoundedBoxGeometry(0.42, 0.018, 0.66, 2, 0.008),
  [cardSideMat, cardSideMat, cardFaceMat, cardSideMat, cardSideMat, cardSideMat]
);
cardMesh.castShadow = true;
cardMesh.name = "bank-card";
cardMesh.position.set(0.58, -0.22, 0.72);
cardMesh.rotation.x = 0.22;
cardMesh.visible = false;
atmGroup.add(cardMesh);

// =========================================================
// 7. DARK NAVY RECESSED CASH DISPENSER & CRISP STACK OF US $20 BILLS
// =========================================================
const dispenserBezel = new THREE.Mesh(
  new RoundedBoxGeometry(1.48, 0.42, 0.14, 4, 0.04),
  slateBezelMat
);
dispenserBezel.position.set(0, -1.04, 0.76);
dispenserBezel.castShadow = true;
atmGroup.add(dispenserBezel);

const dispenserRecess = new THREE.Mesh(
  new THREE.BoxGeometry(1.3, 0.24, 0.12),
  recessDarkMat
);
dispenserRecess.position.set(0, -1.04, 0.8);
atmGroup.add(dispenserRecess);

// Ultra-Realistic Engraved US $20 Bill Texture
function createDollarBillTexture(serial) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 468;
  const ctx = c.getContext("2d");

  // Authentic linen-cotton Federal Reserve paper with subtle warm-green tone
  const paper = ctx.createRadialGradient(512, 234, 60, 512, 234, 560);
  paper.addColorStop(0, "#eef2e6");
  paper.addColorStop(0.62, "#d8e2ce");
  paper.addColorStop(1, "#bfcfae");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1024, 468);

  // Subtle linen fiber grain
  ctx.fillStyle = "rgba(45, 78, 56, 0.035)";
  for (let i = 0; i < 420; i++) {
    ctx.fillRect(Math.random() * 1024, Math.random() * 468, 8, 1.5);
  }

  // Intricate Ornate Outer & Inner Guilloché Borders
  ctx.strokeStyle = "#234230";
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 988, 432);

  ctx.strokeStyle = "#486e56";
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, 956, 400);

  ctx.strokeStyle = "rgba(35, 66, 48, 0.35)";
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(42, 42, 940, 384);
  ctx.setLineDash([]);

  // Fine engraved background lathe lines
  ctx.strokeStyle = "rgba(43, 77, 56, 0.07)";
  ctx.lineWidth = 1;
  for (let y = 56; y < 412; y += 6) {
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(976, y);
    ctx.stroke();
  }

  // Header & Footer Banners
  ctx.fillStyle = "#1b3626";
  ctx.font = "800 28px 'Playfair Display', Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("FEDERAL RESERVE NOTE", 512, 66);
  ctx.font = "700 22px 'Playfair Display', Georgia, serif";
  ctx.fillText("THE UNITED STATES OF AMERICA", 512, 96);

  ctx.font = "800 30px 'Playfair Display', Georgia, serif";
  ctx.fillText("TWENTY DOLLARS", 512, 412);

  // Four Corner 20 Numerals with subtle drop shadow
  ctx.font = "800 58px 'Playfair Display', Georgia, serif";
  ctx.fillStyle = "#1a3525";
  ctx.textAlign = "left";
  ctx.fillText("20", 54, 102);
  ctx.fillText("20", 54, 404);
  ctx.textAlign = "right";
  ctx.fillText("20", 970, 102);
  ctx.fillText("20", 970, 404);

  // Crisp Green Serial Numbers
  ctx.fillStyle = "#1e6b3a";
  ctx.font = "700 26px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText(serial, 152, 152);
  ctx.textAlign = "right";
  ctx.fillText(serial, 872, 344);

  // Left Federal Reserve District Seal
  ctx.strokeStyle = "#1a3525";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(228, 256, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(228, 256, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#1a3525";
  ctx.font = "800 42px 'Playfair Display', Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("E", 228, 270);

  // Right Green Treasury Seal
  ctx.strokeStyle = "#1e6b3a";
  ctx.lineWidth = 4;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.arc(792, 234, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(30, 107, 58, 0.14)";
  ctx.fill();
  ctx.fillStyle = "#1a5730";
  ctx.font = "800 36px Inter, sans-serif";
  ctx.fillText("$", 792, 246);

  // Central Oval Engraved Portrait Medallion (Jackson-style engraved bust)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(512, 242, 114, 128, 0, 0, Math.PI * 2);
  const ovalGrad = ctx.createRadialGradient(512, 214, 14, 512, 242, 130);
  ovalGrad.addColorStop(0, "#f2f6eb");
  ovalGrad.addColorStop(0.75, "#c4d4b7");
  ovalGrad.addColorStop(1, "#9cb390");
  ctx.fillStyle = ovalGrad;
  ctx.fill();
  ctx.clip();

  // Subtle engraved portrait bust silhouette inside oval
  ctx.fillStyle = "#264332";
  // Shoulders / Coat
  ctx.beginPath();
  ctx.ellipse(512, 366, 98, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  // Collar / Cravat highlight
  ctx.fillStyle = "#dce5d2";
  ctx.beginPath();
  ctx.moveTo(486, 294);
  ctx.lineTo(538, 294);
  ctx.lineTo(512, 344);
  ctx.closePath();
  ctx.fill();
  // Head & Hair
  ctx.fillStyle = "#2c4c39";
  ctx.beginPath();
  ctx.ellipse(512, 224, 46, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  // Swept hair volume
  ctx.fillStyle = "#3a5e48";
  ctx.beginPath();
  ctx.ellipse(512, 186, 52, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  // Engraved face highlight
  ctx.fillStyle = "#d5e0ca";
  ctx.beginPath();
  ctx.ellipse(512, 232, 34, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Subtle facial features
  ctx.fillStyle = "#264332";
  ctx.fillRect(496, 224, 10, 4);
  ctx.fillRect(518, 224, 10, 4);
  ctx.fillRect(509, 230, 5, 14);
  ctx.fillRect(500, 252, 24, 3);

  // Fine engraving cross-hatch over portrait
  ctx.strokeStyle = "rgba(26, 53, 37, 0.16)";
  ctx.lineWidth = 1;
  for (let y = 120; y < 370; y += 5) {
    ctx.beginPath();
    ctx.moveTo(395, y);
    ctx.lineTo(630, y);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp Oval Frame Ring
  ctx.beginPath();
  ctx.ellipse(512, 242, 114, 128, 0, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#21402d";
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

const cashGroup = new THREE.Group();
cashGroup.position.set(0, -1.06, 0.62);
cashGroup.visible = false;
atmGroup.add(cashGroup);

// Crisp, thick 3D stacked bills sharing a single GPU texture for fast rendering
const billMeshes = [];
const billEdgeMat = new THREE.MeshStandardMaterial({ color: 0xd5decb, roughness: 0.85 });
const sharedBillTex = createDollarBillTexture("EL 48210942 A");
const sharedBillTopMat = new THREE.MeshStandardMaterial({ map: sharedBillTex, roughness: 0.72, metalness: 0.02 });
const sharedBillGeo = new THREE.BoxGeometry(1.12, 0.012, 0.56);
const sharedBillMats = [billEdgeMat, billEdgeMat, sharedBillTopMat, sharedBillTopMat, billEdgeMat, billEdgeMat];

for (let i = 0; i < 5; i++) {
  const bill = new THREE.Mesh(sharedBillGeo, sharedBillMats);
  bill.rotation.x = 0.16;
  bill.position.set(0, -i * 0.017, i * 0.008);
  bill.name = "dollar-bill";
  cashGroup.add(bill);
  billMeshes.push(bill);
}

// =========================================================
// 8. ATM STATE MACHINE & LIVE CANVAS UI RENDERER
// =========================================================
const state = {
  screen: "welcome",
  account: "Savings",
  amountInput: "",
  amount: 100,
  pin: "",
  balances: {
    Savings: 2480.0,
    Current: 1120.5,
  },
  timerId: null,
  hitBoxes: [],
};

const anim = {
  cardZ: 0.44,
  cardTargetZ: 0.44,
  cardVisible: false,
  cardBob: false,
  cashZ: 0.5,
  cashTargetZ: 0.5,
  cashY: -1.06,
  cashTargetY: -1.06,
  cashVisible: false,
  cashDispenseProgress: 0,
};

let audioCtx = null;
function playTone(freq, duration = 0.06, type = "sine", gainVal = 0.05) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Optional
  }
}

function clearTimer() {
  if (state.timerId !== null) {
    clearTimeout(state.timerId);
    state.timerId = null;
  }
}

function formatCurrency(val) {
  return "$" + val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function setScreen(next) {
  clearTimer();
  state.screen = next;
  drawScreen();
}

function addButton(x, y, w, h, label, bg, fg, fontSize, radius, onClick) {
  // Real ATM beveled soft-key button (Emerald / Charcoal theme)
  const btnGrad = sctx.createLinearGradient(x, y, x, y + h);
  btnGrad.addColorStop(0, bg);
  btnGrad.addColorStop(1, "#071f17");
  sctx.fillStyle = btnGrad;
  sctx.beginPath();
  sctx.roundRect(x, y, w, h, radius);
  sctx.fill();

  sctx.strokeStyle = "rgba(240, 201, 117, 0.55)";
  sctx.lineWidth = 2.5;
  sctx.stroke();

  sctx.fillStyle = fg;
  sctx.font = `700 ${fontSize}px 'JetBrains Mono', Inter, monospace`;
  sctx.textAlign = "center";
  sctx.textBaseline = "middle";
  sctx.fillText(label, x + w / 2, y + h / 2 + 1);

  state.hitBoxes.push({ x, y, w, h, onClick });
}

function addCancelLink() {
  const x = 198, y = 432, w = 240, h = 44;
  sctx.fillStyle = "rgba(220, 68, 68, 0.18)";
  sctx.beginPath();
  sctx.roundRect(x, y, w, h, 6);
  sctx.fill();
  sctx.strokeStyle = "rgba(248, 113, 113, 0.65)";
  sctx.lineWidth = 2;
  sctx.stroke();

  sctx.fillStyle = "#fca5a5";
  sctx.font = "700 20px 'JetBrains Mono', monospace";
  sctx.textAlign = "center";
  sctx.textBaseline = "middle";
  sctx.fillText("✕ CANCEL", 318, 454);
  state.hitBoxes.push({ x, y, w, h, onClick: cancelTransaction });
}

function setBillCount(amount) {
  const count = Math.max(1, Math.min(5, Math.round(amount / 20)));
  billMeshes.forEach((m, idx) => {
    m.visible = idx < count;
  });
}

function drawAtmChrome() {
  // Authentic deep emerald-charcoal LCD gradient
  const bg = sctx.createLinearGradient(0, 0, 0, 504);
  bg.addColorStop(0, "#0b3326");
  bg.addColorStop(0.55, "#072118");
  bg.addColorStop(1, "#04140f");
  sctx.fillStyle = bg;
  sctx.fillRect(0, 0, 636, 504);

  // Subtle LCD scanlines
  sctx.fillStyle = "rgba(0, 0, 0, 0.08)";
  for (let y = 0; y < 504; y += 4) {
    sctx.fillRect(0, y, 636, 1);
  }

  // Top ATM Status Bar
  sctx.fillStyle = "#04140e";
  sctx.fillRect(0, 0, 636, 50);
  sctx.fillStyle = "#f0c975";
  sctx.fillRect(0, 49, 636, 2);

  sctx.textAlign = "left";
  sctx.textBaseline = "middle";
  sctx.fillStyle = "#f5f0e6";
  sctx.font = "700 18px 'JetBrains Mono', monospace";
  sctx.fillText("EVERYDAY BANK", 22, 26);

  sctx.textAlign = "right";
  sctx.fillStyle = "#f0c975";
  sctx.font = "500 16px 'JetBrains Mono', monospace";
  sctx.fillText("ATM #4821  •  ONLINE", 614, 26);

  // Diagonal glass reflection
  sctx.fillStyle = "rgba(255,255,255,0.045)";
  sctx.beginPath();
  sctx.moveTo(0, 0);
  sctx.lineTo(395, 0);
  sctx.lineTo(195, 504);
  sctx.lineTo(0, 504);
  sctx.closePath();
  sctx.fill();
}

function drawScreen() {
  state.hitBoxes = [];
  drawAtmChrome();

  sctx.textAlign = "center";
  sctx.textBaseline = "middle";

  switch (state.screen) {
    case "welcome": {
      anim.cardVisible = false;
      anim.cardBob = false;
      anim.cashVisible = false;
      emeraldReaderMat.emissive.setHex(0x00d955);
      emeraldGlowLight.color.setHex(0x00ff66);

      sctx.fillStyle = "#f0c975";
      sctx.font = "700 20px 'JetBrains Mono', monospace";
      sctx.fillText("WELCOME", 318, 174);

      sctx.fillStyle = "#ffffff";
      sctx.font = "700 42px 'JetBrains Mono', monospace";
      sctx.fillText("INSERT YOUR CARD", 318, 240);

      sctx.fillStyle = "#4ade80";
      sctx.font = "500 20px 'JetBrains Mono', monospace";
      sctx.fillText("▸ TAP SCREEN TO BEGIN ◂", 318, 316);

      state.hitBoxes.push({
        x: 0, y: 0, w: 636, h: 504,
        onClick: () => {
          playTone(660, 0.06);
          setScreen("insert-card");
        },
      });
      break;
    }

    case "insert-card": {
      anim.cardVisible = true;
      anim.cardTargetZ = 1.06;
      anim.cardBob = true;
      anim.cashVisible = false;

      sctx.fillStyle = "#f0c975";
      sctx.font = "700 20px 'JetBrains Mono', monospace";
      sctx.fillText("CARD READER READY", 318, 174);

      sctx.fillStyle = "#ffffff";
      sctx.font = "700 42px 'JetBrains Mono', monospace";
      sctx.fillText("INSERT YOUR CARD", 318, 240);

      sctx.fillStyle = "#4ade80";
      sctx.font = "500 20px 'JetBrains Mono', monospace";
      sctx.fillText("CHIP FACING UP  •  PUSH CARD IN", 318, 316);
      break;
    }

    case "reading-card": {
      anim.cardVisible = true;
      anim.cardBob = false;
      anim.cardTargetZ = 0.44;
      emeraldReaderMat.emissive.setHex(0xf5b942);
      emeraldGlowLight.color.setHex(0xf5b942);

      sctx.fillStyle = "#fbbf24";
      sctx.font = "700 36px 'JetBrains Mono', monospace";
      sctx.fillText("READING CHIP...", 318, 232);

      sctx.fillStyle = "#bae6fd";
      sctx.font = "500 20px 'JetBrains Mono', monospace";
      sctx.fillText("PLEASE DO NOT REMOVE CARD", 318, 294);

      state.timerId = setTimeout(() => {
        playTone(880, 0.08);
        setScreen("choose-account");
      }, 1050);
      break;
    }

    case "choose-account": {
      anim.cardVisible = false;
      anim.cashVisible = false;
      emeraldReaderMat.emissive.setHex(0x00d955);
      emeraldGlowLight.color.setHex(0x00ff66);

      sctx.fillStyle = "#f0c975";
      sctx.font = "700 28px 'JetBrains Mono', monospace";
      sctx.fillText("SELECT ACCOUNT", 318, 114);

      addButton(54, 176, 250, 194, "▸ SAVINGS", "#0f6b46", "#ffffff", 28, 8, () => {
        playTone(720, 0.05);
        state.account = "Savings";
        setScreen("choose-transaction");
      });
      addButton(332, 176, 250, 194, "▸ CURRENT", "#0b4a31", "#ffffff", 28, 8, () => {
        playTone(720, 0.05);
        state.account = "Current";
        setScreen("choose-transaction");
      });
      addCancelLink();
      break;
    }

    case "choose-transaction": {
      sctx.fillStyle = "#f0c975";
      sctx.font = "700 26px 'JetBrains Mono', monospace";
      sctx.fillText("SELECT TRANSACTION", 318, 98);

      sctx.fillStyle = "#4ade80";
      sctx.font = "700 18px 'JetBrains Mono', monospace";
      sctx.fillText(`ACCOUNT: ${state.account.toUpperCase()}`, 318, 138);

      addButton(54, 176, 250, 194, "▸ WITHDRAW", "#0f6b46", "#ffffff", 28, 8, () => {
        playTone(720, 0.05);
        state.amountInput = "";
        setScreen("choose-amount");
      });
      addButton(332, 176, 250, 194, "▸ BALANCE", "#0b4a31", "#ffffff", 28, 8, () => {
        playTone(720, 0.05);
        setScreen("balance");
      });
      addCancelLink();
      break;
    }

    case "balance": {
      sctx.fillStyle = "#f0c975";
      sctx.font = "700 26px 'JetBrains Mono', monospace";
      sctx.fillText("AVAILABLE BALANCE", 318, 102);

      sctx.fillStyle = "#bae6fd";
      sctx.font = "700 18px 'JetBrains Mono', monospace";
      sctx.fillText(`ACCOUNT: ${state.account.toUpperCase()}`, 318, 144);

      sctx.fillStyle = "#4ade80";
      sctx.font = "700 62px 'JetBrains Mono', monospace";
      sctx.fillText(formatCurrency(state.balances[state.account]), 318, 240);

      addButton(168, 326, 300, 74, "◂ BACK", "#0b4a31", "#ffffff", 24, 8, () => {
        playTone(620, 0.05);
        setScreen("choose-transaction");
      });
      addCancelLink();
      break;
    }

    case "choose-amount": {
      sctx.fillStyle = "#f0c975";
      sctx.font = "700 28px 'JetBrains Mono', monospace";
      sctx.fillText("ENTER WITHDRAWAL AMOUNT", 318, 108);

      // Live Amount Input Box
      sctx.fillStyle = "#04140e";
      sctx.beginPath();
      sctx.roundRect(118, 148, 400, 106, 10);
      sctx.fill();
      sctx.strokeStyle = "#f0c975";
      sctx.lineWidth = 3;
      sctx.stroke();

      const displayAmt = state.amountInput ? `$${Number(state.amountInput).toLocaleString("en-US")}` : "$0";
      sctx.fillStyle = state.amountInput ? "#4ade80" : "#47698f";
      sctx.font = "700 58px 'JetBrains Mono', monospace";
      sctx.fillText(displayAmt, 318, 204);

      sctx.fillStyle = "#bae6fd";
      sctx.font = "500 18px 'JetBrains Mono', monospace";
      sctx.fillText("USE KEYPAD TO TYPE AMOUNT • PRESS ENTER", 318, 286);

      const canConfirm = Number(state.amountInput) > 0;
      addButton(158, 326, 320, 74, "▸ CONFIRM AMOUNT", canConfirm ? "#0f6b46" : "#182c47", canConfirm ? "#ffffff" : "#64748b", 22, 8, () => {
        if (canConfirm) confirmAmount();
      });
      addCancelLink();
      break;
    }

    case "enter-pin": {
      sctx.fillStyle = "#f0c975";
      sctx.font = "700 32px 'JetBrains Mono', monospace";
      sctx.fillText("ENTER YOUR PIN", 318, 126);

      const dots = "●".repeat(state.pin.length) + "○".repeat(4 - state.pin.length);
      sctx.fillStyle = "#4ade80";
      sctx.font = "700 64px 'JetBrains Mono', monospace";
      sctx.fillText(dots.split("").join("  "), 318, 240);

      sctx.fillStyle = "#bae6fd";
      sctx.font = "500 20px 'JetBrains Mono', monospace";
      sctx.fillText("USE THE KEYPAD BELOW", 318, 344);

      addCancelLink();
      break;
    }

    case "preparing-cash": {
      anim.cashVisible = false;
      sctx.fillStyle = "#fbbf24";
      sctx.font = "700 32px 'JetBrains Mono', monospace";
      sctx.fillText("PROCESSING TRANSACTION...", 318, 206);

      sctx.fillStyle = "#ffffff";
      sctx.font = "700 68px 'JetBrains Mono', monospace";
      sctx.fillText(`$${state.amount}.00`, 318, 298);

      state.timerId = setTimeout(() => {
        playTone(520, 0.12, "triangle", 0.04);
        setScreen("dispensing-cash");
      }, 900);
      break;
    }

    case "dispensing-cash": {
      setBillCount(state.amount);
      anim.cashVisible = true;
      anim.cashZ = 0.52;
      anim.cashTargetZ = 1.04;
      anim.cashY = -1.06;
      anim.cashTargetY = -1.06;
      anim.cashDispenseProgress = 0;

      sctx.fillStyle = "#f0c975";
      sctx.font = "700 34px 'JetBrains Mono', monospace";
      sctx.fillText("DISPENSING CASH...", 318, 206);

      sctx.fillStyle = "#4ade80";
      sctx.font = "700 68px 'JetBrains Mono', monospace";
      sctx.fillText(`$${state.amount}.00`, 318, 298);

      state.timerId = setTimeout(() => {
        playTone(880, 0.09);
        setScreen("collect-cash");
      }, 950);
      break;
    }

    case "collect-cash": {
      setBillCount(state.amount);
      anim.cashVisible = true;
      anim.cashTargetZ = 1.18;
      anim.cashTargetY = -1.06;

      sctx.fillStyle = "#ffffff";
      sctx.font = "700 34px 'JetBrains Mono', monospace";
      sctx.fillText("PLEASE TAKE YOUR CASH", 318, 206);

      sctx.fillStyle = "#4ade80";
      sctx.font = "700 68px 'JetBrains Mono', monospace";
      sctx.fillText(`$${state.amount}.00`, 318, 298);
      break;
    }

    case "take-card": {
      anim.cashVisible = false;
      anim.cardVisible = true;
      anim.cardZ = 0.44;
      anim.cardTargetZ = 1.06;
      anim.cardBob = true;

      sctx.fillStyle = "#4ade80";
      sctx.font = "700 38px 'JetBrains Mono', monospace";
      sctx.fillText("PLEASE TAKE YOUR CARD", 318, 252);
      break;
    }

    case "complete": {
      anim.cardVisible = false;
      anim.cardBob = false;
      anim.cashVisible = false;

      sctx.fillStyle = "#4ade80";
      sctx.font = "700 40px 'JetBrains Mono', monospace";
      sctx.fillText("TRANSACTION COMPLETE", 318, 168);

      sctx.fillStyle = "#bae6fd";
      sctx.font = "500 22px 'JetBrains Mono', monospace";
      sctx.fillText("THANK YOU FOR BANKING WITH US", 318, 232);

      addButton(148, 304, 340, 80, "▸ NEW TRANSACTION", "#0f6b46", "#ffffff", 24, 8, () => {
        playTone(660, 0.06);
        setScreen("welcome");
      });
      break;
    }

    case "cancelled": {
      anim.cashVisible = false;
      anim.cardVisible = true;
      anim.cardZ = 0.44;
      anim.cardTargetZ = 1.06;
      anim.cardBob = true;

      sctx.fillStyle = "#f87171";
      sctx.font = "700 34px 'JetBrains Mono', monospace";
      sctx.fillText("TRANSACTION CANCELLED", 318, 224);

      sctx.fillStyle = "#4ade80";
      sctx.font = "500 22px 'JetBrains Mono', monospace";
      sctx.fillText("PLEASE REMOVE YOUR CARD", 318, 288);
      break;
    }
  }

  screenTexture.needsUpdate = true;
}

function handleAmountKey(key) {
  if (state.screen !== "choose-amount") return;
  const physMesh = physKeyMap.get(key === "back" ? "clear" : key);
  if (physMesh) physMesh.userData.pressTimer = 0.16;

  if (key === "clear") {
    playTone(440, 0.05);
    state.amountInput = "";
    drawScreen();
    return;
  }
  if (key === "back") {
    playTone(480, 0.05);
    state.amountInput = state.amountInput.slice(0, -1);
    drawScreen();
    return;
  }
  if (key === "enter") {
    confirmAmount();
    return;
  }
  if (/^\d$/.test(key) && state.amountInput.length < 4) {
    if (state.amountInput === "" && key === "0") return;
    playTone(760, 0.045);
    state.amountInput += key;
    drawScreen();
  }
}

function confirmAmount() {
  const val = Number(state.amountInput);
  if (!val || val <= 0) return;
  playTone(880, 0.06);
  state.amount = Math.min(val, Math.floor(state.balances[state.account]));
  if (state.amount <= 0) state.amount = val;
  state.pin = "";
  setScreen("enter-pin");
}

function handlePinKey(key) {
  if (state.screen !== "enter-pin") return;
  const physMesh = physKeyMap.get(key === "back" ? "clear" : key);
  if (physMesh) physMesh.userData.pressTimer = 0.16;

  if (key === "clear") {
    playTone(440, 0.05);
    state.pin = "";
    drawScreen();
    return;
  }
  if (key === "back") {
    playTone(480, 0.05);
    state.pin = state.pin.slice(0, -1);
    drawScreen();
    return;
  }
  if (key === "enter" && state.pin.length === 4) {
    confirmPin();
    return;
  }
  if (/^\d$/.test(key) && state.pin.length < 4) {
    playTone(760, 0.045);
    state.pin += key;
    drawScreen();
    if (state.pin.length === 4) {
      state.timerId = setTimeout(confirmPin, 420);
    }
  }
}

function confirmPin() {
  state.balances[state.account] = Math.max(0, state.balances[state.account] - state.amount);
  playTone(960, 0.08);
  setScreen("preparing-cash");
}

function cancelTransaction() {
  playTone(360, 0.09);
  setScreen("cancelled");
}

// =========================================================
// 9. 3D RAYCASTING
// =========================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function getIntersects(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const targets = [screenMesh, ...physKeyMeshes];
  if (cardMesh.visible) targets.push(cardMesh);
  if (cashGroup.visible) targets.push(...billMeshes.filter((b) => b.visible));
  return raycaster.intersectObjects(targets, false);
}

renderer.domElement.addEventListener("pointerdown", (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

let lastHoverCheck = 0;
renderer.domElement.addEventListener("pointermove", (e) => {
  const now = performance.now();
  if (now - lastHoverCheck < 50) return;
  lastHoverCheck = now;
  const hits = getIntersects(e.clientX, e.clientY);
  let interactive = false;
  if (hits.length > 0) {
    const hit = hits[0];
    if (hit.object === screenMesh && hit.uv) {
      const cx = hit.uv.x * 636;
      const cy = (1 - hit.uv.y) * 504;
      interactive = state.hitBoxes.some((b) => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h);
    } else if (hit.object === cardMesh && ["insert-card", "take-card", "cancelled"].includes(state.screen)) {
      interactive = true;
    } else if (hit.object.name === "dollar-bill" && state.screen === "collect-cash") {
      interactive = true;
    } else if (hit.object.userData?.type === "phys-key") {
      interactive = true;
    }
  }
  renderer.domElement.style.cursor = interactive ? "pointer" : "grab";
});

renderer.domElement.addEventListener("pointerup", (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;

  const hits = getIntersects(e.clientX, e.clientY);
  if (hits.length === 0) return;

  const hit = hits[0];

  if (hit.object === screenMesh && hit.uv) {
    const cx = hit.uv.x * 636;
    const cy = (1 - hit.uv.y) * 504;
    for (const box of state.hitBoxes) {
      if (cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h) {
        box.onClick();
        return;
      }
    }
    return;
  }

  if (hit.object === cardMesh) {
    if (state.screen === "insert-card") {
      playTone(540, 0.08);
      setScreen("reading-card");
    } else if (state.screen === "take-card") {
      playTone(780, 0.08);
      setScreen("complete");
    } else if (state.screen === "cancelled") {
      playTone(620, 0.07);
      setScreen("welcome");
    }
    return;
  }

  if (hit.object.name === "dollar-bill" && state.screen === "collect-cash") {
    playTone(840, 0.08);
    anim.cashTargetZ = 2.05;
    anim.cashTargetY = -1.25;
    state.timerId = setTimeout(() => {
      setScreen("take-card");
    }, 450);
    return;
  }

  if (hit.object.userData?.type === "phys-key") {
    hit.object.userData.pressTimer = 0.16;
    const k = hit.object.userData.key;
    if (k === "cancel" && !["welcome", "insert-card", "complete", "cancelled"].includes(state.screen)) {
      cancelTransaction();
    } else if (state.screen === "choose-amount") {
      handleAmountKey(k);
    } else if (state.screen === "enter-pin") {
      handlePinKey(k);
    } else {
      playTone(600, 0.04);
    }
  }
});

document.addEventListener("keydown", (e) => {
  if (state.screen === "choose-amount") {
    if (/^\d$/.test(e.key)) handleAmountKey(e.key);
    else if (e.key === "Backspace") handleAmountKey("back");
    else if (e.key === "Enter") handleAmountKey("enter");
    else if (e.key === "Escape") cancelTransaction();
  } else if (state.screen === "enter-pin") {
    if (/^\d$/.test(e.key)) handlePinKey(e.key);
    else if (e.key === "Backspace") handlePinKey("back");
    else if (e.key === "Enter") handlePinKey("enter");
    else if (e.key === "Escape") cancelTransaction();
  }
});

// =========================================================
// 10. ANIMATION LOOP
// =========================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  controls.update();

  // Pulsing Emerald Card Reader Glow
  if (["welcome", "insert-card", "take-card", "cancelled"].includes(state.screen)) {
    const pulse = 1.15 + Math.sin(elapsed * 4.2) * 0.45;
    emeraldReaderMat.emissiveIntensity = pulse;
    emeraldGlowLight.intensity = 0.55 + Math.sin(elapsed * 4.2) * 0.25;
  } else {
    emeraldReaderMat.emissiveIntensity = 1.25;
    emeraldGlowLight.intensity = 0.65;
  }

  // Smooth Motorized 3D Bank Card Insertion & Ejection
  cardMesh.visible = anim.cardVisible;
  if (anim.cardVisible) {
    anim.cardZ += (anim.cardTargetZ - anim.cardZ) * Math.min(1, dt * 4.2);
    const bob = anim.cardBob ? Math.sin(elapsed * 2.8) * 0.015 : 0;
    cardMesh.position.z = anim.cardZ + bob;
  }

  // Smooth Motorized 3D Cash Dispenser Feed with Subtle Realistic Flutter
  cashGroup.visible = anim.cashVisible;
  if (anim.cashVisible) {
    anim.cashZ += (anim.cashTargetZ - anim.cashZ) * Math.min(1, dt * 3.8);
    anim.cashY += (anim.cashTargetY - anim.cashY) * Math.min(1, dt * 4.2);
    cashGroup.position.z = anim.cashZ;
    cashGroup.position.y = anim.cashY;
    const flutter = state.screen === "dispensing-cash" ? Math.sin(elapsed * 22) * 0.004 : 0;
    cashGroup.rotation.x = flutter;
  }

  // Physical 3D Key Press Spring-Back
  for (const k of physKeyMeshes) {
    if (k.userData.pressTimer > 0) {
      k.userData.pressTimer = Math.max(0, k.userData.pressTimer - dt);
      k.position.y = k.userData.baseY - 0.024;
    } else {
      k.position.y = k.userData.baseY;
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

drawScreen();
animate();

// EP07 DEMO 12s v4 - estilo/personagem EP04, cenario ORIGINAL Ricks: canion/deserto/ponte (SEM cidade), chefe roxo FORTE.
// Personagem: RicksCharacter2D do EP04 (characters_ep07_v4.js = copia fiel de
// characters_ep04.js): Zeca = driver_smug (bone azul/moletom vermelho) + pernas
// palito desenhadas por overlay; chefe = traffic_chief (colete lima/quepe) com
// overlay roxo progressivo + dedo na folga.
// Cidade: textures_ep07_v2.js = copia fiel de textures_ep04.js (fachadas
// coloridas, ceu daylight, asfalto/calcada) + builders copiados verbatim do
// scene3d_ep04.js (buildStylizedCar/buildColorBuilding/buildStreetTree/
// buildTrafficCone) + specs de predios/arvores/skyline/luz do EP04.
// Cenario novo: viaduto ferroviario (2 trilhos paralelos) cruzando a avenida
// da cidade EP04. Legenda BRANCA #FFFFFF contorno preto, linha unica,
// y_baseline 0.848, exposure 1.08, fov 44. SEM pill HUD: placas diegeticas.
// Beats: 0-4 serra grande/folga/12m | 4-10 aereo dois trilhos + OBRA DIA 1 |
// 10-12 chefe roxo com dedo na folga. 100% deterministico (t = f/30).
import * as THREE from 'three';
import { RicksCharacter2D } from './characters_ep07_v4.js';
import {
  createAwningTexture,
  createBarricadeTexture,
  createBuildingFacadeTexture,
  createCarShadowTexture,
  createCityAsphaltTextures,
  createDaylightSkyTexture,
  createGlintTexture,
  createPareSignTexture,
  createSidewalkTextures,
  createWarningSubSignTexture,
  mulberry32,
} from './textures_ep07_v2.js';

let TS = { blocos_legenda: [] };
export function definirTimestamps(ts) { if (ts && ts.blocos_legenda) TS = ts; }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08; // exposure EP04
document.body.appendChild(renderer.domElement);

const hud = document.createElement('canvas');
hud.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
document.body.appendChild(hud);
const hudCtx = hud.getContext('2d');
let W = 540, H = 960;

export function ajustarTamanho(w, h) {
  W = w; H = h;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px';
  renderer.domElement.style.height = h + 'px';
  hud.width = w; hud.height = h;
  hud.style.width = w + 'px'; hud.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(44, 540 / 960, 0.1, 500); // fov EP04

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, k) { return a + (b - a) * clamp(k, 0, 1); }
function smooth(a, b, x) { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }
function easeIO(k) { k = clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

// ---------- builders copiados VERBATIM do scene3d_ep04.js (linhas 113-436) ----------
function buildStylizedCar(bodyColor = 0xa81e35, options = {}) {
  const car = new THREE.Group();
  const roofColor = options.roofColor !== undefined ? options.roofColor : bodyColor;
  const isTaxi = Boolean(options.taxi);
  const racingBrakes = Boolean(options.racingBrakes);

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.24, metalness: 0.28 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.26, metalness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x263f5c,
    emissive: 0x162b42,
    emissiveIntensity: 0.32,
    roughness: 0.10,
    metalness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d2028, roughness: 0.68, metalness: 0.26 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf6, roughness: 0.18, metalness: 0.80 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x191b20, roughness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffe999, emissiveIntensity: 0.82, roughness: 0.18 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xe5222c, emissive: 0xc2161e, emissiveIntensity: 0.70, roughness: 0.22 });

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.08, 0.34);
  bodyShape.lineTo(-1.68, 0.34);
  bodyShape.absarc(-1.26, 0.34, 0.41, Math.PI, 0, true);
  bodyShape.lineTo(0.84, 0.34);
  bodyShape.absarc(1.26, 0.34, 0.41, Math.PI, 0, true);
  bodyShape.lineTo(2.08, 0.36);
  bodyShape.quadraticCurveTo(2.18, 0.66, 2.02, 0.88);
  bodyShape.lineTo(0.88, 0.96);
  bodyShape.lineTo(-1.98, 0.96);
  bodyShape.quadraticCurveTo(-2.12, 0.72, -2.08, 0.34);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.58,
    bevelEnabled: true,
    bevelThickness: 0.10,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 12,
  });
  bodyGeo.translate(0, 0, -0.79);
  bodyGeo.rotateY(-Math.PI * 0.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  car.add(bodyMesh);

  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.32, 0.92);
  cabShape.lineTo(-0.84, 1.44);
  cabShape.quadraticCurveTo(-0.70, 1.50, -0.50, 1.50);
  cabShape.lineTo(0.30, 1.50);
  cabShape.quadraticCurveTo(0.48, 1.48, 0.62, 1.38);
  cabShape.lineTo(0.94, 0.92);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.28,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  cabGeo.translate(0, 0, -0.64);
  cabGeo.rotateY(-Math.PI * 0.5);
  const cabMesh = new THREE.Mesh(cabGeo, roofMat);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  car.add(cabMesh);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.54, 0.05), glassMat);
  windshield.position.set(0, 1.22, 0.77);
  windshield.rotation.x = -0.58;
  car.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.52, 0.05), glassMat);
  rearGlass.position.set(0, 1.21, -1.04);
  rearGlass.rotation.x = 0.72;
  car.add(rearGlass);

  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(-1.04, 0.98);
  sideWinShape.lineTo(-0.74, 1.39);
  sideWinShape.lineTo(0.34, 1.39);
  sideWinShape.lineTo(0.72, 0.98);
  sideWinShape.closePath();
  const sideWinGeo = new THREE.ExtrudeGeometry(sideWinShape, { depth: 1.45, bevelEnabled: false });
  sideWinGeo.translate(0, 0, -0.725);
  sideWinGeo.rotateY(-Math.PI * 0.5);
  car.add(new THREE.Mesh(sideWinGeo, glassMat));

  for (const sx of [-0.88, 0.88]) {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.14), bodyMat);
    mir.position.set(sx, 1.02, 0.62);
    car.add(mir);
  }

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.08), trimMat);
  grille.position.set(0, 0.58, 2.15);
  car.add(grille);

  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.04), chromeMat);
  plateF.position.set(0, 0.43, 2.20);
  car.add(plateF);

  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.09), headMat);
    hl.position.set(sx, 0.74, 2.12);
    car.add(hl);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.15, 0.08), tailMat);
  tailBar.position.set(0, 0.76, -2.12);
  car.add(tailBar);

  const fBump = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.18), trimMat);
  fBump.position.set(0, 0.40, 2.12);
  car.add(fBump);
  const rBump = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.18), trimMat);
  rBump.position.set(0, 0.40, -2.12);
  car.add(rBump);

  if (isTaxi) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.18, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xfff2a8, emissive: 0xf4c830, emissiveIntensity: 0.48, roughness: 0.3 })
    );
    sign.position.set(0, 1.62, -0.10);
    sign.castShadow = true;
    car.add(sign);
  }

  // Faixa lateral esportiva + aerofolio para taxis com freio de corrida (Ato 3!)
  if (racingBrakes && options.stripeTex) {
    const stripeMat = new THREE.MeshStandardMaterial({ map: options.stripeTex, roughness: 0.35 });
    for (const sx of [-0.885, 0.885]) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.38), stripeMat);
      decal.position.set(sx, 0.66, -0.02);
      decal.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      car.add(decal);
    }
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.26), tailMat);
    wing.position.set(0, 1.18, -1.92);
    car.add(wing);
    for (const sx of [-0.55, 0.55]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.16), trimMat);
      strut.position.set(sx, 1.04, -1.92);
      car.add(strut);
    }
  }

  // 4 Rodas detalhadas + pincas de freio de corrida vermelhas brilhantes quando racingBrakes=true
  const wheels = [];
  const wheelCoords = [
    [-0.84, 0.36, 1.26],
    [0.84, 0.36, 1.26],
    [-0.84, 0.36, -1.26],
    [0.84, 0.36, -1.26],
  ];
  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.25, 16);
  tireGeo.rotateZ(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.27, 14);
  rimGeo.rotateZ(Math.PI * 0.5);
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1e1e,
    emissiveIntensity: 0.72,
    roughness: 0.24,
  });
  for (const [wx, wy, wz] of wheelCoords) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    wg.add(rim);
    if (racingBrakes) {
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.18, 0.15), caliperMat);
      caliper.position.set(0, 0.08, 0.12);
      wg.add(caliper);
    }
    car.add(wg);
    wheels.push(wg);
  }

  if (options.miniDriver) {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#F4EFE6';
    ctx.strokeStyle = '#060501';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(64, 60, 42, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(50, 56, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(78, 56, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#060501';
    ctx.beginPath();
    ctx.arc(50, 56, 4, 0, Math.PI * 2);
    ctx.arc(78, 56, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(64, 78, 8, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mini = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.46),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })
    );
    mini.position.set(-0.30, 1.24, 0.84);
    mini.rotation.x = -0.45;
    car.add(mini);
  }

  // Sombra de contato marcada colada no asfalto
  if (options.shadowTex) {
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.34, 4.78),
      new THREE.MeshBasicMaterial({
        map: options.shadowTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    contactShadow.rotation.x = -Math.PI * 0.5;
    contactShadow.position.set(0, 0.028, 0);
    car.add(contactShadow);
  }

  car.userData.wheels = wheels;
  return car;
}

function buildColorBuilding(w, h, d, facadeTex, trimColor = 0xf6f4ee, roofColor = 0xd6d2c8) {
  const g = new THREE.Group();
  const facMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.62, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.78 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    facMat, facMat, roofMat, roofMat, facMat, facMat,
  ]);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.42, d + 0.45), trimMat);
  cornice.position.y = h + 0.16;
  cornice.castShadow = true;
  g.add(cornice);

  const baseBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.36, d + 0.22), trimMat);
  baseBand.position.y = 0.20;
  g.add(baseBand);

  return g;
}

function buildStreetTree(seed = 1) {
  const rand = mulberry32(40550 + seed * 13);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5538, roughness: 0.88 });
  const leafMatA = new THREE.MeshStandardMaterial({ color: 0x5ca838, roughness: 0.78 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: 0x76bf46, roughness: 0.76 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.2, 8), trunkMat);
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  g.add(trunk);

  const puffs = [
    [0, 2.75, 0, 1.05, leafMatA],
    [-0.55, 2.45, 0.35, 0.78, leafMatB],
    [0.58, 2.50, -0.25, 0.82, leafMatB],
    [0.10, 3.25, 0.15, 0.72, leafMatB],
  ];
  for (const [px, py, pz, r, mat] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * (0.92 + rand() * 0.16), 12, 10), mat);
    m.position.set(px, py, pz);
    m.scale.set(1.08, 0.88, 1.04);
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

function buildTrafficCone() {
  const g = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xff621a, roughness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8f8f5, emissive: 0x444444, emissiveIntensity: 0.2, roughness: 0.35 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x22252c, roughness: 0.75 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), baseMat);
  base.position.y = 0.03;
  base.castShadow = true;
  g.add(base);

  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.17, 0.72, 14), orangeMat);
  cone.position.y = 0.39;
  cone.castShadow = true;
  g.add(cone);

  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.112, 0.13, 14), whiteMat);
  band1.position.y = 0.51;
  g.add(band1);

  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.148, 0.11, 14), whiteMat);
  band2.position.y = 0.28;
  g.add(band2);
  return g;
}



// ---------- placas diegeticas (canvas, no mundo) ----------
function signTexture(lines, { bg = '#FFC400', fg = '#141414', border = '#141414', w = 512, h = 320, font = 150 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = border; x.lineWidth = 22; x.strokeRect(14, 14, w - 28, h - 28);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => {
    let fs = font;
    x.font = `900 ${fs}px "Noto Sans", Arial, sans-serif`;
    while (x.measureText(l).width > w - 70 && fs > 30) { fs -= 8; x.font = `900 ${fs}px "Noto Sans", Arial, sans-serif`; }
    x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (h / (lines.length + 0.55)));
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function board(w, h, tex) {
  const back = new THREE.MeshStandardMaterial({ color: 0xd0d4dc, roughness: 0.6 });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), [back, back, back, back, face, back]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const poleMat = new THREE.MeshStandardMaterial({ color: 0x7c8694, roughness: 0.35, metalness: 0.65 });
function pole(h) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, h, 10), poleMat);
  p.position.y = h / 2; p.castShadow = true;
  return p;
}

// ---------- cidade EP04 (luz, ceu, avenida, predios, arvores, skyline) ----------
const daySky = new THREE.Mesh(
  new THREE.SphereGeometry(240, 32, 20),
  new THREE.MeshBasicMaterial({ map: createDaylightSkyTexture(), side: THREE.BackSide, depthWrite: false })
);
scene.add(daySky);
scene.fog = new THREE.Fog(0xd2e8fb, 56, 180); // fog diurno EP04

scene.add(new THREE.HemisphereLight(0xe4f3ff, 0xcac0ac, 1.02));
const sun = new THREE.DirectionalLight(0xfff8e6, 1.80);
sun.position.set(16, 26, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 2; sun.shadow.camera.far = 92;
sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
sun.shadow.bias = -0.0006;
scene.add(sun);
const skyFill = new THREE.DirectionalLight(0xb2d8ff, 0.48);
skyFill.position.set(-14, 12, -10);
scene.add(skyFill);

const asphaltTex = createCityAsphaltTextures(1, 16);
const sidewalkTex = createSidewalkTextures(2, 22);
const tealTex = createBuildingFacadeTexture('teal', 5, 3, 1);
const terraTex = createBuildingFacadeTexture('terracotta', 5, 4, 2);
const creamTex = createBuildingFacadeTexture('cream', 4, 3, 3);
const skyScrapeTexA = createBuildingFacadeTexture('skyscraper', 6, 8, 4);
const skyScrapeTexB = createBuildingFacadeTexture('skyscraper', 5, 7, 5);
const awningGreenTex = createAwningTexture('#198766', '#F6F4EE');
const awningRedTex = createAwningTexture('#D13038', '#F6F4EE');
const carShadowTex = createCarShadowTexture();

const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex.map, bumpMap: asphaltTex.bumpMap, bumpScale: 0.03, roughness: 0.84, metalness: 0.04 });
const walkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex.map, bumpMap: sidewalkTex.bumpMap, bumpScale: 0.02, roughness: 0.88 });
const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.72 });
const yellowPaintMat = new THREE.MeshStandardMaterial({ color: 0xf6c92a, roughness: 0.65 });
const curbMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.82 });

const city = new THREE.Group(); city.visible = false; scene.add(city); // v4: cidade REMOVIDA (Lucas 11:37)
const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 150.0), roadMat);
mainRoad.rotation.x = -Math.PI * 0.5; mainRoad.receiveShadow = true; city.add(mainRoad);
const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(58.0, 12.0), roadMat);
crossRoad.rotation.x = -Math.PI * 0.5; crossRoad.position.set(0, 0.005, -13.5);
crossRoad.receiveShadow = true; city.add(crossRoad);
for (const sx of [-11.5, 11.5]) {
  const sw = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.18, 150.0), walkMat);
  sw.position.set(sx, 0.09, 0); sw.receiveShadow = true; city.add(sw);
}
for (let z = -60; z <= 42; z += 4.2) {
  if (z > -20.5 && z < -6.5) continue;
  for (const lx of [-4.0, 4.0]) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 2.2), whitePaintMat);
    dash.rotation.x = -Math.PI * 0.5; dash.position.set(lx, 0.014, z); city.add(dash);
  }
}
for (const cxLine of [-0.18, 0.18]) {
  const cLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 140.0), yellowPaintMat);
  cLine.rotation.x = -Math.PI * 0.5; cLine.position.set(cxLine, 0.013, 0); city.add(cLine);
}
for (const cz of [-7.8, -19.2]) {
  for (let x = -6.8; x <= 6.8; x += 1.25) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 2.7), whitePaintMat);
    bar.rotation.x = -Math.PI * 0.5; bar.position.set(x, 0.018, cz); city.add(bar);
  }
}
// specs de predios do EP04 (mesmas posicoes/cores)
const buildingSpecs = [
  { x: -16.8, z: -18.5, w: 11.0, h: 9.0, d: 10.0, tex: tealTex, awning: awningGreenTex },
  { x: -17.0, z: -32.0, w: 11.5, h: 11.2, d: 11.0, tex: terraTex, awning: null },
  { x: -17.0, z: -46.0, w: 11.0, h: 9.8, d: 10.5, tex: creamTex, awning: null },
  { x: -16.8, z: 5.5, w: 10.5, h: 8.6, d: 11.5, tex: creamTex, awning: awningRedTex },
  { x: -17.0, z: 19.0, w: 11.0, h: 10.4, d: 11.0, tex: terraTex, awning: null },
  { x: 16.5, z: -18.0, w: 11.0, h: 9.6, d: 10.5, tex: terraTex, awning: awningRedTex },
  { x: 16.8, z: -31.5, w: 11.2, h: 8.8, d: 10.5, tex: tealTex, awning: null },
  { x: 16.8, z: -45.0, w: 11.0, h: 11.4, d: 10.5, tex: terraTex, awning: null },
  { x: 16.5, z: -4.0, w: 10.5, h: 10.8, d: 10.0, tex: creamTex, awning: null },
  { x: 16.8, z: 10.0, w: 11.0, h: 9.2, d: 11.0, tex: tealTex, awning: awningGreenTex },
];
for (const b of buildingSpecs) {
  const bld = buildColorBuilding(b.w, b.h, b.d, b.tex);
  bld.position.set(b.x, 0, b.z); city.add(bld);
  if (b.awning) {
    const aw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, b.d * 0.68),
      new THREE.MeshStandardMaterial({ map: b.awning, roughness: 0.65 }));
    aw.position.set(b.x + (b.x < 0 ? b.w * 0.5 + 0.58 : -b.w * 0.5 - 0.58), 3.1, b.z);
    aw.rotation.z = b.x < 0 ? -0.26 : 0.26; city.add(aw);
  }
}
const treeCoords = [[-9.6, -15.5], [-9.6, -27.5], [9.6, -15.5], [9.6, -26.5], [9.6, 8.5], [-9.6, 9.5], [9.6, -8.5], [-9.6, -8.5]];
treeCoords.forEach(([tx, tz], i) => {
  const tr = buildStreetTree(i + 1); tr.position.set(tx, 0.18, tz); city.add(tr);
});
const skylineSpecs = [
  { x: -24, z: -62, w: 11, h: 30, d: 10, tex: skyScrapeTexA },
  { x: -11, z: -68, w: 12, h: 38, d: 11, tex: skyScrapeTexB },
  { x: 0, z: -72, w: 13, h: 24, d: 11, tex: creamTex },
  { x: 11, z: -64, w: 11, h: 34, d: 10, tex: skyScrapeTexA },
  { x: 24, z: -58, w: 10, h: 28, d: 10, tex: skyScrapeTexB },
  { x: -34, z: -50, w: 10, h: 22, d: 10, tex: terraTex },
  { x: -2, z: -58, w: 14, h: 11, d: 8, tex: tealTex },
];
for (const s of skylineSpecs) {
  const sk = buildColorBuilding(s.w, s.h, s.d, s.tex, 0xeef4fa, 0xcad6e4);
  sk.position.set(s.x, 0, s.z); city.add(sk);
}
// props de rua EP04: placas PARE empilhadas, cones, barricada
const pareTex = createPareSignTexture();
const subTex = createWarningSubSignTexture('OBRA', 'DESVIO');
for (const [px, pz, ry] of [[-9.86, -6.2, 0.22], [9.86, 6.4, -0.3]]) {
  const g = new THREE.Group();
  g.add(pole(3.2));
  for (let i = 0; i < 2; i++) {
    const plate = board(0.72, 0.72, pareTex);
    plate.position.y = 2.5 + i * 0.78; plate.rotation.z = i ? -0.04 : 0.02; g.add(plate);
  }
  const sub = board(0.66, 0.34, subTex); sub.position.y = 1.95; g.add(sub);
  g.position.set(px, 0.18, pz); g.rotation.y = ry; city.add(g);
}
for (const [cx, cz] of [[-7.75, -5.4], [-7.75, -7.2], [7.75, 5.6], [7.75, 7.4], [-7.75, 4.8], [7.75, -4.6]]) {
  const cone = buildTrafficCone(); cone.position.set(cx, 0.18, cz); city.add(cone);
}
const barMat = new THREE.MeshStandardMaterial({ map: createBarricadeTexture(), roughness: 0.5 });
const barBack = new THREE.MeshStandardMaterial({ color: 0xd0d4dc, roughness: 0.6 });
for (const [bx, bz, ry] of [[-5.8, -6.0, 0.15], [5.9, 6.2, -0.12]]) {
  const barricade = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 0.12),
    [barBack, barBack, barBack, barBack, barMat, barBack]);
  barricade.position.set(bx, 0.78, bz); barricade.rotation.y = ry;
  barricade.castShadow = true; city.add(barricade);
}

// carros 3D EP04 passando sob o viaduto
const carDefs = [
  { color: 0xa81e35, lane: -5.6, dir: -1, speed: 7.5, off: 6 },
  { color: 0xf2b705, lane: -2.0, dir: -1, speed: 9.0, off: -22, taxi: true },
  { color: 0x1d6fb8, lane: 2.0, dir: 1, speed: 8.2, off: -10 },
  { color: 0x1e9e6a, lane: 5.6, dir: 1, speed: 6.8, off: 18 },
  { color: 0xe8e8e8, lane: -2.0, dir: -1, speed: 8.6, off: 26 },
  { color: 0x7a3fa0, lane: 2.0, dir: 1, speed: 9.4, off: 34 },
];
const cars = carDefs.map(d => {
  const car = buildStylizedCar(d.color, { taxi: !!d.taxi, shadowTex: carShadowTex });
  car.rotation.y = d.dir > 0 ? 0 : Math.PI;
  city.add(car);
  return { ...d, mesh: car };
});


// ---------- v4: CANION / DESERTO / PONTE (cenario original Ricks, sem cidade) ----------
const canion = new THREE.Group(); scene.add(canion);
const areiaMat = new THREE.MeshStandardMaterial({ color: 0xe9b878, roughness: 1 });
const chaoDeserto = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), areiaMat);
chaoDeserto.rotation.x = -Math.PI / 2; chaoDeserto.position.y = -7.5;
chaoDeserto.receiveShadow = true; canion.add(chaoDeserto);
// rio no fundo do canion (corre sob a ponte, eixo z)
const rio = new THREE.Mesh(new THREE.PlaneGeometry(9, 220),
  new THREE.MeshStandardMaterial({ color: 0x2e9fd8, roughness: 0.25, metalness: 0.1 }));
rio.rotation.x = -Math.PI / 2; rio.position.set(0, -7.35, 0); canion.add(rio);
// mesas/paredes do canion em estratos (laranja/vermelho), margens dos dois lados da ponte (eixo x)
const estratos = [0xc96f3b, 0xe08a4c, 0xb85a32, 0xeaa25e, 0xd67c44];
function mesaCanion(x, z, w, h, d, seed) {
  const g = new THREE.Group();
  const camadas = 5;
  for (let i = 0; i < camadas; i++) {
    const lh = h / camadas;
    const shrink = i * 0.55;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(2, w - shrink), lh + 0.06, Math.max(2, d - shrink * 0.7)),
      new THREE.MeshStandardMaterial({ color: estratos[(i + seed) % estratos.length], roughness: 0.95 }));
    m.position.set(((i * 37 + seed * 13) % 5 - 2) * 0.22, -7.5 + lh * (i + 0.5), ((i * 23 + seed * 7) % 5 - 2) * 0.2);
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  const topo = new THREE.Mesh(new THREE.BoxGeometry(Math.max(2, w - camadas * 0.55), 0.35, Math.max(2, d - camadas * 0.4)),
    new THREE.MeshStandardMaterial({ color: 0xf0c184, roughness: 1 }));
  topo.position.y = -7.5 + h + 0.15; topo.receiveShadow = true; g.add(topo);
  g.position.set(x, 0, z); canion.add(g); return g;
}
// fundo (z negativo, atras dos trilhos) - parede do canion + mesas distantes
mesaCanion(-19, -26, 26, 17, 12, 1);
mesaCanion(4, -32, 30, 20, 13, 2);
mesaCanion(24, -25, 22, 15, 11, 3);
mesaCanion(-30, -14, 18, 13, 10, 4);
mesaCanion(31, -12, 18, 12, 10, 0);
// margens laterais onde a ponte apoia (x alem do tabuleiro)
mesaCanion(-30, 2, 20, 12.6, 26, 2);
mesaCanion(30, 2, 20, 12.6, 26, 4);
// paredes do desfiladeiro sob a ponte (frente, z positivo baixo, sem tapar personagens)
mesaCanion(-16, 17, 24, 9.5, 10, 3);
mesaCanion(17, 18, 24, 9.0, 10, 1);
// pedras + cactos no deserto/margens
const pedraMat = new THREE.MeshStandardMaterial({ color: 0xb98a63, roughness: 1 });
const cactoMat = new THREE.MeshStandardMaterial({ color: 0x2e9e5b, roughness: 0.8 });
function cacto(x, y, z, esc = 1) {
  const g = new THREE.Group();
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.9, 10), cactoMat);
  tronco.position.y = 0.95; tronco.castShadow = true; g.add(tronco);
  for (const lado of [-1, 1]) {
    const bracoH = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 8), cactoMat);
    bracoH.rotation.z = Math.PI / 2; bracoH.position.set(lado * 0.5, 1.05, 0); g.add(bracoH);
    const bracoV = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.85, 8), cactoMat);
    bracoV.position.set(lado * 0.85, 1.45, 0); bracoV.castShadow = true; g.add(bracoV);
  }
  g.position.set(x, y, z); g.scale.setScalar(esc); canion.add(g);
}
cacto(-13.5, -2.2, -9, 1.25); cacto(14.5, -2.6, -7, 1.05); cacto(-20, 5.1, -6, 1.1);
cacto(21, 5.1, 5, 0.95); cacto(11.5, -4.4, 10, 1.3); cacto(-12, -4.8, 11, 1.1);
for (const [px, py, pz, pr] of [[-9, -7.1, -6, 0.9], [8.5, -7.2, 7, 1.2], [-15, -2.6, 4, 1.4], [16, -3.0, -3, 1.1], [6, -7.3, -12, 0.7], [-6.5, -7.3, 13, 0.8]]) {
  const pedra = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 0), pedraMat);
  pedra.position.set(px, py, pz); pedra.rotation.set(px, pz, px * 0.3);
  pedra.castShadow = true; pedra.receiveShadow = true; canion.add(pedra);
}
// sol diegetico + nuvens brancas achatadas (ceu deserto)
const sol = new THREE.Mesh(new THREE.CircleGeometry(3.2, 36),
  new THREE.MeshBasicMaterial({ color: 0xffdf5e }));
sol.position.set(-26, 24, -70); canion.add(sol);
const nuvemMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
for (const [nx, ny, nz, ne] of [[-18, 19, -55, 1.4], [14, 22, -60, 1.8], [30, 17, -48, 1.1], [-34, 23, -45, 1.2]]) {
  const nuvem = new THREE.Group();
  for (const [ox, oy, orr] of [[0, 0, 2.2], [2.4, -0.3, 1.6], [-2.4, -0.35, 1.5], [0.8, 0.8, 1.5]]) {
    const bola = new THREE.Mesh(new THREE.SphereGeometry(orr, 14, 10), nuvemMat);
    bola.position.set(ox, oy, 0); bola.scale.y = 0.55; nuvem.add(bola);
  }
  nuvem.position.set(nx, ny, nz); nuvem.scale.setScalar(ne); canion.add(nuvem);
}

// ---------- ponte ferroviaria sobre o canion ----------
const DECK = 5.4;           // topo do tabuleiro
const TRACK_NEAR = 1.9, TRACK_FAR = -1.9;
const via = new THREE.Group(); scene.add(via);
const steelGreen = new THREE.MeshStandardMaterial({ color: 0x1f7a5c, roughness: 0.5, metalness: 0.35 });
const steelDark = new THREE.MeshStandardMaterial({ color: 0x2c3e46, roughness: 0.55, metalness: 0.4 });
const concrete = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.85 });
const ballast = new THREE.MeshStandardMaterial({ color: 0x55565e, roughness: 0.95 });
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 });
const railMat = new THREE.MeshStandardMaterial({ color: 0xc7d2dc, roughness: 0.22, metalness: 0.9 });
const railSideMat = new THREE.MeshStandardMaterial({ color: 0x7d8894, roughness: 0.4, metalness: 0.8 });
const cutMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff8c1a, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.6 });

function box(w, h, d, mat, x, y, z, parent = via) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
// vigas + tabuleiro + faixa amarela
box(52, 1.05, 7.8, steelGreen, 0, DECK - 0.62, 0);
box(52, 0.22, 8.1, ballast, 0, DECK - 0.11, 0);
box(52, 0.20, 0.06, yellowPaintMat, 0, DECK - 0.35, 3.93);
box(52, 0.20, 0.06, yellowPaintMat, 0, DECK - 0.35, -3.93);
for (let x = -25; x <= 25; x += 2.6) { // nervuras da viga
  box(0.22, 1.0, 0.1, steelDark, x, DECK - 0.62, 3.92);
  box(0.22, 1.0, 0.1, steelDark, x, DECK - 0.62, -3.92);
}
// pilares nas calcadas + travessas
for (const px of [-10.2, 10.2]) {
  for (const pz of [-2.6, 2.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, DECK - 1.1, 14), concrete);
    col.position.set(px, (DECK - 1.1) / 2, pz); col.castShadow = true; col.receiveShadow = true; via.add(col);
    box(1.7, 0.4, 1.7, concrete, px, 0.2, pz);
  }
  box(1.1, 0.7, 7.6, concrete, px, DECK - 1.45, 0);
}
// guarda-corpo dos dois lados
for (const gz of [-3.75]) {
  box(52, 0.09, 0.09, steelDark, 0, DECK + 1.05, gz);
  box(52, 0.07, 0.07, steelDark, 0, DECK + 0.58, gz);
  for (let x = -25.5; x <= 25.5; x += 1.7) box(0.08, 1.05, 0.08, steelDark, x, DECK + 0.52, gz);
}
// dormentes + trilhos. Trilho perto (Zeca): folgas em x=-5.2, 0.95 (serra), 6.4
const GAPS = [-5.2, 0.95, 6.4];
const GAP_W = 0.42;
function railSegment(x0, x1, z, cutEnds = []) {
  const len = x1 - x0; if (len <= 0.02) return;
  const mats = [railSideMat, railSideMat, railMat, railSideMat, railSideMat, railSideMat];
  const r = new THREE.Mesh(new THREE.BoxGeometry(len, 0.19, 0.10), mats);
  r.position.set((x0 + x1) / 2, DECK + 0.20, z);
  r.castShadow = true; r.receiveShadow = true; via.add(r);
  box(len, 0.05, 0.20, railSideMat, (x0 + x1) / 2, DECK + 0.085, z); // patim
  for (const ce of cutEnds) box(0.035, 0.19, 0.105, cutMat, ce, DECK + 0.20, z);
}
function buildTrack(zc, withGaps) {
  for (let x = -25.6; x <= 25.6; x += 0.78) box(0.30, 0.11, 2.35, sleeperMat, x, DECK + 0.055, zc);
  for (const rz of [zc - 0.72, zc + 0.72]) {
    if (!withGaps) { railSegment(-26, 26, rz); continue; }
    let start = -26;
    for (const g of GAPS) {
      railSegment(start, g - GAP_W / 2, rz, [g - GAP_W / 2]);
      start = g + GAP_W / 2;
    }
    railSegment(start, 26, rz, [GAPS[GAPS.length - 1] + GAP_W / 2]);
  }
}
buildTrack(TRACK_NEAR, true);
buildTrack(TRACK_FAR, false);
// fita metrica amarela ao longo do trilho do Zeca (mede a folga)
const tapeC = document.createElement('canvas'); tapeC.width = 1024; tapeC.height = 64;
{
  const x = tapeC.getContext('2d');
  x.fillStyle = '#FFD83D'; x.fillRect(0, 0, 1024, 64);
  x.fillStyle = '#141414';
  for (let i = 0; i <= 40; i++) x.fillRect(i * 25.6, 0, 4, i % 5 === 0 ? 40 : 22);
  x.font = '900 34px Arial'; x.textAlign = 'center';
  x.fillText('0', 60, 58); x.fillText('6m', 512, 58); x.fillText('12m', 950, 58);
}
const tapeTex = new THREE.CanvasTexture(tapeC); tapeTex.colorSpace = THREE.SRGBColorSpace;
const tape = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.34),
  new THREE.MeshStandardMaterial({ map: tapeTex, roughness: 0.6 }));
tape.rotation.x = -Math.PI * 0.5; tape.position.set(0.6, DECK + 0.135, TRACK_NEAR + 1.25);
tape.receiveShadow = true; via.add(tape);

// placas diegeticas: 12m (perto da folga) + OBRA DIA 1 (grande, no tabuleiro)
const sign12 = new THREE.Group();
sign12.add(pole(1.7));
const b12 = board(1.25, 0.85, signTexture(['12m'], { font: 190 }));
b12.position.y = 1.95; sign12.add(b12);
sign12.position.set(1.7, DECK, 0.45); sign12.rotation.y = 0.18; via.add(sign12);

const signObra = new THREE.Group();
for (const px of [-1.35, 1.35]) { const p = pole(2.1); p.position.x = px; signObra.add(p); }
const bObra = board(2.65, 1.45, signTexture(['OBRA', 'DIA 1'], { bg: '#FF7A1A', fg: '#FFFFFF', border: '#141414', font: 150 }));
bObra.position.y = 2.45; signObra.add(bObra);
signObra.position.set(-3.55, DECK, 3.05); signObra.rotation.y = 0.10; via.add(signObra);

const signFolga = new THREE.Group();
signFolga.add(pole(1.5));
const bFolga = board(1.7, 0.95, signTexture(['FOLGA', 'DE PROPÓSITO'], { bg: '#FFFFFF', fg: '#141414', font: 92 }));
bFolga.position.y = 1.8; signFolga.add(bFolga);
signFolga.position.set(-7.6, DECK, 3.1); signFolga.rotation.y = 0.25; via.add(signFolga);

// cones + caixas de obra no tabuleiro
for (const [cx, cz] of [[-2.6, 3.3], [4.4, 3.3], [1.9, 0.55], [-6.8, 0.6], [7.8, 3.25]]) {
  const cone = buildTrafficCone(); cone.position.set(cx, DECK, cz); via.add(cone);
}
box(0.9, 0.7, 0.9, new THREE.MeshStandardMaterial({ color: 0xb5793a, roughness: 0.9 }), -3.4, DECK + 0.35, 0.45);
box(0.7, 0.55, 0.7, new THREE.MeshStandardMaterial({ color: 0x2e7fc2, roughness: 0.7 }), -3.35, DECK + 0.98, 0.45);

// ---------- serra circular GRANDE ----------
const saw = new THREE.Group();
{
  const bladeC = document.createElement('canvas'); bladeC.width = bladeC.height = 256;
  const bx = bladeC.getContext('2d');
  bx.translate(128, 128);
  bx.fillStyle = '#d7e1ea'; bx.strokeStyle = '#39424e'; bx.lineWidth = 5;
  bx.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, a2 = ((i + 0.5) / 48) * Math.PI * 2;
    bx.lineTo(Math.cos(a) * 122, Math.sin(a) * 122);
    bx.lineTo(Math.cos(a2) * 106, Math.sin(a2) * 106);
  }
  bx.closePath(); bx.fill(); bx.stroke();
  bx.strokeStyle = '#8fa0b0'; bx.lineWidth = 7;
  bx.beginPath(); bx.arc(0, 0, 74, 0, Math.PI * 2); bx.stroke();
  bx.beginPath(); bx.arc(0, 0, 40, 0, Math.PI * 2); bx.stroke();
  bx.fillStyle = '#39424e'; bx.beginPath(); bx.arc(0, 0, 17, 0, Math.PI * 2); bx.fill();
  const bladeTex = new THREE.CanvasTexture(bladeC); bladeTex.colorSpace = THREE.SRGBColorSpace;
  const bladeMat = new THREE.MeshStandardMaterial({ map: bladeTex, transparent: true, alphaTest: 0.4, roughness: 0.25, metalness: 0.75, side: THREE.DoubleSide });
  var blade = new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), bladeMat);
  blade.castShadow = true; saw.add(blade);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.30),
    new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.45 }));
  motor.position.set(-0.50, 0.44, 0); motor.castShadow = true; saw.add(motor);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.20, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xff8c1a, roughness: 0.45 }));
  guard.position.set(-0.05, 0.52, 0); guard.rotation.z = -0.18; guard.castShadow = true;
  saw.add(guard);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0x22252c, roughness: 0.6 }));
  handle.position.set(-0.82, 0.50, 0); saw.add(handle);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0x22252c, roughness: 0.6 }));
  grip.rotation.z = Math.PI / 2.4; grip.position.set(-0.30, 0.62, 0); saw.add(grip);
}
saw.position.set(0.95, DECK + 0.62, TRACK_NEAR + 0.72);
scene.add(saw);
// faiscas deterministicas + brilho no corte
const SPARKS = 110;
const sparkGeo = new THREE.BufferGeometry();
const sparkPos = new Float32Array(SPARKS * 3);
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
  color: 0xffb03a, size: 0.075, transparent: true, opacity: 0.95, depthWrite: false,
}));
scene.add(sparks);
const glint = new THREE.Sprite(new THREE.SpriteMaterial({
  map: createGlintTexture(), color: 0xffc46b, transparent: true, depthWrite: false,
}));
glint.scale.setScalar(1.15); scene.add(glint);
const sparkRand = mulberry32(777);
const sparkSeeds = Array.from({ length: SPARKS }, () => [sparkRand(), sparkRand(), sparkRand(), sparkRand()]);

// ---------- personagens EP04 ----------
const zeca = new RicksCharacter2D('driver_smug', 2.55);
scene.add(zeca.mesh);
const chefe = new RicksCharacter2D('traffic_chief', 2.7);
scene.add(chefe.mesh);
const rival = new RicksCharacter2D('protester', 2.35);
rival.mesh.position.set(6.8, DECK + 0.11, TRACK_FAR);
scene.add(rival.mesh);
const operario = new RicksCharacter2D('protester', 2.3);
operario.mesh.position.set(-9.5, DECK + 0.11, TRACK_FAR + 0.4);
scene.add(operario.mesh);

// overlay Zeca: pernas palito (driver_smug e busto sentado no EP04)
function overlayZecaLegs() {
  const ctx = zeca.ctx;
  ctx.save();
  ctx.strokeStyle = '#22406e'; ctx.lineWidth = 36; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(298, 812); ctx.quadraticCurveTo(282, 868, 272, 908); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(368, 812); ctx.quadraticCurveTo(388, 868, 398, 908); ctx.stroke();
  ctx.strokeStyle = '#060501'; ctx.lineWidth = 7;
  ctx.fillStyle = '#060501';
  ctx.beginPath(); ctx.ellipse(262, 916, 30, 12, -0.04, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(410, 916, 30, 12, 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  zeca.texture.needsUpdate = true;
}
// overlay chefe: rosto ROXO progressivo + braco com dedo apontando pra folga
function overlayChefe(purpleK) {
  const ctx = chefe.ctx;
  ctx.save();
  // roxo limpo v3: pintado na base da cabeca (characters, state.purpleK)
  // braco direito esticado pra baixo-direita, dedo indicador na folga
  ctx.strokeStyle = '#060501'; ctx.lineWidth = 19; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(452, 452); ctx.quadraticCurveTo(580, 585, 636, 738); ctx.stroke();
  ctx.fillStyle = '#060501';
  ctx.beginPath(); ctx.arc(638, 744, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#F4EFE6'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(644, 752); ctx.lineTo(654, 820); ctx.stroke();
  ctx.strokeStyle = '#060501'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(634, 756); ctx.lineTo(644, 820); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(654, 752); ctx.lineTo(664, 818); ctx.stroke();
  ctx.restore();
  chefe.texture.needsUpdate = true;
}

// ---------- legenda BRANCA EP04 (linha unica, y_baseline 0.848) ----------
function drawSubtitle(t) {
  hudCtx.clearRect(0, 0, W, H);
  const bloco = TS.blocos_legenda.find(b => t >= b.t0 && t < b.t1);
  if (!bloco) return;
  const pop = 0.92 + 0.08 * smooth(bloco.t0, bloco.t0 + 0.14, t);
  let fs = Math.round(H * 0.047 * pop);
  hudCtx.textAlign = 'center'; hudCtx.textBaseline = 'alphabetic';
  const setFont = () => { hudCtx.font = `900 ${fs}px "Noto Sans", Arial, sans-serif`; };
  setFont();
  while (hudCtx.measureText(bloco.texto).width > W * 0.94 && fs > 16) { fs -= 2; setFont(); }
  const y = H * 0.848;
  hudCtx.lineJoin = 'round';
  hudCtx.strokeStyle = '#060501';
  hudCtx.lineWidth = Math.max(6, fs * 0.20);
  hudCtx.strokeText(bloco.texto, W / 2, y);
  hudCtx.fillStyle = '#FFFFFF';
  hudCtx.fillText(bloco.texto, W / 2, y);
}

// ---------- camera: shots com cortes secos + movimento (padrao EP04) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function shotCam(t) {
  if (t < 2.2) {           // close serra cortando (push-in)
    const k = easeIO(t / 2.2);
    return [V(lerp(1.9, 1.35, k), lerp(7.0, 6.75, k), lerp(6.9, 6.05, k)),
            V(lerp(0.0, -0.15, k), 6.4, 2.1)];
  }
  if (t < 4.0) {           // folga + placa 12m + fita (pan leve)
    const k = easeIO((t - 2.2) / 1.8);
    return [V(lerp(3.0, 2.55, k), 7.0, lerp(9.2, 8.6, k)),
            V(lerp(0.15, -0.1, k), 6.3, 2.3)];
  }
  if (t < 6.8) {           // aereo: dois trilhos na ponte sobre o canion
    const k = easeIO((t - 4.0) / 2.8);
    return [V(lerp(14, 11.5, k), lerp(12.5, 11, k), lerp(20, 17.5, k)),
            V(lerp(-2, -3, k), 5.0, -2.5)];
  }
  if (t < 10.0) {          // tracking push: Zeca + placa OBRA DIA 1
    const k = easeIO((t - 6.8) / 3.2);
    return [V(lerp(6.5, 0.35, k), lerp(9.8, 7.0, k), lerp(14.5, 8.4, k)),
            V(lerp(-3.2, -2.85, k), lerp(6.6, 6.55, k), 2.25)];
  }
  const k = easeIO((t - 10.0) / 2.0); // chefe roxo, dedo na folga (push-in)
  return [V(lerp(1.5, 1.15, k), lerp(6.85, 6.6, k), lerp(7.9, 7.1, k)),
          V(0.45, 6.5, 1.85)];
}

export function renderFrame(tRaw) {
  const t = clamp(tRaw, 0, 11.999);

  // carros sob o viaduto
  for (const c of cars) {
    const span = 115;
    let z = ((c.off + c.dir * c.speed * t + span / 2) % span + span) % span - span / 2;
    c.mesh.position.set(c.lane, 0, z);
  }

  // Zeca por shot (cortes secos reposicionam)
  const cutting = t < 2.2;
  if (t < 2.2) zeca.mesh.position.set(-0.75, DECK + 0.11, TRACK_NEAR);
  else if (t < 4.0) zeca.mesh.position.set(-1.25, DECK + 0.11, TRACK_NEAR);
  else if (t < 6.8) zeca.mesh.position.set(-2.1, DECK + 0.11, TRACK_NEAR);
  else if (t < 10.0) zeca.mesh.position.set(-2.1, DECK + 0.11, TRACK_NEAR);
  else zeca.mesh.position.set(-2.35, DECK + 0.11, TRACK_NEAR);
  zeca.draw({
    t, localT: t % 4,
    expr: t >= 3.3 && t < 4.0 ? 'laugh_accel' : (t >= 10 ? 'smug_grin' : 'smug_cool'),
    beltProgress: 0,
  });
  overlayZecaLegs();

  // chefe: so entra no beat final (antes fora de quadro, no tabuleiro longe)
  if (t < 10.0) chefe.mesh.position.set(14, DECK + 0.11, TRACK_NEAR);
  else chefe.mesh.position.set(0.45, DECK + 0.11, TRACK_NEAR - 0.15);
  const purpleK = smooth(10.25, 11.2, t);
  chefe.draw({ t, localT: Math.max(0, t - 10), expr: 'exasperated_talk', purpleK });
  if (t >= 10.0) overlayChefe(purpleK);

  rival.draw({ t, shirt: '#2e7fc2', phase: 1.7 });
  operario.draw({ t, shirt: '#e8871e', phase: 4.1 });

  // serra: cortando 0-2.2 (treme + gira), depois apoiada ao lado da folga
  if (cutting) {
    saw.position.set(0.95 + Math.sin(t * 55) * 0.012, DECK + 0.60 + Math.sin(t * 47) * 0.012, TRACK_NEAR + 0.72);
    saw.rotation.set(0, 0.12, -0.10);
    blade.rotation.z = -t * 42;
  } else if (t < 10.0) {
    saw.position.set(-2.95, DECK + 0.58, TRACK_NEAR + 1.2);
    saw.rotation.set(0, 0.5, -0.35);
    blade.rotation.z = -2.2 * 42 - (t - 2.2) * 2.5 * Math.exp(-(t - 2.2));
  } else {
    saw.position.set(2.3, DECK + 0.58, TRACK_NEAR + 1.0);
    saw.rotation.set(0, 0.5, -0.35);
  }
  // faiscas + brilho so cortando
  sparks.visible = cutting; glint.visible = cutting;
  if (cutting) {
    const cx = 0.95, cy = DECK + 0.28, cz = TRACK_NEAR + 0.72;
    for (let i = 0; i < SPARKS; i++) {
      const [r1, r2, r3, r4] = sparkSeeds[i];
      const life = ((t * 2.6 + r4) % 1) * 0.42;
      const vx = (r1 - 0.25) * 3.4, vy = 1.2 + r2 * 2.6, vz = 0.8 + r3 * 2.2;
      sparkPos[i * 3] = cx + vx * life;
      sparkPos[i * 3 + 1] = Math.max(DECK + 0.03, cy + vy * life - 5.5 * life * life);
      sparkPos[i * 3 + 2] = cz + vz * life;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    glint.position.set(cx, cy + 0.06, cz + 0.15);
    glint.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(t * 31));
    glint.scale.setScalar(1.0 + 0.35 * Math.abs(Math.sin(t * 23)));
  }

  const [pos, look] = shotCam(t);
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.fov = 44; camera.updateProjectionMatrix();

  for (const ch of [zeca, chefe, rival, operario]) ch.faceCamera(camera);

  renderer.render(scene, camera);
  drawSubtitle(t);
}
ajustarTamanho(540, 960);
renderFrame(0);

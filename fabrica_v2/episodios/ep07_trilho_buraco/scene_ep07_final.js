// EP07 COMPLETO 60s (base demo v5 aprovada 9617df0) - CANION MOLDE RICKS (estratos vermelhos ondulados, rio azul profundo, ceu azul saturado, luz quente, ponte madeira) - estilo/personagem EP04, cenario ORIGINAL Ricks: canion/deserto/ponte (SEM cidade), chefe roxo FORTE.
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

const FAST = new URLSearchParams(location.search).has('fast');
const renderer = new THREE.WebGLRenderer({ antialias: !FAST, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = !FAST;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = FAST ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18; // exposure EP04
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
// ---------- v5: ceu azul saturado Ricks (gradiente + nuvens wispy pintadas) ----------
function skyTextureRicks(){
  const c=document.createElement('canvas'); c.width=1024; c.height=512;
  const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#0f5fd0'); g.addColorStop(0.38,'#2f8fe8');
  g.addColorStop(0.62,'#7ec3f5'); g.addColorStop(0.78,'#cdeaff');
  g.addColorStop(0.86,'#ffe9c4'); g.addColorStop(1,'#f7c489');
  x.fillStyle=g; x.fillRect(0,0,1024,512);
  const rnd=mulberry32(4242);
  // brilho do sol (alto, esquerda)
  const sg=x.createRadialGradient(300,120,10,300,120,260);
  sg.addColorStop(0,'rgba(255,250,220,0.95)'); sg.addColorStop(0.18,'rgba(255,240,190,0.55)');
  sg.addColorStop(1,'rgba(255,240,190,0)');
  x.fillStyle=sg; x.fillRect(0,0,1024,512);
  // nuvens wispy alongadas
  for(let i=0;i<46;i++){
    const cx=rnd()*1024, cy=40+rnd()*240, w=90+rnd()*260, h=7+rnd()*16;
    const cg=x.createRadialGradient(cx,cy,2,cx,cy,w/2);
    cg.addColorStop(0,'rgba(255,255,255,'+(0.5+rnd()*0.4)+')');
    cg.addColorStop(1,'rgba(255,255,255,0)');
    x.save(); x.translate(cx,cy); x.scale(1,h/w); x.translate(-cx,-cy);
    x.fillStyle=cg; x.beginPath(); x.arc(cx,cy,w/2,0,Math.PI*2); x.fill(); x.restore();
  }
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
const daySky = new THREE.Mesh(
  new THREE.SphereGeometry(240, 32, 20),
  new THREE.MeshBasicMaterial({ map: skyTextureRicks(), side: THREE.BackSide, depthWrite: false, fog:false })
);
scene.add(daySky);
scene.fog = new THREE.Fog(0xf2c9a0, 70, 210); // neblina quente de deserto

scene.add(new THREE.HemisphereLight(0xbfe0ff, 0xd98a4e, 1.05));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.35);
sun.position.set(-18, 30, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 2; sun.shadow.camera.far = 110;
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.bias = -0.0006;
scene.add(sun);
const skyFill = new THREE.DirectionalLight(0x9fd0ff, 0.55);
skyFill.position.set(16, 14, -12);
scene.add(skyFill);
const bounce = new THREE.DirectionalLight(0xff9a55, 0.5); // rebote quente das paredes vermelhas
bounce.position.set(0, 4, -20);
scene.add(bounce);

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



// ---------- v5: CANION MOLDE RICKS CLIPS ----------
// Ref ref_ricks_railroads.mp4: paredes VERMELHAS saturadas com estratos
// ondulados (vermelho/laranja/rosa/roxo-sombra), rio AZUL PROFUNDO no fundo,
// ceu azul saturado, luz quente, ballast de pedras, ponte de madeira.
const canion = new THREE.Group(); scene.add(canion);

function strataTexture(seed=1, repX=3, repY=2){
  const c=document.createElement('canvas'); c.width=1024; c.height=1024;
  const x=c.getContext('2d'); const rnd=mulberry32(seed*977+13);
  const palette=['#6e1420','#8e1c1e','#a3231f','#bc2b1f','#cf3a20','#dd5426','#e8702e','#c93a2e','#7e1e34','#5e1830','#b83024','#e05a28'];
  // bandas onduladas
  let y=-30;
  while(y<1060){
    const h=14+rnd()*46;
    const col=palette[Math.floor(rnd()*palette.length)];
    x.fillStyle=col; x.beginPath(); x.moveTo(0,y);
    for(let px=0;px<=1024;px+=64){
      x.lineTo(px, y + Math.sin(px*0.008+seed+y*0.05)*7 + (rnd()-0.5)*5);
    }
    x.lineTo(1024,y+h+16); x.lineTo(0,y+h+16); x.closePath(); x.fill();
    // linha de sombra sob cada estrato
    x.strokeStyle='rgba(60,10,20,0.35)'; x.lineWidth=3+rnd()*4;
    x.beginPath();
    for(let px=0;px<=1024;px+=64){
      const yy=y+h+Math.sin(px*0.008+seed+y*0.05)*7;
      px===0?x.moveTo(px,yy):x.lineTo(px,yy);
    }
    x.stroke();
    y+=h;
  }
  // veios verticais (desert varnish) + fendas
  for(let i=0;i<240;i++){
    const vx=rnd()*1024, vy=rnd()*1024, len=40+rnd()*220;
    x.strokeStyle='rgba('+(rnd()<0.6?'70,15,25':'255,190,130')+','+(0.10+rnd()*0.22)+')';
    x.lineWidth=1+rnd()*5;
    x.beginPath(); x.moveTo(vx,vy);
    x.quadraticCurveTo(vx+(rnd()-0.5)*22, vy+len/2, vx+(rnd()-0.5)*14, vy+len); x.stroke();
  }
  // grao de rocha
  for(let i=0;i<9000;i++){
    x.fillStyle='rgba('+(rnd()<0.5?'40,8,14':'255,205,150')+','+(0.06+rnd()*0.16)+')';
    x.fillRect(rnd()*1024, rnd()*1024, 1+rnd()*4, 1+rnd()*3);
  }
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(repX,repY);
  tex.anisotropy=8;
  return tex;
}
function sandTexture(){
  const c=document.createElement('canvas'); c.width=c.height=512;
  const x=c.getContext('2d'); const rnd=mulberry32(31337);
  x.fillStyle='#e59a52'; x.fillRect(0,0,512,512);
  for(let i=0;i<140;i++){ // manchas de areia/terra
    const cx=rnd()*512, cy=rnd()*512, r=20+rnd()*90;
    const g=x.createRadialGradient(cx,cy,2,cx,cy,r);
    const col=rnd()<0.5?'217,124,62':'242,178,110';
    g.addColorStop(0,'rgba('+col+',0.5)'); g.addColorStop(1,'rgba('+col+',0)');
    x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,Math.PI*2); x.fill();
  }
  for(let i=0;i<7000;i++){
    x.fillStyle='rgba('+(rnd()<0.5?'150,80,40':'255,220,170')+','+(0.12+rnd()*0.25)+')';
    x.fillRect(rnd()*512,rnd()*512,1+rnd()*3,1+rnd()*2);
  }
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(14,14); tex.anisotropy=8;
  return tex;
}
function riverTexture(){
  const c=document.createElement('canvas'); c.width=512; c.height=1024;
  const x=c.getContext('2d'); const rnd=mulberry32(777);
  const g=x.createLinearGradient(0,0,512,0);
  g.addColorStop(0,'#0b3f9e'); g.addColorStop(0.5,'#1463c8'); g.addColorStop(1,'#0a3588');
  x.fillStyle=g; x.fillRect(0,0,512,1024);
  for(let i=0;i<380;i++){ // reflexos / correnteza
    const rx=rnd()*512, ry=rnd()*1024, len=26+rnd()*130;
    x.strokeStyle='rgba('+(rnd()<0.65?'170,220,255':'255,170,140')+','+(0.10+rnd()*0.30)+')';
    x.lineWidth=1+rnd()*3.5;
    x.beginPath(); x.moveTo(rx,ry);
    x.quadraticCurveTo(rx+(rnd()-0.5)*16, ry+len/2, rx+(rnd()-0.5)*10, ry+len); x.stroke();
  }
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(1,6); tex.anisotropy=8;
  return tex;
}
const strataMatA=new THREE.MeshStandardMaterial({map:strataTexture(1,3,1.4),roughness:0.96});
const strataMatB=new THREE.MeshStandardMaterial({map:strataTexture(2,2.4,1.4),roughness:0.96});
const strataMatC=new THREE.MeshStandardMaterial({map:strataTexture(3,3.2,1.6),roughness:0.96});
const sandMat=new THREE.MeshStandardMaterial({map:sandTexture(),roughness:1});

// chao do desfiladeiro + rio azul profundo sob a ponte
const chaoDeserto=new THREE.Mesh(new THREE.PlaneGeometry(240,240),sandMat);
chaoDeserto.rotation.x=-Math.PI/2; chaoDeserto.position.y=-7.6;
chaoDeserto.receiveShadow=true; canion.add(chaoDeserto);
const rio=new THREE.Mesh(new THREE.PlaneGeometry(13,240),
  new THREE.MeshStandardMaterial({map:riverTexture(),roughness:0.18,metalness:0.15,emissive:0x0a2f7a,emissiveIntensity:0.35}));
rio.rotation.x=-Math.PI/2; rio.position.set(0,-7.35,0); canion.add(rio);
// margens de areia molhada do rio
for(const sx of [-7.6,7.6]){
  const mg=new THREE.Mesh(new THREE.PlaneGeometry(2.6,240),
    new THREE.MeshStandardMaterial({color:0xc97e46,roughness:1}));
  mg.rotation.x=-Math.PI/2; mg.position.set(sx,-7.45,0); mg.receiveShadow=true; canion.add(mg);
}

// parede de canion deslocada (rocha organica, nao caixa): plano segmentado + ruido
function cliffWall(w,h,mat,seed,amp=1.6){
  const geo=new THREE.PlaneGeometry(w,h,72,36);
  const pos=geo.attributes.position; const rnd=mulberry32(seed*131);
  const p1=rnd()*10,p2=rnd()*10,p3=rnd()*10;
  for(let i=0;i<pos.count;i++){
    const px=pos.getX(i), py=pos.getY(i);
    const edge=Math.min(1,(w/2-Math.abs(px))/6)*Math.min(1,(h/2-Math.abs(py))/4+0.35);
    const n=Math.sin(px*0.32+p1)*0.55+Math.sin(px*0.11+py*0.23+p2)*0.8
           +Math.sin(py*0.85+p3)*0.28+Math.sin((px+py)*0.55)*0.22;
    pos.setZ(i,n*amp*Math.max(0.15,edge));
    // topo irregular
    if(py>h/2-0.01) pos.setY(i,py+Math.sin(px*0.35+p2)*1.1);
  }
  geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,mat);
  m.castShadow=false; m.receiveShadow=true;
  return m;
}
// PAREDE PRINCIPAL atras dos trilhos (fundo de todos os closes, igual ref)
const paredeFundo=cliffWall(130,26,strataMatC,5,3.2);
paredeFundo.position.set(0,2.5,-27); canion.add(paredeFundo);
// platô de areia no topo da parede + segunda camada distante
const plato=new THREE.Mesh(new THREE.BoxGeometry(130,1.2,16),sandMat);
plato.position.set(0,15.6,-34); plato.receiveShadow=true; canion.add(plato);
const paredeLonge=cliffWall(190,34,strataMatB,9,3.4);
paredeLonge.position.set(-8,4,-64); canion.add(paredeLonge);
// paredes laterais do desfiladeiro (sob a ponte, rio entre elas)
const paredeEsq=cliffWall(90,17,strataMatA,3,1.7);
paredeEsq.rotation.y=Math.PI/2-0.16; paredeEsq.position.set(-13.5,-0.5,4); canion.add(paredeEsq);
const paredeDir=cliffWall(90,17,strataMatB,4,1.7);
paredeDir.rotation.y=-Math.PI/2+0.16; paredeDir.position.set(13.5,-0.5,4); canion.add(paredeDir);
// parede da frente-baixo (nao tapa personagens, da profundidade no aereo)
const paredeFrente=cliffWall(110,15,strataMatA,7,1.8);
paredeFrente.rotation.y=Math.PI; paredeFrente.position.set(0,-2.5,26); canion.add(paredeFrente);

// mesas distantes (tronco de cone jittered + topo arenoso) nos horizontes
function mesaRicks(x,z,rTop,rBase,h,mat,seed){
  const geo=new THREE.CylinderGeometry(rTop,rBase,h,26,7);
  const pos=geo.attributes.position; const rnd=mulberry32(seed*57);
  for(let i=0;i<pos.count;i++){
    const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
    const ang=Math.atan2(pz,px);
    const n=1+Math.sin(ang*5+seed)*0.10+Math.sin(ang*11+py*0.4)*0.06;
    pos.setX(i,px*n); pos.setZ(i,pz*n);
  }
  geo.computeVertexNormals();
  const g=new THREE.Group();
  const body=new THREE.Mesh(geo,mat); body.position.y=h/2-7.6;
  body.castShadow=true; body.receiveShadow=true; g.add(body);
  const topo=new THREE.Mesh(new THREE.CylinderGeometry(rTop*0.99,rTop*1.02,0.7,26),sandMat);
  topo.position.y=h-7.6+0.3; topo.receiveShadow=true; g.add(topo);
  g.position.set(x,0,z); canion.add(g); return g;
}
mesaRicks(-46,-58,13,19,30,strataMatB,11);
mesaRicks(42,-64,16,23,34,strataMatA,12);
mesaRicks(4,-86,20,28,38,strataMatC,13);
mesaRicks(-58,-18,10,15,24,strataMatA,14);
mesaRicks(58,-14,11,16,25,strataMatB,15);
// margens onde a ponte apoia (platôs vermelhos nas pontas)
mesaRicks(-33,0,13,18,13.4,strataMatA,16);
mesaRicks(33,0,13,18,13.4,strataMatB,17);

// pedras vermelhas + cactos saguaro nas bordas do platô
const pedraMat=new THREE.MeshStandardMaterial({color:0xa83c26,roughness:1,flatShading:true});
const cactoMat=new THREE.MeshStandardMaterial({color:0x1f8a4c,roughness:0.75});
// ledges de rocha salientes + talus (entulho) na base da parede: profundidade real
{
  const rndL=mulberry32(99);
  for(let i=0;i<26;i++){
    const lw=3+rndL()*9, lh=0.5+rndL()*1.1, ld=1+rndL()*2.2;
    const ledge=new THREE.Mesh(new THREE.BoxGeometry(lw,lh,ld),
      rndL()<0.5?strataMatA:strataMatB);
    ledge.position.set(-46+rndL()*92, -4+rndL()*17, -25.6+rndL()*1.6);
    ledge.rotation.set((rndL()-0.5)*0.14,(rndL()-0.5)*0.3,(rndL()-0.5)*0.08);
    ledge.castShadow=false; ledge.receiveShadow=true; canion.add(ledge);
  }
  for(let i=0;i<40;i++){ // pedras de talus na base
    const r=0.35+rndL()*1.5;
    const st=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),pedraMat);
    st.position.set(-44+rndL()*88,-7.3+r*0.5,-23.5+rndL()*5);
    st.rotation.set(rndL()*3,rndL()*3,rndL()*3);
    st.castShadow=true; st.receiveShadow=true; canion.add(st);
  }
}
function cacto(x,y,z,esc=1){
  const g=new THREE.Group();
  const tronco=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.30,2.3,12),cactoMat);
  tronco.position.y=1.15; tronco.castShadow=true; g.add(tronco);
  const topoC=new THREE.Mesh(new THREE.SphereGeometry(0.24,12,8),cactoMat);
  topoC.position.y=2.3; g.add(topoC);
  for(const lado of[-1,1]){
    const bracoH=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.75,10),cactoMat);
    bracoH.rotation.z=Math.PI/2; bracoH.position.set(lado*0.55,1.25,0); g.add(bracoH);
    const bracoV=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.16,1.0,10),cactoMat);
    bracoV.position.set(lado*0.92,1.7,0); bracoV.castShadow=true; g.add(bracoV);
    const ponta=new THREE.Mesh(new THREE.SphereGeometry(0.14,10,8),cactoMat);
    ponta.position.set(lado*0.92,2.2,0); g.add(ponta);
  }
  g.position.set(x,y,z); g.scale.setScalar(esc); canion.add(g);
}
cacto(-21,5.9,-4,1.35); cacto(22,5.9,-3,1.1); cacto(-24,5.9,6,1.2);
cacto(25,5.9,7,1.0); cacto(12,-7.4,14,1.4); cacto(-11,-7.4,16,1.15);
for(const[px,py,pz,pr]of[[-9,-7.1,-8,1.0],[9,-7.2,9,1.3],[-16,-1.5,8,1.5],[16,-2,6,1.2],[6,-7.3,-14,0.8],[-6.5,-7.3,15,0.9],[-19,5.8,-6,0.8],[20,5.8,-4,0.7]]){
  const pedra=new THREE.Mesh(new THREE.DodecahedronGeometry(pr,0),pedraMat);
  pedra.position.set(px,py,pz); pedra.rotation.set(px,pz,px*0.3);
  pedra.castShadow=true; pedra.receiveShadow=true; canion.add(pedra);
}
// nuvens 3D brancas fofas (ceu azul, sem disco de sol cartoon)
const nuvemMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,emissive:0x8899bb,emissiveIntensity:0.18});
for(const[nx,ny,nz,ne]of[[-24,27,-62,1.6],[18,31,-70,2.0],[38,24,-55,1.2],[-42,30,-50,1.3],[2,34,-80,2.2]]){
  const nuvem=new THREE.Group();
  for(const[ox,oy,orr]of[[0,0,2.4],[2.7,-0.35,1.7],[-2.7,-0.4,1.6],[0.9,0.9,1.6],[-1.2,0.7,1.3]]){
    const bola=new THREE.Mesh(new THREE.SphereGeometry(orr,16,12),nuvemMat);
    bola.position.set(ox,oy,0); bola.scale.y=0.52; nuvem.add(bola);
  }
  nuvem.position.set(nx,ny,nz); nuvem.scale.setScalar(ne); canion.add(nuvem);
}

// ---------- ponte ferroviaria sobre o canion ----------
const DECK = 5.4;           // topo do tabuleiro
const TRACK_NEAR = 1.9, TRACK_FAR = -1.9;
const via = new THREE.Group(); scene.add(via);
function woodTexture(){
  const c=document.createElement('canvas'); c.width=512; c.height=512;
  const x=c.getContext('2d'); const rnd=mulberry32(2024);
  x.fillStyle='#7a4a26'; x.fillRect(0,0,512,512);
  for(let p=0;p<8;p++){ const py=p*64;
    x.fillStyle=['#84552c','#6f421f','#8d5f33','#774826'][p%4]; x.fillRect(0,py,512,62);
    for(let i=0;i<46;i++){ x.strokeStyle='rgba(50,28,12,'+(0.15+rnd()*0.3)+')'; x.lineWidth=1+rnd()*2;
      x.beginPath(); const yy=py+rnd()*60; x.moveTo(0,yy);
      x.quadraticCurveTo(256,yy+(rnd()-0.5)*8,512,yy+(rnd()-0.5)*6); x.stroke(); }
    x.fillStyle='rgba(30,16,6,0.85)'; x.fillRect(0,py+62,512,2);
  }
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(10,1); tex.anisotropy=8; return tex;
}
function ballastTexture(){
  const c=document.createElement('canvas'); c.width=c.height=512;
  const x=c.getContext('2d'); const rnd=mulberry32(555);
  x.fillStyle='#6e5a4e'; x.fillRect(0,0,512,512);
  const cols=['#8a7a6a','#5d4c40','#9c8a76','#7a6656','#a89a88','#4e3f34','#b09a80'];
  for(let i=0;i<2600;i++){
    x.fillStyle=cols[Math.floor(rnd()*cols.length)];
    const cx=rnd()*512,cy=rnd()*512,r=3+rnd()*9;
    x.beginPath(); x.ellipse(cx,cy,r,r*(0.6+rnd()*0.5),rnd()*3,0,Math.PI*2); x.fill();
    x.fillStyle='rgba(255,230,200,0.18)';
    x.beginPath(); x.ellipse(cx-r*0.3,cy-r*0.3,r*0.45,r*0.3,0,0,Math.PI*2); x.fill();
  }
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(42,8); tex.anisotropy=8; return tex;
}
const steelGreen = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85 });
const steelDark = new THREE.MeshStandardMaterial({ color: 0x2c3e46, roughness: 0.55, metalness: 0.4 });
const concrete = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.85 });
const ballast = new THREE.MeshStandardMaterial({ map: ballastTexture(), roughness: 0.98 });
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4e3018, roughness: 0.95 });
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

// cavaletes de madeira (trestle igual ref): pernas inclinadas + cruzetas ate o rio
const timberMat=new THREE.MeshStandardMaterial({color:0x5d3a1e,roughness:0.9});
const timberDark=new THREE.MeshStandardMaterial({color:0x45301c,roughness:0.92});
function beam(x0,y0,z0,x1,y1,z1,thick,mat=timberMat){
  const a=new THREE.Vector3(x0,y0,z0), b=new THREE.Vector3(x1,y1,z1);
  const len=a.distanceTo(b);
  const m=new THREE.Mesh(new THREE.BoxGeometry(thick,len,thick),mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
  m.castShadow=true; m.receiveShadow=true; via.add(m); return m;
}
for(const px of[-15,-9,-3,3,9,15]){
  for(const pz of[-2.9,2.9]){
    beam(px-0.9,-7.4,pz*1.25, px,DECK-1.0,pz, 0.42);
    beam(px+0.9,-7.4,pz*1.25, px,DECK-1.0,pz, 0.42);
    beam(px-0.55,-3.6,pz*1.13, px+0.55,-3.6,pz*1.13, 0.26, timberDark);
    beam(px-0.75,-7.2,pz*1.23, px+0.35,-0.6,pz*1.03, 0.22, timberDark);
    beam(px+0.75,-7.2,pz*1.23, px-0.35,-0.6,pz*1.03, 0.22, timberDark);
  }
  beam(px,DECK-1.25,-3.4, px,DECK-1.25,3.4, 0.5);
  beam(px,-3.6,-3.3, px,-3.6,3.3, 0.3, timberDark);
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
glint.scale.setScalar(0.55); scene.add(glint);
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

// ---------- EP07 COMPLETO 60s: trens, props e beats 12-60s ----------
// Trem estilizado (locomotiva + 2 vagoes) no padrao 2D-sobre-3D claro EP04.
function buildTrain(cor, cor2) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.35, metalness: 0.25 });
  const mat2 = new THREE.MeshStandardMaterial({ color: cor2, roughness: 0.4, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x22252c, roughness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd4f5, emissive: 0x3a6a8a, emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.5 });
  const wheels = [];
  function vagao(x, loco) {
    const v = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.55, 1.9), loco ? mat : mat2);
    body.position.y = 1.35; body.castShadow = true; body.receiveShadow = true; v.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.22, 2.0), dark);
    roof.position.y = 2.22; roof.castShadow = true; v.add(roof);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.34, 1.92),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
    stripe.position.y = 0.85; v.add(stripe);
    for (let i = 0; i < 4; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.06), glass);
      win.position.set(-1.65 + i * 1.1, 1.62, 0.96); v.add(win);
      const win2 = win.clone(); win2.position.z = -0.96; v.add(win2);
    }
    if (loco) {
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, 1.8), mat);
      nose.position.set(2.65, 1.05, 0); nose.castShadow = true; v.add(nose);
      const light = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 16),
        new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffd83d, emissiveIntensity: 1.4 }));
      light.rotation.z = Math.PI / 2; light.position.set(3.12, 1.25, 0); v.add(light);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.65, 12), dark);
      stack.position.set(2.3, 2.55, 0); v.add(stack);
    }
    for (const wx of [-1.7, 1.7]) for (const wz of [-0.72, 0.72]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 18), dark);
      w.rotation.x = Math.PI / 2; w.position.set(wx, 0.42, wz); w.castShadow = true;
      v.add(w); wheels.push(w);
    }
    v.position.x = x; g.add(v); return v;
  }
  vagao(0, true); vagao(-5.15, false); vagao(-10.3, false);
  g.userData.wheels = wheels;
  return g;
}
const tremZeca = buildTrain(0xd13038, 0xf2b705);   // vermelho/amarelo: teco-teco
const tremRival = buildTrain(0x1d6fb8, 0xe8f2fa);  // azul/branco: perfeito silencioso
tremZeca.visible = tremRival.visible = false;
scene.add(tremZeca, tremRival);

// trilho rival entortando (cobra): segmentos que deslocam em z com amplitude animada
const snake = new THREE.Group(); scene.add(snake);
const snakeSegs = [];
const snakeMat = new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xd94f00, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.7 });
for (let i = 0; i < 44; i++) {
  for (const rz of [-0.72, 0.72]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.13), snakeMat);
    s.castShadow = true; snake.add(s); snakeSegs.push({ mesh: s, x: -13 + i * 0.6, rz });
  }
}
snake.visible = false;
// tampas que "fecham" as folgas do Zeca no verao (dilatacao)
const gapFillers = GAPS.map(gx => {
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.20, 0.11),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff8c1a, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.7 }));
  f.position.set(gx, DECK + 0.20, TRACK_NEAR + 0.72); f.visible = false; scene.add(f);
  const f2 = f.clone(); f2.position.z = TRACK_NEAR - 0.72; scene.add(f2);
  return [f, f2];
});

// placas diegeticas dos beats finais
function makeSign(lines, opts, w, h, x, z, ry = 0.15) {
  const g = new THREE.Group();
  for (const px of [-w / 2 + 0.25, w / 2 - 0.25]) { const p = pole(2.0); p.position.x = px; g.add(p); }
  const b = board(w, h, signTexture(lines, opts)); b.position.y = 2.5; g.add(b);
  g.position.set(x, DECK, z); g.rotation.y = ry; g.visible = false; via.add(g);
  return g;
}
const signPerfeito = makeSign(['TRILHO', 'PERFEITO ✨'], { bg: '#1d6fb8', fg: '#FFFFFF', font: 110 }, 2.9, 1.6, 4.6, -3.35, -0.1);
const signJornal = makeSign(['JORNAL DO CÂNION', '“LINHA DO TECO-TECO”'], { bg: '#FFFFFF', fg: '#141414', font: 84 }, 3.6, 1.7, -3.4, 3.15, 0.22);
const signTeco = makeSign(['TECO-', 'TECO!'], { bg: '#FFC400', fg: '#141414', font: 150 }, 2.2, 1.5, 5.6, 3.2, -0.15);
// termometro diegetico (textura dinamica 28 -> 35 -> 41)
const termoCanvas = document.createElement('canvas'); termoCanvas.width = 512; termoCanvas.height = 640;
const termoTex = new THREE.CanvasTexture(termoCanvas); termoTex.colorSpace = THREE.SRGBColorSpace;
let termoGrau = -1;
function drawTermo(grau) {
  if (grau === termoGrau) return; termoGrau = grau;
  const x = termoCanvas.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 512, 640);
  x.strokeStyle = '#141414'; x.lineWidth = 20; x.strokeRect(14, 14, 484, 612);
  x.fillStyle = '#141414'; x.textAlign = 'center';
  x.font = '900 74px "Noto Sans", Arial'; x.fillText('VERÃO', 256, 105);
  // tubo
  x.fillStyle = '#E8EEF4'; x.fillRect(226, 150, 60, 330);
  x.strokeStyle = '#141414'; x.lineWidth = 8; x.strokeRect(226, 150, 60, 330);
  const k = clamp((grau - 20) / 25, 0, 1);
  x.fillStyle = grau >= 40 ? '#E5222C' : grau >= 34 ? '#FF7A1A' : '#F6C92A';
  x.fillRect(232, 480 - 324 * k, 48, 324 * k);
  x.beginPath(); x.arc(256, 525, 52, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#141414'; x.lineWidth = 8; x.stroke();
  x.fillStyle = grau >= 40 ? '#E5222C' : '#141414';
  x.font = '900 118px "Noto Sans", Arial'; x.fillText(grau + '°', 256, 632 - 18);
  termoTex.needsUpdate = true;
}
const signTermo = new THREE.Group();
{ const p = pole(2.0); signTermo.add(p);
  const b = board(1.9, 2.35, termoTex); b.position.y = 2.75; signTermo.add(b);
  signTermo.position.set(-2.55, DECK, 3.0); signTermo.rotation.y = 0.18; signTermo.visible = false; via.add(signTermo); }
// moeda + papel na folga (close verao)
const moeda = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.07, 28),
  new THREE.MeshStandardMaterial({ color: 0xf6c92a, emissive: 0x8a6a00, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.85 }));
moeda.rotation.z = Math.PI / 2; moeda.position.set(0.95, DECK + 0.55, TRACK_NEAR + 0.72);
moeda.visible = false; moeda.castShadow = true; scene.add(moeda);
const papel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.44),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
papel.position.set(0.95, DECK + 0.55, TRACK_NEAR + 0.72); papel.visible = false; scene.add(papel);
// passageiros extras (multidao / fuga pro rival)
for (const ch of [zeca, chefe, rival, operario]) {
  const origDraw = ch.draw.bind(ch); let lastKey = '';
  ch.draw = (state) => {
    const key = [state.expr || '', state.shirt || '', Math.round((state.purpleK || 0) * 20),
                 Math.floor((state.t || 0) * 10), Math.floor((state.localT || 0) * 10)].join('|');
    if (key === lastKey) { ch.__redrew = false; return; }
    lastKey = key; ch.__redrew = true; origDraw(state);
  };
}
const pass1 = new RicksCharacter2D('protester', 2.25); scene.add(pass1.mesh);
const pass2 = new RicksCharacter2D('protester', 2.25); scene.add(pass2.mesh);
pass1.mesh.visible = pass2.mesh.visible = false;

// HUD: CTA-piada (celular no vaso) + card voto 1 vs 2 (sobre a legenda)
function drawHudCards(t) {
  if (t >= 29 && t < 33) {
    const pop = 0.85 + 0.15 * smooth(29, 29.25, t);
    hudCtx.save(); hudCtx.translate(W / 2, H * 0.30); hudCtx.scale(pop, pop);
    hudCtx.fillStyle = 'rgba(10,10,16,0.88)';
    const bw = W * 0.92, bh = H * 0.20;
    hudCtx.beginPath(); hudCtx.roundRect(-bw / 2, -bh / 2, bw, bh, 28); hudCtx.fill();
    hudCtx.strokeStyle = '#FFD83D'; hudCtx.lineWidth = 7; hudCtx.stroke();
    hudCtx.textAlign = 'center'; hudCtx.fillStyle = '#FFD83D';
    hudCtx.font = `900 ${Math.round(H * 0.034)}px "Noto Sans", Arial`;
    hudCtx.fillText('📱 SEU CELULAR VAI CAIR', 0, -bh * 0.22);
    hudCtx.fillText('NO VASO HOJE 🚽', 0, bh * 0.06);
    hudCtx.fillStyle = '#FFFFFF'; hudCtx.font = `900 ${Math.round(H * 0.028)}px "Noto Sans", Arial`;
    hudCtx.fillText('comenta, compartilha e curte!', 0, bh * 0.36);
    hudCtx.restore();
  }
  if (t >= 57.6) {
    const pop = 0.85 + 0.15 * smooth(57.6, 57.95, t);
    hudCtx.save(); hudCtx.translate(W / 2, H * 0.62); hudCtx.scale(pop, pop);
    const bw = W * 0.44, bh = H * 0.17;
    for (const [dx, cor, num, rot] of [[-W * 0.24, '#D13038', '1', 'BARULHENTO'], [W * 0.24, '#1D6FB8', '2', 'PERFEITO']]) {
      hudCtx.fillStyle = cor; hudCtx.beginPath();
      hudCtx.roundRect(dx - bw / 2, -bh / 2, bw, bh, 26); hudCtx.fill();
      hudCtx.strokeStyle = '#060501'; hudCtx.lineWidth = 7; hudCtx.stroke();
      hudCtx.fillStyle = '#FFFFFF'; hudCtx.textAlign = 'center';
      hudCtx.font = `900 ${Math.round(H * 0.075)}px "Noto Sans", Arial`;
      hudCtx.fillText(num, dx, bh * 0.08);
      hudCtx.font = `900 ${Math.round(H * 0.026)}px "Noto Sans", Arial`;
      hudCtx.fillText(rot, dx, bh * 0.38);
    }
    hudCtx.fillStyle = '#FFFFFF'; hudCtx.font = `900 ${Math.round(H * 0.04)}px "Noto Sans", Arial`;
    hudCtx.lineWidth = 9; hudCtx.strokeStyle = '#060501';
    hudCtx.strokeText('COMENTA 1 ou 2 👇', 0, -bh * 0.72);
    hudCtx.fillText('COMENTA 1 ou 2 👇', 0, -bh * 0.72);
    hudCtx.restore();
  }
}

// ---------- camera: shots com cortes secos 1,5-2,5s (padrao EP04) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function shotCam(t) {
  if (t < 2.2) { const k = easeIO(t / 2.2);
    return [V(lerp(1.9, 1.35, k), lerp(7.0, 6.75, k), lerp(6.9, 6.05, k)), V(lerp(0.0, -0.15, k), 6.4, 2.1)]; }
  if (t < 4.0) { const k = easeIO((t - 2.2) / 1.8);
    return [V(lerp(3.0, 2.55, k), 7.0, lerp(9.2, 8.6, k)), V(lerp(0.15, -0.1, k), 6.3, 2.3)]; }
  if (t < 6.8) { const k = easeIO((t - 4.0) / 2.8);
    return [V(lerp(14, 11.5, k), lerp(12.5, 11, k), lerp(20, 17.5, k)), V(lerp(-2, -3, k), 5.0, -2.5)]; }
  if (t < 10.0) { const k = easeIO((t - 6.8) / 3.2);
    return [V(lerp(6.5, 0.35, k), lerp(9.8, 7.0, k), lerp(14.5, 8.4, k)), V(lerp(-3.2, -2.85, k), lerp(6.6, 6.55, k), 2.25)]; }
  if (t < 12.5) { const k = easeIO((t - 10.0) / 2.5); // chefe roxo push (v5)
    return [V(lerp(1.5, 1.15, k), lerp(6.85, 6.6, k), lerp(7.9, 7.1, k)), V(0.45, 6.5, 1.85)]; }
  if (t < 14.8) { const k = easeIO((t - 12.5) / 2.3); // dedo na folga, outro angulo
    return [V(lerp(-1.6, -1.25, k), 6.7, lerp(7.6, 7.0, k)), V(0.55, 6.35, 2.2)]; }
  if (t < 17.0) { const k = easeIO((t - 14.8) / 2.2); // chefe grita, Zeca smug
    return [V(lerp(2.6, 2.2, k), 7.1, lerp(10.5, 9.8, k)), V(-0.9, 6.5, 2.0)]; }
  if (t < 19.5) { const k = easeIO((t - 17.0) / 2.5); // Zeca nao fecha nenhuma
    return [V(lerp(-0.4, -0.7, k), 6.9, lerp(8.6, 8.0, k)), V(-2.1, 6.55, 2.2)]; }
  if (t < 22.0) { const k = easeIO((t - 19.5) / 2.5); // fileira de folgas
    return [V(lerp(9.5, 8.0, k), lerp(10.5, 9.5, k), lerp(15, 13.5, k)), V(-1.5, 5.6, 0.5)]; }
  if (t < 24.5) { const k = easeIO((t - 22.0) / 2.5); // rival cola trilho perfeito
    return [V(lerp(7.5, 6.6, k), 7.2, lerp(8.5, 7.8, k)), V(4.8, 6.4, -2.2)]; }
  if (t < 27.0) { const k = easeIO((t - 24.5) / 2.5); // trem rival silencioso desliza
    return [V(lerp(-6, -2, k), 8.2, lerp(14, 12.5, k)), V(lerp(2, 5, k), 6.0, -2.2)]; }
  if (t < 29.0) { const k = easeIO((t - 27.0) / 2.0); // multidao aplaude rival
    return [V(lerp(3.5, 3.0, k), 7.0, lerp(10, 9.2, k)), V(1.2, 6.3, -0.6)]; }
  if (t < 33.0) { const k = easeIO((t - 29.0) / 4.0); // CTA-piada: freeze zoom no Zeca
    return [V(lerp(-0.6, -0.95, k), lerp(7.0, 6.75, k), lerp(8.2, 6.4, k)), V(-2.1, 6.7, 2.2)]; }
  if (t < 35.5) { const k = easeIO((t - 33.0) / 2.5); // trem do Zeca teco-teco
    return [V(lerp(-7, -3, k), 8.0, lerp(13.5, 12, k)), V(lerp(-1, 2.5, k), 6.1, 2.0)]; }
  if (t < 38.0) { const k = easeIO((t - 35.5) / 2.5); // jornal linha do teco-teco
    return [V(lerp(-1.2, -1.6, k), 7.1, lerp(9.5, 8.8, k)), V(-3.6, 6.7, 2.6)]; }
  if (t < 40.0) { const k = easeIO((t - 38.0) / 2.0); // passageiros fogem pro rival
    return [V(lerp(5.5, 4.6, k), 8.6, lerp(13, 12, k)), V(0.5, 6.0, -0.4)]; }
  if (t < 42.5) { const k = easeIO((t - 40.0) / 2.5); // verao: termometro sobe
    return [V(lerp(-0.2, -0.6, k), 7.2, lerp(9.8, 9.0, k)), V(-2.6, 6.9, 2.4)]; }
  if (t < 45.0) { const k = easeIO((t - 42.5) / 2.5); // moeda cabe na folga
    return [V(lerp(2.3, 2.0, k), 6.75, lerp(7.4, 6.8, k)), V(0.85, 6.25, 2.45)]; }
  if (t < 48.0) { const k = easeIO((t - 45.0) / 3.0); // papel mal cabe, 41 graus
    return [V(lerp(-0.9, -0.6, k), 6.9, lerp(8.8, 8.2, k)), V(0.4, 6.4, 2.4)]; }
  if (t < 50.5) { const k = easeIO((t - 48.0) / 2.5); // chefe ri
    return [V(lerp(1.8, 1.45, k), 6.9, lerp(8.4, 7.8, k)), V(0.3, 6.55, 1.9)]; }
  if (t < 53.0) { const k = easeIO((t - 50.5) / 2.5); // trilho perfeito rangendo
    return [V(lerp(6.8, 5.8, k), 7.4, lerp(9.5, 8.6, k)), V(3.2, 6.0, -2.1)]; }
  if (t < 55.5) { const k = easeIO((t - 53.0) / 2.5); // folgas fecham exatas + cobra nasce
    return [V(lerp(10.5, 9.0, k), lerp(10, 9.2, k), lerp(15.5, 14, k)), V(0, 5.8, -0.4)]; }
  if (t < 58.0) { const k = easeIO((t - 55.5) / 2.5); // payoff: cobra + freia, Zeca passa
    return [V(lerp(-8.5, -5.5, k), 8.6, lerp(15, 13.5, k)), V(lerp(1, 3.5, k), 6.0, -0.6)]; }
  const k = easeIO((t - 58.0) / 2.0); // card 1 vs 2, Zeca acenando do trem
  return [V(lerp(2.8, 2.4, k), 7.3, lerp(11.5, 10.8, k)), V(-0.6, 6.7, 1.2)];
}

// Remapeamento narracao real (segmentos Orus medidos) -> beats da cena:
// a fala de cada ato cai exatamente no beat visual correspondente.
const REAL_STARTS = [0, 4.599, 9.469, 14.484, 16.799, 22.705, 27.439, 34.09, 41.37, 47.75, 55.136, 60];
const SCENE_STARTS = [0, 4, 10, 17, 22, 29, 33, 40, 48, 53, 58, 60];
function sceneTime(tReal) {
  for (let i = 0; i < REAL_STARTS.length - 1; i++) {
    if (tReal <= REAL_STARTS[i + 1]) {
      const k = (tReal - REAL_STARTS[i]) / (REAL_STARTS[i + 1] - REAL_STARTS[i]);
      return lerp(SCENE_STARTS[i], SCENE_STARTS[i + 1], k);
    }
  }
  return 59.999;
}
export function renderFrame(tRaw) {
  const tReal = clamp(tRaw, 0, 59.999);
  const t = sceneTime(tReal);
  for (const c of cars) {
    const span = 115;
    let z = ((c.off + c.dir * c.speed * t + span / 2) % span + span) % span - span / 2;
    c.mesh.position.set(c.lane, 0, z);
  }
  // --- Zeca por beat ---
  let zecaExpr = 'smug_cool';
  if (t < 2.2) zeca.mesh.position.set(-0.75, DECK + 0.11, TRACK_NEAR);
  else if (t < 4.0) { zeca.mesh.position.set(-1.25, DECK + 0.11, TRACK_NEAR); if (t >= 3.3) zecaExpr = 'laugh_accel'; }
  else if (t < 10.0) zeca.mesh.position.set(-2.1, DECK + 0.11, TRACK_NEAR);
  else if (t < 17.0) { zeca.mesh.position.set(-2.35, DECK + 0.11, TRACK_NEAR); zecaExpr = 'smug_grin'; }
  else if (t < 22.0) { // cruza bracos, shake de cabeca (nao fecha nenhuma)
    zeca.mesh.position.set(-2.1 + Math.sin(t * 6.5) * 0.07, DECK + 0.11, TRACK_NEAR); zecaExpr = 'smug_grin'; }
  else if (t < 29.0) { zeca.mesh.position.set(-3.4, DECK + 0.11, TRACK_NEAR); zecaExpr = 'smug_cool'; }
  else if (t < 33.0) { zeca.mesh.position.set(-2.1, DECK + 0.11, TRACK_NEAR); zecaExpr = 'laugh_accel'; } // CTA olhando camera
  else if (t < 40.0) { zeca.mesh.position.set(-6.2, DECK + 0.11, TRACK_NEAR); }
  else if (t < 48.0) { zeca.mesh.position.set(-1.9, DECK + 0.11, TRACK_NEAR); zecaExpr = 'smug_grin'; }
  else if (t < 53.0) { zeca.mesh.position.set(-2.6, DECK + 0.11, TRACK_NEAR); }
  else if (t < 58.0) { zeca.mesh.position.set(-7.5, DECK + 0.11, TRACK_NEAR); zecaExpr = 'laugh_accel'; }
  else { zeca.mesh.position.set(-1.6, DECK + 2.55, TRACK_NEAR); zecaExpr = 'laugh_accel'; } // acenando do trem
  zeca.draw({ t, localT: t % 4, expr: zecaExpr, beltProgress: 0 });
  if (zeca.__redrew) overlayZecaLegs();
  // --- chefe ---
  const chefeVisivel = (t >= 10 && t < 22) || (t >= 48 && t < 53) || t >= 55.5;
  chefe.mesh.visible = chefeVisivel;
  if (chefeVisivel) {
    if (t >= 55.5) chefe.mesh.position.set(3.4, DECK + 0.11, TRACK_FAR + 1.15);
    else chefe.mesh.position.set(0.45, DECK + 0.11, TRACK_NEAR - 0.15);
    const purpleK = t < 22 ? smooth(10.25, 11.2, t) : (t >= 55.5 ? 1 : 0.35);
    chefe.draw({ t, localT: Math.max(0, t - 10), expr: t >= 55.5 ? 'shock_crash' : 'exasperated_talk', purpleK });
    if (t < 17 && chefe.__redrew) overlayChefe(purpleK);
  }
  // --- rival / operario / passageiros ---
  rival.mesh.visible = (t >= 4 && t < 29) || t >= 55.5;
  if (t >= 22 && t < 24.5) rival.mesh.position.set(4.6, DECK + 0.11, TRACK_FAR + 0.9);
  else if (t >= 55.5) rival.mesh.position.set(5.6, DECK + 0.11, TRACK_FAR + 1.15);
  else rival.mesh.position.set(6.8, DECK + 0.11, TRACK_FAR);
  if (rival.mesh.visible) rival.draw({ t, shirt: '#2e7fc2', phase: 1.7 });
  operario.mesh.visible = t < 40;
  operario.mesh.position.set(t >= 38 ? lerp(-2.5, 1.5, smooth(38, 40, t)) : -9.5, DECK + 0.11, TRACK_FAR + 0.4);
  if (operario.mesh.visible) operario.draw({ t, shirt: '#e8871e', phase: 4.1 });
  const multidao = (t >= 24.5 && t < 29) || (t >= 38 && t < 40);
  pass1.mesh.visible = pass2.mesh.visible = multidao;
  if (multidao) {
    const fuga = t >= 38 ? smooth(38, 40, t) : 0;
    pass1.mesh.position.set(lerp(-0.5, 2.2, fuga), DECK + 0.11 + Math.abs(Math.sin(t * 7)) * 0.14, 0.35);
    pass2.mesh.position.set(lerp(1.4, 3.6, fuga), DECK + 0.11 + Math.abs(Math.sin(t * 7 + 1.4)) * 0.14, 0.35);
    pass1.draw({ t, shirt: '#1e9e6a', phase: 0.6 });
    pass2.draw({ t, shirt: '#7a3fa0', phase: 2.9 });
  }
  // --- serra ---
  const cutting = t < 2.2;
  if (cutting) {
    saw.position.set(0.95 + Math.sin(t * 55) * 0.012, DECK + 0.60 + Math.sin(t * 47) * 0.012, TRACK_NEAR + 0.72);
    saw.rotation.set(0, 0.12, -0.10); blade.rotation.z = -t * 42;
  } else {
    saw.position.set(t < 10 ? -2.95 : 2.3, DECK + 0.58, TRACK_NEAR + (t < 10 ? 1.2 : 1.0));
    saw.rotation.set(0, 0.5, -0.35);
    blade.rotation.z = -2.2 * 42 - Math.max(0, t - 2.2) * 2.5 * Math.exp(-Math.max(0, t - 2.2));
  }
  saw.visible = t < 22;
  // faiscas: serra (0-2.2) e trilho rangendo (50.5-58)
  const rangendo = t >= 50.5 && t < 58;
  sparks.visible = cutting || rangendo; glint.visible = cutting || rangendo;
  if (sparks.visible) {
    const cx = cutting ? 0.95 : 3.2 + Math.sin(t * 2.2) * 2.4;
    const cy = DECK + 0.28, cz = cutting ? TRACK_NEAR + 0.72 : TRACK_FAR + Math.sin(t * 3.1) * 0.8;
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
    glint.material.opacity = 0.35 + 0.3 * Math.abs(Math.sin(t * 31));
    glint.scale.setScalar(0.5 + 0.18 * Math.abs(Math.sin(t * 23)));
  }
  // --- trens ---
  // rival: desliza 24.5-29, volta 38-40, freia derrapando 55.5-58, parado no card
  tremRival.visible = (t >= 24.5 && t < 29) || (t >= 38 && t < 40) || t >= 53;
  if (tremRival.visible) {
    let x;
    if (t < 29) x = lerp(-16, 9, smooth(24.5, 29, t));
    else if (t < 40) x = lerp(-14, 8, smooth(38, 40, t));
    else if (t < 55.5) x = lerp(-20, -4, smooth(53, 55.5, t));
    else x = lerp(-4, 2.6, 1 - Math.pow(1 - smooth(55.5, 57.6, t), 2)); // freia
    const derrapa = t >= 55.5 && t < 58 ? Math.sin(t * 26) * 0.05 * (1 - smooth(55.5, 58, t)) : 0;
    tremRival.position.set(x, DECK + 0.30, TRACK_FAR + derrapa);
    tremRival.rotation.z = derrapa * 0.5;
    for (const w of tremRival.userData.wheels) w.rotation.y = -x * 1.4;
  }
  // Zeca: teco-teco 33-40 (balanca em cada folga), payoff passa 55.5-58, card parado
  tremZeca.visible = (t >= 33 && t < 40) || t >= 53;
  if (tremZeca.visible) {
    let x;
    if (t < 40) x = lerp(-9, 12, smooth(33, 40, t));
    else if (t < 58) x = lerp(-16, 13, smooth(54.5, 58, t));
    else x = 1.8;
    const teco = Math.abs(Math.sin(x * 1.15)) * 0.10; // pula em cada buraco
    tremZeca.position.set(x, DECK + 0.30 + teco, TRACK_NEAR);
    tremZeca.rotation.z = Math.sin(x * 1.15) * 0.028;
    for (const w of tremZeca.userData.wheels) w.rotation.y = -x * 1.4;
  }
  // --- cobra + folgas fechando ---
  const amp = t < 50.5 ? 0 : t < 53 ? lerp(0.06, 0.22, smooth(50.5, 53, t))
    : lerp(0.22, 1.55, smooth(53, 56.5, t));
  snake.visible = t >= 50.5;
  if (snake.visible) for (const s of snakeSegs) {
    const dz = Math.sin(s.x * 0.55 + 0.8) * amp * smooth(-13, -4, s.x) * (1 - smooth(9, 13, s.x) * 0.4);
    s.mesh.position.set(s.x, DECK + 0.24, TRACK_FAR + s.rz + dz);
    s.mesh.rotation.y = -Math.cos(s.x * 0.55 + 0.8) * amp * 0.42;
  }
  const fechaK = smooth(40, 56, t);
  for (const pair of gapFillers) for (const f of pair) {
    f.visible = t >= 40; f.scale.x = Math.max(0.05, fechaK) * (GAP_W / 0.05);
  }
  // --- placas / props por beat ---
  signPerfeito.visible = t >= 22 && t < 29;
  signJornal.visible = t >= 35.5 && t < 40;
  signTeco.visible = t >= 33 && t < 38;
  signTermo.visible = t >= 40 && t < 53;
  if (signTermo.visible) drawTermo(t < 42.5 ? 28 : t < 45 ? 35 : 41);
  moeda.visible = t >= 42.5 && t < 45;
  if (moeda.visible) { moeda.position.y = DECK + 0.55 + Math.sin(t * 5) * 0.05; moeda.rotation.x = t * 2.2; }
  papel.visible = t >= 45 && t < 48;
  if (papel.visible) papel.position.y = DECK + 0.55 + Math.sin(t * 6) * 0.04;
  sign12.visible = t < 22 || (t >= 40 && t < 48);
  signObra.visible = t < 17;
  signFolga.visible = t >= 17 && t < 22;
  tape.visible = t < 10 || (t >= 42.5 && t < 48);

  const [pos, look] = shotCam(t);
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.fov = 44; camera.updateProjectionMatrix();
  for (const ch of [zeca, chefe, rival, operario, pass1, pass2]) if (ch.mesh.visible) ch.faceCamera(camera);
  renderer.render(scene, camera);
  drawSubtitle(tReal);
  drawHudCards(t);
}
window.__captureRaw = () => {
  const gl = renderer.getContext();
  const px = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let bin = '';
  for (let i = 0; i < px.length; i += 32768) bin += String.fromCharCode.apply(null, px.subarray(i, i + 32768));
  return btoa(bin);
};
window.__captureHud = () => hud.toDataURL('image/png');
window.__captureJpeg = (quality = 0.9) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.drawImage(renderer.domElement, 0, 0, W, H);
  x.drawImage(hud, 0, 0, W, H);
  return c.toDataURL('image/jpeg', quality);
};
if (FAST) scene.traverse(o => { const m = o.material; if (m) for (const mm of (Array.isArray(m) ? m : [m])) if (mm.map) { mm.map.anisotropy = 1; mm.map.needsUpdate = true; } });
ajustarTamanho(540, 960);
renderFrame(0);

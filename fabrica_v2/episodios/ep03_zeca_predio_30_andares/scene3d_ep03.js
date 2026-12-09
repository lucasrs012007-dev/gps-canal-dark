/**
 * scene3d_ep03.js - Coreografia 3D completa para ep03_zeca_predio_30_andares (Ciclo 2 pos-Agente Critico).
 *
 * Molde campeao ref01 + camada cientifica ref02/Vox:
 * - Predio urbano ensolarado de 30 andares (90 m) com texturas PBR CC0, janelas, frisos quentes
 *   (sem barras brancas colidindo com 66%..78%) e placas laterais de andar;
 * - Card do comentario do Douglas Miguel inteiro no terco superior do Frame 0 (margens livres);
 * - Piscina do condominio enquadrada acima de 66% endurecendo em concreto rachado na inercia;
 * - Gato 2D-em-3D e Zeca lado a lado na faixa central (36%..63%), abaixo do diagrama e acima da legenda;
 * - Padaria com letreiro inteiro "PADARIA" + toldo listrado + props GLB CC0 + Seu Antonio tomando cafe;
 * - Climax aos 5m do chao com colchao inflavel gigante inteiro na faixa central (40%..64%) acima da legenda.
 *
 * 100% deterministico (zero Math.random, zero Date.now, zero tubos translucidos ao redor de objetos).
 */

import * as THREE from 'three';
import { EpisodeCharacter2D } from './characters_ep03.js';

function clamp(v, a, b) {
  if (!Number.isFinite(v)) return a;
  return Math.max(a, Math.min(b, v));
}

function lerp(a, b, k) {
  return a + (b - a) * clamp(k, 0, 1);
}

function easeOutCubic(k) {
  const u = clamp(k, 0, 1);
  return 1 - Math.pow(1 - u, 3);
}

function easeOutBack(k) {
  const u = clamp(k, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

function createSkyDomeTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#2478E0');
  g.addColorStop(0.42, '#62B0F8');
  g.addColorStop(0.70, '#BCE4FF');
  g.addColorStop(0.84, '#F5ECD8');
  g.addColorStop(1.0, '#96A8BC');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCommentCardMesh() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 300;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 1024, 300);

  const r = 34;
  ctx.beginPath();
  ctx.moveTo(22 + r, 22);
  ctx.lineTo(1002 - r, 22);
  ctx.arcTo(1002, 22, 1002, 22 + r, r);
  ctx.lineTo(1002, 278 - r);
  ctx.arcTo(1002, 278, 1002 - r, 278, r);
  ctx.lineTo(22 + r, 278);
  ctx.arcTo(22, 278, 22, 278 - r, r);
  ctx.lineTo(22, 22 + r);
  ctx.arcTo(22, 22, 22 + r, 22, r);
  ctx.closePath();
  ctx.fillStyle = 'rgba(252, 250, 245, 0.96)';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#060501';
  ctx.stroke();

  // Avatar circular estilizado (sem emoji)
  ctx.fillStyle = '#1D6FD6';
  ctx.beginPath();
  ctx.arc(98, 114, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#060501';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px Poppins, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DM', 98, 116);

  // Nome e texto com acentuacao pt-BR
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#4B5B72';
  ctx.font = '700 30px Poppins, sans-serif';
  ctx.fillText('Comentario de Douglas Miguel', 164, 54);

  ctx.fillStyle = '#060501';
  ctx.font = '800 44px Poppins, sans-serif';
  ctx.fillText('"Faz o Zeca pular de um', 164, 114);
  ctx.fillStyle = '#D92B3A';
  ctx.fillText('prédio de 30 andares!"', 164, 178);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false });
  // Largura calibrada para margens folgadas (8%..92%) no enquadramento 9:16
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.51), mat);
  mesh.renderOrder = 950;
  return mesh;
}

function createSignTexture(text, bg = '#1A2438', fg = '#F4B732', border = '#5A677D') {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 144;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 128);
  ctx.fillStyle = fg;
  ctx.font = '800 68px Poppins, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 74);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAwningTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  const stripes = 8;
  const sw = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#D42A38' : '#E6DCCD';
    ctx.fillRect(i * sw, 0, sw, 256);
  }
  ctx.fillStyle = '#2B1F1B';
  ctx.fillRect(0, 232, 512, 24);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConcreteCrackTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#808892';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#20262E';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  const cx = 256;
  const cy = 256;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.17 * (i % 3);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const mx = cx + Math.cos(a) * 105 + Math.sin(i * 3.1) * 18;
    const my = cy + Math.sin(a) * 105 + Math.cos(i * 2.7) * 18;
    const ex = cx + Math.cos(a) * 230;
    const ey = cy + Math.sin(a) * 230;
    ctx.lineTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  ctx.strokeStyle = '#383E46';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildUmbrellaProp() {
  const root = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 1.55, 10),
    new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.35, metalness: 0.78 })
  );
  shaft.position.y = 0.75;
  root.add(shaft);

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.036, 10, 18, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x8b4c24, roughness: 0.6, metalness: 0.1 })
  );
  handle.rotation.z = Math.PI;
  handle.position.set(0.11, 0.02, 0);
  root.add(handle);

  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = 1.48;
  const pts = [
    new THREE.Vector2(0.01, 0.36),
    new THREE.Vector2(0.32, 0.32),
    new THREE.Vector2(0.68, 0.18),
    new THREE.Vector2(0.96, 0.0),
    new THREE.Vector2(1.08, -0.14),
  ];
  const canopyGeo = new THREE.LatheGeometry(pts, 16);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x1e88e5,
    roughness: 0.45,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.castShadow = true;
  canopyGroup.add(canopy);

  const ribMat = new THREE.MeshStandardMaterial({ color: 0xb8c0ca, roughness: 0.3, metalness: 0.85 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.12, 6), ribMat);
    rib.position.set(Math.cos(a) * 0.48, 0.08, Math.sin(a) * 0.48);
    rib.rotation.z = -Math.cos(a) * 1.05;
    rib.rotation.x = Math.sin(a) * 1.05;
    canopyGroup.add(rib);
  }
  root.add(canopyGroup);
  return { root, canopyGroup };
}

function buildInflatableMattress() {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xdca128, roughness: 0.42, metalness: 0.04 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd92b3a, roughness: 0.44, metalness: 0.04 });

  const core = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.78, 2.3), yellowMat);
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.45, 16), i % 2 === 0 ? yellowMat : redMat);
    rib.rotation.x = Math.PI * 0.5;
    rib.position.set(i * 0.76, 0.30, 0);
    rib.castShadow = true;
    g.add(rib);
  }
  for (const sx of [-1.92, 1.92]) {
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.55, 16), redMat);
    edge.rotation.x = Math.PI * 0.5;
    edge.position.set(sx, 0.12, 0);
    edge.castShadow = true;
    g.add(edge);
  }
  return g;
}

function buildHighwayCarAndWall() {
  const group = new THREE.Group();
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd92b3a, roughness: 0.28, metalness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1c2c42, roughness: 0.15, metalness: 0.8 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.85, metalness: 0.1 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 1.68), bodyMat);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 1.48), glassMat);
  cabin.position.set(-0.22, 1.24, 0);
  cabin.castShadow = true;
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 1.50), bodyMat);
  roof.position.set(-0.22, 1.56, 0);
  car.add(roof);

  for (const [wx, wz] of [[-1.05, 0.86], [1.05, 0.86], [-1.05, -0.86], [1.05, -0.86]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16), wheelMat);
    w.rotation.x = Math.PI * 0.5;
    w.position.set(wx, 0.36, wz);
    car.add(w);
  }
  group.add(car);

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 3.2, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x8f969e, roughness: 0.9, metalness: 0.04 })
  );
  wall.position.set(2.8, 1.6, 0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.38, 5.22),
    new THREE.MeshStandardMaterial({ color: 0xdca128, roughness: 0.55 })
  );
  stripe.position.set(2.8, 1.0, 0);
  group.add(stripe);

  return { group, car, wall };
}

export async function buildScene(ctx) {
  const { THREE: T, scene, cc0, timestamps } = ctx;
  const V = (timestamps && timestamps.viradas) || {
    v01_gancho_douglas: 0.0,
    v02_ele_pulou: 3.82,
    v03_30_andares_90m: 7.60,
    v04_guarda_chuva: 14.48,
    v04b_estouro_avesso: 20.65,
    v05_piscina_condominio: 21.78,
    v06_inercia_concreto: 28.52,
    v07_tres_segundos_gato: 36.38,
    v08_gato_vs_zeca_140: 43.72,
    v09_menos_1s_forca_g: 50.18,
    v10_carro_muro_ossos: 56.20,
    v11_seu_antonio_cafe: 63.22,
    v12_mochila_colchao: 70.28,
    v13_cliffhanger_parte2: 75.28,
  };

  // Ceu diurno brilhante garantido desde Frame 0 (zero tela preta)
  const skyDome = new T.Mesh(
    new T.SphereGeometry(260, 28, 18),
    new T.MeshBasicMaterial({ map: createSkyDomeTexture(), side: T.BackSide })
  );
  scene.add(skyDome);

  const hemi = new T.HemisphereLight(0xe2f2ff, 0x7b7365, 1.08);
  scene.add(hemi);

  const sun = new T.DirectionalLight(0xfff5e0, 2.45);
  sun.position.set(22, 118, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 220;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 105;
  sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const pbr = (cc0 && cc0.pbr) || {};
  const tuneRepeat = (mat, rx, ry, tintHex = null) => {
    if (!mat) return null;
    for (const k of ['map', 'roughnessMap', 'normalMap', 'bumpMap']) {
      if (mat[k]) {
        mat[k].repeat.set(rx, ry);
        mat[k].needsUpdate = true;
      }
    }
    if (tintHex !== null && mat.color) {
      mat.color.setHex(tintHex);
    }
    return mat;
  };

  const roadMat = tuneRepeat(pbr.asfalto_rua, 14, 14, 0xc8ccd2) || new T.MeshStandardMaterial({ color: 0x626873, roughness: 0.88 });
  const sidewalkMat = tuneRepeat(pbr.concreto_calcada, 8, 3, 0xbab4a8) || new T.MeshStandardMaterial({ color: 0xbab4a8, roughness: 0.86 });
  const brickMat = tuneRepeat(pbr.tijolo_fachada, 5, 28, 0xf2d4c2) || new T.MeshStandardMaterial({ color: 0xc27050, roughness: 0.84 });
  const plasterMat = tuneRepeat(pbr.reboco_parede, 4, 24, 0xd4c6b4) || new T.MeshStandardMaterial({ color: 0xd4c6b4, roughness: 0.85 });

  // Rua asfaltada ampla (chao y = 0)
  const road = new T.Mesh(new T.PlaneGeometry(180, 180), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  scene.add(road);

  // Faixas amarelas da avenida para referencia de escala de cima
  const laneMat = new T.MeshStandardMaterial({ color: 0xd9a429, roughness: 0.72 });
  for (let i = -8; i <= 8; i++) {
    const dash = new T.Mesh(new T.PlaneGeometry(3.2, 0.36), laneMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(i * 6.0, 0.02, 11.0);
    scene.add(dash);
  }

  // Calcada elevada em frente ao predio
  const sidewalk = new T.Mesh(new T.BoxGeometry(44, 0.24, 9.0), sidewalkMat);
  sidewalk.position.set(0, 0.12, -0.5);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  // ================= PREDIO PRINCIPAL DE 30 ANDARES (90 METROS) =================
  const TOWER_H = 90.0;
  const tower = new T.Mesh(new T.BoxGeometry(14.0, TOWER_H, 9.0), brickMat);
  tower.position.set(-1.5, TOWER_H * 0.5, -8.8);
  tower.castShadow = true;
  tower.receiveShadow = true;
  scene.add(tower);

  // Parapeito ensolarado e laje clara no 30o andar (zero silhueta preta atras do cabelo do Zeca!)
  const parapet = new T.Mesh(new T.BoxGeometry(14.4, 1.05, 9.4), plasterMat);
  parapet.position.set(-1.5, TOWER_H + 0.50, -8.8);
  scene.add(parapet);

  const roofFloor = new T.Mesh(
    new T.BoxGeometry(13.8, 0.28, 8.8),
    new T.MeshStandardMaterial({ color: 0xc8ced6, emissive: 0x3b424c, emissiveIntensity: 0.55, roughness: 0.80 })
  );
  roofFloor.position.set(-1.5, TOWER_H + 0.96, -8.8);
  scene.add(roofFloor);

  // Janelas dos 30 andares + frisos quentes em tom pedra-terracota (nunca barra branca que polui 66..78%)
  const winMat = new T.MeshStandardMaterial({ color: 0x355c88, roughness: 0.25, metalness: 0.40 });
  const ledgeMat = new T.MeshStandardMaterial({ color: 0x8d7666, roughness: 0.85 });

  for (let floor = 1; floor < 30; floor++) {
    const fy = floor * 3.0 + 1.5;
    for (let col = 0; col < 4; col++) {
      const wx = -6.2 + col * 3.15;
      const win = new T.Mesh(new T.BoxGeometry(1.72, 1.50, 0.14), winMat);
      win.position.set(wx, fy, -4.26);
      scene.add(win);
    }
    if (floor % 3 === 0) {
      const slab = new T.Mesh(new T.BoxGeometry(14.3, 0.22, 0.45), ledgeMat);
      slab.position.set(-1.5, floor * 3.0, -4.15);
      scene.add(slab);
    }
    if (floor % 5 === 0) {
      const badgeTex = createSignTexture(`${floor}o ANDAR`, '#222F44', '#E5B440', '#4A5B75');
      const badge = new T.Mesh(
        new T.PlaneGeometry(3.0, 0.78),
        new T.MeshBasicMaterial({ map: badgeTex })
      );
      // Posicionada na quina direita da fachada (longe do centro da legenda)
      badge.position.set(3.4, floor * 3.0 + 0.35, -3.96);
      scene.add(badge);
    }
  }

  // ================= PADARIA NO TERREO + LETREIRO INTEIRO + TOLDO LISTRADO =================
  const bakerySign = new T.Mesh(
    new T.PlaneGeometry(3.9, 1.05),
    new T.MeshBasicMaterial({ map: createSignTexture('PADARIA', '#C42330', '#FFF6E0', '#701820') })
  );
  bakerySign.position.set(-2.2, 4.45, -4.16);
  scene.add(bakerySign);

  const awning = new T.Mesh(
    new T.BoxGeometry(7.2, 0.16, 2.6),
    new T.MeshStandardMaterial({ map: createAwningTexture(), roughness: 0.65 })
  );
  awning.position.set(-1.6, 3.30, -2.95);
  awning.rotation.x = 0.24;
  awning.castShadow = true;
  awning.receiveShadow = true;
  scene.add(awning);

  // ================= PISCINA DO CONDOMINIO (x = 9.4, z = -1.2) =================
  const poolRim = new T.Mesh(
    new T.BoxGeometry(9.6, 0.38, 6.2),
    new T.MeshStandardMaterial({ color: 0xa4998a, roughness: 0.85 })
  );
  poolRim.position.set(9.4, 0.19, -1.2);
  poolRim.receiveShadow = true;
  scene.add(poolRim);

  const poolWaterMat = new T.MeshStandardMaterial({
    color: 0x19b5e6,
    emissive: 0x064866,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.25,
  });
  const poolWater = new T.Mesh(new T.PlaneGeometry(8.4, 5.0), poolWaterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(9.4, 0.40, -1.2);
  scene.add(poolWater);

  const poolConcreteMat = new T.MeshStandardMaterial({
    map: createConcreteCrackTexture(),
    roughness: 0.92,
    metalness: 0.04,
    transparent: true,
    opacity: 0.0,
  });
  const poolConcrete = new T.Mesh(new T.PlaneGeometry(8.42, 5.02), poolConcreteMat);
  poolConcrete.rotation.x = -Math.PI / 2;
  poolConcrete.position.set(9.4, 0.43, -1.2);
  scene.add(poolConcrete);

  // ================= SKYLINE VIZINHO (PARALAXE VERTICAL REAL) =================
  const neighbors = [
    [-21, 62, -16, 12, 10, 0x8f9bad],
    [22, 68, -18, 13, 11, 0xa89b8e],
    [-25, 44, 4, 11, 10, 0x7b8794],
    [24, 50, 8, 12, 10, 0xb88b6c],
    [-10, 76, -34, 15, 12, 0x6d7d92],
    [12, 64, -32, 14, 11, 0x9aa4b2],
  ];
  neighbors.forEach(([nx, nh, nz, nw, nd, ncol]) => {
    const nb = new T.Mesh(
      new T.BoxGeometry(nw, nh, nd),
      new T.MeshStandardMaterial({ color: ncol, roughness: 0.85 })
    );
    nb.position.set(nx, nh * 0.5, nz);
    scene.add(nb);
  });

  // Nuvens em altitude para paralaxe (posicionadas fora da faixa inferior de legenda)
  const cloudMat = new T.MeshStandardMaterial({ color: 0xe6eff8, roughness: 0.96, metalness: 0.0 });
  const clouds = [];
  const cloudSpecs = [
    [-8.5, 84, -2.5, 1.25], [8.2, 76, -3.5, 1.35], [-8.8, 62, -2.2, 1.30],
    [8.5, 48, -2.5, 1.40], [-9.2, 34, -2.0, 1.20], [9.5, 22, -1.5, 1.25],
  ];
  cloudSpecs.forEach(([cx, cy, cz, cs]) => {
    const cg = new T.Group();
    for (const [ox, oy, oz, r] of [[0, 0, 0, 1.25], [-1.0, -0.2, 0.1, 0.90], [1.05, -0.15, -0.1, 0.95]]) {
      const puff = new T.Mesh(new T.SphereGeometry(r * cs, 14, 10), cloudMat);
      puff.position.set(ox * cs, oy * cs, oz * cs);
      cg.add(puff);
    }
    cg.position.set(cx, cy, cz);
    scene.add(cg);
    clouds.push(cg);
  });

  // ================= PROPS GLB CC0 NA CALCADA (ENQUADRADOS DENTRO DA CENA, ZERO CORTE LATERAL) =================
  const glb = (cc0 && cc0.glb) || {};
  if (glb.cadeira_plastico && !glb.cadeira_plastico.userData?.cc0Fallback) {
    glb.cadeira_plastico.scale.setScalar(0.92);
    glb.cadeira_plastico.position.set(-3.3, 0.24, -1.35);
    glb.cadeira_plastico.rotation.y = 0.55;
    glb.cadeira_plastico.traverse((ch) => {
      if (ch.isMesh && ch.material && ch.material.color) {
        ch.material.color.setHex(0xd4cbbd);
      }
    });
    scene.add(glb.cadeira_plastico);
  }
  if (glb.lixeira_metalica && !glb.lixeira_metalica.userData?.cc0Fallback) {
    glb.lixeira_metalica.scale.setScalar(0.95);
    glb.lixeira_metalica.position.set(-0.65, 0.24, -1.65);
    scene.add(glb.lixeira_metalica);
  }
  if (glb.poste_rua && !glb.poste_rua.userData?.cc0Fallback) {
    glb.poste_rua.scale.setScalar(4.6);
    glb.poste_rua.position.set(3.4, 0.24, 3.2);
    scene.add(glb.poste_rua);
  }

  // ================= ELENCO 2D-EM-3D + PROPS HEROI =================
  const zeca = new EpisodeCharacter2D('zeca', 2.45);
  zeca.mesh.position.set(0.0, 89.2, 0.0);
  scene.add(zeca.mesh);

  const seuAntonio = new EpisodeCharacter2D('seu_antonio', 2.45);
  seuAntonio.mesh.position.set(-2.3, 0.24, 0.65);
  scene.add(seuAntonio.mesh);

  const gato = new EpisodeCharacter2D('gato', 1.65);
  gato.mesh.position.set(-1.55, 42.0, 0.15);
  gato.mesh.visible = false;
  scene.add(gato.mesh);

  const umbrella = buildUmbrellaProp();
  umbrella.root.visible = false;
  scene.add(umbrella.root);

  const mattress = buildInflatableMattress();
  mattress.visible = false;
  scene.add(mattress);

  const highway = buildHighwayCarAndWall();
  highway.group.position.set(0.0, 0.02, 16.5);
  highway.group.visible = false;
  scene.add(highway.group);

  // Riscos sutis de vento 3D em azul-celeste suave (nao confundem com legenda branca)
  const windStreaks = [];
  const streakMat = new T.MeshBasicMaterial({ color: 0x9fd0f5, transparent: true, opacity: 0.42, side: T.DoubleSide });
  for (let i = 0; i < 12; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(0.05, 2.4 + (i % 3) * 0.8), streakMat);
    const side = i % 2 === 0 ? -1 : 1;
    const ox = side * (1.8 + (i % 3) * 0.95);
    const oz = -1.4 + (i % 4) * 0.7;
    m.userData = { ox, oz, phase: i * 1.9 };
    scene.add(m);
    windStreaks.push(m);
  }

  const commentCard = createCommentCardMesh();
  scene.add(commentCard);

  function computeZecaAltitude(t) {
    if (t < V.v02_ele_pulou) {
      return lerp(89.6, 87.2, t / Math.max(0.1, V.v02_ele_pulou));
    }
    if (t < V.v03_30_andares_90m) {
      return lerp(87.2, 78.5, (t - V.v02_ele_pulou) / Math.max(0.1, V.v03_30_andares_90m - V.v02_ele_pulou));
    }
    if (t < V.v04_guarda_chuva) {
      return lerp(78.5, 66.5, (t - V.v03_30_andares_90m) / Math.max(0.1, V.v04_guarda_chuva - V.v03_30_andares_90m));
    }
    if (t < V.v05_piscina_condominio) {
      return lerp(66.5, 56.5, (t - V.v04_guarda_chuva) / Math.max(0.1, V.v05_piscina_condominio - V.v04_guarda_chuva));
    }
    if (t < V.v07_tres_segundos_gato) {
      return lerp(56.5, 42.5, (t - V.v05_piscina_condominio) / Math.max(0.1, V.v07_tres_segundos_gato - V.v05_piscina_condominio));
    }
    if (t < V.v09_menos_1s_forca_g) {
      return lerp(42.5, 23.0, (t - V.v07_tres_segundos_gato) / Math.max(0.1, V.v09_menos_1s_forca_g - V.v07_tres_segundos_gato));
    }
    if (t < V.v11_seu_antonio_cafe) {
      return lerp(23.0, 11.5, (t - V.v09_menos_1s_forca_g) / Math.max(0.1, V.v11_seu_antonio_cafe - V.v09_menos_1s_forca_g));
    }
    if (t < V.v12_mochila_colchao) {
      return lerp(11.5, 5.4, (t - V.v11_seu_antonio_cafe) / Math.max(0.1, V.v12_mochila_colchao - V.v11_seu_antonio_cafe));
    }
    return lerp(5.4, 4.8, (t - V.v12_mochila_colchao) / Math.max(0.1, 76.6 - V.v12_mochila_colchao));
  }

  let curZecaY = 89.6;

  return {
    actors: [zeca, seuAntonio, gato],

    update(f, t) {
      curZecaY = computeZecaAltitude(t);
      const blink = (f % 105) >= 100 && (f % 105) <= 103;
      const exprTick = Math.floor(t / 0.45) % 2;

      const zecaX = t >= V.v08_gato_vs_zeca_140 && t < V.v09_menos_1s_forca_g
        ? 1.35
        : (t >= V.v11_seu_antonio_cafe ? 0.55 : Math.sin(t * 1.9) * 0.25);
      zeca.mesh.position.set(zecaX, curZecaY, 0.0);

      let pose = 'freefall_flail';
      let expr = exprTick === 0 ? 'excited' : 'shock';
      let wind = 0.7;
      let sweat = false;

      if (t < V.v02_ele_pulou) {
        pose = 'rooftop_leap';
        expr = 'hero_grin';
        wind = 0.45;
      } else if (t < V.v04_guarda_chuva) {
        pose = 'freefall_flail';
        expr = exprTick === 0 ? 'shock' : 'panic';
        wind = 0.85;
        sweat = true;
      } else if (t < V.v04b_estouro_avesso) {
        pose = 'umbrella_glide';
        expr = t < V.v04_guarda_chuva + 2.6 ? 'smug' : 'shock';
        wind = 0.6;
      } else if (t < V.v05_piscina_condominio) {
        pose = 'umbrella_panic';
        expr = 'panic';
        wind = 1.1;
        sweat = true;
      } else if (t < V.v07_tres_segundos_gato) {
        pose = 'pool_dive';
        expr = t < V.v06_inercia_concreto ? 'excited' : 'terror';
        wind = 1.0;
        sweat = t >= V.v06_inercia_concreto;
      } else if (t < V.v09_menos_1s_forca_g) {
        pose = 'star_spread';
        expr = t < V.v08_gato_vs_zeca_140 ? 'determined' : 'panic';
        wind = 1.15;
        sweat = t >= V.v08_gato_vs_zeca_140;
      } else if (t < V.v11_seu_antonio_cafe) {
        pose = 'gforce_brace';
        expr = 'terror';
        wind = 1.3;
        sweat = true;
      } else if (t < V.v12_mochila_colchao) {
        pose = 'meteor_dive';
        expr = 'panic';
        wind = 1.35;
        sweat = true;
      } else {
        pose = 'backpack_pull';
        expr = 'hero_grin';
        wind = 0.75;
      }

      zeca.draw({ t, pose, expr, blink, sweat, wind, backpack: true });

      // Guarda-chuva 3D conectado na mao erguida do Zeca (sem gap!)
      const showUmbrella = t >= V.v04_guarda_chuva && t < V.v05_piscina_condominio;
      umbrella.root.visible = showUmbrella;
      if (showUmbrella) {
        if (t < V.v04b_estouro_avesso) {
          const openK = easeOutBack((t - V.v04_guarda_chuva) / 0.35);
          umbrella.root.position.set(zecaX + 0.14, curZecaY + 1.56, 0.10);
          umbrella.root.rotation.set(0, t * 0.8, Math.sin(t * 16) * 0.08);
          umbrella.canopyGroup.scale.set(openK, openK, openK);
        } else {
          const blowK = clamp((t - V.v04b_estouro_avesso) / 1.05, 0, 1);
          umbrella.root.position.set(zecaX + 0.35 + blowK * 1.4, curZecaY + 1.95 + blowK * 5.8, 0.25);
          umbrella.root.rotation.set(0.35 * blowK, t * 5.5, -0.55 * blowK);
          umbrella.canopyGroup.scale.set(1.12, -1.05, 1.12);
        }
      }

      // Piscina -> Concreto rachado na explicacao da inercia
      const concK = t >= V.v06_inercia_concreto && t < V.v07_tres_segundos_gato
        ? easeOutCubic((t - V.v06_inercia_concreto) / 1.1)
        : 0.0;
      poolConcreteMat.opacity = concK;
      poolWaterMat.emissiveIntensity = 0.32 + 0.12 * Math.sin(t * 5.5);

      // Gato e Zeca lado a lado na faixa central (abaixo do diagrama 12..31% e acima da legenda 66..78%)
      const showGato = t >= V.v08_gato_vs_zeca_140 - 0.5 && t < V.v09_menos_1s_forca_g;
      gato.mesh.visible = showGato;
      if (showGato) {
        const gProg = clamp((t - V.v08_gato_vs_zeca_140) / Math.max(0.5, V.v09_menos_1s_forca_g - V.v08_gato_vs_zeca_140), 0, 1);
        gato.mesh.position.set(-1.35, curZecaY - 0.15 + gProg * 1.15, 0.15);
        gato.draw({ t });
      }

      // Carro batendo no muro durante o modo termico
      const showCar = t >= V.v10_carro_muro_ossos && t < V.v11_seu_antonio_cafe;
      highway.group.visible = showCar;
      if (showCar) {
        const cProg = clamp((t - V.v10_carro_muro_ossos) / 2.2, 0, 1);
        const cx = lerp(-5.8, 0.55, easeOutCubic(cProg));
        const crush = cProg > 0.92 ? 1.0 - (cProg - 0.92) * 2.2 : 1.0;
        highway.car.position.set(cx, 0, 0);
        highway.car.scale.set(clamp(crush, 0.78, 1.0), 1.0, 1.0);
      }

      // Seu Antonio na calcada da padaria (recua para fora da zona de pouso no climax Shot 14)
      const antLookUp = t >= V.v11_seu_antonio_cafe + 2.4;
      seuAntonio.mesh.position.x = t >= V.v12_mochila_colchao ? -5.2 : -2.3;
      seuAntonio.draw({ t, pose: antLookUp ? 'coffee_spit_lookup' : 'coffee_chill' });

      // Colchao inflavel gigante disparando da mochila (posicionado acima da faixa 66..78% da legenda!)
      const showMattress = t >= V.v12_mochila_colchao + 1.0;
      mattress.visible = showMattress;
      if (showMattress) {
        const infK = easeOutBack(clamp((t - (V.v12_mochila_colchao + 1.0)) / 0.85, 0, 1));
        mattress.position.set(0.55, Math.max(3.65, curZecaY - 1.05), 0.15);
        mattress.scale.set(Math.max(0.05, infK * 1.05), Math.max(0.05, infK * 1.0), Math.max(0.05, infK * 1.05));
        mattress.rotation.z = Math.sin(t * 7.0) * 0.04;
      }

      const falling = t >= V.v02_ele_pulou && t < V.v12_mochila_colchao + 1.5 && !showCar;
      for (let i = 0; i < windStreaks.length; i++) {
        const m = windStreaks[i];
        m.visible = falling;
        if (falling) {
          const cycle = ((t * 16.0 + m.userData.phase) % 14.0) - 6.0;
          m.position.set(zecaX + m.userData.ox, curZecaY + cycle, m.userData.oz);
        }
      }

      for (let i = 0; i < clouds.length; i++) {
        clouds[i].position.x += Math.sin(t * 0.15 + i) * 0.002;
      }
    },

    getCamera(f, t) {
      let fov = 48;
      let pos = new T.Vector3(0.4, curZecaY + 1.4, 7.6);
      let look = new T.Vector3(0.0, curZecaY + 1.1, 0.0);
      let blurAmt = 0.0;
      let blurDir = [0, 1];
      let radialBlur = 0.0;
      let dof = 0.0;
      let focusDist = 7.5;

      const whipStarts = [V.v02_ele_pulou, V.v04_guarda_chuva, V.v05_piscina_condominio, V.v07_tres_segundos_gato, V.v11_seu_antonio_cafe];
      for (let i = 0; i < whipStarts.length; i++) {
        const dt = t - whipStarts[i];
        if (dt >= 0 && dt < 0.20) {
          blurAmt = Math.sin((dt / 0.20) * Math.PI) * 0.045;
          blurDir = [0.0, 1.0];
        }
      }

      if (t < V.v02_ele_pulou) {
        // Shot 01: Frame 0 Poster (camera levemente acima do parapeito, Zeca + ceu azul + card inteiro no topo!)
        const k = t / Math.max(0.1, V.v02_ele_pulou);
        fov = 50;
        pos.set(lerp(2.4, 1.5, k), curZecaY + 3.0, lerp(8.4, 7.2, k));
        look.set(-0.2, curZecaY + 1.4, -1.0);
      } else if (t < V.v03_30_andares_90m) {
        // Shot 02: Contra-plongee dramatico olhando para cima
        const k = (t - V.v02_ele_pulou) / Math.max(0.1, V.v03_30_andares_90m - V.v02_ele_pulou);
        fov = 52;
        pos.set(lerp(-2.2, 1.6, k), curZecaY - 2.6, 6.2);
        look.set(0.0, curZecaY + 1.4, -0.5);
      } else if (t < V.v03_30_andares_90m + 3.6) {
        // Shot 03: Plano aberto de escala vertical (30 andares = 90m) + diagrama 1 no topo
        fov = 54;
        pos.set(4.8, curZecaY + 2.4, 13.8);
        look.set(-0.5, curZecaY + 0.6, -2.0);
      } else if (t < V.v04_guarda_chuva) {
        // Shot 04: Tracking lateral de aceleracao
        const k = (t - (V.v03_30_andares_90m + 3.6)) / Math.max(0.1, V.v04_guarda_chuva - (V.v03_30_andares_90m + 3.6));
        fov = 46;
        pos.set(lerp(-3.4, -2.0, k), curZecaY + 1.1, 6.6);
        look.set(0.0, curZecaY + 1.2, 0.0);
      } else if (t < V.v04b_estouro_avesso) {
        // Shot 05: Guarda-chuva aberto em 3/4 (enquadramento limpo acima de 66%)
        const k = (t - V.v04_guarda_chuva) / Math.max(0.1, V.v04b_estouro_avesso - V.v04_guarda_chuva);
        fov = 48;
        pos.set(lerp(2.4, 1.2, k), curZecaY + 2.0, lerp(8.2, 7.0, k));
        look.set(0.0, curZecaY + 1.6, 0.0);
      } else if (t < V.v05_piscina_condominio) {
        // Shot 06: Estouro do guarda-chuva + zoom radial
        fov = 44;
        pos.set(-1.5, curZecaY + 1.4, 5.8);
        look.set(0.1, curZecaY + 1.8, 0.0);
        radialBlur = 0.025;
      } else if (t < V.v06_inercia_concreto) {
        // Shot 07: Plongee olhando para a piscina do condominio (sem nuvens claras sobre 66..78%)
        const k = (t - V.v05_piscina_condominio) / Math.max(0.1, V.v06_inercia_concreto - V.v05_piscina_condominio);
        fov = 52;
        pos.set(lerp(2.2, 5.5, k), curZecaY + 4.4, lerp(6.8, 8.8, k));
        look.set(lerp(2.8, 7.4, k), lerp(curZecaY - 5.5, 3.0, k * 0.65), -0.8);
      } else if (t < V.v07_tres_segundos_gato) {
        // Shot 08: Piscina virando concreto rachado centralizada em 34%..62% (calcada escura embaixo para 66..78% limpo!)
        const k = (t - V.v06_inercia_concreto) / Math.max(0.1, V.v07_tres_segundos_gato - V.v06_inercia_concreto);
        fov = 48;
        pos.set(9.4 + Math.sin(k * 1.4) * 1.8, lerp(9.2, 7.2, k), lerp(14.0, 11.8, k));
        look.set(9.4, -1.6, 2.2);
        dof = 0.18;
        focusDist = 14.0;
      } else if (t < V.v08_gato_vs_zeca_140) {
        // Shot 09: Zeca abre corpo em estrela (orbita suave)
        const k = (t - V.v07_tres_segundos_gato) / Math.max(0.1, V.v08_gato_vs_zeca_140 - V.v07_tres_segundos_gato);
        fov = 48;
        const ang = lerp(-0.45, 0.42, k);
        pos.set(Math.sin(ang) * 7.4, curZecaY + 1.5, Math.cos(ang) * 7.4);
        look.set(0.0, curZecaY + 1.2, 0.0);
      } else if (t < V.v09_menos_1s_forca_g) {
        // Shot 10: Comparacao lado a lado Gato vs Zeca (faixa 36%..63%, abaixo do diagrama 12..31% e acima de 66..78%)
        fov = 50;
        pos.set(0.0, curZecaY + 1.8, 9.4);
        look.set(0.0, curZecaY + 1.9, 0.0);
      } else if (t < V.v10_carro_muro_ossos) {
        // Shot 11: Close dramatico de forca G em modo Raio-X
        const k = (t - V.v09_menos_1s_forca_g) / Math.max(0.1, V.v10_carro_muro_ossos - V.v09_menos_1s_forca_g);
        fov = 44;
        const shakeX = Math.sin(t * 36.0) * 0.09;
        pos.set(lerp(-1.2, 0.8, k) + shakeX, curZecaY + 1.25, 5.4);
        look.set(0.0, curZecaY + 1.25, 0.0);
      } else if (t < V.v11_seu_antonio_cafe) {
        // Shot 12: Carro batendo no muro na rodovia em modo Termico
        const k = (t - V.v10_carro_muro_ossos) / Math.max(0.1, V.v11_seu_antonio_cafe - V.v10_carro_muro_ossos);
        fov = 46;
        pos.set(lerp(-0.8, 1.0, k), 2.4, 23.2);
        look.set(0.9, 1.1, 16.5);
        radialBlur = k > 0.35 && k < 0.55 ? 0.025 : 0.0;
      } else if (t < V.v12_mochila_colchao) {
        // Shot 13: Seu Antonio na calcada da padaria ("PADARIA" inteira!) + convergencia com Zeca meteoro
        const k = (t - V.v11_seu_antonio_cafe) / Math.max(0.1, V.v12_mochila_colchao - V.v11_seu_antonio_cafe);
        if (k < 0.45) {
          fov = 48;
          pos.set(-1.9, 2.3, 8.6);
          look.set(-2.1, 2.2, -0.4);
        } else {
          // Dois planos convergindo: Seu Antonio embaixo + Zeca descendo do alto
          const k2 = (k - 0.45) / 0.55;
          fov = 52;
          pos.set(-1.2, 2.2, 11.4);
          look.set(-0.6, lerp(2.4, 4.6, k2), -0.4);
        }
      } else {
        // Shot 14: Climax 5 metros do chao - colchao inflavel inteiro em 38%..62% + Zeca sorrindo (66..78% 100% livre!)
        const k = clamp((t - V.v12_mochila_colchao) / Math.max(0.1, 76.6 - V.v12_mochila_colchao), 0, 1);
        fov = lerp(50, 45, easeOutCubic(k));
        pos.set(lerp(2.2, 1.35, k), lerp(4.3, 3.9, k), lerp(11.6, 10.0, easeOutCubic(k)));
        look.set(0.75, 3.4, 0.0);
        radialBlur = k > 0.42 && k < 0.62 ? 0.022 : 0.0;
      }

      // Ancoragem limpa do card do Douglas Miguel inteiro no terco superior (8%..24% altura, 8%..92% largura)
      const showCard = t < V.v02_ele_pulou - 0.25;
      commentCard.visible = showCard;
      if (showCard) {
        const fwd = new T.Vector3().subVectors(look, pos).normalize();
        const right = new T.Vector3().crossVectors(fwd, new T.Vector3(0, 1, 0)).normalize();
        const up = new T.Vector3().crossVectors(right, fwd).normalize();
        const dist = 3.8;
        commentCard.position
          .copy(pos)
          .addScaledVector(fwd, dist)
          .addScaledVector(up, 1.06);
        commentCard.lookAt(pos);
      }

      return { fov, pos, look, blurAmt, blurDir, radialBlur, dof, focusDist };
    },
  };
}

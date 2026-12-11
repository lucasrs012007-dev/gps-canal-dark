/**
 * scene3d_ep04.js - Coreografia 3D refinada (v2) da demo de 12s de ep04_efeito_espinho
 * no estilo 99% Ricks Clips (Three.js + personagens 2D-em-3D).
 *
 * Refinamentos de composicao 9:16 aplicados apos auditoria visual da v1:
 * - Cabines 1B e 3A/3B com frustum calibrado (fov 47..48) enquadrando 100% do motorista
 *   sem recorte lateral (52%..62% da altura da tela), volante 3D inteiro, painel digital
 *   iluminado, espinho de aco conico + brilho estelar, teto creme, coluna A e apoio de braco.
 * - Carros 3D estilizados com vidros reflexivos destacados (para-brisa, traseiro e laterais),
 *   retrovisores, farois e lanternas LED; orientados de frente/diagonal no plano aereo 1A.
 * - Cidade diurna completa com horizonte fechado por predios coloridos, arvores estilizadas,
 *   faixa de pedestre, 3 placas PARE 100% inteiras dentro da margem esquerda na Cena 2B e
 *   batidas 3D com nuvens suaves de fumaca (SphereGeometry) e detritos animados.
 *
 * 100% deterministico (estado puro de f / 30).
 */

import * as THREE from 'three';
import { RicksCharacter2D } from './characters_ep04.js';
import {
  createAwningTexture,
  createBarricadeTexture,
  createBuildingFacadeTexture,
  createCityAsphaltTextures,
  createDashboardScreenTexture,
  createDaylightSkyTexture,
  createGlintTexture,
  createPareSignTexture,
  createSidewalkTextures,
  createWarningSubSignTexture,
  mulberry32,
} from './textures_ep04.js';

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

function easeInOutCubic(k) {
  const u = clamp(k, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function easeOutBack(k) {
  const u = clamp(k, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

/**
 * Carro 3D estilizado (ExtrudeGeometry com bevel, arcos de roda cavados e vidros reflexivos destacados).
 * Frente do carro aponta em +Z.
 */
function buildStylizedCar(bodyColor = 0xa81e35, options = {}) {
  const car = new THREE.Group();
  const roofColor = options.roofColor !== undefined ? options.roofColor : bodyColor;
  const isTaxi = Boolean(options.taxi);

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

  // Carroceria inferior esculpida com arcos de roda cavados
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

  // Cabine superior arredondada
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

  // Para-brisa dianteiro destacado (inclinado sobre a cabine!)
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.54, 0.05), glassMat);
  windshield.position.set(0, 1.22, 0.77);
  windshield.rotation.x = -0.58;
  car.add(windshield);

  // Vidro traseiro destacado
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.52, 0.05), glassMat);
  rearGlass.position.set(0, 1.21, -1.04);
  rearGlass.rotation.x = 0.72;
  car.add(rearGlass);

  // Janelas laterais destacadas nos dois lados
  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(-1.04, 0.98);
  sideWinShape.lineTo(-0.74, 1.39);
  sideWinShape.lineTo(0.34, 1.39);
  sideWinShape.lineTo(0.72, 0.98);
  sideWinShape.closePath();
  const sideWinGeo = new THREE.ExtrudeGeometry(sideWinShape, { depth: 1.45, bevelEnabled: false });
  sideWinGeo.translate(0, 0, -0.725);
  sideWinGeo.rotateY(-Math.PI * 0.5);
  const sideWin = new THREE.Mesh(sideWinGeo, glassMat);
  car.add(sideWin);

  // Retrovisores laterais
  for (const sx of [-0.88, 0.88]) {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.14), bodyMat);
    mir.position.set(sx, 1.02, 0.62);
    car.add(mir);
  }

  // Grade dianteira + farois + placa + lanterna traseira LED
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

  // Para-choques dianteiro e traseiro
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

  // 4 Rodas detalhadas com pneu + calota metalica
  const wheels = [];
  const wheelCoords = [
    [-0.84, 0.36, 1.26],
    [0.84, 0.36, 1.26],
    [-0.84, 0.36, -1.26],
    [0.84, 0.36, -1.26],
  ];
  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.25, 16);
  tireGeo.rotateZ(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.27, 12);
  rimGeo.rotateZ(Math.PI * 0.5);
  for (const [wx, wy, wz] of wheelCoords) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    wg.add(rim);
    car.add(wg);
    wheels.push(wg);
  }

  // Mini silhueta do motorista assustado atras do para-brisa para o plano aereo 1A!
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

  car.userData.wheels = wheels;
  return car;
}

/** Predio urbano estilizado colorido com cornija branca e janelas reflexivas. */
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

/** Arvore urbana diurna estilizada para quebrar linhas retas nas calcadas. */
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

/** Cone de transito laranja com faixas brancas refletivas. */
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

/** Poste com 3 placas octogonais brasileiras PARE empilhadas + placa amarela POR FAVOR. */
function buildStackedPareSigns(pareTex, subTex) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x7c8694, roughness: 0.35, metalness: 0.65 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.45, metalness: 0.55 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: pareTex,
    transparent: true,
    alphaTest: 0.45,
    roughness: 0.42,
    metalness: 0.08,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 4.15, 10), poleMat);
  pole.position.set(0, 2.08, -0.05);
  pole.castShadow = true;
  g.add(pole);

  const heights = [2.15, 2.86, 3.56];
  const tilts = [0.02, -0.04, 0.05];
  for (let i = 0; i < heights.length; i++) {
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.024),
      [backMat, backMat, backMat, backMat, faceMat, backMat]
    );
    plate.position.set(0, heights[i], 0.0);
    plate.rotation.z = tilts[i];
    plate.castShadow = true;
    g.add(plate);
  }

  const subFaceMat = new THREE.MeshStandardMaterial({ map: subTex, roughness: 0.48 });
  const subPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.31, 0.024),
    [backMat, backMat, backMat, backMat, subFaceMat, backMat]
  );
  subPlate.position.set(0, 1.56, 0.0);
  subPlate.castShadow = true;
  g.add(subPlate);

  return g;
}

/** Efeito deterministico de colisao cartoon (detritos vibrantes + nuvens de fumaca lisas compactas). */
function buildCrashFX(seed = 1, smokeScale = 1.0) {
  const rand = mulberry32(40499 + seed * 17);
  const g = new THREE.Group();

  const debrisMatA = new THREE.MeshStandardMaterial({ color: 0xf7cf2c, emissive: 0xe6a814, emissiveIntensity: 0.42, roughness: 0.35 });
  const debrisMatB = new THREE.MeshStandardMaterial({ color: 0xe6482e, emissive: 0xb02818, emissiveIntensity: 0.32, roughness: 0.4 });
  const debrisMatC = new THREE.MeshStandardMaterial({ color: 0x303640, roughness: 0.55, metalness: 0.45 });

  const shards = [];
  for (let i = 0; i < 14; i++) {
    const mat = i % 3 === 0 ? debrisMatC : i % 3 === 1 ? debrisMatB : debrisMatA;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.14 + rand() * 0.14, 0.09 + rand() * 0.10, 0.12 + rand() * 0.12),
      mat
    );
    m.userData = {
      vx: (rand() - 0.5) * 4.4,
      vy: 1.9 + rand() * 3.0,
      vz: (rand() - 0.5) * 3.0,
      rx: (rand() - 0.5) * 12,
      ry: (rand() - 0.5) * 12,
    };
    g.add(m);
    shards.push(m);
  }

  const puffs = [];
  for (let i = 0; i < 8; i++) {
    const pMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xf8f9fb : 0xe4e8ee,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      roughness: 0.96,
    });
    const p = new THREE.Mesh(new THREE.SphereGeometry((0.22 + (i % 3) * 0.08) * smokeScale, 14, 12), pMat);
    p.userData = {
      ox: (rand() - 0.5) * 0.85 * smokeScale,
      oz: (rand() - 0.5) * 0.65 * smokeScale,
      delay: i * 0.07,
      speed: (0.95 + rand() * 0.65) * smokeScale,
    };
    g.add(p);
    puffs.push(p);
  }

  g.userData = { shards, puffs };
  return g;
}

function updateCrashFX(fxGroup, dt) {
  if (dt < 0) {
    fxGroup.visible = false;
    return;
  }
  fxGroup.visible = true;
  const { shards, puffs } = fxGroup.userData;
  for (let i = 0; i < shards.length; i++) {
    const s = shards[i];
    const u = s.userData;
    const x = u.vx * dt;
    const y = Math.max(0.08, u.vy * dt - 4.9 * dt * dt);
    const z = u.vz * dt;
    s.position.set(x, y, z);
    s.rotation.set(u.rx * dt, u.ry * dt, u.rx * dt * 0.5);
    const sc = clamp(1.15 - dt * 0.45, 0.01, 1.15);
    s.scale.setScalar(sc);
  }
  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const u = p.userData;
    const lp = dt - u.delay;
    if (lp < 0) {
      p.visible = false;
      continue;
    }
    p.visible = true;
    const grow = easeOutCubic(clamp(lp / 0.50, 0, 1));
    const fade = clamp(0.62 - lp * 0.30, 0.0, 0.62);
    p.position.set(u.ox * (0.4 + grow), 0.35 + lp * u.speed, u.oz * (0.4 + grow));
    p.scale.setScalar(0.45 + grow * 0.95);
    p.material.opacity = fade;
  }
}

/**
 * Interior detalhado de carro 3D calibrado para o frustum estreito 9:16!
 * Todos os elementos heroi (painel digital, volante 3D, espinho de aco, teto creme,
 * coluna A e apoio de braco costurado) ficam 100% visiveis dentro da tela vertical.
 * sideSign = -1 -> volante a esquerda (Cena 1B); sideSign = +1 -> volante a direita (Cena 3A/3B).
 */
function buildCarCabin(sideSign = -1, options = {}) {
  const g = new THREE.Group();
  const hasSpike = Boolean(options.hasSpike);
  const dashTex = options.dashTex;
  const glintTex = options.glintTex;

  const dashMat = new THREE.MeshStandardMaterial({ color: 0x252a33, roughness: 0.68, metalness: 0.18 });
  const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.62, metalness: 0.24 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2d323c, roughness: 0.84, metalness: 0.06 });
  const headlinerMat = new THREE.MeshStandardMaterial({ color: 0xd0c0aa, roughness: 0.86, metalness: 0.02 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf6, roughness: 0.20, metalness: 0.82 });
  const spikeSteelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x6b88a8,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.68,
  });

  // 0. Assoalho interno + painel inferior da porta traseira (fecha 100% contra vazamento de ceu!)
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 2.4), trimDarkMat);
  floorPan.position.set(0, -0.94, 0.0);
  g.add(floorPan);

  const lowerBackDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.62, 0.14), dashMat);
  lowerBackDoor.position.set(0, -0.58, -0.62);
  g.add(lowerBackDoor);

  const windowBelt = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.075, 0.18), trimDarkMat);
  windowBelt.position.set(0, -0.25, -0.60);
  g.add(windowBelt);

  // 1. Painel frontal curvo em carvao visivel na lateral da tela 9:16
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 1.35), dashMat);
  dash.position.set(sideSign * 0.78, -0.36, 0.15);
  dash.rotation.y = sideSign * -0.22;
  g.add(dash);

  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.66), trimDarkMat);
  dashHood.position.set(sideSign * 0.62, 0.08, 0.12);
  dashHood.rotation.z = sideSign * 0.12;
  g.add(dashHood);

  // 2. Painel digital iluminado (velocimetro + GPS 100% legivel ao lado do volante!)
  const screenMat = new THREE.MeshBasicMaterial({ map: dashTex });
  const screenBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.03), trimDarkMat);
  screenBack.position.set(sideSign * 0.46, 0.19, 0.14);
  screenBack.rotation.y = sideSign * -0.44;
  g.add(screenBack);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.18), screenMat);
  screen.position.set(sideSign * 0.445, 0.19, 0.16);
  screen.rotation.y = sideSign * -0.44;
  g.add(screen);

  // 3. Volante 3D completo em angulo 3/4 bem enquadrado dentro da tela vertical!
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(sideSign * 0.36, -0.15, 0.34);
  wheelGroup.lookAt(-sideSign * 0.12, -0.14, 0.16);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 14, 32), trimDarkMat);
  wheelGroup.add(rim);
  const rimAccent = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.011, 8, 28), chromeMat);
  wheelGroup.add(rimAccent);

  const spokeAngles = [Math.PI * 0.08, Math.PI * 0.92, -Math.PI * 0.5];
  for (let i = 0; i < spokeAngles.length; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.048, 0.026), i === 2 ? chromeMat : dashMat);
    const ang = spokeAngles[i];
    sp.position.set(Math.cos(ang) * 0.115, Math.sin(ang) * 0.115, 0);
    sp.rotation.z = ang;
    wheelGroup.add(sp);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.075, 18), dashMat);
  hub.rotation.x = Math.PI * 0.5;
  wheelGroup.add(hub);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.44, 12), trimDarkMat);
  col.rotation.x = Math.PI * 0.5;
  col.position.z = -0.22;
  wheelGroup.add(col);

  // 4. ESPINHO DE ACO CONICO BRILHANTE (LatheGeometry + brilho estelar na ponta!)
  let glintSprite = null;
  if (hasSpike) {
    const spikePts = [
      new THREE.Vector2(0.001, 0.00),
      new THREE.Vector2(0.076, 0.00),
      new THREE.Vector2(0.076, 0.028),
      new THREE.Vector2(0.052, 0.046),
      new THREE.Vector2(0.028, 0.18),
      new THREE.Vector2(0.011, 0.32),
      new THREE.Vector2(0.002, 0.41),
      new THREE.Vector2(0.000, 0.43),
    ];
    const spikeGeo = new THREE.LatheGeometry(spikePts, 24);
    spikeGeo.rotateX(Math.PI * 0.5);
    const spikeMesh = new THREE.Mesh(spikeGeo, spikeSteelMat);
    spikeMesh.position.z = 0.02;
    wheelGroup.add(spikeMesh);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.012, 10, 20), chromeMat);
    collar.position.z = 0.04;
    wheelGroup.add(collar);

    if (glintTex) {
      glintSprite = new THREE.Mesh(
        new THREE.PlaneGeometry(0.25, 0.25),
        new THREE.MeshBasicMaterial({
          map: glintTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
      );
      glintSprite.position.set(0, 0, 0.41);
      wheelGroup.add(glintSprite);
    }
  }
  g.add(wheelGroup);

  // 5. Banco do motorista com encosto e apoio de cabeca
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.86, 0.16), seatMat);
  seatBack.position.set(-sideSign * 0.24, -0.20, -0.22);
  seatBack.rotation.z = -sideSign * 0.06;
  g.add(seatBack);

  const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.23, 0.14), seatMat);
  headRest.position.set(-sideSign * 0.27, 0.34, -0.28);
  g.add(headRest);

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.64), seatMat);
  seatBase.position.set(-sideSign * 0.16, -0.60, 0.06);
  g.add(seatBase);

  // 6. Teto creme continuo e limpo + borracha preta da janela + coluna A na borda!
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 1.9), headlinerMat);
  roof.position.set(0, 1.06, -0.05);
  roof.rotation.x = 0.14;
  g.add(roof);

  const windowGasket = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.055, 0.12), trimDarkMat);
  windowGasket.position.set(0, 0.86, -0.58);
  g.add(windowGasket);

  const pillarA = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.32, 0.14), headlinerMat);
  pillarA.position.set(sideSign * 0.66, 0.56, 0.24);
  pillarA.rotation.z = sideSign * 0.34;
  g.add(pillarA);

  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.05), trimDarkMat);
  mirror.position.set(sideSign * 0.16, 0.86, 0.44);
  g.add(mirror);

  // 7. Apoio de braco da porta com costura diagonal no primeiro plano inferior
  const doorSill = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.44, 0.24), trimDarkMat);
  doorSill.position.set(-sideSign * 0.05, -0.82, 0.92);
  doorSill.rotation.z = -sideSign * 0.22;
  g.add(doorSill);

  const stitchLine = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.016, 0.255), chromeMat);
  stitchLine.position.set(-sideSign * 0.05, -0.62, 0.92);
  stitchLine.rotation.z = -sideSign * 0.22;
  g.add(stitchLine);

  g.userData = { wheelGroup, glintSprite };
  return g;
}

/**
 * Ponto de entrada oficial consumido por fabrica_v2/engine/engine_3d.js.
 */
export async function buildScene({ THREE: T, scene }) {
  const skyTex = createDaylightSkyTexture();
  const sky = new T.Mesh(
    new T.SphereGeometry(175, 32, 20),
    new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, depthWrite: false })
  );
  scene.add(sky);

  // Iluminacao diurna natural com sombras nitidas e 1024x1024 (rapido no SwiftShader)
  scene.fog = new T.Fog(0xd2e8fb, 52, 165);
  const hemi = new T.HemisphereLight(0xe4f3ff, 0xcac0ac, 1.02);
  scene.add(hemi);

  const sun = new T.DirectionalLight(0xfff8e6, 1.80);
  sun.position.set(16, 26, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 92;
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const skyFill = new T.DirectionalLight(0xb2d8ff, 0.48);
  skyFill.position.set(-14, 12, -10);
  scene.add(skyFill);

  // Texturas compartilhadas
  const asphaltTex = createCityAsphaltTextures(1, 16);
  const sidewalkTex = createSidewalkTextures(2, 22);
  const tealTex = createBuildingFacadeTexture('teal', 5, 3, 1);
  const terraTex = createBuildingFacadeTexture('terracotta', 5, 4, 2);
  const creamTex = createBuildingFacadeTexture('cream', 4, 3, 3);
  const skyScrapeTexA = createBuildingFacadeTexture('skyscraper', 6, 8, 4);
  const skyScrapeTexB = createBuildingFacadeTexture('skyscraper', 5, 7, 5);
  const pareTex = createPareSignTexture();
  const subSignTex = createWarningSubSignTexture('POR FAVOR', 'FREIE AQUI');
  const barTex = createBarricadeTexture();
  const awningGreenTex = createAwningTexture('#198766', '#F6F4EE');
  const awningRedTex = createAwningTexture('#D13038', '#F6F4EE');
  const dash1Tex = createDashboardScreenTexture('78', '#3CE5FF', 'ALERTA');
  const dash3Tex = createDashboardScreenTexture('118', '#52F29B', 'CINTO OK');
  const glintTex = createGlintTexture();

  // =========================================================================
  // SET 1: AVENIDA ENSOLARADA COLORIDA + CALCADA + PLACAS PARE (Planos 1A, 2A, 2B)
  // =========================================================================
  const cityGroup = new T.Group();
  scene.add(cityGroup);

  const roadMat = new T.MeshStandardMaterial({
    map: asphaltTex.map,
    bumpMap: asphaltTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.84,
    metalness: 0.04,
  });
  const walkMat = new T.MeshStandardMaterial({
    map: sidewalkTex.map,
    bumpMap: sidewalkTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.88,
  });
  const whitePaintMat = new T.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.72 });
  const yellowPaintMat = new T.MeshStandardMaterial({ color: 0xf6c92a, roughness: 0.65 });
  const curbMat = new T.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.82 });

  const mainRoad = new T.Mesh(new T.PlaneGeometry(16.0, 150.0), roadMat);
  mainRoad.rotation.x = -Math.PI * 0.5;
  mainRoad.receiveShadow = true;
  cityGroup.add(mainRoad);

  const crossRoad = new T.Mesh(new T.PlaneGeometry(58.0, 12.0), roadMat);
  crossRoad.rotation.x = -Math.PI * 0.5;
  crossRoad.position.set(0, 0.005, -7.5);
  crossRoad.receiveShadow = true;
  cityGroup.add(crossRoad);

  for (const sx of [-11.5, 11.5]) {
    const sw = new T.Mesh(new T.BoxGeometry(7.0, 0.18, 150.0), walkMat);
    sw.position.set(sx, 0.09, 0);
    sw.receiveShadow = true;
    cityGroup.add(sw);
  }

  // Mureta de concreto + faixa amarela (enquadramento aereo 1A no canto inferior direito)
  const barrier = new T.Mesh(new T.BoxGeometry(0.58, 0.88, 52.0), curbMat);
  barrier.position.set(7.9, 0.44, 6.0);
  barrier.castShadow = true;
  barrier.receiveShadow = true;
  cityGroup.add(barrier);
  const barrierStripe = new T.Mesh(new T.BoxGeometry(0.20, 0.04, 52.0), yellowPaintMat);
  barrierStripe.position.set(7.10, 0.02, 6.0);
  cityGroup.add(barrierStripe);

  for (let z = -60; z <= 42; z += 4.2) {
    if (z > -14.5 && z < -0.5) continue;
    for (const lx of [-4.0, 4.0]) {
      const dash = new T.Mesh(new T.PlaneGeometry(0.20, 2.2), whitePaintMat);
      dash.rotation.x = -Math.PI * 0.5;
      dash.position.set(lx, 0.014, z);
      cityGroup.add(dash);
    }
  }
  for (const cxLine of [-0.18, 0.18]) {
    const cLine = new T.Mesh(new T.PlaneGeometry(0.14, 140.0), yellowPaintMat);
    cLine.rotation.x = -Math.PI * 0.5;
    cLine.position.set(cxLine, 0.013, 0);
    cityGroup.add(cLine);
  }
  for (const cz of [-1.8, -13.2]) {
    for (let x = -6.8; x <= 6.8; x += 1.25) {
      const bar = new T.Mesh(new T.PlaneGeometry(0.68, 2.7), whitePaintMat);
      bar.rotation.x = -Math.PI * 0.5;
      bar.position.set(x, 0.018, cz);
      cityGroup.add(bar);
    }
  }

  // Predios coloridos ao longo da avenida (turquesa, terracota, creme)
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
    bld.position.set(b.x, 0, b.z);
    cityGroup.add(bld);
    if (b.awning) {
      const aw = new T.Mesh(
        new T.BoxGeometry(1.4, 0.32, b.d * 0.68),
        new T.MeshStandardMaterial({ map: b.awning, roughness: 0.65 })
      );
      aw.position.set(b.x + (b.x < 0 ? b.w * 0.5 + 0.58 : -b.w * 0.5 - 0.58), 3.1, b.z);
      aw.rotation.z = b.x < 0 ? -0.26 : 0.26;
      cityGroup.add(aw);
    }
  }

  // Arvores verdes estilizadas ao longo das calcadas
  const treeCoords = [[-9.6, -15.5], [-9.6, -27.5], [9.6, -15.5], [9.6, -26.5], [9.6, 2.5]];
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz] = treeCoords[i];
    const tr = buildStreetTree(i + 1);
    tr.position.set(tx, 0.18, tz);
    cityGroup.add(tr);
  }

  // Horizonte urbano fechado com predios medios + arranha-ceus claros (zero vazio no fim da rua!)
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
    sk.position.set(s.x, 0, s.z);
    cityGroup.add(sk);
  }

  // Grupo exclusivo de props da Cena 2 (oculto na Cena 1A!)
  const scene2Props = new T.Group();
  cityGroup.add(scene2Props);

  const stackedPare = buildStackedPareSigns(pareTex, subSignTex);
  stackedPare.position.set(-9.95, 0.18, 0.40);
  stackedPare.rotation.y = 0.24;
  scene2Props.add(stackedPare);

  const conePositions = [[-8.05, 0.18, 3.0], [-8.05, 0.18, 0.75], [-8.05, 0.18, -1.55]];
  for (const [cx, cy, cz] of conePositions) {
    const cone = buildTrafficCone();
    cone.position.set(cx, cy, cz);
    scene2Props.add(cone);
  }

  const barMat = new T.MeshStandardMaterial({ map: barTex, roughness: 0.5 });
  const barBack = new T.MeshStandardMaterial({ color: 0xd0d4dc, roughness: 0.6 });
  const barricade = new T.Mesh(
    new T.BoxGeometry(2.3, 1.15, 0.12),
    [barBack, barBack, barBack, barBack, barMat, barBack]
  );
  barricade.position.set(-5.8, 0.78, -6.2);
  barricade.rotation.y = 0.15;
  barricade.castShadow = true;
  scene2Props.add(barricade);

  // Carros 3D estilizados na avenida
  const carRedHero = buildStylizedCar(0xa81e35, { roofColor: 0x8f172b, miniDriver: true });
  const carTealHero = buildStylizedCar(0x169e8e, { roofColor: 0x128679 });
  const carTaxi = buildStylizedCar(0xf4ca24, { roofColor: 0xf4ca24, taxi: true });
  const carEmerald = buildStylizedCar(0x218050, { roofColor: 0x1c6c43 });
  const carBlue = buildStylizedCar(0x2d64b5, { roofColor: 0x245399 });
  cityGroup.add(carRedHero, carTealHero, carTaxi, carEmerald, carBlue);

  const crashFxCity = buildCrashFX(1, 0.85);
  cityGroup.add(crashFxCity);

  const trafficChief = new RicksCharacter2D('traffic_chief', 2.42, { seated: false });
  trafficChief.mesh.position.set(-8.88, 0.18, 1.45);
  cityGroup.add(trafficChief.mesh);

  // =========================================================================
  // SET 2: INTERIOR DETALHADO DO CARRO + CIDADE ENSOLARADA PASSANDO (1B, 3A, 3B)
  // =========================================================================
  const interiorWorld = new T.Group();
  interiorWorld.position.set(120, 0, 0);
  scene.add(interiorWorld);

  // Cabine 1B (volante + espinho de aco a esquerda, motorista suando 100% dentro do quadro!)
  const cabin1 = buildCarCabin(-1, { hasSpike: true, dashTex: dash1Tex, glintTex });
  interiorWorld.add(cabin1);
  const driverNervous = new RicksCharacter2D('driver_nervous', 1.38, { seated: true });
  driverNervous.mesh.position.set(0.20, 0.08, -0.04);
  cabin1.add(driverNervous.mesh);

  // Cabine 3A/3B (angulo invertido: motorista convencido a esquerda 100% dentro, volante a direita)
  const cabin3 = buildCarCabin(1, { hasSpike: false, dashTex: dash3Tex, glintTex: null });
  interiorWorld.add(cabin3);
  const driverSmug = new RicksCharacter2D('driver_smug', 1.38, { seated: true });
  driverSmug.mesh.position.set(-0.15, 0.08, -0.04);
  cabin3.add(driverSmug.mesh);

  // Cidade ensolarada vista pela janela (afastada em z = -12 para escala arquitetonica real!)
  const outsideCity = new T.Group();
  outsideCity.position.set(0, -1.5, -12.0);
  interiorWorld.add(outsideCity);

  const outRoad = new T.Mesh(new T.PlaneGeometry(110, 18), roadMat);
  outRoad.rotation.x = -Math.PI * 0.5;
  outsideCity.add(outRoad);

  const outWalk = new T.Mesh(new T.BoxGeometry(110, 0.22, 6.0), walkMat);
  outWalk.position.set(0, 0.11, -8.5);
  outsideCity.add(outWalk);

  const scrollBuildings = new T.Group();
  outsideCity.add(scrollBuildings);
  const outSpecs = [
    { x: -34, w: 9.5, h: 11, d: 6, tex: terraTex },
    { x: -23, w: 9.0, h: 17, d: 6, tex: skyScrapeTexA },
    { x: -12, w: 9.5, h: 9.5, d: 6, tex: tealTex },
    { x: -1, w: 9.5, h: 10.5, d: 6, tex: terraTex },
    { x: 10, w: 9.0, h: 18, d: 6, tex: skyScrapeTexB },
    { x: 21, w: 9.5, h: 9.8, d: 6, tex: creamTex },
    { x: 32, w: 9.5, h: 11.0, d: 6, tex: tealTex },
  ];
  for (const ob of outSpecs) {
    const b = buildColorBuilding(ob.w, ob.h, ob.d, ob.tex);
    b.position.set(ob.x, 0, -11.5);
    scrollBuildings.add(b);
  }
  for (const [sx, sh, sz] of [[-16, 26, -24], [1, 32, -26], [19, 24, -24]]) {
    const sk = buildColorBuilding(8.5, sh, 8.5, skyScrapeTexA, 0xf0f5fa, 0xcad6e4);
    sk.position.set(sx, 0, sz);
    outsideCity.add(sk);
  }

  // Dois carros estilizados batendo no fundo pela janela ensolarada durante a Cena 3B!
  const bgCrashGroup = new T.Group();
  bgCrashGroup.position.set(0.65, 0.92, 2.5);
  bgCrashGroup.scale.setScalar(0.74);
  outsideCity.add(bgCrashGroup);
  const bgCarTeal = buildStylizedCar(0x169e8e, { roofColor: 0x128679 });
  const bgCarTaxi = buildStylizedCar(0xf4ca24, { roofColor: 0xf4ca24, taxi: true });
  bgCrashGroup.add(bgCarTeal, bgCarTaxi);
  const crashFxBg = buildCrashFX(2, 0.76);
  bgCrashGroup.add(crashFxBg);

  // =========================================================================
  // CONTROLE POR QUADRO (100% DETERMINISTICO, 6 PLANOS NA DEMO DE 12s)
  // =========================================================================
  return {
    actors: [trafficChief],

    update(f, t) {
      const inCity = t < 1.80 || (t >= 4.00 && t < 8.00);
      const inCabin1 = t >= 1.80 && t < 4.00;
      const inCabin3 = t >= 8.00;

      cityGroup.visible = inCity;
      interiorWorld.visible = !inCity;
      cabin1.visible = inCabin1;
      cabin3.visible = inCabin3;
      scene2Props.visible = t >= 5.80 && t < 8.00;

      if (t < 1.80) {
        // PLANO 1A (0.00..1.80s): Carros estilizados cortando rapido EM DIRECAO a camera (frente/para-brisa visiveis!)
        const k = clamp(t / 1.80, 0, 1);
        carRedHero.visible = true;
        carRedHero.position.set(lerp(1.4, 2.2, easeInOutCubic(k)), 0, lerp(-5.5, 4.2, k));
        carRedHero.rotation.set(0, lerp(0.10, -0.04, k), 0);

        carTealHero.visible = true;
        carTealHero.position.set(lerp(-2.5, -1.8, easeInOutCubic(k)), 0, lerp(-11.0, -1.0, k));
        carTealHero.rotation.set(0, 0.08, 0);

        carTaxi.visible = true;
        carTaxi.position.set(-4.8, 0, lerp(-22.0, -10.0, k));
        carTaxi.rotation.set(0, 0.0, 0);

        carEmerald.visible = false;
        carBlue.visible = true;
        carBlue.position.set(3.4, 0, lerp(-26.0, -14.0, k));
        carBlue.rotation.set(0, 0.0, 0);

        crashFxCity.visible = false;
        trafficChief.mesh.visible = false;
      } else if (inCabin1) {
        // PLANO 1B (1.80..4.00s): Close interno no espinho de aco + motorista suando
        const lt = t - 1.80;
        const expr = lt < 0.85 ? 'anxious_stare' : lt < 1.55 ? 'gulp_terror' : 'frozen_grip';
        driverNervous.draw({ t, localT: lt, expr });

        scrollBuildings.position.x = -((lt * 5.8) % 22.0) + 6.0;
        cabin1.userData.wheelGroup.rotation.z = Math.sin(t * 7.5) * 0.06;
        if (cabin1.userData.glintSprite) {
          const pulse = 0.82 + 0.34 * Math.sin(t * 11.0);
          cabin1.userData.glintSprite.scale.setScalar(pulse);
          cabin1.userData.glintSprite.rotation.z = t * 1.4;
        }
        bgCrashGroup.visible = false;
      } else if (t >= 4.00 && t < 5.80) {
        // PLANO 2A (4.00..5.80s): Cidade colorida ensolarada com os piores motoristas do Brasil
        const lt = t - 4.00;
        const k = clamp(lt / 1.80, 0, 1);

        carTaxi.visible = true;
        carTaxi.position.set(lerp(-3.5, 2.2, easeInOutCubic(k)), 0, lerp(1.5, -8.5, k));
        carTaxi.rotation.set(0, Math.PI - 0.45 * Math.sin(k * Math.PI), 0);

        carBlue.visible = true;
        carBlue.position.set(lerp(4.2, -1.6, k), 0, lerp(-6.5, -7.8, k));
        carBlue.rotation.set(0, -Math.PI * 0.46, 0);

        carRedHero.visible = true;
        carRedHero.position.set(2.8, 0, lerp(10.5, 1.8, k));
        carRedHero.rotation.set(0, Math.PI, 0);

        carTealHero.visible = true;
        carTealHero.position.set(lerp(-5.4, -2.4, k), 0, lerp(-14.5, -19.5, k));
        carTealHero.rotation.set(0, Math.PI + 0.25, 0);

        carEmerald.visible = true;
        carEmerald.position.set(lerp(1.4, -3.5, k), 0, lerp(-18.0, -10.2, k));
        carEmerald.rotation.set(0, 0.35, 0);

        crashFxCity.visible = false;
        trafficChief.mesh.visible = true;
        trafficChief.draw({ t, localT: 0.0, expr: 'exasperated_talk' });
      } else if (t >= 5.80 && t < 8.00) {
        // PLANO 2B (5.80..8.00s): Chefe de transito na calcada + 3 placas PARE + 2 carros batendo atras!
        const lt = t - 5.80;
        const expr = lt < 0.85 ? 'exasperated_talk' : lt < 1.55 ? 'shock_crash' : 'defeated_sigh';
        trafficChief.mesh.visible = true;
        trafficChief.draw({ t, localT: lt, expr });

        const crashT = 0.85;
        carRedHero.visible = false;
        carBlue.visible = false;
        carTealHero.visible = false;
        carTaxi.visible = true;
        carEmerald.visible = true;

        if (lt < crashT) {
          const p = clamp(lt / crashT, 0, 1);
          carTaxi.position.set(lerp(-4.2, -6.2, p), 0, lerp(-2.2, -4.4, p));
          carTaxi.rotation.set(0, -2.15, 0);
          carEmerald.position.set(lerp(-7.8, -7.2, p), 0, lerp(-10.2, -6.0, p));
          carEmerald.rotation.set(0, 0.28, 0);
          crashFxCity.visible = false;
        } else {
          const dt = lt - crashT;
          const recoil = easeOutBack(clamp(dt / 0.32, 0, 1));
          const bounce = Math.exp(-dt * 4.5) * Math.sin(dt * 18.0);
          carTaxi.position.set(-6.2 + recoil * 0.35, Math.abs(bounce) * 0.24, -4.4 + recoil * 0.22);
          carTaxi.rotation.set(bounce * 0.16, -2.15 - recoil * 0.30, bounce * 0.18);

          carEmerald.position.set(-7.2 - recoil * 0.18, Math.abs(bounce) * 0.28, -6.0 - recoil * 0.18);
          carEmerald.rotation.set(-bounce * 0.20, 0.28 + recoil * 0.38, -bounce * 0.14);

          crashFxCity.position.set(-6.75, 0.95, -5.20);
          updateCrashFX(crashFxCity, dt);
        }
      } else {
        // PLANOS 3A e 3B (8.00..12.00s): Motorista convencido colocando cinto + batida nitida pela janela!
        const lt = t - 8.00;
        const beltProgress = clamp((lt - 0.10) / 0.95, 0, 1);
        const expr = lt < 1.05 ? 'smug_cool' : lt < 2.10 ? 'smug_grin' : 'laugh_accel';
        driverSmug.draw({ t, localT: lt, expr, beltProgress });

        const accelDist = lt * 4.8 + Math.max(0, lt - 1.2) * Math.max(0, lt - 1.2) * 4.0;
        scrollBuildings.position.x = ((accelDist) % 22.0) - 10.0;
        cabin3.userData.wheelGroup.rotation.z = Math.sin(t * 9.0) * 0.05;

        bgCrashGroup.visible = lt >= 1.50;
        if (bgCrashGroup.visible) {
          const cdt = lt - 2.15;
          if (cdt < 0) {
            const appr = clamp((lt - 1.50) / 0.65, 0, 1);
            bgCarTeal.position.set(lerp(-3.4, -0.75, appr), 0, 0.2);
            bgCarTeal.rotation.set(0, Math.PI * 0.5, 0);
            bgCarTaxi.position.set(lerp(4.2, 1.15, appr), 0, -0.1);
            bgCarTaxi.rotation.set(0, -Math.PI * 0.46, 0);
            crashFxBg.visible = false;
          } else {
            const rec = easeOutBack(clamp(cdt / 0.30, 0, 1));
            const bnc = Math.exp(-cdt * 4.2) * Math.sin(cdt * 19.0);
            bgCarTeal.position.set(-0.75 - rec * 0.35, Math.abs(bnc) * 0.28, 0.2 + rec * 0.18);
            bgCarTeal.rotation.set(bnc * 0.18, Math.PI * 0.5 - rec * 0.42, bnc * 0.20);

            bgCarTaxi.position.set(1.15 + rec * 0.32, Math.abs(bnc) * 0.32, -0.1 - rec * 0.20);
            bgCarTaxi.rotation.set(-bnc * 0.20, -Math.PI * 0.46 + rec * 0.38, -bnc * 0.16);

            crashFxBg.position.set(0.20, 0.95, 0.05);
            updateCrashFX(crashFxBg, cdt);
          }
        }
      }

      const wheelSpin = t * 14.0;
      for (const car of [carRedHero, carTealHero, carTaxi, carEmerald, carBlue, bgCarTeal, bgCarTaxi]) {
        if (!car.visible) continue;
        const ws = car.userData.wheels || [];
        for (let i = 0; i < ws.length; i++) ws[i].rotation.x = wheelSpin;
      }
    },

    getCamera(f, t) {
      let fov = 46;
      const pos = new T.Vector3(0, 2, 6);
      const look = new T.Vector3(0, 1.5, 0);
      let dof = 0.0;
      let focusDist = 5.0;
      let blurAmt = 0.0;
      let blurDir = [1, 0];
      let radialBlur = 0.0;

      if (t < 1.80) {
        // PLANO 1A: Aereo inclinado 3/4 da avenida ensolarada com carros vindo em velocidade (Frame 0 poster!)
        const k = easeOutCubic(clamp(t / 1.80, 0, 1));
        fov = 48;
        pos.set(lerp(8.2, 6.8, k), lerp(7.2, 6.2, k), lerp(8.8, 12.2, k));
        look.set(lerp(-0.4, 0.2, k), 1.0, lerp(-4.5, -1.0, k));
      } else if (t < 4.00) {
        // PLANO 1B: Close interno do carro (motorista 100% inteiro + volante 3D + painel digital + espinho brilhando!)
        const lt = t - 1.80;
        const k = easeOutCubic(clamp(lt / 2.20, 0, 1));
        const vibY = Math.sin(t * 24.0) * 0.007;
        const vibX = Math.cos(t * 17.0) * 0.005;
        fov = lerp(49, 46, k);
        pos.set(120 + lerp(-0.10, -0.05, k) + vibX, 0.08 + vibY, lerp(2.74, 2.52, k));
        look.set(120 - 0.06, 0.04, 0.0);
      } else if (t < 5.80) {
        // PLANO 2A: Plano aberto elevado da cidade colorida (turquesa, terracota, arvores e horizonte cheio!)
        const lt = t - 4.00;
        const k = easeOutCubic(clamp(lt / 1.80, 0, 1));
        fov = 48;
        pos.set(lerp(-4.6, -1.8, k), lerp(10.6, 7.6, k), lerp(17.5, 11.2, k));
        look.set(lerp(0.0, -0.8, k), 2.0, lerp(-11.0, -15.0, k));
      } else if (t < 8.00) {
        // PLANO 2B: Plano medio claro na calcada (Chefe ~54% altura + 3 placas PARE inteiras + 2 carros batendo atras!)
        const lt = t - 5.80;
        const settle = easeOutCubic(clamp(lt / 0.25, 0, 1));
        const crashShake = lt >= 0.85 && lt < 1.15 ? Math.sin(lt * 55.0) * 0.055 * (1 - (lt - 0.85) / 0.30) : 0;
        fov = 44;
        pos.set(-9.18 + crashShake, 1.56, lerp(7.25, 6.95, settle));
        look.set(-8.62 + crashShake * 0.5, 1.50, -2.5);
      } else if (t < 10.10) {
        // PLANO 3A: Close interno (angulo invertido vs 1B) - motorista 100% inteiro colocando cinto + volante a direita!
        const lt = t - 8.00;
        const k = easeOutCubic(clamp(lt / 2.10, 0, 1));
        const vibY = Math.sin(t * 21.0) * 0.006;
        fov = lerp(49, 47, k);
        pos.set(120 + lerp(0.08, 0.05, k), 0.08 + vibY, lerp(2.74, 2.58, k));
        look.set(120 + 0.06, 0.05, 0.0);
      } else {
        // PLANO 3B: Punch-in dinamico acelerando rindo (motorista 100% inteiro + batida nitida pela janela!)
        const lt = t - 10.10;
        const k = easeOutCubic(clamp(lt / 1.90, 0, 1));
        const crashShake = lt >= 0.05 && lt < 0.42 ? Math.sin(lt * 60.0) * 0.025 * (1 - (lt - 0.05) / 0.37) : 0;
        fov = lerp(48.5, 46.0, k);
        pos.set(120 + lerp(0.02, -0.04, k) + crashShake, 0.12 + crashShake * 0.5, lerp(2.74, 2.54, k));
        look.set(120 + lerp(0.06, 0.09, k), 0.08, -0.30);
        radialBlur = lt > 0.04 && lt < 0.20 ? 0.014 : 0.0;
      }

      return { fov, pos, look, dof, focusDist, blurAmt, blurDir, radialBlur };
    },
  };
}

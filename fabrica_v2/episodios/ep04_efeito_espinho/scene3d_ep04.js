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
  createCarShadowTexture,
  createCityAsphaltTextures,
  createConsoleControlsTexture,
  createDashboardScreenTexture,
  createDaylightSkyTexture,
  createGlintTexture,
  createPareSignTexture,
  createSidewalkTextures,
  createSkidMarkTexture,
  createSteelSpikeTexture,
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

  // Sombra de contato bem marcada colada no asfalto sob o chassi (ancoragem 3D em Q1, Q3, Q4 e Q6)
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
  const consoleTex = options.consoleTex;
  const glintTex = options.glintTex;
  const spikeTex = options.spikeTex;

  // Paleta interna em grafite/cinza medio equilibrado (separacao clara entre volante, painel, coluna e banco)
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x556072, roughness: 0.58, metalness: 0.14 });
  const dashTopMat = new THREE.MeshStandardMaterial({ color: 0x707d92, roughness: 0.52, metalness: 0.12 });
  const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.46, metalness: 0.24 });
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0x79869b, roughness: 0.34, metalness: 0.44 });
  const columnMat = new THREE.MeshStandardMaterial({ color: 0x626d82, roughness: 0.48, metalness: 0.28 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x505a6b, roughness: 0.78, metalness: 0.05 });
  const seatTrimMat = new THREE.MeshStandardMaterial({ color: 0x6d798f, roughness: 0.70, metalness: 0.08 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x454f60, roughness: 0.60, metalness: 0.15 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x38404f, roughness: 0.82, metalness: 0.05 });
  const headlinerMat = new THREE.MeshStandardMaterial({ color: 0xc2b29a, roughness: 0.92, metalness: 0.0 });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f2,
    emissive: 0x2a3648,
    emissiveIntensity: 0.16,
    roughness: 0.20,
    metalness: 0.78,
  });
  const spikeFlangeMat = new THREE.MeshStandardMaterial({
    color: 0x4c586b,
    emissive: 0x161d28,
    emissiveIntensity: 0.15,
    roughness: 0.28,
    metalness: 0.72,
  });
  const spikeSteelMat = new THREE.MeshStandardMaterial({
    map: spikeTex || null,
    color: 0xffffff,
    emissive: 0x182230,
    emissiveIntensity: 0.16,
    roughness: 0.24,
    metalness: 0.54,
  });
  const spikeOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x141922,
    side: THREE.BackSide,
  });

  // 0. Assoalho + porta traseira inferior em cinza-grafite (zero bloco preto, zero vazamento de ceu)
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 2.4), floorMat);
  floorPan.position.set(0, -0.92, 0.0);
  g.add(floorPan);

  const lowerBackDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.62, 0.14), dashMat);
  lowerBackDoor.position.set(0, -0.56, -0.62);
  g.add(lowerBackDoor);

  const windowBelt = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.18), trimDarkMat);
  windowBelt.position.set(0, -0.23, -0.60);
  g.add(windowBelt);

  const windowBeltTrim = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.022, 0.195), chromeMat);
  windowBeltTrim.position.set(0, -0.19, -0.60);
  g.add(windowBeltTrim);

  // 1. Painel frontal recuado atras do volante (volante 3D, raios e coluna 100% visiveis!)
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.72), dashMat);
  dash.position.set(sideSign * 0.78, -0.34, -0.14);
  dash.rotation.y = sideSign * -0.16;
  g.add(dash);

  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.74), dashTopMat);
  dashTop.position.set(sideSign * 0.75, -0.02, -0.14);
  dashTop.rotation.y = sideSign * -0.16;
  dashTop.rotation.z = sideSign * 0.08;
  g.add(dashTop);

  const dashSilverStrip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.72), chromeMat);
  dashSilverStrip.position.set(sideSign * 0.50, -0.08, -0.14);
  dashSilverStrip.rotation.y = sideSign * -0.16;
  g.add(dashSilverStrip);

  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.44), trimDarkMat);
  dashHood.position.set(sideSign * 0.64, 0.06, -0.08);
  dashHood.rotation.z = sideSign * 0.10;
  g.add(dashHood);

  // 2. Painel digital iluminado (velocimetro + GPS) 100% dentro da margem da tela em Q2, Q5 e Q6
  const screenX = sideSign * (hasSpike ? 0.41 : 0.48);
  const screenMat = new THREE.MeshBasicMaterial({ map: dashTex });
  const screenBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.23, 0.032), chromeMat);
  screenBack.position.set(screenX, 0.23, -0.02);
  screenBack.rotation.y = sideSign * -0.32;
  g.add(screenBack);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.19), screenMat);
  screen.position.set(screenX - sideSign * 0.015, 0.23, 0.004);
  screen.rotation.y = sideSign * -0.32;
  g.add(screen);

  if (consoleTex) {
    const consoleMat = new THREE.MeshBasicMaterial({ map: consoleTex });
    const consolePanel = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.095), consoleMat);
    consolePanel.position.set(sideSign * 0.62, -0.22, 0.23);
    consolePanel.rotation.y = sideSign * -0.22;
    g.add(consolePanel);
  }

  // 3. Volante 3D completo em angulo 3/4 com aro escuro, raios cinza-prata e coluna visivel!
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(sideSign * (hasSpike ? 0.45 : 0.40), hasSpike ? -0.06 : -0.10, 0.34);
  wheelGroup.lookAt(-sideSign * (hasSpike ? 0.22 : 0.16), hasSpike ? -0.04 : -0.09, hasSpike ? -0.04 : 0.12);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.036, 16, 36), trimDarkMat);
  wheelGroup.add(rim);
  const rimAccent = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.012, 8, 32), spokeMat);
  wheelGroup.add(rimAccent);

  const spokeAngles = [Math.PI * 0.08, Math.PI * 0.92, -Math.PI * 0.5];
  for (let i = 0; i < spokeAngles.length; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.050, 0.028), i === 2 ? chromeMat : spokeMat);
    const ang = spokeAngles[i];
    sp.position.set(Math.cos(ang) * 0.12, Math.sin(ang) * 0.12, 0);
    sp.rotation.z = ang;
    wheelGroup.add(sp);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.118, 0.085, 20), trimDarkMat);
  hub.rotation.x = Math.PI * 0.5;
  wheelGroup.add(hub);

  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.012, 10, 24), chromeMat);
  hubRing.position.z = 0.042;
  wheelGroup.add(hubRing);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.52, 14), columnMat);
  col.rotation.x = Math.PI * 0.5;
  col.position.z = -0.25;
  wheelGroup.add(col);

  // 4. ESPINHO DE ACO METALICO DE ALTO CONTRASTE (longo 0.62m, base conica grossa, contorno sutil + brilho na ponta)
  let glintSprite = null;
  if (hasSpike) {
    // Base flange conica grossa aparafusada no miolo do volante
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.130, 0.054, 24), spikeFlangeMat);
    flange.rotation.x = Math.PI * 0.5;
    flange.position.z = 0.048;
    wheelGroup.add(flange);

    const flangeRim = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.010, 10, 24), trimDarkMat);
    flangeRim.position.z = 0.072;
    wheelGroup.add(flangeRim);

    // 6 parafusos sextavados metalicos ao redor da base
    for (let i = 0; i < 6; i++) {
      const ba = (i / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 6), chromeMat);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(Math.cos(ba) * 0.095, Math.sin(ba) * 0.095, 0.078);
      wheelGroup.add(bolt);
    }

    // Cone de aco usinado longo e grosso na base com sombreamento metalico de alto contraste
    const spikePts = [
      new THREE.Vector2(0.001, 0.00),
      new THREE.Vector2(0.098, 0.00),
      new THREE.Vector2(0.092, 0.060),
      new THREE.Vector2(0.072, 0.160),
      new THREE.Vector2(0.048, 0.300),
      new THREE.Vector2(0.026, 0.460),
      new THREE.Vector2(0.008, 0.570),
      new THREE.Vector2(0.000, 0.620),
    ];
    const spikeGeo = new THREE.LatheGeometry(spikePts, 32);
    spikeGeo.rotateX(Math.PI * 0.5);
    const spikeMesh = new THREE.Mesh(spikeGeo, spikeSteelMat);
    spikeMesh.position.z = 0.056;
    spikeMesh.rotation.z = -0.35;
    wheelGroup.add(spikeMesh);

    // Contorno metalico sutil em BackSide (garante leitura instantanea contra a camisa azul-clara e gravata!)
    const spikeOutline = new THREE.Mesh(spikeGeo, spikeOutlineMat);
    spikeOutline.position.z = 0.054;
    spikeOutline.scale.set(1.075, 1.075, 1.012);
    wheelGroup.add(spikeOutline);

    // Anel chanfrado de aco na base do cone
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.013, 10, 24), spikeFlangeMat);
    collar.position.z = 0.088;
    wheelGroup.add(collar);

    // Pequeno brilho estelar nitido na ponta do espinho (Sprite sempre de frente pra camera, sem estourar o cone!)
    if (glintTex) {
      glintSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glintTex,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        })
      );
      glintSprite.renderOrder = 10;
      glintSprite.scale.set(0.16, 0.16, 1);
      glintSprite.position.set(0, 0, 0.675);
      wheelGroup.add(glintSprite);
    }
  }
  g.add(wheelGroup);

  // 5. Banco do motorista em cinza grafite/medio com laterais mais claras
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.90, 0.16), seatMat);
  seatBack.position.set(-sideSign * 0.24, -0.14, -0.22);
  seatBack.rotation.z = -sideSign * 0.06;
  g.add(seatBack);

  for (const bx of [-0.30, 0.30]) {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.86, 0.19), seatTrimMat);
    bolster.position.set(-sideSign * 0.24 + bx, -0.14, -0.20);
    bolster.rotation.z = -sideSign * 0.06;
    g.add(bolster);
  }

  const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.14), seatTrimMat);
  headRest.position.set(-sideSign * 0.27, 0.40, -0.28);
  g.add(headRest);

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.66), seatMat);
  seatBase.position.set(-sideSign * 0.16, -0.56, 0.06);
  g.add(seatBase);

  // 6. Teto bege-creme fosco (nunca estourado) + borracha da janela + coluna A
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 1.9), headlinerMat);
  roof.position.set(0, 1.15, -0.05);
  roof.rotation.x = 0.12;
  g.add(roof);

  const windowGasket = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.055, 0.12), trimDarkMat);
  windowGasket.position.set(0, 0.94, -0.58);
  g.add(windowGasket);

  const pillarA = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.38, 0.14), headlinerMat);
  pillarA.position.set(sideSign * 0.68, 0.60, 0.24);
  pillarA.rotation.z = sideSign * 0.32;
  g.add(pillarA);

  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.05), trimDarkMat);
  mirror.position.set(sideSign * 0.16, 0.94, 0.44);
  g.add(mirror);

  // 7. Apoio de braco da porta em cinza-grafite medio com friso claro diagonal
  const doorSill = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.44, 0.24), doorMat);
  doorSill.position.set(-sideSign * 0.05, -0.80, 0.92);
  doorSill.rotation.z = -sideSign * 0.20;
  g.add(doorSill);

  const stitchLine = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.020, 0.255), chromeMat);
  stitchLine.position.set(-sideSign * 0.05, -0.59, 0.92);
  stitchLine.rotation.z = -sideSign * 0.20;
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
  const dash1Tex = createDashboardScreenTexture('78', '#42EEFF', 'ALERTA');
  const dash3Tex = createDashboardScreenTexture('118', '#52F29B', 'CINTO OK');
  const console1Tex = createConsoleControlsTexture('#42EEFF');
  const console3Tex = createConsoleControlsTexture('#52F29B');
  const glintTex = createGlintTexture();
  const spikeTex = createSteelSpikeTexture();
  const carShadowTex = createCarShadowTexture();
  const skidTex = createSkidMarkTexture();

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

  // Marcas de freada no cruzamento da Cena 2A (trafego caotico com respiro limpo entre carros)
  const skidMarks = new T.Mesh(
    new T.PlaneGeometry(2.1, 5.4),
    new T.MeshBasicMaterial({ map: skidTex, transparent: true, depthWrite: false })
  );
  skidMarks.rotation.x = -Math.PI * 0.5;
  skidMarks.rotation.z = 0.28;
  skidMarks.position.set(-2.55, 0.024, -3.2);
  cityGroup.add(skidMarks);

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

  // Grupo exclusivo de props da Cena 2B (oculto na Cena 1A e 2A)
  const scene2Props = new T.Group();
  cityGroup.add(scene2Props);

  // 3 placas PARE posicionadas para ficar 100% inteiras dentro da margem esquerda no plano medio do Chefe!
  const stackedPare = buildStackedPareSigns(pareTex, subSignTex);
  stackedPare.position.set(-9.86, 0.18, -1.95);
  stackedPare.scale.setScalar(0.76);
  stackedPare.rotation.y = 0.22;
  scene2Props.add(stackedPare);

  const conePositions = [[-7.75, 0.18, -1.25], [-7.75, 0.18, -3.10]];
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
  barricade.position.set(-5.8, 0.78, -7.2);
  barricade.rotation.y = 0.15;
  barricade.castShadow = true;
  scene2Props.add(barricade);

  // Carros 3D estilizados na avenida (todos com sombra de contato marcada no asfalto!)
  const carRedHero = buildStylizedCar(0xa81e35, { roofColor: 0x8f172b, miniDriver: true, shadowTex: carShadowTex });
  const carTealHero = buildStylizedCar(0x169e8e, { roofColor: 0x128679, shadowTex: carShadowTex });
  const carTaxi = buildStylizedCar(0xf4ca24, { roofColor: 0xf4ca24, taxi: true, shadowTex: carShadowTex });
  const carEmerald = buildStylizedCar(0x218050, { roofColor: 0x1c6c43, shadowTex: carShadowTex });
  const carBlue = buildStylizedCar(0x2d64b5, { roofColor: 0x245399, shadowTex: carShadowTex });
  cityGroup.add(carRedHero, carTealHero, carTaxi, carEmerald, carBlue);

  const crashFxCity = buildCrashFX(1, 0.88);
  cityGroup.add(crashFxCity);

  // Chefe de transito em plano medio (coxa/joelho pra cima, ocupando 50%..60% da altura da tela!)
  const trafficChief = new RicksCharacter2D('traffic_chief', 2.66, { seated: false });
  trafficChief.mesh.position.set(-8.96, 0.18, 1.65);
  cityGroup.add(trafficChief.mesh);

  // =========================================================================
  // SET 2: INTERIOR DETALHADO DO CARRO + CIDADE ENSOLARADA PASSANDO (1B, 3A, 3B)
  // =========================================================================
  const interiorWorld = new T.Group();
  interiorWorld.position.set(120, 0, 0);
  scene.add(interiorWorld);

  // Luz diurna equilibrada entrando pela janela/para-brisa (separa grafite do volante, painel, coluna e banco sem estourar teto!)
  const cabinSunKey = new T.PointLight(0xfff7e8, 2.3, 8.2, 1.55);
  cabinSunKey.position.set(0.05, 0.30, 1.58);
  interiorWorld.add(cabinSunKey);

  const cabinSkyFill = new T.PointLight(0xdcecff, 1.55, 8.0, 1.55);
  cabinSkyFill.position.set(-0.24, 0.08, 1.88);
  interiorWorld.add(cabinSkyFill);

  const cabinLowFill = new T.PointLight(0xf0f4fa, 1.45, 6.2, 1.55);
  cabinLowFill.position.set(0.0, -0.46, 1.42);
  interiorWorld.add(cabinLowFill);

  // Cabine 1B (volante + espinho de aco metalico alto contraste a esquerda, motorista suando 100% no quadro)
  const cabin1 = buildCarCabin(-1, {
    hasSpike: true,
    dashTex: dash1Tex,
    consoleTex: console1Tex,
    glintTex,
    spikeTex,
  });
  interiorWorld.add(cabin1);
  const driverNervous = new RicksCharacter2D('driver_nervous', 1.36, { seated: true });
  driverNervous.mesh.position.set(0.24, 0.15, -0.04);
  cabin1.add(driverNervous.mesh);

  // Cabine 3A/3B (angulo invertido equilibrado: motorista convencido a esquerda, volante e painel grafite a direita)
  const cabin3 = buildCarCabin(1, {
    hasSpike: false,
    dashTex: dash3Tex,
    consoleTex: console3Tex,
    glintTex: null,
    spikeTex: null,
  });
  interiorWorld.add(cabin3);
  const driverSmug = new RicksCharacter2D('driver_smug', 1.36, { seated: true });
  driverSmug.mesh.position.set(-0.16, 0.15, -0.04);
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

  // Batida verde + amarelo centralizada na janela aberta entre a cabeca do motorista e o painel 118 (Q6!)
  const bgCrashGroup = new T.Group();
  bgCrashGroup.position.set(0.32, 1.32, 2.8);
  bgCrashGroup.scale.setScalar(0.76);
  outsideCity.add(bgCrashGroup);
  const bgCarTeal = buildStylizedCar(0x169e8e, { roofColor: 0x128679, shadowTex: carShadowTex });
  const bgCarTaxi = buildStylizedCar(0xf4ca24, { roofColor: 0xf4ca24, taxi: true, shadowTex: carShadowTex });
  bgCrashGroup.add(bgCarTeal, bgCarTaxi);
  const crashFxBg = buildCrashFX(2, 0.85);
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
      skidMarks.visible = t >= 4.00 && t < 5.80;

      if (t < 1.80) {
        // PLANO 1A (0.00..1.80s): Carros estilizados cortando rapido com sombras de contato bem marcadas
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
        // PLANO 1B (1.80..4.00s): Close interno no espinho de aco metalico + motorista suando
        const lt = t - 1.80;
        const expr = lt < 0.85 ? 'anxious_stare' : lt < 1.55 ? 'gulp_terror' : 'frozen_grip';
        driverNervous.draw({ t, localT: lt, expr });

        scrollBuildings.position.x = -((lt * 5.8) % 22.0) + 6.0;
        cabin1.userData.wheelGroup.rotation.z = Math.sin(t * 7.5) * 0.06;
        if (cabin1.userData.glintSprite) {
          const pulse = 0.145 + 0.032 * Math.sin(t * 11.0);
          cabin1.userData.glintSprite.scale.set(pulse, pulse, 1);
          cabin1.userData.glintSprite.material.rotation = t * 1.1;
        }
        bgCrashGroup.visible = false;
      } else if (t >= 4.00 && t < 5.80) {
        // PLANO 2A (4.00..5.80s): Cidade colorida com trafego caotico e respiro limpo entre carro azul e amarelo
        const lt = t - 4.00;
        const k = clamp(lt / 1.80, 0, 1);

        carTaxi.visible = true;
        carTaxi.position.set(lerp(-3.9, -1.2, easeInOutCubic(k)), 0, lerp(-3.0, -8.8, k));
        carTaxi.rotation.set(0, Math.PI - 0.34 * Math.sin(k * Math.PI), 0);

        carBlue.visible = true;
        carBlue.position.set(lerp(5.8, 1.5, k), 0, lerp(-7.2, -8.3, k));
        carBlue.rotation.set(0, -Math.PI * 0.48, 0);

        carRedHero.visible = true;
        carRedHero.position.set(4.1, 0, lerp(-11.5, -19.5, k));
        carRedHero.rotation.set(0, Math.PI, 0);

        carTealHero.visible = true;
        carTealHero.position.set(lerp(-5.2, -2.6, k), 0, lerp(-14.5, -20.5, k));
        carTealHero.rotation.set(0, Math.PI + 0.22, 0);

        carEmerald.visible = true;
        carEmerald.position.set(lerp(0.6, -3.2, k), 0, lerp(-17.5, -11.5, k));
        carEmerald.rotation.set(0, 0.30, 0);

        crashFxCity.visible = false;
        trafficChief.mesh.visible = false;
      } else if (t >= 5.80 && t < 8.00) {
        // PLANO 2B (5.80..8.00s): Chefe em plano medio (coxa/joelho pra cima, 50%..60%) + PARE esquerda + batida direita!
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
          carTaxi.position.set(lerp(-4.6, -6.55, p), 0, lerp(-2.6, -4.45, p));
          carTaxi.rotation.set(0, -2.25, 0);
          carEmerald.position.set(lerp(-8.1, -7.55, p), 0, lerp(-10.2, -6.05, p));
          carEmerald.rotation.set(0, 0.36, 0);
          crashFxCity.visible = false;
        } else {
          const dt = lt - crashT;
          const recoil = easeOutBack(clamp(dt / 0.32, 0, 1));
          const bounce = Math.exp(-dt * 4.5) * Math.sin(dt * 18.0);
          carTaxi.position.set(-6.55 + recoil * 0.28, Math.abs(bounce) * 0.24, -4.45 + recoil * 0.18);
          carTaxi.rotation.set(bounce * 0.16, -2.25 - recoil * 0.26, bounce * 0.18);

          carEmerald.position.set(-7.55 - recoil * 0.16, Math.abs(bounce) * 0.26, -6.05 - recoil * 0.16);
          carEmerald.rotation.set(-bounce * 0.20, 0.36 + recoil * 0.32, -bounce * 0.14);

          crashFxCity.position.set(-7.05, 1.08, -5.25);
          updateCrashFX(crashFxCity, dt);
        }
      } else {
        // PLANOS 3A e 3B (8.00..12.00s): Motorista convencido colocando cinto + batida centralizada na janela (Q6)!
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
            bgCarTeal.position.set(lerp(-2.6, -0.15, appr), 0, 0.55);
            bgCarTeal.rotation.set(0, Math.PI * 0.34, 0);
            bgCarTaxi.position.set(lerp(3.4, 1.15, appr), 0, -0.25);
            bgCarTaxi.rotation.set(0, -Math.PI * 0.58, 0);
            crashFxBg.visible = false;
          } else {
            const rec = easeOutBack(clamp(cdt / 0.30, 0, 1));
            const bnc = Math.exp(-cdt * 4.2) * Math.sin(cdt * 19.0);
            bgCarTeal.position.set(-0.15 - rec * 0.12, Math.abs(bnc) * 0.28, 0.55 + rec * 0.16);
            bgCarTeal.rotation.set(bnc * 0.18, Math.PI * 0.34 - rec * 0.22, bnc * 0.20);

            bgCarTaxi.position.set(1.15 + rec * 0.16, Math.abs(bnc) * 0.30, -0.25 - rec * 0.16);
            bgCarTaxi.rotation.set(-bnc * 0.20, -Math.PI * 0.58 + rec * 0.26, -bnc * 0.16);

            crashFxBg.position.set(0.45, 1.05, 0.15);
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
        // PLANO 1A: Aereo inclinado 3/4 da avenida ensolarada com carros e sombras de contato (Frame 0 poster!)
        const k = easeOutCubic(clamp(t / 1.80, 0, 1));
        fov = 48;
        pos.set(lerp(8.2, 6.8, k), lerp(7.2, 6.2, k), lerp(8.8, 12.2, k));
        look.set(lerp(-0.4, 0.2, k), 1.0, lerp(-4.5, -1.0, k));
      } else if (t < 4.00) {
        // PLANO 1B: Close interno elevado (menos espaco morto embaixo, volante+espinho aco alto contraste + motorista!)
        const lt = t - 1.80;
        const k = easeOutCubic(clamp(lt / 2.20, 0, 1));
        const vibY = Math.sin(t * 24.0) * 0.006;
        const vibX = Math.cos(t * 17.0) * 0.004;
        fov = lerp(46.0, 44.0, k);
        pos.set(120 + lerp(-0.07, -0.03, k) + vibX, 0.20 + vibY, lerp(2.54, 2.38, k));
        look.set(120 - 0.04, 0.14, 0.0);
      } else if (t < 5.80) {
        // PLANO 2A: Plano aberto elevado da cidade colorida (carros bem espacados + asfalto livre pra legenda embaixo)
        const lt = t - 4.00;
        const k = easeOutCubic(clamp(lt / 1.80, 0, 1));
        fov = 48;
        pos.set(lerp(-4.4, -1.8, k), lerp(10.6, 7.8, k), lerp(17.2, 11.4, k));
        look.set(lerp(-0.2, -0.8, k), 2.1, lerp(-11.0, -15.0, k));
      } else if (t < 8.00) {
        // PLANO 2B: Plano medio aproximado (coxa/joelho pra cima, Chefe 55%..60%, 3 PARE esquerda + batida direita)
        const lt = t - 5.80;
        const settle = easeOutCubic(clamp(lt / 0.25, 0, 1));
        const crashShake = lt >= 0.85 && lt < 1.15 ? Math.sin(lt * 55.0) * 0.055 * (1 - (lt - 0.85) / 0.30) : 0;
        fov = 44;
        pos.set(-9.12 + crashShake, 2.02, lerp(5.82, 5.62, settle));
        look.set(-8.44 + crashShake * 0.5, 2.00, -2.5);
      } else if (t < 10.10) {
        // PLANO 3A: Close interno iluminado grafite (enquadramento elevado, motorista colocando cinto + painel 118)
        const lt = t - 8.00;
        const k = easeOutCubic(clamp(lt / 2.10, 0, 1));
        const vibY = Math.sin(t * 21.0) * 0.005;
        fov = lerp(46.0, 44.5, k);
        pos.set(120 + lerp(0.07, 0.04, k), 0.20 + vibY, lerp(2.54, 2.42, k));
        look.set(120 + 0.05, 0.14, 0.0);
      } else {
        // PLANO 3B: Punch-in acelerando rindo (batida verde+amarelo centralizada na janela entre cabeca e 118!)
        const lt = t - 10.10;
        const k = easeOutCubic(clamp(lt / 1.90, 0, 1));
        const crashShake = lt >= 0.05 && lt < 0.42 ? Math.sin(lt * 60.0) * 0.025 * (1 - (lt - 0.05) / 0.37) : 0;
        fov = lerp(45.5, 43.8, k);
        pos.set(120 + lerp(0.03, -0.02, k) + crashShake, 0.22 + crashShake * 0.5, lerp(2.54, 2.38, k));
        look.set(120 + lerp(0.06, 0.08, k), 0.16, -0.30);
        radialBlur = lt > 0.04 && lt < 0.20 ? 0.014 : 0.0;
      }

      return { fov, pos, look, dof, focusDist, blurAmt, blurDir, radialBlur };
    },
  };
}

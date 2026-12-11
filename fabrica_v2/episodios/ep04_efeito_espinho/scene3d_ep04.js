/**
 * scene3d_ep04.js - Episodio completo de 60s (1800 quadros @ 30 fps) de ep04_efeito_espinho
 * no estilo 99% Ricks Clips (Three.js + personagens 2D-em-3D).
 *
 * Mantem 100% da estetica aprovada na demo v2 (espinho de aco metalico alto contraste,
 * interior grafite equilibrado, sombras de contato em todos os carros, Chefe 50-60% com
 * 3 placas PARE inteiras) + os 2 micro-ajustes:
 *   (a) maos de palito encostando direto no aro do volante nas cenas internas;
 *   (b) nuvem de fumaca/impacto na batida aerea da avenida (Ato 1A).
 *
 * Estrutura completa dos 8 atos sincronizada aos marcos reais do Orus + faster-whisper:
 *   Ato 1 (00.00-04.50s): Avenida aerea com batida leve + close espinho no volante.
 *   Ato 2 (04.50-12.02s): Cidade caotica + Chefe na calcada + cinto a 118 km/h + batida janela.
 *   Ato 3 (12.02-16.88s): Tracking lateral nos taxis com freio de corrida + batida frontal.
 *   Ato 4 (16.88-24.26s): Virada noturna (luz azul de poste) + close extremo parafusadeira.
 *   Ato 5 (24.26-30.52s): Multidao na porta da Prefeitura vista pela persiana + Chefe tomando cafe.
 *   Ato 6 (30.52-37.60s): Contraplonge no placar mecanico gigante virando 00 -> 01 -> 02 -> 30.
 *   Ato 7 (37.60-45.46s): Compensacao de Risco (2a pessoa) + cinto acelerando + freio em cima da hora.
 *   Ato 8 (45.46-60.00s): Cautela a 28 km/h + freando no amarelo + viciado no celular com duas maos
 *                         travadas no volante e banco todo pra tras + CTA binario 1 vs 2.
 *
 * 100% deterministico (estado puro de f / 30). Zero Math.random ou Date.now.
 */

import * as THREE from 'three';
import { RicksCharacter2D } from './characters_ep04.js';
import {
  createAwningTexture,
  createBarricadeTexture,
  createBuildingFacadeTexture,
  createCarShadowTexture,
  createCityAsphaltTextures,
  createCityHallFacadeTexture,
  createConsoleControlsTexture,
  createCtaBoardTexture,
  createDashboardScreenTexture,
  createDaylightSkyTexture,
  createFlipDigitTexture,
  createGlintTexture,
  createNightBuildingTexture,
  createNightSkyTexture,
  createPareSignTexture,
  createPhoneScreenTexture,
  createProtestSignTexture,
  createRacingTaxiStripeTexture,
  createRiskBannerTexture,
  createScoreboardHeaderTexture,
  createSidewalkTextures,
  createSkidMarkTexture,
  createSteelSpikeTexture,
  createWarningSubSignTexture,
  mulberry32,
} from './textures_ep04.js';

// Marcos exatos extraidos da narracao Orus 60.00s + faster-whisper (timestamps.json)
const M = {
  ato1_espinho: 1.62,
  ato2_cidade: 4.50,
  ato2_chefe: 7.06,
  ato2_cinto: 8.86,
  ato2_batida_fundo: 10.08,
  ato3_freio_taxis: 12.02,
  ato3_batida_taxis: 14.74,
  ato4_noite_rua: 16.88,
  ato4_parafusadeira: 19.12,
  ato4_revelacao_noite: 21.75,
  ato5_persiana_multidao: 24.26,
  ato5_chefe_cafe: 27.76,
  ato6_placar_zero: 30.52,
  ato6_placar_zoom: 34.40,
  ato6_placar_um: 36.06,
  ato6_placar_dois: 36.44,
  ato6_placar_trinta: 37.00,
  ato7_compensacao: 37.60,
  ato7_cinto_acelera: 41.86,
  ato7_freio_cima_hora: 43.38,
  ato8_lanca_cautela: 45.46,
  ato8_amarelo: 47.90,
  ato8_celular_maos: 50.54,
  ato8_cta: 56.10,
};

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
 * Carro 3D estilizado com sombra de contato colada no asfalto e suporte opcional
 * a freios de corrida vermelhos + faixa esportiva lateral (Ato 3).
 */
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

/** Semaforo 3D urbano com foco brilhante no AMARELO (Ato 8A2). */
function buildTrafficLight() {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4352, roughness: 0.45, metalness: 0.55 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.55, metalness: 0.3 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 12), poleMat);
  pole.position.set(0, 2.6, 0);
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.14), poleMat);
  arm.position.set(1.65, 4.95, 0);
  g.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.85, 0.44), boxMat);
  head.position.set(2.55, 4.45, 0.18);
  g.add(head);

  const redMat = new THREE.MeshStandardMaterial({ color: 0x451214, emissive: 0x200506, emissiveIntensity: 0.2 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffe44d, emissive: 0xffc812, emissiveIntensity: 2.2 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x123824, emissive: 0x061a0e, emissiveIntensity: 0.2 });

  const lenses = [
    [4.96, redMat],
    [4.45, yellowMat],
    [3.94, greenMat],
  ];
  for (const [ly, mat] of lenses) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), mat);
    bulb.position.set(2.55, ly, 0.38);
    g.add(bulb);
  }

  const yellowGlow = new THREE.PointLight(0xffcf26, 2.6, 8.0, 1.5);
  yellowGlow.position.set(2.55, 4.45, 1.15);
  g.add(yellowGlow);
  return g;
}

/** Poste de rua noturno com cone volumetrico de luz azul (Ato 4A). */
function buildNightStreetLamp() {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c384e, roughness: 0.45, metalness: 0.65 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xbce2ff });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 10), poleMat);
  pole.position.y = 3.1;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.10, 0.10), poleMat);
  arm.position.set(0.90, 6.05, 0);
  g.add(arm);

  const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.28), poleMat);
  fixture.position.set(1.75, 5.96, 0);
  g.add(fixture);

  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.22), lampMat);
  bulb.position.set(1.75, 5.88, 0);
  g.add(bulb);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 5.8, 22, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x5aaeff,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  cone.position.set(1.75, 2.95, 0);
  g.add(cone);

  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 24),
    new THREE.MeshBasicMaterial({
      color: 0x4ea3ff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pool.rotation.x = -Math.PI * 0.5;
  pool.position.set(1.75, 0.03, 0);
  g.add(pool);

  return g;
}

/** Parafusadeira eletrica 3D amarela/preta com mandril giratorio + faiscas metalicas (Ato 4B). */
function buildPowerDrill3D() {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf4c218, roughness: 0.34, metalness: 0.18 });
  const darkGripMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.72, metalness: 0.15 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xb8c6d8, roughness: 0.24, metalness: 0.82 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xe8f6ff });

  // Corpo motor horizontal apontado em -Z (para encostar no parafuso do volante!)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.34, 18), yellowMat);
  body.rotation.x = Math.PI * 0.5;
  body.position.set(0, 0, 0.20);
  g.add(body);

  const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 16), darkGripMat);
  rearCap.rotation.x = Math.PI * 0.5;
  rearCap.position.set(0, 0, 0.38);
  g.add(rearCap);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.26, 0.088), darkGripMat);
  grip.position.set(0, -0.15, 0.26);
  grip.rotation.x = -0.22;
  g.add(grip);

  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.16), darkGripMat);
  battery.position.set(0, -0.28, 0.29);
  g.add(battery);

  const batStripe = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.025, 0.164), yellowMat);
  batStripe.position.set(0, -0.26, 0.29);
  g.add(batStripe);

  // LED branco da parafusadeira iluminando o parafuso
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), ledMat);
  led.position.set(0, -0.06, 0.08);
  g.add(led);

  // Mandril + ponteira sextavada giratoria
  const chuckGroup = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.058, 0.08, 16), darkGripMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.z = 0.02;
  chuckGroup.add(collar);

  const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.14, 6), metalMat);
  bit.rotation.x = Math.PI * 0.5;
  bit.position.z = -0.07;
  chuckGroup.add(bit);
  g.add(chuckGroup);

  // Faiscas metalicas douradas deterministicas saindo do parafuso!
  const sparksGroup = new THREE.Group();
  const rand = mulberry32(40491);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffdf6b });
  const sparks = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.065), sparkMat);
    const ang = (i / 16) * Math.PI * 2 + rand() * 0.3;
    const speed = 0.45 + rand() * 0.65;
    sp.userData = { ang, speed, phase: rand() };
    sparksGroup.add(sp);
    sparks.push(sp);
  }
  sparksGroup.position.set(0, 0, -0.14);
  g.add(sparksGroup);

  g.userData = { chuckGroup, sparks };
  return g;
}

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
      opacity: 0.62,
      depthWrite: false,
      roughness: 0.96,
    });
    const p = new THREE.Mesh(new THREE.SphereGeometry((0.22 + (i % 3) * 0.08) * smokeScale, 14, 12), pMat);
    p.userData = {
      ox: (rand() - 0.5) * 0.85 * smokeScale,
      oz: (rand() - 0.5) * 0.65 * smokeScale,
      delay: i * 0.06,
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
    const sc = clamp(1.15 - dt * 0.42, 0.01, 1.15);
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
    const grow = easeOutCubic(clamp(lp / 0.45, 0, 1));
    const fade = clamp(0.68 - lp * 0.28, 0.0, 0.68);
    p.position.set(u.ox * (0.4 + grow), 0.35 + lp * u.speed, u.oz * (0.4 + grow));
    p.scale.setScalar(0.50 + grow * 0.98);
    p.material.opacity = fade;
  }
}

/**
 * Interior detalhado de carro 3D aprovado na demo v2 (grafite equilibrado + espinho metalico
 * alto contraste com contorno + brilho Sprite na ponta + suporte a banco reclinado no Ato 8B/8C).
 */
function buildCarCabin(sideSign = -1, options = {}) {
  const g = new THREE.Group();
  const hasSpike = Boolean(options.hasSpike);
  const reclined = Boolean(options.reclined);
  const nightMode = Boolean(options.nightMode);
  const dashTex = options.dashTex;
  const consoleTex = options.consoleTex;
  const glintTex = options.glintTex;
  const spikeTex = options.spikeTex;

  const dashMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x263248 : 0x556072, roughness: 0.58, metalness: 0.14 });
  const dashTopMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x354764 : 0x707d92, roughness: 0.52, metalness: 0.12 });
  const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.46, metalness: 0.24 });
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0x79869b, roughness: 0.34, metalness: 0.44 });
  const columnMat = new THREE.MeshStandardMaterial({ color: 0x626d82, roughness: 0.48, metalness: 0.28 });
  const seatMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x243044 : 0x505a6b, roughness: 0.78, metalness: 0.05 });
  const seatTrimMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x364662 : 0x6d798f, roughness: 0.70, metalness: 0.08 });
  const doorMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x1e283a : 0x454f60, roughness: 0.60, metalness: 0.15 });
  const floorMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x161f2e : 0x38404f, roughness: 0.82, metalness: 0.05 });
  const headlinerMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x455670 : 0xc2b29a, roughness: 0.92, metalness: 0.0 });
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
    emissive: nightMode ? 0x233654 : 0x182230,
    emissiveIntensity: nightMode ? 0.26 : 0.16,
    roughness: 0.22,
    metalness: 0.56,
  });
  const spikeOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x141922,
    side: THREE.BackSide,
  });

  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.4), floorMat);
  floorPan.position.set(0, -0.92, 0.0);
  g.add(floorPan);

  const lowerBackDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.62, 0.14), dashMat);
  lowerBackDoor.position.set(0, -0.56, -0.62);
  g.add(lowerBackDoor);

  const windowBelt = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.18), trimDarkMat);
  windowBelt.position.set(0, -0.23, -0.60);
  g.add(windowBelt);

  const windowBeltTrim = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.022, 0.195), chromeMat);
  windowBeltTrim.position.set(0, -0.19, -0.60);
  g.add(windowBeltTrim);

  // 1. Painel frontal recuado atras do volante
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

  // 2. Painel digital iluminado (trocavel dinamicamente para 78 / 118 / 142 / 28 / 22 km/h!)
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

  // Smartphone ignorado no suporte do painel (Ato 8B/8C - viciado no celular!)
  if (reclined && options.phoneTex) {
    const holderArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 8), trimDarkMat);
    holderArm.position.set(-0.24, 0.15, 0.19);
    holderArm.rotation.x = 0.35;
    g.add(holderArm);
    const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.265, 0.022), trimDarkMat);
    phoneBody.position.set(-0.24, 0.28, 0.24);
    phoneBody.rotation.set(-0.08, 0.16, -0.04);
    g.add(phoneBody);
    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.135, 0.238),
      new THREE.MeshBasicMaterial({ map: options.phoneTex })
    );
    phoneScreen.position.set(-0.238, 0.281, 0.253);
    phoneScreen.rotation.set(-0.08, 0.16, -0.04);
    g.add(phoneScreen);
  }

  // 3. Volante 3D completo em angulo 3/4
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

  // 4. ESPINHO DE ACO METALICO DE ALTO CONTRASTE + BRILHO SPRITE NA PONTA
  let glintSprite = null;
  if (hasSpike) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.130, 0.054, 24), spikeFlangeMat);
    flange.rotation.x = Math.PI * 0.5;
    flange.position.z = 0.048;
    wheelGroup.add(flange);

    const flangeRim = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.010, 10, 24), trimDarkMat);
    flangeRim.position.z = 0.072;
    wheelGroup.add(flangeRim);

    for (let i = 0; i < 6; i++) {
      const ba = (i / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 6), chromeMat);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(Math.cos(ba) * 0.095, Math.sin(ba) * 0.095, 0.078);
      wheelGroup.add(bolt);
    }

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

    const spikeOutline = new THREE.Mesh(spikeGeo, spikeOutlineMat);
    spikeOutline.position.z = 0.054;
    spikeOutline.scale.set(1.075, 1.075, 1.012);
    wheelGroup.add(spikeOutline);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.013, 10, 24), spikeFlangeMat);
    collar.position.z = 0.088;
    wheelGroup.add(collar);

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

  // 5. Banco do motorista (reclinado todo pra tras no Ato 8B/8C!)
  const seatGroup = new THREE.Group();
  const seatX = reclined ? 0.50 : -sideSign * 0.24;
  seatGroup.position.set(seatX, -0.16, -0.22);
  seatGroup.rotation.z = reclined ? -0.34 : -sideSign * 0.06;

  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.90, 0.16), seatMat);
  seatGroup.add(seatBack);
  for (const bx of [-0.30, 0.30]) {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.86, 0.19), seatTrimMat);
    bolster.position.set(bx, 0, 0.02);
    seatGroup.add(bolster);
  }
  const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.14), seatTrimMat);
  headRest.position.set(0, 0.54, -0.05);
  seatGroup.add(headRest);
  g.add(seatGroup);

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.66), seatMat);
  seatBase.position.set(reclined ? 0.34 : -sideSign * 0.16, -0.56, 0.06);
  g.add(seatBase);

  // 6. Teto bege-creme fosco + borracha da janela + coluna A
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 1.9), headlinerMat);
  roof.position.set(0, 1.15, -0.05);
  roof.rotation.x = 0.12;
  g.add(roof);

  const windowGasket = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.055, 0.12), trimDarkMat);
  windowGasket.position.set(0, 0.94, -0.58);
  g.add(windowGasket);

  const pillarA = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.38, 0.14), headlinerMat);
  pillarA.position.set(sideSign * 0.68, 0.60, 0.24);
  pillarA.rotation.z = sideSign * 0.32;
  g.add(pillarA);

  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.05), trimDarkMat);
  mirror.position.set(sideSign * 0.16, 0.94, 0.44);
  g.add(mirror);

  const doorSill = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 0.24), doorMat);
  doorSill.position.set(-sideSign * 0.05, -0.80, 0.92);
  doorSill.rotation.z = -sideSign * 0.20;
  g.add(doorSill);

  const stitchLine = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.020, 0.255), chromeMat);
  stitchLine.position.set(-sideSign * 0.05, -0.59, 0.92);
  stitchLine.rotation.z = -sideSign * 0.20;
  g.add(stitchLine);

  g.userData = { wheelGroup, glintSprite, screenMat };
  return g;
}

/**
 * Ponto de entrada oficial consumido por fabrica_v2/engine/engine_3d.js.
 */
export async function buildScene({ THREE: T, scene }) {
  // 2 Sky Domes: diurno claro (padrao) + noturno azul profundo (Ato 4)
  const daySkyTex = createDaylightSkyTexture();
  const daySky = new T.Mesh(
    new T.SphereGeometry(240, 32, 20),
    new T.MeshBasicMaterial({ map: daySkyTex, side: T.BackSide, depthWrite: false })
  );
  scene.add(daySky);

  const nightSkyTex = createNightSkyTexture();
  const nightSky = new T.Mesh(
    new T.SphereGeometry(240, 32, 20),
    new T.MeshBasicMaterial({ map: nightSkyTex, side: T.BackSide, depthWrite: false })
  );
  nightSky.visible = false;
  scene.add(nightSky);

  const dayFog = new T.Fog(0xd2e8fb, 56, 180);
  const nightFog = new T.Fog(0x0a1632, 24, 95);
  scene.fog = dayFog;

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
  const nightBldTexA = createNightBuildingTexture(4, 5, 1);
  const nightBldTexB = createNightBuildingTexture(5, 6, 2);
  const pareTex = createPareSignTexture();
  const subSignTex = createWarningSubSignTexture('POR FAVOR', 'FREIE AQUI');
  const barTex = createBarricadeTexture();
  const awningGreenTex = createAwningTexture('#198766', '#F6F4EE');
  const awningRedTex = createAwningTexture('#D13038', '#F6F4EE');
  const dash1Tex = createDashboardScreenTexture('78', '#42EEFF', 'ALERTA');
  const dashSlowTex = createDashboardScreenTexture('28', '#52F29B', 'CAUTELA');
  const dashReclineTex = createDashboardScreenTexture('22', '#42EEFF', '2 MAOS');
  const dash3Tex = createDashboardScreenTexture('118', '#52F29B', 'CINTO OK');
  const dashFastTex = createDashboardScreenTexture('142', '#FF4B4B', 'PERIGO');
  const console1Tex = createConsoleControlsTexture('#42EEFF');
  const console3Tex = createConsoleControlsTexture('#52F29B');
  const glintTex = createGlintTexture();
  const spikeTex = createSteelSpikeTexture();
  const carShadowTex = createCarShadowTexture();
  const skidTex = createSkidMarkTexture();
  const racingStripeTex = createRacingTaxiStripeTexture();
  const cityHallTex = createCityHallFacadeTexture();
  const signMalucoTex = createProtestSignTexture('MALUCO!', '#FAF5E6', '#D9222C');
  const signAbsurdoTex = createProtestSignTexture('ABSURDO!', '#FFF0C2', '#E04D1C');
  const signForaTex = createProtestSignTexture('FORA!', '#F5F7FA', '#1E4C9A');
  const sbHeaderTex = createScoreboardHeaderTexture();
  const digit0DustyTex = createFlipDigitTexture('0', { dusty: true });
  const digit0CleanTex = createFlipDigitTexture('0', { dusty: false });
  const digit1Tex = createFlipDigitTexture('1');
  const digit2Tex = createFlipDigitTexture('2');
  const digit3WinTex = createFlipDigitTexture('3', { victory: true });
  const digit0WinTex = createFlipDigitTexture('0', { victory: true });
  const riskBannerTex = createRiskBannerTexture();
  const phoneTex = createPhoneScreenTexture();
  const ctaBoardTex = createCtaBoardTexture();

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

  // =========================================================================
  // SET 1 (x = 0): AVENIDA ENSOLARADA + TAXIS FREIO DE CORRIDA + SEMAFORO AMARELO
  // =========================================================================
  const cityGroup = new T.Group();
  scene.add(cityGroup);

  const mainRoad = new T.Mesh(new T.PlaneGeometry(16.0, 150.0), roadMat);
  mainRoad.rotation.x = -Math.PI * 0.5;
  mainRoad.receiveShadow = true;
  cityGroup.add(mainRoad);

  const crossRoad = new T.Mesh(new T.PlaneGeometry(58.0, 12.0), roadMat);
  crossRoad.rotation.x = -Math.PI * 0.5;
  crossRoad.position.set(0, 0.005, -7.5);
  crossRoad.receiveShadow = true;
  cityGroup.add(crossRoad);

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

  const treeCoords = [[-9.6, -15.5], [-9.6, -27.5], [9.6, -15.5], [9.6, -26.5], [9.6, 2.5]];
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz] = treeCoords[i];
    const tr = buildStreetTree(i + 1);
    tr.position.set(tx, 0.18, tz);
    cityGroup.add(tr);
  }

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

  const scene2Props = new T.Group();
  cityGroup.add(scene2Props);
  const stackedPare = buildStackedPareSigns(pareTex, subSignTex);
  stackedPare.position.set(-9.86, 0.18, -1.95);
  stackedPare.scale.setScalar(0.76);
  stackedPare.rotation.y = 0.22;
  scene2Props.add(stackedPare);

  for (const [cx, cy, cz] of [[-7.75, 0.18, -1.25], [-7.75, 0.18, -3.10]]) {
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

  // Semaforo amarelo destacado no terco superior esquerdo no Ato 8A2 (freando no amarelo!)
  const trafficLight = buildTrafficLight();
  trafficLight.position.set(-4.8, 0.18, -5.2);
  trafficLight.scale.setScalar(1.15);
  trafficLight.visible = false;
  cityGroup.add(trafficLight);

  // Carros estilizados + 2 taxis com freios de corrida (Ato 3 e Ato 7C)
  const carRedHero = buildStylizedCar(0xa81e35, { roofColor: 0x8f172b, miniDriver: true, shadowTex: carShadowTex });
  const carTealHero = buildStylizedCar(0x169e8e, { roofColor: 0x128679, shadowTex: carShadowTex });
  const carTaxi = buildStylizedCar(0xf4ca24, { roofColor: 0xf4ca24, taxi: true, shadowTex: carShadowTex });
  const carEmerald = buildStylizedCar(0x218050, { roofColor: 0x1c6c43, shadowTex: carShadowTex });
  const carBlue = buildStylizedCar(0x2d64b5, { roofColor: 0x245399, shadowTex: carShadowTex });
  const carTaxiRaceA = buildStylizedCar(0xf4ca24, {
    roofColor: 0xf4ca24,
    taxi: true,
    racingBrakes: true,
    stripeTex: racingStripeTex,
    shadowTex: carShadowTex,
  });
  const carTaxiRaceB = buildStylizedCar(0xf4ca24, {
    roofColor: 0xf4ca24,
    taxi: true,
    racingBrakes: true,
    stripeTex: racingStripeTex,
    shadowTex: carShadowTex,
  });
  cityGroup.add(carRedHero, carTealHero, carTaxi, carEmerald, carBlue, carTaxiRaceA, carTaxiRaceB);

  // Micro-ajuste (b): nuvem de fumaca/impacto nitida na batida aerea (Ato 1A) + FX de batidas da rua
  const crashFxAerial = buildCrashFX(7, 1.28);
  const crashFxCity = buildCrashFX(1, 0.88);
  cityGroup.add(crashFxAerial, crashFxCity);

  const trafficChief = new RicksCharacter2D('traffic_chief', 2.66, { seated: false });
  trafficChief.mesh.position.set(-8.96, 0.18, 1.65);
  cityGroup.add(trafficChief.mesh);

  // =========================================================================
  // SET 2 (x = 120): CABINES INTERNAS DIURNAS (1B, 2C/2D, 7A/7B, 8A1)
  // =========================================================================
  const interiorWorld = new T.Group();
  interiorWorld.position.set(120, 0, 0);
  scene.add(interiorWorld);

  const cabinSunKey = new T.PointLight(0xfff7e8, 2.3, 8.2, 1.55);
  cabinSunKey.position.set(0.05, 0.30, 1.58);
  interiorWorld.add(cabinSunKey);

  const cabinSkyFill = new T.PointLight(0xdcecff, 1.55, 8.0, 1.55);
  cabinSkyFill.position.set(-0.24, 0.08, 1.88);
  interiorWorld.add(cabinSkyFill);

  const cabinLowFill = new T.PointLight(0xf0f4fa, 1.45, 6.2, 1.55);
  cabinLowFill.position.set(0.0, -0.46, 1.42);
  interiorWorld.add(cabinLowFill);

  // Micro-ajuste (a): driverNervous em x=0.16 para as duas maos encostarem direto no aro do volante!
  const cabin1 = buildCarCabin(-1, {
    hasSpike: true,
    dashTex: dash1Tex,
    consoleTex: console1Tex,
    glintTex,
    spikeTex,
  });
  interiorWorld.add(cabin1);
  const driverNervous = new RicksCharacter2D('driver_nervous', 1.36, { seated: true });
  driverNervous.mesh.position.set(0.16, 0.15, 0.02);
  cabin1.add(driverNervous.mesh);

  // Micro-ajuste (a): driverSmug em x=-0.10 para ambas as maos encostarem direto no aro do volante!
  const cabin3 = buildCarCabin(1, {
    hasSpike: false,
    dashTex: dash3Tex,
    consoleTex: console3Tex,
    glintTex: null,
    spikeTex: null,
  });
  interiorWorld.add(cabin3);
  const driverSmug = new RicksCharacter2D('driver_smug', 1.36, { seated: true });
  driverSmug.mesh.position.set(-0.10, 0.15, 0.02);
  cabin3.add(driverSmug.mesh);

  // Placa grafica limpa de Compensacao de Risco com margem lateral confortavel (Ato 7A)
  const riskBanner = new T.Mesh(
    new T.PlaneGeometry(0.92, 0.30),
    new T.MeshBasicMaterial({ map: riskBannerTex })
  );
  riskBanner.position.set(0.04, 0.72, 0.45);
  riskBanner.visible = false;
  cabin3.add(riskBanner);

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
  // SET 3 (x = 240): VIRADA NOTURNA - RUA COM LUZ AZUL DE POSTE (Ato 4A)
  // =========================================================================
  const nightStreetWorld = new T.Group();
  nightStreetWorld.position.set(240, 0, 0);
  scene.add(nightStreetWorld);

  const nightRoadMat = new T.MeshStandardMaterial({ color: 0x222c3e, roughness: 0.78, metalness: 0.10 });
  const nightWalkMat = new T.MeshStandardMaterial({ color: 0x3b4860, roughness: 0.84 });
  const nightRoad = new T.Mesh(new T.PlaneGeometry(18.0, 90.0), nightRoadMat);
  nightRoad.rotation.x = -Math.PI * 0.5;
  nightStreetWorld.add(nightRoad);
  const nightWalk = new T.Mesh(new T.BoxGeometry(8.0, 0.18, 90.0), nightWalkMat);
  nightWalk.position.set(-10.5, 0.09, 0);
  nightStreetWorld.add(nightWalk);

  for (const [bx, bz, bh, tex] of [
    [-16.5, -12, 12, nightBldTexA],
    [-16.5, 2, 10, nightBldTexB],
    [-16.5, -26, 15, nightBldTexB],
    [15.0, -14, 14, nightBldTexA],
    [0.0, -40, 22, nightBldTexB],
  ]) {
    const nb = buildColorBuilding(10, bh, 10, tex, 0x2c3c58, 0x162034);
    nb.position.set(bx, 0, bz);
    nightStreetWorld.add(nb);
  }

  for (const lz of [2.5, -9.5, -21.5]) {
    const lamp = buildNightStreetLamp();
    lamp.position.set(-7.6, 0.18, lz);
    nightStreetWorld.add(lamp);
  }
  const nightBlueLightA = new T.PointLight(0x4ea8ff, 8.5, 22, 1.4);
  nightBlueLightA.position.set(-5.8, 5.4, 2.5);
  nightStreetWorld.add(nightBlueLightA);
  const nightBlueLightB = new T.PointLight(0x4ea8ff, 7.5, 22, 1.4);
  nightBlueLightB.position.set(-5.8, 5.4, -9.5);
  nightStreetWorld.add(nightBlueLightB);

  const parked1 = buildStylizedCar(0x365b8c, { shadowTex: carShadowTex });
  parked1.position.set(-4.3, 0, 1.0);
  const parked2 = buildStylizedCar(0x8e2e3d, { shadowTex: carShadowTex });
  parked2.position.set(-4.3, 0, -5.6);
  const parked3 = buildStylizedCar(0x2d7858, { shadowTex: carShadowTex });
  parked3.position.set(-4.3, 0, -12.4);
  nightStreetWorld.add(parked1, parked2, parked3);

  const chiefStealth = new RicksCharacter2D('traffic_chief_stealth', 2.55, { seated: false });
  chiefStealth.mesh.position.set(-6.15, 0.18, 1.4);
  nightStreetWorld.add(chiefStealth.mesh);

  // =========================================================================
  // SET 4 (x = 360): CLOSE EXTREMO DA PARAFUSADEIRA FIXANDO O ESPINHO (Ato 4B/4C)
  // =========================================================================
  const nightDrillWorld = new T.Group();
  nightDrillWorld.position.set(360, 0, 0);
  scene.add(nightDrillWorld);

  const drillBlueKey = new T.PointLight(0x5eb2ff, 4.4, 10.0, 1.4);
  drillBlueKey.position.set(-0.6, 0.9, 1.8);
  nightDrillWorld.add(drillBlueKey);
  const drillSparkLight = new T.PointLight(0xffcf5a, 4.2, 4.5, 1.5);
  drillSparkLight.position.set(-0.34, -0.08, 0.42);
  nightDrillWorld.add(drillSparkLight);
  const drillRimLight = new T.PointLight(0x90cbff, 2.6, 8.0, 1.5);
  drillRimLight.position.set(0.9, 0.5, 1.6);
  nightDrillWorld.add(drillRimLight);

  const nightCabin = buildCarCabin(-1, {
    hasSpike: true,
    nightMode: true,
    dashTex: createDashboardScreenTexture('0', '#4DA6FF', '03:15'),
    consoleTex: console1Tex,
    glintTex,
    spikeTex,
  });
  nightDrillWorld.add(nightCabin);

  // Fundo noturno pela janela do carro estacionado
  const nbBg = buildColorBuilding(12, 14, 6, nightBldTexA, 0x26344d, 0x151e2e);
  nbBg.position.set(-1.5, -2.5, -14);
  nightDrillWorld.add(nbBg);
  const nbBg2 = buildColorBuilding(12, 16, 6, nightBldTexB, 0x26344d, 0x151e2e);
  nbBg2.position.set(11, -2.5, -15);
  nightDrillWorld.add(nbBg2);

  // Parafusadeira 3D apontada PARA A ESQUERDA (+Y=1.30, +X=0.28) encostando a broca no parafuso inferior da base do espinho!
  const powerDrill = buildPowerDrill3D();
  powerDrill.position.set(-0.20, -0.15, 0.40);
  powerDrill.rotation.set(0.28, 1.30, 0.0);
  powerDrill.scale.setScalar(0.90);
  nightDrillWorld.add(powerDrill);

  // =========================================================================
  // SET 5 (x = 480): PREFEITURA - PERSIANA COM MULTIDAO + CHEFE TOMANDO CAFE (Ato 5)
  // =========================================================================
  const cityHallWorld = new T.Group();
  cityHallWorld.position.set(480, 0, 0);
  scene.add(cityHallWorld);

  const officeKey = new T.PointLight(0xfff6e5, 2.4, 12.0, 1.5);
  officeKey.position.set(0.2, 2.2, 2.2);
  cityHallWorld.add(officeKey);

  // Praca ensolarada externa diante da Prefeitura com 10 manifestantes + cartazes!
  const plazaGround = new T.Mesh(new T.PlaneGeometry(42, 42), walkMat);
  plazaGround.rotation.x = -Math.PI * 0.5;
  plazaGround.position.set(0, -1.6, -10);
  cityHallWorld.add(plazaGround);

  const plazaBackdropA = buildColorBuilding(11, 11, 8, tealTex);
  plazaBackdropA.position.set(-11, -1.6, -24);
  cityHallWorld.add(plazaBackdropA);
  const plazaBackdropB = buildColorBuilding(11, 12, 8, terraTex);
  plazaBackdropB.position.set(11, -1.6, -24);
  cityHallWorld.add(plazaBackdropB);
  const plazaSkyscraper = buildColorBuilding(12, 26, 8, skyScrapeTexA, 0xeef4fa, 0xcad6e4);
  plazaSkyscraper.position.set(0, -1.6, -28);
  cityHallWorld.add(plazaSkyscraper);

  const protestColors = ['#E24034', '#2E7AD1', '#F2B422', '#1FA07A', '#9B4CC9', '#E66A24'];
  const protestSigns = [signMalucoTex, signAbsurdoTex, signForaTex];
  const protesters = [];
  const protestCoords = [
    [-3.1, -6.2], [-1.8, -5.8], [-0.4, -6.1], [1.0, -5.9], [2.4, -6.2],
    [-2.4, -8.2], [-0.9, -8.4], [0.6, -8.1], [2.0, -8.4], [3.3, -7.8],
  ];
  for (let i = 0; i < protestCoords.length; i++) {
    const [px, pz] = protestCoords[i];
    const pr = new RicksCharacter2D('protester', 2.05, { seated: false });
    pr.mesh.position.set(px, -1.6, pz);
    cityHallWorld.add(pr.mesh);
    protesters.push({ actor: pr, shirt: protestColors[i % protestColors.length], phase: i * 1.15 });

    // Cartazes de protesto erguidos em 5 manifestantes!
    if (i % 2 === 0) {
      const signGroup = new THREE.Group();
      const stick = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.5, 6), new T.MeshStandardMaterial({ color: 0x7c5538 }));
      stick.position.y = 0.75;
      signGroup.add(stick);
      const board = new T.Mesh(
        new T.BoxGeometry(1.48, 0.74, 0.04),
        new T.MeshStandardMaterial({ map: protestSigns[(i / 2) % protestSigns.length], roughness: 0.5 })
      );
      board.position.y = 1.65;
      signGroup.add(board);
      signGroup.position.set(px + 0.25, -0.35, pz + 0.15);
      cityHallWorld.add(signGroup);
      protesters[protesters.length - 1].signGroup = signGroup;
    }
  }

  // Escritorio + janela + PERSIANA 3D horizontal com aberturas limpas para ler rostos e cartazes!
  const wallMat = new T.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.82 });
  const blindMat = new T.MeshStandardMaterial({ color: 0xede8dc, roughness: 0.65, metalness: 0.05 });
  const frameMat = new T.MeshStandardMaterial({ color: 0x42362c, roughness: 0.72 });

  const winFrameL = new T.Mesh(new T.BoxGeometry(1.4, 5.0, 0.35), wallMat);
  winFrameL.position.set(-2.45, 0.8, -0.4);
  const winFrameR = new T.Mesh(new T.BoxGeometry(1.4, 5.0, 0.35), wallMat);
  winFrameR.position.set(2.45, 0.8, -0.4);
  const winFrameTop = new T.Mesh(new T.BoxGeometry(6.4, 1.2, 0.35), wallMat);
  winFrameTop.position.set(0, 2.75, -0.4);
  const winFrameBot = new T.Mesh(new T.BoxGeometry(6.4, 1.6, 0.35), wallMat);
  winFrameBot.position.set(0, -1.65, -0.4);
  const winSill = new T.Mesh(new T.BoxGeometry(3.8, 0.12, 0.48), frameMat);
  winSill.position.set(0, -0.82, -0.35);
  cityHallWorld.add(winFrameL, winFrameR, winFrameTop, winFrameBot, winSill);

  const blindsGroup = new T.Group();
  for (let i = 0; i < 8; i++) {
    const slat = new T.Mesh(new T.BoxGeometry(3.6, 0.040, 0.14), blindMat);
    slat.position.set(0, -0.54 + i * 0.36, -0.25);
    slat.rotation.x = 0.24;
    blindsGroup.add(slat);
  }
  for (const cx of [-0.9, 0.9]) {
    const cord = new T.Mesh(new T.BoxGeometry(0.018, 2.9, 0.018), frameMat);
    cord.position.set(cx, 0.75, -0.22);
    blindsGroup.add(cord);
  }
  cityHallWorld.add(blindsGroup);

  // Chefe tranquilo tomando cafe dentro da sala da Prefeitura (Ato 5B!)
  const chiefCoffee = new RicksCharacter2D('traffic_chief_coffee', 2.08, { seated: true });
  chiefCoffee.mesh.position.set(0.0, 0.48, 0.72);
  cityHallWorld.add(chiefCoffee.mesh);

  const officeDesk = new T.Mesh(new T.BoxGeometry(3.2, 0.18, 1.1), frameMat);
  officeDesk.position.set(0, -0.56, 1.12);
  cityHallWorld.add(officeDesk);

  // =========================================================================
  // SET 6 (x = 600): CONTRAPLONGE NO PLACAR MECANICO GIGANTE 0 -> 1 -> 2 -> 30 (Ato 6)
  // =========================================================================
  const scoreboardWorld = new T.Group();
  scoreboardWorld.position.set(600, 0, 0);
  scene.add(scoreboardWorld);

  const chBld = buildColorBuilding(14.5, 11.0, 9.0, cityHallTex, 0xf6f3ea, 0xc9c3b6);
  chBld.position.set(0, 0, -4.0);
  scoreboardWorld.add(chBld);

  // Predios vizinhos enquadrando as laterais do contraplonge
  const sbLeftBld = buildColorBuilding(9.0, 14.0, 9.0, tealTex);
  sbLeftBld.position.set(-12.5, 0, -8.0);
  const sbRightBld = buildColorBuilding(9.0, 13.0, 9.0, terraTex);
  sbRightBld.position.set(12.5, 0, -8.0);
  scoreboardWorld.add(sbLeftBld, sbRightBld);

  // Estrutura metalica + placar mecanico split-flap gigante no topo da Prefeitura!
  const trussMat = new T.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.45, metalness: 0.65 });
  const sbHousingMat = new T.MeshStandardMaterial({ color: 0x1c2330, roughness: 0.50, metalness: 0.45 });

  const sbGroup = new T.Group();
  sbGroup.position.set(0, 11.2, -1.8);
  scoreboardWorld.add(sbGroup);

  for (const lx of [-2.8, 0, 2.8]) {
    const leg = new T.Mesh(new T.BoxGeometry(0.24, 1.9, 0.24), trussMat);
    leg.position.set(lx, 0.9, 0);
    sbGroup.add(leg);
  }

  const sbCase = new T.Mesh(new T.BoxGeometry(6.8, 5.2, 0.85), sbHousingMat);
  sbCase.position.set(0, 4.15, 0);
  sbGroup.add(sbCase);

  const sbHeader = new T.Mesh(
    new T.PlaneGeometry(6.2, 1.32),
    new T.MeshBasicMaterial({ map: sbHeaderTex })
  );
  sbHeader.position.set(0, 5.88, 0.44);
  sbGroup.add(sbHeader);

  // Digitos esquerdo e direito do placar mecanico + folha basculante 3D animada
  const leftDigitMat = new T.MeshBasicMaterial({ map: digit0DustyTex });
  const rightDigitMat = new T.MeshBasicMaterial({ map: digit0DustyTex });
  const leftDigitMesh = new T.Mesh(new T.PlaneGeometry(2.65, 3.25), leftDigitMat);
  leftDigitMesh.position.set(-1.52, 3.35, 0.44);
  const rightDigitMesh = new T.Mesh(new T.PlaneGeometry(2.65, 3.25), rightDigitMat);
  rightDigitMesh.position.set(1.52, 3.35, 0.44);
  sbGroup.add(leftDigitMesh, rightDigitMesh);

  // Folha mecanica girando no eixo central (split-flap animado no momento exato da virada!)
  const flipLeafPivot = new T.Group();
  flipLeafPivot.position.set(1.52, 3.35, 0.48);
  const flipLeaf = new T.Mesh(
    new T.PlaneGeometry(2.64, 1.62),
    new T.MeshStandardMaterial({ color: 0x263142, roughness: 0.42, metalness: 0.35, side: T.DoubleSide })
  );
  flipLeaf.position.set(0, 0.81, 0);
  flipLeafPivot.add(flipLeaf);
  flipLeafPivot.visible = false;
  sbGroup.add(flipLeafPivot);

  // Lampadas comemorativas no topo do placar (acendem no 30!)
  const beaconMats = [];
  for (const bx of [-2.4, 0, 2.4]) {
    const bMat = new T.MeshStandardMaterial({
      color: 0x3a4452,
      emissive: 0x52f29b,
      emissiveIntensity: 0.0,
      roughness: 0.25,
    });
    const bulb = new T.Mesh(new T.SphereGeometry(0.28, 14, 12), bMat);
    bulb.position.set(bx, 6.95, 0.25);
    sbGroup.add(bulb);
    beaconMats.push(bMat);
  }

  // =========================================================================
  // SET 7 (x = 720): CABINE RECLINADA ATO 8B/8C (BANCO TODO PRA TRAS + 2 MAOS TRAVADAS + CTA)
  // =========================================================================
  const reclinedWorld = new T.Group();
  reclinedWorld.position.set(720, 0, 0);
  scene.add(reclinedWorld);

  const recSun = new T.PointLight(0xfff7e8, 2.35, 8.5, 1.55);
  recSun.position.set(0.08, 0.34, 1.65);
  reclinedWorld.add(recSun);
  const recSky = new T.PointLight(0xdcecff, 1.60, 8.2, 1.55);
  recSky.position.set(-0.24, 0.12, 1.92);
  reclinedWorld.add(recSky);
  const recLow = new T.PointLight(0xf0f4fa, 1.48, 6.4, 1.55);
  recLow.position.set(0.0, -0.45, 1.45);
  reclinedWorld.add(recLow);

  const reclinedCabin = buildCarCabin(-1, {
    hasSpike: true,
    reclined: true,
    dashTex: dashReclineTex,
    consoleTex: console1Tex,
    glintTex,
    spikeTex,
    phoneTex,
  });
  reclinedWorld.add(reclinedCabin);

  // Driver reclinado 100% dentro da margem direita com AMBAS AS MAOS encostando direto no volante esquerdo!
  const driverReclined = new RicksCharacter2D('driver_reclined', 1.34, { seated: true });
  driverReclined.mesh.position.set(0.13, 0.14, 0.04);
  reclinedCabin.add(driverReclined.mesh);

  // Cartao binario limpo CTA (1 DIRIGIRIA ASSIM | 2 IRIA DE ONIBUS) 100% dentro das margens!
  const ctaBoard = new T.Mesh(
    new T.PlaneGeometry(0.90, 0.21),
    new T.MeshBasicMaterial({ map: ctaBoardTex, transparent: true })
  );
  ctaBoard.position.set(0.03, 0.72, 0.50);
  ctaBoard.visible = false;
  reclinedCabin.add(ctaBoard);

  // Cidade ensolarada passando devagar pela janela (22 km/h!)
  const recOutside = new T.Group();
  recOutside.position.set(0, -1.5, -12.0);
  reclinedWorld.add(recOutside);
  const recScroll = new T.Group();
  recOutside.add(recScroll);
  for (const ob of outSpecs) {
    const b = buildColorBuilding(ob.w, ob.h, ob.d, ob.tex);
    b.position.set(ob.x, 0, -11.5);
    recScroll.add(b);
  }

  // =========================================================================
  // CONTROLE DETERMINISTICO DE TODOS OS 8 ATOS (60.00s / 1800 QUADROS)
  // =========================================================================
  return {
    actors: [trafficChief, chiefStealth],

    update(f, t) {
      const inCity =
        t < M.ato1_espinho ||
        (t >= M.ato2_cidade && t < M.ato2_cinto) ||
        (t >= M.ato3_freio_taxis && t < M.ato4_noite_rua) ||
        (t >= M.ato7_freio_cima_hora && t < M.ato8_lanca_cautela) ||
        (t >= M.ato8_amarelo && t < M.ato8_celular_maos);
      const inCabinDay =
        (t >= M.ato1_espinho && t < M.ato2_cidade) ||
        (t >= M.ato2_cinto && t < M.ato3_freio_taxis) ||
        (t >= M.ato7_compensacao && t < M.ato7_freio_cima_hora) ||
        (t >= M.ato8_lanca_cautela && t < M.ato8_amarelo);
      const inNightStreet = t >= M.ato4_noite_rua && t < M.ato4_parafusadeira;
      const inNightDrill = t >= M.ato4_parafusadeira && t < M.ato5_persiana_multidao;
      const inCityHall = t >= M.ato5_persiana_multidao && t < M.ato6_placar_zero;
      const inScoreboard = t >= M.ato6_placar_zero && t < M.ato7_compensacao;
      const inReclined = t >= M.ato8_celular_maos;

      const isNight = inNightStreet || inNightDrill;
      const activeWorldX = inCity
        ? 0
        : inCabinDay
          ? 120
          : inNightStreet
            ? 240
            : inNightDrill
              ? 360
              : inCityHall
                ? 480
                : inScoreboard
                  ? 600
                  : 720;
      daySky.position.x = activeWorldX;
      nightSky.position.x = activeWorldX;
      daySky.visible = !isNight;
      nightSky.visible = isNight;
      scene.fog = isNight ? nightFog : dayFog;
      hemi.intensity = isNight ? 0.36 : 1.02;
      sun.intensity = isNight ? 0.25 : 1.80;
      skyFill.intensity = isNight ? 0.42 : 0.48;

      cityGroup.visible = inCity;
      interiorWorld.visible = inCabinDay;
      nightStreetWorld.visible = inNightStreet;
      nightDrillWorld.visible = inNightDrill;
      cityHallWorld.visible = inCityHall;
      scoreboardWorld.visible = inScoreboard;
      reclinedWorld.visible = inReclined;

      // Reset visibilidade de subgrupos compartilhados
      scene2Props.visible = t >= M.ato2_chefe && t < M.ato2_cinto;
      trafficLight.visible = t >= M.ato8_amarelo && t < M.ato8_celular_maos;
      skidMarks.visible =
        (t >= M.ato2_cidade && t < M.ato2_chefe) ||
        (t >= M.ato3_batida_taxis && t < M.ato4_noite_rua) ||
        (t >= M.ato7_freio_cima_hora && t < M.ato8_lanca_cautela);
      crashFxAerial.visible = false;
      crashFxCity.visible = false;
      carTaxiRaceA.visible = false;
      carTaxiRaceB.visible = false;
      trafficChief.mesh.visible = false;

      if (t < M.ato1_espinho) {
        // ATO 1A (0.00-1.62s): Avenida ensolarada + micro-ajuste (b): nuvem de fumaca/impacto nitida na batida aerea!
        const k = clamp(t / M.ato1_espinho, 0, 1);
        carRedHero.visible = true;
        carRedHero.position.set(lerp(1.4, 2.2, easeInOutCubic(k)), 0, lerp(-5.5, 3.8, k));
        carRedHero.rotation.set(0, lerp(0.10, -0.04, k), 0);

        carTealHero.visible = true;
        carTealHero.position.set(lerp(-2.4, -1.8, easeInOutCubic(k)), 0, lerp(-11.0, -1.8, k));
        carTealHero.rotation.set(0, 0.08, 0);

        // Batida bem visivel com nuvem de fumaca e detritos na pista superior esquerda da avenida!
        carTaxi.visible = true;
        carEmerald.visible = true;
        carBlue.visible = true;
        carBlue.position.set(3.6, 0, lerp(-25.0, -15.0, k));
        carBlue.rotation.set(0, 0, 0);

        const cdt = Math.max(0.22, t + 0.22);
        const rec = easeOutBack(clamp(cdt / 0.45, 0, 1));
        carTaxi.position.set(-4.15 + rec * 0.18, 0, -13.2);
        carTaxi.rotation.set(0, -0.62, 0);
        carEmerald.position.set(-5.45 - rec * 0.16, 0, -15.0);
        carEmerald.rotation.set(0, 0.85, 0);
        crashFxAerial.position.set(-4.8, 1.15, -14.1);
        updateCrashFX(crashFxAerial, cdt * 0.82);
      } else if (t < M.ato2_cidade) {
        // ATO 1B (1.62-4.50s): Close interno no espinho de aco + maos no aro do volante
        const lt = t - M.ato1_espinho;
        cabin1.visible = true;
        cabin3.visible = false;
        cabin1.userData.screenMat.map = dash1Tex;
        const expr = lt < 0.95 ? 'anxious_stare' : lt < 1.85 ? 'gulp_terror' : 'frozen_grip';
        driverNervous.draw({ t, localT: lt, expr });
        scrollBuildings.position.x = -((lt * 5.8) % 22.0) + 6.0;
        cabin1.userData.wheelGroup.rotation.z = Math.sin(t * 7.5) * 0.05;
        if (cabin1.userData.glintSprite) {
          const pulse = 0.145 + 0.032 * Math.sin(t * 11.0);
          cabin1.userData.glintSprite.scale.set(pulse, pulse, 1);
          cabin1.userData.glintSprite.material.rotation = t * 1.1;
        }
        bgCrashGroup.visible = false;
      } else if (t < M.ato2_chefe) {
        // ATO 2A (4.50-7.06s): Cidade colorida com trafego caotico e sombras de contato
        const lt = t - M.ato2_cidade;
        const k = clamp(lt / (M.ato2_chefe - M.ato2_cidade), 0, 1);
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
      } else if (t < M.ato2_cinto) {
        // ATO 2B (7.06-8.86s): Chefe em plano medio + 3 placas PARE + batida atras
        const lt = t - M.ato2_chefe;
        const expr = lt < 0.65 ? 'exasperated_talk' : lt < 1.35 ? 'shock_crash' : 'defeated_sigh';
        trafficChief.mesh.visible = true;
        trafficChief.draw({ t, localT: lt, expr });

        carRedHero.visible = false;
        carBlue.visible = false;
        carTealHero.visible = false;
        carTaxi.visible = true;
        carEmerald.visible = true;

        const crashT = 0.65;
        if (lt < crashT) {
          const p = clamp(lt / crashT, 0, 1);
          carTaxi.position.set(lerp(-4.6, -6.55, p), 0, lerp(-2.6, -4.45, p));
          carTaxi.rotation.set(0, -2.25, 0);
          carEmerald.position.set(lerp(-8.1, -7.55, p), 0, lerp(-10.2, -6.05, p));
          carEmerald.rotation.set(0, 0.36, 0);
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
      } else if (t < M.ato3_freio_taxis) {
        // ATO 2C/2D (8.86-12.02s): Motorista colocando cinto a 118 km/h + maos no volante + batida janela
        const lt = t - M.ato2_cinto;
        cabin1.visible = false;
        cabin3.visible = true;
        riskBanner.visible = false;
        cabin3.userData.screenMat.map = dash3Tex;
        const beltProgress = clamp((lt - 0.08) / 0.85, 0, 1);
        const expr = lt < 0.90 ? 'smug_cool' : lt < 1.50 ? 'smug_grin' : 'laugh_accel';
        driverSmug.draw({ t, localT: lt, expr, beltProgress });
        const accelDist = lt * 5.2 + Math.max(0, lt - 0.9) * Math.max(0, lt - 0.9) * 3.8;
        scrollBuildings.position.x = ((accelDist) % 22.0) - 10.0;
        cabin3.userData.wheelGroup.rotation.z = Math.sin(t * 9.0) * 0.05;

        bgCrashGroup.visible = t >= M.ato2_batida_fundo - 0.35;
        if (bgCrashGroup.visible) {
          const cdt = t - (M.ato2_batida_fundo + 0.20);
          if (cdt < 0) {
            const appr = clamp((cdt + 0.55) / 0.55, 0, 1);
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
      } else if (t < M.ato3_batida_taxis) {
        // ATO 3A (12.02-14.74s): Tracking lateral nos taxis com freios de corrida vermelhos!
        const lt = t - M.ato3_freio_taxis;
        const k = clamp(lt / (M.ato3_batida_taxis - M.ato3_freio_taxis), 0, 1);
        carRedHero.visible = false;
        carTealHero.visible = false;
        carTaxi.visible = false;
        carEmerald.visible = false;
        carBlue.visible = true;
        carBlue.position.set(-3.8, 0, lerp(-24, -6, k));
        carBlue.rotation.set(0, 0, 0);

        carTaxiRaceA.visible = true;
        carTaxiRaceA.position.set(2.2, 0, lerp(14.0, -14.0, k));
        carTaxiRaceA.rotation.set(0, Math.PI, 0);

        carTaxiRaceB.visible = true;
        carTaxiRaceB.position.set(-1.6, 0, lerp(20.0, -8.0, k));
        carTaxiRaceB.rotation.set(0, Math.PI, 0);
      } else if (t < M.ato4_noite_rua) {
        // ATO 3B (14.74-16.88s): Resultado? Taxis com freio de corrida batendo do mesmo jeito!
        const lt = t - M.ato3_batida_taxis;
        carRedHero.visible = false;
        carTealHero.visible = false;
        carTaxi.visible = false;
        carEmerald.visible = false;
        carBlue.visible = false;
        carTaxiRaceA.visible = true;
        carTaxiRaceB.visible = true;

        const hitT = 0.45;
        if (lt < hitT) {
          const p = clamp(lt / hitT, 0, 1);
          carTaxiRaceA.position.set(lerp(-3.8, -1.25, p), 0, -5.8);
          carTaxiRaceA.rotation.set(0, Math.PI * 0.42, 0);
          carTaxiRaceB.position.set(lerp(4.4, 1.45, p), 0, -6.2);
          carTaxiRaceB.rotation.set(0, -Math.PI * 0.48, 0);
        } else {
          const dt = lt - hitT;
          const rec = easeOutBack(clamp(dt / 0.28, 0, 1));
          const bnc = Math.exp(-dt * 4.5) * Math.sin(dt * 19.0);
          carTaxiRaceA.position.set(-1.25 - rec * 0.28, Math.abs(bnc) * 0.30, -5.8 + rec * 0.22);
          carTaxiRaceA.rotation.set(bnc * 0.18, Math.PI * 0.42 - rec * 0.28, bnc * 0.20);
          carTaxiRaceB.position.set(1.45 + rec * 0.26, Math.abs(bnc) * 0.28, -6.2 - rec * 0.22);
          carTaxiRaceB.rotation.set(-bnc * 0.18, -Math.PI * 0.48 + rec * 0.32, -bnc * 0.18);
          crashFxCity.position.set(0.10, 1.15, -6.0);
          updateCrashFX(crashFxCity, dt);
        }
      } else if (t < M.ato4_parafusadeira) {
        // ATO 4A (16.88-19.12s): Virada noturna com luz azul de poste - chefe andando de carro em carro!
        const lt = t - M.ato4_noite_rua;
        const k = clamp(lt / (M.ato4_parafusadeira - M.ato4_noite_rua), 0, 1);
        chiefStealth.draw({ t });
        chiefStealth.mesh.position.set(-6.15, 0.18, lerp(2.0, -1.6, k));
      } else if (t < M.ato5_persiana_multidao) {
        // ATO 4B/4C (19.12-24.26s): Close extremo da parafusadeira fixando o espinho metalico!
        const lt = t - M.ato4_parafusadeira;
        const drilling = t < M.ato4_revelacao_noite;
        const drillOut = clamp((t - (M.ato4_revelacao_noite - 0.35)) / 0.55, 0, 1);
        const vibX = drilling ? Math.sin(t * 72.0) * 0.006 : 0;
        const vibY = drilling ? Math.cos(t * 64.0) * 0.006 : 0;
        powerDrill.visible = drillOut < 0.99;
        powerDrill.position.set(-0.20 + drillOut * 0.65 + vibX, -0.15 - drillOut * 0.18 + vibY, 0.40 + drillOut * 0.45);
        powerDrill.userData.chuckGroup.rotation.z = t * 26.0;

        // Faiscas metalicas girando enquanto parafusa
        const sparks = powerDrill.userData.sparks;
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          sp.visible = drilling;
          if (!drilling) continue;
          const u = sp.userData;
          const life = (lt * 3.4 + u.phase) % 1.0;
          const r = 0.04 + life * 0.28 * u.speed;
          sp.position.set(Math.cos(u.ang) * r, Math.sin(u.ang) * r - life * life * 0.12, life * 0.12);
          sp.rotation.z = u.ang;
          sp.scale.setScalar(1.1 - life * 0.7);
        }
        drillSparkLight.intensity = drilling ? 3.5 + Math.sin(t * 48.0) * 1.4 : 0.0;

        if (nightCabin.userData.glintSprite) {
          const pulse = 0.14 + 0.04 * Math.sin(t * 10.0);
          nightCabin.userData.glintSprite.scale.set(pulse, pulse, 1);
          nightCabin.userData.glintSprite.material.rotation = t * 1.2;
        }
      } else if (t < M.ato6_placar_zero) {
        // ATO 5A/5B (24.26-30.52s): Multidao na Prefeitura vista pela persiana + Chefe tomando cafe!
        for (let i = 0; i < protesters.length; i++) {
          const p = protesters[i];
          p.actor.draw({ t, shirt: p.shirt, phase: p.phase });
          if (p.signGroup) {
            p.signGroup.rotation.z = Math.sin(t * 7.5 + p.phase) * 0.14;
            p.signGroup.position.y = -0.35 + Math.abs(Math.sin(t * 8.5 + p.phase)) * 0.18;
          }
        }
        const inCoffee = t >= M.ato5_chefe_cafe;
        chiefCoffee.mesh.visible = inCoffee;
        if (inCoffee) {
          chiefCoffee.draw({ t, localT: t - M.ato5_chefe_cafe });
        }
      } else if (t < M.ato7_compensacao) {
        // ATO 6 (30.52-37.60s): Placar mecanico gigante virando 00 -> 01 -> 02 -> 30!
        let flipProg = -1;
        if (t < M.ato6_placar_um) {
          leftDigitMat.map = digit0DustyTex;
          rightDigitMat.map = digit0DustyTex;
        } else if (t < M.ato6_placar_dois) {
          leftDigitMat.map = digit0CleanTex;
          rightDigitMat.map = digit1Tex;
          flipProg = clamp((t - M.ato6_placar_um) / 0.22, 0, 1);
        } else if (t < M.ato6_placar_trinta) {
          leftDigitMat.map = digit0CleanTex;
          rightDigitMat.map = digit2Tex;
          flipProg = clamp((t - M.ato6_placar_dois) / 0.22, 0, 1);
        } else {
          leftDigitMat.map = digit3WinTex;
          rightDigitMat.map = digit0WinTex;
          flipProg = clamp((t - M.ato6_placar_trinta) / 0.22, 0, 1);
        }

        if (flipProg >= 0 && flipProg < 0.99) {
          flipLeafPivot.visible = true;
          flipLeafPivot.rotation.x = flipProg * Math.PI;
        } else {
          flipLeafPivot.visible = false;
        }

        const winOn = t >= M.ato6_placar_trinta;
        for (let i = 0; i < beaconMats.length; i++) {
          beaconMats[i].emissiveIntensity = winOn ? 1.4 + 0.8 * Math.sin(t * 16.0 + i * 2.0) : 0.0;
        }
      } else if (t < M.ato7_freio_cima_hora) {
        // ATO 7A/7B (37.60-43.38s): Compensacao de Risco + cinto acelerando a 142 km/h!
        const lt = t - M.ato7_compensacao;
        cabin1.visible = false;
        cabin3.visible = true;
        cabin3.userData.screenMat.map = dashFastTex;
        riskBanner.visible = t < M.ato7_cinto_acelera;
        const expr = t < M.ato7_cinto_acelera ? 'smug_grin' : 'laugh_accel';
        driverSmug.draw({ t, localT: 2.4 + lt, expr, beltProgress: 1.0 });
        scrollBuildings.position.x = ((lt * 14.5) % 22.0) - 10.0;
        cabin3.userData.wheelGroup.rotation.z = Math.sin(t * 12.0) * 0.06;
        bgCrashGroup.visible = false;
      } else if (t < M.ato8_lanca_cautela) {
        // ATO 7C (43.38-45.46s): Freio bom -> freando em cima da hora a 1 palmo da traseira!
        const lt = t - M.ato7_freio_cima_hora;
        const p = easeOutCubic(clamp(lt / 1.25, 0, 1));
        carRedHero.visible = false;
        carTealHero.visible = false;
        carTaxi.visible = false;
        carEmerald.visible = false;
        carBlue.visible = true;
        carBlue.position.set(1.8, 0, -6.2);
        carBlue.rotation.set(0, Math.PI, 0);

        carTaxiRaceA.visible = true;
        carTaxiRaceA.position.set(1.8, 0, lerp(5.2, -1.65, p));
        carTaxiRaceA.rotation.set(p > 0.72 ? (1 - p) * 0.25 : 0, Math.PI, 0);
      } else if (t < M.ato8_amarelo) {
        // ATO 8A1 (45.46-47.90s): Mas com uma lanca apontada pro peito? Cautela total a 28 km/h!
        const lt = t - M.ato8_lanca_cautela;
        cabin1.visible = true;
        cabin3.visible = false;
        cabin1.userData.screenMat.map = dashSlowTex;
        driverNervous.draw({ t, localT: lt, expr: 'frozen_grip' });
        scrollBuildings.position.x = -((lt * 2.2) % 22.0) + 6.0;
        cabin1.userData.wheelGroup.rotation.z = Math.sin(t * 4.0) * 0.02;
        if (cabin1.userData.glintSprite) {
          const pulse = 0.145 + 0.030 * Math.sin(t * 10.0);
          cabin1.userData.glintSprite.scale.set(pulse, pulse, 1);
          cabin1.userData.glintSprite.material.rotation = t * 1.1;
        }
        bgCrashGroup.visible = false;
      } else if (t < M.ato8_celular_maos) {
        // ATO 8A2 (47.90-50.54s): Todo mundo freando no AMARELO com distancia gigante!
        const lt = t - M.ato8_amarelo;
        const p = easeOutCubic(clamp(lt / 1.05, 0, 1));
        carRedHero.visible = true;
        carRedHero.position.set(-2.4, 0, lerp(3.5, -1.2, p));
        carRedHero.rotation.set(0, Math.PI, 0);

        carTealHero.visible = true;
        carTealHero.position.set(2.4, 0, lerp(4.2, -0.8, p));
        carTealHero.rotation.set(0, Math.PI, 0);

        carTaxi.visible = true;
        carTaxi.position.set(-2.4, 0, lerp(13.5, 8.8, p));
        carTaxi.rotation.set(0, Math.PI, 0);

        carBlue.visible = true;
        carBlue.position.set(2.4, 0, lerp(14.5, 9.5, p));
        carBlue.rotation.set(0, Math.PI, 0);

        carEmerald.visible = false;
      } else {
        // ATO 8B/8C (50.54-60.00s): Viciado no celular com DUAS MAOS travadas no volante e banco TODO PRA TRAS + CTA!
        const lt = t - M.ato8_celular_maos;
        driverReclined.draw({ t, localT: lt });
        recScroll.position.x = -((lt * 1.8) % 22.0) + 4.0;
        reclinedCabin.userData.wheelGroup.rotation.z = Math.sin(t * 6.0) * 0.02;
        if (reclinedCabin.userData.glintSprite) {
          const pulse = 0.105 + 0.022 * Math.sin(t * 11.0);
          reclinedCabin.userData.glintSprite.scale.set(pulse, pulse, 1);
          reclinedCabin.userData.glintSprite.material.rotation = t * 1.2;
        }
        ctaBoard.visible = t >= M.ato8_cta;
        if (ctaBoard.visible) {
          const pop = easeOutBack(clamp((t - M.ato8_cta) / 0.35, 0, 1));
          ctaBoard.scale.setScalar(0.88 + 0.12 * pop);
        }
      }

      const wheelSpin = t * 14.0;
      for (const car of [
        carRedHero, carTealHero, carTaxi, carEmerald, carBlue,
        carTaxiRaceA, carTaxiRaceB, bgCarTeal, bgCarTaxi,
      ]) {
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

      if (t < M.ato1_espinho) {
        // ATO 1A: Aereo inclinado da avenida ensolarada (Frame 0 poster!)
        const k = easeOutCubic(clamp(t / M.ato1_espinho, 0, 1));
        fov = 48;
        pos.set(lerp(8.2, 6.8, k), lerp(7.2, 6.2, k), lerp(8.8, 11.8, k));
        look.set(lerp(-0.6, 0.0, k), 1.0, lerp(-5.5, -2.5, k));
      } else if (t < M.ato2_cidade) {
        // ATO 1B: Close interno espinho de aco + motorista com maos no volante
        const lt = t - M.ato1_espinho;
        const k = easeOutCubic(clamp(lt / (M.ato2_cidade - M.ato1_espinho), 0, 1));
        const vibY = Math.sin(t * 24.0) * 0.006;
        const vibX = Math.cos(t * 17.0) * 0.004;
        fov = lerp(46.0, 44.0, k);
        pos.set(120 + lerp(-0.07, -0.03, k) + vibX, 0.20 + vibY, lerp(2.54, 2.38, k));
        look.set(120 - 0.04, 0.14, 0.0);
      } else if (t < M.ato2_chefe) {
        // ATO 2A: Plano aberto elevado da cidade colorida
        const lt = t - M.ato2_cidade;
        const k = easeOutCubic(clamp(lt / (M.ato2_chefe - M.ato2_cidade), 0, 1));
        fov = 48;
        pos.set(lerp(-4.4, -1.8, k), lerp(10.6, 7.8, k), lerp(17.2, 11.4, k));
        look.set(lerp(-0.2, -0.8, k), 2.1, lerp(-11.0, -15.0, k));
      } else if (t < M.ato2_cinto) {
        // ATO 2B: Chefe em plano medio (coxa/joelho pra cima) + 3 PARE + batida
        const lt = t - M.ato2_chefe;
        const settle = easeOutCubic(clamp(lt / 0.25, 0, 1));
        const crashShake = lt >= 0.65 && lt < 0.95 ? Math.sin(lt * 55.0) * 0.055 * (1 - (lt - 0.65) / 0.30) : 0;
        fov = 44;
        pos.set(-9.12 + crashShake, 2.02, lerp(5.82, 5.62, settle));
        look.set(-8.44 + crashShake * 0.5, 2.00, -2.5);
      } else if (t < M.ato2_batida_fundo) {
        // ATO 2C: Close interno colocando cinto + maos no volante
        const lt = t - M.ato2_cinto;
        const k = easeOutCubic(clamp(lt / (M.ato2_batida_fundo - M.ato2_cinto), 0, 1));
        fov = lerp(46.0, 44.5, k);
        pos.set(120 + lerp(0.07, 0.04, k), 0.20 + Math.sin(t * 21.0) * 0.005, lerp(2.54, 2.42, k));
        look.set(120 + 0.05, 0.14, 0.0);
      } else if (t < M.ato3_freio_taxis) {
        // ATO 2D: Punch-in rindo + batida verde/amarelo na janela
        const lt = t - M.ato2_batida_fundo;
        const k = easeOutCubic(clamp(lt / (M.ato3_freio_taxis - M.ato2_batida_fundo), 0, 1));
        const crashShake = lt >= 0.20 && lt < 0.55 ? Math.sin(lt * 60.0) * 0.025 * (1 - (lt - 0.20) / 0.35) : 0;
        fov = lerp(45.5, 43.8, k);
        pos.set(120 + lerp(0.03, -0.02, k) + crashShake, 0.22 + crashShake * 0.5, lerp(2.54, 2.38, k));
        look.set(120 + lerp(0.06, 0.08, k), 0.16, -0.30);
      } else if (t < M.ato3_batida_taxis) {
        // ATO 3A: Tracking lateral acompanhando o taxi inteiro com freio de corrida vermelho + aerofolio!
        const lt = t - M.ato3_freio_taxis;
        const k = clamp(lt / (M.ato3_batida_taxis - M.ato3_freio_taxis), 0, 1);
        const zCar = lerp(14.0, -14.0, k);
        fov = 47;
        pos.set(8.5, 1.75, zCar + 2.8);
        look.set(1.4, 0.90, zCar - 0.8);
      } else if (t < M.ato4_noite_rua) {
        // ATO 3B: Corte frontal/3-4 na batida dos taxis de corrida!
        const lt = t - M.ato3_batida_taxis;
        const shake = lt >= 0.45 && lt < 0.85 ? Math.sin(lt * 58.0) * 0.09 * (1 - (lt - 0.45) / 0.40) : 0;
        fov = 45;
        pos.set(0.2 + shake, 2.45 + shake * 0.5, lerp(2.8, 1.6, easeOutCubic(clamp(lt / 1.8, 0, 1))));
        look.set(0.0, 1.05, -6.0);
      } else if (t < M.ato4_parafusadeira) {
        // ATO 4A: Rua noturna iluminada por postes azuis + chefe 100% inteiro andando entre carros estacionados!
        const lt = t - M.ato4_noite_rua;
        const k = clamp(lt / (M.ato4_parafusadeira - M.ato4_noite_rua), 0, 1);
        fov = 46;
        pos.set(240 + lerp(-4.1, -4.3, k), 1.98, lerp(7.4, 4.4, k));
        look.set(240 - 6.1, 1.48, lerp(0.8, -3.2, k));
      } else if (t < M.ato4_revelacao_noite) {
        // ATO 4B: CLOSE EXTREMO 3/4 NA PARAFUSADEIRA FIXANDO O ESPINHO NO VOLANTE (volante + espinho + broca + faiscas)!
        const lt = t - M.ato4_parafusadeira;
        const k = easeOutCubic(clamp(lt / (M.ato4_revelacao_noite - M.ato4_parafusadeira), 0, 1));
        const microShake = Math.sin(t * 58.0) * 0.005;
        fov = lerp(45, 43, k);
        pos.set(360 + lerp(0.14, 0.06, k) + microShake, 0.16 + microShake, lerp(2.12, 1.96, k));
        look.set(360 - 0.18, -0.08, 0.30);
      } else if (t < M.ato5_persiana_multidao) {
        // ATO 4C: Revelacao lateral noturna do espinho parafusado apontando pro peito!
        const lt = t - M.ato4_revelacao_noite;
        const k = easeOutCubic(clamp(lt / (M.ato5_persiana_multidao - M.ato4_revelacao_noite), 0, 1));
        fov = 44;
        pos.set(360 + lerp(-0.08, 0.22, k), 0.18, lerp(2.15, 2.38, k));
        look.set(360 - 0.16, 0.02, 0.25);
      } else if (t < M.ato5_chefe_cafe) {
        // ATO 5A: Multidao na porta da Prefeitura vista por dentro pela persiana!
        const lt = t - M.ato5_persiana_multidao;
        const k = easeInOutCubic(clamp(lt / (M.ato5_chefe_cafe - M.ato5_persiana_multidao), 0, 1));
        fov = 46;
        pos.set(480 + lerp(-0.28, 0.28, k), 1.05, lerp(2.15, 1.72, k));
        look.set(480 + lerp(0.10, -0.10, k), 0.15, -7.2);
      } else if (t < M.ato6_placar_zero) {
        // ATO 5B: Close medio no Chefe tomando cafe tranquilo na Prefeitura!
        const lt = t - M.ato5_chefe_cafe;
        const k = easeOutCubic(clamp(lt / (M.ato6_placar_zero - M.ato5_chefe_cafe), 0, 1));
        fov = lerp(46, 43, k);
        pos.set(480 + lerp(0.10, 0.0, k), 0.62, lerp(3.32, 3.05, k));
        look.set(480, 0.50, 0.4);
      } else if (t < M.ato6_placar_zoom) {
        // ATO 6A: Contraplonge dramatico subindo pela Prefeitura ate o placar 00 sob ceu azul claro!
        const lt = t - M.ato6_placar_zero;
        const k = easeInOutCubic(clamp(lt / (M.ato6_placar_zoom - M.ato6_placar_zero), 0, 1));
        fov = lerp(48, 45, k);
        pos.set(600 + lerp(-1.8, 0.0, k), lerp(3.6, 8.2, k), lerp(15.2, 13.0, k));
        look.set(600, lerp(11.8, 15.2, k), -1.8);
      } else if (t < M.ato7_compensacao) {
        // ATO 6B: Contraplonge no placar mecanico gigante virando 0 -> 1 -> 2 -> 30 (100% dentro das margens!)
        const lt = t - M.ato6_placar_zoom;
        const k = easeOutCubic(clamp(lt / (M.ato7_compensacao - M.ato6_placar_zoom), 0, 1));
        fov = lerp(45.5, 43.5, k);
        pos.set(600, lerp(9.8, 11.2, k), lerp(12.8, 11.8, k));
        look.set(600, 15.1, -1.8);
      } else if (t < M.ato7_cinto_acelera) {
        // ATO 7A: Compensacao de Risco (cartao limpo + motorista acelerando a 142 km/h)
        const lt = t - M.ato7_compensacao;
        const k = easeOutCubic(clamp(lt / (M.ato7_cinto_acelera - M.ato7_compensacao), 0, 1));
        fov = lerp(47, 45, k);
        pos.set(120 + lerp(0.06, 0.02, k), 0.24, lerp(2.68, 2.52, k));
        look.set(120 + 0.04, 0.22, 0.0);
      } else if (t < M.ato7_freio_cima_hora) {
        // ATO 7B: Punch-in aceleracao cinto
        const lt = t - M.ato7_cinto_acelera;
        const k = easeOutCubic(clamp(lt / (M.ato7_freio_cima_hora - M.ato7_cinto_acelera), 0, 1));
        fov = lerp(45, 42.5, k);
        pos.set(120 + 0.04, 0.19 + Math.sin(t * 28.0) * 0.007, lerp(2.46, 2.28, k));
        look.set(120 + 0.06, 0.14, 0.0);
      } else if (t < M.ato8_lanca_cautela) {
        // ATO 7C: Close baixo de rua - taxi freando a 1 palmo da traseira!
        const lt = t - M.ato7_freio_cima_hora;
        const k = easeOutCubic(clamp(lt / (M.ato8_lanca_cautela - M.ato7_freio_cima_hora), 0, 1));
        fov = 45;
        pos.set(lerp(6.4, 5.4, k), 1.45, lerp(0.5, -2.8, k));
        look.set(1.6, 0.78, -4.0);
      } else if (t < M.ato8_amarelo) {
        // ATO 8A1: Com lanca apontada pro peito -> cautela a 28 km/h
        const lt = t - M.ato8_lanca_cautela;
        const k = easeOutCubic(clamp(lt / (M.ato8_amarelo - M.ato8_lanca_cautela), 0, 1));
        fov = lerp(45.5, 43.5, k);
        pos.set(120 - 0.05, 0.20, lerp(2.50, 2.34, k));
        look.set(120 - 0.05, 0.14, 0.0);
      } else if (t < M.ato8_celular_maos) {
        // ATO 8A2: Semaforo AMARELO brilhando em destaque + todos os carros parando longe!
        const lt = t - M.ato8_amarelo;
        const k = easeOutCubic(clamp(lt / (M.ato8_celular_maos - M.ato8_amarelo), 0, 1));
        fov = 48;
        pos.set(lerp(5.2, 3.6, k), lerp(4.2, 3.8, k), lerp(9.8, 11.4, k));
        look.set(-1.4, 2.5, -5.5);
      } else if (t < M.ato8_cta) {
        // ATO 8B: Viciado no celular com DUAS MAOS TRAVADAS no volante e BANCO TODO PRA TRAS (sem corte lateral!)
        const lt = t - M.ato8_celular_maos;
        const k = easeOutCubic(clamp(lt / (M.ato8_cta - M.ato8_celular_maos), 0, 1));
        fov = lerp(48.5, 47.0, k);
        pos.set(720 + lerp(0.05, 0.08, k), 0.21, lerp(2.78, 2.66, k));
        look.set(720 + 0.02, 0.15, 0.0);
      } else {
        // ATO 8C: Fechamento CTA binario (1 DIRIGIRIA ASSIM | 2 IRIA DE ONIBUS) 100% inteiro!
        const lt = t - M.ato8_cta;
        const k = easeOutCubic(clamp(lt / (60.0 - M.ato8_cta), 0, 1));
        fov = lerp(47.5, 46.0, k);
        pos.set(720 + 0.05, 0.24, lerp(2.74, 2.62, k));
        look.set(720 + 0.02, 0.20, 0.0);
      }

      return { fov, pos, look, dof, focusDist, blurAmt, blurDir, radialBlur };
    },
  };
}

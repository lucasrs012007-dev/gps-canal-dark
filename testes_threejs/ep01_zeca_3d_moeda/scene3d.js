// scene3d.js - Mundo 3D completo do EP01 Zeca 3D (Moeda do Arranha-Ceu!)
// 100% geometria esculpida (ExtrudeGeometry / LatheGeometry / CatmullRomCurve3 / CylinderGeometry com borda serrilhada)
// 3 camadas reais de profundidade (calcada/avenida + arranha-ceu de 92m com mirante + nuvens 3D/skyline/colinas)
// Regra critica da zona morta da legenda (66%..78%): zero placas baixas que possam cruzar a legenda!
import * as THREE from './vendor/three.module.min.js';
import {
  createAsphaltTexture,
  createAwningTexture,
  createBarkTextures,
  createBrushedSteelTextures,
  createCoinEdgeTextures,
  createCoinFaceTextures,
  createEnamelSignTexture,
  createFacadeTextures,
  createFoliageTextures,
  createGrassTexture,
  createHillTexture,
  createLimestoneLobbyTextures,
  createSidewalkCrackTexture,
  createSidewalkTexture,
  createSkyDomeTexture,
  createSkyscraperFacadeTextures,
  mulberry32,
} from './textures.js';

function organicDisplace(geo, amp, seed) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 3.7 + seed * 1.1) * Math.cos(v.y * 4.3 + seed * 0.7)
      + 0.55 * Math.sin(v.z * 5.9 + v.x * 2.3 + seed * 1.9);
    const s = 1.0 + n * amp;
    pos.setXYZ(i, v.x * s, v.y * s, v.z * s);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Arvore carvalho com tronco sulcado, galhos reais e copa em 3 tons (ref_08..12). */
function makeTree(barkMat, foliageMats, height = 5.0, crownR = 2.05, seed = 1) {
  const rand = mulberry32(seed * 97 + 13);
  const g = new THREE.Group();

  const trunkPts = [
    new THREE.Vector2(0.48, 0.0),
    new THREE.Vector2(0.36, 0.55),
    new THREE.Vector2(0.31, height * 0.42),
    new THREE.Vector2(0.25, height * 0.78),
    new THREE.Vector2(0.16, height * 1.02),
  ];
  const trunk = new THREE.Mesh(new THREE.LatheGeometry(trunkPts, 12), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const branchSpecs = [
    { y: height * 0.58, len: crownR * 0.94, r0: 0.15, r1: 0.06, az: 0.4, tilt: 0.94 },
    { y: height * 0.64, len: crownR * 0.90, r0: 0.14, r1: 0.06, az: 2.35, tilt: 0.88 },
    { y: height * 0.70, len: crownR * 0.84, r0: 0.13, r1: 0.06, az: 4.15, tilt: 0.82 },
    { y: height * 0.78, len: crownR * 0.76, r0: 0.12, r1: 0.05, az: 5.55, tilt: 0.72 },
    { y: height * 0.86, len: crownR * 0.64, r0: 0.10, r1: 0.05, az: 1.35, tilt: 0.55 },
  ];

  const leafCenters = [
    [0, height + crownR * 0.46, 0, crownR * 0.60, 0],
    [0.34, height + crownR * 0.72, -0.20, crownR * 0.45, 0],
    [-0.44, height + crownR * 0.60, 0.28, crownR * 0.46, 1],
  ];

  for (let i = 0; i < branchSpecs.length; i++) {
    const b = branchSpecs[i];
    const az = b.az + (rand() - 0.5) * 0.35;
    const bGeo = new THREE.CylinderGeometry(b.r1, b.r0, b.len, 8);
    bGeo.translate(0, b.len * 0.5, 0);
    const branch = new THREE.Mesh(bGeo, barkMat);
    branch.position.y = b.y;
    branch.rotation.order = 'YXZ';
    branch.rotation.y = az;
    branch.rotation.x = b.tilt;
    branch.castShadow = true;
    branch.receiveShadow = true;
    g.add(branch);

    const tipX = Math.sin(az) * Math.sin(b.tilt) * b.len;
    const tipZ = Math.cos(az) * Math.sin(b.tilt) * b.len;
    const tipY = b.y + Math.cos(b.tilt) * b.len;
    leafCenters.push([tipX, tipY + 0.14, tipZ, crownR * (0.42 + rand() * 0.15), i % 3]);
    leafCenters.push([
      tipX * 0.76 + (rand() - 0.5) * 0.52,
      tipY + 0.56 + rand() * 0.32,
      tipZ * 0.76 + (rand() - 0.5) * 0.52,
      crownR * (0.35 + rand() * 0.14),
      (i + 1) % 3,
    ]);
  }

  for (let i = 0; i < leafCenters.length; i++) {
    const [lx, ly, lz, lr, matIdx] = leafCenters[i];
    const geo = organicDisplace(new THREE.IcosahedronGeometry(lr, 2), 0.15, seed * 19 + i);
    const puff = new THREE.Mesh(geo, foliageMats[matIdx]);
    puff.position.set(lx, ly, lz);
    puff.scale.set(1.12, 0.80, 1.06);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }
  return g;
}

/** Tufos de grama 3D instanciados ao longo das faixas verdes (1 draw call). */
function buildGrassTufts(scene) {
  const rand = mulberry32(202688);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0);
  bladeShape.quadraticCurveTo(-0.032, 0.22, 0.015, 0.42);
  bladeShape.quadraticCurveTo(0.036, 0.18, 0.045, 0);
  bladeShape.closePath();

  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 4);
  const mat = new THREE.MeshStandardMaterial({ color: 0x82b339, roughness: 0.84, side: THREE.DoubleSide });

  const positions = [];
  for (let z = -22; z <= 14; z += 0.48) {
    for (let k = 0; k < 2; k++) {
      positions.push([7.1 + rand() * 2.2, 0.0, z + (rand() - 0.5) * 0.45, 0.72 + rand() * 0.68]);
      if (z > 1.5 || z < -15.5) {
        positions.push([-7.1 - rand() * 2.2, 0.0, z + (rand() - 0.5) * 0.45, 0.72 + rand() * 0.68]);
      }
    }
  }

  const inst = new THREE.InstancedMesh(bladeGeo, mat, positions.length * 3);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0x8dbd3f, 0x76a632, 0x9bc94d, 0x628f27];

  let idx = 0;
  for (const [px, py, pz, sc] of positions) {
    for (let b = 0; b < 3; b++) {
      dummy.position.set(px + (rand() - 0.5) * 0.12, py, pz + (rand() - 0.5) * 0.12);
      dummy.rotation.set((rand() - 0.5) * 0.28, b * 1.05 + rand() * 0.7, (rand() - 0.5) * 0.24);
      dummy.scale.set(sc * (0.85 + rand() * 0.35), sc * (0.80 + rand() * 0.55), 1);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      color.setHex(palette[Math.floor(rand() * palette.length)]);
      inst.setColorAt(idx, color);
      idx++;
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.receiveShadow = true;
  scene.add(inst);
}

/**
 * OBJETO HEROI 3D: MOEDA ESCULPIDA EM ALTA DEFINICAO + FITAS 3D DE FLUXO DE AR (RESISTENCIA DO AR)
 * - CylinderGeometry de 64 segmentos com borda serrilhada + relevo bimetalico (bumpMap)
 * - 2 aneis chanfrados (TorusGeometry) nas quinas superior e inferior para brilho metalico real
 * - 8 fitas aerodinamicas 3D (CatmullRomCurve3 + TubeGeometry) curvando para cima ao bater na moeda
 * - 16 particulas de vento deslizando pelas fitas mostrando visualmente o "freio do ar" (~45 km/h)
 */
function buildHeroCoinRig() {
  const rig = new THREE.Group();
  const frontTex = createCoinFaceTextures(false);
  const backTex = createCoinFaceTextures(true);
  const edgeTex = createCoinEdgeTextures();

  const edgeMat = new THREE.MeshStandardMaterial({
    map: edgeTex.map,
    bumpMap: edgeTex.bumpMap,
    bumpScale: 0.045,
    metalness: 0.76,
    roughness: 0.24,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex.map,
    bumpMap: frontTex.bumpMap,
    bumpScale: 0.055,
    metalness: 0.64,
    roughness: 0.24,
  });
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex.map,
    bumpMap: backTex.bumpMap,
    bumpScale: 0.055,
    metalness: 0.64,
    roughness: 0.24,
  });
  const rimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c84e,
    metalness: 0.84,
    roughness: 0.20,
  });

  function makeCoinMesh(radius = 0.66, thickness = 0.115) {
    const coinGrp = new THREE.Group();
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, thickness, 64, 1),
      [edgeMat, frontMat, backMat]
    );
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    coinGrp.add(cyl);

    for (const sy of [thickness * 0.48, -thickness * 0.48]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.975, thickness * 0.16, 12, 64), rimGoldMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = sy;
      coinGrp.add(rim);
    }
    return coinGrp;
  }

  // 1. Moeda Heroi grande para o detalhe DoF (S19..S20)
  const heroCoin = makeCoinMesh(0.68, 0.12);
  rig.add(heroCoin);

  // 2. Fitas 3D de fluxo de ar subindo pelas laterais da moeda (NUNCA cruzam o rosto '1 REAL' nem a zona da legenda 66..78%!)
  const airFlowGrp = new THREE.Group();
  const streamMat = new THREE.MeshBasicMaterial({
    color: 0x9ce2ff,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  const beadMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });

  const airCurves = [];
  const airBeads = [];
  // Angulos laterais/traseiros (evita frente +Z para nao cortar a face '1 REAL' na camera!)
  const flowAngles = [-0.35, 0.10, 0.55, Math.PI - 0.55, Math.PI - 0.10, Math.PI + 0.35];
  for (let i = 0; i < flowAngles.length; i++) {
    const a = flowAngles[i];
    const ca = Math.cos(a), sa = Math.sin(a);
    const pts = [
      new THREE.Vector3(ca * 0.44, -0.78, sa * 0.44),
      new THREE.Vector3(ca * 0.72, -0.34, sa * 0.72),
      new THREE.Vector3(ca * 0.96, 0.08, sa * 0.96),
      new THREE.Vector3(ca * 0.88, 0.58, sa * 0.88),
      new THREE.Vector3(ca * 1.04, 1.08, sa * 1.04),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    airCurves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.013, 6, false), streamMat);
    airFlowGrp.add(tube);

    for (let k = 0; k < 2; k++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), beadMat);
      bead.scale.set(0.7, 2.3, 0.7);
      airFlowGrp.add(bead);
      airBeads.push({ mesh: bead, curve, phase: (i * 0.17 + k * 0.5) % 1.0 });
    }
  }
  rig.add(airFlowGrp);

  // Posiciona o palco aereo do heroi perto das nuvens 3D e do topo da torre (fundo desfocado rico!)
  rig.position.set(2.4, 48.0, -3.5);
  rig.visible = false;

  // 3. Moeda dinamica de cena (queda do mirante, mergulho aereo, impacto e peteleco no Zeca!)
  const fallingCoin = makeCoinMesh(0.21, 0.044);

  // Rastro luminoso de "bala" (usado APENAS na imaginacao do Zeca em S08!)
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bulletTrail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.6, 14, 1, true), trailMat);
  bulletTrail.position.y = 1.85;
  bulletTrail.visible = false;
  fallingCoin.add(bulletTrail);

  rig.userData.heroCoin = heroCoin;
  rig.userData.airFlowGrp = airFlowGrp;
  rig.userData.airBeads = airBeads;
  fallingCoin.userData.bulletTrail = bulletTrail;

  return { heroCoinRig: rig, fallingCoin };
}

/**
 * ARRANHA-CEU ART-DECO DE 92 METROS COM MIRANTE NO TOPO (y = 88m)
 * - Base de pedra calcaria texturizada com bumpMap + janelas Art-Deco na fachada frontal e lateral!
 * - Sacada/Mirante em balanco no topo (y = 88.0) com guarda-corpo de aco/vidro, binoculo e placa ALTA ("MIRANTE / 380m")
 */
function buildSkyscraper3D(steel) {
  const g = new THREE.Group();
  const fac = createSkyscraperFacadeTextures(5050);
  const lobbyTex = createLimestoneLobbyTextures(5151);

  const towerMat = new THREE.MeshStandardMaterial({
    map: fac.map,
    bumpMap: fac.bumpMap,
    bumpScale: 0.08,
    roughness: 0.56,
    metalness: 0.16,
  });
  const lobbyStoneMat = new THREE.MeshStandardMaterial({
    map: lobbyTex.map,
    bumpMap: lobbyTex.bumpMap,
    bumpScale: 0.055,
    roughness: 0.80,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: lobbyTex.map,
    color: 0xded8cc,
    roughness: 0.78,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x9c968b, roughness: 0.82 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.42, metalness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({
    map: steel.map,
    bumpMap: steel.bumpMap,
    bumpScale: 0.015,
    roughness: 0.28,
    metalness: 0.62,
  });
  const glassRailMat = new THREE.MeshStandardMaterial({
    color: 0xaad4f5,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.34,
  });
  const lobbyGlassMat = new THREE.MeshStandardMaterial({ color: 0x385776, roughness: 0.18, metalness: 0.50 });

  // 1. Base monumental do lobby em pedra calcaria texturizada (y = 0..8, ZERO parede lisa!)
  const base = new THREE.Mesh(new THREE.BoxGeometry(12.6, 8.0, 12.6), lobbyStoneMat);
  base.position.y = 4.0;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Portico de entrada frontal (+Z) e janelas Art-Deco laterais (+X, voltadas para a calcada do Zeca!)
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.6, 0.22), lobbyGlassMat);
  lobbyGlass.position.set(0, 2.6, 6.32);
  g.add(lobbyGlass);
  const lobbyFrame = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.9, 0.14), bronzeMat);
  lobbyFrame.position.set(0, 2.6, 6.26);
  g.add(lobbyFrame);

  for (const sz of [-3.4, 0.0, 3.4]) {
    const sf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.4, 2.3), bronzeMat);
    sf.position.set(6.28, 3.1, sz);
    g.add(sf);
    const sg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.0, 1.9), lobbyGlassMat);
    sg.position.set(6.31, 3.1, sz);
    g.add(sg);
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.36, 1.8), darkStoneMat);
  canopy.position.set(0, 5.4, 6.8);
  canopy.castShadow = true;
  g.add(canopy);

  // 2. Corpo principal do arranha-ceu (y = 8..88 -> 80m de altura com frisos Art-Deco!)
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(11.6, 80.0, 11.6), towerMat);
  shaft.position.y = 48.0;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Frisos/pilares verticais 3D nas quinas para paralaxe forte no contra-plongee!
  for (const sx of [-5.88, 5.88]) {
    for (const sz of [-5.88, 5.88]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 88.2, 0.65), stoneMat);
      pier.position.set(sx, 44.1, sz);
      g.add(pier);
    }
  }
  // Cornijas horizontais de recuo a cada 20m (dando sensacao real de escala na queda!)
  for (const ly of [24, 46, 68, 87.8]) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.72, 12.4), stoneMat);
    ledge.position.y = ly;
    g.add(ledge);
  }

  // 3. TERRACO / MIRANTE NO TOPO (y = 88.0) com balanco sobre a calcada do Zeca!
  const deckFloor = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.55, 13.6), darkStoneMat);
  deckFloor.position.set(0.5, 88.0, 0.5);
  deckFloor.receiveShadow = true;
  g.add(deckFloor);

  // Piso de concreto claro do mirante
  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.12, 13.2), stoneMat);
  deckTop.position.set(0.5, 88.34, 0.5);
  deckTop.receiveShadow = true;
  g.add(deckTop);

  // Guarda-corpo de aco escovado + vidro (frente +Z em z=7.0 e direita +X em x=7.0)
  const railY = 88.40;
  const railH = 1.25;
  const topBarFront = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.09, 0.10), steelMat);
  topBarFront.position.set(0.5, railY + railH, 7.05);
  g.add(topBarFront);
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(13.0, railH - 0.12, 0.05), glassRailMat);
  glassFront.position.set(0.5, railY + railH * 0.5, 7.05);
  g.add(glassFront);
  for (let rx = -5.8; rx <= 6.8; rx += 1.8) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, railH, 10), steelMat);
    post.position.set(rx, railY + railH * 0.5, 7.05);
    g.add(post);
  }
  const topBarRight = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 13.2), steelMat);
  topBarRight.position.set(7.05, railY + railH, 0.5);
  g.add(topBarRight);
  const glassRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, railH - 0.12, 13.0), glassRailMat);
  glassRight.position.set(7.05, railY + railH * 0.5, 0.5);
  g.add(glassRight);
  for (let rz = -5.8; rz <= 6.8; rz += 1.8) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, railH, 10), steelMat);
    post.position.set(7.05, railY + railH * 0.5, rz);
    g.add(post);
  }

  // Binoculo turistico cromado ao lado do turista
  const binoPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.38, 12), steelMat);
  binoPole.position.set(3.2, railY + 0.69, 6.2);
  g.add(binoPole);
  const binoHead = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.44), steelMat);
  binoHead.position.set(3.2, railY + 1.44, 6.32);
  binoHead.rotation.x = 0.28;
  g.add(binoHead);

  // Torre central do mirante + antena + PLACA UNICA ESMALTADA COM FOLGA NO TOPO (y = 91.55)
  const crown = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.4, 7.2), lobbyStoneMat);
  crown.position.set(-1.5, 91.5, -1.5);
  crown.castShadow = true;
  g.add(crown);

  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.2, 5.5, 12), steelMat);
  spireBase.position.set(-1.5, 97.4, -1.5);
  g.add(spireBase);
  const spireRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 11.0, 10), steelMat);
  spireRod.position.set(-1.5, 105.0, -1.5);
  g.add(spireRod);

  const signTex = createEnamelSignTexture('MIRANTE', '380 METROS', '#1f5b8f', '#f7f3e9', '#181a20');
  const signFrontMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.34, metalness: 0.14 });
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 1.20, 0.10),
    [steelMat, steelMat, steelMat, steelMat, signFrontMat, steelMat]
  );
  signBoard.position.set(0.6, 91.55, 2.18);
  g.add(signBoard);

  // Posiciona o arranha-ceu de modo que a borda do mirante (+X=7.05, +Z=7.05) fique em world (-3.45, 88.4, -0.45),
  // quase direto em cima da calcada do Zeca (-3.85, 0.08, 0.60)!
  g.position.set(-10.5, 0.0, -7.5);
  return g;
}

/** Carro Vintage 1963 azul (ref_11) com amassado comico e fumaca para a imaginacao do Zeca em S09! */
function buildVintageCar3D() {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2d6eb5, roughness: 0.26, metalness: 0.28 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.34, metalness: 0.10 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e2e46, roughness: 0.12, metalness: 0.65 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x2c282a, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe4e8f0, roughness: 0.16, metalness: 0.88 });
  const grilleDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness: 0.65, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.86 });
  const whitewallMat = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.55 });
  const headLightMat = new THREE.MeshStandardMaterial({ color: 0xfff7cc, emissive: 0xffe484, emissiveIntensity: 0.65, roughness: 0.2 });
  const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xd92626, emissive: 0x991111, emissiveIntensity: 0.45, roughness: 0.25 });

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.02, 0.36);
  bodyShape.lineTo(-1.68, 0.36);
  bodyShape.absarc(-1.25, 0.36, 0.43, Math.PI, 0, true);
  bodyShape.lineTo(0.82, 0.36);
  bodyShape.absarc(1.25, 0.36, 0.43, Math.PI, 0, true);
  bodyShape.lineTo(2.04, 0.38);
  bodyShape.quadraticCurveTo(2.12, 0.68, 2.02, 0.90);
  bodyShape.lineTo(0.84, 0.96);
  bodyShape.lineTo(-1.96, 0.94);
  bodyShape.quadraticCurveTo(-2.08, 0.72, -2.02, 0.36);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.56, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.08, bevelSegments: 4, curveSegments: 14,
  });
  bodyGeo.translate(0, 0, -0.78);
  bodyGeo.rotateY(-Math.PI * 0.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  car.add(bodyMesh);

  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.26, 0.92);
  cabShape.lineTo(-0.88, 1.44);
  cabShape.quadraticCurveTo(-0.78, 1.50, -0.62, 1.50);
  cabShape.lineTo(0.32, 1.50);
  cabShape.quadraticCurveTo(0.46, 1.49, 0.54, 1.42);
  cabShape.lineTo(0.84, 0.93);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.34, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3,
  });
  cabGeo.translate(0, 0, -0.67);
  cabGeo.rotateY(-Math.PI * 0.5);
  const cabMesh = new THREE.Mesh(cabGeo, roofMat);
  cabMesh.castShadow = true;
  car.add(cabMesh);

  const glassShape = new THREE.Shape();
  glassShape.moveTo(-1.14, 0.98);
  glassShape.lineTo(-0.82, 1.40);
  glassShape.lineTo(0.42, 1.40);
  glassShape.lineTo(0.73, 0.98);
  glassShape.closePath();
  const sideGlassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 1.53, bevelEnabled: false });
  sideGlassGeo.translate(0, 0, -0.765);
  sideGlassGeo.rotateY(-Math.PI * 0.5);
  car.add(new THREE.Mesh(sideGlassGeo, glassMat));

  const fbGlassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 1.24, bevelEnabled: false });
  fbGlassGeo.scale(1.04, 0.95, 1.0);
  fbGlassGeo.translate(0, 0.05, -0.62);
  fbGlassGeo.rotateY(-Math.PI * 0.5);
  car.add(new THREE.Mesh(fbGlassGeo, glassMat));

  for (const sx of [-0.77, 0.77]) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.09), roofMat);
    bPillar.position.set(sx, 1.20, -0.14);
    car.add(bPillar);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 3.92), chromeMat);
    trim.position.set(sx * 1.15, 0.76, 0.0);
    car.add(trim);
  }

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 3.65), interiorMat);
  chassis.position.set(0, 0.34, 0);
  car.add(chassis);

  const grilleRecess = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.28, 0.08), grilleDarkMat);
  grilleRecess.position.set(0, 0.66, 2.09);
  car.add(grilleRecess);
  for (let gx = -0.54; gx <= 0.55; gx += 0.135) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.10), chromeMat);
    slat.position.set(gx, 0.66, 2.10);
    car.add(slat);
  }

  for (const sx of [-0.66, 0.66]) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.10, 16), chromeMat);
    bezel.rotation.x = Math.PI * 0.5;
    bezel.position.set(sx, 0.73, 2.08);
    car.add(bezel);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.11, 16), headLightMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(sx, 0.73, 2.09);
    car.add(lens);
    const tLens = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.10, 14), tailLightMat);
    tLens.rotation.x = Math.PI * 0.5;
    tLens.position.set(sx, 0.74, -2.08);
    car.add(tLens);
  }

  for (const sz of [-2.12, 2.14]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 0.16), chromeMat);
    bumper.position.set(0, 0.44, sz);
    bumper.castShadow = true;
    car.add(bumper);
  }

  for (const [wx, wz] of [[-0.82, 1.25], [0.82, 1.25], [-0.82, -1.25], [0.82, -1.25]]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(wx, 0.36, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 20), tireMat);
    tire.rotation.z = Math.PI * 0.5;
    tire.castShadow = true;
    wGrp.add(tire);
    const sideSign = Math.sign(wx);
    const ww = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.02, 20), whitewallMat);
    ww.rotation.z = Math.PI * 0.5;
    ww.position.x = sideSign * 0.126;
    wGrp.add(ww);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), chromeMat);
    hub.scale.set(0.38, 1.0, 1.0);
    hub.position.x = sideSign * 0.138;
    wGrp.add(hub);
    car.add(wGrp);
  }

  // Cratera comica no capo + fumaca (ativados APENAS na imaginacao S09!)
  const dentGrp = new THREE.Group();
  const dentHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.24, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0x162942, roughness: 0.72, metalness: 0.4 })
  );
  dentHole.position.set(0, 0.99, 1.25);
  dentGrp.add(dentHole);
  const dentRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.07, 10, 18),
    bodyMat
  );
  dentRim.rotation.x = Math.PI * 0.5;
  dentRim.position.set(0, 1.04, 1.25);
  dentGrp.add(dentRim);
  dentGrp.visible = false;
  car.add(dentGrp);

  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.96, transparent: true, opacity: 0.52 });
  const smokePuffs = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(organicDisplace(new THREE.IcosahedronGeometry(0.16 + (i % 3) * 0.04, 2), 0.14, 60 + i), smokeMat);
    puff.visible = false;
    car.add(puff);
    smokePuffs.push(puff);
  }

  car.userData.dentGrp = dentGrp;
  car.userData.smokePuffs = smokePuffs;
  return car;
}

/** Predios urbanos vizinhos (sem letreiros baixos na zona morta da legenda!). */
function buildNeighborhoodBuilding(spec) {
  const { w, h, d, wallHex, mortarHex, style, trimHex, awningHex, seed } = spec;
  const g = new THREE.Group();

  const fac = createFacadeTextures(wallHex, mortarHex, style, seed);
  const wallMat = new THREE.MeshStandardMaterial({ map: fac.map, bumpMap: fac.bumpMap, bumpScale: 0.04, roughness: 0.86 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.74 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbc2b3, roughness: 0.84 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x3b5978, roughness: 0.18, metalness: 0.45 });
  const warmShopGlassMat = new THREE.MeshStandardMaterial({ color: 0x627e96, emissive: 0x3d3324, emissiveIntensity: 0.22, roughness: 0.2 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.7 });

  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  main.position.y = h * 0.5;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  const baseBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.52, d + 0.16), stoneMat);
  baseBand.position.y = 0.26;
  g.add(baseBand);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.30, d + 0.42), stoneMat);
  cornice.position.y = h - 0.05;
  cornice.castShadow = true;
  g.add(cornice);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.55, d + 0.16), trimMat);
  parapet.position.y = h + 0.34;
  g.add(parapet);

  const floors = Math.max(1, Math.floor((h - 3.6) / 2.25));
  const cols = w > 6.8 ? 3 : 2;
  const winW = 1.15, winH = 1.50, spanX = w - 1.75;
  for (let fl = 0; fl < floors; fl++) {
    const wy = 4.45 + fl * 2.25;
    if (wy + winH * 0.5 > h - 0.45) continue;
    for (let col = 0; col < cols; col++) {
      const wx = cols === 1 ? 0 : -spanX * 0.5 + (col / (cols - 1)) * spanX;
      const zf = d * 0.5;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, winH + 0.16, 0.14), frameMat);
      frame.position.set(wx, wy, zf + 0.03);
      g.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.06, winH - 0.06, 0.08), glassMat);
      pane.position.set(wx, wy, zf + 0.08);
      g.add(pane);
    }
  }

  const zf = d * 0.5;
  const shopW = w * 0.78;
  const shopFrame = new THREE.Mesh(new THREE.BoxGeometry(shopW + 0.22, 2.25, 0.18), trimMat);
  shopFrame.position.set(0, 1.55, zf + 0.04);
  g.add(shopFrame);
  const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(shopW - 0.16, 1.88, 0.12), warmShopGlassMat);
  shopGlass.position.set(0, 1.52, zf + 0.10);
  g.add(shopGlass);

  const awningMat = new THREE.MeshStandardMaterial({ map: createAwningTexture(awningHex, '#f5efe2'), roughness: 0.78 });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(shopW + 0.30, 0.10, 1.08), awningMat);
  awning.position.set(0, 2.74, zf + 0.46);
  awning.rotation.x = 0.34;
  awning.castShadow = true;
  g.add(awning);

  return g;
}

/** Poste de rua curvo elegante. */
function buildStreetLamp3D(steel) {
  const pivot = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ map: steel.map, color: 0x5c6472, roughness: 0.44, metalness: 0.72 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffeeb0, emissiveIntensity: 0.42, roughness: 0.25 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.65, 12), metalMat);
  base.position.y = 0.325;
  base.castShadow = true;
  pivot.add(base);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.55, 0),
    new THREE.Vector3(0, 2.60, 0),
    new THREE.Vector3(0, 4.10, 0),
    new THREE.Vector3(0.42, 4.58, 0),
    new THREE.Vector3(1.15, 4.46, 0),
  ]);
  const pole = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.075, 10, false), metalMat);
  pole.castShadow = true;
  pivot.add(pole);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.20, 14), metalMat);
  hood.position.set(1.18, 4.40, 0);
  pivot.add(hood);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bulbMat);
  globe.position.set(1.18, 4.24, 0);
  pivot.add(globe);
  return pivot;
}

/** Nuvens cumulus 3D volumetricas em altitude para paralaxe aerea e bokeh do Heroi 3D! */
function buildSkyClouds3D(scene) {
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfbfaf5,
    emissive: 0xdce6f2,
    emissiveIntensity: 0.32,
    roughness: 0.96,
  });
  const clouds = [];
  const specs = [
    [-16, 62, -26, 4.2, 1],
    [14, 54, -22, 3.8, 2],
    [0, 72, -32, 4.6, 3],
    [18, 46, -14, 3.4, 4],
    [-20, 44, -18, 3.5, 5],
    [6, 38, -28, 3.2, 6],
    [-8, 86, -24, 4.4, 7],
    [4, 96, -18, 4.8, 8],
    [-24, 94, -16, 4.6, 9],
  ];
  for (const [cx, cy, cz, sc, sd] of specs) {
    const cg = new THREE.Group();
    const puffs = [
      [0, 0, 0, 1.0], [-0.95, -0.18, 0.15, 0.74], [0.98, -0.15, -0.12, 0.78],
      [-0.45, 0.32, -0.20, 0.66], [0.52, 0.28, 0.18, 0.68],
    ];
    for (let i = 0; i < puffs.length; i++) {
      const [px, py, pz, pr] = puffs[i];
      const m = new THREE.Mesh(organicDisplace(new THREE.IcosahedronGeometry(pr * sc, 2), 0.12, sd * 31 + i), cloudMat);
      m.position.set(px * sc, py * sc * 0.65, pz * sc);
      m.scale.set(1.22, 0.68, 0.95);
      cg.add(m);
    }
    cg.position.set(cx, cy, cz);
    scene.add(cg);
    clouds.push(cg);
  }
  return clouds;
}

export function buildWorld(scene) {
  // Ceu diurno natural + neblina luminosa suave (permite ver a avenida la do mirante de 88m!)
  scene.background = createSkyDomeTexture();
  scene.fog = new THREE.Fog(0xd4e5f5, 52, 225);

  const sun = new THREE.DirectionalLight(0xfff5e0, 3.05);
  sun.position.set(16, 20, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 68;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.022;
  sun.shadow.radius = 2.0;
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(0xcbe4ff, 0x86ad4c, 1.24);
  scene.add(hemi);

  const grassTex = createGrassTexture();
  const hillTex = createHillTexture();
  const asphalt = createAsphaltTexture();
  const sidewalkTex = createSidewalkTexture();
  const bark = createBarkTextures();
  const foliage = createFoliageTextures();
  const steel = createBrushedSteelTextures(888);

  // 1. CHAO + GRAMA + TUFOS 3D INSTANCIADOS
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI * 0.5;
  grass.receiveShadow = true;
  scene.add(grass);
  buildGrassTufts(scene);

  // 2. AVENIDA DIURNA COM ASFALTO + BUMP MAP
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 160),
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.022,
      roughness: 0.84,
    })
  );
  road.rotation.x = -Math.PI * 0.5;
  road.position.set(0, 0.015, -20);
  road.receiveShadow = true;
  scene.add(road);

  // 3. CALCADAS COM MEIO-FIO
  const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.86 });
  for (const sx of [-5.3, 5.3]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 160), swMat);
    sw.position.set(sx, 0.0, -20);
    sw.receiveShadow = true;
    sw.castShadow = true;
    scene.add(sw);
  }

  // 4. ARRANHA-CEU DE 92 METROS COM MIRANTE NO TOPO (y = 88m)!
  const skyscraper = buildSkyscraper3D(steel);
  scene.add(skyscraper);

  // 5. OBJETO HEROI 3D: MOEDA ESCULPIDA + FITAS DE FLUXO DE AR + MOEDA DINAMICA DE QUEDA
  const { heroCoinRig, fallingCoin } = buildHeroCoinRig();
  scene.add(heroCoinRig);
  scene.add(fallingCoin);

  // 6. CARRO AZUL 1963 + RACHADURA DA CALCADA (IMAGINACAO) + ESTRELA DE PETELECO
  const car = buildVintageCar3D();
  car.position.set(1.85, 0.02, -3.2);
  scene.add(car);

  // Rachadura radial da calcada + pedacos de concreto saltando (S10!)
  const crackGroup = new THREE.Group();
  const crackDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ map: createSidewalkCrackTexture(), transparent: true, depthWrite: false })
  );
  crackDecal.rotation.x = -Math.PI * 0.5;
  crackDecal.position.y = 0.095;
  crackGroup.add(crackDecal);
  const chunkMat = new THREE.MeshStandardMaterial({ color: 0xc2b8a8, roughness: 0.90 });
  const crackChunks = [];
  for (let i = 0; i < 8; i++) {
    const ch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065 + (i % 3) * 0.025, 0), chunkMat);
    ch.castShadow = true;
    crackGroup.add(ch);
    crackChunks.push(ch);
  }
  crackGroup.position.set(-4.35, 0.0, 0.65);
  crackGroup.visible = false;
  crackGroup.userData.chunks = crackChunks;
  scene.add(crackGroup);

  // Efeito comico nitido de "peteleco" (estrela branca + borda laranja de alto contraste!)
  const petelecoFx = new THREE.Group();
  const ringOutlineMat = new THREE.MeshBasicMaterial({ color: 0xff6f1e, side: THREE.DoubleSide });
  const ringCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const pRing = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.24, 18), ringOutlineMat);
  const pInner = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.21, 18), ringCoreMat);
  pInner.position.z = 0.01;
  petelecoFx.add(pRing, pInner);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rayOut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.068, 0.015), ringOutlineMat);
    rayOut.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
    rayOut.rotation.z = a;
    const rayIn = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.032, 0.018), ringCoreMat);
    rayIn.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.008);
    rayIn.rotation.z = a;
    petelecoFx.add(rayOut, rayIn);
  }
  petelecoFx.visible = false;
  scene.add(petelecoFx);

  // 7. POSTES + ARVORES CARVALHO EM CAMADAS + PREDIOS URBANOS + TORRES AO FUNDO
  const lamp1 = buildStreetLamp3D(steel);
  lamp1.position.set(-4.1, 0.08, 4.8);
  scene.add(lamp1);
  const lamp2 = buildStreetLamp3D(steel);
  lamp2.position.set(4.1, 0.08, -7.8);
  lamp2.rotation.y = Math.PI;
  scene.add(lamp2);

  const barkMat = new THREE.MeshStandardMaterial({
    map: bark.map, bumpMap: bark.bumpMap, bumpScale: 0.085, roughness: 0.92,
  });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0xbfe26e, emissive: 0x20320a, emissiveIntensity: 0.24, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0x9ec94f, emissive: 0x182808, emissiveIntensity: 0.22, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0x80b039, emissive: 0x121f06, emissiveIntensity: 0.18, roughness: 0.88 }),
  ];

  const treeCoords = [
    [8.4, -3.5, 5.1, 2.1, 11],
    [8.8, 5.5, 4.8, 1.9, 22],
    [-8.8, 5.6, 4.9, 2.0, 33],
    [10.2, -16.5, 5.4, 2.2, 44],
    [-11.8, -22.0, 5.5, 2.2, 55],
    [0.5, -42.0, 5.8, 2.5, 66],
  ];
  for (const [tx, tz, th, tr, sd] of treeCoords) {
    const trObj = makeTree(barkMat, foliageMats, th, tr, sd);
    trObj.position.set(tx, 0, tz);
    scene.add(trObj);
  }

  const bSpecs = [
    { x: 11.4, z: -10.5, w: 7.4, h: 12.0, d: 5.4, wallHex: '#c67a5c', mortarHex: '#dfd5c5', style: 'brick', trimHex: '#314459', awningHex: '#c44245', seed: 301 },
    { x: 11.4, z: 0.8,   w: 7.2, h: 9.6,  d: 5.4, wallHex: '#e2d7c1', mortarHex: '#b8aa92', style: 'stucco', trimHex: '#3b5748', awningHex: '#3b6e52', seed: 302 },
    { x: -11.4, z: -24.5,w: 7.6, h: 14.5, d: 5.6, wallHex: '#94ab96', mortarHex: '#6f8572', style: 'clapboard', trimHex: '#4a3a32', awningHex: '#c98838', seed: 303 },
    { x: 11.8, z: -25.0, w: 7.6, h: 16.0, d: 5.6, wallHex: '#b87e64', mortarHex: '#d8cfc0', style: 'brick', trimHex: '#2e3e52', awningHex: '#3d638a', seed: 304 },
  ];
  for (const s of bSpecs) {
    const b = buildNeighborhoodBuilding(s);
    b.position.set(s.x, 0, s.z);
    if (s.z > -12) b.rotation.y = s.x < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    scene.add(b);
  }

  // Torres urbanas de fundo (3a camada de skyline, visiveis do mirante e no bokeh do heroi!)
  const skyFac2 = createSkyscraperFacadeTextures(7070);
  const distantTowerMat = new THREE.MeshStandardMaterial({
    map: skyFac2.map,
    color: 0xcbd5e2,
    roughness: 0.65,
    metalness: 0.15,
  });
  for (const [tx, th, tz, tw, td] of [
    [22, 58, -46, 10, 10],
    [-26, 66, -52, 11, 11],
    [6, 48, -68, 12, 10],
    [32, 42, -26, 9, 9],
    [-34, 52, -22, 9, 9],
  ]) {
    const dt = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), distantTowerMat);
    dt.position.set(tx, th * 0.5, tz);
    scene.add(dt);
  }

  // 8. NUVENS 3D EM ALTITUDE + COLINAS AO HORIZONTE
  const clouds = buildSkyClouds3D(scene);

  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 0.94 });
  for (const [hx, hz, rx, ry, rz] of [[-48, -88, 36, 12, 22], [12, -96, 44, 14, 24], [54, -84, 34, 11, 20]]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillMat);
    h.scale.set(rx, ry, rz);
    h.position.set(hx, -2.5, hz);
    scene.add(h);
  }

  return { sun, skyscraper, heroCoinRig, fallingCoin, car, crackGroup, petelecoFx, clouds };
}

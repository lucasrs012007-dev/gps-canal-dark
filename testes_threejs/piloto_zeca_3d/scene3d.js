// scene3d.js - Mundo 3D completo do Piloto Zeca 3D (Superima Gigante na Rua!)
// 100% geometria esculpida (ExtrudeGeometry / LatheGeometry / CatmullRomCurve3) + texturas PBR com bumpMap
// Calibrado nos 12 quadros reais de referencia em ../demo_01_palito_3d/refs/
import * as THREE from './vendor/three.module.min.js';
import {
  createAsphaltTexture,
  createAwningTexture,
  createBarkTextures,
  createBrushedSteelTextures,
  createEnamelSignTexture,
  createFacadeTextures,
  createFoliageTextures,
  createGrassTexture,
  createHazardStripeTexture,
  createHillTexture,
  createPaintedMetalTextures,
  createPoleLetterTexture,
  createShopSignTexture,
  createSidewalkTexture,
  createSkyDomeTexture,
  createStopSignTexture,
  createWoodTexture,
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

/** Arvore carvalho com tronco sulcado, raizes, galhos reais e copa arejada em 3 tons (ref_08..12). */
function makeTree(barkMat, foliageMats, height = 5.2, crownR = 2.15, seed = 1) {
  const rand = mulberry32(seed * 97 + 13);
  const g = new THREE.Group();

  const trunkPts = [
    new THREE.Vector2(0.52, 0.0),
    new THREE.Vector2(0.39, 0.55),
    new THREE.Vector2(0.34, height * 0.42),
    new THREE.Vector2(0.27, height * 0.78),
    new THREE.Vector2(0.17, height * 1.02),
  ];
  const trunk = new THREE.Mesh(new THREE.LatheGeometry(trunkPts, 12), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const branchSpecs = [
    { y: height * 0.58, len: crownR * 0.94, r0: 0.16, r1: 0.07, az: 0.4, tilt: 0.94 },
    { y: height * 0.64, len: crownR * 0.90, r0: 0.15, r1: 0.07, az: 2.35, tilt: 0.88 },
    { y: height * 0.70, len: crownR * 0.84, r0: 0.14, r1: 0.06, az: 4.15, tilt: 0.82 },
    { y: height * 0.78, len: crownR * 0.76, r0: 0.13, r1: 0.06, az: 5.55, tilt: 0.72 },
    { y: height * 0.86, len: crownR * 0.64, r0: 0.11, r1: 0.05, az: 1.35, tilt: 0.55 },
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

/** Tufos de grama 3D instanciados ao longo das calcadas e placas (1 draw call, ref_07..12). */
function buildGrassTufts(scene) {
  const rand = mulberry32(202699);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0);
  bladeShape.quadraticCurveTo(-0.032, 0.22, 0.015, 0.42);
  bladeShape.quadraticCurveTo(0.036, 0.18, 0.045, 0);
  bladeShape.closePath();

  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 4);
  const mat = new THREE.MeshStandardMaterial({ color: 0x82b339, roughness: 0.84, side: THREE.DoubleSide });

  const positions = [];
  for (let z = -18; z <= 12; z += 0.44) {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        positions.push([side * (6.85 + rand() * 2.5), 0.0, z + (rand() - 0.5) * 0.45, 0.72 + rand() * 0.72]);
      }
    }
  }
  // Ao redor da placa PARE e do poste
  for (const [cx, cz] of [[4.25, -4.6], [-4.35, -6.2]]) {
    for (let i = 0; i < 24; i++) {
      const a = rand() * Math.PI * 2;
      const r = 0.20 + rand() * 0.85;
      positions.push([cx + Math.cos(a) * r, 0.06, cz + Math.sin(a) * r, 0.72 + rand() * 0.52]);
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
 * OBJETO HEROI 3D: SUPERIMA INDUSTRIAL GIGANTE DE NEODIMIO EM FERRADURA (10 TESLA)
 * - Corpo em U esculpido com ExtrudeGeometry + chanfros suaves + metal vermelho esmaltado PBR + bumpMap
 * - Polos cromados N / S com placas gravadas
 * - Base industrial com madeira, faixa amarela/preta de perigo, rodizios e placa UNICA esmaltada
 * - Caixa de controle lateral com alavanca articulada (leverPivot) e lampada de energia
 * - Aneis sutis de fluxo magnetico ao redor dos polos
 */
function buildGiantMagnet3D(redMetal, steel, woodTex, hazardTex) {
  const grp = new THREE.Group();

  const redMat = new THREE.MeshStandardMaterial({
    map: redMetal.map,
    bumpMap: redMetal.bumpMap,
    bumpScale: 0.012,
    roughness: 0.28,
    metalness: 0.24,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    map: steel.map,
    bumpMap: steel.bumpMap,
    bumpScale: 0.014,
    roughness: 0.22,
    metalness: 0.55,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 0.52, metalness: 0.68 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.58 });

  // 1. BASE INDUSTRIAL SOBRE RODIZIOS (y = 0.0 .. 0.44m)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.20, 1.48), woodMat);
  deck.position.set(0, 0.34, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  grp.add(deck);

  // Moldura de aco com faixa de perigo amarela/preta
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.14, 1.56), hazardMat);
  frame.position.set(0, 0.22, 0);
  frame.castShadow = true;
  frame.receiveShadow = true;
  grp.add(frame);

  // 4 rodizios industriais de ferro
  for (const [wx, wz] of [[-0.82, 0.56], [0.82, 0.56], [-0.82, -0.56], [0.82, -0.56]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 16), darkIronMat);
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(wx, 0.13, wz);
    wheel.castShadow = true;
    grp.add(wheel);
  }

  // PLACA UNICA ESMALTADA "SUPERIMA / 10 TESLA" NA FRENTE DA BASE (face unica, zero duplicacao!)
  const warnTex = createEnamelSignTexture('SUPERÍMÃ', '10 TESLA', '#d43034', '#f7f3e9', '#181a20');
  const warnFrontMat = new THREE.MeshStandardMaterial({ map: warnTex, roughness: 0.35, metalness: 0.15 });
  const warnMats = [darkIronMat, darkIronMat, darkIronMat, darkIronMat, warnFrontMat, darkIronMat];
  const warnBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.05), warnMats);
  warnBoard.position.set(0, 0.36, 0.80);
  warnBoard.castShadow = true;
  grp.add(warnBoard);

  // 2. CORPO EM U ESCULPIDO DO SUPERIMA GIGANTE (ExtrudeGeometry com chanfro suave!)
  // Ferradura em pe, com os dois polos apontando para cima (+Y) e a curva encaixada no berco!
  const outerR = 0.86;
  const innerR = 0.42;
  const legTop = 1.48;
  const magShape = new THREE.Shape();
  // Comeca no topo interno direito, desce, faz arco interno inferior, sobe no esquerdo, fecha por fora
  magShape.moveTo(innerR, legTop);
  magShape.lineTo(innerR, 0.72);
  magShape.absarc(0, 0.72, innerR, 0, Math.PI, true);
  magShape.lineTo(-innerR, legTop);
  magShape.lineTo(-outerR, legTop);
  magShape.lineTo(-outerR, 0.72);
  magShape.absarc(0, 0.72, outerR, Math.PI, 0, false);
  magShape.lineTo(outerR, legTop);
  magShape.closePath();

  const magGeo = new THREE.ExtrudeGeometry(magShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 24,
  });
  magGeo.translate(0, 0.56, -0.26);
  const magBody = new THREE.Mesh(magGeo, redMat);
  magBody.castShadow = true;
  magBody.receiveShadow = true;
  grp.add(magBody);

  // Berco de aco parafusado prendendo a base da ferradura
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 0.86), darkIronMat);
  cradle.position.set(0, 0.58, 0);
  cradle.castShadow = true;
  grp.add(cradle);

  // 3. POLOS CROMADOS N (esquerdo) e S (direito) COM PLACAS GRAVADAS
  const nTex = createPoleLetterTexture('N');
  const sTex = createPoleLetterTexture('S');
  const nFrontMat = new THREE.MeshStandardMaterial({ map: nTex, roughness: 0.28, metalness: 0.32 });
  const sFrontMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.28, metalness: 0.32 });

  for (const [px, letterMat] of [[-0.64, nFrontMat], [0.64, sFrontMat]]) {
    // Colar metalico escuro dividindo vermelho do polo cromado
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.68), darkIronMat);
    collar.position.set(px, 2.02, 0);
    collar.castShadow = true;
    grp.add(collar);

    // Bloco do polo cromado com letra gravada na face frontal (+Z)
    const poleMats = [steelMat, steelMat, steelMat, steelMat, letterMat, steelMat];
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.44, 0.62), poleMats);
    pole.position.set(px, 2.28, 0);
    pole.castShadow = true;
    pole.receiveShadow = true;
    grp.add(pole);

    // 4 rebites cromados em cada colar
    for (const [bx, bz] of [[-0.18, 0.34], [0.18, 0.34], [-0.18, -0.34], [0.18, -0.34]]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8), steelMat);
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(px + bx, 2.02, bz);
      grp.add(bolt);
    }
  }

  // 4. CAIXA DE CONTROLE + ALAVANCA ARTICULADA NA LATERAL ESQUERDA (x = -1.04)
  const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.46), darkIronMat);
  ctrlBox.position.set(-1.02, 1.02, 0.14);
  ctrlBox.castShadow = true;
  grp.add(ctrlBox);

  // Lampada indicadora no topo da caixa de controle
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x22c55e,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), beaconMat);
  beacon.position.set(-1.02, 1.37, 0.14);
  grp.add(beacon);

  // Pivo da alavanca articulada com manopla vermelha brilhante
  const leverPivot = new THREE.Group();
  leverPivot.position.set(-1.18, 1.06, 0.18);
  const leverStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.58, 10), steelMat);
  leverStem.position.y = 0.29;
  leverStem.castShadow = true;
  leverPivot.add(leverStem);

  const leverKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xef3036, roughness: 0.22, metalness: 0.2 })
  );
  leverKnob.position.y = 0.60;
  leverKnob.castShadow = true;
  leverPivot.add(leverKnob);
  grp.add(leverPivot);

  // 5. ANEIS DE FLUXO MAGNETICO (pulsam em volta dos polos quando ligado!)
  const fluxGrp = new THREE.Group();
  const fluxMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const r = 0.66 + i * 0.28;
    const arcPts = [];
    for (let j = 0; j <= 20; j++) {
      const a = (j / 20) * Math.PI;
      arcPts.push(new THREE.Vector3(Math.cos(a) * r, 2.38 + Math.sin(a) * (0.36 + i * 0.20), 0));
    }
    const curve = new THREE.CatmullRomCurve3(arcPts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 6, false), fluxMat);
    fluxGrp.add(tube);
  }
  grp.add(fluxGrp);

  grp.userData.leverPivot = leverPivot;
  grp.userData.fluxGrp = fluxGrp;
  grp.userData.beaconMat = beaconMat;

  return grp;
}

/** Objetos metalicos 3D esculpidos que voam e grudam no superima (moedas, chaves, chave inglesa, frigideira, lixeira). */
function buildFlyingMetalProps(scene, steel) {
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0be32, roughness: 0.22, metalness: 0.86 });
  const steelMat = new THREE.MeshStandardMaterial({ map: steel.map, roughness: 0.26, metalness: 0.82 });
  const castIronMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.44, metalness: 0.72 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97b42, roughness: 0.32, metalness: 0.78 });

  // 1. 6 moedas douradas com borda trabalhada
  const coins = [];
  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.026, 18), i % 3 === 0 ? copperMat : goldMat);
    disc.rotation.x = Math.PI * 0.5;
    disc.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 8, 18), i % 3 === 0 ? copperMat : goldMat);
    coin.add(disc, rim);
    scene.add(coin);
    coins.push(coin);
  }

  // 2. 2 chaves esculpidas (ExtrudeGeometry)
  const keys = [];
  const keyShape = new THREE.Shape();
  keyShape.absarc(0, 0, 0.11, 0, Math.PI * 2, false);
  const keyHole = new THREE.Path();
  keyHole.absarc(0, 0, 0.045, 0, Math.PI * 2, true);
  keyShape.holes.push(keyHole);
  const bowGeo = new THREE.ExtrudeGeometry(keyShape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 });

  for (let i = 0; i < 2; i++) {
    const kGrp = new THREE.Group();
    const bow = new THREE.Mesh(bowGeo, i === 0 ? goldMat : steelMat);
    bow.castShadow = true;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.022), i === 0 ? goldMat : steelMat);
    blade.position.set(0.21, 0, 0.012);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.022), i === 0 ? goldMat : steelMat);
    teeth.position.set(0.26, -0.04, 0.012);
    kGrp.add(bow, blade, teeth);
    kGrp.scale.setScalar(1.35);
    scene.add(kGrp);
    keys.push(kGrp);
  }

  // 3. Frigideira de ferro fundido esculpida (LatheGeometry + cabo curvo!)
  const skillet = new THREE.Group();
  const panPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.35, 0.095),
    new THREE.Vector2(0.365, 0.105),
    new THREE.Vector2(0.335, 0.105),
    new THREE.Vector2(0.26, 0.025),
    new THREE.Vector2(0.001, 0.025),
  ];
  const panMesh = new THREE.Mesh(new THREE.LatheGeometry(panPts, 24), castIronMat);
  panMesh.castShadow = true;
  skillet.add(panMesh);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 0.072), castIronMat);
  handle.position.set(0.52, 0.11, 0);
  handle.rotation.z = 0.14;
  handle.castShadow = true;
  skillet.add(handle);
  skillet.scale.setScalar(1.25);
  scene.add(skillet);

  // 4. Chave inglesa esculpida (ja colada ou voando pro superima)
  const wrench = new THREE.Group();
  const wShaft = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.065, 0.028), steelMat);
  wShaft.castShadow = true;
  const jaw1 = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 8, 14, Math.PI * 1.45), steelMat);
  jaw1.position.set(0.29, 0, 0);
  jaw1.rotation.z = -Math.PI * 0.22;
  const jaw2 = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.024, 8, 14, Math.PI * 1.45), steelMat);
  jaw2.position.set(-0.28, 0, 0);
  jaw2.rotation.z = Math.PI * 0.78;
  wrench.add(wShaft, jaw1, jaw2);
  scene.add(wrench);

  // 5. Lixeira metalica corrugada (LatheGeometry canelada + tampa + alcas)
  const trashCan = new THREE.Group();
  const canPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.30, 0.18),
    new THREE.Vector2(0.29, 0.34),
    new THREE.Vector2(0.32, 0.52),
    new THREE.Vector2(0.31, 0.68),
    new THREE.Vector2(0.35, 0.86),
    new THREE.Vector2(0.37, 0.90),
    new THREE.Vector2(0.34, 0.90),
  ];
  const canMesh = new THREE.Mesh(new THREE.LatheGeometry(canPts, 20), steelMat);
  canMesh.castShadow = true;
  canMesh.receiveShadow = true;
  trashCan.add(canMesh);
  // Aneis de reforco da lixeira
  for (const ry of [0.22, 0.50, 0.78]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.30 + ry * 0.06, 0.016, 8, 20), steelMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    trashCan.add(ring);
  }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.07, 20), steelMat);
  lid.position.set(0.04, 0.94, 0);
  lid.rotation.z = -0.14;
  lid.castShadow = true;
  const lidHandle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 12, Math.PI), steelMat);
  lidHandle.position.set(0.05, 0.98, 0);
  trashCan.add(lid, lidHandle);
  trashCan.position.set(4.15, 0.08, -2.5);
  scene.add(trashCan);

  // 6. Moeda grande brilhante no chao onde o Zeca escorrega em S16!
  const slipCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 20), goldMat);
  slipCoin.position.set(-1.95, 0.03, 1.35);
  slipCoin.castShadow = true;
  scene.add(slipCoin);

  return { coins, keys, skillet, wrench, trashCan, slipCoin };
}

/** Placa octogonal "PARE" de face unica articulada na base para entortar com o ima! */
function buildStopSign3D(steel) {
  const pivot = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ map: steel.map, roughness: 0.42, metalness: 0.75 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.35, 0.07), postMat);
  post.position.set(0, 1.175, 0);
  post.castShadow = true;
  pivot.add(post);

  // Chapa octogonal unica: face frontal "PARE" + verso metalico liso (ZERO duplicacao!)
  const stopTex = createStopSignTexture();
  const frontMat = new THREE.MeshStandardMaterial({ map: stopTex, roughness: 0.36, metalness: 0.16 });
  const octGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.045, 8);
  octGeo.rotateX(Math.PI * 0.5);
  octGeo.rotateZ(Math.PI / 8);
  // CylinderGeometry material groups: [0]=side, [1]=top (+Z apos rotateX), [2]=bottom (-Z)
  const plate = new THREE.Mesh(octGeo, [postMat, frontMat, postMat]);
  plate.position.set(0, 2.48, 0.05);
  plate.castShadow = true;
  pivot.add(plate);

  pivot.position.set(4.25, 0.08, -4.6);
  return pivot;
}

/** Poste de rua curvo articulado na base para entortar na direcao do superima! */
function buildStreetLamp3D(steel) {
  const pivot = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ map: steel.map, color: 0x5c6472, roughness: 0.44, metalness: 0.72 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffeeb0, emissiveIntensity: 0.45, roughness: 0.25 });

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

  pivot.position.set(-4.35, 0.08, -6.2);
  return pivot;
}

/**
 * CARRO VINTAGE 1963 ESCULPIDO EM EXTRUDEGEOMETRY (azul-classico + teto creme, calibrado em ref_11!)
 * Contrasta forte com o moletom vermelho do Zeca e o superima vermelho!
 */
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
    const mir = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), chromeMat);
    mir.scale.set(1.2, 0.75, 0.7);
    mir.position.set(sx * 1.22, 1.05, 0.78);
    car.add(mir);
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
  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.04, 0.11), chromeMat);
  grilleFrame.position.set(0, 0.80, 2.10);
  car.add(grilleFrame);

  for (const sx of [-0.66, 0.66]) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.10, 16), chromeMat);
    bezel.rotation.x = Math.PI * 0.5;
    bezel.position.set(sx, 0.73, 2.08);
    car.add(bezel);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.11, 16), headLightMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(sx, 0.73, 2.09);
    car.add(lens);

    const tBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.09, 14), chromeMat);
    tBezel.rotation.x = Math.PI * 0.5;
    tBezel.position.set(sx, 0.74, -2.07);
    car.add(tBezel);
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
    for (const ox of [-0.52, 0.52]) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.18), chromeMat);
      guard.position.set(ox, 0.48, sz + Math.sign(sz) * 0.02);
      car.add(guard);
    }
  }

  const wheels = [];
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
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.03, 18), bodyMat);
    rim.rotation.z = Math.PI * 0.5;
    rim.position.x = sideSign * 0.132;
    wGrp.add(rim);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), chromeMat);
    hub.scale.set(0.38, 1.0, 1.0);
    hub.position.x = sideSign * 0.138;
    wGrp.add(hub);
    car.add(wGrp);
    wheels.push(wGrp);
  }

  // Nuvens deterministicas de fumaca de pneu atras das rodas quando o carro escorrega!
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xebeef2, roughness: 0.95, transparent: true, opacity: 0.72 });
  const smokePuffs = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(organicDisplace(new THREE.IcosahedronGeometry(0.28 + (i % 3) * 0.08, 1), 0.18, 50 + i), smokeMat);
    puff.visible = false;
    car.add(puff);
    smokePuffs.push(puff);
  }

  car.userData.wheels = wheels;
  car.userData.smokePuffs = smokePuffs;
  return car;
}

/** Predios arquitetonicos do bairro (tijolo/reboco/madeira + bumpMap, toldos, janelas 3D recuadas). */
function buildNeighborhoodBuilding(spec) {
  const { w, h, d, wallHex, mortarHex, style, trimHex, awningHex, shopName, seed } = spec;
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

  const midLedge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.22, d + 0.22), stoneMat);
  midLedge.position.y = 3.25;
  midLedge.castShadow = true;
  g.add(midLedge);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.30, d + 0.42), stoneMat);
  cornice.position.y = h - 0.05;
  cornice.castShadow = true;
  g.add(cornice);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.55, d + 0.16), trimMat);
  parapet.position.y = h + 0.34;
  g.add(parapet);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.20, 0.68), wallMat);
  chimney.position.set(w * 0.26, h + 0.90, -d * 0.16);
  chimney.castShadow = true;
  g.add(chimney);

  const floors = h > 7.2 ? 2 : 1;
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
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.06, 0.12), frameMat);
      hBar.position.set(wx, wy + 0.05, zf + 0.09);
      g.add(hBar);
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.12), frameMat);
      vBar.position.set(wx, wy, zf + 0.09);
      g.add(vBar);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.32, 0.14, 0.24), stoneMat);
      sill.position.set(wx, wy - winH * 0.5 - 0.08, zf + 0.08);
      g.add(sill);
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

  if (shopName) {
    const sBoard = new THREE.Mesh(
      new THREE.BoxGeometry(shopW * 0.78, 0.48, 0.10),
      new THREE.MeshStandardMaterial({ map: createShopSignTexture(shopName, trimHex, '#f8f2e4'), roughness: 0.55 })
    );
    sBoard.position.set(0, 3.08, zf + 0.14);
    g.add(sBoard);
  }
  return g;
}

export function buildWorld(scene) {
  // Ceu diurno natural + nuvens cumulus (calibrado em refs/) + neblina luminosa suave
  scene.background = createSkyDomeTexture();
  scene.fog = new THREE.Fog(0xcadff2, 26, 86);

  // Sol diurno quente + sombras nitidas (calibrado em ref_07..12)
  const sun = new THREE.DirectionalLight(0xfff5e0, 3.05);
  sun.position.set(15, 17, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 54;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.022;
  sun.shadow.radius = 2.0;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xcbe4ff, 0x86ad4c, 1.22);
  scene.add(hemi);

  const grassTex = createGrassTexture();
  const hillTex = createHillTexture();
  const asphalt = createAsphaltTexture();
  const sidewalkTex = createSidewalkTexture();
  const woodTex = createWoodTexture();
  const bark = createBarkTextures();
  const foliage = createFoliageTextures();
  const redMetal = createPaintedMetalTextures('#cf2e32', '#8f181c', 777);
  const steel = createBrushedSteelTextures(888);
  const hazardTex = createHazardStripeTexture();

  // 1. GRAMA + TUFOS 3D INSTANCIADOS
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI * 0.5;
  grass.receiveShadow = true;
  scene.add(grass);
  buildGrassTufts(scene);

  // 2. AVENIDA DIURNA COM ASFALTO + BUMP MAP
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 110),
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.022,
      roughness: 0.84,
    })
  );
  road.rotation.x = -Math.PI * 0.5;
  road.position.set(0, 0.015, -10);
  road.receiveShadow = true;
  scene.add(road);

  // 3. CALCADAS COM MEIO-FIO
  const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.86 });
  for (const sx of [-5.3, 5.3]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 110), swMat);
    sw.position.set(sx, 0.0, -10);
    sw.receiveShadow = true;
    sw.castShadow = true;
    scene.add(sw);
  }

  // 4. OBJETO HEROI 3D: SUPERIMA GIGANTE DE NEODIMIO NO MEIO DA RUA (0, 0.02, 0)
  const magnet = buildGiantMagnet3D(redMetal, steel, woodTex, hazardTex);
  magnet.position.set(0.0, 0.02, 0.0);
  scene.add(magnet);

  // 5. OBJETOS METALICOS ESCULPIDOS VOANDO + PLACA PARE + POSTE + CARRO AZUL 1963
  const flying = buildFlyingMetalProps(scene, steel);
  const stopSign = buildStopSign3D(steel);
  scene.add(stopSign);

  const streetLamp = buildStreetLamp3D(steel);
  scene.add(streetLamp);

  const car = buildVintageCar3D();
  car.position.set(2.1, 0.02, -13.5);
  scene.add(car);

  // 6. ARVORES CARVALHO EM CAMADAS (PERTO, MEIO, LONGE)
  const barkMat = new THREE.MeshStandardMaterial({
    map: bark.map, bumpMap: bark.bumpMap, bumpScale: 0.085, roughness: 0.92,
  });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0xbfe26e, emissive: 0x20320a, emissiveIntensity: 0.24, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0x9ec94f, emissive: 0x182808, emissiveIntensity: 0.22, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0x80b039, emissive: 0x121f06, emissiveIntensity: 0.18, roughness: 0.88 }),
  ];

  const treeCoords = [
    [-8.6, -5.5, 5.1, 2.1, 11],
    [8.8, -6.0, 5.2, 2.2, 22],
    [-9.2, 5.5, 4.8, 1.9, 33],
    [9.4, 4.8, 4.9, 1.9, 44],
    [-13.5, -16.5, 5.6, 2.3, 55],
    [13.8, -17.0, 5.5, 2.3, 66],
    [0.0, -34.0, 5.8, 2.6, 77],
  ];
  for (const [tx, tz, th, tr, sd] of treeCoords) {
    const trObj = makeTree(barkMat, foliageMats, th, tr, sd);
    trObj.position.set(tx, 0, tz);
    scene.add(trObj);
  }

  // Arbustos organicos perto das calcadas
  const bushCoords = [[-7.6, -1.5, 0.78], [7.8, -1.8, 0.82], [-8.0, 2.8, 0.86], [8.1, 2.2, 0.80]];
  for (let i = 0; i < bushCoords.length; i++) {
    const [bx, bz, br] = bushCoords[i];
    const bush = new THREE.Mesh(organicDisplace(new THREE.IcosahedronGeometry(br, 2), 0.16, 400 + i), foliageMats[i % 3]);
    bush.position.set(bx, br * 0.52, bz);
    bush.scale.set(1.25, 0.76, 1.1);
    bush.castShadow = true;
    bush.receiveShadow = true;
    scene.add(bush);
  }

  // 7. PREDIOS ARQUITETONICOS DO BAIRRO (paralaxe forte!)
  const bSpecs = [
    { x: -11.2, z: -13.5, w: 7.4, h: 8.0, d: 5.4, wallHex: '#c67a5c', mortarHex: '#dfd5c5', style: 'brick', trimHex: '#314459', awningHex: '#c44245', shopName: 'PADARIA', seed: 301 },
    { x: 11.2, z: -14.2, w: 7.6, h: 8.6, d: 5.4, wallHex: '#e2d7c1', mortarHex: '#b8aa92', style: 'stucco', trimHex: '#3b5748', awningHex: '#3b6e52', shopName: 'MERCADO', seed: 302 },
    { x: -11.8, z: -24.5, w: 7.2, h: 6.8, d: 5.2, wallHex: '#94ab96', mortarHex: '#6f8572', style: 'clapboard', trimHex: '#4a3a32', awningHex: '#c98838', shopName: 'CAFE', seed: 303 },
    { x: 11.6, z: -25.0, w: 7.2, h: 7.2, d: 5.2, wallHex: '#b87e64', mortarHex: '#d8cfc0', style: 'brick', trimHex: '#2e3e52', awningHex: '#3d638a', shopName: 'OFICINA', seed: 304 },
    { x: -11.2, z: -2.2, w: 6.8, h: 6.6, d: 5.0, wallHex: '#dfd3be', mortarHex: '#b5a790', style: 'stucco', trimHex: '#3b5748', awningHex: '#2f6d78', shopName: 'COZINHA', seed: 305 },
    { x: 11.4, z: 2.0, w: 6.8, h: 6.8, d: 5.0, wallHex: '#a9b8c4', mortarHex: '#7d8e9c', style: 'clapboard', trimHex: '#2f3d52', awningHex: '#b84245', shopName: null, seed: 306 },
  ];
  for (const s of bSpecs) {
    const b = buildNeighborhoodBuilding(s);
    b.position.set(s.x, 0, s.z);
    // Vira os predios das laterais levemente pra avenida para leitura arquitetonica rica!
    if (s.z > -8) b.rotation.y = s.x < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    scene.add(b);
  }

  // 8. COLINAS AO FUNDO
  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 0.94 });
  for (const [hx, hz, rx, ry, rz] of [[-28, -50, 26, 9.5, 16], [4, -56, 34, 11.5, 18], [32, -50, 26, 9.0, 16], [0, 42, 34, 9.5, 16]]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillMat);
    h.scale.set(rx, ry, rz);
    h.position.set(hx, -2.0, hz);
    scene.add(h);
  }

  return { sun, magnet, flying, stopSign, streetLamp, car };
}

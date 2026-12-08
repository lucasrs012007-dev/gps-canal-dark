// scene3d.js - Cenario 3D estilizado de alta qualidade calibrado diretamente em refs/ (Ricks Clips)
// Nutty Narrows Bridge (Longview, WA, 1963) + Esquilo 3D esculpido + Carro 1963 ExtrudeGeometry
// + Predios arquitetonicos de Main Street + Arvores com galhos e casca sulcada + Grama 3D instanciada
import * as THREE from './vendor/three.module.min.js';
import {
  createAluminumTexture,
  createAsphaltTexture,
  createAwningTexture,
  createBarkTextures,
  createEnamelSignTexture,
  createFacadeTextures,
  createFireHoseDeckTexture,
  createFoliageTextures,
  createFurTextures,
  createGrassTexture,
  createHillTexture,
  createShopSignTexture,
  createSidewalkTexture,
  createSkyDomeTexture,
  createWoodTexture,
  mulberry32,
} from './textures.js';

/** Desloca vertices de uma geometria de forma 100% deterministica para quebrar bolas perfeitas. */
function organicDisplace(geo, amp, seed) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 3.7 + seed * 1.1) * Math.cos(v.y * 4.3 + seed * 0.7)
      + 0.55 * Math.sin(v.z * 5.9 + v.x * 2.3 + seed * 1.9);
    const scale = 1.0 + n * amp;
    pos.setXYZ(i, v.x * scale, v.y * scale, v.z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Arvore carvalho estilizada com tronco sulcado, raizes abertas, galhos reais
 * e copa arejada em camadas (calibrada em ref_08, ref_10, ref_11, ref_12!).
 */
function makeTree(barkMat, foliageMats, height = 5.4, crownR = 2.2, seed = 1) {
  const rand = mulberry32(seed * 97 + 13);
  const g = new THREE.Group();

  // Tronco principal com base alargada (raizes)
  const trunkPts = [
    new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.41, 0.55),
    new THREE.Vector2(0.35, height * 0.42),
    new THREE.Vector2(0.28, height * 0.78),
    new THREE.Vector2(0.18, height * 1.02),
  ];
  const trunkGeo = new THREE.LatheGeometry(trunkPts, 12);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Galhos reais saindo do tronco em angulos variados (como ref_11 e ref_12!)
  const branchSpecs = [
    { y: height * 0.58, len: crownR * 0.95, r0: 0.16, r1: 0.07, az: 0.4, tilt: 0.95 },
    { y: height * 0.64, len: crownR * 0.92, r0: 0.15, r1: 0.07, az: 2.35, tilt: 0.88 },
    { y: height * 0.70, len: crownR * 0.85, r0: 0.14, r1: 0.06, az: 4.15, tilt: 0.82 },
    { y: height * 0.78, len: crownR * 0.78, r0: 0.13, r1: 0.06, az: 5.55, tilt: 0.72 },
    { y: height * 0.86, len: crownR * 0.65, r0: 0.11, r1: 0.05, az: 1.35, tilt: 0.55 },
  ];

  const leafCenters = [
    [0, height + crownR * 0.48, 0, crownR * 0.62, 0],
    [0.35, height + crownR * 0.74, -0.20, crownR * 0.46, 0],
    [-0.45, height + crownR * 0.62, 0.30, crownR * 0.48, 1],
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

    // Pontas dos galhos recebem tufos arejados de folhagem em 2-3 camadas
    const tipX = Math.sin(az) * Math.sin(b.tilt) * b.len;
    const tipZ = Math.cos(az) * Math.sin(b.tilt) * b.len;
    const tipY = b.y + Math.cos(b.tilt) * b.len;
    leafCenters.push([tipX, tipY + 0.15, tipZ, crownR * (0.42 + rand() * 0.16), i % 3]);
    leafCenters.push([
      tipX * 0.76 + (rand() - 0.5) * 0.55,
      tipY + 0.58 + rand() * 0.35,
      tipZ * 0.76 + (rand() - 0.5) * 0.55,
      crownR * (0.36 + rand() * 0.14),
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

/**
 * Tufos de grama 3D instanciados ao longo das bordas de calcada, placas e arvores
 * (1 unico draw call, calibrado em ref_07, ref_10, ref_11, ref_12!).
 */
function buildGrassTufts(scene) {
  const rand = mulberry32(771963);
  // Geometria de um tufo de 3 folhas de grama pontudas cruzadas
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0);
  bladeShape.quadraticCurveTo(-0.032, 0.22, 0.015, 0.42);
  bladeShape.quadraticCurveTo(0.036, 0.18, 0.045, 0);
  bladeShape.closePath();

  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 4);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x82b339,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });

  const positions = [];
  // Faixas ao longo das duas bordas externas da calcada + base das arvores e placa LONGVIEW
  for (let z = -16; z <= 10; z += 0.42) {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const x = side * (6.85 + rand() * 2.4);
        const zz = z + (rand() - 0.5) * 0.45;
        positions.push([x, 0.0, zz, 0.72 + rand() * 0.75]);
      }
    }
  }
  // Concentracao extra ao redor da placa LONGVIEW 1963 (-7.15, -0.85) e das arvores da ponte
  for (let i = 0; i < 42; i++) {
    const a = rand() * Math.PI * 2;
    const r = 0.22 + rand() * 1.35;
    positions.push([-7.15 + Math.cos(a) * r, 0.0, -0.85 + Math.sin(a) * r, 0.8 + rand() * 0.65]);
  }
  for (const tx of [-5.75, 5.75]) {
    for (let i = 0; i < 24; i++) {
      const a = rand() * Math.PI * 2;
      const r = 0.55 + rand() * 0.95;
      positions.push([tx + Math.cos(a) * r, 0.06, -2.0 + Math.sin(a) * r, 0.75 + rand() * 0.55]);
    }
  }

  const total = positions.length * 3;
  const inst = new THREE.InstancedMesh(bladeGeo, mat, total);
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
 * Constroi o Objeto Heroi 3D: Nutty Narrows Bridge (Longview, WA, 1963)
 * CORRIGIDO BUG t=9.5s: placa UNICA central esmaltada (sem segunda placa traseira vazando/duplicando!)
 */
function buildNuttyNarrowsBridge(alumTex, deckTex, woodTex) {
  const bridge = new THREE.Group();
  const deckY = 3.28;
  const spanHalf = 5.65;

  const alumMat = new THREE.MeshStandardMaterial({
    map: alumTex,
    roughness: 0.34,
    metalness: 0.64,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x3b424f,
    roughness: 0.42,
    metalness: 0.70,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.76,
    metalness: 0.05,
  });
  const trimWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xc23c40,
    roughness: 0.48,
    metalness: 0.18,
  });

  // 1. Passarela em catenaria suave
  const deckPts = [];
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = -spanHalf + u * (spanHalf * 2);
    const sag = 0.24 * Math.pow(x / spanHalf, 2);
    deckPts.push(new THREE.Vector3(x, deckY + sag, 0));
  }

  for (let i = 0; i < segs; i++) {
    const p0 = deckPts[i];
    const p1 = deckPts[i + 1];
    const len = p0.distanceTo(p1);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.10, 0.56), deckMat);
    plank.position.copy(mid);
    plank.rotation.z = ang;
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);

    for (const sz of [-0.29, 0.29]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.085, 0.055), alumMat);
      rail.position.set(mid.x, mid.y + 0.06, sz);
      rail.rotation.z = ang;
      rail.castShadow = true;
      bridge.add(rail);
    }

    if (i % 2 === 0) {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.68), trimWoodMat);
      cleat.position.set(mid.x, mid.y - 0.06, 0);
      cleat.castShadow = true;
      bridge.add(cleat);
    }
  }

  // 2. Duas torres de suspensao detalhadas em x = -1.95 e +1.95
  const towerXs = [-1.95, 1.95];
  const towerTopY = deckY + 1.54;
  for (const tx of towerXs) {
    const baseY = deckY + 0.24 * Math.pow(tx / spanHalf, 2) - 0.12;
    const h = towerTopY - baseY;
    for (const sz of [-0.31, 0.31]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.076, h, 12), alumMat);
      col.position.set(tx, baseY + h * 0.5, sz);
      col.castShadow = true;
      col.receiveShadow = true;
      bridge.add(col);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12), redAccentMat);
      collar.position.set(tx, towerTopY - 0.05, sz);
      bridge.add(collar);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), redAccentMat);
      cap.position.set(tx, towerTopY + 0.06, sz);
      cap.castShadow = true;
      bridge.add(cap);
    }
    for (const cy of [towerTopY - 0.12, towerTopY - 0.58]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.70), alumMat);
      bar.position.set(tx, cy, 0);
      bar.castShadow = true;
      bridge.add(bar);
    }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.62), redAccentMat);
    arch.position.set(tx, towerTopY - 0.30, 0);
    bridge.add(arch);
  }

  // 3. Cabos principais de suspensao e tirantes verticais
  function mainCableY(x) {
    const ax = Math.abs(x);
    if (ax <= 1.95) {
      const k = x / 1.95;
      return deckY + 0.56 + (towerTopY - (deckY + 0.56)) * (k * k);
    }
    const k = (ax - 1.95) / (spanHalf - 1.95);
    return towerTopY - (towerTopY - (deckY + 0.32)) * Math.pow(k, 1.35);
  }

  for (const sz of [-0.31, 0.31]) {
    const curvePts = [];
    for (let i = 0; i <= 36; i++) {
      const x = -spanHalf + (i / 36) * (spanHalf * 2);
      curvePts.push(new THREE.Vector3(x, mainCableY(x), sz));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.028, 8, false), cableMat);
    cable.castShadow = true;
    bridge.add(cable);

    for (let x = -4.6; x <= 4.61; x += 0.55) {
      if (Math.abs(Math.abs(x) - 1.95) < 0.22) continue;
      const yTop = mainCableY(x);
      const yBot = deckY + 0.24 * Math.pow(x / spanHalf, 2) + 0.05;
      const rh = Math.max(0.08, yTop - yBot);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, rh, 6), alumMat);
      rod.position.set(x, yBot + rh * 0.5, sz);
      bridge.add(rod);
    }
  }

  // 4. PLACA UNICA ESMALTADA "NUTTY NARROWS / 1963" (CORRIGE DUPLICACAO EM t=9.5s!)
  // Uma unica chapa metalica com face frontal esmaltada e traseira lisa de aluminio (ZERO plaqueBack!)
  const plaqueTex = createEnamelSignTexture('NUTTY NARROWS', '1963', '#c63b38', '#f7f3e9', '#1b1d22');
  const plaqueFrontMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.38,
    metalness: 0.14,
  });
  const plaqueMetalMat = new THREE.MeshStandardMaterial({
    color: 0x626874,
    roughness: 0.48,
    metalness: 0.58,
  });
  // Ordem BoxGeometry: [+X, -X, +Y, -Y, +Z (frente), -Z (verso)]
  const plaqueMaterials = [
    plaqueMetalMat, plaqueMetalMat,
    plaqueMetalMat, plaqueMetalMat,
    plaqueFrontMat, plaqueMetalMat,
  ];
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 0.048), plaqueMaterials);
  plaque.position.set(0, deckY - 0.32, 0.29);
  plaque.castShadow = true;
  plaque.receiveShadow = true;
  bridge.add(plaque);

  // Suportes de aco fixando a placa unica sob o deck
  for (const hx of [-0.48, 0.48]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.20, 0.045), alumMat);
    br.position.set(hx, deckY - 0.08, 0.29);
    bridge.add(br);
  }

  return bridge;
}

/**
 * ESQUILO 3D ESCULPIDO (ZERO bolas lisas coladas!)
 * - Torso continuo via LatheGeometry com cintura, lombo arqueado e peito afinado
 * - Pelagem pintada PBR (createFurTextures: cor + bumpMap)
 * - Cabeca modelada com focinho afilado, bochechas, olhos brilhantes com brilho branco e orelhas concavas
 * - Cauda fofa em S organica (tubo esculpido com variacao de diametro + tufos peludos + ponta clara)
 * - Bolota detalhada com cúpula texturizada nas patinhas
 */
function buildSquirrel3D(furTex, bellyTex) {
  const sq = new THREE.Group();

  const furMat = new THREE.MeshStandardMaterial({
    map: furTex.map,
    bumpMap: furTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.86,
    metalness: 0.02,
  });
  const tailTipMat = new THREE.MeshStandardMaterial({
    map: furTex.map,
    bumpMap: furTex.bumpMap,
    bumpScale: 0.04,
    color: 0xf4c892,
    roughness: 0.88,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    map: bellyTex.map,
    bumpMap: bellyTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.90,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xe6ad8a, roughness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111014, roughness: 0.16, metalness: 0.1 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const acornBodyMat = new THREE.MeshStandardMaterial({ color: 0x99602b, roughness: 0.42, metalness: 0.08 });
  const acornCapMat = new THREE.MeshStandardMaterial({ color: 0x543318, roughness: 0.92 });

  // 1. TORSO CONTINUO ESCULPIDO (LatheGeometry deitado ao longo de X: quadril robusto -> lombo -> peito)
  const torsoProfile = [
    new THREE.Vector2(0.001, -0.25),
    new THREE.Vector2(0.115, -0.22),
    new THREE.Vector2(0.175, -0.13),
    new THREE.Vector2(0.188, -0.02),
    new THREE.Vector2(0.165, 0.10),
    new THREE.Vector2(0.125, 0.20),
    new THREE.Vector2(0.082, 0.27),
    new THREE.Vector2(0.001, 0.30),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 20);
  torsoGeo.rotateZ(-Math.PI * 0.5);
  torsoGeo.scale(1.0, 0.92, 0.84);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.set(0.0, 0.21, 0);
  torso.rotation.z = 0.22; // lombo naturalmente arqueado para frente/cima
  torso.castShadow = true;
  torso.receiveShadow = true;
  sq.add(torso);

  // Barriga creme integrada ao peito
  const bellyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.105, -0.06),
    new THREE.Vector2(0.122, 0.04),
    new THREE.Vector2(0.090, 0.14),
    new THREE.Vector2(0.001, 0.19),
  ], 16);
  bellyGeo.rotateZ(-Math.PI * 0.5);
  bellyGeo.scale(1.0, 0.78, 0.82);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0.07, 0.175, 0);
  belly.rotation.z = 0.28;
  sq.add(belly);

  // 2. CABECA ESCULPIDA COM FOCINHO AFILADO E BOCHECHAS
  const headGrp = new THREE.Group();
  headGrp.position.set(0.24, 0.37, 0);

  const skullProfile = [
    new THREE.Vector2(0.001, -0.13),
    new THREE.Vector2(0.095, -0.11),
    new THREE.Vector2(0.132, -0.03),
    new THREE.Vector2(0.124, 0.05),
    new THREE.Vector2(0.088, 0.12),
    new THREE.Vector2(0.048, 0.18),
    new THREE.Vector2(0.001, 0.205),
  ];
  const skullGeo = new THREE.LatheGeometry(skullProfile, 18);
  skullGeo.rotateZ(-Math.PI * 0.5);
  skullGeo.scale(1.0, 0.90, 0.86);
  const skull = new THREE.Mesh(skullGeo, furMat);
  skull.rotation.z = -0.10;
  skull.castShadow = true;
  headGrp.add(skull);

  // Bochechas fofinhas + queixo claro
  for (const sz of [-0.062, 0.062]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), furMat);
    cheek.scale.set(1.15, 0.88, 0.82);
    cheek.position.set(0.065, -0.025, sz);
    headGrp.add(cheek);
  }

  // Focinho escuro brilhante
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), darkMat);
  nose.scale.set(1.0, 0.82, 1.15);
  nose.position.set(0.198, -0.012, 0);
  headGrp.add(nose);

  // Orelhas pontudas concavas (casca externa peluda + interior rosado) + olhos com brilho branco
  for (const sz of [-0.072, 0.072]) {
    const earGrp = new THREE.Group();
    earGrp.position.set(-0.02, 0.115, sz);
    earGrp.rotation.set(sz > 0 ? 0.20 : -0.20, 0, 0.18);

    const earOut = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.115, 10), furMat);
    earOut.scale.set(0.68, 1.0, 0.95);
    earOut.castShadow = true;
    earGrp.add(earOut);

    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.078, 8), innerEarMat);
    earIn.scale.set(0.45, 0.95, 0.78);
    earIn.position.set(0.014, -0.008, 0);
    earGrp.add(earIn);
    headGrp.add(earGrp);

    // Olho escuro expressivo + pontinho de brilho branco
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.029, 12, 10), darkMat);
    eye.position.set(0.095, 0.032, sz * 1.18);
    headGrp.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), highlightMat);
    glint.position.set(0.112, 0.044, sz * 1.28);
    headGrp.add(glint);
  }
  sq.add(headGrp);
  sq.userData.head = headGrp;

  // 3. COXA TRASEIRA MUSCULOSA + PATAS ARTICULADAS (esquerda e direita)
  const legs = [];
  for (const sz of [-0.11, 0.11]) {
    // Coxa traseira organica
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), furMat);
    haunch.scale.set(1.18, 1.05, 0.62);
    haunch.position.set(-0.11, 0.145, sz * 0.92);
    haunch.castShadow = true;
    sq.add(haunch);

    // Pata traseira + pe
    const backFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.085, 6, 8), furMat);
    backFoot.rotation.z = Math.PI * 0.45;
    backFoot.position.set(-0.08, 0.038, sz);
    backFoot.castShadow = true;
    sq.add(backFoot);

    // Braco dianteiro + patinha estendida
    const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.095, 6, 8), furMat);
    foreArm.position.set(0.17, 0.11, sz * 0.82);
    foreArm.rotation.z = -0.55;
    foreArm.castShadow = true;
    sq.add(foreArm);
    legs.push({ backFoot, foreArm, side: sz > 0 ? 1 : -1 });
  }
  sq.userData.legs = legs;

  // 4. BOLOTA DETALHADA (noz lisa + chapeu/cupula aspera + cabinho)
  const acorn = new THREE.Group();
  acorn.position.set(0.31, 0.23, 0);
  acorn.rotation.z = -0.35;
  const nutBody = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), acornBodyMat);
  nutBody.scale.set(0.88, 1.15, 0.88);
  acorn.add(nutBody);
  const nutCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), acornCapMat);
  nutCap.position.y = 0.016;
  acorn.add(nutCap);
  const nutStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.036, 6), acornCapMat);
  nutStem.position.y = 0.072;
  nutStem.rotation.z = 0.25;
  acorn.add(nutStem);
  sq.add(acorn);

  // 5. CAUDA FOFA EM S ESCULPIDA (malha continua de raio variavel ao longo de CatmullRomCurve3!)
  const tailGrp = new THREE.Group();
  tailGrp.position.set(-0.20, 0.18, 0);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.00, 0.00, 0),
    new THREE.Vector3(-0.14, 0.09, 0),
    new THREE.Vector3(-0.24, 0.27, 0),
    new THREE.Vector3(-0.19, 0.47, 0),
    new THREE.Vector3(-0.04, 0.56, 0),
    new THREE.Vector3(0.08, 0.50, 0),
  ]);

  // Constroi tubo organico com raio variavel (fino na raiz -> bem fofo no meio -> ponta suave)
  const tSegs = 28;
  const rSegs = 12;
  const frames = tailCurve.computeFrenetFrames(tSegs, false);
  const tVerts = [];
  const tUvs = [];
  const tIndices = [];

  for (let i = 0; i <= tSegs; i++) {
    const u = i / tSegs;
    const pt = tailCurve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Perfil de volume peludo natural
    const radius = 0.048 + Math.sin(u * Math.PI * 0.92) * 0.105 + Math.sin(u * Math.PI * 4.0) * 0.008;
    const radY = radius * 1.12;
    const radZ = radius * 0.86;
    for (let j = 0; j <= rSegs; j++) {
      const v = (j / rSegs) * Math.PI * 2;
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);
      const vx = pt.x + (N.x * cosV * radY + B.x * sinV * radZ);
      const vy = pt.y + (N.y * cosV * radY + B.y * sinV * radZ);
      const vz = pt.z + (N.z * cosV * radY + B.z * sinV * radZ);
      tVerts.push(vx, vy, vz);
      tUvs.push(u * 2.5, j / rSegs);
    }
  }
  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * (rSegs + 1) + j;
      const b = (i + 1) * (rSegs + 1) + j;
      const c = (i + 1) * (rSegs + 1) + (j + 1);
      const d = i * (rSegs + 1) + (j + 1);
      tIndices.push(a, b, d, b, c, d);
    }
  }
  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute('position', new THREE.Float32BufferAttribute(tVerts, 3));
  tailGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUvs, 2));
  tailGeo.setIndex(tIndices);
  tailGeo.computeVertexNormals();

  const tailMesh = new THREE.Mesh(tailGeo, furMat);
  tailMesh.castShadow = true;
  tailMesh.receiveShadow = true;
  tailGrp.add(tailMesh);

  // Ponta clara fofa da cauda
  const tipGeo = organicDisplace(new THREE.IcosahedronGeometry(0.082, 2), 0.14, 91);
  const tipMesh = new THREE.Mesh(tipGeo, tailTipMat);
  tipMesh.position.set(0.07, 0.50, 0);
  tipMesh.scale.set(1.15, 0.88, 0.82);
  tipMesh.castShadow = true;
  tailGrp.add(tipMesh);

  sq.add(tailGrp);
  sq.userData.tail = tailGrp;

  return sq;
}

/**
 * CARRO VINTAGE 1963 ESCULPIDO EM EXTRUDEGEOMETRY (calibrado no carro real de ref_11!)
 * - Silhueta lateral continua com capô longo, para-brisa inclinado, teto bicolor, para-lamas com arcos de roda
 * - Janelas escuras reflexivas recuadas + pilares A/B/C + grade cromada + farois redondos + rodas faixa-branca
 */
function buildVintageCar3D() {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc23e42, roughness: 0.28, metalness: 0.26 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.34, metalness: 0.10 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x22324c, roughness: 0.12, metalness: 0.65 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x2c282a, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe3e7ef, roughness: 0.16, metalness: 0.88 });
  const grilleDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness: 0.65, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.86 });
  const whitewallMat = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.55 });
  const headLightMat = new THREE.MeshStandardMaterial({ color: 0xfff7cc, emissive: 0xffe484, emissiveIntensity: 0.65, roughness: 0.2 });
  const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xd92626, emissive: 0x991111, emissiveIntensity: 0.45, roughness: 0.25 });

  // 1. CARROCERIA INFERIOR ESCULPIDA (ExtrudeGeometry no plano Z-Y com arcos de roda cavados!)
  // Nota: Shape usa X_shape -> eixo Z do carro (frente em +2.05, traseira em -2.05), Y_shape -> altura Y
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.02, 0.36);
  // Arco traseiro em z = -1.25 (r = 0.43)
  bodyShape.lineTo(-1.68, 0.36);
  bodyShape.absarc(-1.25, 0.36, 0.43, Math.PI, 0, true);
  // Soleira central
  bodyShape.lineTo(0.82, 0.36);
  // Arco dianteiro em z = +1.25 (r = 0.43)
  bodyShape.absarc(1.25, 0.36, 0.43, Math.PI, 0, true);
  // Frente arredondada anos 60 + capô longo
  bodyShape.lineTo(2.04, 0.38);
  bodyShape.quadraticCurveTo(2.12, 0.68, 2.02, 0.90);
  bodyShape.lineTo(0.84, 0.96);
  // Base do para-brisa + traseira com leve rabeta anos 60
  bodyShape.lineTo(-1.96, 0.94);
  bodyShape.quadraticCurveTo(-2.08, 0.72, -2.02, 0.36);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 14,
  });
  // Centraliza no eixo X do carro e gira para frente apontar em +Z
  bodyGeo.translate(0, 0, -0.78);
  bodyGeo.rotateY(-Math.PI * 0.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  car.add(bodyMesh);

  // 2. CABINE ESCULPIDA BICOLOR (ExtrudeGeometry com para-brisa inclinado e teto creme 1963)
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.26, 0.92);
  cabShape.lineTo(-0.88, 1.44);
  cabShape.quadraticCurveTo(-0.78, 1.50, -0.62, 1.50);
  cabShape.lineTo(0.32, 1.50);
  cabShape.quadraticCurveTo(0.46, 1.49, 0.54, 1.42);
  cabShape.lineTo(0.84, 0.93);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  cabGeo.translate(0, 0, -0.67);
  cabGeo.rotateY(-Math.PI * 0.5);
  const cabMesh = new THREE.Mesh(cabGeo, roofMat);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  car.add(cabMesh);

  // Vidros reflexivos recuados (para-brisa, traseiro e laterais) + pilares B/C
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

  // Vidro frontal e traseiro largos
  const fbGlassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 1.24, bevelEnabled: false });
  fbGlassGeo.scale(1.04, 0.95, 1.0);
  fbGlassGeo.translate(0, 0.05, -0.62);
  fbGlassGeo.rotateY(-Math.PI * 0.5);
  car.add(new THREE.Mesh(fbGlassGeo, glassMat));

  // Coluna central (pilar B) creme nas duas laterais para leitura imediata de carro real
  for (const sx of [-0.77, 0.77]) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.09), roofMat);
    bPillar.position.set(sx, 1.20, -0.14);
    car.add(bPillar);

    // Friso cromado lateral de ponta a ponta (classico 1963!)
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 3.92), chromeMat);
    trim.position.set(sx * 1.15, 0.76, 0.0);
    car.add(trim);

    // Retrovisor cromado
    const mir = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), chromeMat);
    mir.scale.set(1.2, 0.75, 0.7);
    mir.position.set(sx * 1.22, 1.05, 0.78);
    car.add(mir);
  }

  // Fundo escuro sob os para-lamas (chassi)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 3.65), interiorMat);
  chassis.position.set(0, 0.34, 0);
  car.add(chassis);

  // 3. GRADE FRONTAL CROMADA + FAROIS REDONDOS DUPLOS + PARA-CHOQUES CROMADOS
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
    // Aro cromado + lente luminosa dianteira
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.10, 16), chromeMat);
    bezel.rotation.x = Math.PI * 0.5;
    bezel.position.set(sx, 0.73, 2.08);
    car.add(bezel);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.11, 16), headLightMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(sx, 0.73, 2.09);
    car.add(lens);

    // Lanternas traseiras redondas classicas
    const tBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.09, 14), chromeMat);
    tBezel.rotation.x = Math.PI * 0.5;
    tBezel.position.set(sx, 0.74, -2.07);
    car.add(tBezel);
    const tLens = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.10, 14), tailLightMat);
    tLens.rotation.x = Math.PI * 0.5;
    tLens.position.set(sx, 0.74, -2.08);
    car.add(tLens);
  }

  // Para-choques envolventes cromados frente e tras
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

  // 4. QUATRO RODAS DETALHADAS COM PNEU, FAIXA BRANCA 1963 E CALOTA CROMADA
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
  car.userData.wheels = wheels;

  return car;
}

/**
 * PREDIO ARQUITETONICO DE MAIN STREET 1963 (Longview, WA)
 * - Paredes com tijolo/madeira/reboco + bumpMap
 * - Socalco de pedra, cimalha projetada, parapeito de telhado com chamine
 * - Janelas 3D recuadas com peitoril, moldura creme e vidro reflexivo
 * - Vitrine terrea + toldo listrado inclinado + placa de loja pintada
 */
function buildMainStreetBuilding(spec) {
  const { w, h, d, wallHex, mortarHex, style, trimHex, awningHex, shopName, seed } = spec;
  const g = new THREE.Group();

  const fac = createFacadeTextures(wallHex, mortarHex, style, seed);
  const wallMat = new THREE.MeshStandardMaterial({
    map: fac.map,
    bumpMap: fac.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.74 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbc2b3, roughness: 0.84 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x3b5978, roughness: 0.18, metalness: 0.45 });
  const warmShopGlassMat = new THREE.MeshStandardMaterial({ color: 0x627e96, emissive: 0x3d3324, emissiveIntensity: 0.22, roughness: 0.2 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.7 });

  // Volume principal
  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  main.position.y = h * 0.5;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Socalco de pedra na base + faixa horizontal entre terreo e 2o andar
  const baseBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.52, d + 0.16), stoneMat);
  baseBand.position.y = 0.26;
  baseBand.receiveShadow = true;
  g.add(baseBand);

  const midLedge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.22, d + 0.22), stoneMat);
  midLedge.position.y = 3.25;
  midLedge.castShadow = true;
  g.add(midLedge);

  // Cimalha arquitetonica escalonada + parapeito de telhado
  const cornice1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.30, d + 0.42), stoneMat);
  cornice1.position.y = h - 0.05;
  cornice1.castShadow = true;
  g.add(cornice1);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.55, d + 0.16), trimMat);
  parapet.position.y = h + 0.34;
  parapet.castShadow = true;
  g.add(parapet);

  // Frontao decorativo central no topo + chamine de tijolos
  const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.46, 0.38), stoneMat);
  crown.position.set(0, h + 0.62, d * 0.5 - 0.12);
  g.add(crown);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.25, 0.68), wallMat);
  chimney.position.set(w * 0.28, h + 0.95, -d * 0.18);
  chimney.castShadow = true;
  g.add(chimney);

  // Pilastras verticais de tijolo/pedra nas quinas frontais
  for (const px of [-w * 0.47, w * 0.47]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, h, 0.26), stoneMat);
    pil.position.set(px, h * 0.5, d * 0.5 + 0.04);
    g.add(pil);
  }

  // Janelas 3D reais nos andares superiores (fachada frontal +Z)
  const floors = h > 7.2 ? 2 : 1;
  const cols = w > 6.8 ? 3 : 2;
  const winW = 1.15;
  const winH = 1.52;
  const spanX = w - 1.75;
  for (let fl = 0; fl < floors; fl++) {
    const wy = 4.45 + fl * 2.25;
    if (wy + winH * 0.5 > h - 0.45) continue;
    for (let col = 0; col < cols; col++) {
      const wx = cols === 1 ? 0 : -spanX * 0.5 + (col / (cols - 1)) * spanX;
      const zf = d * 0.5;

      // Moldura 3D projetada
      const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, winH + 0.16, 0.14), frameMat);
      frame.position.set(wx, wy, zf + 0.03);
      g.add(frame);

      // Vidro reflexivo recuado
      const pane = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.06, winH - 0.06, 0.08), glassMat);
      pane.position.set(wx, wy, zf + 0.08);
      g.add(pane);

      // Travessas internas da janela (mullions)
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.06, 0.12), frameMat);
      hBar.position.set(wx, wy + 0.05, zf + 0.09);
      g.add(hBar);
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.12), frameMat);
      vBar.position.set(wx, wy, zf + 0.09);
      g.add(vBar);

      // Peitoril + lintel de pedra 3D projetados
      const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.32, 0.14, 0.24), stoneMat);
      sill.position.set(wx, wy - winH * 0.5 - 0.08, zf + 0.08);
      sill.castShadow = true;
      g.add(sill);

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.28, 0.16, 0.20), stoneMat);
      lintel.position.set(wx, wy + winH * 0.5 + 0.10, zf + 0.06);
      g.add(lintel);
    }
  }

  // Terreo comercial: vitrines + porta + toldo listrado inclinado + letreiro vintage
  const zf = d * 0.5;
  const shopW = w * 0.78;
  const shopFrame = new THREE.Mesh(new THREE.BoxGeometry(shopW + 0.22, 2.25, 0.18), trimMat);
  shopFrame.position.set(0, 1.55, zf + 0.04);
  g.add(shopFrame);

  const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(shopW - 0.16, 1.88, 0.12), warmShopGlassMat);
  shopGlass.position.set(0, 1.52, zf + 0.10);
  g.add(shopGlass);

  // Toldo listrado 3D inclinado sobre a vitrine
  const awningTex = createAwningTexture(awningHex, '#f5efe2');
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.78 });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(shopW + 0.30, 0.10, 1.08), awningMat);
  awning.position.set(0, 2.74, zf + 0.46);
  awning.rotation.x = 0.34;
  awning.castShadow = true;
  g.add(awning);

  // Placa de loja acima do toldo
  if (shopName) {
    const sTex = createShopSignTexture(shopName, trimHex, '#f8f2e4');
    const sBoard = new THREE.Mesh(
      new THREE.BoxGeometry(shopW * 0.78, 0.48, 0.10),
      new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.55 })
    );
    sBoard.position.set(0, 3.08, zf + 0.14);
    g.add(sBoard);
  }

  return g;
}

export function buildWorld(scene) {
  // Ceu natural diurno com nuvens cumulus (calibrado em ref_07..12!) + neblina luminosa suave
  const skyTex = createSkyDomeTexture();
  scene.background = skyTex;
  scene.fog = new THREE.Fog(0xcadff2, 26, 86);

  // Sol quente diurno com sombras nitidas (como ref_07, ref_09, ref_10, ref_12!)
  const sun = new THREE.DirectionalLight(0xfff5e0, 3.05);
  sun.position.set(16, 17, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -15;
  sun.shadow.camera.right = 15;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 54;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.022;
  sun.shadow.radius = 2.0;
  scene.add(sun);

  // Luz hemisferica luminosa (ceu claro + rebote de grama ensolarada)
  const hemi = new THREE.HemisphereLight(0xcbe4ff, 0x86ad4c, 1.24);
  scene.add(hemi);

  // Texturas PBR pintadas
  const grassTex = createGrassTexture();
  const hillTex = createHillTexture();
  const asphalt = createAsphaltTexture();
  const sidewalkTex = createSidewalkTexture();
  const woodTex = createWoodTexture();
  const hoseTex = createFireHoseDeckTexture();
  const alumTex = createAluminumTexture();
  const bark = createBarkTextures();
  const foliage = createFoliageTextures();
  const fur = createFurTextures('#be6228', '#e08f46', '#7b3513');
  const bellyFur = createFurTextures('#f0dcc0', '#fbf0dc', '#d4b892');

  // 1. CHAO DE GRAMA ENSOLARADA
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI * 0.5;
  grass.receiveShadow = true;
  scene.add(grass);

  // Tufos de grama 3D instanciados nas bordas
  buildGrassTufts(scene);

  // 2. AVENIDA OLYMPIA WAY (asfalto diurno medio-claro com relevo, calibrado em ref_08/09/11)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 105),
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

  // 3. CALCADAS DE CONCRETO QUENTE COM MEIO-FIO
  const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.86 });
  for (const sx of [-5.3, 5.3]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 105), swMat);
    sw.position.set(sx, 0.0, -10); // topo em y = +0.08
    sw.receiveShadow = true;
    sw.castShadow = true;
    scene.add(sw);
  }

  // 4. ARVORES CARVALHO COM CASCA SULCADA + GALHOS + FOLHAGEM EM 3 TONS
  const barkMat = new THREE.MeshStandardMaterial({
    map: bark.map,
    bumpMap: bark.bumpMap,
    bumpScale: 0.085,
    roughness: 0.92,
  });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0xbfe26e, emissive: 0x20320a, emissiveIntensity: 0.25, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0x9ec94f, emissive: 0x182808, emissiveIntensity: 0.22, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ map: foliage.map, bumpMap: foliage.bumpMap, bumpScale: 0.05, color: 0x80b039, emissive: 0x121f06, emissiveIntensity: 0.18, roughness: 0.88 }),
  ];

  const treeLeft = makeTree(barkMat, foliageMats, 5.3, 2.25, 11);
  treeLeft.position.set(-5.85, 0.08, -2.0);
  scene.add(treeLeft);

  const treeRight = makeTree(barkMat, foliageMats, 5.3, 2.25, 22);
  treeRight.position.set(5.85, 0.08, -2.0);
  scene.add(treeRight);

  // 5. OBJETO HEROI 3D: NUTTY NARROWS BRIDGE em z = -2.0
  const heroBridge = buildNuttyNarrowsBridge(alumTex, hoseTex, woodTex);
  heroBridge.position.set(0, 0, -2.0);
  scene.add(heroBridge);

  // 6. ESQUILO 3D ESCULPIDO COM PELO PBR (na ponte + na avenida)
  const squirrelBridge = buildSquirrel3D(fur, bellyFur);
  squirrelBridge.scale.setScalar(1.36);
  squirrelBridge.position.set(-0.7, 3.33, -2.0);
  scene.add(squirrelBridge);

  const squirrelRoad = buildSquirrel3D(fur, bellyFur);
  squirrelRoad.scale.setScalar(1.52);
  squirrelRoad.position.set(-1.7, 0.02, 1.2);
  squirrelRoad.visible = false;
  scene.add(squirrelRoad);

  // 7. CARRO VINTAGE 1963 ESCULPIDO
  const car = buildVintageCar3D();
  car.position.set(1.65, 0.02, -14);
  scene.add(car);

  // 8. PLACA ESMALTADA "LONGVIEW / 1963" EM DOIS POSTES DE ACO (calibrada em ref_10!)
  const signGrp = new THREE.Group();
  const steelPostMat = new THREE.MeshStandardMaterial({ color: 0x7a818d, roughness: 0.42, metalness: 0.72 });
  for (const px of [-0.56, 0.56]) {
    const pMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.06), steelPostMat);
    pMesh.position.set(px, 1.075, -0.04);
    pMesh.castShadow = true;
    signGrp.add(pMesh);
  }
  const signTex = createEnamelSignTexture('LONGVIEW', '1963', '#c63b38', '#f7f3e9', '#1b1d22');
  const signFrontMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.36, metalness: 0.14 });
  const signMats = [
    steelPostMat, steelPostMat,
    steelPostMat, steelPostMat,
    signFrontMat, steelPostMat,
  ];
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 0.06), signMats);
  signBoard.position.set(0, 2.15, 0.02);
  signBoard.castShadow = true;
  signBoard.receiveShadow = true;
  signGrp.add(signBoard);
  signGrp.position.set(-7.15, 0, -0.85);
  signGrp.rotation.y = 0.52;
  scene.add(signGrp);

  // 9. BANCO DE PARQUE + ARBUSTOS ORGANICOS
  const benchGrp = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
  const legMat = new THREE.MeshStandardMaterial({ map: alumTex, roughness: 0.45, metalness: 0.55 });
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.10, 0.55), postMat);
  benchSeat.position.y = 0.52;
  benchSeat.castShadow = true;
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.46, 0.09), postMat);
  benchBack.position.set(0, 0.82, -0.24);
  benchBack.castShadow = true;
  for (const lx of [-0.65, 0.65]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.52, 0.48), legMat);
    leg.position.set(lx, 0.26, 0);
    leg.castShadow = true;
    benchGrp.add(leg);
  }
  benchGrp.add(benchSeat, benchBack);
  benchGrp.position.set(-7.45, 0.0, 4.4);
  benchGrp.rotation.y = 1.35;
  scene.add(benchGrp);

  const bushCoords = [
    [-7.9, 2.2, 0.76], [-8.4, -4.6, 1.02], [7.8, 1.8, 0.82], [8.2, -5.2, 0.98],
    [-8.6, 6.2, 0.90], [8.5, 5.4, 0.88],
  ];
  for (let i = 0; i < bushCoords.length; i++) {
    const [bx, bz, br] = bushCoords[i];
    const geo = organicDisplace(new THREE.IcosahedronGeometry(br, 2), 0.16, 400 + i);
    const bush = new THREE.Mesh(geo, foliageMats[i % 3]);
    bush.position.set(bx, br * 0.52, bz);
    bush.scale.set(1.25, 0.76, 1.10);
    bush.castShadow = true;
    bush.receiveShadow = true;
    scene.add(bush);
  }

  // Arvores extras em camadas (meio e longe)
  const extraTrees = [
    [-11.2, -10.5, 4.9, 1.95, 31],
    [10.8, -11.0, 5.1, 2.05, 42],
    [-11.5, 7.5, 4.6, 1.85, 53],
    [10.2, 7.2, 4.8, 1.85, 64],
    [-15.2, -19.5, 5.6, 2.35, 75],
    [15.0, -20.5, 5.5, 2.30, 86],
    [0.5, -34.0, 5.8, 2.60, 97],
  ];
  for (const [tx, tz, th, tr, sd] of extraTrees) {
    const trObj = makeTree(barkMat, foliageMats, th, tr, sd);
    trObj.position.set(tx, 0, tz);
    scene.add(trObj);
  }

  // 10. PREDIOS ARQUITETONICOS DE MAIN STREET LONGVIEW 1963 (substituindo caixas chapadas!)
  const bSpecs = [
    { x: -10.6, z: -20.5, w: 7.4, h: 8.2, d: 5.4, wallHex: '#c47558', mortarHex: '#dfd5c5', style: 'brick', trimHex: '#314459', awningHex: '#c44245', shopName: 'HARDWARE', seed: 201 },
    { x: 10.6, z: -21.0, w: 7.6, h: 8.8, d: 5.4, wallHex: '#e2d7c1', mortarHex: '#b8aa92', style: 'stucco', trimHex: '#3b5748', awningHex: '#3b6e52', shopName: 'BAKERY', seed: 202 },
    { x: -19.0, z: -24.5, w: 7.0, h: 6.8, d: 5.2, wallHex: '#94ab96', mortarHex: '#6f8572', style: 'clapboard', trimHex: '#4a3a32', awningHex: '#c98838', shopName: 'CAFE', seed: 203 },
    { x: 18.8, z: -24.8, w: 7.2, h: 7.2, d: 5.2, wallHex: '#b87e64', mortarHex: '#d8cfc0', style: 'brick', trimHex: '#2e3e52', awningHex: '#3d638a', shopName: 'BOOKS', seed: 204 },
    { x: -6.4, z: -34.0, w: 6.4, h: 6.4, d: 5.0, wallHex: '#dfd3be', mortarHex: '#b5a790', style: 'stucco', trimHex: '#8c3b3d', awningHex: '#b84245', shopName: null, seed: 205 },
    { x: 6.6, z: -34.5, w: 6.6, h: 6.8, d: 5.0, wallHex: '#a9b8c4', mortarHex: '#7d8e9c', style: 'clapboard', trimHex: '#2f3d52', awningHex: '#3a5d7c', shopName: null, seed: 206 },
  ];
  for (const s of bSpecs) {
    const b = buildMainStreetBuilding(s);
    b.position.set(s.x, 0, s.z);
    scene.add(b);
  }

  // 11. COLINAS ENSOLARADAS AO FUNDO
  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 0.94 });
  const hills = [
    [-28, -48, 26, 9.5, 16],
    [4, -56, 34, 11.5, 18],
    [32, -49, 26, 9.0, 16],
    [-12, 40, 28, 9.0, 16],
    [24, 42, 26, 8.5, 16],
  ];
  for (const [hx, hz, rx, ry, rz] of hills) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillMat);
    h.scale.set(rx, ry, rz);
    h.position.set(hx, -2.0, hz);
    scene.add(h);
  }

  return { sun, heroBridge, squirrelBridge, squirrelRoad, car, signGrp };
}

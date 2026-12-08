// scene3d.js - Cenario 3D completo em camadas (perto, meio, longe) + Objeto Heroi 3D
// Nutty Narrows Bridge (Longview, WA, 1963) + Esquilo 3D + Carro 1963 + Luz solar + Sombras reais
import * as THREE from './vendor/three.module.min.js';
import {
  createAluminumTexture,
  createAsphaltTexture,
  createBarkTexture,
  createBuildingTexture,
  createFireHoseDeckTexture,
  createFoliageTexture,
  createGrassTexture,
  createHillTexture,
  createPlaqueTexture,
  createSidewalkTexture,
  createSkyDomeTexture,
  createWoodTexture,
  mulberry32,
} from './textures.js';

function makeTree(barkMat, foliageMat, height = 5.4, crownR = 2.0, seed = 1) {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.38, height, 10),
    barkMat
  );
  trunk.position.y = height * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Copa volumosa em camadas (pinceladas de verde saturado)
  const puffs = [
    [0, height + 0.5, 0, crownR * 0.92],
    [-crownR * 0.55, height + 0.15, 0.35, crownR * 0.68],
    [crownR * 0.55, height + 0.20, -0.25, crownR * 0.72],
    [0.15, height + 0.95, 0.25, crownR * 0.62],
    [-0.25, height + 0.10, -0.55, crownR * 0.65],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(pr, 2), foliageMat);
    m.position.set(px + (rand() - 0.5) * 0.18, py, pz + (rand() - 0.5) * 0.18);
    m.scale.set(1.05, 0.82, 1.0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/**
 * Constroi o Objeto Heroi 3D: a Nutty Narrows Bridge (1963), ponte suspensa em miniatura
 * feita de tubos de aluminio (#747482) e mangueira de incendio pintada (#d6c8ab + faixas #b44245),
 * com duas torres de suspensao, cabos em catenaria, tirantes verticais e plaquinha frontal.
 */
function buildNuttyNarrowsBridge(alumTex, deckTex, woodTex) {
  const bridge = new THREE.Group();
  const deckY = 3.25;
  const spanHalf = 5.6;

  const alumMat = new THREE.MeshStandardMaterial({
    map: alumTex,
    roughness: 0.36,
    metalness: 0.62,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x3a3f4b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.78,
    metalness: 0.05,
  });
  const trimWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xb44245,
    roughness: 0.55,
    metalness: 0.15,
  });

  // 1. Passarela em catenaria suave (mangueira de incendio achatada + ripas de apoio)
  const deckPts = [];
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = -spanHalf + u * (spanHalf * 2);
    // Leve arco catenario na passarela (sobe levemente nas pontas, centro firme em deckY)
    const sag = 0.24 * Math.pow((x / spanHalf), 2);
    deckPts.push(new THREE.Vector3(x, deckY + sag, 0));
  }

  for (let i = 0; i < segs; i++) {
    const p0 = deckPts[i];
    const p1 = deckPts[i + 1];
    const len = p0.distanceTo(p1);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.10, 0.54), deckMat);
    plank.position.copy(mid);
    plank.rotation.z = ang;
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);

    // Trilhos laterais de aluminio da passarela
    for (const sz of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.08, 0.05), alumMat);
      rail.position.set(mid.x, mid.y + 0.06, sz);
      rail.rotation.z = ang;
      rail.castShadow = true;
      bridge.add(rail);
    }

    // Travessa de madeira por baixo a cada 2 segmentos
    if (i % 2 === 0) {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 0.66), trimWoodMat);
      cleat.position.set(mid.x, mid.y - 0.06, 0);
      cleat.castShadow = true;
      bridge.add(cleat);
    }
  }

  // 2. Duas Torres de Suspensao em miniatura (estilo Tacoma Narrows / Nutty Narrows) em x = -1.9 e +1.9
  const towerXs = [-1.95, 1.95];
  const towerTopY = deckY + 1.52;
  for (const tx of towerXs) {
    const baseY = deckY + 0.24 * Math.pow(tx / spanHalf, 2) - 0.12;
    const h = towerTopY - baseY;
    for (const sz of [-0.30, 0.30]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, h, 10), alumMat);
      col.position.set(tx, baseY + h * 0.5, sz);
      col.castShadow = true;
      col.receiveShadow = true;
      bridge.add(col);
      // Esfera decorativa vermelha no topo do pilar (cor quente destacando o heroi 3D)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), redAccentMat);
      cap.position.set(tx, towerTopY + 0.06, sz);
      cap.castShadow = true;
      bridge.add(cap);
    }
    // Travessas horizontais e em X da torre
    for (const cy of [towerTopY - 0.10, towerTopY - 0.56]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.68), alumMat);
      bar.position.set(tx, cy, 0);
      bar.castShadow = true;
      bridge.add(bar);
    }
    // Arco vermelho decorativo no portal da torre
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.62), redAccentMat);
    arch.position.set(tx, towerTopY - 0.28, 0);
    bridge.add(arch);
  }

  // 3. Cabos principais de suspensao (curva catenaria passando pelos topos das torres)
  function mainCableY(x) {
    const ax = Math.abs(x);
    if (ax <= 1.95) {
      const k = x / 1.95; // -1..1
      return deckY + 0.56 + (towerTopY - (deckY + 0.56)) * (k * k);
    }
    const k = (ax - 1.95) / (spanHalf - 1.95); // 0..1
    return towerTopY - (towerTopY - (deckY + 0.32)) * Math.pow(k, 1.35);
  }

  for (const sz of [-0.30, 0.30]) {
    const curvePts = [];
    for (let i = 0; i <= 36; i++) {
      const x = -spanHalf + (i / 36) * (spanHalf * 2);
      curvePts.push(new THREE.Vector3(x, mainCableY(x), sz));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.028, 8, false), cableMat);
    cable.castShadow = true;
    bridge.add(cable);

    // Tirantes verticais ligando o cabo principal a passarela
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

  // 4. Plaquinha central pintada "NUTTY NARROWS" pendurada SOB a passarela (nao bloqueia o esquilo 3D no topo!)
  const plaqueTex = createPlaqueTexture('NUTTY NARROWS', '1963', '#d6c8ab', '#060501');
  const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.65 });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.30, 0.06), plaqueMat);
  plaque.position.set(0, deckY - 0.24, 0.26);
  plaque.castShadow = true;
  bridge.add(plaque);

  // Suportes metalicos segurando a placa sob o deck
  for (const hx of [-0.46, 0.46]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), alumMat);
    br.position.set(hx, deckY - 0.08, 0.26);
    bridge.add(br);
  }

  const plaqueBack = plaque.clone();
  plaqueBack.position.z = -0.26;
  plaqueBack.rotation.y = Math.PI;
  bridge.add(plaqueBack);

  return bridge;
}

/**
 * Constroi um esquilo 3D estilizado e fofo (corpo marrom-alaranjado quente, barriga creme,
 * cauda fofa em S, orelhinhas, olhinhos escuros e uma noz na frente).
 */
function buildSquirrel3D() {
  const sq = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0xb9652b, roughness: 0.78 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf1dcc2, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x060501, roughness: 0.2 });
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.7 });

  // Corpo
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), furMat);
  body.scale.set(1.25, 0.92, 0.88);
  body.position.set(0, 0.22, 0);
  body.castShadow = true;
  sq.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bellyMat);
  belly.scale.set(1.0, 0.85, 0.85);
  belly.position.set(0.08, 0.19, 0);
  sq.add(belly);

  // Cabeca
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), furMat);
  head.position.set(0.26, 0.36, 0);
  head.castShadow = true;
  sq.add(head);

  // Orelhas
  for (const sz of [-0.085, 0.085]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.11, 8), furMat);
    ear.position.set(0.23, 0.51, sz);
    ear.rotation.z = 0.15;
    sq.add(ear);
    // Olhos brilhantes
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(0.36, 0.39, sz * 1.15);
    sq.add(eye);
  }
  // Focinho
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
  nose.position.set(0.41, 0.35, 0);
  sq.add(nose);

  // Noz na boca/patinhas
  const nut = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), nutMat);
  nut.scale.set(1.15, 0.9, 0.9);
  nut.position.set(0.39, 0.25, 0);
  sq.add(nut);

  // Cauda fofa em S (3 esferas encadeadas)
  const tailGrp = new THREE.Group();
  const t1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), furMat);
  t1.position.set(-0.24, 0.30, 0);
  const t2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), furMat);
  t2.position.set(-0.34, 0.48, 0);
  const t3 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), furMat);
  t3.position.set(-0.22, 0.62, 0);
  tailGrp.add(t1, t2, t3);
  tailGrp.traverse(o => { if (o.isMesh) o.castShadow = true; });
  sq.add(tailGrp);
  sq.userData.tail = tailGrp;

  // Patinhas
  for (const [px, pz] of [[-0.12, -0.10], [-0.12, 0.10], [0.16, -0.09], [0.16, 0.09]]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), furMat);
    paw.scale.set(1.3, 0.7, 0.8);
    paw.position.set(px, 0.05, pz);
    sq.add(paw);
  }
  return sq;
}

/** Carro vintage anos 60 vermelho (#b44245) trafegando na Olympia Way. */
function buildVintageCar3D() {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb44245, roughness: 0.32, metalness: 0.25 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xfcf9f5, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1c2544, roughness: 0.2, metalness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9dde6, roughness: 0.22, metalness: 0.8 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.85 });

  // Carroceria
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 3.85), bodyMat);
  lower.position.y = 0.68;
  lower.castShadow = true;
  lower.receiveShadow = true;
  car.add(lower);

  // Cabine branca estilo 1963
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 1.95), roofMat);
  cabin.position.set(0, 1.26, -0.15);
  cabin.castShadow = true;
  car.add(cabin);

  // Para-brisa e vidro lateral
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.40, 1.65), glassMat);
  wind.position.set(0, 1.23, -0.15);
  car.add(wind);

  // Para-choques cromados + farois
  for (const sz of [-1.96, 1.96]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.16, 0.14), chromeMat);
    bumper.position.set(0, 0.46, sz);
    car.add(bumper);
  }
  const headLightMat = new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffe066, emissiveIntensity: 0.6 });
  for (const sx of [-0.58, 0.58]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), headLightMat);
    hl.rotation.x = Math.PI * 0.5;
    hl.position.set(sx, 0.72, 1.94);
    car.add(hl);
  }

  // 4 rodas
  for (const [wx, wz] of [[-0.86, 1.18], [0.86, 1.18], [-0.86, -1.18], [0.86, -1.18]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16), tireMat);
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(wx, 0.36, wz);
    wheel.castShadow = true;
    car.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12), chromeMat);
    hub.rotation.z = Math.PI * 0.5;
    hub.position.set(wx, 0.36, wz);
    car.add(hub);
  }
  return car;
}

export function buildWorld(scene) {
  // Ceu azul degradê + nuvens brancas nitidas (Secao 4 e Secao 7) + neblina leve no horizonte
  const skyTex = createSkyDomeTexture();
  scene.background = skyTex;
  scene.fog = new THREE.Fog(0x7cc4ec, 28, 86);

  // Luz solar principal (sombra curta, macia e legivel no chao 3D) + HemisphereLight de ceu e chao (Secao 6)
  const sun = new THREE.DirectionalLight(0xfff4dc, 2.75);
  sun.position.set(14, 15, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 52;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.4;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0x88c8ff, 0x4b7844, 0.78);
  scene.add(hemi);

  // Texturas pintadas (ZERO area grande de cor lisa!)
  const grassTex = createGrassTexture();
  const hillTex = createHillTexture();
  const asphaltTex = createAsphaltTexture();
  const sidewalkTex = createSidewalkTexture();
  const woodTex = createWoodTexture();
  const hoseTex = createFireHoseDeckTexture();
  const alumTex = createAluminumTexture();
  const barkTex = createBarkTexture();
  const foliageTex = createFoliageTexture();

  // 1. CHAO DE GRAMA SATURADA (#53a567)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI * 0.5;
  grass.receiveShadow = true;
  scene.add(grass);

  // 2. AVENIDA OLYMPIA WAY (eixo Z, largura 7.6m)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 95),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88 })
  );
  road.rotation.x = -Math.PI * 0.5;
  road.position.set(0, 0.015, -8);
  road.receiveShadow = true;
  scene.add(road);

  // 3. CALCADAS COM MEIO-FIO (esquerda e direita)
  const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.86 });
  for (const sx of [-5.3, 5.3]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 95), swMat);
    sw.position.set(sx, 0.0, -8); // topo em y = +0.08
    sw.receiveShadow = true;
    sw.castShadow = true;
    scene.add(sw);
  }

  // 4. OBJETO HEROI 3D: NUTTY NARROWS BRIDGE em z = -2.0, sustentada entre 2 carvalhos grandes
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ map: foliageTex, roughness: 0.84 });

  const treeLeft = makeTree(barkMat, foliageMat, 5.2, 2.2, 11);
  treeLeft.position.set(-5.75, 0.08, -2.0);
  scene.add(treeLeft);

  const treeRight = makeTree(barkMat, foliageMat, 5.2, 2.2, 22);
  treeRight.position.set(5.75, 0.08, -2.0);
  scene.add(treeRight);

  const heroBridge = buildNuttyNarrowsBridge(alumTex, hoseTex, woodTex);
  heroBridge.position.set(0, 0, -2.0);
  scene.add(heroBridge);

  // 5. ESQUILO 3D HERÓI (na ponte em S1, S2, S11) + ESQUILO NA RUA (em S9)
  const squirrelBridge = buildSquirrel3D();
  squirrelBridge.scale.setScalar(1.32);
  squirrelBridge.position.set(-0.8, 3.31, -2.0);
  scene.add(squirrelBridge);

  const squirrelRoad = buildSquirrel3D();
  squirrelRoad.scale.setScalar(1.52);
  squirrelRoad.position.set(-1.9, 0.02, 1.0);
  squirrelRoad.visible = false;
  scene.add(squirrelRoad);

  // 6. CARRO VINTAGE 1963 VERMELHO (#b44245) na pista direita
  const car = buildVintageCar3D();
  car.position.set(1.65, 0.02, -16);
  scene.add(car);

  // 7. PLACA DE MADEIRA "LONGVIEW 1963" (tabua montada A FRENTE do poste, 100% legivel e sem cruzar rosto!)
  const signGrp = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.05, 0.15), postMat);
  post.position.set(0, 1.025, 0);
  post.castShadow = true;
  signGrp.add(post);

  const signBoardTex = createPlaqueTexture('LONGVIEW', '1963', '#d6c8ab', '#060501');
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.68, 0.10),
    new THREE.MeshStandardMaterial({ map: signBoardTex, roughness: 0.72 })
  );
  signBoard.position.set(0, 2.18, 0.12);
  signBoard.castShadow = true;
  signGrp.add(signBoard);
  signGrp.position.set(-7.15, 0, -0.85);
  signGrp.rotation.y = 0.55;
  scene.add(signGrp);

  // 8. CAMADA PERTO (banco de madeira pintado + arbustos para paralaxe)
  const benchGrp = new THREE.Group();
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.10, 0.55), postMat);
  benchSeat.position.y = 0.52;
  benchSeat.castShadow = true;
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.46, 0.09), postMat);
  benchBack.position.set(0, 0.82, -0.24);
  benchBack.castShadow = true;
  const legMat = new THREE.MeshStandardMaterial({ map: alumTex, roughness: 0.5, metalness: 0.5 });
  for (const lx of [-0.65, 0.65]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.52, 0.48), legMat);
    leg.position.set(lx, 0.26, 0);
    leg.castShadow = true;
    benchGrp.add(leg);
  }
  benchGrp.add(benchSeat, benchBack);
  benchGrp.position.set(-7.3, 0.0, 4.4);
  benchGrp.rotation.y = 1.35;
  scene.add(benchGrp);

  // Arbustos pintados perto e medio
  const bushCoords = [
    [-7.8, 2.2, 0.78], [-8.2, -4.5, 1.05], [7.8, 1.8, 0.85], [8.1, -5.2, 1.0],
    [-8.5, 6.2, 0.92], [8.5, 5.4, 0.90],
  ];
  for (let i = 0; i < bushCoords.length; i++) {
    const [bx, bz, br] = bushCoords[i];
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 2), foliageMat);
    bush.position.set(bx, br * 0.55, bz);
    bush.scale.set(1.25, 0.78, 1.1);
    bush.castShadow = true;
    bush.receiveShadow = true;
    scene.add(bush);
  }

  // Arvores extras de parque em camadas (meio e longe)
  const extraTrees = [
    [-10.5, -9.5, 4.8, 1.9, 31],
    [10.2, -10.5, 5.1, 2.0, 42],
    [-11.0, 7.5, 4.5, 1.8, 53],
    [9.8, 7.2, 4.7, 1.8, 64],
    [-14.5, -18.0, 5.6, 2.4, 75],
    [14.2, -19.5, 5.4, 2.3, 86],
    [0.0, -30.0, 5.8, 2.6, 97],
  ];
  for (const [tx, tz, th, tr, sd] of extraTrees) {
    const trObj = makeTree(barkMat, foliageMat, th, tr, sd);
    trObj.position.set(tx, 0, tz);
    scene.add(trObj);
  }

  // 9. CAMADA LONGE: Predios pintados do centro de Longview + Morros verdes (#61ab85)
  const bSpecs = [
    [-10.5, -20.5, 7.2, 7.8, 5.2, '#aa8a88', '#b44245', 201],
    [10.4, -21.0, 7.6, 8.6, 5.4, '#d6c8ab', '#628dc0', 202],
    [-18.8, -24.0, 6.8, 6.4, 5.0, '#c89b7b', '#2e214a', 203],
    [18.5, -24.5, 7.0, 6.8, 5.0, '#aa8a88', '#1c2544', 204],
    [-6.2, -32.0, 6.2, 6.0, 4.8, '#d6c8ab', '#b44245', 205],
    [6.5, -32.5, 6.4, 6.5, 4.8, '#9eb2c4', '#1c2544', 206],
  ];
  for (const [bx, bz, bw, bh, bd, wall, acc, sd] of bSpecs) {
    const bTex = createBuildingTexture(wall, acc, sd);
    const bMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.85 })
    );
    bMesh.position.set(bx, bh * 0.5, bz);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    scene.add(bMesh);
    // Telhado sutil
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.35, 0.35, bd + 0.35),
      new THREE.MeshStandardMaterial({ color: acc, roughness: 0.78 })
    );
    roof.position.set(bx, bh + 0.16, bz);
    scene.add(roof);
  }

  // Morros suaves ao fundo (#61ab85 da Secao 7)
  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 0.94 });
  const hills = [
    [-26, -46, 24, 9.5, 16],
    [4, -52, 30, 11.5, 18],
    [30, -47, 24, 9.0, 16],
    [-10, 38, 28, 9.0, 16],
    [22, 40, 26, 8.5, 16],
  ];
  for (const [hx, hz, rx, ry, rz] of hills) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillMat);
    h.scale.set(rx, ry, rz);
    h.position.set(hx, -2.0, hz);
    scene.add(h);
  }

  return { sun, heroBridge, squirrelBridge, squirrelRoad, car, signGrp };
}

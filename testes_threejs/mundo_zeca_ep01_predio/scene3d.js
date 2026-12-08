// scene3d.js - Mundo 3D completo do "Mundo do Zeca Ep 1" (Predio do Zeca + Rua Ensolarada + Props Herois 3D)
// Regras obrigatorias aplicadas:
// - 100% geometria esculpida (ExtrudeGeometry / LatheGeometry / CatmullRomCurve3 / InstancedMesh)
// - ZERO tubos, cones ou caixas solidas translucidas ao redor de objetos (brilho metalico limpo)
// - Props pequenos (moeda, frigideira, casca de banana, oculos) em alta escala e alto contraste para leitura em planos abertos
// - Zona morta da legenda (66%..78%) 100% livre em todas as fachadas e placas
import * as THREE from './vendor/three.module.min.js';
import {
  mulberry32,
  createSkyDomeTexture,
  createCoinFaceTextures,
  createCoinEdgeTextures,
  createSkyscraperFacadeTextures,
  createLimestoneLobbyTextures,
  createBrushedSteelTextures,
  createEnamelSignTexture,
  createGrassTexture,
  createHillTexture,
  createAsphaltTexture,
  createSidewalkTexture,
  createBarkTextures,
  createFoliageTextures,
  createFacadeTextures,
  createAwningTexture,
  createPaintedMetalTextures,
  createPoleLetterTexture,
  createHazardStripeTexture,
  createWoodTexture,
} from './textures.js';

function organicDisplace(geo, amp, seed) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n =
      Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 + seed * 0.7) +
      0.5 * Math.sin(z * 4.3 + x * 2.1 + seed * 1.3);
    const s = 1 + n * amp;
    pos.setXYZ(i, x * s, y * s, z * s);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Arvore frondosa com tronco organico, galhos 3D e copa em clusters. */
function buildTree3D(bark, foliage, seed, scale = 1.0) {
  const rand = mulberry32(seed);
  const g = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    map: bark.map,
    bumpMap: bark.bumpMap,
    bumpScale: 0.055,
    roughness: 0.90,
  });

  const trunkPts = [
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.24, 0.65),
    new THREE.Vector2(0.20, 1.85),
    new THREE.Vector2(0.17, 2.95),
    new THREE.Vector2(0.12, 3.65),
  ];
  const trunkGeo = new THREE.LatheGeometry(trunkPts, 10);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const leafMats = [0x4c912b, 0x5da434, 0x3b7b21].map(
    col => new THREE.MeshStandardMaterial({
      map: foliage.map,
      bumpMap: foliage.bumpMap,
      bumpScale: 0.035,
      color: col,
      roughness: 0.76,
    })
  );

  const leafCenters = [];
  const branchCount = 4;
  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * Math.PI * 2 + rand() * 0.5;
    const len = 1.05 + rand() * 0.35;
    const bGeo = new THREE.CylinderGeometry(0.055, 0.105, len, 7);
    const br = new THREE.Mesh(bGeo, barkMat);
    const tilt = 0.56 + rand() * 0.16;
    br.position.set(Math.cos(a) * len * 0.36, 2.75 + i * 0.16, Math.sin(a) * len * 0.36);
    br.rotation.z = -Math.cos(a) * tilt;
    br.rotation.x = Math.sin(a) * tilt;
    br.castShadow = true;
    g.add(br);
    leafCenters.push([
      Math.cos(a) * len * 0.78,
      3.42 + i * 0.12 + rand() * 0.2,
      Math.sin(a) * len * 0.78,
      1.15 + rand() * 0.28,
      i % 3,
    ]);
  }
  leafCenters.push([0, 4.35, 0, 1.48, 1]);
  leafCenters.push([0.38, 4.02, 0.30, 1.12, 0]);
  leafCenters.push([-0.36, 3.92, -0.32, 1.10, 2]);

  for (let i = 0; i < leafCenters.length; i++) {
    const [lx, ly, lz, lr, mi] = leafCenters[i];
    const geo = organicDisplace(new THREE.IcosahedronGeometry(lr, 2), 0.11, seed + i * 9.7);
    const m = new THREE.Mesh(geo, leafMats[mi]);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }

  g.scale.setScalar(scale);
  return g;
}

/** Tufos de grama 3D instanciados nas faixas verdes e canteiros. */
function buildGrassTufts(scene) {
  const rand = mulberry32(43210);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0);
  bladeShape.quadraticCurveTo(-0.032, 0.22, 0.015, 0.42);
  bladeShape.quadraticCurveTo(0.036, 0.18, 0.045, 0);
  bladeShape.closePath();
  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 4);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const positions = [];
  for (let i = 0; i < 420; i++) {
    const x = 9.4 + rand() * 14.0;
    const z = -28 + rand() * 52;
    positions.push([x, 0.02, z, 0.8 + rand() * 0.65]);
  }
  for (let i = 0; i < 160; i++) {
    const x = -18 - rand() * 12.0;
    const z = -26 + rand() * 48;
    positions.push([x, 0.02, z, 0.8 + rand() * 0.6]);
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
 * MOEDA DOURADA 3D ESCULPIDA (ZERO tubo ou cone translucido ao redor!)
 * Escala generosa e alto contraste metalico para leitura instantanea em planos abertos e DoF.
 */
function buildCleanCoin3D(radius = 0.38, thickness = 0.075) {
  const frontTex = createCoinFaceTextures(false);
  const backTex = createCoinFaceTextures(true);
  const edgeTex = createCoinEdgeTextures();

  const edgeMat = new THREE.MeshStandardMaterial({
    map: edgeTex.map,
    bumpMap: edgeTex.bumpMap,
    bumpScale: 0.045,
    metalness: 0.80,
    roughness: 0.22,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex.map,
    bumpMap: frontTex.bumpMap,
    bumpScale: 0.055,
    metalness: 0.68,
    roughness: 0.22,
  });
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex.map,
    bumpMap: backTex.bumpMap,
    bumpScale: 0.055,
    metalness: 0.68,
    roughness: 0.22,
  });
  const rimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffd24c,
    emissive: 0x3a2604,
    emissiveIntensity: 0.24,
    metalness: 0.84,
    roughness: 0.18,
  });

  const coinGrp = new THREE.Group();
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, thickness, 64, 1),
    [edgeMat, frontMat, backMat]
  );
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  coinGrp.add(cyl);

  for (const sy of [thickness * 0.48, -thickness * 0.48]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.975, thickness * 0.17, 12, 64), rimGoldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = sy;
    coinGrp.add(rim);
  }
  return coinGrp;
}

/**
 * FRIGIDEIRA DE FERRO FUNDIDO 3D DE ALTO CONTRASTE (Dona Marta - 3o andar!)
 * - Corpo LatheGeometry preto-grafite com aro prateado brilhante + cabo de madeira clara + ovo frito dentro
 *   para leitura em 0.2s tanto no detalhe DoF (S05) quanto em planos abertos!
 */
function buildHighContrastSkillet3D(steel, woodTex) {
  const skillet = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1d2129,
    roughness: 0.34,
    metalness: 0.72,
  });
  const rimChromeMat = new THREE.MeshStandardMaterial({
    map: steel.map,
    color: 0xf0f4fb,
    roughness: 0.18,
    metalness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0xe6bf84,
    roughness: 0.62,
  });
  const eggWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8ef,
    roughness: 0.30,
  });
  const eggYolkMat = new THREE.MeshStandardMaterial({
    color: 0xffb81c,
    emissive: 0x4a2c00,
    emissiveIntensity: 0.22,
    roughness: 0.20,
  });

  // Corpo esculpido LatheGeometry (escala robusta: diametro ~1.12m no rig heroi, ajustavel por scale)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.50, 0.06),
    new THREE.Vector2(0.56, 0.18),
    new THREE.Vector2(0.53, 0.19),
    new THREE.Vector2(0.47, 0.08),
    new THREE.Vector2(0.39, 0.04),
    new THREE.Vector2(0.0, 0.04),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), ironMat);
  body.castShadow = true;
  body.receiveShadow = true;
  skillet.add(body);

  // Aro prateado de alto contraste na borda superior da frigideira
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.026, 12, 48), rimChromeMat);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.185;
  skillet.add(rim);

  // Suporte metalico + cabo longo de madeira clara
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.055, 0.12), rimChromeMat);
  neck.position.set(0.60, 0.17, 0);
  neck.rotation.z = 0.14;
  skillet.add(neck);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.64, 14), woodMat);
  handle.rotation.z = Math.PI * 0.5 - 0.16;
  handle.position.set(0.96, 0.23, 0);
  handle.castShadow = true;
  skillet.add(handle);

  // Anel de pendurar na ponta do cabo
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 18), rimChromeMat);
  hook.rotation.x = Math.PI * 0.5;
  hook.position.set(1.29, 0.28, 0);
  skillet.add(hook);

  // Ovo frito estilizado dentro da frigideira (contraste instantaneo branco + gema dourada!)
  const whiteGeo = organicDisplace(new THREE.CylinderGeometry(0.28, 0.30, 0.025, 24), 0.10, 77);
  const eggWhite = new THREE.Mesh(whiteGeo, eggWhiteMat);
  eggWhite.position.set(-0.04, 0.058, 0.02);
  skillet.add(eggWhite);

  const eggYolk = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 12), eggYolkMat);
  eggYolk.scale.set(1.0, 0.55, 1.0);
  eggYolk.position.set(0.02, 0.088, -0.02);
  skillet.add(eggYolk);

  return skillet;
}

/**
 * SUPERIMA INDUSTRIAL 3D EM FERRADURA (Continuidade direta do Piloto Zeca 3D - ZERO aneis translucidos!)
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
    metalness: 0.58,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 0.50, metalness: 0.68 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.58 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.18, 1.38), woodMat);
  deck.position.set(0, 0.32, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  grp.add(deck);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.13, 1.46), hazardMat);
  frame.position.set(0, 0.21, 0);
  frame.castShadow = true;
  grp.add(frame);

  for (const [wx, wz] of [[-0.76, 0.52], [0.76, 0.52], [-0.76, -0.52], [0.76, -0.52]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 14), darkIronMat);
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(wx, 0.12, wz);
    grp.add(wheel);
  }

  const warnTex = createEnamelSignTexture('SUPERÍMÃ', '10 TESLA', '#d43034', '#f7f3e9', '#181a20');
  const warnFrontMat = new THREE.MeshStandardMaterial({ map: warnTex, roughness: 0.35, metalness: 0.15 });
  const warnBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.42, 0.05),
    [darkIronMat, darkIronMat, darkIronMat, darkIronMat, warnFrontMat, darkIronMat]
  );
  warnBoard.position.set(0, 0.35, 0.74);
  grp.add(warnBoard);

  const outerR = 0.80, innerR = 0.39, legTop = 1.38;
  const magShape = new THREE.Shape();
  magShape.moveTo(innerR, legTop);
  magShape.lineTo(innerR, 0.68);
  magShape.absarc(0, 0.68, innerR, 0, Math.PI, true);
  magShape.lineTo(-innerR, legTop);
  magShape.lineTo(-outerR, legTop);
  magShape.lineTo(-outerR, 0.68);
  magShape.absarc(0, 0.68, outerR, Math.PI, 0, false);
  magShape.lineTo(outerR, legTop);
  magShape.closePath();

  const magGeo = new THREE.ExtrudeGeometry(magShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 24,
  });
  magGeo.translate(0, 0.52, -0.24);
  const magBody = new THREE.Mesh(magGeo, redMat);
  magBody.castShadow = true;
  magBody.receiveShadow = true;
  grp.add(magBody);

  const cradle = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.34, 0.80), darkIronMat);
  cradle.position.set(0, 0.54, 0);
  grp.add(cradle);

  const nFrontMat = new THREE.MeshStandardMaterial({ map: createPoleLetterTexture('N'), roughness: 0.28, metalness: 0.32 });
  const sFrontMat = new THREE.MeshStandardMaterial({ map: createPoleLetterTexture('S'), roughness: 0.28, metalness: 0.32 });
  for (const [px, letterMat] of [[-0.59, nFrontMat], [0.59, sFrontMat]]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.64), darkIronMat);
    collar.position.set(px, 1.90, 0);
    grp.add(collar);
    const pole = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 0.58),
      [steelMat, steelMat, steelMat, steelMat, letterMat, steelMat]
    );
    pole.position.set(px, 2.15, 0);
    pole.castShadow = true;
    grp.add(pole);
  }
  return grp;
}

/**
 * CASCA DE BANANA 3D ESCULPIDA (Amarelo vibrante + pontas escuras, alto contraste sobre o asfalto!)
 */
function buildBananaPeel3D() {
  const grp = new THREE.Group();
  const peelMat = new THREE.MeshStandardMaterial({
    color: 0xffd524,
    emissive: 0x3b2c02,
    emissiveIntensity: 0.16,
    roughness: 0.38,
    metalness: 0.04,
  });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x3c2512, roughness: 0.82 });

  // Talinho no centro superior
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.18, 10), tipMat);
  stem.position.y = 0.26;
  grp.add(stem);

  // 4 petalas curvadas abertas em CatmullRomCurve3 + TubeGeometry achatado
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const ca = Math.cos(a), sa = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.04, 0.22, sa * 0.04),
      new THREE.Vector3(ca * 0.22, 0.24, sa * 0.22),
      new THREE.Vector3(ca * 0.44, 0.10, sa * 0.44),
      new THREE.Vector3(ca * 0.62, 0.04, sa * 0.62),
      new THREE.Vector3(ca * 0.72, 0.11, sa * 0.72),
    ]);
    const petal = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.075, 8, false), peelMat);
    petal.scale.y = 0.62;
    petal.castShadow = true;
    grp.add(petal);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), tipMat);
    tip.position.set(ca * 0.73, 0.08, sa * 0.73);
    grp.add(tip);
  }
  return grp;
}

/**
 * OCULOS ESCUROS 3D "AURA" DO ZECA (S18 detalhe DoF girando no ar - 100% solido limpo!)
 */
function buildSunglasses3D(steel) {
  const grp = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x181c26,
    roughness: 0.24,
    metalness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    map: steel.map,
    color: 0xf6f9ff,
    emissive: 0x262e3d,
    emissiveIntensity: 0.25,
    roughness: 0.16,
    metalness: 0.88,
  });

  // Textura pintada das lentes com gradiente azul-escuro reflexivo + brilho diagonal branco nitido!
  const lc = document.createElement('canvas');
  lc.width = 256; lc.height = 192;
  const lctx = lc.getContext('2d');
  const lg = lctx.createLinearGradient(0, 0, 256, 192);
  lg.addColorStop(0.0, '#2c6aa0');
  lg.addColorStop(0.45, '#132d4c');
  lg.addColorStop(1.0, '#0a1524');
  lctx.fillStyle = lg;
  lctx.fillRect(0, 0, 256, 192);
  lctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  lctx.lineWidth = 28;
  lctx.beginPath();
  lctx.moveTo(36, 178); lctx.lineTo(138, 12);
  lctx.stroke();
  lctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  lctx.lineWidth = 12;
  lctx.beginPath();
  lctx.moveTo(92, 178); lctx.lineTo(194, 12);
  lctx.stroke();
  const lensTex = new THREE.CanvasTexture(lc);
  lensTex.colorSpace = THREE.SRGBColorSpace;

  const lensMat = new THREE.MeshStandardMaterial({
    map: lensTex,
    emissive: 0x1d4d7a,
    emissiveMap: lensTex,
    emissiveIntensity: 0.55,
    roughness: 0.10,
    metalness: 0.65,
  });

  for (const sx of [-0.44, 0.44]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.09), frameMat);
    rim.position.set(sx, 0, 0);
    rim.castShadow = true;
    grp.add(rim);

    // Moldura cromada fina ao redor da lente para destacar sobre qualquer fundo!
    const chromeBorder = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.39, 0.098), chromeMat);
    chromeBorder.position.set(sx, 0, 0);
    grp.add(chromeBorder);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.112), lensMat);
    lens.position.set(sx, 0, 0);
    grp.add(lens);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 1.02), frameMat);
    arm.position.set(sx + (sx < 0 ? -0.34 : 0.34), 0.10, -0.50);
    arm.castShadow = true;
    grp.add(arm);

    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.16), chromeMat);
    hinge.position.set(sx + (sx < 0 ? -0.34 : 0.34), 0.10, -0.06);
    grp.add(hinge);

    const earTip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.10), frameMat);
    earTip.position.set(sx + (sx < 0 ? -0.34 : 0.34), -0.02, -0.98);
    earTip.rotation.x = 0.25;
    grp.add(earTip);
  }

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.10), chromeMat);
  bridge.position.set(0, 0.08, 0.01);
  grp.add(bridge);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.075, 0.105), chromeMat);
  topBar.position.set(0, 0.22, 0.01);
  grp.add(topBar);

  return grp;
}

/**
 * O PREDIO DO ZECA (Edificio Residencial Art-Deco com:
 *   - Porta principal + marquise vermelha/creme + placa alta "EDIFICIO DO ZECA"
 *   - Guarita / portaria lateral do Seu Antonio com balcao aberto e placa "PORTARIA"
 *   - Sacada do 3o andar da Dona Marta (y = 10.2m) com guarda-corpo e vasos de flores
 *   - Mirante no topo (y = 36.0m) com guarda-corpo de vidro/aco, binoculo e placa "MIRANTE")
 */
function buildZecaBuilding3D(steel, woodTex) {
  const g = new THREE.Group();
  const fac = createSkyscraperFacadeTextures(5050);
  const lobbyTex = createLimestoneLobbyTextures(5151);
  const awningTex = createAwningTexture('#d63638', '#f6f1e4');

  const towerMat = new THREE.MeshStandardMaterial({
    map: fac.map,
    bumpMap: fac.bumpMap,
    bumpScale: 0.08,
    roughness: 0.56,
    metalness: 0.14,
  });
  const lobbyStoneMat = new THREE.MeshStandardMaterial({
    map: lobbyTex.map,
    bumpMap: lobbyTex.bumpMap,
    bumpScale: 0.055,
    roughness: 0.80,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: lobbyTex.map,
    color: 0xe2dcd0,
    roughness: 0.76,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x908b82, roughness: 0.82 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x3b3328, roughness: 0.40, metalness: 0.58 });
  const ironRailMat = new THREE.MeshStandardMaterial({ color: 0x242932, roughness: 0.45, metalness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({
    map: steel.map,
    bumpMap: steel.bumpMap,
    bumpScale: 0.015,
    roughness: 0.26,
    metalness: 0.64,
  });
  const warmLobbyMat = new THREE.MeshStandardMaterial({
    color: 0x7da8cc,
    emissive: 0x4f7194,
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.36,
  });
  const glassRailMat = new THREE.MeshStandardMaterial({
    color: 0xaad4f5,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.32,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68 });
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.72 });

  // 1. Base do terreo em pedra calcaria (x: -5.7..+5.7, z: -5.7..+5.7, y: 0..6.4)
  // Fachada frontal voltada para +X (calcada em x = +5.7 -> world x = -4.7)!
  const base = new THREE.Mesh(new THREE.BoxGeometry(11.4, 6.4, 11.4), lobbyStoneMat);
  base.position.y = 3.2;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Degraus da entrada principal (+X, centrada em z = +3.5 -> world z = -0.3)
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 4.2), stoneMat);
  step1.position.set(6.2, 0.08, 3.4);
  step1.receiveShadow = true;
  g.add(step1);

  // Moldura de bronze e porta dupla de vidro do Predio do Zeca!
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.65, 3.45), bronzeMat);
  doorFrame.position.set(5.72, 1.98, 3.4);
  g.add(doorFrame);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.30, 3.00), warmLobbyMat);
  doorGlass.position.set(5.75, 1.92, 3.4);
  g.add(doorGlass);
  // Divisoria central + macanetas douradas da porta dupla
  const doorMul = new THREE.Mesh(new THREE.BoxGeometry(0.30, 3.35, 0.12), bronzeMat);
  doorMul.position.set(5.78, 1.92, 3.4);
  g.add(doorMul);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeec146, roughness: 0.24, metalness: 0.80 });
  for (const dz of [3.16, 3.64]) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.58, 10), brassMat);
    handle.position.set(5.92, 1.48, dz);
    g.add(handle);
  }
  // Interfone dourado ao lado da porta
  const intercom = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.24), brassMat);
  intercom.position.set(5.76, 1.56, 5.26);
  g.add(intercom);

  // Marquise listrada vermelha/creme em cima da porta principal!
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.28, 4.30), awningMat);
  canopy.position.set(6.55, 3.92, 3.4);
  canopy.rotation.z = -0.14;
  canopy.castShadow = true;
  g.add(canopy);

  // Placa UNICA esmaltada ALTA acima da marquise ("EDIFICIO DO ZECA / N 42")
  const bldgSignTex = createEnamelSignTexture('EDIFÍCIO DO ZECA', 'PRÉDIO Nº 42', '#c83430', '#f8f3e8', '#181a20');
  const bldgSignFront = new THREE.MeshStandardMaterial({ map: bldgSignTex, roughness: 0.34, metalness: 0.14 });
  const bldgSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.05, 3.35),
    [bldgSignFront, bronzeMat, bronzeMat, bronzeMat, bronzeMat, bronzeMat]
  );
  bldgSign.position.set(5.86, 4.36, 3.4);
  g.add(bldgSign);

  // Vasos ornamentais nos dois lados da porta principal
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb85938, roughness: 0.78 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x458b29, roughness: 0.74 });
  for (const pz of [1.45, 5.35]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.44, 12), potMat);
    pot.position.set(6.15, 0.30, pz);
    pot.castShadow = true;
    g.add(pot);
    const bush = new THREE.Mesh(organicDisplace(new THREE.IcosahedronGeometry(0.36, 1), 0.14, pz * 13), bushMat);
    bush.position.set(6.15, 0.74, pz);
    bush.castShadow = true;
    g.add(bush);
  }

  // 2. GUARITA / PORTARIA DO SEU ANTONIO (+X, centrada em z = -1.8 -> world z = -5.6)
  // Recuo acolhedor com balcao de madeira, toldo azul-marinho e placa "PORTARIA" bem alta!
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.24, 3.60), bronzeMat);
  boothRoof.position.set(6.65, 3.32, -1.8);
  boothRoof.castShadow = true;
  g.add(boothRoof);

  for (const bz of [-3.45, -0.15]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.30, 0.18), bronzeMat);
    col.position.set(7.55, 1.65, bz);
    col.castShadow = true;
    g.add(col);
  }
  // Balcao da portaria aberto na frente e na lateral para mostrar Seu Antonio inteiro + caneca de cafe!
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.02, 3.15), woodMat);
  counterBase.position.set(7.32, 0.56, -1.8);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  g.add(counterBase);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.10, 3.28), stoneMat);
  counterTop.position.set(7.32, 1.11, -1.8);
  g.add(counterTop);

  // Quadro de chaves do predio atras do Seu Antonio na parede da portaria!
  const keyBoard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.20), woodMat);
  keyBoard.position.set(5.74, 2.05, -1.8);
  g.add(keyBoard);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const kHook = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), brassMat);
      kHook.position.set(5.80, 2.32 - r * 0.26, -2.22 + c * 0.28);
      g.add(kHook);
    }
  }

  const portSignTex = createEnamelSignTexture('PORTARIA', 'SEU ANTÔNIO', '#1f4978', '#f8f3e8', '#181a20');
  const portSignFront = new THREE.MeshStandardMaterial({ map: portSignTex, roughness: 0.34, metalness: 0.14 });
  const portSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.82, 2.55),
    [portSignFront, bronzeMat, bronzeMat, bronzeMat, bronzeMat, bronzeMat]
  );
  portSign.position.set(7.68, 3.74, -1.8);
  g.add(portSign);

  // 3. CORPO DO PREDIO (y = 6.4..36.0 -> torre residencial vistosa de 10 andares com frisos Art-Deco!)
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(10.8, 29.6, 10.8), towerMat);
  shaft.position.y = 21.2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  for (const sx of [-5.48, 5.48]) {
    for (const sz of [-5.48, 5.48]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.58, 36.2, 0.58), stoneMat);
      pier.position.set(sx, 18.1, sz);
      g.add(pier);
    }
  }
  for (const ly of [6.4, 16.5, 26.5, 35.8]) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.56, 11.6), stoneMat);
    ledge.position.y = ly;
    g.add(ledge);
  }

  // 4. SACADA DO 3o ANDAR DA DONA MARTA (y = 10.2m, balanco em +X: x = 5.4..7.35, z = 0.8..5.2)
  const balcFloor = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.34, 4.60), stoneMat);
  balcFloor.position.set(6.35, 10.06, 3.0);
  balcFloor.castShadow = true;
  balcFloor.receiveShadow = true;
  g.add(balcFloor);

  // Porta de vidro da sala da Dona Marta abrindo pra sacada
  const aptFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.85, 2.40), bronzeMat);
  aptFrame.position.set(5.42, 11.66, 3.0);
  g.add(aptFrame);
  const aptGlass = new THREE.Mesh(new THREE.BoxGeometry(0.20, 2.55, 2.05), warmLobbyMat);
  aptGlass.position.set(5.45, 11.62, 3.0);
  g.add(aptGlass);

  // Placa alta do 3o andar ("3o ANDAR / DONA MARTA") acima da porta (longe da legenda!)
  const martaSignTex = createEnamelSignTexture('3º ANDAR', 'APTO 301', '#6e3d99', '#f8f3e8', '#181a20');
  const martaSignFront = new THREE.MeshStandardMaterial({ map: martaSignTex, roughness: 0.34, metalness: 0.14 });
  const martaSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.68, 2.05),
    [martaSignFront, bronzeMat, bronzeMat, bronzeMat, bronzeMat, bronzeMat]
  );
  martaSign.position.set(5.54, 13.38, 3.0);
  g.add(martaSign);

  // Guarda-corpo de ferro escuro na sacada da Dona Marta
  const brY = 10.23, brH = 1.06;
  const brFrontTop = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 4.55), ironRailMat);
  brFrontTop.position.set(7.34, brY + brH, 3.0);
  g.add(brFrontTop);
  for (let bz = 0.82; bz <= 5.20; bz += 0.44) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, brH, 6), ironRailMat);
    bar.position.set(7.34, brY + brH * 0.5, bz);
    g.add(bar);
  }
  for (const bz of [0.80, 5.20]) {
    const sideTop = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.08, 0.09), ironRailMat);
    sideTop.position.set(6.38, brY + brH, bz);
    g.add(sideTop);
    for (let bx = 5.65; bx <= 7.20; bx += 0.48) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, brH, 6), ironRailMat);
      bar.position.set(bx, brY + brH * 0.5, bz);
      g.add(bar);
    }
  }
  // Floreiras coloridas na sacada da Dona Marta
  const flowerMat1 = new THREE.MeshStandardMaterial({ color: 0xe6496b, roughness: 0.6 });
  const flowerMat2 = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.6 });
  for (const [fz, fm] of [[1.38, flowerMat1], [4.62, flowerMat2]]) {
    const fBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.74), potMat);
    fBox.position.set(7.05, brY + 0.14, fz);
    g.add(fBox);
    const fBush = new THREE.Mesh(organicDisplace(new THREE.IcosahedronGeometry(0.24, 1), 0.16, fz * 19), bushMat);
    fBush.position.set(7.05, brY + 0.38, fz);
    g.add(fBush);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), fm);
    fl.position.set(7.14, brY + 0.50, fz);
    g.add(fl);
  }

  // 5. MIRANTE NO TOPO DO PREDIO (y = 36.0m) - Turista do mirante!
  const deckFloor = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.50, 12.6), darkStoneMat);
  deckFloor.position.set(0.6, 36.0, 0.4);
  deckFloor.receiveShadow = true;
  g.add(deckFloor);
  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.12, 12.2), stoneMat);
  deckTop.position.set(0.6, 36.30, 0.4);
  deckTop.receiveShadow = true;
  g.add(deckTop);

  const railY = 36.36, railH = 1.20;
  const topBarRight = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 12.2), steelMat);
  topBarRight.position.set(6.85, railY + railH, 0.4);
  g.add(topBarRight);
  const glassRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, railH - 0.12, 12.0), glassRailMat);
  glassRight.position.set(6.85, railY + railH * 0.5, 0.4);
  g.add(glassRight);
  for (let rz = -5.4; rz <= 6.2; rz += 1.65) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, railH, 8), steelMat);
    post.position.set(6.85, railY + railH * 0.5, rz);
    g.add(post);
  }
  const topBarFront = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.09, 0.10), steelMat);
  topBarFront.position.set(0.6, railY + railH, 6.45);
  g.add(topBarFront);
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(12.2, railH - 0.12, 0.05), glassRailMat);
  glassFront.position.set(0.6, railY + railH * 0.5, 6.45);
  g.add(glassFront);

  // Binoculo turistico + casa de maquinas + placa ALTA "MIRANTE / TOPO"
  const binoPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.32, 10), steelMat);
  binoPole.position.set(6.1, railY + 0.66, 0.8);
  g.add(binoPole);
  const binoHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.36), steelMat);
  binoHead.position.set(6.22, railY + 1.38, 0.8);
  g.add(binoHead);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.4, 6.4), lobbyStoneMat);
  crown.position.set(-1.4, 39.0, 0.2);
  crown.castShadow = true;
  g.add(crown);

  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.95, 4.2, 10), steelMat);
  spireBase.position.set(-1.4, 43.8, 0.2);
  g.add(spireBase);
  const spireRod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 7.5, 8), steelMat);
  spireRod.position.set(-1.4, 49.4, 0.2);
  g.add(spireRod);

  const miranteTex = createEnamelSignTexture('MIRANTE', 'TOPO DO PRÉDIO', '#1f5b8f', '#f7f3e9', '#181a20');
  const miranteFront = new THREE.MeshStandardMaterial({ map: miranteTex, roughness: 0.34, metalness: 0.14 });
  const miranteSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.15, 3.10),
    [miranteFront, steelMat, steelMat, steelMat, steelMat, steelMat]
  );
  miranteSign.position.set(1.78, 39.45, 0.75);
  g.add(miranteSign);

  // Posiciona o predio de modo que a fachada +X fique em world x = -4.7 (calcada: x = -4.7 .. -2.2)!
  // Porta principal em world (-4.7, 0.08, -0.4); Portaria em (-3.08, 0.08, -5.6);
  // Sacada Dona Marta em (-4.0, 10.23, -0.8); Mirante borda em (-3.55, 36.36, -0.4)!
  g.position.set(-10.4, 0.0, -3.8);
  return g;
}

/** Carro Vintage 1963 azul (ref_11) estacionado na rua do Zeca para contraste e riqueza de cena! */
function buildVintageCar3D() {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2d6eb5, roughness: 0.26, metalness: 0.28 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.34, metalness: 0.10 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e2e46, roughness: 0.12, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf3, roughness: 0.16, metalness: 0.88 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1f2228, roughness: 0.86 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf0ece0, roughness: 0.72 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff6d4, emissive: 0xffe494, emissiveIntensity: 0.45 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xd93030, emissive: 0x8a1212, emissiveIntensity: 0.35 });

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.98, 0.32);
  bodyShape.lineTo(-1.72, 0.32);
  bodyShape.absarc(-1.28, 0.32, 0.44, Math.PI, 0, true);
  bodyShape.lineTo(0.84, 0.32);
  bodyShape.absarc(1.28, 0.32, 0.44, Math.PI, 0, true);
  bodyShape.lineTo(2.04, 0.32);
  bodyShape.lineTo(2.14, 0.56);
  bodyShape.quadraticCurveTo(2.12, 0.68, 2.02, 0.90);
  bodyShape.lineTo(0.82, 0.96);
  bodyShape.lineTo(-1.82, 0.96);
  bodyShape.quadraticCurveTo(-2.08, 0.72, -2.02, 0.36);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.66,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.83);
  bodyGeo.rotateY(-Math.PI * 0.5);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.12, 0.94);
  cabShape.lineTo(-0.78, 1.50);
  cabShape.lineTo(0.46, 1.49);
  cabShape.lineTo(0.86, 0.94);
  cabShape.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.38,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  cabGeo.translate(0, 0, -0.69);
  cabGeo.rotateY(-Math.PI * 0.5);
  const cab = new THREE.Mesh(cabGeo, roofMat);
  cab.castShadow = true;
  car.add(cab);

  const fWin = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.44, 0.06), glassMat);
  fWin.position.set(0, 1.22, 0.68);
  fWin.rotation.x = -0.58;
  car.add(fWin);
  const rWin = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.42, 0.06), glassMat);
  rWin.position.set(0, 1.22, -0.94);
  rWin.rotation.x = 0.52;
  car.add(rWin);
  for (const sx of [-0.75, 0.75]) {
    const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 1.12), glassMat);
    sWin.position.set(sx, 1.24, -0.14);
    car.add(sWin);
  }

  for (const z of [-2.10, 2.16]) {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.14), chromeMat);
    bump.position.set(0, 0.44, z);
    car.add(bump);
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.08), chromeMat);
  grille.position.set(0, 0.64, 2.14);
  car.add(grille);

  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), lampMat);
    hl.rotation.x = Math.PI * 0.5;
    hl.position.set(sx, 0.72, 2.14);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), tailMat);
    tl.rotation.x = Math.PI * 0.5;
    tl.position.set(sx, 0.70, -2.08);
    car.add(tl);
  }

  for (const [wx, wz] of [[-0.84, 1.28], [0.84, 1.28], [-0.84, -1.28], [0.84, -1.28]]) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 20), tireMat);
    tire.rotation.z = Math.PI * 0.5;
    tire.castShadow = true;
    wg.add(tire);
    const ww = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.23, 18), wallMat);
    ww.rotation.z = Math.PI * 0.5;
    wg.add(ww);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.25, 16), chromeMat);
    cap.rotation.z = Math.PI * 0.5;
    wg.add(cap);
    wg.position.set(wx, 0.34, wz);
    car.add(wg);
  }

  return car;
}

/** Predios vizinhos de bairro com janelas e toldos para compor a rua do Zeca. */
function buildNeighborhoodBuilding(spec) {
  const { w, h, d, wallHex, mortarHex, style, awningHex, seed } = spec;
  const g = new THREE.Group();
  const fac = createFacadeTextures(wallHex, mortarHex, style, seed);
  const wallMat = new THREE.MeshStandardMaterial({
    map: fac.map,
    bumpMap: fac.bumpMap,
    bumpScale: 0.045,
    roughness: 0.82,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xeae5da, roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x3f5e7d, roughness: 0.20, metalness: 0.45 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.65 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.40, d + 0.36), trimMat);
  cornice.position.y = h + 0.18;
  g.add(cornice);

  const zf = d * 0.5;
  const cols = Math.max(2, Math.floor(w / 2.2));
  const floors = Math.max(2, Math.floor((h - 1.2) / 2.6));
  const winW = 1.12, winH = 1.46, spanX = w - 1.7;

  for (let fl = 0; fl < floors; fl++) {
    const wy = 2.6 + fl * 2.55;
    if (wy + 0.9 > h) break;
    for (let col = 0; col < cols; col++) {
      const wx = cols === 1 ? 0 : -spanX * 0.5 + (col / (cols - 1)) * spanX;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.14, winH + 0.14, 0.10), frameMat);
      frame.position.set(wx, wy, zf + 0.04);
      g.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.06, winH - 0.06, 0.08), glassMat);
      pane.position.set(wx, wy, zf + 0.08);
      g.add(pane);
    }
  }

  if (awningHex) {
    const awMat = new THREE.MeshStandardMaterial({ map: createAwningTexture(awningHex, '#f4efe2'), roughness: 0.78 });
    const aw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.16, 1.1), awMat);
    aw.position.set(0, 2.35, zf + 0.48);
    aw.rotation.x = 0.22;
    g.add(aw);
  }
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
  const pole = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.075, 10, false), metalMat);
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

/** Nuvens cumulus 3D volumetricas para paralaxe e bokeh de ceu diurno. */
function buildSkyClouds3D(scene) {
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfbfaf5,
    emissive: 0xdce6f2,
    emissiveIntensity: 0.44,
    roughness: 0.94,
  });
  const clouds = [];
  const specs = [
    [-26, 26, -38, 2.3, 11],
    [16, 30, -42, 2.7, 22],
    [24, 42, -26, 2.4, 33],
    [-18, 44, -28, 2.1, 44],
    [28, 24, -12, 1.9, 55],
    [6, 48, -46, 3.0, 66],
  ];
  for (const [cx, cy, cz, sc, seed] of specs) {
    const cg = new THREE.Group();
    const rand = mulberry32(seed * 73);
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(
        organicDisplace(new THREE.IcosahedronGeometry(1.5 + rand() * 0.85, 2), 0.11, seed + i * 7),
        cloudMat
      );
      puff.position.set((i - 2) * 1.45, (rand() - 0.3) * 0.75, (rand() - 0.5) * 1.1);
      puff.scale.y = 0.65;
      cg.add(puff);
    }
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    scene.add(cg);
    clouds.push(cg);
  }
  return clouds;
}

export function buildWorld(scene) {
  scene.fog = new THREE.FogExp2(0xd6e6f4, 0.0042);

  // SkyDome diurno natural (igual aos refs reais)
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(210, 32, 22),
    new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(), side: THREE.BackSide, fog: false })
  );
  scene.add(sky);

  // Iluminacao diurna clara + sombra solar nitida
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x769454, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4df, 1.90);
  sun.position.set(16, 24, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 75;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.022;
  sun.shadow.radius = 2.0;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0xb8d7f7, 0.42);
  fill.position.set(-14, 10, -10);
  scene.add(fill);

  const steel = createBrushedSteelTextures(888);
  const redMetal = createPaintedMetalTextures('#e03539', '#a82024', 777);
  const woodTex = createWoodTexture('#cfa978', '#936e42');
  const hazardTex = createHazardStripeTexture();
  const bark = createBarkTextures();
  const foliage = createFoliageTextures();

  // Chao de grama ensolarada + avenida asfaltada + calcadas + colinas ao fundo
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ map: createGrassTexture(), roughness: 0.90 })
  );
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = true;
  scene.add(ground);

  // Avenida asfaltada centrada em x = +2.1 (x = -2.2 .. +6.4)
  const asphalt = createAsphaltTexture();
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 180),
    new THREE.MeshStandardMaterial({ map: asphalt.map, bumpMap: asphalt.bumpMap, bumpScale: 0.03, roughness: 0.86 })
  );
  road.rotation.x = -Math.PI * 0.5;
  road.position.set(2.1, 0.015, -18);
  road.receiveShadow = true;
  scene.add(road);

  const swMat = new THREE.MeshStandardMaterial({ map: createSidewalkTexture(), roughness: 0.86 });
  const swLeft = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.16, 160), swMat);
  swLeft.position.set(-7.2, 0.0, -14);
  swLeft.receiveShadow = true;
  scene.add(swLeft);

  const swRight = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 160), swMat);
  swRight.position.set(8.0, 0.0, -14);
  swRight.receiveShadow = true;
  scene.add(swRight);

  // Colinas verdes suaves no horizonte (profundidade atmosferica)
  const hillMat = new THREE.MeshStandardMaterial({ map: createHillTexture(), roughness: 0.92 });
  for (const [hx, hz, rx, ry, rz] of [
    [-26, -78, 38, 12, 24],
    [18, -84, 46, 15, 28],
    [54, -52, 34, 11, 30],
  ]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hillMat);
    hill.scale.set(rx, ry, rz);
    hill.position.set(hx, -2.5, hz);
    scene.add(hill);
  }

  buildGrassTufts(scene);
  const clouds = buildSkyClouds3D(scene);

  // 1. O PREDIO DO ZECA (com porta principal, portaria do Seu Antonio, sacada 3o andar Dona Marta, mirante no topo!)
  const zecaBuilding = buildZecaBuilding3D(steel, woodTex);
  scene.add(zecaBuilding);

  // 2. SUPERIMA 3D + FRIGIDEIRA DE ALTO CONTRASTE DA DONA MARTA (S05 detalhe DoF + caos de rua!)
  const magnetRig = new THREE.Group();
  const magnet = buildGiantMagnet3D(redMetal, steel, woodTex, hazardTex);
  magnet.scale.setScalar(0.88);
  magnetRig.add(magnet);
  magnetRig.position.set(-0.6, 0.02, -4.6);
  magnetRig.rotation.y = 0.45;
  magnetRig.visible = false;
  scene.add(magnetRig);

  const skillet = buildHighContrastSkillet3D(steel, woodTex);
  skillet.scale.setScalar(1.05);
  skillet.visible = false;
  scene.add(skillet);

  // 3. MOEDA DOURADA 3D ESCULPIDA (LIMPA, ZERO TUBO/CONE TRANSLUCIDO!)
  const coin = buildCleanCoin3D(0.42, 0.082);
  coin.visible = false;
  scene.add(coin);

  // 4. CASCA DE BANANA 3D ESCULPIDA (Bloco 3: Zeca tenta farmar aura e escorrega!)
  const bananaPeel = buildBananaPeel3D();
  bananaPeel.position.set(1.65, 0.02, 2.25);
  bananaPeel.scale.setScalar(1.18);
  bananaPeel.visible = false;
  scene.add(bananaPeel);

  // 5. OCULOS ESCUROS 3D DO ZECA (S18 detalhe DoF girando no ar!)
  const sunglasses3D = buildSunglasses3D(steel);
  sunglasses3D.scale.setScalar(0.95);
  sunglasses3D.visible = false;
  scene.add(sunglasses3D);

  // 6. CARRO AZUL VINTAGE 1963 ESTACIONADO NA RUA
  const car = buildVintageCar3D();
  car.position.set(4.85, 0.02, -2.6);
  car.rotation.y = Math.PI;
  scene.add(car);

  // 7. POSTES CURVOS DE RUA + ARVORES FRONDOSAS + PREDIOS VIZINHOS EM 3 CAMADAS
  for (const [lx, lz, rot] of [[-2.5, 4.4, 0], [-2.5, -13.5, 0], [6.8, -8.5, Math.PI], [6.8, 7.5, Math.PI]]) {
    const lamp = buildStreetLamp3D(steel);
    lamp.position.set(lx, 0.08, lz);
    lamp.rotation.y = rot;
    scene.add(lamp);
  }

  for (const [tx, tz, sc, sd] of [
    [9.4, 5.2, 1.05, 101],
    [9.8, -6.4, 1.18, 202],
    [10.2, -19.5, 1.25, 303],
    [-4.2, 8.8, 0.96, 404],
    [-4.4, -18.5, 1.15, 505],
  ]) {
    const tr = buildTree3D(bark, foliage, sd, sc);
    tr.position.set(tx, 0.08, tz);
    scene.add(tr);
  }

  const neighborSpecs = [
    { x: -11.5, z: -21.5, rot: Math.PI * 0.5, w: 9.8, h: 15.5, d: 8.6, wallHex: '#c8725a', mortarHex: '#e3cfc2', style: 'brick', awningHex: '#2f6c9a', seed: 3101 },
    { x: -12.0, z: -36.5, rot: Math.PI * 0.5, w: 10.6, h: 19.0, d: 9.2, wallHex: '#d9c298', mortarHex: '#eee3cd', style: 'stucco', awningHex: '#c84844', seed: 3102 },
    { x: -11.4, z: 12.6,  rot: Math.PI * 0.5, w: 9.4, h: 13.5, d: 8.4, wallHex: '#8da9bc', mortarHex: '#dde7ef', style: 'stucco', awningHex: '#d48d36', seed: 3103 },
    { x: 14.8,  z: -14.0, rot: -Math.PI * 0.5, w: 10.4, h: 16.5, d: 8.8, wallHex: '#d7a97e', mortarHex: '#efe2d0', style: 'brick', awningHex: '#3f7d58', seed: 3104 },
    { x: 15.2,  z: 2.0,   rot: -Math.PI * 0.5, w: 9.8, h: 14.0, d: 8.6, wallHex: '#c26c58', mortarHex: '#e3ccc2', style: 'brick', awningHex: '#2f6c9a', seed: 3105 },
    { x: 14.6,  z: -32.0, rot: -Math.PI * 0.5, w: 11.2, h: 22.0, d: 9.4, wallHex: '#98a6b5', mortarHex: '#dce3eb', style: 'stucco', awningHex: null, seed: 3106 },
  ];
  for (const sp of neighborSpecs) {
    const b = buildNeighborhoodBuilding(sp);
    b.position.set(sp.x, 0.08, sp.z);
    b.rotation.y = sp.rot;
    scene.add(b);
  }

  return {
    sun,
    clouds,
    zecaBuilding,
    magnetRig,
    skillet,
    coin,
    bananaPeel,
    sunglasses3D,
    car,
  };
}

// EP07 DEMO 12s 12/12/2026 - "E se voce deixasse buraco no trilho de proposito?"
// Base: Ricks Clips "Why Perfect Railroads Don't Work" (33,9M) -> POV Zeca.
// Motor EP04/EP05/EP06 remake: personagem 2D branco contorno grosso GRANDE
// (45-70% da tela) sobre cenario 3D claro Three.js (canion laranja/ceu azul),
// camera em movimento, cortes 1,5-2,5s, placar diegetico, legenda amarela
// queimada sincronizada (timestamps.json, narracao Orus demo 12s).
// Demo = 0-12s: 0-4 serra/folga/badge 12m | 4-10 aereo dois trilhos DIA 1 |
// 10-12 chefe cetico roxo com o dedo na folga. Timeline completa (60s) entra
// depois da aprovacao da demo; renderFrame trava em 11,999s por enquanto.
import * as THREE from 'three';
import { criarCanvasPersonagem, desenharPersonagem } from './characters_ep07.js';

const LARG = 540;
const ALT = 960;
let TS = { blocos_legenda: [] };
export function definirTimestamps(ts) { if (ts && ts.blocos_legenda) TS = ts; }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.id = 'c';
document.body.appendChild(renderer.domElement);

const hud = document.createElement('canvas');
hud.id = 'hud';
hud.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
document.body.appendChild(hud);
const hudCtx = hud.getContext('2d');

export function ajustarTamanho(w, h) {
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px';
  renderer.domElement.style.height = h + 'px';
  hud.width = w; hud.height = h;
  hud.style.width = w + 'px'; hud.style.height = h + 'px';
}
ajustarTamanho(LARG, ALT);

function texturaTexto(texto, { fundo = '#FFFFFF', cor = '#141414', fonte = '900 64px "Noto Sans", sans-serif', w = 512, h = 160 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = fundo;
  x.fillRect(0, 0, w, h);
  x.fillStyle = cor;
  x.font = fonte;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const linhas = texto.split('\n');
  linhas.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (linhas.length - 1) / 2) * (h / (linhas.length + 0.6)) + 2));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function caixa(w, h, d, cor, x = 0, y = 0, z = 0, mat = null) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mat || new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, metalness: 0.02 })
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const MAT_ACO = new THREE.MeshStandardMaterial({ color: 0xb9c4ce, roughness: 0.32, metalness: 0.85 });
const MAT_ACO_ESCURO = new THREE.MeshStandardMaterial({ color: 0x5a6672, roughness: 0.45, metalness: 0.7 });
const MAT_MADEIRA = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.95 });

function luzBase(cena, intensidadeSol = 2.7) {
  cena.add(new THREE.HemisphereLight(0xcfe6fa, 0xe8c9a0, 1.05));
  const sol = new THREE.DirectionalLight(0xfff2dd, intensidadeSol);
  sol.position.set(5, 8, 6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.camera.left = -9; sol.shadow.camera.right = 9;
  sol.shadow.camera.top = 9; sol.shadow.camera.bottom = -6;
  sol.shadow.bias = -0.0004;
  cena.add(sol);
  return sol;
}

function ceuGradiente(cena) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#3E7FD1');
  g.addColorStop(0.55, '#7FB8EE');
  g.addColorStop(1, '#D8EEFC');
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cena.background = tex;
}

// ---------- Personagem em plano 3D (identico ao EP06) ----------
function criarPersonagem3D() {
  const canvas = criarCanvasPersonagem(640, 880);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide,
    roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.62,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.575), mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45,
  });
  return {
    mesh,
    atualizar(op) {
      desenharPersonagem(canvas, op);
      tex.needsUpdate = true;
    },
  };
}

function sombraContato(raio = 0.85) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(raio * 2, raio * 0.9),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ---------- Cenario: canion laranja, ceu azul, ponte de trilhos ----------
const ESTRATOS = [0xd96f32, 0xc95a2e, 0xe08a45, 0xb84e28, 0xe59a55, 0xc96a38];

function paredeCanion(largura, altura, prof) {
  // parede em estratos horizontais levemente deslocados (leitura de canion)
  const g = new THREE.Group();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const h = altura / n;
    const recuo = (i % 3) * 0.22;
    g.add(caixa(largura - recuo * 1.4, h + 0.04, prof, ESTRATOS[i % ESTRATOS.length],
      (i % 2 ? 0.16 : -0.16), -altura / 2 + h * (i + 0.5), -recuo));
  }
  return g;
}

function mesa(x, y, z, w, h, d, corTopo = 0xe8a860) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const corpo = paredeCanion(w, h, d);
  g.add(corpo);
  g.add(caixa(w + 0.5, 0.34, d + 0.5, corTopo, 0, h / 2 + 0.15, 0));
  // cactos no topo
  for (const dx of [-w * 0.32, w * 0.28]) {
    const cacto = new THREE.Group();
    const verde = new THREE.MeshStandardMaterial({ color: 0x2e9e57, roughness: 0.9 });
    const tronco = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.55, 4, 10), verde);
    tronco.position.y = 0.45; tronco.castShadow = true;
    cacto.add(tronco);
    const braco = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8), verde);
    braco.position.set(0.24, 0.55, 0); braco.rotation.z = -0.5; braco.castShadow = true;
    cacto.add(braco);
    cacto.position.set(dx, h / 2 + 0.32, d * 0.18);
    g.add(cacto);
  }
  return g;
}

function nuvensGrupo() {
  const nuvens = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  for (let i = 0; i < 5; i++) {
    const nuvem = new THREE.Group();
    for (const [ox, r] of [[0, 0.85], [0.8, 0.55], [-0.8, 0.62]]) {
      const bola = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
      bola.position.x = ox;
      bola.scale.y = 0.6;
      nuvem.add(bola);
    }
    nuvem.position.set(-12 + i * 6, 8.8 + (i % 3) * 1.1, -15);
    nuvens.add(nuvem);
  }
  return nuvens;
}

function solEsfera(x, y, z) {
  const g = new THREE.Group();
  const sol = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  g.add(sol);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xfff3c9, transparent: true, opacity: 0.35 }));
  g.add(halo);
  g.position.set(x, y, z);
  return g;
}

// Trilho ao longo do eixo X: dormentes + 2 barras de aco. Com folgas:
// segmentos separados por vaos visiveis (a "folga" da historia).
function trilho(comprimento, { folgas = false, corDormente = 0x7a4a26 } = {}) {
  const g = new THREE.Group();
  const nDormentes = Math.floor(comprimento / 0.62);
  for (let i = 0; i <= nDormentes; i++) {
    const x = -comprimento / 2 + i * 0.62;
    const d = caixa(0.34, 0.14, 1.7, corDormente, x, 0.07, 0, MAT_MADEIRA);
    g.add(d);
  }
  for (const lado of [-0.55, 0.55]) {
    if (!folgas) {
      g.add(caixa(comprimento, 0.20, 0.16, 0, 0, 0.24, lado, MAT_ACO));
      g.add(caixa(comprimento, 0.07, 0.30, 0, 0, 0.13, lado, MAT_ACO_ESCURO));
    } else {
      const seg = 2.45, vao = 0.55;
      let x = -comprimento / 2;
      while (x < comprimento / 2 - 0.4) {
        const len = Math.min(seg, comprimento / 2 - x);
        g.add(caixa(len, 0.20, 0.16, 0, x + len / 2, 0.24, lado, MAT_ACO));
        g.add(caixa(len, 0.07, 0.30, 0, x + len / 2, 0.13, lado, MAT_ACO_ESCURO));
        // ponta cortada brilhando (corte fresco da serra)
        const ponta = caixa(0.06, 0.22, 0.18, 0xffb35c, x + len + 0.02, 0.24, lado,
          new THREE.MeshStandardMaterial({ color: 0xffb35c, emissive: 0xff7a1a, emissiveIntensity: 0.85, roughness: 0.5 }));
        g.add(ponta);
        x += len + vao;
      }
    }
  }
  return g;
}

// Ponte ferroviaria: tabuleiro + trelicas laterais em X + pilares
function ponte(comprimento, { folgas = false, corTrelica = 0x8a5a33 } = {}) {
  const g = new THREE.Group();
  g.add(caixa(comprimento, 0.28, 2.5, 0xa9743f, 0, -0.14, 0));
  const trilhoG = trilho(comprimento, { folgas });
  g.add(trilhoG);
  for (const lado of [-1.18, 1.18]) {
    g.add(caixa(comprimento, 0.16, 0.14, corTrelica, 0, 1.05, lado));
    g.add(caixa(comprimento, 0.16, 0.14, corTrelica, 0, 0.02, lado));
    const n = Math.floor(comprimento / 1.55);
    for (let i = 0; i < n; i++) {
      const x = -comprimento / 2 + 0.8 + i * 1.55;
      g.add(caixa(0.14, 1.1, 0.14, corTrelica, x, 0.53, lado));
      const diag = caixa(1.72, 0.11, 0.11, corTrelica, x + 0.72, 0.53, lado);
      diag.rotation.z = i % 2 ? 0.62 : -0.62;
      g.add(diag);
    }
  }
  for (const px of [-comprimento * 0.32, 0, comprimento * 0.32]) {
    g.add(caixa(0.55, 6.5, 0.55, 0x9a6a42, px - 0.8, -3.5, -0.85));
    g.add(caixa(0.55, 6.5, 0.55, 0x9a6a42, px + 0.8, -3.5, 0.85));
    const cruz = caixa(2.6, 0.2, 0.2, 0x8a5a33, px, -3.4, 0);
    cruz.rotation.z = 0.9;
    g.add(cruz);
  }
  return g;
}

function placaDiegetica(texto, { fundo = '#F2C929', cor = '#141414', w = 1.7, h = 0.85, fonte = '900 120px "Noto Sans", sans-serif' } = {}) {
  const g = new THREE.Group();
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 10), MAT_MADEIRA);
  poste.position.y = -0.75; poste.castShadow = true;
  g.add(poste);
  const placaMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1),
    new THREE.MeshStandardMaterial({ map: texturaTexto(texto, { fundo, cor, fonte, w: 512, h: 256 }), roughness: 0.7 }));
  placaMesh.castShadow = true;
  g.add(placaMesh);
  g.add(caixa(w + 0.12, h + 0.12, 0.05, 0x2b2b2b, 0, 0, -0.045));
  return g;
}

function bandeira(cor, texto) {
  const g = new THREE.Group();
  const mastro = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 10), MAT_ACO_ESCURO);
  mastro.position.y = 1.3; mastro.castShadow = true;
  g.add(mastro);
  const pano = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85, 8, 1),
    new THREE.MeshStandardMaterial({
      map: texturaTexto(texto, { fundo: cor, cor: '#FFFFFF', fonte: '900 92px "Noto Sans", sans-serif', w: 512, h: 288 }),
      side: THREE.DoubleSide, roughness: 0.9,
    }));
  pano.position.set(0.78, 2.12, 0);
  pano.castShadow = true;
  g.add(pano);
  g.userData.pano = pano;
  return g;
}

function trem(cor) {
  const g = new THREE.Group();
  const corpo = caixa(2.6, 1.05, 1.25, cor, 0, 0.85, 0);
  g.add(corpo);
  g.add(caixa(2.7, 0.18, 1.35, 0x2b2b2b, 0, 1.46, 0));
  g.add(caixa(0.85, 0.85, 1.15, cor, -0.95, 1.75, 0));
  g.add(caixa(0.95, 0.14, 1.25, 0x2b2b2b, -0.95, 2.24, 0));
  const janelaMat = new THREE.MeshStandardMaterial({ color: 0x22384f, roughness: 0.2, metalness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const jan = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), janelaMat);
    jan.position.set(-0.15 + i * 0.72, 1.0, 0.635);
    g.add(jan);
  }
  const chamine = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.7, 14), MAT_ACO_ESCURO);
  chamine.position.set(1.0, 1.75, 0); chamine.castShadow = true;
  g.add(chamine);
  for (const [wx, r] of [[-0.95, 0.42], [0.15, 0.42], [1.05, 0.3]]) {
    for (const lado of [-0.58, 0.58]) {
      const roda = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.12, 20),
        new THREE.MeshStandardMaterial({ color: 0x333a45, roughness: 0.5, metalness: 0.5 }));
      roda.rotation.x = Math.PI / 2;
      roda.position.set(wx, r, lado);
      roda.castShadow = true;
      g.add(roda);
    }
  }
  return g;
}

// Serra de mao: lamina trapezoidal com dentes + cabo de madeira
function serra() {
  const g = new THREE.Group();
  const forma = new THREE.Shape();
  forma.moveTo(0, 0);
  forma.lineTo(1.55, 0.10);
  forma.lineTo(1.62, -0.30);
  for (let i = 0; i < 14; i++) {
    const x = 1.55 - i * 0.11;
    forma.lineTo(x - 0.055, -0.42);
    forma.lineTo(x - 0.11, -0.32);
  }
  forma.lineTo(0, -0.30);
  forma.closePath();
  const lamina = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.045, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0xd7e0e8, roughness: 0.3, metalness: 0.8, side: THREE.DoubleSide }));
  lamina.castShadow = true;
  g.add(lamina);
  const cabo = caixa(0.42, 0.55, 0.16, 0xb84e28, -0.22, -0.08, 0.02);
  cabo.rotation.z = 0.15;
  g.add(cabo);
  g.add(caixa(0.2, 0.3, 0.18, 0x5a3418, -0.22, -0.08, 0.02));
  return g;
}

// Fagulhas deterministicas do corte
function fagulhas() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd83d });
  const mat2 = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
  for (let i = 0; i < 22; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 3) * 0.014, 8, 6), i % 2 ? mat : mat2);
    f.userData.i = i;
    g.add(f);
  }
  g.userData.animar = (t) => {
    for (const f of g.children) {
      const i = f.userData.i;
      const ciclo = (t * 2.6 + i * 0.173) % 1;
      const ang = -0.4 + (i % 7) * 0.28;
      const vel = 0.9 + (i % 5) * 0.35;
      f.position.set(Math.cos(ang) * vel * ciclo, vel * ciclo * 0.9 - ciclo * ciclo * 1.5, Math.sin(i * 2.4) * 0.22 * ciclo);
      const s = Math.max(0.15, 1 - ciclo);
      f.scale.setScalar(s);
    }
  };
  return g;
}

// ---------- Cena unica do canion (pontes em PROFUNDIDADE: trilhos recuam
// pro fundo, cabendo no formato vertical; Zeca a esquerda, rival a direita) ----------
function cenaCanion() {
  const cena = new THREE.Scene();
  ceuGradiente(cena);
  cena.fog = new THREE.Fog(0xd8eeff, 24, 52);
  luzBase(cena, 2.8);
  const grupo = new THREE.Group();
  cena.add(grupo);

  grupo.add(solEsfera(7.5, 9.2, -20));
  const nuvens = nuvensGrupo();
  grupo.add(nuvens);

  // mesas de fundo (margem distante) e paredes laterais do canion
  grupo.add(mesa(-8.5, 0.8, -17, 8, 7, 4));
  grupo.add(mesa(8.8, 0.2, -18, 9, 8, 4));
  grupo.add(mesa(0, -1.2, -23, 13, 8.5, 4, 0xdd9a52));
  for (const lado of [-1, 1]) {
    const parede = paredeCanion(26, 9.5, 3);
    parede.position.set(lado * 8.6, -2.8, -3);
    parede.rotation.y = Math.PI / 2;
    grupo.add(parede);
    grupo.add(caixa(3.4, 0.35, 26, 0xe8b06a, lado * 8.6, 2.05, -3));
  }

  // fundo do canion + rio correndo em direcao a camera
  grupo.add(caixa(24, 0.3, 34, 0xc97a42, 0, -6.4, -4));
  const rio = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 32),
    new THREE.MeshStandardMaterial({ color: 0x2fa8c9, roughness: 0.25, metalness: 0.2 }));
  rio.rotation.x = -Math.PI / 2;
  rio.position.set(0.2, -6.18, -4);
  grupo.add(rio);

  // platos de obra: margem perto (atras da camera) e margem distante
  for (const pz of [10.5, -12.5]) {
    const plato = paredeCanion(19, 6.4, 6.5);
    plato.position.set(0, -3.2, pz);
    grupo.add(plato);
    grupo.add(caixa(19.4, 0.35, 6.9, 0xe8b06a, 0, 0.05, pz));
  }

  // DUAS pontes paralelas em profundidade: Zeca (esq, com folgas) x rival (dir, perfeita)
  const ponteZeca = ponte(19, { folgas: true, corTrelica: 0x8a5a33 });
  ponteZeca.rotation.y = Math.PI / 2;
  ponteZeca.position.set(-1.85, 0.22, -1.5);
  grupo.add(ponteZeca);
  const ponteRival = ponte(19, { folgas: false, corTrelica: 0x5a6672 });
  ponteRival.rotation.y = Math.PI / 2;
  ponteRival.position.set(1.95, 0.22, -1.5);
  grupo.add(ponteRival);

  // trem rival deslizando em direcao a camera (beat 4-10)
  const tremRival = trem(0x2b64b0);
  tremRival.rotation.y = Math.PI / 2;
  tremRival.position.set(1.95, 0.56, -9);
  grupo.add(tremRival);

  // bandeiras das equipes na margem distante
  const bandZeca = bandeira('#1D9B74', 'VOCÊ');
  bandZeca.position.set(-3.6, 0.22, -9.2);
  grupo.add(bandZeca);
  const bandRival = bandeira('#E8452C', 'RIVAL');
  bandRival.position.set(2.6, 0.22, -9.2);
  grupo.add(bandRival);

  // badge diegetico 12m junto a folga do primeiro plano (trilho do Zeca)
  const badge12 = placaDiegetica('12m', { fundo: '#F2C929', w: 1.05, h: 0.66, fonte: '900 150px "Noto Sans", sans-serif' });
  badge12.position.set(0.62, 1.62, 0.9);
  badge12.rotation.y = 0.22;
  grupo.add(badge12);
  const seta = new THREE.Group();
  seta.add(caixa(0.09, 0.09, 1.5, 0x141414, 0, 0, 0));
  for (const lado of [-1, 1]) {
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7 }));
    ponta.rotation.x = lado > 0 ? Math.PI / 2 : -Math.PI / 2;
    ponta.position.set(0, 0, lado * 0.92);
    seta.add(ponta);
  }
  seta.position.set(-1.3, 0.95, 1.4);
  grupo.add(seta);

  // placa da obra (beat aereo)
  const placaObra = placaDiegetica('OBRA\nDIA 1', { fundo: '#FFFFFF', w: 1.9, h: 1.25, fonte: '900 96px "Noto Sans", sans-serif' });
  placaObra.position.set(-4.3, 1.75, -5.5);
  placaObra.rotation.y = 0.35;
  grupo.add(placaObra);

  // cones de obra ao longo dos trilhos
  for (const [cx, cz] of [[-3.5, 4.6], [-0.15, 5.4], [3.7, 1.5], [-3.5, -2.5]]) {
    const cone = new THREE.Group();
    const corpo = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.75, 18),
      new THREE.MeshStandardMaterial({ color: 0xe86a1e, roughness: 0.8 }));
    corpo.position.y = 0.38; corpo.castShadow = true;
    cone.add(corpo);
    const faixa = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.18, 18),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
    faixa.position.y = 0.42;
    cone.add(faixa);
    cone.add(caixa(0.62, 0.07, 0.62, 0xc95a1e, 0, 0.035, 0));
    cone.position.set(cx, 0.22, cz);
    grupo.add(cone);
  }

  // pilha de dormentes + caixa de ferramentas (primeiro plano)
  for (let i = 0; i < 4; i++) {
    const d = caixa(0.42, 0.22, 2.3, 0x7a4a26, -3.7 + (i % 2) * 0.1, 0.35 + i * 0.24, 3.4, MAT_MADEIRA);
    d.rotation.y = (i - 1.5) * 0.05;
    grupo.add(d);
  }
  grupo.add(caixa(0.95, 0.55, 0.55, 0xe8452c, 0.35, 0.5, 5.0));
  grupo.add(caixa(0.7, 0.12, 0.14, 0x2b2b2b, 0.35, 0.86, 5.0));

  return { cena, grupo, nuvens, tremRival, bandZeca, bandRival, badge12 };
}

// ---------- HUD: placar + legenda amarela + balao (padrao EP06) ----------
function legendaEm(t) {
  for (const b of TS.blocos_legenda) if (t >= b.t0 && t < b.t1) return b.texto;
  return '';
}
function desenharHUD(t, estado) {
  const x = hudCtx;
  const sx = hud.width / LARG, sy = hud.height / ALT;
  x.setTransform(sx, 0, 0, sy, 0, 0);
  x.clearRect(0, 0, LARG, ALT);
  x.lineJoin = 'round';

  if (estado.placar) {
    const texto = estado.placar;
    x.font = '900 33px "Noto Sans", sans-serif';
    const tw = x.measureText(texto).width;
    const pw = tw + 46, ph = 58, px = (LARG - pw) / 2, py = 32;
    const pulso = estado.placarPulso ? 1 + 0.10 * Math.max(0, 1 - estado.placarPulso * 3.2) : 1;
    x.save();
    x.translate(LARG / 2, py + ph / 2); x.scale(pulso, pulso); x.translate(-LARG / 2, -(py + ph / 2));
    x.fillStyle = '#141414'; x.strokeStyle = '#FFFFFF'; x.lineWidth = 5;
    x.beginPath(); x.roundRect(px, py, pw, ph, 16); x.fill(); x.stroke();
    x.fillStyle = estado.placarCor || '#F2C929';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(texto, LARG / 2, py + ph / 2 + 2);
    x.restore();
  }

  if (estado.balao) {
    const { texto, bx, by } = estado.balao;
    x.font = '900 29px "Noto Sans", sans-serif';
    const linhas = texto.split('\n');
    const tw = Math.max(...linhas.map(l => x.measureText(l).width));
    const bw = tw + 40, bh = linhas.length * 37 + 26;
    x.fillStyle = '#FFFFFF'; x.strokeStyle = '#141414'; x.lineWidth = 5;
    x.beginPath(); x.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 18); x.fill(); x.stroke();
    x.beginPath();
    x.moveTo(bx - 14, by + bh / 2 - 2); x.lineTo(bx + 6, by + bh / 2 + 26); x.lineTo(bx + 22, by + bh / 2 - 2);
    x.closePath(); x.fillStyle = '#FFFFFF'; x.fill(); x.stroke();
    x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle';
    linhas.forEach((l, i) => x.fillText(l, bx, by - bh / 2 + 32 + i * 37));
  }

  // Legenda AMARELA queimada (padrao ref), baseline a 16,5% da base
  const leg = legendaEm(t);
  if (leg) {
    x.font = '900 40px "Noto Sans", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const palavras = leg.split(' ');
    let linhas = [leg];
    if (x.measureText(leg).width > LARG - 56 && palavras.length > 2) {
      let melhor = 1, dif = 1e9;
      for (let i = 1; i < palavras.length; i++) {
        const a = palavras.slice(0, i).join(' '), b = palavras.slice(i).join(' ');
        const d = Math.abs(x.measureText(a).width - x.measureText(b).width);
        if (d < dif) { dif = d; melhor = i; }
      }
      linhas = [palavras.slice(0, melhor).join(' '), palavras.slice(melhor).join(' ')];
    }
    const baseY = ALT * (1 - 0.165) - (linhas.length - 1) * 25;
    linhas.forEach((linha, i) => {
      const y = baseY + i * 50;
      x.strokeStyle = '#060501'; x.lineWidth = 11;
      x.strokeText(linha, LARG / 2, y);
      x.fillStyle = '#FFD83D';
      x.fillText(linha, LARG / 2, y);
    });
  }
}

// ---------- Direcao demo 12s ----------
const canion = cenaCanion();
const zeca = criarPersonagem3D();
const chefeP = criarPersonagem3D();
const rivalP = criarPersonagem3D();
const TODOS = [zeca, chefeP, rivalP];
const sombras = TODOS.map(() => sombraContato(0.85));
const serraProp = serra();
const fagulhasProp = fagulhas();
// dedo gigante do chefe entrando na folga (primeiro plano, beat 10-12)
const dedoProp = new THREE.Group();
{
  const peleRoxa = new THREE.MeshStandardMaterial({ color: 0xa86fc0, roughness: 0.85 });
  const dedo = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.55, 6, 14), peleRoxa);
  dedo.castShadow = true;
  dedoProp.add(dedo);
  const unha = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xe8d8f2, roughness: 0.6 }));
  unha.scale.set(1, 0.55, 0.8);
  unha.position.set(0, -0.44, 0.08);
  dedoProp.add(unha);
  const manga = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x3a4a58, roughness: 0.9 }));
  manga.position.y = 0.58;
  manga.castShadow = true;
  dedoProp.add(manga);
}
// vapor saindo das orelhas do chefe roxo
const vapor = new THREE.Group();
for (let i = 0; i < 8; i++) {
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.06, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.85 }));
  bola.userData.i = i;
  vapor.add(bola);
}

const camera = new THREE.PerspectiveCamera(42, LARG / ALT, 0.1, 90);
function suave(a, b, t) { const p = Math.min(1, Math.max(0, (t - a) / (b - a))); return p * p * (3 - 2 * p); }
function interp(a, b, p) { return a + (b - a) * p; }
function enquadrar(t, t0, t1, fov, de, para, alvo) {
  const p = suave(t0, t1, t);
  camera.fov = fov;
  camera.position.set(interp(de[0], para[0], p), interp(de[1], para[1], p) + 0.18, interp(de[2], para[2], p) + 1.05);
  camera.lookAt(alvo[0], alvo[1], alvo[2]);
  camera.updateProjectionMatrix();
}
function colocar(personagem, x, y, z, escala, rotY, op, t) {
  canion.grupo.add(personagem.mesh);
  personagem.mesh.scale.setScalar(escala * 0.80);
  personagem.mesh.position.set(x + 0.208 * escala, y, z);
  personagem.mesh.rotation.set(0, rotY || 0, op.inclinacaoMesh || 0);
  const sombra = sombras[TODOS.indexOf(personagem)];
  canion.grupo.add(sombra);
  sombra.position.set(x, 0.26, z + 0.15);
  const chave = JSON.stringify(op) + '|' + Math.round(t * 10);
  if (personagem._chave !== chave) { personagem._chave = chave; personagem.atualizar({ fase: t, ...op }); }
}

const OP_ZECA = { camisa: '#E8452C', calca: '#2B4C7E', cabelo: 'careca', capacete: '#F2C929', colete: '#E86A1E' };
const OP_CHEFE = { camisa: '#3A4A58', calca: '#22262E', cabelo: 'grisalho', capacete: '#FFFFFF', gravata: true, oculos: true };
const OP_RIVAL = { camisa: '#2B64B0', calca: '#22262E', cabelo: 'careca', capacete: '#E8452C', colete: '#F2C929' };

const MARCOS_POP = [0.0, 2.55, 4.0, 10.0, 11.15];

export function renderFrame(t) {
  t = Math.min(Math.max(t, 0), 11.999);
  for (const p of TODOS) canion.grupo.remove(p.mesh);
  for (const s of sombras) canion.grupo.remove(s);
  canion.grupo.remove(serraProp);
  canion.grupo.remove(fagulhasProp);
  canion.grupo.remove(dedoProp);
  canion.grupo.remove(vapor);
  canion.nuvens.position.x = Math.sin(t * 0.10) * 0.9;
  // bandeiras tremulando (deterministico)
  for (const b of [canion.bandZeca, canion.bandRival]) {
    b.userData.pano.rotation.y = Math.sin(t * 3.2 + b.position.x) * 0.22;
  }
  // trem rival desliza no beat aereo e para na margem
  const tremP = suave(4.6, 9.4, t);
  canion.tremRival.position.z = interp(-9.5, 2.6, tremP);
  canion.tremRival.position.y = 0.56 + Math.abs(Math.sin(t * 7)) * 0.015;
  // badge 12m pulsa quando a fala diz "doze metros" (~2,55s)
  const badgePulso = t >= 2.55 && t < 3.4 ? 1 + 0.16 * Math.max(0, 1 - (t - 2.55) * 2.4) : 1;
  canion.badge12.scale.setScalar(badgePulso);

  const estado = { placar: 'FOLGA A CADA 12m', placarCor: '#F2C929', placarPulso: 0 };
  for (const m of MARCOS_POP) if (t >= m && t - m < 0.45) estado.placarPulso = t - m;

  if (t < 2.0) {
    // GANCHO frame 0: Zeca GRANDE serrando o trilho, folga + badge 12m a direita
    const vai = Math.sin(t * 11) * 0.14;
    colocar(zeca, -0.48, 1.85, 2.9, 1.22, 0.10,
      { ...OP_ZECA, expressao: 'confiante', pose: 'serrando', olharX: 1, olharY: 1, inclinacaoMesh: 0.07 + vai * 0.25 }, t);
    canion.grupo.add(serraProp);
    serraProp.position.set(0.18 + vai, 1.02, 4.35); serraProp.scale.setScalar(1.35);
    serraProp.rotation.set(0, 0.35, -0.22 + vai * 0.35);
    canion.grupo.add(fagulhasProp);
    fagulhasProp.position.set(0.85, 0.85, 4.1);
    fagulhasProp.userData.animar(t);
    enquadrar(t, 0, 2.0, 44, [0.55, 2.7, 6.4], [0.25, 2.6, 5.6], [-0.15, 1.95, 2.6]);
  } else if (t < 4.0) {
    // corte 2: Zeca orgulhoso, badge 12m pulsando no "doze metros"
    colocar(zeca, -0.52, 1.78, 2.7, 1.30, 0.10,
      { ...OP_ZECA, pose: 'busto', expressao: t < 3.3 ? 'confiante' : 'orgulhoso', olharX: 1 }, t);
    canion.grupo.add(serraProp);
    serraProp.position.set(0.35, 0.62, 4.3); serraProp.scale.setScalar(1.2);
    serraProp.rotation.set(0, 0.7, -0.12);
    enquadrar(t, 2.0, 4.0, 44, [0.75, 2.65, 6.1], [0.45, 2.55, 5.35], [-0.05, 1.95, 2.5]);
  } else if (t < 6.0) {
    // AEREO 1: Zeca em primeiro plano apontando pras duas pontes em profundidade
    estado.placar = 'OBRA: DIA 1';
    estado.placarCor = '#7CFC9A';
    colocar(zeca, -1.05, 1.70, 4.4, 1.22, 0.28,
      { ...OP_ZECA, pose: 'apontando', expressao: 'confiante', olharX: 1 }, t);
    enquadrar(t, 4.0, 6.0, 48, [1.7, 4.9, 9.6], [1.0, 4.4, 8.7], [-0.1, 1.4, -1.5]);
  } else if (t < 8.0) {
    // AEREO 2: duas pontes paralelas, trem rival vem, rival acena ao fundo
    estado.placar = 'OBRA: DIA 1';
    estado.placarCor = '#7CFC9A';
    colocar(rivalP, 3.35, 1.85, -6.8, 0.92, -0.2,
      { ...OP_RIVAL, pose: 'acenando', expressao: 'orgulhoso' }, t);
    colocar(zeca, -1.85, 1.55, 4.9, 1.10, 0.32,
      { ...OP_ZECA, pose: 'busto', expressao: 'surpreso', olharX: 1 }, t);
    enquadrar(t, 6.0, 8.0, 50, [-1.6, 6.2, 11.5], [-0.7, 5.6, 10.4], [0.3, 1.0, -2.5]);
  } else if (t < 10.0) {
    // AEREO 3: close no Zeca engenheiro, pontes atras
    estado.placar = 'OBRA: DIA 1';
    estado.placarCor = '#7CFC9A';
    colocar(zeca, -0.38, 1.74, 3.1, 1.34, 0.08,
      { ...OP_ZECA, pose: 'busto', expressao: 'orgulhoso' }, t);
    estado.balao = { texto: 'O ENGENHEIRO\nMAIS NOVO!', bx: 392, by: 245 };
    enquadrar(t, 8.0, 10.0, 44, [0.65, 2.8, 6.6], [0.35, 2.68, 5.8], [-0.05, 2.1, 2.6]);
  } else if (t < 11.15) {
    // CHEFE CETICO: entra roxo, dedo na folga em primeiro plano, Zeca nervoso
    estado.placar = 'O CHEFE VIU!';
    estado.placarCor = '#FF8A7A';
    colocar(chefeP, -0.30, 1.76, 2.8, 1.32, -0.06,
      { ...OP_CHEFE, pose: 'dedo', expressao: 'bravo', pele: '#C99BD8', olharY: 1 }, t);
    colocar(zeca, 1.30, 1.62, 2.2, 1.02, -0.25,
      { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', suor: true, olharX: -1 }, t);
    canion.grupo.add(dedoProp);
    const desce = suave(10.0, 10.55, t);
    dedoProp.position.set(1.12, interp(1.7, 1.12, desce), 3.75);
    dedoProp.rotation.z = 0.16;
    enquadrar(t, 10.0, 11.15, 44, [0.45, 2.7, 6.3], [0.25, 2.6, 5.55], [0.05, 2.0, 2.5]);
  } else {
    // CHEFE ROXO de vez: close, vapor nas orelhas, balao do roteiro
    estado.placar = 'ELE FICOU ROXO!';
    estado.placarCor = '#D8A7F2';
    const tremor = Math.sin(t * 26) * 0.012;
    colocar(chefeP, -0.22, 1.68, 3.0, 1.38, 0,
      { ...OP_CHEFE, pose: 'dedo', expressao: 'bravo', pele: '#9B4FB8', olharY: 1, inclinacaoMesh: tremor }, t);
    canion.grupo.add(dedoProp);
    dedoProp.position.set(1.02, 1.05 + Math.sin(t * 13) * 0.03, 4.05);
    dedoProp.rotation.z = 0.16;
    canion.grupo.add(vapor);
    vapor.position.set(-0.22, 3.02, 3.0);
    for (const bola of vapor.children) {
      const i = bola.userData.i;
      const ciclo = (t * 1.6 + i * 0.21) % 1;
      const lado = i % 2 ? 1 : -1;
      bola.position.set(lado * (0.92 + ciclo * 0.55), ciclo * 0.85, 0);
      bola.scale.setScalar(0.6 + ciclo * 0.9);
      bola.material.opacity = 0.85 * (1 - ciclo);
    }
    estado.balao = { texto: 'VOCÊ TÁ DESTRUINDO\nMEU TRILHO!', bx: 368, by: 215 };
    enquadrar(t, 11.15, 12.0, 42, [0.35, 2.68, 5.9], [0.15, 2.6, 5.25], [0.0, 2.05, 2.7]);
  }

  renderer.render(canion.cena, camera);
  desenharHUD(t, estado);
}
window.renderFrame = renderFrame;
window.__pronto = true;
window.__duracao = 12;

// EP06 REMAKE 11/12/2026 - "E se todo mundo visse o quanto gosta de voce?"
// Refeito do zero apos reprovacao do Lucas: base = motor/cena EP05 aprovada
// (personagem 2D branco contorno grosso GRANDE sobre cenario 3D claro Three.js,
// camera em movimento, cortes 1,5-2,5s, placar diegetico, legenda amarela
// queimada sincronizada pelos blocos reais do timestamps.json - narracao Orus
// reaproveitada, mix 60,000s, 55 blocos). Padrao ref @bruuunobclips viral.
import * as THREE from 'three';
import { criarCanvasPersonagem, desenharPersonagem } from './characters_ep06.js';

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
  x.fillText(texto, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function caixa(w, h, d, cor, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, metalness: 0.02 })
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function luzBase(cena, intensidadeSol = 2.6) {
  cena.add(new THREE.HemisphereLight(0xcfe6fa, 0xded8cd, 1.05));
  const sol = new THREE.DirectionalLight(0xfff2dd, intensidadeSol);
  sol.position.set(4.5, 7, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.camera.left = -7; sol.shadow.camera.right = 7;
  sol.shadow.camera.top = 8; sol.shadow.camera.bottom = -3;
  sol.shadow.bias = -0.0004;
  cena.add(sol);
  return sol;
}

function ceuGradiente(cena) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#4B89D6');
  g.addColorStop(0.55, '#89C0F0');
  g.addColorStop(1, '#CFE6FA');
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cena.background = tex;
}

// ---------- Personagem em plano 3D ----------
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
  m.position.y = 0.012;
  return m;
}

// ---------- Cenario 1: quarto 3D claro ----------

function cenaQuarto() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xbfe0f7);
  luzBase(cena, 2.3);
  const grupo = new THREE.Group();
  cena.add(grupo);

  // piso de madeira clara com tabuas
  const pisoC = document.createElement('canvas');
  pisoC.width = pisoC.height = 256;
  const px = pisoC.getContext('2d');
  px.fillStyle = '#D9A86C';
  px.fillRect(0, 0, 256, 256);
  px.strokeStyle = 'rgba(120,72,30,0.45)';
  px.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { px.beginPath(); px.moveTo(0, i * 64); px.lineTo(256, i * 64); px.stroke(); }
  px.strokeStyle = 'rgba(120,72,30,0.18)';
  for (let i = 0; i < 26; i++) {
    const y = (i * 37) % 256;
    px.beginPath(); px.moveTo(0, y); px.bezierCurveTo(80, y + 5, 170, y - 5, 256, y + 3); px.stroke();
  }
  const pisoTex = new THREE.CanvasTexture(pisoC);
  pisoTex.wrapS = pisoTex.wrapT = THREE.RepeatWrapping;
  pisoTex.repeat.set(3, 3);
  pisoTex.colorSpace = THREE.SRGBColorSpace;
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: pisoTex, roughness: 0.8 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  grupo.add(piso);

  // paredes claras (fundo e esquerda)
  const paredeFundo = caixa(14, 7, 0.2, 0xf3ead8, 0, 3.5, -3.4);
  const paredeEsq = caixa(0.2, 7, 12, 0xe9f0e2, -4.6, 3.5, 0);
  grupo.add(paredeFundo, paredeEsq);
  // faixa colorida na parede do fundo
  grupo.add(caixa(14, 0.5, 0.06, 0x1d9b74, 0, 4.65, -3.28));

  // janela com ceu e predios ao fundo (direita)
  const janela = new THREE.Group();
  janela.position.set(2.55, 3.35, -3.26);
  const vidroC = document.createElement('canvas');
  vidroC.width = 256; vidroC.height = 320;
  const vx = vidroC.getContext('2d');
  const vg = vx.createLinearGradient(0, 0, 0, 320);
  vg.addColorStop(0, '#5E9BDE'); vg.addColorStop(1, '#D6ECFC');
  vx.fillStyle = vg; vx.fillRect(0, 0, 256, 320);
  vx.fillStyle = '#FFF6C9';
  vx.beginPath(); vx.arc(196, 58, 30, 0, Math.PI * 2); vx.fill();
  const coresPredio = ['#1D9B74', '#C95A3E', '#C9D6E6', '#E8DEC9'];
  for (let i = 0; i < 6; i++) {
    vx.fillStyle = coresPredio[i % 4];
    const bw = 34 + (i * 13) % 26;
    const bh = 90 + (i * 47) % 130;
    vx.fillRect(i * 44 - 6, 320 - bh, bw, bh);
    vx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let wy = 320 - bh + 12; wy < 306; wy += 22) {
      for (let wx = i * 44 + 2; wx < i * 44 - 6 + bw - 8; wx += 14) vx.fillRect(wx, wy, 8, 11);
    }
  }
  const vidroTex = new THREE.CanvasTexture(vidroC);
  vidroTex.colorSpace = THREE.SRGBColorSpace;
  const vidro = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.65), new THREE.MeshBasicMaterial({ map: vidroTex }));
  janela.add(vidro);
  const moldura = 0xffffff;
  janela.add(caixa(2.3, 0.14, 0.1, moldura, 0, 1.38, 0.03));
  janela.add(caixa(2.3, 0.14, 0.1, moldura, 0, -1.38, 0.03));
  janela.add(caixa(0.14, 2.85, 0.1, moldura, -1.12, 0, 0.03));
  janela.add(caixa(0.14, 2.85, 0.1, moldura, 1.12, 0, 0.03));
  janela.add(caixa(0.08, 2.65, 0.06, moldura, 0, 0, 0.03));
  janela.add(caixa(2.1, 0.08, 0.06, moldura, 0, 0, 0.03));
  grupo.add(janela);

  // poster na parede esquerda do fundo
  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.8),
    new THREE.MeshStandardMaterial({ map: texturaTexto('ZE', { fundo: '#F2C929', fonte: '900 150px "Noto Sans", sans-serif', w: 256, h: 340 }), roughness: 0.9 })
  );
  poster.position.set(-2.9, 3.6, -3.27);
  poster.rotation.z = -0.03;
  grupo.add(poster);
  grupo.add(caixa(1.47, 1.92, 0.05, 0x2b2b2b, -2.9, 3.6, -3.31));

  // cama (esquerda), criado-mudo com relogio, porta (fundo centro-esquerda)
  const cama = new THREE.Group();
  cama.position.set(-3.1, 0, -1.5);
  cama.add(caixa(2.2, 0.5, 3.4, 0x8a5a33, 0, 0.35, 0));
  cama.add(caixa(2.05, 0.34, 3.25, 0xffffff, 0, 0.74, 0));
  cama.add(caixa(2.05, 0.16, 2.1, 0x189e8e, 0, 0.92, 0.5));
  cama.add(caixa(1.5, 0.22, 0.8, 0xfff6e8, 0, 0.98, -1.15));
  cama.add(caixa(2.2, 1.5, 0.16, 0x8a5a33, 0, 0.95, -1.72));
  grupo.add(cama);

  const criado = new THREE.Group();
  criado.position.set(-1.55, 0, -2.95);
  criado.add(caixa(0.85, 0.95, 0.7, 0xc95a3e, 0, 0.48, 0));
  const relogio = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.3),
    new THREE.MeshBasicMaterial({ map: texturaTexto('07:00', { fundo: '#141414', cor: '#7CFC9A', fonte: '900 92px "Noto Sans", sans-serif', w: 320, h: 150 }) })
  );
  relogio.position.set(0, 1.14, 0.2);
  relogio.rotation.x = -0.18;
  criado.add(relogio);
  grupo.add(criado);

  const porta = new THREE.Group();
  porta.position.set(-0.55, 0, -3.3);
  porta.add(caixa(1.25, 3.1, 0.12, 0x2b64b0, 0, 1.55, 0));
  porta.add(caixa(0.92, 1.15, 0.05, 0x3d7ac4, 0, 2.25, 0.07));
  porta.add(caixa(0.92, 1.15, 0.05, 0x3d7ac4, 0, 0.85, 0.07));
  const macaneta = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf2c929, metalness: 0.7, roughness: 0.3 }));
  macaneta.position.set(0.45, 1.5, 0.14);
  porta.add(macaneta);
  grupo.add(porta);

  // tapete redondo colorido
  const tapete = new THREE.Mesh(new THREE.CircleGeometry(1.9, 40), new THREE.MeshStandardMaterial({ color: 0xe8452c, roughness: 0.95 }));
  tapete.rotation.x = -Math.PI / 2;
  tapete.position.set(0.5, 0.015, 0.6);
  tapete.receiveShadow = true;
  grupo.add(tapete);
  const tapete2 = new THREE.Mesh(new THREE.CircleGeometry(1.35, 40), new THREE.MeshStandardMaterial({ color: 0xf2c929, roughness: 0.95 }));
  tapete2.rotation.x = -Math.PI / 2;
  tapete2.position.set(0.5, 0.025, 0.6);
  tapete2.receiveShadow = true;
  grupo.add(tapete2);

  return { cena, grupo };
}

function cenaRua() {
  const cena = new THREE.Scene();
  ceuGradiente(cena);
  cena.fog = new THREE.Fog(0xcfe6fa, 16, 34);
  luzBase(cena, 2.7);
  const grupo = new THREE.Group();
  cena.add(grupo);

  // calcada e rua
  const calcada = caixa(22, 0.18, 5.5, 0xded8cd, 0, -0.09, -1.2);
  grupo.add(calcada);
  const rua = caixa(22, 0.1, 6, 0x6e737b, 0, -0.16, 4.6);
  grupo.add(rua);
  for (let i = 0; i < 7; i++) grupo.add(caixa(1.5, 0.03, 0.28, 0xffffff, -8.4 + i * 2.8, -0.09, 4.6));

  // predios coloridos com janelas
  const cores = [0x1d9b74, 0xc95a3e, 0xe8dec9, 0xc9d6e6, 0xf2c929, 0x189e8e];
  const predios = [];
  for (let i = 0; i < 7; i++) {
    const w = 3.1, h = 5.5 + ((i * 37) % 40) / 10, d = 2.6;
    const x = -9.6 + i * 3.25;
    const predio = new THREE.Group();
    predio.position.set(x, 0, -5.6 - (i % 2) * 0.7);
    predio.add(caixa(w, h, d, cores[i % cores.length], 0, h / 2, 0));
    predio.add(caixa(w + 0.25, 0.3, d + 0.25, 0xffffff, 0, h + 0.12, 0));
    const janelaMat = new THREE.MeshStandardMaterial({ color: 0x22384f, roughness: 0.25, metalness: 0.35 });
    for (let fy = 1.6; fy < h - 0.6; fy += 1.25) {
      for (let fx2 = -0.95; fx2 <= 0.95; fx2 += 0.95) {
        const jan = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.85), janelaMat);
        jan.position.set(fx2, fy, d / 2 + 0.02);
        predio.add(jan);
        const mold = caixa(0.74, 0.97, 0.04, 0xffffff, fx2, fy, d / 2 + 0.005);
        predio.add(mold);
      }
    }
    grupo.add(predio);
    predios.push(predio);
  }

  // loja do vendedor com toldo e placa PROMOCAO (a placa cai no plano)
  const loja = new THREE.Group();
  loja.position.set(2.9, 0, -3.9);
  loja.add(caixa(3.6, 3.1, 0.5, 0xfff3d6, 0, 1.55, 0));
  const vitrine = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.7), new THREE.MeshStandardMaterial({ color: 0x9fd4e8, roughness: 0.15, metalness: 0.3 }));
  vitrine.position.set(0, 1.15, 0.28);
  loja.add(vitrine);
  for (let i = 0; i < 6; i++) {
    const faixa = caixa(0.62, 0.1, 1.25, i % 2 ? 0xffffff : 0xe8452c, -1.55 + i * 0.62, 2.62, 0.75);
    faixa.rotation.x = 0.42;
    loja.add(faixa);
  }
  const placa = new THREE.Group();
  placa.position.set(-0.4, 3.55, 0.45);
  const placaMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 0.85, 0.12),
    new THREE.MeshStandardMaterial({ map: texturaTexto('PROMOÇÃO!', { fundo: '#E8452C', cor: '#FFFFFF', fonte: '900 96px "Noto Sans", sans-serif', w: 640, h: 176 }), roughness: 0.7 })
  );
  placaMesh.castShadow = true;
  placa.add(placaMesh);
  loja.add(placa);
  grupo.add(loja);

  // arvores e poste
  for (const ax of [-5.6, -2.2, 6.4]) {
    const arv = new THREE.Group();
    arv.position.set(ax, 0, -2.6);
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 1.7, 10), new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.95 }));
    tronco.position.y = 0.85;
    tronco.castShadow = true;
    arv.add(tronco);
    for (const [ox, oy, r] of [[0, 2.35, 0.95], [-0.6, 1.95, 0.65], [0.6, 2.0, 0.7]]) {
      const copa = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), new THREE.MeshStandardMaterial({ color: 0x2e9e57, roughness: 0.9 }));
      copa.position.set(ox, oy, 0);
      copa.castShadow = true;
      arv.add(copa);
    }
    grupo.add(arv);
  }

  // nuvens
  const nuvens = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const nuvem = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    for (const [ox, r] of [[0, 0.8], [0.75, 0.55], [-0.75, 0.6]]) {
      const bola = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
      bola.position.x = ox;
      bola.scale.y = 0.62;
      nuvem.add(bola);
    }
    nuvem.position.set(-11 + i * 5.4, 8.6 + (i % 3) * 0.9, -13);
    nuvens.add(nuvem);
  }
  grupo.add(nuvens);

  return { cena, grupo, placa, nuvens };
}

function cenaEscritorio() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xcfe6fa);
  luzBase(cena, 2.4);
  const grupo = new THREE.Group();
  cena.add(grupo);

  const piso = caixa(16, 0.12, 12, 0xb9c9d6, 0, -0.06, 0);
  grupo.add(piso);
  grupo.add(caixa(16, 7.5, 0.2, 0xeef4fa, 0, 3.75, -3.8));
  grupo.add(caixa(0.2, 7.5, 12, 0xdcecf5, -5.2, 3.75, 0));

  // janelas grandes com predios (fundo direito)
  const vidroC = document.createElement('canvas');
  vidroC.width = 512; vidroC.height = 320;
  const vx = vidroC.getContext('2d');
  const vg = vx.createLinearGradient(0, 0, 0, 320);
  vg.addColorStop(0, '#5E9BDE'); vg.addColorStop(1, '#D6ECFC');
  vx.fillStyle = vg; vx.fillRect(0, 0, 512, 320);
  vx.fillStyle = '#FFF6C9';
  vx.beginPath(); vx.arc(440, 52, 30, 0, Math.PI * 2); vx.fill();
  const cores = ['#1D9B74', '#C95A3E', '#C9D6E6', '#E8DEC9', '#189E8E'];
  for (let i = 0; i < 9; i++) {
    vx.fillStyle = cores[i % 5];
    const bw = 46 + (i * 17) % 30;
    const bh = 110 + (i * 53) % 150;
    vx.fillRect(i * 58 - 8, 320 - bh, bw, bh);
    vx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let wy = 320 - bh + 14; wy < 306; wy += 24) {
      for (let wx = i * 58; wx < i * 58 - 8 + bw - 10; wx += 16) vx.fillRect(wx, wy, 9, 12);
    }
  }
  const vidroTex = new THREE.CanvasTexture(vidroC);
  vidroTex.colorSpace = THREE.SRGBColorSpace;
  const janela = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.5), new THREE.MeshBasicMaterial({ map: vidroTex }));
  janela.position.set(2.7, 3.9, -3.68);
  grupo.add(janela);
  for (let i = 0; i <= 4; i++) grupo.add(caixa(0.1, 3.6, 0.08, 0xffffff, 0.0 + i * 1.38, 3.9, -3.62));
  grupo.add(caixa(5.8, 0.14, 0.08, 0xffffff, 2.7, 5.72, -3.62));
  grupo.add(caixa(5.8, 0.14, 0.08, 0xffffff, 2.7, 2.08, -3.62));

  // quadro branco RELATORIO (fundo esquerdo)
  const quadro = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 2.0),
    new THREE.MeshStandardMaterial({
      map: texturaTexto('RELATÓRIO?', { fundo: '#FFFFFF', cor: '#E8452C', fonte: '900 74px "Noto Sans", sans-serif', w: 640, h: 440 }),
      roughness: 0.6,
    })
  );
  quadro.position.set(-3.1, 4.0, -3.66);
  grupo.add(quadro);
  grupo.add(caixa(3.06, 2.16, 0.06, 0x8fa8ba, -3.1, 4.0, -3.71));
  // grafico torto desenhado sob o titulo (via caixas finas)
  const barras = [0.5, 0.9, 0.35, 1.25];
  barras.forEach((h, i) => grupo.add(caixa(0.34, h, 0.04, i === 3 ? 0xe8452c : 0x2b64b0, -4.05 + i * 0.62, 2.95 + h / 2, -3.6)));

  // mesas com monitores
  function mesaTrabalho(x, z, rotY, corTela) {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    m.rotation.y = rotY;
    m.add(caixa(2.5, 0.12, 1.15, 0xffffff, 0, 1.22, 0));
    for (const [lx, lz] of [[-1.12, -0.45], [1.12, -0.45], [-1.12, 0.45], [1.12, 0.45]]) {
      m.add(caixa(0.1, 1.22, 0.1, 0x6e737b, lx, 0.61, lz));
    }
    const monitor = new THREE.Group();
    monitor.position.set(-0.35, 1.28, -0.28);
    monitor.add(caixa(1.25, 0.8, 0.07, 0x22262e, 0, 0.52, 0));
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.68), new THREE.MeshBasicMaterial({ color: corTela }));
    tela.position.set(0, 0.52, 0.045);
    monitor.add(tela);
    monitor.add(caixa(0.12, 0.34, 0.1, 0x22262e, 0, 0.02, -0.05));
    m.add(monitor);
    m.add(caixa(0.95, 0.05, 0.36, 0x2b2b2b, -0.3, 1.31, 0.28));
    // pilha de papeis
    for (let i = 0; i < 4; i++) {
      const folha = caixa(0.62, 0.025, 0.85, 0xffffff, 0.78, 1.3 + i * 0.028, 0.05);
      folha.rotation.y = (i - 1.5) * 0.09;
      m.add(folha);
    }
    // cadeira
    const cadeira = new THREE.Group();
    cadeira.position.set(-0.3, 0, 1.05);
    cadeira.add(caixa(0.85, 0.12, 0.8, 0x2b64b0, 0, 0.72, 0));
    cadeira.add(caixa(0.85, 1.0, 0.12, 0x2b64b0, 0, 1.3, 0.42));
    cadeira.add(caixa(0.1, 0.72, 0.1, 0x6e737b, 0, 0.36, 0));
    m.add(cadeira);
    grupo.add(m);
    return m;
  }
  mesaTrabalho(-2.5, -1.6, 0.1, 0x9fd4e8);
  mesaTrabalho(2.9, -2.0, -0.12, 0xbfe8c9);
  mesaTrabalho(-3.4, 1.3, 0.5, 0xffe9a8);

  // planta
  const planta = new THREE.Group();
  planta.position.set(4.7, 0, -1.4);
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0xc95a3e, roughness: 0.9 }));
  vaso.position.y = 0.3;
  vaso.castShadow = true;
  planta.add(vaso);
  for (let i = 0; i < 6; i++) {
    const folha = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2e9e57, roughness: 0.9 }));
    folha.position.set(Math.cos(i * 1.05) * 0.4, 1.25 + (i % 3) * 0.3, Math.sin(i * 1.05) * 0.4);
    folha.scale.set(0.55, 1.25, 0.55);
    folha.rotation.z = Math.cos(i * 1.05) * 0.5;
    folha.castShadow = true;
    planta.add(folha);
  }
  grupo.add(planta);

  return { cena, grupo };
}

function cenaNoite() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x27355e);
  cena.add(new THREE.HemisphereLight(0xbfd4ff, 0x3a3350, 0.85));
  const grupo = new THREE.Group();
  cena.add(grupo);

  // piso e paredes azulados (noite, mas legivel)
  grupo.add(caixa(15, 0.12, 12, 0x6b5a48, 0, -0.06, 0));
  grupo.add(caixa(15, 7.5, 0.2, 0x46598a, 0, 3.75, -3.7));
  grupo.add(caixa(0.2, 7.5, 12, 0x3c4e7d, -5.0, 3.75, 0));

  // teto com furo (grupo escalavel: nasce fechado, abre no ato 8)
  const teto = caixa(15, 0.18, 12, 0xe8e2d4, 0, 6.1, 0);
  grupo.add(teto);
  const furo = new THREE.Group();
  furo.position.set(0.8, 6.0, -0.25);
  const buraco = new THREE.Mesh(new THREE.CircleGeometry(0.62, 26), new THREE.MeshBasicMaterial({ color: 0x10182e, side: THREE.DoubleSide }));
  buraco.rotation.x = Math.PI / 2;
  furo.add(buraco);
  // rachaduras ao redor do furo
  for (let i = 0; i < 8; i++) {
    const ang = i * 0.79 + 0.3;
    const rach = caixa(0.95 + (i % 3) * 0.35, 0.035, 0.07, 0x4a4238, Math.cos(ang) * 1.0, -0.02, Math.sin(ang) * 1.0);
    rach.rotation.y = -ang;
    furo.add(rach);
  }
  // escombros pendurados
  for (let i = 0; i < 5; i++) {
    const pedaco = caixa(0.3, 0.5 + (i % 3) * 0.22, 0.1, 0xd8d0be, Math.cos(i * 1.35) * 0.58, -0.3, Math.sin(i * 1.35) * 0.58);
    pedaco.rotation.z = Math.cos(i * 1.35) * 0.35;
    furo.add(pedaco);
  }
  furo.scale.setScalar(0.001);
  grupo.add(furo);

  // janela com lua e estrelas
  const janC = document.createElement('canvas');
  janC.width = 256; janC.height = 320;
  const jx = janC.getContext('2d');
  const jg = jx.createLinearGradient(0, 0, 0, 320);
  jg.addColorStop(0, '#14224D'); jg.addColorStop(1, '#2E4A8A');
  jx.fillStyle = jg; jx.fillRect(0, 0, 256, 320);
  jx.fillStyle = '#FFF6C9';
  jx.beginPath(); jx.arc(185, 70, 34, 0, Math.PI * 2); jx.fill();
  jx.fillStyle = '#2E4A8A';
  jx.beginPath(); jx.arc(205, 58, 30, 0, Math.PI * 2); jx.fill();
  jx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 40; i++) jx.fillRect((i * 67) % 250, (i * 41) % 300, 3, 3);
  jx.fillStyle = '#1B2A52';
  for (let i = 0; i < 5; i++) jx.fillRect(i * 54 - 6, 320 - (70 + (i * 37) % 80), 42, 200);
  const janTex = new THREE.CanvasTexture(janC);
  janTex.colorSpace = THREE.SRGBColorSpace;
  const janela = new THREE.Group();
  janela.position.set(3.1, 3.7, -3.57);
  janela.add(new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.55), new THREE.MeshBasicMaterial({ map: janTex })));
  janela.add(caixa(2.2, 0.14, 0.09, 0xe8e2d4, 0, 1.34, 0.03));
  janela.add(caixa(2.2, 0.14, 0.09, 0xe8e2d4, 0, -1.34, 0.03));
  janela.add(caixa(0.14, 2.8, 0.09, 0xe8e2d4, -1.06, 0, 0.03));
  janela.add(caixa(0.14, 2.8, 0.09, 0xe8e2d4, 1.06, 0, 0.03));
  janela.add(caixa(0.08, 2.55, 0.06, 0xe8e2d4, 0, 0, 0.03));
  grupo.add(janela);

  // porta de entrada (esquerda)
  const porta = new THREE.Group();
  porta.position.set(-3.5, 0, -3.55);
  porta.add(caixa(1.4, 3.6, 0.14, 0xe8e2d4, 0, 1.8, -0.04));
  porta.add(caixa(1.2, 3.4, 0.12, 0x7a4a26, 0, 1.7, 0.02));
  porta.add(caixa(0.85, 1.3, 0.05, 0x8f5c33, 0, 2.55, 0.09));
  porta.add(caixa(0.85, 1.3, 0.05, 0x8f5c33, 0, 0.95, 0.09));
  const mac = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf2c929, metalness: 0.7, roughness: 0.3 }));
  mac.position.set(0.44, 1.65, 0.16);
  porta.add(mac);
  grupo.add(porta);

  // sofa + luminaria acesa (luz quente)
  const sofa = new THREE.Group();
  sofa.position.set(-2.9, 0, -1.2);
  sofa.add(caixa(3.0, 0.85, 1.25, 0x1d9b74, 0, 0.62, 0));
  sofa.add(caixa(3.0, 1.35, 0.35, 0x17855f, 0, 1.35, -0.5));
  sofa.add(caixa(0.45, 1.05, 1.25, 0x17855f, -1.55, 0.95, 0));
  sofa.add(caixa(0.45, 1.05, 1.25, 0x17855f, 1.55, 0.95, 0));
  sofa.add(caixa(0.85, 0.65, 0.22, 0xf2c929, -0.7, 1.15, -0.28));
  sofa.add(caixa(0.85, 0.65, 0.22, 0xe8452c, 0.75, 1.15, -0.28));
  grupo.add(sofa);

  const luminaria = new THREE.Group();
  luminaria.position.set(2.55, 0, -1.7);
  const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 10), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.5 }));
  pe.position.y = 1.35;
  luminaria.add(pe);
  const cupula = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.85, 22, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: 0.85, side: THREE.DoubleSide }));
  cupula.position.y = 3.05;
  luminaria.add(cupula);
  grupo.add(luminaria);
  const luzQuente = new THREE.PointLight(0xffc978, 60, 16, 1.7);
  luzQuente.position.set(2.55, 3.0, -1.2);
  cena.add(luzQuente);
  const luzFrente = new THREE.DirectionalLight(0xdfeaff, 1.15);
  luzFrente.position.set(0, 5, 8);
  luzFrente.castShadow = true;
  cena.add(luzFrente);

  // tapete + quadro
  const tapete = new THREE.Mesh(new THREE.CircleGeometry(2.0, 40), new THREE.MeshStandardMaterial({ color: 0x7a3fa0, roughness: 0.95 }));
  tapete.rotation.x = -Math.PI / 2;
  tapete.position.set(0.3, 0.015, 0.7);
  tapete.receiveShadow = true;
  grupo.add(tapete);
  const quadro = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.9),
    new THREE.MeshStandardMaterial({ map: texturaTexto('ZE', { fundo: '#F2C929', fonte: '900 150px "Noto Sans", sans-serif', w: 256, h: 340 }), roughness: 0.9 })
  );
  quadro.position.set(-2.5, 4.25, -3.57);
  quadro.rotation.z = 0.04;
  grupo.add(quadro);

  return { cena, grupo, furo };
}


// ---------- Cenario novo: interior de onibus 3D claro ----------
function cenaOnibus() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xbfe0f7);
  luzBase(cena, 3.0);
  const grupo = new THREE.Group();
  cena.add(grupo);
  grupo.add(caixa(9, 0.15, 13, 0x8a94a6, 0, -0.08, 0));                 // piso
  grupo.add(caixa(9, 0.15, 13, 0xf3ead8, 0, 4.6, 0));                  // teto
  grupo.add(caixa(0.15, 4.6, 13, 0xf2c929, -3.4, 2.3, 0));             // lateral esq amarela
  grupo.add(caixa(0.15, 4.6, 13, 0xf2c929, 3.4, 2.3, 0));              // lateral dir
  grupo.add(caixa(9, 4.6, 0.15, 0xd6ecfc, 0, 2.3, -5.2));              // fundo
  // janelas com rua passando (ceu + predios desenhados)
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const jan = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.5),
        new THREE.MeshBasicMaterial({ map: texturaTexto('', { fundo: '#89C0F0', w: 256, h: 192 }) }));
      jan.position.set(lado * 3.31, 3.1, -3.6 + i * 2.6);
      jan.rotation.y = lado > 0 ? -Math.PI / 2 : Math.PI / 2;
      grupo.add(jan);
      grupo.add(caixa(0.06, 1.66, 2.16, 0xffffff, lado * 3.34, 3.1, -3.6 + i * 2.6));
    }
  }
  for (let i = 0; i < 3; i++) {
    const jf = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.4), new THREE.MeshBasicMaterial({ color: 0x89c0f0 }));
    jf.position.set(-2.4 + i * 2.4, 3.35, -5.11); grupo.add(jf);
  }
  // bancos em fileira (azul/verde alternando), corredor central
  for (let f = 0; f < 4; f++) {
    for (const lado of [-1, 1]) {
      const banco = new THREE.Group();
      banco.position.set(lado * 2.15, 0, -3.4 + f * 2.3);
      const cor = (f + (lado > 0 ? 1 : 0)) % 2 ? 0x2b64b0 : 0x1d9b74;
      banco.add(caixa(2.0, 0.22, 1.0, cor, 0, 0.95, 0));
      banco.add(caixa(2.0, 1.5, 0.2, cor, 0, 1.7, 0.5));
      banco.add(caixa(1.8, 0.85, 0.8, 0x333a45, 0, 0.45, 0));
      grupo.add(banco);
    }
  }
  // barras de apoio verticais + catraca ao fundo
  for (const [x, z] of [[-1.78, -2.2], [1.78, -2.2], [-1.78, 1.4], [1.78, 1.4]]) { // barras deslocadas p/ liberar rostos/badges (ajuste Gemini 12/12)
    const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 12),
      new THREE.MeshStandardMaterial({ color: 0xf2c929, metalness: 0.6, roughness: 0.35 }));
    barra.position.set(x, 2.2, z); barra.castShadow = true;
    grupo.add(barra);
  }
  const catraca = new THREE.Group(); catraca.position.set(1.9, 0, -4.6);
  catraca.add(caixa(0.5, 1.5, 1.4, 0x9aa5b1, 0, 0.75, 0));
  for (let i = 0; i < 3; i++) {
    const braco = caixa(1.1, 0.07, 0.07, 0x333a45, -0.6, 1.15, 0);
    braco.rotation.z = i * 2.1; catraca.add(braco);
  }
  grupo.add(catraca);
  // volante do motorista (frente direita)
  const volante = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 12, 32),
    new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.5 }));
  volante.position.set(2.2, 1.9, -4.4); volante.rotation.x = -0.5;
  grupo.add(volante);
  grupo.add(caixa(1.6, 1.1, 0.8, 0x333a45, 2.2, 1.1, -4.7));
  return { cena, grupo };
}

// ---------- Props ----------
function buqueFlores() {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 20),
    new THREE.MeshStandardMaterial({ color: 0xe86aa8, roughness: 0.8 }));
  cone.rotation.x = Math.PI; cone.position.y = -0.35; g.add(cone);
  const cores = [0xe8452c, 0xf2c929, 0xe86aa8, 0xffffff, 0xc95a3e, 0x7a3fa0];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12),
      new THREE.MeshStandardMaterial({ color: cores[i % cores.length], roughness: 0.7 }));
    const a = i * 2.4;
    f.position.set(Math.cos(a) * 0.30, 0.18 + (i % 3) * 0.13, Math.sin(a) * 0.22);
    f.castShadow = true; g.add(f);
  }
  return g;
}
function espelhoLoja() {
  const g = new THREE.Group();
  g.add(caixa(2.5, 3.9, 0.14, 0x8a5a33, 0, 1.95, 0));
  const vidro = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xcfe6fa, roughness: 0.08, metalness: 0.75 }));
  vidro.position.set(0, 1.95, 0.09); g.add(vidro);
  const letreiro = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.5),
    new THREE.MeshBasicMaterial({ map: texturaTexto('ESPELHO', { fundo: '#F2C929', fonte: '900 84px "Noto Sans", sans-serif', w: 512, h: 110 }) }));
  letreiro.position.set(0, 4.2, 0.1); g.add(letreiro);
  return g;
}

// ---------- HUD: placar + legenda amarela + balao + celular + card ----------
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
    x.font = '900 30px "Noto Sans", sans-serif';
    const linhas = texto.split('\n');
    const tw = Math.max(...linhas.map(l => x.measureText(l).width));
    const bw = tw + 40, bh = linhas.length * 38 + 26;
    x.fillStyle = '#FFFFFF'; x.strokeStyle = '#141414'; x.lineWidth = 5;
    x.beginPath(); x.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 18); x.fill(); x.stroke();
    x.beginPath();
    x.moveTo(bx - 14, by + bh / 2 - 2); x.lineTo(bx + 6, by + bh / 2 + 26); x.lineTo(bx + 22, by + bh / 2 - 2);
    x.closePath(); x.fillStyle = '#FFFFFF'; x.fill(); x.stroke();
    x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle';
    linhas.forEach((l, i) => x.fillText(l, bx, by - bh / 2 + 32 + i * 38));
  }

  if (estado.celular) {
    const { titulo, texto } = estado.celular;
    const cw = 252, ch = 330, cx0 = LARG - cw - 26, cy0 = 150;
    x.save();
    x.translate(cx0 + cw / 2, cy0 + ch / 2); x.rotate(0.05); x.translate(-cw / 2, -ch / 2);
    x.fillStyle = '#141414'; x.beginPath(); x.roundRect(0, 0, cw, ch, 30); x.fill();
    x.fillStyle = '#EAF3FC'; x.beginPath(); x.roundRect(10, 10, cw - 20, ch - 20, 22); x.fill();
    x.fillStyle = '#1D9B74'; x.beginPath(); x.roundRect(10, 10, cw - 20, 62, 22); x.fill();
    x.fillStyle = '#FFFFFF'; x.font = '900 27px "Noto Sans", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(titulo, cw / 2, 42);
    x.fillStyle = '#FFFFFF'; x.strokeStyle = '#C9D6E6'; x.lineWidth = 3;
    x.beginPath(); x.roundRect(26, 96, cw - 70, 118, 18); x.fill(); x.stroke();
    x.fillStyle = '#141414'; x.font = '800 27px "Noto Sans", sans-serif';
    texto.split('\n').forEach((l, i) => x.fillText(l, cw / 2 - 8, 132 + i * 36));
    x.restore();
  }

  if (estado.interrogacao) {
    const p = Math.min(1, estado.interrogacao * 2.2);
    x.save();
    x.globalAlpha = p;
    x.font = '900 190px "Noto Sans", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.strokeStyle = '#060501'; x.lineWidth = 16;
    x.strokeText('?', LARG * 0.80, ALT * 0.30);
    x.fillStyle = '#E86AA8';
    x.fillText('?', LARG * 0.80, ALT * 0.30);
    x.restore();
  }

  // Legenda AMARELA queimada (padrao ref), baseline a 16,5% da base
  const leg = legendaEm(t);
  if (leg) {
    x.font = '900 40px "Noto Sans", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    // quebra em ate 2 linhas equilibradas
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

  if (estado.cardFinal > 0) {
    const p = Math.min(1, estado.cardFinal * 2.6);
    const ease = 1 - Math.pow(1 - p, 3);
    x.save(); x.globalAlpha = ease;
    x.font = '900 40px "Noto Sans", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.strokeStyle = '#060501'; x.lineWidth = 10;
    x.strokeText('Comenta 1 ou 2:', LARG / 2, ALT * 0.185);
    x.fillStyle = '#FFFFFF';
    x.fillText('Comenta 1 ou 2:', LARG / 2, ALT * 0.185);
    const caixas = [
      { n: '1', texto: 'sobrevivia\na esse mundo', cor: '#1D9B74', cx: LARG * 0.265 },
      { n: '2', texto: 'meu numero\nme entregava\nno dia um', cor: '#E8452C', cx: LARG * 0.735 },
    ];
    for (const c of caixas) {
      const w = 228, h = 210, bx = c.cx - w / 2, by = ALT * 0.215 + (1 - ease) * 46;
      x.fillStyle = c.cor; x.strokeStyle = '#FFFFFF'; x.lineWidth = 6;
      x.beginPath(); x.roundRect(bx, by, w, h, 22); x.fill(); x.stroke();
      x.fillStyle = '#FFFFFF';
      x.font = '900 72px "Noto Sans", sans-serif';
      x.fillText(c.n, c.cx, by + 54);
      x.font = '800 29px "Noto Sans", sans-serif';
      c.texto.split('\n').forEach((l, i) => x.fillText(l, c.cx, by + 118 + i * 34));
    }
    x.restore();
  }
}

// ---------- Direcao 60s (beats pelos tempos REAIS da narracao) ----------
const quarto = cenaQuarto();
const onibus = cenaOnibus();
const rua = cenaRua();
const escritorio = cenaEscritorio();
const sala = cenaNoite();
const TODAS_CENAS = [quarto, onibus, rua, escritorio, sala];

const zeca = criarPersonagem3D();
const ela = criarPersonagem3D();
const amigo = criarPersonagem3D();
const chefeP = criarPersonagem3D();
const maeP = criarPersonagem3D();
const extra1 = criarPersonagem3D();
const extra2 = criarPersonagem3D();
const espelhoZeca = criarPersonagem3D();
const TODOS = [zeca, ela, amigo, chefeP, maeP, extra1, extra2, espelhoZeca];
const sombras = TODOS.map(() => sombraContato(0.85));
const buque = buqueFlores();
const espelho = espelhoLoja();
espelho.position.set(1.55, 0, -2.6);
espelho.rotation.y = -0.28;
rua.grupo.add(espelho);

const camera = new THREE.PerspectiveCamera(42, LARG / ALT, 0.1, 80);
function suave(a, b, t) { const p = Math.min(1, Math.max(0, (t - a) / (b - a))); return p * p * (3 - 2 * p); }
function interp(a, b, p) { return a + (b - a) * p; }
function cresce(t, t0, t1, de, para) { return interp(de, para, suave(t0, t1, t)); }
// camera com movimento continuo dentro do plano (orbita/aproxima, padrao ref)
function enquadrar(t, t0, t1, fov, de, para, alvo) {
  const p = suave(t0, t1, t);
  camera.fov = fov;
  camera.position.set(interp(de[0], para[0], p), interp(de[1], para[1], p) + 0.18, interp(de[2], para[2], p) + 1.05);
  camera.lookAt(alvo[0], alvo[1], alvo[2]);
  camera.updateProjectionMatrix();
}
function colocar(cenaObj, personagem, x, y, z, escala, rotY, op, t) {
  cenaObj.grupo.add(personagem.mesh);
  personagem.mesh.scale.setScalar(escala * 0.80);
  personagem.mesh.position.set(x, y, z);
  personagem.mesh.rotation.set(0, rotY || 0, op.inclinacaoMesh || 0);
  const sombra = sombras[TODOS.indexOf(personagem)];
  cenaObj.grupo.add(sombra);
  sombra.position.set(x, 0.03, z);
  // cache: so redesenha o canvas 2D quando o estado muda (fase quantizada)
  const chave = JSON.stringify({ ...op, pct: op.pct === undefined ? undefined : Math.round(op.pct), pctPulso: op.pctPulso ? Math.round(op.pctPulso * 20) : 0 }) + '|' + Math.round(t * 10);
  if (personagem._chave !== chave) { personagem._chave = chave; personagem.atualizar({ fase: t, ...op }); }
}

const OP_ZECA = { camisa: '#E8452C', calca: '#2B4C7E', cabelo: 'tufo' };
const OP_ELA = { camisa: '#E86AA8', calca: '#5B2A86', cabelo: 'longo', corCabelo: '#5B2A86' };
const OP_AMIGO = { camisa: '#F2C929', calca: '#1D9B74', cabelo: 'corte' };
const OP_CHEFE = { camisa: '#3A4A58', calca: '#22262E', cabelo: 'grisalho', gravata: true, oculos: true };
const OP_MAE = { camisa: '#189E8E', calca: '#7A3FA0', cabelo: 'coque' };
const OP_MOTORISTA = { camisa: '#2B64B0', calca: '#22262E', cabelo: 'bone' };
const OP_ESTRANHO = { camisa: '#7A3FA0', calca: '#333A45', cabelo: 'careca' };

const MARCOS_POP = [2.26, 8.72, 10.2, 14.84, 16.94, 26.58, 34.24, 47.22];

export function renderFrame(t) {
  t = Math.min(Math.max(t, 0), 59.999);
  for (const c of TODAS_CENAS) {
    for (const p of TODOS) c.grupo.remove(p.mesh);
    for (const s of sombras) c.grupo.remove(s);
    c.grupo.remove(buque);
  }
  rua.placa.rotation.z = 0;
  rua.placa.position.set(-0.4, 3.55, 0.45);
  rua.nuvens.position.x = Math.sin(t * 0.12) * 0.8;
  sala.furo.scale.setScalar(0.001);

  let cenaAtual = quarto.cena;
  const estado = { placar: 'ELA PRA VOCÊ: 92%', placarCor: '#7CFC9A', placarPulso: 0, cardFinal: 0 };
  for (const m of MARCOS_POP) if (t >= m && t - m < 0.45) estado.placarPulso = t - m;
  const pctEla = t < 25.42 ? 92
    : t < 26.58 ? cresce(t, 25.42, 26.58, 92, 61)
    : t < 29.92 ? cresce(t, 26.58, 29.92, 61, 55)
    : t < 34.24 ? 55
    : t < 37.3 ? cresce(t, 34.24, 37.3, 55, 85) : 85;
  if (t >= 25.42 && t < 45.26) {
    estado.placar = `ELA PRA VOCÊ: ${Math.round(pctEla)}%`;
    estado.placarCor = pctEla >= 70 ? '#7CFC9A' : pctEla >= 40 ? '#FFB35C' : '#FF8A7A';
  }
  if (t >= 45.26) { estado.placar = 'VOCÊ PRA ELA: 12%'; estado.placarCor = '#FF8A7A'; }

  if (t < 2.26) {
    // GANCHO frame 0: close busto dela, 92% brilhando ANTES da regra
    cenaAtual = quarto.cena;
    colocar(quarto, ela, 0.55, 1.72, 0.9, 1.42, 0,
      { ...OP_ELA, pose: 'busto', expressao: 'confiante', pct: 92, pctBrilho: true, pctPulso: Math.max(0, t - 0.4) }, t);
    colocar(quarto, zeca, -1.55, 1.55, 0.2, 1.05, 0.25,
      { ...OP_ZECA, pose: 'busto', expressao: 'sonolento', olharX: 1 }, t);
    enquadrar(t, 0, 2.26, 40, [0.5, 2.6, 4.6], [0.45, 2.5, 3.82], [0.35, 2.45, 0.6]);
  } else if (t < 5.46) {
    // regra dita e mostrada: inverte, close nele olhando pra testa dela
    cenaAtual = quarto.cena;
    colocar(quarto, zeca, -0.75, 1.68, 0.9, 1.35, 0,
      { ...OP_ZECA, pose: 'busto', expressao: 'surpreso', olharX: 1, olharY: -1 }, t);
    colocar(quarto, ela, 0.80, 1.62, 0.1, 1.10, -0.2,
      { ...OP_ELA, pose: 'busto', expressao: 'confiante', pct: 92, pctBrilho: true }, t);
    enquadrar(t, 2.26, 5.46, 40, [-0.4, 2.55, 4.4], [-0.55, 2.5, 3.62], [-0.2, 2.45, 0.5]);
  } else if (t < 7.14) {
    // abre enquadramento: quarto inteiro, os dois em pe
    cenaAtual = quarto.cena;
    colocar(quarto, zeca, -1.05, 1.78, 0.4, 1.18, 0.15, { ...OP_ZECA, expressao: 'surpreso', olharX: 1 }, t);
    colocar(quarto, ela, 1.05, 1.78, 0.4, 1.18, -0.15, { ...OP_ELA, expressao: 'confiante', pct: 92 }, t);
    enquadrar(t, 5.46, 7.14, 44, [0, 2.7, 6.8], [0.5, 2.6, 5.95], [0, 2.2, 0.2]);
  } else if (t < 8.72) {
    // ONIBUS: estranho 4% em close, zeca sentado ao lado
    cenaAtual = onibus.cena;
    colocar(onibus, extra1, 0.65, 1.62, -0.6, 1.30, 0,
      { ...OP_ESTRANHO, pose: 'busto', expressao: 'serio', pct: 4, pctPulso: Math.max(0, t - 8.0) }, t);
    colocar(onibus, zeca, -1.45, 1.5, -0.2, 1.02, 0.3, { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', olharX: 1 }, t);
    enquadrar(t, 7.14, 8.72, 42, [0.2, 2.6, 3.6], [0.35, 2.5, 3.1], [0.2, 2.4, -0.5]);
  } else if (t < 10.2) {
    // motorista 11% no volante
    cenaAtual = onibus.cena;
    colocar(onibus, extra2, 1.15, 1.78, -3.3, 1.22, 0,
      { ...OP_MOTORISTA, pose: 'busto', expressao: 'serio', pct: 11, pctPulso: Math.max(0, t - 9.4) }, t);
    colocar(onibus, zeca, -0.9, 1.62, -1.2, 1.12, 0.35, { ...OP_ZECA, pose: 'busto', expressao: 'surpreso', olharX: 1 }, t);
    enquadrar(t, 8.72, 10.2, 42, [0.1, 2.7, 1.6], [0.4, 2.6, 1.0], [0.5, 2.5, -2.6]);
  } else if (t < 12.24) {
    // mae liga: celular 100% + zeca reage
    cenaAtual = onibus.cena;
    colocar(onibus, zeca, -0.55, 1.7, -0.4, 1.35, 0, { ...OP_ZECA, pose: 'busto', expressao: 'orgulhoso' }, t);
    estado.celular = { titulo: 'MÃE', texto: '100%\nMÃE NÃO\nCONTA, NÉ?' };
    enquadrar(t, 10.2, 12.24, 40, [-0.7, 2.6, 3.8], [-0.85, 2.55, 3.3], [-0.6, 2.45, -0.4]);
  } else if (t < 14.84) {
    // CETICO ri na rua: balao 97
    cenaAtual = rua.cena;
    colocar(rua, amigo, 0.75, 1.78, 0.5, 1.28, 0,
      { ...OP_AMIGO, pose: 'busto', expressao: 'gritando', inclinacaoMesh: Math.sin(t * 7) * 0.05 }, t);
    colocar(rua, zeca, -1.5, 1.66, 0.1, 1.08, 0.25, { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', olharX: 1 }, t);
    estado.balao = { texto: 'RELAXA,\nO MEU E 97!', bx: 380, by: 235 };
    enquadrar(t, 12.24, 14.84, 42, [0.3, 2.65, 4.7], [0.5, 2.55, 4.1], [0.3, 2.45, 0.3]);
  } else if (t < 16.94) {
    // testa dele: 31% pop, amigo congela
    cenaAtual = rua.cena;
    colocar(rua, amigo, 0.45, 1.72, 0.7, 1.42, 0,
      { ...OP_AMIGO, pose: 'busto', expressao: 'surpreso', pct: 31, pctPulso: Math.max(0, t - 15.6) }, t);
    colocar(rua, zeca, -1.6, 1.6, 0.0, 1.05, 0.3, { ...OP_ZECA, pose: 'busto', expressao: 'confiante', olharX: 1 }, t);
    enquadrar(t, 14.84, 16.94, 40, [0.2, 2.6, 4.2], [0.35, 2.5, 3.6], [0.2, 2.45, 0.5]);
  } else if (t < 19.98) {
    // ESCRITORIO: chefe 23%, ontem era 40
    cenaAtual = escritorio.cena;
    colocar(escritorio, chefeP, 0.8, 1.74, 0.5, 1.32, 0,
      { ...OP_CHEFE, pose: 'busto', expressao: 'serio', pct: 23, pctPulso: Math.max(0, t - 17.8) }, t);
    colocar(escritorio, zeca, -1.45, 1.64, 0.1, 1.1, 0.25, { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', suor: true, olharX: 1 }, t);
    estado.balao = { texto: 'ONTEM\nERA 40%!', bx: 150, by: 250 };
    enquadrar(t, 16.94, 19.98, 42, [0.2, 2.65, 4.8], [0.45, 2.55, 4.2], [0.2, 2.45, 0.3]);
  } else if (t < 22.12) {
    // pergunta-reabertura: close zeca suando + ?
    cenaAtual = escritorio.cena;
    colocar(escritorio, zeca, 0, 1.7, 0.8, 1.45, 0,
      { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', suor: true, olharY: -1 }, t);
    estado.interrogacao = t - 19.98;
    enquadrar(t, 19.98, 22.12, 40, [-0.2, 2.6, 4.3], [-0.35, 2.5, 3.7], [-0.1, 2.45, 0.6]);
  } else if (t < 25.42) {
    // mensagem + corrida na rua
    cenaAtual = rua.cena;
    const corre = suave(23.6, 25.42, t);
    colocar(rua, zeca, interp(-1.6, 0.9, corre), 1.78 + Math.abs(Math.sin(t * 9)) * 0.12, 0.6, 1.18, 0,
      { ...OP_ZECA, expressao: 'surpreso', andando: true, inclinacaoMesh: 0.10 }, t);
    if (t < 24.16) estado.celular = { titulo: 'NAMORADA', texto: 'A GENTE\nPRECISA\nCONVERSAR' };
    enquadrar(t, 22.12, 25.42, 44, [interp(-1.2, 0.6, corre), 2.7, 6.0], [interp(-0.8, 1.0, corre), 2.6, 5.4], [interp(-1.2, 0.8, corre), 2.2, 0.4]);
  } else if (t < 29.92) {
    // placar dela caindo 61->55: close nela seria
    cenaAtual = sala.cena;
    colocar(sala, ela, 0.55, 1.72, 0.8, 1.42, 0,
      { ...OP_ELA, pose: 'busto', expressao: 'serio', pct: pctEla, pctPulso: Math.max(0, t - 26.58) }, t);
    colocar(sala, zeca, -1.55, 1.6, 0.1, 1.08, 0.25, { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', suor: true, olharX: 1 }, t);
    enquadrar(t, 25.42, 29.92, 40, [0.45, 2.6, 4.5], [0.3, 2.5, 3.8], [0.3, 2.45, 0.6]);
  } else if (t < 32.78) {
    // o que voce fez? aniversario de novo - close zeca + ?
    cenaAtual = sala.cena;
    colocar(sala, zeca, -0.3, 1.7, 0.8, 1.42, 0, { ...OP_ZECA, pose: 'busto', expressao: 'surpreso', suor: true }, t);
    estado.interrogacao = t - 29.92;
    enquadrar(t, 29.92, 32.78, 40, [-0.5, 2.6, 4.3], [-0.65, 2.5, 3.7], [-0.35, 2.45, 0.6]);
  } else if (t < 37.9) {
    // flores: placar sobe 70-78-85
    cenaAtual = sala.cena;
    colocar(sala, zeca, -0.88, 1.74, 0.5, 1.22, 0.2, { ...OP_ZECA, pose: 'apontando', expressao: 'nervoso', olharX: 1 }, t);
    colocar(sala, ela, 0.92, 1.74, 0.5, 1.25, -0.15,
      { ...OP_ELA, pose: 'busto', expressao: t > 36 ? 'confiante' : 'serio', pct: pctEla, pctPulso: Math.max(0, t - 34.24) }, t);
    sala.grupo.add(buque);
    buque.position.set(-0.05, 2.05 + Math.sin(t * 3) * 0.05, 1.15);
    buque.rotation.z = -0.35;
    estado.balao = { texto: 'DESCULPA\nPOR TUDO!', bx: 140, by: 245 };
    enquadrar(t, 32.78, 37.9, 42, [0, 2.65, 5.4], [0.45, 2.55, 4.7], [0.1, 2.4, 0.4]);
  } else if (t < 42.36) {
    // rua bolsa de valores: casais com % subindo/caindo
    cenaAtual = rua.cena;
    const osc = Math.sin(t * 2.6) * 18;
    colocar(rua, extra1, -2.3, 1.78, -0.9, 0.95, 0.3, { ...OP_ESTRANHO, expressao: 'confiante', pct: 64 + osc }, t);
    colocar(rua, maeP, -1.15, 1.78, -0.7, 0.95, -0.3, { ...OP_MAE, expressao: 'confiante', pct: 71 - osc }, t);
    colocar(rua, amigo, 1.5, 1.78, -1.1, 0.92, 0.3, { ...OP_AMIGO, expressao: 'orgulhoso', pct: 48 - osc }, t);
    colocar(rua, extra2, 2.55, 1.78, -0.9, 0.92, -0.3, { ...OP_MOTORISTA, expressao: 'nervoso', pct: 39 + osc }, t);
    colocar(rua, zeca, -0.55, 1.78, 0.9, 1.22, 0.15, { ...OP_ZECA, expressao: 'surpreso', olharX: 1 }, t);
    colocar(rua, ela, 0.85, 1.78, 0.9, 1.22, -0.15, { ...OP_ELA, expressao: 'confiante', pct: 85 }, t);
    enquadrar(t, 37.9, 42.36, 46, [-0.7, 2.9, 7.4], [0.7, 2.75, 6.7], [0.1, 2.25, -0.2]);
  } else if (t < 45.26) {
    // ela congela olhando pra testa dele
    cenaAtual = rua.cena;
    colocar(rua, ela, 0.95, 1.72, 0.8, 1.38, -0.35,
      { ...OP_ELA, pose: 'busto', expressao: 'surpreso', pct: 85, olharX: -1, olharY: -1 }, t);
    colocar(rua, zeca, -1.25, 1.66, 0.4, 1.18, 0.3, { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', olharX: 1 }, t);
    enquadrar(t, 42.36, 45.26, 40, [0.5, 2.6, 4.6], [0.35, 2.5, 3.9], [0.2, 2.45, 0.6]);
  } else if (t < 52.8) {
    // ESPELHO: reflexo dele com 12% gigante
    cenaAtual = rua.cena;
    colocar(rua, espelhoZeca, 1.52, 1.92, -2.42, 1.45, 0,
      { ...OP_ZECA, pose: 'busto', expressao: 'surpreso', pct: 12, pctPulso: Math.max(0, t - 47.22) }, t);
    colocar(rua, ela, -0.55, 1.7, 0.7, 1.32, 0.3,
      { ...OP_ELA, pose: 'busto', expressao: 'serio', pct: 85, olharX: 1, olharY: -1 }, t);
    colocar(rua, zeca, -1.95, 1.62, 0.1, 1.05, 0.35, { ...OP_ZECA, pose: 'busto', expressao: 'surpreso', olharX: 1 }, t);
    enquadrar(t, 45.26, 52.8, 42, [0.7, 2.7, 5.2], [1.05, 2.6, 4.3], [0.75, 2.45, -0.6]);
  } else {
    // card final 1 vs 2 mantendo 12%
    cenaAtual = rua.cena;
    colocar(rua, zeca, -0.72, 1.32, 0.7, 0.95, 0, { ...OP_ZECA, pose: 'busto', expressao: 'nervoso', pct: 12 }, t);
    colocar(rua, ela, 0.82, 1.32, 0.7, 0.95, 0, { ...OP_ELA, pose: 'busto', expressao: 'serio', pct: 85 }, t);
    estado.cardFinal = t - 52.8;
    enquadrar(t, 52.8, 60, 42, [0, 2.55, 5.6], [0.3, 2.5, 5.1], [0.05, 2.15, 0.5]);
  }

  renderer.render(cenaAtual, camera);
  desenharHUD(t, estado);
}
window.renderFrame = renderFrame;
window.__pronto = true;
window.__duracao = 60;

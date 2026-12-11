// EP05 "E se seu nariz crescesse 10 cm a cada mentira?" - episodio completo 60s (8 atos).
// Padrao EP04: personagem 2D (CanvasTexture) sobre cenarios 3D claros Three.js,
// cortes de 1,8 a 2,2s, placar em area segura, legenda a 16,5% da base.
// Codigo original. Deterministico: tudo e funcao de t (segundos).
import * as THREE from 'three';
import { criarCanvasPersonagem, desenharPersonagem } from './characters_ep05.js';

// Resolucao via query (?w=1080&h=1920 no Turbo; padrao 540x960 preview).
// O HUD e desenhado em coordenadas-base 540x960 e escalado por ESCALA.
const _params = new URLSearchParams(window.location.search);
const LARG = Math.max(180, parseInt(_params.get('w') || '540', 10) || 540);
const ALT = Math.max(320, parseInt(_params.get('h') || '960', 10) || 960);
const ESCALA = LARG / 540;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(LARG, ALT);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const hud = document.createElement('canvas');
hud.width = LARG;
hud.height = ALT;
hud.style.cssText = `position:absolute;left:0;top:0;width:${LARG}px;height:${ALT}px;`;
document.body.appendChild(hud);
const hudCtx = hud.getContext('2d');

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

// ---------- Cenario 2: estudio de debate de TV 3D ----------
function cenaDebate() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x1b2a6b);
  cena.add(new THREE.HemisphereLight(0xd6e6ff, 0x2a2a4a, 0.9));
  const grupo = new THREE.Group();
  cena.add(grupo);

  // palco
  const palco = caixa(16, 0.3, 10, 0x27357e, 0, -0.15, -1);
  grupo.add(palco);
  const faixaPalco = caixa(16, 0.06, 0.5, 0xf2c929, 0, 0.03, 2.2);
  grupo.add(faixaPalco);

  // painel de fundo com aneis de luz
  const fundoC = document.createElement('canvas');
  fundoC.width = 1024; fundoC.height = 640;
  const fx = fundoC.getContext('2d');
  const fg = fx.createLinearGradient(0, 0, 0, 640);
  fg.addColorStop(0, '#24378F'); fg.addColorStop(1, '#101C4E');
  fx.fillStyle = fg; fx.fillRect(0, 0, 1024, 640);
  fx.strokeStyle = 'rgba(120,190,255,0.55)';
  for (let i = 0; i < 5; i++) {
    fx.lineWidth = 10 - i;
    fx.beginPath();
    fx.arc(512, 415, 120 + i * 62, 0, Math.PI * 2);
    fx.stroke();
  }
  fx.fillStyle = '#FFFFFF';
  fx.font = '900 92px "Noto Sans", sans-serif';
  fx.textAlign = 'center';
  fx.fillText('DEBATE', 512, 208);
  fx.fillStyle = '#F2C929';
  fx.font = '900 54px "Noto Sans", sans-serif';
  fx.fillText('AO VIVO', 512, 268);
  const fundoTex = new THREE.CanvasTexture(fundoC);
  fundoTex.colorSpace = THREE.SRGBColorSpace;
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(15, 9.4), new THREE.MeshBasicMaterial({ map: fundoTex }));
  fundo.position.set(0, 3.0, -5.2);
  grupo.add(fundo);

  // bancada curva (caixas em arco) + frente iluminada
  for (let i = -2; i <= 2; i++) {
    const seg = caixa(2.5, 1.25, 0.9, 0xe8ecf5, i * 2.45, 0.63, -0.6 + Math.abs(i) * 0.35);
    seg.rotation.y = -i * 0.16;
    grupo.add(seg);
    const frente = caixa(2.3, 0.5, 0.06, i === 0 ? 0xe8452c : 0x2b64b0, i * 2.45, 0.72, -0.12 + Math.abs(i) * 0.35);
    frente.rotation.y = -i * 0.16;
    grupo.add(frente);
  }
  grupo.add(caixa(12.6, 0.16, 1.25, 0x141c3f, 0, 1.32, -0.45));

  // microfone de bancada (haste + espuma), alvo do nariz enrolado
  const mic = new THREE.Group();
  mic.position.set(1.55, 1.4, -0.35);
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 10), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.6 }));
  haste.position.y = 0.55;
  haste.rotation.z = -0.35;
  mic.add(haste);
  const espuma = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), new THREE.MeshStandardMaterial({ color: 0xe8452c, roughness: 0.9 }));
  espuma.position.set(0.22, 1.12, 0);
  espuma.scale.y = 1.25;
  mic.add(espuma);
  grupo.add(mic);

  // holofotes: cones de luz + focos
  for (const sx of [-4.2, 4.2]) {
    const foco = new THREE.SpotLight(0xfff3d6, 130, 30, 0.42, 0.55, 1.6);
    foco.position.set(sx, 7.5, 3.5);
    foco.target.position.set(0, 1.6, -0.8);
    cena.add(foco, foco.target);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.3, 8.6, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff0bb, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false })
    );
    cone.position.set(sx * 0.55, 4.4, 1.2);
    cone.rotation.z = sx > 0 ? 0.5 : -0.5;
    cone.rotation.x = 0.32;
    grupo.add(cone);
  }
  const luzFrente = new THREE.DirectionalLight(0xffffff, 1.1);
  luzFrente.position.set(0, 5, 8);
  luzFrente.castShadow = true;
  cena.add(luzFrente);

  // plateia: fileiras de cabecas em silhueta clara no primeiro plano
  const cabecaGeo = new THREE.SphereGeometry(0.34, 16, 12);
  const ombroGeo = new THREE.SphereGeometry(0.55, 16, 12);
  const coresPlateia = [0x35477d, 0x4a3a6b, 0x2e5e4e, 0x6b3a4a, 0x3a5a7d];
  for (let fila = 0; fila < 2; fila++) {
    for (let i = 0; i < 7; i++) {
      const x = -4.8 + i * 1.6 + fila * 0.8;
      const y = -0.05 + fila * 0.42;
      const z = 4.6 - fila * 0.9;
      const mat = new THREE.MeshStandardMaterial({ color: coresPlateia[(i + fila * 2) % 5], roughness: 0.95 });
      const cab = new THREE.Mesh(cabecaGeo, mat);
      cab.position.set(x, y + 0.62, z);
      const omb = new THREE.Mesh(ombroGeo, mat);
      omb.position.set(x, y, z);
      omb.scale.y = 0.72;
      grupo.add(cab, omb);
    }
  }
  return { cena, grupo, mic };
}

// ---------- Cenario 3: rua comercial 3D ensolarada ----------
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

// ---------- Cenario 4: cozinha / porta de casa (ato 3) ----------
function cenaCozinha() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xd8ecf7);
  luzBase(cena, 2.4);
  const grupo = new THREE.Group();
  cena.add(grupo);

  // piso xadrez claro
  const pisoC = document.createElement('canvas');
  pisoC.width = pisoC.height = 256;
  const px = pisoC.getContext('2d');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    px.fillStyle = (i + j) % 2 ? '#F4EFE2' : '#B9D8CE';
    px.fillRect(i * 64, j * 64, 64, 64);
  }
  const pisoTex = new THREE.CanvasTexture(pisoC);
  pisoTex.wrapS = pisoTex.wrapT = THREE.RepeatWrapping;
  pisoTex.repeat.set(3, 3);
  pisoTex.colorSpace = THREE.SRGBColorSpace;
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: pisoTex, roughness: 0.7 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  grupo.add(piso);

  grupo.add(caixa(14, 7, 0.2, 0xf7efdc, 0, 3.5, -3.4));
  grupo.add(caixa(0.2, 7, 12, 0xe4f0e6, -4.6, 3.5, 0));
  grupo.add(caixa(14, 0.45, 0.06, 0xe8452c, 0, 4.7, -3.28));

  // armarios + bancada (esquerda/fundo)
  grupo.add(caixa(3.6, 1.5, 0.55, 0x189e8e, -2.7, 3.75, -3.1));
  for (let i = 0; i < 3; i++) grupo.add(caixa(1.05, 1.25, 0.06, 0x25b7a3, -3.85 + i * 1.18, 3.75, -2.8));
  grupo.add(caixa(3.8, 0.14, 1.0, 0x8a5a33, -2.7, 1.62, -2.95));
  grupo.add(caixa(3.6, 1.55, 0.9, 0xf2c929, -2.7, 0.78, -2.95));
  for (let i = 0; i < 3; i++) grupo.add(caixa(1.0, 1.2, 0.06, 0xffd94d, -3.85 + i * 1.18, 0.78, -2.48));
  // fogao com panela
  grupo.add(caixa(0.95, 0.06, 0.8, 0x2b2b2b, -3.7, 1.72, -2.95));
  const panela = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.34, 20), new THREE.MeshStandardMaterial({ color: 0xc9d6e6, metalness: 0.6, roughness: 0.35 }));
  panela.position.set(-3.7, 1.92, -2.95);
  panela.castShadow = true;
  grupo.add(panela);

  // geladeira (centro-fundo)
  const gel = new THREE.Group();
  gel.position.set(0.15, 0, -3.05);
  gel.add(caixa(1.25, 3.3, 0.85, 0xe8f2f8, 0, 1.65, 0));
  gel.add(caixa(1.25, 0.06, 0.06, 0xb9c9d6, 0, 2.35, 0.45));
  gel.add(caixa(0.08, 0.7, 0.08, 0x8fa8ba, 0.48, 1.95, 0.47));
  for (const [ix, iy, cor] of [[-0.3, 2.8, 0xe8452c], [0.05, 2.62, 0xf2c929], [-0.18, 2.42, 0x1d9b74]]) {
    const ima = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6 }));
    ima.position.set(ix, iy, 0.44);
    gel.add(ima);
  }
  grupo.add(gel);

  // janela sobre a pia (direita do fundo)
  const jan = new THREE.Group();
  jan.position.set(1.75, 3.6, -3.27);
  const vidro = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.9), new THREE.MeshBasicMaterial({ color: 0xaadcf7 }));
  jan.add(vidro);
  jan.add(caixa(1.9, 0.13, 0.09, 0xffffff, 0, 1.0, 0.03));
  jan.add(caixa(1.9, 0.13, 0.09, 0xffffff, 0, -1.0, 0.03));
  jan.add(caixa(0.13, 2.1, 0.09, 0xffffff, -0.9, 0, 0.03));
  jan.add(caixa(0.13, 2.1, 0.09, 0xffffff, 0.9, 0, 0.03));
  jan.add(caixa(0.07, 1.9, 0.06, 0xffffff, 0, 0, 0.03));
  grupo.add(jan);

  // porta de casa (direita): alvo do nariz que encosta
  const porta = new THREE.Group();
  porta.position.set(3.35, 0, -3.25);
  porta.add(caixa(1.45, 3.5, 0.14, 0xffffff, 0, 1.75, -0.04));
  porta.add(caixa(1.25, 3.3, 0.12, 0x2b64b0, 0, 1.65, 0.02));
  porta.add(caixa(0.9, 1.25, 0.05, 0x3d7ac4, 0, 2.45, 0.09));
  porta.add(caixa(0.9, 1.25, 0.05, 0x3d7ac4, 0, 0.9, 0.09));
  const mac = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf2c929, metalness: 0.7, roughness: 0.3 }));
  mac.position.set(-0.45, 1.6, 0.16);
  porta.add(mac);
  grupo.add(porta);

  // mesa com bolo (primeiro plano esquerdo)
  const mesa = new THREE.Group();
  mesa.position.set(-1.85, 0, 0.55);
  mesa.add(caixa(2.3, 0.13, 1.35, 0xffffff, 0, 1.28, 0));
  for (const [lx, lz] of [[-1.0, -0.52], [1.0, -0.52], [-1.0, 0.52], [1.0, 0.52]]) {
    mesa.add(caixa(0.13, 1.28, 0.13, 0x8a5a33, lx, 0.64, lz));
  }
  const bolo = new THREE.Group();
  bolo.position.set(0.25, 1.35, 0);
  const forma = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.07, 24), new THREE.MeshStandardMaterial({ color: 0xc9d6e6, metalness: 0.5, roughness: 0.4 }));
  bolo.add(forma);
  const massa = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 24), new THREE.MeshStandardMaterial({ color: 0x8a4a26, roughness: 0.9 }));
  massa.position.y = 0.2;
  massa.castShadow = true;
  bolo.add(massa);
  const cobertura = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x5b2d16, roughness: 0.55 }));
  cobertura.position.y = 0.4;
  bolo.add(cobertura);
  // fatia faltando: cunha clara na frente
  const fatia = caixa(0.34, 0.3, 0.4, 0xf7e3b8, 0.34, 0.2, 0.3);
  fatia.rotation.y = 0.6;
  bolo.add(fatia);
  for (let i = 0; i < 5; i++) {
    const cereja = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe8452c, roughness: 0.35 }));
    cereja.position.set(Math.cos(i * 1.26) * 0.3, 0.5, Math.sin(i * 1.26) * 0.3);
    bolo.add(cereja);
  }
  mesa.add(bolo);
  grupo.add(mesa);

  return { cena, grupo, porta };
}

// ---------- Cenario 5: escritorio (ato 4) ----------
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

// ---------- Cenario 6: elevador (ato 4, entra de lado) ----------
function cenaElevador() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xdce8f2);
  luzBase(cena, 2.2);
  const grupo = new THREE.Group();
  cena.add(grupo);

  grupo.add(caixa(14, 0.12, 10, 0x9fb4c4, 0, -0.06, 0));
  grupo.add(caixa(14, 8, 0.25, 0xe8eef4, 0, 4, -3.2));
  grupo.add(caixa(14, 0.5, 0.1, 0x2b64b0, 0, 5.6, -3.05));

  // cabine: interior metalico claro atras das portas
  const cabine = new THREE.Group();
  cabine.position.set(0, 0, -3.05);
  cabine.add(caixa(3.4, 4.6, 0.15, 0xc7d5e0, 0, 2.3, -1.5));
  cabine.add(caixa(0.15, 4.6, 1.6, 0xb4c6d4, -1.7, 2.3, -0.75));
  cabine.add(caixa(0.15, 4.6, 1.6, 0xb4c6d4, 1.7, 2.3, -0.75));
  cabine.add(caixa(3.4, 0.15, 1.6, 0xfff6d8, 0, 4.62, -0.75));
  // espelho + corrimao
  const espelho = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.6), new THREE.MeshStandardMaterial({ color: 0xaad4ea, metalness: 0.55, roughness: 0.18 }));
  espelho.position.set(0, 2.75, -1.4);
  cabine.add(espelho);
  const corrimao = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 12), new THREE.MeshStandardMaterial({ color: 0xf2c929, metalness: 0.75, roughness: 0.3 }));
  corrimao.rotation.z = Math.PI / 2;
  corrimao.position.set(0, 1.55, -1.28);
  cabine.add(corrimao);
  grupo.add(cabine);

  // moldura + portas deslizantes
  grupo.add(caixa(4.0, 0.35, 0.3, 0x6e8aa0, 0, 4.85, -3.0));
  grupo.add(caixa(0.35, 5.0, 0.3, 0x6e8aa0, -1.95, 2.5, -3.0));
  grupo.add(caixa(0.35, 5.0, 0.3, 0x6e8aa0, 1.95, 2.5, -3.0));
  function folhaPorta(lado) {
    const p = new THREE.Group();
    p.add(caixa(1.78, 4.7, 0.14, 0xd7e3ec, 0, 2.35, 0));
    p.add(caixa(1.5, 4.3, 0.05, 0xc2d2de, 0, 2.35, 0.08));
    p.position.set(lado * 0.9, 0, -2.98);
    grupo.add(p);
    return p;
  }
  const portaE = folhaPorta(-1);
  const portaD = folhaPorta(1);

  // letreiro do andar + botoes
  const letreiro = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.55),
    new THREE.MeshBasicMaterial({ map: texturaTexto('5 ▲', { fundo: '#141414', cor: '#F2C929', fonte: '900 110px "Noto Sans", sans-serif', w: 320, h: 150 }) })
  );
  letreiro.position.set(2.65, 3.75, -2.98);
  grupo.add(letreiro);
  const painel = caixa(0.5, 1.3, 0.1, 0x8fa8ba, 2.65, 2.5, -3.05);
  grupo.add(painel);
  for (let i = 0; i < 4; i++) {
    const botao = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshStandardMaterial({ color: i === 1 ? 0xf2c929 : 0x3a4a58, roughness: 0.4 }));
    botao.position.set(2.65, 2.95 - i * 0.3, -2.99);
    grupo.add(botao);
  }
  // planta do hall
  const planta = new THREE.Group();
  planta.position.set(-3.4, 0, -2.4);
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.65, 16), new THREE.MeshStandardMaterial({ color: 0x189e8e, roughness: 0.9 }));
  vaso.position.y = 0.33;
  planta.add(vaso);
  for (let i = 0; i < 5; i++) {
    const folha = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2e9e57, roughness: 0.9 }));
    folha.position.set(Math.cos(i * 1.26) * 0.38, 1.3 + (i % 2) * 0.35, Math.sin(i * 1.26) * 0.38);
    folha.scale.set(0.55, 1.3, 0.55);
    planta.add(folha);
  }
  grupo.add(planta);

  return { cena, grupo, portaE, portaD };
}

// ---------- Cenario 7: sala a noite, teto furado (ato 8) ----------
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


// ---------- HUD: placar + legenda + card final ----------
function desenharHUD(t, estado) {
  const x = hudCtx;
  x.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
  x.clearRect(0, 0, 540, 960);

  // Placar em area segura superior central, longe de baloes e rostos
  if (estado.placar !== null && estado.placar !== undefined) {
    const texto = `MENTIRA HOJE: ${Math.round(estado.placar)} cm`;
    x.font = '900 34px "Noto Sans", sans-serif';
    const tw = x.measureText(texto).width;
    const pw = tw + 44, ph = 58;
    const px = (540 - pw) / 2, py = 34;
    const pulso = estado.placarPulso ? 1 + 0.10 * Math.max(0, 1 - estado.placarPulso * 3.2) : 1;
    x.save();
    x.translate(540 / 2, py + ph / 2);
    x.scale(pulso, pulso);
    x.translate(-540 / 2, -(py + ph / 2));
    x.fillStyle = '#141414';
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 5;
    x.beginPath();
    x.roundRect(px, py, pw, ph, 16);
    x.fill();
    x.stroke();
    x.fillStyle = '#F2C929';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(texto, 540 / 2, py + ph / 2 + 2);
    x.restore();
  }

  // Legenda branca bold com contorno preto, centro a 16,5% da base
  if (estado.legenda) {
    x.font = '900 43px "Noto Sans", sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const linhas = estado.legenda.split('\n');
    const baseY = 960 * (1 - 0.165) - (linhas.length - 1) * 26;
    linhas.forEach((linha, i) => {
      const y = baseY + i * 52;
      x.lineJoin = 'round';
      x.strokeStyle = '#060501';
      x.lineWidth = 11;
      x.strokeText(linha, 540 / 2, y);
      x.fillStyle = '#FFFFFF';
      x.fillText(linha, 540 / 2, y);
    });
  }

  // Card final binario legivel
  if (estado.cardFinal > 0) {
    const p = Math.min(1, estado.cardFinal * 2.6);
    const ease = 1 - Math.pow(1 - p, 3);
    x.save();
    x.globalAlpha = ease;
    x.font = '900 40px "Noto Sans", sans-serif';
    x.textAlign = 'center';
    x.lineJoin = 'round';
    x.strokeStyle = '#060501';
    x.lineWidth = 10;
    x.strokeText('Comenta 1 ou 2:', 540 / 2, 960 * 0.198);
    x.fillStyle = '#FFFFFF';
    x.fillText('Comenta 1 ou 2:', 540 / 2, 960 * 0.198);
    const caixas = [
      { n: '1', texto: 'sobrevivia\nsem mentir', cor: '#1D9B74', cx: 540 * 0.265 },
      { n: '2', texto: 'o nariz furava\no teto', cor: '#E8452C', cx: 540 * 0.735 },
    ];
    for (const c of caixas) {
      const w = 228, h = 196;
      const bx = c.cx - w / 2;
      const by = 960 * 0.228 + (1 - ease) * 46;
      x.fillStyle = c.cor;
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 6;
      x.beginPath();
      x.roundRect(bx, by, w, h, 22);
      x.fill();
      x.stroke();
      x.fillStyle = '#FFFFFF';
      x.font = '900 76px "Noto Sans", sans-serif';
      x.fillText(c.n, c.cx, by + 58);
      x.font = '800 30px "Noto Sans", sans-serif';
      c.texto.split('\n').forEach((linha, i) => x.fillText(linha, c.cx, by + 122 + i * 36));
    }
    x.restore();
  }
}

// ---------- Direcao completa 60s (8 atos, 35 planos de 1,4-2,2s) ----------
// Tempos alvo do roteiro.json; quando a narracao Orus existir, os marcos de
// crescimento/placar devem ser reajustados pelo alinhamento (timestamps.json).
const quarto = cenaQuarto();
const debate = cenaDebate();
const rua = cenaRua();
const cozinha = cenaCozinha();
const escritorio = cenaEscritorio();
const elevador = cenaElevador();
const noite = cenaNoite();
const TODAS_CENAS = [quarto, debate, rua, cozinha, escritorio, elevador, noite];

const zeca = criarPersonagem3D();
const politico = criarPersonagem3D();
const vendedor = criarPersonagem3D();
const mae = criarPersonagem3D();
const chefe = criarPersonagem3D();
const colega = criarPersonagem3D();
const transeunte = criarPersonagem3D();
const TODOS = [zeca, politico, vendedor, mae, chefe, colega, transeunte];
const sombras = TODOS.map(() => sombraContato(0.85));

const camera = new THREE.PerspectiveCamera(42, LARG / ALT, 0.1, 80);

function suave(a, b, t) {
  const p = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
}
function interp(a, b, p) { return a + (b - a) * p; }
// crescimento do nariz/placar entre t0 e t1 (marco da narracao)
function cresce(t, t0, t1, de, para) { return interp(de, para, suave(t0, t1, t)); }

const OP_ZECA = { camisa: '#E8452C', calca: '#2B4C7E', cabelo: 'tufo' };
const OP_POLITICO = { camisa: '#1F2A44', calca: '#141C3F', cabelo: 'careca', gravata: true };
const OP_VENDEDOR = { camisa: '#189E8E', calca: '#5B3A8E', cabelo: 'bone' };
const OP_MAE = { camisa: '#E86AA8', calca: '#7A3FA0', cabelo: 'coque' };
const OP_CHEFE = { camisa: '#3A4A58', calca: '#22262E', cabelo: 'grisalho', gravata: true, oculos: true };
const OP_COLEGA = { camisa: '#F2C929', calca: '#1D9B74', cabelo: 'corte' };
const OP_TRANSEUNTE = { camisa: '#2B64B0', calca: '#5B3A8E', cabelo: 'tufo' };

// coloca personagem + sombra na cena do plano
function colocar(cenaObj, personagem, x, y, z, escala, rotY, op, t) {
  cenaObj.grupo.add(personagem.mesh);
  personagem.mesh.scale.setScalar(escala);
  personagem.mesh.position.set(x, y, z);
  personagem.mesh.rotation.set(0, rotY || 0, op.inclinacaoMesh || 0);
  const sombra = sombras[TODOS.indexOf(personagem)];
  cenaObj.grupo.add(sombra);
  sombra.position.set(x, 0.03, z);
  personagem.atualizar({ fase: t, ...op });
}

function enquadrar(fov, pos, alvo) {
  camera.fov = fov;
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(alvo[0], alvo[1], alvo[2]);
}

// Legendas: falas exatas do roteiro.json, blocos curtos sincronizados por ato
const LEGENDAS = [
  [0.0, 1.7, 'Eu nunca menti\nna vida.'],
  [1.7, 3.4, 'Tá, essa foi\na primeira.'],
  [3.4, 5.0, 'E se cada mentira\nfizesse seu nariz\ncrescer'],
  [5.0, 6.6, 'dez centímetros\nna hora?'],
  [6.6, 8.3, 'No fim do dia, tinha\npolítico em debate'],
  [8.3, 10.0, 'com três metros\nde nariz enrolado'],
  [10.0, 11.3, 'no microfone.'],
  [11.3, 12.6, 'Mas vamos\ndo começo.'],
  [12.6, 14.4, 'De manhã, você fala:\njá acordei.'],
  [14.4, 16.2, 'Dez centímetros.'],
  [16.2, 18.0, 'Depois: tô saindo\nde casa,'],
  [18.0, 19.8, 'sem nem escovar\nos dentes. Vinte.'],
  [19.8, 21.6, 'Sua mãe pergunta\ndo bolo. Você nega,'],
  [21.6, 22.5, 'barriga cheia.\nTrinta,'],
  [22.5, 23.4, 'e o nariz já\nencosta na porta.'],
  [23.4, 25.2, 'No trabalho, você diz:\no relatório tá'],
  [25.2, 26.9, 'quase pronto.\nQuarenta.'],
  [26.9, 28.7, 'O chefe pergunta se\nentendeu a reunião.'],
  [28.7, 30.4, 'Você acena sem\nentender nada.'],
  [30.4, 32.1, 'Cinquenta, e entra\nde lado no elevador.'],
  [32.1, 33.9, 'Você tenta máscara,\ncachecol, só verdade.'],
  [33.9, 35.2, 'Aí solta: seu corte\nficou ótimo.'],
  [35.2, 36.0, 'Sessenta.'],
  [36.0, 37.8, 'Na rua, narizes\natravessam a calçada.'],
  [37.8, 39.6, 'Um vendedor grita:\npromoção imperdível!'],
  [39.6, 41.0, 'E o nariz dele\nderruba a placa'],
  [41.0, 42.0, 'da loja.'],
  [42.0, 43.8, 'À noite, no debate,\no político promete:'],
  [43.8, 45.6, 'eu nunca desviei\num centavo.'],
  [45.6, 47.4, 'O nariz atravessa\no palco,'],
  [47.4, 49.2, 'enrola no microfone\ne aponta pra câmera.'],
  [49.2, 51.0, 'Você chega em casa,\nexausto, e sussurra:'],
  [51.0, 52.8, 'tô de boa.'],
  [52.8, 54.6, 'O nariz cresce,\nempurra você pra trás'],
  [54.6, 56.4, 'e fura o teto.'],
  [56.4, 58.2, 'Comenta 1 se você\nsobreviveria\nsem mentir'],
  [58.2, 60.0, 'ou 2 se seu nariz\nfurava o teto.'],
];
function legendaEm(t) {
  for (const [a, b, texto] of LEGENDAS) if (t >= a && t < b) return texto;
  return '';
}

// Marcos de crescimento (pop sonoro + pulso do placar)
const MARCOS_POP = [1.2, 14.5, 19.3, 22.0, 26.2, 30.5, 35.4, 38.9, 44.6, 52.3];

window.renderFrame = function (t) {
  t = Math.min(Math.max(t, 0), 59.999);
  for (const c of TODAS_CENAS) {
    for (const p of TODOS) c.grupo.remove(p.mesh);
    for (const s of sombras) c.grupo.remove(s);
  }
  // estado padrao dos props animados
  rua.placa.rotation.z = 0;
  rua.placa.position.set(-0.4, 3.55, 0.45);
  rua.nuvens.position.x = Math.sin(t * 0.12) * 0.8;
  elevador.portaE.position.x = -0.9;
  elevador.portaD.position.x = 0.9;
  noite.furo.scale.setScalar(0.001);

  let cenaAtual = quarto.cena;
  const estado = { placar: 0, legenda: legendaEm(t), cardFinal: 0, placarPulso: 0 };
  for (const m of MARCOS_POP) if (t >= m && t - m < 0.45) estado.placarPulso = t - m;

  if (t < 1.7) {
    // ATO 1 plano 1: close busto, nariz cresce ANTES da regra ser nomeada
    cenaAtual = quarto.cena;
    const nariz = cresce(t, 1.15, 1.65, 0, 10);
    colocar(quarto, zeca, 0.05, 1.78, 0.6, 1.30, 0, {
      ...OP_ZECA, pose: 'busto', expressao: t < 1.15 ? 'confiante' : 'surpreso',
      narizCm: nariz, olharX: t < 1.15 ? 0.4 : 1, olharY: t < 1.15 ? 0 : 0.7,
    }, t);
    const push = suave(0, 1.7, t);
    enquadrar(40, [interp(0.25, 0.1, push), interp(2.8, 2.68, push), interp(6.7, 6.25, push)], [0, 2.52, 0.4]);
    estado.placar = nariz;
  } else if (t < 3.4) {
    // ATO 1 plano 2: angulo invertido, encara o nariz, suor
    cenaAtual = quarto.cena;
    colocar(quarto, zeca, 0.35, 1.72, 0.5, 1.25, -0.16, {
      ...OP_ZECA, pose: 'busto', expressao: 'nervoso', narizCm: 10,
      olharX: 1, olharY: 0.8, suor: true,
    }, t);
    enquadrar(40, [-0.45, 2.68, 6.45], [0.3, 2.48, 0.3]);
    estado.placar = 10;
  } else if (t < 5.0) {
    // ATO 1 plano 3: plano medio, regra nomeada
    cenaAtual = quarto.cena;
    colocar(quarto, zeca, -0.7, 2.02, 0.2, 1.3, 0.06, {
      ...OP_ZECA, pose: 'empe', expressao: 'pensando', narizCm: 10, olharX: 0.7, olharY: 0.5,
    }, t);
    const dolly = suave(3.4, 5.0, t);
    enquadrar(44, [interp(1.5, 1.1, dolly), interp(2.9, 2.7, dolly), interp(8.6, 8.0, dolly)], [-0.3, 2.3, 0]);
    estado.placar = 10;
  } else if (t < 6.6) {
    // ATO 1 plano 4: outro angulo, pergunta direta pra camera
    cenaAtual = quarto.cena;
    colocar(quarto, zeca, 0.55, 1.85, 0.9, 1.38, 0.1, {
      ...OP_ZECA, pose: 'apontando', expressao: 'confiante', narizCm: 10, olharX: 0.3,
    }, t);
    enquadrar(41, [-0.7, 2.75, 6.6], [0.45, 2.55, 0.6]);
    estado.placar = 10;
  } else if (t < 8.3) {
    // ATO 2 plano 5: flashforward debate, politico 300cm enrolado no mic
    cenaAtual = debate.cena;
    colocar(debate, politico, -0.95, 2.18, -0.55, 1.5, 0, {
      ...OP_POLITICO, pose: 'debate', expressao: 'orgulhoso', narizCm: 300,
      narizEnrolado: true, olharX: 0.5,
    }, t);
    const push = suave(6.6, 8.3, t);
    enquadrar(42, [interp(0.9, 0.55, push), interp(3.25, 3.05, push), interp(8.8, 8.1, push)], [0, 2.72, -0.6]);
    estado.placar = 300;
  } else if (t < 10.0) {
    // ATO 2 plano 6: close do politico, espiral no microfone em quadro
    cenaAtual = debate.cena;
    colocar(debate, politico, -0.85, 2.05, 0.1, 1.5, 0.05, {
      ...OP_POLITICO, pose: 'debate', expressao: 'orgulhoso', narizCm: 300,
      narizEnrolado: true, olharX: 0.8, olharY: 0.4,
    }, t);
    enquadrar(40, [0.7, 2.95, 7.6], [-0.25, 2.75, 0]);
    estado.placar = 300;
  } else if (t < 11.3) {
    // ATO 2 plano 7: plano aberto com plateia, nariz aponta pra camera
    cenaAtual = debate.cena;
    colocar(debate, politico, -0.2, 2.3, -0.9, 1.5, 0, {
      ...OP_POLITICO, pose: 'apontando', expressao: 'confiante', narizCm: 300, olharX: 0.2,
    }, t);
    enquadrar(46, [0, 3.6, 10.6], [0, 2.6, -0.8]);
    estado.placar = 300;
  } else if (t < 12.6) {
    // ATO 2 plano 8: rebobina pro comeco - quarto de manha, placar zera
    cenaAtual = quarto.cena;
    colocar(quarto, zeca, -0.35, 2.0, 0.3, 1.28, -0.05, {
      ...OP_ZECA, pose: 'empe', expressao: 'sonolento', narizCm: 0, olharX: -0.3, olharY: 0.5,
    }, t);
    enquadrar(44, [0.9, 3.0, 8.4], [-0.2, 2.35, 0]);
    estado.placar = 0;
  } else if (t < 14.4) {
    // ATO 3 plano 9: acorda, "ja acordei" ainda sem crescer
    cenaAtual = quarto.cena;
    colocar(quarto, zeca, 0.15, 1.8, 0.7, 1.32, 0, {
      ...OP_ZECA, pose: 'busto', expressao: 'sonolento', narizCm: 0, olharX: 0.2, olharY: 0.6,
    }, t);
    enquadrar(40, [0.35, 2.72, 6.4], [0.1, 2.55, 0.5]);
    estado.placar = 0;
  } else if (t < 16.2) {
    // ATO 3 plano 10: dez centimetros (cresce no marco)
    cenaAtual = quarto.cena;
    const nariz = cresce(t, 14.45, 14.95, 0, 10);
    colocar(quarto, zeca, 0.3, 1.74, 0.5, 1.27, -0.14, {
      ...OP_ZECA, pose: 'busto', expressao: t < 14.45 ? 'sonolento' : 'surpreso',
      narizCm: nariz, olharX: 1, olharY: 0.8,
    }, t);
    enquadrar(40, [-0.5, 2.66, 6.4], [0.25, 2.46, 0.3]);
    estado.placar = nariz;
  } else if (t < 18.0) {
    // ATO 3 plano 11: cozinha, "to saindo de casa" andando pra porta
    cenaAtual = cozinha.cena;
    const anda = suave(16.2, 18.0, t);
    colocar(cozinha, zeca, interp(-0.9, 0.7, anda), 2.0, 0.15, 1.3, 0.12, {
      ...OP_ZECA, pose: 'empe', expressao: 'confiante', narizCm: 10, andando: true, olharX: 0.8,
    }, t);
    enquadrar(44, [0.35, 2.9, 7.7], [0.25, 2.35, -0.6]);
    estado.placar = 10;
  } else if (t < 19.8) {
    // ATO 3 plano 12: close, dentes sem escovar, vinte
    cenaAtual = cozinha.cena;
    const nariz = cresce(t, 19.25, 19.75, 10, 20);
    colocar(cozinha, zeca, 0.45, 1.82, 0.85, 1.4, 0.05, {
      ...OP_ZECA, pose: 'busto', expressao: t < 19.25 ? 'nervoso' : 'surpreso',
      narizCm: nariz, olharX: 0.9, olharY: 0.6, suor: t >= 19.25,
    }, t);
    enquadrar(40, [-0.55, 2.78, 6.5], [0.35, 2.58, 0.6]);
    estado.placar = nariz;
  } else if (t < 21.6) {
    // ATO 3 plano 13: mae pergunta do bolo, Zeca nega
    cenaAtual = cozinha.cena;
    colocar(cozinha, mae, -1.15, 1.98, -0.5, 1.26, 0.18, {
      ...OP_MAE, pose: 'apontando', expressao: 'serio', narizCm: 0, olharX: 1,
    }, t);
    colocar(cozinha, zeca, 0.95, 2.0, 0.1, 1.3, -0.1, {
      ...OP_ZECA, pose: 'empe', expressao: 'nervoso', narizCm: 20, olharX: -0.9, suor: true,
    }, t);
    enquadrar(44, [0.1, 3.0, 8.8], [-0.1, 2.4, -0.4]);
    estado.placar = 20;
  } else if (t < 23.4) {
    // ATO 3 plano 14: trinta, nariz encosta na porta
    cenaAtual = cozinha.cena;
    const nariz = cresce(t, 21.95, 22.45, 20, 30);
    const chega = suave(21.6, 22.6, t);
    colocar(cozinha, zeca, interp(0.5, 1.8, chega), 2.02, -0.7, 1.34, 0.08, {
      ...OP_ZECA, pose: 'empe', expressao: t < 21.95 ? 'nervoso' : 'surpreso',
      narizCm: nariz, olharX: 1, olharY: 0.3,
    }, t);
    enquadrar(42, [interp(0.3, 0.95, chega), 2.9, 7.4], [1.7, 2.45, -1.4]);
    estado.placar = nariz;
  } else if (t < 25.2) {
    // ATO 4 plano 15: escritorio, relatorio "quase pronto"
    cenaAtual = escritorio.cena;
    colocar(escritorio, zeca, -0.55, 2.0, 0.35, 1.3, 0.1, {
      ...OP_ZECA, pose: 'apontando', expressao: 'confiante', narizCm: 30, olharX: 0.9,
    }, t);
    colocar(escritorio, chefe, 1.45, 2.02, -0.75, 1.34, -0.15, {
      ...OP_CHEFE, pose: 'empe', expressao: 'serio', narizCm: 0, olharX: -1,
    }, t);
    enquadrar(44, [0.2, 3.0, 8.8], [0.25, 2.4, -0.5]);
    estado.placar = 30;
  } else if (t < 26.9) {
    // ATO 4 plano 16: close, quarenta
    cenaAtual = escritorio.cena;
    const nariz = cresce(t, 26.15, 26.65, 30, 40);
    colocar(escritorio, zeca, 0.25, 1.8, 0.8, 1.42, 0, {
      ...OP_ZECA, pose: 'busto', expressao: t < 26.15 ? 'confiante' : 'surpreso',
      narizCm: nariz, olharX: 1, olharY: 0.7, suor: t >= 26.15,
    }, t);
    enquadrar(40, [-0.5, 2.8, 6.5], [0.2, 2.6, 0.5]);
    estado.placar = nariz;
  } else if (t < 28.7) {
    // ATO 4 plano 17: reuniao, chefe pergunta
    cenaAtual = escritorio.cena;
    colocar(escritorio, chefe, -1.35, 2.05, -0.4, 1.38, 0.14, {
      ...OP_CHEFE, pose: 'apontando', expressao: 'serio', narizCm: 0, olharX: 1,
    }, t);
    colocar(escritorio, zeca, 1.15, 2.0, 0.25, 1.3, -0.12, {
      ...OP_ZECA, pose: 'empe', expressao: 'pensando', narizCm: 40, olharX: -0.8,
    }, t);
    enquadrar(44, [0.3, 3.05, 8.9], [0.1, 2.42, -0.3]);
    estado.placar = 40;
  } else if (t < 30.4) {
    // ATO 4 plano 18: acena sem entender nada
    cenaAtual = escritorio.cena;
    colocar(escritorio, zeca, -0.05, 1.95, 0.7, 1.36, -0.06, {
      ...OP_ZECA, pose: 'acenando', expressao: 'nervoso', narizCm: 40,
      olharX: -0.6, olharY: -0.2, suor: true,
    }, t);
    enquadrar(41, [0.95, 2.85, 6.9], [0.2, 2.6, 0.4]);
    estado.placar = 40;
  } else if (t < 32.1) {
    // ATO 4 plano 19: cinquenta, entra de lado no elevador
    cenaAtual = elevador.cena;
    const entra = suave(30.55, 31.9, t);
    elevador.portaE.position.x = -0.9 - suave(30.4, 30.9, t) * 1.15;
    elevador.portaD.position.x = 0.9 + suave(30.4, 30.9, t) * 1.15;
    const nariz = cresce(t, 30.45, 30.95, 40, 50);
    colocar(elevador, zeca, interp(0.15, 0.0, entra), 2.05, interp(1.1, -1.85, entra), 1.45, interp(0.1, 1.25, entra), {
      ...OP_ZECA, pose: 'empe', expressao: 'nervoso', narizCm: nariz, olharX: 1, suor: true,
    }, t);
    enquadrar(44, [0.5, 2.95, 6.9], [0, 2.5, -2.0]);
    estado.placar = nariz;
  } else if (t < 33.9) {
    // ATO 5 plano 20: mascara e cachecol nao seguram o nariz
    cenaAtual = escritorio.cena;
    colocar(escritorio, zeca, 0.15, 1.78, 0.6, 1.38, 0.04, {
      ...OP_ZECA, pose: 'busto', expressao: 'pensando', narizCm: 50,
      olharX: 0.8, olharY: 0.5, mascara: true, cachecol: true,
    }, t);
    enquadrar(40, [-0.45, 2.85, 6.4], [0.25, 2.62, 0.5]);
    estado.placar = 50;
  } else if (t < 36.0) {
    // ATO 5 plano 21: mentira social do corte, sessenta
    cenaAtual = escritorio.cena;
    const nariz = cresce(t, 35.35, 35.85, 50, 60);
    colocar(escritorio, colega, 1.55, 2.02, -0.55, 1.32, -0.14, {
      ...OP_COLEGA, pose: 'empe', expressao: 'orgulhoso', narizCm: 0, olharX: -0.7,
    }, t);
    colocar(escritorio, zeca, -0.95, 2.0, 0.3, 1.3, 0.1, {
      ...OP_ZECA, pose: 'apontando', expressao: t < 35.35 ? 'confiante' : 'surpreso',
      narizCm: nariz, olharX: 1, olharY: -0.4,
    }, t);
    enquadrar(44, [0.15, 3.0, 8.8], [0.2, 2.42, -0.3]);
    estado.placar = nariz;
  } else if (t < 37.8) {
    // ATO 6 plano 22: rua, narizes atravessam a calcada
    cenaAtual = rua.cena;
    const cruza = suave(36.0, 37.8, t);
    colocar(rua, transeunte, interp(-2.6, -0.7, cruza), 2.0, -0.9, 1.28, 0.15, {
      ...OP_TRANSEUNTE, pose: 'empe', expressao: 'confiante', narizCm: 85, andando: true, olharX: 0.8,
    }, t);
    colocar(rua, colega, interp(2.7, 1.5, cruza), 1.98, -1.7, 1.22, -0.2, {
      ...OP_COLEGA, pose: 'empe', expressao: 'pensando', narizCm: 55, andando: true, olharX: -0.6,
    }, t);
    colocar(rua, zeca, -0.35, 1.95, 0.75, 1.3, 0.05, {
      ...OP_ZECA, pose: 'empe', expressao: 'pensando', narizCm: 60, olharX: 0.9,
    }, t);
    enquadrar(46, [0, 3.05, 9.2], [0.1, 2.4, -1.2]);
    estado.placar = 60;
  } else if (t < 39.6) {
    // ATO 6 plano 23: vendedor grita a promocao, nariz cresce
    cenaAtual = rua.cena;
    const narizV = cresce(t, 38.85, 39.35, 60, 95);
    colocar(rua, vendedor, 0.95, 2.06, -1.85, 1.36, -0.06, {
      ...OP_VENDEDOR, pose: 'apontando', expressao: 'gritando', narizCm: narizV, olharX: 0.5,
    }, t);
    colocar(rua, zeca, -1.05, 1.96, -0.45, 1.24, 0.08, {
      ...OP_ZECA, pose: 'empe', expressao: 'pensando', narizCm: 60, olharX: 1,
    }, t);
    enquadrar(45, [-0.1, 3.05, 8.6], [0.55, 2.55, -1.7]);
    estado.placar = 60;
  } else if (t < 41.0) {
    // ATO 6 plano 24: o nariz derruba a placa da loja
    cenaAtual = rua.cena;
    const derruba = suave(39.85, 40.45, t);
    rua.placa.rotation.z = -derruba * 0.85;
    rua.placa.position.y = 3.55 - derruba * derruba * 2.5;
    rua.placa.position.x = -0.4 + derruba * 0.7;
    colocar(rua, vendedor, 1.05, 2.08, -1.9, 1.34, 0, {
      ...OP_VENDEDOR, pose: 'apontando', expressao: t < 39.85 ? 'gritando' : 'surpreso',
      narizCm: 95, olharX: 0.7, olharY: -0.5,
    }, t);
    colocar(rua, zeca, -0.95, 1.98, -0.6, 1.24, 0.06, {
      ...OP_ZECA, pose: 'empe', expressao: 'surpreso', narizCm: 60, olharX: 1, olharY: -0.2,
    }, t);
    enquadrar(46, [-0.35, 2.95, 8.3], [0.3, 2.4, -1.8]);
    estado.placar = 60;
  } else if (t < 42.0) {
    // ATO 6 plano 25: placa no chao, reacao do Zeca
    cenaAtual = rua.cena;
    rua.placa.rotation.z = -0.85;
    rua.placa.position.set(0.3, 1.05, 0.45);
    colocar(rua, zeca, 0.15, 1.9, 0.9, 1.38, -0.05, {
      ...OP_ZECA, pose: 'busto', expressao: 'surpreso', narizCm: 60, olharX: 0.9, olharY: 0.4,
    }, t);
    enquadrar(41, [-0.6, 2.85, 6.7], [0.1, 2.6, 0.5]);
    estado.placar = 60;
  } else if (t < 43.8) {
    // ATO 7 plano 26: debate a noite, payoff comeca
    cenaAtual = debate.cena;
    colocar(debate, politico, -0.9, 2.2, -0.7, 1.48, 0, {
      ...OP_POLITICO, pose: 'debate', expressao: 'confiante', narizCm: 170, olharX: 0.5,
    }, t);
    const push = suave(42.0, 43.8, t);
    enquadrar(43, [interp(0.8, 0.5, push), interp(3.3, 3.1, push), interp(9.2, 8.5, push)], [0, 2.72, -0.7]);
    estado.placar = 170;
  } else if (t < 45.6) {
    // ATO 7 plano 27: "nunca desviei um centavo" - cresce ate 300
    cenaAtual = debate.cena;
    const nariz = cresce(t, 44.55, 45.35, 170, 300);
    colocar(debate, politico, -0.85, 2.08, 0.0, 1.5, 0.04, {
      ...OP_POLITICO, pose: 'debate', expressao: t < 44.55 ? 'orgulhoso' : 'nervoso',
      narizCm: nariz, narizEnrolado: t >= 45.0, olharX: 0.8, olharY: 0.4, suor: t >= 44.55,
    }, t);
    enquadrar(40, [0.65, 2.98, 7.6], [-0.2, 2.78, 0]);
    estado.placar = nariz;
  } else if (t < 47.4) {
    // ATO 7 plano 28: nariz atravessa o palco e enrola no microfone
    cenaAtual = debate.cena;
    colocar(debate, politico, -0.85, 2.15, -0.5, 1.5, 0.06, {
      ...OP_POLITICO, pose: 'debate', expressao: 'nervoso', narizCm: 300,
      narizEnrolado: true, olharX: 1, olharY: 0.5, suor: true,
    }, t);
    enquadrar(44, [1.15, 3.15, 8.6], [0.15, 2.7, -0.5]);
    estado.placar = 300;
  } else if (t < 49.2) {
    // ATO 7 plano 29: ponta do nariz aponta pra camera
    cenaAtual = debate.cena;
    colocar(debate, politico, -0.7, 2.0, 0.75, 1.52, 0.02, {
      ...OP_POLITICO, pose: 'apontando', expressao: 'surpreso', narizCm: 300, olharX: 0.4,
    }, t);
    enquadrar(40, [0.35, 2.95, 7.3], [-0.1, 2.72, 0.4]);
    estado.placar = 300;
  } else if (t < 51.0) {
    // ATO 8 plano 30: chega em casa exausto (placar volta pros 60 do Zeca)
    cenaAtual = noite.cena;
    const entra = suave(49.2, 51.0, t);
    colocar(noite, zeca, interp(-2.0, -0.45, entra), 2.02, 0.15, 1.42, 0.1, {
      ...OP_ZECA, pose: 'empe', expressao: 'exausto', narizCm: 60, andando: true, olharX: 0.4, olharY: 0.6,
    }, t);
    enquadrar(44, [0.45, 2.95, 7.9], [-0.4, 2.42, -0.5]);
    estado.placar = 60;
  } else if (t < 52.8) {
    // ATO 8 plano 31: sussurra "to de boa" - setenta
    cenaAtual = noite.cena;
    const nariz = cresce(t, 52.25, 52.75, 60, 70);
    colocar(noite, zeca, 0.1, 1.82, 0.8, 1.42, 0, {
      ...OP_ZECA, pose: 'busto', expressao: t < 52.25 ? 'exausto' : 'surpreso',
      narizCm: nariz, olharX: 1, olharY: 0.6,
    }, t);
    enquadrar(40, [-0.5, 2.82, 6.5], [0.15, 2.62, 0.5]);
    estado.placar = nariz;
  } else if (t < 54.6) {
    // ATO 8 plano 32: nariz empurra o Zeca pra tras e sobe
    cenaAtual = noite.cena;
    const empurra = suave(52.8, 54.2, t);
    colocar(noite, zeca, interp(0.25, -0.85, empurra), 2.0, -0.2, 1.32, -0.08, {
      ...OP_ZECA, pose: 'empe', expressao: 'surpreso', narizCm: 70,
      narizAngulo: interp(0, -38, empurra), olharX: 0.9, olharY: -0.6,
      inclinacaoMesh: interp(0, 0.16, empurra),
    }, t);
    enquadrar(44, [0.7, 3.1, 8.6], [-0.1, 2.65, -0.5]);
    estado.placar = 70;
  } else if (t < 56.4) {
    // ATO 8 plano 33: nariz fura o teto (camera baixa olhando pra cima)
    cenaAtual = noite.cena;
    const fura = suave(54.9, 55.6, t);
    noite.furo.scale.setScalar(Math.max(0.001, fura * 1.55));
    colocar(noite, zeca, -0.4, 1.95, 0.3, 1.38, -0.04, {
      ...OP_ZECA, pose: 'empe', expressao: 'surpreso', narizCm: 70,
      narizAngulo: -52, olharX: 0.8, olharY: -0.9, inclinacaoMesh: 0.13,
    }, t);
    const sobe = suave(54.6, 56.4, t);
    enquadrar(46, [0.55, interp(2.4, 2.05, sobe), 8.3], [0.1, interp(3.1, 3.65, sobe), -0.6]);
    estado.placar = 70;
  } else {
    // ATO 8 planos 34-35: card binario 1 vs 2, placar MANTEM 70cm (Gemini c)
    cenaAtual = noite.cena;
    noite.furo.scale.setScalar(1.55);
    const troca = suave(58.2, 58.55, t);
    colocar(noite, zeca, interp(-0.35, 0.3, troca), 1.28, 1.55, 1.18, interp(-0.05, 0.08, troca), {
      ...OP_ZECA, pose: 'apontando', expressao: 'confiante', narizCm: 70,
      narizAngulo: -24, olharX: 0.3, olharY: -0.5,
    }, t);
    enquadrar(44, [interp(-0.25, 0.3, troca), 3.05, 9.0], [0, 2.8, 0]);
    estado.placar = 70;
    estado.cardFinal = t - 56.4;
  }

  camera.updateProjectionMatrix();
  renderer.render(cenaAtual, camera);
  desenharHUD(t, estado);
  return true;
};

window.__pronto = true;
window.__READY__ = true;
window.__duracao = 60;

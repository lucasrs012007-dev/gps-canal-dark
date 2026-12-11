// EP05 "E se seu nariz crescesse 10 cm a cada mentira?" - demo visual 12s.
// Padrao EP04: personagem 2D (CanvasTexture) sobre cenarios 3D claros Three.js,
// cortes de 1,8 a 2,2s, placar em area segura, legenda a 16,5% da base.
// Codigo original. Deterministico: tudo e funcao de t (segundos).
import * as THREE from 'three';
import { criarCanvasPersonagem, desenharPersonagem } from './characters_ep05.js';

const LARG = 540;
const ALT = 960;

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
hud.style.cssText = 'position:absolute;left:0;top:0;';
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
    roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32,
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
    fx.arc(512, 330, 120 + i * 62, 0, Math.PI * 2);
    fx.stroke();
  }
  fx.fillStyle = '#FFFFFF';
  fx.font = '900 92px "Noto Sans", sans-serif';
  fx.textAlign = 'center';
  fx.fillText('DEBATE', 512, 118);
  fx.fillStyle = '#F2C929';
  fx.font = '900 54px "Noto Sans", sans-serif';
  fx.fillText('AO VIVO', 512, 178);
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
    const foco = new THREE.SpotLight(0xfff3d6, 260, 30, 0.42, 0.55, 1.6);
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
  const luzFrente = new THREE.DirectionalLight(0xffffff, 1.6);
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

// ---------- HUD: placar + legenda + card final ----------
function desenharHUD(t, estado) {
  const x = hudCtx;
  x.clearRect(0, 0, LARG, ALT);

  // Placar em area segura superior central, longe de baloes e rostos
  if (estado.placar !== null && estado.placar !== undefined) {
    const texto = `MENTIRA HOJE: ${Math.round(estado.placar)} cm`;
    x.font = '900 34px "Noto Sans", sans-serif';
    const tw = x.measureText(texto).width;
    const pw = tw + 44, ph = 58;
    const px = (LARG - pw) / 2, py = 34;
    const pulso = estado.placarPulso ? 1 + 0.10 * Math.max(0, 1 - estado.placarPulso * 3.2) : 1;
    x.save();
    x.translate(LARG / 2, py + ph / 2);
    x.scale(pulso, pulso);
    x.translate(-LARG / 2, -(py + ph / 2));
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
    x.fillText(texto, LARG / 2, py + ph / 2 + 2);
    x.restore();
  }

  // Legenda branca bold com contorno preto, centro a 16,5% da base
  if (estado.legenda) {
    x.font = '900 43px "Noto Sans", sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const linhas = estado.legenda.split('\n');
    const baseY = ALT * (1 - 0.165) - (linhas.length - 1) * 26;
    linhas.forEach((linha, i) => {
      const y = baseY + i * 52;
      x.lineJoin = 'round';
      x.strokeStyle = '#060501';
      x.lineWidth = 11;
      x.strokeText(linha, LARG / 2, y);
      x.fillStyle = '#FFFFFF';
      x.fillText(linha, LARG / 2, y);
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
    x.strokeText('Comenta 1 ou 2:', LARG / 2, ALT * 0.30);
    x.fillStyle = '#FFFFFF';
    x.fillText('Comenta 1 ou 2:', LARG / 2, ALT * 0.30);
    const caixas = [
      { n: '1', texto: 'sobrevivia\nsem mentir', cor: '#1D9B74', cx: LARG * 0.265 },
      { n: '2', texto: 'o nariz furava\no teto', cor: '#E8452C', cx: LARG * 0.735 },
    ];
    for (const c of caixas) {
      const w = 228, h = 196;
      const bx = c.cx - w / 2;
      const by = ALT * 0.345 + (1 - ease) * 46;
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

// ---------- Direcao da demo (12s) ----------
const quarto = cenaQuarto();
const debate = cenaDebate();
const rua = cenaRua();
const zeca = criarPersonagem3D();
const politico = criarPersonagem3D();
const vendedor = criarPersonagem3D();
const sombraZ = sombraContato(0.95);
const sombraP = sombraContato(0.8);
const sombraV = sombraContato(0.8);

const camera = new THREE.PerspectiveCamera(42, LARG / ALT, 0.1, 80);

function suave(a, b, t) {
  const p = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
}
function interp(a, b, p) { return a + (b - a) * p; }

function montar(cenaObj, personagens) {
  for (const p of personagens) cenaObj.grupo.add(p.mesh);
}

window.renderFrame = function (t) {
  // limpa personagens de todas as cenas e recoloca conforme o plano
  for (const c of [quarto, debate, rua]) {
    for (const p of [zeca, politico, vendedor]) c.grupo.remove(p.mesh);
    c.grupo.remove(sombraZ, sombraP, sombraV);
  }
  let cenaAtual = quarto.cena;
  const estado = { placar: 0, legenda: '', cardFinal: 0, placarPulso: 0 };

  if (t < 2.0) {
    // Plano 1: close busto no quarto, frase confiante, nariz cresce no fim
    cenaAtual = quarto.cena;
    montar(quarto, [zeca]);
    quarto.grupo.add(sombraZ);
    const crescimento = suave(1.35, 1.95, t);
    const nariz = crescimento * 10;
    zeca.mesh.scale.setScalar(1.30);
    zeca.mesh.position.set(0.05, 1.78, 0.6);
    sombraZ.position.set(0.05, 0.012, 0.6);
    zeca.atualizar({
      pose: 'busto', expressao: t < 1.35 ? 'confiante' : 'surpreso',
      camisa: '#E8452C', cabelo: 'tufo', narizCm: nariz,
      olharX: t < 1.35 ? 0.4 : 1, olharY: t < 1.35 ? 0 : 0.7, fase: t,
    });
    camera.fov = 40;
    const push = suave(0, 2.0, t);
    camera.position.set(interp(0.25, 0.1, push), interp(2.8, 2.68, push), interp(6.7, 6.25, push));
    camera.lookAt(0, 2.52, 0.4);
    estado.placar = nariz;
    estado.placarPulso = Math.max(0, t - 1.95);
    estado.legenda = t < 1.35 ? 'Eu nunca menti\nna vida.' : '...cresceu?!';
  } else if (t < 4.0) {
    // Plano 2: angulo invertido, Zeca encara o nariz, suor
    cenaAtual = quarto.cena;
    montar(quarto, [zeca]);
    quarto.grupo.add(sombraZ);
    zeca.mesh.scale.setScalar(1.25);
    zeca.mesh.position.set(0.35, 1.72, 0.5);
    zeca.mesh.rotation.y = -0.16;
    sombraZ.position.set(0.35, 0.012, 0.5);
    zeca.atualizar({
      pose: 'busto', expressao: 'nervoso', camisa: '#E8452C', cabelo: 'tufo',
      narizCm: 10, olharX: 1, olharY: 0.8, suor: true, fase: t,
    });
    camera.fov = 40;
    camera.position.set(-0.45, 2.68, 6.45);
    camera.lookAt(0.3, 2.48, 0.3);
    estado.placar = 10;
    estado.legenda = 'Tá. Essa foi\na primeira.';
  } else if (t < 6.2) {
    // Plano 3: plano medio no quarto, regra nomeada
    cenaAtual = quarto.cena;
    montar(quarto, [zeca]);
    quarto.grupo.add(sombraZ);
    zeca.mesh.scale.setScalar(1.3);
    zeca.mesh.position.set(-0.7, 2.02, 0.2);
    zeca.mesh.rotation.y = 0.06;
    sombraZ.position.set(-0.7, 0.012, 0.2);
    const segundoCrescimento = suave(5.55, 6.1, t);
    const nariz = 10 + segundoCrescimento * 10;
    zeca.atualizar({
      pose: 'empe', expressao: t < 5.55 ? 'pensando' : 'surpreso',
      camisa: '#E8452C', calca: '#2B4C7E', cabelo: 'tufo',
      narizCm: nariz, olharX: 0.7, olharY: 0.5, fase: t,
    });
    camera.fov = 44;
    const dolly = suave(4.0, 6.2, t);
    camera.position.set(interp(1.5, 1.1, dolly), interp(2.9, 2.7, dolly), interp(8.6, 8.0, dolly));
    camera.lookAt(-0.3, 2.3, 0);
    estado.placar = nariz;
    estado.placarPulso = Math.max(0, t - 6.1);
    estado.legenda = t < 5.1 ? 'E se cada mentira\nfizesse o nariz crescer' : 'dez centímetros\nna hora?';
  } else if (t < 8.2) {
    // Plano 4: flashforward debate, politico nariz 3m enrolado no microfone
    cenaAtual = debate.cena;
    montar(debate, [politico]);
    debate.grupo.add(sombraP);
    politico.mesh.scale.setScalar(1.55);
    politico.mesh.position.set(-0.15, 2.18, -0.55);
    sombraP.position.set(-0.15, 0.03, -0.55);
    politico.atualizar({
      pose: 'debate', expressao: 'orgulhoso', camisa: '#1F2A44', cabelo: 'careca',
      gravata: true, narizCm: 300, olharX: 0.5, fase: t,
    });
    camera.fov = 42;
    const push = suave(6.2, 8.2, t);
    camera.position.set(interp(0.7, 0.4, push), interp(3.15, 3.0, push), interp(8.2, 7.6, push));
    camera.lookAt(0.1, 2.72, -0.6);
    estado.placar = 300;
    estado.legenda = 'No debate: três metros\nde nariz no microfone.';
  } else if (t < 10.0) {
    // Plano 5: rua comercial, vendedor grita e o nariz derruba a placa
    cenaAtual = rua.cena;
    montar(rua, [vendedor, zeca]);
    rua.grupo.add(sombraV, sombraZ);
    vendedor.mesh.scale.setScalar(1.32);
    vendedor.mesh.position.set(1.3, 2.08, -1.9);
    sombraV.position.set(1.3, 0.03, -1.9);
    const derruba = suave(9.25, 9.75, t);
    vendedor.atualizar({
      pose: 'apontando', expressao: 'gritando', camisa: '#189E8E', calca: '#5B3A8E',
      cabelo: 'bone', narizCm: 60 + derruba * 25, olharX: 0.6, fase: t,
    });
    rua.placa.rotation.z = -derruba * 0.85;
    rua.placa.position.y = 3.55 - derruba * derruba * 2.5;
    rua.placa.position.x = -0.4 + derruba * 0.7;
    zeca.mesh.scale.setScalar(1.22);
    zeca.mesh.position.set(-0.92, 1.98, -0.6);
    sombraZ.position.set(-0.92, 0.03, -0.6);
    zeca.atualizar({
      pose: 'empe', expressao: t < 9.25 ? 'pensando' : 'surpreso',
      camisa: '#E8452C', calca: '#2B4C7E', cabelo: 'tufo',
      narizCm: 20, olharX: 1, olharY: -0.2, fase: t,
    });
    rua.nuvens.position.x = Math.sin(t * 0.12) * 0.8;
    camera.fov = 46;
    camera.position.set(-0.35, 2.95, 8.3);
    camera.lookAt(0.3, 2.4, -1.8);
    estado.placar = 60;
    estado.legenda = t < 9.25 ? '"Promoção\nimperdível!"' : 'O nariz derrubou\na placa da loja.';
  } else {
    // Plano 6: card final binario sobre a rua, Zeca apontando
    cenaAtual = rua.cena;
    montar(rua, [zeca]);
    rua.grupo.add(sombraZ);
    rua.placa.rotation.z = -0.85;
    rua.placa.position.set(0.3, 1.05, 0.45);
    zeca.mesh.scale.setScalar(1.16);
    zeca.mesh.position.set(0, 1.22, 1.6);
    sombraZ.position.set(0, 0.03, 1.6);
    zeca.atualizar({
      pose: 'apontando', expressao: 'confiante', camisa: '#E8452C', calca: '#2B4C7E',
      cabelo: 'tufo', narizCm: 20, olharX: 0.3, fase: t,
    });
    rua.nuvens.position.x = Math.sin(t * 0.12) * 0.8;
    camera.fov = 44;
    camera.position.set(0, 3.05, 9.0);
    camera.lookAt(0, 2.85, 0);
    estado.placar = 20;
    estado.cardFinal = t - 10.0;
    estado.legenda = '';
  }

  camera.updateProjectionMatrix();
  renderer.render(cenaAtual, camera);
  desenharHUD(t, estado);
  return true;
};

window.__pronto = true;

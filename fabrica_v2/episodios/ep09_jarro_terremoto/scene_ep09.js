// EP09 jarro terremoto - molde EP04/Ricks: 2D contorno grosso grande sobre 3D claro,
// camera viva, legenda 1 palavra, CTA-maldicao meio, voto 1 vs 2. Deterministico t=f/30.
import * as THREE from 'three';
import { RicksCharacter2D } from './characters_ep09.js';
import { createDaylightSkyTexture } from './textures_ep09.js';

let TS = { blocos_legenda: [], palavras: [] };
export function definirTimestamps(ts) { if (ts) TS = ts; }
const FAST = new URLSearchParams(location.search).has('fast');
const renderer = new THREE.WebGLRenderer({ antialias: !FAST, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = !FAST;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = FAST ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
document.body.appendChild(renderer.domElement);
const hud = document.createElement('canvas');
hud.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
document.body.appendChild(hud);
const hx = hud.getContext('2d');
let W = 540, H = 960;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(44, 540 / 960, 0.1, 500);
export function ajustarTamanho(w, h) {
  W = w; H = h;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  hud.width = w; hud.height = h; hud.style.width = w + 'px'; hud.style.height = h + 'px';
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const M = (c, r = 0.85, m = 0.05) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 20) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); o.position.set(x, y, z); o.castShadow = true; return o; }
function sph(r, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat); o.position.set(x, y, z); o.castShadow = true; return o; }

// ceu + luz
const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16),
  new THREE.MeshBasicMaterial({ map: createDaylightSkyTexture(), side: THREE.BackSide }));
scene.add(sky);
const sun = new THREE.DirectionalLight(0xffe2b0, 2.5);
sun.position.set(18, 30, 14); sun.castShadow = !FAST;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -25; sun.shadow.camera.right = 25;
sun.shadow.camera.top = 25; sun.shadow.camera.bottom = -25;
scene.add(sun);
const hemi = new THREE.HemisphereLight(0xbfe3ff, 0xffe0b8, 0.85); scene.add(hemi);
const bounce = new THREE.DirectionalLight(0xff9a55, 0.45); bounce.position.set(-14, 8, 10); scene.add(bounce);
scene.fog = new THREE.Fog(0xcfe8ff, 55, 190);

// chao praca do palacio
const praca = new THREE.Group(); scene.add(praca);
const chao = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), M(0xd9c9a3, 1));
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; praca.add(chao);
for (let i = -4; i <= 4; i++) praca.add(box(0.18, 0.02, 60, M(0xbfae86, 1), i * 4, 0.01, 0));
// tapete vermelho
praca.add(box(7, 0.06, 26, M(0xa81e35, 0.95), 0, 0.03, 2));
// palacio ao fundo: muro, pilares vermelhos, telhado curvo (caixas inclinadas), torres
const palacio = new THREE.Group(); palacio.position.set(0, 0, -20); praca.add(palacio);
palacio.add(box(46, 13, 3, M(0xf3e3c2, 0.95), 0, 6.5, 0));
for (let i = -3; i <= 3; i++) palacio.add(cyl(0.55, 0.55, 13, M(0xb02a30, 0.7), i * 6.2, 6.5, 2.2));
palacio.add(box(50, 1.2, 7, M(0x274b73, 0.8), 0, 13.6, 1));
for (const s of [-1, 1]) { const t = box(10, 0.9, 7, M(0x274b73, 0.8), s * 26, 14.6, 1); t.rotation.z = s * 0.32; palacio.add(t); }
palacio.add(box(30, 5, 3, M(0xf3e3c2, 0.95), 0, 16.5, 0));
palacio.add(box(34, 1.1, 6, M(0x274b73, 0.8), 0, 19.4, 0.6));
for (const s of [-1, 1]) { const t = box(7, 0.8, 6, M(0x274b73, 0.8), s * 18.5, 20.2, 0.6); t.rotation.z = s * 0.35; palacio.add(t); }
palacio.add(box(7, 9, 0.6, M(0x6e1423, 0.8), 0, 4.5, 1.8)); // portao
for (const x of [-15, -9, 9, 15]) palacio.add(box(3.4, 4.6, 0.4, M(0x3a2c1c, 0.6), x, 7.5, 1.7));
// torres laterais + muralha
for (const s of [-1, 1]) {
  const tor = new THREE.Group(); tor.position.set(s * 26, 0, -12); praca.add(tor);
  tor.add(cyl(3.4, 4.0, 15, M(0xe8dcc0, 0.95), 0, 7.5, 0));
  tor.add(cyl(0.2, 5.2, 3.4, M(0x274b73, 0.8), 0, 16.7, 0));
  tor.add(sph(0.5, M(0xd4a017, 0.35, 0.8), 0, 18.8, 0));
  praca.add(box(18, 6, 2.4, M(0xe0d2ae, 0.95), s * 20, 3, -6));
}
// montanhas + arvores
for (const [x, z, r, h] of [[-55, -70, 26, 20], [45, -80, 32, 26], [0, -95, 40, 30], [-80, -40, 24, 16], [80, -45, 26, 18]]) {
  const mnt = cyl(0.5, r, h, M(0x7fae7a, 1), x, h / 2, z, 7); praca.add(mnt);
}
function arvore(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  g.add(cyl(0.22, 0.34, 2.4, M(0x6b4423, 1), 0, 1.2, 0));
  g.add(sph(1.7, M(0x2e8b57, 1), 0, 3.6, 0));
  g.add(sph(1.2, M(0x37a05f, 1), 1.1, 2.9, 0.4));
  g.add(sph(1.1, M(0x27804c, 1), -1.1, 3.0, -0.3));
  praca.add(g); return g;
}
const arvores = [arvore(-11, -4, 1.15), arvore(11.5, -5, 1.3), arvore(-15, 6, 1), arvore(15, 7, 1.1), arvore(-9, -13, 0.9), arvore(9.5, -14, 0.95)];
// nuvens
const nuvens = [];
for (let i = 0; i < 7; i++) {
  const g = new THREE.Group();
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8899bb, emissiveIntensity: 0.15 });
  g.add(sph(2.6, cm, 0, 0, 0)); g.add(sph(1.9, cm, 2.4, -0.3, 0)); g.add(sph(1.7, cm, -2.3, -0.4, 0));
  g.position.set(-45 + i * 15, 24 + (i % 3) * 4, -55 - (i % 2) * 18);
  g.scale.y = 0.55; praca.add(g); nuvens.push(g);
}
// lua (noite)
const lua = sph(3.2, new THREE.MeshBasicMaterial({ color: 0xf5f0d8 }), 26, 30, -70);
lua.visible = false; scene.add(lua);

// ---------- JARRO (estrela) ----------
const jarro = new THREE.Group(); jarro.position.set(2.3, 0, -1.2); jarro.scale.setScalar(0.78); scene.add(jarro);
const bronze = M(0x8a6a3b, 0.38, 0.85), ouro = M(0xd4a017, 0.3, 0.9), bronzeEsc = M(0x6e5327, 0.45, 0.8);
const pts = [];
for (const [r, y] of [[0.01, 0], [1.5, 0.05], [2.05, 0.5], [2.3, 1.4], [2.25, 2.6], [1.95, 3.6], [1.45, 4.15], [1.55, 4.45], [1.1, 4.75], [0.45, 5.05], [0.01, 5.2]]) pts.push(new THREE.Vector2(r, y));
const corpo = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), bronze);
corpo.castShadow = true; jarro.add(corpo);
jarro.add(cyl(2.42, 2.42, 0.28, bronzeEsc, 0, 1.05, 0, 40));
jarro.add(cyl(2.05, 2.05, 0.24, ouro, 0, 3.75, 0, 40));
jarro.add(sph(0.42, ouro, 0, 5.35, 0));
const dragoes = [], bolinhas = [], sapos = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
  const dx = Math.sin(a), dz = Math.cos(a);
  const d = new THREE.Group();
  d.position.set(dx * 2.05, 3.35, dz * 2.05); d.rotation.y = a;
  const pescoco = cyl(0.20, 0.30, 1.15, ouro, 0, 0.25, 0.35); pescoco.rotation.x = 0.7; d.add(pescoco);
  d.add(sph(0.42, ouro, 0, 0.62, 0.78)); // cabeca
  const focinho = box(0.5, 0.34, 0.75, ouro, 0, 0.48, 1.15); d.add(focinho);
  d.add(box(0.44, 0.14, 0.7, bronzeEsc, 0, 0.26, 1.18)); // mandibula
  for (const s of [-1, 1]) {
    d.add(sph(0.11, M(0x141414, 0.4), s * 0.24, 0.78, 1.0)); // olho
    const chifre = cyl(0.02, 0.11, 0.62, bronzeEsc, s * 0.26, 1.05, 0.55); chifre.rotation.x = -0.6; chifre.rotation.z = s * 0.35; d.add(chifre);
    const bigode = cyl(0.02, 0.035, 0.7, ouro, s * 0.3, 0.42, 1.35); bigode.rotation.z = s * 1.15; bigode.rotation.x = 0.4; d.add(bigode);
  }
  jarro.add(d); dragoes.push(d);
  const bola = sph(0.30, ouro, dx * 3.15, 3.62, dz * 3.15);
  jarro.add(bola); bolinhas.push(bola);
  const sapo = new THREE.Group(); sapo.position.set(dx * 3.35, 0, dz * 3.35); sapo.rotation.y = a + Math.PI;
  const verde = M(0x4a7c59, 0.8);
  const sb = sph(0.62, verde, 0, 0.48, 0); sb.scale.set(1, 0.82, 1.1); sapo.add(sb);
  sapo.add(cyl(0.40, 0.30, 0.3, M(0x2e4a36, 0.9), 0, 0.98, 0.12)); // boca aberta
  for (const s of [-1, 1]) { sapo.add(sph(0.16, verde, s * 0.3, 0.92, 0.38)); sapo.add(sph(0.08, M(0x141414, 0.4), s * 0.3, 0.98, 0.5)); }
  jarro.add(sapo); sapos.push(sapo);
}
// pendulo interno (revelacao 49-55: jarro abre / corte)
const pendulo = new THREE.Group(); pendulo.position.set(2.3, 3.7, -1.2); pendulo.visible = false; scene.add(pendulo);
pendulo.add(cyl(0.07, 0.07, 3.2, bronzeEsc, 0, -1.6, 0));
pendulo.add(sph(0.85, ouro, 0, -3.3, 0));
// cidade distante oeste (terremoto 44-49)
const cidadeOeste = new THREE.Group(); cidadeOeste.position.set(-38, 0, -30); scene.add(cidadeOeste);
for (let i = 0; i < 14; i++) {
  const h = 2.5 + (i % 4) * 1.1;
  const casa = box(3, h, 3, M([0xf3e3c2, 0xe8c9a0, 0xd9b48a][i % 3], 0.95), (i % 5) * 4.2 - 8, h / 2, Math.floor(i / 5) * 4.5);
  cidadeOeste.add(casa);
  const tel = cyl(0.1, 2.6, 1.2, M(0x274b73, 0.8), casa.position.x, h + 0.6, casa.position.z, 4);
  tel.rotation.y = Math.PI / 4; cidadeOeste.add(tel);
}
cidadeOeste.visible = false;
// placas diegeticas
function placa(texto, bg = '#FFC400', fg = '#141414') {
  const c = document.createElement('canvas'); c.width = 640; c.height = 300;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 640, 300);
  g.lineWidth = 18; g.strokeStyle = '#141414'; g.strokeRect(9, 9, 622, 282);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const linhas = texto.split('\n');
  g.font = `900 ${linhas.length > 1 ? 92 : 118}px Arial, sans-serif`;
  linhas.forEach((l, i) => g.fillText(l, 320, 150 + (i - (linhas.length - 1) / 2) * 108));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.74),
    new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.8 }));
  return o;
}
const placas = {
  ano: placa('ANO\n132', '#274b73', '#ffffff'),
  decoracao: placa('DECORAÇÃO?!', '#ffffff'),
  inutil: placa('JARRO\nINÚTIL', '#ffffff'),
  oeste: placa('OESTE! ⬅', '#d13038', '#ffffff'),
  terremoto: placa('TERREMOTO\nNO OESTE!', '#d13038', '#ffffff'),
};
for (const p of Object.values(placas)) { p.visible = false; scene.add(p); }
placas.ano.position.set(-3.4, 5.0, -5); placas.decoracao.position.set(2.0, 5.6, -3.5);
placas.inutil.position.set(-3.5, 4.6, -3.5); placas.oeste.position.set(-1.9, 5.4, -3.5);
placas.terremoto.position.set(-4.2, 6.2, -10);

// personagens EP04
const zeca = new RicksCharacter2D('driver_smug', 3.8); scene.add(zeca.mesh);
const imperador = new RicksCharacter2D('traffic_chief', 3.6); scene.add(imperador.mesh);
const mensageiro = new RicksCharacter2D('protester', 2.3); scene.add(mensageiro.mesh);
const corte1 = new RicksCharacter2D('protester', 2.25); scene.add(corte1.mesh);
const corte2 = new RicksCharacter2D('protester', 2.25); scene.add(corte2.mesh);
function overlayPernas() {
  const ctx = zeca.ctx; ctx.save();
  ctx.strokeStyle = '#22406e'; ctx.lineWidth = 36; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(298, 812); ctx.quadraticCurveTo(282, 868, 272, 908); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(368, 812); ctx.quadraticCurveTo(388, 868, 398, 908); ctx.stroke();
  ctx.fillStyle = '#060501';
  ctx.beginPath(); ctx.ellipse(262, 916, 30, 12, -0.04, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(410, 916, 30, 12, 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); zeca.texture.needsUpdate = true;
}
// coroa do imperador (overlay simples no topo da cabeca)
function overlayCoroa() {
  const ctx = imperador.ctx; ctx.save();
  ctx.fillStyle = '#d4a017'; ctx.strokeStyle = '#060501'; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(215, 128); ctx.lineTo(215, 58); ctx.lineTo(272, 108); ctx.lineTo(333, 38);
  ctx.lineTo(394, 108); ctx.lineTo(451, 58); ctx.lineTo(451, 128); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d13038'; ctx.beginPath(); ctx.arc(333, 102, 17, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); imperador.texture.needsUpdate = true;
}

function desenharCache(ch, state, overlay) {
  const bucket = Math.floor(state.t * 15);
  const key = bucket + '|' + (state.expr || '') + '|' + (state.shirt || '');
  if (ch.__cacheKey === key) { ch.__redrew = false; return; }
  ch.__cacheKey = key;
  ch.draw(state);
  if (overlay) overlay();
}
const CHAVES = new Set(['oito', 'dragões', 'jarro', 'bronze', 'riu', '132', 'inventor', 'terremotos', 'bolinha', 'sapo', 'imperador', 'decoração', 'nenhum', 'tremer', 'pai', 'comenta', 'segue', 'compartilha', 'curte', 'inútil', 'dias', 'nada', 'plim', 'oeste', 'gritando', 'prende', 'mensageiro', 'terremoto', 'pêndulo', 'invisível', 'direção', '1', '2', 'confiaria']);
function desenharHUD(t) {
  hx.clearRect(0, 0, W, H);
  // vinheta quente
  const vg = hx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,25,0,0.20)');
  hx.fillStyle = vg; hx.fillRect(0, 0, W, H);
  // CTA-maldicao card 23-28
  if (t >= 23 && t < 28) {
    const k = smooth(23, 23.35, t) * (1 - smooth(27.65, 28, t));
    const pop = 1 + 0.10 * Math.exp(-(t - 23) * 7) * Math.cos((t - 23) * 22);
    hx.save(); hx.translate(W / 2, H * 0.30); hx.scale(pop * k, pop * k); hx.globalAlpha = k;
    const bw = W * 0.88, bh = H * 0.185;
    hx.fillStyle = '#141414'; hx.strokeStyle = '#FFC400'; hx.lineWidth = W * 0.012;
    hx.beginPath(); hx.roundRect(-bw / 2, -bh / 2, bw, bh, W * 0.045); hx.fill(); hx.stroke();
    hx.textAlign = 'center'; hx.textBaseline = 'middle';
    hx.fillStyle = '#FFC400'; hx.font = `900 ${W * 0.082}px Arial, sans-serif`;
    hx.fillText('👶 VOCÊ VAI VIRAR', 0, -bh * 0.30);
    hx.fillText('PAI ESSE ANO! 😱', 0, -bh * 0.02);
    hx.fillStyle = '#ffffff'; hx.font = `800 ${W * 0.047}px Arial, sans-serif`;
    hx.fillText('se não quer: comenta, segue,', 0, bh * 0.26);
    hx.fillText('compartilha e curte!', 0, bh * 0.42);
    hx.restore();
  }
  // voto 55-60
  if (t >= 55) {
    const k = smooth(55, 55.4, t);
    hx.save(); hx.globalAlpha = k; hx.textAlign = 'center';
    for (const [x, txt, cor] of [[W * 0.27, '1 = CONFIO\nNO JARRO 🏺', '#1e9e6a'], [W * 0.73, '2 = SÓ QUANDO\nTREME 🌍', '#d13038']]) {
      hx.fillStyle = cor; hx.strokeStyle = '#141414'; hx.lineWidth = W * 0.01;
      hx.beginPath(); hx.roundRect(x - W * 0.21, H * 0.60, W * 0.42, H * 0.105, W * 0.04); hx.fill(); hx.stroke();
      hx.fillStyle = '#fff'; hx.font = `900 ${W * 0.052}px Arial, sans-serif`;
      txt.split('\n').forEach((l, i) => hx.fillText(l, x, H * 0.638 + i * H * 0.042));
    }
    hx.restore();
  }
  // legenda 1 palavra por vez
  const pal = (TS.palavras || []).find(p => t >= p.inicio_s && t < p.fim_s + 0.08);
  if (pal) {
    const limpa = pal.palavra.toLowerCase().replace(/[^a-zà-ÿ0-9]/gi, '');
    const chave = CHAVES.has(limpa);
    const pop = 1 + 0.16 * Math.exp(-(t - pal.inicio_s) * 14);
    hx.save(); hx.translate(W / 2, H * 0.848); hx.scale(pop, pop);
    hx.font = `900 ${W * 0.088}px Arial, sans-serif`;
    hx.textAlign = 'center'; hx.textBaseline = 'middle';
    hx.lineWidth = W * 0.02; hx.strokeStyle = '#000'; hx.lineJoin = 'round';
    const txt = pal.palavra.replace(/'/g, '');
    hx.strokeText(txt, 0, 0);
    hx.fillStyle = chave ? '#FFD83D' : '#ffffff';
    hx.fillText(txt, 0, 0);
    hx.restore();
  }
}

// camera por beat: [tIni, pos, alvo, fov]
const CAMS = [
  [0, [0.2, 3.8, 16.5], [0.2, 2.8, 0], 46],
  [5, [-8.5, 7.5, 19], [0, 3.2, -3], 52],
  [11, [4.8, 4.0, 14.5], [1.0, 2.9, 0], 44],
  [18, [-3.6, 3.6, 14], [-0.4, 2.6, 0], 45],
  [23, [-0.4, 3.4, 11.5], [-1.6, 2.5, 1], 40],
  [28, [-9.5, 6.5, 20], [0, 2.8, -2], 52],
  [35, [3.8, 3.8, 13.5], [0.8, 2.8, 0], 42],
  [42, [-7.5, 7.0, 21], [-2.5, 3.2, -5], 52],
  [49, [0.4, 4.8, 15], [1.4, 2.8, 0], 44],
  [55, [0, 4.0, 17], [0.2, 2.8, 0], 46],
];
export function renderFrame(tRaw) {
  const t = clamp(tRaw, 0, 59.999);
  const noite = smooth(34.2, 35.2, t) * (1 - smooth(41.2, 42.2, t));
  const porSol = smooth(28, 31, t) * (1 - smooth(41.2, 43, t));
  sun.intensity = lerp(2.5, 0.35, noite) + porSol * 0.2; hemi.intensity = lerp(0.85, 0.28, noite); bounce.intensity = lerp(0.45, 0.12, noite);
  sun.color.setHSL(0.09, 0.75, lerp(0.78, 0.62, porSol));
  sky.material.color.setScalar(lerp(1, 0.16, noite));
  lua.visible = noite > 0.4;
  scene.fog.color.setRGB(lerp(0.81, 0.10, noite), lerp(0.91, 0.13, noite), lerp(1, 0.28, noite));
  nuvens.forEach((n, i) => { n.position.x += Math.sin(t * 0.11 + i) * 0.004; });

  // jarro: tremor leve no PLIM e no terremoto; abre no pendulo
  const tremor = (t > 35.6 && t < 37.5) ? Math.sin(t * 55) * 0.02 * Math.exp(-(t - 35.6) * 1.6)
    : (t > 44.5 && t < 49) ? Math.sin(t * 42) * 0.03 : 0;
  jarro.position.x = 2.3 + tremor;
  jarro.rotation.z = tremor * 0.4;
  const abertura = smooth(49.2, 50.2, t) * (1 - smooth(54.4, 55, t));
  corpo.material.transparent = abertura > 0.02;
  corpo.material.opacity = 1 - abertura * 0.82;
  pendulo.visible = abertura > 0.05;
  pendulo.rotation.z = Math.sin(t * 2.6) * 0.34 * abertura;
  pendulo.rotation.x = Math.cos(t * 2.1) * 0.14 * abertura;
  // bolinha do oeste (indice 6 ~ -x) cai no PLIM 36.6 e fica no sapo
  bolinhas.forEach((b, i) => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    let y = 3.62 + Math.sin(t * 2.2 + i * 1.3) * 0.03;
    if (i === 6) {
      const queda = smooth(36.6, 37.05, t);
      y = lerp(y, 1.12, queda * queda);
      b.position.x = lerp(Math.sin(a) * 3.15, Math.sin(a) * 3.35, queda);
      b.position.z = lerp(Math.cos(a) * 3.15, Math.cos(a) * 3.35, queda);
    }
    b.position.y = y;
  });
  dragoes.forEach((d, i) => { d.rotation.x = Math.sin(t * 1.8 + i) * 0.045; });
  sapos.forEach((s, i) => { const p = 1 + Math.sin(t * 3 + i * 2) * 0.03; s.scale.set(p, 2 - p, p); });
  cidadeOeste.visible = t >= 42;
  if (cidadeOeste.visible) {
    const k = smooth(44.5, 46, t);
    cidadeOeste.position.y = -k * 0.4 + (t > 44.5 && t < 49 ? Math.sin(t * 38) * 0.09 : 0);
    cidadeOeste.rotation.z = k * 0.035;
  }
  placas.ano.visible = t >= 5 && t < 11;
  placas.decoracao.visible = t >= 15.2 && t < 18;
  placas.inutil.visible = t >= 29.5 && t < 35;
  placas.oeste.visible = t >= 38.6 && t < 42;
  placas.terremoto.visible = t >= 46.8 && t < 49;
  for (const p of Object.values(placas)) if (p.visible) p.position.y += Math.sin(t * 2.4) * 0.0016;

  // personagens: posicoes/expressoes por beat
  let zExpr = 'smug_grin';
  if (t < 5) { zeca.mesh.position.set(-1.55, 0, 3.4); }
  else if (t < 11) { zeca.mesh.position.set(-1.55, 0, 3.4); }
  else if (t < 18) { zeca.mesh.position.set(-1.55, 0, 3.4); zExpr = 'defeated_sigh'; }
  else if (t < 23) { zeca.mesh.position.set(-1.55, 0, 3.4); }
  else if (t < 28) { zeca.mesh.position.set(-1.35, 0, 3.8); zExpr = 'laugh_accel'; }
  else if (t < 35) { zeca.mesh.position.set(-1.55 + Math.sin(t * 0.7) * 0.5, 0, 3.4); zExpr = 'defeated_sigh'; }
  else if (t < 42) { zeca.mesh.position.set(-1.55, 0, 3.4); zExpr = t < 36.6 ? 'frozen_grip' : 'shock_crash'; }
  else if (t < 49) { zeca.mesh.position.set(-1.55, 0, 3.4); zExpr = 'laugh_accel'; }
  else if (t < 55) { zeca.mesh.position.set(-1.55, 0, 3.4); }
  else { zeca.mesh.position.set(-1.55, 0, 3.4); zExpr = 'laugh_accel'; }
  zeca.mesh.position.y += Math.abs(Math.sin(t * 5.2)) * 0.07;
  zeca.mesh.rotation.y = Math.sin(t * 1.4) * 0.08;
  zeca.faceCamera(camera); desenharCache(zeca, { t, localT: t % 4, expr: zExpr, beltProgress: 0 }, overlayPernas);

  imperador.mesh.visible = (t >= 5 && t < 28) || (t >= 42 && t < 55);
  if (imperador.mesh.visible) {
    imperador.mesh.position.set(3.55, 0.35, 3.2);
    imperador.mesh.position.y += Math.abs(Math.sin(t * 6.8)) * (t < 18 ? 0.10 : 0.04); // rindo quicando
    imperador.mesh.rotation.z = Math.sin(t * 6.8) * (t < 18 ? 0.05 : 0.015);
    imperador.faceCamera(camera); desenharCache(imperador, { t, localT: t % 4, expr: t >= 46.8 ? 'shock_crash' : 'laugh_accel' }, overlayCoroa);
  }
  mensageiro.mesh.visible = t >= 42 && t < 55;
  if (mensageiro.mesh.visible) {
    const entra = smooth(44.8, 46.2, t);
    mensageiro.mesh.position.set(lerp(-11, -5.6, entra), Math.abs(Math.sin(t * 9)) * 0.12, 0.4);
    mensageiro.faceCamera(camera); desenharCache(mensageiro, { t, shirt: '#7a3fa0', phase: 2.9 });
  }
  corte1.mesh.visible = corte2.mesh.visible = t < 18;
  if (corte1.mesh.visible) {
    corte1.mesh.position.set(-4.0, Math.abs(Math.sin(t * 7.3)) * 0.09, -2.2);
    corte2.mesh.position.set(5.0, Math.abs(Math.sin(t * 7.9 + 2)) * 0.09, -1.4);
    corte1.faceCamera(camera); desenharCache(corte1, { t, shirt: '#1e9e6a', phase: 0.6 });
    corte2.faceCamera(camera); desenharCache(corte2, { t, shirt: '#c2571b', phase: 3.4 });
  }

  // camera viva
  let ci = 0;
  for (let i = 0; i < CAMS.length; i++) if (t >= CAMS[i][0]) ci = i;
  const [, pos, alvo, fov] = CAMS[ci];
  const punch = (t > 23 && t < 23.6) || (t > 36.6 && t < 37.2) ? 0.92 : 1;
  camera.position.set(
    pos[0] + Math.sin(t * 0.9) * 0.16,
    pos[1] + Math.sin(t * 1.25 + 1) * 0.10,
    pos[2] * punch + Math.cos(t * 0.7) * 0.12);
  camera.fov = lerp(camera.fov, fov, 0.24); camera.updateProjectionMatrix();
  camera.lookAt(alvo[0], alvo[1], alvo[2]);
  camera.rotation.z += Math.sin(t * 0.8) * 0.008; // roll drone

  renderer.render(scene, camera);
  desenharHUD(t);
}
window.__captureJpeg = (q = 0.92) => {
  // compoe 3D + HUD
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.drawImage(renderer.domElement, 0, 0, W, H);
  g.drawImage(hud, 0, 0, W, H);
  return c.toDataURL('image/jpeg', q);
};

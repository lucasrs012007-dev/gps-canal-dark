// EP26 DEMO v3 (15s) — v3: P1 sala única (roomGroup) + worldState persistente (sofá nunca reseta entre cortes, eixo 180° fixo);
// P2 gancho easeOutCubic já em movimento no frame 0; P3 Bia com eyeline calculado pro Zeca + riso ~2s amortecido;
// P4 match cut 23:58→03:00 no MESMO eixo (abajur apagado, só luar) + micro-tranco 11.5–12.5; P5 garras em contato → tranco → freeze chocado.
// Sem partículas, sem lip-sync, sem textura nova.
// (histórico v2) — "E se alguém mudasse seus móveis toda noite?"
// Ajustes Gemini/Lucas v2: sofá JÁ deslizando no frame 0 com referência fixa (tapete, rodapé, janela, sombras);
// corte pra reação em 1.5s; riso cético curto (6.3–8.3 = 2.0s); nos 15s só SOFÁ + CÉTICA + PISTA PARCIAL
// (dedos segurando o sofá por baixo) — sem revelação completa (sem criatura inteira, sem olhos acendendo).
// Molde EP04/Ricks: 2D contorno grosso (personagens em canvas) sobre 3D claro (Three.js).
// Demo SEM voz: legenda placeholder (timestamps.json "estimado"). Cada quadro = renderFrame(t) puro (determinístico).
import * as THREE from 'three';
export const DUR = 15.0, FPS = 30;
// Área limpa (safe area) do QA: fora dela fica a UI das plataformas (topo, coluna de botões à direita, faixa da legenda/descrição)
export const SAFE = { l: .06, r: .86, t: .09, b: .80 };
// Tempos dos planos (s)
export const T = {
  reacao: 1.5, manha: 3.0, dupla: 5.3, close: 6.6, noite: 8.3, insert: 9.9, nv: 11.5, zoom: 13.2, fim: DUR,
  risoIni: 6.3, risoFim: 8.3, zeca2: 13.9, freeze: 14.45,
};
export const PLANOS = [
  ['P0', 0, T.reacao, 'Gancho: sofá já deslizando no frame 0, câmera travada, refs fixas'],
  ['P1', T.reacao, T.manha, 'Reação: close do Zeca na porta, !?'],
  ['P2', T.manha, T.dupla, 'Manhã: bagunça + café derramado (punch-in)'],
  ['P3', T.dupla, T.close, '3/4: Zeca explica, Bia cética; explode no riso em 6.3s'],
  ['P4', T.close, T.noite, 'Close do riso cético (riso 6.3–8.3 = 2.0s)'],
  ['P5', T.noite, T.insert, 'Noite: Zeca arma o celular'],
  ['P6', T.insert, T.nv, '23:58 plano aberto da sala, abajur aceso (eixo CAMK)'],
  ['P7', T.nv, T.zeca2, 'MATCH CUT 03:00 mesmo eixo, só luar; micro-tranco 11.85; garras 12.5 → tranco 12.95'],
  ['P8', T.zeca2, T.fim, 'Zeca na porta (mesmo eixo do P1), olhar chocado pro sofá → freeze 14.45'],
];
let TS = { palavras: [], duracao_s: DUR }; export function definirTimestamps(ts) { if (ts) TS = ts; }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);
const hud = document.createElement('canvas'); hud.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
document.body.appendChild(hud); const hx = hud.getContext('2d');
let W = 540, H = 960;
const scene = new THREE.Scene();
// P1: UMA sala só. Todo cenário, móveis e personagens moram no roomGroup (escala positiva: a sala nunca é espelhada).
export const roomGroup = new THREE.Group(); scene.add(roomGroup);
const camera = new THREE.PerspectiveCamera(42, 540 / 960, 0.1, 200);
export function ajustarTamanho(w, h) {
  W = w; H = h; renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  hud.width = w; hud.height = h; hud.style.width = w + 'px'; hud.style.height = h + 'px';
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
const sm = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const frac = v => v - Math.floor(v);
const hash = n => frac(Math.sin(n * 91.7 + 13.1) * 43758.5453);
const INK = '#0b0f19';
const inkMat = new THREE.MeshBasicMaterial({ color: 0x0b0f19, side: THREE.BackSide });
const M = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
function ctex(w, h, fn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
// contorno grosso "inverted hull" nos props 3D (mesmo traço dos personagens 2D)
function outline(mesh, th = .045) {
  const g = mesh.geometry; g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s);
  if (Math.min(s.x, s.y, s.z) < 1e-3) return mesh;
  const o = new THREE.Mesh(g, inkMat); o.scale.set(1 + 2 * th / s.x, 1 + 2 * th / s.y, 1 + 2 * th / s.z); o.userData.ink = true;
  mesh.add(o); return mesh;
}
function box(p, w, h, d, mat, x = 0, y = 0, z = 0, ol = .045) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  if (ol) outline(o, ol); p.add(o); return o;
}
function cyl(p, rt, rb, h, mat, x = 0, y = 0, z = 0, ol = .035) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  if (ol) outline(o, ol); p.add(o); return o;
}

// ---------------- LUZ PADRÃO: Key + Hemisphere + Rim (+ abajur/corredor quentes à noite) ----------------
// Key SEMPRE do mesmo ângulo (frente-direita) em todas as cenas; a noite muda cor/intensidade e o rim vem da janela.
const hemi = new THREE.HemisphereLight(0xfff4e6, 0xe8b98a, 1.15); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe6c0, 2.6); key.position.set(9, 16, 12); key.castShadow = true;
key.shadow.mapSize.set(1536, 1536); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
key.shadow.bias = -0.0005; key.shadow.radius = 4; scene.add(key);
const rim = new THREE.DirectionalLight(0xbfe2ff, 1.0); rim.position.set(-8, 10, -14); scene.add(rim);
const lampLight = new THREE.PointLight(0xffb45e, 0, 12, 1.6); scene.add(lampLight);
const luzCorredor = new THREE.PointLight(0xffc27a, 0, 12, 1.4); luzCorredor.position.set(-10.2, 4.6, -1.3); scene.add(luzCorredor);
function setLuz(modo) {
  key.position.set(9, 16, 12);
  if (modo === 'dia') {
    scene.background = new THREE.Color(0xf6e7cf); scene.fog = new THREE.Fog(0xf6e7cf, 40, 90);
    hemi.color.set(0xfff4e6); hemi.groundColor.set(0xe8b98a); hemi.intensity = 1.15;
    key.color.set(0xffe6c0); key.intensity = 2.6;
    rim.color.set(0xbfe2ff); rim.intensity = 1.0; rim.position.set(-8, 10, -14);
    lampLight.intensity = 0; luzCorredor.intensity = 0; renderer.toneMappingExposure = 1.12;
    windowGlass.material.map = texCeuDia; tvTela.material.color.set(0x1a2230);
  } else if (modo === 'noite') { // noite "clara": azul legível, nunca escuro sobre escuro
    scene.background = new THREE.Color(0x2b3566); scene.fog = new THREE.Fog(0x2b3566, 40, 90);
    hemi.color.set(0xb4c2ff); hemi.groundColor.set(0x51468a); hemi.intensity = 1.35;
    key.color.set(0xc8d6ff); key.intensity = 1.6;
    rim.color.set(0x9cc0ff); rim.intensity = 1.7; rim.position.set(4, 9, -14); // luar pela janela = contorno
    if (!lampLight.userData.off) lampLight.intensity = 30; renderer.toneMappingExposure = 1.2;
    windowGlass.material.map = texCeuNoite; tvTela.material.color.set(0x0e1426);
  } else if (modo === 'lua') { // 03:00: abajur APAGADO, só luar (key fria vinda do lado da janela + rim); azul legível
    scene.background = new THREE.Color(0x1f2a55); scene.fog = new THREE.Fog(0x1f2a55, 40, 90);
    hemi.color.set(0x8fa4e8); hemi.groundColor.set(0x2a2850); hemi.intensity = .95;
    key.color.set(0xaac4ff); key.intensity = 1.9; key.position.set(12, 15, 4);
    rim.color.set(0xcfe0ff); rim.intensity = 1.6; rim.position.set(4, 9, -14);
    lampLight.intensity = 0; luzCorredor.intensity = 0; renderer.toneMappingExposure = 1.15;
    windowGlass.material.map = texCeuNoite; tvTela.material.color.set(0x0e1426);
  } else { // 'nv' visão noturna da câmera do celular (infravermelho)
    scene.background = new THREE.Color(0x0b3a18); scene.fog = new THREE.Fog(0x0b3a18, 14, 40);
    hemi.color.set(0x9dffb0); hemi.groundColor.set(0x145c26); hemi.intensity = 1.7;
    key.color.set(0xb8ffc4); key.intensity = 1.5;
    rim.color.set(0x7dff9a); rim.intensity = 1.2; rim.position.set(4, 9, -14);
    lampLight.intensity = 0; luzCorredor.intensity = 0; renderer.toneMappingExposure = 1.15;
    windowGlass.material.map = texCeuNoite; tvTela.material.color.set(0x0e2a14);
  }
  windowGlass.material.needsUpdate = true;
}

// ---------------- SALA (3D claro) ----------------
const texPiso = ctex(512, 512, g => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = ['#d9a66a', '#cf9a5c', '#e0b077', '#c98f55'][i % 4]; g.fillRect(0, i * 64, 512, 64);
    g.strokeStyle = 'rgba(90,50,20,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke();
    g.fillStyle = 'rgba(90,50,20,.55)'; g.fillRect((i * 211) % 512, i * 64, 4, 64);
    g.strokeStyle = 'rgba(120,70,30,.22)'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.beginPath(); const y = i * 64 + 12 + k * 13; g.moveTo(0, y); g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2); g.stroke(); }
  }
}, 8, 10);
const texParede = ctex(512, 512, g => {
  g.fillStyle = '#f4e2c2'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(232,150,110,.16)'; g.fillRect(x, 0, 26, 512); }
  g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 97) % 512, (i * 151) % 512, 5, 0, 7); g.fill(); }
}, 9.6, 3.64);
function ceuTex(noite) {
  return ctex(512, 512, g => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    if (noite) { gr.addColorStop(0, '#1b2350'); gr.addColorStop(1, '#4b5a9e'); } else { gr.addColorStop(0, '#3fa2ee'); gr.addColorStop(1, '#bfe6ff'); }
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    if (noite) {
      g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(360, 140, 58, 0, 7); g.fill();
      g.fillStyle = '#1b2350'; g.beginPath(); g.arc(388, 122, 50, 0, 7); g.fill();
      g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i * 131) % 512, (i * 71) % 300, 3, 3);
    } else {
      g.fillStyle = 'rgba(255,255,255,.95)';
      for (const [cx, cy, s] of [[140, 160, 1], [380, 260, .8]]) for (const [dx, dy, r] of [[-50, 8, 38], [0, -14, 52], [52, 8, 40]]) { g.beginPath(); g.ellipse(cx + dx * s, cy + dy * s, r * s, r * .6 * s, 0, 0, 7); g.fill(); }
      g.fillStyle = '#7fcf6a'; g.fillRect(0, 430, 512, 82); g.fillStyle = '#5bb352';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(40 + i * 90, 430, 50, Math.PI, 0); g.fill(); }
    }
  });
}
const texCeuDia = ceuTex(false), texCeuNoite = ceuTex(true);
const sala = new THREE.Group(); roomGroup.add(sala);
const piso = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), new THREE.MeshStandardMaterial({ map: texPiso, roughness: .75 }));
piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0, 6); piso.receiveShadow = true; sala.add(piso);
const matParede = new THREE.MeshStandardMaterial({ map: texParede, roughness: .95 });
const paredeFundo = new THREE.Mesh(new THREE.PlaneGeometry(48, 20), matParede); paredeFundo.position.set(0, 10, -7.2); paredeFundo.receiveShadow = true; sala.add(paredeFundo);
const paredeEsq = new THREE.Mesh(new THREE.PlaneGeometry(48, 20), matParede); paredeEsq.rotation.y = Math.PI / 2; paredeEsq.position.set(-11.5, 10, 6); paredeEsq.receiveShadow = true; sala.add(paredeEsq);
box(sala, 48, .5, .2, M(0xffffff), 0, .25, -7.1, 0); box(sala, .2, .5, 48, M(0xffffff), -11.4, .25, 6, 0); // rodapés
// porta na parede esquerda (à noite fica aberta: corredor aceso atrás do Zeca)
box(sala, .25, 6.6, .35, M(0xffffff), -11.3, 3.3, -3.2); box(sala, .25, 6.6, .35, M(0xffffff), -11.3, 3.3, 0.6);
box(sala, .25, .35, 4.15, M(0xffffff), -11.3, 6.6, -1.3);
const porta = box(sala, .1, 6.4, 3.7, M(0xb9784a), -11.38, 3.2, -1.3, 0);
const corredor = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 6.4), new THREE.MeshBasicMaterial({ map: ctex(256, 440, g => {
  const gr = g.createLinearGradient(0, 0, 0, 440); gr.addColorStop(0, '#ffe3a6'); gr.addColorStop(1, '#e9a35a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 440);
  g.fillStyle = 'rgba(160,90,40,.35)'; g.fillRect(0, 330, 256, 110); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(150, 60, 70, 150);
}), toneMapped: false }));
corredor.rotation.y = Math.PI / 2; corredor.position.set(-11.44, 3.2, -1.3); corredor.visible = false; sala.add(corredor);
// janela no fundo
const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), new THREE.MeshBasicMaterial({ map: texCeuDia, toneMapped: false })); windowGlass.position.set(4.2, 5.0, -7.15); sala.add(windowGlass);
for (const [w, h, x, y] of [[4.6, .3, 4.2, 6.95], [4.6, .3, 4.2, 3.05], [.3, 4.2, 2.05, 5.0], [.3, 4.2, 6.35, 5.0], [.18, 3.6, 4.2, 5.0], [4.2, .14, 4.2, 5.0]])
  box(sala, w, h, .25, M(0xffffff), x, y, -7.05, .03);
box(sala, 1.3, 4.8, .2, M(0xe5484d, .95), 1.25, 4.9, -6.95); box(sala, 1.3, 4.8, .2, M(0xe5484d, .95), 7.15, 4.9, -6.95);
// quadro (vira de cabeça pra baixo de manhã)
const quadro = new THREE.Group(); quadro.position.set(-4.6, 5.2, -7.05); sala.add(quadro);
box(quadro, 2.4, 1.7, .12, M(0x8a5a2b), 0, 0, 0, .035);
const texQuadro = ctex(256, 180, g => { g.fillStyle = '#9fd8f7'; g.fillRect(0, 0, 256, 180); g.fillStyle = '#4caf50'; g.beginPath(); g.moveTo(0, 180); g.lineTo(80, 70); g.lineTo(150, 180); g.fill(); g.fillStyle = '#2e8b40'; g.beginPath(); g.moveTo(90, 180); g.lineTo(180, 50); g.lineTo(256, 180); g.fill(); g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(205, 40, 22, 0, 7); g.fill(); });
const quadroImg = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.4), new THREE.MeshStandardMaterial({ map: texQuadro })); quadroImg.position.z = .07; quadro.add(quadroImg);
// tapete (referência fixa do gancho: anéis concêntricos)
const tapete = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshStandardMaterial({ map: ctex(256, 256, g => { g.fillStyle = '#f2c14e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#e07a3a'; g.lineWidth = 14; for (let r = 30; r < 130; r += 34) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } }), roughness: 1 }));
tapete.rotation.x = -Math.PI / 2; tapete.position.set(0, .02, -1.6); tapete.receiveShadow = true; sala.add(tapete);

// SOFÁ (protagonista dos móveis) — origem no chão, frente = +z
const sofa = new THREE.Group(); roomGroup.add(sofa);
const mSofa = M(0x2fb3a8, .9), mSofaD = M(0x23897f, .9), mAlmof = M(0xffd166, .95);
box(sofa, 5.0, .9, 2.0, mSofa, 0, .75, 0);           // assento base (fundo em y=.30, frente em z=+1.0)
box(sofa, 5.0, 1.7, .55, mSofaD, 0, 1.9, -.75);      // encosto
for (const s of [-1, 1]) box(sofa, .55, 1.45, 2.0, mSofaD, s * 2.5, 1.0, 0); // braços
for (const s of [-1, 1]) box(sofa, 2.2, .38, 1.4, mSofa, s * 1.13, 1.38, .15, .035); // almofadas assento
box(sofa, .9, .9, .3, mAlmof, -1.6, 2.0, -.35, .03).rotation.z = .2;
for (const sx of [-2.2, 2.2]) for (const sz of [-.8, .8]) cyl(sofa, .09, .07, .3, M(0x5a3a1a), sx, .15, sz, 0);
const sofaSombra = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .3, depthWrite: false }));
sofaSombra.rotation.x = -Math.PI / 2; sofaSombra.position.y = .03; roomGroup.add(sofaSombra);
// PISTA PARCIAL: dedos peludos segurando a borda de baixo do assento (sprite 2D colado na frente do sofá = contato real)
// v3 (P5 zero clipping): a base do sprite fica EXATAMENTE no pé do sofá (y=0 local, acima do tapete), 0.03 à frente do contorno
// da face do assento: nada entra no piso nem no estofado. O pulso sai do vão escuro sob o assento.
export const PCW = 512, PCH = 552, PX_U = 512, PATA_W = PCW / PX_U, PATA_H = PCH / PX_U, PATA_BAIXO = 0, PATA_X = 1.35, PATA_Z = 1.0 + .075;
const BORDA = PCH - (.30 + PATA_BAIXO) * PX_U; // linha do fundo do assento (y=.30 no sofá) no canvas
const pataCv = document.createElement('canvas'); pataCv.width = PCW; pataCv.height = PCH; const pataG = pataCv.getContext('2d');
const pataTex = new THREE.CanvasTexture(pataCv); pataTex.colorSpace = THREE.SRGBColorSpace;
const pata = new THREE.Mesh(new THREE.PlaneGeometry(PATA_W, PATA_H).translate(0, PATA_H / 2 - PATA_BAIXO, 0),
  new THREE.MeshStandardMaterial({ map: pataTex, emissive: 0x6a6a78, emissiveMap: pataTex, alphaTest: .45, roughness: 1 }));
pata.position.set(PATA_X, 0, PATA_Z); pata.visible = false; sofa.add(pata);
function desenhaPata(t, k, puxa, apertoIn) {
  const g = pataG; g.clearRect(0, 0, PCW, PCH);
  const aperto = apertoIn ?? ease(k) * (1 - puxa); // força da pegada: amassa o estofado em volta das garras
  // marcas no estofado (ficam no lugar enquanto os dedos apertam)
  if (aperto > .05 && puxa <= 0) { // só durante a pegada (na retração somem junto: nada flutuando)
    g.save(); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const fx = 172 + i * 56, top = BORDA - [138, 162, 156, 128][i] - 34;
      g.beginPath(); g.moveTo(fx - 20, top + 6); g.quadraticCurveTo(fx - 10, top - 10 * aperto, fx - 2, top - 2); g.stroke();
      g.beginPath(); g.moveTo(fx + 4, top - 2); g.quadraticCurveTo(fx + 14, top - 10 * aperto, fx + 22, top + 6); g.stroke();
    }
    g.restore();
  }
  const off = (1 - ease(k)) * 240 + ease(puxa) * 330;
  g.save(); g.translate(0, off); g.lineJoin = 'round'; g.lineCap = 'round';
  const fur = '#4a4360', furD = '#2b2636', furL = '#6b6285';
  // costas da mão/pulso no vão escuro sob o sofá
  g.fillStyle = furD; g.strokeStyle = INK; g.lineWidth = 12;
  g.beginPath(); g.moveTo(150, PCH + 60); g.lineTo(138, BORDA + 18); g.quadraticCurveTo(256, BORDA - 26, 374, BORDA + 18); g.lineTo(362, PCH + 60); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 7; // tufos de pelo no pulso
  for (const [px, py, s] of [[140, BORDA + 70, -1], [372, BORDA + 64, 1], [146, BORDA + 120, -1], [366, BORDA + 118, 1]]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * 22, py - 10); g.lineTo(px + 2, py + 14); g.stroke(); }
  // 4 dedos compridos subindo pela frente do assento, nós marcados, garras claras cravadas no estofado
  for (let i = 0; i < 4; i++) {
    const fx = 172 + i * 56, len = [138, 162, 156, 128][i] + Math.sin(t * 9 + i * 1.7) * 4 * (1 - aperto * .6), curl = Math.sin(t * 7 + i * 1.3) * 4;
    const x0 = fx - 24 + curl * .3, topo = BORDA - len;
    g.fillStyle = fur; g.strokeStyle = INK; g.lineWidth = 11;
    rr(g, x0, topo, 48, len + 46, 24); g.fill(); g.stroke();
    g.save(); rr(g, x0, topo, 48, len + 46, 24); g.clip(); g.fillStyle = furL; g.fillRect(x0 + 6, topo, 12, len + 46); g.restore(); // brilho de um lado
    g.strokeStyle = INK; g.lineWidth = 5; // nós dos dedos
    for (const kk of [.36, .66]) { const yy = BORDA - len * kk; g.beginPath(); g.moveTo(fx - 14, yy); g.quadraticCurveTo(fx, yy + 8, fx + 14, yy); g.stroke(); }
    g.lineWidth = 4; // pelos saindo das laterais
    for (const kk of [.2, .5, .8]) { const yy = BORDA - len * kk; g.beginPath(); g.moveTo(x0 + 2, yy); g.lineTo(x0 - 9, yy - 8); g.stroke(); g.beginPath(); g.moveTo(x0 + 46, yy + 4); g.lineTo(x0 + 57, yy - 4); g.stroke(); }
    // garra: gancho claro e pontudo saindo da ponta do dedo (lê na visão noturna, sem mostrar mais nada)
    const gx = fx + curl * .3, gy = topo + 6;
    g.fillStyle = '#fffbea'; g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath(); g.moveTo(gx - 14, gy + 4); g.quadraticCurveTo(gx - 12, gy - 30, gx + 6, gy - 40); g.quadraticCurveTo(gx + 2, gy - 18, gx + 14, gy + 4); g.closePath(); g.fill(); g.stroke();
  }
  g.restore(); pataTex.needsUpdate = true;
}
// poltrona
const poltrona = new THREE.Group(); roomGroup.add(poltrona);
box(poltrona, 2.0, .8, 1.8, M(0xe86f4a), 0, .7, 0); box(poltrona, 2.0, 1.4, .45, M(0xc9583a), 0, 1.6, -.7);
for (const s of [-1, 1]) box(poltrona, .4, 1.1, 1.8, M(0xc9583a), s * 1.0, .95, 0);
// mesa de centro
const mesa = new THREE.Group(); roomGroup.add(mesa);
box(mesa, 3.0, .2, 1.6, M(0xb5794a), 0, .95, 0); for (const sx of [-1.3, 1.3]) for (const sz of [-.6, .6]) box(mesa, .16, .9, .16, M(0x8a5a2b), sx, .45, sz, .025);
// rack + TV
const rack = new THREE.Group(); rack.position.set(7.6, 0, -6.1); roomGroup.add(rack);
box(rack, 4.2, 1.3, 1.2, M(0xf0f0ea), 0, .65, 0); box(rack, 3.6, 2.1, .18, M(0x1c1f26), 0, 2.45, 0);
const tvTela = box(rack, 3.3, 1.8, .05, new THREE.MeshBasicMaterial({ color: 0x1a2230 }), 0, 2.45, .1, 0);
// abajur de pé
const abajur = new THREE.Group(); roomGroup.add(abajur);
cyl(abajur, .5, .6, .15, M(0x2a2f3a), 0, .08, 0); cyl(abajur, .06, .06, 3.8, M(0x2a2f3a), 0, 2.0, 0, .02);
const cupula = cyl(abajur, .55, .9, 1.0, new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffc46b, emissiveIntensity: 0 }), 0, 4.2, 0);
const abajurSombra = new THREE.Mesh(new THREE.CircleGeometry(.9, 24), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .3, depthWrite: false }));
abajurSombra.rotation.x = -Math.PI / 2; abajurSombra.position.y = .035; abajur.add(abajurSombra);
// planta
const planta = new THREE.Group(); roomGroup.add(planta);
cyl(planta, .55, .42, 1.0, M(0xd9643a), 0, .5, 0);
for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.45, 14, 10), M(0x3fae5a, .9)); f.scale.set(1, 1.7, .5); const a = i / 7 * Math.PI * 2; f.position.set(Math.cos(a) * .4, 1.7 + (i % 2) * .4, Math.sin(a) * .4); f.rotation.set(Math.sin(a) * .5, 0, Math.cos(a) * .5); f.castShadow = true; outline(f, .03); planta.add(f); }
// mesinha lateral + tripé + celular (armadilha)
const lateral = new THREE.Group(); lateral.position.set(5.4, 0, 1.4); roomGroup.add(lateral);
box(lateral, 1.6, .14, 1.3, M(0xb5794a), 0, 1.65, 0); for (const sx of [-.65, .65]) for (const sz of [-.5, .5]) box(lateral, .1, 1.6, .1, M(0x8a5a2b), sx, .8, sz, .02);
const tripe = new THREE.Group(); tripe.position.set(0, 1.72, 0); lateral.add(tripe);
for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = cyl(tripe, .025, .025, .62, M(0x22252c), Math.cos(a) * .16, .28, Math.sin(a) * .16, .015); l.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); }
cyl(tripe, .04, .04, .35, M(0x22252c), 0, .7, 0, .015);
const celular = new THREE.Group(); celular.position.set(0, 1.35, 0); tripe.add(celular);
box(celular, .62, 1.1, .07, M(0x15181f, .4), 0, 0, 0, .02);
const telaCv = document.createElement('canvas'); telaCv.width = 256; telaCv.height = 448; const telaG = telaCv.getContext('2d');
const telaTex = new THREE.CanvasTexture(telaCv); telaTex.colorSpace = THREE.SRGBColorSpace;
const tela = new THREE.Mesh(new THREE.PlaneGeometry(.54, 1.0), new THREE.MeshBasicMaterial({ map: telaTex, toneMapped: false })); tela.position.z = .04; celular.add(tela);
function desenhaTela(t) {
  const g = telaG; g.fillStyle = '#101622'; g.fillRect(0, 0, 256, 448);
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6;
  for (const [x, y, dx, dy] of [[24, 60, 1, 1], [232, 60, -1, 1], [24, 388, 1, -1], [232, 388, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 40); g.lineTo(x, y); g.lineTo(x + dx * 40, y); g.stroke(); }
  if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ff2b2b'; g.beginPath(); g.arc(46, 30, 12, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.font = '900 30px Arial'; g.textAlign = 'left'; g.fillText('REC', 66, 41);
  g.font = '700 26px Arial'; g.textAlign = 'center'; const s = Math.floor(t * 3) % 60;
  g.fillText('00:0' + Math.floor(t / 20) + ':' + String(s).padStart(2, '0'), 128, 428);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(64, 200, 128, 70); // "sofá" no visor
  telaTex.needsUpdate = true;
}
// ---------------- PERSONAGENS 2D (contorno grosso, canvas -> plano no 3D) ----------------
const CW = 640, CH = 768;
function personagem(cfg) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.anisotropy = 8;
  const h = cfg.h || 5.4, w = h * CW / CH;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0),
    new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .85, alphaTest: .45, side: THREE.DoubleSide, roughness: .95 }));
  mesh.castShadow = true; roomGroup.add(mesh);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .32, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .04; sh.scale.set(1.15, .55, 1); roomGroup.add(sh);
  return { cv, ctx: cv.getContext('2d', { willReadFrequently: true }), tex, mesh, sh, cfg, key: '', h, w };
}
function limb(x, a, b, c, d, e, f, lw, cor) { x.strokeStyle = cor; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f); x.stroke(); }
function listras(x, cor) { x.fillStyle = cor; for (let i = -10; i < 30; i++) x.fillRect(0, i * 36, CW, 14); }
function desenhaPersonagem(p, t, st) {
  const ra = st.riso ?? 1, tr = st.trem ?? 1; // envelopes 0..1 (riso / tremor): entram e saem suaves, sem tremida seca
  const k = [Math.floor(t * 15), st.pose, st.expr, st.look, st.mouth | 0, st.roupa, st.anda ? 1 : 0, Math.round(ra * 40), Math.round(tr * 40)].join('|');
  if (p.key === k) return; p.key = k;
  const x = p.ctx, c = p.cfg, pj = st.roupa === 'pijama';
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, CW, CH); x.lineJoin = 'round';
  const cx = 320, feetY = 752, pose = st.pose, walk = pose === 'walk' || !!st.anda;
  const bob = walk ? Math.abs(Math.sin(t * 9.5)) * 14 : Math.sin(t * 3.2) * 4;
  const hipY = feetY - 214 - bob, torsoH = 206, torsoW = 200, torsoTop = hipY - torsoH + 18, shY = torsoTop + 52;
  const headY = torsoTop - 96, fx = (st.look || 0) * 14;
  const shirt = pj ? c.pijama : c.shirt, pants = pj ? c.pijama : c.pants;
  let lean = walk ? Math.sin(t * 9.5) * .03 : Math.sin(t * 1.7) * .015;
  if (pose === 'laugh') lean = (-.1 + Math.sin(t * 13) * .03) * ra;
  if (pose === 'laughPoint') lean = (-.065 + Math.sin(t * 13) * .03) * ra; // balanço de riso 2 Hz com envelope (damping)
  if (pose === 'shock') lean = -.05 + Math.sin(t * 24) * .012 * tr;
  p.cabeca = { cx, headY, lean, feetY }; // QA: caixa da cabeça
  x.save(); x.translate(cx, feetY); x.rotate(lean); x.translate(-cx, -feetY);
  // cabelo de trás (Bia)
  if (c.hair === 'longo') { x.fillStyle = c.hairCor; x.strokeStyle = INK; x.lineWidth = 12; rr(x, cx - 140, headY - 70, 280, 230, 90); x.fill(); x.stroke(); }
  // pernas
  for (const s of [-1, 1]) {
    const sw = walk ? Math.sin(t * 9.5 + (s < 0 ? 0 : Math.PI)) * 34 : 0, lift = walk ? Math.max(0, Math.sin(t * 9.5 + (s < 0 ? 0 : Math.PI))) * 22 : 0;
    limb(x, cx + s * 40, hipY, cx + s * 50 + sw * .5, hipY + 110 - lift * .4, cx + s * 56 + sw, feetY - 26 - lift, 50, INK);
    limb(x, cx + s * 40, hipY, cx + s * 50 + sw * .5, hipY + 110 - lift * .4, cx + s * 56 + sw, feetY - 26 - lift, 37, pants);
    x.save(); x.translate(cx + s * 64 + sw, feetY - 16 - lift); x.fillStyle = pj ? '#f2f2f2' : '#ffffff'; x.strokeStyle = INK; x.lineWidth = 9;
    rr(x, -44, -20, 98, 36, 16); x.fill(); x.stroke(); if (!pj) { x.fillStyle = c.tenis || '#e5484d'; x.fillRect(-40, 2, 90, 8); } x.restore();
  }
  // tronco
  x.fillStyle = shirt; x.strokeStyle = INK; x.lineWidth = 15; rr(x, cx - torsoW / 2, torsoTop, torsoW, torsoH, 74); x.fill(); x.stroke();
  x.save(); rr(x, cx - torsoW / 2, torsoTop, torsoW, torsoH, 74); x.clip();
  if (pj) listras(x, c.pijamaListra);
  const grd = x.createLinearGradient(cx - torsoW / 2, 0, cx + torsoW / 2, 0);
  grd.addColorStop(0, 'rgba(0,0,0,.2)'); grd.addColorStop(.45, 'rgba(255,255,255,.14)'); grd.addColorStop(1, 'rgba(0,0,0,.24)');
  x.fillStyle = grd; x.fillRect(cx - torsoW / 2, torsoTop, torsoW, torsoH);
  if (pj) { x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx, torsoTop + 60 + i * 44, 8, 0, 7); x.fill(); } }
  else if (c.estampa === 'estrela') { x.fillStyle = '#ffd166'; x.font = '900 70px Arial'; x.textAlign = 'center'; x.fillText('★', cx, torsoTop + 120); }
  else { x.fillStyle = 'rgba(255,255,255,.85)'; rr(x, cx + 30, torsoTop + 70, 50, 46, 8); x.fill(); }
  x.restore(); x.strokeStyle = INK; x.lineWidth = 15; rr(x, cx - torsoW / 2, torsoTop, torsoW, torsoH, 74); x.stroke();
  // braços
  const tremor = st.expr === 'shock' ? Math.sin(t * 24) * 5 * tr : 0, wave = Math.sin(t * 4) * 8;
  const pele = c.pele, antebraco = pj ? shirt : pele;
  function mao(hx2, hy2, r = 21) { x.fillStyle = pele; x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.arc(hx2, hy2, r, 0, 7); x.fill(); x.stroke(); }
  function braco(s, ex, ey, hx2, hy2, semMao) {
    const sx = cx + s * 90;
    limb(x, sx, shY, (sx + ex) / 2, (shY + ey) / 2, ex, ey, 48, INK); limb(x, sx, shY, (sx + ex) / 2, (shY + ey) / 2, ex, ey, 35, shirt);
    limb(x, ex, ey, (ex + hx2) / 2, (ey + hy2) / 2, hx2, hy2, 36, INK); limb(x, ex, ey, (ex + hx2) / 2, (ey + hy2) / 2, hx2, hy2, 24, antebraco);
    if (!semMao) mao(hx2, hy2);
  }
  function maoAberta(hx2, hy2, s) {
    mao(hx2, hy2, 24); x.strokeStyle = INK; x.lineWidth = 10; x.lineCap = 'round';
    for (const a of [-.9, -.3, .3, .9]) { const ang = -Math.PI / 2 + a * .55 + s * .2; x.beginPath(); x.moveTo(hx2 + Math.cos(ang) * 20, hy2 + Math.sin(ang) * 20); x.lineTo(hx2 + Math.cos(ang) * 40, hy2 + Math.sin(ang) * 40); x.stroke(); }
    x.strokeStyle = pele; x.lineWidth = 5;
    for (const a of [-.9, -.3, .3, .9]) { const ang = -Math.PI / 2 + a * .55 + s * .2; x.beginPath(); x.moveTo(hx2 + Math.cos(ang) * 18, hy2 + Math.sin(ang) * 18); x.lineTo(hx2 + Math.cos(ang) * 38, hy2 + Math.sin(ang) * 38); x.stroke(); }
  }
  function dedoApontando(ax, ay) { // indicador esticado a partir da mão (ax, ay) pra frente (+x)
    x.strokeStyle = INK; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax + 4, ay - 2); x.lineTo(ax + 50, ay - 12); x.stroke();
    x.strokeStyle = pele; x.lineWidth = 8; x.beginPath(); x.moveTo(ax + 6, ay - 2); x.lineTo(ax + 48, ay - 12); x.stroke();
  }
  const depoisCabeca = [];
  if (pose === 'shock') {
    for (const s of [-1, 1]) { braco(s, cx + s * 150, shY - 2, cx + s * 174, shY - 122 + tremor * s, true); maoAberta(cx + s * 174, shY - 122 + tremor * s, s); }
  } else if (pose === 'headhold') {
    depoisCabeca.push(() => { for (const s of [-1, 1]) braco(s, cx + s * 178, shY - 20, cx + s * 120, headY + 26 + wave * .3); });
  } else if (pose === 'point') { // aponta com o braço da FRENTE (+x = lado pra onde olha)
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .4);
    braco(1, cx + 146, shY + 24, cx + 186, shY + 2 + wave * .3); dedoApontando(cx + 186, shY + 2 + wave * .3);
  } else if (pose === 'explica') { // "eu juro!": duas palmas abertas na altura do peito, balançando
    for (const s of [-1, 1]) { const b = Math.sin(t * 7 + (s > 0 ? 0 : 1.4)) * 7; braco(s, cx + s * 128, shY + 98, cx + s * 158, shY + 58 + b, true); maoAberta(cx + s * 158, shY + 58 + b, s); }
  } else if (pose === 'laughPoint') { // ri apontando pra quem falou (braço da frente) + mão de trás na barriga (silhueta compacta)
    const sh2 = Math.sin(t * 13) * 7 * ra;
    braco(-1, cx - 126, shY + 118, cx - 26, shY + 152);
    braco(1, cx + 144, shY + 24 + sh2, cx + 188, shY + 2 + sh2); dedoApontando(cx + 188, shY + 2 + sh2);
  } else if (pose === 'cross') { // braços cruzados (cética)
    for (const s of [-1, 1]) { limb(x, cx + s * 90, shY, cx + s * 116, shY + 56, cx + s * 112, shY + 112, 48, INK); limb(x, cx + s * 90, shY, cx + s * 116, shY + 56, cx + s * 112, shY + 112, 35, shirt); }
    limb(x, cx - 112, shY + 112, cx - 10, shY + 132, cx + 84, shY + 96, 38, INK); limb(x, cx - 112, shY + 112, cx - 10, shY + 132, cx + 84, shY + 96, 26, antebraco);
    mao(cx + 92, shY + 92, 19);
    limb(x, cx + 112, shY + 112, cx + 14, shY + 146, cx - 86, shY + 110, 38, INK); limb(x, cx + 112, shY + 112, cx + 14, shY + 146, cx - 86, shY + 110, 26, antebraco);
    mao(cx - 94, shY + 106, 19);
  } else if (pose === 'mug') {
    const tilt = st.expr === 'shock' ? .5 + Math.sin(t * 30) * .05 : 0;
    x.save(); x.translate(cx, shY + 118); x.rotate(tilt);
    x.fillStyle = '#ffffff'; x.strokeStyle = INK; x.lineWidth = 11; rr(x, -46, -58, 92, 112, 14); x.fill(); x.stroke();
    x.fillStyle = '#e5484d'; x.fillRect(-40, -18, 80, 20);
    x.lineWidth = 12; x.beginPath(); x.arc(52, -2, 22, -1.2, 1.2); x.stroke();
    x.fillStyle = '#6b3a1a'; x.beginPath(); x.ellipse(0, -58, 40, 10, 0, 0, 7); x.fill();
    if (tilt > .2) { // café derramando sai DA caneca
      x.strokeStyle = '#6b3a1a'; x.lineWidth = 14; x.beginPath(); x.moveTo(-38, -58); x.quadraticCurveTo(-80, -40, -90, 40 + Math.sin(t * 20) * 6); x.stroke();
      x.fillStyle = '#6b3a1a'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(-92 + i * 6, 70 + ((t * 300 + i * 40) % 90), 9, 0, 7); x.fill(); }
    } else { x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 7; for (const d of [-16, 12]) { x.beginPath(); x.moveTo(d, -76); x.quadraticCurveTo(d + 12 * Math.sin(t * 4), -100, d, -126); x.stroke(); } }
    x.restore();
    for (const s of [-1, 1]) braco(s, cx + s * 124, shY + 128, cx + s * 52 + tilt * 10, shY + 122 + s * tilt * 30);
  } else if (pose === 'phone') { // celular nas duas mãos, câmera traseira (lente) pra frente
    x.save(); x.translate(cx, shY + 56);
    x.fillStyle = '#1f232c'; x.strokeStyle = INK; x.lineWidth = 11; rr(x, -50, -92, 100, 178, 18); x.fill(); x.stroke();
    x.fillStyle = '#3a404d'; rr(x, -38, -80, 44, 56, 12); x.fill();
    x.fillStyle = '#0b0f19'; x.beginPath(); x.arc(-16, -62, 11, 0, 7); x.fill(); x.beginPath(); x.arc(-16, -38, 9, 0, 7); x.fill();
    if (Math.floor(t * 2) % 2 === 0) { x.fillStyle = '#ff2b2b'; x.beginPath(); x.arc(22, -64, 9, 0, 7); x.fill(); }
    x.restore();
    for (const s of [-1, 1]) braco(s, cx + s * 130, shY + 120, cx + s * 52, shY + 70);
  } else { // idle / walk
    const sw = walk ? Math.sin(t * 9.5) * 34 : wave * .5;
    braco(-1, cx - 116, shY + 92, cx - 120 + sw * .4, shY + 180 + sw);
    braco(1, cx + 116, shY + 92, cx + 120 - sw * .4, shY + 180 - sw);
  }
  // cabeça
  const hRX = 124, hRY = 112;
  for (const s of [-1, 1]) { x.fillStyle = pele; x.strokeStyle = INK; x.lineWidth = 11; x.beginPath(); x.ellipse(cx + s * 122 + fx * .3, headY + 12, 24, 30, 0, 0, 7); x.fill(); x.stroke(); }
  x.fillStyle = pele; x.strokeStyle = INK; x.lineWidth = 15; x.beginPath(); x.ellipse(cx, headY, hRX, hRY, 0, 0, 7); x.fill(); x.stroke();
  x.save(); x.beginPath(); x.ellipse(cx, headY, hRX, hRY, 0, 0, 7); x.clip();
  x.fillStyle = 'rgba(200,110,70,.18)'; x.beginPath(); x.ellipse(cx + 40, headY + 30, 120, 100, 0, 0, 7); x.fill(); x.restore();
  // cabelo
  x.fillStyle = c.hairCor; x.strokeStyle = INK; x.lineWidth = 12;
  if (c.hair === 'longo') {
    x.beginPath(); x.ellipse(cx, headY - 52, 130, 72, 0, Math.PI, 0); x.lineTo(cx + 128, headY - 20); x.quadraticCurveTo(cx + 20, headY - 60, cx - 128, headY - 20); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(cx + 150, headY - 70, 44, 30, .6, 0, 7); x.fill(); x.stroke(); // rabo de cavalo
    x.fillStyle = '#ffd166'; x.beginPath(); x.arc(cx + 116, headY - 56, 14, 0, 7); x.fill(); x.stroke();
  } else {
    x.beginPath(); x.moveTo(cx - 122, headY - 18);
    const pts = [[-118, -70], [-86, -84], [-70, -122], [-34, -100], [-10, -138], [20, -104], [50, -132], [70, -96], [108, -100], [118, -60], [124, -22]];
    for (const [px, py] of pts) x.lineTo(cx + px, headY + py);
    x.quadraticCurveTo(cx + 40, headY - 56, cx - 122, headY - 18); x.closePath(); x.fill(); x.stroke();
  }
  // rosto
  const ex = st.expr, ly = headY + 6, lx = st.look || 0;
  x.lineCap = 'round';
  if (ex === 'laugh') {
    x.strokeStyle = INK; x.lineWidth = 11;
    for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 44 + fx, ly + 8, 20, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    x.fillStyle = '#7fd3ff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 76 + fx, ly + 18 + (t * 60 % 20), 7, 11, 0, 0, 7); x.fill(); }
  } else {
    const big = ex === 'shock', erx = big ? 27 : 19, ery = big ? 30 : 24;
    for (const s of [-1, 1]) {
      x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.ellipse(cx + s * 44 + fx, ly, erx, ery, 0, 0, 7); x.fill(); x.stroke();
      x.fillStyle = INK; x.beginPath(); x.arc(cx + s * 44 + fx + lx * (erx - 10), ly + (ex === 'skeptic' ? 6 : 2), big ? 7 : 10, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + s * 44 + fx + lx * (erx - 10) - 3, ly - 3 + (ex === 'skeptic' ? 4 : 0), 3, 0, 7); x.fill();
      if (ex === 'skeptic') { // pálpebra meio baixada (cara de "aham, sei")
        x.save(); x.beginPath(); x.ellipse(cx + s * 44 + fx, ly, erx + 1, ery + 1, 0, 0, 7); x.clip();
        x.fillStyle = pele; x.fillRect(cx + s * 44 + fx - erx - 2, ly - ery - 2, 2 * erx + 4, ery * .95); x.restore();
        x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.moveTo(cx + s * 44 + fx - erx, ly - ery * .08); x.lineTo(cx + s * 44 + fx + erx, ly - ery * .08); x.stroke();
      }
    }
  }
  // sobrancelhas
  x.strokeStyle = INK; x.lineWidth = 10;
  for (const s of [-1, 1]) {
    const bx = cx + s * 44 + fx;
    if (ex === 'skeptic') { // uma sobe arqueada, a outra desce reta
      if (s < 0) { x.beginPath(); x.arc(bx, ly - 34, 22, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
      else { x.beginPath(); x.moveTo(bx - 20, ly - 28); x.lineTo(bx + 20, ly - 32); x.stroke(); }
      continue;
    }
    const by = ex === 'shock' ? ly - 50 : ly - 38;
    const inner = ex === 'worried' ? -12 : ex === 'shock' ? -6 : ex === 'laugh' ? -4 : 0;
    x.beginPath(); x.moveTo(bx - s * 18, by + inner * -.2); x.lineTo(bx + s * 18, by + inner); x.stroke();
  }
  // bochechas
  x.fillStyle = 'rgba(240,110,110,.45)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 78 + fx, ly + 40, 18, 11, 0, 0, 7); x.fill(); }
  // nariz
  x.strokeStyle = 'rgba(11,15,25,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(cx + fx * 1.2, ly + 30, 9, -.3, Math.PI * .7); x.stroke();
  // boca
  const my = ly + 62, mo = st.mouth | 0;
  x.strokeStyle = INK; x.lineWidth = 9; x.fillStyle = '#5a1418';
  if (ex === 'laugh') {
    const op = 22 + (8 + Math.abs(Math.sin(t * 13)) * 16) * ra;
    x.beginPath(); x.moveTo(cx - 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my - 16, cx + 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my + op * 2, cx - 52 + fx, my - 10); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx - 40 + fx, my - 10, 80, 12);
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + op * .9, 22, 12, 0, 0, 7); x.fill();
  } else if (ex === 'skeptic') { // meio sorriso torto
    x.beginPath(); x.moveTo(cx - 26 + fx, my + 2); x.quadraticCurveTo(cx + 4 + fx, my + 10, cx + 30 + fx, my - 14); x.stroke();
  } else if (ex === 'shock' || mo > 0) {
    const r = ex === 'shock' ? 24 + Math.sin(t * 24) * 2 * tr : 8 + mo * 7;
    x.beginPath(); x.ellipse(cx + fx, my, r * .85, r * 1.1, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + r * .5, r * .5, r * .3, 0, 0, 7); x.fill();
  } else if (ex === 'worried') {
    x.beginPath(); x.moveTo(cx - 30 + fx, my + 4); x.quadraticCurveTo(cx - 15 + fx, my - 8, cx + fx, my + 2); x.quadraticCurveTo(cx + 15 + fx, my + 10, cx + 30 + fx, my - 2); x.stroke();
  } else if (ex === 'sleepy') {
    x.beginPath(); x.moveTo(cx - 18 + fx, my); x.lineTo(cx + 18 + fx, my); x.stroke();
  } else { x.beginPath(); x.arc(cx + fx, my - 16, 28, .25 * Math.PI, .75 * Math.PI); x.stroke(); }
  if (ex === 'sleepy') { x.fillStyle = pele; for (const s of [-1, 1]) { x.fillRect(cx + s * 44 + fx - 22, ly - 28, 44, 26); } x.strokeStyle = INK; x.lineWidth = 7; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 44 + fx - 20, ly - 2); x.lineTo(cx + s * 44 + fx + 20, ly - 2); x.stroke(); } }
  for (const f of depoisCabeca) f();
  x.restore();
  p.tex.needsUpdate = true;
}
const zeca = personagem({ shirt: '#3f7fbf', pants: '#33415e', pele: '#f4c49a', hair: 'curto', hairCor: '#2a2522', pijama: '#7fb2e8', pijamaListra: '#5a8fd0', h: 5.6 });
const bia = personagem({ shirt: '#ef5b8f', pants: '#2b3648', pele: '#c98d63', hair: 'longo', hairCor: '#4a2a18', estampa: 'estrela', tenis: '#2fb3a8', h: 5.3 });
const PERS = [zeca, bia];
// P3 EYELINE: o lado pro qual o personagem olha (face) é CALCULADO do alvo no mundo (lookAt em x), nunca digitado.
// Todas as câmeras ficam do mesmo lado (+z) da linha de ação (regra dos 180°), então +x do mundo = direita da tela em todo plano.
function poe(p, x0, z0, alvo, st, t) {
  const face = alvo.x >= x0 ? 1 : -1;
  p.mesh.visible = p.sh.visible = true; p.mesh.position.set(x0, 0, z0); p.sh.position.set(x0, .04, z0);
  p.mesh.scale.x = face; p.st = st; p.alvo = alvo; p.face = face; desenhaPersonagem(p, t, st);
}

// ---------------- HUD: legenda pop, balão, linhas de velocidade, visor da câmera, glitch, flashes ----------------
const CHAVES = new Set(['móveis', 'noite', 'manhã', 'lugar', 'riu', 'câmera', 'gravando', 'sofá', 'mexe', 'ninguém', 'espera', 'isso']);
// 11.5 (T.nv) é MATCH CUT: sem flash/whip, pra ler como o mesmo quadro com o tempo pulando
const CORTES = [T.reacao, T.manha, T.dupla, T.close, T.noite, T.insert, T.zeca2];
function proj(v) { const p = v.clone().project(camera); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; } // só depois do render (câmera do quadro)
function balao(txt, px, py, cauda, idade, corTxt = INK) {
  if (idade < 0) return;
  const pop = .6 + .4 * ease(sm(0, .22, idade)) + .08 * Math.exp(-idade * 8) * Math.sin(idade * 30);
  hx.save(); hx.font = `900 ${W * .085}px Arial`; const tw = hx.measureText(txt).width, bw = tw + W * .09, bh = W * .15; hx.restore();
  // dentro da área limpa
  px = clamp(px, W * SAFE.l + bw / 2 * pop + W * .01, W * SAFE.r - bw / 2 * pop - W * .01); py = clamp(py, H * SAFE.t + bh / 2 + W * .01, H * .7);
  hx.save(); hx.translate(px, py); hx.scale(pop, pop); hx.font = `900 ${W * .085}px Arial`;
  hx.fillStyle = 'rgba(0,0,0,.25)'; rr(hx, -bw / 2 + 6, -bh / 2 + 8, bw, bh, bh / 2); hx.fill();
  hx.fillStyle = '#ffffff'; hx.strokeStyle = INK; hx.lineWidth = W * .012;
  hx.beginPath(); hx.moveTo(cauda[0] * .2, bh / 2 - 4); hx.lineTo(cauda[0], cauda[1]); hx.lineTo(cauda[0] * .2 + W * .06, bh / 2 - 4); hx.closePath(); hx.fill(); hx.stroke();
  rr(hx, -bw / 2, -bh / 2, bw, bh, bh / 2); hx.fill(); hx.stroke();
  hx.fillStyle = '#ffffff'; hx.fillRect(cauda[0] * .2 + 4, bh / 2 - W * .02, W * .05, W * .02);
  hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillStyle = corTxt; hx.fillText(txt, 0, 2); hx.restore();
}
function estouro(txt, px, py, idade, cor) {
  if (idade < 0) return; px = clamp(px, W * (SAFE.l + .1), W * (SAFE.r - .1)); py = clamp(py, H * (SAFE.t + .06), H * .7);
  const pop = .5 + .5 * ease(sm(0, .18, idade)) + .15 * Math.exp(-idade * 7) * Math.sin(idade * 26);
  hx.save(); hx.translate(px, py); hx.rotate(-.12 + Math.sin(idade * 20) * .03 * Math.exp(-idade * 3)); hx.scale(pop, pop);
  hx.font = `900 ${W * .16}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
  hx.lineWidth = W * .03; hx.strokeStyle = INK; hx.lineJoin = 'round'; hx.strokeText(txt, 0, 0); hx.fillStyle = cor; hx.fillText(txt, 0, 0); hx.restore();
}
function linhasVelocidade(vel, t) { // traços 2D atrás do sofá, na direção do movimento na TELA
  if (vel < .06) return;
  const [ax, ay] = proj(new THREE.Vector3(sofa.position.x, 1, sofa.position.z)), [bx, by] = proj(new THREE.Vector3(sofa.position.x + 1, 1, sofa.position.z));
  let dx = bx - ax, dy = by - ay; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n; // direção "pra trás" do movimento (+x do mundo)
  const fr = Math.round(t * FPS);
  hx.save(); hx.lineCap = 'round';
  [[.62, 1.05], [1.05, -1.0], [1.5, .25], [1.95, 1.05], [.85, -.3], [2.35, -.6]].forEach(([y, dz], i) => {
    const [px, py] = proj(new THREE.Vector3(sofa.position.x + 2.85, y, sofa.position.z + dz));
    const gap = W * (.015 + .02 * hash(fr * 7 + i)), len = W * (.09 + .13 * hash(i * 3 + 1)) * vel * (.75 + .5 * hash(fr + i * 11));
    const x0 = px + dx * gap, y0 = py + dy * gap, x1 = x0 + dx * len, y1 = y0 + dy * len;
    hx.strokeStyle = 'rgba(11,15,25,.85)'; hx.lineWidth = W * .017; hx.beginPath(); hx.moveTo(x0, y0); hx.lineTo(x1, y1); hx.stroke();
    hx.strokeStyle = 'rgba(255,255,255,.95)'; hx.lineWidth = W * .008; hx.beginPath(); hx.moveTo(x0, y0); hx.lineTo(x1, y1); hx.stroke();
  });
  hx.restore();
}
function visorNV(t, ctx) { // visor da câmera do celular: scanlines, REC, hora, zoom
  hx.fillStyle = 'rgba(0,0,0,.16)'; for (let y = (t * 60) % 6; y < H; y += 6) hx.fillRect(0, y, W, 2);
  hx.strokeStyle = 'rgba(220,255,225,.9)'; hx.lineWidth = W * .009; const m = W * .07, L = W * .1;
  for (const [x0, y0, dx, dy] of [[m, H * .1, 1, 1], [W - m, H * .1, -1, 1], [m, H * .76, 1, -1], [W - m, H * .76, -1, -1]]) { hx.beginPath(); hx.moveTo(x0, y0 + dy * L); hx.lineTo(x0, y0); hx.lineTo(x0 + dx * L, y0); hx.stroke(); }
  hx.font = `900 ${W * .055}px Arial`; hx.textBaseline = 'middle'; hx.textAlign = 'left';
  if (Math.floor(t * 2) % 2 === 0) { hx.fillStyle = '#ff3030'; hx.beginPath(); hx.arc(m + W * .06, H * .14, W * .02, 0, 7); hx.fill(); }
  hx.fillStyle = '#eaffee'; hx.fillText('REC', m + W * .1, H * .142);
  hx.textAlign = 'right'; const seg = Math.floor((t - T.nv) * 9 + 4);
  hx.fillText('03:' + String(12 + Math.floor(seg / 60)).padStart(2, '0') + ':' + String(seg % 60).padStart(2, '0'), W * SAFE.r, H * .142);
  if (ctx.zoom > 1.05) { hx.font = `900 ${W * .05}px Arial`; hx.fillStyle = '#eaffee'; hx.fillText('ZOOM ' + ctx.zoom.toFixed(1) + 'x', W * SAFE.r, H * .72); }
}
function caixaFoco(px, py, idade) { // caixa de foco do zoom digital
  const s = W * (.32 + .06 * Math.exp(-idade * 6) * Math.cos(idade * 25)), L = s * .22;
  hx.save(); hx.strokeStyle = 'rgba(235,255,235,.95)'; hx.lineWidth = W * .008;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x0 = px + sx * s / 2, y0 = py + sy * s / 2; hx.beginPath(); hx.moveTo(x0, y0 - sy * L); hx.lineTo(x0, y0); hx.lineTo(x0 - sx * L, y0); hx.stroke(); }
  hx.restore();
}
function glitch(k, f) { // fatias deslocadas da própria imagem 3D + barras de cor (fim da gravação)
  const src = renderer.domElement;
  for (let i = 0; i < 9; i++) {
    const r = hash(f * 13 + i), y = r * H, h = H * (.015 + .06 * hash(f * 7 + i * 3)), dx = (hash(f * 5 + i * 9) - .5) * W * .22 * k;
    hx.drawImage(src, 0, y, W, h, dx, y, W, h);
  }
  hx.fillStyle = `rgba(255,0,140,${.16 * k})`; hx.fillRect(0, H * hash(f + 1), W, H * .025);
  hx.fillStyle = `rgba(0,255,120,${.18 * k})`; hx.fillRect(0, H * hash(f + 2), W, H * .02);
}
function relogio(txt) { // relógio da noite (23:58 → 03:00): pílula escura + branco = contraste alto, dentro da área limpa
  hx.save(); hx.font = `900 ${W * .085}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
  const tw = hx.measureText(txt).width, cx = W * (SAFE.l + SAFE.r) / 2, cy = H * (SAFE.t + .05);
  hx.fillStyle = 'rgba(8,12,22,.78)'; rr(hx, cx - tw / 2 - W * .04, cy - W * .06, tw + W * .08, W * .12, W * .06); hx.fill();
  hx.strokeStyle = 'rgba(255,255,255,.9)'; hx.lineWidth = W * .006; hx.stroke();
  hx.fillStyle = '#ffffff'; hx.fillText(txt, cx, cy + 2); hx.restore();
}
function hudDraw(t, ctx) {
  hx.clearRect(0, 0, W, H);
  if (ctx.glitch > 0) glitch(ctx.glitch, Math.round(t * FPS));
  // grade de cor por clima
  const grade = ctx.luz === 'dia' ? ['rgba(255,215,140,.10)', 'rgba(60,30,0,.10)'] : ctx.luz === 'noite' ? ['rgba(50,62,150,.12)', 'rgba(10,10,45,.24)'] : ctx.luz === 'lua' ? ['rgba(40,60,160,.12)', 'rgba(5,8,35,.28)'] : ['rgba(60,255,110,.10)', 'rgba(0,40,10,.25)'];
  const lg = hx.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, grade[0]); lg.addColorStop(1, grade[1]); hx.fillStyle = lg; hx.fillRect(0, 0, W, H);
  const vg = hx.createRadialGradient(W / 2, H * .46, H * .3, W / 2, H / 2, H * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, ctx.luz === 'nv' ? 'rgba(0,25,5,.65)' : ctx.luz === 'lua' ? 'rgba(5,8,30,.42)' : ctx.luz === 'noite' ? 'rgba(8,12,40,.36)' : 'rgba(10,15,35,.26)');
  hx.fillStyle = vg; hx.fillRect(0, 0, W, H);
  if (ctx.luz === 'nv') visorNV(t, ctx);
  // flash/whip no corte
  for (const c of CORTES) {
    const a = t - c; if (a >= 0 && a < .14) {
      const k = 1 - a / .14; hx.save(); hx.globalAlpha = k * .8;
      for (let i = 0; i < 12; i++) { const y = (i / 12) * H + Math.sin(i * 9) * 12, len = W * (.35 + ((i * 37) % 50) / 100), x0 = W * (1 - a / .14 * 1.6) - len / 2; const wg = hx.createLinearGradient(x0 - len / 2, 0, x0 + len / 2, 0); wg.addColorStop(0, 'rgba(255,255,255,0)'); wg.addColorStop(.5, 'rgba(255,255,255,.8)'); wg.addColorStop(1, 'rgba(255,255,255,0)'); hx.fillStyle = wg; hx.fillRect(x0 - len / 2, y, len, 3 + (i % 3) * 2); }
      hx.fillStyle = `rgba(255,255,255,${k * .22})`; hx.fillRect(0, 0, W, H); hx.restore();
    }
  }
  for (const f of ctx.overlays) f();
  if (ctx.relogio) relogio(ctx.relogio);
  if (ctx.freeze >= 0) { // FREEZE final: flash curto + leve lavagem fria (o quadro 3D fica parado)
    const a = ctx.freeze; hx.fillStyle = `rgba(255,255,255,${.55 * Math.max(0, 1 - a / .12)})`; hx.fillRect(0, 0, W, H);
    hx.fillStyle = 'rgba(200,215,255,.07)'; hx.fillRect(0, 0, W, H);
  }
  // legenda palavra a palavra (pílula escura + branco/amarelo com contorno = contraste alto)
  const pal = (TS.palavras || []).find(p => t >= p.inicio_s && t < p.fim_s);
  if (pal) {
    const limpa = pal.palavra.toLowerCase().replace(/[^a-zà-ÿ0-9]/gi, ''), chave = CHAVES.has(limpa);
    const age = t - pal.inicio_s, pop = (chave ? 1.12 : 1) + .32 * Math.exp(-age * 11) * Math.cos(age * 18), rot = Math.sin(age * 24) * .035 * Math.exp(-age * 7);
    hx.save(); hx.translate(W / 2, H * .85); hx.rotate(rot); hx.scale(pop, pop);
    let fs = W * (chave ? .1 : .09); hx.font = `900 ${fs}px Arial`; const txt = pal.palavra.toUpperCase();
    const w0 = hx.measureText(txt).width; if (w0 > W * .8) { fs *= W * .8 / w0; hx.font = `900 ${fs}px Arial`; }
    hx.textAlign = 'center'; hx.textBaseline = 'middle'; const tw = hx.measureText(txt).width;
    hx.fillStyle = 'rgba(8,12,22,.62)'; rr(hx, -tw / 2 - 22, -H * .036, tw + 44, H * .072, H * .036); hx.fill();
    hx.lineWidth = W * .02; hx.strokeStyle = '#000'; hx.lineJoin = 'round'; hx.strokeText(txt, 0, 2);
    hx.fillStyle = chave ? '#FFC400' : '#ffffff'; hx.fillText(txt, 0, 0); hx.restore();
  }
  // selo de demo (some no completo)
  hx.save(); hx.font = `700 ${W * .028}px Arial`; hx.textAlign = 'left'; hx.fillStyle = 'rgba(255,255,255,.75)'; hx.strokeStyle = 'rgba(0,0,0,.6)'; hx.lineWidth = 3;
  hx.strokeText('DEMO sem voz', W * .03, H * .03); hx.fillText('DEMO sem voz', W * .03, H * .03); hx.restore();
}

// ---------------- WORLD STATE v3 (P1): estado da sala = função PURA do tempo absoluto ----------------
// Nenhum plano reposiciona o sofá: todos leem sofaPose(t). Corte não reseta nada; o que o sofá andou, fica.
const SOFA_Y = .025; // pés do sofá apoiados EM CIMA do tapete (tapete em y=.02): nada atravessa o piso
const SOFA0 = { x: 3.0, z: -3.0, ry: -.06 }, SOFA_PARA = { x: -1.9, ry: .26 };
// P2 gancho: easeOutCubic que COMEÇOU antes do frame 0 (tIni<0) → frame 0 e frame 1 já em alta velocidade; freia com peso até 1.0s
export const G = { tIni: -.2, tPara: 1.0 };
export const J1 = { t: 11.85, dx: -.10 };                                   // P4 micro-tranco das 03:00 (dentro de 11.5–12.5)
export const GARRA = { ini: 12.5, contato: 12.75, aperto: 12.95, j2: 12.95, j3: 13.5 }; // P5 causa → efeito
const slideU = t => clamp((t - G.tIni) / (G.tPara - G.tIni), 0, 1);
export function sofaVel(t) { const u = slideU(t); return u >= 1 ? 0 : (1 - u) * (1 - u); } // derivada do easeOutCubic (1 = arranque)
const sofaX = t => lerp(SOFA0.x, SOFA_PARA.x, ease(slideU(t)));
export function sofaPose(t) {
  const v = sofaVel(t);
  let x = sofaX(t), z = SOFA0.z, ry = lerp(SOFA0.ry, SOFA_PARA.ry, ease(slideU(t))), rz = 0, sq = 0, dy = 0;
  if (t < G.tPara) { rz = -.03 * v; dy = Math.abs(Math.sin(t * 43)) * .012 * v; } // atrito: trepida e "cava" pra frente do movimento
  const b = t - G.tPara; if (b >= 0) { rz = .05 * Math.exp(-b * 5) * Math.sin(b * 16); sq = .05 * Math.exp(-6 * b) * Math.cos(b * 18); } // peso: balança e assenta
  const a1 = t - J1.t; if (a1 >= 0) { x += J1.dx * ease(a1 / .16); rz += .022 * Math.exp(-a1 * 9) * Math.sin(a1 * 30); sq += .022 * Math.exp(-a1 * 10) * Math.sin(a1 * 26); }
  const a2 = t - GARRA.j2; if (a2 >= 0) { const k = ease(a2 / .2); z += .34 * k; ry -= .07 * k; rz -= .035 * Math.exp(-a2 * 7) * Math.sin(a2 * 24); sq += .045 * Math.exp(-a2 * 8) * Math.sin(a2 * 22); }
  const a3 = t - GARRA.j3; if (a3 >= 0) { z += .12 * ease(a3 / .15); sq += .025 * Math.exp(-a3 * 9) * Math.sin(a3 * 24); }
  // inclinação em z levanta o lado que sobe em vez de enterrar o outro (pés a ±2.3 do centro): nunca abaixo do tapete
  return { x, y: SOFA_Y + dy + 2.3 * Math.abs(Math.sin(rz)), z, ry, rz, sq, vel: v };
}
function aplicaMundo(t) {
  const s = sofaPose(t);
  sofa.position.set(s.x, s.y, s.z); sofa.rotation.set(0, s.ry, s.rz); sofa.scale.set(1 + s.sq * .6, 1 - s.sq, 1 + s.sq * .6);
  const bag = t >= T.manha; // a bagunça aconteceu fora de cena na 1ª noite e FICA (persistente)
  mesa.position.set(-8.6, 0, 3.2); mesa.rotation.set(0, .3, 0);
  poltrona.position.set(-7.6, bag ? 1.2 : 0, -4.8); poltrona.rotation.set(0, .6, bag ? Math.PI / 2 : 0); // tombada de lado, apoiada no braço
  quadro.rotation.z = bag ? Math.PI : 0;
  abajur.position.set(-4.9, 0, -6.1); abajur.rotation.set(0, 0, 0); abajur.scale.setScalar(1);
  planta.position.set(-9.6, 0, -5.8); planta.rotation.set(0, 0, 0); planta.scale.setScalar(1);
  const aceso = t < T.manha || (t >= T.noite && t < T.nv); // 03:00 = abajur APAGADO
  cupula.material.emissiveIntensity = aceso && t >= 0 ? 1.4 : 0; lampLight.userData.off = !aceso; lampLight.position.set(-4.9, 4.6, -5.7);
  celular.visible = true; tripe.visible = t >= T.noite; porta.visible = true; corredor.visible = false; luzCorredor.intensity = 0; lampLight.intensity = 0;
  pata.visible = false;
  for (const p of PERS) { p.mesh.visible = p.sh.visible = false; p.st = null; p.alvo = null; }
  return { sofa: s, bag, aceso };
}
const P0CAM = { x: .27 };
const ZECA_PORTA = { x: -9.3, z: -1.0 };
const ZECA3 = { x: -1.7, z: 3.2 }, BIA = { x: 1.45, z: 3.5 }; // 3/4 e close do riso: mesma marcação (continuidade)
const P1CAM = { px: -4.32, py: 3.9, pz: 7.35, lx: -9.32, ly: 3.3, lz: -.99 };
export const CAMK = { px: -0.9, py: 5.2, pz: 11.2, lx: -1.9, ly: 1.5, lz: -3.0, fov: 48 }; // eixo da sala à noite: fim do P6 = início do P7
const camAlvo = new THREE.Vector3();
function cam(px, py, pz, lx, ly, lz, fov) { camera.position.set(px, py, pz); camAlvo.set(lx, ly, lz); camera.fov = fov; }
function balanco(t, amp = 1) { camera.position.x += Math.sin(t * 1.3) * .06 * amp; camera.position.y += Math.sin(t * 1.9 + 1) * .04 * amp; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pataMundo = () => sofa.localToWorld(V(PATA_X, .45, PATA_Z));
export const risoAmp = t => sm(T.risoIni, T.risoIni + .4, t) * (1 - sm(T.risoFim - .5, T.risoFim, t)); // P3 damping de entrada e saída
let ULT = null; // último quadro (QA)

export function renderFrame(tIn) {
  const tReal = clamp(tIn, 0, DUR - 1e-4), t = Math.min(tReal, T.freeze); // freeze final: a cena para em T.freeze, a legenda segue
  const mundo = aplicaMundo(t), sp = mundo.sofa;
  const ctx = { luz: 'dia', overlays: [], plano: '', vel: 0, zoom: 1, glitch: 0, pata: 0, k: 0, ap: 0, riso: 0, relogio: '', freeze: tReal >= T.freeze ? tReal - T.freeze : -1 };
  if (t < T.reacao) {
    // P0 GANCHO: sofá já deslizando (easeOutCubic) no frame 0; câmera travada; refs fixas: anéis do tapete, rodapé, janela, sombras
    ctx.plano = 'P0'; ctx.luz = 'noite';
    cam(P0CAM.x, 6.9, 21.0, P0CAM.x, 0.6, -3.0, 50);
    const b = t - G.tPara; if (b >= 0 && b < .4) { const a = 1 - b / .4; camera.position.x += Math.sin(b * 70) * .07 * a; camera.position.y += Math.sin(b * 55) * .05 * a; }
    ctx.vel = sp.vel; ctx.overlays.push(() => linhasVelocidade(sp.vel, t));
  } else if (t < T.manha) {
    // P1 REAÇÃO: Zeca na porta olhando PRO SOFÁ (alvo no mundo); sofá segue onde parou (fora de quadro)
    const bt = t - T.reacao; ctx.plano = 'P1'; ctx.luz = 'noite';
    porta.visible = false; corredor.visible = true; luzCorredor.intensity = 26;
    poe(zeca, ZECA_PORTA.x, ZECA_PORTA.z, { x: sp.x, z: sp.z, nome: 'sofa' }, { pose: 'shock', expr: 'shock', look: 1, roupa: 'pijama', trem: .35 + .65 * Math.exp(-bt * 2.5) }, t);
    const pk = ease(bt / .3);
    cam(P1CAM.px, P1CAM.py, P1CAM.pz, P1CAM.lx, P1CAM.ly, P1CAM.lz, lerp(48, 42, pk)); balanco(t, 1.2);
    if (bt < .35) { const a = 1 - bt / .35; camera.position.x += Math.sin(bt * 60) * .05 * a; }
    ctx.overlays.push(() => { const [px, py] = proj(V(ZECA_PORTA.x + 1.0, 6.15, ZECA_PORTA.z)); estouro('!?', px, py, bt - .04, '#FFC400'); });
  } else if (t < T.dupla) {
    // P2 MANHÃ: mesma sala, sofá onde parou (torto no meio do tapete), poltrona tombada, quadro de ponta-cabeça. Zeca vê e derrama.
    const bt = t - T.manha; ctx.plano = 'P2'; ctx.luz = 'dia';
    const anda = clamp(bt / 1.0, 0, 1), zx = lerp(-6.0, -5.3, ease(anda)), viu = bt >= 1.05;
    poe(zeca, zx, 1.8, { x: sp.x, z: sp.z, nome: 'sofa' }, { pose: 'mug', anda: anda < 1, expr: viu ? 'shock' : 'neutral', look: 1, roupa: 'dia', trem: viu ? Math.exp(-(bt - 1.05) * 2) : 0 }, t);
    const zk = ease(sm(1.12, 1.42, bt));
    cam(lerp(lerp(-1.2, -1.7, bt / 1.12), zx + .6, zk), lerp(4.6, 4.0, zk), lerp(12.4, 9.9, zk), lerp(-3.6, zx + .3, zk), lerp(2.5, 3.05, zk), lerp(-2.6, 1.8, zk), lerp(52, 40, zk)); balanco(t);
    if (viu) ctx.overlays.push(() => { const [px, py] = proj(V(zx + 1.55, 5.2, 1.8)); estouro('!', px, py, bt - 1.12, '#ff5a3c'); });
  } else if (t < T.close) {
    // P3 3/4: Zeca explica olhando pra Bia; Bia (mesma sala) olha pro Zeca, cética; riso amortecido começa 6.3s
    ctx.plano = 'P3'; ctx.luz = 'dia'; const bt = t - T.dupla, ri = t >= T.risoIni; ctx.riso = risoAmp(t);
    poe(zeca, ZECA3.x, ZECA3.z, { x: BIA.x, z: BIA.z, nome: 'bia' }, { pose: ri ? 'idle' : 'explica', expr: 'worried', look: 1, mouth: 0, roupa: 'dia' }, t);
    poe(bia, BIA.x, BIA.z, { x: ZECA3.x, z: ZECA3.z, nome: 'zeca' }, { pose: ri ? 'laughPoint' : 'cross', expr: ri ? 'laugh' : 'skeptic', look: 1, roupa: 'dia', riso: ctx.riso }, t);
    cam(lerp(.5, .2, bt / 1.3), 4.3, lerp(20.2, 19.6, bt / 1.3), .23, 3.0, 0, 45); balanco(t);
    if (ri) ctx.overlays.push(() => { const [px, py] = proj(V(BIA.x - .2, 6.5, BIA.z)); balao('PFFF!', px, py, [W * .06, W * .15], t - T.risoIni); });
  } else if (t < T.noite) {
    // P4 RISO (close): Bia ri apontando pro Zeca (fora de quadro à esquerda, mesma marcação); amortece e assenta até 8.3
    const bt = t - T.close; ctx.plano = 'P4'; ctx.luz = 'dia'; ctx.riso = risoAmp(t);
    poe(bia, BIA.x, BIA.z, { x: ZECA3.x, z: ZECA3.z, nome: 'zeca' }, { pose: 'laughPoint', expr: 'laugh', look: 1, roupa: 'dia', riso: ctx.riso }, t);
    const punch = bt > .7 ? ease((bt - .7) / .25) : 0;
    cam(BIA.x + .22, 3.9, BIA.z + 9.7, BIA.x + .17, 3.55, BIA.z, lerp(42, 38, punch)); balanco(t, 1.2);
    camera.position.y += Math.sin(t * 13) * .025 * punch * ctx.riso;
    ctx.overlays.push(() => { const [px, py] = proj(V(BIA.x + .2, 6.2, BIA.z)); balao(bt > .7 ? 'KKKKKK' : 'KKK', px, py, [-W * .08, W * .15], bt - .05); });
  } else if (t < T.insert) {
    // P5 NOITE: Zeca arma a câmera do celular olhando pro sofá (abajur aceso)
    const bt = t - T.noite; ctx.plano = 'P5'; ctx.luz = 'noite'; celular.visible = false;
    poe(zeca, 3.4, 2.0, { x: sp.x, z: sp.z, nome: 'sofa' }, { pose: 'phone', expr: 'worried', look: 1, roupa: 'pijama' }, t);
    cam(lerp(.6, 1.1, bt / 1.6), 4.3, lerp(10.6, 10.0, bt / 1.6), 3.6, 3.25, 1.4, 42); balanco(t);
  } else if (t < T.nv) {
    // P6 23:58: plano aberto no eixo CAMK, abajur aceso; aproximação lenta que TERMINA exatamente em CAMK
    const bt = t - T.insert, k = 1 - ease(bt / (T.nv - T.insert)); ctx.plano = 'P6'; ctx.luz = 'noite'; ctx.relogio = '23:58';
    cam(CAMK.px, CAMK.py + .25 * k, CAMK.pz + .9 * k, CAMK.lx, CAMK.ly, CAMK.lz, CAMK.fov + 2 * k);
  } else if (t < T.zeca2) {
    // P7 MATCH CUT 03:00: mesmo eixo/posição/lente do fim do P6; abajur apagado, só luar. Micro-tranco 11.85.
    // 12.5 garras saem do vão sob o assento → 12.75 CONTATO → 12.95 apertam (marcas no estofado) → tranco do sofá (efeito).
    ctx.plano = 'P7'; ctx.luz = 'lua';
    const seg = Math.floor((t - T.nv) * 7); ctx.relogio = '03:' + String(Math.floor(seg / 60)).padStart(2, '0') + ':' + String(seg % 60).padStart(2, '0');
    const k = sm(GARRA.ini, GARRA.contato, t), ap = sm(GARRA.contato, GARRA.aperto, t);
    if (k > 0) { pata.visible = true; desenhaPata(t, k, 0, ap); }
    ctx.pata = pata.visible ? 1 : 0; ctx.k = k; ctx.ap = ap;
    const pw = pataMundo(), zk = ease(sm(GARRA.ini, GARRA.ini + .22, t));
    const dir = V(CAMK.px - CAMK.lx, CAMK.py - CAMK.ly, CAMK.pz - CAMK.lz).normalize(), perto = pw.clone().addScaledVector(dir, 3.0);
    cam(lerp(CAMK.px, perto.x, zk), lerp(CAMK.py, perto.y, zk), lerp(CAMK.pz, perto.z, zk), lerp(CAMK.lx, pw.x, zk), lerp(CAMK.ly, pw.y, zk), lerp(CAMK.lz, pw.z, zk), lerp(CAMK.fov, 34, zk));
    for (const tj of [J1.t, GARRA.j2]) { const a = t - tj; if (a >= 0 && a < .35) { const m = (1 - a / .35) * (tj === J1.t ? .5 : 1); camera.position.x += Math.sin(a * 70) * .06 * m; camera.position.y += Math.sin(a * 55) * .045 * m; } }
  } else {
    // P8 REAÇÃO FINAL: Zeca volta à MESMA porta (eixo do P1), só luar, olhar chocado PRO SOFÁ; tremor amortecido → FREEZE 14.45
    const bt = t - T.zeca2; ctx.plano = 'P8'; ctx.luz = 'lua';
    poe(zeca, ZECA_PORTA.x, ZECA_PORTA.z, { x: sp.x, z: sp.z, nome: 'sofa' }, { pose: 'shock', expr: 'shock', look: 1, roupa: 'pijama', trem: Math.exp(-bt * 3) }, t);
    const pk = ease(bt / .3);
    cam(P1CAM.px, P1CAM.py, P1CAM.pz, P1CAM.lx, P1CAM.ly, P1CAM.lz, lerp(46, 40, pk)); balanco(t, .8);
    ctx.overlays.push(() => { const [px, py] = proj(V(ZECA_PORTA.x + 1.0, 6.15, ZECA_PORTA.z)); estouro('!?', px, py, bt - .04, '#FFC400'); });
  }
  sofaSombra.position.set(sofa.position.x, .03, sofa.position.z); sofaSombra.rotation.z = sofa.rotation.y;
  sofaSombra.material.opacity = .3 * clamp(1 - (sofa.position.y - SOFA_Y) * .5, .25, 1);
  camera.updateProjectionMatrix();
  for (const p of PERS) if (p.mesh.visible) p.mesh.rotation.y = Math.atan2(camera.position.x - p.mesh.position.x, camera.position.z - p.mesh.position.z) * .6;
  camera.lookAt(camAlvo);
  setLuz(ctx.luz);
  renderer.render(scene, camera); hudDraw(tReal, ctx);
  ULT = { t, tReal, ctx };
}

// ---------------- CAPTURA + QA ----------------
function compoe() { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0); g.drawImage(hud, 0, 0); return [c, g]; }
window.__captureJpeg = (q = .93) => compoe()[0].toDataURL('image/jpeg', q);
window.__capturePng = () => compoe()[0].toDataURL('image/png');
// QA: guia da área limpa + rótulo (só pra prova; nunca entra no vídeo)
window.__captureQA = (o = {}) => {
  const [c, g] = compoe();
  if (o.safe) {
    g.save(); g.fillStyle = 'rgba(255,30,90,.16)';
    g.fillRect(0, 0, W, H * SAFE.t); g.fillRect(0, H * SAFE.b, W, H * (1 - SAFE.b));
    g.fillRect(0, H * SAFE.t, W * SAFE.l, H * (SAFE.b - SAFE.t)); g.fillRect(W * SAFE.r, H * SAFE.t, W * (1 - SAFE.r), H * (SAFE.b - SAFE.t));
    g.strokeStyle = '#ff2d6f'; g.setLineDash([W * .02, W * .012]); g.lineWidth = Math.max(2, W * .005); g.strokeRect(W * SAFE.l, H * SAFE.t, W * (SAFE.r - SAFE.l), H * (SAFE.b - SAFE.t)); g.restore();
  }
  for (const m of o.marcas || []) { // linha tracejada vertical (ex.: onde o sofá estava no frame 0)
    const x = m.x * W, y0 = (m.y0 ?? .3) * H, y1 = (m.y1 ?? .75) * H, cor = m.cor || '#ff2d6f';
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#000'; g.lineWidth = Math.max(4, W * .011); g.setLineDash([W * .022, W * .014]); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
    g.strokeStyle = cor; g.lineWidth = Math.max(2, W * .006); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
    if (m.txt) {
      g.setLineDash([]); g.font = `800 ${W * .032}px Arial`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineJoin = 'round';
      const tx = clamp(x, W * .08, W * .92); g.lineWidth = W * .012; g.strokeStyle = '#000'; g.strokeText(m.txt, tx, y0 - W * .01); g.fillStyle = cor; g.fillText(m.txt, tx, y0 - W * .01);
    }
    g.restore();
  }
  if (o.label) {
    const fs = W * .038; g.save(); g.font = `800 ${fs}px Arial`; g.textBaseline = 'middle';
    const lines = String(o.label).split('\n'); const bh = fs * 1.35 * lines.length + fs * .5;
    g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(0, 0, W, bh); g.fillStyle = '#ffffff';
    lines.forEach((l, i) => g.fillText(l, W * .03, fs * .9 + i * fs * 1.35)); g.restore();
  }
  return c.toDataURL(o.type || 'image/png', o.q || .92);
};
// QA: medidas do quadro (plano, sofá, riso, pista, caixas dos personagens na tela em fração 0..1)
function bboxCanvas(p) {
  if (p._bbKey === p.key) return p._bb;
  const d = p.ctx.getImageData(0, 0, CW, CH).data; let x0 = CW, y0 = CH, x1 = -1, y1 = -1;
  for (let y = 0; y < CH; y += 2) for (let x = 0; x < CW; x += 2) if (d[(y * CW + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  p._bb = [x0, y0, x1, y1]; p._bbKey = p.key; return p._bb;
}
function canvasParaTela(p, a, b) { const v = V((a / CW - .5) * p.w, (1 - b / CH) * p.h, 0); p.mesh.localToWorld(v); const q = v.project(camera); return [q.x * .5 + .5, -q.y * .5 + .5]; }
function caixaTela(p, pts) { const s = pts.map(([a, b]) => canvasParaTela(p, a, b)); return [Math.min(...s.map(q => q[0])), Math.min(...s.map(q => q[1])), Math.max(...s.map(q => q[0])), Math.max(...s.map(q => q[1]))]; }
function caixaCabeca(p) { // cabeça + cabelo + orelhas, girada junto com a inclinação do corpo
  const { cx, headY, lean, feetY } = p.cabeca, cs = Math.cos(lean), sn = Math.sin(lean), longo = p.cfg.hair === 'longo';
  const a0 = cx - 152, a1 = cx + (longo ? 196 : 152), b0 = headY - (longo ? 130 : 144), b1 = headY + (longo ? 166 : 120);
  return [[a0, b0], [a1, b0], [a0, b1], [a1, b1]].map(([a, b]) => { const dx = a - cx, dy = b - feetY; return [cx + dx * cs - dy * sn, feetY + dx * sn + dy * cs]; });
}
window.__probe = (f, w, h) => {
  if (w && h) ajustarTamanho(w, h);
  renderFrame(f / FPS);
  const { t, ctx } = ULT, sp = V(sofa.position.x, 1.0, sofa.position.z).project(camera);
  const tela = v => { const q = v.clone().project(camera); return [q.x * .5 + .5, -q.y * .5 + .5, q.z < 1 ? 1 : 0]; };
  const pers = {};
  for (const [nome, p] of [['zeca', zeca], ['bia', bia]]) if (p.mesh.visible) {
    const [x0, y0, x1, y1] = bboxCanvas(p);
    pers[nome] = { pose: p.st.pose, expr: p.st.expr, x: p.mesh.position.x, face: p.face, alvo: p.alvo, riso: p.st.riso ?? null, trem: p.st.trem ?? null,
      corpo: caixaTela(p, [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]), cabeca: caixaTela(p, caixaCabeca(p)) };
  }
  const cs = []; for (const a of [-2.8, 2.8]) for (const b of [0, 2.75]) for (const c of [-1.0, 1.0]) { const v = V(a, b, c); sofa.localToWorld(v); v.project(camera); cs.push([v.x * .5 + .5, -v.y * .5 + .5]); }
  const sofaCaixa = [Math.min(...cs.map(q => q[0])), Math.min(...cs.map(q => q[1])), Math.max(...cs.map(q => q[0])), Math.max(...cs.map(q => q[1]))];
  // pés do sofá (menor y no mundo) e base/afastamento do sprite das garras (clipping)
  let pesY = 1e9; for (const sx of [-2.27, 2.27]) for (const sz of [-.87, .87]) pesY = Math.min(pesY, sofa.localToWorld(V(sx, 0, sz)).y);
  let pataInfo = null;
  if (pata_vis()) {
    let baseY = 1e9; for (const dx of [-PATA_W / 2, PATA_W / 2]) baseY = Math.min(baseY, sofa.localToWorld(V(PATA_X + dx, 0, PATA_Z)).y);
    pataInfo = { k: ctx.k, ap: ctx.ap, baseY, folgaFaceContorno: PATA_Z - (1.0 + .045), largura: PATA_W, tela: tela(pataMundo()) };
  }
  const fw = V(); camera.getWorldDirection(fw);
  return { f, t, plano: ctx.plano, luz: ctx.luz, vel: ctx.vel, riso: ctx.riso, relogio: ctx.relogio, freeze: ctx.freeze >= 0, criatura: false,
    sofa: { x: sofa.position.x, y: sofa.position.y, z: sofa.position.z, ry: sofa.rotation.y, rz: sofa.rotation.z, sq: sofa.scale.y }, pesY,
    sofaTela: [sp.x * .5 + .5, -sp.y * .5 + .5], sofaCaixa, pata: pataInfo,
    cam: { p: camera.position.toArray(), alvo: camAlvo.toArray(), fov: camera.fov, fwd: fw.toArray() },
    abajur: { emissive: cupula.material.emissiveIntensity, luz: lampLight.intensity }, refs: { tapete: tela(V(0, .02, -1.6)), rodape: tela(V(0, .25, -7.1)), sombra: tela(sofaSombra.position) },
    room: { espelhado: roomGroup.scale.x < 0, todosNoRoom: [sala, sofa, sofaSombra, poltrona, mesa, rack, abajur, planta, lateral, zeca.mesh, bia.mesh, pata].every(o => { let q = o; while (q && q !== roomGroup) q = q.parent; return q === roomGroup; }) },
    pers };
};
const pata_vis = () => pata.visible;
window.__meta = () => ({ DUR, FPS, SAFE, T, PLANOS, CORTES });

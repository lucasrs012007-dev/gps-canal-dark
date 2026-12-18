// EP26 DEMO 15s — "E se alguém mudasse seus móveis toda noite?"
// Molde EP04/Ricks: 2D contorno grosso (personagens em canvas) sobre 3D claro (Three.js).
// Ref REA (só molde, não personagens/roteiro): gancho de AÇÃO 0-2s, riso cético, revelação visual antes da explicação.
// Demo SEM voz: legenda placeholder (timestamps.json "estimado"). Cada quadro = renderFrame(t) puro.
import * as THREE from 'three';
export const DUR = 15.0, FPS = 30;
let TS = { palavras: [], duracao_s: DUR }; export function definirTimestamps(ts) { if (ts) TS = ts; }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);
const hud = document.createElement('canvas'); hud.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
document.body.appendChild(hud); const hx = hud.getContext('2d');
let W = 540, H = 960;
const scene = new THREE.Scene();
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

// ---------------- LUZ PADRÃO: Key + Hemisphere + Rim (+ lâmpada quente à noite) ----------------
const hemi = new THREE.HemisphereLight(0xfff4e6, 0xe8b98a, 1.15); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe6c0, 2.6); key.position.set(9, 16, 12); key.castShadow = true;
key.shadow.mapSize.set(1536, 1536); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
key.shadow.bias = -0.0005; key.shadow.radius = 4; scene.add(key);
const rim = new THREE.DirectionalLight(0xbfe2ff, 1.0); rim.position.set(-8, 10, -14); scene.add(rim);
const lampLight = new THREE.PointLight(0xffb45e, 0, 16, 1.6); lampLight.position.set(-7.4, 4.6, -5.2); scene.add(lampLight);
function setLuz(modo) {
  if (modo === 'dia') {
    scene.background = new THREE.Color(0xf6e7cf); scene.fog = new THREE.Fog(0xf6e7cf, 40, 90);
    hemi.color.set(0xfff4e6); hemi.groundColor.set(0xe8b98a); hemi.intensity = 1.15;
    key.color.set(0xffe6c0); key.intensity = 2.6; key.position.set(9, 16, 12);
    rim.color.set(0xbfe2ff); rim.intensity = 1.0; lampLight.intensity = 0; renderer.toneMappingExposure = 1.12;
    windowGlass.material.map = texCeuDia; tvTela.material.color.set(0x1a2230);
  } else if (modo === 'noite') { // noite "clara": azul legível, nunca escuro sobre escuro
    scene.background = new THREE.Color(0x2b3566); scene.fog = new THREE.Fog(0x2b3566, 40, 90);
    hemi.color.set(0xa9b8ff); hemi.groundColor.set(0x4a3f7a); hemi.intensity = 1.25;
    key.color.set(0xc4d4ff); key.intensity = 1.7; key.position.set(5, 14, -10); // luar entrando pela janela
    rim.color.set(0x8fb4ff); rim.intensity = 1.3; lampLight.intensity = 38; renderer.toneMappingExposure = 1.22;
    windowGlass.material.map = texCeuNoite; tvTela.material.color.set(0x0e1426);
  } else { // 'nv' visão noturna da câmera do celular
    scene.background = new THREE.Color(0x0b3a18); scene.fog = new THREE.Fog(0x0b3a18, 14, 40);
    hemi.color.set(0x9dffb0); hemi.groundColor.set(0x145c26); hemi.intensity = 1.7;
    key.color.set(0xb8ffc4); key.intensity = 1.5; key.position.set(6, 12, 8);
    rim.color.set(0x7dff9a); rim.intensity = 1.2; lampLight.intensity = 0; renderer.toneMappingExposure = 1.15;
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
}, 5, 5);
const texParede = ctex(512, 512, g => {
  g.fillStyle = '#f4e2c2'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(232,150,110,.16)'; g.fillRect(x, 0, 26, 512); }
  g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 97) % 512, (i * 151) % 512, 5, 0, 7); g.fill(); }
}, 6, 2);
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
const sala = new THREE.Group(); scene.add(sala);
const piso = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshStandardMaterial({ map: texPiso, roughness: .75 }));
piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0, 0); piso.receiveShadow = true; sala.add(piso);
const matParede = new THREE.MeshStandardMaterial({ map: texParede, roughness: .95 });
const paredeFundo = new THREE.Mesh(new THREE.PlaneGeometry(30, 11), matParede); paredeFundo.position.set(0, 5.5, -7.2); paredeFundo.receiveShadow = true; sala.add(paredeFundo);
const paredeEsq = new THREE.Mesh(new THREE.PlaneGeometry(24, 11), matParede); paredeEsq.rotation.y = Math.PI / 2; paredeEsq.position.set(-11.5, 5.5, 0); paredeEsq.receiveShadow = true; sala.add(paredeEsq);
box(sala, 30, .5, .2, M(0xffffff), 0, .25, -7.1, 0); box(sala, .2, .5, 24, M(0xffffff), -11.4, .25, 0, 0);
// porta na parede esquerda
box(sala, .25, 6.6, .35, M(0xffffff), -11.3, 3.3, -3.2); box(sala, .25, 6.6, .35, M(0xffffff), -11.3, 3.3, 0.6);
box(sala, .25, .35, 4.15, M(0xffffff), -11.3, 6.6, -1.3);
box(sala, .1, 6.4, 3.7, M(0xb9784a), -11.38, 3.2, -1.3, 0);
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
// tapete
const tapete = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshStandardMaterial({ map: ctex(256, 256, g => { g.fillStyle = '#f2c14e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#e07a3a'; g.lineWidth = 14; for (let r = 30; r < 130; r += 34) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } }), roughness: 1 }));
tapete.rotation.x = -Math.PI / 2; tapete.position.set(0, .02, -1.6); tapete.receiveShadow = true; sala.add(tapete);

// SOFÁ (protagonista dos móveis) — origem no chão, frente = +z
const sofa = new THREE.Group(); scene.add(sofa);
const mSofa = M(0x2fb3a8, .9), mSofaD = M(0x23897f, .9), mAlmof = M(0xffd166, .95);
box(sofa, 5.0, .9, 2.0, mSofa, 0, .75, 0);           // assento base (fundo em y=.30)
box(sofa, 5.0, 1.7, .55, mSofaD, 0, 1.9, -.75);      // encosto
for (const s of [-1, 1]) box(sofa, .55, 1.45, 2.0, mSofaD, s * 2.5, 1.0, 0); // braços
for (const s of [-1, 1]) box(sofa, 2.2, .38, 1.4, mSofa, s * 1.13, 1.38, .15, .035); // almofadas assento
box(sofa, .9, .9, .3, mAlmof, -1.6, 2.0, -.35, .03).rotation.z = .2;
for (const sx of [-2.2, 2.2]) for (const sz of [-.8, .8]) cyl(sofa, .09, .07, .3, M(0x5a3a1a), sx, .15, sz, 0);
const sofaSombra = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .28, depthWrite: false }));
sofaSombra.rotation.x = -Math.PI / 2; sofaSombra.position.y = .03; scene.add(sofaSombra);
// poltrona
const poltrona = new THREE.Group(); scene.add(poltrona);
box(poltrona, 2.0, .8, 1.8, M(0xe86f4a), 0, .7, 0); box(poltrona, 2.0, 1.4, .45, M(0xc9583a), 0, 1.6, -.7);
for (const s of [-1, 1]) box(poltrona, .4, 1.1, 1.8, M(0xc9583a), s * 1.0, .95, 0);
// mesa de centro
const mesa = new THREE.Group(); scene.add(mesa);
box(mesa, 3.0, .2, 1.6, M(0xb5794a), 0, .95, 0); for (const sx of [-1.3, 1.3]) for (const sz of [-.6, .6]) box(mesa, .16, .9, .16, M(0x8a5a2b), sx, .45, sz, .025);
// rack + TV
const rack = new THREE.Group(); rack.position.set(7.6, 0, -6.1); scene.add(rack);
box(rack, 4.2, 1.3, 1.2, M(0xf0f0ea), 0, .65, 0); box(rack, 3.6, 2.1, .18, M(0x1c1f26), 0, 2.45, 0);
const tvTela = box(rack, 3.3, 1.8, .05, new THREE.MeshBasicMaterial({ color: 0x1a2230 }), 0, 2.45, .1, 0);
// abajur de pé
const abajur = new THREE.Group(); scene.add(abajur);
cyl(abajur, .5, .6, .15, M(0x2a2f3a), 0, .08, 0); cyl(abajur, .06, .06, 3.8, M(0x2a2f3a), 0, 2.0, 0, .02);
const cupula = cyl(abajur, .55, .9, 1.0, new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffc46b, emissiveIntensity: 0 }), 0, 4.2, 0);
// planta
const planta = new THREE.Group(); scene.add(planta);
cyl(planta, .55, .42, 1.0, M(0xd9643a), 0, .5, 0);
for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.45, 14, 10), M(0x3fae5a, .9)); f.scale.set(1, 1.7, .5); const a = i / 7 * Math.PI * 2; f.position.set(Math.cos(a) * .4, 1.7 + (i % 2) * .4, Math.sin(a) * .4); f.rotation.set(Math.sin(a) * .5, 0, Math.cos(a) * .5); f.castShadow = true; outline(f, .03); planta.add(f); }
// mesinha lateral + tripé + celular (armadilha)
const lateral = new THREE.Group(); lateral.position.set(5.4, 0, 1.4); scene.add(lateral);
box(lateral, 1.6, .14, 1.3, M(0xb5794a), 0, 1.65, 0); for (const sx of [-.65, .65]) for (const sz of [-.5, .5]) box(lateral, .1, 1.6, .1, M(0x8a5a2b), sx, .8, sz, .02);
const tripe = new THREE.Group(); tripe.position.set(0, 1.72, 0); lateral.add(tripe);
for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = cyl(tripe, .025, .025, .62, M(0x22252c), Math.cos(a) * .16, .28, Math.sin(a) * .16, .015); l.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); }
cyl(tripe, .04, .04, .35, M(0x22252c), 0, .7, 0, .015);
const celular = new THREE.Group(); celular.position.set(0, 1.35, 0); tripe.add(celular);
box(celular, .62, 1.1, .07, M(0x15181f, .4), 0, 0, 0, .02);
const telaCv = document.createElement('canvas'); telaCv.width = 256; telaCv.height = 448; const telaG = telaCv.getContext('2d');
const telaTex = new THREE.CanvasTexture(telaCv); telaTex.colorSpace = THREE.SRGBColorSpace;
const tela = new THREE.Mesh(new THREE.PlaneGeometry(.54, 1.0), new THREE.MeshBasicMaterial({ map: telaTex, toneMapped: false })); tela.position.z = .04; celular.add(tela);
celular.rotation.y = 0; // tela (+z local) olha pra longe do sofá; definido em renderFrame
function desenhaTela(t, nv) {
  const g = telaG; g.fillStyle = nv ? '#0f4a1f' : '#101622'; g.fillRect(0, 0, 256, 448);
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6;
  for (const [x, y, dx, dy] of [[24, 60, 1, 1], [232, 60, -1, 1], [24, 388, 1, -1], [232, 388, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 40); g.lineTo(x, y); g.lineTo(x + dx * 40, y); g.stroke(); }
  if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ff2b2b'; g.beginPath(); g.arc(46, 30, 12, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.font = '900 30px Arial'; g.textAlign = 'left'; g.fillText('REC', 66, 41);
  g.font = '700 26px Arial'; g.textAlign = 'center'; const s = Math.floor(t * 3) % 60;
  g.fillText('00:0' + Math.floor(t / 20) + ':' + String(s).padStart(2, '0'), 128, 428);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(64, 200, 128, 70); // "sofá" no visor
  telaTex.needsUpdate = true;
}
// poeira (InstancedMesh leve) — rastro do sofá arrastado
const POEIRA = 44; const poeira = new THREE.InstancedMesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf3e6d3, roughness: 1, transparent: true, opacity: .85 }), POEIRA);
scene.add(poeira); const dm = new THREE.Object3D();
function poeiraAt(x0, z0, dir, idade, forca = 1) {
  poeira.visible = forca > 0;
  for (let i = 0; i < POEIRA; i++) {
    const ph = ((i * .137 + idade * 1.4) % 1), r = .3 + ph * 1.6 * forca;
    dm.position.set(x0 - dir * (ph * 2.6 + (i % 5) * .25), .15 + ph * 1.3 + Math.sin(i) * .2, z0 + Math.sin(i * 2.3) * 1.1);
    dm.scale.setScalar(r * (1 - ph) + .05); dm.updateMatrix(); poeira.setMatrixAt(i, dm.matrix);
  }
  poeira.instanceMatrix.needsUpdate = true;
}
// criatura (revelação) — sprite 2D: patas espalmadas no FUNDO do sofá (contato real)
const criCv = document.createElement('canvas'); criCv.width = 640; criCv.height = 360; const criG = criCv.getContext('2d');
const criTex = new THREE.CanvasTexture(criCv); criTex.colorSpace = THREE.SRGBColorSpace;
const CRI_W = 3.2, CRI_H = 1.8;
const criatura = new THREE.Mesh(new THREE.PlaneGeometry(CRI_W, CRI_H).translate(0, CRI_H / 2, 0), new THREE.MeshBasicMaterial({ map: criTex, transparent: true, alphaTest: .4, toneMapped: false }));
scene.add(criatura);
function desenhaCriatura(t, abre) {
  const g = criG; g.clearRect(0, 0, 640, 360);
  const lw = 12; g.lineJoin = 'round'; g.lineCap = 'round';
  // braços pra cima até o topo (y=0 = fundo do sofá)
  for (const s of [-1, 1]) {
    const bx = 320 + s * 120, px = 320 + s * 190;
    for (const [c, w] of [[INK, 58], ['#3a2f5e', 40]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(bx, 250); g.quadraticCurveTo(bx + s * 80, 140, px, 26); g.stroke(); }
    g.fillStyle = '#3a2f5e'; g.strokeStyle = INK; g.lineWidth = lw; rr(g, px - 52, 4, 104, 40, 18); g.fill(); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 6; for (const d of [-24, 0, 24]) { g.beginPath(); g.moveTo(px + d, 8); g.lineTo(px + d, 30); g.stroke(); }
  }
  // corpo peludo
  g.fillStyle = '#2b2346'; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath();
  const n = 26; for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI, r = (i % 2 ? 150 : 170) + Math.sin(t * 9 + i) * 4; const x = 320 + Math.cos(a) * r * 1.25, y = 360 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(150,140,220,.35)'; g.beginPath(); g.ellipse(250, 240, 60, 30, -.4, 0, 7); g.fill();
  // olhos brilhando (abrem na revelação)
  for (const s of [-1, 1]) {
    const ex = 320 + s * 62, ey = 262, ry = 40 * abre;
    const gl = g.createRadialGradient(ex, ey, 4, ex, ey, 80); gl.addColorStop(0, 'rgba(255,250,150,.9)'); gl.addColorStop(1, 'rgba(255,250,150,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(ex, ey, 80 * abre, 0, 7); g.fill();
    g.fillStyle = '#fff35a'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.ellipse(ex, ey, 40, Math.max(ry, 3), 0, 0, 7); g.fill(); g.stroke();
    if (abre > .3) { g.fillStyle = INK; g.beginPath(); g.ellipse(ex + s * -6, ey, 9, ry * .8, 0, 0, 7); g.fill(); }
  }
  // sorriso com dentinhos
  g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(262, 318); g.quadraticCurveTo(320, 350 + 10 * abre, 378, 318); g.closePath(); g.fill(); g.stroke();
  criTex.needsUpdate = true;
}

// ---------------- PERSONAGENS 2D (contorno grosso, canvas -> plano no 3D) ----------------
const CW = 640, CH = 768;
function personagem(cfg) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.anisotropy = 8;
  const h = cfg.h || 5.4, w = h * CW / CH;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0),
    new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .85, alphaTest: .45, side: THREE.DoubleSide, roughness: .95 }));
  mesh.castShadow = true; scene.add(mesh);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .32, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .04; sh.scale.set(1.15, .55, 1); scene.add(sh);
  return { cv, ctx: cv.getContext('2d'), tex, mesh, sh, cfg, key: '', h };
}
function limb(x, a, b, c, d, e, f, lw, cor) { x.strokeStyle = cor; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f); x.stroke(); }
function listras(x, cor) { x.fillStyle = cor; for (let i = -10; i < 30; i++) x.fillRect(0, i * 36, CW, 14); }
function desenhaPersonagem(p, t, st) {
  const k = [Math.floor(t * 15), st.pose, st.expr, st.look, st.mouth | 0, st.roupa].join('|');
  if (p.key === k) return; p.key = k;
  const x = p.ctx, c = p.cfg, pj = st.roupa === 'pijama';
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, CW, CH); x.lineJoin = 'round';
  const cx = 320, feetY = 752, pose = st.pose, walk = pose === 'walk';
  const bob = walk ? Math.abs(Math.sin(t * 9.5)) * 14 : Math.sin(t * 3.2) * 4;
  const hipY = feetY - 214 - bob, torsoH = 206, torsoW = 200, torsoTop = hipY - torsoH + 18, shY = torsoTop + 52;
  const headY = torsoTop - 96, fx = (st.look || 0) * 14;
  const shirt = pj ? c.pijama : c.shirt, pants = pj ? c.pijama : c.pants;
  let lean = walk ? Math.sin(t * 9.5) * .03 : Math.sin(t * 1.7) * .015;
  if (pose === 'laugh') lean = -.13 + Math.sin(t * 22) * .035;
  if (pose === 'shock') lean = -.05 + Math.sin(t * 40) * .012;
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
  if (pj) { // calça listrada por cima
    x.save(); x.globalCompositeOperation = 'source-atop'; x.restore();
  }
  // braços
  const tremor = st.expr === 'shock' ? Math.sin(t * 46) * 5 : 0, wave = Math.sin(t * 4) * 8;
  function mao(hx2, hy2, r = 21) { x.fillStyle = c.pele; x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.arc(hx2, hy2, r, 0, 7); x.fill(); x.stroke(); }
  function braco(s, ex, ey, hx2, hy2, semMao) {
    const sx = cx + s * 90;
    limb(x, sx, shY, (sx + ex) / 2, (shY + ey) / 2, ex, ey, 48, INK); limb(x, sx, shY, (sx + ex) / 2, (shY + ey) / 2, ex, ey, 35, shirt);
    limb(x, ex, ey, (ex + hx2) / 2, (ey + hy2) / 2, hx2, hy2, 36, INK); limb(x, ex, ey, (ex + hx2) / 2, (ey + hy2) / 2, hx2, hy2, 24, pj ? shirt : c.pele);
    if (!semMao) mao(hx2, hy2);
  }
  function maoAberta(hx2, hy2, s) {
    mao(hx2, hy2, 24); x.strokeStyle = INK; x.lineWidth = 10; x.lineCap = 'round';
    for (const a of [-.9, -.3, .3, .9]) { const ang = -Math.PI / 2 + a * .55 + s * .2; x.beginPath(); x.moveTo(hx2 + Math.cos(ang) * 20, hy2 + Math.sin(ang) * 20); x.lineTo(hx2 + Math.cos(ang) * 40, hy2 + Math.sin(ang) * 40); x.stroke(); }
    x.strokeStyle = c.pele; x.lineWidth = 5;
    for (const a of [-.9, -.3, .3, .9]) { const ang = -Math.PI / 2 + a * .55 + s * .2; x.beginPath(); x.moveTo(hx2 + Math.cos(ang) * 18, hy2 + Math.sin(ang) * 18); x.lineTo(hx2 + Math.cos(ang) * 38, hy2 + Math.sin(ang) * 38); x.stroke(); }
  }
  const depoisCabeca = [];
  if (pose === 'shock') {
    for (const s of [-1, 1]) { braco(s, cx + s * 165, shY - 6, cx + s * 196, shY - 112 + tremor * s, true); maoAberta(cx + s * 196, shY - 112 + tremor * s, s); }
  } else if (pose === 'headhold') {
    depoisCabeca.push(() => { for (const s of [-1, 1]) braco(s, cx + s * 178, shY - 20, cx + s * 120, headY + 26 + wave * .3); });
  } else if (pose === 'point') { // aponta com o braço da FRENTE (+x = lado pra onde olha)
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .4);
    braco(1, cx + 170, shY + 8, cx + 236, shY - 18 + wave * .3);
    x.strokeStyle = INK; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + 240, shY - 20 + wave * .3); x.lineTo(cx + 286, shY - 30 + wave * .3); x.stroke();
    x.strokeStyle = c.pele; x.lineWidth = 8; x.beginPath(); x.moveTo(cx + 242, shY - 20 + wave * .3); x.lineTo(cx + 284, shY - 30 + wave * .3); x.stroke();
  } else if (pose === 'laugh') { // mão na barriga + outra batendo no ar
    const slap = Math.sin(t * 14) * 22;
    braco(1, cx + 140, shY + 112, cx + 34, shY + 150);
    braco(-1, cx - 168, shY + 12, cx - 200, shY - 86 + slap, true); maoAberta(cx - 200, shY - 86 + slap, -1);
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
  for (const s of [-1, 1]) { x.fillStyle = c.pele; x.strokeStyle = INK; x.lineWidth = 11; x.beginPath(); x.ellipse(cx + s * 122 + fx * .3, headY + 12, 24, 30, 0, 0, 7); x.fill(); x.stroke(); }
  x.fillStyle = c.pele; x.strokeStyle = INK; x.lineWidth = 15; x.beginPath(); x.ellipse(cx, headY, hRX, hRY, 0, 0, 7); x.fill(); x.stroke();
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
      x.fillStyle = INK; x.beginPath(); x.arc(cx + s * 44 + fx + lx * (erx - 10), ly + 2, big ? 7 : 10, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + s * 44 + fx + lx * (erx - 10) - 3, ly - 3, 3, 0, 7); x.fill();
    }
  }
  // sobrancelhas
  x.strokeStyle = INK; x.lineWidth = 10;
  for (const s of [-1, 1]) {
    const bx = cx + s * 44 + fx, by = ex === 'shock' ? ly - 50 : ly - 38;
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
    const op = 30 + Math.abs(Math.sin(t * 18)) * 16;
    x.beginPath(); x.moveTo(cx - 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my - 16, cx + 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my + op * 2, cx - 52 + fx, my - 10); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx - 40 + fx, my - 10, 80, 12);
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + op * .9, 22, 12, 0, 0, 7); x.fill();
  } else if (ex === 'shock' || mo > 0) {
    const r = ex === 'shock' ? 24 + Math.sin(t * 30) * 2 : 8 + mo * 7;
    x.beginPath(); x.ellipse(cx + fx, my, r * .85, r * 1.1, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + r * .5, r * .5, r * .3, 0, 0, 7); x.fill();
  } else if (ex === 'worried') {
    x.beginPath(); x.moveTo(cx - 30 + fx, my + 4); x.quadraticCurveTo(cx - 15 + fx, my - 8, cx + fx, my + 2); x.quadraticCurveTo(cx + 15 + fx, my + 10, cx + 30 + fx, my - 2); x.stroke();
  } else if (ex === 'sleepy') {
    x.beginPath(); x.moveTo(cx - 18 + fx, my); x.lineTo(cx + 18 + fx, my); x.stroke();
  } else { x.beginPath(); x.arc(cx + fx, my - 16, 28, .25 * Math.PI, .75 * Math.PI); x.stroke(); }
  if (ex === 'sleepy') { x.fillStyle = c.pele; for (const s of [-1, 1]) { x.fillRect(cx + s * 44 + fx - 22, ly - 28, 44, 26); } x.strokeStyle = INK; x.lineWidth = 7; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 44 + fx - 20, ly - 2); x.lineTo(cx + s * 44 + fx + 20, ly - 2); x.stroke(); } }
  for (const f of depoisCabeca) f();
  x.restore();
  p.tex.needsUpdate = true;
}
const zeca = personagem({ shirt: '#3f7fbf', pants: '#33415e', pele: '#f4c49a', hair: 'curto', hairCor: '#2a2522', pijama: '#7fb2e8', pijamaListra: '#5a8fd0', h: 5.6 });
const bia = personagem({ shirt: '#ef5b8f', pants: '#2b3648', pele: '#c98d63', hair: 'longo', hairCor: '#4a2a18', estampa: 'estrela', tenis: '#2fb3a8', h: 5.3 });
const PERS = [zeca, bia];
// face=+1 olha pra direita da tela; olhar dirigido a quem/que interage
function poe(p, x0, z0, face, st, t) {
  p.mesh.visible = p.sh.visible = true; p.mesh.position.set(x0, 0, z0); p.sh.position.set(x0, .04, z0);
  p.mesh.scale.x = face; desenhaPersonagem(p, t, st);
}

// ---------------- HUD: legenda pop, balão, visão noturna, flashes ----------------
const CHAVES = new Set(['móveis', 'noite', 'manhã', 'lugar', 'riu', 'câmera', 'gravando', 'sofá', 'mexe', 'embaixo', 'ninguém']);
const CORTES = [2.0, 4.4, 6.4, 8.4, 10.2, 12.2];
function proj(v) { const p = v.clone().project(camera); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; }
function balao(txt, px, py, cauda, idade, corTxt = INK) {
  const pop = .6 + .4 * ease(sm(0, .22, idade)) + .08 * Math.exp(-idade * 8) * Math.sin(idade * 30);
  hx.save(); hx.translate(px, py); hx.scale(pop, pop);
  hx.font = `900 ${W * .085}px Arial`; const tw = hx.measureText(txt).width, bw = tw + W * .09, bh = W * .15;
  hx.restore(); hx.save(); px = clamp(px, bw / 2 * pop + W * .03, W - bw / 2 * pop - W * .03); py = clamp(py, H * .07 + bh / 2, H * .7);
  hx.translate(px, py); hx.scale(pop, pop); hx.font = `900 ${W * .085}px Arial`;
  hx.fillStyle = 'rgba(0,0,0,.25)'; rr(hx, -bw / 2 + 6, -bh / 2 + 8, bw, bh, bh / 2); hx.fill();
  hx.fillStyle = '#ffffff'; hx.strokeStyle = INK; hx.lineWidth = W * .012;
  hx.beginPath(); hx.moveTo(cauda[0] * .2, bh / 2 - 4); hx.lineTo(cauda[0], cauda[1]); hx.lineTo(cauda[0] * .2 + W * .06, bh / 2 - 4); hx.closePath(); hx.fill(); hx.stroke();
  rr(hx, -bw / 2, -bh / 2, bw, bh, bh / 2); hx.fill(); hx.stroke();
  hx.fillStyle = '#ffffff'; hx.fillRect(cauda[0] * .2 + 4, bh / 2 - W * .02, W * .05, W * .02);
  hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillStyle = corTxt; hx.fillText(txt, 0, 2); hx.restore();
}
function estouro(txt, px, py, idade, cor) {
  if (idade < 0) return; px = clamp(px, W * .17, W * .83); py = clamp(py, H * .2, H * .7); const pop = .5 + .5 * ease(sm(0, .18, idade)) + .15 * Math.exp(-idade * 7) * Math.sin(idade * 26);
  hx.save(); hx.translate(px, py); hx.rotate(-.12 + Math.sin(idade * 20) * .03 * Math.exp(-idade * 3)); hx.scale(pop, pop);
  hx.font = `900 ${W * .16}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
  hx.lineWidth = W * .03; hx.strokeStyle = INK; hx.lineJoin = 'round'; hx.strokeText(txt, 0, 0); hx.fillStyle = cor; hx.fillText(txt, 0, 0); hx.restore();
}
function hudDraw(t, ctx) {
  hx.clearRect(0, 0, W, H);
  // grade de cor por clima
  const grade = ctx.luz === 'dia' ? ['rgba(255,215,140,.10)', 'rgba(60,30,0,.10)'] : ctx.luz === 'noite' ? ['rgba(60,70,150,.10)', 'rgba(10,10,40,.22)'] : ['rgba(60,255,110,.10)', 'rgba(0,40,10,.25)'];
  const lg = hx.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, grade[0]); lg.addColorStop(1, grade[1]); hx.fillStyle = lg; hx.fillRect(0, 0, W, H);
  const vg = hx.createRadialGradient(W / 2, H * .46, H * .3, W / 2, H / 2, H * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, ctx.luz === 'nv' ? 'rgba(0,25,5,.65)' : 'rgba(10,15,35,.28)');
  hx.fillStyle = vg; hx.fillRect(0, 0, W, H);
  if (ctx.luz === 'nv') { // visor da câmera: scanlines, REC, hora
    hx.fillStyle = 'rgba(0,0,0,.16)'; for (let y = (t * 60) % 6; y < H; y += 6) hx.fillRect(0, y, W, 2);
    hx.strokeStyle = 'rgba(220,255,225,.9)'; hx.lineWidth = W * .009; const m = W * .07, L = W * .1;
    for (const [x0, y0, dx, dy] of [[m, H * .1, 1, 1], [W - m, H * .1, -1, 1], [m, H * .76, 1, -1], [W - m, H * .76, -1, -1]]) { hx.beginPath(); hx.moveTo(x0, y0 + dy * L); hx.lineTo(x0, y0); hx.lineTo(x0 + dx * L, y0); hx.stroke(); }
    hx.font = `900 ${W * .055}px Arial`; hx.textBaseline = 'middle'; hx.textAlign = 'left';
    if (Math.floor(t * 2) % 2 === 0) { hx.fillStyle = '#ff3030'; hx.beginPath(); hx.arc(m + W * .06, H * .14, W * .02, 0, 7); hx.fill(); }
    hx.fillStyle = '#eaffee'; hx.fillText('REC', m + W * .1, H * .142);
    hx.textAlign = 'right'; const seg = Math.floor((t - 10.2) * 7 + 12); hx.fillText('03:' + String(12 + Math.floor(seg / 60)).padStart(2, '0') + ':' + String(seg % 60).padStart(2, '0'), W - m - W * .03, H * .142);
  }
  // flash/whip no corte
  for (const c of CORTES) {
    const a = t - c; if (a >= 0 && a < .14) {
      const k = 1 - a / .14; hx.save(); hx.globalAlpha = k * .8;
      for (let i = 0; i < 12; i++) { const y = (i / 12) * H + Math.sin(i * 9) * 12, len = W * (.35 + ((i * 37) % 50) / 100), x0 = W * (1 - a / .14 * 1.6) - len / 2; const wg = hx.createLinearGradient(x0 - len / 2, 0, x0 + len / 2, 0); wg.addColorStop(0, 'rgba(255,255,255,0)'); wg.addColorStop(.5, 'rgba(255,255,255,.8)'); wg.addColorStop(1, 'rgba(255,255,255,0)'); hx.fillStyle = wg; hx.fillRect(x0 - len / 2, y, len, 3 + (i % 3) * 2); }
      hx.fillStyle = `rgba(255,255,255,${k * .22})`; hx.fillRect(0, 0, W, H); hx.restore();
    }
  }
  for (const f of ctx.overlays) f();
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

// ---------------- DIREÇÃO: 7 planos, corte ~2s, punch-in em impacto ----------------
// Posições-base da sala
const SOFA_CASA = { x: 0, z: -3.4, ry: 0 };
function resetSala() {
  sofa.position.set(SOFA_CASA.x, 0, SOFA_CASA.z); sofa.rotation.set(0, 0, 0);
  poltrona.position.set(-7.2, 0, -3.2); poltrona.rotation.set(0, .5, 0);
  mesa.position.set(0, 0, -.2); mesa.rotation.set(0, 0, 0);
  abajur.position.set(-7.4, 0, -5.6); abajur.rotation.set(0, 0, 0);
  planta.position.set(-9.6, 0, -5.8); planta.rotation.set(0, 0, 0); planta.scale.setScalar(1);
  quadro.rotation.z = 0; criatura.visible = false; poeira.visible = false; celular.visible = true;
  cupula.material.emissiveIntensity = 0;
  for (const p of PERS) { p.mesh.visible = p.sh.visible = false; }
}
function noiteSala() { mesa.position.set(-5.2, 0, 1.6); mesa.rotation.y = .3; }
function bagunca() { // "de manhã, tudo fora do lugar"
  sofa.position.set(.8, 0, -5.6); sofa.rotation.y = Math.PI;           // virado pra parede
  poltrona.position.set(0, 1.05, -.2); poltrona.rotation.set(0, -.4, 0); // em cima da mesa de centro
  abajur.position.set(7.6, 1.3, -6.1); abajur.rotation.set(0, 0, 0); abajur.scale.setScalar(.6); // em cima do rack
  planta.position.set(-9.6, 0, -5.8); planta.rotation.z = Math.PI / 2; planta.position.y = .55; // deitada
  quadro.rotation.z = Math.PI;                                           // de cabeça pra baixo
}
const camAlvo = new THREE.Vector3();
function cam(px, py, pz, lx, ly, lz, fov) { camera.position.set(px, py, pz); camAlvo.set(lx, ly, lz); camera.fov = fov; }
function balanco(t, amp = 1) { camera.position.x += Math.sin(t * 1.3) * .06 * amp; camera.position.y += Math.sin(t * 1.9 + 1) * .04 * amp; }

export function renderFrame(t) {
  t = clamp(t, 0, DUR - 1e-4);
  resetSala(); abajur.scale.setScalar(1);
  const ctx = { luz: 'dia', overlays: [] };
  if (t < 2.0) {
    // P0 GANCHO DE AÇÃO (0-2s): sofá dispara pela sala sozinho; Zeca de pijama na porta, choque. Whip + punch-in em 1.05s.
    ctx.luz = 'noite'; cupula.material.emissiveIntensity = 1.4;
    noiteSala(); const k = ease(sm(0, 1.0, t));
    sofa.position.set(lerp(4.2, -1.2, k), 0, -3.2); sofa.rotation.y = -.35 * (1 - k) + Math.sin(t * 22) * .04 * (1 - k); sofa.rotation.z = Math.sin(t * 30) * .02 * (1 - k);
    poltrona.rotation.y = .5 + t * 5.5;
    poeiraAt(sofa.position.x + 2.2, -3.2, -1, t, 1 - sm(1.2, 2.0, t) * .7);
    poe(zeca, -2.4, 3.4, 1, { pose: 'shock', expr: t < .35 ? 'sleepy' : 'shock', look: 1, roupa: 'pijama' }, t);
    if (t < 1.05) {
      cam(lerp(-1.0, -1.6, k), 3.3, 12.4, lerp(.2, -1.2, k), 2.3, -2.4, 47); balanco(t, 2);
    } else {
      const b = t - 1.05; // whip pro rosto + punch-in
      cam(-.2, 4.0, 8.6, -2.2, 3.7, 3.4, lerp(40, 31, ease(b / .35))); balanco(t, 1.5);
      const [px, py] = proj(new THREE.Vector3(-1.2, 5.9, 3.4)); ctx.overlays.push(() => estouro('!?', px, py, b, '#FFC400'));
    }
  } else if (t < 4.4) {
    // P1 DE MANHÃ: sala toda fora do lugar; Zeca entra com café, vê e derrama. Câmera dolly lateral + punch em 3.3s.
    const bt = t - 2.0; ctx.luz = 'dia'; bagunca();
    planta.position.set(-6.4, .55, -5.8);
    const anda = clamp(bt / 1.1, 0, 1), zx = lerp(-4.9, -3.4, ease(anda));
    poe(zeca, zx, 1.6, 1, { pose: 'mug', expr: bt < 1.25 ? 'neutral' : 'shock', look: 1, roupa: 'dia' }, t);
    if (bt < 1.3) { cam(lerp(2.2, 1.4, bt / 1.3), 4.8, 12.4, -2.0, 2.4, -2.6, 50); balanco(t); }
    else { const b = bt - 1.3; cam(-1.4, 4.0, 7.6, lerp(-3.4, -3.6, b), 3.4, 1.6, lerp(38, 32, ease(b / .3))); balanco(t);
      const [px, py] = proj(new THREE.Vector3(zx + .8, 6.2, 1.6)); ctx.overlays.push(() => estouro('!', px, py, b - .05, '#ff5a3c')); }
  } else if (t < 6.4) {
    // P2 PLANO 3/4: Zeca aponta o sofá olhando pra Bia; Bia olha pro Zeca e começa a rir (ceticismo).
    const bt = t - 4.4; ctx.luz = 'dia'; bagunca();
    poe(zeca, -2.0, 3.2, 1, { pose: 'point', expr: 'worried', look: 1, mouth: Math.floor(t * 9) % 3 + (bt < 1.3 ? 1 : 0), roupa: 'dia' }, t);
    poe(bia, 2.0, 3.5, -1, { pose: bt < 1.1 ? 'idle' : 'laugh', expr: bt < 1.1 ? 'neutral' : 'laugh', look: 1, roupa: 'dia' }, t);
    cam(lerp(.4, 0, bt / 2), 4.2, lerp(15.0, 14.3, bt / 2), .1, 2.9, 0, 45); balanco(t);
  } else if (t < 8.4) {
    // P3 RISO CÉTICO: close na Bia gargalhando, balão KKKK (branco/preto, alto contraste). Punch-in no pico.
    const bt = t - 6.4; ctx.luz = 'dia'; bagunca();
    poe(bia, 2.0, 3.5, -1, { pose: 'laugh', expr: 'laugh', look: 1, roupa: 'dia' }, t);
    poe(zeca, -2.0, 3.2, 1, { pose: 'idle', expr: 'worried', look: 1, roupa: 'dia' }, t);
    const punch = bt > .9 ? ease((bt - .9) / .25) : 0;
    cam(4.0, 3.9, 10.4, 1.7, 3.5, 3.5, lerp(40, 33, punch)); balanco(t, 1.2);
    camera.position.y += Math.sin(t * 22) * .03 * punch;
    const [px, py] = proj(new THREE.Vector3(.6, 6.3, 3.5)); ctx.overlays.push(() => balao(bt > .9 ? 'KKKKKK' : 'KKK', px, py, [W * .1, W * .16], bt - .1));
  } else if (t < 10.2) {
    // P4 NOITE: Zeca de pijama arma a câmera do celular (celular NAS mãos; tripé vazio na mesinha).
    const bt = t - 8.4; ctx.luz = 'noite'; noiteSala(); cupula.material.emissiveIntensity = 1.4; celular.visible = false;
    poe(zeca, 3.4, 2.0, -1, { pose: 'phone', expr: 'worried', look: 1, roupa: 'pijama' }, t);
    cam(lerp(-.6, .2, bt / 1.8), 4.2, lerp(9.6, 8.8, bt / 1.8), 2.6, 3.2, 0, 44); balanco(t);
  } else if (t < 12.2) {
    // P5 INSERT celular no tripé gravando -> mergulha na tela -> imagem da câmera (visão noturna). Sofá treme.
    const bt = t - 10.2; noiteSala();
    const dirAway = new THREE.Vector3(5.4 - SOFA_CASA.x, 0, 1.4 - SOFA_CASA.z).normalize();
    celular.rotation.y = Math.atan2(dirAway.x, dirAway.z) - lateral.rotation.y;
    const fonePos = new THREE.Vector3(5.4, 1.72 + 1.35, 1.4);
    if (bt < .75) {
      ctx.luz = 'noite'; cupula.material.emissiveIntensity = 0; desenhaTela(t, false);
      const k = ease(bt / .75), side = new THREE.Vector3(-dirAway.z, 0, dirAway.x);
      const dive = sm(.5, .75, bt);
      const from = fonePos.clone().addScaledVector(dirAway, lerp(3.4, 2.1, k) - dive * 1.5).addScaledVector(side, lerp(1.3, .55, k) * (1 - dive)); from.y += lerp(.7, .35, k) * (1 - dive);
      const alvo = fonePos.clone().addScaledVector(dirAway, -2.5); alvo.y -= .5 * (1 - dive);
      cam(from.x, from.y, from.z, lerp(alvo.x, fonePos.x, dive), lerp(alvo.y, fonePos.y, dive), lerp(alvo.z, fonePos.z, dive), lerp(42, 30, dive));
    } else { // ponto de vista da câmera do celular
      ctx.luz = 'nv'; celular.visible = false; const b = bt - .75;
      const shake = sm(.25, .5, b) * (1 - sm(1.0, 1.2, b));
      sofa.position.x += Math.sin(t * 38) * .06 * shake; sofa.rotation.z = Math.sin(t * 31) * .02 * shake;
      sofa.position.x -= sm(.7, 1.2, b) * .5; sofa.position.y = sm(1.0, 1.25, b) * .18;
      cam(fonePos.x, fonePos.y, fonePos.z, SOFA_CASA.x - .3, 1.3, SOFA_CASA.z, lerp(72, 64, b / 1.25));
      camera.position.x += Math.sin(t * 2.1) * .015;
    }
  } else {
    // P6 REVELAÇÃO VISUAL (antes da explicação): o sofá sobe e embaixo tem ALGUÉM segurando com as duas mãos.
    const bt = t - 12.2; ctx.luz = 'nv'; noiteSala();
    sofa.position.set(SOFA_CASA.x - .5, 1.3 * ease(sm(0, .5, bt)), SOFA_CASA.z); // fundo do sofá = .30 + sofa.y
    const fundo = .30 + sofa.position.y;
    sofa.rotation.z = Math.sin(t * 6) * .01;
    criatura.visible = true; criatura.position.set(SOFA_CASA.x - .5, 0, SOFA_CASA.z + .25);
    criatura.scale.set(1, fundo / CRI_H, 1); // patas tocam exatamente o fundo do sofá
    desenhaCriatura(t, sm(.55, .8, bt) * (Math.floor(bt * 10) === 18 ? .1 : 1));
    const punch = bt > 1.2 ? ease((bt - 1.2) / .3) : 0;
    cam(lerp(-.2, -.5, bt / 2.8), lerp(1.1, .95, punch), lerp(5.8, 4.6, punch), SOFA_CASA.x - .5, lerp(1.1, .9, punch), SOFA_CASA.z, lerp(46, 38, punch));
    camera.position.x += Math.sin(t * 2.3) * .02;
    const [px, py] = proj(new THREE.Vector3(SOFA_CASA.x - 2.0, fundo + 1.2, SOFA_CASA.z + 1.0));
    if (bt > .85) ctx.overlays.push(() => estouro('!?', px, py, bt - .85, '#FFC400'));
  }
  sofaSombra.position.set(sofa.position.x, .03, sofa.position.z); sofaSombra.rotation.z = sofa.rotation.y;
  sofaSombra.material.opacity = .28 * clamp(1 - sofa.position.y * .5, .25, 1);
  camera.updateProjectionMatrix();
  // personagens viram ~parcialmente pra câmera (nunca de perfil chapado)
  for (const p of PERS) if (p.mesh.visible) p.mesh.rotation.y = Math.atan2(camera.position.x - p.mesh.position.x, camera.position.z - p.mesh.position.z) * .6;
  camera.lookAt(camAlvo);
  setLuz(ctx.luz);
  renderer.render(scene, camera); hudDraw(t, ctx);
}
window.__captureJpeg = (q = .93) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.drawImage(renderer.domElement, 0, 0); g.drawImage(hud, 0, 0); return c.toDataURL('image/jpeg', q);
};
window.__capturePng = () => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.drawImage(renderer.domElement, 0, 0); g.drawImage(hud, 0, 0); return c.toDataURL('image/png');
};

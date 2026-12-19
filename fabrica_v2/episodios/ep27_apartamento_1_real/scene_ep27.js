// EP27 COMPLETO — "Apartamento 1 Real" (52,35 s, 3141 quadros a 60 fps, 1080x1920), dirigido por audio/master_ep27_apartamento.wav + audio_manifest.json.
// Motor: cópia do motor do EP26 (personagens 2D em canvas com contorno grosso sobre 3D claro Three.js, sala única roomGroup,
// worldState = função pura do tempo, regra dos 180°: toda câmera em +z olhando −z). O bloco "EP27 COMPLETO" no fim substitui o roteiro do EP26.
// Tempos: voz/legenda ← audio/voice_manifest.json (via timestamps.json); efeitos ← sfx_map.json (mesmo arquivo que o mixer usa).
import * as THREE from 'three';
export const FPS = 60, TOTAL = 3315, DUR = TOTAL / FPS; // 55.25s (audio/master_ep27_editado.wav 55.242s → Δ 0.008s)
export const SAFE = { l: .06, r: .86, t: .09, b: .80 };
// Tempos-chave (s) — vêm do manifesto/timestamps (palavra real no master)
export const K = {
  curseIni: 21.428, curseFim: 26.029, revealIni: 26.029, revealFim: 29.029, voteIni: 40.682, voteFim: 46.836,
  riuIni: 3.34, riuFim: 4.234, push: [4.828, 5.459], estalou: 9.049, garra: { ini: 10.566, contato: 10.904, aperto: 11.018, solta: 11.854, fora: 12.242 },
  slam: 14.455, apagou: 15.354, macaneta: 15.804, travou: 16.333, levanta: [18.507, 19.333], empurra: 19.991, solta: [20.5, 20.647], abre: [20.594, 20.946],
  sobe: [26.204, 26.869], fb: [31.838, 40.682], fbLift: [36.954, 37.426], fbShove: 37.514, policia: 42.692, camera: 44.272, comenta: 45.063,
};
export const PLANOS = [
  ['A', 0, 1.831, 'S01', 'Gancho: sofá já deslizando no quadro 0 (easeOutCubic), câmera travada, refs fixas'],
  ['B1', 1.831, 2.517, 'S02', 'Manhã: sofá fora do tapete; amigo cético olha o sofá, Zeca aponta'],
  ['B2', 2.517, 3.34, 'S02', 'Close do cético olhando o sofá (sem rir)'],
  ['C', 3.34, 4.234, 'S03', '"O amigo riu": riso curto apontando pro Zeca'],
  ['D', 4.234, 4.828, 'S03', '"culpou o piso torto": aponta o piso'],
  ['E', 4.828, 5.556, 'S03', 'Empurra o sofá de volta (mãos no braço do sofá)'],
  ['F', 5.556, 7.351, 'S03', 'MATCH CUT noite 23:58: vigília no saco de dormir'],
  ['G', 7.351, 8.3, 'S03', 'MATCH CUT 03:00 (mesmo eixo, só luar): dormindo'],
  ['H1', 8.3, 9.645, 'S04', '"Às três, estalou": micro-tranco seco'],
  ['H2', 9.645, 10.311, 'S04', 'Amigo acorda olhando o sofá'],
  ['I', 10.311, 12.39, 'S05', 'Garras agarram a base → tranco → retraem'],
  ['J', 12.39, 12.926, 'S05', 'Levanta do saco olhando o sofá'],
  ['K', 12.926, 14.34, 'S06', '"Ele recuou pra porta"'],
  ['L', 14.34, 15.354, 'S06', '"Tarde demais": porta bate'],
  ['M', 15.354, 16.763, 'S06', 'Blecaute + maçaneta travada'],
  ['N', 16.763, 17.185, 'S07', 'Vira pro sofá'],
  ['O', 17.185, 18.325, 'S07', '"O riso morreu": close chocado'],
  ['P', 18.325, 19.865, 'S07', '"O chão levantou": alçapão sobe e inclina o sofá'],
  ['Q', 19.865, 21.428, 'S07', '"O sofá abriu um buraco"'],
  ['S1', 21.428, 26.029, 'S08', 'CTA1 MALDIÇÃO: push-in contínuo, luz vinho, garras na borda, amigo aponta pra lente, selo com ícones por palavra'],
  ['T1', 26.029, 27.637, 'REV', 'Silêncio: invasor sobe do buraco e agarra a borda'],
  ['T2', 27.637, 28.354, 'REV', 'Reação do amigo'],
  ['T3', 28.354, 29.029, 'REV', 'Invasor encara o amigo'],
  ['U1', 29.029, 30.126, 'S09', '"Não era fantasma": close do invasor'],
  ['U2', 30.126, 31.838, 'S09', '"Tinha alguém lá embaixo": dois planos'],
  ['V1', 31.838, 33.509, 'S10', 'Corte transversal: o vão sob a sala'],
  ['V2', 33.509, 35.149, 'S10', 'Invasor morava ali há meses'],
  ['V3a', 35.149, 36.823, 'S10', '03:00 sobe a escada'],
  ['V3b', 36.823, 38.405, 'S10', 'Empurra o alçapão: sofá desliza'],
  ['V4', 38.405, 40.682, 'S10', 'Manhã: sofá torto onde parou'],
  ['W1', 40.682, 42.692, 'S11', 'CTA2: "1 OU 2?" — os dois olham pra câmera, amigo abre os braços'],
  ['W2', 42.692, 44.272, 'S11', 'CTA2: amigo aponta o card 1 POLÍCIA na hora da fala'],
  ['W3', 44.272, 45.592, 'S11', 'CTA2: invasor aponta o card 2 CÂMERA na hora da fala'],
  ['W4', 45.592, DUR, 'S11', 'Fechamento: COMENTA 1 OU 2 (assinatura), amigo aponta pra lente, corte seco'],
];
const MATCH = new Set([5.556, 7.351]); // cortes de match (sem flash)
export const SALTOS_DECLARADOS = [K.fb[0], K.fb[1]]; // únicos cortes em que o mundo muda de tempo (entra/sai do flashback)
let TS = { palavras: [], segmentos: [] }, GRUPOS = [];
export function definirTimestamps(ts) { if (ts) { TS = ts; GRUPOS = agrupa(ts.palavras || [], ts.segmentos || []); } }
const normP = s => s.toLowerCase().replace(/[^a-zà-ÿ0-9]/g, '');
function palavra(seg, txt) { const q = TS.palavras.find(p => p.seg === seg && normP(p.palavra) === txt); if (!q) throw new Error(`palavra ${seg}/${txt} ausente no timestamps.json`); return q; }
function amarraPalavras() { // CTA1/CTA2 dirigidos pelas palavras reais do master
  K.voce = palavra('S08', 'você').inicio_s; K.esseAno = palavra('S08', 'esse').inicio_s; K.seNao = palavra('S08', 'se').inicio_s;
  K.icones = ['comenta', 'segue', 'compartilha', 'curte'].map(w => palavra('S08', w).inicio_s); K.curteFim = palavra('S08', 'curte').fim_s;
  K.policia = palavra('S11', 'polícia').inicio_s; K.camera = palavra('S11', 'câmera').inicio_s; K.provar = palavra('S11', 'provar').inicio_s; K.comenta = palavra('S11', 'comenta').inicio_s;
  K.garraB = { ini: K.curseIni, contato: K.curseIni + .22, aperto: K.curseIni + .34, reaperta: K.seNao, solta: K.curteFim - .15, fora: K.curseFim - .02 };
  const pl = n => PLANOS.find(p => p[0] === n);
  pl('W1')[2] = pl('W2')[1] = K.policia; pl('W2')[2] = pl('W3')[1] = K.camera; pl('W3')[2] = pl('W4')[1] = K.comenta;
  CORTES = PLANOS.slice(1).map(p => p[1]).filter(c => !MATCH.has(c));
}
function agrupa(pal, segs = []) { // grupos de até 3 palavras / 17 letras, quebrando na pontuação; nunca cruza segmento
  const g = []; let cur = null;
  for (const p of pal) {
    if (!cur || cur.seg !== p.seg || cur.w.length >= 3 || (cur.txt + ' ' + p.palavra).length > 17 || /[.,:?!]$/.test(cur.w[cur.w.length - 1].palavra)) { cur = { seg: p.seg, w: [], txt: '' }; g.push(cur); }
    cur.w.push(p); cur.txt = cur.w.map(q => q.palavra).join(' ');
  }
  g.forEach(q => { q.ini = q.w[0].inicio_s; }); g.forEach((q, i) => { const nx = g[i + 1]; q.fim = Math.min(q.w[q.w.length - 1].fim_s + .25, nx ? nx.ini : 1e9); });
  const jan = Object.fromEntries(segs.map(q => [q.id, q])); // legenda segue a FALA real; só não passa do fim do segmento (silêncio da revelação fica limpo)
  g.forEach(q => { const j = jan[q.seg]; if (j) q.fim = Math.min(q.fim, j.fala_fim != null && j.fala_fim > j.end ? j.fala_fim + .1 : j.end); });
  return g;
}

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);
const hud = document.createElement('canvas'); hud.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
document.body.appendChild(hud); const hx = hud.getContext('2d');
let W = 540, H = 960;
const scene = new THREE.Scene();
export const roomGroup = new THREE.Group(); scene.add(roomGroup); // UMA sala só, escala positiva (nunca espelhada)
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
const easeIO = k => { k = clamp(k, 0, 1); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }; // push-in (easeInOutCubic)
const back = k => { k = clamp(k, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }; // pop (easeOutBack)
const frac = v => v - Math.floor(v);
const hash = n => frac(Math.sin(n * 91.7 + 13.1) * 43758.5453);
const INK = '#0b0f19';
const inkMat = new THREE.MeshBasicMaterial({ color: 0x0b0f19, side: THREE.BackSide });
const M = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
function ctex(w, h, fn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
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

// ---------------- LUZ PADRÃO: Key + Hemisphere + Rim (+ abajur, corredor, lampião do vão) ----------------
const hemi = new THREE.HemisphereLight(0xfff4e6, 0xe8b98a, 1.15); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe6c0, 2.6); key.position.set(9, 16, 12); key.castShadow = true;
key.shadow.mapSize.set(1536, 1536); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
key.shadow.bias = -0.0005; key.shadow.radius = 4; scene.add(key);
const rim = new THREE.DirectionalLight(0xbfe2ff, 1.0); rim.position.set(-8, 10, -14); scene.add(rim);
const lampLight = new THREE.PointLight(0xffb45e, 0, 12, 1.6); lampLight.position.set(-4.9, 4.6, -5.7); scene.add(lampLight);
const luzCorredor = new THREE.PointLight(0xffc27a, 0, 12, 1.4); luzCorredor.position.set(-10.2, 4.6, -1.3); scene.add(luzCorredor);
const luzVao = new THREE.PointLight(0xffa040, 0, 9, 1.5); luzVao.position.set(-1.2, -3.2, -5.9); scene.add(luzVao); // lampião do vão
const luzBuraco = new THREE.PointLight(0xffa040, 0, 7, 1.6); luzBuraco.position.set(.8, .6, -5.1); scene.add(luzBuraco);
const VINHO = { bg: new THREE.Color(0x2c0812), hemi: new THREE.Color(0xff7a88), chao: new THREE.Color(0x46101e), key: new THREE.Color(0xffa0aa), rim: new THREE.Color(0xff3d58) }; // maldição: vermelho-vinho
function setLuz(modo) {
  key.position.set(9, 16, 12); scene.fog = null;
  if (modo === 'dia') {
    scene.background = new THREE.Color(0xf6e7cf);
    hemi.color.set(0xfff4e6); hemi.groundColor.set(0xe8b98a); hemi.intensity = 1.15;
    key.color.set(0xffe6c0); key.intensity = 2.6; rim.color.set(0xbfe2ff); rim.intensity = 1.0; rim.position.set(-8, 10, -14);
    renderer.toneMappingExposure = 1.12; windowGlass.material.map = texCeuDia; tvTela.material.color.set(0x1a2230);
  } else if (modo === 'noite') { // noite "clara" (abajur aceso): azul legível
    scene.background = new THREE.Color(0x2b3566);
    hemi.color.set(0xb4c2ff); hemi.groundColor.set(0x51468a); hemi.intensity = 1.35;
    key.color.set(0xc8d6ff); key.intensity = 1.6; rim.color.set(0x9cc0ff); rim.intensity = 1.7; rim.position.set(4, 9, -14);
    renderer.toneMappingExposure = 1.2; windowGlass.material.map = texCeuNoite; tvTela.material.color.set(0x0e1426);
  } else if (modo === 'lua') { // 03:00: só luar (key fria vinda da janela + rim); azul legível
    scene.background = new THREE.Color(0x1f2a55);
    hemi.color.set(0x8fa4e8); hemi.groundColor.set(0x2a2850); hemi.intensity = .95;
    key.color.set(0xaac4ff); key.intensity = 1.9; key.position.set(12, 15, 4); rim.color.set(0xcfe0ff); rim.intensity = 1.6; rim.position.set(4, 9, -14);
    renderer.toneMappingExposure = 1.15; windowGlass.material.map = texCeuNoite; tvTela.material.color.set(0x0e1426);
  } else { // 'apagao': blecaute — fundo quase preto, mas contorno/rosto legíveis (emissivo dos 2D) e brilho quente do vão
    scene.background = new THREE.Color(0x121a38);
    hemi.color.set(0x7d8fd6); hemi.groundColor.set(0x262246); hemi.intensity = .95;
    key.color.set(0x9db0ee); key.intensity = 1.0; key.position.set(12, 15, 4); rim.color.set(0xb4c8ff); rim.intensity = 1.3; rim.position.set(4, 9, -14);
    renderer.toneMappingExposure = 1.2; windowGlass.material.map = texCeuApagao; tvTela.material.color.set(0x05070d);
  }
  windowGlass.material.needsUpdate = true;
}

// ---------------- SALA (3D claro) ----------------
const pisoDesenho = g => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = ['#d9a66a', '#cf9a5c', '#e0b077', '#c98f55'][i % 4]; g.fillRect(0, i * 64, 512, 64);
    g.strokeStyle = 'rgba(90,50,20,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke();
    g.fillStyle = 'rgba(90,50,20,.55)'; g.fillRect((i * 211) % 512, i * 64, 4, 64);
    g.strokeStyle = 'rgba(120,70,30,.22)'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.beginPath(); const y = i * 64 + 12 + k * 13; g.moveTo(0, y); g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2); g.stroke(); }
  }
};
const texPiso = ctex(512, 512, pisoDesenho, 8 / 48, 10 / 48); // UV do ShapeGeometry = unidades do mundo
const texAlcapao = ctex(512, 512, pisoDesenho, 1.8 * 8 / 48, 1.2 * 10 / 48);
const texParede = ctex(512, 512, g => {
  g.fillStyle = '#f4e2c2'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(232,150,110,.16)'; g.fillRect(x, 0, 26, 512); }
  g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 97) % 512, (i * 151) % 512, 5, 0, 7); g.fill(); }
}, 9.6, 3.64);
function ceuTex(modo) {
  return ctex(512, 512, g => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    if (modo === 'noite') { gr.addColorStop(0, '#1b2350'); gr.addColorStop(1, '#4b5a9e'); } else if (modo === 'apagao') { gr.addColorStop(0, '#06081a'); gr.addColorStop(1, '#151b3a'); } else { gr.addColorStop(0, '#3fa2ee'); gr.addColorStop(1, '#bfe6ff'); }
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    if (modo !== 'dia') {
      g.fillStyle = modo === 'apagao' ? '#3a3f5e' : '#fff6cf'; g.beginPath(); g.arc(360, 140, 58, 0, 7); g.fill(); // lua coberta no blecaute
      g.fillStyle = modo === 'apagao' ? '#06081a' : '#1b2350'; g.beginPath(); g.arc(388, 122, 50, 0, 7); g.fill();
      g.fillStyle = modo === 'apagao' ? 'rgba(255,255,255,.35)' : '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i * 131) % 512, (i * 71) % 300, 3, 3);
    } else {
      g.fillStyle = 'rgba(255,255,255,.95)';
      for (const [cx, cy, s] of [[140, 160, 1], [380, 260, .8]]) for (const [dx, dy, r] of [[-50, 8, 38], [0, -14, 52], [52, 8, 40]]) { g.beginPath(); g.ellipse(cx + dx * s, cy + dy * s, r * s, r * .6 * s, 0, 0, 7); g.fill(); }
      g.fillStyle = '#7fcf6a'; g.fillRect(0, 430, 512, 82); g.fillStyle = '#5bb352';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(40 + i * 90, 430, 50, Math.PI, 0); g.fill(); }
    }
  });
}
const texCeuDia = ceuTex('dia'), texCeuNoite = ceuTex('noite'), texCeuApagao = ceuTex('apagao');
const sala = new THREE.Group(); roomGroup.add(sala);
// ALÇAPÃO (atrás, sob a posição de CASA do sofá) — o piso tem um furo de verdade, tampado pela tampa do alçapão
export const HATCH = { x: .8, z: -5.1, w: 1.8, d: 1.2 }; const HZ0 = HATCH.z - HATCH.d / 2, HZ1 = HATCH.z + HATCH.d / 2; // z −5.7..−4.5
const pisoShape = new THREE.Shape(); pisoShape.moveTo(-24, -30); pisoShape.lineTo(24, -30); pisoShape.lineTo(24, 18); pisoShape.lineTo(-24, 18); pisoShape.closePath();
const furo = new THREE.Path(); furo.moveTo(HATCH.x - HATCH.w / 2, -HZ1); furo.lineTo(HATCH.x - HATCH.w / 2, -HZ0); furo.lineTo(HATCH.x + HATCH.w / 2, -HZ0); furo.lineTo(HATCH.x + HATCH.w / 2, -HZ1); furo.closePath();
pisoShape.holes.push(furo);
const piso = new THREE.Mesh(new THREE.ShapeGeometry(pisoShape), new THREE.MeshStandardMaterial({ map: texPiso, roughness: .75 }));
piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; sala.add(piso); // shape (x,y) → mundo (x, 0, −y)
const matParede = new THREE.MeshStandardMaterial({ map: texParede, roughness: .95 });
const paredeFundo = new THREE.Mesh(new THREE.PlaneGeometry(48, 20), matParede); paredeFundo.position.set(0, 10, -7.2); paredeFundo.receiveShadow = true; sala.add(paredeFundo);
const paredeEsq = new THREE.Mesh(new THREE.PlaneGeometry(48, 20), matParede); paredeEsq.rotation.y = Math.PI / 2; paredeEsq.position.set(-11.5, 10, 6); paredeEsq.receiveShadow = true; sala.add(paredeEsq);
box(sala, 48, .5, .2, M(0xffffff), 0, .25, -7.1, 0); box(sala, .2, .5, 48, M(0xffffff), -11.4, .25, 6, 0); // rodapés (ref fixa)
// porta na parede esquerda: dobradiça em z=−3.15, abre pra dentro da sala (+x), atrás do personagem; maçaneta perto da borda livre
box(sala, .25, 6.6, .35, M(0xffffff), -11.3, 3.3, -3.32); box(sala, .25, 6.6, .35, M(0xffffff), -11.3, 3.3, 0.72);
box(sala, .25, .35, 4.39, M(0xffffff), -11.3, 6.6, -1.3);
const portaPivo = new THREE.Group(); portaPivo.position.set(-11.36, 0, -3.15); sala.add(portaPivo);
box(portaPivo, .1, 6.4, 3.7, M(0xb9784a), 0, 3.2, 1.85, .03);
for (const [y, h] of [[4.6, 2.0], [1.7, 2.2]]) box(portaPivo, .04, h, 2.8, M(0xa3683d), .07, y, 1.85, .02);
export const MACANETA = { y: 2.65, zLocal: 3.35 };
const macaneta = new THREE.Group(); macaneta.position.set(.12, MACANETA.y, MACANETA.zLocal); portaPivo.add(macaneta);
cyl(macaneta, .05, .05, .2, M(0xd9b44a, .35), 0, 0, 0, .015).rotation.z = Math.PI / 2;
const bola = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), M(0xe8c35a, .3)); bola.position.x = .13; bola.castShadow = true; outline(bola, .02); macaneta.add(bola);
const corredor = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 6.4), new THREE.MeshBasicMaterial({ map: ctex(256, 440, g => {
  const gr = g.createLinearGradient(0, 0, 0, 440); gr.addColorStop(0, '#ffe3a6'); gr.addColorStop(1, '#e9a35a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 440);
  g.fillStyle = 'rgba(160,90,40,.35)'; g.fillRect(0, 330, 256, 110); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(150, 60, 70, 150);
}), toneMapped: false }));
corredor.rotation.y = Math.PI / 2; corredor.position.set(-11.47, 3.2, -1.3); sala.add(corredor);
const corredorEscuro = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 6.4), new THREE.MeshBasicMaterial({ color: 0x05060c }));
corredorEscuro.rotation.y = Math.PI / 2; corredorEscuro.position.set(-11.48, 3.2, -1.3); sala.add(corredorEscuro);
// janela no fundo
const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), new THREE.MeshBasicMaterial({ map: texCeuDia, toneMapped: false })); windowGlass.position.set(4.2, 5.0, -7.15); sala.add(windowGlass);
for (const [w, h, x, y] of [[4.6, .3, 4.2, 6.95], [4.6, .3, 4.2, 3.05], [.3, 4.2, 2.05, 5.0], [.3, 4.2, 6.35, 5.0], [.18, 3.6, 4.2, 5.0], [4.2, .14, 4.2, 5.0]])
  box(sala, w, h, .25, M(0xffffff), x, y, -7.05, .03);
box(sala, 1.3, 4.8, .2, M(0xe5484d, .95), 1.25, 4.9, -6.95); box(sala, 1.3, 4.8, .2, M(0xe5484d, .95), 7.15, 4.9, -6.95);
const quadro = new THREE.Group(); quadro.position.set(-4.6, 5.2, -7.05); sala.add(quadro);
box(quadro, 2.4, 1.7, .12, M(0x8a5a2b), 0, 0, 0, .035);
const texQuadro = ctex(256, 180, g => { g.fillStyle = '#9fd8f7'; g.fillRect(0, 0, 256, 180); g.fillStyle = '#4caf50'; g.beginPath(); g.moveTo(0, 180); g.lineTo(80, 70); g.lineTo(150, 180); g.fill(); g.fillStyle = '#2e8b40'; g.beginPath(); g.moveTo(90, 180); g.lineTo(180, 50); g.lineTo(256, 180); g.fill(); g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(205, 40, 22, 0, 7); g.fill(); });
const quadroImg = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.4), new THREE.MeshStandardMaterial({ map: texQuadro })); quadroImg.position.z = .07; quadro.add(quadroImg);
// tapete (ref fixa: anéis concêntricos) — o sofá em CASA tem os pés da frente na borda dele
export const TAPETE = { x: 0, z: -.6, r: 3.8 };
const tapete = new THREE.Mesh(new THREE.CircleGeometry(TAPETE.r, 48), new THREE.MeshStandardMaterial({ map: ctex(256, 256, g => { g.fillStyle = '#f2c14e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#e07a3a'; g.lineWidth = 14; for (let r = 30; r < 130; r += 34) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } }), roughness: 1 }));
tapete.rotation.x = -Math.PI / 2; tapete.position.set(TAPETE.x, .02, TAPETE.z); tapete.receiveShadow = true; sala.add(tapete);
// marcas de arrasto no piso (aparecem depois que o sofá anda e FICAM)
const marcas = new THREE.Group(); sala.add(marcas);
const matMarca = new THREE.MeshBasicMaterial({ color: 0x6b3d1c, transparent: true, opacity: .55, depthWrite: false });
for (const dz of [-.8, .8]) for (const dx of [-2.2, 2.2]) {
  const a = V(.8 + dx, 0, -4.6 + dz * .95), b = V(-5.6 + dx * .97 + dz * .26, 0, -3.8 + dz * .97 - dx * .26);
  const L = a.distanceTo(b), m = new THREE.Mesh(new THREE.PlaneGeometry(L, .07), matMarca);
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-(b.z - a.z), b.x - a.x); m.position.set((a.x + b.x) / 2, .012, (a.z + b.z) / 2); marcas.add(m);
}
// tampa do alçapão: pivô na borda de trás (dobradiça), topo rente ao piso; textura de tábua = some no piso (só a fresta denuncia)
const alcapao = new THREE.Group(); roomGroup.add(alcapao);
const tampa = box(alcapao, HATCH.w - .04, .08, HATCH.d - .04, new THREE.MeshStandardMaterial({ map: texAlcapao, roughness: .75 }), 0, -.035, HATCH.d / 2, .015);
box(alcapao, .5, .05, .1, M(0x3a2a1a), 0, -.1, HATCH.d * .75, 0); // travessa por baixo
// paredes do furo (espessura do piso) — escuras
const matFuro = M(0x2a1a10, 1);
box(roomGroup, HATCH.w, .4, .06, matFuro, HATCH.x, -.2, HZ0 + .03, 0); box(roomGroup, HATCH.w, .4, .06, matFuro, HATCH.x, -.2, HZ1 - .03, 0);
box(roomGroup, .06, .4, HATCH.d, matFuro, HATCH.x - HATCH.w / 2 + .03, -.2, HATCH.z, 0); box(roomGroup, .06, .4, HATCH.d, matFuro, HATCH.x + HATCH.w / 2 - .03, -.2, HATCH.z, 0);

// ---------------- O VÃO (subsolo) + face do corte transversal ----------------
export const VAO = { x0: -6, x1: 6, y0: -5.2, y1: -.4, z0: -7.0, zc: -1.4 }; // zc = plano do corte (S10)
const texTerra = ctex(256, 256, g => {
  g.fillStyle = '#7a4f2e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { g.fillStyle = ['#8d5f38', '#5f3b20', '#9a6b42'][i % 3]; g.beginPath(); g.ellipse((i * 73) % 256, (i * 131) % 256, 6 + (i % 5) * 3, 4 + (i % 4) * 2, i, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(40,20,8,.35)'; g.lineWidth = 3; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + 256, 256); g.stroke(); }
}, 3, 3);
const texParedeVao = ctex(512, 256, g => { // tábuas velhas + MARCAS DE CONTAGEM (meses) riscadas
  g.fillStyle = '#6e4a2c'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#7c5533' : '#684428'; g.fillRect(i * 64, 0, 62, 256); }
  g.strokeStyle = '#f3e6c8'; g.lineWidth = 5; g.lineCap = 'round';
  for (let grupo = 0; grupo < 9; grupo++) {
    const gx = 250 + (grupo % 5) * 50, gy = 60 + Math.floor(grupo / 5) * 70;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(gx + k * 9, gy); g.lineTo(gx + k * 9 + 2, gy + 40); g.stroke(); }
    g.beginPath(); g.moveTo(gx - 6, gy + 30); g.lineTo(gx + 36, gy + 8); g.stroke();
  }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 230, 512, 26);
});
const vao = new THREE.Group(); roomGroup.add(vao);
const vW = VAO.x1 - VAO.x0, vH = VAO.y1 - VAO.y0, vD = VAO.zc - VAO.z0, vCx = (VAO.x0 + VAO.x1) / 2, vCy = (VAO.y0 + VAO.y1) / 2, vCz = (VAO.z0 + VAO.zc) / 2;
const matTerra = new THREE.MeshStandardMaterial({ map: texTerra, roughness: 1 });
const fundoVao = new THREE.Mesh(new THREE.PlaneGeometry(vW, vH), new THREE.MeshStandardMaterial({ map: texParedeVao, roughness: 1 })); fundoVao.position.set(vCx, vCy, VAO.z0); fundoVao.receiveShadow = true; vao.add(fundoVao);
const chaoVao = new THREE.Mesh(new THREE.PlaneGeometry(vW, vD), matTerra); chaoVao.rotation.x = -Math.PI / 2; chaoVao.position.set(vCx, VAO.y0, vCz); chaoVao.receiveShadow = true; vao.add(chaoVao);
for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(vD, vH), matTerra); p.rotation.y = -s * Math.PI / 2; p.position.set(s < 0 ? VAO.x0 : VAO.x1, vCy, vCz); vao.add(p); }
const tetoVao = new THREE.Mesh(new THREE.PlaneGeometry(vW, vD), M(0x3a2616, 1)); tetoVao.rotation.x = Math.PI / 2; tetoVao.position.set(vCx, VAO.y1, vCz); vao.add(tetoVao);
// moradia: colchão, cobertor, caixote + lampião, latas, escada sob o alçapão
box(vao, 3.2, .45, 1.7, M(0xd8d2b8, .95), -3.4, VAO.y0 + .23, -6.0, .03); box(vao, 2.0, .12, 1.72, M(0x5b8fd0, .95), -2.9, VAO.y0 + .5, -6.0, .02);
box(vao, .9, .7, .8, M(0x9b6a3a), -1.1, VAO.y0 + .35, -6.3, .03);
const lampiao = new THREE.Group(); lampiao.position.set(-1.1, VAO.y0 + .7, -6.3); vao.add(lampiao);
cyl(lampiao, .16, .2, .1, M(0x333333), 0, .05, 0, .015);
const chama = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .42, 14), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa53a, emissiveIntensity: 2 })); chama.position.y = .32; outline(chama, .02); lampiao.add(chama);
cyl(lampiao, .18, .18, .06, M(0x333333), 0, .56, 0, .015);
for (const [x, z] of [[1.9, -6.2], [2.3, -6.4], [2.1, -5.8], [-4.9, -5.0]]) cyl(vao, .14, .14, .3, M(0xb8c0c8, .4), x, VAO.y0 + .15, z, .015);
const escada = new THREE.Group(); escada.position.set(HATCH.x, 0, HATCH.z - .25); vao.add(escada);
for (const s of [-1, 1]) box(escada, .1, vH + .1, .1, M(0x8a5a2b), s * .55, vCy, 0, .02);
for (let i = 0; i < 8; i++) box(escada, 1.1, .08, .08, M(0x9b6a3a), 0, VAO.y0 + .5 + i * .6, 0, .015);
// face do corte (só aparece no S10): laje do piso + terra em volta do vão, hachurada
const corte = new THREE.Group(); roomGroup.add(corte);
const matCorteTerra = new THREE.MeshStandardMaterial({ map: texTerra, roughness: 1 }), matLaje = M(0xb78552, .9);
const ZF = VAO.zc - .06;
box(corte, 30, .4, .1, matLaje, 0, -.2, ZF, .02);                                   // laje (espessura do piso)
box(corte, 30, 8, .1, matCorteTerra, 0, VAO.y0 - 4, ZF, .02);                         // terra embaixo do vão
box(corte, 9, vH, .1, matCorteTerra, VAO.x0 - 4.5, vCy, ZF, .02); box(corte, 9, vH, .1, matCorteTerra, VAO.x1 + 4.5, vCy, ZF, .02);
const planoCorte = new THREE.Plane(new THREE.Vector3(0, 0, -1), VAO.zc); // mantém z ≤ zc

// ---------------- SOFÁ ----------------
const sofa = new THREE.Group(); roomGroup.add(sofa);
const mSofa = M(0x2fb3a8, .9), mSofaD = M(0x23897f, .9), mAlmof = M(0xffd166, .95);
box(sofa, 5.0, .9, 2.0, mSofa, 0, .75, 0);           // assento (fundo y=.30, frente z=+1.0)
box(sofa, 5.0, 1.7, .55, mSofaD, 0, 1.9, -.75);      // encosto
for (const s of [-1, 1]) box(sofa, .55, 1.45, 2.0, mSofaD, s * 2.5, 1.0, 0); // braços (face de fora em x=±2.775)
for (const s of [-1, 1]) box(sofa, 2.2, .38, 1.4, mSofa, s * 1.13, 1.38, .15, .035);
box(sofa, .9, .9, .3, mAlmof, -1.6, 2.0, -.35, .03).rotation.z = .2;
for (const sx of [-2.2, 2.2]) for (const sz of [-.8, .8]) cyl(sofa, .09, .07, .3, M(0x5a3a1a), sx, .15, sz, 0);
const sofaSombra = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .3, depthWrite: false }));
sofaSombra.rotation.x = -Math.PI / 2; sofaSombra.position.y = .03; roomGroup.add(sofaSombra);
// GARRAS (pista): sprite 2D colado na frente do assento; base no pé do sofá (acima do tapete), 0.03 à frente do contorno
export const PCW = 512, PCH = 552, PX_U = 512, PATA_W = PCW / PX_U, PATA_H = PCH / PX_U, PATA_X = 1.35, PATA_Z = 1.0 + .075;
const BORDA = PCH - .30 * PX_U;
const pataCv = document.createElement('canvas'); pataCv.width = PCW; pataCv.height = PCH; const pataG = pataCv.getContext('2d');
const pataTex = new THREE.CanvasTexture(pataCv); pataTex.colorSpace = THREE.SRGBColorSpace;
const pata = new THREE.Mesh(new THREE.PlaneGeometry(PATA_W, PATA_H).translate(0, PATA_H / 2, 0),
  new THREE.MeshStandardMaterial({ map: pataTex, emissive: 0x6a6a78, emissiveMap: pataTex, alphaTest: .45, roughness: 1 }));
pata.position.set(PATA_X, 0, PATA_Z); pata.visible = false; sofa.add(pata);
const pataBuraco = [-1, 1].map(() => { const m = new THREE.Mesh(pata.geometry, pata.material); m.visible = false; roomGroup.add(m); return m; }); // CTA1: garras na borda do buraco
const FUR = '#4a4360', FUR_D = '#2b2636', FUR_L = '#6b6285';
function desenhaPata(t, k, puxa, aperto) {
  const g = pataG; g.clearRect(0, 0, PCW, PCH);
  if (aperto > .05 && puxa <= 0) { // marcas no estofado durante a pegada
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
  g.fillStyle = FUR_D; g.strokeStyle = INK; g.lineWidth = 12;
  g.beginPath(); g.moveTo(150, PCH + 60); g.lineTo(138, BORDA + 18); g.quadraticCurveTo(256, BORDA - 26, 374, BORDA + 18); g.lineTo(362, PCH + 60); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 7;
  for (const [px, py, s] of [[140, BORDA + 70, -1], [372, BORDA + 64, 1], [146, BORDA + 120, -1], [366, BORDA + 118, 1]]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * 22, py - 10); g.lineTo(px + 2, py + 14); g.stroke(); }
  for (let i = 0; i < 4; i++) {
    const fx = 172 + i * 56, len = [138, 162, 156, 128][i] + Math.sin(t * 9 + i * 1.7) * 4 * (1 - aperto * .6), curl = Math.sin(t * 7 + i * 1.3) * 4;
    const x0 = fx - 24 + curl * .3, topo = BORDA - len;
    g.fillStyle = FUR; g.strokeStyle = INK; g.lineWidth = 11; rr(g, x0, topo, 48, len + 46, 24); g.fill(); g.stroke();
    g.save(); rr(g, x0, topo, 48, len + 46, 24); g.clip(); g.fillStyle = FUR_L; g.fillRect(x0 + 6, topo, 12, len + 46); g.restore();
    g.strokeStyle = INK; g.lineWidth = 5;
    for (const kk of [.36, .66]) { const yy = BORDA - len * kk; g.beginPath(); g.moveTo(fx - 14, yy); g.quadraticCurveTo(fx, yy + 8, fx + 14, yy); g.stroke(); }
    g.lineWidth = 4;
    for (const kk of [.2, .5, .8]) { const yy = BORDA - len * kk; g.beginPath(); g.moveTo(x0 + 2, yy); g.lineTo(x0 - 9, yy - 8); g.stroke(); g.beginPath(); g.moveTo(x0 + 46, yy + 4); g.lineTo(x0 + 57, yy - 4); g.stroke(); }
    const gx = fx + curl * .3, gy = topo + 6;
    g.fillStyle = '#fffbea'; g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath(); g.moveTo(gx - 14, gy + 4); g.quadraticCurveTo(gx - 12, gy - 30, gx + 6, gy - 40); g.quadraticCurveTo(gx + 2, gy - 18, gx + 14, gy + 4); g.closePath(); g.fill(); g.stroke();
  }
  g.restore(); pataTex.needsUpdate = true;
}
// mesa de centro (lado direito), rack + TV, abajur, planta
const mesa = new THREE.Group(); mesa.position.set(4.8, 0, 1.6); mesa.rotation.y = -.2; roomGroup.add(mesa);
box(mesa, 3.0, .2, 1.6, M(0xb5794a), 0, .95, 0); for (const sx of [-1.3, 1.3]) for (const sz of [-.6, .6]) box(mesa, .16, .9, .16, M(0x8a5a2b), sx, .45, sz, .025);
const rack = new THREE.Group(); rack.position.set(7.6, 0, -6.1); roomGroup.add(rack);
box(rack, 4.2, 1.3, 1.2, M(0xf0f0ea), 0, .65, 0); box(rack, 3.6, 2.1, .18, M(0x1c1f26), 0, 2.45, 0);
const tvTela = box(rack, 3.3, 1.8, .05, new THREE.MeshBasicMaterial({ color: 0x1a2230 }), 0, 2.45, .1, 0);
const abajur = new THREE.Group(); abajur.position.set(-4.9, 0, -6.1); roomGroup.add(abajur);
cyl(abajur, .5, .6, .15, M(0x2a2f3a), 0, .08, 0); cyl(abajur, .06, .06, 3.8, M(0x2a2f3a), 0, 2.0, 0, .02);
const cupula = cyl(abajur, .55, .9, 1.0, new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffc46b, emissiveIntensity: 0 }), 0, 4.2, 0);
const abajurSombra = new THREE.Mesh(new THREE.CircleGeometry(.9, 24), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .3, depthWrite: false }));
abajurSombra.rotation.x = -Math.PI / 2; abajurSombra.position.y = .035; abajur.add(abajurSombra);
const planta = new THREE.Group(); planta.position.set(-9.6, 0, -5.8); roomGroup.add(planta);
cyl(planta, .55, .42, 1.0, M(0xd9643a), 0, .5, 0);
for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.45, 14, 10), M(0x3fae5a, .9)); f.scale.set(1, 1.7, .5); const a = i / 7 * Math.PI * 2; f.position.set(Math.cos(a) * .4, 1.7 + (i % 2) * .4, Math.sin(a) * .4); f.rotation.set(Math.sin(a) * .5, 0, Math.cos(a) * .5); f.castShadow = true; outline(f, .03); planta.add(f); }
// saco de dormir da vigília (aparece na noite 2 e FICA)
export const SACO = { x: -3.4, z: 1.6, topo: .78 };
const saco = new THREE.Group(); saco.position.set(SACO.x, 0, SACO.z); roomGroup.add(saco);
box(saco, 3.6, .7, 1.4, M(0x3c6fd8, .95), 0, .36, 0, .035); box(saco, 3.3, .1, 1.3, M(0x5f8ff0, .95), .15, .74, 0, .02);
box(saco, .9, .42, 1.1, M(0xf4f0e6, .95), -1.35, .92, -.05, .03); // travesseiro
const sacoSombra = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.9), new THREE.MeshBasicMaterial({ color: 0x14202f, transparent: true, opacity: .28, depthWrite: false })); sacoSombra.rotation.x = -Math.PI / 2; sacoSombra.position.y = .025; saco.add(sacoSombra);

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
  sh.rotation.x = -Math.PI / 2; sh.scale.set(1.15, .55, 1); roomGroup.add(sh);
  return { cv, ctx: cv.getContext('2d', { willReadFrequently: true }), tex, mesh, sh, cfg, key: '', h, w, mao: null };
}
function limb(x, a, b, c, d, e, f, lw, cor) { x.strokeStyle = cor; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f); x.stroke(); }
function listras(x, cor) { x.fillStyle = cor; for (let i = -10; i < 30; i++) x.fillRect(0, i * 36, CW, 14); }
function desenhaPersonagem(p, t, st) {
  const ra = st.riso ?? 1, tr = st.trem ?? 1, corte = st.corte ?? 0;
  const k = [Math.round(t * 1000), st.pose, st.expr, st.look, st.roupa, st.anda ? 1 : 0, st.re ? 1 : 0, Math.round(ra * 40), Math.round(tr * 40), Math.round(corte), (st.corteX || []).map(Math.round).join(':'), Math.round((st.inclina || 0) * 100), Math.round((st.olhos ?? 1) * 10), Math.round((st.maoY ?? -1) * 4)].join('|');
  if (p.key === k) return; p.key = k;
  const x = p.ctx, c = p.cfg, pj = st.roupa === 'pijama';
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, CW, CH); x.lineJoin = 'round';
  const cx = 320, feetY = 752, pose = st.pose, walk = !!st.anda, dir = st.re ? -1 : 1;
  const bob = walk ? Math.abs(Math.sin(t * 9.5)) * 14 : Math.sin(t * 3.2) * 4 + Math.sin(t * 1.1) * 2; // respiração: nunca estátua
  const hipY = feetY - 214 - bob, torsoH = 206, torsoW = 200, torsoTop = hipY - torsoH + 18, shY = torsoTop + 52;
  const headY = torsoTop - 96, fx = (st.look || 0) * 14;
  const shirt = pj ? c.pijama : c.shirt, pants = pj ? c.pijama : c.pants;
  let lean = walk ? Math.sin(t * 9.5) * .03 : Math.sin(t * 1.7) * .015;
  if (pose === 'laughPoint') lean = (-.065 + Math.sin(t * 13) * .03) * ra;
  if (pose === 'shock') lean = -.05 + Math.sin(t * 24) * .012 * tr;
  if (pose === 'push') lean = .13 + Math.sin(t * 6) * .01;
  if (pose === 'knob') lean = -.04 + Math.sin(t * 30) * .02 * tr;
  if (st.inclina) lean += st.inclina;
  p.cabeca = { cx, headY, lean, feetY };
  x.save(); x.translate(cx, feetY); x.rotate(lean); x.translate(-cx, -feetY);
  const R = (a, b) => { const dx = a - cx, dy = b - feetY, cs = Math.cos(lean), sn = Math.sin(lean); return [cx + dx * cs - dy * sn, feetY + dx * sn + dy * cs]; };
  if (c.hair === 'longo') { x.fillStyle = c.hairCor; x.strokeStyle = INK; x.lineWidth = 12; rr(x, cx - 140, headY - 70, 280, 230, 90); x.fill(); x.stroke(); }
  for (const s of [-1, 1]) { // pernas (andar de ré inverte a fase)
    const ph = t * 9.5 * dir + (s < 0 ? 0 : Math.PI), sw = walk ? Math.sin(ph) * 34 : 0, lift = walk ? Math.max(0, Math.sin(ph)) * 22 : 0;
    limb(x, cx + s * 40, hipY, cx + s * 50 + sw * .5, hipY + 110 - lift * .4, cx + s * 56 + sw, feetY - 26 - lift, 50, INK);
    limb(x, cx + s * 40, hipY, cx + s * 50 + sw * .5, hipY + 110 - lift * .4, cx + s * 56 + sw, feetY - 26 - lift, 37, pants);
    x.save(); x.translate(cx + s * 64 + sw, feetY - 16 - lift); x.fillStyle = pj ? '#f2f2f2' : '#ffffff'; x.strokeStyle = INK; x.lineWidth = 9;
    rr(x, -44, -20, 98, 36, 16); x.fill(); x.stroke(); if (!pj) { x.fillStyle = c.tenis || '#e5484d'; x.fillRect(-40, 2, 90, 8); } x.restore();
  }
  x.fillStyle = shirt; x.strokeStyle = INK; x.lineWidth = 15; rr(x, cx - torsoW / 2, torsoTop, torsoW, torsoH, 74); x.fill(); x.stroke();
  x.save(); rr(x, cx - torsoW / 2, torsoTop, torsoW, torsoH, 74); x.clip();
  if (pj) listras(x, c.pijamaListra);
  const grd = x.createLinearGradient(cx - torsoW / 2, 0, cx + torsoW / 2, 0);
  grd.addColorStop(0, 'rgba(0,0,0,.2)'); grd.addColorStop(.45, 'rgba(255,255,255,.14)'); grd.addColorStop(1, 'rgba(0,0,0,.24)');
  x.fillStyle = grd; x.fillRect(cx - torsoW / 2, torsoTop, torsoW, torsoH);
  if (pj) { x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx, torsoTop + 60 + i * 44, 8, 0, 7); x.fill(); } }
  else if (c.estampa === 'raio') { x.fillStyle = '#ffd166'; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(cx + 10, torsoTop + 50); x.lineTo(cx - 26, torsoTop + 112); x.lineTo(cx + 2, torsoTop + 112); x.lineTo(cx - 14, torsoTop + 160); x.lineTo(cx + 34, torsoTop + 94); x.lineTo(cx + 6, torsoTop + 94); x.closePath(); x.fill(); x.stroke(); }
  else { x.fillStyle = 'rgba(255,255,255,.85)'; rr(x, cx + 30, torsoTop + 70, 50, 46, 8); x.fill(); }
  x.restore(); x.strokeStyle = INK; x.lineWidth = 15; rr(x, cx - torsoW / 2, torsoTop, torsoW, torsoH, 74); x.stroke();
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
  function dedo(ax, ay, dx, dy) {
    x.strokeStyle = INK; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax + 4, ay - 2); x.lineTo(ax + dx, ay + dy); x.stroke();
    x.strokeStyle = pele; x.lineWidth = 8; x.beginPath(); x.moveTo(ax + 6, ay - 2); x.lineTo(ax + dx - 2, ay + dy); x.stroke();
  }
  const depoisCabeca = []; p.mao = null;
  if (pose === 'shock') {
    for (const s of [-1, 1]) { braco(s, cx + s * 150, shY - 2, cx + s * 174, shY - 122 + tremor * s, true); maoAberta(cx + s * 174, shY - 122 + tremor * s, s); }
  } else if (pose === 'point') {
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .4);
    braco(1, cx + 146, shY + 24, cx + 186, shY + 2 + wave * .3); dedo(cx + 186, shY + 2 + wave * .3, 50, -12);
  } else if (pose === 'pointDown') { // aponta o PISO à frente
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .3);
    braco(1, cx + 140, shY + 90, cx + 190, shY + 182 + wave * .3); dedo(cx + 190, shY + 182 + wave * .3, 34, 40);
  } else if (pose === 'laughPoint') {
    const sh2 = Math.sin(t * 13) * 7 * ra;
    braco(-1, cx - 126, shY + 118, cx - 26, shY + 152);
    braco(1, cx + 144, shY + 24 + sh2, cx + 188, shY + 2 + sh2); dedo(cx + 188, shY + 2 + sh2, 50, -12);
  } else if (pose === 'cross') {
    for (const s of [-1, 1]) { limb(x, cx + s * 90, shY, cx + s * 116, shY + 56, cx + s * 112, shY + 112, 48, INK); limb(x, cx + s * 90, shY, cx + s * 116, shY + 56, cx + s * 112, shY + 112, 35, shirt); }
    limb(x, cx - 112, shY + 112, cx - 10, shY + 132, cx + 84, shY + 96, 38, INK); limb(x, cx - 112, shY + 112, cx - 10, shY + 132, cx + 84, shY + 96, 26, antebraco);
    mao(cx + 92, shY + 92, 19);
    limb(x, cx + 112, shY + 112, cx + 14, shY + 146, cx - 86, shY + 110, 38, INK); limb(x, cx + 112, shY + 112, cx + 14, shY + 146, cx - 86, shY + 110, 26, antebraco);
    mao(cx - 94, shY + 106, 19);
  } else if (pose === 'pointLens') { // QUEBRA A 4ª PAREDE: braço levantado pra frente, dedo apontado pra lente AO LADO do rosto (punho grande = escorço)
    const pu = st.pulso ?? 0, hxL = cx + 150, hyL = shY - 96 + wave * .15, r = 40 * (1 + .22 * pu);
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .3);
    braco(1, cx + 168, shY + 20, hxL + 4, hyL + 14, true);
    depoisCabeca.push(() => { // o punho fica NA FRENTE do rosto/cabelo (eixo z: mão mais perto da câmera)
      x.fillStyle = pele; x.strokeStyle = INK; x.lineWidth = 10; x.beginPath(); x.arc(hxL, hyL, r, 0, 7); x.fill(); x.stroke();
      x.lineWidth = 6; for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(hxL - r * .75, hyL + r * .25 + k * r * .24); x.lineTo(hxL - r * .2, hyL + r * .25 + k * r * .24); x.stroke(); }
      x.fillStyle = pele; x.lineWidth = 9; x.beginPath(); x.arc(hxL + r * .08, hyL - r * .2, r * .44, 0, 7); x.fill(); x.stroke();
      x.fillStyle = '#f7d9c4'; x.beginPath(); x.ellipse(hxL + r * .08, hyL - r * .26, r * .22, r * .15, 0, 0, 7); x.fill();
    });
  } else if (pose === 'pointUp') { // aponta pra CIMA (card logo acima dele)
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .3);
    braco(1, cx + 128, shY - 78, cx + 156, shY - 176 + wave * .3); dedo(cx + 156, shY - 176 + wave * .3, 8, -54);
  } else if (pose === 'pointUpR') { // aponta pro alto e pro lado (card do outro lado da tela)
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .3);
    braco(1, cx + 162, shY - 34, cx + 222, shY - 122 + wave * .3); dedo(cx + 222, shY - 122 + wave * .3, 44, -40);
  } else if (pose === 'abre') { // "se fosse na sua casa…?": braços abertos, palmas pra cima, falando com o público
    for (const s of [-1, 1]) { const yy = shY + 34 + wave * .3 * s; braco(s, cx + s * 160, shY + 74, cx + s * 212, yy, true); maoAberta(cx + s * 212, yy, s); }
  } else if (pose === 'segura') { // segura o contrato do lado da frente (a mão fica SOBRE a borda do papel)
    const hy = shY + 46 + wave * .12;
    braco(-1, cx - 112, shY + 92, cx - 116, shY + 176 + wave * .3);
    braco(1, cx + 150, shY + 60, cx + 214, hy); p.mao = R(cx + 214, hy);
  } else if (pose === 'push') { // empurra com as DUAS mãos na altura do braço do sofá (mão de trás atrás da da frente)
    const alvoY = st.maoY ?? 590;
    braco(-1, cx + 70, shY + 110, cx + 168, alvoY + 8);
    braco(1, cx + 150, shY + 100, cx + 196, alvoY); p.mao = R(cx + 196 + 18, alvoY);
  } else if (pose === 'knob') { // mão da frente NA maçaneta, puxando (tremor = sacode a porta)
    const alvoY = st.maoY ?? shY;
    braco(-1, cx - 116, shY + 92, cx - 124, shY + 178);
    braco(1, cx + 150, shY + 30, cx + 204 + tremor, alvoY); p.mao = R(cx + 204 + tremor + 16, alvoY);
  } else if (pose === 'saco') { // sentado no saco: mãos no colo, acima da borda do saco
    for (const s of [-1, 1]) braco(s, cx + s * 122, shY + 96, cx + s * 64, shY + 118);
  } else {
    const sw = walk ? Math.sin(t * 9.5 * dir) * 34 : wave * .5;
    braco(-1, cx - 116, shY + 92, cx - 120 + sw * .4, shY + 180 + sw);
    braco(1, cx + 116, shY + 92, cx + 120 - sw * .4, shY + 180 - sw);
  }
  const hRX = 124, hRY = 112;
  for (const s of [-1, 1]) { x.fillStyle = pele; x.strokeStyle = INK; x.lineWidth = 11; x.beginPath(); x.ellipse(cx + s * 122 + fx * .3, headY + 12, 24, 30, 0, 0, 7); x.fill(); x.stroke(); }
  x.fillStyle = pele; x.strokeStyle = INK; x.lineWidth = 15; x.beginPath(); x.ellipse(cx, headY, hRX, hRY, 0, 0, 7); x.fill(); x.stroke();
  x.save(); x.beginPath(); x.ellipse(cx, headY, hRX, hRY, 0, 0, 7); x.clip();
  x.fillStyle = 'rgba(200,110,70,.18)'; x.beginPath(); x.ellipse(cx + 40, headY + 30, 120, 100, 0, 0, 7); x.fill(); x.restore();
  x.fillStyle = c.hairCor; x.strokeStyle = INK; x.lineWidth = 12;
  if (c.hair === 'topete') { // amigo: topete pra frente (identidade diferente do Zeca)
    x.beginPath(); x.moveTo(cx - 124, headY - 10); x.quadraticCurveTo(cx - 130, headY - 110, cx - 20, headY - 118); x.quadraticCurveTo(cx + 90, headY - 150, cx + 150, headY - 96);
    x.quadraticCurveTo(cx + 110, headY - 92, cx + 124, headY - 30); x.quadraticCurveTo(cx + 40, headY - 70, cx - 124, headY - 10); x.closePath(); x.fill(); x.stroke();
  } else {
    x.beginPath(); x.moveTo(cx - 122, headY - 18);
    const pts = [[-118, -70], [-86, -84], [-70, -122], [-34, -100], [-10, -138], [20, -104], [50, -132], [70, -96], [108, -100], [118, -60], [124, -22]];
    for (const [px, py] of pts) x.lineTo(cx + px, headY + py);
    x.quadraticCurveTo(cx + 40, headY - 56, cx - 122, headY - 18); x.closePath(); x.fill(); x.stroke();
  }
  const ex = st.expr, ly = headY + 6, lx = st.look || 0, abre = st.olhos ?? 1;
  x.lineCap = 'round';
  if (ex === 'laugh') {
    x.strokeStyle = INK; x.lineWidth = 11;
    for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 44 + fx, ly + 8, 20, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    x.fillStyle = '#7fd3ff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 76 + fx, ly + 18 + (t * 60 % 20), 7, 11, 0, 0, 7); x.fill(); }
  } else if (ex === 'sleepy' || abre < .2) {
    x.strokeStyle = INK; x.lineWidth = 8; for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 44 + fx, ly - 4, 18, .15 * Math.PI, .85 * Math.PI); x.stroke(); }
  } else {
    const big = ex === 'shock' || ex === 'desespero', erx = big ? 27 : 19, ery = (big ? 30 : 24) * Math.max(.25, abre);
    for (const s of [-1, 1]) {
      x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.ellipse(cx + s * 44 + fx, ly, erx, ery, 0, 0, 7); x.fill(); x.stroke();
      x.fillStyle = INK; x.beginPath(); x.arc(cx + s * 44 + fx + lx * (erx - 10), ly + (ex === 'skeptic' ? 6 : 2), Math.min(big ? 7 : ex === 'sorriso' ? 5 : 10, ery * .6), 0, 7); x.fill();
      if (ex === 'skeptic') {
        x.save(); x.beginPath(); x.ellipse(cx + s * 44 + fx, ly, erx + 1, ery + 1, 0, 0, 7); x.clip();
        x.fillStyle = pele; x.fillRect(cx + s * 44 + fx - erx - 2, ly - ery - 2, 2 * erx + 4, ery * .95); x.restore();
        x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.moveTo(cx + s * 44 + fx - erx, ly - ery * .08); x.lineTo(cx + s * 44 + fx + erx, ly - ery * .08); x.stroke();
      }
    }
  }
  x.strokeStyle = INK; x.lineWidth = 10;
  for (const s of [-1, 1]) {
    const bx = cx + s * 44 + fx;
    if (ex === 'skeptic') {
      if (s < 0) { x.beginPath(); x.arc(bx, ly - 34, 22, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
      else { x.beginPath(); x.moveTo(bx - 20, ly - 28); x.lineTo(bx + 20, ly - 32); x.stroke(); }
      continue;
    }
    if (ex === 'sorriso') { x.beginPath(); x.moveTo(bx - s * 20, ly - 24); x.lineTo(bx + s * 20, ly - 46); x.stroke(); continue; } // sobrancelha em V (sorriso torto/sinistro)
    const by = ex === 'shock' || ex === 'desespero' ? ly - 50 : ly - 38, inner = ex === 'worried' || ex === 'desespero' ? -14 : ex === 'shock' ? -6 : ex === 'laugh' ? -4 : 0;
    x.beginPath(); x.moveTo(bx - s * 18, by + inner * -.2); x.lineTo(bx + s * 18, by + inner); x.stroke();
  }
  x.fillStyle = 'rgba(240,110,110,.45)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 78 + fx, ly + 40, 18, 11, 0, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(11,15,25,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(cx + fx * 1.2, ly + 30, 9, -.3, Math.PI * .7); x.stroke();
  const my = ly + 62;
  x.strokeStyle = INK; x.lineWidth = 9; x.fillStyle = '#5a1418';
  if (ex === 'laugh') {
    const op = st.boca != null ? 2 + 40 * st.boca : 22 + (8 + Math.abs(Math.sin(t * 13)) * 16) * ra; // st.boca = envelope do som da risada (master)
    x.beginPath(); x.moveTo(cx - 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my - 16, cx + 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my + op * 2, cx - 52 + fx, my - 10); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx - 40 + fx, my - 10, 80, 12);
    if (op > 10) { x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + op * .9, 22 * Math.min(1, op / 30), 12 * Math.min(1, op / 30), 0, 0, 7); x.fill(); }
  } else if (ex === 'skeptic') {
    x.beginPath(); x.moveTo(cx - 26 + fx, my + 2); x.quadraticCurveTo(cx + 4 + fx, my + 10, cx + 30 + fx, my - 14); x.stroke();
  } else if (ex === 'shock') {
    const r = 24 + Math.sin(t * 24) * 2 * tr;
    x.beginPath(); x.ellipse(cx + fx, my, r * .85, r * 1.1, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + r * .5, r * .5, r * .3, 0, 0, 7); x.fill();
  } else if (ex === 'sorriso') { // sorriso largo, fechado, com dentes (o "de dentro" — sem olho amarelo, só o rosto dele)
    x.fillStyle = '#fffbea'; x.beginPath(); x.moveTo(cx - 62 + fx, my - 16); x.quadraticCurveTo(cx + fx, my + 4, cx + 62 + fx, my - 22); x.quadraticCurveTo(cx + 4 + fx, my + 34, cx - 62 + fx, my - 16); x.fill(); x.stroke();
    x.lineWidth = 4; for (let i = 1; i < 6; i++) { const tx = cx - 62 + fx + i * 21; x.beginPath(); x.moveTo(tx, my - 12 + Math.abs(i - 3) * -2); x.lineTo(tx + 2, my + 14 - Math.abs(i - 3) * 3); x.stroke(); }
    x.beginPath(); x.moveTo(cx - 58 + fx, my - 6); x.quadraticCurveTo(cx + fx, my + 8, cx + 58 + fx, my - 10); x.stroke();
  } else if (ex === 'desespero') { // gritando (o "de fora"): boca enorme aberta + lágrimas
    const r = 30 + Math.sin(t * 26) * 4 * Math.max(.3, tr);
    x.beginPath(); x.ellipse(cx + fx, my + 6, r * 1.05, r * 1.25, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx - r * .7 + fx, my + 6 - r * 1.1, r * 1.4, 10);
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + 6 + r * .6, r * .6, r * .32, 0, 0, 7); x.fill();
    x.fillStyle = '#7fd3ff'; x.strokeStyle = INK; x.lineWidth = 4; for (const s of [-1, 1]) { const ty = ly + 22 + (t * 90 % 40); x.beginPath(); x.ellipse(cx + s * 50 + fx, ty, 8, 13, 0, 0, 7); x.fill(); x.stroke(); }
  } else if (ex === 'worried') {
    x.beginPath(); x.moveTo(cx - 30 + fx, my + 4); x.quadraticCurveTo(cx - 15 + fx, my - 8, cx + fx, my + 2); x.quadraticCurveTo(cx + 15 + fx, my + 10, cx + 30 + fx, my - 2); x.stroke();
  } else if (ex === 'sleepy') {
    x.beginPath(); x.ellipse(cx + fx, my, 9, 7 + Math.sin(t * 2.2) * 3, 0, 0, 7); x.stroke(); // ronco (boca abre e fecha devagar)
  } else { x.beginPath(); x.arc(cx + fx, my - 16, 28, .25 * Math.PI, .75 * Math.PI); x.stroke(); }
  for (const f of depoisCabeca) f();
  x.restore();
  if (corte > 0) { const [a, b] = st.corteX || [0, CW]; x.clearRect(a, corte, b - a, CH - corte); } // sentado no saco: o que fica dentro do saco não é desenhado
  p.tex.needsUpdate = true;
}
const zeca = personagem({ shirt: '#3f7fbf', pants: '#33415e', pele: '#f4c49a', hair: 'curto', hairCor: '#2a2522', pijama: '#7fb2e8', pijamaListra: '#5a8fd0', h: 5.6 });
const amigo = personagem({ shirt: '#4fae6a', pants: '#2b3648', pele: '#d9a273', hair: 'topete', hairCor: '#8a4a1e', estampa: 'raio', tenis: '#ffb020', pijama: '#b58ee0', pijamaListra: '#9a6fd0', h: 5.5 });
// INVASOR (2D, mesmo traço): magro, pelo roxo-acinzentado (= garras), touca vermelha rasgada, olhos amarelos enormes
const invasor = personagem({ h: 4.9 }); invasor.cfg.invasor = true;
function desenhaInvasor(p, t, st) {
  const pis = (Math.floor(t * 10) % 37 === 0) ? .1 : 1; // pisca (vida)
  const k = [Math.round(t * 1000), st.pose, st.look, pis, st.pulso ?? 0].join('|'); if (p.key === k) return; p.key = k;
  const x = p.ctx; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, CW, CH); x.lineJoin = 'round'; x.lineCap = 'round';
  const cx = 320, pose = st.pose, resp = Math.sin(t * 3.4) * 5, lx = st.look || 0;
  const naBorda = pose === 'espia' || pose === 'sobe' || pose === 'apontaCima';
  const rimY = st.rimY ?? 470, headY = pose === 'senta' || pose === 'sono' ? 300 + resp : naBorda ? rimY - 150 + resp : 190 + resp;
  // corpo
  const corpoTop = headY + 90;
  x.fillStyle = FUR; x.strokeStyle = INK; x.lineWidth = 14;
  if (pose === 'senta' || pose === 'sono') {
    rr(x, cx - 110, corpoTop - 10, 220, 250, 90); x.fill(); x.stroke();
    for (const s of [-1, 1]) { x.fillStyle = FUR_D; x.beginPath(); x.ellipse(cx + s * 80, 690, 95, 52, s * .2, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fffbea'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(cx + s * (140 + i * 14), 712); x.lineTo(cx + s * (150 + i * 14), 740); x.lineTo(cx + s * (128 + i * 14), 722); x.closePath(); x.fill(); x.stroke(); } }
  } else {
    rr(x, cx - 105, corpoTop - 10, 210, 330, 90); x.fill(); x.stroke();
    if (!naBorda) for (const s of [-1, 1]) { x.fillStyle = FUR_D; rr(x, cx + s * 60 - 34, corpoTop + 300, 68, 150, 30); x.fill(); x.stroke(); }
  }
  x.fillStyle = '#8b5e3c'; x.strokeStyle = INK; x.lineWidth = 9; // camisa velha remendada
  x.beginPath(); x.moveTo(cx - 100, corpoTop + 40); x.lineTo(cx + 100, corpoTop + 40); x.lineTo(cx + 92, corpoTop + 170); x.lineTo(cx + 40, corpoTop + 150); x.lineTo(cx, corpoTop + 178); x.lineTo(cx - 50, corpoTop + 152); x.lineTo(cx - 92, corpoTop + 172); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#c9a36a'; rr(x, cx + 20, corpoTop + 70, 44, 40, 6); x.fill(); x.stroke();
  // braços/mãos
  function bracoI(ax, ay, bx, by, cxx, cyy) { limb(x, ax, ay, bx, by, cxx, cyy, 50, INK); limb(x, ax, ay, bx, by, cxx, cyy, 36, FUR); }
  function maoI(hxp, hyp, dirY) { // 4 dedos compridos + garras (igual à pista)
    x.fillStyle = FUR; x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.ellipse(hxp, hyp, 34, 26, 0, 0, 7); x.fill(); x.stroke();
    for (let i = 0; i < 4; i++) { const fxp = hxp - 27 + i * 18; limb(x, fxp, hyp, fxp, hyp + dirY * 24, fxp + 2, hyp + dirY * 44, 18, INK); limb(x, fxp, hyp, fxp, hyp + dirY * 24, fxp + 2, hyp + dirY * 44, 9, FUR_L);
      x.fillStyle = '#fffbea'; x.lineWidth = 4; x.beginPath(); x.moveTo(fxp - 5, hyp + dirY * 44); x.lineTo(fxp + 2, hyp + dirY * 62); x.lineTo(fxp + 7, hyp + dirY * 44); x.closePath(); x.fill(); x.stroke(); }
  }
  p.maos = null;
  if (pose === 'espia') { // mãos agarradas na BORDA do buraco (rimY), dedos dobrados por cima
    for (const s of [-1, 1]) { bracoI(cx + s * 90, corpoTop + 40, cx + s * 170, rimY - 60, cx + s * 175, rimY - 14); maoI(cx + s * 175, rimY - 20, 1); }
    p.maos = [[cx - 175, rimY], [cx + 175, rimY]];
  } else if (pose === 'apontaCima') { // CTA2: uma mão AGARRADA na borda, a outra garra apontando pro card de cima
    bracoI(cx + 90, corpoTop + 40, cx + 170, rimY - 60, cx + 175, rimY - 14); maoI(cx + 175, rimY - 20, 1);
    const ay = Math.sin(t * 5) * 8; bracoI(cx - 90, corpoTop + 40, cx - 176, corpoTop - 50, cx - 150, headY - 118 + ay); maoI(cx - 150, headY - 128 + ay, -1);
    p.maos = [[cx + 175, rimY]];
  } else if (pose === 'empurra') { // braços pra cima, palmas na tampa (topo do canvas)
    for (const s of [-1, 1]) { bracoI(cx + s * 90, corpoTop + 40, cx + s * 130, corpoTop - 80, cx + s * 70, 62); maoI(cx + s * 70, 62, -1); }
    p.maos = [[cx - 70, 40], [cx + 70, 40]];
  } else if (pose === 'escada') { // subindo: uma mão alta, outra baixa (degraus)
    const f = Math.sin(t * 6) * 40;
    bracoI(cx - 90, corpoTop + 40, cx - 140, corpoTop - 40, cx - 120, 120 + f); maoI(cx - 120, 120 + f, -1);
    bracoI(cx + 90, corpoTop + 40, cx + 140, corpoTop + 20, cx + 120, 190 - f); maoI(cx + 120, 190 - f, -1);
  } else if (pose === 'senta') { // segura a lata com as duas mãos (lata no canvas = contato garantido)
    const ly2 = corpoTop + 130 + Math.sin(t * 2) * 8;
    x.fillStyle = '#c0c8d0'; x.strokeStyle = INK; x.lineWidth = 8; rr(x, cx - 34, ly2 - 50, 68, 90, 10); x.fill(); x.stroke(); x.fillStyle = '#e5484d'; x.fillRect(cx - 30, ly2 - 24, 60, 30);
    for (const s of [-1, 1]) { bracoI(cx + s * 90, corpoTop + 40, cx + s * 120, corpoTop + 150, cx + s * 40, ly2); maoI(cx + s * 40, ly2 - 4, 1); }
  } else if (pose === 'sono') {
    for (const s of [-1, 1]) bracoI(cx + s * 90, corpoTop + 40, cx + s * 120, corpoTop + 160, cx + s * 60, corpoTop + 200);
  } else if (pose === 'sobe') { // subindo pelo buraco: mãos ainda abaixo da borda (escondidas pelo piso)
    for (const s of [-1, 1]) { bracoI(cx + s * 90, corpoTop + 40, cx + s * 150, corpoTop + 110, cx + s * 120, rimY + 60); maoI(cx + s * 120, rimY + 60, -1); }
  } else { // olha / de pé: braços compridos pendurados
    const sw = Math.sin(t * 9) * 16;
    for (const s of [-1, 1]) { bracoI(cx + s * 90, corpoTop + 40, cx + s * 140, corpoTop + 170, cx + s * 130 + sw * s, corpoTop + 290); maoI(cx + s * 130 + sw * s, corpoTop + 290, 1); }
  }
  // cabeça
  const hy = headY;
  for (const s of [-1, 1]) { x.fillStyle = FUR; x.strokeStyle = INK; x.lineWidth = 11; x.beginPath(); x.moveTo(cx + s * 90, hy - 50); x.lineTo(cx + s * 170, hy - 120); x.lineTo(cx + s * 125, hy + 10); x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = FUR; x.strokeStyle = INK; x.lineWidth = 15; x.beginPath(); x.ellipse(cx, hy, 135, 118, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = FUR_L; x.beginPath(); x.ellipse(cx - 40, hy - 40, 50, 30, -.3, 0, 7); x.fill();
  x.fillStyle = '#d23a3a'; x.strokeStyle = INK; x.lineWidth = 11; // touca rasgada
  x.beginPath(); x.moveTo(cx - 120, hy - 50); x.quadraticCurveTo(cx - 20, hy - 190, cx + 120, hy - 52); x.lineTo(cx + 100, hy - 40); x.lineTo(cx + 70, hy - 58); x.lineTo(cx + 40, hy - 40); x.lineTo(cx - 10, hy - 56); x.lineTo(cx - 60, hy - 40); x.lineTo(cx - 100, hy - 56); x.closePath(); x.fill(); x.stroke();
  const dorme = pose === 'sono';
  for (const s of [-1, 1]) { // olhos amarelos enormes (piscam)
    const ex = cx + s * 52, ey = hy + 4;
    if (dorme || pis < .5) { x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.arc(ex, ey, 30, .15 * Math.PI, .85 * Math.PI); x.stroke(); continue; }
    x.fillStyle = '#ffe14a'; x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.ellipse(ex, ey, 40, 44, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = INK; x.beginPath(); x.ellipse(ex + lx * 16, ey + 2, 9, 26, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + lx * 16 - 6, ey - 12, 6, 0, 7); x.fill();
  }
  // boca: sorriso largo com dentes (dormindo: boca fechada)
  x.strokeStyle = INK; x.lineWidth = 9;
  if (dorme) { x.beginPath(); x.moveTo(cx - 30, hy + 74); x.quadraticCurveTo(cx, hy + 82, cx + 30, hy + 74); x.stroke(); }
  else {
    x.fillStyle = '#3a0f18'; x.beginPath(); x.moveTo(cx - 80, hy + 58); x.quadraticCurveTo(cx, hy + 70, cx + 80, hy + 58); x.quadraticCurveTo(cx, hy + 120, cx - 80, hy + 58); x.fill(); x.stroke();
    x.fillStyle = '#fffbea'; x.lineWidth = 4; for (let i = 0; i < 6; i++) { const tx = cx - 62 + i * 25; x.beginPath(); x.moveTo(tx, hy + 64); x.lineTo(tx + 10, hy + 84); x.lineTo(tx + 20, hy + 66); x.closePath(); x.fill(); x.stroke(); }
  }
  p.tex.needsUpdate = true;
}
const PERS = [zeca, amigo, invasor];
const NOMES = new Map([[zeca, 'zeca'], [amigo, 'amigo'], [invasor, 'invasor']]);
// EYELINE: o lado pro qual o personagem olha (face) é CALCULADO do alvo no mundo, nunca digitado.
// Câmeras sempre em +z olhando −z (180°): +x do mundo = direita da tela em todo plano. O plano gira 60% pra câmera (2D legível).
function poe(p, x0, z0, alvo, st, t, y0 = 0) {
  const face = alvo.x >= x0 ? 1 : -1;
  p.mesh.visible = p.sh.visible = true; p.mesh.position.set(x0, y0, z0); p.sh.position.set(x0, .04, z0); p.sh.visible = y0 >= -.01;
  if (p === invasor) { const noChao = ['senta', 'sono', 'olha', 'escada'].includes(st.pose) && y0 < VAO.y0 + .3; p.sh.visible = noChao; p.sh.position.y = VAO.y0 + .04; }
  p.mesh.scale.x = face; p.st = st; p.alvo = alvo; p.face = face;
  p.mesh.rotation.y = Math.atan2(camera.position.x - x0, camera.position.z - z0) * .6; p.mesh.updateMatrixWorld();
  if (p === invasor) desenhaInvasor(p, t, st); else desenhaPersonagem(p, t, st);
}
const canvasMundo = (p, a, b) => { p.mesh.updateMatrixWorld(); return p.mesh.localToWorld(V((a / CW - .5) * p.w, (1 - b / CH) * p.h, 0)); };
// CONTATO: desloca o personagem (x/z) até a mão desenhada cair EXATAMENTE no ponto do prop; devolve o erro em y (QA)
function colaMao(p, alvo) {
  if (!p.mao) return null;
  for (let i = 0; i < 2; i++) { const m = canvasMundo(p, ...p.mao); p.mesh.position.x += alvo.x - m.x; p.mesh.position.z += alvo.z - m.z; }
  p.sh.position.set(p.mesh.position.x, .04, p.mesh.position.z); const m = canvasMundo(p, ...p.mao);
  return { erro: m.distanceTo(alvo), dy: m.y - alvo.y, alvo: alvo.toArray(), mao: m.toArray() };
}
const maoYCanvas = (p, yMundo) => CH - yMundo / p.h * CH; // y do canvas pra mão bater na altura do prop

// ---------------- HUD ----------------
const CHAVES = new Set(['real', '1', 'ninguém', 'primeira', 'regra:', '3:14', 'porta', 'celular', 'assinou', 'catorze', 'sofá', 'sozinho', 'noite', 'riu', 'piso', 'torto', 'três', 'estalou', 'garra', 'porta', 'luz', 'apagou', 'travou', 'riso', 'morreu', 'chão', 'buraco', 'pai', 'comenta', 'segue', 'compartilha', 'curte', 'fantasma', 'alguém', 'vão', 'invasor', 'meses', 'alçapão', 'polícia', 'câmera', 'provar']);
function proj(v) { const p = v.clone().project(camera); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; }
function balao(txt, px, py, cauda, idade, corTxt = INK) {
  if (idade < 0) return;
  const pop = .6 + .4 * ease(sm(0, .22, idade)) + .08 * Math.exp(-idade * 8) * Math.sin(idade * 30);
  hx.save(); hx.font = `900 ${W * .075}px Arial`; const tw = hx.measureText(txt).width, bw = tw + W * .09, bh = W * .14; hx.restore();
  px = clamp(px, W * SAFE.l + bw / 2 * pop + W * .01, W * SAFE.r - bw / 2 * pop - W * .01); py = clamp(py, H * SAFE.t + bh / 2 + W * .01, H * .62);
  hx.save(); hx.translate(px, py); hx.scale(pop, pop); hx.font = `900 ${W * .075}px Arial`;
  hx.fillStyle = 'rgba(0,0,0,.25)'; rr(hx, -bw / 2 + 6, -bh / 2 + 8, bw, bh, bh / 2); hx.fill();
  hx.fillStyle = '#ffffff'; hx.strokeStyle = INK; hx.lineWidth = W * .012;
  hx.beginPath(); hx.moveTo(cauda[0] * .2, bh / 2 - 4); hx.lineTo(cauda[0], cauda[1]); hx.lineTo(cauda[0] * .2 + W * .06, bh / 2 - 4); hx.closePath(); hx.fill(); hx.stroke();
  rr(hx, -bw / 2, -bh / 2, bw, bh, bh / 2); hx.fill(); hx.stroke();
  hx.fillStyle = '#ffffff'; hx.fillRect(cauda[0] * .2 + 4, bh / 2 - W * .02, W * .05, W * .02);
  hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillStyle = corTxt; hx.fillText(txt, 0, 2); hx.restore();
}
function estouro(txt, px, py, idade, cor, esc = 1) {
  if (idade < 0) return; px = clamp(px, W * (SAFE.l + .12), W * (SAFE.r - .12)); py = clamp(py, H * (SAFE.t + .06), H * .62);
  const pop = (.5 + .5 * ease(sm(0, .18, idade)) + .15 * Math.exp(-idade * 7) * Math.sin(idade * 26)) * esc;
  hx.save(); hx.translate(px, py); hx.rotate(-.12 + Math.sin(idade * 20) * .03 * Math.exp(-idade * 3)); hx.scale(pop, pop);
  hx.font = `900 ${W * .14}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
  hx.lineWidth = W * .03; hx.strokeStyle = INK; hx.lineJoin = 'round'; hx.strokeText(txt, 0, 0); hx.fillStyle = cor; hx.fillText(txt, 0, 0); hx.restore();
}
function rotulo(txt, px, py, alvo, idade) { // rótulo didático (corte transversal): pílula amarela + seta pro ponto
  if (idade < 0) return; const a = ease(sm(0, .25, idade));
  hx.save(); hx.globalAlpha = a; hx.font = `900 ${W * .052}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
  const tw = hx.measureText(txt).width; px = clamp(px, W * SAFE.l + tw / 2 + W * .04, W * SAFE.r - tw / 2 - W * .04); py = clamp(py, H * SAFE.t + W * .06, H * (SAFE.b - .04));
  hx.strokeStyle = INK; hx.lineWidth = W * .014; hx.beginPath(); hx.moveTo(px, py); hx.lineTo(alvo[0], alvo[1]); hx.stroke();
  hx.strokeStyle = '#FFC400'; hx.lineWidth = W * .006; hx.beginPath(); hx.moveTo(px, py); hx.lineTo(alvo[0], alvo[1]); hx.stroke();
  hx.fillStyle = '#FFC400'; hx.beginPath(); hx.arc(alvo[0], alvo[1], W * .012, 0, 7); hx.fill(); hx.stroke();
  hx.fillStyle = '#FFC400'; hx.strokeStyle = INK; hx.lineWidth = W * .01; rr(hx, px - tw / 2 - W * .03, py - W * .045, tw + W * .06, W * .09, W * .045); hx.fill(); hx.stroke();
  hx.fillStyle = INK; hx.fillText(txt, px, py + 1); hx.restore();
}
function linhasVelocidade(vel, t) {
  if (vel < .06) return;
  const [ax, ay] = proj(V(sofa.position.x, 1, sofa.position.z)), [bx, by] = proj(V(sofa.position.x + 1, 1, sofa.position.z));
  let dx = bx - ax, dy = by - ay; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const fr = Math.round(t * FPS);
  hx.save(); hx.lineCap = 'round';
  [[.62, 1.05], [1.05, -1.0], [1.5, .25], [1.95, 1.05], [.85, -.3], [2.35, -.6]].forEach(([y, dz], i) => {
    const [px, py] = proj(V(sofa.position.x + 2.85, y, sofa.position.z + dz));
    const gap = W * (.015 + .02 * hash(fr * 7 + i)), len = W * (.09 + .13 * hash(i * 3 + 1)) * vel * (.75 + .5 * hash(fr + i * 11));
    const x0 = px + dx * gap, y0 = py + dy * gap, x1 = x0 + dx * len, y1 = y0 + dy * len;
    hx.strokeStyle = 'rgba(11,15,25,.85)'; hx.lineWidth = W * .017; hx.beginPath(); hx.moveTo(x0, y0); hx.lineTo(x1, y1); hx.stroke();
    hx.strokeStyle = 'rgba(255,255,255,.95)'; hx.lineWidth = W * .008; hx.beginPath(); hx.moveTo(x0, y0); hx.lineTo(x1, y1); hx.stroke();
  });
  hx.restore();
}
function relogio(txt) {
  hx.save(); hx.font = `900 ${W * .075}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
  const tw = hx.measureText(txt).width, cx = W * (SAFE.l + SAFE.r) / 2, cy = H * (SAFE.t + .045);
  hx.fillStyle = 'rgba(8,12,22,.8)'; rr(hx, cx - tw / 2 - W * .04, cy - W * .055, tw + W * .08, W * .11, W * .055); hx.fill();
  hx.strokeStyle = 'rgba(255,255,255,.9)'; hx.lineWidth = W * .006; hx.stroke();
  hx.fillStyle = '#ffffff'; hx.fillText(txt, cx, cy + 2); hx.restore();
}
function cadeado(px, py, idade) { // ícone de trava (S06 "a saída travou")
  if (idade < 0) return; const s = W * .09 * (.6 + .4 * ease(sm(0, .15, idade)) + .1 * Math.exp(-idade * 8) * Math.sin(idade * 40));
  px = clamp(px, W * (SAFE.l + .1), W * (SAFE.r - .1)); py = clamp(py, H * (SAFE.t + .08), H * .6);
  hx.save(); hx.translate(px, py); hx.lineJoin = 'round';
  hx.strokeStyle = INK; hx.lineWidth = s * .42; hx.beginPath(); hx.arc(0, -s * .35, s * .45, Math.PI, 0); hx.stroke();
  hx.strokeStyle = '#d8dde6'; hx.lineWidth = s * .2; hx.beginPath(); hx.arc(0, -s * .35, s * .45, Math.PI, 0); hx.stroke();
  hx.fillStyle = '#FFC400'; hx.strokeStyle = INK; hx.lineWidth = s * .12; rr(hx, -s * .7, -s * .4, s * 1.4, s * 1.1, s * .2); hx.fill(); hx.stroke();
  hx.fillStyle = INK; hx.beginPath(); hx.arc(0, s * .1, s * .15, 0, 7); hx.fill(); hx.fillRect(-s * .06, s * .1, s * .12, s * .32); hx.restore();
}
function cartaoVoto(x0, y0, w, h, num, txt, cor, icone, ativo, idade, t) {
  if (idade < 0) return;
  const pop = .55 + .45 * ease(sm(0, .22, idade)) + .06 * Math.exp(-idade * 7) * Math.sin(idade * 28);
  const sc = pop * (ativo ? 1.08 + .02 * Math.sin(t * 9) : 1), bob = Math.sin(t * 2.6 + num) * H * .004;
  hx.save(); hx.translate(x0 + w / 2, y0 + h / 2 + bob); hx.scale(sc, sc); hx.translate(-w / 2, -h / 2);
  hx.fillStyle = 'rgba(0,0,0,.35)'; rr(hx, 8, 12, w, h, W * .05); hx.fill();
  hx.fillStyle = cor; hx.strokeStyle = ativo ? '#FFC400' : INK; hx.lineWidth = W * (ativo ? .018 : .012); rr(hx, 0, 0, w, h, W * .05); hx.fill(); hx.stroke();
  hx.fillStyle = '#ffffff'; hx.strokeStyle = INK; hx.lineWidth = W * .01; hx.beginPath(); hx.arc(w / 2, h * .2, W * .06, 0, 7); hx.fill(); hx.stroke();
  hx.fillStyle = INK; hx.font = `900 ${W * .075}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillText(String(num), w / 2, h * .2 + 2);
  icone(w / 2, h * .5, W * .1);
  hx.font = `900 ${W * .06}px Arial`; hx.lineWidth = W * .016; hx.strokeStyle = INK; hx.lineJoin = 'round'; hx.strokeText(txt, w / 2, h * .82); hx.fillStyle = '#ffffff'; hx.fillText(txt, w / 2, h * .82);
  hx.restore();
}
function iconeSirene(cx, cy, s) {
  hx.save(); hx.translate(cx, cy); hx.strokeStyle = INK; hx.lineWidth = s * .12;
  hx.fillStyle = '#ff3b3b'; hx.beginPath(); hx.moveTo(-s * .55, s * .45); hx.lineTo(-s * .45, -s * .25); hx.quadraticCurveTo(0, -s * .75, s * .45, -s * .25); hx.lineTo(s * .55, s * .45); hx.closePath(); hx.fill(); hx.stroke();
  hx.fillStyle = '#ffffff'; rr(hx, -s * .75, s * .4, s * 1.5, s * .3, s * .08); hx.fill(); hx.stroke();
  hx.strokeStyle = '#FFC400'; hx.lineWidth = s * .1; for (const a of [-1, 1]) { hx.beginPath(); hx.moveTo(a * s * .7, -s * .5); hx.lineTo(a * s * .95, -s * .75); hx.stroke(); } hx.restore();
}
function iconeCamera(cx, cy, s) {
  hx.save(); hx.translate(cx, cy); hx.strokeStyle = INK; hx.lineWidth = s * .12;
  hx.fillStyle = '#2a2f3a'; rr(hx, -s * .8, -s * .45, s * 1.6, s * 1.0, s * .2); hx.fill(); hx.stroke();
  hx.fillStyle = '#9fd8f7'; hx.beginPath(); hx.arc(0, s * .05, s * .32, 0, 7); hx.fill(); hx.stroke();
  hx.fillStyle = '#ff3b3b'; hx.beginPath(); hx.arc(s * .55, -s * .28, s * .1, 0, 7); hx.fill(); hx.restore();
}
function legendaGrupoEP26(t) { // (não usada na demo) legenda = TEXTO REAL da voz (timestamps.json ← manifesto); grupo de até 3 palavras, palavra falada em amarelo
  const g = GRUPOS.find(q => t >= q.ini && t < q.fim); if (!g) return null;
  const ativa = g.w.findIndex(p => t >= p.inicio_s && t < p.fim_s), age = t - g.ini;
  const pop = 1 + .22 * Math.exp(-age * 11) * Math.cos(age * 18);
  const LCX = W * (SAFE.l + SAFE.r) / 2; hx.save(); hx.translate(LCX, H * LEG_Y); hx.scale(pop, pop);
  let fs = W * .078; hx.font = `900 ${fs}px Arial`;
  const pals = g.w.map(p => p.palavra.toUpperCase()), esp = fs * .28;
  let tw = pals.reduce((s, p) => s + hx.measureText(p).width, 0) + esp * (pals.length - 1);
  if (tw + fs * .7 > W * .62) { fs *= W * .62 / (tw + fs * .7); hx.font = `900 ${fs}px Arial`; tw = pals.reduce((s, p) => s + hx.measureText(p).width, 0) + esp * (pals.length - 1); }
  hx.textBaseline = 'middle'; hx.textAlign = 'left';
  hx.fillStyle = 'rgba(8,12,22,.72)'; rr(hx, -tw / 2 - fs * .35, -fs * .72, tw + fs * .7, fs * 1.44, fs * .4); hx.fill();
  let x0 = -tw / 2;
  pals.forEach((p, i) => {
    const chave = CHAVES.has(p.toLowerCase().replace(/[^a-zà-ÿ0-9]/gi, ''));
    hx.lineWidth = fs * .2; hx.strokeStyle = '#000'; hx.lineJoin = 'round'; hx.strokeText(p, x0, 2);
    hx.fillStyle = i === ativa ? '#FFC400' : chave ? '#ffe9a6' : '#ffffff'; hx.fillText(p, x0, 0);
    x0 += hx.measureText(p).width + esp;
  });
  hx.restore();
  const meia = (tw / 2 + fs * .35) * pop; return { ativa: ativa >= 0 ? { palavra: g.w[ativa].palavra, inicio_s: g.w[ativa].inicio_s, seg: g.w[ativa].seg } : null, txt: g.txt, seg: g.seg, caixa: [(LCX - meia) / W, LEG_Y - fs * .72 * pop / H, (LCX + meia) / W, LEG_Y + fs * .72 * pop / H] };
}
export const LEG_Y = .735;
// ---- CTA1: selo da maldição com ícones desenhados à mão (contorno grosso, mesmo traço dos personagens)
function icone(tipo, s) {
  hx.lineJoin = 'round'; hx.lineCap = 'round'; hx.strokeStyle = INK; hx.lineWidth = s * .13;
  if (tipo === 0) { // comentário
    hx.fillStyle = '#ffffff'; hx.beginPath(); hx.moveTo(-s * .26, s * .3); hx.lineTo(-s * .46, s * .64); hx.lineTo(-s * .02, s * .36); hx.closePath(); hx.fill(); hx.stroke();
    hx.beginPath(); hx.ellipse(0, -s * .05, s * .64, s * .47, 0, 0, 7); hx.fill(); hx.stroke();
    hx.fillStyle = INK; for (const k of [-1, 0, 1]) { hx.beginPath(); hx.arc(k * s * .25, -s * .05, s * .085, 0, 7); hx.fill(); }
  } else if (tipo === 1) { // seguir: bonequinho + "+"
    hx.fillStyle = '#7fd3ff'; hx.beginPath(); hx.arc(-s * .14, -s * .26, s * .25, 0, 7); hx.fill(); hx.stroke();
    hx.beginPath(); hx.moveTo(-s * .62, s * .58); hx.quadraticCurveTo(-s * .62, s * .04, -s * .14, s * .04); hx.quadraticCurveTo(s * .34, s * .04, s * .34, s * .58); hx.closePath(); hx.fill(); hx.stroke();
    hx.fillStyle = '#3ddc84'; hx.beginPath(); hx.arc(s * .44, -s * .3, s * .26, 0, 7); hx.fill(); hx.stroke();
    hx.strokeStyle = '#ffffff'; hx.lineWidth = s * .1; hx.beginPath(); hx.moveTo(s * .44, -s * .44); hx.lineTo(s * .44, -s * .16); hx.moveTo(s * .3, -s * .3); hx.lineTo(s * .58, -s * .3); hx.stroke();
  } else if (tipo === 2) { // compartilhar: seta curva
    hx.fillStyle = '#ffd166'; hx.beginPath(); hx.moveTo(-s * .6, s * .52); hx.quadraticCurveTo(-s * .52, -s * .16, s * .08, -s * .18); hx.lineTo(s * .08, -s * .5); hx.lineTo(s * .64, -s * .02);
    hx.lineTo(s * .08, s * .44); hx.lineTo(s * .08, s * .12); hx.quadraticCurveTo(-s * .32, s * .1, -s * .6, s * .52); hx.closePath(); hx.fill(); hx.stroke();
  } else { // curtir: coração
    hx.fillStyle = '#ff3b5c'; hx.beginPath(); hx.moveTo(0, s * .58); hx.bezierCurveTo(-s * .8, 0, -s * .62, -s * .66, 0, -s * .26); hx.bezierCurveTo(s * .62, -s * .66, s * .8, 0, 0, s * .58); hx.closePath(); hx.fill(); hx.stroke();
    hx.fillStyle = 'rgba(255,255,255,.75)'; hx.beginPath(); hx.ellipse(-s * .3, -s * .22, s * .11, s * .065, -.6, 0, 7); hx.fill();
  }
}
const ROT_ICONE = ['COMENTA', 'SEGUE', 'COMPARTILHA', 'CURTE'];
function seloMaldicao(t, ctx) { // entra em "Você" (carimbo); cada ícone acende NA palavra falada; em "curte" todos quicam juntos
  const a = t - (K.voce - .06); if (a < 0) return;
  const x0 = W * (SAFE.l + .02), x1 = W * (SAFE.r - .02), y0 = H * (SAFE.t + .012), h = H * .17, cx = (x0 + x1) / 2, cy = y0 + h / 2;
  const pop = Math.min(back(a / .24), 1.06), rot = -.04 + .05 * Math.exp(-a * 5) * Math.sin(a * 22) + Math.sin(t * 2.1) * .006;
  hx.save(); hx.translate(cx, cy); hx.rotate(rot); hx.scale(pop * .94, pop * .94); hx.translate(-cx, -cy);
  hx.fillStyle = 'rgba(0,0,0,.42)'; rr(hx, x0 + 6, y0 + 9, x1 - x0, h, W * .045); hx.fill();
  hx.fillStyle = '#6e0f24'; hx.strokeStyle = INK; hx.lineWidth = W * .014; rr(hx, x0, y0, x1 - x0, h, W * .045); hx.fill(); hx.stroke();
  hx.strokeStyle = '#FFC400'; hx.lineWidth = W * .006; hx.setLineDash([W * .02, W * .012]); rr(hx, x0 + W * .018, y0 + W * .018, x1 - x0 - W * .036, h - W * .036, W * .03); hx.stroke(); hx.setLineDash([]);
  hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.lineJoin = 'round'; hx.font = `900 ${W * .052}px Arial`; hx.lineWidth = W * .013; hx.strokeStyle = INK;
  hx.strokeText('MALDIÇÃO', cx, y0 + h * .2); hx.fillStyle = '#FFC400'; hx.fillText('MALDIÇÃO', cx, y0 + h * .2);
  const n = 4, sw = (x1 - x0) / n, sy = y0 + h * .55, sz = Math.min(sw * .33, h * .25), tq = K.icones[3];
  const quica = t >= tq ? .14 * Math.exp(-(t - tq) * 4) * Math.abs(Math.sin((t - tq) * 14)) : 0;
  for (let i = 0; i < n; i++) {
    const sx = x0 + (i + .5) * sw, ti = K.icones[i], ai = t - ti, ativo = ai >= 0 && t < (K.icones[i + 1] ?? K.curteFim + .25);
    if (ai < 0) { hx.strokeStyle = 'rgba(255,255,255,.35)'; hx.lineWidth = W * .006; hx.setLineDash([W * .012, W * .01]); hx.beginPath(); hx.arc(sx, sy, sz * .8, 0, 7); hx.stroke(); hx.setLineDash([]); continue; }
    const sc = back(ai / .2) * (ativo ? 1.14 + .04 * Math.sin(t * 16) : 1) * (1 + quica), fl = Math.sin(t * 3.2 + i * 1.3) * H * .0035;
    hx.save(); hx.translate(sx, sy + fl);
    if (ativo) { hx.fillStyle = 'rgba(255,196,0,.9)'; hx.beginPath(); hx.arc(0, 0, sz * .98 * sc, 0, 7); hx.fill(); }
    hx.scale(sc, sc); icone(i, sz); hx.restore();
    hx.font = `900 ${W * .026}px Arial`; hx.lineWidth = W * .008; hx.strokeStyle = INK; hx.strokeText(ROT_ICONE[i], sx, y0 + h * .88); hx.fillStyle = ativo ? '#FFC400' : '#ffffff'; hx.fillText(ROT_ICONE[i], sx, y0 + h * .88);
  }
  hx.restore();
  ctx.selo = { caixa: [x0 / W, y0 / H, x1 / W, (y0 + h) / H], icones: K.icones.map(ti => t >= ti), ativo: K.icones.findIndex((ti, i) => t >= ti && t < (K.icones[i + 1] ?? K.curteFim + .25)) };
}
// ---- CTA2: hierarquia — durante a pergunta só "1 OU 2?" + cards; no fechamento o banner SAI e entra "COMENTA 1 OU 2" (nunca juntos)
function votoLayout() { const x0 = W * (SAFE.l + .025), x1 = W * (SAFE.r - .025), gap = W * .04, cw = (x1 - x0 - gap) / 2, by = H * (SAFE.t + .006), bh = H * .1, cy = by + bh + H * .022, chh = H * .22; return { x0, x1, gap, cw, by, bh, cy, chh }; }
function votoEstado(t) {
  const L = votoLayout(), c = [];
  if (t >= K.policia - .05) c.push([L.x0 / W, L.cy / H, (L.x0 + L.cw) / W, (L.cy + L.chh) / H]);
  if (t >= K.camera - .05) c.push([(L.x0 + L.cw + L.gap) / W, L.cy / H, L.x1 / W, (L.cy + L.chh) / H]);
  const faixa = [L.x0 / W, L.by / H, L.x1 / W, (L.by + L.bh) / H];
  return { banner: t < K.comenta ? faixa : null, cartoes: c, comenta: t >= K.comenta, comentaCaixa: t >= K.comenta ? faixa : null };
}
function faixaTexto(L, partes, idades, cor) { // faixa grossa com contorno + palavras que entram com pop
  const mx = (L.x0 + L.x1) / 2, my = L.by + L.bh / 2;
  hx.fillStyle = 'rgba(0,0,0,.4)'; rr(hx, L.x0 + 6, L.by + 9, L.x1 - L.x0, L.bh, W * .05); hx.fill();
  hx.fillStyle = cor; hx.strokeStyle = INK; hx.lineWidth = W * .016; rr(hx, L.x0, L.by, L.x1 - L.x0, L.bh, W * .05); hx.fill(); hx.stroke();
  let fs = L.bh * .62; hx.font = `900 ${fs}px Arial`; const esp = fs * .28; let tw = partes.reduce((a, p) => a + hx.measureText(p[0]).width, 0) + esp * (partes.length - 1);
  if (tw > (L.x1 - L.x0) * .86) { fs *= (L.x1 - L.x0) * .86 / tw; hx.font = `900 ${fs}px Arial`; tw = partes.reduce((a, p) => a + hx.measureText(p[0]).width, 0) + esp * (partes.length - 1); }
  hx.textBaseline = 'middle'; hx.textAlign = 'left'; hx.lineJoin = 'round'; let xx = mx - tw / 2;
  partes.forEach(([txt, c], i) => { const w = hx.measureText(txt).width, k = back(idades[i] / .18); if (idades[i] >= 0) { hx.save(); hx.translate(xx + w / 2, my + 2); hx.scale(k, k);
    hx.lineWidth = fs * .16; hx.strokeStyle = INK; hx.strokeText(txt, -w / 2, 0); hx.fillStyle = c; hx.fillText(txt, -w / 2, 0); hx.restore(); } xx += w + esp; });
}
function votoHUD(t) {
  const L = votoLayout(), mx = (L.x0 + L.x1) / 2;
  if (t < K.comenta) { // "1 OU 2?" DOMINANTE durante toda a pergunta; encolhe e some antes do fechamento
    const a = t - K.voteIni, sai = sm(K.comenta - .14, K.comenta, t), k = Math.min(back(a / .25), 1.04) * (1 - sai) * (1 + .025 * Math.sin(t * 7));
    if (k > .01) { hx.save(); hx.translate(mx, L.by + L.bh / 2); hx.rotate(-.03); hx.scale(k * .95, k * .95); hx.translate(-mx, -(L.by + L.bh / 2));
      faixaTexto(L, [['1', '#5aa0ff'], ['OU', '#ffffff'], ['2?', '#ff6a4d']], [a, a - .08, a - .16], '#1a1f33'); hx.restore(); }
  } else { // assinatura do fechamento: COMENTA 1 OU 2 palavra a palavra, no lugar do banner
    const a = t - K.comenta, k = Math.min(back(a / .2), 1.04) * (1 + .03 * Math.sin(t * 10));
    hx.save(); hx.translate(mx, L.by + L.bh / 2); hx.rotate(-.04); hx.scale(k * .95, k * .95); hx.translate(-mx, -(L.by + L.bh / 2));
    faixaTexto(L, [['COMENTA', INK], ['1', '#2f6fe0'], ['OU', INK], ['2', '#c4161c']], [a, a - .12, a - .18, a - .24], '#FFC400'); hx.restore();
  }
  const fech = t >= K.comenta;
  cartaoVoto(L.x0, L.cy, L.cw, L.chh, 1, 'POLÍCIA', '#2f6fe0', iconeSirene, (t >= K.policia && t < K.camera) || fech, t - (K.policia - .05), t);
  cartaoVoto(L.x0 + L.cw + L.gap, L.cy, L.cw, L.chh, 2, 'CÂMERA', '#e0442f', iconeCamera, (t >= K.camera && t < K.comenta) || fech, t - (K.camera - .05), t);
  if (t >= K.camera && !fech) { hx.save(); hx.font = `900 ${W * .065}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.lineWidth = W * .018; hx.strokeStyle = INK; hx.lineJoin = 'round';
    const pv = back((t - K.camera - .1) / .2); hx.translate(mx, L.cy + L.chh + H * .03); hx.scale(pv, pv); hx.strokeText('VS', 0, 0); hx.fillStyle = '#FFC400'; hx.fillText('VS', 0, 0); hx.restore(); }
}
let CORTES = PLANOS.slice(1).map(p => p[1]).filter(c => !MATCH.has(c));
function hudDraw(t, ctx) {
  hx.clearRect(0, 0, W, H);
  const grade = { dia: ['rgba(255,215,140,.10)', 'rgba(60,30,0,.10)'], noite: ['rgba(50,62,150,.12)', 'rgba(10,10,45,.24)'], lua: ['rgba(40,60,160,.12)', 'rgba(5,8,35,.28)'], apagao: ['rgba(10,14,40,.12)', 'rgba(0,0,10,.22)'] }[ctx.luz];
  const lg = hx.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, grade[0]); lg.addColorStop(1, grade[1]); hx.fillStyle = lg; hx.fillRect(0, 0, W, H);
  const vg = hx.createRadialGradient(W / 2, H * .46, H * .3, W / 2, H / 2, H * .8); vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, { dia: 'rgba(10,15,35,.26)', noite: 'rgba(8,12,40,.36)', lua: 'rgba(5,8,30,.42)', apagao: 'rgba(0,0,8,.48)' }[ctx.luz]); hx.fillStyle = vg; hx.fillRect(0, 0, W, H);
  if (ctx.vinho > 0) { // vinheta vinho que FECHA com o push-in
    const v = ctx.vinho, f = ctx.vinhoFecha ?? 0, g2 = hx.createRadialGradient(W / 2, H * .44, H * (.36 - .12 * f), W / 2, H * .46, H * .8);
    g2.addColorStop(0, 'rgba(90,0,20,0)'); g2.addColorStop(1, `rgba(64,0,14,${.85 * v})`); hx.fillStyle = g2; hx.fillRect(0, 0, W, H); hx.fillStyle = `rgba(130,10,34,${.10 * v})`; hx.fillRect(0, 0, W, H);
  }
  if (ctx.flashFb > 0) { hx.fillStyle = `rgba(255,236,200,${ctx.flashFb})`; hx.fillRect(0, 0, W, H); }
  for (const c of CORTES) {
    const a = t - c; if (a >= 0 && a < .14) {
      const k = 1 - a / .14; hx.save(); hx.globalAlpha = k * .7;
      for (let i = 0; i < 12; i++) { const y = (i / 12) * H + Math.sin(i * 9) * 12, len = W * (.35 + ((i * 37) % 50) / 100), x0 = W * (1 - a / .14 * 1.6) - len / 2; const wg = hx.createLinearGradient(x0 - len / 2, 0, x0 + len / 2, 0); wg.addColorStop(0, 'rgba(255,255,255,0)'); wg.addColorStop(.5, 'rgba(255,255,255,.8)'); wg.addColorStop(1, 'rgba(255,255,255,0)'); hx.fillStyle = wg; hx.fillRect(x0 - len / 2, y, len, 3 + (i % 3) * 2); }
      hx.fillStyle = `rgba(255,255,255,${k * .18})`; hx.fillRect(0, 0, W, H); hx.restore();
    }
  }
  if (ctx.piscaLuz > 0) { hx.fillStyle = `rgba(0,0,0,${ctx.piscaLuz})`; hx.fillRect(0, 0, W, H); }
  for (const f of ctx.overlays) f();
  if (ctx.relogio) relogio(ctx.relogio);
  ctx.leg = legenda(t);
}

// ---------------- WORLD STATE: estado da sala = função PURA do tempo absoluto ----------------
const SOFA_Y = .025;
export const CASA = { x: .8, z: -4.6, ry: 0 }, FORA1 = { x: -5.6, z: -3.8, ry: .26 }, FORA2 = { x: -4.4, z: -3.1, ry: .22 };
export const G = { tIni: -.2, tPara: 1.0 };
const H_MAX = .75, BASE_SOFA = .325; // tampa sobe até .75; encosta no fundo do assento (y=.30+.025) e daí inclina o sofá
const slide = (t, t0, t1) => ease((t - t0) / (t1 - t0));
const desl = (a, b, k) => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), ry: lerp(a.ry, b.ry, k) });
export function emFlashback(t) { return t >= K.fb[0] && t < K.fb[1]; }
function alcapaoEstado(t) { // {H: subida da tampa, phi: abertura (rad), py: altura da dobradiça}
  if (emFlashback(t)) {
    if (t >= 38.405) return { H: 0, phi: 0, py: 0 };
    const H = H_MAX * ease(sm(K.fbLift[0], K.fbLift[1], t)) + (t > K.fbLift[0] && t < K.fbLift[1] + .3 ? Math.sin(t * 60) * .015 : 0);
    return { H: Math.max(0, H), phi: 0, py: 0 };
  }
  if (t < K.levanta[0]) return { H: 0, phi: 0, py: 0 };
  const sobe = H_MAX * ease(sm(K.levanta[0], K.levanta[1], t)) + (t < K.abre[0] ? Math.sin(t * 55) * .02 * sm(K.levanta[0], K.levanta[0] + .1, t) : 0);
  const a = sm(K.abre[0], K.abre[1], t);
  return { H: Math.max(0, sobe * (1 - a)), phi: -1.75 * ease(a) + (a >= 1 ? Math.sin((t - K.abre[1]) * 14) * .06 * Math.exp(-(t - K.abre[1]) * 4) : 0), py: 0 };
}
function inclinacao(t, H, base) { // tampa empurra o fundo do assento: pivô nos pés da frente (1.74 de braço)
  const L = Math.max(0, H - BASE_SOFA); return Math.asin(clamp(L / 1.71, 0, .5));
}
// geometria EXATA do sofá (mesma matriz que vai pro mesh): pé mais baixo sempre no chão; tampa nunca atravessa o fundo do assento
const _q = new THREE.Quaternion(), _eu = new THREE.Euler(), _M = new THREE.Matrix4(), _Mi = new THREE.Matrix4(), _v = new THREE.Vector3(), _sc = new THREE.Vector3(), _ps = new THREE.Vector3();
function matSofa(x, y, z, ry, rx, rz, sq) { _q.setFromEuler(_eu.set(rx, ry, rz)); return _M.compose(_ps.set(x, y, z), _q, _sc.set(1 + sq * .6, 1 - sq, 1 + sq * .6)); }
function liftPes(ry, rx, rz, sq) { matSofa(0, 0, 0, ry, rx, rz, sq); let mn = 1e9; for (const sx of [-2.27, 2.27]) for (const sz of [-.87, .87]) mn = Math.min(mn, _v.set(sx, 0, sz).applyMatrix4(_M).y); return -mn; }
function folgaTampaSofa(p, y, rx, rz, sq, H) { matSofa(p.x, y, p.z, p.ry, rx, rz, sq); _Mi.copy(_M).invert(); let f = 1e9;
  for (const ax of [-.85, 0, .85]) for (const az of [-.55, 0, .55]) { const l = _v.set(HATCH.x + ax, H, HATCH.z + az).applyMatrix4(_Mi); if (Math.abs(l.x) < 2.5 && Math.abs(l.z) < 1.0) f = Math.min(f, l.set(l.x, .30, l.z).applyMatrix4(_M).y - H); }
  return f; }
function inclinacaoMin(p, rz, sq, dy, H) { // menor inclinação (pivô nos pés da frente) que deixa a tampa abaixo do fundo do assento (+ folga)
  if (H <= 0) return 0; const ok = th => folgaTampaSofa(p, SOFA_Y + dy + liftPes(p.ry, th, rz, sq), th, rz, sq, H) >= .01;
  if (ok(0)) return 0; let a = 0, b = .7; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (ok(m)) b = m; else a = m; } return b;
}
export function sofaVel(t) { if (emFlashback(t)) return 0; const u = clamp((t - G.tIni) / (G.tPara - G.tIni), 0, 1); return u >= 1 ? 0 : 1 - u; } // atrito constante: freia linear e PARA (sem rastejar)
export function sofaPose(t) {
  let p, rx = 0, rz = 0, sq = 0, dy = 0;
  const vel = sofaVel(t);
  if (emFlashback(t)) { // flashback (meses atrás): CASA → empurrado pelo alçapão → FORA1 (a posição da manhã do S02)
    const hs = alcapaoEstado(t), th0 = inclinacao(t, Math.min(hs.H, H_MAX));
    const k = slide(t, K.fbShove, K.fbShove + .75); p = desl(CASA, FORA1, k);
    const solta = sm(K.fbShove + .22, K.fbShove + .37, t); rx = t < 38.405 ? th0 * (1 - solta) : 0;
    const b = t - (K.fbShove + .37); if (b >= 0 && t < 38.405) { sq = .04 * Math.exp(-6 * b) * Math.cos(b * 18); }
    if (t >= 38.405) p = { ...FORA1 };
    if (k > 0 && k < 1) { rz = -.025 * (1 - k); dy = Math.abs(Math.sin(t * 43)) * .01 * (1 - k); }
  } else {
    // 1) gancho: CASA → FORA1 (easeOutCubic começou antes do quadro 0)
    const u = clamp((t - G.tIni) / (G.tPara - G.tIni), 0, 1); p = desl(CASA, FORA1, 1 - (1 - u) * (1 - u));
    if (t < G.tPara) { rz = -.03 * vel; dy = Math.abs(Math.sin(t * 43)) * .012 * vel; }
    const b = t - G.tPara; if (b >= 0) { rz = .05 * Math.exp(-b * 5) * Math.sin(b * 16); sq = .05 * Math.exp(-6 * b) * Math.cos(b * 18); }
    // 2) amigo empurra de volta: FORA1 → CASA (peso: easeOutCubic + assentada)
    const kp = slide(t, K.push[0], K.push[1]); if (t >= K.push[0]) { p = desl(FORA1, CASA, kp); if (kp < 1) { rz = .02 * (1 - kp); dy = Math.abs(Math.sin(t * 40)) * .008 * (1 - kp); } const b2 = t - K.push[1]; if (b2 >= 0) { rz = -.03 * Math.exp(-b2 * 6) * Math.sin(b2 * 15); sq = .03 * Math.exp(-6 * b2) * Math.cos(b2 * 18); } }
    // 3) "estalou": micro-tranco seco
    const a1 = t - K.estalou; if (a1 >= 0) { p.x += -.10 * ease(a1 / .12); rz += .025 * Math.exp(-a1 * 9) * Math.sin(a1 * 32); sq += .025 * Math.exp(-a1 * 10) * Math.sin(a1 * 26); }
    // 4) garras apertam a base → TRANCO (efeito depois da causa)
    const a2 = t - K.garra.aperto; if (a2 >= 0) { const kk = ease(a2 / .2); p.z += .34 * kk; p.ry -= .07 * kk; rz -= .035 * Math.exp(-a2 * 7) * Math.sin(a2 * 24); sq += .045 * Math.exp(-a2 * 8) * Math.sin(a2 * 22); }
    // 5) "o chão levantou": a tampa sobe, encosta no fundo do assento e inclina o sofá (pivô nos pés da frente)
    const hs = alcapaoEstado(t); rx = inclinacao(t, t < K.empurra ? hs.H : H_MAX);
    // 6) "o sofá abriu um buraco": empurrão → FORA2; inclinação segura até a traseira sair de cima do furo, depois assenta (baque)
    if (t >= K.empurra) {
      const ks = slide(t, K.empurra, K.empurra + .75), base = { ...p }; p = desl(base, FORA2, ks);
      rx *= 1 - sm(K.solta[0], K.solta[1], t);
      const b3 = t - K.solta[1]; if (b3 >= 0) { sq += .05 * Math.exp(-6 * b3) * Math.cos(b3 * 18); rz += .02 * Math.exp(-b3 * 6) * Math.sin(b3 * 20); }
      if (ks < 1) dy += Math.abs(Math.sin(t * 43)) * .01 * (1 - ks);
    }
  }
  const Ht = alcapaoEstado(t).H; if (Ht > 0) rx = Math.max(rx, inclinacaoMin(p, rz, sq, dy, Ht)); // nunca menos que o necessário pra tampa não atravessar
  return { x: p.x, y: SOFA_Y + dy + liftPes(p.ry, rx, rz, sq), z: p.z, ry: p.ry, rx, rz, sq, vel };
}
// estado do resto da sala (persistente)
function mundo(t) {
  const fb = emFlashback(t), s = sofaPose(t), hs = alcapaoEstado(t);
  sofa.position.set(s.x, s.y, s.z); sofa.rotation.set(s.rx, s.ry, s.rz); sofa.scale.set(1 + s.sq * .6, 1 - s.sq, 1 + s.sq * .6); sofa.updateMatrixWorld();
  alcapao.position.set(HATCH.x, hs.H + hs.py, HZ0); alcapao.rotation.set(hs.phi, 0, 0);
  const aberto = !fb && t >= K.empurra, temVao = fb || hs.H > .01 || aberto;
  marcas.visible = fb || t >= G.tPara;
  saco.visible = !fb && t >= 5.556; // vigília: o saco aparece na noite 2 e fica
  // porta: aberta (corredor aceso) na vigília até bater em "tarde demais"; fechada no resto
  const abertaPorta = !fb && t >= 5.556 && t < K.slam;
  const fecha = !fb ? sm(K.slam, K.slam + .22, t) : 1;
  const ang = !fb && t >= 5.556 ? 1.3 * (1 - fecha) + (t >= K.slam + .22 && t < K.slam + .7 ? Math.sin((t - K.slam - .22) * 40) * .02 * Math.exp(-(t - K.slam - .22) * 6) : 0) : 0;
  const sacode = !fb && t >= K.macaneta && t < K.travou + 1.0 ? Math.sin(t * 38) * .012 * (t > K.travou ? Math.exp(-(t - K.travou) * 3) : 1) : 0;
  portaPivo.rotation.set(0, ang + sacode, 0);
  corredor.visible = abertaPorta || (ang > .05 && t < K.slam + .3); corredorEscuro.visible = !corredor.visible;
  luzCorredor.intensity = corredor.visible ? 26 * (1 - fecha) : 0;
  const aceso = (!fb && t < 1.831) || (!fb && t >= 5.556 && t < 7.351);
  cupula.material.emissiveIntensity = aceso ? 1.4 : 0; lampLight.intensity = aceso ? 30 : 0;
  // lampião do vão: só quando dá pra ver o vão; brilho vivo (oscila), mais forte no buraco aberto
  luzVao.intensity = temVao ? (fb ? 26 : 22 + 18 * sm(K.abre[0], K.abre[1], t)) * (1 + .08 * Math.sin(t * 11) + .05 * Math.sin(t * 23)) : 0;
  chama.material.emissiveIntensity = 1.6 + .4 * Math.sin(t * 13);
  luzBuraco.intensity = !fb && temVao ? (4 + 10 * sm(K.levanta[0], K.abre[1], t)) * (1 + .1 * Math.sin(t * 11)) : 0;
  vao.visible = temVao; corte.visible = false; pata.visible = false; pataBuraco.forEach(m => { m.visible = false; });
  for (const p of PERS) { p.mesh.visible = p.sh.visible = false; p.st = null; p.alvo = null; p.contato = null; }
  return { sofa: s, hatch: hs, aberto, fb };
}

// ---------------- CÂMERA ----------------
const camAlvo = new THREE.Vector3();
function cam(px, py, pz, lx, ly, lz, fov) { camera.position.set(px, py, pz); camAlvo.set(lx, ly, lz); camera.fov = fov; }
const camL = (a, b, k) => cam(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), lerp(a[4], b[4], k), lerp(a[5], b[5], k), lerp(a[6], b[6], k));
function balanco(t, amp = 1) { camera.position.x += Math.sin(t * 1.3) * .06 * amp; camera.position.y += Math.sin(t * 1.9 + 1) * .04 * amp; camAlvo.x += Math.sin(t * .9 + 2) * .03 * amp; }
function tranco(t, t0, amp = 1, dur = .35) { const a = t - t0; if (a >= 0 && a < dur) { const m = (1 - a / dur) * amp; camera.position.x += Math.sin(a * 70) * .07 * m; camera.position.y += Math.sin(a * 55) * .05 * m; } }
export const CAMK = [-2.8, 5.8, 15.6, -2.6, 1.6, -2.4, 56]; // eixo da sala à noite: fim do E = F = G (match cuts)
const DOOR = () => { const m = new THREE.Vector3(); bola.getWorldPosition(m); return m; };
export const AMIGO_PORTA = { x: -9.95, z: .2 };
const CAM_M = [-7.0, 3.8, 6.4, -10.4, 2.8, -.3, 44];
let _ap = null;
function amigoPorta() { // onde o amigo fica pra mão cair na maçaneta (porta fechada), calculado 1x com a câmera do plano M
  if (_ap) return _ap;
  const rot = portaPivo.rotation.y, cp = camera.position.clone(); portaPivo.rotation.y = 0; camera.position.set(CAM_M[0], CAM_M[1], CAM_M[2]);
  const mk = DOOR(); poe(amigo, AMIGO_PORTA.x, AMIGO_PORTA.z, ALVO_PORTA, { pose: 'knob', expr: 'shock', look: -1, roupa: 'pijama', trem: 0, maoY: maoYCanvas(amigo, mk.y) }, 0);
  colaMao(amigo, mk); _ap = { x: amigo.mesh.position.x, z: amigo.mesh.position.z };
  portaPivo.rotation.y = rot; camera.position.copy(cp); amigo.key = ''; amigo.mesh.visible = amigo.sh.visible = false; return _ap;
}
export const AMIGO_M = { x: -9.7, z: -2.3 }, ZECA_M = { x: -1.0, z: 1.0 };
const ALVO_SOFA = (s) => ({ x: s.x, z: s.z, nome: 'sofa' }), ALVO_PORTA = { x: -11.4, z: .2, nome: 'porta' }, ALVO_BURACO = { x: HATCH.x, z: HATCH.z, nome: 'buraco' };
const INV_RIM = HZ1 - .05; // plano do invasor na borda da frente do furo
let ULT = null;
// amigo sentado no saco: o canvas é cortado na linha do topo do saco (nada atravessa o saco)
function corteSaco(p, x0, face, y0) { // faixa do canvas que fica DENTRO do saco (x do saco no mundo → x do canvas)
  const xs = [SACO.x - 1.8, SACO.x + 1.8].map(xw => CW * (.5 + (xw - x0) * face / p.w)).sort((a, b) => a - b);
  const a = clamp(xs[0], 0, CW), b = clamp(xs[1], 0, CW); if (b - a < 1) return {};
  return { corte: Math.min(CH, maoYCanvas(p, SACO.topo - y0) + 4), corteX: [a, b] };
}
function amigoNoSaco(t, st, alvo, levanta = 0) {
  const x0 = SACO.x - 1.05, z0 = SACO.z, y0 = lerp(-.87, 0, levanta), face = alvo.x >= x0 ? 1 : -1;
  poe(amigo, x0, z0, alvo, { ...st, ...corteSaco(amigo, x0, face, y0) }, t, y0);
}
function invasorNoBuraco(t, st, sobe = 1) { // invasor espiando: mãos na borda da frente do furo (contato), corpo some no piso
  const rimY = 470, yFinal = .03 - (1 - rimY / CH) * invasor.h, y0 = lerp(yFinal - 2.2, yFinal, ease(sobe));
  poe(invasor, HATCH.x, INV_RIM, st.alvo ?? ALVO_AMIGO_PORTA(), { pose: sobe >= 1 ? (st.pose ?? 'espia') : 'sobe', look: st.look ?? -1, rimY }, t, y0);
  if (sobe >= 1) invasor.contato = invasor.maos.map(m => canvasMundo(invasor, ...m).y); // y das mãos (deve ≈ topo do piso)
}
const ALVO_AMIGO_PORTA = () => ({ ...amigoPorta(), nome: 'amigo' });

// ================= EP27 "Apartamento 1 Real" — EPISÓDIO COMPLETO (52,35 s), DIRIGIDO PELO MASTER =================
// RELÓGIO ÚNICO = audio/master_ep27_editado.wav (edita_master.py: a voz original copiada amostra a amostra; batidas movidas pra
// 22–24 s, silêncio + BOOM antes de cada reveal). Fala: timestamps_editado.json. SFX: sfx_map_editado.json (tempos no master
// editado — os efeitos JÁ estão no áudio; aqui só se sincroniza o visual com eles, nada é mixado).
// SALA ÚNICA (roomGroup) com worldState = função pura do tempo; câmeras da sala em +z olhando −z (regra dos 180°): a PORTA é
// sempre a da parede ESQUERDA (sempre à esquerda da tela). O POV do olho mágico é desenhado em 2D (lente) — é o que ele vê.
// Legenda: 1 palavra por vez, sem caixa. Zero onomatopeia na tela. Brilho ("como o Eli disse"): placa, contrato, porta,
// relógio, olho mágico e fechadura acendem com halo nos momentos-chave.
export const EP = { titulo: 'Apartamento 1 Real', fps: FPS, total: TOTAL };
let SFXMAP = [];
const ev = id => { const c = SFXMAP.find(q => q.id === id); if (!c) throw new Error(`SFX ${id} ausente no sfx_map_editado.json`); return c; };
let RIS = null; // envelope do som da risada (audio/risada_env.json): a BOCA abre e fecha com ele
export function definirRisada(r) { RIS = r; }
function risadaEnv(t) { if (!RIS) return null; const f = (t - RIS.t0) * RIS.fps, k = Math.floor(f); if (k < 0 || k >= RIS.v.length - 1) return null; return lerp(RIS.v[k], RIS.v[k + 1], f - k); }
const norm = s => s.toLowerCase().replace(/[^a-zà-ÿ0-9:]/gi, '');
function pw(txt, depois = 0) { const p = TS.palavras.find(q => norm(q.palavra) === norm(txt) && q.inicio_s >= depois - 1e-6); if (!p) throw new Error(`palavra ${txt} ausente`); return p; }
export let PL = []; // [id, ini, fim, nota]
let T = {}; // tempos-chave (todos lidos do master: palavra falada ou SFX medido)
export function definirSFX(m) {
  SFXMAP = m.cues;
  const e = id => ev(id).t;
  T = {
    raio: e('trovao'), kaching: e('kaching_placa'), whoosh1: e('whoosh_regra'), papel: [e('papel_contrato'), e('papel_2'), e('papel_3')],
    sete: pw('7').inicio_s, dun: e('dun_contrato'), as314: pw('às').inicio_s, h314a: pw('3:14').inicio_s, porta1: pw('porta.').inicio_s,
    tictac: e('tictac_relogio'), matheus: pw('Matheus').inicio_s, risada: e('risada_cetico'), achou: pw('achou').inicio_s,
    pegou: pw('Pegou').inicio_s, assinou: pw('assinou').inicio_s, termo: pw('termo').inicio_s, celular: pw('celular.').inicio_s,
    passos: e('passos_noite'), toc: [e('toc_1'), e('toc_2'), e('toc_3')], h314b: pw('3:14', 19).inicio_s, relogioW: pw('relógio').inicio_s,
    tres: pw('Três').inicio_s, naPorta: pw('na', 23).inicio_s, whooshOlho: e('whoosh_maldicao'), gelou: pw('gelou.').inicio_s,
    sua: pw('Sua').inicio_s, pops: [e('pop_a'), e('pop_b'), e('pop_c'), e('pop_d'), e('pop_icone')],
    voce: pw('Você').inicio_s, icones: [pw('comenta,').inicio_s, pw('segue,').inicio_s, pw('compartilha').inicio_s, pw('curte.').inicio_s], curteFim: pw('curte.').fim_s,
    coracao: e('coracao'), naoEra: pw('Não', 33.5).inicio_s, sil: e('silencio_1'), boom1: e('boom_1'), murros: [e('murro_1'), e('murro_2'), e('murro_3')],
    sil2: e('silencio_2'), era: pw('Era').inicio_s,
    sting: e('sting_sussurro'), fechadura: pw('fechadura').inicio_s, clique: e('trinco_click'), impediu: pw('impediu').inicio_s,
    ela: pw('Ela').inicio_s, tranco: e('macaneta_tranco'), boom: e('boom_2'), aluguel: e('whoosh_aluguel'), caro: e('acento_caro'),
    whooshExp: e('whoosh_explicacao'), voto: e('whoosh_voto'), se: pw('Se', 48).inicio_s, abria: pw('abria').inicio_s, fugia: pw('fugia?').inicio_s,
    acentoAbria: e('acento_abria'), popVoto: e('pop_voto'), tranca: e('tranca_abria'), comenta: pw('Comenta.', 51).inicio_s, passosFugia: e('passos_fugia'), slam: e('slam_comenta'),
  };
  T.pancadas = [T.boom1, ...T.murros]; // a porta treme: BOOM 1 + murros do "outro ele"
  if (RIS) { const k = RIS.v.findIndex(v => v > .5); T.risada = RIS.t0 + Math.max(0, k) / RIS.fps; }
  PL = [
    ['A1', 0, T.kaching, 'S01 GANCHO: fachada na chuva, raio no trovão'],
    ['A2', T.kaching, 2.64, 'S01 NÚMERO DIEGÉTICO: placa "R$ 1,00" brilhando (corte no KA-CHING; whoosh = punch-in)'],
    ['B1', 2.64, T.papel[0], 'S01 "ninguém passava da primeira noite": a sala vazia à noite, push até a porta'],
    ['C1', T.papel[0], T.sete, 'S02 Matheus desdobra o contrato (papel no som do papel)'],
    ['C2', T.sete, T.as314, 'S02 contrato: CLÁUSULA 7 acende no "7"; DUN = punch'],
    ['C3', T.as314, T.porta1, 'S02 a regra: "ÀS 03:14, NÃO ABRA A PORTA"'],
    ['C4', T.porta1, T.matheus, 'S02 a PORTA (parede esquerda) brilha; relógio no quadro (tic-tac)'],
    ['B2', T.matheus, T.achou, 'S02 Matheus ri (risada no master)'],
    ['B3', T.achou, T.pegou, 'S02/S03 "achou pegadinha": abana o contrato'],
    ['D1', T.pegou, T.assinou, 'S03 pega a caneta'],
    ['D2', T.assinou, T.passos, 'S03 assina sem ler + "Li e aceito" no "celular"'],
    ['E1', T.passos, T.relogioW, 'S03 madrugada: Matheus acordado no escuro'],
    ['E3', T.relogioW, T.h314b + 1.06, 'S03 relógio crava 03:14 no "3:14"'],
    ['E4', T.h314b + 1.06, 21.40, 'S03 silêncio da madrugada: ele encara a porta'],
    ['E5', 21.40, T.toc[0], 'S03/S04 push lento na porta fechada'],
    ['F0', T.toc[0], T.toc[1], 'S04 TOC 1 (master 22,04): a porta treme + maçaneta'],
    ['F1', T.toc[1], T.toc[2], 'S04 TOC 2 ("batidas"): porta + Matheus no mesmo quadro'],
    ['F2', T.toc[2], T.toc[2] + .82, 'S04 TOC 3 ("secas"): close porta/maçaneta'],
    ['F3', T.toc[2] + .82, T.whooshOlho, 'S04 "na porta": ele vai até a porta'],
    ['G1', T.whooshOlho, T.gelou, 'S05 o olho no olho mágico'],
    ['G2', T.gelou, T.sua, 'S05 "gelou"'],
    ['G3', T.sua, T.voce, 'S05 POV do olho mágico: corredor VAZIO (a voz dele chama lá fora)'],
    ['H1', T.voce, 30.56, 'S05 MALDIÇÃO (fixa): selo entra no "Você"'],
    ['H2', 30.56, T.sil, 'S05 MALDIÇÃO: cada ícone acende na palavra'],
    ['I0', T.sil, T.boom1, 'SILÊNCIO (master editado): ele colado no olho mágico, push lento'],
    ['I2', T.boom1, T.murros[0] - .07, 'BOOM 1 → REVEAL: POV, ELE MESMO lá fora ("não era um invasor")'],
    ['I3', T.murros[0] - .07, 37.9, 'S06 murros: a porta treme por dentro ("era ele mesmo")'],
    ['I4', 37.9, T.sting, 'S06 POV: "lá fora, desesperado"'],
    ['J1', T.sting, T.impediu, 'S06 a FECHADURA trancada brilha (clique no master)'],
    ['J2', T.impediu, T.tranco, 'S06 porta + fechadura + maçaneta: a mão vai pra maçaneta'],
    ['J3', T.tranco, T.sil2, 'S06 "ela impedia ELE de sair": a maçaneta não gira'],
    ['K0', T.sil2, T.boom, 'SILÊNCIO: mão na maçaneta, push lento'],
    ['K1', T.boom, T.boom + 1.5, 'S07 BOOM 2: ele vira pra câmera sorrindo'],
    ['K2', T.boom + 1.5, T.aluguel, 'S07 o sorriso (push-in lento)'],
    ['L1', T.aluguel, T.caro, 'S07 "e o aluguel de um real?": a placa brilha na chuva'],
    ['L2', T.caro, T.voto, 'S08 "saiu caro demais": o contrato assinado na mesa'],
    ['M1', T.voto, T.fugia, 'S08 VOTO: "ABRIA OU FUGIA?" + cartão 1 ABRIA'],
    ['M2', T.fugia, DUR, 'S08/S09 cartão 2 FUGIA; a tranca abre sozinha; COMENTA 1 OU 2'],
  ];
  CORTES = PL.slice(1).map(p => p[1]);
  window.__PLANOS = PL; window.__T = T;
}
const segDe = t => { const s = TS.segmentos.find(q => t >= q.start - 1e-6 && t < q.end); return s ? s.id : TS.segmentos[TS.segmentos.length - 1].id; };
const pulso = (t, t0, dur = .3) => { const a = t - t0; return a >= 0 && a < dur ? Math.sin(a / dur * Math.PI) : 0; };
const somaPulsos = (t, ts, dur = .3) => ts.reduce((s, x) => s + pulso(t, x, dur), 0);

// ---------- FACHADA (estabelecimento: fora da sala, mesma convenção +z → −z) ----------
const FX0 = 60, PW = 9, PH = 15.75, PD = 6;
const fachada = new THREE.Group(); fachada.position.set(FX0, 0, 0); scene.add(fachada);
function texJanelas(acesa) {
  return ctex(512, 896, g => {
    g.fillStyle = '#6d6f86'; g.fillRect(0, 0, 512, 896);
    g.strokeStyle = 'rgba(30,30,50,.35)'; g.lineWidth = 3; for (let y = 0; y < 896; y += 56) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const x = 46 + c * 112, y = 60 + r * 134, on = acesa && r === 2 && c === 1;
      g.fillStyle = on ? '#ffd27a' : (hash(r * 7 + c + (acesa ? 0 : 50)) > .78 ? '#3a4a7a' : '#1b2240'); g.fillRect(x, y, 76, 96);
      g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(x, y, 76, 96); g.lineWidth = 4; g.beginPath(); g.moveTo(x + 38, y); g.lineTo(x + 38, y + 96); g.stroke();
    }
    g.fillStyle = '#2a2233'; g.fillRect(200, 840, 112, 56); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(200, 840, 112, 56);
  });
}
const matLado = M(0x4f5169, .9);
const predio = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, PD), [matLado, matLado, matLado, matLado, new THREE.MeshStandardMaterial({ map: texJanelas(true), roughness: .9 }), matLado]);
predio.position.set(0, PH / 2, 0); predio.castShadow = true; fachada.add(predio); outline(predio, .08);
for (const [x, w, h, c] of [[-9.6, 9, 11.5, 0x45486a], [9.2, 8, 13.2, 0x50557a]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, PD), [M(c), M(c), M(c), M(c), new THREE.MeshStandardMaterial({ map: texJanelas(false), color: c, roughness: .9 }), M(c)]);
  m.position.set(x, h / 2, -.6); fachada.add(m); outline(m, .08);
}
const rua = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), new THREE.MeshStandardMaterial({ color: 0x262b40, roughness: .25, metalness: .2 })); rua.rotation.x = -Math.PI / 2; rua.position.set(0, .01, 10); fachada.add(rua);
box(fachada, 40, .3, 3.2, M(0x8a8ea8, .8), 0, .15, 4.6, .04);
const poste = new THREE.Group(); poste.position.set(3.6, 0, 5.4); fachada.add(poste);
cyl(poste, .09, .12, 6.2, M(0x2b3044, .6), 0, 3.1, 0); const lampada = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc860, emissiveIntensity: 2 })); lampada.position.set(0, 6.3, 0); poste.add(lampada);
const luzPoste = new THREE.PointLight(0xffc27a, 0, 22, 1.4); luzPoste.position.set(FX0 + 3.6, 6.0, 5.6); scene.add(luzPoste);
const luzJanela = new THREE.PointLight(0xffc27a, 0, 7, 1.6); luzJanela.position.set(FX0 - 1.05, 9.1, 4.2); scene.add(luzJanela);
export const JANELA = { x: FX0 + (196 / 512 * PW - PW / 2), y: (1 - 376 / 896) * PH, z: PD / 2 + .02 };
const texPlaca = ctex(512, 400, g => {
  g.fillStyle = '#fff6df'; rr(g, 10, 10, 492, 380, 26); g.fill(); g.strokeStyle = INK; g.lineWidth = 14; g.stroke();
  g.fillStyle = INK; g.font = '900 78px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALUGA-SE', 256, 92);
  g.lineWidth = 16; g.strokeStyle = INK; g.font = '900 150px Arial'; g.strokeText('R$ 1,00', 256, 246); g.fillStyle = '#e0262f'; g.fillText('R$ 1,00', 256, 246);
  g.fillStyle = '#5a5a6a'; g.font = '700 36px Arial'; g.fillText('tratar aqui', 256, 352);
  g.fillStyle = 'rgba(160,160,170,.8)'; g.fillRect(200, 0, 112, 26);
});
const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .98), new THREE.MeshStandardMaterial({ map: texPlaca, emissive: 0xffffff, emissiveMap: texPlaca, emissiveIntensity: .55, roughness: .9 }));
placa.position.set(JANELA.x - FX0, JANELA.y - .25, JANELA.z); placa.rotation.z = -.04; fachada.add(placa);

// ---------- BRILHO ("objeto que brilha"): halo aditivo ATRÁS/na frente rasante do objeto, nunca na frente de rosto ----------
const texHalo = ctex(256, 256, g => { const gr = g.createRadialGradient(128, 128, 6, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const HALOS = {};
function halo(nome, pos, tam, cor, intens) {
  let s = HALOS[nome];
  if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color: cor, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); scene.add(s); HALOS[nome] = s; }
  s.visible = intens > .01; s.position.copy(pos); s.scale.set(tam, tam, 1); s.material.opacity = clamp(intens, 0, 1); s.material.color.set(cor);
}
const brilhosTela = []; // brilhinhos 2D (estrelinhas de 4 pontas) em volta do objeto que brilha
function brilhos(t, pos, raioTela, intens, semente = 0) {
  if (intens < .05) return; const [px, py] = proj(pos);
  brilhosTela.push(() => { hx.save(); hx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const a = semente + i * 1.256 + t * .6, ph = frac(t * .9 + hash(i + semente)), r = raioTela * (.75 + .35 * hash(i * 3 + semente)), s = W * .018 * Math.sin(ph * Math.PI) * intens;
      if (s < .5) continue; const x = px + Math.cos(a) * r, y = py + Math.sin(a) * r * .8;
      hx.fillStyle = `rgba(255,236,160,${.9 * intens})`; hx.beginPath(); hx.moveTo(x, y - s * 2.2); hx.lineTo(x + s * .45, y - s * .45); hx.lineTo(x + s * 2.2, y); hx.lineTo(x + s * .45, y + s * .45); hx.lineTo(x, y + s * 2.2); hx.lineTo(x - s * .45, y + s * .45); hx.lineTo(x - s * 2.2, y); hx.lineTo(x - s * .45, y - s * .45); hx.closePath(); hx.fill(); }
    hx.restore(); });
}

// ---------- CONTRATO (prop 3D: segurado com a mão sobre a borda; depois da assinatura fica na mesa) ----------
const CTW = 512, CTH = 700, CT_W = 1.15, CT_H = CT_W * CTH / CTW;
const ctCv = document.createElement('canvas'); ctCv.width = CTW; ctCv.height = CTH; const ctG = ctCv.getContext('2d');
const ctTex = new THREE.CanvasTexture(ctCv); ctTex.colorSpace = THREE.SRGBColorSpace; ctTex.anisotropy = 8;
const contrato = new THREE.Mesh(new THREE.PlaneGeometry(CT_W, CT_H), new THREE.MeshStandardMaterial({ map: ctTex, emissive: 0xffffff, emissiveMap: ctTex, emissiveIntensity: .7, roughness: .9, side: THREE.DoubleSide }));
roomGroup.add(contrato);
const RABISCO = s => [140 + 250 * s, 652 - 16 * Math.sin(s * 26) - 7 * Math.sin(s * 9 + 1)];
const CT_PRECO = [256, 205], CT_CLAUS = [256, 470], CT_CHECK = [86, 574];
let ctKey = '';
function desenhaContrato(dest, ass, check, precoQuente = 0) {
  const k = `${Math.round(dest * 40)}|${Math.round(ass * 300)}|${check ? 1 : 0}|${Math.round(precoQuente * 20)}`; if (k === ctKey) return; ctKey = k;
  const g = ctG; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CTW, CTH);
  g.fillStyle = '#fffaf0'; rr(g, 8, 8, CTW - 16, CTH - 16, 18); g.fill(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 40px Arial'; g.fillText('CONTRATO DE ALUGUEL', 256, 62);
  g.fillStyle = 'rgba(40,45,70,.28)'; for (const [y, w] of [[104, 380], [124, 330]]) g.fillRect(256 - w / 2, y, w, 9);
  g.font = '800 30px Arial'; g.fillStyle = '#3a3f55'; g.fillText('ALUGUEL MENSAL', 256, 156);
  if (precoQuente > 0) { g.fillStyle = `rgba(255,60,60,${.3 * precoQuente})`; rr(g, 40, 168, 432, 120, 18); g.fill(); }
  g.lineWidth = 12; g.strokeStyle = INK; g.font = '900 104px Arial'; g.strokeText('R$ 1,00', CT_PRECO[0], CT_PRECO[1] + 22); g.fillStyle = '#e0262f'; g.fillText('R$ 1,00', CT_PRECO[0], CT_PRECO[1] + 22);
  g.fillStyle = 'rgba(40,45,70,.25)'; for (let i = 0; i < 4; i++) g.fillRect(56, 296 + i * 22, i === 3 ? 260 : 400, 9);
  const d = clamp(dest, 0, 1);
  if (d > 0) { g.fillStyle = `rgba(255,214,0,${.85 * d})`; rr(g, 34, 404, 444, 130, 14); g.fill(); }
  g.fillStyle = d > .5 ? '#c0101a' : '#3a3f55'; g.font = '900 34px Arial'; g.fillText('CLÁUSULA 7:', 256, 432);
  g.font = `900 ${32 + 4 * d}px Arial`; g.fillStyle = d > .5 ? '#c0101a' : '#3a3f55'; g.fillText('ÀS 03:14, NUNCA', 256, 474); g.fillText('ABRA A PORTA.', 256, 512);
  g.strokeStyle = INK; g.lineWidth = 7; g.fillStyle = '#ffffff'; rr(g, CT_CHECK[0] - 22, CT_CHECK[1] - 22, 44, 44, 8); g.fill(); g.stroke();
  if (check) { g.strokeStyle = '#1a9e3a'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(CT_CHECK[0] - 14, CT_CHECK[1]); g.lineTo(CT_CHECK[0] - 3, CT_CHECK[1] + 12); g.lineTo(CT_CHECK[0] + 20, CT_CHECK[1] - 18); g.stroke(); }
  g.fillStyle = INK; g.font = '800 32px Arial'; g.textAlign = 'left'; g.fillText('Li e aceito os termos', 126, CT_CHECK[1] + 2); g.textAlign = 'center';
  g.strokeStyle = '#3a3f55'; g.lineWidth = 4; g.beginPath(); g.moveTo(120, 668); g.lineTo(420, 668); g.stroke();
  g.fillStyle = '#6a6f85'; g.font = '700 20px Arial'; g.fillText('assinatura do inquilino', 270, 686);
  if (ass > 0) { g.strokeStyle = '#2457c5'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); const n = Math.max(2, Math.round(ass * 60)); for (let i = 0; i <= n; i++) { const [x, y] = RABISCO(ass * i / n); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  ctTex.needsUpdate = true;
}
const ctMundo = (a, b) => contrato.localToWorld(V((a / CTW - .5) * CT_W, (.5 - b / CTH) * CT_H, 0));
function seguraContrato(p, abre = 1) { // papel COLADO na mão (borda do papel sob a mão desenhada); abre = desdobrando (0→1)
  const [mx, my] = p.mao, hw = canvasMundo(p, mx, my), dir = canvasMundo(p, mx + 64, my).sub(hw).normalize(), ry = p.mesh.rotation.y;
  const nrm = V(Math.sin(ry), 0, Math.cos(ry));
  contrato.visible = true; contrato.rotation.set(0, ry, 0); contrato.scale.set(1, Math.max(.18, abre), 1);
  contrato.position.copy(hw).addScaledVector(dir, CT_W / 2 - .09).addScaledVector(nrm, -.03); contrato.position.y += .12 * abre; contrato.updateMatrixWorld();
  return { mao: hw, sobreposicao: CT_W / 2 - Math.abs(hw.clone().sub(contrato.position).dot(dir)) };
}
// depois de assinar: o contrato fica DEITADO na mesa de centro (mesmo papel, mesma assinatura) — worldState
const MESA_CT = V(4.62, 1.07, 1.66);
function contratoNaMesa() { contrato.visible = true; contrato.scale.set(1, 1, 1); contrato.position.copy(MESA_CT); contrato.rotation.set(-Math.PI / 2, 0, -.2 + .06); contrato.updateMatrixWorld(); }

// ---------- RELÓGIO DE PAREDE (perto da porta) ----------
export const REL = { x: -8.0, y: 6.4, r: .55 };
const rlCv = document.createElement('canvas'); rlCv.width = rlCv.height = 256; const rlG = rlCv.getContext('2d');
const rlTex = new THREE.CanvasTexture(rlCv); rlTex.colorSpace = THREE.SRGBColorSpace;
const relogioParede = new THREE.Group(); relogioParede.position.set(REL.x, REL.y, -7.15); sala.add(relogioParede);
const aro = new THREE.Mesh(new THREE.CylinderGeometry(REL.r + .08, REL.r + .08, .14, 40), M(0x8a4a1e, .6)); aro.rotation.x = Math.PI / 2; relogioParede.add(aro); outline(aro, .03);
const mostrador = new THREE.Mesh(new THREE.CircleGeometry(REL.r, 40), new THREE.MeshStandardMaterial({ map: rlTex, emissive: 0xffffff, emissiveMap: rlTex, emissiveIntensity: .6 })); mostrador.position.z = .08; relogioParede.add(mostrador);
let rlKey = '';
const hhmm = seg => { const m = Math.floor(seg / 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
function desenhaRelogio(seg) {
  const k = Math.round(seg * 60); if (k === rlKey) return; rlKey = k;
  const g = rlG; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 256); g.translate(128, 128);
  g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(Math.sin(a) * 96, -Math.cos(a) * 96); g.lineTo(Math.sin(a) * 112, -Math.cos(a) * 112); g.stroke(); }
  g.fillStyle = INK; g.font = '900 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['12', 0, -74], ['3', 76, 0], ['6', 0, 76], ['9', -76, 0]].forEach(([s, x, y]) => g.fillText(s, x, y));
  g.fillStyle = '#1b1b22'; g.beginPath(); g.roundRect(-50, 20, 100, 40, 8); g.fill(); g.fillStyle = '#ff3b3b'; g.font = '900 32px monospace'; g.fillText(hhmm(seg), 0, 41);
  const s0 = Math.floor(seg), fr = seg - s0, tic = s0 - 1 + (fr < .12 ? back(fr / .12) : 1), mn = Math.floor(seg / 60);
  const ang = v => v * Math.PI * 2, mao = (a, len, lw, cor) => { g.strokeStyle = cor; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(-Math.sin(a) * 14, Math.cos(a) * 14); g.lineTo(Math.sin(a) * len, -Math.cos(a) * len); g.stroke(); };
  mao(ang((mn / 60 % 12) / 12), 58, 13, INK); mao(ang((mn % 60) / 60), 88, 9, INK); mao(ang(((tic % 60) + 60) % 60 / 60), 96, 4, '#e0262f');
  g.fillStyle = '#e0262f'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); rlTex.needsUpdate = true;
}
// noite da assinatura (20:14…) até a madrugada; 03:13:5x → 03:14:00 EXATAMENTE quando a voz diz "3:14" (2ª vez)
const relogioSeg = t => t < T.passos ? 20 * 3600 + 14 * 60 + 30 + t : 3 * 3600 + 14 * 60 + (t - T.h314b);

// ---------- PORTA: olho mágico + fechadura (trinco) — a porta NUNCA abre neste episódio ----------
const OLHO = V(-11.29, 3.66, -1.0);
const olhoMagico = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .06, 20), new THREE.MeshStandardMaterial({ color: 0xe8c35a, emissive: 0x332200, roughness: .3 }));
olhoMagico.rotation.z = Math.PI / 2; olhoMagico.position.copy(OLHO); sala.add(olhoMagico); outline(olhoMagico, .025);
const olhoVidro = new THREE.Mesh(new THREE.CircleGeometry(.055, 18), new THREE.MeshBasicMaterial({ color: 0x0c1020 })); olhoVidro.rotation.y = Math.PI / 2; olhoVidro.position.set(-11.255, 3.66, -1.0); sala.add(olhoVidro);
// trinco (fechadura) acima da maçaneta, na porta (mesmo pivô da porta: treme junto)
const trinco = new THREE.Group(); trinco.position.set(.1, 3.35, MACANETA.zLocal); portaPivo.add(trinco);
const espelho = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .05, 28), M(0xd9b44a, .35)); espelho.rotation.z = Math.PI / 2; trinco.add(espelho); outline(espelho, .02);
const miolo = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .07, 20), M(0xb08a2a, .3)); miolo.rotation.z = Math.PI / 2; miolo.position.x = .03; trinco.add(miolo);
const trincoGira = new THREE.Group(); trincoGira.position.x = .06; trinco.add(trincoGira);
box(trincoGira, .07, .07, .28, M(0xc9a23a, .3), .02, 0, 0, .015); // borboleta: deitada = TRANCADA, em pé = aberta
const TRINCO_W = () => { const v = V(); trinco.getWorldPosition(v); return v; };
const PORTA_C = V(-11.3, 3.2, -1.3);
function portaEstado(t) { // tremor da porta FECHADA nas batidas/pancadas do master; maçaneta sacode no tranco; trinco abre no fim
  let ang = 0;
  let mac = 0;
  for (const [t0, a0] of [[T.toc[0], .045], [T.toc[1], .055], [T.toc[2], .07], [T.boom1, .07], ...T.murros.map(p => [p, .045])]) { const a = t - t0; if (a >= 0 && a < .45) { ang += a0 * Math.sin(a * 62) * Math.exp(-a * 10); mac += a0 * 5 * Math.sin(a * 48) * Math.exp(-a * 9); } }
  const at = t - T.tranco; if (at >= 0 && at < 1.5) mac += .32 * Math.sin(at * 34) * Math.exp(-at * 2.2);
  if (at >= 0 && at < .5) ang += .012 * Math.sin(at * 50) * Math.exp(-at * 8);
  const ac = t - T.clique; let tr = 0; if (ac >= 0 && ac < .6) tr = .5 * Math.sin(ac * 30) * Math.exp(-ac * 7); // tenta girar e VOLTA (trancada)
  const ab = t - T.tranca; if (ab >= 0) tr = Math.PI / 2 * clamp(back(ab / .16), 0, 1.15);
  return { ang, mac, trinco: tr, trancada: ab < 0 };
}

// ---------- LEGENDA: 1 palavra por vez, sem caixa/fundo, no tempo da fala do master ----------
function legenda(t) {
  const P = TS.palavras; let i = -1;
  for (let k = 0; k < P.length; k++) { const nx = P[k + 1], fim = Math.min(P[k].fim_s + .2, nx ? nx.inicio_s : 1e9); if (t >= P[k].inicio_s && t < fim) { i = k; break; } }
  if (i < 0) return null;
  const p = P[i], txt = p.palavra.toUpperCase().replace(/[.,!?:]+$/, ''), age = t - p.inicio_s;
  const pop = 1 + .18 * Math.exp(-age * 14) * Math.cos(age * 20), chave = CHAVES.has(norm(p.palavra).replace(/:$/, ''));
  let fs = W * .13; hx.save(); hx.font = `900 ${fs}px Arial`; let tw = hx.measureText(txt).width; if (tw > W * .7) { fs *= W * .7 / tw; hx.font = `900 ${fs}px Arial`; tw = hx.measureText(txt).width; }
  const cx = W * (SAFE.l + SAFE.r) / 2, cy = H * LEG_Y;
  hx.translate(cx, cy); hx.scale(pop, pop); hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.lineJoin = 'round';
  hx.lineWidth = fs * .24; hx.strokeStyle = INK; hx.strokeText(txt, 0, 0); hx.fillStyle = chave ? '#FFD23F' : '#ffffff'; hx.fillText(txt, 0, 0); hx.restore();
  return { ativa: { palavra: p.palavra, inicio_s: p.inicio_s, seg: p.seg }, txt, seg: p.seg, palavras_na_tela: 1, caixa_de_fundo: false,
    caixa: [(cx - tw / 2 * pop) / W, (cy - fs * .6 * pop) / H, (cx + tw / 2 * pop) / W, (cy + fs * .6 * pop) / H] };
}
for (const w of ['apê', 'luxo', 'matheus', 'risada', 'pegadinha', 'caneta', 'madrugada', 'relógio', 'batidas', 'olho', 'mágico', 'gelou', 'voz', 'nome',
  'ele', 'mesmo', 'desesperado', 'fechadura', 'trancada', 'sair', 'aluguel', 'caro', 'abria', 'fugia', 'cláusula', '7', 'nunca', 'contrato']) CHAVES.add(w);

// ---------- HUD: chuva, raio, mão com caneta ----------
let CHUVA_N = 0; // QA: quantas vezes a chuva foi desenhada neste quadro (só pode na fachada)
function chuva(t, dens = 1, alpha = .5) {
  CHUVA_N++; hx.save(); hx.strokeStyle = `rgba(205,220,255,${alpha})`; hx.lineWidth = Math.max(1.2, W * .0035); hx.lineCap = 'round';
  const n = Math.round(110 * dens);
  for (let i = 0; i < n; i++) { const sp = 1.5 + hash(i) * .9, x0 = hash(i * 3.1 + 2) * W * 1.25, y = ((hash(i * 7.7) + t * sp) % 1) * H * 1.15 - H * .1, len = H * (.035 + hash(i * 1.9) * .03);
    hx.beginPath(); hx.moveTo(x0 - y * .14, y); hx.lineTo(x0 - (y + len) * .14, y + len); hx.stroke(); }
  hx.restore();
}
function raio(a) {
  if (a < 0 || a > .3) return; hx.save(); hx.globalAlpha = a < .08 || (a > .16 && a < .24) ? 1 : .35; hx.lineJoin = 'round';
  const pts = [[.72, 0], [.64, .06], [.7, .08], [.6, .15], [.66, .16], [.55, .25]];
  for (const [lw, c] of [[W * .03, 'rgba(160,190,255,.6)'], [W * .012, '#ffffff']]) { hx.strokeStyle = c; hx.lineWidth = lw; hx.beginPath(); pts.forEach(([x, y], i) => i ? hx.lineTo(x * W, y * H) : hx.moveTo(x * W, y * H)); hx.stroke(); }
  hx.restore();
}
function maoCaneta(tip) { // mão (canhota) com caneta: a PONTA fica exatamente no ponto do papel
  const [px, py] = proj(tip), s = W / 540, hx0 = px - 64 * s, hy0 = py + 74 * s, ln = (a, b, c, d) => { hx.beginPath(); hx.moveTo(a, b); hx.lineTo(c, d); hx.stroke(); };
  hx.save(); hx.lineCap = 'round';
  hx.strokeStyle = INK; hx.lineWidth = 64 * s; ln(hx0, hy0, -W * .2, H * 1.1); hx.strokeStyle = amigo.cfg.pele; hx.lineWidth = 48 * s; ln(hx0, hy0, -W * .2, H * 1.1);
  hx.strokeStyle = INK; hx.lineWidth = 17 * s; ln(px, py, hx0 + 18 * s, hy0 - 30 * s); hx.strokeStyle = '#2457c5'; hx.lineWidth = 9 * s; ln(px + 2 * s, py - 2 * s, hx0 + 18 * s, hy0 - 30 * s);
  hx.fillStyle = amigo.cfg.pele; hx.strokeStyle = INK; hx.lineWidth = 8 * s; hx.beginPath(); hx.arc(hx0, hy0, 34 * s, 0, 7); hx.fill(); hx.stroke();
  hx.lineWidth = 6 * s; for (const k of [-1, 0, 1]) ln(hx0 + 8 * s, hy0 - 8 * s + k * 10 * s, hx0 + 26 * s, hy0 - 14 * s + k * 10 * s);
  hx.restore();
}

// ---------- POV DO OLHO MÁGICO (2D, mesmo traço): lente olho-de-peixe, corredor; o "outro ele" é o MESMO personagem ----------
const mFora = personagem({ ...amigo.cfg }); mFora.mesh.visible = mFora.sh.visible = false; // só desenhado na lente (nunca na sala)
const LENTE = () => ({ cx: W / 2, cy: H * .43, r: W * .47 });
function olhoPeixe(L, x, y, k = .28) { const dx = (x - L.cx) / L.r, dy = (y - L.cy) / L.r, r2 = dx * dx + dy * dy, f = 1 / (1 + k * r2); return [L.cx + dx * f * L.r, L.cy + dy * f * L.r]; }
function polyPeixe(L, pts, fill, stroke, lw) { // polígono com arestas subdivididas e deformadas (barril)
  hx.beginPath(); let first = true;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length];
    for (let s = 0; s < 12; s++) { const u = s / 12, [x, y] = olhoPeixe(L, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); first ? hx.moveTo(x, y) : hx.lineTo(x, y); first = false; } }
  hx.closePath(); if (fill) { hx.fillStyle = fill; hx.fill(); } if (stroke) { hx.strokeStyle = stroke; hx.lineWidth = lw; hx.lineJoin = 'round'; hx.stroke(); }
}
let POV_LUZ = null;
const hudPovLuz = t => clamp(.55 + .25 * Math.sin(t * 7.3) * Math.sin(t * 3.1) - .5 * (pulso(t, T.pops[1], .25) + pulso(t, T.pops[2], .25)), .15, 1);
function povOlhoMagico(t, fora) { // fora = null (corredor vazio) ou { a: idade da aparição, bate: intensidade das pancadas }
  const L0 = LENTE(), tp = t - (fora ? T.pancadas[0] : T.sua); // olho colado na lente: tremor de mão + respiração + zoom lento (nunca quadro parado)
  const L = { cx: L0.cx + W * (.007 * Math.sin(t * 1.9) + .003 * Math.sin(t * 5.3)), cy: L0.cy + H * (.004 * Math.sin(t * 2.4 + 1) + .002 * Math.sin(t * 6.1)), r: L0.r * (1 + .035 * sm(0, 2.2, tp) + .006 * Math.sin(t * 3.1)) }, { cx, cy, r } = L, R = r * 1.25;
  hx.save(); hx.fillStyle = '#050608'; hx.fillRect(0, 0, W, H);
  hx.beginPath(); hx.arc(cx, cy, r, 0, 7); hx.clip();
  const lz = hudPovLuz(t); // lâmpada do corredor falhando (apaga nos pops do master)
  const vx = cx, vy = cy - r * .08, fw = r * .34, fh = r * .5; // fundo do corredor (ponto de fuga)
  const corP = (c, k) => { const m = c.match(/\w\w/g).map(h => parseInt(h, 16) * k); return `rgb(${m.map(v => Math.round(clamp(v, 0, 255))).join(',')})`; };
  polyPeixe(L, [[cx - R, cy - R], [cx + R, cy - R], [vx + fw, vy - fh], [vx - fw, vy - fh]], corP('3a3550', lz)); // teto
  polyPeixe(L, [[cx - R, cy + R], [cx + R, cy + R], [vx + fw, vy + fh], [vx - fw, vy + fh]], corP('5a4636', lz)); // piso
  polyPeixe(L, [[cx - R, cy - R], [vx - fw, vy - fh], [vx - fw, vy + fh], [cx - R, cy + R]], corP('8a7a5a', lz)); // parede esq.
  polyPeixe(L, [[cx + R, cy - R], [vx + fw, vy - fh], [vx + fw, vy + fh], [cx + R, cy + R]], corP('7d6e52', lz)); // parede dir.
  polyPeixe(L, [[vx - fw, vy - fh], [vx + fw, vy - fh], [vx + fw, vy + fh], [vx - fw, vy + fh]], corP('2a2433', lz), INK, W * .008); // fundo escuro
  for (const s of [-1, 1]) { // portas dos vizinhos (perspectiva)
    const x0 = s < 0 ? cx - R * .82 : cx + R * .82, x1 = s < 0 ? vx - fw * 1.4 : vx + fw * 1.4;
    polyPeixe(L, [[x0, cy - R * .35], [x1, vy - fh * .55], [x1, vy + fh * .95], [x0, cy + R * .78]], corP('6b3f22', lz), INK, W * .008);
  }
  for (let i = 0; i < 5; i++) { const k = i / 5; polyPeixe(L, [[lerp(cx - R, vx - fw, k), lerp(cy + R, vy + fh, k)], [lerp(cx + R, vx + fw, k), lerp(cy + R, vy + fh, k)]], null, 'rgba(20,10,5,.35)', W * .004); }
  const [lx, ly] = olhoPeixe(L, vx, vy - fh * 1.3), gl = hx.createRadialGradient(lx, ly, 2, lx, ly, r * .9); // lâmpada do teto
  gl.addColorStop(0, `rgba(255,230,170,${.55 * lz})`); gl.addColorStop(1, 'rgba(255,230,170,0)'); hx.fillStyle = gl; hx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  hx.fillStyle = `rgba(255,240,200,${lz})`; hx.strokeStyle = INK; hx.lineWidth = W * .006; hx.beginPath(); hx.ellipse(lx, ly, r * .09, r * .035, 0, 0, 7); hx.fill(); hx.stroke();
  if (fora) { // ELE MESMO do outro lado: rosto colado na lente (escorço do olho-de-peixe = cabeça grande), batendo com as mãos
    const a = fora.a, ent = ease(sm(0, .12, a)), bat = fora.bate;
    desenhaPersonagem(mFora, t, { pose: 'shock', expr: 'desespero', trem: 1 + 2 * bat, look: 0, roupa: 'dia' });
    const esc = r * 2.0 / CW * (.85 + .15 * ent) * (1 + .05 * bat), sx = cx + Math.sin(t * 17) * W * .008 * (1 + 3 * bat), sy = cy + r * 1.35 + (1 - ent) * r * .9 + Math.sin(t * 23) * W * .006 * bat;
    hx.save(); hx.translate(sx, sy); hx.scale(esc * 1.1, esc); hx.drawImage(mFora.cv, -CW / 2, -CH * .86); hx.restore();
    const emb = .25 + .2 * Math.sin(t * 5); hx.fillStyle = `rgba(230,240,255,${emb * ent})`; hx.beginPath(); hx.ellipse(cx, cy + r * .2, r * .42, r * .16, 0, 0, 7); hx.fill(); // vidro embaçando com a respiração
  }
  const vg = hx.createRadialGradient(cx, cy, r * .45, cx, cy, r); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.85)'); hx.fillStyle = vg; hx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  hx.strokeStyle = 'rgba(255,255,255,.35)'; hx.lineWidth = W * .012; hx.beginPath(); hx.arc(cx - r * .1, cy - r * .1, r * .78, Math.PI * 1.1, Math.PI * 1.35); hx.stroke(); // reflexo do vidro
  hx.restore();
  hx.save(); hx.strokeStyle = '#b8902e'; hx.lineWidth = W * .03; hx.beginPath(); hx.arc(cx, cy, r + W * .012, 0, 7); hx.stroke();
  hx.strokeStyle = INK; hx.lineWidth = W * .012; hx.beginPath(); hx.arc(cx, cy, r + W * .03, 0, 7); hx.stroke(); hx.beginPath(); hx.arc(cx, cy, r, 0, 7); hx.stroke(); hx.restore();
}

// ---------- CTA 1: MALDIÇÃO (fixa) — selo com ícones que acendem na palavra falada ----------
const ROT_ICONE27 = ['COMENTA', 'SEGUE', 'COMPARTILHA', 'CURTE'];
function seloMaldicao27(t, ctx) {
  const a = t - (T.voce - .06); if (a < 0 || t > T.sil + .4) return;
  const sai = sm(T.sil + .05, T.sil + .4, t);
  const x0 = W * (SAFE.l + .02), x1 = W * (SAFE.r - .02), y0 = H * (SAFE.t + .012), h = H * .17, cx = (x0 + x1) / 2, cy = y0 + h / 2;
  const pop = Math.min(back(a / .24), 1.06) * (1 - sai) * (1 + .05 * pulso(t, T.pops[3], .25)), rot = -.04 + .05 * Math.exp(-a * 5) * Math.sin(a * 22) + Math.sin(t * 2.1) * .006;
  if (pop < .01) return;
  hx.save(); hx.translate(cx, cy); hx.rotate(rot); hx.scale(pop * .94, pop * .94); hx.translate(-cx, -cy);
  hx.fillStyle = 'rgba(0,0,0,.42)'; rr(hx, x0 + 6, y0 + 9, x1 - x0, h, W * .045); hx.fill();
  hx.fillStyle = '#6e0f24'; hx.strokeStyle = INK; hx.lineWidth = W * .014; rr(hx, x0, y0, x1 - x0, h, W * .045); hx.fill(); hx.stroke();
  hx.strokeStyle = '#FFC400'; hx.lineWidth = W * .006; hx.setLineDash([W * .02, W * .012]); rr(hx, x0 + W * .018, y0 + W * .018, x1 - x0 - W * .036, h - W * .036, W * .03); hx.stroke(); hx.setLineDash([]);
  hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.lineJoin = 'round'; hx.font = `900 ${W * .052}px Arial`; hx.lineWidth = W * .013; hx.strokeStyle = INK;
  hx.strokeText('MALDIÇÃO', cx, y0 + h * .2); hx.fillStyle = '#FFC400'; hx.fillText('MALDIÇÃO', cx, y0 + h * .2);
  const n = 4, sw = (x1 - x0) / n, sy = y0 + h * .55, sz = Math.min(sw * .33, h * .25), tq = T.icones[3];
  const quica = t >= tq ? .14 * Math.exp(-(t - tq) * 4) * Math.abs(Math.sin((t - tq) * 14)) : 0;
  for (let i = 0; i < n; i++) {
    const sx = x0 + (i + .5) * sw, ti = T.icones[i], ai = t - ti, ativo = ai >= 0 && t < (T.icones[i + 1] ?? T.curteFim + .25);
    if (ai < 0) { hx.strokeStyle = 'rgba(255,255,255,.35)'; hx.lineWidth = W * .006; hx.setLineDash([W * .012, W * .01]); hx.beginPath(); hx.arc(sx, sy, sz * .8, 0, 7); hx.stroke(); hx.setLineDash([]); continue; }
    const sc = back(ai / .2) * (ativo ? 1.14 + .04 * Math.sin(t * 16) : 1) * (1 + quica), fl = Math.sin(t * 3.2 + i * 1.3) * H * .0035;
    hx.save(); hx.translate(sx, sy + fl);
    if (ativo) { hx.fillStyle = 'rgba(255,196,0,.9)'; hx.beginPath(); hx.arc(0, 0, sz * .98 * sc, 0, 7); hx.fill(); }
    hx.scale(sc, sc); icone(i, sz); hx.restore();
    hx.font = `900 ${W * .026}px Arial`; hx.lineWidth = W * .008; hx.strokeStyle = INK; hx.strokeText(ROT_ICONE27[i], sx, y0 + h * .88); hx.fillStyle = ativo ? '#FFC400' : '#ffffff'; hx.fillText(ROT_ICONE27[i], sx, y0 + h * .88);
  }
  hx.restore();
  ctx.seloBase = (y0 + h) / H;
  ctx.selo = { icones: T.icones.map(ti => t >= ti), ativo: T.icones.findIndex((ti, i) => t >= ti && t < (T.icones[i + 1] ?? T.curteFim + .25)) };
}

// ---------- CTA 2: VOTO "ABRIA OU FUGIA?" → cartões 1 ABRIA / 2 FUGIA → "COMENTA 1 OU 2" (nunca junto com a pergunta) ----------
function iconePortaAberta(cx, cy, s) {
  hx.save(); hx.translate(cx, cy); hx.lineJoin = 'round'; hx.strokeStyle = INK; hx.lineWidth = s * .12;
  hx.fillStyle = '#ffe9a6'; rr(hx, -s * .5, -s * .8, s * 1.0, s * 1.6, s * .08); hx.fill(); hx.stroke(); // vão aceso
  hx.fillStyle = '#b9784a'; hx.beginPath(); hx.moveTo(-s * .5, -s * .8); hx.lineTo(s * .15, -s * .62); hx.lineTo(s * .15, s * .98); hx.lineTo(-s * .5, s * .8); hx.closePath(); hx.fill(); hx.stroke();
  hx.fillStyle = '#e8c35a'; hx.beginPath(); hx.arc(0, s * .1, s * .09, 0, 7); hx.fill(); hx.stroke(); hx.restore();
}
function iconeFuga(cx, cy, s) { // bonequinho correndo (placa de saída), traço grosso
  hx.save(); hx.translate(cx, cy); hx.lineCap = 'round'; hx.lineJoin = 'round';
  const tr = (w, c) => { hx.strokeStyle = c; hx.lineWidth = w; hx.beginPath(); hx.moveTo(s * .05, -s * .35); hx.lineTo(-s * .12, s * .2); hx.moveTo(s * .05, -s * .2); hx.lineTo(s * .45, -s * .05); hx.moveTo(s * .05, -s * .2); hx.lineTo(-s * .4, -s * .32);
    hx.moveTo(-s * .12, s * .2); hx.lineTo(s * .3, s * .5); hx.lineTo(s * .38, s * .85); hx.moveTo(-s * .12, s * .2); hx.lineTo(-s * .45, s * .45); hx.lineTo(-s * .75, s * .4); hx.stroke(); };
  tr(s * .34, INK); tr(s * .2, '#ffffff');
  hx.fillStyle = '#ffffff'; hx.strokeStyle = INK; hx.lineWidth = s * .1; hx.beginPath(); hx.arc(s * .2, -s * .62, s * .2, 0, 7); hx.fill(); hx.stroke(); hx.restore();
}
function votoLayout27() { const x0 = W * (SAFE.l + .06), x1 = W * (SAFE.r - .06), gap = W * .04, cw = (x1 - x0 - gap) / 2, by = H * (SAFE.t + .006), bh = H * .075, cy = by + bh + H * .018, chh = H * .16; return { x0, x1, gap, cw, by, bh, cy, chh }; }
function votoHUD27(t, ctx) {
  if (t < T.voto) return;
  const L = votoLayout27(), mx = (L.x0 + L.x1) / 2, fech = t >= T.comenta;
  if (!fech) {
    const a = t - T.voto, sai = sm(T.comenta - .14, T.comenta, t), k = Math.min(back(a / .25), 1.04) * (1 - sai) * (1 + .025 * Math.sin(t * 7));
    if (k > .01) { hx.save(); hx.translate(mx, L.by + L.bh / 2); hx.rotate(-.03); hx.scale(k * .95, k * .95); hx.translate(-mx, -(L.by + L.bh / 2));
      faixaTexto(L, [['ABRIA', '#5aa0ff'], ['OU', '#ffffff'], ['FUGIA?', '#ff6a4d']], [a, a - .08, a - .16], '#1a1f33'); hx.restore(); }
  } else {
    const a = t - T.comenta, k = Math.min(back(a / .2), 1.04) * (1 + .03 * Math.sin(t * 10) + .08 * pulso(t, T.slam, .22));
    hx.save(); hx.translate(mx, L.by + L.bh / 2); hx.rotate(-.04); hx.scale(k * .95, k * .95); hx.translate(-mx, -(L.by + L.bh / 2));
    faixaTexto(L, [['COMENTA', INK], ['1', '#2f6fe0'], ['OU', INK], ['2', '#c4161c']], [a, a - .12, a - .18, a - .24], '#FFC400'); hx.restore();
  }
  const b1 = 1 + .12 * pulso(t, T.popVoto, .25) + .08 * pulso(t, T.tranca, .3), b2 = 1 + .12 * pulso(t, T.passosFugia, .25);
  const card = (x, num, txt, cor, ic, ativo, idade, b) => { hx.save(); hx.translate(x + L.cw / 2, L.cy + L.chh / 2); hx.scale(b, b); hx.translate(-(x + L.cw / 2), -(L.cy + L.chh / 2)); cartaoVoto(x, L.cy, L.cw, L.chh, num, txt, cor, ic, ativo, idade, t); hx.restore(); };
  card(L.x0, 1, 'ABRIA', '#2f6fe0', iconePortaAberta, (t >= T.abria && t < T.fugia) || fech || pulso(t, T.popVoto, .3) > 0, t - (T.abria - .05), b1);
  card(L.x0 + L.cw + L.gap, 2, 'FUGIA', '#e0442f', iconeFuga, (t >= T.fugia && t < T.comenta) || fech, t - (T.fugia - .05), b2);
  if (t >= T.fugia && !fech) { hx.save(); hx.font = `900 ${W * .065}px Arial`; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.lineWidth = W * .018; hx.strokeStyle = INK; hx.lineJoin = 'round';
    const pv = back((t - T.fugia - .1) / .2); hx.translate(mx, L.cy + L.chh + H * .03); hx.scale(pv, pv); hx.strokeText('VS', 0, 0); hx.fillStyle = '#FFC400'; hx.fillText('VS', 0, 0); hx.restore(); }
  ctx.voto = { pergunta: !fech, abria: t >= T.abria - .05, fugia: t >= T.fugia - .05, comenta: fech };
  ctx.votoTopo = L.by / H; ctx.votoBase = (L.cy + L.chh) / H + (t >= T.fugia && !fech ? .03 + .065 * W / H * .6 : 0);
}

// ---------- WORLD STATE (sala única; nada reseta entre cortes) ----------
export const AM = { x: -3.6, z: -1.0 };     // fim de tarde, com o contrato (longe do abajur: o pé dele não vira "suporte" do papel)
export const AM2 = { x: -7.4, z: -1.0 };    // madrugada (corte de tempo 20:14 → 03:13 no relógio): acordado no meio da sala     // onde Matheus fica com o contrato (e acordado na madrugada)
export const PORTA_P = { x: -10.0, z: -.7 }; // na porta, de frente pro olho mágico
export const MACANETA_P = { x: -9.62, z: .3 }; // mão na maçaneta (ajustado pelo contato real com colaMao)
const ALVO_PORTA27 = { x: -11.4, z: -1.0, nome: 'porta' };
function matheusEstado(t) {
  if (t < T.papel[0]) return null; // ainda não chegou (sala vazia no B1)
  let x = AM.x, z = AM.z, pose = 'idle', expr = 'skeptic', alvo = { x: AM.x + 1.5, z: AM.z, nome: 'contrato' }, anda = false, riso = 0, trem = .3, inclina = 0, look = 0, boca = null;
  if (t < T.passos) { // fim de tarde: segura o contrato
    pose = 'segura';
    const env = risadaEnv(t); // RISADA NA BOCA: a boca abre/fecha com o som real da risada no master
    if (env != null) { expr = 'laugh'; riso = 1; boca = env; }
  } else if (t < T.toc[0]) { x = AM2.x; z = AM2.z; expr = 'sleepy'; alvo = t < T.h314b + 1.06 ? { x: REL.x, z: -6.9, nome: 'relogio' } : ALVO_PORTA27; }
  else if (t < T.toc[2]) { x = AM2.x; z = AM2.z; expr = T.toc.some(k => t >= k && t < k + .3) ? 'shock' : 'worried'; alvo = ALVO_PORTA27; trem = .8; }
  else if (t < T.toc[2] + .45) { x = AM2.x; z = AM2.z; expr = 'shock'; alvo = ALVO_PORTA27; trem = 1; }
  else if (t < T.voto) {
    alvo = ALVO_PORTA27; expr = 'worried';
    const k = sm(T.toc[2] + .45, T.whooshOlho - .05, t); x = lerp(AM2.x, PORTA_P.x, k); z = lerp(AM2.z, PORTA_P.z, k); anda = k > 0 && k < 1;
    if (t >= T.whooshOlho && t < T.gelou) { inclina = -.09 * ease(sm(T.whooshOlho, T.whooshOlho + .5, t)); look = -1; }
    if (t >= T.gelou) { expr = 'shock'; trem = 1; }
    if (t >= T.voce) { expr = 'worried'; trem = .9; }
    if (t >= T.sil && t < T.sting) { // silêncio: colado no olho mágico; no BOOM 1 → choque
      inclina = -.09 * ease(sm(T.sil, T.sil + .5, t)); look = -1; expr = t >= T.boom1 ? 'shock' : 'worried'; trem = t >= T.boom1 ? 1 : .6;
    }
    if (t >= T.sting) { // vai pra maçaneta (fora de quadro no J1) e segura
      const k2 = easeIO(sm(T.sting + .2, T.impediu - .15, t)); x = lerp(PORTA_P.x, MACANETA_P.x, k2); z = lerp(PORTA_P.z, MACANETA_P.z, k2); anda = k2 > 0 && k2 < 1;
      expr = 'worried'; if (t >= T.impediu - .15) pose = 'knob'; trem = t >= T.tranco ? 1 : .5;
    }
    if (t >= T.boom) { // REVEAL 2 (depois do BOOM 2): ele (o de dentro) vira pra câmera e SORRI
      pose = 'idle'; expr = 'sorriso'; alvo = { x: 99, z: 9, nome: 'camera' }; trem = 0; look = 0; x = MACANETA_P.x; z = MACANETA_P.z;
    }
  } else { x = MACANETA_P.x; z = MACANETA_P.z; pose = t >= T.se ? 'abre' : 'idle'; expr = 'sorriso'; alvo = { x: 99, z: 9, nome: 'camera' }; trem = 0; }
  return { x, z, pose, expr, alvo, anda, riso, trem, inclina, look, boca };
}
function mundoEp(t) {
  sofa.position.set(CASA.x, SOFA_Y, CASA.z); sofa.rotation.set(0, CASA.ry, 0); sofa.scale.set(1, 1, 1); sofa.updateMatrixWorld();
  alcapao.position.set(HATCH.x, 0, HZ0); alcapao.rotation.set(0, 0, 0);
  marcas.visible = false; saco.visible = false; vao.visible = false; corte.visible = false; pata.visible = false; pataBuraco.forEach(m => { m.visible = false; });
  const pe = portaEstado(t);
  portaPivo.rotation.set(0, pe.ang, 0); macaneta.rotation.set(pe.mac, 0, 0); trincoGira.rotation.set(pe.trinco, 0, 0);
  corredor.visible = false; corredorEscuro.visible = true; luzCorredor.intensity = 0; luzVao.intensity = 0; luzBuraco.intensity = 0;
  // abajur: aceso; pisca nas batidas; MORRE no BOOM e fica apagado (worldState)
  const pisca = somaPulsos(t, T.toc, .18) + somaPulsos(t, T.pancadas, .15);
  const apagado = t >= T.boom, lamp = apagado ? 0 : 30 * clamp(1 - .6 * pisca, .15, 1);
  cupula.material.emissiveIntensity = apagado ? 0 : 1.4 * lamp / 30; lampLight.intensity = lamp;
  contrato.visible = false;
  for (const p of PERS) { p.mesh.visible = p.sh.visible = false; p.st = null; p.alvo = null; p.contato = null; }
  for (const k in HALOS) HALOS[k].visible = false;
  return { porta: pe, apagado };
}

// ---------------- RENDER ----------------
let QAD = null;
const fovPunch = (t, ts, amp = 3, dur = .25) => { camera.fov -= amp * somaPulsos(t, ts, dur); };
// PLACAS NO TOPO: sobe/desce câmera+alvo juntos até o ponto (placa/cláusula/preço) cair na altura yAlvo da tela (0 = topo)
function alinhaTela(pt, yAlvo) {
  for (let i = 0; i < 3; i++) { camera.updateProjectionMatrix(); camera.lookAt(camAlvo); camera.updateMatrixWorld();
    const q = pt.clone().project(camera), e = q.y - (1 - 2 * yAlvo), d = camera.position.distanceTo(pt) * Math.tan(camera.fov * Math.PI / 360) * Math.min(1, 1 / Math.max(.2, Math.cos(Math.atan2(camAlvo.y - camera.position.y, Math.hypot(camAlvo.x - camera.position.x, camAlvo.z - camera.position.z)))));
    camera.position.y += e * d; camAlvo.y += e * d; }
}
export function renderFrame(tIn) {
  const t = clamp(tIn, 0, DUR - 1e-4);
  const w = mundoEp(t); brilhosTela.length = 0; CHUVA_N = 0;
  const ctx = { luz: 'noite', overlays: [], plano: '', seg: segDe(t), vel: 0, relogio: '', flashFb: 0, piscaLuz: 0, voto: null, vinho: 0, selo: null };
  const pl = PL.find(p => t >= p[1] && t < p[2]) || PL[PL.length - 1]; ctx.plano = pl[0];
  const P = pl[0], bt = t - pl[1], u = clamp(bt / (pl[2] - pl[1]), 0, 1);
  renderer.clippingPlanes = []; fachada.visible = P === 'A1' || P === 'A2' || P === 'L1';
  const qa = { contato: null, preco: null, clausula: 0, ass: 0, check: false, contrato: null, pov: false, halos: [] };
  // ---- contrato: estado contínuo (destaque da cláusula fica; assinatura e check nunca voltam)
  const dest = t < T.sete ? 0 : sm(T.sete, T.sete + .3, t);
  const ass = t < T.assinou ? 0 : sm(T.assinou, T.celular - .05, t), chk = t >= T.celular;
  const quente = P === 'L2' ? sm(T.caro, T.caro + .3, t) : 0;
  desenhaContrato(dest, ass, chk, quente); qa.clausula = dest; qa.ass = ass; qa.check = chk;
  const M8 = matheusEstado(t);
  if (fachada.visible) {
    ctx.luz = 'lua'; const tTrov = t - T.raio, kch = pulso(t, T.kaching, .35);
    luzPoste.intensity = 40; luzJanela.intensity = 14 * (1 + 1.2 * kch);
    const placaW = V(); placa.getWorldPosition(placaW); const atras = placaW.clone().add(V(0, 0, -.015));
    if (P === 'A1') { camL([FX0 + .8, 3.4, 25, FX0, 8.2, 0, 52], [FX0 + .6, 3.6, 21.5, FX0, 8.4, 0, 50], easeIO(u)); tranco(t, T.raio, 1.2, .45); halo('placa', atras, 2.2, 0xffd27a, .35); }
    else if (P === 'A2') { camL([JANELA.x + .35, JANELA.y - .1, JANELA.z + 5.0, JANELA.x, JANELA.y - .2, JANELA.z, 38], [JANELA.x + .2, JANELA.y - .15, JANELA.z + 4.1, JANELA.x, JANELA.y - .22, JANELA.z, 37], easeIO(u)); balanco(t, .3);
      camera.fov -= 4 * kch + 5 * pulso(t, T.whoosh1, .35); alinhaTela(placaW, .27); halo('placa', atras, 2.6 + .6 * kch, 0xffd27a, .55 + .4 * kch + .1 * Math.sin(t * 6)); brilhos(t, placaW, W * .3, .9, 1); }
    else { camL([JANELA.x + .5, JANELA.y - .3, JANELA.z + 6.0, JANELA.x, JANELA.y - .2, JANELA.z, 44], [JANELA.x + .25, JANELA.y - .2, JANELA.z + 4.2, JANELA.x, JANELA.y - .22, JANELA.z, 40], easeIO(u)); balanco(t, .3); camera.fov -= 4 * pulso(t, T.whooshExp, .35); tranco(t, T.whooshExp, .6, .3); alinhaTela(placaW, .27);
      halo('placa', atras, 2.6, 0xff6a5a, .6 + .2 * Math.sin(t * 5)); brilhos(t, placaW, W * .26, .8, 4); }
    ctx.flashFb = P === 'A1' ? (tTrov < 0 ? 0 : tTrov < .08 ? .45 : tTrov > .16 && tTrov < .24 ? .35 : tTrov < .38 ? .12 * (1 - tTrov / .38) : 0) : 0; qa.flash = ctx.flashFb;
    ctx.overlays.push(() => { chuva(t, 1.1, .55); if (P === 'A1') raio(tTrov); });
    qa.preco = proj(placa.localToWorld(V(0, -.05, 0)));
    if (P === 'A2' || P === 'L1') { qa.placaW = [placaW, placa.localToWorld(V(0, .49, 0)), placa.localToWorld(V(0, -.49, 0))]; qa.placaTipo = 'placa R$ 1,00'; }
  } else {
    ctx.luz = w.apagado ? 'apagao' : t >= T.passos ? 'lua' : 'noite'; // fim de tarde → madrugada (luar) → blecaute no BOOM
    // câmera provisória antes de pôr o personagem (poe gira o plano dele pra câmera)
    camera.position.set(-6, 4, 10);
    if (M8) {
      poe(amigo, M8.x, M8.z, M8.alvo, { pose: M8.pose === 'idle' ? undefined : M8.pose, expr: M8.expr, riso: M8.riso, trem: M8.trem, look: M8.look, anda: M8.anda, inclina: M8.inclina, roupa: 'dia', boca: M8.boca, maoY: M8.pose === 'knob' ? maoYCanvas(amigo, MACANETA.y - .072) : undefined }, t);
      if (M8.pose === 'segura') { const abre = t < T.papel[0] ? 0 : clamp(sm(T.papel[0], T.papel[2] + .05, t) + .06 * (pulso(t, T.papel[1], .12) - pulso(t, T.papel[2], .12)), .18, 1); qa.contato = seguraContrato(amigo, abre); }
      else if (t >= T.passos) contratoNaMesa();
      if (M8.pose === 'knob') { const bw = V(); bola.getWorldPosition(bw); amigo.contato = colaMao(amigo, bw); qa.contato = { maca: amigo.contato }; }
    } else contrato.visible = false;
    if (t >= T.passos) contratoNaMesa();
    const cc = contrato.position.clone();
    const ctN = V(0, 0, 1).applyQuaternion(contrato.quaternion);
    // ---- câmeras por plano (todas em +z olhando −z)
    if (P === 'B1') { camL([-2.4, 4.9, 13.2, -6.8, 3.1, -2.2, 56], [-4.6, 4.4, 10.2, -8.2, 3.0, -1.8, 52], easeIO(u)); balanco(t, .4); }
    else if (P === 'C1') { camL([-1.9, 4.1, 7.9, -2.7, 3.2, -1.0, 46], [-2.0, 4.0, 7.0, -2.7, 3.2, -1.0, 45], easeIO(u)); balanco(t, .5); for (const p of T.papel) tranco(t, p, .35, .15); fovPunch(t, T.papel.slice(1), 2.5, .12); }
    else if (P === 'C2') { const k = easeIO(sm(0, 1.4, bt)); camL([cc.x - .3, cc.y + .3, cc.z + 4.0, cc.x - .02, cc.y + .1, cc.z, 44], [cc.x - .25, cc.y + .05, cc.z + 3.4, cc.x, cc.y - .1, cc.z, 44], k); balanco(t, .15); fovPunch(t, [T.dun], 5, .3); tranco(t, T.dun, .5, .25); alinhaTela(ctMundo(...CT_CLAUS), .33); }
    else if (P === 'C3') { const k = easeIO(sm(0, 1.6, bt)); camL([cc.x - .22, cc.y - .05, cc.z + 3.4, cc.x, cc.y - .16, cc.z, 44], [cc.x - .16, cc.y - .18, cc.z + 2.9, cc.x, cc.y - .2, cc.z, 44], k); balanco(t, .12); fovPunch(t, [T.h314a], 3, .3); alinhaTela(ctMundo(...CT_CLAUS), .32); }
    else if (P === 'C4') { camL([-8.0, 4.4, 6.4, -10.6, 3.6, -1.6, 44], [-8.3, 4.3, 5.4, -10.7, 3.6, -1.7, 42], easeIO(u)); balanco(t, .3); fovPunch(t, [T.tictac], 2, .25); }
    else if (P === 'B2') { camL([-1.8, 4.1, 7.2, -2.8, 3.4, -1.0, 44], [-2.0, 4.0, 6.4, -2.9, 3.5, -1.0, 42], easeIO(u)); balanco(t, .7); fovPunch(t, [T.risada], 3, .3); }
    else if (P === 'B3') { camL([-2.6, 3.9, 5.2, -3.4, 3.7, -1.0, 38], [-2.7, 3.9, 4.7, -3.4, 3.75, -1.0, 37], easeIO(u)); balanco(t, .5); }
    else if (P === 'D1' || P === 'D2') {
      camL([cc.x - .1, cc.y - .4, cc.z + 2.3, cc.x, cc.y - .48, cc.z, 44], [cc.x - .1, cc.y - .42, cc.z + 2.0, cc.x, cc.y - .5, cc.z, 43], (t - T.pegou) / (T.passos - T.pegou)); balanco(t, .15);
      fovPunch(t, [T.celular], 3, .3);
    }
    else if (P === 'E1') { camL([-4.6, 4.6, 11.8, -6.8, 3.6, -3.0, 54], [-4.9, 4.5, 10.8, -7.0, 3.7, -3.2, 52], easeIO(u)); balanco(t, .35); }
    else if (P === 'E3') { camL([REL.x + .15, REL.y - .1, -4.2, REL.x, REL.y, -7.15, 40], [REL.x + .1, REL.y - .05, -4.6, REL.x, REL.y, -7.15, 40], u); balanco(t, .1); fovPunch(t, [T.h314b], 7, .35); }
    else if (P === 'E4') { camL([-7.9, 4.1, 11.6, -8.1, 2.9, -1.0, 57], [-8.2, 4.0, 10.6, -8.5, 2.9, -1.0, 54], easeIO(u)); balanco(t, .3); }
    else if (P === 'E5') { camL([-7.6, 4.0, 7.8, -10.0, 3.2, -1.4, 48], [-7.9, 3.95, 6.6, -10.2, 3.2, -1.4, 45], easeIO(u)); balanco(t, .15); }
    else if (P === 'F0') { camL([-8.4, 3.7, 5.6, -11.0, 3.0, -1.0, 44], [-8.5, 3.7, 5.2, -11.0, 3.0, -1.0, 42], u); tranco(t, T.toc[0], 1.4, .35); fovPunch(t, [T.toc[0]], 5, .25); }
    else if (P === 'F1') { camL([-7.6, 4.1, 11.0, -8.4, 3.0, -1.0, 55], [-7.8, 4.05, 10.4, -8.6, 3.0, -1.0, 53], u); tranco(t, T.toc[1], 1.5, .35); fovPunch(t, [T.toc[1]], 5, .25); }
    else if (P === 'F2') { const bw = V(); bola.getWorldPosition(bw); camL([bw.x + 2.5, bw.y + .7, bw.z + 3.8, bw.x + .1, bw.y + .45, bw.z - .2, 42], [bw.x + 2.3, bw.y + .65, bw.z + 3.3, bw.x + .1, bw.y + .45, bw.z - .2, 40], u); tranco(t, T.toc[2], 1.7, .4); fovPunch(t, [T.toc[2]], 6, .3); }
    else if (P === 'F3') { camL([-6.4, 4.2, 9.8, -8.4, 3.2, -1.0, 50], [-6.9, 4.1, 8.8, -9.0, 3.2, -1.0, 48], easeIO(u)); balanco(t, .35); }
    else if (P === 'G1') { camL([-8.4, 3.9, 4.4, -10.6, 3.55, -.9, 40], [-8.7, 3.85, 3.6, -10.7, 3.6, -.9, 38], easeIO(u)); balanco(t, .25); fovPunch(t, [T.pops[0]], 2, .25); }
    else if (P === 'G2') { camL([-9.2, 3.5, 3.1, -10.0, 3.1, -.7, 38], [-9.25, 3.5, 2.8, -10.0, 3.1, -.7, 36], u); tranco(t, T.gelou, .6, .3); }
    else if (P === 'H1') { camL([-8.6, 3.9, 5.6, -10.2, 3.45, -.8, 50], [-8.8, 3.85, 5.0, -10.2, 3.5, -.8, 48], easeIO(u)); balanco(t, .2); fovPunch(t, [T.pops[3]], 3, .25); }
    else if (P === 'H2') { camL([-7.0, 4.6, 12.2, -9.0, 3.0, -1.2, 54], [-7.4, 4.4, 10.2, -9.3, 3.1, -1.2, 50], easeIO(u)); balanco(t, .3); fovPunch(t, [T.pops[4], ...T.icones], 1.5, .22); }
    else if (P === 'I0') { camL([-7.4, 3.9, 7.2, -10.3, 3.35, -1.0, 46], [-7.8, 3.8, 5.6, -10.4, 3.4, -1.0, 41], easeIO(u)); balanco(t, .12); }
    else if (P === 'I2' || P === 'I4') { camL([-8.6, 3.6, 3.0, -10.75, 3.6, -1.0, 35], [-8.6, 3.6, 2.9, -10.75, 3.6, -1.0, 35], u); }
    else if (P === 'I3') { camL([-7.0, 3.9, 8.0, -9.9, 3.1, -.8, 48], [-7.2, 3.85, 7.3, -10.0, 3.1, -.8, 46], easeIO(u)); for (const m of T.murros) tranco(t, m, 1.3, .35); fovPunch(t, T.murros, 4, .22); }
    else if (P === 'J1') { const tw = TRINCO_W(); camL([tw.x + 2.2, tw.y + .1, tw.z + 4.2, tw.x + .3, tw.y - .3, tw.z, 34], [tw.x + 2.0, tw.y + .05, tw.z + 3.6, tw.x + .3, tw.y - .3, tw.z, 32], easeIO(u)); balanco(t, .1); tranco(t, T.clique, .5, .3); fovPunch(t, [T.clique], 2, .25); }
    else if (P === 'J2') { camL([-8.0, 3.5, 5.0, -11.0, 2.9, -.3, 44], [-8.3, 3.45, 4.5, -11.0, 2.9, -.2, 42], easeIO(u)); balanco(t, .25); }
    else if (P === 'J3') { const bw = V(); bola.getWorldPosition(bw); camL([bw.x + 1.6, bw.y + .35, bw.z + 2.3, bw.x + .2, bw.y + .05, bw.z, 36], [bw.x + 1.45, bw.y + .3, bw.z + 1.9, bw.x + .2, bw.y + .05, bw.z, 34], easeIO(u)); tranco(t, T.tranco, .8, .4); }
    else if (P === 'K0') { camL([-7.9, 3.8, 6.2, -9.9, 3.3, -.2, 42], [-8.3, 3.75, 5.0, -9.8, 3.35, -.1, 38], easeIO(u)); balanco(t, .08); }
    else if (P === 'K1') { camL([-7.6, 3.9, 7.8, -9.8, 3.4, -.2, 42], [-8.0, 3.85, 6.6, -9.7, 3.45, -.1, 40], easeIO(u)); tranco(t, T.boom, 1.6, .5); }
    else if (P === 'K2') { camL([-8.9, 3.75, 3.6, -9.65, 3.62, .3, 34], [-9.15, 3.7, 2.7, -9.65, 3.64, .3, 30], easeIO(u)); balanco(t, .08); }
    else if (P === 'L2') { camL([cc.x - .2, cc.y + 2.3, cc.z + 1.9, cc.x, cc.y, cc.z - .25, 42], [cc.x - .15, cc.y + 2.0, cc.z + 1.6, cc.x, cc.y, cc.z - .25, 40], easeIO(u)); balanco(t, .15); fovPunch(t, [T.caro], 3, .3); alinhaTela(ctMundo(...CT_PRECO), .25); }
    else if (P === 'M1' || P === 'M2') { const k = easeIO((t - T.voto) / (DUR - T.voto)); camL([-6.9, 4.6, 12.8, -8.7, 4.9, -1.0, 57], [-7.2, 4.55, 11.8, -8.8, 4.85, -1.0, 55], k); balanco(t, .3); alinhaTela(PORTA_C, .64);
      fovPunch(t, [T.acentoAbria, T.popVoto, T.passosFugia], 1.5, .22); tranco(t, T.slam, 1.0, .3); }
    // reposiciona com a câmera final do plano (o plano 2D gira 60% pra câmera; contato refeito)
    if (M8) {
      poe(amigo, M8.x, M8.z, M8.alvo, { pose: M8.pose === 'idle' ? undefined : M8.pose, expr: M8.expr, riso: M8.riso, trem: M8.trem, look: M8.look, anda: M8.anda, inclina: M8.inclina, roupa: 'dia', boca: M8.boca, maoY: M8.pose === 'knob' ? maoYCanvas(amigo, MACANETA.y - .072) : undefined }, t);
      if (M8.pose === 'segura') { const abre = clamp(sm(T.papel[0], T.papel[2] + .05, t), .18, 1); qa.contato = seguraContrato(amigo, abre); }
      if (M8.pose === 'knob') { const bw = V(); bola.getWorldPosition(bw); amigo.contato = colaMao(amigo, bw); qa.contato = { maca: amigo.contato }; }
    }
    if (t >= T.passos) contratoNaMesa();
    // ---- caneta (D1 entra; D2 rabisca no tempo da fala "assinou … celular")
    if (P === 'D1' || P === 'D2') {
      const ini = RABISCO(0), entra = ease(sm(T.pegou, T.assinou - .1, t));
      const tipC = t < T.assinou ? [ini[0] - 260 * (1 - entra), ini[1] + 220 * (1 - entra)] : ass < 1 ? RABISCO(ass) : [CT_CHECK[0] + 4, CT_CHECK[1] - 6];
      const tip = ctMundo(...tipC); ctx.overlays.push(() => maoCaneta(tip)); qa.caneta = tip.toArray();
    }
    // ---- BRILHO nos objetos-chave
    const ctAtras = cc.clone().addScaledVector(ctN, -.05), ctFrente = cc.clone().addScaledVector(ctN, .3);
    if (contrato.visible && ['C1', 'C2', 'C3', 'D1', 'D2'].includes(P)) { const ie = P === 'C1' ? .35 : .45 + .35 * pulso(t, T.dun, .4) + .25 * Math.sin(t * 5) ** 2; halo('contrato', ctAtras, 2.2, 0xffe08a, ie); if (P === 'C2' || P === 'C3') brilhos(t, ctMundo(...CT_CLAUS), W * .32, .8, 2); }
    if (P === 'L2') { halo('contrato', ctFrente, 2.0, P === 'L2' ? 0xff5a4a : 0xffd23f, .5 + .25 * Math.sin(t * 6)); brilhos(t, ctMundo(...(P === 'L2' ? CT_PRECO : CT_CLAUS)), W * .3, .9, 3); }
    const portaPulsa = somaPulsos(t, T.toc, .35) + somaPulsos(t, T.pancadas, .3);
    if (['C4', 'E5', 'F0', 'F1', 'F2', 'F3', 'H2', 'I0', 'I3', 'J2', 'M1', 'M2'].includes(P)) { const ip = (P === 'C4' ? .55 + .25 * Math.sin(t * 5) : .18) + .55 * portaPulsa; halo('porta', PORTA_C.clone().add(V(.25, 0, 0)), 6.5, 0xffd9a0, ip); if (P === 'C4') brilhos(t, PORTA_C, W * .22, .8, 5); }
    const rw = V(); relogioParede.getWorldPosition(rw);
    if (['C4', 'E1', 'E3', 'E4'].includes(P)) { const ir = P === 'E3' ? .5 + .5 * pulso(t, T.h314b, .6) : P === 'C4' ? .3 * (1 + Math.sin(t * 6.28)) : .25; halo('relogio', rw.clone().add(V(0, 0, .05)), 2.2, 0xffe08a, ir); if (P === 'E3') brilhos(t, rw, W * .4, 1, 6); }
    if (['G1', 'I0'].includes(P)) { halo('olho', OLHO.clone().add(V(.06, 0, 0)), .9, 0xfff0b0, .6 + .3 * Math.sin(t * 8)); }
    const tw = TRINCO_W();
    if (['J1', 'J2', 'J3', 'M2'].includes(P)) { const it = P === 'M2' ? .2 + .8 * pulso(t, T.tranca, .6) + (t > T.tranca ? .35 : 0) : .55 + .3 * Math.sin(t * 6) + .4 * pulso(t, T.clique, .4); halo('trinco', tw.clone().add(V(.08, 0, 0)), 1.4, 0xffd27a, it); if (P === 'J1') brilhos(t, tw, W * .3, .9, 7); }
    // ---- clima por bloco
    if (P === 'B1') ctx.piscaLuz = .25 * Math.max(0, Math.sin(t * 9)) * sm(3.2, 3.6, t);
    if (t >= T.voce - .05 && t < T.boom1) { ctx.vinho = sm(T.voce - .05, T.voce + .25, t) * .85; ctx.vinhoFecha = sm(T.sil, T.boom1, t); } // no silêncio a vinheta fecha devagar
    if (t >= T.coracao && t < T.sting) { const ph = ((t - T.coracao) * 1.1) % 1; ctx.vinho = .5 * (Math.exp(-ph * 9) + .6 * Math.exp(-Math.max(0, ph - .2) * 11) * (ph > .2 ? 1 : 0)); } // batimento (tum-tum) no coração do master
    if (P === 'K0') { ctx.vinho = .4; ctx.vinhoFecha = sm(T.sil2, T.boom, t); }
    if (P === 'K1') { const fb = t - T.boom; ctx.flashFb = fb >= 0 && fb < .22 ? .7 * (1 - fb / .22) : 0; }
    if (P === 'K1' || P === 'K2') { ctx.vinho = .55 + .15 * Math.sin(t * 2); ctx.vinhoFecha = sm(T.boom, T.aluguel, t); }
    ctx.piscaLuz += .3 * somaPulsos(t, T.toc, .15);
    // (chuva SÓ na fachada: dentro da sala, zero chuva na tela)
    if (P === 'G3') { qa.pov = true; ctx.overlays.push(() => povOlhoMagico(t, null)); }
    if (P === 'I2' || P === 'I4') { qa.pov = true; qa.povFora = true; const bate = somaPulsos(t, T.pancadas, .2), fb = t - T.boom1;
      ctx.overlays.push(() => { povOlhoMagico(t, { a: t - T.boom1, bate });
        if (ctx.vinho > 0) { const g3 = hx.createRadialGradient(W / 2, H * .43, W * .3, W / 2, H * .43, H * .7); g3.addColorStop(0, 'rgba(120,0,20,0)'); g3.addColorStop(1, `rgba(120,0,24,${.8 * ctx.vinho})`); hx.fillStyle = g3; hx.fillRect(0, 0, W, H); } // batimento por cima da lente
        if (fb >= 0 && fb < .25) { hx.fillStyle = `rgba(255,245,230,${.85 * (1 - fb / .25)})`; hx.fillRect(0, 0, W, H); } }); }
    qa.preco = proj(ctMundo(...CT_PRECO)); qa.clausulaTela = proj(ctMundo(...CT_CLAUS));
    if (P === 'C2' || P === 'C3') { qa.placaW = [ctMundo(...CT_CLAUS), ctMundo(256, 404), ctMundo(256, 534)]; qa.placaTipo = 'cláusula 7'; }
    if (P === 'L2') { qa.placaW = [ctMundo(...CT_PRECO), ctMundo(256, 150), ctMundo(256, 290)]; qa.placaTipo = 'preço R$ 1,00'; }
  }
  ctx.overlays.push(() => { for (const f of brilhosTela) f(); seloMaldicao27(t, ctx); votoHUD27(t, ctx); });
  ctx.chuva = fachada.visible;
  relogioParede.visible = true; desenhaRelogio(relogioSeg(t)); qa.relogio = hhmm(relogioSeg(t)); qa.relogio_s = relogioSeg(t);
  sofaSombra.position.set(sofa.position.x, .03, sofa.position.z); sofaSombra.rotation.z = sofa.rotation.y; sofaSombra.material.opacity = .3;
  camera.updateProjectionMatrix(); camera.lookAt(camAlvo);
  setLuz(ctx.luz);
  if (fachada.visible) { scene.background.set(0x141a33); hemi.intensity = .8 + 1.6 * ctx.flashFb; }
  renderer.render(scene, camera); hudDraw(t, ctx);
  const fw = V(); camera.getWorldDirection(fw);
  const tela = v => { const q = v.clone().project(camera); return [q.x * .5 + .5, -q.y * .5 + .5, Math.abs(q.z) < 1]; };
  for (const k in HALOS) if (HALOS[k].visible) qa.halos.push(k);
  const mx = amigo.mesh.visible ? { x: amigo.mesh.position.x, z: amigo.mesh.position.z, face: amigo.face, alvo: amigo.alvo.nome, pose: amigo.st.pose ?? 'idle', expr: amigo.st.expr, tela: tela(V(amigo.mesh.position.x, 3, amigo.mesh.position.z)) } : null;
  const est = M8 ? { x: M8.x, z: M8.z, alvo: M8.alvo.nome, pose: M8.pose, expr: M8.expr } : null;
  ULT = { t, ctx, w }; POV_LUZ = qa.pov ? (hudPovLuz(t)) : null;
  QAD = { t, plano: P, cam: camera.position.toArray(), pov_luz: POV_LUZ, ocultos: { zeca: zeca.mesh.visible, invasor: invasor.mesh.visible, fora_na_sala: mFora.mesh.visible }, riso: M8 ? M8.riso : 0, boca: M8 ? M8.boca : null, expr: M8 ? M8.expr : null, pov_fora: !!qa.povFora, seg: ctx.seg, cam_dir_z: fw.z, fov: camera.fov, pov: qa.pov, fachada: fachada.visible,
    porta: { ang: w.porta.ang, mac: w.porta.mac, trinco: w.porta.trinco, trancada: w.porta.trancada, tela: tela(PORTA_C) },
    amigo: mx, matheus: est, contrato: { visivel: contrato.visible, mesa: contrato.visible && contrato.position.distanceTo(MESA_CT) < 1e-3, segurado: !!(qa.contato && qa.contato.sobreposicao != null) },
    contato: qa.contato, clausula: qa.clausula, ass: qa.ass, check: qa.check, preco: qa.preco, relogio: qa.relogio, relogio_s: qa.relogio_s, flash: qa.flash ?? 0,
    halos: qa.halos, luz_abajur: lampLight.intensity, vinho: ctx.vinho, selo: ctx.selo, voto: ctx.voto, caneta: qa.caneta ?? null,
    leg: ctx.leg ? { txt: ctx.leg.txt, n: ctx.leg.palavras_na_tela, fundo: ctx.leg.caixa_de_fundo, inicio: ctx.leg.ativa.inicio_s, caixa: ctx.leg.caixa } : null,
    chuva_desenhada: CHUVA_N > 0,
    placa: qa.placaW ? (() => { const ys = qa.placaW.map(v => tela(v)[1]); return { tipo: qa.placaTipo, y: ys[0], y0: Math.min(...ys), y1: Math.max(...ys) }; })() : null,
    porta_topo: tela(V(-11.3, 6.4, -1.3)), rosto_topo: amigo.mesh.visible && !qa.pov ? tela(V(amigo.mesh.position.x, 4.5, amigo.mesh.position.z)) : null,
    hud_topo: { selo_base: ctx.selo ? ctx.seloBase : null, voto_topo: ctx.voto ? ctx.votoTopo : null, voto_base: ctx.voto ? ctx.votoBase : null } };
}
window.__epProbe = (f, w, h) => { if (w && h) ajustarTamanho(w, h); renderFrame(f / FPS); return JSON.parse(JSON.stringify(QAD)); };


// ---------------- CAPTURA + QA ----------------
function compoe() { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0); g.drawImage(hud, 0, 0); return [c, g]; }
window.__captureJpeg = (q = .93) => compoe()[0].toDataURL('image/jpeg', q);
window.__capturePng = () => compoe()[0].toDataURL('image/png');
window.__captureQA = (o = {}) => {
  const [c, g] = compoe();
  if (o.safe) {
    g.save(); g.fillStyle = 'rgba(255,30,90,.16)';
    g.fillRect(0, 0, W, H * SAFE.t); g.fillRect(0, H * SAFE.b, W, H * (1 - SAFE.b));
    g.fillRect(0, H * SAFE.t, W * SAFE.l, H * (SAFE.b - SAFE.t)); g.fillRect(W * SAFE.r, H * SAFE.t, W * (1 - SAFE.r), H * (SAFE.b - SAFE.t));
    g.strokeStyle = '#ff2d6f'; g.setLineDash([W * .02, W * .012]); g.lineWidth = Math.max(2, W * .005); g.strokeRect(W * SAFE.l, H * SAFE.t, W * (SAFE.r - SAFE.l), H * (SAFE.b - SAFE.t)); g.restore();
  }
  if (o.label) {
    const fs = W * .036; g.save(); g.font = `800 ${fs}px Arial`; g.textBaseline = 'middle';
    const lines = String(o.label).split('\n'); const bh = fs * 1.35 * lines.length + fs * .5;
    g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(0, 0, W, bh); g.fillStyle = '#ffffff';
    lines.forEach((l, i) => g.fillText(l, W * .03, fs * .9 + i * fs * 1.35)); g.restore();
  }
  return c.toDataURL(o.type || 'image/png', o.q || .92);
};
function bboxCanvas(p) {
  if (p._bbKey === p.key) return p._bb;
  const d = p.ctx.getImageData(0, 0, CW, CH).data; let x0 = CW, y0 = CH, x1 = -1, y1 = -1;
  for (let y = 0; y < CH; y += 2) for (let x = 0; x < CW; x += 2) if (d[(y * CW + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  p._bb = [x0, y0, x1, y1]; p._bbKey = p.key; return p._bb;
}
window.__meta = () => ({ DUR, FPS, TOTAL, SAFE, LEG_Y, PL, T });

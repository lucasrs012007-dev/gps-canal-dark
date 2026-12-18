// EP26 COMPLETO v2 (46.733s = 2804 quadros a 60 fps REAIS: tudo é função contínua de t, sem passo de 30 fps nem redesenho a 15 fps)
// "Esse sofá anda sozinho" — dirigido pelo manifesto S01–S11 sobre audio/master_ep26_nikolas_realinhado.wav (46.727s; MESMA voz Nikolas,
// atempo 0.95, NÃO regenerada: só os silêncios foram reposicionados nas fronteiras reais — ver realinha_audio.py).
// Beats presos às palavras reais (timestamps.json ← ASR da fala contínua). CTA1 = selo da maldição; CTA2 = "1 OU 2?" → COMENTA EU QUERO! no fechamento.
// Molde EP04/Ricks: 2D contorno grosso (personagens em canvas) sobre 3D claro (Three.js). Base: demo v3 (sala única + worldState).
// Timings obrigatórios: maldição 21.43–26.03 (S08), silêncio da revelação 26.03–29.03 (invasor aparece ANTES de S09), voto 40.68–fim (S11).
// Regras: UMA sala (roomGroup, nunca espelhada) + worldState = função PURA do tempo; regra dos 180° (toda câmera em +z olhando −z);
// zero quadro estátua (respiração/balanço/luz sempre vivos, sem freeze); sofá com peso (easeOutCubic) e refs fixas (tapete, rodapé,
// sombra de contato); eyeline calculado do alvo no mundo; garras agarram a base → tranco → retraem; mãos coladas no prop (solver).
// Removido da demo: café, poltrona, tripé/celular, visão noturna verde, selo "DEMO sem voz" e legenda placeholder.
// Flashback didático (S10, 31.84–40.68) = corte transversal do vão; é o único trecho com outro tempo (madrugada de meses atrás → manhã),
// por isso o sofá parte de CASA e termina em FORA1 — exatamente a posição da manhã do S02 ("nunca devolvia no mesmo lugar").
import * as THREE from 'three';
export const FPS = 60, TOTAL = 2804, DUR = TOTAL / FPS; // 46.7333s (master 46.727s → Δ 0.006s)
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
  ['W4', 45.592, DUR, 'S11', 'Fechamento: COMENTA EU QUERO! (assinatura), amigo aponta pra lente, corte seco'],
];
const MATCH = new Set([5.556, 7.351]); // cortes de match (sem flash)
export const SALTOS_DECLARADOS = [K.fb[0], K.fb[1]]; // únicos cortes em que o mundo muda de tempo (entra/sai do flashback)
let TS = { palavras: [], segmentos: [] }, GRUPOS = [];
export function definirTimestamps(ts) { if (ts) { TS = ts; GRUPOS = agrupa(ts.palavras || [], ts.segmentos || []); amarraPalavras(); } }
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
    const big = ex === 'shock', erx = big ? 27 : 19, ery = (big ? 30 : 24) * Math.max(.25, abre);
    for (const s of [-1, 1]) {
      x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.ellipse(cx + s * 44 + fx, ly, erx, ery, 0, 0, 7); x.fill(); x.stroke();
      x.fillStyle = INK; x.beginPath(); x.arc(cx + s * 44 + fx + lx * (erx - 10), ly + (ex === 'skeptic' ? 6 : 2), Math.min(big ? 7 : 10, ery * .6), 0, 7); x.fill();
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
    const by = ex === 'shock' ? ly - 50 : ly - 38, inner = ex === 'worried' ? -12 : ex === 'shock' ? -6 : ex === 'laugh' ? -4 : 0;
    x.beginPath(); x.moveTo(bx - s * 18, by + inner * -.2); x.lineTo(bx + s * 18, by + inner); x.stroke();
  }
  x.fillStyle = 'rgba(240,110,110,.45)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 78 + fx, ly + 40, 18, 11, 0, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(11,15,25,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(cx + fx * 1.2, ly + 30, 9, -.3, Math.PI * .7); x.stroke();
  const my = ly + 62;
  x.strokeStyle = INK; x.lineWidth = 9; x.fillStyle = '#5a1418';
  if (ex === 'laugh') {
    const op = 22 + (8 + Math.abs(Math.sin(t * 13)) * 16) * ra;
    x.beginPath(); x.moveTo(cx - 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my - 16, cx + 52 + fx, my - 10); x.quadraticCurveTo(cx + fx, my + op * 2, cx - 52 + fx, my - 10); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx - 40 + fx, my - 10, 80, 12);
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + op * .9, 22, 12, 0, 0, 7); x.fill();
  } else if (ex === 'skeptic') {
    x.beginPath(); x.moveTo(cx - 26 + fx, my + 2); x.quadraticCurveTo(cx + 4 + fx, my + 10, cx + 30 + fx, my - 14); x.stroke();
  } else if (ex === 'shock') {
    const r = 24 + Math.sin(t * 24) * 2 * tr;
    x.beginPath(); x.ellipse(cx + fx, my, r * .85, r * 1.1, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#e5646a'; x.beginPath(); x.ellipse(cx + fx, my + r * .5, r * .5, r * .3, 0, 0, 7); x.fill();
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
const CHAVES = new Set(['sofá', 'sozinho', 'noite', 'riu', 'piso', 'torto', 'três', 'estalou', 'garra', 'porta', 'luz', 'apagou', 'travou', 'riso', 'morreu', 'chão', 'buraco', 'pai', 'comenta', 'segue', 'compartilha', 'curte', 'fantasma', 'alguém', 'vão', 'invasor', 'meses', 'alçapão', 'polícia', 'câmera', 'provar']);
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
function legenda(t) { // legenda = TEXTO REAL da voz (timestamps.json ← manifesto); grupo de até 3 palavras, palavra falada em amarelo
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
// ---- CTA2: hierarquia — durante a pergunta só "1 OU 2?" + cards; no fechamento o banner SAI e entra "COMENTA EU QUERO!" (nunca juntos)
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
  } else { // assinatura do fechamento (aprovada): COMENTA EU QUERO! palavra a palavra, no lugar do banner
    const a = t - K.comenta, k = Math.min(back(a / .2), 1.04) * (1 + .03 * Math.sin(t * 10));
    hx.save(); hx.translate(mx, L.by + L.bh / 2); hx.rotate(-.04); hx.scale(k * .95, k * .95); hx.translate(-mx, -(L.by + L.bh / 2));
    faixaTexto(L, [['COMENTA', INK], ['EU', INK], ['QUERO!', '#c4161c']], [a, a - .12, a - .24], '#FFC400'); hx.restore();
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

export function renderFrame(tIn) {
  const t = clamp(tIn, 0, DUR - 1e-4);
  const w = mundo(t), sp = w.sofa;
  const ctx = { luz: 'dia', overlays: [], plano: '', seg: '', vel: 0, k: 0, ap: 0, puxa: 0, riso: 0, relogio: '', flashFb: 0, piscaLuz: 0, secao: false, pushDist: null, voto: null, vinho: 0, selo: null, garraBuraco: null };
  const pl = PLANOS.find(p => t >= p[1] && t < p[2]) || PLANOS[PLANOS.length - 1]; ctx.plano = pl[0]; ctx.seg = pl[3];
  const bt = t - pl[1], dur = pl[2] - pl[1], u = bt / dur;
  const sofaW = (x, y, z) => sofa.localToWorld(V(x, y, z));
  renderer.clippingPlanes = [];
  switch (pl[0]) {
    case 'A': { // gancho: câmera travada, sofá já andando, refs fixas
      ctx.luz = 'noite'; cam(-2.4, 6.9, 21.0, -2.4, 0.6, -3.6, 50); tranco(t, G.tPara, 1, .4);
      ctx.vel = sp.vel; ctx.overlays.push(() => linhasVelocidade(sp.vel, t)); break;
    }
    case 'B1': { // manhã: sofá fora do tapete; Zeca aponta; amigo cético olha o SOFÁ (sem rir)
      ctx.luz = 'dia'; camL([-5.0, 5.8, 16.8, -5.0, 2.0, -2.6, 56], [-5.0, 5.6, 16.0, -5.0, 2.0, -2.6, 54], u); balanco(t);
      poe(zeca, ZECA_M.x, ZECA_M.z, ALVO_SOFA(sp), { pose: 'point', expr: 'worried', look: -1, roupa: 'dia' }, t);
      poe(amigo, AMIGO_M.x, AMIGO_M.z, ALVO_SOFA(sp), { pose: 'cross', expr: 'skeptic', look: 1, roupa: 'dia' }, t);
      break;
    }
    case 'B2': { // close do cético olhando o sofá
      ctx.luz = 'dia'; camL([AMIGO_M.x + 1.6, 4.0, AMIGO_M.z + 8.6, AMIGO_M.x + .6, 3.6, AMIGO_M.z, 40], [AMIGO_M.x + 1.7, 4.0, AMIGO_M.z + 8.0, AMIGO_M.x + .6, 3.6, AMIGO_M.z, 38], u); balanco(t, 1.2);
      poe(amigo, AMIGO_M.x, AMIGO_M.z, ALVO_SOFA(sp), { pose: 'cross', expr: 'skeptic', look: 1, roupa: 'dia' }, t);
      break;
    }
    case 'C': { // "O amigo riu": riso curto (envelope) apontando pro Zeca
      ctx.luz = 'dia'; ctx.riso = sm(K.riuIni, K.riuIni + .2, t) * (1 - sm(K.riuFim - .3, K.riuFim, t));
      const punch = ease(sm(.2, .45, bt));
      cam(AMIGO_M.x + 1.0, 3.9, AMIGO_M.z + 9.2 - punch * .8, AMIGO_M.x + .5, 3.5, AMIGO_M.z, lerp(42, 37, punch)); balanco(t, 1.2); camera.position.y += Math.sin(t * 13) * .02 * ctx.riso;
      poe(amigo, AMIGO_M.x, AMIGO_M.z, { ...ZECA_M, nome: 'zeca' }, { pose: 'laughPoint', expr: 'laugh', look: 1, roupa: 'dia', riso: ctx.riso }, t);
      ctx.overlays.push(() => { const [px, py] = proj(V(AMIGO_M.x + .3, 6.3, AMIGO_M.z)); balao(bt > .35 ? 'KKKKK' : 'KKK', px, py, [-W * .06, W * .14], bt - .02); });
      break;
    }
    case 'D': { // "culpou o piso torto": aponta o PISO perto do sofá (olha o piso)
      ctx.luz = 'dia'; camL([AMIGO_M.x + 2.6, 3.6, AMIGO_M.z + 9.4, AMIGO_M.x + 1.4, 1.9, AMIGO_M.z, 46], [AMIGO_M.x + 2.6, 3.4, AMIGO_M.z + 8.8, AMIGO_M.x + 1.4, 1.9, AMIGO_M.z, 44], u); balanco(t);
      poe(amigo, AMIGO_M.x, AMIGO_M.z, { x: AMIGO_M.x + 1.6, z: AMIGO_M.z + .3, nome: 'piso' }, { pose: 'pointDown', expr: 'neutral', look: 1, roupa: 'dia' }, t);
      ctx.overlays.push(() => { const [px, py] = proj(V(AMIGO_M.x + .4, 6.2, AMIGO_M.z)); balao('PISO TORTO!', px, py, [W * .05, W * .14], bt - .05); });
      break;
    }
    case 'E': { // empurra o sofá de volta: mãos NO braço do sofá (solver), anda junto; termina em CAMK (match)
      ctx.luz = 'dia'; const k = ease(sm(0, .75, bt)); camL([-5.2, 5.6, 17.2, -5.0, 1.8, -2.8, 56], CAMK, k); balanco(t, .5 * (1 - k));
      const alvo = sofaW(-2.775 - .04, 1.25, .35);
      let my = maoYCanvas(amigo, alvo.y); // a mão acompanha a altura REAL do braço do sofá (tranco/assentada): refina até bater
      for (let it = 0; it < 4; it++) {
        poe(amigo, alvo.x - 1.5, alvo.z, ALVO_SOFA(sp), { pose: 'push', expr: 'worried', look: 1, roupa: 'dia', anda: t < K.push[1], maoY: my }, t);
        amigo.contato = colaMao(amigo, alvo); if (!amigo.contato || Math.abs(amigo.contato.dy) < .01) break; my += amigo.contato.dy / amigo.h * CH;
      }
      break;
    }
    case 'F': { // MATCH CUT 23:58: vigília no saco, abajur aceso, porta aberta (corredor)
      ctx.luz = 'noite'; ctx.relogio = '23:58'; cam(...CAMK); camera.position.z -= .3 * ease(u); camera.fov -= 1.5 * ease(u);
      const pisc = (Math.floor(t * 3) % 5 === 0) ? .3 : .7; // cochila (pálpebra pesada)
      amigoNoSaco(t, { pose: 'saco', expr: 'neutral', look: 1, roupa: 'pijama', olhos: pisc }, ALVO_SOFA(sp));
      break;
    }
    case 'G': { // MATCH CUT 03:00 (mesmo eixo do fim do F): abajur apagado, só luar; dormindo (ronco)
      ctx.luz = 'lua'; const seg = Math.floor((t - 7.351) * 7); ctx.relogio = '03:' + String(Math.floor(seg / 60)).padStart(2, '0') + ':' + String(seg % 60).padStart(2, '0');
      cam(...CAMK); camera.position.z -= .3 + .4 * ease(u); camera.fov -= 1.5 + 1.5 * u;
      amigoNoSaco(t, { pose: 'saco', expr: 'sleepy', look: 1, roupa: 'pijama', inclina: -.06 }, ALVO_SOFA(sp));
      break;
    }
    case 'H1': { // "Às três, estalou": médio do sofá, micro-tranco em 'estalou' + punch
      ctx.luz = 'lua'; const pk = ease(sm(K.estalou - pl[1], K.estalou - pl[1] + .18, bt));
      cam(.6, 3.6, 8.6 - pk * 1.2, .6, 1.4, -4.4, lerp(48, 42, pk)); balanco(t, .6); tranco(t, K.estalou, .8);
      ctx.overlays.push(() => { if (t >= K.estalou) { const [px, py] = proj(V(sp.x + 2.6, 3.4, sp.z)); estouro('CREC!', px, py, t - K.estalou, '#ffffff', .8); } });
      break;
    }
    case 'H2': { // acorda: olhos abrem, olha o sofá
      ctx.luz = 'lua'; camL([-2.6, 3.4, 8.6, -4.0, 2.4, 1.6, 42], [-2.7, 3.4, 8.2, -4.0, 2.4, 1.6, 40], u); balanco(t, 1);
      amigoNoSaco(t, { pose: 'saco', expr: bt > .15 ? 'shock' : 'sleepy', look: 1, roupa: 'pijama', trem: .5 }, ALVO_SOFA(sp));
      break;
    }
    case 'I': { // garras: saem → contato → apertam → TRANCO → soltam e recolhem pro vão
      ctx.luz = 'lua'; const g = K.garra;
      const k = sm(g.ini, g.contato, t), ap = sm(g.contato, g.aperto, t) * (1 - sm(g.solta, g.solta + .1, t)), puxa = sm(g.solta, g.fora, t);
      if (k > 0 && puxa < 1) { pata.visible = true; desenhaPata(t, k, puxa, ap); }
      ctx.k = k; ctx.ap = ap; ctx.puxa = puxa;
      const pw = sofaW(PATA_X, .45, PATA_Z), zk = ease(sm(0, .35, bt)), afasta = ease(sm(g.solta - pl[1], g.fora - pl[1] + .2, bt));
      cam(lerp(1.6, pw.x + .1, zk), lerp(3.4, pw.y + 1.2, zk) + afasta * .5, lerp(6.0, pw.z + 3.4, zk) + afasta * 1.2, lerp(1.6, pw.x, zk), lerp(1.0, pw.y + .1, zk), lerp(-3.4, pw.z, zk), lerp(46, 34, zk) + afasta * 6);
      tranco(t, g.aperto, 1); balanco(t, .4);
      break;
    }
    case 'J': { // levanta do saco olhando o sofá (sem teleporte: sobe de dentro do saco)
      ctx.luz = 'lua'; camL([-3.0, 4.2, 10.6, -4.8, 2.6, -.4, 46], [-3.2, 4.2, 10.2, -5.0, 2.6, -.4, 46], u); balanco(t);
      const lv = ease(sm(.05, .6, bt));
      amigoNoSaco(t, { pose: lv > .6 ? 'shock' : 'saco', expr: 'shock', look: 1, roupa: 'pijama', trem: .6 }, ALVO_SOFA(sp), lv);
      break;
    }
    case 'K': { // "Ele recuou pra porta": anda de RÉ, sempre olhando o sofá; vira pra porta no fim
      ctx.luz = 'lua'; camL([-5.0, 4.4, 10.8, -7.4, 2.8, -.8, 48], [-6.4, 4.3, 10.0, -8.6, 2.8, -.6, 46], u); balanco(t);
      const ap = amigoPorta(), k = ease(sm(0, 1.1, bt)), x0 = lerp(SACO.x - 1.05, ap.x + .3, k), z0 = lerp(SACO.z, ap.z, k);
      const vira = bt > 1.25, alvo = vira ? ALVO_PORTA : ALVO_SOFA(sp), face = alvo.x >= x0 ? 1 : -1;
      poe(amigo, x0, z0, alvo, { pose: vira ? 'idle' : 'shock', expr: 'shock', look: vira ? -1 : 1, roupa: 'pijama', anda: k < 1, re: !vira, trem: .7, ...corteSaco(amigo, x0, face, 0) }, t);
      break;
    }
    case 'L': { // "Tarde demais": porta BATE (corredor some) bem na frente dele
      ctx.luz = 'lua'; camL([-7.4, 3.9, 6.6, -10.6, 3.0, -1.2, 44], [-7.5, 3.9, 6.2, -10.6, 3.0, -1.2, 42], u); tranco(t, K.slam + .2, 1.2); balanco(t, .6);
      poe(amigo, amigoPorta().x + .3, amigoPorta().z, ALVO_PORTA, { pose: 'shock', expr: 'shock', look: -1, roupa: 'pijama', trem: 1 }, t);
      ctx.overlays.push(() => { const [px, py] = proj(V(-11.2, 5.4, -1.3)); estouro('BAM!', px, py, t - (K.slam + .2), '#ff5a3c'); });
      break;
    }
    case 'M': { // blecaute + mão NA maçaneta, sacode; "travou" = CLACK + cadeado
      ctx.luz = 'apagao'; ctx.piscaLuz = bt < .12 ? .5 * (1 - bt / .12) : 0;
      camL(CAM_M, [-7.2, 3.7, 5.6, -10.6, 2.8, -.2, 40], u); balanco(t, .7); tranco(t, K.travou, .9);
      const segura = t >= K.macaneta, mk = DOOR(), ap = amigoPorta();
      if (segura) {
        poe(amigo, ap.x, ap.z, ALVO_PORTA, { pose: 'knob', expr: 'shock', look: -1, roupa: 'pijama', trem: t >= K.travou ? 1 : .4, maoY: maoYCanvas(amigo, mk.y) }, t);
        amigo.contato = colaMao(amigo, mk);
      } else poe(amigo, lerp(ap.x + .3, ap.x, ease(bt / .5)), ap.z, ALVO_PORTA, { pose: 'shock', expr: 'shock', look: -1, roupa: 'pijama', trem: 1 }, t);
      ctx.overlays.push(() => { if (t >= K.travou) { const [px, py] = proj(V(-11.0, 4.6, .2)); estouro('CLACK!', px, py - H * .05, t - K.travou, '#ffffff', .8); cadeado(px, py + H * .07, t - K.travou); } });
      break;
    }
    case 'N': { // vira de volta pro sofá
      ctx.luz = 'apagao'; camL([-7.6, 4.0, 5.4, -9.6, 3.6, .2, 40], [-7.7, 4.0, 5.1, -9.6, 3.6, .2, 39], u); balanco(t, 1);
      poe(amigo, amigoPorta().x, amigoPorta().z, ALVO_SOFA(sp), { pose: 'idle', expr: 'worried', look: 1, roupa: 'pijama' }, t);
      break;
    }
    case 'O': { // "O riso morreu": close chocado olhando o sofá (o cético de antes)
      ctx.luz = 'apagao'; const pk = ease(sm(0, .25, bt));
      cam(-8.2, 4.4, 4.6 - pk * .5, -9.6, 4.3, .2, lerp(36, 32, pk)); balanco(t, 1.2);
      poe(amigo, amigoPorta().x, amigoPorta().z, ALVO_SOFA(sp), { pose: 'shock', expr: 'shock', look: 1, roupa: 'pijama', trem: 1 }, t);
      break;
    }
    case 'P': { // "O chão levantou": tampa sobe (brilho pelas frestas) e inclina o sofá
      ctx.luz = 'apagao'; camL([6.4, 1.9, -.4, .6, .5, -5.0, 48], [6.0, 1.8, -.8, .6, .5, -5.0, 44], u); balanco(t, .6);
      for (let i = 0; i < 4; i++) tranco(t, K.levanta[0] + i * .2, .5, .2);
      break;
    }
    case 'Q': { // "O sofá abriu um buraco": empurrão → FORA2, tampa vira; punch-in no buraco
      ctx.luz = 'apagao'; const pk = ease(sm(.75, 1.05, bt));
      cam(lerp(2.4, 1.6, pk), lerp(6.6, 5.0, pk), lerp(5.6, 1.6, pk), lerp(-1.2, .8, pk), lerp(.6, -.3, pk), lerp(-4.2, -5.0, pk), lerp(56, 44, pk)); balanco(t, .6); tranco(t, K.empurra, 1.2); tranco(t, K.abre[1], .8);
      break;
    }
    case 'R': { // buraco com brilho, do ponto de vista do amigo (por cima do ombro, eixo mantido)
      ctx.luz = 'apagao'; camL([-6.6, 5.0, 5.6, .6, -.2, -5.0, 46], [-6.3, 4.9, 5.2, .6, -.2, -5.0, 45], u); balanco(t, .8);
      poe(amigo, amigoPorta().x, amigoPorta().z, ALVO_BURACO, { pose: 'shock', expr: 'shock', look: 1, roupa: 'pijama', trem: .8 }, t);
      break;
    }
    case 'S1': { // CTA1 MALDIÇÃO (S08 inteiro, UM plano): push-in easeInOutCubic do aberto (amigo + buraco com garras) ao amigo apontando pra lente
      ctx.luz = 'apagao'; ctx.vinho = ease(sm(K.curseIni, K.curseIni + .6, t));
      const e = easeIO((t - K.curseIni) / (K.curseFim - K.curseIni)); ctx.vinhoFecha = e;
      const ap = amigoPorta(), A0 = [-4.9, 6.6, 17.4, -4.9, 1.8, -2.4, 60], A1 = [ap.x + 1.5, 3.95, ap.z + 7.7, ap.x + .1, 4.1, ap.z, 40];
      cam(...A0.map((v, i) => lerp(v, A1[i], e)));
      ctx.pushDist = camera.position.distanceTo(V(ap.x, 3.7, ap.z)); // dolly (antes do tremor de mão): só diminui
      for (const ti of K.icones) { const a = t - ti; if (a >= 0 && a < .3) camera.fov -= Math.sin(a / .3 * Math.PI) * 2.0; } // micro punch-in em cada ícone
      camera.position.x += Math.sin(t * 23) * .01 + Math.sin(t * 1.1) * .025; camera.position.y += Math.sin(t * 19 + 1) * .008; // mão tremendo
      tranco(t, K.garraB.aperto, .9); tranco(t, K.garraB.reaperta + .1, .5);
      // garras agarram a BORDA do buraco (causa) → tranco (efeito) → reapertam em "se não quer" → recolhem antes do reveal
      const G2 = K.garraB, kg = sm(G2.ini, G2.contato, t), pux = sm(G2.solta, G2.fora, t);
      const apg = clamp(sm(G2.contato, G2.aperto, t) - .35 * sm(G2.reaperta - .25, G2.reaperta - .1, t) + .35 * sm(G2.reaperta - .1, G2.reaperta + .05, t), 0, 1);
      if (pux < 1) { desenhaPata(t, kg, pux, apg); pataBuraco.forEach((m, i) => { m.visible = true; m.scale.setScalar(1.05); m.position.set(HATCH.x + (i ? .42 : -.42), -.30 * 1.05, HZ1 + .04); }); }
      ctx.garraBuraco = pux < 1 ? { k: kg, aperto: apg, puxa: pux } : null;
      // amigo: congelado olhando o buraco → em "Você" vira pra LENTE e aponta (eyeline = câmera), pulsa em "esse ano", nega em "se não quer"
      const vira = t >= K.voce - .1, alvoCam = { x: camera.position.x, z: camera.position.z, nome: 'camera' };
      const pulso = t >= K.esseAno && t < K.seNao ? Math.max(0, Math.sin((t - K.esseAno) / (K.seNao - K.esseAno) * Math.PI * 4)) : 0;
      const nega = t >= K.seNao && t < K.icones[0] ? Math.sin((t - K.seNao) * 9) * .035 : 0;
      poe(amigo, ap.x, ap.z, vira ? alvoCam : { x: HATCH.x, z: INV_RIM, nome: 'buraco' },
        vira ? { pose: 'pointLens', expr: 'shock', look: 0, roupa: 'pijama', trem: .25, pulso, inclina: nega } : { pose: 'shock', expr: 'shock', look: 1, roupa: 'pijama', trem: 1 }, t);
      ctx.overlays.push(() => seloMaldicao(t, ctx));
      break;
    }
    case 'T1': { // SILÊNCIO: o invasor sobe do buraco (cabeça → olhos → mãos agarram a borda) ANTES da fala
      ctx.luz = 'apagao'; const sobe = sm(K.sobe[0], K.sobe[1], t);
      cam(HATCH.x + .3, 2.9 - .2 * u, -.4 + .3 * u, HATCH.x, .6, HATCH.z, 44); balanco(t, .5); tranco(t, K.sobe[1], .7);
      if (t >= K.sobe[0] - .05) invasorNoBuraco(t, {}, sobe);
      break;
    }
    case 'T2': { // reação do amigo (encostado na porta trancada)
      ctx.luz = 'apagao'; const pk = ease(sm(0, .2, bt)); cam(-8.2, 4.4, 4.4 - pk * .4, -9.6, 4.2, .2, lerp(36, 33, pk)); balanco(t, 1);
      poe(amigo, amigoPorta().x, amigoPorta().z, ALVO_BURACO, { pose: 'shock', expr: 'shock', look: 1, roupa: 'pijama', trem: 1, inclina: -.05 }, t);
      invasorNoBuraco(t, {});
      break;
    }
    case 'T3': { // invasor encara o amigo
      ctx.luz = 'apagao'; camL([HATCH.x + 2.2, 2.6, 1.2, HATCH.x - .2, 1.1, HATCH.z, 40], [HATCH.x + 2.0, 2.5, .8, HATCH.x - .2, 1.1, HATCH.z, 38], u); balanco(t, .6);
      invasorNoBuraco(t, {});
      break;
    }
    case 'U1': { // "Não era fantasma": close do invasor
      ctx.luz = 'apagao'; camL([HATCH.x - 1.0, 1.7, .3, HATCH.x - .1, .85, HATCH.z, 32], [HATCH.x - .9, 1.6, -.3, HATCH.x - .1, .85, HATCH.z, 29], u); balanco(t, .6); // rosto inteiro + mãos na borda, push-in lento
      invasorNoBuraco(t, { look: -1 });
      break;
    }
    case 'U2': { // "Tinha alguém lá embaixo": dois planos — amigo na porta x invasor no buraco
      ctx.luz = 'apagao'; camL([-4.4, 7.0, 17.6, -4.4, 1.6, -2.6, 60], [-4.4, 6.8, 16.6, -4.4, 1.6, -2.6, 58], u); balanco(t, .5);
      poe(amigo, amigoPorta().x, amigoPorta().z, { x: HATCH.x, z: INV_RIM, nome: 'invasor' }, { pose: 'shock', expr: 'shock', look: 1, roupa: 'pijama', trem: .8 }, t);
      invasorNoBuraco(t, {});
      break;
    }
    case 'V1': case 'V2': case 'V3a': case 'V3b': case 'V4': { // S10 CORTE TRANSVERSAL do vão (flashback didático)
      ctx.secao = true; corte.visible = true; vao.visible = true; renderer.clippingPlanes = [planoCorte];
      ctx.luz = pl[0] === 'V4' ? 'dia' : 'lua'; ctx.flashFb = t - K.fb[0] < .25 ? .6 * (1 - (t - K.fb[0]) / .25) : 0;
      if (pl[0] === 'V1') { // a câmera desce da sala pro vão
        const k = ease(u); cam(-.6, lerp(5.2, 1.2, k), lerp(12.0, 13.2, k), -.6, lerp(2.6, -1.6, k), -4.0, 52); balanco(t, .4);
        ctx.overlays.push(() => { rotulo('VÃO SECRETO', W * .5, H * .66, proj(V(-2.6, -2.6, -6.5)), bt - .7); });
      } else if (pl[0] === 'V2') { // morava ali há meses: senta no colchão comendo de lata; marcas de contagem na parede
        camL([-3.6, .9, 7.6, -2.8, -2.6, -6.4, 44], [-3.0, .8, 7.0, -2.4, -2.6, -6.4, 42], u); balanco(t, .4);
        poe(invasor, -3.3, -5.4, { x: -2.2, z: -6.6, nome: 'lata' }, { pose: 'senta', look: 1 }, t, VAO.y0 + .45 - .69);
        ctx.overlays.push(() => { rotulo('MESES', W * .7, H * .2, proj(V(.7, -1.9, -7.0)), bt - .5); });
      } else if (pl[0] === 'V3a') { // 03:00: vai até a escada e sobe
        ctx.relogio = '03:00'; camL([.2, 1.2, 9.4, .2, -1.8, -5.0, 48], [.5, 1.4, 8.8, .5, -1.4, -5.0, 46], u); balanco(t, .4);
        const k = ease(sm(0, .55, bt)), sobe = ease(sm(.55, 1.6, bt));
        poe(invasor, lerp(-2.4, HATCH.x, k), HATCH.z + .35, { x: HATCH.x + (k < 1 ? 1 : 0), z: HATCH.z, nome: 'escada' }, { pose: k < 1 ? 'olha' : 'escada', look: 1 }, t, VAO.y0 + lerp(0, 1.5, sobe));
      } else if (pl[0] === 'V3b') { // empurra a tampa (palmas NA tampa) → tampa sobe, inclina e o sofá é empurrado pra FORA1
        ctx.relogio = '03:00'; camL([.4, 2.6, 11.6, -.8, 0, -4.8, 50], [.2, 2.8, 12.4, -1.6, .2, -4.6, 52], u); balanco(t, .5); tranco(t, K.fbShove, 1);
        const hs = w.hatch, topoMao = hs.H - .08 - .035;
        const y0 = topoMao - (1 - 40 / CH) * invasor.h;
        const subir = ease(sm(0, .12, bt));
        poe(invasor, HATCH.x, HATCH.z + .35, { x: HATCH.x + 1, z: HATCH.z, nome: 'tampa' }, { pose: subir < 1 ? 'escada' : 'empurra', look: 0 }, t, lerp(VAO.y0 + 1.5, y0, subir));
        if (subir >= 1) invasor.contato = invasor.maos.map(m => canvasMundo(invasor, ...m).y - (hs.H - .075));
        ctx.overlays.push(() => { rotulo('ALÇAPÃO', W * .74, H * .26, proj(V(HATCH.x + .9, hs.H, HATCH.z)), bt - .3); });
      } else { // V4 manhã: sofá torto onde parou (= S02); invasor dormindo lá embaixo
        ctx.relogio = '07:00'; camL([-2.8, 3.4, 12.8, -3.0, -.2, -4.4, 52], [-2.8, 3.2, 12.0, -3.0, -.3, -4.4, 50], u); balanco(t, .4);
        poe(invasor, -3.3, -5.4, { x: -1.1, z: -6.3, nome: 'lampiao' }, { pose: 'sono', look: 0 }, t, VAO.y0 + .45 - .69);
        ctx.overlays.push(() => { const [px, py] = proj(V(-2.6, -1.0, -5.4)); estouro('zZz', px, py, bt - .2, '#9fd8f7', .55); });
      }
      break;
    }
    case 'W1': case 'W2': case 'W3': case 'W4': { // CTA2 (S11): os dois falam COM o público (eyeline na lente); "1 OU 2?" domina a pergunta; COMENTA EU QUERO! só no fechamento
      ctx.luz = 'apagao'; const ap = amigoPorta(), n = pl[0];
      if (n === 'W1') { camL([-4.7, 6.5, 15.6, -4.7, 1.7, -2.6, 58], [-4.7, 6.9, 17.4, -4.7, 1.7, -2.6, 60], easeIO(u)); balanco(t, .5); } // leve dolly-out: cabem os dois
      else if (n === 'W2') { camL([ap.x + 2.4, 4.3, ap.z + 8.4, ap.x + 1.0, 4.3, ap.z, 46], [ap.x + 2.3, 4.3, ap.z + 8.0, ap.x + 1.0, 4.3, ap.z, 45], u); balanco(t, .5); }
      else if (n === 'W3') { camL([HATCH.x - 1.4, 2.5, 3.6, HATCH.x - .2, 1.9, HATCH.z, 46], [HATCH.x - 1.3, 2.5, 3.2, HATCH.x - .2, 1.9, HATCH.z, 45], u); balanco(t, .5); }
      else { const k = ease(sm(0, .45, bt)); camL([ap.x + 2.0, 4.3, ap.z + 10.0, ap.x + .1, 4.45, ap.z, 44], [ap.x + 1.5, 4.3, ap.z + 8.0, ap.x + .1, 4.45, ap.z, 40], k); balanco(t, .35); } // push-in rápido final
      for (const ti of [K.policia, K.camera]) { const a = t - ti; if (a >= 0 && a < .3) camera.fov -= Math.sin(a / .3 * Math.PI) * 2.5; } // punch-in no card citado
      const alvoCam = { x: camera.position.x, z: camera.position.z, nome: 'camera' };
      const poseA = t < K.policia ? 'abre' : t < K.camera ? 'pointUp' : t < K.provar ? 'pointUpR' : t < K.comenta ? 'abre' : 'pointLens';
      poe(amigo, ap.x, ap.z, alvoCam, { pose: poseA, expr: 'worried', look: 0, roupa: 'pijama', trem: .3 }, t);
      invasorNoBuraco(t, { look: 0, alvo: alvoCam, pose: t >= K.camera && t < K.comenta ? 'apontaCima' : 'espia' });
      ctx.voto = votoEstado(t); ctx.overlays.push(() => votoHUD(t));
      break;
    }
  }
  sofaSombra.position.set(sofa.position.x, .03, sofa.position.z); sofaSombra.rotation.z = sofa.rotation.y;
  sofaSombra.material.opacity = .3 * clamp(1 - (sofa.position.y - SOFA_Y) * .8, .2, 1);
  camera.updateProjectionMatrix(); camera.lookAt(camAlvo);
  setLuz(ctx.luz);
  if (ctx.vinho > 0) { const v = ctx.vinho; scene.background.lerp(VINHO.bg, v); hemi.color.lerp(VINHO.hemi, v); hemi.groundColor.lerp(VINHO.chao, v); key.color.lerp(VINHO.key, v); rim.color.lerp(VINHO.rim, v); rim.intensity += .9 * v; }
  renderer.render(scene, camera); hudDraw(t, ctx);
  ULT = { t, ctx, w };
}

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
window.__probe = (f, w, h) => {
  if (w && h) ajustarTamanho(w, h);
  renderFrame(f / FPS);
  const { t, ctx } = ULT;
  const tela = v => { const q = v.clone().project(camera); return [q.x * .5 + .5, -q.y * .5 + .5, q.z < 1 ? 1 : 0]; };
  const pers = {};
  for (const p of PERS) if (p.mesh.visible) {
    const [x0, y0, x1, y1] = bboxCanvas(p), topoMundo = canvasMundo(p, (x0 + x1) / 2, y0).y;
    pers[NOMES.get(p)] = { pose: p.st.pose, expr: p.st.expr ?? null, x: p.mesh.position.x, y: p.mesh.position.y, z: p.mesh.position.z, face: p.face, alvo: p.alvo, contato: p.contato ?? null, topoY: topoMundo };
  }
  let pesY = 1e9; for (const sx of [-2.27, 2.27]) for (const sz of [-.87, .87]) pesY = Math.min(pesY, sofa.localToWorld(V(sx, 0, sz)).y);
  let pataInfo = null;
  if (pata.visible) { let baseY = 1e9; for (const dx of [-PATA_W / 2, PATA_W / 2]) baseY = Math.min(baseY, sofa.localToWorld(V(PATA_X + dx, 0, PATA_Z)).y); pataInfo = { k: ctx.k, ap: ctx.ap, puxa: ctx.puxa, baseY, folga: PATA_Z - (1.0 + .045) }; }
  // fundo do assento sobre a tampa do alçapão (clipping sofá × tampa): menor folga entre o topo da tampa e o fundo do assento
  const hs = ULT.w.hatch; let folgaTampa = null;
  if (hs.H > 0 && hs.phi === 0) { folgaTampa = 1e9; for (const ax of [-.85, 0, .85]) for (const az of [-.55, 0, .55]) { const pW = V(HATCH.x + ax, hs.H, HATCH.z + az), loc = sofa.worldToLocal(pW.clone()); if (Math.abs(loc.x) < 2.5 && Math.abs(loc.z) < 1.0) { const fundo = sofa.localToWorld(V(loc.x, .30, loc.z)).y; folgaTampa = Math.min(folgaTampa, fundo - hs.H); } } if (folgaTampa === 1e9) folgaTampa = null; }
  const fw = V(); camera.getWorldDirection(fw);
  return { f, t, plano: ctx.plano, seg: ctx.seg, luz: ctx.luz, vel: ctx.vel, relogio: ctx.relogio, secao: ctx.secao, pushDist: ctx.pushDist, voto: ctx.voto, leg: ctx.leg ?? null, selo: ctx.selo, garraBuraco: ctx.garraBuraco, vinho: ctx.vinho,
    sofa: { x: sofa.position.x, y: sofa.position.y, z: sofa.position.z, ry: sofa.rotation.y, rx: sofa.rotation.x, rz: sofa.rotation.z, sq: sofa.scale.y }, pesY, pata: pataInfo, folgaTampa,
    alcapao: { H: hs.H, phi: hs.phi }, porta: portaPivo.rotation.y, corredor: corredor.visible, flashback: ULT.w.fb,
    cam: { p: camera.position.toArray(), alvo: camAlvo.toArray(), fov: camera.fov, fwd: fw.toArray() },
    refs: { tapete: tela(V(TAPETE.x, .02, TAPETE.z)), rodape: tela(V(0, .25, -7.1)), sombra: tela(sofaSombra.position) },
    room: { espelhado: roomGroup.scale.x < 0 || roomGroup.scale.y < 0 || roomGroup.scale.z < 0, todosNoRoom: [sala, sofa, sofaSombra, mesa, rack, abajur, planta, saco, vao, corte, alcapao, zeca.mesh, amigo.mesh, invasor.mesh, pata, ...pataBuraco].every(o => { let q = o; while (q && q !== roomGroup) q = q.parent; return q === roomGroup; }) },
    pers };
};
window.__meta = () => ({ DUR, FPS, TOTAL, SAFE, K, PLANOS, LEG_Y, SALTOS_DECLARADOS });

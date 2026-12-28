// Demo voxel "E se voce so pudesse andar em linha reta?" - 8 beats, tempos 100% do audio-manifest.json.
// Deterministico: todo estado e funcao de t. Sem Math.random/Date.now.
import * as THREE from 'three';
import { VB, vox, voxText, voxIcon, house, tree, flower, woodPole, clouds, hills, sky, arrow3D, star, bird, makeZeca, rng, clamp, lerp, sm, outBack, spring, solid, pen, boxAt, meshes } from './vox.js';

const M = await (await fetch('./audio-manifest.json')).json();
const C = M.cuePoints, B = C.curseButtons, DUR = M.totalDuration;
const wd = (x, d = 0) => M.words.slice(d).find((w) => w.w.toLowerCase().replace(/[^a-zà-ú]/g, '') === x).start;
C.words_virar = wd('virar'); C.words_ideia = wd('ideia'); C.words_aprendeu = wd('aprendeu'); C.curseWords = { pai: wd('pai'), se: wd('se', M.curse.first) };
export const TOTAL = Math.round(DUR * M.fps);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 220);
const sun = new THREE.DirectionalLight(0xfff2d8, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.025;
const amb = new THREE.AmbientLight(0xffffff, 0.75), hemi = new THREE.HemisphereLight(0xcfeaff, 0xb99a72, 1.15), rim = new THREE.DirectionalLight(0xbfe4ff, 0.8);
scene.add(sun, sun.target, amb, hemi, rim, rim.target);
const Z = makeZeca(), baby = makeZeca(); scene.add(Z.root, baby.root);

const sets = {}; function addSet(n, fn) { const g = new THREE.Group(); g.visible = false; sets[n] = { g, ...fn(g) }; scene.add(g); }
const GR = 0x74c94f, SW = 0xd9d4c8, AS = 0x5b6270;
function ground(b, z0, z1, { cross = null, grass = GR } = {}) { // calcada x[-1.5,1.5], rua x[-8,-1.5], grama fora
  for (let z = z0; z < z1; z++) {
    for (let x = -1; x <= 1; x++) b.box(x, -1, z, .97, 1, .97, SW, .05);
    for (let x = 0; x < 7; x++) { const st = cross !== null && Math.abs(z - cross) < 2 && x % 2 === 0; b.box(-2.1 - x, -1.12, z, 1, 1, 1, st ? 0xf4f4f0 : AS, .05); }
    if (z % 3 === 0) b.box(-5.1, -.13, z, .16, .03, 1.3, 0xffe27a, 0);
    b.box(-1.56, -1, z, .14, 1.03, 1, 0xf3efe6, .03);
    for (let x = 2; x < 13; x++) b.box(x, -1, z, 1, 1 + (b.r() < .15 ? .07 : 0), 1, grass, .09);
    for (let x = 0; x < 6; x++) b.box(-9 - x, -1, z, 1, 1.02, 1, x < 1 ? SW : grass, .08);
  }
}
const PAL = [[0xffb45e, 0xc9433c], [0x7cc8f2, 0x3a62a8], [0xff8f8f, 0x8c3b52], [0xb6e07a, 0x4b7d3a], [0xf6e08a, 0xb8642f], [0xd3a8f0, 0x6b4a9c]];
function street(g, seed, o = {}) {
  const b = new VB(seed), sk = o.skipR ?? [99, 99]; ground(b, -16, 24, o);
  for (let i = 0; i < 5; i++) { const p = PAL[(i + seed) % 6], q = PAL[(i * 2 + seed + 3) % 6]; const zr = -13 + i * 7.4; if (!(zr > sk[0] - 3 && zr < sk[1] + 3)) house(b, 7.2, zr, -Math.PI / 2, p[0], p[1], 9, 6 + (i % 2) * 3, 7); house(b, -13, -12 + i * 7.2, Math.PI / 2, q[0], q[1], 9, 9 - (i % 2) * 3, 7); }
  for (let i = 0; i < 6; i++) { const zt = -11.5 + i * 7.4; if (!(zt > sk[0] - 1.5 && zt < sk[1] + 1.5)) tree(b, 3.7, zt, 1.5 + (i % 2) * .4, i % 2 ? 0x57b842 : 0x3f9e4a); tree(b, -9.6, -11 + i * 7.2 + 1.5, 1.6, 0x5cc04a); }
  for (let i = 0; i < 26; i++) flower(b, 2 + b.r() * 2.2, -12 + b.r() * 30, [0xff5d73, 0xffd84a, 0xffffff, 0xb77bff][i % 4]);
  if (o.extra) o.extra(b);
  g.add(b.build()); g.add(hills(seed, o.h1 ?? 0x7fc58a, o.h2 ?? 0xa9d3e6), clouds(seed + 5, 13, 24, 46, 11, 24), sky(o.top ?? 0x4fb4f2, o.bot ?? 0xd8f3ff));
  // carro voxel parado
  const car = new THREE.Group(); const cc = o.car ?? 0x2fc4b2; car.add(vox(1.5, .5, 3, cc, 0, .3, 0), vox(1.3, .5, 1.5, cc, 0, .8, -.1), vox(1.34, .36, 1.2, 0xbdefff, 0, .85, -.1), vox(1.1, .36, 1.54, 0xbdefff, 0, .85, -.1), vox(.3, .18, .06, 0xfff4b0, .5, .5, 1.5), vox(.3, .18, .06, 0xfff4b0, -.5, .5, 1.5));
  for (const [x, z] of [[.72, 1], [-.72, 1], [.72, -1], [-.72, -1]]) car.add(vox(.22, .56, .56, 0x23262d, x, 0, z), vox(.24, .24, .24, 0xd6dde4, x, .16, z)); car.position.set(o.carX ?? -4, -.1, o.carZ ?? 6); g.add(car); return car;
}
const mkStars = (g, n, s) => { const L = []; for (let i = 0; i < n; i++) { const m = i % 4 === 3 ? bird([0x4fc3ff, 0xff7ab0][(i >> 2) % 2]) : star(0xffd21f, s); g.add(m); L.push(m); } return L; };
const orbitStars = (L, t, x, y, z, r, k) => L.forEach((m, i) => { const a = i / L.length * 6.283 + t * 5; m.visible = k > 0; m.position.set(x + Math.cos(a) * r, y + Math.sin(t * 7 + i * 1.7) * .09, z + Math.sin(a) * r); if (m.userData.w1) { m.rotation.y = -a; m.userData.w1.rotation.z = Math.sin(t * 40) * .7; m.userData.w2.rotation.z = -Math.sin(t * 40) * .7; } else m.rotation.y = t * 6 + i; m.scale.setScalar(Math.max(.001, k)); });

// particulas de cubos com fisica fechada (deterministica)
function burst(g, n, colors, seed, o) { const r = rng(seed), L = []; for (let i = 0; i < n; i++) { const s = lerp(o.s0, o.s1, r()); const m = vox(s, s, s, colors[i % colors.length]); g.add(m); L.push({ m, s, v: [(r() - .5) * o.vx, o.vy * (.4 + r() * .8), (r() - .5) * o.vz + (o.vz0 ?? 0)], w: (r() - .5) * 14, p: [(r() - .5) * .4, r() * .3, (r() - .5) * .4] }); }
  return (x, y, z, tau, life = 1.2) => L.forEach((q) => { q.m.visible = tau > 0 && tau < life; if (!q.m.visible) return; let h = y + q.p[1] + q.v[1] * tau - 5.5 * tau * tau; h = Math.max(q.s / 2, h); q.m.position.set(x + q.p[0] + q.v[0] * tau, h, z + q.p[2] + q.v[2] * tau); q.m.rotation.set(q.w * tau, q.w * .7 * tau, 0); const k = q.s * clamp((life - tau) * 4); q.m.scale.setScalar(Math.max(.001, k)); }); }

// ================= CENARIOS =================
addSet('poste', (g) => { street(g, 11, { extra: (b) => { woodPole(b, 0, .66, 7); woodPole(b, 0, 14, 7); }, carZ: 8, skipR: [-1, 9] }); const ar = arrow3D(0xffd21f, 2.6); ar.position.set(0, .01, -5.2); g.add(ar); const ar2 = arrow3D(0xffd21f, 2.0); ar2.position.set(0, .01, 1.4); g.add(ar2); return { stars: mkStars(g, 8, .085), chips: burst(g, 22, [0x9b6a3c, 0xc48a52, 0xffd21f], 3, { s0: .05, s1: .12, vx: 5, vy: 3.6, vz: 4 }) }; });
addSet('quarto', (g) => {
  const b = new VB(21);
  for (let x = -4; x <= 5; x++) for (let z = -5; z <= 8; z++) b.box(x, -.5, z, .98, .5, .98, (x + z) % 2 ? 0xd9a066 : 0xcf9358, .05);
  for (let y = 0; y < 7; y++) { for (let x = -5; x <= 5; x++) if (!(x >= 1 && x <= 2 && y >= 2 && y <= 3)) b.box(x, y, -5.6, .98, .98, .4, y < 1 ? 0xffffff : 0x8fd0e8, .04); for (let z = -5; z <= 8; z++) b.box(-4.7, y, z, .4, .98, .98, y < 1 ? 0xffffff : 0xa6dcee, .04); }
  b.box(1.5, 1.9, -5.4, 2.3, .14, .3, 0xffffff, 0); b.box(1.5, 4, -5.4, 2.3, .14, .3, 0xffffff, 0); b.box(1.5, 2, -5.45, .1, 2, .1, 0xffffff, 0); b.box(.35, 1.7, -5.25, .5, 2.6, .2, 0xff8f5a, 0); b.box(2.65, 1.7, -5.25, .5, 2.6, .2, 0xff8f5a, 0);
  b.box(0, 0, -2.6, 2.1, .4, 3.6, 0x8a5a34, 0); b.box(0, .4, -2.6, 2.0, .3, 3.5, 0xffffff, 0); b.box(0, 0, -4.5, 2.3, 1.6, .25, 0x7a4a2a, 0); b.box(0, .7, -4.14, 1.4, .34, .42, 0xeaf4ff, 0); b.box(0, .7, -3.52, 1.4, .05, .82, 0xeaf4ff, 0); for (const q of [-.6, .6]) b.box(q, .7, -3.55, .26, .17, .8, 0xdcebfa, 0);
  b.box(-2.3, 0, -4.4, .9, .8, .9, 0xa9703f, 0); b.box(-2.3, .8, -4.4, .18, .5, .18, 0xffffff, 0); b.box(-2.3, 1.3, -4.4, .6, .4, .6, 0xffe27a, 0);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) b.box(-.8 + i * .4 - 0, 0, 1 + j * .55, .4, .05, .55, (i + j) % 2 ? 0xff6f61 : 0xffa39a, .03);
  b.box(-4.45, 2.4, -1.5, .1, 1.3, 1.1, 0xffffff, 0); b.box(-4.4, 2.6, -1.5, .1, .5, .5, 0xffc91f, 0); b.box(-4.4, 3.1, -1.5, .1, .25, .6, 0xe5262f, 0);
  b.box(3.6, 0, -4.7, 1.8, 2.6, 1.0, 0xc7834a, .03); b.box(3.6, 1.2, -4.15, 1.6, .08, .1, 0x7a4a2a, 0); for (const q of [3.1, 4.1]) b.box(q, 1.5, -4.12, .16, .16, .12, 0xffd84a, 0);
  g.add(b.build(), sky(0x6cc4f7, 0xfff0c9), clouds(9, 10, 20, 34, 2, 14)); const cob = [...Array(5)].map((_, i) => { const q = new THREE.Group(), m = vox(2.08, .66, .385, i % 2 ? 0x3f7de0 : 0x4a88ea, 0, -.33, 0); q.add(m); g.add(q); return { q, m, z: -2.72 + i * .38 }; });
  const ar = arrow3D(0xffd21f, 2.4); g.add(ar); return { cob, ar };
});
addSet('cafe', (g) => {
  street(g, 32, { extra: (b) => {
    b.box(2.1, 0, 0, 1.7, 1.05, 2.6, 0xb5653a, .03); b.box(2.05, 1.05, 0, 1.9, .14, 2.8, 0xf6e7cf, 0); for (const [x, z] of [[1.25, -1.35], [2.9, -1.35], [2.9, 1.35]]) b.box(x, 1.05, z, .12, 2.1, .12, 0xffffff, 0);
    for (let i = 0; i < 7; i++) b.box(2.0, 3.1, -1.5 + i * .5, 2.4, .2, .5, i % 2 ? 0xffffff : 0xe5434a, 0), b.box(.84, 2.88, -1.5 + i * .5, .12, .3, .5, i % 2 ? 0xffffff : 0xe5434a, 0);
    b.box(2.6, 1.19, -.7, .7, .9, .7, 0x9aa7b5, 0); b.box(2.6, 1.5, -.33, .4, .3, .06, 0xff6b3a, 0); }, top: 0x59b9ee, bot: 0xffe9c4, h1: 0x8fcf7a, car: 0xffa02e, carZ: 1, skipR: [2, 11] });
  const pb = new VB(33); woodPole(pb, 0, 5.06, 7); const pole = pb.build(); g.add(pole); const mug = new THREE.Group(); mug.add(vox(.42, .44, .42, 0xffffff, 0, 0, 0), vox(.34, .04, .34, 0x6b3a1c, 0, .43, 0), vox(.1, .26, .1, 0xffffff, 0, .09, .29), vox(.44, .1, .44, 0xe5262f, 0, .14, 0), vox(.7, .05, .7, 0xffffff, 0, -.05, 0)); mug.position.set(1.42, 1.25, .75); g.add(mug);
  const steam = []; for (let i = 0; i < 6; i++) { const m = vox(.1, .1, .1, 0xffffff, 0, 0, 0, { emissive: 0x888888, cast: false }); g.add(m); steam.push(m); }
  return { mug, steam, pole, stars: mkStars(g, 8, .1), chips: burst(g, 30, [0x9b6a3c, 0xc48a52, 0xffd21f, 0xffffff], 4, { s0: .06, s1: .15, vx: 6, vy: 4.6, vz: 5 }) };
});
addSet('ideia', (g) => {
  const b = new VB(41); for (let x = -9; x <= 9; x++) for (let z = -9; z <= 7; z++) { const p = Math.hypot(x, z) < 3.4; b.box(x, -1, z, .97, 1 + (p ? .04 : 0), .97, p ? 0xf3d9a4 : 0x86d160, .07); }
  for (const [x, z, h] of [[-5, -5, 1.8], [5, -6, 2], [-7.5, -1, 1.5], [7, -2, 1.7], [0, -8.5, 2.2], [-3, -8, 1.6]]) tree(b, x, z, h, [0xff9fc4, 0xffb3d1, 0xf78fb8][Math.abs(x) % 3]);
  b.box(-2.6, 0, -2.6, 2, .5, .6, 0xc7834a, 0); b.box(-2.6, .5, -2.85, 2, .7, .12, 0xc7834a, 0); for (let i = 0; i < 24; i++) flower(b, -7 + b.r() * 14, -6 + b.r() * 4, [0xffffff, 0xffd84a, 0xff5d73][i % 3]);
  house(b, -1.5, -13, 0, 0xffe08a, 0xd0563f, 12, 9, 6); house(b, 7.5, -13, 0, 0x8fd8c8, 0x4a6fae, 9, 6, 6); house(b, -9.5, -12, 0, 0xffa88f, 0x8c3b52, 9, 6, 6);
  g.add(b.build(), hills(8, 0x9bd58a, 0xc3b7ec), clouds(17, 12, 24, 40, 9, 20), sky(0x6aa8ff, 0xffe3ef));
  const L = new THREE.Group(); const E = { emissive: 0xffd21f, ei: .9, recv: false }; L.add(vox(.5, .42, .5, 0xfff07a, 0, .22, 0, E), vox(.36, .12, .36, 0xfff07a, 0, .64, 0, E), vox(.34, .12, .34, 0xfff07a, 0, .1, 0, E), vox(.26, .07, .26, 0x9aa7b5, 0, .03, 0), vox(.22, .07, .22, 0x6b7683, 0, -.05, 0));
  const rays = []; for (let i = 0; i < 8; i++) { const m = vox(.09, .24, .09, 0xffd21f, 0, 0, 0, E); L.add(m); rays.push(m); } g.add(L); const pl = new THREE.PointLight(0xffe27a, 0, 7, 1.6); g.add(pl); return { L, rays, pl };
});
addSet('faixa', (g) => { street(g, 53, { cross: -3, extra: (b) => { b.box(-1.25, 0, -9.5, .5, 1.1, .5, 0x2f8f5b, 0); b.box(-1.25, 1.1, -9.5, .6, .12, .6, 0x25734a, 0); }, top: 0x37a7f0, bot: 0xc9f5ea, h1: 0x6fbf9a, h2: 0x9fb8f0, car: 0xe5434a, carX: -5, carZ: -9, skipR: [-8, 8] });
  const cone = new THREE.Group(); cone.add(vox(.5, .08, .5, 0x2b2f38, 0, 0, 0), vox(.34, .22, .34, 0xff7a1f, 0, .08, 0), vox(.26, .14, .26, 0xffffff, 0, .3, 0), vox(.18, .22, .18, 0xff7a1f, 0, .44, 0)); g.add(cone); const ar = arrow3D(0xff8a1f, 1.5); ar.rotation.y = Math.PI; g.add(ar); return { cone, ar }; });
addSet('alerta', (g) => {
  const b = new VB(61); for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) b.box(x, -1, z, .97, 1 + ((x + z) % 2 ? 0 : .03), .97, (x + z) % 2 ? 0xa3303a : 0xc4434a, .06);
  for (let x = -7; x <= 7; x++) for (let y = 0; y < 12; y++) { const h = Math.abs(x) * .5 + 4 + b.r() * 1.5; b.box(x, y, -4.6 - (Math.abs(x) < 3 ? 0 : -Math.min(2.4, (Math.abs(x) - 2) * .6)), 1, 1, 1 + (b.r() < .2 ? .25 : 0), y < h + 5 ? ((x + y) % 2 ? 0x8f2a3c : 0x7a2134) : 0x5f1a2c, .08); }
  for (const x of [-2.9, 2.9]) { b.box(x, 0, -1.6, .8, .5, .8, 0x4d4f5c, 0); for (let i = 0; i < 6; i++) b.box(x, .5 + i * .3, -1.6, .34, .3, .34, i % 2 ? 0xffd21f : 0x2b2f38, 0); }
  b.box(0, 5, -5.4, 16, 12, .5, 0x5f1a2c, 0); b.box(0, -.6, -4.9, 16, 1.2, 1, 0x5f1a2c, 0); g.add(b.build(), sky(0xd8434a, 0xffa07a)); const pod = new THREE.Group(); pod.add(vox(1.7, .22, 1.5, 0x4d4f5c, 0, 0, 0), vox(1.4, .24, 1.25, 0xffd21f, 0, .22, 0)); pod.position.set(0, 0, .9); g.add(pod); const sir = []; for (const x of [-2.9, 2.9]) { const s = new THREE.Group(); s.add(vox(.5, .5, .5, 0xff3030, 0, 0, 0, { emissive: 0xff2020, ei: 1 }), vox(.62, .1, .62, 0x4d4f5c, 0, -.1, 0), vox(.9, .16, .16, 0xffd0b0, 0, .17, 0, { emissive: 0xff8060, ei: 1 })); s.position.set(x, 2.5, -1.6); g.add(s); const l = new THREE.PointLight(0xff2a2a, 0, 9, 1.4); l.position.set(x * .9, 3, -.6); g.add(l); sir.push({ s, l }); }
  const btn = [['COMENTA', 'balao', 0x23b6ff], ['SEGUE', 'mais', 0x2fd05f], ['COMPARTILHA', 'seta', 0xffa51f], ['CURTE', 'coracao', 0xff4f8b]].map(([w, ic, c], i) => {
    const q = new THREE.Group(); q.position.set(0, 5.62 - i * .76, 0); const base = vox(3.5, .64, .36, 0x59606e, 0, -.32, -.1), lip = vox(3.62, .74, .2, 0x2b2f38, 0, -.37, -.22); q.add(lip, base);
    const tx = voxText(w, .0405, 0xffffff, 1.6); tx.position.set(.3, 0, .13); const im = voxIcon(ic, .062, 0xffffff); im.position.set(-1.42, 0, .14); q.add(tx, im); g.add(q); return { q, base, tx, im, c: new THREE.Color(c), name: w }; });
  const sp = btn.map((x, i) => burst(g, 12, [0xffffff, x.c.getHex(), 0xffd21f], 70 + i, { s0: .06, s1: .13, vx: 11, vy: 3.4, vz: .3, vz0: 0 })); return { in0: C.curseWords.se - .04, sir, btn, sp, pod, dust: burst(g, 24, [0xc4434a, 0xffb0a0, 0xffffff], 66, { s0: .06, s1: .16, vx: 6, vy: 3, vz: 3 }) };
});
const ST = { n: 8, h: .42, d: .62 };
addSet('escada', (g) => {
  const b = new VB(71); for (let x = -8; x <= 9; x++) for (let z = -13; z <= 9; z++) b.box(x, -1, z, .97, 1, .97, (x + z) % 2 ? 0xf0c98e : 0xe8bd7e, .05);
  for (let i = 0; i < 5; i++) { house(b, -7.5, -11 + i * 5.6, Math.PI / 2, PAL[(i * 3 + 1) % 6][0], PAL[(i * 3 + 1) % 6][1], 8, 9 - (i % 3) * 1.5 | 0, 6); if (i < 4) tree(b, -3.6, -8 + i * 5.6, 1.4, 0xf29b38); }
  for (let y = 0; y < 8; y++) for (let x = -1; x <= 1; x++) for (let z = 0; z < 3; z++) b.box(x, y * .42, -5.9 - z, .98, .42, .98, 0xb9a58c, .07);
  g.add(b.build(), hills(4, 0xe8a765, 0xd48fa8), clouds(29, 12, 24, 40, 9, 20), sky(0xff9e6b, 0xffe8b8));
  const r = rng(77), steps = []; for (let i = 0; i < ST.n; i++) for (let x = -1; x <= 1; x++) for (let y = 0; y <= i; y++) { if (y < i - 1) continue; const m = vox(.96, ST.h * .97, ST.d * .97, [0xd9cbb4, 0xcbbba2, 0xe4d8c4][(i + x + y + 3) % 3]); g.add(m); steps.push({ m, p: [x, y * ST.h + ST.h / 2, -1.2 - i * ST.d], i, v: [(r() - .5) * 3.4, 1.6 + r() * 2.6, 1.2 + r() * 2.4], w: (r() - .5) * 11, d: r() * .16 }); }
  const blk = vox(.3, .3, .3, 0xd9cbb4, 0, -.15, 0); const bw = new THREE.Group(); bw.add(blk); g.add(bw); return { blk: bw, steps, dust: burst(g, 34, [0xe8d6b8, 0xffffff, 0xd9b98c], 78, { s0: .1, s1: .28, vx: 6, vy: 2.6, vz: 5 }), stars: mkStars(g, 7, .1) };
});
addSet('mundo', (g) => {
  const w = new THREE.Group(), b = new VB(83); for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const d = Math.hypot(x, z); if (d > 9.3) continue; const rd = Math.abs(d - 4.1) < .95; b.box(x, -1, z, .98, 1 + (rd ? -.06 : 0), .98, rd ? AS : GR, .08); const h = Math.max(0, 3.6 - d * .35 + b.r() * 1.2); b.box(x, -1 - h, z, .98, h, .98, d > 7 ? 0xa5703f : 0x8d8f99, .1); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; b.box(Math.cos(a) * 4.1, -.06, Math.sin(a) * 4.1, .3, .03, .3, 0xffe27a, 0); }
  [[0, -6.6, 0], [6.6, 0, -Math.PI / 2], [0, 6.6, Math.PI], [-6.6, 0, Math.PI / 2]].forEach(([x, z, r], i) => house(b, x, z, r, PAL[i][0], PAL[i][1], 7, 6 + (i % 2) * 3, 5));
  for (const [x, z] of [[5, -5], [-5, -5], [5, 5], [-5, 5], [2.6, -6.6], [-2.8, 7]]) tree(b, x, z, 1.3, x > 0 ? 0x57b842 : 0x3f9e4a); for (let i = 0; i < 30; i++) { const a = b.r() * 6.283, d = 5.4 + b.r() * 3; flower(b, Math.cos(a) * d, Math.sin(a) * d, [0xff5d73, 0xffd84a, 0xffffff][i % 3]); }
  woodPole(b, 2.6, 2.4, 3.6); w.add(b.build()); g.add(w); const cars = [0xe5434a, 0x2fc4b2].map((c, i) => { const k = new THREE.Group(); k.add(vox(.8, .32, 1.5, c, 0, .14, 0), vox(.7, .3, .8, 0xbdefff, 0, .46, 0)); const a = i * 3.1 + .8; k.position.set(Math.cos(a) * 4.1, -.02, Math.sin(a) * 4.1); k.rotation.y = -a; w.add(k); return k; });
  const p = new VB(84); for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) p.box(x, -1.2, z, .98, 1.32, .98, 0xffffff, .04); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; p.box(Math.cos(a) * 1.35, .12, Math.sin(a) * 1.35, .22, .12, .22, 0xffc91f, 0); } g.add(p.build());
  const gb = new THREE.Group(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, m = vox(.62, .16, 1.0, i % 2 ? 0xffc91f : 0xf0b000); m.position.set(Math.cos(a) * 2.15, .06, Math.sin(a) * 2.15); m.rotation.y = -a; gb.add(m); if (i % 2) { const n = vox(.42, .18, .46, 0xd99a1a); n.position.set(Math.cos(a) * 2.72, .06, Math.sin(a) * 2.72); n.rotation.y = -a; gb.add(n); } } g.add(gb);
  const cl = clouds(31, 14, 15, 26, -9, 8); g.add(cl, sky(0x3fa9f5, 0xe8f8ff)); const cl2 = clouds(37, 12, 30, 45, -4, 16); g.add(cl2); return { w, gb, cl };
});
addSet('voto', (g) => {
  const b = new VB(91); for (let x = -9; x <= 9; x++) for (let z = -10; z <= 7; z++) b.box(x, -1, z, .97, 1, .97, x < 0 ? ((x + z) % 2 ? 0x6fb7ff : 0x86c5ff) : x > 0 ? ((x + z) % 2 ? 0xff8d84 : 0xff9e96) : 0xffffff, .04);
  house(b, -5.6, -8, 0, PAL[1][0], PAL[1][1], 9, 9, 6); house(b, 5.6, -8, 0, PAL[2][0], PAL[2][1], 9, 9, 6); house(b, 0, -10, 0, PAL[4][0], PAL[4][1], 9, 12, 6); for (const [x, z] of [[-3.2, -5], [3.2, -5], [-7, -3], [7, -3]]) tree(b, x, z, 1.7, 0x57b842);
  g.add(b.build(), hills(6, 0x8fd08a, 0xa9c8f0), clouds(47, 12, 24, 40, 8, 20), sky(0x4aa8f8, 0xdff5ff));
  const card = (x, c, dk, num, l1, l2) => { const q = new THREE.Group(); q.position.set(x, 3.74, 0); const base = vox(1.86, 1.96, .3, c, 0, -.98, -.1, { emissive: c, ei: .12 }); q.add(vox(1.98, 2.08, .2, 0xffffff, 0, -1.04, -.2), base); const n = voxText(num, .098, 0xffffff, 1.5); n.position.set(-.42, .52, .12); const a = voxText(l1, .05, 0xffffff, 1.6), d = voxText(l2, .05, 0xffffff, 1.6); a.position.set(0, -.2, .12); d.position.set(0, -.68, .12); q.add(n, a, d); g.add(q); return { q, base, n, a, d, c: new THREE.Color(c) }; };
  const c1 = card(-1.0, 0x1f6fe5, 0, '1', 'SÓ', 'RETO'), c2 = card(1.0, 0xe0303a, 0, '2', 'GIRA O', 'MUNDO');
  const a1 = arrow3D(0xffd21f, 1.2); a1.scale.setScalar(.3); c1.q.add(a1); const gl = new THREE.Group(); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) { const d = Math.hypot(x, y, z); if (d < 1.5 || d > 2.5) continue; gl.add(vox(.13, .13, .13, (x * 3 + y * 5 + z * 7 + 40) % 5 < 2 ? 0x57c842 : 0x37a7f0, x * .13, y * .13 - .065, z * .13, { recv: false })); } c2.q.add(gl);
  const ban = new THREE.Group(); ban.add(vox(3.86, 1.66, .26, 0xffffff, 0, -.83, -.22)); const bb = vox(3.72, 1.52, .3, 0xffc91f, 0, -.76, -.12, { emissive: 0xffa800, ei: .15 }); ban.add(bb); const t1 = voxText('COMENTA', .078, 0x1c1f2b, 1.6, { ei: 0 }), t2 = voxText('1 OU 2!', .078, 0xd0202a, 1.6, { ei: .2 }); t1.position.set(0, .36, .1); t2.position.set(0, -.36, .1); ban.add(t1, t2); g.add(ban);
  const pod = new THREE.Group(); pod.add(vox(1.7, .16, 1.4, 0xffffff, 0, 0, 0), vox(1.4, .16, 1.15, 0xffc91f, 0, .16, 0)); g.add(pod);
  return { pod, c1, c2, a1, gl, ban, bb, t1, t2, conf: burst(g, 60, [0xffd21f, 0xe5262f, 0x2f6fde, 0x2fd05f, 0xffffff], 99, { s0: .07, s1: .15, vx: 10, vy: 7.5, vz: 1.2, vz0: -.6 }) };
});

// ================= CAMERA / PLANOS =================
const v3 = (a) => new THREE.Vector3(...a); const SH = [];
function shot(id, beat, set, t0, t1, cam0, cam1, look0, look1, act, o = {}) { SH.push({ id, beat, set, t0, t1, p0: v3(cam0), p1: v3(cam1), l0: v3(look0), l1: v3(look1), act, ...o }); }
const beatT = (t, L, f) => L.reduce((s, x) => s + (t >= x ? Math.exp(-(t - x) * f) * Math.min(1, (t - x + .017) / .05) : 0), 0);

// caixas solidas do mundo (as mesmas medidas usadas no cenario): servem ao colisor e ao gate
const poleBoxes = (z) => [boxAt(0, .18, z, .36, 6.9, .36), boxAt(0, 2.75, z, .4, .1, .4), boxAt(0, 2.95, z, .4, .1, .4), boxAt(0, 0, z, .62, .18, .62)];
const POLE1 = poleBoxes(.66), POLE2 = poleBoxes(5.06), BED = [boxAt(0, 0, -2.6, 2.1, .4, 3.6), boxAt(0, .4, -2.6, 2.0, .3, 3.5), boxAt(0, 0, -4.5, 2.3, 1.6, .25)];
const hv = new THREE.Vector3(); const headAt = () => { Z.root.updateWorldMatrix(true, true); return hv.set(0, .4, 0).applyMatrix4(Z.head.matrixWorld); };
const starsHead = (s, t, r, k, dy = 1.06) => { const h = headAt(); orbitStars(s.stars, t, h.x, h.y - .4 + dy, h.z, r, k); };
const smooth = (f, t, w) => (f(t - w) + 2 * f(t - w / 2) + 3 * f(t) + 2 * f(t + w / 2) + f(t + w)) / 9;
const shy = (P, lim) => { P.lz = Math.min(P.lz, lim); P.rz = Math.min(P.rz, lim); return P; }; const add = (P, o) => { const q = { ...P }; for (const n in o) q[n] += o[n]; return q; };
// amassado do bone apos a pancada: segura o frame, depois mola com overshoot
const capHit = (u, a = 1, hold = .07) => { if (u < 0) return [0, 0]; const v = Math.max(0, u - hold); return [a * Math.exp(-5.2 * v) * Math.cos(17 * v), a * Math.exp(-3.9 * v) * Math.cos(12.5 * v)]; };
const squashHead = (q) => { const k = clamp(q, -.6, 1.1); Z.head.scale.set(1 + .15 * k, 1 + .05 * k, 1 - .2 * k); };

// ---------- B1: bate, recua, insiste (mesma funcao nos dois planos) ----------
function hook(t, s) {
  const H = C.hookHits; let i = 0; while (i + 1 < H.length && t >= H[i + 1]) i++; const h = H[i], dur = (H[i + 1] ?? h + .95) - h, u = t - h, r = clamp(u / dur), amp = [1, .8, .7][i], back = [.44, .36, .34][i];
  const w = clamp((r - .06) / .34), d = back * (r < .4 ? 1 - (1 - w) ** 3 : 1 - ((r - .4) / .6) ** 2 * (1 + .0 * r)); const [q, f] = capHit(u, amp);
  const whip = Math.exp(-5 * u) * Math.sin(Math.min(u, .4) * 11), P = Z.gait(t * 1.9, .15, { arm: .3, lean: .1 }); const fl = Math.exp(-4.2 * u) * (i ? sm(-.02, .09, u) : 1), at = clamp(d / back);
  Z.pose(add(shy(P, .02 - .1 + d), { hz: -.12, tx: .13 * (1 - at) - .3 * whip * amp, cx: -.1 * (1 - at) + .34 * whip * amp, cy: .42 + .12 * Math.sin(t * 6), cz: .1 * Math.sin(u * 13) * fl, Lx: -.95 * fl * amp, Rx: -.95 * fl * amp, Lz: .35 + .4 * fl, Rz: .35 + .4 * fl }));
  Z.crush(q, f); squashHead(q * amp); Z.root.position.z = .1 - d; Z.block(POLE1);
  const dz = t < C.hookHits[1] + .1; Z.face({ t: 1, dizzy: dz, open: 1.15, px: .4, mouth: u < .3 ? 'scream' : dz ? 'o' : 'flat', mo: .5 + .5 * Math.sin(t * 20), brow: .8, browA: dz ? -.8 : .6 }); starsHead(s, t, .74, 1); s.chips(0, 2, .42, u + (i ? 0 : .05), 1.0);
}
shot('1a', 1, 'poste', 0, 1.14, [4.35, 2.3, 2.0], [3.75, 2.15, 1.75], [0, 1.86, .1], [0, 1.88, .02], hook, { sh: [0, .12], shL: [C.hookHits[1]] });
shot('1b', 1, 'poste', 1.14, C.wakeStart, [5.9, 1.6, 2.9], [4.9, 2.3, 2.3], [0, 1.4, .12], [0, 1.4, .1], hook, { shL: [C.hookHits[2]] });

// ---------- B2: deitado -> senta -> escorrega ate a beira -> pes no chao -> anda reto (continuo) ----------
const BZ = -.34; // onde os pes tocam o chao
const bp = (o) => Z.P({ ...o, hz: o.hz - BZ, lz: o.lz - BZ, rz: (o.rz ?? o.lz) - BZ, ry: o.ry ?? o.ly, rp: o.rp ?? o.lp });
const LIE = bp({ hy: 1.0, hz: -2.3, tx: -1.38, cx: .02, ly: .84, lz: -1.69, lp: -1.4, Lx: -.12, Rx: -.12, Lz: .1, Rz: .1, Le: -.1, Re: -.1 }), PRE = bp({ hy: .95, hz: -2.32, tx: -1.44, cx: .22, ly: .84, lz: -1.72, lp: -1.2, Lx: .1, Rx: .1, Lz: .3, Rz: .3, Le: -.3, Re: -.3 });
const SIT = bp({ hy: .905, hz: -2.24, tx: .06, cx: -.04, ly: .74, lz: -1.63, lp: -1.35, Lx: .35, Rx: .35, Lz: .32, Rz: .32, Le: -.12, Re: -.12 }), SCOOT = bp({ hy: .92, hz: -1.5, tx: -.12, cx: .1, ly: .76, lz: -.9, rz: -.86, lp: -1.1, Lx: .7, Rx: .7, Lz: .3, Rz: .3, Le: -.2, Re: -.2 });
const EDGE = bp({ hy: .91, hz: -.94, tx: .14, cx: -.1, ly: .42, lz: -.5, rz: -.44, lp: .1, Lx: .45, Rx: .45, Lz: .28, Rz: .28, Le: -.2, Re: -.2 }), LAND = bp({ hy: .57, hz: -.48, tx: .42, cx: -.3, ly: 0, lz: -.32, rz: -.37, lp: 0, Lx: .75, Rx: .75, Lz: .55, Rz: .55, Le: -.35, Re: -.35 }), UP = bp({ hy: .765, hz: -.35, tx: -.03, cx: .04, ly: 0, lz: -.32, rz: -.37, lp: 0, Lz: .14, Rz: .14, Le: -.2, Re: -.2 });
function bed(t, s) {
  const u = t - C.wakeStart, tw = u - 1.36, v = 1.5, dist = tw > 0 ? v * (tw - .14 * (1 - Math.exp(-tw / .14))) : 0; let P;
  if (tw < 0) P = Z.keys(u, [[.2, LIE], [.36, PRE], [.7, SIT, 'back'], [.72, SIT], [.86, SCOOT], [1.0, EDGE], [1.13, LAND, 'in'], [1.36, UP, 'back']]); else P = Z.mix(UP, Z.gait(dist / 1.2, .3), sm(0, .22, tw));
  if (tw < 0) Z.ph = null; if (u < .2) P = add(P, { tx: .02 * Math.sin(t * 5) }); if (u > .66 && u < 1.0) P = add(P, { hy: .07 * Math.abs(Math.sin((u - .66) / .34 * Math.PI * 2)) }); Z.root.position.z = BZ + dist; Z.pose(P);
  const wk = clamp((u - .2) / .1); Z.face({ t: 1, open: u < .2 ? 0 : 1.05 + .3 * Math.exp(-(u - .2) * 4) * wk, mouth: u < .34 ? 'o' : 'flat', mo: .3, brow: wk * 1.3 * (1 - .7 * sm(1.0, 1.5, u)), browA: .5 * sm(1.1, 1.5, u) }); const cu = u - 1.13; Z.crush(cu > 0 ? .35 * Math.exp(-7 * cu) * Math.cos(20 * cu) : 0, cu > 0 ? -.4 * Math.exp(-6 * cu) * Math.cos(18 * cu) : 0);
  s.cob.forEach((c, i) => { const w = u - .22 - i * .02, a = clamp(w / .08), k = clamp((w - .04) / .4), e = k * k * (3 - 2 * k), fl = 1 - clamp((w - .5) / .12); c.m.scale.y = lerp(.66, .14, sm(0, 1, a)); c.q.position.set(-2.1 * (1 - (1 - k) ** 2), lerp(1.03, 1.42, a) + Math.sin(k * Math.PI) * .75 - 1.34 * k * k, c.z + e * .55 + Math.sin(k * 5 + i) * .05); c.q.rotation.set(.35 * Math.sin(k * Math.PI + i * .5) * fl, 0, Math.PI * (1 - (1 - k) ** 2)); });
  const k = spring(t - C.straightWord, 20, 9); s.ar.visible = t >= C.straightWord; s.ar.scale.setScalar(Math.max(.01, k)); s.ar.position.set(0, .07, Z.root.position.z + .8 + Math.sin(t * 9) * .06);
}
shot('2a', 2, 'quarto', C.wakeStart, C.wakeStart + 1.06, [2.7, 4.5, 1.6], [3.5, 2.9, 4.2], [-.05, 1.0, -2.7], [0, 1.35, -.9], bed);
shot('2b', 2, 'quarto', C.wakeStart + 1.06, C.coffeeStart, [3.4, 2.3, 5.9], [-1.5, 2.3, 7.2], [.05, 1.2, -.3], [0, 1.25, .9], bed, { shL: [C.wakeStart + 1.13] });

// ---------- B3 ----------
shot('3a', 3, 'cafe', C.coffeeStart, C.coffeeWord + .14, [-.5, 2.65, 6.5], [.15, 2.35, 5.7], [.62, 1.5, .5], [.7, 1.55, .7], (t, s) => {
  s.pole.visible = false; const T0 = C.coffeeStart, T1 = C.coffeeWord + .14, k = (t - T0) / (T1 - T0), z = lerp(-.4, .55, k); Z.root.position.z = z; const rel = sm(T1 - .17, T1, t), tr = spring(t - C.words_virar, 8, 6), st = tr * (1 - rel), jit = st * Math.sin(t * 40) * .02 * sm(.2, .6, t - C.words_virar);
  Z.pose(add(Z.gait(z / .72, .18, { arm: .35 }), { ty: st * .6 + jit, tz: -st * .13 + jit, cy: tr * .5 * (1 - rel * .4), cx: -.05 * st, Lz: st * 1.3, Lx: -.25 * st, Le: .3 * st, Rz: .25 * st, hx: .05 * st, Lk: .12 * Math.sin(t * 16) * st }));
  Z.face({ t: 1, open: 1.1, px: 1, mouth: t > C.coffeeWord - .26 ? 'o' : 'flat', mo: .5 + .5 * Math.sin(t * 24), brow: .4, browA: -.7 * clamp(tr) }); steam(s, t); s.stars.forEach((m) => m.visible = false); s.chips(0, 0, 0, -1);
});
// recuo: passos planejados (pe viaja em arco e fica plantado)
const feet = (t, f0, falls, sw = .17) => { const o = { l: [...f0.l], r: [...f0.r] }; for (const [tl, w, y, z, d = sw] of falls) { const k = clamp((t - tl + d) / d); if (k <= 0) continue; const c = o[w], y0 = c[0], z0 = c[1], e = k * k * (3 - 2 * k); o[w] = [lerp(y0, y, y > y0 ? sm(0, .5, k) : k * k) + Math.sin(k * Math.PI) * (y > y0 ? .2 : .13), lerp(z0, z, y > y0 ? sm(.4, 1, k) : e), .5 * Math.sin(k * Math.PI)]; } return o; };
const PZ = 4.40, RF = [[.30, 'r', 0, PZ - .62], [.50, 'l', 0, PZ - .86], [.74, 'r', 0, PZ - 1.02], [.98, 'l', 0, PZ - 1.0]];
function bonk(t, s) {
  const h = C.poleHit, u = t - h; s.pole.visible = true; steam(s, t);
  const ap = (u) => { const z = PZ + 2.45 * u, see = sm(-.26, -.1, u), br = sm(-.17, -.02, u); return add(shy(Z.gait(z / 1.52, .38, { arm: 1.0, lean: .1 }), POLE2[3].c[2] - .31 - .32 - z), { cy: .8 * (1 - see), tx: -.2 * br, cx: .12 * br, Lz: 1.0 * br, Rz: 1.0 * br, Lx: -.7 * br, Rx: -.7 * br }); };
  if (u < 0) {
    const see = sm(-.26, -.1, u), br = sm(-.17, -.02, u); Z.root.position.z = PZ + 2.45 * u; Z.pose(ap(u)); Z.crush(0, -.12 * Math.sin(t * 16) * (1 - br)); Z.block(POLE2);
    Z.face({ t: 1, px: 1 - see, open: 1 + .4 * see, mouth: see > .5 ? 'o' : 'smile', brow: 2 * see }); s.stars.forEach((m) => m.visible = false); s.chips(0, 0, 0, -1); return;
  }
  const v = Math.max(0, u - .07), d = 1.0 * (1 - Math.exp(-4.6 * v) * (1 + 1.2 * v)), F = feet(u, { l: [0, PZ - .16], r: [0, PZ + .02] }, RF, .18), [q, f] = capHit(u), root = PZ - d; Z.root.position.z = root; Z.ph = null;
  const whip = Math.exp(-3.6 * v) * Math.sin(Math.min(v, .8) * 7.5), lag = Math.exp(-3.4 * v) * Math.sin(Math.max(0, Math.min(v - .06, .8)) * 7.5), diz = sm(.3, .8, u), fl = Math.exp(-3.2 * v), wm = Math.sin(v * 15) * Math.exp(-2.6 * v);
  const P = Z.P({ hy: .69 + .03 * diz - .05 * Math.abs(whip), hz: -.02 + .04 * Math.sin(t * 6.5) * diz, hx: .05 * Math.sin(t * 5.2) * diz, tx: .1 * (1 - sm(0, .1, v)) - .62 * whip + .05 * Math.sin(t * 5.2 + 1) * diz, tz: .08 * Math.sin(t * 5.2) * diz, cx: -.08 * (1 - sm(0, .1, v)) + .75 * lag, cy: .3 * sm(.05, .3, u) + .22 * Math.sin(t * 5.2) * diz, cz: .16 * Math.sin(t * 5.2 - .8) * diz, ly: F.l[0], lz: F.l[1] - root, lp: F.l[2] ?? 0, ry: F.r[0], rz: F.r[1] - root, rp: F.r[2] ?? 0, Lx: -1.5 * fl + .9 * wm, Rx: -1.5 * fl - .9 * wm, Lz: .55 + .75 * Math.exp(-2 * v), Rz: .55 + .75 * Math.exp(-2 * v), Le: -.35 - .3 * fl, Re: -.35 - .3 * fl });
  Z.pose(Z.mix(ap(0), P, sm(-.02, .07, u))); Z.ph = null; Z.crush(q, f); squashHead(q); const sq = Math.exp(-9 * u) * Math.cos(u * 26); Z.torso.scale.set(1 + .1 * sq, 1 - .05 * sq, 1 - .14 * sq); Z.block(POLE2);
  Z.face({ t: 1, dizzy: true, mouth: u < .3 ? 'scream' : 'o', mo: .3 + .2 * Math.sin(t * 9) }); starsHead(s, t, .78, spring(u - .04, 14, 7)); s.chips(0, 2, PZ + .4, u, 1.2);
}
shot('3b', 3, 'cafe', C.coffeeWord + .14, C.ideaStart, [6.5, 1.95, 6.2], [5.2, 2.1, 5.5], [0, 1.4, 4.1], [0, 1.5, 3.95], bonk, { sh: [C.poleHit, .26], punch: [C.poleHit, .16] });

// ---------- B4 ----------
shot('4a', 4, 'ideia', C.ideaStart, C.backwardsStart, [-1.6, 1.25, 5.6], [.9, 1.7, 4.7], [0, 1.95, 0], [0, 2.15, 0], (t, s) => {
  const wi = C.words_ideia, u = t - wi, B0 = Z.breath(t, { Rx: 0, Rz: .5, Re: -2.0, Rk: -.5, Lz: .5, Le: -.5, Lk: -1.2, cz: .12, cx: -.06, cy: -.12 }); const CR = Z.P({ hy: .58, tx: .3, cx: -.05, Rx: .3, Rz: .35, Re: -1.2, Lz: .55, Lk: -1.1, Le: -.4 }), UPA = Z.breath(t, { Rx: -2.75, Rz: .2, Re: -.12, Lz: .62, Lk: -1.5, Le: -.4, tx: -.06, cx: -.05 });
  Z.pose(Z.keys(u, [[-.28, B0], [-.09, CR], [.16, UPA, 'back']])); const j = clamp(u / .36), l = u - .36, l2 = clamp((u - .62) / .3); Z.root.position.y = .3 * 4 * j * (1 - j) + (l2 > 0 && l2 < 1 ? .09 * 4 * l2 * (1 - l2) : 0); const sq = l > 0 ? Math.exp(-9 * l) * Math.sin(Math.min(l, .5) * 22) : 0; Z.root.scale.set(1 + .06 * sq, 1 - .1 * sq, 1 + .06 * sq); Z.crush(sq * .3, u > 0 ? .28 * Math.exp(-4 * u) * Math.sin(u * 15) : 0); Z.aR.fi.visible = u > -.02;
  const on = sm(-.04, .04, u); Z.face({ t: u < -.2 ? t : 1, open: .75 + .5 * on, px: -.8 * (1 - on), py: .9 - .5 * on, mouth: on > .5 ? 'grin' : 'flat', brow: on * 1.2, browA: .5 * (1 - on), mo: .5 + .4 * Math.exp(-3 * Math.max(0, u)) }); const k = spring(u, 18, 8); s.L.visible = u > 0; s.L.scale.setScalar(Math.max(.01, k)); s.L.position.set(0, 2.95 + Z.root.position.y * .6 + Math.sin(t * 5) * .04, .1); s.L.rotation.y = t * 1.5;
  s.rays.forEach((m, i) => { const a = i / 8 * 6.283, R = .58 + .08 * Math.sin(t * 10 + i * 3.14); m.position.set(Math.cos(a) * R, .4 + Math.sin(a) * R, 0); m.rotation.z = a - Math.PI / 2; }); s.pl.position.set(0, 3.1, 1); s.pl.intensity = 9 * clamp(k);
});
const backZ = (t) => { const T = C.curseStart - C.backwardsStart, x = t - C.backwardsStart, v = 6.6 / (T - .12); return 2.0 - v * (x - .12 * (1 - Math.exp(-x / .12))); };
shot('4b', 4, 'faixa', C.backwardsStart, C.curseStart, [5.9, 1.7, 3.6], [5.0, 2.7, -2.0], [0, 1.4, 2.0], [0, 1.4, -4.4], (t, s) => {
  const k = (t - C.backwardsStart) / (C.curseStart - C.backwardsStart), z = backZ(t), hc = C.coneHit, u = t - hc, bp = u > 0 ? Math.exp(-6 * u) * Math.sin(Math.min(u, .6) * 13) : 0; Z.root.position.z = z; const P = Z.gait(z / 1.6, .4, { arm: .8, lean: -.04 });
  Z.pose(add(P, { cy: .6 + .3 * sm(.3, .5, k) - .2 * sm(.7, .9, k), tx: .32 * bp, cx: -.3 * bp, Lx: -P.Lx - 1.35 + .1 * Math.sin(t * 9), Le: -P.Le - .4 + .16 * Math.sin(t * 12), Lz: .06, Rz: .5 * bp })); Z.root.position.y = u > 0 && u < .3 ? .16 * Math.sin(u / .3 * Math.PI) : 0; Z.crush(.3 * bp, .5 * bp); Z.bip.visible = ((t - C.backwardsStart) / .95) % 1 < .53; Z.face({ t: 1, px: .7, mouth: bp > .3 ? 'o' : 'grin', mo: .5, brow: 1 + bp, open: 1.05 + .3 * clamp(bp) });
  const zc = backZ(hc) - .56; s.cone.position.set(.05, 0, zc); s.cone.rotation.set(0, 0, 0); if (u > 0) { const T1 = .72, y = u < T1 ? 4.5 * u - 6.25 * u * u : 1.7 * (u - T1) - 6.25 * (u - T1) ** 2, on = u < T1 + .27; s.cone.position.set(.05 + 1.5 * Math.min(u, 1.1), on ? Math.max(0, y) + .17 * clamp(u * 6) : .17, zc - 3.7 * Math.min(u, T1) - 1.6 * clamp((u - T1) / .4) * .4); s.cone.rotation.set(-Math.min(u, T1 + .27) * 8.7, Math.min(u, 1) * 2.4, 0); }
  s.ar.position.set(0, .02, z - .95 - Math.sin(t * 9) * .08);
}, { shL: [C.coneHit] });
const shC = C.curseWords;
shot('5a', 5, 'alerta', C.curseStart, shC.se - .04, [1.5, 1.9, 7.2], [.35, 2.2, 5.7], [0, 2.0, 0], [0, 2.15, 0], (t, s) => {
  siren(s, t); s.pod.visible = false; s.btn.forEach((b) => b.q.visible = false); s.sp.forEach((f) => f(0, 0, 0, -1)); const BT = M.words.slice(M.curse.first, M.curse.first + 6).map((w) => w.start), bt = beatT(t, BT, 9), pop = spring(t - C.curseStart + .02, 15, 9), u = t - shC.pai, bq = u > 0 ? Math.exp(-5 * u) * Math.cos(19 * u) : 0; Z.pose(Z.breath(t, { hy: .735 - .09 * bq, Rx: -1.5 * pop - .1 * bt, Rz: .04, Re: -.12 - .5 * (1 - clamp(pop)), Lz: .72, Le: -.3, Lk: -1.6, tx: .1 + .05 * bt, cx: -.06 - .07 * bt + .14 * bq, cy: -.12, cz: .05 * Math.sin(t * 4) })); Z.aR.fi.visible = true; Z.crush(.75 * bq, .35 * bq); Z.face({ t: 1, open: .82 + (u > 0 ? .4 * Math.exp(-3 * u) : 0), mouth: 'grin', mo: bt, brow: -.3 + (u > 0 ? Math.exp(-3 * u) : 0), browA: .9 });
  baby.root.visible = u > -.22; baby.root.scale.setScalar(.44); baby.lL.s.rotation.set(-1.4, 0, .25); baby.lR.s.rotation.set(-1.4, 0, -.25); const y = u < 0 ? -u * 9 : Math.abs(Math.sin(u * 9)) * .35 * Math.exp(-u * 4); const hh = headAt(); baby.root.position.set(hh.x, hh.y + .4 - .13 * clamp(bq * .75) + .02 + y - .075, hh.z + .04); baby.root.rotation.z = .1 * Math.sin(t * 7); baby.aL.s.rotation.set(0, 0, 2.6 + Math.sin(t * 14) * .35); baby.aR.s.rotation.set(0, 0, -2.6 - Math.sin(t * 14) * .35); baby.head.scale.setScalar(1.25); baby.face({ t: 1, open: 1.3, mouth: 'grin', mo: .8, brow: 1 }); s.dust(0, 2.5, .2, u, .6);
}, { sh: [C.curseStart, .16], red: true });
shot('5b', 5, 'alerta', shC.se - .04, C.stairsStart, [.55, 2.85, 10.9], [-.25, 2.95, 9.5], [0, 2.95, 0], [0, 3.0, 0], (t, s) => {
  siren(s, t); const n = B.filter((x) => t >= x).length; s.pod.visible = true; Z.root.position.set(0, .46, .9); Z.root.scale.setScalar(.86); const b8 = beatT(t, B, 8), ri = spring(t - B[0] + .1, 13, 8); Z.pose(Z.breath(t, { hy: .735 - .07 * beatT(t, B.map((x) => x - .07), 16) + .02 * b8, Rx: -1.5 - .12 * b8, Rz: .06, Re: -.1 - .15 * b8, Lz: .5 + 2.0 * ri + .22 * b8, Lk: -.5 * (1 - clamp(ri)), cy: .12 * clamp(ri), cx: -.1 * b8, tz: -.05 * clamp(ri) })); Z.aR.fi.visible = true; Z.aL.fi.visible = ri > .4; Z.root.position.y += .09 * b8; Z.crush(0, -.22 * b8); Z.face({ t: n ? 1 : t, mouth: 'grin', mo: b8, brow: .5 + beatT(t, B, 6), browA: n ? 0 : .8 });
  s.btn.forEach((b, i) => { b.q.visible = true; const on = t >= B[i], u = t - B[i], e = on ? 1 + .06 * Math.exp(-u * 9) * Math.cos(u * 24) : Math.min(1.03, outBack((t - s.in0 - i * .05) / .25)); b.q.scale.setScalar(Math.max(.01, e)); b.q.position.z = on ? .22 * Math.exp(-u * 5) : 0; b.base.material.color.set(0x59606e); if (on) b.base.material.color.copy(b.c); b.base.material.emissive.copy(b.c); b.base.material.emissiveIntensity = on ? .28 + .7 * Math.exp(-u * 7) : 0; const c = on ? 0xffffff : 0xc4cad4; b.tx.userData.mat.color.set(c); b.im.userData.mat.color.set(c); b.tx.userData.mat.emissiveIntensity = b.im.userData.mat.emissiveIntensity = on ? .45 : .12; s.sp[i](0, b.q.position.y, -.75, on ? u + .02 : -1, .8); }); s.dust(0, 0, 0, -1);
}, { sh: [B[0], .05], shL: B, red: true });
// ---------- B6: sobe de costas pisando degrau a degrau, escorrega, quica sentado e para no chao (uma funcao so) ----------
const SY = (i) => (i + 1) * ST.h, SZ = (i) => -1.2 - i * ST.d; const S0 = C.stairsStart, SL = C.slipStart, CL = [.2, .4, .58, .73].map((k) => S0 + k * (SL - S0) / .84);
const CF = CL.map((t, i) => [t, i % 2 ? 'r' : 'l', SY(i), SZ(i) - .03, .2]).concat([[SL + .03, 'l', SY(4) - .02, SZ(4) + .22, .15]]);
const HK = [[S0 - .1, .74, -.28], [CL[0], .84, -.7], [CL[1], SY(0) + .82, -1.3], [CL[2], SY(1) + .82, -1.92], [CL[3], SY(2) + .82, -2.54], [SL + .02, SY(3) + .66, -2.98], [SL + .3, SY(3) + .66, -3.0]];
const hipK = (n) => (t) => { if (t <= HK[0][0]) return HK[0][n]; for (let i = 1; i < HK.length; i++) if (t < HK[i][0]) return lerp(HK[i - 1][n], HK[i][n], (t - HK[i - 1][0]) / (HK[i][0] - HK[i - 1][0])); return HK.at(-1)[n]; };
const nB = 5, B1 = SL + .17, bumT = [...Array(nB)].map((_, i) => lerp(B1, C.stairsCrash, i / (nB - 1))), bumP = [[SY(3) + .17, -2.92], [SY(2) + .17, -2.36], [SY(1) + .17, -1.74], [SY(0) + .17, -1.12], [.17, -.3]]; C.bumps = bumT;
function stair(t, s) {
  const c = C.stairsCrash, v = t - c, sl = t - SL; let P, hy, hz;
  if (t < B1) { hy = smooth(hipK(1), t, .07); hz = smooth(hipK(2), t, .07); const F = feet(t, { l: [0, -.24], r: [0, -.32] }, CF), k = clamp((t - S0) / (SL - S0)), w = Math.sin((t - S0) * 15); P = Z.P({ hy, hz, ly: F.l[0], lz: F.l[1], lp: F.l[2] ?? 0, ry: F.r[0], rz: F.r[1], rp: F.r[2] ?? 0, tx: -.02 + .05 * w, ty: .1 * w, cy: .5, cx: -.03 * w, Lx: .7 * w, Rx: -.7 * w, Le: -.6, Re: -.6, Lz: .18, Rz: .18 });
    if (sl > 0) { const e = clamp(sl / (B1 - SL)); P = Z.mix(P, sit(bumP[0][0], bumP[0][1], t, 0), e * e); P.hy = lerp(hy, bumP[0][0], e * e); } }
  else if (t < c) { let i = 0; while (i + 2 < nB && t >= bumT[i + 1]) i++; const e = (t - bumT[i]) / (bumT[i + 1] - bumT[i]), a = bumP[i], b = bumP[i + 1]; hy = lerp(a[0], b[0], e * e) + .3 * e * (1 - e); hz = lerp(a[1], b[1], e); P = sit(hy, hz, t, beatT(t, bumT, 14)); }
  else { hz = -.3 + .62 * (1 - Math.exp(-6 * v)); const st = sm(0, .3, v), rb = Math.exp(-6 * v) * Math.sin(Math.min(v, .6) * 15), bl = t - C.stairsBlock, bk = bl > 0 ? Math.exp(-6 * bl) * Math.cos(18 * bl) : 0, dz = Math.sin(t * 5.2); hy = .17 + .16 * Math.max(0, Math.sin(clamp(v / .2) * Math.PI));
    const G = Z.P({ hy, hz, ly: .0, ry: .0, lz: hz + .58, rz: hz + .6, lp: -1.25, rp: -1.15, lo: .28, ro: .28, tx: -.16 + .05 * dz, tz: .06 * dz, cx: .1 + .05 * dz, cz: .12 * Math.sin(t * 5.2 - .8), cy: .3, Lx: .55, Rx: .55, Lz: .5, Rz: .5, Le: -.1, Re: -.1 }); P = add(Z.mix(sit(hy, hz, t, beatT(t, bumT, 14)), G, st), { tx: .5 * rb + .1 * bk, cx: .55 * Math.exp(-6 * v) * Math.sin(Math.max(0, Math.min(v - .05, .6)) * 15) + .2 * bk }); }
  Z.pose(P); Z.ph = null; const bl = t - C.stairsBlock, [q, f] = v > 0 ? capHit(v, .55, .02) : [0, 0], [q2, f2] = capHit(bl, .95, .05); const bn = t >= B1 ? beatT(t, bumT, 20) * (1 - sm(0, .1, v)) : 0; Z.crush(q * clamp(1 - bl * 20) + q2 + .18 * bn, (f * clamp(1 - bl * 20)) * -.8 + f2 * -.5 + (t > SL && t < c ? .35 : 0) * sm(SL, SL + .1, t)); const sq = v > 0 ? Math.max(.35 * bn, sm(-.02, .05, v)) * Math.exp(-9 * v) * Math.cos(v * 28) : .35 * bn; Z.torso.scale.set(1 + .12 * sq, 1 - .16 * sq, 1 + .1 * sq);
  Z.bip.visible = t < SL && ((t - S0) / .3) % 1 < .5; Z.face({ t: 1, open: sl > 0 ? 1.4 : 1, dizzy: v > 0, mouth: v > 0 ? 'o' : sl > 0 ? 'scream' : 'grin', mo: v > 0 ? .3 + .2 * Math.sin(t * 9) : .6, brow: sl > 0 ? 2 : 1, px: sl > 0 ? 0 : .6 });
  s.steps.forEach((o) => { const t0 = (o.i >= 4 ? SL + .08 + (7 - o.i) * .05 : bumT[3 - o.i] + .1) + o.d * .6, tau = t - t0; o.on = tau > 0; if (tau <= 0) { o.m.position.set(...o.p); o.m.rotation.set(0, 0, 0); return; } const g = ST.h / 2, tl = (o.v[1] + Math.sqrt(o.v[1] ** 2 + 28 * (o.p[1] - g))) / 14, a = Math.min(tau, tl), x = tau - tl, e = x > 0 ? .13 * (1 - Math.exp(-7 * x)) : 0, hop = x > 0 && x < .26 ? .5 * x * (.26 - x) * 8 : 0; let fx = o.v[0]; const zE = o.p[2] + o.v[2] * tl, xE = o.p[0] + fx * tl; if (zE > -1.3 && Math.abs(xE) < 1.25) fx = ((xE < 0 ? -1 : 1) * (1.25 + Math.abs(xE) * .4) - o.p[0]) / tl; o.m.position.set(o.p[0] + fx * (a + e), x > 0 ? g + hop : o.p[1] + o.v[1] * a - 7 * a * a, o.p[2] + o.v[2] * (a + e)); o.m.rotation.set(o.w * (a + e), o.w * .4 * (a + e), 0); });
  s.dust(0, .1, -.3, v, .9); starsHead(s, t, .74, v > 0 ? spring(v - .05, 14, 7) : 0); const h = headAt(), top = h.y + .4 - .12 * clamp(q2); s.blk.visible = bl > -.5 && v > -.2; const px = bl > 0 ? 2.1 * bl : 0; if (bl <= 0) s.blk.position.set(h.x + .02, top + 9 * -bl + .02 + .15, h.z - .04); else { const y = top + .15 + 2.4 * bl - 7 * bl * bl; s.blk.position.set(h.x + px, Math.max(.15, y), h.z + .5 * bl); } s.blk.rotation.set(bl > 0 ? 0 : bl * 5, bl * 2, bl > 0 ? -6 * Math.min(bl, .75) : bl * 3);
}
const sit = (hy, hz, t, n) => Z.P({ hy, hz, ly: hy - .02 + .1 * Math.sin(t * 21), lz: hz + .5, lp: -1.0, ry: hy - .02 - .1 * Math.sin(t * 21), rz: hz + .53, rp: -1.0, lo: .22, ro: .22, tx: -.3 + .2 * n, cx: .08 + .2 * n, cy: .35, Lx: -.3, Rx: -.3, Lz: 2.35 + .35 * Math.sin(t * 24), Rz: 2.35 - .35 * Math.sin(t * 24), Le: -.3, Re: -.3 });
const sLook = (t) => { const y = (x) => { Z.p = null; return x < B1 ? hipK(1)(x) : x < C.stairsCrash ? lerp(bumP[0][0], .17, (x - B1) / (C.stairsCrash - B1)) : .17; }, z = (x) => x < B1 ? hipK(2)(x) : x < C.stairsCrash ? lerp(bumP[0][1], -.3, (x - B1) / (C.stairsCrash - B1)) : -.3 + .5 * clamp((x - C.stairsCrash) / .4); return [0, smooth(y, t, .16) + .72, smooth(z, t, .16)]; };
shot('6a', 6, 'escada', C.stairsStart, C.slipStart + .06, [7.2, 1.9, 3.4], [6.6, 3.1, 1.2], [0, 0, 0], [0, 0, 0], stair, { look: sLook });
shot('6b', 6, 'escada', C.slipStart + .06, C.worldStart, [6.0, 2.7, 3.2], [3.7, 1.75, 4.5], [0, 0, 0], [0, 0, 0], stair, { look: sLook, sh: [C.stairsCrash, .24], shL: [...bumT.slice(0, 4), C.stairsBlock] });

// ---------- B7: levanta, arma o corpo e EMPURRA o ar: o mundo gira ----------
const push = (t, k = 1) => { const w = (t - C.worldSpinStart) * 9.2 + Math.PI / 2, a = Math.sin(w), c = Math.cos(w), G = Z.gait((t - C.worldSpinStart) * 1.45, .15, { arm: 0 }); return { ...G, lo: .1, ro: .1, hy: G.hy - .03, ty: .5 * a, tz: .07 * c, tx: .1, cy: -.34 * a, cz: .06 * c, cx: 0, Lx: -1.32 + .28 * c, Ly: 0, Lz: .28 - .5 * a, Le: -.95 - .75 * a, Lk: 0, Rx: -1.32 - .28 * c, Ry: 0, Rz: .28 + .5 * a, Re: -.95 + .75 * a, Rk: 0 }; };
shot('7a', 7, 'mundo', C.worldStart, C.worldSpinStart - .04, [1.9, 1.7, 4.7], [-1.2, 2.3, 4.7], [0, 1.5, 0], [0, 1.65, 0], (t, s) => {
  world(s, t); Z.root.position.y = .12; const u = t - C.worldStart, ap = C.words_aprendeu - C.worldStart, e = C.worldSpinStart - .04 - C.worldStart; const DN = Z.P({ hy: .44, tx: .55, cx: -.2, lz: .14, rz: -.14, Lx: -.5, Rx: -.5, Lz: .3, Rz: .3, Le: -.9, Re: -.9 }), ST0 = Z.breath(t), WIND = Z.P({ hy: .63, ty: .78, tz: .06, tx: .14, cy: -.5, lz: .1, rz: -.12, lo: .1, ro: .1, Lx: -1.05, Rx: -1.35, Lz: .1, Rz: -.1, Le: -1.5, Re: -1.25 });
  Z.pose(Z.keys(u, [[0, DN], [.32, ST0, 'back'], [ap - .16, ST0], [e - .2, WIND], [e - .12, WIND], [e, push(C.worldSpinStart - .04)]])); Z.ph = null; const k = sm(ap - .05, ap + .2, u); Z.crush(0, u < .6 ? -.25 * Math.exp(-6 * u) * Math.sin(u * 16) : 0); Z.face({ t: 1, open: 1.1, mouth: k > .3 ? 'grin' : 'flat', brow: k * 1.2, browA: .5 * k * (1 - sm(e - .15, e, u)) });
});
shot('7b', 7, 'mundo', C.worldSpinStart - .04, C.vote0, [-.6, 3.4, 4.9], [6.4, 18.8, 11.8], [0, 1.6, 0], [0, .6, 0], (t, s) => {
  world(s, t); Z.root.position.y = .12; const P = push(t), up = sm(3.2, 9, cam.position.y), fin = sm(C.vote0 - .42, C.vote0 - .2, t); const WIN = Z.breath(t, { Lz: .42, Rz: .42, tx: -.12, cx: -.7, Lx: -2.75, Rx: -2.75, Le: -.2, Re: -.2 }); /* sobe pela frente: nunca passa por T */ P.cx = -.8 * up; P.tx = lerp(.1, -.08, up); Z.pose(Z.mix(P, WIN, fin)); Z.root.rotation.y = Math.atan2(cam.position.x, cam.position.z) * .8 * sm(C.worldSpinStart - .04, C.worldSpinStart + .5, t); Z.face({ t: 1, open: 1.1, mouth: 'grin', mo: .8, brow: 1.4 });
}, { ease: true, mid: v3([1, 12.4, 5]) });
shot('8', 8, 'voto', C.vote0, DUR + 1, [-1.1, 2.75, 12.6], [.55, 3.2, 11.0], [0, 3.15, 0], [0, 3.17, 0], (t, s) => {
  const v1 = C.vote1Start, v2 = C.vote2Start, fb = C.finalBanner, on1 = t >= v1 && t < v2, on2 = t >= v2 && t < fb, fin = t >= fb; Z.root.position.set(0, 0, .9); 
  const kl = on2 ? 1 : 0, kr = on1 ? 1 : 0; const a = spring(t - v1 + .05, 15, 9) * (1 - sm(v2 - .16, v2 + .04, t)), b = spring(t - v2 + .05, 15, 9) * (1 - sm(fb - .12, fb + .06, t)), f = spring(t - fb + .03, 15, 8); Z.root.scale.setScalar(.86); Z.root.position.y = .32;
  const j = clamp((t - fb) / .34), j2 = clamp((t - fb - .5) / .3), hop = 4 * (.2 * j * (1 - j) + .13 * j2 * (1 - j2)), pre = beatT(t, [v1 - .1, v2 - .1, fb - .1], 14); Z.pose(Z.breath(t, { hy: .745 - .06 * pre - .025 * beatT(t, [fb + .34, fb + .8], 14), Rz: .25 + 2.15 * a + 2.35 * f, Lz: .25 + 2.15 * b + 2.35 * f, Re: -.2 + .1 * a, Le: -.2 + .1 * b, ty: -.18 * a + .18 * b, tz: .07 * a - .07 * b, cy: -.3 * a + .3 * b, cz: .08 * a - .08 * b, cx: -.09 * f })); Z.crush(0, -.25 * beatT(t, [v1, v2, fb + .34], 8)); Z.aR.fi.visible = a > .5 || f > .5; Z.aL.fi.visible = b > .5 || f > .5; Z.body.position.y = hop; Z.face({ t: Math.abs(t - v1) < .5 || t > v2 - .3 ? 1 : t, open: 1.1, px: -.8 * a + .8 * b, py: .5 * (a + b), mouth: 'grin', mo: .4 + .6 * beatT(t, [v1, v2, fb], 6), brow: .6 + f });
  s.pod.position.z = .9; const ap = (c, i, u, on) => { const e = Math.min(1.02, outBack((t - C.vote0 - i * .07) / .24)); c.q.scale.setScalar(Math.max(.01, e * (1 + (u > 0 ? .04 * Math.exp(-u * 7) * Math.cos(u * 22) : 0) + (on ? .025 : 0)))); c.q.position.z = on ? .16 : 0; c.base.material.emissiveIntensity = on ? .5 + .15 * Math.sin(t * 16) : .14; }; ap(s.c1, 0, t - v1, on1 || fin); ap(s.c2, 1, t - v2, on2 || fin);
  s.a1.position.set(.42, .5 + Math.sin(t * 9) * .04 - .36, .22); s.a1.rotation.set(-Math.PI / 2, 0, 0); s.gl.position.set(.5, .5, .3); s.gl.rotation.set(.35, t * 3.4, 0);
  const bt = v1 + .7, e = clamp((t - bt) / .2); s.ban.position.set(0, 5.72 + (1 - e * e) * 3, .1 + f * .12); const u = t - fb; s.ban.scale.setScalar(1 + (u > 0 ? .055 * Math.exp(-u * 6) * Math.cos(u * 20) : 0)); s.bb.material.emissiveIntensity = u > 0 ? .15 + .5 * Math.exp(-u * 4) : .12; s.conf(0, 4.4, -1.1, u, 1.15);
}, { sh: [C.finalBanner, .13], shL: [C.vote1Start, C.vote2Start, C.finalBanner], ease: true });

function steam(s, t) { s.mug.rotation.z = Math.sin(t * 20) * .02; s.steam.forEach((m, i) => { const k = (t * .9 + i / 6) % 1; m.position.set(1.42 + Math.sin(k * 7 + i) * .1, 1.75 + k * .95, .75); m.scale.setScalar(.13 * (1 - k) + .02); }); }
function siren(s, t) { s.sir.forEach(({ s: g, l }, i) => { g.rotation.y = t * 9 + i * 1.5; l.intensity = 16 + 14 * Math.sin(t * 9 + i * Math.PI); }); }
function world(s, t) { const a = sm(C.worldSpinStart - .1, C.vote0 + .05, t) * Math.PI * 2.793 + (t - C.worldStart) * .12; s.w.rotation.y = a; s.cl.rotation.y = a * .45; s.gb.rotation.y = -a * 1.4; }

SH[0].t0 = -1; for (let i = 0; i + 1 < SH.length; i++) if (Math.abs(SH[i].t1 - SH[i + 1].t0) > 1e-6) throw new Error('buraco entre planos ' + SH[i].id);

// ================= LEGENDA (1-2 palavras, sem tarja) =================
const clean = (w) => w.replace(/[.,:;…?]+$/g, (m) => (m.includes('?') ? '?' : '')).toUpperCase();
const CH = []; { let i = 0; const W = M.words; while (i < W.length) { const a = W[i], b = W[i + 1]; const dig = /^\d/.test(a.w), pause = /[.,:?!]$/.test(a.w) && !(dig && !/[?!]$/.test(a.w)); /* numero nunca fica solto: junta com a palavra seguinte */ const two = b && !pause && (clean(a.w) + clean(b.w)).length <= 11 && b.start - a.end < .15; const L = two ? [a, b] : [a]; CH.push({ L, t0: L[0].start, t1: 0 }); i += L.length; } CH.forEach((c, i) => { const n = CH[i + 1]; c.t1 = n ? Math.min(n.t0, c.L.at(-1).end + .45) : DUR + 1; }); }
export const chunks = CH;
let W = 540, H = 960; const out = document.createElement('canvas'), cx = out.getContext('2d', { alpha: false }); document.body.appendChild(out);
export function resize(w, h) { W = w; H = h; renderer.setSize(w, h, false); out.width = w; out.height = h; cam.aspect = w / h; cam.updateProjectionMatrix(); }
function caption(t) {
  const c = CH.find((q) => t >= q.t0 - 1e-4 && t < q.t1); if (!c) return null; const k = W / 1080, pop = 1 + .12 * Math.exp(-(t - c.t0) * 22); let fs = 104; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round';
  const ws = c.L.map((w) => clean(w.w)); const meas = () => { cx.font = `800 ${fs * k * pop}px Pop`; return ws.map((w) => cx.measureText(w).width); }; let m = meas(); const gap = 30 * k; let tw = m.reduce((a, b) => a + b, 0) + gap * (m.length - 1); if (tw > 820 * k) { fs *= 820 * k / tw; m = meas(); tw = m.reduce((a, b) => a + b, 0) + gap * (m.length - 1); }
  let x = W / 2 - tw / 2; const y = 1486 * k; const x0 = x; let ai = 0; c.L.forEach((w, i) => { if (t >= w.start - 1e-4) ai = i; }); ws.forEach((w, i) => { cx.lineWidth = 26 * k; cx.strokeStyle = '#000'; cx.strokeText(w, x, y); cx.fillStyle = i === ai ? '#FFD91A' : '#FFFFFF'; cx.fillText(w, x, y); x += m[i] + gap; }); const o = 13 * k; return { text: ws.join(' '), active: ws[ai], x0: x0 - o, x1: x0 + tw + o, y0: y - fs * k * pop * .92 - o, y1: y + fs * k * .12 + o };
}
const nz = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 5.3 + s * 1.1) * .2;
let last = null; const look = new THREE.Vector3();
export function renderAt(t) {
  const s = SH.find((q) => t < q.t1 - 1e-6) ?? SH.at(-1); for (const n in sets) sets[n].g.visible = n === s.set; const S = sets[s.set]; Z.reset(); baby.reset(); baby.root.visible = false;
  let k = clamp((t - Math.max(0, s.t0)) / (Math.min(DUR, s.t1) - Math.max(0, s.t0))); if (s.ease) k = k * k * (3 - 2 * k) * .75 + k * .25; if (s.mid) { const j = 1 - k; cam.position.set(0, 0, 0).addScaledVector(s.p0, j * j).addScaledVector(s.mid, 2 * j * k).addScaledVector(s.p1, k * k); } else cam.position.lerpVectors(s.p0, s.p1, k); if (s.look) look.set(...s.look(t)); else look.lerpVectors(s.l0, s.l1, k);
  cam.position.x += nz(t, 1) * .035; cam.position.y += nz(t, 4) * .03; let fov = 40; let am = 0; if (s.sh) { const u = t - s.sh[0]; if (u >= 0) am += s.sh[1] * Math.exp(-u * 7); } for (const q of s.shL ?? []) if (t >= q) am += .045 * Math.exp(-(t - q) * 9); if (s.punch && t >= s.punch[0]) fov -= 40 * s.punch[1] * Math.exp(-(t - s.punch[0]) * 5); cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.x += am * Math.sin(t * 91); cam.position.y += am * Math.sin(t * 77 + 1); look.x += am * .5 * Math.sin(t * 83 + 2); look.y += am * .5 * Math.sin(t * 97); cam.lookAt(look);
  s.act(t, S); const red = !!s.red; sun.color.set(red ? 0xffd9c8 : 0xfff2d8); hemi.color.set(red ? 0xffb0a8 : 0xcfeaff); hemi.groundColor.set(red ? 0x8a2a30 : 0xb99a72); amb.intensity = red ? 1.0 : .9;
  const f = s.set === 'mundo' ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 1, Z.root.position.z + (s.set === 'escada' ? -1 : 0)), ex = s.set === 'mundo' ? 13 : 9; const sd = s.set === 'alerta' || s.set === 'voto' ? [5, 11, 9] : [7, 11, 6]; sun.position.set(f.x + sd[0], f.y + sd[1], f.z + sd[2]); sun.target.position.copy(f); const sc = sun.shadow.camera; if (sc.right !== ex) { sc.left = -ex; sc.right = ex; sc.top = ex; sc.bottom = -ex; sc.near = .5; sc.far = 45; sc.updateProjectionMatrix(); } rim.position.set(f.x - 5, f.y + 5, f.z - 7); rim.target.position.copy(f);
  renderer.render(scene, cam); cx.drawImage(renderer.domElement, 0, 0, W, H); const cap = caption(t); last = { t, s, cap }; return last;
}
const pv = new THREE.Vector3(); const obb = (a, b) => { const c = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], ax = [c(a.a[1], a.a[2]), c(a.a[2], a.a[0]), c(a.a[0], a.a[1]), c(b.a[1], b.a[2]), c(b.a[2], b.a[0]), c(b.a[0], b.a[1])]; for (const p of a.a) for (const q of b.a) ax.push(c(p, q)); let w = 9; for (const L of ax) { const n = Math.hypot(...L); if (n < 1e-7) continue; const d = (v) => Math.abs(v[0] * L[0] + v[1] * L[1] + v[2] * L[2]) / n; w = Math.min(w, a.a.reduce((s, v) => s + d(v), 0) + b.a.reduce((s, v) => s + d(v), 0) - d([0, 1, 2].map((i) => a.c[i] - b.c[i]))); } return w; };
function pbox(o, w, h, y0 = -h / 2) { let r = [1e9, 1e9, -1e9, -1e9]; for (const x of [-w / 2, w / 2]) for (const y of [y0, y0 + h]) for (const z of [-.05, .1]) { pv.set(x, y, z).applyMatrix4(o.matrixWorld).project(cam); const X = (pv.x + 1) / 2 * W, Y = (1 - pv.y) / 2 * H; r = [Math.min(r[0], X), Math.min(r[1], Y), Math.max(r[2], X), Math.max(r[3], Y)]; } return r.map((v) => +(v * 1080 / W).toFixed(1)); }
// auditoria por quadro (coordenadas em px de 1080x1920)
export function audit(t) {
  const { s, cap } = renderAt(t), S = sets[s.set], boxes = []; const add = (n, o) => boxes.push({ n, b: pbox(o, o.userData.w, o.userData.h) });
  if (s.id === '5b') S.btn.forEach((b, i) => b.q.scale.x > .5 && boxes.push({ n: 'btn' + (i + 1) + ':' + b.name, b: pbox(b.q, 3.5, .64), on: t >= B[i] }));
  if (s.id === '8') { if (S.c1.q.scale.x > .5) boxes.push({ n: 'card1', b: pbox(S.c1.q, 1.86, 1.96) }); if (S.c2.q.scale.x > .5) boxes.push({ n: 'card2', b: pbox(S.c2.q, 1.86, 1.96) }); if (S.ban.position.y < 6.8) boxes.push({ n: 'banner', b: pbox(S.ban, 3.72, 1.52) }); }
  const k = 1080 / W; const cb = cap && { text: cap.text, active: cap.active, b: [cap.x0, cap.y0, cap.x1, cap.y1].map((v) => +(v * k).toFixed(1)) };
  const face = pbox(Z.head, .8, .74, 0); let vis = 0, cast = 0; const dep = []; scene.traverseVisible((o) => { if (o.isMesh) { vis += o.isInstancedMesh ? o.count : 1; if (o.castShadow && o.receiveShadow) cast += o.isInstancedMesh ? o.count : 1; } });
  Z.root.updateWorldMatrix(true, true); const kp = {}; for (const [n, o, y] of [['cabeca', Z.head, .4], ['quadril', Z.hip, 0], ['maoE', Z.aL.h, -.1], ['maoD', Z.aR.h, -.1], ['peE', Z.lL.f, -.1], ['peD', Z.lR.f, -.1], ['ombroE', Z.aL.s, 0], ['ombroD', Z.aR.s, 0]]) kp[n] = pv.set(0, y, 0).applyMatrix4(o.matrixWorld).toArray().map((v) => +v.toFixed(4));
  const quem = {}; const deep = (L, Bs, dir, n) => { let w = -9; for (const m of L) { const a = solid(m); for (const b of Bs) { const p = pen(a, b, dir); if (p > w) { w = p; let o = m; while (o && !o.name) o = o.parent; quem[n] = o?.name; } } } return +Math.max(-9, w).toFixed(4); }; const all = () => meshes(Z.root), pole = s.set === 'poste' ? POLE1 : s.set === 'cafe' && S.pole.visible ? POLE2 : null; const col = { poste: pole ? deep(all(), pole, null, 'poste') : null };
  if (s.set === 'quarto') { col.edredom = +Math.max(...S.cob.map((c) => { c.q.updateWorldMatrix(true, true); const k = solid(c.m); let w = -9; for (const m of meshes(Z.head)) w = Math.max(w, obb(solid(m), k)); return w; })).toFixed(4); col.cama = deep(all(), BED, null, 'cama'); }
  if (s.set === 'escada') col.degrau = deep(all(), S.steps.filter((o) => !o.on).map((o) => ({ c: o.p, h: [.48, ST.h * .485, ST.d * .485] })), null, 'degrau');
  return { kp, col, quem, ph: Z.ph, cap2: [Z.q, Z.f].map((v) => +v.toFixed(4)), t, shot: s.id, beat: s.beat, set: s.set, cam: cam.position.toArray().map((v) => +v.toFixed(4)), dir: cam.getWorldDirection(pv).toArray().map((v) => +v.toFixed(4)), persp: cam.isPerspectiveCamera, shadow: renderer.shadowMap.enabled && sun.castShadow, shadowMapReal: !!sun.shadow.map, vis, cast, boxes, cap: cb, face };
}
export const info = { shots: SH.map((s) => ({ id: s.id, beat: s.beat, set: s.set, t0: Math.max(0, s.t0), t1: Math.min(DUR, s.t1) })), chunks: CH.map((c) => ({ text: c.L.map((w) => clean(w.w)).join(' '), t0: c.t0, t1: c.t1 })), total: TOTAL, fps: M.fps, bumps: C.bumps, climbs: CL, recoil: RF.map((r) => C.poleHit + r[0]) };
export const canvas = out;

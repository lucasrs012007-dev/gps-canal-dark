// Demo voxel "E se voce so pudesse andar em linha reta?" - 8 beats, tempos 100% do audio-manifest.json.
// Deterministico: todo estado e funcao de t. Sem Math.random/Date.now.
import * as THREE from 'three';
import { VB, vox, voxText, voxIcon, house, tree, flower, woodPole, clouds, hills, sky, arrow3D, star, bird, makeZeca, rng, clamp, lerp, sm, outBack } from './vox.js';

const M = await (await fetch('./audio-manifest.json')).json();
const C = M.cuePoints, B = C.curseButtons, DUR = M.totalDuration;
const wd = (x, d = 0) => M.words.slice(d).find((w) => w.w.toLowerCase().replace(/[^a-zà-ú]/g, '') === x).start;
C.words_virar = wd('virar'); C.words_ideia = wd('ideia'); C.curseWords = { pai: wd('pai'), se: wd('se', M.curse.first) };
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
  b.box(0, 0, -2.6, 2.1, .4, 3.6, 0x8a5a34, 0); b.box(0, .4, -2.6, 2.0, .3, 3.5, 0xffffff, 0); b.box(0, 0, -4.5, 2.3, 1.6, .25, 0x7a4a2a, 0); b.box(0, .7, -4.0, 1.3, .2, .6, 0xeaf4ff, 0);
  b.box(-2.3, 0, -4.4, .9, .8, .9, 0xa9703f, 0); b.box(-2.3, .8, -4.4, .18, .5, .18, 0xffffff, 0); b.box(-2.3, 1.3, -4.4, .6, .4, .6, 0xffe27a, 0);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) b.box(-.8 + i * .4 - 0, 0, 1 + j * .55, .4, .05, .55, (i + j) % 2 ? 0xff6f61 : 0xffa39a, .03);
  b.box(-4.45, 2.4, -1.5, .1, 1.3, 1.1, 0xffffff, 0); b.box(-4.4, 2.6, -1.5, .1, .5, .5, 0xffc91f, 0); b.box(-4.4, 3.1, -1.5, .1, .25, .6, 0xe5262f, 0);
  b.box(3.6, 0, -4.7, 1.8, 2.6, 1.0, 0xc7834a, .03); b.box(3.6, 1.2, -4.15, 1.6, .08, .1, 0x7a4a2a, 0); for (const q of [3.1, 4.1]) b.box(q, 1.5, -4.12, .16, .16, .12, 0xffd84a, 0);
  g.add(b.build(), sky(0x6cc4f7, 0xfff0c9), clouds(9, 10, 20, 34, 2, 14)); const bl = vox(2.06, .34, 2.3, 0x3f7de0, 0, .72, -2.0), bl2 = vox(2.08, .1, .4, 0xffffff, 0, 1.0, -2.95); const cob = new THREE.Group(); cob.add(bl, bl2); g.add(cob);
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
  return { steps, dust: burst(g, 34, [0xe8d6b8, 0xffffff, 0xd9b98c], 78, { s0: .1, s1: .28, vx: 6, vy: 2.6, vz: 5 }), stars: mkStars(g, 7, .1) };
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
const dizzyWalk = (t, a = .55) => { Z.walk(t * 2.6, a); };
const beatT = (t, L, f) => L.reduce((s, x) => s + (t >= x ? Math.exp(-(t - x) * f) : 0), 0);

shot('1a', 1, 'poste', 0, 1.14, [3.3, 2.35, 3.1], [2.55, 2.1, 2.05], [.02, 1.95, .22], [.04, 1.95, .2], (t, s) => {
  dizzyWalk(t, .5); const k = Math.exp(-t * 5); Z.root.position.set(0, 0, .02 - .05 * Math.abs(Math.sin(t * 16)) * (1 - k)); Z.head.scale.set(1.06 + .14 * k, 1 + .04 * k, .97 - .16 * k); Z.head.rotation.z = Math.sin(t * 9) * .03; Z.aL.s.rotation.z = .5; Z.aR.s.rotation.z = -.5;
  Z.face({ t: 1, dizzy: true, mouth: 'scream', mo: .5 + .5 * Math.sin(t * 20), brow: 1, browA: -.8 }); orbitStars(s.stars, t, 0, 2.72, 0, .72, 1); s.chips(0, 2, .5, t + .06, 1.0);
}, { sh: [0, .12] });
shot('1b', 1, 'poste', 1.14, C.wakeStart, [5.4, 1.5, 4.6], [3.9, 2.5, 5.6], [0, 1.35, .6], [0, 1.3, .9], (t, s) => {
  Z.walk(t * 2.6, 1); Z.root.position.set(0, 0, .0 - .07 * Math.abs(Math.sin(t * 16.3))); Z.face({ t: 1, open: 1.15, px: .6, brow: .8, browA: -.5, mouth: 'flat' }); orbitStars(s.stars, t, 0, 2.72, 0, .7, 1); s.chips(0, 2, .5, -1);
});
shot('2a', 2, 'quarto', C.wakeStart, C.straightWord - .2, [2.6, 4.7, 2.0], [3.3, 2.7, 5.2], [-.05, 1.1, -2.5], [-.1, 1.95, -1.0], (t, s) => {
  const k = outBack((t - 2.42) / .42), d = clamp((t - 2.42) / .42); Z.root.position.set(0, .74, -.95); Z.root.rotation.x = -Math.PI / 2 * (1 - k); Z.aL.s.rotation.z = .06; Z.aR.s.rotation.z = -.06; Z.face({ t: 1, open: t < 2.4 ? 0 : 1.2, mouth: t < 2.4 ? 'o' : 'flat', mo: .3, brow: d * 1.4 });
  const f = clamp((t - 2.42) / .5); s.cob.position.set(-f * 2.3, Math.sin(f * 3.1) * 1.5 - f * .5, -f * .6); s.cob.rotation.z = f * 1.5; s.cob.rotation.x = f * .3; s.ar.visible = false;
});
shot('2b', 2, 'quarto', C.straightWord - .2, C.coffeeStart, [3.4, 2.7, 7.2], [-1.6, 2.3, 7.6], [.1, 1.25, .8], [0, 1.25, 1.2], (t, s) => {
  const z = lerp(-.7, 1.3, (t - 3.04)); Z.root.position.z = z; Z.walk(t * 2.6, .9); Z.torso.rotation.set(0, 0, 0); Z.face({ t: 1, open: 1.1, mouth: 'flat', brow: .3, browA: .5 }); s.cob.position.set(1.9, .02, .6); s.cob.rotation.set(.0, .5, 0); s.cob.position.y = -.7;
  const k = outBack((t - C.straightWord) / .22); s.ar.visible = t >= C.straightWord; s.ar.scale.setScalar(Math.max(.01, k)); s.ar.position.set(0, .07, z + .75 + Math.sin(t * 14) * .06);
});
shot('3a', 3, 'cafe', C.coffeeStart, C.coffeeWord + .14, [-.5, 2.65, 6.5], [.15, 2.35, 5.7], [.62, 1.5, .5], [.7, 1.55, .7], (t, s) => {
  s.pole.visible = false; const z = lerp(-.4, .55, (t - 4.04) / 1.16); Z.root.position.z = z; Z.walk(t * 2.6, .6); const u = clamp((t - C.words_virar) / .5), tr = u < 1 ? Math.sin(u * Math.PI * .5) : 1; const jit = tr * Math.sin(t * 62) * .035;
  const rel = sm(5.02, 5.14, t); Z.torso.rotation.y = tr * .62 * (1 - rel) + jit; Z.head.rotation.y = tr * .5 * (1 - rel * .4); Z.aL.s.rotation.set(-.25 * tr, 0, lerp(.1, 1.42, tr) * (1 - rel * .5)); Z.aL.e.rotation.set(0, 0, 0); Z.torso.rotation.z = -tr * .14 + jit;
  Z.face({ t: 1, open: 1.1, px: 1, mouth: t > 4.8 ? 'o' : 'flat', mo: .5 + .5 * Math.sin(t * 24), brow: .4, browA: -.7 * tr }); steam(s, t); s.stars.forEach((m) => m.visible = false); s.chips(0, 0, 0, -1);
});
shot('3b', 3, 'cafe', C.coffeeWord + .14, C.ideaStart, [6.8, 2.0, 5.9], [4.9, 2.2, 6.0], [0, 1.45, 4.2], [0, 1.65, 4.62], (t, s) => {
  const h = C.poleHit, zc = 5.06 - .66; s.pole.visible = true; steam(s, t); if (t < h) { const k = (t - 5.2) / (h - 5.2); Z.root.position.z = lerp(zc - 2.0, zc, k); Z.walk(t * 3, 1); Z.head.rotation.y = .75 * (1 - sm(5.5, 5.75, t)); Z.face({ t: 1, px: k < .75 ? 1 : 0, open: k > .8 ? 1.4 : 1, mouth: k > .8 ? 'o' : 'smile', brow: k > .8 ? 2 : 0 }); s.stars.forEach((m) => m.visible = false); s.chips(0, 0, 0, -1); }
  else { const u = t - h, q = Math.exp(-u * 7) * Math.cos(u * 26); Z.root.position.z = zc - .34 * sm(.08, .4, u); Z.root.scale.set(1 + .22 * q, 1 - .1 * q, 1 - .34 * q); Z.head.scale.set(1 + .18 * q, 1, 1 - .25 * q); Z.root.rotation.x = -.16 * sm(.06, .35, u) + Math.sin(t * 7) * .03; Z.aL.s.rotation.set(-1.1 * Math.exp(-u * 4), 0, .75); Z.aR.s.rotation.set(-1.1 * Math.exp(-u * 4), 0, -.75); Z.head.rotation.z = Math.sin(t * 8) * .13; Z.face({ t: 1, dizzy: true, mouth: u < .25 ? 'scream' : 'o', mo: .3 }); orbitStars(s.stars, t, 0, 2.75, Z.root.position.z - .15, .75, outBack(u / .2)); s.chips(0, 2, zc + .45, u, 1.1); }
}, { sh: [C.poleHit, .3], punch: [C.poleHit, .16] });
shot('4a', 4, 'ideia', C.ideaStart, C.backwardsStart, [-1.6, 1.25, 5.6], [.9, 1.7, 4.7], [0, 1.95, 0], [0, 2.15, 0], (t, s) => {
  Z.idle(t); const k = outBack((t - C.words_ideia) / .22); const up = sm(C.words_ideia - .12, C.words_ideia + .08, t); Z.aR.s.rotation.set(lerp(0, -2.75, up), 0, -.18); Z.aR.e.rotation.x = -.15 * up; Z.aR.fi.visible = up > .5; Z.aL.s.rotation.set(0, 0, .75); Z.aL.e.rotation.set(-.4, 0, -1.7); Z.head.rotation.z = (1 - up) * .12; Z.body.position.y = Math.abs(Math.sin((t - C.words_ideia) * 9)) * .1 * up;
  Z.face({ t: 1, open: up > .5 ? 1.2 : .75, px: up > .5 ? 0 : -.8, py: up > .5 ? .4 : .9, mouth: up > .5 ? 'grin' : 'flat', brow: up * 1.2, browA: up ? 0 : .5 }); s.L.visible = t > C.words_ideia; s.L.scale.setScalar(Math.max(.01, k)); s.L.position.set(0, 2.78 + Math.sin(t * 5) * .04, .1); s.L.rotation.y = t * 1.5;
  s.rays.forEach((m, i) => { const a = i / 8 * 6.283, R = .58 + .08 * Math.sin(t * 16 + i * 3.14); m.position.set(Math.cos(a) * R, .4 + Math.sin(a) * R, 0); m.rotation.z = a - Math.PI / 2; }); s.pl.position.set(0, 3.1, 1); s.pl.intensity = s.L.visible ? 9 : 0;
});
shot('4b', 4, 'faixa', C.backwardsStart, C.curseStart, [5.9, 1.7, 3.6], [5.0, 2.7, -2.0], [0, 1.4, 2.0], [0, 1.4, -4.4], (t, s) => {
  const k = (t - C.backwardsStart) / (C.curseStart - C.backwardsStart); const z = lerp(2.0, -4.6, k); Z.root.position.z = z; Z.walk(t * 2.6, 1, -1); Z.torso.rotation.x = -.07; Z.head.rotation.y = .55 + .5 * sm(.35, .5, k) - .2 * sm(.7, .85, k); Z.bip.visible = (t * 2.6) % 1 < .5; Z.aL.s.rotation.set(-1.45, 0, .15); Z.aL.e.rotation.x = -.35 + Math.sin(t * 16) * .1; Z.face({ t: 1, px: .7, mouth: 'grin', mo: .5, brow: 1, open: 1.05 });
  const hc = 9.28, u = t - hc, zc = lerp(2.0, -4.6, (hc - C.backwardsStart) / (C.curseStart - C.backwardsStart)) - .5; s.cone.position.set(.05, 0, zc); s.cone.rotation.set(0, 0, 0); if (u > 0) { s.cone.position.set(.05 + u * 1.3, Math.max(.05, 4.2 * u - 6 * u * u), zc - u * 3.4); s.cone.rotation.set(-u * 9, u * 3, 0); }
  s.ar.position.set(0, .02, z - .9 - Math.sin(t * 14) * .08);
});
const shC = C.curseWords;
shot('5a', 5, 'alerta', C.curseStart, shC.se - .04, [1.5, 1.9, 7.2], [.35, 2.2, 5.7], [0, 2.0, 0], [0, 2.15, 0], (t, s) => {
  siren(s, t); s.pod.visible = false; s.btn.forEach((b) => b.q.visible = false); s.sp.forEach((f) => f(0, 0, 0, -1)); const pop = sm(C.curseStart, C.curseStart + .12, t); Z.aR.s.rotation.set(-1.5 * pop - .1 * beatT(t, [10.38, 10.54, 10.88, 11.22], 9), 0, -.02); Z.aR.fi.visible = true; Z.aL.s.rotation.set(0, 0, .7); Z.aL.e.rotation.set(-.3, 0, -1.6); Z.torso.rotation.x = .1; Z.head.rotation.x = -.06; Z.head.rotation.y = -.12; Z.face({ t: 1, open: .82, mouth: 'grin', mo: beatT(t, [10.38, 10.54, 10.88, 11.22], 12), brow: -.3, browA: .9 });
  const u = t - shC.pai; baby.root.visible = u > -.22; baby.root.scale.setScalar(.44); baby.lL.s.rotation.set(-1.4, 0, .25); baby.lR.s.rotation.set(-1.4, 0, -.25); const y = u < 0 ? -u * 9 : Math.abs(Math.sin(u * 9)) * .35 * Math.exp(-u * 4); baby.root.position.set(0, 2.28 + y, .12); Z.root.scale.y = 1 - .1 * (u > 0 ? Math.exp(-u * 8) * Math.cos(u * 24) : 0); baby.aL.s.rotation.set(0, 0, 2.6 + Math.sin(t * 22) * .3); baby.aR.s.rotation.set(0, 0, -2.6 - Math.sin(t * 22) * .3); baby.head.scale.setScalar(1.25); baby.face({ t: 1, open: 1.3, mouth: 'grin', mo: .8, brow: 1 }); s.dust(0, 2.5, .2, u, .6);
}, { sh: [C.curseStart, .16], red: true });
shot('5b', 5, 'alerta', shC.se - .04, C.stairsStart, [.55, 2.85, 10.9], [-.25, 2.95, 9.5], [0, 2.95, 0], [0, 3.0, 0], (t, s) => {
  siren(s, t); const n = B.filter((x) => t >= x).length; s.pod.visible = true; Z.root.position.set(0, .46, .9); Z.root.scale.setScalar(.86); Z.idle(t); Z.aR.s.rotation.set(-1.5 - .12 * beatT(t, B, 8), 0, -.05); Z.aR.e.rotation.x = 0; Z.aR.fi.visible = true; Z.aL.s.rotation.set(0, 0, n ? 2.5 + .25 * beatT(t, B, 8) : .5); Z.aL.e.rotation.set(0, 0, 0); Z.aL.fi.visible = n > 0; Z.body.position.y = .1 * beatT(t, B, 8); Z.face({ t: 1, mouth: 'grin', mo: beatT(t, B, 8), brow: .5 + beatT(t, B, 6), browA: n ? 0 : .8 });
  s.btn.forEach((b, i) => { b.q.visible = true; const on = t >= B[i], u = t - B[i], e = on ? 1 + .06 * Math.exp(-u * 9) * Math.cos(u * 24) : Math.min(1.03, outBack((t - s.in0 - i * .05) / .25)); b.q.scale.setScalar(Math.max(.01, e)); b.q.position.z = on ? .22 * Math.exp(-u * 5) : 0; b.base.material.color.set(0x59606e); if (on) b.base.material.color.copy(b.c); b.base.material.emissive.copy(b.c); b.base.material.emissiveIntensity = on ? .28 + .7 * Math.exp(-u * 7) : 0; const c = on ? 0xffffff : 0xc4cad4; b.tx.userData.mat.color.set(c); b.im.userData.mat.color.set(c); b.tx.userData.mat.emissiveIntensity = b.im.userData.mat.emissiveIntensity = on ? .45 : .12; s.sp[i](0, b.q.position.y, -.75, on ? u + .02 : -1, .8); }); s.dust(0, 0, 0, -1);
}, { sh: [B[0], .05], shL: B, red: true });
shot('6a', 6, 'escada', C.stairsStart, C.slipStart + .06, [6.6, 1.9, 3.8], [6.0, 2.7, 2.4], [0, 1.6, -1.2], [0, 2.2, -2.2], (t, s) => {
  const k = (t - C.stairsStart) / (C.slipStart + .06 - C.stairsStart), n = k * 4.3 - .3; const z = -.9 - n * ST.d, i = Math.max(0, Math.floor(n) + 1), f = n - Math.floor(n); Z.root.position.set(0, Math.max(0, lerp(i - 1, i, sm(0, .6, f)) * ST.h), z); if (n < 0) Z.root.position.y = 0; Z.walk(t * 4.6, .8, -1); Z.bip.visible = (t * 5) % 1 < .5; Z.head.rotation.y = .5; Z.face({ t: 1, mouth: 'grin', mo: .4, brow: 1, px: .6 }); stairs(s, 0, 0); s.stars.forEach((m) => m.visible = false); s.dust(0, 0, 0, -1);
});
shot('6b', 6, 'escada', C.slipStart + .06, C.worldStart, [5.0, 1.5, 4.6], [3.9, 1.9, 4.9], [0, 1.6, -1.6], [0, .95, .4], (t, s) => {
  const t0 = C.slipStart + .06, u = t - t0, T = C.stairsCrash - t0, k = clamp(u / T), h0 = 4 * ST.h, land = t >= C.stairsCrash; const kk = k * k * .55 + k * .45, z = lerp(-.9 - 4 * ST.d, .35, kk), b = Math.abs(Math.sin(k * Math.PI * 4)) * .22 * (1 - k); Z.root.position.set(0, lerp(h0, 0, kk) - .5 * sm(0, .3, k) + b, z); const v = t - C.stairsCrash;
  Z.root.rotation.x = -.35 + (land ? .2 * sm(0, .2, v) : Math.sin(k * 14) * .12); Z.lL.s.rotation.x = -1.35 + Math.sin(t * 30) * .12 * (land ? 0 : 1); Z.lR.s.rotation.x = -1.2 - Math.sin(t * 30) * .12 * (land ? 0 : 1); Z.lL.s.rotation.z = .2; Z.lR.s.rotation.z = -.2; const fl = land ? .7 : 2.5 + Math.sin(t * 34) * .4; Z.aL.s.rotation.set(0, 0, fl); Z.aR.s.rotation.set(0, 0, -fl); if (land) { const q = Math.exp(-v * 9) * Math.cos(v * 30); Z.root.scale.set(1 + .2 * q, 1 - .25 * q, 1 + .1 * q); }
  Z.face({ t: 1, open: 1.4, dizzy: land, mouth: land ? 'o' : 'scream', mo: .7, brow: 2 }); stairs(s, u, 1); s.dust(0, .1, .3, v, .9); orbitStars(s.stars, t, 0, 1.95, Z.root.position.z - .5, .7, land ? outBack(v / .2) : 0);
}, { sh: [C.stairsCrash, .26] });
shot('7a', 7, 'mundo', C.worldStart, C.worldSpinStart - .04, [1.9, 1.7, 4.7], [-1.2, 2.3, 4.7], [0, 1.6, 0], [0, 1.65, 0], (t, s) => {
  world(s, t); Z.root.position.y = .12; Z.idle(t); const k = sm(16.1, 16.5, t); Z.aL.s.rotation.set(0, 0, lerp(.2, 1.55, k)); Z.aR.s.rotation.set(0, 0, -lerp(.2, 1.55, k)); Z.aL.e.rotation.set(0, 0, 0); Z.aR.e.rotation.set(0, 0, 0); Z.head.rotation.x = -.05; Z.face({ t: 1, open: 1.1, mouth: k > .3 ? 'grin' : 'flat', brow: k * 1.2 });
});
shot('7b', 7, 'mundo', C.worldSpinStart - .04, C.vote0, [-.6, 3.4, 4.9], [7, 20.5, 13], [0, 1.6, 0], [0, .6, 0], (t, s) => {
  world(s, t); Z.root.position.y = .12; const w = t * 9; Z.aL.s.rotation.set(0, 0, 1.6 + Math.sin(w) * .35); Z.aR.s.rotation.set(0, 0, -1.6 + Math.sin(w) * .35); Z.root.rotation.y = Math.atan2(cam.position.x, cam.position.z) * .8; Z.body.position.y = Math.abs(Math.sin(t * 8)) * .12; Z.head.rotation.x = -.85 * sm(3.2, 9, cam.position.y); Z.torso.rotation.x = -.12 * sm(3.2, 9, cam.position.y); Z.face({ t: 1, open: 1.1, mouth: 'grin', mo: .8, brow: 1.4 });
}, { ease: true, mid: v3([1, 13, 5]) });
shot('8', 8, 'voto', C.vote0, DUR + 1, [-1.1, 2.75, 12.6], [.55, 3.2, 11.0], [0, 3.15, 0], [0, 3.17, 0], (t, s) => {
  const v1 = C.vote1Start, v2 = C.vote2Start, fb = C.finalBanner, on1 = t >= v1 && t < v2, on2 = t >= v2 && t < fb, fin = t >= fb; Z.root.position.set(0, 0, .9); Z.root.scale.setScalar(.92); Z.idle(t);
  const kl = on2 ? 1 : 0, kr = on1 ? 1 : 0; const a = sm(v1, v1 + .14, t) * (1 - sm(v2 - .08, v2, t)), b = sm(v2, v2 + .14, t) * (1 - sm(fb - .05, fb + .05, t)), f = sm(fb, fb + .12, t); Z.root.scale.setScalar(.86); Z.root.position.y = .32;
  Z.aR.s.rotation.set(0, 0, -(.25 + 2.15 * a + 2.35 * f)); Z.aL.s.rotation.set(0, 0, .25 + 2.15 * b + 2.35 * f); Z.aL.e.rotation.set(0, 0, 0); Z.aR.e.rotation.set(0, 0, 0); Z.aR.fi.visible = a > .5 || f > .5; Z.aL.fi.visible = b > .5 || f > .5; Z.head.rotation.y = -.35 * a + .35 * b; Z.head.rotation.z = .08 * a - .08 * b; Z.body.position.y = f * Math.abs(Math.sin((t - fb) * 10)) * .16; Z.face({ t: 1, open: 1.1, px: -.8 * a + .8 * b, py: .5 * (a + b), mouth: 'grin', mo: .4 + .6 * beatT(t, [v1, v2, fb], 6), brow: .6 + f });
  s.pod.position.z = .9; const ap = (c, i, u, on) => { const e = Math.min(1.02, outBack((t - C.vote0 - i * .07) / .24)); c.q.scale.setScalar(Math.max(.01, e * (1 + (u > 0 ? .04 * Math.exp(-u * 7) * Math.cos(u * 22) : 0) + (on ? .025 : 0)))); c.q.position.z = on ? .16 : 0; c.base.material.emissiveIntensity = on ? .5 + .15 * Math.sin(t * 16) : .14; }; ap(s.c1, 0, t - v1, on1 || fin); ap(s.c2, 1, t - v2, on2 || fin);
  s.a1.position.set(.42, .5 + Math.sin(t * 9) * .04 - .36, .22); s.a1.rotation.set(-Math.PI / 2, 0, 0); s.gl.position.set(.5, .5, .3); s.gl.rotation.set(.35, t * 3.4, 0);
  const bt = v1 + .7, e = clamp((t - bt) / .2); s.ban.position.set(0, 5.72 + (1 - e * e) * 3, .1 + f * .12); const u = t - fb; s.ban.scale.setScalar(1 + (u > 0 ? .055 * Math.exp(-u * 6) * Math.cos(u * 20) : 0)); s.bb.material.emissiveIntensity = u > 0 ? .15 + .5 * Math.exp(-u * 4) : .12; s.conf(0, 4.4, -1.1, u, 1.15);
}, { sh: [C.finalBanner, .13], shL: [C.vote1Start, C.vote2Start, C.finalBanner], ease: true });

function steam(s, t) { s.mug.rotation.z = Math.sin(t * 20) * .02; s.steam.forEach((m, i) => { const k = (t * .9 + i / 6) % 1; m.position.set(1.42 + Math.sin(k * 7 + i) * .1, 1.75 + k * .95, .75); m.scale.setScalar(.13 * (1 - k) + .02); }); }
function siren(s, t) { s.sir.forEach(({ s: g, l }, i) => { g.rotation.y = t * 9 + i * 1.5; l.intensity = 16 + 14 * Math.sin(t * 9 + i * Math.PI); }); }
function stairs(s, u, on) { s.steps.forEach((q) => { const tau = on ? u - q.d - (ST.n - q.i) * .035 : -1; if (tau <= 0) { q.m.position.set(...q.p); q.m.rotation.set(0, 0, 0); return; } let y = q.p[1] + q.v[1] * tau - 7 * tau * tau; const g = ST.h / 2; let r = 1; if (y < g) { y = g; r = .55; } q.m.position.set(q.p[0] + q.v[0] * tau * r, y, q.p[2] + q.v[2] * tau * r); q.m.rotation.set(q.w * tau * r, q.w * .4 * tau, 0); }); }
function world(s, t) { const a = sm(C.worldSpinStart - .1, C.vote0 + .05, t) * Math.PI * 2.6 + (t - C.worldStart) * .12; s.w.rotation.y = a; s.cl.rotation.y = a * .45; s.gb.rotation.y = -a * 1.4; }

SH[0].t0 = -1; for (let i = 0; i + 1 < SH.length; i++) if (Math.abs(SH[i].t1 - SH[i + 1].t0) > 1e-6) throw new Error('buraco entre planos ' + SH[i].id);

// ================= LEGENDA (1-2 palavras, sem tarja) =================
const clean = (w) => w.replace(/[.,:;…?]+$/g, (m) => (m.includes('?') ? '?' : '')).toUpperCase();
const CH = []; { let i = 0; const W = M.words; while (i < W.length) { const a = W[i], b = W[i + 1]; const pause = /[.,:?!]$/.test(a.w); const two = b && !pause && (clean(a.w) + clean(b.w)).length <= 11 && b.start - a.end < .15; const L = two ? [a, b] : [a]; CH.push({ L, t0: L[0].start, t1: 0 }); i += L.length; } CH.forEach((c, i) => { const n = CH[i + 1]; c.t1 = n ? Math.min(n.t0, c.L.at(-1).end + .45) : DUR + 1; }); }
export const chunks = CH;
let W = 540, H = 960; const out = document.createElement('canvas'), cx = out.getContext('2d', { alpha: false }); document.body.appendChild(out);
export function resize(w, h) { W = w; H = h; renderer.setSize(w, h, false); out.width = w; out.height = h; cam.aspect = w / h; cam.updateProjectionMatrix(); }
function caption(t) {
  const c = CH.find((q) => t >= q.t0 - 1e-4 && t < q.t1); if (!c) return null; const k = W / 1080, pop = 1 + .12 * Math.exp(-(t - c.t0) * 22); let fs = 104; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round';
  const ws = c.L.map((w) => clean(w.w)); const meas = () => { cx.font = `800 ${fs * k * pop}px Pop`; return ws.map((w) => cx.measureText(w).width); }; let m = meas(); const gap = 30 * k; let tw = m.reduce((a, b) => a + b, 0) + gap * (m.length - 1); if (tw > 820 * k) { fs *= 820 * k / tw; m = meas(); tw = m.reduce((a, b) => a + b, 0) + gap * (m.length - 1); }
  let x = W / 2 - tw / 2; const y = 1478 * k; const x0 = x; let ai = 0; c.L.forEach((w, i) => { if (t >= w.start - 1e-4) ai = i; }); ws.forEach((w, i) => { cx.lineWidth = 26 * k; cx.strokeStyle = '#000'; cx.strokeText(w, x, y); cx.fillStyle = i === ai ? '#FFD91A' : '#FFFFFF'; cx.fillText(w, x, y); x += m[i] + gap; }); const o = 13 * k; return { text: ws.join(' '), active: ws[ai], x0: x0 - o, x1: x0 + tw + o, y0: y - fs * k * pop * .92 - o, y1: y + fs * k * .12 + o };
}
const nz = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 5.3 + s * 1.1) * .2;
let last = null; const look = new THREE.Vector3();
export function renderAt(t) {
  const s = SH.find((q) => t < q.t1 - 1e-6) ?? SH.at(-1); for (const n in sets) sets[n].g.visible = n === s.set; const S = sets[s.set]; Z.reset(); Z.torso.scale.set(1, 1, 1); baby.reset(); baby.root.visible = false;
  let k = clamp((t - Math.max(0, s.t0)) / (Math.min(DUR, s.t1) - Math.max(0, s.t0))); if (s.ease) k = k * k * (3 - 2 * k) * .75 + k * .25; if (s.mid) { const j = 1 - k; cam.position.set(0, 0, 0).addScaledVector(s.p0, j * j).addScaledVector(s.mid, 2 * j * k).addScaledVector(s.p1, k * k); } else cam.position.lerpVectors(s.p0, s.p1, k); look.lerpVectors(s.l0, s.l1, k);
  cam.position.x += nz(t, 1) * .035; cam.position.y += nz(t, 4) * .03; let fov = 40; let am = 0; if (s.sh) { const u = t - s.sh[0]; if (u >= 0) am += s.sh[1] * Math.exp(-u * 7); } for (const q of s.shL ?? []) if (t >= q) am += .045 * Math.exp(-(t - q) * 9); if (s.punch && t >= s.punch[0]) fov -= 40 * s.punch[1] * Math.exp(-(t - s.punch[0]) * 5); cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.x += am * Math.sin(t * 91); cam.position.y += am * Math.sin(t * 77 + 1); look.x += am * .5 * Math.sin(t * 83 + 2); look.y += am * .5 * Math.sin(t * 97); cam.lookAt(look);
  s.act(t, S); const red = !!s.red; sun.color.set(red ? 0xffd9c8 : 0xfff2d8); hemi.color.set(red ? 0xffb0a8 : 0xcfeaff); hemi.groundColor.set(red ? 0x8a2a30 : 0xb99a72); amb.intensity = red ? 1.0 : .9;
  const f = s.set === 'mundo' ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 1, Z.root.position.z), ex = s.set === 'mundo' ? 13 : 9; const sd = s.set === 'alerta' || s.set === 'voto' ? [5, 11, 9] : [7, 11, 6]; sun.position.set(f.x + sd[0], f.y + sd[1], f.z + sd[2]); sun.target.position.copy(f); const sc = sun.shadow.camera; if (sc.right !== ex) { sc.left = -ex; sc.right = ex; sc.top = ex; sc.bottom = -ex; sc.near = .5; sc.far = 45; sc.updateProjectionMatrix(); } rim.position.set(f.x - 5, f.y + 5, f.z - 7); rim.target.position.copy(f);
  renderer.render(scene, cam); cx.drawImage(renderer.domElement, 0, 0, W, H); const cap = caption(t); last = { t, s, cap }; return last;
}
const pv = new THREE.Vector3();
function pbox(o, w, h, y0 = -h / 2) { let r = [1e9, 1e9, -1e9, -1e9]; for (const x of [-w / 2, w / 2]) for (const y of [y0, y0 + h]) for (const z of [-.05, .1]) { pv.set(x, y, z).applyMatrix4(o.matrixWorld).project(cam); const X = (pv.x + 1) / 2 * W, Y = (1 - pv.y) / 2 * H; r = [Math.min(r[0], X), Math.min(r[1], Y), Math.max(r[2], X), Math.max(r[3], Y)]; } return r.map((v) => +(v * 1080 / W).toFixed(1)); }
// auditoria por quadro (coordenadas em px de 1080x1920)
export function audit(t) {
  const { s, cap } = renderAt(t), S = sets[s.set], boxes = []; const add = (n, o) => boxes.push({ n, b: pbox(o, o.userData.w, o.userData.h) });
  if (s.id === '5b') S.btn.forEach((b, i) => b.q.scale.x > .5 && boxes.push({ n: 'btn' + (i + 1) + ':' + b.name, b: pbox(b.q, 3.5, .64), on: t >= B[i] }));
  if (s.id === '8') { if (S.c1.q.scale.x > .5) boxes.push({ n: 'card1', b: pbox(S.c1.q, 1.86, 1.96) }); if (S.c2.q.scale.x > .5) boxes.push({ n: 'card2', b: pbox(S.c2.q, 1.86, 1.96) }); if (S.ban.position.y < 6.8) boxes.push({ n: 'banner', b: pbox(S.ban, 3.72, 1.52) }); }
  const k = 1080 / W; const cb = cap && { text: cap.text, active: cap.active, b: [cap.x0, cap.y0, cap.x1, cap.y1].map((v) => +(v * k).toFixed(1)) };
  const face = pbox(Z.head, .8, .74, 0); let vis = 0, cast = 0; const dep = []; scene.traverseVisible((o) => { if (o.isMesh) { vis += o.isInstancedMesh ? o.count : 1; if (o.castShadow && o.receiveShadow) cast += o.isInstancedMesh ? o.count : 1; } });
  return { t, shot: s.id, beat: s.beat, set: s.set, cam: cam.position.toArray().map((v) => +v.toFixed(4)), dir: cam.getWorldDirection(pv).toArray().map((v) => +v.toFixed(4)), persp: cam.isPerspectiveCamera, shadow: renderer.shadowMap.enabled && sun.castShadow, shadowMapReal: !!sun.shadow.map, vis, cast, boxes, cap: cb, face };
}
export const info = { shots: SH.map((s) => ({ id: s.id, beat: s.beat, set: s.set, t0: Math.max(0, s.t0), t1: Math.min(DUR, s.t1) })), chunks: CH.map((c) => ({ text: c.L.map((w) => clean(w.w)).join(' '), t0: c.t0, t1: c.t1 })), total: TOTAL, fps: M.fps };
export const canvas = out;

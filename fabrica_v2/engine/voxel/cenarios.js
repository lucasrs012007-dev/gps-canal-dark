// Biblioteca P1 de cenarios voxel reutilizaveis. Uso: const refs = buildRua(grupo, { ...opcoes }).
// buildTrilha, buildRua, buildQuarto, buildCafe e buildEscadaria sairam da v3 aprovada, sem mudar medida nem cor.
// Deterministico: sem Math.random/Date.now. Cada build poe tudo no grupo e devolve as pecas animaveis.
import * as THREE from 'three';
import { VB, vox, voxText, house, tree, flower, woodPole, clouds, hills, sky, arrow3D, star, bird, rng, clamp, lerp, boxAt } from './vox.js';

export const GR = 0x74c94f, SW = 0xd9d4c8, AS = 0x5b6270;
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
export const PAL = [[0xffb45e, 0xc9433c], [0x7cc8f2, 0x3a62a8], [0xff8f8f, 0x8c3b52], [0xb6e07a, 0x4b7d3a], [0xf6e08a, 0xb8642f], [0xd3a8f0, 0x6b4a9c]];
// rua residencial. o: cross (faixa), skipR (sem casas a direita entre z), fl (largura das flores), car/carX/carZ, top/bot (ceu), h1/h2, extra(b)
export function buildRua(g, { seed = 32, ...o } = {}) {
  const b = new VB(seed), sk = o.skipR ?? [99, 99]; ground(b, -16, 24, o);
  for (let i = 0; i < 5; i++) { const p = PAL[(i + seed) % 6], q = PAL[(i * 2 + seed + 3) % 6]; const zr = -13 + i * 7.4; if (!(zr > sk[0] - 3 && zr < sk[1] + 3)) house(b, 7.2, zr, -Math.PI / 2, p[0], p[1], 9, 6 + (i % 2) * 3, 7); house(b, -13, -12 + i * 7.2, Math.PI / 2, q[0], q[1], 9, 9 - (i % 2) * 3, 7); }
  for (let i = 0; i < 6; i++) { const zt = -11.5 + i * 7.4; if (!(zt > sk[0] - 1.5 && zt < sk[1] + 1.5)) tree(b, 3.7, zt, 1.5 + (i % 2) * .4, i % 2 ? 0x57b842 : 0x3f9e4a); tree(b, -9.6, -11 + i * 7.2 + 1.5, 1.6, 0x5cc04a); }
  for (let i = 0; i < 26; i++) flower(b, 2 + b.r() * (o.fl ?? 2.2), -12 + b.r() * 30, [0xff5d73, 0xffd84a, 0xffffff, 0xb77bff][i % 4]);
  if (o.extra) o.extra(b);
  g.add(b.build()); g.add(hills(seed, o.h1 ?? 0x7fc58a, o.h2 ?? 0xa9d3e6), clouds(o.cl ?? seed + 5, 13, 24, 46, 11, 24), sky(o.top ?? 0x4fb4f2, o.bot ?? 0xd8f3ff));
  // carro voxel parado
  const car = new THREE.Group(); const cc = o.car ?? 0x2fc4b2; car.add(vox(1.5, .5, 3, cc, 0, .3, 0), vox(1.3, .5, 1.5, cc, 0, .8, -.1), vox(1.34, .36, 1.2, 0xbdefff, 0, .85, -.1), vox(1.1, .36, 1.54, 0xbdefff, 0, .85, -.1), vox(.3, .18, .06, 0xfff4b0, .5, .5, 1.5), vox(.3, .18, .06, 0xfff4b0, -.5, .5, 1.5));
  for (const [x, z] of [[.72, 1], [-.72, 1], [.72, -1], [-.72, -1]]) car.add(vox(.22, .56, .56, 0x23262d, x, 0, z), vox(.24, .24, .24, 0xd6dde4, x, .16, z)); car.position.set(o.carX ?? -4, -.1, o.carZ ?? 6); g.add(car); return car;
}
export const mkStars = (g, n, s) => { const L = []; for (let i = 0; i < n; i++) { const m = i % 4 === 3 ? bird([0x4fc3ff, 0xff7ab0][(i >> 2) % 2]) : star(0xffd21f, s); g.add(m); L.push(m); } return L; };
export const orbitStars = (L, t, x, y, z, r, k) => L.forEach((m, i) => { const a = i / L.length * 6.283 + t * 5; m.visible = k > 0; m.position.set(x + Math.cos(a) * r, y + Math.sin(t * 7 + i * 1.7) * .09, z + Math.sin(a) * r); if (m.userData.w1) { m.rotation.y = -a; m.userData.w1.rotation.z = Math.sin(t * 40) * .7; m.userData.w2.rotation.z = -Math.sin(t * 40) * .7; } else m.rotation.y = t * 6 + i; m.scale.setScalar(Math.max(.001, k)); });

// particulas de cubos com fisica fechada (deterministica)
export function burst(g, n, colors, seed, o) { const r = rng(seed), L = []; for (let i = 0; i < n; i++) { const s = lerp(o.s0, o.s1, r()); const m = vox(s, s, s, colors[i % colors.length]); g.add(m); L.push({ m, s, v: [(r() - .5) * o.vx, o.vy * (.4 + r() * .8), (r() - .5) * o.vz + (o.vz0 ?? 0)], w: (r() - .5) * 14, p: [(r() - .5) * .4, r() * .3, (r() - .5) * .4] }); }
  return (x, y, z, tau, life = 1.2) => L.forEach((q) => { q.m.visible = tau > 0 && tau < life; if (!q.m.visible) return; let h = y + q.p[1] + q.v[1] * tau - 5.5 * tau * tau; h = Math.max(q.s / 2, h); q.m.position.set(x + q.p[0] + q.v[0] * tau, h, z + q.p[2] + q.v[2] * tau); q.m.rotation.set(q.w * tau, q.w * .7 * tau, 0); const k = q.s * clamp((life - tau) * 4); q.m.scale.setScalar(Math.max(.001, k)); }); }
// trilha amarela ate o horizonte, barraquinha e barreira vermelha (WX = plano da barreira, z = altura do impacto)
export function buildTrilha(g, { WX, z: HZ }) {
  const b = new VB(11); for (let z = -10; z < 18; z++) for (let x = -9; x <= 9; x++) if (Math.abs(x) > 0) b.box(x, -1, z, .98, 1 + (b.r() < .12 ? .05 : 0), .98, (x + z) % 2 ? 0x7ed058 : 0x86d860, .05);
  for (let i = 0; i < 26; i++) for (const q of [-1, 1]) b.box(q * 29.4, -1.012, -88 + i * 4.2, 40, 1, 4.2, i % 2 ? 0x7ed058 : 0x86d860, .04); for (let i = 0; i < 19; i++) for (const q of [-1, 1]) b.box(q * 5, -1, -88 + i * 4.2, 9, 1, 4.2, i % 2 ? 0x7ed058 : 0x86d860, .04);
  for (let z = -90; z < 18; z++) { b.box(0, -1, z, 1.02, 1.03, .98, z % 2 ? 0xffd21f : 0xffc914, .03); for (const q of [-.56, .56]) b.box(q, -1, z, .1, 1.07, 1, 0xfff3b8, .02); }
  for (let z = -88; z < 17; z += 2) { b.box(0, .03, z - .3, .26, .035, .6, 0xf0641e, 0); for (let r = 0; r < 5; r++) b.box(0, .03, z + .04 + r * .09, .8 - r * .17, .035, .092, 0xf0641e, 0); }
  for (const q of [-1, 1]) for (const [z0, n] of [[2.6, 7], [-7.5, 8]]) { const xc = q * 1.35; b.box(xc, 0, z0 + n * .25 - .25, 1.06, .1, n * .5 + .2, 0x8a5a34, .04); for (let i = 0; i < n; i++) for (const dx of [-.3, 0, .3]) { flower(b, xc + dx, z0 + i * .5, [0xff5d73, 0xffffff, 0xb77bff, 0xff8fd0][(i + (dx > 0) + (q > 0) * 2) % 4]); b.box(xc + dx, .1, z0 + i * .5 + .18, .2, .1, .2, 0x4fae3c, .1); } }
  b.box(-2.75, 0, .95, .9, 1.0, 1.7, 0x38b6c9, .03); b.box(-2.72, 1.0, .95, 1.1, .12, 1.9, 0xfff3dc, 0); for (const [x, z] of [[-2.3, .1], [-2.3, 1.8], [-3.7, .1], [-3.7, 1.8]]) b.box(x, 0, z, .1, 2.35, .1, 0xffffff, 0); for (let i = 0; i < 6; i++) { b.box(-3, 2.35, .05 + i * .36, 1.9, .16, .36, i % 2 ? 0xffffff : 0xff5fa2, 0); b.box(-2.02, 2.14, .05 + i * .36, .1, .24, .36, i % 2 ? 0xffffff : 0xff5fa2, 0); }
  b.box(-2.95, 2.5, .95, .34, .3, .34, 0xd99a4e, 0); b.box(-2.95, 2.8, .95, .5, .2, .5, 0xe8b063, 0); b.box(-2.95, 3.0, .95, .66, .42, .66, 0xff9fc4, 0); b.box(-2.95, 3.42, .95, .46, .26, .46, 0xffffff, 0); b.box(-2.95, 3.68, .95, .18, .18, .18, 0xe5262f, 0);
  for (const [z, c] of [[.5, 0xff9fc4], [.95, 0xfff7e0], [1.4, 0x9be3c0]]) { b.box(-2.45, 1.12, z, .14, .2, .14, 0xe8b063, 0); b.box(-2.45, 1.32, z, .26, .2, .26, c, 0); }
  woodPole(b, -2.05, -9.5, 7); for (const [x, z, h, c] of [[-5.5, -4, 1.7, 0x57b842], [-5.4, -11, 1.5, 0x3f9e4a], [5.4, -6, 1.8, 0x57b842], [4.4, -15, 1.6, 0x5cc04a], [-4, -18, 1.7, 0x57b842], [6.2, -1, 1.5, 0x3f9e4a], [-7.5, 3, 1.6, 0x5cc04a], [6, -24, 1.7, 0x57b842], [-6, -28, 1.7, 0x3f9e4a]]) tree(b, x, z, h, c);
  house(b, -10.5, -9, Math.PI / 2, 0xffb45e, 0xc9433c, 9, 9, 7); house(b, 10.5, -11, -Math.PI / 2, 0x7cc8f2, 0x3a62a8, 9, 9, 7); house(b, -11, -20, Math.PI / 2, 0xff8f8f, 0x8c3b52, 9, 6, 7); house(b, 11, -22, -Math.PI / 2, 0xf6e08a, 0xb8642f, 9, 6, 7); for (let i = 0; i < 30; i++) { const a = i % 2 ? 1 : -1; flower(b, a * (2.6 + b.r() * 4), -9 + b.r() * 8, [0xff5d73, 0xffd84a, 0xffffff][i % 3]); }
  for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283, x = Math.sin(a), z = -Math.cos(a); if (z < 0 && Math.abs(x) < .14) continue; const h = 3 + 4 * Math.abs(Math.sin(a * 3 + 1)) + b.r() * 2.5; b.box(x * 46, 0, z * 46, 5.6, h, 5.6, 0x8fd0a0, .06); if (Math.abs(x) > .2) b.box(x * 56, 0, z * 56, 7, h + 5, 7, 0xa9d3e6, .05); }
  g.add(b.build(), clouds(16, 13, 30, 60, 10, 24), sky(0x45aef2, 0xdcf5ff));
  const wall = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const m = vox(.05, .3, .3, 0xff2a3a, WX - .025, .08 + j * .335, HZ + .3 + (i - 4) * .335, { emissive: 0xff1428, ei: .7, cast: false, recv: false }); m.material.transparent = true; m.material.depthWrite = false; g.add(m); wall.push({ m, d: Math.hypot((i - 4) * .335, .08 + j * .335 + .15 - 1.2), k: (i * 7 + j * 3) % 5 }); }
  return { wall, chips: burst(g, 14, [0xff2a3a, 0xffffff, 0xff8a94], 3, { s0: .04, s1: .09, vx: 2.4, vy: 2.6, vz: 3 }) };
}

// quarto com cama, janela, tapete e edredom em 5 faixas (cob)
export function buildQuarto(g) {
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
}

// cafe de rua com balcao, caneca com vapor e poste de madeira em z = poste
export function buildCafe(g, { poste = 5.06 } = {}) {
  buildRua(g, { seed: 32, extra: (b) => {
    b.box(2.1, 0, 0, 1.7, 1.05, 2.6, 0xb5653a, .03); b.box(2.05, 1.05, 0, 1.9, .14, 2.8, 0xf6e7cf, 0); for (const [x, z] of [[1.25, -1.35], [2.9, -1.35], [2.9, 1.35]]) b.box(x, 1.05, z, .12, 2.1, .12, 0xffffff, 0);
    for (let i = 0; i < 7; i++) b.box(2.0, 3.1, -1.5 + i * .5, 2.4, .2, .5, i % 2 ? 0xffffff : 0xe5434a, 0), b.box(.84, 2.88, -1.5 + i * .5, .12, .3, .5, i % 2 ? 0xffffff : 0xe5434a, 0);
    b.box(2.6, 1.19, -.7, .7, .9, .7, 0x9aa7b5, 0); b.box(2.6, 1.5, -.33, .4, .3, .06, 0xff6b3a, 0); }, top: 0x59b9ee, bot: 0xffe9c4, h1: 0x8fcf7a, car: 0xffa02e, carZ: 1, skipR: [2, 11] });
  const pb = new VB(33); woodPole(pb, 0, poste, 7); const pole = pb.build(); g.add(pole); const mug = new THREE.Group(); mug.add(vox(.42, .44, .42, 0xffffff, 0, 0, 0), vox(.34, .04, .34, 0x6b3a1c, 0, .43, 0), vox(.1, .26, .1, 0xffffff, 0, .09, .29), vox(.44, .1, .44, 0xe5262f, 0, .14, 0), vox(.7, .05, .7, 0xffffff, 0, -.05, 0)); mug.position.set(1.42, 1.25, .75); g.add(mug);
  const steam = []; for (let i = 0; i < 6; i++) { const m = vox(.1, .1, .1, 0xffffff, 0, 0, 0, { emissive: 0x888888, cast: false }); g.add(m); steam.push(m); }
  return { mug, steam, pole, stars: mkStars(g, 8, .1), chips: burst(g, 30, [0x9b6a3c, 0xc48a52, 0xffd21f, 0xffffff], 4, { s0: .06, s1: .15, vx: 6, vy: 4.6, vz: 5 }) };
}
export const caixasPoste = (z) => [boxAt(0, .18, z, .36, 6.9, .36), boxAt(0, 2.75, z, .4, .1, .4), boxAt(0, 2.95, z, .4, .1, .4), boxAt(0, 0, z, .62, .18, .62)];

// escadaria: patamar em YT e ST.n degraus macicos descendo para -z ate a calcada
export const ST = { n: 3, h: .38, d: .8 }, YT = (ST.n + 1) * ST.h;
export function buildEscadaria(g) {
  const b = new VB(71); for (let x = -8; x <= 9; x++) for (let z = -13; z <= 9; z++) b.box(x, -1, z, .97, 1, .97, Math.abs(x) < 2.6 ? ((x + z) % 2 ? 0xe9dfcf : 0xded2bf) : (x + z) % 2 ? 0xf0c98e : 0xe8bd7e, .04);
  for (let i = 0; i < 5; i++) { house(b, -7.5, -11 + i * 5.6, Math.PI / 2, PAL[(i * 3 + 1) % 6][0], PAL[(i * 3 + 1) % 6][1], 8, 9 - (i % 3) * 1.5 | 0, 6); if (i < 4) tree(b, -3.9, -8.6 + i * 5.6, 1.4, 0xf29b38); }
  const col = (z, d, n) => { for (let y = 0; y < n; y++) for (let x = -1; x <= 1; x++) { const tp = y === n - 1; b.box(x, y * ST.h, z, .985, tp ? ST.h - .07 : ST.h - .012, d - .012, n % 2 ? 0x8a6bb0 : 0x7657a0, .03); if (tp) { b.box(x, n * ST.h - .07, z, .99, .07, d, 0xe9b872, .03); if (z < ST.d * 1.2) b.box(x, n * ST.h - .068, z - d / 2 + .06, .992, .07, .12, 0xfff4dc, 0); } } };
  for (let i = 1; i <= ST.n; i++) col(-(i - .5) * ST.d, ST.d, 4 - i); for (let k = 0; k < 8; k++) col((k + .5) * ST.d, ST.d, 4);
  g.add(b.build(), hills(4, 0xe8a765, 0xd48fa8), clouds(29, 12, 24, 40, 9, 20), sky(0xff9e6b, 0xffe8b8));
  const po = [0, 1, 2, 3].map((i) => burst(g, i === 3 ? 26 : 9, [0xf6ead2, 0xffffff, 0xe0c9a6], 78 + i, { s0: .06, s1: i === 3 ? .2 : .13, vx: 4.5, vy: i === 3 ? 2.2 : 1.5, vz: 4 })); const stars = mkStars(g, 8, .1); return { po, stars };
}
export const caixasEscada = [boxAt(0, 0, 3.2, 2.98, YT, 6.4), ...[1, 2, 3].map((i) => boxAt(0, 0, -(i - .5) * ST.d, 2.98, (4 - i) * ST.h, ST.d))];

// ---------- DESERTO ----------
export const AREIA = [0xe9a660, 0xe39c55];
export function duna(b, x, z, rx, rz, h, c = 0xe8a75f) { // monte em degraus de cubos: so a casca
  const f = (y) => Math.sqrt(Math.max(0, 1 - y / h)), dentro = (i, k, y) => { const q = f(y); return q > 0 && (i / (rx * q)) ** 2 + (k / (rz * q)) ** 2 <= 1; };
  for (let y = 0; y < h; y += .5) for (let i = -Math.ceil(rx); i <= rx; i++) for (let k = -Math.ceil(rz); k <= rz; k++) if (dentro(i, k, y) && !(dentro(i, k, y + .5) && dentro(i + 1, k, y) && dentro(i - 1, k, y) && dentro(i, k + 1, y) && dentro(i, k - 1, y))) b.box(x + i, y, z + k, 1, .5, 1, dentro(i, k, y + .5) ? 0xd9924a : c, .05);
}
// o: seed, x (meia largura), z0, z1 (chao de cubos), dunas [[x,z,rx,rz,h]], livre [x0,x1,z0,z1] (sem pedra/mato), top/bot (ceu), ninho [x,z], extra(b)
export function buildDeserto(g, o = {}) {
  const b = new VB(o.seed ?? 7), X = o.x ?? 11, z0 = o.z0 ?? -24, z1 = o.z1 ?? 11, lv = o.livre ?? [-3.4, 3.4, -20, 9], [c1, c2] = o.areia ?? AREIA;
  const nx = o.ninho; for (let z = z0; z < z1; z++) for (let x = -X; x <= X; x++) { if (nx && Math.abs(x - nx[0]) < .6 && Math.abs(z - nx[1]) < .6) continue; const on = (z + Math.round(Math.sin(x * .55) * 1.3)) % 4 === 0, fora = x < lv[0] || x > lv[1]; b.box(x, -1, z, .995, 1 + (fora && b.r() < .16 ? .09 : 0), .995, on ? 0xd68f4b : (x + z) % 2 ? c1 : c2, .035); }
  for (let i = -5; i < 5; i++) for (let k = -7; k < 5; k++) { const x = i * 9 + 4.5, z = k * 9 + 4.5; if (Math.abs(x) < X + 4 && z > z0 - 4 && z < z1 + 4) continue; b.box(x, -1.05, z, 9, 1, 9, (i + k) % 2 ? c1 : c2, .03); }
  for (const s of [-1, 1]) b.box(s * (X + 4), -1.02, (z0 + z1) / 2, 7.2, 1, z1 - z0 + 8, c2, .02); b.box(0, -1.02, z0 - 4, X * 2 + 8, 1, 7.4, c1, .02);
  for (const [x, z, rx, rz, h] of o.dunas ?? [[-9, -9, 5, 4, 2.6], [9.5, -13, 5, 4.4, 3.2], [-8, -21, 6, 4, 3.8], [6, -25, 7, 4, 3.4], [10, 0, 4, 4, 1.8], [-10, 3, 4, 4, 2]]) duna(b, x, z, rx, rz, h);
  for (let i = 0; i < 34; i++) { const x = (b.r() - .5) * 2 * X, z = lerp(z0, z1, b.r()); if (x > lv[0] && x < lv[1] && z > lv[2] && z < lv[3]) continue; if (i % 3) { const s = .22 + b.r() * .35; b.box(x, 0, z, s * 1.3, s, s, 0xb8876a, .1); if (s > .4) b.box(x + s * .7, 0, z + .1, s * .6, s * .5, s * .6, 0xa57659, .1); } else for (let q = 0; q < 5; q++) { const h = .25 + b.r() * .4; b.box(x + (b.r() - .5) * .5, 0, z + (b.r() - .5) * .5, .06, h, .06, 0x9a7b3d, .1); b.box(x + (b.r() - .5) * .6, h * .7, z + (b.r() - .5) * .6, .16, .06, .06, 0xb8a04c, .1); } }
  if (nx) for (const [r, h, n, s] of [[1.55, .14, 18, .56], [1.2, .3, 14, .5], [.88, .44, 12, .4]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283; b.box(nx[0] + Math.cos(a) * r, -.02, nx[1] + Math.sin(a) * r, s, h + b.r() * .06, s, r < 1 ? 0xb9713a : 0xcb8344, .06); }
  if (nx) { b.box(nx[0], -1.6, nx[1], 1.4, .2, 1.4, 0x2a1610, 0); for (const [dx, dz] of [[.72, 0], [-.72, 0], [0, .72], [0, -.72]]) b.box(nx[0] + dx, -1.6, nx[1] + dz, dz ? 1.5 : .1, 1.62, dz ? .1 : 1.5, 0x4a2817, .05); }
  if (o.extra) o.extra(b); g.add(b.build(), hills(o.seed ?? 7, o.h1 ?? 0xe3a061, o.h2 ?? 0xd9a68a, 36), sky(o.top ?? 0x35a4f4, o.bot ?? 0xffe6b8)); if (o.nuvens) g.add(clouds(o.nuvens, 9, 30, 48, 14, 24)); return { b };
}
// faixa amarela reta com bordas e setas (a mesma linguagem visual da trilha do gancho). passo(k) mostra os blocos ate k (0 a 1)
export function linhaReta(g, x, zA, zB) {
  const n = Math.round(Math.abs(zB - zA) / .5), d = Math.sign(zB - zA), L = []; for (let i = 0; i < n; i++) { const q = new THREE.Group(), E = { emissive: 0xffc400, ei: .3 }; q.add(vox(.92, .05, .49, i % 2 ? 0xffe01f : 0xffd400, 0, 0, 0, E), vox(.09, .07, .49, 0xffffff, .5, 0, 0), vox(.09, .07, .49, 0xffffff, -.5, 0, 0)); if (i % 3 === 1) for (let r = 0; r < 4; r++) q.add(vox(.62 - r * .17, .03, .1, 0xf0501e, 0, .05, d * (-.15 + r * .1))); q.position.set(x, .005, zA + d * (i + .5) * .5); g.add(q); L.push(q); }
  return (k, t = 0) => L.forEach((q, i) => { const u = k * (n + 5) - i; q.visible = u > 0; q.scale.y = 1; q.position.y = .005 + (u < 5 ? .22 * Math.sin(clamp(u / 5) * Math.PI) : 0); });
}
// placa com linhas de texto voxel. linhas: [[texto, px, cor, y]]; devolve grupo com origem no chao
export function makePlaca(w, h, y, linhas, o = {}) {
  const q = new THREE.Group(), c = o.cor ?? 0xb5743c; for (const s of [-1, 1]) q.add(vox(.26, y + h * .8, .22, 0x7d4f28, s * w * .34, 0, -.28)); q.add(vox(w + .24, h + .24, .2, o.borda ?? 0x6b4020, 0, y - .12, -.1), vox(w, h, .2, c, 0, y, .02));
  for (const x of [-1, 1]) for (const k of [0, 1]) q.add(vox(.12, .12, .08, 0xffd84a, x * (w / 2 - .16), y + .12 + k * (h - .36), .14)); const T = linhas.map(([s, px, cor, ty]) => { const m = voxText(s, px, cor, 1.5, { ei: o.ei ?? .3 }); m.position.set(0, y + ty, .2); q.add(m); return m; }); q.userData = { w: w + .24, h: h + .24, y: y - .12 }; return { q, T };
}
// contador mecanico: rotulo + n algarismos trocados por set(valor)
export function makeContador(rotulo = 'PASSOS', n = 3) {
  const q = new THREE.Group(), w = n * .74 + .3; q.add(vox(w + .2, 1.72, .26, 0xffffff, 0, -.86, -.16), vox(w, 1.52, .26, 0x23324a, 0, -.76, -.1)); const r = voxText(rotulo, .046, 0xffd21f, 1.5); r.position.set(0, .5, .06); q.add(r);
  const D = [...Array(n)].map((_, i) => { const x = (i - (n - 1) / 2) * .74; q.add(vox(.64, .92, .08, 0xf6f1e4, x, -.66, .05)); const g = new THREE.Group(); g.position.set(x, -.2, .13); q.add(g); return { g, L: [...Array(10)].map((_, k) => { const m = voxText(String(k), .1, 0x1c1f2b, 1.2, { ei: 0 }); g.add(m); return m; }) }; });
  q.userData = { w: w + .2, h: 1.72 }; let atual = 0; return { q, valor: () => atual, set: (v, pulo = 0) => { atual = v; const s = String(Math.max(0, Math.round(v))).padStart(n, '0'); D.forEach((d, i) => { d.L.forEach((m, k) => { m.visible = +s[i] === k; }); d.g.position.y = -.2 + (i === n - 1 ? pulo * .1 : 0); }); } };
}
export function makeSol(R = 3, s = .9) { // bola de cubos + raios que giram; sem sombra
  const q = new THREE.Group(), E = { emissive: 0xffb300, ei: .95, cast: false, recv: false }, n = Math.ceil(R / s); for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = 0; z <= n; z++) { const d = Math.hypot(x, y, z) * s; if (d <= R && d > R - s * 1.2) q.add(vox(s, s, s, (x + y + z) % 2 ? 0xffe15a : 0xffd21f, x * s, y * s - s / 2, z * s, E)); }
  const raios = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, m = vox(.5 * s, (i % 2 ? .9 : 1.5) * s, .5 * s, 0xffc21f, 0, 0, 0, E); m.position.set(Math.cos(a) * (R + 1.35 * s), Math.sin(a) * (R + 1.35 * s), 0); m.rotation.z = a - Math.PI / 2; raios.add(m); } q.add(raios); return { q, raios };
}
export function makeBussola(R = 2.2) { // aro de cubos com N L S O e agulha vermelha/branca, de frente para +z
  const q = new THREE.Group(), E = { emissive: 0xffb300, ei: .25, cast: false }; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, m = vox(.5, .42, .4, i % 2 ? 0xffd21f : 0xf0a800, 0, 0, 0, E); m.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); m.rotation.z = a; q.add(m); }
  for (let i = 0; i < 12; i++) if (i % 3) { const a = i / 12 * 6.283, m = vox(.1, .26, .12, 0xffffff, 0, 0, 0, { emissive: 0xffffff, ei: .4, cast: false }); m.position.set(Math.cos(a) * R * .8, Math.sin(a) * R * .8, .05); m.rotation.z = a - Math.PI / 2; q.add(m); }
  for (const [c, a] of [['N', 90], ['L', 0], ['S', -90], ['O', 180]]) { const m = voxText(c, .1, c === 'N' ? 0xff3b30 : 0xffffff, 1.6, { ei: .6 }); m.position.set(Math.cos(a * Math.PI / 180) * R * .74, Math.sin(a * Math.PI / 180) * R * .74, .1); q.add(m); }
  const ag = new THREE.Group(); for (let i = 0; i < 5; i++) { const w = .42 - i * .075; ag.add(vox(w, .24, .16, 0xe5262f, 0, .1 + i * .24, .3, { emissive: 0xe5262f, ei: .5, cast: false }), vox(w, .24, .16, 0xf4f7fb, 0, -.34 - i * .24, .3, { emissive: 0xffffff, ei: .3, cast: false })); } ag.add(vox(.3, .3, .24, 0x23324a, 0, -.15, .32)); q.add(ag); q.userData = { w: 2 * R + .5, h: 2 * R + .5 }; return { q, ag };
}

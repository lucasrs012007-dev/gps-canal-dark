// Praca nevada do Dia do Inventor, neve caindo, placa TRAVOU, caixa do VALDIR e alavanca de laboratorio.
// Deterministico: tudo e funcao de t (rng com semente). Estatico em poucos InstancedMesh separados por setor (a camera descarta o que nao ve).
import * as THREE from 'three';
import { GEO, vox, voxText, sky, rng, clamp, lerp, sm } from '../../engine/voxel/vox.js';

const TAU = Math.PI * 2, PT = [0xe5383b, 0xffc83d, 0x2f8fe0, 0x37b36b, 0xff8a3c, 0xb06be0];
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _s = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3();
const ruido = (x, z) => { const h = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), k = Math.floor(z), u = sm(0, 1, x - i), v = sm(0, 1, z - k); return lerp(lerp(h(i, k), h(i + 1, k), u), lerp(h(i, k + 1), h(i + 1, k + 1), u), v); };

// ---------- construtor em lote com giro livre em Y e escala, cubos solidos e cubos de luz ----------
class Lote {
  constructor(seed, focos = []) { this.r = rng(seed); this.S = []; this.G = []; this.focos = focos; this.at(0, 0, 0); }
  at(x, y, z, rot = 0, e = 1) { this.o = [x, y, z]; this.k = Math.cos(rot); this.s = Math.sin(rot); this.rot = rot; this.e = e; return this; }
  _p(x, y, z, w, h, d, gi) { const e = this.e; x *= e; z *= e; return [this.o[0] + x * this.k + z * this.s, this.o[1] + (y + h / 2) * e, this.o[2] - x * this.s + z * this.k, w * e, h * e, d * e, this.rot + gi]; }
  box(x, y, z, w, h, d, c, j = .05, gi = 0) { const b = this._p(x, y, z, w, h, d, gi), col = new THREE.Color(c).multiplyScalar(1 + (this.r() - .5) * 2 * j); b.push(col); this.S.push(b); return this; }
  luz(x, y, z, w, h, d, c, k = 1, gi = 0) { const b = this._p(x, y, z, w, h, d, gi); b.push(new THREE.Color(c).multiplyScalar(k)); this.G.push(b); return this; }
  // luz quente dos lampioes assada na cor de cada cubo
  aquece(b) { for (const f of this.focos) { const d = Math.hypot(b[0] - f[0], b[1] - f[1], b[2] - f[2]); if (d < f[3]) { const k = (1 - d / f[3]) ** 2 * f[4]; b[7].r *= 1 + 7 * k; b[7].g *= 1 + 3.4 * k; b[7].b *= 1 + .9 * k; } } }
  build(g, { cast = true, frio = false } = {}) {
    if (frio) for (const b of this.S) { b[7].r *= .7; b[7].g *= .84; b[7].b *= 1.12; } // noite: tudo puxa para o azul antes da luz dos lampioes
    const setor = (b) => { const R = Math.hypot(b[0], b[2]); if (R < 9.5 && b[1] < .3) return 'chao'; if (R > 30) return 'longe' + (b[2] < 0 ? 0 : 1); return Math.abs(b[0]) > Math.abs(b[2]) ? (b[0] > 0 ? 'dir' : 'esq') : b[2] < 0 ? 'fundo' : 'tras'; };
    for (const [L, luz] of [[this.S, false], [this.G, true]]) {
      const Q = {}; for (const b of L) (Q[setor(b)] ??= []).push(b);
      for (const [n, q] of Object.entries(Q)) {
        const m = new THREE.InstancedMesh(GEO, luz ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshLambertMaterial({ color: 0xffffff }), q.length);
        q.forEach((b, i) => { if (!luz) this.aquece(b); _r.makeRotationY(b[6]); _s.makeScale(b[3], b[4], b[5]); _m.multiplyMatrices(_r, _s).setPosition(b[0], b[1], b[2]); m.setMatrixAt(i, _m); m.setColorAt(i, b[7]); });
        m.computeBoundingSphere(); m.castShadow = cast && !luz && !n.startsWith('longe') && n !== 'chao'; m.receiveShadow = !luz && !n.startsWith('longe'); g.add(m);
      }
    }
  }
}

// ---------- pecas ----------
const NV = 0xf4f8ff, NV2 = 0xdfeafa, MAD = 0x5a3a26;
function janela(b, x, y, z, w, h, C, acesa, folha) {
  b.box(x, y - .06, z, w + .16, h + .12, .1, MAD, .04); if (acesa) b.luz(x, y, z + .03, w, h, .1, 0xff9c3a, C.noite ? 1.75 : 1.1); else b.box(x, y, z + .03, w, h, .1, C.noite ? 0x2b3260 : 0x6f97c4, .06);
  b.box(x, y, z + .06, .06, h, .1, MAD, 0); b.box(x, y + h * .5, z + .06, w, .06, .1, MAD, 0);
  if (folha) for (const s of [-1, 1]) b.box(x + s * (w / 2 + .2), y - .02, z + .02, .22, h + .06, .1, folha, .05);
  b.box(x, y - .16, z + .1, w + .3, .1, .26, MAD, .04); b.box(x, y - .06, z + .12, w + .26, .1, .24, NV, .02);
}
function gelo(b, x, y, z, w, n) { for (let i = 0; i < n; i++) if (b.r() < .7) { const h = .1 + b.r() * .28; b.box(x + ((i + .5) / n - .5) * w, y - h, z, .05, h, .05, 0xd6ecff, .03); } }
// casa enxaimel (medidas antes da escala ES). n andares; tipo 0 = empena para a frente, 1 = agua do telhado para a frente. Frente = +z local
const ES = 1.36;
function casa(b, C, x, z, rot, { w = 4, d = 4, n = 2, cor = 0xe9d5b0, telha = 0x7a4152, folha = 0x3d7a68, tipo = 0, acesas = .6 }) {
  b.at(x, 0, z, rot, ES); const s = .5, H = .5 + n * 1.5, nx = Math.round(w / s), nz = Math.round(d / s), fz = d / 2, clr = (y) => new THREE.Color(cor).multiplyScalar(lerp(.8, 1.02, clamp(y / 3)));
  for (let j = 0; j < Math.round(H / s); j++) { const c = j ? clr(j * s) : 0x7d8799; for (let i = 0; i < nx; i++) b.box((i - nx / 2 + .5) * s, j * s, fz - s / 2, s, s, s, c, .05); for (let k = 0; k < nz - 1; k += 2) for (const q of [-1, 1]) b.box(q * (w - s) / 2, j * s, -fz + (k + 1) * s, s, s, s * 2, c, .06); }
  for (let a = 0; a <= n; a++) { b.box(0, .44 + a * 1.5, fz + .02, w + .1, .15, .12, MAD, .05); for (const q of [-1, 1]) b.box(q * (w / 2 + .02), .44 + a * 1.5, 0, .1, .15, d, MAD, .05); }
  for (const q of [-1, 1]) b.box(q * (w / 2 - .08), .5, fz + .01, .18, H - .5, .13, MAD, .05); const nj = w > 4.4 ? 3 : 2;
  for (let a = 0; a < n; a++) { for (let i = 0; i < nj; i++) { const wx = (i - (nj - 1) / 2) * (w / nj); if (a === 0 && i === (nj === 2 ? (b.r() < .5 ? 1 : 0) : 1)) { b.box(wx, 0, fz + .03, .96, 1.62, .1, 0x3f2a1e, 0); b.box(wx, .05, fz + .07, .78, 1.45, .1, folha, .04); b.box(wx + .24, .7, fz + .14, .1, .1, .08, 0xffd25a, 0); b.box(wx, 1.66, fz + .3, 1.3, .12, .6, MAD, 0); b.box(wx, 1.78, fz + .3, 1.36, .16, .66, NV, .02); b.box(wx, 0, fz + .4, 1.2, .14, .7, 0x9aa6ba, .04); if (C.noite) b.luz(wx + .62, 1.2, fz + .16, .16, .24, .16, 0xff9a38, 2.6); else b.box(wx + .62, 1.2, fz + .16, .16, .24, .16, 0xffd98a, 0); } else janela(b, wx, .95 + a * 1.5, fz, .74, .78, C, b.r() < acesas, folha); }
    for (const q of [-1, 1]) for (let i = 0; i < 2; i++) { const zz = (i - .5) * d * .45; if (b.r() < acesas) b.luz(q * w / 2, 1 + a * 1.5, zz, .12, .7, .62, 0xff9c3a, C.noite ? 1.6 : 1.05); else b.box(q * w / 2, 1 + a * 1.5, zz, .12, .7, .62, C.noite ? 0x2b3260 : 0x6f97c4, .05); } }
  const L = tipo ? d : w, P = tipo ? w : d, ps = Math.ceil((L / 2 + .3) / .42), cam = (u, y, v, lu, h, lv, c, j) => tipo ? b.box(v, y, u, lv, h, lu, c, j) : b.box(u, y, v, lu, h, lv, c, j);
  for (let i = 0; i < ps; i++) { const hw = L / 2 + .35 - i * .42, y = H + i * .4; if (hw < .12) break; if (hw > .5) cam(0, y, 0, hw * 2 - .5, .4, P - .1, tipo ? 0x4b3440 : clr(3), .04);
    for (const q of [-1, 1]) { cam(q * (hw - .24), y, 0, .56, .3, P + .5, telha, .05); const m = Math.round((P + .6) / .7); for (let k = 0; k < m; k++) { const e = b.r() * .1; cam(q * (hw - .22 + e * .3), y + .26, ((k + .5) / m - .5) * (P + .62), .62, .17 + e, (P + .62) / m, b.r() < .5 ? NV : 0xe8f0fd, .015); } } }
  cam(0, H + ps * .4 - .16, 0, .5, .24, P + .5, NV, .01); if (tipo) gelo(b, 0, H + .02, fz + .3, w, 13); else { for (const q of [-1, 1]) for (let i = 0; i < 3; i++) gelo(b, q * (w / 2 - .1 - i * .42), H + .02 + i * .4, fz + .22, .4, 3); janela(b, 0, H + .3, fz - .02, .6, .62, C, b.r() < .75, 0); }
  const cx = w * .27, cz = -d * .18, cy = H + (tipo ? .7 : .9); b.box(cx, cy, cz, .56, 1.5, .56, 0x8a5a50, .06); b.box(cx, cy + 1.5, cz, .7, .12, .7, 0x6a4640, 0); b.box(cx, cy + 1.62, cz, .66, .16, .66, NV, 0); b.box(cx, cy + 1.6, cz, .3, .2, .3, 0x33262a, 0);
  C.fumos.push([x + (cx * b.k + cz * b.s) * ES, (cy + 1.8) * ES, z + (cz * b.k - cx * b.s) * ES]); b.at(0, 0, 0);
}
function pinheiro(b, x, z, h = 3.4) {
  b.at(x, 0, z, b.r() * TAU, 1.2); b.box(0, 0, 0, .34, .8, .34, 0x5b3d2a, .06); const n = Math.round(h / .5);
  for (let i = 0; i < n; i++) { const w = lerp(1.9, .3, i / (n - 1)), y = .6 + i * .5; b.box(0, y, 0, w, .34, w, i % 2 ? 0x2f6b56 : 0x285c4d, .06, i * .5); b.box(0, y + .32, 0, w * .86, .13, w * .86, NV, .02, i * .5 + .12); }
  b.box(0, .6 + n * .5, 0, .16, .3, .16, NV, 0); b.at(0, 0, 0);
}
const EL = 1.3;
function lampiao(b, C, x, z, h = 3) {
  b.at(x, 0, z, 0, EL); const F = 0x2b3142; b.box(0, 0, 0, .52, .22, .52, F, 0); b.box(0, .22, 0, .3, .3, .3, 0x3a4258, 0); b.box(0, .5, 0, .13, h - .95, .13, F, 0); b.box(0, h * .55, 0, .22, .1, .22, 0xc79a3c, 0); b.box(0, h - .5, 0, .8, .08, .1, F, 0); b.box(0, h - .42, 0, .42, .08, .42, F, 0);
  if (C.noite) b.luz(0, h - .34, 0, .32, .42, .32, 0xff9a38, 2.6); else b.box(0, h - .34, 0, .32, .42, .32, 0xffe2a0, 0); for (const [i, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(i * .17, h - .34, k * .17, .06, .42, .06, F, 0);
  b.box(0, h + .08, 0, .52, .1, .52, F, 0); b.box(0, h + .18, 0, .46, .13, .46, NV, 0); b.box(0, h + .3, 0, .2, .1, .2, NV, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = .3 + b.r() * .12; b.box(Math.cos(a) * q, -.02, Math.sin(a) * q, .3, .1 + b.r() * .13, .3, NV, .02); } b.at(0, 0, 0);
}
function varal(b, C, A, B, bar, n, luzes = true) { // corda com bandeirinhas (e lampadas quentes a noite)
  const rot = Math.atan2(-(B[2] - A[2]), B[0] - A[0]), L = Math.hypot(B[0] - A[0], B[2] - A[2]) / n, p = (u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u) - bar * 4 * u * (1 - u), lerp(A[2], B[2], u)];
  for (let i = 0; i < n; i++) { const [x, y, z] = p((i + .5) / n), c = PT[i % 5]; b.box(x, y, z, L * 1.04, .035, .035, 0x4a4356, 0, rot); b.box(x, y - .19, z, .3, .19, .035, c, .04, rot); b.box(x, y - .32, z, .17, .135, .034, c, .04, rot); if (C.noite && luzes && i % 2) { const q = p(i / n); b.luz(q[0], q[1] - .1, q[2], .1, .12, .1, 0xffa850, 2.4, rot); } }
}
function engr(b, x, y, z, R, c, prof = .12, giro = 0) { const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU + giro; b.box(x + Math.cos(a) * R * .72, y + Math.sin(a) * R * .72 - R * .19, z, R * .44, R * .38, prof, c, .03); b.box(x + Math.cos(a) * R, y + Math.sin(a) * R - R * .11, z, R * .22, R * .22, prof * .9, c, .03); } b.box(x, y - R * .16, z, R * .32, R * .32, prof * 1.3, c, 0); }
function barraca(b, C, x, z, rot, cor, tipo) {
  b.at(x, 0, z, rot, 1.3); b.box(0, 0, 0, 2.6, .95, 1, 0x7b5233, .04); for (let i = 0; i < 6; i++) b.box(-1.08 + i * .432, .06, .5, .4, .82, .06, i % 2 ? 0x8d6240 : 0x996b46, .04); b.box(0, .95, .02, 2.8, .1, 1.2, 0xa9794f, .03); b.box(0, 1.05, .56, 2.76, .07, .14, NV, 0);
  for (const i of [-1, 1]) for (const k of [-.45, .5]) b.box(i * 1.28, 0, k, .12, 2.5, .12, 0x6a452b, 0); b.box(0, 1.05, -.48, 2.6, 1.4, .08, 0x5b3f33, .05);
  for (let i = 0; i < 7; i++) { const c = i % 2 ? 0xfff4e2 : cor, X = -1.26 + i * .42; b.box(X, 2.5, .08, .42, .12, 1.5, c, 0); b.box(X, 2.3, .84, .42, .3, .07, c, 0); b.box(X, 2.62, 0, .42, .15 + b.r() * .09, 1.36, NV, .02); }
  if (C.noite) for (const i of [-.9, .9]) b.luz(i, 2.12, .5, .16, .2, .16, 0xff9a38, 2.6);
  if (tipo === 0) { engr(b, -.7, 1.52, .1, .4, 0xd9a03c); engr(b, .12, 1.4, .18, .27, 0xb9c4d4, .12, .3); engr(b, .8, 1.5, .1, .36, 0xb8653a); }
  if (tipo === 1) { for (let i = 0; i < 6; i++) b.box(0, 1.2 + i * .19, 0, .44 - Math.max(0, i - 3) * .12, .19, .44 - Math.max(0, i - 3) * .12, i % 3 === 1 ? 0xe5383b : 0xf2f4f8, 0); for (const q of [-1, 1]) b.box(q * .3, 1.1, 0, .18, .36, .1, 0xe5383b, 0); b.box(-.85, 1.05, .1, .34, .34, .34, 0x37a7b3, 0); b.box(-.85, 1.39, .1, .24, .22, .24, 0x8fd8df, 0); b.box(-.85, 1.61, .1, .05, .16, .05, 0xffd25a, 0); b.box(.85, 1.05, .1, .5, .16, .4, 0xc79a3c, 0); b.box(.85, 1.21, .1, .1, .5, .1, 0xc79a3c, 0); }
  if (tipo === 2) { b.box(-.7, 1.05, .1, .5, .5, .4, 0x37a7b3, 0); b.box(-.7, 1.55, .1, .36, .3, .3, 0x8fd8df, 0); for (const q of [-.1, .1]) b.luz(-.7 + q, 1.66, .26, .08, .08, .04, 0xffd25a, 1.5); b.box(.2, 1.05, .1, .1, .5, .1, 0x8a5a34, 0); b.box(.2, 1.5, .14, .3, .28, .7, 0xc79a3c, 0); b.luz(.95, 1.12, .1, .3, .4, .3, 0x5fe3ff, C.noite ? 2 : 1); b.box(.95, 1.05, .1, .4, .1, .4, 0x3a4258, 0); b.box(.95, 1.52, .1, .4, .1, .4, 0x3a4258, 0); }
  b.at(0, 0, 0);
}

// ---------- prefeitura com torre do relogio (frente em z = -10,4; torre x +-1,35; relogio em y 10,1) ----------
const TO = 2, REL = { x: 0, y: 8.1 + TO, z: -9.62, r: 1 }; // TO = quanto a torre sobe acima do desenho base
function prefeitura(b, C) {
  const P = 0xcdbb9f, P2 = 0xb7a58c, PD = 0x8b8291, TL = 0x4a5a86, zf = -10.4, s = .5;
  for (let i = 0; i < 4; i++) { b.box(0, 0, zf + 1.5 - i * .34, 5.4 - i * .3, .16 * (i + 1), .36, 0xaab4c6, .04); b.box(0, .16 * (i + 1), zf + 1.56 - i * .34, 5.2 - i * .3, .05, .2, NV, .02); }
  for (let j = 0; j < 13; j++) { const y = j * s, c = j < 2 ? PD : P; for (let i = 0; i < 20; i++) { const x = (i - 9.5) * s; if (Math.abs(x) < 1.1) continue; b.box(x, y, zf - .25, s, s, s, c, .05); } for (let k = 1; k < 6; k += 2) for (const q of [-1, 1]) b.box(q * 4.75, y, zf - .25 - (k + .5) * s, s, s, 1, c, .05); }
  for (const x of [-4.8, -3.1, -1.62, 1.62, 3.1, 4.8]) { b.box(x, 0, zf + .06, .3, 6.4, .2, P2, .03); b.box(x, 6.1, zf + .1, .44, .24, .3, 0xe6d8bd, 0); b.box(x, 0, zf + .1, .46, .5, .3, PD, 0); }
  b.box(0, 3.2, zf + .08, 9.9, .2, .22, 0xe6d8bd, .02); b.box(0, 3.4, zf + .12, 9.9, .09, .26, NV, .01); b.box(0, 6.42, zf + .1, 10.3, .26, .5, 0xe6d8bd, .02);
  for (const q of [-1, 1]) for (const x of [2.36, 3.95]) for (const y of [1.2, 4.1]) { b.box(q * x, y - .1, zf + .02, .98, 1.7, .12, 0xe6d8bd, .02); b.box(q * x, y + 1.58, zf + .02, .62, .2, .12, 0xe6d8bd, 0); const ac = b.r() < .85; for (const [dy, w, h] of [[0, .76, 1.4], [1.4, .48, .16]]) if (ac) b.luz(q * x, y + dy, zf + .06, w, h, .1, 0xff9c3a, C.noite ? 1.6 : 1.08); else b.box(q * x, y + dy, zf + .06, w, h, .1, C.noite ? 0x2b3260 : 0x6f97c4, 0); b.box(q * x, y, zf + .1, .07, 1.5, .09, MAD, 0); b.box(q * x, y + .7, zf + .1, .76, .07, .09, MAD, 0); b.box(q * x, y - .2, zf + .14, 1.1, .12, .3, 0xe6d8bd, 0); b.box(q * x, y - .08, zf + .16, 1.06, .1, .28, NV, 0); }
  // telhado de quatro aguas com neve em degraus
  for (let i = 0; i < 6; i++) { const w = 10.8 - i * 1.0, d = 4.2 - i * .62, y = 6.68 + i * .42; b.box(0, y, zf - 1.5, w, .42, d, TL, .04); const m = Math.round(w / .72); for (let k = 0; k < m; k++) { const e = b.r() * .12; b.box(((k + .5) / m - .5) * w, y + .3, zf - 1.5 + d / 2 - .2 + e * .5, w / m, .2 + e, .5, NV, .02); } for (const q of [-1, 1]) b.box(q * (w / 2 - .22), y + .3, zf - 1.5, .5, .24, d, NV2, .02); }
  gelo(b, -3.2, 6.45, zf + .32, 3.4, 14); gelo(b, 3.2, 6.45, zf + .32, 3.4, 14);
  // torre
  for (let j = 0; j < 24; j++) { const y = j * s, c = j < 2 ? PD : j % 7 === 6 ? P2 : 0xd8c7aa; for (let i = 0; i < 5; i++) b.box((i - 2) * .54, y, zf + .35, .54, s, .5, c, .05); for (const q of [-1, 1]) { b.box(q * 1.2, y, zf - .7, .3, s, 1.7, c, .05); b.box(q * 1.32, y, zf + .56, .26 + (j % 2) * .1, s, .3, j % 2 ? 0xa3978d : 0x958a86, .04); } }
  b.box(0, 0, zf + .6, 1.8, 3.0, .12, 0x9a8f8b, 0); b.box(0, 0, zf + .64, 1.5, 2.75, .12, 0x5a3324, .03); for (const q of [-1, 1]) { b.box(q * .36, .3, zf + .72, .58, 1.05, .06, 0x6f4430, 0); b.box(q * .36, 1.55, zf + .72, .58, 1, .06, 0x6f4430, 0); b.box(q * .08, 1.35, zf + .74, .08, .22, .08, 0xffd25a, 0); }
  for (const y of [4.6]) { b.box(0, y - .1, zf + .6, .9, 1.7, .1, 0xe6d8bd, 0); b.luz(0, y, zf + .64, .64, 1.5, .1, 0xff9c3a, C.noite ? 1.6 : 1.08); b.box(0, y, zf + .69, .06, 1.5, .08, MAD, 0); b.box(0, y + .75, zf + .69, .64, .06, .08, MAD, 0); }
  b.box(0, 6.72 + TO, zf + .42, 3.1, .22, .78, 0xe6d8bd, 0); b.box(0, 6.94 + TO, zf + .46, 3.06, .1, .8, NV, 0); b.box(0, 9.6 + TO, zf - .4, 3.3, .3, 2.6, 0xe6d8bd, 0); b.box(0, 9.9 + TO, zf - .4, 3.26, .13, 2.56, NV, 0); gelo(b, 0, 9.62 + TO, zf + .88, 3, 13);
  for (const [i, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(i * 1.1, 10 + TO, zf - .4 + k * .85, .36, 1.5, .36, 0xd8c7aa, .04); b.box(0, 10.45 + TO, zf - .4, .8, .16, .8, 0xc79a3c, 0); b.box(0, 10.6 + TO, zf - .4, .62, .6, .62, 0xd9a93f, 0); if (C.noite) b.luz(0, 10.05 + TO, zf - .4, .5, .3, .5, 0xffa63d, 2.4);
  for (let i = 0; i < 8; i++) { const w = 3.1 - i * .37; b.box(0, 11.5 + TO + i * .44, zf - .4, w, .44, w * .86, TL, .04); b.box(0, 11.86 + TO + i * .44, zf - .4, w * .97, .13, w * .83, NV, .01); } b.box(0, 15 + TO, zf - .4, .1, .9, .1, 0xc79a3c, 0); engr(b, 0, 16.1 + TO, zf - .4, .34, 0xd9a93f, .1);
  // mostrador do relogio
  const n = 6, q = REL.r / (n + .3); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const R = Math.hypot(i, j); if (R > n + .45) continue; const aro = R > n - .75; if (aro) b.box(i * q, REL.y + (j - .5) * q, REL.z + .02, q, q, .2, 0xc79a3c, .05); else if (C.noite) b.luz(i * q, REL.y + (j - .5) * q, REL.z, q, q, .1, 0xffe3a6, 1.12); else b.box(i * q, REL.y + (j - .5) * q, REL.z, q, q, .1, 0xfff8e6, .01); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, g = i % 3 ? .07 : .13; b.box(Math.sin(a) * .7, REL.y + Math.cos(a) * .7 - g / 2, REL.z + .06, g, g, .05, 0x2a2438, 0); }
}

// ---------- plateia: bonecos com casaco, gorro, cachecol, bandeirinhas ----------
const CAS = [0xd8433f, 0x2f7fd0, 0xf0a52c, 0x3c9b62, 0x8a55c4, 0x23a3a8, 0xe2688f, 0x5a6fd6, 0xb5613a, 0xe9e2d2], PELE = [0xf0b98c, 0xe0a070, 0xb87850, 0x8d5a3c, 0xf6cba6];
function plateia(g, C, focos) {
  const r = rng(77), L = [], add = (x, z, f = 1) => { const cr = r() < .24; L.push({ x: x + (r() - .5) * .16, z: z + (r() - .5) * .16, e: (cr ? .9 : 1.24 + r() * .2) * f, ph: r() * TAU, v: 5.2 + r() * 2.6, a: r(), casaco: CAS[(r() * 10) | 0], gorro: CAS[(r() * 10) | 0], cach: CAS[(r() * 10) | 0], pele: PELE[(r() * 5) | 0], tipo: (r() * 3) | 0, bd: r() < .36 ? PT[(r() * 6) | 0] : 0, gi: (r() - .5) * .3 }); };
  for (let i = 0; i < 10; i++) { const x = -4.5 + i; if (Math.abs(Math.abs(x) - 2.85) > .5) add(x, -6.8); add(x + .5, -7.6, 1.08); }
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const z = -5 + i * .98; add(s * 6.05, z); add(s * 6.95, z + .5, 1.08); }
  for (let i = 0; i < 10; i++) { add(-4.4 + i * .98, 11.3); add(-4 + i * .98, 12.2, 1.1); }
  // caixas: [x, y(base), z, w, h, d, cor, parte] parte 0 corpo, 1 cabeca, 2 braco dir, 3 braco esq
  const zonas = {}, SM = new THREE.Matrix4(), corpo = new THREE.Matrix4(), cab = new THREE.Matrix4(), bD = new THREE.Matrix4(), bE = new THREE.Matrix4(), T = new THREE.Matrix4();
  for (const p of L) {
    const E = 0x2a2230, q = [[-.12, 0, 0, .19, .34, .24, 0x38405a, 0], [.12, 0, 0, .19, .34, .24, 0x38405a, 0], [0, .3, 0, .54, .62, .36, p.casaco, 0], [0, .3, .19, .07, .56, .03, 0xfff1d6, 0], [0, .84, .02, .42, .13, .38, p.cach, 0], [.14, .55, .2, .12, .34, .05, p.cach, 0],
      [0, 0, 0, .46, .42, .42, p.pele, 1], [0, .12, .22, .09, .08, .07, p.pele, 1], [-.1, .17, .212, .06, .09, .02, E, 1], [.1, .17, .212, .06, .09, .02, E, 1], [0, .055, .212, .15, .05, .02, 0xa03540, 1], [-.09, .085, .212, .045, .045, .02, 0xa03540, 1], [.09, .085, .212, .045, .045, .02, 0xa03540, 1],
      [0, -.4, 0, .15, .42, .18, p.casaco, 2], [0, -.52, 0, .16, .13, .17, p.gorro, 2], [0, -.4, 0, .15, .42, .18, p.casaco, 3], [0, -.52, 0, .16, .13, .17, p.gorro, 3]];
    if (p.tipo === 0) q.push([0, .32, -.01, .5, .2, .46, p.gorro, 1], [0, .28, 0, .53, .09, .49, 0xfff6ea, 1], [0, .52, 0, .15, .14, .15, 0xfff6ea, 1]); else if (p.tipo === 1) q.push([0, .36, 0, .66, .05, .6, p.gorro, 1], [0, .4, 0, .42, .26, .4, p.gorro, 1], [0, .66, 0, .4, .05, .38, NV, 1]); else q.push([0, .3, -.03, .5, .17, .42, 0x4b3326, 1], [0, .06, -.2, .5, .36, .08, 0x4b3326, 1]);
    if (p.bd) q.push([0, -1.0, .02, .035, .62, .035, 0x8a6242, 2], [0, -1.0, .17, .03, .24, .3, p.bd, 2]);
    const zn = p.z < -6.2 ? 'f' : p.z > 10 ? 't' : p.x < 0 ? 'e' : 'd'; (zonas[zn] ??= []).push({ p, q });
  }
  const MS = Object.values(zonas).map((Z) => {
    const n = Z.reduce((a, z) => a + z.q.length, 0), m = new THREE.InstancedMesh(GEO, new THREE.MeshLambertMaterial({ color: 0xffffff }), n), bb = new THREE.Box3(); let i = 0;
    for (const { p, q } of Z) { bb.expandByPoint(_v.set(p.x, 1.2, p.z)); for (const c of q) { _c.set(c[6]); for (const f of focos) { const d = Math.hypot(p.x - f[0], 1.6 - f[1], p.z - f[2]); if (d < f[3]) { const k = (1 - d / f[3]) ** 2 * f[4] * .5; _c.r *= 1 + 5 * k; _c.g *= 1 + 2.4 * k; _c.b *= 1 + .7 * k; } } m.setColorAt(i++, _c); } }
    m.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); m.boundingSphere.radius += 3; m.castShadow = m.receiveShadow = true; g.add(m); return { m, Z };
  });
  return (t, animo) => { for (const { m, Z } of MS) { let i = 0; for (const { p, q } of Z) {
    const s = Math.sin(t * p.v + p.ph), pulo = Math.max(0, s) ** 1.4 * .24 * animo * (p.a > .35 ? 1 : .15), bal = Math.sin(t * 2.1 + p.ph), sob = clamp(animo) * (p.a > .6 || p.bd ? 1 : .12), agita = Math.sin(t * p.v * 1.3 + p.ph);
    corpo.makeRotationY(Math.atan2(-p.x, -p.z) + p.gi + bal * .07); T.makeRotationZ(bal * .045); corpo.multiply(T); corpo.scale(_v.setScalar(p.e)); corpo.setPosition(p.x, pulo, p.z);
    cab.makeRotationX(-.1 * sob + .05 * s); cab.setPosition(0, .94, 0); cab.premultiply(corpo);
    bD.makeRotationZ(-(.16 + sob * (2.45 + .3 * agita))); bD.setPosition(-.33, .86, 0); bD.premultiply(corpo); bE.makeRotationZ(.16 + (p.a > .78 ? sob * (2.4 - .3 * agita) : .05 * bal)); bE.setPosition(.33, .86, 0); bE.premultiply(corpo);
    for (const c of q) { SM.makeScale(c[3], c[4], c[5]); SM.setPosition(c[0], c[1] + c[4] / 2, c[2]); T.multiplyMatrices([corpo, cab, bD, bE][c[7]], SM); m.setMatrixAt(i++, T); } } m.instanceMatrix.needsUpdate = true; } };
}

// ---------- faixa DIA DO INVENTOR: pano em colunas que ondula, letras em cubos presas ao pano ----------
export const FAIXA = { x: 0, y: 6.8, z: -8.2, w: 5.9, h: 2.3 };
function faixa(g, noite) {
  const { w, h, y, z } = FAIXA, n = 40, px = .112, P = [], q = new THREE.Group(); q.position.set(0, y, z); q.name = 'faixa'; g.add(q); const cw = w / n;
  for (let i = 0; i < n; i++) { const x = (i + .5) * cw - w / 2; P.push([x, 0, 0, cw * 1.02, h, .07, i % 2 ? 0xc6212f : 0xcf2735]); for (const s of [-1, 1]) P.push([x, s * (h / 2 - .1), .045, cw * 1.02, .08, .05, 0xffcf4a]); if (i % 2 === 0) P.push([x + cw / 2, -h / 2 - .09, 0, cw * 1.5, .2, .06, 0xffcf4a]); }
  const pano = new THREE.InstancedMesh(GEO, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x7a0c14, emissiveIntensity: noite ? .3 : .12 }), P.length); P.forEach((p, i) => pano.setColorAt(i, _c.set(p[6])));
  const T = []; for (const [s, yy] of [['DIA DO', .49], ['INVENTOR', -.49]]) { const o = voxText(s, px, 0xffffff, 1).children[0]; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); T.push([_m.elements[12], _m.elements[13] + yy, .09]); } }
  const txt = new THREE.InstancedMesh(GEO, new THREE.MeshLambertMaterial({ color: 0xfff6dc, emissive: 0xffedc0, emissiveIntensity: noite ? .5 : .32 }), T.length);
  for (const m of [pano, txt]) { m.frustumCulled = false; m.castShadow = m === pano; q.add(m); }
  const M = (m, i, x, y0, z0, sx, sy, sz, t) => { const e = 1 - Math.abs(x / (w / 2 + .1)) ** 4, f = x * 1.35 - t * 2.3, dz = .11 * Math.sin(f) * e, in_ = .11 * 1.35 * Math.cos(f) * e; _r.makeRotationY(-Math.atan(in_)); _s.makeScale(sx, sy, sz); _m.multiplyMatrices(_r, _s).setPosition(x, y0 - .13 * (1 - (x / (w / 2)) ** 2), z0 + dz); m.setMatrixAt(i, _m); };
  return (t) => { P.forEach((p, i) => M(pano, i, p[0], p[1], p[2], p[3], p[4], p[5], t)); T.forEach((p, i) => M(txt, i, p[0], p[1], p[2], px, px, .07, t)); pano.instanceMatrix.needsUpdate = txt.instanceMatrix.needsUpdate = true; };
}

// ---------- praca completa ----------
export const PALCO = { x: -1.2, z: -4, y: .35, x0: -4.2, x1: 3, z0: -5.7, z1: -2.5 };
export function buildPraca(g, { noite = false, seed = 5 } = {}) {
  const lamp = [[-2.85, -6.4], [2.85, -6.4], [-5.45, -5.3], [5.45, -5.3], [-5.45, -.6], [5.45, -.6], [-5.45, 4.2], [5.45, 4.2], [-5.2, 9.7], [5.2, 9.7]], LH = 2.8 * EL;
  const focos = noite ? lamp.map(([x, z]) => [x, LH, z, 5, .3]) : [], C = { noite, fumos: [] }, b = new Lote(seed, focos), r = b.r;
  // chao: aneis de laje, engrenagem de pedra no meio, neve fina por manchas, pegadas
  b.box(0, -1.1, 0, 21, 1.02, 21, 0x67748c, 0, 0);
  const lj = .62; for (let i = -17; i <= 17; i++) for (let k = -17; k <= 17; k++) { const x = i * lj, z = k * lj, R = Math.hypot(x, z), a = Math.atan2(z, x); if (R > 10.6) continue; const dente = Math.cos(a * 10) > .1, en = R < .7 || (R > 1.7 && R < 2.75) || (R >= 2.75 && R < 3.45 && dente); b.box(x, -.5, z, lj - .035, .5 - (R > 5 ? 0 : b.r() * .012), lj - .035, en ? 0xab9a80 : R < 3.45 ? 0x7f8fa9 : [0xa3b1c7, 0x98a7bf, 0xaebacd][(b.r() * 3) | 0], .05); }
  const gd = .36, tem = {}; for (let i = -29; i <= 29; i++) for (let k = -29; k <= 29; k++) { const x = i * gd, z = k * gd, R = Math.hypot(x, z); if (R > 10.4) continue; const v = ruido(x * .62 + 9, z * .62 + 4) * .75 + ruido(x * 1.7, z * 1.7) * .25 + clamp((R - 3) / 6) * .42; if (v < .56) continue; tem[i + ',' + k] = 1; const fora = Math.abs(x) > 5.1 || z < -6 || z > 9.3; b.box(x, -.04, z, gd * 1.005, .052 + (fora ? .03 + r() * .1 : r() * .004), gd * 1.005, v > .7 ? NV : 0xe6eefb, .012); }
  for (const [x0, z0, x1, z1, cv] of [[-5, 6.5, -1.2, 1.4, .8], [5, 2.5, 1.5, 2.2, -.6], [3.6, -5, 1.6, -1.6, .5], [-4.8, -2.4, -2.2, -.8, -.4]]) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .5), a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const u = i / n, s = i % 2 ? .16 : -.16, x = lerp(x0, x1, u) + Math.cos(a) * s + cv * Math.sin(u * 3.1), z = lerp(z0, z1, u) - Math.sin(a) * s; if (!tem[Math.round(x / gd) + ',' + Math.round(z / gd)]) continue; b.box(x, 0, z, .19, .021, .26, 0xa9bcdc, .02, a); b.box(x - Math.sin(a) * .2, 0, z - Math.cos(a) * .2, .17, .021, .1, 0xb4c5e2, .02, a); } }
  for (let i = -15; i <= 15; i++) for (let k = -15; k <= 15; k++) { const x = i * 3, z = k * 3, R = Math.hypot(x, z); if (R < 11.4 || R > 44) continue; b.box(x, -1.2, z, 3.02, 1.2 + ruido(x * .3, z * .3) * .3, 3.02, r() < .5 ? NV : 0xe6eefb, .02); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, R = 10.6; b.box(Math.cos(a) * R, -.5, Math.sin(a) * R, 1.9, .5 + .05 + r() * .12, 1.8, NV, .02, -a); }
  // montes de neve na borda, um com pa fincada
  for (const [x, z, R] of [[-5.75, -5.95, .8], [5.8, -6, .75], [4.4, -6.25, .5], [-4.3, -6.25, .5], [5.8, 8.9, .8], [-5.8, 8.9, .8], [-1.7, -8.9, .6], [1.8, -8.9, .6]]) for (let i = 0; i < 16; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R, s = .3 + r() * .2; b.box(x + Math.cos(a) * q, -.02, z + Math.sin(a) * q, s, (1 - (q / R) ** 1.5) * R * .75 + .08, s, NV, .02, r()); }
  b.box(5.85, .2, -5.95, .07, 1.5, .07, 0x8a6242, 0); b.box(5.85, 1.65, -5.95, .34, .07, .07, 0x8a6242, 0);
  // cordas com postes de latao
  const poste = (x, z) => { b.box(x, 0, z, .34, .1, .34, 0x4a4356, 0); b.box(x, .1, z, .12, 1.02, .12, 0xc79a3c, .03); b.box(x, 1.12, z, .2, .18, .2, 0xe0b451, 0); }, corda = (x0, z0, x1, z1) => { const n = 7, a = Math.atan2(-(z1 - z0), x1 - x0), L = Math.hypot(x1 - x0, z1 - z0) / n; for (let i = 0; i < n; i++) { const u = (i + .5) / n; b.box(lerp(x0, x1, u), 1 - .24 * 4 * u * (1 - u), lerp(z0, z1, u), L * 1.1, .09, .09, 0xb3202f, .04, a); } };
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -5 + i * 1.7; poste(s * 5.3, z); if (i < 8) corda(s * 5.3, z, s * 5.3, z + 1.7); } for (let i = 0; i < 7; i++) { const x = -4.8 + i * 1.6; poste(x, -6.15); if (i < 6) corda(x, -6.15, x + 1.6, -6.15); }
  lamp.forEach(([x, z]) => lampiao(b, C, x, z));
  prefeitura(b, C);
  // mastros da faixa
  const YM = FAIXA.y + FAIXA.h / 2 + .15; for (const s of [-1, 1]) { const x = s * 3.12; b.box(x, 0, FAIXA.z, .4, .3, .4, 0x3a4258, 0); for (let y = .3, i = 0; y < YM - .01; y += .45, i++) b.box(x, y, FAIXA.z, .16, Math.min(.45, YM - y), .16, i % 2 ? 0x8a5f3e : 0x7a5233, .05); b.box(x, YM, FAIXA.z, .28, .24, .28, 0xe0b451, 0); b.box(x, YM + .24, FAIXA.z, .22, .1, .22, NV, 0); for (const yy of [-1, 1]) b.box(x - s * .1, FAIXA.y + yy * (FAIXA.h / 2 - .12), FAIXA.z, .2, .08, .08, 0xe0b451, 0); }
  // casas em volta (sempre com a frente para o centro)
  const T1 = 0x7a3f48, T2 = 0x5a4470, T3 = 0x47587e, F1 = 0x3a5f92, F2 = 0x2f6f73, F3 = 0xb5533c, F4 = 0x3d7a68;
  const casas = [[-9.7, -11.6, { cor: 0xd98f6a, telha: T2, folha: F2 }], [9.7, -11.6, { cor: 0x86a9b8, telha: T1, folha: F3 }], [-13.4, -6.2, { w: 4.5, cor: 0xe6c98d, telha: T1, folha: F1, tipo: 1 }], [13.4, -6.2, { w: 4.5, cor: 0xe3a58c, telha: T3, folha: F4, tipo: 1 }], [-13.9, 0, { cor: 0x9fb6a2, n: 3, telha: T2, folha: F3 }], [13.9, 0, { cor: 0xe8d3a4, n: 3, telha: T1, folha: F1 }], [-13.7, 6.2, { w: 4.5, cor: 0xcf8577, telha: T3, folha: F4, tipo: 1 }], [13.7, 6.2, { w: 4.5, cor: 0x9db0cc, telha: T1, folha: F3, tipo: 1 }], [-11.6, 12.2, { n: 3, cor: 0xe6c98d, telha: T1, folha: F2 }], [11.6, 12.2, { n: 3, cor: 0xd98f6a, telha: T2, folha: F1 }], [-6, 16.4, { w: 4.5, cor: 0x9fb6a2, telha: T1, folha: F3, tipo: 1 }], [0, 17.6, { n: 3, cor: 0xe8d3a4, telha: T3, folha: F4 }], [6, 16.4, { w: 4.5, cor: 0xcf8577, telha: T2, folha: F1, tipo: 1 }],
    [-14, -17, { w: 5, n: 3, cor: 0xb7a0b8, telha: T3 }], [14, -17, { w: 5, n: 3, cor: 0xe6c98d, telha: T2 }], [-21, 2.5, { w: 5, n: 4, cor: 0xe3a58c, telha: T1 }], [21, 3, { w: 5, n: 4, cor: 0xb7a0b8, telha: T3 }], [-19.5, 14, { w: 5, n: 3, cor: 0x86a9b8, telha: T2 }], [19.5, 14, { w: 5, n: 3, cor: 0xe6c98d, telha: T1 }]];
  casas.forEach(([x, z, o]) => casa(b, C, x, z, Math.atan2(-x, -z), o));
  for (const [x, z, h] of [[-6.4, -12, 3.6], [6.4, -12, 4], [-11, -9.2, 3], [11, -9.2, 3.2], [-10.9, 3.1, 2.6], [10.9, 3, 2.8], [-10.5, 9, 3], [10.5, 9, 3], [-8.6, 14.8, 3.6], [8.6, 14.8, 3.4], [-17.5, -8, 5], [17.5, -9, 5.4], [-7.5, -18, 5], [7.5, -18.5, 5.6]]) pinheiro(b, x, z, h);
  for (let i = 0; i < 34; i++) { const a = r() * TAU, R = 25 + r() * 7; pinheiro(b, Math.cos(a) * R, Math.sin(a) * R, 4 + r() * 3.4); }
  // barracas de inventos
  barraca(b, C, -9, -3.4, Math.PI / 2, 0xe5383b, 0); barraca(b, C, 9, -3.4, -Math.PI / 2, 0x2f8fe0, 1); barraca(b, C, -9, 1.6, Math.PI / 2, 0x37a7b3, 1); barraca(b, C, 9, 1.6, -Math.PI / 2, 0xf0a52c, 2); barraca(b, C, -8.9, 6.6, Math.PI / 2, 0x8a55c4, 2); barraca(b, C, 8.9, 6.6, -Math.PI / 2, 0xe5383b, 0);
  // varais de bandeirinhas (presos nos lampioes, nos mastros e nas casas)
  const y0 = 4.35; for (const s of [-1, 1]) { varal(b, C, [s * 3.12, YM, -8.2], [s * 8.6, 6.4, -9.2], .7, 13); varal(b, C, [s * 5.45, y0, -5.3], [s * 5.45, y0, -.6], .5, 10); varal(b, C, [s * 5.45, y0, -.6], [s * 5.45, y0, 4.2], .5, 10); varal(b, C, [s * 5.45, y0, 4.2], [s * 5.2, y0, 9.7], .5, 12); varal(b, C, [s * 2.85, y0, -6.4], [s * 5.45, y0, -5.3], .35, 6); varal(b, C, [s * 11, 6.6, -6.6], [s * 11.2, 6.6, 7], 1, 26); }
  varal(b, C, [-2.85, y0, -6.4], [2.85, y0, -6.4], .4, 12); varal(b, C, [-5.2, y0 + .1, 9.7], [5.2, y0 + .1, 9.7], .6, 22); varal(b, C, [-9.6, 7, 10.6], [9.6, 7, 10.6], .9, 32);
  // foguetinho na rampa, ao lado da prefeitura
  { b.at(4.25, 0, -8.95, 0, 1.15); b.box(0, 0, 0, 1.2, .2, 1.2, 0x4a4356, .03); for (let i = 0; i < 11; i++) { const w = i > 7 ? .76 - (i - 7) * .2 : .76; b.box(0, .6 + i * .27, 0, w, .27, w, i % 4 === 2 || i > 7 ? 0xe5383b : 0xf2f4f8, .02); } for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.box(i * .52, .3, k * .52, i ? .3 : .12, .95, k ? .3 : .12, 0xe5383b, 0); b.box(0, 2, .39, .34, .34, .05, 0xc79a3c, 0); b.luz(0, 2.06, .41, .22, .22, .05, 0x7fe0ff, noite ? 1.8 : 1); b.box(0, 3.5, 0, .1, .3, .1, 0xc79a3c, 0); b.box(.78, 0, 0, .12, 3, .12, 0x6b7690, 0); b.at(0, 0, 0); }
  // montanhas: tres cadeias com cume nevado
  for (const [R, n, h0, h1, c, f] of [[40, 84, 5, 10, noite ? 0x4b5294 : 0x7f9cc4, 3], [49, 92, 9, 16, noite ? 0x424888 : 0x93add2, 4], [59, 96, 13, 23, noite ? 0x3d427e : 0xa9bfe0, 5]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, u = Math.abs(((i * f / 12 + f * .37) % 1) * 2 - 1), h = h0 + h1 * (u * .75 + ruido(i * .45, R) * .5) * (.75 + .25 * Math.sin(a * 2 + R)), w = TAU * R / n * 1.25, x = Math.cos(a) * R, z = Math.sin(a) * R, nv = h * lerp(.3, .55, u); b.box(x, 0, z, 4, h - nv, w, c, .06, -a); b.box(x, h - nv, z, 3.8, nv, w * .98, noite ? 0xb9c6f2 : 0xf6faff, .03, -a); if (r() < .6) b.box(x * .97, 0, z * .97, 3, (h - nv) * (.6 + r() * .5), w * .6, c, .08, -a); }
  if (noite) { // palco do guardiao elite
    const { x0, x1, z0, z1, y } = PALCO, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, np = Math.round(w / .45); b.box(cx, 0, cz, w - .1, y - .06, d - .1, 0x4b2f28, 0); for (let i = 0; i < np; i++) b.box(x0 + (i + .5) * w / np, y - .06, cz, w / np - .02, .06, d, 0x8a5f42, .08); b.box(cx, .02, z1 + .01, w + .06, y - .12, .08, 0x2a2f66, 0);
    for (let i = 0; i < 16; i++) { b.box(x0 + (i + .5) * w / 16, .08, z1 + .055, .24, .17, .05, i % 2 ? 0xe0b451 : 0xc6212f, 0); if (i % 2) b.luz(x0 + i * w / 16, y - .05, z1 + .09, .1, .1, .1, 0xffc468, 2.6); }
    b.box(cx, y, z1 - .04, w, .035, .08, 0xe0b451, 0); b.box(PALCO.x, y, cz, 2.2, .014, d - .3, 0xb01f38, .02); for (const s of [-1, 1]) b.box(PALCO.x + s * 1.02, y, cz, .1, .02, d - .3, 0xe0b451, 0);
    for (const [s, X] of [[-1, x0], [1, x1]]) for (let i = 0; i < 6; i++) b.box(X - s * .15, y, z0 + .3 + i * .5, .34, .05 + r() * .07, .5, NV, .02); for (let i = 0; i < 2; i++) b.box(PALCO.x, 0, z1 + .22 + i * .26, 2, .23 - i * .11, .27, 0x7a5238, .04);
  }
  b.build(g, { frio: noite });
  // ceu, nuvens de dia, lua e estrelas a noite
  g.add(noite ? sky(0x0d1038, 0x6d4aa6) : sky(0x4a96e6, 0xf6ead8));
  const fx = new Lote(seed + 9); if (noite) { for (let i = 0; i < 260; i++) { const a = r() * TAU, e = .16 + r() * 1.2, R = 84, s = .16 + r() ** 3 * .4; fx.luz(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R, s, s, s, r() < .25 ? 0xffd9a0 : 0xd6e2ff, .8 + r() * 1.4); } for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) { if (Math.hypot(i, k) > 5.3) continue; const cr = ruido(i * .8 + 20, k * .8) > .62; fx.luz(-12 + i * .82, 26 + k * .82, -72, .83, .83, .8, cr ? 0xd9cfae : 0xfff3cf, cr ? .95 : 1.25); } }
  else for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2, R = 66, y = 24 + r() * 16; for (let q = 0; q < 8; q++) { const s = 2 + r() * 3; fx.luz(Math.cos(a) * R + (r() - .5) * 13, y + (r() - .4) * 2.4, Math.sin(a) * R + (r() - .5) * 13, s * 2, s * .8, s * 1.5, 0xffffff, .93 + r() * .1); } }
  { const m = new THREE.InstancedMesh(GEO, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), fx.G.length); fx.G.forEach((q, i) => { _m.makeScale(q[3], q[4], q[5]).setPosition(q[0], q[1], q[2]); m.setMatrixAt(i, _m); m.setColorAt(i, q[7]); }); m.frustumCulled = false; g.add(m); }
  if (noite) for (const s of [-1, 1]) { const l = new THREE.PointLight(0xffa860, 15, 12, 1.7); l.position.set(s * 3.7, 3.7, -.9); g.add(l); }
  // pecas vivas: ponteiros, balao, fumaca das chamines, faixa, plateia
  const pt = [[.09, .5, 0x2a2438], [.07, .72, 0x2a2438], [.035, .74, 0xc6212f]].map(([w, h, c], i) => { const q = new THREE.Group(); q.position.set(REL.x, REL.y, REL.z + .12 + i * .035); q.add(vox(w, h, .03, c, 0, -.08, 0, { cast: false })); g.add(q); return q; });
  const bal = new Lote(3); { const cs = [0xe5383b, 0xffc83d]; for (let j = 0; j < 9; j++) { const R = [.5, .85, 1.15, 1.35, 1.42, 1.38, 1.2, .9, .45][j], n = Math.max(6, Math.round(R * 9)); for (let i = 0; i < n; i++) { const a = i / n * TAU; bal.box(Math.cos(a) * R, j * .36, Math.sin(a) * R, .42, .37, .42, cs[Math.floor(i / n * 8) % 2], .03, -a); } } bal.box(0, 3.2, 0, .9, .16, .9, NV, 0); bal.box(0, -1.35, 0, .7, .5, .7, 0x9a6b42, .04); bal.box(0, -.88, 0, .8, .09, .8, 0x6a452b, 0); for (const [i, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bal.box(i * .33, -.85, k * .33, .04, .9, .04, 0x4a4356, 0); bal.luz(0, -.7, 0, .2, .3, .2, 0xffa63d, noite ? 3.4 : 1.6); if (noite) for (const q of bal.S) q[7].multiplyScalar(1.6); }
  const bq = new THREE.Group(); bal.build(bq, { cast: false }); g.add(bq);
  const FU = C.fumos.slice(0, 13), NF = 7, fumo = new THREE.InstancedMesh(GEO, new THREE.MeshLambertMaterial({ color: noite ? 0x9a93c8 : 0xffffff, emissive: noite ? 0x1c1a3c : 0x5a6068, transparent: true, opacity: .8 }), FU.length * NF); fumo.frustumCulled = false; g.add(fumo);
  const fx1 = faixa(g, noite), gente = plateia(g, C, focos);
  // animo: 0 = plateia parada (susto), 1 = festa
  const set = (t, animo = 1) => {
    fx1(t); gente(t, animo); const seg = Math.floor(t) + sm(0, .12, t - Math.floor(t)); pt[0].rotation.z = -(10 + 8 / 60) / 12 * TAU; pt[1].rotation.z = -(8 + t / 60) / 60 * TAU; pt[2].rotation.z = -seg / 60 * TAU;
    bq.position.set(4.6 + .18 * Math.sin(t * .5), 10.6 + .22 * Math.sin(t * .8), -17.5); bq.rotation.y = .2 * Math.sin(t * .3);
    FU.forEach((f, i) => { for (let k = 0; k < NF; k++) { const v = t * .16 + k / NF + i * .37 + 9, u = v - Math.floor(v), s = (.24 + .6 * u) * sm(0, .12, u) * (1 - sm(.7, 1, u)) + 1e-4; _r.makeRotationY(k * 1.3 + u * 2); _s.makeScale(s, s, s); _m.multiplyMatrices(_r, _s).setPosition(f[0] + u * 1.5 + .16 * Math.sin(u * 7 + k), f[1] + u * 2.6, f[2] + .12 * Math.cos(u * 6 + k)); fumo.setMatrixAt(i * NF + k, _m); } }); fumo.instanceMatrix.needsUpdate = true;
  }; set(0);
  return { set, placaZ: -2.6, palco: { ...PALCO, y: noite ? PALCO.y : 0 }, faixa: FAIXA, faixaG: g.children.find((o) => o.name === 'faixa'), relogio: REL, lampioes: lamp.map(([x, z]) => [x, LH, z]) };
}

// ---------- neve caindo: flocos presos ao mundo, em ciclo dentro de um volume ao redor do foco (borda encolhe, nada pisca) ----------
export function makeNeve(n = 420, seed = 1) {
  const r = rng(seed), V = [15, 10, 16], obj = new THREE.InstancedMesh(GEO, new THREE.MeshBasicMaterial({ color: 0xffffff }), n), F = [...Array(n)].map((_, i) => ({ p: [r() * V[0], r() * V[1], r() * V[2]], s: .024 + r() ** 2.4 * .06, vy: 1 + r() * 1.1, w: r() * TAU, g: r() * 3 - 1.5, i: (i + .5) / n }));
  obj.frustumCulled = false; obj.castShadow = obj.receiveShadow = false; const R = new THREE.Matrix4(), E = new THREE.Euler();
  // olho (opcional) = posicao da camera: flocos a menos de .7 u dela somem para nao tapar o rosto
  const set = (t, k = 1, foco = null, olho = null) => { const f = [foco?.x ?? 0, foco?.y ?? 3, foco?.z ?? 2]; F.forEach((q, i) => {
    const w = [q.p[0] + t * (.75 + q.g * .12) + .22 * Math.sin(t * 1.5 + q.w), q.p[1] - t * q.vy, q.p[2] + t * .18 + .16 * Math.sin(t * 1.1 + q.w * 2)], P = [0, 1, 2].map((a) => { const u = w[a] - f[a] + V[a] / 2; return u - Math.floor(u / V[a]) * V[a] - V[a] / 2; }); let e = clamp((k - q.i) * 14 + .5); for (let a = 0; a < 3; a++) e *= clamp((V[a] / 2 - Math.abs(P[a])) / .7);
    const x = P[0] + f[0], y = P[1] + f[1], z = P[2] + f[2]; e *= clamp((y - .02) * 6); if (olho) e *= sm(.7, 1.3, Math.hypot(x - olho.x, y - olho.y, z - olho.z)); const s = Math.max(1e-5, q.s * e); E.set(t * q.g, t * q.g * .8 + q.w, 0); R.makeRotationFromEuler(E); _s.makeScale(s, s, s); _m.multiplyMatrices(R, _s).setPosition(x, y, z); obj.setMatrixAt(i, _m); }); obj.instanceMatrix.needsUpdate = true; };
  set(0); return { obj, set };
}

// ---------- placa TRAVOU: com mostrador de folhas ----------
export function makePlaca() {
  const q = new THREE.Group(), W = 3.5, H = 2.44, MT = 0x323b52, LT = 0xe0b451, mats = [];
  q.add(vox(W, H, .16, 0x5d3b26, 0, -H / 2, -.09)); for (let i = 0; i < 5; i++) q.add(vox(W - .22, .425, .1, [0x9a6a42, 0x8b5e39, 0xa27147, 0x906239, 0x9a6a42][i], 0, -H / 2 + .115 + i * .446, .0));
  for (const s of [-1, 1]) { q.add(vox(W + .06, .13, .24, MT, 0, s * (H / 2 - .06) - .065, -.02), vox(.13, H + .06, .235, MT, s * (W / 2 - .06), -H / 2 - .03, -.02)); for (const k of [-1, 1]) q.add(vox(.3, .3, .27, LT, s * (W / 2 - .1), k * (H / 2 - .1) - .15, -.01), vox(.11, .11, .32, 0x6b4a1c, s * (W / 2 - .1), k * (H / 2 - .1) - .055, -.01)); }
  q.add(vox(W - .36, .8, .06, 0x1d2438, 0, .27, .05)); const px = .076, tx = voxText('TRAVOU', px, 0xffd21f, 1.3, { ei: .55 }); tx.position.set(-.13, .67, .11); q.add(tx); mats.push(tx.userData.mat); for (const y of [.55, .79]) { const c = vox(.135, .135, .1, 0xffd21f, tx.userData.w / 2 - .13 + .16, y - .0675, .11, { emissive: 0xffd21f, ei: .55 }); q.add(c); mats.push(c.material); }
  // mostrador: carta de duas metades com dobradica em y = CY
  const CY = -.47, cw = 1.5, ch = 1.18, hh = ch / 2, c0 = 0xfff8ea, c1 = 0xf1e6cf, cd = 0xd01f2c, mostr = new THREE.Group(); mostr.position.set(0, CY, .06); q.add(mostr); mostr.add(vox(cw + .24, ch + .16, .1, 0x1d2438, 0, -hh - .08, -.02));
  const luzes = [-1, 1].map((s) => { q.add(vox(.5, .5, .1, MT, s * 1.27, CY - .25, .06)); mostr.add(vox(.12, .22, .3, LT, s * (cw / 2 + .07), -.11, .1)); const l = vox(.26, .26, .16, 0xff4a3a, s * 1.27, CY - .13, .13, { emissive: 0xff2a1c, ei: .5, cast: false }); q.add(l); return l.material; });
  const dig = {}, celulas = (n) => dig[n] ??= (() => { const o = voxText(String(n), 1, 0xffffff, 1).children[0], L = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); L.push([_m.elements[12], _m.elements[13]]); } return L; })();
  const mD = new THREE.MeshLambertMaterial({ color: cd, emissive: cd, emissiveIntensity: .3 }), dp = .148;
  const metade = (n, cima) => { const g = new THREE.Group(); if (n === null) return g; for (const [x, y] of celulas(n)) { let a = y - .5, b = y + .5; if (cima) a = Math.max(a, .06); else b = Math.min(b, -.06); if (b - a < .1) continue; const m = new THREE.Mesh(GEO, mD); m.scale.set(dp * 1.352, (b - a) * dp, .035); m.position.set(x * dp * 1.35, (a + b) / 2 * dp, .017); g.add(m); } return g; };
  const carta = (cima, z) => { const g = new THREE.Group(); g.position.z = z; g.add(vox(cw, hh - .012, .03, cima ? c0 : c1, 0, cima ? .012 : -hh, -.015)); mostr.add(g); const s = new THREE.Group(); g.add(s); return s; };
  const cimaN = carta(true, .055), baixoA = carta(false, .055), folha = new THREE.Group(); folha.position.z = .115; mostr.add(folha); const fF = new THREE.Group(), fT = new THREE.Group(); folha.add(vox(cw, hh - .012, .028, c0, 0, .012, 0), fF, fT); fF.position.z = .014; fT.rotation.x = Math.PI; fT.position.z = -.014;
  const cache = {}, troca = (pai, n, cima) => { if (pai.userData.n === n) return; pai.userData.n = n; pai.children.forEach((c) => { c.visible = false; }); const k = `${pai.uuid}${n}`; if (!cache[k]) { cache[k] = metade(n, cima); pai.add(cache[k]); } cache[k].visible = true; };
  const corr = new THREE.Group(); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) corr.add(vox(i % 2 ? .06 : .14, .2, i % 2 ? .14 : .06, 0x8a94a8, s * 1.3, H / 2 - .02 + i * .165, -.02)); q.add(corr);
  q.userData = { w: W + .06, h: H + .06, correntes: corr };
  // n = numero final; flip 0..1 leva de n-1 para n (n = 0: carta vazia vira 0); brilho 0..1 acende letras e lampadas
  const set = (n, flip = 1, brilho = 0) => { const a = n > 0 ? n - 1 : null, f = clamp(flip); troca(cimaN, n, true); troca(baixoA, a, false); troca(fF, a, true); troca(fT, n, false); folha.rotation.x = Math.PI * f; fF.visible = f < .5; fT.visible = f >= .5; folha.position.z = .125; for (const m of mats) m.emissiveIntensity = .5 + brilho * 1.1; mD.emissiveIntensity = .25 + brilho * .5; for (const m of luzes) m.emissiveIntensity = .4 + brilho * 3.2; };
  set(0, 1, 0); return { q, set };
}

// ---------- caixote de entrega com palha e etiqueta VALDIR ----------
export function makeCaixa() {
  const q = new THREE.Group(), W = 1.1, H = .8, D = .8, e = .06, r = rng(41), M = [0xb98552, 0xad7a49, 0xc48f5b, 0xb37f4d], FE = 0x3b4358, tb = (w, h, d, x, y, z, i) => q.add(vox(w, h, d, M[i % 4], x, y, z));
  tb(W - .02, e, D - .02, 0, 0, 0, 1); for (let j = 0; j < 4; j++) { const h = .166, y = .05 + j * .188; for (const s of [-1, 1]) { tb(W - .1, h, e, 0, y, s * (D / 2 - e / 2 - .02), j + (s > 0 ? 0 : 2)); tb(e, h, D - .1, s * (W / 2 - e / 2 - .02), y, 0, j + 1); } }
  for (const s of [-1, 1]) for (const k of [-1, 1]) q.add(vox(.13, H, .13, 0x8a5c36, s * (W / 2 - .065), 0, k * (D / 2 - .065)), vox(.15, .1, .15, FE, s * (W / 2 - .07), .002, k * (D / 2 - .07)));
  // palha: fundo raso no meio (nucleo assenta em y .12), fofa nas beiradas
  const P = []; for (let i = 0; i < 230; i++) { const x = (r() - .5) * .92, z = (r() - .5) * .6, bd = Math.max(Math.abs(x) / .46, Math.abs(z) / .3), fora = Math.abs(x) > .34 || Math.abs(z) > .2; P.push([x, fora ? .1 + r() * (Math.abs(x) > .34 ? .66 : .6) * bd : .06 + r() * .045, z, .22 + r() * .14, .028, .035, r() * 3.1, fora ? (r() - .5) * .9 : 0, [0xf0cf6a, 0xe2b94f, 0xf7dd8a, 0xd1a43f][i % 4]]); }
  const pal = new THREE.InstancedMesh(GEO, new THREE.MeshLambertMaterial({ color: 0xffffff }), P.length), E = new THREE.Euler(); P.forEach((p, i) => { const lx = p[3] / 2 * Math.abs(Math.cos(p[6])), lz = p[3] / 2 * Math.abs(Math.sin(p[6])); E.set(0, p[6], p[7]); _r.makeRotationFromEuler(E); _s.makeScale(p[3], p[4], p[5]); _m.multiplyMatrices(_r, _s).setPosition(clamp(p[0], -.46 + lx, .46 - lx), p[1], clamp(p[2], -.31 + lz, .31 - lz)); pal.setMatrixAt(i, _m); pal.setColorAt(i, _c.set(p[8])); }); pal.castShadow = pal.receiveShadow = true; q.add(pal);
  // etiqueta
  const fz = D / 2 - .02, et = new THREE.Group(); et.position.set(0, .4, fz); q.add(et); et.add(vox(.97, .42, .05, 0xc99a3a, 0, -.21, .018), vox(.93, .38, .05, 0xfffaf0, 0, -.19, .026, { emissive: 0xfffaf0, ei: .22 })); const tx = voxText('VALDIR', .0235, 0x1f2a52, 1, { ei: .1 }); tx.position.set(0, .035, .056); et.add(tx, vox(.82, .022, .02, 0xd0303a, 0, -.095, .05), vox(.5, .022, .02, 0x9aa3b8, -.16, -.145, .05), vox(.1, .055, .02, 0xd0303a, .36, -.165, .05)); for (const s of [-1, 1]) et.add(vox(.035, .035, .03, FE, s * .43, .13, .05), vox(.035, .035, .03, FE, s * .43, -.17, .05));
  for (const s of [-1, 1]) q.add(vox(.05, .09, .3, FE, s * (W / 2 + .006), .5, 0), vox(.03, .05, .2, 0x15192a, s * (W / 2 + .02), .52, 0));
  // tampa com dobradica atras
  const tampa = new THREE.Group(); tampa.position.set(0, H + .004, -D / 2); q.add(tampa); for (let i = 0; i < 4; i++) tampa.add(vox(W + .04, .055, .196, M[(i + 1) % 4], 0, 0, .1 + i * .2)); for (const s of [-1, 1]) tampa.add(vox(.1, .035, D - .06, 0x8a5c36, s * .4, .055, D / 2), vox(.05, .02, .05, FE, s * .4, .09, .1), vox(.05, .02, .05, FE, s * .4, .09, .7)); for (const s of [-1, 1]) q.add(vox(.14, .1, .03, FE, s * .4, H - .1, -D / 2 - .012));
  const set = (a) => { tampa.rotation.x = -1.92 * a; }; set(0); q.userData = { w: W, h: H, d: D, etiqueta: et, etW: .97, etH: .42, fundo: .12 }; return { q, tampa, set };
}

// ---------- alavanca de laboratorio: gira no plano YZ, de tras (k 0) para a frente +z (k 1). Quem puxa fica no lado +z ----------
export function makeAlavanca() {
  const q = new THREE.Group(), F = 0x39435c, F2 = 0x4c5877, L = 0xd9a93f, U = .17; q.add(vox(.86, .1, .9, 0x262d40, 0, 0, 0), vox(.66, .72 + U, .6, F, 0, .1, 0), vox(.72, .08, .66, L, 0, .3, 0), vox(.78, .1, .74, F2, 0, .8 + U, 0));
  for (const s of [-1, 1]) { q.add(vox(.1, .34, .42, F2, s * .16, .88 + U, 0), vox(.13, .16, .16, L, s * .17, .97 + U, 0)); for (const k of [-1, 1]) q.add(vox(.07, .07, .07, L, s * .33, .9 + U, k * .31)); for (let i = 0; i < 3; i++) q.add(vox(.03, .06, .34, 0x232a3c, s * .335, .5 + i * .12, 0)); }
  const verdes = [], V = (w, h, d, x, y, z) => { const m = vox(w, h, d, 0x1f5a3a, x, y, z, { emissive: 0x3dff8a, ei: 0, cast: false }); q.add(m); verdes.push(m.material); };
  for (const s of [-1, 1]) for (const fz of [-1, 1]) { q.add(vox(.2, .2, .04, 0x20273a, s * .17, .6, fz * .31)); V(.14, .14, .04, s * .17, .63, fz * .325); } for (const s of [-1, 1]) { q.add(vox(.14, .06, .14, L, s * .3, .9 + U, -.24)); V(.1, .34, .1, s * .3, .96 + U, -.24); q.add(vox(.14, .06, .14, L, s * .3, 1.3 + U, -.24)); }
  const PV = 1.05 + U, RA = .66, braco = new THREE.Group(); braco.position.set(0, PV, 0); q.add(braco); braco.add(vox(.1, RA - .04, .1, 0xc3ccda, 0, -.06, 0), vox(.15, .12, .15, L, 0, RA - .24, 0), vox(.18, .18, .18, 0x5b667f, 0, -.09, 0)); const cabo = new THREE.Object3D(); cabo.position.set(0, RA, 0); braco.add(cabo); const E = { emissive: 0xe5201c, ei: .4 }; cabo.add(vox(.22, .15, .15, 0xf02f2a, 0, -.075, 0, E), vox(.15, .22, .15, 0xf02f2a, 0, -.11, 0, E), vox(.15, .15, .22, 0xf02f2a, 0, -.075, 0, E), vox(.186, .186, .186, 0xf02f2a, 0, -.093, 0, E));
  const fa = [...Array(14)].map((_, i) => { const m = vox(.05, .05, .05, 0xc8ffd8, 0, 0, 0, { emissive: i % 3 ? 0x5bff9a : 0xfff0a0, ei: 3.2, cast: false, recv: false }); q.add(m); return m; }), arco = [...Array(7)].map(() => { const m = vox(.05, .05, .05, 0xc8ffd8, 0, 0, 0, { emissive: 0x7dffb0, ei: 3.5, cast: false, recv: false }); q.add(m); return m; });
  // t (opcional) faz as faiscas correrem; sem ele elas ficam paradas no estado k
  const A0 = -.2, A1 = 1.2, set = (k, t = 0) => { braco.rotation.x = lerp(A0, A1, k); const on = sm(.9, 1, k), f = .8 + .2 * Math.sin(t * 47) * Math.sin(t * 31); for (const m of verdes) m.emissiveIntensity = on * 2.6 * f; const r = rng(900 + Math.floor(t * 30));
    fa.forEach((m, i) => { const v = t * 2.3 + i / 14 * 1.7, u = v - Math.floor(v), a = i * 2.4, R = .1 + u * .5; m.visible = on > .01; m.position.set((i % 2 ? .3 : -.3) + Math.cos(a) * R * .6, 1.36 + U + u * .55 - u * u * .7, -.24 + Math.sin(a) * R * .6); m.scale.setScalar(Math.max(1e-4, .05 * (1 - u) * on)); });
    arco.forEach((m, i) => { m.visible = on > .5; m.position.set(-.26 + i * .087, 1.42 + U + Math.sin(i / 6 * Math.PI) * .12 + (r() - .5) * .12, -.24 + (r() - .5) * .08); m.scale.set(.1, .035, .035); m.rotation.z = (r() - .5) * 1.6; }); };
  set(0); q.userData = { pivo: PV, raio: RA, angulos: [A0, A1], bola: .22 }; return { q, cabo, braco, set };
}

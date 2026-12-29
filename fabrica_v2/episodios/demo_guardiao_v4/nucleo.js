// Nucleo do guardiao: marcas (raio e engrenagem), construtor de pecas detalhadas (Lote) e o aparelho com a tampa que cai.
// Deterministico: tudo depende de t, brasa e u. Unidades em u; frente = +z; origem do nucleo = centro da base.
import * as THREE from 'three';
import { rng, clamp, sm } from '../../engine/voxel/vox.js';

// ---------- acabamento por celula: o painel vira uma grade de quadradinhos com variacao de cor ----------
const hs = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function ruido(x, y, z) { // ruido de valor suave, 0..1
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v) => v * v * (3 - 2 * v), a = f(x - X), b = f(y - Y), c = f(z - Z); let s = 0;
  for (let i = 0; i < 8; i++) { const p = i & 1, q = (i >> 1) & 1, r = i >> 2; s += hs(X + p, Y + q, Z + r) * (p ? a : 1 - a) * (q ? b : 1 - b) * (r ? c : 1 - c); } return s;
}
const FER = [new THREE.Color(0x8a431c), new THREE.Color(0x5e2c14), new THREE.Color(0xb0602a)];
export const PELE = {
  liso: (c) => c,
  // metal velho: manchas de ferrugem em blocos, quinas gastas mais claras
  gasto: (c, p, borda, r) => { const n = ruido(p[0] * 3.6 + 7, p[1] * 3.6 + 3, p[2] * 3.6 + 11) * .72 + ruido(p[0] * 10, p[1] * 10, p[2] * 10) * .28; if (n > .6) c.lerp(FER[(r() * 3) | 0], clamp((n - .57) * 6, .35, .92)); else if (borda && r() < .5) c.multiplyScalar(1.22); return c.multiplyScalar(1 + (r() - .5) * .12); },
  // metal polido: quase liso, filete claro na quina
  polido: (c, p, borda, r) => c.multiplyScalar((borda ? 1.14 : 1) + (r() - .5) * .05),
  escuro: (c, p, borda, r) => c.multiplyScalar((borda && r() < .55 ? 1.35 : 1) + (r() - .5) * .14),
};

const _c = new THREE.Color(), _e = new THREE.Euler();
// junta muitas pecas em UMA malha com cor por vertice; guarda a caixa orientada de cada peca (para colisao)
export class Lote {
  constructor(seed = 1, { pele = PELE.liso, s = 0, b = .012 } = {}) { this.p = []; this.n = []; this.k = []; this.caixas = []; this.r = rng(seed); this.pele = pele; this.s = s; this.b = b; }
  _tri(a, b, c, N, col) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z); if (l < 1e-10) return;
    const s = x * N[0] + y * N[1] + z * N[2] < 0 ? -1 : 1, V = s > 0 ? [a, b, c] : [a, c, b]; for (const q of V) { this.p.push(q[0], q[1], q[2]); this.n.push(s * x / l, s * y / l, s * z / l); this.k.push(col.r, col.g, col.b); }
  }
  _quad(a, b, c, d, N, col) { this._tri(a, b, c, N, col); this._tri(a, c, d, N, col); }
  _tf(x, y, z, r) { const M = new THREE.Matrix4(); if (r) M.makeRotationFromEuler(_e.set(r[0], r[1], r[2])); M.setPosition(x, y, z); const e = M.elements; return { P: (q) => [e[0] * q[0] + e[4] * q[1] + e[8] * q[2] + x, e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + y, e[2] * q[0] + e[6] * q[1] + e[10] * q[2] + z], D: (q) => [e[0] * q[0] + e[4] * q[1] + e[8] * q[2], e[1] * q[0] + e[5] * q[1] + e[9] * q[2], e[2] * q[0] + e[6] * q[1] + e[10] * q[2]] }; }
  // paralelepipedo pelo CENTRO, quinas chanfradas; o: { r: [rx,ry,rz], b: chanfro, s: celula, pele, fora: nao entra na colisao }
  cubo(x, y, z, w, h, d, cor, o = {}) {
    const T = this._tf(x, y, z, o.r), H = [w / 2, h / 2, d / 2], b = Math.min(o.b ?? this.b, Math.min(...H) * .6), s = o.s ?? this.s, pele = o.pele ?? this.pele, I = H.map((v) => v - b);
    for (let a = 0; a < 3; a++) for (const sg of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3, nu = s ? clamp(Math.round(2 * I[u] / s), 1, 40) : 1, nv = s ? clamp(Math.round(2 * I[v] / s), 1, 40) : 1, N = [0, 0, 0]; N[a] = sg; const DN = T.D(N);
      const pt = (i, j) => { const q = [0, 0, 0]; q[a] = sg * H[a]; q[u] = -I[u] + 2 * I[u] * (i / nu); q[v] = -I[v] + 2 * I[v] * (j / nv); return T.P(q); };
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const A = pt(i, j), C = pt(i + 1, j + 1), col = pele(_c.set(cor), [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2], !i || !j || i === nu - 1 || j === nv - 1, this.r); this._quad(A, pt(i + 1, j), C, pt(i, j + 1), DN, col); } }
    if (b > 0) { const q = (a, sa, u, su, v, sv, qual) => { const p = [0, 0, 0]; p[a] = sa * (qual === a ? H[a] : I[a]); p[u] = su * (qual === u ? H[u] : I[u]); p[v] = -I[v] + 2 * I[v] * sv; return T.P(p); };
      for (let v = 0; v < 3; v++) { const a = (v + 1) % 3, u = (v + 2) % 3; for (const sa of [1, -1]) for (const su of [1, -1]) { const N = [0, 0, 0]; N[a] = sa; N[u] = su; const DN = T.D(N), nv = s ? clamp(Math.round(2 * I[v] / s), 1, 40) : 1; for (let i = 0; i < nv; i++) this._quad(q(a, sa, u, su, v, i / nv, a), q(a, sa, u, su, v, (i + 1) / nv, a), q(a, sa, u, su, v, (i + 1) / nv, u), q(a, sa, u, su, v, i / nv, u), DN, _c.set(cor).multiplyScalar(1.18)); } /* mesmo corte das faces: sem frestas */ }
      for (const i of [1, -1]) for (const j of [1, -1]) for (const k of [1, -1]) this._tri(T.P([i * H[0], j * I[1], k * I[2]]), T.P([i * I[0], j * H[1], k * I[2]]), T.P([i * I[0], j * I[1], k * H[2]]), T.D([i, j, k]), _c.set(cor).multiplyScalar(1.18)); }
    if (!o.fora) this.caixas.push({ c: T.P([0, 0, 0]), a: [T.D([H[0], 0, 0]), T.D([0, H[1], 0]), T.D([0, 0, H[2]])] }); return this;
  }
  // solido de n lados em torno do eixo: perfil = poligono [[apotema, altura], ...]; cor unica ou uma por segmento
  torno(x, y, z, n, perfil, cor, o = {}) {
    const T = this._tf(x, y, z, o.r), ex = o.eixo ?? 'z', sg = o.sinal ?? 1, f = o.fase ?? 0, K = 1 / Math.cos(Math.PI / n), m = perfil.length, pele = o.pele ?? this.pele; let ar = 0; perfil.forEach((a, i) => { const c = perfil[(i + 1) % m]; ar += a[0] * c[1] - c[0] * a[1]; }); const S = Math.sign(ar) || 1;
    const V = (cx, cy, h) => ex === 'z' ? [cx, cy, h * sg] : ex === 'y' ? [cx, h * sg, cy] : [h * sg, cx, cy];
    for (let i = 0; i < n; i++) { const a0 = (i - .5) / n * Math.PI * 2 + f, a1 = (i + .5) / n * Math.PI * 2 + f, am = (a0 + a1) / 2, pt = (a, q) => T.P(V(Math.cos(a) * q[0] * K, Math.sin(a) * q[0] * K, q[1]));
      for (let j = 0; j < m; j++) { const q = perfil[j], w = perfil[(j + 1) % m]; if (q[0] < 1e-6 && w[0] < 1e-6) continue; const nr = (w[1] - q[1]) * S, nh = -(w[0] - q[0]) * S, N = T.D(V(Math.cos(am) * nr, Math.sin(am) * nr, nh)), A = pt(a0, q), B = pt(a1, w); const col = pele(_c.set(Array.isArray(cor) ? cor[j % cor.length] : cor), [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], false, this.r); this._quad(A, pt(a1, q), B, pt(a0, w), N, col); } }
    if (!o.fora) { const R = Math.max(...perfil.map((q) => q[0])), hs2 = perfil.map((q) => q[1]), h0 = Math.min(...hs2), h1 = Math.max(...hs2), hm = (h1 - h0) / 2, c = V(0, 0, (h0 + h1) / 2); this.caixas.push({ c: T.P(c), a: [T.D(V(R, 0, 0)), T.D(V(0, R, 0)), T.D(V(0, 0, hm))] }); } return this;
  }
  rebite(x, y, z, r, h, cor, o = {}) { return this.torno(x, y, z, o.n ?? 6, [[0, 0], [r, 0], [r, h * .5], [r * .55, h], [0, h]], cor, { fora: true, pele: PELE.liso, ...o }); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.k, 3)); g.computeBoundingBox(); return g; }
  malha(mat) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; m.userData.caixas = this.caixas; return m; }
}
export const disco = (r, z0, z1, b = .01) => [[0, z0], [r - b, z0], [r, z0 + b], [r, z1 - b], [r - b, z1], [0, z1]];
export const anel = (r0, r1, z0, z1, b = .008) => [[r0, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0 + b, z1], [r0, z1 - b]];
export const metal = (spec = 0x3a3a3a, shi = 28) => new THREE.MeshPhongMaterial({ vertexColors: true, specular: spec, shininess: shi });

// ---------- marcas ----------
const grupoMarca = (S, prof, cor, opt, w, h) => { const g = new THREE.Group(), mat = opt.mat ?? new THREE.MeshLambertMaterial({ color: cor, emissive: opt.emissive ?? 0, emissiveIntensity: opt.ei ?? 1 }), m = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: prof, bevelEnabled: false, curveSegments: 8 }), mat); m.position.z = -prof / 2; m.castShadow = opt.cast ?? true; m.receiveShadow = opt.recv ?? true; g.add(m); g.userData = { mat, malha: m, w, h }; return g; };
export function marcaRaio(alt, prof, cor, opt = {}) {
  const S = new THREE.Shape(); [[.14, .5], [-.33, -.09], [-.055, -.09], [-.17, -.5], [.33, .12], [.05, .12], [.27, .5]].forEach(([x, y], i) => i ? S.lineTo(x * alt, y * alt) : S.moveTo(x * alt, y * alt)); S.closePath(); return grupoMarca(S, prof, cor, opt, alt * .66, alt);
}
// 8 dentes retos + furo central octogonal: mesmo desenho no peito do avo e dentro do nucleo
export function formaEngrenagem(R, furo = .3) {
  const S = new THREE.Shape(), n = 8, rb = R * .74; let k = 0; const p = (r, a) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; k++ ? S.lineTo(x, y) : S.moveTo(x, y); };
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; p(rb, a - .235); p(R, a - .165); p(R, a + .165); p(rb, a + .235); } S.closePath();
  if (furo) { const H = new THREE.Path(); for (let i = 0; i < 8; i++) { const a = -(i + .5) / 8 * Math.PI * 2, x = Math.cos(a) * R * furo, y = Math.sin(a) * R * furo; i ? H.lineTo(x, y) : H.moveTo(x, y); } H.closePath(); S.holes.push(H); } return S;
}
export function marcaEngrenagem(raio, prof, cor, opt = {}) { return grupoMarca(formaEngrenagem(raio, opt.furo ?? .3), prof, cor, opt, raio * 2, raio * 2); }

// ---------- brasa ----------
// ganho por canal: 0 apagado, .5 laranja fundo, 1 amarelo quase branco (acima de 1 acende o bloom)
export const ganhoBrasa = (k, cor, f = 1) => cor.setRGB(f * (.02 + 2.1 * Math.pow(k, .85)), f * (.006 + 2.1 * Math.pow(k, 1.45)), f * (.003 + 2.1 * Math.pow(k, 2.3)));
export const quente = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
// cor por vertice da engrenagem em brasa: miolo mais claro, pontas e laterais mais vermelhas (da volume)
function pintaQuente(g, R) { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)) / R, f = n.getZ(i) > .5 ? 1 : .22, q = clamp(1.22 - r * .6); a.set([f * q, f * .52 * q ** 3.2, f * .2 * q ** 5], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

// ---------- tampa: soltura, queda, quique e assentamento ----------
export const TAMPA = { r: .185, h: .025, cy: .31, cz: .165, bate: .42, ua: .17, ta: 1.0, g: 10.5, zmax: .022 };
const VT = (() => { const L = [], R = TAMPA.r / Math.cos(Math.PI / 8); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; for (const z of [-TAMPA.h - .006, TAMPA.h]) L.push(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, z)); } for (const [x, y] of [[.14, .5], [.27, .5], [-.33, -.09], [-.17, -.5], [.33, .12]]) L.push(new THREE.Vector3(x * .25, y * .25, TAMPA.h + TAMPA.zmax)); return L; })();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v = new THREE.Vector3(), EX = new THREE.Vector3(1, 0, 0), EY = new THREE.Vector3(0, 1, 0), EZ = new THREE.Vector3(0, 0, 1);
const baixo = (q) => { let m = 9; for (const v of VT) m = Math.min(m, _v.copy(v).applyQuaternion(q).y); return m; };
// u = segundos desde a soltura; devolve centro (no espaco do nucleo) e quaternion
export function tampaEm(u, chao = 0, P = new THREE.Vector3(), Q = new THREE.Quaternion()) {
  const { r, h, cy, cz, bate, ua, ta, g: g0 } = TAMPA, piso = -chao, T = bate - ua, w = 2 * ta / ua, yd = cy - r, zd = cz + h; u = Math.max(0, u);
  const quat = (th, yaw, ro) => Q.copy(_q1.setFromAxisAngle(EY, yaw)).multiply(_q2.setFromAxisAngle(EZ, ro)).multiply(_q3.setFromAxisAngle(EX, th));
  // fase A: tomba girando na aresta de baixo da frente (a trava de cima abriu)
  const A = (th) => [yd + r * Math.cos(th) + h * Math.sin(th), zd + r * Math.sin(th) - h * Math.cos(th)], [ya, za] = A(ta), vy = w * (-r * Math.sin(ta) + h * Math.cos(ta)), vz = w * (r * Math.cos(ta) + h * Math.sin(ta)), av = .68 * vz, zv = (s) => av * s + (vz - av) * .05 * (1 - Math.exp(-s / .05)), th1 = ta + w * T, giro = (x) => .3 * sm(ua, .95, x), dx = (x) => .07 * sm(ua, .9, x);
  quat(th1, giro(bate), 0); const y1 = piso - baixo(Q), dv = Math.max(.15, (y1 - ya - vy * T + g0 * T * T / 2) / (T + ua / 2)), g = 2 * (ya + dv * ua / 2 + (vy + dv) * T - y1) / (T * T); // impulso da mola (ou gravidade, se o chao for fundo) para bater EXATAMENTE em u = .42
  if (u <= ua) { const th = ta * (u / ua) ** 2, [y, z] = A(th); quat(th, 0, 0); return { P: P.set(0, y + dv * u * u / (2 * ua), z), Q, th }; }
  if (u <= bate) { const s = u - ua, th = ta + w * s; quat(th, giro(u), 0); return { P: P.set(dx(u), Math.max(ya + dv * ua / 2 + (vy + dv) * s - g * s * s / 2, piso - baixo(Q)), za + zv(s)), Q, th }; }
  // depois do baque: dois quiques, bamboleio de moeda e repouso com o raio para cima (th = 270 graus)
  const v = u - bate, W = 13.2, f = 1 - sm(.62, 1.15, v), d0 = th1 - Math.PI * 1.5, th = Math.PI * 1.5 + f * Math.exp(-4.6 * v) * (d0 * Math.cos(W * v) + .16 * Math.sin(W * v)), ro = f * .3 * Math.exp(-4.2 * v) * Math.sin(W * v), hop = (a, b, H) => v > a && v < b ? 4 * H * (v - a) * (b - v) / ((b - a) ** 2) : 0;
  quat(th, giro(u), ro); return { P: P.set(dx(u), piso - baixo(Q) + hop(0, .25, .12) + hop(.25, .4, .035) + hop(.4, .48, .01), za + zv(T) + av * .7 * (1 - Math.exp(-6.5 * v)) / 6.5), Q, th };
}

// boina e bigode: a marca do avo nao tem letra nenhuma (11 x 9 cubinhos)
export const MARCA_AVO = ['...#####...', '..#######..', '.#########.', '###########', '...........', '..###.###..', '.#########.', '###.###.###', '##...#...##'];
// ---------- aparelho ----------
const AC = 0x3d4450, AC2 = 0x2a2f39, COB = 0xb8652f, LAT = 0xd09a3e, PRE = 0x14161b;
export function makeNucleo({ luz: comLuz = true } = {}) {
  const root = new THREE.Group(), CY = TAMPA.cy, mm = metal(0x5a6070, 34); root.name = 'nucleo';
  const L = new Lote(41, { pele: PELE.escuro, s: .042, b: .008 }), cantos = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  L.torno(0, CY, 0, 8, anel(.203, .25, -.15, .13, .014), AC); L.torno(0, CY, 0, 8, disco(.236, -.17, -.02, .012), AC2); // casco e fundo
  L.torno(0, CY, 0, 8, anel(.2, .247, .125, .17, .009), LAT, { pele: PELE.gasto }); // aro de latao
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, R = .2405; L.rebite(Math.cos(a) * R, CY + Math.sin(a) * R, .17, .0125, .012, 0x7d828c); L.cubo(Math.cos(a) * R, CY + Math.sin(a) * R, .1822, .017, .004, .003, PRE, { r: [0, 0, a * 1.7], b: 0, s: 0, fora: true }); }
  for (const [sx, sy] of cantos) { // blocos de canto com parafusao e canos de cobre
    L.cubo(sx * .208, CY + sy * .19, -.02, .1, .115, .24, AC2); L.cubo(sx * .208, CY + sy * .19, .104, .082, .097, .012, AC, { b: .004 }); if (sx > 0 || sy < 0) { L.torno(sx * .212, CY + sy * .195, .11, 6, disco(.027, 0, .024, .005), 0x8b9099, { pele: PELE.liso }); L.torno(sx * .212, CY + sy * .195, .134, 6, disco(.012, 0, .006, .002), PRE, { pele: PELE.liso, fora: true }); }
  }
  for (const s of [1, -1]) { // alcas laterais: face de fora em x = +-.33
    L.cubo(s * .305, CY, 0, .05, .3, .07, 0x7c2f22, { b: .012 }); for (const y of [-.13, .13]) L.cubo(s * .278, CY + y, 0, .1, .045, .085, 0x767c88); for (let i = -2; i <= 2; i++) L.cubo(s * .305, CY + i * .036, 0, .054, .01, .076, 0x4f1b13, { b: .002, s: 0, fora: true });
    L.torno(s * .236, CY, .085, 8, disco(.017, -.14, .14, .004), COB, { eixo: 'y' }); for (const y of [-.1, 0, .1]) L.torno(s * .236, CY + y, .085, 8, disco(.023, -.012, .012, .004), LAT, { eixo: 'y', fora: true });
    L.cubo(s * .17, .032, 0, .15, .064, .3, AC2); L.cubo(s * .17, .008, 0, .17, .016, .32, PRE, { b: .004 }); L.rebite(s * .17, .036, .15, .014, .01, LAT);
    for (let i = 0; i < 4; i++) L.cubo(s * .2475, CY, -.125 + i * .037, .02, .17, .014, AC, { b: .003, fora: true });
  }
  for (let i = -3; i <= 3; i++) L.cubo(i * .032, .583, -.085, .012, .052, .13, i % 2 ? AC : 0x565e6c, { b: .003 }); L.cubo(0, .562, -.02, .26, .012, .28, AC2, { b: .003 }); // aletas no topo
  for (const s of [1, -1]) L.torno(s * .115, .592, .07, 8, disco(.03, -.018, .018, .005), COB, { eixo: 'x' }); L.torno(0, CY, -.17, 8, anel(.09, .15, 0, .014, .005), COB, { sinal: -1 }); for (let i = 0; i < 6; i++) L.cubo(0, CY - .06 + i * .024, -.182, .15, .009, .008, PRE, { b: 0, fora: true });
  const corpo = L.malha(mm); root.add(corpo);
  // manometro no canto de cima (lado -x): ponteiro sobe com a brasa
  const mano = new THREE.Group(); mano.position.set(-.212, CY + .195, .112); const LM = new Lote(5, { b: 0 }); LM.torno(0, 0, 0, 12, anel(.031, .04, 0, .02, .004), LAT); LM.torno(0, 0, 0, 12, disco(.033, 0, .009, .001), 0xf2ead2); for (let i = 0; i < 5; i++) { const a = 3.8 - i * 1.1; LM.cubo(Math.cos(a) * .025, Math.sin(a) * .025, .0105, .008, .0035, .003, i > 2 ? 0xd2301e : PRE, { r: [0, 0, a], fora: true }); } mano.add(LM.malha(new THREE.MeshLambertMaterial({ vertexColors: true })));
  const pont = new THREE.Group(); pont.position.z = .0135; const LP = new Lote(6, { b: 0 }); LP.cubo(.011, 0, 0, .026, .005, .003, 0xd2301e, { fora: true }); LP.torno(0, 0, 0, 6, disco(.005, 0, .004, .001), PRE, { fora: true }); pont.add(LP.malha(new THREE.MeshLambertMaterial({ vertexColors: true }))); mano.add(pont); root.add(mano);
  // luz que vaza: anel atras da tampa, frestas laterais entre as aletas, tubo de vidro no topo
  const mf = quente(), LF = new Lote(7, { b: 0 }), Q1 = new THREE.Color(1, .2, .015), Q2 = new THREE.Color(.42, .045, .003), Q3 = new THREE.Color(.24, .016, .001); LF.torno(0, CY, 0, 8, anel(.168, .2045, .03, .05, .002), Q1); for (const s of [1, -1]) for (let i = 0; i < 3; i++) LF.cubo(s * .2465, CY, -.1065 + i * .037, .014, .14, .02, Q1); LF.torno(0, .592, .07, 8, disco(.019, -.1, .1, .001), Q1, { eixo: 'x' }); const frestas = LF.malha(mf); frestas.castShadow = frestas.receiveShadow = false; root.add(frestas);
  // fundo da camara: discos de calor, do vermelho escuro ao miolo laranja
  const mb = quente(), LB = new Lote(8, { b: 0 }); LB.torno(0, CY, 0, 16, disco(.2, -.018, 0, .001), new THREE.Color(.075, .005, .0005)); LB.torno(0, CY, 0, 16, anel(.128, .15, 0, .008, .002), Q3); LB.torno(0, CY, 0, 12, disco(.1, 0, .012, .002), Q2); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; LB.cubo(Math.cos(a) * .172, CY + Math.sin(a) * .172, .004, .03, .012, .012, i % 2 ? Q3 : Q2, { r: [0, 0, a] }); } const fundo = LB.malha(mb); fundo.castShadow = false; root.add(fundo);
  // engrenagem em brasa: aro claro, sulco escuro, parafusos e eixo de metal
  const engr = new THREE.Group(); engr.position.set(0, CY, .07); engr.name = 'engrenagem'; const me = quente(), Re = .164, ge = pintaQuente(new THREE.ExtrudeGeometry(formaEngrenagem(Re), { depth: .05, bevelEnabled: false }), Re), eg = new THREE.Mesh(ge, me); eg.position.z = -.025; engr.add(eg);
  const LE = new Lote(9, { b: 0 }); LE.torno(0, 0, .025, 16, anel(Re * .60, Re * .645, 0, .006, .001), new THREE.Color(.62, .1, .006)); LE.torno(0, 0, .025, 8, anel(Re * .3, Re * .42, 0, .012, .003), new THREE.Color(1, .66, .34)); const re = LE.malha(me); re.castShadow = false; engr.add(re);
  const LX = new Lote(10, { pele: PELE.escuro, b: .003 }); LX.torno(0, 0, 0, 8, disco(Re * .27, -.05, .04, .006), 0x4a3a34); LX.torno(0, 0, .04, 6, disco(Re * .15, 0, .014, .004), 0x8b7a66); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; LX.rebite(Math.cos(a) * Re * .52, Math.sin(a) * Re * .52, .025, .0085, .009, 0x5a2413); } engr.add(LX.malha(metal(0x553322, 20))); root.add(engr);
  // marca do avo: placa parada no eixo com boina e bigode, SEM letra; acende so quando a cena manda
  const marca = new THREE.Group(); marca.name = 'marca'; marca.position.set(0, CY, 0); const LP2 = new Lote(15, { pele: PELE.escuro, b: .002 }); LP2.torno(0, 0, 0, 8, disco(.094, .098, .1255, .004), 0x2c2420); LP2.torno(0, 0, 0, 8, anel(.08, .094, .1255, .1285, .001), LAT); marca.add(LP2.malha(metal(0x553322, 20))); const mz = quente(), LZ = new Lote(16, { b: 0 }), PX = .0136; MARCA_AVO.forEach((l, r) => [...l].forEach((c, i) => c === '#' && LZ.cubo((i - 5) * PX, (4 - r) * PX, .1295, PX * 1.02, PX * 1.02, .008, 0xffffff, { fora: true }))); const gz = LZ.malha(mz); gz.castShadow = gz.receiveShadow = false; marca.add(gz); root.add(marca);
  // tampa octogonal: chapa escura com aro, RAIO amarelo na frente e calor nas costas
  const tampa = new THREE.Group(); tampa.name = 'tampa'; const { r, h } = TAMPA, LT = new Lote(12, { pele: PELE.escuro, s: .03, b: .003 }); LT.torno(0, 0, 0, 8, [[0, -h], [r - .01, -h], [r, -h + .01], [r, h - .01], [r - .01, h], [r - .034, h], [r - .042, h - .009], [0, h - .009]], [AC2, 0x9aa2b0, 0x7d8592, 0x9aa2b0, 0x8790a0, AC2, 0x4a5262, AC]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; LT.rebite(Math.cos(a) * .172, Math.sin(a) * .172, h, .0095, .007, LAT); LT.cubo(Math.cos(a - .39) * .128, Math.sin(a - .39) * .128, h - .008, .028, .004, .003, AC2, { r: [0, 0, a - .39], fora: true }); }
  for (const [x, y, a, l] of [[-.1, .1, .7, .05], [.09, -.1, .5, .06], [.115, -.075, .6, .03], [-.11, -.05, -.4, .035]]) LT.cubo(x, y, h - .008, l, .0035, .003, 0xaab2c0, { r: [0, 0, a], fora: true });
  const chapa = LT.malha(mm); tampa.add(chapa); const mt = quente(), LQ = new Lote(13, { b: 0 }); LQ.torno(0, 0, -h, 8, anel(.055, .1, 0, .004, .001), new THREE.Color(.62, .07, .004), { sinal: -1 }); LQ.torno(0, 0, -h, 8, anel(.115, .15, 0, .004, .001), Q3, { sinal: -1 }); LQ.torno(0, 0, -h, 8, disco(.04, 0, .006, .002), Q1, { sinal: -1 }); const costas = LQ.malha(mt); costas.castShadow = false; tampa.add(costas);
  const raio = marcaRaio(.25, .03, 0xffc81e, { emissive: 0xff9d00, ei: .55 }); raio.position.z = h + .007; tampa.add(raio); root.add(tampa);
  const pegaE = new THREE.Object3D(), pegaD = new THREE.Object3D(); pegaE.position.set(.33, CY, 0); pegaD.position.set(-.33, CY, 0); root.add(pegaE, pegaD);
  const luz = comLuz ? new THREE.PointLight(0xff7a24, 0, 5, 2) : null; if (luz) { luz.position.set(0, CY + .02, .42); root.add(luz); }
  const N = { root, corpo, tampa, engr, marca, pegaE, pegaD, chao: 0, luz, raio, caixas: L.caixas };
  N.set = ({ t = 0, brasa = 1, tampa: u = null, tremor = 0, z: kz = 0 } = {}) => { N.brasa = brasa; N.kz = kz; ganhoBrasa(.02 + .03 * brasa * (1 - kz) + .6 * kz * (1 + .05 * Math.sin(t * 17)), mz.color, .9); marca.scale.setScalar(1 + .1 * kz * Math.max(0, Math.sin(t * 9)));
    const pul = brasa * (1 + .035 * Math.sin(t * 9.1) + .025 * Math.sin(t * 23.3 + 1)), ab = u === null ? 0 : sm(0, .2, u); engr.rotation.z = -t * 1.1; pont.rotation.z = 3.8 - clamp(brasa) * 4.2 - .05 * Math.sin(t * 31) * brasa;
    ganhoBrasa(pul, me.color, .92); ganhoBrasa(pul * .95, mb.color, .8); ganhoBrasa(pul, mf.color, .6 + .4 * tremor * (1 - ab) - .47 * ab); ganhoBrasa(pul * (u === null ? .8 : .8 * Math.exp(-Math.max(0, u - .3) * .9)), mt.color, .8);
    if (u === null) { const k = tremor, bat = Math.abs(Math.sin(t * 47)), a = .055 * k * bat; tampa.position.set(.0035 * k * Math.sin(t * 83), TAMPA.cy + .003 * k * Math.sin(t * 71 + 1), TAMPA.cz + .185 * Math.sin(a)); tampa.quaternion.setFromEuler(_e.set(a, .02 * k * Math.sin(t * 61), .03 * k * Math.sin(t * 53 + 2))); } else tampaEm(u, N.chao, tampa.position, tampa.quaternion);
    raio.userData.mat.emissiveIntensity = .55 + .5 * tremor * brasa; if (luz) { luz.intensity = pul * (.12 + .12 * tremor * (1 - ab) + .3 * ab); luz.position.z = .42; } return N;
  };
  N.set({ t: 0, brasa: 0 }); return N;
}

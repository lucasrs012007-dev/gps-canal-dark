// Biblioteca voxel P1 (copia da v3 aprovada + algarismos, C cedilha e A til): construtor de cubos, fonte 3D de cubos, cenario e o Zeca articulado.
// Tudo e geometria 3D (BoxGeometry + MeshLambertMaterial) com castShadow/receiveShadow.
import * as THREE from 'three';

export const GEO = new THREE.BoxGeometry(1, 1, 1);
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const outBack = (k) => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

// cubo avulso (pecas animadas); y e a BASE do cubo
export function vox(w, h, d, color, x = 0, y = 0, z = 0, opt = {}) {
  const m = new THREE.Mesh(GEO, new THREE.MeshLambertMaterial({ color, emissive: opt.emissive ?? 0, emissiveIntensity: opt.ei ?? 1 }));
  m.scale.set(w, h, d); m.position.set(x, y + h / 2, z);
  m.castShadow = opt.cast ?? true; m.receiveShadow = opt.recv ?? true;
  return m;
}

// construtor em lote: junta cubos estaticos em um InstancedMesh
export class VB {
  constructor(seed = 1) { this.L = []; this.r = rng(seed); this.ox = 0; this.oy = 0; this.oz = 0; this.rot = 0; }
  at(x, y, z, rot = 0) { this.ox = x; this.oy = y; this.oz = z; this.rot = rot; return this; }
  box(x, y, z, w, h, d, c, j = 0.05) {
    const s = Math.round(Math.sin(this.rot)), k = Math.round(Math.cos(this.rot));
    const col = new THREE.Color(c); const f = 1 + (this.r() - 0.5) * 2 * j; col.multiplyScalar(f);
    const sw = Math.abs(s) ? d : w, sd = Math.abs(s) ? w : d;
    this.L.push([this.ox + x * k + z * s, this.oy + y + h / 2, this.oz - x * s + z * k, sw, h, sd, col]); return this;
  }
  build(opt = {}) {
    const m = new THREE.InstancedMesh(GEO, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: opt.emissive ?? 0 }), this.L.length);
    const M = new THREE.Matrix4();
    this.L.forEach((b, i) => { M.makeScale(b[3], b[4], b[5]); M.setPosition(b[0], b[1], b[2]); m.setMatrixAt(i, M); m.setColorAt(i, b[6]); });
    m.castShadow = opt.cast ?? true; m.receiveShadow = opt.recv ?? true; m.frustumCulled = false; return m;
  }
}

// ---------- fonte voxel 5x7 (desenho proprio) ----------
const F = {
  A: '01110100011000111111100011000110001', C: '01111100001000010000100001000001111', D: '11110100011000110001100011000111110',
  E: '11111100001000011110100001000011111', G: '01111100001000010011100011000101111', H: '10001100011000111111100011000110001',
  I: '11111001000010000100001000010011111', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001',
  N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000',
  R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100110010001000011111',
  0: '01110100011001110101110011000101110', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '01110100001000011110100011000101110',
  7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010000101110', V: '10001100011000110001100010101000100',
  '!': '00100001000010000100001000000000100', '?': '01110100010000100110001000000000100',
};
const ACENTO = { 'Ó': ['O', [[3, 8.6], [2, 7.7]]], 'Ã': ['A', [[.4, 7.9], [1.4, 8.7], [2.4, 8.1], [3.4, 8.9]]], 'Ç': ['C', [[2.4, -1], [1.6, -1.9]]] };
export function voxText(str, px, color, depth = 1.2, opt = {}) {
  const cells = []; let cx = 0;
  for (const ch0 of str) {
    if (ch0 === ' ') { cx += 3; continue; }
    const ac = ACENTO[ch0]; const g = F[ac ? ac[0] : ch0]; if (!g) throw new Error('glifo ausente: ' + ch0);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r * 5 + c] === '1') cells.push([cx + c, 6 - r]);
    if (ac) for (const [x, y] of ac[1]) cells.push([cx + x, y]);
    cx += 6;
  }
  const w = (cx - 1) * px, h = 7 * px; const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, emissive: opt.emissive ?? color, emissiveIntensity: opt.ei ?? 0.35 });
  const im = new THREE.InstancedMesh(GEO, mat, cells.length); const M = new THREE.Matrix4();
  cells.forEach((c, i) => { M.makeScale(px * 1.0, px * 1.0, px * depth); M.setPosition((c[0] + 0.5) * px - w / 2, (c[1] + 0.5) * px - h / 2, 0); im.setMatrixAt(i, M); });
  im.castShadow = true; im.receiveShadow = false; im.frustumCulled = false; g.add(im); g.userData = { w, h, mat }; return g;
}
const ICON = {
  balao: ['0111110', '1111111', '1010101', '1111111', '0111110', '0110000', '0100000'], mais: ['0011100', '0011100', '1111111', '1111111', '1111111', '0011100', '0011100'],
  seta: ['0001000', '0001100', '1111110', '1111111', '1111110', '0001100', '0001000'], coracao: ['0110110', '1111111', '1111111', '1111111', '0111110', '0011100', '0001000'],
};
export function voxIcon(name, px, color) {
  const g = new THREE.Group(), cells = []; ICON[name].forEach((row, r) => [...row].forEach((v, c) => v === '1' && cells.push([c - 3, 3 - r])));
  const mat = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.35 }); const im = new THREE.InstancedMesh(GEO, mat, cells.length); const M = new THREE.Matrix4();
  cells.forEach((c, i) => { M.makeScale(px, px, px * 1.2); M.setPosition(c[0] * px, c[1] * px, 0); im.setMatrixAt(i, M); }); im.castShadow = true; im.frustumCulled = false; g.add(im); g.userData.mat = mat; return g;
}

// ---------- pecas de cenario ----------
export function house(b, x, z, rot, wall, roof, w = 8, h = 6, d = 6, s = 0.5) {
  b.at(x, 0, z, rot);
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) {
    if (i && i < w - 1 && k && k < d - 1) continue;
    b.box((i - w / 2 + .5) * s, j * s, (k - d / 2 + .5) * s, s, s, s, wall, .07);
  }
  const fz = d / 2 * s;
  b.box(0, 0, fz, .8, 1.5, .14, 0x7a4a2a, 0); b.box(.24, .7, fz + .09, .1, .1, .08, 0xffd84a, 0); b.box(0, 0, fz + .3, 1.2, .16, .6, 0xcfd3d8, 0);
  for (const wx of [-w * s * .32, w * s * .32]) {
    b.box(wx, 1.0, fz, .92, .92, .12, 0xffffff, 0); b.box(wx, 1.08, fz + .04, .76, .76, .12, 0x8fdcff, 0); b.box(wx, 1.08, fz + .08, .08, .76, .1, 0xffffff, 0); b.box(wx, 1.42, fz + .08, .76, .08, .1, 0xffffff, 0);
    b.box(wx, .82, fz + .16, .98, .18, .26, 0xb5653a, 0); for (let q = -1; q < 2; q++) b.box(wx + q * .28, 1.0, fz + .18, .16, .16, .16, [0xff5d73, 0xffd84a, 0xff8fd0][q + 1], 0);
  }
  if (h > 6) for (const wx of [-w * s * .3, 0, w * s * .3]) { b.box(wx, 2.3, fz, .74, .7, .1, 0xffffff, 0); b.box(wx, 2.37, fz + .04, .58, .56, .1, 0x8fdcff, 0); }
  let rw = w + 1.4, rd = d + 1.4, y = h * s; while (rd > .8 && rw > .8) { b.box(0, y, 0, rw * s, .36, rd * s, roof, .08); y += .36; rw -= 1.5; rd -= 1.5; }
  b.box(w * s * .28, h * s + .3, -d * s * .1, .5, 1.5, .5, 0x9c4a3a, 0); b.at(0, 0, 0, 0);
}
export function tree(b, x, z, h = 1.6, c = 0x4fae3c) {
  for (let i = 0; i < h / .4; i++) b.box(x, i * .4, z, .42, .4, .42, 0x8a5a34, .1);
  const s = .55; for (let i = -2; i <= 2; i++) for (let j = 0; j < 4; j++) for (let k = -2; k <= 2; k++) {
    const e = Math.abs(i) + Math.abs(k) + (j === 0 || j === 3 ? 1.2 : 0); if (e > 3.2 || (Math.abs(i) < 2 && Math.abs(k) < 2 && j && j < 3)) continue; if (b.r() < .06) continue;
    b.box(x + i * s, h + j * s - .1, z + k * s, s, s, s, c, .14);
  }
}
export function flower(b, x, z, c) { b.box(x, 0, z, .07, .26, .07, 0x3f9a35, 0); b.box(x, .26, z, .2, .14, .2, c, 0); }
export function woodPole(b, x, z, h = 6) {
  b.box(x, 0, z, .62, .18, .62, 0x9aa0a8, 0);
  for (let y = .18; y < h; y += .42) b.box(x, y, z, .36, .42, .36, 0x9b6a3c, .1);
  b.box(x, h - .5, z, 2.0, .2, .2, 0x7d5230, 0); for (const q of [-.85, -.4, .4, .85]) b.box(x + q, h - .3, z, .13, .22, .13, 0xdfe6ec, 0);
  b.box(x, 2.75, z, .4, .1, .4, 0xffd23f, 0); b.box(x, 2.95, z, .4, .1, .4, 0xffd23f, 0);
}
export function clouds(seed, n, R0, R1, y0, y1) {
  const b = new VB(seed); const r = b.r;
  for (let i = 0; i < n; i++) { const a = (i + r() * .7) / n * Math.PI * 2, R = lerp(R0, R1, r()), y = lerp(y0, y1, r()), X = Math.cos(a) * R, Z = Math.sin(a) * R;
    for (let q = 0; q < 9; q++) { const s = .9 + r() * 1.3; b.box(X + (r() - .5) * 5.5, y + (r() - .3) * 1.1, Z + (r() - .5) * 3, s * 1.5, s, s * 1.2, 0xffffff, .02); } }
  return b.build({ cast: false, recv: false, emissive: 0x4a5560 });
}
export function hills(seed, c1, c2, R = 34, base = 0) {
  const b = new VB(seed), r = b.r;
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, h = 3 + 4.5 * Math.abs(Math.sin(a * 3 + seed)) + r() * 2.5; b.box(Math.cos(a) * R, base, Math.sin(a) * R, 4, h, 4, c1, .08); }
  for (let i = 0; i < 60; i++) { const a = (i + .5) / 60 * Math.PI * 2, h = 6 + 7 * Math.abs(Math.sin(a * 2 + seed * 2)) + r() * 3; b.box(Math.cos(a) * (R + 8), base, Math.sin(a) * (R + 8), 5, h, 5, c2, .06); }
  return b.build({ cast: false });
}
export function sky(top, bot) {
  const g = new THREE.SphereGeometry(90, 24, 14), n = g.attributes.position.count, col = new Float32Array(n * 3), a = new THREE.Color(top), b = new THREE.Color(bot), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const k = clamp((g.attributes.position.getY(i) / 90 + .05) * 1.7); c.copy(b).lerp(a, k); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })); return m;
}
export function arrow3D(color, len = 2.4) {
  const g = new THREE.Group(); const E = { emissive: color, ei: .35 };
  for (let i = 0; i < Math.round(len / .4); i++) g.add(vox(.7, .22, .36, color, 0, 0, i * .4, E));
  for (let r = 0; r < 4; r++) g.add(vox(1.9 - r * .5, .22, .36, color, 0, 0, len + r * .36, E)); return g;
}
export function star(color = 0xffd21f, s = .1) { const g = new THREE.Group(); const E = { emissive: color, ei: .6, recv: false }; for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.add(vox(s, s, s, color, x * s, y * s - s / 2, 0, E)); return g; }
export function bird(color) { const g = new THREE.Group(); g.add(vox(.16, .14, .22, color, 0, -.07, 0)); g.add(vox(.13, .12, .12, color, 0, .04, .12)); g.add(vox(.06, .04, .08, 0xff9a1f, 0, .06, .21)); const w1 = vox(.18, .03, .12, 0xffffff, .16, 0, 0), w2 = vox(.18, .03, .12, 0xffffff, -.16, 0, 0); g.add(w1, w2); g.userData = { w1, w2 }; return g; }

// letra Z de cantos vivos (barras cheias + diagonal grossa): nao se confunde com 2 nem com ?
export function zMark(w, h, t, d, color) {
  const x = w / 2, y = h / 2, k = t * 1.35, S = new THREE.Shape();
  [[-x, y], [x, y], [x, y - t], [-x + k, -y + t], [x, -y + t], [x, -y], [-x, -y], [-x, -y + t], [x - k, y - t], [-x, y - t]].forEach(([a, b], i) => i ? S.lineTo(a, b) : S.moveTo(a, b)); S.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color })); m.castShadow = m.receiveShadow = true; return m;
}
// ---------- colisao exata (SAT) entre pecas do Zeca e caixas alinhadas do mundo ----------
const _v = new THREE.Vector3(), _bb = new THREE.Vector3();
export function solid(m) { // paralelepipedo da malha no mundo: centro + 3 semi-arestas
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, e = m.matrixWorld.elements; b.getSize(_bb).multiplyScalar(.5); b.getCenter(_v).applyMatrix4(m.matrixWorld);
  return { c: _v.toArray(), a: [[e[0] * _bb.x, e[1] * _bb.x, e[2] * _bb.x], [e[4] * _bb.y, e[5] * _bb.y, e[6] * _bb.y], [e[8] * _bb.z, e[9] * _bb.z, e[10] * _bb.z]] };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const EX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// quanto A precisa andar em -dir (0=x, 2=z) para encostar em B; <= 0 = nao se tocam. dir null = profundidade minima
export function pen(A, B, dir = 2) {
  const ax = [...EX, cross(A.a[1], A.a[2]), cross(A.a[2], A.a[0]), cross(A.a[0], A.a[1])]; for (const e of A.a) for (const x of EX) ax.push(cross(e, x)); let best = Infinity; const d = [0, 1, 2].map((i) => B.c[i] - A.c[i]);
  for (let L of ax) { const n = Math.hypot(...L); if (n < 1e-7) continue; L = L.map((v) => v / n); const r = Math.abs(dot(A.a[0], L)) + Math.abs(dot(A.a[1], L)) + Math.abs(dot(A.a[2], L)) + Math.abs(L[0]) * B.h[0] + Math.abs(L[1]) * B.h[1] + Math.abs(L[2]) * B.h[2]; const g = dot(d, L);
    if (dir === null) { best = Math.min(best, r - Math.abs(g)); continue; } const s = Math.sign(L[dir]) || 1; if (Math.abs(L[dir]) < 1e-5) { if (Math.abs(g) >= r) return -Infinity; continue; } best = Math.min(best, (r - g * s) / Math.abs(L[dir])); }
  return best;
}
export const boxAt = (x, y, z, w, h, d) => ({ c: [x, y + h / 2, z], h: [w / 2, h / 2, d / 2] });
export const meshes = (o) => { const L = []; o.traverseVisible((m) => m.isMesh && L.push(m)); return L; };
export const spring = (u, f = 14, d = 6) => u <= 0 ? 0 : 1 - Math.exp(-d * u) * Math.cos(f * u); // chega com overshoot e assenta

// ---------- Zeca voxel (personagem original do canal) ----------
const SK = 0xf2b27a, SK2 = 0xe39a62, YL = 0xffc91f, BL = 0x2f6fde, BL2 = 0x2558b5, RD = 0xe5262f, WH = 0xffffff, HR = 0x5b3320;
export function makeZeca() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const piv = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const hip = piv(body, 0, .78, 0);
  const torso = piv(hip, 0, 0, 0);
  torso.add(vox(.62, .16, .38, BL, 0, 0, 0), vox(.66, .58, .42, YL, 0, .14, 0), vox(.68, .07, .44, 0xffe27a, 0, .2, 0), vox(.3, .08, .3, SK2, 0, .7, 0));
  const zc = zMark(.36, .32, .085, .03, RD); zc.position.set(0, .49, .205); torso.add(zc); // Z do peito
  const arm = (sx) => { const s = piv(torso, sx * .43, .66, 0); s.add(vox(.22, .3, .24, YL, 0, -.26, 0), vox(.17, .12, .18, SK, 0, -.36, 0)); const e = piv(s, 0, -.36, 0); e.add(vox(.17, .24, .18, SK, 0, -.24, 0)); const h = piv(e, 0, -.24, 0); h.add(vox(.21, .17, .21, SK, 0, -.16, 0), vox(.07, .1, .08, SK2, -sx * .12, -.1, .05)); const fi = vox(.08, .2, .08, SK, 0, -.34, .02); fi.visible = false; h.add(fi); return { s, e, h, fi }; };
  const leg = (sx) => { const s = piv(hip, sx * .17, .02, 0); s.add(vox(.27, .38, .31, BL, 0, -.36, 0)); const k = piv(s, 0, -.36, 0); k.add(vox(.25, .28, .29, BL2, 0, -.27, 0)); const f = piv(k, 0, -.27, 0); f.add(vox(.29, .1, .44, WH, 0, -.09, .06), vox(.27, .07, .28, WH, 0, 0, -.01), vox(.3, .05, .46, RD, 0, -.15, .06), vox(.18, .03, .06, 0xb9c4d0, 0, .03, .16)); return { s, k, f }; };
  const aL = arm(1), aR = arm(-1), lL = leg(1), lR = leg(-1);
  const head = piv(torso, 0, .78, 0);
  head.add(vox(.8, .74, .74, SK, 0, 0, 0), vox(.84, .34, .4, HR, 0, .3, -.2), vox(.84, .3, .1, HR, 0, .12, -.36), vox(.09, .2, .18, SK2, .43, .26, 0), vox(.09, .2, .18, SK2, -.43, .26, 0), vox(.06, .2, .12, HR, .41, .42, .12), vox(.06, .2, .12, HR, -.41, .42, .12));
  const nose = vox(.14, .12, .12, SK2, 0, .28, .41); head.add(nose);
  head.add(vox(.13, .07, .02, 0xff8f7a, .28, .19, .372), vox(.13, .07, .02, 0xff8f7a, -.28, .19, .372));
  // bone: copa amassavel (faixa + topo) e aba em 2 segmentos com dobradica
  const cap = piv(head, 0, .64, 0), band = piv(cap, 0, 0, 0), top = piv(cap, 0, .16, 0), brim = piv(band, 0, .035, .4), brim2 = piv(brim, 0, 0, .16);
  band.add(vox(.88, .16, .84, RD, 0, 0, -.01)); top.add(vox(.78, .14, .74, RD, 0, 0, -.03), vox(.14, .06, .14, 0xb81820, 0, .14, -.03)); const bad = vox(.36, .29, .03, WH, 0, .045, .418); const zb = zMark(.23, .18, .046, .02, RD); zb.position.set(0, .2, .432); band.add(bad, zb);
  brim.add(vox(.8, .06, .17, 0xb81820, 0, -.03, .08)); brim2.add(vox(.76, .055, .16, 0xc41d26, 0, -.0275, .08));
  const eye = (sx) => { const g = piv(head, sx * .19, .43, .375); const w = vox(.22, .22, .03, WH, 0, -.11, 0, { emissive: 0xffffff, ei: .38 }), p = vox(.1, .13, .03, 0x1c1410, 0, -.065, .02), gl = vox(.035, .04, .02, WH, .025, .015, .04), lid = vox(.24, .24, .05, SK, 0, -.12, .012); const x1 = vox(.26, .06, .04, 0x1c1410, 0, -.03, .02), x2 = x1.clone(); x1.rotation.z = .78; x2.rotation.z = -.78; x1.position.y = x2.position.y = 0; g.add(w, p, gl, lid, x1, x2); return { g, w, p, gl, lid, x1, x2 }; };
  const eL = eye(1), eR = eye(-1);
  const bL = vox(.24, .055, .06, HR, .19, .57, .385), bR = vox(.24, .055, .06, HR, -.19, .57, .385); head.add(bL, bR);
  const mouth = new THREE.Group(); mouth.position.set(0, .12, .375); head.add(mouth); const mIn = vox(1, 1, .03, 0x6b1420, 0, -.5, 0), mT = vox(1, 1, .02, WH, 0, 0, .012), mTg = vox(1, 1, .02, 0xff6b7d, 0, 0, .012); mouth.add(mIn, mT, mTg);
  const cL = vox(.06, .06, .03, 0x6b1420, 0, 0, 0), cR = cL.clone(); mouth.add(cL, cR);
  const bip = vox(.16, .14, .16, 0xff8a00, 0, 1.0, -.03, { emissive: 0xff7a00, ei: 1 }); bip.visible = false; head.add(bip);
  const Z = { root, body, hip, torso, head, aL, aR, lL, lR, bip, mouth, cap, band, top, brim, brim2, nose, bad };
  for (const [n, o] of Object.entries({ quadril: hip, tronco: torso, cabeca: head, bracoE: aL.s, antebracoE: aL.e, maoE: aL.h, bracoD: aR.s, antebracoD: aR.e, maoD: aR.h, coxaE: lL.s, canelaE: lL.k, peE: lL.f, coxaD: lR.s, canelaD: lR.k, peD: lR.f })) o.name = n;
  Z.reset = () => { root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); for (const g of [body, hip, torso, head, aL.s, aL.e, aL.h, aR.s, aR.e, aR.h, lL.s, lL.k, lL.f, lR.s, lR.k, lR.f]) g.rotation.set(0, 0, 0); body.position.set(0, 0, 0); hip.position.set(0, .755, 0); head.scale.set(1, 1, 1); head.position.set(0, .78, 0); bip.visible = false; aL.fi.visible = aR.fi.visible = false; torso.scale.set(1, 1, 1); Z.ph = null; Z.crush(0, 0); };
  // expressao: olho aberto (0..1), px/py olhar, sobrancelha, boca (tipo)
  Z.face = ({ open = 1, px = 0, py = 0, brow = 0, browA = 0, mouth: m = 'smile', mo = .5, dizzy = false, t = 0 }) => {
    const ph = t % 2.7; const bl = ph < .12 ? Math.sin(ph / .12 * Math.PI) : 0; const o = clamp(open * (1 - bl));
    for (const e of [eL, eR]) { e.p.position.x = px * .055; e.p.position.y = py * .045; e.gl.position.set(px * .055 + .028, py * .045 + .035, .04); e.x1.visible = e.x2.visible = dizzy; e.p.visible = e.gl.visible = !dizzy && o > .3; const lh = .24 * (1 - o); e.lid.visible = lh > .01 && !dizzy; e.lid.scale.y = Math.max(.01, lh); e.lid.position.y = .12 - lh / 2; e.w.scale.y = .22 * (1 + Math.max(0, open - 1)); }
    bL.position.y = bR.position.y = .6 + brow * .06; bL.rotation.z = -browA * .5; bR.rotation.z = browA * .5;
    const S = { smile: [.34, .07, 1, 0], grin: [.4, .16 + mo * .06, 1, 1], o: [.17 + mo * .08, .16 + mo * .12, 0, 1], flat: [.3, .055, 0, 0], sad: [.28, .06, -1, 0], scream: [.38, .24 + mo * .06, 0, 1], squash: [.3, .1, 0, 0] }[m];
    mIn.scale.set(S[0], S[1], .03); mIn.position.set(0, 0, 0); mT.visible = m === 'grin' || m === 'scream'; mT.scale.set(S[0] * .86, S[1] * .3, .02); mT.position.set(0, S[1] * .33, .012); mTg.visible = m === 'scream' || m === 'grin' || m === 'o'; mTg.scale.set(S[0] * .5, S[1] * .28, .02); mTg.position.set(0, -S[1] * .32, .012);
    cL.visible = cR.visible = S[2] !== 0; const cy = S[2] * (S[1] / 2 + .015); cL.position.set(S[0] / 2 + .02, cy, 0); cR.position.set(-S[0] / 2 - .02, cy, 0);
  };
  // bone: q = amassado da copa (negativo = estica no rebote), f = aba (1 dobrada p/ cima, negativo = cai no olho)
  Z.crush = (q, f) => { Z.q = q; Z.f = f; band.scale.set(1 + .13 * q, 1 - .34 * q, 1 - .2 * q); band.rotation.x = -.1 * q; top.position.set(0, .16 - .085 * q, -.09 * q); top.scale.set(1 + .2 * q, 1 - .5 * q, 1 - .24 * q); top.rotation.set(-.42 * q, 0, .2 * q); brim.rotation.x = -1.2 * f; brim2.rotation.x = -.85 * f; nose.scale.z = .12 * (1 - .7 * clamp(q)); };
  // encosta no obstaculo sem atravessar: a aba dobra primeiro, depois o corpo para. Devolve a folga pedida.
  Z.block = (Bs, dir = 2) => {
    const M = meshes(head), worst = () => { root.updateWorldMatrix(true, true); let w = -Infinity; for (const m of M) { const a = solid(m); for (const B of Bs) w = Math.max(w, pen(a, B, dir)); } return w; };
    if (worst() <= 0) return 0; const q = Z.q; let lo = Z.f, hi = 1; if (hi > lo) { Z.crush(q, 1); if (worst() <= 0) { for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; Z.crush(q, c); if (worst() <= 0) hi = c; else lo = c; } Z.crush(q, hi); return 0; } }
    const w = worst(); if (dir === 2) root.position.z -= w + .002; else root.position.x -= w + .002; root.updateWorldMatrix(true, true); return w; };
  // ---------- pose por numeros: tudo interpola, nada salta ----------
  // hy/hz quadril; t* tronco; h* cabeca; l/r + y,z,p = sola do pe (altura, avanco, inclinacao); L/R + x,z(abre p/ fora),y,e(cotovelo),k(cotovelo lateral)
  const REST = { hy: .755, hz: 0, hx: 0, tx: 0, ty: 0, tz: 0, cx: 0, cy: 0, cz: 0, ly: 0, lz: .02, lp: 0, ry: 0, rz: -.02, rp: 0, lo: 0, ro: 0, Lx: 0, Ly: 0, Lz: .12, Le: -.2, Lk: 0, Rx: 0, Ry: 0, Rz: .12, Re: -.2, Rk: 0 };
  Z.P = (o = {}) => ({ ...REST, ...o }); Z.mix = (a, b, k) => { const o = {}; for (const n in REST) o[n] = lerp(a[n], b[n], k); return o; };
  // chaves: [[t, pose, ease?], ...]; ease 'back' passa do ponto e volta
  Z.keys = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = K[i][2]; return Z.mix(K[i - 1][1], K[i][1], e === 'back' ? outBack(Math.pow(u, 1.6) * (1.6 - .6 * u)) : e === 'in' ? u * u : e === 'out' ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u)); } return K.at(-1)[1]; };
  const ik = (L, sx, y, z, p, o, hy, hz) => { // 2 ossos: coxa .36, canela .27, sola .15 abaixo do tornozelo
    const dy = y + .15 - (hy + .02), dz = z - hz, D = clamp(Math.hypot(dy, dz), .16, .6295), fi = Math.atan2(dz, -dy), al = Math.acos(clamp((.1296 + D * D - .0729) / (.72 * D), -1, 1)), kn = Math.PI - Math.acos(clamp((.1296 + .0729 - D * D) / .1944, -1, 1));
    const a = -(fi + al); L.s.rotation.set(a, 0, sx * o); L.k.rotation.set(kn, 0, 0); L.f.rotation.set(p - a - kn, 0, 0); };
  Z.pose = (P) => { hip.position.set(P.hx, P.hy, P.hz); torso.rotation.set(P.tx, P.ty, P.tz); head.rotation.set(P.cx, P.cy, P.cz); ik(lL, 1, P.ly, P.lz, P.lp, P.lo, P.hy, P.hz); ik(lR, -1, P.ry, P.rz, P.rp, P.ro, P.hy, P.hz);
    aL.s.rotation.set(P.Lx, P.Ly, P.Lz); aL.e.rotation.set(P.Le, 0, P.Lk); aR.s.rotation.set(P.Rx, -P.Ry, -P.Rz); aR.e.rotation.set(P.Re, 0, -P.Rk); Z.p = P; return P; };
  // ciclo de andar por distancia: pe de apoio fica parado no chao; ph = distancia / (4 S); pisada em ph multiplo de .5
  Z.gait = (ph, S = .3, o = {}) => {
    const T = Math.PI * 2, foot = (u) => { u -= Math.floor(u); if (u < .5) return [0, S * (1 - 4 * u), 0]; const v = (u - .5) * 2, e = v - Math.sin(v * T) / T * 2; return [Math.sin(v * Math.PI) ** 1.5 * (.08 + S * .3), S * (2 * e - 1), .95 * Math.sin(v * T) * Math.sin(v * Math.PI) * (v < .5 ? 1 : .6)]; };
    const l = foot(ph), r = foot(ph + .5), c = Math.cos(ph * T), c2 = Math.cos(ph * T * 2), lag = Math.cos(ph * T - .35), el = Math.cos(ph * T - .8), A = o.arm ?? S * 2.5, lo = .13 + Math.sqrt(.612 * .612 - S * S), hi = .742; Z.ph = ph;
    return Z.P({ hy: lerp(lo, hi, .5 - c2 * .5) - .004, hx: -.02 * Math.sin(ph * T), ly: l[0], lz: l[1], lp: l[2], ry: r[0], rz: r[1], rp: r[2], Lx: A * lag, Rx: -A * lag, Le: -.45 + .32 * el, Re: -.45 - .32 * el, Lz: .1, Rz: .1, ty: .13 * lag, tz: .035 * Math.sin(ph * T), tx: (o.lean ?? .05) + .025 * Math.cos(ph * T * 2 - .7), cy: -.09 * lag, cx: -(o.lean ?? .05) * .8 + .035 * Math.cos(ph * T * 2 - 1.4), cz: -.03 * Math.sin(ph * T - .5) }); };
  // parado: respira (peito, ombros, cabeca com atraso) e troca o peso de perna
  Z.breath = (t, o = {}) => { const b = Math.sin(t * 3.3), b2 = Math.sin(t * 3.3 - .7), w = Math.sin(t * 1.25); torso.scale.set(1 + .008 * b, 1 + .02 * b, 1 + .03 * b); return Z.P({ hy: .745 + .006 * b, hx: .022 * w, tz: -.022 * w, tx: -.012 * b, cx: .03 * b2, cz: .025 * w, Lz: .13 + .035 * b, Rz: .13 + .035 * b, Lx: .03 * b2, Rx: .03 * b2, Le: -.22 - .05 * b2, Re: -.22 - .05 * b2, ...o }); };
  Z.idle = (t) => Z.pose(Z.breath(t));
  return Z;
}

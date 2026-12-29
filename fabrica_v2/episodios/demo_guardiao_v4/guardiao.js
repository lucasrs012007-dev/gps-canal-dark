// Robo guardiao articulado: 'avo' (latao velho, ferrugem, engrenagem no peito, ~4,3 u) e 'elite' (azul-noite e dourado, encaixe octogonal aberto no peito, ~5,0 u).
// Frente = +z, chao = y 0. Lado "D" (direito do robo) = -x. Pose por numeros (P/mix/pose), pes no chao por IK e punho(alvo) com IK exato no mundo.
import * as THREE from 'three';
import { clamp, lerp, sm, vox } from '../../engine/voxel/vox.js';
import { Lote, PELE, disco, anel, metal, quente, marcaRaio, marcaEngrenagem, makeNucleo } from './nucleo.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Qt = () => new THREE.Quaternion();
const DIM = {
  avo: { quadril: 1.28, hx: .44, cx: 1.0 * .6, cn: .52, torn: .26, zf: .6, zb: .36, tronco: .15, ombro: [1.15, 1.22, 0], L1: .78, L2: .82, pist: .95, pesc: 1.55, olhoY: .5 },
  elite: { quadril: 1.85, hx: .46, cx: .86, cn: .8, torn: .28, zf: .66, zb: .34, tronco: .12, ombro: [1.28, 1.35, 0], L1: 1.0, L2: 1.02, pist: 1.0, pesc: 1.68, olhoY: .5 },
};
export const FH = .84; // do pulso ate a face dos nos dos dedos

// ---------- colisao entre caixas orientadas ({ c, a: [3 semi-arestas] }); > 0 = profundidade, <= 0 = folga ----------
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function penOBB(A, B) {
  const ax = [cr(A.a[1], A.a[2]), cr(A.a[2], A.a[0]), cr(A.a[0], A.a[1]), cr(B.a[1], B.a[2]), cr(B.a[2], B.a[0]), cr(B.a[0], B.a[1])]; for (const e of A.a) for (const f of B.a) ax.push(cr(e, f));
  const d = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]]; let m = Infinity; for (const L of ax) { const n = Math.hypot(...L); if (n < 1e-7) continue; let r = -Math.abs(dt(d, L)); for (const e of A.a) r += Math.abs(dt(e, L)); for (const e of B.a) r += Math.abs(dt(e, L)); m = Math.min(m, r / n); } return m;
}

// ---------- punho: nos em -y, dorso em +z, polegar para dentro (lado di) ----------
function lotePunho(di, av, C) {
  const L = new Lote(av ? 71 + di : 91 + di, { pele: av ? PELE.gasto : PELE.polido, s: av ? .058 : .1, b: .016 });
  L.torno(0, 0, 0, 8, [[0, .07], [.2, .07], [.25, .02], [.25, -.07], [.29, -.09], [.29, -.13], [0, -.13]], C.junta, { eixo: 'y' }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; L.cubo(Math.cos(a) * .29, -.11, Math.sin(a) * .29, .035, .035, .035, C.metal, { s: 0, b: .008, fora: true }); }
  L.cubo(0, -.32, -.03, .8, .4, .58, C.punho); L.cubo(0, -.32, .27, .6, .3, .05, C.placa); for (const x of [-1, 1]) for (const y of [-.2, -.44]) L.rebite(x * .25, y, .295, .026, .02, C.rebite);
  L.torno(0, -.49, .17, 8, disco(.06, -.41, .41, .01), C.junta, { eixo: 'x' }); for (const s of [1, -1]) L.rebite(s * .41, -.49, .17, .045, .022, C.rebite, { eixo: 'x', sinal: s });
  for (let i = 0; i < 4; i++) { const x = -.315 + i * .21, troca = av && i === (di > 0 ? 0 : 2), c1 = troca ? C.troca : C.dedo, c2 = troca ? C.troca : C.dedo2;
    L.cubo(x, -.655, .14, .196, .31, .4, c1); L.cubo(x, -.64, -.225, .19, .27, .28, c2); L.cubo(x, -.62, -.075, .16, .22, .06, C.junta, { fora: true }); // falanges e dobra
    L.cubo(x, -.814, .15, .172, .04, .31, C.no, { b: .014 }); L.cubo(x, -.8365, .15, .1, .007, .21, C.no2, { b: .002, fora: true }); L.rebite(x, -.774, -.225, .036, .022, C.rebite, { eixo: 'y', sinal: -1 }); // no do dedo (face exata em -FH) e rebite recuado
    for (const y of [-.57, -.7]) L.cubo(x, y, .338, .16, .02, .012, C.junta, { b: .003, s: 0, fora: true }); L.rebite(x, -.635, .34, .024, .016, C.rebite);
    if (av) { const R = L.r; for (let q = 0; q < 4; q++) L.cubo(x + (R() - .5) * .1, -.655 + (R() - .5) * .2, .3415, .012 + R() * .06, .007, .005, q % 2 ? 0xe9c98a : 0x3a2418, { r: [0, 0, R() * 2.4 - 1.2], b: 0, s: 0, fora: true, pele: PELE.liso }); for (let q = 0; q < 2; q++) L.cubo(x + (R() - .5) * .06, -.8375, .15 + (R() - .5) * .16, .03 + R() * .05, .0045, .007, q ? 0xffe6ae : 0x4a2c18, { r: [0, R() * 2.6 - 1.3, 0], b: 0, s: 0, fora: true, pele: PELE.liso }); for (let q = 0; q < 2; q++) L.cubo(x + (R() - .5) * .08, -.777, -.225 + (R() > .5 ? .09 : -.09) + (R() - .5) * .03, .05 + R() * .04, .005, .007, q ? 0xe9c98a : 0x3a2418, { r: [0, R() * 2 - 1, 0], b: 0, s: 0, fora: true, pele: PELE.liso }); } }
  L.cubo(di * .455, -.33, -.1, .13, .4, .3, C.dedo2, { r: [.12, 0, 0] }); L.torno(di * .44, -.5, -.3, 8, disco(.085, -.07, .07, .012), C.junta, { eixo: 'x' }); L.cubo(di * .23, -.55, -.44, .42, .17, .14, C.dedo); L.cubo(di * .07, -.55, -.45, .1, .13, .15, C.no); L.rebite(di * .522, -.28, -.1, .04, .025, C.rebite, { eixo: 'x', sinal: di }); // polegar cruzado
  if (av) for (const [x, y, a, l] of [[-.12, -.26, .6, .16], [.05, -.42, -.4, .1], [.16, -.3, .9, .08]]) L.cubo(x, y, .2975, l, .009, .005, 0xf0d49a, { r: [0, 0, a], b: 0, s: 0, fora: true, pele: PELE.liso });
  return L;
}

export function makeGuardiao({ modelo = 'avo' } = {}) {
  const av = modelo === 'avo', D = DIM[modelo], pele = av ? PELE.gasto : PELE.polido, lot = (sd, s) => new Lote(sd, { pele, s: s ?? (av ? .085 : .16), b: av ? .018 : .022 }), mm = av ? metal(0x2e2a22, 14) : metal(0x5a6896, 46);
  const C = av ? { punho: 0x9a7136, placa: 0x2f6a66, dedo: 0xb58238, dedo2: 0x8d6530, no: 0xd6a550, no2: 0xb07a34, junta: 0x35302c, metal: 0x6b5a48, rebite: 0xe0b868, troca: 0x3d8078 } : { punho: 0x1d2c70, placa: 0xd99f2a, dedo: 0x2a3f9a, dedo2: 0x1a2660, no: 0xf0b83a, no2: 0xb87a18, junta: 0x11142a, metal: 0xd99f2a, rebite: 0xffd873, troca: 0 };
  const LT = 0xbd8836, VD = 0x2f6a66, VD2 = 0x3f857c, FR = 0x3a342f, CR = 0xb9a988, VM = 0x96402c, CU = 0xa8552a, AZ = 0x1d2d74, AZ2 = 0x3049ac, AZ3 = 0x121a45, OU = 0xe0a52c, ES = 0x0f1226;
  const root = new THREE.Group(), piv = (p, x, y, z, n) => { const g = new THREE.Group(); g.position.set(x, y, z); g.name = n; p.add(g); return g; }, partes = {}; root.name = 'guardiao-' + modelo; const poe = (g, L, nome, mat = mm) => { const m = L.malha(mat); m.name = nome; g.add(m); (partes[nome] ??= []).push(m); return m; };
  const quadril = piv(root, 0, D.quadril, 0, 'quadril'), peito = piv(quadril, 0, D.tronco, 0, 'peito'), cabeca = piv(peito, 0, D.pesc, 0, 'cabeca'), encaixe = new THREE.Object3D(), chamines = [];
  const mOlho = quente(), mVeia = quente(); let L, NP = null, raioP = null, palp = [], antena = null, G_garras = () => {}; const garras = [];

  // ---------- quadril e tronco ----------
  L = lot(1); if (av) { L.cubo(0, 0, 0, .96, .32, .72, FR); L.cubo(0, .02, .37, .5, .24, .05, LT); L.cubo(0, .13, 0, 1.02, .08, .78, LT); } else { L.cubo(0, 0, 0, .8, .3, .62, AZ3); L.cubo(0, .12, 0, .88, .08, .7, OU); L.cubo(0, -.12, .34, .3, .42, .07, AZ2); L.cubo(0, -.12, .372, .1, .3, .03, OU); for (const s of [1, -1]) L.cubo(s * .47, -.02, 0, .08, .36, .5, AZ); }
  poe(quadril, L, 'quadril');
  L = lot(2);
  if (av) {
    encaixe.position.set(0, .54, .43); L.torno(0, 0, 0, 8, anel(0, .4, -.02, .16, .02), FR, { eixo: 'y' });
    L.cubo(0, .81, -.19, 1.7, 1.38, .78, VD); for (const s of [1, -1]) L.cubo(s * .626, .81, .4, .448, 1.38, .4, VD); L.cubo(0, 1.362, .4, .804, .276, .4, VD); L.cubo(0, .3, .4, .804, .36, .4, VD); // peito com vao do nucleo (x +-.4, y .48 a 1.22, z .2 a .6)
    L.cubo(0, 1.55, -.05, 1.34, .1, .95, 0x275752); L.cubo(0, .16, .02, 1.76, .1, 1.24, LT); L.cubo(0, 1.46, .02, 1.75, .07, 1.23, LT);
    L.torno(0, .85, 0, 8, anel(.385, .53, .59, .7, .02), LT); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; L.cubo(Math.cos(a) * .585, .85 + Math.sin(a) * .585, .645, .15, .2, .09, LT, { r: [0, 0, a] }); L.rebite(Math.cos(a - .39) * .455, .85 + Math.sin(a - .39) * .455, .7, .034, .025, 0xe6c274); } // ENGRENAGEM do peito
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) L.rebite(s * .795, .3 + i * .2, .6, .026, .02, 0xd9ad5c); for (let i = 0; i < 4; i++) L.cubo(s * .858, .5 + i * .12, .1, .04, .05, .5, FR, { b: .008 }); L.torno(s * .9, D.ombro[1], 0, 8, disco(.21, -.12, .1, .02), FR, { eixo: 'x' }); }
    L.cubo(.63, .36, .612, .36, .3, .03, CR, { r: [0, 0, .07] }); for (const [x, y] of [[-.13, .1], [.13, .1], [-.13, -.1], [.13, -.1]]) L.rebite(.63 + x, .36 + y, .625, .022, .016, 0x6a5a40); L.cubo(-.68, 1.3, .61, .26, .22, .03, VM, { r: [0, 0, -.1] }); for (let i = 0; i < 4; i++) L.cubo(-.77 + i * .06, 1.185 - i * .006, .628, .014, .07, .012, 0xd8cdb0, { b: .002, s: 0, fora: true }); L.cubo(-.6, .3, .612, .3, .035, .03, 0x4a4440, { r: [0, 0, .2] }); L.cubo(-.62, .4, .612, .26, .035, .03, 0x4a4440, { r: [0, 0, .2] });
    L.torno(0, .3, -.72, 8, disco(.4, 0, 1.2, .06), CU, { eixo: 'y' }); for (const y of [.45, .9, 1.35]) L.torno(0, y, -.72, 8, disco(.425, -.035, .035, .01), LT, { eixo: 'y' }); // caldeira nas costas
    L.torno(-.56, 1.0, -.72, 8, disco(.1, 0, 1.15, .01), FR, { eixo: 'y' }); L.torno(-.56, 2.15, -.72, 8, anel(.075, .145, -.05, .09, .015), LT, { eixo: 'y' }); L.torno(.56, 1.0, -.72, 8, disco(.1, 0, .72, .01), CU, { eixo: 'y', r: [0, 0, 0] }); L.cubo(.62, 1.76, -.72, .3, .17, .19, CU, { r: [0, 0, .35] }); L.torno(.77, 1.82, -.72, 8, anel(.07, .125, -.04, .07, .012), FR, { eixo: 'x' });
    for (const p of [[-.56, 2.24, -.72], [.86, 1.85, -.72]]) { const o = new THREE.Object3D(); o.position.set(...p); peito.add(o); chamines.push(o); }
    // ombreiras diferentes: direita grande de latao, esquerda remendada e torta
    L.cubo(-1.2, 1.63, 0, .78, .2, .9, LT); L.cubo(-1.2, 1.78, 0, .6, .12, .7, LT); L.cubo(-1.2, 1.875, 0, .36, .08, .44, CU); for (const z of [-.3, 0, .3]) L.rebite(-1.59, 1.63, z, .035, .025, 0xe6c274, { eixo: 'x', sinal: -1 }); for (const x of [-1.45, -1.2, -.95]) L.rebite(x, 1.63, .45, .032, .024, 0xe6c274);
    L.cubo(1.2, 1.64, 0, .7, .16, .8, 0x7b3f20, { r: [0, 0, -.13] }); L.cubo(1.2, 1.745, -.05, .5, .1, .56, VD2, { r: [0, 0, -.13] }); L.cubo(1.32, 1.66, .41, .28, .14, .03, CR, { r: [0, 0, -.2] }); for (const x of [1.22, 1.42]) L.rebite(x, 1.67 - (x - 1.32) * .2, .425, .02, .014, 0x6a5a40);
    // vao escuro: fundo com a marca gravada e fios soltos
    const LV = new Lote(3, { pele: PELE.liso, b: .004 }); LV.cubo(0, .85, .206, .79, .73, .012, 0x0d0a09); for (const s of [1, -1]) { LV.cubo(s * .396, .85, .4, .008, .74, .38, 0x120e0c); LV.cubo(0, .85 + s * .366, .4, .79, .008, .38, 0x120e0c); } LV.cubo(-.2, 1.13, .3, .025, .17, .025, 0x8a2b20); LV.cubo(-.1, 1.1, .32, .025, .23, .025, 0x2f6a66); LV.cubo(.17, 1.12, .3, .025, .19, .025, 0xa87a2a); LV.cubo(.17, 1.02, .3, .04, .03, .04, 0x8a8478); LV.cubo(-.1, .98, .32, .04, .03, .04, 0x8a8478); for (const s of [1, -1]) LV.cubo(s * .34, .85, .34, .05, .22, .1, 0x2a2522); poe(peito, LV, 'vao', new THREE.MeshLambertMaterial({ vertexColors: true }));
    const mg = marcaEngrenagem(.27, .03, 0x3a2c20, { cast: false }); mg.position.set(0, .85, .23); peito.add(mg); NP = makeNucleo({ luz: false }); encaixe.add(NP.root); NP.root.visible = false; peito.add(encaixe);
  } else {
    encaixe.position.set(0, 1.14, .5); peito.add(encaixe); /* centro do nucleo quando encaixado */ L.torno(0, 0, 0, 8, disco(.32, -.02, .32, .02), ES, { eixo: 'y' }); L.torno(0, .12, 0, 8, disco(.35, -.03, .03, .01), OU, { eixo: 'y' });
    L.cubo(0, .42, 0, .84, .3, .64, AZ3); L.cubo(0, .68, 0, 1.12, .24, .8, AZ); for (const s of [1, -1]) L.cubo(s * .2, .42, .33, .3, .22, .05, AZ2);
    L.cubo(0, 1.13, -.1, 1.76, .7, .8, AZ); for (const s of [1, -1]) { L.cubo(s * .645, 1.13, .4, .47, .7, .2, AZ); L.cubo(s * .66, .8, 0, .5, .07, 1.06, OU); } L.cubo(0, .8, -.16, .84, .07, .74, OU); L.cubo(0, 1.54, -.04, 1.3, .14, .84, AZ3); L.cubo(0, 1.63, -.02, .74, .1, .64, OU);
    for (const s of [1, -1]) { L.cubo(s * .62, 1.2, .52, .42, .44, .08, AZ2, { r: [0, s * .12, 0] }); L.cubo(s * .62, 1.45, .53, .5, .05, .1, OU, { r: [0, s * .12, 0] }); L.cubo(s * .66, .93, .515, .3, .05, .05, OU); L.torno(s * .95, D.ombro[1], 0, 8, disco(.22, -.12, .1, .02), ES, { eixo: 'x' }); for (let i = 0; i < 3; i++) L.cubo(s * .885, 1.0 + i * .12, 0, .04, .05, .56, OU, { b: .008 });
      // ombreiras em camadas com ponta para cima
      L.cubo(s * 1.3, 1.68, 0, .92, .07, 1.08, OU); L.cubo(s * 1.3, 1.81, 0, .86, .2, 1.02, AZ); L.cubo(s * 1.34, 1.98, 0, .66, .16, .78, AZ2); L.cubo(s * 1.38, 2.09, 0, .5, .06, .6, OU); L.cubo(s * 1.52, 2.22, 0, .16, .36, .34, OU, { r: [0, 0, -s * .3] }); L.cubo(s * 1.735, 1.82, 0, .03, .12, .7, OU, { b: .008 }); for (const z of [-.36, .36]) L.rebite(s * 1.72, 1.82, z, .035, .02, 0xffe08a, { eixo: 'x', sinal: s });
      // chamines altas nas costas
      L.torno(s * .46, .72, -.68, 8, disco(.18, 0, 1.55, .02), AZ3, { eixo: 'y' }); for (const y of [.95, 1.45, 1.95]) L.torno(s * .46, y, -.68, 8, disco(.205, -.04, .04, .012), OU, { eixo: 'y' }); L.torno(s * .46, 2.27, -.68, 8, anel(.13, .235, -.06, .12, .02), OU, { eixo: 'y' }); const o = new THREE.Object3D(); o.position.set(s * .46, 2.4, -.68); peito.add(o); chamines.push(o); }
    L.cubo(0, 1.05, -.56, 1.2, .56, .2, AZ3); // encaixe do nucleo: cavidade de .33 u com parede escura, trilhos e 4 contatos no fundo; aro dourado na boca
    L.torno(0, 1.14, 0, 8, anel(.375, .49, .5, .64, .02), OU, { fora: true }); L.torno(0, 1.14, 0, 8, anel(.37, .42, .3, .63, .004), 0x11152a, { fora: true }); L.torno(0, 1.14, 0, 8, disco(.38, .29, .305, .004), 0x05060f, { fora: true }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; L.rebite(Math.cos(a) * .455, 1.14 + Math.sin(a) * .455, .64, .024, .018, 0xffe08a); }
    for (const [x, y] of [[.13, .13], [-.13, .13], [.13, -.13], [-.13, -.13]]) L.torno(x, 1.14 + y, 0, 8, disco(.034, .3, .325, .005), 0xc98a2c, { fora: true }); for (const s of [1, -1]) L.cubo(s * .335, 1.14, .47, .05, .1, .28, 0x2a3150, { fora: true });
    raioP = marcaRaio(.6, .06, 0xffc21a, { emissive: 0xffa400, ei: .5 }); /* fora do peito: o raio chega na tampa do nucleo */
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), a = i / 4 * Math.PI * 2 + Math.PI / 4; g.rotation.z = a; const q = new THREE.Group(); q.position.set(.44, 0, .66); g.add(q); q.add(vox(.2, .13, .06, 0xe0b451, -.05, -.065, .03), vox(.06, .16, .1, 0x3a56c8, .06, -.08, .02)); g.position.y = 1.14; peito.add(g); garras.push(q); } G_garras = (k) => garras.forEach((q) => { q.rotation.y = 1.9 * (1 - k); });
    const LN = new Lote(4, { b: 0 }), cy = new THREE.Color(.12, .75, 1); LN.torno(0, 1.14, 0, 8, anel(.2, .235, .305, .315, .002), new THREE.Color(1, .55, .05)); LN.torno(0, 1.14, 0, 8, anel(.345, .366, .306, .33, .002), new THREE.Color(1, .3, .03)); for (const s of [1, -1]) { LN.torno(s * .46, 2.27, -.68, 8, disco(.13, 0, .03, .002), new THREE.Color(1, .28, .03), { eixo: 'y' }); LN.cubo(s * .62, 1.2, .565, .26, .035, .01, cy, { r: [0, s * .12, 0] }); LN.cubo(s * .62, 1.12, .565, .26, .035, .01, cy, { r: [0, s * .12, 0] }); } const m = poe(peito, LN, 'veias', mVeia); m.castShadow = m.receiveShadow = false;
  }
  poe(peito, L, 'peito');

  // ---------- cabeca ----------
  L = lot(5); const LO = new Lote(6, { b: 0 });
  if (av) {
    L.torno(0, -.05, 0, 8, disco(.26, 0, .2, .02), FR, { eixo: 'y' }); L.cubo(0, .5, 0, 1.12, .7, .92, LT); L.cubo(0, .885, -.02, .94, .09, .76, LT); L.cubo(0, .945, -.04, .6, .05, .5, CU); L.cubo(0, .8, .49, 1.18, .1, .14, FR); L.cubo(.3, .53, -.02, .66, .42, .95, VD2, { b: .01 }); // remendo verde do lado +x
    for (const s of [1, -1]) { L.torno(s * .56, .5, -.05, 8, disco(.2, 0, .1, .02), s > 0 ? CU : VD, { eixo: 'x', sinal: s }); L.torno(s * .65, .5, -.05, 6, disco(.09, 0, .06, .012), 0xd9ad5c, { eixo: 'x', sinal: s }); for (const y of [.24, .72]) L.rebite(s * .5, y, .46, .024, .018, 0xe6c274); }
    const olho = (x, y, r) => { L.torno(x, y, 0, 8, anel(r, r + .06, .4, .56, .015), 0x57493a, { fora: true }); LO.torno(x, y, 0, 8, disco(r + .005, .44, .497, .001), new THREE.Color(1, .2, .02)); LO.torno(x, y, 0, 8, disco(r * .55, .497, .505, .001), new THREE.Color(1, .5, .16)); const g = piv(cabeca, x, y + r, .522, 'palpebra'), lp = new Lote(8, { pele, s: .05, b: .004 }); lp.cubo(0, -.5, 0, r * 2 + .01, 1, .02, 0x6b4a2a); poe(g, lp, 'palpebra'); palp.push([g, r * 2]); }; olho(-.27, .56, .185); olho(.27, .54, .14);
    L.cubo(0, .24, .47, .84, .2, .06, FR); for (let i = -3; i <= 3; i++) L.cubo(i * .11, .22, .5, .05, .15, .03, 0x8a7a60, { b: .006, s: 0 }); L.cubo(0, .5, .47, .1, .14, .1, CU); for (const s of [1, -1]) { L.cubo(s * .17, .345, .53, .34, .1, .08, CR, { r: [0, 0, -s * .16] }); L.cubo(s * .37, .285, .52, .12, .09, .07, CR, { r: [0, 0, -s * .5] }); } // boca de grade e bigode de chapa
    antena = piv(cabeca, .32, .96, -.1, 'antena'); const la = new Lote(9, { pele, b: .004 }); la.torno(0, 0, 0, 6, disco(.05, 0, .06, .01), FR, { eixo: 'y' }); la.cubo(.0, .15, 0, .026, .2, .026, 0x6b5a48); la.cubo(.035, .27, 0, .026, .1, .026, 0x6b5a48, { r: [0, 0, -.7] }); poe(antena, la, 'antena'); const lb = new Lote(10, { b: 0 }); lb.torno(.07, .33, 0, 8, disco(.05, -.05, .05, .02), new THREE.Color(1, .3, .04), { eixo: 'y' }); poe(antena, lb, 'antena', mOlho).castShadow = false;
  } else {
    // cartola de aco: aba dourada larga, copa octogonal com faixa, mascara em cunha e fenda unica em V (nada de placa de boca nem antenas)
    L.torno(0, -.05, 0, 8, disco(.24, 0, .2, .02), ES, { eixo: 'y' }); L.cubo(0, .44, -.04, .72, .66, .72, AZ3); for (const s of [1, -1]) { L.cubo(s * .2, .5, .35, .44, .2, .14, 0x05070f, { r: [0, s * .42, 0], b: .006, s: 0 }); L.cubo(s * .19, .24, .35, .42, .34, .16, AZ2, { r: [0, s * .42, s * .1] }); L.cubo(s * .2, .655, .37, .5, .11, .16, OU, { r: [0, s * .42, s * .2] }); L.cubo(s * .375, .36, -.06, .06, .46, .5, AZ); L.torno(s * .4, .42, -.06, 8, disco(.13, 0, .05, .012), OU, { eixo: 'x', sinal: s }); LO.cubo(s * .232, .5, .4215, .3, .075, .022, new THREE.Color(.16, .82, 1), { r: [0, s * .42, s * .24] }); }
    L.cubo(0, .2, .455, .09, .4, .07, OU, { r: [.12, 0, 0] }); L.torno(0, .755, -.02, 8, [[0, -.03], [.6, -.03], [.64, .0], [.64, .03], [.58, .05], [0, .05]], OU, { eixo: 'y' }); L.torno(0, .8, -.02, 8, [[0, 0], [.42, 0], [.4, .16], [.45, .5], [.42, .54], [0, .54]], AZ, { eixo: 'y' }); L.torno(0, .88, -.02, 8, disco(.44, -.06, .06, .015), OU, { eixo: 'y' }); L.torno(0, 1.33, -.02, 8, anel(.34, .475, -.03, .04, .012), OU, { eixo: 'y' }); L.cubo(0, .9, .43, .2, .2, .06, 0xffe08a, { r: [0, 0, .785] }); L.cubo(0, .9, .465, .1, .1, .04, AZ3, { r: [0, 0, .785] });
  }
  poe(cabeca, L, 'cabeca'); const mo = poe(cabeca, LO, 'olhos', mOlho); mo.castShadow = mo.receiveShadow = false;

  // ---------- bracos (E = +x, D = -x) ----------
  const braco = (s) => {
    const n = s > 0 ? 'E' : 'D', o = piv(peito, s * D.ombro[0], D.ombro[1], D.ombro[2], 'ombro' + n), c = piv(o, 0, -D.L1, 0, 'cotovelo' + n), h = piv(c, 0, -D.L2, 0, 'punho' + n); let a = lot(20 + s);
    if (av) { a.torno(0, 0, 0, 8, disco(.25, -.2, .2, .03), LT, { eixo: 'x' }); a.torno(s * .2, 0, 0, 6, disco(.1, 0, .05, .012), CU, { eixo: 'x', sinal: s }); for (let i = 0; i < 6; i++) a.torno(0, -.2 - i * .072, 0, 8, disco(i % 2 ? .165 : .2, -.036, .036, .012), i % 2 ? 0x2a2624 : 0x4a423c, { eixo: 'y' }); }
    else { a.torno(0, 0, 0, 8, disco(.26, -.22, .22, .03), AZ3, { eixo: 'x' }); a.torno(s * .22, 0, 0, 8, disco(.14, 0, .05, .012), OU, { eixo: 'x', sinal: s }); a.torno(0, -.5, 0, 8, disco(.15, -.36, .36, .01), ES, { eixo: 'y' }); a.cubo(0, -.52, 0, .4, .46, .44, AZ); a.cubo(0, -.31, 0, .44, .05, .48, OU); a.cubo(0, -.74, 0, .44, .05, .48, OU); a.cubo(s * .2, -.52, 0, .03, .3, .26, AZ2); }
    a.torno(0, -D.L1, 0, 8, disco(.2, -.21, .21, .03), av ? CU : ES, { eixo: 'x' }); poe(o, a, 'braco' + n); a = lot(30 + s); const y1 = -(D.L2 - .17); // carcaca do antebraco termina antes do pulso; a haste aparece quando o pistao estica
    for (const q of [1, -1]) a.torno(q * .21, 0, 0, 6, disco(.11, 0, .05, .01), av ? 0xd9ad5c : OU, { eixo: 'x', sinal: q }); a.torno(0, 0, 0, 8, disco(.15, y1 + .1, -.04, .01), FR, { eixo: 'y' });
    if (av) { const cA = s > 0 ? VD : LT; a.torno(0, 0, 0, 8, [[0, -.16], [.22, -.16], [.25, -.2], [.31, y1 + .05], [.3, y1], [0, y1]], cA, { eixo: 'y' }); a.torno(0, -.24, 0, 8, disco(.275, -.03, .03, .01), s > 0 ? LT : VD, { eixo: 'y' }); a.torno(0, y1 + .05, 0, 8, disco(.335, -.045, .045, .012), s > 0 ? LT : VD, { eixo: 'y' }); a.cubo(0, -.42, .285, .22, .2, .04, s > 0 ? VM : CR, { r: [-.1, 0, .06] }); for (const q of [1, -1]) a.rebite(q * .08, -.42, .305, .02, .016, 0xe6c274); }
    else { a.cubo(0, (y1 - .16) / 2, 0, .5, -y1 - .16, .54, AZ); a.cubo(0, -.2, 0, .56, .06, .6, OU); a.cubo(0, y1 + .04, 0, .58, .08, .62, OU); a.cubo(s * .27, -.45, 0, .06, .5, .3, AZ2); a.cubo(s * .32, -.36, 0, .06, .5, .1, OU, { r: [0, 0, -s * .12] }); a.cubo(0, -.5, .285, .24, .36, .04, AZ2); const ln = new Lote(33, { b: 0 }); for (let i = 0; i < 3; i++) ln.cubo(0, -.4 - i * .1, .308, .15, .04, .012, new THREE.Color(.12, .75, 1)); poe(c, ln, 'veias', mVeia).castShadow = false; }
    poe(c, a, 'antebraco' + n); const hs = new Lote(40, { b: 0 }); hs.torno(0, 0, 0, 8, disco(.115, -1, 0, .001), av ? 0xb9b2a4 : 0xc9d4ee, { eixo: 'y' }); const haste = poe(c, hs, 'haste' + n, metal(0x888888, 60)); haste.position.y = y1 + .06;
    poe(h, lotePunho(-s, av, C), 'mao' + n); const mk = av ? marcaEngrenagem(.115, .022, 0xe0b868) : marcaRaio(.26, .022, 0x1a2660); mk.position.set(0, -.32, .306); h.add(mk); return { o, c, h, haste, y1, s, p: 0 };
  };
  const bE = braco(1), bD = braco(-1), punhoD = bD.h, estica = (b, p) => { b.p = p; b.h.position.y = -(D.L2 + p); b.haste.scale.y = D.L2 + p + b.y1 + .06; };

  // ---------- pernas (presas a raiz; o quadril so da a posicao) ----------
  const perna = (s) => {
    const n = s > 0 ? 'E' : 'D', c = piv(root, 0, 0, 0, 'coxa' + n), k = piv(c, 0, -D.cx, 0, 'canela' + n), f = piv(k, 0, -D.cn, 0, 'pe' + n); let a = lot(50 + s);
    if (av) { a.torno(0, 0, 0, 8, disco(.22, -.17, .17, .02), CU, { eixo: 'x' }); for (let i = 0; i < 4; i++) a.torno(0, -.2 - i * .075, 0, 8, disco(i % 2 ? .165 : .2, -.037, .037, .012), i % 2 ? 0x2a2624 : 0x4a423c, { eixo: 'y' }); a.torno(0, -D.cx, 0, 8, disco(.18, -.19, .19, .02), FR, { eixo: 'x' }); }
    else { a.torno(0, 0, 0, 8, disco(.23, -.16, .16, .02), ES, { eixo: 'x' }); a.cubo(0, -.43, 0, .46, .56, .54, AZ); a.cubo(0, -.17, 0, .5, .05, .58, OU); a.cubo(0, -.42, .275, .26, .36, .04, AZ2); a.torno(0, -D.cx, 0, 8, disco(.19, -.18, .18, .02), ES, { eixo: 'x' }); }
    poe(c, a, 'coxa' + n); a = lot(60 + s);
    if (av) { a.cubo(0, .0, .2, .32, .28, .08, s > 0 ? LT : VM); a.rebite(0, 0, .24, .05, .03, 0xe6c274); a.torno(0, 0, 0, 8, [[0, -.1], [.17, -.1], [.24, -.2], [.25, -.4], [0, -.4]], s > 0 ? VD : LT, { eixo: 'y' }); a.torno(0, -.39, 0, 8, disco(.27, -.04, .04, .012), FR, { eixo: 'y' }); }
    else { a.cubo(0, .04, .25, .36, .36, .12, OU); a.cubo(0, .14, .31, .12, .22, .08, 0xffe08a, { r: [-.2, 0, 0] }); a.cubo(0, -.4, 0, .54, .56, .6, AZ); a.cubo(0, -.4, .32, .26, .5, .06, AZ2); a.cubo(s * .29, -.36, 0, .05, .4, .3, AZ2); a.cubo(0, -.66, 0, .6, .07, .66, OU); }
    poe(k, a, 'canela' + n); a = lot(70 + s); const T = D.torn, zc = (D.zf - D.zb) / 2, zl = D.zf + D.zb;
    if (av) { a.torno(0, 0, 0, 8, disco(.16, -.17, .17, .02), CU, { eixo: 'x' }); a.cubo(0, -T + .035, zc, .62, .07, zl, FR, { b: .01 }); a.cubo(0, -T + .145, zc - .06, .56, .16, zl - .2, VD); a.cubo(0, -T + .13, D.zf - .15, .59, .13, .27, LT); for (const x of [-.18, 0, .18]) a.rebite(x, -T + .195, D.zf - .15, .03, .022, 0xe6c274, { eixo: 'y' }); }
    else { a.torno(0, 0, 0, 8, disco(.16, -.18, .18, .02), ES, { eixo: 'x' }); a.cubo(0, -T + .035, zc, .6, .07, zl, OU, { b: .01 }); a.cubo(0, -T + .16, zc - .08, .54, .18, zl - .24, AZ); a.cubo(0, -T + .125, D.zf - .15, .5, .12, .26, AZ2); a.cubo(0, -T + .2, D.zf - .3, .2, .1, .34, OU, { r: [.22, 0, 0] }); }
    poe(f, a, 'pe' + n); return { c, k, f, s };
  };
  const pE = perna(1), pD = perna(-1);

  // ---------- pose por numeros ----------
  // hx,hy,hz: quadril (hy = quanto sobe/desce da altura padrao); q: giro da bacia; t*: tronco; c*: cabeca (x frente, y giro, z tomba)
  // l*/r* (esq +x / dir -x): y altura do pe, z avanco, p inclinacao (+ = ponta para baixo), o abertura extra, a giro do pe
  // L*/R*: x ombro (- = para frente), y giro, z abre, e cotovelo (- = dobra), k cotovelo lateral, w pulso, t torce o punho, p pistao (0..1 u)
  const REST = { hx: 0, hy: 0, hz: 0, q: 0, tx: 0, ty: 0, tz: 0, cx: 0, cy: 0, cz: 0, ly: 0, lz: .04, lp: 0, lo: .06, la: .14, ry: 0, rz: -.04, rp: 0, ro: .06, ra: .14, Lx: 0, Ly: 0, Lz: .2, Le: -.3, Lk: 0, Lw: 0, Lt: 0, Lp: 0, Rx: 0, Ry: 0, Rz: .2, Re: -.3, Rk: 0, Rw: 0, Rt: 0, Rp: 0 };
  const P = (o = {}) => ({ ...REST, ...o }), mix = (a, b, k) => { const o = {}; for (const n in REST) o[n] = lerp(a[n] ?? REST[n], b[n] ?? REST[n], k); return o; };
  const X = V3(), Y = V3(), Z = V3(), M4 = new THREE.Matrix4(), base = (dir, zh, q) => { Y.copy(dir).negate(); Z.copy(zh).addScaledVector(Y, -zh.dot(Y)).normalize(); X.crossVectors(Y, Z); return q.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); };
  // dois ossos no espaco: devolve a direcao do 1o osso e o meio, com a dobra para o lado do polo
  const dois = (A, B, a, b, polo, meio) => { const d = B.clone().sub(A), D0 = clamp(d.length(), Math.abs(a - b) + 1e-4, (a + b) * .99999); d.normalize(); const n = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), ca = clamp((a * a + D0 * D0 - b * b) / (2 * a * D0), -1, 1); return meio.copy(A).addScaledVector(d, a * ca).addScaledVector(n, a * Math.sqrt(1 - ca * ca)); };
  const smin = (a, b, e = .02) => .5 * (a + b - Math.hypot(a - b, e));
  function poePernas(p) {
    const F = [[pE, p.ly, p.lz, p.lp, p.lo, p.la], [pD, p.ry, p.rz, p.rp, p.ro, p.ra]], R = (D.cx + D.cn) * .996; let hy = D.quadril + p.hy; const J = [];
    for (const [l, y, z, inc, ab, gi] of F) { const cs = Math.cos(inc), sn = Math.sin(inc), jx = p.hx + l.s * D.hx * Math.cos(p.q), jz = p.hz - l.s * D.hx * Math.sin(p.q), ax = l.s * (D.hx + ab), ay = Math.max(0, y) + D.torn * cs + Math.max(D.zf * sn, -D.zb * sn), hz2 = Math.min(R * R * .9, (ax - jx) ** 2 + (z - jz) ** 2); J.push([l, jx, jz, ax, ay, z, inc, gi]); hy = smin(hy, ay + Math.sqrt(R * R - hz2)); } // quadril desce se a perna nao alcanca: o pe nunca sai do chao
    for (const [l, jx, jz, ax, ay, az, inc, gi] of J) { const A = V3(jx, hy, jz), B = V3(ax, ay, az), g = l.s * gi, polo = V3(Math.sin(g) + l.s * .12, 0, 1), m = dois(A, B, D.cx, D.cn, polo, V3()), q1 = base(m.clone().sub(A).normalize(), polo, Qt()), q2 = base(B.clone().sub(m).normalize(), polo, Qt()), q3 = Qt().setFromEuler(new THREE.Euler(inc, g, 0, 'YXZ')); l.c.position.copy(A); l.c.quaternion.copy(q1); l.k.quaternion.copy(q1).invert().multiply(q2); l.f.quaternion.copy(q2).invert().multiply(q3); } return hy;
  }
  const G = { garras: (k) => G_garras(k), root, modelo, peito, cabeca, encaixe, chamines, punhoD, punhoE: bE.h, quadril, bracoD: bD, bracoE: bE, pernaE: pE, pernaD: pD, partes, raio: raioP, nucleo: NP, dim: D, P, mix };
  G.pose = (p) => { p = G.p = { ...REST, ...p }; const hy = poePernas(p); quadril.position.set(p.hx, hy, p.hz); quadril.rotation.set(0, p.q, 0); peito.rotation.set(p.tx, p.ty, p.tz); cabeca.rotation.set(p.cx, p.cy, p.cz, 'YXZ');
    for (const [b, K] of [[bE, 'L'], [bD, 'R']]) { const s = b.s; b.o.rotation.set(p[K + 'x'], s * p[K + 'y'], s * p[K + 'z']); b.c.rotation.set(p[K + 'e'], 0, s * p[K + 'k']); b.h.rotation.set(p[K + 'w'], s * p[K + 't'], 0); estica(b, clamp(p[K + 'p'], 0, 2)); } return p; };
  // balanco vivo por cima de uma pose (o = campos de P ou uma POSES)
  G.breath = (t, o = {}, f = 1) => { const p = P(o), a = Math.sin(t * 2.1), b = Math.sin(t * 2.1 - .8), c = Math.sin(t * .9); p.hy += .012 * f * a; p.tx += -.012 * f * a; p.tz += .008 * f * c; p.cx += .02 * f * b; p.cy += .03 * f * c; p.Lz += .02 * f * a; p.Rz += .02 * f * a; p.Lx += .02 * f * b; p.Rx += .02 * f * b; p.Le -= .03 * f * b; p.Re -= .03 * f * b; if (antena) antena.rotation.set(.05 * f * Math.sin(t * 7), 0, .09 * f * Math.sin(t * 5.3)); return p; };
  const corP = new THREE.Color(av ? 0xffb347 : 0x7fe9ff), tmpC = new THREE.Color();
  // k 0 = apagado (palpebras caidas no avo), 1 = aceso; cor opcional troca o tom
  G.olhos = (k = 1, cor = null) => { tmpC.set(1, 1, 1); if (cor !== null) { tmpC.set(cor); const m = Math.max(tmpC.r, tmpC.g, tmpC.b, .01); tmpC.multiplyScalar(1 / m); const at = mo.geometry.attributes.color; at.array.set(corNeutra); at.needsUpdate = true; } else { mo.geometry.attributes.color.array.set(corOrig); mo.geometry.attributes.color.needsUpdate = true; } mOlho.color.copy(tmpC).multiplyScalar(.045 + 1.75 * Math.pow(clamp(k, 0, 1.5), 1.4)); for (const [g, h] of palp) { const q = lerp(.62, .1, clamp(k)); g.scale.y = h * q; } G.kOlhos = k; return G; };
  const corOrig = mo.geometry.attributes.color.array.slice(), corNeutra = corOrig.map((v, i) => { const j = i - i % 3; return Math.max(corOrig[j], corOrig[j + 1], corOrig[j + 2]) * (.55 + .45 * clamp((corOrig[j] + corOrig[j + 1] + corOrig[j + 2]) / 2)); });
  // avo: nucleo proprio dentro do peito (null = vao escuro). elite: raio, veias e boca das chamines (null = apagado)
  G.nucleoNoPeito = (b = null, t = 0) => { if (av) { NP.root.visible = b !== null; if (b !== null) NP.set({ t, brasa: b }); } else { const k = b ?? 0; raioP.userData.mat.emissiveIntensity = .02 + 1.9 * k; raioP.userData.mat.color.set(0xffc21a).multiplyScalar(.22 + .78 * k); mVeia.color.setScalar(.05 + 1.9 * k); } return G; };
  G.frente = (o = V3()) => { punhoD.updateWorldMatrix(true, false); return o.set(0, -FH, 0).applyMatrix4(punhoD.matrixWorld); };

  // ---------- punho(alvo): IK exato do braco direito no MUNDO ----------
  const QX = Qt().setFromAxisAngle(V3(1, 0, 0), -Math.PI / 2), RX = Qt(), giroP = Qt();
  G.punho = (alvo, k = 1, o = {}) => {
    const p0 = G.p, al = V3(alvo.x ?? alvo[0], alvo.y ?? alvo[1], alvo.z ?? alvo[2]); k = clamp(k); if (k <= 0) return G;
    for (let it = 0; it < 5; it++) {
      root.updateWorldMatrix(true, true); const esc = root.getWorldScale(V3()).x, qR = root.getWorldQuaternion(RX), F0 = G.frente(), q0 = punhoD.getWorldQuaternion(Qt()), qh = Qt().copy(qR).multiply(QX).multiply(giroP.setFromAxisAngle(V3(0, 1, 0), -(o.torce ?? 0))); qh.copy(q0.clone().slerp(qh, k));
      const F = F0.lerp(al, k), W = F.clone().addScaledVector(V3(0, -1, 0).applyQuaternion(qh), -FH * esc), S = bD.o.getWorldPosition(V3()), E0 = bD.c.getWorldPosition(V3()), a = D.L1 * esc, dist = W.distanceTo(S) / esc, maxi = (D.L1 + D.L2) * .985 + D.pist;
      if (dist > maxi && it < 4) { const v = V3(0, 0, dist - maxi + .03); G.pose({ ...G.p, hz: G.p.hz + v.z, tx: G.p.tx + .04, ty: G.p.ty + .1 }); continue; } // longe demais: o corpo avanca junto
      const x = dist / .985 - D.L1 - D.L2 - bD.p, ps = bD.p + k * Math.max(0, .5 * (x + Math.hypot(x, .06)) - .0), b = (D.L2 + (x > 0 && k < 1 ? Math.max(ps, bD.p + x) : ps)) * esc;
      const po0 = E0.clone().sub(S), po1 = V3(...(o.polo ?? [-1, .06, .2])).applyQuaternion(qR), u = W.clone().sub(S).normalize(); po0.addScaledVector(u, -po0.dot(u)); po1.addScaledVector(u, -po1.dot(u)).normalize(); if (po0.length() < .02) po0.copy(po1); po0.normalize(); const gi = Math.atan2(u.dot(V3().crossVectors(po0, po1)), po0.dot(po1)); const E = dois(S, W, a, b, po0.applyAxisAngle(u, gi * k), V3());
      const qB = bD.o.getWorldQuaternion(Qt()), qA = bD.c.getWorldQuaternion(Qt()), qT = peito.getWorldQuaternion(Qt()), dB = E.clone().sub(S).normalize(), dA = W.clone().sub(E).normalize(), vira = (q, d) => Qt().setFromUnitVectors(V3(0, -1, 0).applyQuaternion(q), d).multiply(q), nB = vira(qB, dB), nA = vira(qA, dA); nA.slerp(base(dA, V3(0, 0, 1).applyQuaternion(qh), Qt()), k);
      bD.o.quaternion.copy(qT.invert().multiply(nB)); bD.c.quaternion.copy(nB.invert().multiply(nA)); bD.h.quaternion.copy(nA.invert().multiply(qh)); estica(bD, b / esc - D.L2); break;
    }
    G.p = p0; root.updateWorldMatrix(true, true); return G;
  };

  // caixas orientadas no mundo, por parte: [{ parte, c, a }]; filtro opcional por nome ('maoD', 'cabeca'...)
  G.caixas = (nomes = null) => { root.updateWorldMatrix(true, true); const R = []; for (const n in partes) { if (nomes && !nomes.includes(n)) continue; for (const m of partes[n]) { const e = m.matrixWorld.elements, d = (v) => [e[0] * v[0] + e[4] * v[1] + e[8] * v[2], e[1] * v[0] + e[5] * v[1] + e[9] * v[2], e[2] * v[0] + e[6] * v[1] + e[10] * v[2]]; for (const b of m.userData.caixas) { const c = d(b.c); R.push({ parte: n, c: [c[0] + e[12], c[1] + e[13], c[2] + e[14]], a: b.a.map(d) }); } } } return R; };

  // ---------- poses prontas ----------
  G.POSES = {
    guarda: P({ hy: -.1, tx: .06, ty: -.12, cy: .1, cx: .06, lz: .34, rz: -.3, lo: .1, ro: .1, Rx: -.35, Re: -1.5, Rz: .34, Rk: -.3, Lx: -.55, Le: -1.4, Lz: .3, Lk: -.3 }),
    armado: P({ hy: -.15, hz: -.2, tx: .1, ty: -.62, q: -.2, cy: .62, cx: .04, lz: .46, rz: -.48, lo: .1, ro: .16, la: .05, ra: .45, Rx: .5, Re: -1.75, Rz: .5, Lx: .2, Le: -2.0, Lz: .42, Lk: -.1 }),
    soco: P({ hy: -.22, hz: -.14, tx: .14, ty: .36, q: .14, cy: -.42, cx: -.04, lz: .56, rz: -.62, rp: .24, lo: .1, ro: .12, la: .05, ra: .2, Rx: -1.42, Re: -.25, Rz: .12, Ry: .1, Lx: .42, Le: -1.35, Lz: .42 }),
    apagado: P({ hy: -.05, tx: .3, tz: .04, cx: .5, cz: .1, Lx: -.36, Le: -.12, Lz: .16, Rx: -.32, Re: -.08, Rz: .2, lz: .1, rz: -.06, Lw: -.1, Rw: -.1 }),
    desperta: P({ hy: -.02, tx: -.12, cx: -.22, Lx: -.1, Lz: .62, Le: -1.0, Rx: -.1, Rz: .62, Re: -1.0, lo: .12, ro: .12, lz: .1, rz: -.1 }),
    imponente: P({ hy: -.03, tx: -.05, cx: .17, Lx: .06, Lz: .46, Le: -.5, Rx: .06, Rz: .46, Re: -.5, lo: .16, ro: .16, la: .25, ra: .25, lz: .08, rz: -.08 }),
  };
  G.reset = () => { root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); if (antena) antena.rotation.set(0, 0, 0); G.pose(P()); G.olhos(1); G.nucleoNoPeito(av ? .5 : 1); G_garras(0); return G; };
  return G.reset();
}

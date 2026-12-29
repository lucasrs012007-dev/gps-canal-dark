// Pecas do informativo 65N: anel sensor de forca no pulso, medidor 0 a 65 com a placa TRAVOU 65N e a assinatura no nucleo. Tudo funcao dos numeros passados em set().
import * as THREE from 'three';
import { vox, voxText, clamp, lerp, sm } from '../../engine/voxel/vox.js';
import { Lote, metal, PELE, anel, disco } from './nucleo.js';
import { passa } from './util.js';
const VERDE = new THREE.Color(0x36e07a), AMAR = new THREE.Color(0xffd21f), VERM = new THREE.Color(0xff2f22), CIANO = 0x58e0ff, _c = new THREE.Color();
// cor da escala: verde ate metade, amarelo, vermelho no limite
export const corForca = (k, o = _c) => (k < .5 ? o.copy(VERDE).lerp(AMAR, clamp(k * 2)) : o.copy(AMAR).lerp(VERM, clamp(k * 2 - 1)));

// ---------- anel sensor: vai preso no punho do guardiao (eixo y local), 16 leds em volta ----------
export function makeAnel(pai) {
  const q = new THREE.Group(); q.name = 'anel_sensor'; q.position.y = .1; pai.add(q); const L = new Lote(71, { pele: PELE.polido, b: .008 }); L.torno(0, 0, 0, 16, anel(.36, .46, -.11, .11, .02), 0xe9eef7, { eixo: 'y' }); for (const y of [-.12, .12]) L.torno(0, y, 0, 16, anel(.35, .48, -.03, .03, .01), 0x2c3650, { eixo: 'y' });
  q.add(L.malha(metal(0x888888, 50))); const leds = [...Array(16)].map((_, i) => { const a = i / 16 * 6.2832, m = vox(.1, .12, .04, 0x113344, Math.sin(a) * .465, -.06, Math.cos(a) * .465, { emissive: CIANO, ei: 1, cast: false }); m.rotation.y = a; q.add(m); return m; });
  // k = forca de 0 a 1; varre = volta de luz enquanto mede; trava = 1 pisca vermelho
  const set = (t, k = 0, trava = 0) => { leds.forEach((m, i) => { const f = (t * 1.6 + i / 16) % 1, on = .35 + 2.6 * Math.exp(-6 * f); corForca(k); if (k < .02) _c.set(CIANO); m.material.color.copy(_c).multiplyScalar(.5); m.material.emissive.copy(_c); m.material.emissiveIntensity = trava ? 1.6 + 1.4 * Math.sin(t * 34) : on; }); };
  q.visible = false; return { q, set };
}

// ---------- medidor da feira: almofada na frente do rosto, coluna de 13 luzes (5 N cada) e placa que bate em 65 ----------
export const MED = { x: -.38, y: 1.8, curso: .1 }; // face da almofada em repouso; afunda ate .1 u no limite
export function makeMedidor() {
  const q = new THREE.Group(), MT = 0x323b52, LT = 0xe0b451, Y = MED.y, CX = -.52, CZ = -.8; q.name = 'medidor';
  q.add(vox(1.1, .14, .8, MT, CX, 0, CZ), vox(.86, .1, .6, LT, CX, .14, CZ), vox(.2, 2.1, .2, MT, CX, .2, CZ)); // pe e coluna
  q.add(vox(.1, .16, .74, LT, -.68, Y - .08, CZ + .4), vox(.07, .44, .44, MT, -.68, Y - .22, 0)); // braco e apoio da mola
  const pad = new THREE.Group(); pad.name = 'almofada'; q.add(pad); const LA = new Lote(72, { b: .01 }); LA.torno(0, 0, 0, 8, disco(.33, -.1, -.02, .02), 0xd8433f, { eixo: 'x' }); LA.torno(0, 0, 0, 8, anel(.17, .25, -.02, -.008, .004), 0xfff6dc, { eixo: 'x' }); LA.torno(0, 0, 0, 8, disco(.09, -.02, -.006, .004), 0xfff6dc, { eixo: 'x' }); pad.add(LA.malha(metal(0x222222, 10)));
  const mola = [...Array(4)].map((_, i) => { const m = vox(1, .3 - .03 * (i % 2), .3 - .03 * (i % 2), i % 2 ? 0x9aa6bd : 0x6b7690, 0, 0, 0); q.add(m); return m; });
  // coluna de luzes
  const B0 = 2.42, DH = .15, H = 13 * DH; q.add(vox(.66, H + .24, .16, MT, CX, B0 - .12, CZ), vox(.74, .08, .2, LT, CX, B0 - .16, CZ), vox(.74, .08, .2, LT, CX, B0 + H + .08, CZ)); const seg = [...Array(13)].map((_, i) => { const m = vox(.46, DH - .03, .06, 0x1b2236, CX, B0 + i * DH + .015, CZ + .1, { emissive: 0x000000, ei: 1, cast: false }); q.add(m); return m; });
  const n0 = voxText('0', .05, 0xffffff, 1.2, { ei: .6 }), n65 = voxText('65', .062, 0xffd21f, 1.2, { ei: .7 }); n0.position.set(CX + .55, B0 + .16, CZ + .1); n65.position.set(CX + .78, B0 + H - .14, CZ + .1); for (const [n, w] of [[n0, .4], [n65, .84]]) q.add(vox(w, .58, .08, MT, n.position.x, n.position.y - .29, CZ + .02), n);
  const seta = new THREE.Group(); q.add(seta); seta.add(vox(.2, .1, .1, 0xffffff, -.1, -.05, 0, { emissive: 0xffffff, ei: .8 }), vox(.1, .2, .1, 0xffffff, .02, -.1, 0, { emissive: 0xffffff, ei: .8 }));
  // placa
  const P = new THREE.Group(), PW = 2.75, PH = 1.86, PY = B0 + H + .3; P.name = 'placa65'; P.position.set(CX + .1, PY, CZ + .05); q.add(P); P.add(vox(PW, PH, .14, MT, 0, 0, -.05), vox(PW - .16, PH - .16, .1, 0xc4222c, 0, .08, .02)); for (const s of [-1, 1]) for (const y of [.08, PH - .2]) P.add(vox(.12, .12, .06, LT, s * (PW / 2 - .14), y, .1));
  const a = voxText('TRAVOU', .064, 0xffffff, 1.4, { ei: .6 }), b = voxText('65N', .088, 0xffd21f, 1.4, { ei: .8 }), iso = voxText('ISO TS 15066', .026, 0xffffff, 1.2, { ei: .4 }); a.position.set(0, 1.47, .11); b.position.set(0, .8, .11); iso.position.set(0, .3, .11); P.add(a, b, iso);
  // n = newtons (0 a 65); bate = segundos desde que a placa bateu (negativo = deitada)
  const set = (t, n, bate = -1) => { const k = clamp(n / 65), dx = MED.curso * k; pad.position.set(MED.x - dx, Y, 0); const x0 = -.645, x1 = MED.x - dx - .1, w = (x1 - x0) / 4; mola.forEach((m, i) => { m.position.set(x0 + (i + .5) * w, Y - (i % 2 ? .135 : .15), 0); m.scale.x = Math.max(.004, w * .92); });
    seg.forEach((m, i) => { const on = clamp(n / 5 - i); corForca((i + .5) / 13); m.material.color.copy(_c).multiplyScalar(.12 + .5 * on); m.material.emissive.copy(_c); m.material.emissiveIntensity = on * (1.25 + (bate > 0 ? .6 * Math.sin(t * 30) : .2 * Math.sin(t * 19 + i))); }); seta.position.set(CX + .36, B0 + k * H, CZ + .16);
    const f = bate < -.12 ? 0 : clamp((bate + .12) / .12), q0 = bate > 0 ? .16 * Math.exp(-9 * bate) * Math.sin(bate * 42) : 0; P.rotation.x = -1.5 * (1 - f ** 3) + q0; P.visible = bate > -.12; P.scale.setScalar(bate > 0 ? 1 + .1 * Math.exp(-10 * bate) : 1); const g = bate > 0 ? .7 + .9 * Math.exp(-5 * bate) + .12 * Math.sin(t * 16) : .5; a.userData.mat.emissiveIntensity = b.userData.mat.emissiveIntensity = g; };
  q.visible = false; set(0, 0); return { q, pad, placa: P, set, w: PW, h: PH };
}

// ---------- etiqueta com seta para o anel ----------
export function makeEtiqueta() { const q = new THREE.Group(), tx = voxText('SENSOR', .036, 0xffffff, 1.3, { ei: .6 }); q.add(vox(1.5, .44, .08, 0x1d2438, 0, -.22, -.06), vox(1.56, .05, .1, CIANO, 0, -.25, -.05, { emissive: CIANO, ei: .9 }), vox(.045, .2, .045, CIANO, 0, -.44, -.04, { emissive: CIANO, ei: 1.2 }), tx); q.visible = false; return q; }

// ---------- assinatura: vidro escuro na frente do nucleo; o traco corre como caneta e so entao o selo acende ----------
// rubrica sem letra nenhuma: a marca do avo continua segredo ate o fim
const RUB = [...Array(64)].map((_, i) => { const u = i / 63, a = u * 6.2832 * 3.2; return u < .78 ? [-.34 + u * .68 + .055 * Math.sin(a), .075 * Math.cos(a) * (1 - .45 * u) + .02 * Math.sin(u * 9)] : [.19 - (u - .78) * 2.3, -.1 + .02 * Math.sin((u - .78) * 16)]; });
export function makeAssinatura(pai) {
  const q = new THREE.Group(); q.name = 'assinatura'; q.position.set(.05, -.2, .46); pai.add(q); const vd = vox(.96, .42, .03, 0x0c1a30, 0, -.21, 0, { emissive: 0x0b2a48, ei: .6, cast: false }), bo = [[.99, .022, 0, .2], [.99, .022, 0, -.222], [.022, .42, .49, -.21], [.022, .42, -.49, -.21]].map(([w, h, x, y]) => vox(w, h, .045, CIANO, x, y, 0, { emissive: CIANO, ei: 1.1, cast: false })); q.add(vd, ...bo);
  const tr = RUB.map(([x, y]) => { const m = vox(.024, .024, .02, 0xffffff, x - .04, y - .0, .025, { emissive: 0xbff4ff, ei: 1.6, cast: false, recv: false }); q.add(m); return m; }), varre = vox(.02, .4, .03, 0xffffff, 0, -.2, .03, { emissive: CIANO, ei: 2.4, cast: false, recv: false }); q.add(varre);
  const selo = new THREE.Group(); selo.position.set(.36, .0, .05); q.add(selo); for (const [x, y] of [[-2, 0], [-1, -1], [0, -2], [1, -1], [2, 0], [3, 1], [4, 2]]) selo.add(vox(.036, .05, .03, 0x36e07a, x * .028 - .02, y * .028, 0, { emissive: 0x36e07a, ei: 2, cast: false, recv: false }));
  // abre 0..1 = vidro sobe; k 0..1 = quanto da rubrica ja foi escrita; ok = segundos desde o selo
  const set = (t, abre, k, ok = -1) => { q.visible = abre > .01; if (!q.visible) return; q.scale.set(.86 * lerp(.4, 1, clamp(abre)), .86 * Math.max(.02, abre), .86); tr.forEach((m, i) => { const u = k * 64 - i; m.visible = u > 0; m.material.emissiveIntensity = 1.1 + 2.4 * Math.exp(-Math.max(0, u) * .25) + (ok > 0 ? 1.2 * Math.exp(-5 * ok) : 0); }); varre.visible = k > 0 && k < 1 || k <= 0; varre.position.x = k <= 0 ? .46 * Math.sin(t * 9) : RUB[Math.min(63, Math.floor(k * 64))][0] - .04; selo.visible = ok > 0; selo.scale.setScalar(ok > 0 ? Math.max(.01, passa(ok / .14)) : .01); for (const m of bo) { m.material.emissive.set(ok > 0 ? 0x36e07a : CIANO); m.material.emissiveIntensity = 1 + .4 * Math.sin(t * 13) + (ok > 0 ? 1.5 * Math.exp(-6 * ok) : 0); } };
  q.visible = false; return { q, set };
}

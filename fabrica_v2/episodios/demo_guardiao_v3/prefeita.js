// Prefeita voxel (personagem original da demo): casaco vinho com gola de pele, faixa azul e dourada, coque grisalho, cartolinha com engrenagem, oculos redondos.
// Mesma interface do makeZeca (reset, P, mix, keys, pose, breath, face, gait, idle), mais POSES, garra(lado, k) e alcanca(P, alvo, lado).
import * as THREE from 'three';
import { vox, clamp, lerp, outBack } from '../../engine/voxel/vox.js';

const SK = 0xf0b48c, SK2 = 0xdf9870, VN = 0x8c1f40, VN2 = 0x6d1732, PEL = 0xfff3e2, PEL2 = 0xf1dfc8, OU = 0xf0b93a, OU2 = 0xc98f22, AZ = 0x2450b0, CB = 0xb4b4c8, CB2 = 0x9493ae, PT = 0x2a2138, LUV = 0x35203f, BT = 0x2b1d2c, WH = 0xffffff, BATOM = 0xc4213f;
export const L1 = .42, L2 = .36, PEGA = .272; // braco, antebraco e distancia do pulso ao centro da bola segurada
const _a = new THREE.Vector3();

export function makePrefeita() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const piv = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const hip = piv(body, 0, .78, 0), torso = piv(hip, 0, 0, 0);
  // casaco: cintura marcada, ombros, gola de pele, botoes, faixa de prefeita em diagonal com medalha
  torso.add(vox(.62, .2, .4, VN, 0, 0, 0), vox(.58, .2, .38, VN, 0, .19, 0), vox(.68, .34, .44, VN, 0, .38, 0), vox(.64, .08, .425, PT, 0, .13, 0), vox(.13, .13, .05, OU, 0, .105, .215), vox(.06, .06, .06, OU2, 0, .14, .215), vox(.28, .1, .28, SK2, 0, .7, 0));
  torso.add(vox(.74, .13, .5, PEL, 0, .655, -.005), vox(.84, .1, .4, PEL2, 0, .6, -.01), vox(.17, .22, .03, VN2, .14, .42, .225), vox(.17, .22, .03, VN2, -.14, .42, .225), vox(.12, .2, .035, 0xdfe8ff, 0, .44, .222), vox(.09, .09, .05, OU, 0, .56, .25), vox(.05, .05, .06, AZ, 0, .58, .252), vox(.6, .12, .1, PEL2, 0, .7, -.22));
  for (let i = 0; i < 8; i++) { const x = -.27 + i * .077, y = .56 - i * .066; torso.add(vox(.1, .15, .03, AZ, x, y - .075, .262 - (i > 4 ? .024 : 0)), vox(.1, .035, .036, OU, x, y + .06, .264 - (i > 4 ? .024 : 0)), vox(.1, .035, .036, OU, x, y - .095, .264 - (i > 4 ? .024 : 0))); }
  const med = piv(torso, .285, .05, .262); for (let i = 0; i < 8; i++) { const m = vox(.05, .05, .03, OU2, 0, -.025, 0), a = i / 8 * 6.2832; m.position.x = Math.cos(a) * .085; m.position.y = Math.sin(a) * .085; m.rotation.z = a; med.add(m); } med.add(vox(.13, .13, .04, OU, 0, -.065, 0), vox(.05, .05, .05, AZ, 0, -.025, 0));
  // saia do casaco em 4 abas: frente e costas acompanham as pernas
  const ab = (x, z, w, d, sx) => { const g = piv(hip, x, .02, z); g.add(vox(w, .5, d, sx ? VN2 : VN, 0, -.5, 0), vox(w + .012, .05, d + .03, OU2, 0, -.53, 0)); return g; };
  const abF1 = ab(.165, .2, .33, .07), abF2 = ab(-.165, .2, .33, .07), abT = ab(0, -.21, .68, .07), abE = ab(.335, 0, .06, .37, 1), abD = ab(-.335, 0, .06, .37, 1);
  for (let i = 0; i < 3; i++) abF1.add(vox(.05, .05, .03, OU, -.1, -.12 - i * .13, .045));
  const arm = (sx) => {
    const s = piv(torso, sx * .455, .62, 0); s.add(vox(.24, L1 - .02, .26, VN, 0, -L1 + .06, 0)); const e = piv(s, 0, -L1, 0); e.add(vox(.2, L2 - .06, .22, VN, 0, -L2 + .08, 0), vox(.26, .11, .28, PEL, 0, -L2 + .01, 0));
    const h = piv(e, 0, -L2, 0), palma = vox(.2, .16, .19, LUV, 0, -.16, 0); h.add(palma); const polegar = vox(.06, .12, .08, LUV, -sx * .12, -.13, .04); h.add(polegar);
    // garra: 3 dedos na frente, polegar atras, em volta de uma bola de .22
    const g = new THREE.Group(); h.add(g); for (let i = -1; i < 2; i++) g.add(vox(.055, .2, .05, LUV, i * .064, -.34, .137), vox(.055, .05, .1, LUV, i * .064, -.375, .1)); g.add(vox(.07, .18, .05, LUV, 0, -.32, -.137), vox(.17, .04, .28, LUV, 0, -.16, 0)); g.visible = false;
    const fi = vox(.07, .2, .08, LUV, 0, -.34, .03); fi.visible = false; h.add(fi); const pega = piv(h, 0, -PEGA, 0); return { s, e, h, fi, g, palma, polegar, pega }; };
  const leg = (sx) => { const s = piv(hip, sx * .15, .02, 0); s.add(vox(.23, .38, .26, PT, 0, -.36, 0)); const k = piv(s, 0, -.36, 0); k.add(vox(.22, .28, .25, BT, 0, -.27, 0), vox(.25, .07, .28, PEL2, 0, -.07, 0)); const f = piv(k, 0, -.27, 0); f.add(vox(.24, .1, .36, BT, 0, -.1, .07), vox(.23, .11, .26, BT, 0, -.02, 0), vox(.18, .05, .1, 0x15101c, 0, -.15, -.08), vox(.25, .05, .2, 0x15101c, 0, -.15, .15), vox(.1, .06, .03, OU, 0, -.06, .26)); return { s, k, f }; };
  const aL = arm(1), aR = arm(-1), lL = leg(1), lR = leg(-1), head = piv(torso, 0, .78, 0);
  // cabeca: rosto fino, cabelo grisalho com topete lateral e coque, brincos de perola
  head.add(vox(.74, .7, .7, SK, 0, 0, 0), vox(.8, .42, .44, CB, 0, .32, -.17), vox(.8, .16, .74, CB, 0, .62, -.02), vox(.78, .34, .1, CB2, 0, .08, -.345), vox(.3, .1, .09, CB, .22, .58, .36), vox(.24, .08, .08, CB2, .02, .61, .36), vox(.1, .4, .16, CB, .4, .2, .275), vox(.1, .4, .16, CB, -.4, .2, .275), vox(.12, .13, .18, CB2, .42, .12, .27), vox(.12, .13, .18, CB2, -.42, .12, .27), vox(.1, .15, .09, CB, .345, .47, .355), vox(.12, .1, .08, CB, -.32, .575, .355), vox(.1, .3, .2, CB, .39, .34, .14), vox(.1, .3, .2, CB, -.39, .34, .14), vox(.12, .16, .2, CB2, .41, .3, -.14), vox(.12, .16, .2, CB2, -.41, .3, -.14), vox(.13, .13, .18, CB, .43, .43, -.02), vox(.13, .13, .18, CB, -.43, .43, -.02));
  head.add(vox(.36, .3, .36, 0xcac9dc, .2, .8, -.14), vox(.26, .1, .26, 0xcac9dc, .2, 1.08, -.14), vox(.4, .08, .4, OU, .2, .775, -.14), vox(.1, .2, .38, CB2, .19, .8, -.14), vox(.3, .3, .12, CB, 0, .3, -.42), vox(.07, .34, .1, CB2, -.15, .1, -.4), vox(.07, .34, .1, CB2, .15, .1, -.4)); // coque com presilha
  for (const s of [-1, 1]) head.add(vox(.07, .16, .15, SK2, s * .395, .27, .02), vox(.08, .08, .08, WH, s * .43, .12, .1, { emissive: WH, ei: .3 }), vox(.05, .08, .05, OU, s * .43, .2, .1), vox(.14, .06, .02, 0xff8c86, s * .255, .175, .352));
  const nose = vox(.09, .12, .11, SK2, 0, .25, .39); head.add(nose, vox(.035, .035, .02, 0x7a4632, .19, .1, .354));
  // cartolinha inclinada com broche de engrenagem
  const cap = piv(head, -.13, .77, .03); cap.rotation.z = .17; cap.rotation.x = -.05; cap.add(vox(.6, .05, .58, VN2, 0, 0, 0), vox(.4, .3, .38, VN2, 0, .05, 0), vox(.42, .09, .4, OU, 0, .06, 0), vox(.42, .04, .4, VN, 0, .34, 0)); const br = piv(cap, .1, .16, .215); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, m = vox(.05, .05, .04, OU, Math.cos(a) * .1, Math.sin(a) * .1 - .025, 0); m.rotation.z = a; br.add(m); } br.add(vox(.15, .15, .05, OU2, 0, -.075, 0), vox(.06, .06, .07, AZ, 0, -.03, 0)); const pena = piv(cap, -.2, .12, -.02); pena.rotation.z = .35; pena.add(vox(.05, .4, .1, PEL, 0, 0, 0), vox(.055, .14, .06, AZ, 0, .36, 0));
  // olhos com sombra, cilios e oculos redondos
  const eye = (sx) => { const g = piv(head, sx * .18, .39, .355), w = vox(.2, .2, .03, WH, 0, -.1, 0, { emissive: WH, ei: .38 }), p = vox(.1, .125, .03, 0x23406b, 0, -.0625, .02), gl = vox(.035, .04, .02, WH, .025, .015, .04), lid = vox(.215, .24, .05, 0xc98aa6, 0, -.12, .012), x1 = vox(.24, .06, .04, 0x1c1410, 0, -.03, .02), x2 = x1.clone(); x1.rotation.z = .78; x2.rotation.z = -.78; x1.position.y = x2.position.y = 0; g.add(w, p, gl, lid, x1, x2, vox(.24, .035, .06, 0x2a1a24, 0, .1, .015), vox(.07, .05, .06, 0x2a1a24, sx * .135, .115, .02), vox(.05, .05, .05, 0x2a1a24, sx * .165, .15, .02)); return { g, w, p, gl, lid, x1, x2 }; };
  const eL = eye(1), eR = eye(-1), oc = piv(head, 0, .385, .43); for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, m = vox(.078, .034, .035, OU, 0, 0, 0, { emissive: OU, ei: .12, cast: false }); m.position.set(s * .18 + Math.cos(a) * .148, Math.sin(a) * .148, 0); m.rotation.z = a + Math.PI / 2; oc.add(m); } oc.add(vox(.03, .03, .36, OU, s * .365, 0, -.18), vox(.06, .03, .035, OU, s * .345, 0, 0)); } oc.add(vox(.07, .035, .035, OU, 0, .01, 0));
  const bL = vox(.22, .045, .06, 0x8a8fa2, .18, .55, .365), bR = vox(.22, .045, .06, 0x8a8fa2, -.18, .55, .365); head.add(bL, bR);
  const mouth = piv(head, 0, .1, .355), mIn = vox(1, 1, .03, 0x6b1420, 0, -.5, 0), mT = vox(1, 1, .02, WH, 0, 0, .012), mTg = vox(1, 1, .02, 0xff6b7d, 0, 0, .012), lb1 = vox(1, 1, .035, BATOM, 0, 0, 0), lb2 = vox(1, 1, .035, BATOM, 0, 0, 0), cL = vox(.05, .05, .03, BATOM, 0, 0, 0), cR = cL.clone(); mouth.add(mIn, mT, mTg, lb1, lb2, cL, cR);
  const Z = { root, body, hip, torso, head, aL, aR, lL, lR, mouth, cap, nose, abas: [abF1, abF2, abT, abE, abD], crush: () => {} };
  for (const [n, o] of Object.entries({ quadril: hip, tronco: torso, cabeca: head, bracoE: aL.s, antebracoE: aL.e, maoE: aL.h, bracoD: aR.s, antebracoD: aR.e, maoD: aR.h, coxaE: lL.s, canelaE: lL.k, peE: lL.f, coxaD: lR.s, canelaD: lR.k, peD: lR.f })) o.name = n;
  // garra('E'|'D', aberta): mostra os dedos em volta da bola no lugar da mao fechada
  Z.garra = (lado, on = true) => { const A = lado === 'D' ? aR : aL; A.g.visible = !!on; A.polegar.visible = !on; A.fi.visible = false; };
  Z.reset = () => { root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); for (const g of [body, hip, torso, head, aL.s, aL.e, aL.h, aR.s, aR.e, aR.h, lL.s, lL.k, lL.f, lR.s, lR.k, lR.f]) g.rotation.set(0, 0, 0); body.position.set(0, 0, 0); hip.position.set(0, .755, 0); head.scale.set(1, 1, 1); head.position.set(0, .78, 0); aL.fi.visible = aR.fi.visible = false; Z.garra('E', false); Z.garra('D', false); torso.scale.set(1, 1, 1); Z.ph = null; };
  Z.face = ({ open = 1, px = 0, py = 0, brow = 0, browA = 0, mouth: m = 'smile', mo = .5, dizzy = false, t = 0 }) => {
    const ph = (t + 1.1) % 3.1, bl = ph < .13 ? Math.sin(ph / .13 * Math.PI) : 0, o = clamp(open * (1 - bl) * .97); // palpebra um pouco baixa: ar de superior
    for (const e of [eL, eR]) { e.p.position.x = px * .05; e.p.position.y = py * .04; e.gl.position.set(px * .05 + .028, py * .04 + .035, .04); e.x1.visible = e.x2.visible = dizzy; e.p.visible = e.gl.visible = !dizzy && o > .3; const lh = .205 * (1 - o) + .028; e.lid.visible = !dizzy; e.lid.scale.y = lh; e.lid.position.y = .1 - lh / 2; e.w.scale.y = .2 * (1 + Math.max(0, open - 1) * .5); }
    bL.position.y = bR.position.y = .585 + brow * .05; bL.rotation.z = -.12 - browA * .5; bR.rotation.z = .12 + browA * .5;
    const S = { smile: [.28, .05, 1, 0], grin: [.34, .13 + mo * .05, 1, 1], o: [.14 + mo * .07, .14 + mo * .1, 0, 1], flat: [.24, .045, 0, 0], sad: [.24, .05, -1, 0], scream: [.32, .21 + mo * .05, 0, 1], squash: [.26, .09, 0, 0] }[m];
    mIn.scale.set(S[0], S[1], .03); mIn.position.set(0, 0, 0); lb1.scale.set(S[0] + .03, .035, .035); lb1.position.set(0, S[1] / 2, .004); lb2.scale.set(S[0] * .8, .04, .035); lb2.position.set(0, -S[1] / 2, .004); mT.visible = m === 'grin' || m === 'scream'; mT.scale.set(S[0] * .86, S[1] * .3, .02); mT.position.set(0, S[1] * .3, .012); mTg.visible = m === 'scream' || m === 'grin' || m === 'o'; mTg.scale.set(S[0] * .5, S[1] * .28, .02); mTg.position.set(0, -S[1] * .28, .012);
    cL.visible = cR.visible = S[2] !== 0; const cy = S[2] * (S[1] / 2 + .025); cL.position.set(S[0] / 2 + .02, cy, .004); cR.position.set(-S[0] / 2 - .02, cy, .004);
  };
  // ---------- pose por numeros, mesmas chaves do Zeca ----------
  const REST = { hy: .755, hz: 0, hx: 0, tx: 0, ty: 0, tz: 0, cx: 0, cy: 0, cz: 0, ly: 0, lz: .02, lp: 0, ry: 0, rz: -.02, rp: 0, lo: 0, ro: 0, Lx: 0, Ly: 0, Lz: .16, Le: -.2, Lk: 0, Rx: 0, Ry: 0, Rz: .16, Re: -.2, Rk: 0 };
  Z.P = (o = {}) => ({ ...REST, ...o }); Z.mix = (a, b, k) => { const o = {}; for (const n in REST) o[n] = lerp(a[n], b[n], k); return o; };
  Z.keys = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = K[i][2]; return Z.mix(K[i - 1][1], K[i][1], e === 'back' ? outBack(Math.pow(u, 1.6) * (1.6 - .6 * u)) : e === 'in' ? u * u : e === 'out' ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u)); } return K.at(-1)[1]; };
  const ik = (L, sx, y, z, p, o, hy, hz) => { const dy = y + .15 - (hy + .02), dz = z - hz, D = clamp(Math.hypot(dy, dz), .16, .6295), fi = Math.atan2(dz, -dy), al = Math.acos(clamp((.1296 + D * D - .0729) / (.72 * D), -1, 1)), kn = Math.PI - Math.acos(clamp((.1296 + .0729 - D * D) / .1944, -1, 1)), a = -(fi + al); L.s.rotation.set(a, 0, sx * o); L.k.rotation.set(kn, 0, 0); L.f.rotation.set(p - a - kn, 0, 0); return a; };
  Z.pose = (P) => {
    hip.position.set(P.hx, P.hy, P.hz); torso.rotation.set(P.tx, P.ty, P.tz); head.rotation.set(P.cx, P.cy, P.cz); const a = ik(lL, 1, P.ly, P.lz, P.lp, P.lo, P.hy, P.hz), b = ik(lR, -1, P.ry, P.rz, P.rp, P.ro, P.hy, P.hz);
    aL.s.rotation.set(P.Lx, P.Ly, P.Lz); aL.e.rotation.set(P.Le, 0, P.Lk); aR.s.rotation.set(P.Rx, -P.Ry, -P.Rz); aR.e.rotation.set(P.Re, 0, -P.Rk);
    const lim = (x) => Math.min(-.05, x + .1), kz = (l) => Math.min(0, Math.asin(clamp(Math.sin(l) * .36 / .5, -1, 1))); abF1.rotation.x = lim(Math.min(kz(a), a * .8)); abF2.rotation.x = lim(Math.min(kz(b), b * .8)); abT.rotation.x = Math.max(.05, Math.max(a + lL.k.rotation.x * .45, b + lR.k.rotation.x * .45)); abE.rotation.z = .1 + Math.max(0, P.lo); abD.rotation.z = -.1 - Math.max(0, P.ro); Z.p = P; return P; };
  Z.gait = (ph, S = .22, o = {}) => {
    const T = Math.PI * 2, foot = (u) => { u -= Math.floor(u); if (u < .5) return [0, S * (1 - 4 * u), 0]; const v = (u - .5) * 2, e = v - Math.sin(v * T) / T * 2; return [Math.sin(v * Math.PI) ** 1.5 * (.08 + S * .3), S * (2 * e - 1), .95 * Math.sin(v * T) * Math.sin(v * Math.PI) * (v < .5 ? 1 : .6)]; };
    const l = foot(ph), r = foot(ph + .5), c2 = Math.cos(ph * T * 2), lag = Math.cos(ph * T - .35), el = Math.cos(ph * T - .8), A = o.arm ?? S * 2, lo = .13 + Math.sqrt(.612 * .612 - S * S), hi = .742; Z.ph = ph;
    return Z.P({ hy: lerp(lo, hi, .5 - c2 * .5) - .004, hx: -.03 * Math.sin(ph * T), ly: l[0], lz: l[1], lp: l[2], ry: r[0], rz: r[1], rp: r[2], Lx: A * lag, Rx: -A * lag, Le: -.4 + .25 * el, Re: -.4 - .25 * el, Lz: .17, Rz: .17, ty: .1 * lag, tz: .045 * Math.sin(ph * T), tx: (o.lean ?? -.04) + .02 * Math.cos(ph * T * 2 - .7), cy: -.07 * lag, cx: -.05 + .03 * Math.cos(ph * T * 2 - 1.4), cz: -.03 * Math.sin(ph * T - .5) }); };
  // parada: peito estufado, queixo alto, peso numa perna
  Z.breath = (t, o = {}) => { const b = Math.sin(t * 2.9), b2 = Math.sin(t * 2.9 - .7), w = Math.sin(t * 1.1); torso.scale.set(1 + .008 * b, 1 + .018 * b, 1 + .026 * b); return Z.P({ hy: .745 + .005 * b, hx: .025 * w, tz: -.022 * w, tx: -.05 - .012 * b, cx: -.05 + .025 * b2, cz: .04 + .02 * w, Lz: .17 + .03 * b, Rz: .17 + .03 * b, Lx: .03 * b2, Rx: .03 * b2, Le: -.24 - .05 * b2, Re: -.24 - .05 * b2, ...o }); };
  Z.idle = (t) => Z.pose(Z.breath(t));
  // so os membros que mudam: use P({ ...breath(t), ...POSES.vaidosa })
  Z.POSES = { vaidosa: { Lx: .3, Ly: 0, Lz: .78, Le: -.55, Lk: -1.75, tz: .03, cz: .08, cx: -.1 }, acena: { Rx: -2.5, Rz: .45, Re: -.55, Rk: .1, cz: -.08 }, triunfo: { Lx: -2.35, Lz: .5, Le: -.35, Rx: -2.35, Rz: .5, Re: -.35, tx: -.12, cx: -.14 }, susto: { Lx: -1.1, Lz: .5, Le: -1.5, Rx: -1.1, Rz: .5, Re: -1.5, tx: -.16, cx: .05 }, aponta: { Rx: -1.45, Rz: .12, Re: -.12, ty: .18, cy: -.1 } };
  // ---------- mao no alvo: cinematica inversa fechada do braco (ombro + cotovelo), inclina o tronco so se faltar alcance ----------
  // devolve uma pose nova; Z.erro = distancia final (u) entre o centro da pega e o alvo
  Z.alcanca = (P, alvo, lado = 'E', { garra = true } = {}) => {
    const D = lado === 'D', A = D ? aR : aL, k = D ? 'R' : 'L', sx = D ? -1 : 1, B2 = L2 + PEGA, MAX = L1 + B2 - .004; let o = { ...P }, d;
    const mede = () => { Z.pose(o); root.updateWorldMatrix(true, true); d = torso.worldToLocal(_a.copy(alvo).clone()).sub(A.s.position); return d.length(); };
    let len = mede(); if (len > MAX) { let lo = 0, hi = 1; const b = { ...o }, f = (u) => { o = { ...b, tx: b.tx + .5 * u, hz: b.hz + .12 * u, cx: b.cx - .3 * u, ty: b.ty - sx * .35 * u }; return mede(); }; if (f(1) < MAX) { for (let i = 0; i < 18; i++) { const c = (lo + hi) / 2; if (f(c) < MAX) hi = c; else lo = c; } f(hi); } len = d.length(); }
    len = clamp(len, Math.abs(L1 - B2) + .02, MAX); const co = clamp((len * len - L1 * L1 - B2 * B2) / (2 * L1 * B2), -1, 1), e = -Math.acos(co), vy = -L1 - B2 * Math.cos(e), vz = -B2 * Math.sin(e), dx = clamp(d.x, -len * .998, len * .998);
    // reparte o desvio lateral entre giro (Ly) e abertura (Lz): tem solucao em toda a esfera de alcance e nao salta
    const b = Math.asin(clamp(dx * vz / (len * len), -1, 1)), c = Math.asin(clamp(-dx * vy / (len * len * Math.max(1e-4, Math.cos(b))), -1, 1)), wy = vy * Math.cos(c), wz = vy * Math.sin(c) * Math.sin(b) + vz * Math.cos(b), a = Math.atan2(d.z, d.y) - Math.atan2(wz, wy);
    o[k + 'x'] = Math.atan2(Math.sin(a), Math.cos(a)); o[k + 'y'] = sx * b; o[k + 'z'] = sx * c; o[k + 'e'] = e; o[k + 'k'] = 0; if (o[k + 'x'] > 1.6) o[k + 'x'] -= Math.PI * 2;
    Z.pose(o); if (garra) Z.garra(lado, true); root.updateWorldMatrix(true, true); Z.erro = A.pega.getWorldPosition(new THREE.Vector3()).distanceTo(alvo); return o; };
  // posicao no mundo do centro da pega
  Z.mao = (lado = 'E') => { root.updateWorldMatrix(true, true); return (lado === 'D' ? aR : aL).pega.getWorldPosition(new THREE.Vector3()); };
  Z.reset(); Z.face({}); return Z;
}
export const alcanca = (M, P, alvo, lado, opt) => M.alcanca(P, alvo, lado, opt);

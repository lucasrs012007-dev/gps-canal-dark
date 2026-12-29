// Boca separada da emocao. Abertura = volume da voz (60 valores por segundo no manifest) x forma da letra; no silencio a boca fecha sempre.
// A emocao (olhos, sobrancelha) nunca abre a boca: so escolhe se o canto da linha fechada sobe ou desce.
import { clamp, lerp, sm } from '../../engine/voxel/vox.js';
// [largura, altura, dentes, lingua]
const F = { A: [.3, .25, 1, 1], E: [.36, .17, 1, 1], I: [.38, .11, 1, 0], O: [.21, .23, 0, 1], U: [.15, .15, 0, 0], M: [.27, 0, 0, 0], F: [.27, .05, 1, 0], S: [.32, .085, 1, 0], L: [.3, .13, 1, 1], K: [.28, .14, 0, 1] };
const LETRA = { a: 'A', e: 'E', i: 'I', o: 'O', u: 'U', m: 'M', b: 'M', p: 'M', f: 'F', v: 'F', s: 'S', z: 'S', c: 'K', g: 'K', q: 'K', j: 'S', x: 'S', t: 'S', d: 'L', n: 'L', l: 'L', r: 'L', h: null };
const formas = (w) => { const L = []; for (const c of w.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')) { const f = LETRA[c]; if (f && L.at(-1)?.f !== f) L.push({ f, p: 'AEIOU'.includes(f) ? 2.2 : 1 }); } return L; };
export function falas(M) {
  const V = M.boca, N = V.length, W = M.words.map((w) => { const L = formas(w.fala ?? w.w), S = L.reduce((a, l) => a + l.p, 0); let t = w.start; return { ...w, quem: w.quem ?? 'zeca', L: L.map((l) => { const d = (w.end - w.start) * l.p / S, o = { f: l.f, a: t, b: t + d }; t += d; return o; }) }; });
  const vol = (t) => { const x = clamp(t * 60, 0, N - 1), i = Math.floor(x); return lerp(V[i], V[Math.min(N - 1, i + 1)], x - i); };
  // boca de quem fala no instante t; null = calado (boca fechada)
  return (t, quem = 'zeca') => { const w = W.find((q) => q.quem === quem && t >= q.start - .02 && t < q.end + .03); if (!w) return null; const v = vol(t); if (v <= .02) return null; const i = Math.max(0, w.L.findIndex((l) => t < l.b)), l = t >= w.L.at(-1).b ? w.L.at(-1) : w.L[i], n = w.L[Math.min(w.L.length - 1, w.L.indexOf(l) + 1)], k = sm(l.b - .045, l.b, t) * .5, a = F[l.f], b = F[n.f], m = (j) => lerp(a[j], b[j], k); return { w: m(0), h: m(1) * (.3 + .8 * v), dente: a[2], lingua: a[3], v }; };
}
// aplica nos cubos da boca (Zeca, mini-Zeca ou prefeita). curva: -1 canto caido, +1 sorriso. treme: medo segura a boca cerrada tremendo
export function poeBoca(q, b, curva = 0, t = 0, treme = 0) {
  const pref = q.mouth.children.length > 5, c = q.mouth.children, [mIn, mT, mTg] = c, cL = c.at(-2), cR = c.at(-1), e = pref ? .86 : 1, aberta = b && b.h > .035, w = (aberta ? b.w : .27 + .05 * Math.abs(curva)) * e, h = aberta ? b.h * e : .042;
  mIn.scale.set(w, h, .03); mIn.position.set(0, 0, 0); mIn.rotation.z = aberta ? 0 : treme * .09 * Math.sin(t * 41); mT.visible = !!(aberta && b.dente && h > .07); mT.scale.set(w * .86, h * .3, .02); mT.position.set(0, h * .33, .012); mTg.visible = !!(aberta && b.lingua && h > .1); mTg.scale.set(w * .5, h * .28, .02); mTg.position.set(0, -h * .32, .012);
  if (pref) { const [l1, l2] = [c[3], c[4]]; l1.scale.set(w + .03, .035, .035); l1.position.set(0, h / 2, .004); l2.scale.set(w * .8, .04, .035); l2.position.set(0, -h / 2, .004); }
  const cy = curva * (h / 2 + .016); cL.visible = cR.visible = Math.abs(curva) > .15 && !(aberta && curva < 0); cL.position.set(w / 2 + .02, cy + (aberta ? 0 : treme * .01 * Math.sin(t * 41)), pref ? .004 : 0); cR.position.set(-w / 2 - .02, cy - (aberta ? 0 : treme * .01 * Math.sin(t * 41)), pref ? .004 : 0); q.mouth.position.y = pref ? .1 : .12; q.abertura = aberta ? +h.toFixed(4) : 0; return q.abertura;
}
export const CURVA = { smile: 1, grin: 1, o: -.3, flat: 0, sad: -1, scream: -1, squash: -.6 };

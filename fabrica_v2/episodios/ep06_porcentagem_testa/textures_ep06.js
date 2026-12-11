// Fundos e props procedurais EP06: cenario claro saturado, sensacao 3D por perspectiva.
// Deterministico: tudo e funcao pura de (ctx, t, W, H).
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function ceu(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#35b6ff'); g.addColorStop(.62, '#bff3ff'); g.addColorStop(.63, '#ffd166'); g.addColorStop(1, '#ff9f43');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(W * .86, H * .1, W * .09, 0, 7); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .008; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const [x, y, s] of [[.14, .09, 1], [.55, .06, .7], [.3, .17, .55]]) {
    ctx.beginPath(); ctx.ellipse(W * x, H * y, W * .13 * s, H * .028 * s, 0, 0, 7);
    ctx.ellipse(W * (x + .07), H * (y - .012), W * .09 * s, H * .024 * s, 0, 0, 7); ctx.fill();
  }
}
export function predios(ctx, W, H) {
  const cols = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#a78bfa', '#54a0ff', '#ff9ff3'];
  for (let i = 0; i < 6; i++) {
    const w = W * .19, x = i * W * .175 - W * .03, h = H * (.3 + ((i * 37) % 10) / 38), y = H * .63 - h;
    ctx.fillStyle = cols[i]; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath();
    ctx.moveTo(x + w, y); ctx.lineTo(x + w + W * .035, y - H * .025);
    ctx.lineTo(x + w + W * .035, H * .63 - H * .025); ctx.lineTo(x + w, H * .63); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = W * .006; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#eafcff';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++)
      ctx.fillRect(x + w * .16 + c * w * .42, y + h * .12 + r * h * .2, w * .24, h * .11);
  }
}
export function interior(ctx, W, H, parede = '#ffe8a3', chao = '#e07a3f') {
  ctx.fillStyle = parede; ctx.fillRect(0, 0, W, H * .68);
  ctx.fillStyle = chao; ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H * .68); ctx.lineTo(W, H * .68); ctx.lineTo(W, H); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = W * .005;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(W * i / 5, H); ctx.lineTo(W * .5 + (W * i / 5 - W * .5) * .55, H * .68); ctx.stroke(); }
  ctx.fillStyle = '#8be9ff'; rr(ctx, W * .06, H * .07, W * .34, H * .3, W * .02); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .012; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W * .23, H * .07); ctx.lineTo(W * .23, H * .37);
  ctx.moveTo(W * .06, H * .22); ctx.lineTo(W * .4, H * .22); ctx.stroke();
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(W * .32, H * .15, W * .045, 0, 7); ctx.fill();
}
export function quarto(ctx, W, H) {
  interior(ctx, W, H, '#ffe3ec', '#c97b4a');
  // cama com cobertor
  ctx.fillStyle = '#54a0ff'; rr(ctx, W * .04, H * .60, W * .92, H * .16, W * .03); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .01; ctx.stroke();
  ctx.fillStyle = '#fff'; rr(ctx, W * .08, H * .565, W * .3, H * .06, W * .03); ctx.fill(); ctx.stroke();
  rr(ctx, W * .62, H * .565, W * .3, H * .06, W * .03); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff6b81'; ctx.font = `900 ${W * .07}px Arial`; ctx.textAlign = 'center';
  ctx.fillText('<3', W * .5, H * .685);
}
export function onibus(ctx, W, H) {
  ctx.fillStyle = '#c7f0ff'; ctx.fillRect(0, 0, W, H * .66);
  ctx.fillStyle = '#57606f'; ctx.fillRect(0, H * .66, W, H * .34);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#eafcff'; rr(ctx, W * (.05 + i * .33), H * .10, W * .27, H * .30, W * .03); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = W * .01; ctx.stroke();
    ctx.fillStyle = '#ff9f43'; ctx.fillRect(W * (.05 + i * .33), H * .34, W * .27, H * .06);
  }
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .014;
  ctx.beginPath(); ctx.moveTo(0, H * .46); ctx.lineTo(W, H * .46); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(W * (.12 + i * .25), H * .46); ctx.lineTo(W * (.12 + i * .25), H * .56); ctx.stroke(); }
  ctx.fillStyle = '#2ed573'; rr(ctx, W * .03, H * .58, W * .94, H * .09, W * .02); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .008; ctx.stroke();
}
export function escritorio(ctx, W, H) {
  interior(ctx, W, H, '#c7f0ff', '#7f8c8d');
  ctx.fillStyle = '#57606f'; rr(ctx, W * .5, H * .58, W * .46, H * .05, W * .01); ctx.fill();
  ctx.fillRect(W * .55, H * .63, W * .035, H * .16); ctx.fillRect(W * .9, H * .63, W * .035, H * .16);
  ctx.fillStyle = '#111'; rr(ctx, W * .62, H * .4, W * .27, H * .19, W * .015); ctx.fill();
  ctx.fillStyle = '#ffe66d'; rr(ctx, W * .645, H * .42, W * .22, H * .15, W * .01); ctx.fill();
  ctx.fillStyle = '#111'; ctx.font = `900 ${W * .045}px Arial`; ctx.textAlign = 'center';
  ctx.fillText('RELATORIO', W * .755, H * .49); ctx.fillText('ONTEM: 40%', W * .755, H * .545);
}
export function rua(ctx, W, H) {
  ceu(ctx, W, H); predios(ctx, W, H);
  ctx.fillStyle = '#95a5a6'; ctx.fillRect(0, H * .63, W, H * .37);
  ctx.fillStyle = '#f7f1e3'; ctx.fillRect(0, H * .63, W, H * .1);
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .005;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(W * i / 4, H); ctx.lineTo(W * .5 + (W * i / 4 - W * .5) * .6, H * .73); ctx.stroke(); }
}
export function espelho(ctx, W, H, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = '#8d5524'; rr(ctx, x - w / 2, y - h / 2, w, h, W * .04); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .012; ctx.stroke();
  const g = ctx.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
  g.addColorStop(0, '#dff7ff'); g.addColorStop(.5, '#aee6ff'); g.addColorStop(1, '#e8fbff');
  ctx.fillStyle = g; rr(ctx, x - w / 2 + W * .025, y - h / 2 + W * .025, w - W * .05, h - W * .05, W * .03); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = W * .02;
  ctx.beginPath(); ctx.moveTo(x - w * .28, y + h * .32); ctx.lineTo(x + w * .05, y - h * .34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - w * .05, y + h * .36); ctx.lineTo(x + w * .28, y - h * .30); ctx.stroke();
  ctx.restore();
}
export function celular(ctx, W, H, x, y, texto, escala = 1) {
  const w = W * .44 * escala, h = H * .20 * escala;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06);
  ctx.fillStyle = '#111'; rr(ctx, -w / 2, -h / 2, w, h, W * .04); ctx.fill();
  ctx.fillStyle = '#eafcff'; rr(ctx, -w / 2 + W * .015, -h / 2 + W * .015, w - W * .03, h - W * .03, W * .03); ctx.fill();
  ctx.fillStyle = '#fff'; rr(ctx, -w * .42, -h * .30, w * .84, h * .52, W * .03); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .007; ctx.stroke();
  ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = W * .045 * escala; ctx.font = `900 ${fs}px Arial`;
  const linhas = texto.split('\n');
  linhas.forEach((l, i) => ctx.fillText(l, 0, -h * .04 + (i - (linhas.length - 1) / 2) * fs * 1.25));
  ctx.restore();
}
export function flores(ctx, W, H, x, y, escala = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(escala, escala);
  ctx.strokeStyle = '#0a9d58'; ctx.lineWidth = W * .014;
  for (const dx of [-0.06, 0, 0.06]) { ctx.beginPath(); ctx.moveTo(0, H * .09); ctx.lineTo(W * dx, -H * .02); ctx.stroke(); }
  const cores = ['#ff4757', '#ff6b81', '#e84118'];
  [-0.06, 0, 0.06].forEach((dx, i) => {
    ctx.fillStyle = cores[i];
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * Math.PI * 2;
      ctx.beginPath(); ctx.arc(W * dx + Math.cos(a) * W * .032, -H * .035 + Math.sin(a) * W * .032, W * .03, 0, 7); ctx.fill();
      ctx.strokeStyle = '#111'; ctx.lineWidth = W * .006; ctx.stroke();
    }
    ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(W * dx, -H * .035, W * .022, 0, 7); ctx.fill(); ctx.stroke();
  });
  ctx.fillStyle = '#a78bfa'; ctx.beginPath();
  ctx.moveTo(-W * .07, H * .02); ctx.lineTo(W * .07, H * .02); ctx.lineTo(0, H * .13); ctx.closePath();
  ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = W * .008; ctx.stroke();
  ctx.restore();
}
export function balao(ctx, W, H, texto, x, y, escala = 1) {
  let fs = W * .052 * escala; ctx.font = `900 ${fs}px Arial`;
  while (ctx.measureText(texto).width > W * .66 && fs > W * .03) { fs *= 0.92; ctx.font = `900 ${fs}px Arial`; }
  const w = ctx.measureText(texto).width + W * .07, h = H * .062 * escala;
  ctx.fillStyle = '#fff'; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2.4); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * .009; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - w * .18, y + h / 2); ctx.lineTo(x - w * .3, y + h * .95); ctx.lineTo(x - w * .02, y + h / 2);
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, x, y);
}
export function setaOlhar(ctx, W, x0, y0, x1, y1) {
  ctx.save();
  ctx.strokeStyle = '#d63031'; ctx.fillStyle = '#d63031'; ctx.lineWidth = W * .014;
  ctx.setLineDash([W * .03, W * .022]);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(a - .45) * W * .07, y1 - Math.sin(a - .45) * W * .07);
  ctx.lineTo(x1 - Math.cos(a + .45) * W * .07, y1 - Math.sin(a + .45) * W * .07);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

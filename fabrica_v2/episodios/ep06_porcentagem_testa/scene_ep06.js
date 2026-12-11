// Cena EP06 "% na testa": deterministica, estado puro de frame/fps. Player proprio
// do episodio (licao EP05: nunca cair na cena generica do template).
// Ajustes Gemini 11/12: (a) regra dita logo apos o 92%; (b) virada 12% no espelho
// com rotulo VOCE PRA ELA + ela encarando a testa dele; (c) 214 palavras/60s.
import { pessoa, badgePct } from './characters_ep06.js';
import { quarto, onibus, escritorio, rua, interior, espelho, celular, flores, balao, setaOlhar } from './textures_ep06.js';

export const ATOS_PADRAO = [[0, 7.85], [7.85, 12.9], [12.9, 19.07], [19.07, 24.95],
  [24.95, 32.24], [32.24, 38.69], [38.69, 45.98], [45.98, 60]];

function atosDe(ts) {
  const a = ts && ts.marcos_cena && ts.marcos_cena.atos;
  if (Array.isArray(a) && a.length === 8 && Array.isArray(a[0])) return a;
  if (ts && Array.isArray(ts.atos) && ts.atos.length === 8 && ts.atos[0].inicio_real_s != null)
    return ts.atos.map(x => [x.inicio_real_s, x.fim_real_s]);
  return ATOS_PADRAO;
}
function atoEm(t, atos) { for (let i = 0; i < 8; i++) if (t < atos[i][1] || i === 7) return i; return 7; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));

// Placar da namorada por ato/fracao (92 -> 61/58/55 -> 70/78/85); virada troca pra 12 dele.
function placarEm(ato, frac) {
  if (ato <= 3) return { pct: 92, rotulo: 'ELA PRA VOCE' };
  if (ato === 4) return { pct: frac < .55 ? 92 : frac < .72 ? 61 : frac < .86 ? 58 : 55, rotulo: 'ELA PRA VOCE' };
  if (ato === 5) return { pct: frac < .5 ? 55 : frac < .65 ? 70 : frac < .8 ? 78 : 85, rotulo: 'ELA PRA VOCE' };
  if (ato === 6) return { pct: 85, rotulo: 'ELA PRA VOCE' };
  return { pct: 12, rotulo: 'VOCE PRA ELA' };
}

export function drawFrame(ctx, frame, W, H, ts) {
  const fps = (ts && ts.fps) || 30, t = frame / fps, atos = atosDe(ts), ato = atoEm(t, atos);
  const [a0, a1] = atos[ato], frac = Math.min(1, Math.max(0, (t - a0) / Math.max(0.001, a1 - a0)));
  const placar = placarEm(ato, frac);
  ctx.clearRect(0, 0, W, H);
  const plano = Math.floor(t / 1.7), zoom = 1 + (plano % 3) * 0.05, panX = ((plano % 2) ? -1 : 1) * W * 0.012;
  ctx.save(); ctx.translate(W / 2 + panX, H * 0.44); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H * 0.44);

  const zeca = { x: W * 0.32, y: H * 0.40, escala: 1, camisa: '#ff4757', t, expressao: 'fala' };
  const ela = { x: W * 0.72, y: H * 0.40, escala: 1, camisa: '#ff6b81', cabelo: '#5b2a86',
    cabeloEstilo: 'longo', t: t + 1.3, expressao: 'fala', pct: placar.pct, rotuloPct: 'PRA VOCE' };

  if (ato === 0) { // quarto: gancho 92% + regra
    quarto(ctx, W, H);
    pessoa(ctx, W, H, { ...zeca, expressao: 'susto', olhar: 1 });
    const info = pessoa(ctx, W, H, ela);
    if (frac > 0.28) balao(ctx, W, H, '92% = ELA GOSTA DE VOCE', W * 0.42, H * 0.155, 0.95);
    ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = W * 0.01;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + t * 1.5;
      ctx.beginPath();
      ctx.moveTo(info.testaX + Math.cos(a) * W * 0.19, info.testaY + Math.sin(a) * H * 0.055);
      ctx.lineTo(info.testaX + Math.cos(a) * W * 0.24, info.testaY + Math.sin(a) * H * 0.07);
      ctx.stroke();
    }
  } else if (ato === 1) { // onibus: 4 / 11 / mae 100 no celular
    onibus(ctx, W, H);
    pessoa(ctx, W, H, { x: W * 0.22, y: H * 0.42, escala: 0.82, camisa: '#54a0ff', cabelo: '#111', t, pct: 4, rotuloPct: 'PRA VOCE' });
    pessoa(ctx, W, H, { x: W * 0.55, y: H * 0.40, escala: 0.9, camisa: '#2ed573', cabelo: '#777', t: t + 2, pct: 11, rotuloPct: 'PRA VOCE' });
    pessoa(ctx, W, H, { ...zeca, x: W * 0.85, escala: 0.78, expressao: 'susto', olhar: -1 });
    if (frac > 0.55) {
      celular(ctx, W, H, W * 0.5, H * 0.20, 'MAE\n100%', 0.9);
      balao(ctx, W, H, 'MAE NAO CONTA', W * 0.42, H * 0.155, 0.9);
    }
  } else if (ato === 2) { // amigo cetico: diz 97, badge real 31
    rua(ctx, W, H);
    pessoa(ctx, W, H, { ...zeca, x: W * 0.28, expressao: 'susto', olhar: 1 });
    pessoa(ctx, W, H, { x: W * 0.72, y: H * 0.40, escala: 1, camisa: '#2ed573', cabelo: '#6c3483',
      t: t + 0.7, expressao: 'ri', pct: 31, rotuloPct: 'PRA VOCE', bracoAponta: true });
    if (frac < 0.55) balao(ctx, W, H, 'RELAXA, O MEU E 97!', W * 0.42, H * 0.155, 0.9);
    else balao(ctx, W, H, 'O DELE PRA VOCE: 31%', W * 0.42, H * 0.155, 0.95);
  } else if (ato === 3) { // chefe 23 (ontem 40)
    escritorio(ctx, W, H);
    pessoa(ctx, W, H, { ...zeca, x: W * 0.30, expressao: 'susto', olhar: 1 });
    pessoa(ctx, W, H, { x: W * 0.74, y: H * 0.38, escala: 0.95, terno: true, cabelo: '#111',
      t: t + 1, pct: 23, rotuloPct: 'PRA VOCE' });
    if (frac > 0.5) balao(ctx, W, H, 'ONTEM ERA 40%!', W * 0.42, H * 0.155, 0.95);
  } else if (ato === 4) { // mensagem + corrida, placar caindo
    rua(ctx, W, H);
    if (frac < 0.4) {
      pessoa(ctx, W, H, { ...zeca, x: W * 0.34, expressao: 'susto' });
      celular(ctx, W, H, W * 0.68, H * 0.30, 'A GENTE PRECISA\nCONVERSAR', 1);
    } else {
      const x = lerp(W * 0.18, W * 0.42, (frac - 0.4) / 0.6);
      pessoa(ctx, W, H, { ...zeca, x, correndo: true, expressao: 'susto', olhar: 1 });
      pessoa(ctx, W, H, { ...ela, x: W * 0.78, expressao: 'fala', olhar: -1 });
      ctx.strokeStyle = 'rgba(17,17,17,.55)'; ctx.lineWidth = W * 0.008;
      for (let i = 0; i < 5; i++) {
        const y = H * (0.30 + i * 0.07);
        ctx.beginPath(); ctx.moveTo(x - W * 0.30, y); ctx.lineTo(x - W * 0.14, y); ctx.stroke();
      }
    }
  } else if (ato === 5) { // flores/chocolate, placar sobe
    interior(ctx, W, H, '#ffe3ec', '#c97b4a');
    pessoa(ctx, W, H, { ...zeca, x: W * 0.30, olhar: 1, bracoAponta: true });
    flores(ctx, W, H, W * 0.52, H * 0.50, 1.15);
    pessoa(ctx, W, H, { ...ela, x: W * 0.76, olhar: -1, expressao: frac > 0.8 ? 'ri' : 'fala' });
    if (frac < 0.45) balao(ctx, W, H, 'DESCULPA POR TUDO!', W * 0.42, H * 0.155, 0.9);
    else if (frac > 0.8) balao(ctx, W, H, 'UFA: 85%', W * 0.42, H * 0.155, 0.95);
  } else if (ato === 6) { // rua bolsa de valores -> ela congela olhando a testa dele
    rua(ctx, W, H);
    if (frac < 0.55) {
      const pares = [[0.20, 88, '#54a0ff'], [0.45, 17, '#ff9f43'], [0.70, 63, '#a78bfa'], [0.90, 42, '#2ed573']];
      pares.forEach(([x, base, cor], i) => {
        const pct = Math.round(base + Math.sin(t * 2.2 + i * 1.7) * 14);
        pessoa(ctx, W, H, { x: W * x, y: H * (0.42 + (i % 2) * 0.05), escala: 0.72, camisa: cor,
          cabelo: i % 2 ? '#5b2a86' : '#222', cabeloEstilo: i % 2 ? 'longo' : 'curto', t: t + i, pct });
      });
      balao(ctx, W, H, 'QUE NEM BOLSA DE VALORES', W * 0.42, H * 0.155, 0.9);
    } else {
      // close duplo: ela encara a TESTA dele (seta de olhar), congela
      const iz = pessoa(ctx, W, H, { ...zeca, x: W * 0.30, escala: 1.08, expressao: 'susto', olhar: 1, pct: 12, rotuloPct: 'VOCE PRA ELA' });
      const ie = pessoa(ctx, W, H, { ...ela, x: W * 0.76, escala: 1.08, expressao: 'congelada', olhar: -1, pct: 85, rotuloPct: 'PRA VOCE' });
      setaOlhar(ctx, W, ie.cabX - ie.cabR * 0.4, ie.cabY - ie.cabR * 0.1, iz.testaX + W * 0.10, iz.testaY + H * 0.02);
      balao(ctx, W, H, 'ELA OLHOU PRA SUA TESTA...', W * 0.42, H * 0.155, 0.92);
    }
  } else { // ato 7: virada espelho 12% + card 1 vs 2
    interior(ctx, W, H, '#ffe3ec', '#c97b4a');
    if (frac < 0.62) {
      // espelho atras dela reflete o Zeca: 12% gigante = quanto ELE gosta dela
      espelho(ctx, W, H, W * 0.70, H * 0.36, W * 0.52, H * 0.52);
      pessoa(ctx, W, H, { x: W * 0.70, y: H * 0.34, escala: 0.72, camisa: '#ff8fa3', cabelo: '#444',
        t, expressao: 'susto', pct: 12, rotuloPct: 'VOCE PRA ELA', corPct: '#d63031' });
      ctx.fillStyle = '#111'; ctx.font = `900 ${W * 0.04}px Arial`; ctx.textAlign = 'center';
      ctx.fillText('ESPELHO: SEU NUMERO', W * 0.70, H * 0.655);
      const ie = pessoa(ctx, W, H, { ...ela, x: W * 0.24, y: H * 0.44, escala: 0.88, expressao: 'congelada', olhar: 1, pct: 85, rotuloPct: 'PRA VOCE' });
      setaOlhar(ctx, W, ie.cabX + ie.cabR * 0.5, ie.cabY - ie.cabR * 0.1, W * 0.62, H * 0.24);
      if (frac > 0.18) balao(ctx, W, H, '12% = O QUANTO VOCE GOSTA DELA', W * 0.42, H * 0.155, 0.8);
    } else {
      pessoa(ctx, W, H, { ...zeca, x: W * 0.30, escala: 0.9, expressao: 'susto', pct: 12, rotuloPct: 'VOCE PRA ELA' });
      pessoa(ctx, W, H, { ...ela, x: W * 0.74, escala: 0.9, expressao: 'congelada', olhar: -1, pct: 85, rotuloPct: 'PRA VOCE' });
      for (const [n, x, cor, txt] of [['1', 0.27, '#2ed573', 'SOBREVIVIA'], ['2', 0.73, '#ff4757', 'ME ENTREGAVA']]) {
        ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(W * x, H * 0.645, W * 0.105, 0, 7); ctx.fill();
        ctx.strokeStyle = '#111'; ctx.lineWidth = W * 0.014; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `900 ${W * 0.125}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(n, W * x, H * 0.65);
        ctx.font = `900 ${W * 0.042}px Arial`; ctx.strokeStyle = '#111'; ctx.lineWidth = W * 0.01;
        ctx.strokeText(txt, W * x, H * 0.735); ctx.fillText(txt, W * x, H * 0.735);
      }
      ctx.font = `900 ${W * 0.07}px Arial`; ctx.strokeStyle = '#fff'; ctx.lineWidth = W * 0.014;
      ctx.strokeText('VS', W * 0.5, H * 0.65); ctx.fillStyle = '#111'; ctx.fillText('VS', W * 0.5, H * 0.65);
    }
  }
  ctx.restore();

  // PLACAR permanente (canto superior direito); na virada vira VOCE PRA ELA 12%
  const pctInt = Math.round(placar.pct);
  ctx.fillStyle = pctInt >= 80 ? '#0a9d58' : pctInt >= 40 ? '#e67e22' : '#d63031';
  rr(ctx, W * 0.565, H * 0.018, W * 0.42, H * 0.085, W * 0.035); ctx.fill();
  ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = W * 0.01; ctx.stroke();
  ctx.fillStyle = '#ffe66d'; ctx.font = `900 ${W * 0.04}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(placar.rotulo, W * 0.775, H * 0.042);
  ctx.fillStyle = '#fff'; ctx.font = `900 ${W * 0.07}px Arial`;
  ctx.fillText(pctInt + '%', W * 0.775, H * 0.082);

  // legenda: branca bold, contorno preto, baseline a 16,5% da base
  const blocos = (ts && ts.blocos_legenda) || [];
  const bloco = blocos.find(b => t >= b.t0 && t < b.t1) || blocos[blocos.length - 1];
  if (bloco) {
    ctx.font = `900 ${W * 0.062}px Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const y = H * 0.848; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = W * 0.016;
    ctx.strokeText(bloco.texto, W / 2, y); ctx.fillStyle = '#fff'; ctx.fillText(bloco.texto, W / 2, y);
  }
  return { t, ato, pct: pctInt };
}

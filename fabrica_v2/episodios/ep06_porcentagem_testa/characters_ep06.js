// Personagem 2D contorno preto grosso EP06. Deterministico (funcao pura de t).
// pct: numero diegetico na testa (badge). olhar: -1 esquerda, 0 frente, 1 direita.
export function badgePct(ctx, W, x, y, pct, rotulo, cor) {
  const pulso = 1 + Math.sin(performanceSafeT * 6) * 0.03;
  const w = W * 0.30 * pulso, h = W * 0.135 * pulso;
  ctx.save();
  ctx.fillStyle = cor || (pct >= 80 ? '#0a9d58' : pct >= 40 ? '#f39c12' : '#d63031');
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * 0.012; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.32); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${W * 0.082 * pulso}px Arial, sans-serif`;
  ctx.strokeStyle = '#111'; ctx.lineWidth = W * 0.008;
  const txt = Math.round(pct) + '%';
  ctx.strokeText(txt, x, y - (rotulo ? h * 0.10 : 0));
  ctx.fillText(txt, x, y - (rotulo ? h * 0.10 : 0));
  if (rotulo) {
    ctx.font = `900 ${W * 0.032}px Arial, sans-serif`;
    ctx.fillText(rotulo, x, y + h * 0.32);
  }
  ctx.restore();
}
let performanceSafeT = 0;
export function setTempo(t) { performanceSafeT = t; }

export function pessoa(ctx, W, H, o) {
  const { x, y, escala = 1, camisa = '#ff4757', pele = '#ffd9b3', cabelo = '#222',
    pct = null, rotuloPct = '', corPct = null, t = 0, expressao = 'fala',
    terno = false, cabeloEstilo = 'curto', olhar = 0, correndo = false, bracoAponta = false } = o;
  setTempo(t);
  const u = W * escala;
  const cabR = u * 0.205, cabX = x, cabY = y;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const balanco = Math.sin(t * (correndo ? 14 : 6)) * u * (correndo ? 0.09 : 0.02);
  // pernas / bracos (stick grosso)
  ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.055;
  ctx.beginPath();
  ctx.moveTo(cabX, cabY + cabR * 1.55); ctx.lineTo(cabX - u * 0.14 - balanco, cabY + cabR * 3.15);
  ctx.moveTo(cabX, cabY + cabR * 1.55); ctx.lineTo(cabX + u * 0.16 + balanco, cabY + cabR * 3.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cabX, cabY + cabR * 1.05);
  if (bracoAponta) ctx.lineTo(cabX + u * 0.34, cabY + cabR * 0.55);
  else ctx.lineTo(cabX + u * 0.30, cabY + cabR * 1.70 - balanco);
  ctx.moveTo(cabX, cabY + cabR * 1.05); ctx.lineTo(cabX - u * 0.30, cabY + cabR * 1.75 + balanco);
  ctx.stroke();
  // torso
  ctx.fillStyle = terno ? '#2f3542' : camisa; ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.02;
  ctx.beginPath();
  ctx.moveTo(cabX - u * 0.17, cabY + cabR * 0.82); ctx.lineTo(cabX + u * 0.17, cabY + cabR * 0.82);
  ctx.lineTo(cabX + u * 0.14, cabY + cabR * 1.62); ctx.lineTo(cabX - u * 0.14, cabY + cabR * 1.62);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (terno) {
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(cabX - u * 0.07, cabY + cabR * 0.82); ctx.lineTo(cabX + u * 0.07, cabY + cabR * 0.82);
    ctx.lineTo(cabX, cabY + cabR * 1.35); ctx.fill();
    ctx.fillStyle = '#e84118'; ctx.beginPath();
    ctx.moveTo(cabX, cabY + cabR * 0.9); ctx.lineTo(cabX - u * 0.035, cabY + cabR * 1.32);
    ctx.lineTo(cabX + u * 0.035, cabY + cabR * 1.32); ctx.fill();
  }
  // cabelo longo atras da cabeca
  if (cabeloEstilo === 'longo') {
    ctx.fillStyle = cabelo; ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.018;
    ctx.beginPath(); ctx.roundRect(cabX - cabR * 1.12, cabY - cabR * 1.05, cabR * 2.24, cabR * 2.5, cabR * 0.7);
    ctx.fill(); ctx.stroke();
  }
  // cabeca
  ctx.fillStyle = pele; ctx.beginPath(); ctx.arc(cabX, cabY, cabR, 0, 7); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.026; ctx.stroke();
  // cabelo topo
  ctx.fillStyle = cabelo; ctx.beginPath();
  ctx.arc(cabX, cabY - cabR * 0.12, cabR * 0.98, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(cabX, cabY - cabR * 0.55, cabX - cabR * 0.98, cabY - cabR * 0.12); ctx.fill();
  if (cabeloEstilo === 'coque') {
    ctx.beginPath(); ctx.arc(cabX - cabR * 0.55, cabY - cabR * 0.95, cabR * 0.34, 0, 7);
    ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.014; ctx.stroke();
  }
  // olhos (pupila desloca com olhar: virada 12% ela encara a testa dele)
  const olhoY = cabY - cabR * 0.08, olhoDX = cabR * 0.36;
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.ellipse(cabX + s * olhoDX, olhoY, cabR * 0.19, cabR * (expressao === 'susto' ? 0.24 : 0.2), 0, 0, 7);
    ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.012; ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath();
    ctx.arc(cabX + s * olhoDX + olhar * cabR * 0.10, olhoY - (expressao === 'congelada' ? cabR * 0.08 : 0), cabR * 0.075, 0, 7); ctx.fill();
  }
  // sobrancelhas
  ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.02; ctx.beginPath();
  const sobe = (expressao === 'susto' || expressao === 'congelada') ? 0.46 : 0.3;
  ctx.moveTo(cabX - olhoDX - cabR * 0.16, olhoY - cabR * 0.34); ctx.lineTo(cabX - olhoDX + cabR * 0.16, olhoY - cabR * sobe);
  ctx.moveTo(cabX + olhoDX - cabR * 0.16, olhoY - cabR * sobe); ctx.lineTo(cabX + olhoDX + cabR * 0.16, olhoY - cabR * 0.34);
  ctx.stroke();
  // boca
  const bocaY = cabY + cabR * 0.58;
  ctx.fillStyle = '#7b241c'; ctx.strokeStyle = '#111'; ctx.lineWidth = u * 0.012;
  if (expressao === 'susto' || expressao === 'congelada') {
    ctx.beginPath(); ctx.ellipse(cabX, bocaY, cabR * 0.16, cabR * 0.22, 0, 0, 7); ctx.fill(); ctx.stroke();
  } else if (expressao === 'ri') {
    ctx.beginPath(); ctx.arc(cabX, bocaY - cabR * 0.1, cabR * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
  } else {
    const abre = 0.08 + Math.abs(Math.sin(t * 11)) * 0.15;
    ctx.beginPath(); ctx.ellipse(cabX, bocaY, cabR * 0.24, cabR * abre, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(cabX - cabR * 0.2, bocaY - cabR * abre, cabR * 0.4, cabR * 0.07);
  }
  // badge % colado na testa (acima da cabeca, sempre legivel)
  if (pct !== null && pct !== undefined) {
    badgePct(ctx, W * escala, cabX, cabY - cabR * 1.55, pct, rotuloPct, corPct);
  }
  return { cabX, cabY, cabR, testaX: cabX, testaY: cabY - cabR * 1.55 };
}

// Personagem 2D desenhado em Canvas 2D, aplicado como textura em plano 3D.
// Cabeca creme clara, contorno preto grosso, membros palito grossos com curvas.
// O nariz cresce para a direita a partir do centro do rosto, abaixo dos olhos,
// sem nunca tampar os olhos. Base EP05/EP06 aprovada, adaptada EP07 12/12: capacete de obra, colete, pele roxa (chefe), poses serrando/dedo.

export function criarCanvasPersonagem(largura = 640, altura = 880) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  return canvas;
}

const CREME = '#F7F1E3';
const PRETO = '#0A0906';
const PELE_NARIZ = '#F2C79B';
const PELE_NARIZ_SOMBRA = '#DE9E63';

function linhaGrossa(ctx, pontos, largura, cor = PRETO) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = largura;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pontos[0][0], pontos[0][1]);
  for (let i = 1; i < pontos.length - 1; i++) {
    const xc = (pontos[i][0] + pontos[i + 1][0]) / 2;
    const yc = (pontos[i][1] + pontos[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pontos[i][0], pontos[i][1], xc, yc);
  }
  const ultimo = pontos[pontos.length - 1];
  ctx.lineTo(ultimo[0], ultimo[1]);
  ctx.stroke();
}

// opcoes: {
//   narizCm: comprimento visual do nariz em cm da historia (0..300),
//   expressao: 'confiante'|'surpreso'|'nervoso'|'orgulhoso'|'gritando'|'pensando',
//   camisa: cor, calca: cor, cabelo: 'tufo'|'careca'|'bone',
//   pose: 'busto'|'empe'|'apontando'|'debate',
//   fase: tempo em segundos para respiracao/piscada deterministicas,
//   suor: boolean, gravata: boolean
// }
export function desenharPersonagem(canvas, op) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const fase = op.fase || 0;
  const respiro = Math.sin(fase * 2.1) * 4;
  const inclinacao = (op.inclinacao || 0) + Math.sin(fase * 1.3) * 0.012;

  const busto = op.pose === 'busto' || op.pose === 'debate';
  const cx = W * 0.40;
  const cabecaR = busto ? W * 0.235 : W * 0.185;
  const cabecaY = (busto ? H * 0.30 : H * 0.215) + respiro;
  const pescocoY = cabecaY + cabecaR * 0.92;
  const quadrilY = busto ? H * 1.02 : H * 0.66 + respiro * 0.5;
  const ombroY = pescocoY + cabecaR * 0.34;
  const ombroLarg = cabecaR * 1.06;

  ctx.save();
  ctx.translate(cx, quadrilY);
  ctx.rotate(inclinacao);
  ctx.translate(-cx, -quadrilY);

  // Pernas (so plano inteiro)
  if (!busto) {
    const passo = op.andando ? Math.sin(fase * 7) * 26 : 0;
    linhaGrossa(ctx, [[cx - 14, quadrilY], [cx - 30 - passo * 0.4, H * 0.82], [cx - 34 - passo, H * 0.955]], 21, op.calca || '#2B4C7E');
    linhaGrossa(ctx, [[cx + 14, quadrilY], [cx + 30 + passo * 0.4, H * 0.82], [cx + 36 + passo, H * 0.955]], 21, op.calca || '#2B4C7E');
    // sapatos
    for (const sx of [cx - 34 - passo, cx + 36 + passo]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = PRETO;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(sx + 12, H * 0.962, 30, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Tronco (camisa) com contorno grosso
  const camisa = op.camisa || '#E8452C';
  ctx.fillStyle = camisa;
  ctx.strokeStyle = PRETO;
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - ombroLarg, ombroY + 14);
  ctx.quadraticCurveTo(cx - ombroLarg * 1.02, (ombroY + quadrilY) / 2, cx - ombroLarg * 0.82, quadrilY);
  ctx.lineTo(cx + ombroLarg * 0.82, quadrilY);
  ctx.quadraticCurveTo(cx + ombroLarg * 1.02, (ombroY + quadrilY) / 2, cx + ombroLarg, ombroY + 14);
  ctx.quadraticCurveTo(cx, ombroY - cabecaR * 0.30, cx - ombroLarg, ombroY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // sombra lateral da camisa
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.fillRect(cx + ombroLarg * 0.45, ombroY - 40, ombroLarg, quadrilY - ombroY + 60);
  ctx.restore();

  if (op.colete) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - ombroLarg, ombroY + 14);
    ctx.quadraticCurveTo(cx - ombroLarg * 1.02, (ombroY + quadrilY) / 2, cx - ombroLarg * 0.82, quadrilY);
    ctx.lineTo(cx + ombroLarg * 0.82, quadrilY);
    ctx.quadraticCurveTo(cx + ombroLarg * 1.02, (ombroY + quadrilY) / 2, cx + ombroLarg, ombroY + 14);
    ctx.quadraticCurveTo(cx, ombroY - cabecaR * 0.30, cx - ombroLarg, ombroY + 14);
    ctx.closePath(); ctx.clip();
    ctx.fillStyle = op.colete;
    ctx.fillRect(cx - ombroLarg * 1.05, ombroY - 10, ombroLarg * 0.62, quadrilY - ombroY + 30);
    ctx.fillRect(cx + ombroLarg * 0.43, ombroY - 10, ombroLarg * 0.62, quadrilY - ombroY + 30);
    ctx.fillStyle = '#E8EEF2';
    ctx.fillRect(cx - ombroLarg * 1.05, ombroY + cabecaR * 1.05, ombroLarg * 2.1, cabecaR * 0.20);
    ctx.fillRect(cx - ombroLarg * 0.62, ombroY, cabecaR * 0.16, quadrilY - ombroY);
    ctx.fillRect(cx + ombroLarg * 0.46, ombroY, cabecaR * 0.16, quadrilY - ombroY);
    ctx.restore();
  }
  if (op.gravata) {
    ctx.fillStyle = '#F2C929';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, ombroY + 6);
    ctx.lineTo(cx - 15, ombroY + 34);
    ctx.lineTo(cx - 9, ombroY + cabecaR * 1.25);
    ctx.lineTo(cx, ombroY + cabecaR * 1.45);
    ctx.lineTo(cx + 9, ombroY + cabecaR * 1.25);
    ctx.lineTo(cx + 15, ombroY + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Bracos por pose
  const maoR = cabecaR * 0.20;
  function braco(ombro, cotovelo, mao) {
    linhaGrossa(ctx, [ombro, cotovelo, mao], 19, camisa);
    linhaGrossa(ctx, [cotovelo, mao], 15, op.pele || CREME);
    ctx.fillStyle = op.pele || CREME;
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(mao[0], mao[1], maoR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const ombroE = [cx - ombroLarg * 0.94, ombroY + 22];
  const ombroD = [cx + ombroLarg * 0.94, ombroY + 22];
  const balanco = Math.sin(fase * 2.1) * 8;
  if (op.pose === 'serrando') {
    const vai = Math.sin(fase * 11) * cabecaR * 0.20;
    braco(ombroE, [cx - ombroLarg * 1.25, ombroY + cabecaR * 1.05], [cx + ombroLarg * 0.55 + vai, ombroY + cabecaR * 1.95]);
    braco(ombroD, [cx + ombroLarg * 1.45, ombroY + cabecaR * 0.85], [cx + ombroLarg * 1.05 + vai, ombroY + cabecaR * 1.90]);
  } else if (op.pose === 'dedo') {
    const tremor = Math.sin(fase * 13) * 4;
    braco(ombroE, [cx - ombroLarg * 1.65, ombroY + cabecaR * 0.55], [cx - ombroLarg * 1.05, ombroY + cabecaR * 1.25]);
    braco(ombroD, [cx + ombroLarg * 1.55, ombroY + cabecaR * 0.95], [cx + ombroLarg * 1.30 + tremor, ombroY + cabecaR * 2.25]);
  } else if (op.pose === 'apontando') {
    braco(ombroE, [cx - ombroLarg * 1.55, ombroY + cabecaR * 0.9], [cx - ombroLarg * 1.35, ombroY + cabecaR * 1.7 + balanco]);
    braco(ombroD, [cx + ombroLarg * 1.7, ombroY - cabecaR * 0.15], [cx + ombroLarg * 2.35, ombroY - cabecaR * 0.55]);
  } else if (op.pose === 'debate') {
    braco(ombroE, [cx - ombroLarg * 1.6, ombroY + cabecaR * 0.75], [cx - ombroLarg * 1.15, ombroY + cabecaR * 1.35]);
    braco(ombroD, [cx + ombroLarg * 1.65, ombroY + cabecaR * 0.35], [cx + ombroLarg * 2.1, ombroY - cabecaR * 0.35 + balanco]);
  } else if (op.expressao === 'surpreso') {
    braco(ombroE, [cx - ombroLarg * 1.7, ombroY + cabecaR * 0.5], [cx - ombroLarg * 1.9, ombroY - cabecaR * 0.55]);
    braco(ombroD, [cx + ombroLarg * 1.7, ombroY + cabecaR * 0.5], [cx + ombroLarg * 1.9, ombroY - cabecaR * 0.55]);
  } else if (op.pose === 'acenando') {
    const onda = Math.sin(fase * 9) * cabecaR * 0.22;
    braco(ombroE, [cx - ombroLarg * 1.5, ombroY + cabecaR * 0.95], [cx - ombroLarg * 1.28, ombroY + cabecaR * 1.85 + balanco]);
    braco(ombroD, [cx + ombroLarg * 1.65, ombroY - cabecaR * 0.55], [cx + ombroLarg * 1.85 + onda, ombroY - cabecaR * 1.45]);
  } else if (busto) {
    // maos visiveis e dentro do canvas: nada de pontinha cortada no canto
    braco(ombroE, [cx - ombroLarg * 1.38, ombroY + cabecaR * 0.72], [cx - ombroLarg * 1.12, ombroY + cabecaR * 1.28 + balanco * 0.5]);
    braco(ombroD, [cx + ombroLarg * 1.38, ombroY + cabecaR * 0.72], [cx + ombroLarg * 1.12, ombroY + cabecaR * 1.28 - balanco * 0.5]);
  } else {
    braco(ombroE, [cx - ombroLarg * 1.5, ombroY + cabecaR * 0.95], [cx - ombroLarg * 1.28, ombroY + cabecaR * 1.85 + balanco]);
    braco(ombroD, [cx + ombroLarg * 1.5, ombroY + cabecaR * 0.95], [cx + ombroLarg * 1.28, ombroY + cabecaR * 1.85 - balanco]);
  }

  // Cabeca
  ctx.fillStyle = op.pele || CREME;
  ctx.strokeStyle = PRETO;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(cx, cabecaY, cabecaR * 0.94, cabecaR * 1.02, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // sombreamento frio sutil na borda inferior
  ctx.save();
  ctx.clip();
  const grad = ctx.createLinearGradient(cx, cabecaY - cabecaR, cx, cabecaY + cabecaR);
  grad.addColorStop(0.55, 'rgba(120,160,220,0)');
  grad.addColorStop(1, 'rgba(120,160,220,0.20)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - cabecaR, cabecaY - cabecaR, cabecaR * 2, cabecaR * 2);
  ctx.restore();
  ctx.strokeStyle = PRETO;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(cx, cabecaY, cabecaR * 0.94, cabecaR * 1.02, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cabelo / bone
  if (op.cabelo === 'tufo') {
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (const dx of [-0.34, -0.05, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(cx + cabecaR * dx, cabecaY - cabecaR * 0.94);
      ctx.quadraticCurveTo(cx + cabecaR * (dx + 0.10), cabecaY - cabecaR * 1.28, cx + cabecaR * (dx + 0.30), cabecaY - cabecaR * 1.22);
      ctx.stroke();
    }
  } else if (op.cabelo === 'coque') {
    ctx.fillStyle = '#6B4A2F';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(cx, cabecaY - cabecaR * 0.58, cabecaR * 0.98, cabecaR * 0.60, 0, Math.PI, Math.PI * 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - cabecaR * 0.15, cabecaY - cabecaR * 1.18, cabecaR * 0.34, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (op.cabelo === 'corte') {
    ctx.fillStyle = '#2B64B0';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - cabecaR * 0.72, cabecaY - cabecaR * 0.62);
    ctx.lineTo(cx - cabecaR * 0.45, cabecaY - cabecaR * 1.42);
    ctx.lineTo(cx - cabecaR * 0.10, cabecaY - cabecaR * 0.95);
    ctx.lineTo(cx + cabecaR * 0.22, cabecaY - cabecaR * 1.50);
    ctx.lineTo(cx + cabecaR * 0.52, cabecaY - cabecaR * 0.92);
    ctx.lineTo(cx + cabecaR * 0.78, cabecaY - cabecaR * 1.25);
    ctx.lineTo(cx + cabecaR * 0.80, cabecaY - cabecaR * 0.55);
    ctx.quadraticCurveTo(cx, cabecaY - cabecaR * 0.85, cx - cabecaR * 0.72, cabecaY - cabecaR * 0.62);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (op.cabelo === 'grisalho') {
    ctx.fillStyle = '#C9CDD4';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 7;
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + lado * cabecaR * 0.88, cabecaY - cabecaR * 0.30, cabecaR * 0.20, cabecaR * 0.48, lado * 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  } else if (op.cabelo === 'bone') {
    ctx.fillStyle = '#2B64B0';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(cx, cabecaY - cabecaR * 0.52, cabecaR * 0.97, cabecaR * 0.62, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + cabecaR * 0.72, cabecaY - cabecaR * 0.50, cabecaR * 0.55, cabecaR * 0.16, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (op.cabelo === 'longo') {
    ctx.fillStyle = op.corCabelo || '#5B2A86';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - cabecaR * 1.02, cabecaY + cabecaR * 1.55);
    ctx.quadraticCurveTo(cx - cabecaR * 1.18, cabecaY - cabecaR * 0.4, cx - cabecaR * 0.72, cabecaY - cabecaR * 0.92);
    ctx.quadraticCurveTo(cx, cabecaY - cabecaR * 1.30, cx + cabecaR * 0.72, cabecaY - cabecaR * 0.92);
    ctx.quadraticCurveTo(cx + cabecaR * 1.18, cabecaY - cabecaR * 0.4, cx + cabecaR * 1.02, cabecaY + cabecaR * 1.55);
    ctx.quadraticCurveTo(cx + cabecaR * 0.55, cabecaY + cabecaR * 1.25, cx + cabecaR * 0.62, cabecaY - cabecaR * 0.35);
    ctx.quadraticCurveTo(cx, cabecaY - cabecaR * 0.78, cx - cabecaR * 0.62, cabecaY - cabecaR * 0.35);
    ctx.quadraticCurveTo(cx - cabecaR * 0.55, cabecaY + cabecaR * 1.25, cx - cabecaR * 1.02, cabecaY + cabecaR * 1.55);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  if (op.capacete) {
    ctx.fillStyle = op.capacete;
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, cabecaY - cabecaR * 0.48, cabecaR * 1.00, cabecaR * 0.64, 0, Math.PI, Math.PI * 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cabecaY - cabecaR * 0.48, cabecaR * 1.10, cabecaR * 0.13, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - cabecaR * 0.38, cabecaY - cabecaR * 0.82, cabecaR * 0.30, cabecaR * 0.13, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PRETO; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cabecaY - cabecaR * 1.14); ctx.lineTo(cx, cabecaY - cabecaR * 0.55);
    ctx.stroke();
  }
  // Olhos (acima da raiz do nariz)
  const piscando = (fase % 3.4) > 3.28;
  const olhoY = cabecaY - cabecaR * 0.16;
  const olhoDX = cabecaR * 0.34;
  const olharX = (op.olharX || 0) * cabecaR * 0.10;
  const olharY = (op.olharY || 0) * cabecaR * 0.08;
  for (const lado of [-1, 1]) {
    const ex = cx + lado * olhoDX;
    if (piscando || op.expressao === 'orgulhoso' || op.expressao === 'exausto' || op.expressao === 'sonolento') {
      ctx.strokeStyle = PRETO;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, olhoY, cabecaR * 0.13, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = PRETO;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(ex, olhoY, cabecaR * 0.155, cabecaR * (op.expressao === 'surpreso' ? 0.21 : 0.175), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PRETO;
      ctx.beginPath();
      ctx.arc(ex + olharX, olhoY + olharY, cabecaR * 0.062, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + olharX + 3, olhoY + olharY - 3, cabecaR * 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sobrancelhas por expressao
  ctx.strokeStyle = PRETO;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const sobY = olhoY - cabecaR * 0.30;
  const sob = {
    confiante: [[-0.52, 0.02], [-0.16, -0.06], [0.16, -0.06], [0.52, 0.02]],
    surpreso: [[-0.52, -0.16], [-0.16, -0.22], [0.16, -0.22], [0.52, -0.16]],
    nervoso: [[-0.52, -0.10], [-0.16, 0.08], [0.16, 0.08], [0.52, -0.10]],
    orgulhoso: [[-0.52, 0.06], [-0.16, 0.0], [0.16, 0.0], [0.52, 0.06]],
    gritando: [[-0.52, -0.14], [-0.16, -0.20], [0.16, -0.20], [0.52, -0.14]],
    pensando: [[-0.52, -0.14], [-0.16, -0.18], [0.16, 0.04], [0.52, 0.0]],
    exausto: [[-0.52, 0.10], [-0.16, 0.04], [0.16, 0.04], [0.52, 0.10]],
    sonolento: [[-0.52, 0.08], [-0.16, 0.02], [0.16, 0.02], [0.52, 0.08]],
    serio: [[-0.52, -0.06], [-0.16, 0.10], [0.16, 0.10], [0.52, -0.06]],
    bravo: [[-0.55, -0.18], [-0.14, 0.16], [0.14, 0.16], [0.55, -0.18]],
  }[op.expressao || 'confiante'];
  ctx.beginPath();
  ctx.moveTo(cx + cabecaR * sob[0][0], sobY + cabecaR * sob[0][1]);
  ctx.lineTo(cx + cabecaR * sob[1][0], sobY + cabecaR * sob[1][1]);
  ctx.moveTo(cx + cabecaR * sob[2][0], sobY + cabecaR * sob[2][1]);
  ctx.lineTo(cx + cabecaR * sob[3][0], sobY + cabecaR * sob[3][1]);
  ctx.stroke();

  // NARIZ: nasce no centro do rosto, abaixo dos olhos, cresce para a direita.
  // Escala visual logaritmica: 10cm ja e bem visivel, 300cm atravessa o quadro.
  const narizCm = Math.max(0, op.narizCm || 0);
  if (narizCm > 0.4) {
    const comp = cabecaR * (0.55 + 2.55 * (Math.log10(1 + narizCm) / Math.log10(301)));
    const raizX = cx + cabecaR * 0.10;
    const raizY = cabecaY + cabecaR * 0.14;
    ctx.save();
    ctx.translate(raizX, raizY);
    ctx.rotate(((op.narizAngulo || 0) * Math.PI) / 180);
    ctx.translate(-raizX, -raizY);
    const pontaX = raizX + comp;
    const pontaY = raizY + comp * 0.10 + Math.sin(fase * 3.1) * 3;
    const espessura = cabecaR * 0.30;
    // corpo do nariz (forma afunilada com curva)
    ctx.fillStyle = PELE_NARIZ;
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(raizX, raizY - espessura * 0.55);
    ctx.quadraticCurveTo(raizX + comp * 0.55, raizY - espessura * 0.42, pontaX - cabecaR * 0.10, pontaY - espessura * 0.30);
    ctx.quadraticCurveTo(pontaX + cabecaR * 0.16, pontaY, pontaX - cabecaR * 0.10, pontaY + espessura * 0.34);
    ctx.quadraticCurveTo(raizX + comp * 0.5, raizY + espessura * 0.62, raizX, raizY + espessura * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // sombra inferior
    ctx.save();
    ctx.clip();
    ctx.fillStyle = PELE_NARIZ_SOMBRA;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(raizX, pontaY + espessura * 0.05, comp + cabecaR * 0.2, espessura);
    ctx.restore();
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(raizX, raizY - espessura * 0.55);
    ctx.quadraticCurveTo(raizX + comp * 0.55, raizY - espessura * 0.42, pontaX - cabecaR * 0.10, pontaY - espessura * 0.30);
    ctx.quadraticCurveTo(pontaX + cabecaR * 0.16, pontaY, pontaX - cabecaR * 0.10, pontaY + espessura * 0.34);
    ctx.quadraticCurveTo(raizX + comp * 0.5, raizY + espessura * 0.62, raizX, raizY + espessura * 0.58);
    ctx.stroke();
    // narina + brilho na ponta
    ctx.fillStyle = PRETO;
    ctx.beginPath();
    ctx.ellipse(pontaX - cabecaR * 0.07, pontaY + espessura * 0.13, cabecaR * 0.045, cabecaR * 0.03, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(pontaX - cabecaR * 0.16, pontaY - espessura * 0.16, cabecaR * 0.09, cabecaR * 0.04, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (op.narizEnrolado) {
      // ponta enrolada em espiral (no microfone): mesmo bege do nariz
      const ex2 = pontaX + cabecaR * 0.42;
      const ey2 = pontaY + cabecaR * 0.30;
      ctx.strokeStyle = PRETO;
      ctx.lineWidth = espessura * 1.55;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 3.4; a += 0.18) {
        const r = cabecaR * (0.52 - a * 0.045);
        const px2 = ex2 + Math.cos(a + 2.6) * r;
        const py2 = ey2 + Math.sin(a + 2.6) * r * 0.92;
        if (a === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
      }
      ctx.stroke();
      ctx.strokeStyle = PELE_NARIZ;
      ctx.lineWidth = espessura * 1.05;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 3.4; a += 0.18) {
        const r = cabecaR * (0.52 - a * 0.045);
        const px2 = ex2 + Math.cos(a + 2.6) * r;
        const py2 = ey2 + Math.sin(a + 2.6) * r * 0.92;
        if (a === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // nariz normal pequeno
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + cabecaR * 0.06, cabecaY + cabecaR * 0.02);
    ctx.quadraticCurveTo(cx + cabecaR * 0.22, cabecaY + cabecaR * 0.20, cx + cabecaR * 0.04, cabecaY + cabecaR * 0.26);
    ctx.stroke();
  }

  // Boca por expressao (abaixo do nariz, deslocada para a esquerda)
  const bocaX = cx - cabecaR * 0.18;
  const bocaY = cabecaY + cabecaR * 0.52;
  ctx.strokeStyle = PRETO;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  if (op.expressao === 'surpreso') {
    ctx.fillStyle = '#7A2E1D';
    ctx.beginPath();
    ctx.ellipse(bocaX, bocaY, cabecaR * 0.13, cabecaR * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (op.expressao === 'gritando' || op.expressao === 'bravo') {
    ctx.fillStyle = '#7A2E1D';
    ctx.beginPath();
    ctx.ellipse(bocaX, bocaY, cabecaR * 0.24, cabecaR * 0.20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bocaX - cabecaR * 0.20, bocaY - cabecaR * 0.19, cabecaR * 0.40, cabecaR * 0.10);
  } else if (op.expressao === 'exausto' || op.expressao === 'serio' || op.expressao === 'sonolento') {
    ctx.beginPath();
    ctx.moveTo(bocaX - cabecaR * 0.22, bocaY + cabecaR * 0.04);
    ctx.quadraticCurveTo(bocaX, bocaY - cabecaR * 0.03, bocaX + cabecaR * 0.22, bocaY + cabecaR * 0.04);
    ctx.stroke();
  } else if (op.expressao === 'nervoso') {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = bocaX - cabecaR * 0.26 + i * cabecaR * 0.13;
      const y = bocaY + (i % 2 ? -5 : 5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    // sorriso confiante/orgulhoso
    ctx.beginPath();
    ctx.arc(bocaX, bocaY - cabecaR * 0.10, cabecaR * 0.30, Math.PI * 0.12, Math.PI * 0.78);
    ctx.stroke();
  }
  // bochechas
  ctx.fillStyle = 'rgba(244,140,110,0.35)';
  for (const lado of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + lado * cabecaR * 0.58, cabecaY + cabecaR * 0.34, cabecaR * 0.16, cabecaR * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gota de suor
  if (op.suor) {
    const deslize = (fase % 1.6) / 1.6;
    const sx = cx - cabecaR * 0.78;
    const sy = cabecaY - cabecaR * 0.55 + deslize * cabecaR * 0.7;
    ctx.fillStyle = '#8BD8FF';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 20);
    ctx.quadraticCurveTo(sx + 15, sy + 6, sx + 11, sy + 16);
    ctx.quadraticCurveTo(sx, sy + 26, sx - 11, sy + 16);
    ctx.quadraticCurveTo(sx - 15, sy + 6, sx, sy - 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx - 4, sy + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (op.oculos) {
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 7;
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + lado * olhoDX, olhoY, cabecaR * 0.27, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - olhoDX + cabecaR * 0.27, olhoY);
    ctx.lineTo(cx + olhoDX - cabecaR * 0.27, olhoY);
    ctx.stroke();
  }
  if (op.mascara) {
    // mascara cirurgica esticada: o nariz empurra o tecido para a direita
    const mx = cx - cabecaR * 0.55;
    const my = cabecaY + cabecaR * 0.10;
    const mw = cabecaR * 1.55;
    const mh = cabecaR * 0.78;
    ctx.fillStyle = '#BFE3F2';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.quadraticCurveTo(mx + mw * 0.72, my - mh * 0.18, mx + mw, my + mh * 0.42);
    ctx.quadraticCurveTo(mx + mw * 0.70, my + mh * 1.02, mx, my + mh);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(43,100,176,0.55)';
    ctx.lineWidth = 4;
    for (const f of [0.3, 0.55, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(mx + 8, my + mh * f);
      ctx.quadraticCurveTo(mx + mw * 0.6, my + mh * (f - 0.08), mx + mw * 0.92, my + mh * (f + 0.12));
      ctx.stroke();
    }
  }
  if (op.cachecol) {
    ctx.fillStyle = '#7A3FA0';
    ctx.strokeStyle = PRETO;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(cx, ombroY + cabecaR * 0.16, ombroLarg * 1.02, cabecaR * 0.34, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillRect(cx - ombroLarg * 0.72, ombroY + cabecaR * 0.30, cabecaR * 0.42, cabecaR * 1.05);
    ctx.strokeRect(cx - ombroLarg * 0.72, ombroY + cabecaR * 0.30, cabecaR * 0.42, cabecaR * 1.05);
    ctx.strokeStyle = '#F2C929';
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - ombroLarg * 0.72, ombroY + cabecaR * (0.55 + i * 0.28));
      ctx.lineTo(cx - ombroLarg * 0.72 + cabecaR * 0.42, ombroY + cabecaR * (0.55 + i * 0.28));
      ctx.stroke();
    }
  }

  // Badge % na testa (EP06): objeto do mundo, legivel em close
  if (op.pct !== undefined && op.pct !== null) {
    const txt = Math.round(op.pct) + '%';
    const pulso = op.pctPulso ? 1 + 0.22 * Math.max(0, 1 - op.pctPulso * 3) : 1;
    ctx.save();
    ctx.translate(cx, cabecaY - cabecaR * 0.68);
    ctx.scale(pulso, pulso);
    ctx.font = '900 ' + Math.round(cabecaR * 0.40) + 'px "Noto Sans", sans-serif';
    const tw = ctx.measureText(txt).width;
    const bw = tw + cabecaR * 0.34, bh = cabecaR * 0.56;
    ctx.fillStyle = op.pctCor || (op.pct >= 70 ? '#1D9B74' : op.pct >= 40 ? '#E8862C' : '#E8452C');
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(-bw/2, -bh/2, bw, bh, bh*0.32); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, 0, 3);
    ctx.restore();
    if (op.pctBrilho) {
      ctx.strokeStyle = '#F2C929'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + fase * 0.7;
        const r1 = cabecaR * 0.78, r2 = cabecaR * (0.98 + 0.08 * Math.sin(fase * 6 + i));
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cabecaY - cabecaR * 0.68 + Math.sin(a) * r1 * 0.55);
        ctx.lineTo(cx + Math.cos(a) * r2, cabecaY - cabecaR * 0.68 + Math.sin(a) * r2 * 0.55);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
  return canvas;
}

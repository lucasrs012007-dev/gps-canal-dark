/**
 * characters_ep04.js - Personagens 2D-em-3D no padrao 99% Ricks Clips.
 *
 * Travas visuais obrigatorias aplicadas:
 * - PlaneGeometry + CanvasTexture redesenhada a cada quadro (t = f / 30).
 * - alphaTest + customDepthMaterial para sombra real no chao 3D + sombra de contato.
 * - Cabeca creme (#F4EFE6) com sombreamento 2D sutil e contorno preto grosso (#060501,
 *   resultando em 4 a 6 px reais na tela final 540x960 nos planos medios e closes).
 * - Expressoes vivas trocando a cada frase + piscada deterministica + gota de suor azul-claro.
 * - Bracos e pernas palito pretos com curvas quadraticas e easing suave (nunca linear).
 *
 * Elenco da demo de 12s:
 * - 'driver_nervous': motorista na Cena 1B (camisa social azul clara, gravata vermelha, suor).
 * - 'traffic_chief': chefe de transito na Cena 2B (colete amarelo-limao refletivo, quepe).
 * - 'driver_smug': motorista na Cena 3A/3B (moletom vermelho, bone azul, cinto diagonal animado).
 *
 * 100% deterministico (estado puro de f / 30).
 */

import * as THREE from 'three';

const CW = 768;
const CH = 960;
const INK = '#060501';
const HEAD_CREAM = '#F4EFE6';
const SWEAT_BLUE = '#88DAFF';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function lerp(a, b, k) {
  return a + (b - a) * clamp(k, 0, 1);
}

function smoothstep(edge0, edge1, x) {
  const u = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

function easeOutCubic(k) {
  const u = clamp(k, 0, 1);
  return 1 - Math.pow(1 - u, 3);
}

function easeOutBack(k) {
  const u = clamp(k, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawLimb(ctx, x0, y0, cx, cy, x1, y1, lw) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

export class RicksCharacter2D {
  constructor(role = 'traffic_chief', heightMeters = 2.55, options = {}) {
    this.role = role;
    this.seated = Boolean(options.seated);
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW;
    this.canvas.height = CH;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    this.planeH = heightMeters;
    this.planeW = heightMeters * (CW / CH);
    const footRatio = this.seated ? 0.50 : 0.04;
    const geo = new THREE.PlaneGeometry(this.planeW, this.planeH);
    geo.translate(0, this.planeH * (0.5 - footRatio), 0);

    const mat = new THREE.MeshStandardMaterial({
      map: this.texture,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.texture,
      emissiveIntensity: 0.93,
      color: new THREE.Color(0xffffff),
      roughness: 0.96,
      metalness: 0.0,
      alphaTest: 0.44,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = !this.seated;
    this.mesh.receiveShadow = false;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.texture,
      alphaTest: 0.44,
    });

    // Sombra de contato suave sob os pes para ancoragem 2D no chao 3D
    if (!this.seated) {
      const sc = document.createElement('canvas');
      sc.width = sc.height = 128;
      const sctx = sc.getContext('2d');
      const sg = sctx.createRadialGradient(64, 64, 8, 64, 64, 58);
      sg.addColorStop(0.0, 'rgba(20, 26, 38, 0.34)');
      sg.addColorStop(0.55, 'rgba(20, 26, 38, 0.14)');
      sg.addColorStop(1.0, 'rgba(20, 26, 38, 0.0)');
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, 128, 128);
      const sTex = new THREE.CanvasTexture(sc);
      sTex.colorSpace = THREE.SRGBColorSpace;
      const disc = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 0.52),
        new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false })
      );
      disc.rotation.x = -Math.PI * 0.5;
      disc.position.set(-0.08, 0.02, -0.04);
      this.mesh.add(disc);
    }

    this.draw({ t: 0 });
  }

  faceCamera(camera) {
    if (this.seated) return;
    const dx = camera.position.x - this.mesh.position.x;
    const dz = camera.position.z - this.mesh.position.z;
    this.mesh.rotation.y = Math.atan2(dx, dz);
  }

  draw(state = {}) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CW, CH);

    const t = Number(state.t || 0);
    if (this.role === 'driver_nervous') {
      this._drawNervousDriver(ctx, t, state);
    } else if (this.role === 'driver_smug') {
      this._drawSmugDriver(ctx, t, state);
    } else {
      this._drawTrafficChief(ctx, t, state);
    }
    this.texture.needsUpdate = true;
  }

  _drawHeadBase(ctx, hx, hy, rx, ry, strokeW, shadeSide = -1) {
    // Cabeca creme #F4EFE6 com sombreamento 2D sutil e contorno preto grosso
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = HEAD_CREAM;
    ctx.fill();

    ctx.save();
    ctx.clip();
    const grad = ctx.createRadialGradient(
      hx - shadeSide * rx * 0.36,
      hy - ry * 0.34,
      rx * 0.16,
      hx + shadeSide * rx * 0.14,
      hy + ry * 0.20,
      rx * 1.24
    );
    grad.addColorStop(0.0, 'rgba(255, 253, 248, 0.0)');
    grad.addColorStop(0.68, 'rgba(182, 188, 200, 0.10)');
    grad.addColorStop(1.0, 'rgba(148, 158, 174, 0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(hx - rx - 8, hy - ry - 8, rx * 2 + 16, ry * 2 + 16);
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  _drawSweatDrop(ctx, x, y, scale = 1.0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = SWEAT_BLUE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.bezierCurveTo(18, 2, 20, 22, 0, 24);
    ctx.bezierCurveTo(-20, 22, -18, 2, 0, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brilho branco na gota
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-5, 3, 4.5, 8, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * CENA 1B: Motorista suando com olhos arregalados no espinho de aco do volante.
   */
  _drawNervousDriver(ctx, t, state) {
    const expr = state.expr || 'anxious_stare';
    const localT = Number(state.localT || 0);
    const tremor = Math.sin(t * 26.0) * 2.2;
    const breath = Math.sin(t * 5.2);
    const lean = lerp(0.02, 0.08, smoothstep(0.6, 1.8, localT)) + breath * 0.014;
    const headTilt = -0.05 + Math.sin(t * 4.2) * 0.025;

    const strokeW = 14.5;
    const cx = CW * 0.52;
    const hipY = 810;
    const torsoW = 248;
    const torsoH = 316;
    const torsoTopY = hipY - torsoH + 22;
    const headRX = 166;
    const headRY = 152;
    const headY = torsoTopY - headRY + 34 + breath * 4.5;

    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(lean);
    ctx.translate(-cx, -hipY);

    // Braco traseiro (esquerdo na tela) segurando o volante a esquerda
    const shY = torsoTopY + 62;
    const armShake = Math.sin(t * 22.0) * 3.0;
    drawLimb(
      ctx,
      cx - 88, shY + 12,
      cx - 196, shY + 84 + armShake,
      cx - 280, shY + 132 + armShake,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - 282, shY + 133 + armShake, 16, 0, Math.PI * 2);
    ctx.fill();

    // Tronco: camisa social azul-clara + gravata vermelha vibrante (alvo visual pro espinho!)
    const tx = cx - torsoW * 0.5;
    const ty = torsoTopY;
    ctx.save();
    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.fillStyle = '#B4D1EE';
    ctx.fill();
    ctx.save();
    ctx.clip();

    // Sombreamento lateral da camisa
    const tGrad = ctx.createLinearGradient(tx, ty, tx + torsoW, ty);
    tGrad.addColorStop(0.0, 'rgba(30, 48, 72, 0.24)');
    tGrad.addColorStop(0.35, 'rgba(30, 48, 72, 0.02)');
    tGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.22)');
    ctx.fillStyle = tGrad;
    ctx.fillRect(tx, ty, torsoW, torsoH);

    // Gola e gravata vermelha deslocada em 3/4 para a esquerda (lado do volante)
    const tieX = cx - 44;
    ctx.fillStyle = '#D42634';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(tieX - 16, ty + 16);
    ctx.lineTo(tieX + 16, ty + 16);
    ctx.lineTo(tieX + 26, ty + 230);
    ctx.lineTo(tieX, ty + 264);
    ctx.lineTo(tieX - 26, ty + 230);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bolsinho discreto da camisa
    ctx.strokeStyle = 'rgba(24, 32, 46, 0.45)';
    ctx.lineWidth = 6;
    rr(ctx, cx + 22, ty + 94, 52, 48, 8);
    ctx.stroke();
    ctx.restore();

    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();

    // Braco da frente (direito na tela) segurando a lateral direita do volante
    const gripShift = smoothstep(0.0, 1.5, localT) * 14;
    drawLimb(
      ctx,
      cx + 68, shY + 18,
      cx + 38, shY + 174 + armShake * 0.6,
      cx - 58 - gripShift, shY + 196 - armShake * 0.5,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - 60 - gripShift, shY + 196 - armShake * 0.5, 16, 0, Math.PI * 2);
    ctx.fill();

    // Cabeca grande creme #F4EFE6
    ctx.save();
    ctx.translate(cx - 10 + tremor * 0.45, headY);
    ctx.rotate(headTilt);

    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, 1);

    // Cabelo castanho repartido de lado (estilo Ricks Clips com contorno grosso)
    ctx.save();
    ctx.fillStyle = '#624732';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-headRX * 0.96, -24);
    ctx.bezierCurveTo(-headRX * 0.92, -headRY * 1.12, headRX * 0.88, -headRY * 1.12, headRX * 0.97, -14);
    ctx.quadraticCurveTo(headRX * 0.82, 16, headRX * 0.62, 6);
    ctx.quadraticCurveTo(headRX * 0.48, -64, 18, -76);
    ctx.quadraticCurveTo(-8, -96, -24, -70);
    ctx.quadraticCurveTo(-headRX * 0.56, -54, -headRX * 0.96, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Rosto deslocado levemente para a esquerda (olhando fixo para o espinho!)
    const fx = -24;
    const fy = 12;
    const eyeGap = 58;
    const blink = Math.floor(t * 30) % 72 >= 68;

    if (blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - eyeGap * 0.5 - 18, fy - 4);
      ctx.lineTo(fx - eyeGap * 0.5 + 18, fy - 4);
      ctx.moveTo(fx + eyeGap * 0.5 - 18, fy - 4);
      ctx.lineTo(fx + eyeGap * 0.5 + 18, fy - 4);
      ctx.stroke();
    } else {
      // Olhos arregalados brancos com pupilas pequenas tremulas olhando pro espinho
      const er = expr === 'gulp_terror' ? 27 : 24;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(fx - eyeGap * 0.5, fy - 4, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx + eyeGap * 0.5, fy - 4, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pupilas deslocadas para baixo-esquerda (encara o espinho!)
      const pJit = Math.sin(t * 32.0) * 1.8;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(fx - eyeGap * 0.5 - 6 + pJit, fy + 2, 7.5, 0, Math.PI * 2);
      ctx.arc(fx + eyeGap * 0.5 - 6 + pJit, fy + 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sobrancelhas preocupadas inclinadas para cima no centro
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expr === 'frozen_grip') {
      ctx.moveTo(fx - eyeGap * 0.5 - 22, fy - 34);
      ctx.lineTo(fx - eyeGap * 0.5 + 14, fy - 46);
      ctx.moveTo(fx + eyeGap * 0.5 - 14, fy - 46);
      ctx.lineTo(fx + eyeGap * 0.5 + 22, fy - 34);
    } else {
      ctx.moveTo(fx - eyeGap * 0.5 - 24, fy - 32);
      ctx.lineTo(fx - eyeGap * 0.5 + 14, fy - 48);
      ctx.moveTo(fx + eyeGap * 0.5 - 14, fy - 48);
      ctx.lineTo(fx + eyeGap * 0.5 + 24, fy - 32);
    }
    ctx.stroke();

    // Boca expressiva trocando conforme a frase
    const my = fy + 58;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (expr === 'gulp_terror') {
      ctx.fillStyle = '#4B1218';
      ctx.beginPath();
      ctx.ellipse(fx, my + 2, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'frozen_grip') {
      // Boca travada nervosa em zig-zag tenso
      ctx.fillStyle = '#FFFFFF';
      rr(ctx, fx - 32, my - 10, 64, 24, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fx - 24, my + 2);
      ctx.lineTo(fx + 24, my + 2);
      ctx.stroke();
    } else {
      // Boca tremula ondulada (~) classica de tensao
      ctx.beginPath();
      ctx.moveTo(fx - 26, my + 4);
      ctx.quadraticCurveTo(fx - 13, my - 12, fx, my + 2);
      ctx.quadraticCurveTo(fx + 13, my + 16, fx + 26, my - 2);
      ctx.stroke();
    }

    // Gotas de suor azul-claro deslizando na testa
    const dropSlide = ((localT * 0.72) % 1.0);
    this._drawSweatDrop(ctx, -headRX * 0.66, -42 + easeOutCubic(dropSlide) * 32, 1.05);
    if (expr !== 'anxious_stare') {
      const dropSlide2 = (((localT + 0.45) * 0.78) % 1.0);
      this._drawSweatDrop(ctx, headRX * 0.58, -26 + easeOutCubic(dropSlide2) * 28, 0.76);
    }

    ctx.restore();
    ctx.restore();
  }

  /**
   * CENA 2B: Chefe de transito de colete amarelo-limao refletivo e quepe na calcada.
   */
  _drawTrafficChief(ctx, t, state) {
    const expr = state.expr || 'exasperated_talk';
    const localT = Number(state.localT || 0);
    const shockK = smoothstep(0.80, 1.02, localT) * (1 - smoothstep(1.52, 1.75, localT));
    const breath = Math.sin(t * 5.6);

    const strokeW = 13.5;
    const feetY = 918;
    const cx = CW * 0.50;
    const hipDrop = shockK * 22;
    const hipY = feetY - 285 + hipDrop;
    const torsoW = 198;
    const torsoH = 264;
    const torsoTopY = hipY - torsoH + 14;
    const headRX = 144;
    const headRY = 132;
    const headY = torsoTopY - headRY + 22 + breath * 4.5;

    const bodyLean = lerp(0.06, -0.07, shockK) + Math.sin(t * 3.8) * 0.025;
    const headRoll = -0.04 + Math.sin(t * 4.6) * 0.032 + shockK * 0.08;

    // 1. Pernas palito pretas com joelhos assimetricos e transferencia de peso
    const kneeShift = shockK * 14;
    drawLimb(ctx, cx - 30, hipY - 6, cx - 54 - kneeShift, hipY + 136, cx - 64, feetY - 12, 18);
    drawLimb(ctx, cx + 28, hipY - 6, cx + 52 + kneeShift, hipY + 132, cx + 66, feetY - 12, 18);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(cx - 54, feetY - 10, 26, 11, -0.05, 0, Math.PI * 2);
    ctx.ellipse(cx + 76, feetY - 10, 26, 11, 0.04, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(bodyLean);
    ctx.translate(-cx, -hipY);

    const shY = torsoTopY + 52;
    const wave = Math.sin(t * 7.8);

    // 2. Bracos expressivos com easing suave trocando entre gestos
    if (expr === 'shock_crash') {
      const lift = easeOutBack(clamp((localT - 0.80) / 0.25, 0, 1));
      drawLimb(
        ctx,
        cx - 72, shY + 10,
        cx - 148, shY - 36 * lift,
        cx - 172, shY - 118 * lift + wave * 8,
        18
      );
      drawLimb(
        ctx,
        cx + 72, shY + 10,
        cx + 150, shY - 40 * lift,
        cx + 178, shY - 124 * lift - wave * 8,
        18
      );
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx - 172, shY - 118 * lift + wave * 8, 14, 0, Math.PI * 2);
      ctx.arc(cx + 178, shY - 124 * lift - wave * 8, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 'defeated_sigh') {
      // Mao esquerda na cintura, direita apontando para a placa PARE / cabeca
      drawLimb(ctx, cx - 72, shY + 12, cx - 152, shY + 86, cx - 86, hipY - 16, 18);
      drawLimb(ctx, cx + 72, shY + 12, cx + 162, shY + 62 + wave * 6, cx + 188, shY - 10 + wave * 10, 18);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx - 86, hipY - 16, 13, 0, Math.PI * 2);
      ctx.arc(cx + 188, shY - 10 + wave * 10, 14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Falando exasperado: mao esquerda gesticulando aberta pro caos, direita na cintura
      drawLimb(ctx, cx - 72, shY + 12, cx - 162, shY + 34 + wave * 12, cx - 196, shY - 26 + wave * 16, 18);
      drawLimb(ctx, cx + 72, shY + 12, cx + 148, shY + 82, cx + 82, hipY - 18, 18);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx - 196, shY - 26 + wave * 16, 14, 0, Math.PI * 2);
      ctx.arc(cx + 82, hipY - 18, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Tronco: colete amarelo-limao refletivo sobre camisa azul-marinho
    const tx = cx - torsoW * 0.5;
    const ty = torsoTopY;
    ctx.save();
    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.fillStyle = '#DDF326';
    ctx.fill();
    ctx.save();
    ctx.clip();

    // Camisa azul-marinho no decote em V e borda inferior
    ctx.fillStyle = '#20314A';
    ctx.beginPath();
    ctx.moveTo(cx - 46, ty);
    ctx.lineTo(cx, ty + 76);
    ctx.lineTo(cx + 46, ty);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();

    // Faixas refletivas prata/brancas horizontais e verticais do colete
    ctx.fillStyle = '#F2F5F0';
    ctx.strokeStyle = '#6A7678';
    ctx.lineWidth = 4;
    ctx.fillRect(tx, ty + torsoH * 0.48, torsoW, 24);
    ctx.strokeRect(tx, ty + torsoH * 0.48, torsoW, 24);
    ctx.fillRect(tx, ty + torsoH * 0.72, torsoW, 24);
    ctx.strokeRect(tx, ty + torsoH * 0.72, torsoW, 24);

    // Alcas refletivas verticais
    ctx.fillRect(cx - 58, ty + 8, 22, torsoH * 0.44);
    ctx.strokeRect(cx - 58, ty + 8, 22, torsoH * 0.44);
    ctx.fillRect(cx + 36, ty + 8, 22, torsoH * 0.44);
    ctx.strokeRect(cx + 36, ty + 8, 22, torsoH * 0.44);

    // Ziper central preto
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, ty + 74);
    ctx.lineTo(cx, ty + torsoH);
    ctx.stroke();

    // Sombreamento 2D de integracao ao sol
    const vGrad = ctx.createLinearGradient(tx, ty, tx + torsoW, ty);
    vGrad.addColorStop(0.0, 'rgba(30, 44, 18, 0.24)');
    vGrad.addColorStop(0.38, 'rgba(30, 44, 18, 0.02)');
    vGrad.addColorStop(1.0, 'rgba(255, 255, 230, 0.18)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(tx, ty, torsoW, torsoH);
    ctx.restore();

    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();

    // 4. Cabeca creme #F4EFE6 + quepe oficial de chefe de transito
    ctx.save();
    ctx.translate(cx, headY);
    ctx.rotate(headRoll);

    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, -1);

    // Expressao viva trocando por momento
    const eyeGap = 54;
    const ey = 6;
    const blink = Math.floor(t * 30) % 68 >= 64;

    if (blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-eyeGap * 0.5 - 16, ey);
      ctx.lineTo(-eyeGap * 0.5 + 16, ey);
      ctx.moveTo(eyeGap * 0.5 - 16, ey);
      ctx.lineTo(eyeGap * 0.5 + 16, ey);
      ctx.stroke();
    } else if (expr === 'shock_crash') {
      // Olhos arregalados no instante da batida atras!
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(-eyeGap * 0.5, ey, 22, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeGap * 0.5, ey, 22, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-eyeGap * 0.5, ey + 2, 7.5, 0, Math.PI * 2);
      ctx.arc(eyeGap * 0.5, ey + 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 'defeated_sigh') {
      // Palpebras pesadas de esgotamento
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-eyeGap * 0.5, ey + 4, 11, 0, Math.PI * 2);
      ctx.arc(eyeGap * 0.5, ey + 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = HEAD_CREAM;
      ctx.fillRect(-eyeGap * 0.5 - 16, ey - 14, 32, 14);
      ctx.fillRect(eyeGap * 0.5 - 16, ey - 14, 32, 14);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-eyeGap * 0.5 - 18, ey - 1);
      ctx.lineTo(-eyeGap * 0.5 + 18, ey + 2);
      ctx.moveTo(eyeGap * 0.5 - 18, ey + 2);
      ctx.lineTo(eyeGap * 0.5 + 18, ey - 1);
      ctx.stroke();
    } else {
      // Olhos espremidos de estresse (><) estilo Ricks Clips
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-eyeGap * 0.5 - 16, ey - 12);
      ctx.lineTo(-eyeGap * 0.5 + 12, ey);
      ctx.lineTo(-eyeGap * 0.5 - 16, ey + 12);
      ctx.moveTo(eyeGap * 0.5 + 16, ey - 12);
      ctx.lineTo(eyeGap * 0.5 - 12, ey);
      ctx.lineTo(eyeGap * 0.5 + 16, ey + 12);
      ctx.stroke();
    }

    // Sobrancelhas
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expr === 'shock_crash') {
      ctx.moveTo(-eyeGap * 0.5 - 20, ey - 32);
      ctx.lineTo(-eyeGap * 0.5 + 16, ey - 42);
      ctx.moveTo(eyeGap * 0.5 - 16, ey - 42);
      ctx.lineTo(eyeGap * 0.5 + 20, ey - 32);
    } else if (expr === 'defeated_sigh') {
      ctx.moveTo(-eyeGap * 0.5 - 20, ey - 20);
      ctx.lineTo(-eyeGap * 0.5 + 16, ey - 28);
      ctx.moveTo(eyeGap * 0.5 - 16, ey - 28);
      ctx.lineTo(eyeGap * 0.5 + 20, ey - 20);
    } else {
      ctx.moveTo(-eyeGap * 0.5 - 18, ey - 28);
      ctx.lineTo(-eyeGap * 0.5 + 18, ey - 18);
      ctx.moveTo(eyeGap * 0.5 - 18, ey - 18);
      ctx.lineTo(eyeGap * 0.5 + 18, ey - 28);
    }
    ctx.stroke();

    // Boca animada falando ou chocada
    const my = 56;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    if (expr === 'shock_crash') {
      ctx.fillStyle = '#4B1218';
      ctx.beginPath();
      ctx.ellipse(0, my + 4, 24, 28, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (expr === 'defeated_sigh') {
      ctx.beginPath();
      ctx.moveTo(-26, my + 8);
      ctx.quadraticCurveTo(0, my - 10, 26, my + 8);
      ctx.stroke();
    } else {
      const talkOpen = 10 + Math.abs(Math.sin(t * 14.0)) * 12;
      ctx.fillStyle = '#4B1218';
      ctx.beginPath();
      ctx.ellipse(0, my + 2, 22, talkOpen, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Gota de suor azul-claro no chefe estressado
    const swSlide = ((localT * 0.80) % 1.0);
    this._drawSweatDrop(ctx, headRX * 0.66, -24 + easeOutCubic(swSlide) * 28, 0.88);

    // Quepe de chefe de transito (copa branca + faixa azul-marinho + viseira preta + brasao ouro)
    ctx.save();
    ctx.translate(0, -headRY * 0.68);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';

    // Copa branca larga
    ctx.fillStyle = '#F7F5EF';
    ctx.beginPath();
    ctx.moveTo(-124, 8);
    ctx.lineTo(-146, -54);
    ctx.quadraticCurveTo(0, -90, 146, -54);
    ctx.lineTo(124, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Faixa escura da base do quepe
    ctx.fillStyle = '#1B2538';
    ctx.fillRect(-124, -14, 248, 28);
    ctx.strokeRect(-124, -14, 248, 28);

    // Viseira preta curvada
    ctx.fillStyle = '#11141A';
    ctx.beginPath();
    ctx.moveTo(-126, 12);
    ctx.quadraticCurveTo(0, 42, 126, 12);
    ctx.quadraticCurveTo(0, 22, -126, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brasao dourado no centro do quepe
    ctx.fillStyle = '#F4B732';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(18, -36);
    ctx.lineTo(14, -14);
    ctx.lineTo(0, -4);
    ctx.lineTo(-14, -14);
    ctx.lineTo(-18, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  /**
   * CENA 3A e 3B: Motorista convencido colocando o cinto com sorriso confiante e acelerando.
   */
  _drawSmugDriver(ctx, t, state) {
    const expr = state.expr || 'smug_cool';
    const localT = Number(state.localT || 0);
    const beltProgress = clamp(Number(state.beltProgress ?? 1.0), 0, 1);
    const accelLean = smoothstep(1.3, 2.5, localT) * -0.09;
    const breath = Math.sin(t * 5.0);
    const lean = 0.04 + accelLean + breath * 0.014;
    const headRoll = 0.05 + Math.sin(t * 4.4) * 0.030 - accelLean * 0.5;

    const strokeW = 14.5;
    const cx = CW * 0.48;
    const hipY = 810;
    const torsoW = 248;
    const torsoH = 312;
    const torsoTopY = hipY - torsoH + 22;
    const headRX = 166;
    const headRY = 152;
    const headY = torsoTopY - headRY + 34 + breath * 4.2;

    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(lean);
    ctx.translate(-cx, -hipY);

    const shY = torsoTopY + 62;

    // Braco traseiro (direito na tela) segurando o volante a direita!
    const wheelBob = Math.sin(t * 14.0) * 3.5;
    drawLimb(
      ctx,
      cx + 88, shY + 14,
      cx + 196, shY + 80 + wheelBob,
      cx + 278, shY + 114 + wheelBob,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx + 280, shY + 114 + wheelBob, 16, 0, Math.PI * 2);
    ctx.fill();

    // Tronco: moletom vermelho vibrante (#E22D32)
    const tx = cx - torsoW * 0.5;
    const ty = torsoTopY;
    ctx.save();
    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.fillStyle = '#E22D32';
    ctx.fill();
    ctx.save();
    ctx.clip();

    // Sombreamento 2D sutil do moletom
    const sGrad = ctx.createLinearGradient(tx, ty, tx + torsoW, ty);
    sGrad.addColorStop(0.0, 'rgba(255, 240, 220, 0.16)');
    sGrad.addColorStop(0.65, 'rgba(90, 14, 18, 0.04)');
    sGrad.addColorStop(1.0, 'rgba(80, 10, 14, 0.28)');
    ctx.fillStyle = sGrad;
    ctx.fillRect(tx, ty, torsoW, torsoH);

    // Gola e cordoes brancos discretos
    ctx.strokeStyle = '#F5F2EA';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 18, ty + 20); ctx.quadraticCurveTo(cx + 16, ty + 78, cx + 22, ty + 112);
    ctx.moveTo(cx + 46, ty + 20); ctx.quadraticCurveTo(cx + 48, ty + 74, cx + 44, ty + 106);
    ctx.stroke();

    // CINTO DE SEGURANCA DIAGONAL animado (puxando do ombro esquerdo ate o quadril direito!)
    if (beltProgress > 0.02) {
      const bp = easeOutCubic(beltProgress);
      const bx0 = tx + 26;
      const by0 = ty + 8;
      const bx1 = lerp(bx0 + 36, tx + torsoW - 14, bp);
      const by1 = lerp(by0 + 48, ty + torsoH - 54, bp);

      // Faixa do cinto preto/carvao grosso com borda cinza
      ctx.strokeStyle = '#191C22';
      ctx.lineWidth = 36;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      ctx.lineTo(bx1, by1);
      ctx.stroke();

      ctx.strokeStyle = '#4B5260';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      ctx.lineTo(bx1, by1);
      ctx.stroke();

      // Cinto abdominal horizontal quando travado (>0.82)
      if (bp > 0.82) {
        const lapK = smoothstep(0.82, 1.0, bp);
        ctx.strokeStyle = '#191C22';
        ctx.lineWidth = 30;
        ctx.beginPath();
        ctx.moveTo(tx, ty + torsoH - 58);
        ctx.lineTo(lerp(tx, tx + torsoW, lapK), ty + torsoH - 58);
        ctx.stroke();
      }

      // Fivela metalica prateada na ponta do cinto
      ctx.fillStyle = '#D6DCE6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.save();
      ctx.translate(bx1, by1);
      ctx.rotate(0.75);
      rr(ctx, -18, -14, 36, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();

    // Braco da frente: puxando o cinto ate t=1.1s, depois solto confiante no volante / joinha!
    const pulling = beltProgress < 0.99;
    if (pulling) {
      const bp = easeOutCubic(beltProgress);
      const hx = lerp(cx - 86, cx + 92, bp);
      const hy = lerp(ty + 64, ty + torsoH - 60, bp);
      drawLimb(ctx, cx - 86, shY + 18, cx - 120, shY + 132, hx, hy, 20);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(hx, hy, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Apos travar o cinto: braco esquerdo relaxado apoiado / gesto convencido
      const relaxK = easeOutCubic(clamp((localT - 1.1) / 0.35, 0, 1));
      const hx = lerp(cx + 92, cx + 195, relaxK);
      const hy = lerp(ty + torsoH - 60, shY + 148 + wheelBob, relaxK);
      drawLimb(ctx, cx - 86, shY + 18, cx - 32, shY + 186, hx, hy, 20);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(hx, hy, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brilho estelar "CLICK!" no travamento do cinto (localT 1.00..1.38s)
    if (localT >= 0.98 && localT <= 1.38) {
      const ck = 1.0 - Math.abs((localT - 1.14) / 0.24);
      if (ck > 0) {
        const sx = tx + torsoW - 18;
        const sy = ty + torsoH - 56;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(0.5 + ck * 0.9, 0.5 + ck * 0.9);
        ctx.fillStyle = '#FFF5B8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4;
          const rrRad = i % 2 === 0 ? 38 : 12;
          const px = Math.cos(ang) * rrRad;
          const py = Math.sin(ang) * rrRad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Cabeca grande creme #F4EFE6 + bone azul virado para tras
    ctx.save();
    ctx.translate(cx + 12, headY);
    ctx.rotate(headRoll);

    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, -1);

    // Mechinhas castanhas laterais
    ctx.fillStyle = '#4A3628';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-headRX * 0.96, -24);
    ctx.quadraticCurveTo(-headRX * 1.05, 8, -headRX * 0.84, 26);
    ctx.quadraticCurveTo(-headRX * 0.62, 6, -headRX * 0.62, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bone azul virado para tras (estilo jovem convencido)
    ctx.save();
    ctx.fillStyle = '#2B62B8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(0, -28, headRX * 0.96, Math.PI * 1.04, Math.PI * 1.96);
    ctx.quadraticCurveTo(0, -68, -headRX * 0.94, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Aba traseira azul escura apontando para a esquerda
    ctx.fillStyle = '#1C417D';
    ctx.beginPath();
    ctx.moveTo(-headRX * 0.88, -62);
    ctx.quadraticCurveTo(-headRX * 1.48, -66, -headRX * 1.40, -34);
    ctx.quadraticCurveTo(-headRX * 1.02, -26, -headRX * 0.68, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Faixa clara frontal do bone
    ctx.fillStyle = '#EAF1FA';
    rr(ctx, -28, -headRY * 0.84, 56, 22, 8);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // Rosto deslocado para a direita (olhando para a estrada / camera)
    const fx = 24;
    const fy = 12;
    const eyeGap = 58;
    const blink = Math.floor(t * 30) % 78 >= 74;

    if (blink || expr === 'laugh_accel') {
      // Olhos em arco fechado rindo convencido!
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (expr === 'laugh_accel') {
        ctx.arc(fx - eyeGap * 0.5, fy + 4, 18, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(fx + eyeGap * 0.5, fy + 4, 18, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else {
        ctx.moveTo(fx - eyeGap * 0.5 - 16, fy);
        ctx.lineTo(fx - eyeGap * 0.5 + 16, fy);
        ctx.moveTo(fx + eyeGap * 0.5 - 16, fy);
        ctx.lineTo(fx + eyeGap * 0.5 + 16, fy);
        ctx.stroke();
      }
    } else {
      // Olhos semi-cerrados convencidos (palpebra reta superior sobre pupila preta!)
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(fx - eyeGap * 0.5 + 3, fy + 4, 13, 0, Math.PI * 2);
      ctx.arc(fx + eyeGap * 0.5 + 3, fy + 4, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = HEAD_CREAM;
      ctx.fillRect(fx - eyeGap * 0.5 - 18, fy - 18, 38, 17);
      ctx.fillRect(fx + eyeGap * 0.5 - 18, fy - 18, 38, 17);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 9.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - eyeGap * 0.5 - 18, fy - 1);
      ctx.lineTo(fx - eyeGap * 0.5 + 18, fy - 1);
      ctx.moveTo(fx + eyeGap * 0.5 - 18, fy - 1);
      ctx.lineTo(fx + eyeGap * 0.5 + 18, fy - 1);
      ctx.stroke();
    }

    // Sobrancelhas arqueadas arrogantes/convencidas
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx - eyeGap * 0.5 - 18, fy - 24);
    ctx.quadraticCurveTo(fx - eyeGap * 0.5, fy - 38, fx - eyeGap * 0.5 + 18, fy - 26);
    ctx.moveTo(fx + eyeGap * 0.5 - 18, fy - 30);
    ctx.quadraticCurveTo(fx + eyeGap * 0.5, fy - 42, fx + eyeGap * 0.5 + 18, fy - 24);
    ctx.stroke();

    // Boca: sorriso convencido evoluindo para sorrisao com dentes na aceleracao
    const my = fy + 56;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    if (expr === 'smug_grin' || expr === 'laugh_accel') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(fx - 34, my - 6);
      ctx.quadraticCurveTo(fx + 4, my + 32, fx + 40, my - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(fx - 22, my + 4);
      ctx.quadraticCurveTo(fx + 8, my + 16, fx + 32, my - 8);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }
}

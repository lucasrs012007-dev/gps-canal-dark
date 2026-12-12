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
    } else if (this.role === 'traffic_chief_stealth') {
      this._drawTrafficChiefStealth(ctx, t, state);
    } else if (this.role === 'traffic_chief_coffee') {
      this._drawTrafficChiefCoffee(ctx, t, state);
    } else if (this.role === 'protester') {
      this._drawProtester(ctx, t, state);
    } else if (this.role === 'driver_reclined') {
      this._drawReclinedDriver(ctx, t, state);
    } else {
      this._drawTrafficChief(ctx, t, state);
    }
    this.texture.needsUpdate = true;
  }

  _drawHeadBase(ctx, hx, hy, rx, ry, strokeW, shadeSide = -1, fill = HEAD_CREAM) {
    // Cabeca creme #F4EFE6 com sombreamento 2D sutil e contorno preto grosso
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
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
    const cx = CW * 0.57;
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

    // Braco traseiro (esquerdo na tela) agarrando firme o aro superior do volante (encostado, sem espaco flutuando!)
    const shY = torsoTopY + 62;
    const armShake = Math.sin(t * 22.0) * 2.5;
    drawLimb(
      ctx,
      cx - 88, shY + 12,
      cx - 230, shY + 26 + armShake,
      26, shY + 6 + armShake,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(24, shY + 6 + armShake, 18, 0, Math.PI * 2);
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

    // Braco da frente (direito na tela) cruzando e segurando firme o aro inferior do volante!
    const gripShift = smoothstep(0.0, 1.5, localT) * 6;
    drawLimb(
      ctx,
      cx + 68, shY + 18,
      cx - 82, shY + 198 + armShake * 0.5,
      46 - gripShift, shY + 152 - armShake * 0.4,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(44 - gripShift, shY + 152 - armShake * 0.4, 18, 0, Math.PI * 2);
    ctx.fill();

    // Cabeca grande creme #F4EFE6
    ctx.save();
    ctx.translate(cx - 10 + tremor * 0.45, headY);
    ctx.rotate(headTilt);

    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, 1);

    // Cabelo castanho repartido de lado (cobrindo 100% da calota superior sem risquinho creme)
    ctx.save();
    ctx.fillStyle = '#624732';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-headRX * 0.99, -20);
    ctx.bezierCurveTo(-headRX * 1.08, -headRY * 1.46, headRX * 1.06, -headRY * 1.46, headRX * 1.00, -14);
    ctx.quadraticCurveTo(headRX * 0.84, 16, headRX * 0.62, 6);
    ctx.quadraticCurveTo(headRX * 0.48, -64, 18, -76);
    ctx.quadraticCurveTo(-8, -96, -24, -70);
    ctx.quadraticCurveTo(-headRX * 0.56, -54, -headRX * 0.99, -20);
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

    const purpleK = clamp(Number(state.purpleK || 0), 0, 1);
    const headFill = `rgb(${Math.round(lerp(244, 196, purpleK))},${Math.round(lerp(239, 140, purpleK))},${Math.round(lerp(230, 232, purpleK))})`;
    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, -1, headFill);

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
    const cx = CW * 0.43;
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

    // Braco traseiro (direito na tela) segurando diretamente no aro superior do volante!
    const wheelBob = Math.sin(t * 14.0) * 3.0;
    drawLimb(
      ctx,
      cx + 88, shY + 14,
      cx + 230, shY + 24 + wheelBob,
      CW - 26, shY + 34 + wheelBob,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(CW - 24, shY + 34 + wheelBob, 18, 0, Math.PI * 2);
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

    // CINTO DE SEGURANCA DIAGONAL animado (ancorado limpo dentro do tronco, zero vazamento branco na fivela!)
    if (beltProgress > 0.02) {
      const bp = easeOutCubic(beltProgress);
      const bx0 = tx + 24;
      const by0 = ty + 8;
      const bx1 = lerp(bx0 + 36, tx + torsoW - 56, bp);
      const by1 = lerp(by0 + 48, ty + torsoH - 76, bp);

      // Faixa do cinto preto/carvao grosso com borda cinza sutil
      ctx.strokeStyle = '#191C22';
      ctx.lineWidth = 34;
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

      // Cinto abdominal horizontal limpo quando travado (>0.82)
      if (bp > 0.82) {
        const lapK = smoothstep(0.82, 1.0, bp);
        ctx.strokeStyle = '#191C22';
        ctx.lineWidth = 28;
        ctx.beginPath();
        ctx.moveTo(tx, ty + torsoH - 76);
        ctx.lineTo(lerp(tx, tx + torsoW, lapK), ty + torsoH - 76);
        ctx.stroke();
      }

      // Fivela grafite metalica escura com botao vermelho central (totalmente dentro do recorte, zero triangulo branco!)
      ctx.save();
      ctx.translate(bx1, by1);
      ctx.rotate(0.68);
      ctx.fillStyle = '#3B4352';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      rr(ctx, -16, -12, 32, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C93038';
      rr(ctx, -6, -5, 12, 10, 3);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();

    // Braco da frente: puxando o cinto ate travar, depois segurando diretamente o aro inferior do volante!
    const pulling = beltProgress < 0.99;
    if (pulling) {
      const bp = easeOutCubic(beltProgress);
      const hx = lerp(cx - 86, cx + 68, bp);
      const hy = lerp(ty + 64, ty + torsoH - 76, bp);
      drawLimb(ctx, cx - 86, shY + 18, cx - 120, shY + 132, hx, hy, 20);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(hx, hy, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Apos travar o cinto: mao encosta firme no aro do volante a direita (sem espaco flutuando!)
      const relaxK = easeOutCubic(clamp((localT - 0.95) / 0.35, 0, 1));
      const hx = lerp(cx + 68, CW - 42, relaxK);
      const hy = lerp(ty + torsoH - 76, shY + 162 + wheelBob * 0.6, relaxK);
      drawLimb(ctx, cx - 86, shY + 18, cx + 52, shY + 206, hx, hy, 20);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(hx, hy, 18, 0, Math.PI * 2);
      ctx.fill();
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

  /**
   * Helper: desenha o quepe oficial do chefe de transito no topo da cabeca.
   */
  _drawChiefCap(ctx, headRY) {
    ctx.save();
    ctx.translate(0, -headRY * 0.68);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';

    ctx.fillStyle = '#F7F5EF';
    ctx.beginPath();
    ctx.moveTo(-124, 8);
    ctx.lineTo(-146, -54);
    ctx.quadraticCurveTo(0, -90, 146, -54);
    ctx.lineTo(124, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1B2538';
    ctx.fillRect(-124, -14, 248, 28);
    ctx.strokeRect(-124, -14, 248, 28);

    ctx.fillStyle = '#11141A';
    ctx.beginPath();
    ctx.moveTo(-126, 12);
    ctx.quadraticCurveTo(0, 42, 126, 12);
    ctx.quadraticCurveTo(0, 22, -126, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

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
  }

  /**
   * Helper: desenha o colete amarelo-limao refletivo do chefe.
   */
  _drawChiefVest(ctx, cx, torsoTopY, torsoW, torsoH, strokeW) {
    const tx = cx - torsoW * 0.5;
    const ty = torsoTopY;
    ctx.save();
    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.fillStyle = '#DDF326';
    ctx.fill();
    ctx.save();
    ctx.clip();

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

    ctx.fillStyle = '#F2F5F0';
    ctx.strokeStyle = '#6A7678';
    ctx.lineWidth = 4;
    ctx.fillRect(tx, ty + torsoH * 0.48, torsoW, 24);
    ctx.strokeRect(tx, ty + torsoH * 0.48, torsoW, 24);
    ctx.fillRect(tx, ty + torsoH * 0.72, torsoW, 24);
    ctx.strokeRect(tx, ty + torsoH * 0.72, torsoW, 24);
    ctx.fillRect(cx - 58, ty + 8, 22, torsoH * 0.44);
    ctx.strokeRect(cx - 58, ty + 8, 22, torsoH * 0.44);
    ctx.fillRect(cx + 36, ty + 8, 22, torsoH * 0.44);
    ctx.strokeRect(cx + 36, ty + 8, 22, torsoH * 0.44);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, ty + 74);
    ctx.lineTo(cx, ty + torsoH);
    ctx.stroke();
    ctx.restore();

    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * ATO 4A (VIRADA NOTURNA): Chefe andando sorrateiro na madrugada segurando parafusadeira amarela + espinho!
   */
  _drawTrafficChiefStealth(ctx, t) {
    const stride = Math.sin(t * 7.5);
    const bob = Math.abs(Math.cos(t * 7.5)) * 14;
    const strokeW = 13.5;
    const feetY = 918;
    const cx = CW * 0.46;
    const hipY = feetY - 260 - bob;
    const torsoW = 192;
    const torsoH = 252;
    const torsoTopY = hipY - torsoH + 14;
    const headRX = 140;
    const headRY = 128;
    const headY = torsoTopY - headRY + 26;

    // Pernas em passo sorrateiro agachado
    drawLimb(ctx, cx - 22, hipY, cx - 54 + stride * 42, hipY + 118, cx - 60 + stride * 74, feetY - 14, 18);
    drawLimb(ctx, cx + 22, hipY, cx + 52 - stride * 42, hipY + 118, cx + 56 - stride * 74, feetY - 14, 18);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(cx - 48 + stride * 74, feetY - 10, 26, 11, -0.05, 0, Math.PI * 2);
    ctx.ellipse(cx + 68 - stride * 74, feetY - 10, 26, 11, 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(0.16);
    ctx.translate(-cx, -hipY);

    const shY = torsoTopY + 52;
    // Braco esquerdo segurando saco/espinho de aco atras
    drawLimb(ctx, cx - 72, shY + 12, cx - 148, shY + 64, cx - 178, shY + 14, 18);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - 178, shY + 14, 14, 0, Math.PI * 2);
    ctx.fill();

    // Cone de aco prateado na mao esquerda
    ctx.save();
    ctx.translate(cx - 178, shY + 14);
    ctx.rotate(-0.65);
    ctx.fillStyle = '#B8C8DC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-24, 14);
    ctx.lineTo(24, 14);
    ctx.lineTo(0, -108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this._drawChiefVest(ctx, cx, torsoTopY, torsoW, torsoH, strokeW);

    // Braco direito segurando parafusadeira amarela/preta apontada pra frente!
    const drillX = cx + 196;
    const drillY = shY + 28 + Math.sin(t * 28.0) * 3;
    drawLimb(ctx, cx + 70, shY + 14, cx + 136, shY + 66, drillX - 18, drillY + 14, 18);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(drillX - 18, drillY + 14, 14, 0, Math.PI * 2);
    ctx.fill();

    // Parafusadeira 2D amarela/preta nitida na mao
    ctx.save();
    ctx.translate(drillX, drillY);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.fillStyle = '#242A36';
    rr(ctx, -28, -4, 30, 56, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F5C418';
    rr(ctx, -44, -34, 86, 40, 12);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7D8DA4';
    ctx.fillRect(42, -22, 34, 16);
    ctx.strokeRect(42, -22, 34, 16);
    ctx.restore();

    // Cabeca com olhar determinado/travesso na madrugada
    ctx.save();
    ctx.translate(cx + 8, headY);
    ctx.rotate(-0.08);
    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, -1);

    const fx = 24;
    const ey = 6;
    const eyeGap = 52;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(fx - eyeGap * 0.5, ey + 2, 11, 0, Math.PI * 2);
    ctx.arc(fx + eyeGap * 0.5, ey + 2, 11, 0, Math.PI * 2);
    ctx.fill();

    // Sobrancelhas inclinadas determinadas
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx - eyeGap * 0.5 - 20, ey - 24);
    ctx.lineTo(fx - eyeGap * 0.5 + 16, ey - 10);
    ctx.moveTo(fx + eyeGap * 0.5 - 16, ey - 10);
    ctx.lineTo(fx + eyeGap * 0.5 + 20, ey - 24);
    ctx.stroke();

    // Sorriso maroto de quem teve uma ideia genial
    ctx.beginPath();
    ctx.moveTo(fx - 20, ey + 48);
    ctx.quadraticCurveTo(fx + 10, ey + 66, fx + 34, ey + 40);
    ctx.stroke();

    this._drawChiefCap(ctx, headRY);
    ctx.restore();
    ctx.restore();
  }

  /**
   * ATO 5B (CLIMAX): Chefe tomando um gole calmo de cafe na prefeitura e dizendo "me da um mes".
   */
  _drawTrafficChiefCoffee(ctx, t, state) {
    const localT = Number(state.localT || 0);
    const sipPhase = smoothstep(0.0, 0.45, localT) * (1 - smoothstep(1.25, 1.75, localT));
    const pointPhase = smoothstep(1.55, 2.05, localT);
    const breath = Math.sin(t * 4.4);

    const strokeW = 14.5;
    const cx = CW * 0.50;
    const hipY = 835;
    const torsoW = 244;
    const torsoH = 312;
    const torsoTopY = hipY - torsoH + 18;
    const headRX = 162;
    const headRY = 148;
    const headY = torsoTopY - headRY + 28 + breath * 4.0;
    const shY = torsoTopY + 58;

    this._drawChiefVest(ctx, cx, torsoTopY, torsoW, torsoH, strokeW);

    // Cabeca serena e confiante
    ctx.save();
    ctx.translate(cx, headY);
    ctx.rotate(-0.04 + sipPhase * -0.08);
    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, -1);

    const ey = 8;
    const eyeGap = 58;
    // Olhos calmos semi-cerrados (totalmente tranquilo enquanto la fora gritam!)
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-eyeGap * 0.5, ey + 6, 12, 0, Math.PI * 2);
    ctx.arc(eyeGap * 0.5, ey + 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = HEAD_CREAM;
    ctx.fillRect(-eyeGap * 0.5 - 20, ey - 18, 40, 20);
    ctx.fillRect(eyeGap * 0.5 - 20, ey - 18, 40, 20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-eyeGap * 0.5 - 20, ey + 2);
    ctx.lineTo(-eyeGap * 0.5 + 20, ey + 2);
    ctx.moveTo(eyeGap * 0.5 - 20, ey + 2);
    ctx.lineTo(eyeGap * 0.5 + 20, ey + 2);
    ctx.stroke();

    // Sobrancelhas relaxadas
    ctx.beginPath();
    ctx.moveTo(-eyeGap * 0.5 - 20, ey - 22);
    ctx.quadraticCurveTo(-eyeGap * 0.5, ey - 32, -eyeGap * 0.5 + 20, ey - 24);
    ctx.moveTo(eyeGap * 0.5 - 20, ey - 24);
    ctx.quadraticCurveTo(eyeGap * 0.5, ey - 32, eyeGap * 0.5 + 20, ey - 22);
    ctx.stroke();

    // Boca: sorrindo calmo ou falando "me da um mes"
    const my = ey + 56;
    if (pointPhase > 0.25) {
      const talkH = 10 + Math.abs(Math.sin(t * 14.0)) * 10;
      ctx.fillStyle = '#4B1218';
      ctx.beginPath();
      ctx.ellipse(0, my, 20, talkH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-24, my + 2);
      ctx.quadraticCurveTo(0, my + 16, 28, my - 4);
      ctx.stroke();
    }

    this._drawChiefCap(ctx, headRY);
    ctx.restore();

    // Braco esquerdo levantando caneca de cafe fumegante ate a boca!
    const mugX = lerp(cx - 125, cx - 22, sipPhase);
    const mugY = lerp(shY + 70, headY + 72, sipPhase);
    drawLimb(ctx, cx - 96, shY + 18, cx - 182, shY + 128, mugX - 36, mugY + 8, 20);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(mugX - 36, mugY + 8, 16, 0, Math.PI * 2);
    ctx.fill();

    // Caneca ceramica branca de CAFE + vapor subindo
    ctx.save();
    ctx.translate(mugX, mugY);
    ctx.rotate(sipPhase * 0.28);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(-34, 4, 18, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#FAF8F2';
    rr(ctx, -34, -36, 72, 78, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4D2B16';
    ctx.fillRect(-26, -30, 56, 14);
    ctx.fillStyle = '#24354F';
    ctx.font = '800 22px Poppins, "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CAFÉ', 2, 10);

    // Vapor suave subindo da caneca
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const sx of [-12, 12]) {
      const sw = Math.sin(t * 5.0 + sx) * 8;
      ctx.beginPath();
      ctx.moveTo(sx, -44);
      ctx.quadraticCurveTo(sx + sw, -68, sx - sw * 0.6, -92);
      ctx.stroke();
    }
    ctx.restore();

    // Braco direito: na cintura durante o gole, depois erguendo 1 dedo ("me da um mes!")
    const rx = lerp(cx + 106, cx + 198, pointPhase);
    const ry = lerp(hipY - 36, headY + 18, pointPhase);
    drawLimb(ctx, cx + 96, shY + 18, cx + 188, shY + 96, rx, ry, 20);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(rx, ry, 16, 0, Math.PI * 2);
    ctx.fill();
    if (pointPhase > 0.35) {
      drawLimb(ctx, rx, ry - 4, rx + 2, ry - 32, rx + 4, ry - 52, 14);
    }
  }

  /**
   * ATO 5A: Manifestante animado na porta da Prefeitura gritando com cartaz!
   */
  _drawProtester(ctx, t, state) {
    const shirt = state.shirt || '#E24034';
    const phase = Number(state.phase || 0);
    const bounce = Math.abs(Math.sin(t * 8.5 + phase)) * 22;
    const strokeW = 14;
    const cx = CW * 0.50;
    const feetY = 918;
    const hipY = feetY - 250 - bounce;
    const torsoW = 190;
    const torsoH = 240;
    const torsoTopY = hipY - torsoH + 16;
    const headRX = 136;
    const headRY = 124;
    const headY = torsoTopY - headRY + 22;
    const shY = torsoTopY + 50;

    drawLimb(ctx, cx - 28, hipY, cx - 44, hipY + 125, cx - 54, feetY - 12, 18);
    drawLimb(ctx, cx + 28, hipY, cx + 44, hipY + 125, cx + 54, feetY - 12, 18);

    const wave = Math.sin(t * 11.0 + phase) * 26;
    drawLimb(ctx, cx - 70, shY + 10, cx - 155, shY - 30, cx - 180, shY - 135 + wave, 18);
    drawLimb(ctx, cx + 70, shY + 10, cx + 155, shY - 30, cx + 178, shY - 140 - wave, 18);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - 180, shY - 135 + wave, 14, 0, Math.PI * 2);
    ctx.arc(cx + 178, shY - 140 - wave, 14, 0, Math.PI * 2);
    ctx.fill();

    const tx = cx - torsoW * 0.5;
    ctx.fillStyle = shirt;
    ctx.strokeStyle = INK;
    ctx.lineWidth = strokeW;
    rr(ctx, tx, torsoTopY, torsoW, torsoH, torsoW * 0.44);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, headY);
    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, -1);

    // Olhos furiosos + boca gritando aberta
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-28, -4, 11, 0, Math.PI * 2);
    ctx.arc(28, -4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, -28); ctx.lineTo(-10, -14);
    ctx.moveTo(48, -28); ctx.lineTo(10, -14);
    ctx.stroke();

    ctx.fillStyle = '#4B1218';
    ctx.beginPath();
    ctx.ellipse(0, 48, 28, 30 + Math.sin(t * 16.0 + phase) * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * ATO 8B e 8C (FECHAMENTO COMICO): Viciado no celular com o banco TODO PRA TRAS
   * e AS DUAS MAOS TRAVADAS FIRME NO ARO DO VOLANTE (zero espaco flutuando!).
   */
  _drawReclinedDriver(ctx, t) {
    const tremor = Math.sin(t * 28.0) * 2.0;
    const strokeW = 14.0;
    // Corpo recuado pra tras e reclinado (100% dentro do quadro 9:16, sem cortar ombro a direita!)
    const cx = CW * 0.62;
    const hipY = 824;
    const torsoW = 204;
    const torsoH = 278;
    const torsoTopY = hipY - torsoH + 26;
    const headRX = 140;
    const headRY = 130;
    const headY = torsoTopY - headRY + 32;
    const shY = torsoTopY + 56;

    // 1. Braco traseiro (esquerdo) ESTICADO AO MAXIMO ate o aro superior do volante (x=22)!
    ctx.save();
    drawLimb(
      ctx,
      cx - 28, shY - 12,
      cx - 235, shY - 46 + tremor,
      24, shY - 16 + tremor,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(22, shY - 16 + tremor, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Tronco e cabeca inclinados BEM PRA TRAS (banco todo reclinado fugindo do espinho!)
    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(0.28);
    ctx.translate(-cx, -hipY);

    // Moletom verde-petroleo moderno do motorista que vivia no celular
    const tx = cx - torsoW * 0.5;
    const ty = torsoTopY;
    ctx.save();
    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.fillStyle = '#2B7A78';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const g = ctx.createLinearGradient(tx, ty, tx + torsoW, ty);
    g.addColorStop(0.0, 'rgba(20, 44, 48, 0.25)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(tx, ty, torsoW, torsoH);
    // Faixa branca esportiva no peito
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(tx, ty + 86, torsoW, 24);
    ctx.restore();
    rr(ctx, tx, ty, torsoW, torsoH, torsoW * 0.44);
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();

    // Cabeca creme #F4EFE6 olhando arregalada pro espinho la na frente!
    ctx.save();
    ctx.translate(cx - 4 + tremor * 0.4, headY);
    ctx.rotate(-0.24);
    this._drawHeadBase(ctx, 0, 0, headRX, headRY, strokeW, 1);

    // Cabelo escuro arrepiado cobrindo 100% do topo (zero risquinho branco!)
    ctx.fillStyle = '#2A2522';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-headRX * 0.99, -18);
    ctx.bezierCurveTo(-headRX * 1.10, -headRY * 1.48, headRX * 1.08, -headRY * 1.48, headRX * 1.00, -10);
    ctx.quadraticCurveTo(headRX * 0.80, 12, headRX * 0.58, -14);
    ctx.quadraticCurveTo(10, -76, -headRX * 0.62, -52);
    ctx.quadraticCurveTo(-headRX * 0.86, -42, -headRX * 0.99, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Olhos enormes arregalados travados no espinho
    const fx = -28;
    const fy = 10;
    const eyeGap = 54;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.arc(fx - eyeGap * 0.5, fy, 26, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx + eyeGap * 0.5, fy, 26, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(fx - eyeGap * 0.5 - 8, fy + 2, 7.5, 0, Math.PI * 2);
    ctx.arc(fx + eyeGap * 0.5 - 8, fy + 2, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Sobrancelhas tensas + dentes cerrados travados
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx - eyeGap * 0.5 - 20, fy - 34);
    ctx.lineTo(fx - eyeGap * 0.5 + 14, fy - 46);
    ctx.moveTo(fx + eyeGap * 0.5 - 14, fy - 46);
    ctx.lineTo(fx + eyeGap * 0.5 + 20, fy - 34);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    rr(ctx, fx - 32, fy + 44, 64, 24, 9);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fx - 26, fy + 56);
    ctx.lineTo(fx + 26, fy + 56);
    ctx.stroke();

    // Duas gotas de suor azul-claro
    const dropA = ((t * 0.85) % 1.0);
    this._drawSweatDrop(ctx, -headRX * 0.68, -42 + easeOutCubic(dropA) * 26, 0.95);
    this._drawSweatDrop(ctx, headRX * 0.54, -22 + easeOutCubic((dropA + 0.5) % 1.0) * 24, 0.78);
    ctx.restore();
    ctx.restore();

    // 3. Braco da frente (direito) ESTICADO AO MAXIMO ate o aro inferior do volante (x=38)!
    drawLimb(
      ctx,
      cx + 38, shY + 38,
      cx - 190, shY + 132 - tremor,
      38, shY + 114 - tremor,
      20
    );
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(36, shY + 114 - tremor, 19, 0, Math.PI * 2);
    ctx.fill();
  }
}


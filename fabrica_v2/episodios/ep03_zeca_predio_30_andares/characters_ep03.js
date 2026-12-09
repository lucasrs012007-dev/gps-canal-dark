/**
 * characters_ep03.js - Elenco 2D-em-3D para ep03_zeca_predio_30_andares.
 *
 * Identidade oficial do Zeca (SKILL.md / GUIA.md):
 *   - Cabeca branca #FCF9F5, contorno grosso #060501
 *   - Moletom vermelho #E8322A, capuz #B01E19, cordoes #F5F2EA
 *   - Cabelo 7 pontas castanho #3A2416, tenis brancos #F5F2EA com faixa #E8322A
 *   - Mochila amarela #F4B732 nas costas para o climax do colchao inflavel
 *
 * Elenco adicional:
 *   - Seu Antonio: uniforme azul-marinho #1B365D, quepe com faixa dourada, bigode grisalho, caneca de cafe
 *   - Gato: personagem da analogia de velocidade terminal (pose paraquedas relaxada)
 *
 * 100% deterministico (zero Math.random, zero Date.now).
 */

import * as THREE from 'three';

const CW = 640;
const CH = 800;
const INK = '#060501';
const HEAD_WHITE = '#FCF9F5';

const ZECA = {
  hoodie: '#E8322A',
  hood: '#B01E19',
  hair: '#3A2416',
  cord: '#F5F2EA',
  shoe: '#F5F2EA',
  pack: '#F4B732',
  packDark: '#C98E12',
  sweat: '#58C4F6',
};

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

function drawLimb(ctx, x0, y0, mx, my, x1, y1, lw) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.stroke();
}

function drawSneaker(ctx, x, y, angle, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  ctx.fillStyle = ZECA.shoe;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  rr(ctx, -18, -11, 52, 24, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ZECA.hoodie;
  ctx.fillRect(-6, -3, 30, 8);
  ctx.restore();
}

function drawZecaHair(ctx, hx, hy, r, windStrength = 0) {
  const sway = windStrength * 14;
  ctx.save();
  ctx.fillStyle = ZECA.hair;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  // 7 pontas classicas do cabelo do Zeca balancando no vento da queda
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.85, hy - r * 0.30);
  ctx.lineTo(hx - r * 1.02 - sway * 0.4, hy - r * 0.88 - sway * 0.3);
  ctx.lineTo(hx - r * 0.58, hy - r * 0.78);
  ctx.lineTo(hx - r * 0.64 - sway * 0.2, hy - r * 1.32 - sway * 0.5);
  ctx.lineTo(hx - r * 0.24, hy - r * 0.94);
  ctx.lineTo(hx - r * 0.08, hy - r * 1.46 - sway * 0.7);
  ctx.lineTo(hx + r * 0.16, hy - r * 0.96);
  ctx.lineTo(hx + r * 0.42 + sway * 0.2, hy - r * 1.40 - sway * 0.6);
  ctx.lineTo(hx + r * 0.52, hy - r * 0.88);
  ctx.lineTo(hx + r * 0.88 + sway * 0.4, hy - r * 1.18 - sway * 0.4);
  ctx.lineTo(hx + r * 0.80, hy - r * 0.66);
  ctx.lineTo(hx + r * 1.04 + sway * 0.5, hy - r * 0.72 - sway * 0.2);
  ctx.lineTo(hx + r * 0.84, hy - r * 0.24);
  ctx.quadraticCurveTo(hx, hy - r * 0.62, hx - r * 0.85, hy - r * 0.30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFace(ctx, hx, hy, r, expr, blink, lookY = 0, sweat = false, t = 0) {
  const eyeY = hy - r * 0.04 + lookY * 14;
  const eyeGap = r * 0.34;

  // Olhos
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  if (blink) {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(hx - eyeGap - 12, eyeY);
    ctx.lineTo(hx - eyeGap + 12, eyeY);
    ctx.moveTo(hx + eyeGap - 12, eyeY);
    ctx.lineTo(hx + eyeGap + 12, eyeY);
    ctx.stroke();
  } else if (expr === 'panic' || expr === 'terror') {
    // Olhos arregalados com pupila pequena
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(hx - eyeGap, eyeY, 20, 0, Math.PI * 2);
    ctx.arc(hx + eyeGap, eyeY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    const jit = Math.sin(t * 28.0) * 2.5;
    ctx.beginPath();
    ctx.arc(hx - eyeGap + jit, eyeY, 7, 0, Math.PI * 2);
    ctx.arc(hx + eyeGap + jit, eyeY, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const er = expr === 'shock' ? 13 : 10;
    ctx.beginPath();
    ctx.ellipse(hx - eyeGap, eyeY, er, er * 1.22, 0, 0, Math.PI * 2);
    ctx.ellipse(hx + eyeGap, eyeY, er, er * 1.22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Brilho sutil nos olhos
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(hx - eyeGap - 3, eyeY - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(hx + eyeGap - 3, eyeY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sobrancelhas expressivas
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (expr === 'determined' || expr === 'smug') {
    ctx.moveTo(hx - eyeGap - 18, eyeY - 26);
    ctx.lineTo(hx - eyeGap + 14, eyeY - 17);
    ctx.moveTo(hx + eyeGap - 14, eyeY - 17);
    ctx.lineTo(hx + eyeGap + 18, eyeY - 26);
  } else if (expr === 'panic' || expr === 'terror' || expr === 'shock') {
    ctx.moveTo(hx - eyeGap - 18, eyeY - 24);
    ctx.lineTo(hx - eyeGap + 14, eyeY - 36);
    ctx.moveTo(hx + eyeGap - 14, eyeY - 36);
    ctx.lineTo(hx + eyeGap + 18, eyeY - 24);
  } else {
    ctx.moveTo(hx - eyeGap - 16, eyeY - 24);
    ctx.lineTo(hx - eyeGap + 14, eyeY - 28);
    ctx.moveTo(hx + eyeGap - 14, eyeY - 28);
    ctx.lineTo(hx + eyeGap + 16, eyeY - 24);
  }
  ctx.stroke();

  // Boca
  const my = hy + r * 0.42 + lookY * 6;
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  if (expr === 'panic' || expr === 'terror') {
    ctx.fillStyle = '#4A0F12';
    ctx.beginPath();
    ctx.ellipse(hx, my + 4, 24, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E5646A';
    ctx.beginPath();
    ctx.ellipse(hx, my + 18, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'shock') {
    ctx.fillStyle = '#4A0F12';
    ctx.beginPath();
    ctx.ellipse(hx, my, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'hero_grin' || expr === 'excited' || expr === 'smug') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(hx - 28, my - 4);
    ctx.quadraticCurveTo(hx, my + 26, hx + 30, my - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'determined') {
    ctx.beginPath();
    ctx.moveTo(hx - 22, my + 4);
    ctx.lineTo(hx + 22, my - 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(hx - 20, my);
    ctx.quadraticCurveTo(hx, my + 16, hx + 22, my - 2);
    ctx.stroke();
  }

  // Gotas de suor deterministicas
  if (sweat) {
    const sy = hy - r * 0.35 + ((t * 48) % 28);
    ctx.fillStyle = ZECA.sweat;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx + r * 0.72, sy - 14);
    ctx.quadraticCurveTo(hx + r * 0.88, sy + 6, hx + r * 0.72, sy + 14);
    ctx.quadraticCurveTo(hx + r * 0.56, sy + 6, hx + r * 0.72, sy - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export class EpisodeCharacter2D {
  constructor(role = 'zeca', heightMeters = 2.45) {
    this.role = role;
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
    const geo = new THREE.PlaneGeometry(this.planeW, this.planeH);
    geo.translate(0, this.planeH * 0.48, 0);

    const mat = new THREE.MeshStandardMaterial({
      map: this.texture,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.texture,
      emissiveIntensity: 0.90,
      color: new THREE.Color(0xffffff),
      roughness: 0.95,
      metalness: 0.0,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.texture,
      alphaTest: 0.42,
    });
    this.draw({ t: 0, pose: 'rooftop_leap', expr: 'excited' });
  }

  faceCamera(camera, rollZ = 0) {
    const dx = camera.position.x - this.mesh.position.x;
    const dz = camera.position.z - this.mesh.position.z;
    this.mesh.rotation.set(0, Math.atan2(dx, dz), rollZ);
  }

  draw(state = {}) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CW, CH);

    if (this.role === 'seu_antonio') {
      this._drawSeuAntonio(ctx, state);
    } else if (this.role === 'gato') {
      this._drawGato(ctx, state);
    } else {
      this._drawZeca(ctx, state);
    }
    this.texture.needsUpdate = true;
  }

  _drawZeca(ctx, state) {
    const t = Number(state.t || 0);
    const pose = state.pose || 'freefall_flail';
    const expr = state.expr || 'excited';
    const blink = Boolean(state.blink);
    const sweat = Boolean(state.sweat);
    const wind = Number(state.wind !== undefined ? state.wind : 0.7);
    const showBackpack = state.backpack !== false;

    const flailA = Math.sin(t * 14.0);
    const flailB = Math.cos(t * 11.5);
    const jitter = Math.sin(t * 22.0) * 4.0 * wind;

    let lean = 0.0;
    let bodyRot = 0.0;
    let armL = [-120, -20, -175, -90];
    let armR = [120, -20, 175, -90];
    let legL = [-46, 108, -76, 198];
    let legR = [46, 108, 76, 198];

    if (pose === 'rooftop_leap') {
      lean = 32;
      bodyRot = 0.18;
      armL = [-95, -55, -165, -120];
      armR = [110, -40, 178, -95];
      legL = [-58, 92, -108, 172];
      legR = [48, 84, 96, 152];
    } else if (pose === 'freefall_flail') {
      lean = flailA * 22;
      bodyRot = flailB * 0.16;
      armL = [-95 + flailA * 26, -40 - flailB * 35, -165 + flailB * 30, -110 - flailA * 48];
      armR = [95 - flailB * 26, -45 + flailA * 35, 165 - flailA * 30, -105 + flailB * 48];
      legL = [-54 + flailB * 20, 95 + flailA * 24, -90 + flailA * 28, 182 - flailB * 22];
      legR = [54 - flailA * 20, 95 - flailB * 24, 92 - flailB * 28, 182 + flailA * 22];
    } else if (pose === 'umbrella_glide') {
      lean = 10 + Math.sin(t * 6.0) * 8;
      bodyRot = Math.sin(t * 5.0) * 0.06;
      armL = [-82, -25, -135, 36];
      armR = [48, -95, 22, -185];
      legL = [-34 + Math.sin(t * 8.0) * 18, 108, -56 + Math.sin(t * 8.0) * 26, 206];
      legR = [36 - Math.sin(t * 8.0) * 18, 108, 52 - Math.sin(t * 8.0) * 26, 206];
    } else if (pose === 'umbrella_panic') {
      lean = -16 + flailA * 14;
      bodyRot = -0.14 + flailB * 0.08;
      armL = [-65, -90, -45, -178];
      armR = [65, -95, 36, -192];
      legL = [-68, 96, -116, 176];
      legR = [64, 92, 114, 168];
    } else if (pose === 'pool_dive') {
      lean = 26;
      bodyRot = 0.28;
      armL = [-76, 30, -96, 118];
      armR = [82, 26, 104, 112];
      legL = [-40, 88, -68, 178];
      legR = [44, 78, 78, 162];
    } else if (pose === 'star_spread') {
      // Pose estrela (skydiver X)
      lean = flailA * 8;
      bodyRot = Math.sin(t * 9.0) * 0.05;
      armL = [-122, -52 + flailA * 10, -210, -108 + flailB * 14];
      armR = [122, -52 - flailB * 10, 210, -108 - flailA * 14];
      legL = [-88, 96 + flailB * 10, -158, 186 - flailA * 10];
      legR = [88, 96 - flailA * 10, 158, 186 + flailB * 10];
    } else if (pose === 'gforce_brace') {
      lean = -12;
      bodyRot = -0.12 + Math.sin(t * 28.0) * 0.05;
      armL = [-86, -44, -44, -92];
      armR = [86, -44, 44, -92];
      legL = [-54, 74, -36, 158];
      legR = [54, 74, 36, 158];
    } else if (pose === 'meteor_dive') {
      lean = 28;
      bodyRot = 0.34 + Math.sin(t * 24.0) * 0.05;
      armL = [-102, -62, -162, -138];
      armR = [108, -66, 168, -142];
      legL = [-62, 82, -112, 162];
      legR = [62, 82, 112, 162];
    } else if (pose === 'backpack_pull') {
      lean = -10 + Math.sin(t * 7.0) * 8;
      bodyRot = -0.06;
      armL = [-82, -32, -148, -94];
      armR = [72, -36, 118, -124];
      legL = [-46, 102, -74, 194];
      legR = [46, 98, 72, 186];
    }

    ctx.save();
    ctx.translate(CW * 0.5 + jitter, 385);
    ctx.rotate(bodyRot);

    const hipX = 0;
    const hipY = 108;
    const shX = lean;
    const shY = -66;
    const headX = shX + lean * 0.25;
    const headY = shY - 104;

    // Mochila amarela atras do tronco (visivel nas laterais do moletom)
    if (showBackpack) {
      ctx.save();
      ctx.fillStyle = ZECA.pack;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      rr(ctx, shX - 96, shY + 12, 192, 148, 28);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ZECA.packDark;
      rr(ctx, shX - 80, shY + 28, 160, 38, 14);
      ctx.fill();
      ctx.restore();
    }

    // Pernas
    drawLimb(ctx, hipX - 24, hipY, hipX + legL[0], hipY + legL[1], hipX + legL[2], hipY + legL[3], 22);
    drawLimb(ctx, hipX + 24, hipY, hipX + legR[0], hipY + legR[1], hipX + legR[2], hipY + legR[3], 22);
    drawSneaker(ctx, hipX + legL[2], hipY + legL[3], -0.22, -1);
    drawSneaker(ctx, hipX + legR[2], hipY + legR[3], 0.22, 1);

    // Bracos
    drawLimb(ctx, shX - 46, shY + 24, shX + armL[0], shY + armL[1], shX + armL[2], shY + armL[3], 20);
    drawLimb(ctx, shX + 46, shY + 24, shX + armR[0], shY + armR[1], shX + armR[2], shY + armR[3], 20);

    // Moletom vermelho #E8322A com capuz #B01E19 e cordoes #F5F2EA
    ctx.fillStyle = ZECA.hoodie;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(shX - 66, shY);
    ctx.lineTo(shX + 66, shY);
    ctx.lineTo(hipX + 54, hipY + 12);
    ctx.lineTo(hipX - 54, hipY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bolso canguru sutil
    ctx.strokeStyle = ZECA.hood;
    ctx.lineWidth = 6;
    rr(ctx, hipX - 36, hipY - 52, 72, 42, 12);
    ctx.stroke();

    // Gola do capuz #B01E19
    ctx.fillStyle = ZECA.hood;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(shX, shY + 8, 56, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cordoes brancos #F5F2EA balancando no vento
    const cordLift = wind * 26;
    ctx.strokeStyle = ZECA.cord;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shX - 16, shY + 14);
    ctx.quadraticCurveTo(shX - 24 - wind * 14, shY + 52 - cordLift, shX - 18 - wind * 22, shY + 84 - cordLift * 1.4);
    ctx.moveTo(shX + 16, shY + 14);
    ctx.quadraticCurveTo(shX + 24 + wind * 14, shY + 52 - cordLift, shX + 20 + wind * 22, shY + 84 - cordLift * 1.4);
    ctx.stroke();

    // Cabeca branca #FCF9F5 com contorno grosso #060501
    const headR = 96;
    ctx.fillStyle = HEAD_WHITE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(headX, headY, headR * 1.08, headR * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawZecaHair(ctx, headX, headY, headR, wind);
    drawFace(ctx, headX, headY, headR, expr, blink, 0, sweat, t);
    ctx.restore();
  }

  _drawSeuAntonio(ctx, state) {
    const t = Number(state.t || 0);
    const pose = state.pose || 'coffee_chill';
    const lookUp = pose === 'coffee_spit_lookup' ? -1.0 : 0.0;
    const expr = pose === 'coffee_spit_lookup' ? 'shock' : 'neutral';
    const bob = Math.sin(t * 4.5) * 4;

    ctx.save();
    ctx.translate(CW * 0.5, 420 + bob);

    // Pernas (calca azul-marinho)
    drawLimb(ctx, -22, 110, -30, 198, -32, 290, 22);
    drawLimb(ctx, 22, 110, 30, 198, 34, 290, 22);

    // Braco esquerdo na cintura, direito segurando caneca de cafe
    drawLimb(ctx, -50, -30, -96, 36, -66, 94, 19);
    const mugX = pose === 'coffee_spit_lookup' ? 124 : 98;
    const mugY = pose === 'coffee_spit_lookup' ? 22 : -10;
    drawLimb(ctx, 50, -30, 86, 22, mugX, mugY, 19);

    // Caneca de cafe branca com vapor
    ctx.save();
    ctx.translate(mugX + 10, mugY - 12);
    ctx.rotate(pose === 'coffee_spit_lookup' ? 0.45 : -0.05);
    ctx.fillStyle = '#F7F5EE';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    rr(ctx, -18, -22, 36, 44, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, 0, 11, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    // Vapor da caneca
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.quadraticCurveTo(-12 + Math.sin(t * 6) * 6, -50, -4, -66);
    ctx.moveTo(8, -34);
    ctx.quadraticCurveTo(14 + Math.cos(t * 6) * 6, -52, 6, -68);
    ctx.stroke();
    ctx.restore();

    // Uniforme porteiro azul-marinho #1B365D com cracha dourado
    ctx.fillStyle = '#1B365D';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    rr(ctx, -64, -56, 128, 174, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4B732';
    ctx.fillRect(16, -24, 28, 14);

    // Cabeca
    const headY = -156;
    const headR = 90;
    ctx.fillStyle = HEAD_WHITE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(0, headY, headR * 1.06, headR * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Quepe de porteiro com faixa dourada #F4B732
    ctx.fillStyle = '#1B365D';
    ctx.beginPath();
    ctx.moveTo(-88, headY - 46);
    ctx.lineTo(-68, headY - 108);
    ctx.lineTo(68, headY - 108);
    ctx.lineTo(88, headY - 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4B732';
    ctx.fillRect(-74, headY - 62, 148, 16);
    ctx.fillStyle = '#0D1A2E';
    rr(ctx, -98, headY - 50, 196, 18, 9);
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 0, headY, headR, expr, false, lookUp, pose === 'coffee_spit_lookup', t);

    // Bigode grisalho iconico do Seu Antonio
    ctx.fillStyle = '#8F9AA8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-46, headY + 24);
    ctx.quadraticCurveTo(0, headY + 6, 46, headY + 24);
    ctx.quadraticCurveTo(0, headY + 38, -46, headY + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawGato(ctx, state) {
    const t = Number(state.t || 0);
    const sway = Math.sin(t * 7.5) * 14;
    ctx.save();
    ctx.translate(CW * 0.5, 420 + Math.sin(t * 5.0) * 10);

    // Rabo balancando no vento
    ctx.strokeStyle = '#E29A48';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 70);
    ctx.quadraticCurveTo(148, 22 + sway, 174, -46 + sway);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();

    // Patas abertas em paraquedas relaxado
    const paws = [[-136, -34], [136, -34], [-118, 118], [118, 118]];
    paws.forEach(([px, py], i) => {
      const k = Math.sin(t * 9.0 + i * 1.4) * 8;
      drawLimb(ctx, px * 0.32, py * 0.35, px * 0.72, py * 0.65 + k, px, py + k, 20);
    });

    // Corpo laranja-creme fofo
    ctx.fillStyle = '#F2B161';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(0, 32, 92, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cabeca com orelhas pontudas
    const hy = -68;
    ctx.beginPath();
    ctx.moveTo(-66, hy - 34);
    ctx.lineTo(-82, hy - 108);
    ctx.lineTo(-22, hy - 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(66, hy - 34);
    ctx.lineTo(82, hy - 108);
    ctx.lineTo(22, hy - 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, hy, 78, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Olhos calmos e bigodes de gato
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-26, hy - 6, 9, 0, Math.PI * 2);
    ctx.arc(26, hy - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E87373';
    ctx.beginPath();
    ctx.moveTo(-9, hy + 12);
    ctx.lineTo(9, hy + 12);
    ctx.lineTo(0, hy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-36, hy + 12); ctx.lineTo(-86, hy + 6);
    ctx.moveTo(-36, hy + 22); ctx.lineTo(-84, hy + 28);
    ctx.moveTo(36, hy + 12); ctx.lineTo(86, hy + 6);
    ctx.moveTo(36, hy + 22); ctx.lineTo(84, hy + 28);
    ctx.stroke();
    ctx.restore();
  }
}

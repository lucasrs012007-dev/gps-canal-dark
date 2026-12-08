// characters.js - Boneco palito 2D em CanvasTexture com proporcoes exatas da Secao 3
// Proporcoes medidas (Secao 3):
//   Cabeca: 27% da altura, bola levemente mais larga que alta, branca (#fcf9f5), sem pescoco
//   Tronco: 32% da altura, forma de pilula/ovo, 75% a 85% da largura da cabeca
//   Pernas: 40% da altura, duas linhas pretas finas e retas com pe oval pequeno
//   Contorno: #060501, 2.2% a 2.5% da largura da cabeca
//   Olhos: dois ovais pretos, 6% a 10% da largura da cabeca, afastados 27% da largura da cabeca
//   Bracos: fio preto curvo, mao em bola preta, dedo aponta quando precisa
//   Prop na mao: desenhado em 2D junto com o boneco (ex: marreta / chave inglesa)
import * as THREE from './vendor/three.module.min.js';

const CW = 1024;
const CH = 1280;
const INK = '#060501';
const HEAD_WHITE = '#fcf9f5';

// Geometria base do boneco dentro do canvas 1024x1280:
// H_char = 900px -> pes em y = 1226 (pisa exatamente no chao Y=0 no 3D), topo cabeca em y = 326
const FEET_Y = 1226;
const H_CHAR = 900;
const HEAD_H = H_CHAR * 0.27;       // 243px (27%)
const HEAD_W = HEAD_H * 1.11;       // 270px (levemente mais larga que alta)
const HEAD_RX = HEAD_W * 0.5;       // 135px
const HEAD_RY = HEAD_H * 0.5;       // 121.5px
const TORSO_H = H_CHAR * 0.32;      // 288px (32%)
const TORSO_W = HEAD_W * 0.80;      // 216px (80% da largura da cabeca -> entre 75% e 85%)
const LEG_H = H_CHAR * 0.40;        // 360px (40%)
const STROKE_W = HEAD_W * 0.024;    // 6.48px (2.4% da largura da cabeca -> entre 2.2% e 2.5%)
const EYE_W = HEAD_W * 0.082;       // 22.1px (8.2% -> entre 6% e 10%)
const EYE_H = EYE_W * 1.28;         // 28.3px oval vertical
const EYE_GAP = HEAD_W * 0.27;      // 72.9px (exatos 27% da largura da cabeca)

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

export class StickCharacter {
  constructor(role = 'builder') {
    this.role = role; // 'builder' (bone vermelho + macacao azul) | 'citizen' (cabelo + casaco escuro)
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW / 2;   // 512x640 com transform 0.5 -> mesma proporcao, 12x mais rapido no SwiftShader
    this.canvas.height = CH / 2;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    // Plano 3D vertical: altura 2.65m no mundo (boneco H_CHAR = 900/1280 = 70.3% -> ~1.86m real!)
    this.planeH = 2.65;
    this.planeW = this.planeH * (CW / CH);
    this.footOffsetY = (CH - FEET_Y) / CH * this.planeH; // margem transparente abaixo do pe

    const geo = new THREE.PlaneGeometry(this.planeW, this.planeH);
    // Desloca geometria para que y=0 do mesh fique EXATAMENTE na sola dos pes!
    geo.translate(0, this.planeH * 0.5 - this.footOffsetY, 0);

    // Secao 6: o boneco quase nao escurece com a luz (emissao alta + pouca resposta a luz)
    // Secao 2: alphaTest para contorno limpo + customDepthMaterial para sombra real no chao 3D
    const mat = new THREE.MeshStandardMaterial({
      map: this.texture,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.texture,
      emissiveIntensity: 0.90,
      color: new THREE.Color(0xffffff),
      roughness: 0.98,
      metalness: 0.0,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = false;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.texture,
      alphaTest: 0.45,
    });

    // Sombra de contato macia no chao 3D (reforca a sombra direcional real do customDepthMaterial!)
    const sc = document.createElement('canvas');
    sc.width = sc.height = 128;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    sg.addColorStop(0, 'rgba(6, 5, 1, 0.44)');
    sg.addColorStop(0.6, 'rgba(6, 5, 1, 0.18)');
    sg.addColorStop(1, 'rgba(6, 5, 1, 0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const sTex = new THREE.CanvasTexture(sc);
    sTex.colorSpace = THREE.SRGBColorSpace;
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.62),
      new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI * 0.5;
    shadowDisc.position.set(-0.08, 0.014, -0.05);
    this.mesh.add(shadowDisc);

    this.draw({ t: 0, pose: 'idle', expr: 'neutral', talk: 0, blink: false, sweat: false, prop: null, faceDir: 1 });
  }

  /** Gira no eixo vertical Y para ficar sempre de frente para a camera (Secao 2). */
  faceCamera(camera) {
    const dx = camera.position.x - this.mesh.position.x;
    const dz = camera.position.z - this.mesh.position.z;
    this.mesh.rotation.y = Math.atan2(dx, dz);
  }

  /**
   * Redesenha o boneco inteiro a cada quadro em funcao exclusiva de `state` (100% deterministico).
   * state: { t, pose, expr, talk, blink, sweat, prop, faceDir, headTilt, bodyLean }
   */
  draw(state) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(0.5, 0, 0, 0.5, 0, 0);

    const t = state.t || 0;
    const pose = state.pose || 'idle';
    const expr = state.expr || 'neutral';
    const talk = state.talk || 0;
    const blink = !!state.blink;
    const sweat = !!state.sweat;
    const prop = state.prop || null;
    const faceDir = state.faceDir === -1 ? -1 : 1;

    // Leve balanco natural e inclinacao de corpo para evitar boneco duro (Secao 3)
    const bobY = Math.sin(t * 7.5 + (this.role === 'builder' ? 0 : 1.7)) * 6;
    const headRoll = (state.headTilt || 0) + Math.sin(t * 5.2 + (this.role === 'builder' ? 0.3 : 2.1)) * 0.055;
    const bodyLean = (state.bodyLean || 0) + (pose === 'action_hang' ? 0.07 : pose === 'shock' ? -0.04 : pose === 'point_up' ? 0.045 : 0);

    const cx = CW * 0.5;
    const hipY = FEET_Y - LEG_H;                    // 866
    const torsoTopY = hipY - TORSO_H + 14;          // 592
    const torsoCenterY = (hipY + torsoTopY) * 0.5;  // 729
    const headCY = torsoTopY - HEAD_RY + 22 + bobY; // 492 (sem pescoco, encaixada sobre o tronco)

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. PERNAS (40% da altura: duas linhas pretas finas e retas + pe oval pequeno)
    const legSpread = pose === 'action_hang' ? 52 : pose === 'shock' ? 58 : 40;
    const leftFootX = cx - legSpread;
    const rightFootX = cx + legSpread;
    const leftKneeOff = pose === 'action_hang' ? -10 : 0;
    const rightKneeOff = pose === 'cheer' ? 8 : 0;

    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.15;
    ctx.beginPath();
    ctx.moveTo(cx - 32, hipY - 8);
    ctx.lineTo(leftFootX + leftKneeOff, FEET_Y - 12);
    ctx.moveTo(cx + 32, hipY - 8);
    ctx.lineTo(rightFootX + rightKneeOff, FEET_Y - 12);
    ctx.stroke();

    // Pes ovais pequenos firmes em FEET_Y
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(leftFootX - 8, FEET_Y - 10, 26, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(rightFootX + 8, FEET_Y - 10, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Parte superior gira levemente no quadril para atuacao viva
    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(bodyLean);
    ctx.translate(-cx, -hipY);

    // 2. BRACO DE TRAS
    this._drawArms(ctx, cx, torsoTopY + 54 + bobY * 0.4, pose, faceDir, prop, t, 'back');

    // 3. TRONCO (32% da altura, pilula/ovo, 80% da largura da cabeca) + ROUPA
    this._drawTorso(ctx, cx, torsoCenterY + bobY * 0.5, TORSO_W, TORSO_H);

    // 4. BRACOS DA FRENTE (fio preto curvo + mao em bola preta + dedo/ferramenta 2D)
    this._drawArms(ctx, cx, torsoTopY + 54 + bobY * 0.4, pose, faceDir, prop, t, 'front');

    // 5. CABECA (27% da altura, bola branca #fcf9f5 encaixada por cima do tronco, sem pescoco)
    ctx.save();
    ctx.translate(cx, headCY);
    ctx.rotate(headRoll);

    // Forma principal da cabeca branca chapada (cena externa: branco puro #fcf9f5)
    ctx.beginPath();
    ctx.ellipse(0, 0, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
    ctx.fillStyle = HEAD_WHITE;
    ctx.fill();
    ctx.lineWidth = STROKE_W;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Rosto (deslocado suavemente na direcao do olhar)
    const lookX = faceDir * 14;
    this._drawFace(ctx, lookX, 6, expr, talk, blink, sweat, t);

    // Chapeu ou cabelo por cima da cabeca, com contorno preto
    this._drawHeadgear(ctx, faceDir);

    ctx.restore();
    ctx.restore();
    ctx.restore();

    this.texture.needsUpdate = true;
  }

  _drawTorso(ctx, cx, cy, w, h) {
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;
    ctx.save();
    // Clip interno para roupas limpas dentro da pilula
    rr(ctx, x, y, w, h, w * 0.46);
    if (this.role === 'builder') {
      // Camisa clara por baixo + macacao azul (#628dc0 da Secao 7!)
      ctx.fillStyle = '#e7e2d8';
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Corpo do macacao azul
      ctx.fillStyle = '#628dc0';
      ctx.fillRect(x, y + h * 0.30, w, h * 0.72);
      // Alcas do macacao
      ctx.fillRect(x + w * 0.20, y, w * 0.16, h * 0.34);
      ctx.fillRect(x + w * 0.64, y, w * 0.16, h * 0.34);
      // Contornos internos do macacao
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.85;
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.32);
      ctx.lineTo(x + w * 0.20, y + h * 0.32);
      ctx.moveTo(x + w * 0.36, y + h * 0.32);
      ctx.lineTo(x + w * 0.64, y + h * 0.32);
      ctx.moveTo(x + w * 0.80, y + h * 0.32);
      ctx.lineTo(x + w, y + h * 0.32);
      ctx.stroke();
      // Alcas contornadas
      ctx.strokeRect(x + w * 0.20, y - 6, w * 0.16, h * 0.38);
      ctx.strokeRect(x + w * 0.64, y - 6, w * 0.16, h * 0.38);
      // Dois botoes dourados + bolso frontal
      ctx.fillStyle = '#f2c14e';
      for (const bx of [x + w * 0.28, x + w * 0.72]) {
        ctx.beginPath(); ctx.arc(bx, y + h * 0.34, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      rr(ctx, cx - 36, y + h * 0.48, 72, 54, 10);
      ctx.fillStyle = '#537bb0';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Cidadao: casaco escuro (#2e214a da Secao 7!) com gola clara, faixa vermelha (#b44245) e botoes
      ctx.fillStyle = '#2e214a';
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Gola clara em V no topo
      ctx.fillStyle = '#fcf9f5';
      ctx.beginPath();
      ctx.moveTo(cx - 42, y);
      ctx.lineTo(cx, y + 66);
      ctx.lineTo(cx + 42, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.85;
      ctx.stroke();
      // Faixa vermelha na cintura (#b44245)
      ctx.fillStyle = '#b44245';
      ctx.fillRect(x, y + h * 0.64, w, 30);
      ctx.strokeRect(x - 4, y + h * 0.64, w + 8, 30);
      // Dois botoes claros
      ctx.fillStyle = '#d6c8ab';
      for (const by of [y + h * 0.34, y + h * 0.50]) {
        ctx.beginPath(); ctx.arc(cx, by, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    // Contorno externo grosso do tronco
    rr(ctx, x, y, w, h, w * 0.46);
    ctx.lineWidth = STROKE_W;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  _drawHeadgear(ctx, faceDir) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W;
    if (this.role === 'builder') {
      // Bone vermelho (#d8364b da Secao 7!) por cima da cabeca
      ctx.save();
      ctx.scale(faceDir, 1);
      // Calota do bone
      ctx.beginPath();
      ctx.arc(0, -24, HEAD_RX * 0.95, Math.PI * 1.06, Math.PI * 1.97);
      ctx.quadraticCurveTo(HEAD_RX * 0.5, -56, -HEAD_RX * 0.93, -44);
      ctx.closePath();
      ctx.fillStyle = '#d8364b';
      ctx.fill();
      ctx.stroke();
      // Aba para a frente
      ctx.beginPath();
      ctx.moveTo(HEAD_RX * 0.56, -54);
      ctx.quadraticCurveTo(HEAD_RX * 1.38, -56, HEAD_RX * 1.32, -34);
      ctx.quadraticCurveTo(HEAD_RX * 0.82, -26, HEAD_RX * 0.36, -42);
      ctx.closePath();
      ctx.fillStyle = '#b42a3d';
      ctx.fill();
      ctx.stroke();
      // Botaozinho no topo do bone
      ctx.beginPath();
      ctx.arc(0, -HEAD_RY - 22, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#d8364b';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Cabelo escuro estilizado com topete e contorno preto
      ctx.beginPath();
      ctx.moveTo(-HEAD_RX * 0.85, -48);
      ctx.quadraticCurveTo(-HEAD_RX * 0.92, -135, -34, -HEAD_RY - 28);
      ctx.lineTo(-10, -HEAD_RY - 44);
      ctx.lineTo(14, -HEAD_RY - 20);
      ctx.lineTo(44, -HEAD_RY - 38);
      ctx.quadraticCurveTo(HEAD_RX * 0.95, -118, HEAD_RX * 0.84, -46);
      ctx.quadraticCurveTo(20, -78, -HEAD_RX * 0.85, -48);
      ctx.closePath();
      ctx.fillStyle = '#2e214a';
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawFace(ctx, ox, oy, expr, talk, blink, sweat, t) {
    const lx = ox - EYE_GAP * 0.5;
    const rx = ox + EYE_GAP * 0.5;
    const ey = oy - 12;

    // Sobrancelhas em traco curto
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 0.9;
    ctx.beginPath();
    if (expr === 'shock' || expr === 'worried') {
      ctx.moveTo(lx - 20, ey - 32); ctx.lineTo(lx + 14, ey - 42);
      ctx.moveTo(rx - 14, ey - 42); ctx.lineTo(rx + 20, ey - 32);
    } else if (expr === 'doubt' || expr === 'angry') {
      ctx.moveTo(lx - 18, ey - 34); ctx.lineTo(lx + 16, ey - 24);
      ctx.moveTo(rx - 16, ey - 24); ctx.lineTo(rx + 18, ey - 34);
    } else if (expr === 'happy') {
      ctx.moveTo(lx - 16, ey - 34); ctx.quadraticCurveTo(lx, ey - 42, lx + 16, ey - 34);
      ctx.moveTo(rx - 16, ey - 34); ctx.quadraticCurveTo(rx, ey - 42, rx + 16, ey - 34);
    } else {
      ctx.moveTo(lx - 16, ey - 32); ctx.lineTo(lx + 14, ey - 32);
      ctx.moveTo(rx - 14, ey - 32); ctx.lineTo(rx + 16, ey - 32);
    }
    ctx.stroke();

    // Olhos (Secao 3: ponto, anel com pupila no susto, arco no riso, palpebra reta na duvida, piscada 4-5q)
    for (const ex of [lx, rx]) {
      if (blink) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.95;
        ctx.beginPath();
        ctx.moveTo(ex - 14, ey);
        ctx.lineTo(ex + 14, ey);
        ctx.stroke();
      } else if (expr === 'happy') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.95;
        ctx.beginPath();
        ctx.arc(ex, ey + 6, 15, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (expr === 'shock') {
        // Olho de anel branco grande com pupila pequena (susto)
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.85;
        ctx.beginPath();
        ctx.ellipse(ex, ey, EYE_W * 0.92, EYE_H * 0.92, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (expr === 'doubt') {
        // Palpebra reta sobre olho oval
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey + 4, EYE_W * 0.50, EYE_H * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = HEAD_WHITE;
        ctx.fillRect(ex - 18, ey - 16, 36, 15);
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.85;
        ctx.beginPath();
        ctx.moveTo(ex - 16, ey - 1);
        ctx.lineTo(ex + 16, ey - 1);
        ctx.stroke();
      } else {
        // Olho de ponto oval preto padrao (6% a 10% da largura da cabeca)
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey, EYE_W * 0.50, EYE_H * 0.50, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Boca (linha, aberta oval falando/susto, sorriso com dentes)
    const my = oy + 46;
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 0.9;
    if (expr === 'shock') {
      ctx.fillStyle = '#2a1216';
      ctx.beginPath();
      ctx.ellipse(ox, my + 4, 24, 30 + talk * 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'happy') {
      // Sorriso com dentes brancos
      ctx.beginPath();
      ctx.moveTo(ox - 34, my - 6);
      ctx.quadraticCurveTo(ox, my + 36, ox + 34, my - 6);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    } else if (talk > 0.25) {
      ctx.fillStyle = '#2a1216';
      ctx.beginPath();
      ctx.ellipse(ox, my + 2, 18 + talk * 8, 12 + talk * 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'worried') {
      ctx.beginPath();
      ctx.arc(ox, my + 20, 22, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    } else if (expr === 'doubt') {
      ctx.beginPath();
      ctx.moveTo(ox - 20, my + 4);
      ctx.lineTo(ox + 22, my - 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(ox - 20, my);
      ctx.quadraticCurveTo(ox, my + 12, ox + 20, my);
      ctx.stroke();
    }

    // Gota de suor azul na testa quando da errado / susto (Secao 3)
    if (sweat) {
      const sy = -42 + Math.sin(t * 10) * 4;
      const sx = ox + (ox >= 0 ? -76 : 76);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 22);
      ctx.bezierCurveTo(sx + 16, sy - 2, sx + 15, sy + 18, sx, sy + 18);
      ctx.bezierCurveTo(sx - 15, sy + 18, sx - 16, sy - 2, sx, sy - 22);
      ctx.closePath();
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.lineWidth = STROKE_W * 0.72;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }

  _drawArms(ctx, cx, shoulderY, pose, faceDir, prop, t, layer) {
    // layer 'back' desenha apenas se houver braco atras; aqui todos os bracos saem das laterais do tronco
    if (layer === 'back') return;

    const lShoX = cx - TORSO_W * 0.44;
    const rShoX = cx + TORSO_W * 0.44;
    const swing = Math.sin(t * 9) * 14;

    let lMid, lEnd, rMid, rEnd, pointRight = false;

    if (pose === 'action_hang') {
      // Erguendo marreta/ponte para cima-direita
      lMid = [lShoX - 75, shoulderY + 35];
      lEnd = [lShoX - 110, shoulderY - 30];
      rMid = [rShoX + 85, shoulderY - 35];
      rEnd = [rShoX + 135, shoulderY - 125 + Math.sin(t * 16) * 26];
    } else if (pose === 'point_up') {
      lMid = [lShoX - 55, shoulderY + 75];
      lEnd = [lShoX - 42, shoulderY + 145];
      rMid = [rShoX + 75, shoulderY - 25];
      rEnd = [rShoX + 148, shoulderY - 115];
      pointRight = true;
    } else if (pose === 'shock') {
      // Maos perto das bochechas / erguidas em choque (sem tampar o rosto!)
      lMid = [lShoX - 95, shoulderY + 10];
      lEnd = [lShoX - 115, shoulderY - 82 + swing * 0.4];
      rMid = [rShoX + 95, shoulderY + 10];
      rEnd = [rShoX + 115, shoulderY - 82 - swing * 0.4];
    } else if (pose === 'explain') {
      lMid = [lShoX - 88, shoulderY + 42];
      lEnd = [lShoX - 135, shoulderY - 10 + swing * 0.5];
      rMid = [rShoX + 88, shoulderY + 28];
      rEnd = [rShoX + 142, shoulderY - 26 - swing * 0.5];
    } else if (pose === 'cheer') {
      lMid = [lShoX - 82, shoulderY - 30];
      lEnd = [lShoX - 120, shoulderY - 128 + Math.sin(t * 14) * 16];
      rMid = [rShoX + 82, shoulderY - 30];
      rEnd = [rShoX + 120, shoulderY - 128 - Math.sin(t * 14) * 16];
    } else {
      // idle natural com leve balanco
      lMid = [lShoX - 58, shoulderY + 72];
      lEnd = [lShoX - 54, shoulderY + 148 + swing * 0.3];
      rMid = [rShoX + 58, shoulderY + 72];
      rEnd = [rShoX + 54, shoulderY + 148 - swing * 0.3];
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.1;
    // Braco esquerdo
    ctx.beginPath();
    ctx.moveTo(lShoX, shoulderY);
    ctx.quadraticCurveTo(lMid[0], lMid[1], lEnd[0], lEnd[1]);
    ctx.stroke();
    // Braco direito
    ctx.beginPath();
    ctx.moveTo(rShoX, shoulderY);
    ctx.quadraticCurveTo(rMid[0], rMid[1], rEnd[0], rEnd[1]);
    ctx.stroke();

    // Prop 2D na mao direita desenhado junto com o boneco (Secao 2: marreta)
    if (prop === 'hammer') {
      ctx.save();
      ctx.translate(rEnd[0], rEnd[1]);
      ctx.rotate(-0.48 + Math.sin(t * 16) * 0.28);
      // Cabo de madeira clara (#d6c8ab)
      rr(ctx, -10, -125, 20, 155, 8);
      ctx.fillStyle = '#d6c8ab';
      ctx.fill();
      ctx.lineWidth = STROKE_W * 0.85;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Cabeca da marreta bronze cinza (#747482)
      rr(ctx, -48, -148, 96, 46, 10);
      ctx.fillStyle = '#747482';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Maos em bola preta (Secao 3) + dedo apontando quando precisa
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(lEnd[0], lEnd[1], 17, 0, Math.PI * 2);
    ctx.arc(rEnd[0], rEnd[1], 17, 0, Math.PI * 2);
    ctx.fill();

    if (pointRight) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 1.05;
      ctx.beginPath();
      ctx.moveTo(rEnd[0], rEnd[1]);
      ctx.lineTo(rEnd[0] + 34, rEnd[1] - 26);
      ctx.stroke();
    }
  }
}

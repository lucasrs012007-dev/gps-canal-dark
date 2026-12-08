// characters.js - Boneco palito 2D em CanvasTexture com proporcoes da Secao 3
// e acabamento + atuacao assimetrica calibrados em refs/ (ref_01, ref_06, ref_07, ref_12)
import * as THREE from './vendor/three.module.min.js';

const CW = 1024;
const CH = 1280;
const INK = '#141317';
const HEAD_WHITE = '#fcf9f5';

// Proporcoes estruturais (Secao 3):
//   Cabeca 27%, Tronco 32% (largura 80% da cabeca), Pernas 40%, contorno ~2.5% da largura da cabeca
const FEET_Y = 1226;
const H_CHAR = 900;
const HEAD_H = H_CHAR * 0.27;       // 243px
const HEAD_W = HEAD_H * 1.11;       // 270px
const HEAD_RX = HEAD_W * 0.5;       // 135px
const HEAD_RY = HEAD_H * 0.5;       // 121.5px
const TORSO_H = H_CHAR * 0.32;      // 288px
const TORSO_W = HEAD_W * 0.79;      // 213px
const LEG_H = H_CHAR * 0.40;        // 360px
const STROKE_W = HEAD_W * 0.025;    // 6.75px
const EYE_W = HEAD_W * 0.084;       // 22.7px
const EYE_H = EYE_W * 1.24;         // 28.1px
const EYE_GAP = HEAD_W * 0.27;      // 72.9px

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
    this.role = role; // 'builder' | 'citizen'
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW / 2;   // 512x640 com transform 0.5 -> rapido e nitido
    this.canvas.height = CH / 2;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    // Altura de 2.55m no mundo (boneco H_CHAR = 70.3% -> ~1.79m real)
    this.planeH = 2.55;
    this.planeW = this.planeH * (CW / CH);
    this.footOffsetY = ((CH - FEET_Y) / CH) * this.planeH;

    const geo = new THREE.PlaneGeometry(this.planeW, this.planeH);
    geo.translate(0, this.planeH * 0.5 - this.footOffsetY, 0);

    // Emissao alta para manter cores limpas de boneco 2D, com leve resposta a luz solar
    const mat = new THREE.MeshStandardMaterial({
      map: this.texture,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.texture,
      emissiveIntensity: 0.92,
      color: new THREE.Color(0xffffff),
      roughness: 0.96,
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

    // Sombra de contato suave no chao 3D (alinhada ao sol)
    const sc = document.createElement('canvas');
    sc.width = sc.height = 128;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 10, 64, 64, 58);
    sg.addColorStop(0.0, 'rgba(20, 26, 36, 0.38)');
    sg.addColorStop(0.6, 'rgba(20, 26, 36, 0.14)');
    sg.addColorStop(1.0, 'rgba(20, 26, 36, 0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const sTex = new THREE.CanvasTexture(sc);
    sTex.colorSpace = THREE.SRGBColorSpace;
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.56),
      new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI * 0.5;
    shadowDisc.position.set(-0.14, 0.015, -0.06);
    this.mesh.add(shadowDisc);

    this.draw({ t: 0, pose: 'idle', expr: 'neutral', talk: 0, blink: false, sweat: false, prop: null, faceDir: 1 });
  }

  faceCamera(camera) {
    const dx = camera.position.x - this.mesh.position.x;
    const dz = camera.position.z - this.mesh.position.z;
    this.mesh.rotation.y = Math.atan2(dx, dz);
  }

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

    // Movimento organico suave (curvas senoidais defasadas para evitar rigidez robotica)
    const phase = this.role === 'builder' ? 0.0 : 1.9;
    const breath = Math.sin(t * 4.8 + phase);
    const gestureWave = Math.sin(t * 7.2 + phase);

    // Dinamica de quadril, inclinacao de tronco e cabeca por pose (calibrado em ref_01, ref_06, ref_07)
    let baseLean = 0.0;
    let hipDrop = 0;
    let hipShift = 0;
    let baseHeadTilt = 0.0;

    if (pose === 'action_hang') {
      baseLean = 0.19 * faceDir + Math.sin(t * 11.5) * 0.035;
      hipDrop = 34;
      hipShift = 22 * faceDir;
      baseHeadTilt = -0.10 * faceDir;
    } else if (pose === 'point_up') {
      baseLean = -0.05 * faceDir;
      hipDrop = 10;
      hipShift = -10 * faceDir;
      baseHeadTilt = -0.09 * faceDir;
    } else if (pose === 'explain') {
      baseLean = 0.08 * faceDir + breath * 0.025;
      hipDrop = 12;
      hipShift = 10 * faceDir;
      baseHeadTilt = 0.06 * faceDir;
    } else if (pose === 'skeptic_chin') {
      baseLean = -0.09 * faceDir + breath * 0.018;
      hipDrop = 8;
      hipShift = -14 * faceDir;
      baseHeadTilt = -0.08 * faceDir;
    } else if (pose === 'worried_step') {
      baseLean = 0.13 * faceDir + Math.sin(t * 8.5) * 0.025;
      hipDrop = 22;
      hipShift = 14 * faceDir;
      baseHeadTilt = 0.08 * faceDir;
    } else if (pose === 'shock') {
      baseLean = -0.11 * faceDir + Math.sin(t * 14.0) * 0.022;
      hipDrop = 28;
      hipShift = -12 * faceDir;
      baseHeadTilt = -0.09 * faceDir;
    } else if (pose === 'cheer') {
      baseLean = 0.07 * faceDir;
      hipDrop = 16 - Math.abs(Math.sin(t * 10.0)) * 22;
      hipShift = 6 * faceDir;
      baseHeadTilt = 0.09 * faceDir;
    } else {
      baseLean = 0.03 * faceDir + breath * 0.018;
      hipDrop = 6;
      hipShift = 4 * faceDir;
    }

    const bodyLean = (state.bodyLean || 0) + baseLean;
    const headRoll = (state.headTilt || 0) + baseHeadTilt + Math.sin(t * 4.4 + phase) * 0.038;
    const bobY = breath * 5.5;

    const cx = CW * 0.5 + hipShift;
    const hipY = FEET_Y - LEG_H + hipDrop;
    const torsoTopY = hipY - TORSO_H + 14;
    const torsoCenterY = (hipY + torsoTopY) * 0.5;
    const headCY = torsoTopY - HEAD_RY + 24 + bobY * 0.7;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. PERNAS CURVAS COM JOELHOS ASSIMETRICOS (como ref_01, ref_07, ref_12!)
    this._drawLegs(ctx, cx, hipY, pose, faceDir, t);

    // Parte superior rotacionada no quadril para inclinacao natural de atuacao
    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(bodyLean);
    ctx.translate(-cx, -hipY);

    // 2. BRACO DE TRAS (quando um braco passa atras do tronco)
    this._drawArms(ctx, cx, torsoTopY + 56 + bobY * 0.35, pose, faceDir, prop, t, gestureWave, 'back');

    // 3. TRONCO (pilula com sombreamento 2D sutil + contorno grosso)
    this._drawTorso(ctx, cx, torsoCenterY + bobY * 0.45, TORSO_W, TORSO_H, faceDir);

    // 4. BRACO DA FRENTE + FERRAMENTA 2D
    this._drawArms(ctx, cx, torsoTopY + 56 + bobY * 0.35, pose, faceDir, prop, t, gestureWave, 'front');

    // 5. CABECA BRANCA COM SOMBREAMENTO SUTIL (calibrado em ref_01, ref_06, ref_07!)
    ctx.save();
    ctx.translate(cx, headCY);
    ctx.rotate(headRoll);

    // Base branca + crescente de sombra fria suave no lado oposto ao sol (lado esquerdo/baixo)
    ctx.beginPath();
    ctx.ellipse(0, 0, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
    ctx.fillStyle = HEAD_WHITE;
    ctx.fill();

    ctx.save();
    ctx.clip();
    const hGrad = ctx.createRadialGradient(HEAD_RX * 0.34, -HEAD_RY * 0.32, HEAD_RX * 0.18, -HEAD_RX * 0.12, HEAD_RY * 0.16, HEAD_RX * 1.25);
    hGrad.addColorStop(0.0, 'rgba(255, 254, 250, 0.0)');
    hGrad.addColorStop(0.68, 'rgba(218, 224, 234, 0.10)');
    hGrad.addColorStop(1.0, 'rgba(170, 180, 198, 0.34)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(-HEAD_RX - 6, -HEAD_RY - 6, HEAD_W + 12, HEAD_H + 12);
    ctx.restore();

    // Contorno preto grosso
    ctx.beginPath();
    ctx.ellipse(0, 0, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
    ctx.lineWidth = STROKE_W;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Rosto expressivo deslocado na direcao do olhar
    const lookX = faceDir * 16;
    this._drawFace(ctx, lookX, 8, expr, talk, blink, sweat, faceDir, t);

    // Bone / cabelo com mechas laterais + sombreamento suave (ref_01, ref_06, ref_07)
    this._drawHeadgear(ctx, faceDir);

    ctx.restore();
    ctx.restore();
    ctx.restore();

    this.texture.needsUpdate = true;
  }

  _drawLegs(ctx, cx, hipY, pose, faceDir, t) {
    // Base no eixo horizontal central da tela (CW*0.5), com pes assimetricos plantados no chao!
    const groundX = CW * 0.5;
    let lHip, lKnee, lFoot, rHip, rKnee, rFoot;

    if (pose === 'action_hang') {
      // Base de acao firme inclinada pra frente (como o trabalhador de ref_01 e ref_07!)
      lHip = [cx - 34, hipY - 10];
      lKnee = [groundX - 78, hipY + 172];
      lFoot = [groundX - 96, FEET_Y - 12];

      rHip = [cx + 28, hipY - 8];
      rKnee = [groundX + 76, hipY + 158];
      rFoot = [groundX + 58, FEET_Y - 12];
    } else if (pose === 'shock') {
      // Recuo assustado com joelhos dobrados assimetricos
      lHip = [cx - 32, hipY - 8];
      lKnee = [groundX - 74, hipY + 165];
      lFoot = [groundX - 66, FEET_Y - 12];

      rHip = [cx + 30, hipY - 8];
      rKnee = [groundX + 38, hipY + 155];
      rFoot = [groundX + 82, FEET_Y - 12];
    } else if (pose === 'worried_step') {
      // Um passo nervoso a frente
      lHip = [cx - 30, hipY - 8];
      lKnee = [groundX - 58, hipY + 170];
      lFoot = [groundX - 72, FEET_Y - 12];

      rHip = [cx + 30, hipY - 8];
      rKnee = [groundX + 64, hipY + 164];
      rFoot = [groundX + 78, FEET_Y - 12];
    } else if (pose === 'skeptic_chin') {
      // Peso apoiado na perna traseira, perna da frente relaxada
      lHip = [cx - 28, hipY - 8];
      lKnee = [groundX - 46, hipY + 178];
      lFoot = [groundX - 48, FEET_Y - 12];

      rHip = [cx + 28, hipY - 8];
      rKnee = [groundX + 56, hipY + 172];
      rFoot = [groundX + 74, FEET_Y - 12];
    } else if (pose === 'cheer') {
      const hop = Math.abs(Math.sin(t * 10.0)) * 22;
      lHip = [cx - 30, hipY - 8];
      lKnee = [groundX - 68, hipY + 165];
      lFoot = [groundX - 62, FEET_Y - 12 - hop * 0.6];

      rHip = [cx + 30, hipY - 8];
      rKnee = [groundX + 74, hipY + 155];
      rFoot = [groundX + 68, FEET_Y - 12 - hop];
    } else {
      // Postura conversacional natural (uma perna firme, outra levemente adiantada)
      lHip = [cx - 30, hipY - 8];
      lKnee = [groundX - 44, hipY + 176];
      lFoot = [groundX - 52, FEET_Y - 12];

      rHip = [cx + 28, hipY - 8];
      rKnee = [groundX + 52, hipY + 170];
      rFoot = [groundX + 64, FEET_Y - 12];
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.18;
    ctx.beginPath();
    ctx.moveTo(lHip[0], lHip[1]);
    ctx.quadraticCurveTo(lKnee[0], lKnee[1], lFoot[0], lFoot[1]);
    ctx.moveTo(rHip[0], rHip[1]);
    ctx.quadraticCurveTo(rKnee[0], rKnee[1], rFoot[0], rFoot[1]);
    ctx.stroke();

    // Pes ovais orientados na direcao do passo
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(lFoot[0] + 10 * faceDir, lFoot[1] + 2, 26, 12, -0.05 * faceDir, 0, Math.PI * 2);
    ctx.ellipse(rFoot[0] + 14 * faceDir, rFoot[1] + 2, 26, 12, 0.04 * faceDir, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawTorso(ctx, cx, cy, w, h, faceDir) {
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;
    ctx.save();
    rr(ctx, x, y, w, h, w * 0.46);

    if (this.role === 'builder') {
      // Camisa de trabalho creme-azulada clara + macacao azul jeans (com sombreamento sutil!)
      ctx.fillStyle = '#ece6db';
      ctx.fill();
      ctx.save();
      ctx.clip();

      // Base do macacao
      ctx.fillStyle = '#4e7eb5';
      ctx.fillRect(x, y + h * 0.30, w, h * 0.74);

      // Alcas deslocadas levemente para dar leve rotacao 3/4 (ref_01!)
      const shift = 10 * faceDir;
      ctx.fillRect(x + w * 0.18 + shift, y, w * 0.16, h * 0.35);
      ctx.fillRect(x + w * 0.62 + shift, y, w * 0.16, h * 0.35);

      // Contornos internos do macacao
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.82;
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.32);
      ctx.lineTo(x + w, y + h * 0.32);
      ctx.stroke();
      ctx.strokeRect(x + w * 0.18 + shift, y - 6, w * 0.16, h * 0.38);
      ctx.strokeRect(x + w * 0.62 + shift, y - 6, w * 0.16, h * 0.38);

      // Botoes de latao + bolso frontal deslocado no 3/4
      ctx.fillStyle = '#f2c352';
      for (const bx of [x + w * 0.26 + shift, x + w * 0.70 + shift]) {
        ctx.beginPath(); ctx.arc(bx, y + h * 0.34, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      rr(ctx, cx - 32 + shift, y + h * 0.47, 68, 52, 10);
      ctx.fillStyle = '#3f6c9f';
      ctx.fill();
      ctx.stroke();

      // Sombreamento 2D de volume no lado sombreado (como o colete de ref_01 e ref_07!)
      const shade = ctx.createLinearGradient(x, y, x + w, y);
      shade.addColorStop(0.0, 'rgba(18, 28, 44, 0.28)');
      shade.addColorStop(0.35, 'rgba(18, 28, 44, 0.04)');
      shade.addColorStop(0.80, 'rgba(255, 250, 236, 0.12)');
      shade.addColorStop(1.0, 'rgba(255, 250, 236, 0.18)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    } else {
      // Cidadao de Longview 1963: paleto verde-petroleo/mostarda escuro inspirado em ref_01 e ref_06!
      ctx.fillStyle = '#2c3d52';
      ctx.fill();
      ctx.save();
      ctx.clip();

      const shift = 10 * faceDir;
      // Camisa clara + gravata vinho em V no topo
      ctx.fillStyle = '#f8f4ec';
      ctx.beginPath();
      ctx.moveTo(cx - 38 + shift, y);
      ctx.lineTo(cx + shift, y + 74);
      ctx.lineTo(cx + 38 + shift, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.80;
      ctx.stroke();

      // Gravata vermelha-vinho
      ctx.fillStyle = '#b93f44';
      ctx.beginPath();
      ctx.moveTo(cx - 10 + shift, y + 6);
      ctx.lineTo(cx + 10 + shift, y + 6);
      ctx.lineTo(cx + 13 + shift, y + 62);
      ctx.lineTo(cx + shift, y + 76);
      ctx.lineTo(cx - 13 + shift, y + 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cinto/faixa quente na cintura + botoes dourados
      ctx.fillStyle = '#c98e32';
      ctx.fillRect(x, y + h * 0.66, w, 24);
      ctx.strokeRect(x - 4, y + h * 0.66, w + 8, 24);

      ctx.fillStyle = '#e7cf96';
      for (const by of [y + h * 0.40, y + h * 0.54]) {
        ctx.beginPath(); ctx.arc(cx + shift, by, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Sombreamento 2D de volume no lado sombreado
      const shade = ctx.createLinearGradient(x, y, x + w, y);
      shade.addColorStop(0.0, 'rgba(10, 14, 24, 0.34)');
      shade.addColorStop(0.38, 'rgba(10, 14, 24, 0.05)');
      shade.addColorStop(1.0, 'rgba(255, 248, 232, 0.14)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    // Contorno externo grosso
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
      ctx.save();
      ctx.scale(faceDir, 1);

      // Mecha de cabelo castanho aparecendo atras sob o bone (como em ref_01 e ref_07!)
      ctx.beginPath();
      ctx.moveTo(-HEAD_RX * 0.96, -26);
      ctx.quadraticCurveTo(-HEAD_RX * 1.08, -4, -HEAD_RX * 0.88, 22);
      ctx.quadraticCurveTo(-HEAD_RX * 0.64, 4, -HEAD_RX * 0.62, -38);
      ctx.closePath();
      ctx.fillStyle = '#6c4930';
      ctx.fill();
      ctx.stroke();

      // Bone estilo trucker 2 tons (vermelho + painel frontal branco, direto de ref_07!)
      ctx.beginPath();
      ctx.arc(0, -24, HEAD_RX * 0.96, Math.PI * 1.06, Math.PI * 1.98);
      ctx.quadraticCurveTo(HEAD_RX * 0.45, -56, -HEAD_RX * 0.94, -44);
      ctx.closePath();
      ctx.fillStyle = '#cf3544';
      ctx.fill();

      // Painel frontal branco dentro da calota do bone
      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(HEAD_RX * 0.24, -84, HEAD_RX * 0.56, 56, 0.08, 0, Math.PI * 2);
      ctx.fillStyle = '#f8f5ef';
      ctx.fill();
      ctx.lineWidth = STROKE_W * 0.72;
      ctx.stroke();
      ctx.restore();

      // Contorno externo da calota
      ctx.beginPath();
      ctx.arc(0, -24, HEAD_RX * 0.96, Math.PI * 1.06, Math.PI * 1.98);
      ctx.quadraticCurveTo(HEAD_RX * 0.45, -56, -HEAD_RX * 0.94, -44);
      ctx.closePath();
      ctx.lineWidth = STROKE_W;
      ctx.stroke();

      // Aba curva projetada para a frente
      ctx.beginPath();
      ctx.moveTo(HEAD_RX * 0.48, -54);
      ctx.quadraticCurveTo(HEAD_RX * 1.40, -56, HEAD_RX * 1.32, -32);
      ctx.quadraticCurveTo(HEAD_RX * 0.78, -24, HEAD_RX * 0.28, -42);
      ctx.closePath();
      ctx.fillStyle = '#a82635';
      ctx.fill();
      ctx.stroke();

      // Botaozinho no topo
      ctx.beginPath();
      ctx.arc(-4, -HEAD_RY - 20, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = '#cf3544';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Chapeu-coco / fedora vintage anos 60 com cabelo lateral (calibrado em ref_06!)
      ctx.save();
      ctx.scale(faceDir, 1);

      // Cabelo lateral escuro aparecendo sob a aba
      ctx.beginPath();
      ctx.moveTo(-HEAD_RX * 0.95, -24);
      ctx.quadraticCurveTo(-HEAD_RX * 1.04, 2, -HEAD_RX * 0.82, 20);
      ctx.quadraticCurveTo(-HEAD_RX * 0.58, 0, -HEAD_RX * 0.58, -36);
      ctx.closePath();
      ctx.fillStyle = '#473c38';
      ctx.fill();
      ctx.stroke();

      // Copa arredondada do chapeu escuro com brilho suave no topo
      ctx.beginPath();
      ctx.moveTo(-HEAD_RX * 0.86, -54);
      ctx.bezierCurveTo(-HEAD_RX * 0.92, -168, HEAD_RX * 0.78, -172, HEAD_RX * 0.82, -54);
      ctx.closePath();
      const hatGrad = ctx.createLinearGradient(-HEAD_RX * 0.6, -160, HEAD_RX * 0.7, -50);
      hatGrad.addColorStop(0.0, '#4f4e56');
      hatGrad.addColorStop(0.45, '#302f36');
      hatGrad.addColorStop(1.0, '#1e1d22');
      ctx.fillStyle = hatGrad;
      ctx.fill();
      ctx.stroke();

      // Fita quente na base do chapeu
      ctx.fillStyle = '#b93f44';
      ctx.fillRect(-HEAD_RX * 0.84, -76, HEAD_RX * 1.66, 20);
      ctx.strokeRect(-HEAD_RX * 0.84, -76, HEAD_RX * 1.66, 20);

      // Aba curva envolvente (como ref_06!)
      ctx.beginPath();
      ctx.moveTo(-HEAD_RX * 1.18, -48);
      ctx.quadraticCurveTo(0, -68, HEAD_RX * 1.22, -48);
      ctx.quadraticCurveTo(0, -28, -HEAD_RX * 1.18, -48);
      ctx.closePath();
      ctx.fillStyle = '#2b2a31';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawFace(ctx, ox, oy, expr, talk, blink, sweat, faceDir, t) {
    const lx = ox - EYE_GAP * 0.5;
    const rx = ox + EYE_GAP * 0.5;
    const ey = oy - 12;

    // Sobrancelhas grossas e ASSIMETRICAS (como ref_01 e ref_06!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.05;
    ctx.beginPath();
    if (expr === 'shock' || expr === 'worried') {
      ctx.moveTo(lx - 20, ey - 32); ctx.lineTo(lx + 14, ey - 45);
      ctx.moveTo(rx - 14, ey - 42); ctx.lineTo(rx + 22, ey - 30);
    } else if (expr === 'doubt') {
      // Uma sobrancelha reta/baixa, outra arqueada curiosa (super expressivo!)
      ctx.moveTo(lx - 18, ey - 30); ctx.lineTo(lx + 16, ey - 26);
      ctx.moveTo(rx - 14, ey - 42); ctx.quadraticCurveTo(rx + 2, ey - 48, rx + 18, ey - 34);
    } else if (expr === 'focused') {
      ctx.moveTo(lx - 18, ey - 36); ctx.lineTo(lx + 16, ey - 28);
      ctx.moveTo(rx - 16, ey - 28); ctx.lineTo(rx + 18, ey - 34);
    } else if (expr === 'happy') {
      ctx.moveTo(lx - 16, ey - 34); ctx.quadraticCurveTo(lx, ey - 44, lx + 16, ey - 34);
      ctx.moveTo(rx - 16, ey - 36); ctx.quadraticCurveTo(rx, ey - 46, rx + 16, ey - 34);
    } else {
      ctx.moveTo(lx - 16, ey - 32); ctx.lineTo(lx + 14, ey - 34);
      ctx.moveTo(rx - 14, ey - 36); ctx.lineTo(rx + 16, ey - 31);
    }
    ctx.stroke();

    // Olhos
    for (let i = 0; i < 2; i++) {
      const ex = i === 0 ? lx : rx;
      if (blink) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.95;
        ctx.beginPath();
        ctx.moveTo(ex - 14, ey);
        ctx.lineTo(ex + 14, ey);
        ctx.stroke();
      } else if (expr === 'happy') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.98;
        ctx.beginPath();
        ctx.arc(ex, ey + 6, 15, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (expr === 'shock') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.88;
        ctx.beginPath();
        ctx.ellipse(ex, ey, EYE_W * 0.96, EYE_H * 0.96, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + (i === 0 ? 2 : -2), ey + 1, 6.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (expr === 'doubt' || expr === 'focused') {
        // Olho semi-cerrado estilo Ricks Clips (ref_01 e ref_06!)
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey + 4, EYE_W * 0.52, EYE_H * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = HEAD_WHITE;
        ctx.fillRect(ex - 20, ey - 18, 40, 15);
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.88;
        ctx.beginPath();
        ctx.moveTo(ex - 17, ey - 3);
        ctx.lineTo(ex + 17, ey - 1);
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey, EYE_W * 0.50, EYE_H * 0.50, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Boca expressiva
    const my = oy + 46;
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 0.92;
    if (expr === 'shock') {
      ctx.fillStyle = '#261216';
      ctx.beginPath();
      ctx.ellipse(ox, my + 5, 22, 28 + talk * 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'happy') {
      ctx.beginPath();
      ctx.moveTo(ox - 32, my - 5);
      ctx.quadraticCurveTo(ox + 2, my + 34, ox + 34, my - 7);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    } else if (talk > 0.25) {
      ctx.fillStyle = '#261216';
      ctx.beginPath();
      ctx.ellipse(ox + 2 * faceDir, my + 3, 17 + talk * 8, 11 + talk * 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'worried') {
      ctx.beginPath();
      ctx.arc(ox, my + 20, 22, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    } else if (expr === 'doubt') {
      // Boca torta cetica (ref_06!)
      ctx.beginPath();
      ctx.moveTo(ox - 18, my + 7);
      ctx.quadraticCurveTo(ox + 2, my - 4, ox + 20, my + 1);
      ctx.stroke();
    } else {
      // Sorriso discreto assimetrico (ref_01 e ref_07!)
      ctx.beginPath();
      ctx.moveTo(ox - 14, my + 2);
      ctx.quadraticCurveTo(ox + 4, my + 14, ox + 22, my - 3);
      ctx.stroke();
    }

    // Gota de suor azul quando preocupado/em choque
    if (sweat) {
      const sy = -38 + Math.sin(t * 10) * 4;
      const sx = ox + (ox >= 0 ? -78 : 78);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 22);
      ctx.bezierCurveTo(sx + 15, sy - 2, sx + 14, sy + 18, sx, sy + 18);
      ctx.bezierCurveTo(sx - 14, sy + 18, sx - 15, sy - 2, sx, sy - 22);
      ctx.closePath();
      ctx.fillStyle = '#4cc3f7';
      ctx.fill();
      ctx.lineWidth = STROKE_W * 0.72;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }

  _drawArms(ctx, cx, shoulderY, pose, faceDir, prop, t, wave, layer) {
    const lShoX = cx - TORSO_W * 0.43;
    const rShoX = cx + TORSO_W * 0.43;

    // Cada pose define pontos de controle ASSIMETRICOS:
    // left = braco esquerdo, right = braco direito, backSide = qual passa atras se houver
    let lMid, lEnd, rMid, rEnd;
    let pointRight = false;
    let lLayer = 'front';
    let rLayer = 'front';

    if (pose === 'action_hang') {
      // Atuacao dinamica trabalhando/martelando (ZERO simetria!)
      // Braco esquerdo apoiado atras para equilibrio; braco direito estendido para fora erguendo a marreta!
      lLayer = 'back';
      lMid = [lShoX - 82, shoulderY + 54];
      lEnd = [lShoX - 122, shoulderY + 10 + wave * 8];
      rMid = [rShoX + 92, shoulderY - 12];
      rEnd = [rShoX + 158, shoulderY - 76 + Math.sin(t * 13.0) * 24];
    } else if (pose === 'point_up') {
      // Mao esquerda apoiada na cintura; mao direita aponta para cima/diagonal!
      lMid = [lShoX - 78, shoulderY + 66];
      lEnd = [lShoX - 14, shoulderY + 128];
      rMid = [rShoX + 74, shoulderY - 30];
      rEnd = [rShoX + 150, shoulderY - 118 + wave * 6];
      pointRight = true;
    } else if (pose === 'explain') {
      // Mao esquerda na cintura/relaxada, mao direita gesticulando abertamente
      lMid = [lShoX - 72, shoulderY + 72];
      lEnd = [lShoX - 16, shoulderY + 132];
      rMid = [rShoX + 86, shoulderY + 22];
      rEnd = [rShoX + 148, shoulderY - 34 - wave * 14];
    } else if (pose === 'skeptic_chin') {
      // Cidadao cetico: braco esquerdo cruzado no quadril, mao direita erguida perto do queixo pensando!
      lMid = [lShoX - 76, shoulderY + 64];
      lEnd = [cx - 8, shoulderY + 114];
      rMid = [rShoX + 78, shoulderY + 46];
      rEnd = [rShoX + 26, shoulderY - 58 + wave * 4];
    } else if (pose === 'worried_step') {
      // Assimetria nervosa: mao esquerda perto do peito, mao direita estendida alertando para a rua
      lMid = [lShoX - 66, shoulderY + 42];
      lEnd = [lShoX - 24, shoulderY - 22 + wave * 6];
      rMid = [rShoX + 90, shoulderY + 16];
      rEnd = [rShoX + 152, shoulderY + 48 - wave * 10];
    } else if (pose === 'shock') {
      // Susto assimetrico: esquerdo jogado alto para fora, direito recolhido mais baixo perto da bochecha
      lMid = [lShoX - 96, shoulderY - 14];
      lEnd = [lShoX - 128, shoulderY - 108 + wave * 8];
      rMid = [rShoX + 92, shoulderY + 32];
      rEnd = [rShoX + 98, shoulderY - 52 - wave * 6];
    } else if (pose === 'cheer') {
      // Comemoracao assimetrica: mao esquerda na cintura, direita erguida celebrando com marreta
      lMid = [lShoX - 80, shoulderY + 62];
      lEnd = [lShoX - 18, shoulderY + 124];
      rMid = [rShoX + 78, shoulderY - 44];
      rEnd = [rShoX + 128, shoulderY - 134 + Math.sin(t * 12) * 18];
    } else {
      // Idle natural assimetrico (nunca espelhado!)
      lMid = [lShoX - 68, shoulderY + 68];
      lEnd = [lShoX - 20, shoulderY + 132];
      rMid = [rShoX + 54, shoulderY + 76];
      rEnd = [rShoX + 46, shoulderY + 150 + wave * 6];
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.12;

    if (lLayer === layer) {
      ctx.beginPath();
      ctx.moveTo(lShoX, shoulderY);
      ctx.quadraticCurveTo(lMid[0], lMid[1], lEnd[0], lEnd[1]);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(lEnd[0], lEnd[1], 16.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (rLayer === layer) {
      ctx.beginPath();
      ctx.moveTo(rShoX, shoulderY);
      ctx.quadraticCurveTo(rMid[0], rMid[1], rEnd[0], rEnd[1]);
      ctx.stroke();

      // Marreta 2D na mao direita (inclinada para fora, silhueta limpa sem cruzar o rosto!)
      if (prop === 'hammer') {
        ctx.save();
        ctx.translate(rEnd[0], rEnd[1]);
        ctx.rotate(0.34 + Math.sin(t * 13.0) * 0.22);
        rr(ctx, -10, -124, 20, 152, 8);
        ctx.fillStyle = '#d8c29d';
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.82;
        ctx.strokeStyle = INK;
        ctx.stroke();
        rr(ctx, -46, -148, 92, 44, 10);
        ctx.fillStyle = '#6c7280';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(rEnd[0], rEnd[1], 16.5, 0, Math.PI * 2);
      ctx.fill();

      if (pointRight) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 1.05;
        ctx.beginPath();
        ctx.moveTo(rEnd[0], rEnd[1]);
        ctx.lineTo(rEnd[0] + 34, rEnd[1] - 24);
        ctx.stroke();
      }
    }
  }
}

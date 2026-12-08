// characters.js - Identidade oficial do Zeca (importada de piloto_zeca_3d/characters.js:
// moletom vermelho #E8322A com capuz e cordoes brancos, cabelo castanho espetado #3A2416,
// tenis branco com faixa vermelha) + Turista no topo do arranha-ceu, em PlaneGeometry 2D
// com contorno preto grosso (#060501), poses assimetricas com bodyLean e sombra real no chao 3D.
import * as THREE from './vendor/three.module.min.js';

const CW = 1024;
const CH = 1280;
const INK = '#060501';
const HEAD_WHITE = '#fcf9f5';

// Paleta oficial do Zeca (identidade validada no piloto!)
const ZECA_PAL = {
  hoodie: '#E8322A',
  hoodieDark: '#B01E19',
  hoodieLight: '#FF6A55',
  hair: '#3A2416',
  cord: '#F5F2EA',
  shoe: '#F5F2EA',
  shoeAccent: '#E8322A',
  mouth: '#4A0F12',
  tongue: '#E5646A',
  sweat: '#58C4F6',
};

// Proporcoes da Secao 3 de guias-estilos/01-guia-palito-3d.md
const FEET_Y = 1226;
const H_CHAR = 900;
const HEAD_H = H_CHAR * 0.27;       // 243px (27%)
const HEAD_W = HEAD_H * 1.11;       // 270px
const HEAD_RX = HEAD_W * 0.5;       // 135px
const HEAD_RY = HEAD_H * 0.5;       // 121.5px
const TORSO_H = H_CHAR * 0.32;      // 288px (32%)
const TORSO_W = HEAD_W * 0.80;      // 216px (80% da cabeca)
const LEG_H = H_CHAR * 0.40;        // 360px (40%)
const STROKE_W = HEAD_W * 0.025;    // 6.75px (2.5% da largura da cabeca)
const EYE_W = HEAD_W * 0.084;
const EYE_H = EYE_W * 1.24;
const EYE_GAP = HEAD_W * 0.27;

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

function hashDet(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export class StickCharacter {
  constructor(role = 'zeca') {
    this.role = role; // 'zeca' | 'tourist'
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW / 2;   // 512x640 com transform 0.5
    this.canvas.height = CH / 2;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    this.planeH = 2.58;
    this.planeW = this.planeH * (CW / CH);
    this.footOffsetY = ((CH - FEET_Y) / CH) * this.planeH;

    const geo = new THREE.PlaneGeometry(this.planeW, this.planeH);
    geo.translate(0, this.planeH * 0.5 - this.footOffsetY, 0);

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

    // Sombra de contato suave no chao 3D (cola o 2D no chao 3D junto com customDepthMaterial)
    const sc = document.createElement('canvas');
    sc.width = sc.height = 128;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 10, 64, 64, 58);
    sg.addColorStop(0.0, 'rgba(18, 22, 32, 0.40)');
    sg.addColorStop(0.6, 'rgba(18, 22, 32, 0.14)');
    sg.addColorStop(1.0, 'rgba(18, 22, 32, 0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const sTex = new THREE.CanvasTexture(sc);
    sTex.colorSpace = THREE.SRGBColorSpace;
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.58),
      new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI * 0.5;
    shadowDisc.position.set(-0.14, 0.015, -0.06);
    this.mesh.add(shadowDisc);

    this.draw({ t: 0, pose: 'look_up_panic', expr: 'bug_eyes', talk: 0, blink: false, sweat: true, prop: null, faceDir: 1 });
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
    const windX = state.windX || 0;
    const lookUp = state.lookUp || 0; // 0..1 desloca pupilas/rosto pra cima
    const capLift = state.capLift !== undefined ? state.capLift : -1; // >= 0 desenha bone na cabeca/voando (S11!)

    const phase = this.role === 'zeca' ? 0.0 : 2.3;
    const breath = Math.sin(t * 5.2 + phase);
    const wave = Math.sin(t * 8.6 + phase);

    // Dinamica de inclinacao assimetrica (bodyLean), quadril e cabeca por pose
    let baseLean = 0.0;
    let hipDrop = 0;
    let hipShift = 0;
    let baseHeadTilt = 0.0;

    if (pose === 'look_up_panic') {
      baseLean = -0.15 * faceDir + Math.sin(t * 14.0) * 0.025;
      hipDrop = 28;
      hipShift = -16 * faceDir;
      baseHeadTilt = -0.18 * faceDir;
    } else if (pose === 'freeze_shock') {
      baseLean = -0.12 * faceDir + Math.sin(t * 20.0) * 0.015;
      hipDrop = 16;
      hipShift = -14 * faceDir;
      baseHeadTilt = -0.10 * faceDir;
    } else if (pose === 'knees_shake') {
      baseLean = 0.14 * faceDir + Math.sin(t * 28.0) * 0.04;
      hipDrop = 54 + Math.sin(t * 32.0) * 8;
      hipShift = Math.sin(t * 36.0) * 14;
      baseHeadTilt = -0.14 * faceDir;
    } else if (pose === 'brace_close') {
      baseLean = -0.10 * faceDir + Math.sin(t * 34.0) * 0.03;
      hipDrop = 46;
      hipShift = Math.sin(t * 42.0) * 8;
      baseHeadTilt = 0.06 * faceDir;
    } else if (pose === 'cap_blow') {
      baseLean = -0.16 * faceDir;
      hipDrop = 24;
      hipShift = -12 * faceDir;
      baseHeadTilt = -0.12 * faceDir;
    } else if (pose === 'peteleco_blink') {
      baseLean = 0.08 * faceDir + Math.sin(t * 8.0) * 0.02;
      hipDrop = 14;
      hipShift = 8 * faceDir;
      baseHeadTilt = 0.10 * faceDir;
    } else if (pose === 'laugh_relief') {
      baseLean = -0.10 * faceDir + Math.sin(t * 12.0) * 0.04;
      hipDrop = 10 + Math.abs(Math.sin(t * 12.0)) * 10;
      hipShift = 10 * faceDir;
      baseHeadTilt = -0.10 * faceDir;
    } else if (pose === 'tourist_drop') {
      baseLean = 0.22 * faceDir + Math.sin(t * 6.0) * 0.02;
      hipDrop = 18;
      hipShift = 20 * faceDir;
      baseHeadTilt = 0.12 * faceDir;
    } else {
      baseLean = 0.05 * faceDir + breath * 0.02;
      hipDrop = 8;
      hipShift = 4 * faceDir;
    }

    const bodyLean = (state.bodyLean || 0) + baseLean;
    const headRoll = (state.headTilt || 0) + baseHeadTilt + Math.sin(t * 5.0 + phase) * 0.035;
    const bobY = breath * 5.0;

    const cx = CW * 0.5 + hipShift;
    const hipY = FEET_Y - LEG_H + hipDrop;
    const torsoTopY = hipY - TORSO_H + 14;
    const torsoCenterY = (hipY + torsoTopY) * 0.5;
    const headCY = torsoTopY - HEAD_RY + 22 + bobY * 0.65;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. PERNAS ASSIMETRICAS + TENIS OFICIAL DO ZECA
    this._drawLegs(ctx, cx, hipY, pose, faceDir, t);

    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(bodyLean);
    ctx.translate(-cx, -hipY);

    // 2. BRACO DE TRAS
    this._drawArms(ctx, cx, torsoTopY + 56 + bobY * 0.35, pose, faceDir, prop, t, wave, 'back');

    // 3. CAPUZ ATRAS DO PESCOCO (marca oficial do Zeca!) + TRONCO
    if (this.role === 'zeca') {
      ctx.beginPath();
      ctx.ellipse(cx - 4 * faceDir, torsoTopY + 12, TORSO_W * 0.54, 46, 0, 0, Math.PI * 2);
      ctx.fillStyle = ZECA_PAL.hoodieDark;
      ctx.fill();
      ctx.lineWidth = STROKE_W;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    this._drawTorso(ctx, cx, torsoCenterY + bobY * 0.45, TORSO_W, TORSO_H, faceDir, windX, t);

    // 4. BRACO DA FRENTE
    this._drawArms(ctx, cx, torsoTopY + 56 + bobY * 0.35, pose, faceDir, prop, t, wave, 'front');

    // 5. CABECA BRANCA (#fcf9f5) COM SOMBREAMENTO 2D SUTIL + CABELO ESPETADO
    ctx.save();
    ctx.translate(cx, headCY);
    ctx.rotate(headRoll);

    ctx.beginPath();
    ctx.ellipse(0, 0, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
    ctx.fillStyle = HEAD_WHITE;
    ctx.fill();

    // Crescente suave de volume no lado sombreado (integra 2D no cenario 3D diurno como ref_01/06/07!)
    ctx.save();
    ctx.clip();
    const hGrad = ctx.createRadialGradient(
      HEAD_RX * 0.36, -HEAD_RY * 0.30, HEAD_RX * 0.16,
      -HEAD_RX * 0.14, HEAD_RY * 0.18, HEAD_RX * 1.24
    );
    hGrad.addColorStop(0.0, 'rgba(255, 254, 250, 0.0)');
    hGrad.addColorStop(0.66, 'rgba(218, 224, 234, 0.10)');
    hGrad.addColorStop(1.0, 'rgba(166, 178, 198, 0.34)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(-HEAD_RX - 6, -HEAD_RY - 6, HEAD_W + 12, HEAD_H + 12);
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(0, 0, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
    ctx.lineWidth = STROKE_W;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Cabelo oficial do Zeca (#3A2416) ou chapeu do turista
    this._drawHair(ctx, faceDir, windX, t);

    // Bone trucker voando na imaginacao do Zeca (S11!)
    if (this.role === 'zeca' && capLift >= 0) {
      this._drawFlyingCap(ctx, capLift, faceDir);
    }

    // Rosto expressivo (troca a cada 0.3s-0.6s)
    const lookX = faceDir * 16;
    const lookY = 10 - lookUp * 26;
    this._drawFace(ctx, lookX, lookY, expr, talk, blink, sweat, faceDir, t, lookUp);

    ctx.restore();
    ctx.restore();
    ctx.restore();

    this.texture.needsUpdate = true;
  }

  _drawFlyingCap(ctx, lift, faceDir) {
    // lift: 0 = na cabeca, 1 = voando longe pra cima e girando!
    // Linhas comicas de vento embaixo do bone voando
    if (lift > 0.12) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      for (const ox of [-58, 0, 56]) {
        ctx.beginPath();
        ctx.moveTo(ox, -HEAD_RY * 0.85 - lift * 60);
        ctx.quadraticCurveTo(ox + 26 * faceDir, -HEAD_RY * 0.85 - lift * 130, ox + lift * 62 * faceDir, -HEAD_RY * 0.85 - lift * 185);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(lift * 95 * faceDir, -HEAD_RY * 0.85 - lift * 215);
    ctx.rotate(-0.12 + lift * 1.15 * faceDir);
    ctx.lineWidth = STROKE_W * 0.92;
    ctx.strokeStyle = INK;
    // Copa do bone (vermelho + frente branca estilo ref_07!)
    ctx.beginPath();
    ctx.arc(0, 0, HEAD_RX * 0.88, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fillStyle = '#d8364b';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(10 * faceDir, -34, HEAD_RX * 0.44, 44, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = '#f8f6f0';
    ctx.fill();
    ctx.stroke();

    // Aba do bone
    ctx.beginPath();
    ctx.ellipse(46 * faceDir, 4, 88, 18, 0.08 * faceDir, 0, Math.PI * 2);
    ctx.fillStyle = '#b42336';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawLegs(ctx, cx, hipY, pose, faceDir, t) {
    const gx = CW * 0.5;
    let lHip, lKnee, lFoot, rHip, rKnee, rFoot;

    if (pose === 'knees_shake') {
      const sh = Math.sin(t * 44.0) * 34;
      lHip = [cx - 32, hipY - 8];
      lKnee = [gx - 12 + sh, hipY + 150];
      lFoot = [gx - 104, FEET_Y - 14];
      rHip = [cx + 30, hipY - 8];
      rKnee = [gx + 12 - sh, hipY + 150];
      rFoot = [gx + 104, FEET_Y - 14];
    } else if (pose === 'look_up_panic' || pose === 'freeze_shock' || pose === 'cap_blow') {
      lHip = [cx - 34, hipY - 8];
      lKnee = [gx - 84, hipY + 162];
      lFoot = [gx - 78, FEET_Y - 14];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 54, hipY + 150];
      rFoot = [gx + 92, FEET_Y - 14];
    } else if (pose === 'brace_close') {
      lHip = [cx - 34, hipY - 8];
      lKnee = [gx - 96, hipY + 146];
      lFoot = [gx - 82, FEET_Y - 14];
      rHip = [cx + 32, hipY - 8];
      rKnee = [gx + 92, hipY + 146];
      rFoot = [gx + 84, FEET_Y - 14];
    } else if (pose === 'laugh_relief') {
      const step = Math.sin(t * 7.0) * 16;
      lHip = [cx - 30, hipY - 8];
      lKnee = [gx - 56 + step, hipY + 170];
      lFoot = [gx - 68 + step, FEET_Y - 14];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 62 - step * 0.5, hipY + 162];
      rFoot = [gx + 76, FEET_Y - 14];
    } else {
      lHip = [cx - 30, hipY - 8];
      lKnee = [gx - 48, hipY + 174];
      lFoot = [gx - 58, FEET_Y - 14];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 56, hipY + 168];
      rFoot = [gx + 70, FEET_Y - 14];
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.18;
    ctx.beginPath();
    ctx.moveTo(lHip[0], lHip[1]);
    ctx.quadraticCurveTo(lKnee[0], lKnee[1], lFoot[0], lFoot[1]);
    ctx.moveTo(rHip[0], rHip[1]);
    ctx.quadraticCurveTo(rKnee[0], rKnee[1], rFoot[0], rFoot[1]);
    ctx.stroke();

    // Linhas comicas de tremor ao lado dos joelhos quando pose === 'knees_shake'!
    if (pose === 'knees_shake') {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.8;
      for (const [kx, side] of [[lKnee[0] - 42, -1], [rKnee[0] + 42, 1]]) {
        for (const dr of [0, 18]) {
          ctx.beginPath();
          ctx.arc(kx + side * dr, hipY + 150, 26, side < 0 ? Math.PI * 0.72 : -Math.PI * 0.28, side < 0 ? Math.PI * 1.28 : Math.PI * 0.28);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    for (const [fx, fy, tilt] of [[lFoot[0], lFoot[1], -0.06 * faceDir], [rFoot[0], rFoot[1], 0.05 * faceDir]]) {
      ctx.save();
      ctx.translate(fx + 10 * faceDir, fy);
      ctx.rotate(tilt);
      if (this.role === 'zeca') {
        ctx.beginPath();
        ctx.ellipse(0, 0, 30, 15, 0, 0, Math.PI * 2);
        ctx.fillStyle = ZECA_PAL.shoe;
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.85;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-22, 6);
        ctx.lineTo(22, 6);
        ctx.strokeStyle = ZECA_PAL.shoeAccent;
        ctx.lineWidth = 5.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#3c4858';
        ctx.beginPath();
        ctx.ellipse(0, 2, 28, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.78;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawTorso(ctx, cx, cy, w, h, faceDir, windX, t) {
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;
    const shift = 10 * faceDir;
    ctx.save();
    rr(ctx, x, y, w, h, w * 0.46);

    if (this.role === 'zeca') {
      // MOLETOM VERMELHO OFICIAL DO ZECA (#E8322A)
      ctx.fillStyle = ZECA_PAL.hoodie;
      ctx.fill();

      ctx.save();
      ctx.clip();

      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.72;
      ctx.fillStyle = '#cf2620';
      ctx.beginPath();
      ctx.moveTo(cx - 56 + shift, y + h * 0.84);
      ctx.lineTo(cx - 42 + shift, y + h * 0.54);
      ctx.lineTo(cx + 42 + shift, y + h * 0.54);
      ctx.lineTo(cx + 56 + shift, y + h * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.88);
      ctx.quadraticCurveTo(cx, y + h * 0.94, x + w, y + h * 0.88);
      ctx.stroke();

      const shade = ctx.createLinearGradient(x, y, x + w, y);
      shade.addColorStop(0.0, 'rgba(72, 10, 10, 0.30)');
      shade.addColorStop(0.35, 'rgba(72, 10, 10, 0.04)');
      shade.addColorStop(0.80, 'rgba(255, 160, 130, 0.16)');
      shade.addColorStop(1.0, 'rgba(255, 180, 150, 0.28)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      rr(ctx, x, y, w, h, w * 0.46);
      ctx.lineWidth = STROKE_W;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // DOIS CORDOES BRANCOS DO CAPUZ COM BALANCO DETERMINISTICO
      for (const s2 of [-1, 1]) {
        const x0 = cx + s2 * 20 + shift;
        const y0 = y + 28;
        const sway = windX * 0.55 + Math.sin(t * 8.5 + s2 * 1.4) * 9;
        const x1 = x0 + sway;
        const y1 = y0 + 78;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x0 + sway * 0.45, y0 + 40, x1, y1);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 12;
        ctx.stroke();
        ctx.strokeStyle = ZECA_PAL.cord;
        ctx.lineWidth = 6.0;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x1, y1, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = ZECA_PAL.cord;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
    } else {
      // Turista no mirante: camisa azul-turquesa tropical + alca de camera fotografica!
      ctx.fillStyle = '#258ea6';
      ctx.fill();
      ctx.save();
      ctx.clip();

      // Estampa sutil de listras claras da camisa
      ctx.fillStyle = '#5bc0d4';
      for (let sy = y + 32; sy < y + h; sy += 58) {
        ctx.fillRect(x, sy, w, 16);
      }

      // Alca preta + camera pendurada no peito
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx - 46, y + 6);
      ctx.lineTo(cx + shift, y + 126);
      ctx.lineTo(cx + 46, y + 6);
      ctx.stroke();

      rr(ctx, cx - 34 + shift, y + 114, 68, 48, 10);
      ctx.fillStyle = '#2b303a';
      ctx.fill();
      ctx.lineWidth = STROKE_W * 0.72;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + shift, y + 138, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#7db7d9';
      ctx.fill();
      ctx.stroke();

      const shade = ctx.createLinearGradient(x, y, x + w, y);
      shade.addColorStop(0.0, 'rgba(12, 24, 34, 0.28)');
      shade.addColorStop(0.4, 'rgba(12, 24, 34, 0.03)');
      shade.addColorStop(1.0, 'rgba(255, 250, 236, 0.16)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      rr(ctx, x, y, w, h, w * 0.46);
      ctx.lineWidth = STROKE_W;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawHair(ctx, faceDir, windX, t) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W;
    ctx.lineJoin = 'round';

    if (this.role === 'zeca') {
      // CABELO CASTANHO ESPETADO DE 7 PONTAS OFICIAL DO ZECA (#3A2416)
      const R = HEAD_RX;
      const spikes = 7;
      ctx.beginPath();
      ctx.moveTo(-R * 0.94, -R * 0.30);
      for (let i = 0; i <= spikes; i++) {
        const k = i / spikes;
        const ang = Math.PI + k * Math.PI;
        const bx = Math.cos(ang) * R * 0.95;
        const by = Math.sin(ang) * HEAD_RY * 0.95;
        const tipLen = 38 + hashDet(i + 2) * 20;
        const flutter = Math.sin(t * 14 + i * 1.9) * (Math.abs(windX) > 4 ? 7 : 2.5);
        const tx = Math.cos(ang) * (R + tipLen) + windX * 0.45 + flutter;
        const ty = Math.sin(ang) * (HEAD_RY + tipLen) - 8;
        if (i < spikes) {
          const nx = Math.cos(ang + Math.PI / spikes) * R * 0.94;
          const ny = Math.sin(ang + Math.PI / spikes) * HEAD_RY * 0.94;
          ctx.lineTo(bx, by);
          ctx.lineTo(tx, ty);
          ctx.lineTo(nx, ny);
        }
      }
      ctx.lineTo(R * 0.94, -R * 0.30);
      ctx.quadraticCurveTo(R * 0.48, -HEAD_RY * 0.62, 0, -HEAD_RY * 0.52);
      ctx.quadraticCurveTo(-R * 0.48, -HEAD_RY * 0.62, -R * 0.94, -R * 0.30);
      ctx.closePath();
      ctx.fillStyle = ZECA_PAL.hair;
      ctx.fill();
      ctx.stroke();
    } else {
      // Turista: chapeu bucket bege claro + fita azul
      ctx.beginPath();
      ctx.ellipse(0, -HEAD_RY * 0.62, HEAD_RX * 1.18, 28, -0.05 * faceDir, 0, Math.PI * 2);
      ctx.fillStyle = '#e8d7a8';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-HEAD_RX * 0.82, -HEAD_RY * 0.68);
      ctx.lineTo(-HEAD_RX * 0.66, -HEAD_RY * 1.38);
      ctx.quadraticCurveTo(0, -HEAD_RY * 1.48, HEAD_RX * 0.66, -HEAD_RY * 1.38);
      ctx.lineTo(HEAD_RX * 0.82, -HEAD_RY * 0.68);
      ctx.closePath();
      ctx.fillStyle = '#efe0b8';
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#246c8a';
      ctx.fillRect(-HEAD_RX * 0.76, -HEAD_RY * 0.88, HEAD_RX * 1.52, 22);
      ctx.strokeRect(-HEAD_RX * 0.76, -HEAD_RY * 0.88, HEAD_RX * 1.52, 22);
    }
    ctx.restore();
  }

  _drawFace(ctx, ox, oy, expr, talk, blink, sweat, faceDir, t, lookUp) {
    const lx = ox - EYE_GAP * 0.5;
    const rx = ox + EYE_GAP * 0.5;
    const ey = oy - 12;

    // Sobrancelhas expressivas
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.1;
    ctx.beginPath();
    if (expr === 'bug_eyes' || expr === 'jaw_drop' || expr === 'panic') {
      ctx.moveTo(lx - 22, ey - 36); ctx.lineTo(lx + 16, ey - 50);
      ctx.moveTo(rx - 16, ey - 48); ctx.lineTo(rx + 22, ey - 34);
    } else if (expr === 'squint_brace') {
      ctx.moveTo(lx - 20, ey - 42); ctx.lineTo(lx + 18, ey - 26);
      ctx.moveTo(rx - 18, ey - 26); ctx.lineTo(rx + 20, ey - 42);
    } else if (expr === 'laugh') {
      ctx.moveTo(lx - 18, ey - 40); ctx.quadraticCurveTo(lx, ey - 50, lx + 18, ey - 40);
      ctx.moveTo(rx - 18, ey - 40); ctx.quadraticCurveTo(rx, ey - 50, rx + 18, ey - 40);
    } else if (expr === 'smug') {
      ctx.moveTo(lx - 18, ey - 28); ctx.lineTo(lx + 16, ey - 24);
      ctx.moveTo(rx - 14, ey - 42); ctx.quadraticCurveTo(rx + 2, ey - 48, rx + 20, ey - 34);
    } else if (expr === 'focus') {
      ctx.moveTo(lx - 18, ey - 38); ctx.lineTo(lx + 18, ey - 24);
      ctx.moveTo(rx - 18, ey - 24); ctx.lineTo(rx + 18, ey - 38);
    } else if (expr === 'amazed') {
      ctx.moveTo(lx - 18, ey - 38); ctx.quadraticCurveTo(lx, ey - 48, lx + 18, ey - 38);
      ctx.moveTo(rx - 18, ey - 40); ctx.quadraticCurveTo(rx, ey - 50, rx + 18, ey - 38);
    } else {
      ctx.moveTo(lx - 16, ey - 32); ctx.lineTo(lx + 14, ey - 34);
      ctx.moveTo(rx - 14, ey - 36); ctx.lineTo(rx + 16, ey - 31);
    }
    ctx.stroke();

    // Olhos
    for (let i = 0; i < 2; i++) {
      const ex = i === 0 ? lx : rx;
      if (expr === 'squint_brace') {
        // Olhos espremidos > < esperando o impacto!
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 1.15;
        ctx.beginPath();
        if (i === 0) {
          ctx.moveTo(ex - 16, ey - 14); ctx.lineTo(ex + 14, ey); ctx.lineTo(ex - 16, ey + 14);
        } else {
          ctx.moveTo(ex + 16, ey - 14); ctx.lineTo(ex - 14, ey); ctx.lineTo(ex + 16, ey + 14);
        }
        ctx.stroke();
      } else if (expr === 'laugh') {
        // Olhos fechados em arco feliz ^ ^
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 1.05;
        ctx.beginPath();
        ctx.arc(ex, ey + 8, 17, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (blink) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.95;
        ctx.beginPath(); ctx.moveTo(ex - 15, ey); ctx.lineTo(ex + 15, ey); ctx.stroke();
      } else if (expr === 'bug_eyes' || expr === 'jaw_drop' || expr === 'panic') {
        const sc = expr === 'bug_eyes' ? 1.18 : 1.0;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.92;
        ctx.beginPath();
        ctx.ellipse(ex, ey, EYE_W * 0.98 * sc, EYE_H * 0.98 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (expr === 'bug_eyes') {
          ctx.strokeStyle = 'rgba(232, 50, 42, 0.72)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(ex - 18, ey - 4); ctx.lineTo(ex - 10, ey); ctx.lineTo(ex - 14, ey + 6);
          ctx.stroke();
        }
        const jit = expr === 'bug_eyes' ? Math.sin(t * 48 + i) * 2.0 : 0;
        const pupilY = ey + 1 - lookUp * 11;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + jit + (i === 0 ? 2 : -2), pupilY, expr === 'bug_eyes' ? 6.0 : 7.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (expr === 'smug' || expr === 'focus') {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey + 4 - lookUp * 7, EYE_W * 0.54, EYE_H * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = HEAD_WHITE;
        ctx.fillRect(ex - 22, ey - 18, 44, 14);
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.88;
        ctx.beginPath(); ctx.moveTo(ex - 18, ey - 3); ctx.lineTo(ex + 18, ey - 1); ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey - lookUp * 6, EYE_W * 0.52, EYE_H * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        if (expr === 'amazed') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 4, ey - 5 - lookUp * 6, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Boca expressiva
    const my = oy + 46;
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 0.92;
    if (expr === 'jaw_drop' || expr === 'bug_eyes') {
      const mh = (expr === 'jaw_drop' ? 40 : 30) + talk * 8;
      ctx.fillStyle = ZECA_PAL.mouth;
      ctx.beginPath();
      ctx.ellipse(ox, my + 8, 28, mh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox - 28, my + 8 - mh, 56, 13);
      ctx.fillStyle = ZECA_PAL.tongue;
      ctx.beginPath(); ctx.ellipse(ox, my + 8 + mh * 0.72, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(ox, my + 8, 28, mh, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (expr === 'panic' || expr === 'squint_brace') {
      rr(ctx, ox - 34, my - 4, 68, 30 + talk * 6, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ox - 32, my + 11); ctx.lineTo(ox + 32, my + 11);
      ctx.moveTo(ox - 12, my - 4); ctx.lineTo(ox - 12, my + 26);
      ctx.moveTo(ox + 12, my - 4); ctx.lineTo(ox + 12, my + 26);
      ctx.stroke();
    } else if (expr === 'laugh' || expr === 'amazed') {
      ctx.beginPath();
      ctx.moveTo(ox - 36, my - 4);
      ctx.quadraticCurveTo(ox + 2, my + 42, ox + 36, my - 6);
      ctx.closePath();
      ctx.fillStyle = expr === 'laugh' ? ZECA_PAL.mouth : '#ffffff';
      ctx.fill();
      if (expr === 'laugh') {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox - 36, my - 6, 72, 14);
        ctx.fillStyle = ZECA_PAL.tongue;
        ctx.beginPath(); ctx.ellipse(ox, my + 26, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.stroke();
    } else if (talk > 0.25) {
      ctx.fillStyle = ZECA_PAL.mouth;
      ctx.beginPath();
      ctx.ellipse(ox + 2 * faceDir, my + 4, 18 + talk * 8, 12 + talk * 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'smug') {
      ctx.beginPath();
      ctx.moveTo(ox - 16, my + 6);
      ctx.quadraticCurveTo(ox + 6, my + 14, ox + 28, my - 6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(ox - 18, my + 2);
      ctx.quadraticCurveTo(ox, my + 12, ox + 20, my - 2);
      ctx.stroke();
    }

    // Gota de suor azul quando em panico / clímax!
    if (sweat) {
      const sy = -28 + Math.sin(t * 11) * 7;
      const sx = ox + (ox >= 0 ? -84 : 84);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 24);
      ctx.bezierCurveTo(sx + 17, sy - 2, sx + 16, sy + 20, sx, sy + 20);
      ctx.bezierCurveTo(sx - 16, sy + 20, sx - 17, sy - 2, sx, sy - 24);
      ctx.closePath();
      ctx.fillStyle = ZECA_PAL.sweat;
      ctx.fill();
      ctx.lineWidth = STROKE_W * 0.72;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }

  _drawArms(ctx, cx, shoulderY, pose, faceDir, prop, t, wave, layer) {
    const lShoX = cx - TORSO_W * 0.44;
    const rShoX = cx + TORSO_W * 0.44;

    let lMid, lEnd, rMid, rEnd;
    let pointRight = false;
    let lLayer = 'front', rLayer = 'front';

    if (pose === 'look_up_panic') {
      // Braco direito aponta/ergue em panico pro ceu, esquerdo aberto equilibrando atras!
      lLayer = 'back';
      lMid = [lShoX - 88, shoulderY + 32];
      lEnd = [lShoX - 132, shoulderY - 38 + wave * 10];
      rMid = [rShoX + 82, shoulderY - 46];
      rEnd = [rShoX + 122, shoulderY - 148 - wave * 8];
      pointRight = true;
    } else if (pose === 'freeze_shock') {
      lMid = [lShoX - 66, shoulderY + 66];
      lEnd = [lShoX - 8, shoulderY + 114];
      rMid = [rShoX + 92, shoulderY + 16];
      rEnd = [rShoX + 138, shoulderY - 66 + wave * 8];
    } else if (pose === 'knees_shake' || pose === 'brace_close') {
      // Bracos assimetricos ao lado da cabeca sem tampar olhos nem boca!
      const vib = Math.sin(t * 38.0) * 10;
      lMid = [lShoX - 104, shoulderY - 18];
      lEnd = [lShoX - 126 + vib, shoulderY - 114 + wave * 10];
      rMid = [rShoX + 100, shoulderY + 10];
      rEnd = [rShoX + 126 - vib, shoulderY - 82 - wave * 8];
    } else if (pose === 'cap_blow') {
      // Tenta segurar o bone voando com a direita!
      lMid = [lShoX - 78, shoulderY + 56];
      lEnd = [lShoX - 116, shoulderY + 12];
      rMid = [rShoX + 90, shoulderY - 40];
      rEnd = [rShoX + 112, shoulderY - 156];
    } else if (pose === 'peteleco_blink') {
      // Mao esquerda na cintura, direita sobe perto do topo da cabeca conferindo o "peteleco"!
      lMid = [lShoX - 72, shoulderY + 64];
      lEnd = [lShoX - 18, shoulderY + 126];
      rMid = [rShoX + 94, shoulderY - 52];
      rEnd = [rShoX + 52, shoulderY - 142 + wave * 6];
    } else if (pose === 'laugh_relief') {
      // Mao esquerda na barriga rindo, direita acena relaxada!
      lMid = [lShoX - 64, shoulderY + 72];
      lEnd = [cx - 12, shoulderY + 116];
      rMid = [rShoX + 86, shoulderY + 6];
      rEnd = [rShoX + 140, shoulderY - 72 + wave * 14];
    } else if (pose === 'tourist_drop') {
      // Turista segura celular/camera na esquerda e larga a moeda sem querer na direita!
      lMid = [lShoX - 78, shoulderY + 18];
      lEnd = [lShoX - 126, shoulderY - 46];
      rMid = [rShoX + 88, shoulderY + 14];
      rEnd = [rShoX + 158, shoulderY + 34 + wave * 8];
    } else {
      lMid = [lShoX - 68, shoulderY + 68];
      lEnd = [lShoX - 20, shoulderY + 132];
      rMid = [rShoX + 54, shoulderY + 76];
      rEnd = [rShoX + 48, shoulderY + 148 + wave * 6];
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.14;

    if (lLayer === layer) {
      ctx.beginPath();
      ctx.moveTo(lShoX, shoulderY);
      ctx.quadraticCurveTo(lMid[0], lMid[1], lEnd[0], lEnd[1]);
      ctx.stroke();

      // Celular 2D na mao esquerda do turista
      if (prop === 'phone') {
        ctx.save();
        ctx.translate(lEnd[0], lEnd[1]);
        ctx.rotate(-0.25);
        rr(ctx, -20, -48, 40, 68, 8);
        ctx.fillStyle = '#252a34';
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.72;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#7ec8f2';
        ctx.fillRect(-14, -40, 28, 50);
        ctx.restore();
      }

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

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(rEnd[0], rEnd[1], 16.5, 0, Math.PI * 2);
      ctx.fill();

      if (pointRight) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 1.05;
        ctx.beginPath();
        ctx.moveTo(rEnd[0], rEnd[1]);
        ctx.lineTo(rEnd[0] + 24, rEnd[1] - 34);
        ctx.stroke();
      }
    }
  }
}

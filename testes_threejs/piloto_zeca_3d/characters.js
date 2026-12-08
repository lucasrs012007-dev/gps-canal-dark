// characters.js - Zeca oficial (moletom vermelho #E8322A com capuz e cordoes brancos,
// cabelo castanho espetado #3A2416, tenis branco com faixa vermelha) + Vizinha (Dona Marta)
// em PlaneGeometry 2D com contorno preto grosso (#060501), poses assimetricas com bodyLean,
// expressoes fortes (troca a cada 0.3s-0.6s) e sombra real projetada no chao 3D.
import * as THREE from './vendor/three.module.min.js';

const CW = 1024;
const CH = 1280;
const INK = '#060501';
const HEAD_WHITE = '#fcf9f5';

// Paleta oficial do Zeca (importada fielmente de fabrica_v2/engine/character.js)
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
    this.role = role; // 'zeca' | 'neighbor'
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

    // Sombra de contato suave no chao 3D (soma com a sombra direcional real do customDepthMaterial)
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

    this.draw({ t: 0, pose: 'pull_lever', expr: 'smug', talk: 0, blink: false, sweat: false, prop: null, faceDir: 1 });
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

    const phase = this.role === 'zeca' ? 0.0 : 2.1;
    const breath = Math.sin(t * 5.2 + phase);
    const wave = Math.sin(t * 8.4 + phase);

    // Dinamica de inclinacao de tronco (bodyLean), quadril e cabeca por pose (100% assimetrico!)
    let baseLean = 0.0;
    let hipDrop = 0;
    let hipShift = 0;
    let baseHeadTilt = 0.0;

    if (pose === 'pull_lever') {
      baseLean = 0.21 * faceDir + Math.sin(t * 9.0) * 0.03;
      hipDrop = 32;
      hipShift = 22 * faceDir;
      baseHeadTilt = -0.11 * faceDir;
    } else if (pose === 'pocket_yank') {
      baseLean = -0.14 * faceDir + Math.sin(t * 14.0) * 0.03;
      hipDrop = 20;
      hipShift = -16 * faceDir;
      baseHeadTilt = 0.10 * faceDir;
    } else if (pose === 'point_magnet') {
      baseLean = 0.09 * faceDir;
      hipDrop = 12;
      hipShift = 10 * faceDir;
      baseHeadTilt = -0.08 * faceDir;
    } else if (pose === 'panic_brace') {
      baseLean = -0.18 * faceDir + Math.sin(t * 16.0) * 0.035;
      hipDrop = 38;
      hipShift = -20 * faceDir;
      baseHeadTilt = -0.09 * faceDir;
    } else if (pose === 'run_lever') {
      baseLean = 0.25 * faceDir + Math.sin(t * 18.0) * 0.04;
      hipDrop = 28 - Math.abs(Math.sin(t * 14.0)) * 24;
      hipShift = 26 * faceDir;
      baseHeadTilt = -0.12 * faceDir;
    } else if (pose === 'slip_dive') {
      baseLean = -0.34 * faceDir + Math.sin(t * 12.0) * 0.04;
      hipDrop = 62;
      hipShift = -24 * faceDir;
      baseHeadTilt = 0.16 * faceDir;
    } else if (pose === 'neighbor_shock') {
      baseLean = -0.12 * faceDir + Math.sin(t * 11.0) * 0.025;
      hipDrop = 22;
      hipShift = -12 * faceDir;
      baseHeadTilt = -0.07 * faceDir;
    } else {
      baseLean = 0.04 * faceDir + breath * 0.02;
      hipDrop = 8;
      hipShift = 4 * faceDir;
    }

    const bodyLean = (state.bodyLean || 0) + baseLean;
    const headRoll = (state.headTilt || 0) + baseHeadTilt + Math.sin(t * 5.0 + phase) * 0.04;
    const bobY = breath * 5.5;

    const cx = CW * 0.5 + hipShift;
    const hipY = FEET_Y - LEG_H + hipDrop;
    const torsoTopY = hipY - TORSO_H + 14;
    const torsoCenterY = (hipY + torsoTopY) * 0.5;
    const headCY = torsoTopY - HEAD_RY + 22 + bobY * 0.7;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. PERNAS CURVAS ASSIMETRICAS + TENIS OFICIAL DO ZECA (ou sapatinho da vizinha)
    this._drawLegs(ctx, cx, hipY, pose, faceDir, t);

    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(bodyLean);
    ctx.translate(-cx, -hipY);

    // 2. BRACO DE TRAS
    this._drawArms(ctx, cx, torsoTopY + 56 + bobY * 0.35, pose, faceDir, prop, t, wave, 'back');

    // 3. CAPUZ ATRAS DO PESCOCO (marca oficial do Zeca!) + TRONCO (moletom vermelho #E8322A)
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

    // 5. CABECA BRANCA (#fcf9f5) COM SOMBREAMENTO 2D SUTIL + CABELO ESPETADO DO ZECA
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

    // Cabelo espetado oficial do Zeca (#3A2416) ou coque da Vizinha
    this._drawHair(ctx, faceDir, windX, t);

    // Rosto expressivo (troca a cada 0.3s-0.6s com lip-sync real)
    const lookX = faceDir * 16;
    this._drawFace(ctx, lookX, 10, expr, talk, blink, sweat, faceDir, t);

    ctx.restore();
    ctx.restore();
    ctx.restore();

    this.texture.needsUpdate = true;
  }

  _drawLegs(ctx, cx, hipY, pose, faceDir, t) {
    const gx = CW * 0.5;
    let lHip, lKnee, lFoot, rHip, rKnee, rFoot;

    if (pose === 'pull_lever') {
      lHip = [cx - 32, hipY - 8];
      lKnee = [gx - 84, hipY + 170];
      lFoot = [gx - 102, FEET_Y - 14];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 78, hipY + 156];
      rFoot = [gx + 60, FEET_Y - 14];
    } else if (pose === 'run_lever') {
      const cyc = Math.sin(t * 16.0);
      lHip = [cx - 28, hipY - 8];
      lKnee = [gx - 60 + cyc * 45, hipY + 152];
      lFoot = [gx - 88 + cyc * 62, FEET_Y - 14 - Math.max(0, cyc) * 44];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 62 - cyc * 45, hipY + 152];
      rFoot = [gx + 86 - cyc * 62, FEET_Y - 14 - Math.max(0, -cyc) * 44];
    } else if (pose === 'slip_dive') {
      // Um pe escorregando alto no ar na moeda!
      lHip = [cx - 34, hipY - 8];
      lKnee = [gx - 78, hipY + 155];
      lFoot = [gx - 74, FEET_Y - 14];
      rHip = [cx + 26, hipY - 8];
      rKnee = [gx + 106, hipY + 92];
      rFoot = [gx + 168, hipY + 175];
    } else if (pose === 'panic_brace' || pose === 'pocket_yank') {
      lHip = [cx - 34, hipY - 8];
      lKnee = [gx - 82, hipY + 162];
      lFoot = [gx - 72, FEET_Y - 14];
      rHip = [cx + 30, hipY - 8];
      rKnee = [gx + 46, hipY + 152];
      rFoot = [gx + 92, FEET_Y - 14];
    } else {
      lHip = [cx - 30, hipY - 8];
      lKnee = [gx - 48, hipY + 176];
      lFoot = [gx - 56, FEET_Y - 14];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 54, hipY + 168];
      rFoot = [gx + 68, FEET_Y - 14];
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.18;
    ctx.beginPath();
    ctx.moveTo(lHip[0], lHip[1]);
    ctx.quadraticCurveTo(lKnee[0], lKnee[1], lFoot[0], lFoot[1]);
    ctx.moveTo(rHip[0], rHip[1]);
    ctx.quadraticCurveTo(rKnee[0], rKnee[1], rFoot[0], rFoot[1]);
    ctx.stroke();

    // Tenis branco com faixa vermelha oficial do Zeca (compacto mantendo silhueta limpa!)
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
        // Faixa vermelha da sola oficial do Zeca!
        ctx.beginPath();
        ctx.moveTo(-22, 6);
        ctx.lineTo(22, 6);
        ctx.strokeStyle = ZECA_PAL.shoeAccent;
        ctx.lineWidth = 5.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(0, 2, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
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

      // Bolso canguru frontal + barra do moletom (como fabrica_v2/engine/character.js!)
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

      // Linha elastica da barra inferior
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.88);
      ctx.quadraticCurveTo(cx, y + h * 0.94, x + w, y + h * 0.88);
      ctx.stroke();

      // Sombreamento 2D sutil de volume + luz de recorte quente no ombro (como Zeca v3!)
      const shade = ctx.createLinearGradient(x, y, x + w, y);
      shade.addColorStop(0.0, 'rgba(72, 10, 10, 0.30)');
      shade.addColorStop(0.35, 'rgba(72, 10, 10, 0.04)');
      shade.addColorStop(0.80, 'rgba(255, 160, 130, 0.16)');
      shade.addColorStop(1.0, 'rgba(255, 180, 150, 0.28)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      // Contorno externo grosso do tronco
      rr(ctx, x, y, w, h, w * 0.46);
      ctx.lineWidth = STROKE_W;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // DOIS CORDOES BRANCOS DO CAPUZ COM BALANCO DETERMINISTICO (assinatura do Zeca!)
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
      // Vizinha (Dona Marta): vestido azul-petroleo + avental creme + bolsinho (contraste frio ao Zeca!)
      ctx.fillStyle = '#2a7d8a';
      ctx.fill();
      ctx.save();
      ctx.clip();

      // Avental creme na frente
      ctx.fillStyle = '#f5eedc';
      ctx.fillRect(cx - 56 + shift, y + h * 0.28, 112, h * 0.74);
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.78;
      ctx.strokeRect(cx - 56 + shift, y + h * 0.28, 112, h * 0.74);

      // Faixa amarela na cintura do avental
      ctx.fillStyle = '#e8b638';
      ctx.fillRect(x, y + h * 0.44, w, 24);
      ctx.strokeRect(x - 4, y + h * 0.44, w + 8, 24);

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
      // CABELO CASTANHO ESPETADO DE 7 PONTAS OFICIAL DO ZECA (#3A2416, com balanco do vento!)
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
      // Dona Marta: cabelo castanho-grisalho elegante com coque alto no topo
      ctx.save();
      ctx.scale(faceDir, 1);
      // Coque no alto atras
      ctx.beginPath();
      ctx.arc(-HEAD_RX * 0.42, -HEAD_RY - 22, 46, 0, Math.PI * 2);
      ctx.fillStyle = '#6f5c52';
      ctx.fill();
      ctx.stroke();
      // Franja lateral envolvendo o topo
      ctx.beginPath();
      ctx.arc(0, -18, HEAD_RX * 0.98, Math.PI * 1.04, Math.PI * 1.96);
      ctx.quadraticCurveTo(HEAD_RX * 0.36, -64, -HEAD_RX * 0.20, -48);
      ctx.quadraticCurveTo(-HEAD_RX * 0.72, -38, -HEAD_RX * 0.97, -30);
      ctx.closePath();
      ctx.fillStyle = '#7d685d';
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

    // Sobrancelhas grossas e expressivas (troca de 0.3-0.6s!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.1;
    ctx.beginPath();
    if (expr === 'bug_eyes' || expr === 'jaw_drop' || expr === 'panic') {
      ctx.moveTo(lx - 22, ey - 36); ctx.lineTo(lx + 16, ey - 50);
      ctx.moveTo(rx - 16, ey - 48); ctx.lineTo(rx + 22, ey - 34);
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

    // Olhos expressivos do Zeca (bug_eyes, jaw_drop, dizzy, smug, blink)
    for (let i = 0; i < 2; i++) {
      const ex = i === 0 ? lx : rx;
      if (blink) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.95;
        ctx.beginPath(); ctx.moveTo(ex - 15, ey); ctx.lineTo(ex + 15, ey); ctx.stroke();
      } else if (expr === 'dizzy') {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate((i === 0 ? -1 : 1) * t * 7.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.72;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 4.2; a += 0.25) {
          const sr = (a / (Math.PI * 4.2)) * 22;
          const sx = Math.cos(a) * sr, sy = Math.sin(a) * sr;
          if (a === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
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
          ctx.strokeStyle = 'rgba(232, 50, 42, 0.75)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(ex - 18, ey - 4); ctx.lineTo(ex - 10, ey); ctx.lineTo(ex - 14, ey + 6);
          ctx.stroke();
        }
        const jit = expr === 'bug_eyes' ? Math.sin(t * 48 + i) * 2.0 : 0;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + jit + (i === 0 ? 2 : -2), ey + 1, expr === 'bug_eyes' ? 6.0 : 7.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (expr === 'smug' || expr === 'focus') {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey + 4, EYE_W * 0.54, EYE_H * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = HEAD_WHITE;
        ctx.fillRect(ex - 22, ey - 18, 44, 15);
        ctx.strokeStyle = INK;
        ctx.lineWidth = STROKE_W * 0.88;
        ctx.beginPath(); ctx.moveTo(ex - 18, ey - 3); ctx.lineTo(ex + 18, ey - 1); ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey, EYE_W * 0.52, EYE_H * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        if (expr === 'amazed') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 4, ey - 5, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Boca expressiva com dentes, lingua e lip-sync real
    const my = oy + 46;
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 0.92;
    if (expr === 'jaw_drop' || expr === 'bug_eyes') {
      const mh = (expr === 'jaw_drop' ? 40 : 32) + talk * 9;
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
    } else if (expr === 'panic') {
      rr(ctx, ox - 32, my - 4, 64, 28 + talk * 8, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox - 30, my + 10); ctx.lineTo(ox + 30, my + 10); ctx.stroke();
    } else if (expr === 'amazed') {
      ctx.beginPath();
      ctx.moveTo(ox - 34, my - 4);
      ctx.quadraticCurveTo(ox + 2, my + 38, ox + 34, my - 6);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    } else if (talk > 0.25) {
      ctx.fillStyle = ZECA_PAL.mouth;
      ctx.beginPath();
      ctx.ellipse(ox + 2 * faceDir, my + 4, 18 + talk * 8, 12 + talk * 15, 0, 0, Math.PI * 2);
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

    // Gota de suor azul quando em panico / bug_eyes / jaw_drop
    if (sweat) {
      const sy = -36 + Math.sin(t * 11) * 5;
      const sx = ox + (ox >= 0 ? -82 : 82);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 22);
      ctx.bezierCurveTo(sx + 16, sy - 2, sx + 15, sy + 18, sx, sy + 18);
      ctx.bezierCurveTo(sx - 15, sy + 18, sx - 16, sy - 2, sx, sy - 22);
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

    if (pose === 'pull_lever') {
      // Zeca puxando a alavanca do superima: esquerdo equilibra atras, direito puxa firme pra frente!
      lLayer = 'back';
      lMid = [lShoX - 78, shoulderY + 48];
      lEnd = [lShoX - 122, shoulderY + 4 + wave * 6];
      rMid = [rShoX + 86, shoulderY - 12];
      rEnd = [rShoX + 162, shoulderY - 52 + Math.sin(t * 10) * 14];
    } else if (pose === 'pocket_yank') {
      // Mao esquerda agarra o bolso vazio, direita ergue assustada vendo moedas voarem!
      lMid = [lShoX - 66, shoulderY + 78];
      lEnd = [lShoX - 4, shoulderY + 140];
      rMid = [rShoX + 94, shoulderY - 8];
      rEnd = [rShoX + 148, shoulderY - 92 + wave * 10];
    } else if (pose === 'point_magnet') {
      lMid = [lShoX - 76, shoulderY + 66];
      lEnd = [lShoX - 16, shoulderY + 128];
      rMid = [rShoX + 78, shoulderY - 22];
      rEnd = [rShoX + 154, shoulderY - 102 + wave * 6];
      pointRight = true;
    } else if (pose === 'panic_brace') {
      // Panico assimetrico: braco esquerdo jogado alto, direito segurando o rosto/cabeca sem tampar olhos!
      lMid = [lShoX - 102, shoulderY - 18];
      lEnd = [lShoX - 134, shoulderY - 118 + wave * 12];
      rMid = [rShoX + 96, shoulderY + 24];
      rEnd = [rShoX + 112, shoulderY - 64 - wave * 8];
    } else if (pose === 'run_lever') {
      const cyc = Math.sin(t * 16.0);
      lLayer = 'back';
      lMid = [lShoX - 88, shoulderY + 22 - cyc * 24];
      lEnd = [lShoX - 140, shoulderY - 38 - cyc * 34];
      rMid = [rShoX + 90, shoulderY - 10 + cyc * 24];
      rEnd = [rShoX + 152, shoulderY - 72 + cyc * 32];
    } else if (pose === 'slip_dive') {
      // Escorregao comico no ar: dois bracos assimetricos tentando equilibrar!
      lMid = [lShoX - 104, shoulderY - 40];
      lEnd = [lShoX - 156, shoulderY - 122 + wave * 14];
      rMid = [rShoX + 98, shoulderY + 46];
      rEnd = [rShoX + 160, shoulderY + 12 - wave * 12];
    } else if (pose === 'neighbor_shock') {
      // Dona Marta segura a colher de pau na esquerda e aponta chocada com a direita!
      lMid = [lShoX - 82, shoulderY + 20];
      lEnd = [lShoX - 132, shoulderY - 58 + wave * 6];
      rMid = [rShoX + 86, shoulderY - 12];
      rEnd = [rShoX + 148, shoulderY - 82 - wave * 8];
      pointRight = true;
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

      // Colher de pau 2D na mao esquerda da vizinha
      if (prop === 'spoon') {
        ctx.save();
        ctx.translate(lEnd[0], lEnd[1]);
        ctx.rotate(-0.42 + Math.sin(t * 10) * 0.14);
        rr(ctx, -8, -110, 16, 130, 7);
        ctx.fillStyle = '#cfa06b';
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.78;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, -124, 24, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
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
        ctx.lineTo(rEnd[0] + 34, rEnd[1] - 24);
        ctx.stroke();
      }
    }
  }
}

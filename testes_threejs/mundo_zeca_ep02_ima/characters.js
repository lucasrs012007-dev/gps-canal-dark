// characters.js - Elenco fixo oficial do Mundo do Zeca em PlaneGeometry 2D com contorno preto grosso (#060501),
// proporcoes da Secao 3 de guias-estilos/01-guia-palito-3d.md, poses assimetricas com bodyLean e sombra real 3D:
//   - 'zeca': moletom vermelho #E8322A com capuz/cordoes brancos, cabelo castanho espetado #3A2416, tenis branco+vermelho
//   - 'dona_marta': vizinha do 3o andar, coque grisalho com grampo, oculos redondos, vestido lilas + avental claro
//   - 'seu_antonio': porteiro de uniforme azul-marinho, quepe com faixa dourada, bigode grisalho e caneca de cafe
//   - 'turista': turista do mirante (mesmo do EP01: camisa turquesa listrada, camera no peito, chapeu bucket bege)
import * as THREE from './vendor/three.module.min.js';

const CW = 1024;
const CH = 1280;
const INK = '#060501';
const HEAD_WHITE = '#fcf9f5';

const ZECA_PAL = {
  hoodie: '#E8322A',
  hoodieDark: '#B01E19',
  hair: '#3A2416',
  cord: '#F5F2EA',
  shoe: '#F5F2EA',
  shoeAccent: '#E8322A',
  mouth: '#4A0F12',
  tongue: '#E5646A',
  sweat: '#58C4F6',
};

// Proporcoes medidas da Secao 3 de guias-estilos/01-guia-palito-3d.md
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
    this.role = role; // 'zeca' | 'dona_marta' | 'seu_antonio' | 'turista'
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW / 2;   // 512x640 com transform 0.5
    this.canvas.height = CH / 2;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    this.planeH = role === 'dona_marta' ? 2.46 : 2.58;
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

    // Sombra de contato suave colando o 2D no chao 3D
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
    this.shadowDisc = shadowDisc;

    this.draw({ t: 0, pose: 'welcome_door', expr: 'smug', talk: 0, blink: false, sweat: false, prop: null, faceDir: 1 });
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
    const lookUp = state.lookUp || 0;
    const sunglasses = !!state.sunglasses;
    const dazed = !!state.dazed;

    const phaseMap = { zeca: 0.0, dona_marta: 1.4, seu_antonio: 2.7, turista: 4.1 };
    const phase = phaseMap[this.role] || 0.0;
    const breath = Math.sin(t * 5.2 + phase);
    const wave = Math.sin(t * 8.6 + phase);

    let baseLean = 0.0;
    let hipDrop = 0;
    let hipShift = 0;
    let baseHeadTilt = 0.0;

    if (pose === 'welcome_door') {
      baseLean = 0.08 * faceDir + breath * 0.025;
      hipDrop = 12;
      hipShift = 10 * faceDir;
      baseHeadTilt = -0.05 * faceDir;
    } else if (pose === 'aura_strut') {
      baseLean = -0.14 * faceDir + Math.sin(t * 7.5) * 0.035;
      hipDrop = 16 + Math.abs(Math.sin(t * 7.5)) * 12;
      hipShift = -14 * faceDir;
      baseHeadTilt = -0.10 * faceDir;
    } else if (pose === 'aura_close') {
      baseLean = -0.09 * faceDir + Math.sin(t * 6.0) * 0.02;
      hipDrop = 22;
      hipShift = -8 * faceDir;
      baseHeadTilt = -0.06 * faceDir;
    } else if (pose === 'aura_slip') {
      baseLean = -0.62 * faceDir + Math.sin(t * 22.0) * 0.06;
      hipDrop = 95;
      hipShift = -36 * faceDir;
      baseHeadTilt = -0.22 * faceDir;
    } else if (pose === 'ground_dazed') {
      baseLean = -0.34 * faceDir + Math.sin(t * 6.0) * 0.03;
      hipDrop = 250;
      hipShift = -26 * faceDir;
      baseHeadTilt = 0.16 * faceDir;
    } else if (pose === 'laugh_relief') {
      baseLean = -0.09 * faceDir + Math.sin(t * 12.0) * 0.04;
      hipDrop = 12 + Math.abs(Math.sin(t * 12.0)) * 10;
      hipShift = 8 * faceDir;
      baseHeadTilt = -0.08 * faceDir;
    } else if (pose === 'cta_point') {
      baseLean = 0.12 * faceDir + breath * 0.02;
      hipDrop = 14;
      hipShift = 12 * faceDir;
      baseHeadTilt = -0.06 * faceDir;
    } else if (pose === 'run_bg' || pose === 'run_panic_cta') {
      baseLean = 0.24 * faceDir;
      hipDrop = 26 + Math.abs(Math.sin(t * 18.0)) * 14;
      hipShift = 16 * faceDir;
      baseHeadTilt = pose === 'run_panic_cta' ? -0.10 * faceDir : 0.06 * faceDir;
    } else if (pose === 'magnet_power') {
      baseLean = -0.10 * faceDir + Math.sin(t * 10.0) * 0.03;
      hipDrop = 18;
      hipShift = -10 * faceDir;
      baseHeadTilt = -0.08 * faceDir;
    } else if (pose === 'magnet_aura_coin') {
      baseLean = -0.11 * faceDir + Math.sin(t * 5.0) * 0.02;
      hipDrop = 18;
      hipShift = -10 * faceDir;
      baseHeadTilt = -0.05 * faceDir;
    } else if (pose === 'fourth_wall_panic') {
      baseLean = -0.14 * faceDir + Math.sin(t * 24.0) * 0.03;
      hipDrop = 34;
      hipShift = -12 * faceDir;
      baseHeadTilt = 0.08 * faceDir;
    } else if (pose === 'balcony_angry') {
      baseLean = 0.18 * faceDir + Math.sin(t * 14.0) * 0.035;
      hipDrop = 16;
      hipShift = 16 * faceDir;
      baseHeadTilt = 0.08 * faceDir;
    } else if (pose === 'balcony_wave') {
      baseLean = 0.08 * faceDir + breath * 0.02;
      hipDrop = 10;
      hipShift = 8 * faceDir;
      baseHeadTilt = -0.05 * faceDir;
    } else if (pose === 'portaria_idle') {
      baseLean = -0.06 * faceDir + breath * 0.015;
      hipDrop = 8;
      hipShift = -6 * faceDir;
      baseHeadTilt = 0.02 * faceDir;
    } else if (pose === 'coffee_sip') {
      baseLean = -0.08 * faceDir;
      hipDrop = 10;
      hipShift = -8 * faceDir;
      baseHeadTilt = -0.10 * faceDir;
    } else if (pose === 'tourist_drop') {
      baseLean = 0.20 * faceDir + Math.sin(t * 6.0) * 0.02;
      hipDrop = 18;
      hipShift = 18 * faceDir;
      baseHeadTilt = 0.12 * faceDir;
    } else {
      baseLean = 0.05 * faceDir + breath * 0.02;
      hipDrop = 8;
      hipShift = 4 * faceDir;
    }

    const bodyLean = (state.bodyLean || 0) + baseLean;
    const headRoll = (state.headTilt || 0) + baseHeadTilt + Math.sin(t * 4.8 + phase) * 0.03;
    const bobY = breath * 4.5;

    const cx = CW * 0.5 + hipShift;
    const hipY = FEET_Y - LEG_H + hipDrop;
    const torsoTopY = hipY - TORSO_H + 14;
    const torsoCenterY = (hipY + torsoTopY) * 0.5;
    const headCY = torsoTopY - HEAD_RY + 22 + bobY * 0.6;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Pernas e calcados
    this._drawLegs(ctx, cx, hipY, pose, faceDir, t);

    ctx.save();
    ctx.translate(cx, hipY);
    ctx.rotate(bodyLean);
    ctx.translate(-cx, -hipY);

    // 2. Braco traseiro
    this._drawArms(ctx, cx, torsoTopY + 56 + bobY * 0.35, pose, faceDir, prop, t, wave, 'back');

    // 3. Capuz traseiro (Zeca) + Tronco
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

    // 4. Braco frontal
    this._drawArms(ctx, cx, torsoTopY + 56 + bobY * 0.35, pose, faceDir, prop, t, wave, 'front');

    // 5. Cabeca branca (#fcf9f5) com sombreamento 2D sutil + cabelo/chapeu + rosto
    ctx.save();
    ctx.translate(cx, headCY);
    ctx.rotate(headRoll);

    ctx.beginPath();
    ctx.ellipse(0, 0, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
    ctx.fillStyle = HEAD_WHITE;
    ctx.fill();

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

    this._drawHairAndHat(ctx, faceDir, windX, t);

    const lookX = faceDir * 14;
    const lookY = 10 - lookUp * 24;
    this._drawFace(ctx, lookX, lookY, expr, talk, blink, sweat, faceDir, t, lookUp, sunglasses);

    // Estrelinhas comicas sutis quando tonto apos escorregar
    if (dazed) {
      this._drawDazedStars(ctx, t);
    }

    ctx.restore();
    ctx.restore();
    ctx.restore();

    this.texture.needsUpdate = true;
  }

  _drawDazedStars(ctx, t) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = t * 5.5 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 112;
      const sy = -HEAD_RY - 68 + Math.sin(a) * 20;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t * 4 + i);
      ctx.fillStyle = '#ffd54a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? 18 : 8;
        const ka = (k / 10) * Math.PI * 2 - Math.PI * 0.5;
        if (k === 0) ctx.moveTo(Math.cos(ka) * r, Math.sin(ka) * r);
        else ctx.lineTo(Math.cos(ka) * r, Math.sin(ka) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawLegs(ctx, cx, hipY, pose, faceDir, t) {
    const gx = CW * 0.5;
    let lHip, lKnee, lFoot, rHip, rKnee, rFoot;

    if (pose === 'aura_slip') {
      // Pernas voando pra frente e pro alto no escorregao comico!
      lHip = [cx - 20, hipY - 6];
      lKnee = [cx + 120 * faceDir, hipY - 40];
      lFoot = [cx + 225 * faceDir, hipY - 110];
      rHip = [cx + 24, hipY - 4];
      rKnee = [cx + 150 * faceDir, hipY + 34];
      rFoot = [cx + 245 * faceDir, hipY - 18];
    } else if (pose === 'ground_dazed') {
      // Sentado estatelado no asfalto com as pernas esticadas pra frente
      lHip = [cx - 18, hipY - 6];
      lKnee = [cx + 110 * faceDir, FEET_Y - 56];
      lFoot = [cx + 210 * faceDir, FEET_Y - 18];
      rHip = [cx + 22, hipY - 4];
      rKnee = [cx + 84 * faceDir, FEET_Y - 22];
      rFoot = [cx + 185 * faceDir, FEET_Y - 14];
    } else if (pose === 'aura_strut') {
      const s = Math.sin(t * 7.5);
      lHip = [cx - 28, hipY - 8];
      lKnee = [gx - 68 + s * 36, hipY + 158];
      lFoot = [gx - 88 + s * 58, FEET_Y - 14 - Math.max(0, s) * 24];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 68 - s * 36, hipY + 158];
      rFoot = [gx + 88 - s * 58, FEET_Y - 14 - Math.max(0, -s) * 24];
    } else if (pose === 'run_bg' || pose === 'run_panic_cta') {
      const s = Math.sin(t * 18.0);
      lHip = [cx - 26, hipY - 8];
      lKnee = [gx - 78 + s * 54, hipY + 148];
      lFoot = [gx - 108 + s * 78, FEET_Y - 14 - Math.max(0, s) * 34];
      rHip = [cx + 26, hipY - 8];
      rKnee = [gx + 78 - s * 54, hipY + 148];
      rFoot = [gx + 108 - s * 78, FEET_Y - 14 - Math.max(0, -s) * 34];
    } else if (pose === 'magnet_power' || pose === 'fourth_wall_panic') {
      const jit = pose === 'fourth_wall_panic' ? Math.sin(t * 28.0) * 6 : Math.sin(t * 8.0) * 4;
      lHip = [cx - 34, hipY - 8];
      lKnee = [gx - 84 + jit, hipY + 158];
      lFoot = [gx - 104, FEET_Y - 14];
      rHip = [cx + 34, hipY - 8];
      rKnee = [gx + 82 - jit, hipY + 158];
      rFoot = [gx + 102, FEET_Y - 14];
    } else if (pose === 'welcome_door' || pose === 'cta_point' || pose === 'laugh_relief' || pose === 'magnet_aura_coin') {
      const step = Math.sin(t * 6.5) * 10;
      lHip = [cx - 32, hipY - 8];
      lKnee = [gx - 64 + step * 0.5, hipY + 168];
      lFoot = [gx - 74 + step * 0.5, FEET_Y - 14];
      rHip = [cx + 28, hipY - 8];
      rKnee = [gx + 60, hipY + 162];
      rFoot = [gx + 82, FEET_Y - 14];
    } else {
      lHip = [cx - 30, hipY - 8];
      lKnee = [gx - 50, hipY + 174];
      lFoot = [gx - 60, FEET_Y - 14];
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

    const footTilt = pose === 'aura_slip' ? -0.65 * faceDir : -0.06 * faceDir;
    for (const [fx, fy, tilt] of [[lFoot[0], lFoot[1], footTilt], [rFoot[0], rFoot[1], footTilt * -0.8]]) {
      ctx.save();
      ctx.translate(fx + 10 * faceDir, fy);
      ctx.rotate(tilt);
      if (this.role === 'zeca') {
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 16, 0, 0, Math.PI * 2);
        ctx.fillStyle = ZECA_PAL.shoe;
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.85;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-24, 6);
        ctx.lineTo(24, 6);
        ctx.strokeStyle = ZECA_PAL.shoeAccent;
        ctx.lineWidth = 6.0;
        ctx.stroke();
      } else if (this.role === 'dona_marta') {
        ctx.fillStyle = '#8b5ab8';
        ctx.beginPath();
        ctx.ellipse(0, 2, 26, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.78;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (this.role === 'seu_antonio') {
        ctx.fillStyle = '#1b2430';
        ctx.beginPath();
        ctx.ellipse(0, 2, 30, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.78;
        ctx.strokeStyle = INK;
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
    } else if (this.role === 'dona_marta') {
      // Dona Marta: vestido lilas com bolinhas suaves + avental creme de cozinha!
      ctx.fillStyle = '#7d4ea8';
      ctx.fill();
      ctx.save();
      ctx.clip();

      ctx.fillStyle = 'rgba(245, 224, 255, 0.35)';
      for (let py = y + 30; py < y + h; py += 46) {
        for (let px = x + 24; px < x + w; px += 46) {
          ctx.beginPath();
          ctx.arc(px + ((py / 46) % 2) * 18, py, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Avental creme frontal com bolso e alcas
      ctx.fillStyle = '#f5efe2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.72;
      rr(ctx, cx - 54 + shift, y + 66, 108, h - 78, 22);
      ctx.fill();
      ctx.stroke();
      rr(ctx, cx - 32 + shift, y + 148, 64, 52, 12);
      ctx.fillStyle = '#e7decb';
      ctx.fill();
      ctx.stroke();
      // Alcas do avental
      ctx.beginPath();
      ctx.moveTo(cx - 42 + shift, y + 68); ctx.lineTo(cx - 34 + shift, y + 8);
      ctx.moveTo(cx + 42 + shift, y + 68); ctx.lineTo(cx + 34 + shift, y + 8);
      ctx.stroke();

      const shade = ctx.createLinearGradient(x, y, x + w, y);
      shade.addColorStop(0.0, 'rgba(30, 14, 48, 0.28)');
      shade.addColorStop(0.42, 'rgba(30, 14, 48, 0.03)');
      shade.addColorStop(1.0, 'rgba(255, 244, 255, 0.16)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      rr(ctx, x, y, w, h, w * 0.46);
      ctx.lineWidth = STROKE_W;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (this.role === 'seu_antonio') {
      // Seu Antonio: uniforme azul-marinho de porteiro + colarinho branco + gravata + cracha dourado!
      ctx.fillStyle = '#234770';
      ctx.fill();
      ctx.save();
      ctx.clip();

      // Colarinho branco + gravata escura
      ctx.fillStyle = '#f4f5f7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.70;
      ctx.beginPath();
      ctx.moveTo(cx - 46 + shift, y + 4);
      ctx.lineTo(cx + shift, y + 64);
      ctx.lineTo(cx + 46 + shift, y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#152538';
      ctx.beginPath();
      ctx.moveTo(cx - 12 + shift, y + 36);
      ctx.lineTo(cx + 12 + shift, y + 36);
      ctx.lineTo(cx + 16 + shift, y + 148);
      ctx.lineTo(cx + shift, y + 172);
      ctx.lineTo(cx - 16 + shift, y + 148);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cracha dourado de porteiro no peito
      rr(ctx, cx + 26 + shift, y + 76, 48, 30, 6);
      ctx.fillStyle = '#f2c144';
      ctx.fill();
      ctx.stroke();

      // Cinto escuro com fivela dourada
      ctx.fillStyle = '#141922';
      ctx.fillRect(x, y + h - 54, w, 24);
      rr(ctx, cx - 18 + shift, y + h - 57, 36, 30, 5);
      ctx.fillStyle = '#f2c144';
      ctx.fill();
      ctx.stroke();

      const shade = ctx.createLinearGradient(x, y, x + w, y);
      shade.addColorStop(0.0, 'rgba(8, 16, 28, 0.32)');
      shade.addColorStop(0.45, 'rgba(8, 16, 28, 0.04)');
      shade.addColorStop(1.0, 'rgba(200, 224, 255, 0.16)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      rr(ctx, x, y, w, h, w * 0.46);
      ctx.lineWidth = STROKE_W;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      // Turista do mirante (identico ao EP01)
      ctx.fillStyle = '#258ea6';
      ctx.fill();
      ctx.save();
      ctx.clip();

      ctx.fillStyle = '#5bc0d4';
      for (let sy = y + 32; sy < y + h; sy += 58) {
        ctx.fillRect(x, sy, w, 16);
      }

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

  _drawHairAndHat(ctx, faceDir, windX, t) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W;
    ctx.lineJoin = 'round';

    if (this.role === 'zeca') {
      // Cabelo castanho espetado de 7 pontas oficial do Zeca (#3A2416)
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
    } else if (this.role === 'dona_marta') {
      // Coque grisalho volumoso no topo + franja cacheada + grampo vermelho!
      ctx.beginPath();
      ctx.arc(-12 * faceDir, -HEAD_RY * 1.24, 52, 0, Math.PI * 2);
      ctx.fillStyle = '#c8ced8';
      ctx.fill();
      ctx.stroke();

      // Lapis/grampo vermelho atravessando o coque
      ctx.strokeStyle = '#d43c3c';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-64 * faceDir, -HEAD_RY * 1.38);
      ctx.lineTo(42 * faceDir, -HEAD_RY * 1.12);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W;

      // Cabelo grisalho moldando o topo da cabeca
      ctx.beginPath();
      ctx.arc(0, -14, HEAD_RX * 1.03, Math.PI * 1.04, Math.PI * 1.96);
      ctx.quadraticCurveTo(HEAD_RX * 0.52, -HEAD_RY * 0.44, 0, -HEAD_RY * 0.56);
      ctx.quadraticCurveTo(-HEAD_RX * 0.52, -HEAD_RY * 0.44, -HEAD_RX * 1.02, -HEAD_RY * 0.22);
      ctx.closePath();
      ctx.fillStyle = '#d3d8e0';
      ctx.fill();
      ctx.stroke();
    } else if (this.role === 'seu_antonio') {
      // Quepe classico de porteiro azul-marinho + faixa dourada + aba preta brilhante!
      ctx.beginPath();
      ctx.moveTo(-HEAD_RX * 0.96, -HEAD_RY * 0.56);
      ctx.lineTo(-HEAD_RX * 1.08, -HEAD_RY * 1.14);
      ctx.quadraticCurveTo(0, -HEAD_RY * 1.36, HEAD_RX * 1.08, -HEAD_RY * 1.14);
      ctx.lineTo(HEAD_RX * 0.96, -HEAD_RY * 0.56);
      ctx.closePath();
      ctx.fillStyle = '#1c395c';
      ctx.fill();
      ctx.stroke();

      // Faixa dourada + brasao central
      ctx.fillStyle = '#efc040';
      ctx.fillRect(-HEAD_RX * 0.92, -HEAD_RY * 0.78, HEAD_RX * 1.84, 22);
      ctx.strokeRect(-HEAD_RX * 0.92, -HEAD_RY * 0.78, HEAD_RX * 1.84, 22);

      // Aba preta inclinada pra frente
      ctx.beginPath();
      ctx.ellipse(26 * faceDir, -HEAD_RY * 0.54, HEAD_RX * 0.92, 22, 0.08 * faceDir, 0, Math.PI * 2);
      ctx.fillStyle = '#14171f';
      ctx.fill();
      ctx.stroke();
    } else {
      // Turista: chapeu bucket bege com fita azul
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

  _drawFace(ctx, ox, oy, expr, talk, blink, sweat, faceDir, t, lookUp, sunglasses) {
    const lx = ox - EYE_GAP * 0.5;
    const rx = ox + EYE_GAP * 0.5;
    const ey = oy - 12;

    // Sobrancelhas
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 1.1;
    ctx.beginPath();
    if (expr === 'bug_eyes' || expr === 'jaw_drop' || expr === 'panic') {
      ctx.moveTo(lx - 22, ey - 36); ctx.lineTo(lx + 16, ey - 50);
      ctx.moveTo(rx - 16, ey - 48); ctx.lineTo(rx + 22, ey - 34);
    } else if (expr === 'angry') {
      ctx.moveTo(lx - 22, ey - 44); ctx.lineTo(lx + 20, ey - 24);
      ctx.moveTo(rx - 20, ey - 24); ctx.lineTo(rx + 22, ey - 44);
    } else if (expr === 'unimpressed') {
      ctx.moveTo(lx - 20, ey - 28); ctx.lineTo(lx + 20, ey - 28);
      ctx.moveTo(rx - 20, ey - 28); ctx.lineTo(rx + 20, ey - 28);
    } else if (expr === 'laugh') {
      ctx.moveTo(lx - 18, ey - 40); ctx.quadraticCurveTo(lx, ey - 50, lx + 18, ey - 40);
      ctx.moveTo(rx - 18, ey - 40); ctx.quadraticCurveTo(rx, ey - 50, rx + 18, ey - 40);
    } else if (expr === 'smug') {
      ctx.moveTo(lx - 18, ey - 28); ctx.lineTo(lx + 16, ey - 24);
      ctx.moveTo(rx - 14, ey - 44); ctx.quadraticCurveTo(rx + 2, ey - 50, rx + 20, ey - 36);
    } else if (expr === 'amazed') {
      ctx.moveTo(lx - 18, ey - 38); ctx.quadraticCurveTo(lx, ey - 48, lx + 18, ey - 38);
      ctx.moveTo(rx - 18, ey - 40); ctx.quadraticCurveTo(rx, ey - 50, rx + 18, ey - 38);
    } else {
      ctx.moveTo(lx - 16, ey - 32); ctx.lineTo(lx + 14, ey - 34);
      ctx.moveTo(rx - 14, ey - 36); ctx.lineTo(rx + 16, ey - 31);
    }
    ctx.stroke();

    // Olhos (ou oculos escuros estilosos quando Zeca tenta farmar aura!)
    if (sunglasses) {
      ctx.save();
      ctx.fillStyle = '#12151c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.9;
      rr(ctx, lx - 38, ey - 22, 68, 42, 10);
      ctx.fill(); ctx.stroke();
      rr(ctx, rx - 30, ey - 22, 68, 42, 10);
      ctx.fill(); ctx.stroke();
      // Ponte dos oculos
      ctx.beginPath();
      ctx.moveTo(lx + 30, ey - 6); ctx.lineTo(rx - 30, ey - 6);
      ctx.stroke();
      // Brilho diagonal limpo nas lentes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 22, ey + 10); ctx.lineTo(lx + 6, ey - 14);
      ctx.moveTo(rx - 14, ey + 10); ctx.lineTo(rx + 14, ey - 14);
      ctx.stroke();
      ctx.restore();
    } else {
      for (let i = 0; i < 2; i++) {
        const ex = i === 0 ? lx : rx;
        if (expr === 'laugh') {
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
          const sc = expr === 'bug_eyes' ? 1.16 : 1.0;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = STROKE_W * 0.92;
          ctx.beginPath();
          ctx.ellipse(ex, ey, EYE_W * 0.98 * sc, EYE_H * 0.98 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          const jit = expr === 'bug_eyes' ? Math.sin(t * 48 + i) * 2.0 : 0;
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(ex + jit + (i === 0 ? 2 : -2), ey + 1 - lookUp * 11, 6.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (expr === 'unimpressed' || expr === 'smug') {
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(ex, ey + 4 - lookUp * 6, EYE_W * 0.54, EYE_H * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = HEAD_WHITE;
          ctx.fillRect(ex - 22, ey - 18, 44, 15);
          ctx.strokeStyle = INK;
          ctx.lineWidth = STROKE_W * 0.88;
          ctx.beginPath(); ctx.moveTo(ex - 20, ey - 3); ctx.lineTo(ex + 20, ey - 3); ctx.stroke();
        } else {
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(ex, ey - lookUp * 6, EYE_W * 0.54, EYE_H * 0.54, 0, 0, Math.PI * 2);
          ctx.fill();
          if (expr === 'amazed') {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(ex - 4, ey - 5 - lookUp * 6, 4.8, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Oculos redondos da Dona Marta
      if (this.role === 'dona_marta') {
        ctx.save();
        ctx.strokeStyle = '#3b2448';
        ctx.lineWidth = 6.2;
        ctx.beginPath(); ctx.arc(lx, ey, 28, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(rx, ey, 28, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(lx + 28, ey); ctx.lineTo(rx - 28, ey); ctx.stroke();
        ctx.restore();
      }
    }

    // Bigode grisalho iconico do Seu Antonio
    const my = oy + 46;
    if (this.role === 'seu_antonio') {
      ctx.save();
      ctx.fillStyle = '#9aa3b0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = STROKE_W * 0.78;
      ctx.beginPath();
      ctx.moveTo(ox, my - 18);
      ctx.quadraticCurveTo(ox - 28, my - 26, ox - 52, my - 4);
      ctx.quadraticCurveTo(ox - 24, my + 8, ox, my - 2);
      ctx.quadraticCurveTo(ox + 24, my + 8, ox + 52, my - 4);
      ctx.quadraticCurveTo(ox + 28, my - 26, ox, my - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Boca expressiva
    ctx.strokeStyle = INK;
    ctx.lineWidth = STROKE_W * 0.92;
    if (expr === 'jaw_drop' || expr === 'bug_eyes') {
      const mh = (expr === 'jaw_drop' ? 38 : 28) + talk * 8;
      ctx.fillStyle = ZECA_PAL.mouth;
      ctx.beginPath();
      ctx.ellipse(ox, my + 8, 28, mh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox - 28, my + 8 - mh, 56, 12);
      ctx.fillStyle = ZECA_PAL.tongue;
      ctx.beginPath(); ctx.ellipse(ox, my + 8 + mh * 0.72, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(ox, my + 8, 28, mh, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (expr === 'angry') {
      ctx.fillStyle = ZECA_PAL.mouth;
      ctx.beginPath();
      ctx.ellipse(ox, my + 6, 30, 22 + talk * 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'unimpressed') {
      ctx.beginPath();
      ctx.moveTo(ox - 20, my + 8);
      ctx.lineTo(ox + 20, my + 6);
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
    } else if (expr === 'smug') {
      ctx.beginPath();
      ctx.moveTo(ox - 16, my + 6);
      ctx.quadraticCurveTo(ox + 8, my + 18, ox + 32, my - 8);
      ctx.stroke();
    } else if (talk > 0.25) {
      ctx.fillStyle = ZECA_PAL.mouth;
      ctx.beginPath();
      ctx.ellipse(ox + 2 * faceDir, my + 4, 18 + talk * 8, 12 + talk * 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(ox - 18, my + 2);
      ctx.quadraticCurveTo(ox, my + 12, ox + 20, my - 2);
      ctx.stroke();
    }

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

    if (pose === 'welcome_door') {
      lMid = [lShoX - 72, shoulderY + 64];
      lEnd = [lShoX - 18, shoulderY + 126];
      rMid = [rShoX + 86, shoulderY + 8];
      rEnd = [rShoX + 148, shoulderY - 62 + wave * 12];
      pointRight = true;
    } else if (pose === 'aura_strut') {
      // Mao esquerda na cintura/bolso, direita apontando estilo "protagonista"!
      lMid = [lShoX - 78, shoulderY + 66];
      lEnd = [lShoX - 12, shoulderY + 126];
      rMid = [rShoX + 86, shoulderY + 14];
      rEnd = [rShoX + 144, shoulderY - 38 + wave * 10];
      pointRight = true;
    } else if (pose === 'aura_close') {
      // Pose confiante ajustando a gola / apontando pro oculos sem tampar o rosto!
      lMid = [lShoX - 92, shoulderY + 46];
      lEnd = [lShoX - 54, shoulderY + 116];
      rMid = [rShoX + 94, shoulderY + 2];
      rEnd = [rShoX + 132, shoulderY - 64 + wave * 6];
      pointRight = true;
    } else if (pose === 'aura_slip') {
      // Bracos abertos em panico no ar!
      lLayer = 'back';
      lMid = [lShoX - 110, shoulderY - 36];
      lEnd = [lShoX - 172, shoulderY - 112 + wave * 14];
      rMid = [rShoX + 104, shoulderY - 42];
      rEnd = [rShoX + 162, shoulderY - 124 - wave * 14];
    } else if (pose === 'ground_dazed') {
      lMid = [lShoX - 76, shoulderY + 72];
      lEnd = [lShoX - 118, shoulderY + 142];
      rMid = [rShoX + 82, shoulderY + 54];
      rEnd = [rShoX + 124, shoulderY + 116];
    } else if (pose === 'laugh_relief') {
      lMid = [lShoX - 64, shoulderY + 72];
      lEnd = [cx - 12, shoulderY + 116];
      rMid = [rShoX + 86, shoulderY + 6];
      rEnd = [rShoX + 140, shoulderY - 72 + wave * 14];
    } else if (pose === 'cta_point') {
      lMid = [lShoX - 76, shoulderY + 66];
      lEnd = [lShoX - 16, shoulderY + 124];
      rMid = [rShoX + 92, shoulderY - 10];
      rEnd = [rShoX + 154, shoulderY - 54 + wave * 8];
      pointRight = true;
    } else if (pose === 'run_bg') {
      const sw = Math.sin(t * 18.0) * 65;
      lMid = [lShoX - 64, shoulderY + 42];
      lEnd = [lShoX - 96 - sw, shoulderY + 12];
      rMid = [rShoX + 64, shoulderY + 42];
      rEnd = [rShoX + 96 + sw, shoulderY - 12];
    } else if (pose === 'run_panic_cta') {
      // Corre disparado na rua enquanto aponta / acena pra camera pedindo comentario!
      const sw = Math.sin(t * 18.0) * 52;
      lMid = [lShoX - 72, shoulderY + 26];
      lEnd = [lShoX - 118 - sw, shoulderY - 34];
      rMid = [rShoX + 92, shoulderY - 6];
      rEnd = [rShoX + 158, shoulderY - 62 + wave * 12];
      pointRight = true;
    } else if (pose === 'magnet_power') {
      // Maos abertas projetando campo magnetico de 10 Tesla longe do rosto!
      const pulse = Math.sin(t * 16.0) * 10;
      lMid = [lShoX - 96, shoulderY + 2];
      lEnd = [lShoX - 156, shoulderY - 66 + pulse];
      rMid = [rShoX + 98, shoulderY - 4];
      rEnd = [rShoX + 162, shoulderY - 72 - pulse];
    } else if (pose === 'magnet_aura_coin') {
      // Mao esquerda na cintura estilo protagonista, direita esticada parando a moeda "1 REAL" no ar!
      lMid = [lShoX - 84, shoulderY + 62];
      lEnd = [lShoX - 24, shoulderY + 122];
      rMid = [rShoX + 96, shoulderY - 4];
      rEnd = [rShoX + 154, shoulderY - 48 + wave * 6];
      pointRight = true;
    } else if (pose === 'fourth_wall_panic') {
      // Olha direto pra camera em panico: mao esquerda pro alto em choque, direita apontando pro caos atras!
      const trem = Math.sin(t * 28.0) * 8;
      lMid = [lShoX - 104, shoulderY - 22];
      lEnd = [lShoX - 154 + trem, shoulderY - 104];
      rMid = [rShoX + 96, shoulderY + 12];
      rEnd = [rShoX + 164 - trem, shoulderY - 22];
      pointRight = true;
    } else if (pose === 'balcony_angry') {
      // Dona Marta balancando o punho indignada apontando pra baixo pro superima!
      lMid = [lShoX - 74, shoulderY + 62];
      lEnd = [lShoX - 14, shoulderY + 122];
      rMid = [rShoX + 90, shoulderY - 38];
      rEnd = [rShoX + 132, shoulderY - 114 + Math.sin(t * 16) * 22];
    } else if (pose === 'balcony_wave') {
      lMid = [lShoX - 70, shoulderY + 64];
      lEnd = [lShoX - 18, shoulderY + 120];
      rMid = [rShoX + 88, shoulderY - 22];
      rEnd = [rShoX + 132, shoulderY - 108 + wave * 18];
    } else if (pose === 'portaria_idle') {
      // Seu Antonio segurando a caneca de cafe na mao direita, esquerda na cintura!
      lMid = [lShoX - 70, shoulderY + 66];
      lEnd = [lShoX - 14, shoulderY + 124];
      rMid = [rShoX + 76, shoulderY + 52];
      rEnd = [rShoX + 112, shoulderY + 26 + wave * 4];
    } else if (pose === 'coffee_sip') {
      // Seu Antonio ergue a caneca ate perto da boca pra dar um gole calmo!
      lMid = [lShoX - 70, shoulderY + 66];
      lEnd = [lShoX - 14, shoulderY + 124];
      rMid = [rShoX + 86, shoulderY + 16];
      rEnd = [cx + 58, shoulderY - 56];
    } else if (pose === 'tourist_drop') {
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

      // Caneca de cafe do Seu Antonio na mao direita
      if (prop === 'coffee') {
        ctx.save();
        ctx.translate(rEnd[0] + 18, rEnd[1] - 12);
        // Alca da caneca
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(24, 2, 16, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
        // Corpo da caneca creme + faixa vermelha
        rr(ctx, -24, -26, 48, 56, 8);
        ctx.fillStyle = '#f8f5ed';
        ctx.fill();
        ctx.lineWidth = STROKE_W * 0.78;
        ctx.stroke();
        ctx.fillStyle = '#d6413c';
        ctx.fillRect(-20, -4, 40, 14);
        // Vaporzinho sutil subindo
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 4.5;
        for (const vx of [-10, 6]) {
          const sw = Math.sin(t * 7 + vx) * 6;
          ctx.beginPath();
          ctx.moveTo(vx, -32);
          ctx.quadraticCurveTo(vx + sw, -50, vx - sw * 0.5, -66);
          ctx.stroke();
        }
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
        ctx.lineTo(rEnd[0] + 24, rEnd[1] - 32);
        ctx.stroke();
      }
    }
  }
}

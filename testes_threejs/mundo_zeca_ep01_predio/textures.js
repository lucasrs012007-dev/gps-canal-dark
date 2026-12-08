// textures.js - Texturas PBR pintadas (cor + relevo bumpMap) 100% deterministicas
// EP01 Zeca 3D: Moeda do Arranha-Ceu (calibrado nos 12 quadros reais em ../demo_01_palito_3d/refs/)
import * as THREE from './vendor/three.module.min.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// 1. CEU DIURNO NATURAL + NUVENS CUMULUS ESCULPIDAS (sem azul neon estourado, calibrado em ref_07..12)
export function createSkyDomeTexture() {
  const [c, ctx] = makeCanvas(2048, 1024);
  const rand = mulberry32(202611);

  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0.00, '#447bbd');
  g.addColorStop(0.18, '#5c93d0');
  g.addColorStop(0.35, '#7cb1e2');
  g.addColorStop(0.48, '#b9d5ee');
  g.addColorStop(0.55, '#e3ecf4');
  g.addColorStop(0.60, '#eef2f3');
  g.addColorStop(0.68, '#b7c7a2');
  g.addColorStop(1.00, '#78a53c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  const sunGlow = ctx.createRadialGradient(1420, 220, 20, 1420, 220, 440);
  sunGlow.addColorStop(0.0, 'rgba(255, 252, 236, 0.58)');
  sunGlow.addColorStop(0.45, 'rgba(255, 248, 224, 0.22)');
  sunGlow.addColorStop(1.0, 'rgba(255, 248, 224, 0.0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 2048, 600);

  function drawCloud(cx, cy, sc, flip) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc * (flip ? -1 : 1), sc * 0.68);
    const lobes = [
      [-105, 16, 46], [-58, -8, 62], [-4, -26, 74], [58, -10, 58],
      [108, 14, 42], [-28, 18, 56], [34, 16, 54],
    ];
    ctx.fillStyle = 'rgba(164, 182, 204, 0.72)';
    ctx.beginPath();
    for (const [lx, ly, lr] of lobes) {
      ctx.moveTo(lx + lr, ly + 14);
      ctx.arc(lx, ly + 14, lr * 0.96, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = 'rgba(232, 238, 245, 0.92)';
    ctx.beginPath();
    for (const [lx, ly, lr] of lobes) {
      ctx.moveTo(lx + lr, ly + 4);
      ctx.arc(lx, ly + 4, lr * 0.94, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = '#fcfbf7';
    ctx.beginPath();
    for (const [lx, ly, lr] of lobes) {
      ctx.moveTo(lx - 4 + lr * 0.85, ly - 5);
      ctx.arc(lx - 4, ly - 5, lr * 0.85, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 22; i++) {
    drawCloud((i / 22) * 2048 + (rand() - 0.5) * 65, 190 + rand() * 240, 0.52 + rand() * 0.85, rand() > 0.5);
  }
  for (let i = 0; i < 16; i++) {
    drawCloud(rand() * 2048, 430 + rand() * 55, 0.35 + rand() * 0.42, rand() > 0.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

// 2. FACE DA MOEDA HEROI 3D (Bimetalica dourada/prata com relevo cunhado + bumpMap!)
export function createCoinFaceTextures(isBack = false) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(isBack ? 9122 : 9111);

  const cx = 256, cy = 256;

  // Fundo dourado externo (anel bimetalico)
  const goldGrad = ctx.createRadialGradient(210, 195, 24, 256, 256, 256);
  goldGrad.addColorStop(0.0, '#ffe38a');
  goldGrad.addColorStop(0.55, '#e8b740');
  goldGrad.addColorStop(1.0, '#b9821e');
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  // Riscos radiais sutis de metal cunhado
  for (let i = 0; i < 180; i++) {
    const a = rand() * Math.PI * 2;
    const r0 = 30 + rand() * 80;
    const r1 = 175 + rand() * 75;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255, 248, 214, 0.14)' : 'rgba(98, 64, 14, 0.12)';
    ctx.lineWidth = 1.0 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();

    bctx.strokeStyle = rand() > 0.5 ? 'rgba(155,155,155,0.22)' : 'rgba(90,90,90,0.22)';
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    bctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    bctx.stroke();
  }

  // Borda externa elevada + anel de perolas (48 pontos em relevo!)
  ctx.strokeStyle = '#ffd974';
  ctx.lineWidth = 24;
  ctx.beginPath(); ctx.arc(cx, cy, 240, 0, Math.PI * 2); ctx.stroke();
  bctx.strokeStyle = '#f2f2f2';
  bctx.lineWidth = 24;
  bctx.beginPath(); bctx.arc(cx, cy, 240, 0, Math.PI * 2); bctx.stroke();

  ctx.strokeStyle = '#996714';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.stroke();
  bctx.strokeStyle = '#303030';
  bctx.lineWidth = 5;
  bctx.beginPath(); bctx.arc(cx, cy, 224, 0, Math.PI * 2); bctx.stroke();

  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const px = cx + Math.cos(a) * 204;
    const py = cy + Math.sin(a) * 204;
    ctx.fillStyle = '#ffe594';
    ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8d5d12';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    bctx.fillStyle = '#ececec';
    bctx.beginPath(); bctx.arc(px, py, 5.8, 0, Math.PI * 2); bctx.fill();
  }

  // Nucleo central prateado/aco escovado (contraste bimetalico estilo moeda real de 1 real!)
  const silverGrad = ctx.createRadialGradient(224, 212, 18, 256, 256, 178);
  silverGrad.addColorStop(0.0, '#f3f6fa');
  silverGrad.addColorStop(0.55, '#d2d8e2');
  silverGrad.addColorStop(1.0, '#9ea7b4');
  ctx.fillStyle = silverGrad;
  ctx.beginPath(); ctx.arc(cx, cy, 176, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6c7380';
  ctx.lineWidth = 6;
  ctx.stroke();

  bctx.fillStyle = '#7e7e7e';
  bctx.beginPath(); bctx.arc(cx, cy, 176, 0, Math.PI * 2); bctx.fill();
  bctx.strokeStyle = '#2a2a2a';
  bctx.lineWidth = 8;
  bctx.stroke();

  // Ranhuras diagonais de cunhagem no nucleo central
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, 172, 0, Math.PI * 2); ctx.clip();
  for (let x = -220; x < 640; x += 14) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x + 120, 440); ctx.stroke();
    bctx.strokeStyle = 'rgba(180,180,180,0.25)';
    bctx.lineWidth = 3;
    bctx.beginPath(); bctx.moveTo(x, 80); bctx.lineTo(x + 120, 440); bctx.stroke();
  }
  ctx.restore();

  // Relevo central forte: numero "1" + estrelas (frente) ou estrela solar + ramos (verso)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';

  if (!isBack) {
    // Sombra de alto-relevo + numero "1"
    ctx.fillStyle = '#687180';
    ctx.font = '800 220px Poppins, sans-serif';
    ctx.fillText('1', cx + 5, cy - 12);
    ctx.fillStyle = '#f8f9fc';
    ctx.fillText('1', cx, cy - 17);
    ctx.strokeStyle = '#788292';
    ctx.lineWidth = 4;
    ctx.strokeText('1', cx, cy - 17);

    bctx.fillStyle = '#ffffff';
    bctx.font = '800 220px Poppins, sans-serif';
    bctx.fillText('1', cx, cy - 17);

    ctx.fillStyle = '#5c6472';
    ctx.font = '800 42px Poppins, sans-serif';
    ctx.fillText('REAL', cx + 2, cy + 106);
    ctx.fillStyle = '#f2f5fa';
    ctx.fillText('REAL', cx, cy + 104);
    bctx.fillStyle = '#f2f2f2';
    bctx.font = '800 42px Poppins, sans-serif';
    bctx.fillText('REAL', cx, cy + 104);

    // 5 estrelinhas em arco no topo do nucleo
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI * 0.5 + i * 0.24;
      const sx = cx + Math.cos(a) * 144;
      const sy = cy + Math.sin(a) * 144;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(sx, sy, 6.5, 0, Math.PI * 2); ctx.fill();
      bctx.fillStyle = '#ffffff';
      bctx.beginPath(); bctx.arc(sx, sy, 7.0, 0, Math.PI * 2); bctx.fill();
    }
  } else {
    // Verso com estrela de 5 pontas + louros em relevo
    function drawStar(targetCtx, rOut, rIn, color) {
      targetCtx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? rOut : rIn;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) targetCtx.moveTo(x, y); else targetCtx.lineTo(x, y);
      }
      targetCtx.closePath();
      targetCtx.fillStyle = color;
      targetCtx.fill();
    }
    drawStar(ctx, 114, 48, '#717a89');
    ctx.save(); ctx.translate(-3, -3);
    drawStar(ctx, 110, 46, '#f6f8fc');
    ctx.restore();
    drawStar(bctx, 114, 48, '#ffffff');
  }

  return {
    map: toTex(c, 1, 1, true),
    bumpMap: toTex(bc, 1, 1, false),
  };
}

// 3. BORDA SERRILHADA DA MOEDA HEROI 3D (72 frisos verticais + bumpMap forte!)
export function createCoinEdgeTextures() {
  const [c, ctx] = makeCanvas(512, 128);
  const [bc, bctx] = makeCanvas(512, 128);
  const teeth = 64;
  const tw = 512 / teeth;

  for (let i = 0; i < teeth; i++) {
    const x = i * tw;
    const g = ctx.createLinearGradient(x, 0, x + tw, 0);
    g.addColorStop(0.0, '#8a5d14');
    g.addColorStop(0.35, '#ffe082');
    g.addColorStop(0.70, '#dfaa32');
    g.addColorStop(1.0, '#7c5110');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, tw + 0.5, 128);

    const bg = bctx.createLinearGradient(x, 0, x + tw, 0);
    bg.addColorStop(0.0, '#181818');
    bg.addColorStop(0.45, '#f5f5f5');
    bg.addColorStop(1.0, '#181818');
    bctx.fillStyle = bg;
    bctx.fillRect(x, 0, tw + 0.5, 128);
  }

  return {
    map: toTex(c, 2, 1, true),
    bumpMap: toTex(bc, 2, 1, false),
  };
}

// 4. FACHADA DO ARRANHA-CEU (Art-Deco pedra clara + janelas envidracadas em grelha + bumpMap)
export function createSkyscraperFacadeTextures(seed = 5050) {
  const [c, ctx] = makeCanvas(512, 1024);
  const [bc, bctx] = makeCanvas(512, 1024);
  const rand = mulberry32(seed);

  // Pedra calcarea urbana clara e limpa
  ctx.fillStyle = '#c8c3b8';
  ctx.fillRect(0, 0, 512, 1024);
  bctx.fillStyle = '#b8b8b8';
  bctx.fillRect(0, 0, 512, 1024);

  // Textura sutil de blocos de pedra
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 1024;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 250, 240, 0.14)' : 'rgba(92, 86, 76, 0.12)';
    ctx.fillRect(x, y, 16 + rand() * 44, 12 + rand() * 24);
  }

  // Pilares verticais Art-Deco em destaque
  const cols = 6;
  const rows = 16;
  const cw = 512 / cols;
  const rh = 1024 / rows;

  for (let col = 0; col < cols; col++) {
    const px = col * cw;
    // Pilar de pedra em alto-relevo
    const pg = ctx.createLinearGradient(px, 0, px + 16, 0);
    pg.addColorStop(0.0, '#dfd9ce');
    pg.addColorStop(0.6, '#c6bfb2');
    pg.addColorStop(1.0, '#9e9689');
    ctx.fillStyle = pg;
    ctx.fillRect(px, 0, 16, 1024);
    bctx.fillStyle = '#ebebeb';
    bctx.fillRect(px, 0, 16, 1024);

    for (let row = 0; row < rows; row++) {
      const wx = px + 18;
      const wy = row * rh + 10;
      const ww = cw - 22;
      const wh = rh - 22;

      // Viga horizontal entre andares
      ctx.fillStyle = '#b4ada0';
      ctx.fillRect(wx - 2, row * rh, ww + 4, 10);
      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(wx - 2, row * rh, ww + 4, 10);

      // Janela envidracada refletindo o ceu diurno
      const wg = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      const bright = rand();
      if (bright > 0.78) {
        wg.addColorStop(0.0, '#88b8de');
        wg.addColorStop(1.0, '#4f7ea6');
      } else if (bright > 0.35) {
        wg.addColorStop(0.0, '#5a82a8');
        wg.addColorStop(1.0, '#324e6e');
      } else {
        wg.addColorStop(0.0, '#3e5e80');
        wg.addColorStop(1.0, '#243952');
      }
      ctx.fillStyle = wg;
      ctx.fillRect(wx, wy, ww, wh);
      // Moldura metalica da janela
      ctx.strokeStyle = '#363d48';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
      // Divisoria interna
      ctx.beginPath();
      ctx.moveTo(wx + ww * 0.5, wy);
      ctx.lineTo(wx + ww * 0.5, wy + wh);
      ctx.stroke();

      // Rebaixo no bumpMap (janelas recuadas!)
      bctx.fillStyle = '#2c2c2c';
      bctx.fillRect(wx, wy, ww, wh);
    }
  }

  return {
    map: toTex(c, 1, 5, true),
    bumpMap: toTex(bc, 1, 5, false),
  };
}

// 4b. BASE DE PEDRA CALCARIA ART-DECO DO LOBBY (y=0..8m, zero parede lisa atras do Zeca!)
export function createLimestoneLobbyTextures(seed = 5151) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(seed);

  // Argamassa/rejunte escuro suave
  ctx.fillStyle = '#8b8375';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#282828';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * cw + off + 3;
      const by = r * rh + 3;
      const shade = (rand() - 0.5) * 20;
      const g = ctx.createLinearGradient(bx, by, bx, by + rh - 6);
      g.addColorStop(0.0, '#ddd6c8');
      g.addColorStop(0.55, '#cec5b4');
      g.addColorStop(1.0, '#bab09e');
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, cw - 6, rh - 6);

      ctx.fillStyle = shade > 0
        ? `rgba(255, 250, 238, ${(shade / 95).toFixed(3)})`
        : `rgba(68, 58, 46, ${(-shade / 95).toFixed(3)})`;
      ctx.fillRect(bx, by, cw - 6, rh - 6);

      // Granulacao sutil de pedra natural
      for (let k = 0; k < 18; k++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,244,0.16)' : 'rgba(84,74,60,0.14)';
        ctx.fillRect(bx + rand() * (cw - 8), by + rand() * (rh - 8), 4 + rand() * 8, 2 + rand() * 4);
      }

      bctx.fillStyle = shade > 0 ? '#dcdcdc' : '#c0c0c0';
      bctx.fillRect(bx, by, cw - 6, rh - 6);
    }
  }

  // Rodape arquitetonico de granito na base
  ctx.fillStyle = '#6f6c68';
  ctx.fillRect(0, 448, 512, 64);
  ctx.fillStyle = '#484542';
  ctx.fillRect(0, 444, 512, 6);
  bctx.fillStyle = '#f0f0f0';
  bctx.fillRect(0, 444, 512, 68);

  return {
    map: toTex(c, 2, 1, true),
    bumpMap: toTex(bc, 2, 1, false),
  };
}

// 5. RACHADURA RADIAL DE CONCRETO (Imaginacao do Zeca em S10!)
export function createSidewalkCrackTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(7331);
  ctx.clearRect(0, 0, 512, 512);

  // Cratera central escura
  const cg = ctx.createRadialGradient(256, 256, 6, 256, 256, 54);
  cg.addColorStop(0.0, 'rgba(20, 22, 26, 0.96)');
  cg.addColorStop(0.55, 'rgba(48, 46, 44, 0.85)');
  cg.addColorStop(1.0, 'rgba(80, 76, 70, 0.0)');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(256, 256, 54, 0, Math.PI * 2); ctx.fill();

  // 14 fissuras radiais irregulares com ramificacoes
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 14; i++) {
    const baseAng = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    let x = 256 + Math.cos(baseAng) * 14;
    let y = 256 + Math.sin(baseAng) * 14;
    const steps = 6 + Math.floor(rand() * 5);
    ctx.strokeStyle = '#181a1e';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 1; s <= steps; s++) {
      const a = baseAng + (rand() - 0.5) * 0.45;
      const dist = 22 + rand() * 24;
      x += Math.cos(a) * dist;
      y += Math.sin(a) * dist;
      ctx.lineWidth = Math.max(1.8, 7.0 - s * 0.8);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Aneis concentricos quebrados
  ctx.strokeStyle = 'rgba(28, 30, 36, 0.85)';
  ctx.lineWidth = 3.5;
  for (const r of [64, 118, 168]) {
    ctx.beginPath();
    for (let j = 0; j < 20; j++) {
      const a = (j / 20) * Math.PI * 2;
      const rr = r + (rand() - 0.5) * 18;
      if (j === 0) ctx.moveTo(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr);
      else ctx.lineTo(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.stroke();
  }

  return toTex(c, 1, 1, true);
}

// 6. ACO ESCOVADO + PLACA ESMALTADA UNICA (Mirante 380m no topo)
export function createBrushedSteelTextures(seed = 888) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(seed);

  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0.0, '#e2e7f0');
  g.addColorStop(0.5, '#c5ccd8');
  g.addColorStop(1.0, '#a3acb8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 480; i++) {
    const y = rand() * 512;
    const h = 1 + rand() * 2.2;
    const l = rand() > 0.5;
    ctx.fillStyle = l ? 'rgba(255,255,255,0.22)' : 'rgba(40,48,62,0.10)';
    ctx.fillRect(0, y, 512, h);
    bctx.fillStyle = l ? 'rgba(170,170,170,0.30)' : 'rgba(85,85,85,0.30)';
    bctx.fillRect(0, y, 512, h);
  }
  return {
    map: toTex(c, 1, 1, true),
    bumpMap: toTex(bc, 1, 1, false),
  };
}

export function createEnamelSignTexture(headerText, mainText, headerColor = '#1f5b8f', bodyBg = '#f7f3e9', mainColor = '#1b1d22') {
  const [c, ctx] = makeCanvas(512, 224);
  const rand = mulberry32(4444);

  ctx.fillStyle = '#24272e';
  ctx.fillRect(0, 0, 512, 224);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  roundRect(6, 6, 500, 212, 18);
  ctx.fillStyle = bodyBg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#1d2026';
  ctx.stroke();

  ctx.save();
  roundRect(14, 14, 484, 196, 12);
  ctx.clip();
  ctx.fillStyle = headerColor;
  ctx.fillRect(14, 14, 484, 96);
  ctx.fillStyle = '#1d2026';
  ctx.fillRect(14, 108, 484, 5);
  const sheen = ctx.createLinearGradient(0, 0, 512, 224);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.18)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(1.0, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(14, 14, 484, 196);
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(rand() * 512, rand() * 224, 14 + rand() * 28, 2);
  }
  ctx.restore();

  ctx.fillStyle = '#747a86';
  for (const [bx, by] of [[30, 30], [482, 30], [30, 194], [482, 194]]) {
    ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c3038'; ctx.lineWidth = 2; ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  const hdrSize = headerText.length > 10 ? 40 : 48;
  ctx.font = `800 ${hdrSize}px Poppins, sans-serif`;
  ctx.fillText(headerText, 256, 62);

  ctx.fillStyle = mainColor;
  ctx.font = '800 56px Poppins, sans-serif';
  ctx.fillText(mainText, 256, 162);

  return toTex(c, 1, 1);
}

// 7. GRAMA, COLINAS, ASFALTO + BUMP, CALCADA, CASCA + BUMP, FOLHAGEM + BUMP, FACHADAS
export function createGrassTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(101);
  ctx.fillStyle = '#75a337';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 480; i++) {
    const pick = rand();
    ctx.fillStyle =
      pick > 0.62 ? 'rgba(154, 198, 72, 0.30)'
        : pick > 0.28 ? 'rgba(104, 152, 46, 0.28)'
          : 'rgba(66, 108, 30, 0.24)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 12 + rand() * 36, 8 + rand() * 22, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 860; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(182, 218, 92, 0.48)' : 'rgba(60, 98, 28, 0.40)';
    ctx.lineWidth = 1.6 + rand() * 2.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 7, y - (7 + rand() * 14));
    ctx.stroke();
  }
  return toTex(c, 12, 12);
}

export function createHillTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  const rand = mulberry32(202);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#9bb875');
  g.addColorStop(0.55, '#86a962');
  g.addColorStop(1.0, '#6a9049');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(186, 208, 124, 0.22)' : 'rgba(84, 122, 54, 0.20)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 256, 20 + rand() * 44, 8 + rand() * 22, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(c, 3, 1);
}

export function createAsphaltTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(303);

  ctx.fillStyle = '#686e78';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  for (const lx of [125, 387]) {
    const wg = ctx.createLinearGradient(lx - 70, 0, lx + 70, 0);
    wg.addColorStop(0, 'rgba(138, 144, 154, 0)');
    wg.addColorStop(0.5, 'rgba(138, 144, 154, 0.24)');
    wg.addColorStop(1, 'rgba(138, 144, 154, 0)');
    ctx.fillStyle = wg;
    ctx.fillRect(lx - 70, 0, 140, 512);
  }
  for (let i = 0; i < 720; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 3 + rand() * 16;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(132, 138, 148, 0.16)' : 'rgba(66, 70, 78, 0.18)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    bctx.fillStyle = light ? 'rgba(170,170,170,0.22)' : 'rgba(90,90,90,0.22)';
    bctx.beginPath(); bctx.arc(x, y, r * 0.7, 0, Math.PI * 2); bctx.fill();
  }
  for (let i = 0; i < 2200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const light = rand() > 0.48;
    ctx.fillStyle = light ? 'rgba(218, 222, 228, 0.15)' : 'rgba(42, 46, 54, 0.16)';
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = light ? 'rgba(210,210,210,0.30)' : 'rgba(60,60,60,0.30)';
    bctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#e7b92a';
  ctx.fillRect(241, 0, 10, 512);
  ctx.fillRect(261, 0, 10, 512);
  ctx.fillStyle = 'rgba(246, 245, 238, 0.90)';
  ctx.fillRect(16, 0, 11, 512);
  ctx.fillRect(485, 0, 11, 512);

  return { map: toTex(c, 1, 9, true), bumpMap: toTex(bc, 1, 9, false) };
}

export function createSidewalkTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(404);
  ctx.fillStyle = '#d4cab9';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(244, 238, 226, 0.30)' : 'rgba(168, 158, 144, 0.22)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 8 + rand() * 26, 6 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(106, 98, 88, 0.42)';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 512; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
  for (let x = 0; x <= 512; x += 256) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
  return toTex(c, 2, 11);
}

export function createBarkTextures() {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(808);
  ctx.fillStyle = '#7c6a58';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 95; i++) {
    const x = (i / 95) * 512 + (rand() - 0.5) * 5;
    const w = 4 + rand() * 7;
    const dx1 = (rand() - 0.5) * 14;
    const dx2 = (rand() - 0.5) * 14;
    ctx.strokeStyle = '#483a2d'; ctx.lineWidth = w * 0.72;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + dx1, 170, x + dx2, 340, x, 512); ctx.stroke();
    bctx.strokeStyle = '#202020'; bctx.lineWidth = w * 0.75;
    bctx.beginPath(); bctx.moveTo(x, 0); bctx.bezierCurveTo(x + dx1, 170, x + dx2, 340, x, 512); bctx.stroke();
    ctx.strokeStyle = rand() > 0.4 ? '#9e8c78' : '#8b7966'; ctx.lineWidth = w * 0.55;
    ctx.beginPath(); ctx.moveTo(x + w * 0.55, 0); ctx.bezierCurveTo(x + dx1 + w * 0.55, 170, x + dx2 + w * 0.55, 340, x + w * 0.55, 512); ctx.stroke();
    bctx.strokeStyle = '#dcdcdc'; bctx.lineWidth = w * 0.55;
    bctx.beginPath(); bctx.moveTo(x + w * 0.55, 0); bctx.bezierCurveTo(x + dx1 + w * 0.55, 170, x + dx2 + w * 0.55, 340, x + w * 0.55, 512); bctx.stroke();
  }
  return { map: toTex(c, 2, 2, true), bumpMap: toTex(bc, 2, 2, false) };
}

export function createFoliageTextures() {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(909);
  ctx.fillStyle = '#4e7e23'; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#606060'; bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 820; i++) {
    const x = rand() * 512, y = rand() * 512, rx = 9 + rand() * 18, ry = 6 + rand() * 12, ang = rand() * Math.PI, pick = rand();
    ctx.fillStyle = pick > 0.72 ? '#98c443' : pick > 0.42 ? '#6ea12f' : pick > 0.16 ? '#4b7a20' : '#2c5012';
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2); ctx.fill();
    bctx.fillStyle = pick > 0.55 ? '#d8d8d8' : pick > 0.25 ? '#969696' : '#3a3a3a';
    bctx.beginPath(); bctx.ellipse(x, y, rx * 0.85, ry * 0.85, ang, 0, Math.PI * 2); bctx.fill();
  }
  return { map: toTex(c, 2, 2, true), bumpMap: toTex(bc, 2, 2, false) };
}

export function createFacadeTextures(wallHex, mortarHex, style = 'brick', seed = 2001) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(seed);
  ctx.fillStyle = wallHex; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#909090'; bctx.fillRect(0, 0, 512, 512);
  if (style === 'brick') {
    const rows = 16, cols = 8, rh = 512 / rows, cw = 512 / cols;
    ctx.fillStyle = mortarHex; ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#383838'; bctx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 2, by = r * rh + 2, shade = (rand() - 0.5) * 26;
        ctx.fillStyle = wallHex; ctx.fillRect(bx, by, cw - 4, rh - 4);
        ctx.fillStyle = shade > 0 ? `rgba(255,244,230,${(shade / 110).toFixed(3)})` : `rgba(42,24,18,${(-shade / 110).toFixed(3)})`;
        ctx.fillRect(bx, by, cw - 4, rh - 4);
        bctx.fillStyle = shade > 0 ? '#dcdcdc' : '#bcbcbc';
        bctx.fillRect(bx, by, cw - 4, rh - 4);
      }
    }
  } else if (style === 'clapboard') {
    const rows = 14, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const by = r * rh;
      const g = ctx.createLinearGradient(0, by, 0, by + rh);
      g.addColorStop(0, wallHex); g.addColorStop(0.86, wallHex); g.addColorStop(1, mortarHex);
      ctx.fillStyle = g; ctx.fillRect(0, by, 512, rh);
      const bg = bctx.createLinearGradient(0, by, 0, by + rh);
      bg.addColorStop(0, '#dadada'); bg.addColorStop(0.9, '#989898'); bg.addColorStop(1, '#303030');
      bctx.fillStyle = bg; bctx.fillRect(0, by, 512, rh);
    }
  } else {
    for (let i = 0; i < 480; i++) {
      const x = rand() * 512, y = rand() * 512, r = 10 + rand() * 32, l = rand() > 0.5;
      ctx.fillStyle = l ? 'rgba(255,252,244,0.16)' : 'rgba(92,78,62,0.12)';
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, rand() * Math.PI, 0, Math.PI * 2); ctx.fill();
      bctx.fillStyle = l ? 'rgba(180,180,180,0.22)' : 'rgba(90,90,90,0.22)';
      bctx.beginPath(); bctx.ellipse(x, y, r * 0.8, r * 0.6, rand() * Math.PI, 0, Math.PI * 2); bctx.fill();
    }
  }
  return { map: toTex(c, 2, 2, true), bumpMap: toTex(bc, 2, 2, false) };
}

export function createAwningTexture(stripeHex = '#c14448', creamHex = '#f4efe2') {
  const [c, ctx] = makeCanvas(256, 256);
  const sw = 256 / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeHex : creamHex;
    ctx.fillRect(i * sw, 0, sw, 256);
  }
  const g = ctx.createLinearGradient(0, 200, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g; ctx.fillRect(0, 200, 256, 56);
  return toTex(c, 1, 1);
}

export function createPaintedMetalTextures(baseHex = '#e03539', darkHex = '#a82024', seed = 777) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(seed);

  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0.0, '#ea4346');
  g.addColorStop(0.5, baseHex);
  g.addColorStop(1.0, '#c2272c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 260; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 28;
    const l = rand() > 0.45;
    ctx.fillStyle = l ? 'rgba(255, 165, 150, 0.14)' : 'rgba(130, 22, 26, 0.10)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = l ? 'rgba(148, 148, 148, 0.18)' : 'rgba(112, 112, 112, 0.18)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bctx.fill();
  }

  for (let i = 0; i < 140; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 14 + rand() * 44;
    const ang = (rand() - 0.5) * 0.3;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(255, 232, 220, 0.16)' : darkHex;
    ctx.lineWidth = 1.1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    bctx.strokeStyle = '#b4b4b4';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bctx.stroke();
  }

  return {
    map: toTex(c, 2, 2, true),
    bumpMap: toTex(bc, 2, 2, false),
  };
}

export function createPoleLetterTexture(letter = 'N') {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(letter === 'N' ? 11 : 22);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#eef2f8');
  g.addColorStop(0.5, '#d5dce6');
  g.addColorStop(1, '#bcc4d2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(30,36,48,0.08)';
    ctx.fillRect(0, rand() * 256, 256, 2);
  }
  ctx.strokeStyle = '#4c5464';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = '#14171f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 156px Poppins, sans-serif';
  ctx.fillText(letter, 128, 134);
  return toTex(c, 1, 1);
}

export function createHazardStripeTexture() {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#ebb824';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#181a20';
  for (let x = -128; x < 640; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x - 16, 128);
    ctx.lineTo(x - 48, 128);
    ctx.closePath();
    ctx.fill();
  }
  return toTex(c, 2, 1);
}

export function createWoodTexture(baseHex = '#cfa978', darkHex = '#936e42') {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(505);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) {
    const y = rand() * 512;
    ctx.strokeStyle = i % 3 === 0 ? darkHex : 'rgba(250, 238, 216, 0.34)';
    ctx.globalAlpha = 0.25 + rand() * 0.32;
    ctx.lineWidth = 2 + rand() * 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (rand() - 0.5) * 16, 340, y + (rand() - 0.5) * 16, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(72, 52, 30, 0.40)';
  ctx.lineWidth = 3;
  for (let y = 64; y < 512; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
  return toTex(c, 1, 1);
}

// textures.js - Texturas PBR pintadas (cor + relevo bumpMap) 100% deterministicas
// Calibradas nos 12 quadros reais de referencia em ../demo_01_palito_3d/refs/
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

// 1. CEU DIURNO NATURAL + NUVENS CUMULUS ESCULPIDAS (calibrado em ref_07..12)
export function createSkyDomeTexture() {
  const [c, ctx] = makeCanvas(2048, 1024);
  const rand = mulberry32(202601);

  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0.00, '#447bbd');
  g.addColorStop(0.18, '#5c93d0');
  g.addColorStop(0.35, '#7cb1e2');
  g.addColorStop(0.48, '#b9d5ee');
  g.addColorStop(0.55, '#e3ecf4');
  g.addColorStop(0.60, '#eef2f3');
  g.addColorStop(0.68, '#a4bc78');
  g.addColorStop(1.00, '#78a53c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  const sunGlow = ctx.createRadialGradient(1440, 235, 20, 1440, 235, 430);
  sunGlow.addColorStop(0.0, 'rgba(255, 252, 236, 0.56)');
  sunGlow.addColorStop(0.45, 'rgba(255, 248, 224, 0.20)');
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

  for (let i = 0; i < 20; i++) {
    drawCloud((i / 20) * 2048 + (rand() - 0.5) * 70, 220 + rand() * 215, 0.55 + rand() * 0.85, rand() > 0.5);
  }
  for (let i = 0; i < 16; i++) {
    drawCloud(rand() * 2048, 435 + rand() * 55, 0.35 + rand() * 0.42, rand() > 0.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

// 2. METAL INDUSTRIAL PINTADO ESMALTADO + RELEVO SUAVE (Heroi 3D: Superima gigante vermelho!)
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

  // Variacoes suaves de tinta automotiva/industrial pintada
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

// 3. ACO ESCOVADO + RELEVO (Polos N/S do superima, caixa de controle e lixeira)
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

  for (let i = 0; i < 500; i++) {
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

// 4. PLACA POLO N / S GRAVADA EM ACO ESCOVADO CLARO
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

// 5. FAIXA DE PERIGO AMARELA E PRETA (base industrial do superima)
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

// 6. PLACA OCTOGONAL DE TRANSITO "PARE" (face unica esmaltada, ref_10)
export function createStopSignTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#c82d32';
  ctx.fillRect(0, 0, 512, 512);
  // Borda branca octogonal
  const cx = 256, cy = 256, r = 236;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = '#f8f6f0';
  ctx.lineWidth = 22;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 132px Poppins, sans-serif';
  ctx.fillText('PARE', 256, 264);
  return toTex(c, 1, 1);
}

// 7. PLACA ESMALTADA DE FACE UNICA (calibrada em ref_10!)
export function createEnamelSignTexture(headerText, mainText, headerColor = '#c63b38', bodyBg = '#f7f3e9', mainColor = '#1b1d22') {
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
  for (let i = 0; i < 40; i++) {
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
  const hdrSize = headerText.length > 10 ? 42 : 50;
  ctx.font = `800 ${hdrSize}px Poppins, sans-serif`;
  ctx.fillText(headerText, 256, 62);

  ctx.fillStyle = mainColor;
  ctx.font = '800 58px Poppins, sans-serif';
  ctx.fillText(mainText, 256, 162);

  return toTex(c, 1, 1);
}

// 8. GRAMA, COLINAS, ASFALTO + BUMP, CALCADA, MADEIRA, CASCA + BUMP, FOLHAGEM + BUMP, FACHADAS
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
  for (let i = 0; i < 900; i++) {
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

export function createShopSignTexture(text, bg = '#27384c', fg = '#f8f2e2') {
  const [c, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#d6c39c'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 496, 80);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 44px Poppins, sans-serif'; ctx.fillText(text, 256, 50);
  return toTex(c, 1, 1);
}

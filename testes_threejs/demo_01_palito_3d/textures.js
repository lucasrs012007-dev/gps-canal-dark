// textures.js - Texturas pintadas 100% deterministicas (zero Math.random / Date.now)
// Paleta calibrada pela Secao 7 de guias-estilos/01-guia-palito-3d.md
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

export function createGrassTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(101);
  ctx.fillStyle = '#53a567';
  ctx.fillRect(0, 0, 512, 512);
  // Manchas pintadas de folhagem quente/fria
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 34;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(98, 184, 114, 0.28)' : 'rgba(56, 128, 76, 0.26)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.45 + rand() * 0.4), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pinceladas curtas de tufos de grama
  ctx.lineCap = 'round';
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 8 + rand() * 14;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(130, 208, 128, 0.45)' : 'rgba(42, 102, 60, 0.42)';
    ctx.lineWidth = 2 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 8, y - len);
    ctx.stroke();
  }
  return toTex(c, 10, 10);
}

export function createHillTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  const rand = mulberry32(202);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#69b88e');
  g.addColorStop(0.55, '#61ab85');
  g.addColorStop(1, '#4b926e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 240; i++) {
    const x = rand() * 512;
    const y = rand() * 256;
    const rx = 18 + rand() * 44;
    const ry = 8 + rand() * 20;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 204, 158, 0.22)' : 'rgba(58, 120, 88, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(c, 3, 1);
}

export function createAsphaltTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(303);
  ctx.fillStyle = '#434b59';
  ctx.fillRect(0, 0, 512, 512);
  // Manchas sutis de asfalto pintado
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 3 + rand() * 18;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(88, 97, 114, 0.20)' : 'rgba(34, 38, 48, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Granulado fino
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(210, 215, 224, 0.12)' : 'rgba(18, 22, 28, 0.18)';
    ctx.fillRect(x, y, 2.5, 2.5);
  }
  // Faixa dupla amarela quente no centro (ao longo do eixo V)
  ctx.fillStyle = '#eab308';
  ctx.fillRect(241, 0, 11, 512);
  ctx.fillRect(260, 0, 11, 512);
  // Linhas brancas de borda
  ctx.fillStyle = 'rgba(248, 246, 240, 0.85)';
  ctx.fillRect(16, 0, 10, 512);
  ctx.fillRect(486, 0, 10, 512);
  return toTex(c, 1, 8);
}

export function createSidewalkTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(404);
  ctx.fillStyle = '#c8beae';
  ctx.fillRect(0, 0, 512, 512);
  // Manchas de concreto/pedra pintada
  for (let i = 0; i < 380; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 8 + rand() * 28;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(232, 224, 210, 0.30)' : 'rgba(155, 144, 130, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Juntas de placas de calcada
  ctx.strokeStyle = 'rgba(84, 76, 68, 0.45)';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  return toTex(c, 2, 10);
}

export function createWoodTexture(baseHex = '#d6c8ab', darkHex = '#a8926e') {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(505);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  // Veios de madeira pintada
  for (let i = 0; i < 95; i++) {
    const y = rand() * 512;
    ctx.strokeStyle = i % 3 === 0 ? darkHex : 'rgba(246, 238, 220, 0.38)';
    ctx.globalAlpha = 0.22 + rand() * 0.32;
    ctx.lineWidth = 2 + rand() * 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (rand() - 0.5) * 18, 340, y + (rand() - 0.5) * 18, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Ripas horizontais com linha sutil
  ctx.strokeStyle = 'rgba(72, 56, 38, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  return toTex(c, 2, 2);
}

export function createFireHoseDeckTexture() {
  // Mangueira de incendio achatada + ripas (material real da Nutty Narrows Bridge de 1963)
  const [c, ctx] = makeCanvas(512, 256);
  const rand = mulberry32(606);
  ctx.fillStyle = '#d6c8ab';
  ctx.fillRect(0, 0, 512, 256);
  // Trama tecida de lona de mangueira
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(165, 146, 114, 0.26)' : 'rgba(245, 236, 218, 0.22)';
    ctx.fillRect(0, y, 512, 4);
  }
  for (let x = 0; x < 512; x += 12) {
    ctx.fillStyle = 'rgba(130, 112, 86, 0.16)';
    ctx.fillRect(x, 0, 3, 256);
  }
  // Duas faixas vermelhas classicas de mangueira de incendio nas bordas
  ctx.fillStyle = '#b44245';
  ctx.fillRect(0, 14, 512, 16);
  ctx.fillRect(0, 226, 512, 16);
  // Manchas suaves de desgaste
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = 'rgba(110, 94, 72, 0.16)';
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 256, 6 + rand() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(c, 4, 1);
}

export function createAluminumTexture() {
  // Tubo de aluminio/bronze cinza (#747482) com textura escovada e rebites
  const [c, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(707);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#9698a6');
  g.addColorStop(0.5, '#747482');
  g.addColorStop(1, '#5d5f6e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(20,24,34,0.12)';
    ctx.fillRect(0, rand() * 256, 256, 1 + rand() * 2.5);
  }
  // Rebites discretos
  ctx.fillStyle = '#474a58';
  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  return toTex(c, 1, 2);
}

export function createBarkTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  const rand = mulberry32(808);
  ctx.fillStyle = '#6b4d38';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 140; i++) {
    const x = rand() * 256;
    ctx.strokeStyle = rand() > 0.5 ? '#4a3324' : '#8a674d';
    ctx.lineWidth = 3 + rand() * 7;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 16, 170, x + (rand() - 0.5) * 16, 340, x, 512);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return toTex(c, 1, 2);
}

export function createFoliageTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(909);
  ctx.fillStyle = '#3f8c54';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 550; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 24;
    const pick = rand();
    ctx.fillStyle = pick > 0.65 ? '#5cb86e' : pick > 0.3 ? '#489e5d' : '#2d6e40';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(c, 2, 2);
}

export function createBuildingTexture(wallHex, accentHex, seed = 1111) {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(seed);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);
  // Manchas de reboco/pedra pintada
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(40,28,24,0.12)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 12 + rand() * 34, 8 + rand() * 20, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faixas arquitetonicas e janelas estilizadas
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillRect(0, 240, 512, 18);
  for (let row = 0; row < 2; row++) {
    const wy = row === 0 ? 74 : 292;
    for (let col = 0; col < 3; col++) {
      const wx = 44 + col * 156;
      ctx.fillStyle = '#1c2544';
      ctx.fillRect(wx, wy, 96, 126);
      ctx.fillStyle = '#628dc0';
      ctx.fillRect(wx + 8, wy + 8, 80, 110);
      // Reflexo diagonal suave
      ctx.fillStyle = 'rgba(252, 249, 245, 0.25)';
      ctx.beginPath();
      ctx.moveTo(wx + 8, wy + 8);
      ctx.lineTo(wx + 52, wy + 8);
      ctx.lineTo(wx + 8, wy + 72);
      ctx.closePath();
      ctx.fill();
      // Moldura
      ctx.strokeStyle = '#fcf9f5';
      ctx.lineWidth = 6;
      ctx.strokeRect(wx, wy, 96, 126);
      ctx.beginPath();
      ctx.moveTo(wx + 48, wy); ctx.lineTo(wx + 48, wy + 126);
      ctx.moveTo(wx, wy + 63); ctx.lineTo(wx + 96, wy + 63);
      ctx.stroke();
    }
  }
  return toTex(c, 1, 1);
}

export function createSkyDomeTexture() {
  // Secao 7: Ceu topo #144bb4 a #2661b9, Ceu meio #2f7cd7 a #3f91dd + nuvens brancas nitidas
  const [c, ctx] = makeCanvas(2048, 1024);
  const rand = mulberry32(1963);
  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0.0, '#144bb4');
  g.addColorStop(0.24, '#2661b9');
  g.addColorStop(0.42, '#2f7cd7');
  g.addColorStop(0.54, '#3f91dd');
  g.addColorStop(0.62, '#87c5ec');
  g.addColorStop(1.0, '#53a567');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  // Nuvens brancas pequenas de contorno nitido espalhadas na faixa superior do horizonte
  for (let i = 0; i < 24; i++) {
    const cx = (i / 24) * 2048 + (rand() - 0.5) * 65;
    const cy = 220 + rand() * 190;
    const sc = 0.65 + rand() * 0.75;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc * 0.72);
    // Sombra suave na base da nuvem
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.ellipse(0, 14, 72, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Corpo branco nitido
    ctx.fillStyle = '#fcf9f5';
    const puffs = [[-46, 2, 28], [-16, -12, 36], [22, -10, 34], [52, 4, 24], [0, 8, 34]];
    ctx.beginPath();
    for (const [px, py, pr] of puffs) {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function createPlaqueTexture(line1, line2, bg = '#d6c8ab', border = '#060501') {
  const [c, ctx] = makeCanvas(512, 160);
  const rand = mulberry32(4444);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = 'rgba(130, 106, 76, 0.25)';
    ctx.lineWidth = 3;
    const y = rand() * 160;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#060501';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (line2) {
    ctx.font = '800 54px Poppins, sans-serif';
    ctx.fillText(line1, 256, 58);
    ctx.fillStyle = '#b44245';
    ctx.font = '800 44px Poppins, sans-serif';
    ctx.fillText(line2, 256, 114);
  } else {
    ctx.font = '800 58px Poppins, sans-serif';
    ctx.fillText(line1, 256, 82);
  }
  return toTex(c, 1, 1);
}

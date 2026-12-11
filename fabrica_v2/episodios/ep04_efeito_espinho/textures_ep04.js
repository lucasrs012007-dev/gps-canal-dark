/**
 * textures_ep04.js - Texturas PBR pintadas diurnas 100% deterministicas (mulberry32)
 * calibradas no estilo 99% Ricks Clips (ceu azul claro, predios coloridos turquesa,
 * terracota e arranha-ceus claros, calcada ensolarada, placas PARE e painel digital).
 *
 * Determinismo absoluto via PRNG mulberry32; zero parede escura chapada.
 */

import * as THREE from 'three';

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

/** Ceu azul claro diurno ensolarado com nuvens cumulus macias. */
export function createDaylightSkyTexture() {
  const [c, ctx] = makeCanvas(2048, 1024);
  const rand = mulberry32(40401);

  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0.00, '#3D7FD1');
  g.addColorStop(0.18, '#62A3E5');
  g.addColorStop(0.36, '#90C4F2');
  g.addColorStop(0.49, '#C7E2FA');
  g.addColorStop(0.56, '#E6F0F8');
  g.addColorStop(0.62, '#DFDBD2');
  g.addColorStop(1.00, '#96A0A8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  // Halo solar suave no quadrante superior direito
  const sun = ctx.createRadialGradient(1480, 220, 24, 1480, 220, 440);
  sun.addColorStop(0.0, 'rgba(255, 253, 240, 0.72)');
  sun.addColorStop(0.45, 'rgba(255, 250, 230, 0.22)');
  sun.addColorStop(1.0, 'rgba(255, 250, 230, 0.0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 2048, 620);

  function drawCloud(cx, cy, sc) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc * 0.56);
    const lobes = [
      [-110, 14, 48], [-55, -10, 66], [0, -24, 78],
      [62, -8, 60], [112, 16, 44], [-24, 20, 56], [36, 18, 52],
    ];
    ctx.fillStyle = 'rgba(176, 202, 228, 0.45)';
    ctx.beginPath();
    for (const [lx, ly, lr] of lobes) {
      ctx.moveTo(lx + lr, ly + 12);
      ctx.arc(lx, ly + 12, lr * 0.96, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    for (const [lx, ly, lr] of lobes) {
      ctx.moveTo(lx + lr * 0.92, ly);
      ctx.arc(lx, ly, lr * 0.92, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 16; i++) {
    const cx = (i / 16) * 2048 + (rand() - 0.5) * 80;
    const cy = 200 + rand() * 195;
    const sc = 0.50 + rand() * 0.75;
    drawCloud(cx, cy, sc);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

/** Asfalto diurno cinza medio claro (#747981) com granulado fino (nunca preto). */
export function createCityAsphaltTextures(rx = 1, ry = 12) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(40402);

  ctx.fillStyle = '#757A82';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Faixas sutis de desgaste de pneus
  for (const lx of [108, 210, 302, 404]) {
    const g = ctx.createLinearGradient(lx - 26, 0, lx + 26, 0);
    g.addColorStop(0.0, 'rgba(92, 97, 106, 0.0)');
    g.addColorStop(0.5, 'rgba(92, 97, 106, 0.16)');
    g.addColorStop(1.0, 'rgba(92, 97, 106, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 26, 0, 52, 512);
  }

  // Granulado mineral deterministico
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const s = 1 + rand() * 2.2;
    const light = rand() > 0.48;
    ctx.fillStyle = light ? 'rgba(220, 224, 232, 0.16)' : 'rgba(54, 58, 66, 0.18)';
    ctx.fillRect(x, y, s, s);
    bctx.fillStyle = light ? '#9c9c9c' : '#646464';
    bctx.fillRect(x, y, s, s);
  }

  return {
    map: toTex(c, rx, ry, true),
    bumpMap: toTex(bc, rx, ry, false),
  };
}

/** Calcada clara ensolarada com juntas de concreto limpas. */
export function createSidewalkTextures(rx = 2, ry = 18) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(40403);

  ctx.fillStyle = '#D1CBC0';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1 + rand() * 3.0;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(248, 245, 236, 0.20)' : 'rgba(135, 128, 116, 0.18)';
    ctx.fillRect(x, y, r, r);
  }

  ctx.strokeStyle = '#A8A194';
  ctx.lineWidth = 4;
  bctx.strokeStyle = '#404040';
  bctx.lineWidth = 5;
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(512, y); bctx.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, 512); bctx.stroke();
  }

  return {
    map: toTex(c, rx, ry, true),
    bumpMap: toTex(bc, rx, ry, false),
  };
}

/**
 * Fachadas coloridas de cidade ensolarada no padrao Ricks Clips:
 * 'teal' (verde-turquesa com frisos brancos), 'terracotta' (terracota vibrante),
 * 'cream' (bege comercial claro) e 'skyscraper' (arranha-ceu claro de vidro/aco).
 */
export function createBuildingFacadeTexture(style = 'teal', cols = 4, rows = 4, seed = 1) {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(40410 + seed * 31);

  const palettes = {
    teal: {
      wall: '#1E9C76',
      wallShade: '#178362',
      trim: '#F6F4EE',
      glassTop: '#31546E',
      glassBot: '#1E3447',
      mullion: '#EAF1F5',
      brick: false,
    },
    terracotta: {
      wall: '#CA5B3F',
      wallShade: '#B64C32',
      trim: '#F7F4EC',
      glassTop: '#385A74',
      glassBot: '#21364A',
      mullion: '#F4F1EA',
      brick: true,
    },
    cream: {
      wall: '#E8DCC8',
      wallShade: '#D7C8AE',
      trim: '#FAF8F3',
      glassTop: '#4A7396',
      glassBot: '#2A4763',
      mullion: '#FFFFFF',
      brick: false,
    },
    skyscraper: {
      wall: '#CFDCEB',
      wallShade: '#B9CBE0',
      trim: '#EEF4FA',
      glassTop: '#7FB2DE',
      glassBot: '#4E7FAD',
      mullion: '#E2ECF6',
      brick: false,
    },
  };

  const p = palettes[style] || palettes.teal;
  ctx.fillStyle = p.wall;
  ctx.fillRect(0, 0, 512, 512);

  // Textura sutil ensolarada (nunca escura)
  if (p.brick) {
    const bh = 16;
    const bw = 36;
    for (let y = 0; y < 512; y += bh) {
      const off = ((y / bh) % 2) * (bw * 0.5);
      for (let x = -bw; x < 512 + bw; x += bw) {
        const shade = rand();
        ctx.fillStyle = shade > 0.65 ? 'rgba(235, 130, 96, 0.24)' : shade > 0.3 ? 'rgba(175, 66, 40, 0.16)' : 'rgba(255, 226, 200, 0.10)';
        ctx.fillRect(x + off + 1, y + 1, bw - 2, bh - 2);
      }
      ctx.fillStyle = 'rgba(244, 232, 218, 0.20)';
      ctx.fillRect(0, y, 512, 1.5);
    }
  } else {
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(20, 40, 60, 0.05)';
      ctx.fillRect(rand() * 512, rand() * 512, 16 + rand() * 44, 6 + rand() * 18);
    }
  }

  // Cornija branca superior e faixas arquitetonicas horizontais
  ctx.fillStyle = p.trim;
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillStyle = p.wallShade;
  ctx.fillRect(0, 22, 512, 6);

  const cellW = 512 / cols;
  const cellH = (512 - 36) / rows;

  for (let r = 0; r < rows; r++) {
    const ry = 32 + r * cellH;
    // Friso branco leve entre andares
    ctx.fillStyle = p.trim;
    ctx.fillRect(0, ry - 4, 512, style === 'skyscraper' ? 6 : 8);

    for (let col = 0; col < cols; col++) {
      const cx = col * cellW;
      const padX = style === 'skyscraper' ? cellW * 0.09 : cellW * 0.18;
      const padY = style === 'skyscraper' ? cellH * 0.12 : cellH * 0.17;
      const wx = cx + padX;
      const wy = ry + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2;

      // Moldura branca nitida da janela
      ctx.fillStyle = p.trim;
      ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 12);

      // Vidro com degrade reflexivo de ceu
      const gg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      gg.addColorStop(0.0, p.glassTop);
      gg.addColorStop(1.0, p.glassBot);
      ctx.fillStyle = gg;
      ctx.fillRect(wx, wy, ww, wh);

      // Reflexo diagonal claro no vidro
      ctx.fillStyle = 'rgba(220, 240, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(wx + ww * 0.12, wy);
      ctx.lineTo(wx + ww * 0.44, wy);
      ctx.lineTo(wx + ww * 0.16, wy + wh);
      ctx.lineTo(wx, wy + wh);
      ctx.closePath();
      ctx.fill();

      // Divisoria interna branca da janela
      ctx.fillStyle = p.mullion;
      ctx.fillRect(wx, wy + wh * 0.48, ww, 4);
      if (style !== 'skyscraper') {
        ctx.fillRect(wx + ww * 0.48, wy, 3, wh);
      }

      // Peitoril branco saliente
      ctx.fillStyle = p.trim;
      ctx.fillRect(wx - 8, wy + wh + 2, ww + 16, 7);
    }
  }

  return toTex(c, 1, 1, true);
}

/** Placa octogonal brasileira vermelha PARE de alta nitidez. */
export function createPareSignTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  function drawOctagon(cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + Math.PI / 8;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  // Fundo vermelho + borda branca + contorno externo limpo
  drawOctagon(256, 256, 242);
  ctx.fillStyle = '#D9222C';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#9C151D';
  ctx.stroke();

  drawOctagon(256, 256, 222);
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 132px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PARE', 256, 266);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Placa complementar amarela abaixo das placas PARE (humor visual BR). */
export function createWarningSubSignTexture(line1 = 'POR FAVOR', line2 = 'FREIE AQUI') {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#F7CA24';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#14161A';
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = '#14161A';
  ctx.font = '800 72px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 256, 94);
  ctx.font = '700 54px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText(line2, 256, 178);

  return toTex(c, 1, 1, true);
}

/** Cavalete / barreira listrada de fiscalizacao de transito brasileira. */
export function createBarricadeTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#F6F4EE';
  ctx.fillRect(0, 0, 512, 256);

  // Faixa superior de texto
  ctx.fillStyle = '#1E3C72';
  ctx.fillRect(0, 0, 512, 118);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 102);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BLITZ DO CINTO', 256, 62);

  // Listras diagonais vermelhas e brancas na base
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 126, 512, 130);
  ctx.clip();
  ctx.fillStyle = '#F6F4EE';
  ctx.fillRect(0, 126, 512, 130);
  ctx.fillStyle = '#D9242E';
  for (let x = -160; x < 640; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 256);
    ctx.lineTo(x + 32, 256);
    ctx.lineTo(x + 92, 126);
    ctx.lineTo(x + 60, 126);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return toTex(c, 1, 1, true);
}

/** Painel digital do interior do carro (velocimetro + alerta + mapa). */
export function createDashboardScreenTexture(speedLabel = '78', accent = '#3CE5FF', modeLabel = 'CIDADE') {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#0B1320';
  ctx.fillRect(0, 0, 512, 256);

  // Borda interna sutil
  ctx.strokeStyle = '#2A405E';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 244);

  // Arco do conta-giros
  ctx.strokeStyle = '#1E3148';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(134, 146, 78, Math.PI * 0.80, Math.PI * 2.20);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(134, 146, 78, Math.PI * 0.80, Math.PI * 1.72);
  ctx.stroke();

  // Velocidade grande
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 66px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(speedLabel, 134, 142);
  ctx.fillStyle = '#8FA8C8';
  ctx.font = '700 22px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText('km/h', 134, 190);

  // Mini mapa GPS a direita
  ctx.fillStyle = '#122236';
  ctx.fillRect(252, 28, 232, 200);
  ctx.strokeStyle = '#2A476B';
  ctx.lineWidth = 4;
  ctx.strokeRect(252, 28, 232, 200);

  ctx.strokeStyle = '#335980';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(270, 170); ctx.lineTo(465, 170);
  ctx.moveTo(356, 36); ctx.lineTo(356, 220);
  ctx.stroke();

  // Rota ativa azul-ciano
  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(356, 212); ctx.lineTo(356, 98); ctx.lineTo(440, 98);
  ctx.stroke();

  // Seta do carro no GPS
  ctx.fillStyle = '#F4B732';
  ctx.beginPath();
  ctx.moveTo(356, 128);
  ctx.lineTo(370, 158);
  ctx.lineTo(356, 150);
  ctx.lineTo(342, 158);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#DCE9F8';
  ctx.font = '700 22px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(modeLabel, 266, 54);

  return toTex(c, 1, 1, true);
}

/** Textura de brilho estelar 4 pontas para a ponta do espinho de aco. */
export function createGlintTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 92);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.25, 'rgba(210, 240, 255, 0.85)');
  g.addColorStop(0.55, 'rgba(130, 205, 255, 0.25)');
  g.addColorStop(1.0, 'rgba(130, 205, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Raios estelares 4 pontas nitidos
  ctx.fillStyle = '#FFFFFF';
  for (const rot of [0, Math.PI * 0.5]) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.quadraticCurveTo(10, -10, 118, 0);
    ctx.quadraticCurveTo(10, 10, 0, 118);
    ctx.quadraticCurveTo(-10, 10, -118, 0);
    ctx.quadraticCurveTo(-10, -10, 0, -118);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return toTex(c, 1, 1, true);
}

/** Textura de toldo listrado colorido para fachada comercial. */
export function createAwningTexture(stripeA = '#198766', stripeB = '#F6F4EE') {
  const [c, ctx] = makeCanvas(512, 256);
  const n = 8;
  const sw = 512 / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * sw, 0, sw, 256);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(0, 224, 512, 32);
  return toTex(c, 1, 1, true);
}

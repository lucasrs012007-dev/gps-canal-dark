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

/** Painel digital do interior do carro (mostradores acesos, velocimetro e GPS brilhante). */
export function createDashboardScreenTexture(speedLabel = '78', accent = '#42EEFF', modeLabel = 'CIDADE') {
  const [c, ctx] = makeCanvas(512, 256);
  // Fundo azul-ardosia iluminado (nunca preto chapado)
  const bg = ctx.createLinearGradient(0, 0, 512, 256);
  bg.addColorStop(0.0, '#16263D');
  bg.addColorStop(1.0, '#101C2E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // Moldura prateada iluminada
  ctx.strokeStyle = '#6A8CB5';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 500, 244);

  // Halo luminoso suave sob o velocimetro
  const glow = ctx.createRadialGradient(134, 142, 10, 134, 142, 102);
  glow.addColorStop(0.0, 'rgba(66, 238, 255, 0.24)');
  glow.addColorStop(1.0, 'rgba(66, 238, 255, 0.0)');
  ctx.fillStyle = glow;
  ctx.fillRect(20, 20, 228, 220);

  // Arco do conta-giros + marcacoes acesas
  ctx.strokeStyle = '#2B4666';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(134, 146, 78, Math.PI * 0.80, Math.PI * 2.20);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(134, 146, 78, Math.PI * 0.80, Math.PI * 1.82);
  ctx.stroke();

  // Tracos luminosos do mostrador
  ctx.strokeStyle = '#E8F6FF';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 8; i++) {
    const ang = Math.PI * (0.80 + (i / 8) * 1.40);
    ctx.beginPath();
    ctx.moveTo(134 + Math.cos(ang) * 62, 146 + Math.sin(ang) * 62);
    ctx.lineTo(134 + Math.cos(ang) * 72, 146 + Math.sin(ang) * 72);
    ctx.stroke();
  }

  // Velocidade grande de alto contraste
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 68px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(speedLabel, 134, 138);
  ctx.fillStyle = '#B8D4F0';
  ctx.font = '700 22px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText('km/h', 134, 186);

  // Indicador de marcha D + barra de combustivel acesa
  ctx.fillStyle = '#22D68A';
  ctx.font = '800 26px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText('D', 52, 54);
  ctx.fillStyle = '#F7CA24';
  ctx.fillRect(178, 42, 46, 14);
  ctx.strokeStyle = '#DCE9F8';
  ctx.lineWidth = 3;
  ctx.strokeRect(178, 42, 56, 14);

  // Mini mapa GPS luminoso a direita
  ctx.fillStyle = '#19314D';
  ctx.fillRect(252, 26, 234, 204);
  ctx.strokeStyle = '#4B74A0';
  ctx.lineWidth = 5;
  ctx.strokeRect(252, 26, 234, 204);

  ctx.strokeStyle = '#4674A3';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(268, 172); ctx.lineTo(470, 172);
  ctx.moveTo(356, 34); ctx.lineTo(356, 222);
  ctx.stroke();

  // Rota ativa brilhante
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(356, 214); ctx.lineTo(356, 98); ctx.lineTo(446, 98);
  ctx.stroke();

  // Seta do carro no GPS
  ctx.fillStyle = '#FFD53D';
  ctx.beginPath();
  ctx.moveTo(356, 126);
  ctx.lineTo(372, 158);
  ctx.lineTo(356, 150);
  ctx.lineTo(340, 158);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 22px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(modeLabel, 266, 54);

  return toTex(c, 1, 1, true);
}

/** Faixa de mostradores secundarios iluminados no console (ar-condicionado, botoes e alerta). */
export function createConsoleControlsTexture(accent = '#42EEFF') {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#2B3545';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#7E90A8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 120);

  // 2 mostradores giratorios de temperatura acesos
  for (const [cx, lbl] of [[92, '21C'], [420, 'AUTO']]) {
    ctx.fillStyle = '#182230';
    ctx.beginPath(); ctx.arc(cx, 64, 40, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, 64, 40, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px Poppins, "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, cx, 66);
  }

  // Botoes retroiluminados no centro + triangulo de alerta
  const btnColors = ['#42EEFF', '#52F29B', '#F7CA24', '#FF5544'];
  for (let i = 0; i < btnColors.length; i++) {
    const bx = 166 + i * 48;
    ctx.fillStyle = '#182230';
    ctx.fillRect(bx, 38, 36, 52);
    ctx.strokeStyle = btnColors[i];
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, 38, 36, 52);
    ctx.fillStyle = btnColors[i];
    ctx.fillRect(bx + 8, 58, 20, 12);
  }

  return toTex(c, 1, 1, true);
}

/** Textura de brilho estelar 4 pontas de alto impacto para a ponta do espinho de aco. */
export function createGlintTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 114);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.28, 'rgba(225, 246, 255, 0.94)');
  g.addColorStop(0.58, 'rgba(135, 212, 255, 0.36)');
  g.addColorStop(1.0, 'rgba(135, 212, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Raios estelares principais (4 pontas longas) + diagonais curtas para brilho metalico nitido
  ctx.fillStyle = '#FFFFFF';
  for (const [rot, len, wid] of [
    [0, 124, 13],
    [Math.PI * 0.5, 124, 13],
    [Math.PI * 0.25, 68, 7],
    [-Math.PI * 0.25, 68, 7],
  ]) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.quadraticCurveTo(wid, -wid, len, 0);
    ctx.quadraticCurveTo(wid, wid, 0, len);
    ctx.quadraticCurveTo(-wid, wid, -len, 0);
    ctx.quadraticCurveTo(-wid, -wid, 0, -len);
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

/**
 * Textura de aco metalico usinado de alto contraste para o espinho do volante (Q2):
 * cinza-aco escuro na sombra, corpo metalico medio, faixa nitida de brilho especular branco
 * ao longo da aresta superior e aneis sutis de torneamento na base conica.
 */
export function createSteelSpikeTexture() {
  const [c, ctx] = makeCanvas(512, 512);

  // Gradiente circunferencial (U) de alto contraste: sombra grafite + aco medio + brilho branco nitido
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.00, '#3D4858');
  grad.addColorStop(0.14, '#6A7A90');
  grad.addColorStop(0.24, '#B8C8DC');
  grad.addColorStop(0.31, '#FFFFFF');
  grad.addColorStop(0.36, '#E4EFFB');
  grad.addColorStop(0.45, '#68788E');
  grad.addColorStop(0.58, '#2D3644');
  grad.addColorStop(0.74, '#4F5D70');
  grad.addColorStop(0.84, '#A8BAD0');
  grad.addColorStop(0.90, '#6B7B90');
  grad.addColorStop(1.00, '#3D4858');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Gradiente longitudinal (V): base mais escura/pesada afinando para ponta polida afiada
  const vGrad = ctx.createLinearGradient(0, 512, 0, 0);
  vGrad.addColorStop(0.00, 'rgba(18, 24, 34, 0.42)');
  vGrad.addColorStop(0.22, 'rgba(26, 34, 46, 0.14)');
  vGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.04)');
  vGrad.addColorStop(1.00, 'rgba(240, 248, 255, 0.28)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Sulcos sutis de usinagem na base conica do espinho
  for (let y = 350; y < 500; y += 16) {
    ctx.fillStyle = 'rgba(16, 22, 30, 0.24)';
    ctx.fillRect(0, y, 512, 3);
    ctx.fillStyle = 'rgba(235, 244, 255, 0.20)';
    ctx.fillRect(0, y + 3, 512, 2);
  }

  // Risco especular super nitido ao longo de toda a lamina
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(150, 0, 14, 512);

  const tex = toTex(c, 1, 1, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Sombra de contato escura bem marcada colada embaixo de cada carro 3D no asfalto. */
export function createCarShadowTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);

  // Penumbra externa suave
  ctx.save();
  ctx.translate(128, 256);
  ctx.scale(1.0, 2.05);
  const outer = ctx.createRadialGradient(0, 0, 44, 0, 0, 118);
  outer.addColorStop(0.0, 'rgba(8, 12, 20, 0.80)');
  outer.addColorStop(0.62, 'rgba(8, 12, 20, 0.56)');
  outer.addColorStop(0.84, 'rgba(8, 12, 20, 0.18)');
  outer.addColorStop(1.0, 'rgba(8, 12, 20, 0.0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Nucleo denso de oclusao de chassi sob as 4 rodas
  ctx.fillStyle = 'rgba(6, 9, 16, 0.52)';
  ctx.beginPath();
  ctx.roundRect(42, 46, 172, 420, 44);
  ctx.fill();

  return toTex(c, 1, 1, true);
}

/** Marcas duplas de freada no asfalto (Cena 2A - trafego caotico sem colisao acidental). */
export function createSkidMarkTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  for (const x of [76, 180]) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, 'rgba(22, 24, 28, 0.0)');
    g.addColorStop(0.25, 'rgba(22, 24, 28, 0.42)');
    g.addColorStop(0.82, 'rgba(22, 24, 28, 0.50)');
    g.addColorStop(1.0, 'rgba(22, 24, 28, 0.0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 14, 24);
    ctx.quadraticCurveTo(x + 12, 260, x, 488);
    ctx.stroke();
  }
  return toTex(c, 1, 1, true);
}

/** Ceu noturno azul profundo com brilho lunar frio e estrelas (Ato 4 - virada noturna). */
export function createNightSkyTexture() {
  const [c, ctx] = makeCanvas(2048, 1024);
  const rand = mulberry32(40481);

  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0.00, '#050B1C');
  g.addColorStop(0.26, '#0B1836');
  g.addColorStop(0.50, '#132852');
  g.addColorStop(0.62, '#1A3463');
  g.addColorStop(1.00, '#0A1326');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  // Halo lunar azulado frio
  const moon = ctx.createRadialGradient(1320, 210, 12, 1320, 210, 280);
  moon.addColorStop(0.0, 'rgba(215, 236, 255, 0.90)');
  moon.addColorStop(0.22, 'rgba(130, 185, 255, 0.36)');
  moon.addColorStop(1.0, 'rgba(70, 130, 220, 0.0)');
  ctx.fillStyle = moon;
  ctx.fillRect(980, 0, 680, 520);

  // Estrelas nitidas deterministicas
  for (let i = 0; i < 240; i++) {
    const sx = rand() * 2048;
    const sy = rand() * 440;
    const sr = 0.9 + rand() * 1.9;
    ctx.fillStyle = `rgba(220, 238, 255, ${(0.35 + rand() * 0.65).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

/** Fachada noturna azul-marinho com algumas janelas amarelas acesas (Ato 4). */
export function createNightBuildingTexture(cols = 4, rows = 5, seed = 1) {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(40485 + seed * 41);

  ctx.fillStyle = seed % 2 === 0 ? '#18243A' : '#1E2A42';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#2B3A58';
  ctx.fillRect(0, 0, 512, 20);

  const cw = 512 / cols;
  const ch = (512 - 30) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + cw * 0.2;
      const wy = 30 + r * ch + ch * 0.18;
      const ww = cw * 0.6;
      const wh = ch * 0.62;
      const lit = rand() > 0.70;
      ctx.fillStyle = lit ? '#FFDA7A' : '#0E1729';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.strokeStyle = '#334668';
      ctx.lineWidth = 4;
      ctx.strokeRect(wx, wy, ww, wh);
    }
  }
  return toTex(c, 1, 1, true);
}

/** Faixa esportiva lateral para os taxis com freio de corrida (Ato 3). */
export function createRacingTaxiStripeTexture() {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#F4CA24';
  ctx.fillRect(0, 0, 512, 128);
  // Quadriculado preto/branco + faixa vermelha turbo
  ctx.fillStyle = '#D9222C';
  ctx.fillRect(0, 14, 512, 28);
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? '#14161A' : '#FFFFFF';
    ctx.fillRect(x, 46, 32, 22);
    ctx.fillStyle = (x / 32) % 2 === 0 ? '#FFFFFF' : '#14161A';
    ctx.fillRect(x, 68, 32, 22);
  }
  ctx.fillStyle = '#14161A';
  ctx.font = '800 30px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FREIO DE CORRIDA', 256, 110);
  return toTex(c, 1, 1, true);
}

/** Fachada civica clara da PREFEITURA (Atos 5 e 6). */
export function createCityHallFacadeTexture() {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#EAE2D2';
  ctx.fillRect(0, 0, 1024, 512);

  // Pedra clara com frisos horizontais arquitetonicos
  ctx.fillStyle = '#D8CEBA';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 1024, 5);
  }

  // Frontao e letreiro oficial PREFEITURA
  ctx.fillStyle = '#24354F';
  ctx.fillRect(190, 34, 644, 86);
  ctx.strokeStyle = '#F4B732';
  ctx.lineWidth = 8;
  ctx.strokeRect(198, 42, 628, 70);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PREFEITURA', 512, 79);

  // Fileiras de janelas civicas com vidro azul diurno
  for (let row = 0; row < 2; row++) {
    const wy = 158 + row * 165;
    for (let col = 0; col < 6; col++) {
      const wx = 72 + col * 150;
      ctx.fillStyle = '#F7F4EC';
      ctx.fillRect(wx - 8, wy - 8, 104, 126);
      const wg = ctx.createLinearGradient(wx, wy, wx, wy + 110);
      wg.addColorStop(0.0, '#4B7AA3');
      wg.addColorStop(1.0, '#274666');
      ctx.fillStyle = wg;
      ctx.fillRect(wx, wy, 88, 110);
      ctx.fillStyle = '#F7F4EC';
      ctx.fillRect(wx, wy + 52, 88, 6);
      ctx.fillRect(wx + 42, wy, 5, 110);
    }
  }
  return toTex(c, 1, 1, true);
}

/** Cartaz de protesto cartoon da multidao na porta da Prefeitura (Ato 5A). */
export function createProtestSignTexture(label = 'MALUCO!', bg = '#F8F4E8', accent = '#D9222C') {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#12151C';
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = accent;
  ctx.fillRect(18, 18, 476, 26);
  ctx.fillRect(18, 212, 476, 26);
  ctx.fillStyle = '#12151C';
  ctx.font = '800 84px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 132);
  return toTex(c, 1, 1, true);
}

/** Letreiro superior do placar mecanico gigante (Ato 6). */
export function createScoreboardHeaderTexture() {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = '#1C2432';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#F4B732';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 1000, 232);

  ctx.fillStyle = '#F4B732';
  ctx.font = '800 66px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DIAS SEM ACIDENTE', 512, 130);
  return toTex(c, 1, 1, true);
}

/** Digito de placa mecanica split-flap (Ato 6: 0 -> 1 -> 2 -> 30). */
export function createFlipDigitTexture(digit = '0', options = {}) {
  const dusty = Boolean(options.dusty);
  const victory = Boolean(options.victory);
  const [c, ctx] = makeCanvas(512, 640);

  // Fundo metalico escuro da placa basculante (split-flap)
  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  if (victory) {
    bg.addColorStop(0.0, '#133A29');
    bg.addColorStop(0.49, '#1B4F38');
    bg.addColorStop(0.51, '#0F3022');
    bg.addColorStop(1.0, '#174430');
  } else {
    bg.addColorStop(0.0, '#222A36');
    bg.addColorStop(0.49, '#2D3747');
    bg.addColorStop(0.51, '#1A212B');
    bg.addColorStop(1.0, '#262F3E');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 640);

  // Moldura metalica com rebites
  ctx.strokeStyle = victory ? '#52F29B' : '#7E8CA2';
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, 488, 616);

  // Digito gigante de alto contraste
  ctx.fillStyle = victory ? '#68FFAE' : (dusty ? '#E3DED0' : '#FFFFFF');
  ctx.font = '800 440px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(digit), 256, 336);

  // Linha horizontal da dobradica mecanica no meio da placa
  ctx.fillStyle = '#090C12';
  ctx.fillRect(10, 312, 492, 16);
  ctx.fillStyle = '#8A98AC';
  ctx.fillRect(16, 294, 24, 52);
  ctx.fillRect(472, 294, 24, 52);

  // Po/teia sutil no canto para "Fazia 20 anos que so mostrava zero"
  if (dusty) {
    ctx.strokeStyle = 'rgba(225, 220, 208, 0.45)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(16, 16);
      ctx.lineTo(16 + 150, 16 + i * 36);
      ctx.stroke();
    }
    for (let r = 38; r <= 128; r += 30) {
      ctx.beginPath();
      ctx.arc(16, 16, r, 0, Math.PI * 0.5);
      ctx.stroke();
    }
  }
  return toTex(c, 1, 1, true);
}

/** Cartao grafico limpo de psicologia (Ato 7: Compensacao de Risco). */
export function createRiskBannerTexture() {
  const [c, ctx] = makeCanvas(1024, 340);
  ctx.fillStyle = '#162235';
  ctx.fillRect(0, 0, 1024, 340);
  ctx.strokeStyle = '#F4B732';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 1004, 320);

  ctx.fillStyle = '#F4B732';
  ctx.font = '800 62px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('COMPENSAÇÃO DE RISCO', 512, 102);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 40px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText('CARRO + SEGURO   ->   DIREÇÃO + ARRISCADA', 512, 224);

  // Barra visual de progresso verde -> vermelho
  const bar = ctx.createLinearGradient(112, 0, 912, 0);
  bar.addColorStop(0.0, '#2FD684');
  bar.addColorStop(0.5, '#F4B732');
  bar.addColorStop(1.0, '#EE3636');
  ctx.fillStyle = bar;
  ctx.fillRect(112, 274, 800, 26);
  return toTex(c, 1, 1, true);
}

/** Tela de smartphone ignorado no painel com mensagens piscando (Ato 8B). */
export function createPhoneScreenTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#121C2E';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#6A7B96';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 244, 500);

  ctx.fillStyle = '#25D366';
  ctx.fillRect(24, 34, 208, 62);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12 MENSAGENS', 128, 66);

  for (let i = 0; i < 4; i++) {
    const y = 126 + i * 86;
    ctx.fillStyle = i % 2 === 0 ? '#243752' : '#1D4D42';
    ctx.fillRect(26, y, 204, 66);
    ctx.fillStyle = '#DCE8F8';
    ctx.fillRect(42, y + 18, 128, 10);
    ctx.fillStyle = '#8FA6C4';
    ctx.fillRect(42, y + 38, 168, 10);
  }
  return toTex(c, 1, 1, true);
}

/** Cartao binario de CTA limpo (Ato 8C: 1 = DIRIGIRIA ASSIM | 2 = IRIA DE ONIBUS). */
export function createCtaBoardTexture() {
  const [c, ctx] = makeCanvas(1024, 240);
  ctx.clearRect(0, 0, 1024, 240);

  // Card 1 (esquerda, verde-turquesa)
  ctx.fillStyle = '#17273D';
  ctx.strokeStyle = '#42EEFF';
  ctx.lineWidth = 10;
  ctx.fillRect(16, 16, 476, 208);
  ctx.strokeRect(16, 16, 476, 208);
  ctx.fillStyle = '#42EEFF';
  ctx.font = '800 84px Poppins, "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1', 92, 122);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 42px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText('DIRIGIRIA', 306, 94);
  ctx.fillText('ASSIM', 306, 150);

  // Card 2 (direita, amarelo-ouro)
  ctx.fillStyle = '#17273D';
  ctx.strokeStyle = '#F4B732';
  ctx.lineWidth = 10;
  ctx.fillRect(532, 16, 476, 208);
  ctx.strokeRect(532, 16, 476, 208);
  ctx.fillStyle = '#F4B732';
  ctx.font = '800 84px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText('2', 608, 122);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 42px Poppins, "DejaVu Sans", sans-serif';
  ctx.fillText('IRIA DE', 822, 94);
  ctx.fillText('ÔNIBUS', 822, 150);

  return toTex(c, 1, 1, true);
}



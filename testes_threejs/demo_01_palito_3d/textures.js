// textures.js - Texturas pintadas PBR (cor + relevo) 100% deterministicas
// Calibradas diretamente sobre os quadros reais de referencia em refs/ (Ricks Clips)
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

// 1. CEU NATURAL DIURNO + NUVENS VOLUMOSAS (calibrado em ref_07, ref_08, ref_09, ref_10, ref_12)
// Horizonte luminoso claro (#e7eef4 -> #c5dbf0) subindo para azul diurno suave (#659cd5 -> #4880c0)
export function createSkyDomeTexture() {
  const [c, ctx] = makeCanvas(2048, 1024);
  const rand = mulberry32(196305);

  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0.00, '#447bbd');
  g.addColorStop(0.18, '#5b92cf');
  g.addColorStop(0.34, '#79aee0');
  g.addColorStop(0.47, '#b5d2ec');
  g.addColorStop(0.55, '#e2ebf3');
  g.addColorStop(0.60, '#edf1f2');
  g.addColorStop(0.68, '#a6bd7b');
  g.addColorStop(1.00, '#78a53c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  // Suave brilho solar difuso no quadrante direito-alto
  const sunGlow = ctx.createRadialGradient(1420, 240, 20, 1420, 240, 420);
  sunGlow.addColorStop(0.0, 'rgba(255, 252, 236, 0.58)');
  sunGlow.addColorStop(0.45, 'rgba(255, 248, 224, 0.22)');
  sunGlow.addColorStop(1.0, 'rgba(255, 248, 224, 0.0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 2048, 600);

  // Nuvens cumulus esculpidas com topo quente iluminado e base azul-acinzentada suave
  function drawCloud(cx, cy, sc, flip) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc * (flip ? -1 : 1), sc * 0.68);

    const lobes = [
      [-105, 16, 46], [-58, -8, 62], [-4, -26, 74], [58, -10, 58],
      [108, 14, 42], [-28, 18, 56], [34, 16, 54],
    ];

    // Base sombreada fria
    ctx.fillStyle = 'rgba(164, 182, 204, 0.72)';
    ctx.beginPath();
    for (const [lx, ly, lr] of lobes) {
      ctx.moveTo(lx + lr, ly + 14);
      ctx.arc(lx, ly + 14, lr * 0.96, 0, Math.PI * 2);
    }
    ctx.fill();

    // Camada media neutra
    ctx.fillStyle = 'rgba(232, 238, 245, 0.92)';
    ctx.beginPath();
    for (const [lx, ly, lr] of lobes) {
      ctx.moveTo(lx + lr, ly + 4);
      ctx.arc(lx, ly + 4, lr * 0.94, 0, Math.PI * 2);
    }
    ctx.fill();

    // Topo ensolarado marfim quente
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
    const cx = (i / 20) * 2048 + (rand() - 0.5) * 70;
    const cy = 225 + rand() * 215;
    const sc = 0.55 + rand() * 0.85;
    drawCloud(cx, cy, sc, rand() > 0.5);
  }
  // Nuvens menores e mais distantes perto da linha do horizonte
  for (let i = 0; i < 16; i++) {
    const cx = rand() * 2048;
    const cy = 435 + rand() * 55;
    const sc = 0.35 + rand() * 0.42;
    drawCloud(cx, cy, sc, rand() > 0.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

// 2. GRAMA ENSOLARADA QUENTE (calibrada em ref_07, ref_10, ref_11, ref_12)
export function createGrassTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(101);
  ctx.fillStyle = '#75a337';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 480; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 12 + rand() * 38;
    const pick = rand();
    ctx.fillStyle =
      pick > 0.62 ? 'rgba(154, 198, 72, 0.30)'
        : pick > 0.28 ? 'rgba(104, 152, 46, 0.28)'
          : 'rgba(66, 108, 30, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.45 + rand() * 0.45), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 7 + rand() * 14;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(182, 218, 92, 0.48)' : 'rgba(60, 98, 28, 0.40)';
    ctx.lineWidth = 1.6 + rand() * 2.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 7, y - len);
    ctx.stroke();
  }
  return toTex(c, 12, 12);
}

// 3. COLINAS AO FUNDO COM NEBLINA NATURAL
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

// 4. ASFALTO DIURNO MEDIO-CLARO + RELEVO (calibrado em ref_08, ref_09, ref_11, ref_12)
export function createAsphaltTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(303);

  // Cinza asfalto diurno real (NAO preto escuro!)
  ctx.fillStyle = '#686e78';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Marcas suaves de rodagem de pneus (mais claras e polidas nas duas faixas)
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
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = light ? 'rgba(170,170,170,0.22)' : 'rgba(90,90,90,0.22)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bctx.fill();
  }

  // Granulado mineral fino
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const light = rand() > 0.48;
    ctx.fillStyle = light ? 'rgba(218, 222, 228, 0.15)' : 'rgba(42, 46, 54, 0.16)';
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = light ? 'rgba(210,210,210,0.30)' : 'rgba(60,60,60,0.30)';
    bctx.fillRect(x, y, 2, 2);
  }

  // Faixa dupla amarela quente no centro (ref_09)
  ctx.fillStyle = '#e7b92a';
  ctx.fillRect(241, 0, 10, 512);
  ctx.fillRect(261, 0, 10, 512);
  // Desgaste sutil na tinta
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(104, 110, 120, 0.25)';
    ctx.fillRect(240 + rand() * 32, rand() * 512, 4 + rand() * 5, 2 + rand() * 6);
  }

  // Linhas brancas de borda bem limpas
  ctx.fillStyle = 'rgba(246, 245, 238, 0.90)';
  ctx.fillRect(16, 0, 11, 512);
  ctx.fillRect(485, 0, 11, 512);

  return {
    map: toTex(c, 1, 9, true),
    bumpMap: toTex(bc, 1, 9, false),
  };
}

// 5. CALCADA DE CONCRETO QUENTE
export function createSidewalkTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(404);
  ctx.fillStyle = '#d3c9b9';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 8 + rand() * 26;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(244, 238, 226, 0.30)' : 'rgba(168, 158, 144, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(106, 98, 88, 0.42)';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  return toTex(c, 2, 11);
}

// 6. MADEIRA PINTADA + MANGUEIRA DE INCENDIO + ALUMINIO ESCOVADO
export function createWoodTexture(baseHex = '#d8c9ac', darkHex = '#a68d68') {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(505);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) {
    const y = rand() * 512;
    ctx.strokeStyle = i % 3 === 0 ? darkHex : 'rgba(248, 240, 224, 0.36)';
    ctx.globalAlpha = 0.25 + rand() * 0.32;
    ctx.lineWidth = 2 + rand() * 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (rand() - 0.5) * 16, 340, y + (rand() - 0.5) * 16, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(84, 66, 44, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  return toTex(c, 2, 2);
}

export function createFireHoseDeckTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  const rand = mulberry32(606);
  ctx.fillStyle = '#ddd0b6';
  ctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(170, 152, 120, 0.26)' : 'rgba(248, 240, 224, 0.22)';
    ctx.fillRect(0, y, 512, 4);
  }
  for (let x = 0; x < 512; x += 12) {
    ctx.fillStyle = 'rgba(132, 114, 88, 0.16)';
    ctx.fillRect(x, 0, 3, 256);
  }
  ctx.fillStyle = '#c04447';
  ctx.fillRect(0, 14, 512, 16);
  ctx.fillRect(0, 226, 512, 16);
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = 'rgba(116, 100, 76, 0.14)';
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 256, 6 + rand() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(c, 4, 1);
}

export function createAluminumTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(707);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0.0, '#b5bac6');
  g.addColorStop(0.5, '#8c92a0');
  g.addColorStop(1.0, '#6c7280');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(28,32,42,0.12)';
    ctx.fillRect(0, rand() * 256, 256, 1 + rand() * 2.2);
  }
  ctx.fillStyle = '#535866';
  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  return toTex(c, 1, 2);
}

// 7. CASCA DE ARVORE SULCADA + BUMP MAP (diretamente inspirada em ref_10, ref_11, ref_12!)
export function createBarkTextures() {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(808);

  ctx.fillStyle = '#7c6a58';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Sulcos profundos verticais em relevo (como o carvalho de ref_12)
  for (let i = 0; i < 95; i++) {
    const x = (i / 95) * 512 + (rand() - 0.5) * 5;
    const w = 4 + rand() * 7;
    const dx1 = (rand() - 0.5) * 14;
    const dx2 = (rand() - 0.5) * 14;

    // Fenda escura
    ctx.strokeStyle = '#483a2d';
    ctx.lineWidth = w * 0.72;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + dx1, 170, x + dx2, 340, x, 512);
    ctx.stroke();

    bctx.strokeStyle = '#202020';
    bctx.lineWidth = w * 0.75;
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.bezierCurveTo(x + dx1, 170, x + dx2, 340, x, 512);
    bctx.stroke();

    // Crista iluminada ao lado da fenda
    ctx.strokeStyle = rand() > 0.4 ? '#9e8c78' : '#8b7966';
    ctx.lineWidth = w * 0.55;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.55, 0);
    ctx.bezierCurveTo(x + dx1 + w * 0.55, 170, x + dx2 + w * 0.55, 340, x + w * 0.55, 512);
    ctx.stroke();

    bctx.strokeStyle = '#dcdcdc';
    bctx.lineWidth = w * 0.55;
    bctx.beginPath();
    bctx.moveTo(x + w * 0.55, 0);
    bctx.bezierCurveTo(x + dx1 + w * 0.55, 170, x + dx2 + w * 0.55, 340, x + w * 0.55, 512);
    bctx.stroke();
  }

  return {
    map: toTex(c, 2, 2, true),
    bumpMap: toTex(bc, 2, 2, false),
  };
}

// 8. FOLHAGEM PINTADA ENSOLARADA EM 3 TONS + BUMP (calibrada em ref_08, ref_10, ref_11, ref_12)
export function createFoliageTextures() {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(909);

  ctx.fillStyle = '#4e7e23';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 820; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 9 + rand() * 18;
    const ry = 6 + rand() * 12;
    const ang = rand() * Math.PI;
    const pick = rand();
    ctx.fillStyle =
      pick > 0.72 ? '#98c443'
        : pick > 0.42 ? '#6ea12f'
          : pick > 0.16 ? '#4b7a20'
            : '#2c5012';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = pick > 0.55 ? '#d8d8d8' : pick > 0.25 ? '#969696' : '#3a3a3a';
    bctx.beginPath();
    bctx.ellipse(x, y, rx * 0.85, ry * 0.85, ang, 0, Math.PI * 2);
    bctx.fill();
  }

  return {
    map: toTex(c, 2, 2, true),
    bumpMap: toTex(bc, 2, 2, false),
  };
}

// 9. PELO DE ESQUILO PINTADO + RELEVO (acaba com o visual de bola lisa de plastico!)
export function createFurTextures(baseHex = '#be6228', lightHex = '#df8d44', darkHex = '#7c3614') {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(196399);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Variacoes organicas de tom na pelagem
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(232, 154, 78, 0.20)' : 'rgba(104, 42, 16, 0.20)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 16 + rand() * 34, 8 + rand() * 18, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fios de pelo direcionais pintados + bump correspondente
  ctx.lineCap = 'round';
  bctx.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 10 + rand() * 18;
    const dx = (rand() - 0.5) * 4;
    const p = rand();
    ctx.strokeStyle = p > 0.66 ? lightHex : p > 0.30 ? baseHex : darkHex;
    ctx.globalAlpha = 0.45 + rand() * 0.35;
    ctx.lineWidth = 1.4 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + len);
    ctx.stroke();

    bctx.strokeStyle = p > 0.5 ? '#d0d0d0' : '#404040';
    bctx.globalAlpha = 0.45;
    bctx.lineWidth = 1.5;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + dx, y + len);
    bctx.stroke();
  }
  ctx.globalAlpha = 1;
  bctx.globalAlpha = 1;

  return {
    map: toTex(c, 2, 2, true),
    bumpMap: toTex(bc, 2, 2, false),
  };
}

// 10. TIJOLOS / REBOCO DE FACHADA ARQUITETONICA + RELEVO (Longview Main Street 1963)
export function createFacadeTextures(wallHex, mortarHex, style = 'brick', seed = 2001) {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rand = mulberry32(seed);

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 512);

  if (style === 'brick') {
    const rows = 16;
    const cols = 8;
    const rh = 512 / rows;
    const cw = 512 / cols;
    ctx.fillStyle = mortarHex;
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, 0, 512, 512);

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 2;
        const by = r * rh + 2;
        const shade = (rand() - 0.5) * 26;
        ctx.fillStyle = wallHex;
        ctx.fillRect(bx, by, cw - 4, rh - 4);
        ctx.fillStyle = shade > 0
          ? `rgba(255,244,230,${(shade / 110).toFixed(3)})`
          : `rgba(42,24,18,${(-shade / 110).toFixed(3)})`;
        ctx.fillRect(bx, by, cw - 4, rh - 4);

        bctx.fillStyle = shade > 0 ? '#dcdcdc' : '#bcbcbc';
        bctx.fillRect(bx, by, cw - 4, rh - 4);
      }
    }
  } else if (style === 'clapboard') {
    const rows = 14;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const by = r * rh;
      const g = ctx.createLinearGradient(0, by, 0, by + rh);
      g.addColorStop(0, wallHex);
      g.addColorStop(0.86, wallHex);
      g.addColorStop(1, mortarHex);
      ctx.fillStyle = g;
      ctx.fillRect(0, by, 512, rh);

      const bg = bctx.createLinearGradient(0, by, 0, by + rh);
      bg.addColorStop(0, '#dadada');
      bg.addColorStop(0.9, '#989898');
      bg.addColorStop(1, '#303030');
      bctx.fillStyle = bg;
      bctx.fillRect(0, by, 512, rh);
    }
  } else {
    // Reboco / pedra quente
    for (let i = 0; i < 480; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 10 + rand() * 32;
      const l = rand() > 0.5;
      ctx.fillStyle = l ? 'rgba(255,252,244,0.16)' : 'rgba(92,78,62,0.12)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = l ? 'rgba(180,180,180,0.22)' : 'rgba(90,90,90,0.22)';
      bctx.beginPath();
      bctx.ellipse(x, y, r * 0.8, r * 0.6, rand() * Math.PI, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  return {
    map: toTex(c, 2, 2, true),
    bumpMap: toTex(bc, 2, 2, false),
  };
}

// 11. TOLDO LISTRADO DE LOJA (1963 Main Street)
export function createAwningTexture(stripeHex = '#c14448', creamHex = '#f4efe2') {
  const [c, ctx] = makeCanvas(256, 256);
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeHex : creamHex;
    ctx.fillRect(i * sw, 0, sw, 256);
  }
  // Sombra suave na dobra da barra frontal
  const g = ctx.createLinearGradient(0, 200, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 200, 256, 56);
  return toTex(c, 1, 1);
}

// 12. PLACAS DE ESMALTE METALICO NITIDAS (calibradas na placa "DAYS SINCE LAST CRASH 7" de ref_10!)
export function createEnamelSignTexture(headerText, mainText, headerColor = '#c63b38', bodyBg = '#f7f4ec', mainColor = '#1b1d22') {
  const [c, ctx] = makeCanvas(512, 224);
  const rand = mulberry32(4444);

  // Fundo externo escuro fino
  ctx.fillStyle = '#24272e';
  ctx.fillRect(0, 0, 512, 224);

  // Borda branca esmaltada com cantos arredondados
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

  // Cabecalho colorido esmaltado no topo (como o bloco vermelho de ref_10)
  ctx.save();
  roundRect(14, 14, 484, 196, 12);
  ctx.clip();
  ctx.fillStyle = headerColor;
  ctx.fillRect(14, 14, 484, 96);
  // Linha divisoria limpa
  ctx.fillStyle = '#1d2026';
  ctx.fillRect(14, 108, 484, 5);
  // Brilho sutil diagonal de placa esmaltada
  const sheen = ctx.createLinearGradient(0, 0, 512, 224);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(1.0, 'rgba(0,0,0,0.07)');
  ctx.fillStyle = sheen;
  ctx.fillRect(14, 14, 484, 196);
  // Desgaste ultra-discreto para textura pintada real
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(rand() * 512, rand() * 224, 14 + rand() * 28, 2);
  }
  ctx.restore();

  // Parafusos nos 4 cantos
  ctx.fillStyle = '#747a86';
  for (const [bx, by] of [[30, 30], [482, 30], [30, 194], [482, 194]]) {
    ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c3038'; ctx.lineWidth = 2; ctx.stroke();
  }

  // Tipografia nitida
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  const hdrSize = headerText.length > 10 ? 44 : 52;
  ctx.font = `800 ${hdrSize}px Poppins, sans-serif`;
  ctx.fillText(headerText, 256, 62);

  ctx.fillStyle = mainColor;
  ctx.font = '800 64px Poppins, sans-serif';
  ctx.fillText(mainText, 256, 162);

  return toTex(c, 1, 1);
}

// 13. PLACA DE LOJA NA FACHADA
export function createShopSignTexture(text, bg = '#27384c', fg = '#f8f2e2') {
  const [c, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#d6c39c';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 80);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px Poppins, sans-serif';
  ctx.fillText(text, 256, 50);
  return toTex(c, 1, 1);
}

/**
 * rea_overlay.js - Camada deterministica #overlay (Canvas 2D) para a Fabrica V2 REA (Lote 01).
 *
 * Responsabilidades:
 * 1. Motor de legenda travado no padrao Lote 01:
 *    - 1..3 palavras por bloco, caixa normal com acentuacao pt-BR (zero ALL CAPS).
 *    - Zona segura fixa 66%..78% da altura, baseline em 71.6%, margem lateral estrita 4%..96%.
 *    - Destaque automatico em amarelo-ouro #F4B732 com contorno escuro #060501 para palavras
 *      marcadas no roteiro/timeline (campo `destaques`, `destaque` no bloco ou `*palavra*`).
 * 2. Camada grafica cirurgica ref02/Vox acionavel por cues opcionais:
 *    - Mini-diagrama cientifico 2D (`tipo: "diagrama"`): tipos "comparacao"|"barras",
 *      "medidor"|"escala" e "esquema"|"vetor", rigidamente travado no terco superior
 *      (12%..56% da altura) com borda completa nos 4 lados e zero sobreposicao com 66%..78%.
 *    - Modo termico (`tipo: "termico"`) e raio-X (`tipo: "raiox"`): retorna intensidade
 *      deterministica para o shader GLSL em engine_3d.js e desenha HUD tecnico limpo
 *      fora da zona da legenda (12%..44%).
 *    - Impact frame (`tipo: "impacto"`): 2..4 quadros de alto contraste ("pb", "vermelho",
 *      "ouro") nas micro-viradas, com raios radiais e palavra opcional acima da legenda.
 *    - Speedlines (`tipo: "speedlines"`): linhas radiais brancas limpas para closes dramaticos.
 *
 * Schema opcional aceito em `episodio.json` ou `timestamps.json`:
 * {
 *   "fps": 30,
 *   "frame0_poster": true,
 *   "destaques": ["superima", "10 Tesla", "aura"],
 *   "cues": [
 *     {
 *       "tipo": "diagrama",
 *       "t0": 0.8,
 *       "t1": 2.1,
 *       "tipo_grafico": "comparacao",
 *       "titulo": "FORCA MAGNETICA",
 *       "subtitulo": "Campo em Tesla (T)",
 *       "valor": "10 T",
 *       "unidade": "200x ima comum",
 *       "dados": [
 *         { "rotulo": "Geladeira", "valor": 0.05, "texto": "0,05 T" },
 *         { "rotulo": "Superima", "valor": 10.0, "texto": "10 T", "destaque": true }
 *       ]
 *     },
 *     { "tipo": "termico", "t0": 1.2, "t1": 2.0, "intensidade": 0.92, "temp_min": 24, "temp_max": 94 },
 *     { "tipo": "raiox", "t0": 2.0, "t1": 2.6, "intensidade": 0.90, "rotulo": "SCAN ESTRUTURAL" },
 *     { "tipo": "impacto", "t0": 2.1, "frames": 3, "estilo": "vermelho", "texto": "IMPACTO!" },
 *     { "tipo": "speedlines", "t0": 1.8, "t1": 2.4, "intensidade": 0.85 }
 *   ]
 * }
 *
 * Determinismo absoluto: nenhuma chamada a Math.random(), Date.now() ou performance.now().
 */

export const REA_PALETTE = Object.freeze({
  gold: '#F4B732',
  goldAlt: '#EBBA3E',
  white: '#FFFFFF',
  ink: '#060501',
  panelBg: 'rgba(10, 15, 28, 0.90)',
  panelBorder: 'rgba(255, 255, 255, 0.86)',
  muted: '#B8C7E0',
  crimson: '#E61E2A',
  xrayCyan: '#3CE5FF',
  xrayDeep: '#041322',
});

export const REA_SAFE_ZONES = Object.freeze({
  captionYMinPct: 66.0,
  captionYMaxPct: 78.0,
  captionBaselinePct: 71.6,
  lateralMinPct: 4.0,
  lateralMaxPct: 96.0,
  diagramYMinPct: 12.0,
  diagramYMaxPct: 56.0,
});

export function clamp(v, a, b) {
  if (!Number.isFinite(v)) return a;
  return Math.max(a, Math.min(b, v));
}

export function easeOutCubic(k) {
  const u = clamp(k, 0, 1);
  return 1 - Math.pow(1 - u, 3);
}

export function normalizeToken(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
    .toLowerCase();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function preventAllCaps(text) {
  const clean = String(text || '').trim();
  const letters = clean.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  if (letters.length >= 3 && letters === letters.toUpperCase()) {
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }
  return clean;
}

function parseInlineHighlightWord(rawToken) {
  const s = String(rawToken || '').trim();
  const m = /^\*{1,2}(.+?)\*{1,2}([.,!?;:]*)$/.exec(s);
  if (m) {
    return { text: `${m[1]}${m[2] || ''}`, inlineHighlight: true };
  }
  return { text: s, inlineHighlight: false };
}

function buildHighlightMatcher(destaques) {
  const singleSet = new Set();
  const phraseList = [];
  if (Array.isArray(destaques)) {
    for (const item of destaques) {
      const raw = String(item || '').trim();
      if (!raw) continue;
      const parts = raw.split(/\s+/).map(normalizeToken).filter(Boolean);
      if (parts.length === 1) {
        singleSet.add(parts[0]);
      } else if (parts.length > 1) {
        phraseList.push(parts);
      }
    }
  }
  return { singleSet, phraseList };
}

function resolveHighlightedIndices(tokens, block, matcher) {
  const highlighted = new Set();

  // 1. Marcacao inline (*palavra*)
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].inlineHighlight) highlighted.add(i);
  }

  // 2. Indice ou lista explicita no bloco
  if (typeof block.destaque_idx === 'number' && block.destaque_idx >= 0 && block.destaque_idx < tokens.length) {
    highlighted.add(block.destaque_idx);
  }
  const blockHighlights = block.destaques || block.destaque || block.highlight || null;
  if (blockHighlights) {
    const arr = Array.isArray(blockHighlights) ? blockHighlights : [blockHighlights];
    const localMatcher = buildHighlightMatcher(arr);
    for (let i = 0; i < tokens.length; i++) {
      if (localMatcher.singleSet.has(tokens[i].norm)) highlighted.add(i);
    }
    for (const phrase of localMatcher.phraseList) {
      for (let i = 0; i <= tokens.length - phrase.length; i++) {
        let match = true;
        for (let j = 0; j < phrase.length; j++) {
          if (tokens[i + j].norm !== phrase[j]) {
            match = false;
            break;
          }
        }
        if (match) {
          for (let j = 0; j < phrase.length; j++) highlighted.add(i + j);
        }
      }
    }
  }

  // 3. Lista global de destaques do roteiro/episodio
  if (matcher) {
    for (let i = 0; i < tokens.length; i++) {
      if (matcher.singleSet.has(tokens[i].norm)) highlighted.add(i);
    }
    for (const phrase of matcher.phraseList) {
      for (let i = 0; i <= tokens.length - phrase.length; i++) {
        let match = true;
        for (let j = 0; j < phrase.length; j++) {
          if (tokens[i + j].norm !== phrase[j]) {
            match = false;
            break;
          }
        }
        if (match) {
          for (let j = 0; j < phrase.length; j++) highlighted.add(i + j);
        }
      }
    }
  }

  // 4. Regra automatica para numeros/unidades quando nao ha marcacao explicita no bloco
  if (highlighted.size === 0) {
    for (let i = 0; i < tokens.length; i++) {
      if (/\d/.test(tokens[i].text)) {
        highlighted.add(i);
      }
    }
  }

  return highlighted;
}

/**
 * Converte timestamps.json (motor_audio_rea.py, ep02 ou legado) em blocos normalizados
 * de 1..3 palavras no padrao Lote 01 (caixa normal, bloco 0 ancorado em t0 = 0.0).
 */
export function buildReaCaptionBlocks(tsData, options = {}) {
  if (!tsData || typeof tsData !== 'object') return [];
  const fps = Number(options.fps || tsData.fps || 30);
  const dur = Number(tsData.duracao_s || tsData.duracao || 0);
  const totalFrames = Number(tsData.total_frames || tsData.total_quadros || Math.max(1, Math.round(dur * fps)));
  const globalHighlights = []
    .concat(Array.isArray(options.destaques) ? options.destaques : [])
    .concat(Array.isArray(tsData.destaques) ? tsData.destaques : [])
    .concat(Array.isArray(tsData.highlight_words) ? tsData.highlight_words : []);
  const matcher = buildHighlightMatcher(globalHighlights);

  const rawList = Array.isArray(tsData.blocos)
    ? tsData.blocos
    : Array.isArray(tsData.legendas)
      ? tsData.legendas
      : Array.isArray(tsData.captions)
        ? tsData.captions
        : null;

  const rawBlocks = [];
  if (rawList && rawList.length > 0) {
    for (let i = 0; i < rawList.length; i++) {
      const b = rawList[i] || {};
      const txt = String(b.texto !== undefined ? b.texto : (b.text !== undefined ? b.text : '')).trim();
      if (!txt) continue;
      const t0 = b.t0 !== undefined ? Number(b.t0) : (b.start !== undefined ? Number(b.start) : (b.f0 !== undefined ? Number(b.f0) / fps : 0));
      const t1 = b.t1 !== undefined ? Number(b.t1) : (b.end !== undefined ? Number(b.end) : (b.f1 !== undefined ? Number(b.f1) / fps : t0 + 0.6));
      const words = txt.split(/\s+/).filter(Boolean);

      // Garante estritamente 1..3 palavras por bloco (subdivide se vier > 3 palavras)
      if (words.length <= 3) {
        rawBlocks.push(Object.assign({}, b, { texto: txt, t0, t1 }));
      } else {
        const subCount = Math.ceil(words.length / 3);
        const span = Math.max(0.15, t1 - t0);
        for (let k = 0; k < subCount; k++) {
          const slice = words.slice(k * 3, (k + 1) * 3);
          rawBlocks.push(
            Object.assign({}, b, {
              texto: slice.join(' '),
              t0: t0 + (span * k) / subCount,
              t1: t0 + (span * (k + 1)) / subCount,
            })
          );
        }
      }
    }
  } else if (Array.isArray(tsData.palavras) && tsData.palavras.length > 0) {
    const words = tsData.palavras;
    let cur = [];
    const flush = () => {
      if (!cur.length) return;
      const txt = cur.map((w) => String(w.palavra || w.text || w.texto || '').trim()).filter(Boolean).join(' ');
      if (txt) {
        rawBlocks.push({
          texto: txt,
          t0: Number(cur[0].t0 || 0),
          t1: Number(cur[cur.length - 1].t1 || (cur[0].t0 || 0) + 0.4),
        });
      }
      cur = [];
    };
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const tok = String(w.palavra || w.text || w.texto || '').trim();
      if (!tok) continue;
      cur.push(w);
      const endsPunct = /[.!?:;]$/.test(tok) || (/,/.test(tok) && cur.length >= 2);
      if (cur.length >= 3 || endsPunct) flush();
    }
    flush();
  }

  if (rawBlocks.length === 0) return [];

  // Bloco 0 sempre ancorado em t0 = 0.0 (padrao Lote 01 / auditor_visual_rea.py)
  rawBlocks[0].t0 = 0.0;

  const result = rawBlocks.map((b, idx) => {
    const next = rawBlocks[idx + 1];
    const t0 = Math.max(0, Number(b.t0 || 0));
    const fallbackEnd = dur > 0 ? dur : totalFrames / fps;
    const t1Raw = next ? Math.max(t0 + 0.06, Number(next.t0)) : Math.max(t0 + 0.25, Number(b.t1 || fallbackEnd), fallbackEnd);
    const parsedTokens = String(b.texto || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((raw) => {
        const parsed = parseInlineHighlightWord(raw);
        const safeText = preventAllCaps(parsed.text);
        return {
          text: safeText,
          norm: normalizeToken(safeText),
          inlineHighlight: parsed.inlineHighlight,
        };
      });
    const highlighted = resolveHighlightedIndices(parsedTokens, b, matcher);
    return {
      index: idx,
      t0,
      t1: t1Raw,
      f0: Math.max(0, Math.round(t0 * fps)),
      f1: Math.max(1, Math.round(t1Raw * fps)),
      text: parsedTokens.map((tk) => tk.text).join(' '),
      tokens: parsedTokens.map((tk, ti) => ({
        text: tk.text,
        norm: tk.norm,
        highlight: highlighted.has(ti),
      })),
    };
  });

  // Se nenhum bloco recebeu destaque explicito, garante destaque #F4B732 na palavra-chave mais forte do gancho
  const anyHighlighted = result.some((b) => b.tokens.some((tk) => tk.highlight));
  if (!anyHighlighted && options.autoFallbackHighlight !== false && result.length > 0) {
    const targetBlock = result[0];
    let bestIdx = targetBlock.tokens.length - 1;
    let bestLen = -1;
    for (let i = 0; i < targetBlock.tokens.length; i++) {
      if (targetBlock.tokens[i].norm.length > bestLen) {
        bestLen = targetBlock.tokens[i].norm.length;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0 && targetBlock.tokens[bestIdx]) {
      targetBlock.tokens[bestIdx].highlight = true;
    }
  }

  return result;
}

export function getActiveReaCaption(blocks, t) {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (t >= b.t0 && t < b.t1) return b;
  }
  if (t <= blocks[0].t0 + 0.05) return blocks[0];
  return blocks[blocks.length - 1];
}

/**
 * Desenha a legenda Lote 01 na zona segura 66%..78% (baseline fixa 71.6%),
 * contorno escuro #060501 e destaque amarelo-ouro #F4B732.
 */
export function drawReaCaptions(ctx, blocks, t, W, H, options = {}) {
  const active = getActiveReaCaption(blocks, t);
  if (!active || !active.tokens || active.tokens.length === 0) {
    return {
      active: false,
      text: '',
      highlightedWords: [],
      yMinPct: null,
      yMaxPct: null,
      xMinPct: null,
      xMaxPct: null,
      inSafeZone66_78: true,
    };
  }

  const baseFontSize = Math.round(W * (Number(options.fontScale || 74) / 1080));
  const maxWidth = W * (Number(options.maxWidthPct || 86) / 100);
  const baselineY = H * (REA_SAFE_ZONES.captionBaselinePct / 100);
  const zoneTopY = H * (REA_SAFE_ZONES.captionYMinPct / 100);
  const zoneBotY = H * (REA_SAFE_ZONES.captionYMaxPct / 100);
  const fontFamily = options.fontFamily || 'Poppins, "DejaVu Sans", sans-serif';

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  let fontSize = baseFontSize;
  const measureAll = (sz) => {
    ctx.font = `800 ${sz}px ${fontFamily}`;
    const sp = Math.max(ctx.measureText(' ').width * 1.05, sz * 0.28);
    const widths = active.tokens.map((tk) => ctx.measureText(tk.text).width);
    const totalW = widths.reduce((acc, w) => acc + w, 0) + sp * Math.max(0, widths.length - 1);
    return { sp, widths, totalW };
  };

  let m = measureAll(fontSize);
  if (m.totalW > maxWidth && m.totalW > 1) {
    fontSize = Math.max(22, Math.floor(fontSize * (maxWidth / m.totalW)));
    m = measureAll(fontSize);
  }

  // Garante altura dentro da faixa 66%..78%
  const maxAllowedH = (zoneBotY - zoneTopY) * 0.86;
  if (fontSize > maxAllowedH) {
    fontSize = Math.max(22, Math.floor(maxAllowedH));
    m = measureAll(fontSize);
  }

  const strokeW = Math.max(4, W * 0.0155 * (fontSize / Math.max(1, baseFontSize)));
  const startX = (W - m.totalW) * 0.5;
  const clampedY = clamp(baselineY, zoneTopY + fontSize * 0.88, zoneBotY - fontSize * 0.24);

  // Micro pop deterministico nos primeiros 3 quadros de entrada do bloco
  const age = Math.max(0, t - active.t0);
  const popScale = age < 0.10 ? 0.94 + 0.06 * easeOutCubic(age / 0.10) : 1.0;

  ctx.translate(W * 0.5, clampedY);
  ctx.scale(popScale, popScale);
  ctx.translate(-W * 0.5, -clampedY);

  let curX = startX;
  const highlightedWords = [];

  for (let i = 0; i < active.tokens.length; i++) {
    const tk = active.tokens[i];
    const fillCol = tk.highlight ? REA_PALETTE.gold : REA_PALETTE.white;
    if (tk.highlight) highlightedWords.push(tk.text);

    // Sombra e contorno escuro grosso
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = W * 0.010;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = W * 0.005;
    ctx.strokeStyle = REA_PALETTE.ink;
    ctx.lineWidth = strokeW;
    ctx.strokeText(tk.text, curX, clampedY);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = fillCol;
    ctx.fillText(tk.text, curX, clampedY);

    curX += m.widths[i] + m.sp;
  }

  ctx.restore();

  const halfStroke = strokeW * 0.5;
  const yMinPx = clampedY - fontSize * 0.82 - halfStroke;
  const yMaxPx = clampedY + fontSize * 0.22 + halfStroke;
  const xMinPx = startX - halfStroke;
  const xMaxPx = startX + m.totalW + halfStroke;
  const yMinPct = Number(((yMinPx / H) * 100).toFixed(2));
  const yMaxPct = Number(((yMaxPx / H) * 100).toFixed(2));
  const xMinPct = Number(((xMinPx / W) * 100).toFixed(2));
  const xMaxPct = Number(((xMaxPx / W) * 100).toFixed(2));

  return {
    active: true,
    blockIndex: active.index,
    text: active.text,
    wordCount: active.tokens.length,
    highlightedWords,
    yMinPct,
    yMaxPct,
    xMinPct,
    xMaxPct,
    inSafeZone66_78:
      yMinPct >= REA_SAFE_ZONES.captionYMinPct - 0.5 &&
      yMaxPct <= REA_SAFE_ZONES.captionYMaxPct + 0.5 &&
      xMinPct >= REA_SAFE_ZONES.lateralMinPct &&
      xMaxPct <= REA_SAFE_ZONES.lateralMaxPct,
  };
}

/**
 * Resolve todos os cues ativos em um quadro `f` (tempo `t = f / fps`).
 */
export function resolveActiveCues(cues, f, fps = 30) {
  const t = f / fps;
  const out = {
    diagrama: null,
    termico: null,
    raiox: null,
    impacto: null,
    speedlines: null,
    thermalStrength: 0,
    xrayStrength: 0,
    speedlinesAlpha: 0,
  };
  if (!Array.isArray(cues) || cues.length === 0) return out;

  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (!c || !c.tipo) continue;
    const tipo = String(c.tipo).toLowerCase();

    if (tipo === 'impacto' || tipo === 'impact_frame') {
      const f0 = c.f0 !== undefined ? Math.round(Number(c.f0)) : Math.round(Number(c.t0 || 0) * fps);
      const rawFrames = c.frames !== undefined
        ? Math.round(Number(c.frames))
        : (c.t1 !== undefined ? Math.round((Number(c.t1) - Number(c.t0 || 0)) * fps) : 3);
      const frames = c.allowExtended ? Math.max(1, rawFrames) : clamp(rawFrames, 2, 4);
      if (f >= f0 && f < f0 + frames) {
        out.impacto = Object.assign({}, c, {
          f0,
          frames,
          step: f - f0,
          progress: (f - f0) / Math.max(1, frames),
        });
      }
      continue;
    }

    const t0 = c.t0 !== undefined ? Number(c.t0) : (c.f0 !== undefined ? Number(c.f0) / fps : 0);
    const t1 = c.t1 !== undefined ? Number(c.t1) : (c.f1 !== undefined ? Number(c.f1) / fps : t0 + 1.0);
    if (t < t0 || t >= t1) continue;

    const span = Math.max(1e-4, t1 - t0);
    const progress = clamp((t - t0) / span, 0, 1);
    const fadeIn = clamp((t - t0) / Math.min(0.14, span * 0.25), 0, 1);
    const fadeOut = clamp((t1 - t) / Math.min(0.14, span * 0.25), 0, 1);
    const envelope = Math.min(fadeIn, fadeOut);

    if (tipo === 'diagrama' || tipo === 'mini_diagrama' || tipo === 'vox_diagrama') {
      out.diagrama = Object.assign({}, c, { t0, t1, progress, envelope });
    } else if (tipo === 'termico' || tipo === 'thermal') {
      const strength = clamp(Number(c.intensidade !== undefined ? c.intensidade : 0.92), 0, 1) * envelope;
      out.termico = Object.assign({}, c, { t0, t1, progress, envelope, strength });
      out.thermalStrength = Math.max(out.thermalStrength, strength);
    } else if (tipo === 'raiox' || tipo === 'xray' || tipo === 'raio_x') {
      const strength = clamp(Number(c.intensidade !== undefined ? c.intensidade : 0.90), 0, 1) * envelope;
      out.raiox = Object.assign({}, c, { t0, t1, progress, envelope, strength });
      out.xrayStrength = Math.max(out.xrayStrength, strength);
    } else if (tipo === 'speedlines') {
      const alpha = clamp(Number(c.intensidade !== undefined ? c.intensidade : 0.85), 0, 1) * envelope;
      out.speedlines = Object.assign({}, c, { t0, t1, progress, envelope, alpha });
      out.speedlinesAlpha = Math.max(out.speedlinesAlpha, alpha);
    }
  }

  return out;
}

/**
 * Desenha o mini-diagrama cientifico 2D (estilo ref02/Vox), sempre travado em 12%..56% da altura.
 * Nunca invade a zona morta da legenda (66%..78%). Borda completa nos 4 lados.
 */
export function drawMiniDiagram2D(ctx, cue, W, H) {
  if (!cue) {
    return { active: false, yMinPct: null, yMaxPct: null, overlapsCaptionZone: false };
  }

  const sc = W / 1080;
  const fontFamily = 'Poppins, "DejaVu Sans", sans-serif';
  const env = easeOutCubic(clamp(cue.envelope !== undefined ? cue.envelope : 1, 0, 1));
  if (env <= 0.01) {
    return { active: false, yMinPct: null, yMaxPct: null, overlapsCaptionZone: false };
  }

  const boxW = Math.round(W * 0.84);
  const maxBoxH = Math.round(H * 0.30);
  const desiredH = Math.round(H * clamp(Number(cue.altura_pct || 19), 16, 30) / 100);
  const boxH = Math.min(maxBoxH, desiredH);
  const minTopY = Math.round(H * (REA_SAFE_ZONES.diagramYMinPct / 100));
  const maxTopY = Math.round(H * (REA_SAFE_ZONES.diagramYMaxPct / 100)) - boxH;
  const desiredTopY = cue.pos_y_pct !== undefined
    ? Math.round(H * (Number(cue.pos_y_pct) / 100))
    : Math.round(H * 0.12);
  const x = Math.round((W - boxW) * 0.5);
  const y = Math.round(clamp(desiredTopY, minTopY, Math.max(minTopY, maxTopY)));

  const tipoGrafico = String(cue.tipo_grafico || 'comparacao').toLowerCase();
  const titulo = String(cue.titulo || 'DADO CIENTIFICO').toUpperCase();
  const subtitulo = String(cue.subtitulo || '');
  const valor = cue.valor !== undefined ? String(cue.valor) : '';
  const unidade = cue.unidade !== undefined ? String(cue.unidade) : '';
  const dados = Array.isArray(cue.dados) && cue.dados.length > 0
    ? cue.dados
    : [
        { rotulo: 'Base', valor: 1, texto: '1x', destaque: false },
        { rotulo: 'Pico', valor: 10, texto: valor || '10x', destaque: true },
      ];

  ctx.save();
  ctx.globalAlpha = env;
  const cx = x + boxW * 0.5;
  const cy = y + boxH * 0.5;
  const pop = 0.92 + 0.08 * env;
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.translate(-cx, -cy);

  // Painel escuro com borda completa nos 4 lados (zero barra lateral isolada)
  roundRectPath(ctx, x, y, boxW, boxH, 24 * sc);
  ctx.fillStyle = REA_PALETTE.panelBg;
  ctx.fill();
  ctx.lineWidth = Math.max(2, 4 * sc);
  ctx.strokeStyle = REA_PALETTE.panelBorder;
  ctx.stroke();

  const pad = Math.round(30 * sc);
  const innerX = x + pad;
  const innerW = boxW - pad * 2;

  // Cabecalho do diagrama
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `800 ${Math.round(32 * sc)}px ${fontFamily}`;
  ctx.fillStyle = REA_PALETTE.gold;
  ctx.fillText(titulo, innerX, y + pad * 0.78, innerW * 0.66);

  if (subtitulo) {
    ctx.font = `700 ${Math.round(24 * sc)}px ${fontFamily}`;
    ctx.fillStyle = REA_PALETTE.muted;
    ctx.fillText(subtitulo, innerX, y + pad * 0.78 + Math.round(38 * sc), innerW * 0.66);
  }

  // Badge numerico grande no canto superior direito
  if (valor) {
    ctx.textAlign = 'right';
    ctx.font = `800 ${Math.round(54 * sc)}px ${fontFamily}`;
    ctx.fillStyle = REA_PALETTE.white;
    ctx.fillText(valor, x + boxW - pad, y + pad * 0.62, innerW * 0.42);
    if (unidade) {
      ctx.font = `700 ${Math.round(22 * sc)}px ${fontFamily}`;
      ctx.fillStyle = REA_PALETTE.gold;
      ctx.fillText(unidade, x + boxW - pad, y + pad * 0.62 + Math.round(56 * sc), innerW * 0.42);
    }
  }

  // Area do grafico interno
  const chartY = y + Math.round(118 * sc);
  const chartH = Math.max(40, y + boxH - pad - chartY);
  const animK = easeOutCubic(clamp((cue.progress !== undefined ? cue.progress : 1) * 2.2, 0.15, 1));

  if (tipoGrafico === 'medidor' || tipoGrafico === 'escala') {
    const pct = clamp(Number(cue.progresso_medidor !== undefined ? cue.progresso_medidor : 0.85), 0.05, 1) * animK;
    const segs = 12;
    const gap = Math.round(8 * sc);
    const segW = (innerW - gap * (segs - 1)) / segs;
    const barH = Math.round(Math.min(54 * sc, chartH * 0.55));
    const barY = chartY + Math.round((chartH - barH) * 0.35);
    const activeSegs = Math.max(1, Math.round(pct * segs));

    for (let i = 0; i < segs; i++) {
      const sx = innerX + i * (segW + gap);
      roundRectPath(ctx, sx, barY, segW, barH, 8 * sc);
      if (i < activeSegs) {
        ctx.fillStyle = i >= segs - 3 ? REA_PALETTE.crimson : (i >= Math.floor(segs * 0.5) ? REA_PALETTE.gold : '#38D996');
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      }
      ctx.fill();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(24 * sc)}px ${fontFamily}`;
    ctx.fillStyle = REA_PALETTE.muted;
    ctx.fillText(String(cue.min_rotulo || '0'), innerX, barY + barH + Math.round(12 * sc));
    ctx.textAlign = 'right';
    ctx.fillStyle = REA_PALETTE.gold;
    ctx.fillText(String(cue.max_rotulo || valor || 'MAX'), innerX + innerW, barY + barH + Math.round(12 * sc));
  } else if (tipoGrafico === 'esquema' || tipoGrafico === 'vetor') {
    // Esquema fisico com 2 nos e vetor de forca no centro
    const midY = chartY + chartH * 0.52;
    const leftX = innerX + Math.round(92 * sc);
    const rightX = innerX + innerW - Math.round(92 * sc);
    const nodeR = Math.round(Math.min(44 * sc, chartH * 0.38));

    // Linha de vetor animada
    const vecEndX = leftX + nodeR + (rightX - leftX - nodeR * 2) * animK;
    ctx.strokeStyle = REA_PALETTE.gold;
    ctx.lineWidth = Math.max(3, 8 * sc);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftX + nodeR + 8 * sc, midY);
    ctx.lineTo(vecEndX - 10 * sc, midY);
    ctx.stroke();

    // Ponta da seta
    ctx.fillStyle = REA_PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(vecEndX, midY);
    ctx.lineTo(vecEndX - 22 * sc, midY - 14 * sc);
    ctx.lineTo(vecEndX - 22 * sc, midY + 14 * sc);
    ctx.closePath();
    ctx.fill();

    // Nos esquerdo e direito
    const labels = [
      String(dados[0] && dados[0].rotulo ? dados[0].rotulo : 'A'),
      String(dados[1] && dados[1].rotulo ? dados[1].rotulo : 'B'),
    ];
    [leftX, rightX].forEach((nx, idx) => {
      ctx.beginPath();
      ctx.arc(nx, midY, nodeR, 0, Math.PI * 2);
      ctx.fillStyle = idx === 1 ? REA_PALETTE.gold : 'rgba(255, 255, 255, 0.16)';
      ctx.fill();
      ctx.lineWidth = Math.max(2, 4 * sc);
      ctx.strokeStyle = REA_PALETTE.white;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(24 * sc)}px ${fontFamily}`;
      ctx.fillStyle = idx === 1 ? REA_PALETTE.ink : REA_PALETTE.white;
      ctx.fillText(labels[idx], nx, midY, nodeR * 1.7);
    });
  } else {
    // Padrao: barras horizontais de comparacao (estilo Vox / ref02)
    const maxVal = Math.max(1e-6, ...dados.map((d) => Math.abs(Number(d.valor || 0))));
    const rowCount = Math.min(3, dados.length);
    const rowH = chartH / Math.max(1, rowCount);
    const barH = Math.round(Math.min(34 * sc, rowH * 0.48));

    for (let i = 0; i < rowCount; i++) {
      const d = dados[i];
      const ry = chartY + i * rowH;
      const frac = clamp(Math.abs(Number(d.valor || 0)) / maxVal, 0.06, 1) * animK;
      const isHi = Boolean(d.destaque);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(24 * sc)}px ${fontFamily}`;
      ctx.fillStyle = isHi ? REA_PALETTE.gold : REA_PALETTE.white;
      ctx.fillText(String(d.rotulo || `Item ${i + 1}`), innerX, ry);

      ctx.textAlign = 'right';
      ctx.font = `800 ${Math.round(26 * sc)}px ${fontFamily}`;
      ctx.fillStyle = isHi ? REA_PALETTE.gold : REA_PALETTE.muted;
      ctx.fillText(String(d.texto !== undefined ? d.texto : d.valor), innerX + innerW, ry);

      const trackY = ry + Math.round(30 * sc);
      roundRectPath(ctx, innerX, trackY, innerW, barH, 8 * sc);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fill();

      roundRectPath(ctx, innerX, trackY, Math.max(12 * sc, innerW * frac), barH, 8 * sc);
      ctx.fillStyle = isHi ? REA_PALETTE.gold : '#5E9EFF';
      ctx.fill();
    }
  }

  ctx.restore();

  const yMinPct = Number(((y / H) * 100).toFixed(2));
  const yMaxPct = Number((((y + boxH) / H) * 100).toFixed(2));
  return {
    active: true,
    titulo,
    tipoGrafico,
    x,
    y,
    w: boxW,
    h: boxH,
    yMinPct,
    yMaxPct,
    overlapsCaptionZone: yMaxPct >= REA_SAFE_ZONES.captionYMinPct,
  };
}

/**
 * Desenha impact frame de 2..4 quadros de alto contraste (antes da legenda).
 */
export function drawImpactFrame(ctx, cue, W, H) {
  if (!cue) return { active: false };
  const sc = W / 1080;
  const estilo = String(cue.estilo || 'pb').toLowerCase();
  const step = Number(cue.step || 0);
  const odd = step % 2 === 1;

  let bg = odd ? '#060501' : '#FFFFFF';
  let fg = odd ? '#FFFFFF' : '#060501';
  let accent = REA_PALETTE.gold;

  if (estilo === 'vermelho' || estilo === 'red') {
    bg = odd ? '#060501' : REA_PALETTE.crimson;
    fg = odd ? REA_PALETTE.crimson : '#060501';
    accent = '#FFFFFF';
  } else if (estilo === 'ouro' || estilo === 'gold') {
    bg = odd ? '#060501' : REA_PALETTE.gold;
    fg = odd ? REA_PALETTE.gold : '#060501';
    accent = '#FFFFFF';
  }

  const fx = W * clamp(Number(cue.foco_x !== undefined ? cue.foco_x : 0.5), 0.2, 0.8);
  const fy = H * clamp(Number(cue.foco_y !== undefined ? cue.foco_y : 0.44), 0.2, 0.58);

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Raios radiais de alto impacto (deterministico)
  ctx.translate(fx, fy);
  ctx.strokeStyle = fg;
  ctx.lineCap = 'round';
  const spikes = 28;
  for (let i = 0; i < spikes; i++) {
    const ang = (i / spikes) * Math.PI * 2 + step * 0.14;
    const innerR = W * (0.14 + 0.05 * Math.abs(Math.sin(i * 3.7 + step)));
    const outerR = Math.hypot(W, H);
    ctx.lineWidth = (i % 3 === 0 ? 18 : 8) * sc;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * innerR, Math.sin(ang) * innerR);
    ctx.lineTo(Math.cos(ang) * outerR, Math.sin(ang) * outerR);
    ctx.stroke();
  }
  ctx.restore();

  // Para estilos claros (pb/ouro), mantem faixa limpa #060501 na zona morta 65%..79% para leitura maxima da legenda
  if (estilo === 'pb' || estilo === 'ouro' || estilo === 'gold') {
    ctx.save();
    ctx.fillStyle = '#060501';
    ctx.fillRect(0, H * 0.65, W, H * 0.14);
    ctx.restore();
  }

  // Palavra de impacto opcional acima da zona da legenda (44% da altura)
  if (cue.texto) {
    const txt = String(cue.texto).trim();
    ctx.save();
    ctx.font = `800 ${Math.round(96 * sc)}px Poppins, "DejaVu Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(6, 18 * sc);
    ctx.strokeStyle = '#060501';
    ctx.strokeText(txt, W * 0.5, H * 0.44);
    ctx.fillStyle = accent;
    ctx.fillText(txt, W * 0.5, H * 0.44);
    ctx.restore();
  }

  return {
    active: true,
    estilo,
    step,
    frames: cue.frames,
    texto: cue.texto || '',
  };
}

/**
 * Desenha speedlines brancas limpas preservando 100% livre a zona morta da legenda (66%..78%).
 */
export function drawSpeedlines(ctx, alpha, f, W, H) {
  if (!alpha || alpha <= 0.01) return;
  const sc = W / 1080;
  ctx.save();
  // Mantem a faixa 65%..79% (zona morta da legenda) totalmente limpa
  ctx.beginPath();
  ctx.rect(0, 0, W, H * 0.65);
  ctx.rect(0, H * 0.79, W, H * 0.21);
  ctx.clip();

  ctx.translate(W * 0.5, H * 0.41);
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.86 * clamp(alpha, 0, 1)).toFixed(3)})`;
  ctx.lineCap = 'round';
  const count = 36;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.sin(i * 17.3) * 0.04;
    const r0 = W * (0.37 + 0.07 * Math.abs(Math.sin(i * 7.1 + f * 0.6)));
    const r1 = W * (0.90 + 0.26 * Math.abs(Math.cos(i * 5.3)));
    ctx.lineWidth = sc * (3.5 + (i % 3) * 2.5);
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * HUD tecnico discreto para modos termico e raio-X (sempre acima de 44%, longe da legenda).
 */
export function drawSensorOverlay2D(ctx, activeCues, f, W, H) {
  if (!activeCues) return;
  const sc = W / 1080;
  const fontFamily = 'Poppins, "DejaVu Sans", sans-serif';

  if (activeCues.termico && activeCues.thermalStrength > 0.02) {
    const cue = activeCues.termico;
    const a = clamp(activeCues.thermalStrength, 0, 1);
    const barW = Math.round(28 * sc);
    const barH = Math.round(280 * sc);
    const bx = W - Math.round(78 * sc);
    const by = Math.round(H * 0.14);

    ctx.save();
    ctx.globalAlpha = a;
    const grad = ctx.createLinearGradient(0, by, 0, by + barH);
    grad.addColorStop(0.0, '#FFFDE8');
    grad.addColorStop(0.28, '#F4B732');
    grad.addColorStop(0.55, '#D92B3A');
    grad.addColorStop(0.80, '#5B127D');
    grad.addColorStop(1.0, '#080C2E');

    roundRectPath(ctx, bx, by, barW, barH, 10 * sc);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(2, 3 * sc);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.stroke();

    ctx.font = `800 ${Math.round(24 * sc)}px ${fontFamily}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#060501';
    ctx.lineWidth = Math.max(3, 6 * sc);
    const tMax = `${cue.temp_max !== undefined ? cue.temp_max : 92} C`;
    const tMin = `${cue.temp_min !== undefined ? cue.temp_min : 22} C`;
    ctx.strokeText(tMax, bx - 14 * sc, by + 12 * sc);
    ctx.fillStyle = REA_PALETTE.gold;
    ctx.fillText(tMax, bx - 14 * sc, by + 12 * sc);

    ctx.strokeText(tMin, bx - 14 * sc, by + barH - 12 * sc);
    ctx.fillStyle = '#9EC5FF';
    ctx.fillText(tMin, bx - 14 * sc, by + barH - 12 * sc);

    const badgeText = String(cue.rotulo || 'MODO TERMICO').toUpperCase();
    const bw = Math.round(270 * sc);
    const bh = Math.round(52 * sc);
    const rx = Math.round(48 * sc);
    const ry = Math.round(H * 0.075);
    roundRectPath(ctx, rx, ry, bw, bh, 14 * sc);
    ctx.fillStyle = 'rgba(10, 15, 28, 0.85)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, 3 * sc);
    ctx.strokeStyle = REA_PALETTE.gold;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = REA_PALETTE.gold;
    ctx.fillText(badgeText, rx + bw * 0.5, ry + bh * 0.52);
    ctx.restore();
  }

  if (activeCues.raiox && activeCues.xrayStrength > 0.02) {
    const cue = activeCues.raiox;
    const a = clamp(activeCues.xrayStrength, 0, 1);

    ctx.save();
    ctx.globalAlpha = a * 0.85;
    // Linha de varredura deterministica na faixa superior/media
    const scanY = H * (0.12 + 0.46 * ((f * 0.045) % 1));
    ctx.strokeStyle = 'rgba(60, 229, 255, 0.65)';
    ctx.lineWidth = Math.max(2, 4 * sc);
    ctx.beginPath();
    ctx.moveTo(W * 0.06, scanY);
    ctx.lineTo(W * 0.94, scanY);
    ctx.stroke();

    // Badge RAIO-X com borda completa nos 4 lados
    const badgeText = String(cue.rotulo || 'MODO RAIO-X').toUpperCase();
    const bw = Math.round(250 * sc);
    const bh = Math.round(52 * sc);
    const rx = Math.round(48 * sc);
    const ry = Math.round(H * 0.075);
    roundRectPath(ctx, rx, ry, bw, bh, 14 * sc);
    ctx.fillStyle = 'rgba(4, 19, 34, 0.88)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, 3 * sc);
    ctx.strokeStyle = REA_PALETTE.xrayCyan;
    ctx.stroke();
    ctx.font = `800 ${Math.round(24 * sc)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = REA_PALETTE.xrayCyan;
    ctx.fillText(badgeText, rx + bw * 0.5, ry + bh * 0.52);
    ctx.restore();
  }
}

/**
 * Fallback opcional para modo 2D puro (quando nao ha shader WebGL ativo):
 * aplica tintura termica ou raio-X suave sobre o canvas 2D antes dos overlays.
 */
export function applyCanvas2DSensorFallback(ctx, activeCues, W, H) {
  if (!activeCues) return;
  if (activeCues.thermalStrength > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.55 * activeCues.thermalStrength;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#D92B3A');
    g.addColorStop(0.5, '#F4B732');
    g.addColorStop(1, '#3B1170');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (activeCues.xrayStrength > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.65 * activeCues.xrayStrength;
    ctx.fillStyle = '#1898C8';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/**
 * Executa toda a camada #overlay REA para o quadro `f` de forma deterministica.
 */
export function renderReaOverlay(ctx, { f, fps = 30, W, H, blocks, cues, extraSpeedlines = 0 }) {
  const t = f / fps;
  ctx.clearRect(0, 0, W, H);

  const activeCues = resolveActiveCues(cues, f, fps);
  const speedAlpha = Math.max(Number(extraSpeedlines || 0), activeCues.speedlinesAlpha);

  if (speedAlpha > 0.01) {
    drawSpeedlines(ctx, speedAlpha, f, W, H);
  }

  let impactMeta = { active: false };
  if (activeCues.impacto) {
    impactMeta = drawImpactFrame(ctx, activeCues.impacto, W, H);
  } else {
    drawSensorOverlay2D(ctx, activeCues, f, W, H);
  }

  const diagramMeta = activeCues.impacto
    ? { active: false, yMinPct: null, yMaxPct: null, overlapsCaptionZone: false }
    : drawMiniDiagram2D(ctx, activeCues.diagrama, W, H);

  const captionMeta = drawReaCaptions(ctx, blocks, t, W, H);

  return {
    frame: f,
    t: Number(t.toFixed(4)),
    caption: captionMeta,
    diagram: diagramMeta,
    impact: impactMeta,
    thermalStrength: Number(activeCues.thermalStrength.toFixed(3)),
    xrayStrength: Number(activeCues.xrayStrength.toFixed(3)),
    speedlinesAlpha: Number(speedAlpha.toFixed(3)),
  };
}

export const REAOverlay = {
  REA_PALETTE,
  REA_SAFE_ZONES,
  buildReaCaptionBlocks,
  getActiveReaCaption,
  drawReaCaptions,
  resolveActiveCues,
  drawMiniDiagram2D,
  drawImpactFrame,
  drawSpeedlines,
  drawSensorOverlay2D,
  applyCanvas2DSensorFallback,
  renderReaOverlay,
};

if (typeof window !== 'undefined') {
  window.REAOverlay = REAOverlay;
}

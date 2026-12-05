/*
 * ep22_lingua_superpoder/scenes.js : "E se sua lingua destravasse o modo turbo?"
 *
 * Fabrica Zeca v3.1 ultra-curto (20s-25s, 6 segmentos, 65 palavras,
 * Frame 0.0s no Caos, HUD TV-First, props 100% ancorados, silencio_pre real,
 * enquete visual muda 1 vs 2 com entrada instantanea no fecho_enquete,
 * loop invisivel: fecho emenda no gancho).
 *
 * Estrutura copiada de fabrica_v2/episodios/ep17_sangue_azul/scenes.js:
 * mesmo IIFE, mesmos helpers, mesmo contrato SC (transition, keys, ev, hud,
 * draw) e mesmo root.SCENES = SC. Sem imports novos, sem aleatoriedade,
 * sem relogio, zero emojis, zero travessoes.
 */

(function (root) {
  'use strict';

  const W = 1080, H = 1920;
  const B = root.Beto;
  const HUD = root.HUD;
  const INK = '#0B0F19';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const eOut = k => 1 - Math.pow(1 - k, 3);
  const eIn = k => k * k * k;
  const eIO = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const eBack = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  function kf(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t <= b[0]) {
        const k = clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1);
        return lerp(a[1], b[1], b[2] ? b[2](k) : eIO(k));
      }
    }
    return keys[keys.length - 1][1];
  }

  function hits(t, list) {
    let a = 0;
    for (let i = 0; i < list.length; i++) {
      const h = list[i], dt = t - h.t;
      if (dt >= 0 && dt < h.d) a = Math.max(a, h.a * Math.pow(1 - dt / h.d, 2));
    }
    return a;
  }

  function applyCam(ctx, cam, t) {
    let sx = 0, sy = 0;
    if (cam.shake > 0.2) {
      sx = Math.sin(t * 74) * cam.shake;
      sy = Math.cos(t * 62 + 1.2) * cam.shake * 0.72;
    }
    ctx.translate(W / 2 + sx, H / 2 + sy);
    if (cam.r) ctx.rotate(cam.r);
    ctx.scale(cam.z || 1, cam.z || 1);
    ctx.translate(-(cam.x === undefined ? W / 2 : cam.x), -(cam.y === undefined ? H / 2 : cam.y));
  }

  function vGrad(ctx, stops) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }

  function fillScreen(ctx, style) { ctx.fillStyle = style; ctx.fillRect(0, 0, W, H); }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function outlined(ctx, fill, lw) {
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = lw || 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  }

  function label(ctx, txt, x, y, size, fill, align, font) {
    const sz = Math.max(34, size || 40);
    ctx.save();
    ctx.font = `900 ${sz}px ${font || HUD.FONT_DISPLAY}`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (fill !== INK) {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(7, sz * 0.16);
      ctx.strokeStyle = INK; ctx.strokeText(txt, x, y);
    }
    ctx.fillStyle = fill; ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color.replace('A', String(a)));
    g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function contactShadow(ctx, x, y, w, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function speedLines(ctx, cx, cy, count, innerR, outerR, col, alpha, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + hash(i * 11) * 0.12;
      const r0 = innerR + hash(i * 19) * 70;
      const r1 = outerR + hash(i * 23) * 140;
      ctx.lineWidth = 5 + (i % 3) * 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Banner seguro em espaco de tela abaixo do HUD superior (sempre registrado no auditLayout). */
  function drawTopSafeBanner(ctx, cx, cy, w, h, borderCol, txt, txtCol, sz, rot) {
    if (HUD.registerBox) HUD.registerBox('banner', cx - w / 2, cy - h / 2, w, h, txt);
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    rr(ctx, -w / 2, -h / 2, w, h, 24);
    ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = borderCol || '#FFD400'; ctx.stroke();
    rr(ctx, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 17);
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.stroke();
    label(ctx, txt, 0, 4, Math.max(38, sz || 64), txtCol || '#FFD400', 'center', HUD.FONT_DISPLAY);
    ctx.restore();
  }

  function pelvisFromFeet(feetY, scale) { return feetY - B.STAND_PELVIS * (scale || 1); }

  // ===================================================================== PROPS E CENARIO DO SABOR

  /** Mundo do sabor: gradiente colorido, frutas flutuando e piso. */
  function drawTaste(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#F472B6'], [0.5, '#A855F7'], [1, '#4C1D95']]));
    // Frutas flutuando (deterministico, sem aleatoriedade)
    for (let i = 0; i < 5; i++) {
      const ph = ((t * 0.08 + i * 0.21) % 1 + 1) % 1;
      const fy = 1100 - ph * 900;
      const fx = 120 + i * 210 + Math.sin(ph * 5 + i) * 16;
      if (i % 2 === 0) {
        ctx.beginPath(); ctx.arc(fx, fy, 34, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239,68,68,0.85)'; ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(fx, fy, 30, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(233,213,255,0.85)'; ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      }
    }
    // Piso
    ctx.fillStyle = '#1E1B4B'; ctx.fillRect(-160, 1260, W + 320, 660);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1260); ctx.lineTo(W + 160, 1260); ctx.stroke();
    if (o.shake > 0.2) {
      ctx.save(); ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#EC4899'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /** Zeca via engine Beto.draw, com pose e expressao vindas de st (track). */
  function drawZeca(ctx, st, opts) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));
  }

  /** Lingua grande em modo turbo (ancorada no centro). */
  function drawTongue(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-70, -120);
    ctx.quadraticCurveTo(0, -160, 70, -120);
    ctx.quadraticCurveTo(95, -40, 80, 60);
    ctx.quadraticCurveTo(60, 140, 0, 140);
    ctx.quadraticCurveTo(-60, 140, -80, 60);
    ctx.quadraticCurveTo(-95, -40, -70, -120);
    ctx.closePath();
    outlined(ctx, '#F472B6', 7);
    // Linha central da lingua
    ctx.strokeStyle = '#BE185D'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, 110); ctx.stroke();
    ctx.restore();
  }

  /** Fruta: 'apple' (maca vermelha) ou 'onion' (cebola clara). */
  function drawFruit(ctx, x, y, r, kind) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    outlined(ctx, kind === 'apple' ? '#EF4444' : '#E9D5FF', 6);
    if (kind === 'apple') {
      ctx.strokeStyle = '#166534'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(14, -r - 34); ctx.stroke();
    } else {
      ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 5;
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath(); ctx.arc(0, 0, r * i / 3, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Cards mudos da enquete 1 vs 2, com entrada INSTANTANEA no inicio do fecho_enquete (sem pop-in, sem atraso). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // Titulo da pergunta acima dos cards (zona segura, y=372, abaixo do HUD que termina em 310)
    if (HUD.registerBox) HUD.registerBox('banner', 540 - 360, 344, 720, 56, 'ENROLA OU NAO?');
    label(ctx, 'ENROLA OU NAO?', 540, 372, 44, '#FFD400', 'center', HUD.FONT_DISPLAY);

    // CARD 1 (ESQUERDA): 1: ENROLO A LINGUA -> x=62..438, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 62, 420, 376, 380, '1: ENROLO A LINGUA');
    ctx.save();
    ctx.translate(250, 610);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -131, 48, INK);
    label(ctx, 'ENROLO', 0, 40, 44, '#FFD400');
    label(ctx, 'A LINGUA', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: NEM COM REZA BRABA -> x=516..892, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 516, 420, 376, 380, '2: NEM COM REZA BRABA');
    ctx.save();
    ctx.translate(704, 610);
    if (act2) glow(ctx, 0, 0, 230, 'rgba(239,68,68,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act2 ? 8 : 5;
    ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    label(ctx, '2', -132, -131, 48, '#FFFFFF');
    label(ctx, 'NEM COM', 0, 40, 44, '#FCA5A5');
    label(ctx, 'REZA BRABA', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // Selo central "OU"
    ctx.save();
    ctx.beginPath(); ctx.arc(477, 610, 34, 0, Math.PI * 2); outlined(ctx, '#FFD400', 6);
    label(ctx, 'OU', 477, 613, 36, INK);
    ctx.restore();
  }

  /** Entrada instantanea: a enquete comeca exatamente em S.start('fecho_enquete'). */
  function getPollStart(S) {
    return S.start('fecho_enquete');
  }

  // ===================================================================== CENAS (6 SEGMENTOS)
  const SC = {};


  // ------------------------------------------------------------- 1. GANCHO (t=0.0s LINGUA DESTRAVOU O MODO TURBO + 90% DO SABOR!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'língua'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'boca'), pose: 'crouch_charge', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'língua'),
        S.c('gancho', 'boca'),
        S.c('gancho', 'turbo')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'MODO TURBO', badgeT: S.start('gancho'),
          label: 'SABOR', value: '90%', progress: 0.4, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tLin = S.c('gancho', 'língua'), tBoc = S.c('gancho', 'boca');
      if (root.FX.impactFrame(ctx, t, tBoc, 2)) return;
      drawTaste(ctx, t, { shake: 0 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tLin, 1.0], [tBoc, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: tBoc, a: 30, d: 0.34 }])
      }, [
        { t: tBoc, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      speedLines(ctx, 540, 960, 28, 190, 1180, '#FEF08A', 0.30, t * 1.2);
      // Zeca no centro, lingua destravando em modo turbo
      const zx = 540, scZ = 1.14;
      const sq = B.squashPop(t, tBoc, 0.32, 0.28);
      contactShadow(ctx, zx, 1268, 130, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'gancho' },
        rim: { color: '#FFD400', dir: [1, -0.4] }
      });
      // Lingua gigante surge em modo turbo
      const tonK = eBack(clamp((t - (tBoc - 0.1)) / 0.22, 0, 1));
      if (tonK > 0.05) {
        drawTongue(ctx, 540, 760, Math.max(0.05, tonK) * 1.0, t);
      }
      ctx.restore();
      // Banner seguro no topo (fora do zoom da camera)
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 760, 126, '#FFD400', 'MODO TURBO!', '#FFD400', 72, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. PRESSAO (ENROLA A LINGUA + GOSTO EXPLODE!)
  SC.pressao = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('pressao'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'enrola'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('pressao', 'língua'), pose: 'flex', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'explodir'), pose: 'flex', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('pressao'),
        S.c('pressao', 'enrola'),
        S.c('pressao', 'língua'),
        S.c('pressao', 'explodir')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'GOSTO!', badgeT: S.start('pressao'),
          label: 'LINGUA', value: 'TURBO', progress: 0.95, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('pressao'), s1 = S.end('pressao');
      const tEnr = S.c('pressao', 'enrola'), tExp = S.c('pressao', 'explodir');
      drawTaste(ctx, t, { shake: 6 });
      ctx.save();
      root.FX.punchIn(ctx, t, tExp, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tExp, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tEnr, a: 22, d: 0.28 }, { t: tExp, a: 26, d: 0.34 }])
      }, t);
      speedLines(ctx, 600, 880, 28, 220, 1180, '#FFD400', 0.26, t * 1.1);
      // Zeca enrolando a lingua, lingua gigante vibrando
      const zx = 540, scZ = 1.04;
      const sq = B.squashPop(t, tExp, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 148, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'pressao' },
        rim: { color: '#EF4444', dir: [0, -1] }
      });
      const wob = Math.sin(t * 5) * 8;
      drawTongue(ctx, 540 + wob, 760, 1.15, t);
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 860, 126, '#EF4444', 'GOSTO EXPLODINDO!', '#FFFFFF', 58, 0);
    }
  };

  // ------------------------------------------------------------- 3. CAOS_SOCIAL (TAPA O NARIZ + A MACA VIRA CEBOLA!)
  SC.caos_social = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('caos_social'), pose: 'crouch_charge', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'tapa'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('caos_social', 'maçã'), pose: 'dodge_lean', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'cebola'), pose: 'look_down', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('caos_social'),
        S.c('caos_social', 'tapa'),
        S.c('caos_social', 'maçã'),
        S.c('caos_social', 'cebola')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'MACA OU CEBOLA?', badgeT: S.start('caos_social'),
          label: 'SABOR', value: 'CEBOLA', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('caos_social'), s1 = S.end('caos_social');
      const tTap = S.c('caos_social', 'tapa'), tCeb = S.c('caos_social', 'cebola');
      drawTaste(ctx, t, { shake: 4 });
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tCeb, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tTap, a: 20, d: 0.28 }, { t: tCeb, a: 22, d: 0.3 }])
      }, t);
      const zx = 540, scZ = 1.06;
      const sq = B.squashPop(t, tTap, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 140, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'caos_social' },
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      // Maca some e vira cebola quando o nariz tapa
      const morK = clamp((t - (tCeb - 0.2)) / 0.24, 0, 1);
      ctx.save();
      ctx.globalAlpha = clamp(1 - morK, 0, 1);
      drawFruit(ctx, 300, 900, 90, 'apple');
      ctx.restore();
      if (morK > 0.05) {
        ctx.save();
        ctx.globalAlpha = clamp(morK, 0, 1);
        drawFruit(ctx, 780, 900, 90, 'onion');
        ctx.restore();
        label(ctx, 'CEBOLA!', 780, 1060, 44, '#FFFFFF');
      }
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 860, 126, '#84CC16', 'MACA VIROU CEBOLA!', '#FFFFFF', 58, 0);
    }
  };

  // ------------------------------------------------------------- 4. FATOS_INSANOS (DEZ MIL PAPILAS + O CHEIRO MANDA NO SABOR!)
  SC.fatos_insanos = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'língua'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'papilas'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'sabor'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'língua'),
        S.c('fatos_insanos', 'papilas'),
        S.c('fatos_insanos', 'sabor')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: '10 MIL PAPILAS', badgeT: S.start('fatos_insanos'),
          label: 'LINGUA', value: 'PAPILAS', progress: 0.8, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tLin = S.c('fatos_insanos', 'língua'), tPap = S.c('fatos_insanos', 'papilas'), tSab = S.c('fatos_insanos', 'sabor');
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.5, '#0C4A6E'], [1, '#082F49']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tSab, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tPap, a: 16, d: 0.26 }])
      }, t);
      speedLines(ctx, 540, 960, 24, 200, 1100, '#FCA5A5', 0.22, t * 0.9);
      // Diagrama: lingua com dez mil papilas e o cheiro mandando no sabor
      const flow = clamp((t - tLin) / Math.max(0.5, tSab - tLin), 0, 1);
      // Lingua com papilas (pontos deterministicos)
      drawTongue(ctx, 330, 980, 0.85, t);
      for (let i = 0; i < 6; i++) {
        const px = 300 + (i % 3) * 30, py = 920 + Math.floor(i / 3) * 60;
        ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#FDE047'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      }
      label(ctx, '10 MIL PAPILAS', 330, 1160, 36, '#FFFFFF');
      // Seta para o cheiro
      ctx.strokeStyle = '#0EA5E9'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(480, 980); ctx.lineTo(640, 980); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(610, 950); ctx.lineTo(660, 980); ctx.lineTo(610, 1010); ctx.closePath();
      outlined(ctx, '#0EA5E9', 6);
      // Cheiro mandando no sabor
      const cheK = eBack(clamp(flow, 0, 1));
      ctx.save(); ctx.translate(800, 980); ctx.scale(Math.max(0.05, cheK), Math.max(0.05, cheK));
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); outlined(ctx, '#A855F7', 7);
      label(ctx, 'CHEIRO', 0, 0, 40, '#FFFFFF');
      ctx.restore();
      label(ctx, 'MANDA NO SABOR', 800, 1160, 36, '#FFFFFF');
      // Zeca pequeno apontando o diagrama no canto inferior
      const zx = 540, scZ = 0.62;
      contactShadow(ctx, zx, 1270, 90, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, t,
        lipSync: { seg: 'fatos_insanos' },
        rim: { color: '#FCA5A5', dir: [-1, -0.4] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', '10 MIL PAPILAS!', '#FFFFFF', 64, 0);
    }
  };

  // ------------------------------------------------------------- 5. PAYOFF (SILENCIO 0.22s + PROVA DE OLHOS FECHADOS E ACERTA TUDO!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'olhos'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'acerta'), pose: 'jump_up', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'olhos'),
        S.c('payoff', 'acerta'),
        S.c('payoff', 'errar')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'ACERTA TUDO', badgeT: S.start('payoff'),
          label: 'PROVA', value: '100%', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tOlh = S.c('payoff', 'olhos'), tAce = S.c('payoff', 'acerta');
      drawTaste(ctx, t, { shake: 8 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tOlh, 1.04], [tAce, 1.16, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tAce, a: 28, d: 0.36 }])
      }, [
        { t: tAce, dur: 0.26, x: 540, y: 900, z: 1.26, shake: 20 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      const zx = 540, scZ = 1.12;
      const sq = B.squashPop(t, tAce, 0.3, 0.26);
      contactShadow(ctx, zx, 1268, 132, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'payoff' },
        rim: { color: '#84CC16', dir: [0, -1] }
      });
      // Dois checks verdes gigantes quando ele acerta tudo
      const chkK = clamp((t - tAce) / 0.22, 0, 1);
      if (chkK > 0) {
        ctx.save();
        ctx.globalAlpha = clamp(chkK, 0, 1);
        ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(250, 900); ctx.lineTo(310, 960); ctx.lineTo(410, 840); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(670, 900); ctx.lineTo(730, 960); ctx.lineTo(830, 840); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      const pulse = 1 + 0.03 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'ACERTA TUDO!', '#FFFFFF', 70, 0);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 6. FECHO_ENQUETE (ENQUETE MUDA 1 VS 2 INSTANTANEA + LOOP INVISIVEL!)
  SC.fecho_enquete = {
    transition: 'cut',
    pollRange(S) {
      return { t0: getPollStart(S), t1: S.end('fecho_enquete') };
    },
    keys(S) {
      return [
        { t: S.start('fecho_enquete'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'língua'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'quieta'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'língua'),
        S.c('fecho_enquete', 'quieta')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'E AGORA?', badgeT: S.start('fecho_enquete'),
          label: 'ENQUETE', value: '1 OU 2', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fecho_enquete'), s1 = S.end('fecho_enquete');
      const tLin = S.c('fecho_enquete', 'língua'), tQui = S.c('fecho_enquete', 'quieta');
      const tPoll = getPollStart(S);
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.48, '#3B0764'], [1, '#09090B']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#FFD400', 0.22, t * 0.9);
      // Piso firme para ancorar o Zeca
      ctx.fillStyle = '#0B1120'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();
      // Cards mudos da enquete 1 vs 2 na zona segura (entrada instantanea em tPoll = inicio do segmento)
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, tQui);
      }
      // Zeca no centro-direita olhando para a camera
      const sq = B.squashPop(t, tLin, 0.24, 0.14) * B.squashPop(t, tQui, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tQui, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tQui, a: 12, d: 0.24 }])
      }, t);
      const zx = 540;
      glow(ctx, zx, 1085, 225, 'rgba(255,212,0,A)', 0.28);
      contactShadow(ctx, zx, 1270, 122, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, 0.88), scale: 0.88, squash: sq, t,
        lipSync: { seg: 'fecho_enquete' },
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      ctx.restore();
    }
  };

  root.SCENES = SC;

})(typeof window !== 'undefined' ? window : globalThis);

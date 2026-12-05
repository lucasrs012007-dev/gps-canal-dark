/*
 * ep21_segurar_xixi_72h/scenes.js : "E se voce segurasse o xixi por 72 horas?"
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

  // ===================================================================== PROPS E CENARIO DA RUA

  /** Rua no por do sol: predios, janelas acesas e asfalto com faixa. */
  function drawStreet(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#FDE68A'], [0.5, '#FB923C'], [1, '#7C2D12']]));
    // Predios
    ctx.fillStyle = '#475569';
    ctx.fillRect(40, 500, 200, 760);
    ctx.fillStyle = '#334155';
    ctx.fillRect(820, 420, 220, 840);
    // Janelas acesas
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(80 + i * 60, 560 + (i % 2) * 120, 34, 44);
      ctx.fillRect(860 + i * 60, 500 + (i % 2) * 140, 34, 44);
    }
    // Rua
    ctx.fillStyle = '#1F2937'; ctx.fillRect(-160, 1260, W + 320, 660);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1260); ctx.lineTo(W + 160, 1260); ctx.stroke();
    // Faixa tracejada da rua
    ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 10; ctx.setLineDash([60, 50]);
    ctx.beginPath(); ctx.moveTo(-160, 1560); ctx.lineTo(W + 160, 1560); ctx.stroke();
    ctx.setLineDash([]);
    if (o.shake > 0.2) {
      ctx.save(); ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#F97316'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /** Zeca via engine Beto.draw, com pose e expressao vindas de st (track). */
  function drawZeca(ctx, st, opts) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));
  }

  /** Carro simples parado no transito (ancorado no asfalto). */
  function drawCar(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    rr(ctx, -140, -50, 280, 90, 24);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    rr(ctx, -80, -110, 160, 70, 18);
    ctx.fillStyle = '#BAE6FD'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(-80, 40, 34, 0, Math.PI * 2); outlined(ctx, '#111827', 5);
    ctx.beginPath(); ctx.arc(80, 40, 34, 0, Math.PI * 2); outlined(ctx, '#111827', 5);
    ctx.restore();
  }

  /** Medidor vertical da bexiga (enche com k de 0 a 1). */
  function drawBladderGauge(ctx, x, y, w, h, k) {
    ctx.save();
    rr(ctx, x - w / 2, y - h / 2, w, h, 20);
    ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#FFD400'; ctx.stroke();
    const fh = (h - 24) * clamp(k, 0, 1);
    if (fh > 4) {
      ctx.fillStyle = '#FACC15';
      rr(ctx, x - w / 2 + 12, y + h / 2 - 12 - fh, w - 24, fh, 12); ctx.fill();
    }
    label(ctx, 'BEXIGA', x, y - h / 2 - 40, 40, '#FFD400');
    ctx.restore();
  }

  /** Cards mudos da enquete 1 vs 2, com entrada INSTANTANEA no inicio do fecho_enquete (sem pop-in, sem atraso). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // Titulo da pergunta acima dos cards (zona segura, y=372, abaixo do HUD que termina em 310)
    if (HUD.registerBox) HUD.registerBox('banner', 540 - 360, 344, 720, 56, 'AGUENTA QUANTO?');
    label(ctx, 'AGUENTA QUANTO?', 540, 372, 44, '#FFD400', 'center', HUD.FONT_DISPLAY);

    // CARD 1 (ESQUERDA): 1: QUASE EXPLODI -> x=62..438, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 62, 420, 376, 380, '1: QUASE EXPLODI');
    ctx.save();
    ctx.translate(250, 610);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -131, 48, INK);
    label(ctx, 'QUASE', 0, 40, 44, '#FFD400');
    label(ctx, 'EXPLODI', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: MAXIMO 10 MIN -> x=516..892, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 516, 420, 376, 380, '2: MAXIMO 10 MIN');
    ctx.save();
    ctx.translate(704, 610);
    if (act2) glow(ctx, 0, 0, 230, 'rgba(239,68,68,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act2 ? 8 : 5;
    ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    label(ctx, '2', -132, -131, 48, '#FFFFFF');
    label(ctx, 'MAXIMO', 0, 40, 44, '#FCA5A5');
    label(ctx, '10 MIN', 0, 94, 44, '#FFFFFF');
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


  // ------------------------------------------------------------- 1. GANCHO (t=0.0s SEGUROU O XIXI NO TRANSITO... 72 HORAS!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'segurou'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'horas'), pose: 'crouch_charge', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'segurou'),
        S.c('gancho', 'horas'),
        S.c('gancho', 'trânsito')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: '72 HORAS', badgeT: S.start('gancho'),
          label: 'BEXIGA', value: 'CHEIA', progress: 0.4, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tSeg = S.c('gancho', 'segurou'), tHor = S.c('gancho', 'horas');
      if (root.FX.impactFrame(ctx, t, tHor, 2)) return;
      drawStreet(ctx, t, { shake: 0 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tSeg, 1.0], [tHor, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: tHor, a: 30, d: 0.34 }])
      }, [
        { t: tHor, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      speedLines(ctx, 540, 960, 28, 190, 1180, '#FEF08A', 0.30, t * 1.2);
      // Carros parados no transito atras do Zeca
      drawCar(ctx, 210, 1420, 0.9, '#EF4444');
      drawCar(ctx, 880, 1420, 0.9, '#3B82F6');
      // Zeca no centro, segurando com as pernas cruzadas
      const zx = 540, scZ = 1.14;
      const sq = B.squashPop(t, tHor, 0.32, 0.28);
      contactShadow(ctx, zx, 1268, 130, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'gancho' },
        rim: { color: '#FFD400', dir: [1, -0.4] }
      });
      ctx.restore();
      // Banner seguro no topo (fora do zoom da camera)
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 860, 126, '#FFD400', '72 HORAS SEGURANDO!', '#FFD400', 58, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. PRESSAO (BEXIGA ESTUFA + NAO TEM BANHEIRO NENHUM!)
  SC.pressao = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('pressao'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'bexiga'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('pressao', 'estufa'), pose: 'flex', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'banheiro'), pose: 'flex', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('pressao'),
        S.c('pressao', 'bexiga'),
        S.c('pressao', 'estufa'),
        S.c('pressao', 'banheiro')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'SEM BANHEIRO', badgeT: S.start('pressao'),
          label: 'BEXIGA', value: '500 ML', progress: 0.95, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('pressao'), s1 = S.end('pressao');
      const tBex = S.c('pressao', 'bexiga'), tBan = S.c('pressao', 'banheiro');
      drawStreet(ctx, t, { shake: 6 });
      ctx.save();
      root.FX.punchIn(ctx, t, tBan, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tBan, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tBex, a: 22, d: 0.28 }, { t: tBan, a: 26, d: 0.34 }])
      }, t);
      speedLines(ctx, 600, 880, 28, 220, 1180, '#FFD400', 0.26, t * 1.1);
      // Zeca estufado, medidor da bexiga enchendo na lateral
      const zx = 480, scZ = 1.04;
      const sq = B.squashPop(t, tBan, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 148, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'pressao' },
        rim: { color: '#EF4444', dir: [0, -1] }
      });
      const fillK = clamp((t - tBex) / Math.max(0.5, tBan - tBex), 0, 1);
      drawBladderGauge(ctx, 900, 700, 90, 320, 0.4 + 0.55 * fillK);
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 860, 126, '#EF4444', 'BEXIGA ESTUFANDO!', '#FFFFFF', 58, 0);
    }
  };

  // ------------------------------------------------------------- 3. CAOS_SOCIAL (CRUZA AS PERNAS, REZA E FINGE QUE TA TUDO BEM!)
  SC.caos_social = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('caos_social'), pose: 'crouch_charge', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'cruza'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('caos_social', 'reza'), pose: 'dodge_lean', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'finge'), pose: 'look_down', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('caos_social'),
        S.c('caos_social', 'cruza'),
        S.c('caos_social', 'reza'),
        S.c('caos_social', 'finge')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'SEGURA!', badgeT: S.start('caos_social'),
          label: 'BEXIGA', value: 'NO LIMITE', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('caos_social'), s1 = S.end('caos_social');
      const tCru = S.c('caos_social', 'cruza'), tFin = S.c('caos_social', 'finge');
      drawStreet(ctx, t, { shake: 4 });
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tFin, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tCru, a: 20, d: 0.28 }, { t: tFin, a: 22, d: 0.3 }])
      }, t);
      drawCar(ctx, 210, 1420, 0.9, '#EF4444');
      drawCar(ctx, 880, 1420, 0.9, '#3B82F6');
      const zx = 560, scZ = 1.06;
      const sq = B.squashPop(t, tCru, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 140, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'caos_social' },
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      // Medidor no limite, tremendo
      drawBladderGauge(ctx, 900, 700, 90, 320, 0.95 + 0.05 * Math.sin(t * 12));
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'CRUZA AS PERNAS!', '#FFFFFF', 64, 0);
    }
  };

  // ------------------------------------------------------------- 4. FATOS_INSANOS (BEXIGA CABE MEIO LITRO + ESFINCTER ABRE SOZINHO!)
  SC.fatos_insanos = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'bexiga'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'esfíncter'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'salvar'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'bexiga'),
        S.c('fatos_insanos', 'esfíncter'),
        S.c('fatos_insanos', 'salvar')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'ESFINCTER!', badgeT: S.start('fatos_insanos'),
          label: 'BEXIGA', value: 'MEIO LITRO', progress: 0.8, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tBex = S.c('fatos_insanos', 'bexiga'), tEsf = S.c('fatos_insanos', 'esfíncter'), tSal = S.c('fatos_insanos', 'salvar');
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.5, '#0C4A6E'], [1, '#082F49']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tSal, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tEsf, a: 16, d: 0.26 }])
      }, t);
      speedLines(ctx, 540, 960, 24, 200, 1100, '#FCA5A5', 0.22, t * 0.9);
      // Diagrama: bexiga cheia de meio litro e a valvula do esfincter abrindo
      const flow = clamp((t - tBex) / Math.max(0.5, tSal - tBex), 0, 1);
      // Bexiga (balao azul)
      ctx.beginPath(); ctx.ellipse(330, 980, 130, 150, 0, 0, Math.PI * 2);
      outlined(ctx, '#38BDF8', 7);
      label(ctx, 'BEXIGA', 330, 980, 40, '#FFFFFF');
      label(ctx, '500 ML', 330, 1160, 38, '#FFFFFF');
      // Seta para a valvula
      ctx.strokeStyle = '#0EA5E9'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(480, 980); ctx.lineTo(640, 980); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(610, 950); ctx.lineTo(660, 980); ctx.lineTo(610, 1010); ctx.closePath();
      outlined(ctx, '#0EA5E9', 6);
      // Valvula do esfincter (abre com o fluxo)
      const valK = eBack(clamp(flow, 0, 1));
      ctx.save(); ctx.translate(800, 980); ctx.scale(Math.max(0.05, valK), Math.max(0.05, valK));
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); outlined(ctx, '#FACC15', 7);
      label(ctx, 'ESFINCTER', 0, 0, 36, '#FFFFFF');
      ctx.restore();
      label(ctx, 'ABRE SOZINHO', 800, 1160, 38, '#FFFFFF');
      // Zeca pequeno apontando o diagrama no canto inferior
      const zx = 540, scZ = 0.62;
      contactShadow(ctx, zx, 1270, 90, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, t,
        lipSync: { seg: 'fatos_insanos' },
        rim: { color: '#FCA5A5', dir: [-1, -0.4] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'MEIO LITRO!', '#FFFFFF', 72, 0);
    }
  };

  // ------------------------------------------------------------- 5. PAYOFF (SILENCIO 0.22s + O CORPO DESLIGA O FREIO!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'desliga'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'licença'), pose: 'jump_up', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'desliga'),
        S.c('payoff', 'freio'),
        S.c('payoff', 'licença')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'DESLIGOU O FREIO', badgeT: S.start('payoff'),
          label: 'XIXI', value: '100%', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tDes = S.c('payoff', 'desliga'), tLic = S.c('payoff', 'licença');
      drawStreet(ctx, t, { shake: 8 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tDes, 1.04], [tLic, 1.16, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tLic, a: 28, d: 0.36 }])
      }, [
        { t: tLic, dur: 0.26, x: 540, y: 900, z: 1.26, shake: 20 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      const zx = 540, scZ = 1.12;
      const sq = B.squashPop(t, tLic, 0.3, 0.26);
      contactShadow(ctx, zx, 1268, 132, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'payoff' },
        rim: { color: '#84CC16', dir: [0, -1] }
      });
      // Gotas caindo quando o freio desliga (deterministico, sem aleatoriedade)
      const dropK = clamp((t - tLic) / 0.22, 0, 1);
      if (dropK > 0) {
        for (let i = 0; i < 5; i++) {
          const ph = ((dropK * 1.2 - i * 0.2) % 1 + 1) % 1;
          const dy = 1080 + ph * 180;
          ctx.beginPath(); ctx.arc(440 + i * 50 + Math.sin(ph * 8) * 8, dy, 14, 0, Math.PI * 2);
          outlined(ctx, '#38BDF8', 4);
        }
      }
      // Medidor esvaziando
      drawBladderGauge(ctx, 900, 700, 90, 320, Math.max(0, 0.95 - dropK * 0.9));
      ctx.restore();
      const pulse = 1 + 0.03 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'SAIU SOZINHO!', '#FFFFFF', 70, 0);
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
        { t: S.c('fecho_enquete', 'engarrafamento'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'banheiro'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'engarrafamento'),
        S.c('fecho_enquete', 'banheiro')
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
      const tEng = S.c('fecho_enquete', 'engarrafamento'), tBan = S.c('fecho_enquete', 'banheiro');
      const tPoll = getPollStart(S);
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.48, '#3B0764'], [1, '#09090B']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#FFD400', 0.22, t * 0.9);
      // Piso firme para ancorar o Zeca
      ctx.fillStyle = '#0B1120'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();
      // Cards mudos da enquete 1 vs 2 na zona segura (entrada instantanea em tPoll = inicio do segmento)
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, tBan);
      }
      // Zeca no centro-direita olhando para a camera
      const sq = B.squashPop(t, tEng, 0.24, 0.14) * B.squashPop(t, tBan, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tBan, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tBan, a: 12, d: 0.24 }])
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

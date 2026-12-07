/*
 * ep25_guepardo_piu_piu/scenes.js : "E se voce corresse a 110 por hora?"
 *
 * Fabrica Zeca v3.1 ultra-curto (20s-25s, 6 segmentos, 61 palavras,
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

  // ===================================================================== PROPS E CENARIO DO QUARTO

  /** Quarto claro: parede azul, janela com sol, quadro e piso de madeira. */
  function drawRoom(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#E0F2FE'], [0.55, '#BAE6FD'], [1, '#7DD3FC']]));
    // Janela com sol
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, 90, 180, 260, 300, 18); ctx.fill();
    ctx.fillStyle = '#38BDF8';
    rr(ctx, 106, 196, 228, 268, 12); ctx.fill();
    ctx.beginPath(); ctx.arc(280, 260, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    // Quadro na parede
    ctx.fillStyle = '#F59E0B';
    rr(ctx, 730, 200, 260, 200, 14); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    label(ctx, 'ZECA', 860, 300, 52, '#FFFFFF');
    // Piso de madeira
    ctx.fillStyle = '#D6A05A'; ctx.fillRect(-160, 1260, W + 320, 660);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1260); ctx.lineTo(W + 160, 1260); ctx.stroke();
    if (o.shake > 0.2) {
      ctx.save(); ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#0EA5E9'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /** Zeca via engine Beto.draw, com pose e expressao vindas de st (track). */
  function drawZeca(ctx, st, opts) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));
  }



  /** Savana: ceu amarelo-laranja, sol, acacia e chao de terra. */
  function drawSavanna(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#FEF3C7'], [0.5, '#FDBA74'], [1, '#F97316']]));
    // Sol
    ctx.beginPath(); ctx.arc(850, 260, 90, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    // Acacia ao fundo
    ctx.strokeStyle = '#451A03'; ctx.lineWidth = 18; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(180, 1260); ctx.lineTo(180, 900); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(180, 980); ctx.lineTo(90, 880); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(180, 950); ctx.lineTo(280, 860); ctx.stroke();
    ctx.fillStyle = '#166534';
    ctx.beginPath(); ctx.ellipse(180, 830, 190, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // Chao de terra
    ctx.fillStyle = '#D97706'; ctx.fillRect(-160, 1260, W + 320, 660);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1260); ctx.lineTo(W + 160, 1260); ctx.stroke();
    // Moitas de capim (deterministicas)
    ctx.strokeStyle = '#92400E'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const gx = 60 + i * 130 + hash(i * 37) * 40;
      ctx.beginPath(); ctx.moveTo(gx, 1330); ctx.lineTo(gx - 14, 1270); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx + 10, 1330); ctx.lineTo(gx + 16, 1264); ctx.stroke();
    }
    if (o.shake > 0.2) {
      ctx.save(); ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#F97316'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /** Passarinho pequeno: corpo, asa, bico e rabo. */
  function drawBird(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    const flap = Math.sin(t * 10) * 0.3;
    // Corpo
    ctx.beginPath(); ctx.ellipse(0, 0, 52, 36, 0, 0, Math.PI * 2);
    outlined(ctx, '#38BDF8', 6);
    // Asa batendo
    ctx.save();
    ctx.rotate(-0.5 - flap);
    ctx.beginPath(); ctx.ellipse(-6, -26, 34, 14, -0.3, 0, Math.PI * 2);
    outlined(ctx, '#0EA5E9', 5);
    ctx.restore();
    // Rabo
    ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-84, -18); ctx.lineTo(-80, 12); ctx.closePath();
    outlined(ctx, '#0EA5E9', 5);
    // Bico
    ctx.beginPath(); ctx.moveTo(48, -6); ctx.lineTo(74, 2); ctx.lineTo(48, 10); ctx.closePath();
    outlined(ctx, '#F59E0B', 5);
    // Olho
    ctx.beginPath(); ctx.arc(22, -12, 7, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  }

  /** Hiena de perfil correndo com o almoco (osso) na boca. */
  function drawHyena(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    // Corpo
    ctx.beginPath(); ctx.ellipse(0, 0, 120, 62, -0.08, 0, Math.PI * 2);
    outlined(ctx, '#78716C', 7);
    // Manchas
    ctx.fillStyle = '#44403C';
    ctx.beginPath(); ctx.arc(-40, -16, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, 10, 12, 0, Math.PI * 2); ctx.fill();
    // Cabeca
    ctx.beginPath(); ctx.arc(120, -34, 48, 0, Math.PI * 2);
    outlined(ctx, '#78716C', 7);
    // Orelhas
    ctx.beginPath(); ctx.moveTo(96, -70); ctx.lineTo(88, -108); ctx.lineTo(116, -84); ctx.closePath();
    outlined(ctx, '#78716C', 6);
    ctx.beginPath(); ctx.moveTo(128, -76); ctx.lineTo(132, -112); ctx.lineTo(152, -82); ctx.closePath();
    outlined(ctx, '#78716C', 6);
    // Focinho com o osso
    ctx.beginPath(); ctx.moveTo(150, -50); ctx.lineTo(196, -34); ctx.lineTo(150, -14); ctx.closePath();
    outlined(ctx, '#A8A29E', 6);
    // Osso do almoco
    ctx.save();
    ctx.translate(210, -20); ctx.rotate(0.5);
    rr(ctx, -34, -8, 68, 16, 8);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(-38, -6, 10, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(38, 6, 10, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.restore();
    // Pernas correndo
    ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-80, 40); ctx.lineTo(-100, 110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, 52); ctx.lineTo(-8, 116); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(50, 52); ctx.lineTo(66, 112); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(96, 36); ctx.lineTo(118, 104); ctx.stroke();
    // Rabo
    ctx.beginPath(); ctx.moveTo(-118, -10); ctx.quadraticCurveTo(-170, 10, -160, 60); ctx.stroke();
    // Olho
    ctx.beginPath(); ctx.arc(132, -48, 8, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  }

  /** Termometro com o mercurio no talo. */
  function drawThermometer(ctx, x, y, s, fillK) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    rr(ctx, -30, -150, 60, 220, 30);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    const h = 200 * clamp(fillK, 0, 1);
    ctx.fillStyle = '#EF4444';
    rr(ctx, -18, 58 - h, 36, h, 16); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 92, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#EF4444'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }

  /** Osso do almoco, o premio da corrida. */
  function drawBone(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.rotate(-0.2);
    rr(ctx, -50, -12, 100, 24, 12);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(-56, -10, 13, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-56, 12, 13, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(56, -10, 13, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(56, 12, 13, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  /** Cards mudos da enquete 1 vs 2, com entrada INSTANTANEA no inicio do fecho_enquete (sem pop-in, sem atraso). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // Titulo da pergunta acima dos cards (zona segura, y=372, abaixo do HUD que termina em 310)
    if (HUD.registerBox) HUD.registerBox('banner', 540 - 360, 344, 720, 56, 'CORRERIA PIANDO?');
    label(ctx, 'CORRERIA PIANDO?', 540, 372, 44, '#FFD400', 'center', HUD.FONT_DISPLAY);

    // CARD 1 (ESQUERDA): 1: CORRO PIANDO -> x=62..438, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 62, 420, 376, 380, '1: CORRO PIANDO');
    ctx.save();
    ctx.translate(250, 610);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -131, 48, INK);
    label(ctx, 'CORRO', 0, 40, 44, '#FFD400');
    label(ctx, 'PIANDO', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: LENTO COM RUGIDO -> x=516..892, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 516, 420, 376, 380, '2: LENTO COM RUGIDO');
    ctx.save();
    ctx.translate(704, 610);
    if (act2) glow(ctx, 0, 0, 230, 'rgba(239,68,68,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act2 ? 8 : 5;
    ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    label(ctx, '2', -132, -131, 48, '#FFFFFF');
    label(ctx, 'LENTO', 0, 40, 44, '#FCA5A5');
    label(ctx, 'COM RUGIDO', 0, 94, 44, '#FFFFFF');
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


  // ------------------------------------------------------------- 1. GANCHO (CORRE A 110 + RUGE IGUAL PASSARINHO NO FRAME 0!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'crouch_charge', expr: 'determined', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'corre'), pose: 'super_launch', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', '110'), pose: 'jump_up', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('gancho', 'ruge'), pose: 'shock_closeup', expr: 'scream', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'passarinho'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'corre'),
        S.c('gancho', '110'),
        S.c('gancho', 'ruge'),
        S.c('gancho', 'passarinho')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: '110 KM/H', badgeT: S.start('gancho'),
          label: 'RUGIDO', value: 'PIU-PIU', progress: 0.9, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tCor = S.c('gancho', 'corre'), t110 = S.c('gancho', '110'), tRug = S.c('gancho', 'ruge'), tPas = S.c('gancho', 'passarinho');
      if (root.FX.impactFrame(ctx, t, t110, 2)) return;
      drawSavanna(ctx, t, { shake: 0 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tCor, 1.0], [t110, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: t110, a: 30, d: 0.34 }])
      }, [
        { t: t110, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      speedLines(ctx, 540, 960, 28, 190, 1180, '#FEF08A', 0.30, t * 1.2);
      // Zeca disparado a 110 por hora na savana
      const zx = 540, scZ = 1.14;
      const sq = B.squashPop(t, t110, 0.32, 0.28);
      contactShadow(ctx, zx, 1268, 130, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'gancho' },
        rim: { color: '#F59E0B', dir: [1, -0.4] }
      });
      // Passarinho aparece quando o rugido sai piu-piu
      const biK = eBack(clamp((t - (tPas - 0.1)) / 0.22, 0, 1));
      if (biK > 0.05) {
        drawBird(ctx, 820, 600, Math.max(0.05, biK) * 0.9, t);
      }
      ctx.restore();
      // Banner seguro no topo (fora do zoom da camera)
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#F59E0B', 'CORRE 110 E PIA!', '#FFFFFF', 62, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. PRESSAO (ENCARA A SAVANA + SOLTA UM PIU-PIU FININHO!)
  SC.pressao = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('pressao'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'encara'), pose: 'point_hook', expr: 'focus', dur: 0.14, ease: 'back' },
        { t: S.c('pressao', 'savana'), pose: 'look_down', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'piu-piu'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('pressao'),
        S.c('pressao', 'encara'),
        S.c('pressao', 'savana'),
        S.c('pressao', 'piu-piu')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'PIU-PIU!', badgeT: S.start('pressao'),
          label: 'SAVANA', value: 'INTEIRA', progress: 0.6, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('pressao'), s1 = S.end('pressao');
      const tEnc = S.c('pressao', 'encara'), tPiu = S.c('pressao', 'piu-piu');
      drawSavanna(ctx, t, { shake: 6 });
      ctx.save();
      root.FX.punchIn(ctx, t, tPiu, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tPiu, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tEnc, a: 22, d: 0.28 }, { t: tPiu, a: 26, d: 0.34 }])
      }, t);
      speedLines(ctx, 600, 880, 28, 220, 1180, '#FDE047', 0.26, t * 1.1);
      // Zeca encarando a savana inteira, passarinho pousado na acacia
      const zx = 540, scZ = 1.04;
      const sq = B.squashPop(t, tPiu, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 148, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'pressao' },
        rim: { color: '#F59E0B', dir: [0, -1] }
      });
      drawBird(ctx, 180, 800, 0.8, t);
      // Balaozinhos de PIU subindo quando ele solta o piu-piu
      for (let i = 0; i < 3; i++) {
        const py = 700 - ((t * 60 + i * 70) % 240);
        ctx.save();
        ctx.globalAlpha = 0.9 - (700 - py) / 300;
        label(ctx, 'PIU', 700 + i * 50, py, 40 + i * 6, '#FFFFFF');
        ctx.restore();
      }
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#38BDF8', 'PIU-PIU FININHO!', '#FFFFFF', 60, 0);
    }
  };

  // ------------------------------------------------------------- 3. CAOS_SOCIAL (DISPARA ATRAS DO ALMOCO + SUPERAQUECE EM 20 SEGUNDOS!)
  SC.caos_social = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('caos_social'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'dispara'), pose: 'super_launch', expr: 'scream', dur: 0.14, ease: 'back' },
        { t: S.c('caos_social', 'superaquece'), pose: 'freezing_hug', expr: 'dizzy', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'segundos'), pose: 'look_down', expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('caos_social'),
        S.c('caos_social', 'dispara'),
        S.c('caos_social', 'superaquece'),
        S.c('caos_social', 'segundos')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'SUPERAQUECEU!', badgeT: S.start('caos_social'),
          label: 'TEMPERATURA', value: 'ALTA', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('caos_social'), s1 = S.end('caos_social');
      const tDis = S.c('caos_social', 'dispara'), tSup = S.c('caos_social', 'superaquece');
      drawSavanna(ctx, t, { shake: 4 });
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tSup, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tDis, a: 20, d: 0.28 }, { t: tSup, a: 22, d: 0.3 }])
      }, t);
      const zx = 480, scZ = 1.06;
      const sq = B.squashPop(t, tDis, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 140, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'caos_social' },
        rim: { color: '#EF4444', dir: [0, -1] }
      });
      // Osso do almoco la na frente, o premio da corrida
      drawBone(ctx, 860, 1150, 0.9, t);
      // Fumacinha de superaquecimento subindo do Zeca
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const ph = ((t * 0.7 + i * 0.33) % 1 + 1) % 1;
        const sx = 500 + i * 40;
        const sy = 820 - ph * 220;
        ctx.globalAlpha = 0.85 * (1 - ph);
        ctx.beginPath(); ctx.arc(sx, sy, 18 + ph * 20, 0.3, Math.PI - 0.3); ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
      // Tela esquenta junto com o corpo
      const heatK = clamp((t - tSup) / 0.3, 0, 1);
      if (heatK > 0) {
        ctx.save(); ctx.globalAlpha = 0.25 * heatK;
        ctx.fillStyle = '#EF4444'; ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'SUPERAQUECEU!', '#FFFFFF', 68, 0);
    }
  };

  // ------------------------------------------------------------- 4. FATOS_INSANOS (O CORPO ESQUENTA + A HIENA ROUBA O ALMOCO!)
  SC.fatos_insanos = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'corpo'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'hiena'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'almoço'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'corpo'),
        S.c('fatos_insanos', 'hiena'),
        S.c('fatos_insanos', 'almoço')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'HIENA!', badgeT: S.start('fatos_insanos'),
          label: 'ALMOCO', value: 'ROUBADO', progress: 0.8, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tCor = S.c('fatos_insanos', 'corpo'), tHie = S.c('fatos_insanos', 'hiena'), tAlm = S.c('fatos_insanos', 'almoço');
      fillScreen(ctx, vGrad(ctx, [[0, '#1C1917'], [0.5, '#7C2D12'], [1, '#09090B']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tAlm, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tHie, a: 16, d: 0.26 }])
      }, t);
      speedLines(ctx, 540, 960, 24, 200, 1100, '#FCA5A5', 0.22, t * 0.9);
      // Diagrama: corpo esquenta rapido demais e a hiena rouba o almoco
      const flow = clamp((t - tCor) / Math.max(0.5, tAlm - tCor), 0, 1);
      // Termometro no talo (voce, esquentando)
      drawThermometer(ctx, 300, 950, 1.0, flow);
      label(ctx, 'CORPO', 300, 980, 38, '#FFFFFF');
      label(ctx, 'ESQUENTA', 300, 1160, 38, '#FFFFFF');
      // Seta para a hiena
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(450, 980); ctx.lineTo(620, 980); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(590, 950); ctx.lineTo(640, 980); ctx.lineTo(590, 1010); ctx.closePath();
      outlined(ctx, '#F59E0B', 6);
      // Hiena fugindo com o osso do almoco
      const hyK = eBack(clamp(flow, 0, 1));
      drawHyena(ctx, 800, 980, Math.max(0.05, hyK) * 0.85, t);
      label(ctx, 'HIENA', 800, 980, 38, '#FFFFFF');
      label(ctx, 'ROUBA O ALMOCO', 800, 1160, 32, '#FFFFFF');
      // Zeca pequeno apontando o diagrama no canto inferior
      const zx = 540, scZ = 0.62;
      contactShadow(ctx, zx, 1270, 90, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, t,
        lipSync: { seg: 'fatos_insanos' },
        rim: { color: '#FCA5A5', dir: [-1, -0.4] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#F59E0B', 'A HIENA ROUBOU!', '#FFFFFF', 62, 0);
    }
  };

  // ------------------------------------------------------------- 5. PAYOFF (SILENCIO 0.22s + FREIA E DESCOBRE QUE RUGIDO NAO E TUDO!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'freia'), pose: 'dodge_lean', expr: 'dizzy', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'rugido'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'tudo'), pose: 'jump_up', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'freia'),
        S.c('payoff', 'rugido'),
        S.c('payoff', 'tudo')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'FREIOU!', badgeT: S.start('payoff'),
          label: 'RUGIDO', value: 'NADA', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tFre = S.c('payoff', 'freia'), tTud = S.c('payoff', 'tudo');
      drawSavanna(ctx, t, { shake: 8 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tFre, 1.04], [tTud, 1.16, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tTud, a: 28, d: 0.36 }])
      }, [
        { t: tTud, dur: 0.26, x: 540, y: 900, z: 1.26, shake: 20 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      const zx = 540, scZ = 1.12;
      const sq = B.squashPop(t, tTud, 0.3, 0.26);
      contactShadow(ctx, zx, 1268, 132, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'payoff' },
        rim: { color: '#84CC16', dir: [0, -1] }
      });
      // Poeira da freada e o passarinho voando por cima
      ctx.save();
      ctx.fillStyle = 'rgba(217,119,6,0.55)';
      for (let i = 0; i < 6; i++) {
        const dx = 380 + i * 30 + Math.sin(t * 3 + i) * 8;
        const dy = 1240 - hash(i * 53) * 60;
        ctx.beginPath(); ctx.arc(dx, dy, 22 + hash(i * 59) * 18, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      drawBird(ctx, 800, 520, 0.8, t);
      ctx.restore();
      const pulse = 1 + 0.03 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 860, 126, '#84CC16', 'RUGIDO NAO E TUDO!', '#FFFFFF', 54, 0);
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
        { t: S.c('fecho_enquete', 'correu'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', '110'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'correu'),
        S.c('fecho_enquete', '110')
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
      const tCor = S.c('fecho_enquete', 'correu'), t110 = S.c('fecho_enquete', '110');
      const tPoll = getPollStart(S);
      fillScreen(ctx, vGrad(ctx, [[0, '#1C1917'], [0.48, '#7C2D12'], [1, '#09090B']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#F59E0B', 0.22, t * 0.9);
      // Piso firme para ancorar o Zeca
      ctx.fillStyle = '#1C1917'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();
      // Cards mudos da enquete 1 vs 2 na zona segura (entrada instantanea em tPoll = inicio do segmento)
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, t110);
      }
      // Zeca no centro-direita olhando para a camera
      const sq = B.squashPop(t, tCor, 0.24, 0.14) * B.squashPop(t, t110, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [t110, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: t110, a: 12, d: 0.24 }])
      }, t);
      const zx = 540;
      glow(ctx, zx, 1085, 225, 'rgba(245,158,11,A)', 0.28);
      contactShadow(ctx, zx, 1270, 122, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, 0.88), scale: 0.88, squash: sq, t,
        lipSync: { seg: 'fecho_enquete' },
        rim: { color: '#F59E0B', dir: [0, -1] }
      });
      ctx.restore();
    }
  };

  root.SCENES = SC;

})(typeof window !== 'undefined' ? window : globalThis);

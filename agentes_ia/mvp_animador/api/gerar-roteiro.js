/*
 * api/gerar-roteiro.js : rota serverless da Vercel (Node.js) do StudioStick IA.
 *
 * POST /api/gerar-roteiro  { tema: string }
 * -> { ok: true, tema, themeId, blocks: [{ t0, t1, texto, pose, expr }] }
 *
 * A chave do Gemini NUNCA vai para o frontend: ela vive em
 * process.env.GEMINI_API_KEY (variavel de ambiente na Vercel).
 * Sem a chave, a rota responde 503 com erro claro e o site NAO toca
 * nenhum video fake: o frontend mostra o erro e libera o botao.
 *
 * Validacao/whitelist no servidor: pose, expr e themeId devolvidos pela
 * IA so passam se existirem de verdade em animacao.js (POSES / EXPR /
 * temas do detectTheme). Qualquer valor fora da lista e normalizado para
 * um valor valido. Blocos fora de 0s-8.2s sao cortados/normalizados.
 * Se a IA devolver algo invalido, a rota responde 502 em vez de inventar.
 */

'use strict';

var GEMINI_MODEL = 'gemini-3.5-flash-lite';
var GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/' +
  GEMINI_MODEL +
  ':generateContent';

var MAX_TEMA_LEN = 200;
var ACT_END = 8.2;

var VALID_POSES = [
  'idle',
  'point_hook',
  'shrug_question',
  'flex',
  'jump_up',
  'dodge_lean',
  'shock_closeup',
  'space_float_panic',
  'freefall_scream'
];

var VALID_EXPRS = [
  'neutral',
  'curious',
  'amazed',
  'determined',
  'shock',
  'panic',
  'scream'
];

var VALID_THEMES = [
  'dinheiro',
  'velocidade',
  'forca',
  'encolher',
  'som',
  'tempo',
  'corpo',
  'generico'
];

function sendJson(res, status, payload) {
  res.status(status);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function cleanText(value, maxLen) {
  if (typeof value !== 'string') return '';
  var out = value.replace(/[<>\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (out.length > maxLen) out = out.slice(0, maxLen).trim();
  return out;
}

function clampNum(v, min, max, fallback) {
  var n = Number(v);
  if (!isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

function normalizeBlocks(raw) {
  if (!Array.isArray(raw)) return null;
  var blocks = [];
  for (var i = 0; i < raw.length; i++) {
    var b = raw[i] || {};
    var texto = cleanText(b.texto, 90);
    if (!texto) continue;
    var t0 = clampNum(b.t0, 0, ACT_END, null);
    var t1 = clampNum(b.t1, 0, ACT_END, null);
    if (t0 === null || t1 === null || t1 <= t0) continue;
    blocks.push({
      t0: Math.round(t0 * 100) / 100,
      t1: Math.round(t1 * 100) / 100,
      texto: texto,
      pose: VALID_POSES.indexOf(b.pose) !== -1 ? b.pose : 'point_hook',
      expr: VALID_EXPRS.indexOf(b.expr) !== -1 ? b.expr : 'amazed'
    });
  }
  blocks.sort(function (a, b) {
    return a.t0 - b.t0;
  });
  // 4 a 5 blocos cobrindo 0s-8.2s. Fora disso, nao inventar: erro.
  if (blocks.length < 4 || blocks.length > 5) return null;
  if (blocks[0].t0 > 0.6) return null;
  if (blocks[blocks.length - 1].t1 < ACT_END - 0.6) return null;
  return blocks;
}

function buildPrompt(tema) {
  return (
    'Voce e o roteirista do StudioStick IA, um gerador de Shorts verticais ' +
    '"E se..." de 10 segundos, em portugues brasileiro.\n' +
    'Tema do usuario: "' +
    tema +
    '"\n\n' +
    'Crie um roteiro de EXATAMENTE 4 a 5 blocos falados que cubram de 0.0s a 8.2s, ' +
    'sem deixar buracos grandes, seguindo a progressao: gancho (o tema), escalada, ' +
    'virada absurda e payoff final. Cada bloco e uma frase curta e falavel, sem ' +
    'emojis, sem hashtags e sem didatica. 100% das frases devem falar DO TEMA ' +
    'acima, nunca frases genericas de exemplo.\n\n' +
    'Para cada bloco escolha pose e expr coerentes com a frase.\n' +
    'Poses validas: ' +
    VALID_POSES.join(', ') +
    '.\n' +
    'Expressoes validas: ' +
    VALID_EXPRS.join(', ') +
    '.\n' +
    'themeId: escolha UM tema visual entre: ' +
    VALID_THEMES.join(', ') +
    ' — o que mais combina com o tema.\n\n' +
    'Responda SOMENTE o JSON: {"themeId": "...", "blocks": ' +
    '[{"t0": 0, "t1": 2.1, "texto": "...", "pose": "...", "expr": "..."}]}'
  );
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, {
      ok: false,
      error: 'Metodo nao permitido. Use POST.'
    });
  }

  var body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: 'Corpo da requisicao invalido.' });
    }
  }

  var rawTema = typeof body.tema === 'string' ? body.tema.trim() : '';
  if (!rawTema) {
    return sendJson(res, 400, {
      ok: false,
      error: 'Digite uma ideia "E se..." antes de gerar a animacao.'
    });
  }
  if (rawTema.length > MAX_TEMA_LEN) {
    return sendJson(res, 400, {
      ok: false,
      error: 'A ideia deve ter no maximo 200 caracteres.'
    });
  }
  var tema = cleanText(rawTema, MAX_TEMA_LEN);

  var apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return sendJson(res, 503, {
      ok: false,
      error: 'IA nao configurada.',
      detail:
        'A chave GEMINI_API_KEY nao esta configurada na Vercel. Configure a variavel de ambiente e faca um novo deploy.'
    });
  }

  var controller = null;
  var timeoutId = null;
  try {
    controller = new AbortController();
    timeoutId = setTimeout(function () {
      controller.abort();
    }, 20000);

    var geminiRes = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: 'Voce responde SOMENTE em JSON valido, sem markdown e sem texto fora do JSON.'
            }
          ]
        },
        contents: [{ parts: [{ text: buildPrompt(tema) }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              themeId: { type: 'STRING', enum: VALID_THEMES },
              blocks: {
                type: 'ARRAY',
                minItems: 4,
                maxItems: 5,
                items: {
                  type: 'OBJECT',
                  properties: {
                    t0: { type: 'NUMBER' },
                    t1: { type: 'NUMBER' },
                    texto: { type: 'STRING' },
                    pose: { type: 'STRING', enum: VALID_POSES },
                    expr: { type: 'STRING', enum: VALID_EXPRS }
                  },
                  required: ['t0', 't1', 'texto', 'pose', 'expr']
                }
              }
            },
            required: ['themeId', 'blocks']
          },
          temperature: 0.8,
          maxOutputTokens: 1200
        }
      }),
      signal: controller.signal
    });

    if (!geminiRes.ok) {
      var errText = '';
      try {
        errText = await geminiRes.text();
      } catch (e) {
        errText = '';
      }
      return sendJson(res, 502, {
        ok: false,
        error: 'A IA nao respondeu. Tente de novo em alguns segundos.',
        detail: 'Gemini HTTP ' + geminiRes.status + (errText ? ': ' + errText.slice(0, 200) : '')
      });
    }

    var data = await geminiRes.json();
    var text = '';
    try {
      text = data.candidates[0].content.parts[0].text || '';
    } catch (e) {
      text = '';
    }
    if (!text) {
      return sendJson(res, 502, {
        ok: false,
        error: 'A IA devolveu uma resposta vazia. Tente de novo.'
      });
    }

    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      return sendJson(res, 502, {
        ok: false,
        error: 'A IA devolveu um roteiro invalido. Tente de novo.'
      });
    }

    var themeId =
      VALID_THEMES.indexOf(parsed.themeId) !== -1 ? parsed.themeId : 'generico';
    var blocks = normalizeBlocks(parsed.blocks);
    if (!blocks) {
      return sendJson(res, 502, {
        ok: false,
        error: 'A IA devolveu um roteiro incompleto. Tente de novo.'
      });
    }

    return sendJson(res, 200, { ok: true, tema: tema, themeId: themeId, blocks: blocks });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return sendJson(res, 504, {
        ok: false,
        error: 'A IA demorou demais para responder. Tente de novo.'
      });
    }
    return sendJson(res, 502, {
      ok: false,
      error: 'Falha ao falar com a IA. Verifique sua conexao e tente de novo.',
      detail: String((err && err.message) || err).slice(0, 200)
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

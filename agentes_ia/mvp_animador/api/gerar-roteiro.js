/*
 * api/gerar-roteiro.js : rota serverless da Vercel (Node.js) do StudioStick IA.
 *
 * POST /api/gerar-roteiro  { tema: string, duracao?: 10 | 30 | 60 }
 * -> { ok: true, tema, duracao, themeId,
 *      blocks: [{ t0, t1, texto, pose, expr, audio, audioDuration }] }
 *
 * O roteiro (texto) e a narracao (audio) sao 100% gerados no servidor:
 * texto pelo gemini-3.5-flash-lite e audio pelo gemini-2.5-flash-preview-tts
 * (voz pt-BR), um audio por bloco, para tocar sincronizado com as legendas
 * em qualquer celular — inclusive iPhone/Safari — sem depender do
 * speechSynthesis do navegador. O audio entra tambem na gravacao/download
 * do video no player.
 *
 * A chave do Gemini NUNCA vai para o frontend: ela vive em
 * process.env.GEMINI_API_KEY (variavel de ambiente na Vercel).
 * Sem a chave, a rota responde 503 com erro claro e o site NAO toca
 * nenhum video fake: o frontend mostra o erro e libera o botao.
 *
 * Validacao/whitelist no servidor: pose, expr e themeId devolvidos pela
 * IA so passam se existirem de verdade em animacao.js (POSES / EXPR /
 * temas do detectTheme). Qualquer valor fora da lista e normalizado para
 * um valor valido. Blocos fora de 0s-(duracao-1.8s) sao cortados.
 * Se a IA devolver algo invalido, a rota responde 502 em vez de inventar.
 *
 * Robustez (aprendido no teste real de 2026-12-04): o texto de 60s e gerado
 * em 2 chamadas de ~15 blocos (o schema unico de ~30 blocos da erro 400
 * deterministico no Gemini: "too many states for serving"); chamadas de
 * texto tem retry com backoff (503/429 sao transitórios no plano gratuito).
 *
 * NARRACAO E EDGE TTS, NAO GEMINI TTS: o Gemini TTS gratuito permite so
 * 10-15 requisicoes/DIA (3/min) e uma previa de 30s precisa de 13-15
 * chamadas — uma unica geracao comia a cota do dia inteiro da chave
 * (compartilhada por todos os usuarios do site). O Edge TTS da Microsoft
 * (pacote @andresaya/edge-tts, sem chave, voz pt-BR-AntonioNeural, a mesma
 * do motor do Zeca) nao tem essa cota. O pacote antigo `edge-tts` 1.0.1
 * nao serve: nao envia o token Sec-MS-GEC e a Microsoft devolve 403.
 * A saida e MP3 24kHz 48kbps (data:audio/mpeg), que o player decodifica
 * com decodeAudioData como ja fazia com o WAV.
 *
 * CommonJS de proposito: o package.json da RAIZ do repo tem
 * "type": "module", mas existe um package.json com {"type": "commonjs"}
 * dentro de agentes_ia/mvp_animador/, que e o mais proximo da funcao e
 * manda na resolucao do Node (testado: ESM puro quebra no runtime da
 * Vercel com "exports is not defined").
 */

'use strict';

// Require estatico no topo: o bundler da Vercel (nft) so inclui a
// dependencia no deploy quando o require e top-level. O require lazy
// dentro de getEdgeTts() nao foi empacotado no deploy f0ab82f
// ('Cannot find module @andresaya/edge-tts' em todas as geracoes).
var edgeTtsLib = require('@andresaya/edge-tts');

var GEMINI_TEXT_MODEL = 'gemini-3.5-flash-lite';
var EDGE_TTS_VOICE = 'pt-BR-AntonioNeural';
var EDGE_TTS_RATE = '+18%';
var GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';

var MAX_TEMA_LEN = 200;
var TTS_CONCURRENCY = 2;
var TTS_BATCH_BLOCKS = 5;
var TTS_TIMEOUT_MS = 20000;
var TTS_RETRIES = 1;

var DURACOES = {
  10: { minBlocks: 4, maxBlocks: 5, maxTokens: 1200 },
  30: { minBlocks: 13, maxBlocks: 15, maxTokens: 3200 },
  60: { minBlocks: 27, maxBlocks: 30, maxTokens: 6000 }
};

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

// ------------------------------------------------------------ roteiro (texto)
function actEnd(duracao) {
  return Math.round((duracao - 1.8) * 100) / 100;
}

function normalizeWindow(raw, tStart, tEnd, minB, maxB) {
  if (!Array.isArray(raw)) return null;
  var blocks = [];
  for (var i = 0; i < raw.length; i++) {
    var b = raw[i] || {};
    var texto = cleanText(b.texto, 90);
    if (!texto) continue;
    var t0 = clampNum(b.t0, tStart, tEnd, null);
    var t1 = clampNum(b.t1, tStart, tEnd, null);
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
  // Quantidade de blocos e cobertura da janela. Fora disso, nao inventar.
  if (blocks.length < minB || blocks.length > maxB) return null;
  if (blocks[0].t0 > tStart + 0.6) return null;
  if (blocks[blocks.length - 1].t1 < tEnd - 0.6) return null;
  return blocks;
}

function normalizeBlocks(raw, duracao) {
  var cfg = DURACOES[duracao];
  return normalizeWindow(raw, 0, actEnd(duracao), cfg.minBlocks, cfg.maxBlocks);
}

function buildPrompt(tema, duracao, tStart, tEnd, minB, maxB, prevTail) {
  var end = tEnd !== undefined ? tEnd : actEnd(duracao);
  var start = tStart !== undefined ? tStart : 0;
  var minBlocks = minB !== undefined ? minB : DURACOES[duracao].minBlocks;
  var maxBlocks = maxB !== undefined ? maxB : DURACOES[duracao].maxBlocks;
  var continuation = '';
  if (prevTail && prevTail.length) {
    continuation =
      'Esta é a CONTINUAÇÃO de um roteiro que já começou sobre o mesmo tema. ' +
      'Os últimos blocos foram: ' +
      prevTail.map(function (b) { return '"' + b.texto + '"'; }).join(' ') +
      ' Continue a escalada a partir daí e feche com o payoff final.\n\n';
  }
  return (
    'Você é o roteirista do StudioStick IA, um gerador de Shorts verticais ' +
    '"E se..." de ' +
    duracao +
    ' segundos, em português brasileiro.\n' +
    'Tema do usuário: "' +
    tema +
    '"\n\n' +
    continuation +
    'Crie um roteiro de ' +
    minBlocks +
    ' a ' +
    maxBlocks +
    ' blocos falados que cubram de ' +
    start +
    's a ' +
    end +
    's, sem deixar buracos grandes, seguindo a progressão: gancho (o tema), ' +
    'escalada, viradas absurdas e payoff final. Cada bloco dura cerca de 2 ' +
    'segundos e é UMA frase curta e falável, com NO MÁXIMO 8 palavras — ' +
    'frase longa não cabe na janela de fala e será cortada. Sem emojis, sem ' +
    'hashtags e sem didática. 100% das frases devem falar DO TEMA acima, ' +
    'nunca frases genéricas de exemplo.\n\n' +
    'PORTUGUÊS: escreva em português brasileiro correto e natural, de fala ' +
    'cotidiana, como se você contasse a história para um amigo. Cada frase ' +
    'é completa e gramatical, com UMA ideia só, e faz sentido sozinha quando ' +
    'lida em voz alta. Nunca escreva concordância errada ("com a aviões", ' +
    '"você iria direto para o isso"), palavra cortada, nem ideia solta sem ' +
    'ligação com a frase anterior. Se uma frase ficar estranha, reescreva ' +
    'ela de forma simples em vez de manter. Use a acentuação correta do ' +
    'português em TODAS as frases (avião, céu, você, não, é, só). Nunca ' +
    'escreva palavras sem acento.\n\n' +
    'Para cada bloco escolha pose e expr coerentes com a frase.\n' +
    'Poses válidas: ' +
    VALID_POSES.join(', ') +
    '.\n' +
    'Expressões válidas: ' +
    VALID_EXPRS.join(', ') +
    '.\n' +
    'themeId: escolha UM tema visual entre: ' +
    VALID_THEMES.join(', ') +
    ' — o que mais combina com o tema.\n\n' +
    'Responda SOMENTE o JSON: {"themeId": "...", "blocks": ' +
    '[{"t0": 0, "t1": 2.1, "texto": "...", "pose": "...", "expr": "..."}]}'
  );
}

function buildTextRequestBody(tema, duracao, tStart, tEnd, minB, maxB, prevTail) {
  var cfg = DURACOES[duracao];
  var minBlocks = minB !== undefined ? minB : cfg.minBlocks;
  var maxBlocks = maxB !== undefined ? maxB : cfg.maxBlocks;
  return {
    system_instruction: {
      parts: [
        {
          text: 'Você responde SOMENTE em JSON válido, sem markdown e sem texto fora do JSON.'
        }
      ]
    },
    contents: [{ parts: [{ text: buildPrompt(tema, duracao, tStart, tEnd, minB, maxB, prevTail) }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          themeId: { type: 'STRING', enum: VALID_THEMES },
          blocks: {
            type: 'ARRAY',
            minItems: minBlocks,
            maxItems: maxBlocks,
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
      maxOutputTokens: cfg.maxTokens
    }
  };
}

// ------------------------------------------------------------ narracao (audio)
// Edge TTS (Microsoft, sem chave): MP3 24kHz 48kbps mono por bloco, voz
// pt-BR-AntonioNeural a +18% (a mesma voz do motor do Zeca). O player
// decodifica o MP3 com decodeAudioData; audioDuration vem da propria
// biblioteca (bate com a duracao real do MP3).
var edgeTtsInstance = null;
function getEdgeTts() {
  if (!edgeTtsInstance) {
    edgeTtsInstance = new edgeTtsLib.EdgeTTS();
  }
  return edgeTtsInstance;
}

// A Microsoft limita a frequencia de conexoes WebSocket (429 no handshake
// quando abrimos ~1 conexao/segundo). Por isso os blocos sao sintetizados
// em LOTES de ate 5: 60s precisa de 6 conexoes em vez de 27. O MP3 e CBR
// 48kbps (6000 bytes/s, frame de 288 bytes = 48ms), entao cada lote e
// cortado por bloco usando os wordBoundaries que a propria biblioteca
// devolve (offset em ticks de 100ns), com arredondamento para frame.
var MP3_BYTES_PER_SECOND = 6000;
var MP3_FRAME_BYTES = 288;

function frameAlign(bytePos) {
  return Math.max(0, Math.round(bytePos / MP3_FRAME_BYTES) * MP3_FRAME_BYTES);
}

function splitBatchAudio(batch, textos) {
  var audio = Buffer.from(batch.audio);
  var totalSeconds = batch.duration || audio.length / MP3_BYTES_PER_SECOND;
  var boundaries = batch.wordBoundaries || [];
  // Inicio de cada bloco = offset da sua primeira palavra; bloco 0 = 0.
  var starts = [0];
  var bIdx = 0;
  var ok = boundaries.length > 0;
  for (var b = 1; b < textos.length; b++) {
    var prevWords = textos[b - 1].split(/\s+/).filter(Boolean).length;
    bIdx += prevWords;
    if (bIdx >= boundaries.length) { ok = false; break; }
    starts.push(boundaries[bIdx].offset / 10000000);
  }
  if (!ok) {
    // Sem boundaries suficientes: reparte proporcional ao nº de caracteres.
    var totalChars = textos.reduce(function (s, t) { return s + t.length; }, 0) || 1;
    var acc = 0;
    starts = [0];
    for (var c = 1; c < textos.length; c++) {
      acc += textos[c - 1].length;
      starts.push((acc / totalChars) * totalSeconds);
    }
  }
  var out = [];
  for (var i = 0; i < textos.length; i++) {
    var t0 = starts[i];
    var t1 = i + 1 < textos.length ? starts[i + 1] : totalSeconds;
    if (t1 <= t0) t1 = t0 + 0.5;
    var byteStart = frameAlign(t0 * MP3_BYTES_PER_SECOND);
    var byteEnd = frameAlign(t1 * MP3_BYTES_PER_SECOND);
    if (byteEnd <= byteStart) byteEnd = Math.min(audio.length, byteStart + MP3_FRAME_BYTES);
    if (byteStart >= audio.length) byteStart = Math.max(0, audio.length - MP3_FRAME_BYTES);
    if (byteEnd > audio.length) byteEnd = audio.length;
    var segment = audio.subarray(byteStart, byteEnd);
    out.push({
      dataUri: 'data:audio/mpeg;base64,' + segment.toString('base64'),
      duration: Math.round(((byteEnd - byteStart) / MP3_BYTES_PER_SECOND) * 100) / 100
    });
  }
  return out;
}

async function synthesizeBatch(textos) {
  var edge = getEdgeTts();
  var joined = textos.join(' ');
  var res = await edge.generate(joined, EDGE_TTS_VOICE, {
    rate: EDGE_TTS_RATE,
    timeout: TTS_TIMEOUT_MS
  });
  if (!res || !res.audio || res.audio.length < 1000) {
    throw new Error('Edge TTS devolveu audio curto demais.');
  }
  return splitBatchAudio(res, textos);
}

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

async function synthesizeBatchWithRetry(textos) {
  var lastErr = null;
  for (var attempt = 0; attempt <= TTS_RETRIES; attempt++) {
    try {
      return await synthesizeBatch(textos);
    } catch (err) {
      lastErr = err;
      if (attempt < TTS_RETRIES) {
        // 429 de conexao: espera longa antes de tentar de novo.
        await sleep(err && String(err.message).indexOf('429') !== -1 ? 5000 : 2000);
      }
    }
  }
  throw lastErr;
}

// Pool simples de concorrencia: no maximo TTS_CONCURRENCY lotes juntos.
async function synthesizeAll(blocks) {
  var batches = [];
  for (var i = 0; i < blocks.length; i += TTS_BATCH_BLOCKS) {
    batches.push(blocks.slice(i, i + TTS_BATCH_BLOCKS));
  }
  var results = new Array(blocks.length);
  var next = 0;
  var workers = [];
  function worker() {
    function step() {
      if (next >= batches.length) return Promise.resolve();
      var bIdx = next;
      next += 1;
      var batch = batches[bIdx];
      return synthesizeBatchWithRetry(batch.map(function (b) { return b.texto; }))
        .then(function (audios) {
          for (var j = 0; j < batch.length; j++) {
            results[blocks.indexOf(batch[j])] = audios[j];
          }
        })
        .then(step);
    }
    return step();
  }
  for (var w = 0; w < Math.min(TTS_CONCURRENCY, batches.length); w++) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

function fetchWithTimeout(url, options, timeoutMs) {
  var controller = new AbortController();
  var timeoutId = setTimeout(function () {
    controller.abort();
  }, timeoutMs);
  var opts = {};
  for (var k in options) opts[k] = options[k];
  opts.signal = controller.signal;
  return fetch(url, opts).finally(function () {
    clearTimeout(timeoutId);
  });
}

async function generateScriptChunk(tema, duracao, tStart, tEnd, minB, maxB, prevTail, apiKey) {
  var lastErr = null;
  for (var attempt = 0; attempt < 3; attempt++) {
    try {
      var res = await fetchWithTimeout(
        GEMINI_BASE_URL + GEMINI_TEXT_MODEL + ':generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify(buildTextRequestBody(tema, duracao, tStart, tEnd, minB, maxB, prevTail))
        },
        20000
      );
      if (!res.ok) {
        var errText = '';
        try {
          errText = await res.text();
        } catch (e) {
          errText = '';
        }
        var httpErr = new Error(
          'Gemini HTTP ' + res.status + (errText ? ': ' + errText.slice(0, 200) : '')
        );
        httpErr.status = res.status;
        throw httpErr;
      }
      var data = await res.json();
      var text = '';
      try {
        text = data.candidates[0].content.parts[0].text || '';
      } catch (e) {
        text = '';
      }
      if (!text) throw new Error('Resposta vazia da IA.');
      var parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        throw new Error('Roteiro invalido da IA.');
      }
      var themeId = VALID_THEMES.indexOf(parsed.themeId) !== -1 ? parsed.themeId : 'generico';
      var blocks = normalizeWindow(parsed.blocks, tStart, tEnd, minB, maxB);
      if (!blocks) throw new Error('Roteiro incompleto da IA.');
      return { themeId: themeId, blocks: blocks };
    } catch (err) {
      lastErr = err;
      var retryable =
        err.status === 503 ||
        err.status === 429 ||
        (err.message && err.message.indexOf('Roteiro incompleto') === 0);
      if (!retryable || attempt === 2) throw err;
      await sleep(attempt === 0 ? 2000 : 4000);
    }
  }
  throw lastErr;
}

async function generateScript(tema, duracao, apiKey) {
  if (duracao === 60) {
    // Schema unico de ~30 blocos da erro 400 deterministico no Gemini
    // ("too many states"): gera em 2 janelas de ~15 blocos e junta.
    var first = await generateScriptChunk(tema, 60, 0, 29.1, 13, 15, null, apiKey);
    var second = await generateScriptChunk(
      tema, 60, 29.1, 58.2, 14, 15, first.blocks.slice(-2), apiKey
    );
    var merged = first.blocks.concat(second.blocks);
    var blocks = normalizeBlocks(merged, 60);
    if (!blocks) throw new Error('Roteiro incompleto da IA.');
    return { themeId: first.themeId, blocks: blocks };
  }
  var cfg = DURACOES[duracao];
  return generateScriptChunk(tema, duracao, 0, actEnd(duracao), cfg.minBlocks, cfg.maxBlocks, null, apiKey);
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

  var duracao = Number(body.duracao);
  if (DURACOES[duracao] === undefined) duracao = 10;

  var apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return sendJson(res, 503, {
      ok: false,
      error: 'IA nao configurada.',
      detail:
        'A chave GEMINI_API_KEY nao esta configurada na Vercel. Configure a variavel de ambiente e faca um novo deploy.'
    });
  }

  try {
    var script = await generateScript(tema, duracao, apiKey);
    var audios;
    try {
      audios = await synthesizeAll(script.blocks);
    } catch (ttsErr) {
      return sendJson(res, 502, {
        ok: false,
        error: 'A narracao em audio falhou. Tente de novo em alguns segundos.',
        detail: String((ttsErr && ttsErr.message) || ttsErr).slice(0, 200)
      });
    }
    var blocks = script.blocks.map(function (b, i) {
      return {
        t0: b.t0,
        t1: b.t1,
        texto: b.texto,
        pose: b.pose,
        expr: b.expr,
        audio: audios[i].dataUri,
        audioDuration: Math.round(audios[i].duration * 100) / 100
      };
    });
    return sendJson(res, 200, {
      ok: true,
      tema: tema,
      duracao: duracao,
      themeId: script.themeId,
      blocks: blocks
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return sendJson(res, 504, {
        ok: false,
        error: 'A IA demorou demais para responder. Tente de novo.'
      });
    }
    var msg = String((err && err.message) || err);
    if (msg.indexOf('Gemini HTTP') === 0) {
      return sendJson(res, 502, {
        ok: false,
        error: 'A IA nao respondeu. Tente de novo em alguns segundos.',
        detail: msg.slice(0, 200)
      });
    }
    return sendJson(res, 502, {
      ok: false,
      error: 'A IA devolveu um roteiro incompleto. Tente de novo.',
      detail: msg.slice(0, 200)
    });
  }
};

// A geracao de 60s (texto + ~30 audios) pode passar de 15s: estende o
// limite da funcao para 60s (maximo do plano Hobby da Vercel).
module.exports.config = { maxDuration: 60 };

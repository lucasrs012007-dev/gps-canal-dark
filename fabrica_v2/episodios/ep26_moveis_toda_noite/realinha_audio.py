"""EP26 — remonta o master SEM regenerar voz (mesma fala Nikolas, mesmo atempo 0.95).

Problema do master v1: os silêncios (zeros digitais) foram inseridos em pontos ESTIMADOS por proporção de
caracteres, não nas fronteiras reais: o silêncio de 3,0 s partia "se|gue", 0,8 s separava "Às três | estalou",
"surgiram | por baixo", 0,55 s cortava "a saí|da", e a fala de S05+ ficava 0,7–2,0 s fora dos blocos.

Correção (sem perda: só remove/insere zeros):
 1) tira de volta os 10 silêncios inseridos (zeros exatos, durações do manifesto) → fala contínua (38,607 s);
 2) fronteiras reais entre frases = vale de energia entre a última palavra de um segmento e a 1ª do próximo
    (palavras do ASR local faster-whisper, guardado em audio/asr_fala_continua.json);
 3) reinsere silêncios SÓ nessas fronteiras, com as âncoras obrigatórias exatas:
    fim de "curte" = 26,029 → silêncio do reveal 26,029–29,029 → "Não era" 29,029 → "Se fosse" 40,682;
    1,5 s de risada pós-S03; demais pausas proporcionais às do manifesto. Total = 46,727 s (totalDuration).
Saídas: audio/master_ep26_nikolas_realinhado.wav, audio/audio_manifest_realinhado.json, timestamps.json.
"""
import json, wave, difflib, re, numpy as np
from pathlib import Path
AQ = Path(__file__).parent; A = AQ / 'audio'
man = json.load(open(A / 'audio_manifest.json'))
w = wave.open(str(A / 'master_ep26_nikolas_atempo095.wav')); sr = w.getframerate(); nch = w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, nch).copy()
TOTAL = man['totalDuration']

# 1) fala contínua
ins_v1 = [s['silenceAfter'] for s in man['segments'][:-1]]
z = (np.abs(x).max(1) == 0); d = np.diff(np.r_[0, z.astype(int), 0]); st = np.where(d == 1)[0]; en = np.where(d == -1)[0]
runs = [(s, e) for s, e in zip(st, en) if e - s > sr * .05]; assert len(runs) == len(ins_v1), runs
keep = np.ones(len(x), bool)
for (s, e), dur in zip(runs, ins_v1):
    n = int(round(dur * sr)); m = (s + e) // 2; keep[m - n // 2: m - n // 2 + n] = False
fala = x[keep]; L = len(fala) / sr

# 2) fronteiras reais (vale de energia)
asr = json.load(open(A / 'asr_fala_continua.json'))  # [inicio, fim, palavra] na fala contínua
mono = fala.astype(float).mean(1) / 32768; hop = sr // 100; nf = len(mono) // hop
db = 20 * np.log10(np.sqrt((mono[:nf * hop].reshape(nf, hop) ** 2).mean(1)) + 1e-9)
def corrida(mask):
    best, s0 = (0, 0, 0), None
    for k, v in enumerate(list(mask) + [False]):
        if v and s0 is None: s0 = k
        if not v and s0 is not None:
            if k - s0 > best[0]: best = (k - s0, s0, k)
            s0 = None
    return best
def vale(j):  # j = índice (ASR) da 1ª palavra do próximo trecho → meio do MAIOR trecho contínuo de silêncio
    fa, fb = int(max(asr[j - 1][0] + .12, asr[j][0] - .40) * 100), int((asr[j][0] + .06) * 100); seg = db[fa:fb]  # perto do início da próxima palavra
    best = corrida(seg < -50)          # ignora resíduos curtos de zeros do master v1 dentro de palavra ("est|alou")
    if best[0] < 5: best = corrida(seg < seg.min() + 8)   # fronteira sem pausa funda (ex.: "lugar. | O")
    return (fa + (best[1] + best[2]) / 2) / 100
FRONT = {'S02': 4, 'S03': 10, 'S04': 23, 'S05': 26, 'S06': 32, 'S07': 45, 'S08': 56, 'S09': 70, 'S10': 77, 'S10_meses': 89, 'S11': 104}
cut = {k: vale(j) for k, j in FRONT.items()}
print('cortes (fala contínua):', {k: round(v, 3) for k, v in cut.items()})

# 3) pausas: âncoras exatas
pre = 26.029 - cut['S09']                       # tudo que entra antes do fim de "curte"
fixo = .1 + .1 + 1.5                             # S01|S02, S02|S03, risada pós-S03
resto = pre - fixo; base = [.8, .8, .55, .67]    # proporção do manifesto (S04|S05, S05|S06, S06|S07, S07|S08)
p4 = [resto * b / sum(base) for b in base]
pos = 40.682 - (cut['S11'] + pre + 3.0)          # entre "Não era" e "Se fosse"
p10 = [pos * .32, pos * .25, pos * .43]          # S09|S10, "meses.|Toda", S10|S11
PAUSAS = [('S02', .1), ('S03', .1), ('S04', 1.5), ('S05', p4[0]), ('S06', p4[1]), ('S07', p4[2]), ('S08', p4[3]),
          ('S09', 3.0), ('S10', p10[0]), ('S10_meses', p10[1]), ('S11', p10[2])]
assert min(p4 + p10) > .2, (p4, p10)
fade = int(.004 * sr); out = []; prev = 0
for k, dur in PAUSAS:
    c = int(round(cut[k] * sr)); seg = fala[prev:c].astype(float)
    if prev: seg[:fade] *= np.linspace(0, 1, fade)[:, None]
    seg[-fade:] *= np.linspace(1, 0, fade)[:, None]; out.append(seg)
    out.append(np.zeros((int(round(dur * sr)), nch))); prev = c
seg = fala[prev:].astype(float); seg[:fade] *= np.linspace(0, 1, fade)[:, None]; out.append(seg)
y = np.concatenate(out); falta = int(round(TOTAL * sr)) - len(y); assert falta >= 0, falta
y = np.concatenate([y, np.zeros((falta, nch))]).round().astype(np.int16)
o = wave.open(str(A / 'master_ep26_nikolas_realinhado.wav'), 'wb'); o.setnchannels(nch); o.setsampwidth(2); o.setframerate(sr); o.writeframes(y.tobytes()); o.close()
def novo(tc):  # tempo na fala contínua → tempo no master novo (soma das pausas inseridas antes dele)
    return tc + sum(dur for k, dur in PAUSAS if cut[k] <= tc)
def fim_ok(a):  # fim do ASR às vezes avança na pausa: nunca passa do próximo corte
    prox = min([c for c in cut.values() if c > a[0]] or [L]); return min(a[1], prox - .01, a[0] + 1.2)

# timestamps: texto REAL do manifesto, tempo das palavras do ASR (alinhamento por sequência)
norm = lambda s: re.sub(r'[^a-zà-ÿ0-9]', '', s.lower())
palv = [(s['id'], p) for s in man['segments'] for p in s['text'].split()]
sm = difflib.SequenceMatcher(None, [norm(p) for _, p in palv], [norm(a[2]) for a in asr], autojunk=False)
par = {}
for i, j, n in sm.get_matching_blocks():
    for q in range(n): par[i + q] = j + q
for bl in sm.get_opcodes():  # substituições 1:1 ("garra"/"garras") também valem
    if bl[0] == 'replace' and bl[2] - bl[1] == bl[4] - bl[3]:
        for q in range(bl[2] - bl[1]): par[bl[1] + q] = bl[3] + q
pal = []
for i, (sid, p) in enumerate(palv):
    if i in par: a = asr[par[i]]; ini, fim = novo(a[0]), novo(fim_ok(a))
    else: ini = fim = None
    pal.append({'seg': sid, 'palavra': p, 'inicio_s': ini, 'fim_s': fim})
for i, q in enumerate(pal):  # interpolação das poucas sem par
    if q['inicio_s'] is None:
        a = pal[i - 1]['fim_s']; b = next(r['inicio_s'] for r in pal[i + 1:] if r['inicio_s'] is not None)
        q['inicio_s'], q['fim_s'] = a, (a + b) / 2
for q in pal: q['inicio_s'] = round(q['inicio_s'], 3); q['fim_s'] = round(max(q['fim_s'], q['inicio_s'] + .08), 3)
# 1ª palavra depois de cada pausa inserida: início = onset real de energia no master novo (ASR erra a borda
# depois de silêncio; ex.: "meses.|Toda" caía ANTES da pausa). Onset = 1º par de quadros de 10 ms > -75 dBFS.
mono = y.astype(float).mean(1) / 32768; hop = sr // 100; nq = len(mono) // hop
dbq = 20 * np.log10(np.sqrt((mono[:nq * hop].reshape(nq, hop) ** 2).mean(1)) + 1e-9)
inv = {j: i for i, j in par.items()}; acum = 0
for k, dur in PAUSAS:
    p_ini = cut[k] + acum; acum += dur; p_fim = p_ini + dur
    i = inv[FRONT[k]]; q0 = int(p_fim * 100) - 1
    on = next(q for q in range(q0, q0 + 60) if dbq[q] > -75 and dbq[q + 1] > -75) / 100
    pal[i]['inicio_s'] = round(on, 3); pal[i]['fim_s'] = round(max(pal[i]['fim_s'], novo(asr[FRONT[k]][1]), on + .08), 3)
segs = []
for s in man['segments']:
    ws = [q for q in pal if q['seg'] == s['id']]
    segs.append({'id': s['id'], 'start': s['start'], 'end': s['end'], 'fala_ini': ws[0]['inicio_s'], 'fala_fim': ws[-1]['fim_s'], 'subtitle': s['subtitle']})
ts = {'fonte': 'audio/master_ep26_nikolas_realinhado.wav', 'metodo': 'fala contínua (silêncios v1 removidos) + ASR local por palavra + pausas só nas fronteiras reais',
      'estimado': False, 'duracao_s': TOTAL, 'segmentos': segs, 'palavras': pal}
json.dump(ts, open(AQ / 'timestamps.json', 'w'), ensure_ascii=False, indent=1)
m2 = dict(man); m2['source'] = 'audio/master_ep26_nikolas_atempo095.wav (mesma voz, silêncios reposicionados)'
m2['method'] = ts['metodo']; m2['pausas_inseridas'] = [{'antes_de': k, 'em_fala_continua_s': round(cut[k], 3), 'dur_s': round(v, 3)} for k, v in PAUSAS]
m2['segments'] = [dict(s, fala_ini=g['fala_ini'], fala_fim=g['fala_fim']) for s, g in zip(man['segments'], segs)]
json.dump(m2, open(A / 'audio_manifest_realinhado.json', 'w'), ensure_ascii=False, indent=1)
print('fala contínua', round(L, 3), 's; master novo', round(len(y) / sr, 3), 's')
for g in segs: print(g['id'], 'janela', g['start'], '-', g['end'], '| fala', g['fala_ini'], '-', g['fala_fim'])

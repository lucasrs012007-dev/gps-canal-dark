#!/usr/bin/env python3
"""EP26: legenda palavra a palavra a partir do TEXTO REAL da voz (audio/audio_manifest.json) + energia do áudio master.

Sem Whisper (não disponível) e sem gastar nada: em cada segmento S01–S11 o texto é dividido em orações (pontuação) e
as orações são presas aos trechos com voz detectados no próprio master (RMS 10 ms); dentro de cada trecho as palavras
são distribuídas por número de letras. Se o número de pausas não bater com o de orações, cai no proporcional por letra
dentro da janela do segmento (método declarado no manifesto). Saída: timestamps.json (lido pela cena).
uso: python3 gera_timestamps.py
"""
import json, re, wave, os
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
MAN = json.load(open(os.path.join(AQUI, 'audio', 'audio_manifest.json'), encoding='utf-8'))
w = wave.open(os.path.join(AQUI, 'audio', 'master_ep26_nikolas_atempo095.wav'))
sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32).reshape(-1, ch).mean(axis=1) / 32768
HOP = int(sr * .01)
rms = np.array([np.sqrt(np.mean(a[i:i + HOP] ** 2) + 1e-12) for i in range(0, len(a) - HOP, HOP)])
db = 20 * np.log10(rms)
voz = db > -38


def trechos(t0, t1, gap_min=.12):
    """trechos com voz dentro de [t0, t1] (s), unindo buracos < gap_min."""
    i0, i1 = int(t0 * 100), min(int(t1 * 100), len(voz))
    runs, ini = [], None
    for i in range(i0, i1):
        if voz[i] and ini is None: ini = i
        if not voz[i] and ini is not None: runs.append([ini, i]); ini = None
    if ini is not None: runs.append([ini, i1])
    out = []
    for r in runs:
        if out and (r[0] - out[-1][1]) / 100 < gap_min: out[-1][1] = r[1]
        else: out.append(r)
    return [(r[0] / 100, r[1] / 100) for r in out if (r[1] - r[0]) >= 4]


def peso(p): return max(1, len(re.sub(r'[^\wÀ-ÿ]', '', p)))


def distribui(palavras, t0, t1):
    tot = sum(peso(p) for p in palavras); t, res = t0, []
    for p in palavras:
        d = (t1 - t0) * peso(p) / tot; res.append([p, t, t + d]); t += d
    return res


saida, log = [], []
for s in MAN['segments']:
    txt = s['subtitle']; ini, fim = s['start'], s['end']
    oracoes = [o.strip() for o in re.findall(r'[^.,:?!]+[.,:?!]?', txt) if o.strip()]
    runs = trechos(ini - .05, fim + .05)
    # junta trechos até sobrar um por oração (funde o menor buraco primeiro)
    while len(runs) > max(len(oracoes), 1):
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        k = int(np.argmin(gaps)); runs[k] = (runs[k][0], runs[k + 1][1]); del runs[k + 1]
    if 1 < len(runs) and len(runs) != len(oracoes):  # pausas != orações: escolhe as fronteiras (entre palavras) que deixam
        from itertools import combinations             # o ritmo da fala mais uniforme; fronteira sem pontuação custa um pouco
        ws, melhor = txt.split(), None
        for corte in combinations(range(1, len(ws)), len(runs) - 1):
            b = (0,) + corte + (len(ws),)
            grupos = [' '.join(ws[b[i]:b[i + 1]]) for i in range(len(runs))]
            vel = [sum(peso(p) for p in g.split()) / (r[1] - r[0]) for g, r in zip(grupos, runs)]
            custo = float(np.std(vel) / np.mean(vel)) + .15 * sum(not re.search(r'[.,:?!]$', ws[c - 1]) for c in corte)
            if melhor is None or custo < melhor[0]: melhor = (custo, grupos)
        oracoes = melhor[1]
    metodo = 'pausas_do_audio' if len(runs) == len(oracoes) and runs else 'proporcional'
    if metodo == 'pausas_do_audio':
        pal = []
        for o, (r0, r1) in zip(oracoes, runs): pal += distribui(o.split(), max(r0, ini - .05), min(r1, fim + .05))
    else:
        pal = distribui(txt.split(), ini, fim)
    for p, a0, a1 in pal: saida.append({'seg': s['id'], 'palavra': p, 'inicio_s': round(a0, 3), 'fim_s': round(a1, 3)})
    log.append(f"{s['id']} {ini:.3f}-{fim:.3f} {len(oracoes)} oracoes, {len(runs)} trechos -> {metodo}")

json.dump({'fonte': 'audio/audio_manifest.json (texto real da voz) + energia do master', 'master': 'audio/master_ep26_nikolas_atempo095.wav',
           'duracao_master_s': MAN['totalDuration'], 'estimado': False, 'metodo': log,
           'segmentos': [{k: s[k] for k in ('id', 'start', 'end', 'subtitle')} for s in MAN['segments']], 'palavras': saida},
          open(os.path.join(AQUI, 'timestamps.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('\n'.join(log)); print(len(saida), 'palavras')

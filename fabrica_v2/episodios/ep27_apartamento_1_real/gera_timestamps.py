#!/usr/bin/env python3
"""EP27: timestamps.json (legenda 1 palavra por vez) a partir da VOZ REAL do master.

Fonte: audio/asr_master.json (faster-whisper medium LOCAL sobre audio/master_ep27_apartamento.wav, sem custo) +
janelas S01–S09 do audio/audio_manifest.json (relógio único = master). Ajustes declarados:
 - grafia: "as" → "às" (prob. 0,01 no ASR; fala = "às");
 - "3 e 14" vira UM token "3:14" (número diegético do episódio), do início do "3" ao fim do "14";
 - palavra que abre frase com duração bem maior que a esperada (o Whisper estica a borda sobre silêncio/SFX):
   início recua até o fim − 1,3× a duração esperada (≈ 0,09 s + 0,065 s por letra);
   palavra que fecha frase esticada: fim = início + 1,6× a esperada (a legenda não fica parada no silêncio).
uso: python3 gera_timestamps.py
"""
import json
import re
from pathlib import Path

AQ = Path(__file__).parent
ASR = json.loads((AQ / 'audio' / 'asr_master.json').read_text(encoding='utf-8'))
MAN = json.loads((AQ / 'audio' / 'audio_manifest.json').read_text(encoding='utf-8'))
W = [[a, b, p] for s in ASR['segmentos'] for a, b, p, _ in s['words']]
inicio_frase = set()
for s in ASR['segmentos']:
    inicio_frase.add(round(s['words'][0][0], 3))
for i in range(1, len(W)):
    if W[i][0] - W[i - 1][1] > .1 or re.search(r'[.?!]$', W[i - 1][2]):
        inicio_frase.add(round(W[i][0], 3))

# grafia
for w in W:
    if w[2] == 'as':
        w[2] = 'às'
# "3 e 14" → "3:14"
out, i = [], 0
while i < len(W):
    if i + 2 < len(W) and W[i][2] == '3' and W[i + 1][2] == 'e' and W[i + 2][2].rstrip('.,') == '14':
        out.append([W[i][0], W[i + 2][1], '3:14' + W[i + 2][2][2:]])
        i += 3
        continue
    out.append(list(W[i]))
    i += 1
W = out


def esperado(p):
    return .09 + .065 * len(re.sub(r'[^\wÀ-ÿ]', '', p))


log = []
for k, w in enumerate(W):
    a, b, p = w
    e = esperado(p)
    if round(a, 3) in inicio_frase and b - a > 1.8 * e:
        na = round(max(a, b - 1.3 * e), 3)
        log.append(f'inicio {p}: {a:.2f} -> {na:.2f}')
        w[0] = na
    fim_frase = re.search(r'[.,?!]$', p) or k == len(W) - 1 or W[k + 1][0] - b > .1
    if fim_frase and (w[1] - w[0]) > 1.8 * e:
        nb = round(w[0] + 1.6 * e, 3)
        log.append(f'fim {p}: {w[1]:.2f} -> {nb:.2f}')
        w[1] = nb

segs = MAN['segments']


def seg_de(t):
    for s in segs:
        if s['new'][0] - 1e-6 <= t < s['new'][1]:
            return s['id']
    return segs[-1]['id']


pal = [{'seg': seg_de(a), 'palavra': p, 'inicio_s': round(a, 3), 'fim_s': round(b, 3)} for a, b, p in W]
segmentos = []
for s in segs:
    ws = [q for q in pal if q['seg'] == s['id']]
    segmentos.append({'id': s['id'], 'beat': s['beat'], 'start': s['new'][0], 'end': s['new'][1],
                      'fala_ini': ws[0]['inicio_s'] if ws else None, 'fala_fim': ws[-1]['fim_s'] if ws else None,
                      'subtitle': ' '.join(q['palavra'] for q in ws)})
json.dump({'fonte': 'audio/asr_master.json (faster-whisper local sobre o master) + janelas do audio/audio_manifest.json',
           'master': 'audio/master_ep27_apartamento.wav', 'duracao_master_s': MAN['master_duration_s'], 'estimado': False,
           'ajustes': log, 'segmentos': segmentos, 'palavras': pal},
          open(AQ / 'timestamps.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for s in segmentos:
    print(f"{s['id']} {s['start']:6.2f}-{s['end']:6.2f} | {s['subtitle']}")
print('\n'.join(log))
print(len(pal), 'palavras')

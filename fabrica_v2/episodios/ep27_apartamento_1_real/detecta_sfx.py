#!/usr/bin/env python3
"""EP27: mapa de SFX MEDIDO no master (os SFX já estão mixados no master; nada é adicionado ao áudio).

Para cada cue do audio/audio_manifest.json procura o ataque real (pico de fluxo espectral, janelas de 10 ms) no master
entre −0,12 s e +0,30 s do tempo do manifesto. Com ataque claro (fluxo ≥ 2,5 σ) usa o tempo medido; sem ataque
(som contínuo: chuva, tic-tac, coração, whoosh suave) fica o tempo do manifesto. Transientes fortes fora da fala que o
manifesto não lista também entram (a cena dá um evento visual pra cada um). Saída: sfx_map.json (a cena lê com ev()).
uso: python3 detecta_sfx.py
"""
import json
import wave
from pathlib import Path

import numpy as np

AQ = Path(__file__).parent
MAN = json.loads((AQ / 'audio' / 'audio_manifest.json').read_text(encoding='utf-8'))
TS = json.loads((AQ / 'timestamps.json').read_text(encoding='utf-8'))
w = wave.open(str(AQ / 'audio' / 'master_ep27_apartamento.wav'))
sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).astype(np.float32).mean(1) / 32768
HOP, N = int(sr * .01), 2048
fr = np.array([x[i:i + N] * np.hanning(N) for i in range(0, len(x) - N, HOP)])
S = np.abs(np.fft.rfft(fr, axis=1))
flux = np.maximum(0, np.diff(np.log1p(S * 10), axis=0)).sum(1)
flux = (flux - np.median(flux)) / np.std(flux)
tf = (np.arange(len(flux)) + 1) * .01
pk = [i for i in range(1, len(flux) - 1) if flux[i] == flux[max(0, i - 8):i + 9].max() and flux[i] >= 2.5]
fala = [(p['inicio_s'] - .03, p['fim_s'] + .03) for p in TS['palavras']]
em_fala = lambda t: any(a <= t <= b for a, b in fala)

IDS = ['trovao', 'kaching_placa', 'whoosh_regra', 'papel_contrato', 'dun_contrato', 'tictac_relogio', 'risada_cetico',
       'passos_noite', 'toc_1', 'toc_2', 'toc_3', 'whoosh_maldicao', 'pop_a', 'pop_b', 'pop_c', 'pop_d', 'coracao',
       'porta_rangendo', 'sting_sussurro', 'boom_reveal', 'boom_cauda', 'whoosh_explicacao', 'pop_voto', 'tranca_abria',
       'passos_fugia', 'slam_comenta']
assert len(IDS) == len(MAN['sfx_cues'])
# nomes dos transientes extras (escuta + posição na história) — o id é só rótulo; o tempo é sempre o medido
NOMES = {4.58: 'papel_2', 4.74: 'papel_3', 32.07: 'pop_icone', 35.08: 'pancada_2', 35.24: 'pancada_3', 36.57: 'pancada_4',
         38.11: 'trinco_click', 40.67: 'macaneta_tranco', 45.31: 'whoosh_aluguel', 47.0: 'acento_caro', 48.3: 'whoosh_voto', 49.69: 'acento_abria'}
cues, usados = [], set()
for cid, c in zip(IDS, MAN['sfx_cues']):
    t0 = c['new_s']
    cand = [i for i in pk if -.12 <= tf[i] - t0 <= .30]
    if cand and t0 > 0:
        i = max(cand, key=lambda i: flux[i] - 10 * abs(tf[i] - t0))
        t, fonte = round(float(tf[i]), 2), f'medido (fluxo {flux[i]:.1f} σ)'
        usados.add(i)
    else:
        t, fonte = t0, 'manifesto (sem ataque: som contínuo/suave)'
    cues.append({'id': cid, 't': t, 'ate': round(t + c['dur_s'], 2), 't_manifesto': t0, 'fonte': fonte, 'nota': c['note']})
extra = 0
for i in pk:
    t = float(tf[i])
    if i in usados or em_fala(t) or flux[i] < 3.0 or any(abs(t - c['t']) < .12 for c in cues):
        continue
    extra += 1
    cues.append({'id': NOMES.get(round(t, 2), f'transiente_{extra}'), 't': round(t, 2), 'ate': round(t + .3, 2), 't_manifesto': None,
                 'fonte': f'medido (fluxo {flux[i]:.1f} σ, fora da fala, não listado no manifesto)', 'nota': 'ataque forte no master'})
cues.sort(key=lambda c: c['t'])
json.dump({'regra': 'SFX JÁ ESTÃO NO MASTER: este mapa só diz ONDE estão (a cena sincroniza o visual); o áudio final é o master sem mixagem nova',
           'master': 'audio/master_ep27_apartamento.wav', 'cues': cues}, open(AQ / 'sfx_map.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for c in cues:
    print(f"{c['t']:6.2f}  {c['id']:18s} manif={c['t_manifesto']}  {c['fonte']}  — {c['nota']}")

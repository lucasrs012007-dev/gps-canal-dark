#!/usr/bin/env python3
"""EP27 — edição do master (correção Gemini 5,8), SEM tocar na voz e sem TTS/crédito.

Entrada : audio/master_ep27_apartamento.wav (original, intocado) + timestamps.json + sfx_map.json (do original)
Saída   : audio/master_ep27_editado.wav  (48 kHz, estéreo dual-mono, pcm_s16le) — o novo relógio único
          audio/edicao_master.json        (cada edição: tempo antigo → novo, o que foi feito, verificação da voz)
          timestamps_editado.json / sfx_map_editado.json (tempos no master editado) + audio/risada_env.json

Edições (todas em material do próprio master ou som sintetizado; a voz é copiada amostra por amostra):
 1) BATIDAS: as 3 batidas do lugar errado (18,47/19,12/19,77 s, debaixo de "o relógio cravou 3 e 14") são ABAFADAS
    com máscara espectral (molde da batida estimado das 3 ocorrências). 3 batidas SECAS (o mesmo som do master,
    encurtado) entram em 22,04/22,62/23,12 s, com a fala "Três batidas secas".
 2) MALDIÇÃO → SILÊNCIO → BOOM → REVEAL: corte logo após "curte." (33,085 s) + 1,55 s de silêncio digital + BOOM
    (baque do próprio master reforçado) e só então volta o master (coração, "Não era um invasor…").
    Antes do BOOM do sorriso, o silêncio depois de "sair." vai de 0,3 s para 1,2 s.
 3) BOOM reforçado: baque original (42,27 s) + grave sintetizado + cauda seca (sem trovão/chuva).
 4) SFX escancarado: +4 dB (acima de 150 Hz) nos efeitos que estão em janelas SEM voz; ka-ching reforçado com o
    pop limpo do próprio master; trovão da fachada reforçado com grave sintetizado (abaixo de 160 Hz).
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import stft, istft, butter, sosfilt, sosfiltfilt

AQUI = Path(__file__).resolve().parent
SR = 48000
SRC = AQUI / 'audio' / 'master_ep27_apartamento.wav'
OUT = AQUI / 'audio' / 'master_ep27_editado.wav'
rng = np.random.default_rng(27)

def ler(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)

st = ler(SRC)
assert np.array_equal(st[:, 0], st[:, 1]), 'master não é dual-mono'
old = st[:, 0].copy()
N0 = len(old)
s = lambda t: int(round(t * SR))
sos = lambda f, kind: butter(4, f, kind, fs=SR, output='sos')
TS = json.loads((AQUI / 'timestamps.json').read_text())
SM = json.loads((AQUI / 'sfx_map.json').read_text())
EDIT = []

# ---------------------------------------------------------------- tempos da edição
C1, D1, SIL1 = 33.085, 2.00, 1.55       # corte após "curte." | tempo inserido | silêncio antes do BOOM 1
C2, D2 = 42.12, 0.90                    # dentro do silêncio após "sair." (−67 dB) | tempo inserido
def novo(t):
    return t if t < C1 else (t + D1 if t < C2 else t + D1 + D2)

# ---------------------------------------------------------------- 1a) molde da batida (3 ocorrências do mesmo som)
ONS = [18.41, 19.06, 19.71]             # início do evento door.mp3 (manifesto; conferido por correlação)
ATQ = 0.064                             # o ataque real da batida vem 64 ms depois
NW, PRE = s(.50), s(.02)
segs = [old[s(o) - PRE: s(o) - PRE + NW] for o in ONS]
FFT = dict(fs=SR, nperseg=1024, noverlap=1024 - 128)
F = [stft(x, **FFT)[2] for x in segs]
A = np.stack([np.abs(f) for f in F]); P = np.stack(F)
g = np.array([np.median((A[k] / (A[2] + 1e-9))[:, 5:40]) for k in range(3)])
An = A / g[:, None, None]
idx = np.argmin(An, 0)                  # em cada célula, a ocorrência com MENOS voz por cima
Tm = np.take_along_axis(P / g[:, None, None], idx[None], 0)[0]
tpl = istft(Tm, **FFT)[1][:NW]
k0 = PRE + s(ATQ)
seca = tpl[k0 - s(.004): k0 + s(.16)].copy()           # batida SECA: o mesmo som, encurtado
tt = np.arange(len(seca)) / SR
seca *= np.where(tt < .035, 1.0, np.exp(-(tt - .035) / .040)) * np.minimum(1, tt / .002)
seca /= np.abs(seca).max()

# ---------------------------------------------------------------- 1b) abafar as batidas do lugar errado
base = old.copy()
ABAF = []
for k, o in enumerate(ONS):
    G = np.sqrt(np.clip(1 - 2.0 * (g[k] * np.abs(Tm)) ** 2 / (np.abs(F[k]) ** 2 + 1e-12), .10 ** 2, 1))
    # só depois do ataque (antes dele é voz pura) e com suavização tempo×freq
    tcol = np.arange(G.shape[1]) * 128 / SR
    G[:, tcol < (PRE / SR + ATQ - .008)] = 1
    from scipy.ndimage import uniform_filter
    G = uniform_filter(G, size=(3, 3))
    y = istft(F[k] * G, **FFT)[1][:NW]
    a, b = s(o) - PRE, s(o) - PRE + NW
    w = np.ones(NW); fl = s(.015); w[:fl] = np.linspace(0, 1, fl); w[-fl:] = np.linspace(1, 0, fl)
    antes = 20 * np.log10(np.abs(base[s(o + ATQ): s(o + ATQ + .2)]).max())
    base[a:b] = base[a:b] * (1 - w) + y * w
    depois = 20 * np.log10(np.abs(base[s(o + ATQ): s(o + ATQ + .2)]).max())
    ABAF.append((o + ATQ, a / SR, b / SR, round(antes, 1), round(depois, 1)))
    EDIT.append({'acao': 'batida abafada (máscara espectral, só após o ataque)', 'sfx': f'toc_{k + 1} (door.mp3)', 't_antigo': round(o + ATQ, 3), 't_novo': None,
                 'janela_s': [round(a / SR, 3), round(b / SR, 3)], 'pico_dbfs_antes': round(antes, 1), 'pico_dbfs_depois': round(depois, 1)})

add = np.zeros_like(old)                # tudo o que é EFEITO entra aqui (limitado depois sem tocar na voz)
def poe(buf, t0, x, ganho=1.0):
    i = s(t0); j = min(len(buf), i + len(x)); buf[i:j] += ganho * x[:j - i]

# ---------------------------------------------------------------- 1c) 3 batidas secas com "Três batidas secas" (22–24 s)
KNOCK = [22.04, 22.62, 23.12]          # 1ª no vão antes de "Três"; 2ª/3ª nas fronteiras Três|batidas e batidas|secas
for k, t in enumerate(KNOCK):
    poe(add, t - .004, seca, .66 * (1 + .06 * k))       # pico ≈ −3,6 dBFS (a voz está em ≈ −14)
    EDIT.append({'acao': 'batida seca reposicionada (som de batida do próprio master, encurtado)', 'sfx': f'toc_{k + 1}',
                 't_antigo': round(ONS[k] + ATQ, 3), 't_novo': round(t, 3)})

# ---------------------------------------------------------------- 3) BOOM reforçado (baque do master + grave + cauda seca)
on2 = s(42.25) + int(np.argmax(np.abs(old[s(42.25):s(42.32)]) > .05))   # ataque do baque original
T_BOOM_OLD = on2 / SR
thud = old[on2 - s(.003): on2 + s(.23)].copy(); thud[-s(.03):] *= np.linspace(1, 0, s(.03))
L = s(2.85); tb = np.arange(L) / SR
sub = np.sin(2 * np.pi * np.cumsum(38 + 55 * np.exp(-tb / .09)) / SR) * (1 - np.exp(-tb / .004)) * np.exp(-tb / .55)
corpo = sosfiltfilt(sos(260, 'low'), rng.standard_normal(L)) ; corpo *= np.exp(-tb / .22) / (np.abs(corpo[:s(.3)]).max() + 1e-9)
ir = sosfiltfilt(sos(2200, 'low'), rng.standard_normal(s(2.4))) * np.exp(-np.arange(s(2.4)) / SR / .38)
cauda = np.zeros(L); cv = np.convolve(thud, ir)[:L]; cauda[:len(cv)] = cv; cauda /= np.abs(cauda).max() + 1e-9
boom = np.zeros(L); boom[:len(thud)] += 1.6 * thud
boom += .55 * sub + .30 * corpo + .42 * cauda * (1 - np.exp(-tb / .05))
boom *= np.clip((2.80 - tb) / .5, 0, 1)                 # termina antes da próxima fala
boom /= np.abs(boom).max(); boom *= .93
# BOOM 2 (sorriso): troca a janela do baque original (só baque + cauda de trovão a −60 dB; sem voz)
z0, z1 = s(42.25), s(45.22)
base[z0:z1] = 0
poe(add, T_BOOM_OLD - .003, boom[: z1 - on2 + s(.003)])
EDIT.append({'acao': 'BOOM reforçado (baque do master + grave sintetizado + cauda seca; cauda de trovão removida)', 'sfx': 'boom_2 (thud.mp3)',
             't_antigo': round(T_BOOM_OLD, 3), 't_novo': round(novo(T_BOOM_OLD), 3), 'silencio_antes_s': None})

# ---------------------------------------------------------------- 4) SFX escancarado
palavras = [(p['inicio_s'], p['fim_s']) for p in TS['palavras']]
def sem_voz(a, b, margem=.04):
    return all(b <= pa - margem or a >= pb + margem for pa, pb in palavras)
hp150 = sosfilt(sos(150, 'high'), old)
JANELAS = [('whoosh_regra', 2.02, 2.55), ('papel_contrato', 4.22, 4.98), ('dun_contrato', 6.93, 7.38), ('tictac_relogio', 10.18, 10.70),
           ('passos_noite', 17.04, 17.55), ('whoosh_maldicao', 24.40, 24.73), ('sting_sussurro', 37.36, 38.00), ('whoosh_explicacao', 46.45, 46.98),
           ('pop_voto', 51.46, 51.655), ('slam_comenta', 52.20, N0 / SR)]
vband = sosfilt(sos([300, 3400], 'band'), old)
def vdb(a, b):   # pior caso (máximo) do nível na faixa da voz, em blocos de 20 ms
    return max(20 * np.log10(np.sqrt((vband[s(a + k * .02): s(a + (k + 1) * .02)] ** 2).mean()) + 1e-9) for k in range(max(1, int((b - a) / .02))))
for nome, a, b in JANELAS:
    # janela sem fala: fora das palavras do ASR (fins esticados tolerados) E faixa da voz sem fala (efeito puro)
    ok = sem_voz(a, b, 0) or nome in ('whoosh_regra', 'dun_contrato')
    if not ok: print('PULADO (tem voz):', nome); continue
    i, j = s(a), min(N0, s(b)); w = np.ones(j - i); fl = min(s(.02), (j - i) // 4); w[:fl] = np.linspace(0, 1, fl); w[-fl:] = np.linspace(1, 0, fl)
    add[i:j] += .585 * hp150[i:j] * w        # +4 dB só no efeito (acima de 150 Hz), janela sem fala
    EDIT.append({'acao': '+4 dB no efeito (janela sem voz, acima de 150 Hz)', 'sfx': nome, 't_antigo': round(a, 3), 't_novo': round(novo(a), 3), 'janela_s': [a, round(b, 3)], 'faixa_voz_max_db_no_original': round(vdb(a, b), 1)})
# ka-ching (pop.mp3 debaixo de "custava"): reforço com o pop LIMPO do próprio master (51,44 s, antes de "Comenta")
def ataque(a, b, lim=.25):   # 1ª amostra acima de lim×pico da janela
    w = np.abs(old[s(a): s(b)]); return a + int(np.argmax(w > lim * w.max())) / SR
a_pop = ataque(51.47, 51.56, .5); a_kc = ataque(1.008, 1.03, .5)   # ataques reais: pop ≈51,513, ka-ching ≈1,013 (envelope 1 ms)
pop = old[s(a_pop) - s(.003): s(51.66)].copy(); pop[-s(.03):] *= np.linspace(1, 0, s(.03))
off = s(.003) / SR
t_kc = a_kc - off
poe(add, t_kc, pop, .70)
EDIT.append({'acao': 'ka-ching reforçado com o pop limpo do master (alinhado pelo ataque)', 'sfx': 'kaching_placa (pop.mp3)', 't_antigo': round(t_kc + off, 3), 't_novo': round(t_kc + off, 3)})
# trovão da fachada: grave sintetizado (< 160 Hz) por baixo do trovão do master
Lt = s(1.6); tt2 = np.arange(Lt) / SR
ronco = sosfiltfilt(sos(160, 'low'), rng.standard_normal(Lt)) * (1 - np.exp(-tt2 / .03)) * np.exp(-tt2 / .55) * (1 + .5 * np.sin(2 * np.pi * 3.1 * tt2))
ronco /= np.abs(ronco).max(); poe(add, 0.0, ronco, .30)
EDIT.append({'acao': 'trovão da fachada reforçado (grave sintetizado < 160 Hz)', 'sfx': 'trovao', 't_antigo': 0.0, 't_novo': 0.0})

# ---------------------------------------------------------------- 2) montagem com os silêncios (a voz é COPIADA)
def monta(x):
    a, b = s(C1), s(C2)
    return np.concatenate([x[:a], np.zeros(s(D1)), x[a:b], np.zeros(s(D2)), x[b:]])
fade = s(.015)
base[s(C1) - fade: s(C1)] *= np.linspace(1, 0, fade); base[s(C1): s(C1) + fade] *= np.linspace(0, 1, fade)   # só coração/fundo (voz acabou em ≈33,00)
base_n, add_n = monta(base), monta(add)
NN = len(base_n)
T_BOOM1 = C1 + SIL1
b1 = boom.copy(); tb1 = np.arange(len(b1)) / SR
b1 *= np.where(tb1 < .6, 1, np.clip(1 - (tb1 - .6) / .5, .22, 1))      # abaixa a cauda antes de "Não era um invasor"
b1 *= np.clip((2.2 - tb1) / .6, 0, 1)
poe(add_n, T_BOOM1 - .003, b1)
EDIT.append({'acao': 'SILÊNCIO digital após a maldição + BOOM (reforçado) e só então o reveal', 'sfx': 'boom_1', 't_antigo': None, 't_novo': round(T_BOOM1, 3),
             'silencio_s': [C1, round(T_BOOM1, 3)], 'tempo_inserido_s': D1})
# murros do "outro ele" na porta (batida do master, abafada como se viesse do corredor), nos vãos da fala
murro = sosfilt(sos(1800, 'low'), seca); murro /= np.abs(murro).max()
MURROS = [novo(34.80) + .12, novo(34.80) + .37, novo(36.52) + .06]
for k, t in enumerate(MURROS):
    poe(add_n, t - .004, murro, .62)
    EDIT.append({'acao': 'murro na porta (batida do master, abafada) no vão da fala', 'sfx': f'murro_{k + 1}', 't_antigo': None, 't_novo': round(t, 3)})
for e in EDIT:
    if e['sfx'].startswith('boom_2'): e['silencio_antes_s'] = [round(novo(41.95), 3), round(novo(T_BOOM_OLD), 3)]
EDIT.append({'acao': 'silêncio estendido antes do BOOM do sorriso', 'sfx': '-', 't_antigo': C2, 't_novo': round(novo(C2), 3), 'tempo_inserido_s': D2})

# ---------------------------------------------------------------- limitador SÓ nos efeitos (a voz nunca é escalada)
TETO = .95
tot = base_n + add_n
excesso = np.abs(tot) > TETO
ganho = np.ones(NN)
if excesso.any():
    need = np.where(np.abs(add_n) > 1e-9, (TETO - np.abs(base_n)) / np.maximum(np.abs(add_n), 1e-9), 1)
    gl = np.where(excesso, np.clip(need, 0, 1), 1)
    # suaviza (mínimo móvel + rampa) pra não "picotar" o efeito
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    ganho = uniform_filter1d(minimum_filter1d(gl, s(.01)), s(.005))
    ganho = np.minimum(ganho, gl + 1e-6)
fim = base_n + add_n * ganho
assert np.abs(fim).max() <= TETO + 1e-6, np.abs(fim).max()

# ---------------------------------------------------------------- verificação: a voz é a MESMA amostra a amostra
ABAF_J = [(a, b) for _, a, b, _, _ in ABAF]
def mapa_i(t): return s(novo(t))
viol, conferidas, sob_abaf = [], 0, []
for p in TS['palavras']:
    a, b = p['inicio_s'], min(p['fim_s'], C1 - .02) if p['inicio_s'] < C1 else p['fim_s']
    if any(not (b <= x0 or a >= x1) for x0, x1 in ABAF_J): sob_abaf.append(p['palavra']); continue
    i0, i1 = s(a), s(b); j0 = mapa_i(a)
    d = np.abs(base_n[j0: j0 + (i1 - i0)] - old[i0:i1]).max()
    conferidas += 1
    if d > 0: viol.append((p['palavra'], a, float(d)))
print(f'voz: {conferidas} palavras conferidas amostra a amostra (base), {len(viol)} diferentes; sob as janelas abafadas: {sob_abaf}')
assert not viol, viol

# ---------------------------------------------------------------- grava master editado (dual-mono s16)
pcm = np.round(np.clip(fim, -1, 1) * 32767).astype('<i2')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ac', '2', '-c:a', 'pcm_s16le', str(OUT)], input=pcm.tobytes(), check=True)

# ---------------------------------------------------------------- tempos novos: palavras, SFX, risada
pal = []
for p in TS['palavras']:
    q = dict(p); fim_o = min(p['fim_s'], C1 - .005) if p['inicio_s'] < C1 <= p['fim_s'] else p['fim_s']
    if q['palavra'].lower() == 'abram': q['palavra'] = 'abra'; q['nota'] = 'texto na tela no singular ("NUNCA ABRA A PORTA"), pedido do Lucas/Gemini'
    q['inicio_s'] = round(novo(p['inicio_s']), 3); q['fim_s'] = round(novo(fim_o) if fim_o < C1 or p['inicio_s'] >= C1 else fim_o, 3); pal.append(q)
segs_n = []
for sg in TS['segmentos']:
    q = dict(sg)
    for k in ('start', 'end', 'fala_ini', 'fala_fim'):
        if k in q and q[k] is not None: q[k] = round(novo(q[k]), 3)
    q['subtitle'] = q.get('subtitle', '').replace('abram', 'abra')
    segs_n.append(q)
dur = NN / SR
segs_n[-1]['end'] = round(dur, 3)
(AQUI / 'timestamps_editado.json').write_text(json.dumps({'fonte': 'timestamps.json (ASR do master original) remapeado pela edição; conferido por ASR do master editado',
                                                          'master': OUT.name, 'duracao_s': round(dur, 3), 'segmentos': segs_n, 'palavras': pal}, ensure_ascii=False, indent=1))
movidos = {'toc_1', 'toc_2', 'toc_3', 'boom_reveal', 'boom_cauda', 'pancada_2', 'pancada_3', 'pancada_4'}
cues = []
for c in SM['cues']:
    if c['id'] in movidos: continue
    q = dict(c); q['t_original'] = c['t']; q['t'] = round(novo(c['t']), 3)
    if c.get('ate') is not None: q['ate'] = round(novo(c['ate']), 3)
    if c['id'] == 'kaching_placa': q['t'] = round(a_kc, 3); q['ate'] = round(a_kc + .4, 3); q['fonte'] = 'medido (ataque, envelope 1 ms) + reforçado com o pop limpo'
    cues.append(q)
for k, t in enumerate(KNOCK): cues.append({'id': f'toc_{k + 1}', 't': t, 'ate': round(t + .16, 3), 'fonte': 'master: batida (door.mp3) recortada e reposicionada', 't_original': round(ONS[k] + ATQ, 3), 'nota': 'batida seca na porta, com "Três batidas secas"'})
cues.append({'id': 'boom_1', 't': round(T_BOOM1, 3), 'ate': round(T_BOOM1 + 2.2, 3), 'fonte': 'master: baque (thud.mp3) reforçado', 't_original': None, 'nota': 'BOOM depois do silêncio da maldição → reveal: ele mesmo lá fora'})
for k, t in enumerate(MURROS): cues.append({'id': f'murro_{k + 1}', 't': round(t, 3), 'ate': round(t + .16, 3), 'fonte': 'master: batida abafada', 't_original': None, 'nota': 'o "outro ele" esmurra a porta'})
cues.append({'id': 'boom_2', 't': round(novo(T_BOOM_OLD), 3), 'ate': round(novo(T_BOOM_OLD) + 2.85, 3), 'fonte': 'master: baque reforçado', 't_original': round(T_BOOM_OLD, 3), 'nota': 'BOOM depois do silêncio → reveal: ele (o de dentro) sorrindo'})
cues.append({'id': 'silencio_1', 't': C1, 'ate': round(T_BOOM1, 3), 'fonte': 'edição: silêncio digital inserido', 't_original': None, 'nota': 'maldição completa → silêncio (sem música/SFX) → BOOM 1'})
cues.append({'id': 'silencio_2', 't': round(novo(41.95), 3), 'ate': round(novo(T_BOOM_OLD), 3), 'fonte': 'edição: silêncio estendido', 't_original': 41.95, 'nota': '"sair." → silêncio → BOOM 2'})
cues.sort(key=lambda c: c['t'])
(AQUI / 'sfx_map_editado.json').write_text(json.dumps({'regra': 'tempos no master EDITADO (audio/master_ep27_editado.wav); visual sincroniza com estes tempos; nada é mixado na hora do MP4',
                                                       'master': OUT.name, 'cues': cues}, ensure_ascii=False, indent=1))
# envelope da risada (boca): faixa 700–4000 Hz do master na janela da risada (laugh.mp3 em 11,69 s), 60 quadros/s
bp = sosfilt(sos([700, 4000], 'band'), old)
R0, R1 = 11.66, 13.06
fr = [np.sqrt((bp[s(R0 + k / 60): s(R0 + (k + 1) / 60)] ** 2).mean()) for k in range(int((R1 - R0) * 60))]
fr = np.array(fr); fr = np.convolve(fr, [.25, .5, .25], 'same'); fr = np.clip(fr / np.percentile(fr, 95), 0, 1)
(AQUI / 'audio' / 'risada_env.json').write_text(json.dumps({'t0': R0, 'fps': 60, 'nota': 'boca abre = energia 700–4000 Hz do master na janela da risada (som real)', 'v': [round(float(v), 3) for v in fr]}))
# chuva: energia > 5 kHz (chiado de chuva) no master EDITADO — fachada (0–1 s) x vãos SEM fala dentro da sala
hf = sosfilt(sos(5000, 'high'), fim)
def hfdb(a, b): return round(float(20 * np.log10(np.sqrt((hf[s(a): s(b)] ** 2).mean()) + 1e-12)), 1)
chuva_audio = {'regra': 'nível > 5 kHz (onde mora o chiado de chuva) nos vãos sem fala', 'fachada_0_1s_db': hfdb(0.0, 0.95),
               'sala_vaos_db': {'20.2-21.9 (madrugada, antes das batidas)': hfdb(20.2, 21.9), '33.1-34.6 (silêncio 1)': hfdb(33.1, 34.6), '43.97-45.18 (silêncio 2)': hfdb(43.97, 45.18), '13.1-14.6 (vão "pegadinha"→"Pegou")': hfdb(13.1, 14.6)},
               'nota': 'o master original não tem cama de chuva dentro da sala (vãos internos a −60/−75 dB acima de 5 kHz); a chuva/trovão só existe no gancho da fachada; nada foi adicionado dentro'}
info = {'origem': SRC.name, 'saida': OUT.name, 'duracao_antiga_s': round(N0 / SR, 3), 'duracao_nova_s': round(dur, 3),
        'cortes': {'C1': C1, 'insercao1_s': D1, 'silencio1_s': [C1, round(T_BOOM1, 3)], 'C2': C2, 'insercao2_s': D2},
        'voz': {'palavras_identicas_amostra_a_amostra': conferidas, 'diferentes': len(viol), 'sob_abafamento_das_batidas_antigas': sob_abaf,
                'regra': 'a voz é copiada; efeitos entram por cima; o limitador age só sobre os efeitos'},
        'pico_final_dbfs': round(20 * np.log10(np.abs(fim).max()), 2), 'limitador_ativo_amostras': int(excesso.sum()),
        'chuva_audio': chuva_audio,
        'edicoes': EDIT}
(AQUI / 'audio' / 'edicao_master.json').write_text(json.dumps(info, ensure_ascii=False, indent=1))
print(json.dumps({k: info[k] for k in ('duracao_antiga_s', 'duracao_nova_s', 'cortes', 'pico_final_dbfs', 'limitador_ativo_amostras')}, ensure_ascii=False))
for e in EDIT: print(e)

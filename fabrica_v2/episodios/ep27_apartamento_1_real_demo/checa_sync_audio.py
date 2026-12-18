#!/usr/bin/env python3
"""Confere no audio/sfx_mix.wav que cada efeito do sfx_map.json sobe no próprio tempo → qa/sfx_sync_audio.json. Rodar nesta pasta."""
import json, wave, numpy as np
w=wave.open('audio/sfx_mix.wav'); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float).mean(1)/32768; SR=48000
M=json.load(open('sfx_map.json'))['cues']; R=[]
for c in M:
    if c['id'] in ('chuva_loop','corte_seco'): continue
    t=c['t'] - (.09 if c['id'].startswith('whoosh') else 0); i=int(t*SR); w0=int(.03*SR)
    rms=lambda a,b: np.sqrt(np.mean(x[max(0,a):b]**2)) if b>a else 1e-5; w1=int(.01*SR)
    pre=rms(i-int(.06*SR),i) if i>0 else 1e-4; pos=max(rms(k,k+w1) for k in range(i,i+int(.12*SR),w1//2))
    R.append(dict(id=c['id'],t_mapa=c['t'],inicio_audio_s=round(t,3),ganho_db=float(round(20*np.log10(pos/max(pre,1e-5)),1))))
ok=all(r['ganho_db']>0 for r in R)
for r in R: print(r)
print('OK' if ok else 'FALHOU')
json.dump({'nota':'pico de energia (janelas de 10 ms) nos 120 ms depois vs 60 ms antes do início de cada efeito em audio/sfx_mix.wav (whoosh começa 0,09 s antes do corte pra estourar NO corte); >0 dB = entra no tempo do mapa','cues':R,'ok':ok},open('qa/sfx_sync_audio.json','w'),indent=1,ensure_ascii=False)

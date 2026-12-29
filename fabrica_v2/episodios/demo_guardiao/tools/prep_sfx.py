#!/usr/bin/env python3
"""Corta e normaliza as gravacoes CC0 novas em audio/sfx/*.wav (48k mono, ataque em <= 5 ms) e grava audio/sfx/creditos.json.
uso: prep_sfx.py <pasta com <id>.mp3 e meta.json>   (previas publicas do freesound; a licenca CC0 foi conferida na pagina de cada som)
Os demais SFX sao lidos das pastas demo_voxel_linha_reta e demo_voxel_linha_reta_v4, sem copia."""
import json, pathlib, subprocess, sys, wave
import numpy as np
SR = 48000; RAW = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent / "audio" / "sfx"; OUT.mkdir(parents=True, exist_ok=True)
# nome: (id no freesound, a partir de (s), duracao (s)); o corte comeca no ataque achado depois do ponto dado
CORTE = {
 "servo": (264592, 0, 1.3), "corta_ar": (60024, 0, .5),
 "trava": (445099, .3, .95), "bigorna": (270588, .35, .6), "metal_grave": (201094, 0, 1.1), "porta_aco": (406197, .25, 2.0),
 "rangido": (238289, 0, 3.0), "rangido_fino": (119468, 0, 2.6), "tique": (475435, 0, .2),
 "faisca": (396240, 1.55, 2.8), "solda": (256915, .7, 3.4), "jato": (234782, .4, 1.0), "vapor": (457294, 0, 3.6), "vapor_longo": (675574, .3, 9.0), "ar_curto": (753138, .1, .6),
 "alavanca": (151271, .15, .47), "disjuntor": (139970, 1.3, 2.2), "liga": (389755, 1.5, 3.0), "desliga": (389755, 4.75, 3.0), "maquina": (139663, 4.4, 5.0),
 "pisada": (231347, 6.45, 1.3), "pisada2": (231347, 9.05, .8), "pistao": (231347, 4.85, 1.1),
 "tampa_bate": (167917, .3, 1.8), "tampa_gira": (73199, 6.6, 2.4), "tampa_solta": (210100, 15.0, .9), "corrente": (448917, .25, .75), "cadeado": (345070, 3.05, .5),
 "folha": (207867, 0, .36), "estalo": (194719, 0, .2), "brasa": (181563, 29.0, 3.4), "brasa_puxa": (853043, 17.4, 1.6),
 "plateia_ooh": (264499, 5.95, 1.7), "plateia_viva": (182571, .9, 2.6), "plateia_susto2": (207779, .1, 1.3),
 "caixa_abre": (573654, .15, 1.35), "caixa_quebra": (66780, 0, .7), "bau": (570484, 1.15, .6), "canhao": (187767, 0, 5.6), "vento_neve": (97396, 0, 30.0)}
meta = json.loads((RAW / "meta.json").read_text()); cred = {}
for n, (sid, ini, d) in CORTE.items():
    m = meta[str(sid)]; assert m["cc0"], (n, sid)
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(RAW / f"{sid}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)[int(ini * SR):].astype(np.float64)
    a = a[max(0, int(np.argmax(np.abs(a[:int(d * SR)]) > .12 * np.abs(a[:int(d * SR)]).max())) - int(.003 * SR)):][:int(d * SR)].copy()
    f = min(len(a) // 4, int(.06 * SR)); a[:96] *= np.linspace(0, 1, 96); a[-f:] *= np.linspace(1, 0, f); a *= .9 / np.abs(a).max(); at = int(np.argmax(np.abs(a) > .09)) / SR * 1000; assert at <= 5, (n, at)
    with wave.open(str(OUT / f"{n}.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype("<i2").tobytes())
    cred[n] = {"titulo": m["titulo"], "autor": m["autor"], "url": m["url"], "licenca": "CC0"}; print(n, round(len(a) / SR, 2), f"{at:.1f}ms", end=" | ")
(OUT / "creditos.json").write_text(json.dumps(cred, ensure_ascii=False, indent=1))

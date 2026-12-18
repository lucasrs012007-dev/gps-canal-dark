# EP27 DEMO — "Porta 03:14" (validação: gancho + regra)

Demo de **10,0 s** (600 quadros a 60 fps, 1080x1920 + 540x960). Corrigida após a nota 6,8 do Gemini: **não expande** e não vira episódio completo.
**Voz NÃO gerada** (só o manifesto pronto) e **sem maldição** (a maldição exata entra depois). Áudio do MP4 = só SFX procedurais (custo zero).
Motor: cópia do motor do EP26 (2D com contorno grosso sobre 3D claro, sala única `roomGroup`, worldState = função do tempo,
regra dos 180°: toda câmera em +z olhando −z). Personagem: o cético (amigo do topete), parado no MESMO lugar de B a E2.

| plano | tempo (s) | beat | fala (manifesto) | SFX (sfx_map.json) |
|---|---|---|---|---|
| A1 | 0,0–1,0 | GANCHO: fachada na chuva, raio | "Esse apê custa…" | chuva (loop 0–10) · trovão 0,00 |
| A2 | 1,0–2,1 | NÚMERO DIEGÉTICO: placa "ALUGA-SE R$ 1,00" | "…1 real." | whoosh 1,00 · caixa registradora 1,10 |
| B | 2,1–4,2 | PARADOXO + POV CÉTICO: segura o contrato e ri | "Ninguém passa da primeira noite." | whoosh 2,10 · risada debochada 3,80 |
| C | 4,2–6,4 | REGRA: cláusula 7 acende | "Regra: às 3:14, não abra a porta." | whoosh 4,20 · sting 5,92 (na palavra "porta") |
| D | 6,4–8,2 | ANALOGIA CELULAR: assina sem ler, marca "Li e aceito" | "Ele assinou igual termo de celular." | whoosh 6,40 · caneta 6,60–7,50 · plim 7,70 |
| E1 | 8,2–9,0 | relógio 03:13 → **03:14** (visor digital + ponteiros) | "Três e catorze." | whoosh 8,20 · clique 03:14 8,60 · luz pisca 8,60 |
| E2 | 9,0–10,0 | REVEAL: porta na parede ESQUERDA (sempre à esquerda dele) — 3 batidas, maçaneta gira, abre uma fresta: olhos no escuro | — | whoosh 9,00 · batidas 9,10/9,28/9,46 · maçaneta 9,58–9,72 · rangido 9,70–10,20 · corte seco 10,00 |

## Fontes únicas de tempo
- `audio/voice_manifest.json` — texto + tempo ALVO de cada palavra (voz sugerida: ElevenLabs Nikolas, **a confirmar com o Lucas; não gerada**).
  `timestamps.json` sai dele; a legenda (1 palavra por vez, sem caixa) entra no `inicio_s` de cada palavra.
- `sfx_map.json` — cada efeito com `t`/`ate`. A cena (`definirSFX`) e o mixer (`mix_sfx.py`) leem o MESMO arquivo.

## Comandos (dentro desta pasta)
```
python3 mix_sfx.py             # audio/sfx_mix.wav (48 kHz estéreo, 10,000 s) nos tempos do mapa
python3 checa_sync_audio.py    # cada efeito sobe no seu tempo → qa/sfx_sync_audio.json
node render.mjs --stills       # stills dos beats + folhas + qa/sfx_cues.json
node render.mjs --prova        # checklist nos 600 quadros → qa/prova_demo.json
node render.mjs --frames 0 599 1080 1920 out/frames_1080
node render.mjs --final        # MP4 1080 + 540 com o sfx_mix e gate ffprobe/movimento → qa/gate_ffprobe.json
```
Quando a voz for gravada (com OK): alinhar por ASR, regravar os tempos no manifesto/timestamps.json e re-renderizar.
Status: **não publicado** (aguarda OK do Lucas + Gemini).

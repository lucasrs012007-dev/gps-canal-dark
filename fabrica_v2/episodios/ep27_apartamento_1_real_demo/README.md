# EP27 DEMO — "Apartamento 1 Real" (validação: gancho + regra)

Demo de **10,0 s** (600 quadros a 60 fps, 1080x1920 + 540x960), **sem voz** e **sem maldição** (a maldição exata entra na versão completa).
Molde adaptado (só a estrutura; tema, personagens e falas originais): paradoxo → POV do cético → número diegético → regra →
analogia celular → pista do espelho. Motor: cópia do motor do EP26 (2D contorno grosso sobre 3D claro, sala única `roomGroup`,
worldState = função do tempo, regra dos 180°: toda câmera em +z olhando −z). Personagem: o cético (amigo do topete).

| plano | tempo | beat do molde | legenda (roteiro, tempo estimado) | SFX marcado |
|---|---|---|---|---|
| A1 | 0,0–1,0 | GANCHO: fachada do prédio na chuva, raio | "Esse apê custa…" | trovão CABRUM! 0,00 · chuva (loop) |
| A2 | 1,0–2,1 | NÚMERO DIEGÉTICO: placa "ALUGA-SE R$ 1,00" na janela acesa | "…1 real." | caixa registradora KA-CHING! 1,10 |
| B | 2,1–4,2 | PARADOXO + POV CÉTICO: segura o contrato (R$ 1,00) e desdenha | "Ninguém passa da primeira noite." | whoosh 2,10 · PFF! 3,55 |
| C | 4,2–6,4 | REGRA (o que o cético vê): cláusula 7 acende | "Cláusula 7: às 3h, não olhe o espelho." | whoosh 4,20 · DUN! 5,92 |
| D | 6,4–8,2 | ANALOGIA CELULAR: assina sem ler, marca "Li e aceito os termos" | "Ele assinou igual termo de celular." | RISC RISC 6,6–7,5 · PLIM! 7,70 |
| E1 | 8,2–9,0 | relógio da parede vira 03:00 (salto de tempo) | "Três horas." | TIC TAC 8,2 · DONG! 8,60 · luz apaga 9,0 |
| E2 | 9,0–10,0 | PISTA DO ESPELHO: ele olha, vira; o reflexo não vira e sorri pra câmera | — | VUMP! 9,45 · corte seco 10,0 |

- SFX: **só marcados** (`qa/sfx_cues.json` + onomatopeia na tela); o áudio escancarado entra depois. O MP4 tem trilha muda.
- Legendas: `timestamps.json` com tempos **estimados** (sem voz); ao gravar a voz, trocar pelo ASR do master.

## Comandos (dentro desta pasta)
```
node render.mjs --stills     # stills dos beats + folhas + qa/sfx_cues.json
node render.mjs --prova      # checklist do molde nos 600 quadros → qa/prova_demo.json
node render.mjs --frames 0 599 1080 1920 out/frames_1080
node render.mjs --final      # MP4 1080 + 540 e gate ffprobe/movimento → qa/gate_ffprobe.json
```
Status: **não publicado** (aguarda OK do Lucas + Gemini).

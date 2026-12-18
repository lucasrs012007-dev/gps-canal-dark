# EP26 DEMO — "E se alguém mudasse seus móveis toda noite?" (15s, sem voz)

Demo do motor/ritmo no molde EP04/Ricks (2D contorno grosso sobre 3D claro).
**Não é o episódio completo.** Não disparar Turbo, não postar. Aguarda OK do Lucas.

Ref REA Ricks Clips (só o molde): gancho de AÇÃO 0–2s, riso cético, revelação
VISUAL antes da explicação. No completo: riso ~18s, revelação ~48s. Aqui os
três momentos estão comprimidos em 15s.

| Plano | Tempo | Beat |
|---|---|---|
| P0 | 0.0–2.0 | Gancho: sofá cruza a sala sozinho à noite; whip + punch-in no choque do Zeca (pijama) |
| P1 | 2.0–4.4 | Manhã: poltrona em cima da mesa, sofá virado pra parede, quadro de ponta-cabeça; Zeca derrama o café |
| P2 | 4.4–6.4 | 3/4: Zeca aponta olhando pra Bia; Bia olha pro Zeca e começa a rir |
| P3 | 6.4–8.4 | Riso cético: close na Bia, balão KKKK, punch-in |
| P4 | 8.4–10.2 | Noite: Zeca com o celular nas mãos (tripé vazio) |
| P5 | 10.2–12.2 | Insert celular REC → mergulho na tela → visão noturna, sofá treme e anda |
| P6 | 12.2–15.0 | Revelação: sofá sobe, alguém embaixo segurando com as duas mãos, olhos acendem, punch-in |

Legenda = **placeholder** (`timestamps.json` com `"estimado": true`). Texto real
vem do roteiro (Gemini) + Whisper da voz Nikolas, só com OK do Lucas.

## Preview / stills
```
node render.mjs --stills                                   # qa/stills/*.png + qa/folha_contato.png
node render.mjs --frames [ini fim] [W H] [destino]          # frame_%04d.jpg (padrão 0 449 540 960 out/frames)
node render.mjs --frames 0 449 540 960 out/frames --mp4     # + out/demo_ep26_540x960.mp4 (sem áudio)
```
Ao vivo no navegador: servir `fabrica_v2/` e abrir `episodios/ep26_moveis_toda_noite_demo/player.html?play`
(ou `?t=12.9` pra um instante).

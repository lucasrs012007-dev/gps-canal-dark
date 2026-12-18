# EP26 DEMO v2: "E se alguém mudasse seus móveis toda noite?" (15s, sem voz)

Demo do motor e do ritmo no molde EP04/Ricks (2D com contorno grosso sobre 3D claro).
**Não é o episódio completo.** Não disparar o Turbo e não postar: aguarda OK do Lucas.

A v2 aplica os ajustes do Gemini:

1. O sofá **já está deslizando no frame 0**. A câmera fica travada e há referências fixas na tela: anéis do tapete, rodapé, janela com cortinas, abajur com sombra de contato e poeira parada no mundo.
2. O corte pra reação acontece em **1.5s** (limite: 2.5s).
3. O riso cético é curto: **6.3–8.3 = 2.0s** (faixa pedida: 1.5–2.5s).
4. Nos 15s aparecem só **sofá + cética + pista parcial** (dedos com garras segurando o sofá por baixo). Não aparece a criatura inteira nem olhos acendendo; o código da criatura da v1 foi removido.
5. Bordas: cabeça e mãos de Zeca e Bia ficam dentro da área limpa em todos os quadros (ver `qa/prova_metricas.json`).

| Plano | Tempo (s) | Beat |
|---|---|---|
| P0 | 0.0–1.5 | Gancho: o sofá já anda no frame 0, com linhas de velocidade e rastro de poeira. Freia e dá o tranco em 1.0s (squash, baforada, tremida da câmera). |
| P1 | 1.5–3.0 | Reação (corte em 1.5s): Zeca de pijama na porta do corredor aceso, mãos pra cima, olhando pro sofá. Punch 48→42 e "!?". |
| P2 | 3.0–5.3 | Manhã com tudo fora do lugar (poltrona em cima da mesa, sofá virado, quadro de ponta-cabeça, planta deitada). Zeca vê, derrama o café e vem um crash zoom (4.12–4.42). |
| P3 | 5.3–6.6 | 3/4: Zeca explica com as palmas abertas e a Bia fica **cética** de braços cruzados (pálpebra baixa, sobrancelha arqueada, meio sorriso). Em 6.3s ela explode no riso apontando pro Zeca ("PFFF!") e ele baixa os braços. |
| P4 | 6.6–8.3 | Close do riso: "KKK" vira "KKKKKK", punch 42→38. O riso acaba no corte de 8.3s. |
| P5 | 8.3–9.9 | Noite: Zeca arma a câmera do celular (o tripé vazio na mesinha só aparece a partir daqui). |
| P6 | 9.9–11.5 | Insert do celular gravando (REC), depois mergulho na tela. |
| P7 | 11.5–15.0 | Visão noturna: o sofá treme em 12.45 e dá o tranco em 12.95. Em 13.0 entram os dedos com garras e o sofá levanta um pouco. Zoom digital 4.4x em 13.2. Em 14.25 os dedos somem pra baixo do sofá, aparece "!?" e o vídeo fecha com glitch. |

Legenda = **placeholder** (`timestamps.json` com `"estimado": true`). O texto real vem do roteiro
(Gemini) + Whisper da voz Nikolas, só com OK do Lucas.

Área limpa usada no QA (fração da tela): esquerda .06, direita .86, topo .09, base .80. Fora dela
fica a UI das plataformas: barra do topo, coluna de botões à direita e faixa da descrição.

## Preview, stills, provas e MP4 (render local = só demo; o final 1080 é no Turbo/Actions)
```
node render.mjs --stills                                   # qa/stills/*.png (14 quadros) + qa/folha_contato.png + qa/folha_safe_area.jpg
node render.mjs --prova                                    # qa/prova_metricas.json + qa/momentos/*.jpg + qa/prova_momentos.jpg + qa/gancho_movimento.png
node render.mjs --frames [ini fim] [W H] [destino]          # frame_%04d.jpg (padrão 0 449 540 960 out/frames)
node render.mjs --frames 0 449 540 960 out/frames --mp4     # + out/demo_ep26_540x960.mp4 (sem áudio) e conferência ffprobe
```
O `--prova` varre os 450 quadros e falha (exit 1) se algum ajuste reprovar: sofá parado no frame 0,
reação depois de 2.5s, riso fora de 1.5–2.5s ou criatura no quadro.

Ao vivo no navegador: dentro de `fabrica_v2/`, rode `python3 -m http.server 8000` e abra
`http://localhost:8000/episodios/ep26_moveis_toda_noite_demo/player.html?play`
(ou `?t=13.7` pra ver um instante).

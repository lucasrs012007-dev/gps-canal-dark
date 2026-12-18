# EP26 DEMO v3: "E se alguém mudasse seus móveis toda noite?" (15s, sem voz)

Demo do motor e do ritmo no molde EP04/Ricks (2D com contorno grosso sobre 3D claro).
**Não é o episódio completo.** Não disparar o Turbo e não postar: aguarda OK do Lucas. Rodada 3 de 3.

A v3 aplica P1–P5 (prova automática em `node render.mjs --prova` → `qa/prova_metricas.json` + `qa/prova_momentos.jpg`):

1. **P1 continuidade:** um único `roomGroup` com cenário, móveis e personagens. O sofá lê `sofaPose(t)`, que é função pura do tempo absoluto, e nenhum plano o reposiciona. Em todo corte o salto do sofá é ≤ o movimento normal de 1 quadro. Todas as câmeras ficam do lado +z olhando pra −z (regra dos 180°), sem espelhar a sala. A bagunça da manhã (poltrona tombada, quadro de ponta-cabeça, sofá torto onde parou) persiste até o fim.
2. **P2 peso:** o gancho usa easeOutCubic iniciado em t=−0.2s. No frame 0 a velocidade relativa é 0.69 e no frame 1 é 0.65. A velocidade só cai e o sofá para em 1.0s. Referências fixas: anéis do tapete, rodapé e sombra de contato.
3. **P3 cética:** a direção do olhar da Bia é calculada da posição do Zeca no mundo (0 erros em 90 quadros). O riso vai de 6.3 a 8.3s (2.0s), balança a 2 Hz com envelope suave na entrada e na saída e não treme seco.
4. **P4 match cut:** o fim do P6 (23:58, abajur aceso) e o início do P7 (03:00, abajur apagado, só luar) usam câmera idêntica (CAMK, Δ=0). Micro-tranco do sofá em 11.85s (−0.10 em x).
5. **P5 garras:** saem em 12.5s, tocam o sofá em 12.77s e apertam com força total em 12.97s, quando vem o tranco (+0.46 em z). A base fica sempre ≥ o tapete e a 0.03 à frente do contorno do estofado. Em 13.9s corta pro Zeca na mesma porta do P1, com olhar chocado pro sofá, e o freeze começa em 14.47s. Sem revelação da criatura.

Removido por regra: poeira (partículas) e boca falando (lip-sync).

| Plano | Tempo (s) | Beat |
|---|---|---|
| P0 | 0.0–1.5 | Gancho: o sofá já anda no frame 0 (easeOutCubic), com linhas de velocidade 2D e câmera travada. Freia com peso e assenta em 1.0s (squash, tremida da câmera). |
| P1 | 1.5–3.0 | Reação (corte em 1.5s): Zeca de pijama na porta do corredor aceso, mãos pra cima, olhando pro sofá. Punch 48→42 e "!?". |
| P2 | 3.0–5.3 | Manhã: o sofá está onde parou, torto, com a poltrona tombada e o quadro de ponta-cabeça. Zeca olha pro sofá, derrama o café e vem um crash zoom. |
| P3 | 5.3–6.6 | 3/4: Zeca explica com as palmas abertas e a Bia fica **cética** de braços cruzados (pálpebra baixa, sobrancelha arqueada, meio sorriso). Em 6.3s ela explode no riso apontando pro Zeca ("PFFF!") e ele baixa os braços. |
| P4 | 6.6–8.3 | Close do riso: "KKK" vira "KKKKKK", punch 42→38. O riso acaba no corte de 8.3s. |
| P5 | 8.3–9.9 | Noite: Zeca arma a câmera do celular (o tripé vazio na mesinha só aparece a partir daqui). |
| P6 | 9.9–11.5 | 23:58: plano aberto da sala, abajur aceso, aproximação lenta que termina em CAMK. |
| P7 | 11.5–13.9 | MATCH CUT 03:00 (mesmo eixo, só luar). Micro-tranco 11.85. Garras 12.5, contato 12.77, aperto e tranco 12.97, punch-in no mesmo eixo. |
| P8 | 13.9–15.0 | Zeca na mesma porta do P1, chocado, olhando pro sofá. Freeze em 14.47. |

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
O `--prova` varre os 450 quadros e falha (exit 1) se algum item P1–P5 reprovar.

Ao vivo no navegador: dentro de `fabrica_v2/`, rode `python3 -m http.server 8000` e abra
`http://localhost:8000/episodios/ep26_moveis_toda_noite_demo/player.html?play`
(ou `?t=13.7` pra ver um instante).

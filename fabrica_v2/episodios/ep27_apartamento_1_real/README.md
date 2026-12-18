# EP27 COMPLETO — "Apartamento 1 Real"

Episódio de **52,35 s** (3141 quadros a 60 fps, 1080x1920 + 540x960). Base: demo corrigida "Porta 03:14" (commit `987df49`), expandida.
**Relógio único = `audio/master_ep27_apartamento.wav`** (52,342 s, voz "Lax" + SFX já mixados, como veio). O MP4 leva esse master
só codificado em AAC: **nenhum efeito é mixado por cima** e a voz não foi regenerada.

Motor: o mesmo da demo (2D com contorno grosso sobre 3D claro, sala única `roomGroup`, worldState = função do tempo, regra dos 180°:
toda câmera da sala em +z olhando −z, então a porta, na parede esquerda, fica sempre à esquerda da tela). O POV do olho mágico é desenhado
em 2D (lente olho-de-peixe), é o que ele vê. A porta **nunca abre**: só treme nas batidas. Sem olhos amarelos.

## Fontes de tempo (nada digitado à mão)
| arquivo | de onde vem | o que dirige |
|---|---|---|
| `audio/audio_manifest.json` | anexo do Lucas | janelas S01–S09 (checklist por segmento) |
| `audio/asr_master.json` → `timestamps.json` | `python3 asr_master.py` (faster-whisper local, CPU, custo zero) → `python3 gera_timestamps.py` | legenda 1 palavra por vez (sem caixa), maldição, voto |
| `sfx_map.json` | `python3 detecta_sfx.py`: cada cue do manifesto **medido no master** (fluxo espectral) | punch-in, tranco, tremor da porta, flash, luz etc. no quadro do efeito |

Observação: os tempos de SFX do manifesto não batem com a fala em alguns pontos (ex.: as 3 batidas estão em 18,45/19,10/19,75 s,
durante "o relógio cravou 3 e 14", e a fala "três batidas secas" vem em 22,44 s; os pops da maldição estão em 25,9–29,9 s, antes de
"comenta, segue…"). O master manda: o visual sincroniza com o som real do master; legenda e ícones da maldição seguem a palavra falada.

## Planos (todos ≤ 3 s; corte em palavra ou efeito do master)
| seg | planos | o que acontece |
|---|---|---|
| S01 0–4,22 | A1 A2 B1 | fachada na chuva + raio (trovão) · placa "ALUGA-SE R$ 1,00" brilhando (corte no ka-ching) · sala vazia, push até a porta |
| S02 4,22–12,99 | C1 C2 C3 C4 B2 B3 | Matheus desdobra o contrato (papel) · CLÁUSULA 7 acende no "7" (dun) · "ÀS 03:14, NUNCA ABRA A PORTA" · porta + relógio brilham · ri (risada do master) |
| S03 12,99–20,26 | B3 D1 D2 E1 E2 E3 E4 | caneta, assina, "Li e aceito" no "celular" · madrugada 03:13 · batida 1 (porta treme) · relógio crava 03:14 no "3:14" · batida 3, susto, vai até a porta |
| S04 20,26–24,01 | E4 F1 F2 | contrato na mesa com a cláusula acesa ("três batidas") · ele na porta |
| S05 24,01–33,10 | F2 G1 G2 G3 H1 H2 | olho no olho mágico · "gelou" · POV: corredor VAZIO (luz falha nos pops) · **MALDIÇÃO** fixa: selo entra no "Você", ícone acende em cada palavra |
| S06 33,10–42,33 | I1 I2 J1 J2 J3 K1 | olha de novo (coração) · POV: **ele mesmo** lá fora, desesperado, batendo (porta treme em cada pancada) · fechadura trancada brilha · mão na maçaneta: não gira |
| S07 42,33–46,60 | K1 K2 L1 | BOOM: abajur morre (fica apagado) e o de dentro vira pra câmera **sorrindo** · close do sorriso no silêncio · placa na chuva |
| S08 46,60–50,67 | L1 L2 M1 M2 | "saiu caro demais": R$ 1,00 do contrato em vermelho · "ABRIA OU FUGIA?" · cartão 1 ABRIA na palavra |
| S09 50,67–52,342 | M2 | cartão 2 FUGIA · a tranca abre sozinha · **COMENTA 1 OU 2** no "Comenta" |

Brilho (halo aditivo + estrelinhas 2D, nunca na frente de rosto): placa, contrato, porta, relógio, olho mágico, fechadura.

## Comandos (dentro desta pasta)
```
python3 asr_master.py && python3 gera_timestamps.py && python3 detecta_sfx.py   # tempos (já gerados)
node render.mjs --stills       # qa/stills (1 por plano + momentos-chave) + qa/folha_contato.jpg + qa/folha_safe_area.jpg
node render.mjs --prova        # 3141 quadros → qa/prova_ep27.json (checklist global + por segmento S01–S09 + evento visual de cada SFX)
node render.mjs --frames 0 3140 1080 1920 out/frames_1080   # (pode dividir em faixas paralelas)
node render.mjs --final        # MP4 1080 + 540 com o master como veio + gate ffprobe/movimento → qa/gate_ffprobe.json
```
Status: **não publicado** (aguarda OK do Lucas).

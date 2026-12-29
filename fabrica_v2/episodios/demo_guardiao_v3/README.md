# Demo "O núcleo do guardião" v3: informativo 65N e voz da prefeita

34,68 s, 1080x1920 e 540x960, sempre 60 fps. As pastas v1 (`../demo_guardiao/`) e v2 (`../demo_guardiao_v2/`) não foram tocadas.

## Vozes (três MP3 enviados pelo Lucas, nada regenerado)

| Quem | Arquivo | Falas |
|---|---|---|
| Lucas (narrador e Zeca) | `audio/voice-lucas-v2.mp3` | tudo que já era dele, menos as falas da prefeita |
| Lucas (informativo) | `audio/voice-info-65n.mp3` | "Ele não travou por pena de mim", "Robô colaborativo... 65 newtons", "O meu núcleo só reconhece uma assinatura" |
| Fernanda (prefeita) | `audio/voice-prefeita.mp3` | "Falta o meu, o Valdir me entregou hoje, ainda tá quente" |

`tools/vozes.py` corta só em silêncio, nivela o volume, monta `audio/voz-v3.wav` e grava o `audio-manifest.json`. Tom e velocidade não mudam.

Ficaram de fora do informativo, para caber em 35 s com a maldição na faixa: "Passou disso, ele corta na hora" (a placa TRAVOU 65N mostra isso) e "a de quem montou ele" (a regra do quadro 0 já diz). O áudio inteiro continua na pasta.

## Arco

1. 0,00 s: a regra. O guardião esmaga um boneco de neve.
2. 4,30 s: o 2º punho trava a um dedo do nariz. "Ele não travou por pena de mim." Placa 0 para 1.
3. 9,20 s: informativo 65N (6,05 s). Anel sensor em perfil, golpe na almofada com vento e medo, barra de 0 a 65, placa TRAVOU 65N, macro do núcleo com a assinatura, whip.
4. 15,25 s: maldição, 14/14.
5. 19,62 s: a prefeita liga o elite. Ela mesma fala, tira o núcleo da caixa do Valdir e joga para o Zeca.
6. 27,20 s: tampa, engrenagem, marca do avô. Golpe final de 0,16 s e corte seco. Nada diz que o avô está vivo.

## O fato

65 N é o limite de força quase estática para o rosto na ISO/TS 15066, no modo de limitação de força e potência. Os 250 do pedido são outra coisa (velocidade reduzida de 250 mm/s em operação manual) e não estão na voz, por isso não aparecem na tela.

## Arquivos novos desta versão

- `informativo.js`: anel sensor, medidor de 0 a 65, placa e assinatura.
- `tools/vozes.py`: monta as três vozes e todos os tempos.

## Refazer

`bash build.sh` faz auditoria, mix, quadros, os dois MP4, folhas, ASR e gate. Só a cena: `node render.mjs --stills 0,12.7,25 540 960 /tmp/stills`.

Mudou qualquer `.js` ou o manifest, a auditoria antiga deixa de valer e o gate reprova até rodar de novo.

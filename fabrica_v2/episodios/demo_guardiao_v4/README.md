# Demo "O núcleo do guardião" v4: correções da auditoria do Gemini (nota 7,7)

38,97 s, 1080x1920 e 540x960, sempre 60 fps. As pastas v1, v2 e v3 (`../demo_guardiao*/`) não foram tocadas.

## Vozes (dois MP3 enviados pelo Lucas, nada regenerado)

| Quem | Arquivo | Falas |
|---|---|---|
| Narrador e Zeca | `audio/voice-narrador-v4.mp3` (o "voice-narrador-v3tags.mp3" enviado) | todas as falas masculinas |
| Fernanda (prefeita) | `audio/voice-prefeita.mp3` | "Falta o meu, o Valdir me entregou hoje, ainda tá quente" |

`tools/vozes.py` corta só em silêncio, nivela o volume, monta `audio/voz-v4.wav` e grava o `audio-manifest.json`. Tom e velocidade não mudam.

- Uma frase mudou de lugar: "O meu núcleo só reconhece uma assinatura" vem depois que o núcleo encaixa no elite. Na ordem do MP3, a maldição começaria tarde demais.
- Na maldição a gravação soa "compartilhe". Legenda e botão mantêm o texto fixo, "compartilha".

## O que mudou da v3 para a v4

1. **Golpe final**: smash de 0,16 s. O último quadro do arquivo é o próprio impacto, com o vento no máximo. Sem clank, sem cauda.
2. **Núcleo**: encaixe vazio no peito do elite, a prefeita joga, o núcleo entra, quatro garras fecham, a tampa solta. Existe um núcleo só, e o Zeca não segura mais nenhum.
3. **Engrenagem**: a marca do avô é uma boina com bigode, sem letra. O Z do boné e da camisa do Zeca ficou, porque é a identidade dele.
4. **Informativo**: quadro com um rosto que leva o aro de PROIBIDO, almofada na altura do peito e placa "ISO 10218 / 65N / ROSTO 0".
5. **Mini-Zeca**: sai do chão e cai no boné em parábola exata, em "pai".
6. **HUD 65**: números, barra, placas, quadro e legenda com espaço próprio, medidos quadro a quadro.
7. **Legenda**: some até 0,08 s depois do fim da palavra, dentro da zona segura.
8. **Lip-sync**: boca de quem fala segue o volume da voz; olho e sobrancelha têm trilha separada; boca fecha no silêncio.

## Arco

1. 0,00 s: a regra. O guardião esmaga um boneco de neve.
2. 4,61 s: o 2º punho trava a um dedo do nariz. Placa 0 para 1.
3. 9,95 s: informativo 65N (7,2 s).
4. 17,12 s: maldição, 14 palavras (43,9% do vídeo).
5. 21,78 s: a prefeita liga o elite, mostra o encaixe vazio e joga o núcleo. Encaixa em 29,12 s.
6. 32,68 s: tampa, engrenagem, marca do avô. Golpe final em 38,79 s e corte seco. Nada diz que o avô está vivo.

## O fato

65 N é o valor de força quase estática para a região do rosto nas tabelas de robô colaborativo (ISO/TS 15066, incorporada à ISO 10218-2 de 2025). Para contato transitório, ou seja, uma batida, o rosto não é permitido. "ROSTO 0" na placa quer dizer isso: batida no rosto, nenhuma. Fontes: <https://arxiv.org/pdf/2311.13814> e <https://www.nist.gov/node/585196>.

## Refazer

`bash build.sh` faz auditoria, mix, quadros, os dois MP4, folhas, ASR e gate. Só a cena: `node render.mjs --stills 0,12.7,25 540 960 /tmp/stills`.

Mudou qualquer `.js` ou o manifest, a auditoria antiga deixa de valer e o gate reprova até rodar de novo.

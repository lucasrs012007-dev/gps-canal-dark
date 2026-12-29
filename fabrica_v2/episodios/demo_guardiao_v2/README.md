# Demo "O núcleo do guardião" v2

29,78 s, 1080x1920 e 540x960, sempre 60 fps. Voz: `audio/voice-lucas-v2.mp3` (enviada pelo Lucas, sem regenerar; só 6 respiros editados em silêncio).
A v1 (`../demo_guardiao/`) não foi tocada. Os efeitos sonoros CC0 e os créditos continuam lá e são só lidos daqui.

## Arco

1. Quadro 0 já fala a regra: o guardião esmaga um boneco de neve (quem não montou o núcleo leva o soco). O núcleo no peito dele acende.
2. O 2º punho vem no Zeca e TRAVA a um dedo do nariz (0,25 u). Placa vira de 0 para 1.
3. Maldição do canal, 14/14, com mini-Zeca pulando e 4 botões.
4. Noite: a prefeita liga o guardião elite. O peito dele falha: "Falta o meu".
5. Caixa do Valdir, núcleo quente. A tampa cai na neve e aparece a engrenagem com a marca do avô: o mesmo Z do boné do Zeca.
6. O elite chega, arma o braço, golpe de 0,16 s e corte seco. Acaba com o punho no ar. Nada diz que o avô está vivo.

## Arquivos novos desta versão

- `boca.js`: boca = volume da voz x forma da letra, fecha no silêncio. Olho e sobrancelha vêm de outra lista e não mexem na boca.
- `vento.js`: rajada de cada soco (boné, cachecol, barra da camisa, neve, choque, riscos, suor) e o boneco de neve.
- `tools/respiros.py`: põe os respiros e gera `audio-manifest.json` com palavras, volume por quadro e todos os tempos.

## Refazer

`bash build.sh` faz auditoria, mix, quadros, os dois MP4, folhas, ASR e gate. Só a cena: `node render.mjs --stills 0,4.3,28.7 540 960 /tmp/stills`.

Mudou qualquer `.js` ou o manifest, a auditoria antiga deixa de valer e o gate reprova até rodar de novo.

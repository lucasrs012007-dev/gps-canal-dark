# EP05 - E se seu nariz crescesse 10 cm a cada mentira?

Demo visual de 12s (540x960, 30fps) para validacao de Lucas e Gemini, no
padrao visual do EP04: personagem 2D de contorno preto grosso sobre cenarios
3D claros em Three.js (quarto, estudio de debate de TV, rua comercial).

## Arquivos

- `player.html` - pagina do player (importmap para o three local em `../tools/`)
- `scene_ep05.js` - cenarios 3D, direcao de planos da demo, HUD (placar,
  legenda a 16,5% da base, card final binario)
- `characters_ep05.js` - personagem 2D em Canvas 2D (cabeca creme, expressoes,
  nariz escalavel abaixo dos olhos, suor, poses)
- `roteiro.json` - roteiro completo dos 60s em 8 atos (200 palavras, 200 ppm)
- `episodio.json` - ficha da demo e regras visuais
- `render_demo.mjs` - captura deterministica dos 360 quadros via Chromium
  headless e grava o preflight de render

## Como renderizar a demo

```bash
cd episodio
node render_demo.mjs 0 360
```

Requer `three` e `puppeteer` instalados em `../tools/` (npm install).
A demo nao tem narracao: cama sonora sintetica gerada a parte.
Narracao Orus e Turbo 1080p ficam para a etapa dos 60s, apos aprovacao visual.

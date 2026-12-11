# EP05 - E se seu nariz crescesse 10 cm a cada mentira?

Episodio completo de 60s (8 atos, 35 planos de 1,4-2,2s) no padrao visual
do EP04: personagem 2D de contorno preto grosso sobre cenarios 3D claros em
Three.js. A demo de 12s aprovada foi a base; os 60s reutilizam
quarto/debate/rua e adicionam cozinha/porta, escritorio, elevador e
sala a noite com teto furado. Personagens: Zeca, politico, vendedor, mae,
chefe, colega e transeunte, todos no mesmo estilo.

## Arquivos

- `player.html` - pagina do player (importmap para o three local em `../tools/`)
- `scene_ep05.js` - cenarios 3D (7), direcao dos 35 planos, HUD (placar
  MENTIRA HOJE, legenda a 16,5% da base, card final binario)
- `characters_ep05.js` - personagem 2D em Canvas 2D (expressoes, nariz
  escalavel com angulo/enrolado, mascara, cachecol, oculos, cabelos)
- `roteiro.json` - roteiro dos 60s em 8 atos (200 palavras, 200 ppm)
- `timestamps.json` - tempos estimados por ato/palavra (substituir pelo
  alinhamento real da narracao)
- `episodio.json` - ficha do episodio e regras visuais
- `render_60s.mjs` - captura deterministica dos 1800 quadros via Chromium
  headless (`STILLS=1` captura 1 still por segundo para inspecao)
- `render_demo.mjs` - driver historico da demo de 12s
- `produzir_audio_ep05.py` - narracao Orus (gemini-3.8-flash-tts) +
  alinhamento faster-whisper + mix -14,4 LUFS; rodar onde GEMINI_API_KEY
  existir (a chave nunca e impressa/salva). Sem voz paga/ElevenLabs.

## Como renderizar o preview 60s

```bash
cd episodio
node render_60s.mjs 0 1800
ffmpeg -framerate 30 -i ../out/frames60/frame_%04d.jpg \
  -i ../out/cama_sonora_60s.wav -c:v libx264 -pix_fmt yuv420p \
  -c:a aac -shortest ../out/preview_ep05_60s_540x960.mp4
```

Requer `three` e `puppeteer` instalados em `../tools/` (npm install).
O preview leva a cama sonora sincronizada (pops nos crescimentos, whoosh
no flashforward, estrondo da placa, ding no card) a -14,4 LUFS; a
narracao Orus entra depois pelo script acima. Nao publicar nem disparar
Turbo 1080p sem aprovacao de Lucas e Gemini.

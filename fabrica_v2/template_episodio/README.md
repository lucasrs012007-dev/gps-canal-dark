# Template de episodio — Fabrica v2 (padrao Ricks Clips 60s)

Base para episodios novos (EP05+). Nasceu da licao do EP04: o Turbo falhou
no 1o disparo por faltar `auditar_secao13.py` e suporte shard/merge no
`render.py`. Com este template, episodio novo ja nasce compativel.

## Como usar
1. Copie esta pasta para `fabrica_v2/episodios/epNN_slug/`.
2. Adicione a cena do episodio: `player.html` + JS da cena (Three.js).
3. Gere `timestamps.json` (blocos_legenda palavra a palavra, fps=30,
   total_frames=1800 p/ 60s, legenda_config.y_baseline_ratio=0.848).
4. Gere `audio/mix_final.wav` (voz Orus gratuita + cama/SFX, loudnorm ~-14 LUFS).
5. Rode a auditoria pre-Turbo: `python auditar_secao13.py`
6. Preflight + folha de contato 540x960 e aprovacao visual ANTES do Turbo.
7. Dispare o workflow Turbo (`render_zeca_3d_turbo.yml`) com
   `episodio_dir=fabrica_v2/episodios/epNN_slug` (6 shards 1080p + merge).
8. Pos-merge: `python auditar_secao13.py --mp4 out/epNN_slug_1080x1920.mp4`

## Arquivos obrigatorios (o workflow valida)
- `render.py` (este template: --mode shard/merge/preflight/preview/final)
- `auditar_secao13.py` (este template)
- `player.html`
- `timestamps.json`
- `audio/mix_final.wav`

## Padrao visual/roteiro (REA 11/12/2026)
- 60s fechados, premissa-regra simples dita E mostrada em <=3s, acao legivel.
- Personagem grande (45-70% da tela), cenario 3D claro/saturado, cortes 1,5-2,5s.
- Legenda 1-3 palavras, branca bold c/ contorno, baseline 16,5% da base.
- Narracao 2a pessoa continua (sem pausa >0,5s), virada a cada 8-12s,
  numero diegetico (placar/contagem) como prova, payoff comico concreto.
- CTA binario no fim: "Comenta 1 se ... ou 2 se ...".

## ARMADILHA: cena generica silenciosa (licao EP05, Turbo 11/12/2026)

O Turbo NAO usa o `player.html` da pasta do episodio. O `render.py` deste
template delega a captura para a engine (`fabrica_v2/engine/render.py`),
que abre o player DA ENGINE. Esse player so carrega a cena do episodio se
`episodio.json` declarar `"scene_module": "./scene_...js"` exportando
`buildScene(ctx)` (padrao EP04). Sem isso, ele renderiza a cena padrao
generica (boneco vermelho / esfera dourada) por 60s, SEM erro: shards,
merge e auditoria passam e o MP4 sai com o visual errado. Foi o que
aconteceu com o EP05: o workflow de audio copiou `render.py` deste
template para um episodio cuja cena era standalone (`scene_ep05.js` com
renderer proprio) e o Turbo renderizou a cena generica.

Regras para nao repetir:
1. Episodio no padrao engine: `episodio.json` OBRIGATORIO com
   `scene_module` + `fps` + `duracao_s` + `total_frames`, e a cena
   exportando `buildScene(ctx)`. O `render.py` do template agora falha
   alto (SystemExit) se faltar `scene_module`, em vez de renderizar
   generico.
2. Episodio com cena standalone (renderer proprio, `window.renderFrame(t)`):
   NAO copie o `render.py` do template. O episodio precisa de `render.py`
   proprio dirigindo o seu `player.html` (exemplo:
   `episodios/ep05_nariz_mentira/render.py`, modos shard/merge/preflight
   compativeis com o workflow Turbo).
3. Workflow de audio/automacao NUNCA deve copiar `render.py`/`player.html`
   do template para dentro de um episodio sem conferir o padrao da cena.
4. Antes do Turbo, capture e OLHE frames em t=1s, t=30s e t=58s na
   resolucao final: nariz/placar/cenarios/card tem que ser os do episodio.
   Auditoria verde nao prova visual certo.

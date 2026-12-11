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

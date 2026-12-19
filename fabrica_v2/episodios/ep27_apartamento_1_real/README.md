# EP27 COMPLETO — "Apartamento 1 Real" (CORREÇÃO pós-Gemini 5,8)

Episódio de **55,25 s** (3315 quadros a 60 fps, 1080x1920 + 540x960). Base: commit `de13e95` (52,35 s), corrigido.
**Relógio único = `audio/master_ep27_editado.wav`** (55,242 s), gerado por `python3 edita_master.py` a partir de
`audio/master_ep27_apartamento.wav` (o master como veio, intacto no repo). **A voz não foi regenerada**: as 116 palavras são
copiadas amostra a amostra (conferido pelo próprio script); só os efeitos foram movidos, abafados, reforçados ou ganharam silêncio.
O MP4 leva o master editado só codificado em AAC (nada mixado na hora do MP4).

Motor: o mesmo (2D com contorno grosso sobre 3D claro, sala única `roomGroup`, worldState = função do tempo, regra dos 180°: toda
câmera da sala em +z olhando −z, a porta na parede esquerda fica sempre à esquerda). O POV do olho mágico é 2D (lente olho-de-peixe).
A porta **nunca abre**: só treme. Sem olhos amarelos. Zero onomatopeia.

## O que a correção mudou
| pedido | o que foi feito | prova (`qa/prova_ep27.json` → `especificos`) |
|---|---|---|
| 1. batidas 22–24 s na porta | as 3 batidas do master (18,47/19,12/19,77) abafadas por máscara espectral (−2 → −11/−14 dBFS) e recolocadas secas em **22,04 / 22,62 / 23,12** ("Três batidas secas"); cada uma = corte + porta treme + maçaneta sacode | `batidas_22_24_na_porta` |
| 2. maldição → silêncio → BOOM → reveal | silêncio digital 33,085–34,635 (depois do "curte."), **BOOM 1** em 34,635 e só então o POV "ele mesmo lá fora"; silêncio 43,95–45,196, **BOOM 2** em 45,196 e só então ele vira sorrindo | `silencio_boom_reveal` |
| 3. SFX escancarado + risada na boca | +4 dB (acima de 150 Hz) nos efeitos em janelas sem fala; ka-ching reforçado com o pop limpo do master; trovão com grave; BOOMs reforçados; murros na porta no vão da fala. A boca da risada abre/fecha com o envelope 700–4000 Hz do som real (`audio/risada_env.json`) | `risada_na_boca` (correlação boca × som) |
| 4. chuva interna OFF | chuva (tela) só nos planos da fachada; dentro da sala não existe cama de chuva no áudio (> 5 kHz nos vãos: −67 a −240 dB) | `chuva_so_na_fachada` |
| 5. "ABRA" | legenda e contrato no singular: "NUNCA ABRA A PORTA" (a fala do master diz "abram"; só o texto foi corrigido) | `abra_singular` |
| 6. placas no topo | placa R$ 1,00, cláusula 7, preço, cartões ABRIA x FUGIA e COMENTA 1 OU 2 no terço de cima (câmera ancora a placa na altura certa; cartões menores), sem cobrir rosto, porta ou legenda | `placas_no_topo` |

Detalhe de cada edição do áudio (tempo antigo → novo): `audio/edicao_master.json`. Tempos novos: `timestamps_editado.json`
(fala) e `sfx_map_editado.json` (efeitos). Os arquivos sem `_editado` são os do master original (histórico).

## Comandos (dentro desta pasta)
```
python3 edita_master.py        # master editado + timestamps_editado.json + sfx_map_editado.json + audio/risada_env.json + audio/edicao_master.json
node render.mjs --stills       # qa/stills + qa/folha_contato.jpg + qa/folha_safe_area.jpg
node render.mjs --prova        # 3315 quadros + medição do master editado → qa/prova_ep27.json
node render.mjs --frames 0 3314 1080 1920 out/frames_1080   # (dividido em 4 faixas paralelas)
node render.mjs --final        # MP4 1080 + 540 com o master editado + gate ffprobe/movimento → qa/gate_ffprobe.json
```
Status: **não publicado** (aguarda OK do Lucas). Render final no Turbo/Actions não disparado (precisa de OK).

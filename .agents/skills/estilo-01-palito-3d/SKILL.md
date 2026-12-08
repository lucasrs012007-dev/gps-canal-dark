---
name: estilo-01-palito-3d
description: Produz videos curtos verticais (Shorts/Reels 9:16 em 1080x1920 @ 30 fps) no estilo boneco palito 2D em cenario 3D (inspirado em Ricks Clips), 100% em codigo deterministico (Three.js + Canvas 2D + Edge TTS + Playwright headless + FFmpeg). Use sempre que for criar, adaptar ou revisar um episodio ou prototipo nesse estilo, desde demos de 10s (300 quadros) ate Shorts completos de 60s (1.800 quadros).
---

# Skill: Estilo 01 - Boneco Palito 2D em Cenario 3D

> **Versao: 1.0 (base validada em demo 10s, pronta para evolucao iterativa)**

Esta skill consolida a arquitetura, o fluxo de producao, as referencias visuais reais e as licoes anti-bug validadas na construcao da v2 do prototipo `testes_threejs/demo_01_palito_3d/`. Todo episodio novo neste estilo deve partir desta ancora fixa para manter consistencia visual de nivel producao sem degradacao entre geracoes.

---

## 1. Arquivos-Ancora Obrigatorios (Ler Antes de Gerar Codigo)

Antes de desenhar qualquer cena ou escrever roteiro, consulte diretamente as fontes fixas no repositorio:

1. **Guia de estilo mestre (regras de proporcao, camera, cortes, legenda e checklist da Secao 13):**
   - `guias-estilos/01-guia-palito-3d.md`
2. **12 quadros reais de referencia visual (canal Ricks Clips, ancora anti-degradacao):**
   - Pasta: `testes_threejs/demo_01_palito_3d/refs/`
   - Quadros permanentes no Git (`.png`):
     - `ref_01_v1_medio_acao.png` (plano medio em acao, corpo inclinado, legenda limpa abaixo dos pes)
     - `ref_02_v1_plano_aberto_canyon.png` (plano aberto com profundidade atmosferica)
     - `ref_03_v1_profundidade_ponte.png` (estrutura 3D sobre cenario amplo e ceu com nuvens)
     - `ref_04_v1_chicote_velocidade.png` (transicao rapida com borrao direcional/radial)
     - `ref_05_v1_placa_personagem.png` (placa forte em destaque + personagem + profundidade de campo)
     - `ref_06_v1_close_rosto.png` (close no rosto com chapeu, sombreamento 2D sutil, inclinacao e legenda limpa)
     - `ref_07_v2_medio_externo.png` (ceu diurno natural claro, bone trucker 2 tons, atuacao inclinada, grama 3D)
     - `ref_08_v2_aberto_estrada.png` (plano aberto de estrada diurna, arvore frondosa, carro ao fundo)
     - `ref_09_v2_estrada_horizonte.png` (estrada com faixa dupla amarela, sombra longa no asfalto, horizonte suave)
     - `ref_10_v2_detalhe_placa_dof.png` (detalhe de placa esmaltada em postes metalicos + bokeh de fundo)
     - `ref_11_v2_carro_acao.png` (carro 3D esculpido com arcos de roda, janelas e impacto de acao)
     - `ref_12_v2_gestos_letreiro.png` (dois bonecos em poses assimetricas ao lado de estrutura/letreiro heroi 3D)
   - Nota de repositorio leve: `refs/.gitignore` bloqueia `*.mp4`. Nunca commite videos brutos de referencia; extraia apenas quadros `.png` via skill `watch` + `ffmpeg`.
3. **Modulos validados do motor v2 (copiar/estender em pasta isolada por episodio):**
   - `testes_threejs/demo_01_palito_3d/textures.js` (texturas PBR pintadas cor + `bumpMap`, 100% deterministicas via `mulberry32`)
   - `testes_threejs/demo_01_palito_3d/characters.js` (`StickCharacter` em `PlaneGeometry` com billboard Y, sombra real via `customDepthMaterial`, sombreamento 2D sutil e poses assimetricas)
   - `testes_threejs/demo_01_palito_3d/scene3d.js` (geometria esculpida `LatheGeometry`/`ExtrudeGeometry`/`CatmullRomCurve3`, arvores com galhos, grama 3D instanciada e iluminacao diurna)
   - `testes_threejs/demo_01_palito_3d/player.html` (engine WebGL deterministica `window.renderFrame(f)`, pos-processamento GLSL com DoF 12-tap Vogel, chicote, zoom radial, fusao 5q e overlay de legenda)
   - `testes_threejs/demo_01_palito_3d/gerar_audio.py` (Edge TTS com mapa fonetico separado da legenda, `WordBoundary`, EQ suave anti-metalico, cama musical + ambiente > -38 dB e SFX sincronizados)
   - `testes_threejs/demo_01_palito_3d/render.py` (render headless Playwright + Chromium SwiftShader com `--mode compare`, `sheet`, `draft` e `final`, mais suporte a lotes retomaveis `--resume --max-frames N --keep-frames`)
   - `testes_threejs/demo_01_palito_3d/auditar_secao13.py` (gate objetivo automatizado de audio, roteiro, legenda, planos e `ffprobe`)

---

## 2. Fluxo Obrigatorio de Producao (Shorts de 60s / 1.800 Quadros)

Siga rigorosamente esta ordem. Nunca pule para o render final 1080p antes da aprovacao visual na folha comparativa 540x960.

### Etapa 1: Fato Real Conferido
- Pesquise e valide um fato historico/cientifico/curioso real e verificavel.
- Salve no minimo 2 a 4 fontes confiaveis em `FONTE_FATO.md` e no campo `fontes_conferidas` de `roteiro.json`.
- Zero fatos inventados, datas chutadas ou exageros sem lastro.

### Etapa 2: Roteiro em 4 Atos
- Estruture o roteiro em portugues natural (pt-BR), direto ao ponto, sem introducao generica:
  1. **Ato 1 (0s a 6s, Gancho de acao estranha):** comece direto na acao concreta e incomum do personagem, seguida por uma pergunta curta de retencao ("Sabe por que?" / "Mas por que ele fez isso?").
  2. **Ato 2 (6s a 18s, Lugar, ano e contexto):** apresente cidade, ano e situacao real com placa ou marco visual no cenario 3D.
  3. **Ato 3 (18s a 40s, Escalada do problema):** mostre o conflito visual crescendo (tentativas falhas, perigo, prejuizo ou absurdo concreto) com cortes rapidos a cada 0.7s a 1.7s e reacoes expressivas dos personagens.
  4. **Ato 4 (40s a 60s, Solucao engenhosa e legado):** revele o objeto heroi 3D em detalhe e giro suave, feche com a consequencia real ou legado atual sem encerramento abrupto.
- Metas de volume:
  - Demo curta 10s (300 quadros): 25 a 30 palavras.
  - Short completo 60s (1.800 quadros): 145 a 175 palavras (media ~2.5 a 2.9 palavras/s em ritmo natural).

### Etapa 3: Audio TTS com Mapa Fonetico + Timestamps por Palavra
- Em `roteiro.json` e `gerar_audio.py`, separe sempre:
  - `texto`: grafia correta exibida nas legendas e em `timestamps.json` (ex.: `"Longview,"`, `"Tacoma,"`, `"Washington,"`).
  - `texto_tts` / lista `FRASES`: adaptacao fonetica enviada **somente** ao Edge TTS (ex.: `"Lôngviu,"`, `"Tacôma,"`, `"Uóshington,"`) mantendo exatamente o mesmo numero de tokens para mapeamento 1-para-1 com `WordBoundary`.
- Voz e processamento validados:
  - Voz base: `pt-BR-AntonioNeural` em ritmo natural (`+12%` a `+15%`, evitando `+22%` acelerado/metalico).
  - Evitar compressao `atempo` agressiva (manter `<= 1.05`).
  - Aplicar EQ suave anti-metalico via FFmpeg (`highpass=f=85`, leve corpo em `210 Hz`, atenuacao de estridencia em `3.8 kHz` e `6.2 kHz`).
  - Cama musical + ambiente continuo do quadro `0` ao ultimo quadro (piso minimo 250ms sempre acima de `-38 dB`), SFX sincronizados nos cortes/acoes, masterizacao em `RMS ~ -17 dB` e `pico <= -2.5 dB`.
- Legendas em `timestamps.json`:
  - Blocos de 1 a 3 palavras, texto normal com pontuacao (sem caixa alta), bloco 0 iniciando em `t0 = 0.0` (`f0 = 0`).

### Etapa 4: Cena 3D, Personagens 2D e Direcao de Camera
- Construa o episodio em pasta isolada sem alterar o motor validado de `demo_01_palito_3d/`.
- Regras de higiene obrigatorias em todos os arquivos:
  - Zero `Math.random()` e zero `Date.now()` (use `mulberry32(seed)` e funcoes puras do tempo `t = f / 30`).
  - Zero emojis e zero travessoes longos (`U+2014` ou `U+2013`) em codigo, textos em tela, comentarios e commits.
- Direcao de camera:
  - Alternar pelo menos 3 tipos de transicao ao longo do video: corte seco, chicote borrado (3 a 12 quadros, ideal 8q), zoom seco (6q + speedlines brancas por 15q) e fusao curta (5q).
  - No gancho e na escalada, manter mudanca visual a cada 0.7s a 1.7s; na revelacao/explicacao do objeto heroi 3D, usar giro orbital suave com DoF ativo.

### Etapa 5: Previa Rapida 540x960 Comparada Lado a Lado com `refs/`
- **Antes de renderizar qualquer MP4 1080p**, execute a captura rapida de 8 a 12 quadros-chave em `540x960`:
  ```bash
  python3 render.py --mode compare --workers 2
  ```
- Isso gera `out/folha_comparativa_refs_vs_v2.png` (pares `REF real` a esquerda vs. `Episodio novo` a direita) em cerca de 30 a 40 segundos.
- Em Shorts de 60s, selecione de 12 a 16 quadros cobrindo todos os 4 atos (gancho, detalhe heroi 3D, chicote, plano aberto, 2 bonecos, close no rosto, veiculo/prop principal e giro final).

### Etapa 6: Revisao Rigorosa de Agente Critico
- Inspecione visualmente cada quadro da folha comparativa (nunca confie apenas em logs ou exit code 0).
- Verifique contra a Secao 13 de `guias-estilos/01-guia-palito-3d.md` e contra `refs/`:
  - Iluminacao, ceu, contraste do asfalto/chao e profundidade de campo batem com `refs/`?
  - Algum boneco esta cortado nas laterais ou com a legenda encostando no queixo/pescoco?
  - Algum prop (marreta, placa, carro, arvore) cruza o rosto ou recorta um canto do quadro?
  - As poses sao assimetricas, expressivas e com sombra real no chao 3D?
- Corrija, re-renderize `--mode compare` e valide novamente ate zerar defeitos visuais.

### Etapa 7: Render Final 1080x1920 em Lotes Retomaveis
- Renderize em lotes seguros para evitar timeout no SwiftShader headless (CPU):
  ```bash
  # Lote inicial (ex.: 60 quadros por vez em 2 vCPUs; 150-300 por lote em runner maior)
  python3 render.py --mode final --workers 2 --max-frames 60 --keep-frames

  # Lotes seguintes retomando de onde parou (repetir ate completar 100% dos quadros)
  python3 render.py --mode final --workers 2 --resume --max-frames 60 --keep-frames
  ```
- No ultimo lote completo, `render.py` monta automaticamente `folha_contato_2fps_1080.png`, `folha_contato_cortes_1080.png` e o MP4 final (`libx264`, `yuv420p`, `30 fps`, `aac 192k 48 kHz`, `-movflags +faststart`).
- Para episodios completos de 60s (1.800 quadros), execute preferencialmente em GitHub Actions (`ubuntu-latest` com mais vCPUs) ou em lotes retomaveis com checkpoint dos frames em disco, salvando a folha de contato completa antes do upload final.
- Rode a auditoria automatizada e confira `ALL PASS`:
  ```bash
  python3 auditar_secao13.py
  ```
- Inspecione `folha_contato_2fps_1080.png` e `folha_contato_cortes_1080.png` visualmente antes de declarar pronto.

---

## 3. Licoes Aprendidas e Regras Anti-Bug da v2 (Inviolaveis)

1. **Zero primitivas cruas para heroi 3D, veiculos ou animais:**
   - Proibido montar animal colando esferas lisas ou carro juntando 2 caixas.
   - Use `LatheGeometry` (corpos organicos), `ExtrudeGeometry` com `bevelEnabled: true` (carros com arcos de roda cavados e teto bicolor), malhas tubulares de raio variavel ao longo de `CatmullRomCurve3` (caudas, cabos, galhos) e `CanvasTexture` pintada + `bumpMap` em toda superficie principal.
2. **Placa com face unica (nunca duplicar placa atras):**
   - Nunca coloque uma segunda caixa `plaqueBack` em `z = -0.26` atras da placa frontal (`z = +0.26`): em giros obliquos da camera as duas placas aparecem simultaneamente duplicando o texto.
   - Use sempre **uma unica chapa** com array de 6 materiais (`[metal, metal, metal, metal, faceEsmaltada, versoMetalico]`).
3. **Ceu diurno natural (sem azul neon estourado) e asfalto legivel:**
   - Calibre o `SkyDome` em horizonte luminoso suave (`#e2ebf3 -> #b5d2ec`) subindo para azul diurno natural (`#447bbd`) com nuvens cumulus em 3 camadas (base fria, meio neutro, topo marfim).
   - Mantenha asfalto em cinza medio diurno (`#686e78`, nunca preto `#1a1d22`), grama ensolarada (`#75a337` + tufos 3D instanciados) e vinheta leve (`<= 0.08`).
4. **Poses assimetricas com `bodyLean` e acabamento 2D integrado:**
   - Todo boneco deve ter sombreamento 2D sutil dentro do contorno escuro (`#141317`), joelhos curvados com transferencia de peso e bracos assimetricos (ex.: uma mao na cintura ou no queixo enquanto a outra gesticula ou projeta uma ferramenta para fora, longe do rosto).
   - Evite bracos espelhados ou bonecos verticais rigidos.
5. **Legenda limpa abaixo dos pes no gancho e em planos medios:**
   - Enquadre a camera (`look.y` mais baixo) para que o personagem ocupe a faixa vertical de `30% a 68%`, deixando a legenda fixa (`71.6%` a `72.2%`) limpa sobre a calcada ou asfalto abaixo dos pes (e sobre o casaco abaixo do queixo em closes extremos).
6. **Coreografia de veiculos e props por plano:**
   - Defina explicitamente o intervalo de posicao de carros e props moveis por plano (nunca modulo `%` cego ao longo do tempo), impedindo que uma quina de teto ou para-choque invada a borda durante giros de encerramento (`t=9.5s`).
7. **Trava anti-degradacao (ancora visual fixa):**
   - Sempre compare a previa `540x960` de cada novo episodio diretamente contra os 12 quadros reais de `testes_threejs/demo_01_palito_3d/refs/` e `guias-estilos/01-guia-palito-3d.md`.
   - **Nunca** use apenas o ultimo video gerado por IA como referencia unica do proximo episodio; isso acumula deriva de cor, contraste e proporcao a cada geracao.

---

## 4. Checklist de Saida Antes do Commit

- [ ] `auditar_secao13.py` retornou `ALL PASS`.
- [ ] Varredura de higiene retornou 0 erros (zero emojis, zero travessoes longos, zero `Math.random()`, zero `Date.now()`).
- [ ] `folha_comparativa_refs_vs_v2.png` e folhas finais 1080p conferidas visualmente.
- [ ] Nenhum `.mp4` bruto de referencia rastreado pelo Git (`refs/.gitignore` ativo).
- [ ] `ffprobe` confirmou `1080x1920`, `30/1 fps`, duracao exata e faixa de audio AAC 48 kHz sincronizada.

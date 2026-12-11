# GUIA RICKS CLIPS - EP 04 (EFEITO ESPINHO / THREE.JS 2D-EM-3D)

Guia operacional consolidado para o episodio `ep04_efeito_espinho` (demo de validacao de `12 s` em `540x960` antes da producao completa de `60 s` em `1080x1920` via Turbo).

Este guia combina a engenharia de retencao do Lote 01/Lote 02 (`refs/GUIA.md`) com as travas esteticas exatas do estilo 99% Ricks Clips em Three.js (`refs/quadros/demo_01_palito_3d/` e `refs/videos/ref_ricks_spike.mp4`), mantendo historia, roteiro pt-BR, placas brasileiras e direcao 100% originais.

---

## 1. Travas Visuais Obrigatorias (Inviolaveis)

### 1.1 Personagem 2D em Cena 3D (`PlaneGeometry` + Canvas 2D por quadro)
- **Tecnica:** cada personagem e um plano 3D (`THREE.PlaneGeometry`) com textura `THREE.CanvasTexture` redesenhada a cada quadro (`t = f / 30`), com `alphaTest: 0.45`, `side: THREE.DoubleSide`, `emissiveMap` alto (`0.90..0.94`) para manter a cabeca sempre clara e legivel, e `customDepthMaterial` (`THREE.MeshDepthMaterial` com `RGBADepthPacking` + `alphaTest`) para projetar **sombra real no chao 3D** somada a sombra de contato suave sob os pes.
- **Cabeca e contorno:** bola levemente oval em **creme claro `#F4EFE6`** (com crescente de sombreamento 2D sutil frio na borda inferior/lateral) e **contorno preto grosso `#060501` de `4..6 px` na tela final `540x960`** (proporcional ~`2,8%..3,4%` da largura da cabeca no canvas 2D).
- **Expressoes vivas:** troca de expressao a cada frase ou micro-batida (`0,4..1,4 s`), piscada deterministica (`4..5` quadros) e **gota de suor azul-claro `#8BD8FF`** (com contorno preto e brilho branco) deslizando na testa nos momentos de tensao.
- **Membros e easing suave:** bracos e pernas em palito preto grosso com `lineCap: 'round'` e curvas quadraticas suaves, inclinacao de tronco (`bodyLean`), transferencia de peso e curvas de easing cubico/senoidal (`easeOutCubic`, `smoothstep`, respiracao continua). Proibido movimento duro ou linear.

### 1.2 Escala Obrigatoria na Tela (Fim do Boneco Minusculo)
- **Planos medios:** personagem inteiro ocupando **`45%` a `60%`** da altura util da tela (`H`), pes acima da faixa da legenda (`<= 64%`) ou claramente ancorados no chao 3D sem sumir no quadro.
- **Closes internos / rosto:** busto + cabeca ocupando **`55%` a `70%`** da altura da tela (`H`), com cabeca grande e expressiva legivel mesmo em miniatura de celular.
- **Planos aereos / abertos:** servem exclusivamente como plano de estabelecimento (`1,5..2,0 s`) mostrando trafego 3D em velocidade antes do corte imediato para o personagem grande.

### 1.3 Cenario 3D Diurno Bem Iluminado (Zero Parede Escura Chapada)
- **Ceu e iluminacao:** ceu azul claro diurno (`#4B89D6` topo -> `#89C0F0` meio -> `#CFE6FA` horizonte) com nuvens brancas suaves, luz solar direcional forte (`DirectionalLight` quente com `PCFShadowMap`), `HemisphereLight` ceu/calcada e `RoomEnvironment` PMREM. Zero cenario escuro ou parede de tijolo chapada ocupando o quadro.
- **Arquitetura urbana colorida:** predios 3D estilizados com molduras brancas, janelas de vidro escuro reflexivo, telhados e fachadas variadas em **verde-turquesa (`#1D9B74`)**, **terracota (`#C95A3E`)**, **creme ensolarado (`#E8DEC9`)** e **arranha-ceus claros (`#C9D6E6` / `#DCE5F0`)** ao fundo com leve neblina atmosferica diurna.
- **Rua e sinalizacao brasileira:** asfalto cinza medio ensolarado (`#6E737B`) com textura granulada procedural + `bumpMap`, **faixa de pedestre branca**, faixas tracejadas, meio-fio e calcada clara (`#DED8CD`), **placas octogonais vermelhas `PARE`** empilhadas com borda branca e cones laranja com faixa refletiva.
- **Carros 3D estilizados:** geometria esculpida em `ExtrudeGeometry` com `bevelEnabled: true` e arcos de roda cavados (nunca 2 caixas coladas), pinturas vibrantes (vermelho-vinho `#A61E34`, turquesa `#189E8E`, amarelo taxi `#F2C929`, azul cobalto `#2B64B0`, verde `#268250`), para-brisa reflexivo, farois, lanternas LED e rodas com calotas.
- **Interior de carro detalhado (Hero Set):** painel curvo em carvao escuro, **painel digital iluminado** (velocimetro + mapa), **volante 3D** com aro texturizado, 3 raios metalicos e **espinho de aco conico brilhante** em `LatheGeometry` com brilho especular na ponta apontado direto para o peito do motorista, coluna A, forro de teto creme (`#C8B9A6`), porta com apoio de braco e **janela lateral + para-brisa com cidade ensolarada passando em movimento**.

### 1.4 Direcao de Camera (Shot Director)
- **Cadencia:** cortes a cada **`1,5 s` a `2,5 s`** (alvo `1,8..2,2 s` na demo de `12 s`).
- **Regra anti-repeticao:** nunca repetir o mesmo plano ou angulo duas vezes seguidas (alternar aereo inclinado -> close interno lado direito -> aberto colorido da avenida -> plano medio na calcada -> close interno angulo invertido -> punch-in dinamico com colisao ao fundo).
- **Frame 0 poster:** o quadro `0` abre instantaneamente na avenida ensolarada com carros em acao e sem fade-in preto.

### 1.5 Voz e Legenda
- **Voz obrigatoria:** 100% gratuita **`gemini-3.8-flash-tts`** com speaker **`Orus`** (via `fabrica_v2/motor_audio_rea.py`, estilo `ref01`, `-14,2..-14,7 LUFS`, `LRA <= 3,2 LU`, dual-mono, room tone continuo + cama discreta + SFX de transito/batida/cinto). **ZERO ElevenLabs.**
- **Legenda:** branca (`#FFFFFF`) bold (`Poppins ExtraBold`), contorno preto grosso (`#060501`) + sombra suave, `1` a `3` palavras por bloco, caixa normal pt-BR (zero ALL CAPS), centralizada e travada no terco inferior (`71,6%`, zona segura `66%..78%`).

---

## 2. Decupagem Shot Director da Demo de Validacao (12 s / 360 quadros @ 30 fps)

| Plano | Tempo (s) | Quadros | Tipo / Angulo / Lente | Acao e Escala do Personagem | Movimento Selado | Fala Sincronizada |
|---|---|---|---|---|---|---|
| **1A** | `0,00..1,80` | `0..53` | Aereo inclinado 3/4 da avenida (`fov 46`) | Carros 3D (vermelho e turquesa) cortando rapido em faixas paralelas com sombras nitidas; predios claros ao fundo. Frame 0 poster. | Tracking suave acompanhando os carros (ease-out) | *"E se todo volante de carro..."* |
| **1B** | `1,80..4,00` | `54..119` | Close interno do carro, lado passageiro (`fov 38`) | Motorista (busto/cabeca **`60%`** de H) com cabeca `#F4EFE6`, olhos arregalados, boca tremula, **suor azul-claro**, maos no volante 3D; **espinho de aco** com brilho estelar apontado pro peito; cidade ensolarada correndo pela janela. | Corte seco + leve push-in dramatico (`0.18 m`) no espinho + tremor leve de asfalto | *"...tivesse um espinho de aco apontado pro seu peito? Os acidentes iam despencar."* |
| **2A** | `4,00..5,80` | `120..173` | Plano aberto elevado da cidade colorida (`fov 48`) | Avenida ensolarada com predios verde-turquesa, terracota e arranha-ceus claros; faixa de pedestre e caos de carros freando e quase batendo. | Corte seco + crane-down suave em direcao ao cruzamento | *"Imagina a cidade com os piores motoristas do Brasil."* |
| **2B** | `5,80..8,00` | `174..239` | Plano medio claro na calcada (`fov 40`) | **Chefe de transito** (`52%` de H) com colete amarelo-limao refletivo, quepe e sombra real na calcada, ao lado de **3 placas `PARE`** empilhadas e cones; expressao muda de tenso para desesperado enquanto **dois carros batem atras** com fumaca e detritos. | Corte seco + camera firme (micro-assentamento `6 q` ease-out) destacando atuacao do personagem | *"O chefe de transito ja tinha tentado de tudo."* |
| **3A** | `8,00..10,10` | `240..302` | Close interno angulo invertido (`fov 37`) | Motorista de bone azul e camisa vermelha (`62%` de H) com **sorriso convencido** puxando o cinto diagonal no peito (`click!`) e acelerando; fachada terracota e ceu azul correndo pela janela. | Corte seco (angulo espelhado vs 1B) + micro-reacao na travada do cinto | *"Obrigou todo mundo a usar cinto..."* |
| **3B** | `10,10..12,00` | `303..359` | Close dinamico em aceleracao + fundo ativo (`fov 35`) | Motorista gargalhando convencido pisando fundo enquanto, pela janela traseira/lateral e na rua ensolarada atras, **outro carro bate feio** com nuvem de fumaca e pecas voando. | Punch-in suave com leve inclinacao de aceleracao + shake breve na batida do fundo | *"...e as batidas continuaram iguais."* |

---

## 3. Notas de Diferenciacao (Modo REA)
- Inspirado apenas na gramatica visual (2D-em-3D claro, proporcao grande do boneco, cortes curtos, legenda limpa) e retencao do Lote 02 (abertura imediata sem fade-in, 1..3 palavras limpas no terco inferior).
- Adaptacao 100% brasileira e original: placas `PARE`, arquitetura colorida de avenida urbana, personagens 2D proprios desenhados em Canvas 2D deterministico (`characters_ep04.js`), roteiro pt-BR e voz `Orus` (`gemini-3.8-flash-tts`).

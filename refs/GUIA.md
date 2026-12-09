# GUIA MESTRE DE PRODUCAO 2D-EM-3D E BIBLIOTECA REA

Fonte unica de verdade para roteirizacao, modelagem, direcao de camera, iluminacao, audio, legenda, loop invisivel, revisao critica e engenharia reversa (REA) de episodios verticais 9:16 no estilo boneco palito 2D em cenario 3D (Three.js + Canvas 2D + Playwright headless + FFmpeg).

Este guia consolida integralmente o guia original (`guias-estilos/01-guia-palito-3d.md`, incluindo todas as 13 secoes e a Secao 13 numerada), as evolucoes validadas em producao nos episodios Three.js (`testes_threejs/demo_01_palito_3d/`, `piloto_zeca_3d/`, `ep01_zeca_3d_moeda/`, `mundo_zeca_ep01_predio/`, `mundo_zeca_ep02_ima/`), a identidade canonica do protagonista **Zeca** (`fabrica_v2/REGRAS_EPISODIO.md`), o padrao oficial de audio **Nikolas fluido sem corte seco**, a **zona morta de legenda 66%..78%**, o **loop invisivel** e o protocolo permanente **MODO REA - ENGENHARIA REVERSA DE REFERENCIAS**.

Os numeros base vieram da leitura quadro a quadro, a 30 quadros por segundo, dos primeiros 10 a 15 segundos de dois Shorts do canal Ricks Clips (um numa sala do trono, um num parque de montanha-russa) e dos 12 quadros reais resgatados em `refs/quadros/demo_01_palito_3d/`. O que se clona e a estrutura tecnica. A historia, os personagens, os gags e o mundo 3D sao 100% originais.

---

## 1. O estilo em cinco linhas

1. Personagens desenhados em 2D, chapados, com cabeca de bola branca enorme e contorno preto grosso.
2. Cenario em 3D de verdade, com textura pintada, luz, sombra e profundidade.
3. Camera de cinema: plano medio, detalhe com fundo desfocado, plano aberto, close, e a camera quase nunca troca de plano do mesmo jeito duas vezes seguidas.
4. Legenda pequena e grossa, branca com contorno preto, de uma a tres palavras por vez, sempre no mesmo lugar (`71,6%` da altura, zona morta `66%..78%`).
5. Narracao rapida e envolvente, que comeca direto por uma acao estranha ou absurda no segundo `0.0` ("Ele fez tal coisa" ou "E se...") e so depois explica ou escala o caos.

---

## 2. Tecnica e stack

- **Engine 3D:** Three.js em uma pagina HTML (`player.html`) com canvas WebGL de `1080 x 1920` (previa rapida em `540 x 960`) e canvas 2D de overlay (`#overlay`) para efeitos 2D, speedlines e legenda.
- **Personagens 2D em 3D:** cada personagem e um plano (`PlaneGeometry`) com textura de canvas 2D (`StickCharacter`). O desenho do boneco e refeito no canvas a cada quadro (olhos, sobrancelhas, boca, bracos, pernas, inclinacao de tronco `bodyLean`), e o plano gira no eixo vertical (`faceCamera(camera)`) para ficar sempre de frente para a camera.
- **Corte por alfa e sombra real:** o plano do personagem usa corte por alfa (`alphaTest`) para o contorno ficar limpo, e projeta sombra real no cenario 3D com um material de profundidade (`customDepthMaterial`) que usa a mesma textura, somado a uma sombra de contato suave sob os pes.
- **Regra 3D vs 2D para objetos:** objetos que a historia precisa mostrar de perto ou em giro sao **3D reais** (ex.: cabeca de dragao, vagao, ponte, moeda "1 REAL", frigideira de ferro fundido, carro, talheres, oculos escuros). O que o boneco segura diretamente na mao em acao rapida e **2D**, desenhado junto com ele no canvas (ex.: carteira, marreta, colher de pau, xicara).
- **Ancoras de efeitos 2D em espaco 3D:** qualquer efeito 2D acoplado ao personagem (ex.: arcos magneticos, faiscas, linhas de energia) deve resolver sua posicao via `mesh.localToWorld(...)` apos `faceCamera(camera)` (ancoras explicitas como `zeca_left_hand`, `zeca_right_hand`, `zeca_point_hand`), nunca por offsets fixos em Y que acabam alinhando com o rosto ou os olhos do boneco.
- **Pos-processamento em shader GLSL:** passe unico sobre `WebGLRenderTarget` com `DepthTexture` executando desfoque por profundidade (DoF 12-tap Vogel), borrao direcional de chicote (`uBlurDir`, `uBlurAmt`), borrao radial de zoom (`uRadialBlur`), fusao curta entre planos (`tPrev`, `uDissolve`), tone mapping (`ACESFilmicToneMapping`, exposicao ~`1.05`) e vinheta sutil (`<= 0.08` em cenas diurnas).
- **Determinismo absoluto:** o estado de cada quadro e funcao pura do tempo (`t = f / 30`). E **proibido** usar `Math.random()` sem semente (use PRNG deterministico `mulberry32(seed)`) ou `Date.now()`. Assim o video sai identico em toda execucao e qualquer quadro pode ser pedido isoladamente (`window.renderFrame(f)`).
- **Render deterministico:** captura quadro a quadro via Playwright headless + Chromium SwiftShader (`render.py`), suportando modos `--mode compare` (previa lado a lado `540x960`), `sheet`, `draft` e `final` (`1080x1920`, `30 fps`, `libx264`, `yuv420p`, `aac 192k 48 kHz`, `-movflags +faststart`), com lotes retomaveis (`--resume --max-frames N --keep-frames`).

---

## 3. Personagens

### 3.1 Proporcoes medidas num boneco de corpo inteiro

| Parte | Medida |
|---|---|
| Cabeca | 27% da altura do boneco. Bola levemente mais larga que alta |
| Tronco | 32% da altura. Forma de pilula ou ovo, cerca de 75% a 85% da largura da cabeca |
| Pernas | 40% da altura. Duas linhas pretas finas e retas (ou joelhos levemente curvados com transferencia de peso), com pe oval pequeno ou tenis |
| Contorno | Preto quase puro (`#060501` ou `#141317`), com 2,2% a 2,5% da largura da cabeca |
| Olhos | Dois ovais pretos, cada um com 6% a 10% da largura da cabeca, afastados 27% da largura da cabeca |

### 3.2 Acabamento, rosto e atuacao

- **Cabeca:** branca (`#fcf9f5`), sem pescoco, encaixada por cima do tronco. Em cena interna leva um sombreado muito leve de um lado. Em cena externa e branca chapada com sombreamento 2D bem sutil dentro do contorno escuro para integrar sem perder luminosidade.
- **Rosto:** so o necessario. Sobrancelhas em traco curto, olhos, boca. Estados expressivos: olho de ponto, olho de anel com pupila (susto / `bug_eyes`), olho fechado em arco (riso), palpebra reta (tedio, raiva, `smug`), boca em linha, boca aberta oval, `jaw_drop`, sorriso com dentes, `dizzy`, `panic`, `focus`, `amazed`. Gota de suor azul na testa quando algo da errado.
- **Bracos:** fio preto curvo, da grossura do contorno, com mao em bola preta. Um dedo aponta quando precisa.
- **Poses assimetricas obrigatorias:** usar inclinacao de tronco (`bodyLean`), joelhos curvados com transferencia de peso e bracos assimetricos (ex.: uma mao na cintura ou no queixo enquanto a outra gesticula ou projeta uma ferramenta para fora, sempre longe do rosto). Evitar bracos espelhados ou bonecos verticais rigidos.
- **Roupa e acessorios:** e o que diferencia um personagem do outro. Cores chapadas com contorno preto e dois ou tres detalhes (faixa, botao, gola, bolso, cordoes). Chapeu, bone ou cabelo por cima da cabeca, tambem com contorno preto.
- **Atuacao:** o boneco troca de pose ou de expressao a cada `0,3` a `0,6` segundo. Pisca de forma deterministica em `4` a `5` quadros. A cabeca balanca de leve ao falar ou reagir.
- **Tamanho na tela:**
  - Plano medio: cabeca ocupa cerca de `32%` da largura do quadro.
  - Close no rosto: cabeca ocupa `61%` a `64%` da largura do quadro (deixando respiro de ~`30%` de ceu/fundo acima do cabelo/chapeu, nunca colado na borda superior).
  - Plano aberto com varios bonecos: cerca de `16%` da largura cada.

### 3.3 Identidade oficial do protagonista (Zeca) e elenco fixo

- **Zeca (protagonista oficial do canal):** moletom vermelho `#E8322A` com capuz escuro `#B01E19`, bolso canguru, dois cordoes brancos `#F5F2EA` com balanco, cabelo castanho espetado de 7 pontas `#3A2416` e tenis brancos com faixa vermelha `#E8322A`.
- **Elenco recorrente do Mundo do Zeca:** Dona Marta (vizinha da sacada, `3o ANDAR / APTO 301`), Seu Antonio (porteiro impassivel tomando cafe na `PORTARIA / SEU ANTONIO`) e Turista (mirante no topo do predio). Novos personagens secundarios seguem exatamente as mesmas proporcoes da tabela 3.1 com silhuetas e cores distintas.

---

## 4. Cenarios

- **Profundidade em 3 camadas:** 3D completo com chao, fundo e objetos distribuidos em perto (calcada, banco, arbusto, parapeito), meio (avenida, fachada, veiculo, personagem, objeto heroi) e longe (predios, colinas, horizonte, ceu com nuvens) para garantir paralaxe real em qualquer movimento de camera.
- **Texturas PBR pintadas:** toda superficie grande precisa de textura pintada (`CanvasTexture` de cor + `bumpMap` deterministicos): pedra/calcario com manchas e rejunte, tijolo, madeira com veio, asfalto granulado, tecido com padrao. Nada de cor lisa chapada em parede, rua ou fachada.
- **Zero primitivas cruas para heroi 3D, veiculos ou animais:** e proibido montar animal colando esferas lisas ou carro juntando 2 caixas. Use `LatheGeometry` (corpos organicos, frigideiras, cabos), `ExtrudeGeometry` com `bevelEnabled: true` (carros com arcos de roda cavados, teto bicolor, vidros, para-choques e farois), malhas tubulares de raio variavel ao longo de `CatmullRomCurve3` (caudas, cabos, galhos) e grama 3D instanciada (`InstancedMesh`).
- **Um objeto heroi por cena:** mais detalhado que o resto, que e o assunto da historia e aparece em plano de detalhe com DoF e/ou giro orbital suave.
- **Placa com face unica:** nunca duplique uma segunda placa atras (`plaqueBack`) para evitar texto fantasma em giros obliquos. Use sempre uma unica chapa com array de 6 materiais (`[metal, metal, metal, metal, faceEsmaltada, versoMetalico]`). Posicione postes sempre atras da tabua para nunca cortar letras.
- **Zero tubos, cones ou caixas solidas translucidas:** nunca envolva moedas, imas ou objetos voadores em cilindros ou cones translucidos de efeito. Prefira arcos/linhas 2D limpas no overlay ou particulas sutis e achatadas (ex.: fumaca de pneu com `opacity: 0.30`, `depthWrite: false`, nunca esferas opacas low-poly).
- **Ao ar livre:** ceu azul diurno natural em degrade com nuvens brancas/cumulus de contorno nitido, grama saturada ensolarada, neblina leve no horizonte.
- **Interno:** paredes com padrao, tapete, cortina, pontos de luz quente (fogo, vela, luminaria).
- **Ancoragem 2D-no-3D:** o personagem pisa de verdade no chao do cenario e projeta sombra nele (`customDepthMaterial` + sombra de contato). E isso que cola o 2D no 3D.

---

## 5. Camera

Lente em torno de `40` a `45` graus de campo vertical (`fov`, ate `50-54` em planos abertos de fachada/acao ampla) no plano medio, e `28` a `36` graus no detalhe e no close.

### 5.1 Planos lidos quadro a quadro nos primeiros 10 segundos de referencia

| Quadros | Duracao | Plano | Camera |
|---|---|---|---|
| 0 a 21 | 0,73 s | Medio: boneco a esquerda, objeto a direita | Parada. Nos 3 ultimos quadros, dispara para a frente |
| 24 a 59 | 1,2 s | Detalhe do objeto, fundo muito desfocado | Chega em 6 quadros e segue empurrando devagar |
| 60 a 71 | 0,4 s | Chicote | Sobe girando 12 quadros, tudo borrado |
| 72 a 91 | 0,67 s | Aberto: quem esta ouvindo | Parada |
| 92 a 141 | 1,67 s | Medio de novo (corte seco) | Parada. O boneco atua: pisca, arregala o olho, fala |
| 142 a 157 | 0,5 s | Close no rosto | Zoom seco em 6 quadros, com riscos brancos de velocidade por 15 quadros |
| 158 a 167 | 0,33 s | Chicote lateral | 10 quadros borrados |
| 168 a 189 | 0,73 s | Medio do segundo personagem | Parada |
| 190 a 222 | 1,1 s | Aberto | Recua em 14 quadros e para |
| 223 a 227 | 0,17 s | Fusao de 5 quadros | Entra no plano de explicacao |
| 228 a 400 | 5,7 s | Giro lento em volta do objeto heroi | Um movimento so, enquanto a narracao explica |

### 5.2 Regras obrigatorias de direcao de camera

1. **Cadencia no gancho:** algo muda na imagem a cada `0,7` a `1,7` segundo no gancho. Depois do gancho, cabe um movimento longo de `5` a `6` segundos (ou giro orbital no objeto heroi) para explicar.
2. **Quatro tipos de transicao alternados:** corte seco, chicote borrado (`3` a `12` quadros de borrao, ideal `8` quadros com borrao ativo desde o primeiro quadro), zoom seco (`6` quadros + riscos brancos radiais de velocidade por `15` quadros) e fusao curta (`5` quadros). Exige-se alternar pelo menos 3 tipos (meta 4 tipos em episodios completos).
3. **Plano parado e parado de verdade:** no plano estatico a camera nao balanca sem motivo; quem se mexe e atua e o boneco.
4. **Entrada de plano com freio:** a camera chega rapido e desacelera suavemente em `5` a `6` quadros (ease-out).
5. **Variante de abertura continua:** em outro padrao de referencia, o comeco e um plano continuo: acao no medio (`0,87 s`), recuo de `20` quadros ate o plano aberto, espera, fusao de `5` quadros, sobrevoo de `1,4 s` que pousa no boneco, espera, e avanco de `19` quadros ate o close.
6. **Desfoque de profundidade (DoF):** forte no plano de detalhe do objeto heroi, leve no plano medio, nenhum no plano aberto.
7. **Variedade real de planos e composicao limpa:** nunca enfileirar 2 ou 3 closes no mesmo enquadramento; nunca deixar poste, objeto ou prop cruzar a frente do rosto de um personagem ou cortar letras de placas nas bordas; definir a trajetoria de carros e props moveis explicitamente por plano (nunca modulo `%` cego no tempo) para nenhuma quina invadir o quadro no fechamento.
8. **Frame 0 e o poster:** o quadro `0` ja abre na acao composta com placa, personagem e elemento de gancho 100% visiveis dentro das margens seguras.

---

## 6. Luz

- **Setup basico:** uma luz principal direcional (`DirectionalLight`) que projeta sombra real (`PCFShadowMap`), combinada com `HemisphereLight` (ceu e chao, ~`0.78`) e ambiente indireto (`RoomEnvironment` via `PMREMGenerator`, `environmentIntensity ~ 0.48`) para nunca gerar preto fechado.
- **Ao ar livre (diurno natural, sem azul neon):** sol alto angulado (ex.: `(14, 15, 11)`), sombra curta e macia, `SkyDome` em horizonte luminoso suave (`#e2ebf3 -> #b5d2ec`) subindo para azul diurno natural (`#447bbd`), nuvens cumulus em 3 camadas (base fria, meio neutro, topo marfim), asfalto em cinza medio diurno (`#686e78`, nunca preto `#1a1d22`), grama ensolarada (`#75a337` + tufos 3D) e vinheta leve (`<= 0.08`).
- **Interno:** luz quente vinda de baixo e do lado (fogo, vela, luminaria), ambiente frio arroxeado e vinheta mais marcada nas bordas.
- **Luminosidade constante do boneco:** o personagem quase nao escurece com a luz do cenario; a cabeca continua branca e legivel em qualquer cena. Use o material do plano com emissao alta e pouca resposta a luz ambiente.
- **Calibracao de metais e gravacoes 3D:** evitar `metalness` extremo (ex.: `0.88`) que escurece talheres em cinza chumbo ou estoura o centro de moedas sob sol direto. Para aco inox legivel use `color: 0xffffff`, `emissive: 0x6f8198`, `metalness: 0.50`; para moedas gravadas (`"1 REAL"`), use `metalness: 0.24` e `roughness: 0.50` com orientacao vertical legivel.

---

## 7. Cores medidas

| Onde | Cor |
|---|---|
| Ceu, topo (referencia vibrante) | `#144bb4` a `#2661b9` |
| Ceu, meio (referencia vibrante) | `#2f7cd7` a `#3f91dd` |
| Ceu diurno natural calibrado (v2) | Horizonte `#e2ebf3` -> `#b5d2ec` -> topo `#447bbd` |
| Asfalto diurno calibrado (v2) | `#686e78` (nunca preto `#1a1d22`) |
| Grama (referencia / diurno v2) | `#53a567` / `#75a337` |
| Morro ao fundo | `#61ab85` |
| Madeira clara | `#d6c8ab` |
| Cabeca | `#fcf9f5` |
| Contorno | `#060501` (ou `#141317` em traco suave v2) |
| Bone vermelho | `#d8364b` |
| Macacao azul | `#628dc0` |
| Vermelho do trono | `#b44245` |
| Tapete azul-marinho | `#1c2544` |
| Pedra da parede | `#aa8a88` |
| Bronze cinza | `#747482` |
| Manto escuro | `#2e214a` |
| Zeca: moletom / capuz / cordoes / cabelo | `#E8322A` / `#B01E19` / `#F5F2EA` / `#3A2416` |

**Regra de paleta:** uma cor quente forte e uma cor fria forte por cena, e o branco da cabeca (`#fcf9f5`) como o ponto mais claro do quadro.

---

## 8. Legenda e zona morta obrigatoria (66%..78%)

- **Tipografia:** fonte sem serifa, redonda e grossa (peso `700` a `800`). `Poppins Bold` ou `Poppins ExtraBold` (carregada localmente em `vendor/Poppins-Bold.ttf` e `vendor/Poppins-ExtraBold.ttf` com `document.fonts.load` antes do quadro 0).
- **Estilo visual:** preenchimento branco (`#FFFFFF`), contorno preto (`#060501`) de cerca de `0,6%` da largura do quadro para cada lado (`strokeWidth ~ 0.0145 * W`, `lineJoin: 'round'`) e sombra macia embaixo (`rgba(0, 0, 0, 0.52)`).
- **Tamanho:** altura da letra alta ("b", "l") em `4,9%` da largura do quadro. Em `1080` de largura, fonte de `70` a `76 px` (padrao validado: `74 px` ou `76 px`).
- **Posicao fixa:** centralizada horizontalmente (`W * 0.5`), com linha de base em **`71,6%`** da altura (`H * 0.716`, aceito ate `72,2%` conforme ajuste de fonte). Nunca sai do lugar e nao tem animacao de entrada/salto.
- **Chunking e ritmo:** `1` a `3` palavras por bloco (nunca 4+). Na referencia, `27` blocos nos primeiros `10` segundos, cada bloco durando de `4` a `20` quadros (`0,13` a `0,67 s`).
- **Sincronia e caixa:** troca seca exatamente no tempo da palavra falada (bloco 0 iniciando em `t0 = 0.0`, `f0 = 0`). Texto normal como na frase, com acentuacao e pontuacao corretas em pt-BR. **Nada de caixa alta** (`ALL CAPS` proibido).
- **Zona Morta Obrigatoria (`66%..78%` da altura do quadro):**
  - Nenhum elemento importante pode colidir com a faixa vertical de `66%` a `78%`.
  - Em planos medios e abertos, enquadrar a camera (`look.y` mais baixo) para que o personagem ocupe a faixa vertical de `30%` a `68%`, deixando os pes/tenis acima de `63%` e a legenda limpa sobre a calcada ou asfalto abaixo dos pes.
  - Em planos de detalhe (DoF), posicionar o objeto heroi 3D na metade superior (`24%..52%`), 100% acima de `66%`.
  - Em closes dramaticos, apoiar a legenda limpa sobre o tronco/moletom bem abaixo do queixo (nunca encostando na boca ou queixo).
  - Placas e letreiros de cenario ficam no topo seguro (`10%..26%`), com folga de bordas esquerda/direita/superior.
  - Arcos 2D, fumacas, talheres ou props em voo devem ser desviados da faixa `66%..78%`.

---

## 9. Ritmo

### 9.1 Referencia medida (Ricks Clips, Short completo 63-65s)

| Medida | Valor |
|---|---|
| Quadros por segundo | 30 |
| Palavras faladas nos primeiros 10 s | 34 (cerca de 200 por minuto, em ingles) |
| Blocos de legenda em 10 s | 27 |
| Planos nos primeiros 10 s | 9 |
| Plano mais curto | 0,5 s |
| Plano parado mais longo no gancho | 1,67 s |
| Movimento de explicacao | 5,7 s |
| Duracao do Short inteiro (formato 60s) | 63 a 65 s |

### 9.2 Faixas calibradas para producao em pt-BR no Three.js

- **Demo tecnica 10s (300 quadros):** `25` a `30` palavras, ~`11` planos, ritmo ~`2,5` a `3,0` palavras/s.
- **Formato enxuto de alta retencao (Mundo do Zeca 3D, 15s a 28s / 450 a 840 quadros):** `55` a `95` palavras, `16` a `20` planos, 4 tipos de transicao alternados, loop invisivel obrigatorio.
- **Formato medio/completo (41s a 60s / 1.230 a 1.800 quadros):** `120` a `175` palavras (~`2,5` a `3,1` palavras/s), `22` a `30+` planos, mantendo mudanca visual a cada `0,7` a `1,7` s nas fases de gancho e escalada.

---

## 10. Roteiro e loop invisivel

### 10.1 Estrutura de roteiro

1. **Gancho (`0` a `2-3 s`):** acao estranha ou premissa visual imediata acontecendo ja no segundo `0.0` ("Ele pendurou..." ou "E se voce ganhasse..."). Sem nome solto de apresentacao, sem "oi galera", sem data ou contexto burocratico antes da imagem fisgar.
2. **Reacao (`2` a `5 s`):** alguem duvida, ri, se assusta ou sofre a primeira consequencia imediata.
3. **Virada para explicacao ou escalada (`2` a `7 s`):** frase curta que abre o contexto ("Sabe por que?") ou dispara a cadeia de consequencias visuais. Em episodios baseados em fatos reais, entram aqui lugar, epoca e problema.
4. **Explicacao / escalada com objeto heroi 3D:** o objeto heroi aparece em detalhe com DoF e movimento de camera longo/orbital ou em crescendo de micro-planos (~`0,7` a `1,7 s`).
5. **Rigidez factual e concisao:** frases curtas, uma ideia por frase. Em episodios de curiosidade/historia real, todo fato dito deve ser verdadeiro e conferido antes com 2 a 4 fontes salvas em `FONTE_FATO.md` e `roteiro.json`.
6. **Para teste de 10 segundos:** gancho, lugar e ano, o problema, a solucao (`25` a `30` palavras).
7. **Anti-repeticao de gancho:** nunca abrir com cliches repetidos ("Voce! E, voce mesmo!"). Rotacionar entre choque visual no caos, pergunta "E se...?", acao estranha em terceira pessoa, choque de numero absurdo ou falsa vantagem + quebra.

### 10.2 Regras do loop invisivel

Quando o episodio usa loop invisivel (`"loop_invisivel": true` em `roteiro.json`), o fechamento deve emendar no quadro `0` sem pulo de imagem nem estalo de audio:

1. **Loop visual pixel-a-pixel:** o ultimo plano retorna suavemente a camera, o cenario e a pose/posicao dos personagens exatamente para o estado do quadro `0` (`F0_CAM_POS`, `F0_CAM_LOOK`, `F0_FOV`), validado visualmente comparando `f0000` vs `f_ultimo` na folha comparativa.
2. **Loop semantico (quando aplicavel):** a frase final fecha o pensamento ou emenda gramaticalmente na abertura do gancho, ou fecha com micro-CTA curta que reinicia naturalmente o caos visual no quadro `0`.
3. **Loop de audio sem estalo:** fade-out suave de `200 ms` (`180` a `220 ms`) no encerramento sobre room tone continuo (`~ -40 dB`), mantendo `tail_80ms_db > -55 dB` e zero silencio digital zerado para que a repeticao automatica do player nao produza corte seco nem "pop".

---

## 11. Som e audio oficial (Nikolas fluido sem corte seco)

### 11.1 Principios obrigatorios de mixagem

- **Narracao continua:** sem pausas mortas longas entre frases.
- **Cama continua o tempo todo:** musica de fundo + ambiente por baixo da voz do quadro `0` ao ultimo quadro. O piso minimo em janelas de `250 ms` **nunca** pode cair abaixo de `-38 dB` (`PisoMin250ms > -38 dB`).
- **Niveis de referencia:** volume medio (RMS) em torno de `-17 dB` (ou masterizado em `-14 LUFS` na `fabrica_v2`), pico maximo `<= -2,5 dB` (tolerancia de gate `<= -2,0 dB`, True Peak `<= -1,5 dBTP`).
- **SFX sincronizados:** efeito curto em cada troca de plano com movimento (chicote, zoom seco, fusao) e em cada acao fisica do boneco ou objeto 3D.

### 11.2 Padrao oficial de voz: Nikolas fluido sem corte seco (ElevenLabs)

Padrao obrigatorio consolidado em `testes_threejs/mundo_zeca_ep02_ima/gerar_audio.py` e validado por `auditar_secao13.py`:

- **Provedor e endpoint:** ElevenLabs `POST /v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128`.
- **Voz oficial obrigatoria:** `Nikolas - Animation - Narrative` (`voice_id = "qFUlzR6oDn8rdvk5O5jr"`). **PROIBIDO usar a voz Liam.**
- **Parametros oficiais:**
  - `model_id`: `"eleven_flash_v2_5"`
  - `language_code`: `"pt"`
  - `stability`: `0.30`
  - `similarity_boost`: `0.80`
  - `style`: `0.35`
  - `speed`: `1.08`
  - `use_speaker_boost`: `true`
  - Enviar `previous_text` e `next_text` em cada chamada de frase para manter prosodia continua natural.
- **4 regras anti-corte-seco aplicadas na raiz:**
  1. **Room tone continuo e sutil (`~ -40 dB`):** presente sob 100% da faixa (`ROOM_TONE_DB = -40.0`), garantindo `silencio_digital_zero_pct < 0.5%` (zero silencio digital zerado entre frases).
  2. **Fades suaves nas bordas de cada bloco de fala:** entrada de `55 ms` (`SPEECH_FADE_IN_S = 0.055`, faixa `50..80 ms`) e saida de `70 ms` (`SPEECH_FADE_OUT_S = 0.070`, faixa `50..80 ms`), eliminando ataques cortados e estalos de edicao.
  3. **Pausas curtas e fade-out final de loop:** pausas entre frases estritamente `<= 220 ms` (alvo `175 ms`, `MAX_INTER_PAUSE_S = 0.175`) e fade-out final suave de `200 ms` (`TAIL_FADEOUT_S = 0.200`, faixa `180..220 ms`, mantendo `tail_80ms_db > -55.0 dB`).
  4. **Contagem exata de amostras e sincronia:** `n_samples = total_frames * 1600` (`48000 Hz / 30 fps`), com folga entre o fim da fala e o fim do video (`tail_gap`) entre `0.00 s` e `0.65 s`.
- **Fallback controlado (somente se ElevenLabs indisponivel em prototipo local):** Edge TTS `pt-BR-AntonioNeural` em ritmo natural (`+6%` a `+15%`, `atempo <= 1.05`), separando `texto` (legenda) de `texto_tts` (mapa fonetico com mesmo numero de tokens para `WordBoundary`) e aplicando EQ suave anti-metalico (`highpass=f=85`, leve corpo em `210 Hz`, atenuacao de estridencia em `3.8 kHz` e `6.2 kHz`). Nunca misturar dois provedores de voz no mesmo episodio.

---

## 12. Como produzir (fluxo obrigatorio ponta a ponta)

### 12.1 Os 6 passos fundamentais

1. Baixe dois ou tres videos de referencia em `refs/videos/`, rode `python3 refs/processar_refs.py` e leia os primeiros 10 a 15 segundos quadro a quadro nas folhas de contato (`refs/folhas/`) e quadros-chave (`refs/quadros/`).
2. Escreva a narracao, gere o audio oficial (`Nikolas`) e meca o timestamp exato de cada palavra (`timestamps.json`).
3. Monte a lista de planos em quadros, cravando cortes e transicoes em cima das palavras e batidas.
4. Construa o cenario 3D, depois os bonecos 2D, depois a camera, depois o pos-processamento GLSL e overlay de legenda.
5. Renderize a previa rapida `540x960` (`python3 render.py --mode compare --workers 2`), gere a folha comparativa lado a lado com `refs/quadros/` e, no final, gere a folha `2 fps` + folha de quadros em volta de cada corte.
6. Escreva a revisao critica (`REVISAO_AGENTE_CRITICO.md`) listando tudo que esta errado e corrija em 2 a 4 rodadas curtas antes do render 1080p final.

### 12.2 Regra de ancora visual fixa e render seguro

- **Nunca** pule para o render 1080p final antes da aprovacao visual na folha comparativa `540x960` contra `refs/quadros/`.
- **Nunca** use apenas o ultimo video gerado por IA como referencia unica do proximo episodio; compare sempre contra `refs/GUIA.md`, `refs/quadros/` e `refs/folhas/`.
- Renderize `1080x1920` em lotes retomaveis para evitar timeout no SwiftShader headless:
  ```bash
  python3 render.py --mode final --workers 2 --max-frames 60 --keep-frames
  python3 render.py --mode final --workers 2 --resume --max-frames 60 --keep-frames
  ```
- Rode obrigatoriamente a auditoria automatica e exija `ALL PASS` antes de encerrar:
  ```bash
  python3 auditar_secao13.py
  ```

---

## 13. Checklist (Secao 13 - Preserva 100% do Checklist Original + Extensoes v2/Zeca)

### 13.1 Os 14 itens originais obrigatorios da Secao 13

1. [ ] `1080 x 1920`, `30` quadros por segundo, duracao exata.
2. [ ] Cabeca branca (`#fcf9f5`), maior que o tronco, contorno preto de `2,2%` a `2,5%` da largura dela.
3. [ ] Bracos e pernas em fio preto, mao em bola.
4. [ ] Boneco de frente para a camera em todo plano, com sombra no cenario.
5. [ ] Nenhuma corda, grade ou objeto passando na frente do rosto.
6. [ ] Cenario com perto, meio e longe, e textura em toda superficie grande.
7. [ ] Um objeto heroi em 3D, mostrado em detalhe com o fundo desfocado.
8. [ ] Algo muda na imagem a cada `0,7` a `1,7 s`. Pelo menos tres tipos de troca de plano.
9. [ ] Chicote com no maximo `3` a `12` quadros de borrao.
10. [ ] Legenda de `1` a `3` palavras, branca com contorno preto, base a `71,6%` da altura.
11. [ ] Legenda troca no tempo da palavra falada.
12. [ ] Primeira frase e uma acao, nao uma apresentacao.
13. [ ] Fatos conferidos, com a fonte guardada (para episodios de curiosidade/historia real).
14. [ ] Musica ou ambiente por baixo da voz do comeco ao fim (piso 250ms sempre acima de `-38 dB`).

### 13.2 Extensoes obrigatorias de producao (Zeca 3D / Audio Nikolas / Zona Morta / Loop / Higiene)

15. [ ] **Audio Nikolas fluido sem corte seco:** `voice_id = qFUlzR6oDn8rdvk5O5jr` (zero Liam), `max_pausa_ms <= 220`, fades de fala `55 ms / 70 ms`, room tone `~ -40 dB` (`silencio_digital_zero_pct < 0.5%`), fade-out final `200 ms` (`tail_80ms_db > -55 dB`), `n_samples = total_frames * 1600`.
16. [ ] **Zona morta da legenda (`66%..78%`):** nenhum pe, queixo, placa, objeto heroi ou arco 2D invade a faixa `66%..78%`; texto normal com pontuacao (zero caixa alta).
17. [ ] **Loop invisivel (quando ativo):** `f_ultimo` fecha exatamente no enquadramento e pose de `f0000`, sem salto visual nem clique de audio.
18. [ ] **Geometria e acabamento 3D v2:** zero primitivas cruas em heroi/carro/animal, placa com face unica (6 materiais), zero tubos/cones translucidos ao redor de objetos, poses assimetricas com `bodyLean` e efeitos 2D ancorados via `localToWorld`.
19. [ ] **Higiene e determinismo:** zero emoji, zero em-dash, zero en-dash, zero `Math.random()`, zero `Date.now()`, `auditar_secao13.py` em `ALL PASS` e nenhum `.mp4` bruto ou `.env` versionado no Git.
20. [ ] **Ancora visual conferida:** folha comparativa `540x960` revisada visualmente lado a lado com `refs/quadros/` e `refs/folhas/` antes do render 1080p final.

---

## 14. Indice real das referencias e artefatos em `refs/`

### 14.1 Quadros reais resgatados em `refs/quadros/demo_01_palito_3d/`

Total atual: **12 quadros reais** (resolucao `360x640`, formato `.png`, `3.759.619 bytes`, resgatados de `testes_threejs/demo_01_palito_3d/refs/`, extraidos dos primeiros 15 segundos de dois Shorts reais do canal Ricks Clips):

| # | Arquivo em `refs/quadros/demo_01_palito_3d/` | Tamanho | O que o quadro ensina (ancora visual) |
|---|---|---|---|
| 1 | `ref_01_v1_medio_acao.png` | 357.527 B | Plano medio em acao, corpo inclinado, legenda limpa abaixo dos pes |
| 2 | `ref_02_v1_plano_aberto_canyon.png` | 404.915 B | Plano aberto com profundidade atmosferica em 3 camadas |
| 3 | `ref_03_v1_profundidade_ponte.png` | 228.445 B | Estrutura 3D heroi sobre cenario amplo e ceu com nuvens nitidas |
| 4 | `ref_04_v1_chicote_velocidade.png` | 161.967 B | Transicao rapida por chicote com borrao direcional/radial |
| 5 | `ref_05_v1_placa_personagem.png` | 286.051 B | Placa forte em destaque + personagem + profundidade de campo |
| 6 | `ref_06_v1_close_rosto.png` | 300.749 B | Close no rosto com chapeu, sombreamento 2D sutil, inclinacao e legenda limpa |
| 7 | `ref_07_v2_medio_externo.png` | 247.120 B | Ceu diurno natural claro, bone trucker 2 tons, atuacao inclinada, grama 3D |
| 8 | `ref_08_v2_aberto_estrada.png` | 351.905 B | Plano aberto de estrada diurna, arvore frondosa, carro ao fundo |
| 9 | `ref_09_v2_estrada_horizonte.png` | 235.688 B | Estrada com faixa dupla amarela, sombra longa no asfalto, horizonte suave |
| 10 | `ref_10_v2_detalhe_placa_dof.png` | 315.562 B | Detalhe de placa esmaltada em postes metalicos + bokeh de fundo |
| 11 | `ref_11_v2_carro_acao.png` | 441.734 B | Carro 3D esculpido com arcos de roda, janelas e impacto de acao |
| 12 | `ref_12_v2_gestos_letreiro.png` | 427.956 B | Dois bonecos em poses assimetricas ao lado de estrutura/letreiro heroi 3D |

### 14.2 Estado atual das pastas `refs/videos/`, `refs/folhas/` e `refs/dados/`

- **`refs/videos/`:** contem `refs/videos/README.md`. Atualmente com **0 arquivos `.mp4`** de referencia externa (todos os `.mp4` colocados aqui sao ignorados pelo `.gitignore` via `refs/videos/*.mp4` e `refs/videos/**/*.mp4`).
- **`refs/folhas/`:** criada com `.gitkeep`, pronta para receber automaticamente as folhas de contato 2 fps com timestamp queimado (`folha_<slug>.jpg`) geradas por `python3 refs/processar_refs.py`. (Folhas comparativas internas de episodios ja produzidos permanecem em `testes_threejs/*/out/` sem duplicacao.)
- **`refs/dados/`:** contem `refs/dados/indice_refs.json` (schema `1.0`, JSON valido, `total_videos_indexados: 0`), pronto para acumular `cortes_<slug>.json` e `transcricao_<slug>.json` para cada novo `.mp4` adicionado em `refs/videos/`.
- **`refs/processar_refs.py`:** motor automatico REA em Python 3 stdlib + FFmpeg/ffprobe, 100% idempotente por SHA-256 (suporta `--force`, `--scene-threshold`, `--fps`, `--refs-dir`).

### 14.3 Fontes complementares preservadas no repositorio

- `guias-estilos/01-guia-palito-3d.md`: guia original (Secoes 1 a 13).
- `fabrica_v2/REGRAS_EPISODIO.md`: regras de roteiro, retencao, protagonista Zeca e 3 formulas de final/CTA.
- `testes_threejs/mundo_zeca_ep02_ima/gerar_audio.py` e `auditar_secao13.py`: referencia canonica do audio Nikolas fluido e do gate automatizado.
- `testes_threejs/*/REVISAO_AGENTE_CRITICO.md`: historico de defeitos reais detectados e corrigidos em producao.

---

## 15. MODO REA - ENGENHARIA REVERSA DE REFERENCIAS

Secao fixa e permanente. Todo video viral adicionado em `refs/videos/` deve passar por engenharia reversa estruturada antes de orientar novos episodios. O principio central e **clonar a engenharia de retencao e linguagem visual, e transformar 100% do conteudo criativo em diferencial original no Three.js**.

### 15.1 Tabela mestra: o que clonar vs. o que transformar

| Dimensao | O que clonar da estrutura | O que transformar em diferencial original no Three.js |
|---|---|---|
| **Gancho (0-3s)** | Abertura imediata no segundo `0.0` em acao concreta/absurda; zero saudacao ou introducao; pergunta curta ou contraste visual antes dos `3 s`. | Premissa inedita do universo do Zeca ou fato real conferido em pt-BR, abrindo em fachada/cenario 3D autoral (ex.: Edificio do Zeca, mirante, avenida) com Frame 0 ja composto como poster. |
| **Ritmo de cortes** | Mudanca visual a cada `0,7` a `1,7 s` no gancho e escalada; variacao de 3 a 4 tipos de transicao (corte seco, chicote `3..12 q`, zoom seco `6 q` + speedlines `15 q`, fusao `5 q`); respiro em movimento longo (`5..6 s`) na explicacao. | Coreografia de planos sincronizada exatamente aos timestamps da fala em pt-BR (`timestamps.json`), ajustando a duracao total ao formato do episodio (`15..28 s` enxuto ou `41..60 s` completo) sem copiar a montagem quadro a quadro. |
| **Enquadramento e camera** | Hierarquia de escalas (aberto -> medio -> detalhe com DoF -> close), entrada com freio (`5..6 q`), camera parada de verdade quando o boneco atua, 3 camadas de profundidade para paralaxe. | Trajetorias 3D deterministicas proprias em Three.js, placas e marcos autorais posicionados no topo seguro, zero obstrucao de rosto e coreografia explicita de props/veiculos por plano (sem repeticao de closes consecutivos). |
| **Iluminacao e paleta** | Contraste claro entre 1 cor quente forte e 1 cor fria forte por cena, cabeca branca (`#fcf9f5`) como ponto mais luminoso, sombra real ancorando 2D no 3D, DoF forte apenas no detalhe. | Ceu diurno natural calibrado (`#e2ebf3 -> #b5d2ec -> #447bbd`), asfalto legivel (`#686e78`), texturas PBR procedurais pintadas + `bumpMap` (`mulberry32`), `RoomEnvironment` PMREM e metais calibrados sem estouro branco. |
| **Personagem e expressao** | Proporcoes 2D iconicas (cabeca 27%, contorno preto 2,2%..2,5%, membros em fio com mao em bola), troca de pose/expressao a cada `0,3..0,6 s`, piscada de `4..5 q`, billboard sempre de frente. | Elenco proprio liderado pelo **Zeca** (moletom `#E8322A`, cabelo 7 pontas `#3A2416`, tenis com faixa) + Dona Marta, Seu Antonio e Turista, com poses assimetricas (`bodyLean`), expressoes proprias (`smug`, `bug_eyes`, `jaw_drop`, `dizzy`) e efeitos 2D ancorados em `localToWorld`. |
| **Audio e ritmo vocal** | Narracao continua sem pausas mortas, cama musical + ambiente acima de `-38 dB` o tempo inteiro, RMS consistente (~`-17 dB`) e SFX cravados em cada movimento de camera e acao. | Voz oficial brasileira **Nikolas - Animation - Narrative** (`qFUlzR6oDn8rdvk5O5jr`, `eleven_flash_v2_5`, `speed=1.08`), room tone continuo (`~ -40 dB`), fades de fala `55 ms / 70 ms`, pausas `<= 220 ms` e contagem exata `total_frames * 1600` (zero corte seco). |
| **Legenda e zona segura (66%-78%)** | Blocos curtos de `1` a `3` palavras, troca seca no tempo da palavra, fonte grossa branca com contorno preto grosso, base fixa em `71,6%` sem animacao, texto normal sem caixa alta. | `Poppins Bold/ExtraBold` `74..76 px` com pontuacao e acentuacao perfeitas em pt-BR e **zona morta rigida `66%..78%`** (pes acima de `63%`, props no terco superior, zero invasao de arcos ou placas). |
| **Virada e climax** | Segundo gancho/quebra de expectativa antes da monotonia, escalada visual crescente e revelacao ou punchline limpa no objeto heroi 3D com impacto imediato. | Objeto heroi 3D esculpido (`LatheGeometry`/`ExtrudeGeometry`/`CatmullRomCurve3`, nunca primitivas cruas), quebra da 4a parede expressiva do Zeca e gags visuais originais com coerencia 100% com a narracao. |
| **Loop invisivel** | Encerramento sem despedida arrastada, devolvendo o espectador imediatamente ao primeiro frame para elevar taxa de replay e retencao acima de 100%. | Retorno exato de camera, cenario e pose em `f_ultimo == f0000` (validado pixel a pixel na folha comparativa) + fade-out suave de `200 ms` sobre room tone continuo (`tail_80ms_db > -55 dB`) emendando no segundo `0.0`. |

### 15.2 Protocolo operacional passo a passo (Motor + Watch + REA Video + Shot Director)

Sempre que um novo `.mp4` de referencia for colocado em `refs/videos/`:

1. **Extracao automatica deterministica (`refs/processar_refs.py`):**
   ```bash
   python3 refs/processar_refs.py
   ```
   Confirme a geracao de:
   - `refs/folhas/folha_<slug>.jpg` (folha de contato 2 fps com timestamp queimado);
   - `refs/quadros/<slug>/` (8 a 12 quadros-chave: `0s`, `1s`, `2s`, `3s`, viradas de plano e quadro final/loop);
   - `refs/dados/cortes_<slug>.json` (duracao, resolucao, fps, cortes exatos e media/min/max de plano);
   - `refs/dados/transcricao_<slug>.json` (loudness LUFS/volumedetect, segmentos de fala vs silencio, densidade de fala e transcricao quando Whisper local disponivel);
   - `refs/dados/indice_refs.json` atualizado de forma idempotente.
2. **Inspecao visual direta (`Watch`):**
   - Abra e inspecione visualmente `refs/folhas/folha_<slug>.jpg` e os quadros em `refs/quadros/<slug>/`. Se precisar de zoom em algum corte ou transicao especifica, use a skill `watch` para extrair quadros adicionais naquela janela de tempo sem versionar o `.mp4`.
3. **Engenharia reversa camada por camada (`REA Video`):**
   - Aplique a metodologia da skill `rea-video` sobre a folha, os quadros e os JSONs em `refs/dados/`:
     - Classifique o tipo de imagem de cada plano (2D, 3D, hibrido 2D-em-3D, stock, UI/overlay);
     - Mapeie camadas de embalagem (posicao/tamanho/chunking de legenda, grafismos, efeitos de velocidade);
     - Meça ritmo de cortes (`cortes_<slug>.json`), densidade vocal e dinamica de audio (`transcricao_<slug>.json`) e pontos exatos de SFX;
     - Destaque os 2 a 4 mecanismos concretos que geram retencao (o que acontece nos segundos `0..3`, onde ocorre a virada e como fecha o loop).
4. **Traducao em direcao de camera executavel (`Shot Director`):**
   - Aplique a skill `shot-director` para transformar adjetivos vagos em instrucoes executaveis de camera em Three.js:
     - Liste cada beat com enquadramento, angulo, lente (`fov`), bloqueio do personagem, movimento unico selado (inicio -> fim -> velocidade -> freio) e ponto de corte no audio;
     - Verifique direcao de tela, clareza geografica, escala 9:16 e preservacao da zona morta `66%..78%`.
5. **Atualizacao obrigatoria deste guia (`refs/GUIA.md`):**
   - Registre o video analisado na subsecao 15.3 abaixo (slug, metricas de `cortes_*.json` e `transcricao_*.json`, achados REA e regras de diferenciacao para o Three.js) **antes** de roteirizar ou codar o proximo episodio.

### 15.3 Registro de videos analisados via REA

- **Base inicial ancorada (Ricks Clips - 2 Shorts de referencia, 12 quadros resgatados):**
  - **Quadros:** `refs/quadros/demo_01_palito_3d/ref_01_v1_medio_acao.png` ate `ref_12_v2_gestos_letreiro.png`.
  - **Achados incorporados:** todas as medidas das Secoes 1 a 13 deste guia (30 fps, 9 planos em 10s, cortes a cada `0,7..1,7 s` no gancho, 4 tipos de transicao alternados, chicote `3..12 q`, legenda fixa em `71,6%` com 1..3 palavras, cabeca branca 27% com contorno 2,2%..2,5%, DoF forte no objeto heroi 3D, piso de audio `> -38 dB`).
- **Novos `.mp4` em `refs/videos/` processados nesta rodada:** `0` videos externos presentes em `refs/videos/` (`refs/dados/indice_refs.json` inicializado com `total_videos_indexados: 0`). Assim que novos `.mp4` forem adicionados em `refs/videos/`, rodar `python3 refs/processar_refs.py`, executar o protocolo 15.2 e acrescentar aqui uma nova entrada datada com os achados REA.

# Pesquisa Tecnica 3D: Repositorios Open-Source, Referencias Virais e Arquitetura para `fabrica_3d_proto`

Data da coleta: 2026-12-02
Escopo: Mineracao verificada via GitHub API, auditoria empirica de Shorts 3D virais no YouTube via `yt-dlp` (metadados, transcricoes e storyboards reais) e especificacao pratica para a PoC 3D isolada em `fabrica_3d_proto/`.

---

## 1. Inventario do Ambiente e Decisao Estrategica Inicial

Verificacao executada diretamente na VM Linux de producao antes de definir a arquitetura:

| Ferramenta | Status | Versao / Caminho Verificado | Observacao para `fabrica_3d_proto` |
| --- | --- | --- | --- |
| `yt-dlp` | Instalado | `2026.11.23` (`/opt/pyenv/shims/yt-dlp`) | Requer `--js-runtimes node` para extracao completa no YouTube (evita aviso de falta de Deno). |
| `blender` | Nao instalado | Ausente (`apt-cache policy` indica `4.0.2+dfsg-1ubuntu8` disponivel) | Sem GPU dedicada na VM/CI, Cycles em CPU e lento; manter fora do caminho critico da PoC. |
| `ffmpeg` | Instalado | `6.1.1-3ubuntu5` (`/usr/bin/ffmpeg`) | Pronto para receber frames PNG via `image2pipe` e codificar MP4 (`libx264`, `yuv420p`). |
| `node` | Instalado | `v22.23.5` (`/opt/nvm/current/bin/node`) | Compativel com Three.js ESM, Playwright, HyperFrames e `glTF-Transform`. |
| `python3` | Instalado | `3.12.16` (`/opt/pyenv/shims/python3`) | Pronto para orquestracao, TTS, alinhamento de palavras e pos-processamento. |
| `gh` | Instalado | `2.103.3` (`/opt/antigravity/bin/gh`) | Autenticado para consultas a GitHub API. |

**Conclusao de infraestrutura:** Como `blender` nao esta instalado e o ambiente (assim como runners padrao Linux do GitHub Actions) opera sem GPU dedicada, a trilha mais rapida, deterministica e portavel para a PoC 3D e **HTML5 + Three.js (WebGL) + Playwright (Chromium headless com fallback SwiftShader) + FFmpeg (`image2pipe`)**. Blender Python (`bpy`) fica reservado opcionalmente para geracao offline de assets `.glb` especificos em uma fase posterior.

---

## 2. Mineracao de Repositorios no GitHub (Dados Reais via API)

Todas as metricas abaixo (nome completo `owner/repo`, URL, estrelas e licenca) foram consultadas diretamente na API oficial do GitHub (`https://api.github.com/repos/...` e `search/repositories`) em 2026-12-02. Onde a API retornou `NOASSERTION`, o arquivo `LICENSE` real do repositorio foi lido via API para confirmar os termos exatos.

### 2.1. Pipelines Automatizados de Video e Shorts 3D (Three.js, Playwright/Puppeteer, Remotion, HyperFrames e Blender Python)

| Repositorio (`owner/repo`) | URL | Estrelas (API) | Licenca Verificada | Stack Principal | O que Aproveitar em `fabrica_3d_proto` |
| --- | --- | ---: | --- | --- | --- |
| `mrdoob/three.js` | https://github.com/mrdoob/three.js | 120.057 | MIT | JavaScript / WebGL / WebGPU | Motor 3D base: `ACESFilmicToneMapping`, `PCFSoftShadowMap`, `PMREMGenerator`, `GLTFLoader`, `AnimationMixer`, `localClippingEnabled` (cortes transversais) e `EffectComposer`. |
| `heygen-com/hyperframes` | https://github.com/heygen-com/hyperframes | 94.461 | Apache-2.0 | HTML / Headless Chrome / FFmpeg / Node 22+ | Referencia moderna de video-as-code orientada a agentes: timeline declarativa por atributos de tempo (`data-start`, `data-duration`), animacoes seekable e captura deterministica em Chrome headless + FFmpeg. |
| `remotion-dev/remotion` | https://github.com/remotion-dev/remotion | 77.199 | Remotion License (source-available; gratis ate 3 pessoas) | React / Headless Chrome / FFmpeg | Referencia de composicao por frame (`useCurrentFrame()`), mas evitado como runtime principal na PoC devido a restricao de licenca em escala, overhead de bundle (~40s) e bloat de disco em `remotion-webpack-bundle-*`. |
| `ahujasid/mcp-for-blender` | https://github.com/ahujasid/mcp-for-blender | 36.753 | GPL-3.0 | Python / Blender MCP | Referencia de protocolo para controle de Blender por agentes caso decidamos criar um gerador auxiliar de malhas `.glb` em Fase 2. |
| `pmndrs/react-three-fiber` | https://github.com/pmndrs/react-three-fiber | 34.091 | MIT | React / Three.js | Padroes de grafo declarativo e ciclo de cena (util se migrarmos para UI/studio React; para render headless puro, Three.js vanilla reduz peso e tempo de boot). |
| `blender/blender` | https://github.com/blender/blender | 22.928 | GPL-3.0 (espelho oficial) | C/C++ / Python (`bpy`) | Referencia do ecossistema `bpy` headless (`blender -b -P script.py`). |
| `motion-canvas/motion-canvas` | https://github.com/motion-canvas/motion-canvas | 20.679 | MIT | TypeScript / Canvas | Arquitetura de timeline sincronizada com narracao (marcadores de batida de audio disparando eventos visuais). |
| `pmndrs/drei` | https://github.com/pmndrs/drei | 10.223 | MIT | TypeScript / Three.js | Inspiracao direta para helpers prontos: `Environment` (lightformers de estudio), `ContactShadows` e `CameraShake`. |
| `mromidev/claude-animated-shorts` | https://github.com/mromidev/claude-animated-shorts | 5.927 | MIT | Three.js / Remotion / TypeScript | **Alta prioridade conceitual:** codifica regras numericas testadas de camera (sem planos estaticos >= 4 frames, push-in constante 0,15% a 0,35%/frame, shake de impacto decaindo em 7 frames), DOF seletivo (~1/3 dos planos), bloom apenas em HDR emissivo (threshold 1.0), film grain desligado (evita 4x no tamanho do MP4) e sight-line culler (evita objetos bloqueando a lente). |
| `DLR-RM/BlenderProc` | https://github.com/DLR-RM/BlenderProc | 3.829 | GPL-3.0 | Python / Blender | Padrao maduro de pipeline procedural headless em Blender para posicionamento de cameras, iluminacao e render em lote (referencia de Fase 2). |
| `spite/ccapture.js` | https://github.com/spite/ccapture.js | 3.785 | MIT | JavaScript / Canvas | Referencia classica de interceptacao de relogio para captura de framerate fixo no navegador (superada hoje pelo controle explicito `window.renderAt(t)` via Playwright). |
| `artemnovitckii/claude-animation-skills` | https://github.com/artemnovitckii/claude-animation-skills | 1.655 | MIT (verificado no `LICENSE`) | Three.js / Playwright / FFmpeg / Python | **Principal referencia tecnica para `fabrica_3d_proto`:** contem `skills/zach-d-films/engine/` com `render.mjs` (100 linhas!) que sobe HTTP local, abre Chromium via Playwright com `GL=swiftshader` opcional, chama `window.renderAt(n / fps)` de forma 100% pura e envia PNG via `pipe` direto para `ffmpeg -f image2pipe`, alem de modo `stills` para folha de contato QA em segundos e `PMREMGenerator` com paineis softbox procedurais. |
| `tungs/timecut` | https://github.com/tungs/timecut | 656 | BSD-3-Clause | Node.js / Puppeteer / FFmpeg | Sobrescrita de `Date`, `performance.now` e `requestAnimationFrame` (`timeweb`) para gravar paginas JS/WebGL mais lento que tempo real sem perda de frames. Bom plano B caso alguma biblioteca interna nao aceite `renderAt(t)`. |
| `fahniazz/claude-shorts-skills` | https://github.com/fahniazz/claude-shorts-skills | 494 | MIT (verificado no `LICENSE`) | Three.js / Remotion / TypeScript | Workflow multi-etapa para Shorts 3D verticais com legendas sincronizadas por palavra e separacao entre roteiro, audio e cenas 3D. |
| `tungs/timesnap` | https://github.com/tungs/timesnap | 240 | BSD-3-Clause | Node.js / Puppeteer | Nucleo de captura de screenshots em intervalos virtuais usado pelo `timecut`. |
| `yunfanye/openhouse-3d` | https://github.com/yunfanye/openhouse-3d | 137 | MIT | Python / Blender (`bpy`) | Exemplo funcional de camera solving + modelagem procedural em `bpy` + renderizacao headless em video. |
| `remotion-dev/template-three` | https://github.com/remotion-dev/template-three | 127 | MIT | Remotion / React Three Fiber | Boilerplate minimo de integracao Three.js com frames deterministicos. |
| `SkyeShark/eidoverse-video` | https://github.com/SkyeShark/eidoverse-video | 122 | AGPL-3.0 | Deno / WebGPU / Three.js TSL / VRM | Ideias de locomocao de personagens VRM, simulacoes e sincronizacao labial guiadas por agentes (nao copiar codigo diretamente pela licenca AGPL-3.0). |
| `Anil-matcha/zack-d-films-ai-video-generator` | https://github.com/Anil-matcha/zack-d-films-ai-video-generator | 110 | Nao declarada | Python / FFmpeg / APIs generativas | Arquitetura de `beats.json` (curiosity-loop script + mapa de planos por beat + edicao FFmpeg com push-in e cortes rapidos); substitui APIs pagas de video generativo pelo nosso motor 3D deterministico em Three.js. |
| `DvaitAI-tech/anim-studio` | https://github.com/DvaitAI-tech/anim-studio | 6 | MIT | Python / Blender (`bpy`) | Esquema declarativo `*.scene.yaml` traduzindo historia para cena 3D narrada e legendada (bom modelo de DSL de cena). |
| `majiayu000/stillmotion` | https://github.com/majiayu000/stillmotion | 2 | MIT | JavaScript / Headless Chrome / FFmpeg | Unificacao da timeline visual WebGL/CSS e trilha sonora sintetizada a partir do mesmo relogio deterministico. |

#### Padroes de Engenharia Extraidos Diretamente do Codigo dos Repositorios

1. **Loop de Renderizacao Puro (`artemnovitckii/claude-animation-skills/skills/zach-d-films/engine/render.mjs`):**
   - A pagina HTML expoe `window.ready` (Promise que resolve apos carregar fontes e `.glb`) e `window.renderAt(t)` (funcao pura que posiciona camera, `AnimationMixer.setTime(t)`, morph targets e legendas exclusivamente em funcao de `t`, sem estado acumulado entre frames).
   - Flags de Chromium headless para Linux sem GPU: `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Em maquina com GPU real, trocar para `--enable-gpu`.
   - Zero gravacao de milhares de PNGs em disco: `page.screenshot({ type: 'png' })` alimenta `ff.stdin.write(buf)` com controle de backpressure (`drain`) direto para `ffmpeg -f image2pipe -framerate 30 -c:v png -i - -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p`.
   - Modo `stills` dedicado (`node render.mjs stills 0.5,2.0,6.5,14.0 out_dir`) permite inspecionar quadros-chave em segundos antes de gastar minutos renderizando o MP4 inteiro.

2. **Iluminacao e Pos-Processamento Limpos (`src/main.js` e `mromidev/claude-animated-shorts`):**
   - Criar ambiente de reflexao com `THREE.PMREMGenerator` a partir de uma cena interna leve contendo uma esfera de gradiente de ceu e paineis emissivos (softboxes de estudio). Isso entrega reflexos realistas em metal, plastico e vidro sem baixar arquivos `.hdr` de 20 MB.
   - Usar `renderer.toneMapping = THREE.ACESFilmicToneMapping` e `renderer.shadowMap.type = THREE.PCFSoftShadowMap`.
   - Manter **film grain desligado**: o estudo de `mromidev` mediu que 2,5% de grain quadruplicou o arquivo (de ~250 MB para 910 MB em 2K) e vira borrao sob a compressao do YouTube.
   - Aplicar `UnrealBloomPass` com threshold `>= 1.0` apenas para emissivos de destaque (setas, alertas, faixas de energia, orgaos destacados), nunca lavando a cena inteira.

---

### 2.2. Bibliotecas Abertas de Personagens `.glb`, Esqueletos, Animacoes e Ferramentas glTF

| Repositorio (`owner/repo`) | URL | Estrelas (API) | Licenca Verificada | Conteudo / Capacidade | Recomendacao de Uso em `fabrica_3d_proto` |
| --- | --- | ---: | --- | --- | --- |
| `mrdoob/three.js` (`examples/models/gltf/`) | https://github.com/mrdoob/three.js | 120.057 | MIT (codigo); modelos por pasta (`RobotExpressive.glb` e **CC0-1.0**) | Inclui `RobotExpressive.glb` (criado por Quaternius / Tomas Laulhe e adaptado por Don McCurdy com esqueleto, 14 animacoes e 3 morph targets faciais), alem de `Soldier.glb`, `Xbot.glb`, `Michelle.glb` e `Flamingo.glb`. | **Uso imediato na PoC:** `RobotExpressive.glb` e CC0-1.0, leve, ja testado nativamente no Three.js e possui expressoes faciais + acoes (Idle, Walking, Running, Jump, Yes, No, Wave, Punch, Death). |
| `Mesh2Motion/mesh2motion-app` | https://github.com/Mesh2Motion/mesh2motion-app | 3.851 | Dual: codigo MIT (`LICENSE-MIT.MD`) + todos modelos/rigs/animacoes **CC0-1.0** (`LICENSE-CC0.MD`) | Alternativa open-source ao Mixamo no navegador: auto-rigging de modelos 3D e exportacao de `.glb` com biblioteca de animacoes CC0 (inclui ciclos humanos baseados em Quaternius). | **Excelente fonte de rigs e animacoes CC0** sem dependencia de conta Adobe/Mixamo e sem restricoes comerciais. |
| `pixiv/three-vrm` | https://github.com/pixiv/three-vrm | 2.325 | MIT | Padrao VRM 1.0 (baseado em glTF/GLB) para Three.js: esqueleto humanoide padronizado, expressoes faciais/visemas para lip-sync (`aa, ih, ou, ee, oh`), olhar (`lookAt`) e fisica de roupas/cabelo (`SpringBone`). | **Melhor padrao para personagens humanoides recorrentes** (estilo "Robert" do Zack D. Films): basta trocar o arquivo `.vrm` e todas as animacoes, piscadas e expressoes continuam funcionando. |
| `donmccurdy/glTF-Transform` | https://github.com/donmccurdy/glTF-Transform | 2.115 | MIT | SDK e CLI Node.js/TS oficial para inspecionar, deduplicar, redimensionar texturas, aplicar Draco/Meshopt e fundir clips de animacao em arquivos `.glb`. | **Obrigatorio no pipeline de assets:** padronizar todo `.glb` para < 2 MB e texturas <= 1024px antes do render em Playwright/SwiftShader. |
| `KenneyNL/Starter-Kit-3D-Platformer` e `shorepine/kenney` | https://github.com/KenneyNL/Starter-Kit-3D-Platformer / https://github.com/shorepine/kenney | 1.290 / 20 | MIT (codigo) / **CC0-1.0** (assets Kenney.nl) | Acervo CC0 de cenarios modulares, veiculos, mobilia, natureza e personagens estilizados em glTF/GLB. | **Ideal para props e cenarios limpos** (carros, cidades, objetos cotidianos). Nota tecnica: alguns packs de natureza do Kenney tem albedo esverdeado/teal e devem ser recoloridos por nome de material no Three.js. |
| `KhronosGroup/glTF-Sample-Assets` | https://github.com/KhronosGroup/glTF-Sample-Assets | 1.188 | Variavel por modelo (sucessor oficial do arquivado `glTF-Sample-Models`, 3.612 estrelas) | 153 modelos de referencia glTF 2.0, incluindo `CesiumMan` (CC-BY-4.0), `Fox` (CC-BY-4.0, 3 ciclos: Survey/Walk/Run), `RiggedFigure` (CC-BY-4.0) e `BrainStem` (Poser EULA). | Usar para testes tecnicos de skinning/morphs e materiais PBR; atencao para **nao usar `BrainStem`** em producao comercial (Poser EULA) e atribuir modelos CC-BY-4.0 se publicados. |
| `devanshutak25/3d-resources` | https://github.com/devanshutak25/3d-resources | 1.042 | CC0-1.0 | Hub curado com 4.800+ ferramentas, texturas PBR e bibliotecas 3D CC0 pesquisaveis. | Catalogo de referencia para expansao de props e texturas PBR gratuitas. |
| `readyplayerme/animation-library` | https://github.com/readyplayerme/animation-library | 599 | **Licenca proprietaria RPM (restrita)** | Biblioteca de animacoes humanoides masculinas e femininas em formato FBX/GLB. | **ALERTA JURIDICO (verificado no `LICENSE`):** clausula 2 proibe explicitamente o uso dessas animacoes em avatares que nao sejam Ready Player Me. **Nao usar** em modelos Quaternius/KayKit/custom. |
| `Mesh2Motion/mesh2motion-assets` | https://github.com/Mesh2Motion/mesh2motion-assets | 115 | **CC0-1.0** | Modelos 3D, animacoes e arquivos fonte complementares do projeto Mesh2Motion. | Fonte segura de rigs e animacoes CC0 prontos para retargeting. |
| `KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0` | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 | 70 | **CC0-1.0** (verificado no `LICENSE.txt`) | 4 personagens estilizados low-poly com rig completo, **75 animacoes** e 25+ acessorios em glTF/GLB (a organizacao tambem publica packs CC0 de cidade, prototipo e dungeon). | **Excelente estilo "boneco estilizado"** legivel em tela pequena de celular, licenca CC0 sem atribuicao obrigatoria. |
| `trebeljahr/quaternius-showcase` | https://github.com/trebeljahr/quaternius-showcase | 15 | MIT (viewer) / **CC0-1.0** (assets Quaternius) | Visualizador 3D dos packs CC0 do Quaternius (incluindo Universal Base Characters e Universal Animation Library com 120+ animacoes) permitindo baixar apenas o `.glb` desejado. | **Principal acervo de personagens humanoides/animais CC0** (alem do site oficial `quaternius.com` / `quaternius.itch.io`, download direto sem login). |
| `enomie/Mixamo2GLBAnimationMerger` | https://github.com/enomie/Mixamo2GLBAnimationMerger | 6 | MIT | Pipeline automatizado para converter multiplos FBX do Mixamo e fundir todas as animacoes em um unico `.glb` otimizado para web. | Util se optarmos por animacoes gratuitas do Mixamo (lembrando que Mixamo permite uso comercial em videos renderizados, mas nao redistribuicao dos arquivos fonte). |
| `nirholas/three-ws-retarget` | https://github.com/nirholas/three-ws-retarget | 5 | Apache-2.0 | Retargeting de clips de animacao para qualquer `.glb` humanoide via canonizacao automatica de nomes de ossos (Mixamo, VRM, Daz). | Resolve a maior dor do Three.js com personagens: reaproveitar um unico conjunto de animacoes (andar, apontar, cair, reagir) em qualquer boneco `.glb`. |

---

## 3. Analise Empirica de Referencias 3D no YouTube

### 3.1. Corpus Real Coletado via `yt-dlp`

Foram auditados **25 videos reais** de animacao 3D educativa, curiosidades, medicina e "What If" (totalizando **397,2 milhoes de visualizacoes** verificadas em 2026-12-02), divididos em tres conjuntos:
1. **8 classicos mega-virais do Zack D. Films** (318.489.443 views totais), com metadados live via `yt-dlp` e transcricoes completas verificadas para calculo exato de ritmo de fala (WPM/WPS).
2. **12 uploads recentes (2026) do Zack D. Films** (65.810.902 views totais), verificados via `yt-dlp` para capturar a evolucao tecnica atual (`2160x3840@30` 4K vertical) e inspecao visual quadro a quadro por storyboards oficiais do YouTube.
3. **5 videos virais de canais 3D complementares** (Animagraffs, Jared Owen, Dr. Paulien Moyaert e SCP Realised; 12.981.354 views totais) com legendas `.en.json3` baixadas via `yt-dlp --write-auto-sub` em `/tmp/yt_subs/` (observacao tecnica: o endpoint `timedtext` do YouTube retornou HTTP 429 nas requisicoes em rajada no canal Zack D. Films, motivo pelo qual as transcricoes dos 8 classicos foram cruzadas com o acervo documental da Wiki do canal e os metadados de views/duracao validados ao vivo via `yt-dlp`).

Nota de higiene: emojis presentes em titulos originais do YouTube foram removidos nas tabelas abaixo.

#### Tabela A: 8 Classicos Mega-Virais do Zack D. Films (Metadados Live `yt-dlp` + Ritmo de Fala)

| Video (Titulo Limpo) | URL Real | Views (Live) | Duracao | Palavras | Palavras/s | WPM | Padrao de Gancho (0s a 2s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Swallowed By A Sperm Whale?! | https://www.youtube.com/shorts/EtBUE4qKoy8 | 81.416.736 | 25 s | 66 | 2,64 | 158,4 | "If you were swallowed by a sperm whale..." |
| What To Do If You Fall Through Ice? | https://www.youtube.com/shorts/Ppw2GE3fLpQ | 64.916.127 | 31 s | 86 | 2,77 | 166,5 | "If the ice starts to crack, you should..." |
| Shoot A Bullet Underwater? | https://www.youtube.com/shorts/pqt4gL1Ixzs | 46.259.252 | 29 s | 78 | 2,69 | 161,4 | "If you shoot a gun into a body of water..." |
| If You Lost Your Tongue | https://www.youtube.com/shorts/hu67zzPnegI | 31.546.676 | 25 s | 68 | 2,72 | 163,2 | "If your tongue was cut out of your mouth..." |
| Chopstick In The Brain?! | https://www.youtube.com/shorts/sL-oQcdhPxQ | 29.485.970 | 27 s | 62 | 2,30 | 137,8 | "In 2014, a toddler stuck a chopstick..." |
| Can You Survive Being Swallowed? | https://www.youtube.com/shorts/JEA7okLkn-w | 25.864.811 | 33 s | 95 | 2,88 | 172,7 | "If you were accidentally swallowed, grab..." |
| Slicing A Bullet In Half? (yikes) | https://www.youtube.com/shorts/8VUZ6JwX0j8 | 21.470.309 | 23 s | 67 | 2,91 | 174,8 | "If you shoot a gun at a sharp blade..." |
| What If You Could Float Like A Duck? | https://www.youtube.com/shorts/0ZWfIEr2xrs | 17.529.562 | 32 s | 85 | 2,66 | 159,4 | "Your torso would expand outward like..." |
| **Media / Mediana (n=8)** | **Total: 318.489.443 views** | **39.811.180** | **28,1 s / 28,0 s** | **75,9** | **2,70** | **161,8 / 162,3** | **100% abre dentro da premissa em t=0.0s** |

#### Tabela B: 12 Uploads Recentes (2026) do Zack D. Films (Metadados Live `yt-dlp` + Storyboards Inspecionados)

Todos os 12 Shorts abaixo foram publicados em **2160x3840 (4K vertical 9:16) a 30 fps**:

| Video (Titulo Limpo) | URL Real | Views (Live) | Likes | Duracao | Subgenero |
| --- | --- | ---: | ---: | ---: | --- |
| Why Revolving Doors Have Side Doors | https://www.youtube.com/shorts/8R9-se0PJmQ | 10.426.743 | 379.866 | 40 s | Engenharia / historia sombria |
| Trapped In A Car With No Brakes | https://www.youtube.com/shorts/a2nLHF3vF0k | 9.664.926 | 332.142 | 74 s | Micro-suspense POV |
| How Deflation Traps The Economy | https://www.youtube.com/shorts/YB79U9rIeqc | 6.931.832 | 246.853 | 35 s | Explicador conceitual |
| How Chainsaw Protective Pants Work | https://www.youtube.com/shorts/r0g9NiQ9W5o | 6.382.974 | 191.336 | 25 s | Mecanica / cutaway de fibras |
| How Far Could Your DNA Stretch? | https://www.youtube.com/shorts/he_E1qVOgtg | 6.186.609 | 215.700 | 31 s | Escala micro-para-cosmica |
| The Dog That Didn't Growl (murder mystery) | https://www.youtube.com/shorts/ZnwD43n3G2s | 5.822.533 | 229.066 | 60 s | Suspense / misterio |
| Why Half-Done Tasks Stay In Your Mind | https://www.youtube.com/shorts/JP9am9UYRUo | 4.868.674 | 176.783 | 32 s | Psicologia / ciencia |
| Stephen Hawking's Party For Time Travelers | https://www.youtube.com/shorts/HxXAdJ8cs58 | 3.987.358 | 191.736 | 39 s | Curiosidade historica |
| She Poisoned Her Opponent With Mercury | https://www.youtube.com/shorts/gRiP19T6UfA | 3.905.237 | 160.306 | 28 s | Caso real / crime |
| How Microwaves Work | https://www.youtube.com/shorts/eElZvNR8kuk | 3.081.149 | 158.161 | 27 s | Curiosidade / humor surreal |
| How Your Eyes Trick You Into Eating More | https://www.youtube.com/shorts/p_Sw0ZGn_rw | 2.677.339 | 93.664 | 38 s | Psicologia visual |
| How Doctors Preserve Removed Skull Bone | https://www.youtube.com/shorts/m1wfEKLD8t0 | 1.875.528 | 63.839 | 28 s | Medicina / cutaway anatomico |

Resumo estatistico dos 20 Shorts do Zack D. Films combinados (384.300.345 views):
- **Duracao media global:** 34,1 s (mediana: 31,0 s).
- **Curiosidades e explicadores puros (<= 45 s, n=18):** 23 s a 40 s (media de **30,4 s**; nos recentes de 2026, media de **32,3 s**).
- **Micro-suspense / historias narrativas (n=2):** 60 s a 74 s, provando que o algoritmo tambem recompensa retencao estendida quando ha tensao progressiva passo a passo.

#### Tabela C: 5 Videos Virais de Canais 3D Complementares (Legendas `.en.json3` via `yt-dlp`)

| Canal | Video | URL Real | Views (Live) | Duracao | Palavras | Pal/s | WPM | Estilo / Foco |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Dr. Paulien Moyaert | How Fertilization happens (3D Animation) | https://www.youtube.com/watch?v=HuWCwyRiaUI | 4.472.333 | 80 s | 176 | 2,20 | 132,0 | Medico 3D didatico e pausado |
| SCP Realised | What Happens When You See SCP-096 In Space? | https://www.youtube.com/watch?v=7FBySiRSwsg | 3.679.512 | 53 s | 46 | 0,87 | 52,1 | Suspense 3D espacial com dialogo e SFX |
| Jared Owen | A Typical Space Shuttle Mission | https://www.youtube.com/shorts/r8WOK_m8UVI | 2.344.836 | 59 s | 222 | 3,76 | 225,8 | Engenharia 3D ultradensa em ritmo acelerado |
| Animagraffs | How airliner brakes work | https://www.youtube.com/shorts/tNLV1n2-vCM | 1.269.981 | 29 s | 48 | 1,66 | 99,3 | Cutaway mecanico puro, foco visual |
| Animagraffs | How an airliner APU works | https://www.youtube.com/shorts/06ByuQugBpU | 1.214.992 | 46 s | 109 | 2,37 | 142,2 | Engenharia 3D com transparencia de fuselagem |

---

### 3.2. Como Funcionam os Primeiros 2 Segundos (Gancho Visual + Escala)

A inspecao direta dos 10 storyboards oficiais do YouTube (`EtBUE4qKoy8`, `Ppw2GE3fLpQ`, `pqt4gL1Ixzs`, `hu67zzPnegI`, `m1wfEKLD8t0`, `r0g9NiQ9W5o`, `he_E1qVOgtg`, `eElZvNR8kuk`, `a2nLHF3vF0k`, `8R9-se0PJmQ`) revela regras rigorosas nos primeiros 2 segundos:

1. **Acao ja iniciada no frame 0 (zero aquecimento):**
   - Em `hu67zzPnegI` (31,5M views), o primeiro quadro ja mostra a lamina encostada na lingua aberta.
   - Em `m1wfEKLD8t0` (1,87M views), o primeiro quadro ja exibe o segmento circular do cranio sendo erguido por pinca sobre a mesa cirurgica.
   - Em `r0g9NiQ9W5o` (6,38M views), a motosserra ja escapa em direcao a perna de calca laranja no segundo 0,5 e aciona um flash de raio-X roxo/ciano no segundo 1,5.
   - Em `pqt4gL1Ixzs` (46,2M views), o disparo na agua ocorre no segundo 0,5 e a camera ja persegue o projetil em camera lenta no segundo 1,5.
2. **Contraste de escala instantaneo:**
   - Em `EtBUE4qKoy8` (81,4M views), os quadros 1 a 3 estabelecem imediatamente a proporcao extrema entre a silhueta gigante do cachalote e o nadador minusculo em branco no oceano ciano, cortando no segundo 2,0 para dentro do tunel da garganta.
   - Em `he_E1qVOgtg` (6,18M views), o quadro 1 mostra o humano inteiro no fundo ciano, o quadro 2 projeta um esqueleto/holograma de DNA ao lado e o quadro 3 mergulha em escala microscopica na dupla helice.
3. **Alinhamento literal entre palavra e imagem (regra do "zero texto abstrato"):**
   - Nenhuma abertura usa "Ola", "Voce sabia?" ou "No video de hoje".
   - A estrutura verbal padrao nos primeiros 2 segundos e: **Premissa condicional direta** (`"If you [evento extremo/mecanismo]..."`, 6 a 10 palavras em ~2,2s) seguida no segundo 3 a 5 pela **quebra de expectativa** (`"some people think X... But..."`).

---

### 3.3. Paleta de Materiais, Iluminacao de Estudio e Fundo Infinito

A observacao direta dos frames mostra um equilibrio deliberado entre clareza didatica e apelo tatil:

| Dimensao Visual | Padrao Observado nos Virais | Parametros Praticos para Three.js (`fabrica_3d_proto`) |
| --- | --- | --- |
| **Materiais (Clay/Semi-PBR vs Realismo Pesado)** | **Semi-PBR estilizado tipo "clay/plastico macio"** domina os temas medicos e fisicos (`m1wfEKLD8t0`, `hu67zzPnegI`, `he_E1qVOgtg`): pele e orgaos tem brilho difuso limpo (sensacao de Subsurface Scattering), sem texturas fotograficas grotescas (evita gore e desmonetizacao). Metais e mecanicas (`r0g9NiQ9W5o`, `pqt4gL1Ixzs`) usam reflexo metalico nitido para contraste tatil. | Pele/organico/clay: `MeshStandardMaterial` ou `MeshPhysicalMaterial` com `roughness: 0.58-0.75`, `metalness: 0.0`, `sheen: 0.25` (ou `clearcoat: 0.1` em tecidos umidos). Metal: `metalness: 0.85`, `roughness: 0.22-0.35`. Plastico/props: `roughness: 0.35-0.50`, `metalness: 0.05`. |
| **Iluminacao de Estudio (3 Pontos + Rim Light)** | Separacao imediata entre figura e fundo. Nunca ha sombras pretas esmagadas (`luma` minima visivel ~0,20). Em cenas de estudo ou anatomia, ha sempre uma **luz principal suave superior-lateral**, **preenchimento frio** nas sombras e **rim light** destacando ombros, cabeca ou bordas do corte transversal. | 1) `DirectionalLight` (Key, intensidade `2.2`, cor `#fff6e8`, azimute ~45 graus, elevacao ~50 graus, `PCFSoftShadowMap` 2048px); 2) `HemisphereLight` (ceu `#b8dcff`, chao `#4a5568`, intensidade `0.85`) como fill sem pretos mortos; 3) `DirectionalLight` ou `SpotLight` traseira (Rim, intensidade `1.4`, cor `#9ed8ff` ou quente `#ffd29d` em cenas de suspense); 4) `PMREMGenerator` procedural com 3 paineis softbox para especular limpo. |
| **Fundo Infinito Limpo** | Tres fundos recorrentes dominam >80% dos planos didaticos: (a) **ciclorama azul/ciano suave** (`#1e64b4` a `#8ec5ea`, visto em `hu67zzPnegI`, `m1wfEKLD8t0`, `r0g9NiQ9W5o`, `he_E1qVOgtg`), (b) **piso de grade infinita branca/azul** (`pqt4gL1Ixzs` quadros 10-12) para comparacoes fisicas de laboratorio, (c) **fundo escuro/preto espacial** (`he_E1qVOgtg`, `8R9-se0PJmQ`) para escala cosmica ou virada sombria. | Shader de esfera de fundo (`BackSide`, `depthWrite: false`) interpolando `top -> mid -> horizon -> floor`, mais `FogExp2` ou `Fog` na cor do horizonte para apagar qualquer borda de chao. |
| **Hierarquia Cromatica e Overlays Didaticos** | O sujeito ou mecanismo-chave carrega **uma cor saturada dominante** contra o fundo frio (calca laranja neon em `r0g9NiQ9W5o`, jaqueta vermelha sobre gelo em `Ppw2GE3fLpQ`, acido verde-amarelo contra parede avermelhada em `EtBUE4qKoy8`). Conceitos invisiveis sao desenhados em cena: setas de pressao rosas (`m1wfEKLD8t0`), setas verdes de fluxo e cadeado dourado (`r0g9NiQ9W5o`), contorno vermelho piscante no pedal travado (`a2nLHF3vF0k`), destaque amarelo na porta giratoria (`8R9-se0PJmQ`) e contador 3D sobre o Sol (`he_E1qVOgtg`). | Usar materiais emissivos (`emissiveIntensity: 1.4-2.0`) + `UnrealBloomPass` (threshold `1.0`) exclusivamente para vetores de forca, setas 3D, zonas de perigo e HUDs numericos. |

---

### 3.4. Gramatica de Camera e Ritmo de Montagem

A combinacao da inspecao visual dos storyboards com as medicoes de `mromidev/claude-animated-shorts` e `artemnovitckii/claude-animation-skills` define a gramatica de camera ideal para 9:16:

1. **Frequencia de cortes:** **1 plano novo a cada 2 a 4 segundos** (media de 8 a 11 planos em um Short de 30 s). O corte sempre cai em uma batida de frase ou palavra-chave da narracao; o plano de maior duracao (4 a 6 s) e reservado para o mecanismo principal em corte transversal.
2. **Lei do movimento continuo (zero plano morto):** Nenhuma camera permanece estatica por mais de 4 frames. Todo plano de sustentacao aplica um micro push-in continuo (`0,15%` a `0,35%` por frame em zoom ou avanco no eixo Z) ou uma orbita lenta suave (5 a 15 graus), mantendo parallax 3D constante para o olho.
3. **Seis movimentos canonicos para implementar como presets em `fabrica_3d_proto`:**
   - **Punch-in rapido (impact beat):** transicao rapida (8 a 15 frames com curva `easeOutCubic`) aproximando 20% a 40% do alvo no instante da revelacao ou impacto.
   - **Impact shake controlado:** oscilacao de camera com inversao de sinal por frame e decaimento exponencial completo em 5 a 7 frames (usado em colisoes, disparos, travamentos).
   - **Orbita lenta (studio turntable):** rotacao suave ao redor do objeto/personagem sobre eixo Y enquanto a narracao explica o estado inicial.
   - **Corte seco + Cutaway / Raio-X:** corte direto (ou fade de opacidade do revestimento externo em 0,4 s) para visao interna em secao transversal (`hu67zzPnegI` boca/lingua, `m1wfEKLD8t0` cranio, `r0g9NiQ9W5o` engrenagem da motosserra, `Animagraffs` fuselagem). No Three.js, implementar via `renderer.localClippingEnabled = true` + plano de corte animado ou shader de transparencia Fresnel/X-ray.
   - **Bullet-tracking / macro follow-cam:** camera acoplada em offset lateral-traseiro acompanhando um projetil, fluido ou objeto em camera lenta (`pqt4gL1Ixzs`, `he_E1qVOgtg`).
   - **Dip to black curto (0,12 a 0,20 s):** reservado para a virada narrativa ("Mas a verdade e muito pior...", visto em `8R9-se0PJmQ` na mudanca do dia ensolarado para a boate escura).
4. **Geometria de enquadramento 9:16 (seguranca mobile):**
   - Com FOV vertical entre `34` e `42` graus, o angulo horizontal em 9:16 e estreito (~19 a 24 graus): evitar deslocamentos laterais amplos demais; preferir movimento ao longo do eixo de profundidade (Z) ou vertical (Y).
   - **Zona segura de enquadramento (em 1080x1920):** manter rostos e mecanismos centrais entre `y = 260 px` e `y = 1320 px` (acima da banda de legendas em `y = 1350-1520 px` e longe dos 220 px do topo e 420 px da base cobertos pela interface de YouTube Shorts / Reels / TikTok).

---

### 3.5. Ritmo de Fala, Legendas e Duracao Alvo

Sintese quantitativa dos dados medidos:

| Metrica | Zack D. Films Mega-Virais (n=8, EN) | Zack D. Films Recentes 2026 (n=12, EN) | Meta Recomendada `fabrica_3d_proto` (PT-BR) |
| --- | --- | --- | --- |
| Duracao (curiosidade / "E se...?") | 23 a 33 s (media 28,1 s) | 25 a 40 s (media 32,3 s) | **28 a 38 s** (PoC inicial: 30 s) |
| Duracao (micro-suspense narrativo) | N/A | 60 a 74 s | **40 a 55 s** (ou serie em 2 partes) |
| Cadencia de fala (WPM) | 137,8 a 174,8 WPM (media 161,8) | N/A (mesmo padrao vocal) | **145 a 165 WPM** em PT-BR (2,4 a 2,75 pal/s; palavras em PT tem ~15-20% mais silabas que EN) |
| Volume total de palavras | 62 a 95 palavras (media 75,9) | N/A | **70 a 95 palavras** (30-35 s) ou **95 a 115 palavras** (38-45 s) |
| Legendas em tela | 1 a 4 palavras por bloco, branco bold com contorno/sombra suave, terco inferior-central | Identico (observado nos 6 storyboards de 2026) | **1 a 3 palavras por bloco**, sincronizadas por timestamp de palavra, sem poluir o centro do objeto 3D |
| Resolucao / FPS de entrega | 9:16 vertical, 30 fps | 2160x3840 (4K vertical), 30 fps | **1080x1920 a 30 fps** em producao (720x1280 em rascunho rapido de validacao) |

---

## 4. Recomendacoes Arquiteturais Praticas para `fabrica_3d_proto`

Com base na mineracao de repositorios e na auditoria dos 25 videos reais, recomenda-se a seguinte arquitetura enxuta, modular e 100% reproduzivel para nossa fabrica 3D:

### 4.1. Stack Recomendado (MVP / PoC Imediata)

```text
[roteiro / beats.json]
        |
        +---> [TTS + Word Timestamps] ---> audio_final.wav + words.json
        |
        +---> [Cena Three.js Modular (HTML + ESM)]
                  - assets/*.glb (CC0 otimizados via glTF-Transform)
                  - studio_rig.js (3-point light + rim + PMREM softboxes + ciclorama)
                  - camera_grammar.js (punchIn, slowOrbit, cutaway, follow, shake)
                  - cutaway_fx.js (localClipping + X-ray Fresnel + setas emissivas)
                  - window.renderAt(t) 100% deterministico
                        |
                        v
        [render.mjs (Playwright Chromium + GL=swiftshader)]
                  - modo "stills": contact sheet QA em < 15s
                  - modo "video": PNG via stdin pipe ---> FFmpeg (libx264 CRF 17)
                        |
                        v
        [Mux final FFmpeg: video + narracao + SFX diegetico em -14 LUFS] ---> short_3d.mp4
```

### 4.2. Decisoes Arquiteturais Chave

1. **Adotar o padrao `render.mjs` + `window.renderAt(t)` (inspirado em `artemnovitckii/claude-animation-skills`), sem Remotion na PoC:**
   - Elimina 40 s de bundling webpack, evita licenca restrita do Remotion e impede vazamento de gigabytes em pastas temporarias.
   - Garante determinismo perfeito quadro a quadro mesmo sob SwiftShader em CPU (o render nunca perde sincronia com o audio, mesmo se cada frame levar 300-800 ms em CPU).
   - Inclui obrigatoriamente o comando `stills` para gerar 6 a 8 quadros-chave em segundos e validar iluminacao, enquadramento 9:16 e legibilidade antes de renderizar 900 frames.

2. **Padronizar um "Studio Rig" reutilizavel em vez de configurar luzes do zero por video:**
   - Encapsular em um modulo unico (`studio_rig.js`) tres presets prontos derivados dos virais analisados:
     * `studio_cyan`: ciclorama azul/ciano limpo + 3 pontos + rim light branco-azulado (curiosidades gerais e medicina);
     * `lab_grid`: piso com grade branca/azul + iluminacao difusa alta (comparacoes fisicas, impactos e escalas);
     * `suspense_dark`: fundo escuro profundo + key light dramatica + rim light quente/vermelho (viradas sombrias e micro-suspense).
   - Gerar reflexos via `PMREMGenerator` procedural com paineis softbox, mantendo zero dependencia de arquivos HDRI externos pesados.

3. **Pipeline de Assets `.glb` com Higiene Juridica e de Performance:**
   - **Permitidos (CC0 / MIT):** `RobotExpressive.glb` (`mrdoob/three.js`, CC0-1.0), packs **Quaternius** (Universal Base Characters + Universal Animation Library, CC0-1.0), packs **KayKit** (CC0-1.0, 75 animacoes), **Kenney** 3D kits (CC0-1.0), rigs/animacoes **Mesh2Motion** (CC0-1.0) e avatares **VRM** com `pixiv/three-vrm` (MIT).
   - **Proibidos em modelos de terceiros:** `readyplayerme/animation-library` (restrito por contrato aos avatares RPM) e `BrainStem` (Poser EULA).
   - **Pre-processamento:** todo `.glb` importado deve passar por `glTF-Transform` (`prune`, `dedup`, texturas <= 1024px) para manter o tempo de render por frame baixo no Chromium headless.
   - **Retargeting:** adotar o padrao de canonizacao de nomes de ossos (`nirholas/three-ws-retarget`) ou o esqueleto humanoide VRM para reutilizar a mesma biblioteca de gestos em varios personagens.

4. **Implementar Cortes Transversais (Cutaway / Raio-X) Nativamente no Three.js:**
   - O principal diferencial visual dos Shorts 3D de 10M a 80M views e mostrar **o que acontece por dentro**.
   - Configurar `renderer.localClippingEnabled = true` e fornecer um helper `animateCutaway(mesh, plane, t)` + material X-ray semitransparente (`transparent: true`, `opacity: 0.22`, contorno emissivo Fresnel) para revelar estruturas internas sem precisar modelar duas malhas separadas manualmente.

5. **Separar Claramente Prototipo Rapido (Three.js) vs Trilha Opcional de Alta Complexidade (Blender Headless):**
   - **Fase 1 (agora, em `fabrica_3d_proto`):** 100% Three.js + Playwright + FFmpeg. Roda imediatamente nesta VM e em GitHub Actions sem instalar Blender, com iteracao em segundos.
   - **Fase 2 (opcional, se houver GPU ou necessidade de simulacoes fisicas complexas de fluidos/tecidos):** usar Blender headless (`bpy`, seguindo `DLR-RM/BlenderProc` e `DvaitAI-tech/anim-studio`) apenas como gerador offline de assets `.glb`/alembic ou planos heroicos especificos, mantendo a composicao e a edicao automatizada no mesmo contrato `beats.json`.

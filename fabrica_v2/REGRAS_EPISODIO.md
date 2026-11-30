# Regras obrigatorias para novos episodios (ep03+)

Checklist tecnico e editorial para manter o padrao da `fabrica_v2`:

- [ ] **Voz em 1 chamada unica:** rodar `python3 fabrica_v2/engine/gerar_audio.py --ep fabrica_v2/episodios/<ep> --engine gemini --mode batch` (modelo `gemini-3.8-flash-tts`, voz `Mako`). Nunca rodar modo segmento por padrao.
- [ ] **Duracao, ritmo e formato:** alvo obrigatorio de `61s` a `65s` com `11` a `12` cenas de ritmo ultra-rapido (cortar qualquer repeticao ou barriga no meio para maximizar retencao no YouTube Shorts e manter elegibilidade de monetizacao acima de 1 minuto no TikTok), resolucao `1080x1920`, `30fps`, mixagem normalizada em `-14 LUFS` (True Peak maximo `-1.5 dBTP`).
- [ ] **Frame 0.0s no Caos:** abrir instantaneamente na cena absurda/visual acontecendo ja no segundo `0.0`, com gancho curto (maximo 2,5s) e titulo grande de impacto na tela. Proibida abertura lenta ou tela parada.
- [ ] **CTA falada de Escolha A ou B no encerramento:** o segmento final DEVE encerrar com o **Zeca** (ou o narrador) propondo 2 opcoes concretas e engracadas para o proximo video no formato: `"No proximo video voces querem ver o Zeca [Opcao 1] ou [Opcao 2]? Comenta 1, 2 ou manda sua ideia aqui embaixo."`
- [ ] **Corte seco no final (`0.25s`):** configurar `"cauda_final": 0.25` no `roteiro.json` (ou omitir para herdar o padrao `0.25s` do motor) para loop imediato sem silencio morto e sem cortar a ultima silaba.
- [ ] **Duas entregas obrigatorias:** gerar `video_final.mp4` (master de alta qualidade) e `video_leve.mp4` (mobile `< 18 MB`, `-movflags +faststart`, `1080x1920`, `30fps`, `aac 128k`).
- [ ] **Integridade do motor visual:** manter `fabrica_v2/engine/character.js` e `fabrica_v2/engine/hud.js` 100% intactos (identicos ao cofre `sandbox_opus/`).
- [ ] **Auditoria visual antes do render completo:** rodar `render.py --ep <ep> --auditoria` e inspecionar stills de todas as cenas (`--stills`) antes de disparar o render completo do MP4.
- [ ] **Higiene de repositorio:** zero emoji, zero travessao e zero meia-risca em codigo, JSON e documentacao; nunca versionar `.mp4`, `.wav`, `.mp3`, `build/`, `tts_cache/`, `sandbox_opus/` ou chaves `.env`.

## Protagonista Oficial do Canal (Regra Permanente)

- O protagonista de moletom vermelho do canal se chama **Zeca** (nome definitivo e obrigatorio para todos os episodios a partir do `ep07`).
- Todos os roteiros devem apresentar e nomear o **Zeca** naturalmente na historia e fechar com a CTA obrigatoria de Escolha A ou B definida abaixo.

## Travas Obrigatorias de Retencao e Engajamento (ep09+)

### 1. Regra do Frame 0.0s no Caos
- O episodio DEVE abrir instantaneamente na cena absurda/visual acontecendo ja no segundo `0.0` (sem abertura lenta, sem introducao calma e sem tela parada), com gancho curto e titulo grande de impacto na tela ja no quadro inicial `t = 0.0s`.
- Objetivo: derrubar a taxa de deslize nos primeiros 2 segundos e puxar a retencao acima de 75%.
- Na auditoria visual (`still` em `t = 0.0s` / `0.05s`), a acao principal, o caos visual e o titulo grande ja devem estar totalmente legiveis sem sobrepor o HUD ou as legendas.

### 2. Regra da CTA de Escolha A ou B
- Todo episodio DEVE encerrar com o **Zeca** (ou o narrador) propondo 2 opcoes concretas e engracadas para o proximo video, seguindo o formato:
  `"No proximo video voces querem ver o Zeca [Opcao 1] ou [Opcao 2]? Comenta 1, 2 ou manda sua ideia aqui embaixo."`
- Na cena final (`cta_zeca`), exibir visualmente os cards da **Opcao 1** e da **Opcao 2** lado a lado de forma limpa (acima das legendas de `y = 1440` e abaixo do HUD de `y = 282`) para multiplicar comentarios mesmo em visualizacao no mudo.

## Regra de Ganchos (Anti-Repeticao)

- **PROIBIDO** usar `"Voce! E, voce mesmo!"` ou qualquer frase fixa repetida nos primeiros 3 segundos.
- Antes de escrever qualquer episodio novo, ler obrigatoriamente o campo `hook` de todos os episodios anteriores em `fabrica_v2/episodios/*/roteiro.json` para garantir abertura 100% inedita.
- Rotacionar obrigatoriamente entre estes **5 modelos de gancho** (maximo 2,5 segundos, impacto imediato, sempre com Frame 0.0s no Caos):
  1. **Choque de numero absurdo** (ex: comeca pequeno, explode em colapso global).
  2. **No meio do caos** (acao absurda acontecendo ja no segundo 0).
  3. **Desafio de ego** (ex: "Quase ninguem passa do Dia X...").
  4. **Falsa vantagem + quebra** (ex: "Parece o sonho perfeito, ate voce...").
  5. **Contagem regressiva / aviso** (ex: "Voce tem X dias antes de...").


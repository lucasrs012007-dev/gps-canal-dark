# Regras obrigatorias para novos episodios (Fabrica Zeca v3 - ep12+)

Checklist tecnico e editorial oficial da `fabrica_v2` (padrao **Fabrica Zeca v3** calibrado para 90%+ de retencao, clareza na TV e zero erros de ritmo/layout em novos videos, mantendo retrocompatibilidade total com `ep01..ep11`):

- [ ] **Voz em 1 chamada unica + trava anti-metralhadora (`gerar_audio.py`):** rodar `python3 fabrica_v2/engine/gerar_audio.py --ep fabrica_v2/episodios/<ep> --engine gemini --mode batch` (modelo `gemini-3.8-flash-tts`, voz `Mako`). Regras rigidas da engine:
  - **Trava de `atempo`:** NUNCA acelerar (`atempo > 1.0`) se o audio apos `comprimir_pausas` ja estiver `<= 45s`. Acelerar apenas acima de `46s` e desacelerar suavemente ate `0.95` se ficar abaixo de `40s`, garantindo duracao final real entre `41s` e `46s`.
  - **Margem de ataque de `0.06s`:** preservada antes do inicio de cada palavra no `comprimir_pausas()`, no `remover_silencio_inicial_ffmpeg()` e no alinhamento de segmentos para nunca cortar silaba inicial.
  - **Timing comico:** preservar pausas de `0.16s` a `0.22s` nas trocas de segmento e `0.40s` de respiro apos a punchline do payoff antes do fecho.
  - **Silencio real no `silencio_pre`:** durante a janela de `silencio_pre` antes do payoff, mutar tanto a cama quanto qualquer SFX de transicao (`whoosh`, `whoosh_curto` e caudas de `drone`/`riser`).
  - **Cauda final segura `>= 0.22s`:** margem minima obrigatoria no final do audio para nunca cortar a ultima silaba.
- [ ] **Duracao, ritmo e formato v3:** alvo real **`41s` a `46s`** (teto rigido `<= 48s`), **`9` segmentos**, **`120` a `132` palavras faladas**, `1080x1920`, `30fps`, mixagem normalizada em `-14 LUFS` (True Peak maximo `-1.5 dBTP`).
- [ ] **Frame 0.0s no Caos:** abrir instantaneamente na cena absurda/visual acontecendo ja no segundo `0.0`, com gancho curto (maximo 2,5s) e titulo grande de impacto na tela abaixo da zona segura do HUD superior.
- [ ] **Quebra obrigatoria aos ~15s (Segundo Gancho):** proibido enfileirar 6 degraus lineares iguais (`"Nivel 1..6"`). Entre `12s` e `18s` deve entrar um efeito colateral inesperado, reviravolta ou troca de genero, seguido por montagem rapida de micro-cortes (~2s cada).
- [ ] **HUD TV-First e zona segura vertical obrigatoria:** proibido usar a regua lateral direita de `22px` (`x=1012`). Usar `HUD.drawTopBarTV` centralizado (rotulo `>= 38px`, valor `72px`, barra de 10 blocos ou 5 estrelas integradas). Qualquer alerta, tarja ou sub-placa DEVE ficar estritamente abaixo da zona segura vertical do HUD superior (`y >= 332`, `HUD.SAFE_TV.belowTopBarY`), com textos de props `>= 34px` e cards na zona segura (`x=54..900`, `y <= 880`).
- [ ] **Recursos visuais e de audio v3:** usar `window.FX` (`punchIn`, `punchCam`, `impactFrame`, `smearTrail`, `freezeFrame`, transicoes `whip_left`/`whip_up`/`zoom_through`/`impact_bw`), `opts.squash` / `Beto.squashPop`, novas expressoes (`bug_eyes`, `jaw_drop`, `dizzy`), lip-sync nas falas diretas do Zeca, `zona_suspense_seg`, `zona_payoff_seg`, `silencio_pre: 0.22` e SFX comicos (`vine_boom`, `record_scratch`, `boing`, `pop`, `sneeze`).
- [ ] **Auditoria honesta de ritmo e layout (`render.py --auditoria --estrito`):** mede APENAS eventos visuais reais (sem contar legendas), acusa qualquer sobreposicao entre HUD superior e tarjas/textos (`window.auditLayout()`), exige **maior gap visual `<= 2.0s`** e verifica que cards de enquete final fiquem visiveis por **pelo menos `2.8s`**.
- [ ] **Duas entregas obrigatorias:** gerar `video_final.mp4` (master) e `video_leve.mp4` (mobile `< 18 MB`, `-movflags +faststart`, `1080x1920`, `30fps`, `aac 128k`).
- [ ] **Higiene de repositorio:** zero emoji, zero travessao e zero meia-risca em codigo, JSON e documentacao; zero `Math.random()` ou `Date.now()`; nunca versionar `.mp4`, `.wav`, `.mp3`, `build/`, `tts_cache/`, `sandbox_opus/` ou `.env`.

## Regras Visuais e Editoriais Permanentes (Obrigatorias em Todo Video Novo)

1. **Zero redundancia tripla empilhada:** nunca repetir a mesma frase ou o mesmo valor 3 vezes empilhado na tela (HUD superior + tarja/alerta + prop/placa). Cada camada visual traz informacao complementar (ex.: HUD mostra numero/medidor, tarja mostra consequencia curta ou fica oculta quando o prop ja fala por si).
2. **Coerencia visual 100% com a narracao:** todo objeto concreto citado na fala (microfone, placa, pinca, relogio, onibus, lava, parede, etc.) precisa aparecer desenhado naquela cena exata.
3. **Props ancorados e poses coerentes:** todo prop deve estar fisicamente ancorado a mao do personagem, a cabeca ou ao cenario (nunca microfone, placa ou objeto flutuando solto no nada) e o Zeca deve usar poses dinamicas coerentes com a acao da cena.
4. **Cenas curtas (~2s) com foco unico:** composicao limpa, um sujeito ou gague principal por plano, sem excesso de objetos pequenos poluindo o quadro.
5. **Enquetes visuais finais legiveis por `2.8s` a `3.2s`:** quando o episodio usar enquete visual muda no encerramento, os cards de escolha (`1:` vs `2:`) devem permanecer legiveis por no minimo `2.8s` (alvo `2.8s` a `3.2s`, auditado por `window.auditLayout()`).

## Protagonista Oficial do Canal (Regra Permanente)

- O protagonista de moletom vermelho do canal se chama **Zeca** (nome definitivo e obrigatorio para todos os episodios).
- A engine (`character.js`, `hud.js`, `player.html`, `gerar_audio.py`, `render.py`) deve manter 100% de retrocompatibilidade com `ep01..ep11`.

## Arquitetura Padrao de 9 Segmentos (Fabrica Zeca v3: 41s a 46s)

1. `hook` (`0-3s`, ~10w): Frame 0.0s no Caos + titulo grande abaixo do HUD (`y >= 332`).
2. `regra` (`3-7s`, ~12w): premissa curta + numero/escala inicial.
3. `degrau_1` (`7-12s`, ~14w): primeira consequencia divertida e cotidiana.
4. `quebra_15s` (`12-18s`, ~16w): segundo gancho (efeito colateral bizarro / troca de genero).
5. `montagem` (`18-26s`, ~22w): 3 micro-cortes acelerados (~2s cada) com foco unico elevando o absurdo.
6. `falsa_saida` (`26-32s`, ~15w): tentativa criativa inedita do Zeca destruida imediatamente.
7. `silencio_twist` (`32-36s`, ~11w): cartela de salto temporal ou detalhe chocante + `zona_suspense_seg`.
8. `payoff` (`36-41s`, ~16w): `zona_payoff_seg` com `silencio_pre: 0.22` (silencio real sem `whoosh`), `impactFrame`, climax comico e **`0.40s` de respiro pos-punchline**.
9. `fecho_loop` (`41-45s`, `6` a `9` palavras, cauda segura `>= 0.22s`): uma das 3 formulas de final v3 (quando houver enquete visual muda, garantir visibilidade `>= 2.8s` a `3.2s`).

## 3 Formulas de Final/CTA v3 (Alto Compartilhamento + Retencao >95%)

1. **Formula 1 (Loop Semantico Perfeito + Enquete Visual Muda):** `cauda_final: 0.24`, `loop_visual: true` (`whip_up` nos ultimos 5 quadros). A ultima fala (`8` a `9` palavras, ~`3.0s`) emenda gramaticalmente na primeira palavra do `hook`, enquanto 2 mini-cards visuais mudos (`1:` vs `2:`) ficam visiveis por **`2.8s` a `3.2s`** dentro da zona segura (`x=54..900`, `y >= 332`, `y <= 880`) sem gastar voz anunciando enquete.
2. **Formula 2 (Zoeira Social de Compartilhamento):** `cauda_final: 0.24`. Punchline curta (`<= 8` palavras) mirando um amigo real (ex.: `"Manda pro seu amigo que dorme de fone!"`) com corte seco + `vine_boom` sem cortar a ultima silaba.
3. **Formula 3 (Corte Seco + Micro-Dilema de 1 Frase):** `cauda_final: 0.24`. Pergunta polarizadora instantanea (`<= 7` palavras, ex.: `"Voce apertaria o botao ou deixava quieto?"`) sem despedida institucional.

## Regra de Ganchos (Anti-Repeticao)

- **PROIBIDO** usar `"Voce! E, voce mesmo!"` ou repetir aberturas de episodios anteriores.
- Ler o campo `hook` de todos os `fabrica_v2/episodios/*/roteiro.json` antes de criar um novo episodio e rotacionar entre os 5 modelos de gancho (sempre com Frame 0.0s no Caos):
  1. Choque de numero absurdo
  2. No meio do caos
  3. Desafio de ego
  4. Falsa vantagem + quebra
  5. Contagem regressiva / aviso

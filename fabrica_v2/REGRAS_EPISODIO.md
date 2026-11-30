# Regras obrigatorias para novos episodios (Fabrica Zeca v3 - ep11+)

Checklist tecnico e editorial oficial da `fabrica_v2` (padrao **Fabrica Zeca v3** para furar 90%+ de retencao e gerar compartilhamentos mantendo retrocompatibilidade com `ep01..ep10`):

- [ ] **Voz em 1 chamada unica + ritmo deterministico:** rodar `python3 fabrica_v2/engine/gerar_audio.py --ep fabrica_v2/episodios/<ep> --engine gemini --mode batch` (modelo `gemini-3.8-flash-tts`, voz `Mako`). O motor agora comprime pausas (`pausa_max_interna: 0.09`), aplica `silencio_pre: 0.22` antes do payoff e calibra automaticamente o FFmpeg `atempo` (`1.08` a `1.16`) para cravar `duracao_alvo` com teto `<= 48s`.
- [ ] **Duracao, ritmo e formato v3:** alvo obrigatorio de **`42s` a `46s`** (teto rigido `<= 48s`), **`9` segmentos**, **`120` a `132` palavras faladas** (`2,85` a `3,05 pal/s` liquidos), `1080x1920`, `30fps`, mixagem normalizada em `-14 LUFS` (True Peak maximo `-1.5 dBTP`).
- [ ] **Frame 0.0s no Caos:** abrir instantaneamente na cena absurda/visual acontecendo ja no segundo `0.0`, com gancho curto (maximo 2,5s) e titulo grande de impacto na tela. Proibida abertura lenta ou tela parada.
- [ ] **Quebra obrigatoria aos ~15s (Segundo Gancho):** proibido enfileirar 6 degraus lineares iguais (`"Nivel 1..6"`). Entre `12s` e `18s` deve entrar um efeito colateral inesperado, reviravolta ou troca de genero, seguido por montagem rapida de micro-cortes (~2,5s cada). Proibido clonar o molde antigo `"Em panico... e jura..."` / `"Parece salvo... ate..."`.
- [ ] **Fecho curto (`<= 2.6s`, 6 a 9 palavras):** proibido discurso de CTA de 9-10s no final (37,9% assistem na TV sem teclado). Escolher uma das 3 formulas v3 abaixo.
- [ ] **HUD TV-First e zona segura mobile:** proibido usar a regua lateral direita de `22px` (`x=1012`). Usar `HUD.drawTopBarTV` centralizado (rotulo `>= 38px`, valor `72px`, barra de 10 blocos ou 5 estrelas integradas), banir textos `< 34px` em props e manter cards/enquetes na zona segura (`x=54..900`, `y <= 880`).
- [ ] **Recursos visuais e de audio v3:** usar `window.FX` (`punchIn`, `impactFrame`, `smearTrail`, `freezeFrame`, transicoes `whip_left`/`whip_up`/`zoom_through`), `opts.squash` / `Beto.squashPop`, novas expressoes (`bug_eyes`, `jaw_drop`, `dizzy`), lip-sync nas falas diretas do Zeca, `zona_suspense_seg`, `zona_payoff_seg`, `silencio_pre: 0.22` e SFX comicos (`vine_boom`, `record_scratch`, `boing`, `pop`, `sneeze`).
- [ ] **Auditoria honesta de ritmo visual:** `render.py --ep <ep> --auditoria` mede APENAS mudancas visuais reais (sem contar trocas de legenda). Todo episodio v3 deve ter **maior gap visual `<= 2.0s`** e inspecao visual de stills antes do render completo.
- [ ] **Duas entregas obrigatorias:** gerar `video_final.mp4` (master) e `video_leve.mp4` (mobile `< 18 MB`, `-movflags +faststart`, `1080x1920`, `30fps`, `aac 128k`).
- [ ] **Higiene de repositorio:** zero emoji, zero travessao e zero meia-risca em codigo, JSON e documentacao; zero `Math.random()` ou `Date.now()`; nunca versionar `.mp4`, `.wav`, `.mp3`, `build/`, `tts_cache/`, `sandbox_opus/` ou `.env`.

## Protagonista Oficial do Canal (Regra Permanente)

- O protagonista de moletom vermelho do canal se chama **Zeca** (nome definitivo e obrigatorio para todos os episodios).
- A engine (`character.js`, `hud.js`, `player.html`, `gerar_audio.py`) deve manter 100% de retrocompatibilidade com `ep01..ep10`.

## Arquitetura Padrao de 9 Segmentos (Fabrica Zeca v3: 42s a 46s)

1. `hook` (`0-3s`, ~10w): Frame 0.0s no Caos + titulo grande legivel na TV.
2. `regra` (`3-7s`, ~12w): premissa curta + numero/escala inicial.
3. `degrau_1` (`7-12s`, ~14w): primeira consequencia divertida e cotidiana.
4. `quebra_15s` (`12-18s`, ~16w): segundo gancho (efeito colateral bizarro / troca de genero).
5. `montagem` (`18-26s`, ~22w): 3 micro-cortes acelerados (~2,5s cada) elevando o absurdo.
6. `falsa_saida` (`26-32s`, ~15w): tentativa criativa inedita do Zeca destruida imediatamente.
7. `silencio_twist` (`32-36s`, ~11w): cartela de salto temporal ou detalhe chocante + `zona_suspense_seg`.
8. `payoff` (`36-42s`, ~16w): `zona_payoff_seg` com `silencio_pre: 0.22`, `impactFrame` e climax comico.
9. `fecho_loop` (`42-45s`, **6 a 9 palavras / `<= 2.6s`**): uma das 3 formulas de final v3.

## 3 Formulas de Final/CTA v3 (Alto Compartilhamento + Retencao >95%)

1. **Formula 1 (Loop Semântico Perfeito + Enquete Visual Muda):** `cauda_final: 0.08`, `loop_visual: true` (`whip_up` nos ultimos 5 quadros). A ultima fala (6 a 9 palavras) emenda gramaticalmente na primeira palavra do `hook`, enquanto 2 mini-cards visuais mudos (`1:` vs `2:`) sobem dentro da zona segura (`x=54..900`, `y <= 880`) sem gastar voz anunciando enquete.
2. **Formula 2 (Zoeira Social de Compartilhamento):** `cauda_final: 0.10`. Punchline curta (`<= 8 palavras`) mirando um amigo real (ex.: `"Manda pro seu amigo que dorme de fone!"`) com corte seco + `vine_boom`.
3. **Formula 3 (Corte Seco + Micro-Dilema de 1 Frase):** `cauda_final: 0.12`. Pergunta polarizadora instantanea (`<= 7 palavras`, ex.: `"Voce apertaria o botao ou deixava quieto?"`) sem despedida institucional.

## Regra de Ganchos (Anti-Repeticao)

- **PROIBIDO** usar `"Voce! E, voce mesmo!"` ou repetir aberturas de episodios anteriores.
- Ler o campo `hook` de todos os `fabrica_v2/episodios/*/roteiro.json` antes de criar um novo episodio e rotacionar entre os 5 modelos de gancho (sempre com Frame 0.0s no Caos):
  1. Choque de numero absurdo
  2. No meio do caos
  3. Desafio de ego
  4. Falsa vantagem + quebra
  5. Contagem regressiva / aviso

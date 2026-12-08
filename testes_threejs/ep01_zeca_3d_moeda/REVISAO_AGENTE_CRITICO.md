# Revisao Visual de Agente Critico: EP01 Zeca 3D (Moeda do Arranha-Ceu)

Comparacao lado a lado da previa 540x960 (`out/folha_comparativa_ep01_refs.png`, 12 quadros-chave) contra os 12 quadros reais de referencia em `testes_threejs/demo_01_palito_3d/refs/` e o checklist da Secao 13 de `guias-estilos/01-guia-palito-3d.md`.

## Rodada 1 -> Defeitos encontrados e corrigidos
1. **Parede lisa bege atras do Zeca (`#01`, `#06`, `#08`, `#09`, `#12`):** a base do arranha-ceu usava cor solida sem textura e a camera de rua apontava contra a parede.
   - *Correcao:* criada textura PBR `createLimestoneLobbyTextures()` com rejunte, granulacao de pedra e `bumpMap`, adicionadas janelas Art-Deco laterais em bronze e reposicionada a camera diagonal pela calcada esquerda revelando avenida, carro azul, arvores, predios de tijolo e ceu natural atras do Zeca.
2. **Moeda fora do quadro 0 (`#01`):** em `f000`, a moeda em `y=5.4` estava acima da borda superior.
   - *Correcao:* ajustada a trajetoria de abertura (`y=3.45 -> 2.75`, escala `1.55`) para que a moeda bimetalica apareca nitida no topo ja no quadro 0.
3. **Fluxo de ar cruzando o rosto da moeda e a zona da legenda (`#10`):** as fitas brancas da moeda heroi 3D passavam na frente do numero `"1"` e formavam mancha clara em `66%..78%`, e a moeda quase encostava nas bordas laterais.
   - *Correcao:* camera recuada (`rad=4.35 -> 3.95`, `look.y = rigPos.y - 0.48`), fitas reorientadas exclusivamente para os flancos esquerdo/direito em ciano translucido (`0x9ce2ff`, inicio acima de `-0.78`), deixando `"1 REAL"` e a zona morta `66%..78%` 100% livres.
4. **Fumaca poligonal grande no carro (`#05`):** esferas `detail=1` grandes cobriam o para-brisa do carro azul 1963.
   - *Correcao:* reduzidas para `detail=2`, raio `0.16..0.24`, opacidade `0.52`, e camera recuada para enquadrar o carro inteiro com a cratera no capo e a moeda quicando acima.
5. **Margem da placa no mirante (`#03`) e pes do Zeca no bone voando (`#06`):** placa `"MIRANTE / 380 METROS"` encostava na borda superior e os pes do Zeca chegavam perto de `"voando!"`.
   - *Correcao:* placa reposicionada em `y=91.55` com folga confortavel no topo (`10%..22%`), e `look.y` ajustado em `S11` mantendo os tenis do Zeca acima de `63%`.

## Rodada 2 -> Polimento final encontrado e corrigido
1. **Triangulo laranja do cone `bulletTrail` girando de lado em `#02` (`S02` contra-plongee):** o cone de rastro anexado a moeda girava com `coin.rotation` e projetava uma ponta laranja a direita do topo do arranha-ceu.
   - *Correcao:* desativado `bulletTrail` em `S01`/`S02`/`S25` (mantido exclusivamente em `S08`, onde a moeda mergulha com rotacao vertical travada) e aproximada a moeda redonda dourada para brilhar nitidamente junto a fachada e nuvens em `S02`.
2. **Estrela de peteleco grande demais em `#12` (`S22`):** reduzida a escala de `0.55..1.40` para `0.36..0.82` para transmitir com precisao o toque leve e inofensivo ("peteleco").

## Validacao da Zona Morta da Legenda (66% a 78%) e Variedade de Planos
- **Zona morta `66%..78%`:** verificada visualmente nos 12 pares da Rodada 3: nenhuma placa, letreiro ou detalhe importante cruza a faixa de `66%..78%` em nenhum plano (`"MIRANTE / 380 METROS"` fica no topo superior; moeda heroi 3D fica em `24%..48%`; tenis do Zeca ficam acima de `63%`; close dramatico apoia a legenda sobre o moletom vermelho abaixo do queixo).
- **Variedade de camera:** 25 planos distintos sem repeticao consecutiva de closes iguais, alternando contra-plongee, mirante aberto, detalhe com DoF no parapeito, mergulho aereo, acao 3/4 de carro, plano picado da calcada, plano aberto de avenida em 3 camadas, plano baixo dos joelhos tremendo, POV de queda, zoom seco 6q + speedlines brancas 15q, fusao 5q, orbita DoF na moeda heroi 3D, 4 chicotes borrados de 8q e retorno em loop invisivel.
- **Auditoria automatizada (`auditar_secao13.py`):** `ALL PASS` (43.000s exatos, 1.290 quadros, 133 palavras, 74 blocos, `RMS=-17.54 dB`, `Pico=-3.73 dB`, `PisoMin250ms=-29.25 dB`, 0 erros de higiene).

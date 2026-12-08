# Revisao Rigorosa do Agente Critico (Piloto Zeca 3D - 540x960 vs. refs/)

## Identidade Oficial do Zeca Preservada (Etapa 1)
Extraida diretamente de `fabrica_v2/engine/character.js` e `fabrica_v2/REGRAS_EPISODIO.md`:
- Protagonista canonico: **Zeca**, moletom vermelho `#E8322A` com capuz escuro `#B01E19`, bolso canguru, dois cordoes brancos `#F5F2EA` com balanco, cabelo castanho espetado de 7 pontas `#3A2416` e tenis brancos com faixa vermelha `#E8322A`.
- Fundido ao padrao `01-guia-palito-3d.md`: `PlaneGeometry` 2D com cabeca branca `#fcf9f5` com sombreamento 2D sutil, contorno preto grosso `#060501` (`2.5%` da largura da cabeca), bracos e pernas curvos assimetricos com `bodyLean`, expressoes fortes do Zeca (`smug`, `amazed`, `focus`, `panic`, `bug_eyes`, `jaw_drop`, `dizzy`) trocando a cada `0.3s-0.6s`, piscadas deterministicas de 4 quadros e sombra real projetada no chao 3D (`customDepthMaterial` + contato).

## Rodadas de Auditoria Visual Lado a Lado (`out/folha_comparativa_zeca_refs.png`)

### Rodada 1 -> Rodada 2 (5 correcoes estruturais)
1. **S07 (`#05`, Vizinha Dona Marta + frigideira 3D):** na primeira rodada, a camera mirava para `x=-3.05` deixando a Dona Marta fora da borda esquerda e o Zeca na borda direita. **Correcao:** camera recolocada em `[-5.55, 1.52, 3.85]` mirando `[-4.05, 0.96, -1.70]`, enquadrando Dona Marta com colher de pau e expressao `jaw_drop` a esquerda-centro enquanto a frigideira de ferro 3D (`LatheGeometry`) dispara no meio-direita rumo ao superima.
2. **S06 (`#04`, Detalhe Heroi 3D com DoF):** na primeira rodada a placa `SUPERIMA / 10 TESLA` cortava embaixo e depois encostava na legenda `de neodimio`. **Correcao:** camera recuada para `z = 6.15 -> 5.85` com `look.y = 0.56`, colocando o superima inteiro + polos cromados N/S + moedas/chaves + placa esmaltada unica 100% **acima** da legenda fixa em `71.6%`.
3. **S10 (`#07`, Plano aberto rua) e S18 (`#10`, Giro final loop):** na primeira rodada, o lado esquerdo do Zeca cortava na borda esquerda. **Correcao:** alvo horizontal ajustado (`look.x = -0.62` em S10 e `-0.62 -> -0.82` em S18) mantendo Zeca 100% dentro do quadro com margem confortavel e fechando exatamente no enquadramento do quadro 0 (loop invisivel).
4. **S01 (`#01`, Gancho):** recuo sutil para `z = 8.35` dando folga ao braco traseiro esquerdo do Zeca e mantendo `"Zeca liga"` limpa abaixo dos pes.
5. **Esmalte vermelho e polos cromados N/S do Superima (`textures.js`, `scene3d.js`):** reduzido ruido escuro de `bumpScale` e clareado o aco escovado dos polos `N` e `S` para leitura imediata sob luz solar natural.

## Gate Automatico (`auditar_secao13.py`)
- Audio: `21.000s` (630 quadros @ 30 fps), `RMS = -17.53 dB`, `Pico = -3.93 dB`, `PisoMin250ms = -27.55 dB (> -38 dB)`, voz natural `pt-BR-AntonioNeural` em `+6%` (`atempo = 1.0093` + EQ anti-metalico).
- Roteiro e legendas: `61` palavras (`55..65`), `36` blocos (max 3 palavras/bloco, sem caixa alta), loop invisivel ativo.
- Planos: `18` planos alternando `4` tipos de transicao (`corte_seco`, `chicote` de 8q, `zoom_seco` de 6q + speedlines, `fusao` de 5q).
- Status: pronto para aprovacao visual humana antes do render final em `1080x1920`.

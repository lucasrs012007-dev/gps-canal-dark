# Revisao Rigorosa do Agente Critico (Secao 13 de 01-guia-palito-3d.md)

## Rodada 1: Inspecao das folhas de contato 540x960 (v1)
Foram geradas duas folhas de contato no primeiro render 540x960: 2 quadros por segundo (20 quadros) e quadros em volta de cada corte/transicao (30 quadros). Defeitos encontrados e corrigidos antes do render final 1080x1920:

1. **S1 (f000..f018) - Boneco fora de quadro no gancho:** a camera inicial de S1 deixava o Construtor fora da borda esquerda e, apos o primeiro ajuste, o Cidadao bloqueava o Construtor. **Correcao:** posicoes separadas na calcada (`builder` em `x=-4.65, z=1.65`; `citizen` em `x=-6.25, z=2.25`) e camera S1 em `(-5.45, 1.66, 5.45)` enquadrando o Construtor com marreta 2D a esquerda (cabeca ~33% da largura) e a Nutty Narrows Bridge 3D no quadrante superior direito.
2. **Placa `LONGVIEW 1963` (S5/S6/S7):** o poste vertical atravessava a frente da tabua cortando letras (`LON|VIEW`, `1|3`) e aparecia colado atras da cabeca no close S7. **Correcao:** tabua deslocada a frente do poste (`z=+0.12`, poste termina em `y=2.05` atras da tabua) e camera do close S7 reposicionada a esquerda (`-6.95, 1.64, 4.70`) olhando para `+X/-Z`, deixando fundo limpo de ceu/arvores desfocadas.
3. **Objeto Heroi 3D (S2 e S11):** a placa `NUTTY NARROWS 1963` sobre o deck ocultava o esquilo 3D e cortava nas bordas laterais, e depois encostava na legenda de 71,6%. **Correcao:** placa compactada (`1.24 x 0.30`) e pendurada **sob** a passarela com suportes de aluminio, liberando 100% do esquilo 3D em cima da ponte; alvo vertical da camera ajustado (`look.y = 2.92` em S2 e `2.86` em S11) para manter ponte e placa acima da faixa de legenda de 71,6%.
4. **Chicotes S3 (f060) e S8 (f200):** o primeiro quadro de S3 apontava para ceu vazio com borrao fraco e o primeiro quadro de S8 parecia estatico. **Correcao:** trajeto continuo direto do alvo de S2 para S4 e borrao direcional forte desde o primeiro quadro (`blurAmt = 0.048 + 0.052 * sin(k * PI)`), mantendo exatamente 8 quadros por chicote.
5. **Repeticao de enquadramento S5 vs S6:** os dois planos medios pareciam um unico plano longo (2,47s). **Correcao:** S5 virou plano medio solo do Construtor + placa `LONGVIEW 1963`, e S6 virou plano medio de dois personagens (Cidadao + placa + Construtor) de outro angulo.
6. **Sombra no chao 3D e atuacao dos bonecos:** sombra da luz direcional estava suave demais por causa de `HemisphereLight` alto (`1.15`). **Correcao:** `HemisphereLight` ajustado para `0.78`, sol angulado `(14, 15, 11)` e sombra de contato macia acoplada aos pes somando a sombra real do `customDepthMaterial`; inclinacao dinamica de tronco (`bodyLean`) adicionada nas poses.
7. **S7 Close no rosto:** boné vermelho do Construtor aparecia atras da orelha do Cidadao. **Correcao:** com a separacao lateral dos personagens e camera em `(-6.95, 1.64, 4.70)`, o Construtor ficou 100% fora de quadro e a cabeca do Cidadao fechou em ~63% da largura do quadro (faixa 61% a 64% da Secao 3).
8. **Legenda (Secao 8):** fonte aumentada de 73px para 76px (em 1080p) com contorno `#060501` de ~0,65% para cada lado e linha de base fixa em `71,6%`.

## Rodada 2: Verificacao item a item do Checklist da Secao 13 (Render Final 1080x1920)
- [x] **1080 x 1920, 30 fps, duracao exata:** `1080x1920`, `30/1 fps`, `300` quadros, `10.000s` (verificado via `ffprobe`).
- [x] **Cabeca branca, maior que o tronco, contorno 2,2% a 2,5%:** `#fcf9f5`, tronco = 80% da largura da cabeca, contorno `#060501` = 2,4% da largura da cabeca.
- [x] **Bracos e pernas em fio preto, mao em bola:** fio preto curvo com bola preta, dedo apontando em `point_up` e marreta 2D na mao do Construtor.
- [x] **Boneco de frente para a camera em todo plano, com sombra no cenario:** billboard continuo em eixo Y (`faceCamera`) + sombra real (`customDepthMaterial`) + sombra de contato no chao 3D.
- [x] **Nenhuma corda, grade ou objeto passando na frente do rosto:** conferido nos 50 quadros das folhas de contato finais 1080p.
- [x] **Cenario com perto, meio e longe, e textura em toda superficie grande:** calcada/banco/arbustos (perto), avenida/arvores/carro/ponte (meio), predios/morros/ceu com nuvens (longe), todos com `CanvasTexture` pintada.
- [x] **Um objeto heroi em 3D em detalhe com fundo desfocado:** Nutty Narrows Bridge (torres de aluminio, cabos em catenaria, passarela de mangueira de incendio, placa e esquilo 3D) em S2 e S11 com shader GLSL de desfoque por profundidade (DoF).
- [x] **Mudanca visual a cada 0,7 a 1,7 s e >= 3 tipos de troca de plano:** maior plano no gancho = `1,43s`; 4 tipos de troca presentes (corte seco, chicote borrado, zoom seco com speedlines, fusao curta de 5 quadros).
- [x] **Chicote com 3 a 12 quadros de borrao:** exatamente `8` quadros em S3 e `8` quadros em S8.
- [x] **Legenda de 1 a 3 palavras, branca com contorno preto, base a 71,6%:** Poppins Bold 76px (max 2 palavras/bloco), sem caixa alta, linha de base fixa em `71,6%`.
- [x] **Legenda troca no tempo da palavra falada:** 19 blocos sincronizados via `WordBoundary` do Edge TTS alinhado ao audio final.
- [x] **Primeira frase e uma acao:** `"Ele pendurou uma ponte minúscula sobre a avenida."`
- [x] **Fatos conferidos com fonte guardada:** 4 fontes salvas em `roteiro.json` e `FONTE_FATO.md` (DAHP/NRHP, City of Longview, Wikipedia, Atlas Obscura).
- [x] **Musica ou ambiente por baixo da voz do comeco ao fim:** `RMS = -17.51 dB`, `Pico = -3.94 dB`, `Piso minimo (250ms) = -27.86 dB` (sempre acima de `-38 dB`).

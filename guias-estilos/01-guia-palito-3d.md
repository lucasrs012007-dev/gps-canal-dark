# Guia de estilo: boneco palito 2D em cenário 3D

Guia para um modelo de IA (ou para você) fazer um vídeo curto vertical neste estilo, todo em código. Os números vieram da leitura quadro a quadro, a 30 quadros por segundo, dos primeiros 10 a 15 segundos de dois Shorts do canal Ricks Clips (um numa sala do trono, um num parque de montanha-russa). O que se copia é o estilo. A história, os personagens e as falas são seus.

## 1. O estilo em cinco linhas

1. Personagens desenhados em 2D, chapados, com cabeça de bola branca enorme e contorno preto grosso.
2. Cenário em 3D de verdade, com textura pintada, luz, sombra e profundidade.
3. Câmera de cinema: plano médio, detalhe com fundo desfocado, plano aberto, close, e a câmera quase nunca troca de plano do mesmo jeito duas vezes seguidas.
4. Legenda pequena e grossa, branca com contorno preto, de uma a três palavras por vez, sempre no mesmo lugar.
5. Narração rápida em terceira pessoa, que começa por uma ação estranha ("Ele fez tal coisa") e só depois explica.

## 2. Técnica e stack

- Three.js para o cenário 3D. Uma página HTML com um canvas WebGL de 1080 x 1920.
- Cada personagem é um plano (PlaneGeometry) com uma textura de canvas 2D. O desenho do boneco é refeito no canvas a cada quadro (olhos, boca, braços), e o plano gira no eixo vertical para ficar sempre de frente para a câmera.
- O plano do personagem usa corte por alfa (alphaTest) para o contorno ficar limpo, e projeta sombra no cenário com um material de profundidade que usa a mesma textura.
- Objetos que a história precisa mostrar de perto são 3D (no canal: a cabeça de dragão, o vagão). O que o boneco segura na mão é 2D, desenhado junto com ele (no canal: a carteira, a marreta).
- Um passe de pós-processamento em shader: desfoque por profundidade, borrão de movimento, cor e vinheta.
- O estado de cada quadro é função só do tempo: sem Math.random sem semente, sem Date.now. Assim o vídeo sai igual toda vez e dá para pedir qualquer quadro.
- Render quadro a quadro para MP4, 30 quadros por segundo.

## 3. Personagens

Proporções medidas num boneco de corpo inteiro:

| Parte | Medida |
|---|---|
| Cabeça | 27% da altura do boneco. Bola levemente mais larga que alta |
| Tronco | 32% da altura. Forma de pílula ou ovo, cerca de 75% a 85% da largura da cabeça |
| Pernas | 40% da altura. Duas linhas pretas finas e retas, com um pé oval pequeno |
| Contorno | Preto quase puro (#060501), com 2,2% a 2,5% da largura da cabeça |
| Olhos | Dois ovais pretos, cada um com 6% a 10% da largura da cabeça, afastados 27% da largura da cabeça |

- Cabeça: branca (#fcf9f5), sem pescoço, encaixada por cima do tronco. Em cena interna leva um sombreado muito leve de um lado. Em cena externa é branca chapada.
- Rosto: só o necessário. Sobrancelhas em traço curto, olhos, boca. Estados que aparecem: olho de ponto, olho de anel com pupila (susto), olho fechado em arco (riso), pálpebra reta (tédio, raiva), boca em linha, boca aberta oval, sorriso com dentes. Gota de suor azul na testa quando dá errado.
- Braços: fio preto curvo, da grossura do contorno, com a mão em bola preta. Um dedo aponta quando precisa.
- Roupa: é o que diferencia um personagem do outro. Cores chapadas com contorno preto e dois ou três detalhes (faixa, botão, gola). Chapéu ou cabelo por cima da cabeça, também com contorno.
- Atuação: o boneco troca de pose ou de expressão a cada 0,3 a 0,6 segundo. Pisca em 4 a 5 quadros. A cabeça balança de leve.
- Tamanho na tela: no plano médio a cabeça ocupa cerca de 32% da largura do quadro. No close, 61% a 64%. No plano aberto com vários bonecos, cerca de 16% cada.

## 4. Cenários

- 3D completo, com chão, fundo e objetos em camadas. Tem sempre algo perto, algo no meio e algo longe, para a câmera ter paralaxe.
- Superfícies com textura pintada: pedra com manchas, madeira com veio, tecido com padrão. Nada de cor lisa em área grande.
- Um objeto herói por cena, mais detalhado que o resto, que é o assunto da história.
- Ao ar livre: céu azul forte em degradê, nuvens brancas pequenas de contorno nítido, grama saturada, neblina leve no horizonte.
- Interno: paredes com padrão, tapete, cortina, pontos de luz quente (fogo, vela, luminária).
- O personagem pisa no chão do cenário e projeta sombra nele. É isso que cola o 2D no 3D.

## 5. Câmera

Lente em torno de 40 a 45 graus de campo vertical no plano médio, 28 a 36 no detalhe e no close. Planos lidos nos primeiros 10 segundos de um dos vídeos:

| Quadros | Duração | Plano | Câmera |
|---|---|---|---|
| 0 a 21 | 0,73 s | Médio: boneco à esquerda, objeto à direita | Parada. Nos 3 últimos quadros, dispara para a frente |
| 24 a 59 | 1,2 s | Detalhe do objeto, fundo muito desfocado | Chega em 6 quadros e segue empurrando devagar |
| 60 a 71 | 0,4 s | Chicote | Sobe girando 12 quadros, tudo borrado |
| 72 a 91 | 0,67 s | Aberto: quem está ouvindo | Parada |
| 92 a 141 | 1,67 s | Médio de novo (corte seco) | Parada. O boneco atua: pisca, arregala o olho, fala |
| 142 a 157 | 0,5 s | Close no rosto | Zoom seco em 6 quadros, com riscos brancos de velocidade por 15 quadros |
| 158 a 167 | 0,33 s | Chicote lateral | 10 quadros borrados |
| 168 a 189 | 0,73 s | Médio do segundo personagem | Parada |
| 190 a 222 | 1,1 s | Aberto | Recua em 14 quadros e para |
| 223 a 227 | 0,17 s | Fusão de 5 quadros | Entra no plano de explicação |
| 228 a 400 | 5,7 s | Giro lento em volta do objeto herói | Um movimento só, enquanto a narração explica |

Regras que saem daí:

1. Algo muda na imagem a cada 0,7 a 1,7 segundo no gancho. Depois do gancho, cabe um movimento longo de 5 a 6 segundos para explicar.
2. Quatro jeitos de trocar de plano, alternados: corte seco, chicote (3 a 12 quadros de borrão), zoom seco (6 quadros) e fusão curta (5 quadros).
3. No plano parado a câmera fica parada de verdade. Quem se mexe é o boneco.
4. Entrada de plano com freio: a câmera chega rápido e desacelera em 5 a 6 quadros.
5. No outro vídeo o começo é um plano contínuo: ação no médio (0,87 s), recuo de 20 quadros até o plano aberto, espera, fusão de 5 quadros, sobrevoo de 1,4 s que pousa no boneco, espera, e avanço de 19 quadros até o close.
6. Desfoque de profundidade: forte no detalhe, leve no médio, nenhum no aberto.

## 6. Luz

- Uma luz principal direcional que faz sombra, mais uma luz de ambiente de céu e chão para não ter preto fechado.
- Ao ar livre: sol alto, sombra curta e macia, cores saturadas.
- Interno: luz quente vinda de baixo e do lado (fogo, vela), ambiente frio arroxeado, e vinheta nas bordas.
- O boneco quase não escurece com a luz: a cabeça continua branca em qualquer cena. Use o material do plano com emissão alta e pouca resposta à luz.

## 7. Cores medidas

| Onde | Cor |
|---|---|
| Céu, topo | #144bb4 a #2661b9 |
| Céu, meio | #2f7cd7 a #3f91dd |
| Grama | #53a567 |
| Morro ao fundo | #61ab85 |
| Madeira clara | #d6c8ab |
| Cabeça | #fcf9f5 |
| Contorno | #060501 |
| Boné vermelho | #d8364b |
| Macacão azul | #628dc0 |
| Vermelho do trono | #b44245 |
| Tapete azul-marinho | #1c2544 |
| Pedra da parede | #aa8a88 |
| Bronze cinza | #747482 |
| Manto escuro | #2e214a |

Regra: uma cor quente forte e uma cor fria forte por cena, e o branco da cabeça como o ponto mais claro do quadro.

## 8. Legenda

- Fonte sem serifa, redonda e grossa (peso 700 a 800). Poppins Bold serve.
- Branca, com contorno preto de cerca de 0,6% da largura do quadro para cada lado e uma sombra macia embaixo.
- Tamanho: a altura da letra alta ("b", "l") é 4,9% da largura do quadro. Em 1080 de largura, fonte de 70 a 76 px.
- Posição: centralizada, com a linha de base a 71,6% da altura. Nunca sai do lugar.
- Uma a três palavras por bloco. 27 blocos nos primeiros 10 segundos. Cada bloco fica de 4 a 20 quadros (0,13 a 0,67 s).
- Troca seca, no tempo da palavra falada. Sem animação de entrada.
- Texto como na frase, com a pontuação. Nada de caixa alta.

## 9. Ritmo

| Medida | Valor |
|---|---|
| Quadros por segundo | 30 |
| Palavras faladas nos primeiros 10 s | 34 (cerca de 200 por minuto, em inglês) |
| Blocos de legenda em 10 s | 27 |
| Planos nos primeiros 10 s | 9 |
| Plano mais curto | 0,5 s |
| Plano parado mais longo no gancho | 1,67 s |
| Movimento de explicação | 5,7 s |
| Duração do Short inteiro | 63 a 65 s |

## 10. Roteiro

1. Gancho, 0 a 2 s: "Ele" faz uma coisa estranha, mostrada em ação. Sem nome, sem data, sem contexto.
2. Reação, 2 a 5 s: alguém duvida, ri ou se assusta.
3. Virada para a explicação, entre 2 e 7 s: uma frase curta que abre o contexto ("Sabe por quê?"). Aqui entram lugar, época e o problema.
4. Explicação com o objeto herói na tela, em movimento longo de câmera.
5. Frases curtas, uma ideia por frase, terceira pessoa. Todo fato dito é verdadeiro e conferido antes.

Para um teste de 10 segundos: gancho, lugar e ano, o problema, a solução. Entre 25 e 30 palavras.

## 11. Som

- Narração contínua, sem pausa longa.
- Uma cama de música e ambiente por baixo o tempo todo: nos primeiros 15 segundos o áudio nunca cai abaixo de -38 dB. Volume médio em torno de -17 dB, pico em -2,5 dB.
- Um efeito curto em cada troca de plano com movimento (chicote, zoom) e em cada ação do boneco.

## 12. Como produzir

1. Baixe dois ou três vídeos de referência e leia os primeiros 10 a 15 segundos quadro a quadro, em folhas de contato.
2. Escreva a narração, grave e meça o tempo de cada palavra.
3. Monte a lista de planos em quadros, com os cortes em cima das palavras.
4. Construa o cenário, depois os bonecos, depois a câmera, depois o pós.
5. Renderize, faça uma folha com 2 quadros por segundo e todos os quadros em volta de cada corte, e compare lado a lado com a referência.
6. Escreva o que está errado e corrija com um pedido curto. Duas a quatro voltas.

## 13. Checklist

- [ ] 1080 x 1920, 30 quadros por segundo, duração exata.
- [ ] Cabeça branca, maior que o tronco, contorno preto de 2,2% a 2,5% da largura dela.
- [ ] Braços e pernas em fio preto, mão em bola.
- [ ] Boneco de frente para a câmera em todo plano, com sombra no cenário.
- [ ] Nenhuma corda, grade ou objeto passando na frente do rosto.
- [ ] Cenário com perto, meio e longe, e textura em toda superfície grande.
- [ ] Um objeto herói em 3D, mostrado em detalhe com o fundo desfocado.
- [ ] Algo muda na imagem a cada 0,7 a 1,7 s. Pelo menos três tipos de troca de plano.
- [ ] Chicote com no máximo 3 a 12 quadros de borrão.
- [ ] Legenda de 1 a 3 palavras, branca com contorno preto, base a 71,6% da altura.
- [ ] Legenda troca no tempo da palavra falada.
- [ ] Primeira frase é uma ação, não uma apresentação.
- [ ] Fatos conferidos, com a fonte guardada.
- [ ] Música ou ambiente por baixo da voz do começo ao fim.

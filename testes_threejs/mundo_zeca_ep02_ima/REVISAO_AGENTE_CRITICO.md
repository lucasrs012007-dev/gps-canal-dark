# Revisao Visual Agente Critico - Mundo do Zeca Ep 2 (Poderes do Superima - 10 Tesla)

Comparacao sistematica em **540x960** (`out/folha_comparativa_mundo_zeca_ep02.png`, 12 pares lado a lado contra os quadros reais de `testes_threejs/demo_01_palito_3d/refs/` + verificacao de loop invisivel `f0000` vs `f0550`).

## Rodada 1 (Diagnostico Brutal e Correcoes Aplicadas)

Inspecao visual quadro a quadro de todos os 13 quadros renderizados na Rodada 1 (`f0000`, `f0070`, `f0128`, `f0187`, `f0231`, `f0260`, `f0300`, `f0341`, `f0366`, `f0412`, `f0443`, `f0474`, `f0550`) revelou **10 defeitos reais**:

1. **Arcos magneticos 2D saindo do rosto/olhos do Zeca (`f0000`, `f0231`, `f0260`, `f0443`, `f0474`)**: `zY + 1.48` coincidia com o centro da cabeca do personagem no `PlaneGeometry` (`planeH = 2.58m`), criando "raios laser dos olhos". **Correcao**: implementada resolucao de ancoras em espaco local do billboard (`zeca.mesh.localToWorld`) apos `faceCamera(camera)` (`zeca_left_hand`, `zeca_right_hand`, `zeca_point_hand`, `zeca_panic_left`, `zeca_panic_right`), garantindo que todo arco magnetico saia exatamente das maos do Zeca.
2. **Dona Marta bloqueada pela frigideira e talheres (`f0128`, S04)**: os objetos passavam diretamente na linha de visada sobre o rosto da personagem. **Correcao**: deslocada a trajetoria de saida para o terco direito da sacada, deixando Dona Marta 100% visivel a esquerda com placa `"3o ANDAR / APTO 301"` inteira e frigideira + talheres lancando ao lado dela.
3. **Frigideira invadindo a zona da legenda em S05 + talheres escuros (`f0187`)**: frigideira estacionada aparecia atras de `"saem atras"` e o cromo com `metalness: 0.88` refletia cinza escuro. **Correcao**: ocultada a frigideira no plano exclusivo do enxame de talheres, clareado o aco inox (`color: 0xffffff`, `emissive: 0x6f8198`, `metalness: 0.50`) e enquadrado o enxame inteiro na metade superior da tela.
4. **Portao de ferro e carro azul fora do quadro em S06 (`f0231`)**: camera apontava entre os dois elementos sem mostrar nenhum deles direito. **Correcao**: reposicionada a camera (`fov: 54`), Zeca e carro azul para mostrar portao de ferro entortando a esquerda, Zeca no centro com arcos saindo das duas maos e carro azul deslizando a direita no mesmo plano.
5. **Fumaca de pneu parecendo bolas brancas low-poly (`f0260`, `f0443`, `f0474`)**: icosaedros opacos brancos pareciam pedras presas nas rodas. **Correcao**: substituidos por nuvens sutis translucidas e achatadas rente ao asfalto (`opacity: 0.30`, `depthWrite: false`, escala vertical achatada).
6. **Lixeira metalica escura e grande demais na borda em S09 (`f0300`)**: tampava parcialmente a placa `"PORTARIA / SEU ANTONIO"` e os pes do porteiro encostavam na legenda. **Correcao**: clareado o metal galvanizado da lixeira, ajustada escala (`0.82`) e trajetoria limpa no fundo medio-direito, e abaixado `look.y` para manter os pes do Seu Antonio acima de `"nem pisca."`.
7. **Moeda "1 REAL" cortada em S11 (`f0366`) e estourada branca / rotacionada 90 graus em S12 (`f0412`)**: reflexo especular direto do sol estourava o centro prateado e a moeda tocava `"aura no"`. **Correcao**: reduzido `metalness: 0.24` e `roughness: 0.50` nas faces da moeda, ajustada orientacao `Ry = +PI/2` deixando `"1 REAL"` perfeitamente em pe e legivel, com a moeda 100% inteira dentro de S11 e 100% acima da legenda em S12.
8. **Placa `"EDIFICIO DO ZECA"` encostando na marquise em S01 (`f0000`) e poste na borda em S14 (`f0443`)**: **Correcao**: elevada `bldgSign.position.y` para `4.76` (liberando `"PREDIO No 42"` 100% acima da marquise), afastada `F0_CAM_POS` para manter pes do Zeca bem acima de `"E se"`, e ajustada `chaosAllCam` em S14 para eliminar o poste na margem esquerda.
9. **Aglomeracao de props sobre a cabeca do Zeca em S14 (`f0443`)**: **Correcao**: separados espacialmente frigideira (topo esquerdo), moeda `"1 REAL"` (centro), talheres prateados e lixeira galvanizada (topo direito) e carro azul (direita inferior).
10. **Pes do Zeca cruzando a legenda na quebra da 4a parede (`f0474`, S15)**: **Correcao**: rebaixado `look.y` para `0.72` elevando o Zeca na composicao, deixando os tenis inteiramente acima de `"sabe desligar."`.

## Rodada 2 (Validacao Visual Final - 12/12 Aprovados)

Re-renderizada a folha comparativa `out/folha_comparativa_mundo_zeca_ep02.png` (1414x3972, 12 pares) e inspecionados todos os quadros individuais em 540x960:

- **#01 S01 (`f0000`) + Loop (`f0550`)**: APROVADO. Placa `"EDIFICIO DO ZECA / PREDIO No 42"` e `"PORTARIA / SEU ANTONIO"` 100% inteiras, frigideira com ovo frito voando no topo, arcos magneticos 2D limpos saindo das duas maos do Zeca, pes acima de `"E se"`. `f0550` fecha pixel a pixel identico ao `f0000`.
- **#02 S02 (`f0070`)**: APROVADO. Frigideira de alto contraste com aro cromado e ovo frito no terco superior, DoF limpo no fundo, arcos 2D desviados da legenda `"de dez Tesla?"`.
- **#03 S04 (`f0128`)**: APROVADO. `"3o ANDAR / APTO 301"` nitida no topo, Dona Marta furiosa 100% desobstruida, frigideira + talheres disparando no terco direito.
- **#04 S05 (`f0187`)**: APROVADO. Talheres 3D prateados brilhantes voando em formacao com DoF e arcos 2D limpos acima de `"saem atras"`.
- **#05 S06 (`f0231`)**: APROVADO. Portao de ferro com pontas douradas entortando a esquerda, Zeca no centro puxando dos dois lados pelas maos e carro azul deslizando com fumacinha rente ao chao a direita.
- **#06 S07 (`f0260`)**: APROVADO. Carro azul inteiro deslizando na rua, Zeca rindo a esquerda, talheres prateados e frigideira voando acima, legenda limpa.
- **#07 S09 (`f0300`)**: APROVADO. `"PORTARIA / SEU ANTONIO"` 100% inteira, Seu Antonio impassivel tomando cafe (nem pisca), lixeira metalica galvanizada + garfo voando limpos atras dele, pes acima de `"nem pisca."`.
- **#08 S10 (`f0341`)**: APROVADO. `"MIRANTE / TOPO DO PREDIO"` inteira, turista em choque, moeda dourada caindo sobre o guarda-corpo, pes acima de `"ainda para"`.
- **#09 S11 (`f0366`)**: APROVADO. Close dramatico com ~30% de respiro de ceu/morro acima do cabelo espetado, oculos escuros, speedlines brancos radiais e moeda `"1 REAL"` 100% inteira e em pe ao lado do dedo do Zeca.
- **#10 S12 (`f0412`)**: APROVADO. Macro DoF limpo da moeda `"1 REAL"` em pe, gravacao super nitida sem estouro branco, ZERO tubo/caixa translucida 3D, posicionada acima de `"aura no"`.
- **#11 S14 (`f0443`)**: APROVADO. Caos total sem poste na margem esquerda, placa do predio inteira, todos os objetos espalhados e legiveis convergindo para o Zeca.
- **#12 S15 (`f0474`)**: APROVADO. Quebra da 4a parede expressiva com Zeca arregalando os olhos direto para a camera, tenis limpos acima de `"sabe desligar."`, arcos saindo das maos e carro azul + frigideira + garfo atras dele.

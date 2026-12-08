# Revisao de Agente Critico: Mundo do Zeca Ep 1 ("E se voce morasse no predio do Zeca?")

Auditoria visual em 3 rodadas comparando `out/folha_comparativa_mundo_zeca_ep01.png` (540x960, 12 quadros-chave) lado a lado contra os 12 quadros reais de referencia em `testes_threejs/demo_01_palito_3d/refs/` e `guias-estilos/01-guia-palito-3d.md`.

## Rodada 1 -> Correcoes aplicadas na Rodada 2
1. **Placa de entrada e porta escura (`#01` e `#12`):** na Rodada 1, `"EDIFICIO DO ZECA"` ficava cortada acima da borda superior em `S01` e a porta de vidro escura dominava o fundo em `S01` e `S22`.
   - *Correcao:* `F0_CAM_POS` recuada e aberta em diagonal 3/4 (`[4.45, 2.02, 4.10]`, `fov=50`), `warmLobbyMat` clareado com reflexo diurno e `S22` (CTA) reposicionada em diagonal ensolarada com rua, arvores, colina e ceu azul atras do Zeca.
2. **Poste cruzando a fachada (`#02`):** o poste curvo passava na frente da fachada em `S02`.
   - *Correcao:* camera `S02` elevada e deslocada lateralmente (`[10.4, 4.4, 8.8] -> [9.8, 5.4, 7.2]`), deixando a fachada completa e a sacada da Dona Marta limpas.
3. **Placas superiores cortadas (`#03`, `#05`, `#06`):** `"3o ANDAR"`, `"PORTARIA / SEU ANTONIO"` e `"MIRANTE / TOPO DO PREDIO"` tocavam bordas em `S04`, `S07` e `S10`.
   - *Correcao:* `martaSign` ajustada para `y=13.38`, cameras `S04`, `S07` e `S10` recuadas com folga superior.
4. **Legibilidade de props 3D (`#07`, `#08`, `#10`, `#11`):**
   - Moeda em `S11` inclinada mais frontalmente (`rotation.x = 1.05`) exibindo `"1 REAL"` nitido, sem nenhum tubo ou cone translucido.
   - Casca de banana 3D movida para `z=1.55` em `S13` e voando lateralmente em `S17` (`scale=0.88`), mantendo a zona morta `66%..78%` limpa.
   - Oculos escuros 3D em `S18` receberam textura pintada reflexiva nas lentes + aro/ponte cromados e angulo 3/4 legivel.

## Rodada 2 -> Ajustes finos na Rodada 3 (12/12 limpos)
1. **Placa do mirante (`#06`):** `"TOPO DO PREDIO"` ainda raspava a borda esquerda; `miranteSign.position.z` deslocado para `0.75`, centralizando `"MIRANTE / TOPO DO PREDIO"` com margem completa nos dois lados.
2. **Margem lateral dos oculos 3D (`#11`):** camera `S18` recuada de `gp.z + 2.65` para `gp.z + 3.85`, deixando toda a armacao e hastes dos oculos flutuando dentro do quadro com folga lateral e bokeh suave.

## Checklist de correcoes obrigatorias herdadas do EP01
- **Zero tubos, cones ou caixas solidas translucidas ao redor de objetos:** conferido em `scene3d.js` e visualmente nos pares `#04`, `#07`, `#10` e `#11`.
- **Alta escala e alto contraste de props pequenos:** moeda dourada, frigideira de ferro fundido com aro prateado + ovo frito + cabo de madeira, casca de banana amarela e oculos escuros 3D com lentes reflexivas conferidos nos planos abertos e detalhes DoF.
- **Close dramatico com speedlines (`#09`, `S15`):** cabelo espetado do Zeca com amplo respiro de ceu/colina acima das pontas (nunca colado na borda superior) e legenda limpa sobre o moletom abaixo do queixo.
- **Zona morta `66%..78%` e variedade de planos:** legenda fixa em `71.6%` sem colisoes; 25 planos variando escala e angulo sem 2-3 closes seguidos no mesmo enquadramento; loop invisivel de `S25` fechando exatamente no quadro `0` na porta do predio.

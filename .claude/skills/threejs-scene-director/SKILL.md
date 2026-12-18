---
name: threejs-scene-director
description: Use ao montar ou ajustar cena Three.js de episódio do canal E Se Você? (molde EP04/Ricks, 2D contorno grosso sobre 3D claro) — iluminação padrão, câmera viva por beat, partículas leves, corte transversal didático, regras de eixo Z, olhar e contato de mãos em props. Não usar pra roteiro, tema ou troca de motor.
---

# Three.js Scene Director — molde EP04/Ricks

Objetivo: cena por beat com acabamento @dimensao.3d.02 dentro do molde.
Spec fechada (roteiro/beats aprovados) antes de codar. Teto: 3 rodadas/demo.

## Preset de luz (padrão, não reinventar por cena)

- Key: `DirectionalLight` com sombra suave, ângulo consistente entre cenas.
- Fill: `HemisphereLight` (céu claro / chão quente) pra manter 3D claro.
- Rim: luz de contorno atrás do personagem pra separar do fundo.
- Sombra de contato no chão sob cada personagem (blob ou shadow map leve).
- Materiais cel/toon com contorno grosso 2D; fundo claro, nunca escuro
  a ponto de engolir balão/legenda.

## Câmera viva

- Corte a cada 2–3s acompanhando o beat; nada de teatro frontal estático.
- Ângulos reais: over-the-shoulder, close no rosto em grito/impacto,
  contra-plongée pra céu/tempestade, 3/4 em diálogo.
- Punch-in rápido em impacto; curvas suaves (easing), sem teleporte.
- Balanço sutil constante quando o cenário pede (navio, rua, multidão).

## Encenação (onde a demo reprova)

- Olhar: personagem olha pra quem fala / pro objeto da ação, não pra câmera.
- Contato: mão segurando prop = mão NO prop, com pose e reação do corpo.
  Braço reto flutuando perto = bug, corrigir antes de entregar.
- Eixo Z: conferir profundidade — corda, jato, haste e cenário nunca
  atravessam rosto, corpo ou legenda. Testar nos frames-chave.
- Sem A-pose congelada; um acessório/figurino por vez, identidade do Zeca
  consistente entre cenas.
- Efeito nasce do objeto certo e cai no lugar certo (ex.: líquido da
  panela pra água, não pro convés). Chuva ≠ neve, nuvem ≠ esfera chapada.

## Partículas e corte transversal

- Partículas leves com `InstancedMesh` (chuva, faísca, poeira, confete);
  teto de instâncias pensado pra render headless/Turbo, sem travar.
- Corte transversal didático (estilo @dimensao.3d.02): mostrar o "dentro"
  da coisa quando o beat é explicativo; rótulo curto e legível.

## Ritmo

- Cena nova a cada beat; micro-virada visual a cada 12–15s.
- Episódio 55–60s cravados. Se a cena não serve ao beat, corta.
- CTA-maldição fixo no meio e final aprovado: ver CLAUDE.md, não alterar.

## Antes de declarar pronto

1. Capturar frames-chave (skill `visual-qa-critic`) e olhar de verdade.
2. Checklist: eixo Z, olhar, contato, contraste de balão, figurino.
3. Só então demo pro Lucas. Render final é Git/Turbo, não local.

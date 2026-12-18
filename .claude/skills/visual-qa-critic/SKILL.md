---
name: visual-qa-critic
description: Use antes de entregar demo ou render de episódio do canal — capturar frames-chave da cena Three.js com Playwright/Puppeteer headless, ler erros de console e auditar clipping/eixo Z, olhar, contato com props, contraste de balão/legenda e composição, com stop-loss de 3 rodadas. Não substitui o olho do Lucas/Gemini em movimento.
---

# Visual QA Critic — provar com frame

Regra: auditoria técnica ≠ visual. Nunca dizer "conferido" sem frame visto.
Frame parado não prova movimento: quem aprova em movimento é Lucas+Gemini.

## Captura

- Abrir a cena headless (Playwright CLI ou o `render.mjs --stills` do
  episódio, padrão já usado no EP11) e capturar 5–6 timestamps-chave:
  abertura (0–2s), cada virada de beat, CTA do meio, voto/final.
- Ler o console: erro de JS, textura faltando, NaN em posição = reprova.
- Salvar PNGs em pasta de QA do episódio (nunca sobrescrever o final).

## Checklist rígido (5 pontos, um a um)

1. **Clipping/profundidade:** nada atravessando rosto, corpo, legenda;
   efeito nasce/cai no lugar certo; camadas na ordem certa.
2. **Silhueta/olhar:** personagem olha pra quem/objeto certo; sem A-pose;
   figurino certo, um acessório por vez, identidade consistente.
3. **Contato com props:** mão no objeto, pose com reação; nada flutuando.
4. **Contraste:** balão/legenda legíveis no celular (claro sobre escuro
   ou caixa com fundo); emoji/ícone certo no balão.
5. **Composição:** personagem não cortado sem intenção, horizonte/câmera
   vivos, fundo com profundidade (não papel de parede chapado).

## Veredito

- Listar defeitos por timestamp, do mais grave pro menor. Sem elogio vazio.
- Corrigir → recapturar os mesmos timestamps → comparar.
- **Stop-loss: 3 rodadas.** Não fechou em 3, parar e escalar pro
  tomilho/Lucas com os frames, em vez de queimar cota do Pro.
- Demo aprovada aqui ainda precisa do OK do Lucas antes do completo.

# EP06: "% do quanto gostam de você na testa" (Gemini aprovou 11/12/2026 com 3 ajustes)

Padrão EP04/EP05: 2D contorno grosso sobre cenário claro, personagem 45 a 70% da tela,
cortes 1,5 a 2,5s, legenda 16,5% da base, placar diegético, 60s, voz Orus gratuita.
Player/cena próprios do episódio desde o início (lição EP05: nunca template genérico).
Roteiro final: 214 palavras = 214 ppm em 60s (ajuste c; mix fecha em 60,0s).

## Ajustes obrigatórios do Gemini (aplicados)
- a) Regra explícita logo após o 92%: "É o quanto ela gosta de você de verdade"
  (palavra 12 de 214, começa a ~3,1s, menos de 2s após o número).
- b) Virada 12% inequívoca: ato 7 ela para e olha direto pra testa dele (seta de
  olhar + badge 12% "VOCÊ PRA ELA"); ato 8 espelho atrás dela reflete o Zeca com
  12% gigante + balão "12% = O QUANTO VOCÊ GOSTA DELA" e narração repete a regra
  invertida. Placar do canto troca de "ELA PRA VOCÊ 85%" pra "VOCÊ PRA ELA 12%".
- c) Ritmo 214 palavras (faixa 210 a 220), sem embolar a dicção do Orus.

## Atos / cenários (tempos estimados proporcionais; reais vêm do alinhamento)
1. 0,0 a 7,9s Quarto: close Zeca acorda, namorada com 92% brilhando na testa, regra dita e mostrada.
2. 7,9 a 12,9s Ônibus: estranho 4%, motorista 11%, mãe 100% no celular ("mãe não conta").
3. 12,9 a 19,1s Rua: amigo cético ri ("o meu é 97!"), badge real dele pra você: 31%.
4. 19,1 a 25,0s Escritório: chefe 23% (ontem era 40%), Zeca suando.
5. 25,0 a 32,2s Mensagem "a gente precisa conversar", corrida pra casa, placar dela 61, 58, 55.
6. 32,2 a 38,7s Sala: flores, chocolate, desculpa por tudo; placar sobe 70, 78, 85. Ufa.
7. 38,7 a 46,0s Rua: casais que nem bolsa de valores; ela para, olha pra testa dele e congela.
8. 46,0 a 60,0s Espelho: seu número 12% (o quanto você gosta dela); card 1 vs 2 mantendo o 12%.

## Produção
- Narração: `produzir_audio_ep06.py` (padrão EP05: v1beta, Orus, faster-whisper,
  blocos_legenda formato EP04, marcos_cena, loudnorm -14,4 LUFS). Sem chave local:
  rodar no GitHub Actions com o workflow preparado em `ep06_audio.yml` (nesta pasta;
  copiar pra `.github/workflows/` pelo navegador, conector retorna 403 nessa pasta).
- Cama sonora: `audio/cama_sonora_60s.ogg.b64` (mesma cama sincronizada do EP05).
- Demo visual 12s 540x960 + frames de validação em `out/` (gancho, cético, virada, card).
- Turbo 1080p só depois da narração real + aprovação visual. Não publicar sem OK do Lucas.

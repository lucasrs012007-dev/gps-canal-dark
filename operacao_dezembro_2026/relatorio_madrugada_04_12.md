# Relatório da madrugada — 04/12/2026

Resumo executivo do turno autônomo (branch `madrugada-04-12` -> `main`).

## O que foi feito

- **3 episódios novos** (ep17, ep18, ep19), ultra-curtos no molde do ep16: 6 segmentos, 20s–25s, 100% POV em 2ª pessoa, loop invisível e enquete muda 1 vs 2.
- **Kit de vendas do StudioStick IA** pronto para copiar e colar.
- **Nada foi publicado, nenhum workflow foi disparado.** Os dois workflows do repo (`fabrica_v2_render.yml` e `fabrica_dark.yml`) são `workflow_dispatch` apenas — push e PR **não** disparam render nenhum. Nada foi commitado na `main`: tudo está na branch `madrugada-04-12` aguardando sua revisão.

## Episódios criados

| Pasta | Palavras | Gancho | Fecho (loop) | `node --check` |
|---|---|---|---|---|
| `fabrica_v2/episodios/ep17_sangue_azul/` | 61 | "Você ralou o joelho e saiu sangue azul!" | "E tudo começou com um joelho ralado..." | OK |
| `fabrica_v2/episodios/ep18_semente_melancia/` | 57 | "Você engoliu uma semente de melancia sem querer!" | "E tudo começou com uma semente engolida..." | OK |
| `fabrica_v2/episodios/ep19_dentes_infinitos/` | 62 | "Você acorda e seus dentes não pararam de crescer!" | "E tudo começou numa manhã com dentes crescendo..." | OK |

Detalhes por episódio:

- **ep17_sangue_azul** (61 palavras: 8/14/10/11/11/7) — "E se você virasse um polvo de sangue azul?" Fato real: sangue azul por hemocianina à base de cobre + 3 corações. Palavra-chave do payoff guardada: "três corações" (só aparece no payoff). Enquete: 1 (Viro o polvo) vs 2 (Nem ferrando).
- **ep18_semente_melancia** (57 palavras: 8/11/12/10/9/7) — "E se você engolisse uma semente de melancia?" Fato real: o ácido do estômago não deixa a semente germinar; a "horta" só nasce no payoff, como fantasia, sem afirmar que brota de verdade. Enquete: 1 (Já tive medo disso) vs 2 (Nunca acreditei).
- **ep19_dentes_infinitos** (62 palavras: 9/11/11/12/11/8) — "E se seus dentes nunca mais parassem de crescer, igual castor?" Fato real: incisivos de roedores crescem a vida toda e precisam roer sem parar. Palavra-chave do payoff guardada: "queixo". Enquete: 1 (Roia tudo) vs 2 (Prefiro dentista).

Validação feita em todos: JSON válido, 6 segmentos com os mesmos ids do ep16, campos técnicos idênticos ao molde, todas as âncoras de SFX e `S.c()`/`S.w()` conferidas palavra por palavra contra as falas, gancho com no máximo 2 SFX, zero emoji/travessão/`Math.random`/`Date.now`, `node --check` OK nos 3 `scenes.js`.

## Kit de vendas — `operacao_dezembro_2026/kit_vendas_studiostick.md`

Pronto para copiar e colar: 3 roteiros vitrine de 30s (sem saber desenhar / pagamento único R$ 37 Básico e R$ 67 Pro / criar do celular ou PC com prévia grátis), 3 sequências de 3 Stories puxando para a prévia grátis na bio, bios prontas para YouTube, TikTok e Instagram, 5 modelos de comentário fixado para os Shorts do Zeca e 3 mensagens de recuperação de Pix da Cakto (15 min, 2h e 24h). **Falta só trocar o placeholder `[LINK-VERCEL-AQUI]` pelo link real do StudioStick.**

## Sugestão de ajuste no workflow (NÃO aplicada — só sugestão)

**Problema (run #12, confirmado nos logs):** o step "Publicar automaticamente no YouTube Shorts" falhou com `invalid_grant: Token has been expired or revoked` e, como o step seguinte do Telegram não tem condição de `always()`, ele foi pulado — o vídeo renderizado (23,867s, 1080x1920) existia como artifact, mas nunca chegou ao Telegram.

**Causa no arquivo atual** (`.github/workflows/fabrica_v2_render.yml`, step "Enviar video pronto para o Telegram"):

```yaml
      - name: Enviar video pronto para o Telegram
        if: ${{ inputs.enviar_telegram == true }}
```

Quando qualquer step anterior falha, o GitHub pula todos os steps seguintes, a menos que a condição inclua `always()`. O ajuste mínimo é:

```yaml
      - name: Enviar video pronto para o Telegram
        if: ${{ inputs.enviar_telegram == true && always() }}
```

**O que muda:** o Telegram passa a ser enviado mesmo que o upload do YouTube falhe — o vídeo já renderizado chega no seu Telegram para você publicar manualmente. O run continua marcado como falha (o erro do YouTube não é escondido), só o Telegram deixa de ser vítima do efeito dominó. Opcional, se quiser que o run não falhe por inteiro quando só o YouTube cai: adicionar `continue-on-error: true` no step do YouTube — mas aí o erro some do status do run, então recomendo só o `always()` no Telegram.

## Pendências (nada disso foi feito neste turno)

1. **Token do YouTube ainda precisa ser renovado por você:** gerar um novo com `python3 operacao_dezembro_2026/renovar_token_yt.py --canal pt` no notebook e colar no secret `YOUTUBE_REFRESH_TOKEN` do GitHub. O app já está Em produção, mas a chave velha não revive.
2. **Upload do ep16:** estava em andamento em outra frente (render local + upload manual pelo Studio) quando este turno começou — não mexi nisso.
3. **Link do StudioStick:** trocar `[LINK-VERCEL-AQUI]` no kit de vendas pelo link real da Vercel.
4. **Revisar e dar merge no PR** `madrugada-04-12` -> `main` quando acordar. Depois do merge, os episódios podem ser disparados um por um no workflow `fabrica_v2_render.yml` com `episodio=ep17_sangue_azul` (e assim por diante).

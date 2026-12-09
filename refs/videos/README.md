# Videos de Referencia (Entrada do Motor REA)

Esta pasta recebe os arquivos `.mp4` de videos virais de referencia (YouTube Shorts, Reels ou TikTok) usados na engenharia reversa (REA) do projeto.

## Regra do Git

Todos os arquivos `.mp4` colocados aqui (na raiz de `refs/videos/` ou em subpastas) sao ignorados pelo `.gitignore`. Os videos brutos nunca entram no repositorio Git; apenas os artefatos leves extraidos pelo motor (`refs/folhas/`, `refs/quadros/`, `refs/dados/` e o guia consolidado `refs/GUIA.md`) sao versionados.

## Como usar

1. Copie um ou mais arquivos `.mp4` virais de referencia para dentro de `refs/videos/`.
   - Use nomes descritivos e sem espacos, por exemplo: `ricks_clips_trono.mp4` ou `zeca_ref_montanha_russa.mp4`.
2. Na raiz do repositorio, execute o motor automatico:

```bash
python3 refs/processar_refs.py
```

Para reprocessar videos ja indexados, use:

```bash
python3 refs/processar_refs.py --force
```

## O que o script gera automaticamente

Para cada video `.mp4` novo encontrado em `refs/videos/`:

1. **Folha de contato 2 fps** em `refs/folhas/folha_<slug>.jpg` (ou `.png`) com timestamp queimado em cada quadro.
2. **8 a 12 quadros-chave** em `refs/quadros/<slug>/`, garantindo os instantes `0s`, `1s`, `2s`, `3s`, as principais viradas de plano detectadas pelo FFmpeg e o quadro final de loop.
3. **Analise de cortes e planos** em `refs/dados/cortes_<slug>.json` (duracao, resolucao, fps, tempos exatos de corte e estatisticas de plano).
4. **Metricas de audio e fala** em `refs/dados/transcricao_<slug>.json` (loudness, densidade de fala vs silencio e transcricao quando Whisper local estiver disponivel).
5. **Indice consolidado** atualizado em `refs/dados/indice_refs.json` para manter a execucao 100% idempotente.

## Proximo passo (Protocolo REA)

Apos rodar `python3 refs/processar_refs.py`, inspecione a folha gerada em `refs/folhas/` e os quadros em `refs/quadros/<slug>/`, aplique a analise REA com as skills `watch`, `rea-video` e `shot-director`, e registre os padroes validados em `refs/GUIA.md` antes de produzir novos episodios.

---
name: ffmpeg-audio-pipeline
description: Use ao fechar MP4 de episódio do canal — montar vídeo 1080x1920 com FFmpeg, sincronizar narração palavra a palavra e SFX no frame da ação, normalizar loudness sem a trilha engolir a voz e conferir o arquivo final (duração, fps, resolução) antes de postar. Nunca gerar voz ElevenLabs sem OK e confirmação de voz/texto.
---

# FFmpeg + Áudio Pipeline — fechar o arquivo final

## Travas de voz (dinheiro)

- Voz atual: ElevenLabs Nikolas. Confirmar voz e texto com Lucas antes.
- Gerar 1x. Nunca regenerar narração sem OK explícito (crédito queima).
- Nunca ler nem colar chave de API em arquivo, commit ou log.

## Montagem

- Saída final: MP4 1080x1920, fps constante do projeto (conferir no
  episódio, não assumir), H.264 + AAC, `+faststart` pra subir rápido.
- Trabalhar em cópia/pasta de saída; nunca sobrescrever o único arquivo
  aprovado. Nome final claro por episódio e versão.
- Render pesado final é Git/Turbo; FFmpeg local fecha demo/teste e
  confere arquivo, não substitui o render aprovado.

## Sincronia

- Narração alinhada por timestamps palavra a palavra; legenda/balão
  entra na palavra certa, lip-sync do final aprovado preservado.
- SFX no frame exato da ação (impacto, splash, sino), não "perto".
- Cortar pausas mortas da narração sem comer respiro natural;
  episódio fecha em 55–60s, sem barriga no meio.

## Mixagem

- Voz na frente sempre: trilha/chuva/ambiente abaixo, com ducking
  quando a narração entra. Se não entende a palavra no celular, reprova.
- Loudness consistente entre episódios (medir, não chutar); sem clipar.
- CTA-maldição e voto final audíveis e no tempo certo do roteiro.

## Conferência do arquivo FINAL (obrigatória)

1. `ffprobe`: duração, resolução 1080x1920, fps, codecs, tamanho.
2. Extrair frames do MP4 final (início, meio/CTA, final) e olhar.
3. Ouvir começo/meio/fim: voz, SFX, trilha, silêncio indevido.
4. Só com isso ok o arquivo é "pronto pra postar" — e postar é
   só com OK do Lucas.

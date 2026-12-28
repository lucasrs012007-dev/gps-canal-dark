# Canal "E Se Você?" — regras do Claude Code

Repo: `lucasrs012007-dev/gps-canal-dark`. Motor ativo: `fabrica_v2/`.
NUNCA tocar em `fabrica_3d_proto/` (arquivado até 31/12/2026).
Dono: Lucas. Maestro: tomilho. Roteiro/retenção: Gemini. Você: código/motor.

## Molde (não trocar sem OK do Lucas)

- Padrão EP04/Ricks: ~55–60s, 2D contorno grosso sobre 3D claro Three.js,
  POV, voto binário 1 vs 2 no final. Trava de 30 dias no Three.js/molde.
- Cena nova a cada beat (cena por palavra se der). Nunca cenário único.
- Micro-virada a cada 12–15s. Nada de 71s com barriga no meio.
- CTA-maldição FIXO no meio, palavras exatas do Lucas, em TODO vídeo:
  "você vai virar pai esse ano, se não quer comenta, segue, compartilha e curte"
- Final aprovado: cena final animada, lip-sync por palavra, "COMENTA EU QUERO!".
- Patamar de acabamento: @dimensao.3d.02 (cada animaçãozinha perfeita),
  dentro do mesmo molde. Acabamento não salva tema/abertura fraco.

## Regras duras de cena

- Eixo Z/profundidade: nada atravessando rosto, corpo ou legenda.
- Contato real de mãos em props (segurar = mão no objeto, não perto).
- Personagem olha pra quem fala/com quem interage, não 100% pra câmera.
- Sem A-pose congelada; figurino certo, um acessório por vez.
- Balão/legenda legível: contraste alto, nunca escuro sobre escuro.
- Câmera viva: corte a cada 2–3s, punch-in em impacto, balanço sutil.
- SEMPRE 60fps no render e no export (540 e 1080); o gate confere e imprime
  o fps dos dois arquivos. Regra do Lucas (demo voxel v2).
- Luz padrão: Key + Hemisphere + Rim + sombra de contato no chão.

## Fluxo de episódio

1. REA viral mesmo estilo → tema/ref aprovados por Lucas (+Gemini).
2. Roteiro afiado (gancho/retenção) ANTES de gastar voz ou cota.
3. Demo curta inline → Lucas aprova. Teto duro: 3 rodadas por demo.
4. Só depois: episódio completo, render final no Git/Turbo (Actions).
   Render local é só demo/teste rápido.
5. Conferir o arquivo FINAL (duração, fps, 1080x1920, fluidez),
   nunca aprovar por preview amostrado.
6. Postar só com OK explícito do Lucas. Cadência: 1 bem acabado/dia
   nas 3 plataformas; 2º post só corte de vídeo pronto.

## Comandos (verificados localmente, não inventar outros)

- Demo/stills EP11 (exemplo real do padrão por episódio):
  `node render.mjs --stills` / `node render.mjs --frames [ini fim] [W H] [destino]`
  dentro da pasta do episódio (usa Puppeteer + player.html local).
- Render final 1080: workflow Turbo no GitHub Actions
  (`.github/workflows/` — conferir o nome exato no repo antes de disparar;
  status só com página recarregada e job conferido).
- Se o comando não existir no repo, parar e perguntar. Não inventar.

## Voz e gasto

- Voz atual: ElevenLabs Nikolas. Confirmar voz e texto com Lucas
  ANTES de gerar. Gerar 1x; nunca regenerar sem OK (crédito é dinheiro).
- Cota Claude Pro é compartilhada chat+Code: você é só código/motor.
  Nada de brainstorm, pesquisa ou roteiro aqui. /clear entre episódios.
- 1 tarefa cirúrgica por sessão, spec fechada antes de codar.

## Travas (nunca sem OK do Lucas)

- Gastar dinheiro, publicar ao vivo, DM/mensagem pra gente real,
  apagar/sobrescrever arquivo importante, deploy.
- Nunca ler `.env`, token, senha ou chave. Nunca colar segredo em
  arquivo, commit, e-mail ou log.
- Mudança mínima cirúrgica: não quebrar cena já validada.
- Provar com frame antes de dizer "pronto/corrigido".

## Skills deste projeto (.claude/skills/)

- `threejs-scene-director` — montar/ajustar cena, luz, câmera, beat.
- `visual-qa-critic` — capturar frames e auditar antes do render.
- `ffmpeg-audio-pipeline` — fechar MP4, voz/SFX, loudness, conferir final.

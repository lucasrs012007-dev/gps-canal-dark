/*
 * membros.js : Controlador 100% client-side das paginas de entrega do StudioStick IA
 * (acesso-basico-st37.html e acesso-pro-st67.html).
 *
 * - Inicializa StudioStickCanvas com watermark: false (zero marca dagua e zero tela de venda).
 * - Libera todos os 3 estilos visuais (Escala Viral 2D, Onda de Choque e Suspense Noir).
 * - Exporta video direto no navegador via Canvas captureStream + MediaRecorder (WebM/MP4).
 * - Renderiza Guia Rapido de Voz IA Gratis, Pack com 20 Roteiros Virais "E se..." e,
 *   no Plano Pro, o Kit Fabrica Completa 65s Full HD com Prompts Mestres copiaveis.
 */
(function (root) {
  'use strict';

  var ROTEIROS_20 = [
    {
      num: '01',
      categoria: 'Dinheiro',
      estilo: 'escala_viral',
      titulo: 'E se voce ganhasse 1 real dobrado todo dia?',
      gancho: 'Comeca com 1 moeda na mesa. No Dia 30 voce quebra o Banco Central!',
      texto:
        'GANCHO (0-3s): Comeca com 1 moeda de 1 real na mesa. No Dia 30 voce quebra o Banco Central!\n' +
        'ESCALADA: Dia 1: R$ 1. Dia 5: R$ 16. Dia 10: R$ 512. Dia 15: R$ 16 mil. Dia 20: meio milhao na sala!\n' +
        'VIRADA: Dia 28: R$ 134 milhoes, nao cabe mais em casa. Dia 30: mais de meio bilhao em moedas derrubando a parede!\n' +
        'CTA: No Dia 20 voce parava a maquina ou deixava dobrar? Comenta ai!'
    },
    {
      num: '02',
      categoria: 'Velocidade',
      estilo: 'escala_viral',
      titulo: 'E se sua velocidade dobrasse todo dia?',
      gancho: 'A policia te confundiu com um missil no radar da avenida!',
      texto:
        'GANCHO (0-3s): A policia te confundiu com um missil no radar da avenida!\n' +
        'ESCALADA: Dia 1: 10 km/h correndo normal. Dia 4: 80 km/h passando carros. Dia 7: 640 km/h rasgando o tenis!\n' +
        'VIRADA: Dia 10: mais de 5 mil km/h. Um passo errado e voce atravessa o oceano sem freio!\n' +
        'CTA: Ate qual dia voce teria coragem de correr? Comenta ai!'
    },
    {
      num: '03',
      categoria: 'Som / Humor',
      estilo: 'caos_sonoro',
      titulo: 'E se cada "JA TO INDO!" ficasse 2x mais alto?',
      gancho: 'Sua mae chamou pro almoco, voce gritou ja to indo e a janela explodiu!',
      texto:
        'GANCHO (0-3s): Sua mae chamou pro almoco, voce gritou ja to indo e a janela explodiu!\n' +
        'ESCALADA: Grito 1: 60 dB normal. Grito 2: 120 dB de turbina! Grito 4: 180 dB levantando o telhado!\n' +
        'VIRADA: Voce cola fita na boca, mas de manha ela avisa que o cafe esfriou e no automatico voce berra: JA TO INDO!\n' +
        'CTA: Quantos gritos sua mae aguentaria antes da chinela? Comenta ai!'
    },
    {
      num: '04',
      categoria: 'Corpo Humano',
      estilo: 'suspense_noir',
      titulo: 'E se cada espirro te deixasse 1 ano mais jovem?',
      gancho: 'Parece o sonho da juventude eterna... ate a rinite atacar e voce sumir!',
      texto:
        'GANCHO (0-3s): Parece o sonho da juventude eterna... ate a rinite atacar e voce sumir!\n' +
        'ESCALADA: Voce tem 30 anos. Espirro 1: 29 anos, dor nas costas some. Espirro 5: 25 anos no auge. Espirro 18: 12 anos!\n' +
        'VIRADA: Espirro 28: 2 anos no berco. Voce entra numa bolha esteril, mas 1 grao de polen passa: Espirro 30, zero anos!\n' +
        'CTA: Voce cheiraria pimenta pra rejuvenescer ou travaria o nariz? Comenta ai!'
    },
    {
      num: '05',
      categoria: 'Gravidade',
      estilo: 'caos_sonoro',
      titulo: 'E se cada passo dobrasse o seu peso?',
      gancho: 'Um passo inocente... e voce quase afunda a Terra inteira!',
      texto:
        'GANCHO (0-3s): Um passo inocente... e voce quase afunda a Terra inteira!\n' +
        'ESCALADA: 70 kg iniciais. Passo 1: 140 kg trincando o piso. Passo 6: 4,5 toneladas afundando no asfalto. Passo 10: dobra o onibus!\n' +
        'VIRADA: Voce vira estatua pra nao andar, mas uma barata voadora pousa no seu nariz: 7 passos correndo ate o nucleo!\n' +
        'CTA: Voce aguentava a barata parado ou saia correndo? Comenta ai!'
    },
    {
      num: '06',
      categoria: 'Escala / Humor',
      estilo: 'escala_viral',
      titulo: 'E se cada mentira dobrasse o seu tamanho?',
      gancho: 'Uma mentirinha inocente... e voce fica maior que o planeta Terra!',
      texto:
        'GANCHO (0-3s): Uma mentirinha inocente... e voce fica maior que o planeta Terra!\n' +
        'ESCALADA: Mentira 1: to saindo agora (3,4 m furando o teto). Mentira 4: o transito parou (27 m). Mentira 10: aviao desviando do nariz!\n' +
        'VIRADA: Voce sela a boca com fita, mas sua mae chama no radio perguntando da louca: 10 desculpas e voce joga basquete com a Terra!\n' +
        'CTA: Qual mentira sua te deixaria maior que um predio? Comenta ai!'
    },
    {
      num: '07',
      categoria: 'Forca',
      estilo: 'caos_sonoro',
      titulo: 'E se sua forca dobrasse todo dia?',
      gancho: 'Voce tentou abrir a geladeira e arrancou a porta inteira na mao!',
      texto:
        'GANCHO (0-3s): Voce tentou abrir a geladeira e arrancou a porta inteira na mao!\n' +
        'ESCALADA: Dia 1: 2x mais forte na academia. Dia 5: levanta um carro com uma mao. Dia 12: um espirro derruba a parede!\n' +
        'VIRADA: Dia 20: voce nao pode nem abraca ninguem nem pisar forte sem abrir uma cratera no bairro!\n' +
        'CTA: O que voce levantaria primeiro no Dia 10? Comenta ai!'
    },
    {
      num: '08',
      categoria: 'Tamanho',
      estilo: 'suspense_noir',
      titulo: 'E se voce encolhesse pela metade todo dia?',
      gancho: 'Uma formiga acabou de achar que voce e o almoco dela!',
      texto:
        'GANCHO (0-3s): Uma formiga acabou de achar que voce e o almoco dela!\n' +
        'ESCALADA: Dia 1: 85 cm cabendo na mochila. Dia 4: 10 cm fugindo do gato. Dia 7: 1 cm escalando um degrau como montanha!\n' +
        'VIRADA: Dia 10: menor que um grao de poeira, e a brisa do ventilador vira um furacao categoria 5!\n' +
        'CTA: Ate qual dia voce sobreviveria dentro da sua propria casa? Comenta ai!'
    },
    {
      num: '09',
      categoria: 'Tempo',
      estilo: 'suspense_noir',
      titulo: 'E se cada piscada acelerasse o tempo 2x?',
      gancho: 'Voce piscou 3 vezes na segunda de manha e ja era Natal!',
      texto:
        'GANCHO (0-3s): Voce piscou 3 vezes na segunda de manha e ja era Natal!\n' +
        'ESCALADA: Piscada 1: 2x mais rapido, aula acaba voando. Piscada 5: 1 semana em 5 minutos. Piscada 10: anos passam em segundos!\n' +
        'VIRADA: Voce tenta manter os olhos abertos com colirio, mas o olho arde... uma piscada e o Sol apaga!\n' +
        'CTA: Quanto tempo voce aguenta sem piscar agora? Comenta ai!'
    },
    {
      num: '10',
      categoria: 'Corpo Humano',
      estilo: 'caos_sonoro',
      titulo: 'E se seu coracao dobrasse os batimentos todo minuto?',
      gancho: 'Seu smartwatch acendeu vermelho e mandou chamar a NASA!',
      texto:
        'GANCHO (0-3s): Seu smartwatch acendeu vermelho e mandou chamar a NASA!\n' +
        'ESCALADA: Minuto 1: 140 BPM de corrida. Minuto 2: 280 BPM parecendo motor. Minuto 4: 1.120 BPM vibrando o peito!\n' +
        'VIRADA: Minuto 6: 4.480 BPM, seu corpo vira uma caixa de som humana que faz os copos tremerem na mesa!\n' +
        'CTA: Qual susto faz seu coracao disparar mais rapido? Comenta ai!'
    },
    {
      num: '11',
      categoria: 'Tecnologia',
      estilo: 'suspense_noir',
      titulo: 'E se seu celular falasse seus pensamentos em voz alta?',
      gancho: 'Voce entrou no elevador lotado e seu celular comecou a falar sozinho!',
      texto:
        'GANCHO (0-3s): Voce entrou no elevador lotado e seu celular comecou a falar sozinho!\n' +
        'ESCALADA: Nivel 1: solta o que voce achou do chefe no viva-voz. Nivel 2: le a mensagem que voce apagou antes de enviar!\n' +
        'VIRADA: Voce joga o celular no modo aviao, mas ele conecta no Bluetooth da caixa de som da sala inteira!\n' +
        'CTA: Qual lugar seria o pior pra isso acontecer? Comenta ai!'
    },
    {
      num: '12',
      categoria: 'Fisica',
      estilo: 'caos_sonoro',
      titulo: 'E se a gravidade sumisse por 30 segundos?',
      gancho: 'O cafe saiu da xicara flutuando e o teto virou o seu novo chao!',
      texto:
        'GANCHO (0-3s): O cafe saiu da xicara flutuando e o teto virou o seu novo chao!\n' +
        'ESCALADA: Segundo 1: moveis sobem devagar. Segundo 10: quem estava na rua sobe 50 metros sem apoio!\n' +
        'VIRADA: Segundo 29: todo mundo sorrindo no ar... ate o relogio bater 30 segundos e a gravidade ligar de golpe!\n' +
        'CTA: Onde voce gostaria de estar nesses 30 segundos? Comenta ai!'
    },
    {
      num: '13',
      categoria: 'Sono',
      estilo: 'suspense_noir',
      titulo: 'E se ninguem conseguisse dormir por 7 dias?',
      gancho: 'No Dia 3 o cafe parou de fazer efeito e o mundo ficou estranho!',
      texto:
        'GANCHO (0-3s): No Dia 3 o cafe parou de fazer efeito e o mundo ficou estranho!\n' +
        'ESCALADA: Dia 1: produtividade alta e ruas cheias de madrugada. Dia 3: memoria falha e micro-sonos de 4 segundos.\n' +
        'VIRADA: Dia 6: ninguem sabe mais se esta acordado ou sonhando, e o transito trava na cidade inteira!\n' +
        'CTA: Qual foi o maximo de horas que voce ja ficou acordado? Comenta ai!'
    },
    {
      num: '14',
      categoria: 'Pulo / Altura',
      estilo: 'escala_viral',
      titulo: 'E se seu pulo dobrasse de altura todo dia?',
      gancho: 'No Dia 1 voce pula uma poça. No Dia 12 voce passa da estacao espacial!',
      texto:
        'GANCHO (0-3s): No Dia 1 voce pula uma poca. No Dia 12 voce passa da estacao espacial!\n' +
        'ESCALADA: Dia 1: 1 metro. Dia 4: 8 metros por cima da casa. Dia 8: 128 metros acima dos predios!\n' +
        'VIRADA: Dia 11: 1 quilometro sem paraquedas... o problema nunca foi subir, o problema e descer!\n' +
        'CTA: Ate qual dia voce arriscaria dar um pulo? Comenta ai!'
    },
    {
      num: '15',
      categoria: 'Teletransporte',
      estilo: 'caos_sonoro',
      titulo: 'E se cada espirro te teletransportasse pra um lugar aleatorio?',
      gancho: 'Voce espirrou de pijama na sala e apareceu no meio da Antartida!',
      texto:
        'GANCHO (0-3s): Voce espirrou de pijama na sala e apareceu no meio da Antartida!\n' +
        'ESCALADA: Espirro 1: praia deserta. Espirro 2: topo de um predio em Toquio. Espirro 3: meio de um estadio lotado!\n' +
        'VIRADA: Voce compra pimenta pra tentar voltar pra casa... mas a chance de cair no meio do oceano e de 71%!\n' +
        'CTA: Voce carregaria uma mochila de sobrevivencia o tempo todo? Comenta ai!'
    },
    {
      num: '16',
      categoria: 'Dinheiro',
      estilo: 'escala_viral',
      titulo: 'E se todo o dinheiro do mundo sumisse hoje?',
      gancho: 'O Pix travou, o banco zerou e um pacote de arroz virou ouro!',
      texto:
        'GANCHO (0-3s): O Pix travou, o banco zerou e um pacote de arroz virou ouro!\n' +
        'ESCALADA: Hora 1: ninguem consegue pagar o cafe. Dia 2: volta a troca direta nos mercados. Dia 7: quem sabe plantar domina!\n' +
        'VIRADA: Em 30 dias, habilidade pratica vale 100x mais do que qualquer saldo na tela do celular!\n' +
        'CTA: Qual habilidade sua salvaria voce nesse mundo? Comenta ai!'
    },
    {
      num: '17',
      categoria: 'Espaco',
      estilo: 'suspense_noir',
      titulo: 'E se o Sol apagasse por apenas 5 minutos?',
      gancho: 'Durante 8 minutos voce nem saberia que o Sol ja tinha apagado!',
      texto:
        'GANCHO (0-3s): Durante 8 minutos voce nem saberia que o Sol ja tinha apagado!\n' +
        'ESCALADA: Minuto 8: o ceu vira noite instantanea em pleno meio-dia. A Lua some junto sem luz pra refletir!\n' +
        'VIRADA: A temperatura despenca e o panico toma as ruas... ate o Sol reacender 5 minutos depois como se nada tivesse acontecido!\n' +
        'CTA: O que voce faria se o meio-dia virasse noite agora? Comenta ai!'
    },
    {
      num: '18',
      categoria: 'Bateria / Energia',
      estilo: 'escala_viral',
      titulo: 'E se voce tivesse uma barra de bateria acima da cabeca?',
      gancho: 'Voce acordou com 12% e o chefe marcou reuniao de 3 horas!',
      texto:
        'GANCHO (0-3s): Voce acordou com 12% e o chefe marcou reuniao de 3 horas!\n' +
        'ESCALADA: Cafe sobe +15%, soneca de 20 minutos recupera +30%, mas rolar feed de madrugada drena 40%!\n' +
        'VIRADA: Todo mundo consegue ver sua porcentagem real: acabou a desculpa de dizer que esta descansado!\n' +
        'CTA: Com quantos por cento de bateria voce esta agora? Comenta ai!'
    },
    {
      num: '19',
      categoria: 'Temperatura',
      estilo: 'caos_sonoro',
      titulo: 'E se cada vez que voce ficasse com raiva a temperatura subisse 5 graus?',
      gancho: 'Voce perdeu a partida online e o ventilador derreteu no quarto!',
      texto:
        'GANCHO (0-3s): Voce perdeu a partida online e o ventilador derreteu no quarto!\n' +
        'ESCALADA: Raiva 1: 35 graus de verao. Raiva 3: 45 graus cozinhando o sofa. Raiva 6: 60 graus disparando o alarme de incendio!\n' +
        'VIRADA: Voce tenta meditar na paz... ate bater o dedinho do pe na quina da cama e virar um vulcao!\n' +
        'CTA: O que te faria bater 100 graus em segundos? Comenta ai!'
    },
    {
      num: '20',
      categoria: 'Memoria / Escola',
      estilo: 'escala_viral',
      titulo: 'E se voce lembrasse de 100% de tudo que ja leu?',
      gancho: 'Parece superpoder de genio... ate voce nao conseguir esquecer um mico de 2016!',
      texto:
        'GANCHO (0-3s): Parece superpoder de genio... ate voce nao conseguir esquecer um mico de 2016!\n' +
        'ESCALADA: Semana 1: gabarita qualquer prova lendo 1 vez. Mes 1: aprende 3 idiomas dormindo quase nada!\n' +
        'VIRADA: Ano 1: sua cabeca reproduz cada vergonha e cada spoiler em Full HD na hora de dormir!\n' +
        'CTA: Voce aceitaria memoria perfeita sem botao de apagar? Comenta ai!'
    }
  ];

  var GUIA_VOZ_STEPS = [
    {
      num: '01',
      titulo: 'A voz ja vem no video: troque so se quiser',
      texto:
        'O video que voce baixa aqui ja sai narrado em pt-BR. Se preferir outra voz, use o Clipchamp (Microsoft, gratis no navegador com vozes neurais Antonio e Francisca em pt-BR), o CapCut Web/App (Texto para Fala) ou o TTSMaker gratuito. Nao precisa pagar assinatura.'
    },
    {
      num: '02',
      titulo: 'Cole um roteiro do Pack e ajuste o ritmo para 1.12x',
      texto:
        'No estilo "E se...", voz lenta derruba a retencao. Configure velocidade entre +12% e +15% (1.12x a 1.15x) e remova pausas longas acima de 0.15s entre frases.'
    },
    {
      num: '03',
      titulo: 'Exporte o video limpo no StudioStick IA acima',
      texto:
        'Escolha o estilo visual (Escala Viral 2D, Onda de Choque ou Suspense Noir) e a duracao (10s, 30s ou 60s), clique em "Gravar e Baixar Video (Limpo)" e deixe o video tocar ate o fim: ele salva com a narracao, sem marca dagua, direto no seu celular ou PC.'
    },
    {
      num: '04',
      titulo: 'Quer outra voz? Troque no CapCut e publique em 9:16',
      texto:
        'Importe o video exportado, silencie a faixa original se for trocar a voz, encaixe a sua narracao na faixa de audio, adicione 2 ou 3 efeitos sonoros curtos (whoosh, pop, boom) nas viradas e exporte em 1080x1920 30fps pronto para Reels, TikTok e Shorts.'
    }
  ];

  var CHECKLIST_VOZ_COPY =
    'CHECKLIST RAPIDO DE VOZ IA GRATIS (STUDIOSTICK IA)\n' +
    '1. A narracao pt-BR ja vem no video baixado. Pra trocar a voz: Clipchamp (AntonioNeural pt-BR) ou CapCut Texto para Fala.\n' +
    '2. Ritmo obrigatorio: velocidade 1.12x a 1.15x e cortes secos sem silencio inicial.\n' +
    '3. Estrutura do roteiro: Gancho (0-3s) + Escalada Numerica + Virada + CTA de comentarios.\n' +
    '4. Exportacao final: 9:16 (1080x1920), 30fps, volume da voz em destaque acima da trilha.';

  var PRO_PROMPTS = [
    {
      badge: 'Prompt 01',
      titulo: 'Prompt Mestre de Roteiro 12 Blocos (61s a 65s)',
      meta: 'Calibrado para 155 a 165 palavras faladas, retencao no YouTube Shorts e monetizacao > 1 min no TikTok.',
      code:
        'Atue como roteirista senior de Shorts virais de animacao 2D no formato "E se...".\n' +
        'Tema: [COLE O TEMA AQUI]\n' +
        'Regras obrigatorias:\n' +
        '- Exatamente 12 segmentos curtos (155 a 165 palavras no total, alvo 62s a 64s em 1.12x).\n' +
        '- Segmento 1 (hook): maximo 2,5s, proibida qualquer saudacao; use contraste imediato.\n' +
        '- Segmento 2 (regra): defina o numero inicial e a regra de escalada exponencial.\n' +
        '- Segmentos 3 a 8: progressao numerica clara para o HUD (cada cena mais absurda que a anterior).\n' +
        '- Segmento 9: tentativa desesperada do personagem de travar o problema.\n' +
        '- Segmento 10: pausa de tensao com elemento pequeno inesperado.\n' +
        '- Segmento 11: payoff explosivo quebrando o limite maximo.\n' +
        '- Segmento 12 (cta): pergunta polarizadora curta convidando a comentar.\n' +
        'Entregue em JSON com id, fala e sugestao visual objetiva por cena.'
    },
    {
      badge: 'Prompt 02',
      titulo: 'Prompt Mestre de Direcao Visual Canvas 9:16 + HUD',
      meta: 'Gera especificacao quadro a quadro em 1080x1920 com HUD de 4 lados, regua vertical e zero sobreposicao.',
      code:
        'Transforme o roteiro de 12 segmentos abaixo em uma folha de direcao visual deterministica para HTML5 Canvas 1080x1920 (30fps):\n' +
        '[COLE OS 12 SEGMENTOS AQUI]\n' +
        'Regras de enquadramento:\n' +
        '- Topo seguro (y=124..282): HUD com selo numerico a esquerda, rotulo + valor gigante a direita e barra de 10 blocos.\n' +
        '- Alerta critico (y=312..400): ativar somente nos momentos de pico, nunca sobrepor baloes de fala.\n' +
        '- Regua vertical logaritmica (x=1012, y=420..1080): grandeza continua do episodio.\n' +
        '- Palco principal do personagem (y=430..1220): pose, expressao, props e camera shake sincronizados em palavras-chave.\n' +
        '- Terco inferior (y=1440): legendas cineticas de ate 3 palavras com palavra ativa em destaque amarelo.'
    },
    {
      badge: 'Prompt 03',
      titulo: 'Prompt Mestre de Rotacao de 5 Ganchos Anti-Repeticao',
      meta: 'Impede fadiga de abertura no feed gerando 5 variacoes testaveis para o mesmo tema.',
      code:
        'Para o tema "[COLE O TEMA AQUI]", escreva 5 opcoes de gancho (maximo 14 palavras, ate 2,5 segundos), uma para cada modelo:\n' +
        '1. Choque de numero absurdo (comeca pequeno, explode em colapso).\n' +
        '2. No meio do caos (acao absurda ja acontecendo no segundo 0).\n' +
        '3. Desafio de ego ("Quase ninguem passa do nivel X...").\n' +
        '4. Falsa vantagem + quebra ("Parece o sonho perfeito, ate...").\n' +
        '5. Contagem regressiva / aviso ("Voce tem X passos antes de...").\n' +
        'Proibido usar saudacoes, emojis ou frases genericas.'
    },
    {
      badge: 'Prompt 04',
      titulo: 'Prompt Mestre de CTA A/B de Comentarios + Loop',
      meta: 'Cria encerramentos que multiplicam comentarios e emendam no primeiro segundo do video.',
      code:
        'Crie 6 encerramentos curtos (8 a 14 palavras) para o tema "[COLE O TEMA AQUI]":\n' +
        '- 3 no formato Escolha Binaria A vs B (ex.: "Voce parava no Dia X ou deixava dobrar? Comenta ai!").\n' +
        '- 3 no formato Serie de Personagem (ex.: "Deixa nos comentarios o que o personagem tem que enfrentar no proximo video!").\n' +
        'Inclua sugestao de tela dividida visual (esquerda vs direita) para reforcar a escolha no mudo.'
    }
  ];

  var ARQUITETURA_STEPS = [
    {
      num: '01',
      titulo: 'Fonte unica de verdade: roteiro.json (12 segmentos)',
      texto:
        'Cada episodio nasce em um unico JSON contendo titulo, metadados, cauda seca de 0.25s, 12 segmentos falados e lista de deixas de SFX ancoradas em palavras reais.'
    },
    {
      num: '02',
      titulo: 'Audio em 1 passada + Timestamps palavra por palavra',
      texto:
        'A narracao e sintetizada em bloco unico (consistencia vocal), alinhada palavra por palavra em timestamps.json, mixada com SFX procedurais e normalizada em -14 LUFS.'
    },
    {
      num: '03',
      titulo: 'Render deterministico renderAt(t) em 1080x1920',
      texto:
        'O player HTML5 Canvas desenha cada quadro como funcao pura do tempo t (zero Date.now, zero Math.random): personagem articulado + HUD numerico + legendas cineticas sincronizadas.'
    },
    {
      num: '04',
      titulo: 'Auditoria de stills + Entrega dupla via FFmpeg',
      texto:
        'Antes do render final, gera-se um contact sheet com os 12 quadros-chave para validar zero sobreposicao; depois o FFmpeg gera o master Full HD e a copia mobile leve (< 18 MB, faststart).'
    }
  ];

  var JSON_TEMPLATE_PRO =
    '{\n' +
    '  "titulo": "E se [SEU TEMA AQUI]?",\n' +
    '  "cauda_final": 0.25,\n' +
    '  "pausa_entre_segmentos": 0.15,\n' +
    '  "zona_climax_seg": "passo_critico",\n' +
    '  "segmentos": [\n' +
    '    { "id": "hook", "fala": "Gancho imediato de ate 2,5s sem saudacao!", "pausa_depois": 0.15 },\n' +
    '    { "id": "regra", "fala": "Numero inicial + regra clara de escalada.", "pausa_depois": 0.15 },\n' +
    '    { "id": "nivel_1", "fala": "Nivel 1: primeiro efeito visual divertido.", "pausa_depois": 0.15 },\n' +
    '    { "id": "nivel_2", "fala": "Nivel 2: escalada dobra e sai de controle.", "pausa_depois": 0.15 },\n' +
    '    { "id": "nivel_3", "fala": "Nivel 3: impacto urbano / coletivo.", "pausa_depois": 0.15 },\n' +
    '    { "id": "nivel_4", "fala": "Nivel 4: alerta critico no HUD.", "pausa_depois": 0.15 },\n' +
    '    { "id": "nivel_5", "fala": "Nivel 5: colapso em escala maxima.", "pausa_depois": 0.15 },\n' +
    '    { "id": "passo_critico", "fala": "Climax: limite fisico quase quebrado!", "pausa_depois": 0.15 },\n' +
    '    { "id": "trava", "fala": "Tentativa desesperada de impedir a proxima virada.", "pausa_depois": 0.15 },\n' +
    '    { "id": "suspense", "fala": "Parece salvo... ate um detalhe minimo acontecer.", "pausa_depois": 0.30 },\n' +
    '    { "id": "payoff", "fala": "Explosao final levando o contador ao extremo!", "pausa_depois": 0.15 },\n' +
    '    { "id": "cta", "fala": "Pergunta direta A vs B convidando a comentar!", "pausa_depois": 0.0 }\n' +
    '  ]\n' +
    '}';

  function copyText(text, onDone) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        function () {
          onDone(true);
        },
        function () {
          fallbackCopy(text, onDone);
        }
      );
      return;
    }
    fallbackCopy(text, onDone);
  }

  function fallbackCopy(text, onDone) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      onDone(Boolean(ok));
    } catch (err) {
      onDone(false);
    }
  }

  function slugify(str) {
    return String(str || 'animacao')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36) || 'animacao';
  }

  function pickRecorderMime() {
    if (typeof root.MediaRecorder === 'undefined') return null;
    var candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9', ext: 'webm' },
      { mime: 'video/webm;codecs=vp8', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (typeof root.MediaRecorder.isTypeSupported === 'function') {
        if (root.MediaRecorder.isTypeSupported(candidates[i].mime)) {
          return candidates[i];
        }
      }
    }
    return { mime: '', ext: 'webm' };
  }

  function createEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function attachCopyButton(btn, getText, liveAnnounce) {
    var defaultLabel = btn.textContent;
    var timerId = null;
    btn.addEventListener('click', function () {
      var payload = typeof getText === 'function' ? getText() : String(getText || '');
      copyText(payload, function (ok) {
        if (timerId) window.clearTimeout(timerId);
        if (ok) {
          btn.classList.add('is-copied');
          btn.textContent = 'Copiado!';
          btn.setAttribute('data-copied', 'true');
          liveAnnounce('Conteudo copiado para a area de transferencia.');
        } else {
          btn.textContent = 'Selecione e copie';
        }
        timerId = window.setTimeout(function () {
          btn.classList.remove('is-copied');
          btn.textContent = defaultLabel;
          btn.removeAttribute('data-copied');
        }, 1800);
      });
    });
  }

  function initMemberApp() {
    var plan = document.body.getAttribute('data-plan') || 'basico';
    var isPro = plan === 'pro';

    var temaInput = document.getElementById('temaInput');
    var temaCounter = document.getElementById('temaCounter');
    var temaError = document.getElementById('temaError');
    var temaErrorText = document.getElementById('temaErrorText');
    var chipButtons = Array.prototype.slice.call(document.querySelectorAll('.chip-btn[data-tema]'));
    var durationButtons = Array.prototype.slice.call(document.querySelectorAll('.dur-chip[data-duracao]'));
    var styleButtons = Array.prototype.slice.call(document.querySelectorAll('.style-card'));

    var btnGenerate = document.getElementById('btnGenerate');
    var btnGenerateLabel = document.getElementById('btnGenerateLabel');
    var btnTogglePlay = document.getElementById('btnTogglePlay');
    var btnTogglePlayLabel = document.getElementById('btnTogglePlayLabel');
    var iconPlay = document.getElementById('iconPlay');
    var iconPause = document.getElementById('iconPause');
    var btnReplay = document.getElementById('btnReplay');
    var btnExportVideo = document.getElementById('btnExportVideo');
    var btnExportLabel = document.getElementById('btnExportLabel');
    var exportStatus = document.getElementById('exportStatus');

    var monitorSection = document.getElementById('monitorSection');
    var stageCanvas = document.getElementById('stageCanvas');
    var monitorStatus = document.getElementById('monitorStatus');
    var monitorStatusText = document.getElementById('monitorStatusText');
    var timeReadout = document.getElementById('timeReadout');
    var timelineProgress = document.getElementById('timelineProgress');
    var timelineFill = document.getElementById('timelineFill');
    var liveRegion = document.getElementById('studioLiveRegion');

    var selectedPresetId = 'escala_viral';
    var isGenerating = false;
    var isRecording = false;
    var hasStartedOnce = false;
    var currentDuration = 10.0;
    var selectedDuration = 30;
    var lastGenerated = null;
    var lastGeneratedKey = '';
    var failedNarrationKey = '';
    var player = null;
    var activeRecorder = null;
    var recordedChunks = [];
    var activeExt = 'webm';
    var generateTimerId = null;
    var recordingMode = null;

    function announce(msg) {
      if (!liveRegion) return;
      liveRegion.textContent = '';
      window.setTimeout(function () {
        liveRegion.textContent = msg;
      }, 20);
    }

    function setExportMessage(msg, stateClass) {
      if (!exportStatus) return;
      exportStatus.textContent = msg;
      exportStatus.className = 'export-status' + (stateClass ? ' ' + stateClass : '');
    }

    function updateCounter() {
      var len = temaInput.value.length;
      var max = temaInput.getAttribute('maxlength') || '140';
      temaCounter.textContent = len + ' / ' + max;
    }

    function syncChipSelection() {
      var trimmed = temaInput.value.trim();
      chipButtons.forEach(function (chip) {
        chip.setAttribute('aria-pressed', chip.getAttribute('data-tema') === trimmed ? 'true' : 'false');
      });
    }

    function selectStyleById(presetId) {
      selectedPresetId = presetId || 'escala_viral';
      styleButtons.forEach(function (btn) {
        var match = btn.getAttribute('data-preset-id') === selectedPresetId;
        btn.setAttribute('aria-pressed', match ? 'true' : 'false');
      });
    }

    function showInputError(msg) {
      temaInput.setAttribute('aria-invalid', 'true');
      temaErrorText.textContent = msg;
      temaError.hidden = false;
    }

    function clearInputError() {
      temaInput.setAttribute('aria-invalid', 'false');
      temaError.hidden = true;
    }

    function setMonitorStatus(labelText, isLive) {
      monitorStatusText.textContent = labelText;
      monitorStatus.classList.toggle('is-live', Boolean(isLive));
    }

    function updateTimeline(sec, dur) {
      var safeDur = typeof dur === 'number' && dur > 0 ? dur : 10.0;
      var safeSec = Math.max(0, Math.min(safeDur, typeof sec === 'number' ? sec : 0));
      currentDuration = safeDur;
      var ratio = safeDur > 0 ? safeSec / safeDur : 0;
      timeReadout.textContent = safeSec.toFixed(1) + 's / ' + safeDur.toFixed(1) + 's';
      timelineFill.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      timelineProgress.setAttribute('aria-valuemax', safeDur.toFixed(1));
      timelineProgress.setAttribute('aria-valuenow', safeSec.toFixed(1));
      timelineProgress.setAttribute(
        'aria-valuetext',
        safeSec.toFixed(1) + ' segundos de ' + safeDur.toFixed(1) + ' segundos'
      );
      if (isRecording) {
        var pct = Math.min(100, Math.round(ratio * 100));
        setExportMessage((recordingMode === 'silent' ? 'Gravando video sem voz: ' : 'Gravando vídeo com narração: ') + pct + '%...', 'is-recording');
      }
    }

    function updatePlayButton(isPlaying) {
      btnTogglePlay.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
      btnTogglePlayLabel.textContent = isPlaying ? 'Pausar' : 'Reproduzir';
      iconPlay.toggleAttribute('hidden', Boolean(isPlaying));
      iconPause.toggleAttribute('hidden', !isPlaying);

      if (isPlaying) {
        setMonitorStatus(isRecording ? 'Gravando' : 'Reproduzindo', true);
      } else if (hasStartedOnce) {
        var st = player && typeof player.getState === 'function' ? player.getState() : null;
        var currentSec = st && typeof st.currentTime === 'number' ? st.currentTime : 0;
        var atEnd = currentSec >= currentDuration - 0.05;
        setMonitorStatus(atEnd ? 'Concluído' : 'Pausado', false);
      } else {
        setMonitorStatus('Limpo', false);
      }
    }

    function stopRecordingAndDownload() {
      if (!isRecording) return;
      isRecording = false;
      btnExportVideo.disabled = false;
      btnExportLabel.textContent = 'Gravar e Baixar Vídeo (Limpo)';
      if (activeRecorder && activeRecorder.state !== 'inactive') {
        try {
          activeRecorder.stop();
        } catch (err) {
          setExportMessage('Nao foi possivel finalizar a gravacao neste navegador.', 'is-error');
        }
      }
    }

    function initCanvasEngine() {
      if (!root.StudioStickCanvas || typeof root.StudioStickCanvas.createPlayer !== 'function') {
        setExportMessage('Motor Canvas indisponivel.', 'is-error');
        return;
      }

      player = root.StudioStickCanvas.createPlayer(stageCanvas, {
        watermark: false,
        scale: isPro ? 2 : 1,
        onTimeUpdate: function (sec, dur) {
          updateTimeline(sec, dur);
        },
        onStateChange: function (isPlaying) {
          updatePlayButton(isPlaying);
        },
        onFinish: function () {
          if (isRecording && recordingMode === 'silent') {
            stopRecordingAndDownload();
          } else if (isRecording) {
            setMonitorStatus('Salvando', false);
          } else {
            setMonitorStatus('Concluído', false);
          }
          announce('Animacao concluida.');
        }
      });

      root.__memberPlayer = player;
      var initialTema = temaInput.value.trim() || 'E se voce ganhasse 1 real dobrado todo dia?';
      player.setPreviewStatic({ tema: initialTema, presetId: selectedPresetId, duracao: selectedDuration });
      updateTimeline(0, selectedDuration);
      updatePlayButton(false);
    }

    function refreshStaticIfIdle() {
      var st = player && typeof player.getState === 'function' ? player.getState() : null;
      if (!st || st.playing) return;
      var tema = temaInput.value.trim();
      if (!tema) return;
      player.setPreviewStatic({ tema: tema, presetId: selectedPresetId, duracao: selectedDuration });
      updateTimeline(0, selectedDuration);
      setMonitorStatus('Limpo', false);
    }

    // ------------------------------------------- roteiro + narracao (mesma API da previa)
    function generationKey(tema) {
      return tema + '|' + selectedDuration;
    }

    function setGeneratingUI(on, label) {
      isGenerating = on;
      btnGenerate.disabled = on;
      btnGenerate.classList.toggle('is-loading', on);
      btnGenerate.setAttribute('aria-busy', on ? 'true' : 'false');
      btnGenerateLabel.textContent = on ? (label || 'Criando roteiro e narração...') : 'Gerar Animação Limpa';
    }

    function readyGeneratedFor(tema) {
      if (!lastGenerated || lastGeneratedKey !== generationKey(tema)) return null;
      if (!player || typeof player.isAudioReady !== 'function' || !player.isAudioReady()) return null;
      return lastGenerated;
    }

    async function fetchNarratedScript(tema) {
      var ready = readyGeneratedFor(tema);
      if (ready) return ready;
      var res = await fetch('/api/gerar-roteiro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tema: tema, duracao: selectedDuration })
      });
      var data = null;
      try {
        data = await res.json();
      } catch (err) {
        data = null;
      }
      if (!res.ok || !data || !data.ok || !Array.isArray(data.blocks)) {
        var fail = new Error((data && data.error) || 'GEN_FAILED');
        fail.status = res.status;
        throw fail;
      }
      var audioOk = player && typeof player.loadAudio === 'function' ? await player.loadAudio(data) : false;
      if (!audioOk) throw new Error('NO_AUDIO');
      lastGenerated = data;
      lastGeneratedKey = generationKey(tema);
      return data;
    }

    function narrationFailText(err) {
      if (err && err.status === 429) return 'Muita gente gerando agora e a narração não carregou.';
      return 'A narração não carregou agora.';
    }

    function startPlayback(tema) {
      hasStartedOnce = true;
      player.start({
        tema: tema,
        presetId: selectedPresetId,
        duracao: selectedDuration,
        generated: readyGeneratedFor(tema)
      });
    }

    async function triggerGeneration(scrollToMonitor) {
      if (isGenerating || isRecording) return;
      var tema = temaInput.value.trim();
      if (!tema) {
        showInputError('Digite uma ideia "E se..." antes de gerar a animacao.');
        temaInput.focus();
        return;
      }
      clearInputError();
      if (player && typeof player.unlockAudio === 'function') player.unlockAudio();
      setGeneratingUI(true);
      setMonitorStatus('Preparando', false);

      var failText = '';
      try {
        await fetchNarratedScript(tema);
      } catch (err) {
        failText = narrationFailText(err);
      }
      setGeneratingUI(false);
      if (!player || typeof player.start !== 'function') return;
      startPlayback(tema);

      if (failText) {
        setExportMessage(failText + ' A animação está tocando sem voz. Espere um minuto e gere de novo pra ter a narração.', 'is-error');
      } else {
        setExportMessage('Roteiro e narração prontos. Grave e baixe quando quiser: o vídeo sai com a voz.', 'is-ready');
      }
      if (scrollToMonitor && monitorSection && typeof monitorSection.scrollIntoView === 'function') {
        monitorSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      announce(failText ? 'Animacao iniciada sem narracao.' : 'Animacao com narracao iniciada.');
    }

    function downloadBlob(blob, ext, tema) {
      var url = URL.createObjectURL(blob);
      var fileName = 'studiostick_' + slugify(tema) + '.' + ext;
      var link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 4000);
      return fileName;
    }

    function resetExportButton() {
      isRecording = false;
      recordingMode = null;
      btnExportVideo.disabled = false;
      btnExportLabel.textContent = 'Gravar e Baixar Vídeo (Limpo)';
    }

    async function startBrowserVideoExport() {
      if (isRecording || isGenerating) return;
      var tema = temaInput.value.trim();
      if (!tema) {
        showInputError('Digite uma ideia "E se..." antes de gravar o video.');
        temaInput.focus();
        return;
      }
      clearInputError();
      if (player && typeof player.unlockAudio === 'function') player.unlockAudio();

      var key = generationKey(tema);
      var generated = null;
      var failText = '';
      btnExportVideo.disabled = true;
      setGeneratingUI(true, 'Preparando a narração...');
      setExportMessage('Preparando o roteiro e a narração em pt-BR...', 'is-recording');
      try {
        generated = await fetchNarratedScript(tema);
      } catch (err) {
        failText = narrationFailText(err);
      }
      setGeneratingUI(false);
      btnExportVideo.disabled = false;

      if (!generated || typeof player.record !== 'function') {
        if (failedNarrationKey !== key) {
          // 1a falha: nao grava video mudo sem avisar.
          failedNarrationKey = key;
          setExportMessage(
            failText + ' Espere um minuto e toque em Gravar de novo. Se falhar outra vez, eu baixo o vídeo sem voz.',
            'is-error'
          );
          return;
        }
        failedNarrationKey = '';
        startSilentExport(tema);
        return;
      }
      failedNarrationKey = '';

      isRecording = true;
      recordingMode = 'player';
      hasStartedOnce = true;
      btnExportVideo.disabled = true;
      btnExportLabel.textContent = 'Gravando com voz...';
      setExportMessage('Gravando vídeo com narração: 0%...', 'is-recording');
      player.start({ tema: tema, presetId: selectedPresetId, duracao: selectedDuration, generated: generated });
      try {
        var result = await player.record();
        var ext = /mp4/i.test(result.mimeType || '') ? 'mp4' : 'webm';
        var fileName = downloadBlob(result.blob, ext, tema);
        resetExportButton();
        setMonitorStatus('Concluído', false);
        setExportMessage('Vídeo baixado com narração: ' + fileName + ' (sem marca d\'água).', 'is-ready');
        announce('Download do video com narracao concluido.');
      } catch (err) {
        resetExportButton();
        setExportMessage('Não consegui gravar com a narração neste navegador. Use Chrome, Edge ou Safari atualizado.', 'is-error');
      }
    }

    // Plano B: grava so a imagem quando a narracao falhou duas vezes seguidas.
    function startSilentExport(tema) {
      if (isRecording) return;

      if (!stageCanvas || typeof stageCanvas.captureStream !== 'function' || typeof root.MediaRecorder === 'undefined') {
        setExportMessage(
          'Seu navegador nao suporta gravacao direta via MediaRecorder. Use Chrome, Edge ou Safari atualizado.',
          'is-error'
        );
        return;
      }

      var picked = pickRecorderMime();
      if (!picked) {
        setExportMessage('Codec de video nao suportado neste navegador.', 'is-error');
        return;
      }

      var activeStream = null;
      try {
        activeStream = stageCanvas.captureStream(30);
        var opts = picked.mime ? { mimeType: picked.mime, videoBitsPerSecond: 4500000 } : { videoBitsPerSecond: 4500000 };
        activeExt = picked.ext;
        recordedChunks = [];
        activeRecorder = new root.MediaRecorder(activeStream, opts);
      } catch (err) {
        setExportMessage('Erro ao iniciar gravacao no navegador: ' + err.message, 'is-error');
        return;
      }

      function releaseStreamTracks() {
        if (!activeStream) return;
        try {
          activeStream.getTracks().forEach(function (track) {
            track.stop();
          });
        } catch (e) {
          // ignore
        }
        activeStream = null;
      }

      activeRecorder.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) {
          recordedChunks.push(ev.data);
        }
      };

      activeRecorder.onstop = function () {
        releaseStreamTracks();
        var blobType = picked.mime || (activeExt === 'mp4' ? 'video/mp4' : 'video/webm');
        var blob = new Blob(recordedChunks, { type: blobType });
        var fileName = downloadBlob(blob, activeExt, tema);
        recordingMode = null;

        setExportMessage('Vídeo baixado SEM voz (a narração não carregou): ' + fileName + '. Tente de novo mais tarde pra baixar com a voz.', 'is-error');
        announce('Download do video limpo concluido.');
      };

      window.addEventListener('pagehide', function () {
        if (activeRecorder && activeRecorder.state !== 'inactive') {
          try { activeRecorder.stop(); } catch (e) { /* ignore */ }
        }
        releaseStreamTracks();
      }, { once: true });

      isRecording = true;
      recordingMode = 'silent';
      hasStartedOnce = true;
      btnExportVideo.disabled = true;
      btnExportLabel.textContent = 'Gravando sem voz...';
      setExportMessage('Gravando video sem voz: 0%...', 'is-recording');

      activeRecorder.start(250);
      player.start({ tema: tema, presetId: selectedPresetId, duracao: selectedDuration, generated: null });
    }

    // Wire Studio Controls
    temaInput.addEventListener('input', function () {
      updateCounter();
      syncChipSelection();
      if (temaInput.value.trim().length > 0) {
        clearInputError();
        refreshStaticIfIdle();
      }
    });

    chipButtons.forEach(function (chip) {
      chip.addEventListener('click', function () {
        temaInput.value = chip.getAttribute('data-tema') || '';
        clearInputError();
        updateCounter();
        syncChipSelection();
        refreshStaticIfIdle();
      });
    });

    styleButtons.forEach(function (card, index) {
      card.addEventListener('click', function () {
        var presetId = card.getAttribute('data-preset-id') || 'escala_viral';
        var presetName = card.getAttribute('data-preset-name') || 'Estilo';
        selectStyleById(presetId);
        refreshStaticIfIdle();
        var st = player && typeof player.getState === 'function' ? player.getState() : null;
        if (st && st.playing && !isRecording) {
          startPlayback(temaInput.value.trim());
        }
        announce('Estilo ativado: ' + presetName);
      });

      card.addEventListener('keydown', function (ev) {
        var nextIdx = -1;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
          nextIdx = (index + 1) % styleButtons.length;
        } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
          nextIdx = (index - 1 + styleButtons.length) % styleButtons.length;
        }
        if (nextIdx !== -1) {
          ev.preventDefault();
          styleButtons[nextIdx].focus();
        }
      });
    });

    durationButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRecording || isGenerating) return;
        var dur = Number(btn.getAttribute('data-duracao')) || 30;
        selectedDuration = dur;
        durationButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        failedNarrationKey = '';
        var st = player && typeof player.getState === 'function' ? player.getState() : null;
        if (st && st.playing) player.togglePlay();
        var tema = temaInput.value.trim() || 'E se voce ganhasse 1 real dobrado todo dia?';
        player.setPreviewStatic({ tema: tema, presetId: selectedPresetId, duracao: selectedDuration });
        updateTimeline(0, selectedDuration);
        setMonitorStatus('Limpo', false);
        announce('Duracao do video: ' + dur + ' segundos.');
      });
    });

    btnGenerate.addEventListener('click', function () {
      triggerGeneration(true);
    });

    btnTogglePlay.addEventListener('click', function () {
      if (isRecording) return;
      var tema = temaInput.value.trim();
      if (!hasStartedOnce) {
        if (!tema) {
          showInputError('Digite uma ideia "E se..." antes de reproduzir.');
          temaInput.focus();
          return;
        }
        clearInputError();
        startPlayback(tema);
        return;
      }
      player.togglePlay();
    });

    btnReplay.addEventListener('click', function () {
      if (isRecording) return;
      var tema = temaInput.value.trim();
      if (!tema) {
        showInputError('Digite uma ideia "E se..." antes de repetir.');
        temaInput.focus();
        return;
      }
      clearInputError();
      startPlayback(tema);
    });

    btnExportVideo.addEventListener('click', startBrowserVideoExport);

    // Render 20 Viral Scripts
    var scriptsMount = document.getElementById('scriptsPackGrid');
    if (scriptsMount) {
      ROTEIROS_20.forEach(function (item) {
        var card = createEl('article', 'kit-card');
        var top = createEl('div', 'kit-card-top');
        var header = createEl('div', 'kit-card-header');
        var title = createEl('h3', 'kit-card-title', item.num + '. ' + item.titulo);
        var badge = createEl('span', 'badge badge-free', item.categoria);
        header.appendChild(title);
        header.appendChild(badge);

        var pre = createEl('pre', 'kit-code', item.texto);
        top.appendChild(header);
        top.appendChild(pre);

        var actions = createEl('div', 'kit-actions');
        var btnCopy = createEl('button', 'btn btn-secondary btn-copy', 'Copiar Roteiro');
        btnCopy.type = 'button';
        attachCopyButton(btnCopy, item.titulo + '\n\n' + item.texto, announce);

        var btnLoad = createEl('button', 'btn btn-quiet', 'Testar no Monitor');
        btnLoad.type = 'button';
        btnLoad.addEventListener('click', function () {
          temaInput.value = item.titulo;
          selectStyleById(item.estilo);
          clearInputError();
          updateCounter();
          syncChipSelection();
          triggerGeneration(true);
        });

        actions.appendChild(btnCopy);
        actions.appendChild(btnLoad);

        card.appendChild(top);
        card.appendChild(actions);
        scriptsMount.appendChild(card);
      });
    }

    // Render Free AI Voice Guide
    var voiceMount = document.getElementById('voiceGuideSteps');
    if (voiceMount) {
      GUIA_VOZ_STEPS.forEach(function (step) {
        var card = createEl('article', 'kit-step-card');
        var head = createEl('div', 'kit-step-head');
        head.appendChild(createEl('span', 'kit-step-num', step.num));
        head.appendChild(createEl('h3', 'kit-card-title', step.titulo));
        card.appendChild(head);
        card.appendChild(createEl('p', 'kit-card-meta', step.texto));
        voiceMount.appendChild(card);
      });
    }

    var voiceChecklistCode = document.getElementById('voiceChecklistCode');
    var btnCopyVoiceChecklist = document.getElementById('btnCopyVoiceChecklist');
    if (voiceChecklistCode && btnCopyVoiceChecklist) {
      voiceChecklistCode.textContent = CHECKLIST_VOZ_COPY;
      attachCopyButton(btnCopyVoiceChecklist, CHECKLIST_VOZ_COPY, announce);
    }

    // Render Exclusive Pro Kit (65s Full HD Factory)
    if (isPro) {
      var proPromptsMount = document.getElementById('proPromptsGrid');
      if (proPromptsMount) {
        PRO_PROMPTS.forEach(function (pr) {
          var card = createEl('article', 'kit-card kit-card-accent');
          var top = createEl('div', 'kit-card-top');
          var header = createEl('div', 'kit-card-header');
          header.appendChild(createEl('h3', 'kit-card-title', pr.titulo));
          header.appendChild(createEl('span', 'badge badge-recommended', pr.badge));
          top.appendChild(header);
          top.appendChild(createEl('p', 'kit-card-meta', pr.meta));
          top.appendChild(createEl('pre', 'kit-code', pr.code));

          var actions = createEl('div', 'kit-actions');
          var btnCopy = createEl('button', 'btn btn-primary btn-copy', 'Copiar Prompt Mestre');
          btnCopy.type = 'button';
          attachCopyButton(btnCopy, pr.code, announce);
          actions.appendChild(btnCopy);

          card.appendChild(top);
          card.appendChild(actions);
          proPromptsMount.appendChild(card);
        });
      }

      var archMount = document.getElementById('proArchSteps');
      if (archMount) {
        ARQUITETURA_STEPS.forEach(function (step) {
          var card = createEl('article', 'kit-step-card');
          var head = createEl('div', 'kit-step-head');
          head.appendChild(createEl('span', 'kit-step-num', step.num));
          head.appendChild(createEl('h3', 'kit-card-title', step.titulo));
          card.appendChild(head);
          card.appendChild(createEl('p', 'kit-card-meta', step.texto));
          archMount.appendChild(card);
        });
      }

      var jsonTemplateCode = document.getElementById('proJsonTemplateCode');
      var btnCopyJsonTemplate = document.getElementById('btnCopyJsonTemplate');
      if (jsonTemplateCode && btnCopyJsonTemplate) {
        jsonTemplateCode.textContent = JSON_TEMPLATE_PRO;
        attachCopyButton(btnCopyJsonTemplate, JSON_TEMPLATE_PRO, announce);
      }
    }

    // Accessible Tabs Controller
    var tabButtons = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    var tabPanels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));

    function activateTab(targetBtn) {
      var panelId = targetBtn.getAttribute('aria-controls');
      tabButtons.forEach(function (btn) {
        var active = btn === targetBtn;
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.setAttribute('tabindex', active ? '0' : '-1');
      });
      tabPanels.forEach(function (panel) {
        panel.hidden = panel.id !== panelId;
      });
    }

    tabButtons.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        activateTab(btn);
      });
      btn.addEventListener('keydown', function (ev) {
        var next = -1;
        if (ev.key === 'ArrowRight') next = (idx + 1) % tabButtons.length;
        else if (ev.key === 'ArrowLeft') next = (idx - 1 + tabButtons.length) % tabButtons.length;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = tabButtons.length - 1;
        if (next !== -1) {
          ev.preventDefault();
          activateTab(tabButtons[next]);
          tabButtons[next].focus();
        }
      });
    });

    updateCounter();
    syncChipSelection();
    initCanvasEngine();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMemberApp);
  } else {
    initMemberApp();
  }
})(typeof window !== 'undefined' ? window : globalThis);

// Parâmetros do motor (doc 02, seção 15).
//
// TODOS são hipóteses de projeto [H]: valores iniciais, não números comprovados
// pela ciência. Ficam aqui, num lugar só, para serem calibrados com dados de
// pessoas reais sem mexer nas regras (RN21). Os testes trocam alguns deles para
// provar por que o valor atual foi escolhido (ex.: ALFA_PRECISAO 0,05 x 0,03).
//
// O que é de cada módulo (meta de PPM, precisão mínima, quantos testes em
// quantos dias, revisão, sem ajuda) NÃO fica aqui: vem do banco, pelo
// GET /api/etapas, e chega no motor pelo ContextoMotor.

import type { NivelAjuda } from './tipos'

export const CONFIG_PADRAO = {
  // --- Métricas por tecla (média móvel exponencial) -------------------------
  // novo = antigo + ALFA x (observado - antigo)

  /** 0,03 = "as últimas ~60 tentativas mandam": um erro isolado tira ~3 pontos (achado 2). */
  ALFA_PRECISAO: 0.03,
  ALFA_TEMPO: 0.1,
  /** Tecla nunca vista começa aqui ("não sei ainda"): precisa de ~75 acertos seguidos até 95%. */
  PRECISAO_INICIAL: 0.5,
  /** Intervalo maior que isso é pausa: fica fora das médias e soma no máximo isso na duração. */
  PAUSA_MS: 3000,
  /** Intervalo maior que FATOR x mediana dos intervalos da sessão = travada (hesitação). */
  FATOR_HESITACAO: 2,

  // --- Teste de conclusão (só teste aprova) ---------------------------------
  MIN_CARACTERES_TESTE: 150,
  /** RN14: cada tecla avaliada precisa estar pelo menos aqui, não só a média. */
  PRECISAO_POR_TECLA: 0.95,
  /** Fração máxima de travadas no teste (0,08 = 8%). */
  MAX_HESITACAO: 0.08,

  // --- Estados de domínio por tecla (doc 01, seção 8) -----------------------
  /** Piso de volume para sair de "aquisição" (não é meta!). */
  MIN_TENTATIVAS_TECLA: 75,
  /** Abaixo disso a tecla ainda está em aquisição. */
  PRECISAO_AQUISICAO: 0.9,
  /** Tecla FATOR vezes mais lenta que a mediana das letras = lenta. */
  FATOR_LENTIDAO: 1.5,
  /** Consolidada que cai abaixo disso volta para "em recuperação". */
  PRECISAO_RECUPERACAO: 0.92,
  /** Degrau da escada em que as teclas estáveis viram consolidadas (passou em 1, 3 e 7 dias). */
  NIVEL_REVISAO_CONSOLIDA: 3,

  // --- Revisões espaçadas (doc 01, seção 10) --------------------------------
  /** A escada: dias até a próxima revisão em cada degrau. */
  INTERVALOS_REVISAO: [1, 3, 7, 14, 30, 60] as readonly number[],
  /** Depois da escada: checagem de manutenção a cada tantos dias. */
  MANUTENCAO_DIAS: 90,
  MIN_CARACTERES_REVISAO: 120,
  PRECISAO_REVISAO: 0.95,
  /** Na revisão basta esta fração da meta de PPM do módulo. */
  FRACAO_META_REVISAO: 0.85,
  /** A revisão mede a memória: sem teclado na tela, com a ajuda a um clique (nível 3). */
  AJUDA_NA_REVISAO: 3 as NivelAjuda,

  // --- Geração de conteúdo (doc 02, seção 9) --------------------------------
  /** Itens num treino ou teste quando quem chama não diz quantos. */
  QTD_ITENS_PADRAO: 30,
  /** peso da tecla = (1 + PESO_ERRO x erro) x max(1, lentidão) ^ EXPOENTE_LENTIDAO */
  PESO_ERRO: 10,
  EXPOENTE_LENTIDAO: 2,
  /** Fatias do teste. O reforço fica com o que sobrar do arredondamento (dá 15%). */
  COMPOSICAO_TESTE: { novo: 0.6, revisao: 0.25, reforco: 0.15 },
  /** Quantas teclas mais fracas o reforço do teste mira. */
  QTD_TECLAS_FRACAS: 2,
  /** RN08: só evita as palavras do treino se sobrar pelo menos esta fração do teste. */
  FRACAO_MIN_INEDITAS: 0.5,
  /** Com menos palavras liberadas que isso, o treino é todo de exercício motor (RN12). */
  MIN_PALAVRAS_REAIS: 8,
  /** Tecla com menos palavras que isso ganha exercício motor focado nela (achado 3: J e K). */
  MIN_PALAVRAS_POR_TECLA: 3,
  /** Mínimo de itens motores para cada tecla sem vocabulário. */
  MIN_MOTOR_POR_TECLA: 2,
  /**
   * Cota mínima de cada tecla no treino (DEC-201): fração da "parte igual", que é o total de
   * letras dividido pelo número de teclas. 0,5 = metade. Precisa ficar bem abaixo de 1: perto
   * disso não sobra palavra real, porque o 'a' sozinho é mais de um terço das letras.
   */
  COTA_MINIMA_TREINO: 0.5,
  /** Quantas vezes, no mínimo, o teste pede cada tecla liberada (DEC-202). */
  MIN_VEZES_TECLA_TESTE: 3,
  /** Lista de palavras menor que isso não é repetida para completar a cota do teste. */
  MIN_PALAVRAS_PARA_REPETIR: 3,
  /** Bigrama só ganha peso próprio depois de tantas tentativas. */
  MIN_TENTATIVAS_BIGRAMA: 10,
  /** Tamanho de uma sequência motora (doc 02, seção 9.4). */
  TAMANHO_MOTOR_MIN: 2,
  TAMANHO_MOTOR_MAX: 5,
  /** Numa sequência motora focada, a tecla-alvo é tantas vezes mais provável. */
  PESO_TECLA_ALVO: 4,

  // --- Ajuda visual (doc 01, seção 11) --------------------------------------
  /** Precisão média das teclas do módulo abaixo disso: ajuda completa (nível 1). */
  AJUDA_COMPLETA_ABAIXO: 0.85,
  /** Abaixo disso: ajuda parcial (nível 2). */
  AJUDA_PARCIAL_ABAIXO: 0.92,
  /** Nível 4: erros seguidos na mesma tecla até a dica do dedo aparecer. */
  ERROS_PARA_DICA: 2,

  // --- Recuperação depois de reprovar (doc 01, seção 13) --------------------
  /** Quantas teclas fracas ela mira por vez: as de menor média. */
  QTD_TECLAS_RECUPERACAO: 2,
  /**
   * Quantas vezes cada tecla fraca aparece em cada uma das duas partes de exercício. Com 10,
   * mais as da última parte, são umas 25: quem acerta todas leva a tecla de 90% para 95%.
   */
  RECUPERACAO_VEZES: 10,
  /** Quantos itens tem a última parte, a das palavras reais. */
  RECUPERACAO_PALAVRAS: 10,
  /** O teclado volta nas partes de exercício e sai nas palavras, porque depois vem o teste. */
  AJUDA_NA_RECUPERACAO: { exercicio: 1 as NivelAjuda, palavras: 3 as NivelAjuda },

  // --- Mapa de calor e treino de uma tecla só (H21) -------------------------
  /**
   * Quantas vezes, no mínimo, a tecla escolhida aparece na rodada só dela. Com 30, quem acerta
   * todas leva a tecla de 90% para 96%.
   */
  FOCO_VEZES: 30,
  /** Quantas transições lentas o mapa mostra. */
  QTD_TRANSICOES_MAPA: 3,

  // --- Formatos de treino (H27, doc 01, seção 7.1) --------------------------
  /** O app sorteia entre esta fração dos formatos: os que não saem há mais tempo. */
  FORMATO_FRACAO_DO_SORTEIO: 0.5,
  /** Memória dos dedos: quantas sequências, de quantas letras, e por quanto tempo cada uma aparece. */
  MEMORIA_SEQUENCIAS: 12,
  MEMORIA_LETRAS: 5,
  MEMORIA_MOSTRA_MS: 3000,
  /** Dedo mestre com um par de dedos: quantas letras tem a rodada, divididas por igual entre as teclas. */
  DEDO_MESTRE_LETRAS: 80,
  /**
   * O metrônomo do Ritmo, em batidas por minuto (uma tecla por batida). Ele começa no ritmo do aluno
   * e, sem dados dele, em RITMO_INICIAL. Os botões mudam de RITMO_PASSO em RITMO_PASSO.
   */
  RITMO_INICIAL: 60,
  RITMO_PASSO: 5,
  RITMO_MINIMO: 30,
  RITMO_MAXIMO: 300,

  // --- Aula do módulo (blocos curtos: doc 01, seção 7) ----------------------
  /** Na prática de uma dupla de teclas novas, quantas vezes cada tecla aparece. */
  AULA_VEZES_AQUISICAO: 12,
  /** Na combinação (todas as teclas do módulo juntas), quantas vezes cada uma aparece. */
  AULA_VEZES_COMBINACAO: 10,
  /** Quantas palavras reais a aula mostra: as mais comuns que já dá para digitar (RN10). */
  AULA_PALAVRAS: 10,

  // --- Tela de resultado (H13) ----------------------------------------------
  /** Transição (bigrama) só entra na conta das lentas com tantos acertos na sessão. */
  MIN_ACERTOS_TRANSICAO: 3,
  /** Quantas transições lentas a tela mostra, no máximo. */
  QTD_TRANSICOES_LENTAS: 2,
  /** Tecla que chegou na meta subindo pelo menos isso na sessão ganha destaque (0,03 = 3 pontos). */
  GANHO_DESTAQUE: 0.03,

  // --- Meta mínima diária (H36, DEC-033) ------------------------------------
  /** Quantos minutos por dia, no mínimo, para quem ainda não domina nenhuma tecla. */
  META_BASE_MIN: 5,
  /** A cada tantas teclas dominadas (estáveis ou consolidadas), a meta cresce 1 minuto. */
  META_TECLAS_POR_MINUTO: 4,
  /** A meta para de crescer aqui. Treinar mais que ela pode sempre. */
  META_MAXIMA_MIN: 20,

  // --- Evolução (tela Progresso, H22) ----------------------------------------
  /**
   * "+5 pontos": compara os primeiros dias treinados do período com os últimos, até tantos de cada
   * lado. Com 3, um dia ruim sozinho não manda no número.
   */
  EVOLUCAO_DIAS_COMPARADOS: 3,

  // --- Jogos (H23 e H24) ----------------------------------------------------
  /** Quanto dura uma partida dos jogos com relógio. Pausado, o relógio para. */
  JOGO_DURACAO_MS: 120_000,
  /**
   * Um erro tira o que 2 acertos dão. Assim, quem vai na metade da velocidade sem errar passa quem
   * corre e erra 1 em cada 5 (P01).
   */
  JOGO_PONTOS_ACERTO: 10,
  JOGO_PONTOS_ERRO: 20,
  /** Num jogo de palavras, uma palavra só volta depois de tantas outras. */
  JOGO_SEM_REPETIR: 4,
  /** Quantas letras o Caça às letras pede ao gerador de cada vez. */
  CACA_LETRAS_POR_VEZ: 20,
  /**
   * O anel do Caça às letras: quanto tempo a letra tem para valer ponto. Acertou no tempo, ele
   * aperta; errou ou demorou, ele afrouxa. Com estes dois fatores, o anel para onde a pessoa acerta
   * no tempo umas 6 letras em cada 7, seja ela rápida ou devagar.
   */
  CACA_ANEL_INICIAL_MS: 3000,
  CACA_ANEL_MINIMO_MS: 800,
  CACA_ANEL_MAXIMO_MS: 6000,
  CACA_ANEL_APERTA: 0.97,
  CACA_ANEL_AFROUXA: 1.2,
  /** Modo Relâmpago: quanto dura a partida. */
  CACA_RELAMPAGO_MS: 30_000,
  /**
   * Modo Sobrevivência: o tempo do começo, o máximo que dá para juntar, quanto a certa devolve e
   * quanto o erro tira (o dobro: P01). Cada certa devolve um pouco menos que a anterior: com 0,98, as
   * certas somadas nunca passam de 100 segundos, então toda partida acaba.
   */
  CACA_FOLEGO_INICIAL_MS: 20_000,
  CACA_FOLEGO_MAXIMO_MS: 30_000,
  CACA_FOLEGO_ACERTO_MS: 2000,
  CACA_FOLEGO_QUEDA: 0.98,
  CACA_FOLEGO_ERRO_MS: 4000,
  /** Modo Sem errar: com tantas certas seguidas, a pessoa zerou o modo. */
  CACA_SEM_ERRAR_LETRAS: 200,
  /** Modo Tranquilo: quantas letras tem a partida. */
  CACA_TRANQUILO_LETRAS: 40,
  /** Modo Só as difíceis: quantas teclas, as mais fracas. A sugestão do jogo olha para as mesmas. */
  CACA_QTD_DIFICEIS: 3,
  /** Modo Pisca: quanto tempo a letra fica na tela antes de sumir. */
  CACA_PISCA_MS: 600,
  /** Quantas palavras a Chuva de palavras pede ao gerador de cada vez. */
  CHUVA_PALAVRAS_POR_VEZ: 20,
  /** Com menos palavras liberadas do que isto, o modo fica trancado: elas se repetiriam demais. */
  CHUVA_MIN_PALAVRAS: 8,
  CHUVA_VIDAS: 3,
  /**
   * O ritmo da chuva é o tempo que ela dá para cada tecla. Uma palavra leva o tempo de
   * CHUVA_QUEDA_TECLAS teclas para cair, e a próxima vem quando daria para ter digitado a anterior.
   * A partida começa com CHUVA_FOLGA vezes o tempo que o aluno leva por tecla; sem dados dele, com
   * CHUVA_RITMO_INICIAL_MS.
   */
  CHUVA_QUEDA_TECLAS: 20,
  CHUVA_RITMO_INICIAL_MS: 1200,
  CHUVA_FOLGA: 1.5,
  CHUVA_RITMO_MINIMO_MS: 100,
  CHUVA_RITMO_MAXIMO_MS: 2500,
  /**
   * Como ela se ajusta: estourou na metade de cima do céu sem erro, acelera; quase no chão, ou na metade
   * de baixo com erro, desacelera; caiu, desacelera mais. Assim ela para no ritmo em que a pessoa
   * estoura a palavra no meio do caminho. Erro lá no alto não mexe nela: quem é rápido e erra já perde
   * os pontos, e não precisa de uma chuva mais lenta.
   */
  CHUVA_ALTO: 0.5,
  CHUVA_QUASE_NO_CHAO: 0.7,
  CHUVA_ACELERA: 0.93,
  CHUVA_DESACELERA: 1.1,
  CHUVA_DESACELERA_QUEDA: 1.3,
  /**
   * Caiu no meio da digitação: por este tempo, tecla errada não conta. Os dedos ainda estavam
   * terminando a palavra que caiu.
   */
  CHUVA_TOLERANCIA_MS: 800,
  /** Modo Relâmpago: quanto dura a partida. */
  CHUVA_RELAMPAGO_MS: 30_000,
  /** Modo Tempestade: quanto a chuva acelera a cada palavra. Não tem ritmo mínimo: ela sempre vence. */
  CHUVA_TEMPESTADE_ACELERA: 0.96,
  /** Modo Sem errar: com tantas palavras, a pessoa zerou o modo. */
  CHUVA_SEM_ERRAR_PALAVRAS: 40,
  /** Modo Garoa: quantas palavras tem a partida. */
  CHUVA_GAROA_PALAVRAS: 20,
  /** Modo Só as difíceis: as palavras com tantas teclas, as mais fracas. */
  CHUVA_QTD_DIFICEIS: 3,
  /** Modo Gotas grandes: a partir de quantas letras. */
  CHUVA_LETRAS_GRANDE: 5,
  /**
   * Modo Maré: quanto do céu a água toma no erro e na palavra que cai, quanto ela baixa na palavra sem
   * erro e com quanto a partida acaba. Um erro custa mais que duas palavras certas devolvem (P01).
   */
  CHUVA_MARE_ERRO: 0.06,
  CHUVA_MARE_QUEDA: 0.12,
  CHUVA_MARE_BAIXA: 0.02,
  CHUVA_MARE_FIM: 0.6,
  /** Quantas sequências tem uma partida da Torre de precisão. */
  TORRE_SEQUENCIAS: 12,
  /**
   * O tamanho da sequência, em teclas: começa em TORRE_TECLAS_INICIAL e ganha TORRE_TECLAS_POR_ANDAR a
   * cada andar da torre, até TORRE_TECLAS_MAXIMO. Ela nunca corta uma palavra, então passa um pouco disso.
   */
  TORRE_TECLAS_INICIAL: 6,
  TORRE_TECLAS_POR_ANDAR: 1,
  TORRE_TECLAS_MAXIMO: 30,
  /**
   * O prêmio da sequência perfeita: TORRE_BONUS vezes quantas perfeitas seguidas já são, até
   * TORRE_BONUS_MAXIMO vezes.
   */
  TORRE_BONUS: 20,
  TORRE_BONUS_MAXIMO: 10,
  /** Quantas palavras e exercícios a Torre pede ao gerador de cada vez. */
  TORRE_ITENS_POR_VEZ: 40,
  /** De cada item da sequência, a chance de ser exercício motor no lugar de palavra. */
  TORRE_FRACAO_MOTOR: 0.33,
  /** Modo Rapidinha: quantas sequências. */
  TORRE_RAPIDINHA_SEQUENCIAS: 5,
  /** Modo Arranha-céu: tantas sequências com erro acabam com a partida. Sem elas, vai até o fim. */
  TORRE_ARRANHA_CEU_VIDAS: 3,
  TORRE_ARRANHA_CEU_SEQUENCIAS: 40,
  /** Modo Sem errar: com tantas sequências, a pessoa zerou o modo. */
  TORRE_SEM_ERRAR_SEQUENCIAS: 25,
  /** Modo Só as difíceis: quantas teclas, as mais fracas. */
  TORRE_QTD_DIFICEIS: 3,
  /** Modo De cabeça: a sequência não passa disto, porque mais que isso ninguém guarda. */
  TORRE_DE_CABECA_MAXIMO: 12,
  /**
   * Modo Torre torta, em graus: quanto o erro entorta, quanto a sequência perfeita endireita e com
   * quanto a torre tomba. Um erro custa o que duas perfeitas devolvem (P01).
   */
  TORRE_TORTA_ERRO: 4,
  TORRE_TORTA_ENDIREITA: 2,
  TORRE_TORTA_FIM: 16,
  /** Modo Andares compridos: quantas sequências e o tamanho da primeira. */
  TORRE_COMPRIDOS_SEQUENCIAS: 6,
  TORRE_COMPRIDOS_TECLAS: 20,
  /**
   * Com menos palavras do que isto, elas se repetiriam demais: a sequência é só de exercícios, e o modo Só
   * palavras fica trancado.
   */
  TORRE_MIN_PALAVRAS: 8,

  // --- Dia do aluno ---------------------------------------------------------
  /** O "dia" vira às 4h: treino à 1h da manhã conta para o dia anterior (RN16). */
  HORA_VIRADA_DIA: 4,

  // --- Módulo 0 (posicionamento das mãos, sem nota) -------------------------
  /** No "Testa a casa", quantas vezes cada tecla da casa (e o espaço) acende. */
  VEZES_TECLA_CASA: 2,
}

/** Os parâmetros que as regras usam. Para testar outro valor: { ...CONFIG_PADRAO, ALFA_PRECISAO: 0.05 }. */
export type ConfigMotor = Readonly<typeof CONFIG_PADRAO>

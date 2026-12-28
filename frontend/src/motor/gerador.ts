// Geração de conteúdo (doc 02, seção 9): a prática da aula, o treino adaptativo, a
// recuperação e o teste de conclusão.
//
// Regras que valem sempre:
//   RN01 - só entra palavra que usa teclas já liberadas;
//   RN12 - sequência artificial sai com tipo 'motor', nunca como palavra;
//   RN13 - faltou palavra, completa com exercício motor focado.
//
// E nenhuma tecla liberada some: o treino e o teste têm um mínimo por tecla (H35).

import type { Etapa, Foco } from '@/api/etapas'
import type { ConfigMotor } from './config'
import { medianaTempoDasTeclas } from './dominio'
import { etapaNoIndice, teclasAte } from './estado'
import { embaralhar, soma, sortear, sortearPonderado } from './util'
import type {
  Aleatorio,
  Conteudo,
  ContextoMotor,
  EstadoAluno,
  GrupoTeste,
  ItemConteudo,
  MetricaUnidade,
  ParteRecuperacao,
} from './tipos'

// Mão de cada letra no ABNT2 (para achar as palavras que alternam as mãos)
const MAO_ESQUERDA = new Set('qwertasdfgzxcvb')
const MAO_DIREITA = new Set('yuiophjklçnm')

export interface OpcoesExercicio {
  /** Teclas que o treino pode usar. Padrão: todas as liberadas até o módulo atual. */
  teclas?: readonly string[]
  /** Quantos itens. Padrão: QTD_ITENS_PADRAO. */
  quantidade?: number
  rng?: Aleatorio
}

export interface OpcoesRecuperacao {
  /** As teclas fracas (teclasParaRecuperar): pelo menos uma. */
  alvos: readonly string[]
  /** As teclas já liberadas: nada fora delas aparece (RN01). */
  teclas: readonly string[]
  rng?: Aleatorio
}

export interface OpcoesFoco {
  /** A tecla escolhida no mapa de calor. O espaço não: ele já separa os itens. */
  alvo: string
  /** As teclas já ensinadas: nada fora delas aparece (RN01). */
  teclas: readonly string[]
  rng?: Aleatorio
}

export interface OpcoesLetras {
  /** As teclas já ensinadas: nada fora delas aparece (RN01). O espaço fica de fora. */
  teclas: readonly string[]
  quantidade: number
  /** A última letra que já saiu, para a primeira daqui não ser igual a ela. */
  anterior?: string
  /** Uma letra de cada mão, sempre trocando. Só com teclas das duas mãos (temDuasMaos). */
  alternarMaos?: boolean
  rng?: Aleatorio
}

export interface OpcoesPalavrasSoltas {
  /** As que podem sair, só com teclas já ensinadas (RN01). Pelo menos duas. */
  palavras: readonly string[]
  quantidade: number
  /** O que já saiu, na ordem: as últimas não voltam logo. */
  anteriores?: readonly string[]
  rng?: Aleatorio
}

export interface OpcoesMistura {
  /** As que podem sair, só com teclas já ensinadas (RN01). Menos de duas: só sai exercício. */
  palavras: readonly string[]
  /** As teclas já ensinadas, para os exercícios. */
  teclas: readonly string[]
  quantidade: number
  /** De 0 a 1: a chance de cada item ser exercício motor. */
  fracaoMotor: number
  /** Todo exercício traz uma destas teclas. */
  alvos?: readonly string[]
  /** No exercício, uma letra de cada mão, sempre trocando. */
  alternarMaos?: boolean
  /** O que já saiu, na ordem: os últimos não voltam logo. */
  anteriores?: readonly ItemConteudo[]
  rng?: Aleatorio
}

export interface OpcoesTeste {
  quantidade?: number
  rng?: Aleatorio
  /** Palavras que o teste deve evitar (as do treino que veio antes, RN08). */
  evitar?: readonly string[]
}

/**
 * Peso de uma unidade no sorteio: quanto mais erra e mais lenta em relação às
 * outras, mais aparece. peso = (1 + PESO_ERRO x erro) x max(1, lentidão) ^ EXPOENTE.
 * Ex.: erro de 5% → x1,5; tecla nova (erro 50%) → x6; 1,5 vez mais lenta → x2,25.
 */
export function pesoDaUnidade(
  c: ConfigMotor,
  u: MetricaUnidade | undefined,
  tempoReferencia: number | null,
): number {
  const erro = 1 - (u?.precisao ?? c.PRECISAO_INICIAL)
  const lentidao = u?.tempoMs && tempoReferencia ? u.tempoMs / tempoReferencia : 1
  return (1 + c.PESO_ERRO * erro) * Math.max(1, lentidao) ** c.EXPOENTE_LENTIDAO
}

/**
 * Nota de uma palavra no treino adaptativo: o MAIOR peso entre as letras e os
 * bigramas dela, ou seja, o ponto mais fraco. Com a média, o 'a' (única vogal da
 * linha central) diluía a tecla fraca e ela quase não aparecia (achado 1).
 */
export function notaDaPalavra(
  palavra: string,
  pesoLetra: (letra: string) => number,
  pesoBigrama: (bigrama: string) => number,
): number {
  const letras = [...palavra]
  const pesos = letras.map(pesoLetra)
  for (let i = 1; i < letras.length; i++) pesos.push(pesoBigrama(`${letras[i - 1]}${letras[i]}`))
  return Math.max(...pesos)
}

/** O peso de cada letra e de cada bigrama para este aluno. */
function pesosDoAluno(c: ConfigMotor, estado: EstadoAluno) {
  const referencia = medianaTempoDasTeclas(estado)
  return {
    pesoLetra: (letra: string) => pesoDaUnidade(c, estado.unidades[letra], referencia),
    pesoBigrama: (bigrama: string) => {
      const u = estado.unidades[bigrama]
      return u && u.tentativas >= c.MIN_TENTATIVAS_BIGRAMA ? pesoDaUnidade(c, u, referencia) : 1
    },
  }
}

/** Palavras que só usam as teclas liberadas (RN01). */
function palavrasLiberadas(palavras: readonly string[], letras: readonly string[]): string[] {
  const permitidas = new Set(letras)
  return palavras.filter((palavra) => [...palavra].every((letra) => permitidas.has(letra)))
}

/**
 * TREINO adaptativo: puxa as teclas e bigramas mais fracos.
 * Com vocabulário (pelo menos MIN_PALAVRAS_REAIS palavras liberadas):
 *   1. tecla com menos de MIN_PALAVRAS_POR_TECLA palavras ganha exercício motor
 *      focado nela, na proporção do peso dela (achado 3: J e K);
 *   2. o resto são palavras reais sorteadas pela nota, sem repetir em seguida.
 * Sem vocabulário suficiente: o treino inteiro é exercício motor.
 * No fim, a cota mínima: toda tecla aparece pelo menos COTA_MINIMA_TREINO da parte igual
 * (DEC-035 e DEC-201). O sorteio puxa a tecla fraca; a cota não deixa a rara sumir.
 */
export function gerarExercicio(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  palavras: readonly string[],
  opcoes: OpcoesExercicio = {},
): Conteudo {
  const c = ctx.config
  const {
    teclas = teclasAte(ctx, estado.etapaAtual),
    quantidade = c.QTD_ITENS_PADRAO,
    rng = Math.random,
  } = opcoes

  const letras = teclas.filter((tecla) => tecla !== ' ')
  const { pesoLetra, pesoBigrama } = pesosDoAluno(c, estado)

  const validas = palavrasLiberadas(palavras, letras)
  const itens: ItemConteudo[] = []

  if (validas.length >= c.MIN_PALAVRAS_REAIS) {
    // 1) Teclas sem vocabulário suficiente: exercício motor focado nelas
    const semVocabulario = letras.filter(
      (letra) => validas.filter((p) => p.includes(letra)).length < c.MIN_PALAVRAS_POR_TECLA,
    )
    const pesoTotal = soma(letras.map(pesoLetra))
    const pesoSemVocabulario = soma(semVocabulario.map(pesoLetra))
    const qtdMotor = semVocabulario.length
      ? Math.max(
          c.MIN_MOTOR_POR_TECLA * semVocabulario.length,
          Math.round((quantidade * pesoSemVocabulario) / pesoTotal),
        )
      : 0
    for (let i = 0; i < qtdMotor; i++) {
      itens.push({ texto: sequenciaFocada(c, semVocabulario, letras, rng), tipo: 'motor' })
    }

    // 2) Palavras reais sorteadas pela nota (o ponto mais fraco de cada uma)
    const notas = validas.map((p) => notaDaPalavra(p, pesoLetra, pesoBigrama))
    const escolhidas: string[] = []
    while (escolhidas.length < quantidade - qtdMotor) {
      const palavra = sortearPonderado(validas, notas, rng)
      if (palavra !== escolhidas[escolhidas.length - 1]) escolhidas.push(palavra) // nunca a mesma em seguida
    }
    for (const palavra of escolhidas) itens.push({ texto: palavra, tipo: 'palavra' })
    embaralhar(itens, rng)
  } else {
    const pesosDasLetras = letras.map(pesoLetra)
    while (itens.length < quantidade) {
      itens.push({ texto: sequenciaMotora(c, letras, pesosDasLetras, rng), tipo: 'motor' })
    }
  }
  completarCota(c, itens, letras, rng, {
    minimo: (total) => (c.COTA_MINIMA_TREINO * total) / letras.length,
    novoItem: (texto) => ({ texto, tipo: 'motor' }),
  })
  separarRepetidos(itens)
  return { texto: itens.map((item) => item.texto).join(' '), itens }
}

/**
 * RECUPERAÇÃO de quem reprovou (doc 01, seção 13): um treino curto, feito só em cima das teclas
 * fracas, em três partes:
 *   vizinhas  cada tecla fraca com as outras da mesma mão ("kj", "lk", "kçk");
 *   maos      cada uma alternando com a outra mão ("kd", "skf");
 *   palavras  palavras reais com elas.
 * No módulo 1 só existe uma mão: a primeira parte fica com as repetições da segunda.
 * Tecla sem palavra suficiente (o K, na linha central) completa a última parte com exercício
 * com ela e palavras das outras teclas, meio a meio, para terminar digitando de verdade.
 */
export function gerarRecuperacao(
  ctx: ContextoMotor,
  palavras: readonly string[],
  { alvos, teclas, rng = Math.random }: OpcoesRecuperacao,
): Conteudo {
  const c = ctx.config
  const letras = teclas.filter((tecla) => tecla !== ' ')
  const duasMaos = alternaMaos(letras.join(''))

  const exercicios = (parte: ParteRecuperacao, mesmaMao: boolean, vezes: number) => {
    const itens: ItemConteudo[] = []
    for (const alvo of alvos) {
      const pares = letras.filter(
        (letra) =>
          letra !== alvo && (MAO_ESQUERDA.has(letra) === MAO_ESQUERDA.has(alvo)) === mesmaMao,
      )
      for (const texto of sequenciasCom(c, alvo, pares, vezes, rng)) {
        itens.push({ texto, tipo: 'motor', parte })
      }
    }
    return embaralhar(itens, rng)
  }

  const partes = [
    exercicios('vizinhas', true, c.RECUPERACAO_VEZES * (duasMaos ? 1 : 2)),
    duasMaos ? exercicios('maos', false, c.RECUPERACAO_VEZES) : [],
    embaralhar(palavrasDaRecuperacao(c, palavras, alvos, letras, rng), rng),
  ]
  partes.forEach(separarRepetidos)
  const itens = partes.flat()
  return { texto: itens.map((item) => item.texto).join(' '), itens }
}

/**
 * TREINO DE UMA TECLA SÓ, a escolhida no mapa de calor: só exercício motor, com ela em todos os
 * itens e alternando com as outras ("kjk", "dkd"). Nunca duas vezes seguidas, porque repetir a
 * mesma tecla em seguida atrapalha a aquisição (doc 01, seção 4).
 */
export function gerarFoco(
  ctx: ContextoMotor,
  { alvo, teclas, rng = Math.random }: OpcoesFoco,
): Conteudo {
  const letras = teclas.filter((tecla) => tecla !== ' ')
  const itens: ItemConteudo[] = sequenciasCom(
    ctx.config,
    alvo,
    letras,
    ctx.config.FOCO_VEZES,
    rng,
  ).map((texto) => ({ texto, tipo: 'motor' }))
  separarRepetidos(itens)
  return { texto: itens.map((item) => item.texto).join(' '), itens }
}

/**
 * LETRAS SOLTAS, para os jogos de achar a tecla: cada item é uma letra só, e as mais fracas saem
 * mais. Nunca a mesma duas vezes seguidas.
 */
export function gerarLetras(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  { teclas, quantidade, anterior, alternarMaos = false, rng = Math.random }: OpcoesLetras,
): ItemConteudo[] {
  const referencia = medianaTempoDasTeclas(estado)
  const letras = teclas.filter((tecla) => tecla !== ' ')
  const itens: ItemConteudo[] = []
  let ultima = anterior
  while (itens.length < quantidade) {
    const podem = letras.filter(
      (letra) =>
        letra !== ultima &&
        !(alternarMaos && ultima && MAO_ESQUERDA.has(letra) === MAO_ESQUERDA.has(ultima)),
    )
    const pesos = podem.map((letra) =>
      pesoDaUnidade(ctx.config, estado.unidades[letra], referencia),
    )
    ultima = sortearPonderado(podem, pesos, rng)
    itens.push({ texto: ultima, tipo: 'motor' })
  }
  return itens
}

/**
 * PALAVRAS SOLTAS, para os jogos de palavras: só palavra real, e as que têm as teclas mais fracas saem
 * mais. Uma palavra só volta depois de JOGO_SEM_REPETIR outras.
 */
export function gerarPalavrasSoltas(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  { palavras, quantidade, anteriores = [], rng = Math.random }: OpcoesPalavrasSoltas,
): ItemConteudo[] {
  const c = ctx.config
  const { pesoLetra, pesoBigrama } = pesosDoAluno(c, estado)
  const notas = new Map(palavras.map((p) => [p, notaDaPalavra(p, pesoLetra, pesoBigrama)]))
  // Com pouca palavra, espera menos: sempre sobram pelo menos duas para sortear
  const espera = Math.max(1, Math.min(c.JOGO_SEM_REPETIR, palavras.length - 2))
  const saiu = [...anteriores]
  for (let i = 0; i < quantidade; i++) {
    const recentes = saiu.slice(-espera)
    const podem = palavras.filter((palavra) => !recentes.includes(palavra))
    const pesos = podem.map((palavra) => notas.get(palavra)!)
    saiu.push(sortearPonderado(podem, pesos, rng))
  }
  return saiu.slice(anteriores.length).map((texto) => ({ texto, tipo: 'palavra' }))
}

/**
 * MISTURA de palavras e exercícios motores, para os jogos de sequência: "sala kjç falsa". As teclas mais
 * fracas saem mais nos dois, e o exercício traz as que quase não têm palavra (o K). Nenhum item volta
 * antes de JOGO_SEM_REPETIR outros, a não ser que falte palavra.
 */
export function gerarMistura(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  opcoes: OpcoesMistura,
): ItemConteudo[] {
  const { palavras, teclas, quantidade, fracaoMotor, alvos, alternarMaos } = opcoes
  const { anteriores = [], rng = Math.random } = opcoes
  const c = ctx.config
  const letras = teclas.filter((tecla) => tecla !== ' ')
  const saiu = [...anteriores]
  const recentes = () => saiu.slice(-c.JOGO_SEM_REPETIR).map((item) => item.texto)

  const exercicio = (): ItemConteudo => {
    const jaSairam = recentes()
    let texto: string
    do {
      texto = alvos
        ? sequenciaAlternada(c, sortear(alvos, rng), letras, rng)
        : gerarLetras(ctx, estado, { teclas, quantidade: tamanhoMotor(c, rng), alternarMaos, rng })
            .map((item) => item.texto)
            .join('')
    } while (jaSairam.includes(texto))
    return { texto, tipo: 'motor' }
  }

  while (saiu.length < anteriores.length + quantidade) {
    if (palavras.length < 2 || rng() < fracaoMotor) saiu.push(exercicio())
    else {
      const anterioresTexto = saiu.map((item) => item.texto)
      saiu.push(
        ...gerarPalavrasSoltas(ctx, estado, {
          palavras,
          quantidade: 1,
          anteriores: anterioresTexto,
          rng,
        }),
      )
    }
  }
  return saiu.slice(anteriores.length)
}

/** A última parte da recuperação, dividida por igual entre as teclas fracas. */
function palavrasDaRecuperacao(
  c: ConfigMotor,
  palavras: readonly string[],
  alvos: readonly string[],
  letras: readonly string[],
  rng: Aleatorio,
): ItemConteudo[] {
  const validas = palavrasLiberadas(palavras, letras)
  const itens: ItemConteudo[] = []
  const usadas = new Set<string>()
  const porPalavras = (lista: readonly string[], n: number) => {
    // Prefere as que ainda não saíram: "faça" serve para o F e para o Ç
    const novas = lista.filter((palavra) => !usadas.has(palavra))
    const escolhidas = sortearSemRepetir(c, novas.length > 0 ? novas : lista, n, rng)
    for (const texto of escolhidas) {
      usadas.add(texto)
      itens.push({ texto, tipo: 'palavra', parte: 'palavras' })
    }
  }

  alvos.forEach((alvo, i) => {
    const comeco = itens.length
    const cota = Math.ceil((c.RECUPERACAO_PALAVRAS - i) / alvos.length)
    const faltam = () => cota - (itens.length - comeco)
    porPalavras(
      validas.filter((palavra) => palavra.includes(alvo)),
      cota,
    )
    porPalavras(validas, Math.floor(faltam() / 2))
    while (faltam() > 0) {
      const texto = sequenciaAlternada(c, alvo, letras, rng)
      itens.push({ texto, tipo: 'motor', parte: 'palavras' })
    }
  })
  return itens
}

/**
 * PRÁTICA da aula (doc 01, seção 7: aquisição e combinação): exercício motor em que cada
 * tecla aparece o mesmo número de vezes. As letras saem em rodadas embaralhadas com uma de
 * cada, então a mesma tecla nunca vem três vezes seguidas: nada de "ffff" (Vleugels, 2020).
 */
export function gerarPratica(
  ctx: ContextoMotor,
  teclas: readonly string[],
  vezes: number,
  rng: Aleatorio = Math.random,
): Conteudo {
  const c = ctx.config
  const letras = teclas.filter((tecla) => tecla !== ' ')
  const sorteadas = Array.from({ length: vezes }, () => embaralhar([...letras], rng)).flat()

  const itens: ItemConteudo[] = []
  while (sorteadas.length > 0) {
    let tamanho = tamanhoMotor(c, rng)
    // Se fosse sobrar um pedaço curto demais para virar item, este item leva tudo
    if (sorteadas.length - tamanho < c.TAMANHO_MOTOR_MIN) tamanho = sorteadas.length
    itens.push({ texto: sorteadas.splice(0, tamanho).join(''), tipo: 'motor' })
  }
  separarRepetidos(itens)
  return { texto: itens.map((item) => item.texto).join(' '), itens }
}

/**
 * PALAVRAS REAIS da aula: as mais comuns que as teclas liberam (RN01, RN10), uma vez cada,
 * em ordem sorteada. Espera a lista da mais comum para a mais rara, como a API manda.
 */
export function gerarPalavras(
  palavras: readonly string[],
  teclas: readonly string[],
  quantidade: number,
  rng: Aleatorio = Math.random,
): Conteudo {
  const escolhidas = embaralhar(palavrasLiberadas(palavras, teclas).slice(0, quantidade), rng)
  return {
    texto: escolhidas.join(' '),
    itens: escolhidas.map((texto) => ({ texto, tipo: 'palavra' })),
  }
}

/**
 * TESTE de conclusão (RN04, RN05, RN08, RN13): 60% novo, 25% revisão e 15%
 * reforço das teclas mais fracas.
 * - "Novo" depende do foco do módulo: palavras com as teclas novas ('novas'),
 *   palavras que usam as duas mãos ('alternancia') ou qualquer palavra ('tudo').
 * - Evita as palavras do treino quando sobra vocabulário (RN08) e não repete
 *   palavra enquanto houver palavra que ainda não apareceu. Com pouca palavra
 *   liberada, repete palavras reais em vez de trocar por exercício motor (DEC-097).
 * - A sobra de uma fatia passa para a próxima. O que ainda faltar no fim vira
 *   exercício motor focado nas teclas mais fracas, até o teste ter pelo menos
 *   MIN_CARACTERES_TESTE caracteres (DEC-096).
 * - Toda tecla liberada é pedida pelo menos MIN_VEZES_TECLA_TESTE vezes (DEC-202): sem
 *   isso, o K, que não tem palavra na linha central, era aprovado sem cair no teste.
 */
export function gerarTeste(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  palavras: readonly string[],
  opcoes: OpcoesTeste = {},
): Conteudo {
  const c = ctx.config
  const { quantidade = c.QTD_ITENS_PADRAO, rng = Math.random, evitar = [] } = opcoes
  const indice = Math.min(estado.etapaAtual, ctx.etapas.length - 1)
  const etapa = etapaNoIndice(ctx, indice)
  const letras = teclasAte(ctx, indice).filter((tecla) => tecla !== ' ')

  const validas = palavrasLiberadas(palavras, letras)
  const jaUsadas = new Set(evitar)
  const ineditas = validas.filter((p) => !jaUsadas.has(p))
  const base = ineditas.length >= quantidade * c.FRACAO_MIN_INEDITAS ? ineditas : validas

  const ehNovo = criterioDeNovo(
    etapa.foco,
    etapa.teclasNovas.filter((tecla) => tecla !== ' '),
  )
  const fracas = teclasMaisFracas(c, estado, letras, c.QTD_TECLAS_FRACAS)

  const cotaNovo = Math.round(quantidade * c.COMPOSICAO_TESTE.novo)
  const cotaRevisao = Math.round(quantidade * c.COMPOSICAO_TESTE.revisao)
  const grupos: { nome: GrupoTeste; lista: string[]; cota: number }[] = [
    { nome: 'novo', lista: base.filter(ehNovo), cota: cotaNovo },
    {
      nome: 'revisao',
      // No foco 'tudo' (consolidação) toda palavra é "nova": a revisão sorteia da base inteira
      lista: etapa.foco === 'tudo' ? base : base.filter((p) => !ehNovo(p)),
      cota: cotaRevisao,
    },
    {
      nome: 'reforco',
      lista: base.filter((p) => [...p].some((letra) => fracas.includes(letra))),
      cota: quantidade - cotaNovo - cotaRevisao, // o reforço fica com o resto
    },
  ]

  const itens: ItemConteudo[] = []
  const usadas = new Set<string>()
  let sobra = 0
  for (const grupo of grupos) {
    const cota = grupo.cota + sobra
    // Prefere palavras que ainda não apareceram neste teste
    const disponiveis = grupo.lista.filter((p) => !usadas.has(p))
    const escolhidas = sortearSemRepetir(
      c,
      disponiveis.length ? disponiveis : grupo.lista,
      cota,
      rng,
    )
    for (const palavra of escolhidas) {
      usadas.add(palavra)
      itens.push({ texto: palavra, tipo: 'palavra', grupo: grupo.nome })
    }
    sobra = cota - escolhidas.length // passa para a próxima fatia
  }

  // RN13: o que faltou depois do reforço vira exercício motor nas teclas mais fracas.
  // E o teste nunca nasce curto: se o texto não chega a MIN_CARACTERES_TESTE (pouca
  // palavra liberada, ou só exercício motor), entra mais exercício motor.
  const motor = (): ItemConteudo => ({
    texto: sequenciaFocada(c, fracas, letras, rng),
    tipo: 'motor',
    grupo: 'motor',
  })
  while (itens.length < quantidade) itens.push(motor())
  completarCota(c, itens, letras, rng, {
    minimo: () => c.MIN_VEZES_TECLA_TESTE,
    novoItem: (texto) => ({ texto, tipo: 'motor', grupo: 'motor' }),
  })
  while (tamanhoDoTexto(itens) < c.MIN_CARACTERES_TESTE) itens.push(motor())
  embaralhar(itens, rng)
  separarRepetidos(itens)
  return { texto: itens.map((item) => item.texto).join(' '), itens }
}

interface Cota {
  /** Quantas vezes cada tecla precisa aparecer, dado o total de letras do conteúdo. */
  minimo: (totalDeLetras: number) => number
  novoItem: (texto: string) => ItemConteudo
}

/**
 * Cota mínima por tecla (DEC-035): enquanto alguma tecla estiver abaixo do mínimo, um
 * exercício motor com ela entra no lugar de uma palavra que não faz falta para tecla
 * nenhuma. Assim a quantidade de itens não muda. Só se nenhuma palavra puder sair (tudo já
 * é exercício, por exemplo) o exercício entra a mais. Mexe na lista recebida.
 */
function completarCota(
  c: ConfigMotor,
  itens: ItemConteudo[],
  letras: readonly string[],
  rng: Aleatorio,
  { minimo, novoItem }: Cota,
): void {
  for (;;) {
    const vezes = contarLetras(itens.map((item) => item.texto).join(''))
    const piso = minimo(soma([...vezes.values()]))
    const emFalta = letras.filter((letra) => (vezes.get(letra) ?? 0) < piso)
    if (emFalta.length === 0) return

    const podeSair = (item: ItemConteudo) =>
      item.tipo === 'palavra' &&
      [...contarLetras(item.texto)].every(([letra, n]) => (vezes.get(letra) ?? 0) - n >= piso)
    const candidatos = [...itens.keys()].filter((i) => podeSair(itens[i] as ItemConteudo))
    const exercicio = novoItem(sequenciaDaCota(c, emFalta, letras, rng))
    if (candidatos.length > 0) itens[sortear(candidatos, rng)] = exercicio
    else itens.push(exercicio)
  }
}

/** Quantas vezes cada letra aparece no texto. */
function contarLetras(texto: string): Map<string, number> {
  const vezes = new Map<string, number>()
  for (const letra of texto) vezes.set(letra, (vezes.get(letra) ?? 0) + 1)
  return vezes
}

/**
 * Nunca o mesmo item duas vezes seguidas (doc 01, seção 4: repetir o estímulo em
 * seguida atrapalha a aquisição). O embaralhamento pode colar dois iguais; aqui,
 * cada repetição colada troca de lugar com o primeiro item (de preferência mais à
 * frente) que não cria outra repetição. Mexe na lista recebida.
 */
export function separarRepetidos(itens: ItemConteudo[]): void {
  const texto = (i: number) => itens[i]?.texto
  const semVizinhoIgual = (i: number) => texto(i) !== texto(i - 1) && texto(i) !== texto(i + 1)
  for (let i = 1; i < itens.length; i++) {
    if (texto(i) !== texto(i - 1)) continue
    // Candidatos: primeiro os que vêm depois, depois os que vêm antes
    const candidatos = [...itens.keys()]
      .filter((j) => j > i)
      .concat([...itens.keys()].filter((j) => j < i - 1))
    for (const j of candidatos) {
      trocar(itens, i, j)
      if (semVizinhoIgual(i) && semVizinhoIgual(j)) break
      trocar(itens, i, j) // não serviu: desfaz e tenta o próximo
    }
  }
}

/** Quantos caracteres a pessoa digita: os itens mais um espaço entre cada dois. */
function tamanhoDoTexto(itens: readonly ItemConteudo[]): number {
  return soma(itens.map((item) => [...item.texto].length)) + Math.max(0, itens.length - 1)
}

function trocar<T>(lista: T[], i: number, j: number): void {
  ;[lista[i], lista[j]] = [lista[j] as T, lista[i] as T]
}

/**
 * As palavras que são a cara do módulo, na ordem em que vieram: com as teclas novas, com as
 * duas mãos ou qualquer uma, conforme o foco. É o mesmo critério da fatia "novo" do teste.
 */
export function palavrasDoModulo(etapa: Etapa, palavras: readonly string[]): string[] {
  const novas = etapa.teclasNovas.filter((tecla) => tecla !== ' ')
  return palavras.filter(criterioDeNovo(etapa.foco, novas))
}

/** O que conta como "conteúdo novo" no teste, conforme o foco do módulo. */
function criterioDeNovo(foco: Foco, novasLetras: readonly string[]): (palavra: string) => boolean {
  if (foco === 'alternancia') return alternaMaos
  if (foco === 'tudo') return () => true
  return (palavra) => [...palavra].some((letra) => novasLetras.includes(letra))
}

/** A palavra usa as duas mãos? */
export function alternaMaos(palavra: string): boolean {
  let esquerda = false
  let direita = false
  for (const letra of palavra) {
    if (MAO_ESQUERDA.has(letra)) esquerda = true
    else if (MAO_DIREITA.has(letra)) direita = true
  }
  return esquerda && direita
}

/** Há letra das duas mãos entre estas teclas? */
export function temDuasMaos(teclas: readonly string[]): boolean {
  return alternaMaos(teclas.join(''))
}

/** As k letras de maior peso (as mais fracas do aluno), da pior para a melhor. */
export function teclasMaisFracas(
  c: ConfigMotor,
  estado: EstadoAluno,
  letras: readonly string[],
  k: number,
): string[] {
  const referencia = medianaTempoDasTeclas(estado)
  const peso = (letra: string) => pesoDaUnidade(c, estado.unidades[letra], referencia)
  return [...letras].sort((a, b) => peso(b) - peso(a)).slice(0, k)
}

/** Sorteia até n palavras sem repetir; se a lista for menor que n, repete o mínimo possível. */
function sortearSemRepetir(
  c: ConfigMotor,
  lista: readonly string[],
  n: number,
  rng: Aleatorio,
): string[] {
  if (!lista.length || n <= 0) return []
  const saida: string[] = []
  while (saida.length < n) {
    const rodada = embaralhar([...lista], rng)
    saida.push(...rodada.slice(0, n - saida.length))
    if (lista.length < c.MIN_PALAVRAS_PARA_REPETIR) break // pouca palavra: não enche de repetição
  }
  return saida
}

/** Sequência motora com as teclas-alvo PESO_TECLA_ALVO vezes mais prováveis e pelo menos uma delas. */
function sequenciaFocada(
  c: ConfigMotor,
  alvos: readonly string[],
  letras: readonly string[],
  rng: Aleatorio,
): string {
  if (!letras.some((letra) => alvos.includes(letra))) {
    throw new Error('sequenciaFocada: nenhuma tecla-alvo está entre as teclas liberadas.')
  }
  const pesos = letras.map((letra) => (alvos.includes(letra) ? c.PESO_TECLA_ALVO : 1))
  let sequencia: string
  do sequencia = sequenciaMotora(c, letras, pesos, rng)
  while (![...sequencia].some((letra) => alvos.includes(letra)))
  return sequencia
}

/**
 * Sequência da cota: uma tecla em falta, uma qualquer, uma em falta... ("kfk", "çjkd").
 * Rende mais que a sequência focada e nunca pede a mesma tecla duas vezes seguidas.
 */
function sequenciaDaCota(
  c: ConfigMotor,
  emFalta: readonly string[],
  letras: readonly string[],
  rng: Aleatorio,
): string {
  const tamanho = tamanhoMotor(c, rng)
  const sequencia: string[] = []
  while (sequencia.length < tamanho) {
    const lista = sequencia.length % 2 === 0 ? emFalta : letras
    const anterior = sequencia[sequencia.length - 1]
    sequencia.push(
      sortear(
        lista.filter((letra) => letra !== anterior),
        rng,
      ),
    )
  }
  return sequencia.join('')
}

/** Sequências alternadas até o alvo ter aparecido pelo menos tantas vezes. */
function sequenciasCom(
  c: ConfigMotor,
  alvo: string,
  pares: readonly string[],
  vezes: number,
  rng: Aleatorio,
): string[] {
  const sequencias: string[] = []
  let feitas = 0
  while (feitas < vezes) {
    const texto = sequenciaAlternada(c, alvo, pares, rng)
    feitas += contarLetras(texto).get(alvo) ?? 0
    sequencias.push(texto)
  }
  return sequencias
}

/** Sequência da recuperação e do treino de uma tecla: a tecla escolhida alternando com as outras, começando por qualquer uma. */
function sequenciaAlternada(
  c: ConfigMotor,
  alvo: string,
  pares: readonly string[],
  rng: Aleatorio,
): string {
  const sequencia = [...sequenciaDaCota(c, [alvo], pares, rng)]
  // A da cota sempre começa pela tecla em falta: metade das vezes sai ao contrário ("kj" e "jk")
  return (rng() < 0.5 ? sequencia.reverse() : sequencia).join('')
}

/** Sequência artificial de TAMANHO_MOTOR_MIN a TAMANHO_MOTOR_MAX letras (doc 02, seção 9.4). */
function sequenciaMotora(
  c: ConfigMotor,
  letras: readonly string[],
  pesos: readonly number[],
  rng: Aleatorio,
): string {
  const tamanho = tamanhoMotor(c, rng)
  let sequencia = ''
  for (let i = 0; i < tamanho; i++) sequencia += sortearPonderado(letras, pesos, rng)
  return sequencia
}

/** O tamanho de uma sequência motora, sorteado de TAMANHO_MOTOR_MIN a TAMANHO_MOTOR_MAX. */
function tamanhoMotor(c: ConfigMotor, rng: Aleatorio): number {
  const variacao = c.TAMANHO_MOTOR_MAX - c.TAMANHO_MOTOR_MIN + 1
  return c.TAMANHO_MOTOR_MIN + Math.floor(rng() * variacao)
}

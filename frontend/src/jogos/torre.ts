// Torre de precisão (Precisão): cada sequência inteira sem erro sobe um andar, e errar derruba um. Não
// tem relógio em nenhum modo.
//
// Uma sequência é um pedaço do texto da partida: "sala kjç falsa ". O espaço do fim confirma, como na
// Chuva de palavras. O tamanho dela é contado em teclas e depende da altura da torre: subiu, a próxima é
// mais comprida; caiu, é mais curta. É assim que a dificuldade se ajusta sozinha.
//
// Errou no meio: a torre cai na hora, e a pessoa termina a sequência, que não sobe mais. Por mais erros
// que ela tenha, só cai uma vez.
//
// São vários modos com as mesmas regras de ponto, e cada um muda uma coisa (Variacao). Modo novo: mais
// uma variação aqui e o cartão no catalogo.ts.
import {
  alternaMaos,
  errosSeguidos,
  gerarMistura,
  teclasMaisFracas,
  type ConfigMotor,
} from '@/motor'
import { descontarErro, PLACAR_ZERADO, somarCerta } from './pontos'
import type { Altura, IdDoModo, Jogo, Partida, Placar } from './tipos'

/** A sequência da vez e o que já aconteceu com a torre. */
interface Obra {
  /** Onde a sequência da vez começa no texto da partida. */
  inicio: number
  /** Quantas teclas dela já saíram certas, contando os espaços. */
  feitas: number
  /** Ela acaba no primeiro espaço a partir de tantas teclas. */
  meta: number
  /** Já houve erro nela: não sobe mais. */
  errou: boolean
  /** Quantas sequências a pessoa já terminou, com e sem erro. */
  terminadas: number
  /** Quantas tiveram erro. */
  quedas: number
  /** Quantos graus a torre entortou. Só no modo Torre torta. */
  graus: number
}

interface PlacarDaTorre extends Placar {
  altura: Altura
  obra: Obra
}

/** Uma palavra ou um exercício da sequência, para o desenho. */
export interface Bloco {
  motor: boolean
  letras: readonly LetraDoBloco[]
}

export interface LetraDoBloco {
  /** Onde ela está no texto da partida. */
  posicao: number
  letra: string
  /** Não aparece: a pessoa digita de cabeça. */
  escondida: boolean
}

/** As regras de um modo, com o que só o desenho deste jogo usa. */
export interface ModoDaTorre extends Jogo {
  /** A sequência da vez, com o espaço no fim de cada bloco. */
  blocos(partida: Partida): Bloco[]
  /** A sequência da vez já teve erro? */
  errou(partida: Partida): boolean
  /** Quantos graus a torre entortou. null = neste modo ela não entorta. */
  graus(partida: Partida): number | null
}

interface Variacao {
  id: IdDoModo
  /** A partida acaba depois de tantas sequências, com ou sem erro. */
  sequencias: (c: ConfigMotor) => number
  /** O tamanho da primeira sequência, em teclas. Sem isto, TORRE_TECLAS_INICIAL. */
  comeca?: (c: ConfigMotor) => number
  /** Até onde a sequência cresce. Sem isto, TORRE_TECLAS_MAXIMO. */
  cresceAte?: (c: ConfigMotor) => number
  /** Quantos andares a queda de número n derruba. Sem isto, um. */
  derruba?: (n: number) => number
  /** Tantas sequências com erro acabam com a partida. */
  vidas?: (c: ConfigMotor) => number
  /** O primeiro erro derruba a torre inteira e acaba com a partida. */
  semErro?: boolean
  /** Começou a digitar, o resto da sequência some. */
  deCabeca?: boolean
  /** O erro entorta em vez de derrubar, e a sequência perfeita endireita. */
  torta?: boolean
  /** De onde saem as sequências. Sem isto, de todas as palavras e teclas liberadas. */
  conteudo?: 'dificeis' | 'duas-maos' | 'so-palavras'
}

/** Mais do que a sequência mais comprida: ela sempre está inteira no texto. */
const RESERVA = 80

function criarModo(modo: Variacao): ModoDaTorre {
  /** Quantas teclas tem a próxima sequência, com a torre nesta altura. */
  function tamanho(c: ConfigMotor, andares: number): number {
    const comeco = modo.comeca?.(c) ?? c.TORRE_TECLAS_INICIAL
    const maximo = modo.cresceAte?.(c) ?? c.TORRE_TECLAS_MAXIMO
    return Math.min(maximo, comeco + andares * c.TORRE_TECLAS_POR_ANDAR)
  }

  /** O primeiro erro da sequência. */
  function cair(c: ConfigMotor, placar: PlacarDaTorre): PlacarDaTorre {
    const { altura, obra, vidas } = placar
    const quedas = obra.quedas + 1
    const derruba = modo.semErro ? altura.andares : (modo.derruba?.(quedas) ?? 1)
    return {
      ...placar,
      vidas: vidas && { ...vidas, restam: vidas.restam - 1 },
      altura: { ...altura, andares: Math.max(0, altura.andares - derruba), perfeitas: 0 },
      obra: { ...obra, errou: true, quedas },
    }
  }

  /** O espaço do fim: a sequência perfeita sobe um andar, e vem a próxima. */
  function terminar(c: ConfigMotor, placar: PlacarDaTorre): PlacarDaTorre {
    const { obra } = placar
    let { altura, pontos } = placar
    let { graus } = obra
    if (!obra.errou) {
      const andares = altura.andares + 1
      const perfeitas = altura.perfeitas + 1
      altura = { andares, perfeitas, maior: Math.max(andares, altura.maior) }
      pontos += c.TORRE_BONUS * Math.min(perfeitas, c.TORRE_BONUS_MAXIMO)
      graus = Math.max(0, graus - c.TORRE_TORTA_ENDIREITA)
    }
    return {
      ...placar,
      pontos,
      altura,
      obra: {
        ...obra,
        inicio: obra.inicio + obra.feitas,
        feitas: 0,
        meta: tamanho(c, altura.andares),
        errou: false,
        terminadas: obra.terminadas + 1,
        graus,
      },
    }
  }

  return {
    id: modo.id,
    habilidade: 'precisao',
    letrasSoltas: false,
    separador: ' ',
    reserva: RESERVA,
    numeros: ['andares', 'perfeitas'],

    comecar({ config: c }): PlacarDaTorre {
      const total = modo.vidas?.(c)
      return {
        ...PLACAR_ZERADO,
        vidas: total === undefined ? null : { restam: total, total },
        altura: { andares: 0, maior: 0, perfeitas: 0 },
        obra: {
          inicio: 0,
          feitas: 0,
          meta: tamanho(c, 0),
          errou: false,
          terminadas: 0,
          quedas: 0,
          graus: 0,
        },
      }
    },

    pedirConteudo({ ctx, aluno, teclas, palavras, anteriores, rng }) {
      const c = ctx.config
      const { conteudo } = modo
      const letras = teclas.filter((tecla) => tecla !== ' ')
      const alvos =
        conteudo === 'dificeis'
          ? teclasMaisFracas(c, aluno, letras, c.TORRE_QTD_DIFICEIS)
          : undefined
      let servem = palavras
      if (conteudo === 'duas-maos') servem = palavras.filter(alternaMaos)
      if (alvos) servem = palavras.filter((p) => alvos.some((tecla) => p.includes(tecla)))
      return gerarMistura(ctx, aluno, {
        // Pouca palavra se repetiria demais: aí é tudo exercício
        palavras: servem.length < c.TORRE_MIN_PALAVRAS ? [] : servem,
        teclas,
        quantidade: c.TORRE_ITENS_POR_VEZ,
        fracaoMotor: conteudo === 'so-palavras' ? 0 : c.TORRE_FRACAO_MOTOR,
        alvos,
        alternarMaos: conteudo === 'duas-maos',
        anteriores,
        rng,
      })
    },

    aoTeclar({ config: c }, antes, { jogada, pedida }) {
      const placar = antes as PlacarDaTorre
      const { obra } = placar
      if (jogada === 'repetido') return placar
      if (jogada === 'erro') {
        const descontado = descontarErro(c, placar, !modo.semErro)
        // Cada erro entorta um pouco mais; já a queda é uma só por sequência
        const graus = modo.torta ? obra.graus + c.TORRE_TORTA_ERRO : 0
        const torto = { ...descontado, obra: { ...obra, graus } }
        return obra.errou ? torto : cair(c, torto)
      }
      // Corrigir não dá ponto, mas a sequência anda do mesmo jeito
      const certo = jogada === 'certa' ? somarCerta(c, placar) : placar
      const depois = { ...certo, obra: { ...obra, feitas: obra.feitas + 1 } }
      return pedida === ' ' && depois.obra.feitas >= obra.meta ? terminar(c, depois) : depois
    },

    fim({ config: c }, partida) {
      const { vidas } = partida.placar
      const { graus, terminadas } = obraDe(partida)
      if (modo.semErro && errosSeguidos(partida.digitacao) > 0) return 'erro'
      if (vidas?.restam === 0 || graus >= c.TORRE_TORTA_FIM) return 'desabou'
      return terminadas >= modo.sequencias(c) ? 'pronta' : null
    },

    faltam: ({ config }, partida) => modo.sequencias(config) - obraDe(partida).terminadas,

    blocos(partida) {
      const { inicio, feitas, meta, errou } = obraDe(partida)
      // Errou: a sequência volta e fica, senão a pessoa não teria como saber o que falta
      const some = modo.deCabeca === true && feitas > 0 && !errou
      const blocos: Bloco[] = []
      let posicao = 0
      for (const { texto, tipo } of partida.itens) {
        if (posicao >= inicio + meta) break
        const letras = [...`${texto} `].map((letra, i) => ({
          posicao: posicao + i,
          letra,
          escondida: some && letra !== ' ' && posicao + i >= inicio + feitas,
        }))
        if (posicao >= inicio) blocos.push({ motor: tipo === 'motor', letras })
        posicao += letras.length
      }
      return blocos
    },

    errou: (partida) => obraDe(partida).errou,
    graus: (partida) => (modo.torta ? obraDe(partida).graus : null),
  }
}

/** Todo modo daqui começa com a obra (comecar) e nunca tira ela do placar. */
function obraDe({ placar }: Partida): Obra {
  return (placar as PlacarDaTorre).obra
}

const doze = (c: ConfigMotor) => c.TORRE_SEQUENCIAS

export const classica = criarModo({ id: 'torre-precisao', sequencias: doze })

export const rapidinha = criarModo({
  id: 'torre-precisao-rapidinha',
  sequencias: (c) => c.TORRE_RAPIDINHA_SEQUENCIAS,
})

export const arranhaCeu = criarModo({
  id: 'torre-precisao-arranha-ceu',
  sequencias: (c) => c.TORRE_ARRANHA_CEU_SEQUENCIAS,
  vidas: (c) => c.TORRE_ARRANHA_CEU_VIDAS,
})

export const semErrar = criarModo({
  id: 'torre-precisao-sem-errar',
  sequencias: (c) => c.TORRE_SEM_ERRAR_SEQUENCIAS,
  semErro: true,
})

export const tranquila = criarModo({
  id: 'torre-precisao-tranquila',
  sequencias: doze,
  derruba: () => 0,
})

export const soAsDificeis = criarModo({
  id: 'torre-precisao-dificeis',
  sequencias: doze,
  conteudo: 'dificeis',
})

export const deCabeca = criarModo({
  id: 'torre-precisao-de-cabeca',
  sequencias: doze,
  cresceAte: (c) => c.TORRE_DE_CABECA_MAXIMO,
  deCabeca: true,
})

export const duasMaos = criarModo({
  id: 'torre-precisao-duas-maos',
  sequencias: doze,
  conteudo: 'duas-maos',
})

export const torta = criarModo({
  id: 'torre-precisao-torta',
  sequencias: doze,
  derruba: () => 0,
  torta: true,
})

export const compridos = criarModo({
  id: 'torre-precisao-compridos',
  sequencias: (c) => c.TORRE_COMPRIDOS_SEQUENCIAS,
  comeca: (c) => c.TORRE_COMPRIDOS_TECLAS,
})

export const domino = criarModo({
  id: 'torre-precisao-domino',
  sequencias: doze,
  derruba: (n) => n,
})

export const soPalavras = criarModo({
  id: 'torre-precisao-so-palavras',
  sequencias: doze,
  conteudo: 'so-palavras',
})

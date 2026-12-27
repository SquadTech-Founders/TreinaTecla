// Chuva de palavras (Palavras reais): as palavras caem, e a pessoa digita antes de encostarem no chão.
//
// A palavra da vez é sempre a mais baixa. Todas caem na mesma velocidade, então a mais baixa é também a
// que veio antes, e o texto é um só: "sala fada asa ". O espaço estoura a palavra.
//
// A chuva é medida em TECLAS, e não em segundos. O ritmo diz quanto dura uma tecla, e mudar o ritmo
// acelera ou freia tudo de uma vez, sem mexer na posição de nenhuma palavra.
//
// São vários modos com as mesmas regras de ponto, e cada um muda uma coisa (Variacao). Modo novo: mais
// uma variação aqui e o cartão no catalogo.ts.
import {
  alternaMaos,
  errosSeguidos,
  gerarPalavrasSoltas,
  medianaTempoDasTeclas,
  pularPara,
  teclasMaisFracas,
  type ConfigMotor,
  type ContextoMotor,
  type EstadoAluno,
  type ItemConteudo,
} from '@/motor'
import { descontarErro, PLACAR_ZERADO, somarCerta } from './pontos'
import type { IdDoModo, Jogo, MotivoDoFim, Partida, PedidoDeConteudo, Placar } from './tipos'

/** O céu: onde está cada palavra. */
interface Ceu {
  /** Quanto a chuva já andou, em teclas. */
  andou: number
  /** Quanto dura uma tecla da chuva. Menor = mais rápida. */
  ritmoMs: number
  /** O número (em Partida.itens) da palavra da vez, a mais baixa. */
  primeira: number
  /** Quanto a chuva tinha andado quando cada palavra do céu apareceu, da mais baixa para a mais alta. */
  entradas: readonly number[]
  /** Já houve erro na palavra da vez. */
  errou: boolean
  /** Quantas já caíram no chão. */
  quedas: number
  /** Com quanto tempo de partida a última caiu. */
  caiuMs: number
  /** Quanto do céu a água tomou, de 0 a 1. Só no modo Maré. */
  mare: number
}

interface PlacarDaChuva extends Placar {
  ceu: Ceu
}

/** Uma palavra no céu, para o desenho. */
export interface Gota {
  /** O número dela na partida: não muda enquanto ela cai. */
  numero: number
  /** O que já foi digitado. Só na da vez. */
  feito: string
  /** O que falta. Na neblina, um ponto por letra. */
  resto: string
  /** 0 = acabou de aparecer · 1 = no chão. */
  altura: number
  daVez: boolean
  /** Quase caindo. */
  perigo: boolean
}

/** As regras de um modo, com o que só o desenho deste jogo usa. */
export interface ModoDaChuva extends Jogo {
  /** Da mais baixa para a mais alta. */
  gotas(ctx: ContextoMotor, partida: Partida): Gota[]
  /** Quanto do céu a água tomou, de 0 a 1. null = o modo não tem água. */
  mare(partida: Partida): number | null
  /** Quantas palavras já caíram: mudou, o chão pisca. */
  quedas(partida: Partida): number
}

/** Quais palavras servem para um modo, entre as liberadas. */
export type Filtro = (
  pedido: Pick<PedidoDeConteudo, 'ctx' | 'aluno' | 'teclas' | 'palavras'>,
) => readonly string[]

interface Variacao {
  id: IdDoModo
  /** Quanto dura a partida. Sem isto, não tem relógio. */
  duracao?: (c: ConfigMotor) => number
  vidas?: (c: ConfigMotor) => number
  /** Acaba depois de tantas palavras. */
  palavras?: (c: ConfigMotor) => number
  /** O primeiro erro acaba com a partida. */
  semErro?: boolean
  /** Só acelera, a cada palavra. */
  tempestade?: boolean
  /** Nada cai: a chuva para e espera quando a palavra chega no chão. */
  espera?: boolean
  /** Acertou a primeira letra, o resto da palavra some. */
  neblina?: boolean
  /** O chão é a água, que sobe com o erro e com a palavra que cai. */
  mare?: boolean
  /** Quais palavras caem. Sem isto, todas as liberadas. */
  escolher?: Filtro
}

/** O primeiro céu já começa com uma palavra andando na frente da outra. */
const FRENTE = 3
/** Sempre há a palavra da vez e pelo menos mais uma: dá para ler a próxima antes de terminar. */
const MINIMO_NO_CEU = 2
/** Mais do que cabe no céu: a chuva nunca fica sem palavra para soltar. */
const RESERVA = 80
/** Na neblina, no lugar de cada letra escondida. */
const ESCONDIDA = '\u00B7'

/** As palavras com as teclas mais fracas. Se forem poucas, entra a próxima tecla mais fraca. */
export const comTeclasDificeis: Filtro = ({ ctx: { config: c }, aluno, teclas, palavras }) => {
  const usadas = teclas.filter((tecla) => palavras.some((palavra) => palavra.includes(tecla)))
  const fracas = teclasMaisFracas(c, aluno, usadas, usadas.length)
  const com = (quantas: number) =>
    palavras.filter((p) => fracas.slice(0, quantas).some((tecla) => p.includes(tecla)))
  let quantas = c.CHUVA_QTD_DIFICEIS
  while (quantas < fracas.length && com(quantas).length < c.CHUVA_MIN_PALAVRAS) quantas++
  return com(quantas)
}

export const comDuasMaos: Filtro = ({ palavras }) => palavras.filter(alternaMaos)

export const grandes: Filtro = ({ ctx: { config }, palavras }) =>
  palavras.filter((palavra) => [...palavra].length >= config.CHUVA_LETRAS_GRANDE)

function criarModo(modo: Variacao): ModoDaChuva {
  function fim({ config: c }: ContextoMotor, partida: Partida): MotivoDoFim | null {
    const { vidas, limiteMs, palavras } = partida.placar
    if (modo.semErro && errosSeguidos(partida.digitacao) > 0) return 'erro'
    if (vidas?.restam === 0) return modo.semErro ? 'queda' : 'vidas'
    if (ceuDe(partida).mare >= c.CHUVA_MARE_FIM) return 'agua'
    if (limiteMs !== null && partida.tempoMs >= limiteMs) return 'tempo'
    if (modo.palavras && palavras >= modo.palavras(c)) return 'todas'
    return null
  }

  /** A palavra da vez chegou no chão: o cursor vai para a próxima. */
  function cair(c: ConfigMotor, partida: Partida, andou: number, caiuMs: number): Partida {
    const placar = placarDe(partida)
    const { ceu, vidas } = placar
    const novo: PlacarDaChuva = {
      ...placar,
      vidas: vidas && { ...vidas, restam: vidas.restam - 1 },
      ceu: {
        ...semAPrimeira(ceu),
        andou,
        quedas: ceu.quedas + 1,
        caiuMs,
        ritmoMs: modo.tempestade ? ceu.ritmoMs : frear(c, ceu.ritmoMs * c.CHUVA_DESACELERA_QUEDA),
        mare: modo.mare ? ceu.mare + c.CHUVA_MARE_QUEDA : 0,
      },
    }
    return {
      ...partida,
      digitacao: pularPara(partida.digitacao, inicioDa(partida, ceu.primeira + 1)),
      placar: novo,
    }
  }

  /** A pessoa estourou a palavra da vez. */
  function estourar(c: ConfigMotor, placar: PlacarDaChuva): PlacarDaChuva {
    const { ceu } = placar
    const altura = alturaDe(c, ceu, ceu.entradas[0]!)
    let { ritmoMs } = ceu
    if (modo.tempestade) ritmoMs *= c.CHUVA_TEMPESTADE_ACELERA
    else if (altura >= (ceu.errou ? c.CHUVA_ALTO : c.CHUVA_QUASE_NO_CHAO)) {
      ritmoMs = frear(c, ritmoMs * c.CHUVA_DESACELERA)
    } else if (!ceu.errou && altura < c.CHUVA_ALTO) {
      ritmoMs = Math.max(c.CHUVA_RITMO_MINIMO_MS, ritmoMs * c.CHUVA_ACELERA)
    }
    return {
      ...placar,
      palavras: placar.palavras + 1,
      ceu: {
        ...semAPrimeira(ceu),
        ritmoMs,
        mare: ceu.errou ? ceu.mare : Math.max(0, ceu.mare - c.CHUVA_MARE_BAIXA),
      },
    }
  }

  return {
    id: modo.id,
    habilidade: 'palavras',
    letrasSoltas: false,
    separador: ' ',
    reserva: RESERVA,
    numeros: ['palavras', 'precisao'],

    comecar({ config: c }, aluno): PlacarDaChuva {
      const total = modo.vidas?.(c)
      return {
        ...PLACAR_ZERADO,
        limiteMs: modo.duracao?.(c) ?? null,
        vidas: total === undefined ? null : { restam: total, total },
        ceu: {
          andou: 0,
          ritmoMs: ritmoInicial(c, aluno),
          primeira: 0,
          entradas: [-FRENTE, 0],
          errou: false,
          quedas: 0,
          caiuMs: 0,
          mare: 0,
        },
      }
    },

    pedirConteudo: (pedido) =>
      gerarPalavrasSoltas(pedido.ctx, pedido.aluno, {
        palavras: modo.escolher?.(pedido) ?? pedido.palavras,
        quantidade: pedido.ctx.config.CHUVA_PALAVRAS_POR_VEZ,
        anteriores: pedido.anteriores?.map((item) => item.texto),
        rng: pedido.rng,
      }),

    // O pulou só vale até a primeira tecla que conta: a palavra nova já começou
    ignorar: ({ config: c }, partida, caractere) =>
      partida.digitacao.pulou &&
      caractere !== partida.digitacao.alvos[partida.digitacao.posicao] &&
      partida.tempoMs - ceuDe(partida).caiuMs < c.CHUVA_TOLERANCIA_MS,

    aoTeclar({ config: c }, antes, { jogada, pedida }) {
      const placar = antes as PlacarDaChuva
      if (jogada === 'repetido') return placar
      if (jogada === 'erro') {
        const { ceu } = placar
        const mare = modo.mare ? ceu.mare + c.CHUVA_MARE_ERRO : 0
        return {
          ...descontarErro(c, placar, !modo.semErro),
          ceu: { ...ceu, errou: true, mare },
        } satisfies PlacarDaChuva
      }
      // Corrigir não dá ponto, mas a palavra anda do mesmo jeito
      const depois = jogada === 'certa' ? somarCerta(c, placar) : placar
      return pedida === ' ' ? estourar(c, depois) : depois
    },

    aoPassarTempo(ctx, partida, tempoMs) {
      const { config: c } = ctx
      let agora = partida
      let restaMs = tempoMs - partida.tempoMs
      for (;;) {
        const ceu = ceuDe(agora)
        const noChao = ceu.entradas[0]! + c.CHUVA_QUEDA_TECLAS * (1 - ceu.mare)
        const andou = ceu.andou + restaMs / ceu.ritmoMs
        if (andou < noChao || modo.espera) {
          return { ...chover(agora, modo.espera ? Math.min(andou, noChao) : andou), tempoMs }
        }
        // Se a água subiu até a palavra, ela já está no chão: não anda mais nada
        const andouAteCair = Math.max(ceu.andou, noChao)
        restaMs -= (andouAteCair - ceu.andou) * ceu.ritmoMs
        agora = cair(c, chover(agora, andouAteCair), andouAteCair, tempoMs - restaMs)
        if (fim(ctx, agora)) return { ...agora, tempoMs }
      }
    },

    fim,

    faltam: ({ config }, { placar }) =>
      modo.palavras ? modo.palavras(config) - placar.palavras : null,

    gotas({ config: c }, partida) {
      const { digitacao, itens } = partida
      const ceu = ceuDe(partida)
      const feitas = digitacao.posicao - inicioDa(partida, ceu.primeira)
      return ceu.entradas.map((entrou, i) => {
        const numero = ceu.primeira + i
        const letras = [...itens[numero]!.texto]
        const daVez = i === 0
        const quantas = daVez ? feitas : 0
        // Errou: a palavra volta e fica, senão a pessoa não teria como saber o que falta
        const some = modo.neblina === true && quantas > 0 && !ceu.errou
        const altura = alturaDe(c, ceu, entrou)
        return {
          numero,
          feito: letras.slice(0, quantas).join(''),
          resto: letras
            .slice(quantas)
            .map((letra) => (some ? ESCONDIDA : letra))
            .join(''),
          altura,
          daVez,
          perigo: altura >= c.CHUVA_QUASE_NO_CHAO * (1 - ceu.mare),
        }
      })
    },

    mare: (partida) => (modo.mare ? ceuDe(partida).mare : null),
    quedas: (partida) => ceuDe(partida).quedas,
  }
}

/** Todo modo daqui começa com o céu (comecar) e nunca tira ele do placar. */
function placarDe({ placar }: Partida): PlacarDaChuva {
  return placar as PlacarDaChuva
}

function ceuDe(partida: Partida): Ceu {
  return placarDe(partida).ceu
}

function alturaDe(c: ConfigMotor, ceu: Ceu, entrou: number): number {
  return (ceu.andou - entrou) / c.CHUVA_QUEDA_TECLAS
}

function semAPrimeira(ceu: Ceu): Ceu {
  return {
    ...ceu,
    primeira: ceu.primeira + 1,
    entradas: ceu.entradas.slice(1),
    errou: false,
  }
}

/** As letras e o espaço que estoura. */
function teclasDa({ texto }: ItemConteudo): number {
  return [...texto].length + 1
}

/** Onde a palavra de número n começa no texto da partida. */
function inicioDa({ itens }: Partida, n: number): number {
  return itens.slice(0, n).reduce((total, item) => total + teclasDa(item), 0)
}

/** A chuva andou até aqui: solta as palavras que já era hora de soltar. */
function chover(partida: Partida, andou: number): Partida {
  const placar = placarDe(partida)
  const { ceu } = placar
  const entradas = [...ceu.entradas]
  for (;;) {
    const ultima = partida.itens[ceu.primeira + entradas.length - 1]!
    const hora = entradas[entradas.length - 1]! + teclasDa(ultima)
    if (hora <= andou) entradas.push(hora)
    else if (entradas.length < MINIMO_NO_CEU) entradas.push(andou)
    else break
  }
  const novo: PlacarDaChuva = { ...placar, ceu: { ...ceu, andou, entradas } }
  return { ...partida, placar: novo }
}

/** A chuva começa no jeito de quem joga: um pouco mais devagar do que a pessoa digita. */
function ritmoInicial(c: ConfigMotor, aluno: EstadoAluno): number {
  const tempoMs = medianaTempoDasTeclas(aluno)
  const ritmoMs = tempoMs === null ? c.CHUVA_RITMO_INICIAL_MS : tempoMs * c.CHUVA_FOLGA
  return frear(c, Math.max(c.CHUVA_RITMO_MINIMO_MS, ritmoMs))
}

function frear(c: ConfigMotor, ritmoMs: number): number {
  return Math.min(c.CHUVA_RITMO_MAXIMO_MS, ritmoMs)
}

const doisMinutos = (c: ConfigMotor) => c.JOGO_DURACAO_MS
const tresVidas = (c: ConfigMotor) => c.CHUVA_VIDAS

export const classica = criarModo({
  id: 'chuva-palavras',
  duracao: doisMinutos,
  vidas: tresVidas,
})

export const relampago = criarModo({
  id: 'chuva-palavras-relampago',
  duracao: (c) => c.CHUVA_RELAMPAGO_MS,
  vidas: tresVidas,
})

export const tempestade = criarModo({
  id: 'chuva-palavras-tempestade',
  vidas: tresVidas,
  tempestade: true,
})

export const semErrar = criarModo({
  id: 'chuva-palavras-sem-errar',
  vidas: () => 1,
  palavras: (c) => c.CHUVA_SEM_ERRAR_PALAVRAS,
  semErro: true,
})

export const garoa = criarModo({
  id: 'chuva-palavras-garoa',
  palavras: (c) => c.CHUVA_GAROA_PALAVRAS,
  espera: true,
})

export const soAsDificeis = criarModo({
  id: 'chuva-palavras-dificeis',
  duracao: doisMinutos,
  vidas: tresVidas,
  escolher: comTeclasDificeis,
})

export const neblina = criarModo({
  id: 'chuva-palavras-neblina',
  duracao: doisMinutos,
  vidas: tresVidas,
  neblina: true,
})

export const duasMaos = criarModo({
  id: 'chuva-palavras-duas-maos',
  duracao: doisMinutos,
  vidas: tresVidas,
  escolher: comDuasMaos,
})

export const mare = criarModo({
  id: 'chuva-palavras-mare',
  duracao: doisMinutos,
  mare: true,
})

export const gotasGrandes = criarModo({
  id: 'chuva-palavras-grandes',
  duracao: doisMinutos,
  vidas: tresVidas,
  escolher: grandes,
})

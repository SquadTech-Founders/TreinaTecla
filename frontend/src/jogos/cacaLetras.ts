// Caça às letras (Localização): aparece uma letra, e a pessoa acha a tecla sem olhar pro teclado.
//
// Funciona com tecla solta, então serve para o J e o K, que quase não têm palavra.
//
// São vários modos com as mesmas regras de ponto, e cada um muda uma coisa (Variacao): o relógio, o
// anel, quais letras saem ou quando acaba. Modo novo: mais uma variação aqui e o cartão no catalogo.ts.
import {
  errosSeguidos,
  gerarLetras,
  teclasMaisFracas,
  type ConfigMotor,
  type ContextoMotor,
} from '@/motor'
import type { IdDoModo, Jogo, Partida, PedidoDeConteudo } from './tipos'

/** As regras de um modo, com o que só o desenho deste jogo usa. */
export interface ModoDaCaca extends Jogo {
  /** Quanto o anel ainda tem, de 0 a 1: o prazo da letra ou, na Sobrevivência, o fôlego. */
  anel(ctx: ContextoMotor, partida: Partida): number | null
  /** A letra já sumiu da tela? Só no Pisca. */
  sumiu(ctx: ContextoMotor, partida: Partida): boolean
}

interface Variacao {
  id: IdDoModo
  /** Quanto tempo a partida tem no começo. Sem isto, não tem relógio. */
  duracao?: (c: ConfigMotor) => number
  /** Cada letra tem um prazo para valer ponto, que se ajusta à pessoa. */
  prazo?: boolean
  /** A certa devolve tempo, e o erro tira. */
  folego?: boolean
  /** Acaba depois de tantas letras. */
  letras?: (c: ConfigMotor) => number
  /** O primeiro erro acaba com a partida. */
  semErro?: boolean
  /** Quais teclas saem. Sem isto, todas as ensinadas. */
  escolher?: (pedido: PedidoDeConteudo) => readonly string[]
  alternarMaos?: boolean
  pisca?: boolean
}

/** As teclas do modo Só as difíceis: as mais fracas entre as já ensinadas, sem o espaço. */
export function teclasDificeis({
  ctx: { config },
  aluno,
  teclas,
}: Pick<PedidoDeConteudo, 'ctx' | 'aluno' | 'teclas'>): string[] {
  const letras = teclas.filter((tecla) => tecla !== ' ')
  return teclasMaisFracas(config, aluno, letras, config.CACA_QTD_DIFICEIS)
}

function criarModo(modo: Variacao): ModoDaCaca {
  return {
    id: modo.id,
    habilidade: 'localizacao',
    letrasSoltas: true,

    comecar: ({ config }) => ({
      pontos: 0,
      sequencia: 0,
      melhorSequencia: 0,
      certas: 0,
      limiteMs: modo.duracao?.(config) ?? null,
      prazoMs: modo.prazo ? config.CACA_ANEL_INICIAL_MS : null,
    }),

    pedirConteudo: (pedido) =>
      gerarLetras(pedido.ctx, pedido.aluno, {
        teclas: modo.escolher?.(pedido) ?? pedido.teclas,
        quantidade: pedido.ctx.config.CACA_LETRAS_POR_VEZ,
        anterior: pedido.anterior?.texto,
        alternarMaos: modo.alternarMaos,
        rng: pedido.rng,
      }),

    aoTeclar({ config: c }, placar, { jogada, levouMs, tempoMs }) {
      const { limiteMs, prazoMs } = placar
      if (jogada === 'erro') {
        return {
          ...placar,
          // No modo que acaba no erro, ele já custou a partida: não tira os pontos também
          pontos: modo.semErro ? placar.pontos : Math.max(0, placar.pontos - c.JOGO_PONTOS_ERRO),
          sequencia: 0,
          limiteMs: modo.folego && limiteMs !== null ? limiteMs - c.CACA_FOLEGO_ERRO_MS : limiteMs,
          prazoMs: prazoMs && afrouxar(c, prazoMs),
        }
      }
      // Corrigir não dá nada: só deixa seguir
      if (jogada !== 'certa') return placar

      // Passou do prazo: a letra não vale ponto, mas foi certa, e a sequência continua
      const noPrazo = prazoMs === null || levouMs <= prazoMs
      const sequencia = placar.sequencia + 1
      return {
        pontos: placar.pontos + (noPrazo ? c.JOGO_PONTOS_ACERTO : 0),
        sequencia,
        melhorSequencia: Math.max(sequencia, placar.melhorSequencia),
        certas: placar.certas + 1,
        limiteMs:
          modo.folego && limiteMs !== null
            ? Math.min(
                limiteMs + c.CACA_FOLEGO_ACERTO_MS * c.CACA_FOLEGO_QUEDA ** placar.certas,
                tempoMs + c.CACA_FOLEGO_MAXIMO_MS,
              )
            : limiteMs,
        prazoMs: prazoMs && (noPrazo ? apertar(c, prazoMs) : afrouxar(c, prazoMs)),
      }
    },

    fim({ config }, { placar, tempoMs, digitacao }) {
      if (modo.semErro && errosSeguidos(digitacao) > 0) return 'erro'
      if (placar.limiteMs !== null && tempoMs >= placar.limiteMs) return 'tempo'
      if (modo.letras && digitacao.posicao >= modo.letras(config)) return 'letras'
      return null
    },

    faltam: ({ config }, { digitacao }) =>
      modo.letras ? modo.letras(config) - digitacao.posicao : null,

    anel({ config }, { placar, tempoMs, letraDesdeMs }) {
      if (placar.prazoMs !== null) return Math.max(0, 1 - (tempoMs - letraDesdeMs) / placar.prazoMs)
      if (modo.folego && placar.limiteMs !== null) {
        return Math.max(0, (placar.limiteMs - tempoMs) / config.CACA_FOLEGO_MAXIMO_MS)
      }
      return null
    },

    // Errou: a letra volta e fica, senão a pessoa não teria como saber qual era
    sumiu: ({ config }, { digitacao, tempoMs, letraDesdeMs }) =>
      modo.pisca === true &&
      digitacao.errado === null &&
      tempoMs - letraDesdeMs >= config.CACA_PISCA_MS,
  }
}

function apertar(c: ConfigMotor, prazoMs: number): number {
  return Math.max(c.CACA_ANEL_MINIMO_MS, prazoMs * c.CACA_ANEL_APERTA)
}

function afrouxar(c: ConfigMotor, prazoMs: number): number {
  return Math.min(c.CACA_ANEL_MAXIMO_MS, prazoMs * c.CACA_ANEL_AFROUXA)
}

const doisMinutos = (c: ConfigMotor) => c.JOGO_DURACAO_MS

export const contraORelogio = criarModo({ id: 'caca-letras', duracao: doisMinutos, prazo: true })

export const relampago = criarModo({
  id: 'caca-letras-relampago',
  duracao: (c) => c.CACA_RELAMPAGO_MS,
  prazo: true,
})

export const sobrevivencia = criarModo({
  id: 'caca-letras-sobrevivencia',
  duracao: (c) => c.CACA_FOLEGO_INICIAL_MS,
  folego: true,
})

export const semErrar = criarModo({
  id: 'caca-letras-sem-errar',
  letras: (c) => c.CACA_SEM_ERRAR_LETRAS,
  semErro: true,
})

export const tranquilo = criarModo({
  id: 'caca-letras-tranquilo',
  letras: (c) => c.CACA_TRANQUILO_LETRAS,
})

export const soAsDificeis = criarModo({
  id: 'caca-letras-dificeis',
  duracao: doisMinutos,
  prazo: true,
  escolher: teclasDificeis,
})

export const pisca = criarModo({
  id: 'caca-letras-pisca',
  duracao: doisMinutos,
  prazo: true,
  pisca: true,
})

export const duasMaos = criarModo({
  id: 'caca-letras-duas-maos',
  duracao: doisMinutos,
  prazo: true,
  alternarMaos: true,
})

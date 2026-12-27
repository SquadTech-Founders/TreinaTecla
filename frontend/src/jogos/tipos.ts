// O contrato dos jogos (doc 02, seção 9.5). Todo jogo é um objeto com estas regras, e o resto é
// igual para todos: a captura e o relógio (components/jogos/AreaJogo.vue), o modo travado, as
// métricas e o conteúdo (motor).
//
// No doc, aoTeclar() e pontuacao() mexiam num jogo com estado. Aqui são funções puras, como no
// motor: recebem o placar e devolvem outro (DEC-092).
import type { Aleatorio, ContextoMotor, Digitacao, EstadoAluno, ItemConteudo } from '@/motor'

/** Também é o nome da rota e o que fica salvo na sessão. Depois de lançado, não muda. */
export type IdDoJogo = 'caca-letras' | 'chuva-palavras' | 'torre-precisao'

export type Habilidade = 'localizacao' | 'coordenacao' | 'palavras' | 'precisao' | 'fluidez'

/** O que o jogo tem na mão para pedir conteúdo ao gerador. */
export interface PedidoDeConteudo {
  ctx: ContextoMotor
  /** O aluno no começo da partida: é ele que diz quais teclas estão fracas. */
  aluno: EstadoAluno
  /** As teclas já ensinadas (RN01). */
  teclas: readonly string[]
  /** O último item que já saiu nesta partida, para não repetir em seguida. */
  anterior?: ItemConteudo
  rng?: Aleatorio
}

export interface Placar {
  /** Nunca fica abaixo de zero. */
  pontos: number
  /** Letras certas de primeira, uma atrás da outra. */
  sequencia: number
  melhorSequencia: number
}

/**
 * O que uma tecla foi:
 *   'certa'      acertou de primeira
 *   'erro'       o primeiro erro nesta letra
 *   'repetido'   errou de novo a mesma letra: o motor também só conta uma vez (RN07)
 *   'corrigida'  a certa, depois de errar
 */
export type Jogada = 'certa' | 'erro' | 'repetido' | 'corrigida'

/** Uma partida em andamento. Nunca muda: cada tecla devolve uma nova. */
export interface Partida {
  readonly digitacao: Digitacao
  readonly ultimoItem: ItemConteudo
  readonly placar: Placar
  /** Quanto já passou, sem as pausas. */
  readonly tempoMs: number
}

export interface Jogo {
  id: IdDoJogo
  habilidade: Habilidade
  /** As letras aparecem uma de cada vez, sem formar texto (OpcoesAnalise, no motor). */
  letrasSoltas: boolean
  /** Sempre do gerador do motor, nunca de lista própria. É chamado de novo quando está acabando. */
  pedirConteudo(pedido: PedidoDeConteudo): ItemConteudo[]
  /** O placar depois desta jogada. Errar custa mais do que demorar (P01). */
  aoTeclar(ctx: ContextoMotor, placar: Placar, jogada: Jogada): Placar
  terminou(ctx: ContextoMotor, partida: Partida): boolean
}

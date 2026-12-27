// O contrato dos jogos (doc 02, seção 9.5). Todo jogo é um objeto com estas regras, e o resto é
// igual para todos: a captura e o relógio (components/jogos/AreaJogo.vue), o modo travado, as
// métricas e o conteúdo (motor).
//
// No doc, aoTeclar() e pontuacao() mexiam num jogo com estado. Aqui são funções puras, como no
// motor: recebem o placar e devolvem outro (DEC-092).
import type { Aleatorio, ContextoMotor, Digitacao, EstadoAluno, ItemConteudo } from '@/motor'

/** Também é o nome da rota. Depois de lançado, não muda. */
export type IdDoJogo = 'caca-letras' | 'chuva-palavras' | 'torre-precisao'

/**
 * Todo jogo tem um ou mais modos, e cada modo tem o seu recorde. É este id que fica salvo na sessão,
 * então ele também não muda depois de lançado: até 30 letras minúsculas e hífens (SessaoDto, na API).
 */
export type IdDoModo =
  | 'caca-letras'
  | 'caca-letras-relampago'
  | 'caca-letras-sobrevivencia'
  | 'caca-letras-sem-errar'
  | 'caca-letras-tranquilo'
  | 'caca-letras-dificeis'
  | 'caca-letras-pisca'
  | 'caca-letras-duas-maos'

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
  /** Quantas letras saíram certas de primeira. */
  certas: number
  /** Com quanto tempo de partida ela acaba. null = sem relógio. */
  limiteMs: number | null
  /** Quanto tempo a letra da vez tem para valer ponto. null = vale sempre. */
  prazoMs: number | null
}

/**
 * O que uma tecla foi:
 *   'certa'      acertou de primeira
 *   'erro'       o primeiro erro nesta letra
 *   'repetido'   errou de novo a mesma letra: o motor também só conta uma vez (RN07)
 *   'corrigida'  a certa, depois de errar
 */
export type Jogada = 'certa' | 'erro' | 'repetido' | 'corrigida'

/** Uma tecla, para as regras do jogo. */
export interface Lance {
  jogada: Jogada
  /** Quanto a pessoa levou nesta letra até aqui, sem as pausas. */
  levouMs: number
  /** Com quanto tempo de partida ela saiu. */
  tempoMs: number
}

/** Uma partida em andamento. Nunca muda: cada tecla devolve uma nova. */
export interface Partida {
  readonly digitacao: Digitacao
  readonly ultimoItem: ItemConteudo
  readonly placar: Placar
  /** Quanto já passou, sem as pausas. */
  readonly tempoMs: number
  /** Com quanto tempo de partida a letra da vez apareceu. */
  readonly letraDesdeMs: number
}

/** 'tempo' = o relógio zerou · 'erro' = o modo não perdoa · 'letras' = fez todas. */
export type MotivoDoFim = 'tempo' | 'erro' | 'letras'

/** As regras de um modo. */
export interface Jogo {
  id: IdDoModo
  habilidade: Habilidade
  /** As letras aparecem uma de cada vez, sem formar texto (OpcoesAnalise, no motor). */
  letrasSoltas: boolean
  /** O placar antes da primeira tecla. */
  comecar(ctx: ContextoMotor): Placar
  /** Sempre do gerador do motor, nunca de lista própria. É chamado de novo quando está acabando. */
  pedirConteudo(pedido: PedidoDeConteudo): ItemConteudo[]
  /** O placar depois deste lance. Errar custa mais do que demorar (P01). */
  aoTeclar(ctx: ContextoMotor, placar: Placar, lance: Lance): Placar
  /** Por que acabou. null = ainda não. */
  fim(ctx: ContextoMotor, partida: Partida): MotivoDoFim | null
  /** Sem relógio, o placar mostra quantas letras faltam. null = não conta letras. */
  faltam(ctx: ContextoMotor, partida: Partida): number | null
}

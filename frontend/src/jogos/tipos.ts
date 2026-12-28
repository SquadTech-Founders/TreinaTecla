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
  | 'chuva-palavras'
  | 'chuva-palavras-relampago'
  | 'chuva-palavras-tempestade'
  | 'chuva-palavras-sem-errar'
  | 'chuva-palavras-garoa'
  | 'chuva-palavras-dificeis'
  | 'chuva-palavras-neblina'
  | 'chuva-palavras-duas-maos'
  | 'chuva-palavras-mare'
  | 'chuva-palavras-grandes'
  | 'torre-precisao'
  | 'torre-precisao-rapidinha'
  | 'torre-precisao-arranha-ceu'
  | 'torre-precisao-sem-errar'
  | 'torre-precisao-tranquila'
  | 'torre-precisao-dificeis'
  | 'torre-precisao-de-cabeca'
  | 'torre-precisao-duas-maos'
  | 'torre-precisao-torta'
  | 'torre-precisao-compridos'
  | 'torre-precisao-domino'
  | 'torre-precisao-so-palavras'

export type Habilidade = 'localizacao' | 'coordenacao' | 'palavras' | 'precisao' | 'fluidez'

/** O que o jogo tem na mão para pedir conteúdo ao gerador. */
export interface PedidoDeConteudo {
  ctx: ContextoMotor
  /** O aluno no começo da partida: é ele que diz quais teclas estão fracas. */
  aluno: EstadoAluno
  /** As teclas já ensinadas (RN01). */
  teclas: readonly string[]
  /** As palavras que dá para digitar só com elas (RN01), da mais comum para a menos comum. */
  palavras: readonly string[]
  /** O que já saiu, na ordem, para não repetir logo. Na primeira vez, vem da partida anterior. */
  anteriores?: readonly ItemConteudo[]
  rng?: Aleatorio
}

/** A torre da Torre de precisão. */
export interface Altura {
  /** Quantos andares estão de pé. */
  andares: number
  /** O mais alto que ela chegou na partida. */
  maior: number
  /** Sequências sem erro, uma atrás da outra. */
  perfeitas: number
}

export interface Placar {
  /** Nunca fica abaixo de zero. */
  pontos: number
  /** Letras certas de primeira, uma atrás da outra. */
  sequencia: number
  melhorSequencia: number
  /** Quantas letras saíram certas de primeira. */
  certas: number
  /** Quantas palavras a pessoa terminou. Zero em jogo que não conta palavras. */
  palavras: number
  /** null = o jogo não tem torre. */
  altura: Altura | null
  /** null = o modo não tem vidas. */
  vidas: { restam: number; total: number } | null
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
  /** A tecla que o jogo pedia. */
  pedida: string
  /** Quanto a pessoa levou nesta letra até aqui, sem as pausas. */
  levouMs: number
  /** Com quanto tempo de partida ela saiu. */
  tempoMs: number
}

/** Uma partida em andamento. Nunca muda: cada tecla devolve uma nova. */
export interface Partida {
  readonly digitacao: Digitacao
  /** Tudo o que o jogo já pediu, na ordem do texto. */
  readonly itens: readonly ItemConteudo[]
  readonly placar: Placar
  /** Quanto já passou, sem as pausas. */
  readonly tempoMs: number
  /** Com quanto tempo de partida a letra da vez apareceu. */
  readonly letraDesdeMs: number
}

/**
 * 'tempo' = o relógio zerou · 'erro' = o modo não perdoa · 'todas' = fez todas as letras ou palavras ·
 * 'vidas' = acabaram · 'queda' = caiu uma, e o modo não perdoa · 'agua' = a maré subiu demais ·
 * 'pronta' = fez todas as sequências da torre · 'desabou' = a torre não aguentou os erros.
 */
export type MotivoDoFim =
  'tempo' | 'erro' | 'todas' | 'vidas' | 'queda' | 'agua' | 'pronta' | 'desabou'

/** O que o placar mostra depois dos pontos. O tempo, o que falta e as vidas entram quando existem. */
export type NumeroDoPlacar =
  'sequencia' | 'erros' | 'palavras' | 'precisao' | 'andares' | 'perfeitas'

/** As regras de um modo. */
export interface Jogo {
  id: IdDoModo
  habilidade: Habilidade
  /** As letras aparecem uma de cada vez, sem formar texto (OpcoesAnalise, no motor). */
  letrasSoltas: boolean
  /** O que vem depois de cada item no texto: nada entre letras soltas, espaço depois de cada palavra. */
  separador: '' | ' '
  /** Faltando tantos caracteres, a partida pede mais conteúdo. */
  reserva: number
  numeros: readonly NumeroDoPlacar[]
  /** O placar antes da primeira tecla. */
  comecar(ctx: ContextoMotor, aluno: EstadoAluno): Placar
  /** Sempre do gerador do motor, nunca de lista própria. É chamado de novo quando está acabando. */
  pedirConteudo(pedido: PedidoDeConteudo): ItemConteudo[]
  /** O placar depois deste lance. Errar custa mais do que demorar (P01). */
  aoTeclar(ctx: ContextoMotor, placar: Placar, lance: Lance): Placar
  /** Esta tecla não conta, nem como erro? Sem isto, todas contam. */
  ignorar?(ctx: ContextoMotor, partida: Partida, caractere: string): boolean
  /** O relógio andou de partida.tempoMs até tempoMs. Só para jogo em que algo acontece sem tecla. */
  aoPassarTempo?(ctx: ContextoMotor, partida: Partida, tempoMs: number): Partida
  /** Por que acabou. null = ainda não. */
  fim(ctx: ContextoMotor, partida: Partida): MotivoDoFim | null
  /** Sem relógio, o placar mostra quantas letras, palavras ou sequências faltam. null = não conta. */
  faltam(ctx: ContextoMotor, partida: Partida): number | null
}

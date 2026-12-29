// Os 6 formatos de treino que se revezam (doc 01, seção 7.1): repetir a habilidade sem repetir a
// experiência (P03). O conteúdo sai do mesmo gerador; muda o jeito de mostrar e o que ele treina.
//
// Aqui só tem regra, em funções puras: quais formatos dá para fazer agora, qual o app sorteia e o
// texto de cada um. Quem desenha é a TreinoView, com a AreaTreino.
import { listarTeclas } from '@/formatos'
import {
  embaralhar,
  gerarExercicio,
  gerarLetras,
  gerarPratica,
  medianaTempoDasTeclas,
  teclasMaisFracas,
  temDuasMaos,
  type Aleatorio,
  type ConfigMotor,
  type Conteudo,
  type ContextoMotor,
  type EstadoAluno,
  type NivelAjuda,
} from '@/motor'
import type { SessaoSalva } from '@/progresso/formato'
import { codigoDoCaractere } from '@/teclado/abnt2'
import { dedoDaTecla, type Dedo, type Mao } from '@/teclado/dedos'

export type IdDoFormato =
  | 'linha-corrida'
  | 'palavra-em-foco'
  | 'memoria-dos-dedos'
  | 'teclado-invisivel'
  | 'ritmo'
  | 'dedo-mestre'

export interface FormatoDeTreino {
  /** Vai para a sessão salva e para o banco: não pode mudar. */
  id: IdDoFormato
  nome: string
  treina: string
  /** Como funciona, no cartão da escolha. */
  descricao: string
  /** A frase embaixo da área de treino. */
  rodape: string
  /** Só abre quando a ajuda sai do nível 1, com AJUDA_COMPLETA_ABAIXO (85%) de precisão no módulo. */
  dificil?: true
  /** Precisa de teclas das duas mãos. */
  duasMaos?: true
  /**
   * Não é a digitação de sempre, com todas as teclas. Por isso não vale como a rodada de quem reprovou
   * ou não passou na revisão, e fica fora dos gráficos.
   */
  parcial?: true
  /** O nível de ajuda da rodada, quando não é o do aluno. */
  ajuda?: NivelAjuda
}

/** Na ordem da tela. */
export const FORMATOS: readonly FormatoDeTreino[] = [
  {
    id: 'linha-corrida',
    nome: 'Linha corrida',
    treina: 'Fluidez',
    descricao: 'O texto vem em linha, e o cursor vai andando.',
    rodape: 'Um item depois do outro, sem parar no meio. Treina fluidez.',
  },
  {
    id: 'palavra-em-foco',
    nome: 'Palavra em foco',
    treina: 'Precisão',
    descricao: 'Uma palavra gigante por vez, pra não errar nenhuma letra.',
    rodape: 'Uma palavra grande por vez: o foco é não errar nenhuma letra. Treina precisão.',
  },
  {
    id: 'memoria-dos-dedos',
    nome: 'Memória dos dedos',
    treina: 'Lembrar sem olhar',
    descricao: 'A sequência aparece, some, e você digita de cabeça.',
    rodape:
      'A sequência aparece, some, e você reproduz. O teclado fica, mas sem acender a próxima tecla: é treino de lembrar sem olhar.',
    dificil: true,
    parcial: true,
    ajuda: 2,
  },
  {
    id: 'teclado-invisivel',
    nome: 'Teclado invisível',
    treina: 'Independência',
    descricao: 'Sem teclado, sem mãos e sem dica na tela. Só você e o texto.',
    rodape: 'Sem teclado, sem mãos, sem dica. Treina independência.',
    dificil: true,
    ajuda: 5,
  },
  {
    id: 'ritmo',
    nome: 'Ritmo',
    treina: 'Regularidade',
    descricao: 'Uma tecla por batida do metrônomo, no andamento que você escolher.',
    rodape:
      'O objetivo é regularidade, não correr. O metrônomo é opcional e você escolhe o andamento.',
  },
  {
    id: 'dedo-mestre',
    nome: 'Dedo mestre',
    treina: 'Independência dos dedos',
    descricao: 'Só as teclas de um par de dedos ou de uma mão.',
    rodape:
      'Só as teclas de um dedo ou de uma mão, pra cada dedo ganhar independência. As outras teclas ficam apagadas.',
    duasMaos: true,
    parcial: true,
  },
]

export function formatoDe(id: IdDoFormato): FormatoDeTreino {
  return FORMATOS.find((formato) => formato.id === id)!
}

/** O treino foi num formato que não vale como rodada completa. */
export function ehParcial({ formato }: Pick<SessaoSalva, 'formato'>): boolean {
  return FORMATOS.some(({ id, parcial }) => id === formato && parcial)
}

// ---------------------------------------------------------------------------
// Quais dá para fazer agora, e qual o app escolhe
// ---------------------------------------------------------------------------

/** O que a escolha precisa saber da rodada que vai começar. */
export interface Situacao {
  /** Os formatos das rodadas de treino já feitas, da mais antiga para a mais nova. */
  feitos: readonly (string | null)[]
  /** O nível de ajuda do aluno no módulo (nivelDeAjuda). */
  ajuda: NivelAjuda
  /** As teclas já ensinadas. */
  teclas: readonly string[]
  /** Esta é a rodada que libera o teste ou a revisão. */
  volta: boolean
}

/** Por que um formato não dá agora. */
export type Trava = 'repetido' | 'dificil' | 'duas-maos' | 'volta'

/** null = dá para fazer. */
export function travaDoFormato(
  formato: FormatoDeTreino,
  { feitos, ajuda, teclas, volta }: Situacao,
): Trava | null {
  if (formato.duasMaos && !temDuasMaos(teclas)) return 'duas-maos'
  if (formato.dificil && ajuda === 1) return 'dificil'
  if (formato.parcial && volta) return 'volta'
  return formato.id === feitos[feitos.length - 1] ? 'repetido' : null
}

/**
 * O formato que o app escolhe: nunca o da rodada anterior. Ele sorteia entre os que não saem há mais
 * tempo, para nenhum sumir. A primeira rodada de todas é a linha corrida, a mais simples de entender.
 */
export function sortearFormato(
  config: ConfigMotor,
  situacao: Situacao,
  rng: Aleatorio = Math.random,
): IdDoFormato {
  if (situacao.feitos.length === 0) return 'linha-corrida'
  const podem = FORMATOS.filter((formato) => travaDoFormato(formato, situacao) === null).map(
    ({ id }) => id,
  )
  // Embaralha antes de ordenar: entre os que nunca saíram, a ordem da lista não manda
  const porTempo = embaralhar(podem, rng).sort(
    (a, b) => situacao.feitos.lastIndexOf(a) - situacao.feitos.lastIndexOf(b),
  )
  const quantos = Math.ceil(porTempo.length * config.FORMATO_FRACAO_DO_SORTEIO)
  return porTempo[Math.floor(rng() * quantos)]!
}

// ---------------------------------------------------------------------------
// O texto de cada formato
// ---------------------------------------------------------------------------

/** O que o Dedo mestre treina: uma mão inteira ou o mesmo dedo das duas. */
export type AlvoDoDedoMestre = Mao | Exclude<Dedo, 'polegar'>

export const ALVOS_DO_DEDO_MESTRE: readonly { valor: AlvoDoDedoMestre; texto: string }[] = [
  { valor: 'esquerda', texto: 'Mão esquerda' },
  { valor: 'direita', texto: 'Mão direita' },
  { valor: 'mindinho', texto: 'Mindinhos' },
  { valor: 'anelar', texto: 'Anelares' },
  { valor: 'medio', texto: 'Médios' },
  { valor: 'indicador', texto: 'Indicadores' },
]

/** As teclas do alvo, entre as já ensinadas. O espaço fica de fora: ele é do polegar. */
export function teclasDoAlvo(alvo: AlvoDoDedoMestre, teclas: readonly string[]): string[] {
  return teclas.filter((tecla) => {
    const dono = dedoDaTecla(codigoDoCaractere(tecla) ?? '')
    return dono?.mao === alvo || dono?.dedo === alvo
  })
}

/** "Os dois médios: D na esquerda, K na direita." */
export function explicarAlvo(alvo: AlvoDoDedoMestre, teclas: readonly string[]): string {
  if (alvo === 'esquerda' || alvo === 'direita') return `Só a mão ${alvo}.`
  const nome = ALVOS_DO_DEDO_MESTRE.find(({ valor }) => valor === alvo)!.texto.toLowerCase()
  const daMao = (mao: Mao) => listarTeclas(teclasDoAlvo(alvo, teclasDoAlvo(mao, teclas)))
  return `Os dois ${nome}: ${daMao('esquerda')} na esquerda, ${daMao('direita')} na direita.`
}

/** O par de dedos da tecla mais fraca: é por ele que a rodada começa. */
export function alvoMaisFraco(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  teclas: readonly string[],
): AlvoDoDedoMestre {
  const letras = teclas.filter((tecla) => tecla !== ' ')
  const fraca = teclasMaisFracas(ctx.config, estado, letras, 1)[0]
  const par = ALVOS_DO_DEDO_MESTRE.slice(2).find(({ valor }) =>
    teclasDoAlvo(valor, letras).includes(fraca ?? ''),
  )
  return par?.valor ?? 'indicador'
}

export interface OpcoesDoConteudo {
  /** As palavras que as teclas liberam (RN01). */
  palavras: readonly string[]
  /** As teclas já ensinadas. */
  teclas: readonly string[]
  /** Só no Dedo mestre. */
  alvo: AlvoDoDedoMestre
  rng?: Aleatorio
}

/** O que digitar na rodada. */
export function conteudoDoFormato(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  formato: IdDoFormato,
  { palavras, teclas, alvo, rng = Math.random }: OpcoesDoConteudo,
): Conteudo {
  const { config } = ctx
  if (formato === 'memoria-dos-dedos') {
    const letras = gerarLetras(ctx, estado, {
      teclas,
      quantidade: config.MEMORIA_SEQUENCIAS * config.MEMORIA_LETRAS,
      rng,
    })
      .map((item) => item.texto)
      .join('')
    const sequencias = Array.from({ length: config.MEMORIA_SEQUENCIAS }, (_, i) =>
      letras.slice(i * config.MEMORIA_LETRAS, (i + 1) * config.MEMORIA_LETRAS),
    )
    // Sem espaço entre elas: digitou a última letra, já vem a próxima
    return { texto: letras, itens: sequencias.map((texto) => ({ texto, tipo: 'motor' })) }
  }
  if (formato === 'dedo-mestre') {
    const doAlvo = teclasDoAlvo(alvo, teclas)
    if (alvo !== 'esquerda' && alvo !== 'direita') {
      // Poucas teclas: partes iguais, e nunca a mesma três vezes seguidas
      const vezes = Math.ceil(config.DEDO_MESTRE_LETRAS / doAlvo.length)
      return gerarPratica(ctx, doAlvo, vezes, rng)
    }
    return gerarExercicio(ctx, estado, palavras, { teclas: doAlvo, rng })
  }
  return gerarExercicio(ctx, estado, palavras, { teclas, rng })
}

/** O andamento do metrônomo no ritmo do aluno, em batidas por minuto. */
export function andamentoDoAluno(config: ConfigMotor, estado: EstadoAluno): number {
  const tempoMs = medianaTempoDasTeclas(estado)
  if (!tempoMs) return config.RITMO_INICIAL
  const passos = Math.round(60_000 / tempoMs / config.RITMO_PASSO)
  return limitarAndamento(config, passos * config.RITMO_PASSO)
}

export function limitarAndamento(config: ConfigMotor, andamento: number): number {
  return Math.min(config.RITMO_MAXIMO, Math.max(config.RITMO_MINIMO, andamento))
}

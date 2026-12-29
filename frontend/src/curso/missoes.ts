// As missões fora do app (H28): uma por semana, para a técnica ir para o dia a dia (P12).
//
// Nada disso passa pelo motor: missão não aprova, não mexe nas médias e não conta para a meta. O app
// não vê o que a pessoa digita fora dele, então vale só o que ela responde.
//
// Também não fica guardado qual é a missão da vez. Ela sai do dia em que o módulo da consolidação foi
// dominado e das respostas, e por isso é a mesma em qualquer computador.
import type { Etapa } from '@/api/etapas'
import { formatarDiaDaSemana } from '@/formatos'
import { diasEntre, somarDias, type Dia, type EstadoAluno } from '@/motor'
import type { MissaoRespondida, RespostaDaMissao } from '@/progresso/formato'

export interface Missao {
  /** Vai para o banco: não muda depois de publicado. */
  id: string
  titulo: string
  /** O texto, com as teclas em destaque no meio. */
  antes: string
  teclas?: string
  depois?: string
}

/** Na ordem do rodízio. Só pede o que a linha central ensina. */
export const MISSOES: readonly Missao[] = [
  {
    id: 'vida-real',
    titulo: 'Linha central na vida real',
    antes: 'Essa semana, toda vez que você digitar',
    teclas: 'A S D F J K L Ç',
    depois:
      'fora daqui (WhatsApp, e-mail, trabalho da faculdade), usa o dedo certo e não olha pro teclado. As outras teclas, faz do seu jeito por enquanto.',
  },
  {
    id: 'volta-pra-casa',
    titulo: 'Volta pra casa',
    antes: 'Essa semana, toda vez que você parar de digitar, volta os indicadores pro',
    teclas: 'F J',
    depois: 'e sente os risquinhos, sem olhar. Vale no chat, no e-mail e na pausa pra pensar.',
  },
  {
    id: 'polegar-no-espaco',
    titulo: 'Polegar no espaço',
    antes: 'Essa semana, todo',
    teclas: 'Espaço',
    depois:
      'sai com o polegar, em tudo o que você escrever no computador. Os outros dedos ficam em casa.',
  },
  {
    id: 'mindinho-trabalha',
    titulo: 'Mindinho trabalha',
    antes: 'Essa semana,',
    teclas: 'A Ç',
    depois:
      'são só dos mindinhos: o esquerdo no A, o direito no Ç. Ele é o dedo mais preguiçoso, então vai com calma.',
  },
  {
    id: 'g-e-h',
    titulo: 'G e H na esticadinha',
    antes: 'Essa semana, quando aparecer',
    teclas: 'G H',
    depois:
      'numa palavra, estica o indicador até lá e volta pra casa logo depois. O esquerdo cuida do G, e o direito, do H.',
  },
  {
    id: 'devagar-e-certo',
    titulo: 'Devagar e certo',
    antes:
      'Essa semana, escreve pelo menos uma mensagem por dia sem pressa nenhuma, com o dedo certo em toda tecla que você já aprendeu. Se errar, tudo bem: respira e continua devagar.',
  },
]

export const PERGUNTA_DA_MISSAO = 'Em quantos dias você conseguiu?'

/** Na ordem da tela. */
export const OPCOES_DA_MISSAO: readonly { valor: RespostaDaMissao; texto: string }[] = [
  { valor: 'nenhum', texto: 'Nenhum' },
  { valor: 'um-ou-dois', texto: '1 ou 2' },
  { valor: 'tres-a-seis', texto: '3 a 6' },
  { valor: 'todos', texto: 'Todos, sou brabo \u{1F60E}' },
]

const DIAS_DA_SEMANA = 7

/** O dia em que as missões abriram: quando o módulo da consolidação foi dominado. null = trancadas. */
export function missoesAbertasEm(etapas: readonly Etapa[], aluno: EstadoAluno): Dia | null {
  const consolidacao = etapas.find((etapa) => etapa.foco === 'tudo')
  return aluno.etapas[consolidacao?.id ?? '']?.dominadaEm ?? null
}

export interface SemanaDeMissao {
  missao: Missao
  inicio: Dia
  /** O último dia, que ainda vale. */
  fim: Dia
  resposta: RespostaDaMissao | null
}

/**
 * Todas as semanas até hoje; a última é a de agora. Cada uma traz a missão seguinte do rodízio, e só
 * o "nenhum" faz a mesma voltar.
 *
 * A resposta guarda qual era a missão, e é ela que vale. Assim o histórico continua certo se a lista
 * mudar, ou se alguém responder a semana passada depois.
 */
export function semanasDeMissao(
  abertasEm: Dia,
  respondidas: readonly MissaoRespondida[],
  hoje: Dia,
): SemanaDeMissao[] {
  const quantas = Math.max(0, Math.floor(diasEntre(abertasEm, hoje) / DIAS_DA_SEMANA)) + 1
  const semanas: SemanaDeMissao[] = []
  let vez = 0
  for (let n = 0; n < quantas; n++) {
    const inicio = somarDias(abertasEm, n * DIAS_DA_SEMANA)
    const fim = somarDias(inicio, DIAS_DA_SEMANA - 1)
    // Pelo intervalo, e não pelo dia exato: juntar dois computadores pode adiantar o começo de tudo
    const respondida = respondidas
      .filter((r) => r.inicio >= inicio && r.inicio <= fim)
      .sort((a, b) => a.respondidaEm.localeCompare(b.respondidaEm))
      .pop()
    const guardada = MISSOES.findIndex(({ id }) => id === respondida?.missao)
    if (guardada !== -1) vez = guardada
    semanas.push({ missao: MISSOES[vez]!, inicio, fim, resposta: respondida?.resposta ?? null })
    if (respondida?.resposta !== 'nenhum') vez = (vez + 1) % MISSOES.length
  }
  return semanas
}

/** "termina hoje", "termina amanhã" ou "termina quinta". */
export function quandoTermina({ fim }: SemanaDeMissao, hoje: Dia): string {
  if (fim === hoje) return 'termina hoje'
  if (fim === somarDias(hoje, 1)) return 'termina amanhã'
  return `termina ${formatarDiaDaSemana(fim)}`
}

/**
 * O que aparece embaixo da pergunta.
 * @param seguinte a semana de agora, se a pergunta é sobre a passada. Sem ela, é o último dia
 */
export function recadoDaResposta(semana: SemanaDeMissao, seguinte?: SemanaDeMissao): string {
  if (!semana.resposta) {
    return 'Ninguém tá vigiando. Responde sincero, que é a sua resposta que decide a próxima missão.'
  }
  if (semana.resposta !== 'nenhum') {
    return seguinte ? 'Valeu! Bora pra próxima.' : 'Valeu! A próxima missão chega amanhã.'
  }
  if (!seguinte) return 'Acontece. A mesma missão volta amanhã, pra você tentar de novo.'
  // Já contou a de agora antes desta: a de agora não muda mais
  return seguinte.missao === semana.missao
    ? 'Acontece. A mesma missão volta agora, pra você tentar de novo.'
    : 'Acontece. Fica anotado.'
}

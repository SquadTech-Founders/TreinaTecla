// O que a tela Progresso mostra (H22): quais sessões entram em cada número, onde cada módulo
// começou e os textos. As contas são do motor (motor/evolucao.ts e motor/meta.ts).
import type { Etapa } from '@/api/etapas'
import { formatarDia, formatarDias, formatarPpm, formatarPrecisaoExata } from '@/formatos'
import { somarDias, type Dia, type DiaDaEvolucao, type EstadoAluno } from '@/motor'
import type { SessaoSalva } from '@/progresso/formato'
import { ehParcial } from './formatosDeTreino'
import { situacaoDoModulo } from './modulos'

export type Periodo = '7' | '30' | 'tudo'

/** Na ordem da tela. dias: contando hoje. null = desde o começo. */
export const PERIODOS: readonly { valor: Periodo; texto: string; dias: number | null }[] = [
  { valor: '7', texto: '7 dias', dias: 7 },
  { valor: '30', texto: '30 dias', dias: 30 },
  { valor: 'tudo', texto: 'Tudo', dias: null },
]

/** Quantos quadradinhos tem o "Dias treinados": 4 semanas. */
export const DIAS_DO_QUADRO = 28

/**
 * Os gráficos juntam treino, teste, revisão e recuperação. Ficam de fora a prática da aula, que não
 * tem nota, o treino de uma tecla só, que é exercício puro e sai mais lento, e os jogos, que têm
 * letra solta e a pressão do relógio. Pelo mesmo motivo ficam de fora dois formatos de treino: a
 * Memória dos dedos, que mede a lembrança, e o Dedo mestre, que é quase só exercício.
 */
export function entraNoGrafico(sessao: SessaoSalva): boolean {
  const { tipo } = sessao
  return tipo !== 'aula' && tipo !== 'foco' && tipo !== 'jogo' && !ehParcial(sessao)
}

/** Um dia depois de hoje só existe se o relógio de um dos computadores estiver errado. */
export function sessoesDoPeriodo(
  sessoes: readonly SessaoSalva[],
  periodo: Periodo,
  hoje: Dia,
): SessaoSalva[] {
  const dias = PERIODOS.find(({ valor }) => valor === periodo)?.dias ?? null
  const primeiro = dias === null ? '' : somarDias(hoje, 1 - dias)
  return sessoes.filter(({ dia }) => dia >= primeiro && dia <= hoje)
}

/** Uma linha em pé no gráfico: o dia em que um módulo começou. */
export interface MarcoDoModulo {
  dia: Dia
  /** "M2". Dois módulos começados no mesmo dia: "M1 M2". */
  texto: string
}

/** Treinar de novo um módulo antigo não marca nada: só vale o primeiro dia dele. */
export function marcosDosModulos(
  etapas: readonly Etapa[],
  sessoes: readonly SessaoSalva[],
): MarcoDoModulo[] {
  const nomes = new Map<Dia, string[]>()
  for (const { id, modulo } of etapas) {
    const dias = sessoes.filter(({ etapaId }) => etapaId === id).map(({ dia }) => dia)
    const primeiro = dias.sort()[0]
    if (primeiro) nomes.set(primeiro, [...(nomes.get(primeiro) ?? []), `M${modulo}`])
  }
  return [...nomes].map(([dia, lista]) => ({ dia, texto: lista.join(' ') }))
}

/** "+5 pontos desde o começo". */
export interface Mudanca {
  texto: string
  subiu: boolean
}

function mudanca(quanto: number, unidade: (n: number) => string, periodo: Periodo): Mudanca {
  const inteiro = Math.round(quanto)
  const quando = periodo === 'tudo' ? 'desde o começo' : 'nesse período'
  if (inteiro === 0) return { texto: `sem mudança ${quando}`, subiu: false }
  const sinal = inteiro > 0 ? '+' : '-'
  return { texto: `${sinal}${unidade(Math.abs(inteiro))} ${quando}`, subiu: inteiro > 0 }
}

/** quanto: a diferença, de -1 a 1. */
export function mudancaDaPrecisao(quanto: number, periodo: Periodo): Mudanca {
  return mudanca(quanto * 100, (n) => (n === 1 ? '1 ponto' : `${n} pontos`), periodo)
}

export function mudancaDoPpm(quanto: number, periodo: Periodo): Mudanca {
  return mudanca(quanto, formatarPpm, periodo)
}

/** A linha de baixo do cartão do embalo. */
export function detalheDoEmbalo(embalo: number, recorde: number, metaMin: number): string {
  const meta = `meta hoje: ${metaMin} min`
  if (recorde === 0) return meta
  return embalo >= recorde
    ? `é o seu maior até hoje · ${meta}`
    : `seu maior foi ${formatarDias(recorde)} · ${meta}`
}

/** O gráfico em palavras, para o leitor de tela. */
export function descreverGrafico(
  nome: string,
  dias: readonly DiaDaEvolucao[],
  valor: (dia: DiaDaEvolucao) => string,
): string {
  const primeiro = dias[0]
  const ultimo = dias[dias.length - 1]
  if (!primeiro || !ultimo) return nome
  if (dias.length === 1) return `${nome}: ${valor(primeiro)} em ${formatarDia(primeiro.dia)}.`
  return `${nome}, em ${formatarDias(dias.length)} de treino: de ${valor(primeiro)} em ${formatarDia(primeiro.dia)} para ${valor(ultimo)} em ${formatarDia(ultimo.dia)}.`
}

export const precisaoDoDia = (dia: DiaDaEvolucao) => formatarPrecisaoExata(dia.precisao)
export const ppmDoDia = (dia: DiaDaEvolucao) => formatarPpm(dia.ppm)

export interface ModuloNoCaminho {
  modulo: number
  situacao: 'concluido' | 'atual' | 'falta'
}

/** Do Módulo 0 ao último, para o painel "Linha central". */
export function caminhoDosModulos(
  etapas: readonly Etapa[],
  aluno: EstadoAluno,
  modulo0Concluido: boolean,
): ModuloNoCaminho[] {
  return [
    { modulo: 0, situacao: modulo0Concluido ? 'concluido' : 'falta' },
    ...etapas.map(({ modulo }, indice): ModuloNoCaminho => {
      const situacao = situacaoDoModulo(etapas, aluno, indice)
      if (situacao === 'dominada') return { modulo, situacao: 'concluido' }
      return { modulo, situacao: situacao === 'atual' ? 'atual' : 'falta' }
    }),
  ]
}

/** "Módulos 0 e 1 concluídos, o 2 em andamento." */
export function fraseDoCaminho(caminho: readonly ModuloNoCaminho[]): string {
  const feitos = caminho.filter((m) => m.situacao === 'concluido').map((m) => String(m.modulo))
  const atual = caminho.find((m) => m.situacao === 'atual')?.modulo
  if (feitos.length === 0) return atual === undefined ? '' : `Módulo ${atual} em andamento.`
  const ultimo = feitos.pop()
  const concluidos =
    feitos.length > 0
      ? `Módulos ${feitos.join(', ')} e ${ultimo} concluídos`
      : `Módulo ${ultimo} concluído`
  return atual === undefined ? `${concluidos}.` : `${concluidos}, o ${atual} em andamento.`
}

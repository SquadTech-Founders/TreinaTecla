// Onde o aluno está no curso: em que módulo ele treina agora e como cada um aparece na
// Jornada. Funções puras, em cima do catálogo da API e do progresso salvo.
import type { Etapa } from '@/api/etapas'
import type { EstadoAluno } from '@/motor'
import { AULAS } from './aula'

/**
 *   'dominada'  passou nos testes que o módulo pede
 *   'atual'     é o módulo da vez, e a aula dele existe
 *   'em-breve'  chegou a vez dele, mas a aula ainda não foi feita
 *   'trancada'  falta dominar o anterior
 */
export type SituacaoModulo = 'dominada' | 'atual' | 'em-breve' | 'trancada'

export function situacaoDoModulo(
  etapas: readonly Etapa[],
  aluno: EstadoAluno,
  indice: number,
): SituacaoModulo {
  if (indice < aluno.etapaAtual) return 'dominada'
  if (indice > aluno.etapaAtual) return 'trancada'
  return temAula(etapas[indice]) ? 'atual' : 'em-breve'
}

/**
 * O módulo que o aluno treina agora: o atual ou, se a aula dele ainda não existe (ou o curso
 * acabou), o último que já tem aula. Assim quem dominou o módulo 1 continua treinando nele.
 */
export function indiceDaVez(etapas: readonly Etapa[], aluno: EstadoAluno): number {
  const ate = Math.min(aluno.etapaAtual, etapas.length - 1)
  for (let indice = ate; indice > 0; indice--) if (temAula(etapas[indice])) return indice
  return 0
}

/**
 * O módulo que o endereço pede (/treino?modulo=2), para treinar de novo ou rever a aula de um
 * já dominado. Sem pedido, ou pedindo um que ainda não abriu, vale o módulo da vez.
 */
export function moduloPedido(
  etapas: readonly Etapa[],
  aluno: EstadoAluno,
  pedido: unknown,
): number {
  const daVez = indiceDaVez(etapas, aluno)
  const indice = etapas.findIndex((etapa) => String(etapa.modulo) === pedido)
  return indice >= 0 && indice < daVez ? indice : daVez
}

/** Passou em todos os módulos que existem (hoje, a linha central). */
export function cursoConcluido(etapas: readonly Etapa[], aluno: EstadoAluno): boolean {
  return etapas.length > 0 && aluno.etapaAtual >= etapas.length
}

function temAula(etapa: Etapa | undefined): boolean {
  return etapa !== undefined && etapa.id in AULAS
}

/** "Módulo 1 · ASDF (mão esquerda)" → "Módulo 1 · ASDF" */
export function nomeSemDetalhe(etapa: Etapa): string {
  return etapa.nome.replace(/\s*\(.*\)$/, '')
}

/** "Módulo 1 · ASDF (mão esquerda)" → "ASDF" */
export function nomeCurto(etapa: Etapa): string {
  return nomeSemDetalhe(etapa).replace(/^.*·\s*/, '')
}

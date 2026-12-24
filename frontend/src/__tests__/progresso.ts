// Ajudante dos testes: grava e lê o progresso do convidado no localStorage, no formato
// de verdade (progresso/formato.ts), como se o aluno já tivesse usado o app antes.
import type { Revisao } from '@/motor'
import { estadoTreinado } from '@/motor/__tests__/dados'
import {
  CHAVE_PROGRESSO,
  lerProgresso,
  progressoVazio,
  type AulaSalva,
  type Comeco,
  type ProgressoSalvo,
  type SessaoSalva,
} from '@/progresso/formato'

/** Grava um progresso salvo: o de quem nunca fez nada, com o que mudar por cima. */
export function salvarProgresso(
  mudancas: Partial<Omit<ProgressoSalvo, 'comeco'>> & { comeco?: Partial<Comeco> } = {},
) {
  const vazio = progressoVazio()
  const progresso: ProgressoSalvo = {
    ...vazio,
    ...mudancas,
    comeco: { ...vazio.comeco, ...mudancas.comeco },
  }
  localStorage.setItem(CHAVE_PROGRESSO, JSON.stringify(progresso))
}

/** O progresso que está salvo agora, já conferido. null = nada salvo (ou ilegível). */
export function progressoSalvo(): ProgressoSalvo | null {
  const leitura = lerProgresso(localStorage.getItem(CHAVE_PROGRESSO))
  return leitura.tipo === 'ok' ? leitura.progresso : null
}

/** Quem já fez a aula do módulo 1: o treino e o teste abrem. */
export const AULA_FEITA: Record<string, AulaSalva> = {
  asdf: { partesFeitas: 9, concluida: true },
}

/** As aulas dos módulos 1 ao dado, todas feitas. */
export function aulasFeitasAte(modulo: number): Record<string, AulaSalva> {
  const ids = ['asdf', 'jklc', 'integracao', 'gh', 'linha_central'].slice(0, modulo)
  return Object.fromEntries(ids.map((id) => [id, { partesFeitas: 9, concluida: true }]))
}

/** Quem dominou a linha central, com a revisão do módulo 5 neste ponto da escada. */
export function comRevisao(revisao: Revisao): Pick<ProgressoSalvo, 'aulas' | 'aluno'> {
  const aluno = estadoTreinado(5)
  aluno.etapas.linha_central = {
    status: 'dominada',
    sessoesQualificadas: ['2026-12-01', '2026-12-02', '2026-12-03'],
    dominadaEm: '2026-12-03',
    revisao,
  }
  return { aulas: aulasFeitasAte(5), aluno }
}

/** Um teste do módulo 1 que não passou, sem deixar tecla fraca (só errou espalhado). */
export const TESTE_REPROVADO: SessaoSalva = {
  tipo: 'teste',
  etapaId: 'asdf',
  iniciadaEm: '2026-12-22T21:00:00.000Z',
  dia: '2026-12-22',
  nivelAjuda: 3,
  usouAjuda: false,
  caracteres: 152,
  acertos: 140,
  erros: 12,
  ppm: 11.2,
  precisao: 0.9211,
  taxaHesitacao: 0.05,
  duracaoMs: 160_000,
  qualificou: false,
  teclaFraca: false,
  dedoCerto: null,
}

/** O mesmo, mas com tecla fraca no fim: a volta passa pela recuperação (H16). */
export const REPROVADO_COM_FRACA: SessaoSalva = { ...TESTE_REPROVADO, teclaFraca: true }

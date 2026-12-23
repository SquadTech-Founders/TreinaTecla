// Ajudante dos testes: grava e lê o progresso do convidado no localStorage, no formato
// de verdade (progresso/formato.ts), como se o aluno já tivesse usado o app antes.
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

/** Um teste do módulo 1 que não passou. */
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
  dedoCerto: null,
}

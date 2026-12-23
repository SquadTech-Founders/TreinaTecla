// Ajudante dos testes: grava e lê o progresso do convidado no localStorage, no formato
// de verdade (progresso/formato.ts), como se o aluno já tivesse usado o app antes.
import {
  CHAVE_PROGRESSO,
  lerProgresso,
  progressoVazio,
  type Comeco,
  type ProgressoSalvo,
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

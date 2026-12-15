// Métricas por tecla (doc 02, seção 5): a "foto atual" de cada tecla e bigrama.
//
// Média móvel exponencial: novo = antigo + ALFA x (observado - antigo).
// Pesa mais o desempenho recente e não precisa guardar o histórico inteiro.

import { clonarEstado } from './estado'
import type { ContextoMotor, EstadoAluno, Observacao } from './tipos'

/** Aplica as tentativas da sessão nas médias de cada unidade. Devolve um estado novo. */
export function aplicarObservacoes(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  observacoes: readonly Observacao[],
): EstadoAluno {
  const { ALFA_PRECISAO, ALFA_TEMPO, PRECISAO_INICIAL } = ctx.config
  const novo = clonarEstado(estado)
  for (const o of observacoes) {
    const u = (novo.unidades[o.unidade] ??= {
      tentativas: 0,
      acertos: 0,
      precisao: PRECISAO_INICIAL,
      tempoMs: null,
      consolidadaEm: null,
    })
    u.tentativas++
    if (o.acertou) u.acertos++
    u.precisao += ALFA_PRECISAO * ((o.acertou ? 1 : 0) - u.precisao)
    if (o.intervalo !== null) {
      u.tempoMs =
        u.tempoMs === null ? o.intervalo : u.tempoMs + ALFA_TEMPO * (o.intervalo - u.tempoMs)
    }
  }
  return novo
}

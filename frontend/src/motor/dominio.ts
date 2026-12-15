// Estados de domínio por tecla (doc 01, seção 8; doc 02, seção 6): a base do
// mapa de calor e do treino adaptativo.
//
//   aquisicao       poucas tentativas ou precisão abaixo de 90%
//   desenvolvimento precisão abaixo de 95% ou 1,5 vez mais lenta que a mediana
//   estavel         precisa e no ritmo, mas ainda sem provar retenção
//   consolidada     estável + passou nas revisões de 1, 3 e 7 dias
//   recuperacao     era consolidada e piorou (o treino volta a puxar ela, RN18)

import { teclasAte } from './estado'
import { mediana } from './util'
import type { ContextoMotor, EstadoAluno, EstadoTecla } from './tipos'

/** Mediana do tempo das letras: a referência de "ritmo normal" do aluno (o espaço fica de fora). */
export function medianaTempoDasTeclas(estado: EstadoAluno): number | null {
  const tempos = Object.entries(estado.unidades)
    .filter(([unidade, m]) => unidade.length === 1 && unidade !== ' ' && m.tempoMs !== null)
    .map(([, m]) => m.tempoMs as number)
  return mediana(tempos)
}

export function classificarTecla(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  tecla: string,
): EstadoTecla {
  const c = ctx.config
  const u = estado.unidades[tecla]
  if (!u || u.tentativas < c.MIN_TENTATIVAS_TECLA) return 'aquisicao'
  const referencia = medianaTempoDasTeclas(estado)
  const lenta = !!u.tempoMs && !!referencia && u.tempoMs > c.FATOR_LENTIDAO * referencia

  if (u.consolidadaEm) {
    return u.precisao < c.PRECISAO_RECUPERACAO || lenta ? 'recuperacao' : 'consolidada'
  }
  if (u.precisao < c.PRECISAO_AQUISICAO) return 'aquisicao'
  if (u.precisao < c.PRECISAO_POR_TECLA || lenta) return 'desenvolvimento'
  return 'estavel'
}

/** Estado de todas as teclas já liberadas: { a: 'estavel', ç: 'desenvolvimento', ... }. */
export function mapaDeCalor(ctx: ContextoMotor, estado: EstadoAluno): Record<string, EstadoTecla> {
  return Object.fromEntries(
    teclasAte(ctx, estado.etapaAtual).map((tecla) => [tecla, classificarTecla(ctx, estado, tecla)]),
  )
}

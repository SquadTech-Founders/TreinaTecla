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
import type { ContextoMotor, EstadoAluno, EstadoTecla, Transicao } from './tipos'

/** Mediana do tempo das letras: a referência de "ritmo normal" do aluno (o espaço fica de fora). */
export function medianaTempoDasTeclas(estado: EstadoAluno): number | null {
  const tempos = Object.entries(estado.unidades)
    .filter(([unidade, m]) => unidade.length === 1 && unidade !== ' ' && m.tempoMs !== null)
    .map(([, m]) => m.tempoMs as number)
  return mediana(tempos)
}

/**
 * O tempo da tecla dividido pelo ritmo normal do aluno: 1,6 = 60% mais lenta que as outras.
 * null = ainda não dá para saber.
 */
export function ritmoDaTecla(estado: EstadoAluno, tecla: string): number | null {
  const tempoMs = estado.unidades[tecla]?.tempoMs
  const referencia = medianaTempoDasTeclas(estado)
  return tempoMs && referencia ? tempoMs / referencia : null
}

export function classificarTecla(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  tecla: string,
): EstadoTecla {
  const c = ctx.config
  const u = estado.unidades[tecla]
  if (!u || u.tentativas < c.MIN_TENTATIVAS_TECLA) return 'aquisicao'
  const lenta = (ritmoDaTecla(estado, tecla) ?? 0) > c.FATOR_LENTIDAO

  if (u.consolidadaEm) {
    return u.precisao < c.PRECISAO_RECUPERACAO || lenta ? 'recuperacao' : 'consolidada'
  }
  if (u.precisao < c.PRECISAO_AQUISICAO) return 'aquisicao'
  if (u.precisao < c.PRECISAO_POR_TECLA || lenta) return 'desenvolvimento'
  return 'estavel'
}

/**
 * Estado de todas as teclas já liberadas: { a: 'estavel', ç: 'desenvolvimento', ... }.
 * @param indice até qual módulo. Padrão: o atual do aluno
 */
export function mapaDeCalor(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  indice = estado.etapaAtual,
): Record<string, EstadoTecla> {
  return Object.fromEntries(
    teclasAte(ctx, indice).map((tecla) => [tecla, classificarTecla(ctx, estado, tecla)]),
  )
}

/**
 * As transições (bigramas) em que o aluno mais demora, da mais lenta para a menos lenta. É a média
 * de todos os treinos; as de uma sessão só estão no resultado.ts. O espaço fica de fora: entre uma
 * palavra e outra todo mundo respira.
 */
export function transicoesMaisLentas(ctx: ContextoMotor, estado: EstadoAluno): Transicao[] {
  const c = ctx.config
  return Object.entries(estado.unidades)
    .flatMap(([unidade, { tentativas, tempoMs }]) =>
      [...unidade].length === 2 &&
      !unidade.includes(' ') &&
      tentativas >= c.MIN_TENTATIVAS_BIGRAMA &&
      tempoMs !== null
        ? [{ transicao: unidade, tempoMs }]
        : [],
    )
    .sort((a, b) => b.tempoMs - a.tempoMs)
    .slice(0, c.QTD_TRANSICOES_MAPA)
}

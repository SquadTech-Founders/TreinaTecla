// Os detalhes de uma sessão para a tela de resultado (H13): como ficou cada tecla e quais
// transições ainda travam. Só leem o que a análise já mediu; não decidem aprovação.

import { teclasAte } from './estado'
import { mediana } from './util'
import type { ContextoMotor, DadosSessao, EstadoAluno, ResultadoTecla } from './tipos'

/** Cada tecla liberada até o módulo: a média antes e depois, e como ela foi nesta sessão. */
export function resumirTeclas(
  ctx: ContextoMotor,
  antes: EstadoAluno,
  depois: EstadoAluno,
  dados: DadosSessao,
  indice: number,
): ResultadoTecla[] {
  return teclasAte(ctx, indice).map((tecla) => {
    const precisao = depois.unidades[tecla]?.precisao ?? null
    return {
      tecla,
      antes: antes.unidades[tecla]?.precisao ?? null,
      precisao,
      tentativas: dados.porUnidade[tecla]?.tentativas ?? 0,
      erros: dados.porUnidade[tecla]?.erros ?? 0,
      naMeta: precisao !== null && precisao >= ctx.config.PRECISAO_POR_TECLA,
    }
  })
}

/**
 * As transições (bigramas) FATOR_LENTIDAO vezes mais lentas que a mediana das transições da
 * própria sessão. O tempo só vem de acerto de primeira: a pessoa acerta, mas pensa antes.
 */
export function transicoesLentas(ctx: ContextoMotor, dados: DadosSessao): string[] {
  const c = ctx.config
  const medidas = Object.entries(dados.porUnidade).flatMap(([unidade, m]) =>
    unidade.length === 2 &&
    m.tempoMedioMs !== null &&
    m.tentativas - m.erros >= c.MIN_ACERTOS_TRANSICAO
      ? [{ unidade, tempo: m.tempoMedioMs }]
      : [],
  )
  const referencia = mediana(medidas.map((m) => m.tempo))
  if (referencia === null) return []
  return medidas
    .filter((m) => m.tempo > c.FATOR_LENTIDAO * referencia)
    .sort((a, b) => b.tempo - a.tempo)
    .slice(0, c.QTD_TRANSICOES_LENTAS)
    .map((m) => m.unidade)
}

// Ajuda visual que vai sumindo (doc 01, seção 11; doc 02, seção 10).
//
//   1 completa      teclado + mãos + dedo indicado + próxima tecla acesa
//   2 parcial       teclado visível, sem destacar a próxima tecla
//   3 sob demanda   sem teclado; botão de ajuda (usar = usouAjuda no teste)
//   4 mínima        sem teclado; dica só depois de 2 erros seguidos na mesma tecla
//   5 independência só o texto
//
// Quando entra tecla nova, a precisão média cai e a ajuda volta sozinha.

import { teclasAte } from './estado'
import { soma } from './util'
import type { ContextoMotor, EstadoAluno, NivelAjuda } from './tipos'

export function nivelDeAjuda(ctx: ContextoMotor, estado: EstadoAluno): NivelAjuda {
  const c = ctx.config
  const etapa = ctx.etapas[estado.etapaAtual]
  if (!etapa) return 5 // linha central concluída

  const teclas = teclasAte(ctx, estado.etapaAtual)
  const precisoes = teclas.map((tecla) => estado.unidades[tecla]?.precisao ?? c.PRECISAO_INICIAL)
  const media = soma(precisoes) / teclas.length
  const testesAprovados = estado.etapas[etapa.id]?.sessoesQualificadas.length ?? 0

  if (media < c.AJUDA_COMPLETA_ABAIXO) return 1
  if (media < c.AJUDA_PARCIAL_ABAIXO) return 2
  if (testesAprovados === 0) return 3
  return 4
}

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

/** @param indice o módulo que vai ser treinado. Padrão: o atual do aluno. */
export function nivelDeAjuda(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  indice = estado.etapaAtual,
): NivelAjuda {
  const c = ctx.config
  const etapa = ctx.etapas[indice]
  // Linha central concluída: só o texto, também ao treinar de novo um módulo antigo
  if (!etapa || estado.etapaAtual >= ctx.etapas.length) return 5

  const teclas = teclasAte(ctx, indice)
  const precisoes = teclas.map((tecla) => estado.unidades[tecla]?.precisao ?? c.PRECISAO_INICIAL)
  const media = soma(precisoes) / teclas.length
  const testesAprovados = estado.etapas[etapa.id]?.sessoesQualificadas.length ?? 0

  if (media < c.AJUDA_COMPLETA_ABAIXO) return 1
  if (media < c.AJUDA_PARCIAL_ABAIXO) return 2
  if (testesAprovados === 0) return 3
  return 4
}

/**
 * O nível no treino de uma tecla só: vale a precisão dela, e não a do módulo. Quem escolheu a
 * tecla que não sai vê o teclado, mesmo se as outras já forem boas.
 */
export function nivelDeAjudaDaTecla(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  tecla: string,
): NivelAjuda {
  const c = ctx.config
  const precisao = estado.unidades[tecla]?.precisao ?? c.PRECISAO_INICIAL
  if (precisao < c.AJUDA_COMPLETA_ABAIXO) return 1
  return precisao < c.AJUDA_PARCIAL_ABAIXO ? 2 : 3
}

/**
 * O nível no TESTE. No módulo em que ajuda não vale (RN17), o teclado nunca aparece sozinho:
 * senão o teste já começaria reprovado sem o aluno ter pedido nada.
 */
export function nivelDeAjudaNoTeste(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  indice = estado.etapaAtual,
): NivelAjuda {
  const nivel = nivelDeAjuda(ctx, estado, indice)
  return ctx.etapas[indice]?.semAjuda && nivel < 3 ? 3 : nivel
}

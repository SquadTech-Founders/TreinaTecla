// Os módulos que pedem testes em dias diferentes (RN15): o que a tela diz sobre os dias. Quem
// faz a conta é o motor (avancoDaEtapa); aqui só entra o texto.
import { formatarDia } from '@/formatos'
import { diaDoAluno, type ContextoMotor, type ProgressoEtapa } from '@/motor'

/** Por que não adianta fazer todos os testes no mesmo dia. */
export const POR_QUE_OUTRO_DIA =
  'Por que não tudo de uma vez? Porque a mão guarda melhor o movimento quando o treino volta em outro dia, com uma noite de sono no meio.'

/** A hora em que o dia do aluno vira (RN16). Antes dela, o próximo dia ainda é "hoje". */
function viraHoje(ctx: ContextoMotor, agora: Date): boolean {
  return agora.getHours() < ctx.config.HORA_VIRADA_DIA
}

/** Quando um teste volta a contar: "amanhã, a partir das 4h". */
export function proximoDia(ctx: ContextoMotor, agora: Date): string {
  const dia = viraHoje(ctx, agora) ? 'hoje' : 'amanhã'
  return `${dia}, a partir das ${ctx.config.HORA_VIRADA_DIA}h`
}

/** Um carimbo por dia que o módulo pede. */
export interface Carimbo {
  numero: number
  feito: boolean
  /** O dia que já contou ("28/12") ou quando dá para ganhar este ("hoje", "amanhã", "falta"). */
  quando: string
}

export function carimbosDosDias(
  ctx: ContextoMotor,
  progresso: ProgressoEtapa,
  agora: Date,
): Carimbo[] {
  const { diasAprovados, diasNecessarios } = progresso
  const hojeJaContou = diasAprovados.includes(diaDoAluno(ctx, agora))
  const amanha = viraHoje(ctx, agora) ? `às ${ctx.config.HORA_VIRADA_DIA}h` : 'amanhã'
  return Array.from({ length: diasNecessarios }, (_, i) => {
    const dia = diasAprovados[i]
    if (dia) return { numero: i + 1, feito: true, quando: formatarDia(dia) }
    const proximo = i === diasAprovados.length
    const quando = !proximo ? 'falta' : hojeJaContou ? amanha : 'hoje'
    return { numero: i + 1, feito: false, quando }
  })
}

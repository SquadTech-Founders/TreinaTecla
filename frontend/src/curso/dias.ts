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

/** O mesmo, curto, para caber no carimbo: "amanhã". De madrugada, "às 4h". */
export function proximoDiaCurto(ctx: ContextoMotor, agora: Date): string {
  return viraHoje(ctx, agora) ? `às ${ctx.config.HORA_VIRADA_DIA}h` : 'amanhã'
}

/** Um carimbo por dia que o módulo pede, ou por degrau da escada de revisões. */
export interface Carimbo {
  /** "Dia 1", "7 dias" */
  titulo: string
  feito: boolean
  /** O degrau da vez, na escada de revisões. */
  atual?: boolean
  /** O dia que já contou ("28/12") ou quando dá para ganhar este ("hoje", "amanhã", "falta"). */
  quando?: string
}

export function carimbosDosDias(
  ctx: ContextoMotor,
  progresso: ProgressoEtapa,
  agora: Date,
): Carimbo[] {
  const { diasAprovados, diasNecessarios } = progresso
  const hojeJaContou = diasAprovados.includes(diaDoAluno(ctx, agora))
  return Array.from({ length: diasNecessarios }, (_, i) => {
    const titulo = `Dia ${i + 1}`
    const dia = diasAprovados[i]
    if (dia) return { titulo, feito: true, quando: formatarDia(dia) }
    const proximo = i === diasAprovados.length
    const quando = !proximo ? 'falta' : hojeJaContou ? proximoDiaCurto(ctx, agora) : 'hoje'
    return { titulo, feito: false, quando }
  })
}

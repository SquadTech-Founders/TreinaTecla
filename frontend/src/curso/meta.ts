// O que as telas dizem sobre a meta do dia e o embalo (H36). Quem faz a conta é o motor
// (motor/meta.ts); aqui só entra o texto.
import { formatarDias } from '@/formatos'
import type { ConfigMotor, MetaDoDia } from '@/motor'

const MS_POR_MINUTO = 60_000

/** Só minutos inteiros já treinados: com 4 min e 50 s, ainda são 4. */
export function minutosTreinados({ treinadoMs }: MetaDoDia): number {
  return Math.floor(treinadoMs / MS_POR_MINUTO)
}

/** "Falta 1 minutinho". Arredonda para cima, para nunca prometer menos do que falta. */
function falta({ metaMin, treinadoMs }: MetaDoDia): string {
  const minutos = Math.ceil(metaMin - treinadoMs / MS_POR_MINUTO)
  return minutos === 1 ? 'Falta 1 minutinho' : `Faltam ${minutos} minutos`
}

/** A frase do cartão da Jornada. */
export function recadoDaMeta(meta: MetaDoDia, embalo: number): string {
  if (meta.bateu) return `Meta batida! Embalo: ${formatarDias(embalo)}. Pode continuar à vontade.`
  return embalo === 0
    ? `${falta(meta)} pra pegar embalo.`
    : `${falta(meta)} pro embalo subir pra ${formatarDias(embalo + 1)}.`
}

export const COMO_FUNCIONA_O_EMBALO =
  'Bateu a meta, o embalo sobe 1. Perdeu um dia, desce 1, sem voltar pro zero.'

export function comoFuncionaAMeta(config: ConfigMotor): string {
  const { META_TECLAS_POR_MINUTO, META_MAXIMA_MIN } = config
  return `A meta cresce 1 min a cada ${META_TECLAS_POR_MINUTO} teclas que você domina (até ${META_MAXIMA_MIN} min). Aula, treino, teste, revisão e jogo contam.`
}

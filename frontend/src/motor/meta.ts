// A meta mínima diária e o embalo (H36, DEC-033 e DEC-301).
//
//   meta     5 min + 1 min a cada 4 teclas dominadas, até 20 min
//   embalo   sobe 1 a cada dia com a meta batida e desce 1 a cada dia perdido, sem passar de zero
//
// A meta de um dia é decidida na primeira sessão dele e não muda mais: quem domina uma tecla no
// meio do treino não vê "5 de 5 min" virar "5 de 6 min". Por isso cada sessão guarda a sua.
//
// O embalo não é guardado em lugar nenhum: ele sai das sessões. Assim dois computadores que juntam
// o que têm chegam sempre no mesmo número.
import { mapaDeCalor } from './dominio'
import { diasEntre, porDia, soma } from './util'
import type { ContextoMotor, Dia, EstadoAluno } from './tipos'

const MS_POR_MINUTO = 60_000

/** O que a conta precisa de cada sessão. */
export interface TempoTreinado {
  dia: Dia
  /** Sem as pausas longas. */
  duracaoMs: number
  /** A meta do dia dela, em minutos. null = sessão de antes da H36. */
  metaMin: number | null
}

/** Como está um dia: quanto já treinou e quanto precisa. */
export interface MetaDoDia {
  metaMin: number
  treinadoMs: number
  bateu: boolean
}

type SoConfig = Pick<ContextoMotor, 'config'>

/** A meta de quem começa o dia com este estado. */
export function calcularMeta(ctx: ContextoMotor, estado: EstadoAluno): number {
  const { META_BASE_MIN, META_TECLAS_POR_MINUTO, META_MAXIMA_MIN } = ctx.config
  const dominadas = Object.values(mapaDeCalor(ctx, estado)).filter(
    (tecla) => tecla === 'estavel' || tecla === 'consolidada',
  ).length
  return Math.min(META_BASE_MIN + Math.floor(dominadas / META_TECLAS_POR_MINUTO), META_MAXIMA_MIN)
}

/** O dia dado, com a meta que já valia nele ou, se ele ainda não começou, com a de agora. */
export function metaDoDia(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  sessoes: readonly TempoTreinado[],
  dia: Dia,
): MetaDoDia {
  const doDia = sessoes.filter((sessao) => sessao.dia === dia)
  return doDia.length > 0
    ? fecharDia(ctx, doDia)
    : { metaMin: calcularMeta(ctx, estado), treinadoMs: 0, bateu: false }
}

/**
 * Dois computadores sem internet podem ter começado o mesmo dia com metas diferentes. Vale a menor:
 * juntar nunca tira de ninguém uma meta já batida.
 */
function fecharDia({ config }: SoConfig, doDia: readonly TempoTreinado[]): MetaDoDia {
  const metas = doDia.flatMap(({ metaMin }) => (metaMin === null ? [] : [metaMin]))
  const metaMin = metas.length > 0 ? Math.min(...metas) : config.META_BASE_MIN
  const treinadoMs = soma(doDia.map((sessao) => sessao.duracaoMs))
  return { metaMin, treinadoMs, bateu: treinadoMs >= metaMin * MS_POR_MINUTO }
}

/** A última sessão da lista foi a que completou a meta do dia dela. */
export function bateuNaUltima(ctx: SoConfig, sessoes: readonly TempoTreinado[]): boolean {
  const ultima = sessoes[sessoes.length - 1]
  if (!ultima) return false
  const { bateu, metaMin, treinadoMs } = fecharDia(
    ctx,
    sessoes.filter((sessao) => sessao.dia === ultima.dia),
  )
  return bateu && treinadoMs - ultima.duracaoMs < metaMin * MS_POR_MINUTO
}

/** Como foi cada dia com treino, do mais antigo ao mais novo. */
export function diasTreinados(
  ctx: SoConfig,
  sessoes: readonly TempoTreinado[],
): Map<Dia, MetaDoDia> {
  return new Map(porDia(sessoes).map(([dia, doDia]) => [dia, fecharDia(ctx, doDia)]))
}

/** O embalo no dia dado. Hoje ainda não acabou: sem a meta batida, ele não sobe, mas não desce. */
export function calcularEmbalo(
  ctx: SoConfig,
  sessoes: readonly TempoTreinado[],
  hoje: Dia,
): number {
  const batidos = subidas(ctx, sessoes, hoje)
  const ultimo = batidos[batidos.length - 1]
  return ultimo ? descer(ultimo.embalo, ultimo.dia, hoje) : 0
}

/** O maior embalo que a pessoa já teve, até o dia dado. */
export function maiorEmbalo(ctx: SoConfig, sessoes: readonly TempoTreinado[], hoje: Dia): number {
  return Math.max(0, ...subidas(ctx, sessoes, hoje).map(({ embalo }) => embalo))
}

/** Os dias com a meta batida, na ordem, e em quanto o embalo ficou em cada um. */
function subidas(
  ctx: SoConfig,
  sessoes: readonly TempoTreinado[],
  hoje: Dia,
): { dia: Dia; embalo: number }[] {
  const lista: { dia: Dia; embalo: number }[] = []
  for (const [dia, { bateu }] of diasTreinados(ctx, sessoes)) {
    // Um dia depois de hoje só existe se o relógio de um dos computadores estiver errado
    if (!bateu || dia > hoje) continue
    const anterior = lista[lista.length - 1]
    lista.push({ dia, embalo: (anterior ? descer(anterior.embalo, anterior.dia, dia) : 0) + 1 })
  }
  return lista
}

/** Tira 1 por dia perdido entre os dois, sem contar nenhum deles. */
function descer(embalo: number, ultimoBatido: Dia, dia: Dia): number {
  const perdidos = Math.max(0, diasEntre(ultimoBatido, dia) - 1)
  return Math.max(0, embalo - perdidos)
}

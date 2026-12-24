// A escada de revisões na tela: os degraus, quando é a próxima e o que está sendo revisado. Quem
// faz a conta é o motor (registrarRevisao e degrauDaRevisao); aqui só entra o texto.
import type { Etapa } from '@/api/etapas'
import { formatarDia } from '@/formatos'
import {
  degrauDaRevisao,
  diaDoAluno,
  somarDias,
  type ContextoMotor,
  type Dia,
  type Revisao,
} from '@/motor'
import { proximoDia, proximoDiaCurto, type Carimbo } from './dias'
import { nomeSemDetalhe } from './modulos'

/** "7 dias" */
export function emDias(dias: number): string {
  return `${dias} ${dias === 1 ? 'dia' : 'dias'}`
}

/** Um carimbo por degrau: os vencidos, o da vez (com a data) e os que faltam. */
export function degrausDaRevisao(ctx: ContextoMotor, revisao: Revisao, agora: Date): Carimbo[] {
  const degrau = degrauDaRevisao(revisao)
  const hoje = diaDoAluno(ctx, agora)
  const { proxima } = revisao
  const amanha = proxima === somarDias(hoje, 1) ? proximoDiaCurto(ctx, agora) : formatarDia(proxima)
  return ctx.config.INTERVALOS_REVISAO.map((dias, i) => {
    const titulo = emDias(dias)
    if (i < degrau) return { titulo, feito: true }
    if (i > degrau) return { titulo, feito: false, quando: 'falta' }
    return { titulo, feito: false, atual: true, quando: proxima <= hoje ? 'hoje' : amanha }
  })
}

/** Quando é a próxima revisão: "hoje", "amanhã, a partir das 4h" ou "dia 02/01". */
export function quandoRevisar(ctx: ContextoMotor, proxima: Dia, agora: Date): string {
  const hoje = diaDoAluno(ctx, agora)
  if (proxima <= hoje) return 'hoje'
  return proxima === somarDias(hoje, 1) ? proximoDia(ctx, agora) : `dia ${formatarDia(proxima)}`
}

/** O que a revisão cobre: "a linha central" ou, num módulo comum, "o Módulo 7 · N M". */
export function oQueRevisar(etapa: Etapa): string {
  return etapa.foco === 'tudo' ? 'a linha central' : `o ${nomeSemDetalhe(etapa)}`
}

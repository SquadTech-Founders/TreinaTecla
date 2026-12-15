// O estado do aluno e o catálogo de módulos.

import type { Etapa } from '@/api/etapas'
import type { ContextoMotor, EstadoAluno, RegistroEtapa } from './tipos'

/** Estado de quem está começando agora: módulo 1, nenhuma tecla vista. */
export function criarEstado(): EstadoAluno {
  return { etapaAtual: 0, unidades: {}, etapas: {} }
}

/**
 * Cópia completa do estado. As regras mexem na cópia e devolvem ela: o estado que
 * chegou nunca muda (funções puras). Copia campo por campo, em vez de usar
 * structuredClone, porque o estado pode chegar de uma store do Pinia, e o
 * structuredClone não aceita os objetos reativos do Vue.
 */
export function clonarEstado(estado: EstadoAluno): EstadoAluno {
  return {
    etapaAtual: estado.etapaAtual,
    unidades: Object.fromEntries(
      Object.entries(estado.unidades).map(([unidade, metrica]) => [unidade, { ...metrica }]),
    ),
    etapas: Object.fromEntries(
      Object.entries(estado.etapas).map(([id, registro]) => [
        id,
        {
          ...registro,
          sessoesQualificadas: [...registro.sessoesQualificadas],
          revisao: registro.revisao ? { ...registro.revisao } : null,
        },
      ]),
    ),
  }
}

/** O registro do módulo no estado; cria um vazio se ainda não existir. Use só numa cópia. */
export function registroDaEtapa(estado: EstadoAluno, id: string): RegistroEtapa {
  estado.etapas[id] ??= {
    status: 'em_treino',
    sessoesQualificadas: [],
    dominadaEm: null,
    revisao: null,
  }
  return estado.etapas[id]
}

/** O módulo no índice dado; erro se não existir. */
export function etapaNoIndice(ctx: ContextoMotor, indice: number): Etapa {
  const etapa = ctx.etapas[indice]
  if (!etapa) throw new Error(`Não existe módulo no índice ${indice} do catálogo.`)
  return etapa
}

/** Todas as teclas liberadas até o módulo do índice dado, inclusive (as teclas são cumulativas). */
export function teclasAte(ctx: ContextoMotor, indice: number): string[] {
  const limite = Math.min(indice, ctx.etapas.length - 1)
  return ctx.etapas.slice(0, limite + 1).flatMap((etapa) => etapa.teclasNovas)
}

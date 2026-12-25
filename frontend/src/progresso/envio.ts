// O que falta mandar para a conta, no formato da API (H19). Função pura: quem manda é a
// stores/envio.ts.
//
// A foto (começo, módulos e teclas) vai sempre inteira. As sessões vão só as que a conta ainda não
// tem, em lotes: um convidado antigo pode ter centenas.
import type {
  ModuloDoAluno,
  ProgressoParaEnviar,
  SessaoParaEnviar,
  UnidadeParaEnviar,
} from '@/api/progresso'
import type { ProgressoSalvo, SessaoSalva } from './formato'

/** Quantas sessões vão em cada pedido. A API aceita até 100. */
export const SESSOES_POR_ENVIO = 50

export interface Envio {
  corpo: ProgressoParaEnviar
  /** Deu certo: a conta tem tudo até esta mudança (ProgressoSalvo.enviadas). */
  ate: number
}

/** O próximo pedido. null = a conta já tem tudo. */
export function proximoEnvio(progresso: ProgressoSalvo): Envio | null {
  if (progresso.mudancas <= progresso.enviadas) return null
  const faltam = progresso.sessoes
    .filter((sessao) => sessao.mudanca > progresso.enviadas)
    .sort((a, b) => a.mudanca - b.mudanca)
  const lote = faltam.slice(0, SESSOES_POR_ENVIO)
  const ultima = lote[lote.length - 1]
  return {
    corpo: {
      comeco: progresso.comeco,
      modulos: modulosDe(progresso),
      unidades: unidadesDe(progresso),
      sessoes: lote.map(sessaoParaEnviar),
    },
    // Sobrou sessão para o próximo lote: por enquanto, só até a última deste
    ate: ultima && lote.length < faltam.length ? ultima.mudanca : progresso.mudancas,
  }
}

function modulosDe({ aulas, aluno }: ProgressoSalvo): ModuloDoAluno[] {
  const ids = new Set([...Object.keys(aulas), ...Object.keys(aluno.etapas)])
  return [...ids].map((etapaId) => {
    const revisao = aluno.etapas[etapaId]?.revisao
    return {
      etapaId,
      aulaPartes: aulas[etapaId]?.partesFeitas ?? 0,
      aulaConcluida: aulas[etapaId]?.concluida ?? false,
      dominadaEm: aluno.etapas[etapaId]?.dominadaEm ?? null,
      revisao: revisao ? { ...revisao } : null,
    }
  })
}

function unidadesDe({ aluno }: ProgressoSalvo): UnidadeParaEnviar[] {
  return Object.entries(aluno.unidades).map(([unidade, metrica]) => ({ unidade, ...metrica }))
}

function sessaoParaEnviar(salva: SessaoSalva): SessaoParaEnviar {
  // A mudanca não vai: ela só vale neste navegador
  const { mudanca: _mudanca, porUnidade, ...sessao } = salva
  return {
    ...sessao,
    porUnidade: Object.entries(porUnidade ?? {}).map(([unidade, metrica]) => {
      const [tentativas, erros, tempoMedioMs] = metrica
      return { unidade, tentativas, erros, tempoMedioMs }
    }),
  }
}

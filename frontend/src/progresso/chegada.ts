// O que a conta tem, no formato deste navegador (H20). É o caminho de volta do envio.ts. Função
// pura: quem busca é a stores/envio.ts, e quem junta com o que já está aqui é o juntar.ts.
import type { ModuloDoAluno, ProgressoDaApi, SessaoDaApi } from '@/api/progresso'
import type { Etapa } from '@/api/etapas'
import type { EstadoAluno, RegistroEtapa } from '@/motor'
import { lerProgresso, VERSAO_PROGRESSO, type AulaSalva, type ProgressoSalvo } from './formato'
import { diasAprovados } from './juntar'

/**
 * Passa pela mesma conferência do que vem do localStorage. O servidor pode ter sido atualizado com
 * este app aberto: uma sessão que ele ainda não conhece fica de fora e, se o resto não fizer
 * sentido, dá erro aqui, antes de tocar no progresso que está bom.
 */
export function progressoDaConta(api: ProgressoDaApi, etapas: readonly Etapa[]): ProgressoSalvo {
  const progresso: ProgressoSalvo = {
    versao: VERSAO_PROGRESSO,
    comeco: api.comeco,
    aulas: aulasDe(api.modulos),
    aluno: alunoDe(api, etapas),
    // A mudanca de verdade é dada na hora de juntar: ela só vale neste navegador
    sessoes: api.sessoes.map((sessao) => ({
      ...sessao,
      iniciadaEm: new Date(sessao.iniciadaEm).toISOString(), // a API corta os milissegundos zerados
      mudanca: 1,
      porUnidade: null,
    })),
    missoes: api.missoes.map((missao) => ({
      ...missao,
      respondidaEm: new Date(missao.respondidaEm).toISOString(),
    })),
    mudancas: 1,
    enviadas: 1,
    recusou: 0,
    recomecos: api.recomecos,
  }
  const leitura = lerProgresso(JSON.stringify(progresso))
  if (leitura.tipo !== 'ok') throw new Error('A conta mandou um progresso que este app não entende')
  return leitura.progresso
}

/** Só as que já começaram: módulo sem aula feita não tem a chave. */
function aulasDe(modulos: readonly ModuloDoAluno[]): Record<string, AulaSalva> {
  return Object.fromEntries(
    modulos
      .filter((modulo) => modulo.aulaPartes > 0 || modulo.aulaConcluida)
      .map((modulo) => [
        modulo.etapaId,
        { partesFeitas: modulo.aulaPartes, concluida: modulo.aulaConcluida },
      ]),
  )
}

function alunoDe({ modulos, unidades, sessoes }: ProgressoDaApi, etapas: readonly Etapa[]) {
  const aluno: EstadoAluno = {
    etapaAtual: etapaAtualDe(modulos, etapas),
    unidades: Object.fromEntries(unidades.map(({ unidade, ...metrica }) => [unidade, metrica])),
    etapas: Object.fromEntries(modulos.map((m) => [m.etapaId, registroDe(m, sessoes)])),
  }
  return aluno
}

/** O banco não guarda o módulo atual: é o primeiro da lista que ainda não foi dominado. */
function etapaAtualDe(modulos: readonly ModuloDoAluno[], etapas: readonly Etapa[]): number {
  const dominados = new Set(modulos.filter((m) => m.dominadaEm).map((m) => m.etapaId))
  const primeiro = etapas.findIndex((etapa) => !dominados.has(etapa.id))
  return primeiro === -1 ? etapas.length : primeiro
}

/** O banco também não guarda os testes aprovados à parte: eles saem das sessões. */
function registroDe(modulo: ModuloDoAluno, sessoes: readonly SessaoDaApi[]): RegistroEtapa {
  return {
    status: modulo.dominadaEm ? 'dominada' : 'em_treino',
    sessoesQualificadas: diasAprovados(sessoes, modulo.etapaId),
    dominadaEm: modulo.dominadaEm,
    revisao: modulo.revisao,
  }
}

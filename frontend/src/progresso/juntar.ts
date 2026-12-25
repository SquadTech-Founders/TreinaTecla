// Junta dois progressos num só (H19): o que o aluno fez sem conta e o que já estava na conta dele.
//
// A regra é "junta, e nada anda para trás" (DEC-266), a MESMA do servidor (ProgressoRepository.java):
// mudou aqui, muda lá.
//   começo e aulas   o que já foi feito continua feito
//   módulos          dominado continua dominado
//   revisões         vale a que foi feita por último
//   teclas           vale a foto de quem treinou mais
//   sessões          todas, cada uma uma vez só (pelo código)
//
// Função pura: recebe os dois e devolve um novo.
import type { Dia, EstadoAluno, MetricaUnidade, RegistroEtapa, Revisao } from '@/motor'
import type { AulaSalva, ProgressoSalvo, SessaoSalva } from './formato'

/**
 * @param conta o que continua: as contas do envio são as dele
 * @param chega o que vai entrar. As sessões dele ainda não foram para esta conta
 */
export function juntarProgressos(conta: ProgressoSalvo, chega: ProgressoSalvo): ProgressoSalvo {
  const jaTem = new Set(conta.sessoes.map((sessao) => sessao.codigo))
  const novas = chega.sessoes
    .filter((sessao) => !jaTem.has(sessao.codigo))
    .map((sessao, i) => ({ ...sessao, mudanca: conta.mudancas + 1 + i }))
  return {
    versao: conta.versao,
    comeco: {
      papoRetoVisto: conta.comeco.papoRetoVisto || chega.comeco.papoRetoVisto,
      modulo0Concluido: conta.comeco.modulo0Concluido || chega.comeco.modulo0Concluido,
    },
    aulas: juntarChaves(conta.aulas, chega.aulas, juntarAula),
    aluno: juntarAluno(conta.aluno, chega.aluno, novas),
    sessoes: [...conta.sessoes, ...novas].sort(porInicio),
    mudancas: conta.mudancas + novas.length + 1,
    enviadas: conta.enviadas,
    recusou: 0,
  }
}

function porInicio(a: SessaoSalva, b: SessaoSalva): number {
  return Date.parse(a.iniciadaEm) - Date.parse(b.iniciadaEm)
}

/** As chaves dos dois. A que existe nos dois passa pela regra. */
function juntarChaves<T>(
  a: Readonly<Record<string, T>>,
  b: Readonly<Record<string, T>>,
  regra: (a: T, b: T) => T,
): Record<string, T> {
  const juntas: Record<string, T> = { ...a }
  for (const [chave, valor] of Object.entries(b)) {
    const antes = a[chave]
    juntas[chave] = antes === undefined ? valor : regra(antes, valor)
  }
  return juntas
}

function juntarAula(a: AulaSalva, b: AulaSalva): AulaSalva {
  return {
    partesFeitas: Math.max(a.partesFeitas, b.partesFeitas),
    concluida: a.concluida || b.concluida,
  }
}

function juntarAluno(
  conta: EstadoAluno,
  chega: EstadoAluno,
  novas: readonly SessaoSalva[],
): EstadoAluno {
  const etapas: Record<string, RegistroEtapa> = {}
  for (const id of new Set([...Object.keys(conta.etapas), ...Object.keys(chega.etapas)])) {
    const a = conta.etapas[id]
    const b = chega.etapas[id]
    const dominadaEm = primeiroDia(a?.dominadaEm, b?.dominadaEm)
    etapas[id] = {
      status: dominadaEm ? 'dominada' : 'em_treino',
      // Só os testes das sessões que entraram agora: contar os dois lados dobraria os repetidos
      sessoesQualificadas: [
        ...(a?.sessoesQualificadas ?? []),
        ...novas
          .filter((s) => s.tipo === 'teste' && s.qualificou && s.etapaId === id)
          .map((s) => s.dia),
      ].sort(),
      dominadaEm,
      revisao: revisaoMaisNova(a?.revisao ?? null, b?.revisao ?? null),
    }
  }
  return {
    etapaAtual: Math.max(conta.etapaAtual, chega.etapaAtual),
    unidades: juntarChaves(conta.unidades, chega.unidades, juntarUnidade),
    etapas,
  }
}

/** Quem treinou mais já conta tudo o que veio antes. Tecla consolidada continua marcada (RN18). */
function juntarUnidade(a: MetricaUnidade, b: MetricaUnidade): MetricaUnidade {
  const maisTreinada = b.tentativas > a.tentativas ? b : a
  return { ...maisTreinada, consolidadaEm: primeiroDia(a.consolidadaEm, b.consolidadaEm) }
}

/**
 * Quem passa ganha uma data mais longe; quem não passa fica na mesma data, com uma falha a mais.
 * Então a data, e depois as falhas, dizem qual das duas foi feita por último.
 */
function revisaoMaisNova(a: Revisao | null, b: Revisao | null): Revisao | null {
  if (!a || !b) return a ?? b
  if (a.proxima !== b.proxima) return b.proxima > a.proxima ? b : a
  return b.falhas > a.falhas ? b : a
}

function primeiroDia(a: Dia | null | undefined, b: Dia | null | undefined): Dia | null {
  if (a && b) return a < b ? a : b
  return a ?? b ?? null
}

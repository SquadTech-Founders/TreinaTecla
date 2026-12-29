// Junta dois progressos num só: o que o aluno fez sem conta com o que já estava na conta dele
// (H19), e o que a conta tem com o que está neste navegador (H20).
//
// A regra é "junta, e nada anda para trás" (DEC-266), a MESMA do servidor (ProgressoRepository.java):
// mudou aqui, muda lá.
//   começo e aulas   o que já foi feito continua feito
//   módulos          dominado continua dominado
//   revisões         vale a que foi feita por último
//   teclas           vale a foto de quem treinou mais
//   sessões          todas, cada uma uma vez só (pelo código)
//   missões          uma resposta por semana, a que foi dada por último
//
// Funções puras: recebem os dois e devolvem um novo.
import type { Dia, EstadoAluno, MetricaUnidade, RegistroEtapa, Revisao } from '@/motor'
import type { AulaSalva, MissaoRespondida, ProgressoSalvo, SessaoSalva } from './formato'

/**
 * Leva para a conta o que foi feito sem ela.
 * @param conta o que continua: as contas do envio são as dele
 * @param chega o que vai entrar. As sessões dele ainda não foram para esta conta
 */
export function juntarProgressos(conta: ProgressoSalvo, chega: ProgressoSalvo): ProgressoSalvo {
  const novas = sessoesNovas(conta, chega).map((sessao, i) => ({
    ...sessao,
    mudanca: conta.mudancas + 1 + i,
  }))
  return {
    versao: conta.versao,
    ...juntarComecoEAulas(conta, chega),
    aluno: juntarAluno(conta.aluno, chega.aluno, testesAprovados(conta, novas)),
    sessoes: [...conta.sessoes, ...novas].sort(porInicio),
    missoes: juntarMissoes(conta.missoes, chega.missoes),
    mudancas: conta.mudancas + novas.length + 1,
    enviadas: conta.enviadas,
    recusou: 0,
    recomecos: conta.recomecos,
  }
}

/**
 * Traz para este navegador o que a conta tem. No empate, vale a da conta: assim dois computadores
 * que buscam terminam iguais.
 *
 * Nada do que chega precisa ser mandado de volta. A chegada entra na conta das mudanças como a
 * primeira de todas, já enviada, e cada uma das outras anda uma casa: o que faltava mandar
 * continua faltando.
 *
 * Só não junta se a pessoa apagou o progresso em outro computador: a cópia daqui é de antes, e
 * juntar traria tudo de volta. Aí ela sai, e fica o que a conta tem.
 * @param aqui o progresso deste navegador
 * @param conta o que veio da API (chegada.ts)
 */
export function receberDaConta(aqui: ProgressoSalvo, conta: ProgressoSalvo): ProgressoSalvo {
  if (ehDeOutroRecomeco(aqui, conta)) {
    const { recusou, mudancas } = aqui
    // As contas do envio não voltam ao zero: um pedido que ainda está no caminho usa elas
    return { ...conta, recusou, mudancas: mudancas + 1, enviadas: mudancas + 1 }
  }
  const enviadas = aqui.enviadas + 1
  const novas = sessoesNovas(aqui, conta).map((sessao) => ({ ...sessao, mudanca: enviadas }))
  const respostas = new Map(conta.sessoes.map((sessao) => [sessao.codigo, sessao.dedoCerto]))
  const daqui = aqui.sessoes.map((sessao) => ({
    ...sessao,
    mudanca: sessao.mudanca + 1,
    // Respondeu "usou o dedo certo?" em outro computador, depois de a sessão já estar aqui
    dedoCerto: sessao.dedoCerto ?? respostas.get(sessao.codigo) ?? null,
  }))
  return {
    versao: aqui.versao,
    ...juntarComecoEAulas(conta, aqui),
    aluno: juntarAluno(conta.aluno, aqui.aluno, testesAprovados(aqui, novas)),
    sessoes: [...daqui, ...novas].sort(porInicio),
    missoes: juntarMissoes(conta.missoes, aqui.missoes),
    mudancas: aqui.mudancas + 1,
    enviadas,
    recusou: aqui.recusou,
    recomecos: conta.recomecos,
  }
}

/** A cópia daqui é de antes de o progresso da conta ser apagado. */
export function ehDeOutroRecomeco(aqui: ProgressoSalvo, conta: ProgressoSalvo): boolean {
  return aqui.recomecos !== null && aqui.recomecos !== conta.recomecos
}

/** As sessões do segundo que o primeiro ainda não tem. */
function sessoesNovas(tem: ProgressoSalvo, chega: ProgressoSalvo): SessaoSalva[] {
  const codigos = new Set(tem.sessoes.map((sessao) => sessao.codigo))
  return chega.sessoes.filter((sessao) => !codigos.has(sessao.codigo))
}

function porInicio(a: SessaoSalva, b: SessaoSalva): number {
  return Date.parse(a.iniciadaEm) - Date.parse(b.iniciadaEm)
}

function juntarComecoEAulas(a: ProgressoSalvo, b: ProgressoSalvo) {
  return {
    comeco: {
      papoRetoVisto: a.comeco.papoRetoVisto || b.comeco.papoRetoVisto,
      modulo0Concluido: a.comeco.modulo0Concluido || b.comeco.modulo0Concluido,
    },
    aulas: juntarChaves(a.aulas, b.aulas, juntarAula),
  }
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

/** No empate, vale o da conta. */
function juntarMissoes(
  conta: readonly MissaoRespondida[],
  outro: readonly MissaoRespondida[],
): MissaoRespondida[] {
  const porSemana = new Map(conta.map((resposta) => [resposta.inicio, resposta]))
  for (const nova of outro) {
    const antes = porSemana.get(nova.inicio)
    if (!antes || Date.parse(nova.respondidaEm) > Date.parse(antes.respondidaEm)) {
      porSemana.set(nova.inicio, nova)
    }
  }
  return [...porSemana.values()].sort((a, b) => a.inicio.localeCompare(b.inicio))
}

/** Um dia por teste aprovado neste módulo. */
export function diasAprovados(
  sessoes: readonly Pick<SessaoSalva, 'tipo' | 'qualificou' | 'etapaId' | 'dia'>[],
  etapaId: string,
): Dia[] {
  return sessoes
    .filter((s) => s.tipo === 'teste' && s.qualificou && s.etapaId === etapaId)
    .map((s) => s.dia)
}

/**
 * Os testes aprovados de cada módulo: os que já estavam mais os das sessões que entraram agora.
 * Somar os dois lados inteiros dobraria os repetidos.
 */
function testesAprovados(tem: ProgressoSalvo, novas: readonly SessaoSalva[]) {
  return (etapaId: string): Dia[] => {
    const antes = tem.aluno.etapas[etapaId]?.sessoesQualificadas ?? []
    return [...antes, ...diasAprovados(novas, etapaId)].sort()
  }
}

/** No empate, vale o da conta. */
function juntarAluno(
  conta: EstadoAluno,
  outro: EstadoAluno,
  aprovados: (etapaId: string) => Dia[],
): EstadoAluno {
  const etapas: Record<string, RegistroEtapa> = {}
  for (const id of new Set([...Object.keys(conta.etapas), ...Object.keys(outro.etapas)])) {
    const a = conta.etapas[id]
    const b = outro.etapas[id]
    const dominadaEm = primeiroDia(a?.dominadaEm, b?.dominadaEm)
    etapas[id] = {
      status: dominadaEm ? 'dominada' : 'em_treino',
      sessoesQualificadas: aprovados(id),
      dominadaEm,
      revisao: revisaoMaisNova(a?.revisao ?? null, b?.revisao ?? null),
    }
  }
  return {
    etapaAtual: Math.max(conta.etapaAtual, outro.etapaAtual),
    unidades: juntarChaves(conta.unidades, outro.unidades, juntarUnidade),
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

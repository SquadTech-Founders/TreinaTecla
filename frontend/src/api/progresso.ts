// O progresso guardado na conta de quem está logado (/api/progresso).
//
// O mesmo formato vai e volta: o POST guarda o que este navegador tem a mais, e o GET traz tudo o
// que a conta tem, para outro computador continuar de onde a pessoa parou.
//
// O servidor junta o que chega com o que já tem, e nada anda para trás. Por isso dá para mandar a
// mesma coisa duas vezes sem medo: se a internet cair no meio, é só mandar de novo.
//
// A saída é o DELETE: apaga tudo, e a conta ganha outro número de recomeço. Uma cópia com o número
// antigo não entra mais (409).
import type { Dia, MetricaUnidade, NivelAjuda, Revisao } from '@/motor'

/** Até onde o aluno foi num módulo. Igual ao ModuloDoAlunoDto do backend. */
export interface ModuloDoAluno {
  etapaId: string
  aulaPartes: number
  aulaConcluida: boolean
  dominadaEm: Dia | null
  revisao: Revisao | null
}

/** A foto de uma tecla ou transição. Igual ao UnidadeDto do backend. */
export interface UnidadeDaApi extends MetricaUnidade {
  unidade: string
}

/** O resumo de uma sessão. Igual ao SessaoDto do backend. */
export interface SessaoDaApi {
  codigo: string
  tipo: 'treino' | 'teste' | 'revisao' | 'recuperacao' | 'foco' | 'aula' | 'jogo'
  etapaId: string | null
  iniciadaEm: string
  dia: Dia
  nivelAjuda: NivelAjuda
  usouAjuda: boolean
  caracteres: number
  acertos: number
  erros: number
  ppm: number
  precisao: number
  taxaHesitacao: number
  duracaoMs: number
  metaMin: number | null
  qualificou: boolean
  teclaFraca: boolean
  dedoCerto: 'sim' | 'as-vezes' | 'nao-reparei' | null
  /** Só no tipo 'jogo': qual foi e quantos pontos fez. */
  jogo: string | null
  pontos: number | null
  /** Só no tipo 'treino': 'linha-corrida', 'ritmo'... null nos que vieram de um app antigo. */
  formato: string | null
  /** Na volta (GET), vem sempre vazio: quem guarda o tecla por tecla da sessão é o banco. */
  porUnidade: {
    unidade: string
    tentativas: number
    erros: number
    tempoMedioMs: number | null
  }[]
}

/** O que respondeu sobre a missão de uma semana. Igual ao RespostaDaMissaoDto do backend. */
export interface MissaoDaApi {
  inicio: Dia
  missao: string
  resposta: 'nenhum' | 'um-ou-dois' | 'tres-a-seis' | 'todos'
  respondidaEm: string
}

/** O corpo inteiro. Igual ao ProgressoDto do backend: é o contrato da API. */
export interface ProgressoDaApi {
  /** Quantas vezes o progresso da conta já foi apagado. */
  recomecos: number
  comeco: { papoRetoVisto: boolean; modulo0Concluido: boolean }
  modulos: ModuloDoAluno[]
  unidades: UnidadeDaApi[]
  sessoes: SessaoDaApi[]
  missoes: MissaoDaApi[]
}

/** O token não vale mais: precisa de outro. */
export class TokenVencido extends Error {
  constructor() {
    super('O token não vale mais')
    this.name = 'TokenVencido'
  }
}

/** A pessoa apagou o progresso em outro computador, e a cópia daqui é de antes disso. */
export class ProgressoApagado extends Error {
  constructor() {
    super('O progresso foi apagado em outro computador')
    this.name = 'ProgressoApagado'
  }
}

/** Lança erro se a API não guardou. TokenVencido = dá para tentar de novo com outro token. */
export async function enviarProgresso(token: string, corpo: ProgressoDaApi): Promise<void> {
  await pedir({
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  })
}

/** Tudo o que a conta tem. Lança os mesmos erros do envio. */
export async function buscarProgresso(token: string): Promise<ProgressoDaApi> {
  const resposta = await pedir({ headers: { Authorization: `Bearer ${token}` } })
  return (await resposta.json()) as ProgressoDaApi
}

/** Apaga tudo o que a conta tem. Devolve o número novo dela (ProgressoDaApi.recomecos). */
export async function apagarProgresso(token: string): Promise<number> {
  const resposta = await pedir({
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  return ((await resposta.json()) as { recomecos: number }).recomecos
}

async function pedir(opcoes: RequestInit): Promise<Response> {
  const resposta = await fetch('/api/progresso', opcoes)
  if (resposta.status === 401) throw new TokenVencido()
  if (resposta.status === 409) throw new ProgressoApagado()
  if (!resposta.ok) {
    throw new Error(`${opcoes.method ?? 'GET'} /api/progresso respondeu ${resposta.status}`)
  }
  return resposta
}

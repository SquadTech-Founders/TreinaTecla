// O progresso guardado na conta de quem está logado (/api/progresso).
//
// O mesmo formato vai e volta: o POST guarda o que este navegador tem a mais, e o GET traz tudo o
// que a conta tem, para outro computador continuar de onde a pessoa parou.
//
// O servidor junta o que chega com o que já tem, e nada anda para trás. Por isso dá para mandar a
// mesma coisa duas vezes sem medo: se a internet cair no meio, é só mandar de novo.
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
  tipo: 'treino' | 'teste' | 'revisao' | 'recuperacao'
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
  qualificou: boolean
  teclaFraca: boolean
  dedoCerto: 'sim' | 'as-vezes' | 'nao-reparei' | null
  /** Na volta (GET), vem sempre vazio: quem guarda o tecla por tecla da sessão é o banco. */
  porUnidade: {
    unidade: string
    tentativas: number
    erros: number
    tempoMedioMs: number | null
  }[]
}

/** O corpo inteiro. Igual ao ProgressoDto do backend: é o contrato da API. */
export interface ProgressoDaApi {
  comeco: { papoRetoVisto: boolean; modulo0Concluido: boolean }
  modulos: ModuloDoAluno[]
  unidades: UnidadeDaApi[]
  sessoes: SessaoDaApi[]
}

/** O token não vale mais: precisa de outro. */
export class TokenVencido extends Error {
  constructor() {
    super('O token não vale mais')
    this.name = 'TokenVencido'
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

async function pedir(opcoes: RequestInit): Promise<Response> {
  const resposta = await fetch('/api/progresso', opcoes)
  if (resposta.status === 401) throw new TokenVencido()
  if (!resposta.ok) {
    throw new Error(`${opcoes.method ?? 'GET'} /api/progresso respondeu ${resposta.status}`)
  }
  return resposta
}

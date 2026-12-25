// Guarda o progresso na conta de quem está logado (POST /api/progresso).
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
export interface UnidadeParaEnviar extends MetricaUnidade {
  unidade: string
}

/** O resumo de uma sessão. Igual ao SessaoDto do backend. */
export interface SessaoParaEnviar {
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
  porUnidade: {
    unidade: string
    tentativas: number
    erros: number
    tempoMedioMs: number | null
  }[]
}

/** O pedido inteiro. Igual ao ProgressoDto do backend: é o contrato da API. */
export interface ProgressoParaEnviar {
  comeco: { papoRetoVisto: boolean; modulo0Concluido: boolean }
  modulos: ModuloDoAluno[]
  unidades: UnidadeParaEnviar[]
  sessoes: SessaoParaEnviar[]
}

/** O token não vale mais: precisa de outro. */
export class TokenVencido extends Error {
  constructor() {
    super('O token não vale mais')
    this.name = 'TokenVencido'
  }
}

/** Lança erro se a API não guardou. TokenVencido = dá para tentar de novo com outro token. */
export async function enviarProgresso(token: string, corpo: ProgressoParaEnviar): Promise<void> {
  const resposta = await fetch('/api/progresso', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  })
  if (resposta.status === 401) throw new TokenVencido()
  if (!resposta.ok) throw new Error(`POST /api/progresso respondeu ${resposta.status}`)
}

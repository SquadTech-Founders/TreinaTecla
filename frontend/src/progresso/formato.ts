// O progresso do convidado, do jeito que fica salvo no localStorage (H17).
//
// Uma chave só (treinatecla.progresso), com um JSON assim:
//   versao   o número do formato. Sobe a cada mudança, até um campo ou um valor novo.
//   comeco   papo reto visto e Módulo 0 concluído (antes, duas chaves soltas: DEC-143)
//   aulas    até onde o aluno foi na aula de cada módulo (H12a, versão 2)
//   aluno    o estado do motor: módulo atual, a foto de cada tecla e os testes aprovados
//   sessoes  o resumo de cada sessão terminada, com os campos da tabela sessao (V1)
//
// Aqui só tem funções puras: recebem texto ou objetos e devolvem objetos novos. Quem lê
// e grava no localStorage é a store (stores/progresso.ts).
//
// Tudo o que vem do localStorage é conferido campo por campo antes de ser usado: alguém
// pode ter mexido na mão, uma extensão pode ter estragado, e um número errado viraria
// NaN dentro do motor.
//
// Quando o formato mudar (a H19, por exemplo, vai marcar as sessões já enviadas), a
// VERSAO_PROGRESSO sobe e o lerProgresso ganha a função que converte a versão anterior
// na nova. Um app mais velho que encontra uma versão mais nova não grava por cima.
//   versão 1 (H17)   comeco, aluno e sessoes
//   versão 2 (H12a)  entrou o aulas
//   versão 3 (H13)   entrou o dedoCerto em cada sessão
//   versão 4 (H15)   entraram as falhas da revisão e a sessão do tipo 'revisao'
//   versão 5 (H16)   entraram a sessão do tipo 'recuperacao' e o teclaFraca em cada sessão
import {
  criarEstado,
  type DadosSessao,
  type Dia,
  type EstadoAluno,
  type NivelAjuda,
  type ResultadoSessao,
} from '@/motor'

/** Chave no localStorage. */
export const CHAVE_PROGRESSO = 'treinatecla.progresso'

/** Onde vai parar um progresso que não deu para ler, para não ser perdido de vez. */
export const CHAVE_COPIA = 'treinatecla.progresso-ilegivel'

/** As duas chaves de antes da H17 (DEC-143). A versão 1 junta as duas e apaga. */
export const CHAVES_ANTIGAS = {
  papoReto: 'treinatecla.papo-reto',
  modulo0: 'treinatecla.modulo0',
} as const

/** A versão do formato que este app grava. */
export const VERSAO_PROGRESSO = 5

/** O começo do curso, que acontece uma vez só. */
export interface Comeco {
  /** Já clicou em "Entendi" no papo reto: o onboarding terminou. */
  papoRetoVisto: boolean
  /** Chegou ao fim do Módulo 0 (ele não tem nota: concluir é ter feito as três partes). */
  modulo0Concluido: boolean
}

/** Até onde o aluno foi na aula de um módulo. */
export interface AulaSalva {
  /** Quantas partes já fechou: quem sai no meio volta na próxima. */
  partesFeitas: number
  /** Chegou ao fim uma vez. Rever a aula não desfaz. */
  concluida: boolean
}

/** As respostas de "Você usou o dedo certo em cada tecla?", na ordem da tela. */
export const RESPOSTAS_DEDO = ['sim', 'as-vezes', 'nao-reparei'] as const
export type RespostaDedo = (typeof RESPOSTAS_DEDO)[number]

/** Os três primeiros são os da tabela sessao (V1). */
const TIPOS_DE_SESSAO = ['treino', 'teste', 'revisao', 'recuperacao'] as const

/**
 * O resumo de uma sessão terminada: os mesmos campos da tabela sessao (V1), para a H19
 * subir para o servidor, mais a duração (tempo treinado e meta do dia). Nada de tecla
 * por tecla (RN20): só os números da sessão.
 */
export interface SessaoSalva {
  tipo: (typeof TIPOS_DE_SESSAO)[number]
  /** Módulo da sessão. null = linha central já concluída. */
  etapaId: string | null
  /** Quando começou, em UTC. Aproximado: o fim menos a duração ativa. */
  iniciadaEm: string
  /** O dia do aluno (RN16): vira às 4h. */
  dia: Dia
  nivelAjuda: NivelAjuda
  /** Na revisão, true = foi só prática. */
  usouAjuda: boolean
  caracteres: number
  acertos: number
  erros: number
  /** Com uma casa, como no banco (DECIMAL(5,1)). */
  ppm: number
  /** Com quatro casas, como no banco (DECIMAL(5,4)). */
  precisao: number
  taxaHesitacao: number
  /** Duração ativa, em milissegundos inteiros (cada pausa conta no máximo PAUSA_MS). */
  duracaoMs: number
  /** Teste aprovado ou revisão em que passou. */
  qualificou: boolean
  /**
   * Terminou com alguma letra abaixo do que o teste cobra de cada uma (RN14). É o que decide se
   * quem reprovou passa pela recuperação. Só diz que sobrou, não diz qual.
   */
  teclaFraca: boolean
  /** A autoavaliação no fim do teste (doc 01, seção 15). null = não respondeu, ou não é teste. */
  dedoCerto: RespostaDedo | null
}

export interface ProgressoSalvo {
  versao: typeof VERSAO_PROGRESSO
  comeco: Comeco
  /** 'asdf' → a aula do módulo ASDF. Sem a chave: ainda não começou. */
  aulas: Record<string, AulaSalva>
  aluno: EstadoAluno
  sessoes: SessaoSalva[]
}

/** O que a leitura encontrou. */
export type Leitura =
  /** Nada salvo: primeira visita (ou alguém apagou o progresso). */
  | { tipo: 'vazio' }
  | { tipo: 'ok'; progresso: ProgressoSalvo }
  /** Salvo, mas estragado: não é JSON, falta campo ou tem valor que não faz sentido. */
  | { tipo: 'ilegivel' }
  /** Gravado por uma versão mais nova do app: este não sabe ler e não pode gravar por cima. */
  | { tipo: 'versao-nova'; versao: number }

/** O progresso de quem nunca fez nada. */
export function progressoVazio(): ProgressoSalvo {
  return {
    versao: VERSAO_PROGRESSO,
    comeco: { papoRetoVisto: false, modulo0Concluido: false },
    aulas: {},
    aluno: criarEstado(),
    sessoes: [],
  }
}

/** Lê o texto salvo no localStorage (null = a chave não existe). */
export function lerProgresso(texto: string | null): Leitura {
  if (texto === null) return { tipo: 'vazio' }
  let lido: unknown
  try {
    lido = JSON.parse(texto)
  } catch {
    return { tipo: 'ilegivel' }
  }
  if (!ehObjeto(lido)) return { tipo: 'ilegivel' }
  if (ehInteiro(lido.versao, VERSAO_PROGRESSO + 1)) {
    return { tipo: 'versao-nova', versao: lido.versao }
  }
  const dados = daVersao4(daVersao3(daVersao2(daVersao1(lido))))

  // Sem o começo ou o estado do aluno não dá para continuar. Já uma sessão estranha no
  // histórico só fica de fora: perder uma linha do histórico é melhor que perder tudo.
  if (
    dados.versao !== VERSAO_PROGRESSO ||
    !ehComeco(dados.comeco) ||
    !ehAulas(dados.aulas) ||
    !ehAluno(dados.aluno) ||
    !Array.isArray(dados.sessoes)
  ) {
    return { tipo: 'ilegivel' }
  }
  return {
    tipo: 'ok',
    progresso: {
      versao: VERSAO_PROGRESSO,
      comeco: dados.comeco,
      aulas: dados.aulas,
      aluno: dados.aluno,
      sessoes: dados.sessoes.filter(ehSessao),
    },
  }
}

/** Versão 1 → 2: nenhuma aula feita, porque elas ainda não existiam. O resto fica igual. */
function daVersao1(dados: Objeto): Objeto {
  return dados.versao === 1 ? { ...dados, versao: 2, aulas: {} } : dados
}

/** Versão 2 → 3: ninguém respondeu a pergunta do dedo, porque ela ainda não existia. */
function daVersao2(dados: Objeto): Objeto {
  if (dados.versao !== 2) return dados
  const sessoes = Array.isArray(dados.sessoes)
    ? dados.sessoes.map((sessao) => (ehObjeto(sessao) ? { ...sessao, dedoCerto: null } : sessao))
    : dados.sessoes
  return { ...dados, versao: 3, sessoes }
}

/** Versão 3 → 4: ninguém falhou numa revisão, porque a tela dela ainda não existia. */
function daVersao3(dados: Objeto): Objeto {
  if (dados.versao !== 3) return dados
  const { aluno } = dados
  if (!ehObjeto(aluno) || !ehObjeto(aluno.etapas)) return { ...dados, versao: 4 }
  const etapas = Object.fromEntries(
    Object.entries(aluno.etapas).map(([id, registro]) => [
      id,
      ehObjeto(registro) && ehObjeto(registro.revisao)
        ? { ...registro, revisao: { ...registro.revisao, falhas: 0 } }
        : registro,
    ]),
  )
  return { ...dados, versao: 4, aluno: { ...aluno, etapas } }
}

/**
 * Versão 4 → 5: nenhuma sessão antiga pede recuperação. Quem tinha acabado de reprovar faz só a
 * rodada de treino que a tela prometeu.
 */
function daVersao4(dados: Objeto): Objeto {
  if (dados.versao !== 4) return dados
  const sessoes = Array.isArray(dados.sessoes)
    ? dados.sessoes.map((sessao) => (ehObjeto(sessao) ? { ...sessao, teclaFraca: false } : sessao))
    : dados.sessoes
  return { ...dados, versao: 5, sessoes }
}

/**
 * O progresso de quem usou o app antes da H17, que só tinha o começo, em duas chaves
 * soltas ('visto' e 'concluido'). null = nenhuma das duas foi feita.
 */
export function deChavesAntigas(
  papoReto: string | null,
  modulo0: string | null,
): ProgressoSalvo | null {
  const papoRetoVisto = papoReto === 'visto'
  const modulo0Concluido = modulo0 === 'concluido'
  if (!papoRetoVisto && !modulo0Concluido) return null
  return { ...progressoVazio(), comeco: { papoRetoVisto, modulo0Concluido } }
}

/** O resumo de uma sessão que acabou de terminar, pronto para salvar. */
export function resumirSessao(
  resultado: DadosSessao &
    Pick<SessaoSalva, 'tipo' | 'etapaId' | 'qualificou'> &
    Pick<ResultadoSessao, 'paraRecuperar'>,
  extras: { fim: Date; dia: Dia; nivelAjuda: NivelAjuda; usouAjuda: boolean },
): SessaoSalva {
  const duracaoMs = Math.round(resultado.duracaoMs)
  return {
    tipo: resultado.tipo,
    etapaId: resultado.etapaId,
    iniciadaEm: new Date(extras.fim.getTime() - duracaoMs).toISOString(),
    dia: extras.dia,
    nivelAjuda: extras.nivelAjuda,
    usouAjuda: extras.usouAjuda,
    caracteres: resultado.caracteres,
    acertos: resultado.acertos,
    erros: resultado.erros,
    ppm: arredondar(resultado.ppm, 1),
    precisao: arredondar(resultado.precisao, 4),
    taxaHesitacao: arredondar(resultado.taxaHesitacao, 4),
    duracaoMs,
    qualificou: resultado.qualificou,
    teclaFraca: resultado.paraRecuperar.length > 0,
    dedoCerto: null, // a pergunta vem depois, na tela de resultado
  }
}

function arredondar(valor: number, casas: number): number {
  const fator = 10 ** casas
  return Math.round(valor * fator) / fator
}

// ---------------------------------------------------------------------------
// Conferência do que veio do localStorage
// ---------------------------------------------------------------------------

type Objeto = Record<string, unknown>

function ehObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function ehInteiro(valor: unknown, minimo = 0): valor is number {
  return Number.isInteger(valor) && (valor as number) >= minimo
}

function ehNumero(valor: unknown, minimo = 0, maximo = Infinity): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= minimo && valor <= maximo
}

function ehDia(valor: unknown): valor is Dia {
  return typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)
}

function ehDiaOuNulo(valor: unknown): boolean {
  return valor === null || ehDia(valor)
}

function ehComeco(valor: unknown): valor is Comeco {
  return (
    ehObjeto(valor) &&
    typeof valor.papoRetoVisto === 'boolean' &&
    typeof valor.modulo0Concluido === 'boolean'
  )
}

function ehAulas(valor: unknown): valor is Record<string, AulaSalva> {
  return (
    ehObjeto(valor) &&
    Object.values(valor).every(
      (aula) =>
        ehObjeto(aula) && ehInteiro(aula.partesFeitas) && typeof aula.concluida === 'boolean',
    )
  )
}

function ehAluno(valor: unknown): valor is EstadoAluno {
  return (
    ehObjeto(valor) &&
    ehInteiro(valor.etapaAtual) &&
    ehObjeto(valor.unidades) &&
    Object.entries(valor.unidades).every(
      ([unidade, metrica]) => ehNomeDeUnidade(unidade) && ehMetricaUnidade(metrica),
    ) &&
    ehObjeto(valor.etapas) &&
    Object.values(valor.etapas).every(ehRegistroEtapa)
  )
}

/** Uma tecla ('f', 'ç', ' ') ou um bigrama ('fj', 'a '). */
function ehNomeDeUnidade(unidade: string): boolean {
  const caracteres = [...unidade].length
  return caracteres === 1 || caracteres === 2
}

function ehMetricaUnidade(valor: unknown): boolean {
  return (
    ehObjeto(valor) &&
    ehInteiro(valor.tentativas) &&
    ehInteiro(valor.acertos) &&
    valor.acertos <= valor.tentativas &&
    ehNumero(valor.precisao, 0, 1) &&
    (valor.tempoMs === null || ehNumero(valor.tempoMs)) &&
    ehDiaOuNulo(valor.consolidadaEm)
  )
}

function ehRegistroEtapa(valor: unknown): boolean {
  return (
    ehObjeto(valor) &&
    (valor.status === 'em_treino' || valor.status === 'dominada') &&
    Array.isArray(valor.sessoesQualificadas) &&
    valor.sessoesQualificadas.every(ehDia) &&
    ehDiaOuNulo(valor.dominadaEm) &&
    (valor.revisao === null || ehRevisao(valor.revisao))
  )
}

function ehRevisao(valor: unknown): boolean {
  return (
    ehObjeto(valor) && ehInteiro(valor.nivel) && ehDia(valor.proxima) && ehInteiro(valor.falhas)
  )
}

function ehSessao(valor: unknown): valor is SessaoSalva {
  return (
    ehObjeto(valor) &&
    TIPOS_DE_SESSAO.some((tipo) => tipo === valor.tipo) &&
    (valor.etapaId === null || typeof valor.etapaId === 'string') &&
    typeof valor.iniciadaEm === 'string' &&
    !Number.isNaN(Date.parse(valor.iniciadaEm)) &&
    ehDia(valor.dia) &&
    ehInteiro(valor.nivelAjuda, 1) &&
    valor.nivelAjuda <= 5 &&
    typeof valor.usouAjuda === 'boolean' &&
    ehInteiro(valor.caracteres) &&
    ehInteiro(valor.acertos) &&
    ehInteiro(valor.erros) &&
    ehNumero(valor.ppm) &&
    ehNumero(valor.precisao, 0, 1) &&
    ehNumero(valor.taxaHesitacao, 0, 1) &&
    ehInteiro(valor.duracaoMs) &&
    typeof valor.qualificou === 'boolean' &&
    typeof valor.teclaFraca === 'boolean' &&
    (valor.dedoCerto === null || RESPOSTAS_DEDO.some((resposta) => resposta === valor.dedoCerto))
  )
}

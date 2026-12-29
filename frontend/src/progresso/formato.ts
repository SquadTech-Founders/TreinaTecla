// O progresso do aluno, do jeito que fica salvo no localStorage (H17).
//
// Uma gaveta por dono (H19): a de quem está sem conta é a chave treinatecla.progresso, e cada
// conta tem a dela (treinatecla.progresso.conta-7). Dentro, um JSON assim:
//   versao   o número do formato. Sobe a cada mudança, até um campo ou um valor novo.
//   comeco   papo reto visto e Módulo 0 concluído (antes, duas chaves soltas: DEC-143)
//   aulas    até onde o aluno foi na aula de cada módulo (H12a, versão 2)
//   aluno    o estado do motor: módulo atual, a foto de cada tecla e os testes aprovados
//   sessoes  o resumo de cada sessão terminada, com os campos da tabela sessao
//   missoes  o que respondeu sobre a missão de cada semana (H28, versão 12)
//   mudancas, enviadas e recusou   o que falta mandar para a conta (H19, versão 6)
//   recomecos   de qual recomeço da conta é esta cópia (H34, versão 7)
//
// Aqui só tem funções puras: recebem texto ou objetos e devolvem objetos novos. Quem lê
// e grava no localStorage é a store (stores/progresso.ts).
//
// Tudo o que vem do localStorage é conferido campo por campo antes de ser usado: alguém
// pode ter mexido na mão, uma extensão pode ter estragado, e um número errado viraria
// NaN dentro do motor.
//
// Quando o formato muda, a VERSAO_PROGRESSO sobe e o lerProgresso ganha a função que converte a
// versão anterior na nova. Um app mais velho que encontra uma versão mais nova não grava por cima.
//   versão 1 (H17)   comeco, aluno e sessoes
//   versão 2 (H12a)  entrou o aulas
//   versão 3 (H13)   entrou o dedoCerto em cada sessão
//   versão 4 (H15)   entraram as falhas da revisão e a sessão do tipo 'revisao'
//   versão 5 (H16)   entraram a sessão do tipo 'recuperacao' e o teclaFraca em cada sessão
//   versão 6 (H19)   entraram o codigo, a mudanca e o porUnidade em cada sessão, e as três contas
//                    do envio
//   versão 7 (H34)   entrou o recomecos
//   versão 8 (H21)   entrou a sessão do tipo 'foco'
//   versão 9 (H36)   entraram a sessão do tipo 'aula' e o metaMin em cada sessão
//   versão 10 (H23)  entraram a sessão do tipo 'jogo', o jogo e os pontos em cada sessão
//   versão 11 (H27)  entrou o formato em cada sessão de treino
//   versão 12 (H28)  entrou o missoes
import {
  criarEstado,
  type DadosSessao,
  type Dia,
  type EstadoAluno,
  type NivelAjuda,
  type ResultadoSessao,
} from '@/motor'

/** A gaveta de quem está sem conta. */
export const CHAVE_PROGRESSO = 'treinatecla.progresso'

/** A gaveta de uma conta ou, com null, a de quem está sem conta. */
export function chaveDaGaveta(dono: number | null): string {
  return dono === null ? CHAVE_PROGRESSO : `${CHAVE_PROGRESSO}.conta-${dono}`
}

/** Onde vai parar um progresso que não deu para ler, para não ser perdido de vez. */
export const CHAVE_COPIA = 'treinatecla.progresso-ilegivel'

/** As duas chaves de antes da H17 (DEC-143). A versão 1 junta as duas e apaga. */
export const CHAVES_ANTIGAS = {
  papoReto: 'treinatecla.papo-reto',
  modulo0: 'treinatecla.modulo0',
} as const

/** A versão do formato que este app grava. */
export const VERSAO_PROGRESSO = 12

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

/** Os mesmos da tabela sessao. */
const TIPOS_DE_SESSAO = [
  'treino',
  'teste',
  'revisao',
  'recuperacao',
  'foco',
  'aula',
  'jogo',
] as const

/**
 * Como foi uma tecla ou uma transição numa sessão: [tentativas, erros, tempo médio em ms]. Uma
 * lista curta, e não um objeto com nomes, porque são umas 50 por sessão, e o localStorage tem
 * limite de tamanho.
 */
export type MetricaCurta = readonly [tentativas: number, erros: number, tempoMedioMs: number | null]

/**
 * O resumo de uma sessão terminada: os mesmos campos da tabela sessao. Nada de tecla por tecla
 * (RN20): só os números da sessão.
 */
export interface SessaoSalva {
  /** Um UUID sorteado aqui. Mandar a mesma sessão de novo para a conta não duplica. */
  codigo: string
  /** Quando ela mudou pela última vez, na conta do ProgressoSalvo.mudancas. */
  mudanca: number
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
  /** A meta do dia desta sessão, em minutos (motor/meta.ts). null = sessão de antes da H36. */
  metaMin: number | null
  /** Teste aprovado ou revisão em que passou. */
  qualificou: boolean
  /**
   * Terminou com alguma letra abaixo do que o teste cobra de cada uma (RN14). É o que decide se
   * quem reprovou passa pela recuperação. Só diz que sobrou, não diz qual.
   */
  teclaFraca: boolean
  /** A autoavaliação no fim do teste (doc 01, seção 15). null = não respondeu, ou não é teste. */
  dedoCerto: RespostaDedo | null
  /**
   * Qual jogo foi (IdDoJogo) e quantos pontos fez. null nas sessões que não são de jogo. É um texto
   * qualquer, e não a lista dos jogos: um app antigo guarda a partida de um jogo que ele não conhece.
   */
  jogo: string | null
  pontos: number | null
  /**
   * Em qual formato foi a rodada de treino (IdDoFormato). null nas outras sessões. É um texto qualquer,
   * pelo mesmo motivo do jogo.
   */
  formato: string | null
  /**
   * Só até a sessão chegar na conta: depois disso, quem guarda é o banco. null também nas sessões
   * de antes da versão 6, que não tinham isso.
   */
  porUnidade: Record<string, MetricaCurta> | null
}

/** A prática da aula conta tempo para a meta, mas não tem nota nem entra na conta dos treinos. */
export function ehTreino(sessao: SessaoSalva): boolean {
  return sessao.tipo !== 'aula'
}

/** As respostas de "Em quantos dias você conseguiu?", as mesmas da tabela resposta_missao. */
const RESPOSTAS_DA_MISSAO = ['nenhum', 'um-ou-dois', 'tres-a-seis', 'todos'] as const
export type RespostaDaMissao = (typeof RESPOSTAS_DA_MISSAO)[number]

/** A resposta de uma semana. Semana sem resposta não aparece na lista. */
export interface MissaoRespondida {
  /** O primeiro dia da semana. Só há uma resposta por semana. */
  inicio: Dia
  /** Qual era (o id em curso/missoes.ts). É um texto qualquer, pelo mesmo motivo do jogo. */
  missao: string
  resposta: RespostaDaMissao
  /** Em UTC. Respondeu a mesma semana em dois computadores: vale a última. */
  respondidaEm: string
}

export interface ProgressoSalvo {
  versao: typeof VERSAO_PROGRESSO
  comeco: Comeco
  /** 'asdf' → a aula do módulo ASDF. Sem a chave: ainda não começou. */
  aulas: Record<string, AulaSalva>
  aluno: EstadoAluno
  /** Da mais antiga para a mais nova. */
  sessoes: SessaoSalva[]
  /** Da semana mais antiga para a mais nova. */
  missoes: MissaoRespondida[]
  /** Quantas vezes este progresso já mudou. */
  mudancas: number
  /** Até qual mudança a conta já tem. Menor que mudancas = falta mandar. */
  enviadas: number
  /**
   * Quantas mudanças o progresso sem conta tinha quando o aluno disse "não são meus". Ele só é
   * perguntado de novo se aquele progresso mudar. 0 = nunca disse.
   */
  recusou: number
  /**
   * Quantas vezes o progresso da conta já tinha sido apagado quando esta cópia foi feita. Número
   * diferente do da conta = a cópia é de outro recomeço, e não vale mais. null = esta gaveta ainda
   * não conversou com a conta, ou é a de quem está sem conta.
   */
  recomecos: number | null
}

/** O que a leitura encontrou. */
export type Leitura =
  /** Nada salvo: primeira visita (ou alguém apagou o progresso). */
  | { tipo: 'vazio' }
  /** convertido: estava numa versão antiga e precisa ser gravado, para os códigos não mudarem. */
  | { tipo: 'ok'; progresso: ProgressoSalvo; convertido: boolean }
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
    missoes: [],
    mudancas: 0,
    enviadas: 0,
    recusou: 0,
    recomecos: null,
  }
}

/**
 * Um UUID novo. O crypto.randomUUID do navegador só existe em HTTPS e no localhost, e o app também
 * abre pelo IP da rede no desenvolvimento. O getRandomValues existe sempre.
 */
export function novoCodigo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6]! & 0x0f) | 0x40 // a versão do UUID: 4 (sorteado)
  bytes[8] = (bytes[8]! & 0x3f) | 0x80 // a variante, que é sempre esta
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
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
  const dados = [
    daVersao1,
    daVersao2,
    daVersao3,
    daVersao4,
    daVersao5,
    daVersao6,
    daVersao7,
    daVersao8,
    daVersao9,
    daVersao10,
    daVersao11,
  ].reduce((anterior, converter) => converter(anterior), lido)

  // Sem o começo ou o estado do aluno não dá para continuar. Já uma sessão estranha no
  // histórico só fica de fora: perder uma linha do histórico é melhor que perder tudo. Resposta de
  // missão também.
  if (
    dados.versao !== VERSAO_PROGRESSO ||
    !ehComeco(dados.comeco) ||
    !ehAulas(dados.aulas) ||
    !ehAluno(dados.aluno) ||
    !Array.isArray(dados.sessoes) ||
    !Array.isArray(dados.missoes) ||
    !ehInteiro(dados.mudancas) ||
    !ehInteiro(dados.enviadas) ||
    dados.enviadas > dados.mudancas ||
    !ehInteiro(dados.recusou) ||
    !(dados.recomecos === null || ehInteiro(dados.recomecos))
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
      missoes: dados.missoes.filter(ehMissaoRespondida),
      mudancas: dados.mudancas,
      enviadas: dados.enviadas,
      recusou: dados.recusou,
      recomecos: dados.recomecos,
    },
    convertido: lido.versao !== VERSAO_PROGRESSO,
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

/** Versão 5 → 6: nada foi para a conta ainda. Cada sessão ganha um código. */
function daVersao5(dados: Objeto): Objeto {
  if (dados.versao !== 5) return dados
  if (!Array.isArray(dados.sessoes)) return { ...dados, versao: 6 }
  const sessoes = dados.sessoes.map((sessao, i) =>
    ehObjeto(sessao)
      ? { ...sessao, codigo: novoCodigo(), mudanca: i + 1, porUnidade: null }
      : sessao,
  )
  // O 1 a mais é o resto: o começo, as aulas e as médias
  return { ...dados, versao: 6, sessoes, mudancas: sessoes.length + 1, enviadas: 0, recusou: 0 }
}

/**
 * Versão 6 → 7: até aqui, ninguém podia apagar. Quem já conversou com a conta está no recomeço
 * zero; quem não conversou ainda vai saber qual é o dela.
 */
function daVersao6(dados: Objeto): Objeto {
  if (dados.versao !== 6) return dados
  return { ...dados, versao: 7, recomecos: ehInteiro(dados.enviadas, 1) ? 0 : null }
}

/**
 * Versão 7 → 8: nada muda no que já estava salvo. O número sobe para um app antigo não jogar fora
 * as sessões do tipo 'foco', que ele não conhece.
 */
function daVersao7(dados: Objeto): Objeto {
  return dados.versao === 7 ? { ...dados, versao: 8 } : dados
}

/** Versão 8 → 9: a meta do dia ainda não existia, então nenhuma sessão antiga tem a dela. */
function daVersao8(dados: Objeto): Objeto {
  if (dados.versao !== 8) return dados
  const sessoes = Array.isArray(dados.sessoes)
    ? dados.sessoes.map((sessao) => (ehObjeto(sessao) ? { ...sessao, metaMin: null } : sessao))
    : dados.sessoes
  return { ...dados, versao: 9, sessoes }
}

/** Versão 9 → 10: ainda não existia jogo nenhum. */
function daVersao9(dados: Objeto): Objeto {
  if (dados.versao !== 9) return dados
  const sessoes = Array.isArray(dados.sessoes)
    ? dados.sessoes.map((sessao) =>
        ehObjeto(sessao) ? { ...sessao, jogo: null, pontos: null } : sessao,
      )
    : dados.sessoes
  return { ...dados, versao: 10, sessoes }
}

/** Versão 10 → 11: até aqui, todo treino era em linha corrida. */
function daVersao10(dados: Objeto): Objeto {
  if (dados.versao !== 10) return dados
  const sessoes = Array.isArray(dados.sessoes)
    ? dados.sessoes.map((sessao) =>
        ehObjeto(sessao)
          ? { ...sessao, formato: sessao.tipo === 'treino' ? 'linha-corrida' : null }
          : sessao,
      )
    : dados.sessoes
  return { ...dados, versao: 11, sessoes }
}

/** Versão 11 → 12: ninguém respondeu missão nenhuma, porque elas ainda não existiam. */
function daVersao11(dados: Objeto): Objeto {
  return dados.versao === 11 ? { ...dados, versao: 12, missoes: [] } : dados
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
  return { ...progressoVazio(), comeco: { papoRetoVisto, modulo0Concluido }, mudancas: 1 }
}

/** O resumo de uma sessão que acabou de terminar, pronto para salvar. */
export function resumirSessao(
  resultado: DadosSessao &
    Pick<SessaoSalva, 'tipo' | 'etapaId' | 'qualificou'> &
    Pick<ResultadoSessao, 'paraRecuperar'>,
  extras: {
    fim: Date
    dia: Dia
    metaMin: number
    nivelAjuda: NivelAjuda
    usouAjuda: boolean
    mudanca: number
    /** Só nas partidas. */
    jogo?: { id: string; pontos: number }
    /** Só nos treinos. */
    formato?: string
  },
): SessaoSalva {
  const duracaoMs = Math.round(resultado.duracaoMs)
  return {
    codigo: novoCodigo(),
    mudanca: extras.mudanca,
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
    metaMin: extras.metaMin,
    qualificou: resultado.qualificou,
    teclaFraca: resultado.paraRecuperar.length > 0,
    dedoCerto: null, // a pergunta vem depois, na tela de resultado
    jogo: extras.jogo?.id ?? null,
    pontos: extras.jogo?.pontos ?? null,
    formato: extras.formato ?? null,
    porUnidade: Object.fromEntries(
      Object.entries(resultado.porUnidade).map(([unidade, m]) => [
        unidade,
        [m.tentativas, m.erros, m.tempoMedioMs === null ? null : arredondar(m.tempoMedioMs, 1)],
      ]),
    ),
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

/** Uma data com hora, em ISO. */
function ehInstante(valor: unknown): valor is string {
  return typeof valor === 'string' && !Number.isNaN(Date.parse(valor))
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

function ehPorUnidade(valor: unknown): boolean {
  return (
    ehObjeto(valor) &&
    Object.entries(valor).every(
      ([unidade, metrica]) =>
        ehNomeDeUnidade(unidade) &&
        Array.isArray(metrica) &&
        metrica.length === 3 &&
        ehInteiro(metrica[0]) &&
        ehInteiro(metrica[1]) &&
        (metrica[2] === null || ehNumero(metrica[2])),
    )
  )
}

/** O nome do jogo e os pontos vêm juntos, e só numa partida. Os limites são os da API (SessaoDto). */
function ehJogoDaSessao({ tipo, jogo, pontos }: Objeto): boolean {
  if (tipo !== 'jogo') return jogo === null && pontos === null
  return ehNomeCurto(jogo) && ehInteiro(pontos)
}

/** Só o treino tem formato. null também serve: um app antigo aberto em outro computador não manda. */
function ehFormatoDaSessao({ tipo, formato }: Objeto): boolean {
  return formato === null || (tipo === 'treino' && ehNomeCurto(formato))
}

/** 'caca-letras', 'linha-corrida'. */
function ehNomeCurto(valor: unknown): boolean {
  return typeof valor === 'string' && valor.length <= 30 && /^[a-z]+(-[a-z]+)*$/.test(valor)
}

function ehMissaoRespondida(valor: unknown): valor is MissaoRespondida {
  return (
    ehObjeto(valor) &&
    ehDia(valor.inicio) &&
    ehNomeCurto(valor.missao) &&
    RESPOSTAS_DA_MISSAO.some((resposta) => resposta === valor.resposta) &&
    ehInstante(valor.respondidaEm)
  )
}

function ehSessao(valor: unknown): valor is SessaoSalva {
  return (
    ehObjeto(valor) &&
    typeof valor.codigo === 'string' &&
    /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(valor.codigo) &&
    ehInteiro(valor.mudanca, 1) &&
    (valor.porUnidade === null || ehPorUnidade(valor.porUnidade)) &&
    TIPOS_DE_SESSAO.some((tipo) => tipo === valor.tipo) &&
    ehJogoDaSessao(valor) &&
    ehFormatoDaSessao(valor) &&
    (valor.etapaId === null || typeof valor.etapaId === 'string') &&
    ehInstante(valor.iniciadaEm) &&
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
    (valor.metaMin === null || ehInteiro(valor.metaMin, 1)) &&
    typeof valor.qualificou === 'boolean' &&
    typeof valor.teclaFraca === 'boolean' &&
    (valor.dedoCerto === null || RESPOSTAS_DEDO.some((resposta) => resposta === valor.dedoCerto))
  )
}

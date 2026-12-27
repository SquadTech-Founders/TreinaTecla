// Os tipos do motor de digitação.
//
// O motor é TypeScript puro: não conhece tela, rede nem Vue. Quem chama (a store do
// progresso) entrega os eventos de teclado, recebe um estado NOVO e guarda esse
// estado. Tudo aqui é JSON simples, fácil de salvar no localStorage (H17) e de
// mandar para a conta (H19).

import type { Etapa } from '@/api/etapas'
import type { ConfigMotor } from './config'

/** Uma tecla apertada no modo travado (doc 02, seção 4). */
export interface Evento {
  /** O caractere que o texto pedia. */
  esperado: string
  /** O caractere que a pessoa digitou. */
  digitado: string
  /** Momento da tecla, em milissegundos. */
  t: number
  /** O texto pulou para cá sem a pessoa digitar o que faltava: num jogo, a palavra caiu no chão. */
  pulou?: true
}

/** Dia do aluno no formato AAAA-MM-DD. Texto nesse formato pode ser comparado com < e >. */
export type Dia = string

/** Gerador de números aleatórios entre 0 e 1: Math.random no app, um com semente nos testes. */
export type Aleatorio = () => number

/** O que as regras precisam além do estado do aluno. */
export interface ContextoMotor {
  /** Os módulos do curso, na ordem, exatamente como o GET /api/etapas devolve (DEC-066). */
  etapas: readonly Etapa[]
  /** Os parâmetros [H] (config.ts). */
  config: ConfigMotor
}

// ---------------------------------------------------------------------------
// Análise de uma sessão
// ---------------------------------------------------------------------------

/** Uma tentativa numa unidade: tecla ('f') ou bigrama ('fj'). */
export interface Observacao {
  unidade: string
  acertou: boolean
  /** Tempo desde a última tecla certa. null no erro, na primeira tecla e depois de uma pausa. */
  intervalo: number | null
}

/** Como foi uma unidade numa sessão (vira uma linha de metrica_sessao_unidade). */
export interface MetricaSessaoUnidade {
  tentativas: number
  erros: number
  tempoMedioMs: number | null
}

/** O que uma sessão mediu (vai para a tela de resultado e para a tabela sessao). */
export interface DadosSessao {
  /** Caracteres concluídos. */
  caracteres: number
  /** Acertos de primeira. */
  acertos: number
  /** Alvos com erro (errar 3 vezes o mesmo alvo = 1 erro). */
  erros: number
  /** Acertos de primeira / tentativas. 0.97 = 97%. */
  precisao: number
  /** Palavras (5 caracteres) por minuto. */
  ppm: number
  /** Fração dos intervalos que foram travadas. 0.08 = 8%. */
  taxaHesitacao: number
  /** Duração ativa, com cada pausa contando no máximo PAUSA_MS. */
  duracaoMs: number
  porUnidade: Record<string, MetricaSessaoUnidade>
}

/** DadosSessao + cada tentativa observada (usadas para atualizar as médias de cada tecla). */
export interface ResumoSessao extends DadosSessao {
  observacoes: Observacao[]
}

// ---------------------------------------------------------------------------
// Estado do aluno
// ---------------------------------------------------------------------------

/** A "foto atual" de uma tecla ou bigrama (espelho da tabela estado_unidade). */
export interface MetricaUnidade {
  tentativas: number
  acertos: number
  /** Média móvel exponencial da precisão (0 a 1). */
  precisao: number
  /** Média móvel exponencial do tempo. null até medir o primeiro intervalo. */
  tempoMs: number | null
  /** Dia em que a tecla virou consolidada. null = ainda não virou. */
  consolidadaEm: Dia | null
}

/** Onde o módulo está na escada de revisões (doc 01, seção 10). */
export interface Revisao {
  /** Quantos degraus já venceu: 0, 1, 2... O tamanho da escada = manutenção. */
  nivel: number
  proxima: Dia
  /**
   * Quantas vezes não passou desde a última revisão aprovada. Cada uma desce um degrau
   * (degrauDaRevisao). Passou: a conta fecha e volta a zero.
   */
  falhas: number
}

/** O progresso do aluno num módulo. */
export interface RegistroEtapa {
  status: 'em_treino' | 'dominada'
  /** Um dia por TESTE aprovado (o mesmo dia pode aparecer mais de uma vez). */
  sessoesQualificadas: Dia[]
  dominadaEm: Dia | null
  /** Só nos módulos com revisão (revisar: true), depois de dominados. */
  revisao: Revisao | null
}

/** Tudo o que o motor sabe do aluno. */
export interface EstadoAluno {
  /** Índice do módulo atual no catálogo. Igual ao número de módulos = linha central concluída. */
  etapaAtual: number
  /** 'f' → foto da tecla F; 'fj' → foto do bigrama FJ. */
  unidades: Record<string, MetricaUnidade>
  /** 'asdf' → progresso no módulo ASDF. */
  etapas: Record<string, RegistroEtapa>
}

/** Estado de domínio de uma tecla: a cor dela no mapa de calor (doc 01, seção 8). */
export type EstadoTecla =
  'aquisicao' | 'desenvolvimento' | 'estavel' | 'consolidada' | 'recuperacao'

/** Um par de letras seguidas e quanto o aluno demora nele, em média. */
export interface Transicao {
  /** 'lk' = do L para o K. */
  transicao: string
  tempoMs: number
}

/** 1 completa · 2 parcial · 3 sob demanda · 4 mínima · 5 independência (doc 01, seção 11). */
export type NivelAjuda = 1 | 2 | 3 | 4 | 5

// ---------------------------------------------------------------------------
// Sessão, teste e revisão
// ---------------------------------------------------------------------------

export type TipoSessao = 'treino' | 'teste'

/**
 * O que faltou para um teste valer. O motor só diz O QUÊ faltou, com os números;
 * a tela de resultado transforma em texto, no tom do app (curso/motivos.ts).
 */
export type Motivo =
  | { tipo: 'teste_curto'; caracteres: number; minimo: number }
  | { tipo: 'precisao'; precisao: number; meta: number }
  | { tipo: 'velocidade'; ppm: number; meta: number }
  | { tipo: 'travadas'; taxa: number; maximo: number }
  | { tipo: 'usou_ajuda' }
  | { tipo: 'teclas_instaveis'; teclas: string[] }

/** Quanto falta para avançar de módulo (RN15). */
export interface ProgressoEtapa {
  /** Testes aprovados até agora neste módulo. */
  testes: number
  testesNecessarios: number
  /** Em quantos dias diferentes. */
  dias: number
  diasNecessarios: number
  /** Quais dias já contaram, do primeiro ao último, sem repetir. */
  diasAprovados: Dia[]
  /**
   * Outro teste hoje não adianta o módulo: o dia de hoje já contou, e os que faltam só podem
   * vir em outros dias. Não bloqueia nada: a tela avisa e deixa fazer.
   */
  esperaOutroDia: boolean
}

/** Como ficou uma tecla depois da sessão (o "tecla por tecla" da tela de resultado). */
export interface ResultadoTecla {
  tecla: string
  /** A média da tecla antes desta sessão. null = primeira vez que ela aparece. */
  antes: number | null
  /** A média depois da sessão: é ela que o teste cobra (RN14). null = nunca treinou. */
  precisao: number | null
  /** Quantas vezes caiu nesta sessão, e em quantas errou. */
  tentativas: number
  erros: number
  /** Chegou na precisão que o teste cobra de cada tecla. */
  naMeta: boolean
}

export interface ResultadoSessao extends DadosSessao {
  /** Módulo em que a sessão foi feita. null = linha central já concluída. */
  etapaId: string | null
  tipo: TipoSessao
  /** Teste aprovado. Treino é sempre false (DEC-010). */
  qualificou: boolean
  /** Vazio = aprovado (ou treino). */
  motivos: Motivo[]
  /** Este teste fechou o módulo e o aluno passou para o próximo. */
  avancou: boolean
  /** Só no teste. */
  progresso: ProgressoEtapa | null
  /** Todas as teclas liberadas até o módulo da sessão, na ordem do curso. */
  porTecla: ResultadoTecla[]
  /** Os bigramas mais lentos da sessão, do pior para o melhor. Vazio = nenhum destoou. */
  transicoesLentas: string[]
  /** As teclas que uma recuperação miraria agora (teclasParaRecuperar). Vazio = nenhuma fraca. */
  paraRecuperar: string[]
}

export interface RevisaoPendente {
  /** Índice do módulo no catálogo. */
  indice: number
  etapaId: string
  venceuEm: Dia
}

export interface ResultadoRevisao extends DadosSessao {
  etapaId: string
  /**
   * false = foi só prática: pediu ajuda, ou a revisão não estava vencida (outra aba já tinha
   * feito). A escada não sobe nem desce.
   */
  conta: boolean
  passou: boolean
  /** Passou depois de falhar: recuperou o degrau, em vez de subir. */
  recuperou: boolean
  /** O que faltou. Vazio = passou (ou foi prática). */
  motivos: Motivo[]
  /** Degraus vencidos antes e depois desta revisão. */
  nivelAntes: number
  nivel: number
  /** Quando é a próxima. Não passou: continua sendo agora, depois de uma rodada de treino. */
  proxima: Dia
  /** Já passou da escada e está nas checagens de manutenção. */
  emManutencao: boolean
  /** Os mesmos detalhes do ResultadoSessao. */
  porTecla: ResultadoTecla[]
  transicoesLentas: string[]
  paraRecuperar: string[]
}

// ---------------------------------------------------------------------------
// Conteúdo gerado (treino, teste e recuperação)
// ---------------------------------------------------------------------------

/** De qual fatia do teste o item veio (60% novo, 25% revisão, 15% reforço). */
export type GrupoTeste = 'novo' | 'revisao' | 'reforco' | 'motor'

/** As partes da recuperação: com as teclas da mesma mão, com as da outra e em palavras reais. */
export type ParteRecuperacao = 'vizinhas' | 'maos' | 'palavras'

export interface ItemConteudo {
  texto: string
  /** 'palavra' = palavra real do vocabulário; 'motor' = sequência artificial (RN12). */
  tipo: 'palavra' | 'motor'
  /** Só no teste. */
  grupo?: GrupoTeste
  /** Só na recuperação. */
  parte?: ParteRecuperacao
}

export interface Conteudo {
  /** Os itens separados por espaço: o texto que a pessoa digita. */
  texto: string
  itens: ItemConteudo[]
}

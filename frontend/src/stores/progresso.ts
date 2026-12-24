// O progresso do aluno no modo convidado (H17): o começo do curso, as aulas, o estado do
// motor e o resumo de cada sessão, salvos no localStorage deste navegador. O formato, com o número
// da versão, está em progresso/formato.ts.
//
// - Grava a cada mudança: papo reto visto, Módulo 0 concluído, parte da aula, sessão e a
//   resposta de "usou o dedo certo?".
//   Nunca por tecla: a rodada só entra quando termina.
// - Duas abas abertas: antes de cada mudança, a store relê o que está salvo, e o evento
//   "storage" avisa quando a outra aba gravou. Assim uma rodada nunca apaga a da outra.
// - Navegador que bloqueia o localStorage não quebra o app: o progresso vale até fechar a
//   aba, e a Jornada avisa (situacao 'bloqueado').
// - Progresso gravado por uma versão mais nova do app: esta aba não grava por cima
//   (situacao 'versao-nova'), e a Jornada pede para recarregar a página.
// - Progresso estragado: vai para uma cópia (CHAVE_COPIA) e o aluno recomeça do zero.
//
// Tema, layout do teclado e posição das mãos têm as stores deles: são do computador, não
// do aluno.
import { defineStore } from 'pinia'
import { onScopeDispose, ref, shallowRef } from 'vue'

import {
  diaDoAluno,
  registrarRevisao,
  registrarSessao,
  teclasParaRecuperar,
  type ContextoMotor,
  type Dia,
  type EstadoAluno,
  type Evento,
  type NivelAjuda,
  type ResultadoRevisao,
  type ResultadoSessao,
  type TipoSessao,
} from '@/motor'
import {
  CHAVE_COPIA,
  CHAVE_PROGRESSO,
  CHAVES_ANTIGAS,
  deChavesAntigas,
  lerProgresso,
  progressoVazio,
  resumirSessao,
  VERSAO_PROGRESSO,
  type AulaSalva,
  type ProgressoSalvo,
  type RespostaDedo,
  type SessaoSalva,
} from '@/progresso/formato'

/**
 * 'ok': salvando normalmente. 'bloqueado': o navegador não deixa gravar, o progresso vale
 * até fechar a aba. 'versao-nova': outra aba gravou um formato mais novo; esta não grava.
 */
export type SituacaoProgresso = 'ok' | 'bloqueado' | 'versao-nova'

/** Os passos entre um teste que não passou e o próximo (DEC-034). */
export type PassoDeVolta = 'treino' | 'recuperacao'

export interface OpcoesSalvarSessao {
  /** A recuperação é um treino para o motor: mexe nas médias e nunca aprova. */
  tipo: TipoSessao | 'recuperacao'
  /** O nível de ajuda em que a sessão foi feita. */
  nivelAjuda: NivelAjuda
  /** Pediu ajuda ou fez o teste com o teclado visível (doc 02, seção 10). */
  usouAjuda?: boolean
  /** O módulo da sessão (índice no catálogo). Padrão: o atual do aluno. */
  indice?: number
}

export const useProgressoStore = defineStore('progresso', () => {
  const papoRetoVisto = ref(false)
  const modulo0Concluido = ref(false)
  const aulas = shallowRef<Readonly<Record<string, AulaSalva>>>({})
  // shallowRef: o motor devolve um estado novo a cada sessão, não precisa ser reativo por dentro
  const aluno = shallowRef<EstadoAluno>(progressoVazio().aluno)
  const sessoes = shallowRef<readonly SessaoSalva[]>([])
  const situacao = ref<SituacaoProgresso>('ok')
  /** Ao abrir, achou um progresso estragado e começou do zero (o antigo foi para a cópia). */
  const recomecou = ref(false)

  function usar(progresso: ProgressoSalvo) {
    papoRetoVisto.value = progresso.comeco.papoRetoVisto
    modulo0Concluido.value = progresso.comeco.modulo0Concluido
    aulas.value = progresso.aulas
    aluno.value = progresso.aluno
    sessoes.value = progresso.sessoes
  }

  function comoSalvar(): ProgressoSalvo {
    return {
      versao: VERSAO_PROGRESSO,
      comeco: { papoRetoVisto: papoRetoVisto.value, modulo0Concluido: modulo0Concluido.value },
      aulas: aulas.value,
      aluno: aluno.value,
      sessoes: [...sessoes.value],
    }
  }

  function gravar() {
    if (situacao.value === 'versao-nova') return // não estraga o progresso da versão nova
    try {
      localStorage.setItem(CHAVE_PROGRESSO, JSON.stringify(comoSalvar()))
      situacao.value = 'ok'
    } catch {
      // Navegador bloqueando ou sem espaço: o progresso continua valendo na memória
      situacao.value = 'bloqueado'
    }
  }

  /**
   * Passa a usar o que está salvo agora: outra aba pode ter gravado. Só quando a última
   * gravação deu certo; se não deu, quem tem o progresso de verdade é a memória.
   */
  function sincronizar() {
    if (situacao.value !== 'ok') return
    try {
      const leitura = lerProgresso(localStorage.getItem(CHAVE_PROGRESSO))
      // Vazio = alguém apagou o progresso. Ilegível: fica com o da memória, que está bom,
      // e a próxima gravação conserta
      if (leitura.tipo === 'ok') usar(leitura.progresso)
      else if (leitura.tipo === 'vazio') usar(progressoVazio())
      else if (leitura.tipo === 'versao-nova') situacao.value = 'versao-nova'
    } catch {
      situacao.value = 'bloqueado'
    }
  }

  /** Lê o progresso uma vez, quando o app abre. */
  function abrir() {
    let texto: string | null
    try {
      texto = localStorage.getItem(CHAVE_PROGRESSO)
    } catch {
      situacao.value = 'bloqueado'
      return
    }

    const leitura = lerProgresso(texto)
    if (leitura.tipo === 'ok') {
      usar(leitura.progresso)
    } else if (leitura.tipo === 'versao-nova') {
      situacao.value = 'versao-nova'
    } else if (leitura.tipo === 'ilegivel') {
      guardarCopia(texto)
      recomecou.value = true
      gravar()
    } else {
      // Nada salvo: primeira visita, ou quem usou o app antes da H17 (as chaves soltas)
      migrarChavesAntigas()
    }
  }

  function guardarCopia(texto: string | null) {
    try {
      if (texto !== null) localStorage.setItem(CHAVE_COPIA, texto)
    } catch {
      // Sem espaço nem para a cópia: segue sem ela
    }
  }

  function migrarChavesAntigas() {
    try {
      const antigo = deChavesAntigas(
        localStorage.getItem(CHAVES_ANTIGAS.papoReto),
        localStorage.getItem(CHAVES_ANTIGAS.modulo0),
      )
      if (!antigo) return // primeira visita: nada é gravado até a pessoa fazer alguma coisa
      usar(antigo)
      gravar()
      if (situacao.value !== 'ok') return // não gravou: as antigas continuam valendo
      localStorage.removeItem(CHAVES_ANTIGAS.papoReto)
      localStorage.removeItem(CHAVES_ANTIGAS.modulo0)
    } catch {
      situacao.value = 'bloqueado'
    }
  }

  abrir()

  // Outra aba gravou (ou limpou tudo: key null). Na própria aba, o evento não dispara.
  function aoMudarEmOutraAba(evento: StorageEvent) {
    if (evento.key === CHAVE_PROGRESSO || evento.key === null) sincronizar()
  }
  window.addEventListener('storage', aoMudarEmOutraAba)
  onScopeDispose(() => window.removeEventListener('storage', aoMudarEmOutraAba))

  function marcarPapoReto() {
    sincronizar()
    papoRetoVisto.value = true
    gravar()
  }

  function concluirModulo0() {
    sincronizar()
    modulo0Concluido.value = true
    gravar()
  }

  /** Fechou mais uma parte da aula. Rever o começo dela não apaga o que já foi feito. */
  function salvarParteDaAula(etapaId: string, partesFeitas: number, concluida: boolean) {
    sincronizar()
    const antes = aulas.value[etapaId]
    aulas.value = {
      ...aulas.value,
      [etapaId]: {
        partesFeitas: Math.max(partesFeitas, antes?.partesFeitas ?? 0),
        concluida: concluida || (antes?.concluida ?? false),
      },
    }
    gravar()
  }

  /**
   * Registra uma sessão terminada no motor (por cima do progresso mais novo, que pode ter
   * vindo de outra aba), guarda o resumo dela e grava. Devolve o resultado da sessão.
   *
   * Se outra aba fechou o módulo no meio de um teste, esse teste não pode valer para o
   * módulo seguinte: ele entra como treino do módulo em que foi feito.
   */
  function salvarSessao(
    ctx: ContextoMotor,
    eventos: readonly Evento[],
    { tipo: pedido, nivelAjuda, usouAjuda = false, indice }: OpcoesSalvarSessao,
  ): ResultadoSessao {
    sincronizar()
    const mudouDeModulo = indice !== undefined && indice !== aluno.value.etapaAtual
    const tipo = pedido === 'teste' && !mudouDeModulo ? 'teste' : 'treino'
    const fim = new Date()
    const dia = diaDoAluno(ctx, fim)
    const registro = registrarSessao(ctx, aluno.value, eventos, dia, {
      tipo,
      usouAjuda,
      indice,
    })
    aluno.value = registro.estado
    sessoes.value = [
      ...sessoes.value,
      resumirSessao(
        { ...registro.resultado, tipo: pedido === 'recuperacao' ? pedido : tipo },
        { fim, dia, nivelAjuda, usouAjuda },
      ),
    ]
    gravar()
    return registro.resultado
  }

  /**
   * Registra uma revisão terminada, também por cima do progresso mais novo. null = não há mais
   * revisão para registrar (outra aba apagou o progresso no meio dela).
   */
  function salvarRevisao(
    ctx: ContextoMotor,
    eventos: readonly Evento[],
    { indice, usouAjuda }: { indice: number; usouAjuda: boolean },
  ): ResultadoRevisao | null {
    sincronizar()
    if (!aluno.value.etapas[ctx.etapas[indice]?.id ?? '']?.revisao) return null
    const fim = new Date()
    const dia = diaDoAluno(ctx, fim)
    const { estado, resultado } = registrarRevisao(ctx, aluno.value, indice, eventos, dia, {
      usouAjuda,
    })
    aluno.value = estado
    sessoes.value = [
      ...sessoes.value,
      resumirSessao(
        { ...resultado, tipo: 'revisao', qualificou: resultado.passou },
        { fim, dia, nivelAjuda: ctx.config.AJUDA_NA_REVISAO, usouAjuda },
      ),
    ]
    gravar()
    return resultado
  }

  /**
   * Guarda a resposta de "Você usou o dedo certo?" no teste que começou neste instante. Só
   * registra: não muda a nota nem as médias (doc 01, seção 15). Dá para trocar a resposta.
   */
  function responderDedo(iniciadaEm: string, resposta: RespostaDedo) {
    sincronizar()
    sessoes.value = sessoes.value.map((sessao) =>
      sessao.tipo === 'teste' && sessao.iniciadaEm === iniciadaEm
        ? { ...sessao, dedoCerto: resposta }
        : sessao,
    )
    gravar()
  }

  /**
   * As palavras do último treino de cada módulo, para o teste variar (RN08). Só na memória:
   * se a página recarregar, o teste sorteia entre todas, e tudo bem.
   */
  const palavrasDoTreino = new Map<string, readonly string[]>()

  function lembrarPalavras(etapaId: string, palavras: readonly string[]) {
    palavrasDoTreino.set(etapaId, palavras)
  }

  function palavrasDoUltimoTreino(etapaId: string): readonly string[] {
    return palavrasDoTreino.get(etapaId) ?? []
  }

  /** Quantas rodadas de treino o aluno já fechou no módulo, no dia dado. */
  function treinosNoDia(etapaId: string | null, dia: Dia): number {
    return sessoes.value.filter(
      (sessao) => sessao.tipo === 'treino' && sessao.etapaId === etapaId && sessao.dia === dia,
    ).length
  }

  /**
   * O que ainda falta para o teste do módulo liberar, na ordem, depois de um que não passou: uma
   * rodada de treino e, se sobrou tecla fraca, a recuperação. Vazio = o teste tá liberado.
   *
   * O caminho nunca fica maior do que a tela do resultado prometeu: só há recuperação se já havia
   * tecla fraca no fim do teste. E a rodada que resolve todas libera o teste de vez.
   */
  function caminhoDeVolta(ctx: ContextoMotor, indice: number): PassoDeVolta[] {
    const doModulo = sessoes.value.filter((s) => s.etapaId === ctx.etapas[indice]?.id)
    const teste = doModulo.map((s) => s.tipo).lastIndexOf('teste')
    const desdeOTeste = doModulo.slice(teste)
    if (teste === -1 || desdeOTeste[0]?.qualificou) return []
    const passos: PassoDeVolta[] = []
    if (!desdeOTeste.some((s) => s.tipo === 'treino')) passos.push('treino')
    const sobrou = desdeOTeste.every((s) => s.teclaFraca && s.tipo !== 'recuperacao')
    // A média também muda no treino de outro módulo, que não está nesta lista
    if (sobrou && teclasParaRecuperar(ctx, aluno.value, indice).length > 0) {
      passos.push('recuperacao')
    }
    return passos
  }

  /**
   * A última revisão do módulo não passou, e ainda não teve treino nem recuperação depois dela:
   * primeiro treina, depois tenta de novo.
   */
  function precisaTreinarParaRevisar(etapaId: string): boolean {
    if (!aluno.value.etapas[etapaId]?.revisao?.falhas) return false
    const contam = sessoes.value.filter((s) => s.etapaId === etapaId && !s.usouAjuda)
    return contam[contam.length - 1]?.tipo === 'revisao'
  }

  return {
    papoRetoVisto,
    modulo0Concluido,
    aulas,
    aluno,
    sessoes,
    situacao,
    recomecou,
    marcarPapoReto,
    concluirModulo0,
    salvarParteDaAula,
    salvarSessao,
    salvarRevisao,
    responderDedo,
    lembrarPalavras,
    palavrasDoUltimoTreino,
    treinosNoDia,
    caminhoDeVolta,
    precisaTreinarParaRevisar,
  }
})

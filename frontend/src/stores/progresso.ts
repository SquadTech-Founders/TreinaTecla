// O progresso do aluno (H17): o começo do curso, as aulas, o estado do motor e o resumo de cada
// sessão, salvos no localStorage deste navegador. O formato, com o número da versão, está em
// progresso/formato.ts.
//
// Com conta, continua sendo daqui que o app lê: o treino nunca espera a rede. A stores/envio.ts
// manda para a conta o que mudou (H19) e traz o que foi feito em outro computador (H20).
//
// - Uma gaveta por dono: quem está sem conta tem a dele, e cada conta tem a dela. Entrar troca de
//   gaveta, e sair volta para a de quem está sem conta. Assim os treinos de duas pessoas no
//   mesmo computador nunca se misturam. Quem sai com tudo guardado na conta não deixa cópia aqui.
//   Login que venceu sozinho não troca nada: a pessoa continua treinando de onde parou, e o que
//   fizer sobe quando ela entrar de novo.
// - Grava a cada mudança: papo reto visto, Módulo 0 concluído, parte da aula, sessão, a resposta
//   de "usou o dedo certo?" e a da missão da semana.
//   Nunca por tecla: a rodada só entra quando termina.
// - Duas abas abertas: antes de cada mudança, a store relê o que está salvo, e o evento
//   "storage" avisa quando a outra aba gravou. Assim uma rodada nunca apaga a da outra.
// - Navegador que bloqueia o localStorage não quebra o app: o progresso vale até fechar a
//   aba, e a Jornada avisa (situacao 'bloqueado').
// - Progresso gravado por uma versão mais nova do app: esta aba não grava por cima
//   (situacao 'versao-nova'), e a Jornada pede para recarregar a página.
// - Apagar o progresso (H34) é a única coisa que anda para trás. Na conta, quem apaga é a API, e a
//   stores/envio.ts avisa aqui com o número novo.
// - Progresso estragado: vai para uma cópia (CHAVE_COPIA) e o aluno recomeça do zero.
//
// Tema, layout do teclado e posição das mãos têm as stores deles: são do computador, não
// do aluno.
import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, shallowRef } from 'vue'

import {
  analisarSessao,
  diaDoAluno,
  fecharSeCompletou,
  metaDoDia,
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
import { ehParcial } from '@/curso/formatosDeTreino'
import { proximoEnvio } from '@/progresso/envio'
import {
  chaveDaGaveta,
  CHAVE_COPIA,
  CHAVE_PROGRESSO,
  CHAVES_ANTIGAS,
  deChavesAntigas,
  ehTreino,
  lerProgresso,
  progressoVazio,
  resumirSessao,
  VERSAO_PROGRESSO,
  type AulaSalva,
  type Leitura,
  type MissaoRespondida,
  type ProgressoSalvo,
  type RespostaDaMissao,
  type RespostaDedo,
  type SessaoSalva,
} from '@/progresso/formato'
import { ehDeOutroRecomeco, juntarProgressos, receberDaConta } from '@/progresso/juntar'

/** De qual conta é a gaveta aberta neste navegador. Sem a chave: a de quem está sem conta. */
export const CHAVE_DONO = 'treinatecla.progresso-dono'

/**
 * 'ok': salvando normalmente. 'bloqueado': o navegador não deixa gravar, o progresso vale
 * até fechar a aba. 'versao-nova': outra aba gravou um formato mais novo; esta não grava.
 */
export type SituacaoProgresso = 'ok' | 'bloqueado' | 'versao-nova'

/** Os passos entre um teste que não passou e o próximo (DEC-034). */
export type PassoDeVolta = 'treino' | 'recuperacao'

export interface OpcoesSalvarSessao {
  /**
   * A recuperação, o foco (o treino de uma tecla só) e o jogo são treinos para o motor: mexem nas
   * médias e nunca aprovam.
   */
  tipo: TipoSessao | 'recuperacao' | 'foco' | 'jogo'
  /** O nível de ajuda em que a sessão foi feita. */
  nivelAjuda: NivelAjuda
  /** Pediu ajuda ou fez o teste com o teclado visível (doc 02, seção 10). */
  usouAjuda?: boolean
  /** O módulo da sessão (índice no catálogo). Padrão: o atual do aluno. */
  indice?: number
  /** Só com o tipo 'jogo': qual foi e quantos pontos fez. */
  jogo?: { id: string; pontos: number }
  /** Só com o tipo 'treino': em qual formato foi (IdDoFormato). */
  formato?: string
  /** Jogo de letras soltas ou Memória dos dedos: só a precisão das teclas conta (OpcoesAnalise). */
  letrasSoltas?: boolean
}

/**
 * Mexe no tempo do dia, mas não é passo de caminho nenhum. O treino em Memória dos dedos ou Dedo mestre
 * também não: ele pode ter deixado de fora justo a tecla que faltou.
 */
function ehExtra(sessao: SessaoSalva): boolean {
  const { tipo } = sessao
  return tipo === 'foco' || tipo === 'aula' || tipo === 'jogo' || ehParcial(sessao)
}

export const useProgressoStore = defineStore('progresso', () => {
  const papoRetoVisto = ref(false)
  const modulo0Concluido = ref(false)
  const aulas = shallowRef<Readonly<Record<string, AulaSalva>>>({})
  // shallowRef: o motor devolve um estado novo a cada sessão, não precisa ser reativo por dentro
  const aluno = shallowRef<EstadoAluno>(progressoVazio().aluno)
  const sessoes = shallowRef<readonly SessaoSalva[]>([])
  const missoes = shallowRef<readonly MissaoRespondida[]>([])
  const mudancas = ref(0)
  const enviadas = ref(0)
  const recusou = ref(0)
  const recomecos = ref<number | null>(null)
  /** O id da conta de quem é este progresso. null = de quem está sem conta. */
  const dono = ref<number | null>(null)
  const situacao = ref<SituacaoProgresso>('ok')
  /** Ao abrir, achou um progresso estragado e começou do zero (o antigo foi para a cópia). */
  const recomecou = ref(false)

  function usar(progresso: ProgressoSalvo) {
    papoRetoVisto.value = progresso.comeco.papoRetoVisto
    modulo0Concluido.value = progresso.comeco.modulo0Concluido
    aulas.value = progresso.aulas
    aluno.value = progresso.aluno
    sessoes.value = progresso.sessoes
    missoes.value = progresso.missoes
    mudancas.value = progresso.mudancas
    enviadas.value = progresso.enviadas
    recusou.value = progresso.recusou
    recomecos.value = progresso.recomecos
  }

  function comoSalvar(): ProgressoSalvo {
    return {
      versao: VERSAO_PROGRESSO,
      comeco: { papoRetoVisto: papoRetoVisto.value, modulo0Concluido: modulo0Concluido.value },
      aulas: aulas.value,
      aluno: aluno.value,
      sessoes: [...sessoes.value],
      missoes: [...missoes.value],
      mudancas: mudancas.value,
      enviadas: enviadas.value,
      recusou: recusou.value,
      recomecos: recomecos.value,
    }
  }

  // -------------------------------------------------------------------------
  // As gavetas
  // -------------------------------------------------------------------------

  /** O que o navegador não deixou gravar, gaveta por gaveta. Vale até a aba fechar. */
  const naMemoria = new Map<string, ProgressoSalvo>()

  function lerGaveta(chave: string): Leitura {
    const naoGravado = naMemoria.get(chave)
    if (naoGravado) return { tipo: 'ok', progresso: naoGravado, convertido: false }
    try {
      // Mesmo sem espaço para gravar, dá para ler: a outra gaveta pode estar inteira lá
      const leitura = lerProgresso(localStorage.getItem(chave))
      // Estava numa versão antiga: grava já convertido, senão cada leitura sortearia outros
      // códigos para as mesmas sessões, e a conta receberia elas repetidas
      if (leitura.tipo === 'ok' && leitura.convertido) gravarGaveta(chave, leitura.progresso)
      return leitura
    } catch {
      situacao.value = 'bloqueado'
      return { tipo: 'vazio' }
    }
  }

  function gravarGaveta(chave: string, progresso: ProgressoSalvo) {
    if (situacao.value === 'versao-nova') return // não estraga o progresso da versão nova
    try {
      localStorage.setItem(chave, JSON.stringify(progresso))
      naMemoria.delete(chave)
      situacao.value = 'ok'
    } catch {
      // Navegador bloqueando ou sem espaço: o progresso continua valendo na memória
      situacao.value = 'bloqueado'
      naMemoria.set(chave, progresso)
    }
  }

  function gravar() {
    gravarGaveta(chaveDaGaveta(dono.value), comoSalvar())
  }

  function donoSalvo(): number | null {
    const id = Number(localStorage.getItem(CHAVE_DONO))
    return Number.isInteger(id) && id > 0 ? id : null
  }

  /** Passa a usar a gaveta do dono atual. */
  function abrirGaveta() {
    const chave = chaveDaGaveta(dono.value)
    const leitura = lerGaveta(chave)
    recomecou.value = false
    if (leitura.tipo === 'ok') {
      usar(leitura.progresso)
    } else if (leitura.tipo === 'versao-nova') {
      situacao.value = 'versao-nova'
    } else {
      usar(progressoVazio())
      if (leitura.tipo === 'ilegivel') {
        guardarCopia(localStorage.getItem(chave))
        recomecou.value = true
        gravar()
      }
    }
  }

  /**
   * Passa a usar o que está salvo agora: outra aba pode ter gravado, entrado numa conta ou saído
   * dela. Só quando a última gravação deu certo; se não deu, quem tem o progresso de verdade é a
   * memória.
   */
  function sincronizar() {
    if (situacao.value !== 'ok') return
    try {
      const salvo = donoSalvo()
      if (salvo !== dono.value) {
        dono.value = salvo
        palavrasDoTreino.clear()
      }
      const leitura = lerProgresso(localStorage.getItem(chaveDaGaveta(salvo)))
      // Vazio = alguém apagou o progresso. Ilegível: fica com o da memória, que está bom,
      // e a próxima gravação conserta
      if (leitura.tipo === 'ok') usar(leitura.progresso)
      else if (leitura.tipo === 'vazio') usar(progressoVazio())
      else if (leitura.tipo === 'versao-nova') situacao.value = 'versao-nova'
    } catch {
      situacao.value = 'bloqueado'
    }
    olharSemConta()
  }

  /** Lê o progresso uma vez, quando o app abre. */
  function abrir() {
    try {
      dono.value = donoSalvo()
    } catch {
      situacao.value = 'bloqueado'
      return
    }
    // Primeira visita, ou quem usou o app antes da H17 (as chaves soltas)
    if (lerGaveta(CHAVE_PROGRESSO).tipo === 'vazio') migrarChavesAntigas()
    abrirGaveta()
    olharSemConta()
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
      gravarGaveta(CHAVE_PROGRESSO, antigo)
      if (situacao.value !== 'ok') return // não gravou: as antigas continuam valendo
      localStorage.removeItem(CHAVES_ANTIGAS.papoReto)
      localStorage.removeItem(CHAVES_ANTIGAS.modulo0)
    } catch {
      situacao.value = 'bloqueado'
    }
  }

  /** Entrou numa conta (o id dela) ou voltou a ficar sem conta (null): troca de gaveta. */
  function trocarDono(novo: number | null) {
    if (situacao.value === 'versao-nova') return
    dono.value = novo
    palavrasDoTreino.clear()
    try {
      if (novo === null) localStorage.removeItem(CHAVE_DONO)
      else localStorage.setItem(CHAVE_DONO, String(novo))
    } catch {
      situacao.value = 'bloqueado'
    }
    abrirGaveta()
    olharSemConta()
    // Já leu o papo reto neste navegador: não precisa ler de novo só porque entrou
    if (novo !== null && !papoRetoVisto.value) {
      const semConta = lerGaveta(CHAVE_PROGRESSO)
      if (semConta.tipo === 'ok' && semConta.progresso.comeco.papoRetoVisto) marcarPapoReto()
    }
  }

  /**
   * Clicou em Sair. Se a conta já tem tudo, a cópia deste navegador é apagada: o computador pode
   * ser da escola, e ao entrar de novo tudo volta da conta. Se ainda falta mandar alguma coisa, a
   * cópia fica, porque é a única.
   */
  function sairDaConta() {
    sincronizar() // outra aba pode ter terminado um treino agora
    const chave = chaveDaGaveta(dono.value)
    const podeApagar = dono.value !== null && !faltaEnviar.value && situacao.value !== 'versao-nova'
    const naoSaoMeus = recusou.value
    trocarDono(null)
    if (!podeApagar) return
    naMemoria.delete(chave)
    // O "não são meus" não está na conta. Sem ele, a pergunta voltaria a cada entrada
    if (naoSaoMeus > 0) gravarGaveta(chave, { ...progressoVazio(), recusou: naoSaoMeus })
    else apagarGaveta(chave)
  }

  /**
   * A conta foi excluída, ou a pessoa não quer mais ela neste navegador. Ao contrário do sairDaConta,
   * não sobra nada: nem o que faltava mandar, nem a cópia do que estava estragado.
   */
  function esquecerConta(id: number) {
    const chave = chaveDaGaveta(id)
    if (dono.value === id) {
      // O formato mais novo que travava esta aba era o da gaveta que vai sair
      if (situacao.value === 'versao-nova') situacao.value = 'ok'
      trocarDono(null)
    }
    naMemoria.delete(chave)
    apagarGaveta(chave)
    apagarGaveta(CHAVE_COPIA)
  }

  function apagarGaveta(chave: string) {
    try {
      localStorage.removeItem(chave)
    } catch {
      // O navegador bloqueou o localStorage: também não havia nada gravado
    }
  }

  /**
   * Apaga tudo o que foi feito, e o aluno começa do zero. Com conta, a API já apagou lá.
   *
   * As contas do envio continuam de onde estavam: um pedido que ainda está no caminho não pode ser
   * confundido com o que vier depois.
   * @param deQuem de quem era o progresso quando a pessoa pediu
   * @param numero o recomeço em que a conta está agora. null = sem conta
   * @returns false = não apagou: outra pessoa entrou no meio, ou o app precisa ser recarregado
   */
  function recomecar(deQuem: number | null, numero: number | null): boolean {
    sincronizar()
    if (dono.value !== deQuem || situacao.value === 'versao-nova') return false
    const feitas = mudancas.value + 1
    // Antes de gravar: com o navegador sem espaço, a gravação falha, e o antigo não pode ficar lá
    apagarGaveta(chaveDaGaveta(deQuem))
    apagarGaveta(CHAVE_COPIA)
    usar({
      ...progressoVazio(),
      mudancas: feitas,
      enviadas: deQuem === null ? 0 : feitas,
      recusou: recusou.value,
      recomecos: numero,
    })
    recomecou.value = false
    palavrasDoTreino.clear()
    gravar()
    olharSemConta()
    return true
  }

  // -------------------------------------------------------------------------
  // O que foi feito sem conta neste navegador, para levar para a conta
  // -------------------------------------------------------------------------

  /** O que perguntar se é da pessoa que entrou. null = nada para perguntar. */
  const paraLevar = shallowRef<ProgressoSalvo | null>(null)

  function olharSemConta() {
    paraLevar.value = null
    if (dono.value === null) return
    const leitura = lerGaveta(CHAVE_PROGRESSO)
    if (leitura.tipo !== 'ok') return
    const { progresso } = leitura
    if (fezAlgo(progresso) && progresso.mudancas !== recusou.value) paraLevar.value = progresso
  }

  /** Ter lido o papo reto não conta: não é progresso no curso. */
  function fezAlgo({ sessoes, comeco, aulas }: ProgressoSalvo): boolean {
    return sessoes.length > 0 || comeco.modulo0Concluido || Object.keys(aulas).length > 0
  }

  /** "São meus": junta com o que a conta já tem, e a gaveta de quem está sem conta fica vazia. */
  function levarParaConta(ctx: ContextoMotor) {
    sincronizar()
    if (!paraLevar.value) return // outra aba já respondeu
    const junto = juntarProgressos(comoSalvar(), paraLevar.value)
    const hoje = diaDoAluno(ctx, new Date())
    usar({ ...junto, aluno: fecharSeCompletou(ctx, junto.aluno, hoje) })
    gravar()
    // Só apaga depois de gravar na outra gaveta. Se a aba fechar bem no meio, a pergunta volta, e
    // levar de novo não duplica
    if (situacao.value === 'ok') {
      localStorage.removeItem(CHAVE_PROGRESSO)
      naMemoria.delete(CHAVE_PROGRESSO)
    } else if (situacao.value === 'bloqueado') {
      naMemoria.set(CHAVE_PROGRESSO, progressoVazio())
    }
    olharSemConta()
  }

  /** "Não são meus": ficam na gaveta de quem está sem conta, e esta conta não vê mais. */
  function recusarSemConta() {
    sincronizar()
    if (!paraLevar.value) return
    recusou.value = paraLevar.value.mudancas
    gravar()
    olharSemConta()
  }

  // -------------------------------------------------------------------------
  // O que falta mandar para a conta, e o que chega dela (quem conversa com a API é a
  // stores/envio.ts)
  // -------------------------------------------------------------------------

  /** Nada feito neste navegador: num computador novo, espera o que vem da conta. */
  const vazio = computed(() => !fezAlgo(comoSalvar()))

  const faltaEnviar = computed(() => mudancas.value > enviadas.value)

  /** Quantos treinos a conta ainda não tem. */
  const treinosEsperando = computed(
    () =>
      sessoes.value.filter((sessao) => ehTreino(sessao) && sessao.mudanca > enviadas.value).length,
  )

  function montarEnvio() {
    return proximoEnvio(comoSalvar())
  }

  /**
   * A conta já tem tudo até esta mudança. false = não anotou: a gaveta trocou enquanto o pedido
   * viajava, ou alguém apagou o progresso.
   */
  function marcarEnviado(deQuem: number, ate: number): boolean {
    sincronizar()
    if (dono.value !== deQuem || ate > mudancas.value) return false
    enviadas.value = Math.max(enviadas.value, ate)
    sessoes.value = sessoes.value.map((sessao) =>
      sessao.porUnidade && sessao.mudanca <= enviadas.value
        ? { ...sessao, porUnidade: null } // agora quem guarda é o banco
        : sessao,
    )
    gravar()
    return true
  }

  /**
   * Junta o que a conta tem com o que está aqui, e devolve quantos treinos chegaram. null = não
   * juntou, porque a gaveta trocou enquanto o pedido viajava.
   *
   * Um teste feito em cada computador, os dois sem internet, pode completar o módulo só agora. Aí
   * ele fecha aqui, e isso sobe para a conta.
   *
   * Se a conta recomeçou em outro computador, o que está aqui sai, e nenhum treino "chegou".
   */
  function receber(ctx: ContextoMotor, deQuem: number, conta: ProgressoSalvo): number | null {
    sincronizar()
    if (dono.value !== deQuem) return null
    const antes = sessoes.value.filter(ehTreino).length
    const recomecouLa = ehDeOutroRecomeco(comoSalvar(), conta)
    const junto = receberDaConta(comoSalvar(), conta)
    usar(junto)
    aluno.value = fecharSeCompletou(ctx, junto.aluno, diaDoAluno(ctx, new Date()))
    if (aluno.value !== junto.aluno) mudancas.value++
    gravar()
    return recomecouLa ? 0 : sessoes.value.filter(ehTreino).length - antes
  }

  /**
   * As palavras do último treino de cada módulo, para o teste variar (RN08). Só na memória:
   * se a página recarregar, o teste sorteia entre todas, e tudo bem.
   */
  const palavrasDoTreino = new Map<string, readonly string[]>()

  abrir()

  // Outra aba gravou, entrou, saiu ou limpou tudo (key null). Na própria aba, o evento não dispara
  function aoMudarEmOutraAba(evento: StorageEvent) {
    if (evento.key === null || evento.key.startsWith(CHAVE_PROGRESSO)) sincronizar()
  }
  window.addEventListener('storage', aoMudarEmOutraAba)
  onScopeDispose(() => window.removeEventListener('storage', aoMudarEmOutraAba))

  /** Toda mudança do aluno passa por aqui: por cima do progresso mais novo, e grava. */
  function mudar(oQue: () => void) {
    sincronizar()
    mudancas.value++
    oQue()
    gravar()
  }

  function marcarPapoReto() {
    mudar(() => (papoRetoVisto.value = true))
  }

  function concluirModulo0() {
    mudar(() => (modulo0Concluido.value = true))
  }

  /** Fechou mais uma parte da aula. Rever o começo dela não apaga o que já foi feito. */
  function salvarParteDaAula(etapaId: string, partesFeitas: number, concluida: boolean) {
    mudar(() => {
      const antes = aulas.value[etapaId]
      aulas.value = {
        ...aulas.value,
        [etapaId]: {
          partesFeitas: Math.max(partesFeitas, antes?.partesFeitas ?? 0),
          concluida: concluida || (antes?.concluida ?? false),
        },
      }
    })
  }

  /**
   * Guarda o tempo de uma prática da aula, que conta para a meta do dia (DEC-302). Só isso: ela não
   * passa pelo motor, então não mexe nas médias, e o tecla por tecla dela não é guardado.
   */
  function salvarPraticaDaAula(
    ctx: ContextoMotor,
    eventos: readonly Evento[],
    { etapaId, nivelAjuda }: { etapaId: string; nivelAjuda: NivelAjuda },
  ) {
    mudar(() => {
      const fim = new Date()
      const dia = diaDoAluno(ctx, fim)
      const { metaMin } = metaDoDia(ctx, aluno.value, sessoes.value, dia)
      sessoes.value = [
        ...sessoes.value,
        resumirSessao(
          {
            ...analisarSessao(ctx, eventos),
            porUnidade: {},
            paraRecuperar: [],
            tipo: 'aula',
            etapaId,
            qualificou: false,
          },
          { fim, dia, metaMin, nivelAjuda, usouAjuda: false, mudanca: mudancas.value },
        ),
      ]
    })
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
    opcoes: OpcoesSalvarSessao,
  ): ResultadoSessao {
    const { tipo: pedido, nivelAjuda, usouAjuda = false, indice, jogo, letrasSoltas } = opcoes
    sincronizar()
    const mudouDeModulo = indice !== undefined && indice !== aluno.value.etapaAtual
    const tipo = pedido === 'teste' && !mudouDeModulo ? 'teste' : 'treino'
    const fim = new Date()
    const dia = diaDoAluno(ctx, fim)
    const { metaMin } = metaDoDia(ctx, aluno.value, sessoes.value, dia) // antes de as médias mudarem
    const registro = registrarSessao(ctx, aluno.value, eventos, dia, {
      tipo,
      usouAjuda,
      indice,
      letrasSoltas,
    })
    aluno.value = registro.estado
    mudancas.value++
    sessoes.value = [
      ...sessoes.value,
      resumirSessao(
        { ...registro.resultado, tipo: pedido === 'teste' ? tipo : pedido },
        {
          fim,
          dia,
          metaMin,
          nivelAjuda,
          usouAjuda,
          mudanca: mudancas.value,
          jogo,
          formato: opcoes.formato,
        },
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
    const { metaMin } = metaDoDia(ctx, aluno.value, sessoes.value, dia)
    const { estado, resultado } = registrarRevisao(ctx, aluno.value, indice, eventos, dia, {
      usouAjuda,
    })
    aluno.value = estado
    mudancas.value++
    sessoes.value = [
      ...sessoes.value,
      resumirSessao(
        { ...resultado, tipo: 'revisao', qualificou: resultado.passou },
        {
          fim,
          dia,
          metaMin,
          nivelAjuda: ctx.config.AJUDA_NA_REVISAO,
          usouAjuda,
          mudanca: mudancas.value,
        },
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
    mudar(() => {
      sessoes.value = sessoes.value.map((sessao) =>
        sessao.tipo === 'teste' && sessao.iniciadaEm === iniciadaEm
          ? // A sessão já pode ter ido para a conta: com a mudanca nova, ela vai outra vez
            { ...sessao, dedoCerto: resposta, mudanca: mudancas.value }
          : sessao,
      )
    })
  }

  /** Guarda a resposta da missão que começou neste dia. Dá para trocar: vale a última. */
  function responderMissao(inicio: Dia, missao: string, resposta: RespostaDaMissao) {
    mudar(() => {
      const respondida = { inicio, missao, resposta, respondidaEm: new Date().toISOString() }
      missoes.value = [...missoes.value.filter((m) => m.inicio !== inicio), respondida].sort(
        (a, b) => a.inicio.localeCompare(b.inicio),
      )
    })
  }

  function lembrarPalavras(etapaId: string, palavras: readonly string[]) {
    palavrasDoTreino.set(etapaId, palavras)
  }

  function palavrasDoUltimoTreino(etapaId: string): readonly string[] {
    return palavrasDoTreino.get(etapaId) ?? []
  }

  /** O formato de cada rodada de treino já feita, em qualquer módulo, da mais antiga para a mais nova. */
  const formatosFeitos = computed(() =>
    sessoes.value.filter(({ tipo }) => tipo === 'treino').map(({ formato }) => formato),
  )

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
   *
   * O treino de uma tecla só, do mapa de calor, é um extra: não conta como passo (DEC-294). O jogo e a
   * prática da aula também não: quem reprovou pode jogar ou rever a aula, mas isso não é treino.
   */
  function caminhoDeVolta(ctx: ContextoMotor, indice: number): PassoDeVolta[] {
    const doModulo = sessoes.value.filter(
      (s) => s.etapaId === ctx.etapas[indice]?.id && !ehExtra(s),
    )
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
   * primeiro treina, depois tenta de novo. Os extras também não contam aqui.
   */
  function precisaTreinarParaRevisar(etapaId: string): boolean {
    if (!aluno.value.etapas[etapaId]?.revisao?.falhas) return false
    const contam = sessoes.value.filter((s) => s.etapaId === etapaId && !s.usouAjuda && !ehExtra(s))
    return contam[contam.length - 1]?.tipo === 'revisao'
  }

  return {
    papoRetoVisto,
    modulo0Concluido,
    aulas,
    aluno,
    sessoes,
    missoes,
    dono,
    mudancas,
    situacao,
    recomecos,
    recomecou,
    recomecar,
    trocarDono,
    sairDaConta,
    esquecerConta,
    paraLevar,
    levarParaConta,
    recusarSemConta,
    vazio,
    faltaEnviar,
    treinosEsperando,
    montarEnvio,
    marcarEnviado,
    receber,
    marcarPapoReto,
    concluirModulo0,
    salvarParteDaAula,
    salvarPraticaDaAula,
    salvarSessao,
    salvarRevisao,
    responderDedo,
    responderMissao,
    lembrarPalavras,
    palavrasDoUltimoTreino,
    treinosNoDia,
    caminhoDeVolta,
    precisaTreinarParaRevisar,
    formatosFeitos,
  }
})

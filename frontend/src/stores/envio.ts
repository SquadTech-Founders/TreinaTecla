// Mantém este navegador e a conta iguais: manda o que falta (H19) e traz o que foi feito em outro
// computador (H20).
//
// O app não espera isto para nada: grava no navegador, segue, e a conversa com o servidor corre por
// fora. Não deu? Tenta de novo sozinho, cada vez com mais calma, e na hora em que a internet volta.
//   manda    ao terminar cada sessão, ao entrar na conta e ao abrir o app
//   busca    ao entrar na conta, ao abrir o app e ao voltar para esta janela
//
// Sempre manda primeiro: se a busca der problema, o treino já está guardado.
//
// Mandar duas vezes não tem problema (POST /api/progresso não duplica). Por isso, na dúvida se o
// pedido chegou, manda outra vez, e duas abas abertas não precisam combinar quem manda. Buscar
// também não: juntar a mesma coisa de novo não muda nada.
import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, watch } from 'vue'

import { listarEtapas } from '@/api/etapas'
import { buscarProgresso, enviarProgresso } from '@/api/progresso'
import { CONFIG_PADRAO } from '@/motor'
import { progressoDaConta } from '@/progresso/chegada'
import { useContaStore } from './conta'
import { useProgressoStore } from './progresso'

/** Quanto esperar depois de cada falha seguida [H]. A última vale para todas as outras. */
export const ESPERAS_MS = [5_000, 30_000, 120_000, 300_000] as const

/** Quem troca de janela toda hora não busca toda hora: só depois deste tempo [H]. */
export const INTERVALO_BUSCA_MS = 30_000

/**
 *   'sem-conta'     convidado: o progresso é só deste navegador
 *   'buscando'      ainda não sabe o que a conta tem: está perguntando
 *   'em-dia'        a conta tem tudo
 *   'enviando'      falta pouco: está mandando
 *   'sem-servidor'  não deu; tenta de novo sozinho
 *   'login-venceu'  só dá para mandar e buscar quando a pessoa entrar de novo
 */
export type SituacaoEnvio =
  'sem-conta' | 'buscando' | 'em-dia' | 'enviando' | 'sem-servidor' | 'login-venceu'

export const useEnvioStore = defineStore('envio', () => {
  const conta = useContaStore()
  const progresso = useProgressoStore()

  /** A última conversa com o servidor não deu certo. */
  const falhou = ref(false)
  /** De qual conta já buscou, desde que ela entrou ou o app abriu. */
  const buscou = ref<number | null>(null)
  /** Quantos treinos a busca trouxe e a pessoa ainda não viu na faixa da Jornada. */
  const chegaram = ref(0)
  /** A conta de quem preferiu treinar sem esperar a busca. O que ela tem entra quando chegar. */
  const seguiuSemEsperar = ref<number | null>(null)

  const situacao = computed<SituacaoEnvio>(() => {
    if (progresso.dono === null) return 'sem-conta'
    if (!conta.usuario) {
      if (conta.conferindo) return 'buscando'
      return conta.semResposta ? 'sem-servidor' : 'login-venceu'
    }
    if (falhou.value) return 'sem-servidor'
    if (buscou.value !== progresso.dono) return 'buscando'
    return progresso.faltaEnviar ? 'enviando' : 'em-dia'
  })

  /**
   * Computador novo: não há nada aqui, e a resposta da conta ainda não veio. A Jornada espera, para
   * não mostrar o Módulo 1 a quem já está no 4.
   */
  const esperandoConta = computed(
    () =>
      progresso.vazio &&
      seguiuSemEsperar.value !== progresso.dono &&
      buscou.value !== progresso.dono &&
      (situacao.value === 'buscando' || situacao.value === 'sem-servidor'),
  )

  let falhasSeguidas = 0
  let espera: ReturnType<typeof setTimeout> | undefined
  let andando: Promise<void> | null = null
  let buscarDeNovo = false
  let ultimaBusca = 0

  /** Manda o que falta e busca, se for hora. Nunca lança erro: quem chama não tem o que fazer com ele. */
  function atualizar(): Promise<void> {
    andando ??= conversar().finally(() => (andando = null))
    return andando
  }

  async function conversar() {
    clearTimeout(espera)
    try {
      if (!conta.usuario) await conta.continuar()
      if (conta.usuario) await mandarEBuscar()
      else if (conta.semResposta) throw new Error('A API não respondeu')
      falhou.value = false
      falhasSeguidas = 0
    } catch {
      falhou.value = true
      const quanto = ESPERAS_MS[Math.min(falhasSeguidas, ESPERAS_MS.length - 1)]
      falhasSeguidas++
      espera = setTimeout(() => void atualizar(), quanto)
    }
  }

  /** Buscar pode fechar um módulo, e outra pessoa pode ter entrado no meio: confere de novo. */
  async function mandarEBuscar() {
    await esvaziar()
    while (progresso.dono !== null && (buscarDeNovo || buscou.value !== progresso.dono)) {
      await buscar(progresso.dono)
      await esvaziar()
    }
  }

  /** Lote por lote, até a conta ter tudo. O que mudar no meio entra no próximo lote. */
  async function esvaziar() {
    for (;;) {
      const deQuem = progresso.dono
      const envio = progresso.montarEnvio()
      if (deQuem === null || !envio) return
      await conta.comToken(deQuem, (token) => enviarProgresso(token, envio.corpo))
      if (!progresso.marcarEnviado(deQuem, envio.ate)) return
    }
  }

  async function buscar(deQuem: number) {
    // Os módulos dizem a ordem do curso: é com eles que se sabe em qual a pessoa está
    const [daApi, etapas] = await Promise.all([
      conta.comToken(deQuem, buscarProgresso),
      listarEtapas(),
    ])
    const ctx = { etapas, config: CONFIG_PADRAO }
    const treinos = progresso.receber(ctx, deQuem, progressoDaConta(daApi, etapas))
    if (treinos === null) return
    chegaram.value = buscou.value === deQuem ? chegaram.value + treinos : treinos
    buscou.value = deQuem
    buscarDeNovo = false
    ultimaBusca = Date.now()
  }

  function seguirSemEsperar() {
    seguiuSemEsperar.value = progresso.dono
  }

  /** A pessoa já leu quantos treinos chegaram: na próxima vez, a faixa volta ao normal. */
  function viuOsQueChegaram() {
    chegaram.value = 0
  }

  // Terminou uma sessão, entrou na conta, ou o app abriu
  watch(
    () => [progresso.dono, progresso.mudancas, conta.usuario?.id, conta.semResposta],
    () => {
      if (!conta.usuario) buscou.value = null // quem entrar de novo busca de novo
      // Sem resposta ao abrir: insiste até saber quem está logado, mesmo sem nada para mandar
      const faltaBuscar = buscou.value !== progresso.dono
      if (progresso.faltaEnviar || faltaBuscar || conta.semResposta) void atualizar()
    },
    { immediate: true },
  )

  /** Voltou para esta janela: pode ter treinado em outro computador nesse meio-tempo. */
  function aoVoltarParaJanela() {
    if (document.visibilityState !== 'visible') return
    if (Date.now() - ultimaBusca < INTERVALO_BUSCA_MS) return
    buscarDeNovo = true
    void atualizar()
  }
  const aoVoltarInternet = () => void atualizar()

  window.addEventListener('focus', aoVoltarParaJanela)
  document.addEventListener('visibilitychange', aoVoltarParaJanela)
  window.addEventListener('online', aoVoltarInternet)
  onScopeDispose(() => {
    window.removeEventListener('focus', aoVoltarParaJanela)
    document.removeEventListener('visibilitychange', aoVoltarParaJanela)
    window.removeEventListener('online', aoVoltarInternet)
    clearTimeout(espera)
  })

  return { situacao, chegaram, viuOsQueChegaram, esperandoConta, seguirSemEsperar, atualizar }
})

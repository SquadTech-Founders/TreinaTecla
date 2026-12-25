// Manda o progresso para a conta de quem está logado (H19).
//
// O app não espera o envio para nada: grava no navegador, segue, e isto corre por fora. Manda ao
// terminar cada sessão, ao entrar na conta e ao abrir o app. Não deu? Tenta de novo sozinho, cada
// vez com mais calma, e na hora em que a internet volta.
//
// Mandar duas vezes não tem problema (POST /api/progresso não duplica). Por isso, na dúvida se o
// pedido chegou, manda outra vez, e duas abas abertas não precisam combinar quem manda.
import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, watch } from 'vue'

import { enviarProgresso } from '@/api/progresso'
import { useContaStore } from './conta'
import { useProgressoStore } from './progresso'

/** Quanto esperar depois de cada falha seguida. A última vale para todas as outras. */
export const ESPERAS_MS = [5_000, 30_000, 120_000, 300_000] as const

/**
 *   'sem-conta'     convidado: o progresso é só deste navegador
 *   'em-dia'        a conta tem tudo
 *   'enviando'      falta pouco: está mandando, ou conferindo quem está logado
 *   'sem-servidor'  não deu para mandar; tenta de novo sozinho
 *   'login-venceu'  só dá para mandar quando a pessoa entrar de novo
 */
export type SituacaoEnvio = 'sem-conta' | 'em-dia' | 'enviando' | 'sem-servidor' | 'login-venceu'

export const useEnvioStore = defineStore('envio', () => {
  const conta = useContaStore()
  const progresso = useProgressoStore()

  /** O último envio não deu certo. */
  const falhou = ref(false)

  const situacao = computed<SituacaoEnvio>(() => {
    if (progresso.dono === null) return 'sem-conta'
    if (!conta.usuario) {
      if (conta.conferindo) return 'enviando'
      return conta.semResposta ? 'sem-servidor' : 'login-venceu'
    }
    if (falhou.value) return 'sem-servidor'
    return progresso.faltaEnviar ? 'enviando' : 'em-dia'
  })

  let falhasSeguidas = 0
  let espera: ReturnType<typeof setTimeout> | undefined
  let andando: Promise<void> | null = null

  /** Manda tudo o que falta. Nunca lança erro: quem chama não tem o que fazer com ele. */
  function enviar(): Promise<void> {
    andando ??= mandarTudo().finally(() => (andando = null))
    return andando
  }

  async function mandarTudo() {
    clearTimeout(espera)
    try {
      if (!conta.usuario) await conta.continuar()
      if (conta.usuario) await esvaziar()
      else if (conta.semResposta) throw new Error('A API não respondeu')
      falhou.value = false
      falhasSeguidas = 0
    } catch {
      falhou.value = true
      const quanto = ESPERAS_MS[Math.min(falhasSeguidas, ESPERAS_MS.length - 1)]
      falhasSeguidas++
      espera = setTimeout(() => void enviar(), quanto)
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

  // Terminou uma sessão, entrou na conta, ou o app abriu com coisa para mandar
  watch(
    () => [progresso.dono, progresso.mudancas, conta.usuario?.id, conta.semResposta],
    () => {
      // Sem resposta ao abrir: insiste até saber quem está logado, mesmo sem nada para mandar
      if (progresso.faltaEnviar || conta.semResposta) void enviar()
    },
    { immediate: true },
  )

  const aoVoltarInternet = () => void enviar()
  window.addEventListener('online', aoVoltarInternet)
  onScopeDispose(() => {
    window.removeEventListener('online', aoVoltarInternet)
    clearTimeout(espera)
  })

  return { situacao, enviar }
})

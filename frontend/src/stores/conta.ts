// Quem está logado neste navegador. O convidado (sem conta) é o normal: usuario = null.
//
// O login de verdade mora num cookie que o JavaScript não lê. Então a store não tem como
// "olhar" se a pessoa está logada: ela pergunta para a API. Para o convidado não fazer um
// pedido à toa toda vez que abre o app, uma marca no localStorage lembra que alguém entrou
// aqui. A marca não é segredo e não abre nada: é só um "vale a pena perguntar".
import { defineStore } from 'pinia'
import { onScopeDispose, ref } from 'vue'

import * as api from '@/api/conta'

/** Chave no localStorage. */
export const CHAVE_CONTA = 'treinatecla.conta'

function temMarca(): boolean {
  try {
    return localStorage.getItem(CHAVE_CONTA) !== null
  } catch {
    return false
  }
}

function marcar(entrou: boolean) {
  try {
    if (entrou) localStorage.setItem(CHAVE_CONTA, 'sim')
    else localStorage.removeItem(CHAVE_CONTA)
  } catch {
    // Sem localStorage: o login vale até recarregar a página
  }
}

export const useContaStore = defineStore('conta', () => {
  const usuario = ref<api.Usuario | null>(null)
  /** Perguntando para a API quem está logado, ao abrir o app. */
  const conferindo = ref(false)

  /** Muda a cada entrar e sair: a resposta de uma pergunta antiga não vale mais. */
  let vez = 0

  /** Ao abrir o app: se alguém entrou neste navegador, continua logado. */
  async function continuar() {
    if (!temMarca()) return
    const minhaVez = ++vez
    conferindo.value = true
    try {
      const quem = await api.renovar()
      if (minhaVez !== vez) return
      usuario.value = quem
      if (!quem) marcar(false)
    } catch {
      // API fora do ar: a marca fica, e o app tenta de novo quando abrir. O treino funciona
      // do mesmo jeito, porque o progresso está neste navegador
    } finally {
      if (minhaVez === vez) conferindo.value = false
    }
  }

  function entrou(quem: api.Usuario) {
    vez++
    conferindo.value = false
    usuario.value = quem
    marcar(true)
  }

  function saiu() {
    vez++
    conferindo.value = false
    usuario.value = null
  }

  async function entrar(pedido: api.PedidoLogin) {
    entrou(await api.entrar(pedido))
  }

  /** Terminou a conta pelo link do e-mail: já entra. */
  async function concluirCadastro(pedido: api.PedidoContaNova) {
    entrou(await api.concluirCadastro(pedido))
  }

  /** Criou a senha nova pelo link do e-mail: já entra. */
  async function trocarSenha(pedido: api.PedidoNovaSenha) {
    entrou(await api.trocarSenha(pedido))
  }

  /**
   * Só diz que saiu depois que o servidor confirmou. Sem internet, o cookie continuaria
   * valendo, e fingir que saiu seria perigoso num computador compartilhado.
   */
  async function sair() {
    await api.sair()
    saiu()
    marcar(false)
  }

  // Entrou ou saiu em outra aba: esta acompanha
  function outraAba(evento: StorageEvent) {
    if (evento.key !== CHAVE_CONTA && evento.key !== null) return // null = limpou tudo
    if (temMarca()) void continuar()
    else saiu()
  }
  window.addEventListener('storage', outraAba)
  onScopeDispose(() => window.removeEventListener('storage', outraAba))

  return { usuario, conferindo, continuar, entrar, concluirCadastro, trocarSenha, sair }
})

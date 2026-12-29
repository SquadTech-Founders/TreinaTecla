// Quem está logado neste navegador. O convidado (sem conta) é o normal: usuario = null.
//
// O login de verdade mora num cookie que o JavaScript não lê. Então a store não tem como
// "olhar" se a pessoa está logada: ela pergunta para a API. Para o convidado não fazer um
// pedido à toa toda vez que abre o app, uma marca no localStorage lembra que alguém entrou
// aqui. A marca não é segredo e não abre nada: é só um "vale a pena perguntar".
//
// Quem entra passa a usar a gaveta de progresso da conta dele. Quem sai volta para a de quem está
// sem conta e, se a conta já tem tudo, não deixa cópia neste navegador (stores/progresso.ts).
import { defineStore } from 'pinia'
import { onScopeDispose, ref } from 'vue'

import * as api from '@/api/conta'
import { TokenVencido } from '@/api/progresso'
import { useProgressoStore } from './progresso'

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
  /** A última pergunta ficou sem resposta (API fora do ar): não dá para saber se está logado. */
  const semResposta = ref(false)

  const progresso = useProgressoStore()

  /**
   * O crachá que acompanha os pedidos de quem está logado. Vale 15 minutos e fica só aqui, na
   * memória: fora desta store ninguém vê, e um script malicioso não acha no localStorage.
   */
  let token: string | null = null

  /** Muda a cada entrar e sair: a resposta de uma pergunta antiga não vale mais. */
  let vez = 0
  let perguntando: Promise<void> | null = null

  /** Ao abrir o app: se alguém entrou neste navegador, continua logado. */
  async function continuar() {
    if (temMarca()) await renovar()
  }

  /** Troca o cookie por um token novo. Quem chama ao mesmo tempo espera a mesma resposta. */
  function renovar(): Promise<void> {
    perguntando ??= perguntar().finally(() => (perguntando = null))
    return perguntando
  }

  async function perguntar() {
    const minhaVez = ++vez
    conferindo.value = true
    try {
      const acesso = await api.renovar()
      if (minhaVez !== vez) return
      if (acesso) entrou(acesso)
      else {
        // O login venceu. O progresso continua na tela, e sobe quando a pessoa entrar de novo
        semLogin()
        marcar(false)
      }
    } catch {
      // API fora do ar: a marca fica, e o app tenta de novo depois. O treino funciona do mesmo
      // jeito, porque o progresso está neste navegador
      if (minhaVez === vez) semResposta.value = true
    } finally {
      if (minhaVez === vez) conferindo.value = false
    }
  }

  function entrou(acesso: api.Acesso) {
    semLogin()
    token = acesso.token
    // Antes de a tela saber que alguém entrou: ela já abre com o progresso certo
    progresso.trocarDono(acesso.usuario.id)
    usuario.value = acesso.usuario
    marcar(true)
  }

  function semLogin() {
    vez++
    token = null
    conferindo.value = false
    semResposta.value = false
    usuario.value = null
  }

  /**
   * Faz um pedido em nome de uma conta. O token dura pouco: se a API disser que venceu, pega outro
   * com o cookie e tenta mais uma vez.
   *
   * O cookie é do navegador inteiro. Se outra pessoa entrou em outra aba, o token novo é DELA, e o
   * pedido não pode ir: o progresso de um cairia na conta do outro.
   */
  async function comToken<T>(deQuem: number, pedir: (token: string) => Promise<T>): Promise<T> {
    if (token !== null && usuario.value?.id === deQuem) {
      try {
        return await pedir(token)
      } catch (erro) {
        if (!(erro instanceof TokenVencido)) throw erro
      }
    }
    await renovar()
    if (token === null || usuario.value?.id !== deQuem) throw new TokenVencido()
    return pedir(token)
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

  async function mudarNome(nome: string) {
    const { id } = quemEstaLogado()
    const comNomeNovo = await comToken(id, (token) => api.mudarNome(token, nome))
    // Pode ter saído, ou entrado em outra conta, enquanto o pedido viajava
    if (usuario.value?.id === id) usuario.value = comNomeNovo
  }

  /** Os outros computadores saem da conta. Este continua, com um login novo. */
  async function mudarSenha(pedido: api.PedidoMudarSenha) {
    entrou(await comToken(quemEstaLogado().id, (token) => api.mudarSenha(token, pedido)))
  }

  function quemEstaLogado(): api.Usuario {
    if (!usuario.value) throw new TokenVencido()
    return usuario.value
  }

  /**
   * Só diz que saiu depois que o servidor confirmou. Sem internet, o cookie continuaria
   * valendo, e fingir que saiu seria perigoso num computador compartilhado.
   */
  async function sair() {
    await api.sair()
    semLogin()
    marcar(false)
    progresso.sairDaConta()
  }

  /**
   * Exclui a conta de vez. Primeiro no servidor: se ele não confirmar, lança o erro e nada muda aqui.
   * Depois, a cópia deste navegador também sai, mesmo com treino que ainda não tinha subido.
   */
  async function excluir(senha: string) {
    const { id } = quemEstaLogado()
    await comToken(id, (token) => api.excluirConta(token, senha))
    if (usuario.value?.id === id) {
      semLogin()
      marcar(false)
    }
    progresso.esquecerConta(id)
  }

  /** O login venceu, e a pessoa não vai entrar de novo: tira a cópia da conta deste navegador. */
  function tirarDaqui() {
    if (usuario.value || progresso.dono === null) return
    progresso.esquecerConta(progresso.dono)
  }

  // Entrou ou saiu em outra aba: esta acompanha. A gaveta quem troca é a stores/progresso.ts
  function outraAba(evento: StorageEvent) {
    if (evento.key !== CHAVE_CONTA && evento.key !== null) return // null = limpou tudo
    if (temMarca()) void continuar()
    else semLogin()
  }
  window.addEventListener('storage', outraAba)
  onScopeDispose(() => window.removeEventListener('storage', outraAba))

  return {
    usuario,
    conferindo,
    semResposta,
    continuar,
    entrar,
    concluirCadastro,
    trocarSenha,
    mudarNome,
    mudarSenha,
    sair,
    excluir,
    tirarDaqui,
    comToken,
  }
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, recusa, semInternet, usarLoginDeMentira } from '@/__tests__/apiDaConta'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_CONTA, useContaStore } from '../conta'

const LOGIN = { email: 'ana@teste.com', senha: 'o gato comeu', continuarConectado: true }
const BIA = { nome: 'Bia', email: 'bia@teste.com' }
const semLogin = () => new Response(null, { status: 401 })
const saiu = () => new Response(null, { status: 204 })

/** Outra aba mexeu no localStorage: o navegador avisa esta. */
function avisoDeOutraAba(key: string | null = CHAVE_CONTA) {
  window.dispatchEvent(new StorageEvent('storage', { key }))
}

let store: ReturnType<typeof useContaStore>

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  store = useContaStore()
})
afterEach(() => {
  store.$dispose()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('store conta', () => {
  it('o convidado abre o app sem nenhum pedido para a API', async () => {
    const pedidos = usarLoginDeMentira({})
    await store.continuar()
    expect(store.usuario).toBeNull()
    expect(pedidos).toEqual([])
  })

  it('entrou, fechou e abriu o navegador: continua logado', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA), refresh: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    expect(store.usuario).toEqual(ANA)

    setActivePinia(createPinia()) // o app abrindo de novo: a memória some, o localStorage fica
    const outroDia = useContaStore()
    expect(outroDia.usuario).toBeNull()
    await outroDia.continuar()
    expect(outroDia.usuario).toEqual(ANA)
    outroDia.$dispose()
  })

  it('terminar a conta pelo link do e-mail também já entra', async () => {
    usarLoginDeMentira({ 'cadastro/concluir': () => acessoDe(ANA, 201) })
    await store.concluirCadastro({ codigo: 'abc', nome: 'Ana', ...LOGIN })
    expect(store.usuario).toEqual(ANA)
    expect({ ...localStorage }).toEqual({ [CHAVE_CONTA]: 'sim' })
  })

  it('trocar a senha pelo link do e-mail também já entra', async () => {
    usarLoginDeMentira({ 'senha/trocar': () => acessoDe(ANA) })
    await store.trocarSenha({ codigo: 'abc', senha: 'o gato comeu' })
    expect(store.usuario).toEqual(ANA)
    expect({ ...localStorage }).toEqual({ [CHAVE_CONTA]: 'sim' })
  })

  it('no navegador fica só uma marca: nem senha, nem token, nem e-mail', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    expect({ ...localStorage }).toEqual({ [CHAVE_CONTA]: 'sim' })
    expect(sessionStorage).toHaveLength(0)
  })

  it('senha errada: continua convidado', async () => {
    usarLoginDeMentira({ login: () => recusa(401, 'E-mail ou senha não batem.') })
    await expect(store.entrar(LOGIN)).rejects.toThrow('E-mail ou senha não batem.')
    expect(store.usuario).toBeNull()
    expect(localStorage.getItem(CHAVE_CONTA)).toBeNull()
  })

  it('o login venceu: vira convidado e não pergunta de novo na próxima vez', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    const pedidos = usarLoginDeMentira({ refresh: semLogin })
    await store.continuar()
    expect(store.usuario).toBeNull()
    await store.continuar()
    expect(pedidos).toHaveLength(1)
  })

  it('API fora do ar ao abrir: o app segue, e pergunta de novo na próxima vez', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    usarLoginDeMentira({ refresh: semInternet })
    await store.continuar()
    expect(store.usuario).toBeNull()
    expect(store.conferindo).toBe(false)

    usarLoginDeMentira({ refresh: () => acessoDe(ANA) })
    await store.continuar()
    expect(store.usuario).toEqual(ANA)
  })

  it('sair: só depois que o servidor confirma', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA), logout: semInternet })
    await store.entrar(LOGIN)
    await expect(store.sair()).rejects.toThrow('Não deu pra falar com o servidor')
    expect(store.usuario).toEqual(ANA)

    usarLoginDeMentira({ logout: saiu })
    await store.sair()
    expect(store.usuario).toBeNull()
    expect(localStorage.getItem(CHAVE_CONTA)).toBeNull()
  })

  it('entrou enquanto o app ainda conferia o login antigo: vale quem acabou de entrar', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    let responder: (resposta: Response) => void = () => {}
    usarLoginDeMentira({
      refresh: () => new Promise<Response>((resolve) => (responder = resolve)),
      login: () => acessoDe(BIA),
    })
    const conferindo = store.continuar()
    expect(store.conferindo).toBe(true)
    await store.entrar(LOGIN)
    responder(semLogin())
    await conferindo
    expect(store.usuario).toEqual(BIA)
    expect(store.conferindo).toBe(false)
    expect(localStorage.getItem(CHAVE_CONTA)).not.toBeNull()
  })

  it('navegador que bloqueia o localStorage: entrar funciona', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    expect(store.usuario).toEqual(ANA)
  })
})

describe('duas abas', () => {
  it('saiu na outra aba: esta sai junto, sem pedido', async () => {
    const pedidos = usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    localStorage.removeItem(CHAVE_CONTA)
    avisoDeOutraAba()
    expect(store.usuario).toBeNull()
    expect(pedidos).toHaveLength(1)
  })

  it('entrou na outra aba: esta entra junto', async () => {
    usarLoginDeMentira({ refresh: () => acessoDe(ANA) })
    localStorage.setItem(CHAVE_CONTA, 'sim')
    avisoDeOutraAba()
    await flushPromises()
    expect(store.usuario).toEqual(ANA)
  })

  it('outra chave mudou (o progresso, por exemplo): nada acontece aqui', async () => {
    const pedidos = usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    avisoDeOutraAba('treinatecla.progresso')
    await flushPromises()
    expect(store.usuario).toEqual(ANA)
    expect(pedidos).toHaveLength(1)
  })

  it('limpou os dados do navegador: sai', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    localStorage.clear()
    avisoDeOutraAba(null)
    expect(store.usuario).toBeNull()
  })
})

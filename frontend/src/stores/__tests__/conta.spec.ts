import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, BIA, recusa, semInternet, usarLoginDeMentira } from '@/__tests__/apiDaConta'
import { TokenVencido } from '@/api/progresso'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_CONTA, useContaStore } from '../conta'
import { CHAVE_DONO, useProgressoStore } from '../progresso'
import { progressoSalvo, salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'

const LOGIN = { email: 'ana@teste.com', senha: 'o gato comeu', continuarConectado: true }
/** Que alguém entrou aqui, e de qual conta é o progresso (só o número). */
const SO_AS_MARCAS = { [CHAVE_CONTA]: 'sim', [CHAVE_DONO]: '7' }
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
    await store.concluirCadastro({
      codigo: 'abc',
      nome: 'Ana',
      ...LOGIN,
      termosVersao: '2026-12-29',
    })
    expect(store.usuario).toEqual(ANA)
    expect({ ...localStorage }).toEqual(SO_AS_MARCAS)
  })

  it('trocar a senha pelo link do e-mail também já entra', async () => {
    usarLoginDeMentira({ 'senha/trocar': () => acessoDe(ANA) })
    await store.trocarSenha({ codigo: 'abc', senha: 'o gato comeu' })
    expect(store.usuario).toEqual(ANA)
    expect({ ...localStorage }).toEqual(SO_AS_MARCAS)
  })

  it('no navegador ficam só as marcas: nem senha, nem token, nem nome, nem e-mail', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    expect({ ...localStorage }).toEqual(SO_AS_MARCAS)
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

describe('o progresso de cada um', () => {
  it('entrar abre a gaveta da conta, e sair volta para a de quem está sem conta', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA), logout: saiu })
    await store.entrar(LOGIN)
    expect(useProgressoStore().dono).toBe(ANA.id)
    await store.sair()
    expect(useProgressoStore().dono).toBeNull()
  })

  it('o login venceu sozinho: a gaveta continua aberta', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA), refresh: semLogin })
    await store.entrar(LOGIN)
    await store.continuar()
    expect(store.usuario).toBeNull()
    expect(useProgressoStore().dono).toBe(ANA.id)
  })

  it('a outra aba descobriu que o login venceu: esta também não troca de gaveta', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    localStorage.removeItem(CHAVE_CONTA)
    avisoDeOutraAba()
    expect(store.usuario).toBeNull()
    expect(useProgressoStore().dono).toBe(ANA.id)
  })
})

describe('comToken', () => {
  it('o token de quem entrou acompanha o pedido, e fora da store ninguém vê ele', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    expect(await store.comToken(ANA.id, async (token) => token)).toBe('token-de-teste')
    expect(JSON.stringify(store.$state)).not.toContain('token-de-teste')
  })

  it('erro que não é do token não gasta outro login', async () => {
    const pedidos = usarLoginDeMentira({ login: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    const pedir = vi.fn<() => Promise<void>>().mockRejectedValue(new Error('500'))
    await expect(store.comToken(ANA.id, pedir)).rejects.toThrow('500')
    expect(pedir).toHaveBeenCalledOnce()
    expect(pedidos).toHaveLength(1)
  })

  it('venceu até o token novo: desiste, em vez de tentar para sempre', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA), refresh: () => acessoDe(ANA) })
    await store.entrar(LOGIN)
    const pedir = vi.fn<() => Promise<void>>().mockRejectedValue(new TokenVencido())
    await expect(store.comToken(ANA.id, pedir)).rejects.toBeInstanceOf(TokenVencido)
    expect(pedir).toHaveBeenCalledTimes(2)
  })

  it('o pedido é de uma conta e o login é de outra: não vai', async () => {
    usarLoginDeMentira({ login: () => acessoDe(BIA), refresh: () => acessoDe(BIA) })
    await store.entrar(LOGIN)
    const pedir = vi.fn<() => Promise<void>>()
    await expect(store.comToken(ANA.id, pedir)).rejects.toBeInstanceOf(TokenVencido)
    expect(pedir).not.toHaveBeenCalled()
  })
})

describe('store conta: mudar o nome e a senha (H34)', () => {
  const SENHAS = { senhaAtual: 'o gato comeu', senha: 'a gata bebeu' }
  const comNome = (nome: string) => new Response(JSON.stringify({ ...ANA, nome }))
  const tokens = () =>
    vi.mocked(fetch).mock.calls.map(([, o]) => new Headers(o?.headers).get('Authorization'))

  it('o nome novo aparece na hora', async () => {
    usarLoginDeMentira({ login: () => acessoDe(ANA), '/api/me': () => comNome('Ana Clara') })
    await store.entrar(LOGIN)
    await store.mudarNome('Ana Clara')
    expect(store.usuario).toEqual({ ...ANA, nome: 'Ana Clara' })
  })

  it('a pessoa saiu enquanto o nome mudava: ela não volta para a tela', async () => {
    let responder: (resposta: Response) => void = () => {}
    usarLoginDeMentira({
      login: () => acessoDe(ANA),
      logout: saiu,
      '/api/me': () => new Promise((resolve) => (responder = resolve)),
    })
    await store.entrar(LOGIN)
    const mudando = store.mudarNome('Ana Clara')
    await flushPromises()
    await store.sair()
    responder(comNome('Ana Clara'))
    await mudando
    expect(store.usuario).toBeNull()
  })

  it('a senha nova derruba o token antigo: daqui em diante, vale o que veio na resposta', async () => {
    usarLoginDeMentira({
      login: () => acessoDe(ANA),
      'senha/mudar': () =>
        new Response(JSON.stringify({ token: 'token-novo', expiraEmSegundos: 900, usuario: ANA })),
      '/api/me': () => comNome('Ana'),
    })
    await store.entrar(LOGIN)
    useProgressoStore().concluirModulo0()
    await store.mudarSenha(SENHAS)
    expect(store.usuario).toEqual(ANA)
    expect(useProgressoStore().modulo0Concluido).toBe(true) // o progresso fica intacto
    await store.mudarNome('Ana')
    expect(tokens()).toEqual([null, 'Bearer token-de-teste', 'Bearer token-novo'])
  })

  it('sem ninguém logado, não manda nada', async () => {
    const pedidos = usarLoginDeMentira({})
    await expect(store.mudarNome('Ana')).rejects.toBeInstanceOf(TokenVencido)
    await expect(store.mudarSenha(SENHAS)).rejects.toBeInstanceOf(TokenVencido)
    expect(pedidos).toEqual([])
  })
})

describe('store conta: excluir a conta (H29)', () => {
  /** A Ana logada, com um treino que ainda não subiu, e outro de quem está sem conta. */
  async function anaLogada(respostas: Parameters<typeof usarLoginDeMentira>[0]) {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], mudancas: 5, enviadas: 0 }, ANA.id)
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const pedidos = usarLoginDeMentira({ login: () => acessoDe(ANA), ...respostas })
    await store.entrar(LOGIN)
    return pedidos
  }

  it('critério da H29: some a conta e a cópia dela, até o que faltava subir. O de quem está sem conta fica', async () => {
    const pedidos = await anaLogada({ '/api/me/excluir': saiu })
    await store.excluir('o gato comeu')
    expect(pedidos[pedidos.length - 1]).toEqual({
      endereco: '/api/me/excluir',
      corpo: { senha: 'o gato comeu' },
    })
    expect(store.usuario).toBeNull()
    expect(useProgressoStore().dono).toBeNull()
    expect(Object.keys(localStorage)).toEqual(['treinatecla.progresso'])
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
  })

  it.each([
    [
      'senha errada',
      () => recusa(400, 'Confere.', { senha: 'Essa não é a sua senha.' }),
      'Confere.',
    ],
    ['sem internet', semInternet, 'Não deu pra falar com o servidor'],
  ])('%s: nada é apagado, e a pessoa continua logada', async (_, resposta, frase) => {
    await anaLogada({ '/api/me/excluir': resposta })
    await expect(store.excluir('chute')).rejects.toThrow(frase)
    expect(store.usuario).toEqual(ANA)
    expect(localStorage.getItem(CHAVE_CONTA)).toBe('sim')
    expect(progressoSalvo(ANA.id)?.sessoes).toHaveLength(1)
  })

  it('outra pessoa entrou enquanto o pedido viajava: ela continua logada, e só a cópia da Ana sai', async () => {
    let responder: (resposta: Response) => void = () => {}
    let quem = ANA
    await anaLogada({
      login: () => acessoDe(quem),
      '/api/me/excluir': () => new Promise<Response>((resolve) => (responder = resolve)),
    })
    const excluindo = store.excluir('o gato comeu')
    await flushPromises()
    quem = BIA
    await store.entrar(LOGIN)
    responder(saiu())
    await excluindo
    expect(store.usuario).toEqual(BIA)
    expect(useProgressoStore().dono).toBe(BIA.id)
    expect(localStorage.getItem(CHAVE_CONTA)).toBe('sim')
    expect(progressoSalvo(ANA.id)).toBeNull()
  })

  it('o token venceu: pega outro com o cookie e tenta de novo, com o token no cabeçalho', async () => {
    let vez = 0
    await anaLogada({
      refresh: () => acessoDe(ANA),
      '/api/me/excluir': () => (++vez === 1 ? semLogin() : saiu()),
    })
    await store.excluir('o gato comeu')
    expect(vez).toBe(2)
    const [, opcoes] = vi.mocked(fetch).mock.lastCall!
    expect(new Headers(opcoes?.headers).get('Authorization')).toBe('Bearer token-de-teste')
    expect(store.usuario).toBeNull()
  })

  it('tirar daqui: só com o login vencido, e leva a cópia inteira', async () => {
    await anaLogada({ refresh: semLogin })
    store.tirarDaqui() // logada: o caminho é Sair ou Excluir
    expect(progressoSalvo(ANA.id)).not.toBeNull()

    await store.comToken(BIA.id, async () => {}).catch(() => {}) // o cookie não vale mais
    expect(store.usuario).toBeNull()
    store.tirarDaqui()
    expect(useProgressoStore().dono).toBeNull()
    expect(progressoSalvo(ANA.id)).toBeNull()
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
    store.tirarDaqui() // sem conta: não há o que tirar
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
  })
})

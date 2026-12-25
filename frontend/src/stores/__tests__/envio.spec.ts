import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, BIA, semInternet } from '@/__tests__/apiDaConta'
import { salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import type { ProgressoParaEnviar } from '@/api/progresso'
import { CTX, digitar } from '@/motor/__tests__/dados'
import { novoCodigo } from '@/progresso/formato'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_CONTA, useContaStore } from '../conta'
import { ESPERAS_MS, useEnvioStore } from '../envio'
import { useProgressoStore } from '../progresso'

const LOGIN = { email: ANA.email, senha: 'o gato comeu', continuarConectado: true }
const semLogin = () => new Response(null, { status: 401 })

/** O que a conta de cada token já tem: código da sessão → quantas vezes chegou. */
let noServidor: Record<string, Map<string, number>>
/** O que /api/progresso responde. Troque no meio do teste. */
let aoGuardar: (token: string) => Response | Promise<Response>
/** O que /api/auth/refresh responde. */
let aoRenovar: () => Response | Promise<Response>
let pedidos: string[]

const acesso = (usuario: typeof ANA, token: string) =>
  new Response(JSON.stringify({ token, expiraEmSegundos: 900, usuario }))

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  setActivePinia(createPinia())
  noServidor = {}
  aoGuardar = () => new Response(null, { status: 204 })
  aoRenovar = () => acesso(ANA, 'token-da-ana')
  pedidos = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (url, opcoes) => {
      const endereco = String(url).replace('/api/', '')
      pedidos.push(endereco)
      if (endereco === 'auth/login') return acesso(ANA, 'token-da-ana')
      if (endereco === 'auth/logout') return new Response(null, { status: 204 })
      if (endereco === 'auth/refresh') return aoRenovar()
      if (endereco !== 'progresso') throw new Error(`Pedido inesperado: ${endereco}`)
      const token = new Headers(opcoes?.headers).get('Authorization')!.replace('Bearer ', '')
      const resposta = await aoGuardar(token)
      if (resposta.status === 204) {
        const conta = (noServidor[token] ??= new Map())
        const { sessoes } = JSON.parse(String(opcoes?.body)) as ProgressoParaEnviar
        for (const { codigo } of sessoes) conta.set(codigo, (conta.get(codigo) ?? 0) + 1)
      }
      return resposta
    }),
  )
})
afterEach(() => {
  useEnvioStore().$dispose()
  useContaStore().$dispose()
  useProgressoStore().$dispose()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function treinar() {
  useProgressoStore().salvarSessao(CTX, digitar('asdf fdsa sad'), { tipo: 'treino', nivelAjuda: 1 })
}

const envios = () => pedidos.filter((endereco) => endereco === 'progresso').length

/** Quantas sessões a conta tem. */
const guardadas = (token = 'token-da-ana') => noServidor[token]?.size ?? 0

async function entrar() {
  await useContaStore().entrar(LOGIN)
  await flushPromises()
}

describe('store do envio: quem tem conta', () => {
  it('sem conta, nada sai do navegador', async () => {
    const envio = useEnvioStore()
    treinar()
    await flushPromises()
    expect(envio.situacao).toBe('sem-conta')
    expect(pedidos).toEqual([])
  })

  it('terminou a sessão: ela vai para a conta na hora', async () => {
    const envio = useEnvioStore()
    await entrar()
    expect(envio.situacao).toBe('em-dia')
    expect(envios()).toBe(0) // conta nova, sem nada feito: não há o que mandar

    treinar()
    expect(envio.situacao).toBe('enviando')
    await flushPromises()
    expect(guardadas()).toBe(1)
    expect(envio.situacao).toBe('em-dia')
    expect(useProgressoStore().faltaEnviar).toBe(false)
  })

  it('critério da H19: o que foi feito sem conta sobe quando a pessoa diz que é dela', async () => {
    useEnvioStore()
    treinar()
    treinar()
    await entrar()
    expect(envios()).toBe(0) // só depois da resposta
    useProgressoStore().levarParaConta(CTX)
    await flushPromises()
    expect(guardadas()).toBe(2)
  })

  it('muitas sessões: vai lote por lote, até acabar', async () => {
    const sessoes = Array.from({ length: 120 }, (_, i) => ({
      ...TESTE_REPROVADO,
      codigo: novoCodigo(),
      mudanca: i + 1,
    }))
    salvarProgresso({ sessoes }, ANA.id)
    useEnvioStore()
    await entrar()
    expect(envios()).toBe(3)
    expect(guardadas()).toBe(120)
  })

  it('terminou outra sessão com o pedido no caminho: ela vai logo em seguida', async () => {
    useEnvioStore()
    await entrar()
    let responder: (resposta: Response) => void = () => {}
    aoGuardar = () => new Promise((resolve) => (responder = resolve))
    treinar()
    await flushPromises()
    aoGuardar = () => new Response(null, { status: 204 })
    treinar()
    await flushPromises()
    expect(envios()).toBe(1) // um pedido por vez
    responder(new Response(null, { status: 204 }))
    await flushPromises()
    expect(envios()).toBe(2)
    expect([...noServidor['token-da-ana']!.values()]).toEqual([1, 1])
  })
})

describe('store do envio: quando não dá', () => {
  it('sem internet: o treino espera, e sobe sozinho, tentando cada vez com mais calma', async () => {
    const envio = useEnvioStore()
    await entrar()
    aoGuardar = semInternet
    treinar()
    await flushPromises()
    expect(envio.situacao).toBe('sem-servidor')
    expect(useProgressoStore().treinosEsperando).toBe(1)

    for (const [i, espera] of [...ESPERAS_MS, ESPERAS_MS[3]].entries()) {
      await vi.advanceTimersByTimeAsync(espera - 1)
      expect(envios()).toBe(i + 1)
      await vi.advanceTimersByTimeAsync(1)
      expect(envios()).toBe(i + 2)
    }

    aoGuardar = () => new Response(null, { status: 204 })
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[3])
    expect(envio.situacao).toBe('em-dia')
    expect(guardadas()).toBe(1)
    const total = envios()
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[3] * 3)
    expect(envios()).toBe(total) // deu certo: parou de tentar

    // Caiu outra vez, bem depois: a conta das esperas recomeça
    aoGuardar = semInternet
    treinar()
    await flushPromises()
    aoGuardar = () => new Response(null, { status: 204 })
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[0])
    expect(guardadas()).toBe(2)
  })

  it('a internet voltou: não espera o relógio', async () => {
    const envio = useEnvioStore()
    await entrar()
    aoGuardar = semInternet
    treinar()
    await flushPromises()
    aoGuardar = () => new Response(null, { status: 204 })
    window.dispatchEvent(new Event('online'))
    await flushPromises()
    expect(envio.situacao).toBe('em-dia')
    expect(guardadas()).toBe(1)
  })

  it('a resposta se perdeu no caminho: manda a mesma sessão de novo, com o mesmo código', async () => {
    useEnvioStore()
    await entrar()
    const codigos: string[] = []
    const guardou = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation(async (url, opcoes) => {
      const resposta = await guardou(url, opcoes)
      if (String(url) === '/api/progresso') {
        const { sessoes } = JSON.parse(String(opcoes?.body)) as ProgressoParaEnviar
        codigos.push(...sessoes.map((sessao) => sessao.codigo))
        if (codigos.length === 1) semInternet() // o servidor guardou, mas ninguém soube
      }
      return resposta
    })
    treinar()
    await flushPromises()
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[0])
    expect(codigos).toHaveLength(2)
    expect(codigos[0]).toBe(codigos[1])
    expect(guardadas()).toBe(1)
  })

  it('o token venceu: pega outro com o cookie, e a pessoa nem percebe', async () => {
    const envio = useEnvioStore()
    await entrar()
    aoGuardar = (token) => new Response(null, { status: token === 'token-novo' ? 204 : 401 })
    aoRenovar = () => acesso(ANA, 'token-novo')
    treinar()
    await flushPromises()
    expect(guardadas('token-novo')).toBe(1)
    expect(envio.situacao).toBe('em-dia')
  })

  it('o login venceu: o progresso continua na tela, e sobe quando a pessoa entrar de novo', async () => {
    const envio = useEnvioStore()
    await entrar()
    aoGuardar = semLogin
    aoRenovar = semLogin
    treinar()
    await flushPromises()
    expect(envio.situacao).toBe('login-venceu')
    expect(useContaStore().usuario).toBeNull()
    expect(useProgressoStore().sessoes).toHaveLength(1)

    const antes = pedidos.length
    treinar()
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[3] * 2)
    expect(pedidos).toHaveLength(antes) // sem login, não fica batendo na API à toa

    aoGuardar = () => new Response(null, { status: 204 })
    await entrar()
    expect(guardadas()).toBe(2)
    expect(envio.situacao).toBe('em-dia')
  })

  it('outra pessoa entrou em outra aba: o progresso da Ana nunca vai para a conta da Bia', async () => {
    useEnvioStore()
    await entrar()
    // O cookie do navegador agora é da Bia, e o token da Ana venceu
    aoGuardar = (token) => new Response(null, { status: token === 'token-da-bia' ? 204 : 401 })
    aoRenovar = () => acesso(BIA, 'token-da-bia')
    treinar()
    await flushPromises()
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[0])
    expect(guardadas('token-da-bia')).toBe(0)
    expect(useContaStore().usuario).toEqual(BIA)
    expect(useProgressoStore().sessoes).toHaveLength(0)
    useProgressoStore().trocarDono(ANA.id)
    expect(useProgressoStore().treinosEsperando).toBe(1) // o da Ana continua esperando por ela
  })

  it('o servidor recusou: tenta de novo mais tarde, sem travar o app', async () => {
    const envio = useEnvioStore()
    await entrar()
    aoGuardar = () => new Response('{}', { status: 400 })
    treinar()
    await flushPromises()
    expect(envio.situacao).toBe('sem-servidor')
    expect(envios()).toBe(1)
  })
})

describe('store do envio: ao abrir o app', () => {
  it('ficou coisa para mandar da última vez: manda assim que o login é confirmado', async () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] }, ANA.id)
    localStorage.setItem(CHAVE_CONTA, 'sim')
    useProgressoStore().trocarDono(ANA.id)
    void useContaStore().continuar()
    const envio = useEnvioStore()
    expect(envio.situacao).toBe('enviando')
    await flushPromises()
    expect(pedidos).toEqual(['auth/refresh', 'progresso']) // um refresh só, dividido pelos dois
    expect(envio.situacao).toBe('em-dia')
  })

  it('API fora do ar: insiste até saber quem está logado, mesmo sem nada para mandar', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    useProgressoStore().trocarDono(ANA.id)
    aoRenovar = semInternet
    void useContaStore().continuar()
    const envio = useEnvioStore()
    await flushPromises()
    expect(envio.situacao).toBe('sem-servidor')

    aoRenovar = () => acessoDe(ANA)
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[0])
    expect(useContaStore().usuario).toEqual(ANA)
    expect(envio.situacao).toBe('em-dia')
  })
})

describe('store do envio: quem já estava logado antes de o progresso ir para a conta (H18)', () => {
  it('a API estava fora ao abrir: descobre quem é assim que ela volta', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim') // logado, mas o navegador não sabe de qual conta
    aoRenovar = semInternet
    useEnvioStore()
    void useContaStore().continuar()
    await flushPromises()
    expect(useProgressoStore().dono).toBeNull()

    aoRenovar = () => acessoDe(ANA)
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[0])
    expect(useProgressoStore().dono).toBe(ANA.id)
  })
})

describe('store do envio: sair da conta', () => {
  it('saiu: some da tela, e o que faltava mandar fica na gaveta da conta', async () => {
    const envio = useEnvioStore()
    await entrar()
    aoGuardar = semInternet
    treinar()
    await flushPromises()
    await useContaStore().sair()
    expect(envio.situacao).toBe('sem-conta')
    expect(useProgressoStore().sessoes).toHaveLength(0)

    aoGuardar = () => new Response(null, { status: 204 })
    await entrar()
    expect(guardadas()).toBe(1)
  })
})

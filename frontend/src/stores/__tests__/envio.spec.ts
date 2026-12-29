import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, BIA, semInternet } from '@/__tests__/apiDaConta'
import { ContaDeMentira } from '@/__tests__/contaDeMentira'
import { salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import type { ProgressoDaApi } from '@/api/progresso'
import { teclasAte, type EstadoAluno } from '@/motor'
import { comSemente, CTX, digitar, ETAPAS } from '@/motor/__tests__/dados'
import { novoCodigo } from '@/progresso/formato'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_CONTA, useContaStore } from '../conta'
import { ESPERAS_MS, INTERVALO_BUSCA_MS, useEnvioStore } from '../envio'
import { useProgressoStore } from '../progresso'

const LOGIN = { email: ANA.email, senha: 'o gato comeu', continuarConectado: true }
const semLogin = () => new Response(null, { status: 401 })

/** A conta de cada token. */
let noServidor: Record<string, ContaDeMentira>
/** O que o POST /api/progresso responde. Troque no meio do teste. */
let aoGuardar: (token: string) => Response | Promise<Response>
/** O que o GET /api/progresso responde. 200 = tudo o que a conta do token tem. */
let aoBuscar: (token: string) => Response | Promise<Response>
/** O que o DELETE /api/progresso responde. 200 = apagou. */
let aoApagar: () => Response | Promise<Response>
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
  aoBuscar = () => new Response()
  aoApagar = () => new Response()
  aoRenovar = () => acesso(ANA, 'token-da-ana')
  pedidos = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (url, opcoes) => {
      const busca = String(url) === '/api/progresso' && !opcoes?.method
      const metodo = busca ? 'GET ' : opcoes?.method === 'DELETE' ? 'DELETE ' : ''
      const endereco = String(url).replace('/api/', metodo)
      pedidos.push(endereco)
      if (endereco === 'etapas') return new Response(JSON.stringify(ETAPAS))
      if (endereco === 'auth/login') return acesso(ANA, 'token-da-ana')
      if (endereco === 'auth/logout') return new Response(null, { status: 204 })
      if (endereco === 'auth/refresh') return aoRenovar()
      if (!endereco.endsWith('progresso')) throw new Error(`Pedido inesperado: ${endereco}`)
      const token = new Headers(opcoes?.headers).get('Authorization')!.replace('Bearer ', '')
      const daConta = (noServidor[token] ??= new ContaDeMentira())
      if (busca) {
        const tudo = JSON.stringify(daConta.tudo()) // a foto do instante em que o pedido chegou
        const resposta = await aoBuscar(token)
        return resposta.ok ? new Response(tudo) : resposta
      }
      if (opcoes?.method === 'DELETE') {
        const resposta = await aoApagar()
        if (!resposta.ok) return resposta
        return new Response(JSON.stringify({ recomecos: daConta.apagar() }))
      }
      const resposta = await aoGuardar(token)
      if (!resposta.ok) return resposta
      const chega = JSON.parse(String(opcoes?.body)) as ProgressoDaApi
      if (chega.recomecos !== daConta.recomecos) return new Response('{}', { status: 409 })
      daConta.juntar(chega)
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
const buscas = () => pedidos.filter((endereco) => endereco === 'GET progresso').length

/** Quantas sessões a conta tem. */
const guardadas = (token = 'token-da-ana') => noServidor[token]?.vezes.size ?? 0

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
    expect([...noServidor['token-da-ana']!.vezes.values()]).toEqual([1, 1])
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
      if (opcoes?.method === 'POST' && String(url) === '/api/progresso') {
        const { sessoes } = JSON.parse(String(opcoes?.body)) as ProgressoDaApi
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
    expect(envio.situacao).toBe('buscando')
    await flushPromises()
    // Um refresh só, dividido por todos. E primeiro manda, para só depois buscar
    expect(pedidos).toEqual(['auth/refresh', 'progresso', 'GET progresso', 'etapas'])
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

// ---------------------------------------------------------------------------
// H20: dois computadores na mesma conta
// ---------------------------------------------------------------------------

/** O localStorage de cada computador. */
let computadores: Record<string, [string, string][]>
let noColo: string
beforeEach(() => {
  computadores = {}
  noColo = 'casa'
})

function fecharApp() {
  useEnvioStore().$dispose()
  useContaStore().$dispose()
  useProgressoStore().$dispose()
}

/** Fecha o app neste computador e abre no outro, com o que ele tinha guardado. */
async function irPara(computador: string) {
  fecharApp()
  computadores[noColo] = Object.entries({ ...localStorage })
  localStorage.clear()
  noColo = computador
  for (const [chave, valor] of computadores[computador] ?? []) localStorage.setItem(chave, valor)
  await abrirApp()
}

async function abrirApp() {
  setActivePinia(createPinia())
  useEnvioStore()
  void useContaStore().continuar()
  await flushPromises()
}

/** O progresso que a pessoa vê, sem o que é só deste navegador, com as casas do banco. */
function retrato() {
  const { papoRetoVisto, modulo0Concluido, aulas, aluno, sessoes, missoes } = useProgressoStore()
  const comCasasDoBanco = (estado: EstadoAluno) =>
    Object.fromEntries(
      Object.entries(estado.unidades)
        .map(([unidade, { precisao, tempoMs, ...resto }]) => [
          unidade,
          { ...resto, precisao: precisao.toFixed(5), tempoMs: tempoMs?.toFixed(1) },
        ])
        .sort(),
    )
  return {
    comeco: { papoRetoVisto, modulo0Concluido },
    missoes,
    aulas,
    etapaAtual: aluno.etapaAtual,
    etapas: aluno.etapas,
    unidades: comCasasDoBanco(aluno),
    sessoes: sessoes.map(({ mudanca: _m, porUnidade: _p, ...sessao }) => sessao),
  }
}

/** Uma sessão no módulo em que a pessoa está, com todas as teclas dele, sem errar. */
function praticar(tipo: 'treino' | 'teste', vezes = 40) {
  const progresso = useProgressoStore()
  vi.setSystemTime(Date.now() + 300_000) // cada uma leva uns minutos
  const texto = `${teclasAte(CTX, progresso.aluno.etapaAtual).join('')} `.repeat(vezes)
  return progresso.salvarSessao(CTX, digitar(texto), { tipo, nivelAjuda: 3 })
}

describe('store do envio: o mesmo progresso em outro computador (H20)', () => {
  it('critério da H20: treinou em casa, entrou no trabalho, e tá tudo lá', async () => {
    useEnvioStore()
    await entrar()
    const progresso = useProgressoStore()
    progresso.marcarPapoReto()
    progresso.concluirModulo0()
    progresso.salvarParteDaAula('asdf', 9, true)
    progresso.responderMissao('2026-12-03', 'vida-real', 'todos')
    praticar('treino')
    praticar('teste')
    praticar('teste')
    await flushPromises()
    const deCasa = retrato()
    expect(deCasa.etapaAtual).toBe(1)

    await irPara('trabalho')
    expect(useProgressoStore().sessoes).toHaveLength(0)
    await entrar()
    expect(retrato()).toEqual(deCasa)
    expect(useEnvioStore().chegaram).toBe(3)
    expect(useEnvioStore().situacao).toBe('em-dia')
    expect(useProgressoStore().faltaEnviar).toBe(false) // o que chegou não volta para a API

    // E o que ela faz no trabalho aparece em casa
    praticar('treino')
    await flushPromises()
    const doTrabalho = retrato()
    await irPara('casa')
    expect(retrato()).toEqual(doTrabalho)
    expect(useEnvioStore().chegaram).toBe(1)
  })

  it('a conta tem o progresso de cada um: a Bia não recebe o da Ana', async () => {
    useEnvioStore()
    await entrar()
    praticar('treino')
    await flushPromises()

    await irPara('trabalho')
    aoRenovar = () => acesso(BIA, 'token-da-bia')
    localStorage.setItem(CHAVE_CONTA, 'sim')
    await abrirApp()
    expect(useProgressoStore().dono).toBe(BIA.id)
    expect(useProgressoStore().sessoes).toHaveLength(0)
    expect(useEnvioStore().situacao).toBe('em-dia')
  })

  it('um teste em cada computador, os dois sem internet: juntos, eles fecham o módulo', async () => {
    useEnvioStore()
    await entrar()
    praticar('treino', 100)
    await flushPromises()
    await irPara('trabalho')
    await entrar()

    aoGuardar = semInternet
    expect(praticar('teste').qualificou).toBe(true)
    await irPara('casa')
    expect(praticar('teste').qualificou).toBe(true)
    expect(useProgressoStore().aluno.etapaAtual).toBe(0)

    aoGuardar = () => new Response(null, { status: 204 })
    window.dispatchEvent(new Event('online'))
    await flushPromises()
    await irPara('trabalho')
    expect(useProgressoStore().aluno.etapaAtual).toBe(1)
    expect(useProgressoStore().aluno.etapas.asdf?.status).toBe('dominada')
    // O trabalho contou para a conta que o módulo fechou
    expect(noServidor['token-da-ana']!.tudo().modulos).toMatchObject([
      { etapaId: 'asdf', dominadaEm: useProgressoStore().aluno.etapas.asdf?.dominadaEm },
      { etapaId: 'jklc' },
    ])
    const doTrabalho = retrato()
    await irPara('casa')
    expect(retrato()).toEqual(doTrabalho)
  })

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])(
    'indo e voltando, com e sem internet, na bagunça que for: no fim, os dois ficam iguais (sorteio %i)',
    async (semente) => {
      const sorteio = comSemente(semente)
      const sorteado = (ate: number) => Math.floor(sorteio() * ate)
      vi.setSystemTime(new Date('2026-12-01T12:00:00Z'))
      useEnvioStore()
      await entrar()
      await irPara('trabalho')
      await entrar()
      for (let passo = 0; passo < 25; passo++) {
        vi.setSystemTime(Date.now() + sorteado(20 * 3_600_000))
        const temInternet = sorteado(2) === 0
        aoGuardar = () => (temInternet ? new Response(null, { status: 204 }) : semInternet())
        aoBuscar = () => (temInternet ? new Response() : semInternet())
        if (sorteado(3) === 0) await irPara(noColo === 'casa' ? 'trabalho' : 'casa')
        const progresso = useProgressoStore()
        const modulo = ETAPAS[progresso.aluno.etapaAtual]
        const oQue = sorteado(7)
        if (oQue === 0) praticar('treino', 1 + sorteado(10))
        else if (oQue <= 3) praticar('teste')
        else if (oQue === 4)
          progresso.salvarParteDaAula(modulo?.id ?? 'asdf', 1 + sorteado(9), false)
        else if (oQue === 5)
          progresso.responderMissao(
            `2026-12-0${1 + sorteado(3)}`,
            'vida-real',
            sorteado(2) === 0 ? 'nenhum' : 'todos',
          )
        else {
          const teste = progresso.sessoes.find((s) => s.tipo === 'teste' && !s.dedoCerto)
          if (teste) progresso.responderDedo(teste.iniciadaEm, 'as-vezes')
          else progresso.concluirModulo0()
        }
        await flushPromises()
      }

      aoGuardar = () => new Response(null, { status: 204 })
      aoBuscar = () => new Response()
      await irPara('casa')
      await irPara('trabalho')
      const doTrabalho = retrato()
      await irPara('casa')
      expect(retrato()).toEqual(doTrabalho)
      expect(doTrabalho.sessoes).toHaveLength(guardadas())
      expect(doTrabalho.sessoes.length).toBeGreaterThan(5)
      expect(doTrabalho.missoes.length).toBeGreaterThan(0)
      expect(useProgressoStore().faltaEnviar).toBe(false)
    },
  )
})

describe('store do envio: quando busca (H20)', () => {
  /** Outro computador da Ana treinou agora. */
  function treinouEmOutro() {
    const sessao = { ...TESTE_REPROVADO, codigo: novoCodigo(), porUnidade: [] }
    const { comeco } = noServidor['token-da-ana']!.tudo()
    noServidor['token-da-ana']!.juntar({
      recomecos: 0,
      comeco,
      modulos: [],
      unidades: [],
      sessoes: [sessao],
      missoes: [],
    })
  }
  const voltarParaJanela = async () => {
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange')) // os navegadores avisam dos dois jeitos
    await flushPromises()
  }

  it('sem conta, nunca', async () => {
    useEnvioStore()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    await voltarParaJanela()
    expect(pedidos).toEqual([])
  })

  it('voltou para a janela: traz o que foi feito em outro computador, uma busca só', async () => {
    const envio = useEnvioStore()
    await entrar()
    expect(buscas()).toBe(1)
    treinouEmOutro()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    await voltarParaJanela()
    expect(buscas()).toBe(2)
    expect(useProgressoStore().sessoes).toHaveLength(1)
    expect(envio.chegaram).toBe(1)

    treinouEmOutro()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    await voltarParaJanela()
    expect(envio.chegaram).toBe(2) // ainda não viu a faixa: soma
    envio.viuOsQueChegaram()
    expect(envio.chegaram).toBe(0)
  })

  it.each([
    ['trocou de janela', () => window.dispatchEvent(new Event('focus'))],
    ['trocou de aba', () => document.dispatchEvent(new Event('visibilitychange'))],
  ])('%s e voltou: um aviso só já basta', async (_nome, voltar) => {
    useEnvioStore()
    await entrar()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    voltar()
    await flushPromises()
    expect(buscas()).toBe(2)
  })

  it('trocar de janela toda hora não vira pedido toda hora', async () => {
    useEnvioStore()
    await entrar()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS - 1)
    await voltarParaJanela()
    expect(buscas()).toBe(1)
  })

  it('a janela continua escondida: espera ela aparecer', async () => {
    useEnvioStore()
    await entrar()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    const escondida = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    expect(buscas()).toBe(1)
    escondida.mockRestore()
  })

  it('a busca de rotina é silenciosa: a faixa não pisca', async () => {
    const envio = useEnvioStore()
    await entrar()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    let responder: (resposta: Response) => void = () => {}
    aoBuscar = () => new Promise((resolve) => (responder = resolve))
    await voltarParaJanela()
    expect(envio.situacao).toBe('em-dia')
    responder(new Response())
    await flushPromises()
    expect(envio.situacao).toBe('em-dia')
  })

  it('terminou uma sessão com a busca no caminho: ela não se perde, e sobe', async () => {
    useEnvioStore()
    await entrar()
    treinouEmOutro()
    let responder: (resposta: Response) => void = () => {}
    aoBuscar = () => new Promise((resolve) => (responder = resolve))
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    await voltarParaJanela()
    treinar()
    responder(new Response())
    await flushPromises()
    expect(useProgressoStore().sessoes).toHaveLength(2)
    expect(guardadas()).toBe(2)
    expect(useProgressoStore().faltaEnviar).toBe(false)
  })

  it('a pessoa saiu com a busca no caminho: o progresso dela não cai em quem está sem conta', async () => {
    useEnvioStore()
    await entrar()
    treinouEmOutro()
    let responder: (resposta: Response) => void = () => {}
    aoBuscar = () => new Promise((resolve) => (responder = resolve))
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    await voltarParaJanela()
    await useContaStore().sair()
    responder(new Response())
    await flushPromises()
    expect(useProgressoStore().dono).toBeNull()
    expect(useProgressoStore().sessoes).toHaveLength(0)
    expect(localStorage.getItem('treinatecla.progresso.conta-7')).toBeNull()

    aoBuscar = () => new Response()
    await entrar() // e entrar de novo busca de novo
    expect(useProgressoStore().sessoes).toHaveLength(1)
  })

  it('os que chegaram para a Ana e ela não viu não contam para a Bia', async () => {
    const envio = useEnvioStore()
    await entrar()
    treinouEmOutro()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    await voltarParaJanela()
    expect(envio.chegaram).toBe(1)
    await useContaStore().sair()
    aoRenovar = () => acesso(BIA, 'token-da-bia')
    localStorage.setItem(CHAVE_CONTA, 'sim')
    await useContaStore().continuar()
    await flushPromises()
    expect(envio.situacao).toBe('em-dia')
    expect(envio.chegaram).toBe(0)
  })
})

describe('store do envio: computador novo, esperando a conta (H20)', () => {
  it('espera até chegar, e depois nunca mais', async () => {
    const envio = useEnvioStore()
    expect(envio.esperandoConta).toBe(false) // sem conta, não há o que esperar
    let responder: (resposta: Response) => void = () => {}
    aoBuscar = () => new Promise((resolve) => (responder = resolve))
    await entrar()
    expect(envio.situacao).toBe('buscando')
    expect(envio.esperandoConta).toBe(true)
    responder(new Response())
    await flushPromises()
    expect(envio.esperandoConta).toBe(false) // conta nova, sem nada: também chegou
  })

  it('conta nova, e o servidor caiu depois: não volta a esperar', async () => {
    const envio = useEnvioStore()
    await entrar()
    aoBuscar = semInternet
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(envio.situacao).toBe('sem-servidor')
    expect(useProgressoStore().vazio).toBe(true)
    expect(envio.esperandoConta).toBe(false)
  })

  it('já tem progresso aqui: abre na hora, sem esperar', async () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], mudancas: 1, enviadas: 1 }, ANA.id)
    const envio = useEnvioStore()
    aoBuscar = () => new Promise(() => {})
    await entrar()
    expect(envio.situacao).toBe('buscando')
    expect(envio.esperandoConta).toBe(false)
  })

  it('o servidor não respondeu: tenta sozinho, e dá para seguir sem esperar', async () => {
    const envio = useEnvioStore()
    aoBuscar = semInternet
    await entrar()
    expect(envio.situacao).toBe('sem-servidor')
    expect(envio.esperandoConta).toBe(true)

    envio.seguirSemEsperar()
    expect(envio.esperandoConta).toBe(false)
    noServidor['token-da-ana']!.juntar({
      recomecos: 0,
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      modulos: [],
      unidades: [],
      sessoes: [],
      missoes: [],
    })
    aoBuscar = () => new Response()
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[0])
    expect(useProgressoStore().modulo0Concluido).toBe(true)
  })

  it('a conta mandou uma coisa que este app não entende: o que está aqui não é tocado', async () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], mudancas: 1, enviadas: 1 }, ANA.id)
    const envio = useEnvioStore()
    await entrar()
    noServidor['token-da-ana']!.juntar({
      recomecos: 0,
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      modulos: [],
      unidades: [
        { unidade: 'f', tentativas: 1, acertos: 9, precisao: 1, tempoMs: 1, consolidadaEm: null },
      ],
      sessoes: [],
      missoes: [],
    })
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(envio.situacao).toBe('sem-servidor')
    expect(useProgressoStore().sessoes).toHaveLength(1)
    expect(useProgressoStore().modulo0Concluido).toBe(false)
  })

  it('o login venceu: não adianta esperar, a faixa pede para entrar de novo', async () => {
    useProgressoStore().trocarDono(ANA.id)
    localStorage.setItem(CHAVE_CONTA, 'sim')
    aoRenovar = semLogin
    const envio = useEnvioStore()
    void useContaStore().continuar()
    await flushPromises()
    expect(envio.situacao).toBe('login-venceu')
    expect(envio.esperandoConta).toBe(false)
  })

  it('saiu e entrou de novo: a cópia daqui foi apagada, e volta tudo da conta', async () => {
    const envio = useEnvioStore()
    await entrar()
    treinar()
    await flushPromises()
    await useContaStore().sair()
    await flushPromises()
    expect(localStorage.getItem('treinatecla.progresso.conta-7')).toBeNull()

    aoBuscar = () => new Promise(() => {})
    await useContaStore().entrar(LOGIN)
    expect(envio.esperandoConta).toBe(true)
    fecharApp()
    aoBuscar = () => new Response()
    await abrirApp()
    expect(useProgressoStore().sessoes).toHaveLength(1)
  })
})

describe('store do envio: apagar o progresso (H34)', () => {
  const nada = { comeco: { papoRetoVisto: false, modulo0Concluido: false }, aulas: {} }
  const semNada = { ...nada, etapaAtual: 0, etapas: {}, unidades: {}, sessoes: [], missoes: [] }
  const naConta = () => noServidor['token-da-ana']!.tudo()

  /** Entra na conta e faz um pouco de tudo. */
  async function comProgresso() {
    useEnvioStore()
    await entrar()
    const progresso = useProgressoStore()
    progresso.marcarPapoReto()
    progresso.concluirModulo0()
    progresso.responderMissao('2026-12-03', 'vida-real', 'todos')
    progresso.salvarParteDaAula('asdf', 9, true)
    praticar('treino')
    praticar('teste')
    await flushPromises()
  }

  it('sem conta: apaga neste navegador, sem falar com ninguém', async () => {
    const envio = useEnvioStore()
    useProgressoStore().concluirModulo0()
    treinar()
    expect(await envio.apagarTudo()).toBe(true)
    expect(retrato()).toEqual(semNada)
    expect(pedidos).toEqual([])
    fecharApp()
    setActivePinia(createPinia())
    expect(retrato()).toEqual(semNada) // e continua apagado ao abrir de novo
  })

  it('com conta: apaga lá e aqui, e a Jornada não fica esperando a conta', async () => {
    await comProgresso()
    const envio = useEnvioStore()
    expect(await envio.apagarTudo()).toBe(true)
    expect(retrato()).toEqual(semNada)
    expect(naConta()).toMatchObject({ recomecos: 1, sessoes: [], modulos: [], unidades: [] })
    expect(envio.situacao).toBe('em-dia')

    aoBuscar = () => new Promise(() => {})
    await irPara('casa') // fechou e abriu
    expect(useEnvioStore().esperandoConta).toBe(false)
  })

  it('critério da H34: o outro computador, com a cópia antiga, não traz nada de volta', async () => {
    await comProgresso()
    await irPara('trabalho')
    await entrar()
    expect(useProgressoStore().sessoes).toHaveLength(2)
    aoGuardar = semInternet
    praticar('treino') // este ficou esperando a internet, e é de antes de apagar

    await irPara('casa')
    aoGuardar = () => new Response(null, { status: 204 })
    await useEnvioStore().apagarTudo()
    praticar('treino') // e já começou de novo
    await flushPromises()
    const deCasa = retrato()
    expect(deCasa.sessoes).toHaveLength(1)

    await irPara('trabalho')
    expect(retrato()).toEqual(deCasa)
    expect(useEnvioStore().chegaram).toBe(0) // não "chegou" nada: recomeçou
    expect(useEnvioStore().situacao).toBe('em-dia')
    expect(naConta().sessoes).toHaveLength(1)
  })

  it('o outro computador ficou aberto: descobre sozinho ao voltar para a janela', async () => {
    await comProgresso()
    noServidor['token-da-ana']!.apagar()
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(retrato()).toEqual(semNada)
  })

  it('chegaram treinos, e a pessoa apagou sem passar pela Jornada: a faixa não fala deles', async () => {
    await comProgresso()
    await irPara('trabalho')
    await entrar()
    expect(useEnvioStore().chegaram).toBe(2)
    await useEnvioStore().apagarTudo()
    expect(useEnvioStore().chegaram).toBe(0)
  })

  it('o servidor recusa sempre: não fica pedindo sem parar, espera e tenta depois', async () => {
    await comProgresso()
    const antes = envios()
    aoGuardar = () => new Response('{}', { status: 409 })
    praticar('treino')
    await flushPromises()
    expect(useEnvioStore().situacao).toBe('sem-servidor')
    expect(envios() - antes).toBeLessThan(10)
  })

  it('alguém limpou a cópia deste navegador com o app aberto: busca de novo antes de mandar', async () => {
    await comProgresso()
    const gaveta = 'treinatecla.progresso.conta-7'
    localStorage.removeItem(gaveta)
    window.dispatchEvent(new StorageEvent('storage', { key: gaveta }))
    praticar('treino')
    await flushPromises()
    expect(useProgressoStore().sessoes).toHaveLength(3) // as duas da conta e esta
    expect(naConta().sessoes).toHaveLength(3)
  })

  it('o servidor não respondeu: nada é apagado aqui', async () => {
    await comProgresso()
    const antes = retrato()
    aoApagar = semInternet
    await expect(useEnvioStore().apagarTudo()).rejects.toThrow('Failed to fetch')
    expect(retrato()).toEqual(antes)
    expect(naConta().sessoes).toHaveLength(2)
  })

  it('apagou com uma busca no caminho: a resposta de antes não traz tudo de volta', async () => {
    await comProgresso()
    let responder: (resposta: Response) => void = () => {}
    aoBuscar = () => new Promise((resolve) => (responder = resolve))
    await vi.advanceTimersByTimeAsync(INTERVALO_BUSCA_MS)
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    await useEnvioStore().apagarTudo()
    aoBuscar = () => new Response()
    responder(new Response())
    await flushPromises()
    expect(retrato()).toEqual(semNada)
    expect(buscas()).toBe(3) // perguntou de novo
  })

  it('apagou com um treino no caminho: ele é recusado, e o próximo entra', async () => {
    await comProgresso()
    let responder: (resposta: Response) => void = () => {}
    aoGuardar = () => new Promise((resolve) => (responder = resolve))
    praticar('treino')
    await flushPromises()
    await useEnvioStore().apagarTudo()
    aoGuardar = () => new Response(null, { status: 204 })
    praticar('treino')
    responder(new Response(null, { status: 204 }))
    await flushPromises()
    expect(useProgressoStore().sessoes).toHaveLength(1)
    expect(naConta().sessoes).toHaveLength(1)
    expect(useProgressoStore().faltaEnviar).toBe(false)
  })

  it('computador novo, numa conta que já recomeçou: o que foi feito sem esperar a busca não se perde', async () => {
    noServidor['token-da-ana'] = new ContaDeMentira()
    noServidor['token-da-ana'].apagar()
    useEnvioStore()
    aoBuscar = semInternet
    await entrar()
    praticar('treino')
    await flushPromises()
    aoBuscar = () => new Response()
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[1])
    expect(useProgressoStore().sessoes).toHaveLength(1)
    expect(naConta().sessoes).toHaveLength(1)
  })

  it('levar o que foi feito sem conta, antes de saber que a conta recomeçou: também não se perde', async () => {
    noServidor['token-da-ana'] = new ContaDeMentira()
    noServidor['token-da-ana'].apagar()
    useEnvioStore()
    treinar()
    aoBuscar = semInternet
    await entrar()
    useProgressoStore().levarParaConta(CTX)
    await flushPromises()
    aoBuscar = () => new Response()
    await vi.advanceTimersByTimeAsync(ESPERAS_MS[1])
    expect(naConta().sessoes).toHaveLength(1)
  })

  it.each([1, 2, 3, 4, 5, 6])(
    'dois computadores na bagunça, e um apaga no meio: no fim, iguais, e nada de antes (sorteio %i)',
    async (semente) => {
      const sorteio = comSemente(semente)
      const sorteado = (ate: number) => Math.floor(sorteio() * ate)
      useEnvioStore()
      await entrar()
      await irPara('trabalho')
      await entrar()
      const antesDeApagar = new Set<string>()
      for (let passo = 0; passo < 24; passo++) {
        if (passo === 12) {
          aoGuardar = () => new Response(null, { status: 204 })
          for (const lado of Object.values(computadores).concat([Object.entries(localStorage)])) {
            for (const [chave, valor] of lado) {
              if (!chave.endsWith('conta-7')) continue
              for (const { codigo } of JSON.parse(valor).sessoes) antesDeApagar.add(codigo)
            }
          }
          await useEnvioStore().apagarTudo()
          continue
        }
        const temInternet = sorteado(2) === 0
        aoGuardar = () => (temInternet ? new Response(null, { status: 204 }) : semInternet())
        aoBuscar = () => (temInternet ? new Response() : semInternet())
        if (sorteado(2) === 0) await irPara(noColo === 'casa' ? 'trabalho' : 'casa')
        praticar(sorteado(2) ? 'treino' : 'teste', 1 + sorteado(5))
        await flushPromises()
      }
      aoGuardar = () => new Response(null, { status: 204 })
      aoBuscar = () => new Response()
      await irPara('casa')
      await irPara('trabalho')
      const doTrabalho = retrato()
      await irPara('casa')
      expect(retrato()).toEqual(doTrabalho)
      expect(antesDeApagar.size).toBeGreaterThan(3)
      const codigosDeAgora = doTrabalho.sessoes.map(({ codigo }) => codigo)
      expect(
        naConta()
          .sessoes.map(({ codigo }) => codigo)
          .sort(),
      ).toEqual(codigosDeAgora.sort())
      expect(codigosDeAgora.filter((codigo) => antesDeApagar.has(codigo))).toEqual([])
    },
  )
})

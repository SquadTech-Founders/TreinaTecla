// A Chuva de palavras pela tela de verdade: a escolha do modo e partidas do começo ao fim (critério da
// H25). O que é igual em todos os jogos (pausa, recado, recorde) está no JogoView.spec.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira, vocabularioCom } from '@/__tests__/api'
import { semInternet } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  progressoSalvo,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { CONFIG_PADRAO } from '@/motor'
import { estadoTreinado, PALAVRAS_EXEMPLO, PALAVRAS_MODULO_1 } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JogoView from '../JogoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'performance', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date('2026-12-27T15:00:00'))
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  // O vocabulário inteiro, com palavras que ainda não dá para digitar
  usarApiDeMentira(vocabularioCom([...PALAVRAS_MODULO_1, ...PALAVRAS_EXEMPLO, 'casa', 'mundo']))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function abrir(modo: string | null = 'classica') {
  const { wrapper } = await montarNaRota(
    JogoView,
    `/jogos/chuva-palavras${modo ? `?modo=${modo}` : ''}`,
    { naPagina: true, props: { id: 'chuva-palavras' } },
  )
  await flushPromises()
  /** O que está escrito numa palavra do céu, sem o "Digite:" do leitor de tela. */
  const palavras = () =>
    wrapper.findAll('.gota').map((gota) =>
      gota
        .text()
        .replace(/^Digite:/, '')
        .trim(),
    )
  const placar = () =>
    Object.fromEntries(
      wrapper.findAll('.placar div').map((d) => [d.get('dt').text(), d.get('dd').text()]),
    )
  const vidas = () => wrapper.get('.vidas').attributes('aria-label')
  async function apertar(tecla: string, ms = 300) {
    vi.advanceTimersByTime(ms)
    teclar(wrapper.get('textarea').element, tecla, { t: performance.now() })
    await wrapper.vm.$nextTick()
  }
  /** Digita a palavra da vez, com o espaço, e devolve ela. */
  async function estourar(ms?: number) {
    const palavra = palavras()[0]!
    for (const letra of `${palavra} `) await apertar(letra, ms)
    return palavra
  }
  async function passar(ms: number) {
    vi.advanceTimersByTime(ms)
    await flushPromises()
  }
  const botao = (texto: string) => wrapper.findAll('button').find((b) => b.text().includes(texto))!
  return { wrapper, palavras, placar, vidas, apertar, estourar, passar, botao }
}

describe('JogoView com a Chuva de palavras', () => {
  it('critério da H25: só palavra liberada, e a partida alimenta as métricas', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, placar, estourar, passar } = await abrir()
    expect(wrapper.get('h1').text()).toBe('Chuva de palavras · Clássica')
    expect(wrapper.text()).toContain('Palavra amarela = quase no chão')
    const vistas: string[] = []
    for (let i = 0; i < 12; i++) vistas.push(await estourar())
    for (const palavra of vistas) expect(palavra).toMatch(/^[asdf]+$/)
    const teclas = vistas.join(' ').length + 1
    expect(placar()).toMatchObject({
      Pontos: new Intl.NumberFormat('pt-BR').format(teclas * 10),
      Palavras: '12',
      Precisão: '100%',
    })
    await passar(CONFIG_PADRAO.JOGO_DURACAO_MS)

    expect(wrapper.get('h2').text()).toMatch(/Acab(ou o tempo|aram as vidas)!/)
    expect(wrapper.get('.resumo dl').text()).toContain('Palavras12')
    const salvo = progressoSalvo()!
    expect(salvo.sessoes).toMatchObject([
      { tipo: 'jogo', jogo: 'chuva-palavras', acertos: teclas, erros: 0, qualificou: false },
    ])
    // Palavra de verdade: o ritmo da tecla também entra na média (letrasSoltas: false)
    expect(salvo.aluno.unidades.a!.tempoMs).toBeGreaterThan(0)
    expect(salvo.aluno.etapas).toEqual({})
  })

  it('a palavra da vez: o que já saiu, o espaço no fim, e a próxima vira a da vez', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, palavras, apertar } = await abrir()
    const [palavra, proxima] = palavras()
    await apertar(palavra![0]!)
    expect(wrapper.get('.da-vez .feito').text()).toBe(palavra![0])
    expect(wrapper.findAll('.letra-da-vez').map((l) => l.text())).toEqual([palavra![1]])
    expect(wrapper.findAll('.da-vez')).toHaveLength(1)
    for (const letra of palavra!.slice(1)) await apertar(letra)
    expect(wrapper.get('.da-vez').text()).toContain('espaço')
    expect(wrapper.find('.letra-da-vez').exists()).toBe(false) // falta só o espaço
    await apertar('j')
    expect(wrapper.findAll('.gota.errada')).toHaveLength(1)
    expect(wrapper.get('.da-vez').classes()).toContain('errada')
    expect(wrapper.get('.recado').text()).toContain('mas aqui é')
    await apertar(' ')
    expect(wrapper.get('.da-vez').text()).toContain(proxima)
    expect(wrapper.get('.da-vez').classes()).not.toContain('errada')
  })

  it('deixou cair: menos um coração a cada uma, até acabarem as vidas', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, palavras, vidas, apertar, passar } = await abrir()
    expect(vidas()).toBe('3 de 3')
    expect(wrapper.get('.chao').classes()).not.toContain('caiu')
    await apertar(palavras()[0]![0]!)
    const chao = wrapper.get('.chao').element
    await passar(17 * CONFIG_PADRAO.CHUVA_RITMO_INICIAL_MS)
    expect(vidas()).toBe('2 de 3')
    expect(wrapper.get('.chao').element).not.toBe(chao) // é outro, então a animação roda de novo
    expect(wrapper.findAll('.vidas .perdida')).toHaveLength(1)
    expect(wrapper.get('.chao').classes()).toContain('caiu')
    await passar(100_000)
    expect(wrapper.get('h2').text()).toContain('Acabaram as vidas!')
    expect(progressoSalvo()?.sessoes).toMatchObject([{ jogo: 'chuva-palavras', caracteres: 1 }])
  })

  it('pausou: a chuva para, e as palavras somem', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, palavras, vidas, apertar, passar, botao } = await abrir()
    await apertar(palavras()[0]![0]!)
    await botao('Pausar').trigger('click')
    expect(wrapper.get('.desenho').classes()).toContain('escondido')
    await passar(600_000)
    expect(vidas()).toBe('3 de 3')
  })

  it('jogar de novo: a partida não começa com as mesmas palavras da anterior', async () => {
    // Só 10 palavras: sem a regra, em 15 partidas alguma repetiria
    usarApiDeMentira(vocabularioCom(PALAVRAS_MODULO_1))
    salvarProgresso({ aulas: AULA_FEITA })
    const { palavras, apertar, estourar, botao } = await abrir('sem-errar')
    for (let vez = 0; vez < 15; vez++) {
      const comeco = [await estourar(), await estourar(), await estourar(), palavras()[0]]
      await apertar('j')
      await flushPromises()
      await botao('Jogar de novo').trigger('click')
      expect(comeco).not.toContain(palavras()[0])
    }
    expect(progressoSalvo()?.sessoes).toHaveLength(15)
  })

  it('Maré: sem vidas, com a água dizendo quanto falta', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, palavras, apertar } = await abrir('mare')
    expect(wrapper.find('.vidas').exists()).toBe(false)
    expect(wrapper.get('.chao').text()).toBe('água: 0%')
    await apertar('j')
    expect(wrapper.get('.chao').text()).toBe('água: 10%')
    // Mais um erro em cada uma das 9 letras seguintes: 10 deles enchem o céu até o fim
    for (let i = 0; i < 9; i++) {
      const feitas = wrapper.get('.da-vez .feito').text().length
      const resto = palavras()[0]!
        .replace(/espaço$/, ' ')
        .slice(feitas)
      await apertar(resto[0]!, 50)
      await apertar('j', 50)
    }
    await flushPromises()
    expect(wrapper.find('.resumo').exists()).toBe(true)
    expect(wrapper.get('h2').text()).toContain('A água tomou conta!')
  })

  it('Sem errar: deixou cair uma, acabou', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, placar, palavras, apertar, passar } = await abrir('sem-errar')
    expect(placar().Faltam).toBe('40')
    await apertar(palavras()[0]![0]!)
    await passar(17 * CONFIG_PADRAO.CHUVA_RITMO_INICIAL_MS)
    expect(wrapper.get('h2').text()).toContain('Caiu uma, acabou!')
    expect(progressoSalvo()?.sessoes).toMatchObject([{ jogo: 'chuva-palavras-sem-errar' }])
  })
})

describe('a escolha do modo', () => {
  it('no Módulo 1: 8 abertos, e o Duas mãos e o Gotas grandes dizem quando abrem', async () => {
    const antiga = {
      ...TESTE_REPROVADO,
      tipo: 'jogo',
      jogo: 'chuva-palavras',
      pontos: 860,
    } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [antiga] })
    const { wrapper } = await abrir(null)
    const abertos = wrapper.findAll('a.modo').map((modo) => modo.get('h3').text())
    expect(abertos).toEqual([
      'Clássica',
      'Relâmpago',
      'Tempestade',
      'Sem errar',
      'Garoa',
      'Só as difíceis',
      'Neblina',
      'Maré',
    ])
    expect(wrapper.get('a.modo').text()).toContain('Seu recorde: 860 pontos')
    const fechados = wrapper.findAll('div.modo')
    expect(fechados.map((modo) => modo.get('h3').text())).toEqual(['Duas mãos', 'Gotas grandes'])
    for (const modo of fechados) expect(modo.text()).toContain('Abre depois da aula do Módulo 2')
  })

  it('no Módulo 2: abre tudo', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: estadoTreinado(1) })
    const { wrapper } = await abrir(null)
    expect(wrapper.findAll('a.modo')).toHaveLength(10)
  })

  it('o vocabulário não veio: avisa, e tentar de novo abre', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const normal = fetch
    vi.stubGlobal('fetch', (endereco: string) =>
      endereco === '/api/vocabulario' ? semInternet() : normal(endereco),
    )
    const { wrapper } = await abrir()
    expect(wrapper.find('textarea').exists()).toBe(false)
    vi.stubGlobal('fetch', normal)
    await wrapper.get('.tela button').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.gota')).toHaveLength(2)
  })
})

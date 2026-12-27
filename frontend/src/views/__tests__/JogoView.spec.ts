// Uma partida do Caça às letras do começo ao fim, pela tela de verdade (critério da H23).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  progressoSalvo,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { CONFIG_PADRAO } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JogoView from '../JogoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'performance', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date('2026-12-27T15:00:00'))
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function abrir() {
  const { wrapper, router } = await montarNaRota(JogoView, '/jogos/caca-letras', {
    naPagina: true,
    props: { id: 'caca-letras' },
  })
  await flushPromises()
  const letra = () => wrapper.get('.letra').text().toLowerCase()
  const placar = () =>
    Object.fromEntries(
      wrapper.findAll('.placar div').map((d) => [d.get('dt').text(), d.get('dd').text()]),
    )
  /** Passa o tempo e aperta uma tecla. */
  async function apertar(tecla: string, ms = 500) {
    vi.advanceTimersByTime(ms)
    teclar(wrapper.get('textarea').element, tecla, { t: performance.now() })
    await wrapper.vm.$nextTick()
  }
  const acertar = async (quantas = 1) => {
    for (let i = 0; i < quantas; i++) await apertar(letra())
  }
  const errar = () => apertar(letra() === 'a' ? 's' : 'a')
  async function esgotarOTempo() {
    vi.advanceTimersByTime(CONFIG_PADRAO.JOGO_DURACAO_MS)
    await flushPromises()
  }
  const botao = (texto: string) => wrapper.findAll('button').find((b) => b.text().includes(texto))!
  return { wrapper, router, letra, placar, apertar, acertar, errar, esgotarOTempo, botao }
}

describe('JogoView com o Caça às letras', () => {
  it('critério da H23: joga só com tecla ensinada, e a partida alimenta as métricas', async () => {
    const aluno = estadoTreinado(1)
    aluno.unidades.k = treinada({ precisao: 0.8 })
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
    const { wrapper, letra, placar, acertar, errar, esgotarOTempo } = await abrir()
    expect(wrapper.get('h1').text()).toBe('Caça às letras')

    const vistas = new Set<string>()
    for (let i = 0; i < 100; i++) {
      vistas.add(letra())
      await acertar()
    }
    expect([...vistas].sort()).toEqual([...'asdfjklç'].sort())
    await errar()
    expect(placar()).toMatchObject({ Pontos: '980', 'Sequência certinha': '0', Erros: '1' })
    await acertar()
    await esgotarOTempo()

    const resumo = wrapper.get('.resumo').text().replace(/\s+/g, ' ')
    expect(resumo).toContain('Acabou o tempo!')
    expect(resumo).toContain('Pontos980')
    expect(resumo).toContain('Seu recorde980')
    expect(resumo).toContain('Certas de primeira100 de 101 (99%)')
    expect(resumo).toContain('Melhor sequência100')
    expect(resumo).toContain('Tecla por tecla')
    expect(document.activeElement?.tagName).toBe('H2')

    const salvo = progressoSalvo()!
    expect(salvo.sessoes).toMatchObject([
      {
        tipo: 'jogo',
        jogo: 'caca-letras',
        pontos: 980,
        etapaId: 'jklc',
        nivelAjuda: 4,
        acertos: 100,
        erros: 1,
        qualificou: false,
      },
    ])
    expect(salvo.aluno.unidades.k!.precisao).toBeGreaterThan(0.8)
    expect(salvo.aluno.unidades.k!.tempoMs).toBe(200) // o ritmo não muda
    expect(salvo.aluno.etapas).toEqual({})
  })

  it('o relógio só começa na primeira tecla, e a pausa para ele e esconde a letra', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, placar, acertar, botao } = await abrir()
    vi.advanceTimersByTime(30_000)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('2:00')
    await acertar()
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('2:00') // ainda sobra um pedaço do segundo
    vi.advanceTimersByTime(9500)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('1:50')

    await botao('Pausar').trigger('click')
    expect(wrapper.get('.pausa').text()).toContain('Pausado')
    expect(wrapper.get('.desenho').classes()).toContain('escondido')
    expect(wrapper.text()).toContain('Nada sendo gravado agora')
    vi.advanceTimersByTime(60_000)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('1:50')

    await botao('Continuar').trigger('click')
    expect(wrapper.get('.desenho').classes()).not.toContain('escondido')
    vi.advanceTimersByTime(1000)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('1:49')
  })

  it('errou: a letra espera, o recado diz qual saiu, e depois do segundo erro vem o dedo', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, errar, acertar } = await abrir()
    await acertar(2)
    const pedida = letra()
    await errar()
    expect(letra()).toBe(pedida)
    expect(wrapper.get('.letra').classes()).toContain('errada')
    expect(wrapper.get('.recado').text()).toContain(`mas aqui é ${pedida.toUpperCase()}`)
    expect(wrapper.find('.dica').exists()).toBe(false)
    await errar()
    expect(wrapper.get('.dica').text()).toContain('mão esquerda')
    await acertar()
    expect(wrapper.find('.errada').exists()).toBe(true) // no placar, a cor dos erros
    expect(wrapper.get('.letra').classes()).not.toContain('errada')
  })

  it('as últimas teclas: o tempo de cada certa e o que saiu no erro', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, apertar, acertar } = await abrir()
    const ultimas = () => wrapper.findAll('.caca li').map((li) => li.text())
    const [primeira, saiu] = [letra().toUpperCase(), 'J']
    await acertar()
    expect(ultimas()).toEqual([primeira]) // a primeira não tem de onde contar
    const segunda = letra().toUpperCase()
    await apertar('j')
    await apertar(segunda.toLowerCase(), 1200)
    expect(ultimas()).toEqual([primeira, `${segunda} → ${saiu}`, `${segunda} 1,2s`])
    await acertar(4)
    expect(ultimas()).toHaveLength(5)
  })

  it('depois de uma pausa, mesmo curta, o tempo não aparece na letra', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, acertar, botao } = await abrir()
    await acertar(2)
    await botao('Pausar').trigger('click')
    vi.advanceTimersByTime(1000)
    await botao('Continuar').trigger('click')
    const daVolta = letra().toUpperCase()
    await acertar()
    expect(wrapper.findAll('.caca li')[2]!.text()).toBe(daVolta)
  })

  it('não bateu: o recorde continua o antigo, e um erro nunca vira 100%', async () => {
    const antiga = { ...TESTE_REPROVADO, tipo: 'jogo', jogo: 'caca-letras', pontos: 9000 } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [antiga] })
    const { wrapper, letra, apertar, errar, acertar, esgotarOTempo } = await abrir()
    for (let i = 0; i < 250; i++) await apertar(letra(), 100)
    await errar()
    await acertar()
    await esgotarOTempo()
    expect(wrapper.get('h2').text()).toContain('Acabou o tempo!')
    expect(wrapper.get('dl').text()).toContain('Seu recorde9.000')
    expect(wrapper.get('dl').text()).toContain('250 de 251 (99,6%)')
  })

  it('módulo novo sem a aula feita: joga e salva com as teclas do anterior (P05)', async () => {
    salvarProgresso({ aulas: AULA_FEITA, aluno: estadoTreinado(1, [...'asdf ']) })
    const { letra, acertar, esgotarOTempo } = await abrir()
    for (let i = 0; i < 40; i++) {
      expect('asdf').toContain(letra())
      await acertar()
    }
    await esgotarOTempo()
    expect(progressoSalvo()?.sessoes[0]?.etapaId).toBe('asdf')
  })

  it('bateu o recorde: comemora, e jogar de novo começa do zero', async () => {
    const antiga = { ...TESTE_REPROVADO, tipo: 'jogo', jogo: 'caca-letras', pontos: 20 } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [antiga] })
    const { wrapper, placar, acertar, esgotarOTempo, botao } = await abrir()
    await acertar(3)
    await esgotarOTempo()
    expect(wrapper.get('h2').text()).toContain('Novo recorde!')

    await botao('Jogar de novo').trigger('click')
    expect(placar()).toEqual({
      Pontos: '0',
      'Sequência certinha': '0',
      Erros: '0',
      Tempo: '2:00',
    })
    await botao('Pausar').trigger('click') // já está valendo, sem precisar clicar
    expect(botao('Começar').exists()).toBe(true) // e não "Continuar": ainda não teve tecla
    await botao('Começar').trigger('click')
    await acertar(3)
    await esgotarOTempo()
    expect(wrapper.get('h2').text()).toContain('Acabou o tempo!') // empatar não é bater
    expect(wrapper.get('dl').text()).toContain('Seu recorde30')
    expect(progressoSalvo()?.sessoes).toHaveLength(3)
    expect(wrapper.get('.resumo a').attributes('href')).toBe('/jogos')
  })

  it('o tempo jogando conta na meta do dia', async () => {
    const treino = {
      ...TESTE_REPROVADO,
      tipo: 'treino',
      dia: '2026-12-27',
      duracaoMs: 4.5 * 60_000,
    } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [treino] })
    const { wrapper, acertar, esgotarOTempo } = await abrir()
    await acertar(70) // 35 s digitando: passa dos 5 min do dia
    await esgotarOTempo()
    expect(wrapper.get('.festa').text()).toContain('Meta de hoje batida')
  })

  it('acabou: tecla atrasada não entra, e a partida é salva uma vez só', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, acertar, esgotarOTempo } = await abrir()
    await acertar(2)
    const campo = wrapper.get('textarea').element
    await esgotarOTempo()
    teclar(campo, 'a', { t: performance.now() })
    vi.advanceTimersByTime(5000)
    expect(progressoSalvo()?.sessoes).toMatchObject([{ caracteres: 2 }])
  })

  it('fechou no meio: a partida não conta', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, acertar } = await abrir()
    await acertar(5)
    wrapper.unmount()
    expect(progressoSalvo()?.sessoes).toEqual([])
  })

  it('Sair volta pros jogos', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper } = await abrir()
    expect(wrapper.get('header a').attributes('href')).toBe('/jogos')
  })

  it('sem nenhuma aula: vai pra tela Jogos, que explica (RN01)', async () => {
    const { router, wrapper } = await abrir()
    await esperarRota(router, '/jogos')
    expect(wrapper.find('textarea').exists()).toBe(false)
  })
})

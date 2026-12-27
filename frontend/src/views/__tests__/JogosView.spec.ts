import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { semInternet } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import { AULA_FEITA, salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import JogosView from '../JogosView.vue'

beforeEach(() => {
  localStorage.clear()
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function abrir() {
  const { wrapper } = await montarNaRota(JogosView, '/jogos')
  await flushPromises()
  const cartao = (nome: string) => wrapper.findAll('li').find((li) => li.text().includes(nome))!
  return { wrapper, cartao }
}

describe('JogosView', () => {
  it('depois da primeira aula: o Caça às letras abre, e os outros dois dizem "Em breve"', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, cartao } = await abrir()
    expect(wrapper.findAll('h2').map((h2) => h2.text())).toEqual([
      'Caça às letras',
      'Chuva de palavras',
      'Torre de precisão',
    ])
    expect(cartao('Caça').get('a').attributes('href')).toBe('/jogos/caca-letras')
    expect(cartao('Caça').text()).toContain('Localização')
    expect(cartao('Caça').text()).not.toContain('Em breve')
    for (const nome of ['Chuva', 'Torre']) {
      expect(cartao(nome).text()).toContain('Em breve')
      expect(cartao(nome).find('a').exists()).toBe(false)
    }
    expect(wrapper.find('.trancado').exists()).toBe(false)
  })

  it('sem nenhuma aula: mostra os jogos, diz o que falta e não deixa jogar (RN01)', async () => {
    const { wrapper, cartao } = await abrir()
    expect(wrapper.get('.trancado').text()).toContain('depois da aula do Módulo 1')
    expect(wrapper.get('.trancado a').attributes('href')).toBe('/jornada')
    expect(cartao('Caça').find('a').exists()).toBe(false)
  })

  it('o recorde aparece no cartão do jogo dele, e só para quem já jogou', async () => {
    const partida = { ...TESTE_REPROVADO, tipo: 'jogo', jogo: 'caca-letras', pontos: 1240 } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [partida] })
    const { wrapper, cartao } = await abrir()
    expect(cartao('Caça').text()).toContain('Seu recorde: 1.240 pontos')
    expect(wrapper.text().split('Seu recorde')).toHaveLength(2)
  })

  it('API fora do ar: avisa, e tentar de novo traz os jogos', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    vi.stubGlobal('fetch', vi.fn(semInternet))
    const { wrapper } = await abrir()
    expect(wrapper.find('ul').exists()).toBe(false)
    usarApiDeMentira()
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('li')).toHaveLength(3)
  })
})

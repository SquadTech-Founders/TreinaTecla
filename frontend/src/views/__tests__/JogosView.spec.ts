import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { flushPromises } from '@vue/test-utils'
import { usarApiDeMentira, vocabularioCom } from '@/__tests__/api'
import { semInternet } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import { AULA_FEITA, aulasFeitasAte, salvarProgresso } from '@/__tests__/progresso'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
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
  it('depois da primeira aula: o Caça e a Chuva abrem, e a Torre diz "Em breve"', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, cartao } = await abrir()
    expect(wrapper.findAll('h2').map((h2) => h2.text())).toEqual([
      'Caça às letras',
      'Chuva de palavras',
      'Torre de precisão',
    ])
    expect(cartao('Caça').get('a').attributes('href')).toBe('/jogos/caca-letras')
    expect(cartao('Caça').classes()).toContain('pronto')
    expect(cartao('Caça').text()).toContain('Localização')
    expect(cartao('Caça').text()).not.toContain('Em breve')
    expect(cartao('Chuva').get('a').attributes('href')).toBe('/jogos/chuva-palavras')
    expect(cartao('Torre').text()).toContain('Em breve')
    expect(cartao('Torre').find('a').exists()).toBe(false)
    expect(wrapper.find('.trancado').exists()).toBe(false)
  })

  it('sem nenhuma aula: mostra os jogos, diz o que falta e não deixa jogar (RN01)', async () => {
    const { wrapper, cartao } = await abrir()
    expect(wrapper.get('.trancado').text()).toContain('depois da aula do Módulo 1')
    expect(wrapper.get('.trancado a').attributes('href')).toBe('/jornada')
    expect(cartao('Caça').find('a').exists()).toBe(false)
    expect(cartao('Caça').classes()).not.toContain('pronto')
  })

  it('o cartão diz quantos modos o jogo tem', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { cartao } = await abrir()
    expect(cartao('Caça').text()).toContain('8 modos, cada um com o seu recorde.')
    expect(cartao('Chuva').text()).toContain('10 modos, cada um com o seu recorde.')
    expect(cartao('Torre').text()).not.toContain('modos')
  })

  describe('Sugestão de hoje (DEC-204)', () => {
    const comKEm = (precisao: number) => {
      const aluno = estadoTreinado(1)
      aluno.unidades.k = treinada({ precisao })
      salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
    }

    it('critério da H24: o K ficou pra trás, e o botão leva pro modo que traz ele', async () => {
      comKEm(0.9)
      const { wrapper } = await abrir()
      const caixa = wrapper.get('.sugestao')
      expect(caixa.text()).toContain('Sugestão de hoje:')
      expect(caixa.text()).toContain('perfeito pro K, que quase não aparece em palavra')
      expect(caixa.get('a').attributes('href')).toBe('/jogos/caca-letras?modo=dificeis')
    })

    it('nenhuma tecla rara atrasada: a caixa some', async () => {
      comKEm(0.97)
      const { wrapper } = await abrir()
      expect(wrapper.find('.sugestao').exists()).toBe(false)
    })

    it('palavra que ele ainda não pode digitar não conta: com kiwi, kart e kit, o K segue raro', async () => {
      comKEm(0.9)
      usarApiDeMentira(vocabularioCom(['kiwi', 'kart', 'kit']))
      const { wrapper } = await abrir()
      expect(wrapper.find('.sugestao').exists()).toBe(true)
    })

    it('tecla que ninguém ensinou ainda não é sugerida', async () => {
      const aluno = estadoTreinado(1)
      aluno.unidades.k = treinada({ precisao: 0.5 })
      salvarProgresso({ aulas: AULA_FEITA, aluno })
      const { wrapper } = await abrir()
      expect(wrapper.find('.sugestao').exists()).toBe(false)
    })

    it('o vocabulário não veio: só a sugestão não aparece', async () => {
      comKEm(0.9)
      const normal = fetch
      vi.stubGlobal('fetch', (endereco: string) =>
        endereco === '/api/vocabulario' ? semInternet() : normal(endereco),
      )
      const { wrapper, cartao } = await abrir()
      expect(wrapper.find('.sugestao').exists()).toBe(false)
      expect(cartao('Caça').find('a').exists()).toBe(true)
    })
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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { aulasFeitasAte, progressoSalvo, salvarProgresso } from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import type { MetricaUnidade } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import FocoView from '../FocoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

/** No módulo 2, com o K do jeito que o teste pedir. */
function comK(k: Partial<MetricaUnidade>) {
  const aluno = estadoTreinado(1)
  aluno.unidades.k = treinada(k)
  salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
}

async function abrir(endereco = '/foco?tecla=k') {
  const { wrapper, router } = await montarNaRota(FocoView, endereco, { naPagina: true })
  await flushPromises()
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  let t = 0
  async function digitar(errar = '') {
    const campo = wrapper.get('textarea').element
    let faltaErrar = errar
    for (const letra of texto()) {
      if (letra === faltaErrar) {
        teclar(campo, 'x', { t: (t += 300) })
        faltaErrar = ''
      }
      teclar(campo, letra, { t: (t += 300) })
    }
    await flushPromises()
  }
  return { wrapper, router, texto, digitar }
}

describe('FocoView', () => {
  it('critério da H21: a rodada é só da tecla escolhida, e a média dela sobe', async () => {
    comK({ precisao: 0.9 })
    const { wrapper, texto, digitar } = await abrir()
    expect(wrapper.get('h1').text()).toBe('Treino do K')
    for (const item of texto().split(' ')) expect(item).toContain('k')

    await digitar()
    const resumo = wrapper.get('.resumo').text().replace(/\s+/g, ' ')
    expect(resumo).toContain('Fechou a rodada do K!')
    expect(resumo).toContain('Precisão média antes90%')
    expect(resumo).toMatch(/Precisão média agora9[567],?\d?%/)
    expect(resumo).toMatch(/Nesta rodada(\d+) de \1 certas/)
    expect(resumo).toContain('No mapa, ela tá em: Estável')
    expect(document.activeElement?.tagName).toBe('H2')
    expect(progressoSalvo()?.sessoes).toMatchObject([
      { tipo: 'foco', etapaId: 'jklc', nivelAjuda: 2, qualificou: false },
    ])
  })

  it('o erro aparece na conta da rodada', async () => {
    comK({ precisao: 0.9 })
    const { wrapper, digitar } = await abrir()
    await digitar('k')
    const [, certas, total] = /Nesta rodada(\d+) de (\d+)/.exec(wrapper.get('dl').text())!
    expect(Number(total) - Number(certas)).toBe(1)
  })

  it('mais uma: outra rodada da mesma tecla, com a ajuda conferida de novo', async () => {
    comK({ precisao: 0.9 })
    const { wrapper, texto, digitar } = await abrir()
    const primeira = texto()
    expect(wrapper.get('.barra').text()).toContain('parcial (nível 2)')
    await digitar()
    await wrapper.get('.resumo button').trigger('click')
    expect(texto()).not.toBe(primeira)
    expect(texto()).toContain('k')
    expect(wrapper.get('.ao-vivo').text()).toContain('0:00') // os números voltam ao zero
    expect(wrapper.get('.barra').text()).toContain('sob demanda (nível 3)')
  })

  it('volta pro mapa com a tecla escolhida, antes e depois da rodada', async () => {
    comK({ precisao: 0.8 })
    const { wrapper, digitar } = await abrir()
    expect(wrapper.get('.rodape a').attributes('href')).toBe('/mapa-de-calor?tecla=k')
    expect(wrapper.get('.rodape').text()).toContain('não aprova módulo')
    expect(wrapper.find('.teclado').exists()).toBe(true) // 80%: ajuda completa
    await digitar()
    expect(wrapper.get('.resumo a').attributes('href')).toBe('/mapa-de-calor?tecla=k')
  })

  it('primeira vez da tecla: não inventa a média de antes', async () => {
    const aluno = estadoTreinado(1)
    delete aluno.unidades.k
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
    const { wrapper, digitar } = await abrir()
    await digitar()
    expect(wrapper.get('dl').text()).toContain('Precisão média antes—')
  })

  it.each([
    ['sem tecla', '/foco'],
    ['ainda não ensinada', '/foco?tecla=g'],
    ['o espaço', '/foco?tecla=%20'],
  ])('%s: volta pro mapa', async (_nome, endereco) => {
    comK({})
    const { wrapper, router } = await abrir(endereco)
    await esperarRota(router, '/mapa-de-calor')
    expect(wrapper.find('.area').exists()).toBe(false)
  })

  it('tecla do módulo cuja aula ainda não foi feita: volta pro mapa (P05)', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(1), aluno: estadoTreinado(1, [...'asdf ']) })
    const { router } = await abrir()
    await esperarRota(router, '/mapa-de-calor')
  })

  it('fechou no meio: não conta', async () => {
    comK({ precisao: 0.9 })
    const { wrapper } = await abrir()
    teclar(wrapper.get('textarea').element, 'k', { t: 300 })
    wrapper.unmount()
    expect(progressoSalvo()?.sessoes).toEqual([])
  })
})

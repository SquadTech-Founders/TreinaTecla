import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { montarNaRota } from '@/__tests__/montar'
import { teclar } from '@/__tests__/teclado'
import { ETAPAS } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import TreinoView from '../TreinoView.vue'

enableAutoUnmount(afterEach)

/** A API de mentira devolve o contrato de verdade (os 5 módulos). */
beforeEach(() => {
  localStorage.setItem(CHAVE_TECLADO, 'abnt2') // já passou pela checagem do teclado
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async () => new Response(JSON.stringify(ETAPAS))),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function montarTreino() {
  const { wrapper } = await montarNaRota(TreinoView, '/treino', { naPagina: true })
  await flushPromises()
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  /** Digita o texto inteiro da rodada, uma tecla a cada 300 ms. */
  async function digitarTudo() {
    const campo = wrapper.get('textarea').element
    ;[...texto()].forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await wrapper.vm.$nextTick()
  }
  return { wrapper, texto, digitarTudo }
}

describe('TreinoView', () => {
  it('monta uma rodada de 30 itens do módulo 1, só com as teclas dele', async () => {
    const { wrapper, texto } = await montarTreino()
    expect(wrapper.get('h1').text()).toBe('Módulo 1 · ASDF (mão esquerda) — Treino')
    expect(texto().split(' ')).toHaveLength(30)
    expect(texto()).toMatch(/^[asdf ]+$/)
    expect(wrapper.findAll('.item.motor')).toHaveLength(30) // sem vocabulário até a H10
  })

  it('avisa que está gravando, e pausa e continua pelo cabeçalho', async () => {
    const { wrapper } = await montarTreino()
    const botao = () => wrapper.findAll('header button')[0]!
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
    expect(botao().text()).toBe('Pausar')

    await botao().trigger('click')
    expect(wrapper.get('.gravacao').text()).toBe('Nada sendo gravado agora')
    expect(botao().text()).toBe('Começar') // ainda não digitou nada

    await botao().trigger('click')
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('mostra os números ao vivo, com o PPM só depois de 10 caracteres', async () => {
    const { wrapper, texto } = await montarTreino()
    expect(wrapper.get('.ao-vivo').text()).toBe('— PPM · —% · 0:00')

    const campo = wrapper.get('textarea').element
    ;[...texto()].slice(0, 11).forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await wrapper.vm.$nextTick()
    // 11 caracteres em 3 s = 2,2 palavras em 1/20 de minuto = 44 PPM
    expect(wrapper.get('.ao-vivo').text()).toBe('44 PPM · 100% · 0:03')
  })

  it('terminou: mostra o resumo, e "Mais uma rodada" monta outro texto', async () => {
    const { wrapper, texto, digitarTudo } = await montarTreino()
    const primeiro = texto()
    await digitarTudo()

    expect(wrapper.find('.area').exists()).toBe(false)
    expect(wrapper.get('.resumo').text()).toContain('Fechou a rodada!')
    expect(wrapper.findAll('.resumo dd')[0]?.text()).toBe('100%')

    await wrapper.get('.resumo button').trigger('click')
    expect(wrapper.get('.barra').text()).toContain('Rodada 2')
    expect(texto()).not.toBe(primeiro)
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('API fora do ar: mostra o aviso e "Tentar de novo" monta o treino', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { wrapper } = await montarTreino()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')

    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.area').exists()).toBe(true)
  })
})

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { enableAutoUnmount } from '@vue/test-utils'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { progressoSalvo } from '@/__tests__/progresso'
import { CHAVE_TECLADO } from '@/stores/teclado'
import PapoRetoView from '../PapoRetoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2') // vem depois da checagem
})

describe('PapoRetoView', () => {
  it('explica a curva de adaptação, como no mockup', async () => {
    const { wrapper } = await montarNaRota(PapoRetoView, '/papo-reto')
    expect(wrapper.get('h1').text()).toBe('Papo reto antes de começar')
    expect(wrapper.get('.chamada').text()).toContain('mais lento no começo')
    expect(wrapper.findAll('.dicas strong').map((dica) => dica.text())).toEqual([
      'Precisão primeiro.',
      'Um pouquinho todo dia',
      'Use fora daqui também.',
      'vira às 4h da manhã',
    ])
    expect(wrapper.get('figcaption').text()).toBe('Como costuma ser a curva')
    expect(wrapper.get('svg[role="img"]').attributes('aria-label')).toContain('Gráfico ilustrativo')
    expect(wrapper.get('figure p').text()).toContain('Cada pessoa tem o seu ritmo')
  })

  it('"Entendi" encerra o onboarding e leva pro Módulo 0', async () => {
    const { wrapper, router } = await montarNaRota(PapoRetoView, '/papo-reto')
    const entendi = wrapper.get('.botoes button')
    expect(entendi.text()).toBe('Entendi, bora pro Módulo 0')
    await entendi.trigger('click')
    await esperarRota(router, 'modulo-0')
    expect(progressoSalvo()?.comeco.papoRetoVisto).toBe(true)
  })

  it('veio do treino: "Entendi" volta pro treino', async () => {
    const { wrapper, router } = await montarNaRota(PapoRetoView, '/papo-reto?depois=treino')
    const entendi = wrapper.get('.botoes button')
    expect(entendi.text()).toBe('Entendi, bora lá')
    await entendi.trigger('click')
    await esperarRota(router, 'treino')
  })

  it('"Voltar" leva pra checagem, sem perder a tela pedida', async () => {
    const pedida = await montarNaRota(PapoRetoView, '/papo-reto?depois=treino')
    expect(pedida.wrapper.get('.botoes a').attributes('href')).toBe('/checar-teclado?depois=treino')
    const sem = await montarNaRota(PapoRetoView, '/papo-reto?depois=//outro-site.com')
    expect(sem.wrapper.get('.botoes a').attributes('href')).toBe('/checar-teclado')
    expect(sem.wrapper.get('.botoes button').text()).toBe('Entendi, bora pro Módulo 0')
  })
})

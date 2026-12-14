import { describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import EmConstrucaoView from '../EmConstrucaoView.vue'

describe('EmConstrucaoView', () => {
  it('mostra o nome da tela e avisa que ela está em obra', async () => {
    const { wrapper } = await montarNaRota(EmConstrucaoView, '/mapa-de-calor')
    expect(wrapper.get('h1').text()).toBe('Mapa de calor')
    expect(wrapper.text()).toContain('Essa tela ainda tá em obra')
  })

  it('numa tela do app, oferece os módulos do curso (Jornada)', async () => {
    const { wrapper } = await montarNaRota(EmConstrucaoView, '/jogos')
    expect(wrapper.get('a').attributes('href')).toBe('/jornada')
  })

  it('numa tela pública, oferece voltar pro início', async () => {
    const { wrapper } = await montarNaRota(EmConstrucaoView, '/sobre')
    expect(wrapper.get('h1').text()).toBe('Sobre')
    expect(wrapper.get('a').attributes('href')).toBe('/')
  })
})

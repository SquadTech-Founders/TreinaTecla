import { describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import NaoEncontradaView from '../NaoEncontradaView.vue'

describe('NaoEncontradaView', () => {
  it('avisa que a página não existe e leva de volta pro início', async () => {
    const { wrapper } = await montarNaRota(NaoEncontradaView, '/endereco-errado')
    expect(wrapper.get('h1').text()).toContain('Ih, essa página não existe')
    expect(wrapper.get('a').attributes('href')).toBe('/')
  })
})

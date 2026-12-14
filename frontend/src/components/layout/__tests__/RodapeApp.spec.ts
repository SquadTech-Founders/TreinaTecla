import { describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import RodapeApp from '../RodapeApp.vue'

describe('RodapeApp', () => {
  it('assina como um produto SquadTech Founders', async () => {
    const { wrapper } = await montarNaRota(RodapeApp, '/')
    expect(wrapper.text()).toContain('TreinaTecla · um produto SquadTech Founders')
  })

  it('tem os links de Sobre e Privacidade', async () => {
    const { wrapper } = await montarNaRota(RodapeApp, '/')
    expect(wrapper.get('a[href="/sobre"]').text()).toBe('Sobre')
    expect(wrapper.get('a[href="/privacidade"]').text()).toBe('Privacidade')
  })
})

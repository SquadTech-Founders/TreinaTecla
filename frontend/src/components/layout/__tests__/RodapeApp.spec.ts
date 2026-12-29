import { describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import RodapeApp from '../RodapeApp.vue'

describe('RodapeApp', () => {
  it('assina como um produto SquadTech Founders, com o logo da SquadTech', async () => {
    const { wrapper } = await montarNaRota(RodapeApp, '/')
    expect(wrapper.text()).toContain('TreinaTecla · um produto SquadTech Founders')
    expect(wrapper.get('.assinatura img').attributes('src')).toContain('squadtech')
  })

  it('tem os links de Sobre, Privacidade e Termos', async () => {
    const { wrapper } = await montarNaRota(RodapeApp, '/')
    expect(wrapper.get('a[href="/sobre"]').text()).toBe('Sobre')
    expect(wrapper.get('a[href="/privacidade"]').text()).toBe('Privacidade')
    expect(wrapper.get('a[href="/termos"]').text()).toBe('Termos')
  })
})

import { beforeEach, describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import BotaoTema from '../BotaoTema.vue'

beforeEach(() => {
  localStorage.clear()
})

describe('BotaoTema', () => {
  it('no escuro oferece o tema claro e, ao clicar, troca', async () => {
    const wrapper = mount(BotaoTema, { global: { plugins: [createPinia()] } })
    expect(wrapper.text()).toBe('Tema claro')

    await wrapper.get('button').trigger('click')

    expect(document.documentElement.dataset.tema).toBe('claro')
    expect(wrapper.text()).toBe('Tema escuro')
  })
})

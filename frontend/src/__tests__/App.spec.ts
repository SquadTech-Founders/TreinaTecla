import { describe, it, expect } from 'vitest'

import { mount } from '@vue/test-utils'
import App from '../App.vue'

describe('App', () => {
  it('monta e mostra o nome do app', () => {
    const wrapper = mount(App)
    expect(wrapper.find('h1').text()).toBe('TreinaTecla')
  })

  it('mostra que é um produto SquadTech Founders', () => {
    const wrapper = mount(App)
    expect(wrapper.text()).toContain('um produto SquadTech Founders')
  })
})

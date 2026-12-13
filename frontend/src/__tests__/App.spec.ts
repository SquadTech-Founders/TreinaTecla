import { describe, it, expect } from 'vitest'

import { mount } from '@vue/test-utils'
import App from '../App.vue'
import ListaModulos from '../components/ListaModulos.vue'

// Este teste só confere a moldura da página. A ListaModulos (que chama a API)
// vira um "dublê" vazio (stub) aqui; ela tem os testes dela.
function montarApp() {
  return mount(App, { global: { stubs: { ListaModulos: true } } })
}

describe('App', () => {
  it('monta e mostra o nome do app', () => {
    const wrapper = montarApp()
    expect(wrapper.find('h1').text()).toBe('TreinaTecla')
  })

  it('mostra que é um produto SquadTech Founders', () => {
    const wrapper = montarApp()
    expect(wrapper.text()).toContain('um produto SquadTech Founders')
  })

  it('mostra a lista de módulos', () => {
    const wrapper = montarApp()
    expect(wrapper.findComponent(ListaModulos).exists()).toBe(true)
  })
})

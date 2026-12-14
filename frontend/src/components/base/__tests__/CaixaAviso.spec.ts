import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import CaixaAviso from '../CaixaAviso.vue'

describe('CaixaAviso', () => {
  it('mostra título, texto e ações', () => {
    const wrapper = mount(CaixaAviso, {
      props: { titulo: 'Opa!' },
      slots: {
        icone: '<svg></svg>',
        default: 'Deu ruim aqui.',
        acoes: '<button type="button">Tentar de novo</button>',
      },
    })
    expect(wrapper.get('.titulo').text()).toBe('Opa!')
    expect(wrapper.get('.texto').text()).toBe('Deu ruim aqui.')
    expect(wrapper.get('.acoes button').text()).toBe('Tentar de novo')
    // O ícone é enfeite: o leitor de tela pula
    expect(wrapper.get('.icone').attributes('aria-hidden')).toBe('true')
  })

  it('sem ações, não deixa espaço vazio', () => {
    const wrapper = mount(CaixaAviso, { props: { titulo: 'Opa!' } })
    expect(wrapper.find('.acoes').exists()).toBe(false)
  })

  it('o título é um parágrafo, ou um h1 quando a caixa é o assunto da tela', () => {
    expect(
      mount(CaixaAviso, { props: { titulo: 'Opa!' } })
        .find('p.titulo')
        .exists(),
    ).toBe(true)
    const principal = mount(CaixaAviso, { props: { titulo: 'Opa!', tagTitulo: 'h1' } })
    expect(principal.get('h1').text()).toBe('Opa!')
  })
})

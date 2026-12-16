import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import TecladoVirtual from '../TecladoVirtual.vue'

describe('TecladoVirtual', () => {
  it('destaca só a tecla pedida', () => {
    const wrapper = mount(TecladoVirtual, {
      props: { destaque: 'Semicolon', descricao: 'Teclado com o Ç em destaque' },
    })
    expect(wrapper.findAll('.destaque').map((tecla) => tecla.text())).toEqual(['Ç'])
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Teclado com o Ç em destaque')
  })

  it('sem destaque, todas iguais; F e J têm o risquinho', () => {
    const wrapper = mount(TecladoVirtual, { props: { descricao: 'Teclado' } })
    expect(wrapper.find('.destaque').exists()).toBe(false)
    expect(wrapper.findAll('.risquinho').map((tecla) => tecla.text())).toEqual(['F', 'J'])
  })
})

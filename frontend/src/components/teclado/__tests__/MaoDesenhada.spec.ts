import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import MaoDesenhada from '../MaoDesenhada.vue'

describe('MaoDesenhada', () => {
  it('acende só o dedo da vez, na cor dele', () => {
    const wrapper = mount(MaoDesenhada, { props: { mao: 'esquerda', aceso: 'medio' } })
    expect(wrapper.findAll('.aceso')).toHaveLength(1)
    expect(wrapper.get('.aceso').attributes('style')).toContain('--dedo-medio')
  })

  it('sem dedo da vez, só descansa; as cinco pontas continuam coloridas', () => {
    const wrapper = mount(MaoDesenhada, { props: { mao: 'direita' } })
    expect(wrapper.find('.aceso').exists()).toBe(false)
    expect(wrapper.findAll('.ponta')).toHaveLength(5)
    expect(wrapper.classes()).toContain('direita')
  })
})

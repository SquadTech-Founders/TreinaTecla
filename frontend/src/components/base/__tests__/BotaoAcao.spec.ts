import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { criarRouter } from '@/router'
import BotaoAcao from '../BotaoAcao.vue'

describe('BotaoAcao', () => {
  it('sem "to" é um <button> de verdade e avisa o clique', async () => {
    const wrapper = mount(BotaoAcao, { slots: { default: 'Tentar de novo' } })
    const botao = wrapper.get('button')
    expect(botao.attributes('type')).toBe('button')
    expect(botao.text()).toBe('Tentar de novo')

    await botao.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('com "to" vira link para a rota', async () => {
    const router = criarRouter(createMemoryHistory())
    await router.push('/')
    const wrapper = mount(BotaoAcao, {
      props: { to: { name: 'jornada' } },
      slots: { default: 'Bora começar' },
      global: { plugins: [router] },
    })
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.get('a').attributes('href')).toBe('/jornada')
  })

  it('usa a variante principal por padrão e aceita as outras', () => {
    expect(mount(BotaoAcao).classes()).toContain('primario')
    const contorno = mount(BotaoAcao, { props: { variante: 'contorno', grande: true } })
    expect(contorno.classes()).toEqual(expect.arrayContaining(['contorno', 'grande']))
  })
})

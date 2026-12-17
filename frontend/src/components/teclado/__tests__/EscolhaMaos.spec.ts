import { beforeEach, describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { CHAVE_MAOS } from '@/stores/maos'
import EscolhaMaos from '../EscolhaMaos.vue'

beforeEach(() => {
  localStorage.clear()
})

describe('EscolhaMaos', () => {
  it('mostra as três posições, com a atual marcada, e troca no clique', async () => {
    const wrapper = mount(EscolhaMaos, { global: { plugins: [createPinia()] } })
    const marcada = () => wrapper.findAll('[aria-pressed="true"]').map((botao) => botao.text())
    expect(wrapper.findAll('button').map((botao) => botao.text())).toEqual([
      'do lado',
      'em cima',
      'embaixo',
    ])
    expect(marcada()).toEqual(['do lado'])

    await wrapper.findAll('button')[2]!.trigger('click')
    expect(marcada()).toEqual(['embaixo'])
    expect(localStorage.getItem(CHAVE_MAOS)).toBe('baixo')
  })
})

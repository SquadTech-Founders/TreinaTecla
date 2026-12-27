import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { teclar } from '@/__tests__/teclado'
import { cacaLetras } from '@/jogos/cacaLetras'
import type { Partida } from '@/jogos/tipos'
import { criarEstado } from '@/motor'
import { contextoCom } from '@/motor/__tests__/dados'
import AreaJogo from '../AreaJogo.vue'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('avisa o fim uma vez só, com a partida inteira, mesmo se a tela demorar a trocar', async () => {
  const wrapper = mount(AreaJogo, {
    props: {
      jogo: cacaLetras,
      pedido: {
        ctx: contextoCom({ JOGO_DURACAO_MS: 3000 }),
        aluno: criarEstado(),
        teclas: [...'asdf '],
      },
    },
    global: { plugins: [createPinia()] },
    attachTo: document.body,
  })
  teclar(wrapper.get('textarea').element, 'a', { t: 0 })
  for (let i = 0; i < 80; i++) {
    vi.advanceTimersByTime(100)
    await wrapper.vm.$nextTick()
  }
  expect(wrapper.emitted('terminou')).toHaveLength(1)
  const [partida] = wrapper.emitted('terminou')![0] as [Partida]
  expect(partida.digitacao.eventos).toHaveLength(1)
  expect(partida.tempoMs).toBeGreaterThanOrEqual(3000)
  expect(wrapper.find('.pausa').exists()).toBe(false) // acabou, e não pausou
  wrapper.unmount()
})

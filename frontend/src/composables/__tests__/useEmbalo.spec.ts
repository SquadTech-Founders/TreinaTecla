import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import { CTX, digitar } from '@/motor/__tests__/dados'
import { useProgressoStore } from '@/stores/progresso'
import { useEmbalo } from '../useEmbalo'

const Mostra = defineComponent(() => {
  const embalo = useEmbalo()
  return () => h('p', embalo.value)
})

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
})
afterEach(() => {
  vi.useRealTimers()
})

it('virou a noite sem sair da aba: a sessão que passou das 4h já conta no dia novo', async () => {
  vi.setSystemTime(new Date('2026-12-26T03:50:00'))
  salvarProgresso({
    sessoes: [
      {
        ...TESTE_REPROVADO,
        dia: '2026-12-25',
        iniciadaEm: new Date('2026-12-26T03:40:00').toISOString(),
        duracaoMs: 300_000,
      },
    ],
  })
  setActivePinia(createPinia())
  const wrapper = mount(Mostra)
  expect(wrapper.text()).toBe('1')

  vi.setSystemTime(new Date('2026-12-26T04:10:00'))
  // 151 letras, uma a cada 2 s: 5 minutos
  const eventos = digitar('a'.repeat(151), 2000)
  useProgressoStore().salvarSessao(CTX, eventos, { tipo: 'treino', nivelAjuda: 1, indice: 0 })
  await wrapper.vm.$nextTick()
  expect(wrapper.text()).toBe('2')
})

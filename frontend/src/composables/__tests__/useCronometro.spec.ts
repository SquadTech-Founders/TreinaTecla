import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { useCronometro } from '../useCronometro'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function montar(ligado = false) {
  const rodando = ref(ligado)
  let passou!: Readonly<ReturnType<typeof useCronometro>>
  const wrapper = mount(
    defineComponent({
      setup() {
        passou = useCronometro(rodando)
        return () => null
      },
    }),
  )
  return { rodando, wrapper, passou: () => Math.round(passou.value) }
}

describe('useCronometro', () => {
  it('só anda ligado, e continua de onde parou', () => {
    const { rodando, passou } = montar()
    vi.advanceTimersByTime(5000)
    expect(passou()).toBe(0)
    rodando.value = true
    vi.advanceTimersByTime(1250)
    rodando.value = false
    expect(passou()).toBe(1250) // conta também o pedaço depois da última atualização
    vi.advanceTimersByTime(60_000)
    expect(passou()).toBe(1250)
    rodando.value = true
    vi.advanceTimersByTime(1000)
    expect(passou()).toBe(2250)
  })

  it('já começa andando, se chegou ligado', () => {
    const { passou } = montar(true)
    vi.advanceTimersByTime(300)
    expect(passou()).toBe(300)
  })

  it('saiu da tela: não sobra relógio ligado', () => {
    const { wrapper } = montar(true)
    expect(vi.getTimerCount()).toBe(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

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
  let relogio!: ReturnType<typeof useCronometro>
  const wrapper = mount(
    defineComponent({
      setup() {
        relogio = useCronometro(rodando)
        return () => null
      },
    }),
  )
  return {
    rodando,
    wrapper,
    passou: () => Math.round(relogio.passou.value),
    atualizar: () => relogio.atualizar(),
  }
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

  it('atualizar põe o número em dia sem esperar, e parado não faz nada', () => {
    const { rodando, passou, atualizar } = montar(true)
    vi.advanceTimersByTime(150)
    expect(passou()).toBe(100)
    atualizar()
    expect(passou()).toBe(150)
    vi.advanceTimersByTime(50)
    expect(passou()).toBe(200) // o mesmo pedaço não conta duas vezes
    rodando.value = false
    vi.advanceTimersByTime(5000)
    atualizar()
    expect(passou()).toBe(200)
  })

  it('saiu da tela: não sobra relógio ligado', () => {
    const { wrapper } = montar(true)
    expect(vi.getTimerCount()).toBe(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

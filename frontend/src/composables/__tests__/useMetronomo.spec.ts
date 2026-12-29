import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { effectScope, nextTick, ref } from 'vue'
import { useMetronomo } from '../useMetronomo'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function ligar(andamentoInicial = 60) {
  const rodando = ref(true)
  const andamento = ref(andamentoInicial)
  const aoBater = vi.fn<() => void>()
  const escopo = effectScope()
  const batidas = escopo.run(() => useMetronomo(rodando, andamento, aoBater))!
  return { rodando, andamento, aoBater, batidas, escopo }
}

describe('useMetronomo', () => {
  it('60 por minuto = uma batida por segundo', () => {
    const { batidas, aoBater } = ligar()
    vi.advanceTimersByTime(999)
    expect(batidas.value).toBe(0)
    vi.advanceTimersByTime(1)
    expect(batidas.value).toBe(1)
    vi.advanceTimersByTime(9000)
    expect(aoBater).toHaveBeenCalledTimes(10)
  })

  it('um atraso não empurra as batidas seguintes', () => {
    const { batidas, aoBater } = ligar()
    aoBater.mockImplementationOnce(() => {
      // O navegador engasgou 300 ms na primeira
      vi.spyOn(performance, 'now').mockReturnValueOnce(performance.now() + 300)
    })
    vi.advanceTimersByTime(1000)
    vi.advanceTimersByTime(700)
    expect(batidas.value).toBe(2)
  })

  it('parou: não bate mais. Voltou: começa a conta de novo', async () => {
    const { rodando, batidas, aoBater } = ligar()
    vi.advanceTimersByTime(2500)
    rodando.value = false
    await nextTick()
    expect(batidas.value).toBe(0)
    vi.advanceTimersByTime(5000)
    expect(aoBater).toHaveBeenCalledTimes(2)

    rodando.value = true
    await nextTick()
    vi.advanceTimersByTime(1000)
    expect(batidas.value).toBe(1)
  })

  it('mudou o andamento: já bate no novo', async () => {
    const { andamento, aoBater } = ligar()
    andamento.value = 120
    await nextTick()
    vi.advanceTimersByTime(2000)
    expect(aoBater).toHaveBeenCalledTimes(4)
  })
})

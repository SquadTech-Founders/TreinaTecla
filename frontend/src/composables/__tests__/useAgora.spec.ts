import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { useAgora } from '../useAgora'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 22) })
})
afterEach(() => {
  vi.useRealTimers()
})

function montar() {
  let agora!: ReturnType<typeof useAgora>
  const wrapper = mount({
    setup() {
      agora = useAgora()
      return () => null
    },
  })
  return { wrapper, dia: () => agora.value.getDate() }
}

describe('useAgora', () => {
  it('atualiza quando a janela volta a ter foco, mesmo sem ter trocado de aba', () => {
    const { wrapper, dia } = montar()
    vi.setSystemTime(new Date(2026, 11, 29, 9))
    expect(dia()).toBe(28)
    window.dispatchEvent(new Event('focus'))
    expect(dia()).toBe(29)
    wrapper.unmount()
  })

  it('saiu da tela: para de escutar', () => {
    const { wrapper, dia } = montar()
    wrapper.unmount()
    vi.setSystemTime(new Date(2026, 11, 29, 9))
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
    expect(dia()).toBe(28)
  })
})

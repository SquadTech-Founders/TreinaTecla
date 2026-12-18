import { afterEach, describe, expect, it, vi } from 'vitest'

import { usarCelular } from '@/__tests__/aparelho'
import { ehTeclaFisica, telaDeToque } from '../fisico'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('tem teclado físico?', () => {
  it('separa o celular do computador pelo jeito principal de apontar', () => {
    expect(telaDeToque()).toBe(false)
    usarCelular()
    expect(telaDeToque()).toBe(true)
  })

  it('notebook com tela de toque é computador: o dedo é só um dos jeitos de apontar', () => {
    const original = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((regra) =>
      Object.assign(original(regra), { matches: /any-pointer|pointer: fine/.test(regra) }),
    )
    expect(telaDeToque()).toBe(false)
  })

  it.each(['KeyA', 'Semicolon', 'Space', 'Enter', 'F5'])('%s é tecla de verdade', (codigo) => {
    expect(ehTeclaFisica(codigo)).toBe(true)
  })

  it.each(['', 'Unidentified'])('o teclado da tela do celular ("%s") não conta', (codigo) => {
    expect(ehTeclaFisica(codigo)).toBe(false)
  })
})

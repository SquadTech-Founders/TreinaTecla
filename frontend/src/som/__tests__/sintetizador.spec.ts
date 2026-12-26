import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { usarAudioDeMentira } from '@/__tests__/audio'

/** O módulo guarda o AudioContext: cada teste começa com um novo. */
let tocar: (typeof import('../sintetizador'))['tocar']
beforeEach(async () => {
  vi.resetModules()
  tocar = (await import('../sintetizador')).tocar
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sintetizador', () => {
  it('a tecla e o erro soam diferentes', () => {
    const { tocados } = usarAudioDeMentira()
    tocar('tecla', 100)
    tocar('erro', 100)
    expect(tocados[0]?.onda).not.toBe(tocados[1]?.onda)
  })

  it('o volume muda a força, e no zero não sai nada', () => {
    const { tocados } = usarAudioDeMentira()
    tocar('tecla', 0)
    expect(tocados).toEqual([])
    tocar('tecla', 100)
    tocar('tecla', 50)
    expect(tocados[1]!.forca).toBeCloseTo(tocados[0]!.forca / 4)
  })

  it('o navegador deixou o áudio dormindo: acorda', () => {
    const { acordar } = usarAudioDeMentira({ estado: 'suspended' })
    tocar('tecla', 60)
    expect(acordar).toHaveBeenCalledOnce()
  })

  it('navegador sem Web Audio, ou que não deixa criar: fica mudo, sem quebrar o treino', () => {
    expect(() => tocar('tecla', 60)).not.toThrow()
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new DOMException('sem placa de som')
        }
      },
    )
    expect(() => tocar('erro', 60)).not.toThrow()
  })
})

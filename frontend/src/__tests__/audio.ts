// Ajudante dos testes: o Web Audio de mentira, que o jsdom não tem. Anota cada som que sairia.
import { vi } from 'vitest'

export interface SomTocado {
  onda: string
  /** A força no começo, já com o volume. */
  forca: number
}

/** Troca o AudioContext do navegador. Desfaça com vi.unstubAllGlobals(). */
export function usarAudioDeMentira({ estado = 'running' } = {}) {
  const tocados: SomTocado[] = []
  const acordar = vi.fn<() => Promise<void>>(async () => {})
  class AudioDeMentira {
    currentTime = 0
    destination = {}
    state = estado
    resume = acordar
    private forca = 0
    createOscillator() {
      const oscilador = {
        type: '',
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect: (proximo: unknown) => proximo,
        start: () => tocados.push({ onda: oscilador.type, forca: this.forca }),
        stop() {},
      }
      return oscilador
    }
    createGain() {
      return {
        gain: {
          setValueAtTime: (valor: number) => (this.forca = valor),
          exponentialRampToValueAtTime() {},
        },
        connect: (proximo: unknown) => proximo,
      }
    }
  }
  vi.stubGlobal('AudioContext', AudioDeMentira)
  return { tocados, acordar }
}

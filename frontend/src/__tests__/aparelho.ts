// Ajudante dos testes: troca o aparelho. Sem chamar isto, o teste roda num computador.
import { vi } from 'vitest'

/** Celular ou tablet: o jeito principal de apontar é o dedo. */
export function usarCelular() {
  const original = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((regra) =>
    Object.assign(original(regra), { matches: regra === '(pointer: coarse)' }),
  )
}

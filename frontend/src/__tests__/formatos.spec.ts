import { describe, expect, it } from 'vitest'

import { formatarPpm, formatarPrecisao, formatarTempo } from '../formatos'

describe('formatos', () => {
  it('precisão em porcentagem inteira', () => {
    expect(formatarPrecisao(0.964)).toBe('96%')
    expect(formatarPrecisao(1)).toBe('100%')
  })

  it('velocidade em PPM inteiro', () => {
    expect(formatarPpm(13.6)).toBe('14 PPM')
  })

  it('tempo em minutos e segundos', () => {
    expect(formatarTempo(102_000)).toBe('1:42')
    expect(formatarTempo(5_400)).toBe('0:05')
    expect(formatarTempo(59_700)).toBe('1:00')
  })
})

import { describe, expect, it } from 'vitest'

import { formatarPpm, formatarPrecisao, formatarPrecisaoExata, formatarTempo } from '../formatos'

describe('formatos', () => {
  it('precisão em porcentagem inteira', () => {
    expect(formatarPrecisao(0.964)).toBe('96%')
    expect(formatarPrecisao(1)).toBe('100%')
  })

  it('precisão exata: uma casa, sempre para baixo (95,96% ainda não é 96%)', () => {
    expect(formatarPrecisaoExata(0.9596)).toBe('95,9%')
    expect(formatarPrecisaoExata(0.96)).toBe('96%')
    expect(formatarPrecisaoExata(0.29)).toBe('29%') // 0.29 * 1000 dá 289.99999999999994
    expect(formatarPrecisaoExata(1)).toBe('100%')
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

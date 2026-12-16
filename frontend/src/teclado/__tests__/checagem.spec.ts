import { describe, expect, it } from 'vitest'

import { layoutPelaTecla } from '../checagem'

describe('layoutPelaTecla', () => {
  it('a tecla à direita do L fez Ç: é ABNT2 (com ou sem Caps Lock)', () => {
    expect(layoutPelaTecla('Semicolon', 'ç')).toBe('abnt2')
    expect(layoutPelaTecla('Semicolon', 'Ç')).toBe('abnt2')
  })

  it.each([
    ['US e US-Internacional', ';'],
    ['espanhol (n com til)', '\u00F1'],
    ['tecla de acento', ''],
  ])('fez outra coisa: é outro layout (%s)', (_, caractere) => {
    expect(layoutPelaTecla('Semicolon', caractere)).toBe('outro')
  })

  it('apertou outra tecla: ainda não dá pra saber, mesmo se sair ç', () => {
    expect(layoutPelaTecla('KeyL', 'l')).toBeNull()
    expect(layoutPelaTecla('Comma', 'ç')).toBeNull() // AltGr + vírgula, no US-Internacional
  })
})

import { describe, expect, it } from 'vitest'

import { separarCaracteres, soAcento } from '../acentos'

describe('separarCaracteres', () => {
  it('letra com acento do português é um caractere só', () => {
    const letras = 'áéíóúâêôãõàÁÉÍÓÚÂÊÔÃÕÀ'
    expect(separarCaracteres(letras)).toEqual([...letras])
  })

  it('aceita o texto com o acento separado da letra (outra forma do Unicode)', () => {
    expect(separarCaracteres('a\u0303')).toEqual(['ã'])
  })

  // Escritos como código (\u...), para o arquivo ter só caracteres comuns
  it.each([
    ['s com agudo', '\u015B', ['´', 's']],
    ['l com agudo', '\u013A', ['´', 'l']],
    ['n com til', '\u00F1', ['~', 'n']],
    ['e com crase', '\u00E8', ['`', 'e']],
    ['j com circunflexo', '\u0135', ['^', 'j']],
    ['a com trema', '\u00E4', ['\u00A8', 'a']],
    ['ç com agudo', '\u1E09', ['´', 'ç']], // a cedilha fica com a letra: o ç é uma tecla
  ])('%s não existe em português: vira acento e letra', (_, junto, separado) => {
    expect(separarCaracteres(junto)).toEqual(separado)
  })

  it('o resto passa igual: letra, ç, espaço, acento sozinho', () => {
    expect(separarCaracteres('aÇç ~´;')).toEqual(['a', 'Ç', 'ç', ' ', '~', '´', ';'])
    expect(separarCaracteres('')).toEqual([])
  })
})

describe('soAcento', () => {
  it('reconhece os cinco acentos do ABNT2, e só eles', () => {
    expect([...'´`~^\u00A8'].every(soAcento)).toBe(true)
    expect(['', 'a', 'ã', "'", '~a'].some(soAcento)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'

import { comSemente } from '@/motor/__tests__/dados'
import { respostaDaTecla, sequenciaDaCasa, TECLAS_DO_TESTE } from '../modulo0'

describe('sequência do "Testa a casa"', () => {
  it('pede as oito teclas da casa e o espaço', () => {
    expect(TECLAS_DO_TESTE.join('')).toBe('asdfjklç ')
  })

  it('cada tecla aparece o número de vezes pedido', () => {
    const sequencia = sequenciaDaCasa(2, comSemente(1))
    expect(sequencia).toHaveLength(18)
    for (const tecla of TECLAS_DO_TESTE) {
      expect(sequencia.filter((pedida) => pedida === tecla)).toHaveLength(2)
    }
  })

  it('nunca a mesma tecla duas vezes seguidas, nem na emenda das rodadas (500 sorteios)', () => {
    let emendasConsertadas = 0
    for (let semente = 1; semente <= 500; semente++) {
      const sequencia = sequenciaDaCasa(3, comSemente(semente))
      const coladas = sequencia.filter((tecla, i) => tecla === sequencia[i - 1])
      expect(coladas).toEqual([])
      // A troca na emenda precisa ter sido testada de verdade
      if (sequencia[9] === sequencia[7] || sequencia[18] === sequencia[16]) emendasConsertadas++
    }
    expect(emendasConsertadas).toBeGreaterThan(10)
  })

  it('varia de uma vez para outra', () => {
    const a = sequenciaDaCasa(2, comSemente(1)).join('')
    const b = sequenciaDaCasa(2, comSemente(2)).join('')
    expect(a).not.toBe(b)
  })
})

describe('resposta da tecla apertada', () => {
  it('vale a posição: a tecla à direita do L conta como Ç em qualquer layout', () => {
    expect(respostaDaTecla('ç', 'Semicolon')).toBe('certa')
    expect(respostaDaTecla('s', 'KeyS')).toBe('certa')
    expect(respostaDaTecla(' ', 'Space')).toBe('certa')
  })

  it('outra tecla de escrever é errada; ela só faz aparecer um recado', () => {
    expect(respostaDaTecla('s', 'KeyD')).toBe('errada')
    expect(respostaDaTecla('s', 'KeyL')).toBe('errada') // o erro de espelho
    expect(respostaDaTecla(' ', 'Quote')).toBe('errada') // o ~, vizinho do Ç
  })

  it('Tab, Shift, Enter e as setas ficam de fora', () => {
    for (const codigo of ['Tab', 'ShiftLeft', 'Enter', 'ArrowDown', 'Backspace', 'F5']) {
      expect(respostaDaTecla('s', codigo)).toBeNull()
    }
  })
})

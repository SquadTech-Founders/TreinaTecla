import { describe, expect, it } from 'vitest'

import { diaDoAluno, mediana, nomeTecla, somarDias, sortear, sortearPonderado } from '../util'
import { CTX } from './dados'

describe('diaDoAluno (RN16: o dia vira às 4h)', () => {
  // new Date(ano, mês - 1, dia, hora): horário local, igual ao do navegador do aluno
  it('treino à 1h da manhã conta para o dia anterior', () => {
    expect(diaDoAluno(CTX, new Date(2026, 11, 15, 1, 0))).toBe('2026-12-14')
  })

  it('às 4h já é o dia novo', () => {
    expect(diaDoAluno(CTX, new Date(2026, 11, 15, 4, 0))).toBe('2026-12-15')
  })

  it('na virada do ano, à meia-noite e meia ainda é 31 de dezembro', () => {
    expect(diaDoAluno(CTX, new Date(2027, 0, 1, 0, 30))).toBe('2026-12-31')
  })
})

describe('somarDias', () => {
  it('vira o mês e o ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('conhece o 29 de fevereiro do ano bissexto', () => {
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29')
    expect(somarDias('2027-02-28', 1)).toBe('2027-03-01')
  })

  it('também volta no tempo', () => {
    expect(somarDias('2026-12-01', -1)).toBe('2026-11-30')
  })
})

describe('nomeTecla', () => {
  it('letra maiúscula, e o espaço por extenso', () => {
    expect(nomeTecla('ç')).toBe('Ç')
    expect(nomeTecla(' ')).toBe('espaço')
  })
})

describe('mediana', () => {
  it('lista ímpar, lista par e lista vazia', () => {
    expect(mediana([300, 100, 200])).toBe(200)
    expect(mediana([400, 100, 200, 300])).toBe(250)
    expect(mediana([])).toBeNull()
  })
})

describe('sortear', () => {
  it('todos com a mesma chance, do primeiro ao último', () => {
    expect(sortear(['a', 's', 'd'], () => 0)).toBe('a')
    expect(sortear(['a', 's', 'd'], () => 0.5)).toBe('s')
    expect(sortear(['a', 's', 'd'], () => 0.999)).toBe('d')
  })

  it('lista vazia é erro de quem chamou', () => {
    expect(() => sortear([], () => 0)).toThrow('vazia')
  })
})

describe('sortearPonderado', () => {
  it('sorteia na proporção dos pesos', () => {
    // pesos 1 e 3: o sorteio cai no primeiro só no primeiro quarto
    expect(sortearPonderado(['a', 's'], [1, 3], () => 0.2)).toBe('a')
    expect(sortearPonderado(['a', 's'], [1, 3], () => 0.3)).toBe('s')
  })
})

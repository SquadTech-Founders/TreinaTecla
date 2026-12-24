import { describe, expect, it } from 'vitest'

import { CONFIG_PADRAO } from '@/motor'
import { CTX } from '@/motor/__tests__/dados'
import { degrausDaRevisao, oQueRevisar, quandoRevisar } from '../revisao'

const TARDE = new Date(2026, 11, 28, 15)
const MADRUGADA = new Date(2026, 11, 29, 1) // para o aluno, ainda é o dia 28

const degraus = (nivel: number, proxima: string, falhas = 0, agora = TARDE) =>
  degrausDaRevisao(CTX, { nivel, proxima, falhas }, agora).map((c) => c.quando ?? 'feito')

describe('degrausDaRevisao', () => {
  it('um carimbo por degrau da configuração (RN21)', () => {
    const titulos = (config = CONFIG_PADRAO) =>
      degrausDaRevisao({ ...CTX, config }, { nivel: 0, proxima: '2026-12-29', falhas: 0 }, TARDE)
        .map((c) => c.titulo)
        .join(', ')
    expect(titulos()).toBe('1 dia, 3 dias, 7 dias, 14 dias, 30 dias, 60 dias')
    expect(titulos({ ...CONFIG_PADRAO, INTERVALOS_REVISAO: [2, 5] })).toBe('2 dias, 5 dias')
  })

  it('os vencidos, o da vez com a data e os que faltam', () => {
    expect(degraus(2, '2027-01-02')).toEqual(['feito', 'feito', '02/01', 'falta', 'falta', 'falta'])
    expect(degraus(0, '2026-12-28')[0]).toBe('hoje')
    expect(degraus(0, '2026-12-20')[0]).toBe('hoje') // atrasada
    expect(degraus(0, '2026-12-29')[0]).toBe('amanhã')
    expect(degraus(0, '2026-12-29', 0, MADRUGADA)[0]).toBe('às 4h')
  })

  it('cada falha tira um carimbo; na manutenção, todos feitos', () => {
    expect(degraus(2, '2026-12-28', 1)).toEqual([
      'feito',
      'hoje',
      'falta',
      'falta',
      'falta',
      'falta',
    ])
    expect(degraus(6, '2027-03-28')).toEqual(Array(6).fill('feito'))
  })
})

it('quandoRevisar: hoje, amanhã ou a data', () => {
  expect(quandoRevisar(CTX, '2026-12-28', TARDE)).toBe('hoje')
  expect(quandoRevisar(CTX, '2026-12-29', TARDE)).toBe('amanhã, a partir das 4h')
  expect(quandoRevisar(CTX, '2026-12-29', MADRUGADA)).toBe('hoje, a partir das 4h')
  expect(quandoRevisar(CTX, '2026-12-31', TARDE)).toBe('dia 31/12')
})

it('oQueRevisar: a linha central ou o módulo, sem o detalhe', () => {
  expect(oQueRevisar(CTX.etapas[4]!)).toBe('a linha central')
  expect(oQueRevisar(CTX.etapas[0]!)).toBe('o Módulo 1 · ASDF')
})

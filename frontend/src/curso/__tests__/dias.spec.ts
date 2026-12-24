import { describe, expect, it } from 'vitest'

import { avancoDaEtapa, CONFIG_PADRAO } from '@/motor'
import { CTX } from '@/motor/__tests__/dados'
import { carimbosDosDias, proximoDia } from '../dias'

const TARDE = new Date(2026, 11, 28, 15)
const MADRUGADA = new Date(2026, 11, 29, 1) // para o aluno, ainda é o dia 28

const quando = (aprovados: string[], agora: Date) => {
  const avanco = avancoDaEtapa(CTX.etapas[4]!, aprovados, '')
  return carimbosDosDias(CTX, avanco, agora).map((c) => `${c.feito ? 'v ' : ''}${c.quando}`)
}

describe('proximoDia', () => {
  it('de dia é amanhã; de madrugada, antes da virada, ainda é hoje (RN16)', () => {
    expect(proximoDia(CTX, TARDE)).toBe('amanhã, a partir das 4h')
    expect(proximoDia(CTX, MADRUGADA)).toBe('hoje, a partir das 4h')
    expect(proximoDia(CTX, new Date(2026, 11, 29, 4))).toBe('amanhã, a partir das 4h')
  })

  it('a hora vem da configuração (RN21)', () => {
    const ctx = { ...CTX, config: { ...CONFIG_PADRAO, HORA_VIRADA_DIA: 5 } }
    expect(proximoDia(ctx, TARDE)).toBe('amanhã, a partir das 5h')
  })
})

describe('carimbosDosDias', () => {
  it('nenhum dia ainda: o primeiro dá para ganhar hoje', () => {
    expect(quando([], TARDE)).toEqual(['hoje', 'falta', 'falta'])
  })

  it('hoje já contou: o próximo é amanhã, ou às 4h para quem treina de madrugada', () => {
    expect(quando(['2026-12-28'], TARDE)).toEqual(['v 28/12', 'amanhã', 'falta'])
    expect(quando(['2026-12-28'], MADRUGADA)).toEqual(['v 28/12', 'às 4h', 'falta'])
  })

  it('outro dia contou: o próximo é hoje, e as datas saem em ordem', () => {
    expect(quando(['2026-12-27', '2026-12-20', '2026-12-27'], TARDE)).toEqual([
      'v 20/12',
      'v 27/12',
      'hoje',
    ])
  })
})

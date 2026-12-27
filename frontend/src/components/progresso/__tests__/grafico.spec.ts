import { describe, expect, it, vi } from 'vitest'

import { fileirasDosMarcos, montarGrafico, type DadosDoGrafico } from '../grafico'

const CORES = {
  linha: 'roxo',
  meta: 'verde',
  marco: 'cinza',
  texto: 'cinza',
  grade: 'borda',
  fonte: 'Arial',
}
const DADOS: DadosDoGrafico = {
  rotulos: ['01/12', '03/12'],
  valores: [91.04, 97],
  textos: ['91%', '97%'],
  meta: 96,
  marcos: [{ posicao: 1, texto: 'M2' }],
  eixo: { minimo: 85, maximo: 100, sufixo: '%' },
}

/** Roda o desenho das linhas de fundo num canvas de mentira: 10 px por dia, 1 px por unidade. */
function riscos(dados: DadosDoGrafico) {
  const linhas: { cor: string; de: number[]; ate: number[] }[] = []
  const ctx = {
    strokeStyle: '',
    save: vi.fn<() => void>(),
    restore: vi.fn<() => void>(),
    beginPath: vi.fn<() => void>(),
    stroke: vi.fn<() => void>(),
    setLineDash: vi.fn<(traco: number[]) => void>(),
    fillText: vi.fn<(texto: string, x: number, y: number) => void>(),
    moveTo: (...de: number[]) => linhas.push({ cor: ctx.strokeStyle, de, ate: [] }),
    lineTo: (...ate: number[]) => (linhas[linhas.length - 1]!.ate = ate),
  }
  const desenhar = montarGrafico(dados, CORES).plugins![0]!.beforeDatasetsDraw as unknown as (
    grafico: object,
  ) => void
  desenhar({
    ctx,
    chartArea: { left: 0, right: 100, top: 40, bottom: 200 },
    scales: {
      x: { getPixelForValue: (posicao: number) => posicao * 10 },
      y: { getPixelForValue: (valor: number) => valor },
    },
  })
  return { linhas, nomes: ctx.fillText.mock.calls.map(([texto, x]) => [texto, x]) }
}

describe('montarGrafico', () => {
  it('um ponto por dia, com o eixo pedido', () => {
    const { data, options } = montarGrafico(DADOS, CORES)
    expect(data.labels).toEqual(['01/12', '03/12'])
    expect(data.datasets[0]!.data).toEqual([91.04, 97])
    expect(options!.scales!.y).toMatchObject({ min: 85, max: 100 })
  })

  it('um dia só fica no meio; dias demais, só a linha', () => {
    const com = (quantos: number) => {
      const lista = Array.from({ length: quantos }, () => 1)
      const config = montarGrafico({ ...DADOS, rotulos: lista.map(String), valores: lista }, CORES)
      return [config.options!.scales!.x!.offset, config.data.datasets[0]!.pointRadius]
    }
    expect(com(1)).toEqual([true, 3])
    expect(com(40)).toEqual([false, 3])
    expect(com(41)).toEqual([false, 0])
  })

  it('a meta deitada e o começo do módulo em pé', () => {
    const { linhas, nomes } = riscos(DADOS)
    expect(linhas[0]).toEqual({ cor: 'verde', de: [0, 96], ate: [100, 96] })
    expect(linhas[1]).toMatchObject({ cor: 'cinza', ate: [10, 200] })
    expect(nomes).toEqual([['M2', 10]])
  })

  it('módulo que não cobra: sem a linha da meta', () => {
    expect(riscos({ ...DADOS, meta: null, marcos: [] }).linhas).toEqual([])
  })
})

it('nomes colados revezam entre duas fileiras', () => {
  const fileiras = fileirasDosMarcos([0, 20, 40, 100]).map(({ fileira }) => fileira)
  expect(fileiras).toEqual([0, 1, 0, 0])
})

import { describe, expect, it } from 'vitest'

import { compararComeco, desempenho, evolucaoPorDia, type SessaoMedida } from '../evolucao'
import { contextoCom, CTX } from './dados'

/** Uma sessão de 100 tentativas em 1 minuto: ppm = caracteres / 5. */
const sessao = (dia: number, acertos: number, ppm = 10): SessaoMedida => ({
  dia: `2026-12-${String(dia).padStart(2, '0')}`,
  acertos,
  erros: 100 - acertos,
  caracteres: ppm * 5,
  duracaoMs: 60_000,
})

describe('desempenho', () => {
  it('soma as teclas e o tempo: a sessão maior pesa mais', () => {
    const grande = {
      dia: '2026-12-01',
      acertos: 270,
      erros: 30,
      caracteres: 300,
      duracaoMs: 180_000,
    }
    expect(desempenho([sessao(1, 100, 40), grande])).toEqual({
      precisao: 370 / 400, // a média das duas daria 95%
      ppm: 25, // 500 caracteres em 4 minutos; a média das duas daria 30
    })
  })

  it('sem nenhuma tecla: null, e não NaN', () => {
    const vazia = { dia: '2026-12-01', acertos: 0, erros: 0, caracteres: 0, duracaoMs: 0 }
    expect(desempenho([])).toBeNull()
    expect(desempenho([vazia])).toBeNull()
    expect(evolucaoPorDia([vazia])).toEqual([])
  })
})

describe('evolucaoPorDia', () => {
  it('um ponto por dia treinado, na ordem, juntando as sessões do dia', () => {
    expect(evolucaoPorDia([sessao(9, 98, 14), sessao(3, 90, 8), sessao(9, 96, 16)])).toEqual([
      { dia: '2026-12-03', precisao: 0.9, ppm: 8 },
      { dia: '2026-12-09', precisao: 0.97, ppm: 15 },
    ])
  })
})

describe('compararComeco', () => {
  it('com um dia só, não há o que comparar', () => {
    expect(compararComeco(CTX, [])).toBeNull()
    expect(compararComeco(CTX, [sessao(1, 90), sessao(1, 99)])).toBeNull()
  })

  it('com poucos dias, compara menos de cada lado, sem repetir nenhum', () => {
    const mudou = compararComeco(CTX, [sessao(1, 90, 8), sessao(2, 50, 90), sessao(3, 95, 11)])
    expect(mudou?.precisao).toBeCloseTo(0.05)
    expect(mudou?.ppm).toBeCloseTo(3)
  })

  it('com muitos, os 3 primeiros contra os 3 últimos', () => {
    const sessoes = [90, 91, 92, 10, 10, 95, 96, 97].map((acertos, i) => sessao(i + 1, acertos))
    expect(compararComeco(CTX, sessoes)?.precisao).toBeCloseTo(0.05)
    const umDia = contextoCom({ EVOLUCAO_DIAS_COMPARADOS: 1 })
    expect(compararComeco(umDia, sessoes)?.precisao).toBeCloseTo(0.07)
  })

  it('quem caiu vê o número negativo', () => {
    expect(compararComeco(CTX, [sessao(1, 98), sessao(2, 93)])?.precisao).toBeCloseTo(-0.05)
  })
})

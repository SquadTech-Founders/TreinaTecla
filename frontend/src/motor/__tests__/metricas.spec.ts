import { describe, expect, it } from 'vitest'

import { criarEstado } from '../estado'
import { aplicarObservacoes } from '../metricas'
import { motivosParaNaoQualificar } from '../progressao'
import type { DadosSessao, Observacao } from '../tipos'
import { CTX, contextoCom, estadoTreinado } from './dados'

const acertos = (unidade: string, n: number): Observacao[] =>
  Array.from({ length: n }, () => ({ unidade, acertou: true, intervalo: null }))

describe('aplicarObservacoes (média móvel exponencial)', () => {
  it('tecla nova começa em 50% e precisa de 76 acertos seguidos para chegar a 95% (piso de volume)', () => {
    const depoisDe75 = aplicarObservacoes(CTX, criarEstado(), acertos('f', 75))
    const depoisDe76 = aplicarObservacoes(CTX, criarEstado(), acertos('f', 76))
    expect(depoisDe75.unidades.f?.precisao).toBeLessThan(0.95)
    expect(depoisDe76.unidades.f?.precisao).toBeGreaterThanOrEqual(0.95)
  })

  it('tempo: o primeiro intervalo vira a média; depois, cada novo pesa 10%', () => {
    const estado = aplicarObservacoes(CTX, criarEstado(), [
      { unidade: 'f', acertou: true, intervalo: 300 },
      { unidade: 'f', acertou: true, intervalo: 400 },
    ])
    expect(estado.unidades.f?.tempoMs).toBeCloseTo(310)
  })

  it('erro conta como tentativa, mas não mexe no tempo', () => {
    const estado = aplicarObservacoes(CTX, estadoTreinado(0), [
      { unidade: 'f', acertou: false, intervalo: null },
    ])
    expect(estado.unidades.f).toMatchObject({ tentativas: 501, acertos: 495, tempoMs: 200 })
  })

  it('devolve um estado novo e não mexe no que recebeu', () => {
    const estado = estadoTreinado(0)
    const antes = structuredClone(estado)
    const novo = aplicarObservacoes(CTX, estado, acertos('a', 10))
    expect(estado).toEqual(antes)
    expect(novo.unidades.a?.tentativas).toBe(510)
  })
})

// Achado 2 da simulação (doc 02, seção 11): com ALFA 0,05, um único erro
// derrubava uma tecla boa de 99% para 94% e reprovava o teste à toa.
describe('achado 2: a média da precisão não pode ser nervosa demais', () => {
  const umErroNoF: Observacao[] = [{ unidade: 'f', acertou: false, intervalo: null }]
  const testePerfeito: DadosSessao = {
    caracteres: 200,
    acertos: 200,
    erros: 0,
    precisao: 1,
    ppm: 40,
    taxaHesitacao: 0,
    duracaoMs: 60_000,
    porUnidade: {},
  }

  it('com ALFA 0,03, um erro isolado tira uns 3 pontos e não reprova o teste', () => {
    const estado = aplicarObservacoes(CTX, estadoTreinado(0), umErroNoF)
    expect(estado.unidades.f?.precisao).toBeCloseTo(0.9603)
    expect(motivosParaNaoQualificar(CTX, estado, testePerfeito, 0)).toEqual([])
  })

  it('com ALFA 0,05 (o valor antigo), a tecla caía para 94% e o teste perfeito reprovava', () => {
    const antigo = contextoCom({ ALFA_PRECISAO: 0.05 })
    const estado = aplicarObservacoes(antigo, estadoTreinado(0), umErroNoF)
    expect(estado.unidades.f?.precisao).toBeCloseTo(0.9405)
    expect(motivosParaNaoQualificar(antigo, estado, testePerfeito, 0)).toEqual([
      { tipo: 'teclas_instaveis', teclas: ['f'] },
    ])
  })
})

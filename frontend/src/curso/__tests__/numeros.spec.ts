import { describe, expect, it } from 'vitest'

import { CONFIG_PADRAO, type ResultadoSessao } from '@/motor'
import { ETAPAS } from '@/motor/__tests__/dados'
import { fraseDoQuePassou, numerosDoTeste } from '../numeros'

function resultado(mudancas: Partial<ResultadoSessao> = {}): ResultadoSessao {
  return {
    caracteres: 158,
    acertos: 155,
    erros: 3,
    precisao: 0.9789,
    ppm: 14.6,
    taxaHesitacao: 0.06,
    duracaoMs: 130_000,
    porUnidade: {},
    etapaId: 'asdf',
    tipo: 'teste',
    qualificou: true,
    motivos: [],
    avancou: false,
    progresso: null,
    porTecla: [],
    transicoesLentas: [],
    paraRecuperar: [],
    ...mudancas,
  }
}
const numeros = (r: ResultadoSessao, indice = 0) =>
  numerosDoTeste(r, ETAPAS[indice]!, CONFIG_PADRAO)

describe('numerosDoTeste', () => {
  it('módulo 1: cada número com a meta, e a velocidade sem meta (RN09)', () => {
    expect(numeros(resultado()).map((n) => [n.nome, n.valor, n.meta, n.passou])).toEqual([
      ['Precisão', '97,8%', 'meta 96%', true],
      ['Velocidade', '15 PPM', null, true],
      ['Travadas', '6%', 'máx. 8%', true],
      ['Caracteres', '158', 'mín. 150', true],
    ])
  })

  it('módulo 5 cobra velocidade: 14,6 aparece como 14, nunca como a meta', () => {
    const r = resultado({ motivos: [{ tipo: 'velocidade', ppm: 14.6, meta: 15 }] })
    expect(numeros(r, 4)[1]).toMatchObject({ valor: '14 PPM', meta: 'meta 15 PPM', passou: false })
  })

  it('faltou o que o motor diz que faltou', () => {
    const r = resultado({
      precisao: 0.9596,
      taxaHesitacao: 0.0804,
      motivos: [
        { tipo: 'precisao', precisao: 0.9596, meta: 0.96 },
        { tipo: 'travadas', taxa: 0.0804, maximo: 0.08 },
      ],
    })
    expect(numeros(r).map((n) => [n.valor, n.passou])).toEqual([
      ['95,9%', false],
      ['15 PPM', true],
      ['8,1%', false],
      ['158', true],
    ])
  })
})

describe('fraseDoQuePassou', () => {
  const frase = (motivos: ResultadoSessao['motivos']) =>
    fraseDoQuePassou(numeros(resultado({ motivos })))
  const PRECISAO = { tipo: 'precisao', precisao: 0.9, meta: 0.96 } as const
  const TRAVADAS = { tipo: 'travadas', taxa: 0.2, maximo: 0.08 } as const
  const CURTO = { tipo: 'teste_curto', caracteres: 90, minimo: 150 } as const

  it('junta o que passou, e não fala da velocidade que o módulo não cobra', () => {
    expect(frase([])).toBe(
      'Precisão (97,8%), travadas (6%) e tamanho (158 caracteres) passaram de boa',
    )
    expect(frase([PRECISAO])).toBe('Travadas (6%) e tamanho (158 caracteres) passaram de boa')
  })

  it('um só: singular, menos em "travadas"', () => {
    expect(frase([PRECISAO, TRAVADAS])).toBe('Tamanho (158 caracteres) passou de boa')
    expect(frase([PRECISAO, CURTO])).toBe('Travadas (6%) passaram de boa')
  })

  it('nada passou: sem frase', () => {
    expect(frase([PRECISAO, TRAVADAS, CURTO])).toBeNull()
  })
})

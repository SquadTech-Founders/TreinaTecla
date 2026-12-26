import { describe, expect, it } from 'vitest'

import { AULA_FEITA, aulasFeitasAte } from '@/__tests__/progresso'
import type { EstadoTecla, MetricaUnidade } from '@/motor'
import { CTX, estadoTreinado, ETAPAS, treinada } from '@/motor/__tests__/dados'
import {
  COR_DO_ESTADO,
  dicaDaTecla,
  ESTADOS,
  indiceEnsinado,
  nomeDoEstado,
  ritmoEmTexto,
} from '../mapa'

it('critério da H21: os 5 estados, cada um com a sua cor', () => {
  const daLegenda = ESTADOS.map((item) => item.estado)
  const todos: EstadoTecla[] = [
    'aquisicao',
    'desenvolvimento',
    'estavel',
    'consolidada',
    'recuperacao',
  ]
  expect(daLegenda).toEqual(todos)
  expect(new Set(Object.values(COR_DO_ESTADO)).size).toBe(5)
  expect(nomeDoEstado('desenvolvimento')).toBe('Em desenvolvimento')
})

describe('indiceEnsinado', () => {
  it('o módulo da vez só conta depois da aula dele (P05)', () => {
    expect(indiceEnsinado(ETAPAS, estadoTreinado(0), {})).toBe(-1)
    expect(indiceEnsinado(ETAPAS, estadoTreinado(0), AULA_FEITA)).toBe(0)
    expect(indiceEnsinado(ETAPAS, estadoTreinado(1), AULA_FEITA)).toBe(0)
    expect(indiceEnsinado(ETAPAS, estadoTreinado(1), aulasFeitasAte(2))).toBe(1)
  })

  it('aula pela metade não conta; curso concluído vai até o fim', () => {
    const pelaMetade = { asdf: { partesFeitas: 3, concluida: false } }
    expect(indiceEnsinado(ETAPAS, estadoTreinado(0), pelaMetade)).toBe(-1)
    expect(indiceEnsinado(ETAPAS, estadoTreinado(5), aulasFeitasAte(5))).toBe(4)
  })
})

it('ritmoEmTexto: só chama de lenta quem o motor chama', () => {
  expect(ritmoEmTexto(CTX, null)).toBe('—')
  expect(ritmoEmTexto(CTX, 1.5)).toBe('no ritmo')
  expect(ritmoEmTexto(CTX, 1.6)).toBe('1,6x mais lenta')
  expect(ritmoEmTexto(CTX, 2)).toBe('2x mais lenta')
})

describe('dicaDaTecla', () => {
  function dica(k: Partial<MetricaUnidade> | null) {
    const aluno = estadoTreinado(1)
    if (k) aluno.unidades.k = treinada(k)
    else delete aluno.unidades.k
    return dicaDaTecla(CTX, aluno, 'k')
  }
  const consolidadaEm = '2026-12-01'

  it.each([
    ['nunca treinou', null, 'ainda não treinou o K'],
    [
      'pouca prática, errando',
      { tentativas: 58, precisao: 0.89 },
      'tem pouca prática e a precisão',
    ],
    ['pouca prática, acertando', { tentativas: 58, precisao: 0.9 }, 'a partir de 75 tentativas'],
    ['muita prática, errando', { precisao: 0.89 }, 'ainda tá abaixo de 90%'],
    ['quase estável', { precisao: 0.93 }, 'falta a precisão chegar em 95%'],
    ['precisa, mas lenta', { tempoMs: 400 }, 'ainda pensa antes. Mais'],
    ['errando e lenta', { precisao: 0.93, tempoMs: 400 }, 'e o dedo ainda pensa'],
    ['estável', {}, 'provar nas revisões'],
    ['consolidada', { consolidadaEm }, 'Passou nas revisões'],
    ['caiu a precisão', { consolidadaEm, precisao: 0.91 }, 'menos de 92%'],
    ['ficou lenta', { consolidadaEm, tempoMs: 400 }, 'ficou mais lenta'],
  ])('%s', (_nome, k, texto) => {
    expect(dica(k)).toContain(texto)
  })
})

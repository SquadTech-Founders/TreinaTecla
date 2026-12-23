import { describe, expect, it } from 'vitest'

import { ETAPAS, estadoTreinado } from '@/motor/__tests__/dados'
import { indiceDaVez, nomeCurto, nomeSemDetalhe, situacaoDoModulo } from '../modulos'

const situacoes = (etapaAtual: number) =>
  ETAPAS.map((_, i) => situacaoDoModulo(ETAPAS, estadoTreinado(etapaAtual), i))

describe('módulos na Jornada', () => {
  it('começando: o 1 é o atual, e o resto fica trancado', () => {
    expect(situacoes(0)).toEqual(['atual', 'trancada', 'trancada', 'trancada', 'trancada'])
  })

  it('dominou o 1: o 2 chegou a vez, mas ainda não tem aula', () => {
    expect(situacoes(1)).toEqual(['dominada', 'em-breve', 'trancada', 'trancada', 'trancada'])
  })

  it('o treino é do módulo atual ou do último que tem aula', () => {
    expect(indiceDaVez(ETAPAS, estadoTreinado(0))).toBe(0)
    expect(indiceDaVez(ETAPAS, estadoTreinado(1))).toBe(0)
    expect(indiceDaVez(ETAPAS, estadoTreinado(5))).toBe(0) // curso concluído
    expect(indiceDaVez([], estadoTreinado(0))).toBe(0) // a API ainda não respondeu
  })

  it('nomes mais curtos, tirados do nome que vem da API', () => {
    expect(nomeSemDetalhe(ETAPAS[0]!)).toBe('Módulo 1 · ASDF')
    expect(nomeCurto(ETAPAS[1]!)).toBe('JKLÇ')
    expect(nomeCurto(ETAPAS[2]!)).toBe('Integração das duas mãos')
  })
})

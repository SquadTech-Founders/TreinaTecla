import { describe, expect, it } from 'vitest'

import { ETAPAS, estadoTreinado } from '@/motor/__tests__/dados'
import {
  cursoConcluido,
  indiceDaVez,
  moduloPedido,
  nomeCurto,
  nomeSemDetalhe,
  situacaoDoModulo,
} from '../modulos'

/** O catálogo com um módulo que ainda não tem aula escrita (como vai ser no M7). */
const COM_MODULO_6 = [...ETAPAS, { ...ETAPAS[1]!, id: 'ei', modulo: 6 }]

const situacoes = (etapaAtual: number) =>
  ETAPAS.map((_, i) => situacaoDoModulo(ETAPAS, estadoTreinado(etapaAtual), i))

describe('módulos na Jornada', () => {
  it('começando: o 1 é o atual, e o resto fica trancado', () => {
    expect(situacoes(0)).toEqual(['atual', 'trancada', 'trancada', 'trancada', 'trancada'])
  })

  it('dominou o 1: o 2 abre', () => {
    expect(situacoes(1)).toEqual(['dominada', 'atual', 'trancada', 'trancada', 'trancada'])
  })

  it('módulo sem aula escrita não abre, mesmo quando chega a vez dele', () => {
    expect(situacaoDoModulo(COM_MODULO_6, estadoTreinado(5), 5)).toBe('em-breve')
    expect(indiceDaVez(COM_MODULO_6, estadoTreinado(5))).toBe(4)
  })

  it('o treino é do módulo atual ou do último que tem aula', () => {
    expect(indiceDaVez(ETAPAS, estadoTreinado(0))).toBe(0)
    expect(indiceDaVez(ETAPAS, estadoTreinado(1))).toBe(1)
    expect(indiceDaVez(ETAPAS, estadoTreinado(5))).toBe(4) // curso concluído
    expect(indiceDaVez([], estadoTreinado(0))).toBe(0) // a API ainda não respondeu
  })

  it('o endereço só pode pedir módulo já dominado', () => {
    const aluno = estadoTreinado(2)
    expect(moduloPedido(ETAPAS, aluno, '1')).toBe(0)
    expect(moduloPedido(ETAPAS, aluno, '2')).toBe(1)
    for (const pedido of [undefined, '3', '4', '0', '9', 'x', '', ['1']])
      expect(moduloPedido(ETAPAS, aluno, pedido)).toBe(2)
  })

  it('curso concluído: passou em todos os módulos que existem', () => {
    expect(cursoConcluido(ETAPAS, estadoTreinado(4))).toBe(false)
    expect(cursoConcluido(ETAPAS, estadoTreinado(5))).toBe(true)
    expect(cursoConcluido([], estadoTreinado(0))).toBe(false) // a API ainda não respondeu
  })

  it('nomes mais curtos, tirados do nome que vem da API', () => {
    expect(nomeSemDetalhe(ETAPAS[0]!)).toBe('Módulo 1 · ASDF')
    expect(nomeCurto(ETAPAS[1]!)).toBe('JKLÇ')
    expect(nomeCurto(ETAPAS[2]!)).toBe('Integração das duas mãos')
  })
})

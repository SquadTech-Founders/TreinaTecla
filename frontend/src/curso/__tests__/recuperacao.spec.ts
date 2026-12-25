import { describe, expect, it } from 'vitest'

import type { Conteudo, ItemConteudo, ParteRecuperacao } from '@/motor'
import { recuperacaoDe, tituloDaRecuperacao, trechosDaRecuperacao } from '../recuperacao'

describe('o nome da recuperação', () => {
  it('diz as teclas, com vírgula e "e"', () => {
    expect(recuperacaoDe(['k'])).toBe('recuperação do K')
    expect(recuperacaoDe(['k', 'ç'])).toBe('recuperação do K e do Ç')
    expect(recuperacaoDe(['k', 'ç', 'j'])).toBe('recuperação do K, do Ç e do J')
    expect(tituloDaRecuperacao(['k', 'j'])).toBe('Recuperação do K e do J')
  })
})

describe('trechosDaRecuperacao', () => {
  const item = (texto: string, parte: ParteRecuperacao): ItemConteudo => ({
    texto,
    tipo: 'motor',
    parte,
  })
  const conteudo = (itens: ItemConteudo[]): Conteudo => ({
    texto: itens.map((i) => i.texto).join(' '),
    itens,
  })

  it('cada parte acaba no espaço depois do último item dela', () => {
    const itens = [item('kj', 'vizinhas'), item('lk', 'vizinhas'), item('kd', 'maos')]
    // "kj lk " são 6 caracteres; "kd", com o espaço que viria depois, vai até o 9
    expect(trechosDaRecuperacao(conteudo(itens))).toEqual([
      { parte: 'vizinhas', fim: 6 },
      { parte: 'maos', fim: 9 },
    ])
  })

  it('texto vazio não tem trecho', () => {
    expect(trechosDaRecuperacao(conteudo([]))).toEqual([])
  })
})

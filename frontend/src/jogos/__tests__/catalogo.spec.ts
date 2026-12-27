import { describe, expect, it } from 'vitest'

import { TESTE_REPROVADO } from '@/__tests__/progresso'
import type { SessaoSalva } from '@/progresso/formato'
import { JOGOS, recordeDe } from '../catalogo'

const partida = (jogo: string, pontos: number): SessaoSalva => ({
  ...TESTE_REPROVADO,
  tipo: 'jogo',
  jogo,
  pontos,
})

describe('catálogo dos jogos', () => {
  it('as regras são do mesmo jogo do cartão', () => {
    const prontos = JOGOS.filter((jogo) => jogo.regras)
    expect(prontos.map((jogo) => jogo.id)).toEqual(['caca-letras'])
    for (const { id, habilidade, regras } of prontos) {
      expect(regras).toMatchObject({ id, habilidade })
    }
  })
})

describe('recordeDe', () => {
  it('a maior pontuação daquele jogo, em qualquer ordem', () => {
    const sessoes = [
      partida('caca-letras', 90),
      partida('caca-letras', 340),
      TESTE_REPROVADO,
      partida('chuva-palavras', 999),
      partida('caca-letras', 200),
    ]
    expect(recordeDe(sessoes, 'caca-letras')).toBe(340)
    expect(recordeDe(sessoes, 'torre-precisao')).toBeNull()
  })

  it('fez zero ponto: jogou, e o recorde é zero', () => {
    expect(recordeDe([partida('caca-letras', 0)], 'caca-letras')).toBe(0)
  })
})

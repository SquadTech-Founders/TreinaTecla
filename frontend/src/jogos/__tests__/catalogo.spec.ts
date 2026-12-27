import { describe, expect, it } from 'vitest'

import { TESTE_REPROVADO } from '@/__tests__/progresso'
import type { SessaoSalva } from '@/progresso/formato'
import { JOGOS, MODO_DIFICEIS, modoAberto, recordeDe } from '../catalogo'

const partida = (jogo: string, pontos: number): SessaoSalva => ({
  ...TESTE_REPROVADO,
  tipo: 'jogo',
  jogo,
  pontos,
})

describe('catálogo dos jogos', () => {
  const prontos = JOGOS.filter((jogo) => jogo.modos.length > 0)
  const modos = prontos.flatMap((jogo) => jogo.modos.map((modo) => ({ jogo, modo })))

  it('o Caça às letras tem 8 modos, e os outros dois ainda não ficaram prontos', () => {
    expect(prontos.map((jogo) => jogo.id)).toEqual(['caca-letras'])
    expect(modos).toHaveLength(8)
  })

  it('cada modo tem endereço e id só dele, e o id cabe na API', () => {
    expect(new Set(modos.map(({ modo }) => modo.endereco)).size).toBe(modos.length)
    expect(new Set(modos.map(({ modo }) => modo.regras.id)).size).toBe(modos.length)
    for (const { jogo, modo } of modos) {
      expect(modo.regras.id.startsWith(jogo.id)).toBe(true)
      expect(modo.regras.habilidade).toBe(jogo.habilidade)
      expect(modo.regras.id).toMatch(/^[a-z]+(-[a-z]+)*$/) // o SessaoDto e o formato.ts cobram isto
      expect(modo.regras.id.length).toBeLessThanOrEqual(30)
    }
  })

  it('o endereço e as regras são do mesmo modo', () => {
    const [primeiro, ...outros] = modos.map(({ modo }) => modo)
    expect(primeiro).toMatchObject({ endereco: 'relogio', regras: { id: 'caca-letras' } })
    for (const { endereco, regras } of outros) expect(regras.id).toBe(`caca-letras-${endereco}`)
    expect(modos.some(({ modo }) => modo.endereco === MODO_DIFICEIS)).toBe(true)
  })

  it('os textos dizem os números da configuração', () => {
    const texto = (endereco: string) =>
      modos.find(({ modo }) => modo.endereco === endereco)!.modo.descricao
    expect(texto('relogio')).toContain('2 minutos.')
    expect(texto('relampago')).toContain('30 segundos')
    expect(texto('tranquilo')).toContain('40 letras')
    expect(texto('dificeis')).toContain('2 minutos só')
  })

  it('só o Duas mãos espera a mão direita', () => {
    const fechados = (teclas: string) =>
      modos.filter(({ modo }) => !modoAberto(modo, [...teclas])).map(({ modo }) => modo.endereco)
    expect(fechados('asdf ')).toEqual(['duas-maos'])
    expect(fechados('asdfjklç ')).toEqual([])
  })
})

describe('recordeDe', () => {
  it('a maior pontuação daquele modo, em qualquer ordem', () => {
    const sessoes = [
      partida('caca-letras', 90),
      partida('caca-letras', 340),
      TESTE_REPROVADO,
      partida('caca-letras-relampago', 999),
      partida('caca-letras', 200),
    ]
    expect(recordeDe(sessoes, 'caca-letras')).toBe(340)
    expect(recordeDe(sessoes, 'caca-letras-pisca')).toBeNull()
  })

  it('fez zero ponto: jogou, e o recorde é zero', () => {
    expect(recordeDe([partida('caca-letras', 0)], 'caca-letras')).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'

import { TESTE_REPROVADO } from '@/__tests__/progresso'
import { criarEstado } from '@/motor'
import { CTX, PALAVRAS_EXEMPLO, PALAVRAS_MODULO_1 } from '@/motor/__tests__/dados'
import type { SessaoSalva } from '@/progresso/formato'
import { JOGOS, MODO_DIFICEIS, modoAberto, recordeDe } from '../catalogo'
import type { IdDoJogo } from '../tipos'

const partida = (jogo: string, pontos: number): SessaoSalva => ({
  ...TESTE_REPROVADO,
  tipo: 'jogo',
  jogo,
  pontos,
})

describe('catálogo dos jogos', () => {
  const prontos = JOGOS.filter((jogo) => jogo.modos.length > 0)
  const modos = prontos.flatMap((jogo) => jogo.modos.map((modo) => ({ jogo, modo })))

  const modosDe = (id: IdDoJogo) => JOGOS.find((jogo) => jogo.id === id)!.modos

  it('o Caça às letras tem 8 modos, a Chuva tem 10, e a Torre ainda não ficou pronta', () => {
    expect(JOGOS.map((jogo) => jogo.modos.length)).toEqual([8, 10, 0])
  })

  it('cada modo tem endereço e id só dele, e o id cabe na API', () => {
    for (const jogo of prontos) {
      expect(new Set(jogo.modos.map((modo) => modo.endereco)).size).toBe(jogo.modos.length)
    }
    expect(new Set(modos.map(({ modo }) => modo.regras.id)).size).toBe(modos.length)
    for (const { jogo, modo } of modos) {
      expect(modo.regras.id.startsWith(jogo.id)).toBe(true)
      expect(modo.regras.habilidade).toBe(jogo.habilidade)
      expect(modo.regras.id).toMatch(/^[a-z]+(-[a-z]+)*$/) // o SessaoDto e o formato.ts cobram isto
      expect(modo.regras.id.length).toBeLessThanOrEqual(30)
    }
  })

  it('o endereço e as regras são do mesmo modo', () => {
    for (const { id, modos } of prontos) {
      const [primeiro, ...outros] = modos
      expect(primeiro!.regras.id).toBe(id)
      for (const { endereco, regras } of outros) expect(regras.id).toBe(`${id}-${endereco}`)
      expect(modos.some((modo) => modo.endereco === MODO_DIFICEIS)).toBe(true)
    }
  })

  it('os textos dizem os números da configuração', () => {
    const texto = (endereco: string, jogo: IdDoJogo = 'caca-letras') =>
      modosDe(jogo).find((modo) => modo.endereco === endereco)!.descricao
    expect(texto('relogio')).toContain('2 minutos.')
    expect(texto('relampago')).toContain('30 segundos')
    expect(texto('tranquilo')).toContain('40 letras')
    expect(texto('dificeis')).toContain('2 minutos só')
    expect(texto('classica', 'chuva-palavras')).toContain('2 minutos e 3 vidas')
    expect(texto('relampago', 'chuva-palavras')).toContain('30 segundos')
    expect(texto('tempestade', 'chuva-palavras')).toContain('com 3 vidas?')
    expect(texto('garoa', 'chuva-palavras')).toContain('20 palavras')
    expect(texto('grandes', 'chuva-palavras')).toContain('5 letras')
  })

  describe('o que ainda não abre', () => {
    const fechados = (jogo: IdDoJogo, teclas: string, palavras: readonly string[]) => {
      const pedido = { ctx: CTX, aluno: criarEstado(), teclas: [...teclas], palavras }
      return modosDe(jogo)
        .filter((modo) => !modoAberto(modo, pedido))
        .map((modo) => modo.endereco)
    }

    it('no Caça, só o Duas mãos espera a mão direita', () => {
      expect(fechados('caca-letras', 'asdf ', [])).toEqual(['duas-maos'])
      expect(fechados('caca-letras', 'asdfjklç ', [])).toEqual([])
    })

    it('na Chuva, depois do Módulo 1: Duas mãos e Gotas grandes esperam mais palavras', () => {
      expect(fechados('chuva-palavras', 'asdf ', PALAVRAS_MODULO_1)).toEqual([
        'duas-maos',
        'grandes',
      ])
      expect(fechados('chuva-palavras', 'asdfjklç ', PALAVRAS_EXEMPLO)).toEqual([])
    })

    it('com menos de 8 palavras, a Chuva inteira espera', () => {
      const teclas = 'asdf '
      expect(fechados('chuva-palavras', teclas, PALAVRAS_MODULO_1.slice(0, 7))).toHaveLength(10)
      expect(fechados('chuva-palavras', teclas, PALAVRAS_MODULO_1.slice(0, 8))).toHaveLength(2)
    })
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

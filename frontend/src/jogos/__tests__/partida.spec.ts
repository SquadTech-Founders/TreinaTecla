import { describe, expect, it } from 'vitest'

import { criarEstado, type ItemConteudo } from '@/motor'
import { CTX } from '@/motor/__tests__/dados'
import { iniciarPartida, passarTempo, teclarNaPartida, type PedidoInicial } from '../partida'
import type { Jogo, Lance, Partida, PedidoDeConteudo } from '../tipos'

const PEDIDO: PedidoInicial = { ctx: CTX, aluno: criarEstado(), teclas: [...'asdf '] }

/** Um jogo que anota o que o motor de jogos pede e conta para ele. */
function jogoDeMentira(texto = 'asdfasdf') {
  const pedidos: PedidoDeConteudo[] = []
  const lances: Lance[] = []
  const jogo: Jogo = {
    id: 'caca-letras',
    habilidade: 'localizacao',
    letrasSoltas: true,
    pedirConteudo(pedido) {
      pedidos.push(pedido)
      return [...texto].map((letra): ItemConteudo => ({ texto: letra, tipo: 'motor' }))
    },
    comecar: () => ({
      pontos: 0,
      sequencia: 0,
      melhorSequencia: 0,
      certas: 0,
      limiteMs: null,
      prazoMs: null,
    }),
    aoTeclar(_ctx, placar, lance) {
      lances.push(lance)
      return { ...placar, pontos: placar.pontos + 1 }
    },
    fim: () => null,
    faltam: () => null,
  }
  const teclar = (partida: Partida, letras: string) =>
    [...letras].reduce((p, letra, i) => teclarNaPartida(jogo, PEDIDO, p, letra, i * 300), partida)
  return { jogo, pedidos, lances, teclar }
}

describe('motor de jogos', () => {
  it('conta para o jogo o que cada tecla foi', () => {
    const { jogo, lances, teclar } = jogoDeMentira()
    const partida = teclar(iniciarPartida(jogo, PEDIDO), 'axxsd')
    expect(lances.map((lance) => lance.jogada)).toEqual([
      'certa',
      'erro',
      'repetido',
      'corrigida',
      'certa',
    ])
    expect(partida.placar.pontos).toBe(5)
    expect(partida.digitacao.posicao).toBe(3)
  })

  it('está acabando: pede mais, dizendo qual foi o último item, e nunca falta letra', () => {
    const { jogo, pedidos, teclar } = jogoDeMentira()
    const inicio = iniciarPartida(jogo, PEDIDO)
    expect(pedidos).toHaveLength(1)
    expect(teclar(inicio, 'as').digitacao.alvos).toHaveLength(8)
    const depois = teclar(inicio, 'asd')
    expect(depois.digitacao.alvos.join('')).toBe('asdfasdfasdfasdf')
    expect(pedidos).toHaveLength(2)
    expect(pedidos[1]).toMatchObject({ teclas: PEDIDO.teclas, anterior: { texto: 'f' } })
  })

  it('conta quanto a pessoa levou em cada letra; no erro, a conta continua até a certa', () => {
    const { jogo, lances } = jogoDeMentira()
    let partida = iniciarPartida(jogo, PEDIDO)
    const lancesDados: [string, number][] = [
      ['a', 0],
      ['s', 700],
      ['x', 1000],
      ['d', 1900],
      ['f', 2000],
    ]
    for (const [letra, ms] of lancesDados) {
      partida = teclarNaPartida(jogo, PEDIDO, passarTempo(partida, ms), letra, ms)
    }
    expect(lances.map((lance) => lance.levouMs)).toEqual([0, 700, 300, 1200, 100])
    expect(lances.map((lance) => lance.tempoMs)).toEqual([0, 700, 1000, 1900, 2000])
  })

  it('jogo sem conteúdo é erro de quem escreveu o jogo', () => {
    expect(() => iniciarPartida(jogoDeMentira('').jogo, PEDIDO)).toThrow('conteúdo')
  })
})

import { describe, expect, it } from 'vitest'

import { analisarSessao, criarEstado, pausarDigitacao, type ItemConteudo } from '@/motor'
import { comSemente, contextoCom, CTX } from '@/motor/__tests__/dados'
import { cacaLetras } from '../cacaLetras'
import { iniciarPartida, passarTempo, teclarNaPartida, type PedidoInicial } from '../partida'
import type { Jogada, Jogo, Partida, PedidoDeConteudo } from '../tipos'

const PEDIDO: PedidoInicial = { ctx: CTX, aluno: criarEstado(), teclas: [...'asdf '] }

/** Um jogo que anota o que o motor de jogos pede e conta para ele. */
function jogoDeMentira(texto = 'asdfasdf') {
  const pedidos: PedidoDeConteudo[] = []
  const jogadas: Jogada[] = []
  const jogo: Jogo = {
    id: 'caca-letras',
    habilidade: 'localizacao',
    letrasSoltas: true,
    pedirConteudo(pedido) {
      pedidos.push(pedido)
      return [...texto].map((letra): ItemConteudo => ({ texto: letra, tipo: 'motor' }))
    },
    aoTeclar(_ctx, placar, jogada) {
      jogadas.push(jogada)
      return { ...placar, pontos: placar.pontos + 1 }
    },
    terminou: () => false,
  }
  const teclar = (partida: Partida, letras: string) =>
    [...letras].reduce((p, letra, i) => teclarNaPartida(jogo, PEDIDO, p, letra, i * 300), partida)
  return { jogo, pedidos, jogadas, teclar }
}

describe('motor de jogos', () => {
  it('conta para o jogo o que cada tecla foi', () => {
    const { jogo, jogadas, teclar } = jogoDeMentira()
    const partida = teclar(iniciarPartida(jogo, PEDIDO), 'axxsd')
    expect(jogadas).toEqual(['certa', 'erro', 'repetido', 'corrigida', 'certa'])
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

  it('jogo sem conteúdo é erro de quem escreveu o jogo', () => {
    expect(() => iniciarPartida(jogoDeMentira('').jogo, PEDIDO)).toThrow('conteúdo')
  })
})

describe('Caça às letras', () => {
  const pedido: PedidoInicial = { ...PEDIDO, rng: comSemente(1) }

  /** Joga um segundo por tecla. acerta(n) diz se a n-ésima letra sai certa de primeira. */
  function jogar(quantas: number, acerta: (n: number) => boolean) {
    let partida = iniciarPartida(cacaLetras, pedido)
    let t = 0
    for (let n = 0; n < quantas; n++) {
      const letra = partida.digitacao.alvos[partida.digitacao.posicao]!
      const errada = letra === 'a' ? 's' : 'a'
      for (const tecla of acerta(n) ? [letra] : [errada, letra]) {
        partida = teclarNaPartida(cacaLetras, pedido, partida, tecla, (t += 1000))
      }
    }
    return partida
  }

  it('acertar de primeira dá ponto e aumenta a sequência', () => {
    expect(jogar(3, () => true).placar).toEqual({ pontos: 30, sequencia: 3, melhorSequencia: 3 })
  })

  it('errar tira ponto e quebra a sequência; corrigir não devolve', () => {
    expect(jogar(6, (n) => n !== 4).placar).toEqual({
      pontos: 5 * 10 - 20,
      sequencia: 1,
      melhorSequencia: 4,
    })
  })

  it('os pontos nunca ficam negativos', () => {
    expect(jogar(4, () => false).placar).toMatchObject({ pontos: 0, sequencia: 0 })
  })

  it('errar pesa mais que demorar (P01): metade das letras sem erro ganha do dobro errando 1 em 5', () => {
    const calma = jogar(50, () => true).placar.pontos
    const correria = jogar(100, (n) => n % 5 !== 0).placar.pontos
    expect(calma).toBeGreaterThan(correria)
  })

  it('apertar tudo até acertar não rende nada', () => {
    let partida = iniciarPartida(cacaLetras, pedido)
    for (let i = 0; i < 400; i++) {
      partida = teclarNaPartida(cacaLetras, pedido, partida, 'asdf'[i % 4]!, i * 50)
    }
    expect(partida.placar.pontos).toBeLessThan(50)
  })

  it('critério da H23: só letra ensinada, nunca a mesma em seguida, e os eventos são os do motor', () => {
    const { digitacao } = jogar(200, (n) => n % 10 !== 0)
    expect(digitacao.alvos.every((letra) => 'asdf'.includes(letra))).toBe(true)
    expect(digitacao.alvos.some((letra, i) => letra === digitacao.alvos[i - 1])).toBe(false)
    expect(analisarSessao(CTX, digitacao.eventos)).toMatchObject({ acertos: 180, erros: 20 })
  })

  it('acaba no tempo da configuração, e não antes', () => {
    const ctx = contextoCom({ JOGO_DURACAO_MS: 5000 })
    const partida = iniciarPartida(cacaLetras, pedido)
    expect(cacaLetras.terminou(ctx, passarTempo(partida, 4999))).toBe(false)
    expect(cacaLetras.terminou(ctx, passarTempo(partida, 5000))).toBe(true)
  })

  it('a pausa não estraga a partida', () => {
    const partida = jogar(2, () => true)
    const pausada = { ...partida, digitacao: pausarDigitacao(partida.digitacao) }
    const letra = pausada.digitacao.alvos[2]!
    const { placar } = teclarNaPartida(cacaLetras, pedido, pausada, letra, 2500)
    expect(placar.sequencia).toBe(3)
  })
})

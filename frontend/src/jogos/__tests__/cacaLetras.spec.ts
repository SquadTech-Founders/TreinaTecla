import { describe, expect, it } from 'vitest'

import { analisarSessao, criarEstado, pausarDigitacao, type ConfigMotor } from '@/motor'
import { comSemente, contextoCom, CTX, estadoTreinado, treinada } from '@/motor/__tests__/dados'
import {
  contraORelogio,
  duasMaos,
  pisca,
  relampago,
  semErrar,
  soAsDificeis,
  sobrevivencia,
  tranquilo,
  type ModoDaCaca,
} from '../cacaLetras'
import { JOGOS } from '../catalogo'
import { iniciarPartida, passarTempo, teclarNaPartida } from '../partida'
import type { Partida, PedidoDeConteudo } from '../tipos'

const C = CTX.config

interface Opcoes {
  /** Quanto a pessoa leva em cada letra. */
  ritmoMs?: number
  /** Diz se a n-ésima letra sai certa de primeira. */
  acerta?: (n: number) => boolean
  pedido?: Partial<PedidoDeConteudo>
}

/** Uma pessoa jogando, com o relógio em dia como na tela. Para quando a partida acaba. */
function jogador(
  modo: ModoDaCaca,
  { ritmoMs = 500, acerta = () => true, pedido = {} }: Opcoes = {},
) {
  const inteiro: PedidoDeConteudo = {
    ctx: CTX,
    aluno: criarEstado(),
    teclas: [...'asdfjklç '],
    palavras: [],
    rng: comSemente(1),
    ...pedido,
  }
  let partida = iniciarPartida(modo, inteiro)
  const letra = () => partida.digitacao.alvos[partida.digitacao.posicao]!
  const acabou = () => modo.fim(inteiro.ctx, partida)
  function apertar(tecla: string, ms = ritmoMs) {
    const agora = partida.digitacao.eventos.length > 0 ? partida.tempoMs + ms : 0
    partida = passarTempo(modo, inteiro, partida, agora)
    if (acabou()) return
    partida = teclarNaPartida(modo, inteiro, partida, tecla, agora)
  }
  const errar = (ms?: number) => apertar(letra() === 'a' ? 's' : 'a', ms)
  function jogar(quantas = Infinity): Partida {
    for (let n = 0; n < quantas && !acabou(); n++) {
      if (!acerta(n)) errar()
      if (!acabou()) apertar(letra())
    }
    return partida
  }
  const esperar = (ms: number) =>
    (partida = passarTempo(modo, inteiro, partida, partida.tempoMs + ms))
  return {
    ctx: inteiro.ctx,
    letra,
    acabou,
    apertar,
    acertar: (ms?: number) => apertar(letra(), ms),
    errar,
    jogar,
    esperar,
    partida: () => partida,
    placar: () => partida.placar,
  }
}

const comConfig = (ajustes: Partial<ConfigMotor>) => ({ ctx: contextoCom(ajustes) })

const modos = JOGOS[0]!.modos.map(({ regras }) => regras as ModoDaCaca)

describe('todos os modos do Caça às letras', () => {
  it.each(modos)('$id: só letra ensinada, nunca o espaço nem a mesma em seguida (RN01)', (modo) => {
    const { alvos } = jogador(modo).jogar().digitacao
    expect(alvos.every((letra) => 'asdfjklç'.includes(letra))).toBe(true)
    expect(alvos.some((letra, i) => letra === alvos[i - 1])).toBe(false)
  })

  it.each(modos)('$id: errar pesa mais que demorar (P01)', (modo) => {
    // A calma vai na metade da velocidade; a correria erra 1 em cada 5
    const calma = jogador(modo, { ritmoMs: 1000 }).jogar().placar.pontos
    const correria = jogador(modo, { acerta: (n) => n % 5 !== 4 }).jogar().placar.pontos
    expect(calma).toBeGreaterThan(correria)
  })

  it.each(modos)('$id: apertar tudo até acertar não rende nada', (modo) => {
    const { acabou, apertar, placar } = jogador(modo, { ritmoMs: 50 })
    for (let i = 0; i < 3000 && !acabou(); i++) apertar('asdfjklç'[i % 8]!)
    expect(placar().pontos).toBeLessThan(60)
  })

  it.each(modos)('$id: a partida sempre acaba, até a de quem nunca erra', (modo) => {
    const jogo = jogador(modo, { ritmoMs: 300 })
    jogo.jogar(2000)
    expect(jogo.acabou()).not.toBeNull()
  })
})

describe('os pontos', () => {
  it('certa de primeira dá ponto; o erro tira e quebra a sequência; corrigir não devolve', () => {
    const { placar, acertar, errar } = jogador(contraORelogio)
    for (let i = 0; i < 4; i++) acertar()
    expect(placar()).toMatchObject({ pontos: 40, sequencia: 4, certas: 4 })
    errar()
    errar() // de novo na mesma letra: conta uma vez só (RN07)
    acertar()
    expect(placar()).toMatchObject({ pontos: 20, sequencia: 0, melhorSequencia: 4, certas: 4 })
    acertar()
    expect(placar()).toMatchObject({ pontos: 30, sequencia: 1, melhorSequencia: 4, certas: 5 })
  })

  it('nunca ficam negativos', () => {
    expect(jogador(contraORelogio, { acerta: () => false }).jogar(4).placar.pontos).toBe(0)
  })

  it('os eventos são os do motor', () => {
    const { digitacao } = jogador(contraORelogio, { acerta: (n) => n % 10 !== 9 }).jogar(100)
    expect(analisarSessao(CTX, digitacao.eventos)).toMatchObject({ acertos: 90, erros: 10 })
  })

  it('o sorteio é o de quem pediu: a mesma semente dá a mesma partida', () => {
    const letras = (semente: number) =>
      jogador(contraORelogio, { pedido: { rng: comSemente(semente) } }).partida().digitacao.alvos
    expect(letras(4)).toEqual(letras(4))
    expect(letras(4)).not.toEqual(letras(5))
  })

  it('a pausa não estraga a partida', () => {
    const jogo = jogador(contraORelogio)
    jogo.jogar(2)
    const pausada = {
      ...jogo.partida(),
      digitacao: pausarDigitacao(jogo.partida().digitacao),
    }
    const pedido = { ctx: CTX, aluno: criarEstado(), teclas: [...'asdf '], palavras: [] }
    const { placar } = teclarNaPartida(contraORelogio, pedido, pausada, jogo.letra(), 9000)
    expect(placar.sequencia).toBe(3)
  })
})

describe('o anel', () => {
  it('critério da H24: acertou no tempo, aperta; errou, afrouxa', () => {
    const { placar, acertar, errar } = jogador(contraORelogio)
    expect(placar().prazoMs).toBe(3000)
    acertar()
    acertar()
    expect(placar().prazoMs).toBeCloseTo(3000 * 0.97 ** 2)
    errar()
    expect(placar().prazoMs).toBeCloseTo(3000 * 0.97 ** 2 * 1.2)
    const depoisDoErro = placar().prazoMs
    acertar() // corrigir não mexe nele
    expect(placar().prazoMs).toBe(depoisDoErro)
  })

  it('acabou o anel: não dá ponto e afrouxa, mas a sequência continua', () => {
    const { placar, acertar } = jogador(contraORelogio)
    acertar()
    const { prazoMs } = placar()
    acertar(prazoMs!) // no último instante ainda vale
    expect(placar()).toMatchObject({ pontos: 20, sequencia: 2 })
    const apertado = placar().prazoMs!
    acertar(apertado + 1)
    expect(placar()).toMatchObject({ pontos: 20, sequencia: 3, certas: 3 })
    expect(placar().prazoMs).toBeCloseTo(apertado * 1.2)
  })

  it('tem um mínimo e um máximo', () => {
    expect(jogador(contraORelogio, { ritmoMs: 100 }).jogar(100).placar.prazoMs).toBe(
      C.CACA_ANEL_MINIMO_MS,
    )
    const { placar, errar, acertar } = jogador(contraORelogio)
    for (let i = 0; i < 10; i++) {
      errar()
      acertar()
    }
    expect(placar().prazoMs).toBe(C.CACA_ANEL_MAXIMO_MS)
  })

  it('quais modos têm: o Tranquilo e o Sem errar não têm pressa, e na Sobrevivência ele é o fôlego', () => {
    const comPrazo = modos.filter((modo) => modo.comecar(CTX, criarEstado()).prazoMs !== null)
    expect(comPrazo).toEqual([contraORelogio, relampago, soAsDificeis, pisca, duasMaos])
  })

  it('se ajusta à pessoa: rápida ou devagar, ela acerta no tempo umas 6 em cada 7', () => {
    for (const mediaMs of [1100, 2200]) {
      const rng = comSemente(7)
      const sempre = comConfig({ JOGO_DURACAO_MS: 3_600_000 })
      const { placar, acertar } = jogador(contraORelogio, { pedido: sempre })
      for (let i = 0; i < 600; i++) acertar(mediaMs * (0.6 + 0.8 * rng()))
      const noTempo = placar().pontos / 10 / placar().certas
      expect(noTempo).toBeGreaterThan(0.78)
      expect(noTempo).toBeLessThan(0.93)
    }
  })

  it('esvazia com o tempo da letra e volta cheio na próxima', () => {
    const { ctx, partida, acertar, errar, esperar } = jogador(contraORelogio)
    const anel = () => contraORelogio.anel(ctx, partida())
    expect(anel()).toBe(1)
    acertar()
    esperar(partida().placar.prazoMs! / 4)
    expect(anel()).toBeCloseTo(0.75)
    esperar(60_000)
    expect(anel()).toBe(0)
    errar() // não enche: a letra é a mesma
    expect(anel()).toBe(0)
    acertar()
    expect(anel()).toBe(1)
  })
})

describe('cada modo', () => {
  it('Contra o relógio e Relâmpago: acabam no tempo da configuração, e não antes', () => {
    for (const [modo, dura] of [
      [contraORelogio, C.JOGO_DURACAO_MS],
      [relampago, C.CACA_RELAMPAGO_MS],
    ] as const) {
      const { acabou, esperar } = jogador(modo)
      esperar(dura - 1)
      expect(acabou()).toBeNull()
      esperar(1)
      expect(acabou()).toBe('tempo')
    }
  })

  it('Sobrevivência: a certa dá tempo, cada vez menos, e o erro tira o dobro', () => {
    const { placar, acertar, errar } = jogador(sobrevivencia)
    expect(placar()).toMatchObject({ limiteMs: 20_000, prazoMs: null })
    acertar()
    expect(placar().limiteMs).toBe(22_000)
    acertar()
    expect(placar().limiteMs).toBeCloseTo(22_000 + 2000 * 0.98)
    const antes = placar().limiteMs!
    errar()
    expect(placar().limiteMs).toBe(antes - 4000)
    acertar() // corrigir não devolve
    expect(placar().limiteMs).toBe(antes - 4000)
  })

  it('Sobrevivência: o anel é o fôlego, que tem um máximo e, vazio, acaba com a partida', () => {
    const { ctx, partida, placar, acertar, errar, esperar, acabou } = jogador(sobrevivencia)
    const anel = () => sobrevivencia.anel(ctx, partida())
    expect(anel()).toBeCloseTo(20 / 30)
    for (let i = 0; i < 20; i++) acertar(10)
    expect(anel()).toBe(1)
    expect(placar().limiteMs).toBeCloseTo(partida().tempoMs + 30_000)
    esperar(27_000)
    expect(acabou()).toBeNull()
    errar(0) // restavam 3 s, e ele tira 4
    expect(anel()).toBe(0)
    expect(acabou()).toBe('tempo')
  })

  it('Sobrevivência: dá para quem é devagar, e quem voa não joga para sempre', () => {
    const dura = (ritmoMs: number) => jogador(sobrevivencia, { ritmoMs }).jogar().tempoMs
    expect(dura(2500)).toBeGreaterThan(45_000)
    expect(dura(300)).toBeGreaterThan(45_000)
    expect(dura(300)).toBeLessThan(121_000)
  })

  it('Sem errar: o primeiro erro acaba, sem tirar os pontos; sem relógio nem anel', () => {
    const { ctx, placar, partida, acertar, errar, esperar, acabou } = jogador(semErrar)
    for (let i = 0; i < 12; i++) acertar()
    esperar(3_600_000)
    expect(acabou()).toBeNull()
    expect(semErrar.anel(ctx, partida())).toBeNull()
    expect(semErrar.faltam(ctx, partida())).toBe(188)
    errar()
    expect(acabou()).toBe('erro')
    expect(placar()).toMatchObject({ pontos: 120, melhorSequencia: 12 })
  })

  it('Sem errar: fez todas, zerou', () => {
    const jogo = jogador(semErrar)
    expect(jogo.jogar().placar.certas).toBe(200)
    expect(jogo.acabou()).toBe('todas')
  })

  it('Tranquilo: acaba nas 40 letras, e demorar não custa nada', () => {
    const jogo = jogador(tranquilo, { ritmoMs: 20_000, acerta: (n) => n !== 3 })
    jogo.jogar(39)
    expect(jogo.acabou()).toBeNull()
    expect(tranquilo.faltam(jogo.ctx, jogo.partida())).toBe(1)
    jogo.jogar()
    expect(jogo.acabou()).toBe('todas')
    expect(jogo.partida().digitacao.posicao).toBe(40)
    expect(jogo.placar().pontos).toBe(39 * 10 - 20)
    expect(tranquilo.anel(jogo.ctx, jogo.partida())).toBeNull()
  })

  it('Só as difíceis: as 3 teclas mais fracas, e nenhuma outra', () => {
    const aluno = estadoTreinado(1)
    aluno.unidades.k = treinada({ precisao: 0.8 })
    aluno.unidades.s = treinada({ precisao: 0.85 })
    aluno.unidades.ç = treinada({ precisao: 0.9 })
    aluno.unidades[' '] = treinada({ precisao: 0.5 }) // o espaço nunca sai
    const { alvos } = jogador(soAsDificeis, { pedido: { aluno } }).jogar(100).digitacao
    expect([...new Set(alvos)].sort()).toEqual(['k', 's', 'ç'])
  })

  it('Pisca: a letra some, e volta para quem errou', () => {
    const { ctx, partida, acertar, errar, esperar } = jogador(pisca)
    const sumiu = () => pisca.sumiu(ctx, partida())
    expect(sumiu()).toBe(false) // a primeira espera a pessoa começar
    acertar()
    esperar(C.CACA_PISCA_MS - 1)
    expect(sumiu()).toBe(false)
    esperar(1)
    expect(sumiu()).toBe(true)
    errar()
    esperar(5000)
    expect(sumiu()).toBe(false)
    acertar()
    expect(sumiu()).toBe(false)
    expect(contraORelogio.sumiu(ctx, jogador(contraORelogio).esperar(5000))).toBe(false)
  })

  it('Duas mãos: sempre troca de mão, até entre um pedido de letras e o outro', () => {
    const { alvos } = jogador(duasMaos).jogar(150).digitacao
    const esquerda = alvos.map((letra) => 'asdf'.includes(letra))
    expect(alvos.length).toBeGreaterThan(150)
    expect(esquerda.every((lado, i) => i === 0 || lado !== esquerda[i - 1])).toBe(true)
  })
})

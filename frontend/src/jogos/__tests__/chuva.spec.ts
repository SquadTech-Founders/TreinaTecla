import { describe, expect, it } from 'vitest'

import { analisarSessao, criarEstado, type ConfigMotor } from '@/motor'
import {
  comSemente,
  contextoCom,
  CTX,
  estadoTreinado,
  PALAVRAS_EXEMPLO,
  PALAVRAS_MODULO_1,
  treinada,
} from '@/motor/__tests__/dados'
import { JOGOS } from '../catalogo'
import {
  classica,
  comDuasMaos,
  comTeclasDificeis,
  duasMaos,
  garoa,
  gotasGrandes,
  grandes,
  mare,
  neblina,
  relampago,
  semErrar,
  soAsDificeis,
  tempestade,
  type ModoDaChuva,
} from '../chuva'
import { iniciarPartida, passarTempo, teclarNaPartida } from '../partida'
import type { Partida, PedidoDeConteudo } from '../tipos'

const C = CTX.config
/** De quanto em quanto o relógio da tela anda (useCronometro). */
const PASSO_MS = 100

interface Opcoes {
  /** Quanto a pessoa leva em cada tecla. */
  ritmoMs?: number
  /** Diz se a n-ésima tecla sai certa de primeira. */
  acerta?: (n: number) => boolean
  pedido?: Partial<PedidoDeConteudo>
}

/** Uma pessoa jogando, com o relógio andando de pouco em pouco, como na tela. */
function jogador(
  modo: ModoDaChuva,
  { ritmoMs = 400, acerta = () => true, pedido = {} }: Opcoes = {},
) {
  const inteiro: PedidoDeConteudo = {
    ctx: CTX,
    aluno: criarEstado(),
    teclas: [...'asdfghjklç '],
    palavras: PALAVRAS_EXEMPLO,
    rng: comSemente(1),
    ...pedido,
  }
  let partida = iniciarPartida(modo, inteiro)
  const letra = () => partida.digitacao.alvos[partida.digitacao.posicao]!
  const acabou = () => modo.fim(inteiro.ctx, partida)
  const gotas = () => modo.gotas(inteiro.ctx, partida)
  function esperar(ms: number) {
    const fim = partida.tempoMs + ms
    while (partida.tempoMs < fim && !acabou()) {
      const agora = Math.min(fim, partida.tempoMs + PASSO_MS)
      partida = passarTempo(modo, inteiro, partida, agora)
    }
  }
  function apertar(tecla: string, ms = ritmoMs) {
    if (partida.digitacao.eventos.length > 0) esperar(ms)
    if (acabou()) return
    partida = teclarNaPartida(modo, inteiro, partida, tecla, partida.tempoMs)
  }
  const acertar = (ms?: number) => apertar(letra(), ms)
  const errar = (ms?: number) => apertar(letra() === 'a' ? 's' : 'a', ms)
  /** Digita a palavra da vez até o fim, com o espaço. */
  function estourar(ms?: number) {
    while (letra() !== ' ' && !acabou()) acertar(ms)
    acertar(ms)
  }
  function jogar(quantas = Infinity): Partida {
    for (let n = 0; n < quantas && !acabou(); n++) {
      if (!acerta(n)) errar()
      if (!acabou()) acertar()
    }
    return partida
  }
  return {
    letra,
    acabou,
    gotas,
    esperar,
    apertar,
    acertar,
    errar,
    estourar,
    jogar,
    daVez: () => gotas()[0]!,
    partida: () => partida,
    placar: () => partida.placar,
    agua: () => modo.mare(partida),
    /** Um salto só no relógio, como o do navegador que engasgou. */
    saltar: (ms: number) => (partida = passarTempo(modo, inteiro, partida, partida.tempoMs + ms)),
  }
}

const comConfig = (ajustes: Partial<ConfigMotor>) => ({ ctx: contextoCom(ajustes) })
const modos = JOGOS[1]!.modos.map(({ regras }) => regras as ModoDaChuva)
/** Quanto a primeira palavra leva para cair, com o ritmo do começo: ela já saiu 3 teclas na frente. */
const ATE_O_CHAO_MS = (C.CHUVA_QUEDA_TECLAS - 3) * C.CHUVA_RITMO_INICIAL_MS

describe('todos os modos da Chuva de palavras', () => {
  it('são os 10 do catálogo', () => {
    expect(modos).toEqual([
      classica,
      relampago,
      tempestade,
      semErrar,
      garoa,
      soAsDificeis,
      neblina,
      duasMaos,
      mare,
      gotasGrandes,
    ])
  })

  it.each(modos)('critério da H25: $id só tem palavra liberada, com espaço no meio', (modo) => {
    const { digitacao, itens } = jogador(modo).jogar()
    const palavras = digitacao.alvos.join('').trimEnd().split(' ')
    expect(palavras).toEqual(itens.map((item) => item.texto))
    expect(palavras.every((palavra) => PALAVRAS_EXEMPLO.includes(palavra))).toBe(true)
  })

  it.each(modos)('$id: errar pesa mais que demorar (P01)', (modo) => {
    // A calma vai na metade da velocidade; a correria erra 1 em cada 5
    const calma = jogador(modo, { ritmoMs: 800 }).jogar().placar.pontos
    const correria = jogador(modo, { acerta: (n) => n % 5 !== 4 }).jogar().placar.pontos
    expect(calma).toBeGreaterThan(correria)
  })

  it.each(modos)('$id: apertar tudo até acertar não rende nada', (modo) => {
    const { acabou, apertar, placar } = jogador(modo, { ritmoMs: 50 })
    for (let i = 0; i < 3000 && !acabou(); i++) apertar('asdfghjklç '[i % 11]!)
    expect(placar().pontos).toBeLessThan(100)
  })

  it.each(modos)('$id: a partida sempre acaba, até a de quem nunca erra', (modo) => {
    const jogo = jogador(modo, { ritmoMs: 150 })
    jogo.jogar(3000)
    expect(jogo.acabou()).not.toBeNull()
  })

  it.each(modos)('$id: a da vez é sempre a mais baixa, e sempre dá para ler a próxima', (modo) => {
    const jogo = jogador(modo, { ritmoMs: 300, acerta: (n) => n % 9 !== 8 })
    for (let n = 0; n < 200 && !jogo.acabou(); n++) {
      jogo.jogar(1)
      if (jogo.acabou()) break
      jogo.esperar(PASSO_MS)
      const gotas = jogo.gotas()
      const alturas = gotas.map((gota) => gota.altura)
      expect(gotas.length).toBeGreaterThanOrEqual(2)
      expect(gotas.map((gota) => gota.daVez)).toEqual(gotas.map((_, i) => i === 0))
      expect(alturas).toEqual([...alturas].sort((a, b) => b - a))
      expect(gotas[0]!.resto.length + gotas[0]!.feito.length).toBeGreaterThan(0)
    }
  })
})

describe('a queda', () => {
  it('começa parada, com duas palavras; a primeira tecla solta a chuva', () => {
    const { gotas, acertar, esperar } = jogador(classica)
    const antes = gotas()
    expect(antes.map((gota) => gota.altura)).toEqual([3 / 20, 0])
    acertar()
    esperar(C.CHUVA_RITMO_INICIAL_MS)
    expect(gotas()[0]!.altura).toBeCloseTo(4 / 20)
    expect(gotas()[1]!.altura).toBeCloseTo(1 / 20)
  })

  it('a próxima vem quando daria para ter digitado a anterior', () => {
    const { gotas, acertar, esperar } = jogador(classica)
    const segunda = [...gotas()[1]!.resto].length + 1 // com o espaço
    acertar()
    esperar(segunda * C.CHUVA_RITMO_INICIAL_MS - 1)
    expect(gotas()).toHaveLength(2)
    esperar(1)
    expect(gotas()).toHaveLength(3)
  })

  it('caiu no chão: perde uma vida, e o cursor vai para a próxima', () => {
    const { gotas, acertar, esperar, partida, placar, letra } = jogador(classica)
    const proxima = gotas()[1]!
    acertar()
    esperar(ATE_O_CHAO_MS - 1)
    expect(placar().vidas).toEqual({ restam: 3, total: 3 })
    expect(gotas()[0]).toMatchObject({ perigo: true, numero: 0 })
    esperar(1)
    expect(placar().vidas).toEqual({ restam: 2, total: 3 })
    expect(classica.quedas(partida())).toBe(1)
    expect(gotas()[0]).toMatchObject({ numero: 1, feito: '', resto: proxima.resto, daVez: true })
    expect(letra()).toBe(proxima.resto[0])
    expect(placar()).toMatchObject({ pontos: 10, palavras: 0 }) // o que já tinha feito fica
  })

  it('caiu com um erro pendente: a palavra nova começa limpa', () => {
    const { acertar, errar, esperar, partida, placar, acabou } = jogador(classica)
    acertar()
    errar(0)
    esperar(ATE_O_CHAO_MS)
    expect(partida().digitacao.errado).toBeNull()
    acertar()
    expect(placar().sequencia).toBe(1)
    expect(analisarSessao(CTX, partida().digitacao.eventos)).toMatchObject({ acertos: 2, erros: 1 })
    expect(acabou()).toBeNull()
  })

  it('caiu no meio da digitação: a tecla que já vinha não conta como erro na palavra nova', () => {
    const cair = () => {
      const jogo = jogador(classica)
      jogo.acertar()
      jogo.esperar(ATE_O_CHAO_MS)
      return jogo
    }
    const { errar, acertar, partida, placar } = cair()
    errar(C.CHUVA_TOLERANCIA_MS - 1)
    expect(partida().digitacao).toMatchObject({ errado: null })
    expect(placar().pontos).toBe(10)
    acertar(0) // a certa vale na hora
    expect(placar().pontos).toBe(20)
    errar(0) // e, começada a palavra, errar é errar
    expect(placar().pontos).toBe(0)

    const depois = cair()
    depois.errar(C.CHUVA_TOLERANCIA_MS)
    expect(depois.partida().digitacao.errado).not.toBeNull()
  })

  it('o relógio engasgou: cai tudo o que tinha que cair, igual a se andasse aos poucos', () => {
    const [aosPoucos, deUmaVez] = [jogador(classica), jogador(classica)]
    aosPoucos.acertar()
    deUmaVez.acertar()
    aosPoucos.esperar(30_000)
    deUmaVez.saltar(30_000)
    expect(deUmaVez.placar().vidas).toEqual(aosPoucos.placar().vidas)
    expect(deUmaVez.placar().vidas!.restam).toBeLessThan(3)
    deUmaVez.gotas().forEach((gota, i) => {
      expect(gota.altura).toBeCloseTo(aosPoucos.gotas()[i]!.altura)
    })
  })

  it('três no chão: acabaram as vidas', () => {
    const { acertar, esperar, acabou, placar } = jogador(classica)
    acertar()
    esperar(100_000)
    expect(acabou()).toBe('vidas')
    expect(placar().vidas).toEqual({ restam: 0, total: 3 })
  })

  it('estoura no espaço, e não na última letra; espaço errado também é erro', () => {
    const { letra, acertar, errar, daVez, placar } = jogador(classica)
    while (letra() !== ' ') acertar()
    expect(daVez()).toMatchObject({ numero: 0, resto: '' })
    expect(placar().palavras).toBe(0)
    const { pontos } = placar()
    errar()
    expect(placar().pontos).toBe(pontos - 20)
    acertar()
    expect(daVez().numero).toBe(1)
    expect(placar()).toMatchObject({ palavras: 1, pontos: pontos - 20 })
  })
})

describe('critério da H25: a velocidade se adapta', () => {
  /** Quanto a chuva anda, em alturas do céu, num segundo. */
  const velocidade = (jogo: ReturnType<typeof jogador>) => {
    const { numero, altura } = jogo.gotas()[1]!
    jogo.esperar(1000)
    return jogo.gotas().find((gota) => gota.numero === numero)!.altura - altura
  }
  const NORMAL = 1000 / C.CHUVA_RITMO_INICIAL_MS / C.CHUVA_QUEDA_TECLAS

  it('estourou no alto sem errar: acelera', () => {
    const jogo = jogador(classica)
    jogo.estourar(100)
    jogo.esperar(100)
    expect(velocidade(jogo)).toBeCloseTo(NORMAL / C.CHUVA_ACELERA, 5)
  })

  it('erro lá no alto: não mexe nela, nem para um lado nem para o outro', () => {
    const jogo = jogador(classica)
    jogo.errar()
    jogo.estourar(100)
    jogo.esperar(100)
    expect(velocidade(jogo)).toBeCloseTo(NORMAL, 5)
  })

  it('no meio do caminho: sem erro, fica como está; com erro, desacelera', () => {
    for (const [comErro, esperado] of [
      [false, NORMAL],
      [true, NORMAL / C.CHUVA_DESACELERA],
    ] as const) {
      const jogo = jogador(classica)
      jogo.acertar()
      jogo.esperar(9 * C.CHUVA_RITMO_INICIAL_MS) // 12 das 20 teclas
      if (comErro) jogo.errar(0)
      jogo.estourar(0)
      expect(velocidade(jogo)).toBeCloseTo(esperado, 5)
    }
  })

  it('quase no chão: desacelera; caiu: desacelera mais', () => {
    const quase = jogador(classica)
    quase.acertar()
    quase.esperar(12 * C.CHUVA_RITMO_INICIAL_MS)
    expect(quase.daVez().perigo).toBe(true)
    quase.estourar(0)
    expect(velocidade(quase)).toBeCloseTo(NORMAL / C.CHUVA_DESACELERA, 5)

    const caiu = jogador(classica)
    caiu.acertar()
    caiu.esperar(ATE_O_CHAO_MS)
    expect(velocidade(caiu)).toBeCloseTo(NORMAL / C.CHUVA_DESACELERA_QUEDA, 5)
  })

  it('rápida ou devagar, a pessoa joga os 2 minutos e estoura no meio do céu', () => {
    for (const ritmoMs of [250, 500, 1000]) {
      const rng = comSemente(7)
      const jogo = jogador(classica)
      const alturas: number[] = []
      while (!jogo.acabou()) {
        const ultima = jogo.letra() === ' '
        jogo.acertar(ritmoMs * (0.6 + 0.8 * rng()))
        if (ultima) alturas.push(jogo.gotas()[0]!.altura)
      }
      expect(jogo.acabou()).toBe('tempo')
      expect(jogo.placar().vidas!.restam).toBeGreaterThanOrEqual(2)
      const depois = alturas.slice(Math.floor(alturas.length / 2))
      const media = depois.reduce((a, b) => a + b, 0) / depois.length
      expect(media).toBeGreaterThan(0.15)
      expect(media).toBeLessThan(0.6)
    }
  })

  it('começa no jeito de quem joga, com um máximo e um mínimo', () => {
    const comTempo = (tempoMs: number) => {
      const aluno = estadoTreinado(4)
      for (const tecla of 'asdfghjklç') aluno.unidades[tecla] = treinada({ tempoMs })
      const jogo = jogador(classica, { pedido: { aluno } })
      jogo.acertar()
      return velocidade(jogo) * C.CHUVA_QUEDA_TECLAS
    }
    expect(comTempo(600)).toBeCloseTo(1000 / 900)
    expect(comTempo(5000)).toBeCloseTo(1000 / C.CHUVA_RITMO_MAXIMO_MS)
    expect(comTempo(10)).toBeCloseTo(1000 / C.CHUVA_RITMO_MINIMO_MS, 0)
  })

  it('tem um máximo de velocidade, menos na Tempestade', () => {
    const jogo = jogador(classica, { ritmoMs: 20 })
    jogo.jogar(800)
    expect(velocidade(jogo) * C.CHUVA_QUEDA_TECLAS).toBeLessThanOrEqual(10.01)
  })
})

describe('cada modo', () => {
  it('Clássica e Relâmpago: acabam no tempo da configuração, e não antes', () => {
    for (const [modo, dura] of [
      [classica, C.JOGO_DURACAO_MS],
      [relampago, C.CHUVA_RELAMPAGO_MS],
    ] as const) {
      const { tempoMs } = jogador(modo).jogar()
      expect(tempoMs).toBeGreaterThanOrEqual(dura)
      expect(tempoMs).toBeLessThan(dura + 1000)
    }
  })

  it('Tempestade: sem relógio; acelera até com erro, e a queda não freia', () => {
    const jogo = jogador(tempestade)
    expect(jogo.placar()).toMatchObject({ limiteMs: null, vidas: { restam: 3, total: 3 } })
    const ritmo = (j: typeof jogo) => {
      const antes = j.gotas()[1]!
      j.esperar(500)
      const depois = j.gotas().find((gota) => gota.numero === antes.numero)!
      return 500 / ((depois.altura - antes.altura) * C.CHUVA_QUEDA_TECLAS)
    }
    jogo.errar()
    jogo.estourar(50)
    jogo.esperar(100)
    expect(ritmo(jogo)).toBeCloseTo(C.CHUVA_RITMO_INICIAL_MS * C.CHUVA_TEMPESTADE_ACELERA)

    const caiu = jogador(tempestade)
    caiu.acertar()
    caiu.esperar(ATE_O_CHAO_MS)
    expect(ritmo(caiu)).toBeCloseTo(C.CHUVA_RITMO_INICIAL_MS)
    expect(jogador(tempestade, { ritmoMs: 120 }).jogar().placar.vidas!.restam).toBe(0)
  })

  it('Sem errar: o primeiro erro acaba, sem tirar os pontos', () => {
    const { acertar, errar, acabou, placar } = jogador(semErrar)
    acertar()
    acertar()
    errar()
    expect(acabou()).toBe('erro')
    expect(placar().pontos).toBe(20)
  })

  it('Sem errar: a primeira que cai também acaba, e 40 palavras zeram o modo', () => {
    const { acertar, esperar, acabou } = jogador(semErrar)
    acertar()
    esperar(ATE_O_CHAO_MS)
    expect(acabou()).toBe('queda')

    const perfeito = jogador(semErrar)
    expect(semErrar.faltam(CTX, perfeito.partida())).toBe(40)
    expect(perfeito.jogar().placar.palavras).toBe(40)
    expect(perfeito.acabou()).toBe('todas')
  })

  it('Garoa: a palavra para em cima do chão e espera; são 20 palavras', () => {
    const jogo = jogador(garoa, { acerta: (n) => n % 6 !== 5 })
    jogo.acertar()
    jogo.esperar(600_000)
    expect(jogo.daVez()).toMatchObject({ numero: 0, altura: 1 })
    expect(garoa.quedas(jogo.partida())).toBe(0)
    expect(jogo.placar()).toMatchObject({ vidas: null, limiteMs: null })
    const quantas = jogo.gotas().length
    jogo.esperar(600_000)
    expect(jogo.gotas()).toHaveLength(quantas) // o céu para junto
    expect(garoa.faltam(CTX, jogo.partida())).toBe(20)
    jogo.jogar()
    expect(jogo.acabou()).toBe('todas')
    expect(jogo.placar().palavras).toBe(20)
  })

  it('Só as difíceis: só palavras com as 3 teclas mais fracas', () => {
    const aluno = estadoTreinado(4)
    for (const tecla of 'fgç') aluno.unidades[tecla] = treinada({ precisao: 0.7 })
    aluno.unidades.k = treinada({ precisao: 0.1 }) // o K não tem palavra: não entra na conta
    const { itens } = jogador(soAsDificeis, { pedido: { aluno } }).jogar()
    expect(itens.every(({ texto }) => /[fgç]/.test(texto))).toBe(true)
    // Com o K na conta, o Ç ficaria de fora, e "laça" nunca cairia
    expect(itens.some(({ texto }) => /ç/.test(texto) && !/[fg]/.test(texto))).toBe(true)
  })

  it('Só as difíceis: se der pouca palavra, entra a próxima tecla fraca', () => {
    const aluno = estadoTreinado(4)
    aluno.unidades.j = treinada({ precisao: 0.1 })
    aluno.unidades.h = treinada({ precisao: 0.5 })
    aluno.unidades.ç = treinada({ precisao: 0.6 })
    aluno.unidades.g = treinada({ precisao: 0.7 })
    const palavras = ['haja', 'falha', 'faça', 'laça', 'gala', 'saga', 'alga', 'adaga', 'asa']
    const pedido = { ctx: CTX, aluno, teclas: [...'asdfghjklç '], palavras }
    expect(comTeclasDificeis(pedido)).toEqual(palavras.slice(0, 8))
  })

  it('Neblina: some depois da primeira letra, só na da vez, e volta para quem errou', () => {
    const { daVez, gotas, acertar, errar, letra, estourar } = jogador(neblina)
    const [palavra, proxima] = gotas().map((gota) => gota.resto)
    const escondido = '\u00B7'.repeat(palavra!.length - 1)
    expect(daVez().resto).toBe(palavra)
    acertar()
    expect(daVez()).toMatchObject({ feito: palavra![0], resto: escondido })
    expect(gotas()[1]!.resto).toBe(proxima)
    errar()
    expect(daVez().resto).toBe(palavra!.slice(1))
    acertar() // corrigiu: continua à vista
    expect(daVez().resto).toBe(palavra!.slice(2))
    estourar()
    expect(daVez().resto).toBe(proxima)
    acertar()
    expect(letra()).toBe(proxima![1])
    expect(daVez().resto).toMatch(/^\u00B7+$/)
  })

  it('Duas mãos e Gotas grandes: só as palavras do modo', () => {
    const pedido = { ctx: CTX, aluno: criarEstado(), teclas: [], palavras: PALAVRAS_EXEMPLO }
    const maos = jogador(duasMaos)
      .jogar()
      .itens.map((item) => item.texto)
    expect(maos.every((p) => /[asdfg]/.test(p) && /[hjklç]/.test(p))).toBe(true)
    const compridas = jogador(gotasGrandes)
      .jogar()
      .itens.map((item) => item.texto)
    expect(compridas.every((p) => p.length >= 5)).toBe(true)
    expect(compridas.some((p) => p.length === 5)).toBe(true)
    const modulo1 = { ...pedido, palavras: PALAVRAS_MODULO_1 }
    expect(comDuasMaos(modulo1)).toHaveLength(0)
    expect(grandes(modulo1)).toEqual(['dadas', 'fadas', 'assada'])
  })

  it('Maré: o erro sobe a água, a palavra perfeita baixa, e ela nunca fica negativa', () => {
    const { agua, errar, acertar, estourar } = jogador(mare)
    expect(agua()).toBe(0)
    estourar()
    expect(agua()).toBe(0)
    errar()
    errar() // de novo na mesma letra: conta uma vez só
    expect(agua()).toBeCloseTo(C.CHUVA_MARE_ERRO)
    acertar()
    estourar() // teve erro: não baixa
    expect(agua()).toBeCloseTo(C.CHUVA_MARE_ERRO)
    estourar()
    expect(agua()).toBeCloseTo(C.CHUVA_MARE_ERRO - C.CHUVA_MARE_BAIXA)
    expect(classica.mare(jogador(classica).partida())).toBeNull()
  })

  it('Maré: com a água alta, a palavra cai mais cedo; subiu demais, acabou', () => {
    const { agua, acertar, errar, esperar, daVez, acabou } = jogador(mare)
    acertar()
    esperar(ATE_O_CHAO_MS)
    expect(agua()).toBeCloseTo(C.CHUVA_MARE_QUEDA)
    let maior = 0
    while (!acabou()) {
      maior = Math.max(maior, daVez().altura)
      errar(100)
      acertar(100)
    }
    expect(acabou()).toBe('agua')
    expect(agua()).toBeGreaterThanOrEqual(C.CHUVA_MARE_FIM)
    expect(maior).toBeLessThan(1 - C.CHUVA_MARE_QUEDA)
  })

  it('Maré: a água subiu até a palavra, e ela já conta como caída', () => {
    const jogo = jogador(mare, { pedido: comConfig({ CHUVA_MARE_ERRO: 0.5 }) })
    jogo.acertar()
    jogo.esperar(8 * C.CHUVA_RITMO_INICIAL_MS) // 11 das 20 teclas
    jogo.errar(0)
    const { altura } = jogo.gotas()[1]!
    jogo.esperar(1)
    expect(jogo.daVez().numero).toBe(1)
    expect(jogo.daVez().altura).toBeCloseTo(altura, 3) // as outras não pulam
    expect(jogo.acabou()).toBe('agua')
  })

  it('perigo: o amarelo acompanha a água', () => {
    const jogo = jogador(mare, { pedido: comConfig({ CHUVA_MARE_ERRO: 0.4 }) })
    jogo.acertar()
    jogo.esperar(6 * C.CHUVA_RITMO_INICIAL_MS) // 9 das 20 teclas
    expect(jogo.daVez().perigo).toBe(false)
    jogo.errar(0)
    expect(jogo.daVez().perigo).toBe(true)
  })
})

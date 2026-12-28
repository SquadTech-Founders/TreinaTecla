import { describe, expect, it } from 'vitest'

import { alternaMaos, criarEstado, teclasMaisFracas, type ConfigMotor } from '@/motor'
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
import { iniciarPartida, teclarNaPartida } from '../partida'
import type { PedidoDeConteudo } from '../tipos'
import {
  arranhaCeu,
  classica,
  compridos,
  deCabeca,
  domino,
  duasMaos,
  rapidinha,
  semErrar,
  soAsDificeis,
  soPalavras,
  torta,
  tranquila,
  type ModoDaTorre,
} from '../torre'

const C = CTX.config

/** Uma pessoa jogando. A sequência perfeita é "subir"; com um erro na primeira letra, "falhar". */
function jogador(modo: ModoDaTorre, extras: Partial<PedidoDeConteudo> = {}) {
  const pedido: PedidoDeConteudo = {
    ctx: CTX,
    aluno: criarEstado(),
    teclas: [...'asdfghjklç '],
    palavras: PALAVRAS_EXEMPLO,
    rng: comSemente(1),
    ...extras,
  }
  let partida = iniciarPartida(modo, pedido)
  let t = 0
  const letra = () => partida.digitacao.alvos[partida.digitacao.posicao]!
  const acabou = () => modo.fim(pedido.ctx, partida)
  const apertar = (tecla: string) => {
    if (!acabou()) partida = teclarNaPartida(modo, pedido, partida, tecla, (t += 300))
  }
  const acertar = () => apertar(letra())
  const errar = () => apertar(letra() === 'a' ? 's' : 'a')
  const texto = () =>
    modo
      .blocos(partida)
      .flatMap((bloco) => bloco.letras)
      .map(({ letra }) => letra)
      .join('')
  /** Digita o resto da sequência da vez, com o espaço do fim. */
  const terminar = () => {
    const faltam = modo.faltam(pedido.ctx, partida)
    while (!acabou() && modo.faltam(pedido.ctx, partida) === faltam) acertar()
  }
  const falhar = () => {
    errar()
    terminar()
  }
  const vezes = (n: number, acao: () => void) => {
    for (let i = 0; i < n; i++) acao()
  }
  return {
    acabou,
    acertar,
    errar,
    terminar,
    falhar,
    texto,
    subir: (n = 1) => vezes(n, terminar),
    falharVezes: (n: number) => vezes(n, falhar),
    /** Joga até o fim, errando de primeira quando a função manda. */
    jogar(erra: (n: number) => boolean = () => false) {
      for (let n = 0; !acabou(); n++) {
        if (erra(n)) errar()
        acertar()
      }
      return partida
    },
    partida: () => partida,
    altura: () => partida.placar.altura!,
    pontos: () => partida.placar.pontos,
    vidas: () => partida.placar.vidas,
    faltam: () => modo.faltam(pedido.ctx, partida),
    blocos: () => modo.blocos(partida),
    errou: () => modo.errou(partida),
    graus: () => modo.graus(partida),
  }
}

const com = (ajustes: Partial<ConfigMotor>) => ({ ctx: contextoCom(ajustes) })
const modos = JOGOS[2]!.modos.map(({ regras }) => regras as ModoDaTorre)

describe('todos os modos da Torre de precisão', () => {
  it('são os 12 do catálogo', () => {
    expect(modos).toEqual([
      classica,
      rapidinha,
      arranhaCeu,
      semErrar,
      tranquila,
      soAsDificeis,
      deCabeca,
      duasMaos,
      torta,
      compridos,
      domino,
      soPalavras,
    ])
  })

  it.each(modos)('$id: só tecla ensinada, e palavra só da lista (RN01)', (modo) => {
    for (const [teclas, palavras] of [
      ['asdfghjklç ', PALAVRAS_EXEMPLO],
      ['asdfjklç ', PALAVRAS_MODULO_1],
    ] as const) {
      const { itens, digitacao } = jogador(modo, { teclas: [...teclas], palavras }).jogar()
      expect(digitacao.alvos.every((letra) => teclas.includes(letra))).toBe(true)
      const reais = itens.filter((item) => item.tipo === 'palavra')
      expect(reais.every(({ texto }) => palavras.includes(texto))).toBe(true)
    }
  })

  it.each(modos)('$id: não tem relógio, e quem nunca erra também chega no fim', (modo) => {
    const jogo = jogador(modo)
    const { placar } = jogo.jogar()
    expect(placar.limiteMs).toBeNull()
    expect(jogo.acabou()).toBe('pronta')
    expect(jogo.faltam()).toBe(0)
    expect(placar.altura!.maior).toBe(placar.altura!.andares)
  })

  it.each(modos)('$id: quem erra sem parar também chega no fim', (modo) => {
    const jogo = jogador(modo)
    expect(jogo.jogar(() => true).placar.pontos).toBe(0)
    expect(jogo.acabou()).not.toBeNull()
  })

  it.each(modos)('$id: errar tira pontos de quem joga igual (P01)', (modo) => {
    const calma = jogador(modo).jogar().placar.pontos
    const correria = jogador(modo).jogar((n) => n % 5 === 4).placar.pontos
    expect(calma).toBeGreaterThan(correria * 2)
  })
})

describe('critério da H26: o erro derruba a torre, e a sequência perfeita é recompensada', () => {
  it('sequência inteira sem erro: sobe um andar', () => {
    const jogo = jogador(classica)
    const tamanho = jogo.texto().length
    for (let i = 1; i < tamanho; i++) jogo.acertar()
    expect(jogo.altura().andares).toBe(0) // falta o espaço do fim
    jogo.acertar()
    expect(jogo.altura()).toEqual({ andares: 1, maior: 1, perfeitas: 1 })
    expect(jogo.faltam()).toBe(11)
  })

  it('errou: cai um andar na hora, uma vez só, e a sequência não sobe mais', () => {
    const jogo = jogador(classica)
    jogo.subir(3)
    const sequencia = jogo.texto()
    jogo.acertar()
    jogo.errar()
    expect(jogo.altura()).toEqual({ andares: 2, maior: 3, perfeitas: 0 })
    expect(jogo.errou()).toBe(true)
    jogo.errar() // de novo, na mesma letra
    jogo.acertar()
    jogo.errar() // em outra letra
    expect(jogo.altura().andares).toBe(2)
    expect(jogo.texto()).toBe(sequencia) // não recomeça nem troca
    jogo.terminar()
    expect(jogo.altura()).toEqual({ andares: 2, maior: 3, perfeitas: 0 })
    expect(jogo.faltam()).toBe(8)
    expect(jogo.errou()).toBe(false) // a próxima vem limpa
    jogo.terminar()
    expect(jogo.altura()).toEqual({ andares: 3, maior: 3, perfeitas: 1 })
  })

  it('a torre mais alta da partida fica guardada, mesmo subindo de novo depois da queda', () => {
    const jogo = jogador(classica)
    jogo.subir(4)
    jogo.falharVezes(2)
    jogo.subir()
    expect(jogo.altura()).toEqual({ andares: 3, maior: 4, perfeitas: 1 })
  })

  it('errar de novo a mesma letra não muda nada (RN07)', () => {
    const jogo = jogador(classica)
    jogo.subir(2)
    jogo.errar()
    const { placar } = jogo.partida()
    jogo.errar()
    expect(jogo.partida().placar).toEqual(placar)
  })

  it('sem nenhum andar, não tem o que cair', () => {
    const jogo = jogador(classica)
    jogo.falharVezes(2)
    expect(jogo.altura()).toEqual({ andares: 0, maior: 0, perfeitas: 0 })
  })

  it('o bônus cresce com as perfeitas seguidas, até o máximo, e o erro zera a conta', () => {
    const jogo = jogador(classica, com({ TORRE_BONUS_MAXIMO: 3 }))
    /** O que a sequência deu além dos 10 pontos de cada tecla. */
    const bonus = () => {
      const antes = jogo.pontos()
      const teclas = jogo.texto().length
      jogo.terminar()
      return jogo.pontos() - antes - teclas * C.JOGO_PONTOS_ACERTO
    }
    expect([bonus(), bonus(), bonus(), bonus()]).toEqual([20, 40, 60, 60])
    const antes = jogo.pontos()
    const teclas = jogo.texto().length
    jogo.falhar()
    // A letra errada tira 20 e não dá os 10 dela; o resto conta, sem bônus
    expect(jogo.pontos() - antes).toBe((teclas - 1) * C.JOGO_PONTOS_ACERTO - C.JOGO_PONTOS_ERRO)
    expect(bonus()).toBe(20)
  })
})

describe('a sequência', () => {
  it('fica mais comprida a cada andar e mais curta quando a torre cai', () => {
    // Todo item com 2 letras: a sequência tem exatamente a meta, arredondada para o fim do item
    const curtos = { palavras: ['as', 'da', 'fá', 'há', 'já', 'lá'] }
    const jogo = jogador(classica, {
      ...com({
        TORRE_MIN_PALAVRAS: 2,
        TORRE_FRACAO_MOTOR: 0,
        TORRE_TECLAS_POR_ANDAR: 3,
        TORRE_TECLAS_MAXIMO: 15,
      }),
      ...curtos,
    })
    const tamanhos: number[] = []
    for (let i = 0; i < 5; i++) {
      tamanhos.push(jogo.texto().length)
      jogo.terminar()
    }
    expect(tamanhos).toEqual([6, 9, 12, 15, 15])
    jogo.falhar()
    jogo.falhar()
    jogo.falhar()
    expect(jogo.altura().andares).toBe(2)
    expect(jogo.texto()).toHaveLength(12)
  })

  it('nunca corta uma palavra, e uma emenda na outra', () => {
    const jogo = jogador(classica)
    const vistas: string[] = []
    while (!jogo.acabou()) {
      expect(jogo.texto()).toMatch(/[^ ] $/)
      vistas.push(jogo.texto())
      jogo.terminar()
    }
    const { digitacao } = jogo.partida()
    expect(vistas.join('')).toBe(digitacao.alvos.slice(0, digitacao.posicao).join(''))
  })

  it('sempre aparece inteira, mesmo quando o texto está acabando e vem mais', () => {
    const jogo = jogador(arranhaCeu)
    jogo.subir(25) // daqui para a frente, toda sequência tem pelo menos 30 teclas
    for (let i = 25; i < 40; i++) {
      expect(jogo.texto().length).toBeGreaterThanOrEqual(30)
      jogo.subir()
    }
  })

  it('jogar de novo não começa com o que abriu a partida anterior', () => {
    // Só 10 palavras: sem a regra, em 30 partidas alguma repetiria
    for (let semente = 0; semente < 30; semente++) {
      const extras = { palavras: PALAVRAS_MODULO_1, rng: comSemente(semente) }
      const anteriores = jogador(soPalavras, extras).partida().itens.slice(0, 4)
      const [primeiro] = jogador(soPalavras, { ...extras, anteriores }).partida().itens
      expect(anteriores.map((item) => item.texto)).not.toContain(primeiro!.texto)
    }
  })

  it('mistura palavra com exercício, e o desenho sabe qual é qual', () => {
    const jogo = jogador(arranhaCeu)
    const tipos = { motor: 0, palavra: 0 }
    while (!jogo.acabou()) {
      for (const { motor, letras } of jogo.blocos()) {
        const texto = letras.map(({ letra }) => letra).join('')
        expect(motor || PALAVRAS_EXEMPLO.includes(texto.trimEnd())).toBe(true)
        tipos[motor ? 'motor' : 'palavra']++
      }
      jogo.terminar()
    }
    const fracao = tipos.motor / (tipos.motor + tipos.palavra)
    expect(fracao).toBeGreaterThan(0.2)
    expect(fracao).toBeLessThan(0.45)
  })

  it('diz em que lugar do texto está cada letra', () => {
    const jogo = jogador(classica)
    jogo.subir(2)
    const { digitacao } = jogo.partida()
    const letras = jogo.blocos().flatMap((bloco) => bloco.letras)
    expect(letras[0]!.posicao).toBe(digitacao.posicao)
    for (const { posicao, letra } of letras) expect(digitacao.alvos[posicao]).toBe(letra)
  })
})

describe('os modos', () => {
  it('Clássica tem 12 sequências, com ou sem erro; Rapidinha tem 5', () => {
    const classico = jogador(classica)
    classico.subir(6)
    classico.falharVezes(5)
    expect(classico.acabou()).toBeNull()
    classico.falhar()
    expect(classico.acabou()).toBe('pronta')
    const rapido = jogador(rapidinha)
    rapido.subir(4)
    expect(rapido.acabou()).toBeNull()
    rapido.subir()
    expect(rapido.acabou()).toBe('pronta')
  })

  it('Arranha-céu: acaba na 3ª queda, ou com 40 sequências', () => {
    const jogo = jogador(arranhaCeu)
    expect(jogo.vidas()).toEqual({ restam: 3, total: 3 })
    jogo.subir(15)
    jogo.falharVezes(2)
    expect(jogo.vidas()).toEqual({ restam: 1, total: 3 })
    expect(jogo.acabou()).toBeNull()
    jogo.errar()
    expect(jogo.acabou()).toBe('desabou')
    expect(jogo.altura()).toMatchObject({ andares: 12, maior: 15 })
    expect(jogador(arranhaCeu).jogar().placar.altura!.andares).toBe(40)
  })

  it('Sem errar: o erro derruba tudo e acaba, sem tirar pontos', () => {
    const jogo = jogador(semErrar)
    expect(jogo.faltam()).toBe(25)
    jogo.subir(4)
    const pontos = jogo.pontos()
    jogo.errar()
    expect(jogo.acabou()).toBe('erro')
    expect(jogo.altura()).toEqual({ andares: 0, maior: 4, perfeitas: 0 })
    expect(jogo.pontos()).toBe(pontos)
  })

  it('Tranquila: errou, não cai, mas também não sobe', () => {
    const jogo = jogador(tranquila)
    jogo.subir(2)
    jogo.falharVezes(3)
    expect(jogo.altura()).toEqual({ andares: 2, maior: 2, perfeitas: 0 })
    expect(jogo.faltam()).toBe(7)
  })

  it('Só as difíceis: toda palavra e todo exercício traz uma das teclas mais fracas', () => {
    const aluno = estadoTreinado(4)
    for (const tecla of 'hgk') aluno.unidades[tecla] = treinada({ precisao: 0.8 })
    const fracas = teclasMaisFracas(C, aluno, [...'asdfghjklç'], 3)
    expect([...fracas].sort()).toEqual(['g', 'h', 'k'])
    const { itens } = jogador(soAsDificeis, { aluno }).jogar()
    expect(new Set(itens.map((item) => item.tipo))).toEqual(new Set(['motor', 'palavra']))
    for (const { texto } of itens) expect(texto).toMatch(/[hgk]/)
  })

  it('com menos de 8 palavras que servem, sai só exercício', () => {
    const tipos = (quantas: number) => {
      const palavras = PALAVRAS_MODULO_1.slice(0, quantas)
      const { itens } = jogador(classica, { teclas: [...'asdf '], palavras }).partida()
      return new Set(itens.map((item) => item.tipo))
    }
    expect(tipos(7)).toEqual(new Set(['motor']))
    expect(tipos(8)).toEqual(new Set(['motor', 'palavra']))
  })

  it('De cabeça: na primeira tecla certa, o que falta some; no erro, volta', () => {
    const jogo = jogador(deCabeca)
    jogo.subir() // já tem um texto antes: a conta é a partir desta sequência
    const escondidas = () =>
      jogo.blocos().flatMap(({ letras }) => letras.filter((letra) => letra.escondida))
    const letras = jogo.texto().replace(/ /g, '').length
    expect(escondidas()).toHaveLength(0)
    jogo.acertar()
    expect(escondidas()).toHaveLength(letras - 1)
    jogo.acertar()
    expect(escondidas()).toHaveLength(letras - 2)
    jogo.errar()
    expect(escondidas()).toHaveLength(0)
    jogo.acertar()
    expect(escondidas()).toHaveLength(0) // fica até o fim da sequência
    jogo.terminar()
    jogo.acertar()
    expect(escondidas().length).toBeGreaterThan(0)
  })

  it('De cabeça: a sequência para de crescer no que dá para guardar', () => {
    const jogo = jogador(deCabeca, com({ TORRE_SEQUENCIAS: 25 }))
    jogo.subir(20)
    const semOUltimo = jogo
      .blocos()
      .slice(0, -1)
      .flatMap((bloco) => bloco.letras)
    expect(semOUltimo.length).toBeLessThan(C.TORRE_DE_CABECA_MAXIMO)
  })

  it('nos outros modos, nada some', () => {
    const jogo = jogador(classica)
    jogo.acertar()
    expect(jogo.blocos().every(({ letras }) => letras.every((l) => !l.escondida))).toBe(true)
  })

  it('Duas mãos: palavra das duas, e exercício que troca a cada tecla', () => {
    const { itens } = jogador(duasMaos).jogar()
    expect(new Set(itens.map((item) => item.tipo))).toEqual(new Set(['motor', 'palavra']))
    expect(itens.every((item) => alternaMaos(item.texto))).toBe(true)
    // No exercício, cada dupla de letras vizinhas tem uma de cada mão
    const duplas = itens
      .filter((item) => item.tipo === 'motor')
      .flatMap(({ texto }) => [...texto].slice(1).map((letra, i) => texto[i]! + letra))
    expect(duplas.every(alternaMaos)).toBe(true)
  })

  it('Torre torta: cada erro entorta, a perfeita endireita, e com 16 graus ela tomba', () => {
    const jogo = jogador(torta)
    jogo.subir(3)
    expect(jogo.graus()).toBe(0) // reta não endireita mais
    jogo.errar()
    expect(jogo.graus()).toBe(4)
    jogo.errar() // de novo, na mesma letra
    expect(jogo.graus()).toBe(4)
    jogo.acertar()
    jogo.errar() // outra letra da mesma sequência
    expect(jogo.graus()).toBe(8)
    jogo.terminar()
    expect(jogo.graus()).toBe(8) // com erro, não endireita
    expect(jogo.altura().andares).toBe(3) // nem derruba
    jogo.subir()
    expect(jogo.graus()).toBe(6)
    jogo.falharVezes(2)
    expect(jogo.graus()).toBe(14)
    jogo.subir()
    expect(jogo.graus()).toBe(12)
    expect(jogo.acabou()).toBeNull()
    jogo.errar()
    expect(jogo.acabou()).toBe('desabou')
  })

  it('só a Torre torta entorta', () => {
    const jogo = jogador(classica)
    jogo.falharVezes(6)
    expect(jogo.graus()).toBeNull()
    expect(jogo.acabou()).toBeNull()
  })

  it('Andares compridos: só 6 sequências, que já começam grandes', () => {
    const jogo = jogador(compridos)
    expect(jogo.texto().length).toBeGreaterThanOrEqual(20)
    expect(jogador(classica).texto().length).toBeLessThan(20)
    jogo.subir(6)
    expect(jogo.acabou()).toBe('pronta')
  })

  it('Dominó: cada queda derruba um andar a mais que a anterior', () => {
    const jogo = jogador(domino)
    jogo.subir(7)
    const alturas = [1, 2, 3].map(() => {
      jogo.falhar()
      return jogo.altura().andares
    })
    expect(alturas).toEqual([6, 4, 1])
    jogo.falhar()
    expect(jogo.altura().andares).toBe(0) // a 4ª derrubaria 4, mas só tem 1
  })

  it('Só palavras: nenhum exercício', () => {
    const { itens } = jogador(soPalavras).jogar()
    expect(itens.every((item) => item.tipo === 'palavra')).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'

import { CONFIG_PADRAO, teclasAte } from '@/motor'
import {
  comSemente,
  contextoCom,
  CTX,
  estadoTreinado,
  PALAVRAS_EXEMPLO,
  treinada,
} from '@/motor/__tests__/dados'
import {
  ALVOS_DO_DEDO_MESTRE,
  alvoMaisFraco,
  andamentoDoAluno,
  conteudoDoFormato,
  ehParcial,
  explicarAlvo,
  FORMATOS,
  limitarAndamento,
  sortearFormato,
  teclasDoAlvo,
  travaDoFormato,
  type IdDoFormato,
  type Situacao,
} from '../formatosDeTreino'

const M1 = teclasAte(CTX, 0)
const M2 = teclasAte(CTX, 1)
const M4 = teclasAte(CTX, 3)

/** Quem já pode fazer todos, com o que mudar por cima. */
const situacao = (mudancas: Partial<Situacao> = {}): Situacao => ({
  feitos: ['formato-antigo'],
  ajuda: 3,
  teclas: M2,
  volta: false,
  ...mudancas,
})
const abertos = (s: Situacao) =>
  FORMATOS.filter((formato) => travaDoFormato(formato, s) === null).map(({ id }) => id)
const travas = (s: Situacao) =>
  Object.fromEntries(FORMATOS.map((formato) => [formato.id, travaDoFormato(formato, s)]))

describe('quais formatos dá para fazer', () => {
  it('são 6, com o id que a API aceita e nomes diferentes', () => {
    expect(FORMATOS).toHaveLength(6)
    expect(new Set(FORMATOS.map(({ nome }) => nome)).size).toBe(6)
    for (const { id } of FORMATOS) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/) // o SessaoDto e o formato.ts cobram isto
      expect(id.length).toBeLessThanOrEqual(30)
    }
    expect(abertos(situacao())).toHaveLength(6)
  })

  it('o da rodada anterior não; os de antes dela, sim', () => {
    expect(travas(situacao({ feitos: ['ritmo', 'linha-corrida'] }))).toMatchObject({
      'linha-corrida': 'repetido',
      ritmo: null,
    })
  })

  it('com a precisão abaixo de 85% (ajuda completa), a Memória e o Invisível esperam', () => {
    expect(travas(situacao({ ajuda: 1 }))).toEqual({
      'linha-corrida': null,
      'palavra-em-foco': null,
      'memoria-dos-dedos': 'dificil',
      'teclado-invisivel': 'dificil',
      ritmo: null,
      'dedo-mestre': null,
    })
    expect(abertos(situacao({ ajuda: 2 }))).toHaveLength(6)
  })

  it('no módulo 1, com uma mão só, o Dedo mestre espera', () => {
    expect(travas(situacao({ teclas: M1 }))['dedo-mestre']).toBe('duas-maos')
  })

  it('a rodada de quem reprovou só vale com todas as teclas', () => {
    expect(travas(situacao({ volta: true }))).toMatchObject({
      'memoria-dos-dedos': 'volta',
      'dedo-mestre': 'volta',
      'teclado-invisivel': null,
    })
  })

  it('ehParcial: só a Memória e o Dedo mestre', () => {
    const parciais = [...FORMATOS.map(({ id }) => id), 'formato-novo', null].filter((formato) =>
      ehParcial({ formato }),
    )
    expect(parciais).toEqual(['memoria-dos-dedos', 'dedo-mestre'])
  })
})

describe('o formato que o app escolhe', () => {
  /** As próximas rodadas, uma emendada na outra. */
  function rodadas(quantas: number, mudancas: Partial<Situacao>, semente: number): IdDoFormato[] {
    const rng = comSemente(semente)
    const feitos: IdDoFormato[] = []
    for (let i = 0; i < quantas; i++) {
      feitos.push(sortearFormato(CONFIG_PADRAO, situacao({ ...mudancas, feitos }), rng))
    }
    return feitos
  }

  it('a primeira rodada de todas é a linha corrida', () => {
    for (let semente = 0; semente < 20; semente++) {
      expect(rodadas(1, {}, semente)).toEqual(['linha-corrida'])
    }
  })

  it.each([
    ['com os 6 abertos', {}, 6],
    ['no comecinho do módulo 1', { teclas: M1, ajuda: 1 }, 3],
    ['depois de reprovar', { volta: true }, 4],
    ['reprovou no módulo 1, com a precisão baixa', { volta: true, teclas: M1, ajuda: 1 }, 3],
  ] as const)(
    'critério da H27, %s: nunca duas seguidas no mesmo formato, e todos aparecem',
    (_nome, mudancas, quantos) => {
      for (let semente = 0; semente < 50; semente++) {
        const feitos = rodadas(40, mudancas, semente)
        expect(feitos.filter((id, i) => id === feitos[i - 1])).toEqual([])
        expect(new Set(feitos).size).toBe(quantos)
      }
    },
  )

  it('os 6 aparecem mais ou menos o mesmo tanto', () => {
    const feitos = rodadas(1200, {}, 1)
    for (const { id } of FORMATOS) {
      const vezes = feitos.filter((feito) => feito === id).length
      expect(vezes).toBeGreaterThan(160) // partes iguais seriam 200
      expect(vezes).toBeLessThan(240)
    }
  })

  it('prefere os que não saem há mais tempo: o de duas rodadas atrás não volta na hora', () => {
    const feitos = ['ritmo', 'dedo-mestre', 'teclado-invisivel', 'linha-corrida']
    const saiu = new Set(
      Array.from({ length: 200 }, (_, semente) =>
        sortearFormato(CONFIG_PADRAO, situacao({ feitos }), comSemente(semente)),
      ),
    )
    expect([...saiu].sort()).toEqual(['memoria-dos-dedos', 'palavra-em-foco', 'ritmo'])
  })

  it('a segunda rodada pode ser qualquer um dos outros', () => {
    const feitos = ['linha-corrida']
    const saiu = Array.from({ length: 200 }, (_, semente) =>
      sortearFormato(CONFIG_PADRAO, situacao({ feitos }), comSemente(semente)),
    )
    expect(new Set(saiu).size).toBe(5)
  })

  it('a ordem muda de uma pessoa para outra', () => {
    const ordens = Array.from({ length: 20 }, (_, semente) => rodadas(4, {}, semente).join())
    expect(new Set(ordens).size).toBeGreaterThan(8)
  })
})

describe('o Dedo mestre', () => {
  it('as teclas de cada alvo, só entre as já ensinadas', () => {
    const doModulo = (teclas: readonly string[]) =>
      ALVOS_DO_DEDO_MESTRE.map(({ valor }) => teclasDoAlvo(valor, teclas).join(''))
    expect(doModulo(M2)).toEqual(['asdf', 'jklç', 'aç', 'sl', 'dk', 'fj'])
    expect(doModulo(M4)).toEqual(['asdfg', 'jklçh', 'aç', 'sl', 'dk', 'fjgh'])
  })

  it('começa pelo par da tecla mais fraca', () => {
    const estado = estadoTreinado(1)
    estado.unidades['ç'] = treinada({ precisao: 0.7 })
    estado.unidades[' '] = treinada({ precisao: 0.1 }) // o espaço não é de par nenhum
    expect(alvoMaisFraco(CTX, estado, M2)).toBe('mindinho')
    estado.unidades.k = treinada({ precisao: 0.5 })
    expect(alvoMaisFraco(CTX, estado, M2)).toBe('medio')
  })

  it('explica o alvo com as teclas de cada mão', () => {
    expect(explicarAlvo('medio', M2)).toBe('Os dois médios: D na esquerda, K na direita.')
    expect(explicarAlvo('indicador', M4)).toBe(
      'Os dois indicadores: F e G na esquerda, J e H na direita.',
    )
    expect(explicarAlvo('direita', M2)).toBe('Só a mão direita.')
  })
})

describe('o texto de cada formato', () => {
  const gerar = (formato: IdDoFormato, teclas = M4, alvo = 'medio' as const, semente = 1) =>
    conteudoDoFormato(CTX, estadoTreinado(3), formato, {
      palavras: PALAVRAS_EXEMPLO,
      teclas,
      alvo,
      rng: comSemente(semente),
    })

  it('RN01: nenhum formato pede tecla que ainda não foi ensinada', () => {
    for (const { id } of FORMATOS) {
      for (let semente = 0; semente < 30; semente++) {
        const { texto } = gerar(id, M2, 'medio', semente)
        expect([...texto].filter((letra) => !M2.includes(letra))).toEqual([])
      }
    }
  })

  it.each(['linha-corrida', 'palavra-em-foco', 'teclado-invisivel', 'ritmo'] as const)(
    '%s: a rodada normal, com 30 itens e todas as teclas',
    (id) => {
      const { itens, texto } = gerar(id)
      expect(itens).toHaveLength(30)
      expect(M4.filter((tecla) => !texto.includes(tecla))).toEqual([])
      expect(itens.some((item) => item.tipo === 'palavra')).toBe(true)
    },
  )

  it('memória: 12 sequências de 5 letras, sem espaço e sem letra repetida em seguida', () => {
    for (let semente = 0; semente < 30; semente++) {
      const { itens, texto } = gerar('memoria-dos-dedos', M2, 'medio', semente)
      expect(itens.map((item) => item.texto.length)).toEqual(Array(12).fill(5))
      expect(itens.every((item) => item.tipo === 'motor')).toBe(true) // RN12
      expect(texto).toBe(itens.map((item) => item.texto).join(''))
      expect(texto).not.toMatch(/ |(.)\1/)
    }
  })

  it('dedo mestre com um par: só as teclas dele, em partes iguais, nunca três vezes seguidas', () => {
    for (let semente = 0; semente < 30; semente++) {
      const { itens, texto } = gerar('dedo-mestre', M2, 'medio', semente)
      expect(texto).toMatch(/^[dk ]+$/)
      const vezes = (letra: string) => [...texto].filter((l) => l === letra).length
      expect([vezes('d'), vezes('k')]).toEqual([40, 40])
      expect(texto).not.toMatch(/ddd|kkk/)
      expect(itens.every((item) => item.tipo === 'motor')).toBe(true)
    }
  })

  it('dedo mestre com a mão esquerda: tem palavra de verdade; com a direita, é só exercício', () => {
    const opcoes = { palavras: PALAVRAS_EXEMPLO, teclas: M2, rng: comSemente(1) }
    const estado = estadoTreinado(1)
    const mao = (alvo: 'esquerda' | 'direita') =>
      conteudoDoFormato(CTX, estado, 'dedo-mestre', { ...opcoes, alvo })
    expect(mao('esquerda').texto).toMatch(/^[asdf ]+$/)
    expect(mao('esquerda').itens.some((item) => item.tipo === 'palavra')).toBe(true)
    expect(mao('direita').texto).toMatch(/^[jklç ]+$/)
    expect(mao('direita').itens.every((item) => item.tipo === 'motor')).toBe(true)
  })

  it('os tamanhos vêm do config (RN21)', () => {
    const ctx = contextoCom({ MEMORIA_SEQUENCIAS: 3, MEMORIA_LETRAS: 4, DEDO_MESTRE_LETRAS: 20 })
    const opcoes = { palavras: [], teclas: M2, alvo: 'medio', rng: comSemente(1) } as const
    const estado = estadoTreinado(1)
    expect(conteudoDoFormato(ctx, estado, 'memoria-dos-dedos', opcoes).texto).toHaveLength(12)
    const dedo = conteudoDoFormato(ctx, estado, 'dedo-mestre', opcoes).texto
    expect(dedo.replace(/ /g, '')).toHaveLength(20)
  })
})

describe('o andamento do metrônomo', () => {
  const comTempo = (tempoMs: number | null) => {
    const estado = estadoTreinado(0)
    for (const tecla of M1) estado.unidades[tecla] = treinada({ tempoMs })
    return andamentoDoAluno(CONFIG_PADRAO, estado)
  }

  it('começa no ritmo do aluno, de 5 em 5; sem dados, em 60', () => {
    expect(comTempo(500)).toBe(120)
    expect(comTempo(700)).toBe(85) // 85,7
    expect(comTempo(null)).toBe(60)
  })

  it('fica entre o mínimo e o máximo', () => {
    expect([comTempo(5000), comTempo(50)]).toEqual([30, 300])
    expect([25, 90, 305].map((n) => limitarAndamento(CONFIG_PADRAO, n))).toEqual([30, 90, 300])
  })
})

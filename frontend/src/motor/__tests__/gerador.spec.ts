import { describe, expect, it } from 'vitest'

import { CONFIG_PADRAO } from '../config'
import { criarEstado, teclasAte } from '../estado'
import {
  gerarExercicio,
  gerarFoco,
  gerarLetras,
  gerarPalavras,
  gerarMistura,
  gerarPalavrasSoltas,
  gerarPratica,
  gerarRecuperacao,
  gerarTeste,
  notaDaPalavra,
  palavrasDoModulo,
  separarRepetidos,
  temDuasMaos,
} from '../gerador'
import { registrarSessao, teclasInstaveis, teclasParaRecuperar } from '../progressao'
import type { Conteudo, ContextoMotor, EstadoAluno, ItemConteudo } from '../tipos'
import {
  comSemente,
  contextoCom,
  CTX,
  digitar,
  estadoTreinado,
  PALAVRAS_EXEMPLO,
  treinada,
} from './dados'

const MODULOS = [0, 1, 2, 3, 4]

/** Aluno começando o módulo do índice dado. */
function noModulo(indice: number): EstadoAluno {
  return { ...criarEstado(), etapaAtual: indice }
}

function contarGrupos(conteudo: Conteudo): Record<string, number> {
  const contagem: Record<string, number> = {}
  for (const item of conteudo.itens) {
    const grupo = item.grupo ?? 'sem grupo'
    contagem[grupo] = (contagem[grupo] ?? 0) + 1
  }
  return contagem
}

function temRepeticaoColada(itens: readonly ItemConteudo[]): boolean {
  return itens.some((item, i) => i > 0 && item.texto === itens[i - 1]?.texto)
}

describe('regras de todo conteúdo gerado', () => {
  it('RN01: treino e teste só usam teclas liberadas, em todos os módulos', () => {
    const rng = comSemente(1)
    for (const indice of MODULOS) {
      const liberadas = new Set(teclasAte(CTX, indice))
      const estado = noModulo(indice)
      const treino = gerarExercicio(CTX, estado, PALAVRAS_EXEMPLO, { rng })
      const teste = gerarTeste(CTX, estado, PALAVRAS_EXEMPLO, { rng })
      for (const letra of treino.texto + teste.texto) expect(liberadas).toContain(letra)
    }
  })

  it('RN12: item do tipo "palavra" é sempre do vocabulário; o resto sai como exercício motor', () => {
    const rng = comSemente(2)
    for (const indice of MODULOS) {
      const estado = noModulo(indice)
      const itens = [
        ...gerarExercicio(CTX, estado, PALAVRAS_EXEMPLO, { rng }).itens,
        ...gerarTeste(CTX, estado, PALAVRAS_EXEMPLO, { rng }).itens,
      ]
      for (const item of itens.filter((i) => i.tipo === 'palavra')) {
        expect(PALAVRAS_EXEMPLO).toContain(item.texto)
      }
    }
  })

  it('o texto é a lista de itens separada por espaço', () => {
    const conteudo = gerarExercicio(CTX, noModulo(0), PALAVRAS_EXEMPLO, { rng: comSemente(3) })
    expect(conteudo.texto).toBe(conteudo.itens.map((i) => i.texto).join(' '))
  })

  it('nunca o mesmo item duas vezes seguidas, no treino e no teste (doc 01, seção 4)', () => {
    const rng = comSemente(4)
    for (let rodada = 0; rodada < 100; rodada++) {
      for (const indice of MODULOS) {
        for (const palavras of [PALAVRAS_EXEMPLO, []]) {
          const estado = noModulo(indice)
          expect(
            temRepeticaoColada(
              gerarExercicio(CTX, estado, palavras, { quantidade: 50, rng }).itens,
            ),
          ).toBe(false)
          expect(temRepeticaoColada(gerarTeste(CTX, estado, palavras, { rng }).itens)).toBe(false)
        }
      }
    }
  })

  it('separarRepetidos desfaz repetição colada, inclusive no fim da lista', () => {
    const itens = ['asa', 'fada', 'fada', 'sala', 'sala'].map((texto) => ({
      texto,
      tipo: 'palavra' as const,
    }))
    separarRepetidos(itens)
    expect(temRepeticaoColada(itens)).toBe(false)
    expect(itens.map((i) => i.texto).sort()).toEqual(['asa', 'fada', 'fada', 'sala', 'sala'])
  })
})

describe('gerarExercicio (treino adaptativo)', () => {
  it('com menos de 8 palavras liberadas, o treino é todo de exercício motor, de 2 a 5 letras', () => {
    const { itens } = gerarExercicio(CTX, noModulo(0), [], { quantidade: 40, rng: comSemente(5) })
    expect(itens).toHaveLength(40)
    for (const item of itens) {
      expect(item.tipo).toBe('motor')
      expect(item.texto).toMatch(/^[asdf]{2,5}$/) // sem espaço dentro da sequência
    }
  })

  it('padrão: QTD_ITENS_PADRAO itens', () => {
    const { itens } = gerarExercicio(CTX, noModulo(4), PALAVRAS_EXEMPLO, { rng: comSemente(6) })
    expect(itens).toHaveLength(CONFIG_PADRAO.QTD_ITENS_PADRAO)
  })
})

// Achado 1 da simulação (doc 02, seção 11): com a MÉDIA dos pesos das letras,
// o 'a' (única vogal da linha central, presente em quase toda palavra) diluía a
// tecla fraca, e ela quase não aparecia. Regra: a palavra vale pelo ponto MAIS FRACO.
describe('achado 1: a palavra vale pela tecla mais fraca, não pela média', () => {
  it('a nota da palavra é o maior peso entre as letras e os bigramas dela', () => {
    const pesos: Record<string, number> = { f: 1, a: 1, ç: 6 }
    const nota = notaDaPalavra(
      'faça',
      (letra) => pesos[letra] ?? 1,
      () => 1,
    )
    expect(nota).toBe(6) // com a média seria (1 + 1 + 6 + 1) / 4 = 2,25
  })

  it('com só o Ç fraco, ele aparece em mais de 30% das palavras do treino (com a média, ~16%)', () => {
    // Módulo 4 (G e H): todas as teclas bem treinadas, menos o Ç (precisão 50%)
    const estado = estadoTreinado(3)
    estado.unidades['ç'] = treinada({ precisao: 0.5 })
    const rng = comSemente(7)
    let palavras = 0
    let comCedilha = 0
    const letras: Record<string, number> = {}
    for (let i = 0; i < 200; i++) {
      for (const item of gerarExercicio(CTX, estado, PALAVRAS_EXEMPLO, { quantidade: 50, rng })
        .itens) {
        if (item.tipo === 'palavra') {
          palavras++
          if (item.texto.includes('ç')) comCedilha++
        }
        for (const letra of item.texto) letras[letra] = (letras[letra] ?? 0) + 1
      }
    }
    // Medido na H05: com o máximo, 39% das palavras têm Ç e o A aparece 5,8 vezes
    // mais que o Ç; com a média, eram 15,8% e 12,9 vezes ("A recebia 12x mais treino").
    expect(comCedilha / palavras).toBeGreaterThan(0.3)
    expect((letras.a ?? 0) / (letras['ç'] ?? 1)).toBeLessThan(8)
  })
})

// Achado 3 (parte do gerador): J e K quase não têm palavras na linha central.
// A simulação mostra a consequência no tempo do aluno (simulacao.spec.ts).
// A cota mínima (H35) fica desligada aqui, para medir só esta regra.
describe('achado 3: tecla sem vocabulário ganha exercício motor focado nela', () => {
  const SEM_COTA = { COTA_MINIMA_TREINO: 0 }
  const estadoNoJklc = () => estadoTreinado(1, ['a', 's', 'd', 'f', ' ']) // J, K, L e Ç novas

  it('no módulo 2, J e K ganham exercício motor (pelo menos 2 por tecla), sempre com J ou K', () => {
    const { itens } = gerarExercicio(contextoCom(SEM_COTA), estadoNoJklc(), PALAVRAS_EXEMPLO, {
      quantidade: 50,
      rng: comSemente(8),
    })
    const motores = itens.filter((i) => i.tipo === 'motor')
    expect(motores.length).toBeGreaterThanOrEqual(4)
    for (const item of motores) expect(item.texto).toMatch(/[jk]/)
  })

  it('sem a regra (MIN_PALAVRAS_POR_TECLA = 0), J e K nem aparecem no treino', () => {
    const semRegra = contextoCom({ ...SEM_COTA, MIN_PALAVRAS_POR_TECLA: 0 })
    const { texto } = gerarExercicio(semRegra, estadoNoJklc(), PALAVRAS_EXEMPLO, {
      quantidade: 50,
      rng: comSemente(8),
    })
    expect(texto).not.toMatch(/[jk]/)
  })
})

// H35 (DEC-035): nenhuma tecla liberada some, por mais rara que seja nas palavras.
describe('cota mínima por tecla', () => {
  const RODADAS = 100

  /** Quantas vezes cada tecla liberada até o módulo aparece no texto. */
  function vezesPorTecla(texto: string, indice: number): number[] {
    const letras = teclasAte(CTX, indice).filter((tecla) => tecla !== ' ')
    return letras.map((letra) => [...texto].filter((l) => l === letra).length)
  }

  /** O aluno que acabou de chegar no módulo e o que já domina todas as teclas dele. */
  const alunos = (indice: number) => [
    estadoTreinado(indice, indice > 0 ? teclasAte(CTX, indice - 1) : []),
    estadoTreinado(indice),
  ]

  it('treino: em toda rodada de todo módulo, cada tecla tem pelo menos metade da parte igual', () => {
    const rng = comSemente(20)
    for (const indice of MODULOS) {
      for (const estado of alunos(indice)) {
        for (let i = 0; i < RODADAS; i++) {
          const { texto, itens } = gerarExercicio(CTX, estado, PALAVRAS_EXEMPLO, { rng })
          const vezes = vezesPorTecla(texto, indice)
          const parteIgual = vezes.reduce((a, b) => a + b) / vezes.length
          expect(Math.min(...vezes)).toBeGreaterThanOrEqual(0.5 * parteIgual)
          // O exercício entra no lugar de uma palavra: a rodada não cresce
          expect(itens).toHaveLength(CONFIG_PADRAO.QTD_ITENS_PADRAO)
        }
      }
    }
  })

  it('treino: sem a cota, há rodada do módulo 5 em que alguma tecla nem aparece', () => {
    const ctx = contextoCom({ COTA_MINIMA_TREINO: 0 })
    const rng = comSemente(21)
    const minimos = Array.from({ length: RODADAS }, () => {
      const { texto } = gerarExercicio(ctx, estadoTreinado(4), PALAVRAS_EXEMPLO, { rng })
      return Math.min(...vezesPorTecla(texto, 4))
    })
    expect(Math.min(...minimos)).toBe(0)
  })

  it('treino: mesmo com a cota, a maior parte do módulo 5 continua sendo palavra real', () => {
    const rng = comSemente(22)
    let palavras = 0
    for (let i = 0; i < RODADAS; i++) {
      const { itens } = gerarExercicio(CTX, estadoTreinado(4), PALAVRAS_EXEMPLO, { rng })
      palavras += itens.filter((item) => item.tipo === 'palavra').length
    }
    expect(palavras / RODADAS).toBeGreaterThan(CONFIG_PADRAO.QTD_ITENS_PADRAO / 2)
  })

  it('treino: sem vocabulário, a cota vale do mesmo jeito', () => {
    const rng = comSemente(23)
    const estado = estadoTreinado(4)
    estado.unidades.k = treinada({ precisao: 0.3 }) // o K puxa quase tudo para ele
    for (let i = 0; i < RODADAS; i++) {
      const vezes = vezesPorTecla(gerarExercicio(CTX, estado, [], { rng }).texto, 4)
      const parteIgual = vezes.reduce((a, b) => a + b) / vezes.length
      expect(Math.min(...vezes)).toBeGreaterThanOrEqual(0.5 * parteIgual)
    }
  })

  it('treino: a cota não tira espaço da tecla fraca, que o treino adaptativo está puxando', () => {
    const estado = estadoTreinado(4)
    estado.unidades.k = treinada({ precisao: 0.3 })
    const vezesDoK = (ctx: ContextoMotor) => {
      const rng = comSemente(28)
      let total = 0
      for (let i = 0; i < 300; i++) {
        const { texto } = gerarExercicio(ctx, estado, PALAVRAS_EXEMPLO, { rng })
        total += [...texto].filter((letra) => letra === 'k').length
      }
      return total / 300
    }
    const semCota = vezesDoK(contextoCom({ COTA_MINIMA_TREINO: 0 }))
    expect(vezesDoK(CTX)).toBeGreaterThan(0.97 * semCota) // 3% de folga para o sorteio
  })

  it('treino só de uma tecla ou de duas funciona', () => {
    for (const teclas of [['k'], ['k', 'f']]) {
      const { texto } = gerarExercicio(CTX, estadoTreinado(4), PALAVRAS_EXEMPLO, {
        teclas,
        rng: comSemente(24),
      })
      for (const tecla of teclas) expect(texto).toContain(tecla)
    }
  })

  it('teste: toda tecla liberada é pedida pelo menos 3 vezes, até o K (DEC-202)', () => {
    const rng = comSemente(25)
    for (const indice of MODULOS) {
      for (const estado of alunos(indice)) {
        for (let i = 0; i < RODADAS; i++) {
          const { texto, itens } = gerarTeste(CTX, estado, PALAVRAS_EXEMPLO, { rng })
          expect(Math.min(...vezesPorTecla(texto, indice))).toBeGreaterThanOrEqual(3)
          expect([...texto].length).toBeGreaterThanOrEqual(CONFIG_PADRAO.MIN_CARACTERES_TESTE)
          for (const item of itens) {
            // RN12: o que entrou pela cota é exercício motor, e não palavra
            expect(item.grupo === 'motor').toBe(item.tipo === 'motor')
          }
        }
      }
    }
  })

  it('teste: sem o mínimo, o K nunca cai', () => {
    const ctx = contextoCom({ MIN_VEZES_TECLA_TESTE: 0 })
    const rng = comSemente(26)
    for (let i = 0; i < RODADAS; i++) {
      expect(gerarTeste(ctx, estadoTreinado(4), PALAVRAS_EXEMPLO, { rng }).texto).not.toContain('k')
    }
  })

  it('o exercício da cota nunca pede a mesma tecla duas vezes seguidas', () => {
    const ctx = contextoCom({ MIN_PALAVRAS_POR_TECLA: 0 }) // todo exercício vem da cota
    const rng = comSemente(27)
    for (let i = 0; i < RODADAS; i++) {
      const { itens } = gerarExercicio(ctx, estadoTreinado(4), PALAVRAS_EXEMPLO, { rng })
      const exercicios = itens.filter((item) => item.tipo === 'motor')
      expect(exercicios.length).toBeGreaterThan(0)
      for (const { texto } of exercicios) expect(texto).not.toMatch(/(.)\1/)
    }
  })
})

describe('gerarTeste (teste de conclusão)', () => {
  it('RN04 e RN05: 60% novo, 25% revisão e 15% reforço quando há vocabulário', () => {
    // Módulo 4 (G e H), com G e H ainda não vistas: elas são as mais fracas
    const estado = estadoTreinado(3, teclasAte(CTX, 2))
    // Sem o mínimo por tecla (H35), para conferir só as três fatias
    const ctx = contextoCom({ MIN_VEZES_TECLA_TESTE: 0 })
    const teste = gerarTeste(ctx, estado, PALAVRAS_EXEMPLO, { rng: comSemente(9) })
    expect(contarGrupos(teste)).toEqual({ novo: 18, revisao: 8, reforco: 4 })
    for (const item of teste.itens.filter((i) => i.grupo === 'novo')) {
      expect(item.texto).toMatch(/[gh]/) // novo = palavra com tecla nova
    }
    for (const item of teste.itens.filter((i) => i.grupo === 'revisao')) {
      expect(item.texto).not.toMatch(/[gh]/) // revisão = só teclas de antes
    }
  })

  it('no módulo de integração, "novo" é palavra que usa as duas mãos', () => {
    const teste = gerarTeste(CTX, estadoTreinado(2), PALAVRAS_EXEMPLO, { rng: comSemente(10) })
    const novos = teste.itens.filter((i) => i.grupo === 'novo')
    expect(novos.length).toBeGreaterThan(0)
    for (const item of novos) {
      expect(item.texto).toMatch(/[asdf]/) // mão esquerda
      expect(item.texto).toMatch(/[jklç]/) // mão direita
    }
  })

  it('RN08: evita as palavras do treino quando sobra vocabulário, e não repete palavra', () => {
    const evitar = PALAVRAS_EXEMPLO.slice(0, 10) // sobram 35 palavras para 30 itens
    const teste = gerarTeste(CTX, estadoTreinado(4), PALAVRAS_EXEMPLO, {
      evitar,
      rng: comSemente(11),
    })
    const palavras = teste.itens.map((i) => i.texto)
    expect(palavras.filter((p) => evitar.includes(p))).toEqual([])
    expect(new Set(palavras).size).toBe(palavras.length)
  })

  it('com pouca palavra liberada, repete palavras reais em vez de virar exercício motor (DEC-097)', () => {
    // Módulo 1: só 10 palavras do exemplo usam apenas A, S, D e F
    const teste = gerarTeste(CTX, estadoTreinado(0), PALAVRAS_EXEMPLO, { rng: comSemente(12) })
    expect(teste.itens).toHaveLength(30)
    expect(teste.itens.every((i) => i.tipo === 'palavra')).toBe(true)
    expect(new Set(teste.itens.map((i) => i.texto)).size).toBe(10)
  })

  it('RN13: sem vocabulário, o teste é de exercício motor nas 2 teclas mais fracas', () => {
    const estado = estadoTreinado(0)
    estado.unidades.f = treinada({ precisao: 0.6 })
    estado.unidades.d = treinada({ precisao: 0.8 })
    const teste = gerarTeste(CTX, estado, [], { rng: comSemente(13) })
    for (const item of teste.itens) {
      expect(item).toMatchObject({ tipo: 'motor', grupo: 'motor' })
      expect(item.texto).toMatch(/[df]/)
    }
  })

  it('o teste nunca nasce curto: tem pelo menos MIN_CARACTERES_TESTE caracteres (DEC-096)', () => {
    const rng = comSemente(14)
    for (let rodada = 0; rodada < 50; rodada++) {
      for (const indice of MODULOS) {
        const teste = gerarTeste(CTX, noModulo(indice), [], { rng })
        expect([...teste.texto].length).toBeGreaterThanOrEqual(CONFIG_PADRAO.MIN_CARACTERES_TESTE)
        expect(teste.itens.length).toBeGreaterThanOrEqual(CONFIG_PADRAO.QTD_ITENS_PADRAO)
      }
    }
  })
})

describe('gerarPratica (aula: aquisição e combinação)', () => {
  const SEMENTES = Array.from({ length: 200 }, (_, i) => i + 1)

  it('cada tecla aparece o número pedido de vezes, tudo como exercício motor (RN12)', () => {
    for (const semente of SEMENTES) {
      const { texto, itens } = gerarPratica(CTX, ['f', 'd', ' '], 12, comSemente(semente))
      expect([...texto].filter((letra) => letra === 'f')).toHaveLength(12)
      expect([...texto].filter((letra) => letra === 'd')).toHaveLength(12)
      expect(itens.every((item) => item.tipo === 'motor')).toBe(true)
      expect(texto).toBe(itens.map((item) => item.texto).join(' '))
    }
  })

  it('nunca a mesma tecla três vezes seguidas, nem item curto ou comprido demais', () => {
    for (const semente of SEMENTES) {
      const { itens } = gerarPratica(CTX, ['f', 'd'], 12, comSemente(semente))
      for (const { texto } of itens) {
        expect(texto).not.toMatch(/(.)\1\1/)
        expect(texto.length).toBeGreaterThanOrEqual(CONFIG_PADRAO.TAMANHO_MOTOR_MIN)
        expect(texto.length).toBeLessThanOrEqual(
          CONFIG_PADRAO.TAMANHO_MOTOR_MAX + CONFIG_PADRAO.TAMANHO_MOTOR_MIN - 1,
        )
      }
    }
  })
})

describe('gerarPalavras (aula: palavras reais)', () => {
  it('as mais comuns que as teclas liberam, uma vez cada (RN01, RN10)', () => {
    const lista = ['da', 'de', 'asa', 'sala', 'fada', 'assada']
    const { itens } = gerarPalavras(lista, [...'asdf '], 3, comSemente(1))
    expect(itens.map((item) => item.texto).sort()).toEqual(['asa', 'da', 'fada'])
    expect(itens.every((item) => item.tipo === 'palavra')).toBe(true)
  })

  it('nenhuma palavra liberada: lista vazia', () => {
    expect(gerarPalavras(['jaca'], [...'asdf '], 10)).toEqual({ texto: '', itens: [] })
  })
})

describe('palavrasDoModulo (as que são a cara do módulo)', () => {
  const lista = ['da', 'sala', 'ala', 'laje', 'haja', 'saga']
  const doModulo = (indice: number) => palavrasDoModulo(CTX.etapas[indice]!, lista)

  it('tecla nova, duas mãos ou tudo, conforme o foco, sem mudar a ordem', () => {
    expect(doModulo(1)).toEqual(['sala', 'ala', 'laje', 'haja'])
    expect(doModulo(2)).toEqual(['sala', 'ala', 'laje', 'haja'])
    expect(doModulo(3)).toEqual(['haja', 'saga'])
    expect(doModulo(4)).toEqual(lista)
  })
})

describe('gerarRecuperacao (H16)', () => {
  const SORTEIOS = Array.from({ length: 100 }, (_, i) => i + 1)
  const contar = (textos: string[], letra: string) => textos.join('').split(letra).length - 1
  const ESQUERDA = 'asdfg'

  function gerar(indice: number, alvos: string[], semente = 1, palavras = PALAVRAS_EXEMPLO) {
    const opcoes = { alvos, teclas: teclasAte(CTX, indice), rng: comSemente(semente) }
    const conteudo = gerarRecuperacao(CTX, palavras, opcoes)
    const da = (parte: string) => conteudo.itens.filter((item) => item.parte === parte)
    const textos = (parte: string) => da(parte).map((item) => item.texto)
    return { ...conteudo, da, textos }
  }

  it('critério da H16: mira as teclas fracas, e quem acerta tudo sai com elas na meta', () => {
    for (const semente of SORTEIOS) {
      for (const [indice, fracas] of [
        [0, ['s', 'f']],
        [1, ['k']],
        [3, ['g', 'h']],
        [4, ['k', 'ç']],
      ] as const) {
        const estado = estadoTreinado(indice)
        for (const tecla of fracas) estado.unidades[tecla] = treinada({ precisao: 0.9 })
        const alvos = teclasParaRecuperar(CTX, estado, indice)
        expect(alvos).toEqual([...fracas])
        const { texto } = gerar(indice, alvos, semente)
        const opcoes = { tipo: 'treino', indice } as const
        const depois = registrarSessao(CTX, estado, digitar(texto), '2026-12-28', opcoes).estado
        expect(teclasInstaveis(CTX, depois, indice)).toEqual([])
      }
    }
  })

  it('três partes, na ordem: vizinhas, a outra mão e palavras', () => {
    const { itens, texto } = gerar(4, ['k', 'j'])
    const partes = itens.map((item) => item.parte)
    expect([...new Set(partes)]).toEqual(['vizinhas', 'maos', 'palavras'])
    expect(partes).toEqual([...partes].sort((a, b) => partes.indexOf(a) - partes.indexOf(b)))
    expect(texto).toBe(itens.map((item) => item.texto).join(' '))
  })

  it('cada tecla fraca aparece o mínimo de vezes em cada parte, com as companheiras certas', () => {
    for (const semente of SORTEIOS) {
      const { da, textos } = gerar(4, ['k', 'd'], semente)
      for (const alvo of ['k', 'd']) {
        expect(contar(textos('vizinhas'), alvo)).toBeGreaterThanOrEqual(
          CONFIG_PADRAO.RECUPERACAO_VEZES,
        )
        expect(contar(textos('maos'), alvo)).toBeGreaterThanOrEqual(CONFIG_PADRAO.RECUPERACAO_VEZES)
      }
      for (const { texto, tipo } of [...da('vizinhas'), ...da('maos')]) {
        expect(tipo).toBe('motor') // RN12
        expect(texto).toMatch(/[kd]/)
      }
      const naEsquerda = (texto: string) => [...texto].filter((l) => ESQUERDA.includes(l)).length
      for (const texto of textos('vizinhas')) expect([0, texto.length]).toContain(naEsquerda(texto))
      for (const texto of textos('maos')) {
        expect(naEsquerda(texto)).toBeGreaterThan(0)
        expect(naEsquerda(texto)).toBeLessThan(texto.length)
      }
    }
  })

  it('no módulo 1 só existe uma mão: duas partes, com as mesmas repetições no total', () => {
    const { itens, textos } = gerar(0, ['s'])
    expect([...new Set(itens.map((item) => item.parte))]).toEqual(['vizinhas', 'palavras'])
    expect(contar(textos('vizinhas'), 's')).toBeGreaterThanOrEqual(
      2 * CONFIG_PADRAO.RECUPERACAO_VEZES,
    )
  })

  it('fecha com palavras reais: as da tecla fraca ou, para o K, metade de outras', () => {
    const vocabulario = new Set(PALAVRAS_EXEMPLO)
    for (const semente of SORTEIOS) {
      const comPalavras = gerar(4, ['l', 'g'], semente).da('palavras')
      expect(comPalavras).toHaveLength(CONFIG_PADRAO.RECUPERACAO_PALAVRAS)
      for (const { texto, tipo } of comPalavras) {
        expect(tipo).toBe('palavra')
        expect(vocabulario).toContain(texto)
        expect(texto).toMatch(/[lg]/)
      }
      expect(new Set(comPalavras.map((item) => item.texto)).size).toBe(comPalavras.length)

      const semPalavras = gerar(4, ['k'], semente).da('palavras')
      const exercicios = semPalavras.filter((item) => item.tipo === 'motor')
      expect(semPalavras).toHaveLength(10)
      expect(exercicios).toHaveLength(5)
      for (const { texto } of exercicios) expect(texto).toContain('k')
    }
  })

  it('RN01 em todos os módulos; a mesma tecla nunca vem duas vezes seguidas no exercício', () => {
    for (const indice of MODULOS) {
      const liberadas = teclasAte(CTX, indice)
      for (const alvo of liberadas.filter((tecla) => tecla !== ' ')) {
        const { itens, da, texto } = gerar(indice, [alvo], indice + 1)
        for (const letra of texto) expect(liberadas).toContain(letra)
        for (const { texto: exercicio } of itens.filter((item) => item.tipo === 'motor')) {
          expect(exercicio).not.toMatch(/(.)\1/u)
        }
        for (const parte of ['vizinhas', 'maos', 'palavras']) {
          expect(temRepeticaoColada(da(parte))).toBe(false)
        }
      }
    }
  })

  it('sem vocabulário nenhum, a última parte é toda de exercício (RN13)', () => {
    const { da } = gerar(1, ['j', 'l'], 1, [])
    expect(da('palavras')).toHaveLength(10)
    expect(da('palavras').every((item) => item.tipo === 'motor')).toBe(true)
  })

  it('é curta: uns 3 minutos para quem está começando (10 PPM = 50 caracteres por minuto)', () => {
    for (const semente of SORTEIOS) {
      expect(gerar(4, ['k', 'ç'], semente).texto.length).toBeLessThanOrEqual(175)
    }
  })
})

describe('gerarFoco (o treino de uma tecla só, H21)', () => {
  it('só exercício, com a tecla em todos os itens, sem repetir em seguida (RN01, RN12)', () => {
    for (const indice of MODULOS) {
      const teclas = teclasAte(CTX, indice)
      for (const alvo of teclas.filter((tecla) => tecla !== ' ')) {
        for (let semente = 1; semente <= 20; semente++) {
          const { itens, texto } = gerarFoco(CTX, { alvo, teclas, rng: comSemente(semente) })
          // Um expect por rodada, e não por letra: são milhares de letras, e cada expect custa caro
          expect([...texto].filter((letra) => !teclas.includes(letra))).toEqual([])
          for (const item of itens) {
            expect(item.tipo).toBe('motor')
            expect(item.texto).toContain(alvo)
            expect(item.texto).not.toMatch(/(.)\1/u)
            expect(item.texto.length).toBeGreaterThanOrEqual(CONFIG_PADRAO.TAMANHO_MOTOR_MIN)
          }
          expect(itens.some((item, i) => item.texto === itens[i - 1]?.texto)).toBe(false)
          expect(texto).toBe(itens.map((item) => item.texto).join(' '))
          const vezes = texto.split(alvo).length - 1
          expect(vezes).toBeGreaterThanOrEqual(CONFIG_PADRAO.FOCO_VEZES)
          // Uns 2 minutos para quem está começando (10 PPM = 50 caracteres por minuto)
          expect(texto.length).toBeLessThanOrEqual(110)
        }
      }
    }
  })

  it('quem acerta tudo leva a tecla de 90% para a meta', () => {
    const estado = estadoTreinado(4)
    estado.unidades.k = treinada({ precisao: 0.9 })
    const { texto } = gerarFoco(CTX, { alvo: 'k', teclas: teclasAte(CTX, 4), rng: comSemente(1) })
    const { estado: depois } = registrarSessao(CTX, estado, digitar(texto), '2026-12-26', {
      tipo: 'treino',
    })
    expect(depois.unidades.k!.precisao).toBeGreaterThanOrEqual(CONFIG_PADRAO.PRECISAO_POR_TECLA)
  })
})

describe('gerarLetras (jogos de letras soltas, H23)', () => {
  it('uma letra por item, só ensinada, nunca o espaço nem a mesma em seguida (RN01, RN12)', () => {
    for (const indice of MODULOS) {
      const teclas = teclasAte(CTX, indice)
      const itens = gerarLetras(CTX, noModulo(indice), {
        teclas,
        quantidade: 300,
        rng: comSemente(indice + 1),
      })
      expect(itens).toHaveLength(300)
      const letras = itens.map((item) => item.texto)
      expect(new Set(letras)).toEqual(new Set(teclas.filter((tecla) => tecla !== ' ')))
      expect(letras.some((letra, i) => letra === letras[i - 1])).toBe(false)
      expect(itens.every((item) => item.tipo === 'motor')).toBe(true)
    }
  })

  it('a primeira não repete a última que já tinha saído', () => {
    for (let semente = 1; semente <= 50; semente++) {
      const [primeira] = gerarLetras(CTX, noModulo(0), {
        teclas: [...'asdf '],
        quantidade: 1,
        anterior: 'f',
        rng: comSemente(semente),
      })
      expect(primeira!.texto).not.toBe('f')
    }
  })

  it('puxa a tecla fraca, até o K, que não tem palavra', () => {
    const estado = estadoTreinado(4)
    const quantosK = (precisao: number) => {
      estado.unidades.k = treinada({ precisao })
      const opcoes = { teclas: teclasAte(CTX, 4), quantidade: 400, rng: comSemente(3) }
      return gerarLetras(CTX, estado, opcoes).filter((item) => item.texto === 'k').length
    }
    expect(quantosK(0.7)).toBeGreaterThan(2 * quantosK(0.99))
  })

  it('alternarMaos: uma de cada mão, começando pela que não foi a última', () => {
    const opcoes = { teclas: teclasAte(CTX, 4), quantidade: 200, alternarMaos: true }
    for (const anterior of ['f', 'j']) {
      const itens = gerarLetras(CTX, noModulo(4), { ...opcoes, anterior, rng: comSemente(5) })
      const letras = [anterior, ...itens.map((item) => item.texto)]
      const esquerda = letras.map((letra) => 'asdfg'.includes(letra))
      expect(esquerda.every((lado, i) => i === 0 || lado !== esquerda[i - 1])).toBe(true)
    }
    expect(temDuasMaos(teclasAte(CTX, 0))).toBe(false)
    expect(temDuasMaos(teclasAte(CTX, 1))).toBe(true)
  })
})

describe('gerarMistura (jogos)', () => {
  const gerar = (opcoes: Partial<Parameters<typeof gerarMistura>[2]> = {}, estado = noModulo(4)) =>
    gerarMistura(CTX, estado, {
      palavras: PALAVRAS_EXEMPLO,
      teclas: teclasAte(CTX, 4),
      quantidade: 400,
      fracaoMotor: 0.33,
      rng: comSemente(5),
      ...opcoes,
    })
  const quantosMotor = (itens: ItemConteudo[]) => itens.filter((i) => i.tipo === 'motor').length

  it('na quantidade pedida, com a fração de exercícios pedida', () => {
    expect(gerar()).toHaveLength(400)
    expect(quantosMotor(gerar()) / 400).toBeCloseTo(0.33, 1)
    expect(quantosMotor(gerar({ fracaoMotor: 0 }))).toBe(0)
    expect(quantosMotor(gerar({ fracaoMotor: 1 }))).toBe(400)
  })

  it('RN01: palavra só da lista, e exercício só com as teclas ensinadas, sem o espaço', () => {
    const certo = ({ tipo, texto }: ItemConteudo) =>
      tipo === 'palavra' ? PALAVRAS_EXEMPLO.includes(texto) : /^[asdf]{2,5}$/.test(texto)
    expect(gerar({ teclas: [...'asdf '] }).filter((item) => !certo(item))).toEqual([])
  })

  it('nenhum exercício repete a letra em seguida', () => {
    for (const { texto } of gerar({ fracaoMotor: 1 })) expect(texto).not.toMatch(/(.)\1/)
    for (const { texto } of gerar({ fracaoMotor: 1, alvos: ['k'] })) {
      expect(texto).not.toMatch(/(.)\1/)
      expect(texto).toContain('k')
    }
  })

  it('nada volta antes de 4 outros, contando o que já tinha saído', () => {
    const anteriores = gerar({ quantidade: 4 })
    // Três letras: sem a regra, "as" voltaria toda hora
    const novos = gerar({ anteriores, teclas: [...'asd '], palavras: PALAVRAS_EXEMPLO.slice(0, 7) })
    expect(novos).toHaveLength(400)
    const saiu = [...anteriores, ...novos].map((item) => item.texto)
    for (const [i, texto] of saiu.entries()) {
      expect(saiu.slice(Math.max(0, i - 4), i)).not.toContain(texto)
    }
  })

  it('sem palavra para revezar, sai só exercício', () => {
    expect(quantosMotor(gerar({ palavras: [], fracaoMotor: 0 }))).toBe(400)
    expect(quantosMotor(gerar({ palavras: ['asa'], fracaoMotor: 0 }))).toBe(400)
    expect(quantosMotor(gerar({ palavras: ['asa', 'das'], fracaoMotor: 0 }))).toBe(0)
  })

  it('puxa a tecla fraca nos dois', () => {
    const quantos = (precisao: number) => {
      const estado = estadoTreinado(4)
      estado.unidades.h = treinada({ precisao })
      const comH = gerar({}, estado).filter((item) => item.texto.includes('h'))
      return { motor: quantosMotor(comH), palavra: comH.length - quantosMotor(comH) }
    }
    const fraca = quantos(0.7)
    const forte = quantos(0.99)
    expect(fraca.motor).toBeGreaterThan(forte.motor * 1.5)
    expect(fraca.palavra).toBeGreaterThan(forte.palavra * 1.5)
  })
})

describe('gerarPalavrasSoltas (jogos)', () => {
  const gerar = (opcoes: Partial<Parameters<typeof gerarPalavrasSoltas>[2]> = {}) =>
    gerarPalavrasSoltas(CTX, noModulo(4), {
      palavras: PALAVRAS_EXEMPLO,
      quantidade: 300,
      rng: comSemente(2),
      ...opcoes,
    })
  const textos = (itens: ItemConteudo[]) => itens.map((item) => item.texto)

  it('só palavra real da lista, na quantidade pedida', () => {
    const itens = gerar()
    expect(itens).toHaveLength(300)
    expect(itens.every((i) => i.tipo === 'palavra' && PALAVRAS_EXEMPLO.includes(i.texto))).toBe(
      true,
    )
  })

  it('uma palavra só volta depois de 4 outras, contando as que já tinham saído', () => {
    const anteriores = ['asa', 'das', 'fada', 'sala']
    const palavras = [...anteriores, 'falsa', 'salsa']
    const saiu = [...anteriores, ...textos(gerar({ palavras, anteriores }))]
    for (const [i, palavra] of saiu.entries()) {
      expect(saiu.slice(Math.max(0, i - 4), i)).not.toContain(palavra)
    }
  })

  it('com pouca palavra, espera menos: com duas, elas se alternam', () => {
    expect(textos(gerar({ palavras: ['asa', 'das'], anteriores: ['asa'], quantidade: 4 }))).toEqual(
      ['das', 'asa', 'das', 'asa'],
    )
  })

  it('puxa as palavras com a tecla fraca', () => {
    const quantas = (precisao: number) => {
      const estado = estadoTreinado(4)
      estado.unidades.h = treinada({ precisao })
      const itens = gerarPalavrasSoltas(CTX, estado, {
        palavras: PALAVRAS_EXEMPLO,
        quantidade: 400,
        rng: comSemente(3),
      })
      return itens.filter((item) => item.texto.includes('h')).length
    }
    expect(quantas(0.7)).toBeGreaterThan(1.5 * quantas(0.99))
  })
})

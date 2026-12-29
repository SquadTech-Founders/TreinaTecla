import { describe, expect, it } from 'vitest'

import { comRevisao } from '@/__tests__/progresso'
import { nomeTecla, somarDias } from '@/motor'
import { ETAPAS, estadoTreinado } from '@/motor/__tests__/dados'
import type { MissaoRespondida, RespostaDaMissao } from '@/progresso/formato'
import {
  MISSOES,
  missoesAbertasEm,
  quandoTermina,
  recadoDaResposta,
  semanasDeMissao,
} from '../missoes'

const ABRIU = '2026-12-04' // uma sexta
const IDS = MISSOES.map(({ id }) => id)

/** A resposta da semana número n (0 = a primeira). */
function na(
  n: number,
  resposta: RespostaDaMissao,
  mudancas: Partial<MissaoRespondida> = {},
): MissaoRespondida {
  const inicio = somarDias(ABRIU, n * 7)
  const respondidaEm = `${somarDias(inicio, 6)}T20:00:00.000Z`
  return { inicio, missao: IDS[n % 6]!, resposta, respondidaEm, ...mudancas }
}
const naSemana = (n: number, dia = 0) => somarDias(ABRIU, n * 7 + dia)
const missoes = (respondidas: MissaoRespondida[], hoje: string) =>
  semanasDeMissao(ABRIU, respondidas, hoje).map(({ missao }) => missao.id)

describe('MISSOES', () => {
  it('são 6, com ids diferentes e no formato que a API aceita', () => {
    expect(new Set(IDS).size).toBe(6)
    for (const id of IDS) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/)
      expect(id.length).toBeLessThanOrEqual(30)
    }
  })

  it('só pedem tecla que a linha central ensina', () => {
    const ensinadas = ETAPAS.flatMap((etapa) => etapa.teclasNovas).map((t) =>
      nomeTecla(t).toLowerCase(),
    )
    const pedidas = MISSOES.flatMap(({ teclas }) => teclas?.toLowerCase().split(' ') ?? [])
    expect(pedidas.length).toBeGreaterThan(10)
    expect(pedidas.filter((tecla) => !ensinadas.includes(tecla))).toEqual([])
  })
})

describe('missoesAbertasEm', () => {
  it('no dia em que a linha central foi dominada; antes disso, trancadas', () => {
    expect(missoesAbertasEm(ETAPAS, estadoTreinado(4))).toBeNull()
    const { aluno } = comRevisao({ nivel: 0, falhas: 0, proxima: '2026-12-04' })
    expect(missoesAbertasEm(ETAPAS, aluno)).toBe('2026-12-03')
    expect(missoesAbertasEm([], aluno)).toBeNull() // os módulos ainda não chegaram da API
  })
})

describe('semanasDeMissao: uma missão por semana (critério da H28)', () => {
  it('a semana tem 7 dias inteiros, a partir do dia em que liberou', () => {
    for (let dia = 0; dia < 7; dia++) {
      expect(semanasDeMissao(ABRIU, [], naSemana(0, dia))).toEqual([
        { missao: MISSOES[0], inicio: '2026-12-04', fim: '2026-12-10', resposta: null },
      ])
    }
    expect(semanasDeMissao(ABRIU, [], naSemana(1))[1]).toEqual({
      missao: MISSOES[1],
      inicio: '2026-12-11',
      fim: '2026-12-17',
      resposta: null,
    })
  })

  it('em rodízio: depois da sexta, volta pra primeira', () => {
    expect(missoes([], naSemana(6))).toEqual([...IDS, IDS[0]])
    expect(missoes([na(5, 'todos')], naSemana(6))[6]).toBe(IDS[0])
  })

  it('"nenhum" repete a missão, quantas vezes for. As outras respostas trazem a próxima', () => {
    const [a, b, c] = IDS
    const deNovo = na(1, 'nenhum', { missao: a })
    expect(missoes([na(0, 'nenhum')], naSemana(1))).toEqual([a, a])
    expect(missoes([na(0, 'nenhum'), deNovo], naSemana(2))).toEqual([a, a, a])
    expect(missoes([na(0, 'nenhum')], naSemana(2))).toEqual([a, a, b])
    for (const resposta of ['um-ou-dois', 'tres-a-seis', 'todos'] as const) {
      expect(missoes([na(0, resposta)], naSemana(2))).toEqual([a, b, c])
    }
  })

  it('respondeu a de agora e depois a passada: a de agora não muda', () => {
    const [a, b] = IDS
    expect(missoes([na(1, 'todos'), na(0, 'nenhum')], naSemana(1, 6))).toEqual([a, b])
  })

  it('missão que este app não conhece: segue a conta, com a resposta guardada', () => {
    const doFuturo = na(0, 'todos', { missao: 'do-futuro' })
    expect(semanasDeMissao(ABRIU, [doFuturo], naSemana(1))).toMatchObject([
      { missao: MISSOES[0], resposta: 'todos' },
      { missao: MISSOES[1], resposta: null },
    ])
  })

  it('o começo de tudo mudou ao juntar dois computadores: a resposta cai na semana em que tá', () => {
    // As duas são da mesma semana, contada de um jeito em cada computador: vale a última
    const uma = na(0, 'nenhum', { inicio: '2026-12-10', respondidaEm: '2026-12-10T10:00:00.000Z' })
    const outra = na(0, 'todos', { respondidaEm: '2026-12-10T12:00:00.000Z' })
    for (const respondidas of [
      [uma, outra],
      [outra, uma],
    ]) {
      const semanas = semanasDeMissao(ABRIU, respondidas, naSemana(1))
      expect(semanas.map((s) => s.resposta)).toEqual(['todos', null])
    }
  })

  it('a semana vai do primeiro ao último dia, sem buraco', () => {
    for (const dia of [0, 6]) {
      const respondida = na(0, 'todos', { inicio: naSemana(0, dia) })
      const semanas = semanasDeMissao(ABRIU, [respondida], naSemana(1))
      expect(semanas.map((s) => s.resposta)).toEqual(['todos', null])
    }
  })

  it('relógio do computador atrasado: mostra a primeira', () => {
    expect(missoes([], '2026-11-01')).toEqual([IDS[0]])
  })
})

describe('os textos', () => {
  const semana = (dia: number, respondidas: MissaoRespondida[] = []) =>
    semanasDeMissao(ABRIU, respondidas, naSemana(0, dia))[0]!

  it('quando termina', () => {
    const textos = [0, 4, 5, 6].map((dia) => quandoTermina(semana(dia), naSemana(0, dia)))
    expect(textos).toEqual(['termina quinta', 'termina quinta', 'termina amanhã', 'termina hoje'])
  })

  it('no último dia, a resposta diz qual é a próxima', () => {
    expect(recadoDaResposta(semana(6))).toContain('Ninguém tá vigiando')
    expect(recadoDaResposta(semana(6, [na(0, 'nenhum')]))).toContain('volta amanhã')
    expect(recadoDaResposta(semana(6, [na(0, 'todos')]))).toContain('chega amanhã')
  })

  it('na semana seguinte, a resposta vale na hora, e não promete o que não acontece', () => {
    const recado = (...respondidas: MissaoRespondida[]) => {
      const [passada, atual] = semanasDeMissao(ABRIU, respondidas, naSemana(1, 6))
      return recadoDaResposta(passada!, atual)
    }
    expect(recado(na(0, 'nenhum'))).toContain('volta agora')
    expect(recado(na(0, 'todos'))).toBe('Valeu! Bora pra próxima.')
    expect(recado(na(0, 'nenhum'), na(1, 'todos'))).toBe('Acontece. Fica anotado.')
  })
})

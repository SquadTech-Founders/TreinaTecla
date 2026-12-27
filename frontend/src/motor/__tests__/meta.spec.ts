import { describe, expect, it } from 'vitest'

import {
  bateuNaUltima,
  calcularEmbalo,
  calcularMeta,
  diasTreinados,
  maiorEmbalo,
  metaDoDia,
  type TempoTreinado,
} from '../meta'
import { contextoCom, CTX, estadoTreinado, treinada } from './dados'

const MINUTO = 60_000
const treino = (dia: string, minutos: number, metaMin: number | null = 5): TempoTreinado => ({
  dia,
  duracaoMs: minutos * MINUTO,
  metaMin,
})
/** Um dia de dezembro com a meta batida. */
const batido = (dia: number) => treino(`2026-12-${String(dia).padStart(2, '0')}`, 5)

describe('calcularMeta (DEC-033)', () => {
  /** Quem está no módulo 5 (11 teclas, com o espaço) e domina só as primeiras. */
  const dominando = (quantas: number) =>
    calcularMeta(CTX, estadoTreinado(4, [...'asdfjklçgh '].slice(0, quantas)))

  it('5 min, mais 1 a cada 4 teclas dominadas', () => {
    expect([0, 3, 4, 7, 8, 11].map(dominando)).toEqual([5, 5, 6, 6, 7, 7])
  })

  it('para de crescer no máximo', () => {
    const ctx = contextoCom({ META_MAXIMA_MIN: 6 })
    expect(calcularMeta(ctx, estadoTreinado(4))).toBe(6)
  })

  it('consolidada conta; em desenvolvimento e em recuperação, não', () => {
    const estado = estadoTreinado(0, ['a', 's', 'd'])
    const comF = (precisao: number, consolidadaEm: string | null) => {
      estado.unidades.f = treinada({ precisao, consolidadaEm })
      return calcularMeta(CTX, estado)
    }
    expect(comF(0.99, '2026-12-20')).toBe(6)
    expect(comF(0.93, null)).toBe(5)
    expect(comF(0.91, '2026-12-20')).toBe(5)
  })
})

describe('metaDoDia', () => {
  const HOJE = '2026-12-26'
  const estado = estadoTreinado(0) // domina 5 teclas: a meta de um dia novo é 6

  it('dia que ainda não começou: a meta de agora', () => {
    expect(metaDoDia(CTX, estado, [treino('2026-12-25', 9)], HOJE)).toEqual({
      metaMin: 6,
      treinadoMs: 0,
      bateu: false,
    })
  })

  it('depois da primeira sessão, a meta não muda mais, mesmo dominando teclas no meio', () => {
    expect(metaDoDia(CTX, estado, [treino(HOJE, 2), treino(HOJE, 3)], HOJE)).toEqual({
      metaMin: 5,
      treinadoMs: 5 * MINUTO,
      bateu: true,
    })
  })

  it('um milissegundo a menos não bate', () => {
    const quase = { ...treino(HOJE, 5), duracaoMs: 5 * MINUTO - 1 }
    expect(metaDoDia(CTX, estado, [quase], HOJE).bateu).toBe(false)
  })

  it('dois computadores com metas diferentes: vale a menor, em qualquer ordem', () => {
    const doDia = [treino(HOJE, 3, 6), treino(HOJE, 2, 5)]
    expect(metaDoDia(CTX, estado, doDia, HOJE)).toMatchObject({ metaMin: 5, bateu: true })
    expect(metaDoDia(CTX, estado, doDia.reverse(), HOJE)).toMatchObject({ metaMin: 5 })
  })

  it('sessão de antes da H36 não tem meta: vale a de quem começa', () => {
    expect(metaDoDia(CTX, estado, [treino(HOJE, 5, null)], HOJE)).toMatchObject({
      metaMin: 5,
      bateu: true,
    })
    expect(metaDoDia(CTX, estado, [treino(HOJE, 5, null), treino(HOJE, 0, 6)], HOJE)).toMatchObject(
      { metaMin: 6, bateu: false },
    )
  })
})

describe('calcularEmbalo (critério da H36)', () => {
  const embalo = (sessoes: TempoTreinado[], hoje: number) =>
    calcularEmbalo(CTX, sessoes, `2026-12-${hoje}`)

  it('bater a meta soma 1 dia; treinar menos que ela não soma', () => {
    expect(embalo([], 26)).toBe(0)
    expect(embalo([treino('2026-12-26', 4)], 26)).toBe(0)
    expect(embalo([treino('2026-12-26', 4), treino('2026-12-26', 1)], 26)).toBe(1)
    expect(embalo([batido(24), batido(25), batido(26)], 26)).toBe(3)
  })

  it('treinar muito num dia só soma 1', () => {
    expect(embalo([treino('2026-12-26', 60), batido(26)], 26)).toBe(1)
  })

  it('hoje ainda não acabou: sem a meta batida, não sobe nem desce', () => {
    expect(embalo([batido(24), batido(25)], 26)).toBe(2)
  })

  it('cada dia perdido tira 1, e o embalo nunca passa de zero (DEC-301)', () => {
    const cinco = [20, 21, 22, 23, 24].map(batido)
    expect([24, 25, 26, 27, 28, 29, 30, 31].map((hoje) => embalo(cinco, hoje))).toEqual([
      5, 5, 4, 3, 2, 1, 0, 0,
    ])
    expect(embalo([...cinco, treino('2026-12-25', 4)], 26)).toBe(4) // treinou, mas faltou 1 min
  })

  it('voltou depois de perder dias: soma de onde o embalo ficou', () => {
    expect(embalo([batido(20), batido(21), batido(22), batido(24)], 24)).toBe(3) // 3 - 1 + 1
    expect(embalo([batido(10), batido(20)], 20)).toBe(1) // passou por zero, e não ficou devendo
  })

  it('a ordem em que as sessões chegaram não importa', () => {
    expect(embalo([batido(24), batido(20), batido(22), batido(21)], 24)).toBe(3)
  })

  it('atravessa a virada do ano', () => {
    const sessoes = [batido(31), treino('2027-01-01', 5)]
    expect(calcularEmbalo(CTX, sessoes, '2027-01-02')).toBe(2)
  })

  it('um dia no futuro, de um relógio errado, fica de fora', () => {
    expect(embalo([batido(25), batido(26), treino('2030-01-01', 5)], 26)).toBe(2)
  })
})

describe('maiorEmbalo', () => {
  const maior = (sessoes: TempoTreinado[], hoje: number) =>
    maiorEmbalo(CTX, sessoes, `2026-12-${hoje}`)

  it('continua lá depois que o embalo desce', () => {
    const sessoes = [10, 11, 12, 13, 20, 21].map(batido)
    expect(calcularEmbalo(CTX, sessoes, '2026-12-21')).toBe(2)
    expect(maior(sessoes, 21)).toBe(4)
  })

  it('sem nenhuma meta batida é zero, e um dia no futuro não conta', () => {
    expect(maior([treino('2026-12-26', 4)], 26)).toBe(0)
    expect(maior([batido(26), batido(27)], 26)).toBe(1)
  })
})

describe('diasTreinados', () => {
  it('só os dias com treino, na ordem, e se cada um bateu a meta', () => {
    const dias = diasTreinados(CTX, [batido(24), treino('2026-12-20', 2), treino('2026-12-20', 1)])
    expect([...dias.keys()]).toEqual(['2026-12-20', '2026-12-24'])
    expect(dias.get('2026-12-20')).toEqual({ metaMin: 5, treinadoMs: 3 * MINUTO, bateu: false })
    expect(dias.get('2026-12-24')?.bateu).toBe(true)
  })
})

describe('bateuNaUltima', () => {
  const HOJE = '2026-12-26'

  it('só a sessão que completou a meta, nem antes nem depois', () => {
    expect(bateuNaUltima(CTX, [])).toBe(false)
    const [a, b, c] = [treino(HOJE, 3), treino(HOJE, 2), treino(HOJE, 4)]
    expect(bateuNaUltima(CTX, [a!])).toBe(false)
    expect(bateuNaUltima(CTX, [a!, b!])).toBe(true)
    expect(bateuNaUltima(CTX, [a!, b!, c!])).toBe(false)
  })

  it('o que foi treinado ontem não ajuda', () => {
    expect(bateuNaUltima(CTX, [treino('2026-12-25', 4), treino(HOJE, 1)])).toBe(false)
  })
})

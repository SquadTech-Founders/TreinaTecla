import { describe, expect, it } from 'vitest'

import { progressoCom, TESTE_REPROVADO } from '@/__tests__/progresso'
import type { EstadoAluno, MetricaUnidade, RegistroEtapa, Revisao } from '@/motor'
import { novoCodigo, type SessaoSalva } from '../formato'
import { juntarProgressos } from '../juntar'

const TREINANDO: RegistroEtapa = {
  status: 'em_treino',
  sessoesQualificadas: [],
  dominadaEm: null,
  revisao: null,
}
const dominada = (dia: string, revisao: Revisao | null = null): RegistroEtapa => ({
  status: 'dominada',
  sessoesQualificadas: [dia, dia],
  dominadaEm: dia,
  revisao,
})
const tecla = (tentativas: number, mudancas: Partial<MetricaUnidade> = {}): MetricaUnidade => ({
  tentativas,
  acertos: tentativas,
  precisao: 0.9,
  tempoMs: 300,
  consolidadaEm: null,
  ...mudancas,
})
const aluno = (mudancas: Partial<EstadoAluno>): EstadoAluno => ({
  etapaAtual: 0,
  unidades: {},
  etapas: {},
  ...mudancas,
})
/** Uma sessão do módulo 1 feita às tantas horas do dia 22/12. */
const as = (hora: number, mudancas: Partial<SessaoSalva> = {}): SessaoSalva => ({
  ...TESTE_REPROVADO,
  codigo: novoCodigo(),
  tipo: 'treino',
  iniciadaEm: `2026-12-22T${String(hora).padStart(2, '0')}:00:00.000Z`,
  ...mudancas,
})

describe('juntarProgressos: junta, e nada anda para trás (DEC-266)', () => {
  it('conta nova: leva tudo o que foi feito sem conta', () => {
    const semConta = progressoCom({
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      aulas: { asdf: { partesFeitas: 9, concluida: true } },
      aluno: aluno({
        etapaAtual: 1,
        unidades: { f: tecla(80) },
        etapas: { asdf: dominada('2026-12-20') },
      }),
      sessoes: [as(10), as(11)],
    })
    const junto = juntarProgressos(progressoCom({ mudancas: 0 }), semConta)
    expect(junto).toMatchObject({
      comeco: semConta.comeco,
      aulas: semConta.aulas,
      aluno: { etapaAtual: 1, unidades: semConta.aluno.unidades },
      sessoes: [{ mudanca: 1 }, { mudanca: 2 }],
      mudancas: 3,
      enviadas: 0,
    })
  })

  it('o começo e as aulas: o que já foi feito continua feito', () => {
    const conta = progressoCom({
      comeco: { papoRetoVisto: true },
      aulas: {
        asdf: { partesFeitas: 9, concluida: true },
        jklc: { partesFeitas: 2, concluida: false },
      },
    })
    const chega = progressoCom({
      comeco: { modulo0Concluido: true },
      aulas: {
        asdf: { partesFeitas: 3, concluida: false },
        jklc: { partesFeitas: 5, concluida: false },
        gh: { partesFeitas: 1, concluida: false },
      },
    })
    const junto = juntarProgressos(conta, chega)
    expect(junto.comeco).toEqual({ papoRetoVisto: true, modulo0Concluido: true })
    expect(junto.aulas).toEqual({
      asdf: { partesFeitas: 9, concluida: true },
      jklc: { partesFeitas: 5, concluida: false },
      gh: { partesFeitas: 1, concluida: false },
    })
  })

  it('a conta no Módulo 4 e o navegador no 2: continua no 4, em qualquer ordem', () => {
    const conta = progressoCom({
      aluno: aluno({
        etapaAtual: 3,
        etapas: { asdf: dominada('2026-12-10'), jklc: dominada('2026-12-12') },
      }),
    })
    const chega = progressoCom({
      aluno: aluno({ etapaAtual: 1, etapas: { asdf: dominada('2026-12-20'), jklc: TREINANDO } }),
    })
    for (const junto of [juntarProgressos(conta, chega), juntarProgressos(chega, conta)]) {
      expect(junto.aluno.etapaAtual).toBe(3)
      expect(junto.aluno.etapas).toMatchObject({
        asdf: { status: 'dominada', dominadaEm: '2026-12-10' },
        jklc: { status: 'dominada', dominadaEm: '2026-12-12' },
      })
    }
  })

  it('na tecla, vale a foto de quem treinou mais, mesmo se a média é pior', () => {
    const conta = progressoCom({
      aluno: aluno({
        unidades: {
          a: tecla(200, { precisao: 0.88 }),
          f: tecla(50, { consolidadaEm: '2026-12-18' }),
          j: tecla(10),
        },
      }),
    })
    const chega = progressoCom({
      aluno: aluno({
        unidades: {
          a: tecla(30, { precisao: 0.99 }),
          f: tecla(90, { precisao: 0.7, consolidadaEm: '2026-12-20' }),
          k: tecla(5),
        },
      }),
    })
    expect(juntarProgressos(conta, chega).aluno.unidades).toEqual({
      a: tecla(200, { precisao: 0.88 }),
      f: tecla(90, { precisao: 0.7, consolidadaEm: '2026-12-18' }),
      j: tecla(10),
      k: tecla(5),
    })
  })

  const ADIANTE: Revisao = { nivel: 2, falhas: 0, proxima: '2026-12-27' }
  it.each<[string, Revisao | null, Revisao | null, Revisao | null]>([
    ['uma só', null, ADIANTE, ADIANTE],
    ['a de data mais longe', { nivel: 5, falhas: 3, proxima: '2026-12-10' }, ADIANTE, ADIANTE],
    ['mesma data: a que já falhou', ADIANTE, { ...ADIANTE, falhas: 1 }, { ...ADIANTE, falhas: 1 }],
    ['nenhuma', null, null, null],
  ])('na revisão, vale a feita por último: %s', (_nome, a, b, fica) => {
    const com = (revisao: Revisao | null) =>
      progressoCom({ aluno: aluno({ etapas: { linha_central: dominada('2026-12-01', revisao) } }) })
    for (const junto of [juntarProgressos(com(a), com(b)), juntarProgressos(com(b), com(a))]) {
      expect(junto.aluno.etapas.linha_central?.revisao).toEqual(fica)
    }
  })

  it('as sessões somam, na ordem em que foram feitas, e as que chegam faltam ir para a conta', () => {
    const conta = progressoCom({
      sessoes: [as(10, { mudanca: 1 }), as(14, { mudanca: 2 })],
      mudancas: 5,
      enviadas: 5,
    })
    const junto = juntarProgressos(conta, progressoCom({ sessoes: [as(9), as(12)] }))
    expect(junto.sessoes.map((s) => s.iniciadaEm.slice(11, 13))).toEqual(['09', '10', '12', '14'])
    expect(junto.sessoes.map((s) => s.mudanca)).toEqual([6, 1, 7, 2])
    expect(junto).toMatchObject({ mudancas: 8, enviadas: 5 })
  })

  it('juntar duas vezes (a aba fechou no meio) não dobra nem as sessões nem os testes', () => {
    const aprovado = as(10, { tipo: 'teste', qualificou: true })
    const semConta = progressoCom({
      aluno: aluno({ etapas: { asdf: { ...TREINANDO, sessoesQualificadas: ['2026-12-22'] } } }),
      sessoes: [aprovado, as(11), as(12, { tipo: 'teste' })],
    })
    const conta = progressoCom({
      aluno: aluno({ etapas: { asdf: { ...TREINANDO, sessoesQualificadas: ['2026-12-23'] } } }),
    })
    const uma = juntarProgressos(conta, semConta)
    const duas = juntarProgressos(uma, semConta)
    for (const junto of [uma, duas]) {
      expect(junto.sessoes).toHaveLength(3)
      expect(junto.aluno.etapas.asdf?.sessoesQualificadas).toEqual(['2026-12-22', '2026-12-23'])
    }
  })

  it('não mexe nos dois que recebeu', () => {
    const a = progressoCom({ aluno: aluno({ unidades: { f: tecla(1) } }), sessoes: [as(10)] })
    const b = progressoCom({ aluno: aluno({ unidades: { f: tecla(9) } }), sessoes: [as(11)] })
    const antes = JSON.stringify([a, b])
    juntarProgressos(a, b)
    expect(JSON.stringify([a, b])).toBe(antes)
  })
})

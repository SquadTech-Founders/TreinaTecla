import { describe, expect, it } from 'vitest'

import { registrarSessao } from '../progressao'
import { transicoesLentas } from '../resultado'
import type { DadosSessao, MetricaSessaoUnidade } from '../tipos'
import { contextoCom, CTX, digitar, estadoTreinado, treinada } from './dados'

const HOJE = '2026-12-23'

/** Uma sessão em que só importam os tempos das unidades. */
function dadosCom(porUnidade: Record<string, Partial<MetricaSessaoUnidade>>): DadosSessao {
  return {
    caracteres: 0,
    acertos: 0,
    erros: 0,
    precisao: 1,
    ppm: 0,
    taxaHesitacao: 0,
    duracaoMs: 0,
    porUnidade: Object.fromEntries(
      Object.entries(porUnidade).map(([unidade, m]) => [
        unidade,
        { tentativas: 5, erros: 0, tempoMedioMs: 300, ...m },
      ]),
    ),
  }
}

describe('tecla por tecla no resultado', () => {
  it('traz a média antes e depois, e os erros só desta sessão', () => {
    const estado = estadoTreinado(0, ['a', 's', 'd'])
    estado.unidades.s = treinada({ precisao: 0.94 })
    const eventos = digitar('asas')
    eventos.splice(1, 0, { esperado: 's', digitado: 'd', t: 100 })
    const { porTecla } = registrarSessao(CTX, estado, eventos, HOJE).resultado

    expect(porTecla.map((item) => item.tecla)).toEqual(CTX.etapas[0]!.teclasNovas)
    const [a, s, d, f] = ['a', 's', 'd', 'f'].map((t) => porTecla.find((x) => x.tecla === t)!)
    expect(a).toMatchObject({ antes: 0.99, tentativas: 2, erros: 0, naMeta: true })
    expect(s).toMatchObject({ antes: 0.94, tentativas: 2, erros: 1, naMeta: false })
    expect(s!.precisao).toBeLessThan(0.94)
    expect(d).toEqual({
      tecla: 'd',
      antes: 0.99,
      precisao: 0.99,
      tentativas: 0,
      erros: 0,
      naMeta: true,
    })
    expect(f).toEqual({
      tecla: 'f',
      antes: null,
      precisao: null,
      tentativas: 0,
      erros: 0,
      naMeta: false,
    })
  })

  it('naMeta diz o mesmo que o motivo "teclas instáveis" (RN14)', () => {
    const estado = estadoTreinado(0)
    estado.unidades.d = treinada({ precisao: 0.9 })
    const { motivos, porTecla } = registrarSessao(CTX, estado, digitar('asdf'), HOJE).resultado
    expect(motivos).toContainEqual({
      tipo: 'teclas_instaveis',
      teclas: porTecla.filter((item) => !item.naMeta).map((item) => item.tecla),
    })
  })

  it('no módulo 2, entram também as teclas do módulo 1', () => {
    const { porTecla } = registrarSessao(CTX, estadoTreinado(1), digitar('jk'), HOJE).resultado
    expect(porTecla.map((item) => item.tecla)).toEqual([
      ...CTX.etapas[0]!.teclasNovas,
      ...CTX.etapas[1]!.teclasNovas,
    ])
  })

  it('o treino também traz os detalhes', () => {
    const { resultado } = registrarSessao(CTX, estadoTreinado(0), digitar('asdf'), HOJE, {
      tipo: 'treino',
    })
    expect(resultado.porTecla).toHaveLength(5)
    expect(resultado.transicoesLentas).toEqual([])
  })
})

describe('transicoesLentas', () => {
  it('as que passam de 1,5 vez a mediana, da mais lenta para a menos, e no máximo duas', () => {
    const dados = dadosCom({
      as: {},
      sa: {},
      da: {},
      fa: {},
      ad: {},
      sd: { tempoMedioMs: 500 },
      df: { tempoMedioMs: 900 },
      fd: { tempoMedioMs: 700 },
    })
    expect(transicoesLentas(CTX, dados)).toEqual(['df', 'fd'])
    expect(transicoesLentas(contextoCom({ QTD_TRANSICOES_LENTAS: 3 }), dados)).toEqual([
      'df',
      'fd',
      'sd',
    ])
  })

  it('exatamente 1,5 vez ainda não é lenta', () => {
    expect(
      transicoesLentas(CTX, dadosCom({ as: {}, sa: {}, da: {}, df: { tempoMedioMs: 450 } })),
    ).toEqual([])
  })

  it('ignora tecla solta e transição com poucos acertos', () => {
    const dados = dadosCom({
      as: {},
      sa: {},
      da: {},
      f: { tempoMedioMs: 2000 },
      df: { tempoMedioMs: 900, tentativas: 5, erros: 3 },
    })
    expect(transicoesLentas(CTX, dados)).toEqual([])
  })

  it('sem transição medida, lista vazia', () => {
    expect(transicoesLentas(CTX, dadosCom({ as: { tempoMedioMs: null } }))).toEqual([])
  })
})

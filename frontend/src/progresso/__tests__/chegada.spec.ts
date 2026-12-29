import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { aulasFeitasAte, comRevisao, progressoCom, TESTE_REPROVADO } from '@/__tests__/progresso'
import type { ProgressoDaApi } from '@/api/progresso'
import { criarEstado } from '@/motor'
import { ETAPAS } from '@/motor/__tests__/dados'
import { progressoDaConta } from '../chegada'
import { proximoEnvio } from '../envio'
import { progressoVazio } from '../formato'

/**
 * O mesmo arquivo do envio. O backend grava ele no banco e confere que o GET devolve igual, só sem
 * o tecla por tecla das sessões (ProgressoControllerTests).
 */
const CONTRATO: ProgressoDaApi = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '../../../../backend/src/test/resources/contratos/progresso.json'),
    'utf-8',
  ),
)
const DA_CONTA: ProgressoDaApi = {
  ...CONTRATO,
  sessoes: CONTRATO.sessoes.map((sessao) => ({ ...sessao, porUnidade: [] })),
}
const VAZIA: ProgressoDaApi = {
  recomecos: 0,
  comeco: { papoRetoVisto: false, modulo0Concluido: false },
  modulos: [],
  unidades: [],
  sessoes: [],
  missoes: [],
}

describe('progressoDaConta: o que veio da API vira o progresso deste navegador', () => {
  it('o contrato inteiro', () => {
    const progresso = progressoDaConta(DA_CONTA, ETAPAS)
    expect(progresso.comeco).toEqual({ papoRetoVisto: true, modulo0Concluido: true })
    // A linha_central do contrato não tem aula nenhuma: fica sem a chave
    expect(progresso.aulas).toEqual({
      asdf: { partesFeitas: 9, concluida: true },
      jklc: { partesFeitas: 4, concluida: false },
    })
    expect(progresso.aluno).toEqual({
      etapaAtual: 1, // o primeiro que falta dominar
      unidades: {
        f: {
          tentativas: 120,
          acertos: 117,
          precisao: 0.97312,
          tempoMs: 301.3,
          consolidadaEm: '2026-12-22',
        },
        ç: { tentativas: 8, acertos: 5, precisao: 0.61, tempoMs: null, consolidadaEm: null },
        as: { tentativas: 30, acertos: 29, precisao: 0.93, tempoMs: 280, consolidadaEm: null },
      },
      etapas: {
        asdf: {
          status: 'dominada',
          sessoesQualificadas: ['2026-12-22'], // sai do teste aprovado, na lista de sessões
          dominadaEm: '2026-12-23',
          revisao: null,
        },
        jklc: { status: 'em_treino', sessoesQualificadas: [], dominadaEm: null, revisao: null },
        linha_central: {
          status: 'dominada',
          sessoesQualificadas: [],
          dominadaEm: '2026-12-20',
          revisao: { nivel: 1, falhas: 0, proxima: '2026-12-24' },
        },
      },
    })
    expect(progresso.sessoes).toEqual(
      CONTRATO.sessoes.map((sessao) => ({ ...sessao, mudanca: 1, porUnidade: null })),
    )
    expect(progresso.missoes).toEqual(CONTRATO.missoes)
  })

  it('ida e volta: o que sai de um computador chega igual no outro', () => {
    const aqui = progressoCom({
      recomecos: 0,
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      ...comRevisao({ nivel: 2, falhas: 1, proxima: '2026-12-14' }),
      sessoes: ['2026-12-01', '2026-12-02', '2026-12-03'].map((dia, i) => ({
        ...TESTE_REPROVADO,
        codigo: `33333333-3333-4333-8333-33333333333${i}`,
        iniciadaEm: `${dia}T12:00:00.000Z`,
        dia,
        etapaId: 'linha_central',
        qualificou: true,
      })),
    })
    const la = progressoDaConta(proximoEnvio(aqui)!.corpo, ETAPAS)
    expect(la.comeco).toEqual(aqui.comeco)
    expect(la.aulas).toEqual(aqui.aulas)
    expect(la.aluno.unidades).toEqual(aqui.aluno.unidades)
    expect(la.aluno.etapas.linha_central).toEqual(aqui.aluno.etapas.linha_central)
    expect(la.sessoes.map((s) => s.codigo)).toEqual(aqui.sessoes.map((s) => s.codigo))
  })

  it('conta nova, sem nada feito: o progresso de quem nunca treinou', () => {
    const progresso = progressoDaConta(VAZIA, ETAPAS)
    expect(progresso).toEqual({
      ...progressoVazio(),
      mudancas: 1,
      enviadas: 1,
      recomecos: 0,
    })
    expect(progresso.aluno).toEqual(criarEstado())
  })

  it('dominou todos: o curso tá concluído', () => {
    const modulos = Object.keys(aulasFeitasAte(5)).map((etapaId) => ({
      etapaId,
      aulaPartes: 9,
      aulaConcluida: true,
      dominadaEm: '2026-12-20',
      revisao: null,
    }))
    const atual = (daApi: ProgressoDaApi) => progressoDaConta(daApi, ETAPAS).aluno.etapaAtual
    expect(atual({ ...VAZIA, modulos })).toBe(5)
    expect(atual({ ...VAZIA, modulos: modulos.slice(0, 4) })).toBe(4)
    expect(atual({ ...VAZIA, modulos: [...modulos].reverse() })).toBe(5) // a ordem é a do curso
  })

  it('a hora volta com os milissegundos, igual à que saiu', () => {
    // O Java escreve "04:30:00Z" para 04:30:00.000
    const sessoes = [{ ...DA_CONTA.sessoes[1]!, iniciadaEm: '2026-12-23T04:30:00Z' }]
    expect(progressoDaConta({ ...VAZIA, sessoes }, ETAPAS).sessoes[0]?.iniciadaEm).toBe(
      '2026-12-23T04:30:00.000Z',
    )
    const missoes = [{ ...DA_CONTA.missoes[0]!, respondidaEm: '2026-12-26T21:15:30Z' }]
    expect(progressoDaConta({ ...VAZIA, missoes }, ETAPAS).missoes[0]?.respondidaEm).toBe(
      '2026-12-26T21:15:30.000Z',
    )
  })

  it('app aberto há dias, servidor atualizado: a sessão que ele não conhece fica de fora', () => {
    const [treino, teste] = DA_CONTA.sessoes
    const doFuturo = { ...treino!, tipo: 'do-futuro' as 'treino' }
    const progresso = progressoDaConta({ ...DA_CONTA, sessoes: [doFuturo, teste!] }, ETAPAS)
    expect(progresso.sessoes.map((s) => s.codigo)).toEqual([teste!.codigo])
  })

  it('não fez sentido: dá erro, em vez de estragar o progresso que está bom', () => {
    const estragada = { ...DA_CONTA.unidades[0]!, precisao: 97 }
    expect(() => progressoDaConta({ ...DA_CONTA, unidades: [estragada] }, ETAPAS)).toThrow(
      'este app não entende',
    )
  })
})

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { progressoCom, TESTE_REPROVADO } from '@/__tests__/progresso'
import type { ProgressoDaApi } from '@/api/progresso'
import { novoCodigo, type SessaoSalva } from '../formato'
import { proximoEnvio, SESSOES_POR_ENVIO } from '../envio'

/**
 * O pedido inteiro. É o MESMO arquivo que o backend grava no banco nos testes dele
 * (ProgressoControllerTests): se um lado mudar o formato, o outro fica sabendo na hora.
 */
const CONTRATO: ProgressoDaApi = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '../../../../backend/src/test/resources/contratos/progresso.json'),
    'utf-8',
  ),
)

const sessao = (mudanca: number): SessaoSalva => ({
  ...TESTE_REPROVADO,
  codigo: novoCodigo(),
  mudanca,
})

describe('proximoEnvio', () => {
  it('ainda não sabe em qual recomeço a conta está: não manda nada, precisa buscar primeiro', () => {
    const progresso = progressoCom({ sessoes: [sessao(1)] })
    expect(progresso.recomecos).toBeNull()
    expect(proximoEnvio(progresso)).toBeNull()
    expect(proximoEnvio({ ...progresso, recomecos: 2 })?.corpo.recomecos).toBe(2)
  })

  it('monta exatamente o pedido do contrato com o backend', () => {
    const [treino, teste] = CONTRATO.sessoes
    const progresso = progressoCom({
      recomecos: 0,
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      aulas: {
        asdf: { partesFeitas: 9, concluida: true },
        jklc: { partesFeitas: 4, concluida: false },
      },
      aluno: {
        etapaAtual: 1,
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
            sessoesQualificadas: ['2026-12-22'],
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
      },
      missoes: CONTRATO.missoes,
      sessoes: [
        {
          ...treino!,
          mudanca: 1,
          porUnidade: { f: [12, 1, 412.4], ç: [2, 2, null], as: [7, 0, 390] },
        },
        { ...teste!, mudanca: 2, porUnidade: null }, // de antes da versão 6: não tem tecla por tecla
      ],
    })

    const envio = proximoEnvio(progresso)
    expect(envio?.corpo).toEqual(CONTRATO)
    // O toEqual não reclama de um campo undefined a mais; o JSON que viaja também tem de bater
    expect(JSON.parse(JSON.stringify(envio?.corpo))).toStrictEqual(CONTRATO)
    expect(envio?.ate).toBe(3)
  })

  it('a conta já tem tudo: nada para mandar', () => {
    expect(proximoEnvio(progressoCom({ recomecos: 0, mudancas: 0 }))).toBeNull()
    expect(proximoEnvio(progressoCom({ recomecos: 0, mudancas: 4, enviadas: 4 }))).toBeNull()
  })

  it('manda só as sessões que faltam. A foto vai inteira, mesmo sem sessão nova', () => {
    const velha = sessao(1)
    const nova = sessao(3)
    const base = { sessoes: [velha, nova], comeco: { papoRetoVisto: true } }
    const envio = proximoEnvio(progressoCom({ recomecos: 0, ...base, mudancas: 3, enviadas: 2 }))
    expect(envio?.corpo.sessoes.map((s) => s.codigo)).toEqual([nova.codigo])

    const soAFoto = proximoEnvio(progressoCom({ recomecos: 0, ...base, mudancas: 4, enviadas: 3 }))
    expect(soAFoto).toMatchObject({
      corpo: { comeco: { papoRetoVisto: true }, sessoes: [] },
      ate: 4,
    })
  })

  it('muitas sessões vão em lotes, e cada lote anota até onde foi', () => {
    // A ordem da lista é a de quando foram feitas; a do envio, a de quando mudaram
    const sessoes = Array.from({ length: 120 }, (_, i) => sessao(120 - i))
    let progresso = progressoCom({ recomecos: 0, sessoes, mudancas: 121 })
    const tamanhos: number[] = []
    const mandadas = new Set<string>()
    for (let envio = proximoEnvio(progresso); envio; envio = proximoEnvio(progresso)) {
      tamanhos.push(envio.corpo.sessoes.length)
      envio.corpo.sessoes.forEach((s) => mandadas.add(s.codigo))
      progresso = { ...progresso, enviadas: envio.ate }
    }
    expect(tamanhos).toEqual([SESSOES_POR_ENVIO, SESSOES_POR_ENVIO, 20])
    expect(mandadas.size).toBe(120)
    expect(progresso.enviadas).toBe(121)
  })
})

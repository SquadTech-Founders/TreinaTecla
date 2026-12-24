import { describe, expect, it } from 'vitest'

import { mediana } from '../util'
import type { ContextoMotor, Dia } from '../tipos'
import { CTX, contextoCom } from './dados'
import { diasNoModulo, simular, type Simulacao } from './simulacao'

// Critério de aceite da H05: os testes reproduzem os achados da simulação
// (doc 02, seção 11). Cada teste roda o aluno fictício 12 vezes, com sementes
// diferentes (12 "alunos"), e confere a mediana: o resultado não depende da
// sorte de um aluno só. Os achados 1 e 2 são testados direto na regra
// (gerador.spec.ts e metricas.spec.ts); aqui ficam o resultado geral e o achado 3,
// que só aparece no tempo do aluno.

const ALUNOS = Array.from({ length: 12 }, (_, i) => i + 1)
const INICIO = '2026-12-07' // uma segunda-feira

function rodar(ctx: ContextoMotor, dias = 150): Simulacao[] {
  return ALUNOS.map((semente) => simular(ctx, { inicio: INICIO, semente, dias }))
}

const diasCorridos = (de: Dia, ate: Dia) => (Date.parse(ate) - Date.parse(de)) / 86_400_000

describe('simulação do aluno fictício', () => {
  const comRegras = rodar(CTX)

  it('domina a linha central em cerca de 4 semanas, treinando de segunda a sexta', () => {
    const fins = comRegras.map((s) => s.fimDaLinhaCentral)
    expect(fins).not.toContain(null) // todo mundo chega ao fim
    const duracoes = fins.map((fim) => diasCorridos(INICIO, fim ?? INICIO))
    expect(mediana(duracoes)).toBeLessThanOrEqual(28)
  })

  it('não esquece, então passa em todas as revisões e sobe a escada até a manutenção', () => {
    for (const simulacao of comRegras) {
      const revisoes = simulacao.registros.flatMap((r) =>
        r.tipo === 'revisao' ? [r.resultado] : [],
      )
      expect(revisoes.map((r) => r.nivel)).toEqual([1, 2, 3, 4, 5, 6])
      expect(revisoes.every((r) => r.passou)).toBe(true)
      expect(revisoes[revisoes.length - 1]?.emManutencao).toBe(true)
    }
  })

  // Achado 3: J e K quase não têm palavras na linha central. Sem exercício motor
  // focado neles, o aluno ficava preso no módulo JKLÇ (2 meses na simulação
  // original); com a regra, caiu para 7 dias.
  // Medido na H05 com estes 12 alunos: mediana de 7 dias de treino no JKLÇ com a
  // regra (de 6 a 9) e de 31 sem ela (de 27 a 38, umas 6 semanas de dias úteis).
  it('achado 3: com exercício motor focado, o JKLÇ sai em cerca de 7 dias de treino', () => {
    expect(mediana(comRegras.map((s) => diasNoModulo(s, 'jklc')))).toBeLessThanOrEqual(8)
  })

  it('achado 3: sem o exercício focado e sem as cotas da H35, são mais de 5 semanas no JKLÇ', () => {
    const semRegra = rodar(
      contextoCom({
        MIN_PALAVRAS_POR_TECLA: 0,
        COTA_MINIMA_TREINO: 0,
        MIN_VEZES_TECLA_TESTE: 0,
      }),
      400,
    )
    expect(mediana(semRegra.map((s) => diasNoModulo(s, 'jklc')))).toBeGreaterThanOrEqual(25)
  })
})

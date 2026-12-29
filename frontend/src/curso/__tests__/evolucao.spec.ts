import { describe, expect, it } from 'vitest'

import { TESTE_REPROVADO } from '@/__tests__/progresso'
import { estadoTreinado, ETAPAS } from '@/motor/__tests__/dados'
import type { SessaoSalva } from '@/progresso/formato'
import {
  caminhoDosModulos,
  descreverGrafico,
  detalheDoEmbalo,
  entraNoGrafico,
  fraseDoCaminho,
  marcosDosModulos,
  mudancaDaPrecisao,
  mudancaDoPpm,
  precisaoDoDia,
  sessoesDoPeriodo,
} from '../evolucao'

const sessao = (dia: string, mudancas: Partial<SessaoSalva> = {}): SessaoSalva => ({
  ...TESTE_REPROVADO,
  dia,
  ...mudancas,
})

describe('quais sessões entram', () => {
  it('a prática da aula, o treino de uma tecla e os jogos ficam fora dos gráficos', () => {
    const tipos = ['treino', 'teste', 'revisao', 'recuperacao', 'foco', 'aula', 'jogo'] as const
    expect(tipos.filter((tipo) => entraNoGrafico(sessao('2026-12-26', { tipo })))).toEqual([
      'treino',
      'teste',
      'revisao',
      'recuperacao',
    ])
  })

  it('a Memória dos dedos e o Dedo mestre também ficam de fora; os outros formatos entram', () => {
    const entra = (formato: string | null) =>
      entraNoGrafico(sessao('2026-12-28', { tipo: 'treino', formato }))
    expect(['memoria-dos-dedos', 'dedo-mestre'].map(entra)).toEqual([false, false])
    const outros = ['linha-corrida', 'palavra-em-foco', 'teclado-invisivel', 'ritmo', null]
    expect(outros.map(entra)).toEqual([true, true, true, true, true])
  })

  it('o período conta hoje; um dia no futuro, de um relógio errado, fica de fora', () => {
    const dias = ['2020-01-01', '2026-11-26', '2026-11-27', '2026-12-19', '2026-12-20']
    const sessoes = [...dias, '2026-12-26', '2026-12-27'].map((dia) => sessao(dia))
    const quantas = (periodo: '7' | '30' | 'tudo') =>
      sessoesDoPeriodo(sessoes, periodo, '2026-12-26').map(({ dia }) => dia)
    expect(quantas('7')).toEqual(['2026-12-20', '2026-12-26'])
    expect(quantas('30')).toEqual(['2026-11-27', '2026-12-19', '2026-12-20', '2026-12-26'])
    expect(quantas('tudo')).toHaveLength(6)
  })
})

describe('marcosDosModulos', () => {
  it('o primeiro dia de cada módulo; treinar de novo um antigo não marca nada', () => {
    const sessoes = [
      sessao('2026-12-05', { etapaId: 'jklc' }),
      sessao('2026-12-06', { etapaId: 'asdf' }),
      sessao('2026-12-01', { etapaId: 'asdf' }),
      sessao('2026-12-07', { etapaId: null }),
    ]
    expect(marcosDosModulos(ETAPAS, sessoes)).toEqual([
      { dia: '2026-12-01', texto: 'M1' },
      { dia: '2026-12-05', texto: 'M2' },
    ])
  })

  it('dois módulos começados no mesmo dia dividem a linha', () => {
    const sessoes = ['asdf', 'jklc'].map((etapaId) => sessao('2026-12-01', { etapaId }))
    expect(marcosDosModulos(ETAPAS, sessoes)).toEqual([{ dia: '2026-12-01', texto: 'M1 M2' }])
  })
})

describe('textos', () => {
  it('quanto mudou', () => {
    expect(mudancaDaPrecisao(0.051, 'tudo')).toEqual({
      texto: '+5 pontos desde o começo',
      subiu: true,
    })
    expect(mudancaDaPrecisao(0.01, '7').texto).toBe('+1 ponto nesse período')
    expect(mudancaDaPrecisao(-0.02, '30')).toEqual({
      texto: '-2 pontos nesse período',
      subiu: false,
    })
    expect(mudancaDoPpm(11.2, 'tudo').texto).toBe('+11 PPM desde o começo')
    expect(mudancaDoPpm(-0.4, '7')).toEqual({ texto: 'sem mudança nesse período', subiu: false })
  })

  it('o embalo e o recorde', () => {
    expect(detalheDoEmbalo(3, 8, 6)).toBe('seu maior foi 8 dias · meta hoje: 6 min')
    expect(detalheDoEmbalo(8, 8, 6)).toBe('é o seu maior até hoje · meta hoje: 6 min')
    expect(detalheDoEmbalo(0, 0, 5)).toBe('meta hoje: 5 min')
  })

  it('o gráfico em palavras', () => {
    const dias = [
      { dia: '2026-12-01', precisao: 0.91, ppm: 6 },
      { dia: '2026-12-09', precisao: 0.97, ppm: 19 },
    ]
    expect(descreverGrafico('Precisão por dia', dias, precisaoDoDia)).toBe(
      'Precisão por dia, em 2 dias de treino: de 91% em 01/12 para 97% em 09/12.',
    )
    expect(descreverGrafico('Precisão por dia', dias.slice(0, 1), precisaoDoDia)).toBe(
      'Precisão por dia: 91% em 01/12.',
    )
  })

  it('em que módulo está', () => {
    const frase = (etapaAtual: number, modulo0 = true) =>
      fraseDoCaminho(caminhoDosModulos(ETAPAS, estadoTreinado(etapaAtual), modulo0))
    expect(frase(0, false)).toBe('Módulo 1 em andamento.')
    expect(frase(0)).toBe('Módulo 0 concluído, o 1 em andamento.')
    expect(frase(2)).toBe('Módulos 0, 1 e 2 concluídos, o 3 em andamento.')
    expect(frase(5)).toBe('Módulos 0, 1, 2, 3, 4 e 5 concluídos.')
  })
})

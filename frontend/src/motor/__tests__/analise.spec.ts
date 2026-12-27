import { describe, expect, it } from 'vitest'

import { analisarSessao } from '../analise'
import type { Evento } from '../tipos'
import { CTX, digitar } from './dados'

describe('analisarSessao', () => {
  it('sem erro: precisão 100% e PPM pelos caracteres concluídos', () => {
    const resumo = analisarSessao(CTX, digitar('asa', 200))
    expect(resumo).toMatchObject({
      caracteres: 3,
      acertos: 3,
      erros: 0,
      precisao: 1,
      duracaoMs: 400,
    })
    // 3 caracteres = 0,6 palavra em 400 ms (1/150 de minuto) = 90 ppm
    expect(resumo.ppm).toBeCloseTo(90)
  })

  it('errar 3 vezes o mesmo alvo conta 1 erro, que continua valendo depois de corrigido (RN07)', () => {
    const eventos: Evento[] = [
      { esperado: 'a', digitado: 'a', t: 0 },
      { esperado: 's', digitado: 'd', t: 200 },
      { esperado: 's', digitado: 'f', t: 300 },
      { esperado: 's', digitado: 'x', t: 400 },
      { esperado: 's', digitado: 's', t: 500 }, // corrigiu: o cursor anda
      { esperado: 'a', digitado: 'a', t: 700 },
    ]
    const resumo = analisarSessao(CTX, eventos)
    expect(resumo).toMatchObject({ caracteres: 3, acertos: 2, erros: 1 })
    expect(resumo.precisao).toBeCloseTo(2 / 3)
    expect(resumo.porUnidade.s).toEqual({ tentativas: 1, erros: 1, tempoMedioMs: null })
    // O intervalo do segundo 'a' conta a partir de quando o 's' saiu certo
    expect(resumo.porUnidade.a).toEqual({ tentativas: 2, erros: 0, tempoMedioMs: 200 })
  })

  it('letras soltas (jogos): só a precisão de cada tecla, sem tempo nem transição', () => {
    const eventos: Evento[] = [
      { esperado: 'k', digitado: 'k', t: 0 },
      { esperado: 'f', digitado: 'j', t: 900 },
      { esperado: 'f', digitado: 'f', t: 1200 },
      { esperado: 'k', digitado: 'k', t: 2100 },
    ]
    const soltas = analisarSessao(CTX, eventos, { letrasSoltas: true })
    expect(soltas.porUnidade).toEqual({
      k: { tentativas: 2, erros: 0, tempoMedioMs: null },
      f: { tentativas: 1, erros: 1, tempoMedioMs: null },
    })
    // O resto da sessão é medido igual: a duração conta para a meta do dia
    const { observacoes: _o, porUnidade: _p, ...numeros } = analisarSessao(CTX, eventos)
    expect(soltas).toMatchObject(numeros)
    expect(numeros.duracaoMs).toBe(2100)
  })

  it('pausa maior que 3 s fica fora das médias e conta no máximo 3 s na duração', () => {
    const eventos: Evento[] = [
      { esperado: 'a', digitado: 'a', t: 0 },
      { esperado: 's', digitado: 's', t: 200 },
      { esperado: 'd', digitado: 'd', t: 5200 }, // 5 s parado
      { esperado: 'f', digitado: 'f', t: 5400 },
    ]
    const resumo = analisarSessao(CTX, eventos)
    expect(resumo.duracaoMs).toBe(200 + 3000 + 200)
    expect(resumo.porUnidade.d).toEqual({ tentativas: 1, erros: 0, tempoMedioMs: null })
    expect(resumo.taxaHesitacao).toBe(0) // a pausa não é travada
  })

  it('o espaço não forma bigrama', () => {
    const unidades = Object.keys(analisarSessao(CTX, digitar('as da')).porUnidade).sort()
    expect(unidades).toEqual([' ', 'a', 'as', 'd', 'da', 's'])
  })

  it('travada = intervalo maior que 2 vezes a mediana dos intervalos da sessão', () => {
    const tempos = [0, 200, 400, 600, 800, 1300] // intervalos 200, 200, 200, 200 e 500
    const eventos = [...'asdfas'].map((letra, i) => ({
      esperado: letra,
      digitado: letra,
      t: tempos[i] ?? 0,
    }))
    // Mediana 200: só o intervalo de 500 passa de 400
    expect(analisarSessao(CTX, eventos).taxaHesitacao).toBeCloseTo(1 / 5)
  })

  it('sessão vazia não quebra', () => {
    expect(analisarSessao(CTX, [])).toMatchObject({
      caracteres: 0,
      precisao: 0,
      ppm: 0,
      taxaHesitacao: 0,
      porUnidade: {},
    })
  })
})

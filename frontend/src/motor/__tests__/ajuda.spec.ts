import { describe, expect, it } from 'vitest'

import { nivelDeAjuda, nivelDeAjudaDaTecla, nivelDeAjudaNoTeste } from '../ajuda'
import { criarEstado, teclasAte } from '../estado'
import type { EstadoAluno } from '../tipos'
import { CTX, estadoTreinado, treinada } from './dados'

/** Aluno no módulo 1 com todas as teclas na mesma precisão. */
function comPrecisao(precisao: number): EstadoAluno {
  const estado = criarEstado()
  for (const tecla of teclasAte(CTX, 0)) estado.unidades[tecla] = treinada({ precisao })
  return estado
}

describe('nivelDeAjuda (a ajuda visual vai sumindo)', () => {
  it('1 (completa) para quem está começando: média das teclas do módulo abaixo de 85%', () => {
    expect(nivelDeAjuda(CTX, criarEstado())).toBe(1) // tecla nunca vista conta como 50%
    expect(nivelDeAjuda(CTX, comPrecisao(0.84))).toBe(1)
  })

  it('2 (parcial) com a média abaixo de 92%', () => {
    expect(nivelDeAjuda(CTX, comPrecisao(0.9))).toBe(2)
  })

  it('3 (sob demanda) enquanto não tem teste aprovado no módulo', () => {
    expect(nivelDeAjuda(CTX, comPrecisao(0.95))).toBe(3)
  })

  it('4 (mínima) depois do primeiro teste aprovado no módulo', () => {
    const estado = comPrecisao(0.95)
    estado.etapas.asdf = {
      status: 'em_treino',
      sessoesQualificadas: ['2026-12-14'],
      dominadaEm: null,
      revisao: null,
    }
    expect(nivelDeAjuda(CTX, estado)).toBe(4)
  })

  it('5 (independência) com a linha central concluída', () => {
    expect(nivelDeAjuda(CTX, estadoTreinado(5))).toBe(5)
  })

  it('quando entra tecla nova, a média cai e a ajuda completa volta sozinha', () => {
    // Módulo 2 com ASDF dominadas e J, K, L e Ç ainda não vistas: (5 x 99% + 4 x 50%) / 9 = 77%
    expect(nivelDeAjuda(CTX, estadoTreinado(1, ['a', 's', 'd', 'f', ' ']))).toBe(1)
  })
})

describe('nivelDeAjuda num módulo já dominado (H12a)', () => {
  it('treinar de novo o módulo 1 não volta para a ajuda completa por causa do 2', () => {
    const estado = estadoTreinado(1, ['a', 's', 'd', 'f', ' '])
    estado.etapas.asdf = {
      status: 'dominada',
      sessoesQualificadas: ['2026-12-22', '2026-12-22'],
      dominadaEm: '2026-12-22',
      revisao: null,
    }
    expect(nivelDeAjuda(CTX, estado)).toBe(1)
    expect(nivelDeAjuda(CTX, estado, 0)).toBe(4)
  })
})

describe('nivelDeAjudaNoTeste (RN17)', () => {
  it('no módulo 5, nunca começa com o teclado na tela', () => {
    expect(nivelDeAjuda(CTX, estadoTreinado(4, []))).toBe(1)
    expect(nivelDeAjudaNoTeste(CTX, estadoTreinado(4, []))).toBe(3)
    const parcial = estadoTreinado(4)
    for (const metrica of Object.values(parcial.unidades)) metrica.precisao = 0.9
    expect(nivelDeAjuda(CTX, parcial)).toBe(2)
    expect(nivelDeAjudaNoTeste(CTX, parcial)).toBe(3)
  })

  it('nos outros, é o mesmo nível do treino', () => {
    expect(nivelDeAjudaNoTeste(CTX, criarEstado())).toBe(1)
    expect(nivelDeAjudaNoTeste(CTX, comPrecisao(0.9))).toBe(2)
  })

  it('curso concluído: só o texto, até num módulo antigo', () => {
    expect(nivelDeAjuda(CTX, estadoTreinado(5), 4)).toBe(5)
    expect(nivelDeAjuda(CTX, estadoTreinado(5), 0)).toBe(5)
  })
})

describe('nivelDeAjudaDaTecla (o treino de uma tecla só)', () => {
  it('vale a precisão da tecla, mesmo com o curso concluído', () => {
    const estado = estadoTreinado(5)
    const com = (precisao: number) => {
      estado.unidades.k = treinada({ precisao })
      return nivelDeAjudaDaTecla(CTX, estado, 'k')
    }
    expect([0.84, 0.85, 0.91, 0.92, 0.99].map(com)).toEqual([1, 2, 2, 3, 3])
    expect(nivelDeAjudaDaTecla(CTX, criarEstado(), 'k')).toBe(1) // nunca vista
  })
})

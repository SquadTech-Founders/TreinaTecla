import { describe, expect, it } from 'vitest'

import { CTX, estadoTreinado, PALAVRAS_EXEMPLO, treinada } from '@/motor/__tests__/dados'
import { rarasAtrasadas } from '../sugestao'

const TECLAS = [...'asdfjklç ']

function raras(precisoes: Record<string, number>, palavras: readonly string[] = PALAVRAS_EXEMPLO) {
  const aluno = estadoTreinado(1)
  for (const [tecla, precisao] of Object.entries(precisoes)) {
    aluno.unidades[tecla] = treinada({ precisao })
  }
  return rarasAtrasadas(CTX, aluno, TECLAS, palavras)
}

describe('rarasAtrasadas (DEC-204)', () => {
  it('o K, que não tem palavra, abaixo da precisão que o teste cobra', () => {
    expect(raras({ k: 0.9 })).toEqual(['k'])
    expect(raras({ k: 0.95 })).toEqual([]) // já chegou
  })

  it('ensinada e nunca treinada também ficou para trás', () => {
    const aluno = estadoTreinado(1)
    delete aluno.unidades.k
    expect(rarasAtrasadas(CTX, aluno, TECLAS, PALAVRAS_EXEMPLO)).toEqual(['k'])
  })

  it('tecla fraca com palavra de sobra não entra: o treino já cuida dela', () => {
    expect(raras({ s: 0.8 })).toEqual([])
    expect(raras({ s: 0.8, k: 0.9 })).toEqual(['k'])
  })

  it('rara é ter menos de 3 palavras', () => {
    expect(raras({ k: 0.9 }, ['kaka', 'kala'])).toEqual(['k'])
    expect(raras({ k: 0.9 }, ['kaka', 'kala', 'kasa'])).toEqual([])
  })

  it('a mais fraca vem primeiro, e só entra a que o modo Só as difíceis traria', () => {
    expect(raras({ j: 0.8, k: 0.9 }, [])).toEqual(['j', 'k'])
    expect(raras({ a: 0.5, s: 0.5, d: 0.5, k: 0.9 })).toEqual([])
  })
})

import { describe, expect, it } from 'vitest'

import { classificarTecla, mapaDeCalor, ritmoDaTecla, transicoesMaisLentas } from '../dominio'
import { criarEstado } from '../estado'
import type { EstadoAluno, MetricaUnidade } from '../tipos'
import { CTX, treinada } from './dados'

/** Aluno no módulo 1 com S e D treinadas (200 ms) e o F do jeito que o teste pedir. */
function comF(f: Partial<MetricaUnidade>): EstadoAluno {
  const estado = criarEstado()
  estado.unidades = { s: treinada(), d: treinada(), f: treinada(f) }
  return estado
}

describe('classificarTecla (estados de domínio)', () => {
  it('aquisição: tecla nunca vista', () => {
    expect(classificarTecla(CTX, criarEstado(), 'f')).toBe('aquisicao')
  })

  it('aquisição: menos de 75 tentativas, mesmo acertando tudo (piso de volume)', () => {
    expect(classificarTecla(CTX, comF({ tentativas: 74, precisao: 1 }), 'f')).toBe('aquisicao')
  })

  it('aquisição: precisão abaixo de 90%', () => {
    expect(classificarTecla(CTX, comF({ precisao: 0.89 }), 'f')).toBe('aquisicao')
  })

  it('desenvolvimento: precisão abaixo de 95%', () => {
    expect(classificarTecla(CTX, comF({ precisao: 0.93 }), 'f')).toBe('desenvolvimento')
  })

  it('desenvolvimento: precisa, mas 1,5 vez mais lenta que a mediana das letras', () => {
    expect(classificarTecla(CTX, comF({ tempoMs: 310 }), 'f')).toBe('desenvolvimento')
    expect(classificarTecla(CTX, comF({ tempoMs: 290 }), 'f')).toBe('estavel')
  })

  it('estável: precisa e no ritmo', () => {
    expect(classificarTecla(CTX, comF({}), 'f')).toBe('estavel')
  })

  it('consolidada: já passou pela consolidação e continua bem', () => {
    expect(classificarTecla(CTX, comF({ consolidadaEm: '2026-12-01' }), 'f')).toBe('consolidada')
  })

  it('recuperação: era consolidada e caiu abaixo de 92% ou ficou lenta (RN18)', () => {
    const consolidadaEm = '2026-12-01'
    expect(classificarTecla(CTX, comF({ consolidadaEm, precisao: 0.91 }), 'f')).toBe('recuperacao')
    expect(classificarTecla(CTX, comF({ consolidadaEm, tempoMs: 310 }), 'f')).toBe('recuperacao')
  })

  it('a mediana de referência usa só as letras: o espaço e os bigramas ficam de fora', () => {
    const estado = comF({ tempoMs: 310 })
    estado.unidades[' '] = treinada({ tempoMs: 1000 })
    estado.unidades.sd = treinada({ tempoMs: 1000 })
    // Mediana das letras = 200, então o F (310) é lento. Se o espaço e o bigrama
    // entrassem na conta, a mediana iria para 310 e o F pareceria normal.
    expect(classificarTecla(CTX, estado, 'f')).toBe('desenvolvimento')
  })
})

describe('mapaDeCalor', () => {
  it('mostra todas as teclas liberadas até o módulo atual', () => {
    const estado = comF({})
    estado.etapaAtual = 1 // módulo 2: JKLÇ
    expect(mapaDeCalor(CTX, estado)).toEqual({
      a: 'aquisicao',
      s: 'estavel',
      d: 'estavel',
      f: 'estavel',
      ' ': 'aquisicao',
      j: 'aquisicao',
      k: 'aquisicao',
      l: 'aquisicao',
      ç: 'aquisicao',
    })
  })

  it('com o índice, vai só até aquele módulo; antes do primeiro, nenhuma', () => {
    const estado = { ...comF({}), etapaAtual: 1 }
    expect(Object.keys(mapaDeCalor(CTX, estado, 0))).toEqual([...'asdf '])
    expect(mapaDeCalor(CTX, estado, -1)).toEqual({})
  })
})

describe('ritmoDaTecla', () => {
  it('quantas vezes o tempo da mediana; null sem tempo medido', () => {
    expect(ritmoDaTecla(comF({ tempoMs: 320 }), 'f')).toBe(1.6)
    expect(ritmoDaTecla(comF({ tempoMs: null }), 'f')).toBeNull()
    expect(ritmoDaTecla(criarEstado(), 'f')).toBeNull()
  })
})

describe('transicoesMaisLentas', () => {
  it('as três piores, da mais lenta para a menos lenta', () => {
    const estado = criarEstado()
    estado.unidades = {
      f: treinada({ tempoMs: 900 }), // tecla sozinha não é transição
      sa: treinada({ tempoMs: 300 }),
      lk: treinada({ tempoMs: 510 }),
      çl: treinada({ tempoMs: 440 }),
      kj: treinada({ tempoMs: 470 }),
      'a ': treinada({ tempoMs: 999 }), // com o espaço, não vale
      ds: treinada({ tempoMs: 999, tentativas: CTX.config.MIN_TENTATIVAS_BIGRAMA - 1 }),
      fd: treinada({ tempoMs: null }),
    }
    expect(transicoesMaisLentas(CTX, estado)).toEqual([
      { transicao: 'lk', tempoMs: 510 },
      { transicao: 'kj', tempoMs: 470 },
      { transicao: 'çl', tempoMs: 440 },
    ])
  })

  it('no limite de tentativas já entra', () => {
    const estado = criarEstado()
    estado.unidades.ds = treinada({ tentativas: CTX.config.MIN_TENTATIVAS_BIGRAMA })
    expect(transicoesMaisLentas(CTX, estado)).toHaveLength(1)
  })
})

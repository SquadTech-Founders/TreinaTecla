import { describe, expect, it } from 'vitest'

import { CONFIG_PADRAO, type Motivo } from '@/motor'
import { textoDoMotivo } from '../motivos'

describe('textoDoMotivo', () => {
  it.each<[Motivo, string]>([
    [
      { tipo: 'precisao', precisao: 0.9596, meta: 0.96 },
      'Precisão 95,9% · a meta é 96%', // nunca "96%, a meta é 96%"
    ],
    [
      { tipo: 'teclas_instaveis', teclas: ['s', ' '] },
      'Teclas ainda instáveis: S, espaço · cada tecla precisa de 95%, contando os treinos',
    ],
    [
      { tipo: 'teclas_instaveis', teclas: ['d'] },
      'Tecla ainda instável: D · cada tecla precisa de 95%, contando os treinos',
    ],
    [
      { tipo: 'travadas', taxa: 0.123, maximo: 0.08 },
      'Travadas em 12,3% das teclas · o máximo é 8%. Vai mais devagar, no mesmo ritmo',
    ],
    [
      { tipo: 'travadas', taxa: 0.0804, maximo: 0.08 },
      'Travadas em 8,1% das teclas · o máximo é 8%. Vai mais devagar, no mesmo ritmo',
    ],
    [{ tipo: 'velocidade', ppm: 14.6, meta: 15 }, 'Velocidade 14 PPM · a meta é 15 PPM'],
    [
      { tipo: 'teste_curto', caracteres: 90, minimo: 150 },
      'Teste curto: 90 caracteres · o mínimo é 150',
    ],
    [{ tipo: 'usou_ajuda' }, 'Teste feito com ajuda · neste módulo, ele só vale sem ajuda'],
  ])('%j', (motivo, esperado) => {
    const { destaque, meta } = textoDoMotivo(motivo, CONFIG_PADRAO)
    expect(`${destaque} · ${meta}`).toBe(esperado)
  })
})

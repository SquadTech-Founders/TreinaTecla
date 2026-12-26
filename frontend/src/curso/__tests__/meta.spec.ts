import { describe, expect, it } from 'vitest'

import { CONFIG_PADRAO } from '@/motor'
import { comoFuncionaAMeta, minutosTreinados, recadoDaMeta } from '../meta'

const dia = (minutos: number, metaMin = 6) => ({
  metaMin,
  treinadoMs: minutos * 60_000,
  bateu: minutos >= metaMin,
})

describe('os textos da meta do dia (H36)', () => {
  it('sem embalo, quanto falta para ganhar o primeiro', () => {
    expect(recadoDaMeta(dia(0), 0)).toBe('Faltam 6 minutos pra pegar embalo.')
  })

  it('com embalo, para quanto ele sobe. O que falta arredonda para cima', () => {
    expect(recadoDaMeta(dia(3.5), 3)).toBe('Faltam 3 minutos pro embalo subir pra 4 dias.')
    expect(recadoDaMeta(dia(5), 3)).toBe('Falta 1 minutinho pro embalo subir pra 4 dias.')
    expect(recadoDaMeta(dia(5.99), 3)).toContain('Falta 1 minutinho')
  })

  it('bateu: diz o embalo, e que pode continuar', () => {
    expect(recadoDaMeta(dia(6), 1)).toBe('Meta batida! Embalo: 1 dia. Pode continuar à vontade.')
  })

  it('o que já treinou arredonda para baixo', () => {
    expect([0, 0.9, 5.99, 6].map((m) => minutosTreinados(dia(m)))).toEqual([0, 0, 5, 6])
  })

  it('a explicação usa os números da configuração', () => {
    expect(comoFuncionaAMeta(CONFIG_PADRAO)).toContain(
      'a cada 4 teclas que você domina (até 20 min)',
    )
    const outra = { ...CONFIG_PADRAO, META_TECLAS_POR_MINUTO: 3, META_MAXIMA_MIN: 15 }
    expect(comoFuncionaAMeta(outra)).toContain('a cada 3 teclas que você domina (até 15 min)')
  })
})

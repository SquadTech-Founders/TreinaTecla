import { describe, expect, it } from 'vitest'

import { ETAPAS } from '@/motor/__tests__/dados'
import { codigoDoCaractere } from '@/teclado/abnt2'
import { dedoDaTecla } from '@/teclado/dedos'
import { AULAS, duplaFeita, partesDaAula, PASSO_DA_PARTE, PASSOS_DO_MODULO } from '../aula'

describe('roteiro das aulas', () => {
  it.each(Object.entries(AULAS))(
    '%s: apresenta todas as teclas novas do módulo (P05)',
    (id, aula) => {
      const etapa = ETAPAS.find((e) => e.id === id)
      const apresentadas = aula.duplas.flatMap((d) => d.apresenta.map((t) => t.tecla))
      expect(etapa).toBeDefined()
      expect([...apresentadas].sort()).toEqual([...etapa!.teclasNovas].sort())
      for (const tecla of apresentadas)
        expect(dedoDaTecla(codigoDoCaractere(tecla)!)).not.toBeNull()
    },
  )

  it('módulo 1: F D, depois S A, depois as quatro e as palavras (DEC-109)', () => {
    const resumo = partesDaAula(AULAS.asdf!).map((parte) =>
      parte.tipo === 'apresentacao' ? parte.tecla.tecla : `${parte.tipo} ${parte.teclas.join('')}`,
    )
    expect(resumo).toEqual([
      'f',
      'd',
      ' ',
      'aquisicao fd',
      's',
      'a',
      'aquisicao sa',
      'combinacao fdsa',
      'palavras fdsa',
    ])
  })

  it('nenhuma prática pede tecla que ainda não foi apresentada', () => {
    for (const aula of Object.values(AULAS)) {
      const vistas = new Set<string>()
      const semApresentar = partesDaAula(aula).flatMap((parte) => {
        if (parte.tipo !== 'apresentacao') return parte.teclas.filter((tecla) => !vistas.has(tecla))
        vistas.add(parte.tecla.tecla)
        return []
      })
      expect(semApresentar).toEqual([])
    }
  })

  it('a dupla só fica feita depois da prática dela', () => {
    const partes = partesDaAula(AULAS.asdf!)
    expect(duplaFeita(partes, 0, 3)).toBe(false)
    expect(duplaFeita(partes, 0, 4)).toBe(true)
    expect(duplaFeita(partes, 1, 6)).toBe(false)
    expect(duplaFeita(partes, 1, 7)).toBe(true)
    expect(duplaFeita(partes, 9, 9)).toBe(false) // dupla que não existe
  })

  it('cada parte cai no passo certo do módulo', () => {
    expect(PASSOS_DO_MODULO[PASSO_DA_PARTE.apresentacao]).toBe('Apresentação')
    expect(PASSOS_DO_MODULO[PASSO_DA_PARTE.aquisicao]).toBe('Aquisição')
    expect(PASSOS_DO_MODULO[PASSO_DA_PARTE.combinacao]).toBe('Combinação')
    expect(PASSOS_DO_MODULO[PASSO_DA_PARTE.palavras]).toBe('Palavras reais')
  })
})

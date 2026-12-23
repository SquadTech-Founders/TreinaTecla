import { describe, expect, it } from 'vitest'

import type { Etapa } from '@/api/etapas'
import { teclasAte } from '@/motor'
import { CTX, ETAPAS } from '@/motor/__tests__/dados'
import { codigoDoCaractere } from '@/teclado/abnt2'
import { dedoDaTecla } from '@/teclado/dedos'
import {
  AULAS,
  duplaFeita,
  partesDaAula,
  PASSO_DA_PARTE,
  PASSOS_DO_MODULO,
  type ParteDaAula,
} from '../aula'

/** Uma parte em poucas palavras: "f", "aquisicao fd". */
const emTexto = (parte: ParteDaAula) => {
  if (parte.tipo === 'abertura') return 'abertura'
  return parte.tipo === 'apresentacao'
    ? parte.tecla.tecla
    : `${parte.tipo} ${parte.teclas.join('')}`
}

describe('roteiro das aulas', () => {
  it('os 5 módulos do curso têm aula (H12b)', () => {
    expect(ETAPAS.map((etapa) => etapa.id).filter((id) => !(id in AULAS))).toEqual([])
  })

  it.each(Object.entries(AULAS))(
    '%s: apresenta todas as teclas novas do módulo (P05)',
    (id, aula) => {
      const etapa = ETAPAS.find((e) => e.id === id)
      const apresentadas = aula.duplas.flatMap((d) => (d.apresenta ?? []).map((t) => t.tecla))
      expect(etapa).toBeDefined()
      expect([...apresentadas].sort()).toEqual([...etapa!.teclasNovas].sort())
      for (const tecla of apresentadas)
        expect(dedoDaTecla(codigoDoCaractere(tecla)!)).not.toBeNull()
    },
  )

  it('módulo 1: F D, depois S A, depois as quatro e as palavras (DEC-109)', () => {
    expect(partesDaAula(AULAS.asdf!).map(emTexto)).toEqual([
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

  it('módulo 2: J K, depois L Ç, depois as quatro (DEC-109)', () => {
    expect(partesDaAula(AULAS.jklc!).map(emTexto)).toEqual([
      'j',
      'k',
      'aquisicao jk',
      'l',
      'ç',
      'aquisicao lç',
      'combinacao jklç',
      'palavras jklç',
    ])
  })

  it('módulo 3: os pares em espelho são o mesmo dedo, uma vez em cada mão (DEC-109)', () => {
    expect(partesDaAula(AULAS.integracao!).map(emTexto)).toEqual([
      'abertura',
      'aquisicao fj',
      'aquisicao dk',
      'aquisicao sl',
      'aquisicao aç',
      'combinacao fjdkslaç',
      'palavras fjdkslaç',
    ])
    for (const { teclas } of AULAS.integracao!.duplas) {
      const [um, outro] = teclas.map((tecla) => dedoDaTecla(codigoDoCaractere(tecla)!)!)
      expect(um!.dedo).toBe(outro!.dedo)
      expect([um!.mao, outro!.mao]).toEqual(['esquerda', 'direita'])
    }
  })

  it('módulo 4: G e H, e a combinação treina ir e voltar da casa', () => {
    expect(partesDaAula(AULAS.gh!).map(emTexto)).toEqual([
      'g',
      'h',
      'aquisicao gh',
      'combinacao fghj',
      'palavras gh',
    ])
  })

  it('módulo 5: um grupo por par de dedos, as dez teclas juntas e sem teclado na tela', () => {
    const aula = AULAS.linha_central!
    expect(partesDaAula(aula).map(emTexto)).toEqual([
      'abertura',
      'aquisicao fghj',
      'aquisicao dk',
      'aquisicao sl',
      'aquisicao aç',
      'combinacao fghjdkslaç',
      'palavras fghjdkslaç',
    ])
    for (const { teclas } of aula.duplas) {
      const dedos = teclas.map((tecla) => dedoDaTecla(codigoDoCaractere(tecla)!)!.dedo)
      expect(new Set(dedos).size).toBe(1)
    }
    expect(aula.ajuda).toBe(3)
  })

  it('a abertura conta as regras com os números que vêm da API', () => {
    const chefao = ETAPAS[4]!
    const texto = (etapa: Etapa) => AULAS.linha_central!.abertura!(etapa).itens.join(' ')
    expect(texto(chefao)).toContain('3 testes aprovados, em 3 dias diferentes')
    expect(texto(chefao)).toContain('é 97%, e agora a velocidade conta: 15 PPM')
    expect(texto({ ...chefao, metaPpm: 20, precisaoMin: 0.98 })).toContain('é 98%, e agora')
    expect(texto({ ...chefao, metaPpm: 20 })).toContain('20 PPM')
    expect(AULAS.integracao!.abertura!(ETAPAS[2]!).itens.join(' ')).toContain('em 2 dias')
  })

  it('nenhuma prática pede tecla que ainda não foi apresentada', () => {
    for (const [i, { id }] of ETAPAS.entries()) {
      const aula = AULAS[id]!
      const vistas = new Set(teclasAte(CTX, i - 1)) // as dos módulos anteriores
      const semApresentar = partesDaAula(aula).flatMap((parte) => {
        if (parte.tipo === 'abertura') return []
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

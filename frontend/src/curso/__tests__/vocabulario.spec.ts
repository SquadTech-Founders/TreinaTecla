import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import type { PalavraDoVocabulario } from '@/api/vocabulario'
import { teclasAte } from '@/motor'
import { CTX, ETAPAS } from '@/motor/__tests__/dados'
import { BIT_DA_TECLA, mascaraDasTeclas, palavrasLiberadas } from '../vocabulario'

const MIGRACOES = join(import.meta.dirname, '../../../../backend/src/main/resources/db/migration')

/** As teclas da tabela "tecla" do banco: símbolo → bit. */
function bitsDoBanco(): Record<string, number> {
  const sql = readFileSync(join(MIGRACOES, 'V2__dados_iniciais.sql'), 'utf-8')
  const linhas = sql.matchAll(/\('([^']+)',\s*'\w+',\s*(\d+),/gu)
  return Object.fromEntries([...linhas].map(([, simbolo, bit]) => [simbolo!, Number(bit)]))
}

/** O vocabulário de verdade, lido do SQL que o Flyway aplica (o mesmo que a API devolve). */
function vocabularioDoBanco(): PalavraDoVocabulario[] {
  const sql = readFileSync(join(MIGRACOES, 'R__vocabulario.sql'), 'utf-8')
  const linhas = sql.matchAll(/\('([^']+)', (\d+), ([\d.]+), @origem\)/gu)
  return [...linhas].map(([, texto, mascara, zipf]) => ({
    texto: texto!,
    mascara: Number(mascara),
    zipf: Number(zipf),
  }))
}

/** Um pedaço do vocabulário, com a máscara calculada aqui mesmo. */
function palavras(...textos: string[]): PalavraDoVocabulario[] {
  const teclasDe: Record<string, string[]> = { ã: ['~', 'a'], ê: ['~', 'shift', 'e'] }
  return textos.map((texto) => ({
    texto,
    mascara: mascaraDasTeclas([...texto].flatMap((letra) => teclasDe[letra] ?? [letra])),
    zipf: 5,
  }))
}

const LINHA_CENTRAL = [...'asdfghjklç ']
/** Lido uma vez só: são umas 26 mil palavras. */
const VOCABULARIO = vocabularioDoBanco()

describe('máscara de bits do vocabulário', () => {
  it('o bit de cada tecla é o mesmo da tabela tecla do banco', () => {
    const doBanco = bitsDoBanco()
    expect(Object.keys(doBanco)).toHaveLength(31)
    expect(BIT_DA_TECLA).toEqual(doBanco)
  })

  it('soma os bits das teclas', () => {
    expect(mascaraDasTeclas(['d', 'e'])).toBe(24) // bit 3 (8) + bit 4 (16)
    expect(mascaraDasTeclas(['shift', ' '])).toBe(2 ** 29 + 2 ** 30)
    expect(mascaraDasTeclas([])).toBe(0)
  })

  it('tecla sem bit é erro, e não uma palavra liberada sem querer', () => {
    expect(() => mascaraDasTeclas(['a', '1'])).toThrow('Tecla sem bit na máscara: "1"')
  })
})

describe('palavras liberadas (RN01)', () => {
  it('o vocabulário de verdade foi lido inteiro', () => {
    expect(VOCABULARIO.length).toBeGreaterThan(20_000)
    expect(VOCABULARIO[0]).toEqual({ texto: 'de', mascara: 24, zipf: expect.any(Number) })
  })

  it('só passam as palavras com todas as teclas já ensinadas', () => {
    const vocabulario = palavras('sala', 'casa', 'faça', 'não', 'você')
    expect(palavrasLiberadas(vocabulario, LINHA_CENTRAL)).toEqual(['sala', 'faça'])
  })

  it('acento conta a tecla morta, e o circunflexo também o Shift', () => {
    const vocabulario = palavras('não', 'você')
    const semShift = [...LINHA_CENTRAL, 'n', 'o', 'v', 'c', 'e', '~']
    expect(palavrasLiberadas(vocabulario, semShift)).toEqual(['não'])
    expect(palavrasLiberadas(vocabulario, [...semShift, 'shift'])).toEqual(['não', 'você'])
  })

  it.each(ETAPAS.map((etapa, indice) => [etapa.id, indice] as const))(
    'no vocabulário inteiro, a conta de bits concorda com conferir letra por letra (até o módulo %s)',
    (_id, indice) => {
      const teclas = teclasAte(CTX, indice)
      const ensinadas = new Set(teclas)
      // No MVP nenhum módulo ensina acento: letra acentuada nunca está entre as ensinadas
      const letraPorLetra = VOCABULARIO.filter((p) =>
        [...p.texto].every((letra) => ensinadas.has(letra)),
      ).map((p) => p.texto)

      const peloBit = palavrasLiberadas(VOCABULARIO, teclas)
      expect(peloBit).toEqual(letraPorLetra)
      expect(peloBit.length).toBeGreaterThan(0) // P07: palavra de verdade desde o módulo 1
    },
  )

  it('o módulo 1 já tem as palavras de verdade da mão esquerda', () => {
    const modulo1 = palavrasLiberadas(VOCABULARIO, teclasAte(CTX, 0))
    expect(modulo1).toEqual(expect.arrayContaining(['da', 'das', 'asa', 'fada', 'assada']))
    expect(modulo1.every((p) => /^[asdf]+$/u.test(p))).toBe(true)
  })
})

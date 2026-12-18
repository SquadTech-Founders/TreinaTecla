import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { codigoDoCaractere, LINHAS_ABNT2, rotuloDaTecla } from '../abnt2'

const teclas = LINHAS_ABNT2.flat()

/** As teclas da tabela "tecla" do banco: [símbolo, event.code]. */
function teclasDoBanco(): [string, string][] {
  const migracao = join(
    import.meta.dirname,
    '../../../../backend/src/main/resources/db/migration/V2__dados_iniciais.sql',
  )
  const sql = readFileSync(migracao, 'utf-8')
  const linhas = sql.matchAll(/\('(.)',\s*'(\w+)',\s*\d+,\s*'(?:esquerda|direita|ambas)'/gu)
  return [...linhas].map(([, simbolo, codigo]) => [simbolo!, codigo!])
}

describe('desenho do teclado ABNT2', () => {
  it('tem as teclas do banco, com o mesmo código e o mesmo símbolo', () => {
    const doBanco = teclasDoBanco()
    expect(doBanco.length).toBeGreaterThan(25)
    const esperadas = doBanco.map(([simbolo, codigo]) => [
      codigo,
      simbolo === ' ' ? 'espaço' : simbolo.toUpperCase(),
    ])
    const desenhadas = doBanco.map(([, codigo]) => [
      codigo,
      teclas.find((tecla) => tecla.codigo === codigo)?.rotulo,
    ])
    expect(desenhadas).toEqual(esperadas)
  })

  it('nenhuma tecla repetida, e todas as linhas com a mesma largura', () => {
    expect(new Set(teclas.map((tecla) => tecla.codigo)).size).toBe(teclas.length)
    const larguras = LINHAS_ABNT2.map((linha) => linha.reduce((soma, t) => soma + t.largura, 0))
    expect(larguras).toEqual([15, 15, 15, 15, 15])
  })

  it('acha a tecla de cada caractere do curso pelo código do banco', () => {
    for (const [simbolo, codigo] of teclasDoBanco()) {
      expect([simbolo, codigoDoCaractere(simbolo)]).toEqual([simbolo, codigo])
    }
    expect(codigoDoCaractere('ã')).toBeNull() // precisa de duas teclas: fica para o M7
  })

  it('diz o que está escrito em cada tecla, pela posição', () => {
    expect(rotuloDaTecla('KeyK')).toBe('K')
    expect(rotuloDaTecla('Semicolon')).toBe('Ç')
    expect(rotuloDaTecla('Space')).toBe('espaço')
    expect(rotuloDaTecla('ArrowDown')).toBeNull() // não está no desenho
  })
})

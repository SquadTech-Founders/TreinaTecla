import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { LINHAS_ABNT2 } from '../abnt2'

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
})

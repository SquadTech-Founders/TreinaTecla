import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { LINHAS_ABNT2 } from '../abnt2'
import { dedoDaTecla, descreverDedo, TECLAS_DA_CASA } from '../dedos'

/** As teclas da tabela "tecla" do banco: [event.code, mão, dedo]. O Shift fica para o M7. */
function dedosDoBanco(): [string, string, string][] {
  const migracao = join(
    import.meta.dirname,
    '../../../../backend/src/main/resources/db/migration/V2__dados_iniciais.sql',
  )
  const sql = readFileSync(migracao, 'utf-8')
  const linhas = sql.matchAll(/\('.',\s*'(\w+)',\s*\d+,\s*'(\w+)',\s*'(\w+)'/gu)
  return [...linhas].map(([, codigo, mao, dedo]) => [codigo!, mao!, dedo!])
}

describe('dedo de cada tecla', () => {
  it('é o mesmo do banco, em todas as teclas do curso', () => {
    const doBanco = dedosDoBanco()
    expect(doBanco).toHaveLength(30)
    const daTela = doBanco.map(([codigo]) => {
      const dono = dedoDaTecla(codigo)
      return [codigo, dono?.mao ?? 'polegar', dono?.dedo] // no banco, a mão do espaço é 'polegar'
    })
    expect(daTela).toEqual(doBanco)
  })

  it('toda tecla de escrever tem dedo; as de função, não', () => {
    const semDedo = LINHAS_ABNT2.flat().filter((tecla) => !dedoDaTecla(tecla.codigo))
    expect(semDedo.map((tecla) => tecla.codigo)).toEqual([
      'Backspace',
      'Tab',
      'Enter',
      'CapsLock',
      'EnterBaixo',
      'ShiftLeft',
      'ShiftRight',
      'ControlLeft',
      'MetaLeft',
      'AltLeft',
      'AltRight',
      'Fn',
      'ContextMenu',
      'ControlRight',
    ])
  })

  it('em casa, cada tecla tem um dedo diferente', () => {
    const donos = TECLAS_DA_CASA.map((codigo) => descreverDedo(dedoDaTecla(codigo)!))
    expect(new Set(donos).size).toBe(8)
    expect(donos[0]).toBe('dedo mindinho da mão esquerda')
    expect(donos[5]).toBe('dedo médio da mão direita')
  })

  it('o espaço é de qualquer polegar', () => {
    expect(descreverDedo(dedoDaTecla('Space')!)).toBe('qualquer um dos polegares')
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { usarCelular } from '@/__tests__/aparelho'
import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_TECLADO, useTecladoStore } from '../teclado'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('store do teclado', () => {
  it('na primeira visita, ainda não sabe o layout', () => {
    expect(useTecladoStore().layout).toBeNull()
  })

  it('guarda o resultado, e ele volta na próxima visita', () => {
    useTecladoStore().guardar('outro')
    expect(localStorage.getItem(CHAVE_TECLADO)).toBe('outro')

    setActivePinia(createPinia()) // abriu o app de novo
    expect(useTecladoStore().layout).toBe('outro')
  })

  it('ignora um valor estranho salvo', () => {
    localStorage.setItem(CHAVE_TECLADO, 'dvorak')
    expect(useTecladoStore().layout).toBeNull()
  })

  it('sem localStorage, vale até fechar a aba', () => {
    const bloqueado = () => {
      throw new DOMException('localStorage bloqueado', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado)

    const teclado = useTecladoStore()
    teclado.guardar('abnt2')
    expect(teclado.layout).toBe('abnt2')
  })
})

describe('teclado físico', () => {
  it('no computador, dá pra treinar sem conferir nada', () => {
    expect(useTecladoStore().temTecladoFisico()).toBe(true)
  })

  it('no celular, só depois de uma tecla de verdade, e até fechar a aba', () => {
    usarCelular()
    const teclado = useTecladoStore()
    expect(teclado.temTecladoFisico()).toBe(false)
    teclado.marcarTeclaFisica()
    expect(teclado.temTecladoFisico()).toBe(true)

    setActivePinia(createPinia()) // abriu o app de novo
    expect(useTecladoStore().temTecladoFisico()).toBe(false)
  })

  it('depois da checagem do layout, vale pra sempre neste navegador', () => {
    usarCelular()
    useTecladoStore().guardar('outro')
    setActivePinia(createPinia()) // abriu o app de novo
    expect(useTecladoStore().temTecladoFisico()).toBe(true)
  })

  it('o notebook que virou tablet (e o contrário) é percebido na hora', () => {
    const teclado = useTecladoStore()
    usarCelular()
    expect(teclado.temTecladoFisico()).toBe(false)
    vi.restoreAllMocks()
    expect(teclado.temTecladoFisico()).toBe(true)
  })
})

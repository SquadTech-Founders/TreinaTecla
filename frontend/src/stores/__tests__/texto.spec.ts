import { beforeEach, describe, expect, it } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_TEXTO, useTextoStore } from '../texto'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('store do tamanho do texto', () => {
  it('começa no normal, e a escolha volta na próxima visita', () => {
    const texto = useTextoStore()
    expect(texto.tamanho).toBe('normal')
    expect(texto.escala).toBe(1)

    texto.escolher('maior')
    expect(texto.escala).toBeGreaterThan(1)
    setActivePinia(createPinia())
    expect(useTextoStore().tamanho).toBe('maior')
    useTextoStore().escolher('menor')
    expect(useTextoStore().escala).toBeLessThan(1)
  })

  it('valor estranho salvo: normal', () => {
    localStorage.setItem(CHAVE_TEXTO, 'gigante')
    expect(useTextoStore().tamanho).toBe('normal')
  })
})

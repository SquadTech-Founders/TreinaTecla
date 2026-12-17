import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_MAOS, useMaosStore } from '../maos'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('store das mãos', () => {
  it('antes de escolher, as mãos ficam do lado da dica', () => {
    expect(useMaosStore().posicao).toBe('lado')
  })

  it('guarda a escolha, e ela volta na próxima visita', () => {
    useMaosStore().escolher('cima')
    expect(localStorage.getItem(CHAVE_MAOS)).toBe('cima')

    setActivePinia(createPinia()) // abriu o app de novo
    expect(useMaosStore().posicao).toBe('cima')
  })

  it('ignora um valor estranho salvo', () => {
    localStorage.setItem(CHAVE_MAOS, 'na cabeça')
    expect(useMaosStore().posicao).toBe('lado')
  })

  it('sem localStorage, vale até fechar a aba', () => {
    const bloqueado = () => {
      throw new DOMException('localStorage bloqueado', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado)

    const maos = useMaosStore()
    maos.escolher('baixo')
    expect(maos.posicao).toBe('baixo')
  })
})

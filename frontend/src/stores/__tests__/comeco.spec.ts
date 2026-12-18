import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_MODULO0, CHAVE_PAPO_RETO, useComecoStore } from '../comeco'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('store do começo do curso', () => {
  it('na primeira visita, nada foi feito', () => {
    const comeco = useComecoStore()
    expect(comeco.papoRetoVisto).toBe(false)
    expect(comeco.modulo0Concluido).toBe(false)
  })

  it('guarda o papo reto e o Módulo 0, e eles voltam na próxima visita', () => {
    useComecoStore().marcarPapoReto()
    useComecoStore().concluirModulo0()
    expect(localStorage.getItem(CHAVE_PAPO_RETO)).toBe('visto')
    expect(localStorage.getItem(CHAVE_MODULO0)).toBe('concluido')

    setActivePinia(createPinia()) // abriu o app de novo
    const comeco = useComecoStore()
    expect(comeco.papoRetoVisto).toBe(true)
    expect(comeco.modulo0Concluido).toBe(true)
  })

  it('um não depende do outro', () => {
    useComecoStore().concluirModulo0()
    setActivePinia(createPinia())
    expect(useComecoStore().papoRetoVisto).toBe(false)
  })

  it('ignora um valor estranho salvo', () => {
    localStorage.setItem(CHAVE_PAPO_RETO, 'sim')
    localStorage.setItem(CHAVE_MODULO0, 'true')
    const comeco = useComecoStore()
    expect(comeco.papoRetoVisto).toBe(false)
    expect(comeco.modulo0Concluido).toBe(false)
  })

  it('sem localStorage, vale até fechar a aba', () => {
    const bloqueado = () => {
      throw new DOMException('localStorage bloqueado', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado)

    const comeco = useComecoStore()
    comeco.marcarPapoReto()
    comeco.concluirModulo0()
    expect(comeco.papoRetoVisto).toBe(true)
    expect(comeco.modulo0Concluido).toBe(true)
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_TEMA, useTemaStore } from '../tema'

/** Tema que está ligado na página agora (atributo data-tema do <html>). */
function temaNaPagina() {
  return document.documentElement.dataset.tema
}

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.tema
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('store do tema', () => {
  it('na primeira visita começa no escuro, sem salvar nada', () => {
    const tema = useTemaStore()
    expect(tema.tema).toBe('escuro')
    expect(temaNaPagina()).toBe('escuro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBeNull()
  })

  it('volta com o tema que a pessoa escolheu antes', () => {
    localStorage.setItem(CHAVE_TEMA, 'claro')
    const tema = useTemaStore()
    expect(tema.tema).toBe('claro')
    expect(temaNaPagina()).toBe('claro')
  })

  it('ignora um valor estranho salvo e usa o escuro', () => {
    localStorage.setItem(CHAVE_TEMA, 'roxo-neon')
    expect(useTemaStore().tema).toBe('escuro')
  })

  it('alternar troca o tema, liga na página e salva', () => {
    const tema = useTemaStore()

    tema.alternar()
    expect(tema.tema).toBe('claro')
    expect(temaNaPagina()).toBe('claro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('claro')

    tema.alternar()
    expect(tema.tema).toBe('escuro')
    expect(temaNaPagina()).toBe('escuro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro')
  })

  it('continua funcionando se o navegador bloquear o localStorage', () => {
    const bloqueado = () => {
      throw new DOMException('localStorage bloqueado', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado)

    const tema = useTemaStore()
    expect(tema.tema).toBe('escuro')

    tema.alternar()
    expect(temaNaPagina()).toBe('claro')
  })
})

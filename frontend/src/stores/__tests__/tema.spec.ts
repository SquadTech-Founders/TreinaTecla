import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_TEMA, useTemaStore } from '../tema'

/** O Windows (ou o celular) no claro ou no escuro. Devolve como trocar no meio do teste. */
function usarSistema(claro: boolean) {
  const sistema = Object.assign(new EventTarget(), { matches: claro })
  vi.spyOn(window, 'matchMedia').mockReturnValue(sistema as unknown as MediaQueryList)
  return (novo: boolean) => {
    sistema.matches = novo
    sistema.dispatchEvent(new Event('change'))
  }
}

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

describe('store do tema: igual ao sistema (H34)', () => {
  it('segue o sistema, e troca junto com ele, sem recarregar', () => {
    const sistema = usarSistema(true)
    const tema = useTemaStore()
    expect(tema.tema).toBe('escuro') // antes de escolher, o sistema não importa
    tema.escolher('sistema')
    expect(tema.tema).toBe('claro')
    expect(temaNaPagina()).toBe('claro')
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('sistema')

    sistema(false)
    expect(temaNaPagina()).toBe('escuro')

    setActivePinia(createPinia()) // fechou e abriu
    expect(useTemaStore().escolha).toBe('sistema')
  })

  it('o botão do cabeçalho vai para o outro tema, e deixa de seguir o sistema', () => {
    const sistema = usarSistema(true)
    const tema = useTemaStore()
    tema.escolher('sistema')
    tema.alternar()
    expect(tema.escolha).toBe('escuro')
    expect(temaNaPagina()).toBe('escuro')
    sistema(false)
    sistema(true)
    expect(temaNaPagina()).toBe('escuro')
  })

  it('escolheu um tema fixo: o sistema pode mudar à vontade', () => {
    const sistema = usarSistema(false)
    useTemaStore().escolher('claro')
    sistema(true)
    sistema(false)
    expect(temaNaPagina()).toBe('claro')
  })
})

/**
 * O script do index.html liga o tema antes de o app carregar. Aqui ele roda de verdade, para não
 * ficar diferente da store.
 */
describe('o script do index.html e a store dão sempre o mesmo tema', () => {
  const html = readFileSync(join(import.meta.dirname, '../../../index.html'), 'utf-8')
  const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]!

  it.each([
    ['escuro', true],
    ['claro', false],
    ['sistema', true],
    ['sistema', false],
    ['roxo-neon', true],
    [null, true],
  ])('salvo: %s, sistema claro: %s', (salvo, sistemaClaro) => {
    usarSistema(sistemaClaro)
    if (salvo) localStorage.setItem(CHAVE_TEMA, salvo)
    new Function(script)()
    const doScript = temaNaPagina() ?? 'escuro' // sem o atributo, vale o escuro do CSS
    expect(useTemaStore().tema).toBe(doScript)
  })
})

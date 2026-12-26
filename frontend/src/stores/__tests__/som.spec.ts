import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { tocar } from '@/som/sintetizador'
import { CHAVE_SOM, SOM_PADRAO, useSomStore } from '../som'

vi.mock('@/som/sintetizador', () => ({ tocar: vi.fn<typeof tocar>() }))
const tocados = () => vi.mocked(tocar).mock.calls.map(([barulho]) => barulho)

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
afterEach(() => {
  vi.mocked(tocar).mockClear()
})

describe('store do som', () => {
  it('começa desligado: digitar não faz barulho nenhum', () => {
    const som = useSomStore()
    expect(som.escolha).toEqual({ tecla: false, erro: false, volume: 60 })
    som.aoDigitar(false)
    som.aoDigitar(true)
    expect(tocados()).toEqual([])
  })

  it.each([
    [{ tecla: true, erro: false }, ['tecla', 'tecla']],
    [{ tecla: false, erro: true }, ['erro']],
    [{ tecla: true, erro: true }, ['tecla', 'erro']],
  ])('com %j: acertou e depois errou', (escolha, esperados) => {
    const som = useSomStore()
    som.mudar(escolha)
    som.aoDigitar(false)
    som.aoDigitar(true)
    expect(tocados()).toEqual(esperados)
  })

  it('a escolha volta na próxima visita, e o volume vai junto com o som', () => {
    useSomStore().mudar({ erro: true })
    useSomStore().mudar({ volume: 25 })
    setActivePinia(createPinia())
    const som = useSomStore()
    expect(som.escolha).toEqual({ tecla: false, erro: true, volume: 25 })
    som.aoDigitar(true)
    expect(tocar).toHaveBeenCalledExactlyOnceWith('erro', 25)
  })

  it.each(['{ quebrado', 'null', '42', '{"tecla":"sim","volume":900}', '{"volume":-1}'])(
    'coisa estranha salva (%s): o padrão',
    (texto) => {
      localStorage.setItem(CHAVE_SOM, texto)
      expect(useSomStore().escolha).toEqual(SOM_PADRAO)
    },
  )

  it('só um campo estragado: o resto continua valendo', () => {
    localStorage.setItem(CHAVE_SOM, '{"tecla":true,"erro":1,"volume":30}')
    expect(useSomStore().escolha).toEqual({ tecla: true, erro: false, volume: 30 })
  })
})

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_ACESSIBILIDADE, useAcessibilidadeStore } from '../acessibilidade'

/** O sistema pedindo menos movimento, ou não. Devolve como trocar no meio do teste. */
function usarSistema(menos: boolean) {
  const sistema = Object.assign(new EventTarget(), { matches: menos })
  vi.spyOn(window, 'matchMedia').mockReturnValue(sistema as unknown as MediaQueryList)
  return (novo: boolean) => {
    sistema.matches = novo
    sistema.dispatchEvent(new Event('change'))
  }
}

const { dataset } = document.documentElement
/** Os atributos que as opções ligaram na página. */
function naPagina() {
  const { animacoes, contraste, roxo, sublinhar } = dataset
  return { animacoes, contraste, roxo, sublinhar }
}
const NADA = { animacoes: undefined, contraste: undefined, roxo: undefined, sublinhar: undefined }
function limparPagina() {
  for (const nome of Object.keys(NADA)) delete dataset[nome]
}

beforeEach(() => {
  localStorage.clear()
  limparPagina()
  setActivePinia(createPinia())
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe('store da acessibilidade', () => {
  it('na primeira visita nada muda na página, e nada é salvo', () => {
    const { ligadas } = useAcessibilidadeStore()
    expect(ligadas).toEqual({
      menosAnimacao: false,
      contrasteAlto: false,
      roxoLegivel: false,
      sublinhar: true,
    })
    expect(naPagina()).toEqual(NADA)
    expect(localStorage.getItem(CHAVE_ACESSIBILIDADE)).toBeNull()
  })

  it.each([
    ['menosAnimacao', true, { animacoes: 'menos' }],
    ['contrasteAlto', true, { contraste: 'alto' }],
    ['roxoLegivel', true, { roxo: 'legivel' }],
    ['sublinhar', false, { sublinhar: 'nao' }],
  ] as const)('%s: liga na página, volta na próxima visita e desfaz', (opcao, valor, atributo) => {
    useAcessibilidadeStore().mudar(opcao, valor)
    expect(naPagina()).toEqual({ ...NADA, ...atributo })

    limparPagina()
    setActivePinia(createPinia()) // fechou e abriu
    const store = useAcessibilidadeStore()
    expect(store.ligadas[opcao]).toBe(valor)
    expect(naPagina()).toEqual({ ...NADA, ...atributo })

    store.mudar(opcao, !valor)
    expect(naPagina()).toEqual(NADA)
  })

  it('menos animação segue o sistema, e troca junto com ele, até a pessoa escolher', () => {
    const sistema = usarSistema(true)
    const store = useAcessibilidadeStore()
    expect(store.ligadas.menosAnimacao).toBe(true)
    sistema(false)
    expect(naPagina().animacoes).toBeUndefined()

    store.mudar('contrasteAlto', true) // mexer em outra não conta como escolha
    sistema(true)
    expect(naPagina().animacoes).toBe('menos')

    store.mudar('menosAnimacao', false)
    expect(naPagina().animacoes).toBeUndefined()
    sistema(false)
    sistema(true)
    expect(naPagina().animacoes).toBeUndefined()
  })

  it('o contraste alto nunca liga sozinho, mesmo com o sistema pedindo tudo', () => {
    usarSistema(true)
    expect(useAcessibilidadeStore().ligadas.contrasteAlto).toBe(false)
  })
})

/** O script do index.html liga as opções antes de o app carregar. Aqui ele roda de verdade. */
describe('o script do index.html e a store marcam sempre a mesma coisa', () => {
  const html = readFileSync(join(import.meta.dirname, '../../../index.html'), 'utf-8')
  const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]!

  it.each([
    [null, false],
    [null, true],
    ['{"menosAnimacao":false,"contrasteAlto":true,"roxoLegivel":true,"sublinhar":false}', true],
    ['{"menosAnimacao":true}', false],
    ['{"menosAnimacao":null,"sublinhar":true}', true],
    ['{"contrasteAlto":1,"roxoLegivel":"sim","sublinhar":0,"menosAnimacao":"sim"}', false],
    ['42', false],
    ['null', true],
  ])('salvo: %s, sistema pede menos animação: %s', (salvo, sistemaPede) => {
    usarSistema(sistemaPede)
    if (salvo) localStorage.setItem(CHAVE_ACESSIBILIDADE, salvo)
    new Function(script)()
    const doScript = naPagina()
    limparPagina()
    useAcessibilidadeStore()
    expect(naPagina()).toEqual(doScript)
  })

  it('texto quebrado: o script não estoura, o tema fica, e a store usa o padrão', () => {
    localStorage.setItem('treinatecla.tema', 'claro')
    localStorage.setItem(CHAVE_ACESSIBILIDADE, '{ quebrado')
    new Function(script)()
    expect(dataset.tema).toBe('claro')
    expect(useAcessibilidadeStore().ligadas.sublinhar).toBe(true)
    expect(naPagina()).toEqual(NADA)
  })
})

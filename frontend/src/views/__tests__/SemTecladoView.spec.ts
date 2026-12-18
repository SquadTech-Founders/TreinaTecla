import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarCelular } from '@/__tests__/aparelho'
import { montarNaRota } from '@/__tests__/montar'
import { apertar } from '@/__tests__/teclado'
import { useTecladoStore } from '@/stores/teclado'
import SemTecladoView from '../SemTecladoView.vue'

enableAutoUnmount(afterEach)

beforeEach(() => {
  localStorage.clear()
  usarCelular()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Entra pelo caminho de verdade: pede uma tela que precisa de teclado, e o router desvia. */
async function tentarAbrir(endereco: string) {
  const { wrapper, router } = await montarNaRota(SemTecladoView, endereco)
  const onde = () => router.currentRoute.value.fullPath
  const copiar = async () => {
    await wrapper.get('button').trigger('click')
    await flushPromises()
    return wrapper.get('[role="status"]').text()
  }
  return { wrapper, onde, copiar }
}

describe('SemTecladoView', () => {
  it('explica que o treino não abre e oferece os módulos do curso', async () => {
    const { wrapper, onde } = await tentarAbrir('/treino')
    expect(onde()).toBe('/sem-teclado?depois=treino')
    expect(wrapper.get('h1').text()).toBe('Opa, cadê o teclado?')
    expect(wrapper.text()).toContain('o treino não abre')
    expect(wrapper.get('a[href="/jornada"]').text()).toBe('Ver os módulos do curso')
  })

  it('não tem campo de texto: o teclado da tela nem chega a abrir', async () => {
    const { wrapper } = await tentarAbrir('/treino')
    expect(wrapper.find('input, textarea, [contenteditable]').exists()).toBe(false)
  })

  it('apertou uma tecla de verdade: segue pra onde queria ir', async () => {
    const { onde } = await tentarAbrir('/checar-teclado')
    apertar(document.body, 'k', { code: 'KeyK' })
    await vi.waitFor(() => expect(onde()).toBe('/checar-teclado'))
  })

  it('queria treinar: passa pela checagem do layout, que devolve pro treino', async () => {
    const { onde } = await tentarAbrir('/treino')
    apertar(document.body, 'k', { code: 'KeyK' })
    await vi.waitFor(() => expect(onde()).toBe('/checar-teclado?depois=treino'))
  })

  it('tecla do teclado da tela (sem posição) não libera o treino', async () => {
    const { onde } = await tentarAbrir('/treino')
    apertar(document.body, 'Unidentified', { code: '' })
    await flushPromises()
    expect(onde()).toBe('/sem-teclado?depois=treino')
  })

  it('saiu da tela: para de escutar o teclado (RN20)', async () => {
    const { wrapper } = await tentarAbrir('/treino')
    wrapper.unmount()
    apertar(document.body, 'k', { code: 'KeyK' })
    expect(useTecladoStore().temTecladoFisico()).toBe(false)
  })

  it('copia o endereço da página inicial', async () => {
    const writeText = vi.fn<(texto: string) => Promise<void>>().mockResolvedValue()
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const { copiar } = await tentarAbrir('/treino')
    expect(await copiar()).toContain('Link copiado!')
    expect(writeText).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/`)
  })

  it.each([
    ['o navegador recusou', { writeText: () => Promise.reject(new Error('recusado')) }],
    ['a página não tem HTTPS', undefined],
  ])('não deu pra copiar (%s): mostra o endereço', async (_motivo, clipboard) => {
    vi.stubGlobal('navigator', { clipboard })
    const { copiar } = await tentarAbrir('/treino')
    expect(await copiar()).toBe(
      `Não deu pra copiar. O endereço é esse aqui: ${window.location.origin}/`,
    )
  })
})

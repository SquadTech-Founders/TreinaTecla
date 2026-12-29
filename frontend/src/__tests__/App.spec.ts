import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { esperarRota, montarNaRota } from './montar'
import App from '../App.vue'
import { CHAVE_TECLADO } from '../stores/teclado'

// Este teste confere a moldura (cabeçalho, tela da rota e rodapé). As telas que chamam a
// API têm os testes delas: aqui, a API nunca responde e a de treino vira um dublê (stub).
const stubs = { TreinoView: true }

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => new Promise<Response>(() => {})),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('monta a moldura: cabeçalho, conteúdo e rodapé', async () => {
    const { wrapper } = await montarNaRota(App, '/', { stubs })
    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.find('main').exists()).toBe(true)
    expect(wrapper.get('footer').text()).toContain('um produto SquadTech Founders')
  })

  it('no endereço / mostra a página inicial', async () => {
    const { wrapper } = await montarNaRota(App, '/', { stubs })
    expect(wrapper.get('main h1').text()).toContain('Aprenda a digitar com os dez dedos')
  })

  it('em /jornada mostra a Jornada, com o menu do app', async () => {
    const { wrapper } = await montarNaRota(App, '/jornada', { stubs })
    expect(wrapper.get('main h1').text()).toContain('Bora treinar hoje?')
    expect(wrapper.find('nav[aria-label="Menu principal"]').exists()).toBe(true)
  })

  it('em /entrar mostra a tela de entrar ou criar conta', async () => {
    const { wrapper } = await montarNaRota(App, '/entrar', { stubs })
    expect(wrapper.get('main h1').text()).toBe('Conta é opcional. Mas é bem útil.')
  })

  it('em /treino sai o cabeçalho do app: a tela traz o dela', async () => {
    localStorage.setItem(CHAVE_TECLADO, 'abnt2')
    const { wrapper } = await montarNaRota(App, '/treino', { stubs })
    expect(wrapper.find('header').exists()).toBe(false)
    expect(wrapper.find('footer').exists()).toBe(true)
  })

  it('troca de tela pelo menu, sem recarregar a página', async () => {
    const { wrapper, router } = await montarNaRota(App, '/jornada', { stubs })
    await wrapper.get('a[href="/missoes"]').trigger('click')
    // A tela nova é baixada sob demanda: espera a navegação terminar
    await esperarRota(router, 'missoes')
    expect(wrapper.get('main h1').text()).toBe('Missões fora do app')
  })
})

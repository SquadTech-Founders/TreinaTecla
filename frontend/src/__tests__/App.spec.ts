import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { esperarRota, montarNaRota } from './montar'
import App from '../App.vue'
import { CHAVE_TECLADO } from '../stores/teclado'

// Este teste confere a moldura (cabeçalho, tela da rota e rodapé). As telas que chamam a
// API têm os testes delas: aqui, a API nunca responde e a de treino vira um dublê (stub).
const stubs = { TreinoView: true }

enableAutoUnmount(afterEach)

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

describe('App sem o mouse (H30)', () => {
  it('o primeiro link da página pula o menu e leva ao conteúdo', async () => {
    const { wrapper } = await montarNaRota(App, '/jornada', { stubs, naPagina: true })
    const primeiro = wrapper.get<HTMLAnchorElement>('a, button')
    expect(primeiro.text()).toBe('Pular pro conteúdo')
    await primeiro.trigger('click')
    expect(document.activeElement).toBe(wrapper.get('main').element)
  })

  it('trocou de tela: o foco vai para o conteúdo, e o leitor de tela diz o nome dela', async () => {
    const { wrapper, router } = await montarNaRota(App, '/jornada', { stubs, naPagina: true })
    const anuncio = wrapper.get('[aria-live="polite"].so-leitor')
    expect(anuncio.text()).toBe('') // na primeira tela, o título da aba já basta
    expect(document.activeElement).toBe(document.body)

    const item = wrapper.get<HTMLAnchorElement>('nav a[href="/missoes"]')
    item.element.focus()
    await item.trigger('click')
    await esperarRota(router, 'missoes')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('main').element)
    expect(anuncio.text()).toBe('Missões')
  })

  it('a tela que escolhe onde pôr o foco fica com ele', async () => {
    const { wrapper, router } = await montarNaRota(App, '/jornada', { stubs, naPagina: true })
    await router.push('/checar-teclado')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('main .caixa').element)
  })
})

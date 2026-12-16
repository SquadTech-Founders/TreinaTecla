import { describe, expect, it, vi } from 'vitest'

import { montarNaRota } from './montar'
import App from '../App.vue'
import ListaModulos from '../components/ListaModulos.vue'
import { CHAVE_TECLADO } from '../stores/teclado'

// Este teste confere a moldura (cabeçalho, tela da rota e rodapé). A
// ListaModulos (que chama a API) vira um "dublê" vazio (stub); ela tem os testes dela.
const stubs = { ListaModulos: true, TreinoView: true }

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

  it('em /jornada mostra a lista de módulos, com o menu do app', async () => {
    const { wrapper } = await montarNaRota(App, '/jornada', { stubs })
    expect(wrapper.get('main h1').text()).toBe('Jornada')
    expect(wrapper.findComponent(ListaModulos).exists()).toBe(true)
    expect(wrapper.find('nav[aria-label="Menu principal"]').exists()).toBe(true)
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
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('missoes'))
    expect(wrapper.get('main h1').text()).toBe('Missões')
  })
})

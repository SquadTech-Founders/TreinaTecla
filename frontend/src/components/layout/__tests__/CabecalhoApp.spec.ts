import { describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import CabecalhoApp from '../CabecalhoApp.vue'

describe('CabecalhoApp', () => {
  it('sempre mostra o TreinaTecla, a SquadTech Founders e o botão de tema', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/')
    expect(wrapper.text()).toContain('TreinaTecla')
    expect(wrapper.text()).toContain('SquadTech Founders')
    expect(wrapper.text()).toContain('Tema claro')
  })

  it('na página inicial: sem menu e com o "Entrar"', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/')
    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.get('a[href="/entrar"]').text()).toBe('Entrar')
    expect(wrapper.get('a[href="/"]').text()).toContain('TreinaTecla')
  })

  it('nas outras telas públicas: sem menu e sem "Entrar"', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/sobre')
    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.find('a[href="/entrar"]').exists()).toBe(false)
  })

  it('nas telas do app: menu na ordem dos mockups, com a tela atual marcada', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/jogos')
    const menu = wrapper.get('nav[aria-label="Menu principal"]')
    expect(menu.findAll('a').map((link) => link.text())).toEqual([
      'Jornada',
      'Jogos',
      'Mapa de calor',
      'Progresso',
      'Missões',
    ])
    expect(menu.get('[aria-current="page"]').text()).toBe('Jogos')
  })

  it('nas telas do app: atalho para Configurações e logo levando pra Jornada', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/progresso')
    expect(wrapper.get('a[aria-label="Configurações e perfil"]').attributes('href')).toBe(
      '/configuracoes',
    )
    expect(wrapper.get('a[href="/jornada"]').text()).toContain('TreinaTecla')
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import { salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import { diaDoAluno } from '@/motor'
import { CTX } from '@/motor/__tests__/dados'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import CabecalhoApp from '../CabecalhoApp.vue'

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CabecalhoApp', () => {
  it('sempre mostra o TreinaTecla e o botão de tema', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/')
    expect(wrapper.text()).toContain('TreinaTecla')
    expect(wrapper.text()).toContain('Tema claro')
  })

  it('nas telas públicas: logo e nome da SquadTech Founders ao lado do logo', async () => {
    for (const caminho of ['/', '/entrar']) {
      const { wrapper } = await montarNaRota(CabecalhoApp, caminho)
      expect(wrapper.get('.squadtech').text()).toBe('SquadTech Founders')
      expect(wrapper.find('.squadtech img').exists()).toBe(true)
      expect(wrapper.find('.link-logo .assinatura').exists()).toBe(false)
    }
  })

  it('nas telas do app: só "SquadTech Founders" pequeno embaixo do nome', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/jornada')
    expect(wrapper.get('.link-logo .assinatura').text()).toBe('SquadTech Founders')
    expect(wrapper.find('.squadtech').exists()).toBe(false)
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('o selo do embalo (H36) só aparece nas telas do app, e só quando há embalo', async () => {
    const zerado = await montarNaRota(CabecalhoApp, '/jornada')
    expect(zerado.wrapper.find('.embalo').exists()).toBe(false)

    const sessao = { ...TESTE_REPROVADO, dia: diaDoAluno(CTX), duracaoMs: 300_000 }
    salvarProgresso({ sessoes: [sessao] })
    const jornada = await montarNaRota(CabecalhoApp, '/jornada')
    expect(jornada.wrapper.get('.embalo').text()).toBe('Embalo: 1 dia')
    const inicio = await montarNaRota(CabecalhoApp, '/')
    expect(inicio.wrapper.find('.embalo').exists()).toBe(false)
  })

  it('na página inicial: sem menu e com o "Entrar"', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/')
    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.get('a[href="/entrar"]').text()).toBe('Entrar')
    expect(wrapper.get('a[href="/"]').text()).toContain('TreinaTecla')
  })

  it('enquanto confere quem está logado, o "Entrar" não pisca na tela', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => new Promise<Response>(() => {})),
    )
    const { wrapper } = await montarNaRota(CabecalhoApp, '/')
    expect(wrapper.find('a[href="/entrar"]').exists()).toBe(true)
    void useContaStore().continuar()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('a[href="/entrar"]').exists()).toBe(false)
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

  it('nas telas do app: atalho para Configurações', async () => {
    const { wrapper } = await montarNaRota(CabecalhoApp, '/progresso')
    expect(wrapper.get('a[aria-label="Configurações e perfil"]').attributes('href')).toBe(
      '/configuracoes',
    )
  })

  it('o logo sempre volta para a página inicial, em qualquer tela', async () => {
    for (const caminho of ['/', '/jornada', '/progresso', '/sobre']) {
      const { wrapper } = await montarNaRota(CabecalhoApp, caminho)
      expect(wrapper.get('a.link-logo').attributes('href')).toBe('/')
    }
  })

  it('no onboarding: "Passo 1 de 2" na checagem e "Passo 2 de 2" no papo reto', async () => {
    const checagem = await montarNaRota(CabecalhoApp, '/papo-reto')
    expect(checagem.wrapper.get('.passos').text()).toBe('Passo 2 de 2')
    expect(checagem.wrapper.findAll('.barra.feita')).toHaveLength(2)

    const primeiro = await montarNaRota(CabecalhoApp, '/sobre')
    await primeiro.router.push('/checar-teclado')
    expect(primeiro.wrapper.get('.passos').text()).toBe('Passo 1 de 2')
    expect(primeiro.wrapper.findAll('.barra')).toHaveLength(2)
    expect(primeiro.wrapper.findAll('.barra.feita')).toHaveLength(1)
  })

  it('depois do onboarding, refazer a checagem não é passo', async () => {
    salvarProgresso({ comeco: { papoRetoVisto: true } })
    for (const caminho of ['/checar-teclado', '/papo-reto']) {
      const { wrapper } = await montarNaRota(CabecalhoApp, caminho)
      expect(wrapper.find('.passos').exists()).toBe(false)
    }
  })

  it('nas outras telas não há passos', async () => {
    for (const caminho of ['/', '/jornada']) {
      const { wrapper } = await montarNaRota(CabecalhoApp, caminho)
      expect(wrapper.find('.passos').exists()).toBe(false)
    }
  })
})

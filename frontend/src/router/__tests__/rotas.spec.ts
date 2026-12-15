import { describe, expect, it } from 'vitest'

import { createMemoryHistory } from 'vue-router'
import { criarRouter, rotas, tituloDaAba } from '..'

describe('rotas', () => {
  it('toda rota tem nome, título e área', () => {
    const incompletas = rotas
      .filter((rota) => !rota.name || !rota.meta?.titulo || !rota.meta?.area)
      .map((rota) => rota.path)
    expect(incompletas).toEqual([])
  })

  it('tem uma rota para cada tela do MVP', () => {
    expect(rotas.map((rota) => rota.path)).toEqual([
      '/',
      '/entrar',
      '/sobre',
      '/privacidade',
      '/jornada',
      '/jogos',
      '/mapa-de-calor',
      '/progresso',
      '/missoes',
      '/configuracoes',
      '/treino',
      '/:caminho(.*)*',
    ])
  })

  it('separa as telas do app (com menu) das públicas', () => {
    const daArea = (area: string) =>
      rotas.filter((rota) => rota.meta?.area === area).map((rota) => rota.name)
    expect(daArea('app')).toEqual([
      'jornada',
      'jogos',
      'mapa-de-calor',
      'progresso',
      'missoes',
      'configuracoes',
    ])
    expect(daArea('publica')).toEqual([
      'inicio',
      'entrar',
      'sobre',
      'privacidade',
      'nao-encontrada',
    ])
    // O treino traz o próprio cabeçalho
    expect(daArea('treino')).toEqual(['treino'])
  })

  it('endereço que não existe cai na página não encontrada', async () => {
    const router = criarRouter(createMemoryHistory())
    await router.push('/essa-pagina-nao-existe')
    expect(router.currentRoute.value.name).toBe('nao-encontrada')
  })

  it('troca o título da aba a cada tela', async () => {
    const router = criarRouter(createMemoryHistory())
    await router.push('/jogos')
    expect(document.title).toBe('Jogos · TreinaTecla')
    await router.push('/')
    expect(document.title).toBe(tituloDaAba('Aprenda a digitar com os dez dedos'))
  })
})

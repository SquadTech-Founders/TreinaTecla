import { beforeEach, describe, expect, it } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { useTecladoStore } from '@/stores/teclado'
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
      '/checar-teclado',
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
      'checar-teclado',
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

describe('checagem do teclado antes do primeiro treino', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('sem checagem, /treino desvia pra ela e lembra de onde a pessoa veio', async () => {
    const router = criarRouter(createMemoryHistory())
    await router.push('/treino')
    expect(router.currentRoute.value.fullPath).toBe('/checar-teclado?depois=treino')
  })

  it.each(['abnt2', 'outro'] as const)('depois da checagem (%s), o treino abre', async (layout) => {
    useTecladoStore().guardar(layout)
    const router = criarRouter(createMemoryHistory())
    await router.push('/treino')
    expect(router.currentRoute.value.name).toBe('treino')
  })

  it('as outras telas abrem sem checagem', async () => {
    const router = criarRouter(createMemoryHistory())
    await router.push('/jornada')
    expect(router.currentRoute.value.name).toBe('jornada')
  })
})

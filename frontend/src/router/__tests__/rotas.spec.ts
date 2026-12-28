import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { usarCelular } from '@/__tests__/aparelho'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { JOGOS } from '@/jogos/catalogo'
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
      '/terminar-conta',
      '/esqueci-senha',
      '/nova-senha',
      '/sobre',
      '/privacidade',
      '/checar-teclado',
      '/papo-reto',
      '/sem-teclado',
      '/jornada',
      '/jogos',
      '/mapa-de-calor',
      '/progresso',
      '/missoes',
      '/configuracoes',
      '/modulo-0',
      '/aula',
      '/treino',
      '/foco',
      '/recuperacao',
      '/teste',
      '/revisao',
      '/jogos/caca-letras',
      '/jogos/chuva-palavras',
      '/jogos/torre-precisao',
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
      'terminar-conta',
      'esqueci-senha',
      'nova-senha',
      'sobre',
      'privacidade',
      'checar-teclado',
      'papo-reto',
      'sem-teclado',
      'nao-encontrada',
    ])
    // A aula, o treino e o teste trazem o próprio cabeçalho
    expect(daArea('treino')).toEqual([
      'modulo-0',
      'aula',
      'treino',
      'foco',
      'recuperacao',
      'teste',
      'revisao',
      'caca-letras',
      'chuva-palavras',
      'torre-precisao',
    ])
  })

  it('só as telas que ainda não têm história pronta continuam em obra', () => {
    const emObra = rotas.find((rota) => rota.name === 'missoes')!.component
    expect(rotas.filter((rota) => rota.component === emObra).map((rota) => rota.name)).toEqual([
      'sobre',
      'privacidade',
      'missoes',
    ])
  })

  it('jogo pronto tem rota com o nome dele, e pede o teclado conferido', () => {
    for (const { id, nome } of JOGOS.filter((jogo) => jogo.modos.length > 0)) {
      const rota = rotas.find(({ name }) => name === id)
      expect(rota).toMatchObject({
        path: `/jogos/${id}`,
        props: { id },
        meta: { titulo: nome, area: 'treino', precisaTeclado: 'conferido' },
      })
    }
  })

  it('sem checagem, o jogo desvia pra ela e volta pro mesmo jogo', async () => {
    localStorage.clear()
    setActivePinia(createPinia())
    const router = criarRouter(createMemoryHistory())
    await router.push('/jogos/caca-letras')
    expect(router.currentRoute.value.fullPath).toBe('/checar-teclado?depois=caca-letras')
    expect(router.hasRoute('caca-letras')).toBe(true)
  })

  it('o onboarding tem dois passos: a checagem do teclado e o papo reto', () => {
    const passos = rotas
      .filter((rota) => rota.meta?.passo)
      .map((rota) => [rota.name, rota.meta?.passo])
    expect(passos).toEqual([
      ['checar-teclado', 1],
      ['papo-reto', 2],
    ])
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

  it.each(['treino', 'modulo-0', 'aula', 'teste', 'revisao'])(
    'sem checagem, /%s desvia pra ela e lembra de onde a pessoa veio',
    async (nome) => {
      const router = criarRouter(createMemoryHistory())
      await router.push(`/${nome}`)
      expect(router.currentRoute.value.fullPath).toBe(`/checar-teclado?depois=${nome}`)
    },
  )

  it.each(['abnt2', 'outro'] as const)(
    'depois da checagem (%s), o treino e o Módulo 0 abrem',
    async (layout) => {
      useTecladoStore().guardar(layout)
      const router = criarRouter(createMemoryHistory())
      await router.push('/treino')
      expect(router.currentRoute.value.name).toBe('treino')
      await router.push('/modulo-0')
      expect(router.currentRoute.value.name).toBe('modulo-0')
    },
  )

  it('as outras telas abrem sem checagem, o papo reto também', async () => {
    const router = criarRouter(createMemoryHistory())
    await router.push('/jornada')
    expect(router.currentRoute.value.name).toBe('jornada')
    await router.push('/papo-reto')
    expect(router.currentRoute.value.name).toBe('papo-reto')
  })
})

// Critério de aceite da H09: em celular, aparece o aviso e o treino não abre
describe('sem teclado físico (celular e tablet)', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    usarCelular()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function abrir(endereco: string) {
    const router = criarRouter(createMemoryHistory())
    await router.push(endereco)
    return router.currentRoute.value.fullPath
  }

  it.each(['checar-teclado', 'modulo-0', 'aula', 'treino', 'teste', 'revisao'])(
    '%s não abre: aparece o aviso, que lembra de onde a pessoa veio',
    async (nome) => {
      expect(await abrir(`/${nome}`)).toBe(`/sem-teclado?depois=${nome}`)
    },
  )

  it('o resto do app continua abrindo', async () => {
    const livres = rotas.filter((rota) => !rota.meta?.precisaTeclado && !rota.path.includes(':'))
    expect(livres.length).toBeGreaterThan(8)
    for (const { path } of livres) expect(await abrir(path)).toBe(path)
  })

  it('apertou uma tecla de verdade: segue pra checagem do layout', async () => {
    useTecladoStore().marcarTeclaFisica()
    expect(await abrir('/treino')).toBe('/checar-teclado?depois=treino')
  })

  it('quem já fez a checagem tem teclado: o aviso não volta', async () => {
    useTecladoStore().guardar('abnt2')
    setActivePinia(createPinia()) // outro dia, no mesmo navegador
    expect(await abrir('/treino')).toBe('/treino')
  })
})

describe('o endereço do aviso aberto num computador', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it.each([
    ['/sem-teclado?depois=checar-teclado', '/checar-teclado'],
    ['/sem-teclado?depois=treino', '/checar-teclado?depois=treino'],
    ['/sem-teclado', '/'],
    ['/sem-teclado?depois=sem-teclado', '/'],
    ['/sem-teclado?depois=//outro-site.com', '/'],
  ])('%s segue em frente: %s', async (endereco, destino) => {
    const router = criarRouter(createMemoryHistory())
    await router.push(endereco)
    expect(router.currentRoute.value.fullPath).toBe(destino)
  })
})

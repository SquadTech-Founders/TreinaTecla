// Rotas do app: uma por tela do MVP (doc 01, seção 18).
//
// As telas que ainda não têm história pronta apontam para a EmConstrucaoView.
// Quando a história de uma tela chegar, é só trocar o "component" da rota dela.
import { createRouter, createWebHistory, type RouteRecordRaw, type RouterHistory } from 'vue-router'

import InicioView from '@/views/InicioView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Nome da tela. Vai no título da aba: "Jornada · TreinaTecla". */
    titulo: string
    /**
     * 'app': cabeçalho com o menu principal. 'publica': cabeçalho simples.
     * 'treino': a tela traz o próprio cabeçalho, sem menu para não distrair.
     */
    area: 'app' | 'publica' | 'treino'
  }
}

// As outras telas só são baixadas quando a pessoa abre a rota (carregamento sob demanda)
const JornadaView = () => import('@/views/JornadaView.vue')
const TreinoView = () => import('@/views/TreinoView.vue')
const EmConstrucaoView = () => import('@/views/EmConstrucaoView.vue')
const NaoEncontradaView = () => import('@/views/NaoEncontradaView.vue')

export const rotas: RouteRecordRaw[] = [
  // Públicas
  {
    path: '/',
    name: 'inicio',
    component: InicioView,
    meta: { titulo: 'Aprenda a digitar com os dez dedos', area: 'publica' },
  },
  {
    path: '/entrar',
    name: 'entrar',
    component: EmConstrucaoView,
    meta: { titulo: 'Entrar', area: 'publica' },
  },
  {
    path: '/sobre',
    name: 'sobre',
    component: EmConstrucaoView,
    meta: { titulo: 'Sobre', area: 'publica' },
  },
  {
    path: '/privacidade',
    name: 'privacidade',
    component: EmConstrucaoView,
    meta: { titulo: 'Privacidade', area: 'publica' },
  },

  // App (com o menu principal)
  {
    path: '/jornada',
    name: 'jornada',
    component: JornadaView,
    meta: { titulo: 'Jornada', area: 'app' },
  },
  {
    path: '/jogos',
    name: 'jogos',
    component: EmConstrucaoView,
    meta: { titulo: 'Jogos', area: 'app' },
  },
  {
    path: '/mapa-de-calor',
    name: 'mapa-de-calor',
    component: EmConstrucaoView,
    meta: { titulo: 'Mapa de calor', area: 'app' },
  },
  {
    path: '/progresso',
    name: 'progresso',
    component: EmConstrucaoView,
    meta: { titulo: 'Progresso', area: 'app' },
  },
  {
    path: '/missoes',
    name: 'missoes',
    component: EmConstrucaoView,
    meta: { titulo: 'Missões', area: 'app' },
  },
  {
    path: '/configuracoes',
    name: 'configuracoes',
    component: EmConstrucaoView,
    meta: { titulo: 'Configurações', area: 'app' },
  },

  // Treino
  {
    path: '/treino',
    name: 'treino',
    component: TreinoView,
    meta: { titulo: 'Treino', area: 'treino' },
  },

  // Qualquer outro endereço
  {
    path: '/:caminho(.*)*',
    name: 'nao-encontrada',
    component: NaoEncontradaView,
    meta: { titulo: 'Página não encontrada', area: 'publica' },
  },
]

/** Texto da aba do navegador para uma tela. */
export function tituloDaAba(titulo: string): string {
  return `${titulo} · TreinaTecla`
}

/**
 * Cria o roteador. O app usa o histórico do navegador (endereços limpos, como
 * /jornada); os testes passam um histórico em memória.
 */
export function criarRouter(historico: RouterHistory = createWebHistory(import.meta.env.BASE_URL)) {
  const router = createRouter({
    history: historico,
    routes: rotas,
    // Tela nova sempre começa do topo
    scrollBehavior: () => ({ top: 0 }),
  })

  router.afterEach((destino) => {
    document.title = tituloDaAba(destino.meta.titulo)
  })

  return router
}

export default criarRouter()

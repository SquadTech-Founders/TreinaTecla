// Rotas do app: uma por tela do MVP (doc 01, seção 18).
//
// As telas que ainda não têm história pronta apontam para a EmConstrucaoView.
// Quando a história de uma tela chegar, é só trocar o "component" da rota dela.
import { createRouter, createWebHistory, type RouteRecordRaw, type RouterHistory } from 'vue-router'

import { useTecladoStore } from '@/stores/teclado'
import InicioView from '@/views/InicioView.vue'
import { rotaDepois } from './depois'

declare module 'vue-router' {
  interface RouteMeta {
    /** Nome da tela. Vai no título da aba: "Jornada · TreinaTecla". */
    titulo: string
    /**
     * 'app': cabeçalho com o menu principal. 'publica': cabeçalho simples.
     * 'treino': aula, treino, foco, recuperação, teste, revisão e jogos. A tela traz o próprio cabeçalho, sem menu para não distrair.
     */
    area: 'app' | 'publica' | 'treino'
    /**
     * Passo do onboarding: 1 = checagem do teclado, 2 = papo reto. O cabeçalho mostra
     * "Passo 1 de 2" só enquanto o onboarding não terminou.
     */
    passo?: 1 | 2
    /**
     * 'fisico': só abre com um teclado de verdade; no celular, desvia para o aviso.
     * 'conferido': além disso, só abre depois da checagem do layout.
     */
    precisaTeclado?: 'fisico' | 'conferido'
  }
}

// As outras telas só são baixadas quando a pessoa abre a rota (carregamento sob demanda)
const JornadaView = () => import('@/views/JornadaView.vue')
const ChecarTecladoView = () => import('@/views/ChecarTecladoView.vue')
const PapoRetoView = () => import('@/views/PapoRetoView.vue')
const EntrarView = () => import('@/views/EntrarView.vue')
const TerminarContaView = () => import('@/views/TerminarContaView.vue')
const EsqueciSenhaView = () => import('@/views/EsqueciSenhaView.vue')
const NovaSenhaView = () => import('@/views/NovaSenhaView.vue')
const SemTecladoView = () => import('@/views/SemTecladoView.vue')
const Modulo0View = () => import('@/views/Modulo0View.vue')
const AulaView = () => import('@/views/AulaView.vue')
const FocoView = () => import('@/views/FocoView.vue')
const TreinoView = () => import('@/views/TreinoView.vue')
const RecuperacaoView = () => import('@/views/RecuperacaoView.vue')
const TesteView = () => import('@/views/TesteView.vue')
const RevisaoView = () => import('@/views/RevisaoView.vue')
const ConfiguracoesView = () => import('@/views/ConfiguracoesView.vue')
const MapaCalorView = () => import('@/views/MapaCalorView.vue')
const ProgressoView = () => import('@/views/ProgressoView.vue')
const MissoesView = () => import('@/views/MissoesView.vue')
const JogosView = () => import('@/views/JogosView.vue')
const JogoView = () => import('@/views/JogoView.vue')
const PrivacidadeView = () => import('@/views/PrivacidadeView.vue')
const TermosView = () => import('@/views/TermosView.vue')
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
    component: EntrarView,
    meta: { titulo: 'Entrar', area: 'publica' },
  },
  {
    // O link do e-mail abre aqui. O backend monta esse endereço (CadastroService): mudou aqui, muda lá
    path: '/terminar-conta',
    name: 'terminar-conta',
    component: TerminarContaView,
    meta: { titulo: 'Terminar minha conta', area: 'publica' },
  },
  {
    path: '/esqueci-senha',
    name: 'esqueci-senha',
    component: EsqueciSenhaView,
    meta: { titulo: 'Esqueci minha senha', area: 'publica' },
  },
  {
    // O link do e-mail abre aqui. O backend monta esse endereço (SenhaService): mudou aqui, muda lá
    path: '/nova-senha',
    name: 'nova-senha',
    component: NovaSenhaView,
    meta: { titulo: 'Criar a senha nova', area: 'publica' },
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
    component: PrivacidadeView,
    meta: { titulo: 'Privacidade', area: 'publica' },
  },
  {
    path: '/termos',
    name: 'termos',
    component: TermosView,
    meta: { titulo: 'Termos de uso', area: 'publica' },
  },
  {
    path: '/checar-teclado',
    name: 'checar-teclado',
    component: ChecarTecladoView,
    meta: { titulo: 'Checagem do teclado', area: 'publica', precisaTeclado: 'fisico', passo: 1 },
  },
  {
    path: '/papo-reto',
    name: 'papo-reto',
    component: PapoRetoView,
    meta: { titulo: 'Papo reto antes de começar', area: 'publica', passo: 2 },
  },
  {
    path: '/sem-teclado',
    name: 'sem-teclado',
    component: SemTecladoView,
    meta: { titulo: 'Cadê o teclado?', area: 'publica' },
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
    component: JogosView,
    meta: { titulo: 'Jogos', area: 'app' },
  },
  {
    path: '/mapa-de-calor',
    name: 'mapa-de-calor',
    component: MapaCalorView,
    meta: { titulo: 'Mapa de calor', area: 'app' },
  },
  {
    path: '/progresso',
    name: 'progresso',
    component: ProgressoView,
    meta: { titulo: 'Progresso', area: 'app' },
  },
  {
    path: '/missoes',
    name: 'missoes',
    component: MissoesView,
    meta: { titulo: 'Missões', area: 'app' },
  },
  {
    path: '/configuracoes',
    name: 'configuracoes',
    component: ConfiguracoesView,
    meta: { titulo: 'Configurações', area: 'app' },
  },

  // Aula, treino, recuperação, teste e revisão. Sem a aula do módulo feita, o treino e o teste
  // mandam para ela; sem tecla fraca, a recuperação manda para o treino; sem revisão vencida, a
  // revisão manda para a Jornada; sem uma tecla já ensinada, o foco manda para o mapa de calor
  {
    path: '/modulo-0',
    name: 'modulo-0',
    component: Modulo0View,
    meta: { titulo: 'Módulo 0', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/aula',
    name: 'aula',
    component: AulaView,
    meta: { titulo: 'Aula', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/treino',
    name: 'treino',
    component: TreinoView,
    meta: { titulo: 'Treino', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/foco',
    name: 'foco',
    component: FocoView,
    meta: { titulo: 'Treino de uma tecla', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/recuperacao',
    name: 'recuperacao',
    component: RecuperacaoView,
    meta: { titulo: 'Recuperação', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/teste',
    name: 'teste',
    component: TesteView,
    meta: { titulo: 'Teste', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/revisao',
    name: 'revisao',
    component: RevisaoView,
    meta: { titulo: 'Revisão', area: 'treino', precisaTeclado: 'conferido' },
  },

  // Um endereço por jogo, com o nome igual ao id dele (src/jogos/tipos.ts). Não é /jogos/:id porque o
  // "depois" da checagem do teclado guarda só o nome da rota
  {
    path: '/jogos/caca-letras',
    name: 'caca-letras',
    component: JogoView,
    props: { id: 'caca-letras' },
    meta: { titulo: 'Caça às letras', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/jogos/chuva-palavras',
    name: 'chuva-palavras',
    component: JogoView,
    props: { id: 'chuva-palavras' },
    meta: { titulo: 'Chuva de palavras', area: 'treino', precisaTeclado: 'conferido' },
  },
  {
    path: '/jogos/torre-precisao',
    name: 'torre-precisao',
    component: JogoView,
    props: { id: 'torre-precisao' },
    meta: { titulo: 'Torre de precisão', area: 'treino', precisaTeclado: 'conferido' },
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

  // O treino só abre com teclado físico (H09) e depois da checagem do layout, que acontece
  // uma vez só (H07). O "depois" guarda a tela pedida, para devolver a pessoa no lugar certo.
  router.beforeEach((destino) => {
    const { precisaTeclado } = destino.meta
    const noAviso = destino.name === 'sem-teclado'
    if (!precisaTeclado && !noAviso) return true

    const teclado = useTecladoStore()
    if (!teclado.temTecladoFisico()) {
      return noAviso || { name: 'sem-teclado', query: { depois: String(destino.name) } }
    }
    // O endereço do aviso aberto num computador: aqui tem teclado, então segue em frente
    if (noAviso) return { name: rotaDepois(router, destino, 'inicio') }

    if (precisaTeclado === 'fisico' || teclado.layout) return true
    return { name: 'checar-teclado', query: { depois: String(destino.name) } }
  })

  router.afterEach((destino) => {
    document.title = tituloDaAba(destino.meta.titulo)
  })

  return router
}

export default criarRouter()

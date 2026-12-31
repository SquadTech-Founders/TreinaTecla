// Identidade visual primeiro (variáveis e fontes), depois os estilos globais
import './assets/identidade.css'
import './assets/base.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAcessibilidadeStore } from './stores/acessibilidade'
import { useContaStore } from './stores/conta'
import { useEnvioStore } from './stores/envio'
import { useTemaStore } from './stores/tema'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Liga o tema e as opções de Acessibilidade salvos (ou o padrão) antes de a tela aparecer
useTemaStore(pinia)
useAcessibilidadeStore(pinia)

// Quem já tinha entrado continua logado. Não espera a resposta: o app abre na hora
void useContaStore(pinia).continuar()

// Daqui em diante, o que mudar no progresso de quem tem conta sobe sozinho
useEnvioStore(pinia)

// Espera a primeira tela carregar: assim o cabeçalho certo (público, app ou treino)
// já aparece de cara, sem piscar outro antes
router.isReady().then(() => app.mount('#app'))

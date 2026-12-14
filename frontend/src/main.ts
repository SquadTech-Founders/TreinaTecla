// Identidade visual primeiro (variáveis e fontes), depois os estilos globais
import './assets/identidade.css'
import './assets/base.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useTemaStore } from './stores/tema'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Liga o tema salvo (ou o padrão) antes de a tela aparecer
useTemaStore(pinia)

app.mount('#app')

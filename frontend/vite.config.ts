import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // Desenvolvimento (npm run dev): tudo o que começa com /api é repassado
  // para o backend (Spring Boot na 8080). O navegador só conversa com o Vite
  // (5173), então não precisa liberar CORS no backend.
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})

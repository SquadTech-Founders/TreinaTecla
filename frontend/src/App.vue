<script setup lang="ts">
// Moldura de todas as telas: cabeçalho, a tela da rota atual e o rodapé.
// A tela de treino é a exceção: ela traz o próprio cabeçalho (CabecalhoTreino).
import { RouterView, useRoute } from 'vue-router'

import CabecalhoApp from '@/components/layout/CabecalhoApp.vue'
import RodapeApp from '@/components/layout/RodapeApp.vue'

const route = useRoute()
</script>

<template>
  <div class="pagina">
    <CabecalhoApp v-if="route.meta.area !== 'treino'" />
    <main class="conteudo">
      <RouterView />
    </main>
    <RodapeApp />
  </div>
</template>

<style scoped>
/* O rodapé fica no pé da janela mesmo quando a tela tem pouco conteúdo */
.pagina {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.conteudo {
  flex: 1;
}
</style>

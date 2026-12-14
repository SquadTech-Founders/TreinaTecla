<script setup lang="ts">
// Tela provisória para as rotas que ainda não têm história pronta. O nome da
// tela vem da rota (meta.titulo). Quando a história chegar, a rota passa a
// apontar para a tela de verdade e esta deixa de aparecer ali.
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  aviso: 'Essa tela ainda tá em obra \u{1F6A7}',
  explicacao: 'Ela chega numa das próximas versões do TreinaTecla.',
  irParaJornada: 'Ver os módulos do curso',
  voltarAoInicio: 'Voltar pro início',
}

const route = useRoute()

// Nas telas do app, o caminho de volta é a Jornada; nas públicas, o Início
const telaDoApp = computed(() => route.meta.area === 'app')
</script>

<template>
  <div class="em-construcao">
    <h1>{{ route.meta.titulo }}</h1>
    <CaixaAviso :titulo="TEXTOS.aviso">
      <template #icone>
        <!-- Cone de obra -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 3 5.5 20h13z" />
          <path d="M8.6 12h6.8M7.4 15.8h9.2" />
          <path d="M3 20h18" />
        </svg>
      </template>
      {{ TEXTOS.explicacao }}
      <template #acoes>
        <BotaoAcao v-if="telaDoApp" :to="{ name: 'jornada' }">{{ TEXTOS.irParaJornada }}</BotaoAcao>
        <BotaoAcao v-else :to="{ name: 'inicio' }">{{ TEXTOS.voltarAoInicio }}</BotaoAcao>
      </template>
    </CaixaAviso>
  </div>
</template>

<style scoped>
.em-construcao {
  max-width: 760px;
  margin: 0 auto;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

h1 {
  margin: 0;
  font-size: 34px;
}
</style>

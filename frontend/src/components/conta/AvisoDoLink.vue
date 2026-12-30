<script setup lang="ts">
// O link do e-mail não vale mais, ou a API não respondeu na hora de conferir.
import type { RouteLocationRaw } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'

defineProps<{
  situacao: 'nao-vale' | 'sem-resposta'
  motivo: string
  /** Onde a pessoa pede outro link. */
  pedirOutro: RouteLocationRaw
}>()

const emit = defineEmits<{ tentar: [] }>()

const TEXTOS = {
  naoVale: 'Esse link não vale mais',
  pedirOutro: 'Pedir outro link',
}
</script>

<template>
  <div class="aviso">
    <AvisoApi v-if="situacao === 'sem-resposta'" tag-titulo="h1" @tentar="emit('tentar')" />
    <CaixaAviso v-else :titulo="TEXTOS.naoVale" tag-titulo="h1" role="alert">
      <template #icone>
        <!-- Relógio -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </template>
      {{ motivo }}
      <template #acoes>
        <BotaoAcao :to="pedirOutro">{{ TEXTOS.pedirOutro }}</BotaoAcao>
        <slot />
      </template>
    </CaixaAviso>
  </div>
</template>

<style scoped>
.aviso {
  max-width: 760px;
  margin: 0 auto;
  padding: 56px 20px;
}
</style>

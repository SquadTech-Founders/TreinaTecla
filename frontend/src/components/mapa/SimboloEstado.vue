<script setup lang="ts">
// O símbolo de cada estado do mapa de calor (DEC-295). Enche conforme a tecla melhora, vira um
// certo quando ela passa nas revisões e uma seta para baixo quando ela cai. Assim o mapa não
// depende só da cor. Quem usa diz o estado por escrito para o leitor de tela.
import type { EstadoTecla } from '@/motor'

defineProps<{ estado: EstadoTecla }>()
</script>

<template>
  <svg
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    aria-hidden="true"
    :data-estado="estado"
  >
    <path
      v-if="estado === 'consolidada'"
      d="M1.8 6.4l2.9 3 5.5-6.6"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      v-else-if="estado === 'recuperacao'"
      d="M6 1.5v8.6M2.4 6.6L6 10.2l3.6-3.6"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <template v-else>
      <circle cx="6" cy="6" r="4.4" />
      <path
        v-if="estado === 'desenvolvimento'"
        d="M6 1.6a4.4 4.4 0 0 1 0 8.8z"
        fill="currentColor"
      />
      <circle v-else-if="estado === 'estavel'" cx="6" cy="6" r="4.4" fill="currentColor" />
    </template>
  </svg>
</template>

<style scoped>
svg {
  flex-shrink: 0;
  width: 12px;
  height: 12px;
}
</style>

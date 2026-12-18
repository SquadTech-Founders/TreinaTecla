<script setup lang="ts">
// Botão que troca entre o tema escuro e o claro. Como nos mockups, o texto diz
// para qual tema ele vai: no escuro aparece "Tema claro", e vice-versa.
import { computed } from 'vue'

import { useTemaStore } from '@/stores/tema'

const temaStore = useTemaStore()

const rotulo = computed(() => (temaStore.tema === 'escuro' ? 'Tema claro' : 'Tema escuro'))
</script>

<template>
  <button type="button" class="botao-tema" @click="temaStore.alternar()">
    <!-- Lua -->
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
    <span class="rotulo">{{ rotulo }}</span>
  </button>
</template>

<style scoped>
.botao-tema {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 6px 14px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
  background: var(--painel2);
  color: var(--texto);
  font-family: var(--fonte-texto);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.botao-tema:hover {
  border-color: var(--roxo-borda);
}

svg {
  width: 18px;
  height: 18px;
}

/* Celular: só o desenho da lua. O texto some da tela, mas o leitor de tela continua lendo */
@media (max-width: 640px) {
  .botao-tema {
    justify-content: center;
    width: 44px;
    padding: 0;
  }

  .rotulo {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>

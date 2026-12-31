<script setup lang="ts">
// Dedo mestre: qual par de dedos ou qual mão treinar nesta rodada.
import { ALVOS_DO_DEDO_MESTRE, type AlvoDoDedoMestre } from '@/curso/formatosDeTreino'

defineProps<{
  /** A rodada já começou: trocar agora jogaria fora o que foi digitado. */
  travado: boolean
}>()

const alvo = defineModel<AlvoDoDedoMestre>({ required: true })
</script>

<template>
  <!-- mousedown.prevent: o clique não tira o foco da área de treino (nem pausa) -->
  <div class="alvos" role="group" aria-label="Escolher dedo ou mão" @mousedown.prevent>
    <button
      v-for="{ valor, texto } in ALVOS_DO_DEDO_MESTRE"
      :key="valor"
      type="button"
      :aria-pressed="valor === alvo"
      :disabled="travado && valor !== alvo"
      @click="alvo = valor"
    >
      {{ texto }}
    </button>
  </div>
</template>

<style scoped>
.alvos {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

button {
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--borda);
  border-radius: 12px;
  background: var(--painel);
  color: var(--texto);
  font-family: var(--fonte-texto);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

button:hover:enabled {
  border-color: var(--roxo-borda);
}

button[aria-pressed='true'] {
  border-color: var(--roxo);
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>

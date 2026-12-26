<script setup lang="ts">
// Os sons do treino: o de tecla, o de erro e o volume dos dois. Ligou ou mexeu no volume, toca uma
// amostra na hora.
import { computed } from 'vue'

import { useSomStore } from '@/stores/som'

const TEXTOS = {
  tecla: 'Barulhinho de tecla',
  erro: 'Som quando erra',
  volume: 'Volume',
}

const som = useSomStore()
const mudo = computed(() => !som.escolha.tecla && !som.escolha.erro)

function ligar(barulho: 'tecla' | 'erro', evento: Event) {
  const ligado = (evento.target as HTMLInputElement).checked
  som.mudar({ [barulho]: ligado })
  if (ligado) som.amostra(barulho)
}

function mudarVolume(evento: Event) {
  som.mudar({ volume: Number((evento.target as HTMLInputElement).value) })
}
</script>

<template>
  <label v-for="barulho in ['tecla', 'erro'] as const" :key="barulho" class="linha">
    {{ TEXTOS[barulho] }}
    <input
      type="checkbox"
      :name="barulho"
      :checked="som.escolha[barulho]"
      @change="ligar(barulho, $event)"
    />
  </label>
  <!-- input: enquanto arrasta. change: quando solta, e aí toca a amostra -->
  <label class="volume" :class="{ mudo }">
    {{ TEXTOS.volume }}
    <input
      type="range"
      name="volume"
      min="0"
      max="100"
      step="5"
      :value="som.escolha.volume"
      :disabled="mudo"
      :aria-valuetext="`${som.escolha.volume}%`"
      @input="mudarVolume"
      @change="som.amostra(som.escolha.tecla ? 'tecla' : 'erro')"
    />
  </label>
</template>

<style scoped>
.linha {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  font-size: 15px;
  cursor: pointer;
}

.volume {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 15px;
}

.volume.mudo {
  color: var(--texto2);
}

input {
  margin: 0;
  accent-color: var(--roxo);
}

input[type='checkbox'] {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
}

input[type='range'] {
  width: 100%;
  height: 28px;
}
</style>

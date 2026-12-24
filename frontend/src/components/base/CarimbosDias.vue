<script setup lang="ts">
// Uma fila de carimbos: os dias que o módulo pede (na Jornada e no resultado do teste) ou os
// degraus da escada de revisões. Diz o que já foi ganho e quando dá para ganhar o próximo.
import type { Carimbo } from '@/curso/dias'

withDefaults(defineProps<{ carimbos: readonly Carimbo[]; rotulo?: string }>(), {
  rotulo: 'Dias com teste aprovado',
})
</script>

<template>
  <ol class="carimbos" :aria-label="rotulo">
    <li
      v-for="carimbo in carimbos"
      :key="carimbo.titulo"
      :class="{ feito: carimbo.feito, atual: carimbo.atual }"
    >
      <strong>
        <svg
          v-if="carimbo.feito"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          aria-hidden="true"
        >
          <path d="M5 12l5 5 9-10" />
        </svg>
        {{ carimbo.titulo }}<span class="so-leitor">: </span>
      </strong>
      <span
        >{{ carimbo.quando ?? 'feito'
        }}<span v-if="carimbo.feito && carimbo.quando" class="so-leitor">, feito</span></span
      >
    </li>
  </ol>
</template>

<style scoped>
.carimbos {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 92px;
  padding: 10px 14px;
  border: 2px dashed var(--borda);
  border-radius: var(--raio-m);
  background: var(--painel);
  color: var(--texto2);
  font-size: 13px;
}

strong {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--texto);
  font-family: var(--fonte-titulo);
  font-size: 16px;
}

.feito {
  border: 2px solid var(--sucesso);
  background: var(--sucesso-fundo);
}

.atual {
  border: 2px solid var(--roxo);
}

.feito strong {
  color: var(--sucesso);
}

svg {
  width: 16px;
  height: 16px;
}
</style>

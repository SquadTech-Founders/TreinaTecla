<script setup lang="ts">
// Os dias que o módulo pede, um carimbo por dia: a data de cada dia aprovado e quando dá para
// ganhar o próximo. Aparece na Jornada e no resultado do teste, nos módulos com mais de um dia.
import type { Carimbo } from '@/curso/dias'

defineProps<{ carimbos: readonly Carimbo[] }>()
</script>

<template>
  <ol class="carimbos" aria-label="Dias com teste aprovado">
    <li v-for="carimbo in carimbos" :key="carimbo.numero" :class="{ feito: carimbo.feito }">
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
        Dia {{ carimbo.numero }}<span class="so-leitor">: </span>
      </strong>
      <span>{{ carimbo.quando }}<span v-if="carimbo.feito" class="so-leitor">, feito</span></span>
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

.feito strong {
  color: var(--sucesso);
}

svg {
  width: 16px;
  height: 16px;
}
</style>

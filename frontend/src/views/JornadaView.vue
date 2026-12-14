<script setup lang="ts">
// Jornada provisória: por enquanto, só a lista de módulos vinda da API (H02b).
// A Jornada de verdade, com o progresso do aluno e as revisões, chega na H12.
import ListaModulos from '@/components/ListaModulos.vue'
</script>

<template>
  <div class="jornada">
    <div class="titulo">
      <h1>Jornada</h1>
      <p>
        Por enquanto, a Jornada mostra só os módulos do curso. O seu progresso aparece aqui quando o
        treino ficar pronto.
      </p>
    </div>
    <ListaModulos />
  </div>
</template>

<style scoped>
.jornada {
  max-width: 760px;
  margin: 0 auto;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.titulo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

h1 {
  margin: 0;
  font-size: 34px;
}

.titulo p {
  margin: 0;
  color: var(--texto2);
  font-size: 16px;
  line-height: 1.5;
}
</style>

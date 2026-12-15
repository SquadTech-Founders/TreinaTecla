<script setup lang="ts">
// Jornada provisória: a lista de módulos vinda da API (H02b) e o atalho para
// experimentar o treino (H06).
// A Jornada de verdade, com o progresso do aluno e as revisões, chega na H12.
import ListaModulos from '@/components/ListaModulos.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
</script>

<template>
  <div class="jornada">
    <div class="titulo">
      <h1>Jornada</h1>
      <p>
        Por enquanto, a Jornada mostra só os módulos do curso. O seu progresso aparece aqui nas
        próximas versões, mas o treino do Módulo 1 já dá pra experimentar.
      </p>
    </div>
    <BotaoAcao :to="{ name: 'treino' }" class="treinar">Experimentar o treino</BotaoAcao>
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

/* O botão do tamanho do texto, não da largura toda */
.treinar {
  align-self: flex-start;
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

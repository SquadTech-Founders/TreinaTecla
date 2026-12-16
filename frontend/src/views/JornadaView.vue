<script setup lang="ts">
// Jornada provisória: a lista de módulos vinda da API (H02b) e o atalho para
// experimentar o treino (H06).
// A Jornada de verdade, com o progresso do aluno e as revisões, chega na H12.
import ListaModulos from '@/components/ListaModulos.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import { useTecladoStore } from '@/stores/teclado'

const teclado = useTecladoStore()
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
    <!-- Quem seguiu sem ABNT2 continua sabendo disso, e tem como refazer a checagem -->
    <CaixaAviso v-if="teclado.layout === 'outro'" titulo="Seu teclado ainda não tá em ABNT2">
      <template #icone>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <path d="M6 10h1M10 10h1M14 10h1M17 10h1M7 14h10" stroke-linecap="round" />
        </svg>
      </template>
      O Módulo 1 funciona assim mesmo, mas o Ç entra no Módulo 2.
      <template #acoes>
        <BotaoAcao :to="{ name: 'checar-teclado' }" variante="secundario">
          Refazer a checagem
        </BotaoAcao>
      </template>
    </CaixaAviso>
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

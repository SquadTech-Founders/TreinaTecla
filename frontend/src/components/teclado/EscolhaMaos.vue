<script setup lang="ts">
// Onde mostrar as mãos: do lado da dica, em cima ou embaixo do teclado. Quem escolhe é
// o aluno. Fica na tela de treino até existir a de Configurações.
import { useMaosStore, type PosicaoMaos } from '@/stores/maos'

const maos = useMaosStore()

const OPCOES: readonly { posicao: PosicaoMaos; texto: string }[] = [
  { posicao: 'lado', texto: 'do lado' },
  { posicao: 'cima', texto: 'em cima' },
  { posicao: 'baixo', texto: 'embaixo' },
]
</script>

<template>
  <!-- mousedown.prevent: o clique não tira o foco da área de treino (nem pausa) -->
  <div class="escolha" role="group" aria-label="Onde mostrar as mãos" @mousedown.prevent>
    <span aria-hidden="true">Mãos:</span>
    <button
      v-for="{ posicao, texto } in OPCOES"
      :key="posicao"
      type="button"
      :aria-pressed="maos.posicao === posicao"
      @click="maos.escolher(posicao)"
    >
      {{ texto }}
    </button>
  </div>
</template>

<style scoped>
.escolha {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px 4px 2px 12px;
  border-radius: 20px;
  background: var(--painel2);
  color: var(--texto2);
  font-weight: 700;
}

button {
  min-height: 24px;
  padding: 0 10px;
  border: 0;
  border-radius: 20px;
  background: transparent;
  color: var(--texto2);
  font: inherit;
  cursor: pointer;
}

button:hover {
  color: var(--texto);
}

button[aria-pressed='true'] {
  background: var(--roxo-fundo);
  color: var(--roxo);
}
</style>

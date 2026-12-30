<script setup lang="ts">
// As opções de Acessibilidade. Cada uma vale na hora, no app inteiro.
import { useId } from 'vue'

import { useAcessibilidadeStore, type OpcaoAcessibilidade } from '@/stores/acessibilidade'

const OPCOES: readonly { opcao: OpcaoAcessibilidade; texto: string; dica: string }[] = [
  {
    opcao: 'menosAnimacao',
    texto: 'Reduzir animações',
    dica: 'Sem tremida, confete nem deslize. Até você escolher, segue o seu sistema.',
  },
  {
    opcao: 'contrasteAlto',
    texto: 'Contraste alto',
    dica: 'Cores mais fortes e bordas bem visíveis, no tema escuro e no claro.',
  },
  {
    opcao: 'roxoLegivel',
    texto: 'Roxo mais fácil de ler',
    dica: 'Muda o roxo dos textos e dos botões no tema escuro. O contraste alto já faz isso.',
  },
  {
    opcao: 'sublinhar',
    texto: 'Sublinhar o caractere atual',
    dica: 'O risco embaixo da letra da vez, no treino, na Chuva de palavras e na Torre de precisão.',
  },
]

const acessibilidade = useAcessibilidadeStore()
const id = useId()

function mudar(opcao: OpcaoAcessibilidade, evento: Event) {
  acessibilidade.mudar(opcao, (evento.target as HTMLInputElement).checked)
}
</script>

<template>
  <div v-for="{ opcao, texto, dica } in OPCOES" :key="opcao">
    <label>
      {{ texto }}
      <input
        type="checkbox"
        :name="opcao"
        :checked="acessibilidade.ligadas[opcao]"
        :aria-describedby="`${id}-${opcao}`"
        @change="mudar(opcao, $event)"
      />
    </label>
    <p :id="`${id}-${opcao}`">{{ dica }}</p>
  </div>
</template>

<style scoped>
label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 32px;
  font-size: 15px;
  cursor: pointer;
}

input {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  margin: 0;
  accent-color: var(--roxo);
}

p {
  margin: 2px 34px 0 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}
</style>

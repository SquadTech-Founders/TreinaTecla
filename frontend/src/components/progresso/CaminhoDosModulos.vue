<script setup lang="ts">
// "Linha central": em que módulo o aluno está, do 0 ao último.
import { computed } from 'vue'

import { caminhoDosModulos, fraseDoCaminho } from '@/curso/evolucao'
import type { ContextoMotor } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{ ctx: ContextoMotor }>()

const TEXTOS = {
  titulo: 'Linha central',
  quemDecide: 'Quem decide quando você avança é o seu desempenho nos testes, não o calendário.',
}
const NOMES = { concluido: 'concluído', atual: 'em andamento', falta: 'ainda não feito' }

const progresso = useProgressoStore()
const caminho = computed(() =>
  caminhoDosModulos(props.ctx.etapas, progresso.aluno, progresso.modulo0Concluido),
)
</script>

<template>
  <section class="painel" aria-labelledby="titulo-caminho">
    <h2 id="titulo-caminho">{{ TEXTOS.titulo }}</h2>
    <ol>
      <li v-for="{ modulo, situacao } in caminho" :key="modulo" :class="situacao">
        M{{ modulo }}<span class="so-leitor">: {{ NOMES[situacao] }}</span>
      </li>
    </ol>
    <p>{{ fraseDoCaminho(caminho) }} {{ TEXTOS.quemDecide }}</p>
  </section>
</template>

<style scoped>
.painel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 22px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

h2 {
  margin: 0;
  font-size: 19px;
}

ol {
  display: flex;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  position: relative; /* prende o texto do leitor de tela */
  flex: 1;
  padding: 10px 4px;
  border: 1px solid transparent;
  border-radius: var(--raio-p);
  background: var(--painel2);
  color: var(--texto2);
  font-size: 12px;
  font-weight: 700;
  text-align: center;
}

.concluido {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

.atual {
  border-color: var(--roxo);
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

@media (max-width: 640px) {
  .painel {
    padding: 16px;
  }
}
</style>

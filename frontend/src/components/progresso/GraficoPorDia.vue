<script setup lang="ts">
// Um gráfico de linha, com um ponto por dia treinado. O Chart.js desenha num canvas, que o leitor de
// tela não lê: o resumo em palavras vai na descricao.
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

import { useTemaStore } from '@/stores/tema'
import { Chart, montarGrafico, type DadosDoGrafico } from './grafico'

const props = defineProps<{
  titulo: string
  nota: string
  descricao: string
  dados: DadosDoGrafico
  /** O nome da variável de cor da linha, no identidade.css. */
  cor: '--roxo' | '--info'
  /** O que dizer quando não há nenhum dia. */
  vazio: string
}>()

const tema = useTemaStore()
const canvas = useTemplateRef('canvas')
let grafico: Chart<'line', number[], string> | null = null

function apagar() {
  grafico?.destroy()
  grafico = null
}

/** Mudou o período ou o tema: desenha de novo. */
function desenhar() {
  apagar()
  if (!canvas.value) return
  const estilo = getComputedStyle(document.documentElement)
  const ler = (variavel: string) => estilo.getPropertyValue(variavel).trim()
  grafico = new Chart(
    canvas.value,
    montarGrafico(props.dados, {
      linha: ler(props.cor),
      meta: ler('--sucesso'),
      marco: ler('--texto2'),
      texto: ler('--texto2'),
      grade: ler('--borda'),
      fonte: ler('--fonte-texto'),
    }),
  )
}

onMounted(desenhar)
watch([() => props.dados, () => tema.tema], desenhar, { flush: 'post' })
onBeforeUnmount(apagar)
</script>

<template>
  <figure>
    <figcaption>
      <h2>{{ titulo }}</h2>
      <span>{{ nota }}</span>
    </figcaption>
    <div v-if="dados.valores.length > 0" class="desenho">
      <canvas ref="canvas" role="img" :aria-label="descricao"></canvas>
    </div>
    <p v-else>{{ vazio }}</p>
  </figure>
</template>

<style scoped>
figure {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  margin: 0;
  padding: 22px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

figcaption {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 10px;
}

h2 {
  margin: 0;
  font-size: 19px;
}

span,
p {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

/* O Chart.js mede esta caixa para saber o tamanho do desenho */
.desenho {
  position: relative;
  height: 260px;
  min-width: 0;
}

@media (max-width: 640px) {
  figure {
    padding: 16px;
  }
}
</style>

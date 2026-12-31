<script setup lang="ts">
// Um gráfico de linha, com um ponto por dia treinado. O Chart.js desenha num canvas, que o leitor de
// tela não lê: o resumo em palavras vai na descricao. Os números de cada dia, que no gráfico só
// aparecem com o mouse, também estão numa tabela que abre no clique (ou com Enter).
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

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

const TEXTOS = {
  abrirTabela: 'Ver os números em tabela',
  dia: 'Dia',
  valor: 'Média',
}

/** Do dia mais novo para o mais antigo: o que a pessoa quer ver primeiro. */
const linhas = computed(() =>
  props.dados.rotulos.map((dia, i) => ({ dia, valor: props.dados.textos[i] })).reverse(),
)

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
    <details v-if="dados.valores.length > 0">
      <summary>{{ TEXTOS.abrirTabela }}</summary>
      <!-- tabindex: com muitos dias, dá para rolar pelas setas do teclado -->
      <div class="rolagem" tabindex="0" role="group" :aria-label="titulo">
        <table>
          <caption class="so-leitor">
            {{
              titulo
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">{{ TEXTOS.dia }}</th>
              <th scope="col">{{ TEXTOS.valor }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(linha, i) in linhas" :key="i">
              <th scope="row">{{ linha.dia }}</th>
              <td>{{ linha.valor }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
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

summary {
  width: fit-content;
  padding: 6px 0;
  color: var(--roxo-texto);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.rolagem {
  max-height: 260px;
  margin-top: 6px;
  overflow-y: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

th,
td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--borda);
  text-align: left;
}

thead th {
  position: sticky;
  top: 0;
  background: var(--painel);
  color: var(--texto2);
  font-size: 13px;
}

tbody th {
  font-weight: 400;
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

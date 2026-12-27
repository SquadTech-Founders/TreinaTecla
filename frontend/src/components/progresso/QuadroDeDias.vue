<script setup lang="ts">
// "Dias treinados": um quadradinho por dia das últimas 4 semanas. Cheio = bateu a meta; só o
// contorno = treinou, mas não bateu. Hoje é o último, com um anel em volta.
import { computed } from 'vue'

import { DIAS_DO_QUADRO } from '@/curso/evolucao'
import { formatarDia, formatarDias } from '@/formatos'
import { somarDias, type Dia, type MetaDoDia } from '@/motor'

const props = defineProps<{
  /** Só os dias com treino. */
  treinados: ReadonlyMap<Dia, MetaDoDia>
  hoje: Dia
}>()

const TEXTOS = {
  titulo: 'Dias treinados',
  legenda:
    'Últimas 4 semanas. Roxo cheio = meta batida · contorno roxo = treinou, mas não bateu a meta.',
  bateu: 'meta batida',
  treinou: 'treinou, sem bater a meta',
  nada: 'sem treino',
}

const dias = computed(() =>
  Array.from({ length: DIAS_DO_QUADRO }, (_, i) => {
    const dia = somarDias(props.hoje, i + 1 - DIAS_DO_QUADRO)
    const treino = props.treinados.get(dia)
    const situacao = !treino ? 'nada' : treino.bateu ? 'bateu' : 'treinou'
    return { dia, situacao, dica: `${formatarDia(dia)}: ${TEXTOS[situacao]}` } as const
  }),
)

/** Os quadradinhos em palavras, para o leitor de tela. */
const descricao = computed(() => {
  const treinados = dias.value.filter(({ situacao }) => situacao !== 'nada').length
  const batidos = dias.value.filter(({ situacao }) => situacao === 'bateu').length
  return `Nas últimas 4 semanas: ${formatarDias(treinados)} com treino, ${formatarDias(batidos)} com a meta batida.`
})
</script>

<template>
  <section class="painel" aria-labelledby="titulo-dias">
    <h2 id="titulo-dias">{{ TEXTOS.titulo }}</h2>
    <div class="dias" role="img" :aria-label="descricao">
      <span
        v-for="{ dia, situacao, dica } in dias"
        :key="dia"
        :class="[situacao, { hoje: dia === hoje }]"
        :title="dica"
      ></span>
    </div>
    <p>{{ TEXTOS.legenda }}</p>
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

.dias {
  display: grid;
  grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 6px;
}

span {
  aspect-ratio: 1;
  border: 2px solid transparent;
  border-radius: 5px;
  background: var(--painel2);
}

.treinou {
  border-color: var(--roxo);
}

.bateu {
  background: var(--roxo);
  background-clip: border-box;
}

.hoje {
  box-shadow: 0 0 0 2px var(--texto);
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

@media (max-width: 640px) {
  .painel {
    padding: 16px;
  }
}
</style>

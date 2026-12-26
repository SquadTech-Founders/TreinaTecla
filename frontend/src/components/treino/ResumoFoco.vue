<script setup lang="ts">
// O fim do treino de uma tecla só: como ela estava, como ficou e se mudou de cor no mapa.
import { computed, onMounted, useTemplateRef } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import SimboloEstado from '@/components/mapa/SimboloEstado.vue'
import FestaDaMeta from '@/components/meta/FestaDaMeta.vue'
import { COR_DO_ESTADO, nomeDoEstado } from '@/curso/mapa'
import { formatarPrecisaoExata } from '@/formatos'
import { classificarTecla, nomeTecla, type ContextoMotor, type ResultadoSessao } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{
  ctx: ContextoMotor
  tecla: string
  resultado: ResultadoSessao
  /** Para onde volta: o mapa, com esta tecla escolhida. */
  mapa: RouteLocationRaw
}>()
const emit = defineEmits<{ maisUma: [] }>()

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: (nome: string) => `Fechou a rodada do ${nome}! \u{1F389}`,
  antes: 'Precisão média antes',
  agora: 'Precisão média agora',
  rodada: 'Nesta rodada',
  semMedia: '—',
  noMapa: 'No mapa, ela tá em:',
  voltar: 'Voltar pro mapa de calor',
}

const progresso = useProgressoStore()
const nome = computed(() => nomeTecla(props.tecla))
const estado = computed(() => classificarTecla(props.ctx, progresso.aluno, props.tecla))

const numeros = computed(() => {
  const { antes, precisao, tentativas, erros } = props.resultado.porTecla.find(
    (item) => item.tecla === props.tecla,
  )!
  const formatar = (media: number | null) =>
    media === null ? TEXTOS.semMedia : formatarPrecisaoExata(media)
  return [
    [TEXTOS.antes, formatar(antes)],
    [TEXTOS.agora, formatar(precisao)],
    [TEXTOS.rodada, `${tentativas - erros} de ${tentativas} certas`],
  ] as const
})

// O texto sumiu da tela: leva o foco para o título. Não vai para o botão porque um
// espaço apertado no embalo começaria outra rodada sem querer.
const titulo = useTemplateRef('titulo')
onMounted(() => titulo.value?.focus())
</script>

<template>
  <section class="resumo" aria-labelledby="titulo-resumo">
    <h2 id="titulo-resumo" ref="titulo" tabindex="-1">{{ TEXTOS.titulo(nome) }}</h2>
    <dl>
      <div v-for="[rotulo, valor] in numeros" :key="rotulo">
        <dt>{{ rotulo }}</dt>
        <dd>{{ valor }}</dd>
      </div>
    </dl>
    <p>
      {{ TEXTOS.noMapa }}
      <SimboloEstado :estado="estado" :style="{ color: COR_DO_ESTADO[estado] }" />
      <strong>{{ nomeDoEstado(estado) }}</strong>
    </p>
    <FestaDaMeta />
    <div class="botoes">
      <BotaoAcao @click="emit('maisUma')">Mais uma do {{ nome }}</BotaoAcao>
      <BotaoAcao :to="mapa" variante="secundario">{{ TEXTOS.voltar }}</BotaoAcao>
    </div>
  </section>
</template>

<style scoped>
.resumo {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 32px;
  border: 2px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

h2 {
  margin: 0;
  font-size: 28px;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
}

dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin: 0;
}

dl div {
  padding: 16px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
}

dt {
  color: var(--texto2);
  font-size: 13px;
}

dd {
  margin: 4px 0 0;
  font-family: var(--fonte-titulo);
  font-size: 24px;
  font-weight: 700;
}

p {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0;
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
</style>

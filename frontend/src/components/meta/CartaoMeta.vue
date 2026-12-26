<script setup lang="ts">
// "Meta de hoje" (tela 06 dos mockups): quanto a pessoa já treinou hoje, quanto falta e o embalo.
// Passar da meta pode sempre: a barra só enche até o fim.
import { computed } from 'vue'

import { useAgora } from '@/composables/useAgora'
import { useEmbalo } from '@/composables/useEmbalo'
import {
  COMO_FUNCIONA_O_EMBALO,
  comoFuncionaAMeta,
  minutosTreinados,
  recadoDaMeta,
} from '@/curso/meta'
import { formatarPrecisaoExata } from '@/formatos'
import { diaDoAluno, metaDoDia, type ContextoMotor } from '@/motor'
import { ehTreino } from '@/progresso/formato'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{ ctx: ContextoMotor }>()

const progresso = useProgressoStore()
const agora = useAgora()
const embalo = useEmbalo()

const hoje = computed(() => diaDoAluno(props.ctx, agora.value))
const meta = computed(() => metaDoDia(props.ctx, progresso.aluno, progresso.sessoes, hoje.value))
const minutos = computed(() => minutosTreinados(meta.value))
/** A barra anda por segundo, e o texto, por minuto: quem treinou 40 s já vê que contou. */
const cheio = computed(() => Math.min(1, meta.value.treinadoMs / (meta.value.metaMin * 60_000)))

/** A aula não tem nota, então fica de fora. null = ainda não treinou hoje. */
const precisao = computed(() => {
  const treinos = progresso.sessoes.filter((s) => s.dia === hoje.value && ehTreino(s))
  const acertos = treinos.reduce((total, s) => total + s.acertos, 0)
  const tentativas = treinos.reduce((total, s) => total + s.acertos + s.erros, 0)
  return tentativas > 0 ? formatarPrecisaoExata(acertos / tentativas) : null
})
</script>

<template>
  <section class="meta" :class="{ bateu: meta.bateu }" aria-labelledby="titulo-meta">
    <div class="topo">
      <h2 id="titulo-meta">Meta de hoje</h2>
      <span class="minutos">{{ meta.metaMin }} min</span>
    </div>
    <div
      class="barra"
      role="progressbar"
      aria-labelledby="titulo-meta"
      aria-valuemin="0"
      :aria-valuemax="meta.metaMin"
      :aria-valuenow="Math.min(minutos, meta.metaMin)"
      :aria-valuetext="`${minutos} de ${meta.metaMin} minutos`"
    >
      <div :style="{ width: `${cheio * 100}%` }"></div>
    </div>
    <p class="recado">
      <strong>{{ minutos }} de {{ meta.metaMin }} min.</strong>
      {{ recadoDaMeta(meta, embalo) }}
    </p>
    <p class="detalhe">{{ COMO_FUNCIONA_O_EMBALO }}</p>
    <p class="detalhe">{{ comoFuncionaAMeta(ctx.config) }}</p>
    <p v-if="precisao" class="detalhe precisao">
      Precisão hoje: <strong>{{ precisao }}</strong>
    </p>
  </section>
</template>

<style scoped>
.meta {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  border: 2px solid var(--roxo-borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.meta.bateu {
  border-color: var(--sucesso);
}

.topo {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

h2 {
  margin: 0;
  font-size: 19px;
}

.minutos {
  font-family: var(--fonte-titulo);
  font-size: 22px;
  font-weight: 700;
}

.barra {
  height: 10px;
  overflow: hidden;
  border-radius: 6px;
  background: var(--painel2);
}

.barra div {
  height: 100%;
  border-radius: 6px;
  background: var(--roxo);
}

.bateu .barra div {
  background: var(--sucesso);
}

p {
  margin: 0;
  line-height: 1.5;
}

.recado {
  font-size: 15px;
}

.detalhe {
  color: var(--texto2);
  font-size: 13px;
}

.precisao {
  padding-top: 10px;
  border-top: 1px solid var(--borda);
}

.precisao strong {
  color: var(--texto);
}
</style>

<script setup lang="ts">
// O metrônomo do formato Ritmo: ligar, o andamento e as quatro bolinhas que acendem na batida. Bate
// só enquanto a área está capturando: na pausa, ele também para.
import { computed } from 'vue'

import { useMetronomo } from '@/composables/useMetronomo'
import { limitarAndamento } from '@/curso/formatosDeTreino'
import type { ConfigMotor } from '@/motor'
import { useSomStore } from '@/stores/som'
import { useTreinoStore } from '@/stores/treino'

const props = defineProps<{
  config: ConfigMotor
  gravando: boolean
}>()

/** Em batidas por minuto. */
const andamento = defineModel<number>({ required: true })

const TEXTOS = {
  ligado: 'Metrônomo ligado',
  som: 'Com som',
  unidade: 'batidas/min',
  diminuir: 'Diminuir o andamento',
  aumentar: 'Aumentar o andamento',
}
const BOLINHAS = 4

const treino = useTreinoStore()
const som = useSomStore()

const batidas = useMetronomo(
  computed(() => props.gravando && treino.escolhas.metronomo),
  andamento,
  () => {
    if (treino.escolhas.somDaBatida) som.amostra('batida')
  },
)

function mudar(passos: number) {
  andamento.value = limitarAndamento(
    props.config,
    andamento.value + passos * props.config.RITMO_PASSO,
  )
}

const marcado = (evento: Event) => (evento.target as HTMLInputElement).checked
</script>

<template>
  <!-- mousedown.prevent: mexer aqui não tira o foco da área de treino (nem pausa) -->
  <section class="metronomo" aria-label="Metrônomo" @mousedown.prevent>
    <label>
      <input
        type="checkbox"
        name="metronomo"
        :checked="treino.escolhas.metronomo"
        @change="treino.mudar({ metronomo: marcado($event) })"
      />
      {{ TEXTOS.ligado }}
    </label>
    <label>
      <input
        type="checkbox"
        name="som-da-batida"
        :checked="treino.escolhas.somDaBatida"
        :disabled="!treino.escolhas.metronomo"
        @change="treino.mudar({ somDaBatida: marcado($event) })"
      />
      {{ TEXTOS.som }}
    </label>
    <div class="andamento">
      <button
        type="button"
        :aria-label="TEXTOS.diminuir"
        :disabled="andamento <= config.RITMO_MINIMO"
        @click="mudar(-1)"
      >
        -
      </button>
      <output
        ><strong>{{ andamento }}</strong> {{ TEXTOS.unidade }}</output
      >
      <button
        type="button"
        :aria-label="TEXTOS.aumentar"
        :disabled="andamento >= config.RITMO_MAXIMO"
        @click="mudar(1)"
      >
        +
      </button>
    </div>
    <div class="bolinhas" aria-hidden="true">
      <span
        v-for="n in BOLINHAS"
        :key="n"
        :class="{ acesa: batidas > 0 && (batidas - 1) % BOLINHAS === n - 1 }"
      ></span>
    </div>
  </section>
</template>

<style scoped>
.metronomo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 22px;
  padding: 14px 22px;
  border: 1px solid var(--borda);
  border-radius: 16px;
  background: var(--painel);
}

label {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

input {
  width: 22px;
  height: 22px;
  margin: 0;
  accent-color: var(--roxo);
}

.andamento {
  display: flex;
  align-items: center;
  gap: 8px;
}

button {
  width: 44px;
  height: 44px;
  border: 1px solid var(--borda);
  border-radius: 10px;
  background: var(--painel2);
  color: var(--texto);
  font-size: 20px;
  font-weight: 700;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

output {
  min-width: 150px;
  color: var(--texto2);
  font-size: 13px;
  text-align: center;
}

strong {
  color: var(--texto);
  font-family: var(--fonte-titulo);
  font-size: 22px;
}

.bolinhas {
  display: flex;
  gap: 14px;
  margin-left: auto;
  padding-right: 6px;
}

.bolinhas span {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--painel2);
}

.bolinhas .acesa {
  background: var(--roxo);
  box-shadow: 0 0 0 6px var(--roxo-fundo);
}

/* Tela baixa (notebook) */
@media (max-height: 840px) {
  .metronomo {
    padding: 6px 22px;
  }
}
</style>

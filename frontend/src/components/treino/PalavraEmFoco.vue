<script setup lang="ts">
// Uma palavra gigante por vez, com as próximas embaixo. O espaço do fim leva para a seguinte.
import { computed } from 'vue'

import { chaveDaLetra, classesDaLetra, type PropsDoDesenho } from './letras'

const props = defineProps<PropsDoDesenho>()

/** Quantas aparecem embaixo da palavra da vez. */
const QUANTAS_PROXIMAS = 4

const item = computed(() => props.itens[props.atual]!)
const proximas = computed(() =>
  props.itens.slice(props.atual + 1, props.atual + 1 + QUANTAS_PROXIMAS).map((proximo) => ({
    motor: proximo.motor,
    texto: proximo.letras
      .map(({ letra }) => letra)
      .join('')
      .trim(),
  })),
)
</script>

<template>
  <div class="foco" :style="{ '--escala': escala }">
    <p class="fraca">{{ atual + 1 }} de {{ itens.length }}</p>
    <p id="texto-treino" class="palavra" :class="{ motor: item.motor }">
      <span
        v-for="{ letra, posicao } in item.letras"
        :key="chaveDaLetra(digitacao, posicao)"
        class="letra"
        :class="[classesDaLetra(digitacao, posicao), { espaco: letra === ' ' }]"
        >{{ letra }}</span
      >
    </p>
    <!-- Na última não há próxima, mas a linha continua ali: a tela não pula -->
    <p class="proximas fraca">
      <template v-if="proximas.length > 0">
        próximas:
        <span v-for="(proxima, i) in proximas" :key="i" :class="{ exercicio: proxima.motor }">{{
          proxima.texto
        }}</span>
      </template>
    </p>
  </div>
</template>

<style scoped src="./letras.css"></style>
<style scoped>
.foco {
  will-change: opacity; /* como na linha corrida: sem isto, o pontilhado não apaga na pausa */
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

p {
  margin: 0;
}

.fraca {
  color: var(--texto2);
  font-size: 14px;
}

.palavra {
  color: var(--texto2);
  font-family: var(--fonte-digitacao);
  font-size: calc(clamp(40px, 8vw, 96px) * var(--escala));
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: 6px;
  white-space: pre;
}

.proximas {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 20px;
  min-height: 27px;
  font-family: var(--fonte-digitacao);
  font-size: 20px;
}

.exercicio {
  text-decoration: underline dotted;
  text-underline-offset: 6px;
}

/* Tela baixa (notebook) */
@media (max-height: 840px) {
  .foco {
    gap: 8px;
  }

  .palavra {
    font-size: calc(clamp(40px, 6vw, 64px) * var(--escala));
  }
}
</style>

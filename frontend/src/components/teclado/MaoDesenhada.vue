<script setup lang="ts">
// Uma mão vista de cima, com a ponta de cada dedo na cor dele. O dedo da vez acende
// inteiro. É enfeite para o leitor de tela: a frase da dica já diz qual é o dedo.
import { computed } from 'vue'

import { COR_DO_DEDO, type Dedo, type Mao } from '@/teclado/dedos'

const props = defineProps<{
  mao: Mao
  /** O dedo que aperta a próxima tecla. Sem ele, a mão só descansa. */
  aceso?: Dedo | null
}>()

interface Traco {
  dedo: Dedo
  /** Da base (x1, y1) até a ponta (x2, y2), na mão esquerda. A direita é espelhada. */
  x1: number
  y1: number
  x2: number
  y2: number
  largura: number
}

const TRACOS: readonly Traco[] = [
  { dedo: 'mindinho', x1: 30, y1: 92, x2: 20, y2: 50, largura: 19 },
  { dedo: 'anelar', x1: 54, y1: 84, x2: 50, y2: 24, largura: 21 },
  { dedo: 'medio', x1: 80, y1: 82, x2: 80, y2: 14, largura: 22 },
  { dedo: 'indicador', x1: 106, y1: 86, x2: 112, y2: 26, largura: 21 },
  { dedo: 'polegar', x1: 112, y1: 124, x2: 154, y2: 92, largura: 22 },
]
const PALMA =
  'M20 90 Q20 78 34 78 L104 76 Q118 76 119 90 L122 122 Q118 150 104 160 L40 160 Q26 148 22 122 Z'

const tracoAceso = computed(() => TRACOS.find(({ dedo }) => dedo === props.aceso))
</script>

<template>
  <svg class="mao" :class="mao" viewBox="0 0 176 150" aria-hidden="true">
    <!-- Contorno: a mão inteira um pouco maior, por trás -->
    <g class="contorno">
      <path :d="PALMA" />
      <line
        v-for="{ dedo, largura, ...pontos } in TRACOS"
        :key="dedo"
        v-bind="pontos"
        :stroke-width="largura + 3"
      />
    </g>
    <g class="pele">
      <path :d="PALMA" />
      <line
        v-for="{ dedo, largura, ...pontos } in TRACOS"
        :key="dedo"
        v-bind="pontos"
        :stroke-width="largura"
      />
    </g>
    <circle
      v-for="{ dedo, largura, x2, y2 } in TRACOS"
      :key="dedo"
      class="ponta"
      :cx="x2"
      :cy="y2"
      :r="largura / 2 - 3"
      :style="{ color: COR_DO_DEDO[dedo] }"
    />
    <line
      v-if="tracoAceso"
      class="aceso"
      :x1="tracoAceso.x1"
      :y1="tracoAceso.y1"
      :x2="tracoAceso.x2"
      :y2="tracoAceso.y2"
      :stroke-width="tracoAceso.largura"
      :style="{ color: COR_DO_DEDO[tracoAceso.dedo] }"
    />
  </svg>
</template>

<style scoped>
.mao {
  flex-shrink: 0;
  height: 104px;
}

/* Tela baixa (notebook) */
@media (max-height: 840px) {
  .mao {
    height: 84px;
  }
}

.direita {
  transform: scaleX(-1);
}

line {
  stroke-linecap: round;
}

.contorno {
  fill: var(--texto2);
  stroke: var(--texto2);
}

.contorno path {
  stroke-width: 3;
}

.pele {
  fill: var(--painel2);
  stroke: var(--painel2);
}

.pele path {
  stroke: none;
}

.ponta {
  fill: color-mix(in srgb, currentColor 50%, var(--painel2));
}

.aceso {
  stroke: currentColor;
  filter: drop-shadow(0 0 5px currentColor);
}
</style>

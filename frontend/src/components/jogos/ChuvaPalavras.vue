<script setup lang="ts">
// O desenho da Chuva de palavras (mockup): o céu, as palavras caindo e o chão, que na Maré é a água.
// Quem sabe onde está cada palavra é o modo (jogos/chuva.ts).
import { computed } from 'vue'

import { formatarPrecisao } from '@/formatos'
import type { ModoDaChuva } from '@/jogos/chuva'
import type { Partida } from '@/jogos/tipos'
import type { ContextoMotor } from '@/motor'

const props = defineProps<{ ctx: ContextoMotor; jogo: ModoDaChuva; partida: Partida }>()

const TEXTOS = {
  daVez: 'Digite:',
  chao: 'chão',
  agua: (quanto: number) => `água: ${formatarPrecisao(quanto)}`,
  espaco: 'espaço',
}
/** Onde cada palavra cai, em % da largura: vizinhas ficam longe uma da outra. */
const COLUNAS = [12, 68, 38, 92, 24, 80, 50, 4]

const gotas = computed(() => props.jogo.gotas(props.ctx, props.partida))
const quedas = computed(() => props.jogo.quedas(props.partida))
const mare = computed(() => props.jogo.mare(props.partida))
const errado = computed(() => props.partida.digitacao.errado !== null)
/** A água aparece cheia no fim da partida, e não no tanto do céu: 100% = acabou. */
const cheia = computed(() => Math.min(1, (mare.value ?? 0) / props.ctx.config.CHUVA_MARE_FIM))
</script>

<template>
  <div class="ceu" :style="{ '--mare': mare ?? 0 }">
    <span
      v-for="{ numero, feito, resto, altura, daVez, perigo } in gotas"
      :key="numero"
      class="gota"
      :class="{ 'da-vez': daVez, perigo, errada: daVez && errado }"
      :style="{ '--altura': altura, '--coluna': `${COLUNAS[numero % COLUNAS.length]}%` }"
    >
      <span v-if="daVez" class="so-leitor">{{ TEXTOS.daVez }}</span>
      <span class="feito">{{ feito }}</span
      ><span v-if="daVez && resto !== ''" class="letra-da-vez">{{ resto.slice(0, 1) }}</span
      >{{ daVez ? resto.slice(1) : resto
      }}<span v-if="daVez && resto === ''" class="espaco">{{ TEXTOS.espaco }}</span>
    </span>
    <!-- Caiu mais uma: o Vue recria o chão, e ele pisca -->
    <span :key="quedas" class="chao" :class="{ agua: mare !== null, caiu: quedas > 0 }">
      <span>{{ mare === null ? TEXTOS.chao : TEXTOS.agua(cheia) }}</span>
    </span>
  </div>
</template>

<style scoped>
/* Tudo em em: a palavra tem 2.1em de altura e o chão, 1.9em, então a queda é 100% - 4em */
.ceu {
  position: relative;
  height: 400px;
  overflow: hidden;
  font-family: var(--fonte-digitacao);
  font-size: 22px;
  font-weight: 700;
}

.gota {
  position: absolute;
  top: calc(var(--altura) * (100% - 4em));
  left: var(--coluna);
  box-sizing: border-box;
  height: 2.1em;
  padding: 7px 14px;
  border: 1px solid var(--borda);
  border-radius: 10px;
  background: var(--painel2);
  white-space: nowrap;
  transform: translateX(calc(-1 * var(--coluna))); /* perto da borda, não sai do céu */
  transition: top 0.1s linear; /* de uma atualização do relógio até a outra */
}

.perigo {
  border-color: var(--aviso);
  background: var(--aviso-fundo);
  color: var(--aviso);
}

.da-vez {
  z-index: 1;
  border: 2px solid var(--roxo);
  background: var(--roxo-fundo);
  box-shadow: 0 0 22px var(--roxo-borda);
}

.da-vez.perigo {
  border-color: var(--aviso);
  background: var(--aviso-fundo);
}

.feito {
  color: var(--roxo-texto);
}

.letra-da-vez {
  display: inline-block;
  line-height: 1; /* o risco fica colado na letra, longe da borda */
  border-bottom: var(--risco-atual) solid currentColor;
}

.errada,
.errada.perigo {
  border-color: var(--erro);
  background: var(--erro-fundo);
  color: var(--erro);
}

.espaco {
  margin-left: 10px;
  padding: 2px 10px;
  border: 1px solid currentColor;
  border-radius: var(--raio-p);
  font-family: var(--fonte-texto);
  font-size: 12px;
}

.chao {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  box-sizing: border-box;
  height: calc(1.9em + var(--mare) * (100% - 4em));
  padding-top: 0.45em;
  border-top: 2px solid var(--roxo);
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
  font-family: var(--fonte-texto);
}

.chao span {
  font-size: 13px;
}

.agua {
  border-color: var(--info);
  background: color-mix(in srgb, var(--info) 22%, transparent);
  color: var(--info);
  transition: height 0.3s;
}

.caiu {
  animation: cair 0.5s;
}

@keyframes cair {
  from {
    border-color: var(--erro);
    background: var(--erro);
    color: var(--texto-no-roxo);
  }
}

@media (max-height: 840px) {
  .ceu {
    height: 290px;
    font-size: 19px;
  }
}
</style>

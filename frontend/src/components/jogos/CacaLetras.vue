<script setup lang="ts">
// O desenho do Caça às letras: a letra da vez, bem grande, e as últimas que já foram.
import { computed } from 'vue'

import { formatarSegundos } from '@/formatos'
import type { Partida } from '@/jogos/tipos'
import { nomeTecla, type ContextoMotor } from '@/motor'

const props = defineProps<{ ctx: ContextoMotor; partida: Partida }>()

const TEXTOS = {
  ache: 'Ache essa aqui, sem olhar pro teclado:',
  ultimas: 'As últimas teclas',
}
const QUANTAS_ULTIMAS = 5

const digitacao = computed(() => props.partida.digitacao)
const letra = computed(() => nomeTecla(digitacao.value.alvos[digitacao.value.posicao] ?? ''))

/** Letra nova ou erro novo: o Vue recria o elemento, e a animação roda de novo. */
const chave = computed(() => digitacao.value.eventos.length)

/** "J 0,6s" para a certa, com o tempo desde a tecla anterior, e "K → L" para o erro. */
const ultimas = computed(() => {
  const { eventos } = digitacao.value
  const primeira = Math.max(0, eventos.length - QUANTAS_ULTIMAS)
  return eventos.slice(primeira).map(({ esperado, digitado, t }, n) => {
    const i = primeira + n
    const nome = nomeTecla(esperado)
    if (digitado !== esperado) return { i, certa: false, texto: `${nome} → ${nomeTecla(digitado)}` }
    const levou = t - (eventos[i - 1]?.t ?? t)
    // A primeira ainda não tem tempo, e depois de uma pausa ele não diz nada
    const mostra = levou > 0 && levou <= props.ctx.config.PAUSA_MS
    return { i, certa: true, texto: mostra ? `${nome} ${formatarSegundos(levou)}` : nome }
  })
})
</script>

<template>
  <div class="caca">
    <p>{{ TEXTOS.ache }}</p>
    <span :key="chave" class="letra" :class="{ errada: digitacao.errado !== null }">{{
      letra
    }}</span>
    <ul :aria-label="TEXTOS.ultimas">
      <li v-for="{ i, certa, texto } in ultimas" :key="i" :class="{ certa }">{{ texto }}</li>
    </ul>
  </div>
</template>

<style scoped>
.caca {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}

p {
  margin: 0;
  color: var(--texto2);
}

.letra {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 190px;
  height: 190px;
  border: 3px solid var(--roxo);
  border-radius: 32px;
  background: var(--roxo-fundo);
  font-family: var(--fonte-digitacao);
  font-size: 110px;
  font-weight: 700;
  animation: chegar 0.12s ease-out;
}

.letra.errada {
  border-color: var(--erro);
  background: var(--erro-fundo);
  color: var(--erro);
  animation: tremer 0.25s;
}

@keyframes chegar {
  from {
    transform: scale(0.9);
  }
}

@keyframes tremer {
  25%,
  75% {
    left: -5px;
  }
  50% {
    left: 5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .letra,
  .letra.errada {
    animation: none;
  }
}

ul {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  min-height: 34px; /* antes da primeira tecla, já guarda o lugar */
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--fonte-digitacao);
  font-size: 15px;
  font-weight: 700;
}

li {
  padding: 6px 12px;
  border-radius: 10px;
  background: var(--erro-fundo);
  color: var(--erro);
}

li.certa {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

@media (max-height: 840px) {
  .caca {
    gap: 12px;
  }

  .letra {
    width: 150px;
    height: 150px;
    font-size: 88px;
  }
}
</style>

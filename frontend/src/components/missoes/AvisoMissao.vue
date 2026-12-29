<script setup lang="ts">
// A missão da semana na Jornada (H28): o nome, até quando vai e, se for a hora, o lembrete de contar
// como foi. Só aparece depois que as missões liberam.
import { computed, toRef } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { useMissoes } from '@/composables/useMissoes'
import { quandoTermina } from '@/curso/missoes'
import type { ContextoMotor } from '@/motor'

const props = defineProps<{ ctx: ContextoMotor }>()

const TEXTOS = {
  titulo: 'Missão da semana',
  faltaAPassada: 'Conta como foi a da semana passada.',
  faltaEsta: 'Já dá pra contar como foi.',
  ver: 'Ver a missão',
  contar: 'Contar como foi',
}

const { hoje, atual, passada, ultimoDia } = useMissoes(toRef(props, 'ctx'))

const lembrete = computed(() => {
  if (passada.value && !passada.value.resposta) return TEXTOS.faltaAPassada
  return ultimoDia.value && !atual.value?.resposta ? TEXTOS.faltaEsta : null
})
</script>

<template>
  <section v-if="atual" class="missao" aria-labelledby="titulo-missao">
    <h2 id="titulo-missao">{{ TEXTOS.titulo }}</h2>
    <p>
      <strong>{{ atual.missao.titulo }}</strong> · {{ quandoTermina(atual, hoje) }}
    </p>
    <p v-if="lembrete">{{ lembrete }}</p>
    <BotaoAcao :to="{ name: 'missoes' }" variante="contorno">
      {{ lembrete ? TEXTOS.contar : TEXTOS.ver }}
    </BotaoAcao>
  </section>
</template>

<style scoped>
.missao {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

h2 {
  margin: 0;
  font-size: 19px;
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

strong {
  color: var(--texto);
}
</style>

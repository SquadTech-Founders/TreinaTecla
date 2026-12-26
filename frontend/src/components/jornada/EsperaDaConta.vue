<script setup lang="ts">
// Computador novo (H20): a Jornada espera o progresso chegar da conta antes de mostrar os módulos.
// Sem isto, quem já está no Módulo 4 veria o 1 por um instante e acharia que perdeu tudo.
//
// O servidor não respondeu? O app continua tentando sozinho, e a pessoa escolhe entre esperar e
// treinar assim mesmo: o que a conta tem entra quando chegar, e nada se perde.
import { computed, ref } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import { useEnvioStore } from '@/stores/envio'

/** O botão clicado sumiu: a Jornada cuida do foco. */
const emit = defineEmits<{ respondeu: [] }>()

const TEXTOS = {
  buscando: 'Buscando seu progresso na conta...',
  titulo: 'Ainda não deu pra buscar seu progresso',
  explicacao:
    'O que já tá na sua conta continua guardado lá. Dá pra esperar ou treinar assim mesmo: quando o servidor responder, a gente junta tudo.',
  tentar: 'Tentar de novo',
  treinar: 'Treinar assim mesmo',
}

const envio = useEnvioStore()
const tentando = ref(false)
const buscando = computed(() => tentando.value || envio.situacao === 'buscando')

async function tentar() {
  tentando.value = true
  emit('respondeu')
  await envio.atualizar()
  tentando.value = false
}

function treinar() {
  envio.seguirSemEsperar()
  emit('respondeu')
}
</script>

<template>
  <p v-if="buscando" class="buscando" role="status">{{ TEXTOS.buscando }}</p>
  <CaixaAviso v-else :titulo="TEXTOS.titulo" role="alert">
    <template #icone>
      <!-- Nuvem cortada por um risco, como na faixa -->
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
        <path
          d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 9.6 4.2 4.2 0 0 0 7 18z"
          stroke-linejoin="round"
        />
        <path d="M4 4l16 16" stroke-linecap="round" />
      </svg>
    </template>
    {{ TEXTOS.explicacao }}
    <template #acoes>
      <BotaoAcao @click="tentar">{{ TEXTOS.tentar }}</BotaoAcao>
      <BotaoAcao variante="secundario" @click="treinar">{{ TEXTOS.treinar }}</BotaoAcao>
    </template>
  </CaixaAviso>
</template>

<style scoped>
.buscando {
  margin: 0;
  color: var(--texto2);
}
</style>

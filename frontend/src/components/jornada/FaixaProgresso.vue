<script setup lang="ts">
// A faixa discreta da Jornada que diz onde o progresso está guardado: só neste navegador, ou
// também na conta (H19). Quando chegam treinos feitos em outro computador, conta quantos foram, uma
// vez só: quem sai da Jornada e volta lê a frase de sempre (H20). Problema de gravar no navegador é outro aviso, a caixa amarela da
// JornadaView.
import { computed, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'

import { formatarTreinos } from '@/formatos'
import { useEnvioStore } from '@/stores/envio'
import { useProgressoStore } from '@/stores/progresso'

const TEXTOS = {
  semConta: 'Sem conta: seu progresso fica salvo só neste navegador.',
  criar: 'Cria uma conta',
  praNaoPerder: 'pra não perder.',
  buscando: 'Buscando seu progresso na conta...',
  emDia: 'Tudo guardado na sua conta.',
  enviando: 'Guardando na sua conta...',
  semServidor: 'Sem falar com o servidor agora. Pode treinar:',
  venceu: 'Seu login venceu. Pode treinar, e',
  entrar: 'entra de novo',
}

const envio = useEnvioStore()
const progresso = useProgressoStore()

const emDia = computed(() => {
  const quantos = envio.chegaram
  if (quantos === 0) return TEXTOS.emDia
  return `${quantos === 1 ? 'Chegou' : 'Chegaram'} ${formatarTreinos(quantos)} da sua conta.`
})
onUnmounted(envio.viuOsQueChegaram)

const esperam = computed(() => {
  const quantos = progresso.treinosEsperando
  if (quantos === 0) return 'o que você fizer fica aqui e sobe sozinho.'
  const verbos = quantos === 1 ? 'espera aqui e sobe sozinho' : 'esperam aqui e sobem sozinhos'
  return `${formatarTreinos(quantos)} ${verbos}.`
})

const praGuardar = computed(() => {
  const quantos = progresso.treinosEsperando
  return `pra guardar ${quantos === 0 ? 'tudo' : formatarTreinos(quantos)} na conta.`
})

/** O desenho de cada situação, no estilo dos outros ícones do app. */
const NUVEM = 'M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 9.6 4.2 4.2 0 0 0 7 18z'
const ICONES = {
  'sem-conta': ['M5 5h14v10H5z', 'M3 19h18'],
  buscando: [NUVEM, 'M12 11v5M10 14.3l2 2 2-2'],
  'em-dia': [NUVEM, 'M9.5 13.5l2 2 3.5-4'],
  enviando: [NUVEM, 'M12 16v-5M10 12.7l2-2 2 2'],
  'sem-servidor': [NUVEM, 'M4 4l16 16'],
  'login-venceu': ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
} as const
</script>

<template>
  <!-- role="status": o leitor de tela conta quando a situação muda -->
  <p class="faixa" :class="envio.situacao" role="status">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path v-for="traco in ICONES[envio.situacao]" :key="traco" :d="traco" />
    </svg>
    <span v-if="envio.situacao === 'sem-conta'">
      {{ TEXTOS.semConta }}
      <RouterLink :to="{ name: 'entrar', query: { aba: 'criar' } }">{{ TEXTOS.criar }}</RouterLink>
      {{ TEXTOS.praNaoPerder }}
    </span>
    <span v-else-if="envio.situacao === 'buscando'">{{ TEXTOS.buscando }}</span>
    <span v-else-if="envio.situacao === 'em-dia'">{{ emDia }}</span>
    <span v-else-if="envio.situacao === 'enviando'">{{ TEXTOS.enviando }}</span>
    <span v-else-if="envio.situacao === 'sem-servidor'">
      {{ TEXTOS.semServidor }} {{ esperam }}
    </span>
    <span v-else>
      {{ TEXTOS.venceu }}
      <RouterLink :to="{ name: 'entrar' }">{{ TEXTOS.entrar }}</RouterLink>
      {{ praGuardar }}
    </span>
  </p>
</template>

<style scoped>
/* Informa sem disputar atenção com o próximo passo. O ícone fica no meio da altura da frase,
   quantas linhas ela tiver */
.faixa {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 10px 14px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
  background: var(--painel2);
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

svg {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
}

.em-dia svg {
  color: var(--sucesso);
}

.sem-servidor svg,
.login-venceu svg {
  color: var(--aviso);
}

a {
  font-weight: 700;
}
</style>

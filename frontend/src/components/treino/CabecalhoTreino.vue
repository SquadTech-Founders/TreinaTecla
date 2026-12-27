<script setup lang="ts">
// Cabeçalho da aula, do treino, do teste e dos jogos (telas 08 a 10 dos mockups). Toma o lugar do menu
// principal, para nada distrair: sair, o nome do módulo, o aviso de gravação
// (privacidade, doc 01, seção 17), pausar e o tema.
import { computed } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import BotaoTema from '@/components/layout/BotaoTema.vue'

const props = defineProps<{
  titulo: string
  /** As teclas estão sendo capturadas agora? */
  gravando: boolean
  /** O texto do botão que volta: "Sair", "Jornada", "Desistir". */
  sair?: string
  /** O nome da rota desse botão, quando não é a Jornada. */
  saida?: string
  /** Há uma rodada em andamento (mostra o botão de pausar). O teste não tem esse botão. */
  emRodada: boolean
  /** Já digitou alguma coisa nesta rodada: o botão diz Continuar em vez de Começar. */
  comecou: boolean
}>()

const emit = defineEmits<{ alternarPausa: [] }>()

const TEXTOS = {
  sair: 'Sair',
  gravando: 'Gravando teclas só nesta área',
  parado: 'Nada sendo gravado agora',
  pausar: 'Pausar',
  comecar: 'Começar',
  continuar: 'Continuar',
}

const textoDoBotao = computed(() => {
  if (props.gravando) return TEXTOS.pausar
  return props.comecou ? TEXTOS.continuar : TEXTOS.comecar
})
</script>

<template>
  <header class="cabecalho">
    <BotaoAcao :to="{ name: saida ?? 'jornada' }" variante="secundario">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      {{ sair ?? TEXTOS.sair }}
    </BotaoAcao>

    <h1>{{ titulo }}</h1>

    <p class="gravacao" :class="{ ativa: gravando }">
      <span class="bolinha" aria-hidden="true"></span>
      {{ gravando ? TEXTOS.gravando : TEXTOS.parado }}
    </p>

    <!-- mousedown.prevent: o clique não pode tirar o foco da área antes da hora, senão
         ela pausaria sozinha e este mesmo clique já mandaria continuar -->
    <BotaoAcao
      v-if="emRodada"
      variante="secundario"
      @mousedown.prevent
      @click="emit('alternarPausa')"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path v-if="gravando" d="M6 5h4v14H6zM14 5h4v14h-4z" />
        <path v-else d="M7 4l13 8-13 8z" />
      </svg>
      {{ textoDoBotao }}
    </BotaoAcao>

    <BotaoTema />
  </header>
</template>

<style scoped>
.cabecalho {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  padding: 14px 32px;
  border-bottom: 1px solid var(--borda);
  background: var(--painel);
}

h1 {
  flex: 1 1 300px;
  margin: 0;
  font-size: 18px;
}

.gravacao {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 7px 12px;
  border-radius: 20px;
  background: var(--painel2);
  color: var(--texto2);
  font-size: 13px;
  font-weight: 700;
}

.gravacao.ativa {
  background: var(--erro-fundo);
  color: var(--erro);
}

.bolinha {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}
</style>

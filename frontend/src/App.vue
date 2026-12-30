<script setup lang="ts">
// Moldura de todas as telas: cabeçalho, a tela da rota atual e o rodapé.
// A tela de treino é a exceção: ela traz o próprio cabeçalho (CabecalhoTreino).
//
// Para quem não usa o mouse (H30): o primeiro Tab de cada tela é "Pular pro conteúdo" e, na troca de
// tela, o foco vai para o conteúdo novo e o leitor de tela diz o nome dela. Num site comum, o
// navegador faz isso sozinho ao carregar a página; aqui a página nunca recarrega.
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'

import CabecalhoApp from '@/components/layout/CabecalhoApp.vue'
import RodapeApp from '@/components/layout/RodapeApp.vue'

const PULAR = 'Pular pro conteúdo'

const route = useRoute()
const conteudo = useTemplateRef('conteudo')
/** O que o leitor de tela diz. Na primeira tela, nada: ele já lê o título da aba. */
const telaNova = ref('')

watch(
  () => route.name,
  async () => {
    telaNova.value = route.meta.titulo
    await nextTick()
    // A tela que já escolheu onde pôr o foco (o campo do treino, por exemplo) fica com ele
    if (!conteudo.value?.contains(document.activeElement)) {
      conteudo.value?.focus({ preventScroll: true })
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="pagina">
    <a href="#conteudo" class="pular" @click.prevent="conteudo?.focus()">{{ PULAR }}</a>
    <CabecalhoApp v-if="route.meta.area !== 'treino'" />
    <main id="conteudo" ref="conteudo" class="conteudo" tabindex="-1">
      <RouterView />
    </main>
    <RodapeApp />
    <p class="so-leitor" aria-live="polite">{{ telaNova }}</p>
  </div>
</template>

<style scoped>
/* O rodapé fica no pé da janela mesmo quando a tela tem pouco conteúdo */
.pagina {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.conteudo {
  flex: 1;
  outline: none; /* o foco aqui é só o ponto de partida do próximo Tab */
}

/* Fica fora da tela até receber o foco */
.pular {
  position: absolute;
  z-index: 10;
  top: 8px;
  left: 8px;
  padding: 12px 18px;
  border-radius: var(--raio-m);
  background: var(--roxo-botao);
  color: var(--texto-no-roxo);
  font-size: 15px;
  font-weight: 700;
}

.pular:not(:focus) {
  transform: translateY(-200%);
}
</style>

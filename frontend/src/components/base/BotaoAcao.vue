<script setup lang="ts">
// Botão padrão do app. Com "to", vira um link do Vue Router (leva para outra
// tela); sem "to", é um <button> de verdade (faz uma ação, como "Tentar de novo").
// Assim o visual é um só, mas o HTML continua certo para teclado e leitor de tela.
import { RouterLink, type RouteLocationRaw } from 'vue-router'

withDefaults(
  defineProps<{
    /** Para onde o link leva. Sem ele, o componente é um <button>. */
    to?: RouteLocationRaw
    /**
     * primario: fundo roxo · secundario: fundo do painel · contorno: borda e texto roxos ·
     * perigo: vermelho, para o que não tem volta
     */
    variante?: 'primario' | 'secundario' | 'contorno' | 'perigo'
    /** Versão maior, para a chamada principal da página inicial */
    grande?: boolean
  }>(),
  { variante: 'primario', grande: false },
)
</script>

<template>
  <RouterLink v-if="to" :to="to" class="botao" :class="[variante, { grande }]">
    <slot />
  </RouterLink>
  <button v-else type="button" class="botao" :class="[variante, { grande }]">
    <slot />
  </button>
</template>

<style scoped>
.botao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px; /* alvo de clique confortável */
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: var(--raio-m);
  font-family: var(--fonte-texto);
  font-size: 15px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.grande {
  min-height: 52px;
  padding: 0 26px;
  font-size: 16px;
}

.primario {
  background: var(--roxo-botao);
  color: var(--texto-no-roxo);
}

.primario:hover {
  background: var(--roxo-hover);
}

.secundario {
  border-color: var(--borda);
  background: var(--painel);
  color: var(--texto);
}

.secundario:hover {
  border-color: var(--roxo-borda);
}

.contorno {
  border-color: var(--roxo-borda);
  background: transparent;
  color: var(--roxo-texto);
}

.contorno:hover {
  background: var(--roxo-fundo);
}

.perigo {
  border-color: var(--erro);
  background: var(--erro-fundo);
  color: var(--erro);
}

.perigo:hover {
  text-decoration: underline;
}

.botao:disabled {
  opacity: 0.5;
  text-decoration: none;
  cursor: not-allowed;
}

/* Ícones dentro do botão acompanham o tamanho do texto */
.botao :deep(svg) {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
</style>

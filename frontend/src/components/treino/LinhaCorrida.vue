<script setup lang="ts">
// O texto em linha, com o cursor andando: o desenho da linha corrida, do teste e da revisão.
import { chaveDaLetra, classesDaLetra, type PropsDoDesenho } from './letras'

defineProps<PropsDoDesenho>()
</script>

<template>
  <p id="texto-treino" class="texto" :class="{ teste }" :style="{ '--escala': escala }">
    <span v-for="(item, i) in itens" :key="i" class="item" :class="{ motor: item.motor }"
      ><span
        v-for="{ letra, posicao } in item.letras"
        :key="chaveDaLetra(digitacao, posicao)"
        class="letra"
        :class="[classesDaLetra(digitacao, posicao), { espaco: letra === ' ' }]"
        >{{ letra }}</span
      ></span
    >
  </p>
</template>

<style scoped src="./letras.css"></style>
<style scoped>
.texto {
  margin: 0;
  color: var(--texto2);
  font-family: var(--fonte-digitacao);
  font-size: calc(34px * var(--escala));
  line-height: 1.7;
  letter-spacing: 1px;
  /* Sem isto, o Chrome não apaga o pontilhado da última linha na pausa */
  will-change: opacity;
}

/* Cada item é um bloco: a linha nunca quebra no meio dele */
.item {
  display: inline-block;
  white-space: pre;
}

.espaco {
  padding-right: 6px;
}

/* Tela baixa (notebook): texto, mãos e teclado precisam aparecer juntos */
@media (max-height: 840px) {
  .texto {
    font-size: calc(28px * var(--escala));
    line-height: 1.55;
  }

  /* O texto do teste chega a 4 linhas: menor, o teclado inteiro continua na tela */
  .texto.teste {
    font-size: calc(25px * var(--escala));
    line-height: 1.5;
  }
}
</style>

<script setup lang="ts">
// Os modos de um jogo: um cartão por modo, com o recorde dele. O cartão inteiro é o link.
import { computed, onMounted, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { formatarPontos } from '@/formatos'
import { modoAberto, recordeDe, type JogoDoCatalogo } from '@/jogos/catalogo'
import type { PedidoDeConteudo } from '@/jogos/tipos'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{
  jogo: JogoDoCatalogo
  /** O que a pessoa já aprendeu: tem modo que precisa das duas mãos ou de mais palavras. */
  pedido: PedidoDeConteudo
}>()

const TEXTOS = {
  titulo: 'Como você quer jogar?',
  explicacao: 'Cada modo tem o seu recorde. Em todos, errar custa mais que demorar.',
  recorde: 'Seu recorde:',
}

const progresso = useProgressoStore()
const modos = computed(() =>
  props.jogo.modos.map((modo) => ({
    ...modo,
    aberto: modoAberto(modo, props.pedido),
    recorde: recordeDe(progresso.sessoes, modo.regras.id),
  })),
)

// Quem voltou de uma partida perdeu o foco com ela: ele vem para o começo da escolha
const titulo = useTemplateRef('titulo')
onMounted(() => titulo.value?.focus())
</script>

<template>
  <section class="escolha" aria-labelledby="titulo-modos">
    <h2 id="titulo-modos" ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h2>
    <p>{{ TEXTOS.explicacao }}</p>
    <ul>
      <li v-for="{ endereco, nome, descricao, trava, aberto, recorde } in modos" :key="endereco">
        <component
          :is="aberto ? RouterLink : 'div'"
          class="modo"
          v-bind="aberto ? { to: { name: jogo.id, query: { modo: endereco } } } : {}"
        >
          <h3>{{ nome }}</h3>
          <p>{{ descricao }}</p>
          <p v-if="!aberto" class="trancado">{{ trava?.aviso }}</p>
          <p v-else-if="recorde !== null">
            {{ TEXTOS.recorde }} <strong>{{ formatarPontos(recorde) }}</strong>
          </p>
        </component>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.escolha {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

h2 {
  margin: 0;
  font-size: 28px;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 15px;
  line-height: 1.5;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 14px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.modo {
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
  height: 100%;
  min-height: 150px;
  padding: 18px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
  color: var(--texto);
  text-decoration: none;
}

a.modo {
  border-color: var(--roxo-borda);
}

a.modo:hover {
  border-color: var(--roxo);
  background: var(--roxo-fundo);
}

div.modo {
  border-style: dashed;
}

h3 {
  margin: 0;
  font-family: var(--fonte-titulo);
  font-size: 20px;
}

/* O recorde e a trava ficam no pé do cartão, alinhados entre os vizinhos */
.modo p:nth-of-type(2) {
  margin-top: auto;
}

strong,
.trancado {
  color: var(--texto);
}
</style>

<script setup lang="ts" generic="T extends string">
// Uma escolha entre poucas opções, em botões lado a lado: tema, tamanho do texto, posição das
// mãos. Vale no clique, sem "Salvar".
import { useId } from 'vue'

defineProps<{
  titulo: string
  opcoes: readonly { valor: T; texto: string }[]
}>()

const escolhida = defineModel<T>({ required: true })

const id = useId()
</script>

<template>
  <div class="grupo">
    <p :id="id" class="titulo">{{ titulo }}</p>
    <div class="opcoes" role="group" :aria-labelledby="id">
      <button
        v-for="{ valor, texto } in opcoes"
        :key="valor"
        type="button"
        :aria-pressed="valor === escolhida"
        @click="escolhida = valor"
      >
        {{ texto }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.grupo {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.titulo {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.opcoes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

button {
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
  background: var(--painel);
  color: var(--texto);
  font-family: var(--fonte-texto);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

button:disabled {
  color: var(--texto2);
  cursor: not-allowed;
}

button:enabled:hover {
  border-color: var(--roxo-borda);
}

button[aria-pressed='true'] {
  border-color: var(--roxo);
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
}
</style>

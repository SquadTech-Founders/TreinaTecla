<script setup lang="ts">
// Campo de texto com rótulo, dica e erro. O que mais vier (type, placeholder, autocomplete)
// passa direto para o <input>. O erro e a dica ficam ligados ao campo, então o leitor de
// tela lê os dois junto com o rótulo.
import { computed, useId } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  rotulo: string
  /** O que está errado. Aparece no lugar da dica e pinta a borda. */
  erro?: string
  dica?: string
}>()

const valor = defineModel<string>({ required: true })

const id = useId()
const recado = computed(() => props.erro ?? props.dica)
</script>

<template>
  <div class="campo">
    <label :for="id">{{ rotulo }}</label>
    <input
      :id="id"
      v-model="valor"
      v-bind="$attrs"
      :aria-invalid="erro ? 'true' : undefined"
      :aria-describedby="recado ? `${id}-recado` : undefined"
    />
    <p v-if="recado" :id="`${id}-recado`" class="recado" :class="{ erro }">{{ recado }}</p>
  </div>
</template>

<style scoped>
.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

label {
  font-size: 14px;
  font-weight: 700;
}

input {
  min-height: 46px;
  padding: 0 14px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-p);
  background: var(--fundo);
  color: var(--texto);
  font-family: var(--fonte-texto);
  font-size: 16px; /* menor que isso, o celular dá zoom sozinho ao tocar no campo */
}

input::placeholder {
  color: var(--texto2);
}

input[aria-invalid='true'] {
  border-color: var(--erro);
}

.recado {
  margin: 0;
  color: var(--texto2);
  font-size: 12px;
  line-height: 1.5;
}

.recado.erro {
  color: var(--erro);
  font-size: 13px;
}
</style>

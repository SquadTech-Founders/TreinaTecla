<script setup lang="ts">
// Caixinha de marcar com rótulo, dica e erro. Irmã do CampoTexto: o erro aparece no lugar da
// dica, e o leitor de tela lê o recado junto com o rótulo.
import { useId } from 'vue'

defineOptions({ inheritAttrs: false })

defineProps<{
  /** Só o texto. Rótulo com link vai no slot. */
  rotulo?: string
  dica: string
  erro?: string
}>()

const marcado = defineModel<boolean>({ required: true })

const id = useId()
</script>

<template>
  <div class="marcar">
    <input
      :id="id"
      v-model="marcado"
      v-bind="$attrs"
      type="checkbox"
      :aria-invalid="erro ? 'true' : undefined"
      :aria-describedby="`${id}-recado`"
    />
    <div>
      <label :for="id"
        ><slot>{{ rotulo }}</slot></label
      >
      <p :id="`${id}-recado`" :class="{ erro }">{{ erro ?? dica }}</p>
    </div>
  </div>
</template>

<style scoped>
.marcar {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

input {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--roxo);
}

label {
  font-size: 14px;
  line-height: 20px;
}

p {
  margin: 2px 0 0;
  color: var(--texto2);
  font-size: 12px;
  line-height: 1.5;
}

p.erro {
  color: var(--erro);
  font-size: 13px;
}
</style>

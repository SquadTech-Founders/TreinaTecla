<script setup lang="ts">
// "Saiu S, mas aqui é D. O cursor espera." ou o aviso de Shift, Caps Lock e acento. Quem decide o
// que dizer é o useRecado.
defineProps<{
  aviso: string | null
  erro: { saiu: string; era: string } | null
}>()

const TEXTOS = {
  saiu: 'Saiu',
  masAquiE: ', mas aqui é',
  cursorEspera: '. O cursor espera.',
}
</script>

<template>
  <p class="recado" role="status">
    <span v-if="aviso" class="aviso">{{ aviso }}</span>
    <template v-else-if="erro">
      {{ TEXTOS.saiu }} <kbd class="saiu">{{ erro.saiu }}</kbd
      >{{ TEXTOS.masAquiE }} <kbd>{{ erro.era }}</kbd
      >{{ TEXTOS.cursorEspera }}
    </template>
  </p>
</template>

<style scoped>
.recado {
  margin: 0;
  color: var(--texto2);
  font-size: 16px;
}

.recado kbd {
  color: var(--texto);
  font-family: var(--fonte-digitacao);
  font-weight: 700;
}

.recado .saiu {
  color: var(--erro);
}

.aviso {
  display: inline-block;
  padding: 8px 12px;
  border-radius: var(--raio-p);
  background: var(--aviso-fundo);
  color: var(--aviso);
  font-size: 14px;
  font-weight: 700;
}
</style>

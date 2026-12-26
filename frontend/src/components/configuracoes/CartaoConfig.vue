<script setup lang="ts">
// A moldura de cada assunto da tela Configurações.
defineProps<{ titulo: string }>()
</script>

<template>
  <section class="cartao">
    <h2>{{ titulo }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.cartao {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding: 22px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

h2 {
  margin: 0;
  font-size: 20px;
}
</style>

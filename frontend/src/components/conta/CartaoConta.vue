<script setup lang="ts">
// O cartão no meio da tela, com título: a moldura de "Esqueci minha senha" e das telas que
// abrem pelo link de um e-mail.
defineProps<{ titulo: string }>()
</script>

<template>
  <div class="tela">
    <section class="cartao">
      <h1>{{ titulo }}</h1>
      <slot />
    </section>
  </div>
</template>

<style scoped>
.tela {
  max-width: 520px;
  margin: 0 auto;
  padding: 56px 20px;
}

.cartao {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 28px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

h1 {
  margin: 0;
  font-size: 28px;
  line-height: 1.2;
  text-wrap: balance; /* sem uma palavra (ou um emoji) sozinha na segunda linha */
}

@media (max-width: 640px) {
  .tela {
    padding: 32px 20px;
  }

  .cartao {
    padding: 20px;
  }
}
</style>

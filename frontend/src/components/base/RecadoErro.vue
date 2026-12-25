<script setup lang="ts">
// O recado de um erro que não é de um campo só ("E-mail ou senha não batem."), embaixo do
// formulário. O leitor de tela lê na hora em que ele aparece.
</script>

<template>
  <p class="recado-erro" role="alert"><slot /></p>
</template>

<style scoped>
.recado-erro {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid var(--erro);
  border-radius: var(--raio-m);
  background: var(--erro-fundo);
  font-size: 14px;
  line-height: 1.5;
}
</style>

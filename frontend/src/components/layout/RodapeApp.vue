<script setup lang="ts">
// Rodapé de todas as telas, tudo centralizado (DEC-081): a assinatura do
// produto (DEC-056) com o logo da SquadTech e, logo abaixo, os links fixos.
import { RouterLink } from 'vue-router'

import logoSquadTech from '@/assets/squadtech.png'
</script>

<template>
  <footer class="rodape">
    <p class="assinatura">
      <img :src="logoSquadTech" alt="" width="26" height="26" />
      <span>TreinaTecla · um produto <strong>SquadTech Founders</strong></span>
    </p>
    <nav aria-label="Rodapé">
      <RouterLink :to="{ name: 'sobre' }">Sobre</RouterLink>
      ·
      <RouterLink :to="{ name: 'privacidade' }">Privacidade</RouterLink>
      ·
      <RouterLink :to="{ name: 'termos' }">Termos</RouterLink>
    </nav>
  </footer>
</template>

<style scoped>
.rodape {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px 32px 28px;
  border-top: 1px solid var(--borda);
  color: var(--texto2);
  font-size: 13px;
  text-align: center;
}

.assinatura {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0;
}

.assinatura img {
  object-fit: contain;
}

strong {
  color: var(--texto);
}
</style>

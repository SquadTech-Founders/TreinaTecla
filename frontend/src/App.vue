<script setup lang="ts">
// Tela provisória (H01 e H02b): logo, os módulos vindos da API e a assinatura.
// O layout de verdade (menu, tema claro/escuro, rotas) chega na H03.
import ListaModulos from '@/components/ListaModulos.vue'
</script>

<template>
  <main class="provisoria">
    <header class="topo">
      <!-- Logo do TreinaTecla (DEC-041), o mesmo desenho do favicon -->
      <svg class="marca" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="8" y="14" width="84" height="80" rx="18" fill="#7a16ad" />
        <rect x="8" y="6" width="84" height="78" rx="18" fill="#b829f7" />
        <rect x="31" y="24" width="38" height="9" rx="1.5" fill="#fff" />
        <rect x="45.5" y="24" width="9" height="36" rx="1.5" fill="#fff" />
        <rect x="38" y="68" width="24" height="5" rx="2.5" fill="#fff" />
      </svg>
      <h1>Treina<span class="destaque">Tecla</span></h1>
      <p>Em construção · Marco M0 — Fundação</p>
    </header>

    <ListaModulos />

    <p class="rodape">um produto <strong>SquadTech Founders</strong></p>
  </main>
</template>

<style>
/* Provisório: o tema com variáveis CSS (escuro e claro) chega na H03 */
body {
  margin: 0;
  background: #000;
  color: #fff;
  font-family: Arial, sans-serif;
}
</style>

<style scoped>
.provisoria {
  box-sizing: border-box;
  max-width: 720px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 48px 24px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.topo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.marca {
  width: 96px;
  height: 96px;
}

h1 {
  margin: 16px 0 0;
  font-family: 'Chakra Petch', Arial, sans-serif;
  font-size: 40px;
}

.destaque {
  color: #b829f7;
}

.topo p {
  margin: 0;
  color: #9ca3af;
}

.rodape {
  margin: 0;
  color: #9ca3af;
  font-size: 14px;
  text-align: center;
}
</style>

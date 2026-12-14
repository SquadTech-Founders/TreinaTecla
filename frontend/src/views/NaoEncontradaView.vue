<script setup lang="ts">
// Página para qualquer endereço que não existe (rota "nao-encontrada").
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Ih, essa página não existe \u{1F914}',
  explicacao:
    'Deve ter sido um erro de digitação no endereço. Acontece até com quem treina todo dia!',
  voltarAoInicio: 'Voltar pro início',
}
</script>

<template>
  <div class="nao-encontrada">
    <CaixaAviso :titulo="TEXTOS.titulo" tag-titulo="h1">
      <template #icone>
        <!-- Lupa -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 5 5" />
        </svg>
      </template>
      {{ TEXTOS.explicacao }}
      <template #acoes>
        <BotaoAcao :to="{ name: 'inicio' }">{{ TEXTOS.voltarAoInicio }}</BotaoAcao>
      </template>
    </CaixaAviso>
  </div>
</template>

<style scoped>
.nao-encontrada {
  max-width: 760px;
  margin: 0 auto;
  padding: 48px 32px;
}
</style>

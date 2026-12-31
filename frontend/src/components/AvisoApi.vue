<script setup lang="ts">
// Aviso de que a API não respondeu (DEC-072), com o botão "Tentar de novo".
// Usado em toda tela que busca dados do backend (Jornada e Treino).
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'

defineProps<{
  /** "h1" quando o aviso é a tela inteira. */
  tagTitulo?: 'h1'
}>()
const emit = defineEmits<{ tentar: [] }>()

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Opa, a API não respondeu \u{1F605}',
  dicaAntes: 'Confere se o banco (',
  comandoBanco: 'docker compose up -d --wait',
  dicaDepois: ') e o backend (porta 8080) estão rodando.',
  tentarDeNovo: 'Tentar de novo',
}
</script>

<template>
  <CaixaAviso :titulo="TEXTOS.titulo" :tag-titulo="tagTitulo" role="alert">
    <template #icone>
      <!-- Tomada desligada, cortada por um risco -->
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M9 2v4M15 2v4" stroke-linecap="round" />
        <path d="M6 6h12v4a6 6 0 0 1-12 0z" stroke-linejoin="round" />
        <path d="M12 16v6" stroke-linecap="round" />
        <path d="M3 3l18 18" stroke-linecap="round" />
      </svg>
    </template>
    {{ TEXTOS.dicaAntes }}<code>{{ TEXTOS.comandoBanco }}</code
    >{{ TEXTOS.dicaDepois }}
    <template #acoes>
      <BotaoAcao @click="emit('tentar')">
        <!-- Seta girando: buscar de novo -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="M20 12a8 8 0 1 1-2.34-5.66" stroke-linecap="round" />
          <path d="M20 4v4h-4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        {{ TEXTOS.tentarDeNovo }}
      </BotaoAcao>
    </template>
  </CaixaAviso>
</template>

<style scoped>
code {
  padding: 2px 6px;
  border: 1px solid var(--borda);
  border-radius: 6px;
  background: var(--painel2);
  color: var(--texto);
  font-family: var(--fonte-digitacao);
  font-size: 13px;
}
</style>

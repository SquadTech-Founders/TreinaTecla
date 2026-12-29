<script setup lang="ts">
// "Em quantos dias você conseguiu?": a única coisa que o app sabe de uma missão é o que a pessoa
// conta. Vale no clique, e dá para trocar.
import GrupoOpcoes from '@/components/base/GrupoOpcoes.vue'
import {
  OPCOES_DA_MISSAO,
  PERGUNTA_DA_MISSAO,
  recadoDaResposta,
  type SemanaDeMissao,
} from '@/curso/missoes'
import type { RespostaDaMissao } from '@/progresso/formato'

defineProps<{
  semana: SemanaDeMissao
  /** A semana de agora, quando a pergunta é sobre a passada. */
  seguinte?: SemanaDeMissao
}>()
const emit = defineEmits<{ respondeu: [resposta: RespostaDaMissao] }>()

/** O '' é o começo, com nenhum botão marcado. */
function responder(resposta: RespostaDaMissao | '') {
  if (resposta) emit('respondeu', resposta)
}
</script>

<template>
  <GrupoOpcoes
    :titulo="PERGUNTA_DA_MISSAO"
    :opcoes="OPCOES_DA_MISSAO"
    :model-value="semana.resposta ?? ''"
    @update:model-value="responder"
  />
  <!-- role="status": quem usa leitor de tela ouve o recado quando ele troca -->
  <p role="status" :class="{ respondida: semana.resposta }">
    {{ recadoDaResposta(semana, seguinte) }}
  </p>
</template>

<style scoped>
p {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

.respondida {
  color: var(--texto);
  font-size: 15px;
}
</style>

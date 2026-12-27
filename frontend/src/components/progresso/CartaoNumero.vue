<script setup lang="ts">
// Um número grande da tela Progresso, com uma linha embaixo.
defineProps<{
  titulo: string
  valor: string
  detalhe: string
  /** Subiu: a linha de baixo fica verde. Cair é normal quando chega tecla nova, então não fica vermelho. */
  subiu?: boolean
}>()
</script>

<template>
  <div class="numero">
    <dt>{{ titulo }}</dt>
    <dd class="valor">{{ valor }}</dd>
    <dd class="detalhe" :class="{ subiu }">{{ detalhe }}</dd>
  </div>
</template>

<style scoped>
.numero {
  padding: 18px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

dt,
.detalhe {
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.4;
}

dd {
  margin: 0;
}

.valor {
  margin: 6px 0 2px;
  font-family: var(--fonte-titulo);
  font-size: 32px;
  font-weight: 700;
}

.detalhe.subiu {
  color: var(--sucesso);
  font-weight: 700;
}
</style>

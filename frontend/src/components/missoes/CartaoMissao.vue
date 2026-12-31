<script setup lang="ts">
// Uma missão: o selo, o prazo, o que é para fazer e, no espaço de baixo, a pergunta da semana.
import type { Missao } from '@/curso/missoes'

defineProps<{
  missao: Missao
  /** "Missão da semana" */
  selo: string
  /** "termina quinta" */
  prazo: string
}>()
</script>

<template>
  <section class="missao">
    <div class="topo">
      <span class="selo">{{ selo }}</span>
      <span class="prazo">{{ prazo }}</span>
    </div>
    <h2>{{ missao.titulo }}</h2>
    <p>
      {{ missao.antes }}
      <template v-if="missao.teclas">
        <strong>{{ missao.teclas }}</strong> {{ missao.depois }}
      </template>
    </p>
    <slot />
  </section>
</template>

<style scoped>
.missao {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 26px;
  border: 2px solid var(--roxo-borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.selo {
  padding: 6px 12px;
  border-radius: 20px;
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
  font-size: 13px;
  font-weight: 700;
}

.prazo {
  color: var(--texto2);
  font-size: 13px;
}

h2 {
  margin: 0;
  font-size: 26px;
  line-height: 1.25;
}

p {
  margin: 0;
  font-size: 16px;
  line-height: 1.6;
}

strong {
  font-family: var(--fonte-digitacao);
}

@media (max-width: 640px) {
  .missao {
    padding: 20px;
  }
}
</style>

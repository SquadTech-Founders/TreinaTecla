<script setup lang="ts">
// O topo da aula: os seis passos do módulo (tela 08 dos mockups) e as duplas de teclas,
// com o "feito" verde em cada uma já praticada (DEC-170).
import { PASSOS_DO_MODULO, type Dupla } from '@/curso/aula'
import { nomeTecla } from '@/motor'

defineProps<{
  /** O passo de agora: posição em PASSOS_DO_MODULO. */
  atual: number
  duplas: readonly Dupla[]
  /** Uma por dupla: já foi praticada? */
  feitas: readonly boolean[]
}>()

const TEXTOS = {
  passos: 'Etapas do módulo',
  duplas: 'Teclas da aula',
  feito: 'feito',
}
</script>

<template>
  <div class="topo">
    <div class="dentro">
      <ol :aria-label="TEXTOS.passos" class="passos">
        <li
          v-for="(passo, i) in PASSOS_DO_MODULO"
          :key="passo"
          :class="{ atual: i === atual }"
          :aria-current="i === atual ? 'step' : undefined"
        >
          {{ i + 1 }} · {{ passo }}
        </li>
      </ol>
      <ul :aria-label="TEXTOS.duplas" class="duplas">
        <li v-for="(dupla, i) in duplas" :key="i" :class="{ feita: feitas[i] }">
          {{ dupla.teclas.map(nomeTecla).join(' ') }}
          <template v-if="feitas[i]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
              aria-hidden="true"
            >
              <path d="M5 12l5 5 9-10" />
            </svg>
            <span class="so-leitor">{{ TEXTOS.feito }}</span>
          </template>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.topo {
  border-bottom: 1px solid var(--borda);
  background: var(--painel);
}

.dentro {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 20px;
  max-width: 1280px;
  margin: 0 auto;
  padding: 12px 32px;
}

ol,
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  font-weight: 700;
}

li {
  padding: 7px 12px;
  border-radius: 20px;
  background: var(--painel2);
  color: var(--texto2);
}

.passos .atual {
  background: var(--roxo-botao);
  color: var(--texto-no-roxo);
}

.duplas li {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--fonte-digitacao);
}

/* Tela baixa (notebook): sobra mais espaço para o teclado */
@media (max-height: 840px) {
  .dentro {
    padding: 6px 32px;
  }

  li {
    padding: 4px 12px;
  }
}

.duplas .feita {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

svg {
  width: 14px;
  height: 14px;
}
</style>

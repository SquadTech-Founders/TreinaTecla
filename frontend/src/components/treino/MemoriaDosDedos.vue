<script setup lang="ts">
// A sequência aparece, some, e a pessoa digita de cabeça, uma caixinha por letra. O tempo na tela é
// do useSequenciaNaTela. Errou duas vezes seguidas a mesma letra: ela aparece na caixinha.
import { computed } from 'vue'

import { formatarNumero } from '@/formatos'
import { chaveDaLetra, classesDaLetra, type PropsDoDesenho } from './letras'

const props = defineProps<PropsDoDesenho>()

const TEXTOS = {
  olha: (ms: number) => `1 · Olha bem (${formatarNumero(ms / 1000)} segundos)`,
  digita: '2 · Digita de memória',
  guarda: 'Guarda essa na cabeça.',
  sumiu: 'Sumiu! Agora é com a sua memória.',
  exercicio: 'exercício motor (não é palavra)',
}

const letras = computed(() => props.itens[props.atual]!.letras)
const feitas = computed(
  () => letras.value.filter(({ posicao }) => posicao < props.digitacao.posicao).length,
)

/** Só a já digitada ou, depois de errar seguido, a da vez. */
function aparece(posicao: number): boolean {
  const { posicao: cursor } = props.digitacao
  return posicao < cursor || (posicao === cursor && props.travou)
}
</script>

<template>
  <div class="memoria" :style="{ '--escala': escala }">
    <div class="olha" :class="{ vez: mostrando }">
      <h2>{{ TEXTOS.olha(mostraMs) }}</h2>
      <p id="texto-treino" class="sequencia" :class="{ sumiu: !mostrando }">
        <span v-for="{ letra, posicao } in letras" :key="posicao">{{
          mostrando ? letra : '?'
        }}</span>
      </p>
      <p>{{ mostrando ? TEXTOS.guarda : TEXTOS.sumiu }}</p>
    </div>
    <div class="digita" :class="{ vez: !mostrando }">
      <h2>{{ TEXTOS.digita }}</h2>
      <div
        class="caixinhas"
        role="img"
        :aria-label="`${feitas} de ${letras.length} letras digitadas`"
      >
        <span
          v-for="{ letra, posicao } in letras"
          :key="chaveDaLetra(digitacao, posicao)"
          class="letra"
          :class="mostrando ? {} : classesDaLetra(digitacao, posicao)"
          >{{ aparece(posicao) ? letra : '' }}</span
        >
      </div>
      <p>Sequência {{ atual + 1 }} de {{ itens.length }} · {{ TEXTOS.exercicio }}</p>
    </div>
  </div>
</template>

<style scoped src="./letras.css"></style>
<style scoped>
.memoria {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.olha,
.digita {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.olha {
  flex: 0 1 280px;
  padding: 18px;
  border-radius: 14px;
  background: var(--painel2);
}

.digita {
  flex: 1 1 400px;
  justify-content: center;
}

h2 {
  margin: 0;
  color: var(--texto2);
  font-family: var(--fonte-texto);
  font-size: 13px;
  text-transform: uppercase;
}

/* De quem é a vez: olhar ou digitar */
.vez h2 {
  color: var(--roxo-texto);
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
}

.sequencia {
  display: flex;
  gap: 4px;
  color: var(--texto);
  font-family: var(--fonte-digitacao);
  font-size: calc(34px * var(--escala));
  font-weight: 700;
}

.sumiu {
  opacity: 0.35;
}

.caixinhas {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-family: var(--fonte-digitacao);
  font-size: calc(36px * var(--escala));
  font-weight: 700;
}

.letra {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 76px;
  border: 2px dashed var(--borda);
  border-radius: 12px;
}

.letra.feita {
  border: 2px solid var(--sucesso);
  background: var(--sucesso-fundo);
}

.letra.teve-erro {
  border-color: var(--erro);
}

.letra.atual {
  border: 3px solid var(--roxo);
}

.letra.atual.errada {
  border-color: var(--erro);
}

/* Tela baixa (notebook) */
@media (max-height: 840px) {
  .olha {
    padding: 12px 16px;
  }

  .letra {
    width: 54px;
    height: 60px;
  }
}
</style>

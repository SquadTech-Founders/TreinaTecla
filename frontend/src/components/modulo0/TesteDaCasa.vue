<script setup lang="ts">
// "Testa a casa", a parte 3 do Módulo 0: acende uma tecla da casa por vez, e a pessoa
// aperta com o dedo que a ajuda mostra. Sem nota: errar só faz aparecer um recado, e
// nada é salvo nem vai para as métricas do motor.
//
// Privacidade (RN20): a caixa só escuta o teclado enquanto está com foco, e olha só a
// posição da tecla (event.code). É assim que funciona até num teclado que ainda não
// está em ABNT2: a tecla à direita do L conta como Ç em qualquer layout.
import { computed, onMounted, ref, useTemplateRef } from 'vue'

import AjudaVisual from '@/components/teclado/AjudaVisual.vue'
import { respostaDaTecla, TECLAS_DO_TESTE } from '@/curso/modulo0'
import { rotuloDaTecla } from '@/teclado/abnt2'

const props = defineProps<{
  /** As teclas na ordem em que acendem ('s', ' '...): sequenciaDaCasa. */
  sequencia: readonly string[]
}>()

const emit = defineEmits<{ terminou: [] }>()

const TEXTOS = {
  rotulo: 'Testa a casa',
  semFoco: 'Clica aqui pra continuar: as teclas só contam com esta caixa selecionada.',
  errou: (tecla: string) => `Essa aí foi ${tecla}. A certa é a que tá brilhando.`,
  privacidade: 'A gente só olha qual tecla foi, e só com esta caixa selecionada. Nada é salvo.',
}

/** Quantas teclas da sequência já foram apertadas certo. */
const feitas = ref(0)
/** A tecla errada que acabou de sair, do jeito que está escrita nela ('K', 'espaço'). */
const errada = ref<string | null>(null)
const ouvindo = ref(false)

const alvo = computed(() => props.sequencia[feitas.value])
const recado = computed(() => {
  if (!ouvindo.value) return TEXTOS.semFoco
  return errada.value ? TEXTOS.errou(errada.value === 'espaço' ? 'o espaço' : errada.value) : null
})

const caixa = useTemplateRef('caixa')

// Chegou na parte 3: já dá para apertar, sem precisar clicar
onMounted(() => caixa.value?.focus())

function aoApertar(evento: KeyboardEvent) {
  // Atalhos do navegador e tecla segurada ficam de fora
  if (evento.ctrlKey || evento.altKey || evento.metaKey || evento.repeat || !alvo.value) return
  const resposta = respostaDaTecla(alvo.value, evento.code)
  if (!resposta) return // Tab, Shift, Enter e setas seguem normais
  evento.preventDefault() // o espaço rolaria a página; no Firefox, / e ' abririam a busca

  if (resposta === 'errada') {
    errada.value = rotuloDaTecla(evento.code)
    return
  }
  errada.value = null
  feitas.value++
  if (feitas.value === props.sequencia.length) emit('terminou')
}
</script>

<template>
  <div class="teste">
    <div
      ref="caixa"
      class="caixa"
      :class="{ ouvindo }"
      tabindex="0"
      role="group"
      :aria-label="TEXTOS.rotulo"
      @focus="ouvindo = true"
      @blur="ouvindo = false"
      @keydown="aoApertar"
    >
      <AjudaVisual
        :nivel="1"
        :proxima="alvo"
        :liberadas="TECLAS_DO_TESTE"
        :tem-recado="recado !== null"
      >
        <template #recado>
          <p class="recado" :class="{ errou: errada && ouvindo }" role="status">{{ recado }}</p>
        </template>
        <template #legenda>
          <p class="contador">
            <strong>{{ feitas }}</strong> de {{ sequencia.length }}
          </p>
        </template>
      </AjudaVisual>
    </div>
    <p class="privacidade">{{ TEXTOS.privacidade }}</p>
  </div>
</template>

<style scoped>
.teste {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.caixa {
  padding: 20px 24px;
  border: 2px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
  cursor: pointer;
}

/* A borda roxa mostra que a caixa está escutando (igual à checagem e ao treino) */
.caixa.ouvindo {
  border-color: var(--roxo-borda);
  outline: none;
}

.recado {
  margin: 0;
  color: var(--texto2);
  font-size: 16px;
}

.recado.errou {
  color: var(--texto);
}

.contador {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
}

.contador strong {
  color: var(--texto);
  font-family: var(--fonte-digitacao);
}

.privacidade {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
}
</style>

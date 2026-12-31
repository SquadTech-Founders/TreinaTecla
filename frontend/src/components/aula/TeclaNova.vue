<script setup lang="ts">
// Apresentação de uma tecla nova (tela 08 dos mockups): qual é, qual dedo aperta, o
// movimento e onde ela fica no teclado (P05). Sem nota.
import { computed } from 'vue'

import TecladoVirtual from '@/components/teclado/TecladoVirtual.vue'
import type { TeclaApresentada } from '@/curso/aula'
import { nomeTecla } from '@/motor'
import { codigoDoCaractere } from '@/teclado/abnt2'
import { COR_DO_DEDO, dedoDaTecla, descreverDedo, NOME_DO_DEDO } from '@/teclado/dedos'

const props = defineProps<{
  apresentada: TeclaApresentada
  /** As teclas já apresentadas, contando esta: as outras ficam apagadas no desenho. */
  liberadas: readonly string[]
}>()

const TEXTOS = {
  nova: 'Tecla nova',
  ondeFica: 'Onde fica',
  dedo: 'Dedo',
  mao: 'mão',
  polegar: 'Polegar',
  qualquerMao: 'de qualquer mão',
}

const tecla = computed(() => nomeTecla(props.apresentada.tecla))
const codigo = computed(() => codigoDoCaractere(props.apresentada.tecla)!)
const dono = computed(() => dedoDaTecla(codigo.value)!)
const cor = computed(() => COR_DO_DEDO[dono.value.dedo])
const descricao = computed(
  () => `Teclado ABNT2 com a tecla ${tecla.value} em destaque: ${descreverDedo(dono.value)}.`,
)
</script>

<template>
  <div class="tecla-nova">
    <div class="sobre">
      <p class="etiqueta">{{ TEXTOS.nova }}</p>
      <div class="quem">
        <kbd :class="{ comprida: tecla.length > 1 }" :style="{ color: cor, borderColor: cor }">{{
          tecla
        }}</kbd>
        <p v-if="dono.mao">
          <strong>{{ TEXTOS.dedo }} {{ NOME_DO_DEDO[dono.dedo] }}</strong>
          {{ TEXTOS.mao }} {{ dono.mao }}
        </p>
        <p v-else>
          <strong>{{ TEXTOS.polegar }}</strong>
          {{ TEXTOS.qualquerMao }}
        </p>
      </div>
      <p class="movimento">{{ apresentada.texto }}</p>
      <!-- O botão que segue em frente é da tela -->
      <slot />
    </div>
    <div class="onde">
      <p>{{ TEXTOS.ondeFica }}</p>
      <TecladoVirtual cores :destaque="codigo" :liberadas="liberadas" :descricao="descricao" />
    </div>
  </div>
</template>

<style scoped>
.tecla-nova {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 28px;
}

.sobre {
  flex: 1 1 340px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

p {
  margin: 0;
}

.etiqueta {
  color: var(--roxo-texto);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.quem {
  display: flex;
  align-items: center;
  gap: 20px;
}

kbd {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 120px;
  border: 3px solid;
  border-radius: 24px;
  background: var(--painel);
  font-family: var(--fonte-digitacao);
  font-size: 64px;
  font-weight: 700;
}

/* "espaço" não cabe no tamanho de uma letra */
kbd.comprida {
  font-size: 26px;
}

.quem p {
  color: var(--texto2);
  font-size: 16px;
}

.quem strong {
  display: block;
  margin-bottom: 6px;
  color: var(--texto);
  font-family: var(--fonte-titulo);
  font-size: 26px;
}

.movimento {
  font-size: 17px;
  line-height: 1.6;
}

.onde {
  flex: 999 1 620px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px;
  border: 1px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

.onde p {
  color: var(--texto2);
  font-size: 14px;
}
</style>

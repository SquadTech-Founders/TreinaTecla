<script setup lang="ts">
// "Meta de hoje batida!": aparece no fim da sessão que completou a meta do dia, e só nela. Nas
// outras, não mostra nada.
import ChuvaDeConfete from '@/components/base/ChuvaDeConfete.vue'
import { useEmbalo } from '@/composables/useEmbalo'
import { formatarDias } from '@/formatos'
import { bateuNaUltima, CONFIG_PADRAO } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

const progresso = useProgressoStore()
const embalo = useEmbalo()

// Uma vez só, quando a tela do resultado abre: um treino que chegar de outra aba não apaga a festa
const bateu = bateuNaUltima({ config: CONFIG_PADRAO }, progresso.sessoes)

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Meta de hoje batida! \u{1F525}',
  embalo: (dias: number) => `Seu embalo agora é de ${formatarDias(dias)}.`,
  livre: 'Daqui pra frente é lucro: pode parar ou continuar à vontade.',
}
</script>

<template>
  <section v-if="bateu" class="festa" aria-labelledby="titulo-festa">
    <ChuvaDeConfete />
    <h3 id="titulo-festa">{{ TEXTOS.titulo }}</h3>
    <p>
      <strong>{{ TEXTOS.embalo(embalo) }}</strong> {{ TEXTOS.livre }}
    </p>
  </section>
</template>

<style scoped>
.festa {
  position: relative;
  overflow: hidden;
  padding: 20px 22px;
  border: 2px solid var(--aviso);
  border-radius: var(--raio-g);
  background: var(--aviso-fundo);
}

h3 {
  margin: 0;
  color: var(--aviso);
  font-size: 22px;
}

p {
  margin: 6px 0 0;
  font-size: 16px;
  line-height: 1.5;
}
</style>

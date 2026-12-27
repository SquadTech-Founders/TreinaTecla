<script setup lang="ts">
// O convite por cima da área de digitar quando nada está sendo gravado: "Bora começar?" antes da
// primeira tecla, "Pausado" depois. O botão não faz nada sozinho: o clique sobe até a área, que
// devolve o foco ao campo.
import BotaoAcao from '@/components/base/BotaoAcao.vue'

defineProps<{ comecou: boolean }>()

const TEXTOS = {
  comecarTitulo: 'Bora começar?',
  comecar: 'Clica aqui pra começar',
  pausaTitulo: 'Pausado',
  pausaTexto: 'Nenhuma tecla tá sendo gravada agora.',
  continuar: 'Clica aqui pra continuar',
}
</script>

<template>
  <div class="pausa">
    <div class="pausa-caixa">
      <p class="pausa-titulo">{{ comecou ? TEXTOS.pausaTitulo : TEXTOS.comecarTitulo }}</p>
      <p v-if="comecou" class="pausa-texto">{{ TEXTOS.pausaTexto }}</p>
      <BotaoAcao>{{ comecou ? TEXTOS.continuar : TEXTOS.comecar }}</BotaoAcao>
    </div>
  </div>
</template>

<style scoped>
.pausa {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pausa-caixa {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 14px 24px;
  border-radius: var(--raio-g);
  background: var(--painel);
  text-align: center;
}

.pausa p {
  margin: 0;
}

.pausa-titulo {
  font-family: var(--fonte-titulo);
  font-size: 24px;
  font-weight: 700;
}

.pausa-texto {
  color: var(--texto2);
  font-size: 14px;
}
</style>

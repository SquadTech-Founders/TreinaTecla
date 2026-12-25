<script setup lang="ts">
// A caixinha "Continuar conectado", igual ao entrar e ao terminar a conta.
import CampoMarcar from '@/components/base/CampoMarcar.vue'

const marcado = defineModel<boolean>({ required: true })

const TEXTOS = {
  continuar: 'Continuar conectado neste computador',
  dica: 'Computador da escola ou de outra pessoa? Deixa desmarcado.',
}
</script>

<template>
  <CampoMarcar
    v-model="marcado"
    :rotulo="TEXTOS.continuar"
    :dica="TEXTOS.dica"
    name="continuarConectado"
  />
</template>

<script setup lang="ts">
// Para o computador em que o login venceu e a pessoa não vai (ou não consegue) entrar de novo: por
// exemplo, porque excluiu a conta em outro lugar. Sem isto, a cópia do progresso ficaria presa aqui.
import { computed, nextTick, ref, useTemplateRef } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { formatarTreinos } from '@/formatos'
import { useContaStore } from '@/stores/conta'
import { useProgressoStore } from '@/stores/progresso'

const TEXTOS = {
  abrir: 'Tirar a conta deste navegador',
  dica: 'Excluiu a conta em outro computador, ou não vai mais usar ela aqui? Isto apaga a cópia que ficou neste navegador. Se a conta ainda existe, ela não muda.',
  confirmar: 'Tirar mesmo',
  cancelar: 'Cancelar',
  pronto: 'Pronto, a cópia saiu deste navegador.',
}

const conta = useContaStore()
const progresso = useProgressoStore()

const situacao = ref<'fechado' | 'aberto' | 'pronto'>('fechado')
const raiz = useTemplateRef('raiz')

const venceu = computed(
  () => progresso.dono !== null && !conta.usuario && !conta.conferindo && !conta.semResposta,
)

const vaoSePerder = computed(() => {
  const quantos = progresso.treinosEsperando
  if (quantos === 0) return null
  return `${formatarTreinos(quantos)} ainda não ${quantos === 1 ? 'subiu pra conta e vai' : 'subiram pra conta e vão'} se perder.`
})

async function irPara(nova: 'fechado' | 'aberto' | 'pronto', foco: string) {
  situacao.value = nova
  await nextTick()
  raiz.value?.querySelector<HTMLElement>(foco)?.focus()
}

function tirar() {
  conta.tirarDaqui()
  void irPara('pronto', '.pronto')
}
</script>

<template>
  <div v-if="venceu || situacao === 'pronto'" ref="raiz" class="tirar">
    <p v-if="situacao === 'pronto'" class="pronto" tabindex="-1" role="status">
      {{ TEXTOS.pronto }}
    </p>
    <template v-else>
      <BotaoAcao
        v-if="situacao === 'fechado'"
        variante="secundario"
        class="abrir"
        @click="irPara('aberto', '.confirmar')"
        >{{ TEXTOS.abrir }}</BotaoAcao
      >
      <p class="dica">
        {{ TEXTOS.dica }} <strong v-if="vaoSePerder">{{ vaoSePerder }}</strong>
      </p>
      <div v-if="situacao === 'aberto'" class="acoes" @keydown.esc="irPara('fechado', '.abrir')">
        <BotaoAcao variante="perigo" class="confirmar" @click="tirar">{{
          TEXTOS.confirmar
        }}</BotaoAcao>
        <BotaoAcao variante="secundario" @click="irPara('fechado', '.abrir')">{{
          TEXTOS.cancelar
        }}</BotaoAcao>
      </div>
    </template>
  </div>
</template>

<style scoped src="./perigo.css"></style>

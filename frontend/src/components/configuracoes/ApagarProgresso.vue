<script setup lang="ts">
// Apagar todo o progresso. Não tem volta, então pede para escrever a palavra: um clique sem querer
// não apaga nada. A conta continua; excluir a conta é outra coisa.
import { computed, nextTick, ref, useTemplateRef } from 'vue'

import { SEM_RESPOSTA } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import { useContaStore } from '@/stores/conta'
import { useEnvioStore } from '@/stores/envio'
import { useProgressoStore } from '@/stores/progresso'

const PALAVRA = 'APAGAR'

const TEXTOS = {
  abrir: 'Apagar todo o meu progresso',
  semConta: 'Apaga as aulas, os treinos e os testes deste navegador. Sem volta, hein.',
  comConta:
    'Apaga as aulas, os treinos e os testes da sua conta, em todos os computadores. A conta continua. Sem volta, hein.',
  confirma: `Escreve ${PALAVRA} pra confirmar`,
  apagar: 'Apagar de vez',
  apagando: 'Apagando...',
  cancelar: 'Cancelar',
  venceu: 'Seu login venceu, e nada foi apagado. Entra de novo e tenta outra vez.',
  recarrega: 'Algo mudou em outra aba. Recarrega a página e confere.',
  pronto: 'Pronto, tudo apagado. Quando quiser, é só começar de novo.',
  jornada: 'Ir pra Jornada',
}

const progresso = useProgressoStore()
const conta = useContaStore()
const envio = useEnvioStore()

const situacao = ref<'fechado' | 'aberto' | 'apagando' | 'pronto'>('fechado')
const palavra = ref('')
const erro = ref('')
const raiz = useTemplateRef('raiz')

const confirmou = computed(() => palavra.value.trim().toUpperCase() === PALAVRA)

async function irPara(nova: 'fechado' | 'aberto' | 'pronto', foco: string) {
  situacao.value = nova
  palavra.value = ''
  erro.value = ''
  await nextTick()
  raiz.value?.querySelector<HTMLElement>(foco)?.focus()
}

async function apagar() {
  if (!confirmou.value || situacao.value !== 'aberto') return
  situacao.value = 'apagando'
  erro.value = ''
  try {
    if (await envio.apagarTudo()) return await irPara('pronto', '.pronto')
    erro.value = TEXTOS.recarrega
  } catch {
    const venceu = progresso.dono !== null && !conta.usuario && !conta.semResposta
    erro.value = venceu ? TEXTOS.venceu : SEM_RESPOSTA
  }
  situacao.value = 'aberto'
}
</script>

<template>
  <div ref="raiz" class="apagar">
    <template v-if="situacao === 'pronto'">
      <p class="pronto" tabindex="-1" role="status">{{ TEXTOS.pronto }}</p>
      <BotaoAcao :to="{ name: 'jornada' }" variante="secundario">{{ TEXTOS.jornada }}</BotaoAcao>
    </template>
    <template v-else>
      <BotaoAcao
        v-if="situacao === 'fechado'"
        variante="perigo"
        class="abrir"
        @click="irPara('aberto', 'input')"
        >{{ TEXTOS.abrir }}</BotaoAcao
      >
      <p id="o-que-apaga" class="dica">
        {{ progresso.dono === null ? TEXTOS.semConta : TEXTOS.comConta }}
      </p>
      <form
        v-if="situacao !== 'fechado'"
        novalidate
        aria-describedby="o-que-apaga"
        @submit.prevent="apagar"
        @keydown.esc="irPara('fechado', '.abrir')"
      >
        <CampoTexto
          v-model="palavra"
          :rotulo="TEXTOS.confirma"
          name="confirma"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
        />
        <RecadoErro v-if="erro">{{ erro }}</RecadoErro>
        <div class="acoes">
          <BotaoAcao
            type="submit"
            variante="perigo"
            :disabled="!confirmou"
            :aria-busy="situacao === 'apagando'"
          >
            {{ situacao === 'apagando' ? TEXTOS.apagando : TEXTOS.apagar }}
          </BotaoAcao>
          <BotaoAcao variante="secundario" @click="irPara('fechado', '.abrir')">
            {{ TEXTOS.cancelar }}
          </BotaoAcao>
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped>
.apagar,
form {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

form {
  align-self: stretch;
  align-items: stretch;
}

p {
  margin: 0;
  line-height: 1.5;
}

.dica {
  color: var(--texto2);
  font-size: 13px;
}

.pronto {
  font-size: 15px;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>

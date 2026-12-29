<script setup lang="ts">
// Excluir a conta: apaga tudo do servidor e a cópia deste navegador, na hora e sem volta. Pede as duas
// coisas (escolha do dono): a palavra, contra o clique sem querer, e a senha, contra quem senta num
// computador que ficou aberto. A palavra é só da tela; quem confere a senha é a API.
import { computed, nextTick, ref, useTemplateRef } from 'vue'

import { ErroDaConta, SEM_RESPOSTA } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import { useContaStore } from '@/stores/conta'

const PALAVRA = 'EXCLUIR'

const TEXTOS = {
  abrir: 'Excluir minha conta',
  dica: 'Apaga a sua conta e tudo o que tá nela: nome, e-mail, treinos e testes. Os outros computadores saem dela. Sem volta, hein.',
  confirma: `Escreve ${PALAVRA} pra confirmar`,
  senha: 'Sua senha',
  excluir: 'Excluir de vez',
  excluindo: 'Excluindo...',
  cancelar: 'Cancelar',
  pronto:
    'Pronto, conta excluída. Valeu por treinar com a gente! O curso continua aberto, sem conta.',
  inicio: 'Ir pro início',
}

const conta = useContaStore()

const situacao = ref<'fechado' | 'aberto' | 'excluindo' | 'pronto'>('fechado')
const palavra = ref('')
const senha = ref('')
const erroDaSenha = ref<string>()
const erroGeral = ref('')
const raiz = useTemplateRef('raiz')

const confirmou = computed(() => palavra.value.trim().toUpperCase() === PALAVRA)

async function irPara(nova: 'fechado' | 'aberto' | 'pronto', foco: string) {
  situacao.value = nova
  palavra.value = ''
  senha.value = ''
  erroDaSenha.value = undefined
  erroGeral.value = ''
  await focar(foco)
}

async function focar(onde: string) {
  await nextTick()
  raiz.value?.querySelector<HTMLElement>(onde)?.focus()
}

async function excluir() {
  if (!confirmou.value || situacao.value !== 'aberto') return
  situacao.value = 'excluindo'
  erroDaSenha.value = undefined
  erroGeral.value = ''
  try {
    await conta.excluir(senha.value)
    return await irPara('pronto', '.pronto')
  } catch (motivo) {
    // O que não é da conta é o token que não deu para renovar: também é falta de resposta
    if (motivo instanceof ErroDaConta) erroDaSenha.value = motivo.campos.senha
    if (!erroDaSenha.value) {
      erroGeral.value = motivo instanceof ErroDaConta ? motivo.message : SEM_RESPOSTA
    }
  }
  situacao.value = 'aberto'
  await focar('[aria-invalid="true"]')
}
</script>

<template>
  <div v-if="conta.usuario || situacao === 'pronto'" ref="raiz" class="excluir">
    <template v-if="situacao === 'pronto'">
      <p class="pronto" tabindex="-1" role="status">{{ TEXTOS.pronto }}</p>
      <BotaoAcao :to="{ name: 'inicio' }" variante="secundario">{{ TEXTOS.inicio }}</BotaoAcao>
    </template>
    <template v-else>
      <BotaoAcao
        v-if="situacao === 'fechado'"
        variante="perigo"
        class="abrir"
        @click="irPara('aberto', '[name=confirmaExcluir]')"
        >{{ TEXTOS.abrir }}</BotaoAcao
      >
      <p id="o-que-exclui" class="dica">{{ TEXTOS.dica }}</p>
      <form
        v-if="situacao !== 'fechado'"
        novalidate
        aria-describedby="o-que-exclui"
        @submit.prevent="excluir"
        @keydown.esc="irPara('fechado', '.abrir')"
      >
        <CampoTexto
          v-model="palavra"
          :rotulo="TEXTOS.confirma"
          name="confirmaExcluir"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
        />
        <CampoTexto
          v-model="senha"
          :rotulo="TEXTOS.senha"
          :erro="erroDaSenha"
          name="senhaExcluir"
          type="password"
          autocomplete="current-password"
          required
        />
        <RecadoErro v-if="erroGeral">{{ erroGeral }}</RecadoErro>
        <div class="acoes">
          <BotaoAcao
            type="submit"
            variante="perigo"
            :disabled="!confirmou"
            :aria-busy="situacao === 'excluindo'"
          >
            {{ situacao === 'excluindo' ? TEXTOS.excluindo : TEXTOS.excluir }}
          </BotaoAcao>
          <BotaoAcao variante="secundario" @click="irPara('fechado', '.abrir')">
            {{ TEXTOS.cancelar }}
          </BotaoAcao>
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped src="./perigo.css"></style>

<script setup lang="ts">
// O formulário de mudar o nome. Quem confere é a API, com as mesmas regras do cadastro.
import { nextTick, onMounted, ref, useTemplateRef } from 'vue'

import { ErroDaConta, SEM_RESPOSTA } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import { useContaStore } from '@/stores/conta'

const props = defineProps<{ nome: string }>()
const emit = defineEmits<{ mudou: []; cancelou: [] }>()

const TEXTOS = {
  nome: 'Seu nome ou apelido',
  salvar: 'Salvar',
  salvando: 'Salvando...',
  cancelar: 'Cancelar',
}

const conta = useContaStore()
const nome = ref(props.nome)
const erro = ref<string>()
const erroGeral = ref('')
const salvando = ref(false)
const formulario = useTemplateRef('formulario')

const focar = () => formulario.value?.querySelector<HTMLElement>('input')?.focus()
onMounted(focar)

async function salvar() {
  if (salvando.value) return // clicou duas vezes
  salvando.value = true
  erro.value = undefined
  erroGeral.value = ''
  try {
    await conta.mudarNome(nome.value)
    emit('mudou')
  } catch (motivo) {
    // O que não é da conta é o token que não deu para renovar: também é falta de resposta
    if (motivo instanceof ErroDaConta) erro.value = motivo.campos.nome
    if (!erro.value) erroGeral.value = motivo instanceof ErroDaConta ? motivo.message : SEM_RESPOSTA
    await nextTick()
    focar()
  } finally {
    salvando.value = false
  }
}
</script>

<template>
  <form ref="formulario" novalidate @submit.prevent="salvar">
    <CampoTexto
      v-model="nome"
      :rotulo="TEXTOS.nome"
      :erro="erro"
      name="nome"
      autocomplete="nickname"
      required
    />
    <RecadoErro v-if="erroGeral">{{ erroGeral }}</RecadoErro>
    <div class="acoes">
      <BotaoAcao type="submit" :aria-busy="salvando">
        {{ salvando ? TEXTOS.salvando : TEXTOS.salvar }}
      </BotaoAcao>
      <BotaoAcao variante="secundario" @click="emit('cancelou')">{{ TEXTOS.cancelar }}</BotaoAcao>
    </div>
  </form>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>

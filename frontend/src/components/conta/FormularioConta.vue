<script setup lang="ts">
// O formulário da tela "Entrar" (telas 02 e 02b dos mockups), nos dois modos. É um componente
// só para o e-mail digitado continuar ali quando a pessoa troca de aba.
//
// Criar conta começa só com o e-mail: o nome e a senha vêm depois, pela tela que abre pelo
// link (TerminarContaView). Senão, alguém criaria a conta com o e-mail de outra pessoa e uma
// senha que só ele sabe, e bastaria o dono do e-mail clicar no link sem desconfiar.
//
// Quem confere os campos é a API, e a tela só mostra a resposta: as regras moram num lugar
// só, no backend.
import { nextTick, reactive, ref, useTemplateRef, watch } from 'vue'

import { ErroDaConta, pedirCadastro, type CampoDaConta } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoMarcar from '@/components/base/CampoMarcar.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import ContinuarConectado from '@/components/conta/ContinuarConectado.vue'
import { useContaStore } from '@/stores/conta'

const props = defineProps<{ modo: 'entrar' | 'criar' }>()

/** O link para criar a conta foi pedido, e vale por tantos minutos. */
const emit = defineEmits<{ pediu: [pedido: { email: string; minutos: number }] }>()

const TEXTOS = {
  email: 'E-mail',
  exemploEmail: 'voce@email.com',
  dicaEmail: 'A gente manda um link pra confirmar que ele é seu.',
  senha: 'Senha',
  idade: 'Tenho 13 anos ou mais',
  dicaIdade: 'Tem menos? Dá pra fazer o curso inteiro sem conta.',
  entrar: 'Entrar',
  criar: 'Criar conta',
  entrando: 'Entrando...',
  mandando: 'Mandando o link...',
}

const conta = useContaStore()

const dados = reactive({
  email: '',
  senha: '',
  temIdadeMinima: false,
  continuarConectado: false,
})

const erros = ref<Partial<Record<CampoDaConta, string>>>({})
const erroGeral = ref('')
const enviando = ref(false)

const formulario = useTemplateRef('formulario')

// Os erros eram do outro modo
watch(
  () => props.modo,
  () => {
    erros.value = {}
    erroGeral.value = ''
  },
)

async function enviar() {
  if (enviando.value) return // clicou duas vezes
  enviando.value = true
  erros.value = {}
  erroGeral.value = ''
  try {
    if (props.modo === 'criar') {
      const { email, temIdadeMinima } = dados
      const minutos = await pedirCadastro({ email, temIdadeMinima })
      emit('pediu', { email, minutos })
    } else {
      const { email, senha, continuarConectado } = dados
      await conta.entrar({ email, senha, continuarConectado })
    }
  } catch (erro) {
    if (!(erro instanceof ErroDaConta)) throw erro
    erros.value = erro.campos
    // Com erro num campo, o recado já está embaixo dele
    if (Object.keys(erro.campos).length === 0) erroGeral.value = erro.message
    await nextTick()
    formulario.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  } finally {
    enviando.value = false
  }
}

/** Leva o foco para um campo, quando a pessoa volta para o formulário. */
async function focar(campo: 'email' | 'senha') {
  await nextTick()
  formulario.value?.querySelector<HTMLElement>(`[name="${campo}"]`)?.focus()
}
defineExpose({ focar })
</script>

<template>
  <!-- novalidate: os balões do navegador mudam de texto em cada um, então o recado é o nosso -->
  <form ref="formulario" class="formulario" novalidate @submit.prevent="enviar">
    <CampoTexto
      v-model="dados.email"
      :rotulo="TEXTOS.email"
      :placeholder="TEXTOS.exemploEmail"
      :dica="modo === 'criar' ? TEXTOS.dicaEmail : undefined"
      :erro="erros.email"
      name="email"
      type="email"
      autocomplete="username"
      required
    />

    <CampoMarcar
      v-if="modo === 'criar'"
      v-model="dados.temIdadeMinima"
      :rotulo="TEXTOS.idade"
      :dica="TEXTOS.dicaIdade"
      :erro="erros.temIdadeMinima"
      name="temIdadeMinima"
    />
    <template v-else>
      <CampoTexto
        v-model="dados.senha"
        :rotulo="TEXTOS.senha"
        :erro="erros.senha"
        name="senha"
        type="password"
        autocomplete="current-password"
        required
      />
      <ContinuarConectado v-model="dados.continuarConectado" />
    </template>

    <RecadoErro v-if="erroGeral">{{ erroGeral }}</RecadoErro>

    <BotaoAcao type="submit" grande :aria-busy="enviando">
      <template v-if="modo === 'criar'">{{ enviando ? TEXTOS.mandando : TEXTOS.criar }}</template>
      <template v-else>{{ enviando ? TEXTOS.entrando : TEXTOS.entrar }}</template>
    </BotaoAcao>
  </form>
</template>

<style scoped>
.formulario {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>

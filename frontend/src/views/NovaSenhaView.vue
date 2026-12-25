<script setup lang="ts">
// Passo 2 de "Esqueci minha senha": a tela que abre pelo link do e-mail. Conferir o link é com
// o useLinkDoEmail.
import { nextTick, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

import { conferirLinkDeSenha, ErroDaConta } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import AvisoDoLink from '@/components/conta/AvisoDoLink.vue'
import CartaoConta from '@/components/conta/CartaoConta.vue'
import { useLinkDoEmail } from '@/composables/useLinkDoEmail'
import { useContaStore } from '@/stores/conta'

const TEXTOS = {
  titulo: 'Criar a senha nova',
  conferindo: 'Conferindo o link...',
  senha: 'Senha nova',
  exemploSenha: 'Mínimo de 8 caracteres',
  dicaSenha: 'Dica: inventa uma frase. Bônus: é treino de digitação.',
  repetida: 'Repete a senha nova',
  exemploRepetida: 'Igualzinha à de cima',
  diferentes: 'As duas precisam ser iguais.',
  salvar: 'Salvar e entrar',
  salvando: 'Salvando...',
  oQueMuda: 'Os outros computadores saem da conta. Seu progresso fica intacto.',
}

const router = useRouter()
const conta = useContaStore()

const { situacao, motivo, email, codigoDoEndereco, conferir, linkNaoVale } = useLinkDoEmail(
  'nova-senha',
  conferirLinkDeSenha,
)

const senha = ref('')
const repetida = ref('')
const erros = ref<{ senha?: string; repetida?: string }>({})
const erroGeral = ref('')
const salvando = ref(false)
const formulario = useTemplateRef('formulario')

async function salvar() {
  if (salvando.value) return // clicou duas vezes
  erros.value = {}
  erroGeral.value = ''
  // A única conferência que é da tela: a API só recebe uma das duas
  if (senha.value !== repetida.value) {
    erros.value = { repetida: TEXTOS.diferentes }
    return focarNoErro()
  }
  salvando.value = true
  try {
    await conta.trocarSenha({ codigo: codigoDoEndereco() ?? '', senha: senha.value })
    // replace: o botão Voltar não traz de volta um link que já foi usado
    await router.replace({ name: 'jornada' })
  } catch (erro) {
    if (!(erro instanceof ErroDaConta)) throw erro
    if (linkNaoVale(erro)) return
    if (erro.campos.senha) erros.value = { senha: erro.campos.senha }
    else erroGeral.value = erro.message
    await focarNoErro()
  } finally {
    salvando.value = false
  }
}

async function focarNoErro() {
  await nextTick()
  formulario.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}
</script>

<template>
  <AvisoDoLink
    v-if="situacao === 'nao-vale' || situacao === 'sem-resposta'"
    :situacao="situacao"
    :motivo="motivo"
    :pedir-outro="{ name: 'esqueci-senha' }"
    @tentar="conferir"
  />

  <CartaoConta v-else :titulo="TEXTOS.titulo">
    <p v-if="situacao === 'conferindo'" class="apagado" role="status">{{ TEXTOS.conferindo }}</p>
    <form v-else ref="formulario" novalidate @submit.prevent="salvar">
      <!-- Escondido: diz ao gerenciador de senhas do navegador de qual conta é a senha nova -->
      <input type="text" name="email" autocomplete="username" :value="email" readonly hidden />
      <CampoTexto
        v-model="senha"
        :rotulo="TEXTOS.senha"
        :placeholder="TEXTOS.exemploSenha"
        :dica="TEXTOS.dicaSenha"
        :erro="erros.senha"
        name="senha"
        type="password"
        autocomplete="new-password"
        required
      />
      <CampoTexto
        v-model="repetida"
        :rotulo="TEXTOS.repetida"
        :placeholder="TEXTOS.exemploRepetida"
        :erro="erros.repetida"
        name="repetida"
        type="password"
        autocomplete="new-password"
        required
      />
      <RecadoErro v-if="erroGeral">{{ erroGeral }}</RecadoErro>
      <BotaoAcao type="submit" grande :aria-busy="salvando">
        {{ salvando ? TEXTOS.salvando : TEXTOS.salvar }}
      </BotaoAcao>
      <p class="apagado">{{ TEXTOS.oQueMuda }}</p>
    </form>
  </CartaoConta>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.apagado {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}
</style>

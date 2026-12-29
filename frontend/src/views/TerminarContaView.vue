<script setup lang="ts">
// Terminar a conta (tela 02b dos mockups, passo 3): a tela que abre pelo link do e-mail. A
// conta nasce aqui, quando a pessoa escolhe o nome e a senha. Conferir o link é com o
// useLinkDoEmail.
import { nextTick, reactive, ref, useTemplateRef } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import { conferirCadastro, ErroDaConta, type CampoDaConta } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoMarcar from '@/components/base/CampoMarcar.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import AvisoDoLink from '@/components/conta/AvisoDoLink.vue'
import CartaoConta from '@/components/conta/CartaoConta.vue'
import ContinuarConectado from '@/components/conta/ContinuarConectado.vue'
import { useLinkDoEmail } from '@/composables/useLinkDoEmail'
import { VERSAO_TERMOS } from '@/legal'
import { useContaStore } from '@/stores/conta'

const TEXTOS = {
  tituloConferindo: 'Terminar minha conta',
  conferindo: 'Conferindo o link...',
  titulo: 'E-mail confirmado! Falta pouco',
  nome: 'Como quer ser chamado?',
  exemploNome: 'Seu nome ou apelido',
  senha: 'Senha',
  exemploSenha: 'Mínimo de 8 caracteres',
  dicaSenha: 'Dica: inventa uma frase. Bônus: é treino de digitação.',
  dicaTermos: 'Os dois abrem em outra aba. São curtinhos.',
  criar: 'Criar conta e entrar',
  criando: 'Criando...',
  entrar: 'Entrar',
}

const router = useRouter()
const conta = useContaStore()

const { situacao, motivo, email, codigoDoEndereco, conferir, linkNaoVale } = useLinkDoEmail(
  'terminar-conta',
  conferirCadastro,
)

const dados = reactive({ nome: '', senha: '', continuarConectado: false })
const concordou = ref(false)
const erros = ref<Partial<Record<CampoDaConta, string>>>({})
const erroGeral = ref('')
const criando = ref(false)
const formulario = useTemplateRef('formulario')

async function criar() {
  if (criando.value) return // clicou duas vezes
  criando.value = true
  erros.value = {}
  erroGeral.value = ''
  try {
    await conta.concluirCadastro({
      codigo: codigoDoEndereco() ?? '',
      ...dados,
      termosVersao: concordou.value ? VERSAO_TERMOS : null,
    })
    // replace: o botão Voltar não traz de volta um link que já foi usado
    await router.replace({ name: 'jornada' })
  } catch (erro) {
    if (!(erro instanceof ErroDaConta)) throw erro
    if (linkNaoVale(erro)) return
    erros.value = erro.campos
    if (Object.keys(erro.campos).length === 0) erroGeral.value = erro.message
    await nextTick()
    formulario.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  } finally {
    criando.value = false
  }
}
</script>

<template>
  <!-- Clicou de novo no link depois de criar a conta? O caminho é entrar -->
  <AvisoDoLink
    v-if="situacao === 'nao-vale' || situacao === 'sem-resposta'"
    :situacao="situacao"
    :motivo="motivo"
    :pedir-outro="{ name: 'entrar', query: { aba: 'criar' } }"
    @tentar="conferir"
  >
    <BotaoAcao :to="{ name: 'entrar' }" variante="contorno">{{ TEXTOS.entrar }}</BotaoAcao>
  </AvisoDoLink>

  <CartaoConta v-else-if="situacao === 'conferindo'" :titulo="TEXTOS.tituloConferindo">
    <p class="apagado" role="status">{{ TEXTOS.conferindo }}</p>
  </CartaoConta>

  <CartaoConta v-else :titulo="TEXTOS.titulo">
    <form ref="formulario" novalidate @submit.prevent="criar">
      <!-- Escondido: diz ao gerenciador de senhas do navegador de qual conta é a senha -->
      <input type="text" name="email" autocomplete="username" :value="email" readonly hidden />
      <CampoTexto
        v-model="dados.nome"
        :rotulo="TEXTOS.nome"
        :placeholder="TEXTOS.exemploNome"
        :erro="erros.nome"
        name="nome"
        type="text"
        autocomplete="nickname"
        required
      />
      <CampoTexto
        v-model="dados.senha"
        :rotulo="TEXTOS.senha"
        :placeholder="TEXTOS.exemploSenha"
        :dica="TEXTOS.dicaSenha"
        :erro="erros.senha"
        name="senha"
        type="password"
        autocomplete="new-password"
        required
      />
      <ContinuarConectado v-model="dados.continuarConectado" />
      <!-- Outra aba: nesta, o nome e a senha já digitados se perderiam -->
      <CampoMarcar
        v-model="concordou"
        :dica="TEXTOS.dicaTermos"
        :erro="erros.termosVersao"
        name="termosVersao"
      >
        Li a
        <RouterLink :to="{ name: 'privacidade' }" target="_blank"
          >política de privacidade</RouterLink
        >
        e concordo com os
        <RouterLink :to="{ name: 'termos' }" target="_blank">termos de uso</RouterLink>.
      </CampoMarcar>
      <RecadoErro v-if="erroGeral">{{ erroGeral }}</RecadoErro>
      <BotaoAcao type="submit" grande :aria-busy="criando">
        {{ criando ? TEXTOS.criando : TEXTOS.criar }}
      </BotaoAcao>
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

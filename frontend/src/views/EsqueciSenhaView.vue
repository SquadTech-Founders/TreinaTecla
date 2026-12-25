<script setup lang="ts">
// Passo 1 de "Esqueci minha senha": pedir o link (tela "Esqueci minha senha" dos mockups).
//
// A tela nunca diz se o e-mail tem conta, porque a API também não diz: senão, qualquer um
// descobriria quem usa o TreinaTecla.
import { nextTick, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { ErroDaConta, pedirLinkDeSenha } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import CartaoConta from '@/components/conta/CartaoConta.vue'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Esqueceu a senha? Acontece \u{1F605}',
  explicacao: 'A gente manda um link pro seu e-mail, e por ele você cria outra.',
  email: 'E-mail da sua conta',
  exemploEmail: 'voce@email.com',
  mandar: 'Mandar o link',
  mandarDeNovo: 'Mandar de novo',
  mandando: 'Mandando...',
  mandado: 'Se esse e-mail tiver conta, o link chega em instantes. Olha o spam também.',
  voltar: 'Lembrei! Voltar pro login',
}

const email = ref('')
const erroNoEmail = ref<string>()
const erroGeral = ref('')
const enviando = ref(false)
/** Quanto o link vale. null = ainda não pediu. */
const minutos = ref<number | null>(null)
const pediu = ref(false)

const formulario = useTemplateRef('formulario')

async function enviar() {
  if (enviando.value) return // clicou duas vezes
  enviando.value = true
  erroNoEmail.value = undefined
  erroGeral.value = ''
  minutos.value = null // some e volta: o leitor de tela lê de novo a cada pedido
  try {
    minutos.value = await pedirLinkDeSenha(email.value)
    pediu.value = true
  } catch (erro) {
    if (!(erro instanceof ErroDaConta)) throw erro
    erroNoEmail.value = erro.campos.email
    if (!erro.campos.email) erroGeral.value = erro.message
    await nextTick()
    formulario.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <CartaoConta :titulo="TEXTOS.titulo">
    <p class="explicacao">{{ TEXTOS.explicacao }}</p>
    <form ref="formulario" novalidate @submit.prevent="enviar">
      <CampoTexto
        v-model="email"
        :rotulo="TEXTOS.email"
        :placeholder="TEXTOS.exemploEmail"
        :erro="erroNoEmail"
        name="email"
        type="email"
        autocomplete="username"
        required
      />
      <RecadoErro v-if="erroGeral">{{ erroGeral }}</RecadoErro>
      <BotaoAcao type="submit" grande :aria-busy="enviando">
        {{ enviando ? TEXTOS.mandando : pediu ? TEXTOS.mandarDeNovo : TEXTOS.mandar }}
      </BotaoAcao>
    </form>
    <div role="status">
      <p v-if="minutos !== null" class="mandado">
        <!-- Envelope -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
        <span>{{ TEXTOS.mandado }} Ele vale por {{ minutos }} minutos.</span>
      </p>
    </div>
    <RouterLink :to="{ name: 'entrar' }" class="voltar">{{ TEXTOS.voltar }}</RouterLink>
  </CartaoConta>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.explicacao {
  margin: 0;
  color: var(--texto2);
  font-size: 15px;
  line-height: 1.5;
}

.mandado {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0;
  padding: 14px;
  border: 1px solid var(--sucesso);
  border-radius: var(--raio-m);
  background: var(--sucesso-fundo);
  font-size: 14px;
  line-height: 1.5;
}

.mandado svg {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  color: var(--sucesso);
}

.voltar {
  font-size: 14px;
  font-weight: 700;
}
</style>

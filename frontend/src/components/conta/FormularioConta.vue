<script setup lang="ts">
// O formulário da tela "Entrar" (tela 02 dos mockups), nos dois modos. É um componente só
// para o e-mail e a senha digitados continuarem ali quando a pessoa troca de aba.
//
// Quem confere os campos é a API, e a tela só mostra a resposta: as regras (senha, e-mail,
// idade) moram num lugar só, no backend.
import { nextTick, reactive, ref, useId, useTemplateRef, watch } from 'vue'

import { ErroDaConta, type CampoDaConta } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import { useContaStore } from '@/stores/conta'

const props = defineProps<{ modo: 'entrar' | 'criar' }>()

const TEXTOS = {
  nome: 'Como quer ser chamado?',
  exemploNome: 'Seu nome ou apelido',
  email: 'E-mail',
  exemploEmail: 'voce@email.com',
  senha: 'Senha',
  exemploSenha: 'Mínimo de 8 caracteres',
  dicaSenha: 'Dica: inventa uma frase. Bônus: é treino de digitação.',
  idade: 'Tenho 13 anos ou mais',
  dicaIdade: 'Tem menos? Dá pra fazer o curso inteiro sem conta.',
  continuar: 'Continuar conectado neste computador',
  dicaContinuar: 'Computador da escola ou de outra pessoa? Deixa desmarcado.',
  entrar: 'Entrar',
  criar: 'Criar conta',
  entrando: 'Entrando...',
  criando: 'Criando...',
}

const conta = useContaStore()

const dados = reactive({
  nome: '',
  email: '',
  senha: '',
  temIdadeMinima: false,
  continuarConectado: false,
})

const erros = ref<Partial<Record<CampoDaConta, string>>>({})
const erroGeral = ref('')
const enviando = ref(false)

const formulario = useTemplateRef('formulario')
const idIdade = useId()
const idContinuar = useId()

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
      await conta.cadastrar({ ...dados })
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
</script>

<template>
  <!-- novalidate: os balões do navegador mudam de texto em cada um, então o recado é o nosso -->
  <form ref="formulario" class="formulario" novalidate @submit.prevent="enviar">
    <CampoTexto
      v-if="modo === 'criar'"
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
      v-model="dados.email"
      :rotulo="TEXTOS.email"
      :placeholder="TEXTOS.exemploEmail"
      :erro="erros.email"
      name="email"
      type="email"
      autocomplete="username"
      required
    />
    <CampoTexto
      v-model="dados.senha"
      :rotulo="TEXTOS.senha"
      :placeholder="modo === 'criar' ? TEXTOS.exemploSenha : undefined"
      :dica="modo === 'criar' ? TEXTOS.dicaSenha : undefined"
      :erro="erros.senha"
      name="senha"
      type="password"
      :autocomplete="modo === 'criar' ? 'new-password' : 'current-password'"
      required
    />

    <div v-if="modo === 'criar'" class="marcar">
      <input
        :id="idIdade"
        v-model="dados.temIdadeMinima"
        type="checkbox"
        name="temIdadeMinima"
        :aria-invalid="erros.temIdadeMinima ? 'true' : undefined"
        :aria-describedby="`${idIdade}-recado`"
      />
      <div>
        <label :for="idIdade">{{ TEXTOS.idade }}</label>
        <p :id="`${idIdade}-recado`" :class="{ erro: erros.temIdadeMinima }">
          {{ erros.temIdadeMinima ?? TEXTOS.dicaIdade }}
        </p>
      </div>
    </div>

    <div class="marcar">
      <input
        :id="idContinuar"
        v-model="dados.continuarConectado"
        type="checkbox"
        name="continuarConectado"
        :aria-describedby="`${idContinuar}-recado`"
      />
      <div>
        <label :for="idContinuar">{{ TEXTOS.continuar }}</label>
        <p :id="`${idContinuar}-recado`">{{ TEXTOS.dicaContinuar }}</p>
      </div>
    </div>

    <p v-if="erroGeral" class="erro-geral" role="alert">{{ erroGeral }}</p>

    <BotaoAcao type="submit" grande :aria-busy="enviando">
      <template v-if="modo === 'criar'">{{ enviando ? TEXTOS.criando : TEXTOS.criar }}</template>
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

.marcar {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.marcar input {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--roxo);
}

.marcar label {
  font-size: 14px;
  line-height: 20px;
}

.marcar p {
  margin: 2px 0 0;
  color: var(--texto2);
  font-size: 12px;
  line-height: 1.5;
}

.marcar p.erro {
  color: var(--erro);
  font-size: 13px;
}

.erro-geral {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid var(--erro);
  border-radius: var(--raio-m);
  background: var(--erro-fundo);
  font-size: 14px;
  line-height: 1.5;
}
</style>

<script setup lang="ts">
// O formulário de mudar a senha de quem está logado. Pede a atual: quem senta num computador que
// ficou aberto não consegue tomar a conta. Quem não lembra dela vai pelo link do e-mail.
import { nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { ErroDaConta, SEM_RESPOSTA } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import { useContaStore } from '@/stores/conta'

defineProps<{ email: string }>()
const emit = defineEmits<{ mudou: []; cancelou: [] }>()

const TEXTOS = {
  atual: 'Senha atual',
  nova: 'Senha nova',
  exemploNova: 'Mínimo de 8 caracteres',
  dicaNova: 'Dica: inventa uma frase. Bônus: é treino de digitação.',
  repetida: 'Repete a senha nova',
  diferentes: 'As duas precisam ser iguais.',
  oQueMuda: 'Os outros computadores saem da conta. Este continua, e seu progresso fica intacto.',
  esqueci: 'Não lembro a atual',
  salvar: 'Mudar senha',
  salvando: 'Mudando...',
  cancelar: 'Cancelar',
}

const conta = useContaStore()
const senhaAtual = ref('')
const senha = ref('')
const repetida = ref('')
const erros = ref<{ senhaAtual?: string; senha?: string; repetida?: string }>({})
const erroGeral = ref('')
const salvando = ref(false)
const formulario = useTemplateRef('formulario')

onMounted(() => formulario.value?.querySelector<HTMLElement>('[name="senhaAtual"]')?.focus())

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
    await conta.mudarSenha({ senhaAtual: senhaAtual.value, senha: senha.value })
    emit('mudou')
  } catch (motivo) {
    // O que não é da conta é o token que não deu para renovar: também é falta de resposta
    if (motivo instanceof ErroDaConta) erros.value = motivo.campos
    if (Object.keys(erros.value).length === 0) {
      erroGeral.value = motivo instanceof ErroDaConta ? motivo.message : SEM_RESPOSTA
    }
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
  <form ref="formulario" novalidate @submit.prevent="salvar">
    <!-- Escondido: diz ao gerenciador de senhas do navegador de qual conta é a senha -->
    <input type="text" name="email" autocomplete="username" :value="email" readonly hidden />
    <CampoTexto
      v-model="senhaAtual"
      :rotulo="TEXTOS.atual"
      :erro="erros.senhaAtual"
      name="senhaAtual"
      type="password"
      autocomplete="current-password"
      required
    />
    <RouterLink :to="{ name: 'esqueci-senha' }" class="esqueci">{{ TEXTOS.esqueci }}</RouterLink>
    <CampoTexto
      v-model="senha"
      :rotulo="TEXTOS.nova"
      :placeholder="TEXTOS.exemploNova"
      :dica="TEXTOS.dicaNova"
      :erro="erros.senha"
      name="senha"
      type="password"
      autocomplete="new-password"
      required
    />
    <CampoTexto
      v-model="repetida"
      :rotulo="TEXTOS.repetida"
      :erro="erros.repetida"
      name="repetida"
      type="password"
      autocomplete="new-password"
      required
    />
    <p class="apagado">{{ TEXTOS.oQueMuda }}</p>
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

.esqueci {
  align-self: flex-start;
  margin-top: -6px;
  font-size: 14px;
}

.apagado {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>

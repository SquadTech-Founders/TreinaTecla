<script setup lang="ts">
// Passo 2 de "Esqueci minha senha": a tela que abre pelo link do e-mail.
//
// O código vem depois do # do endereço (/nova-senha#codigo=...). O navegador não manda essa
// parte para servidor nenhum, então ele não fica em log. Ao abrir, a tela pergunta para a API
// se o link ainda vale: ninguém digita a senha duas vezes para só depois descobrir que não.
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { conferirLinkDeSenha, ErroDaConta } from '@/api/conta'
import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import CampoTexto from '@/components/base/CampoTexto.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import CartaoSenha from '@/components/conta/CartaoSenha.vue'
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
  naoVale: 'Esse link não vale mais',
  pedirOutro: 'Pedir outro link',
}

const route = useRoute()
const router = useRouter()
const conta = useContaStore()

const situacao = ref<'conferindo' | 'vale' | 'nao-vale' | 'sem-resposta'>('conferindo')
/** Por que o link não vale. A frase vem da API, com o prazo que está na configuração dela. */
const motivo = ref('')
const email = ref('')

const senha = ref('')
const repetida = ref('')
const erros = ref<{ senha?: string; repetida?: string }>({})
const erroGeral = ref('')
const salvando = ref(false)
const formulario = useTemplateRef('formulario')

/** O código do endereço, ou null se a pessoa já está indo para outra tela. */
function codigoDoEndereco(): string | null {
  if (route.name !== 'nova-senha') return null
  return new URLSearchParams(route.hash.slice(1)).get('codigo') ?? ''
}

async function conferir() {
  const codigo = codigoDoEndereco()
  if (codigo === null) return
  situacao.value = 'conferindo'
  try {
    const dono = await conferirLinkDeSenha(codigo)
    if (codigo !== codigoDoEndereco()) return // abriu outro link nesta mesma aba
    email.value = dono
    situacao.value = 'vale'
  } catch (erro) {
    if (!(erro instanceof ErroDaConta)) throw erro
    if (codigo !== codigoDoEndereco()) return
    if (!linkNaoVale(erro)) situacao.value = 'sem-resposta'
  }
}
watch(codigoDoEndereco, conferir, { immediate: true })

/** Se o erro é do link, troca a tela inteira pelo aviso. */
function linkNaoVale(erro: ErroDaConta): boolean {
  if (!erro.campos.codigo) return false
  motivo.value = erro.campos.codigo
  situacao.value = 'nao-vale'
  return true
}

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
  <div v-if="situacao === 'nao-vale' || situacao === 'sem-resposta'" class="aviso">
    <AvisoApi v-if="situacao === 'sem-resposta'" @tentar="conferir" />
    <CaixaAviso v-else :titulo="TEXTOS.naoVale" tag-titulo="h1" role="alert">
      <template #icone>
        <!-- Relógio -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </template>
      {{ motivo }}
      <template #acoes>
        <BotaoAcao :to="{ name: 'esqueci-senha' }">{{ TEXTOS.pedirOutro }}</BotaoAcao>
      </template>
    </CaixaAviso>
  </div>

  <CartaoSenha v-else :titulo="TEXTOS.titulo">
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
  </CartaoSenha>
</template>

<style scoped>
.aviso {
  max-width: 760px;
  margin: 0 auto;
  padding: 56px 20px;
}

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

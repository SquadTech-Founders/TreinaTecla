<script setup lang="ts">
// "Confere seu e-mail" (tela 02b dos mockups, passo 2): toma o lugar do formulário depois que
// o link para criar a conta foi pedido. A conta ainda não existe.
//
// A frase é a mesma para quem já tinha conta: a API não conta, e o e-mail que chega explica.
import { onMounted, ref, useTemplateRef } from 'vue'

import { ErroDaConta, pedirCadastro } from '@/api/conta'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import RecadoErro from '@/components/base/RecadoErro.vue'
import { formatarPrazo } from '@/formatos'

const props = defineProps<{
  email: string
  /** Quanto o link vale. */
  minutos: number
}>()

const emit = defineEmits<{
  /** Errou o e-mail: volta para o formulário. */
  corrigir: []
  /** Terminou a conta em outro aparelho: vai para a aba Entrar. */
  entrar: []
}>()

const TEXTOS = {
  titulo: 'Confere seu e-mail',
  spam: 'Olha o spam também.',
  mandarDeNovo: 'Mandar de novo',
  mandando: 'Mandando...',
  errei: 'Errei o e-mail',
  peloCelular: 'Terminou pelo celular? É só',
  entrar: 'entrar',
  aqui: 'aqui.',
}

/** null = mandando de novo. A frase some e volta: o leitor de tela lê a cada pedido. */
const mandado = ref<'primeiro' | 'outro' | null>('primeiro')
const erro = ref('')

const titulo = useTemplateRef('titulo')
// O formulário sumiu, e o foco estava nele: sem isto, quem usa o teclado volta para o começo da página
onMounted(() => titulo.value?.focus())

async function mandarDeNovo() {
  const antes = mandado.value
  if (antes === null) return // clicou duas vezes
  mandado.value = null
  erro.value = ''
  try {
    // Só chega aqui quem marcou a caixinha dos 13 anos
    await pedirCadastro({ email: props.email, temIdadeMinima: true })
    mandado.value = 'outro'
  } catch (motivo) {
    mandado.value = antes
    if (!(motivo instanceof ErroDaConta)) throw motivo
    erro.value = motivo.message
  }
}
</script>

<template>
  <div class="confere">
    <h2 ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h2>
    <div role="status">
      <p v-if="mandado" class="mandado">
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
        <span v-if="mandado === 'primeiro'">
          Mandamos um link pra <strong>{{ email }}</strong
          >. Clica nele pra terminar a conta. Ele vale por {{ formatarPrazo(minutos) }}.
          {{ TEXTOS.spam }}
        </span>
        <span v-else>
          Mandamos outro link pra <strong>{{ email }}</strong
          >. Só o mais novo funciona, e ele vale por {{ formatarPrazo(minutos) }}. {{ TEXTOS.spam }}
        </span>
      </p>
    </div>
    <RecadoErro v-if="erro">{{ erro }}</RecadoErro>
    <BotaoAcao variante="contorno" :aria-busy="mandado === null" @click="mandarDeNovo">
      {{ mandado === null ? TEXTOS.mandando : TEXTOS.mandarDeNovo }}
    </BotaoAcao>
    <button type="button" class="link errei" @click="emit('corrigir')">{{ TEXTOS.errei }}</button>
    <p class="apagado">
      {{ TEXTOS.peloCelular }}
      <button type="button" class="link" @click="emit('entrar')">{{ TEXTOS.entrar }}</button>
      {{ TEXTOS.aqui }}
    </p>
  </div>
</template>

<style scoped>
.confere {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

h2 {
  margin: 0;
  font-size: 24px;
  line-height: 1.2;
}

/* Recebe o foco só para o leitor de tela começar por ele: não é de clicar */
h2:focus {
  outline: none;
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

.mandado span {
  min-width: 0;
  overflow-wrap: anywhere; /* e-mail comprido quebra em vez de vazar do cartão */
}

/* Faz uma ação nesta tela, então é um botão, mas com cara de link */
.link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--roxo-texto);
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

.errei {
  align-self: flex-start;
  min-height: 24px;
  font-size: 14px;
}

.apagado {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}
</style>

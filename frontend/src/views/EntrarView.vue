<script setup lang="ts">
// Entrar ou criar conta (telas 02 e 02b dos mockups). À esquerda, para que serve a conta; à
// direita, as abas com o formulário. Quem pede para criar a conta vê o "Confere seu e-mail" no
// lugar delas. Quem já está logado passa direto para a Jornada, inclusive quando termina a
// conta em outra aba.
//
// Até a H20, a conta guarda o progresso, mas ele ainda não aparece em outro computador, e a tela
// diz isso.
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import ConfereEmail from '@/components/conta/ConfereEmail.vue'
import FormularioConta from '@/components/conta/FormularioConta.vue'
import { formatarTreinos } from '@/formatos'
import { useContaStore } from '@/stores/conta'
import { useProgressoStore } from '@/stores/progresso'

type Modo = 'entrar' | 'criar'

const TEXTOS = {
  titulo: 'Conta é opcional. Mas é bem útil.',
  explicacao:
    'Dá pra fazer o curso inteiro sem cadastro. A conta serve pra você não perder nada se trocar de computador ou limpar o navegador.',
  vantagens: [
    'O que você já treinou sem conta vai junto, sem refazer nada.',
    'A gente guarda só o resumo dos treinos. Nunca cada tecla que você aperta.',
    'Sua senha fica embaralhada: nem a gente consegue ler.',
  ],
  porEnquanto:
    'Por enquanto, a conta guarda seu progresso, mas ele ainda não aparece em outro computador. É o próximo passo do TreinaTecla.',
  abas: 'Entrar ou criar conta',
  prefere: 'Prefere ficar assim?',
  semConta: 'Continuar sem conta',
  esqueceu: 'Já tem conta e esqueceu a senha?',
  recuperar: 'Recuperar senha',
}

const ABAS: { modo: Modo; texto: string }[] = [
  { modo: 'entrar', texto: 'Entrar' },
  { modo: 'criar', texto: 'Criar conta' },
]

const route = useRoute()
/** /entrar?aba=criar abre em "Criar conta": é para lá que um link vencido manda. */
const modo = ref<Modo>(route.query.aba === 'criar' ? 'criar' : 'entrar')
const abas = useTemplateRef<HTMLButtonElement[]>('abas')

/** Setas trocam de aba, como manda o padrão de abas para quem usa o teclado. */
async function trocarComSeta() {
  modo.value = modo.value === 'entrar' ? 'criar' : 'entrar'
  await nextTick()
  abas.value?.find((aba) => aba.getAttribute('aria-selected') === 'true')?.focus()
}

/** O link para criar a conta já foi pedido. null = ainda não. */
const espera = ref<{ email: string; minutos: number } | null>(null)
const formulario = useTemplateRef('formulario')

/** Volta para o formulário, com o e-mail que a pessoa já tinha digitado. */
function voltar(para: Modo) {
  espera.value = null
  modo.value = para
  void formulario.value?.focar(para === 'criar' ? 'email' : 'senha')
}

/** Os treinos feitos sem conta neste navegador. Depois de entrar, a Jornada pergunta de quem são. */
const progresso = useProgressoStore()
const treinosAqui = computed(() => (progresso.dono === null ? progresso.sessoes.length : 0))

const conta = useContaStore()
const router = useRouter()
watch(
  () => conta.usuario,
  (usuario) => {
    if (usuario) void router.replace({ name: 'jornada' })
  },
  { immediate: true },
)
</script>

<template>
  <div class="entrar">
    <section class="porque">
      <h1>{{ TEXTOS.titulo }}</h1>
      <p class="explicacao">{{ TEXTOS.explicacao }}</p>
      <ul>
        <li v-for="vantagem in TEXTOS.vantagens" :key="vantagem">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            aria-hidden="true"
          >
            <path d="M5 12l5 5 9-10" />
          </svg>
          {{ vantagem }}
        </li>
      </ul>
      <p class="por-enquanto">
        <!-- Computador -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M2 20h20" stroke-linecap="round" />
        </svg>
        {{ TEXTOS.porEnquanto }}
      </p>
      <p v-if="treinosAqui > 0" class="por-enquanto">
        <!-- Seta descendo para a bandeja, a mesma do mockup -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
        <span>
          Achamos <strong>{{ formatarTreinos(treinosAqui) }}</strong> neste navegador. Depois de
          entrar, você diz se {{ treinosAqui === 1 ? 'é seu' : 'são seus' }}, e
          {{ treinosAqui === 1 ? 'ele vai' : 'eles vão' }} pra sua conta.
        </span>
      </p>
    </section>

    <section class="cartao">
      <ConfereEmail
        v-if="espera"
        :email="espera.email"
        :minutos="espera.minutos"
        @corrigir="voltar('criar')"
        @entrar="voltar('entrar')"
      />
      <!-- v-show, e não v-if: o que a pessoa digitou continua ali se ela voltar -->
      <div v-show="!espera">
        <div class="abas" role="tablist" :aria-label="TEXTOS.abas">
          <button
            v-for="aba in ABAS"
            :id="`aba-${aba.modo}`"
            :key="aba.modo"
            ref="abas"
            type="button"
            role="tab"
            :aria-selected="modo === aba.modo"
            :tabindex="modo === aba.modo ? 0 : -1"
            aria-controls="painel-conta"
            @click="modo = aba.modo"
            @keydown.left.prevent="trocarComSeta"
            @keydown.right.prevent="trocarComSeta"
          >
            {{ aba.texto }}
          </button>
        </div>
        <div id="painel-conta" role="tabpanel" :aria-labelledby="`aba-${modo}`">
          <FormularioConta ref="formulario" :modo="modo" @pediu="espera = $event" />
        </div>
        <p class="sem-conta">
          {{ TEXTOS.prefere }}
          <RouterLink :to="{ name: 'jornada' }">{{ TEXTOS.semConta }}</RouterLink>
        </p>
        <p class="esqueceu">
          {{ TEXTOS.esqueceu }}
          <RouterLink :to="{ name: 'esqueci-senha' }">{{ TEXTOS.recuperar }}</RouterLink>
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.entrar {
  max-width: 1120px;
  margin: 0 auto;
  padding: 56px 40px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 48px;
}

.porque {
  flex: 1 1 380px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

h1 {
  margin: 0;
  font-size: 40px;
  line-height: 1.15;
}

.explicacao {
  margin: 0;
  color: var(--texto2);
  font-size: 17px;
  line-height: 1.6;
}

ul {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 15px;
  line-height: 1.5;
}

li svg {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  color: var(--sucesso);
}

.por-enquanto {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
  padding: 16px;
  border: 1px solid var(--roxo-borda);
  border-radius: var(--raio-m);
  background: var(--roxo-fundo);
  font-size: 14px;
  line-height: 1.5;
}

.por-enquanto svg {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  color: var(--roxo);
}

.cartao {
  flex: 1 1 420px;
  min-width: 0;
  padding: 28px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.abas {
  display: flex;
  gap: 6px;
  margin-bottom: 24px;
  padding: 4px;
  border-radius: var(--raio-m);
  background: var(--painel2);
}

.abas button {
  flex: 1;
  min-height: 44px;
  border: 1px solid transparent;
  border-radius: var(--raio-p);
  background: transparent;
  color: var(--texto2);
  font-family: var(--fonte-texto);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.abas button[aria-selected='true'] {
  border-color: var(--roxo-borda);
  background: var(--painel);
  color: var(--roxo);
}

.sem-conta,
.esqueceu {
  margin: 20px 0 0;
  color: var(--texto2);
  font-size: 14px;
  text-align: center;
}

.esqueceu {
  margin-top: 10px;
}

.sem-conta a,
.esqueceu a {
  font-weight: 700;
}

@media (max-width: 640px) {
  .entrar {
    padding: 32px 20px;
    gap: 32px;
  }

  h1 {
    font-size: 32px;
  }

  /* No celular o formulário vem primeiro: quem abriu esta tela quer entrar */
  .cartao {
    order: -1;
    flex-basis: 100%;
    padding: 20px;
  }

  .porque {
    flex-basis: 100%;
  }
}
</style>

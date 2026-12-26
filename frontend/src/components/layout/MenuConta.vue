<script setup lang="ts">
// O círculo com a inicial de quem está logado, no cabeçalho. Abre um menu com o nome, o
// e-mail, Configurações e Sair (escolha do dono na H18). O nome e o e-mail são só texto:
// servem para a pessoa ver em qual conta entrou.
//
// Fecha com Esc, clicando fora, saindo com o Tab ou trocando de tela.
import { computed, onScopeDispose, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { ErroDaConta, type Usuario } from '@/api/conta'
import { useContaStore } from '@/stores/conta'
import { useEnvioStore } from '@/stores/envio'

const props = defineProps<{ usuario: Usuario }>()

const TEXTOS = {
  conta: 'Conta de',
  configuracoes: 'Configurações',
  sair: 'Sair',
  saindo: 'Saindo...',
}

/** Os três pontos quebram o texto em letras inteiras: um emoji não vira meio emoji. */
const inicial = computed(() => [...props.usuario.nome][0]?.toLocaleUpperCase('pt-BR'))

const aberto = ref(false)
const saindo = ref(false)
const erro = ref('')
const raiz = useTemplateRef('raiz')
const circulo = useTemplateRef('circulo')

function alternar() {
  aberto.value = !aberto.value
  erro.value = ''
}

function fecharComEsc() {
  if (!aberto.value) return
  aberto.value = false
  circulo.value?.focus() // o foco não pode sumir junto com o menu
}

function ehFora(alvo: EventTarget | null) {
  return alvo instanceof Node && !raiz.value?.contains(alvo)
}

function aoSairComTab(evento: FocusEvent) {
  if (ehFora(evento.relatedTarget)) aberto.value = false
}

function aoClicarNaPagina(evento: Event) {
  if (ehFora(evento.target)) aberto.value = false
}
document.addEventListener('pointerdown', aoClicarNaPagina)
onScopeDispose(() => document.removeEventListener('pointerdown', aoClicarNaPagina))

const route = useRoute()
watch(
  () => route.fullPath,
  () => (aberto.value = false),
)

const conta = useContaStore()
const envio = useEnvioStore()
const router = useRouter()

async function sair() {
  if (saindo.value) return
  saindo.value = true
  erro.value = ''
  try {
    // O último treino pode ainda não ter subido, e este computador pode ser de outra pessoa
    await envio.atualizar()
    await conta.sair()
    await router.push({ name: 'inicio' })
  } catch (motivo) {
    if (!(motivo instanceof ErroDaConta)) throw motivo
    erro.value = motivo.message
  } finally {
    saindo.value = false
  }
}
</script>

<template>
  <div ref="raiz" class="menu-conta" @keydown.esc="fecharComEsc" @focusout="aoSairComTab">
    <button
      ref="circulo"
      type="button"
      class="circulo"
      :aria-label="`${TEXTOS.conta} ${usuario.nome}`"
      :aria-expanded="aberto"
      aria-controls="painel-da-conta"
      @click="alternar"
    >
      {{ inicial }}
    </button>
    <div v-if="aberto" id="painel-da-conta" class="painel">
      <div class="quem">
        <p class="nome">{{ usuario.nome }}</p>
        <p class="email">{{ usuario.email }}</p>
      </div>
      <RouterLink :to="{ name: 'configuracoes' }" class="item" @click="aberto = false">
        <!-- Engrenagem -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3.5" />
          <path
            d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"
          />
        </svg>
        {{ TEXTOS.configuracoes }}
      </RouterLink>
      <button type="button" class="item" @click="sair">
        <!-- Porta com seta para fora -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />
        </svg>
        {{ saindo ? TEXTOS.saindo : TEXTOS.sair }}
      </button>
      <p v-if="erro" class="erro" role="alert">{{ erro }}</p>
    </div>
  </div>
</template>

<style scoped>
.menu-conta {
  position: relative;
}

.circulo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 50%;
  background: var(--roxo-fundo);
  color: var(--roxo);
  font-family: var(--fonte-titulo);
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
}

.circulo:hover,
.circulo[aria-expanded='true'] {
  border-color: var(--roxo);
}

.painel {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 10;
  width: 260px;
  max-width: calc(100vw - 40px);
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
  background: var(--painel);
  overflow: hidden;
}

.quem {
  padding: 14px 16px;
}

.quem p {
  margin: 0;
  overflow-wrap: anywhere;
}

.nome {
  font-weight: 700;
}

.email {
  color: var(--texto2);
  font-size: 13px;
}

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 46px;
  padding: 0 16px;
  border: 0;
  border-top: 1px solid var(--borda);
  background: transparent;
  color: var(--texto);
  font-family: var(--fonte-texto);
  font-size: 15px;
  text-decoration: none;
  cursor: pointer;
}

.item:hover {
  background: var(--painel2);
}

/* O painel corta o que passa da borda: o contorno do foco fica por dentro */
.item:focus-visible {
  outline-offset: -3px;
}

.item svg {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  color: var(--texto2);
}

.erro {
  margin: 0;
  padding: 12px 16px;
  border-top: 1px solid var(--borda);
  background: var(--erro-fundo);
  font-size: 13px;
  line-height: 1.5;
}
</style>

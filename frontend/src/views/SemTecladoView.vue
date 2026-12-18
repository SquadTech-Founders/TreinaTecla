<script setup lang="ts">
// Aviso de teclado físico ausente (tela "Opa, cadê o teclado?" dos mockups).
//
// O router traz a pessoa para cá quando ela tenta treinar num celular ou tablet. O resto
// do app continua abrindo. Apertou uma tecla de verdade, segue para onde queria ir.
//
// Privacidade (RN20): a tela só confere SE chegou uma tecla. Não olha nem guarda qual foi.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { rotaDepois } from '@/router/depois'
import { useTecladoStore } from '@/stores/teclado'
import { ehTeclaFisica } from '@/teclado/fisico'

const TEXTOS = {
  titulo: 'Opa, cadê o teclado?',
  // Na H22, com a tela Progresso pronta: "dá pra espiar seu progresso" e "Ver meu progresso"
  explicacao:
    'Esse curso é pra teclado físico de computador ou notebook. Pelo celular dá pra espiar os módulos, mas o treino não abre.',
  verModulos: 'Ver os módulos do curso',
  copiar: 'Copiar link pro computador',
  copiou: 'Link copiado! Manda pra você mesmo e abre no computador.',
  naoCopiou: 'Não deu pra copiar. O endereço é esse aqui:',
  noComputador:
    'Tá no computador e viu este aviso? Aperta qualquer tecla que a gente confere de novo.',
}

const route = useRoute()
const router = useRouter()
const teclado = useTecladoStore()

function aoApertar(evento: KeyboardEvent) {
  if (!ehTeclaFisica(evento.code)) return
  teclado.marcarTeclaFisica()
  // replace: o botão Voltar do navegador não cai de novo no aviso
  router.replace({ name: rotaDepois(router, route, 'inicio') })
}

onMounted(() => window.addEventListener('keydown', aoApertar))
onBeforeUnmount(() => window.removeEventListener('keydown', aoApertar))

/** O endereço que a pessoa abre no computador: a página inicial. */
const link = new URL(router.resolve({ name: 'inicio' }).href, window.location.origin).href
const copia = ref<'nada' | 'copiou' | 'falhou'>('nada')

async function copiarLink() {
  try {
    await navigator.clipboard.writeText(link)
    copia.value = 'copiou'
  } catch {
    // Sem permissão, ou página sem HTTPS: mostra o endereço para a pessoa anotar
    copia.value = 'falhou'
  }
}
</script>

<template>
  <div class="sem-teclado">
    <span class="icone" aria-hidden="true">
      <!-- Teclado riscado -->
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
      >
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10" />
        <path d="M3 3l18 18" />
      </svg>
    </span>
    <h1>{{ TEXTOS.titulo }}</h1>
    <p class="explicacao">{{ TEXTOS.explicacao }}</p>

    <div class="botoes">
      <BotaoAcao :to="{ name: 'jornada' }" grande>{{ TEXTOS.verModulos }}</BotaoAcao>
      <BotaoAcao variante="secundario" grande @click="copiarLink">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <rect x="8" y="8" width="12" height="12" rx="2" />
          <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
        </svg>
        {{ TEXTOS.copiar }}
      </BotaoAcao>
      <p class="copia" role="status">
        <template v-if="copia === 'copiou'">{{ TEXTOS.copiou }}</template>
        <template v-else-if="copia === 'falhou'">
          {{ TEXTOS.naoCopiou }} <strong>{{ link }}</strong>
        </template>
      </p>
    </div>

    <p class="nota">{{ TEXTOS.noComputador }}</p>
  </div>
</template>

<style scoped>
.sem-teclado {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  max-width: 440px;
  margin: 0 auto;
  padding: 40px 26px 24px;
  text-align: center;
}

.icone {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 120px;
  border-radius: 30px;
  background: var(--aviso-fundo);
  color: var(--aviso);
}

.icone svg {
  width: 66px;
  height: 66px;
}

h1 {
  margin: 0;
  font-size: 28px;
  line-height: 1.2;
}

p {
  margin: 0;
  color: var(--texto2);
  line-height: 1.6;
}

.explicacao {
  font-size: 16px;
}

.botoes {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin-top: 8px;
}

.copia {
  min-height: 48px; /* o recado aparece sem empurrar a tela */
  font-size: 14px;
  line-height: 24px;
}

.copia strong {
  color: var(--texto);
  overflow-wrap: anywhere;
}

.nota {
  font-size: 13px;
}
</style>

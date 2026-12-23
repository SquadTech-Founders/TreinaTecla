<script setup lang="ts">
// Checagem do teclado (tela 04 dos mockups): a pessoa aperta a tecla logo à
// direita do L. Saiu Ç, é ABNT2. Saiu outra coisa, a tela avisa, ensina a trocar
// o layout e deixa seguir mesmo assim.
//
// Privacidade: a tela só escuta o teclado enquanto a caixa está com foco, olha
// uma tecla e guarda só o resultado ('abnt2' ou 'outro').
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import TecladoVirtual from '@/components/teclado/TecladoVirtual.vue'
import { nomeTecla } from '@/motor'
import { rotaDepois } from '@/router/depois'
import { useProgressoStore } from '@/stores/progresso'
import { useTecladoStore } from '@/stores/teclado'
import { layoutPelaTecla, TECLA_DA_CHECAGEM, type Layout } from '@/teclado/checagem'

const TEXTOS = {
  titulo: 'Primeiro: seu teclado é ABNT2?',
  desenho: 'Desenho do teclado ABNT2, com a tecla à direita do L em destaque: é o Ç.',
  esperando: 'Tô esperando você apertar a tecla…',
  semFoco: 'Clica aqui e aperta a tecla.',
  privacidade:
    'A gente só olha essa tecla, e só com essa caixa selecionada. Nada é enviado pra lugar nenhum.',
  dicaModulo:
    'O Módulo 1 funciona em qualquer teclado, mas o Ç entra já no Módulo 2. Vale a pena trocar antes.',
  continuar: 'Continuar',
  continuarAssim: 'Continuar mesmo assim',
  umAcento: 'um acento',
}

/** Tecla que não escreve nada: o navegador dá o nome dela em inglês (Enter, Shift, F5). */
const TECLA_COM_NOME = /^[A-Z][A-Za-z0-9]+$/

const route = useRoute()
const router = useRouter()
const teclado = useTecladoStore()
const progresso = useProgressoStore()

const ouvindo = ref(false)
/** A última tecla que interessou, do jeito que aparece na tela: "Ç", ";", "um acento". */
const saiu = ref<string | null>(null)
/** null = ainda não apertou a tecla certa. */
const layout = ref<Layout | null>(null)

const caixa = useTemplateRef('caixa')
const botaoContinuar = useTemplateRef('botaoContinuar')

// Abriu a tela: já dá para apertar, sem precisar clicar
onMounted(() => caixa.value?.focus())

async function aoApertar(evento: KeyboardEvent) {
  // Atalhos do navegador e tecla segurada ficam de fora
  if (evento.ctrlKey || evento.altKey || evento.metaKey || evento.repeat) return
  const acento = evento.key === 'Dead'
  // Tab, Shift, Enter e setas seguem normais
  if (TECLA_COM_NOME.test(evento.key) && !acento) return
  evento.preventDefault() // no Firefox, / e ' abririam a busca na página

  // Com um acento apertado antes, o Firefox pode juntar os dois ("~ç"): vale o último
  const caractere = evento.key.slice(-1)
  const novo = layoutPelaTecla(evento.code, acento ? '' : caractere)
  if (!novo && layout.value) return // já sabemos o layout: outra tecla não muda nada
  saiu.value = acento ? TEXTOS.umAcento : nomeTecla(caractere)
  layout.value = novo

  if (novo === 'abnt2') {
    await nextTick()
    botaoContinuar.value?.$el.focus() // agora é só apertar Enter
  }
}

function continuar() {
  if (!layout.value) return
  teclado.guardar(layout.value)
  // replace: o botão Voltar do navegador não cai de novo na checagem
  const pedida = rotaDepois(router, route, '')
  if (!progresso.papoRetoVisto) {
    // No começo, o passo 2 é o papo reto. Ele guarda a tela que pediu a checagem
    router.replace({ name: 'papo-reto', query: pedida ? { depois: pedida } : {} })
  } else {
    // Refez a checagem: volta para a tela que pediu (?depois=treino) ou para a Jornada
    router.replace({ name: pedida || 'jornada' })
  }
}

/** Os três cartões: o que já foi conferido. */
const itens = computed(() => [
  saiu.value
    ? { texto: 'Teclado físico encontrado', situacao: 'ok' }
    : { texto: 'Teclado físico', situacao: 'espera' },
  layout.value === 'outro'
    ? { texto: 'O layout não é ABNT2', situacao: 'aviso' }
    : { texto: 'Layout ABNT2', situacao: layout.value ? 'ok' : 'espera' },
  { texto: 'Acentos: a gente testa mais pra frente', situacao: 'espera' },
])
</script>

<template>
  <div class="checagem">
    <div class="topo">
      <h1>{{ TEXTOS.titulo }}</h1>
      <p>
        Coisa rápida. Aperta a tecla que fica <strong>logo à direita do L</strong>. Num teclado
        brasileiro, ela é o Ç.
      </p>
    </div>

    <div
      ref="caixa"
      class="caixa"
      :class="{ ouvindo }"
      tabindex="0"
      role="group"
      aria-label="Checagem do teclado"
      @focus="ouvindo = true"
      @blur="ouvindo = false"
      @keydown="aoApertar"
    >
      <TecladoVirtual :destaque="TECLA_DA_CHECAGEM" :descricao="TEXTOS.desenho" />

      <div class="situacao" :class="layout" role="status">
        <kbd v-if="layout && saiu" class="saiu" :class="{ comprido: saiu.length > 1 }">{{
          saiu
        }}</kbd>
        <p v-if="layout === 'abnt2'">
          <strong>Recebemos um Ç.</strong> Show! Teclado ABNT2 confirmado.
        </p>
        <p v-else-if="layout === 'outro'">
          <strong>Era pra sair Ç.</strong> Seu teclado deve estar configurado em outro layout, como
          o US-Internacional.
        </p>
        <p v-else-if="saiu">
          Essa aí foi <strong>{{ saiu }}</strong
          >. É a vizinha da direita do L, a que tá brilhando no desenho.
        </p>
        <p v-else>{{ ouvindo ? TEXTOS.esperando : TEXTOS.semFoco }}</p>
      </div>
    </div>

    <ul class="itens">
      <li v-for="item in itens" :key="item.texto" :class="item.situacao">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          aria-hidden="true"
        >
          <path v-if="item.situacao === 'ok'" d="M5 12l5 5 9-10" />
          <path v-else-if="item.situacao === 'aviso'" d="M12 4l9 16H3zM12 10v4M12 17v.5" />
          <template v-else>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </template>
        </svg>
        {{ item.texto }}
      </li>
    </ul>

    <section v-if="layout === 'outro'" class="ajuda">
      <h2>Como trocar pra ABNT2</h2>
      <div class="sistemas">
        <div>
          <h3>Windows 11</h3>
          <ol>
            <li>Abre Configurações, Hora e idioma, Idioma e região.</li>
            <li>Nos três pontinhos do Português (Brasil), clica em Opções de idioma.</li>
            <li>
              Em Teclados, clica em Adicionar um teclado e escolhe
              <strong>Português (Brasil ABNT2)</strong>.
            </li>
            <li>Aperta Windows + Espaço até aparecer o ABNT2.</li>
          </ol>
          <p>No Windows 10: Hora e idioma, Idioma, Português (Brasil), Opções.</p>
        </div>
        <div>
          <h3>Linux (Ubuntu)</h3>
          <ol>
            <li>Abre Configurações, Teclado.</li>
            <li>Em Fontes de entrada, clica no + e escolhe <strong>Português (Brasil)</strong>.</li>
            <li>Aperta Super + Espaço até aparecer o pt.</li>
          </ol>
        </div>
      </div>
      <p>
        <strong>Trocou?</strong> Clica no teclado aqui em cima e aperta a tecla de novo. Se o seu
        teclado é importado e tem ; impresso nela, tudo bem: com o layout trocado, ela passa a fazer
        Ç.
      </p>
    </section>

    <div class="pe">
      <p>{{ layout === 'outro' ? TEXTOS.dicaModulo : TEXTOS.privacidade }}</p>
      <BotaoAcao
        v-if="layout"
        ref="botaoContinuar"
        grande
        :variante="layout === 'abnt2' ? 'primario' : 'secundario'"
        @click="continuar"
      >
        {{ layout === 'abnt2' ? TEXTOS.continuar : TEXTOS.continuarAssim }}
      </BotaoAcao>
    </div>
  </div>
</template>

<style scoped>
.checagem {
  max-width: 1000px;
  margin: 0 auto;
  padding: 48px 40px;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.topo {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

h1 {
  margin: 0;
  font-size: 38px;
  line-height: 1.15;
}

p {
  margin: 0;
  line-height: 1.6;
}

.topo p {
  color: var(--texto2);
  font-size: 17px;
}

.topo strong {
  color: var(--texto);
}

.caixa {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 28px;
  border: 2px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
  cursor: pointer;
}

/* A borda roxa já mostra que a caixa está com foco (igual à área de treino) */
.caixa.ouvindo {
  border-color: var(--roxo-borda);
  outline: none;
}

.situacao {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  min-height: 78px; /* o resultado aparece sem empurrar a tela */
  padding: 16px 18px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
  background: var(--painel2);
  font-size: 16px;
}

.situacao p {
  flex: 1 1 300px;
}

.situacao.abnt2 {
  border-color: var(--sucesso);
  background: var(--sucesso-fundo);
}

.situacao.outro {
  border-color: var(--aviso);
  background: var(--aviso-fundo);
}

.saiu {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 44px;
  border-radius: 10px;
  background: var(--painel);
  font-family: var(--fonte-digitacao);
  font-size: 24px;
  font-weight: 700;
}

.saiu.comprido {
  padding: 0 12px;
  font-size: 15px;
}

.abnt2 .saiu {
  color: var(--sucesso);
}

.outro .saiu {
  color: var(--aviso);
}

.itens {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}

.itens li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--borda);
  border-radius: 14px;
  background: var(--painel);
  font-size: 15px;
}

.itens svg {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
}

.itens .espera {
  color: var(--texto2);
}

.itens .ok svg {
  color: var(--sucesso);
}

.itens .aviso svg {
  color: var(--aviso);
}

.ajuda {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px 28px;
  border: 1px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
  font-size: 15px;
}

.ajuda h2,
.ajuda h3 {
  margin: 0;
}

.ajuda h2 {
  font-size: 21px;
}

.ajuda h3 {
  font-size: 16px;
}

.sistemas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px 32px;
}

.ajuda ol {
  margin: 8px 0;
  padding-left: 22px;
  line-height: 1.7;
}

.sistemas p {
  color: var(--texto2);
  font-size: 14px;
}

.pe {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 52px;
}

.pe p {
  flex: 1 1 380px;
  color: var(--texto2);
  font-size: 14px;
}
</style>

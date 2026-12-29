<script setup lang="ts">
// Missões fora do app (H28): a da semana, a pergunta de como foi e as que já passaram.
//
// Abre quando o aluno domina a linha central. Antes disso, a tela mostra um exemplo, trancado.
//
// A pergunta abre no último dia da missão. Quem não respondeu a tempo ainda pode contar a da semana
// passada, antes da de agora.
import { computed, ref, useTemplateRef } from 'vue'

import AvisoApi from '@/components/AvisoApi.vue'
import GrupoOpcoes from '@/components/base/GrupoOpcoes.vue'
import EsperaDaConta from '@/components/jornada/EsperaDaConta.vue'
import CartaoMissao from '@/components/missoes/CartaoMissao.vue'
import PerguntaMissao from '@/components/missoes/PerguntaMissao.vue'
import { useMissoes } from '@/composables/useMissoes'
import { useModulos } from '@/composables/useModulos'
import {
  MISSOES,
  OPCOES_DA_MISSAO,
  PERGUNTA_DA_MISSAO,
  quandoTermina,
  type SemanaDeMissao,
} from '@/curso/missoes'
import { formatarDia, formatarDiaDaSemana } from '@/formatos'
import type { Dia } from '@/motor'
import type { RespostaDaMissao } from '@/progresso/formato'
import { useEnvioStore } from '@/stores/envio'
import { useProgressoStore } from '@/stores/progresso'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Missões fora do app',
  explicacao:
    'Técnica que só vive aqui dentro some. A missão é levar os dez dedos pro seu dia a dia.',
  carregando: 'Buscando suas missões… \u23F3',
  trancado: 'Ainda trancado.',
  comoLibera:
    'As missões liberam quando você dominar a linha central (Módulo 5). Uma por semana. Dá uma olhada em como vai ser:',
  exemplo: 'Missão da semana · exemplo',
  prazoDoExemplo: '7 dias pra cumprir',
  daSemana: 'Missão da semana',
  daPassada: 'Semana passada · conta como foi',
  terminou: 'terminou',
  anteriores: 'Missões anteriores',
  nadaTrancado: 'Nada aqui ainda. A primeira chega depois do Módulo 5.',
  nadaAinda: 'Nada aqui ainda. Cada missão entra quando você contar como foi.',
}

const progresso = useProgressoStore()
const envio = useEnvioStore()
const { situacao, ctx, carregar } = useModulos()
const { hoje, semanas, atual, passada, ultimoDia } = useMissoes(ctx)

/** Respondeu nesta visita: a pergunta continua na tela, para dar para ler o recado e trocar. */
const respondidasAgora = ref<Dia[]>([])
const mostraPassada = computed(
  () =>
    passada.value &&
    (!passada.value.resposta || respondidasAgora.value.includes(passada.value.inicio)),
)

/** As que já acabaram e têm resposta, da mais nova para a mais antiga. */
const anteriores = computed(() =>
  semanas.value
    .slice(0, mostraPassada.value ? -2 : -1)
    .filter((semana) => semana.resposta)
    .reverse(),
)

function responder({ inicio, missao }: SemanaDeMissao, resposta: RespostaDaMissao) {
  respondidasAgora.value.push(inicio)
  progresso.responderMissao(inicio, missao.id, resposta)
}

function textoDaResposta({ resposta }: SemanaDeMissao): string | undefined {
  return OPCOES_DA_MISSAO.find(({ valor }) => valor === resposta)?.texto
}

/** O botão clicado sumiu (EsperaDaConta): o foco vai para o começo da tela. */
const titulo = useTemplateRef('titulo')
</script>

<template>
  <div class="missoes">
    <div class="titulo">
      <h1 ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h1>
      <p>{{ TEXTOS.explicacao }}</p>
    </div>

    <EsperaDaConta v-if="envio.esperandoConta" @respondeu="titulo?.focus()" />
    <p v-else-if="situacao === 'carregando'" role="status">{{ TEXTOS.carregando }}</p>
    <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
    <template v-else>
      <template v-if="atual">
        <CartaoMissao
          v-if="passada && mostraPassada"
          class="passada"
          :missao="passada.missao"
          :selo="TEXTOS.daPassada"
          :prazo="`${TEXTOS.terminou} ${formatarDiaDaSemana(passada.fim)}`"
        >
          <PerguntaMissao
            :semana="passada"
            :seguinte="atual"
            @respondeu="responder(passada, $event)"
          />
        </CartaoMissao>
        <CartaoMissao
          class="atual"
          :missao="atual.missao"
          :selo="TEXTOS.daSemana"
          :prazo="quandoTermina(atual, hoje)"
        >
          <PerguntaMissao v-if="ultimoDia" :semana="atual" @respondeu="responder(atual, $event)" />
          <p v-else>
            No último dia ({{ formatarDiaDaSemana(atual.fim) }}, {{ formatarDia(atual.fim) }}),
            volta aqui pra contar em quantos dias você conseguiu.
          </p>
        </CartaoMissao>
      </template>
      <template v-else>
        <section class="trancado">
          <span class="cadeado" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </span>
          <p>
            <strong>{{ TEXTOS.trancado }}</strong> {{ TEXTOS.comoLibera }}
          </p>
        </section>
        <CartaoMissao
          class="exemplo"
          :missao="MISSOES[0]!"
          :selo="TEXTOS.exemplo"
          :prazo="TEXTOS.prazoDoExemplo"
        >
          <fieldset disabled>
            <GrupoOpcoes :titulo="PERGUNTA_DA_MISSAO" :opcoes="OPCOES_DA_MISSAO" model-value="" />
          </fieldset>
        </CartaoMissao>
      </template>

      <section class="anteriores" aria-labelledby="titulo-anteriores">
        <h2 id="titulo-anteriores">{{ TEXTOS.anteriores }}</h2>
        <ul v-if="anteriores.length > 0">
          <li v-for="semana in anteriores" :key="semana.inicio">
            <strong>{{ semana.missao.titulo }}</strong>
            <span>{{ formatarDia(semana.inicio) }} a {{ formatarDia(semana.fim) }}</span>
            <span>Dias que deu certo: {{ textoDaResposta(semana) }}</span>
          </li>
        </ul>
        <p v-else>{{ atual ? TEXTOS.nadaAinda : TEXTOS.nadaTrancado }}</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.missoes {
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px;
}

.titulo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

h1 {
  margin: 0;
  font-size: 34px;
}

/* Recebe o foco só para o leitor de tela começar por ele: não é de clicar */
h1:focus {
  outline: none;
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 15px;
  line-height: 1.6;
}

.titulo p {
  font-size: 16px;
}

.trancado {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  border: 1px dashed var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.trancado p {
  flex: 1 1 240px;
  color: var(--texto);
}

.cadeado {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: var(--raio-m);
  background: var(--painel2);
  color: var(--texto2);
}

.cadeado svg {
  width: 22px;
  height: 22px;
}

fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.anteriores {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

h2 {
  margin: 0;
  font-size: 19px;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  padding: 12px 0;
  border-top: 1px solid var(--borda);
  color: var(--texto2);
  font-size: 14px;
}

li strong {
  flex: 1 1 240px;
  color: var(--texto);
  font-size: 15px;
}

@media (max-width: 640px) {
  .missoes {
    padding: 24px 20px;
  }
}
</style>

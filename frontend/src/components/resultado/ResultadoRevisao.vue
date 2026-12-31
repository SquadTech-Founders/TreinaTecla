<script setup lang="ts">
// O resultado da revisão: passou ou não, como ficou a escada, o que faltou e o próximo passo.
//
// Só mostra: quem decide se passou e em que degrau fica é o motor, e quem salva é a RevisaoView.
import { computed, onMounted, useTemplateRef } from 'vue'

import type { Etapa } from '@/api/etapas'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CarimbosDias from '@/components/base/CarimbosDias.vue'
import FestaDaMeta from '@/components/meta/FestaDaMeta.vue'
import { textoDoMotivo } from '@/curso/motivos'
import { fraseDoQuePassou, numerosDaRevisao } from '@/curso/numeros'
import { tituloDaRecuperacao } from '@/curso/recuperacao'
import { degrausDaRevisao, quandoRevisar } from '@/curso/revisao'
import type { ContextoMotor, ResultadoRevisao } from '@/motor'
import TeclaPorTecla from './TeclaPorTecla.vue'

const props = defineProps<{
  resultado: ResultadoRevisao
  ctx: ContextoMotor
  etapa: Etapa
  usouAjuda: boolean
}>()
const emit = defineEmits<{ deNovo: [] }>()

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  subiu: 'Revisão feita! Subiu um degrau. \u{1F389}',
  completou: 'Escada completa! \u{1F3C6}',
  manutencao: 'Manutenção em dia! \u{1F389}',
  recuperou: 'Agora sim! Revisão feita. \u{1F389}',
  quase: 'Quase! A mão deu uma enferrujada.',
  desceu: 'Desceu um degrau só, e o resto da escada continua seu. Passou na próxima, recupera ele.',
  primeiroDegrau:
    'Você tá no primeiro degrau, então não tem de onde cair. É treinar e tentar de novo.',
  pratica: 'Valeu como prática',
  praticaTexto: 'Você pediu ajuda, então a escada não mexeu. A revisão continua te esperando.',
  jaFeita: 'Essa revisão já tava feita',
  jaFeitaTexto: 'Ela foi feita em outra aba. O que você digitou aqui entrou como prática.',
  escada: 'Escada de revisões',
  numeros: 'Os números da revisão',
  semMeta: 'sem meta na revisão',
  faltou: 'O que faltou',
  caminho: 'O caminho de volta pra escada',
  rodada: 'ela já puxa as teclas que mais te deram trabalho.',
  recuperacao: 'uns 3 minutos, só com o que tá te travando, e fecha com palavras reais.',
  revisao: (depoisDe: string) => `libera assim que a ${depoisDe} terminar. Pode ser hoje mesmo.`,
  treinar: 'Começar pelo treino',
  recuperar: 'Fazer a recuperação',
  depois: 'Fazer depois',
  proximoPasso: 'Próximo passo',
  semAjuda: 'A revisão, agora sem ajuda',
  valendo: 'Fazer a revisão valendo',
  treinarMais: 'Treinar mais um pouco',
  jornada: 'Voltar pra Jornada',
}

/** O resultado é uma foto: vale a hora em que a revisão terminou. */
const agora = new Date()
const quando = quandoRevisar(props.ctx, props.resultado.proxima, agora)

const fim = computed(() => {
  if (!props.resultado.conta) return props.usouAjuda ? 'pratica' : 'ja-feita'
  return props.resultado.passou ? 'passou' : 'quase'
})

const titulo = computed(() => {
  const { nivel, nivelAntes, emManutencao, recuperou } = props.resultado
  switch (fim.value) {
    case 'pratica':
      return TEXTOS.pratica
    case 'ja-feita':
      return TEXTOS.jaFeita
    case 'quase':
      return TEXTOS.quase
    default:
      if (recuperou) return TEXTOS.recuperou
      if (!emManutencao) return TEXTOS.subiu
      return nivel > nivelAntes ? TEXTOS.completou : TEXTOS.manutencao
  }
})

const texto = computed(() => {
  switch (fim.value) {
    case 'pratica':
      return TEXTOS.praticaTexto
    case 'ja-feita':
      return TEXTOS.jaFeitaTexto
    case 'quase':
      return props.resultado.nivel < props.resultado.nivelAntes
        ? TEXTOS.desceu
        : TEXTOS.primeiroDegrau
    default:
      return `A próxima é ${quando}.`
  }
})

const degraus = computed(() => {
  const { nivel, proxima } = props.resultado
  return degrausDaRevisao(props.ctx, { nivel, proxima, falhas: 0 }, agora)
})
const numeros = computed(() => numerosDaRevisao(props.resultado, props.etapa, props.ctx))
const motivos = computed(() =>
  props.resultado.motivos.map((motivo) => textoDoMotivo(motivo, props.ctx.config)),
)
const certo = computed(() => fraseDoQuePassou(numeros.value))
const query = computed(() => ({ modulo: props.etapa.modulo }))
/** Com tecla fraca, a rodada de treino vira a recuperação: continua um passo só. */
const recupera = computed(() => props.resultado.paraRecuperar.length > 0)

// O foco vai para o título, não para um botão, porque um espaço apertado no embalo
// começaria outra coisa sem querer
const cabeca = useTemplateRef('cabeca')
onMounted(() => cabeca.value?.focus())
</script>

<template>
  <section class="resultado" :class="fim" aria-labelledby="titulo-resultado">
    <div class="topo">
      <span class="icone" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
          <path v-if="fim === 'passou' || fim === 'ja-feita'" d="M5 12l5 5 9-10" />
          <template v-else>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 7v6M12 16.5v.5" stroke-linecap="round" />
          </template>
        </svg>
      </span>
      <div>
        <h2 id="titulo-resultado" ref="cabeca" tabindex="-1">{{ titulo }}</h2>
        <p>{{ texto }}</p>
        <CarimbosDias class="dias" :carimbos="degraus" :rotulo="TEXTOS.escada" />
      </div>
    </div>

    <div v-if="fim === 'quase'" class="painel faltou">
      <h3>{{ TEXTOS.faltou }}</h3>
      <ul>
        <li v-for="motivo in motivos" :key="motivo.destaque">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
          <span
            ><strong>{{ motivo.destaque }}</strong> · {{ motivo.meta }}</span
          >
        </li>
        <li v-if="certo" class="certo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
          <span>{{ certo }}</span>
        </li>
      </ul>
    </div>

    <dl class="numeros" :aria-label="TEXTOS.numeros">
      <div v-for="numero in numeros" :key="numero.nome" class="painel">
        <dt>{{ numero.nome }}</dt>
        <dd class="valor">{{ numero.valor }}</dd>
        <!-- Na prática não há meta para cobrar -->
        <template v-if="resultado.conta">
          <dd v-if="numero.meta" class="meta" :class="numero.passou ? 'ok' : 'nao'">
            {{ numero.meta }} · {{ numero.passou ? 'passou' : 'faltou' }}
          </dd>
          <dd v-else class="meta">{{ TEXTOS.semMeta }}</dd>
        </template>
      </div>
    </dl>

    <div class="colunas">
      <TeclaPorTecla
        class="painel"
        :resultado="resultado"
        :config="ctx.config"
        onde="nesta revisão"
      />
      <div v-if="fim === 'quase'" class="painel caminho">
        <h3>{{ TEXTOS.caminho }}</h3>
        <ol>
          <li v-if="recupera">
            <strong>{{ tituloDaRecuperacao(resultado.paraRecuperar) }}:</strong>
            {{ TEXTOS.recuperacao }}
          </li>
          <li v-else><strong>Uma rodada de treino:</strong> {{ TEXTOS.rodada }}</li>
          <li>
            <strong>Revisão de novo:</strong>
            {{ TEXTOS.revisao(recupera ? 'recuperação' : 'rodada') }}
          </li>
        </ol>
        <div class="botoes">
          <BotaoAcao :to="{ name: recupera ? 'recuperacao' : 'treino', query }">
            {{ recupera ? TEXTOS.recuperar : TEXTOS.treinar }}
          </BotaoAcao>
          <BotaoAcao :to="{ name: 'jornada' }" variante="secundario">
            {{ TEXTOS.depois }}
          </BotaoAcao>
        </div>
      </div>
    </div>

    <FestaDaMeta />

    <div v-if="fim !== 'quase'" class="passo">
      <div>
        <h3>{{ TEXTOS.proximoPasso }}</h3>
        <p v-if="fim === 'pratica'" class="nome">{{ TEXTOS.semAjuda }}</p>
        <p v-else class="nome">Próxima revisão: {{ quando }}</p>
      </div>
      <div class="botoes">
        <template v-if="fim === 'pratica'">
          <BotaoAcao @click="emit('deNovo')">{{ TEXTOS.valendo }}</BotaoAcao>
          <BotaoAcao :to="{ name: 'treino', query }" variante="secundario">{{
            TEXTOS.treinarMais
          }}</BotaoAcao>
        </template>
        <BotaoAcao
          :to="{ name: 'jornada' }"
          :variante="fim === 'pratica' ? 'secundario' : 'primario'"
        >
          {{ TEXTOS.jornada }}
        </BotaoAcao>
      </div>
    </div>
  </section>
</template>

<style scoped src="./resultado.css"></style>
<style scoped>
/* A prática não é acerto nem erro: fica neutra */
.pratica .topo,
.ja-feita .topo {
  border-color: var(--borda);
  background: var(--painel);
}

.pratica .icone,
.ja-feita .icone {
  background: var(--roxo-botao);
  color: var(--texto-no-roxo);
}
</style>

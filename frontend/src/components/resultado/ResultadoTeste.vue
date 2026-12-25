<script setup lang="ts">
// A tela de resultado do teste (telas 11 e 12 dos mockups): passou ou não, os números com a
// meta de cada um, o que faltou, tecla por tecla, a pergunta do dedo e o próximo passo.
//
// Só mostra: quem decide se passou é o motor, e quem salva é a TesteView.
import { computed, onMounted, useTemplateRef } from 'vue'

import type { Etapa } from '@/api/etapas'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CarimbosDias from '@/components/base/CarimbosDias.vue'
import { carimbosDosDias, POR_QUE_OUTRO_DIA, proximoDia } from '@/curso/dias'
import { nomeSemDetalhe } from '@/curso/modulos'
import { textoDoMotivo } from '@/curso/motivos'
import { tituloDaRecuperacao } from '@/curso/recuperacao'
import { quandoRevisar } from '@/curso/revisao'
import { fraseDoQuePassou, numerosDoTeste } from '@/curso/numeros'
import { diaDoAluno, nomeTecla, somarDias, type ContextoMotor, type ResultadoSessao } from '@/motor'
import type { RespostaDedo } from '@/progresso/formato'
import PerguntaDedo from './PerguntaDedo.vue'
import TeclaPorTecla from './TeclaPorTecla.vue'

const props = defineProps<{
  resultado: ResultadoSessao
  ctx: ContextoMotor
  /** O módulo do teste. */
  etapa: Etapa
  usouAjuda: boolean
  /**
   * O módulo seguinte, e se a aula dele já existe. Só importa para quem dominou este: sem
   * seguinte, era o último, e o resultado vira a festa da linha central.
   */
  proximo?: { etapa: Etapa; aberto: boolean }
}>()
const emit = defineEmits<{ outroTeste: [] }>()
const dedo = defineModel<RespostaDedo | null>('dedo', { required: true })

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  dominou: 'dominado! \u{1F389}',
  linhaCentral: 'Linha central dominada! \u{1F3C6}',
  proximasLetras: 'As próximas letras tão a caminho',
  segurar: 'Até lá, um pouquinho de treino por dia segura o que você aprendeu.',
  revisao: (quando: string) =>
    `Até lá, revisão pra não enferrujar. A primeira é ${quando}, e leva uns 2 minutos.`,
  continuar: 'Continuar treinando',
  passou: 'Mandou bem! Teste aprovado. \u{1F389}',
  quase: 'Quase! Ainda não foi dessa vez.',
  relaxa: 'Relaxa: você não precisa refazer o módulo.',
  rapidinha: 'É só uma recuperação rapidinha, e o teste libera de novo.',
  outraAba: 'Esse módulo já tava dominado',
  outraAbaTexto: 'Ele foi fechado em outra aba. O que você digitou aqui entrou como treino.',
  comAjuda: 'Feito com ajuda na tela. Neste módulo, vale do mesmo jeito.',
  numeros: 'Os números do teste',
  semMeta: 'sem meta neste módulo',
  faltou: 'O que faltou',
  proximoPasso: 'Próximo passo',
  emBreve: 'A aula dele fica pronta na próxima versão. Até lá, dá pra continuar treinando.',
  outro: 'Fazer o próximo teste',
  treinarMais: 'Treinar mais um pouco',
  outroMesmoAssim: 'Fazer outro teste mesmo assim',
  hojeVale: 'E o teste que você já passou hoje continua valendo.',
  sobMedida: 'Feito sob medida pra você',
  caminho: 'O caminho de volta pro teste',
  aquecer: 'normal, pra aquecer. Se ela já resolver, o teste libera direto.',
  recuperacao: 'uns 3 minutos, só com o que tá te travando, e fecha com palavras reais.',
  testeNovo: 'libera assim que a rodada terminar.',
  testeDepois: 'libera assim que a recuperação terminar.',
  treinar: 'Começar pelo treino',
  erroConta: 'Erro corrigido também conta. É assim que a gente sabe o que treinar.',
  depois: 'Fazer depois',
  jornada: 'Voltar pra Jornada',
}

const fim = computed(() => {
  if (props.resultado.tipo === 'treino') return 'outra-aba'
  if (props.resultado.avancou) return 'dominou'
  return props.resultado.qualificou ? 'passou' : 'quase'
})

/** Dominou o último módulo do curso. */
const fechouTudo = computed(() => fim.value === 'dominou' && !props.proximo)

/** Sobrou tecla fraca: o caminho de volta ganha a recuperação (DEC-034). */
const recupera = computed(() => props.resultado.paraRecuperar.length > 0)

/** A tecla mais longe da meta: ela aparece no recado e no treino que vem depois. */
const maisFraca = computed(() => {
  const [pior] = props.resultado.porTecla
    .filter((item) => !item.naMeta)
    .sort((a, b) => (a.precisao ?? 0) - (b.precisao ?? 0))
  return pior ? nomeTecla(pior.tecla) : null
})

/** O resultado é uma foto: vale a hora em que o teste terminou. */
const quando = proximoDia(props.ctx, new Date())
/** O dia de hoje já contou, e os que faltam só vêm em outros dias (RN15). */
const espera = computed(() => props.resultado.progresso?.esperaOutroDia ?? false)
const carimbos = computed(() => {
  const { progresso, qualificou } = props.resultado
  if (!progresso || !qualificou || progresso.diasNecessarios < 2) return null
  return carimbosDosDias(props.ctx, progresso, new Date())
})

/** Só no módulo que entra na escada de revisões. */
const primeiraRevisao = computed(() => {
  const [intervalo] = props.ctx.config.INTERVALOS_REVISAO
  if (!props.etapa.revisar || !intervalo) return null
  const agora = new Date()
  const proxima = somarDias(diaDoAluno(props.ctx, agora), intervalo)
  return TEXTOS.revisao(quandoRevisar(props.ctx, proxima, agora))
})

const titulo = computed(() => {
  switch (fim.value) {
    case 'dominou':
      if (fechouTudo.value) return TEXTOS.linhaCentral
      return `${nomeSemDetalhe(props.etapa)} ${TEXTOS.dominou}`
    case 'passou':
      return TEXTOS.passou
    case 'quase':
      return TEXTOS.quase
    default:
      return TEXTOS.outraAba
  }
})

const texto = computed(() => {
  switch (fim.value) {
    case 'dominou':
    case 'passou':
      return quantosTestes()
    case 'quase': {
      // Com o dia de hoje já contado, o que importa é que ele não se perdeu
      const depois = espera.value
        ? ` ${TEXTOS.hojeVale}`
        : recupera.value
          ? ` ${TEXTOS.rapidinha}`
          : ''
      const relaxa = `${TEXTOS.relaxa}${depois}`
      return maisFraca.value
        ? `Eita, o ${maisFraca.value} tá te dando trabalho \u{1F605} ${relaxa}`
        : relaxa
    }
    default:
      return TEXTOS.outraAbaTexto
  }
})

/** "1 de 2 testes aprovados. Falta 1 pra dominar o módulo." */
function quantosTestes(): string {
  const { progresso } = props.resultado
  if (!progresso) return ''
  const { testes, testesNecessarios, dias, diasNecessarios } = progresso
  if (fechouTudo.value) {
    return `${testes} testes aprovados, em ${dias} dias diferentes${props.etapa.semAjuda ? ' e sem ajuda' : ''}. Seus dedos já sabem o caminho de casa!`
  }
  if (fim.value === 'dominou') {
    return `Fechou os ${testesNecessarios} testes que o módulo pede. Mandou muito!`
  }
  if (espera.value) {
    return `O dia de hoje já contou: ${dias} de ${diasNecessarios} dias. O próximo teste que conta é ${quando}.`
  }
  const faltam = testesNecessarios - testes
  const verbo = faltam === 1 ? 'Falta' : 'Faltam'
  return `${testes} de ${testesNecessarios} testes aprovados. ${verbo} ${faltam} pra dominar o módulo.`
}

const numeros = computed(() => numerosDoTeste(props.resultado, props.etapa, props.ctx.config))
const motivos = computed(() =>
  props.resultado.motivos.map((motivo) => textoDoMotivo(motivo, props.ctx.config)),
)
const certo = computed(() => fraseDoQuePassou(numeros.value))

// O foco vai para o título, não para um botão, porque um espaço apertado no embalo
// começaria outra coisa sem querer
const cabeca = useTemplateRef('cabeca')
onMounted(() => cabeca.value?.focus())
</script>

<template>
  <section
    class="resultado"
    :class="[fim, { festa: fechouTudo }]"
    aria-labelledby="titulo-resultado"
  >
    <div class="topo">
      <div v-if="fechouTudo" class="confete" aria-hidden="true">
        <i
          v-for="n in 24"
          :key="n"
          :style="{ left: `${4 * n}%`, animationDelay: `${((n * 7) % 12) * 0.12}s` }"
        ></i>
      </div>
      <span class="icone" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
          <template v-if="fim === 'quase'">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 7v6M12 16.5v.5" stroke-linecap="round" />
          </template>
          <path v-else d="M5 12l5 5 9-10" />
        </svg>
      </span>
      <div>
        <h2 id="titulo-resultado" ref="cabeca" tabindex="-1">{{ titulo }}</h2>
        <p>{{ texto }}</p>
        <CarimbosDias v-if="carimbos" class="dias" :carimbos="carimbos" />
        <p v-if="usouAjuda && resultado.qualificou" class="detalhe">{{ TEXTOS.comAjuda }}</p>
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
        <!-- Fechado em outra aba, o teste virou treino: não há meta para cobrar -->
        <template v-if="fim !== 'outra-aba'">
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
        :onde="fim === 'outra-aba' ? 'nesta rodada' : 'neste teste'"
      />
      <div v-if="fim === 'quase'" class="painel caminho">
        <p v-if="recupera" class="chamada">{{ TEXTOS.sobMedida }}</p>
        <h3>{{ TEXTOS.caminho }}</h3>
        <ol>
          <li v-if="recupera"><strong>Uma rodada de treino</strong> {{ TEXTOS.aquecer }}</li>
          <li v-else>
            <strong>Uma rodada de treino:</strong>
            {{ maisFraca ? `ela já puxa mais o ${maisFraca}.` : 'pra firmar a mão.' }}
          </li>
          <li v-if="recupera">
            <strong>{{ tituloDaRecuperacao(resultado.paraRecuperar) }}:</strong>
            {{ TEXTOS.recuperacao }}
          </li>
          <li v-if="espera"><strong>Teste novo:</strong> o próximo que conta é {{ quando }}.</li>
          <li v-else>
            <strong>Teste novo:</strong> {{ recupera ? TEXTOS.testeDepois : TEXTOS.testeNovo }}
          </li>
        </ol>
        <div class="botoes">
          <BotaoAcao :to="{ name: 'treino' }">{{ TEXTOS.treinar }}</BotaoAcao>
          <BotaoAcao :to="{ name: 'jornada' }" variante="secundario">
            {{ TEXTOS.depois }}
          </BotaoAcao>
        </div>
        <p class="detalhe">{{ TEXTOS.erroConta }}</p>
      </div>
      <PerguntaDedo v-if="fim !== 'outra-aba'" v-model="dedo" class="painel" />
    </div>

    <div v-if="fim !== 'quase'" class="passo">
      <div>
        <h3>{{ TEXTOS.proximoPasso }}</h3>
        <template v-if="fim === 'passou' && espera">
          <p class="nome">Próximo teste: {{ quando }}</p>
          <p class="detalhe">{{ POR_QUE_OUTRO_DIA }}</p>
        </template>
        <template v-else-if="fim === 'passou'">
          <p class="nome">Mais um teste do {{ nomeSemDetalhe(etapa) }}</p>
        </template>
        <template v-else-if="fim === 'dominou' && proximo">
          <p class="nome">{{ nomeSemDetalhe(proximo.etapa) }}</p>
          <p v-if="!proximo.aberto" class="detalhe">{{ TEXTOS.emBreve }}</p>
        </template>
        <template v-else-if="fechouTudo">
          <p class="nome">{{ TEXTOS.proximasLetras }}</p>
          <p class="detalhe">{{ primeiraRevisao ?? TEXTOS.segurar }}</p>
        </template>
        <p v-else class="nome">Tá na Jornada</p>
      </div>
      <div class="botoes">
        <template v-if="fim === 'passou' && espera">
          <BotaoAcao :to="{ name: 'treino' }">{{ TEXTOS.treinarMais }}</BotaoAcao>
          <BotaoAcao variante="secundario" @click="emit('outroTeste')">
            {{ TEXTOS.outroMesmoAssim }}
          </BotaoAcao>
        </template>
        <BotaoAcao v-else-if="fim === 'passou'" @click="emit('outroTeste')">
          {{ TEXTOS.outro }}
        </BotaoAcao>
        <BotaoAcao v-else-if="fim === 'dominou' && proximo?.aberto" :to="{ name: 'aula' }">
          Bora pro Módulo {{ proximo.etapa.modulo }}
        </BotaoAcao>
        <BotaoAcao v-else-if="fechouTudo" :to="{ name: 'treino' }">
          {{ TEXTOS.continuar }}
        </BotaoAcao>
        <BotaoAcao
          :to="{ name: 'jornada' }"
          :variante="
            fim === 'passou' || fechouTudo || (fim === 'dominou' && proximo?.aberto)
              ? 'secundario'
              : 'primario'
          "
        >
          {{ TEXTOS.jornada }}
        </BotaoAcao>
      </div>
    </div>
  </section>
</template>

<style scoped src="./resultado.css"></style>
<style scoped>
/* A festa de quem fechou a linha central: papel picado que cai uma vez só */
.festa .topo {
  position: relative;
  overflow: hidden;
  border: 2px solid var(--roxo);
  background: var(--roxo-fundo);
}

.festa .icone {
  background: var(--roxo);
}

.confete {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.confete i {
  position: absolute;
  top: -14px;
  width: 8px;
  height: 14px;
  border-radius: 2px;
  background: var(--roxo);
  animation: cair 2.4s ease-in both;
}

.confete i:nth-child(3n) {
  background: var(--sucesso);
}

.confete i:nth-child(3n + 1) {
  background: var(--aviso);
}

@keyframes cair {
  to {
    transform: translateY(320px) rotate(540deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .confete {
    display: none;
  }
}
</style>

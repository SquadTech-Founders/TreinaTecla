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
import { fraseDoQuePassou, numerosDoTeste } from '@/curso/numeros'
import { nomeTecla, type ContextoMotor, type ResultadoSessao } from '@/motor'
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
  continuar: 'Continuar treinando',
  passou: 'Mandou bem! Teste aprovado. \u{1F389}',
  quase: 'Quase! Ainda não foi dessa vez.',
  relaxa: 'Relaxa: você não precisa refazer o módulo.',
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
  caminho: 'O caminho de volta pro teste',
  testeNovo: 'libera assim que a rodada terminar.',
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
      const relaxa = espera.value ? `${TEXTOS.relaxa} ${TEXTOS.hojeVale}` : TEXTOS.relaxa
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
      <TeclaPorTecla class="painel" :resultado="resultado" :config="ctx.config" />
      <div v-if="fim === 'quase'" class="painel caminho">
        <h3>{{ TEXTOS.caminho }}</h3>
        <ol>
          <li>
            <strong>Uma rodada de treino:</strong>
            {{ maisFraca ? `ela já puxa mais o ${maisFraca}.` : 'pra firmar a mão.' }}
          </li>
          <li v-if="espera"><strong>Teste novo:</strong> o próximo que conta é {{ quando }}.</li>
          <li v-else><strong>Teste novo:</strong> {{ TEXTOS.testeNovo }}</li>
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
          <p class="detalhe">{{ TEXTOS.segurar }}</p>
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

<style scoped>
.resultado {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 22px;
  padding: 28px;
  border: 1px solid var(--sucesso);
  border-radius: 18px;
  background: var(--sucesso-fundo);
}

.quase .topo {
  border-color: var(--aviso);
  background: var(--aviso-fundo);
}

.topo > div:not(.confete) {
  flex: 1 1 300px;
  min-width: 0;
}

.icone {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  border-radius: 20px;
  background: var(--sucesso);
  color: var(--painel);
}

.quase .icone {
  background: var(--aviso);
}

.icone svg {
  width: 40px;
  height: 40px;
}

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

h2 {
  margin: 0;
  font-size: 34px;
  line-height: 1.15;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
}

.topo p {
  margin: 6px 0 0;
  font-size: 17px;
  line-height: 1.5;
}

.topo .detalhe,
.detalhe {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.painel {
  padding: 22px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

h3 {
  margin: 0;
  font-size: 20px;
}

.faltou ul {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.faltou li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: var(--raio-m);
  background: var(--erro-fundo);
  line-height: 1.5;
}

.faltou li.certo {
  background: var(--sucesso-fundo);
}

.faltou svg {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  stroke-width: 2.6;
  color: var(--erro);
}

.faltou .certo svg {
  color: var(--sucesso);
}

.numeros {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin: 0;
}

.numeros .painel {
  padding: 18px;
}

dt {
  color: var(--texto2);
  font-size: 13px;
}

dd {
  margin: 0;
}

.valor {
  margin: 6px 0 2px;
  font-family: var(--fonte-titulo);
  font-size: 30px;
  font-weight: 700;
}

.meta {
  color: var(--texto2);
  font-size: 13px;
}

.meta.ok {
  color: var(--sucesso);
  font-weight: 700;
}

.meta.nao {
  color: var(--erro);
  font-weight: 700;
}

.colunas {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
}

.colunas > * {
  flex: 1 1 380px;
  min-width: 0;
}

.caminho {
  display: flex;
  flex-direction: column;
  gap: 14px;
  border: 2px solid var(--roxo);
}

.caminho ol {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding-left: 20px;
  font-size: 15px;
  line-height: 1.5;
}

.passo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 22px;
  border: 1px solid var(--roxo-borda);
  border-radius: var(--raio-g);
  background: var(--roxo-fundo);
}

.passo h3 {
  color: var(--roxo);
  font-family: var(--fonte-texto);
  font-size: 13px;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.nome {
  margin: 4px 0 0;
  font-size: 18px;
  font-weight: 700;
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.dias {
  margin-top: 14px;
}

/* O próximo passo com explicação: o texto divide a linha com os botões */
.passo > div:first-child {
  flex: 1 1 360px;
}

/* Janela estreita: as colunas viram uma pilha sem estourar para o lado */
@media (max-width: 480px) {
  .colunas > * {
    flex-basis: 100%;
  }

  h2 {
    font-size: 28px;
  }
}
</style>

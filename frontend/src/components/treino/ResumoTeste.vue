<script setup lang="ts">
// O fim do teste (provisório): passou ou não, o que faltou e o próximo passo. A tela de
// resultado completa, com tecla por tecla e o "você usou o dedo certo?", é a H13.
import { computed, onMounted, useTemplateRef } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { textoDoMotivo } from '@/curso/motivos'
import { formatarPpm, formatarPrecisaoExata, formatarTempo } from '@/formatos'
import type { ConfigMotor, ResultadoSessao } from '@/motor'

const props = defineProps<{
  resultado: ResultadoSessao
  config: ConfigMotor
  /** "Módulo 1 · ASDF" */
  modulo: string
  usouAjuda: boolean
}>()
const emit = defineEmits<{ outroTeste: [] }>()

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  dominou: 'dominado! \u{1F389}',
  dominouTexto: 'Mandou muito bem. O próximo passo tá na Jornada.',
  passou: 'Passou! \u{1F389}',
  quase: 'Quase! Ainda não foi dessa vez.',
  quaseTexto:
    'Você não precisa refazer o módulo. Faz uma rodada de treino, que já puxa as teclas mais fracas, e o teste libera de novo.',
  outraAba: 'Esse módulo já tava dominado',
  outraAbaTexto: 'Ele foi fechado em outra aba. O que você digitou aqui entrou como treino.',
  faltou: 'O que faltou',
  comAjuda: 'Feito com ajuda na tela. Neste módulo, vale do mesmo jeito.',
  precisao: 'Precisão',
  velocidade: 'Velocidade',
  tempo: 'Tempo',
  outro: 'Fazer o próximo teste',
  treinar: 'Fazer uma rodada de treino',
  jornada: 'Voltar pra Jornada',
}

const fim = computed(() => {
  if (props.resultado.tipo === 'treino') return 'outra-aba'
  if (props.resultado.avancou) return 'dominou'
  return props.resultado.qualificou ? 'passou' : 'quase'
})

const titulo = computed(() => {
  switch (fim.value) {
    case 'dominou':
      return `${props.modulo} ${TEXTOS.dominou}`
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
      return TEXTOS.dominouTexto
    case 'passou':
      return faltaPouco()
    case 'quase':
      return TEXTOS.quaseTexto
    default:
      return TEXTOS.outraAbaTexto
  }
})

/** "1 de 2 testes aprovados. Falta 1 pra dominar o módulo." */
function faltaPouco(): string {
  const { progresso } = props.resultado
  if (!progresso) return ''
  const { testes, testesNecessarios, dias, diasNecessarios } = progresso
  const faltam = testesNecessarios - testes
  if (faltam > 0) {
    const verbo = faltam === 1 ? 'Falta' : 'Faltam'
    return `${testes} de ${testesNecessarios} testes aprovados. ${verbo} ${faltam} pra dominar o módulo.`
  }
  return `Já são ${testes} testes aprovados, mas eles precisam ser em ${diasNecessarios} dias diferentes (até agora: ${dias}).`
}

const motivos = computed(() =>
  props.resultado.motivos.map((motivo) => textoDoMotivo(motivo, props.config)),
)

// Igual ao ResumoRodada: o foco vai para o título, não para um botão, porque um espaço
// apertado no embalo começaria outra coisa sem querer
const cabeca = useTemplateRef('cabeca')
onMounted(() => cabeca.value?.focus())
</script>

<template>
  <section class="resultado" :class="fim" aria-labelledby="titulo-resultado">
    <div class="topo">
      <h2 id="titulo-resultado" ref="cabeca" tabindex="-1">{{ titulo }}</h2>
      <p>{{ texto }}</p>
      <p v-if="usouAjuda && fim !== 'quase'" class="detalhe">{{ TEXTOS.comAjuda }}</p>
    </div>

    <div v-if="motivos.length > 0" class="faltou">
      <h3>{{ TEXTOS.faltou }}</h3>
      <ul>
        <li v-for="motivo in motivos" :key="motivo.destaque">
          <strong>{{ motivo.destaque }}</strong> · {{ motivo.meta }}
        </li>
      </ul>
    </div>

    <dl class="numeros">
      <div>
        <dt>{{ TEXTOS.precisao }}</dt>
        <dd>{{ formatarPrecisaoExata(resultado.precisao) }}</dd>
      </div>
      <div>
        <dt>{{ TEXTOS.velocidade }}</dt>
        <dd>{{ formatarPpm(resultado.ppm) }}</dd>
      </div>
      <div>
        <dt>{{ TEXTOS.tempo }}</dt>
        <dd>{{ formatarTempo(resultado.duracaoMs) }}</dd>
      </div>
    </dl>

    <div class="botoes">
      <BotaoAcao v-if="fim === 'passou'" @click="emit('outroTeste')">{{ TEXTOS.outro }}</BotaoAcao>
      <BotaoAcao v-if="fim === 'quase'" :to="{ name: 'treino' }">{{ TEXTOS.treinar }}</BotaoAcao>
      <BotaoAcao
        :to="{ name: 'jornada' }"
        :variante="fim === 'passou' || fim === 'quase' ? 'secundario' : 'primario'"
      >
        {{ TEXTOS.jornada }}
      </BotaoAcao>
    </div>
  </section>
</template>

<style scoped>
.resultado {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 32px;
  border: 2px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

.dominou,
.passou {
  border-color: var(--sucesso);
}

.quase {
  border-color: var(--aviso);
}

.topo {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

h2 {
  margin: 0;
  font-size: 30px;
  line-height: 1.2;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
}

.topo p {
  margin: 0;
  font-size: 17px;
  line-height: 1.5;
}

.topo .detalhe {
  color: var(--texto2);
  font-size: 14px;
}

h3 {
  margin: 0 0 10px;
  font-size: 18px;
}

.faltou ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.faltou li {
  padding: 12px 16px;
  border-radius: var(--raio-m);
  background: var(--erro-fundo);
  line-height: 1.5;
}

.numeros {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin: 0;
}

.numeros div {
  padding: 16px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
}

dt {
  color: var(--texto2);
  font-size: 13px;
}

dd {
  margin: 4px 0 0;
  font-family: var(--fonte-titulo);
  font-size: 24px;
  font-weight: 700;
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
</style>

<script setup lang="ts">
// O fim da rodada de treino ou da recuperação: curto, para emendar o próximo passo. Mostra os
// números e como cada tecla ficou. As metas, o que faltou e a pergunta do dedo são só do teste
// (ResultadoTeste).
import { computed, onMounted, useTemplateRef } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import FestaDaMeta from '@/components/meta/FestaDaMeta.vue'
import TeclaPorTecla from '@/components/resultado/TeclaPorTecla.vue'
import { recuperacaoDe } from '@/curso/recuperacao'
import type { IdDoFormato } from '@/curso/formatosDeTreino'
import { formatarPpm, formatarPrecisao, formatarTempo, formatarTravadas } from '@/formatos'
import type { ConfigMotor, ResultadoSessao } from '@/motor'

const props = defineProps<{
  resultado: ResultadoSessao
  config: ConfigMotor
  /** Em qual formato foi a rodada. A Memória não mostra a velocidade, e o Ritmo mostra as travadas. */
  formato?: IdDoFormato
  /** O que terminou foi a recuperação, e não uma rodada de treino. */
  recuperou?: boolean
  /** As teclas da recuperação que ainda falta para o teste liberar: o próximo passo é ela. */
  recuperar?: readonly string[]
  /**
   * Mostra o caminho para o teste. 'pronto': todas as teclas já chegaram na meta. 'espera': o
   * teste de hoje já contou, então o próximo passo é treinar.
   */
  teste?: 'liberado' | 'pronto' | 'espera'
  /** Com 'espera': quando um teste volta a contar ("amanhã, a partir das 4h"). */
  proximoDia?: string
  /** Há uma revisão esperando neste módulo: o próximo passo é ela. O número do módulo. */
  revisao?: number
}>()
const emit = defineEmits<{ maisUma: [] }>()

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Fechou a rodada! \u{1F389}',
  recuperou: 'Recuperação feita! \u{1F389}',
  precisao: 'Precisão',
  velocidade: 'Velocidade',
  travadas: 'Travadas',
  tempo: 'Tempo',
  maisUma: 'Mais uma rodada',
  pronto: 'Todas as teclas do módulo já tão na meta. Bora pro teste?',
  teste: 'Ir pro teste',
  testeLiberou: 'O teste liberou de novo. Quer chegar mais firme? Faz mais uma rodada antes.',
  falta: (recuperacao: string) =>
    `Aquecimento feito! Agora vem a ${recuperacao}: uns 3 minutos, e o teste libera de novo.`,
  recuperar: 'Fazer a recuperação',
  revisaoLiberada: 'A revisão de hoje tá liberada. Bora?',
  revisar: 'Fazer a revisão',
  voltar: 'Voltar pra Jornada',
}

/** Só um botão fica roxo: o próximo passo que faz mais sentido. */
const principal = computed(() => {
  if (props.recuperar) return 'recuperar'
  if (props.revisao) return 'revisao'
  return props.teste === 'pronto' ? 'teste' : 'mais-uma'
})

// O texto sumiu da tela: leva o foco para o título. Não vai para o botão porque um
// espaço apertado no embalo começaria outra rodada sem querer.
const titulo = useTemplateRef('titulo')
onMounted(() => titulo.value?.focus())
</script>

<template>
  <section class="resumo" aria-labelledby="titulo-resumo">
    <h2 id="titulo-resumo" ref="titulo" tabindex="-1">
      {{ recuperou ? TEXTOS.recuperou : TEXTOS.titulo }}
    </h2>
    <dl class="numeros">
      <div>
        <dt>{{ TEXTOS.precisao }}</dt>
        <dd>{{ formatarPrecisao(resultado.precisao) }}</dd>
      </div>
      <div v-if="formato !== 'memoria-dos-dedos'">
        <dt>{{ TEXTOS.velocidade }}</dt>
        <dd>{{ formatarPpm(resultado.ppm) }}</dd>
      </div>
      <div v-if="formato === 'ritmo'">
        <dt>{{ TEXTOS.travadas }}</dt>
        <dd>{{ formatarTravadas(resultado.taxaHesitacao) }}</dd>
      </div>
      <div>
        <dt>{{ TEXTOS.tempo }}</dt>
        <dd>{{ formatarTempo(resultado.duracaoMs) }}</dd>
      </div>
    </dl>
    <TeclaPorTecla
      :resultado="resultado"
      :config="config"
      :onde="recuperou ? 'nesta recuperação' : 'nesta rodada'"
    />
    <FestaDaMeta />
    <p v-if="recuperar" class="pronto">{{ TEXTOS.falta(recuperacaoDe(recuperar)) }}</p>
    <p v-else-if="teste === 'pronto'" class="pronto">{{ TEXTOS.pronto }}</p>
    <p v-else-if="teste === 'espera'" class="espera">
      O teste de hoje já contou. O próximo que conta é {{ proximoDia }}.
    </p>
    <p v-else-if="teste === 'liberado' && recuperou" class="pronto">{{ TEXTOS.testeLiberou }}</p>
    <p v-if="revisao" class="pronto">{{ TEXTOS.revisaoLiberada }}</p>
    <div class="botoes">
      <BotaoAcao v-if="recuperar" :to="{ name: 'recuperacao' }">{{ TEXTOS.recuperar }}</BotaoAcao>
      <BotaoAcao
        :variante="principal === 'mais-uma' ? 'primario' : 'secundario'"
        @click="emit('maisUma')"
      >
        {{ TEXTOS.maisUma }}
      </BotaoAcao>
      <BotaoAcao
        v-if="teste"
        :to="{ name: 'teste' }"
        :variante="principal === 'teste' ? 'primario' : 'contorno'"
      >
        {{ TEXTOS.teste }}
      </BotaoAcao>
      <BotaoAcao
        v-if="revisao"
        :to="{ name: 'revisao', query: { modulo: revisao } }"
        :variante="principal === 'revisao' ? 'primario' : 'contorno'"
      >
        {{ TEXTOS.revisar }}
      </BotaoAcao>
      <BotaoAcao :to="{ name: 'jornada' }" variante="secundario">{{ TEXTOS.voltar }}</BotaoAcao>
    </div>
  </section>
</template>

<style scoped>
.resumo {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 32px;
  border: 2px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

h2 {
  margin: 0;
  font-size: 28px;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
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

.pronto {
  margin: 0;
  color: var(--sucesso);
  font-weight: 700;
}

.espera {
  margin: 0;
  color: var(--texto2);
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
</style>

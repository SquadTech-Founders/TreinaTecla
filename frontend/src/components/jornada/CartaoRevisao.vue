<script setup lang="ts">
// As revisões no topo da Jornada (RN19): a escada sempre à vista. No dia da revisão, o cartão
// ganha destaque e o botão roxo; nos outros, só mostra quando é a próxima.
import { computed } from 'vue'

import type { Etapa } from '@/api/etapas'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CarimbosDias from '@/components/base/CarimbosDias.vue'
import { useAgora } from '@/composables/useAgora'
import { recuperacaoDe } from '@/curso/recuperacao'
import { degrausDaRevisao, oQueRevisar, quandoRevisar } from '@/curso/revisao'
import { formatarDia } from '@/formatos'
import {
  degrauDaRevisao,
  diaDoAluno,
  teclasParaRecuperar,
  type ContextoMotor,
  type Revisao,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{ ctx: ContextoMotor; etapa: Etapa; revisao: Revisao }>()

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  hoje: 'Revisão de hoje',
  proxima: 'Próxima revisão',
  escada: 'Escada de revisões',
  comoE: 'Coisa de 2 minutos, sem teclado na tela. Passou, sobe um degrau.',
  atrasada: (dia: string) => `Ela era pro dia ${dia}, mas sem estresse: vale do mesmo jeito.`,
  treinar: 'A última não passou. Faz uma rodada de treino, e a revisão libera de novo.',
  recuperar: (recuperacao: string) =>
    `A última não passou. Faz a ${recuperacao}, uns 3 minutos, e a revisão libera de novo.`,
  deNovo: 'Treino feito! Bora tentar a revisão de novo?',
  porque: 'Cada revisão que passa deixa a próxima mais longe. É assim que a mão não esquece.',
  manutencao: (dias: number) =>
    `Escada completa! \u{1F3C6} Agora é só manutenção: uma revisão a cada ${dias} dias.`,
  revisar: 'Fazer a revisão',
  rodada: 'Fazer uma rodada de treino',
  recuperacao: 'Fazer a recuperação',
}

const progresso = useProgressoStore()
const agora = useAgora()

const pendente = computed(() => props.revisao.proxima <= diaDoAluno(props.ctx, agora.value))
const precisaTreinar = computed(() => progresso.precisaTreinarParaRevisar(props.etapa.id))
/** Com tecla fraca, a rodada de treino vira a recuperação. */
const fracas = computed(() =>
  teclasParaRecuperar(props.ctx, progresso.aluno, props.ctx.etapas.indexOf(props.etapa)),
)
const degraus = computed(() => degrausDaRevisao(props.ctx, props.revisao, agora.value))
const quando = computed(() => quandoRevisar(props.ctx, props.revisao.proxima, agora.value))

const titulo = computed(() => {
  const oQue = oQueRevisar(props.etapa)
  if (pendente.value) return `Hora de revisar ${oQue}`
  return `${oQue.charAt(0).toUpperCase()}${oQue.slice(1)}: ${quando.value}`
})

const texto = computed(() => {
  const { proxima, falhas } = props.revisao
  if (precisaTreinar.value) {
    return fracas.value.length > 0 ? TEXTOS.recuperar(recuperacaoDe(fracas.value)) : TEXTOS.treinar
  }
  if (falhas > 0) return TEXTOS.deNovo
  if (pendente.value) {
    const atrasada = proxima < diaDoAluno(props.ctx, agora.value)
    return atrasada ? `${TEXTOS.atrasada(formatarDia(proxima))} ${TEXTOS.comoE}` : TEXTOS.comoE
  }
  const { INTERVALOS_REVISAO, MANUTENCAO_DIAS } = props.ctx.config
  const completa = degrauDaRevisao(props.revisao) >= INTERVALOS_REVISAO.length
  return completa ? TEXTOS.manutencao(MANUTENCAO_DIAS) : TEXTOS.porque
})

const query = computed(() => ({ modulo: props.etapa.modulo }))
</script>

<template>
  <section class="revisao" :class="{ pendente }" :aria-labelledby="`revisao-${etapa.id}`">
    <div>
      <p class="chamada">{{ pendente ? TEXTOS.hoje : TEXTOS.proxima }}</p>
      <h2 :id="`revisao-${etapa.id}`">{{ titulo }}</h2>
      <p>{{ texto }}</p>
    </div>
    <CarimbosDias :carimbos="degraus" :rotulo="TEXTOS.escada" />
    <div v-if="pendente">
      <BotaoAcao v-if="precisaTreinar && fracas.length > 0" :to="{ name: 'recuperacao', query }">
        {{ TEXTOS.recuperacao }}
      </BotaoAcao>
      <BotaoAcao v-else-if="precisaTreinar" :to="{ name: 'treino', query }">
        {{ TEXTOS.rodada }}
      </BotaoAcao>
      <BotaoAcao v-else :to="{ name: 'revisao', query }">{{ TEXTOS.revisar }}</BotaoAcao>
    </div>
  </section>
</template>

<style scoped>
.revisao {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.pendente {
  border: 2px solid var(--roxo);
  background: var(--roxo-fundo);
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 15px;
  line-height: 1.5;
}

.chamada {
  color: var(--roxo-texto);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

h2 {
  margin: 4px 0 6px;
  font-size: 22px;
}
</style>

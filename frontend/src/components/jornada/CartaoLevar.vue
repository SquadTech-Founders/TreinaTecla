<script setup lang="ts">
// "Esses treinos são seus?" (H19, DEC-265): quem entrou na conta encontra, no topo da Jornada, o
// que foi feito sem conta neste navegador. Perguntar, em vez de levar sozinho, protege o computador
// da escola ou da família: os treinos podem ser de outra pessoa, e juntar não tem volta.
import { computed } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { cursoConcluido, indiceDaVez, nomeSemDetalhe } from '@/curso/modulos'
import { formatarDia, formatarTreinos } from '@/formatos'
import type { ContextoMotor } from '@/motor'
import { ehTreino, type ProgressoSalvo } from '@/progresso/formato'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{ ctx: ContextoMotor; semConta: ProgressoSalvo }>()

/** Respondeu: o cartão some, e a Jornada cuida do foco. */
const emit = defineEmits<{ respondeu: [] }>()

const TEXTOS = {
  chamada: 'Progresso deste navegador',
  treinos: 'Esses treinos são seus?',
  aulas: 'Essas aulas são suas?',
  achamos: 'Achamos progresso feito sem conta:',
  soAulas: 'aulas já feitas, mas nenhum treino ainda.',
  curso: 'a linha central inteira',
  quer: 'Quer levar pra sua conta?',
  levar: 'Levar pra minha conta',
  naoSaoMeus: 'Não são meus',
  naoSaoMinhas: 'Não são minhas',
}

const treinos = computed(() => props.semConta.sessoes.filter(ehTreino))
const temTreino = computed(() => treinos.value.length > 0)

const oQue = computed(() => {
  const { aluno } = props.semConta
  const quantos = treinos.value.length
  const ultima = treinos.value[quantos - 1]
  if (!ultima) return TEXTOS.soAulas
  const { etapas } = props.ctx
  const modulo = cursoConcluido(etapas, aluno)
    ? TEXTOS.curso
    : nomeSemDetalhe(etapas[indiceDaVez(etapas, aluno)]!)
  const quando = quantos === 1 ? 'feito em' : 'o último em'
  return `${modulo}, ${formatarTreinos(quantos)}, ${quando} ${formatarDia(ultima.dia)}.`
})

const progresso = useProgressoStore()

function levar() {
  progresso.levarParaConta(props.ctx)
  emit('respondeu')
}

function recusar() {
  progresso.recusarSemConta()
  emit('respondeu')
}
</script>

<template>
  <section class="levar" aria-labelledby="titulo-levar">
    <div>
      <p class="chamada">{{ TEXTOS.chamada }}</p>
      <h2 id="titulo-levar">{{ temTreino ? TEXTOS.treinos : TEXTOS.aulas }}</h2>
      <p>{{ TEXTOS.achamos }} {{ oQue }} {{ TEXTOS.quer }}</p>
    </div>
    <div class="acoes">
      <BotaoAcao @click="levar">{{ TEXTOS.levar }}</BotaoAcao>
      <BotaoAcao variante="secundario" @click="recusar">
        {{ temTreino ? TEXTOS.naoSaoMeus : TEXTOS.naoSaoMinhas }}
      </BotaoAcao>
    </div>
  </section>
</template>

<style scoped>
.levar {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  border: 2px solid var(--roxo);
  border-radius: var(--raio-g);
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

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>
